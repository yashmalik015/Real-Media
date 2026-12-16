#!/usr/bin/env python3
"""
AW Local Agent — Privileged Desktop Companion (macOS Apple Silicon primary).
Binds strictly to 127.0.0.1:4949, enforces account pairing + origin checks + Pause/Stop,
manages ~/AW_Creative_Projects/<Project>/, and executes typed adapter actions.
"""

import argparse
import base64
import json
import mimetypes
import os
import platform
import secrets
import threading
import time
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

from adapters import build_adapter_registry
from project_workspace import ProjectWorkspaceManager

CONFIG_DIR = Path.home() / ".assetsweber"
CONFIG_FILE = CONFIG_DIR / "local_agent.json"

ALLOWED_ORIGIN_PREFIXES = (
    "https://assetsweber.com",
    "https://www.assetsweber.com",
    "http://localhost:",
    "http://127.0.0.1:",
)


def load_config():
    if not CONFIG_FILE.exists():
        return {}
    try:
        return json.loads(CONFIG_FILE.read_text(encoding="utf-8"))
    except Exception:
        return {}


def save_config(cfg):
    CONFIG_DIR.mkdir(parents=True, exist_ok=True)
    CONFIG_FILE.write_text(json.dumps(cfg, indent=2), encoding="utf-8")
    try:
        os.chmod(CONFIG_FILE, 0o600)
    except Exception:
        pass


def pair_with_server(server_url, pairing_code, registry):
    apps = [a.detect() for a in registry.values()]
    payload = json.dumps({
        "pairingCode": pairing_code.strip(),
        "deviceName": platform.node() or "macOS Workstation",
        "platform": f"{platform.system()} {platform.mac_ver()[0]} ({platform.machine()})",
        "appsSummary": [{"appId": x["appId"], "installed": x["installed"], "version": x.get("version")} for x in apps],
    }).encode("utf-8")
    req = urllib.request.Request(
        f"{server_url.rstrip('/')}/api/workspace/connector/pair",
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


class LocalAgentHandler(BaseHTTPRequestHandler):
    server_version = "AWLocalAgent/1.0"

    def log_message(self, fmt, *args):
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
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization, X-AW-Agent-Token")
        self.send_header("Access-Control-Allow-Private-Network", "true")

    def _json_response(self, code, obj):
        body = json.dumps(obj).encode("utf-8")
        self.send_response(code)
        self._send_cors()
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _read_json(self):
        length = int(self.headers.get("Content-Length", "0") or "0")
        if length <= 0 or length > 64 * 1024 * 1024:
            return {}
        return json.loads(self.rfile.read(length).decode("utf-8"))

    def _is_authorized(self, qs):
        expected = self.server.agent_config.get("connectorToken")
        if not expected:
            return False
        auth = self.headers.get("Authorization", "")
        hdr = self.headers.get("X-AW-Agent-Token", "")
        qtok = (qs.get("token") or [""])[0]
        supplied = auth[7:] if auth.startswith("Bearer ") else (hdr or qtok)
        return bool(supplied and secrets.compare_digest(supplied, expected))

    def do_OPTIONS(self):
        self.send_response(204)
        self._send_cors()
        self.end_headers()

    def do_GET(self):
        parsed = urlparse(self.path)
        qs = parse_qs(parsed.query)

        if parsed.path == "/api/agent/health":
            apps = [a.detect() for a in self.server.registry.values()]
            cfg = self.server.agent_config
            self._json_response(200, {
                "agentRunning": True,
                "paired": bool(cfg.get("connectorToken")),
                "connectorId": cfg.get("connectorId"),
                "deviceName": cfg.get("deviceName") or platform.node(),
                "platform": f"{platform.system()} {platform.mac_ver()[0]} ({platform.machine()})",
                "projectsRoot": str(self.server.workspace.root_dir),
                "executionState": self.server.exec_state,
                "apps": apps,
            })
            return

        if not self._is_authorized(qs):
            self._json_response(401, {"error": "Unauthorized local agent request."})
            return

        if parsed.path == "/api/agent/projects":
            self._json_response(200, {
                "projectsRoot": str(self.server.workspace.root_dir),
                "projects": self.server.workspace.list_projects(),
            })
            return

        if parsed.path == "/api/agent/file":
            slug = (qs.get("project") or [""])[0]
            rel_path = (qs.get("path") or [""])[0]
            try:
                file_path = self.server.workspace.resolve_safe_project_file(slug, rel_path)
                raw = file_path.read_bytes()
                ctype = mimetypes.guess_type(str(file_path))[0] or "application/octet-stream"
                self.send_response(200)
                self._send_cors()
                self.send_header("Content-Type", ctype)
                self.send_header("Cache-Control", "no-store")
                self.send_header("Content-Length", str(len(raw)))
                self.end_headers()
                self.wfile.write(raw)
            except Exception as exc:
                self._json_response(404, {"error": str(exc)})
            return

        self._json_response(404, {"error": "Not found"})

    def do_POST(self):
        parsed = urlparse(self.path)
        qs = parse_qs(parsed.query)

        if parsed.path == "/api/agent/bind-token":
            if not self._origin_allowed():
                self._json_response(403, {"error": "Origin blocked."})
                return
            body = self._read_json()
            tok = str(body.get("connectorToken", "")).strip()
            if not tok.startswith("awagent_"):
                self._json_response(400, {"error": "Invalid agent token."})
                return
            cfg = self.server.agent_config
            if cfg.get("connectorToken") and not self._is_authorized(qs):
                self._json_response(409, {"error": "Local agent already paired to an account."})
                return
            cfg = {
                "connectorId": body.get("connectorId") or "local_agent",
                "deviceName": body.get("deviceName") or platform.node(),
                "connectorToken": tok,
                "pairedAt": body.get("pairedAt") or "",
            }
            save_config(cfg)
            self.server.agent_config = cfg
            self._json_response(200, {"ok": True, "paired": True, "deviceName": cfg["deviceName"]})
            return

        if not self._is_authorized(qs):
            self._json_response(401, {"error": "Unauthorized local agent request."})
            return

        body = self._read_json()

        if parsed.path == "/api/agent/projects/ensure":
            proj_dir, manifest = self.server.workspace.ensure_project(
                body.get("name") or "New_Creative_Project",
                app_id=body.get("appId") or "blender",
            )
            self._json_response(200, {"ok": True, "projectDir": str(proj_dir), "manifest": manifest})
            return

        if parsed.path == "/api/agent/projects/upload-asset":
            try:
                b64 = str(body.get("base64Data", ""))
                if "," in b64:
                    b64 = b64.split(",", 1)[1]
                raw = base64.b64decode(b64)
                info = self.server.workspace.save_uploaded_asset(
                    body.get("projectSlug") or "New_Creative_Project",
                    body.get("filename") or "asset.bin",
                    raw,
                )
                self._json_response(200, {"ok": True, "asset": info})
            except Exception as exc:
                self._json_response(400, {"error": str(exc)})
            return

        if parsed.path == "/api/agent/control":
            cmd = str(body.get("command", "")).lower()
            if cmd == "stop":
                self.server.cancel_event.set()
                self.server.exec_state = {"status": "stopped", "currentStep": "Emergency stop triggered by user"}
            elif cmd == "pause":
                self.server.pause_flag = True
                self.server.exec_state = {"status": "paused", "currentStep": "Paused by user"}
            elif cmd == "resume":
                self.server.pause_flag = False
                self.server.cancel_event.clear()
                self.server.exec_state = {"status": "idle", "currentStep": "Resumed"}
            self._json_response(200, {"ok": True, "executionState": self.server.exec_state})
            return

        if parsed.path == "/api/agent/execute":
            app_id = str(body.get("appId") or "blender")
            operation = str(body.get("operation") or "").strip()
            params = body.get("params") or {}
            project_slug = str(body.get("projectSlug") or "AW_Project_01")
            confirmed = bool(body.get("confirmed", False))

            adapter = self.server.registry.get(app_id)
            if not adapter:
                self._json_response(400, {"ok": False, "error": f"Unknown software adapter: {app_id}"})
                return

            self.server.cancel_event.clear()
            while self.server.pause_flag and not self.server.cancel_event.is_set():
                time.sleep(0.2)
            if self.server.cancel_event.is_set():
                self._json_response(409, {"ok": False, "cancelled": True, "error": "Execution stopped before starting."})
                return

            self.server.exec_state = {"status": "running", "appId": app_id, "currentStep": operation}
            try:
                proj_dir, manifest = self.server.workspace.ensure_project(project_slug, app_id=app_id)
                res = adapter.execute_operation(
                    operation=operation,
                    params=params,
                    proj_dir=proj_dir,
                    manifest=manifest,
                    cancel_event=self.server.cancel_event,
                    confirmed=confirmed,
                )
                if res.get("deliverables"):
                    manifest = self.server.workspace.record_deliverables(manifest["slug"], res["deliverables"])
                res["manifest"] = manifest
                self.server.exec_state = {
                    "status": "idle" if res.get("ok") else "error",
                    "appId": app_id,
                    "currentStep": f"Completed {operation}" if res.get("ok") else res.get("error", "Failed"),
                }
                code = 200 if res.get("ok") else (409 if res.get("requiresConfirmation") else 400)
                self._json_response(code, res)
            except Exception as exc:
                self.server.exec_state = {"status": "error", "appId": app_id, "currentStep": str(exc)}
                self._json_response(500, {"ok": False, "error": str(exc)})
            return

        self._json_response(404, {"error": "Not found"})


def main():
    parser = argparse.ArgumentParser(description="AW Local Agent Desktop Companion")
    parser.add_argument("--port", type=int, default=int(os.getenv("AW_AGENT_PORT", "4949")))
    parser.add_argument("--pair", default="")
    parser.add_argument("--token", default="")
    parser.add_argument("--server", default="https://assetsweber.com")
    parser.add_argument("--inspect", action="store_true")
    parser.add_argument("--test-blender-scene", default="", help="Create and render test commercial building inside project slug")
    args = parser.parse_args()

    registry = build_adapter_registry()
    workspace = ProjectWorkspaceManager()

    if args.inspect:
        print(json.dumps({
            "platform": f"{platform.system()} {platform.mac_ver()[0]} ({platform.machine()})",
            "projectsRoot": str(workspace.root_dir),
            "apps": [a.detect() for a in registry.values()],
        }, indent=2))
        return

    if args.test_blender_scene:
        proj_dir, manifest = workspace.ensure_project(args.test_blender_scene, app_id="blender")
        res = registry["blender"].execute_operation(
            "build_modern_commercial_building",
            {"palette": "terracotta", "mood": "golden_hour", "floors": 3, "brandText": "ASSETS WEBER"},
            proj_dir,
            manifest,
        )
        if res.get("deliverables"):
            workspace.record_deliverables(manifest["slug"], res["deliverables"])
        print(json.dumps(res, indent=2))
        return

    cfg = load_config()
    if args.pair:
        cfg = pair_with_server(args.server, args.pair, registry)
        print(f"Paired cleanly with {args.server} as '{cfg.get('deviceName')}'")
    elif args.token:
        cfg = {"connectorId": "cli_token", "deviceName": platform.node(), "connectorToken": args.token.strip()}
        save_config(cfg)

    server = ThreadingHTTPServer(("127.0.0.1", args.port), LocalAgentHandler)
    server.registry = registry
    server.workspace = workspace
    server.agent_config = cfg
    server.cancel_event = threading.Event()
    server.pause_flag = False
    server.exec_state = {"status": "idle", "currentStep": "Ready"}

    print(f"AW Local Agent listening on http://127.0.0.1:{args.port}")
    for app in registry.values():
        d = app.detect()
        print(f"  - {d['name']}: {'INSTALLED v' + str(d.get('version') or '') if d['installed'] else 'not installed'}")
    print(f"Projects Folder: {workspace.root_dir}")

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping AW Local Agent.")
        server.shutdown()


if __name__ == "__main__":
    main()
