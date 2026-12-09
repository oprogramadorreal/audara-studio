"""A shot program's side of scripts/shot.ts, for Blender (the code-video skill's Blender kit; its README).

    import audara_blender as ab
    shot = ab.Shot(video_fps=60, shutter=0.2, samples={"draft": 16, "final": 128})
    scene = shot.open(build, key=["build.py"])   # built once per bytes of build.py, then loaded from .audara-cache/
    shot.each_frame(apply)                        # apply(scene, t): everything that moves, from t in seconds
    shot.render(scene)                            # frames {first}..{last} of the tier shot.ts asked for, into {out}

Run by scripts/blender/run.ts, which scripts/shot.ts runs: the frames to render, their size, the tier and the rest
come from shot.ts's AUDARA_SHOT_* variables. One Blender process renders every frame of a run, with Cycles'
persistent data, so the scene is synced once. A frame is a function of its time alone: the build is the same for
every frame, and apply() sets what changes from t (it also runs for the motion-blur steps between frames), so any
frame renders alone to the same picture as inside a run, and a cue's change needs no new build.
"""
import hashlib
import json
import math
import os
import sys
import time

import bpy

KIT = 1  # (part of the build's key: a kit that builds differently builds again)
ORDER = ("OPTIX", "CUDA", "HIP", "METAL", "ONEAPI")


def say(message):
    """A line the make shows (run.ts passes the lines that start with "audara: "; the rest go to the log)."""
    print(f"audara: {message}", flush=True)


def stop(message):
    say(message)
    sys.stdout.flush()
    os._exit(1)


def nodes(idblock):
    """A material's or world's node tree, switched on first where Blender makes none (before 5.0, a new one has
    none). Cycles renders the tree, so set the colour there: a world's on its Background node, a material's on its
    Principled BSDF's Base Color (a world switched on here keeps the colour it had; a 5.x world's tree comes with
    it, and its colour property set later doesn't reach it)."""
    if idblock.node_tree is None:
        idblock.use_nodes = True
    return idblock.node_tree


def _alive(pid):
    """Whether a process runs. (os.kill(pid, 0) ends the process on Windows: there, ask for its handle.)"""
    if pid <= 0:
        return True
    if os.name == "nt":
        import ctypes
        k = ctypes.windll.kernel32
        h = k.OpenProcess(0x00100000, False, pid)  # SYNCHRONIZE
        if not h:
            return False
        try:
            return k.WaitForSingleObject(h, 0) != 0  # WAIT_OBJECT_0: it has exited
        finally:
            k.CloseHandle(h)
    try:
        os.kill(pid, 0)
        return True
    except ProcessLookupError:
        return False
    except PermissionError:
        return True


def _recipe(name):
    """The shot's recipe, shots/<shot>/shot.json, or None."""
    try:
        with open(os.path.join(_project(), "shots", name, "shot.json"), encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return None


def _project():
    return os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


class Shot:
    """One run of a shot's program: the frames shot.ts asked for, at the tier and size it asked for.

    video_fps, shutter: the video's frame rate and shutter (video.json's, 0.2 by default: a fifth of a video
    frame), so the shot's motion blur is the engine's, in seconds; the shot's own fps must divide video_fps.
    samples: Cycles samples per tier, fixed (adaptive sampling stops at a different count in each run, and
    check renders frames again). look: an AgX look ("None", "Punchy", ...; Blender lists them).
    """

    def __init__(self, video_fps, shutter=0.2, samples=None, look="None"):
        env = os.environ
        if "AUDARA_SHOT_OUT" not in env:
            stop("this program is run by scripts/shot.ts: bun scripts/shot.ts make <shot> (or frame <shot> --t <seconds>)")
        self.out = env["AUDARA_SHOT_OUT"]
        self.first, self.last = int(env["AUDARA_SHOT_FIRST"]), int(env["AUDARA_SHOT_LAST"])
        self.fps = float(env["AUDARA_SHOT_FPS"])
        self.size = (int(env["AUDARA_SHOT_WIDTH"]), int(env["AUDARA_SHOT_HEIGHT"]))
        self.name = env.get("AUDARA_SHOT_NAME", "shot")
        self.inputs = env.get("AUDARA_SHOT_INPUTS", "")
        tier = env.get("AUDARA_SHOT_TIER")
        recipe = _recipe(self.name) or {}
        # (a project's shot.ts older than tiers runs a recipe with "draft" as one without: no tier comes, or
        # {tier} comes as it is written)
        if "{tier}" in sys.argv or (tier is None and recipe.get("draft") is not None):
            stop("this project's scripts/shot.ts is older than shot tiers, so it can't make this shot's draft or final: "
                 "run the code-video skill's scripts/init.ts here with --force (it updates scripts/shot.ts and render.ts, "
                 "keeping the old ones as .orig), then make the shot again")
        self.tier = tier or "final"
        self.video_fps, self.shutter, self.look = float(video_fps), float(shutter), look
        ratio = self.video_fps / self.fps
        if abs(ratio - round(ratio)) > 1e-6:
            stop(f"the shot's {self.fps:g} fps doesn't divide the video's {self.video_fps:g}: its frames would be held "
                 f"for uneven counts of video frames (a judder); use {self.video_fps:g} or a divisor of it in shot.json")
        self.samples = {"draft": 16, "final": 128, **(samples or {})}
        self.cache = env.get("AUDARA_BLENDER_CACHE") or os.path.join(_project(), ".audara-cache", "blender")
        self.parent = int(env.get("AUDARA_BLENDER_PARENT", "0"))
        self._apply = None
        self._failed = None

    # ---------------------------------------------------------------- the scene, built once per its inputs
    def open(self, build, key=None):
        """The scene: build() run in an empty file and kept under .audara-cache/blender/builds/, or the kept one.

        key: the files build() is made from (paths from the recipe folder), whose bytes, with the kit's and
        Blender's version, name the kept build; by default every input of the shot (AUDARA_SHOT_INPUTS). Never the
        tier, size or fps: a shot's draft, its final and check share one build. A file that only sets what
        moves (cues, timings, light levels read by apply()) stays out of key, so changing it builds nothing.
        """
        h = hashlib.sha256(f"kit {KIT} blender {bpy.app.version_string}\n".encode())
        with open(os.path.abspath(__file__), "rb") as f:
            h.update(f.read())
        if key is None:
            h.update(self.inputs.encode())
        else:
            for p in sorted(key):
                with open(p, "rb") as f:
                    h.update(p.encode() + b"\0" + f.read())
        folder = os.path.join(self.cache, "builds")
        os.makedirs(folder, exist_ok=True)
        path = os.path.join(folder, f"{self.name}-{h.hexdigest()[:16]}.blend")
        if not os.path.exists(path):
            t0 = time.time()
            bpy.ops.wm.read_factory_settings(use_empty=True)
            build()
            tmp = f"{path}.{os.getpid()}.blend"
            bpy.ops.wm.save_as_mainfile(filepath=tmp, copy=True, compress=False)
            os.replace(tmp, path)
            say(f"{self.name}: built its scene in {time.time() - t0:.1f} s (kept for later runs while what builds it stays as it is)")
        # (the kept file is opened even after a build, so every run starts from the same bytes)
        bpy.ops.wm.open_mainfile(filepath=path, load_ui=False)
        kept = sorted((os.path.join(folder, f) for f in os.listdir(folder) if f.startswith(self.name + "-") and f.endswith(".blend")),
                      key=os.path.getmtime, reverse=True)
        for old in kept[4:]:
            try:
                os.remove(old)
            except OSError:
                pass
        os.utime(path)
        return bpy.context.scene

    # ---------------------------------------------------------------- what moves
    def each_frame(self, apply):
        """apply(scene, t) sets everything that moves from t, the seconds into the shot (frame k is at (k - 1) / fps).
        It runs for each frame and for each motion-blur step between, so it reads t and nothing else."""
        self._apply = apply
        fps = self.fps

        # (Blender prints an error raised in a handler, its traceback in the log, and renders on with what the last
        # call set: the error is kept, and render() ends the run on it without keeping that frame)
        def handler(scene, *_):
            t = (scene.frame_current + scene.frame_subframe - 1) / fps
            try:
                apply(scene, t)
            except Exception:
                if self._failed is None:
                    self._failed = t
                raise

        bpy.app.handlers.frame_change_pre.append(handler)

    # ---------------------------------------------------------------- the render
    def setup(self, scene):
        """The tier's settings, the device, the colour and the motion blur; render() calls it."""
        r, c = scene.render, scene.cycles
        r.engine = "CYCLES"
        r.resolution_x, r.resolution_y = self.size
        r.resolution_percentage = 100
        r.pixel_aspect_x = r.pixel_aspect_y = 1
        r.fps = round(self.fps)
        r.fps_base = round(self.fps) / self.fps
        scene.frame_start, scene.frame_end = 1, max(1, self.last)
        self.device = pick_device(scene)
        c.samples = int(self.samples[self.tier])
        c.use_adaptive_sampling = False
        c.use_animated_seed = True  # (the noise differs frame to frame, and is the same for a frame in every run)
        c.use_denoising = True
        c.denoiser = "OPENIMAGEDENOISE"
        c.denoising_input_passes = "RGB_ALBEDO_NORMAL"
        c.denoising_prefilter = "ACCURATE"
        c.denoising_use_gpu = self.device != "CPU"
        r.use_persistent_data = True
        # an opaque plate, finished: AgX into sRGB, as the engine draws an 8-bit frame (its entry's post
        # { bloom: 0, shoulder: 0, halation: 0 }, the README), and no alpha
        r.film_transparent = False
        scene.display_settings.display_device = "sRGB"
        scene.view_settings.view_transform = "AgX"
        scene.view_settings.look = self.look
        img = r.image_settings
        img.file_format, img.color_mode, img.color_depth, img.compression = "PNG", "RGB", "8", 15
        # the engine's shutter, in seconds, centred on the frame
        r.use_motion_blur = self.shutter > 0
        r.motion_blur_shutter = self.shutter * self.fps / self.video_fps
        r.motion_blur_position = "CENTER"

    def render(self, scene):
        """Frames first..last into out, as <k in six digits>.png, then its timings beside its log (<shot>-<tier>.json), out of {out}."""
        if self._apply is None:
            say("no each_frame(apply): every frame shows the scene as built")
        self.setup(scene)
        os.makedirs(self.out, exist_ok=True)
        times = []
        for k in range(self.first, self.last + 1):
            if not _alive(self.parent):
                stop("the make that started this render is gone: stopping")
            t0 = time.time()
            scene.frame_set(k)
            r = scene.render
            r.filepath = os.path.join(self.out, f"{k:06d}.png")
            if self._failed is None:
                bpy.ops.render.render(write_still=True)
            if self._failed is not None:
                try:
                    os.remove(r.filepath)
                except OSError:
                    pass
                stop(f"apply() failed at {self._failed:.4f} s into the shot, frame {k} (its traceback is in the log): no frame of it is kept")
            times.append(time.time() - t0)
            print(f"frame {k} in {times[-1]:.2f} s", flush=True)
        side = {
            "blender": bpy.app.version_string, "device": self.device, "tier": self.tier,
            "samples": int(self.samples[self.tier]), "size": list(self.size), "fps": self.fps,
            "secondsPerFrame": round(sum(times) / max(1, len(times)), 3),
        }
        # (beside the log, not among the frames: a version holds its frames alone, and a final made in more than
        # one run would publish the last run's)
        side_file = os.path.splitext(os.environ.get("AUDARA_BLENDER_LOG") or os.path.join(self.cache, "logs", f"{self.name}-{self.tier}.log"))[0] + ".json"
        os.makedirs(os.path.dirname(side_file), exist_ok=True)
        with open(side_file, "w", encoding="utf-8") as f:
            json.dump(side, f, indent=1)
        print(f"rendered {len(times)} frames, {side['secondsPerFrame']} s each on {self.device}", flush=True)


def pick_device(scene):
    """The fastest device Cycles can use here: OptiX, CUDA, HIP, Metal, oneAPI, then the CPU (said, since a time
    estimated on a GPU no longer holds). AUDARA_BLENDER_DEVICE=CPU (or OPTIX, ...) picks one."""
    want = os.environ.get("AUDARA_BLENDER_DEVICE", "").upper()
    prefs = bpy.context.preferences.addons["cycles"].preferences
    for kind in ([] if want == "CPU" else [want] if want else ORDER):
        try:
            prefs.compute_device_type = kind
        except TypeError:
            continue
        prefs.refresh_devices()
        gpus = [d for d in prefs.devices if d.type == kind]
        if gpus:
            for d in prefs.devices:
                d.use = d.type == kind
            scene.cycles.device = "GPU"
            name = f"{kind} ({', '.join(sorted({d.name for d in gpus}))})"
            say(f"rendering on {name}")
            return name
    scene.cycles.device = "CPU"
    if want != "CPU":
        say("no GPU Cycles can use here: rendering on the CPU, many times slower, so a time estimated on a GPU doesn't hold")
    return "CPU"


# ---------------------------------------------------------------------------------------------------- channels
class Channel:
    """A value keyed at times, monotone between keys: it never overshoots a key (Fritsch and Carlson's cubic), so
    a light or a move eases into its cue without a spline's bounce, and holds still at its first and last keys.
    A function of t alone, in numpy (bundled with Blender). keys: [(t, value), ...], value a number or a tuple.

        glow = Channel([(0, 0), (0.8, 1), (2.4, 0.3)]); glow(1.2)
        Channel.load("cues.json", "glow")   # {"glow": [[0, 0], [0.8, 1], ...]}
    """

    def __init__(self, keys):
        import numpy as np
        ks = sorted(keys, key=lambda k: k[0])
        if not ks:
            raise ValueError("a channel needs at least one key")
        self.t = np.array([float(k[0]) for k in ks])
        v = np.array([k[1] for k in ks], dtype=float)
        self.scalar = v.ndim == 1
        self.v = v.reshape(len(ks), -1)
        n = len(ks)
        m = np.zeros_like(self.v)
        if n > 2:
            h = np.diff(self.t)[:, None]
            d = np.diff(self.v, axis=0) / np.where(h == 0, 1, h)
            for i in range(1, n - 1):
                a, b = d[i - 1], d[i]
                w1, w2 = 2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]
                same = (a * b) > 0
                m[i] = np.where(same, (w1 + w2) / np.where(same, w1 / np.where(a == 0, 1, a) + w2 / np.where(b == 0, 1, b), 1), 0)
        self.m = m

    @classmethod
    def load(cls, path, name):
        with open(path, encoding="utf-8") as f:
            return cls(json.load(f)[name])

    def __call__(self, t):
        import numpy as np
        tt, v, m = self.t, self.v, self.m
        if t <= tt[0] or len(tt) == 1:
            out = v[0]
        elif t >= tt[-1]:
            out = v[-1]
        else:
            i = int(np.searchsorted(tt, t, side="right")) - 1
            h = tt[i + 1] - tt[i]
            s = (t - tt[i]) / h
            s2, s3 = s * s, s * s * s
            out = (2 * s3 - 3 * s2 + 1) * v[i] + (s3 - 2 * s2 + s) * h * m[i] + (-2 * s3 + 3 * s2) * v[i + 1] + (s3 - s2) * h * m[i + 1]
        return float(out[0]) if self.scalar else tuple(float(x) for x in out)


# ---------------------------------------------------------------------------------------------------- light
def _collection(name, objects):
    col = bpy.data.collections.new(name)
    for o in objects:
        col.objects.link(o)
    return col


def light_only(light, objects):
    """The light reaches these objects and nothing else (a rim on the hero, a catchlight seen only in the eyes):
    Blender's light linking. Returns the collection, to add objects to later."""
    col = _collection(f"{light.name} reaches", objects)
    light.light_linking.receiver_collection = col
    return col


def no_shadow_from(light, objects):
    """These objects cast no shadow from this light; everything else still does. A light inside a body shines
    through its skin and is still shaded by what grows on it, fur or down: light from within (shadow linking)."""
    col = _collection(f"{light.name} passes", objects)
    for co in col.collection_objects:
        co.light_linking.link_state = "EXCLUDE"
    light.light_linking.blocker_collection = col
    return col


def focus_on(camera, target, fstop=2.8):
    """The camera's focus follows an object (its origin) in every frame and motion-blur step; round bokeh."""
    dof = camera.data.dof
    dof.use_dof, dof.focus_object, dof.aperture_fstop, dof.aperture_blades = True, target, fstop, 0


# ---------------------------------------------------------------------------------------------------- haze
class _Nodes:
    """A shader node tree written as expressions: each call adds a node and returns its output socket."""

    def __init__(self, tree):
        self.tree = tree

    def node(self, kind, **props):
        n = self.tree.nodes.new(kind)
        for k, v in props.items():
            setattr(n, k, v)
        return n

    def feed(self, socket, value):
        if isinstance(value, bpy.types.NodeSocket):
            self.tree.links.new(value, socket)
        else:
            socket.default_value = value

    def math(self, op, a, b=0.0):
        n = self.node("ShaderNodeMath", operation=op)
        self.feed(n.inputs[0], a)
        self.feed(n.inputs[1], b)
        return n.outputs[0]

    def vec(self, op, a, b=None, scale=None):
        n = self.node("ShaderNodeVectorMath", operation=op)
        self.feed(n.inputs[0], a)
        if b is not None:
            self.feed(n.inputs[1], b)
        if scale is not None:
            self.feed(n.inputs["Scale"], scale)
        return n.outputs["Value"] if op in ("DOT_PRODUCT", "LENGTH", "DISTANCE") else n.outputs["Vector"]

    def driven_vector(self, obj, what="location"):
        """A vector that follows an object's world position (drivers: evaluated for every frame and step)."""
        n = self.node("ShaderNodeCombineXYZ")
        for i, axis in enumerate("XYZ"):
            d = n.inputs[i].driver_add("default_value").driver
            d.type = "AVERAGE"
            var = d.variables.new()
            var.type = "TRANSFORMS"
            t = var.targets[0]
            t.id, t.transform_type, t.transform_space = obj, f"LOC_{axis}", "WORLD_SPACE"
        return n.outputs[0]

    def driven_value(self, idblock, path, factor=1.0):
        n = self.node("ShaderNodeValue")
        d = n.outputs[0].driver_add("default_value").driver
        d.type = "SCRIPTED"
        var = d.variables.new()
        var.name, var.type = "v", "SINGLE_PROP"
        var.targets[0].id_type = "LIGHT"
        var.targets[0].id, var.targets[0].data_path = idblock, path
        d.expression = f"v * {factor!r}"
        return n.outputs[0]


class Haze:
    """Air with depth, computed in the shaders on camera rays only: each surface's colour times
    T = exp(-density * max(d - start, 0)) plus colour * (1 - T), d the ray's length; and the glow a point light
    makes in that air, the closed-form integral of its light along the ray, [atan((d - t0) / h) + atan(t0 / h)] / h
    (h the ray's distance from the light, t0 where it passes closest). Bounce and shadow rays see the scene as it
    is, so it costs about nothing (sampled volumes cost a third more a frame in one study, and looked worse).

        haze = Haze(scene, density=0.04, start=2, color=(0.05, 0.08, 0.14), glows=[(lamp, 0.02)])
        haze.density.default_value = 0.06        # (in apply(): its sockets can move with t)

    glows: (point light, strength): its colour, and its power times strength, follow the light in every frame.
    far: where the sky is, for its haze and glow. Materials made after it need haze.add(material); a material
    without nodes (Blender before 5.0 makes them so) is left as it is, without haze: nodes(material) first.
    """

    def __init__(self, scene, density=0.03, start=0.0, color=(0.05, 0.08, 0.13), glows=(), far=500.0):
        # (the air's settings in a group of their own, which the surfaces' haze and the sky's both read)
        self.air = air = bpy.data.node_groups.new("audara air", "ShaderNodeTree")
        x = _Nodes(air)
        out = x.node("NodeGroupOutput")
        for name, kind, node in (("density", "NodeSocketFloat", "ShaderNodeValue"), ("start", "NodeSocketFloat", "ShaderNodeValue"), ("color", "NodeSocketColor", "ShaderNodeRGB")):
            air.interface.new_socket(name, in_out="OUTPUT", socket_type=kind)
            x.feed(out.inputs[name], x.node(node, name=name).outputs[0])
        self.density, self.start, self.color = (air.nodes[k].outputs[0] for k in ("density", "start", "color"))
        self.density.default_value, self.start.default_value, self.color.default_value = density, start, (*color[:3], 1)
        self.group = self._tree(air, glows, world=False)
        self.sky = self._tree(air, glows, world=True, far=far, camera=scene.camera)
        for m in bpy.data.materials:
            self.add(m)
        if scene.world:
            self._wrap(nodes(scene.world), "ShaderNodeOutputWorld", self.sky)

    def add(self, material):
        if material.node_tree:
            self._wrap(material.node_tree, "ShaderNodeOutputMaterial", self.group)

    @staticmethod
    def _wrap(tree, kind, group):
        out = next((n for n in tree.nodes if n.bl_idname == kind and n.is_active_output), None) or next((n for n in tree.nodes if n.bl_idname == kind), None)
        if out is None or not out.inputs["Surface"].links or any(n.bl_idname == "ShaderNodeGroup" and n.node_tree == group for n in tree.nodes):
            return
        src = out.inputs["Surface"].links[0].from_socket
        g = tree.nodes.new("ShaderNodeGroup")
        g.node_tree = group
        tree.links.new(src, g.inputs[0])
        tree.links.new(g.outputs[0], out.inputs["Surface"])

    @staticmethod
    def _tree(air, glows, world, far=500.0, camera=None):
        tree = bpy.data.node_groups.new("audara sky haze" if world else "audara haze", "ShaderNodeTree")
        tree.interface.new_socket("Shader", in_out="INPUT", socket_type="NodeSocketShader")
        tree.interface.new_socket("Shader", in_out="OUTPUT", socket_type="NodeSocketShader")
        x = _Nodes(tree)
        gin, gout = x.node("NodeGroupInput"), x.node("NodeGroupOutput")
        settings = x.node("ShaderNodeGroup", node_tree=air)
        density, start, color = (settings.outputs[k] for k in ("density", "start", "color"))
        path, geo = x.node("ShaderNodeLightPath"), x.node("ShaderNodeNewGeometry")
        camera_ray = path.outputs["Is Camera Ray"]
        incoming = geo.outputs["Incoming"]
        if world:
            d = far
            origin = x.driven_vector(camera)
        else:
            d = path.outputs["Ray Length"]
            origin = x.vec("ADD", geo.outputs["Position"], x.vec("SCALE", incoming, scale=d))
        through = x.math("EXPONENT", x.math("MULTIPLY", x.math("MAXIMUM", x.math("SUBTRACT", d, start), 0.0), x.math("MULTIPLY", density, -1.0)))
        fac = x.math("MULTIPLY", camera_ray, x.math("SUBTRACT", 1.0, through))
        air = x.node("ShaderNodeBackground" if world else "ShaderNodeEmission")
        x.feed(air.inputs["Color"], color)
        air.inputs["Strength"].default_value = 1.0
        mix = x.node("ShaderNodeMixShader")
        x.feed(mix.inputs[0], fac)
        x.feed(mix.inputs[1], gin.outputs[0])
        x.feed(mix.inputs[2], air.outputs[0])
        result = mix.outputs[0]
        ray = x.vec("SCALE", incoming, scale=-1.0)
        for light, strength in glows:
            to = x.vec("SUBTRACT", x.driven_vector(light), origin)
            t0 = x.vec("DOT_PRODUCT", to, ray)
            off = x.vec("SUBTRACT", to, x.vec("SCALE", ray, scale=t0))
            h = x.math("SQRT", x.math("MAXIMUM", x.vec("DOT_PRODUCT", off, off), 1e-4))
            span = x.math("ADD", x.math("ARCTANGENT", x.math("DIVIDE", x.math("SUBTRACT", d, t0), h)), x.math("ARCTANGENT", x.math("DIVIDE", t0, h)))
            # (the light's power in watts over 4 pi, times the air's density and the strength given)
            power = x.driven_value(light.data, "energy", strength / (4 * math.pi))
            glow = x.math("MULTIPLY", x.math("MULTIPLY", x.math("DIVIDE", span, h), power), x.math("MULTIPLY", density, camera_ray))
            e = x.node("ShaderNodeBackground" if world else "ShaderNodeEmission")
            e.inputs["Color"].default_value = (*light.data.color, 1)
            for i in range(3):  # (the light's colour, as it moves)
                d = e.inputs["Color"].driver_add("default_value", i).driver
                d.type = "AVERAGE"
                var = d.variables.new()
                var.type = "SINGLE_PROP"
                var.targets[0].id_type = "LIGHT"
                var.targets[0].id, var.targets[0].data_path = light.data, f"color[{i}]"
            x.feed(e.inputs["Strength"], glow)
            add = x.node("ShaderNodeAddShader")
            x.feed(add.inputs[0], result)
            x.feed(add.inputs[1], e.outputs[0])
            result = add.outputs[0]
        x.feed(gout.inputs[0], result)
        return tree

