# The engine contract

What a scene may assume, what it owes the engine, why, and the edge cases that catch capable authors in
this engine. Before the first scene, read the first two sections, then the ones your scenes touch; give
its path to scene authors along with `docs/ENGINE.md` (the API and its rules: what to call, and how) and
`references/motion.md` (how things should move). This file holds the reasons and the measurements; the
code for each rule is in `docs/ENGINE.md`. Paths are the project's; `references/…` are this skill's files.
Numbers marked "measured" come from an Intel integrated GPU (ANGLE, Direct3D 11) at 1920×1080 unless they
say otherwise.

Contents
- The rule, and what rests on it
- What verify can't see
- Randomness, flicker and steps
- Noise and emitters
- Stateful scenes
- What render() leaves in `out`
- Time from the data
- Cuts and transitions
- three.js in this engine
- Images and footage
- 4K
- Performance and the cheaper preview path
- Changing the engine

## The rule, and what rests on it

**`render(f, out)` draws the same pixels for the same `f.t`, whatever was drawn before.** Its inputs are
`f.t` and what the Frame derives from it, the video's data, the entry's params and seeded randomness;
nothing carries over from one call to the next. Writing renderers this way comes naturally; what this engine
adds is how much hangs on it:

- **The preview is the render.** The director approves what the preview plays, and the render must be that
  picture, only cleaner. The same code runs live at one sample per frame and headless at up to 324.
- **Every moment is a link.** `?t=` opens exactly that frame, so a note by time is checked in seconds.
- **Motion blur.** The render averages 12 to 324 sub-frames per frame, spread over the video's shutter (a
  fifth of the frame time unless `video.json` says otherwise) and rendered out of time order: 4 evenly spread,
  then two more around each, until the frame stops changing.
- **Ranges render alone.** Stills, a `--from`/`--to` clip and pieces rendered separately are the frames the
  whole video has (measured: two halves rendered side by side and joined with ffmpeg's concat matched a
  single render frame for frame, to the encoder's precision; so did `video --jobs`, which renders in pieces,
  lossless at CRF 0). `video --jobs` compares the frames where its pieces meet.
- **It can be checked.** `render.ts verify` renders the same `t` after different seeks (from 1 s before,
  1 s after, from 0, and straight after the frame before) and fails on any pixel that differs; it also
  checks that motion blur never carries a scene across a hard cut.

## What verify can't see

verify compares single-sample frames reached by different seeks. Each pattern below passed it in testing
while being wrong somewhere verify doesn't look:

| Pattern | Passes verify, but | Where |
|---|---|---|
| `Math.floor(t * fps)` for flicker | every rendered frame shows both states at half strength | Randomness, flicker and steps |
| noise seeded by continuous `t` | the grain the preview shows averages away in the render | Noise and emitters |
| a `stateful` scene adding up `f.dt` | a simulation that isn't linear ends up somewhere else in the preview, after a seek and in the render | Stateful scenes |
| `mixer.setTime()` with a play-once clip | jumps back to the start once the clip has ended | three.js in this engine |
| a step on `t` itself inside one scene (`t >= tCut`, `t >= frameTime(tCut)`, a counter of `t`) | the render shows both states in the frame whose shutter holds the step, a double image | Randomness, flicker and steps |
| a cache that keeps whichever frame first drew it | a still, a clip or a `--jobs` piece that starts inside the stretch shows another picture than the preview | Randomness, flicker and steps |

`Math.random()`, a generator kept across `render()` calls and a target left half-drawn do fail it, with the
scene's name.

## Randomness, flicker and steps

- `Math.random()`, `Date.now()` and `performance.now()` never reach the picture. `hash(i, seed)` is
  stateless: it gives each particle, glyph or cell its own value. `mulberry32(seed)` returns a generator
  that advances on every call: fill arrays from it in `init()`, or make a fresh one inside `render()`.
- Per-frame flicker and jitter key on `frameIdx(t)`, never `Math.floor(t * fps)`. A rendered frame's
  sub-frames are centred on the frame's own time, and `floor` switches exactly there, so half of them see
  one state and half the other (measured: a black/grey alternation keyed on `floor` rendered as a steady
  mid-grey; keyed on `frameIdx`, each frame kept its state). `floor` misses even at one sample: for about one
  frame in twenty at 30 or 60 fps (one in seven at 24), the frame's own time times fps comes out a hair under
  its index (frame 31's time is 31 × (1/30), and that × 30 is 30.999…) and floors to the frame before.
- Anything that changes in steps (a counter, a word lighting up, a font stepping wider, a cut inside a scene,
  a pose that snaps, a punch's start) changes on the frame's own time, so the step falls between two frames
  instead of splitting one frame's sub-frames into a double image. Compare the clock, not the moment:
  `frameTime(t) >= tCut`, never `t >= frameTime(tCut)`, which puts the step on a frame's centre, where half its
  sub-frames fall on each side every time; a counter shows `n(frameTime(t))`, not `n(t)`. A punch or shake of
  the whole frame can be the post's `zoom` or `shake`, which a frame reads once. Motion stays on `t`, so it
  blurs. Nothing at one sample shows the double image (the preview, stills, sheets, `--draft`, verify); a
  still with sub-frames at the frame nearest the step does: `stills --t <frameTime of the step's time>
  --samples 12` (at a time between two frames, even a step taken right blends). In one 13-minute video,
  written by authors given this rule, a scan of the final render found such frames in 72 of its scenes
  (about ten clear enough for a frame-by-frame QC to confirm), after every draft and critic had passed
  them; the repair took 8 hours.
- A cache across frames is fine when its key is everything the result depends on (a layout per line of
  text, a layer redrawn when its text changes). A cache keyed on "the last frame" is state. A key rounded to
  steps (an opacity to hundredths), or one that holds over a stretch (a painting finished at a moment), needs
  the layer drawn with the rounded value, or as at the stretch's first frame, too: drawn with the exact `t`,
  the layer keeps whichever frame filled it first, so a still, a clip or a `--jobs` piece that starts inside
  the stretch draws another picture than the preview (verify's seeks come after the first fill, so they agree),
  or a faint ghost stays while the key reads 0.

## Noise and emitters

**Noise** that changes over time is seeded with `frameIdx(t)` unless it is meant to smooth out. Seeded with
continuous `t`, every sub-frame draws new noise, the render averages it away, and the sampler works hard to
do it (measured on a patch of grain: a standard deviation of 42 levels in the preview and in stills, 3 in the
render; every frame climbed to the 324-sub-frame ceiling instead of stopping at 12). The director would
approve grain the MP4 doesn't have.

**Particles without state:** particle `n` is born at `n / rateMax` on a fixed clock, takes everything else
from `hash(n, …)`, and is placed from its age; a rate that changes over time thins the births (keep `n` when
`hash(n) * rateMax < rate(tb)`) instead of moving them. The code is in `references/glsl-cookbook.md`,
"24. Deterministic particles". Birth times read from the rate at the current `t` slide as `t` moves, every
particle with them (computed: a one-second-old particle moved 17 px per frame instead of 10, and its streak
came out 1.6 times as long).

## Stateful scenes

The pattern and its code are in `docs/ENGINE.md`, "Stateful scenes": a closed form or a table built in
`init()` first (more ways in `references/glsl-cookbook.md`, "25. Motion without state"), `stateful = true`
only for what can only run forward (feedback buffers, a GPU simulation, a physics engine), and then a
simulation stepped at its own fixed rate, counted from the entry's start, to the step `f.t` calls for. Why
each part:

- **A function of `t` first.** It keeps adaptive motion blur and exact seeks; a table costs memory in
  proportion to its length. The render can't sample a stateful scene adaptively: a range that shows one
  renders at a fixed 12 sub-frames, the whole range and not just that entry, so fast motion elsewhere shows
  steps. Give a higher count for the whole render (`--samples 36`), or render the stateful stretch as a
  piece of its own (end of this section).
- **Its own fixed step, not `f.dt`.** `f.dt` is the video time since the scene's last render, and that
  depends on how the frames are drawn: the frame grid in the preview too, but with a frame held or skipped
  there to keep up with the sound, the grid after a seek, the sub-frame spacing in the render. Added up, it keeps the right speed but takes different steps in each,
  and a simulation that isn't linear (a bounce, a collision, a stiff spring, flocking) ends up somewhere
  else in each (measured: a ball bouncing under gravity, 2.9 s into its entry, was drawn 18 px away from
  where a seek put it after playback at 240 frames a second, and 9.5 px away after a 12-sub-frame render;
  stepped at 1/240 s from the entry's start, it was on the same pixel in all three). Paused, `f.t` doesn't
  move and nothing steps.
- **Counted from the entry's start.** A seek then replays exactly what playback did, at a cost that grows
  with the time since the start. Counted from the first `f.t` after `reset()` instead, the replay is bounded
  by `prerollMax` (6 s by default), and the state must forget what came before within that time, or a frame
  reached by a seek differs from the same frame in the render.

verify's seeks all replay the same way, so they agree even when the state hasn't settled. Check a stateful
scene by comparing a still at `t` (reached by a seek) with the frame at `t` of a clip rendered from the
entry's start.

A long render is split by `video --jobs N` (Performance, below), which checks its joins. By hand, rendering
in pieces gives a stateful stretch its own sample count:

```
bun scripts/render.ts video --video <video> --from 0 --to 42 --noaudio --out out/<video>/part1.mp4
bun scripts/render.ts video --video <video> --from 42 --to 60 --noaudio --out out/<video>/part2.mp4
ffmpeg -f concat -safe 0 -i out/<video>/parts.txt -c copy out/<video>/picture.mp4
ffmpeg -i out/<video>/picture.mp4 -i videos/<video>/audio/<file> -map 0:v -map 1:a -c:v copy -c:a aac -b:a 320k -shortest out/<video>/<video>.mp4
```

`parts.txt` lists `file 'part1.mp4'` and `file 'part2.mp4'`, one per line. The last line fits a soundtrack
that is one file played from 0. The soundtrack goes on once, over the joined picture: pieces that each carry
their own audio drift by about 50 ms at every join (measured).

## What render() leaves in `out`

- `out` is a HalfFloat target holding linear HDR colour, one of a few the engine reuses across entries and
  frames: whatever `render()` doesn't draw shows a previous frame or another scene. Start with a fullscreen
  pass, `clearRT(renderer, out, LIN.bg)` or a `comp.draw(…, { mode: 'replace' })` of a full-frame target.
  The renderer's `autoClear` is off, so a three.js pass after a fullscreen pass clears depth itself
  (`renderer.clearDepth()`).
- `render()` is synchronous, and the engine doesn't wait for anything it returns. Everything it needs
  (images, models, decoded frames, tables, text layouts) is ready when `init()` resolves. `init()` runs for
  every entry when the page boots, and every render.ts run boots a page: a slow `init()` costs every reload
  (`--only` loads just the entries named).
- Colours are linear: `C_<KEY>` in GLSL, `LIN.<key>` for uniforms and three.js, `rgba('<key>', a)` for
  Canvas2D, whose layers are sRGB and decoded on upload. The palette is the project's (`src/look.ts`), and
  scenes name its colours by role, so a change to the look reaches every scene.
- What glows: the bloom starts at about 0.7 linear (threshold 1 with a soft knee), and the tone shoulder
  rolls off everything above 0.72, so pure white over a large area lands at 246 of 255 with the default
  bloom and 243 with it off (measured), and a white title on a dark ground gets a faint halo by default. A
  scene that must stay crisp returns `{ bloom: 0 }` or keeps its values under 0.7; values above 1 are for
  light that should glow.
- three.js frees GPU memory only in `dispose()`, and the preview swaps a scene on every save: free the
  targets, textures and geometry the scene made there. It also runs after an `init()` that threw, so it
  copes with what `init()` didn't reach (`this.sky?.dispose()`).

## Time from the data

Every time in the picture comes from `ctx.audio` and `ctx.words`, or from another time computed from them:
cuts from `audio.downbeats` and `audio.sections`, accents from `audio.events(…)` and `f.a`, text from
`words.get('…')` by its words, a named hit from `audio.cue('…')`. Never typed seconds. The data is
measured, so the picture follows it when the soundtrack changes, a note like "two bars later" is a one-word
change, and the preview, stills and render agree because they read the same JSON. What lands on which beat
is craft: `references/motion.md`.
- `words.get()` and `audio.cue()` throw when the text or cue isn't there, and the scene shows its error in
  the preview and renders dark red. Let it: a scene that quietly falls back draws at the wrong time.
- Without `data/audio.json` a beat grid at `video.json`'s `bpm` stands in, but envelopes and onsets read 0:
  a scene driven by `f.a.kick` sits still until the analysis exists (verify warns).
- Times a scene uses more than once (a line's word times, the beats a camera passes through) are found in
  `init()`. The page reloads when the data changes, so they stay current.
- Durations are craft and can be typed (a 0.3 s snap), or counted in beats when they should follow the tempo.

## Cuts and transitions

- Entries that touch make a hard cut, the default: the change lands on one frame, which a downbeat can
  carry. A crossfade spreads it across the overlap and reads in its middle, so a dissolve meant to land on a
  beat is centred on it.
- The render keeps every sub-frame on its own frame's side of a hard cut: the frame on the cut shows only
  the scene after it, the frame before only the scene before, as on film. Spread across the cut, every cut
  frame would double-expose; verify checks it. A crossfade is continuous and blurs freely. A cut inside one
  entry (a scene that switches shots itself) gets no such guard: it is a step (Randomness, flicker and steps).
- A gap between entries renders black (verify warns). `sheet --cuts` shows the frames around every cut.
- Overlapping entries crossfade by default, linearly in linear light. For another transition set
  `handlesTransition = true`: the scene gets the previous scene's frame as `f.under` and the overlap's
  progress as `f.tin` (0 to 1), composites them itself, and still draws every pixel of `out`. `f.tout` is
  the progress into the next scene's overlap.
- Something carried across a cut takes its pose from one function both scenes call
  (`references/motion.md`, "Cuts and carried objects").
- **A loop** wraps after its last frame: render.ts renders frames 0 to N−1 (N is D × fps rounded, so a length
  that is a whole number of frames keeps every step the same), and the frame after the last is frame 0. A
  continuous loop closes when the motion it draws has a period that divides D (a phase from `t / D`, whole
  turns, a drift that travels a whole number of its pattern's periods), so its value at D is its value at 0
  and nothing is matched by hand; a cut, a transition the treatment names, or a rest pose both ends share
  close it too. A last frame drawn to equal the first shows one picture twice, a stop at every wrap. Two things
  the engine does at the seam: the preview's `l` plays the current entry round, so a loop drawn in one entry
  can be watched going round (the player otherwise stops at the end); and the render's motion blur stops at
  `t = 0`, so frame 0's blur spans half the shutter of the frames after it (0.1 of a frame's motion instead of
  0.2 at the default). `qc.py --loop` measures the seam on the MP4.

## three.js in this engine

The rule, applied to three.js:
- Build the scene graph, cameras, materials and geometry in `init()`, models too:
  `await new GLTFLoader().loadAsync(url)` (from `three/addons/loaders/GLTFLoader.js`), with the file in the
  video's `assets/` folder (`new URL('../assets/model.glb', import.meta.url).href` from a scene). An
  environment map from `PMREMGenerator` is made there once: `fromScene` allocates a new target on every call.
- Every transform, camera setting, uniform and material value is set from `f.t` in `render()`. No
  `THREE.Clock`, no `requestAnimationFrame`, no `mixer.update(delta)`.
- `mixer.setTime(lt)` is a function of `t` only for clips that loop (the default) without fades or warps.
  A play-once clip (`LoopOnce`, `clampWhenFinished`), `fadeIn`, `crossFadeTo` or `warp` changes the
  action's state the first time the mixer passes their end, and `setTime` doesn't undo it (measured with
  `LoopOnce` and `clampWhenFinished`: the frame after the clip's end snapped back to its first pose, and so
  did every earlier time from then on; verify passed, since every frame it compared was wrong the same way).
  For those, set each action's time and weight from `t` and call `mixer.update(0)`: the code is in
  `docs/ENGINE.md`, "Writing a scene".
- Draw into `out`, or into a target of your own that you then `comp.draw` into it. three.js writes linear
  colour there and applies no tone mapping or output conversion, which run only when drawing to the canvas:
  `renderer.toneMapping` and `outputColorSpace` change nothing for a scene (measured). The engine's post
  does that job for the whole frame.
- Colours: `new THREE.Color('#406080')` converts from sRGB and comes out exact; `setRGB(r, g, b)` takes
  linear values (`LIN` triplets as they are), and sRGB numbers given to it come out washed out (#406080 as
  about #89A5BC, measured). Colour textures need `colorSpace = THREE.SRGBColorSpace`: `TextureLoader` and
  `CanvasTexture` leave it unset, which reads as linear and washes the image out the same way (measured).
  Data textures (normals, masks, coverage) stay unset. `GLTFLoader` sets its own textures' spaces.
- The renderer is shared by every scene and by the engine: leave its settings as they were. For a split
  screen or an inset, render each view into a target of its own (`makeRT(w, h)`) and place it with
  `comp.draw(…, { rect })`, in logical px at every scale: `renderer.setViewport` and `setScissor` count the
  target's physical px.
- three.js's own lines are one physical pixel wide whatever `linewidth` says, so they halve at 4K
  (measured); `LineBatch` draws lines with a width.
- Faces in one plane z-fight: a sign mounted flush on its posts flickered where the posts' front faces lay in
  its plane. Set a part that sits behind another a few centimetres back (more as the camera gets farther);
  draw order doesn't settle it.
- A flat card (a 2D character or prop drawn on a plane) stood in a 3D set cuts through whatever crosses its
  depth at a slant: a railing in front of a character went through the mug in its paws, its muzzle and an eye.
  Its depth offset trades feet clipped by the floor (it needs more) against such crossings (it needs less):
  pick it per shot, changing over time if it must, or stand the card clear of slanted pieces in front of it.
  Check the whole swing of a limb against the set. If the elbow goes through a bench, make room beside it.
  Haze behind the card belongs in the set or a layer drawn before the card. A final overlay covers both.
- When a pan makes a stationary crowd flicker, check what depends on the camera. Facing left or right by
  screen position flips each figure as it passes centre. Face it toward its mark in the world. Where neighbours
  stay in the same order, keep their transparent cards in that order through the pan, with a stable tie-break.
- Light worked out along each line of sight (a beam or cone marched as a see-through volume) stops at what is
  opaque: a beam stopped only by the ground showed through a sign standing in front of it ("it's going through
  the sign from behind it", the director said). End each march at the nearest opaque surface on its pixel,
  read from a depth texture of the scene, with a soft rim where light passes an edge. The depth test alone (the
  beam drawn at one depth) keeps or hides the whole of a pixel's light, so it serves only a beam that lies wholly
  in front of or behind what is opaque there.
- A physics engine that has to run forward is stateful (above); one that can run ahead in `init()` into a
  table keeps adaptive blur, and particles need no state at all ("Noise and emitters").
- `docs/ENGINE.md` lists what the example's three.js scene ran into: aliased edges without a multisampled
  target of your own (and the seam a colour gradient makes there, and overlapping transparent faces that
  blend differently between renders, which verify fails), an `InstancedMesh` culled by its first
  frame's bounds, light intensities in multiples of π, a straight-down camera's `up`.
- A shot meant to read as photographed (photoreal, a real place or object in real light): `references/realism.md`
  and its kit (procedural surfaces in three's PBR materials, a physical sky, haze, a shadowed sun, a lens,
  samples spread over sub-frames through `SUBFRAME`), with the renderer's settings changed only around the
  scene's own draws and restored after (`withRenderer`).

## Images and footage

- Images and models go in the video's `assets/` folder, loaded in `init()`:
  `await new THREE.TextureLoader().loadAsync(url)` with `colorSpace` set as above, or an `Image`
  (`img.src = url; await img.decode()`) drawn into a `Layer2D`.
- They pass through the same post as everything else: the bloom lifts the blacks around a bright image
  (from 0 to 11–23 next to a white frame) and the tone shoulder lands white at 243 even with `{ bloom: 0 }`
  (measured). A picture that must match its file (a logo, a screenshot, a product shot) needs its entry's
  post `{ bloom: 0, shoulder: 0 }`, which brings that white back to 255 (`references/images.md`, which
  also covers an engine older than the setting and images as material: plates, cut-outs, treatments,
  sizes for 4K).
- Footage (the director's own clips) never plays through an `HTMLVideoElement` or a `VideoTexture`: it runs
  on the wall clock and seeks asynchronously, `render()` can't wait, and the preview, stills and render
  would each show a different frame for the same `t`. It plays as frames: a few seconds decoded at boot from
  the video's `assets/`, as here, and anything longer streamed from `footage/` (below). Extract the frames
  with ffmpeg at the size they're shown (times the render's scale for a bigger master, from a source that
  has it: "4K", below) and at the footage's own rate (`-ss` before `-i` cuts on the exact frame; `f_0001.jpg` is the
  frame at `<in>`), into a folder made first, since ffmpeg doesn't create one (`mkdir -p` works in
  PowerShell too):

```
mkdir -p videos/<video>/assets/<clip>
ffmpeg -ss <in> -t <seconds> -i <footage> -vf "fps=<rate>,scale=<width>:-2" -q:v 3 videos/<video>/assets/<clip>/f_%04d.jpg
```

In `init()`, decode each frame (`await img.decode()`), wrap it in a `THREE.Texture` with
`colorSpace = THREE.SRGBColorSpace`, no mipmaps (`generateMipmaps = false`, `minFilter = THREE.LinearFilter`)
and `needsUpdate = true`, and upload it with `renderer.initTexture(tex)`, so playback never waits for an
upload. In `render()`, pick by `frameTime(t)`, so all of a frame's sub-frames show the same footage frame
(its own motion blur is in the picture already):

```ts
const k = clamp(Math.floor((frameTime(f.t) - clipStart) * RATE + 1e-6), 0, this.frames.length - 1); // f_0001.jpg is 0
this.ctx.comp.draw(renderer, this.frames[k]!, out, { rect: [x, y, w, h] });
```

Measured: 120 frames at 960×540 decoded in 0.1 s and uploaded in 0.3 s at boot, and showing one costs
nothing. Each takes width × height × 4 bytes of GPU memory (2 MB at 960×540, 8 MB at 1080p): seconds of
footage, not minutes.

**Longer footage streams** (`src/engine/footage.ts`). Minutes of it (a capture of a game the agent built, a
screen recording, a long clip) would take tens of GB decoded, about 30 GB a minute at 1080p and 60 fps, so its
frames load as the video reaches them and the oldest are let go. A shot is a folder at the project root,
`footage/<shot>/`, which the dev server serves as `/footage/<shot>/` to the preview and to render.ts's own
server alike. Of it the preview watches each shot's `manifest.json` alone: writing it reloads the page at its
moment, so a shot's frames go first and its manifest last (a project whose `vite.config.ts` predates 0.17.0
reloads by hand), and `video --resume` sees any of it change. Filming something built (small for review and at
the final's size once the render is approved, its capture page, shot manifests, the checks, or its own drawing in
a scene instead) is in `references/filming-a-build.md`.

**Frames a program draws** outside the browser (a Python or NumPy renderer, ModernGL, a path tracer, Blender,
Manim, a native GPU program, another framework's composition rendered to frames) go in as a shot through
`scripts/shot.ts`, so the preview, its links, stills, verify, the render and the QC report work on them as on
any scene. The recipe, `shots/<shot>/shot.json` beside the program, gives its command and the shot's rate,
length and size; `make` runs the program only when what the frames are made from changed (by default every
file of the recipe folder, hidden ones too, and the recipe's own fields), checks the frames (their count,
numbering, size, decoding), encodes `full/` and `proxy/` into a version folder of their own (with its record,
`made.json`, a contact sheet and any other file the program wrote, in a folder or not; a link to a file is kept
as a copy of that file, a link to a folder refused) and writes the manifest naming it
(`"dir"`, beside `"made": "scripts/shot.ts"`) last, so a failed run leaves the shot as it was and the preview
reloads on the new version. A render that opened the version before keeps reading it (the previous version stays
until the next make); a `--jobs` render, whose browsers each open the shot, stops before its join when a shot was
made again while it ran. The program owes the engine's rule in its own terms: frame k is the picture at
`(k - 1) / fps`, whatever it drew before in the run. `check` renders a sample of frames again, each alone and two
from mid-shot, and compares their decoded pixels with the shot's, which catches state carried from frame to
frame, the clock and unseeded randomness in the frames it samples; a program that has to step from the start (a
simulation) steps there in every run, to the same pixels. A shot is opaque (a transparent layer goes in as images,
above), carries its own motion blur, and hides cuts drawn inside it from verify's cut checks, which look at the
timeline's. `--scale N` makes it again at N times its size for a bigger master, its proxies encoded again at the
same size ("4K", below). Its command must be free and offline: `make` runs it whenever the shot is stale and
`check` runs it again, so a generated clip is cut from its file, never generated by the command. The protocol is
in `scripts/shot.ts --help`.

**A shot's draft and its final.** A program whose frames take seconds each (Cycles, another path tracer) gets
two tiers when its recipe says `"draft": { "size": 0.5 }`: a plain `make` renders the shot's draft at that
fraction of its size with the program's cheaper settings (it gets `{tier}`, `AUDARA_SHOT_TIER`), and
`make --final <shot>` the final (`"size": 1` for a draft that is cheaper by its settings alone). Both have every
frame at the shot's rate, so the draft shows every moment the
final will, with less detail and more noise: the preview, its links, stills and the director's notes use it. A
final render and a poster refuse while the page opens a shot's draft, or a final made for a smaller render than
this one's `--scale` (a range, `--only`, `--draft` and `--as-preview` render it as it is, named for what they
are), and stills, sheets and verify name the drafts they show. `--accept <shot,...>` renders the named shots as
they are, once the director has accepted that. A capture the project's own tools publish has the same two tiers
and the same refusal by its manifest's own `"tier"` (`references/filming-a-build.md`, "A shot"). `make --final`
refuses inputs whose draft nobody has seen yet (`--unreviewed` makes it anyway; with
nothing published yet it makes the final, there being nothing to show first), a final that was ended keeps the
frames its make saw whole and its scale for the next make of it (`status` gives the command), an input changed
while a make runs ends it within seconds, and one saved back to its bytes ends the run alone, its last seconds
drawn again. A file the program writes beside its frames named by a frame's number (`cam/000012.json`) goes with
that frame, and a frame drawn again takes only its new files; any other (`events.json`, `camera.json`) is the
whole shot's, written for all `{frames}` frames whatever range a run is asked for, since a final made in more
than one run publishes those of its last run that ended well (those it leaves: one it removed isn't published).
A program that exits with an error keeps none of that run's frames (nor does a run whose output shot.ts refuses),
so one that finds a frame wrong after writing it can fail and have it drawn again; what a run that ends well
leaves is what counts, so a file written under a passing name and renamed at the end goes in under its name.
`shot.ts frame <shot> --t <seconds> --final` (with the render's `--scale` for a bigger master) renders one frame at
full quality as a PNG, publishing nothing, to judge before a final make; its time, the program's start included,
times the shot's frames estimates the make. A recipe's
`"check": { "max": 2, "share": 0.08 }` lets `check` compare frames of a renderer whose runs differ by rounding
(GPU Cycles), each still held to the shot as published. Blender's shots: `references/blender.md`.

A project made before 0.17.0 has a `footage.ts` that reads no `"dir"`, which `shot.ts make` says before it
renders anything: copying the template's `src/engine/footage.ts` over it is the port (keep what the project
changed in it on purpose), and running init again adds `scripts/shot.ts`, replacing nothing. That plays a
shot; two things around it are in files init keeps as they are, and `make` names each one that is missing. The
preview reloads on a new version from the template's `vite.config.ts` (until then, reload it by hand). And a
`--jobs` render stops before its join, when a shot was made again while it ran, from the template's
`scripts/render.ts`: with an older one such a render joins pieces showing two versions, so make no shot while
one runs. Init `--force` updates both, keeping each old one as `<file>.orig`. A project made before 0.22.0 has a
`shot.ts` without tiers, which makes a recipe with `"draft"` as one without (the Blender kit's program stops,
naming the update), and a `render.ts` that makes a final render from a shot's draft without a word: `make`
says so, and init `--force` updates both. One made before 0.30.0 has a `render.ts` with no `--accept`, which
stops on those drafts but not on a capture's review take: init says so, and `--force` updates it.
A project made before 0.12.0 has an engine without it: init never replaces `src/engine/`, not even with
`--force`, whose report names `footage.ts` among the engine files that differ. Taking it is one port: `footage.ts`
and the `prepare` hooks of `scene.ts` and `engine.ts`, beside the `main.ts`, `render.ts` and `vite.config.ts` that
call and serve them (init `--force` updates those three, keeping each old one as `<file>.orig`: bring back what
the project had changed on purpose). Footage that fits in memory can stay on the boot path.

```
footage/<shot>/
  full/000001.jpg ...    the frames at the size they're shown (times the scale for a bigger master): what render.ts reads
  proxy/000001.jpg ...   the same frames at half the 1× shown size: what the preview reads
  manifest.json          { "frames": 720, "fps": 60 }: how many files full/ holds, and their rate
                         ("proxy": false when there is no proxy/; in a manifest scripts/shot.ts wrote,
                         "dir": "<version>": full/ and proxy/ are in footage/<shot>/<version>/; for a shot with a
                         draft, "tier": "draft" or "final", "scale", "source", the inputs' identity,
                         and "size1x", the 1× size; a capture of your own that is filmed small for review says
                         "tier", "size1x" and what its final takes too: filming-a-build.md. No "tier": not judged)
```

```
mkdir -p footage/<shot>/full footage/<shot>/proxy
ffmpeg -ss <in> -t <seconds> -i <footage> -vf "fps=<rate>,scale=1920:-2" -q:v 2 footage/<shot>/full/%06d.jpg
ffmpeg -framerate <rate> -i footage/<shot>/full/%06d.jpg -vf "scale=960:-2" -q:v 4 footage/<shot>/proxy/%06d.jpg
```

A scene opens the shot in `init()`, says what it will show in `prepare()`, and asks for the frame at `f.t`:

```ts
import { openFootage, type Footage } from '../../../src/engine/footage';

private clip!: Footage;
override async init() { this.clip = await openFootage(this.ctx, '<shot>', { rate: 0.5, offset: 120 }); }
override prepare(t0: number, t1: number) { return this.clip.prepare(t0, t1); }
override render(f: Frame, out: THREE.WebGLRenderTarget) {
  this.ctx.comp.draw(this.ctx.renderer, this.clip.frame(f.t), out, { rect: [x, y, w, h] });
}
override dispose() { this.clip.dispose(); }
```

- **Time.** `frame(t)` shows the shot's frame `floor((frameTime(t) - start) * fps * rate + offset)`, held at
  the shot's first and last frames: the same frame for every sub-frame of a video frame, as above. `start`
  is the entry's start unless given; `rate: 0.5` shows each frame twice as long; `offset` skips frames.
  `prepare(t0, t1)` loads the frames the video frames in that stretch show, so at `rate: 4` it loads every
  fourth. A freeze, a ramp or a loop picks the frames itself: `prepareFrames(i0, i1)` or `prepareSet(indices)`
  in `prepare()`, then `frameAt(i)`. Each frame is held whole, so footage at a lower rate than the video, or
  slowed, steps. One project's 24 fps clips juddered in a 60 fps video until its scene blended each frame with
  the next by the fraction between them. Here that is two Footage of the shot, `frameAt(k)` and `frameAt(k + 1)`,
  mixed in a pass. A scene that already blends keeps doing so when it moves to streamed footage.
- **Loading.** `Scene.prepare(t0, t1)` does nothing by default. The engine calls it for every entry on screen
  in a window, over the entry's part of it (`Engine.prepare`). render.ts waits for it before every frame it
  renders (stills, sheets, posters, verify, the video and each `--jobs` piece, with the next half second of
  the range loading meanwhile; a range needs no frame outside it). The preview calls it for the next two
  seconds without waiting, and shows the latest frame it has before the exact one until that arrives (a
  frame refined at rest, `refine = true`, waits for it). A scene with several clips asks for them in one call, so
  they load together (the hook takes any promise):
  `override prepare(t0: number, t1: number) { return Promise.all(this.clips.map((c) => c.prepare(t0, t1))); }`.
- **Proxies.** The preview reads `proxy/`, a quarter of the pixels to fetch, decode and upload; the render
  reads `full/`. `openFootage` picks by `ctx.export`, and takes `full/` for both when the manifest says
  `"proxy": false`.
- **Memory.** One budget over every shot on the page holds 72 decoded full frames (about 600 MB at 1080p)
  and 360 proxies. Past it, the least recently asked for are let go, but never the one a shot shows while
  it plays, nor one asked since a prepare render.ts waits for began, until it settles and for a few prepares
  after, nor one the preview loads on demand for the frame it draws: a frame about to be drawn stays
  (`BUDGET` in `footage.ts`). Full-frame 4K frames take four times as much, about 2.4 GB for the 72, in
  each browser render.ts starts; on a machine short of memory, lower `BUDGET.full` (36 holds about 1.2 GB).
  That also lowers what one call loads, so check that no scene asks for more at once (a stateful scene's
  preroll at 60 fps asks for 61).
  Every scene of the timeline stays loaded, so a shot that has played lets its last frame go too, with its
  texture's GPU copy, and loads it again when it's shown again (in the preview, black until the first frame
  is in): a devlog's 140 shots stay within the budget. Those kept can
  take it far past when many full-size clips are on screen at once (eleven 1080p clips held about 350 while
  the render loaded ahead), so a clip shown small is cut at the size it's shown. One call loads at most a
  budget's worth, 72 full frames. A Footage has one texture: two moments of one shot on screen at once take
  two. `dispose()` it in the scene's `dispose()`, or a hot-swapped scene's frames stay loaded.
- **Strict in the render.** When render.ts renders, a frame that wasn't prepared throws, and the scene's
  error names it; a frame that doesn't load stops the video with its URL and leaves no file. A stale frame
  never reaches the video, and verify fails on either.
- **Stateful scenes.** The engine prepares the frames on screen, but a stateful scene's preroll replays up to
  `prerollMax` seconds before them. One that shows footage skips it while `f.preroll` is true; one whose state
  is made from the footage (a feedback trail) prepares that stretch too, with a `prerollMax` of about a
  second that keeps it within one call's 72 frames (a second at 60 fps is 61; the default 6 s would be 361,
  and the frames on screen wouldn't load):
  `override prepare(t0: number, t1: number) { return this.clip.prepare(Math.max(this.ctx.start, t0 - this.prerollMax), t1); }`.

Measured on an RTX 4090, with a 12-second 60 fps test shot that has its frame number burned in: the preview
played two entries of it crossfading at 58-60 fps from proxies; stills in any order, a sheet, the render and a
`--jobs 2` render each showed the expected frame; adaptive sampling stopped at its minimum, 12 sub-frames, on
every frame; a frame taken out of `full/` stopped the render with its URL.

## 4K

`--scale N` draws every frame again at N times the video's size (a whole number from 1 to 4), rather than
enlarging a smaller frame. 4K is `--scale 2` for a 1080p video (3840×2160, 2160×3840 for 1080×1920; a square
1080×1080 becomes 2160×2160, which the render's offer says) and `--scale 3` for 720p; with `--size`, the
scale applies to that format. A video renders at its own size unless the director asks for more. The
director approves at 1×, so the bigger frame must be the same picture, only sharper, and the work stays at
1× (the preview, verify, drafts and the critic's rounds): at `--scale 2` each frame has four times the
pixels to draw, read back and encode, and the preview would drop frames. Estimate the render's time from a
few seconds rendered at its scale with their own name (`video --from 0 --to 3 --scale 2 --out
<folder>/timing-2x.mp4`: on a short video that range is the whole video and would take the master's name),
not from the 1× draft. Scenes lay out in logical px (`W` and `H` never change), and the engine scales its targets,
`Layer2D`, `LineBatch` and the post. What it can't scale for a scene:
- In GLSL, `gl_FragCoord`, `fwidth` and `dFdx` are physical px. `FRAG_PX` is the fragment's position in
  logical px, with its origin at the bottom left like `gl_FragCoord`, while Canvas2D and `comp.draw`'s
  `rect` count from the top left. `PX_SCALE` converts.
- A line whose width comes from `fwidth` gets thinner and fainter at 4K; `pxLine` and `rampLine` keep the
  1× ink.
- Canvases and textures a scene makes itself (an atlas, text on a 3D plane) are made `SCALE`× larger, with
  `ctx.scale(SCALE, SCALE)`, or they look soft. `getImageData` works in physical px.
- three.js's own lines (above). `makeRT(w, h)` takes logical px; `{ pxScale: 1 }` is for a target sized by
  its data.

**Files keep the pixels they have.** `--scale` makes nothing new from a file: an image or a footage frame
is drawn from its own pixels, enlarged wherever it has fewer than its largest size on screen (a push-in
counts) times the scale. Code-drawn type beside it comes out sharp, so a soft file shows. Before a render
at a higher scale, ahead of its verify and review (`references/critique.md`, Delivery), go through the
files the video shows and give each the most real pixels its source has, keeping its framing and frame
numbers:
- **Footage cut from a bigger original** (a 4K camera file, a screen recording made at a higher resolution):
  cut `full/` again from the original at that size, the same frames by the same `-ss` and rate. `proxy/`
  stays, so the preview is as fast (a shot without one, `"proxy": false`, gets one first and loses the
  flag), and a 1× render draws the bigger frames as cleanly, so one cut serves both. A clip decoded at boot
  takes the scale squared times the memory: past a second or two, stream it from `footage/` (streamed frames
  are JPEG, so a clip with alpha stays at boot, cropped).
- **Frames made by code** (a capture of something built, small until now for the review:
  `references/filming-a-build.md`, "The final's takes"; a Blender or Manim render): the stretches the timeline
  shows, rendered again at that size (a shot with a draft: `shot.ts make --final --scale <N> <shot>`, N the
  render's; its draft stays at its fraction of the 1× size).
- **Images:** a found one at its source's largest size. A generated one stays: the API takes no seed, so
  making it again makes another picture, and that costs. The reply names one that plays enlarged and
  offers it made again at its new size, with the cost (`references/images.md`, "Size and 4K").
- **A source with no more pixels** (the director's 1080p footage, a capture a build kept because it couldn't
  be run again, a small photo): it stays, enlarged.

When re-making takes long or takes room (minutes of a build filmed again: hours, and three to
four times the disk), say so before starting, with the other choice: those shots enlarged.

**Check.** Stills at the render's scale beside the same at 1×, each with its own `--out` (the names don't
carry the scale), at a moment of each scene that shows a file, a canvas of its own or hairlines:
downscaled, the bigger frame should match the 1× one, and at full size, a file still soft is one the list
missed. The render's first line gives its size (`3840x2160 (2x the video's 1920x1080)`). The reply says
what plays enlarged, and why. The rest is in `docs/ENGINE.md`, "Output scale (4K)".

## Performance and the cheaper preview path

The preview plays in real time while a frame costs under about 16 ms (33 ms still plays, at 30 frames a
second). Measured at 1080p: the engine's own post costs about 1.6 ms a frame (4 ms at 4K, 2.5 times as
much), and the example's scenes 0.3–2.6 ms each. Where a scene's time goes:
- **Canvas2D uploads cost by area.** A full-frame `Layer2D` redrawn every frame costs about 9 ms (40 ms at
  4K); a layer the size of its text (1728×255) costs 1.5 ms (7–8 ms at 4K). Draw what never changes once in
  `init()`, redraw a layer only when what it shows changes, and give changing text a layer only as big as
  the text, placed with `rect`.
- **Precompute in `init()`:** text layouts, geometry, tables, simulations.
- **A shader compiles at its first draw,** a second or two for a heavy raymarch, and the page stalls
  meanwhile. The player draws every entry once while it loads (`Engine.warm`, a few seconds with the
  progress on its info line), so a first play doesn't freeze where a heavy scene enters: two showreels
  froze 1.0 and 2.35 s there before it, and played at 60 fps after. Warming leaves no state behind: each
  scene's first frame in the player counts as a seek, so a stateful scene re-simulates from its entry's
  start. A program a scene creates later, on a branch the start, middle and end of its entry don't reach,
  still compiles when it first runs.
- **The render multiplies a scene's cost** by its sub-frames, on top of what every frame pays: the
  readback (about 15 ms at 1080p), the transfer to ffmpeg and the encode, about 60 ms a frame at 1080p in
  all (measured: the 17-second example's 1,020 frames took 60 s as a full-size draft, `--draft --scale 1`, one
  sub-frame each, and about 115 s as the render, most frames at 12; a plain `--draft` sends 720p frames, about
  half the time where the scenes are light). A scene that keeps the sampler at 324 renders 27 times as often
  as a still one: tell the director how long a render will take before starting a long one. A long video
  renders for hours: a 13.5-minute one at 60 fps would take an estimated 7 hours as one render, about 6 times its
  full-size draft, with the GPU at 27 % and the CPU at 33 % (one browser's thread sets the pace); `video --jobs N`
  renders it in pieces on N browsers at once (4 rendered twice the frames an hour there).
- **Measure** with `bun scripts/render.ts perf --video <video> --from <a> --to <b> --only <entry id>`: the
  preview's cost split into the engine's share and the scenes', and what the render pays for a frame of one
  sub-frame, with the readback. It leaves out the transfer and the encode: a few seconds of
  `video --draft --scale 1` time those.

A scene too heavy for real time gets a cheaper preview path, not a simpler idea. `ctx.export` is false in
the live preview and true for everything render.ts draws:
- What may change: internal resolution (render into `makeRT(W / 2, H / 2)` and draw that into `out`), step
  and tap counts, shadow and occlusion quality. What may not: shapes, timing, colours, framing. The render
  shows what the director approved, only cleaner.
- Lower the resolution before the step count: with too few raymarch steps a silhouette moves where grazing
  rays no longer reach it.
- Keep pixel-scale detail (hairlines, grain, hatching) at full resolution: upscaled from half, hairlines
  soften and anything sized in pixels doubles. Compute the heavy part small and draw the fine lines on top
  at full size (`references/glsl-cookbook.md`, "6. A half-resolution G-buffer"; "8. Cheaper paths" has more
  cuts that keep the content).
- Check it: `stills --t <t> --as-preview` (it writes to `stills-preview/`) beside `stills --t <t>`, the
  render's own frame with `poster --t <t>`, both paths' cost with `perf`, and the preview path's
  determinism with `verify --as-preview` (its report is `verify-preview.json`, so `verify.json` stays the
  full-quality one that `qc.py --cuts` reads).
- A cheap buffer that sparkles from one sub-frame to the next keeps the sampler climbing: cap it with the
  entry's `maxSamples` (at 4K, 108 can't be told from 324). A shader that supersamples with 4 taps takes one
  tap per sub-frame in the render through `SS_TAP` (`docs/ENGINE.md`, "Motion blur and sampling").

## Changing the engine

The project owns its copy of the engine (`src/`): change it when the video needs it (a post option, a new
pass, a fix), as freely as a scene. Keep `docs/ENGINE.md` in step, since it is what scene authors read; run
verify on every video in the project rather than `--only`, since every scene of every video runs on the
engine; and while scene authors work in parallel, engine changes go through the lead. The engine is held to
the rule too, and verify's determinism and cut checks are its regression test.
