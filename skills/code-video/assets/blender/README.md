# blender

A kit for shots that Blender's Cycles renders, made by `scripts/shot.ts` like any shot made by a program,
copied in by the code-video skill when a shot calls for it (its `references/blender.md` says when, and why
a shot's draft is low-resolution Cycles rather than EEVEE). Original code; the realism ideas in it come from
studying [keep-warm](https://github.com/awesomeguy2323/keep-warm) (commit `9d7b3b0`), a 20-second short made
entirely by code in Blender from Python (none of its code is used). Tested with Blender 5.2.2 on Windows 11
with an RTX laptop GPU, and the example's frame on 4.2.23, the oldest it takes (it refuses older): there the
stone's grain is stronger and the inner light shows through the skin (bump and subsurface changed since; the
example was tuned on 5.2), and the first frame waited 7 minutes once while OptiX compiled its kernels for a GPU
newer than that Blender.

```
mkdir -p scripts/blender shots/<shot>
cp <skill>/assets/blender/run.ts <skill>/assets/blender/audara_blender.py scripts/blender/
cp <skill>/assets/blender/example/{shot.json,shot.py,build.py,cues.json} shots/<shot>/   # the example, to start from
```

| File | What it gives |
|---|---|
| `run.ts` | the launcher a recipe runs (`bun ../../scripts/blender/run.ts shot.py`): finds Blender (`BLENDER_BIN`, the PATH, the installers' folders), keeps its user files, kernel caches and log under `.audara-cache/blender/`, stops it when the make is gone |
| `audara_blender.py` | the program's side: `Shot` (the frames, size and tier shot.ts asks for; the scene built once and kept; the device; the colour and motion blur), `Channel`, `light_only`, `no_shadow_from`, `focus_on`, `Haze` |
| `example/` | a 3-second shot (an orb lit from within over dark stone at night, with haze and bokeh): `shot.json`, `shot.py` (what moves), `build.py` (the scene), `cues.json` (the keys), and `scene.ts`, the engine scene that plays it |

## The recipe

```json
{ "command": ["bun", "../../scripts/blender/run.ts", "shot.py", "--tier", "{tier}"],
  "inputs": ["**", "/scripts/blender/audara_blender.py"],
  "fps": 30, "duration": 3, "size": [1920, 1080],
  "draft": { "size": 0.5 },
  "check": { "max": 2, "share": 0.08 } }
```

- `"draft"` gives the shot two tiers: a plain `make` renders the shot's draft (half the size here, and the
  draft's samples), which the preview, stills and notes use; `make --final` the final, which a final render and a
  poster need. Both have every frame. Without `"draft"` the shot is made once, at the final's samples: take
  `"--tier", "{tier}"` out of the command with it (a recipe without tiers gets no `{tier}`, and shot.ts refuses it).
- `"--tier", "{tier}"` lets the program stop at once in a project whose `shot.ts` is older than tiers (it would
  pass `{tier}` as it is written), naming the update.
- `"check"`: GPU Cycles differs from run to run by rounding. On the example, one frame rendered alone twice
  differed by 1 level on about 4% of its pixels (the denoiser spreads it), so `check` compares within that, and
  each frame with the shot as published, by how far apart its pixels are on average over 16×16 (the same frame
  came within 1.5 there, its draft and its final, one whose glow was 2% brighter 3 to 3.5, and a detail moved
  within those 16×16 shows) and pixel by pixel, by the tolerance plus 8 × the recipe's `quality` on at most
  0.01% of the pixels; a detail that moved still differs by more. On the CPU
  (`AUDARA_BLENDER_DEVICE=CPU`) frames are the same in every run.
- The shot's fps divides the video's (30 or 60 in a 60 fps video), or its frames are held for uneven counts.

## The program

```python
import audara_blender as ab
from build import build

glow = ab.Channel.load("cues.json", "glow")
shot = ab.Shot(video_fps=60, shutter=0.2, samples={"draft": 8, "final": 64})
scene = shot.open(build, key=["build.py"])
lamp = bpy.data.objects["inner"]
shot.each_frame(lambda scene, t: setattr(lamp.data, "energy", 90 * glow(t)))
shot.render(scene)
```

- **One process, every frame of a run**, with persistent data: the scene is synced once, not per frame.
- **The build is kept.** `open(build, key)` runs `build()` in an empty file once and keeps the result in
  `.audara-cache/blender/builds/`, named by the bytes of the files in `key` (and the kit's and Blender's
  versions), never by the tier or size: a shot's draft, its final and `check` share it. Keep what moves (cues,
  timings, light levels) in the program and its data, outside `key`, so a changed cue renders again without
  building again.
- **Every frame from its time alone.** `each_frame(apply)` calls `apply(scene, t)` for each frame and for the
  motion-blur steps either side of it (checked: ±0.05 of a frame at a 0.2 shutter), so `apply` sets everything
  that moves from `t`. Frame k (from 1) is at `(k - 1) / fps`. Seeds come from the frame (`use_animated_seed`),
  and sampling is fixed, not adaptive, so a frame renders the same alone or inside a run. An error raised in
  `apply` ends the run and keeps no frame of it (Blender itself would print it and render on with what the last
  call had set).
- **`nodes(material)`** (or a world): its node tree in every Blender the kit takes; before 5.0 a new
  one has none until nodes are switched on.
- **Tiers:** the size is shot.ts's (the draft's fraction of the 1× size, or the final's times its `--scale`);
  the samples are `samples[tier]`, denoised with OpenImageDenoise (albedo and normal), on the GPU when Cycles
  renders there.
- **The device:** OptiX, CUDA, HIP, Metal, oneAPI, then the CPU, said in the make's output; on the CPU it says
  that a time estimated on a GPU no longer holds. `AUDARA_BLENDER_DEVICE` picks one.
- **The colour:** an opaque plate, finished: AgX into sRGB, 8-bit PNG, no alpha. Its entry's post is
  `{ bloom: 0, shoulder: 0, halation: 0 }` (`example/scene.ts`), or the engine's bloom and tone shoulder act on
  it a second time; grain and vignette stay the look's, and a crossfade into another scene ramps the post.
- **Motion blur:** the video's shutter (video.json's, 0.2 by default) in seconds, centred on the frame like the
  engine's: Blender's shutter is `shutter × shot fps / video fps` frames.
- Lines printed with `audara: ` in front reach the make; the rest of Blender's output goes to
  `.audara-cache/blender/logs/<shot>-<tier>.log`, whose last lines a failure prints. `<shot>-<tier>.json` beside
  it records the last run's Blender version, device, tier, samples and seconds per frame; it stays out of the
  frames' folder, so a version holds its frames alone.

## Realism that costs little

- `light_only(light, objects)`: the light reaches those objects alone (a rim on the hero, a catchlight seen
  only in the eyes), with Blender's light linking.
- `no_shadow_from(light, objects)`: those objects cast no shadow from the light while everything else does: a
  light inside a body shines through its skin and is still shaded by fur or down on it (light from within).
- `focus_on(camera, target, fstop)`: the focus follows an object in every frame; round bokeh. Very wide
  apertures (f/0.5 to 1) give the macro, miniature feel that hides a simple set.
- `Haze(scene, density, start, color, glows=[(point_light, strength)])`: air computed in the shaders on camera
  rays only: each surface's colour fades toward the haze's with distance, and a point light's glow in the air
  is the closed-form integral of its light along the ray, its colour and power the light's in every frame.
  Bounce rays see the scene as it is, so it costs about nothing; sampled volumes cost about a third more a
  frame in one study and looked worse. Its `density`, `start` and `color` sockets can move in `apply`.
- `Channel(keys)`: a value keyed at times, monotone between keys (it never overshoots a key, unlike a
  spline), holding still at its ends; numpy, a function of `t`.
- Optional, measured to do nothing on one machine: materials' `emission_sampling = 'NONE'` (emissive
  surfaces not sampled as lights), and a plain diffuse shader for bounce rays on large surfaces.

## Measured (the example, RTX 5070 Laptop GPU at 55 W, Blender 5.2.2, OptiX)

| | |
|---|---|
| the shot's draft: 90 frames at 960×540, 8 samples | 35 s (0.4 s a frame; 44 s the first time, compiling kernels) |
| the final: 90 frames at 1920×1080, 64 samples | 327 s (3.6 s a frame) |
| one frame, `shot.ts frame --t 1.5` | 2.3 s at the draft, 5.3 s at the final |
| `check --n 3` on the final (9 frames) | 46 s |
| a cue changed during the final | the make ended within 10 s (1 s here), nothing published |

A heavier scene costs far more: strand fur took 6 s a frame at 1920×804 and 28 samples on the same machine,
and a quarter of that for a draft at a third of the size and 4 samples, which still showed the light, colour,
depth of field and motion blur; below about 0.5 to 0.9 s a frame (syncing and denoising) a cheaper draft
saves nothing.
