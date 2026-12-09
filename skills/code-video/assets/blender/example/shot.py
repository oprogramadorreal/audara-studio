"""The example shot's program: the scene from build.py, kept between runs, and what moves, from t alone.
cues.json holds the keys (seconds into the shot): changing one makes the shot again without building its scene."""
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import audara_blender as ab  # noqa: E402 (run.ts puts the kit on the path)
from build import build  # noqa: E402

glow = ab.Channel.load("cues.json", "glow")        # the orb's light, 0 to 1
height = ab.Channel.load("cues.json", "height")    # the orb's centre above the ground, metres
camera = ab.Channel.load("cues.json", "camera")    # where the camera stands (x, y, z)

shot = ab.Shot(video_fps=60, shutter=0.2, samples={"draft": 8, "final": 64})
scene = shot.open(build, key=["build.py"])
orb, inner, cam = (bpy.data.objects[n] for n in ("orb", "inner", "camera"))
skin = next(n for n in bpy.data.materials["orb"].node_tree.nodes if n.bl_idname == "ShaderNodeBsdfPrincipled").inputs["Emission Strength"]


def apply(scene, t):
    g = glow(t)
    orb.location.z = height(t)
    inner.data.energy = 90.0 * g
    skin.default_value = 0.6 * g
    cam.location = camera(t)


shot.each_frame(apply)
shot.render(scene)
