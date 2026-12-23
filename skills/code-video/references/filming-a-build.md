# Filming a build

Some videos show something built: a devlog about making it, an explainer that shows what a prototype draws, a
showcase flown through it. Such a project often keeps `docs/DEVELOPMENT_LOG.md` (the devlog skill): the build's
decisions, struggles, concepts and measured numbers, and a "Run it again" table of the moments a video may show.
Each is either a recipe (the command that brings it back at any size, with its inputs and commit), filmed small
while the director reviews the cut and at the final render's size once they approve that render ("Small for
review, full size for the final"), or a capture the build kept with its provenance (its path, size, time range
and why), used as it is. This file is how. A project with no log (a video about something built before) starts
from what it has: its history, tags, any replays or recordings.

## The log in the script

- **Research, not the outline.** Keep the turns that carry the promise, with their setups and payoffs; most
  entries stay out. For a video about the subject rather than the making (an explainer, a showcase), the log
  finds the mechanisms and views worth showing without imposing the build's chronology.
- **Story order:** a stage appears first in the chapter that builds it, unless the story is told out of order
  on purpose (the treatment's Stage column); the hook may glimpse the payoff briefly and borrow later shots.
- **The picture shows the line** where a line asks the viewer to see something happen: the moment run again
  and filmed for it. Reactions, metaphors and counterpoint stay open.
- **Explanations a first-time viewer can follow:** one subject, a concept defined before it's used, one idea
  per line, drawn as it is said (critique.md's critic restates each one).
- **Their lines verbatim,** their persona as they set it; a joke for their voice is offered with options.
- **Provenance:** a claim, a number or a re-staged bug cites its log entry, its commit and its settings. A
  number is the one measured when it happened (a rebuilt bug in a changed world may measure otherwise).
- nutlight-style only when named: its look is for the scenes around the footage, and the thing keeps its own.

## Two ways onto the screen

- **The build's own drawing in a scene,** when it runs in the browser and a frame follows from `t` (a shader
  explorer flown along a camera path) or from a fixed tick a stateful scene can step (a light simulation):
  import its module into a scene, drive it by time, and it draws at the render's size with everything else,
  a 4K master included, with nothing captured. The rules of contract.md hold for it (seeded randomness,
  `PX_SCALE` for anything drawn in pixels).
- **Frames captured from it** into a shot folder, streamed by the engine (contract.md, "Images and footage"):
  for a build that is heavy per frame, carries minutes of state, runs outside the browser, or comes from an
  old commit. A clip of a second or two goes there too: a shot's manifest is where the render reads that a take
  is for review, which frames decoded at boot from `assets/` have no place to say.

## The capture page

A capture page (`capture.html` beside the build, or a command for one outside the browser) loads a shot spec,
launches the moment as the log's command does (its stage, inputs and size), replays to the shot's first tick,
then steps and draws one frame at a time, writing numbered JPEGs. Run it headless in Chrome with the GPU
(render.ts does the same for the video), on its own server with hot reload off, so another agent's edit can't
reload it mid-shot. The frame's size, its sub-frames and any supersampling (drawing larger than the frame it
saves) are options of the command, given on each run: the review take and the final come from the same command
with other numbers, so its code neither fixes a size nor checks for one. (One project's tools had 3840×2160
written into them after a single shot was asked for in 4K, and every later take was filmed at it. Where you find
that, making it an option comes before the next take.)

A moment kept at an old commit is filmed from a worktree at the commit or tag the log names, with its logged
launch and its own capture driver or a newer one adapted to it (a smoother camera path, a finer sampling); a
newer one is checked against the old look, timing and framing, and the manifest names the driver's revision.

A free camera for capture only (orbit, follow, low and close, crane, a path through the scene) reads the state
and moves nothing in it, so the same run films from any angle.

**As a recipe.** A capture command that can draw any range of frames, each the same whichever run draws it (a
replay stepped to the range's first tick in every run), can be a shot's recipe for `scripts/shot.ts`
(contract.md, "Images and footage"): `make` films it again when the build or its inputs change, `check` holds it
to the same pixels from a fresh start, the preview reloads on it, and `make --final` films it for the final
render. The script then keeps the shot's folder and writes its manifest, so the next section is for a capture
that publishes its own, and here:

- `"draft"` is the review take: `{ "size": 0.6667 }` films a 1920×1080 shot at 1280×720, `{ "size": 1 }` keeps
  the size of one shown small and lets the command take fewer sub-frames.
- The command picks its sub-frames by `{tier}`, or has both counts among its arguments, and writes the count it
  used in a file beside its frames (`take.json`), which stays with that version.
- `"manifest"` is copied as it is to the draft and the final, and changes no frame: it holds what is true of both
  (the title, the settings, the replay and its commit under a name of yours, `"run"` say). `source`, `size`,
  `tier`, `scale` and `size1x` are the script's.
- Each make is a version folder, which the manifest's `"dir"` names, with the frames, the contact sheet and the
  capture's other files, `events.json` included: a scene reads them from the version its Footage plays
  (`${clip.base}/camera.json`).

## A shot

A capture that publishes its own frames keeps them so:

```
footage/<shot>/
  manifest.json      what it is and how to make it again
  full/000001.jpg …  the frames: a review take's, then the final's
  proxy/000001.jpg … the same at half the 1× size, for the preview
  contact.jpg        a sheet of its frames, to look at before using it
  events.json        optional: sounds and events per frame (a jump, a hit), for the mix
```

The manifest holds what a later session needs to re-shoot it, what a scene needs to play it, and whether it is
for review:

```json
{ "id": "lvl1-run", "title": "Level 1 at full quality, one fast run, the game camera",
  "frames": 2091, "fps": 60, "size": [1280, 720], "samples": 1, "shutter": 0.5, "proxy": [960, 540],
  "tier": "draft", "size1x": [1920, 1080],
  "final": { "size": [3840, 2160], "samples": 16 },
  "source": { "run": "?stage=final&replay=replays/lvl1-run.json", "commit": "stage/final", "from": 830, "to": 2920 },
  "settings": { "quality": "high", "camera": "game" } }
```

- `size`, `samples` (sub-frames averaged into each frame) and `supersample` (how many times wider each was drawn
  than it was saved, when more than 1) are what these frames are.
- `tier` is `"draft"` for a review take and `"final"` for the final's. The final render and the poster stop on a
  draft whatever its size (a one-sample take of a small shot has its final's pixels, and only this says so), and
  on a final that is under what they need.
- `size1x` is the size the shot fills on screen at 1× at its largest (a push-in counts): the final needs that
  times the render's `--scale`. `final` says what else it takes, and its size as the final's.
- No `tier` means the take isn't judged: footage that is what it is, below.

## Small for review, full size for the final

The director reviews in the preview, which plays proxies at half the 1× size, so a take filmed bigger shows them
nothing more and makes each round of notes wait for it: three clips took 13 to 35 minutes each at 4K, and 3 to 6
as small drafts with fewer sub-frames.

**A review take** is about 720 px on its short side, never more than the shot fills on screen at 1×, with only
the sub-frames needed to judge it: one, or a few where the blur is the question. That is the size the program
draws at, supersampling included: a 4K frame shrunk to 720p costs what the 4K one does.

- A final size the director names, or a 4K master known from the start, belongs to the final render: it goes in
  the treatment's Deliver line and the manifest's `final`, and changes no review take.
- A shot they ask to see bigger is filmed bigger, that shot alone, not the ones after it.
- What shows only at the final's size is checked there on a little of the shot: fine detail on a still, flicker
  (leaves, water, distant geometry) on a few moving seconds, written to `.audara-cache/`, not the shot's folder.
- What can't be made again the same isn't filmed twice: a live recording, a capture the build kept, a generated
  clip goes in at the best size it has, with no `tier`. A take that already exists bigger stays as it is, and
  isn't filmed again small.
- JPEG at high quality is about 0.3-0.5 MB a 1080p frame and three to four times that at 4K: film only the
  stretches the cut uses, and let a retired take go to a folder outside the video's paths rather than deleting it
  while it may still be compared.

**The final's takes,** once the director approves the final render, before its verify and review (critique.md,
Delivery). The offer of that render includes them: what filming them comes to in time and room, from a few
seconds timed at that size.

1. `render.ts verify` names the review takes the cut shows; the final render would stop on each and say what it
   needs.
2. Film each again, even where the size stays the same: the same run, camera, frame numbers and rate, at
   `size1x` times the render's `--scale` and with the final's sub-frames. A recipe's shot: `bun scripts/shot.ts
   make --final <shot>` (with that `--scale`), which leaves the draft's version folder beside the final's until
   the shot's next make. Any other: the project's capture command, into `full-final/` beside `full/`.
3. Compare each frame, downscaled, with the approved one. `<approved>` and `<final>` are the two folders of
   frames: `footage/<shot>/full` and `footage/<shot>/full-final`, or a recipe's `footage/<shot>/<version>/full` of
   the draft and of the final (each version's `made.json` says its tier). `<w>:<h>` is the review take's size:

   ```
   ffmpeg -framerate <fps> -i <approved>/%06d.jpg -framerate <fps> -i <final>/%06d.jpg -lavfi "[1:v]scale=<w>:<h>:flags=area[f];[0:v][f]ssim=stats_file=.audara-cache/<shot>-ssim.txt" -f null -
   ```

   It writes a line per frame, 1 being identical. The scores say where to look, not whether it passes (motion
   blur lowers a fast moment's): put the lowest frames, and any far under their neighbours, side by side with the
   approved ones. A shot that comes out visibly different is put right (below), or shown to the director, both
   versions, before the render.
4. A recipe's final is in place already. Any other: move the approved frames to `.audara-cache/`, rename the new
   folder to `full/`, make `proxy/` again from it, and write the manifest last: its new `size` and `samples`,
   `"tier": "final"`. A shot changed after that goes back to a review take, its manifest saying `"draft"` before
   its frames are replaced. Neither while a render runs.

A take the director would rather have enlarged than filmed again renders with `--accept <shot>`, and the reply
names it. In a project whose `scripts/render.ts` has no `--accept`, nothing stops a final render on a capture's
review take: init `--force` updates it (it keeps the old file as `.orig`), or read the manifests before the
render.

**The same picture, finer.** When a frame drawn at the new size, downscaled, doesn't match the approved one,
because the build decides things by the pixel (a star's or a glare's size, where detail fades in, where a finer
map takes over), and correcting that code isn't practical, weave each frame: N×N renders at the approved size,
offset by fractions of a pixel and interleaved into a frame N times larger, each one a frame the approved
capture could have drawn. Keep what spans the frame the same across the N² (the time, the exposure, a glare from
their mean), seed noise by frame and sub-frame rather than by a count of draws, reset what is redrawn a piece
per draw as each render begins, and let texture reads use the woven pixel so they keep their detail. It draws N²
times per frame (four for 4K from 1080p, nine from 720p): film a short moving stretch first, time it to estimate
the rest, and look for rows or columns that alternate, flicker and soft textures.

**A capture from the build** (`devlog/captures/`, named in the log with its size) is a moment kept that way
because it wouldn't come back, or keeping it runnable cost more. A clip is cut into a shot like any footage
(contract.md), a still goes in as an image (images.md), each at its own size; at a bigger master it plays
enlarged where it's smaller, and the reply names it among what plays enlarged.

## Into the video

Scenes play shots through the engine's streamed footage: a scene opens a shot with
`openFootage(this.ctx, '<shot>')` in `init()`, says what it will show in `prepare()`, and draws `frame(f.t)`.
The engine reads the manifest's `frames`, `fps`, `size` and `proxy` (`"proxy": false` makes the preview read
`full/`); the rest is for re-shooting. The video's own
motion blur doesn't apply to footage, which carries its own (the capture's samples and shutter). A capture's
`events.json` gives the thing's own sounds at the right frames; soundtrack's mix places them from the video's
timeline, so they move when the edit does. Labels pinned to things in the world (a callout on a character)
read the shot's per-frame data when the capture writes it (the camera's matrices and the positions that
matter), rather than being placed by eye.

## Kinds of thing

- **A game:** the game's own camera for gameplay; the free camera for the shots that show it is 3D, or a level
  from above. A skilful run can come from a search over the headless simulation.
- **A physics simulation:** one event from several angles and speeds from the same run (real time, then slow
  motion), with the quantities the narration names recorded per frame.
- **A fractal or a mathematical explorer:** the camera path is the shot; its shader often runs in a scene
  directly.
- **A tool or an interface:** scripted input; screens captured this way are the product's real screens
  (images.md).

## Checks before a shot goes in

- The replay's hashes match, and one shot rendered twice is byte-identical.
- A framing test: a known object fills the frame where the camera says it should (one capture drew every shot
  at the wrong field of view until a wall of cubes didn't fill its frame).
- Its first frames show what its title names: decorations loaded, the effect switched on, nothing still
  streaming in.
- A frame reached from a fresh start matches the same frame in continuous play, after a cut or a streaming
  change too: what the build carries from frame to frame (streamed maps, light adaptation, caches) has settled
  or been set straight. Two cold renders can agree and both be wrong.
- Its frames looked at one by one around the moment it is used, and in motion (a clip), with a still and a few
  moving seconds at the final's size where it has fine detail or distant geometry: flicker shows only in motion,
  and reached the director twice from captures judged on stills.
- The look the line is about: a chapter set before a stage shows the thing as it was then, from its commit.
