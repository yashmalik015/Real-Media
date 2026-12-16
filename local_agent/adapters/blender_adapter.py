"""
AW Local Agent — Blender 5.x Python (bpy) Adapter.
Generates genuine editable .blend scenes, imports uploaded 3D/texture assets,
applies architectural & lighting operations, renders PNG previews via local Metal/CPU,
and opens native .blend projects inside Blender GUI.
"""

import json
import os
import platform
import plistlib
import subprocess
from pathlib import Path
from .base import CreativeAppAdapter

DESTRUCTIVE_OPS = {"reset_scene", "overwrite_deliverable"}


def _find_blender_app():
    if platform.system() == "Darwin":
        candidates = [
            Path("/Applications/Blender.app"),
            Path.home() / "Applications/Blender.app",
        ]
        for app in candidates:
            exe = app / "Contents/MacOS/Blender"
            if exe.exists():
                return app, exe
    elif platform.system() == "Windows":
        for ver in ["5.3", "5.0", "4.3", "4.2"]:
            exe = Path(f"C:/Program Files/Blender Foundation/Blender {ver}/blender.exe")
            if exe.exists():
                return exe.parent, exe
    return None, None


class BlenderAdapter(CreativeAppAdapter):
    app_id = "blender"
    display_name = "Blender"
    category = "3D Modeling, Architecture, Materials & Rendering"
    native_extension = ".blend"

    def detect(self):
        app_path, exe_path = _find_blender_app()
        version = None
        if app_path and platform.system() == "Darwin":
            plist = app_path / "Contents/Info.plist"
            if plist.exists():
                try:
                    with open(plist, "rb") as f:
                        version = plistlib.load(f).get("CFBundleShortVersionString")
                except Exception:
                    pass
        if not version and exe_path:
            try:
                out = subprocess.check_output([str(exe_path), "--version"], text=True, timeout=6)
                version = out.splitlines()[0].replace("Blender", "").strip()
            except Exception:
                pass

        running = False
        if platform.system() == "Darwin":
            try:
                out = subprocess.check_output(["pgrep", "-x", "Blender"], text=True, stderr=subprocess.DEVNULL)
                running = bool(out.strip())
            except Exception:
                running = False

        return {
            "appId": self.app_id,
            "name": self.display_name,
            "category": self.category,
            "installed": bool(exe_path),
            "running": running,
            "version": version,
            "bundlePath": str(app_path) if app_path else None,
            "executable": str(exe_path) if exe_path else None,
            "nativeExtension": self.native_extension,
            "capabilities": [
                "build_modern_commercial_building",
                "create_product_studio_scene",
                "set_lighting_mood",
                "update_material_palette",
                "set_camera_preset",
                "add_uploaded_asset",
                "render_preview",
                "open_in_gui",
            ],
        }

    def launch(self, project_file=None):
        app_path, exe_path = _find_blender_app()
        if not exe_path:
            return {"ok": False, "error": "Blender is not installed on this computer."}
        if platform.system() == "Darwin":
            cmd = ["open", "-a", str(app_path)]
            if project_file and Path(project_file).exists():
                cmd.append(str(project_file))
            subprocess.Popen(cmd)
        else:
            cmd = [str(exe_path)]
            if project_file and Path(project_file).exists():
                cmd.append(str(project_file))
            subprocess.Popen(cmd)
        return {"ok": True, "launched": True, "projectFile": str(project_file or "")}

    def _run_bpy_script(self, script_code, blend_in, proj_dir, cancel_event=None, timeout=180):
        _, exe_path = _find_blender_app()
        if not exe_path:
            return {"ok": False, "error": "Blender executable not found."}

        script_path = proj_dir / "Working_Files" / "aw_blender_task.py"
        result_path = proj_dir / "Working_Files" / "aw_blender_result.json"
        if result_path.exists():
            result_path.unlink()
        script_path.write_text(script_code, encoding="utf-8")

        cmd = [str(exe_path), "--background"]
        if blend_in and Path(blend_in).exists():
            cmd.append(str(blend_in))
        cmd.extend(["--python-exit-code", "1", "--python", str(script_path)])

        proc = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
        stdout_lines = []
        import time
        start = time.time()
        while proc.poll() is None:
            if cancel_event and cancel_event.is_set():
                proc.terminate()
                return {"ok": False, "cancelled": True, "error": "Operation stopped by user."}
            if time.time() - start > timeout:
                proc.kill()
                return {"ok": False, "error": f"Blender execution timed out after {timeout}s."}
            time.sleep(0.2)

        rem = proc.stdout.read() if proc.stdout else ""
        stdout_lines.append(rem)
        log_file = proj_dir / "Logs" / "blender_last.log"
        log_file.write_text("\n".join(stdout_lines), encoding="utf-8")

        if proc.returncode != 0:
            tail = "\n".join(rem.splitlines()[-12:])
            return {"ok": False, "error": f"Blender exited with code {proc.returncode}: {tail}"}

        if result_path.exists():
            return json.loads(result_path.read_text(encoding="utf-8"))
        return {"ok": True}

    def execute_operation(self, operation, params, proj_dir, manifest, cancel_event=None, confirmed=False):
        params = params or {}
        if operation in DESTRUCTIVE_OPS and not confirmed:
            return {"ok": False, "requiresConfirmation": True, "action": operation}

        slug = manifest.get("slug") or proj_dir.name
        blend_path = proj_dir / "Native_Projects" / f"{slug}.blend"
        preview_path = proj_dir / "Previews" / f"{slug}_preview.png"
        result_path = proj_dir / "Working_Files" / "aw_blender_result.json"

        if operation == "open_in_gui":
            return self.launch(blend_path if blend_path.exists() else None)

        if operation in {"build_modern_commercial_building", "build_scene"}:
            palette = str(params.get("palette", "terracotta")).lower()
            mood = str(params.get("mood", "golden_hour")).lower()
            floors = max(2, min(5, int(params.get("floors", 3))))
            sign_text = str(params.get("brandText", manifest.get("name", "ASSETS WEBER"))).strip()[:28] or "ASSETS WEBER"
            width_px = int(params.get("renderWidth", 1024))
            height_px = int(params.get("renderHeight", 576))
            script = _make_commercial_building_script(
                blend_out=str(blend_path),
                preview_out=str(preview_path),
                result_out=str(result_path),
                input_dir=str(proj_dir / "Input_Assets"),
                palette=palette,
                mood=mood,
                floors=floors,
                sign_text=sign_text,
                render_w=width_px,
                render_h=height_px,
            )
            res = self._run_bpy_script(script, None, proj_dir, cancel_event=cancel_event, timeout=200)
            if not res.get("ok"):
                return res
            deliverables = []
            if blend_path.exists():
                deliverables.append({
                    "kind": "native_project",
                    "name": blend_path.name,
                    "relativePath": f"Native_Projects/{blend_path.name}",
                    "sizeBytes": blend_path.stat().st_size,
                    "app": "Blender 5.x (.blend)",
                })
            if preview_path.exists():
                deliverables.append({
                    "kind": "render_preview",
                    "name": preview_path.name,
                    "relativePath": f"Previews/{preview_path.name}",
                    "sizeBytes": preview_path.stat().st_size,
                    "app": "Blender Render (PNG)",
                })
            return {
                **res,
                "deliverables": deliverables,
                "previewRelPath": f"Previews/{preview_path.name}" if preview_path.exists() else None,
                "nativeProjectRelPath": f"Native_Projects/{blend_path.name}" if blend_path.exists() else None,
            }

        if operation in {"set_lighting_mood", "update_material_palette", "set_camera_preset", "render_preview", "add_uploaded_asset"}:
            if not blend_path.exists():
                return {"ok": False, "error": "No editable .blend project exists yet. Build a scene first."}
            script = _make_patch_scene_script(
                operation=operation,
                params=params,
                blend_out=str(blend_path),
                preview_out=str(preview_path),
                result_out=str(result_path),
                input_dir=str(proj_dir / "Input_Assets"),
            )
            res = self._run_bpy_script(script, blend_path, proj_dir, cancel_event=cancel_event, timeout=180)
            if not res.get("ok"):
                return res
            deliverables = []
            if blend_path.exists():
                deliverables.append({
                    "kind": "native_project",
                    "name": blend_path.name,
                    "relativePath": f"Native_Projects/{blend_path.name}",
                    "sizeBytes": blend_path.stat().st_size,
                    "app": "Blender 5.x (.blend)",
                })
            if preview_path.exists():
                deliverables.append({
                    "kind": "render_preview",
                    "name": preview_path.name,
                    "relativePath": f"Previews/{preview_path.name}",
                    "sizeBytes": preview_path.stat().st_size,
                    "app": "Blender Render (PNG)",
                })
            return {
                **res,
                "deliverables": deliverables,
                "previewRelPath": f"Previews/{preview_path.name}" if preview_path.exists() else None,
                "nativeProjectRelPath": f"Native_Projects/{blend_path.name}" if blend_path.exists() else None,
            }

        return {"ok": False, "error": f"Unsupported Blender operation: {operation}"}


def _shared_bpy_helpers():
    return '''
import bpy, json, math, os
from pathlib import Path

def set_bsdf(mat, base_color, metallic=0.0, roughness=0.45, transmission=0.0, emission=None, emission_strength=0.0):
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
    if not bsdf:
        nt.nodes.clear()
        bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
        out = nt.nodes.new("ShaderNodeOutputMaterial")
        nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    if "Base Color" in bsdf.inputs:
        bsdf.inputs["Base Color"].default_value = base_color
    if "Metallic" in bsdf.inputs:
        bsdf.inputs["Metallic"].default_value = metallic
    if "Roughness" in bsdf.inputs:
        bsdf.inputs["Roughness"].default_value = roughness
    for t_key in ("Transmission Weight", "Transmission"):
        if t_key in bsdf.inputs:
            bsdf.inputs[t_key].default_value = transmission
    if emission is not None:
        for e_key in ("Emission Color", "Emission"):
            if e_key in bsdf.inputs:
                bsdf.inputs[e_key].default_value = emission
        if "Emission Strength" in bsdf.inputs:
            bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat

def get_render_engine():
    engines = {e.identifier for e in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items}
    for cand in ("BLENDER_EEVEE_NEXT", "BLENDER_EEVEE", "CYCLES"):
        if cand in engines:
            return cand
    return "CYCLES"

def configure_world_mood(mood):
    world = bpy.context.scene.world
    if not world:
        world = bpy.data.worlds.new("AW_World")
        bpy.context.scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")
    if mood == "night_architectural":
        bg.inputs["Color"].default_value = (0.015, 0.022, 0.045, 1.0)
        bg.inputs["Strength"].default_value = 0.65
        nt.links.new(bg.outputs["Background"], out.inputs["Surface"])
    elif mood == "overcast_daylight":
        bg.inputs["Color"].default_value = (0.55, 0.62, 0.72, 1.0)
        bg.inputs["Strength"].default_value = 1.2
        nt.links.new(bg.outputs["Background"], out.inputs["Surface"])
    else:
        sky = nt.nodes.new("ShaderNodeTexSky")
        if hasattr(sky, "sky_type"):
            sky_enums = {e.identifier for e in sky.bl_rna.properties["sky_type"].enum_items}
            for cand in ("MULTIPLE_SCATTERING", "SINGLE_SCATTERING", "NISHITA", "PREETHAM"):
                if cand in sky_enums:
                    sky.sky_type = cand
                    break
        if hasattr(sky, "sun_elevation"):
            sky.sun_elevation = math.radians(18.0 if mood == "golden_hour" else 42.0)
        if hasattr(sky, "sun_rotation"):
            sky.sun_rotation = math.radians(225.0)
        bg.inputs["Strength"].default_value = 0.24 if mood == "golden_hour" else 0.35
        nt.links.new(sky.outputs["Color"], bg.inputs["Color"])
        nt.links.new(bg.outputs["Background"], out.inputs["Surface"])
    try:
        bpy.context.scene.view_settings.view_transform = "AgX"
        bpy.context.scene.view_settings.exposure = -0.85
    except Exception:
        pass
'''


def _make_commercial_building_script(blend_out, preview_out, result_out, input_dir, palette, mood, floors, sign_text, render_w, render_h):
    return f'''{_shared_bpy_helpers()}

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# Collections
def make_col(name):
    c = bpy.data.collections.new(name)
    scene.collection.children.link(c)
    return c

col_struct = make_col("01_Structure")
col_facade = make_col("02_Jaali_Facade")
col_glass = make_col("03_Glazing_Interior")
col_site = make_col("04_Site_Landscaping")
col_lights = make_col("05_Lighting_Camera")

def move_to(obj, col):
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    col.objects.link(obj)

# Palette definitions
PALETTES = {{
    "terracotta": {{
        "accent": (0.36, 0.09, 0.04, 1.0),
        "wall": (0.68, 0.64, 0.58, 1.0),
        "concrete": (0.18, 0.18, 0.19, 1.0),
        "timber": (0.14, 0.06, 0.025, 1.0),
        "brass": (0.62, 0.44, 0.16, 1.0),
    }},
    "minimal_concrete": {{
        "accent": (0.12, 0.13, 0.15, 1.0),
        "wall": (0.58, 0.58, 0.57, 1.0),
        "concrete": (0.15, 0.16, 0.18, 1.0),
        "timber": (0.20, 0.11, 0.05, 1.0),
        "brass": (0.55, 0.55, 0.60, 1.0),
    }},
    "sandstone": {{
        "accent": (0.48, 0.33, 0.18, 1.0),
        "wall": (0.72, 0.66, 0.55, 1.0),
        "concrete": (0.24, 0.22, 0.19, 1.0),
        "timber": (0.14, 0.07, 0.03, 1.0),
        "brass": (0.68, 0.48, 0.18, 1.0),
    }},
}}
pal = PALETTES.get({json.dumps(palette)}, PALETTES["terracotta"])

mat_pavement = set_bsdf(bpy.data.materials.new("Mat_KotaStone_Pavement"), (0.07, 0.075, 0.085, 1.0), roughness=0.58)
mat_plinth = set_bsdf(bpy.data.materials.new("Mat_Sandstone_Plinth"), (0.28, 0.25, 0.21, 1.0), roughness=0.65)
mat_wall = set_bsdf(bpy.data.materials.new("Mat_Stucco_Wall"), pal["wall"], roughness=0.65)
mat_accent = set_bsdf(bpy.data.materials.new("Mat_Terracotta_Feature"), pal["accent"], roughness=0.55)
mat_concrete = set_bsdf(bpy.data.materials.new("Mat_Exposed_Concrete"), pal["concrete"], roughness=0.72)
mat_timber = set_bsdf(bpy.data.materials.new("Mat_Teak_Louvers"), pal["timber"], roughness=0.40)
mat_mullion = set_bsdf(bpy.data.materials.new("Mat_Anodized_Black"), (0.02, 0.02, 0.025, 1.0), metallic=0.9, roughness=0.25)
mat_brass = set_bsdf(bpy.data.materials.new("Mat_Brushed_Brass"), pal["brass"], metallic=0.94, roughness=0.22)
mat_glass = set_bsdf(bpy.data.materials.new("Mat_CurtainWall_Glass"), (0.08, 0.14, 0.18, 1.0), metallic=0.15, roughness=0.04, transmission=0.68)
mat_glow = set_bsdf(bpy.data.materials.new("Mat_Warm_Interior_Glow"), (1.0, 0.85, 0.62, 1.0), emission=(1.0, 0.72, 0.36, 1.0), emission_strength=4.5)
mat_foliage = set_bsdf(bpy.data.materials.new("Mat_Planter_Foliage"), (0.04, 0.14, 0.045, 1.0), roughness=0.68)
mat_sign = set_bsdf(bpy.data.materials.new("Mat_Brand_Sign"), (0.95, 0.95, 0.96, 1.0), metallic=0.4, roughness=0.2, emission=(1.0, 0.25, 0.35, 1.0), emission_strength=2.2)

def add_box(name, loc, dim, mat, col, bevel=0.03):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = dim
    bpy.ops.object.transform_apply(scale=True)
    if mat:
        obj.data.materials.append(mat)
    if bevel > 0:
        b = obj.modifiers.new("Bevel", "BEVEL")
        b.width = bevel
        b.segments = 2
    move_to(obj, col)
    return obj

# 1. Site Ground & Plinth Steps
add_box("Site_Road_Paving", (0, 0, -0.15), (95, 95, 0.3), mat_pavement, col_site, bevel=0.0)
add_box("Commercial_Plinth", (0, 0, 0.2), (16.5, 12.5, 0.4), mat_plinth, col_site, bevel=0.02)
add_box("Entry_Step_01", (0, -6.5, 0.08), (6.0, 1.0, 0.16), mat_plinth, col_site, bevel=0.02)

# 2. Structural Columns & Floor Slabs
floor_h = 3.4
num_floors = {floors}
for f in range(num_floors):
    z_base = 0.4 + f * floor_h
    slab_w = 13.6 if f == 0 else 14.4
    slab_d = 9.6 if f == 0 else 10.6
    # Slab
    add_box(f"Floor_Slab_{{f}}", (0, -0.2 if f > 0 else 0, z_base + floor_h - 0.15), (slab_w, slab_d, 0.32), mat_concrete, col_struct)

    if f == 0:
        # Ground floor retail glass box + setback core
        add_box("GF_Core_Wall", (0, 1.2, z_base + 1.6), (12.4, 6.2, 3.15), mat_wall, col_struct)
        add_box("GF_Storefront_Glass", (0, -4.1, z_base + 1.55), (11.6, 0.12, 3.05), mat_glass, col_glass, bevel=0.0)
        add_box("GF_Side_Glass_Left", (-5.85, -1.5, z_base + 1.55), (0.12, 5.2, 3.05), mat_glass, col_glass, bevel=0.0)
        add_box("GF_Interior_Ceiling_Glow", (0, -1.6, z_base + 2.95), (9.8, 3.6, 0.12), mat_glow, col_glass, bevel=0.0)
        for mx in (-5.8, -3.5, -1.2, 1.2, 3.5, 5.8):
            add_box(f"GF_Mullion_{{mx}}", (mx, -4.12, z_base + 1.55), (0.14, 0.22, 3.15), mat_mullion, col_glass, bevel=0.01)
    else:
        # Upper commercial volumes with staggered cantilever look
        shift_x = -0.35 if f % 2 == 1 else 0.35
        add_box(f"Upper_Volume_{{f}}", (shift_x, 0.4, z_base + 1.55), (12.8, 8.8, 3.1), mat_wall, col_struct)
        add_box(f"Upper_Window_Band_{{f}}", (shift_x, -4.05, z_base + 1.5), (9.6, 0.14, 2.3), mat_glass, col_glass, bevel=0.0)
        add_box(f"Upper_Interior_Glow_{{f}}", (shift_x, -2.5, z_base + 2.65), (8.4, 2.2, 0.1), mat_glow, col_glass, bevel=0.0)
        add_box(f"Terracotta_Portal_{{f}}", (shift_x + 3.4, -4.45, z_base + 1.55), (4.6, 0.85, 3.25), mat_accent, col_facade)

# 3. Architectural Corner Columns
for cx in (-6.1, 6.1):
    for cy in (-4.4, 4.2):
        add_box(f"Col_{{cx}}_{{cy}}", (cx, cy, 0.4 + (num_floors * floor_h) / 2), (0.48, 0.48, num_floors * floor_h), mat_concrete, col_struct, bevel=0.02)

# 4. Perforated Terracotta Jaali Screen + Teak Vertical Louvers (Modern Indian Facade Signature)
for row in range(6):
    for col_i in range(6):
        jx = -4.8 + col_i * 0.62
        jz = 4.55 + row * 0.52
        add_box(f"Jaali_Cell_{{row}}_{{col_i}}", (jx, -4.85, jz), (0.50, 0.22, 0.14), mat_accent, col_facade, bevel=0.015)
        add_box(f"Jaali_Post_{{row}}_{{col_i}}", (jx + 0.24, -4.85, jz + 0.22), (0.12, 0.22, 0.44), mat_accent, col_facade, bevel=0.01)

for li in range(9):
    lx = 1.6 + li * 0.46
    add_box(f"Teak_Fin_{{li}}", (lx, -4.75, 4.0 + (num_floors - 1) * floor_h / 2), (0.09, 0.34, (num_floors - 1) * floor_h - 0.3), mat_timber, col_facade, bevel=0.01)

# 5. Rooftop Parapet, Canopy & Illuminated Brand Fascia
roof_z = 0.4 + num_floors * floor_h
add_box("Rooftop_Canopy", (0.2, -0.4, roof_z + 0.18), (15.0, 11.2, 0.35), mat_concrete, col_struct)
add_box("Fascia_Brass_Trim", (0.2, -5.98, roof_z + 0.18), (14.6, 0.12, 0.38), mat_brass, col_facade, bevel=0.01)

bpy.ops.object.text_add(location=(-4.6, -5.9, roof_z + 0.55), rotation=(math.radians(90), 0, 0))
txt = bpy.context.active_object
txt.name = "Facade_Signage_Text"
txt.data.body = {json.dumps(sign_text)}
txt.data.extrude = 0.08
txt.data.bevel_depth = 0.015
txt.scale = (0.72, 0.72, 0.72)
txt.data.materials.append(mat_sign)
move_to(txt, col_facade)

# 6. Planters & Street Foliage
for px in (-7.2, 7.2):
    add_box(f"Planter_Box_{{px}}", (px, -5.2, 0.65), (1.3, 1.3, 0.55), mat_concrete, col_site)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=0.72, location=(px, -5.2, 1.45))
    tree = bpy.context.active_object
    tree.name = f"Planter_Tree_{{px}}"
    bpy.ops.object.shade_smooth()
    tree.data.materials.append(mat_foliage)
    move_to(tree, col_site)

# 7. Import Any Uploaded 3D Models (.glb/.gltf/.obj) from Input_Assets
in_path = Path({json.dumps(input_dir)})
imported_count = 0
if in_path.exists():
    for fpath in sorted(in_path.iterdir()):
        ext = fpath.suffix.lower()
        try:
            if ext in (".glb", ".gltf"):
                bpy.ops.import_scene.gltf(filepath=str(fpath))
                imported_count += 1
            elif ext == ".obj":
                bpy.ops.wm.obj_import(filepath=str(fpath))
                imported_count += 1
        except Exception:
            pass

# 8. Lighting & Nishita Sun Sky
configure_world_mood({json.dumps(mood)})
bpy.ops.object.light_add(type="SUN", location=(14, -18, 22))
sun = bpy.context.active_object
sun.name = "Main_Sun"
sun.data.energy = 3.2 if {json.dumps(mood)} != "night_architectural" else 0.25
sun.rotation_euler = (math.radians(58), math.radians(12), math.radians(38))
move_to(sun, col_lights)

bpy.ops.object.light_add(type="AREA", location=(0, -1.8, 3.0))
fill = bpy.context.active_object
fill.name = "Retail_Interior_Area"
fill.data.energy = 420.0
fill.data.color = (1.0, 0.78, 0.52)
fill.data.size = 6.0
move_to(fill, col_lights)

# 9. Architectural Camera & Track-To Target
bpy.ops.object.empty_add(location=(0, -1.0, 5.1))
target = bpy.context.active_object
target.name = "Camera_Target"
move_to(target, col_lights)

bpy.ops.object.camera_add(location=(19.5, -24.5, 7.6))
cam = bpy.context.active_object
cam.name = "Hero_Camera"
cam.data.lens = 30
con = cam.constraints.new(type="TRACK_TO")
con.target = target
con.track_axis = "TRACK_NEGATIVE_Z"
con.up_axis = "UP_Y"
scene.camera = cam
move_to(cam, col_lights)

# 10. Save Editable .blend & Render Preview PNG
scene.render.engine = get_render_engine()
scene.render.resolution_x = {render_w}
scene.render.resolution_y = {render_h}
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.render.filepath = {json.dumps(preview_out)}

bpy.ops.wm.save_as_mainfile(filepath={json.dumps(blend_out)})
bpy.ops.render.render(write_still=True)

summary = {{
    "ok": True,
    "blenderVersion": bpy.app.version_string,
    "renderEngine": scene.render.engine,
    "objectCount": len(bpy.data.objects),
    "materialCount": len(bpy.data.materials),
    "importedAssetCount": imported_count,
    "blendPath": {json.dumps(blend_out)},
    "previewPath": {json.dumps(preview_out)},
}}
with open({json.dumps(result_out)}, "w", encoding="utf-8") as rf:
    json.dump(summary, rf)
'''


def _make_patch_scene_script(operation, params, blend_out, preview_out, result_out, input_dir):
    return f'''{_shared_bpy_helpers()}

scene = bpy.context.scene
op = {json.dumps(operation)}
params = {json.dumps(params)}

if op == "set_lighting_mood":
    mood = str(params.get("mood", "golden_hour"))
    configure_world_mood(mood)
    sun = bpy.data.objects.get("Main_Sun")
    if sun and sun.type == "LIGHT":
        sun.data.energy = 0.25 if mood == "night_architectural" else 3.2
elif op == "update_material_palette":
    pal_name = str(params.get("palette", "sandstone"))
    accent_map = {{
        "terracotta": (0.58, 0.21, 0.12, 1.0),
        "minimal_concrete": (0.22, 0.23, 0.25, 1.0),
        "sandstone": (0.72, 0.55, 0.36, 1.0),
        "dark_obsidian": (0.07, 0.07, 0.09, 1.0),
    }}
    mat = bpy.data.materials.get("Mat_Terracotta_Feature")
    if mat:
        set_bsdf(mat, accent_map.get(pal_name, (0.72, 0.55, 0.36, 1.0)), roughness=0.55)
elif op == "set_camera_preset":
    preset = str(params.get("preset", "hero_3quarter"))
    cam = scene.camera
    presets = {{
        "hero_3quarter": (16.5, -18.5, 6.2, 35),
        "street_level": (9.5, -16.0, 2.1, 28),
        "aerial_axonometric": (20.0, -20.0, 15.0, 40),
        "close_up_facade": (-2.5, -12.0, 5.4, 50),
    }}
    if cam and preset in presets:
        x, y, z, lens = presets[preset]
        cam.location = (x, y, z)
        cam.data.lens = lens
elif op == "add_uploaded_asset":
    fname = str(params.get("filename", "")).strip()
    fpath = Path({json.dumps(input_dir)}) / os.path.basename(fname)
    if fpath.exists():
        ext = fpath.suffix.lower()
        if ext in (".glb", ".gltf"):
            bpy.ops.import_scene.gltf(filepath=str(fpath))
        elif ext == ".obj":
            bpy.ops.wm.obj_import(filepath=str(fpath))

scene.render.engine = get_render_engine()
scene.render.filepath = {json.dumps(preview_out)}
bpy.ops.wm.save_as_mainfile(filepath={json.dumps(blend_out)})
bpy.ops.render.render(write_still=True)

with open({json.dumps(result_out)}, "w", encoding="utf-8") as rf:
    json.dump({{
        "ok": True,
        "patchedOperation": op,
        "objectCount": len(bpy.data.objects),
        "renderEngine": scene.render.engine,
    }}, rf)
'''
