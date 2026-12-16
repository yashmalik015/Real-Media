"""
Project workspace folder manager for AW Local Agent.
Organizes all creative projects under ~/AW_Creative_Projects/<Project_Slug>/
with strict path-traversal guards and portable manifest tracking.
"""

import json
import os
import re
import time
from pathlib import Path

DEFAULT_ROOT = Path.home() / "AW_Creative_Projects"

SUBFOLDERS = [
    "Input_Assets",
    "Working_Files",
    "Generated_Assets",
    "Native_Projects",
    "Exports",
    "Previews",
    "Logs",
]


def slugify(name):
    cleaned = re.sub(r"[^a-zA-Z0-9_-]+", "_", str(name or "Project").strip()).strip("_")
    return cleaned[:64] or f"Project_{int(time.time())}"


class ProjectWorkspaceManager:
    def __init__(self, root_dir=None):
        self.root_dir = Path(root_dir or os.getenv("AW_PROJECTS_ROOT", str(DEFAULT_ROOT))).expanduser().resolve()
        self.root_dir.mkdir(parents=True, exist_ok=True)

    def _safe_project_dir(self, project_slug):
        slug = slugify(project_slug)
        target = (self.root_dir / slug).resolve()
        if target == self.root_dir or not str(target).startswith(str(self.root_dir) + os.sep):
            raise ValueError("Invalid project workspace path.")
        return target, slug

    def ensure_project(self, name_or_slug, app_id="blender"):
        proj_dir, slug = self._safe_project_dir(name_or_slug)
        for sub in SUBFOLDERS:
            (proj_dir / sub).mkdir(parents=True, exist_ok=True)

        manifest_path = proj_dir / "manifest.json"
        if manifest_path.exists():
            try:
                manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
            except Exception:
                manifest = {}
        else:
            manifest = {
                "slug": slug,
                "name": name_or_slug,
                "primaryApp": app_id,
                "createdAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
                "inputAssets": [],
                "deliverables": [],
                "logs": [],
            }

        manifest["projectDir"] = str(proj_dir)
        manifest["updatedAt"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
        manifest_path.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
        return proj_dir, manifest

    def list_projects(self):
        out = []
        if not self.root_dir.exists():
            return out
        for entry in sorted(self.root_dir.iterdir(), key=lambda p: p.stat().st_mtime, reverse=True):
            if not entry.is_dir():
                continue
            mp = entry / "manifest.json"
            if mp.exists():
                try:
                    out.append(json.loads(mp.read_text(encoding="utf-8")))
                    continue
                except Exception:
                    pass
            out.append({"slug": entry.name, "name": entry.name, "projectDir": str(entry)})
        return out[:50]

    def save_uploaded_asset(self, project_slug, filename, raw_bytes):
        proj_dir, manifest = self.ensure_project(project_slug)
        safe_name = os.path.basename(str(filename or f"asset_{int(time.time())}.bin"))
        safe_name = re.sub(r"[^a-zA-Z0-9._-]+", "_", safe_name)
        dest = (proj_dir / "Input_Assets" / safe_name).resolve()
        if not str(dest).startswith(str((proj_dir / "Input_Assets").resolve()) + os.sep):
            raise ValueError("Unsafe asset filename.")
        dest.write_bytes(raw_bytes)

        existing = [a for a in manifest.get("inputAssets", []) if a.get("filename") != safe_name]
        existing.append({
            "filename": safe_name,
            "relativePath": f"Input_Assets/{safe_name}",
            "sizeBytes": len(raw_bytes),
            "uploadedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        })
        manifest["inputAssets"] = existing
        manifest["updatedAt"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
        (proj_dir / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
        return {
            "filename": safe_name,
            "relativePath": f"Input_Assets/{safe_name}",
            "sizeBytes": len(raw_bytes),
        }

    def record_deliverables(self, project_slug, deliverables):
        proj_dir, manifest = self.ensure_project(project_slug)
        merged = {d["relativePath"]: d for d in manifest.get("deliverables", []) if "relativePath" in d}
        for d in deliverables:
            if d.get("relativePath"):
                merged[d["relativePath"]] = d
        manifest["deliverables"] = list(merged.values())
        manifest["updatedAt"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
        (proj_dir / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
        return manifest

    def resolve_safe_project_file(self, project_slug, rel_path):
        proj_dir, _ = self._safe_project_dir(project_slug)
        clean_rel = str(rel_path or "").lstrip("/")
        candidate = (proj_dir / clean_rel).resolve()
        if not str(candidate).startswith(str(proj_dir) + os.sep):
            raise ValueError("Path escapes project directory.")
        if not candidate.exists() or not candidate.is_file():
            raise FileNotFoundError(f"File not found: {clean_rel}")
        return candidate
