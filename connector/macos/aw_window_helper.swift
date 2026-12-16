import AppKit
import ApplicationServices
import CoreGraphics
import Foundation

// Assets Weber Creative Connector — Native macOS Window & TCC Helper
// Inspects real DaVinci Resolve window geometry, checks TCC permissions (Screen Recording & Accessibility),
// captures the Resolve window locally (only when Screen Recording permission is granted),
// and forwards pointer/keyboard events locally (only when Accessibility permission is granted).

func printJSON(_ obj: [String: Any]) {
    if let data = try? JSONSerialization.data(withJSONObject: obj, options: []),
       let str = String(data: data, encoding: .utf8) {
        print(str)
    } else {
        print("{\"ok\":false,\"error\":\"json_encode_failed\"}")
    }
}

func findResolveWindow() -> [String: Any]? {
    let options: CGWindowListOption = [.optionOnScreenOnly, .excludeDesktopElements]
    guard let list = CGWindowListCopyWindowInfo(options, kCGNullWindowID) as? [[String: Any]] else {
        return nil
    }

    var best: [String: Any]? = nil
    var bestArea: Double = 0

    for win in list {
        guard let owner = win[kCGWindowOwnerName as String] as? String,
              owner.localizedCaseInsensitiveContains("DaVinci Resolve"),
              let layer = win[kCGWindowLayer as String] as? Int, layer == 0,
              let bounds = win[kCGWindowBounds as String] as? [String: Any] else {
            continue
        }
        let w = (bounds["Width"] as? NSNumber)?.doubleValue ?? 0
        let h = (bounds["Height"] as? NSNumber)?.doubleValue ?? 0
        if w < 120 || h < 80 { continue }
        let area = w * h
        if area > bestArea {
            bestArea = area
            best = win
        }
    }
    return best
}

func getStatusDict() -> [String: Any] {
    let screenOk = CGPreflightScreenCaptureAccess()
    let axOk = AXIsProcessTrusted()
    if let win = findResolveWindow(),
       let wid = (win[kCGWindowNumber as String] as? NSNumber)?.intValue,
       let bounds = win[kCGWindowBounds as String] as? [String: Any] {
        return [
            "ok": true,
            "screenRecordingGranted": screenOk,
            "accessibilityGranted": axOk,
            "windowFound": true,
            "windowId": wid,
            "title": (win[kCGWindowName as String] as? String) ?? "DaVinci Resolve",
            "bounds": [
                "x": (bounds["X"] as? NSNumber)?.doubleValue ?? 0,
                "y": (bounds["Y"] as? NSNumber)?.doubleValue ?? 0,
                "width": (bounds["Width"] as? NSNumber)?.doubleValue ?? 0,
                "height": (bounds["Height"] as? NSNumber)?.doubleValue ?? 0,
            ],
        ]
    }
    return [
        "ok": true,
        "screenRecordingGranted": screenOk,
        "accessibilityGranted": axOk,
        "windowFound": false,
    ]
}

func runCapture(_ outPath: String) {
    guard CGPreflightScreenCaptureAccess() else {
        printJSON(["ok": false, "error": "macOS Screen Recording permission not granted yet."])
        return
    }
    guard let win = findResolveWindow(),
          let wid = (win[kCGWindowNumber as String] as? NSNumber)?.uint32Value else {
        printJSON(["ok": false, "error": "DaVinci Resolve on-screen window not found."])
        return
    }

    // Use Apple's native screencapture scoped strictly to the specific Resolve CGWindowID (-l)
    let proc = Process()
    proc.executableURL = URL(fileURLWithPath: "/usr/sbin/screencapture")
    proc.arguments = ["-x", "-o", "-l", "\(wid)", "-t", "jpg", outPath]
    do {
        try proc.run()
        proc.waitUntilExit()
        if proc.terminationStatus == 0 && FileManager.default.fileExists(atPath: outPath) {
            printJSON(["ok": true, "windowId": wid, "path": outPath])
        } else {
            printJSON(["ok": false, "error": "screencapture exited with status \(proc.terminationStatus)"])
        }
    } catch {
        printJSON(["ok": false, "error": error.localizedDescription])
    }
}

func runInput(_ jsonString: String) {
    guard AXIsProcessTrusted() else {
        printJSON(["ok": false, "error": "macOS Accessibility permission not granted yet."])
        return
    }
    guard let data = jsonString.data(using: .utf8),
          let payload = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
          let type = payload["type"] as? String else {
        printJSON(["ok": false, "error": "Invalid input JSON."])
        return
    }
    guard let win = findResolveWindow(),
          let bounds = win[kCGWindowBounds as String] as? [String: Any] else {
        printJSON(["ok": false, "error": "DaVinci Resolve window not found on screen."])
        return
    }

    // Ensure DaVinci Resolve is foregrounded before injecting user-triggered event
    let apps = AppKit.NSRunningApplication.runningApplications(withBundleIdentifier: "com.blackmagic-design.DaVinciResolve")
    if let app = apps.first, !app.isActive {
        app.activate(options: [])
    }

    let wx = (bounds["X"] as? NSNumber)?.doubleValue ?? 0
    let wy = (bounds["Y"] as? NSNumber)?.doubleValue ?? 0
    let ww = (bounds["Width"] as? NSNumber)?.doubleValue ?? 1
    let wh = (bounds["Height"] as? NSNumber)?.doubleValue ?? 1

    let nx = max(0.0, min(1.0, (payload["nx"] as? NSNumber)?.doubleValue ?? 0.5))
    let ny = max(0.0, min(1.0, (payload["ny"] as? NSNumber)?.doubleValue ?? 0.5))
    let pt = CGPoint(x: wx + nx * ww, y: wy + ny * wh)

    switch type {
    case "click", "double_click", "right_click", "mouse_down", "mouse_up", "mouse_move":
        let button: CGMouseButton = (type == "right_click") ? .right : .left
        let downType: CGEventType = (button == .right) ? .rightMouseDown : .leftMouseDown
        let upType: CGEventType = (button == .right) ? .rightMouseUp : .leftMouseUp
        if type == "mouse_move" {
            CGEvent(mouseEventSource: nil, mouseType: .mouseMoved, mouseCursorPosition: pt, mouseButton: .left)?.post(tap: .cghidEventTap)
        } else if type == "mouse_down" {
            CGEvent(mouseEventSource: nil, mouseType: downType, mouseCursorPosition: pt, mouseButton: button)?.post(tap: .cghidEventTap)
        } else if type == "mouse_up" {
            CGEvent(mouseEventSource: nil, mouseType: upType, mouseCursorPosition: pt, mouseButton: button)?.post(tap: .cghidEventTap)
        } else {
            let count = (type == "double_click") ? 2 : 1
            for clickNum in 1...count {
                let d = CGEvent(mouseEventSource: nil, mouseType: downType, mouseCursorPosition: pt, mouseButton: button)
                let u = CGEvent(mouseEventSource: nil, mouseType: upType, mouseCursorPosition: pt, mouseButton: button)
                d?.setIntegerValueField(.mouseEventClickState, value: Int64(clickNum))
                u?.setIntegerValueField(.mouseEventClickState, value: Int64(clickNum))
                d?.post(tap: .cghidEventTap)
                u?.post(tap: .cghidEventTap)
            }
        }
        printJSON(["ok": true, "type": type])
    case "scroll":
        let dy = Int32((payload["deltaY"] as? NSNumber)?.doubleValue ?? 0)
        let dx = Int32((payload["deltaX"] as? NSNumber)?.doubleValue ?? 0)
        CGEvent(mouseEventSource: nil, mouseType: .mouseMoved, mouseCursorPosition: pt, mouseButton: .left)?.post(tap: .cghidEventTap)
        CGEvent(scrollWheelEvent2Source: nil, units: .pixel, wheelCount: 2, wheel1: -dy, wheel2: -dx, wheel3: 0)?.post(tap: .cghidEventTap)
        printJSON(["ok": true, "type": "scroll"])
    case "text":
        let text = (payload["text"] as? String) ?? ""
        for scalar in text.utf16 {
            var ch = scalar
            let kd = CGEvent(keyboardEventSource: nil, virtualKey: 0, keyDown: true)
            let ku = CGEvent(keyboardEventSource: nil, virtualKey: 0, keyDown: false)
            kd?.keyboardSetUnicodeString(stringLength: 1, unicodeString: &ch)
            ku?.keyboardSetUnicodeString(stringLength: 1, unicodeString: &ch)
            kd?.post(tap: .cghidEventTap)
            ku?.post(tap: .cghidEventTap)
        }
        printJSON(["ok": true, "type": "text"])
    case "key":
        let keyCode = CGKeyCode((payload["keyCode"] as? NSNumber)?.uint16Value ?? 49) // Space default
        var flags: CGEventFlags = []
        if (payload["meta"] as? Bool) == true { flags.insert(.maskCommand) }
        if (payload["shift"] as? Bool) == true { flags.insert(.maskShift) }
        if (payload["alt"] as? Bool) == true { flags.insert(.maskAlternate) }
        if (payload["ctrl"] as? Bool) == true { flags.insert(.maskControl) }
        let kd = CGEvent(keyboardEventSource: nil, virtualKey: keyCode, keyDown: true)
        let ku = CGEvent(keyboardEventSource: nil, virtualKey: keyCode, keyDown: false)
        kd?.flags = flags
        ku?.flags = flags
        kd?.post(tap: .cghidEventTap)
        ku?.post(tap: .cghidEventTap)
        printJSON(["ok": true, "type": "key", "keyCode": Int(keyCode)])
    default:
        printJSON(["ok": false, "error": "Unsupported input type: \(type)"])
    }
}

let args = CommandLine.arguments
let cmd = args.count > 1 ? args[1] : "status"

switch cmd {
case "status":
    printJSON(getStatusDict())
case "request-permissions":
    _ = CGRequestScreenCaptureAccess()
    let opts = [kAXTrustedCheckOptionPrompt.takeUnretainedValue() as String: true] as CFDictionary
    _ = AXIsProcessTrustedWithOptions(opts)
    printJSON(getStatusDict())
case "capture":
    let outPath = args.count > 2 ? args[2] : "/tmp/aw_resolve_frame.jpg"
    runCapture(outPath)
case "input":
    let raw = args.count > 2 ? args[2] : "{}"
    runInput(raw)
default:
    printJSON(["ok": false, "error": "Unknown command \(cmd)"])
}
