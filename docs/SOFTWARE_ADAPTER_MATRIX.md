# SOFTWARE ADAPTER CAPABILITY MATRIX
## Development Mac Inspection Results & Supported Interfaces

**Audited Host:** macOS `27.2` (`Build 26B123`) • Apple Silicon (`arm64`) • `Python 3.14.2`

---

## Adapter 1: Blender (`BlenderAdapter` — PHASE 3 TESTED & ACTIVE)
- **Installed on Dev Mac:** Yes — `/Applications/Blender.app`
- **Verified Version:** `Blender 5.3.0` (`org.blenderfoundation.blender`)
- **Executable & Embedded Python:** `/Applications/Blender.app/Contents/MacOS/Blender` + embedded Python `3.13`
- **Automation Interface:** Official Blender Python API (`bpy`) executed via `--background --python <script>` or launched interactively in Blender GUI.
- **Verified Operations:**
  - Scene creation & object hierarchy (`bpy.data.objects`, collections)
  - Architectural geometry, multi-material PBR shading (`Principled BSDF`), glass/concrete/wood/metal shaders
  - Lighting (`SUN` sky + interior warm `POINT`/`AREA` fixtures) & `CAMERA` framing (`Track To` constraints)
  - Modifiers (`BEVEL`, `SOLIDIFY`, `ARRAY`), Geometry Nodes setup, Animation keyframes, UV/image texture attachment
  - Offline/Cycles/EEVEE rendering (`BLENDER_EEVEE_NEXT` / `CYCLES`) to high-res PNG previews + saving real editable `.blend` files (`bpy.ops.wm.save_as_mainfile`) + reopening native `.blend` cleanly in Blender GUI!

---

## Adapter 2: Blackmagic Design DaVinci Resolve (`ResolveAdapter` — PHASE 5 READY)
- **Installed on Dev Mac:** Yes — `/Applications/DaVinci Resolve/DaVinci Resolve.app`
- **Verified Version:** `21.1.0` (`com.blackmagic-design.DaVinciResolve`)
- **Official Interface:** `/Library/Application Support/Blackmagic Design/DaVinci Resolve/Developer/Scripting/Modules/DaVinciResolveScript.py` + `fusionscript.so`
- **Known Limitations:** External scripting API (`External scripting using = Local`) requires **DaVinci Resolve Studio** and an active running instance past the project splash screen. Fine UI-only grading/trimming controls are not exposed in `DaVinciResolveScript` and require Accessibility UI actions when authorized.

---

## Adapter 3: Adobe Premiere Pro (`PremiereAdapter` — ROADMAP / NOT INSTALLED ON DEV MAC)
- **Installed on Dev Mac:** **Not Detected** (`installed: false`)
- **Planned Official Interface:** Adobe UXP (`uxp` panel plugin / CEP ExtendScript fallback for legacy installs — note CEP ExtendScript is deprecated in favor of UXP in modern CC releases).
- **Capabilities Scope:** Project creation, sequence assembly, media import, bins, transitions, Essential Graphics titles, audio ducking, Adobe Media Encoder export, editable `.prproj`.

---

## Adapter 4: Adobe After Effects (`AfterEffectsAdapter` — ROADMAP / NOT INSTALLED ON DEV MAC)
- **Installed on Dev Mac:** **Not Detected** (`installed: false`)
- **Planned Official Interface:** ExtendScript `.jsx` via `osascript` / After Effects headless `aerender` + CEP/UXP bridge.
- **Capabilities Scope:** Compositions, nested precomps, 2D/3D layers, shape/text animation, keyframes, native `.aep` saving & `aerender` delivery.

---

## Adapter 5: SideFX Houdini (`HoudiniAdapter` — ROADMAP / NOT INSTALLED ON DEV MAC)
- **Installed on Dev Mac:** **Not Detected** (`installed: false`)
- **Planned Official Interface:** Houdini Object Model (`hou` Python module via `hython` / `$HFS/houdini/python3.11libs`).
- **Capabilities Scope:** SOP/DOP/LOP/COP node networks, procedural geometry, lighting/Solaris USD stage, Karma/Mantra render, native `.hip` / `.hiplc` saving matching active license.
