#!/usr/bin/env python3
"""
Assets Weber Creative Connector (Local Loopback Agent)
Binds strictly to 127.0.0.1 on the user's machine so Assets Weber Creative Workspace
can discover, launch, automate (via DaVinciResolveScript), and optionally stream/control
the user's own locally installed Blackmagic Design DaVinci Resolve instance.
"""

import argparse
import json
import os
import platform
import secrets
import shutil
import subprocess
import sys
import tempfile
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

from resolve_adapter import DaVinciResolveAdapter

CONNECTOR_DIR = Path(__file__).resolve().parent
CONFIG_DIR = Path.home() / ".assetsweber"
CONFIG_FILE = CONFIG_DIR / "connector.json"
SWIFT_SRC = CONNECTOR_DIR / "aw_window_helper.swift"
SWIFT_BIN = CONNECTOR_DIR / "aw_window_helper"

ALLOWED_ORIGIN_PREFIXES = (
    "https://assetsweber.com",
    "https://www.assetsweber.com",
    "http://localhost:",
    "http://127.0.0.1:",
)


def ensure_swift_helper():
    if SWIFT_BIN.exists() and SWIFT_BIN.stat().st_mtime >= SWIFT_SRC.stat().st_mtime:
        return str(SWIFT_BIN)
    if not shutil.which("swiftc") or not SWIFT_SRC.exists():
        return None
    try:
        subprocess.run(
            ["swiftc", "-O", str(SWIFT_SRC), "-o", str(SWIFT_BIN)],
            check=True,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
        )
        return str(SWIFT_BIN)
    except Exception:
        return None


def call_window_helper(helper_bin, *args):
    if not helper_bin:
        return {"ok": False, "screenRecordingGranted": False, "accessibilityGranted": False, "windowFound": False}
    try:
        out = subprocess.check_output([helper_bin, *args], text=True, stderr=subprocess.DEVNULL, timeout=4)
        return json.loads(out.strip())
    except Exception as exc:
        return {"ok": False, "error": str(exc)}


def load_config():
    if not CONFIG_FILE.exists():
        return {}
    try:
        with open(CONFIG_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {}


def save_config(cfg):
    CONFIG_DIR.mkdir(parents=True, exist_ok=True)
    with open(CONFIG_FILE, "w", encoding="utf-8") as f:
        json.dump(cfg, f, indent=2)
    try:
        os.chmod(CONFIG_FILE, 0o600)
    except Exception:
        pass


def pair_with_server(server_url, pairing_code, adapter):
    inst = adapter.inspect_installation()
    payload = json.dumps({
        "pairingCode": pairing_code.strip(),
        "deviceName": platform.node() or "macOS Workstation",
        "platform": f"macOS {platform.mac_ver()[0]} ({platform.machine()})",
        "resolveVersion": inst.get("version") or "",
    }).encode("utf-8")
    url = f"{server_url.rstrip('/')}/api/workspace/connector/pair"
    req = urllib.request.Request(
        url,
        data=payload,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=15) as resp:
        res = json.loads(resp.read().decode("utf-8"))
    cfg = {
        "serverUrl": server_url.rstrip("/"),
        "connectorId": res.get("connectorId"),
        "deviceName": res.get("deviceName"),
        "connectorToken": res.get("connectorToken"),
        "pairedAt": res.get("pairedAt"),
    }
    save_config(cfg)
    return cfg


class ConnectorHandler(BaseHTTPRequestHandler):
    server_version = "AssetsWeberConnector/1.0"

    def log_message(self, format, *args):
        # Suppress noisy per-frame stdout logging
        return

    def _origin_allowed(self):
        origin = self.headers.get("Origin", "")
        if not origin:
            return "*"
        for prefix in ALLOWED_ORIGIN_PREFIXES:
            if origin.startswith(prefix):
                return origin
        return None

    def _send_cors(self):
        allowed = self._origin_allowed()
        if allowed:
            self.send_header("Access-Control-Allow-Origin", allowed)
            self.send_header("Vary", "Origin")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization, X-AW-Connector-Token")
        self.send_header("Access-Control-Allow-Private-Network", "true")

    def _json_response(self, code, obj):
        body = json.dumps(obj).encode("utf-8")
        self.send_response(code)
        self._send_cors()
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _read_json_body(self):
        length = int(self.headers.get("Content-Length", "0") or "0")
        if length <= 0 or length > 2 * 1024 * 1024:
            return {}
        raw = self.rfile.read(length)
        return json.loads(raw.decode("utf-8"))

    def _is_authorized(self, query_params):
        cfg = self.server.connector_config
        expected = cfg.get("connectorToken")
        if not expected:
            return False
        auth = self.headers.get("Authorization", "")
        header_tok = self.headers.get("X-AW-Connector-Token", "")
        q_tok = (query_params.get("token") or [""])[0]
        supplied = auth[7:] if auth.startswith("Bearer ") else (header_tok or q_tok)
        return bool(supplied and secrets.compare_digest(supplied, expected))

    def do_OPTIONS(self):
        self.send_response(204)
        self._send_cors()
        self.end_headers()

    def do_GET(self):
        parsed = urlparse(self.path)
        qs = parse_qs(parsed.query)

        if parsed.path == "/api/local/health":
            inst = self.server.adapter.inspect_installation()
            cfg = self.server.connector_config
            self._json_response(200, {
                "connectorRunning": True,
                "paired": bool(cfg.get("connectorToken")),
                "connectorId": cfg.get("connectorId"),
                "deviceName": cfg.get("deviceName") or platform.node(),
                "hostOS": inst["hostOS"],
                "hostArch": inst["hostArch"],
                "resolveInstalled": inst["installed"],
                "resolveVersion": inst["version"],
            })
            return

        if not self._is_authorized(qs):
            self._json_response(401, {
                "ok": False,
                "error": "Unauthorized connector request. Pair this workstation with your Assets Weber account token.",
            })
            return

        if parsed.path == "/api/local/state":
            state = self.server.adapter.get_state()
            win_info = call_window_helper(self.server.helper_bin, "status")
            state["permissions"] = {
                "screenRecordingGranted": bool(win_info.get("screenRecordingGranted")),
                "accessibilityGranted": bool(win_info.get("accessibilityGranted")),
            }
            state["window"] = {
                "found": bool(win_info.get("windowFound")),
                "windowId": win_info.get("windowId"),
                "title": win_info.get("title"),
                "bounds": win_info.get("bounds"),
            }
            state["connectorId"] = self.server.connector_config.get("connectorId")
            state["deviceName"] = self.server.connector_config.get("deviceName") or platform.node()
            self._json_response(200, state)
            return

        if parsed.path == "/api/local/frame.jpg":
            tmp_file = os.path.join(tempfile.gettempdir(), f"aw_resolve_{os.getpid()}.jpg")
            cap = call_window_helper(self.server.helper_bin, "capture", tmp_file)
            if not cap.get("ok") or not os.path.exists(tmp_file):
                self._json_response(409, cap)
                return
            try:
                with open(tmp_file, "rb") as f:
                    jpg = f.read()
                self.send_response(200)
                self._send_cors()
                self.send_header("Content-Type", "image/jpeg")
                self.send_header("Cache-Control", "no-store")
                self.send_header("Content-Length", str(len(jpg)))
                self.end_headers()
                self.wfile.write(jpg)
            finally:
                try:
                    os.remove(tmp_file)
                except OSError:
                    pass
            return

        self._json_response(404, {"error": "Endpoint not found"})

    def do_POST(self):
        parsed = urlparse(self.path)
        qs = parse_qs(parsed.query)

        # Allows signed-in user browser on allowed origin to bind an UNPAIRED local connector once
        if parsed.path == "/api/local/bind-token":
            origin_ok = self._origin_allowed()
            if not origin_ok:
                self._json_response(403, {"error": "Origin not allowed."})
                return
            body = self._read_json_body()
            tok = str(body.get("connectorToken", "")).strip()
            if not tok.startswith("awconn_"):
                self._json_response(400, {"error": "Invalid connector token."})
                return
            cfg = self.server.connector_config
            # Allow re-binding only when unpaired OR caller proves existing token
            if cfg.get("connectorToken") and not self._is_authorized(qs):
                self._json_response(409, {
                    "error": "Connector already paired to an account. Reset ~/.assetsweber/connector.json or include active token to re-bind."
                })
                return
            cfg = {
                "connectorId": body.get("connectorId") or "local_direct",
                "deviceName": body.get("deviceName") or platform.node(),
                "connectorToken": tok,
                "pairedAt": body.get("pairedAt") or "",
            }
            save_config(cfg)
            self.server.connector_config = cfg
            self._json_response(200, {"ok": True, "paired": True, "deviceName": cfg["deviceName"]})
            return

        if parsed.path == "/api/local/unpair":
            if not self._is_authorized(qs):
                self._json_response(401, {"error": "Unauthorized."})
                return
            save_config({})
            self.server.connector_config = {}
            self._json_response(200, {"ok": True, "paired": False})
            return

        if not self._is_authorized(qs):
            self._json_response(401, {"ok": False, "error": "Unauthorized connector request."})
            return

        body = self._read_json_body()

        if parsed.path == "/api/local/launch":
            res = self.server.adapter.launch_resolve(focus=bool(body.get("focus", True)))
            self._json_response(200 if res.get("ok") else 400, res)
            return

        if parsed.path == "/api/local/focus":
            res = self.server.adapter.focus_resolve()
            self._json_response(200 if res.get("ok") else 400, res)
            return

        if parsed.path == "/api/local/execute":
            action = str(body.get("action", "")).strip()
            params = body.get("params") or {}
            confirmed = bool(body.get("confirmed", False))
            res = self.server.adapter.execute_action(action, params, confirmed=confirmed)
            self._json_response(200 if res.get("ok") else (409 if res.get("requiresConfirmation") else 400), res)
            return

        if parsed.path == "/api/local/input":
            res = call_window_helper(self.server.helper_bin, "input", json.dumps(body))
            self._json_response(200 if res.get("ok") else 409, res)
            return

        if parsed.path == "/api/local/request-permissions":
            res = call_window_helper(self.server.helper_bin, "request-permissions")
            self._json_response(200, res)
            return

        self._json_response(404, {"error": "Endpoint not found"})


def main():
    parser = argparse.ArgumentParser(description="Assets Weber Creative Connector (macOS DaVinci Resolve)")
    parser.add_argument("--port", type=int, default=int(os.getenv("AW_CONNECTOR_PORT", "4848")))
    parser.add_argument("--pair", default="", help="One-time pairing code from Creative Workspace (AWP-XXXXXX)")
    parser.add_argument("--token", default="", help="Direct awconn_ token from Creative Workspace")
    parser.add_argument("--server", default="https://assetsweber.com", help="Assets Weber server base URL")
    parser.add_argument("--inspect", action="store_true", help="Print DaVinci Resolve inspection JSON and exit")
    args = parser.parse_args()

    adapter = DaVinciResolveAdapter()
    helper_bin = ensure_swift_helper()

    if args.inspect:
        state = adapter.get_state()
        win_info = call_window_helper(helper_bin, "status")
        state["helperCompiled"] = bool(helper_bin)
        state["permissions"] = {
            "screenRecordingGranted": bool(win_info.get("screenRecordingGranted")),
            "accessibilityGranted": bool(win_info.get("accessibilityGranted")),
        }
        state["windowFound"] = bool(win_info.get("windowFound"))
        print(json.dumps(state, indent=2))
        return

    cfg = load_config()
    if args.pair:
        cfg = pair_with_server(args.server, args.pair, adapter)
        print(f"✓ Paired cleanly with {args.server} as '{cfg.get('deviceName')}'")
    elif args.token:
        cfg = {
            "connectorId": "cli_token",
            "deviceName": platform.node(),
            "connectorToken": args.token.strip(),
        }
        save_config(cfg)
        print(f"✓ Stored direct connector token in {CONFIG_FILE}")

    server = ThreadingHTTPServer(("127.0.0.1", args.port), ConnectorHandler)
    server.adapter = adapter
    server.helper_bin = helper_bin
    server.connector_config = cfg

    inst = adapter.inspect_installation()
    print(f"Assets Weber Creative Connector listening on http://127.0.0.1:{args.port}")
    print(f"DaVinci Resolve: {'FOUND v' + str(inst.get('version')) if inst['installed'] else 'NOT FOUND'} ({inst['bundlePath']})")
    print(f"Swift Native Helper: {'READY' if helper_bin else 'UNAVAILABLE'}")
    print(f"Account Pairing: {'PAIRED' if cfg.get('connectorToken') else 'AWAITING BROWSER PAIRING (use /creative-workspace)'}")

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping Assets Weber Creative Connector.")
        server.shutdown()


if __name__ == "__main__":
    main()
