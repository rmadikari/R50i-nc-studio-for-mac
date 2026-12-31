// Connection loop adapted from SoundcoreBridge (MIT, see Bluetooth/LICENSE).
import SwiftUI
import AppKit
import IOBluetooth

final class Controller: ObservableObject {
    static let shared = Controller()

    @Published var status = "Looking for earbuds"
    @Published var state: DeviceState?
    @Published var connected = false
    @Published var bands: [Double] = Array(repeating: 0, count: 8)
    @Published var saved: [String: [Double]] {
        didSet { UserDefaults.standard.set(saved, forKey: "saved") }
    }
    /// App bundle ID -> listening mode, applied when that app comes to the front.
    @Published var rules: [String: Int] {
        didSet { UserDefaults.standard.set(rules, forKey: "rules") }
    }
    @Published var newName = ""

    private let lock = NSLock()
    private var outbox: [[UInt8]] = []
    private var running = true
    private var worker: Thread?
    private var syncedBands = false

    private init() {
        saved = UserDefaults.standard.dictionary(forKey: "saved") as? [String: [Double]] ?? [:]
        rules = UserDefaults.standard.dictionary(forKey: "rules") as? [String: Int] ?? [:]
        NSWorkspace.shared.notificationCenter.addObserver(
            forName: NSWorkspace.didActivateApplicationNotification, object: nil, queue: .main
        ) { [weak self] note in
            let app = note.userInfo?[NSWorkspace.applicationUserInfoKey] as? NSRunningApplication
            guard let self, let id = app?.bundleIdentifier, let raw = self.rules[id],
                  let mode = ANCMode(rawValue: UInt8(clamping: raw)), mode != self.mode else { return }
            self.setMode(mode)
        }
    }

    var mode: ANCMode? { state?.ancMode.flatMap { ANCMode(rawValue: $0) } }

    // MARK: commands (main thread)

    func setMode(_ mode: ANCMode, level: Int? = nil, adaptive: Bool = false) {
        guard connected, var s = state,
              let packet = try? R50iNC.soundPacket(mode, level: level.map { UInt8(clamping: $0) },
                                                   adaptive: adaptive, state: s) else { return }
        s.ancMode = mode.rawValue
        if let level { s.ancLevel = level }
        s.soundSettings = Array(packet[9...15])
        state = s
        enqueue(packet)
    }

    func applyEQ(id: [UInt8] = eqCustomID, bytes: [UInt8]? = nil) {
        let values = bytes ?? bands.map { eqByte(dB: $0) }
        guard connected, let packet = try? R50iNC.eqPacket(id: id, bands: values) else { return }
        bands = values.map { eqDecibels($0) }
        enqueue(packet)
    }

    func saveEQ() {
        let name = newName.trimmingCharacters(in: .whitespaces)
        guard !name.isEmpty else { return }
        saved[name] = bands
        newName = ""
    }

    // MARK: connection (background thread)

    func start() {
        guard worker == nil else { return }
        let t = Thread { [weak self] in self?.loop() }
        worker = t
        t.start()
    }

    func stop() { running = false }

    private func enqueue(_ p: [UInt8]) { lock.lock(); outbox.append(p); lock.unlock() }
    private func drain() -> [[UInt8]] {
        lock.lock(); defer { lock.unlock() }
        let p = outbox; outbox.removeAll(); return p
    }

    private func ui(_ block: @escaping () -> Void) { DispatchQueue.main.async(execute: block) }

    private func disconnected(_ message: String) {
        _ = drain()
        ui {
            self.connected = false
            self.state = nil
            self.syncedBands = false
            self.status = message
        }
    }

    private func loop() {
        while running {
            let devices = (IOBluetoothDevice.pairedDevices() as? [IOBluetoothDevice]) ?? []
            guard let device = devices.first(where: {
                let n = ($0.name ?? "").lowercased()
                return n.contains("r50i nc") && $0.isConnected()
            }) else {
                disconnected("Connect your R50i NC in Bluetooth settings")
                pump(2)
                continue
            }

            guard let opened = try? RFCOMMLink.openControl(device: device, preferred: [],
                                                           requiresConnectedDevice: true) else {
                disconnected("Close the phone app, then wait")
                pump(4)
                continue
            }
            let link = opened.link
            var verified = false
            link.onPacket = { [weak self] packet in
                guard let self, packet.cmd == Command(0x01, 0x01), packet.checksumOK,
                      R50iNC.matches(packet.payload),
                      let s = parseState(packet.payload, profile: .r50iNC) else { return }
                verified = true
                self.ui {
                    self.state = s
                    self.connected = true
                    self.status = "Connected"
                    if !self.syncedBands && s.eqBands.count == 8 {
                        self.bands = s.eqBands.map { eqDecibels($0) }
                        self.syncedBands = true
                    }
                }
            }

            for _ in 0..<4 where !verified {
                try? link.send(Command(0x01, 0x01))
                pump(1.2) { verified }
            }
            // Never write to a device that hasn't identified itself as an R50i NC.
            guard verified else {
                link.close()
                disconnected("Could not identify the earbuds")
                pump(3)
                continue
            }

            var lastPoll = Date()
            while running && !link.wasClosed && device.isConnected() {
                for packet in drain() {
                    try? link.send(packet)
                    pump(0.4)
                    try? link.send(Command(0x01, 0x01))
                    pump(0.3)
                }
                if Date().timeIntervalSince(lastPoll) > 6 {
                    try? link.send(Command(0x01, 0x01))
                    lastPoll = Date()
                }
                pump(0.2)
            }
            link.close()
            disconnected("Reconnecting")
            pump(2)
        }
    }
}
