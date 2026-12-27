"""Build feature-film quality sculpted 3D cast in Blender 4.0 Cycles + export GLBs and 1080p char_lock_sheet.png.

Run via:
  blender --background --python scripts/build_blender_cast.py
"""

import math
import os
import sys
from pathlib import Path
import bpy
import bmesh
from mathutils import Euler, Vector

ROOT = Path(__file__).resolve().parent.parent
RENDERS_DIR = ROOT / "assets" / "renders"
MODELS_DIR = ROOT / "assets" / "models"
OUT_SHEET = ROOT / "output" / "char_lock_sheet.png"

RENDERS_DIR.mkdir(parents=True, exist_ok=True)
MODELS_DIR.mkdir(parents=True, exist_ok=True)
OUT_SHEET.parent.mkdir(parents=True, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for col in list(bpy.data.collections):
        bpy.data.collections.remove(col)


def set_smooth(obj):
    if obj.type != "MESH":
        return
    for poly in obj.data.polygons:
        poly.use_smooth = True


def add_subsurf(obj, levels=2, render_levels=3):
    mod = obj.modifiers.new("Subsurf", "SUBSURF")
    mod.levels = levels
    mod.render_levels = render_levels
    set_smooth(obj)
    return mod


def make_mat(name, base_color, metallic=0.0, roughness=0.4, transmission=0.0, ior=1.45,
             subsurface=0.0, coat=0.0, coat_rough=0.1, emission=None, emission_strength=0.0,
             bump_scale=0.0, noise_scale=35.0, voronoi_scale=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = (*base_color[:3], 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["IOR"].default_value = ior
    if "Transmission Weight" in bsdf.inputs:
        bsdf.inputs["Transmission Weight"].default_value = transmission
    elif "Transmission" in bsdf.inputs:
        bsdf.inputs["Transmission"].default_value = transmission
    if subsurface > 0 and "Subsurface Weight" in bsdf.inputs:
        bsdf.inputs["Subsurface Weight"].default_value = subsurface
        if "Subsurface Scale" in bsdf.inputs:
            bsdf.inputs["Subsurface Scale"].default_value = 0.012
        if "Subsurface Radius" in bsdf.inputs:
            bsdf.inputs["Subsurface Radius"].default_value = (0.8, 0.3, 0.2)
    if coat > 0 and "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
        bsdf.inputs["Coat Roughness"].default_value = coat_rough
    if emission is not None and "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = (*emission[:3], 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength

    if bump_scale > 0:
        tex_coord = nt.nodes.new("ShaderNodeTexCoord")
        bump = nt.nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = bump_scale
        bump.inputs["Distance"].default_value = 0.015
        if voronoi_scale > 0:
            vor = nt.nodes.new("ShaderNodeTexVoronoi")
            vor.inputs["Scale"].default_value = voronoi_scale
            vor.feature = "F1"
            ramp = nt.nodes.new("ShaderNodeValToRGB")
            ramp.color_ramp.elements[0].position = 0.0
            ramp.color_ramp.elements[0].color = (0.0, 0.0, 0.0, 1.0)
            ramp.color_ramp.elements[1].position = 0.45
            ramp.color_ramp.elements[1].color = (1.0, 1.0, 1.0, 1.0)
            nt.links.new(tex_coord.outputs["Object"], vor.inputs["Vector"])
            nt.links.new(vor.outputs["Distance"], ramp.inputs["Fac"])
            nt.links.new(ramp.outputs["Color"], bump.inputs["Height"])
        else:
            noise = nt.nodes.new("ShaderNodeTexNoise")
            noise.inputs["Scale"].default_value = noise_scale
            noise.inputs["Detail"].default_value = 6.0
            noise.inputs["Roughness"].default_value = 0.6
            nt.links.new(tex_coord.outputs["Object"], noise.inputs["Vector"])
            nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
        nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    if transmission > 0.5:
        lp = nt.nodes.new("ShaderNodeLightPath")
        math_add = nt.nodes.new("ShaderNodeMath")
        math_add.operation = "MAXIMUM"
        transp = nt.nodes.new("ShaderNodeBsdfTransparent")
        transp.inputs["Color"].default_value = (0.96, 0.97, 0.99, 1.0)
        mix_sh = nt.nodes.new("ShaderNodeMixShader")
        nt.links.new(lp.outputs["Is Shadow Ray"], math_add.inputs[0])
        nt.links.new(lp.outputs["Is Diffuse Ray"], math_add.inputs[1])
        nt.links.new(math_add.outputs["Value"], mix_sh.inputs["Fac"])
        nt.links.new(bsdf.outputs["BSDF"], mix_sh.inputs[1])
        nt.links.new(transp.outputs["BSDF"], mix_sh.inputs[2])
        nt.links.new(mix_sh.outputs["Shader"], out.inputs["Surface"])
    else:
        nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def make_curve_tube(name, pts, radii, mat, parent=None, bevel_res=6):
    curve_data = bpy.data.curves.new(name, type="CURVE")
    curve_data.dimensions = "3D"
    curve_data.resolution_u = 16
    curve_data.bevel_depth = 1.0
    curve_data.bevel_resolution = bevel_res
    curve_data.use_fill_caps = True

    spline = curve_data.splines.new("NURBS")
    spline.points.add(len(pts) - 1)
    for i, (pt, rad) in enumerate(zip(pts, radii)):
        spline.points[i].co = (pt[0], pt[1], pt[2], 1.0)
        spline.points[i].radius = rad
    spline.use_endpoint_u = True

    obj = bpy.data.objects.new(name, curve_data)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    if parent:
        obj.parent = parent
    return obj


def make_sphere(name, loc, scale, mat, segs=24, rings=16, parent=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segs, ring_count=rings, radius=1.0, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    set_smooth(obj)
    obj.data.materials.append(mat)
    if parent:
        obj.parent = parent
    return obj


def make_cylinder(name, loc, rot, r, depth, mat, verts=28, parent=None):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    set_smooth(obj)
    obj.data.materials.append(mat)
    if parent:
        obj.parent = parent
    return obj


def make_lathe(name, profile_rz, mat, segs=48, parent=None):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    rings = []
    for r, z in profile_rz:
        if r <= 0.0001:
            v = bm.verts.new((0.0, 0.0, z))
            rings.append([v])
        else:
            ring = []
            for s in range(segs):
                a = (s / segs) * math.pi * 2.0
                ring.append(bm.verts.new((math.cos(a) * r, math.sin(a) * r, z)))
            rings.append(ring)

    for i in range(len(rings) - 1):
        r0, r1 = rings[i], rings[i + 1]
        if len(r0) == 1 and len(r1) > 1:
            v0 = r0[0]
            for s in range(segs):
                bm.faces.new((v0, r1[(s + 1) % segs], r1[s]))
        elif len(r0) > 1 and len(r1) == 1:
            v1 = r1[0]
            for s in range(segs):
                bm.faces.new((r0[s], r0[(s + 1) % segs], v1))
        elif len(r0) > 1 and len(r1) > 1:
            for s in range(segs):
                ns = (s + 1) % segs
                bm.faces.new((r0[s], r0[ns], r1[ns], r1[s]))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    set_smooth(obj)
    obj.data.materials.append(mat)
    if parent:
        obj.parent = parent
    return obj


def add_cartoon_hand(prefix, loc, rot, palm_scale, mat, parent=None, open_pose=True):
    root = bpy.data.objects.new(f"{prefix}_hand_grp", None)
    bpy.context.collection.objects.link(root)
    root.location = loc
    root.rotation_euler = rot
    if parent:
        root.parent = parent
    # Palm
    make_sphere(f"{prefix}_palm", (0, 0, 0), palm_scale, mat, segs=18, rings=14, parent=root)
    # 4 Fingers + Thumb
    finger_offsets = [(-0.042, -0.02, -0.04), (-0.015, -0.025, -0.055), (0.015, -0.025, -0.055), (0.042, -0.02, -0.04)]
    for idx, fo in enumerate(finger_offsets):
        curl = 0.35 if open_pose else 0.9
        make_curve_tube(
            f"{prefix}_f{idx}",
            [fo, (fo[0], fo[1] - 0.025 * curl, fo[2] - 0.035), (fo[0], fo[1] - 0.045 * curl, fo[2] - 0.06)],
            [0.017, 0.015, 0.013],
            mat,
            parent=root,
        )
    # Thumb
    make_curve_tube(
        f"{prefix}_thumb",
        [(0.045, -0.015, 0.0), (0.072, -0.035, -0.022), (0.078, -0.045, -0.045)],
        [0.020, 0.017, 0.014],
        mat,
        parent=root,
    )
    return root


def add_pixar_eye(prefix, loc, radius, mat_white, mat_iris, mat_pupil, parent=None,
                  look_offset=(0.0, 0.0), wink=False, lid_mat=None):
    grp = bpy.data.objects.new(f"{prefix}_grp", None)
    bpy.context.collection.objects.link(grp)
    grp.location = loc
    if parent:
        grp.parent = parent
    if wink and lid_mat is not None:
        make_curve_tube(
            f"{prefix}_wink",
            [(-radius * 0.95, 0, 0.02), (0, -0.02, radius * 0.35), (radius * 0.95, 0, 0.02)],
            [0.018, 0.022, 0.018],
            lid_mat,
            parent=grp,
        )
        return grp

    make_sphere(f"{prefix}_sclera", (0, 0, 0), (radius, radius * 0.72, radius), mat_white, segs=24, rings=18, parent=grp)
    ix, iz = look_offset
    make_sphere(
        f"{prefix}_iris",
        (ix, -radius * 0.56, iz),
        (radius * 0.54, radius * 0.28, radius * 0.54),
        mat_iris,
        segs=20,
        rings=14,
        parent=grp,
    )
    make_sphere(
        f"{prefix}_pupil",
        (ix, -radius * 0.68, iz),
        (radius * 0.30, radius * 0.20, radius * 0.30),
        mat_pupil,
        segs=16,
        rings=12,
        parent=grp,
    )
    # Specular sparkle dot
    mat_spec = make_mat(f"{prefix}_spec_mat", (1, 1, 1), roughness=0.05, emission=(1, 1, 1), emission_strength=1.5)
    make_sphere(
        f"{prefix}_glint",
        (ix + radius * 0.16, -radius * 0.73, iz + radius * 0.18),
        (radius * 0.12, radius * 0.08, radius * 0.12),
        mat_spec,
        segs=10,
        rings=8,
        parent=grp,
    )
    return grp


# ==============================================================================
# 1. CHAI (Fluted Cutting-Glass + Tea + Steam + Wayfarers + Watch + Sneakers)
# ==============================================================================
def build_chai(root_loc=(0, 0, 0)):
    root = bpy.data.objects.new("Chai_Root", None)
    bpy.context.collection.objects.link(root)
    root.location = root_loc

    m_glass = make_mat("Chai_Glass", (0.97, 0.99, 1.0), metallic=0.0, roughness=0.015, transmission=0.95, ior=1.48, coat=0.9)
    m_tea = make_mat("Chai_Tea", (0.58, 0.24, 0.04), roughness=0.20, subsurface=0.06)
    m_froth = make_mat("Chai_Froth", (0.84, 0.62, 0.38), roughness=0.58, bump_scale=0.18, noise_scale=95.0)
    m_steam = make_mat("Chai_Steam", (0.96, 0.95, 0.93), roughness=0.85, transmission=0.65)
    m_frame = make_mat("Chai_Wayfarer", (0.008, 0.008, 0.012), roughness=0.18, coat=0.95)
    m_lens = make_mat("Chai_Lens", (0.010, 0.008, 0.006), roughness=0.04, transmission=0.16, ior=1.52, coat=1.0)
    m_silver = make_mat("Chai_Silver", (0.90, 0.92, 0.95), metallic=0.96, roughness=0.12)
    m_gold = make_mat("Chai_Gold", (0.90, 0.68, 0.14), metallic=0.95, roughness=0.16)
    m_brow = make_mat("Chai_Brow", (0.09, 0.035, 0.012), roughness=0.55, bump_scale=0.08, noise_scale=80.0)
    m_skin = make_mat("Chai_Skin", (0.58, 0.27, 0.09), roughness=0.36, subsurface=0.06)
    m_sneaker = make_mat("Chai_Sneaker", (0.24, 0.09, 0.035), roughness=0.44, bump_scale=0.08, noise_scale=65.0)
    m_sole = make_mat("Chai_Sole", (0.90, 0.86, 0.78), roughness=0.52)
    m_teeth = make_mat("Chai_Teeth", (0.96, 0.96, 0.96), roughness=0.15)
    m_cavity = make_mat("Chai_Cavity", (0.14, 0.04, 0.015), roughness=0.75)

    # Fluted glass wall via custom bmesh + Solidify + Subsurf
    mesh = bpy.data.meshes.new("Chai_Glass_Mesh")
    bm = bmesh.new()
    flutes = 12
    segs_r = flutes * 6
    segs_z = 22
    h = 1.44
    z0 = -0.35
    rings = []
    for iz in range(segs_z + 1):
        v = iz / segs_z
        z = z0 + v * h
        r_base = 0.405 + (0.555 - 0.405) * v
        flute_mask = math.sin(v * math.pi) * (1.0 if v < 0.88 else 0.25)
        ring = []
        for ir in range(segs_r):
            a = (ir / segs_r) * math.pi * 2.0
            flute = (abs(math.cos(a * flutes * 0.5)) ** 0.75) * 0.022 * flute_mask
            r = r_base + flute
            ring.append(bm.verts.new((math.cos(a) * r, math.sin(a) * r, z)))
        rings.append(ring)
    for iz in range(segs_z):
        for ir in range(segs_r):
            nir = (ir + 1) % segs_r
            bm.faces.new((rings[iz][ir], rings[iz][nir], rings[iz + 1][nir], rings[iz + 1][ir]))
    # Bottom crystal cap
    center_b = bm.verts.new((0, 0, z0))
    for ir in range(segs_r):
        bm.faces.new((center_b, rings[0][(ir + 1) % segs_r], rings[0][ir]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    glass_obj = bpy.data.objects.new("Chai_GlassWall", mesh)
    bpy.context.collection.objects.link(glass_obj)
    glass_obj.parent = root
    glass_obj.data.materials.append(m_glass)
    sol = glass_obj.modifiers.new("Solidify", "SOLIDIFY")
    sol.thickness = 0.038
    sol.offset = -1.0
    add_subsurf(glass_obj, 1, 2)

    # Thick glass bottom puck & rolled top rim
    make_cylinder("Chai_BasePuck", (0, 0, z0 + 0.075), (0, 0, 0), 0.395, 0.15, m_glass, verts=48, parent=root)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.552, minor_radius=0.024, major_segments=48, minor_segments=16, location=(0, 0, z0 + h))
    rim = bpy.context.active_object
    rim.parent = root
    set_smooth(rim)
    rim.data.materials.append(m_glass)

    # Amber milk tea core & frothy bubble meniscus
    tea_prof = [
        (0.0, z0 + 0.16),
        (0.355, z0 + 0.17),
        (0.495, z0 + 1.21),
        (0.45, z0 + 1.23),
        (0.0, z0 + 1.22),
    ]
    make_lathe("Chai_TeaCore", tea_prof, m_tea, segs=48, parent=root)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.45, minor_radius=0.032, major_segments=42, minor_segments=14, location=(0, 0, z0 + 1.225))
    froth_ring = bpy.context.active_object
    froth_ring.parent = root
    set_smooth(froth_ring)
    froth_ring.data.materials.append(m_froth)

    # Soft feathered translucent steam shader (edges fade cleanly to 0 opacity)
    m_steam_soft = bpy.data.materials.new("Chai_SteamSoft")
    m_steam_soft.use_nodes = True
    snt = m_steam_soft.node_tree
    snt.nodes.clear()
    sout = snt.nodes.new("ShaderNodeOutputMaterial")
    s_transp = snt.nodes.new("ShaderNodeBsdfTransparent")
    s_bsdf = snt.nodes.new("ShaderNodeBsdfPrincipled")
    s_bsdf.inputs["Base Color"].default_value = (0.98, 0.96, 0.93, 1.0)
    s_bsdf.inputs["Roughness"].default_value = 0.9
    s_lw = snt.nodes.new("ShaderNodeLayerWeight")
    s_lw.inputs["Blend"].default_value = 0.35
    s_inv = snt.nodes.new("ShaderNodeMath")
    s_inv.operation = "SUBTRACT"
    s_inv.inputs[0].default_value = 1.0
    s_pow = snt.nodes.new("ShaderNodeMath")
    s_pow.operation = "POWER"
    s_pow.inputs[1].default_value = 2.6
    s_mul = snt.nodes.new("ShaderNodeMath")
    s_mul.operation = "MULTIPLY"
    s_mul.inputs[1].default_value = 0.22
    s_mix = snt.nodes.new("ShaderNodeMixShader")
    snt.links.new(s_lw.outputs["Facing"], s_inv.inputs[1])
    snt.links.new(s_inv.outputs["Value"], s_pow.inputs[0])
    snt.links.new(s_pow.outputs["Value"], s_mul.inputs[0])
    snt.links.new(s_mul.outputs["Value"], s_mix.inputs["Fac"])
    snt.links.new(s_transp.outputs["BSDF"], s_mix.inputs[1])
    snt.links.new(s_bsdf.outputs["BSDF"], s_mix.inputs[2])
    snt.links.new(s_mix.outputs["Shader"], sout.inputs["Surface"])

    # Delicate feathered rising steam wisps (stay softly inside frame)
    make_curve_tube(
        "Chai_Steam1",
        [(0.0, 0.0, z0 + h - 0.02), (-0.07, 0.03, z0 + h + 0.16), (0.05, -0.02, z0 + h + 0.36), (-0.02, 0.02, z0 + h + 0.52)],
        [0.012, 0.048, 0.040, 0.008],
        m_steam_soft,
        parent=root,
    )
    make_curve_tube(
        "Chai_Steam2",
        [(0.14, -0.02, z0 + h), (0.19, 0.02, z0 + h + 0.18), (0.09, 0.04, z0 + h + 0.38), (0.13, 0.0, z0 + h + 0.48)],
        [0.010, 0.036, 0.028, 0.006],
        m_steam_soft,
        parent=root,
    )

    # Sculpted Curved Beveled Wayfarer Sunglasses (rounded corners + cylindrical wrap + sleek rim)
    shades_z = z0 + 0.96
    shades_grp = bpy.data.objects.new("Chai_ShadesGrp", None)
    bpy.context.collection.objects.link(shades_grp)
    shades_grp.parent = root
    shades_grp.location = (0, 0, shades_z)

    def make_wayfarer_half(sx):
        # Rounded trapezoid Wayfarer contour curve (outer bezel + inner dark lens)
        c_pts = [
            (-0.145, 0.088),
            (0.0, 0.098),
            (0.148, 0.078),
            (0.162, 0.0),
            (0.135, -0.088),
            (0.0, -0.102),
            (-0.125, -0.086),
            (-0.155, 0.0),
        ]
        # Outer glossy rim tube (sleek rounded Wayfarer frame)
        rim_pts_3d = []
        for lx, lz in c_pts:
            wx = sx * 0.205 + lx * (1 if sx > 0 else -1)
            wrap_y = -0.59 + (wx * wx) * 0.28
            rim_pts_3d.append((wx, wrap_y, lz))
        c_data = bpy.data.curves.new(f"Chai_WayfarerRim_{sx}", type="CURVE")
        c_data.dimensions = "3D"
        c_data.resolution_u = 20
        c_data.bevel_depth = 0.024
        c_data.bevel_resolution = 5
        sp = c_data.splines.new("NURBS")
        sp.points.add(len(rim_pts_3d) - 1)
        for idx, pt in enumerate(rim_pts_3d):
            sp.points[idx].co = (pt[0], pt[1], pt[2], 1.0)
        sp.use_cyclic_u = True
        rim_obj = bpy.data.objects.new(f"Chai_WayfarerRim_{sx}", c_data)
        bpy.context.collection.objects.link(rim_obj)
        rim_obj.data.materials.append(m_frame)
        rim_obj.parent = shades_grp

        # Curved dark glossy lens filling the frame
        lmesh = bpy.data.meshes.new(f"Chai_WayfarerLens_{sx}")
        lbm = bmesh.new()
        lverts = []
        for lx, lz in c_pts:
            wx = sx * 0.205 + lx * 0.90 * (1 if sx > 0 else -1)
            wrap_y = -0.588 + (wx * wx) * 0.28
            lverts.append(lbm.verts.new((wx, wrap_y, lz * 0.90)))
        lbm.faces.new(lverts)
        bmesh.ops.recalc_face_normals(lbm, faces=lbm.faces)
        lbm.to_mesh(lmesh)
        lbm.free()
        lobj = bpy.data.objects.new(f"Chai_WayfarerLens_{sx}", lmesh)
        bpy.context.collection.objects.link(lobj)
        lobj.data.materials.append(m_lens)
        lobj.modifiers.new("Solidify", "SOLIDIFY").thickness = 0.014
        add_subsurf(lobj, 1, 2)
        lobj.parent = shades_grp

    for sx in (-1, 1):
        make_wayfarer_half(sx)
        # Silver Wayfarer corner rivet pin
        pin_x = sx * 0.342
        pin_y = -0.605 + (pin_x * pin_x) * 0.28
        make_sphere(f"Chai_Pin_{sx}", (pin_x, pin_y, 0.068), (0.013, 0.008, 0.013), m_silver, segs=12, rings=8, parent=shades_grp)
        # Temple arm wrapping smoothly back around glass
        make_curve_tube(
            f"Chai_Temple_{sx}",
            [(sx * 0.355, -0.555, 0.055), (sx * 0.56, -0.30, 0.06), (sx * 0.54, 0.12, 0.04)],
            [0.022, 0.020, 0.015],
            m_frame,
            parent=shades_grp,
        )
    # Shades bridge
    make_curve_tube("Chai_Bridge", [(-0.075, -0.588, 0.058), (0, -0.602, 0.066), (0.075, -0.588, 0.058)], [0.024, 0.026, 0.024], m_frame, parent=shades_grp)

    # Thick Sculpted Eyebrows above glasses
    make_curve_tube("Chai_BrowL", [(-0.29, -0.52, shades_z + 0.21), (-0.19, -0.54, shades_z + 0.255), (-0.09, -0.53, shades_z + 0.21)], [0.022, 0.032, 0.024], m_brow, parent=root)
    make_curve_tube("Chai_BrowR", [(0.09, -0.53, shades_z + 0.19), (0.19, -0.54, shades_z + 0.22), (0.29, -0.52, shades_z + 0.18)], [0.024, 0.032, 0.022], m_brow, parent=root)

    # Recessed 3D Smiling Mouth + White Teeth
    smile_z = z0 + 0.62
    make_curve_tube(
        "Chai_SmileCavity",
        [(-0.18, -0.495, smile_z + 0.02), (-0.08, -0.525, smile_z - 0.045), (0, -0.53, smile_z - 0.06), (0.08, -0.525, smile_z - 0.045), (0.18, -0.495, smile_z + 0.02)],
        [0.015, 0.042, 0.048, 0.042, 0.015],
        m_cavity,
        parent=root,
    )
    make_curve_tube(
        "Chai_SmileTeeth",
        [(-0.155, -0.505, smile_z + 0.015), (-0.07, -0.536, smile_z - 0.025), (0, -0.542, smile_z - 0.035), (0.07, -0.536, smile_z - 0.025), (0.155, -0.505, smile_z + 0.015)],
        [0.012, 0.028, 0.032, 0.028, 0.012],
        m_teeth,
        parent=root,
    )

    # Sculpted Arms: Character's Right Arm (-X) touching Wayfarer corner; Left Arm (+X) on hip wearing Gold Watch
    make_curve_tube(
        "Chai_ArmR",
        [(-0.46, -0.02, z0 + 0.62), (-0.70, -0.10, z0 + 0.56), (-0.64, -0.34, z0 + 0.78), (-0.42, -0.54, shades_z + 0.02)],
        [0.052, 0.048, 0.046, 0.042],
        m_skin,
        parent=root,
    )
    add_cartoon_hand("Chai_HandR", (-0.40, -0.55, shades_z + 0.02), (0.4, 0, -1.2), (0.068, 0.055, 0.072), m_skin, parent=root, open_pose=False)

    make_curve_tube(
        "Chai_ArmL",
        [(0.46, -0.02, z0 + 0.58), (0.68, -0.06, z0 + 0.42), (0.58, -0.12, z0 + 0.22), (0.44, -0.10, z0 + 0.16)],
        [0.052, 0.048, 0.046, 0.042],
        m_skin,
        parent=root,
    )
    # Gold Wristwatch on Character's Left Wrist (+X)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.054, minor_radius=0.014, major_segments=24, minor_segments=12, location=(0.55, -0.11, z0 + 0.21), rotation=(0.4, 0.8, 0))
    watch_band = bpy.context.active_object
    watch_band.parent = root
    set_smooth(watch_band)
    watch_band.data.materials.append(m_gold)
    make_cylinder("Chai_WatchDial", (0.565, -0.155, z0 + 0.22), (Math_pi2 := math.pi / 2, 0, -0.45), 0.040, 0.020, m_teeth, parent=root)
    add_cartoon_hand("Chai_HandL", (0.43, -0.10, z0 + 0.15), (0, 0, 0.6), (0.068, 0.055, 0.072), m_skin, parent=root, open_pose=False)

    # Relaxed Crossed Legs + Brown Laced Sneakers
    make_curve_tube("Chai_LegR", [(-0.16, 0.0, z0), (-0.16, -0.02, z0 - 0.18), (-0.04, -0.04, z0 - 0.34), (-0.10, -0.04, z0 - 0.48)], [0.054, 0.050, 0.048, 0.046], m_skin, parent=root)
    make_curve_tube("Chai_LegL", [(0.16, 0.0, z0), (0.14, 0.02, z0 - 0.18), (0.02, 0.04, z0 - 0.34), (0.10, 0.02, z0 - 0.48)], [0.054, 0.050, 0.048, 0.046], m_skin, parent=root)

    for sname, sx, sy, srot in [("R", -0.11, -0.08, -0.25), ("L", 0.12, -0.02, 0.22)]:
        sgrp = bpy.data.objects.new(f"Chai_Shoe_{sname}", None)
        bpy.context.collection.objects.link(sgrp)
        sgrp.parent = root
        sgrp.location = (sx, sy, z0 - 0.51)
        sgrp.rotation_euler = (0, 0, srot)
        make_sphere(f"Chai_SneakerUpper_{sname}", (0, -0.05, 0.01), (0.11, 0.175, 0.085), m_sneaker, parent=sgrp)
        make_sphere(f"Chai_SneakerSole_{sname}", (0, -0.05, -0.052), (0.116, 0.182, 0.032), m_sole, parent=sgrp)
        for li in range(3):
            make_curve_tube(
                f"Chai_Lace_{sname}_{li}",
                [(-0.055, -0.06 - li * 0.038, 0.068 - li * 0.012), (0, -0.065 - li * 0.038, 0.078 - li * 0.012), (0.055, -0.06 - li * 0.038, 0.068 - li * 0.012)],
                [0.011, 0.012, 0.011],
                m_sole,
                parent=sgrp,
            )

    root.rotation_euler = (0, 0, 0.22)  # Dynamic 3/4 turn
    return root


# ==============================================================================
# 2. IRON (Riveted Armored Steel + Extruded Gold Fe + Gauntlets + Combat Boots)
# ==============================================================================
def build_iron(root_loc=(0, 0, 0)):
    root = bpy.data.objects.new("Iron_Root", None)
    bpy.context.collection.objects.link(root)
    root.location = root_loc

    m_steel = make_mat("Iron_Steel", (0.38, 0.42, 0.48), metallic=0.92, roughness=0.26, bump_scale=0.08, noise_scale=55.0)
    m_dark_steel = make_mat("Iron_DarkSteel", (0.16, 0.18, 0.22), metallic=0.88, roughness=0.32)
    m_rivet = make_mat("Iron_Rivet", (0.68, 0.72, 0.78), metallic=0.95, roughness=0.18)
    m_gold_fe = make_mat("Iron_BronzeFe", (0.64, 0.44, 0.12), metallic=0.86, roughness=0.28, bump_scale=0.04, noise_scale=45.0)
    m_leather = make_mat("Iron_Leather", (0.22, 0.055, 0.045), roughness=0.42, metallic=0.08, bump_scale=0.14, noise_scale=75.0)
    m_sole = make_mat("Iron_BootSole", (0.05, 0.05, 0.06), roughness=0.72)
    m_cape = make_mat("Iron_Cape", (0.14, 0.16, 0.19), roughness=0.78, bump_scale=0.08, noise_scale=40.0)
    m_brow = make_mat("Iron_Brow", (0.04, 0.04, 0.05), roughness=0.58, bump_scale=0.14, noise_scale=85.0)
    m_white = make_mat("Iron_EyeWhite", (0.95, 0.95, 0.96), roughness=0.14)
    m_iris = make_mat("Iron_Iris", (0.16, 0.18, 0.22), roughness=0.18)
    m_pupil = make_mat("Iron_Pupil", (0.02, 0.02, 0.03), roughness=0.10)
    m_mouth = make_mat("Iron_Mouth", (0.06, 0.06, 0.08), roughness=0.65)

    # Smooth Armored Dome Body (egg-shaped silhouette)
    prof = [
        (0.0, -0.45),
        (0.28, -0.44),
        (0.46, -0.33),
        (0.54, -0.08),
        (0.55, 0.22),
        (0.51, 0.50),
        (0.42, 0.72),
        (0.30, 0.88),
        (0.15, 0.96),
        (0.0, 0.98),
    ]
    torso = make_lathe("Iron_Torso", prof, m_steel, segs=48, parent=root)
    torso.scale = (1.0, 0.86, 1.0)
    add_subsurf(torso, 1, 2)

    # Collar & Waist Armor Rings + Forehead Seam Bands + 3D Rivets
    for rz, rr, tr in [(0.24, 0.535, 0.022), (-0.28, 0.485, 0.020)]:
        bpy.ops.mesh.primitive_torus_add(major_radius=rr, minor_radius=tr, major_segments=42, minor_segments=12, location=(0, 0, rz))
        ring = bpy.context.active_object
        ring.scale = (1.0, 0.86, 1.0)
        ring.parent = root
        set_smooth(ring)
        ring.data.materials.append(m_dark_steel)

    def iron_radius_at(z_val):
        for k in range(len(prof) - 1):
            r0, z0p = prof[k]
            r1, z1p = prof[k + 1]
            if z0p <= z_val <= z1p:
                t_u = (z_val - z0p) / max(1e-5, z1p - z0p)
                return r0 + (r1 - r0) * t_u
        return 0.3

    for rx in (-0.19, 0.19):
        # Forehead rivets computed strictly from dome surface normal & flattened half-flush
        for i, rz in enumerate([0.79, 0.86, 0.92]):
            rad_z = iron_radius_at(rz)
            ry = -math.sqrt(max(0.001, rad_z * rad_z - rx * rx)) * 0.86
            make_sphere(f"Iron_Riv_{rx}_{i}", (rx, ry + 0.004, rz), (0.014, 0.008, 0.014), m_rivet, segs=12, rings=8, parent=root)
        rad_col = iron_radius_at(0.16)
        ry_col = -math.sqrt(max(0.001, rad_col * rad_col - (rx * 1.15) ** 2)) * 0.86
        make_sphere(f"Iron_CollarRiv_{rx}", (rx * 1.15, ry_col + 0.004, 0.16), (0.016, 0.008, 0.016), m_rivet, segs=12, rings=8, parent=root)

    # Real 3D Extruded "Fe" Metal Emblem on Chest
    bpy.ops.object.text_add(location=(0, -0.485, -0.02), rotation=(math.pi / 2, 0, 0))
    txt = bpy.context.active_object
    txt.name = "Iron_Fe_3D"
    txt.data.body = "Fe"
    txt.data.align_x = "CENTER"
    txt.data.align_y = "CENTER"
    txt.data.size = 0.34
    txt.data.extrude = 0.032
    txt.data.bevel_depth = 0.008
    txt.data.bevel_resolution = 3
    bpy.ops.object.convert(target="MESH")
    set_smooth(txt)
    txt.data.materials.append(m_gold_fe)
    txt.parent = root

    # Deep-Set Sculpted Eyes + Frustrated Inward-Tilted Upper Eyelids + Heavy Dark Brows
    eye_z = 0.54
    for sx in (-1, 1):
        bpy.ops.mesh.primitive_torus_add(
            major_radius=0.115, minor_radius=0.022, major_segments=24, minor_segments=10,
            location=(sx * 0.165, -0.415, eye_z), rotation=(math.pi / 2, 0, 0),
        )
        orb = bpy.context.active_object
        orb.scale = (1.15, 0.90, 0.7)
        orb.parent = root
        set_smooth(orb)
        orb.data.materials.append(m_dark_steel)
        add_pixar_eye(
            f"Iron_Eye_{sx}", (sx * 0.165, -0.395, eye_z), 0.105, m_white, m_iris, m_pupil,
            parent=root, look_offset=(0.015, -0.012),
        )
        # Sculpted Metallic Upper Eyelid Cap tilted inward for annoyed/frustrated glare
        bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12, radius=0.112, location=(sx * 0.165, -0.402, eye_z + 0.022))
        lid = bpy.context.active_object
        lid.scale = (1.08, 0.72, 0.65)
        lid.rotation_euler = (0.15, sx * 0.28, 0)
        # Flatten bottom half visually by clipping upward inside orbital dome
        for v in lid.data.vertices:
            if v.co.z < -0.015:
                v.co.z = -0.015
        set_smooth(lid)
        lid.data.materials.append(m_steel)
        lid.parent = root

    make_curve_tube("Iron_BrowL", [(-0.30, -0.385, 0.65), (-0.17, -0.46, 0.68), (-0.04, -0.45, 0.60)], [0.026, 0.048, 0.036], m_brow, parent=root)
    make_curve_tube("Iron_BrowR", [(0.04, -0.45, 0.60), (0.17, -0.46, 0.68), (0.30, -0.385, 0.65)], [0.036, 0.048, 0.026], m_brow, parent=root)
    make_curve_tube("Iron_Frown", [(-0.15, -0.44, 0.35), (0, -0.48, 0.39), (0.15, -0.44, 0.35)], [0.014, 0.020, 0.014], m_mouth, parent=root)

    # Tattered Dark Steel-Grey Draped Cape
    cape_bm = bmesh.new()
    rows, cols = 8, 12
    grid = []
    for r in range(rows):
        v = r / (rows - 1)
        z = 0.22 - v * 0.85
        w = 0.44 + v * 0.28
        y_off = 0.34 + v * 0.18
        row = []
        for c in range(cols):
            u = (c / (cols - 1)) * 2.0 - 1.0
            ang = u * 1.15
            tatter = -0.06 * abs(math.sin(u * 5.0)) if r == rows - 1 else 0.0
            ripple = math.sin(u * 4.5 + v * 2.5) * 0.035 * v
            x = math.sin(ang) * w
            y = math.cos(ang) * y_off * 0.45 + y_off * 0.55 + ripple
            row.append(cape_bm.verts.new((x, y, z + tatter)))
        grid.append(row)
    for r in range(rows - 1):
        for c in range(cols - 1):
            cape_bm.faces.new((grid[r][c], grid[r][c + 1], grid[r + 1][c + 1], grid[r + 1][c]))
    cape_mesh = bpy.data.meshes.new("Iron_Cape_Mesh")
    bmesh.ops.recalc_face_normals(cape_bm, faces=cape_bm.faces)
    cape_bm.to_mesh(cape_mesh)
    cape_bm.free()
    cape_obj = bpy.data.objects.new("Iron_Cape", cape_mesh)
    bpy.context.collection.objects.link(cape_obj)
    cape_obj.parent = root
    cape_obj.data.materials.append(m_cape)
    sol_c = cape_obj.modifiers.new("Solidify", "SOLIDIFY")
    sol_c.thickness = 0.025
    add_subsurf(cape_obj, 1, 2)

    # Muscular Segmented Armor Arms + Weathered Crimson-Brown Leather Gauntlets (Heroic Arms-on-Hips/Outward Stance)
    for sx in (-1, 1):
        agrp = bpy.data.objects.new(f"Iron_Arm_{sx}", None)
        bpy.context.collection.objects.link(agrp)
        agrp.parent = root
        agrp.location = (sx * 0.54, 0.0, 0.14)
        # Pauldron + Muscular Steel Bicep
        make_sphere(f"Iron_Pauldron_{sx}", (sx * 0.05, 0.0, 0.03), (0.18, 0.17, 0.16), m_steel, parent=agrp)
        make_sphere(f"Iron_Bicep_{sx}", (sx * 0.14, -0.02, -0.14), (0.125, 0.12, 0.15), m_steel, parent=agrp)
        # Elbow joint band
        make_sphere(f"Iron_Elbow_{sx}", (sx * 0.17, -0.04, -0.26), (0.095, 0.095, 0.085), m_dark_steel, parent=agrp)
        # Forearm Leather Gauntlet curving cleanly down to fists
        make_cylinder(f"Iron_Gauntlet_{sx}", (sx * 0.15, -0.11, -0.37), (0.42, sx * 0.15, 0), 0.105, 0.20, m_leather, parent=agrp)
        add_cartoon_hand(f"Iron_Fist_{sx}", (sx * 0.13, -0.18, -0.47), (0.2, 0, sx * -0.4), (0.092, 0.082, 0.092), m_leather, parent=agrp, open_pose=False)

    # Segmented Armored Legs + Knee Plates + Chunky Lugged Combat Boots
    for sx in (-1, 1):
        lx = sx * 0.22
        make_cylinder(f"Iron_Thigh_{sx}", (lx, 0.0, -0.54), (0, sx * -0.08, 0), 0.118, 0.24, m_steel, parent=root)
        # Hexagonal Kneecap
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(lx, -0.115, -0.63))
        knee = bpy.context.active_object
        knee.scale = (0.13, 0.075, 0.12)
        knee.modifiers.new("Bevel", "BEVEL").width = 0.08
        set_smooth(knee)
        knee.data.materials.append(m_rivet)
        knee.parent = root
        # Leather Combat Boot + Thick Black Treaded Sole
        bgrp = bpy.data.objects.new(f"Iron_Boot_{sx}", None)
        bpy.context.collection.objects.link(bgrp)
        bgrp.parent = root
        bgrp.location = (lx + sx * 0.02, -0.04, -0.80)
        bgrp.rotation_euler = (0, 0, sx * 0.15)
        make_cylinder(f"Iron_BootShaft_{sx}", (0, 0.02, 0.07), (0, 0, 0), 0.118, 0.22, m_leather, parent=bgrp)
        make_sphere(f"Iron_BootToe_{sx}", (0, -0.065, -0.02), (0.132, 0.195, 0.095), m_leather, parent=bgrp)
        make_sphere(f"Iron_BootSole_{sx}", (0, -0.068, -0.085), (0.142, 0.206, 0.042), m_sole, parent=bgrp)

    root.rotation_euler = (0, 0, -0.24)  # Dynamic 3/4 turn
    return root


# ==============================================================================
# 3. VITAMIN C (Dimpled Golden Lemon + Leaf + Wrapped Cape + Diamond C Clasp)
# ==============================================================================
def build_vitamin_c(root_loc=(0, 0, 0)):
    root = bpy.data.objects.new("VitC_Root", None)
    bpy.context.collection.objects.link(root)
    root.location = root_loc

    m_lemon = make_mat("VitC_Lemon", (0.96, 0.62, 0.01), roughness=0.40, subsurface=0.06, bump_scale=0.24, voronoi_scale=48.0)
    m_blush = make_mat("VitC_Blush", (0.92, 0.32, 0.22), roughness=0.65, subsurface=0.08)
    m_leaf = make_mat("VitC_Leaf", (0.08, 0.42, 0.08), roughness=0.34, subsurface=0.08, bump_scale=0.06, noise_scale=70.0)
    m_stem = make_mat("VitC_Stem", (0.18, 0.30, 0.06), roughness=0.58)
    m_cape = make_mat("VitC_Cape", (0.03, 0.28, 0.07), roughness=0.32, coat=0.45, coat_rough=0.25)
    m_clasp = make_mat("VitC_Clasp", (0.38, 0.58, 0.10), metallic=0.35, roughness=0.28)
    m_gold_c = make_mat("VitC_GoldC", (0.95, 0.72, 0.10), metallic=0.86, roughness=0.22)
    m_olive = make_mat("VitC_Olive", (0.28, 0.34, 0.06), roughness=0.44)
    m_glove = make_mat("VitC_GloveBoot", (0.04, 0.34, 0.09), roughness=0.26, coat=0.65)
    m_brow = make_mat("VitC_Brow", (0.14, 0.08, 0.015), roughness=0.48)
    m_white = make_mat("VitC_EyeWhite", (0.96, 0.96, 0.96), roughness=0.14)
    m_iris = make_mat("VitC_Iris", (0.22, 0.10, 0.03), roughness=0.16)
    m_pupil = make_mat("VitC_Pupil", (0.02, 0.02, 0.03), roughness=0.10)
    m_teeth = make_mat("VitC_Teeth", (0.97, 0.97, 0.97), roughness=0.15)
    m_cavity = make_mat("VitC_Cavity", (0.32, 0.09, 0.02), roughness=0.72)

    # Plumper, Rounder Organic Lemon Profile (cute rounded ends)
    prof = [
        (0.0, -0.73),
        (0.11, -0.69),
        (0.24, -0.60),
        (0.43, -0.44),
        (0.55, -0.18),
        (0.58, 0.06),
        (0.54, 0.34),
        (0.42, 0.56),
        (0.24, 0.69),
        (0.11, 0.75),
        (0.0, 0.77),
    ]
    lemon = make_lathe("VitC_Body", prof, m_lemon, segs=48, parent=root)
    lemon.scale = (1.0, 0.92, 1.0)
    add_subsurf(lemon, 1, 2)

    # Woody Stem + Ribbed Sculpted Lemon Leaf
    make_curve_tube("VitC_Stem", [(0, 0, 0.75), (0.01, 0, 0.85), (0.05, 0, 0.93)], [0.030, 0.024, 0.018], m_stem, parent=root)
    leaf_bm = bmesh.new()
    v0 = leaf_bm.verts.new((0, 0, 0))
    v1 = leaf_bm.verts.new((-0.14, 0.02, 0.09))
    v2 = leaf_bm.verts.new((-0.30, 0.0, 0.02))
    v3 = leaf_bm.verts.new((-0.14, -0.02, -0.06))
    vc = leaf_bm.verts.new((-0.14, -0.025, 0.02))
    for tri in [(v0, v1, vc), (v1, v2, vc), (v2, v3, vc), (v3, v0, vc)]:
        leaf_bm.faces.new(tri)
    leaf_mesh = bpy.data.meshes.new("VitC_Leaf_Mesh")
    bmesh.ops.recalc_face_normals(leaf_bm, faces=leaf_bm.faces)
    leaf_bm.to_mesh(leaf_mesh)
    leaf_bm.free()
    leaf_obj = bpy.data.objects.new("VitC_Leaf", leaf_mesh)
    bpy.context.collection.objects.link(leaf_obj)
    leaf_obj.parent = root
    leaf_obj.location = (0.01, 0, 0.85)
    leaf_obj.rotation_euler = (0.15, 0.12, 0.2)
    leaf_obj.data.materials.append(m_leaf)
    leaf_obj.modifiers.new("Solidify", "SOLIDIFY").thickness = 0.016
    add_subsurf(leaf_obj, 2, 3)

    # Wrapped Emerald Cape Collar + Sculpted Shoulder-Draped Pleated Cape + Diamond C Clasp
    make_curve_tube(
        "VitC_CapeCollar",
        [(-0.44, 0.20, -0.02), (-0.52, -0.06, -0.06), (-0.26, -0.44, -0.15), (0, -0.52, -0.18), (0.26, -0.44, -0.15), (0.52, -0.06, -0.06), (0.44, 0.20, -0.02)],
        [0.036, 0.048, 0.042, 0.038, 0.042, 0.048, 0.036],
        m_cape,
        parent=root,
    )
    cape_bm = bmesh.new()
    rows, cols = 12, 18
    grid = []
    for r in range(rows):
        v = r / (rows - 1)
        z = -0.02 - v * 0.72
        w = 0.36 + 0.18 * math.sin(v * math.pi * 0.65)
        y_off = 0.34 + 0.26 * (v ** 1.15)
        row = []
        for c in range(cols):
            u = (c / (cols - 1)) * 2.0 - 1.0
            ang = u * 1.10
            # Soft natural vertical fabric pleats draping behind back
            pleat = math.cos(u * math.pi * 3.0) * 0.045 * (0.2 + 0.8 * v)
            x = math.sin(ang) * w
            y = math.cos(ang) * 0.20 + y_off + pleat
            row.append(cape_bm.verts.new((x, y, z)))
        grid.append(row)
    for r in range(rows - 1):
        for c in range(cols - 1):
            cape_bm.faces.new((grid[r][c], grid[r][c + 1], grid[r + 1][c + 1], grid[r + 1][c]))
    cmesh = bpy.data.meshes.new("VitC_Cape_Mesh")
    bmesh.ops.recalc_face_normals(cape_bm, faces=cape_bm.faces)
    cape_bm.to_mesh(cmesh)
    cape_bm.free()
    cobj = bpy.data.objects.new("VitC_Cape", cmesh)
    bpy.context.collection.objects.link(cobj)
    cobj.parent = root
    cobj.data.materials.append(m_cape)
    cobj.modifiers.new("Solidify", "SOLIDIFY").thickness = 0.022
    add_subsurf(cobj, 1, 2)

    # Golden Diamond Clasp + Raised 3D "C"
    bpy.ops.mesh.primitive_cylinder_add(vertices=4, radius=0.11, depth=0.042, location=(0, -0.535, -0.18), rotation=(math.pi / 2, 0, 0))
    clasp = bpy.context.active_object
    clasp.scale = (1.15, 0.90, 1.0)
    clasp.modifiers.new("Bevel", "BEVEL").width = 0.014
    set_smooth(clasp)
    clasp.data.materials.append(m_clasp)
    clasp.parent = root

    bpy.ops.object.text_add(location=(0, -0.562, -0.185), rotation=(math.pi / 2, 0, 0))
    ct = bpy.context.active_object
    ct.data.body = "C"
    ct.data.align_x = "CENTER"
    ct.data.align_y = "CENTER"
    ct.data.size = 0.13
    ct.data.extrude = 0.016
    ct.data.bevel_depth = 0.004
    bpy.ops.object.convert(target="MESH")
    set_smooth(ct)
    ct.data.materials.append(m_gold_c)
    ct.parent = root

    # Eyes (Expressive + Cheek Blush) + Bolder Confident Brows + Toothy Smile
    add_pixar_eye("VitC_EyeL", (-0.15, -0.465, 0.27), 0.112, m_white, m_iris, m_pupil, parent=root)
    add_pixar_eye("VitC_EyeR", (0.15, -0.465, 0.27), 0.112, m_white, m_iris, m_pupil, parent=root)
    for sx in (-1, 1):
        make_sphere(f"VitC_Blush_{sx}", (sx * 0.24, -0.455, 0.13), (0.085, 0.028, 0.055), m_blush, parent=root)
    make_curve_tube("VitC_BrowL", [(-0.24, -0.42, 0.42), (-0.15, -0.465, 0.465), (-0.06, -0.45, 0.43)], [0.022, 0.034, 0.025], m_brow, parent=root)
    make_curve_tube("VitC_BrowR", [(0.06, -0.45, 0.43), (0.15, -0.465, 0.465), (0.24, -0.42, 0.42)], [0.025, 0.034, 0.022], m_brow, parent=root)

    make_curve_tube("VitC_SmileCavity", [(-0.17, -0.46, 0.08), (-0.08, -0.505, 0.01), (0, -0.515, -0.01), (0.08, -0.505, 0.01), (0.17, -0.46, 0.08)], [0.014, 0.042, 0.048, 0.042, 0.014], m_cavity, parent=root)
    make_curve_tube("VitC_SmileTeeth", [(-0.145, -0.475, 0.075), (-0.06, -0.52, 0.03), (0, -0.53, 0.02), (0.06, -0.52, 0.03), (0.145, -0.475, 0.075)], [0.012, 0.026, 0.030, 0.026, 0.012], m_teeth, parent=root)

    # Arms on hips + Cuffed Green Gauntlets
    for sx in (-1, 1):
        make_curve_tube(
            f"VitC_Arm_{sx}",
            [(sx * 0.46, -0.02, -0.08), (sx * 0.65, -0.08, -0.18), (sx * 0.50, -0.14, -0.34)],
            [0.042, 0.040, 0.038],
            m_olive,
            parent=root,
        )
        make_cylinder(f"VitC_Cuff_{sx}", (sx * 0.54, -0.12, -0.29), (0.2, sx * -0.55, 0), 0.062, 0.08, m_glove, parent=root)
        add_cartoon_hand(f"VitC_Hand_{sx}", (sx * 0.48, -0.15, -0.35), (0, 0, sx * 0.7), (0.075, 0.065, 0.075), m_glove, parent=root, open_pose=False)

    # Olive Legs + Cuffed Green Boots
    for sx in (-1, 1):
        lx = sx * 0.21
        make_curve_tube(f"VitC_Leg_{sx}", [(lx, 0, -0.55), (lx + sx * 0.02, -0.02, -0.78), (lx + sx * 0.03, -0.02, -0.94)], [0.046, 0.044, 0.042], m_olive, parent=root)
        make_cylinder(f"VitC_BootShaft_{sx}", (lx + sx * 0.03, -0.02, -0.90), (0, 0, 0), 0.088, 0.16, m_glove, parent=root)
        make_sphere(f"VitC_BootToe_{sx}", (lx + sx * 0.03, -0.075, -0.98), (0.102, 0.152, 0.072), m_glove, parent=root)

    root.rotation_euler = (0, 0, 0.20)
    return root


# ==============================================================================
# 4. RBC (Subsurface Biconcave Crimson Cell + Worried Brows + Clipboard + Scratch)
# ==============================================================================
def build_rbc(root_loc=(0, 0, 0)):
    root = bpy.data.objects.new("Rbc_Root", None)
    bpy.context.collection.objects.link(root)
    root.location = root_loc

    m_rbc = make_mat("Rbc_Membrane", (0.58, 0.032, 0.032), roughness=0.38, subsurface=0.08, coat=0.32, bump_scale=0.18, noise_scale=52.0)
    m_brow = make_mat("Rbc_Brow", (0.08, 0.012, 0.012), roughness=0.52)
    m_white = make_mat("Rbc_EyeWhite", (0.96, 0.96, 0.96), roughness=0.14)
    m_iris = make_mat("Rbc_Iris", (0.12, 0.04, 0.02), roughness=0.16)
    m_pupil = make_mat("Rbc_Pupil", (0.02, 0.02, 0.03), roughness=0.10)
    m_teeth = make_mat("Rbc_Teeth", (0.96, 0.96, 0.96), roughness=0.16)
    m_tongue = make_mat("Rbc_Tongue", (0.68, 0.14, 0.18), roughness=0.46)
    m_cavity = make_mat("Rbc_Cavity", (0.09, 0.01, 0.01), roughness=0.82)
    m_kraft = make_mat("Rbc_Clipboard", (0.52, 0.36, 0.22), roughness=0.68, bump_scale=0.06, noise_scale=80.0)
    m_clip = make_mat("Rbc_SilverClip", (0.78, 0.81, 0.86), metallic=0.92, roughness=0.22)
    m_paper = make_mat("Rbc_Paper", (0.96, 0.95, 0.92), roughness=0.55)
    m_shoe = make_mat("Rbc_Shoe", (0.52, 0.04, 0.04), roughness=0.38, coat=0.35)

    # Smooth Anatomical Biconcave Disc rotated so dimple faces -Y (front camera)
    prof = [
        (0.0, 0.09),
        (0.18, 0.12),
        (0.36, 0.25),
        (0.52, 0.28),
        (0.62, 0.17),
        (0.65, 0.0),
        (0.62, -0.17),
        (0.52, -0.28),
        (0.36, -0.25),
        (0.18, -0.12),
        (0.0, -0.09),
    ]
    cell = make_lathe("Rbc_Body", prof, m_rbc, segs=56, parent=root)
    cell.rotation_euler = (-math.pi / 2, 0, 0)
    add_subsurf(cell, 1, 2)

    # Big Expressive Wide Eyes & Bold Darker Worried Brows
    add_pixar_eye("Rbc_EyeL", (-0.16, -0.155, 0.15), 0.125, m_white, m_iris, m_pupil, parent=root)
    add_pixar_eye("Rbc_EyeR", (0.16, -0.155, 0.15), 0.125, m_white, m_iris, m_pupil, parent=root)
    make_curve_tube("Rbc_BrowL", [(-0.24, -0.21, 0.295), (-0.16, -0.235, 0.34), (-0.065, -0.22, 0.365)], [0.024, 0.035, 0.026], m_brow, parent=root)
    make_curve_tube("Rbc_BrowR", [(0.065, -0.22, 0.365), (0.16, -0.235, 0.34), (0.24, -0.21, 0.295)], [0.026, 0.035, 0.024], m_brow, parent=root)

    # Clean Recessed Dark Mouth Cavity + Subtle Teeth & Inner Tongue (Zero protruding blob!)
    make_curve_tube(
        "Rbc_MouthPocket",
        [(-0.088, -0.115, -0.068), (-0.04, -0.122, -0.045), (0.04, -0.122, -0.045), (0.088, -0.115, -0.068)],
        [0.014, 0.034, 0.034, 0.014],
        m_cavity,
        parent=root,
    )
    make_curve_tube(
        "Rbc_MouthTeethInner",
        [(-0.055, -0.125, -0.048), (0.0, -0.129, -0.042), (0.055, -0.125, -0.048)],
        [0.008, 0.013, 0.008],
        m_teeth,
        parent=root,
    )
    make_sphere("Rbc_MouthTongueInner", (0, -0.116, -0.078), (0.044, 0.018, 0.015), m_tongue, parent=root)

    # Character's Right Arm (-X screen-left): Smooth Non-Clipping Arc Above Rim to Scratch Top
    make_curve_tube(
        "Rbc_ArmScratch",
        [(-0.58, 0.0, 0.04), (-0.82, -0.04, 0.30), (-0.70, -0.07, 0.58), (-0.34, -0.06, 0.62)],
        [0.042, 0.040, 0.038, 0.036],
        m_rbc,
        parent=root,
    )
    add_cartoon_hand("Rbc_ScratchHand", (-0.33, -0.07, 0.62), (0.25, 0, -1.75), (0.058, 0.050, 0.058), m_rbc, parent=root, open_pose=False)

    # Character's Left Arm (+X screen-right): Holding Brown Kraft & Silver-Clip Clipboard
    make_curve_tube(
        "Rbc_ArmClip",
        [(0.58, 0.0, -0.02), (0.72, -0.10, -0.18), (0.58, -0.26, -0.28), (0.42, -0.34, -0.26)],
        [0.042, 0.040, 0.040, 0.038],
        m_rbc,
        parent=root,
    )
    cgrp = bpy.data.objects.new("Rbc_ClipboardGrp", None)
    bpy.context.collection.objects.link(cgrp)
    cgrp.parent = root
    cgrp.location = (0.34, -0.34, -0.22)
    cgrp.rotation_euler = (0.12, 0.08, -0.35)
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0, 0))
    board = bpy.context.active_object
    board.scale = (0.32, 0.024, 0.42)
    board.modifiers.new("Bevel", "BEVEL").width = 0.04
    set_smooth(board)
    board.data.materials.append(m_kraft)
    board.parent = cgrp
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, -0.015, -0.01))
    paper = bpy.context.active_object
    paper.scale = (0.26, 0.010, 0.34)
    paper.data.materials.append(m_paper)
    paper.parent = cgrp
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, -0.024, 0.185))
    clip = bpy.context.active_object
    clip.scale = (0.12, 0.022, 0.055)
    clip.modifiers.new("Bevel", "BEVEL").width = 0.06
    set_smooth(clip)
    clip.data.materials.append(m_clip)
    clip.parent = cgrp
    # Soft rounded palm+grip resting cleanly along clipboard side
    add_cartoon_hand("Rbc_ClipHand", (0.45, -0.36, -0.26), (0.1, 0, 0.55), (0.056, 0.048, 0.056), m_rbc, parent=root, open_pose=False)

    # Legs + Ankle-Cuffed Red Sneakers
    for sx in (-1, 1):
        lx = sx * 0.18
        make_curve_tube(f"Rbc_Leg_{sx}", [(lx, 0, -0.56), (lx, -0.02, -0.74), (lx, -0.02, -0.88)], [0.044, 0.042, 0.040], m_rbc, parent=root)
        bpy.ops.mesh.primitive_torus_add(major_radius=0.056, minor_radius=0.018, major_segments=20, minor_segments=10, location=(lx, -0.02, -0.86))
        cuff = bpy.context.active_object
        cuff.parent = root
        set_smooth(cuff)
        cuff.data.materials.append(m_shoe)
        make_sphere(f"Rbc_Shoe_{sx}", (lx, -0.068, -0.92), (0.095, 0.145, 0.068), m_shoe, parent=root)

    root.rotation_euler = (0, 0, -0.20)
    return root


# ==============================================================================
# STUDIO RIG & RENDERER
# ==============================================================================
def setup_studio(cam_target_z=0.10, cam_dist=4.15):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 72
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.use_denoising = False
    scene.cycles.caustics_reflective = False
    scene.cycles.caustics_refractive = False
    scene.cycles.sample_clamp_indirect = 3.0
    scene.cycles.max_bounces = 8
    scene.cycles.transmission_bounces = 8
    scene.cycles.transparent_max_bounces = 8
    scene.render.resolution_x = 540
    scene.render.resolution_y = 675
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    vt_items = [e.identifier for e in scene.view_settings.bl_rna.properties["view_transform"].enum_items]
    scene.view_settings.view_transform = "AgX" if "AgX" in vt_items else "Filmic"
    look_items = [e.identifier for e in scene.view_settings.bl_rna.properties["look"].enum_items]
    if "AgX - Medium High Contrast" in look_items:
        scene.view_settings.look = "AgX - Medium High Contrast"
    elif "Medium High Contrast" in look_items:
        scene.view_settings.look = "Medium High Contrast"

    # Studio World Backdrop
    world = bpy.data.worlds.new("StudioWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (0.72, 0.76, 0.81, 1.0)
    bg.inputs["Strength"].default_value = 0.34

    # Curved Infinite Studio Sweep Floor catching true soft Cycles shadows
    m_floor = make_mat("Studio_Floor", (0.82, 0.85, 0.89), roughness=0.72)
    bpy.ops.mesh.primitive_plane_add(size=18.0, location=(0, 2.0, -0.98))
    floor = bpy.context.active_object
    floor.data.materials.append(m_floor)

    # Softbox Key Light (Top-Left Front -> deep 3D wrap shadow)
    bpy.ops.object.light_add(type="AREA", location=(-3.2, -3.6, 3.4), rotation=(0.95, 0, -0.72))
    key = bpy.context.active_object
    key.data.energy = 340.0
    key.data.size = 3.0
    key.data.color = (1.0, 0.98, 0.95)

    # Cool Soft Fill Light (Right Front)
    bpy.ops.object.light_add(type="AREA", location=(3.6, -3.2, 1.4), rotation=(1.22, 0, 0.82))
    fill = bpy.context.active_object
    fill.data.energy = 105.0
    fill.data.size = 4.5
    fill.data.color = (0.88, 0.94, 1.0)

    # Bright Studio Back Rim Light (carves crisp 3D silhouette edge!)
    bpy.ops.object.light_add(type="AREA", location=(2.6, 3.2, 3.2), rotation=(-0.95, 0, 2.45))
    rim = bpy.context.active_object
    rim.data.energy = 420.0
    rim.data.size = 2.4
    rim.data.color = (1.0, 0.99, 0.96)

    # Camera looking smoothly from -Y toward (0, 0, cam_target_z)
    bpy.ops.object.camera_add(location=(0, -cam_dist, cam_target_z + 0.12))
    cam = bpy.context.active_object
    cam.data.lens = 52.0
    direction = Vector((0, 0, cam_target_z)) - cam.location
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam


def select_hierarchy(obj):
    bpy.ops.object.select_all(action="DESELECT")
    stack = [obj]
    while stack:
        cur = stack.pop()
        cur.select_set(True)
        stack.extend(cur.children)


def build_and_render_char(cid, builder, target_z, dist, floor_z):
    clear_scene()
    setup_studio(cam_target_z=target_z, cam_dist=dist)
    for obj in bpy.data.objects:
        if obj.name == "Plane":
            obj.location.z = floor_z
    char_root = builder((0, 0, 0))

    # Export sculpted GLB (character hierarchy only, no lights/floor)
    glb_path = MODELS_DIR / f"{cid}.glb"
    select_hierarchy(char_root)
    bpy.ops.export_scene.gltf(filepath=str(glb_path), export_format="GLB", use_selection=True, export_apply=True)

    # Render clean Cycles studio shot for char_lock_sheet.png
    png_path = RENDERS_DIR / f"{cid}_studio.png"
    bpy.context.scene.render.filepath = str(png_path)
    bpy.ops.render.render(write_still=True)
    print(f"Rendered {cid} -> {png_path} & {glb_path}", flush=True)
    return png_path


def main():
    build_and_render_char("chai", build_chai, target_z=0.18, dist=4.35, floor_z=-0.95)
    build_and_render_char("iron", build_iron, target_z=0.04, dist=4.35, floor_z=-0.91)
    build_and_render_char("vitamin_c", build_vitamin_c, target_z=-0.04, dist=4.20, floor_z=-1.06)
    build_and_render_char("rbc", build_rbc, target_z=-0.12, dist=4.15, floor_z=-0.99)


if __name__ == "__main__":
    main()
