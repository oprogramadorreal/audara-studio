"""The example shot's scene, built once (audara_blender's Shot.open keeps it while this file stays as it is):
a warm orb hovering over dark stone at night, lit from within, a cool rim that reaches only the orb, specks of
light far behind that the lens turns into discs, and haze with the orb's glow in it. What moves is in shot.py."""
import math
import random

import bpy

import audara_blender as ab


def principled(name, color, roughness, **inputs):
    m = bpy.data.materials.new(name)
    b = next(n for n in m.node_tree.nodes if n.bl_idname == "ShaderNodeBsdfPrincipled")
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = roughness
    for k, v in inputs.items():
        b.inputs[k].default_value = v
    return m, b


def build():
    scene = bpy.context.scene
    c = scene.cycles
    c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transmission_bounces = 6, 2, 2, 4
    c.sample_clamp_indirect, c.blur_glossy, c.caustics_reflective, c.caustics_refractive = 4.0, 0.6, False, False

    world = bpy.data.worlds.new("night")
    scene.world = world
    bg = next(n for n in world.node_tree.nodes if n.bl_idname == "ShaderNodeBackground")
    bg.inputs["Color"].default_value = (0.010, 0.017, 0.035, 1)

    # the ground: dark stone whose fine grain only the final resolves
    bpy.ops.mesh.primitive_plane_add(size=60)
    ground = bpy.context.object
    stone, b = principled("stone", (0.045, 0.047, 0.055), 0.62)
    nt = stone.node_tree
    grain = nt.nodes.new("ShaderNodeTexNoise")
    grain.inputs["Scale"].default_value, grain.inputs["Detail"].default_value = 90.0, 8.0
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.35
    nt.links.new(grain.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], b.inputs["Normal"])
    ground.data.materials.append(stone)

    # the orb: a warm skin that glows (its strength moves in shot.py) with a light inside it
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.32, segments=64, ring_count=32, location=(0, 0, 0.6))
    orb = bpy.context.object
    orb.name = "orb"
    bpy.ops.object.shade_smooth()
    skin, b = principled("orb", (0.95, 0.62, 0.36), 0.38, **{"Subsurface Weight": 0.5, "Subsurface Scale": 0.15,
                                                            "Emission Color": (1.0, 0.55, 0.22, 1), "Emission Strength": 0.0})
    orb.data.materials.append(skin)
    bpy.ops.object.light_add(type="POINT", location=(0, 0, 0.6))
    inner = bpy.context.object
    inner.name = "inner"
    inner.data.color, inner.data.shadow_soft_size, inner.data.energy = (1.0, 0.56, 0.22), 0.12, 0.0
    inner.parent = orb
    inner.location = (0, 0, 0)
    # (its skin casts no shadow from the light inside: the light reaches the stone as if the orb were lit through)
    ab.no_shadow_from(inner, [orb])

    # a cool rim that lights the orb alone, and a faint moon over everything
    bpy.ops.object.light_add(type="AREA", location=(-2.2, 2.6, 1.8))
    rim = bpy.context.object
    rim.data.color, rim.data.energy, rim.data.size = (0.45, 0.70, 1.0), 260.0, 2.2
    rim.rotation_euler = (math.radians(62), 0, math.radians(-140))
    ab.light_only(rim, [orb])
    bpy.ops.object.light_add(type="SUN")
    moon = bpy.context.object
    moon.data.color, moon.data.energy, moon.data.angle = (0.55, 0.72, 1.0), 0.35, math.radians(11)
    moon.rotation_euler = (math.radians(52), 0, math.radians(30))

    # specks of light far behind, discs at this aperture
    rng = random.Random(7)
    speck = bpy.data.materials.new("speck")
    sb = next(n for n in speck.node_tree.nodes if n.bl_idname == "ShaderNodeBsdfPrincipled")
    sb.inputs["Base Color"].default_value = (0, 0, 0, 1)
    sb.inputs["Emission Color"].default_value = (1.0, 0.72, 0.42, 1)
    sb.inputs["Emission Strength"].default_value = 6.0
    for _ in range(36):
        bpy.ops.mesh.primitive_ico_sphere_add(radius=0.025, subdivisions=2,
                                              location=(rng.uniform(-5, 5), rng.uniform(5, 14), rng.uniform(0.2, 2.6)))
        bpy.context.object.data.materials.append(speck)

    # the camera, its focus on the orb (where it stands moves in shot.py)
    bpy.ops.object.empty_add(location=(0, 0, 0.55))
    aim = bpy.context.object
    aim.name = "aim"
    bpy.ops.object.camera_add(location=(0.6, -4.6, 0.95))
    cam = bpy.context.object
    cam.name = "camera"
    cam.data.lens = 55
    look = cam.constraints.new("TRACK_TO")
    look.target, look.track_axis, look.up_axis = aim, "TRACK_NEGATIVE_Z", "UP_Y"
    scene.camera = cam
    ab.focus_on(cam, orb, fstop=0.6)

    ab.Haze(scene, density=0.035, start=1.5, color=(0.030, 0.050, 0.090), glows=[(inner, 0.05)])
