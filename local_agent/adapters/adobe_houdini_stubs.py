"""Detection adapters for Premiere Pro, After Effects & SideFX Houdini (Phase 5 targets)."""

import glob
from pathlib import Path
from .base import CreativeAppAdapter


class PremiereProAdapter(CreativeAppAdapter):
    app_id = "premiere-pro"
    display_name = "Adobe Premiere Pro"
    category = "Video Editing (Adobe UXP)"
    native_extension = ".prproj"

    def detect(self):
        matches = glob.glob("/Applications/Adobe Premiere Pro*/Adobe Premiere Pro*.app")
        return {
            "appId": self.app_id,
            "name": self.display_name,
            "category": self.category,
            "installed": bool(matches),
            "running": False,
            "version": None,
            "bundlePath": matches[0] if matches else None,
            "nativeExtension": self.native_extension,
            "capabilities": ["roadmap_phase_5_uxp"],
            "statusNote": "Installed" if matches else "Not installed on this Mac (Phase 5 UXP adapter ready for Premiere workstations).",
        }


class AfterEffectsAdapter(CreativeAppAdapter):
    app_id = "after-effects"
    display_name = "Adobe After Effects"
    category = "Motion Graphics & VFX (.jsx / aerender)"
    native_extension = ".aep"

    def detect(self):
        matches = glob.glob("/Applications/Adobe After Effects*/Adobe After Effects*.app")
        return {
            "appId": self.app_id,
            "name": self.display_name,
            "category": self.category,
            "installed": bool(matches),
            "running": False,
            "version": None,
            "bundlePath": matches[0] if matches else None,
            "nativeExtension": self.native_extension,
            "capabilities": ["roadmap_phase_5_extendscript"],
            "statusNote": "Installed" if matches else "Not installed on this Mac (Phase 5 ExtendScript adapter ready for After Effects workstations).",
        }


class HoudiniAdapter(CreativeAppAdapter):
    app_id = "houdini"
    display_name = "SideFX Houdini"
    category = "Procedural 3D & Simulations (HOM Python API)"
    native_extension = ".hip"

    def detect(self):
        matches = glob.glob("/Applications/Houdini*/Houdini*.app") + glob.glob("/Applications/Houdini*/Houdini FX*.app")
        return {
            "appId": self.app_id,
            "name": self.display_name,
            "category": self.category,
            "installed": bool(matches),
            "running": False,
            "version": None,
            "bundlePath": matches[0] if matches else None,
            "nativeExtension": self.native_extension,
            "capabilities": ["roadmap_phase_5_hom"],
            "statusNote": "Installed" if matches else "Not installed on this Mac (Phase 5 HOM adapter ready for Houdini workstations).",
        }
