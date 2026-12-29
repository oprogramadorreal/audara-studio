# Critique: the loops, the critic, the measured checks

How the work gets checked: the director's preview, your own stills and the numbers, and a fresh critic when
the director asks for one.
Commands run in the project folder; `<skill>` is this skill's folder, so `<skill>/scripts/qc.py` is the
skill's script and `scripts/render.ts` the project's. The cadence, the bars and the prompts are defaults:
change them when the piece needs it, and say why.

Contents
- The director's loop
- Your stills loop
- The critic (only when asked for; your own review otherwise; cadence, ledger)
- Critic prompts: the tools block, storyboard, scene, full cut, verification
- Measured checks: `render.ts verify` and `qc.py`
- Hand-off
- Delivery
- Disk

## The director's loop

The preview is where the video gets directed: the director watches, points at a time and asks for a
change. Make it, check it (next section), and answer with a link to the moment: the preview's address
with `?v=<video>&t=<seconds>`. Link the moment itself for a note about a frame; for motion, a cut or a
transition, about half a second before it, so it plays into the change; after moving a cut, link both
sides; when a change moves where a passage ends, link that end too. In the preview, `c` copies the link to what's on screen. This rule is fixed, not a default: a link
is how the director checks your change in seconds instead of hunting for it.

A note can read two ways ("it comes in too fast": too soon, or too quick). Make the likelier change, say
which reading you took and offer the other in a line. A change that moves something the director set or
approved (the length, a cut on a word, a hold the treatment promises) says so, offers the version that
keeps it, and says what else you retimed to make room.

A note doesn't need a render: the preview is the answer, and a render costs minutes of waiting. Render
when the director says yes to a version they've previewed, or says not to wait (Delivery).

## Your stills loop

Inside the director's loop runs yours: render the moments a change touches, look at the PNGs, fix, look
again. Most of the quality comes from it. Three habits make it catch what usually slips through.

**Look as a viewer, not as the author.** Before hunting defects, ask of each sheet whether a stranger
would watch it to the end, and again. Frames that read as slides (type, boxes and icons on an empty ground), a
picture that illustrates each line literally, or one that changes by the same amount where the music
turns, are worth fixing before anyone else sees them, unless the director's words call for it.

**Look where videos break, not where they've settled.** A frame in the middle of a beat shows the scene
doing what it was written to do. Defects sit at the edges: a scene that starts a few frames late, a
title that fades in from nothing at every cut, an entry that ends before the next one begins.
Self-checks that sampled only mid-beat moments have shipped exactly these. So, besides the moments you
choose:

- every cut, frame 0 and the last frame: `bun scripts/render.ts sheet --video <video> --cuts` renders a
  sheet (a contact sheet, each frame labelled with its time and scene) of frame 0 and the last frame,
  then a row per cut: 0.1 s before, the frame before, the cut frame (where a late start shows), the
  frame after, 0.1 s after. For the sheet a cut is any time an entry starts or ends, so a crossfade
  gives two rows. A feed shows frame 0 before anyone presses play, and a loop jumps from the last frame.
  `--times` adds moments of your own to the same sheet;
- for a note, the same times before and after the change (`sheet --times`), so the pair shows what moved
  at the moment the note names;
- every frame through a crossfade or a transition: `sheet --from <a> --to <b> --n <(b - a) x fps + 1>`;
- the moments the treatment ties to the sound (a hit, a word, a title landing), at the times in the
  data, not from memory;
- after a fix, the cuts next to it: fixes move things into other things;
- after any change, what `bun scripts/render.ts verify --video <video>` says changed since its last run:
  the stretches whose frames differ, measured, not remembered, a change of length, and the timeline
  entries that moved. Each should be one the note names or forces; any other is a side effect (a shared
  helper, the look, a cut that moved), to undo or to tell the director about, with its link. With no `out/<video>/verify.json`
  yet (a new session on a fresh copy: `out/` isn't committed), run verify before you change anything.

**Keep the evidence and show it.** Sheets and stills stay in `out/<video>/`, which isn't committed and
costs little (whole-video drafts and frame folders don't: one project's reached 36 GB; see Disk).
Name them per check (`--out out/<video>/sheets/intro-r2.png`) so the next one doesn't overwrite them,
put their paths in your reply, and don't clear them out at the end: they are the director's view of what
you checked, and without them a reply is only claims. Scripts and data you write to
check go in `.audara-cache/`, never `out/`.

- A sheet is scaled down when you look at it whole, and past about 2000 px a side its thumbnails stop
  being readable. So `sheet` gives every thumbnail the same area whatever the frame's shape (480×270 for
  16:9, 270×480 for 9:16, 360×360 for square), puts as many columns on a page as fit, and carries on in
  `-2.png`, `-3.png`: about 24 frames to a page. A `--cuts` row holds a cut's five frames, so there 16:9
  thumbnails shrink to 383×215. Look at every page it lists.
- A thumbnail is about what a phone shows; check type sizes on full-size stills against the minimums in
  `docs/STYLE.md`.
- Stills can't show motion. Pace and smoothness show in a clip
  (`bun scripts/render.ts video --video <video> --from <a> --to <b> --draft --scale 1 --out out/<video>/wip/<clip>.mp4`:
  one sub-frame per frame and a fast encode, at the video's own size, which a draft you judge or measure keeps;
  without `--scale 1` it is a quicker 720p, to watch), its holds in `qc.py` run on it, and both in the director's
  preview, which is theirs to watch: check motion with clips, not by driving their browser or desktop (a
  background tab skips frames). A one-frame pop or a flicker (leaves, water, far geometry, a layer that stops
  drawing before the one over it is opaque, an image shown for a tenth of a second) shows only frame by frame:
  every frame through the stretch on a sheet (`sheet --from <a> --to <b> --n <frames>`), or the clip stepped
  through. `qc.py` doesn't look for them; eight such defects reached the director in two long videos. Say
  which you used.

**A round of notes** (one note or forty) is answered from this loop, not by a critic round (Cadence). A note
that cuts or moves a setup or a payoff is read against the treatment's Promise: the cut still pays what it
promised, or the reply says it doesn't. Read a note for what it keeps too: what a rewrite doesn't mention
(another voice's line, an effect, the timing around it) stays unless it removes it; something added "right at
this point" over action the note keeps (its narration, effects, animation) lays over that action without
lengthening it, while an addition that needs room (a pause, a reaction, a new shot) takes it, and the reply says
what moved; "use your judgment on whether to remake it"
asks about the scene's purpose, so the reply says what you decided and why, not only what you re-timed. A note
that removes one instance of something (a tag, a caption, a recurring device, a mispronounced word) starts a
search for the others: where its reason holds for them, change them too and list them; where it may not, ask
once. Check each note where the viewer meets it: its moment as rendered (a still, a sheet through the change, a clip
for motion), not in the code, since a change can be made and not show; on one video a critic found star
dust too faint to see after the encode, music stopping where the director had said not to, and a line
promised to the director and never drawn, each one after the code said done. Rebuild the mix when its
inputs changed, before any clip, and measure it where the sound changed (the soundtrack skill's
`mix.py measure`). On a piece past a minute, run `qc.py` on draft clips of the stretches the round
changed, each taking in its transitions and padded for the 1.5-s glance window (`video --from <a> --to <b>
--draft --scale 1`, then `qc.py <clip> --cuts out/<video>/verify.json --offset <a>`), rather than on a draft of the
whole video: that took 68 to 78 minutes a round on a 13-minute one. After a change of timing, verify flags
everything after it (it compares the same `t`): clip the moments the notes name and each moved cut at its
new time, and say in the hand-off what stayed unchecked.

## The critic

**Only when the director asks.** No critic round runs on your own initiative: no storyboard, scene or
full-cut round, no verification, none before a render. A long piece, a hard one or a doubt of yours isn't a
request. Neither is "check this carefully", "make it great" or "review the whole video": you do those yourself,
with your own loops, whatever the review is for (faults, ideas, passages for a short).

- **A request** asks for someone other than you to look, in any words ("run the critics on this", "have fresh
  eyes review it", "get an independent review"), and turns on everything below as written: the rounds Cadence
  gives the work, their verification, the ledger, the review before the render. On a cut no critic has seen, it starts with a full-cut round.
- **It covers the work it came with** until that is delivered, in however many turns: the build or the
  change, the notes on it, and the review before its render (Delivery, step 2). Other work asked for later
  (another scene, a new version, the next video) starts without one. A standing request ("critics on every
  build") goes in the treatment's Decisions, or `docs/STYLE.md` when it is project-wide, and holds until they
  take it back; so does "no critics", over any earlier request.
- **Without one, you review the build yourself** before you call it done: `verify` passing; the whole video
  on a `--draft --scale 1` render, with `qc.py` on it and its mix; a sheet of the whole and one of the cuts
  (`--cuts`), seen first as a stranger would, then held against the director's words and the treatment (its
  Promise, Never claim and marked holds). Fix what you find, look again at what the fixes touched, and say in
  the hand-off that no critic reviewed it.

The rest of this section is how a critic round runs once it is asked for.

You know what you meant, so that's what you see; a critic that starts empty sees only what's on screen.
A reviewer that inherits your conversation inherits your blind spots: in testing, one forked from the
session that built the video passed it after looking at one frame and an eight-frame sheet.

- **Fresh every round.** Start a new subagent with an empty context, none of this conversation, whose
  whole task is one of the prompts below, filled in. Some tools copy the conversation into a subagent
  unless told not to (in Codex, set `fork_turns` to `"none"`): ask for an empty one, whose first message
  is the filled prompt and nothing else. If you can't start one, run the prompt in a new non-interactive
  session of your CLI. Wait for its report before you go on or end your turn: a critic started in the
  background is lost if the turn ends first, and its findings with it. Looking at your own work again is a stills check, not a critic round: call it that.
- **It gets** the treatment, `docs/STYLE.md`, the director's own words (the brief and every note,
  quoted from the treatment's Decisions, not summarized), facts about the work (paths, size, fps, duration, scene ids and windows,
  cut times, the timing data) and the commands to render what it wants. In a verification round, the
  earlier reports too, and the stretches `verify --since` measured as changed since the render they
  reviewed: keep a copy of `out/<video>/verify.json` and `verify.json.cells` in the round's folder
  (`out/<video>/critique/r<N>/`) when you start a round, and run
  `verify --video <video> --since out/<video>/critique/r<N>/verify.json` before the next one. With another
  backend, give it that backend's commands for stills and clips; `qc.py` works on any MP4.
- **It never gets** your reasoning, your account of what you changed, what you believe is fixed, or your
  sheets. Each of those tells it where to look and what to conclude. The stretches verify measured are a
  fact, like the cut times, and they widen its search: a fix that moved something you didn't mean to shows
  there.
- **It looks before it reads,** in a full-cut round: a first look at the render, written down before it
  opens the treatment or `docs/STYLE.md`, then the review against them. A critic that reads the
  treatment first sees what it argues for: in testing, critics weighing its arguments shipped a lyric
  video of nine still type cards as "reading holds", and archetype looks the treatment argued for as
  justified. The director's words come with the prompt: they bind, whatever a viewer would think.
- **It picks its own frames:** sheets at times it chooses, every frame around every cut, frame 0 and the
  last, and `qc.py` on renders. It writes under `out/<video>/critique/r<N>/` and changes nothing else.
- **Findings come ranked,** each with its time and place in the frame, the evidence (the image or the
  number that shows it), why it matters to the viewer or against the director's words, and a fix that
  can be made in code.
- **Verification.** Fix what's worth fixing, then start a new critic with the new render and the earlier
  reports. It marks every earlier finding FIXED, PARTLY or STILL PRESENT, hunts for regressions around
  them, and ends with SHIP or ONE MORE PASS (at most three fixes). On a piece past a minute, the new render
  can be draft clips of the stretches `verify --since` lists as changed, with the mix, rather than a new
  draft of the whole video (one round verified that way in 23 minutes; two that drew the whole 13 minutes
  again took over two hours each), unless a change of timing moved everything after it.
- **Stop** at SHIP, when what's left is cosmetic (sub-frame; a weak picture is not cosmetic when the
  look was left to you), or when the director says so, not after a set number of rounds (but the build,
  or a review the director asks for, holds at most a full-cut round and one verification). After SHIP, what's left goes to the director as open findings, not into
  the picture: a change after the last round is reviewed at delivery, before the render (Delivery,
  step 2). The director outranks the critic: a finding that goes against their words is reported, not
  acted on. A choice only the treatment argues for (a hold for "reading time", a plain look, a label kept
  because "it teaches the term") still has to work on screen.
- **Cadence,** once critics are asked for, scaled to the piece rather than to its number of scenes:
  - a storyboard round before building, for a long piece or one several scene authors build at once,
    when changing the plan is cheapest;
  - a scene round when separate authors make the scenes (or one round per few scenes);
  - a full-cut round on a `--draft --scale 1` render of the whole video before you call the build done, then, past
    about 30 s, one verification round after its fixes. Then the director gets the sheets and the
    findings still open (they have had the preview link since setup, and watch while the critics work).
    The build then ends in the preview (Hand-off); a render waits for their yes to what they've previewed
    (Delivery);
  - after the build, a round when the director asks for one, and the one before the render (Delivery,
    step 2). Asking for one means asking for a critic or an independent review; "review the whole video"
    is yours to do, and "check this part carefully" is a note, answered from your stills loop on that part
    (asked for a critic on that part, one on a clip of it). A round of notes, however many, goes through your stills loop (A round of notes) and back to the
    preview, not to a critic. On one 13-minute video, critic rounds after six of its seven rounds of notes,
    with the fixes they led to, took about half of those rounds' time while the director, who never asked
    for one, wrote the next notes; the critics raised few of those notes before him, each defect they
    confirmed showed, once known, on a still, the mix or a clip, and round 7, five notes checked without a
    critic, was approved within minutes. When a round rebuilt much of the cut, or left something your own
    checks couldn't settle, its hand-off offers a critic round, with what it would take on this video (the
    whole draft's time and the critics') and why; otherwise it doesn't ask.

  A short piece (up to about 30 s) stops after the full-cut round and its fixes: the hand-off lists
  those fixes as not yet reviewed, and the render gets the review (Delivery, step 2). A second round
  there cost 10–14 minutes and found only polish in four test runs out of four. A longer piece stops
  there too when the director asks for speed (a quick version, a rough cut, a first pass).
- **The ledger** is `videos/<video>/CRITIQUE.md`, a row per round, so a later session sees what was
  found, what changed, what was left and why:

| Round | Reviewed | Top findings | Changes | Measured |
|---|---|---|---|---|
| 3 full cut | out/teaser/teaser.mp4 | 0:18 three empty frames before the end card; 0:04-0:09 nearly frozen | the end card overlaps the last scene by 0.3 s; kept the 0:04 hold (the treatment's pause before the drop) | blank at cuts 1 → 0 |

## Critic prompts

Fill in the `<slots>`, paste the tools block where a prompt says `<tools>`, and send each prompt to a
fresh critic. Keep your own reasoning out of them.

The tools block:

```text
You judge; you don't fix. Work in <project>. Stills, sheets and your report go under
out/<video>/critique/r<N>/; any script or data you write to measure goes under .audara-cache/critique/r<N>/.
- Stills, full size, to crop into: bun scripts/render.ts stills --video <video> --t 0,4.5,12 --out out/<video>/critique/r<N>
- A sheet at times you choose, each frame labelled with its time and scene:
  bun scripts/render.ts sheet --video <video> --times 1,2.5,4 --out out/<video>/critique/r<N>/<sheet>.png
- Every frame of a stretch: sheet ... --from 17.8 --to 18.2 --n 25 (at <fps> fps, n = (to - from) x fps + 1)
- Frame 0, the last frame and every cut, a row per cut (0.1 s before, the frame before, the cut frame,
  the frame after, 0.1 s after): sheet ... --cuts, with --times for more on the same sheet. The cut
  times: <cuts>.
- One scene alone (the rest renders black): add --only <entry id> (its id in the timeline).
- A clip, for motion: bun scripts/render.ts video --video <video> --from 10 --to 14 --draft --scale 1 --out out/<video>/critique/r<N>/clip.mp4
- Measured checks on any MP4 (holds, blank frames, loudness, color tags; with --loop, a loop's seam):
  uv run <skill>/scripts/qc.py <mp4> --cuts out/<video>/verify.json   (on a clip, add --offset <its --from>;
  a still stretch the clip's start or end cuts under 1.5 s isn't listed, so a clip you make takes in 1.5 s
  more on each side;
  only if uv can't write its own cache, set the environment variable UV_CACHE_DIR to .audara-cache/uv,
  never a folder under out/)
- The timing data: videos/<video>/data/audio.json (beats, downbeats, sections) and data/words.json (timed lines).
About 24 frames fit a sheet; a longer one goes on in <sheet>-2.png, <sheet>-3.png: look at every page.
Check type sizes on full-size stills.
```

**Storyboard**, before anything is built:

```text
Review the plan for a video before it is built. You didn't write it: judge it against what the director
asked for, not against what its writer meant. Read <project>/videos/<video>/TREATMENT.md, docs/STYLE.md
and the timing data in videos/<video>/data/, if any. The director's words: "<verbatim>".
Check:
- Does the structure follow the sound? Rows should change where the music's sections or the narration's
  lines change, and cut on downbeats or between lines. Name the rows that don't, with times from the data.
- Has every row its own composition and job? Which rows are filler?
- What carries across each cut, or is it a cut the piece means (a montage's, on the beat)? Does any row
  start or end on an empty frame, the first and last included?
- What would a reasonable viewer come away believing? Simplifying, leaving out or reordering is fair while
  the central point stays true (Never claim names the liberties). Is anything that matters if they repeat it
  or act on it true or labelled (once, where a viewer would take it for fact: a diagram that reads as one
  needs no label, and sources can go in the description), is every product screen the product's real one or
  a concept the director asked for, marked as one (assets/SOURCES.md says which), and is nothing claimed
  that the treatment rules out?
- Where the treatment has a Promise, does the first row pay it, in the picture, and leave a reason to stay?
  Does the piece run on from there, or stop to begin again (a pause, a black frame, a title card, a second
  introduction) where the director didn't ask for that? Which rows say in words what the picture could show?
- Where the storyboard has a Stage column, does any row outside the opening show a state before the row
  that brings it, or linger on an old one after its replacement is revealed, without saying why (a
  flashback, a before and after)?
- Are the format, length, sound and type size what the director asked for, where it will be watched?
- Does the look come from this brief, or is it what any video like it would get? Will it make something a
  viewer remembers? Name the rows that would read as slides or as the literal illustration of their words,
  unless the director asked for that.
- Where the treatment argues for a departure (an off-beat cut, a long hold, a uniform drift), judge
  whether it works, not whether it follows the default.
Reply with a ranked list, most important first: row or time, the problem, why it matters to the viewer,
one concrete fix. Under 400 words; also write it to out/<video>/critique/r<N>/storyboard.md.
```

**Scene**, when one is done:

```text
You are an independent critic; you didn't build this scene. Judge rendered pixels and measured numbers,
not intentions. Video <video>, <W>x<H> at <fps> fps. Scene <id>, <start>-<end> s. Its brief, from the
treatment: "<verbatim>". The director's words: "<verbatim>".
<tools>
Pick your frames: the scene's first and last, every frame through its entrance and exit, the moments its
brief ties to the sound (times from the data), and whatever a sheet makes you doubt. Crop full-size
stills into type, edges and fine lines.
Check: legibility at the delivery size; kerning and collisions; one-frame pops (something leaving rest
at full speed); holds the brief doesn't ask for; shimmer on thin lines; empty or near-black frames at
its edges; events landing on their beat or word, in frames; whether it does its brief's job in the
treatment's look rather than a default one, and whether it is striking or only correct. Where the treatment argues for a departure (an off-beat cut,
a long hold, a uniform drift), judge whether it works, not whether it follows the default.
Report, under 450 words, also to out/<video>/critique/r<N>/<id>.md: KEEP / REVISE / REJECT; defects by
severity, each with time, place in the frame, evidence, why it matters and a fix in code; the three
fixes worth most.
```

**Full cut**, the whole video rendered:

```text
You are an independent, demanding critic of a finished video; you didn't build it. Judge rendered pixels
and measured numbers, not intentions. Artifact: <project>/out/<video>/<file>.mp4 (<duration> s,
<W>x<H>, <fps> fps, <with sound | silent>), for <where it plays: the platform, or "not said">. The
director's words, which bind: "<verbatim>".
<tools>
First look, as a stranger. <When the treatment has a Promise: You clicked a video titled "<working title>",
its thumbnail showing <what it shows><, with the words "<words>">.> Before you open videos/<video>/TREATMENT.md or docs/STYLE.md, which say
what its makers meant, run qc.py on the MP4 and look at a sheet of the whole video (about two frames a
second; a frame per bar for a long one) and, if you like, a clip. Write out/<video>/critique/r<N>/first-look.md
in about six lines: what the video shows and says, in your words (what it says is in
videos/<video>/data/words.json, if it has one); what you now believe is true because of it; whether its
first seconds, sound off, show what you came for and give you a reason to stay; whether it would hold a
stranger to the end, and why; its weakest stretch, with the time. Then, for each explanation (where the words
say how or why something works), a line restating it from what was said and shown, or the moment you lost the
thread. Don't revise it afterwards: the treatment can explain a choice, not change what a viewer sees.
Then read the treatment and the look, and review the whole video: sheets (about five frames a second for
a piece under a minute, a frame per beat or bar for a longer one), every frame through each cut and
transition, frame 0 and the last, full-size stills wherever a sheet raises a doubt, and a clip or two for
motion.
Where the treatment argues for a departure (an off-beat cut, a long hold, a uniform drift), judge whether
it works, not whether it follows the default. Hold the look against the Avoid lists in docs/STYLE.md and
<skill>/references/style-template.md: an archetype from them that the director didn't ask for and the
treatment doesn't argue for in its own words is a finding (don't argue it in for them); one marked (director) never comes back, whatever is argued.
What defines a form or a style the director named (a showreel's chapters and labels, psychedelia's colour
splitting) is theirs: never a finding, whatever the lists say.
Every product screen, logo and figure on screen is the real one (videos/<video>/assets/SOURCES.md), or a
concept or mockup the director's words ask for, marked as one where it could pass for the product (that is
their request, not a finding). A lookalike nobody asked for, or a feature or figure nobody gave shown as
the product's, is a top finding.
Report, under 900 words, also to out/<video>/critique/r<N>/full.md:
0. As a viewer: your first look, quoted, then in two lines whether reading the treatment changed what a
   viewer gets (it can't make a weak stretch strong). A picture that reads as slides or a template (the
   same layout in every scene, a headline beside or above a diagram; one composition held for the whole
   piece; captions over a background any song could have; a camera move over one still picture), that
   illustrates a song's words literally, that ignores the music's changes, or that any video on this
   subject would have, is a top finding with a fix in code, not taste, unless the director's words asked
   for that picture, or the treatment's idea calls for restraint and the first look found it holding.
   That the director didn't ask for slides is why such a picture is a finding, never a reason to set it
   aside. The stretch the first look called weakest is a finding too, ranked by what it costs a viewer.
   Glow, depth or a camera move added to a weak idea is not a fix; restraint that is the idea still has
   to hold attention.
   Rank what you find in this order: what loses the viewer (a lesson that stops the story without
   earning it, or repeats what it showed, counts: it feels like a class), then what is told that could
   be shown. A missing lesson is no finding unless the director asked for one; an explanation is judged
   by what it gives this moment, not by the term it teaches. An explanation your first look couldn't
   restate loses the viewer: say where the thread went (a concept used before it was shown, two ideas in
   one line, a picture that didn't show what the line named) and how to make it plain. A belief in your first look that is false about the central point, or about anything
   that matters if repeated or acted on, outranks them all; a simplification that leaves those true is
   not a finding. Where the treatment has a Promise, say whether the opening pays it, and whether the piece
   runs on from it or stops there to begin again (a pause, a black frame, a title card, a second
   introduction): a stop the director's words don't ask for is a finding.
1. Per scene: time range, what's on screen, its problems ranked.
2. Against the sound: does the picture change where the music or narration does, and do hits land on
   their beat or word (how many frames off)? Where a line asks the viewer to see something happen ("it
   ran past every coin"), does the picture show it happening, or something standing still?
3. Transitions and layout: empty or blinking frames at cuts, collisions and near-collisions (unrelated
   lines closer than about a third of their type size), marks an offset copy or a glow adds to letters
   (two i-dots read as ï), a carried element that jumps,
   type too small for where it will be watched or outside the format's safe area (the Layout tables in
   <skill>/references/style-template.md, checked on full-size stills), frame 0, the last frame.
4. Holds and pace: each hold qc.py reports that the treatment doesn't mark is a finding, not taste (its
   time, its cause in code, a fix); so is each stretch its glance line calls still at a glance, and any
   stretch where only a detail moves.
5. The numbers: loudness against the treatment's target, color tags, duration.
6. The top 6-8 changes by impact on what a viewer sees, concrete enough to make in code.
End with SHIP or ONE MORE PASS. Be blunt; no padding.
```

**Verification**, after fixes:

```text
You are an independent critic; you didn't build this or write the earlier reports. Artifact: <the new
render, the draft clips of what changed, or the scene>. Earlier reports: <paths>. <If timings moved: the new cuts or sections.> The
director's words: "<verbatim>".
<tools>
What changed since the render they reviewed, as verify measured it (frames that differ, by the hash of
their pixels): <its stretches with their scenes, and the timeline entries that moved>.
For every finding in the earlier reports, give FIXED / PARTLY / STILL PRESENT, with the time and the
image or number that shows it. Then hunt for new defects in every stretch that changed, first around the
earlier findings, then in the stretches no finding named, where a fix reached what it wasn't meant to:
glitch frames, overlaps, clipped text, empty frames at cuts, sync drift. <If a moment matters most: Check
<the hit, the word> at <time>.> A choice only the treatment argues for still has to work on screen: it stays
a finding.
Report, under 500 words, to out/<video>/critique/r<N>/verify.md, ending with SHIP or ONE MORE PASS (at
most three fixes, ranked).
```

## Measured checks

**`bun scripts/render.ts verify --video <video>`**, before a build is handed over, before each critic round
and before the final render. It renders every word, cut and half second; reports scene and browser errors,
the soundtrack's length against the timeline and any gap between scenes; and checks determinism: the same frame reached
by different seeks must come out pixel-identical. That last check guards the rule everything here rests
on (every frame is a function of `t`). When it fails, the preview and the render disagree, and the
message names the scene and the time. It writes `out/<video>/verify.json` and exits with 1 on failure;
fix that before anything else. Its last lines say what changed since the report it replaces (or the one
`--since` names): the stretches whose frames differ and their scenes, from a hash of the pixels at every
half second, cut and word start (and the earlier report's times), so "nothing else moved" is measured at
those frames, though a change shorter than half a second between them can go unseen (a frame whose hash
changed with its cells within a GPU's rounding step is listed apart with its time: look at any outside the change); a change of length
(the time only one run has isn't compared); and the timeline entries added, removed or moved. A stretch you didn't mean to change is a regression until you have
looked at it.

**`uv run <skill>/scripts/qc.py <mp4> --cuts out/<video>/verify.json`**, the QC report, on every render,
whether from this engine, HyperFrames or Remotion (`--json` for JSON, `--out <file>` to keep the report,
`--offset <s>` for a clip that starts `s` seconds in, `--loop` on the whole of a video that plays as a loop).
It reports:

| | What it measures | Default bar |
|---|---|---|
| holds | frozen (nothing visibly changes) and nearly frozen (under 0.5% of the frame moves) stretches of half a second or more, measured so that grain can't hide a hold and a moving hairline isn't counted as one | no hold the treatment doesn't call for (the commercial preset's numbers are in `references/treatment-template.md`) |
| glance | stretches of 1.5 s or more where under 2% of the frame visibly changes at a glance: moves under about 8 px, sway, grain and words changing colour in place don't count, so a picture that only breathes reads as still | none the treatment doesn't call for; a lyric or narrated piece that reads still most of the time is a finding even with no holds |
| blank frames | near-black and near-empty ranges, flagged at a cut, at t=0 and at the end | none at a cut; frame 0 a finished composition, unless the piece fades in on purpose |
| seam (`--loop`) | how the last frame leads into frame 0, against the three steps either side (or, where those are still, the loop's moving steps): smooth, a jump (more changes than in any of them: a pose, the camera or a light that doesn't come back, a frame missing) or a repeat (little changes while they move: a last frame drawn to equal the first); not judged when the frames aren't evenly spaced | a flag sends you to the frames either side, which decide (a loop the treatment closes on a cut, or with an accent on frame 0, shows one there). It reads brightness, and how much changes, not which way: a hue change, or a move that turns back at the seam, shows only on those frames. The picture only: a loop's sound has a seam of its own |
| loudness | integrated, range, true peak, short-term per second, first and last sound | about -14 LUFS for punchy pieces and -16 for calm ones (platforms play online video at about -14, as of 2026); true peak at or under -1 dBTP; sound as long as the picture |
| stream | size, fps, frames, codec, pixel format, bitrate, color tags | tagged BT.709, yuv420p, the planned length to the frame |

These are reports, not gates. A music video can hold still on purpose, and a title card can rise out of
black: when a number misses its bar, fix it or say in a line why it's meant ("the 2 s hold at 0:12 is
the breath before the drop"). The last line of the report, `look at`, lists times worth a sheet
(`--times`). Loudness is fixed in the mix, with the soundtrack skill, not in the picture.

## Hand-off

A build ends in the preview: asking for the video asks for what the preview plays, even when the request
names a render or the MP4. The final render takes minutes and the director's first notes usually change the
picture, so it waits for their yes to a version they've previewed ("approved", "render it", "I want the
MP4"), or their word not to wait ("render it, no review"). Drafts you or a critic check aren't that
render. The reply gives the director, every time:

- the preview link (a click or Space plays it), and a `?t=` link to the moment worth watching first;
- when no critic was asked for, that none reviewed it, in a clause. When one ran, its verdict (the last
  round's, SHIP or ONE MORE PASS), the fixes made since it as not yet reviewed, and the findings left open, with the stretch its first look called weakest in its own words (one
  first look called an ending "stock footage any video about technology would have"; only "one more pass"
  reached the director, who said the same in three notes, and five rounds of footage followed);
- qc.py's `motion`, `glance` and `blank` lines (and, for a loop, the
  `seam` line `--loop` gives on the whole loop, not a clip) on the last full-cut draft (by default
  `out/<video>/<video>-draft.mp4`), and after a round of notes on the clips of what it changed, each saying
  what it covers, with a `?t=` link to each hold the treatment doesn't mark;
  and what wasn't checked. Each flag the measured checks raised (qc.py, verify, the mix's measures, a
  transcript of the voice) is fixed, marked as meant with why, or listed here as open: one project measured
  169 words under 3 dB of the music, handed the cut over without them, and the director then named the same
  stretches by ear. On audio the director has already approved by ear (that version, or a passage a later round
  left unchanged), a flag from the mix's listening lists alone is listed for them, not fixed: on a finished
  explainer they had accepted, its voice check's worst-window rule listed 10 of 23 paragraphs. That covers
  the mix's heuristics only, never a failed verify, a determinism error or a wrong word;
- the render on offer: the file it makes (its size and frame rate, from `video.json`, times `--scale` if one
  was asked for, and then the files that play enlarged and what re-making the others takes: contract.md,
  "4K"), its time estimated from the full-size draft's (`docs/ENGINE.md`, "Rules": what a render costs; at a higher
  scale, from a few seconds rendered at it), when critics were asked for, the review it gets first if the
  picture changed since the last round (Delivery, step 2), that review's time, and that its fixes come back to
  the preview before the render; for footage of something built, filmed small so far, that its shots are filmed again first
  at the size this render needs (Delivery, step 0), with the time and room that takes, from a few seconds timed at
  that size; for a shot shown at its draft, the final make it needs first and its time, an estimate from one frame:
  `shot.ts frame <shot> --t <s> --final`, at the render's `--scale`, prints that
  frame's time with the program's start, times the shot's frames (a moment that shows more takes longer); what
  it brings: the MP4 with motion blur, sheets, a poster and the QC report; and that the project's `README.md` has
  the commands to watch and render it without an agent;
- when the round left a lot on disk, the line on what could go and what the next round needs (Disk).

The link works when it's sent: after the preview restarted, or files it reads moved (footage re-captured, a
folder renamed), open it once and read its console before posting it. One round's hand-off sent a preview
that showed an error and a red final scene, because a shot's folder had been moved aside to re-film it while
the preview restarted.

## Delivery

When the director says yes to a version they've previewed, or says not to wait:

0. For a video that shows review takes (`verify` names them), their finals first, so verify, any review and the
   render see the final frames; render.ts refuses a final render and a poster from a review take, whatever its
   size. A shot made at its draft (`bun scripts/shot.ts status`): `bun scripts/shot.ts make --final <shot>` for
   each (at the render's `--scale` for a bigger master: contract.md, "4K"). Something built, filmed small: each
   take the cut shows filmed again with the project's capture command at the size and sampling this render needs,
   then compared, downscaled, with the take they approved (filming-a-build.md, "The final's takes"); a shot that
   comes out visibly different goes to the director before the render. A final takes minutes to hours: past a
   tool's time limit for one command, run it in the background and check on it with `status`
   (how far it is) until it ends, polling where the tool gives no notice. An input changed meanwhile ends it:
   that change's draft goes to the director first, then the final starts again.
1. `bun scripts/render.ts verify --video <video>`, passing.
2. Your own check of what changed since the draft you last measured, as after a round of notes (clips of it,
   `qc.py` on them, the mix where the sound changed). A fix it leads to changes what they said yes to, so it
   goes back to the preview with a `?t=` link and the render waits for a new yes, unless they said not to wait.

   **Only when the director asked for critics on this work** (The critic), the review, before the render. A
   picture no critic has seen, or changed since the last critic round, gets one full-cut round on a
   `--draft --scale 1` of the whole video (the last one, when nothing changed after it), and its fixes. The
   rounds of a build already handed over don't stand in for it: what changed since, by a note or by their own
   fixes, is what it reviews. It is skipped only when the message that asked for this render also asked for the
   work and that work's rounds have run, in however many turns (a full-cut round and its verification, or the
   full-cut round alone for a short piece or when the director asked for speed). That is delivery's only round:
   fixes made after it are listed as not yet reviewed, not sent through another round and another render. A
   render made before its review is thrown away when the review finds anything, and each costs minutes. Its
   fixes change what they said yes to, so they go back to the preview with a `?t=` link each, and the render
   waits for a new yes, which renders without another round. When they said not to wait, render with the fixes
   listed as not yet reviewed.
3. `bun scripts/render.ts video --video <video>` → `out/<video>/<video>.mp4`, once, after the last
   change, and wait for it before you reply: it takes minutes, often past a tool's time limit for one
   command (then run it in the background and check on it until it ends), the reply needs its result,
   and a render still running when your turn ends can die with the session (an idle session's background
   commands are also stopped when memory runs low: two renders were lost that way, one at 86%). It renders
   with adaptive motion blur by default (`docs/ENGINE.md`, "Motion blur and sampling"; with a `stateful`
   scene on screen it takes a fixed 12 sub-frames, `--samples <n>` for another count; `--scale` gives a
   bigger master, below). A `--draft` is never the delivery. A long video takes hours (a 13.5-minute one, an
   estimated 7 as one render): past about an hour by its estimate, add `--jobs 3` (2 on a laptop; none
   when `render.ts gpu` names SwiftShader, no GPU), which renders the same frames in pieces at once, and
   check after a few
   minutes that its rate beats the estimate. If it stops, the same command with `--resume` renders only
   what's missing, while the scenes, data and assets are unchanged. Its progress lines give the rate over
   the last minute, a recent measurement rather than a forecast: early frames say little about the rest.
4. `uv run <skill>/scripts/qc.py out/<video>/<video>.mp4 --cuts out/<video>/verify.json --out out/<video>/qc.json`
   (`--loop` too for a video that plays as a loop)
5. Sheets labelled with times: the whole video
   (`bun scripts/render.ts sheet --video <video> --n 24 --out out/<video>/sheet.png`) and frame 0, the
   last frame and the frames around every cut (`sheet --video <video> --cuts --out out/<video>/sheet-cuts.png`).
6. A poster, the frame that best stands for the video, rendered as the video renders it:
   `bun scripts/render.ts poster --video <video> --t <t>` → `out/<video>/poster.png`

A defect only the render shows (a one-frame double image where a scene steps on `t` inside the shutter,
which no single-sample check can show: contract.md) is fixed in the scene, and rendering again waits for
the director's yes, unless they said not to wait: they get the frame, how far it reaches, what another
render costs and the preview link at the fixed moment, and pick. One final render showed such frames, rated minor and seen only frame by frame, and their
repair took 8 hours overnight without asking.

A second format the treatment's Deliver line names (`--size 1080x1920`, say) goes through the same steps
with `--size` on every command, its own review included (a critic's when critics were asked for, else
yours): a layout that holds in one shape can collide or leave the safe area in the other. Its files land in `out/<video>/<W>x<H>/`, so every path the steps write
out moves there too: the MP4 `qc.py` reads, its `--cuts` and `--out`, both sheets' `--out`, and the
critic round's folder. An explicit `--out` wins over `--size`, so a sheet left at `out/<video>/sheet.png`
replaces the first format's (render.ts warns when an `--out` given with `--size` lands outside its folder).

A bigger master ("the final render in 4K": `--scale 2` for a 1080p video, `--scale 3` for 720p;
contract.md, "4K"), on the Deliver line or asked for now, is the same video drawn again at that scale, so
everything else stays at 1×. Before step 1, give every file the video shows the most real pixels its
source has (contract.md, "4K"), so verify and any review see the final files; check stills at the scale
beside 1×; and estimate the time from a few seconds at the scale. Steps 3 and 6 then take `--scale`; the
sheets stay at 1×, and qc.py reads the MP4 as it is. When a 1× MP4 stays a delivery too, the bigger one
gets its own names in the same folder (`out/<video>/`, or the format's with `--size`): `--out
<folder>/<video>-4k.mp4`, and the same for its poster and QC report. The reply adds what plays enlarged,
and why.

The reply gives the director, every time (also when the MP4 already existed or another size was made),
the MP4, the sheets and the poster (their paths); the QC report's numbers in two or three lines, with a
`?t=` link to anything flagged; when a critic ran, its verdict (the last round's), the fixes made since it as
not yet reviewed (each a change the director hasn't seen: its `?t=` link and what moved), and the findings
left open, or, when none did, that no critic reviewed it; and what wasn't checked ("measured, not listened
to"; "sampled frames, not every frame").
Every claim in it comes from a check that ran: "lands on the beat" means someone looked at the frame on
the beat. For a video headed to YouTube, one line offers its package from youtube-package. It includes
three thumbnails with a publishing title, the description and tags. Long videos get chapters. A finished
editable Short gets its own package at its own size, and a requested post uses the same title and pick.
The poster is a frame. For the feeds (Shorts, Reels, TikTok, X), offer a cut from a longer video where
needed (shorts) and posts for the places they name (social-package).
And when the work left a lot on disk, it offers to free it in groups the director can pick from, each with
its size and why it's safe (Disk).

## Disk

A production's working files pile up: drafts, frame folders and critic rounds reached 36 GB in one
project's `out/`, and one cleanup freed about 130 GB, most of it review outputs and session scratch.
Removing them is the director's call, and a round ending, or passing verify, doesn't make its files
useless: the next round compares with them, resumes them, or spends minutes to hours making them again.

- **When a round ends** having left a lot (several GB), or the disk is already a concern, one line of the
  reply says what could go on request and what the next round still needs ("about 3 GB of r1's frames can
  go; r2's and the comparison cut stay until you've picked"). Nothing is deleted then.
- **On a request to clean up,** remove only what you inspected and know no continuing work needs: the
  frames, sheets and clips of a round whose findings a later round has closed, drafts nobody will compare
  with again, one-off probes and test renders, your own session's scratch. Being old, in `out/` or
  `.audara-cache/`, or ignored by git doesn't make a file disposable.
- **Kept unless the director names it** (a request for "temporary files" covers none of it): what git tracks
  and what the director gave; sources and the scripts that make them, wherever they are (search `videos/`,
  `src/`, `scripts/` and `docs/` for each path first: one project's `mix.json` and textures were made by
  scripts in `.audara-cache/tools/`); every paid take, chosen or not, with its record; each format's
  delivery with its reports, sheets and poster, and the only render of a video that has no final; the cut
  under review, any version the director may compare with, and pictures awaiting a pick; the records the
  next round reads (`verify.json`, critic, QC and mix reports, the treatment); an interrupted render's
  pieces and resume records (`<out>.pieces/`), and any `.part` awaiting recovery; and what is slow or costly to remake: timing data,
  split stems, decoded music, downloaded models, uv's cache (`.audara-cache/uv/`, or wherever
  `UV_CACHE_DIR` points), `node_modules`, `.audara-cache/preview.log`.
- **How:** measure the candidates. Delete literal, inspected paths inside the project or your own
  session's temporary folder (one thumbnail session left 14.8 GB there), a folder only when all it holds
  qualifies; never by pattern or extension across the project, with `git clean`, or through a link out of
  it; and not while a render, the preview or another session uses them. A request to clean up is the yes
  for what qualifies; one for a list first waits for its answer. When unsure, keep it.
- **The reply** says what went, its size and what making it again would take; what stayed for the next
  round, and why; and what could go after a decision ("the 60 fps test clips, once you've picked").

---

The critic protocol and its prompts are adapted from motion-video-kit (MIT, (c) 2026 echris6,
https://github.com/echris6/motion-video-kit), which follows the Gauntlet Loop
(https://somethingbig.ai/gauntlet-loop).
