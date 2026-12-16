import { execFile, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const SWIFT_SOURCE = `
import Foundation
import CoreGraphics
import ApplicationServices

struct InputCmd: Decodable {
  let type: String
  let nx: Double?
  let ny: Double?
  let button: String?
  let deltaX: Int32?
  let deltaY: Int32?
  let text: String?
  let key: String?
  let meta: Bool?
  let ctrl: Bool?
  let alt: Bool?
  let shift: Bool?
}

func keyCodeFor(_ k: String) -> CGKeyCode? {
  switch k.lowercased() {
  case "return", "enter": return 36
  case "tab": return 48
  case " ", "space": return 49
  case "delete", "backspace": return 51
  case "escape", "esc": return 53
  case "arrowleft", "left": return 123
  case "arrowright", "right": return 124
  case "arrowdown", "down": return 125
  case "arrowup", "up": return 126
  case "a": return 0
  case "s": return 1
  case "d": return 2
  case "f": return 3
  case "h": return 4
  case "g": return 5
  case "z": return 6
  case "x": return 7
  case "c": return 8
  case "v": return 9
  case "b": return 11
  case "q": return 12
  case "w": return 13
  case "e": return 14
  case "r": return 15
  case "y": return 16
  case "t": return 17
  case "1": return 18
  case "2": return 19
  case "3": return 20
  case "4": return 21
  case "6": return 22
  case "5": return 23
  case "=": return 24
  case "9": return 25
  case "7": return 26
  case "-": return 27
  case "8": return 28
  case "0": return 29
  case "]": return 30
  case "o": return 31
  case "u": return 32
  case "[": return 33
  case "i": return 34
  case "p": return 35
  case "l": return 37
  case "j": return 38
  case "k": return 40
  case "n": return 45
  case "m": return 46
  default: return nil
  }
}

let args = CommandLine.arguments
if args.contains("--check") {
  let trusted = AXIsProcessTrusted()
  let d = CGMainDisplayID()
  print("{\\"trusted\\":\\(trusted),\\"width\\":\\(CGDisplayPixelsWide(d)),\\"height\\":\\(CGDisplayPixelsHigh(d))}")
  exit(0)
}

while let line = readLine() {
  guard let data = line.data(using: .utf8),
        let cmd = try? JSONDecoder().decode(InputCmd.self, from: data) else { continue }
  let d = CGMainDisplayID()
  let w = Double(CGDisplayPixelsWide(d))
  let h = Double(CGDisplayPixelsHigh(d))
  let px = CGFloat(max(0.0, min(1.0, cmd.nx ?? 0.5)) * w)
  let py = CGFloat(max(0.0, min(1.0, cmd.ny ?? 0.5)) * h)
  let pt = CGPoint(x: px, y: py)

  switch cmd.type {
  case "move":
    CGEvent(mouseEventSource: nil, mouseType: .mouseMoved, mouseCursorPosition: pt, mouseButton: .left)?.post(tap: .cghidEventTap)
  case "mousedown":
    let isRight = cmd.button == "right"
    CGEvent(mouseEventSource: nil, mouseType: isRight ? .rightMouseDown : .leftMouseDown, mouseCursorPosition: pt, mouseButton: isRight ? .right : .left)?.post(tap: .cghidEventTap)
  case "mouseup":
    let isRight = cmd.button == "right"
    CGEvent(mouseEventSource: nil, mouseType: isRight ? .rightMouseUp : .leftMouseUp, mouseCursorPosition: pt, mouseButton: isRight ? .right : .left)?.post(tap: .cghidEventTap)
  case "click":
    let isRight = cmd.button == "right"
    CGEvent(mouseEventSource: nil, mouseType: isRight ? .rightMouseDown : .leftMouseDown, mouseCursorPosition: pt, mouseButton: isRight ? .right : .left)?.post(tap: .cghidEventTap)
    CGEvent(mouseEventSource: nil, mouseType: isRight ? .rightMouseUp : .leftMouseUp, mouseCursorPosition: pt, mouseButton: isRight ? .right : .left)?.post(tap: .cghidEventTap)
  case "dblclick":
    for n in 1...2 {
      let down = CGEvent(mouseEventSource: nil, mouseType: .leftMouseDown, mouseCursorPosition: pt, mouseButton: .left)
      let up = CGEvent(mouseEventSource: nil, mouseType: .leftMouseUp, mouseCursorPosition: pt, mouseButton: .left)
      down?.setIntegerValueField(.mouseEventClickState, value: Int64(n))
      up?.setIntegerValueField(.mouseEventClickState, value: Int64(n))
      down?.post(tap: .cghidEventTap)
      up?.post(tap: .cghidEventTap)
    }
  case "scroll":
    if let ev = CGEvent(scrollWheelEvent2Source: nil, units: .pixel, wheelCount: 2, wheel1: cmd.deltaY ?? 0, wheel2: cmd.deltaX ?? 0, wheel3: 0) {
      ev.location = pt
      ev.post(tap: .cghidEventTap)
    }
  case "text":
    if let txt = cmd.text {
      for scalar in txt.utf16 {
        var c = scalar
        let down = CGEvent(keyboardEventSource: nil, virtualKey: 0, keyDown: true)
        let up = CGEvent(keyboardEventSource: nil, virtualKey: 0, keyDown: false)
        down?.keyboardSetUnicodeString(stringLength: 1, unicodeString: &c)
        up?.keyboardSetUnicodeString(stringLength: 1, unicodeString: &c)
        down?.post(tap: .cghidEventTap)
        up?.post(tap: .cghidEventTap)
      }
    }
  case "key":
    if let k = cmd.key, let code = keyCodeFor(k) {
      var flags: CGEventFlags = []
      if cmd.meta == true { flags.insert(.maskCommand) }
      if cmd.ctrl == true { flags.insert(.maskControl) }
      if cmd.alt == true { flags.insert(.maskAlternate) }
      if cmd.shift == true { flags.insert(.maskShift) }
      let down = CGEvent(keyboardEventSource: nil, virtualKey: code, keyDown: true)
      let up = CGEvent(keyboardEventSource: nil, virtualKey: code, keyDown: false)
      down?.flags = flags
      up?.flags = flags
      down?.post(tap: .cghidEventTap)
      up?.post(tap: .cghidEventTap)
    }
  default:
    break
  }
}
`;

export function createLocalDesktopBridge({ io, workspaceService }) {
  const helperSrc = path.join(os.tmpdir(), 'aw-workspace-input.swift');
  const helperBin = path.join(os.tmpdir(), 'aw-workspace-input');
  let inputProc = null;
  let compilePromise = null;

  const activeStreams = new Map(); // sessionId -> { timer, busy, resolution, quality, clients:Set, lastFrameAt }

  async function ensureInputHelper() {
    if (process.platform !== 'darwin') return false;
    if (fs.existsSync(helperBin)) return true;
    if (!compilePromise) {
      compilePromise = (async () => {
        fs.writeFileSync(helperSrc, SWIFT_SOURCE);
        await execFileAsync('/usr/bin/swiftc', ['-O', helperSrc, '-o', helperBin], { timeout: 25000 });
        return true;
      })().catch((err) => {
        console.warn('[Workspace Input Helper Compile Warning]:', err.message);
        return false;
      });
    }
    return compilePromise;
  }

  function getInputProcess() {
    if (inputProc && !inputProc.killed) return inputProc;
    if (!fs.existsSync(helperBin)) return null;
    inputProc = spawn(helperBin, [], { stdio: ['pipe', 'ignore', 'pipe'] });
    inputProc.on('exit', () => {
      inputProc = null;
    });
    return inputProc;
  }

  async function checkLocalHostPermissions() {
    if (process.platform !== 'darwin') {
      return { platform: process.platform, accessibilityTrusted: false, screenCaptureReady: false };
    }
    const okHelper = await ensureInputHelper();
    let axInfo = { trusted: false, width: 1920, height: 1080 };
    if (okHelper) {
      try {
        const { stdout } = await execFileAsync(helperBin, ['--check'], { timeout: 3000 });
        axInfo = JSON.parse(stdout.trim() || '{}');
      } catch {
        // ignore
      }
    }
    // Lightweight single-frame test capture
    const testFrame = path.join(os.tmpdir(), `aw-perm-check-${Date.now()}.jpg`);
    let screenCaptureReady = false;
    try {
      await execFileAsync('/usr/sbin/screencapture', ['-x', '-t', 'jpg', testFrame], { timeout: 3000 });
      screenCaptureReady = fs.existsSync(testFrame) && fs.statSync(testFrame).size > 500;
    } catch {
      screenCaptureReady = false;
    } finally {
      if (fs.existsSync(testFrame)) fs.unlinkSync(testFrame);
    }

    return {
      platform: 'darwin',
      inputHelperCompiled: okHelper,
      accessibilityTrusted: Boolean(axInfo.trusted),
      screenCaptureReady,
      displayWidth: axInfo.width || 1920,
      displayHeight: axInfo.height || 1080,
    };
  }

  function resolutionWidth(resStr) {
    if (resStr === '1920x1080') return '1600';
    if (resStr === '960x540') return '960';
    return '1280';
  }

  async function captureSingleFrame(sessionId, resStr = '1280x720') {
    const rawPath = path.join(os.tmpdir(), `aw-cap-${sessionId}.jpg`);
    try {
      await execFileAsync('/usr/sbin/screencapture', ['-x', '-t', 'jpg', '-C', rawPath], { timeout: 3500 });
      if (!fs.existsSync(rawPath)) {
        throw new Error('Display capture produced no frame (check macOS Screen Recording permission).');
      }
      const targetW = resolutionWidth(resStr);
      await execFileAsync(
        '/usr/bin/sips',
        ['-Z', targetW, '--setProperty', 'formatOptions', '62', rawPath],
        { timeout: 2500 }
      ).catch(() => {});

      const buf = await fs.promises.readFile(rawPath);
      return {
        frameBase64: buf.toString('base64'),
        mimeType: 'image/jpeg',
        bytes: buf.length,
        resolution: resStr,
        timestamp: Date.now(),
      };
    } finally {
      if (fs.existsSync(rawPath)) fs.promises.unlink(rawPath).catch(() => {});
    }
  }

  function startSessionLoop(sessionId, resolution = '1280x720') {
    let state = activeStreams.get(sessionId);
    if (!state) {
      state = {
        timer: null,
        busy: false,
        resolution,
        clients: new Set(),
        consecutiveErrors: 0,
      };
      activeStreams.set(sessionId, state);
    }
    if (state.timer) return state;

    ensureInputHelper().catch(() => {});

    state.timer = setInterval(async () => {
      if (state.clients.size === 0 || state.busy) return;
      state.busy = true;
      const t0 = Date.now();
      try {
        const frame = await captureSingleFrame(sessionId, state.resolution);
        state.consecutiveErrors = 0;
        io.to(`workspace:${sessionId}`).emit('workspace:frame', {
          sessionId,
          ...frame,
          captureMs: Date.now() - t0,
        });
      } catch (err) {
        state.consecutiveErrors += 1;
        io.to(`workspace:${sessionId}`).emit('workspace:stream-error', {
          sessionId,
          message: err.message || 'Screen capture failed on local host.',
          permissionRequired: /permission|capture/i.test(err.message || ''),
        });
        if (state.consecutiveErrors >= 5) {
          stopSessionLoop(sessionId);
        }
      } finally {
        state.busy = false;
      }
    }, 180);

    return state;
  }

  function stopSessionLoop(sessionId) {
    const state = activeStreams.get(sessionId);
    if (!state) return;
    if (state.timer) clearInterval(state.timer);
    activeStreams.delete(sessionId);
  }

  async function dispatchInputEvent(cmd) {
    const ok = await ensureInputHelper();
    if (!ok) {
      throw new Error('Input helper unavailable.');
    }
    const proc = getInputProcess();
    if (!proc || !proc.stdin.writable) {
      throw new Error('Input helper process not ready.');
    }
    proc.stdin.write(`${JSON.stringify(cmd)}\n`);
  }

  async function focusDaVinciResolve() {
    if (process.platform !== 'darwin') return;
    await execFileAsync('/usr/bin/osascript', ['-e', 'tell application "DaVinci Resolve" to activate'], { timeout: 3000 }).catch(() => {});
  }

  // Register authenticated Socket.IO namespace / handlers
  io.on('connection', (socket) => {
    socket.on('workspace:join', async ({ sessionId, streamToken }) => {
      try {
        if (!sessionId || !streamToken) {
          return socket.emit('workspace:stream-error', { message: 'Session ID and token required.' });
        }
        const decoded = workspaceService.verifySessionStreamToken(streamToken, sessionId);
        const sess = await workspaceService.getSessionForUser(sessionId, decoded.userId);
        if (!sess || sess.status === 'stopped') {
          return socket.emit('workspace:stream-error', { message: 'Workspace session is not active.' });
        }
        if (sess.providerId !== 'local-mac-dev') {
          return socket.emit('workspace:webrtc-signal', {
            sessionId,
            providerId: sess.providerId,
            message: 'Remote GPU WebRTC signaling channel initialized.',
          });
        }

        socket.data.workspaceSessionId = sessionId;
        socket.data.workspaceUserId = decoded.userId;
        socket.join(`workspace:${sessionId}`);

        const st = startSessionLoop(sessionId, sess.resolution || '1280x720');
        st.clients.add(socket.id);
        socket.emit('workspace:connected', {
          sessionId,
          protocol: sess.streamingProtocol,
          resolution: st.resolution,
        });
      } catch (err) {
        socket.emit('workspace:stream-error', { message: err.message || 'Workspace authentication failed.' });
      }
    });

    socket.on('workspace:resolution', ({ sessionId, resolution }) => {
      if (socket.data.workspaceSessionId !== sessionId) return;
      const st = activeStreams.get(sessionId);
      if (st && ['960x540', '1280x720', '1920x1080'].includes(resolution)) {
        st.resolution = resolution;
      }
    });

    socket.on('workspace:input', async (payload) => {
      try {
        const sid = socket.data.workspaceSessionId;
        if (!sid || !payload || payload.sessionId !== sid) return;
        await dispatchInputEvent(payload);
      } catch (err) {
        socket.emit('workspace:stream-error', {
          sessionId: socket.data.workspaceSessionId,
          message: err.message || 'Input injection blocked.',
        });
      }
    });

    socket.on('workspace:focus-app', async ({ sessionId }) => {
      if (socket.data.workspaceSessionId !== sessionId) return;
      await focusDaVinciResolve();
    });

    socket.on('disconnect', () => {
      const sid = socket.data.workspaceSessionId;
      if (!sid) return;
      const st = activeStreams.get(sid);
      if (st) {
        st.clients.delete(socket.id);
        if (st.clients.size === 0) {
          stopSessionLoop(sid);
          workspaceService.markDisconnected(sid).catch(() => {});
        }
      }
    });
  });

  return {
    checkLocalHostPermissions,
    captureSingleFrame,
    startSessionLoop,
    stopSessionLoop,
    dispatchInputEvent,
    focusDaVinciResolve,
  };
}
