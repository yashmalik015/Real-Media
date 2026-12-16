"""DaVinci Resolve local inspection & official scripting adapter (macOS)."""

import os
import plistlib
import platform
import subprocess
import sys
from pathlib import Path
from .base import CreativeAppAdapter

DEFAULT_APP = Path("/Applications/DaVinci Resolve/DaVinci Resolve.app")
SCRIPT_MODULES = Path("/Library/Application Support/Blackmagic Design/DaVinci Resolve/Developer/Scripting/Modules")
FUSION_SO = DEFAULT_APP / "Contents/Libraries/Fusion/fusionscript.so"


class DaVinciResolveAdapter(CreativeAppAdapter):
    app_id = "davinci-resolve"
    display_name = "DaVinci Resolve"
    category = "Video Editing, Color Grading & Post-Production"
    native_extension = ".drp"

    def detect(self):
        installed = DEFAULT_APP.exists()
        version = None
        if installed:
            plist = DEFAULT_APP / "Contents/Info.plist"
            if plist.exists():
                try:
                    with open(plist, "rb") as f:
                        version = plistlib.load(f).get("CFBundleShortVersionString")
                except Exception:
                    pass
        running = False
        if platform.system() == "Darwin":
            try:
                out = subprocess.check_output(["pgrep", "-x", "Resolve"], text=True, stderr=subprocess.DEVNULL)
                running = bool(out.strip())
            except Exception:
                running = False
        return {
            "appId": self.app_id,
            "name": self.display_name,
            "category": self.category,
            "installed": installed,
            "running": running,
            "version": version,
            "bundlePath": str(DEFAULT_APP) if installed else None,
            "executable": str(DEFAULT_APP / "Contents/MacOS/Resolve") if installed else None,
            "scriptingAvailable": (SCRIPT_MODULES / "DaVinciResolveScript.py").exists(),
            "nativeExtension": self.native_extension,
            "capabilities": [
                "open_in_gui",
                "inspect_projects",
                "create_project",
                "import_media",
                "create_timeline",
                "open_page",
                "save_project",
                "start_render",
            ],
        }

    def launch(self, project_file=None):
        if not DEFAULT_APP.exists():
            return {"ok": False, "error": "DaVinci Resolve not installed."}
        subprocess.Popen(["open", "-a", str(DEFAULT_APP)])
        return {"ok": True, "launched": True}

    def execute_operation(self, operation, params, proj_dir, manifest, cancel_event=None, confirmed=False):
        if operation == "open_in_gui":
            return self.launch()
        if str(SCRIPT_MODULES) not in sys.path and SCRIPT_MODULES.exists():
            sys.path.insert(0, str(SCRIPT_MODULES))
        if FUSION_SO.exists():
            os.environ.setdefault("RESOLVE_SCRIPT_LIB", str(FUSION_SO))
        try:
            import DaVinciResolveScript as dvr  # type: ignore
            resolve = dvr.scriptapp("Resolve")
        except Exception as exc:
            return {"ok": False, "error": f"DaVinci Resolve Scripting init failed: {exc}"}

        if resolve is None:
            return {
                "ok": False,
                "error": "DaVinci Resolve External Scripting returned None. Ensure Resolve Studio is running with Preferences > System > General > External scripting = Local.",
            }
        pm = resolve.GetProjectManager()
        proj = pm.GetCurrentProject() if pm else None
        if operation == "inspect_projects":
            return {
                "ok": True,
                "projects": list(pm.GetProjectListInCurrentFolder() or []),
                "currentProject": proj.GetName() if proj else None,
                "activePage": resolve.GetCurrentPage(),
            }
        if operation == "open_page":
            ok = bool(resolve.OpenPage(str((params or {}).get("page", "edit")).lower()))
            return {"ok": ok, "page": (params or {}).get("page", "edit")}
        if operation == "create_project":
            name = str((params or {}).get("name") or manifest.get("name") or "AW_Resolve_Project")
            created = pm.CreateProject(name)
            return {"ok": bool(created), "projectName": name}
        if operation == "save_project":
            ok = bool(pm.SaveProject())
            return {"ok": ok, "action": "save_project"}
        if not proj:
            return {"ok": False, "error": "No DaVinci Resolve project open. Create or open a project first."}
        if operation == "import_media":
            in_dir = proj_dir / "Input_Assets"
            files = [str(p) for p in sorted(in_dir.iterdir()) if p.is_file()] if in_dir.exists() else []
            if not files:
                return {"ok": False, "error": "No uploaded assets found in project Input_Assets."}
            ms = resolve.GetMediaStorage()
            added = ms.AddItemListToMediaPool(files)
            return {"ok": bool(added), "importedCount": len(added) if added else 0}
        if operation == "create_timeline":
            mp = proj.GetMediaPool()
            tl_name = str((params or {}).get("name") or f"{manifest.get('slug', 'AW')}_Timeline")
            tl = mp.CreateEmptyTimeline(tl_name) if mp else None
            if tl and mp:
                root = mp.GetRootFolder()
                clips = root.GetClipList() or []
                if clips:
                    mp.AppendToTimeline(clips)
            return {"ok": bool(tl), "timelineName": tl_name}
        if operation == "start_render":
            resolve.OpenPage("deliver")
            job_id = proj.AddRenderJob()
            started = bool(proj.StartRendering(job_id) if job_id else proj.StartRendering())
            return {"ok": started, "jobId": job_id}
        return {"ok": False, "error": f"Operation '{operation}' unsupported on DaVinci Resolve adapter."}
