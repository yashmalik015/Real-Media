"""
Assets Weber Creative Connector — Real Blackmagic Design DaVinci Resolve Adapter.
Inspects, launches, and executes official scripting commands against the local Resolve installation.
Never redistributes proprietary Blackmagic binaries or simulates Resolve features.
"""

import os
import plistlib
import platform
import subprocess
import sys
import time
from pathlib import Path

DEFAULT_APP_PATH = Path("/Applications/DaVinci Resolve/DaVinci Resolve.app")
SCRIPT_API_DIR = Path("/Library/Application Support/Blackmagic Design/DaVinci Resolve/Developer/Scripting")
SCRIPT_MODULES_DIR = SCRIPT_API_DIR / "Modules"
FUSION_SCRIPT_SO = DEFAULT_APP_PATH / "Contents/Libraries/Fusion/fusionscript.so"

DESTRUCTIVE_ACTIONS = {
    "delete_project",
    "overwrite_render",
    "remove_media_pool_clips",
    "quit_resolve",
}


class DaVinciResolveAdapter:
    def __init__(self, app_path=None):
        self.app_path = Path(app_path) if app_path else DEFAULT_APP_PATH
        self._resolve_module = None
        self._configure_env()

    def _configure_env(self):
        if SCRIPT_API_DIR.exists():
            os.environ.setdefault("RESOLVE_SCRIPT_API", str(SCRIPT_API_DIR))
        if FUSION_SCRIPT_SO.exists():
            os.environ.setdefault("RESOLVE_SCRIPT_LIB", str(FUSION_SCRIPT_SO))
        mod_str = str(SCRIPT_MODULES_DIR)
        if SCRIPT_MODULES_DIR.exists() and mod_str not in sys.path:
            sys.path.insert(0, mod_str)

    def inspect_installation(self):
        installed = self.app_path.exists()
        plist_path = self.app_path / "Contents/Info.plist"
        exec_path = self.app_path / "Contents/MacOS/Resolve"
        info = {
            "installed": installed,
            "bundlePath": str(self.app_path),
            "bundleId": None,
            "version": None,
            "buildVersion": None,
            "minMacOS": None,
            "executable": str(exec_path) if exec_path.exists() else None,
            "scriptingModulePresent": (SCRIPT_MODULES_DIR / "DaVinciResolveScript.py").exists(),
            "fusionScriptPresent": FUSION_SCRIPT_SO.exists(),
            "hostOS": f"macOS {platform.mac_ver()[0]}",
            "hostArch": platform.machine(),
        }
        if plist_path.exists():
            try:
                with open(plist_path, "rb") as f:
                    plist = plistlib.load(f)
                info["bundleId"] = plist.get("CFBundleIdentifier")
                info["version"] = plist.get("CFBundleShortVersionString")
                info["buildVersion"] = plist.get("CFBundleVersion")
                info["minMacOS"] = plist.get("LSMinimumSystemVersion")
            except Exception as exc:
                info["plistError"] = str(exc)
        return info

    def get_running_pid(self):
        try:
            out = subprocess.check_output(["pgrep", "-x", "Resolve"], text=True, stderr=subprocess.DEVNULL)
            pids = [int(line.strip()) for line in out.splitlines() if line.strip().isdigit()]
            return pids[0] if pids else None
        except subprocess.CalledProcessError:
            return None
        except Exception:
            return None

    def _get_script_app(self):
        if not SCRIPT_MODULES_DIR.exists():
            return None, "Official Scripting Modules folder not found."
        try:
            import DaVinciResolveScript as dvr  # type: ignore
            self._resolve_module = dvr
            resolve = dvr.scriptapp("Resolve")
            if resolve is None:
                return (
                    None,
                    "External scripting handle returned None. Confirm DaVinci Resolve is open past the project splash screen and (for DaVinci Resolve Studio) Preferences > System > General > External scripting = Local.",
                )
            return resolve, "Connected to local DaVinci Resolve scripting API."
        except Exception as exc:
            return None, f"Scripting initialization error: {exc}"

    def launch_resolve(self, focus=True):
        inst = self.inspect_installation()
        if not inst["installed"]:
            return {"ok": False, "error": f"DaVinci Resolve not found at {self.app_path}"}

        pid = self.get_running_pid()
        already_running = pid is not None
        cmd = ["open"]
        if not focus:
            cmd.append("-g")
        cmd.extend(["-a", str(self.app_path)])
        subprocess.run(cmd, check=True)

        # Wait briefly for process registration if newly launched
        if not already_running:
            for _ in range(16):
                pid = self.get_running_pid()
                if pid:
                    break
                time.sleep(0.35)

        return {
            "ok": True,
            "alreadyRunning": already_running,
            "pid": pid,
            "bundlePath": str(self.app_path),
            "version": inst.get("version"),
        }

    def focus_resolve(self):
        pid = self.get_running_pid()
        if not pid:
            return {"ok": False, "error": "DaVinci Resolve is not currently running."}
        subprocess.run(["open", "-a", str(self.app_path)], check=True)
        return {"ok": True, "pid": pid}

    def get_state(self):
        inst = self.inspect_installation()
        pid = self.get_running_pid()
        running = pid is not None

        state = {
            **inst,
            "running": running,
            "pid": pid,
            "externalScriptingAvailable": False,
            "scriptingNote": "DaVinci Resolve is not running." if not running else "",
            "activePage": None,
            "currentProject": None,
            "projects": [],
            "mediaPoolCount": 0,
            "mediaPoolItems": [],
            "currentTimeline": None,
            "renderJobs": [],
        }

        if not running:
            return state

        resolve, note = self._get_script_app()
        state["scriptingNote"] = note
        if not resolve:
            return state

        state["externalScriptingAvailable"] = True
        try:
            state["activePage"] = resolve.GetCurrentPage()
        except Exception:
            pass

        try:
            pm = resolve.GetProjectManager()
            if pm:
                projects = pm.GetProjectListInCurrentFolder() or []
                state["projects"] = list(projects)[:60]
                proj = pm.GetCurrentProject()
                if proj:
                    state["currentProject"] = proj.GetName()
                    mp = proj.GetMediaPool()
                    if mp:
                        root = mp.GetRootFolder()
                        clips = (root.GetClipList() or []) if root else []
                        state["mediaPoolCount"] = len(clips)
                        state["mediaPoolItems"] = [
                            {"name": c.GetName(), "type": c.GetClipProperty("Type") or "Clip"}
                            for c in clips[:60]
                        ]
                    tl = proj.GetCurrentTimeline()
                    if tl:
                        state["currentTimeline"] = {
                            "name": tl.GetName(),
                            "videoTracks": tl.GetTrackCount("video"),
                            "audioTracks": tl.GetTrackCount("audio"),
                            "subtitleTracks": tl.GetTrackCount("subtitle"),
                            "startFrame": tl.GetStartFrame(),
                            "endFrame": tl.GetEndFrame(),
                        }
                    jobs = proj.GetRenderJobList() or []
                    out_jobs = []
                    for j in jobs[:15]:
                        job_id = j.get("JobId") if isinstance(j, dict) else None
                        status = proj.GetRenderJobStatus(job_id) if job_id else {}
                        out_jobs.append({
                            "jobId": job_id,
                            "name": j.get("RenderJobName") if isinstance(j, dict) else str(j),
                            "status": status.get("JobStatus") if isinstance(status, dict) else "Unknown",
                            "progress": status.get("CompletionPercentage", 0) if isinstance(status, dict) else 0,
                        })
                    state["renderJobs"] = out_jobs
        except Exception as exc:
            state["scriptingNote"] = f"Partial Resolve inspection error: {exc}"

        return state

    def execute_action(self, action, params=None, confirmed=False):
        params = params or {}
        if action in DESTRUCTIVE_ACTIONS and not confirmed:
            return {
                "ok": False,
                "requiresConfirmation": True,
                "action": action,
                "error": f"Action '{action}' requires explicit user confirmation.",
            }

        if action == "launch_resolve":
            return self.launch_resolve(focus=True)
        if action == "focus_resolve":
            return self.focus_resolve()

        if action == "quit_resolve":
            resolve, _ = self._get_script_app()
            if resolve:
                try:
                    resolve.Quit()
                    return {"ok": True, "action": "quit_resolve", "method": "scripting"}
                except Exception:
                    pass
            subprocess.run(["osascript", "-e", 'tell application "DaVinci Resolve" to quit'], check=False)
            return {"ok": True, "action": "quit_resolve", "method": "osascript"}

        resolve, note = self._get_script_app()
        if not resolve:
            return {"ok": False, "action": action, "error": note}

        pm = resolve.GetProjectManager()
        proj = pm.GetCurrentProject() if pm else None

        if action == "open_page":
            page = str(params.get("page", "edit")).lower()
            if page not in {"media", "cut", "edit", "fusion", "color", "fairlight", "deliver"}:
                return {"ok": False, "error": f"Unsupported Resolve page '{page}'."}
            ok = bool(resolve.OpenPage(page))
            return {"ok": ok, "action": action, "page": page}

        if action == "create_project":
            name = str(params.get("name", "")).strip()
            if not name:
                return {"ok": False, "error": "Project name is required."}
            created = pm.CreateProject(name)
            return {"ok": bool(created), "action": action, "projectName": name}

        if action == "load_project":
            name = str(params.get("name", "")).strip()
            if not name:
                return {"ok": False, "error": "Project name is required."}
            loaded = pm.LoadProject(name)
            return {"ok": bool(loaded), "action": action, "projectName": name}

        if action == "save_project":
            ok = bool(pm.SaveProject())
            return {"ok": ok, "action": action}

        if action == "delete_project":
            name = str(params.get("name", "")).strip()
            if not name:
                return {"ok": False, "error": "Project name is required."}
            ok = bool(pm.DeleteProject(name))
            return {"ok": ok, "action": action, "projectName": name}

        if not proj:
            return {"ok": False, "action": action, "error": "No DaVinci Resolve project is currently open."}

        mp = proj.GetMediaPool()

        if action == "import_media":
            paths = [str(p) for p in (params.get("filePaths") or []) if p]
            if not paths:
                return {"ok": False, "error": "filePaths list is required."}
            ms = resolve.GetMediaStorage()
            items = ms.AddItemListToMediaPool(paths)
            return {"ok": bool(items), "action": action, "importedCount": len(items) if items else 0}

        if action == "create_timeline":
            name = str(params.get("name", f"AW_Timeline_{int(time.time())}")).strip()
            tl = mp.CreateEmptyTimeline(name) if mp else None
            if tl and params.get("clipNames"):
                root = mp.GetRootFolder()
                want = set(params["clipNames"])
                matched = [c for c in (root.GetClipList() or []) if c.GetName() in want]
                if matched:
                    mp.AppendToTimeline(matched)
            return {"ok": bool(tl), "action": action, "timelineName": name}

        if action == "append_clips_to_timeline":
            if not mp:
                return {"ok": False, "error": "Media pool unavailable."}
            root = mp.GetRootFolder()
            clips = root.GetClipList() or []
            if params.get("clipNames"):
                want = set(params["clipNames"])
                clips = [c for c in clips if c.GetName() in want]
            if not clips:
                return {"ok": False, "error": "No matching clips found in root Media Pool bin."}
            res = mp.AppendToTimeline(clips)
            return {"ok": bool(res), "action": action, "appendedCount": len(clips)}

        if action == "import_subtitle":
            fp = str(params.get("filePath", "")).strip()
            if not fp or not os.path.exists(fp):
                return {"ok": False, "error": "Valid local subtitle file path (.srt) is required."}
            tl = proj.GetCurrentTimeline()
            if not tl:
                return {"ok": False, "error": "Open a timeline first before importing subtitles."}
            ms = resolve.GetMediaStorage()
            added = ms.AddItemListToMediaPool([fp])
            return {
                "ok": bool(added),
                "action": action,
                "note": "Imported subtitle asset into Media Pool via Resolve Scripting API.",
            }

        if action == "set_render_preset":
            resolve.OpenPage("deliver")
            if params.get("presetName"):
                proj.LoadRenderPreset(str(params["presetName"]))
            settings = {}
            if params.get("targetDir"):
                settings["TargetDir"] = str(params["targetDir"])
            if params.get("customName"):
                settings["CustomName"] = str(params["customName"])
            if params.get("width"):
                settings["FormatWidth"] = int(params["width"])
            if params.get("height"):
                settings["FormatHeight"] = int(params["height"])
            ok_settings = proj.SetRenderSettings(settings) if settings else True
            job_id = proj.AddRenderJob()
            return {"ok": bool(ok_settings and job_id), "action": action, "jobId": job_id}

        if action == "start_render":
            resolve.OpenPage("deliver")
            ok = bool(proj.StartRendering())
            return {"ok": ok, "action": action}

        if action == "overwrite_render":
            resolve.OpenPage("deliver")
            target_dir = str(params.get("targetDir", "")).strip()
            custom_name = str(params.get("customName", "")).strip()
            if target_dir or custom_name:
                proj.SetRenderSettings({
                    **({"TargetDir": target_dir} if target_dir else {}),
                    **({"CustomName": custom_name} if custom_name else {}),
                })
            job_id = proj.AddRenderJob()
            started = proj.StartRendering(job_id) if job_id else proj.StartRendering()
            return {"ok": bool(started), "action": action, "jobId": job_id}

        if action == "remove_media_pool_clips":
            want = set(params.get("clipNames") or [])
            root = mp.GetRootFolder() if mp else None
            clips = [c for c in (root.GetClipList() or []) if c.GetName() in want] if root else []
            if not clips:
                return {"ok": False, "error": "No matching clips to remove."}
            ok = bool(mp.DeleteClips(clips))
            return {"ok": ok, "action": action, "removedCount": len(clips)}

        return {"ok": False, "error": f"Unsupported action '{action}'."}
