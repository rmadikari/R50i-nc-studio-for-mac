import SwiftUI
import SceneKit

/// A stylised pair of stem earbuds built from simple shapes. Drag to rotate.
struct Bud3D: NSViewRepresentable {
    var color: NSColor
    var animate: Bool

    func makeNSView(context: Context) -> SCNView {
        let view = SCNView()
        view.backgroundColor = .clear
        view.antialiasingMode = .multisampling4X
        view.allowsCameraControl = true
        view.autoenablesDefaultLighting = true

        let scene = SCNScene()
        let camera = SCNNode()
        camera.camera = SCNCamera()
        camera.position = SCNVector3(0, 0, 9)
        scene.rootNode.addChildNode(camera)

        for side: CGFloat in [-1, 1] {
            let bud = makeBud()
            bud.position = SCNVector3(side * 1.4, 0.3, 0)
            bud.eulerAngles = SCNVector3(0, side * -0.5, side * -0.18)
            scene.rootNode.addChildNode(bud)
            if animate {
                let up = SCNAction.moveBy(x: 0, y: 0.25, z: 0, duration: 1.8)
                up.timingMode = .easeInEaseOut
                let float = SCNAction.repeatForever(.sequence([up, up.reversed()]))
                bud.runAction(.sequence([.wait(duration: side > 0 ? 0.7 : 0), float]))
                bud.runAction(.repeatForever(.rotateBy(x: 0, y: side * .pi * 2, z: 0, duration: 18)))
            }
        }
        view.scene = scene
        return view
    }

    func updateNSView(_ view: SCNView, context: Context) {
        SCNTransaction.begin()
        SCNTransaction.animationDuration = animate ? 0.6 : 0
        view.scene?.rootNode.enumerateChildNodes { node, _ in
            if node.name == "ring" { node.geometry?.firstMaterial?.emission.contents = color }
        }
        SCNTransaction.commit()
    }

    private func material(_ color: NSColor, rough: CGFloat) -> SCNMaterial {
        let m = SCNMaterial()
        m.lightingModel = .physicallyBased
        m.diffuse.contents = color
        m.roughness.contents = rough
        m.metalness.contents = 0.4
        return m
    }

    private func makeBud() -> SCNNode {
        let bud = SCNNode()
        let shell = material(NSColor(white: 0.16, alpha: 1), rough: 0.3)

        let head = SCNSphere(radius: 0.75)
        head.segmentCount = 72
        head.firstMaterial = shell
        let headNode = SCNNode(geometry: head)
        headNode.scale = SCNVector3(1, 1, 0.85)
        bud.addChildNode(headNode)

        let stem = SCNCapsule(capRadius: 0.28, height: 2)
        stem.firstMaterial = shell
        let stemNode = SCNNode(geometry: stem)
        stemNode.position = SCNVector3(0, -1.05, 0.05)
        bud.addChildNode(stemNode)

        let tip = SCNSphere(radius: 0.42)
        tip.firstMaterial = material(NSColor(white: 0.45, alpha: 1), rough: 0.9)
        let tipNode = SCNNode(geometry: tip)
        tipNode.position = SCNVector3(0, 0.15, -0.65)
        bud.addChildNode(tipNode)

        let ring = SCNTorus(ringRadius: 0.4, pipeRadius: 0.05)
        ring.firstMaterial = material(.black, rough: 0.2)
        let ringNode = SCNNode(geometry: ring)
        ringNode.name = "ring"
        ringNode.eulerAngles.x = .pi / 2
        ringNode.position = SCNVector3(0, 0, 0.63)
        bud.addChildNode(ringNode)
        return bud
    }
}
