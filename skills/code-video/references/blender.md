# Blender

Blender for the few 3D shots three.js can't model or light well enough, run headless from a script: never
through a GUI, an MCP server or screen control (they need a window and a person watching, and fail unattended).
Read it when a shot needs one of the things below and Blender is installed, or the director asks for it.
Checked 2026-10 with Blender 5.2.2 LTS on Windows 11 (an RTX laptop); other versions move the Python API.

## When it earns its place

- Path-traced light (soft bounce light, glass, caustics, a clay or diorama look), cloth, fluid and rigid-body
  simulations, geometry nodes, a modelled hero object (a product, a logo with real bevels, a character).
- Not for a camera move: smooth 3D camera rides are what a model reaches for when asked for fluid motion,
  and three.js does them already. A shot that only needs bevelled type or simple solids stays in three.js
  (`MeshPhysicalMaterial`, a PMREM environment: `references/contract.md`, "three.js in this engine"), and
  so does a photographic shot of built or natural things (stone, wood, lacquer, metal, terrain) in sunlight
  and haze: `references/realism.md`, whose kit also lights a GLB exported from here.
- Without Blender, make the shot in three.js and say in a line what Blender would have added.

## Running it

Find it in `BLENDER_BIN`, on the PATH, then where installers put it: Windows `C:\Program Files\Blender
Foundation\Blender <x.y>\blender.exe`, macOS `/Applications/Blender.app/Contents/MacOS/Blender`, Linux the
official tarball, snap or flatpak (distribution packages often lag a version). Install it in a short folder
on Windows: from a deep one (past 260 characters) its glTF exporter fails to import and every start prints a
traceback. Without an install, `uv run --no-project --python 3.13 --with bpy==5.2.2 python script.py`
runs the same script (a 645 MB package; its EEVEE renders on the integrated GPU, so use it for export, not
for frames).

```
blender -b --factory-startup --python-exit-code 1 -P scene.py -- <args>
```

- `--python-exit-code 1` makes a failing script fail the command (it exits 0 otherwise); judge by the files
  it wrote, not by stderr, where add-on tracebacks appear on clean runs.
- Print `bpy.app.version` first: 5.x changed actions (no `.fcurves`; layers and channelbags), deprecates
  `use_nodes`, and defaults to the AgX view transform and a 0.5 shutter.
- It writes user files (Windows `%APPDATA%\Blender Foundation`, macOS `~/Library/Application Support/Blender`,
  Linux `~/.config/blender`) even with `--factory-startup`; the environment variable
  `BLENDER_USER_RESOURCES=<folder>` keeps them in the project's `.audara-cache/`, which a sandbox that blocks
  writes outside the project also needs. If it still can't start and nobody can approve running it outside
  the sandbox, make the shot in three.js and say what Blender would have added.

## First choice: a GLB the engine animates

The scene stays live in the preview, the engine's motion blur, bloom and 4K apply, and timing stays in code.
Export took about a second for a bevelled six-letter word (440 kB):

```python
bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", export_apply=True, export_animations=True,
    export_animation_mode="SCENE", export_anim_scene_split_object=False,  # one clip, not one per object
    export_force_sampling=True, export_frame_range=True, export_yup=True, export_cameras=False, export_lights=False)
```

- Frame 0 is t = 0 of the clip (keys at frame/fps). Hide an object by scaling all three axes to 0: one axis
  at 0, or 0.01, leaves a face or a speck that the bloom finds.
- Lights, camera and framing are three.js's: load in `init()` (`GLTFLoader`, an environment from
  `PMREMGenerator` + `RoomEnvironment`), and pose the clip from `t`, clamped, since a play-once clip set with
  `mixer.setTime` jumps back to its start once it has ended:

```ts
this.action = this.mixer.clipAction(gltf.animations[0]!); this.action.play();
private pose(ct: number) { const a = this.action, d = a.getClip().duration;
  a.enabled = true; a.paused = false; a.time = clamp(ct, 0, d); this.mixer.update(0); }  // render(): this.pose(f.t - start)
```

- Procedural materials and geometry nodes don't survive export: bake them (textures, applied modifiers);
  a baked Cycles lightmap or AO keeps Blender's light on geometry the engine still moves.

## Second choice: rendered frames

For what only Blender's renderer makes (Cycles light, volumes, a simulation too heavy to export). The
camera and the look are baked in, and every change costs a re-render (EEVEE on a laptop RTX: about 0.3 s a
frame at 1600×600; Cycles about 2.5 s).

- RGBA PNGs at the video's fps, `film_transparent`, the Standard view transform (AgX would be tone-mapped
  twice), Blender's motion blur on, its shutter the video's (0.2 unless `video.json` says otherwise) and
  centred on the frame, so the layer blurs like the rest.
- Played through the footage path (`references/contract.md`, "Images and footage"): frames picked by
  `frameTime(t)`, drawn at 1:1. Crop to the object: each frame costs width × height × 4 bytes of GPU memory
  (60 frames at 1600×600: 230 MB; full-frame 1080p: about 500 MB a second). A master at `--scale 2` means rendering at 2×,
  about four times the memory and the render time (`references/contract.md`, "4K").
- 8-bit frames lose HDR: glow added in the engine, or baked into the frames.
- Frames from the Blender app, not the bpy module: on a Windows laptop with two GPUs the module's EEVEE ran
  on the integrated one.
- Record the script, the Blender version and the command in `assets/SOURCES.md`, like any asset.
- A transparent layer stays on this path: a shot (below) drops alpha.

## A shot of its own: the Blender kit

A shot whose whole picture is Blender's (opaque) is a shot made by `scripts/shot.ts`
(`references/contract.md`, "Images and footage"), through the kit in this skill's `assets/blender/`: copy
`run.ts` and `audara_blender.py` into the project's `scripts/blender/`, and start the shot from its example
(`assets/blender/README.md`: the commands, the recipe, the program, what each piece does). The recipe runs
`bun ../../scripts/blender/run.ts shot.py`, so no machine's path to Blender enters it: the launcher finds
Blender as above (`BLENDER_BIN` first), runs it headless with its files and log under `.audara-cache/blender/`,
and the program renders the frames `shot.ts` asks for in one Blender process, from a scene built once and kept
while what builds it stays the same. `make`, the preview's reload, `check`, a 4K make and the stops below are
`shot.ts`'s.

- **The shot's draft, then its final.** The recipe's `"draft": { "size": 0.5 }` gives the shot two tiers: a
  plain `make` renders the shot's draft (half the size, a few samples, denoised), which the preview and the
  director's notes use, and `make --final <shot>` the final. The draft is the same Cycles scene at a lower
  resolution and sample count, so it shows the light, colour, glow from within, haze, depth of field and
  motion blur the final will, with less detail and more noise (measured on a fur close-up: 34 dB from the
  final at a third of the size and 4 samples; 38 dB at half and 16). EEVEE is no draft of a Cycles look: the
  same shots came out at 16 to 19 dB, the light through fur gone and glass frosted, for only 2.4 times the speed.
- **What it costs.** On an RTX laptop GPU (OptiX, 55 W): the kit's example, a simple scene, drafts 90 frames at
  960×540 in 35 s and makes the final at 1920×1080 and 64 samples in 3.6 s a frame; strand fur took 6 s a frame at
  1920×804 and 28 samples, and its draft a quarter of that, since about 0.5 to 0.9 s a frame (syncing and
  denoising) stays whatever the settings. OptiX was about 7 times CUDA on fur; on the CPU a final takes many
  times longer, and the make says it renders there.
- **When to make the final:** once the director has approved the shot's draft (`make --final` refuses inputs
  whose draft nobody has seen), before the final render, `verify` and the critic's review of it
  (`references/critique.md`, Delivery), at the render's `--scale` for a bigger master (2 for a 1080p video in 4K, 3
  for 720p). `frame <shot> --t <seconds> --final`, at that scale, renders one frame at full quality in seconds to
  judge first; its time times the shot's frames estimates the final, more where the shot shows more. A final
  takes minutes to hours: start it in the background, say when it will end (the make prints its pace every 30 s,
  and `status` says how far it is), and keep working on the rest; a change to its inputs ends it within seconds, and a final that was ended renders
  only its missing frames next time (`status` gives the command, its scale included).
- **The colour:** the frames arrive finished, AgX into sRGB, so the shot's entry gets the post
  `{ bloom: 0, shoulder: 0, halation: 0 }` (the engine's bloom and shoulder would act on them a second time);
  grain and vignette stay the look's, and a crossfade ramps between the posts.
- **`check`:** GPU Cycles differs from run to run by a level on a few percent of the pixels (the denoiser
  spreads its rounding), so the recipe gives `check` a tolerance, and `check` still holds each frame to the shot
  as published (by how far apart its pixels are on average over 16×16, where a glow 2% brighter shows and a
  detail moved within those 16×16 too, and pixel by pixel); on the CPU the frames match exactly.
