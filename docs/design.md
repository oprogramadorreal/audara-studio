# audara-studio: design

How audara-studio works and why, for anyone changing it. It started as the design brief the build began
from (2026-10-02); it is kept true to the current version, edited in place when a behavior changes. How
it got here, with the evidence of each round (what the evals measured, what went wrong, what changed), is
in [history.md](history.md).

The engine comes from [pdoom-video](https://github.com/mexicat/pdoom-video) (MIT, Giacomo Magnanini),
from a copy that added the render verify mode, accented stroke-font letters, scene remixes, longer
timelines and spliced soundtracks to upstream commit `bdbad53`.

## Decisions made with the user

- **Repo:** https://github.com/oprogramadorreal/audara-studio.
- **License: MIT.** A `NOTICE` file credits:
  - pdoom-video (MIT, © 2026 Giacomo Magnanini);
  - motion-video-kit (MIT, © 2026 echris6), where its text or algorithms are adapted;
  - golden-temple (MIT, © 2026 Leon Lin), whose rendering code the realism kit adapts (each project that
    copies the kit keeps its notice in `src/realism/LICENSE`);
  - each font under its own license: the SIL Open Font License for Archivo, IBM Plex Mono, Cormorant
    Garamond and the EMS stroke fonts, and the Hershey fonts' liberal license, whose text is inside their
    SVG files.
- **Several videos per project.** The engine, the look (`docs/STYLE.md`) and the fonts are shared. Each
  video has its own folder with its treatment, timeline, scenes, audio and timing data, and the preview
  picks it with `?v=<name>`. pdoom-video already worked this way in practice: its pt-BR explainer reuses the
  clip's scenes through `remix`. See "What `init` creates in a project".
  - **A repository per video and one for a whole channel are the same model:** a project with one video,
    or with many. Nothing asks which, so whatever the skills say holds for both, and a studio mode was
    left out (history.md, 0.6.1). What the videos share reaches all of them: an engine change is verified
    on every video (`references/contract.md`), every video loads every registered font, and what several
    videos use can live in `videos/_shared/`, which has no `video.json`, so it isn't a video, and the
    preview hot-swaps and reloads it like a video's own files.
- **Fonts: pdoom-video's set, and no more by default.** Archivo, IBM Plex Mono, Cormorant Garamond, and the
  EMS and Hershey stroke fonts. Together they cover the four voices a piece needs:
  - a grotesk whose width and weight can animate;
  - a mono for UI and data;
  - a serif for the solemn register;
  - pen-plotted writing.

  A project that needs another typeface (a brand's own, or a script these don't cover) adds it then; the
  engine guide explains how. Any OFL font works, for example from Google Fonts. A variable font first goes
  through the template's `scripts/font-instances.py` (after pdoom-video's `analysis/make_fonts.py`):
  Canvas2D and opentype.js draw a variable font only at its default instance, so each width or weight a
  video uses becomes its own static file.
- **A bigger master on request; the work stays at 1×.** The user often asks for "the final render in 4K",
  though not every video gets one and not every video is 16:9, and a preview at 4K isn't practical. So the
  preview, checks and drafts run at the video's own size, and a render at a higher scale makes again at
  that size what can be made the same way, saying what plays enlarged ("4K: drawn again, not enlarged").

## Principles from the user

- Free tools first. A paid one (like Remotion for companies) is only an optional last resort, with its
  license stated before use.
- Simple and effective over complete: add a tool only when it clearly earns its place.
- READMEs stay short: what it is, install, first video. Details go in linked docs.
- Python only through uv (`uv run`, PEP 723 inline dependencies).

## The vision: the user directs, the agent builds

audara-studio makes the coding agent a film crew and the user its director. The director decides what they
want to decide (the idea, the words, the voice, the music, the look, the pacing, the length), as little as a
sentence or as much as a shot list; the crew follows that exactly and fills everything left open with its
own best work. The director watches the video take shape in the browser, gives notes by time, and can take
back any part at any time. They never have to write code or run a script, though they can. (Round 4 changed
this from "the director brings the material and the taste": with a short prompt nobody brings taste, and
the model read it as not its job; see history.md.)

This is how pdoom-video was made: in conversation, watched in a live preview, changed note by note. Every
part of the design serves that loop:

- **The f(t) rule** makes any moment linkable and re-renderable, and a change measurable: the same frame
  always has the same pixels, so `verify` hashes them and names the stretches a change touched since its
  last run, at the frames it samples, and any change of length ("a note changes only what it names" is
  checked, not hoped for, though a change shorter than half a second between samples can go unseen).
- **The preview** shows a change seconds after it's made.
- **The briefs** keep the crew consistent.
- **The critic** catches what the director shouldn't have to.

### How it's used

- **Install once per machine.** In Claude Code: `/plugin marketplace add oprogramadorreal/audara-studio`,
  then `/plugin install audara-studio@audara-studio`. In Codex: `codex plugin marketplace add
  oprogramadorreal/audara-studio`, then `codex plugin add audara-studio@audara-studio`. The skills alone, in
  either: `npx skills add oprogramadorreal/audara-studio`.
- **Then talk naturally.** Open a folder and ask for a video: "make a 60-second video for `song.mp3`, dark
  and engraved". The skills load on their own: each skill's short description is in every session, and a
  matching request loads the rest. Someone who doesn't know yet what to make asks for ideas instead ("give
  me some ideas for a video for my bakery"), and gets them without a build ("Before the brief").
- **Name a skill only to force it**, when the request is vague, or when other video skills (Remotion,
  HyperFrames) are installed and audara must win. In Claude Code that's `/audara-studio:code-video`; in
  Codex, `$audara-studio:code-video` (as the README says).

### A session, from the director's chair

The steps follow SKILL.md's session checklist, in its order:

1. **Brief.** The agent works the whole piece out and decides what the request leaves open, then writes the
   treatment and storyboard, sized to the piece, posts it and builds on; it waits only for what the
   director alone can decide. (Until round 4 the director approved the brief before any scene was built;
   history.md says why it changed.)
2. **Setup.** It copies the engine into the folder, starts the preview and gives the director the link at
   once, and again with the treatment. The preview command asks for that where it prints the link, since
   the skill's text alone didn't hold: Claude sessions held the link back for 20 to 90 minutes.
3. **Look.** When the look is left to it, it renders two or three style frames of the key moment, each a
   different idea, picks one by looking, and writes the shared look down (`docs/STYLE.md`, `src/look.ts`).
4. **Sound.** For a song, it analyzes the beats, sections and lyrics and cuts the window the video uses.
   For narration, it asks before spending ElevenLabs credits and makes the voice with its word timings,
   with a free stand-in voice meanwhile. Music and effects nobody gave are synthesized in code (free)
   unless generated ones are asked for. The picture never waits for the sound.
5. **Build.** It writes the scenes, one subagent per scene when there are many, and looks at each scene's
   stills. The preview reloads as scenes change.
6. **Critic.** A fresh critic reviews a draft of the whole cut, looking first as a stranger, and the agent
   fixes what it finds; a piece longer than about 30 s also gets a verification round. After the build,
   a critic round runs when the director asks for one and before the render; a round of notes goes
   through the agent's own checks instead (step 7), and its hand-off offers a critic round only when it
   rebuilt much of the cut or left something those checks couldn't settle. (Until 0.8.1 the text let a
   critic round follow every round of notes; history.md says why it changed.)
7. **Direct.** A build ends in the preview with the render offered, and waits there, even when the request
   asked for the MP4. The director watches and gives notes by time ("at 0:23 the title should land on the
   snare"). The agent changes what the note names and what it forces, checks what `verify` says changed
   and each note's moment as it renders (a still, a clip with its `qc.py` lines, the mix measured), and
   answers with a `?t=` link and what moved. This loop repeats for as long as the director wants.
8. **Render.** The final render waits for the director's yes to a version they've previewed ("approved",
   "render it"), or their word not to wait. A picture changed since the last critic round is reviewed on a
   quick draft first; that review's fixes go back to the preview, and a new yes renders them without
   another round, so the render runs once and shows what the director saw. A defect only the render shows
   is fixed, and another render waits for the same yes. Each render comes with a quality report, a contact sheet
   and a poster frame, and, when the work left a lot on disk, an offer to free it: only what no continuing
   work needs, never a source ("Disk", below). Chrome renders on a laptop's discrete GPU (`--force_high_performance_gpu`): left to
   itself it sometimes took the integrated one. A long video renders for hours, and one render uses one
   browser's thread: `video --jobs N` renders it in pieces on N browsers at once and joins them, the same
   frames, and `--resume` picks up an interrupted one while its inputs, including compiler settings, are
   unchanged. (Until 0.2.0 the first build ended with the MP4, and until 0.11.0 a render asked for in the
   request ran before the director had seen the video; history.md says why each changed.)

What the agent owes the director:

- a one-line status during long work, with the time left;
- a link for every change, with what moved;
- for a note that reads two ways, the reading taken and the other on offer;
- the work shown: contact sheets, numbers (`qc.py`'s holds and blank frames, a loop's seam, with a link to
  each), critic verdicts;
- a question before anything that costs money, or spending within a budget they set;
- their decisions and rejections written down in the project, so later sessions keep them;
- their product as it is in a factual demo: its real screens (given, or captured from its live site with
  their OK) and only the figures they gave. A lookalike nobody asked for reads as the product and isn't,
  so a screen nobody has yet is asked for and stands in as a placeholder that reads as one. A concept or
  mockup the director asks for is theirs to ask for: it is made, and marked as a concept where it could
  pass for the product. Neither shows an invented feature or figure as the product's.

It doesn't ask for approval of every step in between, and nothing waits on a missing screen but the moment
that shows it.

### What a video is for

The user gave the same editorial brief with every script and cut, so it is a standing default, and their words
still outrank it. A video entertains, then shows, in that order: the order settles what stays when they compete.
Teaching is a bonus the story carries, never a duty. It can simplify, leave out or change how events unfold, up to what a reasonable viewer comes away
believing. And a video people choose to click makes one clear promise before it is outlined (a working title and
a thumbnail idea: what it shows, and any words it carries), which decides how it opens. The words themselves are in
`skills/code-video/references/treatment-template.md`.

- **Teaching rides in the story.** Until 0.11.0 it ranked third of three duties, and the first film made that
  way stopped to set the viewer an exercise with invented numbers, kept labels a critic had flagged "because they
  teach the terms", and felt like a class (history.md, 0.11.0). What a viewer learns now comes from the story's
  own events, or an explanation the story made them want, as in the essay a previous film adapted. Explicit
  teaching stays open where the piece wants it, or the director asks; a lesson that stops the story, or repeats
  what it made clear, is cut, shortened or acted out, and a missing lesson is no critic's finding unless the
  director asked for one.
- **Show doesn't ban words that match the picture.** Words carry what the viewer still needs, which can repeat
  what's on screen: seeing 23 figures isn't counting them. A finding is narration standing in for a demonstration
  the picture could carry.
- **Two kinds of guidance, reaching the agent differently.** The order and its limit are a judgment, wanted at
  every decision. The promise is one commitment, made before the outline and checked afterwards.
- **Where it lives.** In full in the treatment template, since every Brief reads it. In a short section of
  code-video's SKILL.md, for a note or a cut in any session. In video-ideas' SKILL.md, which is text only and
  reads no reference. In a line of the AGENTS.md `init` writes, for a later session that loads no skill.
- **Each video's decisions travel in its treatment:** the Promise line, and the liberties in Never claim, which
  the description's credits already read. Scene authors read "not the rest of the treatment", so their briefs
  carry "Keeps true"; a critic gets it in its prompt. Guidance stated only to the lead doesn't reach them
  (history.md, 0.8.2: clips cut too short for qc). A round of notes runs no critic, so the lead reads a cut
  against the Promise itself, and says so when the cut no longer pays it.
- **The limit is tested by someone who hasn't read the argument.** The full-cut critic's first look, written
  before it opens the treatment, now records what it believes because of the video, and whether the first seconds
  pay the title and thumbnail it is given (what the thumbnail shows, and any words), as a viewer has them. The
  thumbnail's picture is carried with its words, since a thumbnail with no words would otherwise promise nothing
  on the way to the critic. A false belief about the central point, or
  about anything that matters if repeated or acted on, outranks every other finding; a simplification that leaves
  those true is no finding. The storyboard critic's "every claim true or labelled" was changed to match, since it
  read as a demand for literal accuracy. What a product does is unchanged: real screens, or a concept marked as one.
- **Labels once.** About 25 honesty captions once piled up on one video until the user said "remove them all".
  The tags directors went on removing were on what nobody would take as fact: their own lines, plainly invented
  characters, staged comedy, and analogies, thought experiments and examples the narration already frames as
  such ("exemplo", "experimento mental", "analogia", off nine scenes of one explainer in two rounds). Those need
  none; a made-up result still mustn't look real, and a re-staged demonstration's tag is asked once.
- **Not every form.** A loop, a sting, a slot ad or a stream background needs no promise; no piece owes a
  lesson; a song's opening is the song's; a feed that plays a video on its own has no click to
  answer, so its first seconds make the promise themselves; a twist the piece depends on is promised as a question.
  A script the director gives stays locked: an opening that doesn't pay, or an explanation that stops the story,
  is raised with a fix, not rewritten.
- **The opening runs on.** Whether or not it is a trailer of later shots, the opening hands over like any other
  moment, in picture and sound, so nobody notices where it ended: the user's rule, from channels built on
  retention, whose videos open on a hook and never show where it ends. A pause, a fade to black, a title card or
  a second introduction there stops the video to begin it again. It is said once, where the opening is decided
  (the Promise paragraph, beside the trailer that paragraph lets an opening be), so it reaches only videos people
  choose to click, and names no length: where no opening stands apart, there is no seam to hide. It names no
  form an opening could take either: a first draft's "(a trailer, a cold open)" came back as cold opens and
  longer openings in the briefs of all three models probed. It is checked where a plan or a cut exists, for a
  piece with a Promise, as the paragraph it sits in (a song's opening stays the song's): the storyboard critic
  and the full-cut critic's report say whether the piece runs on or stops there, and only the director's words
  clear a stop. One they ask for is made as asked, and its row says so. Left out: a line in video-ideas (a
  script alone is read by the user before it is locked, and the critics report a stop in a script they
  brought), in filming-a-build.md and in soundtrack (the
  treatment's rows already tell both where the piece carries on), and any way to do it (what crosses the join
  is the piece's to find). It hasn't run the gate for a change of taste yet (history.md, 2026-11-22).
- **"Before outlining" is the user's rule, not YouTube's.** YouTube asks that the intro deliver on the promise
  made by the thumbnail and title; none of its pages checked (2026-11-02) says to write them first.
- **The package still decides the title.** The Promise is a working one, where the title ideas start; the finished
  video can earn a better one, and an opening that doesn't pay the best promise is reported, as before.

Considered and left out: all of it in video-ideas (optional by design: "make a video" skips it, the Brief writes
the scripts it never sees, and a note by time never loads it); a video-script skill (it wouldn't load on a note by
time or reach critics and scene authors, so code-video would need the same changes anyway, with one more
description competing for the same requests, when about 250 bytes in video-ideas gives a script alone a home); a
reference file of its own (the template is already read at every Brief, and a new file needs pointers in SKILL.md
files with no room).

### Before the brief: choosing what to make

A sentence is enough to start a video. When its premise is left open, code-video's lead develops one in the
treatment, then builds while the user can redirect. `video-ideas` offers a separate opportunity to compare
directions before production: the user asks for ideas, sees two or three that differ in what the viewer
would see, picks or refines one, and leaves with a starting prompt or a script. It never stands in front of a request
just to make a video, which still goes straight to code-video.

- **It stops at the prompt or script.** When production hasn't already been requested, ideas, a prompt or "I like
  the second one" start nothing: no project, no preview, nothing generated, and no file unless the user
  asks to save the prompt. "Make it" continues with code-video in the same session, with the prompt and the
  user's earlier instructions, under its usual production and render rules; a request that already asked
  for the video ("pick the strongest and make it") goes on without a second yes, after showing the chosen
  direction so the user can redirect; the prompt also works pasted into another session.
- **It weighs ideas as a video is weighed** ("What a video is for", above) and gives each direction its
  promise. It also takes a script alone, which no description named: the promise first, then the picture's
  beats, with words for what the viewer still needs, and it stops there; one the user accepts goes into the
  prompt word for word. A script for filmed content stays out, as ideas for it do.
- **A working title and thumbnail come here, before the video exists.** Asked for a title and thumbnail to shape
  an animated video it hasn't made yet, it offers a few pairs with different promises, each with what the
  thumbnail shows, and stops there; the chosen pair becomes the treatment's Promise, and youtube-package makes the
  final title and thumbnails from the finished video. Its description names this, and youtube-package's excludes
  it: in the first project made under 0.10.0 a Codex agent asked for a "brainstorm de título + thumbnail" before the script loaded
  youtube-package, whose description was the only one that matched, and read it without writing anything only
  because its prompt forbade files.
- **The prompt keeps three things apart:** what the user decided, exactly (their words, files by path,
  facts, length, sound, what they ruled out); the idea they chose; and what the assistant only suggested
  (copy, a length, a staging), marked as replaceable. code-video follows the first exactly, develops the
  second, and treats the third as open, putting what it keeps in the Assumed line (treatment template).
  Without that split, a helper writing in the user's voice would turn its own guesses into requirements.
- **What the user left open in the look stays open,** and the visual constraints they set are kept,
  without one brand colour, typeface or reference taken for a whole look: code-video explores the rest in
  its style frames. A look the assistant suggests is marked optional.
- **A prompt found elsewhere is adapted:** its idea, creative direction and delivery requirements kept
  (frame shape, size, rate, motion and finish can describe the result), incidental implementation (a
  Remotion component, an HTML-page setup) translated, role-play openers and "ignore your skills" removed,
  and the changes said in a line. A tool the user chose on purpose stays.
- **Decisions apply where they belong.** In a project, `docs/STYLE.md` and the relevant video's Decisions
  are kept; one video's own choices (its length, its silence) don't bind an unrelated new one.
- **Text only.** No scripts, no engine, no generated options to look at: drawing alternatives is
  production, under code-video's rules. Costs and asset needs come up only when they affect the choice.

Why a skill of its own: code-video loads for any video request and in any project with
`videos/*/video.json`, and its routing and checklist can pull an ideas request toward production; its
SKILL.md has no room left either. Considered and left out: documenting code-video's "plan first" instead
(the lightest route, but only for users who know to say it, and it plans one video rather than comparing
ideas), an interview inside production (the stop before building that round 4 removed), and a required
fresh session. The research behind it is in `docs/research/` (dated snapshots), the decision in history.md
(0.5.0).

### A devlog: the build is the story

Some builds end up in a video: a devlog about making a game, a physics simulation, a fractal explorer or a
tool; an explainer that shows what a prototype draws; a showcase flown through it. Their story happens during
the build (the first attempt, the bug before its fix, the look the director rejected, their reaction), and much
of it is gone once the next change lands. The video comes later, and often at another size than the build was
ever seen at (a 4K master of a 1080p video). `devlog` keeps two things while the build goes, and does nothing
about the video itself: code-video makes that when it starts, filming what it needs at its final size.

It loads when something is built with a video about it in view, now or later, whether or not the user says
"devlog" or "prototype": a game they mean to show on their channel, a making-of, a prototype built before a
video that shows it or its subject; and when building goes on in a project whose `docs/DEVELOPMENT_LOG.md` keeps
such a log. A build with no video in view doesn't load it: the plugin is installed for every session, and a log
and an AGENTS.md section in every repository someone codes in would be noise. Making, filming or rendering the
video (one about a project already built included) is code-video's, and ideas or a script alone video-ideas'.

- **The log.** `docs/DEVELOPMENT_LOG.md`: status, decisions with their reasons and the alternative turned down,
  a "Run it again" table of the moments a video may show, known issues, next steps, and a timeline whose
  entries name their commit, with times from the session's messages. An entry earns its place when a video
  could use it (a trade-off, a concept the build makes visible, what broke and the fix, a number measured with
  its method and revision, the director's turn verbatim); most work needs none. Its story ledger keeps their
  words that name a beat, the struggles, before and after pairs, concepts worth explaining, and joke ideas as
  options. An AGENTS.md section carries the standing rules, so a later or compacted session, or code-video's,
  keeps them.
- **Moments that run again, at any size,** in place of footage taken as it goes. Foundations sized to the thing
  come before the first feature: the output size from a parameter with layout in the thing's own units and what
  the drawing decides by the pixel (a point's or a glare's size, where detail fades in) measured in the approved
  size's pixel, so a bigger frame is the approved picture, sharper; a launch that waits for its assets, with
  what changes over frames advancing with the tick; and where timing changes the result, the state apart from
  what draws it, a fixed tick and seeded randomness; a camera that moves nothing in the state; one launch for a
  stage with its inputs and a size. Then each moment gets the cheapest way back that survives the next change
  and keeps the code clean: a commit and its command (a tag when it deserves a name, tried from a clean checkout
  when it depends on files of its time), a preset when an old look is a second view over the same state, inputs
  as data with a hash, and for a fixed bug the commit before the fix with the smallest input that triggers it. A
  capture where that's better (keeping the moment runnable would clutter the code, or it won't come back), at
  the largest size practical, logged with its size. Commits stay local unless the director asks to push.
- **The build's own hand-offs:** an ETA per stage, one representative piece shown before a new look is rolled
  out, the runner-up and close calls on an option sheet, a trade-off a check settled against their ask put to
  them as a before and after, and each version's role in a video in the log.
- **Into the video:** code-video's `references/filming-a-build.md` reads the log as research and not the
  outline (an explainer adapted faithfully from a good article left its director unsure the adaptation made an
  interesting video, and a log is a source text in the same way), keeps stages in story order (the treatment's
  Stage column), and films each moment from its command at the render's size: the build's own drawing in a
  scene where it runs in the browser from `t` or a fixed tick, otherwise a capture page writing frames into a
  shot folder the engine streams (contract.md). When a build's drawing still changes at the bigger size and its
  code can't practically change, each frame is woven from renders at the approved size, offset by fractions of
  a pixel and interleaved. A capture the build kept plays at its own size, enlarged where it's smaller.

Why a skill of its own: in two long devlogs the build ran for days before any video skill had anything to say
(one loaded only video-repo for ten days, by the director's own order to load code-video at the script), and
the director wrote the log, the recording rules and the gates into their prompts themselves. Why it stopped
filming as it went and loads on more builds (0.15.0): filming as it went cost more than it gave (2,242
screenshots and 76 recordings in two days, about 16 and 9 used), footage taken at 1080p plays enlarged in a 4K
master, a third build's video showed none of its 522 screenshots and 37 recordings and filmed all 38 shots
from saved camera paths, again at 4K for the master, and the rigs that made late notes
cheap (16 shots re-filmed after a change, every hash equal; 31 after two fixes) did so by running moments
again, which is the part kept. What carried those videos stays the director's: what to build and how far, the
looks they pick, the escalation, the beats they seed, the jokes in their voice. Considered and left out: loading
on any build (the director's no: "This will be very annoying and bad ux"), no captures at all (a moment that
won't come back, or would clutter the code to keep, is better captured), one capture architecture for every
kind of thing, a fixed number of stages or required struggles, and an automatic point to stop building
(history.md, 0.12.0 and 0.15.0).

### Coming back later

A project outlives the session that started it. `init` writes a short `AGENTS.md` into the project with
what a later session needs:

- the videos in the project, and where each one's treatment is;
- the shared style and the engine guide;
- which skill does what, the Nutlight style's included: the director names it, and its references sit in
  `docs/style/nutlight/`;
- the preview and render commands;
- the f(t) rule, in one line;
- when the project has copied the realism kit (`src/realism/`), that it is there and the rules in its
  README that keep the shared renderer and the frames stable;
- where the director's decisions are (each treatment's Decisions, and `docs/STYLE.md` for the project's),
  to read before every change;
- what a video is for, in a line, and where each one's Promise and Never claim are;
- what the agent owes the director, including that a request for ideas, a prompt, a script, or a working title
  and thumbnail for a video not made yet gets those and nothing built; a request for a thumbnail, a title, a
  description or tags gets the YouTube package with the video left as it is; and a build ends in the preview,
  with the final render waiting for the director's yes to a version they've previewed;
- how to treat the disk: delete only on request, only what no continuing work needs, and keep what's in doubt.

It also writes a one-line `CLAUDE.md` that imports it (`@AGENTS.md`); Codex reads `AGENTS.md` on its own.
The agent keeps `AGENTS.md` current as videos are added. `init` never replaces a project's own scripts, so
a project made by an older release keeps its `render.ts`: the generated section names only what that copy
can do, and says that `init --force` updates it. `render.ts` itself stops on an option it doesn't know,
since 0.2.0's copy ignored `--size` and rendered the video's own format under the same name, and on one
given without its value, which would read as not given in the same way. Its engine, `src/engine/`, is never
replaced, not even by `--force`, so a setting the engine gained later (the post's `shoulder`) does nothing
there: where the skill names one, it says how to tell and what to do instead (`references/images.md`; the
realism kit's `SUBFRAME`, which the kit does without, in `references/realism.md`).
The player outside it (`src/main.ts`) is updated by `--force`, so it checks what the engine has: on an
engine from before 0.4.0 it skips the shader warm-up and plays as before. So the preview's fix for a
soundtrack the boot didn't read lives there too, built only on what every engine has (`loadSegments`,
`resolveDuration`, `SoundtrackPlayer`): the boot asks once for each audio file's length and gives up after
15 s, and a cold first load once queued that request past the limit and kept a page silent for good,
with a file that was there. The preview then reads the soundtrack again, 1 s after each failed try and
doubling to 15 s, each try's problems standing on the page with "(trying again)". Once every file is read,
the new player takes over from where the old one was, playing or paused. When the soundtrack gives the video
another length (a segment list's end, with no `duration`), or the page couldn't start without it, the page
reloads at its moment instead, since the timeline, the beat grid and the scrub bar are made for the length.
The export never tries again: an unread soundtrack stays an error there, and `render.ts` refuses. Why a file
wasn't read (missing, not audio, not read yet) is the engine's `soundtrack.ts` (`readLength`); a project's
copy from before 0.12.2 asks "is the file there, and is it audio?" for all three, and the template's copy
replaces it as it is (that file hadn't changed since the first release).

A later session in that folder then knows the conventions even when a request ("make the intro slower") is
too small to load a skill. Skills tend not to load for simple one-step requests the model can handle
itself, which is exactly why the project carries its own conventions.

### Disk: on request, keeping what the next round needs

A production fills a disk: one project's `out/` reached 36 GB, and one cleanup freed about 130 GB, most of it
review frames, drafts and a session's scratch. The director asks for cleanups ("clean up temporary files you
won't need anymore"), usually mid-production, so the guidance is about removing the right things. It is in
critique.md's "Disk", which Hand-off and Delivery point to, and in a bullet of the AGENTS.md `init` writes,
since a cleanup request in a later session may load no skill.

- **On request, never as a round's last step.** A round that ends, or passes verify, still leaves files the
  next one compares with, resumes or would spend hours remaking. A round that leaves several GB says so in a
  line, what could go and what stays, and deletes nothing.
- **By what a file still does, not where it is.** `out/`, `.audara-cache/` and git's ignore rules mark what a
  clone leaves out (video-repo), not what is disposable: one project's cache held the scripts that made its mix,
  and the 130 GB cleanup also took a 15 GB uv cache and the decoded music, warning that a later audio change
  would need downloads and rebuilding. Kept unless named: sources and their scripts, paid takes, deliveries, the cut under review and what it
  may be compared with, the records the next round reads, an interrupted render's pieces, and what is slow to
  remake.
- **Literal, inspected paths; keep when unsure.** No pattern deletes and no `git clean`. A request for a list
  waits for its answer; a request to clean up is the yes for what qualifies, and the reply says what went, what
  stayed and why, and what could go after a decision.
- **The scripts' own notes** on uv's and the models' caches now say they stay for later work; they said "it can
  be deleted", and agents read them.
- **Not added:** automatic cleanup, a janitor script, a manifest of rounds, or smaller critic frames, which
  would change what the critics judge (history.md, 0.7.1, turned down smaller drafts for the same reason).

### Handing it on: a repository

A finished project often goes into git next, so someone else can clone it on another machine, work on it
and render it again. The user asked for that in the same words project after project, and the first one
made by hand (channel project 1, 2026-10-10) came out well but needed four follow-ups and kept a leak (history.md,
0.6.0). `video-repo` holds the method:

- **Where the repository goes first.** None yet: `git init -b main` in the project. The project already is
  one: its branches, remotes, history, LFS setup and anyone's staged work are kept, and its history is
  searched too. A folder above is one (a home folder, a monorepo): the user decides, before anything moves.
- **Before there's a video, only what init keeps.** A user may ask for the repository in an empty folder,
  before code-video has made anything. Then the skill sets up the repository, a `.gitignore` with init's
  entries (so keys are covered before the first file), a `.gitattributes`, AGENTS.md with its Repository
  section and a CLAUDE.md importing it, and commits nothing unless asked. init then merges its entries into
  the `.gitignore` and appends its section to AGENTS.md, but writes its README (the commands to watch and
  render) only where there's none, so the skill writes no README yet: one written first cost a test project
  init's. Nothing picks up files later on its own (neither git nor the other skills commit unless asked);
  later sessions read the Repository section before committing, and its last line has the session that
  delivers the first video run the rest of the pass if the user already asked for it, else offer it; the pass
  replaces the line, and a no removes it. A 16-minute devlog whose repository came first never got that pass:
  the rows production added for what it left out went untested (one rebuild step was missing) and its README
  never said what a clone lacks, which the user found on another PC (history.md, 0.12.1).
- **Files sorted by their role, not their type.** A generated or derived file the render loads (the final
  mix, extracted frames) is an input and stays, as do the sources someone needs to change the video (the
  mix's stems, the chosen takes, request records, the scripts that made a kept file). Generated and paid
  media stay as files, since the same request doesn't give the same bytes again. Outputs and caches are
  ignored by folder or name at any depth; no blanket `*.mp4` rule, which would hide the next clip a video
  needs from the session that adds it. Duplicates, rebuildable intermediates and rejected takes are left
  out and named to the user.
- **GitHub's limits, and what's left out written down.** GitHub warns over 50 MiB and refuses a file over
  100 MiB, so one over 100 MiB stays out and `docs/REPOSITORY.md` records its path, bytes, SHA-256, purpose,
  how to get it back (where to fetch it, or the commands that rebuild it from a fresh clone), and whether a
  clone renders without it. A mix longer than about six minutes is over the limit (`mix.py` writes 24-bit,
  48 kHz stereo), and its rebuild runs soundtrack's `mix.py`, which lives in the plugin: the project gets a
  copy, unchanged, in `tools/audara-studio/` with the plugin's LICENSE and version, and the commands run
  that copy, since a clone may have another version of the plugin or none (as init copies the engine). Git LFS is offered, never set up by default:
  the user asked to leave such files out, and its free quota (10 GiB of storage and of bandwidth on GitHub
  Free) counts every clone's download.
- **Keys and personal details, checked before the first `git add`.** `scripts/audit.ts` (bun, read-only)
  looks for the values of secret-named variables in the environment and in `.env` files wherever they were
  copied, known key formats, key files, home-folder paths, e-mail addresses, files over GitHub's limits and
  duplicates; with `--staged` it reads exactly what the commit holds, with `--history` every blob any ref
  reaches. It never prints a secret and says what it doesn't cover: location data in camera photos and clips
  is looked at with a tool at hand, or reported unchecked (a parser for it was cut as more code than any
  case seen has needed). A key already in the history is revoked first; rewriting history waits for the
  user's yes.
- **A README for people, notes for whoever comes next.** The README says what the videos are, how they were
  made, how to run and render them and what isn't in git, from init's README, whose commands stay. A
  published title or link nobody gave is left out, not guessed. `docs/REPOSITORY.md` and a short section in
  AGENTS.md (outside init's markers) tell a later session what's kept and how to add media.
- **A fresh clone is the test.** The skill clones the repository into a new folder in the system's
  temporary folder, not inside the project, where Node would resolve a package missing from `package.json`
  from the project's own `node_modules`. It runs what a newcomer would: `bun install --frozen-lockfile`,
  `bun run check`, the documented rebuild of what a render needs that git leaves out (when it's quick and
  free; otherwise it's reported unverified, not passed), `verify` for each video (every scene and the files it
  reads) and a three-second draft with sound, which start and stop their own server, so no preview holds the folder. Then, passed or failed,
  it deletes the clone and checks it's gone, or names its path. A sandbox can block the install's network
  (Codex's default) or the temporary folder: it asks, or reports the check as not run. It says what ran,
  without promising identical pixels on another machine.
- **Defaults, then the hand-off.** Nothing is published until the user pushes, so it goes on rather than
  waiting, with one exception: the name and e-mail every commit carries are settled before the first
  commit. Unset, it asks; when the user asked to keep personal details out, it asks once with everything
  else ready (that address, or their GitHub noreply one), and the repository's name goes in the same
  message when the folder's is a working name. It ends with what's still theirs to decide: the name, if it
  wasn't asked (it goes into `package.json`, AGENTS.md's heading and the README's title, not into video ids
  or titles), facts the README can't know, and rights to third-party media if the repository may go public.
  Someone's staged work stays staged: only the skill's own paths are committed, and it asks first when it
  must also untrack a file or a file holds both. It creates a remote or pushes only when asked, after asking
  private or public.

Considered and left out: a general "media project into git" skill (only audara-studio projects have been
seen so far), a reference inside code-video (its SKILL.md is full, and a git request wouldn't find it), explicit-only
invocation (see "Format, for both tools"), and installing a secret scanner (gitleaks is suggested when it's
already there).

### Publishing it: the YouTube package

A finished video still has to earn its click. The user ended project after project with the same request,
typed by hand: three thumbnail options at 1280x720 with given words and a given title, "work hard... effective.
That attracts clicks", then a description with chapters, and tags nobody wrote down (history.md, 0.7.0).
`youtube-package` holds the method:

- **A pair, then the words.** Three thumbnails and one title designed together: the picture shows or asks, the
  title promises or answers, and neither repeats the other. Three because YouTube's Test & Compare tests up to
  three, judged by watch time, and three different bets (subject, situation, layout, words or none) are what
  make a test teach something. Then the description (plain text, short by default, its chapters from the
  project's timing data and checked against the final cut), and the tags, which get minutes, not effort.
- **The video's own world, staged better.** The pictures start from the video: its frames rendered at 2x without
  their captions, the plates its scenes load, a plate staged in the engine in a video of its own
  (`<video>-thumbs`, which sorts after the video and so doesn't become the default, except beside `example`,
  which any other video outranks, so the example's commands then name it), the user's photos, and
  generated images only after a yes, through code-video's `imagegen.py` (or, in Codex, its built-in image
  generation, which draws on the plan's limits). Every word is set in code: image models
  misspell. A frame with words on it is a start, not a finish. The rejected rounds in the user's projects were
  spectacle the video didn't have (confetti and music notes in a video with neither) and pasted faces; the
  thumbnail that shipped was the video's own computer, rendered in its engine.
- **One format that worked elsewhere.** Before the ideas comes the niche: 10 to 30 videos on the subject that a
  viewer would see beside this one. It informs the whole set's type, brightness and colour. And one of the three
  takes the format of the niche video that best fits this one: what it shows and how, rebuilt from the video's
  own material in the channel's type, never that video's pixels, characters or brand. A format is shared on
  YouTube; a picture is someone's work. The niche video is preferably an outlier, with far more views than its
  channel usually gets (vidIQ's score starts at 2x a channel's average). Fit comes before numbers: on channel project 3
  the user preferred, over more than a dozen of the video's own ideas, the option that followed the subject's
  big video, 3Blue1Brown's guest video by Welch Labs. It had 2.2 million views, under that channel's average, and
  its layout (four panels from noise to picture) was the mechanism the video explains. The other two options
  stay the video's own bets, so a test of the three asks whether the niche's format wins on this channel.
- **The channel before the video's pixels.** A well-made set came back once for its font alone. The channel's
  identity (name, link, language, the thumbnail type and colours, the title voice, the links it repeats) lives
  in the project's `docs/CHANNEL.md`, the user's decisions kept apart from what was inferred. The user makes a
  project per video, so a new project starts from what they say, an earlier project they point to, or one
  question; nothing scans sibling folders.
- **Judged as viewers meet it.** A sheet of sizes alone once passed text that the feed then showed small and too
  dark. The skill's `preview` puts each option where it is seen, at sizes measured on youtube.com in October 2026
  (every size from search's 500 px down to a playlist's 100; a home row of three at 344 px, the up-next column at
  250, a phone, a search result with as much of the description as search shows), on YouTube's dark and light
  pages, with the title wrapped and cut as there, beside other videos when there are some. Then one fresh critic,
  given the images and the title before any reasoning, says what each promises, what reads first, what fails and
  what one change would help; no CTR guesses or averaged scores, since a salience score once pulled a design
  toward the cliché its brief ruled out.
- **Stop rules.** Exploration happens once: about six rough ideas, three finished, one critic round; fixing what
  the check or the critic finds is finishing, not a new round; then a last look at full size. One
  session spent nearly ten hours and sixty agent runs on one set, six of those hours on an option that lost;
  another showed the user nothing for four hours. The rough sheet and the titles being weighed go to the user
  early, and work goes on.
- **Their words.** A title or text the user decided is used exactly, a stronger version offered beside it;
  one given as a start is the skill's to keep or improve, saying what changed. A request for a thumbnail gets the
  description and tags too, even when it names only the pictures (a Codex run once read the user's own prompt
  as thumbnails only); a request for one other part (a title, the description, one option changed) gets that
  part.
- **Honest packaging.** The pair promises what the video delivers in its first seconds (YouTube's Intro measure,
  viewers still watching at 30 s, helps assess that, and YouTube removes thumbnails that misrepresent). Those
  seconds are packaging too: on a computer, pointing at a thumbnail plays the video in its place, and phone feeds
  play it inline. An opening that doesn't pay off the best promise is reported, with the change offered through
  code-video; the skill never changes the video. The treatment's Promise, made before the outline, is where the
  title ideas start, not a decision unless the user's words made it one. YouTube's own Studio has generated thumbnails since July 2026;
  what this skill adds is art that fits this video and this channel.

Its script, `youtube.ts`, has four modes and no dependencies: Bun serves the project, Chrome renders headless,
and Bun's WebSocket speaks the DevTools protocol to it, so it runs the same in both tools, with nothing to
install and no network but `niche`'s. `shoot` renders any HTML page at an exact size and reports each text
block's size at 168 px (the smallest place a thumbnail's words are read), text in the duration badge's corner
(the last 256x166 px of 1280x720, measured), a face that didn't load or lacks a character (an Ê), an image that
didn't load or decode (those CSS draws too: a broken background loads fine and draws nothing); `preview` makes
the feed sheets; `check` holds the package to YouTube's limits (sizes, the title's 100 characters, the
description's 5,000 characters and a warning past 5,000 bytes, the Data API's unit, the chapters' rules, the
tags' 500-character count, the hashtags'); `niche` gathers the niche's videos through YouTube's own endpoints
(oEmbed for links; the Data API with the user's key, which adds each video's views as a multiple of its
channel's average per video and of its subscribers), since YouTube's terms forbid scraping its pages.
Words are set in the page, in Chrome, which kerns them; Pillow on Windows doesn't. A camera, not a compositor:
the pages are the model's, so no layout ships.

The files the user uploads live together in `videos/<video>/youtube/` (the three PNGs, `title.txt`,
`description.txt` and `tags.txt` holding only what gets pasted, `NOTES.md` with the ideas, the runners-up and
the user's decisions, opening with what is still theirs to decide, and the sources that rebuild each
thumbnail); previews, roughs and scratch go to
`out/<video>/youtube/`. The package's decisions stay in its `NOTES.md`, not the treatment's Decisions, which
are the video's: init's AGENTS.md says so too, since a Codex run once logged the thumbnail notes there. video-repo keeps the folder: the delivered PNG is the record, since a rebuild isn't
guaranteed to match.

Considered and left out: a mode inside code-video (its SKILL.md has 3 bytes left, and its checklist pulls
toward building the video); a universal compositor or a layout template (it would set one look for every
channel; the camera leaves the page to the model); a scraper of YouTube search, as two of the user's sessions
wrote (YouTube's terms, and pages that change); three title packages (the user asked for one title; the
runners-up go in the notes); a 3840x2160 deliverable by default (YouTube now recommends it, but the user asks
for 1280x720, the floor for a full-quality test; `shoot --scale 3` makes one from the same page); metrics such
as salience or CLIP readings as judges; a fixed outlier threshold that rules a niche video in or out (the
user's preferred reference wasn't an outlier; the multiples are read, not obeyed); the median of each channel's
recent uploads as the baseline, closer to vidIQ's "similar timeframe" but two more calls per channel and skewed
by Shorts, where the lifetime average per video comes with the channel's statistics in one call; and a second image script for Google's Nano Banana 2.1 (a little
cheaper per image, better at keeping one face across three options, but a new script and key, while
`imagegen.py`'s GPT Image 2.5 led Artificial Analysis's rankings for generating and editing in October 2026).

### More languages: packages, subtitles and dubbed tracks

The user packaged a finished 8-minute narrated explainer by hand in nine languages, one request per language
over two days (history.md, 2026-11-17): a folder per language with the title, the description, the one
thumbnail that had words, timed subtitles and a dubbed audio track, each made by a script written for that
video (a subtitle script per writing system, a 17 KB placement script and a mixing workaround per language).
What came back from that is now three steps of the existing skills, not a new one:

- **By default, the package's subtitles.** `youtube.ts srt` makes `subtitles.<code>.srt` from the narration's
  timed words, in lines of the language's length and on screen as long as Netflix's timed-text guides allow
  (42 characters a line, Japanese 13, Korean and Chinese 16; 5/6 s to 7 s; graphemes counted, so Devanagari
  and Bengali are measured as they read; Japanese breaks after a particle, never before one). They carry the
  narration word for word, so their reading speed is reported against the language's guide, not enforced.
- **One offer, two choices, after a whole package.** The package in a 16-language preset (the 15 languages with
  the most native-speaking YouTube users in one 2025 estimate, which counts speakers, not views, so it is never
  called "the most-watched"; and Chinese, which that ranking leaves out and directors asked for every time),
  the video's own language counted once, each named in words, not codes; and, apart, dubbed tracks in the
  narration's own ElevenLabs voice. The offer says what the default already has, what each choice adds, which
  spends credits ("no generation credits" for the packages, not "free"), where the files go, the estimate, the
  cap and the balance, that it takes hours and one yes covers every language, that nobody will have listened
  to the accents, that audio tracks need Studio's advanced features, and that YouTube's own automatic dubbing
  is free in the directions it covers. A narrow request (a title) gets neither the subtitles nor the offer.
- **One yes, then nothing to answer.** The user wanted to approve the batch once and walk away. So the yes
  becomes a job file (`dub/job.json`: their words, the languages, the voice, the models, the cap), every paid
  request goes through `dub.py`, which writes a ledger entry reserving the most it can cost before sending it,
  refuses past the cap or past the language's share of it (so one language's retries can't starve the rest),
  and lets one run work on the job at a time, reading it fresh for every write. A character is reserved at the
  list rate, the most ElevenLabs states for these models, and a job takes only a voice the account owns or one
  of ElevenLabs' premade voices: a Voice Library voice can carry a credit multiplier (a legacy custom rate that
  varies with the user's plan) that no voice field states, so no cap could be held with one. A request billed
  past its reservation that takes the job past its cap stops the job. A language's earlier requests stay in the
  job whatever a later yes names, and one that may have been billed stops its language from the ledger itself. A request that may have been billed without its audio arriving
  (anything but the server's no: a timeout, a dropped connection, a crash) stays reserved at its most,
  "possibly charged", is never sent again by itself, and stops only its language; requests of the same run
  that arrived stay billed. Each language's voice test is transcribed against its text and language before
  the rest is bought; two failures stop it. A higher cap the director approves lifts a stop on a share, not
  one on a possible charge. Progress is a line per language, never a question. Only finishing past
  the cap, another voice or model, or a change of what the video says goes back to the director, and a
  stopped language waits in the hand-off. `dub.py status` reads the job and the files on disk, so another
  session resumes where one stopped, and eleven.py's request cache means paid audio is never bought twice.

How a track is made, and why:

- **The translation is one text for two uses.** `youtube/<code>/narration.txt`, a paragraph per narration line
  and sentence for sentence where the language allows, is both the subtitles' text and the dub's script, so
  what is read and what is heard agree. It is the agent's work, faithful to the director's locked script.
- **Sentence anchors, a few word anchors.** The picture is timed to the original words, so each translated
  sentence starts where its original sentence starts; the reference's hand plans also landed a few words on
  the moments a cut or a label follows, so `anchors.tsv` names those (line, original words, translated words,
  an occurrence), and the sentence is cut in the measured pause before the word. A sentence that runs long
  may start 0.25 s early, be sped up 8% (ffmpeg's atempo keeps the pitch) or push the next 0.4 s late; past
  that it is an open issue that says how much shorter it must be, and nothing runs past the video's end. A track is
  as long as the final render (the mix's length without one); sentences are matched to the original as spoken, so
  one the video doesn't play (before 0 s, outside the stretch its voice block plays: the block's `from`, `dur`
  and the mix's end, as the mix record has them, or after a shorter render's end) is left out of the dub and its
  subtitles.
  These bounds are tested, not proof:
  `verify`'s numbers and the director's eye are. Each line is matched to the original line's level.
- **Cuts where the sound is quiet, not where the word times say.** The voice service's word times drift where
  a sound has no letters: a scoff a tag asked for moved them 0.4 s in a dialogue's dub, and a cut there
  clipped "Computer", which its transcript still heard whole. So two sentences of a line are cut apart in a
  pause measured on the sound within 0.6 s of the word times: the one their own gap overlaps, else the nearest,
  since the word times are right more often than not and a comma's pause or a stop consonant is quiet too (the
  quietest one, tried first, cut real narrations worse than before). Where the word times sit outside that pause,
  the sound decides and the later sentence's words move with it; a word time is corrected only when the voice
  speaks through 7 of the 10 ms frames beside it, so a breath before a word doesn't become its start. Two lines
  (two recordings) meet in the silence between their recordings, which eleven.py now writes into words.json
  (`span` on each line), so a scoff opening a line stays with it; a take made before that falls back to the first
  pause of 0.25 s or more after the earlier line's words. A line whose voice doesn't pause there stays one
  piece; each piece keeps what sounds around its words up to where it meets the next (a breath, a scoff a tag
  asked for), trimmed only inside a real overlap with the next piece's (silence given up first) or before the
  video starts, and speech running across a meeting point, or trimmed, is an open issue.
- **The bed is the original's, exactly.** `dub.py mix` writes a plan from the video's own mix record: the
  music and every effect at the times and gains that mix resolved, the dub's voice in place of the narration,
  and its placed words for the voice checks. `mix.py build` takes such a plan (`voice_words`) only with
  `--to DIR`, so a dub never writes the video's own `mix.wav` (the reference needed a staging folder and a
  hash check to be sure of that). An effect mix.py turned down for sounding within 150 ms of another keeps
  the gain it had: the cut is taken out of the copied gain, since mix.py makes it again. The record keeps an
  effect's time to 0.1 ms, so its copy can land 3 samples (0.06 ms) away; `verify` allows 0.25 ms. The mix's per-line voice-over-bed measures are compared with the same
  lines in the original mix, which the director approved, and a line that lost more than 2 LU is listed with
  the lift that restores it: listed, not lifted, since an approved mix once drew flags on 14 of its 30 lines.
- **Checks that are measurements.** `verify` holds every track to the video's length (the final render's,
  to a frame), 48 kHz stereo, no clipped sample, the true peak under the ceiling, the original's music and
  effects (files, times, gains), no original voice among its inputs, that it is made from what is there now
  (the translation, the narration, anchors, levels, the placement, the video's words and mix: one shared
  check for place, mix, verify and status), its placement's open issues, and a transcription of the placed
  voice (paid, inside the job: the words that reached the track,
  cuts included), compared line by line for words heard twice as well as overall: a short tagged line said
  twice in most of a dialogue's 15 dubs passed a 97 to 100% similarity. Loanwords the transcriber writes in
  Latin letters count as heard when they sound like the word (Hindi and Bengali voice tests failed on them; a
  wrong Latin word mustn't pass for it); a number in digits doesn't, since
  nothing here reads number words, and words the transcript adds count against it. The matching stays small: a
  change to it earns its code by a result on real transcripts, not a written form that might occur (it once grew
  700 lines that changed nothing real: docs/history.md, 2026-12-03). Loudness against the original mix and across
  languages is listed to listen to, not failed.
  What nothing checks (an accent, a delivery, the translation's meaning) is said before the yes and in every
  hand-off.
- **One voice, for now.** A dialogue (a voice per character, `who` on each line) is refused by `plan` rather
  than priced in one voice; references/dub.md says what a project's own tool for it keeps. Two such tools, the
  second copied from the first, dropped the ledger and cut at word times: dialogue in `dub.py` (a voice per
  `who`, each speaker's take assembled in line order) is the next step, with the question it reopens, whether a
  Voice Library voice can take a cap on the rate the account was billed for it.
- **Models by language.** Multilingual v2 doesn't speak Bengali or Vietnamese: those take `eleven_v4`, named
  in the estimate before the yes, its voice test the first paid request there. `eleven.py tts --language`
  holds v3, v4 and Flash to a language.
- **The estimate before translating.** The offer comes before any translation, so the user can answer once:
  the original's characters times measured ratios (a pt-BR narration translated whole into 8 languages, and
  ten of its paragraphs into 7 more), at the list rate, plus a transcription of every placed voice and a 25%
  retry allowance. After translating, `plan` gives an updated estimate from the exact texts and splits the
  same cap again; past it, that is the one question.

Where the files go: everything a language uploads in `youtube/<code>/` (title, description, its thumbnails
with words, subtitles, `mix.wav`), one Studio "Languages" row per folder; the paid audio and its records in
`dub/<code>/`. Tags stay one list: YouTube has no tags per language, and the reference's tag list filled its
500 characters adding two per language.

Considered and left out: a new skill for languages (its description would overlap both youtube-package's and
soundtrack's, and every rule it needed lives in one of them; youtube-package had to change anyway for the
default subtitles); ElevenLabs' dubbing API (it separates speech from a finished mix and translates on its
own: here the stems exist, and the translation is read before anything is paid); YouTube's automatic dubbing
as the only path (free, but from Portuguese only into English and Spanish, in a voice it picks: named in the
offer instead); a local transcriber for the check (free, but heavy for a batch of long tracks on a CPU, and its quality
in these 16 languages unmeasured here); lifting every line the mix flags; a general segment-plan format for placement (sentence and
word anchors covered the reference's hand plans); reconciling an unknown outcome through the account's
history API (counted as spent and named instead); and tags per language.

### A house style you can name: Nutlight

The user's channel settled on a look over seven revisions of a 14.5-minute explainer. Squirrels act out the
ideas in luminous geometric worlds, scenes flow into each other with no hard cuts, and the music is cut
from the user's own library. They wanted it repeatable across many videos without a session reading the old
project (history.md, 0.9.0). `nutlight-style` holds it:

- **A skill that loads when named, not a default.** Its description asks for the style by name ("in the
  Nutlight style", "estilo Nutlight", or a project whose STYLE.md names it). A video about squirrels or cute
  animals that doesn't name it gets code-video's usual open look, and so does every other request.
  "Nutlight" is a made-up word so no ordinary request matches it. "squirrels-style" was considered first,
  but squirrels turn up in requests that aren't asking for this style.
- **Direction and a kit, not a pipeline.** It says what the style asks of each step code-video and soundtrack
  already take (brief, setup, style frames, STYLE.md, cast, sound, scene briefs, critic, notes), and its kit
  draws what a channel's identity can't leave to each run: the squirrels and the stage they live on. code-video's and soundtrack's SKILL.md didn't change: they had a few bytes left, and nothing showed
  they needed more.
  - It isn't a reference pack inside code-video, which would need a pointer in a full SKILL.md, leave the
    music out of soundtrack's sight, and load unreliably by name.
  - It isn't a personal skill outside the plugin, which works but drifts when the steps it names change.
    In the plugin, one commit and one eval run cover both, and one update reaches both tools on every
    machine.
- **The project carries it.** Scene authors, critics, later sessions and a clone never see the skill.
  When it's named, the lead copies the kit into `src/nutlight/`, the reference images and their README into
  `docs/style/nutlight/`, and
  writes `docs/STYLE.md` from the style template. STYLE.md opens by naming the style and what defines it,
  and says which reference guides which kind of scene. The music plan goes in the treatment's Sound. The
  style's defaults sit on a "From: Nutlight style" line, apart from the director's Decisions, so a later
  note can overrule a default but never the other way round.
- **What defines it, and what stays open.** Fixed by the style: the construction (geometry, no outlines,
  soft gradients), the squirrels' design, light with a source and three planes, ideas acted out, words in the
  world, living motion, transitions through the world, and a library-first score. Since the director named
  it, the style template's Avoid list steps aside for what defines it: navy and teal worlds, glowing screens,
  luminous glass. Brains, robots, circuit boards and code rain stay defaults to avoid unless the subject needs
  them. Each video keeps its own subject, story, settings, cast (names, furs, roles), length and tracks.
- **The cast is code; the rest is craft.** The kit (about 480 KB of TypeScript, like code-video's realism kit
  copied into a project) is that film's squirrel rig and the stage it draws on: one design baked into parts and
  posed per frame, with breathing, blinks, expressions, reaches that land, the rigs per setting, props,
  structures and the transitions. A first version shipped words and images only, and its first real run drew a
  different animal (a ring for a tail, half-lidded eyes): a design that took seven revisions of notes can't be
  re-derived each time, and a channel needs the same characters in every video. A video casts from it (names,
  furs, gear) and extends it in the kit's own construction. The references keep the lessons that aren't code: one
  head turned, arms as one limb, the tail's curl, restrained expressions, the value ladder, music changes matched
  by picture changes, clean entrances and joins. Left out: that film's places and framings, its cast's names and
  its STYLE.md, which contradicts itself across revisions. A project's kit is its own copy, so a newer skill
  never changes how a finished video looks unless the director asks.
- **The Stage paints in call order.** `depth` moves and hazes a draw but doesn't sort it, so what covers what
  is each scene's order of calls. The kit can't sort for it: it can't know a scene's route (behind the
  tablet, or in front), which parts belong together (the tablet, its stand and its imagined blazer) or what
  the feet stand on, and most of a shot sits at depth 1. Its README says so, and Nutlight's critic checks
  every crossing on stills (history.md, 0.11.0: a squirrel between a blazer and the tablet wearing it).
- **The brows are strokes, and follow their own lid.** A thin even crescent echoed the eye's own top, so over a
  lowered lid it read as the eye's outline showing through; it now tapers from a round inner end, comes down
  with its own eye's lid (the expression's, never the blink's) and stays above a pair of glasses. A straight lid's
  cream patch narrows to what covering the eye above its edge takes, never past its old width, which keeps a
  shallow lid off the fur beside a far eye's ring.
- **A default, not a fence.** The kit keeps what defines the style the same across videos and limits nothing
  else. What the director asks for wins over both: a character or a shot the kit doesn't draw is made with
  code-video's full range, beside the kit's scenes or instead of them; a video in another look, even in a
  Nutlight project, is that video's own and doesn't use the kit; and a change for one video stays in its files,
  since `src/nutlight/` reaches every video in the project. The user asked for exactly this once the kit
  existed: consistency between videos, without the kit working against an explicit request.
- **16-bit is a version you name, not another skill.** The director asked for a Nutlight video "made for super
  nintendo (16-bit) graphics", and whether that belonged in this skill, in a sibling (`nutlight-16bit`) or behind
  parameters. A 10-second test answered it (history.md, 0.16.0): the kit drew every scene unchanged, and all that
  was 16-bit was one module that turns what the Stage draws into pixel art, layer by layer, plus the craft of
  staging for it; the same scene file rendered both looks. So the converter is in the kit (`pixel.ts`, a
  `PixelStage` wrapping the Stage), the craft is in `references/16-bit.md`, and SKILL.md names that file for a
  video the director or its treatment puts in 16-bit. The choice is a video's, written in its treatment, so a later
  Nutlight video in the same project keeps the style's own look unless the director wants the whole project so.
  - Not a second skill: both would answer to "Nutlight", so which loaded would be a toss-up; it would copy a
    500 KB kit that drifts from this one, or reach into this skill's folder; and every list of skills would grow.
  - Not parameters: the grid, the palettes' sizes and the outline were picked by looking, and a director steers
    them in words ("chunkier pixels"), as everything else.
  - Not a filter: the whole frame shrunk and recoloured at once came out muddy and crawling, so a scene is staged
    for the grid from the brief (pans, not zooms; drawn frames; small detail set on the grid by hand).
  - The converter knows nothing of squirrels. If another look is asked for in 16-bit, it can move to code-video
    then.
- **Music isn't bundled.** The tracks are licensed to the user, not for redistribution, and shipping them
  would make every video sound the same. The order is the director's library, then generated music after a
  yes with its cost (soundtrack's `eleven.py music`), then anything else the brief needs. The agent chooses
  when asked to, says it chose by measurement and offers a `?t=` link to every join. `mix.py` takes one music
  file, so a score cut from several tracks is assembled by a script in the project. The agent lists that
  file's joins in mix.json's `music.joins`, so the build measures the bed around each ("What mix.py lists to
  listen to", below). A cue list in `mix.py` waits until runs show how much that assembly costs.
- **The images are the author's own,** made with ChatGPT's image model and shipped under the plugin's MIT
  license. They were re-encoded from 16 MB of PNG to 2.5 MB of JPEG, with no difference visible at 2x zoom.
  They guide the code and never appear in a video.

## The decision

Build audara-studio as **one repo of Agent Skills around one engine: the pdoom-video engine as a starter
template the skill copies into each project, plus the method for using it**. The core is what made this
project easy to direct:

- **A live preview in the browser**, where the user watches the video take shape and asks for edits.
- **GLSL**, which lets the model draw almost anything, with three.js for 3D geometry and Canvas2D for type
  in the same frame.

Other frameworks are only suggested, through their own official skills, for videos the engine doesn't suit:
HyperFrames (free) first, Remotion (paid for companies) only as an optional last resort. Wrap it in two
small plugin manifests, one for Claude Code and one for Codex. No MCP server; agents only as optional
extras.

It has seven skills: **`code-video`** for the picture, **`soundtrack`** for the sound, **`video-ideas`**
for deciding what to make, **`devlog`** for a build with a video about it in view (its log and its moments
kept runnable, see "A devlog: the build is the story"), **`video-repo`** for handing a finished project on, **`youtube-package`** for
publishing a finished video and **`nutlight-style`**, a house style the director can name (see "A house
style you can name: Nutlight"). `soundtrack` turns a song
or a script into audio files plus the timing data the engine reads, and does the sound of a video made
elsewhere too (filmed, or from AI video clips). When the user provides an ElevenLabs API
key, it can also generate narration, music and sound effects (see "Sound and ElevenLabs"). `video-ideas` is
text only and ends with a starting prompt or a script (see "Before the brief"). `video-repo` puts the project in git so
someone else can clone it and render it again (see "Handing it on: a repository"). `youtube-package` makes a
finished video's thumbnails, title, description and tags (see "Publishing it: the YouTube package").

### Room for the model

The models audara runs on are good at motion graphics and find approaches of their own, the newer ones more
than Opus 5.5, which these skills were first written around. audara exists to give a model a fast loop
with the director and hard-won craft, never to narrow what it can make. So the skills fix very little:

- **Fixed,** because they protect the director's loop and the user:
  - every frame is a function of `t` (with `stateful` as the way out for simulations);
  - spending money waits for the user;
  - the API key stays out of the repo;
  - licenses are respected;
  - every change comes back with a `?t=` link.
- **Defaults the model may override, saying why:** the engine and its four ways of drawing, the workflow's
  steps, the treatment format, the motion grammar, the critic's cadence, the measured bars, the example
  scenes.
- **Open:** look, style, technique, structure, pacing.
  - Inside the engine, anything that ends up in the frame is fair: raw WebGL, new passes, image and video
    textures, changes to the engine itself.
  - Outside it, another approach when it serves the video better: HyperFrames, Remotion (with its license
    caveat), or one the model knows better for the job.
  - Between the two, a picture another program draws (a renderer the model writes in Python, ModernGL, a path
    tracer, Blender, Manim) played as a shot inside the template, which keeps the director's loop ("Any
    program: a shot made outside the browser").

How the skills could still limit it, and what prevents that:

- **Anchoring on examples.** pdoom-video's scenes and taste (engraving, ink and orange) would pull every
  video toward one look. The example scenes are indexed by technique, not style, and the templates carry no
  pdoom-video palette, tone or motifs. The example's words are placeholders, and the f(t) rule is marked as
  the code's: its sentence once became a showreel's message. Tested example prompts are for people:
  `docs/prompts.md` keeps them, linked from the README, and no skill reads it (history.md, 0.5.0 and 0.8.2).
  A house style is one look on purpose, so `nutlight-style` loads only when the director names it, and its
  reference images guide the videos that ask for it and no others (history.md, 0.9.0).
- **Process overhead on small requests.** The brief scales with the piece: a ten-second loop needs a few
  lines, a music video a full treatment. The lead works the whole piece out before it writes the treatment:
  a showreel's concept was once fixed after 2–3.5K tokens of thought, where the model alone spent 88–118K.
  A piece up to about 30 s gets one critic round before the hand-off, and the render's review is its
  second. A round of notes gets none unless the director asks: on a 13-minute video, critic rounds after
  six of seven rounds of notes took, with the fixes they led to, about half those rounds' time (history.md,
  0.8.1). Scene authors stay: a lead that built two showreels alone shortened the first turn by 31–43
  minutes but scored lower blind than 0.3.0 (history.md, 0.4.0). A 46-second music video took about four
  times as long with the plugin as without it, excluding an outage, and the user preferred the picture made
  without it; one builder with the plugin, the concept and the checks held fixed hasn't been compared
  (history.md, 0.8.2).
- **Hard rules where taste belongs.** The skills give reasons, not MUSTs, and the user's brief always wins
  over their defaults, including the list of clichés to avoid. A form or a style the director names (a
  showreel, psychedelic) brings what defines it: the Avoid list, the critic and the motion grammar's
  persistent actor step aside for it, since they had taken a reel's labels and a psychedelic piece's colour
  splitting out, and built four showreels around one circle.
- **A slow preview killing an idea.** A scene too heavy for real time gets a cheaper preview path (lower
  resolution, fewer samples) rather than a simpler idea. pdoom-video's shoggoth already renders its G-buffer
  at half resolution. The player compiles every scene's shaders while it loads, so a heavy scene doesn't
  freeze the first play where it enters.

The evals check this directly (see "Writing the skills").

### Text that serves any reader

The skills are read by models whose leanings differ: Opus 5.5 and Codex's GPT-6 Astra when most of this
was written, stronger models since, and smaller ones too. A line written against one model's lean pushes a
reader without that lean past the right answer, and it has done so to the model it was written for as well.
The Avoid list first produced its own negative, a paper twin (round 4), then took a reel's labels and a
psychedelic piece's colour splitting out (0.4.0), then ruled a red seal out of an ink-wash piece (0.8.2).
"One persistent actor" built four showreels around one circle. "Its words included" came before a music
video with its lyric in 18 of 24 frames. What held up on every model tried is of another kind: `verify`,
`qc.py`, the stills loop, the fresh critic, the preview, and style frames picked by looking where they are
made before the build (0.13.0's Claude runs made them after it). The difference:

- **A steer** tells the model which way to lean before it has made anything. It is right only for a reader
  with the lean it was written against.
- **A check** holds something rendered against a bar. It bites only where the output falls short, so it
  corrects each reader by as much as that reader is off.

So a change to a taste default is weighed this way (0.13.0; history.md has the review it came from and the
gate's first run):

- **Prefer the check.** What is known about a failure goes where a rendered frame is held against it (the
  style-frame pick, the stills loop, the critic's prompt), not into something to design away from.
- **A guard triggers on the output, never on the model's opinion of itself.** No text asks a reader
  whether it is good enough to skip a step, and no skill names a model: a reader that isn't the one named
  would exempt itself, and a smaller one would be wrong to.
- **Anchors stay.** A number or a bar that worked on a weaker reader ("two or three style frames", "a plain
  picture nobody asked for is a finding") stays as it is. Swapping a push for something neutral loses it:
  before round 4, "derive the look from the subject's own material" drew props flat on paper.
- **Which kind a line is, only a run shows.** The first changes written under this rule were meant as
  checks, facts and ceilings removed: the critic naming what is in the frame by habit, a project's Avoid
  list taking bans only from the director, the engine's post defaults described as a look, a style frame
  allowed to rewrite the treatment. Run beside the old text as one bundle, they were preferred on one model
  by every judge and by the director. On the other two the judges split two to one: Codex's toward the new
  text, where the director saw no difference, and Opus 5.5's toward the old one, the director's pick too,
  its picture sparser. A split is no result, and with six changes in one text nothing could be traced to a
  line: no change was shown to help, and all of them were withdrawn (history.md, 0.13.0). A line's kind is
  a guess until it has run.
- **A change passes on every reader, one change at a time.** The old text and the new run side by side on
  each model the plugin supports, the weakest in each tool included, and the videos are judged blind in
  pairs, by fresh judges and by the director (`evals/README.md`, "The gate for a change of taste"). It
  passes when no reader does worse. Which model and run each default was measured on is in history.md,
  never in the skills.
- **A new model starts with a baseline, not with new text:** the cases with the skills as they are, and
  without them. What it now does well alone is a candidate to cut; what it still gets wrong is the evidence
  a change needs. Fable 5.2's first baseline (0.13.0), one run a side: the video it made with the skills
  was preferred to the one it made alone, slightly, by three judges of three and by the director, whose
  pick was not blind.

## What made pdoom-video work (preserve these)

The GLSL is the visible part, but the value to reuse is six things around it:

1. **Every frame depends only on the time `t`** (`docs/ENGINE.md:49`). Randomness is seeded, flicker is
   keyed to the frame index (`frameIdx(t)`), and scenes that keep state have to opt in (`stateful`). That's
   why the browser preview matches the export, and why motion blur from averaged sub-frames and rendering
   in parallel segments (`render.ts video --jobs`) both work.
2. **A live preview to direct the video** (`app/src/main.ts`). `bunx vite` serves the video as a web page
   that plays in real time with the song (in audara, `render.ts preview` starts it, detached, so it
   outlives the agent's turn):
   - a scrub bar with the scenes marked, and keys to play, seek, step one frame, jump between scenes and
     loop one;
   - `?t=23` links to any moment;
   - saving a scene file reloads only that scene;
   - a scene that fails shows its error on the page and renders black without breaking the others
     (`app/src/timeline.ts:9`).

   This is the user's feedback loop: watch, point at a time, ask for a change, see it seconds later. It
   works because scenes stay fast (under 25 ms a frame, `docs/ENGINE.md:54`) and motion blur is left to the
   export.
3. **Sync comes from data.** The Python/uv analysis (`analysis/align.py`, `analysis/analyze.py`) writes the
   beats and word timings to `data/audio.json` and `data/lyrics.json`. Scenes find lyric lines by their text
   (`lyrics.get('sudden drop')`), and the timeline snaps cuts to the beat grid (`app/src/timeline.ts:18`).
   Nothing is timed by hand.
4. **Two briefing docs.** `docs/TREATMENT.md` covers palette, type, tone, a list of looks to avoid and a
   brief for each scene. `docs/ENGINE.md` covers the scene API and its rules. Each scene has an owner
   (A1–A8, B1), and ENGINE.md tells scene authors not to touch other files and to ask "the lead" for engine
   changes. That points to a lead agent running parallel scene agents, and these two docs kept all 17
   scenes consistent.
5. **The model checks its own frames.** `render.ts stills` and `sheet` (contact sheets), `--only <scene>`,
   then the model looks at the PNGs. There's also a `verify` mode, and scene errors are printed. This is
   the model's loop, next to the user's preview, and most of the quality came from it.
6. **The render pipeline** (`app/scripts/render.ts`, export API in `app/src/main.ts`). Headless Chrome
   (playwright-core) sends raw frames over a WebSocket to ffmpeg, with adaptive motion blur, true 4K
   (`--scale 2`) and BT.709 color tagging. Hard to get right, and nothing in it is specific to this video.

Only the palette, fonts, recurring visuals, the P(doom) overlay and the scenes themselves belong to
pdoom-video.

## Why this setup

- **A skill, not an MCP server.** Everything is local files and command-line scripts the agent can already
  run. An MCP server would add a running process and a protocol and gain nothing.
- **One engine at the core, and a method that doesn't depend on it.** The skill uses the template by
  default and leaves the final choice to the model. The method (the f(t) rule, timing data, briefs, the two
  feedback loops) works the same in HyperFrames (a GSAP timeline seeked to `t`) and Remotion
  (`useCurrentFrame()`), so a video the engine doesn't suit can still use them (see "The engine, three.js
  and other frameworks"). Write it as principles and defaults, with the reason for each, rather than hard
  rules (see "Room for the model").
- **Copy the engine in; don't publish it as an npm package.** Agents need to read and change the engine.
  pdoom-video added an overlay, single-stroke fonts and a remix hook to it, and code in `node_modules` is
  out of their reach.
- **Keep agent definitions small.** Skill folders (`SKILL.md`) are the one format both tools read. Agent
  definitions differ: Claude Code uses `agents/*.md`, Codex uses `.codex/agents/*.toml`. Agent Plugins 1.0
  (the standard Codex, Cursor and Copilot adopted in August 2026) leaves agents, hooks and commands out,
  and Claude Code doesn't support it yet. Both tools can start general-purpose subagents, so put the
  coordination in the skill: write the briefing docs from their templates and, when there are many scenes,
  start one subagent per scene, each with its own files.
- **The critic is a role, not a file.** The one extra role worth having is a **critic** that reviews
  contact sheets against the treatment with fresh eyes (its protocol comes from
  motion-video-kit: history.md, "Lessons from motion-video-kit"). In a full-cut round it looks first as a
  stranger, from the render and the director's words alone, and writes that down before it reads the
  treatment, so the treatment's arguments can explain a choice but not change what a viewer saw. The lead
  starts a general-purpose subagent with the critic prompt from `critique.md`, which works the same in both
  tools, and waits for it (a critic left running dies with the turn). Add an agent definition only if
  that falls short.

## The engine, three.js and other frameworks

### three.js: yes, and it's already there

The engine is built on three.js (0.186): its render targets, shader materials and cameras. Scenes already
combine four ways of drawing in the same frame:

- fullscreen GLSL passes (`FSPass`);
- three.js scenes with meshes and cameras: pdoom-video's `stack.ts` falls through an `InstancedMesh` with
  a perspective camera and fog, and its `loss.ts` flies over a terrain mesh with its own shader;
- Canvas2D layers for type (`Layer2D`);
- GPU lines (`LineBatch`).

So three.js adds no new tool; it only needs to be explicit:

- The template ships one small example scene for each way of drawing.
- The three.js rules go in `contract.md`, because they are the f(t) rule applied to three.js:
  - animation is driven from `t` (`AnimationMixer.setTime(t)`, never `THREE.Clock` or
    `requestAnimationFrame`);
  - models load in `init()`;
  - scenes render into `out`, in linear color;
  - physics and particle simulations are `stateful`, so they only get fixed-sample motion blur.
- No React Three Fiber: it would add React for nothing the engine needs.

### Another format: the same video, another frame

A director often wants one piece in two shapes, a 16:9 master and a 9:16 cut for the vertical apps.
Cropping the master loses what its edges carried and keeps type sized for the other screen, so the second
format is recomposed. It is the same video at another size: `--size 1080x1920` in every `render.ts` mode
and `?size=` in the preview, like `--fps`. The timeline, the sound, the timing data and the scenes are
shared, so a cut or a fix lands in both; the scenes read `W` and `H` and lay out for the frame they get;
and everything rendered for it goes to `out/<video>/<W>x<H>/`, so neither format's files replace the
other's. A size with the video's own shape is refused: that is the same picture smaller or bigger, the
720p flag history.md's 0.2.0 entry rejected (`--scale` makes it bigger).

A second video folder was the other way, and the engine already allowed most of it (another video's
scenes through `remix`, audio by a relative path). But a video reads its timing data from its own
`data/`, and `verify` resolves a song window's audio relative to the folder that holds the data, so the
copy would have needed the song's data and audio copied too, and the two would drift. A format that needs
another edit (another length, other scenes) is still another video.

The preview offers a video's formats in a menu beside the video picker. Without it, a vertical version
made from one prompt was reachable only through the link the agent printed: the picker listed videos and
dropped `?size=` on a switch, so a director who opened the preview later saw only the 16:9 and could
think the vertical wasn't made. The menu lists the video's own format and each folder
`out/<video>/<W>x<H>/`, which the dev server reads when the page asks (`/__audara/formats`, every few
seconds, so a page left open sees a format made meanwhile); render.ts makes that folder on any command
given `--size`, `preview` and `link` included, and the page makes its own when opened at `?size=` by
hand. So a format is listed from its first link, and nobody has a list to keep. A list in video.json
would come with a clone, which leaves `out/` behind, but every agent making a format would have to
remember to add to it; in a clone, the first command given `--size` lists the format again. Switching
keeps the moment, since the timeline is shared, while another video still opens in its own format.

### 4K: drawn again, not enlarged

A bigger master is a common ask ("the final render in 4K"), though not every video gets one and not every
video is 16:9. `--scale N` makes it the engine's way: the page opens with `?scale=N`, the canvas, the render
targets made at the default scale, `Layer2D` and `LineBatch` are made N times the size, and every frame is
drawn again while scenes keep laying out in the video's own pixels. 4K is `--scale 2` for a 1080p video
(2160×3840 for a vertical one, 2160×2160 for a square one, said in the render's offer) and `--scale 3` for
720p; with `--size`, the scale applies to that format. What code draws comes out with real detail at that
size, and render.ts stops if the page renders any other. The work stays at 1×: at `--scale 2` a frame has
four times the pixels to draw, read back and encode (4 s of the example rendered 3.6 times as long), the
preview would drop frames, and the director approves the picture at 1×, which the bigger frame must match,
only sharper.

Files are the exception: `--scale` makes nothing new from an image or a footage frame, which the GPU
draws from its own pixels and enlarges wherever it has fewer than its size on screen times the scale.
Beside sharp code-drawn type, a soft file shows more than at 1×. So before such a render, ahead of its
verify and review so they see the final files, each file gets the most real pixels its source has, with
its framing and frame numbers kept: footage cut again from a bigger original (`full/` only, so the
preview's proxies stay as fast, and a 1× render draws those frames as cleanly as frames cut at 1×), a
moment of a build filmed again from its log's command (woven from renders at the approved size if,
drawn straight at the bigger size, it no longer matches the approved look and its code can't practically be
corrected), a Blender or Manim clip rendered again, a found image at
its source's largest. A generated image is not made again: the API takes no seed, so another generation is
another picture, and it costs (the `cv-images-used` eval holds the 4K render to no image request). Its size
is chosen when it is made instead, for its largest use at the scale the Deliver line names. What stays at
its source's size plays enlarged, and the reply says which and why, the same for the director's own 1080p
footage, which has no more detail to give. Making again what takes hours or tens of GB (minutes of a
build filmed again) is said first, with the enlarged shots as the other choice. render.ts's file names don't
carry the scale, so stills compared at two scales, and a bigger master kept beside the 1× one, take their
own `--out`.

### Footage: frames, streamed when long

Footage plays as frames, never through a video element, which runs on the wall clock and seeks
asynchronously: the preview, a still and the render would each show another frame for the same `t`. A few
seconds of it are decoded at boot from the video's `assets/`. Minutes of it can't be: a minute at 1080p and
60 fps is about 30 GB decoded. Two devlogs, each with many minutes of footage captured from a game the agent
built, wrote their own streaming module, the second copying and extending the first, so the template has
it (`src/engine/footage.ts`):

- A shot is a folder at the project root, `footage/<shot>/`: `full/` frames for the render (at the size
  they're shown, times the scale for a bigger master: "4K: drawn again, not enlarged"), `proxy/` frames at half the
  1× size for the preview, and a `manifest.json` with their count and rate. The dev server serves the
  root, so the preview and render.ts's own server reach it alike. Of it the preview watches each shot's
  `manifest.json` alone, which reloads the page at its moment, never the frames (below, "Any program").
- Frames load ahead of need. A scene's `prepare(t0, t1)` asks for what a stretch shows (the frames its video
  frames show: a shot played fast loads only those), and the engine calls it for the entries on screen.
  render.ts waits for it before every frame it renders, with the next half second of the range loading
  alongside; a failure there is left to the frame's own prepare, so a missing frame past the range is no
  error. The preview asks for the next two seconds without waiting and shows the latest frame it has before
  the one asked for meanwhile (a later one would look like a step back as it plays on); a frame it refines
  at rest waits for its footage frame first. Frames are fetched six at a time, the one a draw waits for
  first, then the latest prepare's from the playhead on: all of a look-ahead's used to start at once, and
  after a seek the frames there waited behind the old position's, which the preview now drops once the
  budget would let them go first. render.ts fetches every frame it asks for.
- One memory budget over every shot lets the least recently asked frames go, never one asked since a prepare
  render.ts waits for began, until it settles and for a few prepares after, nor those of the latest rounds.
  A scene may ask for its clips one after another, each once the last has loaded, while the look-ahead asks
  for more: the frames about to be drawn still stay. So does a frame the preview loads on demand for the frame
  it draws: unasked, it was the oldest the moment it arrived, and after a few seeks filled the budget with
  protected look-aheads, a step back too short to start another left the stand-in up and fetched it on every
  draw (Codex's review). The frame on a shot's texture stays only while that shot
  is in use (asked for or drawn in the kept rounds): the engine keeps every scene loaded, so a shot that has
  played lets its last frame and its GPU copy go, and is prepared again before it is drawn again (in the
  preview it shows black until its frame is back).
- In the render, a frame nobody prepared throws and one that fails to load stops the video, so a stale frame
  never reaches the file; verify fails on either.
- The frame is picked at `frameTime(t)`, as for frames decoded at boot, so every sub-frame of a frame shows
  the same one.
- `video --resume` counts `footage/` among a render's inputs, so a shot captured again isn't resumed over.
- A project made earlier keeps its engine, since init never replaces `src/engine/`. `main.ts`, `render.ts` and
  verify call `prepare` only where the engine has it, so old projects render as before. Taking streamed footage
  is one port, which `contract.md` lists. Each footage frame is held whole: a project whose 24 fps clips juddered
  in a 60 fps video blends neighbouring frames in its scene, which two Footage of a shot can still do.

### Any program: a shot made outside the browser

The engine isn't the narrow part of what a model can make here; leaving it was. Opus 5.5 without the plugin
rendered three of five tested prompts on the CPU in Python and one with ModernGL (history.md, 0.8.2), and a
model that knows a better renderer for a shot (a path tracer, a simulation, Blender, Manim) could use one
only by giving up what the director's loop rests on: the preview and its `?t=` links, verify, stills, sheets
and the QC report's cut times. backends.md said it: "every note costs a full render". So a program's frames
come into the template as a streamed shot, and everything around a scene works on them (history.md, 0.17.0):

- **A recipe beside the program,** `shots/<shot>/shot.json`: the command as written (no shell), with
  `{out}`, `{first}`, `{last}`, `{width}`, `{height}`, `{fps}`, `{scale}`, `{tmp}` in its arguments and the
  same as environment variables, and the shot's rate, length and size at 1×. It lives outside `footage/`, so
  editing a program changes nothing on screen until a make publishes.
- **`scripts/shot.ts make`** runs the program only when what the frames are made from changed (a hash of the
  command, the fields that change the frames and the inputs' bytes, the recipe read again before publishing;
  the inputs are every file of the recipe folder unless the recipe names them, hidden ones included, since a
  program reads its `.env` as it reads any file, and never a tool's folders or what a system or an editor
  leaves beside a file; a recipe whose command is the whole program has none),
  renders into a folder of that run's own under `.audara-cache/shots/` (a make that was ended can leave its
  program running, still writing where that make told it to: no other run is given the folder, and the next
  make removes what ended runs left, under the shot's lock), checks the frames (count, numbering, one file per
  frame, size, decoding;
  an alpha channel is named and dropped), hashes each frame's decoded pixels, encodes `full/` and `proxy/`, and
  publishes: a version folder holding the frames, its record (`made.json`), a contact sheet and the program's
  other files (those in folders too; a name of the script's own, in any case of letters, stops the make; a
  link to a file is published as a copy of that file, and a link to a folder or to nothing stops the make,
  since a version holds its own files and what a link leads to can change or go; a version with a link among
  the files it recorded is stale, like one with a file missing),
  moved in whole under a name never used before and never written again, then the manifest naming
  it (`"dir"`, with `"made": "scripts/shot.ts"`), written last and atomically. The manifest alone says which
  version is current: a failed run, a manifest that can't be replaced included, publishes nothing and leaves
  every version the manifest names. The version before stays for a render that opened it; older ones go, but
  only folders holding this script's record for the shot (a folder named like a version that it didn't make
  stays), and one that can't be removed yet (a file open on Windows) is left, said, for the next make or clean,
  its record removed last so it is still known as the script's. Where the folder can't be moved in (footage on
  another volume) it is copied in as `<version>.partial`, its record first, then renamed: a copy that fails is
  removed there, and one a dead run left is removed by the next make or clean, by that record. A scratch
  folder that can't be removed when a run ends is said and left, never an error: the publish before it stands.
  A version whose record is gone is made again at the scale its manifest gives, never smaller. Everything that
  reads or writes a shot's state holds one lock per shot, made whole before it appears; a lock whose process
  has ended is taken back under a second, short lock that re-reads it first, and a run releases its lock only
  while it is still its own.
- **Versions, not frames rewritten in place.** Frames at fixed paths would let a render reading the shot mix
  two versions, and the browser revalidates a stable URL by size and time. A version folder per make gives
  every frame of a version its own URL, and Windows can't rename a folder over a full one anyway.
  `footage.ts` reads `"dir"` only from a manifest scripts/shot.ts wrote (a capture's, a project's own field or
  any older shot reads `full/` and `proxy/` as before) and reads the manifest past the browser's cache. A
  `--jobs` render opens the shot in each of its browsers, so render.ts compares the shots' manifests before the
  join and stops if one was made again meanwhile (only what holds a manifest counts: a `.DS_Store` appearing
  in `footage/` is no shot made again), and keeps them, as they were before any page opened, in its
  `run.json`, so `--resume` refuses pieces of two versions; render.ts's page reads each shot's manifest once
  (`footageInfo`, by the manifest's absolute URL), so two entries that open one shot, and a scene that reads its
  manifest or a file kept beside its frames (through the Footage's `base`), see the same version.
- **The preview reloads at its moment** when a shot's manifest is written, as it does for a video's data,
  audio and assets: of the root's `footage/` the watcher sees each shot's folder and its manifest alone, so tens
  of thousands of frames are never watched, and a folder named `footage` anywhere else stays unwatched as
  before. render.ts's own server watches nothing (`watch: null` with `AUDARA_NO_HMR`, in the config file itself:
  Vite drops a null given inline over the file's object).
- **`check` is the f(t) rule for a program,** on a sample: frames rendered again, each alone in a run of its
  own with a scratch folder of its own and two from mid-shot, compared with the shot's by decoded pixels, which
  catches state carried from frame to frame, the clock and unseeded randomness in the frames it samples. A
  program that must step from the start steps there in every run.
- **What a shot doesn't do:** it is opaque (the streamed path is JPEG; a transparent layer stays on the
  images path), its motion blur is its own, cuts drawn inside it are invisible to verify's cut checks, which
  look at the timeline's, and each change is a make, not a hot swap. Its command must be free and offline,
  since make runs it whenever the shot is stale and check runs it again.
- **What a session reads by default gained facts, no lean.** SKILL.md and backends.md's order of choice are as
  they were. The engine guide, which every build reads by sections, names a shot's manifest among what reloads
  the page, and its Footage section (read when a scene shows footage) says how a shot is made. The rest is where
  a session already looks when the engine doesn't suit or a scene shows footage: backends.md (a section beside
  its order of choice), contract.md's "Images and footage", blender.md, math.md and filming-a-build.md. init's
  AGENTS.md section gains a line only in a project that has a recipe. A project without shots gets the same
  files as before but `scripts/shot.ts`, and the example renders the same pixels.

### The preview's frames: one a refresh

The render steps `t = n/fps` exactly; the preview plays the same frames. At each display refresh the player
reads the soundtrack's clock at requestAnimationFrame's timestamp, the refresh's own time, and shows the
video frame nearest it, with a phase (under half a frame) that keeps the frame boundaries midway between
refreshes. So a 60 fps video on a 60 Hz display advances exactly one frame a refresh, a 120 Hz display holds
each frame two, and a 30 fps video steps at 30 fps, as in its MP4. The clock follows the audio element only
when the average of its reported positions is more than 20 ms off, and then runs 0.5% faster or slower, so
a drift is made up by a single held or skipped frame. Before, the clock was read when the callback ran,
re-steered up to 5% on every new audio position, and rounded to the frame grid: on a project's live preview
of 60 fps footage, 5-15% of the refreshes repeated or skipped a frame, and look-ahead fetches in bursts
stalled frames for 50-80 ms (history.md, 0.13.2). A slow frame still drops frames, since time is the
sound's, and a display whose refreshes don't line up with the frames (144 Hz at 60 fps) gets the frame the
clock rounds to. Between jumps the frame shown never goes back (a window moved to a screen of another rate
at worst holds one); any step back of the clock is a jump, so a seek back while playing, however small,
shows where it lands; and a loop wraps on the frame shown, which can be half a frame past the clock, so the
scene after the loop never flashes. The player keeps what tools drive it by (`window.__audara`'s `track.now()`, `play()`,
`seek()`, `engine.render()`). An older engine's clock ignores the timestamp and steers as it did, and
`main.ts` alone (what `init --force` updates) measured no better on it, so a project made earlier takes the
fix by copying the template's `src/engine/soundtrack.ts` and `footage.ts` as they are (`post.ts` and
`engine.ts` too for the bloom skip below). In the preview alone, a frame whose bloom and halation are both 0
skips the bloom pyramid, the same pixels for any frame without a NaN; render.ts always runs it.

### A loop: closed by its motion, measured at its seam

A loop plays its last frame and then frame 0. render.ts renders frames 0 to N−1, so a loop whose motion has a
period dividing its length closes by itself; a last frame drawn to equal the first shows one picture twice, a
stall at every wrap, and a pose or a light that doesn't come back jumps. Neither shows on a still, so
`qc.py --loop` measures the step from the last frame into frame 0 against the steps either side (contract.md,
"Cuts and transitions"; critique.md, "Measured checks"). It reports, as the rest of qc.py does: a loop that
closes on a cut, or an accent on frame 0, is the treatment's to say. The engine has no loop mode: the one
session asked for a seamless loop added one to its own project (blur across the seam, the preview playing
round, the MP4 as one GOP), and each part was left out of the template, with what would bring it back
(history.md, 0.17.1).

### Photographic 3D: an optional kit, not a default

[golden-temple](https://github.com/Leonxlnx/golden-temple) (MIT, Leon Lin, 2026-10-15) showed that the
engine's own stack (three.js, GLSL, headless Chrome, averaged sub-frames) reaches near-photographic frames:
a temple at golden hour, 24.4 million triangles, 8 sub-frames a frame. What made it look real was mostly
scene-side: modelled detail where the lens looks, one sun-sky-haze environment that every material shares,
procedural wear inside three's PBR materials with fine detail faded by its pixel footprint, a lens, and
samples spread over the sub-frames by their index. So audara takes it as an optional path that leaves every
other video as it was (history.md, 0.8.0):

- **`references/realism.md`**, reached from SKILL.md's "Read when" and from `contract.md`'s three.js section
  and `blender.md`: when a photographic shot earns its place (built and natural things, not people), what
  makes it read as real in order, the rules that keep it stable in motion, the cost, the method and
  prompting. The method starts from the author's own, as he described it on X: a board of about ten
  reference images (golden-temple's were generated), a short prompt that names the bars (light and shadows
  first, more detail than seems enough, zero flicker) and verifying and iterating against the references
  until they match. audara adds how: stills compared side by side with the references, and a time budget
  agreed with the director in place of "even if it takes days". The kit saves finding the techniques; the
  loop is still the work. Generated references go through `references/images.md` and its yes, and never
  into the frame.
- **A kit copied on demand**, `skills/code-video/assets/realism/` → a project's `src/realism/`: the port,
  scoped so that it touches nothing it doesn't own. Materials are patched per material (golden-temple edits
  three's shared shader chunks, which would reach every scene of a video); shadows are on only inside
  `withRenderer`, which restores the shared renderer however a draw ends; the program cache key is a hash of
  everything injected, so a hot-reloaded scene never gets a stale shader; a material is patched once (a
  second patch would declare everything twice, so it throws), and a three.js whose shader text no longer
  has what the patch edits stops the kit with what is missing instead of changing nothing. Every entry's
  scene is built when the page opens, so what one holds multiplies with the shots: the `Lens` targets are
  scratch shared by every scene of one frame size, and only the two most recently fitted `Sun`s keep a
  shadow map (a 4096² one is about 128 MB); four shots of the example took 600 MB of GPU memory in the
  preview instead of 1,180. `Sun.fit` puts the shadow frustum on whole texels, so a frustum that follows the
  shot doesn't make still shadows swim, and the camera turns as a camera head does, pan and tilt
  (golden-temple blends the direction's components, which has no direction half-way through a half turn).
  Not in the template: a piece that doesn't ask for it never carries it, and its README and init's
  AGENTS.md line tell a later session its rules.
- **One engine hook, `SUBFRAME`** (`gl.ts`): the sub-frame's index within its frame, -1 for a single sample.
  Sampling patterns that depend on it, never on the frame or the time, keep still surfaces identical from
  frame to frame. Nothing in the engine reads it; it is reset however the sampling loop ends; the example
  video renders bit-identically with it. Time can't stand in for it: with a zero shutter every sub-frame
  has the same time, and cut clamping repeats times. An older project's engine works with the kit without
  it (no jitter); `realism.md` gives the few lines that add it.
- **The preview plays it, with less finish.** The player keeps time by dropping frames, so a slow scene
  stutters rather than drifts; the kit's example plays at 3.8 ms a frame on a laptop RTX and 26 ms on an
  integrated GPU (after the depth of field's taps learned to stop at the largest blur nearby: it was 70% of
  the cost), while a golden-temple-scale world plays at 2-3 fps on an integrated GPU after minutes of
  building. One sample a frame shows light, framing and motion. Paused on a frame whose scenes all set
  `refine = true` (the kit's do; none stateful), it is rendered once more with the render's 12 sub-frames
  and held until the playhead moves or a scene it shows is swapped, so the director sees the finish of any
  moment by pausing on it; every other frame, a crossfade with any other scene included, is drawn exactly
  as before. Flicker, which needs motion, is judged in full-sample clips. `realism.md` says so, with the
  preview path's levers and how to keep a long build out of the hot-swap loop. A GL context lost and
  restored (a GPU reset) reloads the page at its moment, since what scenes captured on the GPU when they
  were built is gone with the old one.
- **Fixed samples for a photographic stretch, by default.** Jittered sub-frames never agree, so the
  adaptive sampler climbs toward its cap (108 sub-frames on a near-still frame where it stops at 12, 324 on
  a frame of the example's move); frames that stop at different counts average different samples, which
  flickers. `refine = true` is the one flag a kit scene sets: its frame depends on its sub-frame samples. So
  the preview refines it paused, and render.ts gives a range that shows it, in any sub-frame, a fixed 12
  when `--samples` isn't given, as it does for a stateful scene (`--samples auto` asked for by name is
  obeyed, with a note). An entry's `maxSamples` only bounds the cost.
- **Left out:** a tone operator (AgX against the engine's shoulder was a small difference on the same
  frame, and a new one would also have to drive the adaptive sampler's error estimate, which once
  undersampled when the two disagreed); a shadow setting in the engine (scenes enable shadows around their
  own draws, one type, PCF, project-wide); golden-temple's world, volumetrics, god rays and water as kit
  code (each scene's own); a realism default or example video, which would pull every 3D piece toward one
  look.

### Remotion: optional, and only when it really helps

The user doesn't want to depend on a paid tool. Remotion is free for individuals and teams of up to three
people, and paid from four. So it is never the default and never bundled. The skill suggests it only when
one of its specific strengths is needed and the free options don't cover it, and it states the license
condition before using it.

What Remotion would add:

- **HTML/CSS layout through React**, much easier than Canvas2D for UI, text-heavy and data-driven videos.
- **Many variants of one video**, generated from data.
- **Audio** tracks mixed at render time.
- **Cloud rendering.**
- **Remotion Studio**, a preview as good as this one.

Remotion maintains official agent skills for all of it.

What it would cost audara:

- **A second engine** to template, document and test in two agents, which doubles what the plugin has to
  keep working.
- **A weaker fit for shader-heavy work.** Each frame is a screenshot of the page, WebGL needs Chrome's ANGLE
  backend when rendering headless (the default since Remotion 5), and the HDR post-processing and adaptive
  motion blur would have to be rebuilt.
- **A license** for teams of four or more (a Company License, with telemetry that counts renders).

So `backends.md` has a short order of choice:

1. **The template** (the default), for anything it suits: generative, shader-heavy, music-synced, 3D.
2. **HyperFrames** (HeyGen, Apache-2.0, free), when HTML/CSS layout really helps: product or UI videos,
   text-heavy pieces. It also covers most of what Remotion's HTML layout would add.
3. **Remotion**, optional, only for what HyperFrames doesn't cover, such as React components the user
   already has or cloud rendering. Use it only after telling the user about the license.

Both alternatives are used through their own skills, keeping audara's method and its `soundtrack` data,
which is plain JSON either one can read. The skill names the template as the default and says what it's
best at, so the model doesn't drift to a more popular framework out of habit. The choice still belongs to
the model: when another approach serves the video better, including one not listed here, it uses it and
tells the director why. Paid tools keep their license caveat.

## Sound and ElevenLabs

Worth adding, as an optional part of `soundtrack`. With a key, the model can make the whole soundtrack;
without one, nothing else changes: music and effects are synthesized in code, `standin.py` gives a free
local voice (Kokoro-82M, Apache-2.0), and the user's own audio is analyzed as before.

### Why it earns its place

- **The timings come with the audio.** Text-to-speech `with-timestamps` returns the time of every
  character, so word times come for free, and a generated song's lyrics get word times too
  (`/v1/music/detailed` with `with_timestamps`). Write them in the same `words[]` format as
  `data/lyrics.json`, and scenes find narration words by their text exactly as they find lyrics.
  pdoom-video's explainer had to force-align its ElevenLabs narration after the fact
  (a script of CTC alignment plus a pronunciation table). With timestamps that step goes away,
  and the heavy local path (Demucs plus forced alignment, about 4 GB of models) is only needed for audio
  the user brings.
- **The music can be composed to fit the edit.** Generate the narration first and measure its chapters.
  Then compose the music from a composition plan whose sections last as long as the chapters, so the music
  changes where the chapters change. Creating a plan (`/v1/music/plan`) costs no credits, so it can be
  reviewed before paying for the track. pdoom-video instead looped a fixed 204.8 s Suno track under 581 s of
  narration.

### Where it goes, and where it doesn't

- **Not in `code-video`.** The picture method has to work with any audio, or none. Its SKILL.md only points
  to `soundtrack` for narration, music and timing data.
- **With any picture.** The reverse holds too: a video made outside the engine (filmed, AI video clips,
  another editor) gets its sound here, since the production scripts take `--out <dir>` in place of `--video`
  and the files and timings work in any edit. Both descriptions say so: a session making a commercial from
  AI video clips loaded neither skill, ran `eleven.py` for its music and wrote its own narration, effects
  and mix tools (history.md, 0.7.2).
- **Not through the ElevenLabs MCP server.** The official server exists, but here each generation has to
  become timing JSON in the engine's format, with a record of the request, and be cached. A script does that
  in one step and runs the same way in Claude Code and Codex.
- **Don't re-teach the API.** ElevenLabs maintains official skills
  ([elevenlabs/skills](https://github.com/elevenlabs/skills): text-to-speech, music, sound effects,
  speech-to-text). They are guides for writing app code with the SDK and know nothing about this timing
  format. audara owns only the glue: three calls, the files they write and the timing JSON. For anything
  else (voice design, cloning, ElevenLabs' dubbing of finished media), point to the official skills. A
  video's narration in another language is `dub.py`'s: the same text-to-speech calls, placed and mixed over
  the video's own stems ("More languages", above).

### Rules for the generation scripts

1. **Generated audio is an asset, not a build step.** Each generation costs credits and gives a different
   take. Generate once, keep the file, and save the exact request next to it (text, voice, model, settings,
   seed). Renders never call the API, and a script regenerates only when its request has changed.
   pdoom-video did this by hand: its explainer's folder holds the exact text of each generation.
2. **Ask before spending.** Before generating, say what it will make (characters, length) and confirm:
   without `--yes`, `eleven.py` prints what it would make and what it would cost, and exits without
   spending. For music, show the free plan first. Make the voice's first block and check it before
   generating the rest (by ear when the director wants to; by measurement otherwise). A budget the director
   sets counts as the yes.
3. **Keep the key out of the repo.** Read `ELEVENLABS_API_KEY` from the environment (the name the SDK and
   the official skills use). Never write it to a tracked file, print it or pass it as a command-line
   argument. If it's missing, the scripts say so and the skill goes on with the user's own audio or a silent
   placeholder track, so the picture work never waits for it. A key the user pastes into the chat and wants
   used now lives for that session only: in a file in the session's temporary folder, outside the project,
   loaded into each command's environment and deleted at the end; never set in their system for them.
4. **Keep the spoken text and the displayed text apart.** The narration text is spelled the way it should
   sound (the table of spellings for the voice in pdoom-video's explainer script: "pê dum" for
   P(doom), "I-Á" for IA), so the timestamps are in spoken words. Keep a map from spoken to displayed words,
   so scenes still find words by what's on screen.
5. **Check the result by transcription.** Speech-to-text on the generated file confirms that it says what
   the text says. The user approves it by ear when they want to.

Lessons from pdoom-video's explainer are in `references/elevenlabs.md` (from its script's notes on the
generation): one voice and the same settings for every file; one paragraph of text is one block, and
the picture cuts in the silence between blocks; acronyms read better written as they appear on screen
than spelled out; generate the key lines several times and keep the most natural take.

Each request has a delivery of its own, so one paragraph per request also means a voice that can drift between
paragraphs. Four long narrations drew that note, the two devlogs and two explainers. In one, the director asked
for "larger portions of the script" and got a paragraph per chapter. In another, the agent wrote its own tool:
long passages conditioned on their neighbours (`previous_text`/`next_text`, or request ids, which expire), cut
back into blocks. `eleven.py` sends neither, so `elevenlabs.md` names longer paragraphs as the lever it has,
and the pitch diagnostic as the check. Sending the neighbours' text from `eleven.py` waits: it changes the
request a block's file is compared with, so a take picked with context would read as stale on the next plain
run and be paid for again, the kind of cache change an earlier seed scheme was dropped for.

### What mix.py lists to listen to

`mix.py build` measures the whole mix (loudness, true peak, each hit and the build into it). From the stems it
built, it also lists moments to listen to, each with its time for a `?t=` link. They are measurements, never a
verdict on how it sounds, and never a failure:

- **Voice over the bed, per narration line** (each `data/words.json` line timed to the voice, and each stretch of
  speech no line reaches, such as a second voice file, which the report names as measured by region): the voice layer as mixed against everything else in the mix, K-weighted, in 100 ms windows. A line is
  listed in three cases:
  - the bed sits under 10 LU below the voice on median. Torcoli et al. (AES 2019) recommend at least 10 LU
    between commentary and music; `under_voice`'s 12 is that plus a margin. A plan that asks for less moves the
    bar to its `under_voice` less 2 and says once that it does (and, under 10, that the level is under the
    recommendation): every plan in one user's projects that set it asked for 9 or 11, and at 9 the fixed bar
    would have listed nearly every line for the level the plan chose.
  - its worst 100 ms above 300 Hz comes within 3 LU, an effect over a word. One window is enough, so a short
    event isn't averaged into the line. Above 300 Hz, because a kick under a word doesn't bury it.
  - it sits 4 LU or more under the video's median line, while under the plan's `under_voice`. The median is
    taken over the lines whose bed comes within 15 LU: lines over silence or room tone would pull it up until
    lines at the default level were listed.

  A line shorter than a 100 ms window, or with no speech in it, isn't measured.
- **Music joins:** points around the music's start and end, each join the plan lists inside the music file
  (`music.joins`), and each stop of the music under the voice and where it comes back. At each, the bed's energy
  in 100 ms windows over ±1.5 s (dBFS RMS, not LUFS). Listed: a hole, a surge, a stop under the voice. Only the
  arrangement knows where a spliced score's joins are, so the agent lists them, placed by the same anchors as an
  effect. `"intended": "<why>"` on a join lists what is found there as intended, not as a candidate; on a join
  anywhere inside a silence, it covers the stop and the return, a join listed at the return included. The music's own entrance and end take
  `intended_start` and `intended_end`, apart, so excusing a hard entrance doesn't hide a stop at the end.

Why: in two devlogs (one 16 minutes long, one 13) the director raised about a dozen music notes each. The music
cut abruptly, a join left a hole or a surge, the music stopped under the narration, a line was buried by music
or by a loud effect. The agent judged mixes by whole-mix loudness. It built a check of the voice against the rest
in both projects, and 100 ms measures of a join in one, each only after a note. `measure` gets a finished file
with no stems, so it says these need the plan and skips them.

What a rebuild of a finished 14-minute explainer showed (its own build script, re-run on copies; its director had
approved the mix by ear): the voice check lists 14 of its 30 lines and regions, 10 of its 23 paragraphs by the
worst-window rule. Its lines are whole paragraphs, so each gets one loud moment in a minute of speech, and nothing
in that video's notes after its music round says a word was lost. Measured on the same stems, a rule comparing voice and bed in the same 100 ms window listed all 23, and one
word by word listed 16, mostly short unstressed words. So the window rule stays, and the guidance says how to
read it: a flag on audio the director approved by ear is listed for them, not fixed by measurement alone. With
the score's 40 joins declared, the join check found two of the four join notes its director gave next (a surge at
an entrance "a little too loud", a hole before a track came in). It missed a late entrance and a harsh cut whose
step was above 4 kHz: it hears energy, not timing or timbre. Without declared joins it measured only the music's
ends, so every build now says when none are declared, and the first build that measures joins prints the reminder
even when the music file is unchanged.

The checks have a version of their own in the record (`STEM_CHECKS`), apart from `MIX_VERSION`: a change to them
changes the report, not the audio, so an up-to-date mix isn't rebuilt for it. Its summary and `--json`'s
`stem_checks` say when the record's lists are older or missing, and `--force` measures them again to the same
bytes.

Left out: finding joins inside a music file by analysis (the music's own section changes would read as joins),
separating a finished file's voice from its music, any judgement of how it sounds, and re-tuning the window rule
on one approved mix with no record of what its director would have flagged.

### Adding more tools later

Add a tool only when it writes data the engine reads or does a step the model can't do by itself, and keep
it behind one line in SKILL.md. Leave out until a project needs them: stock footage, voice cloning. (SRT
subtitles from the word timings came as youtube-package's `srt` in 0.14.0, with dubbed tracks.) (A thumbnail mode came as `render.ts poster`, one frame at
full quality, and grew into the `youtube-package` skill in 0.7.0; image generation joined in round 4, as an
option behind the same spending rules; Blender and math references came as optional tools, each read only when
in play.)

## Writing the skills: Anthropic and OpenAI best practices

All seven skills follow the skill-writing guidance of Anthropic and of OpenAI, and the open Agent Skills spec.
The links are under Sources; read them before writing. The two companies agree on almost everything; where
they differ, follow the stricter rule. What that means here:

### Format, for both tools

- **Frontmatter:** only `name` and `description`, the portable minimum.
  - Claude Code's extra fields (`when_to_use`, `allowed-tools`, `context: fork`…) are ignored by Codex, and
    the skills need none of them. Codex's optional `agents/openai.yaml` can add a display name and an icon.
  - All seven stay model-invoked: no `disable-model-invocation`, and `allow_implicit_invocation` left at
    its default. The vision depends on them loading on their own. `video-repo` was the one in question,
    since Anthropic advises manual invocation for workflows with side effects (`/commit`, `/deploy`). It
    stays model-invoked because a repository is something the user asks for in words ("put this in git"),
    and that request should get the method without a command to remember: loading the skill only supplies
    instructions, the user's request is what authorizes the changes, and nothing leaves the machine until
    they ask. Explicit-only would also take two mechanisms, `disable-model-invocation` in the frontmatter
    for Claude Code (a key both `quick_validate.py` scripts reject) and `policy.allow_implicit_invocation:
    false` in `agents/openai.yaml` for Codex.
- **`name`:** lowercase letters, digits and hyphens; at most 64 characters; the same as the folder name; no
  "claude" or "anthropic". `code-video`, `soundtrack`, `video-ideas`, `video-repo`, `youtube-package` and
  `nutlight-style` pass.
- **`description`:** at most 1,024 characters, in the third person.
  - **Content:** what the skill does and when to use it, the main use case first, in the words users
    actually type ("video", "music video", "lyric video", "motion graphics", "animation", "explainer",
    "render").
  - **Near-misses** (OpenAI): name what it is not for. `code-video` is not for editing camera footage, for
    generating AI video clips, or for ideas, a prompt or a script alone, and that exclusion says `soundtrack` still
    does the sound of such a film, so ruling out the picture doesn't rule out the plugin; `soundtrack` is
    not for making a voice clone (narrating in one the user has is fine); `video-ideas` is not for making a
    video, for prompts for other generators, or for ideas or scripts for filmed content; `video-repo` is not for
    everyday commits, branches or pull requests, or for projects that aren't videos; `youtube-package` is not
    for making or changing the video (title cards and text inside it included), for choosing what to make or
    its working title and thumbnail, or for images unrelated to a video.
  - **A little insistent** (Anthropic), because models tend to under-trigger skills: "use it whenever the
    user wants a video made from code, even if they don't say 'motion graphics'".
  - **First sentence first:** Claude Code cuts each listing at 1,536 characters, and Codex shortens
    descriptions first when its listing (2% of the context window) fills up.
- **Body:** well under 500 lines, ideally under about 5,000 tokens. Long director sessions make this
  matter: Claude Code keeps a loaded skill's text for the rest of the session, and after compaction it
  carries skills forward only within a 25,000-token budget. Write SKILL.md as standing instructions for the
  whole session, and as a map: what to do, and which reference to read when.
- **Size and checks:** SKILL.md stays under 8,000 bytes, since Codex cuts an invoked skill there, and is
  saved without a byte-order mark. It passes three validators, each catching something the others miss
  (`evals/README.md`, "Spec checks").
- **Files:** each reference sits one level deep from SKILL.md, named for its content and linked with when
  to read it. A reference longer than 100 lines starts with a table of contents. No README, changelog or
  install guide inside a skill folder (OpenAI); those belong at the repo root.
- **Paths:** forward slashes, relative to the skill's folder. No tool names ("view the PNG", not "use the
  Read tool") and no Claude-only variables such as `${CLAUDE_SKILL_DIR}` in text both tools read.

### Writing

- **Only what the model doesn't know.** It already knows GLSL, three.js and ffmpeg. The skill adds the
  engine contract, the workflow, the pitfalls pdoom-video paid for, and where things are.
- **Freedom to match the risk** (both companies):
  - exact commands for fragile steps: `init`, render, `verify`, `qc`, and anything that spends ElevenLabs
    credits;
  - principles with reasons for creative work, which is most of it;
  - the why instead of MUSTs: a rule in capitals is a sign the reason is missing (Anthropic);
  - no fixed structure or number of steps where the task doesn't need one (OpenAI).

  See "Room for the model".
- **One default per choice, with a way out:** the template by default, and another approach when it serves
  the video better.
- **Imperative steps with explicit inputs and outputs** (OpenAI): "`uv run <skill>/scripts/eleven.py tts
  script.txt --video <video> --voice <id>` prints what it would make and cost; with `--yes` it writes the
  narration to `audio/`, its word timings to `data/words.json` and a request record beside each file."
- **Checklists for workflows, loops for quality:** the session's eight steps as a checklist the agent
  keeps in its notes;
  render stills, look and fix; `verify` and fix; critic, fix and verify.
- **One term per idea:** "scene" (pdoom-video also says "plate"), "treatment", "timeline", "preview",
  "render", "cut".
- **Nothing that goes stale in the instructions.** Model ids and API limits live in one reference file, or
  as documented script defaults.
- **Examples over descriptions**, chosen so they don't anchor one look (see "Room for the model").

### Scripts

- **Scripts for deterministic work** (`init`, render, `qc`, timing conversion, mixing), and instructions
  for judgment. OpenAI: prefer instructions unless the task needs deterministic behavior or an external
  tool.
- **Scripts solve their own problems.** They catch errors and say how to fix them ("ffmpeg not found:
  install it, then reopen the terminal"), explain every constant (why −14 LUFS, why that frozen-frame
  threshold), and declare their dependencies (PEP 723 for the uv scripts).
- **Say whether to run a script or read it.** Validation output names the exact problem: "scene `intro`
  failed: …".

### Test before polishing

- **Evals first.** Before writing much, run the target tasks without the skills, note what goes wrong, and
  turn that into at least three realistic task evals per skill. Change the skills for failures that
  actually happened, not imagined ones.
- **Trigger evals:** about 20 realistic requests per skill, half that should load it and half near-misses
  that shouldn't. Tune the description with the description optimizer in Anthropic's skill-creator.
- **A creative-range eval:** the same open brief, with and without the skill, two or three times each. The
  skill must not make the results narrower or plainer; if it does, find what anchors them and cut it.
- **A gate for a change of taste:** the old text and the new, one change at a time, side by side on every
  model the plugin supports, judged blind in pairs by fresh judges (the judge's model recorded) and by the
  director (`evals/README.md`, "The gate for a change of taste"; `task.ts --skills` and `--until`,
  `judge.ts`, `pick.ts`). See "Text that serves any reader".
- **Fresh sessions, every model.** Compare with and without the skill (in Claude Code, `skillOverrides`
  turns a skill off), using every model the user will run: Claude's strongest model (Fable 5.2 in 2026-11),
  Claude Opus, a smaller Claude model, and Codex's default model. The gate for a change of taste runs on
  the same list.
- **Claude A and Claude B:** one session improves the skills while a fresh one uses them on real tasks.
  Watch which files it reads: a file never read is unnecessary or badly linked.
- **Tools:** the evals run on their own harness (`evals/harness/`: trigger sets of about 20 requests per
  skill, multi-turn task cases, mocks of the paid APIs), since skill-creator's trigger loop and `claude
  plugin eval` need a shell native Windows doesn't give them (`evals/README.md`). Also used:
  - Anthropic's skill-creator plugin: task evals, benchmarks, the description optimizer;
  - Codex's built-in `$skill-creator` and its validator;
  - `skills-ref validate ./skills/<name>`;
  - `claude --plugin-dir`, to load the plugin from its folder;
  - `claude plugin eval`, for a repeatable suite;
  - `/doctor` in Claude Code, for the listing cost.

## Layout

```
audara-studio/
├── README.md                         # short: what it is, install, first video
├── LICENSE, NOTICE                   # MIT; credits pdoom-video, motion-video-kit, golden-temple and the fonts
├── AGENTS.md, CLAUDE.md              # notes for agents working on this repo (CLAUDE.md imports AGENTS.md)
├── .claude-plugin/plugin.json        # Claude Code's manifest
├── .claude-plugin/marketplace.json   # Claude Code's marketplace
├── plugin.json                       # Agent Plugins 1.0, with Codex's fields under extensions.com.openai
├── .agents/plugins/marketplace.json  # Codex's marketplace
├── docs/design.md, docs/history.md   # how it works and why; how it got here
├── docs/prompts.md                   # tested example prompts, for people; no skill reads it
├── docs/research/                    # dated research snapshots: the video-ideas proposal, its sources
├── evals/                            # trigger and task evals, their harness, mocks of the paid APIs
└── skills/
    ├── code-video/                   # the picture: the engine and the method
    │   ├── SKILL.md                  # the session checklist, what is fixed, commands, which reference when
    │   ├── references/               # one level deep, each read when its case comes up (below)
    │   ├── scripts/init.ts           # (bun) makes a folder a project or adds a video: copies the template,
    │   │                             # writes ENGINE.md, AGENTS.md, CLAUDE.md and .gitignore entries
    │   ├── scripts/demo-track.ts     # the example video's synthesized demo track
    │   ├── scripts/qc.py             # holds, still at a glance, blank frames, a loop's seam, loudness, stream tags on any MP4
    │   ├── scripts/imagegen.py       # optional: generated images, each with its request record
    │   ├── assets/template-webgl/    # engine, preview player, render.ts, font-instances.py, fonts, an
    │   │                             # example video with one scene per way of drawing; pdoom specifics
    │   │                             # removed
    │   └── assets/realism/           # the realism kit, copied into a project's src/realism/ on demand
    ├── video-ideas/                  # choosing what to make: ideas in, a starting prompt or script out
    │   └── SKILL.md                  # text only: directions, the prompt's three parts, where it stops
    ├── devlog/                       # a build with a video in view: its log, its moments runnable again
    │   ├── SKILL.md                  # text only: the log, the foundations, the ways back, the build's hand-offs
    │   ├── references/rerun.md       # getting a moment back at any size: by kind of thing, captures, checks
    │   └── references/log-template.md  # DEVELOPMENT_LOG.md, its Run it again table, the ledger, AGENTS.md
    ├── video-repo/                   # handing a project on: a git repository someone else can clone
    │   ├── SKILL.md                  # where the repository goes, files by role, keys out, the clone check
    │   ├── references/repository-files.md  # the README, docs/REPOSITORY.md, AGENTS.md's section, ignores
    │   └── scripts/audit.ts          # (bun, read-only) sizes, duplicates, keys, home paths, e-mail addresses
    ├── nutlight-style/               # a house style, loaded when named: direction for the other skills' steps
    │   ├── SKILL.md                  # what defines it, what it asks of each step of code-video, ideas, later
    │   ├── references/               # look.md, motion.md, music.md, 16-bit.md: the craft and the checks
    │   ├── assets/references/        # the author's eight reference images and README.md, copied into a
    │   │                             # project's docs/style/nutlight/
    │   ├── assets/kit/               # the code kit (squirrels, stage, light, props, camera, pixel.ts for
    │   │                             # 16-bit), copied into a project's src/nutlight/; README.md is its guide
    │   ├── assets/cast-sheet.ts      # a scene that renders a video's cast against references 01 and 02
    │   └── assets/cast-sheet-16bit.ts  # the same cast sheet in 16-bit, through the kit's PixelStage
    ├── youtube-package/              # publishing: three thumbnails with one title, the description, the tags
    │   ├── SKILL.md                  # the pair, the bar, the session's steps and its stop rules
    │   ├── references/art.md         # the pictures: ideas, plates, staging, photos, generation, type, critic
    │   ├── references/youtube.md     # the words, and YouTube's sizes, limits, testing and policy, dated
    │   └── scripts/youtube.ts        # (bun, no dependencies) shoot | preview | niche | check, on Chrome
    └── soundtrack/                   # the sound: audio in, timing data out
        ├── SKILL.md                  # generate (ElevenLabs), stand in, or analyze the user's audio
        ├── references/elevenlabs.md  # read only when generating: key, costs, voice and music lessons
        ├── references/score.md       # a score cut from several tracks: cue sheet, joins, under the voice
        └── scripts/                  # uv scripts with PEP 723 inline deps
            ├── eleven.py             # tts | music | sfx → audio + request record + word timings
            ├── standin.py            # a free local voice (Kokoro) in eleven.py's place
            ├── beats.py              # beats, downbeats, sections, loudness → data/audio.json
            ├── align.py              # the user's own song: lyrics timed to the vocals
            ├── mix.py                # voice, music and effects; loudness by kind of piece
            └── *_models.py           # beats.py's and align.py's model stages, in their own environments
```

`soundtrack` always ends with the same output, whichever path it takes: audio files plus `data/*.json` in
the formats the engine's `audio.ts` and `words.ts` read.

`code-video/references/`, each named in SKILL.md with when to read it:

- `treatment-template.md`, `style-template.md`: the brief (idea, storyboard, scene briefs, Decisions) and
  the shared look (palette, type, tone, what to avoid).
- `engine-guide-template.md`: the project's `docs/ENGINE.md`, the scene API and its rules.
- `contract.md`: the f(t) rule's edge cases, three.js, images and footage, 4K, cheaper preview paths.
- `motion.md`: eases, keys, cuts, sync, pacing.
- `glsl-cookbook.md`: working code for lines at 4K, raymarching, kinetic type, karaoke, fields, particles,
  inks.
- `critique.md`: the director's loop, the stills loop, the critic and its prompts, the measured checks, the
  hand-off and the delivery.
- `images.md`, `blender.md`, `math.md`: optional tools, each read only when in play.
- `filming-a-build.md`: a video that shows something built: its log in the script, its own drawing in a
  scene or a capture page, shot folders and manifests at the render's size, the checks. SKILL.md has no room
  for it, so contract.md's footage and 4K sections, treatment-template.md and a devlog project's AGENTS.md
  point to it.
- `realism.md`: a photographic 3D shot, with the realism kit (`assets/realism/`).
- `backends.md`: the order of choice (the engine, then HyperFrames, then Remotion as an optional last
  resort), and how to use the alternatives through their own skills.

### What `init` creates in a project

```
<project>/                       # one per brand, client or channel, with one video or many
├── AGENTS.md, CLAUDE.md         # conventions for later sessions ("Coming back later")
├── README.md                    # for the director: the commands to watch and render without an agent
│                                # (written once, when the project has none; theirs after that)
├── package.json, vite.config.ts, index.html, tsconfig.json, tsconfig.scripts.json
├── src/                         # the shared engine (src/engine/) and preview player (src/main.ts);
│                                # src/look.ts holds the look in code
├── scripts/render.ts            # preview, link, stills, sheet, verify, perf, gpu, video, poster;
│                                # --video <name>, --size <w>x<h> for a second format
├── scripts/font-instances.py    # static instances of a variable font, for a typeface a project adds
├── scripts/shot.ts              # shots a program makes outside the browser: make, check, status, clean
├── public/fonts/                # the shared fonts, with their licenses
├── docs/ENGINE.md               # the engine guide; docs/STYLE.md, the shared look, comes with the first look;
│                                # docs/CHANNEL.md, the channel's identity, with the first YouTube package;
│                                # docs/style/nutlight/, the style's references, when a video names it
├── videos/<name>/
│   ├── video.json               # title, size, fps, shutter, and its audio (or a duration)
│   ├── TREATMENT.md             # this video's idea, storyboard, scene briefs and Decisions
│   ├── CRITIQUE.md              # the critic rounds' ledger
│   ├── timeline.ts, scenes/     # its edit and its scene modules
│   ├── audio/                   # song, narration, music, effects, each with its request record
│   ├── mix.json                 # the mix of voice, music and effects that mix.py builds
│   ├── assets/                  # images and footage, each with a line in SOURCES.md
│   ├── data/                    # audio.json, and words.json for sung or spoken lines
│   └── youtube/                 # once youtube-package runs: the thumbnails, title.txt, description.txt,
│                                # tags.txt, NOTES.md and what rebuilds the thumbnails (kept in git)
├── videos/_shared/              # optional, made when needed: what several videos use (scenes/,
│                                # assets/ with SOURCES.md); no video.json, so it isn't a video
├── footage/<shot>/              # optional: long footage streamed as frames (full/, proxy/, manifest.json;
│                                # a shot a program makes keeps them in a version folder the manifest names)
├── shots/<shot>/                # optional: a program that draws a shot, and its recipe, shot.json
├── .audara-cache/               # caches and scratch work, git-ignored
├── out/<name>/                  # renders, sheets and reports, not committed
└── docs/REPOSITORY.md           # once video-repo puts it in git: what's kept, what's left out and why
```

- **The project folder is Vite's root,** so each video's audio and data are served from inside it, with no
  symlinks. pdoom-video kept them outside its `app/` folder and needed the `repoAssets` plugin
  (`vite.config.ts`) for Windows.
- **`words.json`** uses the format of pdoom-video's `lyrics.json` for sung and spoken lines alike, so scenes
  find narration words by their text exactly as they find lyrics.
- **Heavy model downloads** (`align.py`, `beats.py`'s tracker, `standin.py`'s voice) go to a user-level
  cache, not the project.
- **`.gitignore`:** `out/` (at any depth), `node_modules/`, `.env` and caches. init adds the entries a
  project's own `.gitignore` lacks, and doesn't count `/out/` as `out/`: the first covers only the top
  folder, and a project whose ignore file said `/out/` committed the reports a script wrote to a video's
  own `out/`. The rest of a repository (what's kept, left out or too big for GitHub) is video-repo's.

## Sources

YouTube's own pages, for the youtube-package skill (checked 2026-10-12):

- [YouTube Help: Add video thumbnails](https://support.google.com/youtube/answer/72431)
- [YouTube Help: A/B test titles and thumbnails](https://support.google.com/youtube/answer/16391400)
- [YouTube Help: Video chapters](https://support.google.com/youtube/answer/9884579)
- [YouTube Help: Tags](https://support.google.com/youtube/answer/146402)
- [YouTube Help: Hashtags](https://support.google.com/youtube/answer/6390658)
- [YouTube Help: Write descriptions](https://support.google.com/youtube/answer/12948449)
- [YouTube Help: Titles and thumbnails](https://support.google.com/youtube/answer/12340300)
- [YouTube Help: Thumbnails policy](https://support.google.com/youtube/answer/9229980)
- [YouTube Help: Disclosing use of GenAI content](https://support.google.com/youtube/answer/14328491)
- [YouTube Help: Audience retention (the Intro measure)](https://support.google.com/youtube/answer/9314415)
- [YouTube Help: Content performance (an intro that delivers on the promise)](https://support.google.com/youtube/answer/16559650)
- [YouTube Blog: 4 metrics (a promise the video doesn't deliver)](https://blog.youtube/creator-and-artist-stories/master-these-4-metrics/)
- [YouTube Data API: videos resource (the tags count)](https://developers.google.com/youtube/v3/docs/videos)

Everything else:

- [Anthropic: Skill authoring best practices](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices)
- [Claude Code: Skills](https://code.claude.com/docs/en/skills)
- [Claude Code: Plugins](https://code.claude.com/docs/en/plugins)
- [OpenAI: Build skills](https://learn.chatgpt.com/docs/build-skills)
- [OpenAI Codex: its built-in skill-creator skill](https://github.com/openai/codex/blob/main/codex-rs/skills/src/assets/samples/skill-creator/SKILL.md)
- [Agent Skills specification](https://agentskills.io/specification)
- [Agent Skills open standard: portable SKILL.md across Codex CLI, Claude Code and others](https://codex.danielvaughan.com/2026/05/05/agent-skills-open-standard-portable-skills-codex-cli-cross-agent/)
- [Codex: Package your plugin](https://developers.openai.com/codex/plugins/build)
- [Agent Plugins 1.0: One Package Format for Every AI Agent](https://blakecrosley.com/blog/agent-plugins-standard)
- [Agent Plugins 1.0: Why Claude Code Sat It Out](https://scienceshot.com/post/agent-plugins-1-0-claude-code)
- [Codex subagents](https://developers.openai.com/codex/subagents)
- [Codex CLI subagents: TOML format](https://codex.danielvaughan.com/2026/03/26/codex-cli-subagents-toml-parallelism/)
- [How to use Remotion Agent Skills with Claude Code](https://www.tella.com/blog/how-to-use-remotion-agent-skills-with-claude-code.md)
- [Remotion: @remotion/three](https://www.remotion.dev/docs/three)
- [Remotion: rendering WebGL with ANGLE](https://www.remotion.dev/docs/three-webgpu-canvas)
- [Remotion: license](https://www.remotion.dev/docs/license)
- [HyperFrames: Claude Code can now write and render videos](https://themenonlab.blog/blog/hyperframes-claude-code-writes-renders-videos)
- [HeyGen HyperFrames: HTML to MP4 for AI agents](https://www.noqta.tn/en/blog/heygen-hyperframes-html-to-mp4-ai-agent-video-2026)
- [Vercel Skills CLI (npx skills)](https://codex.danielvaughan.com/2026/05/31/codex-cli-vercel-skills-cli-npx-skills-open-agent-skills-ecosystem/)
- [hculap/skill-motion-graphic](https://github.com/hculap/skill-motion-graphic)
- [iart-ai/webgl-animation-skills](https://github.com/iart-ai/webgl-animation-skills)
- [ElevenLabs: text to speech with timestamps](https://elevenlabs.io/docs/api-reference/text-to-speech/convert-with-timestamps)
- [ElevenLabs: compose music](https://elevenlabs.io/docs/api-reference/music/compose)
- [ElevenLabs: compose music with details](https://elevenlabs.io/docs/api-reference/music/compose-detailed)
- [ElevenLabs: create a composition plan](https://elevenlabs.io/docs/api-reference/music/create-composition-plan)
- [ElevenLabs: composition plans guide](https://elevenlabs.io/docs/eleven-api/guides/how-to/music/composition-plans)
- [ElevenLabs: sound effects](https://elevenlabs.io/docs/api-reference/text-to-sound-effects/convert)
- [elevenlabs/skills](https://github.com/elevenlabs/skills)
- [echris6/motion-video-kit](https://github.com/echris6/motion-video-kit)
- [Hamza Khalid: How to create motion graphics with Claude Opus 5.5 (Full Course)](https://x.com/humzaakhalid/status/2105203643758895454)
- [rari: Motion Engineering: Build a Video Studio Around Opus 5.5](https://x.com/0xwhrrari/status/2105643919119696297)

