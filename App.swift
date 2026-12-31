// No @State on purpose: it can need full Xcode on newer SDKs.
import SwiftUI
import AppKit
import Carbon.HIToolbox

extension ANCMode {
    var title: String {
        switch self {
        case .noiseCancelling: return "Noise Cancel"
        case .transparency: return "Transparency"
        case .normal: return "Normal"
        }
    }
    var icon: String {
        switch self {
        case .noiseCancelling: return "ear.badge.waveform"
        case .transparency: return "wind"
        case .normal: return "ear"
        }
    }
    var color: NSColor {
        switch self {
        case .noiseCancelling: return .systemPurple
        case .transparency: return .systemTeal
        case .normal: return .systemOrange
        }
    }
}

private let allModes: [ANCMode] = [.noiseCancelling, .transparency, .normal]

struct Backdrop: View {
    var color: Color
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        TimelineView(.animation(minimumInterval: 1 / 20, paused: reduceMotion)) { time in
            let t = time.date.timeIntervalSinceReferenceDate / 4
            let x = Float(0.5 + 0.25 * sin(t))
            let y = Float(0.5 + 0.2 * cos(t * 1.3))
            let points: [SIMD2<Float>] = [
                [0, 0], [0.5, 0], [1, 0],
                [0, 0.5], [x, y], [1, 0.5],
                [0, 1], [0.5, 1], [1, 1]
            ]
            MeshGradient(width: 3, height: 3, points: points, colors: [
                .indigo, color, .blue,
                color, .pink, color,
                .blue, color, .indigo
            ])
        }
        .opacity(0.55)
        .ignoresSafeArea()
    }
}

struct Card<Content: View>: View {
    @ViewBuilder var content: Content
    var body: some View {
        VStack(alignment: .leading, spacing: 12) { content }
            .padding(16)
            .frame(maxWidth: .infinity, alignment: .leading)
            .glassEffect(.regular, in: .rect(cornerRadius: 24))
    }
}

struct ModeButtons: View {
    @ObservedObject var model: Controller

    var body: some View {
        GlassEffectContainer(spacing: 8) {
            HStack(spacing: 8) {
                ForEach(allModes, id: \.rawValue) { mode in
                    Button { model.setMode(mode) } label: {
                        VStack(spacing: 8) {
                            Image(systemName: mode.icon).font(.title2)
                                .symbolEffect(.bounce, value: model.mode == mode)
                            Text(mode.title)
                        }
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 12)
                        .contentShape(.rect)
                    }
                    .buttonStyle(.plain)
                    .focusable()
                    .glassEffect(model.mode == mode
                                 ? .regular.tint(Color(nsColor: mode.color)).interactive()
                                 : .regular.interactive(),
                                 in: .rect(cornerRadius: 18))
                    .accessibilityAddTraits(model.mode == mode ? .isSelected : [])
                }
            }
        }
    }
}

struct MainView: View {
    @ObservedObject var model: Controller
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        let tint = model.mode?.color ?? .systemBlue
        ZStack {
            Backdrop(color: Color(nsColor: tint))
            ScrollView {
                VStack(spacing: 16) {
                    Bud3D(color: tint, animate: !reduceMotion).frame(height: 240)
                    header
                    Group {
                        ModeButtons(model: model)
                        if model.mode == .noiseCancelling { strength }
                        equalizer
                        automation
                    }
                    .disabled(!model.connected)
                }
                .padding(24)
                .animation(reduceMotion ? nil : .spring(duration: 0.45), value: model.mode)
            }
        }
        .frame(width: 460, height: 760)
    }

    private var header: some View {
        HStack {
            Text(model.status).font(.headline)
            Spacer()
            if let s = model.state {
                Label(s.batteryLabel, systemImage: "battery.100percent")
                    .monospacedDigit()
                    .contentTransition(.numericText())
            }
        }
    }

    private var strength: some View {
        Card {
            Text("Strength").font(.headline)
            HStack(spacing: 8) {
                let adaptive = model.state?.adaptiveANC == true
                Button("Auto") { model.setMode(.noiseCancelling, adaptive: true) }
                    .tint(adaptive ? .purple : .gray)
                ForEach(1...5, id: \.self) { n in
                    Button("\(n)") { model.setMode(.noiseCancelling, level: n) }
                        .tint(!adaptive && model.state?.ancLevel == n ? .purple : .gray)
                }
            }
            .buttonStyle(.glassProminent)
        }
    }

    private var equalizer: some View {
        Card {
            HStack {
                Text("Equalizer").font(.headline)
                Spacer()
                Menu("Presets") {
                    ForEach(eqPresetOrder, id: \.key) { item in
                        Button(item.title) {
                            if let p = eqPresets[item.key] { model.applyEQ(id: p.id, bytes: p.bands) }
                        }
                    }
                    if !model.saved.isEmpty {
                        Divider()
                        ForEach(model.saved.keys.sorted(), id: \.self) { name in
                            Button(name) {
                                if let b = model.saved[name], b.count == 8 { model.bands = b; model.applyEQ() }
                            }
                        }
                        Menu("Delete") {
                            ForEach(model.saved.keys.sorted(), id: \.self) { name in
                                Button(name, role: .destructive) { model.saved[name] = nil }
                            }
                        }
                    }
                }
                .fixedSize()
            }
            let labels = ["100 Hz", "200 Hz", "400 Hz", "800 Hz", "1.6 kHz", "3.2 kHz", "6.4 kHz", "12.8 kHz"]
            ForEach(0..<8, id: \.self) { i in
                HStack {
                    Text(labels[i]).frame(width: 64, alignment: .leading)
                    Slider(value: Binding(get: { model.bands[i] }, set: { model.bands[i] = $0 }),
                           in: -6...6) { editing in if !editing { model.applyEQ() } }
                        .accessibilityLabel(labels[i])
                    Text(String(format: "%+.1f", model.bands[i]))
                        .monospacedDigit()
                        .frame(width: 40, alignment: .trailing)
                }
            }
            HStack {
                Button("Apply") { model.applyEQ() }.buttonStyle(.glass)
                TextField("Preset name", text: $model.newName).onSubmit { model.saveEQ() }
                Button("Save") { model.saveEQ() }.buttonStyle(.glass)
            }
        }
    }

    private var automation: some View {
        Card {
            HStack {
                Text("Automatic modes").font(.headline)
                Spacer()
                Menu("Add app") {
                    ForEach(runningApps, id: \.processIdentifier) { app in
                        Menu(app.localizedName ?? "App") {
                            ForEach(allModes, id: \.rawValue) { mode in
                                Button(mode.title) {
                                    if let id = app.bundleIdentifier { model.rules[id] = Int(mode.rawValue) }
                                }
                            }
                        }
                    }
                }
                .fixedSize()
            }
            ForEach(model.rules.keys.sorted(), id: \.self) { id in
                HStack {
                    Text(appName(id))
                    Spacer()
                    Text(ANCMode(rawValue: UInt8(clamping: model.rules[id] ?? 2))?.title ?? "")
                    Button { model.rules[id] = nil } label: { Image(systemName: "minus.circle") }
                        .accessibilityLabel("Remove \(appName(id))")
                }
            }
        }
    }

    private var runningApps: [NSRunningApplication] {
        NSWorkspace.shared.runningApplications.filter {
            $0.activationPolicy == .regular && $0.processIdentifier != getpid()
        }
    }

    private func appName(_ id: String) -> String {
        guard let url = NSWorkspace.shared.urlForApplication(withBundleIdentifier: id) else { return id }
        return url.deletingPathExtension().lastPathComponent
    }
}

struct MenuPanel: View {
    @ObservedObject var model: Controller
    @Environment(\.openWindow) private var openWindow

    var body: some View {
        VStack(spacing: 12) {
            Text(model.state?.batteryLabel ?? model.status)
            ModeButtons(model: model).disabled(!model.connected)
            HStack {
                Button("Open") { openWindow(id: "main"); NSApp.activate(ignoringOtherApps: true) }
                Spacer()
                Button("Quit") { NSApp.terminate(nil) }
            }
        }
        .padding(16)
        .frame(width: 360)
    }
}

/// Control + Option + 1, 2, 3 switch modes from any app.
private func registerHotKeys() {
    var spec = EventTypeSpec(eventClass: OSType(kEventClassKeyboard), eventKind: UInt32(kEventHotKeyPressed))
    InstallEventHandler(GetApplicationEventTarget(), { _, event, _ in
        var key = EventHotKeyID()
        GetEventParameter(event, EventParamName(kEventParamDirectObject), EventParamType(typeEventHotKeyID),
                          nil, MemoryLayout<EventHotKeyID>.size, nil, &key)
        let modes: [ANCMode] = [.noiseCancelling, .transparency, .normal]
        if modes.indices.contains(Int(key.id)) { Controller.shared.setMode(modes[Int(key.id)]) }
        return noErr
    }, 1, &spec, nil, nil)
    for (i, code) in [kVK_ANSI_1, kVK_ANSI_2, kVK_ANSI_3].enumerated() {
        var ref: EventHotKeyRef?
        RegisterEventHotKey(UInt32(code), UInt32(controlKey | optionKey),
                            EventHotKeyID(signature: OSType(0x52353069), id: UInt32(i)),
                            GetApplicationEventTarget(), 0, &ref)
    }
}

final class AppDelegate: NSObject, NSApplicationDelegate {
    func applicationDidFinishLaunching(_ notification: Notification) {
        Controller.shared.start()
        registerHotKeys()
    }
    // Give the Bluetooth channel time to close cleanly.
    func applicationShouldTerminate(_ sender: NSApplication) -> NSApplication.TerminateReply {
        Controller.shared.stop()
        DispatchQueue.main.asyncAfter(deadline: .now() + 1) { sender.reply(toApplicationShouldTerminate: true) }
        return .terminateLater
    }
}

@main
struct R50iStudioApp: App {
    @NSApplicationDelegateAdaptor(AppDelegate.self) var delegate
    @StateObject private var model = Controller.shared

    var body: some Scene {
        Window("R50i Studio", id: "main") { MainView(model: model) }
            .windowResizability(.contentSize)
        MenuBarExtra("R50i Studio", systemImage: "earbuds") { MenuPanel(model: model) }
            .menuBarExtraStyle(.window)
    }
}
