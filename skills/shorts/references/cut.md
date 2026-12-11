# The cut

Choosing the passage, its length, its frame, its sound, and the record that lets a language or a destination be
added later without choosing again. The platforms' numbers were read 2026-12-11 (social-package's
references/platforms.md has each source).

Contents: The passage · Its length · An audara video at another size · A plain MP4, shot by shot · Sound ·
short.json · When it is another video

## The passage

One moment a stranger can watch without the rest. What clip pickers look for (YouTube's own tool asks for
segments that "can be watched independently"), and what holds in practice:

- **A hook in the first one to three seconds**: the question, the surprising number, the moment something
  starts to go wrong. Not a greeting, a logo, or "in this video". A strong line from later can't be moved to
  the front: that changes what the video says. Start where the moment starts.
- **One idea, carried to its payoff**: the answer, the result, the turn. An end mid-thought sends viewers away
  unsatisfied; an end on the payoff makes them want the rest (and the link to it).
- **Its words on sentence boundaries.** `shorts.ts snap` moves each edge to the nearest sentence start or end,
  a little air before the first word and after the last, never into another word, on a frame. It prints the
  passage's text: read it as a stranger would.
- **Their choice wins.** "The part about X", "from 1:20 to 2:05": take it, snap it, and say what changed at the
  edges. Asked for "a short" with no passage: two or three candidates, each with its first and last line, its
  length and why it works, then go on with the best unless they choose.

## Its length

20 to 60 seconds by default. Over 60 s: a YouTube Short with any copyright claim is blocked in every country,
which matters for licensed or library music; TikTok pays Creator Rewards only for videos over a minute, and
Instagram shows reels over 3 minutes only to followers. Studies of what performs conflict and change; ask what
they want (reach, or Creator Rewards on TikTok) before going past a minute, never past 3:00 for Shorts or
Reels. X's free accounts post up to 2:20.

## An audara video at another size

The engine already recomposes: `bun scripts/render.ts video --size 1080x1920 --from A --to B --out
out/<video>/shorts/<name>/picture.mp4` renders the passage with its scenes laid out for that frame, its sound
spliced from the video's soundtrack (code-video's engine guide, "Another format"). Before encoding the whole
passage:

- `render.ts sheet --size 1080x1920 --from A --to B` and look: a title that overflows, a chart squeezed to
  nothing, a subject that drifted off frame, words under where the captions go.
- A scene that needs a layout fix for portrait gets it in the scene, reading W and H, so the landscape picture
  doesn't move: `render.ts stills --t <a few times>` at the video's own size before and after the change, and
  their files compared byte for byte (`sha256sum` or `certutil -hashfile`). Different bytes mean the fix
  touched the original: undo it and find another.
- The captions take the bottom third (references/captions.md): a scene's own words sit above it, or the
  captions move up for that stretch.
- A project whose `render.ts` has no `--size` (one made before code-video had it): its final MP4 can go through
  the MP4 path below, or code-video updates the engine first. Ask which they prefer: an update changes their
  project's engine files.

## A plain MP4, shot by shot

Footage, a screen recording, a video made elsewhere. One static window per shot, chosen by looking:

1. `shorts.ts shots <media> --from A --to B --out <dir>` finds the cuts and makes a contact sheet: each shot's
   first, middle and last frame with a centred 9:16 window drawn.
2. For each shot, where the window goes: on the speaker's face (eyes about a third from the top), on what the
   words talk about, on the hands at work. A shot whose subject moves across the frame: a second window
   position at the moment it moves, or the whole frame. Text, a chart or two people that span the frame: the
   whole frame on a blurred fill of itself (`"fit": true`), never a crop that cuts the words.
3. The plan, in the cut's own clock (0 at A): `{"shots": [{"at": 0, "x": 0.5}, {"at": 4.2, "x": 0.31},
   {"at": 9.0, "fit": true}]}`, x the window's centre as a fraction of the source's width.
4. `shorts.ts cut <media> --from A --to B --plan <plan> --out picture.mp4`, then `sheet` it and look again.

Say which shots were cropped where and which were fit, and why. No tracking model joins this: the tools that
track a subject are unmaintained or heavy, and a choice per shot made by looking is what editors do anyway.

## Sound

- **The original voice:** the picture's own track (render.ts spliced it from the soundtrack; `cut` keeps the
  MP4's). It is already on the passage's clock: don't cut the mix again. `shorts.ts audio --media picture.mp4`
  sets its loudness, and `burn --audio` takes the result.
- **A dub:** `shorts.ts audio --video <video> --lang <code> --from A --to B` cuts the language's full track
  (`languages/<code>/mix.wav`) on the same range, and `burn --audio` puts it in place of the picture's. A dub's
  sentence that crosses an edge is reported: move the edge, since the dub's sentences don't fall where the
  original's do.
- **Edges:** a fade only where an edge cuts sound (music under the first or last word): about 0.1 s in, 0.3 to
  0.5 s out. None where the passage starts or ends in silence.
- **Loudness:** measured on the cut. A loud stretch of a -14 LUFS mix can measure -11; a static gain toward
  -14 LUFS, never past a true peak of -1 dBTP after encoding, no compression or limiting. No platform publishes
  another target, and none raises a quiet one (YouTube only turns audio down). A silent cut stays silent.

## short.json

The record, so a language, a destination or a fix later uses the same passage:

```json
{ "schemaVersion": 1,
  "source": { "video": "<video>" },
  "language": "en",
  "range": { "from": 63.2, "to": 110.4, "frames": [1896, 3312], "fps": "30/1" },
  "size": "1080x1920",
  "frame": "recompose",
  "reason": "one sentence: why this passage stands alone",
  "versions": [ { "id": "en", "captions": "en", "audio": "original" },
                { "id": "es-dub", "captions": "es", "audio": "es" } ] }
```

An MP4 outside a project: `"source": { "file": "talk.mp4", "sha256": "..." }`, its path relative to the
`<stem>-delivery/` folder's parent, and `"frame": "plan.json"` beside the record. A range snapped by `snap` is
on frame boundaries (the first frame and the end frame, exclusive); a source with a variable frame rate is cut
by its timestamps, and `snap` says so. Captions timed from a caption file's cues (`shorts.ts words`) know only
where each cue starts and ends: an edge inside a cue is an estimate, and `snap` says that too.

## When it is another video

A short that reorders the story, adds a new title or scenes, or joins moments from different places is a new
video with its own timeline and timing data: code-video makes it (with the long video's scenes and assets
reused), and this skill captions and checks it like any other.
