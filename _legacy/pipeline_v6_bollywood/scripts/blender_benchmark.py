"""Head-to-head benchmark of Open-Source Blender engines (Workbench, EEVEE, Cycles Fast, Cycles HQ)
rendering the exact same 720x1280 Hero Beat composition (Chai + Iron + Vitamin C).

Run inside xvfb-run for EEVEE compatibility:
  xvfb-run -a blender --background --python scripts/blender_benchmark.py
"""

import json
import sys
import time
from pathlib import Path
from mathutils import Vector
import bpy

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import build_blender_cast as bbc  # noqa: E402

OUT_DIR = ROOT / "output" / "bench"
OUT_DIR.mkdir(parents=True, exist_ok=True)


def build_hero_beat_scene():
    bbc.clear_scene()
    scene = bpy.context.scene

    scene.render.resolution_x = 720
    scene.render.resolution_y = 1280
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"

    vt_items = [e.identifier for e in scene.view_settings.bl_rna.properties["view_transform"].enum_items]
    scene.view_settings.view_transform = "AgX" if "AgX" in vt_items else "Filmic"
    look_items = [e.identifier for e in scene.view_settings.bl_rna.properties["look"].enum_items]
    if "AgX - Medium High Contrast" in look_items:
        scene.view_settings.look = "AgX - Medium High Contrast"

    # Rich burgundy-crimson studio environment matching Beat 4
    world = bpy.data.worlds.new("BollywoodWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (0.16, 0.035, 0.05, 1.0)
    bg.inputs["Strength"].default_value = 0.55

    # Stage floor
    m_floor = bbc.make_mat("Stage_Floor", (0.28, 0.06, 0.08), roughness=0.58)
    bpy.ops.mesh.primitive_plane_add(size=24.0, location=(0, 1.5, -1.04))
    floor = bpy.context.active_object
    floor.data.materials.append(m_floor)

    # 3-Point + Golden Hero Rim Lights
    bpy.ops.object.light_add(type="AREA", location=(-3.4, -4.4, 3.6), rotation=(0.95, 0, -0.68))
    key = bpy.context.active_object
    key.data.energy = 420.0
    key.data.size = 3.2
    key.data.color = (1.0, 0.96, 0.88)

    bpy.ops.object.light_add(type="AREA", location=(3.8, -3.8, 1.8), rotation=(1.18, 0, 0.78))
    fill = bpy.context.active_object
    fill.data.energy = 140.0
    fill.data.size = 4.2
    fill.data.color = (1.0, 0.78, 0.58)

    bpy.ops.object.light_add(type="AREA", location=(0.0, 3.4, 3.4), rotation=(-0.92, 0, 3.14))
    rim = bpy.context.active_object
    rim.data.energy = 520.0
    rim.data.size = 2.8
    rim.data.color = (1.0, 0.90, 0.45)

    # Spawn exact locked cast characters in Beat 4 hero trio
    chai = bbc.build_chai((-1.08, 0.15, -0.09))
    chai.rotation_euler = (0, 0, 0.32)

    vitc = bbc.build_vitamin_c((-0.08, -0.15, 0.02))
    vitc.rotation_euler = (0, 0, 0.04)

    iron = bbc.build_iron((1.08, 0.12, -0.13))
    iron.rotation_euler = (0, 0, -0.30)

    # Camera looking smoothly from -Y with mild 2-frame push-in animation
    bpy.ops.object.camera_add(location=(0.0, -5.95, 0.35))
    cam = bpy.context.active_object
    cam.data.lens = 46.0
    direction = Vector((0.0, 0.0, 0.08)) - cam.location
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam

    return scene, cam


def configure_eevee(scene):
    scene.render.engine = "BLENDER_EEVEE"
    scene.eevee.taa_render_samples = 16
    scene.eevee.use_bloom = True
    scene.eevee.bloom_intensity = 0.06
    scene.eevee.use_ssr = True
    scene.eevee.use_ssr_refraction = True
    scene.eevee.use_soft_shadows = True
    # Enable screen-space refraction on transparent Chai glass materials
    for mat in bpy.data.materials:
        if mat.name.startswith(("Chai_Glass", "Chai_Lens")):
            mat.use_screen_refraction = True
            mat.refraction_depth = 0.08
            mat.blend_method = "BLEND" if mat.name.startswith("Chai_Glass") else "OPAQUE"
        elif mat.name.startswith("Chai_SteamSoft"):
            mat.blend_method = "BLEND"
            mat.shadow_method = "NONE"


def configure_cycles(scene, samples, max_bounces):
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = samples
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.03
    scene.cycles.use_denoising = False
    scene.cycles.max_bounces = max_bounces
    scene.cycles.diffuse_bounces = min(2, max_bounces)
    scene.cycles.glossy_bounces = min(3, max_bounces)
    scene.cycles.transmission_bounces = min(6, max_bounces)
    scene.cycles.transparent_max_bounces = 6
    scene.cycles.caustics_reflective = False
    scene.cycles.caustics_refractive = False
    scene.cycles.sample_clamp_indirect = 3.0


def configure_workbench(scene):
    scene.render.engine = "BLENDER_WORKBENCH"
    scene.display.shading.light = "STUDIO"
    scene.display.shading.color_type = "MATERIAL"
    scene.display.shading.show_shadows = True
    scene.display.shading.show_specular_highlight = True


def bench_engine(scene, cam, engine_id, label, num_frames=3):
    frame_times = []
    out_png = OUT_DIR / f"{engine_id}.png"
    for idx in range(num_frames):
        cam.location.y = -5.95 + idx * 0.14
        direction = Vector((0.0, 0.0, 0.08)) - cam.location
        cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = str(out_png if idx == 0 else OUT_DIR / f"{engine_id}_f{idx}.png")
        t0 = time.time()
        bpy.ops.render.render(write_still=True)
        dt = time.time() - t0
        frame_times.append(round(dt, 3))
        print(f"[{engine_id}] frame {idx+1}/{num_frames}: {dt:.3f}s", flush=True)

    steady_sec = sum(frame_times[1:]) / max(1, len(frame_times) - 1) if len(frame_times) > 1 else frame_times[0]
    return {
        "engine_id": engine_id,
        "label": label,
        "cold_frame_sec": frame_times[0],
        "steady_sec_per_frame": round(steady_sec, 3),
        "projected_1350_frames_min": round((steady_sec * 1350.0) / 60.0, 1),
        "frame_times_sec": frame_times,
        "sample_png": str(out_png.relative_to(ROOT)),
    }


def main():
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    mode = argv[0] if argv else "all"

    scene, cam = build_hero_beat_scene()
    out_json = OUT_DIR / "blender_bench_results.json"
    existing = {}
    if out_json.exists():
        try:
            for item in json.loads(out_json.read_text()).get("results", []):
                existing[item["engine_id"]] = item
        except Exception:
            pass

    if mode in ("all", "blender_workbench"):
        configure_workbench(scene)
        r = bench_engine(scene, cam, "blender_workbench", "Blender 4.0 Workbench (OpenGL Studio)", num_frames=2)
        existing[r["engine_id"]] = r
    if mode in ("all", "blender_eevee"):
        configure_eevee(scene)
        r = bench_engine(scene, cam, "blender_eevee", "Blender 4.0 EEVEE (16 TAA + SSR + Bloom)", num_frames=2)
        existing[r["engine_id"]] = r
    if mode in ("all", "blender_cycles_fast"):
        configure_cycles(scene, samples=16, max_bounces=4)
        r = bench_engine(scene, cam, "blender_cycles_fast", "Blender 4.0 Cycles Fast (16s Adaptive)", num_frames=2)
        existing[r["engine_id"]] = r
    if mode in ("all", "blender_cycles_hq"):
        configure_cycles(scene, samples=64, max_bounces=8)
        r = bench_engine(scene, cam, "blender_cycles_hq", "Blender 4.0 Cycles Cinema (64s Raytraced)", num_frames=1)
        existing[r["engine_id"]] = r

    out_json.write_text(json.dumps({"resolution": "720x1280", "results": list(existing.values())}, indent=2))
    print(f"Saved Blender benchmark results ({mode}) -> {out_json}", flush=True)


if __name__ == "__main__":
    main()
