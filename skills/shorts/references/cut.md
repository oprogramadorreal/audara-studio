# The cut

Choosing the passage, its length, its frame, its sound, and the record that lets a language or a destination be
added later without choosing again. The platforms' numbers were read 2026-12-11 (social-package's
references/platforms.md has each source).

Contents: The passage · Its length · An audara video at another size · A plain MP4, shot by shot · Sound ·
short.json · When it is another video

## The passage

One moment a stranger can watch without the rest. What clip pickers look for (YouTube's own tool asks for
segments that "can be watched independently"), and what holds in practice:

- **It opens on its promise.** A feed plays it with no click to answer, so its first seconds make the promise
  themselves (code-video's treatment-template, "What a video is for"): a passage that starts on its question
  or its moment, not on a greeting, a logo or "in this video". A strong line from later can't be moved to the
  front: that changes what the video says. Start where the moment starts.
- **One idea, carried to its payoff**: the answer, the result, the turn. An end mid-thought sends viewers away
  unsatisfied; an end on the payoff makes them want the rest (and the link to it).
- **Its words on sentence boundaries.** `shorts.ts snap` widens the passage to whole sentences: an edge that
  cuts a sentence moves out to that sentence's start (or end), never to the nearer boundary inside, with a
  little air before the first word and after the last, never into another word, on a frame. It also prints
  the inward choice, for a tighter cut: the sentences wholly inside the stretch, none an edge cuts, when its
  cut's sound holds them whole and nothing else (none is offered otherwise: one once took in the sentence an
  edge cut). Take one, or say why neither. It prints the passage's text: read it as a stranger would. It takes the
  words where they are heard, by soundtrack's `scripts/heard.ts`, the rule its subtitles share (its
  references/languages.md, "Subtitles"): each file video.json plays on its own, the video's mix where its
  record holds and it played their file (each voice block and the music that did, only while it plays them),
  the recording the words were timed on known by its sha256 (`audioSha256`, else the take the mix's record
  kept at the path they name while it holds, else the file there; with none, `snap` refuses; words naming no
  recording and giving no sha256 are at their own times, unless the mix made from them places them), every played
  file told by its sha256 alone, the mix too, and one that isn't there, or can't be read, refused where the
  part played could hold a word or join one within half a sample, else left aside; through the segments onto the video's
  clock, which ends at the final render, else in the frames its render will have (its length times video.json's
  fps, 60 when it gives none, rounded), as subtitles.ts and the YouTube check end it (else their own times, with
  a note). `snap --video` needs soundtrack beside shorts, and says so without it.
- **Their choice wins.** "The part about X", "from 1:20 to 2:05": take it, snap it, and say what changed at the
  edges. Asked for "a short" with no passage: two or three candidates, each with its first and last line, its
  length and why it works, then go on with the best unless they choose.

## Its length

As long as its one idea takes; the places it goes set the limits, so say the ones that apply:

- **YouTube Shorts:** up to 3:00, but over 1:00 a Short with a Content ID claim is blocked in every country,
  so one with licensed or library music that could be claimed stays at 1:00 or under.
- **TikTok:** Creator Rewards pay only for videos over a minute; ask whether they want them.
- **Instagram:** reels over 3:00 are shown only to followers.
- **X:** free accounts post up to 2:20.

Studies of what length performs best conflict and change; none of them is a rule here.

## An audara video at another size

The engine already recomposes: `bun scripts/render.ts video --video <video> --size 1080x1920 --from A --to B
--out out/<video>/shorts/<name>/picture.mp4` renders the passage with its scenes laid out for that frame, its sound
spliced from the video's soundtrack (code-video's engine guide, "Another format"). Before encoding the whole
passage:

- `render.ts sheet --video <video> --size 1080x1920 --from A --to B` and look: a title that overflows, a chart squeezed to
  nothing, a subject that drifted off frame, words under where the captions go.
- A scene that needs a layout fix for portrait gets it in the scene, reading W and H, so the landscape picture
  doesn't move: `render.ts stills --video <video> --t <a few times>` at the video's own size before and after the change, and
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
   first, middle and last frame with a centred 9:16 window drawn, as the frame shows (non-square pixels made
   square).
2. For each shot, where the window goes: on the speaker's face (eyes about a third from the top), on what the
   words talk about, on the hands at work. A shot whose subject moves across the frame: a second window
   position at the moment it moves, or the whole frame. Text, a chart or two people that span the frame: the
   whole frame on a blurred fill of itself (`"fit": true`), never a crop that cuts the words.
3. The plan, in the cut's own clock (0 at the frame nearest A, as `shots` counts it): `{"shots": [{"at": 0,
   "x": 0.5}, {"at": 4.2, "x": 0.31}, {"at": 9.0, "fit": true}]}`, x the window's centre as a fraction of the
   source's width.
4. `shorts.ts cut <media> --from A --to B --plan <plan> --out picture.mp4`, then `sheet` it and look again.
   It cuts from the frame nearest A up to the one nearest B, its sound from that first frame's time, in
   square pixels (x is a fraction of the width as shown). A source whose frame rate varies (a phone's
   recording, a screen capture, a steady one with a dropped frame: judged from the frames a player shows,
   those an edit list hides left out) comes out at a constant rate, its own, and `cut` says which, where the
   frames left it, and the first frame's time. Each frame of the constant copy is the source's frame on screen
   at that frame's time, in the source's true time (a regular picture's frames on their grid, its phase
   included: 67 ms on a millisecond clock is 66.667; any other picture's as stamped), so the first is the frame nearest A even in a burst (a 120 fps opening made 24
   lost its first frame), no frame from the one at B on is shown (it once took B's place in the last slot,
   a flash of the next shot), the first frame is the one asked for even where the file stores frames out of
   order (decoded from the keyframe before it, and checked: a cut inside an open GOP opened a frame late), how
   frames are picked never changes how many there are, a span's frames are counted in its clock's ticks (two
   spans of six ticks at 40 Hz made 5 and 4 frames), and the sound stops at the source's frame edge nearest B, silence after it to the copy's last
   frame's end (a click past B was heard). `burn --fps` takes frames the same way. A picture runs to the end of its last frame, even past the
   length its stream records, and a last frame held past its rate's frame is repeated through its end (60
   frames at 30 fps, the last to 3 s, cut as 90); it lasts to where its stream ends when that is later (with
   B-frames the held sample needn't be the last frame shown), and a short last sample in a steady picture is a
   whole frame (60 frames on a 30 fps grid, the last lasting 1/120 s, cut as 60); a regular picture ends N
   frames after its first, exactly, unless its packets show a hold (26 frames at 50 fps on a 1/60 s clock, their
   times rounded up, were cut as 27), by the rule social-package's cover keeps. A file whose packets give the time
   they are decoded but not the time they show (an AVI or MPEG-PS with B-frames) is read from its decoded frames
   (read from its packets, each cut opened a frame early). A file whose stream says
   half a frame or more longer than its packets reach (a frame the median gap between its frames, in ticks of
   its clock: a download cut short; one frame left, when its container states more, and its packet's duration
   leaves half a frame or more of what it says) is refused before anything is written, at any `--fps`, and `check` fails
   it, by the rule social-package's check keeps. `cut` and `burn` count the frames they wrote and write
   nothing (exit 1) on any other count, and a packet in the range that doesn't decode fails the run (exit 1)
   rather than being filled by the frame before it. A regular picture on a coarse clock is cut at its own
   rate, not its clock's (30 fps on a 1/40 s clock was cut at 40, every third frame twice). Long names reach ffmpeg's filters through short copies (`burn --ass` failed on a 240-letter caption
   file's name). Every step reads the picture `check` reads, the file's first video
   stream that isn't a cover image, and its sound by stream too: with a second, larger video stream, `shots`
   and `sheet` once showed that one and `cut` the other.

Shorts write nothing in a project video's folder (one with a `video.json`) but inside its `shorts/` (the
short's record and captions), nor in any folder it reaches through a link, nor over a file its `video.json`
names, made yet or not, nor a folder made at such a name: a run that would write any of its files or make any of
its folders there, by any name, writes none of them (`shots` checks its list and its sheets first), whatever was read (a dub's cut written to `audio/mix.wav`
replaced the original's mix, and so did the passage's own sound read from `out/`, and a write through a chain of
links), and its files go to `out/<video>/shorts/<name>/`. A link in the video's folder to a place not made yet keeps that
place too (a run made the original's reserved `audio/mix.wav` a folder there). On Windows a name ending in a dot or a space, or holding
a colon, is refused too: it names another file there. Every file is written whole into a new file of the run's
own beside it, under a short name (`.<8 hex>.part.<ext>`, so a long name still fits), created so no other file
can be that one, then renamed into place: a hard link at its name, or a
file already beside it, is left as it was. An existing folder at `--out` is refused before anything is written.

Say which shots were cropped where and which were fit, and why. No tracking model joins this: the tools that
track a subject are unmaintained or heavy, and a choice per shot made by looking is what editors do anyway.

## Sound

- **One clock:** a file's time starts at its first frame. A sound that starts later in the file (an exported
  clip can start its sound a little after the picture) stays that much later in `audio`, `cut` and `burn`, and
  each comes out as long as the picture, to the sample.
- **The original voice:** the picture's own track (render.ts spliced it from the soundtrack; `cut` keeps the
  MP4's). It is already on the passage's clock: don't cut the mix again. `shorts.ts audio --media picture.mp4`
  sets its loudness, and `burn --audio` takes the result.
- **A dub:** `shorts.ts audio --video <video> --lang <code> --from A --to B` cuts the language's full track
  (`languages/<code>/mix.wav`) on the same range, and `burn --audio` puts it in place of the picture's. It
  takes the track only when soundtrack's `dub.py status` (free) finds it made from the dub as it is now; an
  older one is refused with the free step that makes it again (`dub.py place`, then `mix`), and so is one
  whose freshness can't be told (dub.py can't answer, has no job for the language, or can't read the original
  because its `data/words.json` changed after its mix was built), saying why. Building the original's mix
  again changes the original video's sound, and its render may need to follow: the director's call, not a
  step of the short. A track the director approved as it is: `audio --media
  videos/<video>/languages/<code>/mix.wav --from A --to B`, which the refusal prints with every option given. Every version is cut on one range, the short's:
  `snap --video <video> --lang <code> --from A --to B` with that range keeps the edges and reports a dubbed
  sentence either one cuts, since the dub's sentences don't fall where the original's do (it refuses a
  placement from another text than the dub's: `dub/<code>/dub.txt` when there is one, else
  `languages/<code>/narration.txt`, its recorded paragraphs word for word,
  runs of spaces as one). Where one is cut, widen the short's range for every
  version (`snap` without `--lang`, around that sentence's times), or leave that language's dub out.
- **Edges:** no fades unless asked: `audio` cuts on the frame. Where an edge cuts sound (music under the first
  or last word), `--fade-in 0.1` and `--fade-out 0.3` to `0.5`. None where the passage starts or ends in
  silence.
- **Loudness:** measured on the cut. A loud stretch of a -14 LUFS mix can measure -11; a static gain toward
  -14 LUFS, no compression or limiting, no further than a true peak of -1.5 dBTP in `audio`'s WAV. The AAC
  encode can raise a peak (by 1.6 dB on speech over music), so `burn` measures the encoded file and, while it
  is over -1 dBTP, encodes the sound again quieter by the excess and 0.5 dB (the picture copied, each try
  reported, up to four; it fails if none gets there); `check` fails a file over it. No platform publishes another target, and none raises a quiet one (YouTube only turns audio down).
  A silent cut stays silent; `check` names silence, and a black first or last frame, as things to look at,
  since either can be meant.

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
`<stem>-delivery/` folder's parent, and `"frame": "plan.json"` beside the record. `snap --json` gives the
range: its first frame and its end frame, not included (`range.first`, `range.end`, whole numbers), with the
frame rate as a fraction (`"30000/1001"` for an MP4's 29.97; a project's rate as it declares it, `"2997/100"`
for 29.97, where the engine puts its frames), so `frames` and `fps` are copied, never rounded, and its
`from`/`to` exact (`1.3666666666666667`: rounded to 1.3667, the next sentence came into the captions); a steady
file ends at its last frame's end (a held last frame counted as the frames it shows for), not at its rounded
duration. With `--media`, words past the picture's end are left out and a word across it is cut to it (a note
says so). An edge in a pause rounds inward, inside the pause, when it holds a frame's edge and those frames hold
part of the stretch, else outward to the frames that hold it (a stretch in a pause once got frames after it);
the words `snap` reports are always the words its frames hold. A source
whose frame rate varies (a dropped frame in a steady recording too; `snap`'s note names the gap) has no frame
numbers to give: `snap` says so and gives the edges as the source's own
timestamps (`range.firstPts`, `range.endPts` in `range.timeBase`), with the constant rate `cut` makes it
(`range.constant`); copy those instead of `frames`. Its words are those in the sound a cut of that range
delivers, from its first frame for its frames at the constant rate (`sound` in `--json`), which can end before the
stretch's last stamped time: `snap` widens the range by whole frames until that sound carries every word asked
for, and names a word it can't (`clipped`: at the picture's end, before the next word, or played only in part by
the video's audio edit, its time as spoken beside the part heard). The captions' edges, for
subtitles.ts, run from the first frame to where that sound ends (`captions` in `--json`, and a line of their own
when they differ from the picture's: captions to the picture's end once showed the next word), and a range inside
the given stretch is offered only for sentences judged on the words as spoken, before the picture's end or an
audio edit cuts any: each word whole, played whole and inside the stretch, played in the order spoken with
nothing between, the sentences one run with no other word in their span or their cut's sound (ranges offered
had begun inside the sentence before, taken in a sentence an edge cut, ended on a word half played, or read
"go. Don't" where an edit swapped two words). Each edge's line gives the air the fitted cut has, measured in
the word-free sound it delivers (`edges.*.air`), and what bounds it, naming only the limit that held it where
`--pre` or `--post` got less than asked, and saying so where the sound starts or ends inside a word
(`edges.*.inside`). Neither edge passes a neighbour: the end stops at the next word's start and the start at the
end of the word before, and a word of the passage that runs past them is clipped, each named in one note (one
cut ran into the next two sentences); words that only touch, one ending at or before the other starts with no frame between them,
keep the frame that holds both, said, never words that overlap; a passage they leave no frame for, or frames
that hold none of the stretch asked for, is refused (two cuts once landed wholly outside it). Every clipped word carries `heard`, the part heard, or
`null` for a word the cut doesn't hear at all; a neighbour a touching edge catches the start or end of is
listed too, and a stretch in a pause gets the same fields, with any word its frame catches, its note saying what the audio edit and the cut's edge each leave out. With `--media`, snap reads the file at the rate `cut` uses: another `--fps`
is refused (a 24 fps reading of a 30 fps file captioned a word its cut didn't play). `cut` prints a note
when its sound ends early (a one-frame range once lost the only word in it, silently). A `--from` past the source's end, a stretch with no
frame in it, or one that makes no whole frame at the constant rate (a single 120 fps frame made 24), is
refused. Captions timed from a caption file's cues (`shorts.ts words`) know only where each
cue starts and ends: an edge inside a cue is an estimate, and `snap` says that too.

## When it is another video

A short that reorders the story, adds a new title or scenes, or joins moments from different places is a new
video with its own timeline and timing data: code-video makes it (with the long video's scenes and assets
reused), and this skill captions and checks it like any other.
