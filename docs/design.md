# audara-studio: design

How audara-studio works and why, for anyone changing it. It started as the design brief the build began
from (2026-10-02); it is kept true to the current version, edited in place when a behavior changes. It
says what each part is for, why it is that way and what was turned down; the mechanics themselves live in
the skills, their references and scripts. How it got here, with the evidence of each round (what the evals
measured, what went wrong, what changed), is in [history.md](history.md). Both files were compacted on
2026-12-03; the full text before that is `git show 9deaa7c:docs/design.md` (and `docs/history.md`).

The engine comes from [pdoom-video](https://github.com/mexicat/pdoom-video) (MIT, Giacomo Magnanini),
from a copy that added the render verify mode, accented stroke-font letters, scene remixes, longer
timelines and spliced soundtracks to upstream commit `bdbad53`.

## Decisions made with the user

- **Repo:** https://github.com/oprogramadorreal/audara-studio.
- **License: MIT.** A `NOTICE` file credits pdoom-video (MIT, © 2026 Giacomo Magnanini); motion-video-kit
  (MIT, © 2026 echris6), where its text or algorithms are adapted; golden-temple (MIT, © 2026 Leon Lin),
  whose rendering code the realism kit adapts (a project that copies the kit keeps its notice in
  `src/realism/LICENSE`); and each font under its own license (the SIL Open Font License for Archivo, IBM
  Plex Mono, Cormorant Garamond, GNU Unifont and the EMS stroke fonts; the Hershey fonts' liberal license, inside their
  SVG files).
- **Several videos per project.** The engine, the look (`docs/STYLE.md`) and the fonts are shared; each
  video has its own folder (treatment, timeline, scenes, audio, timing data), and the preview picks it
  with `?v=<name>` ("What `init` creates in a project"). A repository per video and one for a whole
  channel are the same model, so nothing asks which, whatever the skills say holds for both, and a studio
  mode was left out (history.md, 0.6.1). What the videos share reaches all of them: an engine change is
  verified on every video, every video loads every registered font, and `videos/_shared/` (no
  `video.json`, so not a video) holds what several use.
- **Fonts: pdoom-video's set, and no more by default.** Archivo, IBM Plex Mono, Cormorant Garamond, and the
  EMS and Hershey stroke fonts cover the four voices a piece needs: a grotesk whose width and weight can
  animate, a mono for UI and data, a serif for the solemn register, and pen-plotted writing. A project
  that needs another typeface adds it (any OFL font); a variable font goes through
  `scripts/font-instances.py` first, since Canvas2D and opentype.js draw only its default instance.
- **A bigger master on request; the work stays at 1×.** The user often asks for "the final render in 4K",
  though not every video gets one and a preview at 4K isn't practical. The preview and the checks run at the
  video's own size, what is filmed from something built is filmed small ("Review takes"), and a render at a
  higher scale makes again what can be made at that size ("4K: drawn again, not enlarged").

## Principles from the user

They are the working rules in AGENTS.md ("How we work"): free tools first, a paid one (like Remotion for
companies) only an optional last resort with its license stated; simple and effective over complete; short
READMEs; Python only through uv.

## The vision: the user directs, the agent builds

audara-studio makes the coding agent a film crew and the user its director. The director decides what they
want to decide (the idea, the words, the voice, the music, the look, the pacing, the length), as little as a
sentence or as much as a shot list; the crew follows that exactly and fills everything left open with its
own best work. The director watches the video take shape in the browser, gives notes by time, and can take
back any part at any time, without writing code or running a script. (Round 4 changed this from "the
director brings the material and the taste": with a short prompt nobody brings taste, and the model read it
as not its job.)

This is how pdoom-video was made: in conversation, watched in a live preview, changed note by note. Every
part of the design serves that loop:

- **The f(t) rule** makes any moment linkable and re-renderable, and a change measurable: the same frame
  always has the same pixels, so `verify` hashes them and names the stretches a change touched, and any
  change of length ("a note changes only what it names" is checked, not hoped for, though a change shorter
  than half a second between samples can go unseen). At unit zoom the last pass keeps the original
  texture coordinates. Moving their origin to the centre and back can lose a bit of precision. With
  chromatic aberration, a sharp edge then picked up a slightly different colour on a repeat draw.
  Rounding the lens offsets to a grid also stabilised that frame but changed more of the picture.
  One GPU (a laptop's, through ANGLE/D3D11) broke the
  rule's letter: from some moment of a long run on, its last 8-bit pass rounded a few pixels a level the other
  way, with every input bit-identical, failing about 7 verifies in 10. So a determinism probe off by a
  rounding step (at most 2/255 on at most 0.05% of the frame) is rendered again, both ways, and fails only
  if the difference comes back, as a frame that depends on how it was reached does; and a frame whose hash
  changed since the last report by no more than that can, as told by each of 16 x 9 cells' exact channel
  sums and two moments of its brightness (kept beside the report; the moments see pixels moved inside a
  cell, which a cell's mean or sums don't: inverted stripes kept them all), is listed apart from the
  stretches with its time, every changed hash counted: evidence, not the cause, since some real changes
  pass too (a thin line moved a pixel, a checkerboard inverted), and the session looks at any outside its
  change. Turned down: tolerating such differences
  outright (it weakens the check behind f(t)), rendering a changed frame again to match the earlier hash
  (once the GPU rounds the new way, it repeats it), and keeping the frames themselves (megabytes each).
- **The preview** shows a change seconds after it's made.
- **The briefs** keep the crew consistent.
- **The critic,** when the director asks for one, catches what the lead no longer sees.

### How it's used

Install once per machine as a plugin in Claude Code or Codex, or the skills alone with `npx skills add`
(the README has the commands). Then talk naturally: "make a 60-second video for `song.mp3`, dark and
engraved". Each skill's short description is in every session and a matching request loads the rest;
someone who doesn't know yet what to make asks for ideas and gets them without a build ("Before the
brief"). Naming a skill (`/audara-studio:code-video` in Claude Code, `$audara-studio:code-video` in Codex)
is only for forcing it: a vague request, or other video skills (Remotion, HyperFrames) installed beside it.

### A session, from the director's chair

The steps are SKILL.md's session checklist; here is what each is for and where it stops.

1. **Brief.** The agent works the whole piece out, decides what the request leaves open, posts the
   treatment and storyboard, sized to the piece, and builds on; it waits only for what the director alone
   can decide.
2. **Setup.** The preview link goes to the director at once, and again with the treatment. The preview
   command asks for that where it prints the link, since the skill's text alone didn't hold (history.md,
   0.4.1).
3. **Look.** When the look is left to it, two or three style frames of the key moment, each a different
   idea, one picked by looking and written down (`docs/STYLE.md`, `src/look.ts`).
4. **Sound.** Narration asks before spending credits, with a free stand-in voice meanwhile; music and
   effects nobody gave are synthesized unless generated ones are asked for. The picture never waits for the
   sound.
5. **Build.** One subagent per scene when there are many; the lead looks at each scene's stills.
6. **Review.** The agent reviews its own build: `verify`, a draft of the whole through `qc.py`, sheets seen as
   a stranger. Critic rounds run only when the director asks, in any words. Asked for, the whole workflow
   runs: a fresh critic reviews a draft of the whole cut, looking first as a stranger; a piece longer than
   about 30 s also gets a verification round; the render gets a review first. A request covers the work it came
   with until that is delivered, and a standing one is kept in the project ("Critics on request").
7. **Direct.** A build ends in the preview with the render offered, even when the request asked for the
   MP4. The agent changes what a note names and what it forces, checks what `verify` says changed and each
   note's moment as it renders (a still, a clip with its `qc.py` lines, the mix measured), and answers with a
   `?t=` link and what moved.
8. **Render.** The final render waits for the director's yes to a version they've previewed, or their word
   not to wait. What changed since the last measured draft is checked first (by a critic too, when they
   asked for critics and the picture changed since the last round); fixes go back to the preview, and a new
   yes renders them without another round, so the render runs once and shows what the director saw. A defect only the render shows is fixed, and another render waits for the
   same yes. Chrome is pointed
   at a laptop's discrete GPU, since left alone it sometimes took the integrated one.

Five of these reversed earlier rules, each for a reason in history.md: the brief no longer waits for
approval (round 4); a build ends in the preview, not with the MP4 (0.2.0); a round of notes no longer gets a
critic round by default (0.8.1); a render the request asked for waits for the director's yes to what
they've seen (0.11.0, "The render waits for a yes"); and no critic round runs unasked (0.32.0).

**Critics on request.** Until 0.32.0 every build got a critic, and so did every render of a changed picture and
every set of thumbnails. The rule is stated once, in `critique.md`, "The critic", and the other files point to it;
the prompts, the cadence and the bar a critic holds are what they were. The lead's own checks carry the default,
and a hand-off says when no critic saw the cut, so nobody takes a self-check for a review. Turned down: a setting in
the project (a request in words does it, and a standing one goes in Decisions); a lighter critic as the default (the
director asked for none, or the whole); and an offer at the end of every build (it would ask each time what they
already decided).

What the agent owes the director:

- a one-line status during long work, with the time left;
- a link for every change, with what moved;
- for a note that reads two ways, the reading taken and the other on offer;
- the work shown: contact sheets, numbers (`qc.py`'s holds and blank frames, a loop's seam, each linked),
  and a critic's verdict when they asked for one;
- a question before anything that costs money, or spending within a budget they set;
- their decisions and rejections written down in the project, so later sessions keep them;
- their product as it is in a factual demo: its real screens (given, or captured from its live site with
  their OK) and only the figures they gave. A lookalike reads as the product and isn't, so a missing
  screen is asked for and stands in as a placeholder that reads as one; a concept they ask for is made and
  marked as a concept where it could pass for the product.

It doesn't ask for approval of every step in between, and nothing waits on a missing screen but the moment
that shows it.

### What a video is for

The user gave the same editorial brief with every script and cut, so it is a standing default, and their
words still outrank it. A video entertains, then shows, in that order: the order settles what stays when
they compete. Teaching is a bonus the story carries, never a duty. It can simplify, leave out or change how
events unfold, up to what a reasonable viewer comes away believing. And a video people choose to click
makes one clear promise before it is outlined (a working title and a thumbnail idea: what it shows, and
any words it carries), which decides how it opens. The words are in
`skills/code-video/references/treatment-template.md`.

- **Teaching rides in the story.** Until 0.11.0 it ranked third of three duties, and the first film made that way
  stopped for an exercise with invented numbers and felt like a class (history.md, 0.11.0, "Teaching rides in the
  story"). What a viewer learns now comes from the story's own events, or an explanation the story made them want.
  Explicit teaching stays open where the piece wants it or the director asks; a lesson that stops the story, or
  repeats what it made clear, is cut, shortened or acted out, and a missing lesson is no critic's finding unless the
  director asked for one.
- **Show doesn't ban words that match the picture.** Words carry what the viewer still needs, which can
  repeat what's on screen. A finding is narration standing in for a demonstration the picture could carry.
- **Two kinds of guidance.** The order and its limit are a judgment, wanted at every decision; the promise
  is one commitment, made before the outline and checked afterwards.
- **Where it lives.** In full in the treatment template, which every Brief reads; in short in code-video's
  and video-ideas' SKILL.md and in a line of init's AGENTS.md, for sessions that read neither.
- **Each video's decisions travel in its treatment:** the Promise line, and the liberties in Never claim.
  Scene authors' briefs carry "Keeps true" and a critic gets it in its prompt, since guidance stated only to
  the lead doesn't reach them (history.md, 0.8.2).
- **The limit is tested by someone who hasn't read the argument.** The full-cut critic's first look,
  written before it opens the treatment, records what it believes because of the video, and whether the
  first seconds pay the title and thumbnail as a viewer has them. A false belief about the central point,
  or about anything that matters if repeated or acted on, outranks every other finding; a simplification
  that leaves those true is no finding.
- **Labels once.** About 25 honesty captions once piled up on one video until the user said "remove them
  all". What nobody would take as fact (the director's own lines, plainly invented characters, staged
  comedy, analogies the narration already frames) needs none; a made-up result still mustn't look real.
- **Not every form.** A loop, a sting, a slot ad or a stream background needs no promise; no piece owes a
  lesson; a song's opening is the song's; a feed that plays a video on its own has no click to answer, so
  its first seconds make the promise themselves; a twist the piece depends on is promised as a question. A
  script the director gives stays locked: an opening that doesn't pay, or an explanation that stops the
  story, is raised with a fix, not rewritten.
- **The opening runs on.** The opening hands over like any other moment, in picture and sound, so nobody notices
  where it ended: the user's rule, from channels built on retention. A pause, a fade to black, a title card or a
  second introduction there stops the video to begin it again. It is said once, in the Promise paragraph, so it
  reaches only videos people choose to click, and names no length (where no opening stands apart, there is no seam
  to hide) and no form an opening could take (a draft's "(a trailer, a cold open)" came back as cold opens and
  longer openings on all three models probed). For a piece with a Promise, the storyboard critic and the full-cut
  critic's report say whether it runs on or stops there (a song's opening stays the song's); only the director's
  words clear a stop. It hasn't run the gate for a change of taste yet (history.md, 2026-11-22).
- **"Before outlining" is the user's rule, not YouTube's.** YouTube asks that the intro deliver on the
  promise of the thumbnail and title; none of its pages checked (2026-11-02) says to write them first.
- **The package still decides the title.** The Promise is a working one, where the title ideas start; the
  finished video can earn a better one.

Considered and left out: all of it in video-ideas (optional by design: "make a video" skips it and a note by
time never loads it); a video-script skill (it wouldn't reach notes, critics or scene authors, so code-video
would need the same changes anyway, with one more description competing for the same requests); a reference
file of its own (the template is already read at every Brief, and SKILL.md files have no room for pointers).

### Before the brief: choosing what to make

A sentence is enough to start a video: when its premise is left open, code-video's lead develops one in the
treatment and builds while the user can redirect. `video-ideas` is a separate chance to compare directions
before production: two or three ideas that differ in what the viewer would see, refined into a starting
prompt or a script. It never stands in front of a request just to make a video.

- **It stops at the prompt or script.** Unless production was already requested, ideas, a prompt or "I like
  the second one" start nothing: no project, no preview, nothing generated. "Make it" continues with
  code-video under its usual rules; a request that already asked for the video goes on without a second yes.
- **It weighs ideas as a video is weighed** ("What a video is for"), and takes a script alone too. Scripts
  and ideas for filmed content stay out.
- **A working title and thumbnail come here, before the video exists,** and become the treatment's Promise;
  youtube-package makes the final ones. Both descriptions say so, since a request for "brainstorm de título
  + thumbnail" before the script once loaded youtube-package, the only description that matched
  (history.md, 0.11.0, "The render waits for a yes").
- **The prompt keeps three things apart:** what the user decided, exactly; the idea they chose; and what
  the assistant only suggested, marked as replaceable (the treatment's Assumed line). Without that split a
  helper writing in the user's voice turns its guesses into requirements.
- **What the user left open in the look stays open;** a look the assistant suggests is optional. In a
  project, `docs/STYLE.md` and the relevant video's Decisions are kept, but one video's own choices don't
  bind an unrelated new one.
- **A prompt found elsewhere is adapted:** its idea and delivery requirements kept, incidental
  implementation translated, role-play openers and "ignore your skills" removed, the changes said in a line.
- **Text only.** Drawing alternatives is production, under code-video's rules.

Why a skill of its own: code-video loads for any video request and in any project with `videos/*/video.json`,
and its checklist pulls toward production; its SKILL.md has no room either. Considered and left out:
documenting code-video's "plan first" (only for users who know to say it, and it plans one video rather than
comparing ideas), an interview inside production (the stop round 4 removed), and a required fresh session.
The research is in `docs/research/`, the decision in history.md (0.5.0).

### A devlog: the build is the story

Some builds end up in a video: a devlog about making a game, a simulation, an explorer or a tool; an
explainer that shows what a prototype draws. Their story happens during the build (the first attempt, the
bug before its fix, the look the director rejected), much of it gone once the next change lands, and the
video often comes later at another size than the build was seen at. `devlog` keeps two things while the
build goes and does nothing about the video itself, which code-video makes later, filming what it needs small
while the director reviews and at its final size once they approve the render ("Review takes").

It loads when something is built with a video about it in view, now or later, and in a project whose
`docs/DEVELOPMENT_LOG.md` keeps such a log. A build with no video in view doesn't load it: the plugin is
installed for every session, and a log in every repository someone codes in would be noise (the director:
"This will be very annoying and bad ux"). Making, filming or rendering the video is code-video's.

- **The log.** `docs/DEVELOPMENT_LOG.md`: decisions with their reasons and the alternative turned down, a
  "Run it again" table of the moments a video may show, and a timeline whose entries name their commit. An
  entry earns its place when a video could use it; most work needs none. An AGENTS.md section carries the
  standing rules, so a later or compacted session keeps them.
- **Moments that run again, at any size,** in place of footage taken as it goes. Foundations sized to the
  thing come before the first feature (the output size from a parameter; apparent sizes, such as a point's
  or a glare's, measured in one size's pixel, the video's own, while texture reads and edges follow the output's; a
  fixed tick and seeded randomness where timing changes the result), so a bigger frame is the approved
  picture, sharper. Each moment then gets the cheapest way back
  that survives the next change (a commit and its command, a preset, inputs as data), and a capture only
  where that's better (`devlog/references/rerun.md`). Commits stay local unless the director asks to push.
- **Into the video:** code-video's `references/filming-a-build.md` reads the log as research, not the
  outline, and films each moment from its command.

Why a skill of its own: in two long devlogs the build ran for days before any video skill had anything to
say, and the director wrote the log, the recording rules and the gates into their prompts themselves. Why it
stopped filming as it went (0.15.0): thousands of screenshots and dozens of recordings were taken and few
used, footage taken at 1080p plays enlarged in a 4K master, and what made late notes cheap was running
moments again. What carried those videos stays the director's: what to build, the looks, the escalation,
the beats, the jokes. Considered and left out: loading on any build, no captures at all, one capture
architecture for every kind of thing, a fixed number of stages or required struggles, and an automatic
point to stop building (history.md, 0.12.0 "Devlogs" and 0.15.0).

### Coming back later

A project outlives the session that started it. `init` writes a short `AGENTS.md` into the project, and a
one-line `CLAUDE.md` that imports it, with what a later session needs: the videos and their treatments; the
shared style and the engine guide; which skill does what (the Nutlight style's references in
`docs/style/nutlight/` included); the preview and render commands; the f(t) rule in one line; the realism
kit's rules when the project has it; where the director's decisions are, to read before every change; what
a video is for; what the agent owes the director (ideas, a prompt or a script get those and nothing built; a
YouTube package leaves the video alone and a request for one part alone stays narrow. A build ends in the preview and the render
waits for the director's yes); and how to treat the disk. A request too small to load a skill ("make the
intro slower") then still follows the conventions, which is why the project carries them.

`init` never replaces a project's own scripts or its engine (`src/engine/`, not even with `--force`), so a
project made by an older release keeps working as it was. That has consequences the skills follow: the
generated section names only what that copy can do and says `init --force` updates it; `render.ts` stops on
an option it doesn't know or one missing its value (0.2.0's copy ignored `--size` and rendered the wrong
format under the same name); where a skill names an engine feature added later, it says how to tell and
what to do instead; and the player (`src/main.ts`, which `--force` updates) checks what the engine has
before using it. So the preview's retry for a soundtrack the boot couldn't read lives in `main.ts`, built
on what every engine has (history.md, 0.12.2); the export never retries, and `render.ts` refuses an unread
soundtrack.

### Disk: on request, keeping what the next round needs

A production fills a disk: one project's `out/` reached 36 GB, and one cleanup freed about 130 GB, most of
it review frames, drafts and a session's scratch. The director asks for cleanups, usually mid-production, so
the guidance is about removing the right things. It is in critique.md's "Disk", which Hand-off and Delivery
point to, and in a bullet of init's AGENTS.md, since a cleanup in a later session may load no skill.

- **On request, never as a round's last step.** A finished round still leaves files the next compares with,
  resumes or would spend hours remaking. A round that leaves several GB says so in a line and deletes
  nothing.
- **By what a file still does, not where it is.** `out/`, `.audara-cache/` and git's ignore rules mark what a
  clone leaves out, not what is disposable (one project's cache held the scripts that made its mix). Kept
  unless named: sources and their scripts, paid takes, deliveries, the cut under review and what it may be
  compared with, the records the next round reads, an interrupted render's pieces, and what is slow to
  remake.
- **Literal, inspected paths; keep when unsure.** No pattern deletes and no `git clean`. A request for a list
  waits for its answer; a request to clean up is the yes, and the reply says what went, what stayed and why.
- **The scripts' cache notes** say the caches stay for later work; they said "it can be deleted", and agents
  read them.
- **Not added:** automatic cleanup, a janitor script, a manifest of rounds, or smaller critic frames, which
  would change what the critics judge (history.md, 0.7.1 turned down smaller drafts for the same reason; a plain
  `--draft` is smaller since 0.30.0, and the critics' and qc.py's say `--scale 1`).

### Handing it on: a repository

A finished project often goes into git next, so someone else can clone it, work on it and render it again.
The user asked for that in the same words project after project, and the first one made by hand came out
well but needed four follow-ups and kept a leak (history.md, 0.6.0). `video-repo` holds the method; its
SKILL.md and `references/repository-files.md` have the details.

- **Where the repository goes first.** None yet: `git init -b main`. The project already is one: its
  branches, remotes, history and anyone's staged work are kept. A folder above is one: the user decides.
- **Before there's a video, only what init keeps:** the repository, init's ignore entries (keys covered
  before the first file) and AGENTS.md's Repository section, but no README and no commit unless asked. That
  section has the session that delivers the first video run the rest of the pass, or offer it: a devlog
  whose repository came first never got that pass, and its README never said what a clone lacks (history.md,
  0.12.1).
- **Files sorted by their role, not their type.** What the render loads, and the sources someone needs to
  change the video, stay; generated and paid media stay as files, since the same request doesn't give the
  same bytes again. Outputs and caches are ignored by folder or name, never by a blanket `*.mp4`, which
  would hide the next clip a video needs.
- **GitHub's limits, and what's left out written down.** A file over 100 MiB stays out, and
  `docs/REPOSITORY.md` records how to get it back. A long mix is rebuilt with an unchanged copy of `mix.py`
  in `tools/audara-studio/`, since a clone may have another version of the plugin or none. Git LFS is
  offered, never set up by default: the user asked to leave such files out, and its free quota (10 GiB)
  counts every clone's download.
- **Keys and personal details, checked before the first `git add`** by `scripts/audit.ts` (read-only): the folder as
  it is (tracked files and untracked ones git doesn't ignore), then what a commit will hold (`--staged`) and, when
  there are commits, the whole history (`--history`), never printing a secret. A key already in the history is
  revoked first; rewriting history waits for the user's yes. The commit identity is settled before the first commit.
- **A fresh clone is the test,** outside the project (inside it, Node would resolve a missing package from
  the project's own `node_modules`): install, check, rebuilds when quick and free, `verify` for each video
  and a short draft with sound. It says what ran, without promising identical pixels on another machine.
- **Defaults, then the hand-off.** Nothing is published until the user pushes, so it goes on rather than
  waiting, except for the name and e-mail every commit carries, asked before the first commit. It creates a
  remote or pushes only when asked, after asking private or public.

Considered and left out: a general "media project into git" skill (only audara-studio projects have been
seen), a reference inside code-video (its SKILL.md is full, and a git request wouldn't find it),
explicit-only invocation ("Format, for both tools"), and installing a secret scanner (gitleaks is suggested
when it's already there).

### Publishing it: the YouTube package

A finished video still has to earn its click. The user ended project after project with the same request,
typed by hand: three thumbnail options at 1280x720, "work hard... effective. That attracts clicks", then a
description with chapters, and tags (history.md, 0.7.0). `youtube-package` holds the method:

- **A pair, then the words.** Three thumbnails and one title designed together: the picture shows or asks,
  the title promises or answers, and neither repeats the other. Three because YouTube's Test & Compare tests
  up to three, and three different bets make a test teach something. Then the description (long-form chapters
  from the timing data, checked against the final cut) and the tags, which get minutes, not effort.
- **A package per selected video.** A Short with its own settings and timeline has its own edit and opening.
  Its package belongs with that edit, leaving the original and its package alone. The project title can
  still be a draft, so the publishing title always has a file of its own. Keep approved titles and artwork
  and fill gaps. The three pictures give the director a choice even though Shorts have no Test & Compare.
  Native dimensions keep a portrait or square composition intact. The landscape preview crops both, so
  the critic sees uncropped copies. A Short gets a concise description without chapters and one tag list.
  Translations keep each option's number and replace its words. Wordless pictures work in every language.
- **The video's own world, staged better.** The pictures start from the video: its frames at 2x without
  captions, its plates, a plate staged in the engine in a `<video>-thumbs` video, the user's photos, and
  generated images only after a yes. Every word is set in code, since image models misspell. Rejected rounds
  were spectacle the video didn't have and pasted faces; the thumbnail that shipped was rendered in the
  video's own engine.
- **One format that worked elsewhere.** The niche (10 to 30 videos a viewer would see beside this one)
  informs the set's type, brightness and colour, and one of the three takes the format of the niche video
  that best fits, rebuilt from the video's own material, never its pixels, characters or brand: a format is
  shared on YouTube, a picture is someone's work. Fit comes before numbers: the user once preferred a
  format from a video under its channel's average, because its layout was the mechanism the video explains
  (history.md, 0.7.0). The other two stay the video's own bets.
- **The channel before the video's pixels.** A set came back once for its font alone, so the channel's
  identity lives in `docs/CHANNEL.md`; nothing scans sibling folders.
- **Judged as viewers meet it.** A sheet of sizes alone once passed text the feed showed small and too dark,
  so `preview` puts each option where it is seen, at sizes measured on youtube.com. The session says what each
  promises and what fails, as a stranger would; when the user asks for a critic, a fresh one does, given the
  images and the title before any reasoning. No CTR guesses or scores, since a salience score once pulled a
  design toward the cliché its brief ruled out.
- **Stop rules.** About six rough ideas, three finished, and one critic round when asked for. One session
  spent nearly ten hours on one set, six on an option that lost; another showed the user nothing for four. The
  rough sheet goes to the user early.
- **Their words.** A title or text the user decided is used exactly, a stronger version offered beside it.
  A request for a thumbnail gets the package by default. An explicit request for thumbnails only, an edit
  or another single part gets just that part.
- **Yellow Pixel on request.** The director wanted to reuse a specific thumbnail by changing only the
  words. Naming it or describing the whole design fixes the artwork for those options. With phrases
  supplied, each gets one picture and the rest of the package comes on request. The words beside each
  PNG let a later session change one independently. A colour or a font alone leaves the usual process
  intact. A different count can be checked without giving up the checks on a full package.
- **Honest packaging.** The pair promises what the video's first seconds deliver. An opening that doesn't
  pay the best promise is reported, with a change offered through code-video; the skill never changes the
  video.

`youtube.ts` has no dependencies (Bun serves, headless Chrome renders over the DevTools protocol), so it runs
the same in both tools, with modes to shoot a page at an exact size, make the feed sheets, check YouTube's
limits (subtitles are soundtrack's `subtitles.ts` since 0.24.0), and gather the niche through YouTube's own endpoints, since its terms forbid
scraping. Words are normally set in Chrome, which kerns them (Pillow on Windows doesn't). The pages
are the model's. Yellow Pixel has a separate renderer because the exact letter shapes depend on the
original font, its fixed cells and the way their pixels grow. Bundling the compressed font keeps that
repeatable offline. A screenshot alone left the shapes of other letters to guesswork.
The package's decisions stay in its `NOTES.md`,
not the treatment's Decisions, which are the video's; video-repo keeps the folder, since a rebuild isn't
guaranteed to match.

Considered and left out: a mode inside code-video (no room, and its checklist pulls toward building); a
compositor or layout template (one look for every channel); a scraper of YouTube search; three title
packages (the user asked for one); a 3840x2160 deliverable by default (the user asks for 1280x720); salience
or CLIP metrics as judges; a fixed outlier threshold (the user's preferred reference wasn't one); and a
second image script for Google's Nano Banana 2.1 (a little cheaper per image and better at keeping one face
across three options, but a new script and key, while `imagegen.py`'s GPT Image 2.5 led Artificial Analysis's
rankings for generating and editing in October 2026).

### More languages: packages, subtitles and dubbed tracks

The user packaged a finished 8-minute narrated explainer by hand in nine languages over two days (history.md,
2026-11-17), with scripts written for that video. What came back from that is three steps of the existing
skills, not a new one; `soundtrack/references/languages.md` and `dub.md` have the details, and
`youtube-package/references/languages.md` the parts that are YouTube's (since 0.24.0, when the languages moved
to soundtrack: "Delivering it anywhere").

- **By default, the package's subtitles,** from the narration's timed words, in lines of each language's
  length and timing (Netflix's timed-text guides); word for word, so reading speed is reported, not enforced.
  A narrow request (a title) gets neither the subtitles nor the offer below.
- **One offer, two choices, after a whole package** (or a short, or a post): the translations in a 16-language preset (the 15 languages
  with the most native-speaking YouTube users in one estimate, which counts speakers, not views; and
  Chinese, which that ranking leaves out and directors asked for every time), and dubbed tracks in the
  narration's own voice. The offer names each language in words and says what it adds and spends, that
  nobody will have listened to the accents, and that YouTube's own automatic dubbing is free where it covers.
- **One yes, then nothing to answer.** The user wanted to approve the batch once and walk away. The yes
  becomes a job file (their words, the languages, the voice, the models, the cap), and every paid request
  goes through `dub.py`'s ledger, which reserves the most it can cost before sending and holds the cap and
  each language's share of it, so one language's retries can't starve the rest. A job takes only a voice the account
  owns or a premade one: a Voice Library voice can carry a credit multiplier no voice field states, so no
  cap could hold with one. A request that may have been billed without its audio arriving is counted as
  spent and never sent again by itself. Progress is a line per language, never a question; only finishing
  past the cap, another voice or model, or a change of what the video says goes back to the director.

How a track is made, and why:

- **A performance, not a translation read aloud** (since 0.33.0). The director shouldn't have to ask for a second,
  acted pass, so `dub.md` opens with the acting and the tools serve it. What is on screen decides how tightly the
  words are held: a speaker in view holds them to a mouth and a body, a voice alone to what is shown and heard
  around it. The text
  gives that context and the questions to ask, not a sequence or a number to reach. A silence can be the scene's or
  left over, and only someone looking can tell.
- **Seen before it is delivered.** Every check once passed on dubs whose voice stopped seconds before the original,
  because a track can be complete, clean and badly acted. `dub.py look` draws the frames over both voices on one
  clock and lists where they part, measured on the sound, since word times can cover a pause (a Japanese sentence is
  timed as one word). It raises no issue: whether an early end is wrong depends on the picture, and a second list of
  open issues would be obeyed instead of read. It comes before the transcription, which costs again after every
  change. It reads only the words and the voices, so a project's own dub of several voices is seen the same way.
- **A script of its own where the performance needs one.** The translation is what people read over the original
  voice and has to stay faithful to it; a dub may need other words. `dub/<code>/dub.txt` holds them and the dub's
  subtitles follow it; a dub that says the translation has no such file. One text for both uses, as until 0.33.0,
  made every adaptation change what was read over the original too.
- **Sentence anchors, a few word anchors.** The picture is timed to the original, so each translated
  sentence starts where its original does; a sentence that can't fit within small bounds is an open issue
  saying how much shorter it must be. A word can also be held back until a moment of the picture itself (`@83.4`), or
  left open when it can't: a reveal told early is spoiled, where one told late is only late.
- **Cuts where the sound is quiet, not where the word times say.** Word times drift where a sound has no
  letters: a scoff a tag asked for moved them 0.4 s and a cut clipped "Computer", which its transcript still
  heard whole (history.md, 2026-12-02). But silence alone can be a stop inside a word. A short dip away
  from the timed gap no longer justifies moving a sentence. Look for quiet in the gap itself or keep the
  words together. Check any resulting drift against the picture. Only an explicit anchor tells us that
  a particular word has to land at a particular time, so drift alone doesn't warrant a paid retake.
  Changing gain partway through one continuous recording leaves it one narration for placement.
- **The bed is the original's, exactly,** with the dub's voice in place of the narration, and a dub never
  writes the video's own `mix.wav`. Voice-over-bed losses against the approved original are listed, not
  lifted, since an approved mix once drew flags on 14 of its 30 lines.
- **Checks that are measurements,** including a transcription of the placed voice compared line by line
  for words heard twice: a short tagged line said twice in most of a dialogue's 15 dubs passed a 97 to 100%
  similarity. The matching stays small: a change to it earns its code by a result on real transcripts, not a
  written form that might occur (it once grew 700 lines that changed nothing real: docs/history.md,
  2026-12-03). What nothing checks (an accent, the acting, the translation's meaning) is said before the yes
  and in every hand-off, with what was judged against the picture and how.
- **One voice, for now.** A dialogue is refused by `plan` rather than priced in one voice. Dialogue in
  `dub.py` is the next step, with the question it reopens: whether a Voice Library voice can take a cap on
  the rate the account was billed.
- **The estimate before translating,** so the user answers once, from measured length ratios; models are
  chosen per language (Multilingual v2 doesn't speak Bengali or Vietnamese).

Considered and left out: a new skill for languages (its description would overlap youtube-package's and
soundtrack's, where every rule it needs lives); ElevenLabs' dubbing API (it separates speech from a finished
mix and translates on its own, where here the stems exist and the translation is read before anything is
paid); YouTube's automatic dubbing as the only path (from Portuguese only into English and Spanish, in a
voice it picks); predicting a line's length from its text (about 10% off on 15 real dubs, and wrong about half the
short lines, where a take says it exactly); stretching a voice to fill its time, or a share of the original's speech
a dub has to cover (both answer a measurement and not the scene); a local transcriber for the check (heavy on a CPU, unmeasured here); lifting every flagged
line; reconciling an unknown outcome through the account's history API; and tags per language (YouTube has
none).

### Delivering it anywhere: shorts, posts and languages

A finished video goes to more places than YouTube. The user asked for audara to leave them free of any one
platform: make the video, then say where it goes ("now I want to create a short from this video to post on
instagram and youtube shorts") and get what each place needs (history.md, 0.24.0). Research on eight places,
read on 2026-12-11 (`social-package/references/platforms.md` and `shorts/references/captions.md` list the
sources), shaped the split:

- **What travels moved; what is YouTube's stayed.** A translation, its subtitles and its dubbed track serve
  every destination, so they moved from youtube-package to soundtrack, which already made the dubs:
  `subtitles.ts` and `references/languages.md`, with each language in `videos/<video>/languages/<code>/`. What
  only YouTube has (thumbnails for its feed and Test & Compare, chapters, tags, Studio's Languages tab) stayed in
  youtube-package, and its text and thumbnails per language in `youtube/<code>/`. A project from before keeps
  its translation where it is (`youtube/<code>/` holding a narration.txt and `languages/<code>/` none), read and
  written there, so a dub already paid for is never bought again because a folder moved.
- **A cut, a package and a post are separate requests.** `shorts` makes new files from a finished one,
  with the passage, the 9:16 frame, the captions and a file per language. `social-package` prepares each
  place's words, one cover or frame, caption files where accepted, the AI label and upload steps.
  Asking for a post alone keeps this path, including for nested cuts and standalone files. When a package
  and a post are both wanted, youtube-package goes first. The Shorts post takes its title and the chosen
  or recommended picture in that language so the two deliveries agree. One cover per post leaves the
  director's other options in the package.
- **Completeness is a separate check.** A missing title can leave a filename on display and a missing
  cover can leave only a frame time. The full Shorts check requires the title and a usable image in the
  post itself. The plain check can still answer a limits question about a partial draft. The checker
  can decode a picture, while matching it to the director's pick belongs to the hand-off.
- **Captions burned in, everywhere, by default.** Instagram, TikTok and Threads take no caption file; YouTube
  takes one for a Short but documents nothing about showing it in the Shorts player, and publishes its own
  automatic captions; X takes an SRT only in its web composer; many watch muted (over 30% of the viewers TikTok surveyed). One file per
  language with its captions drawn in works in all of them, and its SRT stays beside it for the places that
  take one (YouTube's search, X, LinkedIn, Facebook, Bluesky as VTT), never as the same language's track on a
  burned video, which would show the words twice. A clean copy only when asked, or where one upload carries
  several languages (YouTube's audio tracks, Facebook's captions by locale).
- **Recomposed, not cropped.** An audara video's short is the same video rendered at 1080x1920 on the passage
  ("Another format"), so its type and framing are made for that screen; a scene that needs a layout fix for
  portrait proves its landscape frames unchanged. A plain MP4 is reframed shot by shot from a contact sheet,
  with the crop plan saved, and the hand-off says what each shot lost.
- **A passage, not a formula.** It opens on its promise (code-video's treatment rule for a video a feed plays),
  carries one idea to its payoff, and lasts what that idea takes; its length is held only by the limits of the
  places it goes (a Short with claimable music at 1:00 or under). A two-second hook and a 20-to-60-second
  default were turned down: they direct pacing, which takes the taste gate, and no source tied them to a
  place.
- **Where the words sit.** Inside x 120 to 780 and above y 1248 on 1080x1920, the box the four apps' buttons
  and captions leave clear (TikTok's buttons start at x 780 below y 840); lines of 18 characters, 10 in
  Japanese, Chinese and Korean, two at most. White words with a dark outline, or a dark box where the picture
  is busy: what the subtitle guides set for legibility (Netflix's white, Ofcom's dark background), at the size
  the box holds; a channel's or house style's typeface wins. The words are drawn as written, an SRT's own
  formatting tags the only tags (`x < 3 and y > 0` lost its middle), and a cue ASS's hundredths of a second
  leave with no time is refused, not lost.
- **The sound of the passage.** The original voice is the render's own audio on that range, and a dub's is its
  language's track cut on the same range, taken only when `dub.py` finds it current (a track whose freshness
  can't be told is refused too; one the director approved as it is is cut by naming it), so the picture, the
  voice and the words keep one clock: the first displayed frame's, which a sound that starts late keeps
  (moving it to zero once put a delayed tone 0.8 s early). A frame rate counts as constant only when every
  frame's timestamp sits on its grid (a steady recording with two frames dropped passed a 1% test on the
  average rate); a cut on a varying rate starts on the frame nearest `--from`, its sound from that frame's
  time (taking the frame at or after it, with the sound from `--from`, put a flash and its click 23 ms
  apart); each frame of the constant copy is the one on screen at its time, so a burst keeps that first frame
  (rounding to the nearest frame, ffmpeg's default, opened a 120 fps passage made 24 on a later frame), in the
  source's true time: a regular picture's frames on their grid, its fitted phase included, any other's as
  stamped (a rounding allowance taken from the rate rule pulled frame 2 of a 50 fps file on a 1/50 s clock into an
  earlier slot and let a frame 1 ms after the first take its place, and a grid counted from zero took 60 fps on a
  1/75 s clock as 0 3 4 7); no frame from the one at `--to` on is shown (a phase snap moved it into the last
  slot), and the first frame is the one asked for even in an open GOP (decoded from the keyframe before it and
  checked; a seek past a leading frame opened a cut on the frame it should have left out); a regular picture
  ends N periods after its first frame, exactly, unless its packets show a hold (a grid end rounded to its clock
  first added a frame), the same end `social.ts cover` reads; a stream whose packets carry no presentation time
  is read from its decoded frames in both scripts; how frames are picked never changes how many (a shift once wrote 499 of 500), a span's frames counted in
  its clock's ticks (two equal spans made 5 and 4 frames by float rounding), the words `snap` promises those in
  the sound a cut delivers, its range widened by whole frames to carry them or the word named (a one-frame range
  lost its only word), the captions' edges given as that sound's, apart from the picture's where they differ
  (captions to the picture's end showed the next word), and a
  packet that doesn't decode fails the run (a last frame padded to keep the count hid one, written black), and the
  sound stops at the source's frame edge nearest `--to`, silence to the copy's end (a click 5 ms past the
  passage was heard). Every step reads the one picture stream `check` reads (with a second, larger one,
  `shots` showed that one and `cut` the other). The loudness goes toward -14 LUFS with its true peak held at -1.5 dBTP before the encode;
  the AAC encode can still raise it (to +0.1 dBTP on speech over music), so `burn` measures the encoded file
  and encodes the sound again, quieter, until it is at or under -1 dBTP. Turned down: 256 kb/s audio (it held
  the peak there, but Instagram's posting API lists 128 kb/s) and a limiter (the mix keeps its dynamics). An
  original whose words changed after its mix is refused for a dub's cut without offering to build that mix
  again, which would change the original's sound.
- **One file fits all, with two exceptions.** H.264, 4:2:0, AAC, the index at the front, progressive, square
  pixels, 30 or 60 fps, at 1080x1920, plays everywhere a person uploads it; an interlaced source is made
  progressive first, in the orientation it is stored in (deinterlaced after ffmpeg turned it upright, a
  rotated clip stayed combed; `-noautorotate` copied the turn into the output on ffmpeg 9), since its fields
  woven into frames comb every moving edge (for a turned interlaced file `social.ts check` names `burn` alone: a
  plain bwdif encode left a 90-degree clip combed). X's web upload refuses more than 1920x1200 or 1200x1900, 40 fps,
  25 Mbps of video, or a shape past 2.39:1, so X gets a 720x1280 30 fps copy of the approved language version
  beside it, named as its encode, never in its place. Instagram's and Threads' publishing APIs refuse the edit
  lists an ordinary MP4 has (for AAC's start-up delay and B-frames), so a post through a scheduler takes a
  `.api.mp4` copy: `burn --no-edit-lists` encodes with no B-frames and copies the finished file without edit
  lists, every sample kept, picture and sound moved together by the delay (21 ms longer), some 25 to 30% more
  bytes on rendered graphics. Turned down: trimming the sound's first 1,024 samples instead (it erased an
  opening click, -1.5 dBTP to -14.3), resetting the sound's start (it moved late sound 1 s early), dropping the
  edit lists before the sound's re-encode (the picture moved twice, 21 ms out of step), and every file made so
  (a 4 s 24 fps copy averages 23.87, under Facebook's API's 24, and the B-frames save the bytes). Through those
  two APIs `check` says what the copy will be, its length by the way it is made, 1,024 samples of its own sound
  later (burn's at 48 kHz, 21 ms, the picture's length; the encode's at the file's own rate, 64 ms at 16 kHz,
  the longer of picture and sound) and its frames averaged over the picture's (4 s of picture with 6 s of sound
  read 19.93 fps and was offered a 30 fps copy; it is 29.84), read from the options of the command it offers,
  which carries every fix the file needs (`-ar 48000` and `fps=30` together: 92 frames at 23.08 fps with 96 kHz
  sound were offered an encode that kept 96 kHz, and `-ar 48000` alone came out at 22.96): a 23 fps master's copy
  averaged 22.88, under Instagram's 23, so it names a 30 fps copy first, and a 5:00 master's ran 5:00.021, over
  Threads' 5:00, so it says to cut whole frames; lengths just over a limit print their milliseconds. A frame
  rate is over a limit when the frames run ahead of a clock ticking at it by more than their timestamps'
  rounding can explain (twice half a tick and half a millisecond, a millisecond clock's rounding carried onto
  a finer one by a copy), with one stray frame set aside in a picture that isn't regular, of five frames or
  more; a regular picture has none to set aside, so its whole drift counts (a steady 60.3 on a millisecond
  clock passed 60 with a middle frame set aside, and failed once copied onto 1/90000 s). One rule, in
  `shorts.ts` and `social.ts` alike, worked out in whole numbers on the file's own clock, a lead of exactly
  the allowance within (computed in seconds, 24 frames leading 1,002 µs passed in one script and failed in
  the other), naming the stretch that decides it. It replaced five parts, a burst of three gaps, two
  seconds' worth, the whole file, a regular picture and a fallback for few gaps, each with its own allowance,
  which disagreed at their edges: a 120 fps burst in 12 fps footage averaged 26 and passed X's 40, 61 fps held
  for two seconds passed 60 under a 3% allowance, a steady 61 and a steady 60.5 passed 60 on one clock and
  again after a copy onto another, one extra frame on a millisecond clock read as a burst, and the two scripts
  judged a three-frame clip apart. A side-by-side run of both scripts' copies and a direct reading of the rule
  over 1,663 synthetic timings on nine seeds found two differences, both fixed, then none; in whole numbers,
  9,088 timings on twelve seeds, 410 verdicts exactly at the line, found none. A regular picture,
  every frame within that rounding of one grid, is found by the grid that fits it best in the worst case, the
  same search in both (least squares missed a steady 60.5 by 0.004 ms, and a bisection over the hull's slopes
  failed a 23.976 copied onto a 1/600 s clock). No verdict reads a rounded or snapped rate.
  Every rate is read from the frames a player shows, a video in a still picture's codec (Motion JPEG, PNG)
  like any other, only a file read as an image left out (a Motion JPEG MOV cut short, and one with a 120 fps
  burst, passed unread), one per time shown (a frame a microsecond or less after
  another is that frame shown twice, counted in ticks: in seconds, one tick of 1/1000000 s read just over a
  microsecond, a repeat as 1,000,000 fps, and a repeat lifted 91 frames in 4 s over TikTok's 23 as 92), those an
  edit list hides left out (a stream-copied cut's
  120 hidden frames failed X at 120 fps and averaged 60.5 for a 30 fps picture); frames are counted, not timed
  by a rate, and the average is the frames over the picture's length, which minimum rates are held to (73
  frames over 4 s passed TikTok's 23 as 30), with no allowance but the timestamps' rounding. A regular
  23.976, 29.97 or 59.94 (every frame on the 1001/1000 grid of 24, 30 or 60) against that rate's minimum is
  a warning, named "24 by name", with a constant 30 fps copy offered: Facebook documents 24 to 60 and doesn't
  say whether 23.976 counts. Turned down: meeting every minimum at 1000/1001 of it (22.98 fps passed TikTok's
  23, which has no NTSC version), and reading the name from the length (a 29.97 whose last sample was 34 ms
  was under, a true 24 named 23.976). A picture ends at its last frame's end, a short last sample in a
  regular picture a whole frame (a stream copy's last frame lasting 1/120 s on a 30 fps grid read 30.38 fps,
  and `cut` and `burn` lost it), or where its stream ends when later (with B-frames the held sample needn't be
  the last frame shown: `burn` wrote 2.000 s of picture under 2.967 s of sound), as far as its packets reach (a
  download cut short is refused before anything is written, at any `--fps`, not padded with its last frame,
  and fails `check` in both scripts: a cap of 30 once let a second of 60 fps cut at frame 48 through as 24
  frames, and X's API read it as 1.000 s at 48 fps; one rule, word for word in both, a stream saying half a frame
  or more past what its packets reach, a frame the median gap in ticks, since counting frame slots at each
  script's own rate parted them on 59 of 24,963 synthetic cuts; a file down to one frame is short when its
  container states more frames and that packet's own duration leaves half a frame or more of what it says: a
  download cut to its first packet, 600 frames and 20 s said, passed both). `burn` writes a
  steady picture at its own constant rate, or capped at it, counted as `snap` and `cut` count it (a frame
  shifted 2.6 ms lost the last frame to burn's own rounding, and again with `--fps 30`), a held
  last frame repeated through its end (60 frames at 30 fps, the last held to 3 s, came out 2 s and lost the
  sound under it). Its frame count is the picture's length times the new rate, rounded half up once, and
  bounds the encode (`-frames:v`; `-t 3.983333` dropped the 120th frame of 239 at 60 fps made 30, and the
  count check then refused an ordinary conversion); `cut` and `burn` count the frames they wrote and write
  nothing on any other count (a variable rate on a coarser clock lost 9 of 240 frames without a word), a
  target of no frames is refused before encoding, and a partial file is removed on any failure.
  `burn --fps` caps a picture the rule finds over it, or whose own rate is, then reads what it wrote on its own
  clock (encoding again with the cap when a picture under it only by its own clock's rounding is over it
  there); it only lowers a rate, so a
  rate under a place's minimum is raised by a constant-rate copy (`ffmpeg -vf fps=30`) or a render at 30.
  `social.ts check` fails a file only on what that place documents for the way it goes up: by hand by default,
  `--route api` for a scheduler or a script, where what only an API documents (TikTok's 360 to 4096 px a side,
  its 10:00, its codec and frame-rate lists; Instagram's width, its lists, 25 Mbps, no edit lists, the index at
  the front, progressive scan and shapes from 0.01:1 to 10:1 (a 15:1 file passed); Threads' the same, and 100
  Mbps; Facebook's 540x960, a fixed 24 to 60 fps (every frame within half a tick and half a millisecond of
  one grid, the worst-case fit, one early, late, extra or missing frame allowed, a regular 23.976 a warning: 8 frames dropped in 4 s passed a rule
  allowing a tenth, gaps measured against their median failed a steady 30 copied onto a 1/16384 s clock and
  passed 60 slowing to 57.14; the header's nominal rate is left out of the fit, since a variable file's can be
  wrong; every frame on consecutive slots is tried first, a frame on its neighbour's slot is the one exception,
  and the picture's end is held to the grid's next slot: a 60 fps file on a 1/100 s clock failed, a frame
  moved one tick after the one before failed, and a last frame held 1.033 s passed at 24 fps),
  progressive 4:2:0, AAC-LC stereo at 48 kHz and 128 kbps or more, and 9:16 to 16:9, the range its error
  1363040 gives, its table's 9:16 a note; X's 0.5 s to 20:00; X's API page's formats, 4:2:0, progressive,
  square pixels, AAC-LC (Main and HE-AAC refused), mono or stereo, fail both ways, the web upload's page naming
  none of them; a declared AAC rate is read from a MOV's `wave` box too, where a MOV keeps it)
  fails, and is a note by hand (a 320x320 file, a 2160x3840 Reel and a 20 fps TikTok upload failed by hand); a
  still picture fails everywhere, and a file that records no length (a WebM streamed while recording) is
  measured from its packets, a warning only when that fails too (failing it refused valid recordings); a
  shape is judged as it displays (non-square pixels), sizes by stored pixels; what merely suits every place
  is a note. A picture's length is its frames', from the first shown to the end of the last, when that is
  longer than its stream records (a variable-rate recording whose last frame came 1.6 s after the rest read
  2.417 s, and `burn` and `cut` dropped that frame and the tone under it), never the container's, which longer
  audio stretches. `burn` measures a streamed WebM's length from its packets too (it read none, and cut nothing), and
  holds the picture near 20 Mb/s (CRF 18 alone made a noisy X copy 128 Mbps) and writes
  square pixels, as `cut` and `cover` do (an anamorphic 80x80 box came out 120x80). X counts a bare domain
  as a 23-character link under any ending in twitter-text 3.1.0's own lists, kept whole in their own file
  with twitter-text's Apache 2.0 notice and license text (`audara.io`, `README.md`, `a.camera`; a hand-picked
  list passed `a.camera` at 279 where X counts 294); a bare domain's link ends where its path would start, so
  a query or a port after it counts as text (`example.com?utm_source=video` is 23 + 17); the link notes
  elsewhere skip a bare country-code name (`main.py`). `cover` takes its frame from the track it measured (an
  MKV with two picture tracks gave one's size and the other's frame), and the frame on screen at `--at`, in
  seconds from the picture's first frame, as `shorts.ts` counts, and before the picture's end, both edges
  read exactly on the stream's clock (a seek to 5.99 s, the last frame shown from 5.967, found no frame; 1.5 s
  into a picture of one second, starting 2 s into its file, returned the last frame; 0.35 s on a 0.35 s picture
  passed as 350 ticks times 0.001), and that frame taken by its own time, the seek only saying where decoding
  starts (a fixed half-millisecond step back took a frame 0.5 ms earlier, and laid a transparent video's
  cover on black alone); a stream whose packets carry no presentation time (an AVI or MPEG-PS with B-frames) is
  read from its decoded frames' times, as ffmpeg's filters see them (read from the packets, every frame came one
  early), and its first frame is taken as decoding gives it; any other frame comes out at its own time or the cover
  is refused, as `shorts.ts` refuses it (a stream copy starting on an open GOP's leading frame gave a later
  frame, said to be shown from 0). The end is `pictureEnd`'s, an exact fraction, its period read from the frames
  themselves, and where none is exact rounded down, never up (0.53 s passed a 0.520 s picture, a
  millionth-of-a-tick rounding passed 26/30 s and refused just under 25/30, and a float end passed 2.08 s on a
  12.5 fps picture that ends there). Both names are checked before any work, each against the folders the other needs (a name
  Windows can't hold, a device's name, one past 255 characters), and cover and preview are put in place together,
  the files they replace set aside and put back if either can't be, so a failed run leaves both names as they
  were, and no folder it made: its folders are made one at a time and only those are removed, emptied and never
  through a link (a preview that couldn't be renamed left a new cover behind; a preview named inside the cover's
  name left a folder there; reading back which folders a recursive mkdir made, under Windows' `\\?\` prefix,
  removed folders that were there before, and a junction).
- **Speech without a script.** A talk filmed elsewhere has no timed words; `align.py transcribe` makes them
  on the machine (faster-whisper, free), and they are read before captions are drawn from them. Transcribe,
  `song` (the corrected transcript aligned) and `check` all decode the file where a player plays it: from its
  first displayed frame, a late start and any gap inside the track kept as silence, so song's words land
  where transcribe put them. Turned down: printing an offset to add (wrong after a gap inside the track).
  The first displayed frame is looked for until one decodes, to the stream's end: a copy cut mid-GOP hid
  25 packets before it, eight were read, and a one-second late start was lost to timing from the sound
  alone. A picture with no frame that decodes, or sound with no sample, stops the run instead.
- **A language resolved once.** A translation's folder is `languages/<code>/`, or an older project's
  `youtube/<code>/` that holds its narration.txt; every script reads that one folder, so an older copy is
  named and never satisfies a check, and a language made for one place isn't demanded by another's (YouTube's
  check asks only for the languages its own package has; a package staged in another folder holds its own
  SRT). Older notes are read only for the same translation. `youtube.ts srt`, the older command, keeps writing the
  video's own subtitles to `youtube/subtitles.<code>.srt` in any project while `languages/<code>/` has none. No
  run that hears nothing removes a file, and a run for the whole video that hears none of the narration, or
  would write no spoken cue (only notes: a dub moved past the end), changes no existing file unless it would
  write the same bytes; a word is spoken only when its text isn't blank (a timed space once counted). It stops
  and names the files the upload would read (a short's stretch, its own file), for the user to delete if there
  is no speech now (only regular files plainly this video's that it can read; any other is named with its owner or link,
  or as held open, to leave, and a folder where the file goes stops the run). YouTube's check takes each language's verdict from the
  writer (none while where the narration is heard can't be told): `--print` writes nothing, prints what a run would write and says by its exit whether that guard holds;
  under it the file is compared byte for byte, the same current and different stale, nothing to write is stale,
  a writer that stops is unknown, and the command it shows carries the check's own arguments, the project
  root always (a command run from another project rewrote that one's subtitles, and comparing where check ran
  took `Test` and `test` for one), each argument that needs it in single quotes, literal in bash, zsh and
  PowerShell (in double quotes PowerShell expanded `$Cut`), one holding a single quote given as a list of
  arguments, not a shell line.
  A file that can't be read, or a folder, by any name, is never recommended for upload nor named for deletion, and beside one the advice is only to leave it. Each step on
  the way failed: removing the files itself, then only when every played file was told, then guarding a
  rewrite by its cue texts while the check worked out what the writer would write. Every way the reading could
  wrongly find nothing (a moved take, a hard-linked mix, look-alike names, a locked file) deleted or overwrote
  the uploads of a video that still spoke, and every second copy of the writer's rules had a hole of its own (a
  substring passed a subtitle missing its "No", dropped spaces made "Now here." "Nowhere."). A stale file
  reported costs the user one deletion, a lost one the subtitles, and one decision compared byte for byte has
  no second copy to drift. A dub placement that can't be read is unknown, never another text, so the run stops
  rather than fall back to the original's timing. One for the whole video that writes `languages/<code>/`'s copy
  leaves the older one and names it for the user to delete, since it would be read as current again if that
  copy moved; an existing subtitle file is replaced or removed only on proof that it is
  plainly the video's own (no link on its path or at it, no other video reaching it: its folder, anywhere its links
  lead and on through the links there, each followed to its end), the proof failing closed where a folder can't
  be read or the links reach past 200,000 entries, else the run stops and names the link, `--words` writes nothing in a project video's folder, and YouTube's check calls a copy
  deletable only on the same proof: layout after layout of links reached a file a rule had meant to protect (one
  video's `youtube/` linked into another's language folder, a words folder through a junction, a file symlink,
  a chain of links out of the project and back), so removal asks for proof instead of ruling out cases. The walk
  covers every video's whole folder and every folder its links reach, complete by construction rather than by
  known caption places (a short's caption folder linked between videos was missed), about 0.1 s for 20,000
  files and 0.2 ms a link. Two folders are the same only by the file system's identity (device and file number),
  never by names folded alike (Windows keeps `k` and the Kelvin sign `K` apart, and a walk taking them for one
  missed a link); two names in one folder by the entry each names, never by file number (a hard link's two
  names are two files; a case variant or a short 8.3 name is the entry it opens), and links by their folder and
  name; a name not there yet is compared widely, on every system, so a match refuses. Every comparison of two paths in a run or a
  check is told that way, and where it can't be told it takes the side that keeps a stale copy noticed or
  refuses. An `--out` is the video's own file, whose run clears the older copy, only as that path is spelled, every
  letter as it is; one that reaches it another way, differs only in case, or only reads like it, is refused (a
  hard-linked backup named in another case, a name with a long s, and on a folder that tells case apart a
  `Subtitles.en.srt` of its own, each deleted the only upload). Check compares a file's names by the entry each
  is, not the file they share (150 hard links took 14 s, now 0.2 s), and reads each folder once a run. Turned down: file numbers as the
  identity of names, and taking another path to the video's own file as a file of its own. Turned down: resolving only the known upload places beside a walk that stops at links, and walking the
  project outside its videos and their links (node_modules included); a stretch never removes it (an empty stretch written through a linked
  folder deleted a video's only subtitles). The video's language is the one its words declare
  (`source.language`, or `provenance.lang` after `align.py song`: correcting a transcript once let English
  words ship as French subtitles). Japanese, Chinese and Thai translations are split into words before they
  are spread over speech (a stretch once lost its Chinese caption whole), and a dub counts as placed from a
  text only word for word, runs of spaces as one ("nowhere" isn't "now here"). Khmer, Lao and Burmese, which
  have no Netflix guide, take Thai's rule: 35 a line (Netflix's Thai guide), split into words, joined without
  spaces where the timed words say nothing of them.
- **Nothing written over what is read.** Every script refuses an output that is one of its inputs, by path
  or by file identity (a hard link), the inputs it finds for itself included (a dub's track, the words); a
  stretch never writes in a folder where a whole video's subtitles go, by any name or through any link, existing
  or not, nor under a whole video's name (`subtitles.<code>.srt`) or beside one, wherever,
  nor a voice the language's file doesn't follow. Files
  are written as new ones renamed over the old, so another name for the old (a hard link) keeps its bytes, and
  the new one is a file of the run's own, created where no file was, so nothing left beside it is touched or
  written through (a hard-linked `.part` wrote a short's sound into the original's mix, a fixed `.part` name
  deleted a file the user had named so, and youtube.ts's thumbnails and social.ts's covers wrote through a link
  at their own name). A
  short writes nothing in a project video's folder but inside its `shorts/`, nor in any folder that folder
  reaches through a link, nor over a file its `video.json` names, made yet or not, whatever it reads and by
  whatever name, nor makes a folder at a name it reserves, nor writes where one of its links leads, made yet or not, and a run that would write one of its files there
  writes none (a dub's
  cut sent to `audio/mix.wav` replaced the original's mix; so did the passage's own sound read from `out/`, a write
  through a junction, one through a chain of them, and `shots` over a storyboard and poster `video.json` named
  outside its folder): every write passes one check, the folders known by their identity on disk, not their
  names.
- **Words where they are heard.** One module, soundtrack's `scripts/heard.ts`, decides it for subtitles,
  `snap` and YouTube's check: three copies of the rule differed in every review that read them. First, what the
  recording the words were timed on was, by its sha256: `audioSha256`, else the take the mix's record kept at
  the path they name while it holds (a take renamed or replaced since), else the file there, read; with none,
  the run refuses (words that name no recording and give no sha256 are taken at their own times, the
  convention from before any file was placed, unless the video plays the mix made from them). Every played file that is there is told by its sha256 alone, never its name: a copy of that
  recording, the mix its record made (a hard link to the mix lost its timing when names decided), or neither.
  One that isn't there, or can't be read, could hold anything, a copy of the recording or of the mix included,
  so where the part the video plays could hold a word before the video's end, or could join, within half a
  sample, a part that does (a copy 8 µs off turned one "Late." into two when it went missing), the run refuses
  and names it, and otherwise leaves it aside with a note. A mix record there that can't be read is never no
  record. Names once decided for missing files, by folder rules and look-alike
  spellings, and every rule had a case it took wrongly (a moved take, `B.wav` beside the recorded `b.wav`, a
  missing mix that lost its segment's 1 s); then each missing file was tried in each role it could have, and that
  second model of the file system drifted from the real one (a path spelled another way, a digest a restored
  mix revealed). Turned down: both. The rule now needs no model: an unknown file is unknown, and a sweep that
  puts each missing file back in each role and times every version finds no case where the run commits to
  timing a restored file would change. A word whose text isn't a string, or whose time isn't a number, stops the
  run; a blank one isn't spoken, nor paired into a translated sentence (a timed space once counted as speech, and null became "null"). Then each file video.json
  plays is taken on its own: the video's mix when its record was made from these words (their
  sha256) and it is the mix that record made (its own sha256), wherever it played the file they were timed on
  (each voice block and the music, by its sha256, each with its own placement, to the sample, and only while
  it plays them), or as they are when the file found is the mix itself; the words' own file.
  Their segments put the words on the video's clock: edges to the microsecond as the render cuts them,
  segments that continue each other as one (one clock and windows that touch, each to half a sample at 48 kHz,
  10.4 µs, since the render rounds each segment's at and from to a microsecond on its own and the mix places
  to a sample), a word cut to its segment, left out where none plays, twice where
  one repeats; before a render, the video ends in the whole frames its render will make (its length, as the
  engine adds it up, times the rate, 60 when video.json gives none, rounded: 4.015 s at 30 fps ends at 4.000),
  one function for all three readers. None of
  them: their own times, with a note. Trusting the record alone moved an SRT 4 s for a video that played its
  narration directly, shifted words retimed on the mix a second time, and kept a replaced mix's old timing;
  noting a segment instead of mapping it put a word at 2.2 s that is heard at 7.2; a mix split into two
  segments said "Hello. Hello."; a music file with the words' file name beat their own by its digest; a mix
  segment hid the raw voice played after it; a mix's own length refused a stretch the video plays; a
  recording the mix placed twice lost its second use; a song the mix trimmed was captioned with the lyric it
  cut; and a music-only mix, its record holding the words' sha256 only because the mixer read them, put a
  caption over silence; seconds rounded to the millisecond split one recording at a seam into two shifts
  (0.333 and 0.334 s) and said "Hello. Hello."; the name mix.wav beat the path the words named; and only `snap`
  stopped at the render's last frame; then a path the words named, with no digest, lost the mix's placement of
  that file (a cue at 0.2 s for a word heard at 0.7, none once the file also played raw); a shared name fell
  through to a cue over silence; renaming or replacing that take, the mix unchanged, moved its cue from 0.7 to
  0.2 s, and a mix played from 0.9 s lost the word; one narration split at 8/30 and 40/30 s rounded its
  offsets to 0.266667 and 0.266666 and lost its first piece (no subtitles, and the check passed without them),
  or, a microsecond apart, said "Hello. Hello."; a hard link made since to another mixed take moved a cue from
  1.2 to 0.2 s; a length rounded to the microsecond before its frames were counted lost one
  (49/48 s at 24 fps is 25 frames, not 24); `snap` asked for an `--fps` the engine doesn't; and a take played
  raw then inside its mix, its offsets the same 3,200 samples, composed to 66.666 and 66.668 ms and said
  "Hello. Hello." at a whole microsecond. A translated sentence shows once each time the video plays it,
  each word in the part of it that holds most of its share (placements that play the same speech again are
  a replay; ones that play other parts of it in order, a split: a pause put inside "Good morning." said
  "Hola! Hola!"; one that goes back to speech before it starts another play, and "Red car." played back to
  front had shown "rojo. Coche"),
  and only where every word of it is heard: a sentence played in part stops the run, the earlier file kept,
  until it is played whole, an edge moves, or `--as-heard` says the translation follows what is heard (cut
  from "Do not enter.", "not" left "Do enter." under "No entres."). Pauses cut or added are fine. Turned down:
  asking whether any placement played it, then spreading it into every one ("Hola mundo." over a pause), and
  spreading it over the words heard on its own ("Hola!" over a kept "Good", until "Do enter."); YouTube's
  check warns about such a sentence, since it can't tell whether the subtitles say what is heard. That logic
  lives in `heard.ts` too, so the check reads the same sentences. Every cue ends after it starts and starts
  after the one before ends, after clipping and rounding: one left with no time joins the cue before, or the
  run stops (a clipped translation wrote a cue ending before it started, and `captions` dropped it; it now
  refuses one). An edge given to a stretch counts to a microsecond, and `snap` prints its edges exact
  (1.3666666666666667; rounded to 1.3667, a sentence starting at 41/30 s came into the captions), a
  project's rate as it declares it (29.97 is 2997/100 to the engine; taken as 30000/1001, a sentence before
  the edge came in), an edge in a pause rounded inward inside it, and the words it reports always the words
  its frames hold (a selection between two words reported none and took in both). `mix.py` records each voice block's and the music's place in samples for
  this (an older record's plan is read at 48 kHz, as the mixer read it). The
  engine's scenes still read words.json's own times: a video that places its voice elsewhere shows its words
  early there, which the subtitles don't copy.

Considered and left out: a skill for languages (its description would compete with soundtrack's and with every
delivery skill's, and its work is soundtrack's: timed words, voices, mixes); a skill per platform (eight
descriptions saying the same thing with different numbers, where one table of limits keeps them comparable);
shorts inside code-video (a short is a cut of a finished video, often not made with audara, and code-video's
checklist pulls toward building); posting through each place's API (keys, app review, and a post the user
doesn't see before it is live); a caption file instead of burned captions for YouTube Shorts (not documented in
the Shorts player); and models that reframe by themselves (heavy to install, and an audara video can be
recomposed exactly).

### A house style you can name: Nutlight

The user's channel settled on a look over seven revisions of a 14.5-minute explainer: squirrels act out the
ideas in luminous geometric worlds, scenes flow into each other with no hard cuts, and the music is cut from
the user's own library. They wanted it repeatable without a session reading the old project (history.md,
0.9.0). `nutlight-style` holds it:

- **A skill that loads when named, not a default.** Its description asks for the style by name ("in the
  Nutlight style", "estilo Nutlight", or a project whose STYLE.md names it). A video about squirrels that
  doesn't name it gets code-video's usual open look. "Nutlight" is a made-up word so no ordinary request
  matches it ("squirrels-style" would).
- **Direction and a kit, not a pipeline.** It says what the style asks of each step code-video and
  soundtrack already take, and its kit draws what a channel's identity can't leave to each run: the
  squirrels and the stage they live on. It isn't a reference pack inside code-video (a pointer in a full
  SKILL.md, music out of soundtrack's sight, unreliable loading by name), nor a personal skill outside the
  plugin (it drifts when the steps it names change).
- **The project carries it.** Scene authors, critics, later sessions and a clone never see the skill. When
  it's named, the lead copies the kit into `src/nutlight/` and the reference images into
  `docs/style/nutlight/`, and writes `docs/STYLE.md` from the style template. The style's defaults sit on a
  "From: Nutlight style" line apart from the director's Decisions, so a later note can overrule a default
  but never the other way round.
  A scratch project can start with the short scene in the guide for either stage or for
  pixel art. Setup takes the code directly from the guide so an example run exercises what
  the reader will copy. A full production scene has more moving parts than a first test needs.
  One guide builds a radio with a face and a flexible antenna. The same new character
  plays in two shots with different cameras. A light travels between them, so a new
  painter can be tested on both stages without building two sets first.
  A separate acting sheet shows six gestures. Changing the costume there tests a free arm,
  a fold and both grips without the surrounding set. Looking down at a tablet changed the
  clearance beneath the chin, so rehearsal checks the final nod along with the grip.
- **What defines it, and what stays open.** Fixed: the construction (geometry, no outlines, soft gradients),
  the squirrels' design, light with a source and three planes, ideas acted out, words in the world, living
  motion, transitions through the world, a library-first score. Since the director named it, the Avoid
  list steps aside for what defines it (navy and teal worlds, glowing screens, luminous glass). Each video
  keeps its own subject, story, settings, cast, length and tracks.
- **The cast is code; the rest is craft.** A first version shipped words and images only, and its first
  real run drew a different animal: a design that took seven revisions can't be re-derived each time, and a
  channel needs the same characters in every video. The TypeScript kit gives every video the same
  rig and stage to cast from and extend. The references keep the lessons that aren't code. A project's kit is its own copy, so a newer skill never changes how a finished video looks.
- **Two ways to stage the same drawings.** The 2D Stage paints in call order. Its `depth` doesn't sort
  draws, since the kit can't know which parts belong together (history.md, 0.11.0, "crossings and
  the brows"). For real depth, DepthStage puts those same drawings in three.js with a perspective
  camera. A moving drawing goes straight into a texture on the GPU. The floor, steps, shadows,
  occlusion and apparent size come from positions in the world. Upright drawings follow the
  camera's heading. Facing and which hand holds what stay with the action. Turning the characters
  into models would change the drawings. Shifting flat layers wouldn't let a camera pass between them.
  Moving the camera in a straight line between two views could take it through the subject.
  An arc can instead follow a moving mark, changing angle and apparent size independently.
  The travel comes from the two views at the time of the sample, even on a backward seek.
  A wide pan could reveal the edge of a distant painting and tip its horizon. A cylindrical
  panorama uses the angle of each ray. The lake stays level and the far bank stays put as
  the camera moves. Nearer drawings still change size and cross in front of one another.
  Even a small pullback in 2D can uncover a strip above a painted roof. Measuring the
  room left at each edge in drawing units lets a painter extend just that side once.
  Adjusting scale separately on each frame would move the background against its fixtures.
  A light painted into the sky can supply the direction of cast shadows and the rim on each
  drawing. A fixed highlight on the card put the light on the wrong side as the camera passed.
  A local lamp has a position as well. Its halo used to stop at the floor. A pool on the
  receiving face follows the bulb, even as the floor tilts. The same position lights a hand
  nearby. Each drawing takes the part of the light's reach that crosses its plane. The scene
  knows which surfaces to include. That keeps a small light from needing a shadow map.
  A close shot can spend more texture on empty space than on the actor. Rehearsal can measure
  the drawing through the whole move. A single crop keeps the pivot still and leaves room for
  a hand or ear that swings widest between key poses.
  A pan across a frame made in pieces could make the glow of a rail erase the roof behind
  it. The pieces sort at the assembly's pivot. Using the centre of the camera for the entire
  set reversed the edges of flowers seen against the side of a distant building.
  Two translucent drawings in one plane could still reverse their blend at different
  scales. Their depth keys differed by rounding alone. A small preference for creation
  order in the sorting calculation breaks the tie without moving the ink or changing
  the player's sorter.
  A sheet at an angle has no one depth to sort by. A ladder leaning on shelves was drawn before
  them, and a strip of bare wall showed under each rung. Where two such sheets share a patch of
  the picture, a point that lies on both now says which stands in front. The middle of the patch their
  boxes share was not enough: a strip at a slant need not pass through it.
  Where the pieces meet edge to edge, even a fraction of a clear texel can flash between
  them. A repeating wall or floor can use a single surface with the texture wrapping across
  each join. The painting fills a whole number of texels even at a fractional scale.
  For a short row with visible ends, one wider painting keeps soft edges and lets the
  details vary from bay to bay.
  A rope painted between posts came to a point when the camera passed near one end.
  Turning the whole drawing to face the viewer would pull it off the posts. Instead
  each narrow span turns about the line between the marks. The same centre line can
  carry a travelling light or test the dip against a solid.
- **Touch and clearance.** A hand may meet a projected mark and still be a metre from it. A moving
  card can align its plane with the actual mark and solve the arm in that plane. A finger can also
  clear a switch at both ends of a reach and go through it halfway. A surface normal checks the
  approach and withdrawal, and squares the finger pad to the surface. The same pose function can
  be sampled between frames before rendering. Simple strokes along a limb, outlines from the
  painting and local boxes around obstacles catch crossings even as the camera turns. A round
  guide for the chest missed the shoulder of a slim character and reported the belly of a wide
  one in the floor. The guide now shares the drawing's curves. A brim or a pocket can lead a
  turn past an obstacle. Each takes its clearance from the same curves as its paint. The
  straps move with the shoulder even when the pocket slips behind the torso.
  An overlap in the picture alone
  doesn't imply a collision. A conservative bound can report one where the drawing clears.
  Check the crossings on stills too. On a walk around a planter, a route that cleared the
  feet still caught the tail. A path can now leave room for a traveller around a few fixed
  obstacles and round its turns at setup. The player reads distances along that same path.
  A hand can clear a narrow barrier at two consecutive
  samples and still have gone through it. Rehearsal tests the path of the joints in each
  obstacle's frame, even when both drawings are clear. The history belongs to one rehearsal.
  A simulation advancing from frame to frame would make a seek or a different sample count
  change the pose. Clearance of the hands alone misses an elbow passing across the face.
  The same curve as the sleeve can test either arm against the head. An intentional cover,
  such as a hand shielding the eyes, stays a choice for that shot.
  At a handoff the two actors need different handles on the same drawing. Repainting
  the object for each hand would cover the first set of fingers. Both wrists solve against
  one moving reference. The fingers close over a single drawing of the object and return to
  their resting angle as the grip opens. A switch at zero weight made the last turn jump.
  Both grip marks follow the palm even when empty. Using the forearm direction until a
  finger pointed could shift the mark ten units in a sample without a visible jump in the arm.
- **Stairs and slopes.** A height under the body puts one foot in the air and another inside a step.
  A ramp follows the surface under each sole. On a solid deck, the walk can read the top face
  itself. A separate floor height left both feet inside the timber even though the projected
  marks were exact. The face can turn and tilt in another group. Rehearsal compares each
  landing with the solid in world space.
  On stairs a foot plants on a mark while its partner lifts
  over the next edge. The plume rises over the higher treads on a descent. The two shadows use those
  same landings. Each step can take its own cast shadow without shading the space underneath.
  A long run of identical surfaces shares drawing calls. Each keeps its own contacts. The shadow
  uses the same instance transform as the face, since even a rounding difference at that depth
  could leave a hole in the shade. Sending world coordinates straight to a group lost
  precision on long moves. The stage now puts the camera transform into each drawing and
  step before rounding, and puts the group itself at the camera. That keeps the same
  world positions for shadows and contact checks.
  Where light and dark faces meet, a bright hairline could break into dots in motion.
  The two faces can take the same narrow trim when painted. On the organ keys this
  made the join about as steady as four hardware samples per pixel, without a second
  set of colour and depth buffers. Moving the camera between samples could send the
  adaptive render to its limit even on an ordinary turn.
  A seat painted around a hip pivot can hide the curve of the rump. A solid bench needs the
  actual lower edge on its surface. The seated lean bends the torso over that contact. The
  shoulder and clearance checks use the same bent surface that draws the fur.
- **What a reach means.** The rig aims the middle of the paw. Moving that point to the fingertip for all
  reaches would break grips. For a fingertip tap the kit solves the arm all the way to the finger, then
  gives the usual rig the paw's middle on that same forearm. It also exposes both arms' joints and the
  anchor it uses to draw a held prop. The arms stretch independently so that a longer
  reach leaves a tucked paw alone. Two-handed poses set both lengths. Either paw can point, since the
  gesture in 08 goes across the chest. Several actors can share one object. The rig can leave the selected
  forearms or paws until after the scene draws it. Painting the panel last hid the fingers. Painting the
  whole squirrel again over the panel hid the glass and doubled the opacity of a fading actor.
  When a hand stays put, an elbow can still move in depth. The two parts of the arm project
  shorter as the elbow turns towards the viewer. A closed grip limits the turn. A short reach
  at a steady hand speed could still whip the elbow around. A timing curve built from the
  movement of the joints spreads that work over the reach and preserves the contact times.
- **A default, not a fence.** The kit keeps what defines the style the same across videos and limits nothing
  else: a shot it doesn't draw is made with code-video's full range, a video in another look doesn't use it,
  and a change for one video stays in its files. The user asked for exactly this once the kit existed.
- **Light that reaches the actor, motion that arrives.** The director's two favourite frames from a studio's
  explainer (a key's green light on the fingertip and the face; a teal pool round a character in a purple room)
  asked for light that ties a character to what it does (history.md, 0.19.0). The kit draws it, so every reader gets
  it the same: a `Source` (a lit key, a screen, a lamp, a lantern) paints the edge facing it in its colour and turns
  the surface close round it to that colour at about its own value, shaded inside each sprite's own composite (the two
  that show most on a part at once). Each eye catches the light inside the iris so that the eyelid covers
  it on a blink. Under a broad lamp the dark pupil keeps its value.
  A third light can replace one abruptly. A scene can group nearby lights into one broad reflection with
  `lightBank`. Only the scene knows which belong together. Averaging opposite ends of a panel would light its
  middle, and dimming competing lights at a tie would lose steady light. `drawShaft` lays a pool in the light's own hue with a shaft above it. No skill text asks for
  it: the kit's README names it (history.md, 0.19.0). `poseKeys` stages a change part by part by default (the gaze, the head, the body, then the paws;
  the tail and the ears following through), since the text already asked for overlap and no code did it; `plain`
  keeps the old blend. Turned down: characters washed in the room's colour (that studio's monochrome blue figure),
  since Nutlight's squirrels stay warm under every light; an added cyan, which on orange fur adds up to white, and a
  mix over the whole reach, which greys it; drifting soft foreground shapes (they read as pebbles, and the Stage's
  blurred still foreground already gives the depth); a wedge of light as a transition (it needs a blackout, and
  `worldUnder` carries five kinds); purple-and-teal worlds (each setting keeps its rig); a check in look.md that a
  light reaches the character beside it, which did not pass the taste gate (history.md, 0.19.0).
- **Soft things bend.** Asked for richer drawing and more fluid animation in everything the style draws, nearer
  its references (history.md, 0.20.0), the kit's stiffness came down to one thing: every sprite was a rigid card,
  so a tail, a plant or a tree could only turn about a point. `Stage.sprite` takes `bend`, an arc from the art's
  anchor worked out in the vertex shader (the quad cut into strips; its three numbers ride in spare components of
  two attributes, the shader being at WebGL2's sixteen), and the kit's own motion uses it: the squirrel's tail
  trails its root in `alive`, `walk`, `hop` and `poseKeys` (a pose's `tailBend`), by little enough that it still
  moves as one rounded form. `alive` glances now and then where a pose doesn't direct the eyes, which motion.md
  already said it did. A look that comes in fades the glance, and a turn says beforehand when it will blink, so neither
  is cut short (0.31.0). For settings the kit gains what the references show and scenes had to improvise: a cloud
  afloat, a strip of meadow, steam, glints on water. The tail's bands are painted crisper, nearer references 02
  and 07. No skill text changed: motion.md already asks for shifts of gaze, stirring leaves and shimmering water,
  and the kit's README names the new parts. Turned down: cutting a sprite into turned strips on the CPU (seams,
  and many times the sprites); drawing the character twice through a flipped projection
  for polished floors (the later reflection uses pixels already drawn); a squash that widens the body as it shortens (the
  head, the shoulders and the arms hang from its height alone); glances over a gaze the scene directs. The
  squirrels' faces and bodies were left alone that round, as the channel's characters; the next one redrew them at
  the director's word (below).
- **The same world, drawn as the references draw it.** The director then asked for every element at once: more
  polished drawings and smoother, more expressive movement, still the Nutlight world, the reference images as the
  target (history.md, 0.21.0). Beside the references the kit differed in how a form is built, not in its details. A
  reference tells a form with a few flat tones and crisp planes, and the kit airbrushed; a reference's far tower is
  a dark shape with lit windows, and the kit's was a pale slab that pulled the eye from the action; its light lies
  on things, and the kit's hung in the air as veils; a reference squirrel has a chest, a muzzle and a tail that
  stands behind it. Parts redrawn nearer the references did not agree where they met (a tail redder and darker
  than the body it belongs to, lights as bright far off as near), so what holds the picture together is now a few
  rules in code and no longer each painter's taste: one shading recipe for every fur mass and the tail a step under
  the body; one rule for distance (a far thing sinks into the air, its lights stay and dim by plane, a pale thing
  that is no light says so; by day a far tower keeps a lit side); light that lands on what is behind it; a tower
  whose bright lights are few, so it stays under the action; and motion that arrives from rest and settles (a
  walker's feet stay where they land and with its pace a walk becomes a run, a standing pose's feet stay on the
  ground while its body leans and stretches, a pressed key sinks and comes back, the helpers ease). Judges who were
  not told which kit was which took the new world and the new body's drawing, and the old kit's face, poses,
  walk-in and hop, for reasons that could be drawn. So the face from the front is reference 01's (cream that rises
  over each eye and runs into a wide muzzle, fur in a V between, tall tufted ears) where the redraw had ringed each
  eye; each pose has a line of its own where they had shared one torso; a quick walk changes its silhouette where
  it had slid a seated figure along. A hop crouches longer and deeper and stretches as it leaves. That version
  cut from one head drawing to the next between frames because a fade inside the shutter showed two heads.
  The kit now projects a single face through the turn (below). No change to art direction. The look and motion guides
  already ask for all of it (look.md's soft gradient inside each mass is here a gentle drift under flat planes;
  the judges asked for more, and it was left as it is). Turned down: a grade in post (the palette is the
  grade), a darker sky, more vignette or grain; lights kept through the air by day (far bars went white-hot) and
  far lights as bright as near ones (the city outshone the squirrel); mist at every far tower's foot by default
  (it greyed the foot of a tower that stands on something: it is the option `mist`); a tail
  as light as the body (it ran into the back and the head) and a darker, redder one (a slab that showed and hid
  with a sway); new fur hues or a larger head; an honest muzzle depth (a fox); calmer `pop` and `spring` defaults
  (they would restyle every scene: a calm pop is an option); a wind-up before every change of pose (mannered); a
  pale rim on the back to part it from the tail (a pale rim read as an outline on the old ears); feet that follow
  a change made to a pose after `alive` or `aimed` (those two are the last layers instead); one batch for every
  far light that lands on another (it changed the picture, so overlapping bright ones still cost two draws each);
  a general perspective ground.
- **The poses between the references.** A held view matched more closely than the move into it.
  In 0.27.0 the rig projects one skull, cheeks, eyes, muzzle, ears and headgear for each angle, including
  the instants sampled within a frame. The chest takes some of the turn. The heels keep their marks.
  The warm band in an iris used to run straight across its lower edge. A crescent follows the
  gaze now. The upper lid shades it and the bridge hides the far eye as the cheek turns away.
  Near the end of the turn the rig eases the remaining distance. Evaluating the whole
  distance rounded just past the endpoint and brought back the front view of the chest
  for a fraction of a frame.
  The seated view from behind shows one knee on a chair. A walk away from the lens needs
  two independent heels. The standing view from behind uses the same foot marks and grips
  as the front. The plume comes forward. The upper arm can show over the back while the
  wrist passes behind it. Those choices belong to the drawing on either stage.
  Letting the sun trace every edge of the back lit the join between shoulder and torso.
  Moving it to the whole arm put a bright ring around a bare wrist. Now the light follows
  the sleeve's outer curve and tapers away at both ends.
  A single contour runs from shoulder to wrist, with the same light on both sides of a bend, even when a
  prop comes between them. Fingers curve onto the keys one hand at a time and straighten to point.
  The tip still meets its target as the finger opens. A free arm seen from the front can pass
  through the viewing axis. Mixing its control angles directly made the forearm reverse
  halfway through a gesture. The kit blends the projected bend and the direction of the
  upper arm, shortening the forearm as it turns towards us. A straight elbow leaves no room
  for further opening during follow-through. Snapping to the nearest drawing would leave a
  visible step at slow speeds.
  Folding the arms exposed the join between the wrist and the paw and a string of small
  shadows under the elbow. In 0.28.0 the wrist turns into the hand along the same contour.
  Shading follows that contour through the bend. Pressing a key from above used to leave a
  notch where the wrist met the hand. The back of the palm now follows the forearm's angle
  and width while the finger stays on the surface. That join is for fur. On a suit it read as
  a stain, so the sleeve ends in one clean edge with the paw inside it, as in 04. The edge
  faces a third of the way from the hand to the forearm: square to the forearm, it cut a
  hanging paw down to its fingers. Drawn over a prop, a suit's hand brings the last of its sleeve
  along. Without it the prop showed through at the wrist, and with the paw's own heel laid over
  the sleeve it looked like a mitten. The outline of a limb is all straight lines, none more than a fortieth of a unit
  off its curve. With arcs in it, Chrome on an integrated GPU filled a folded sleeve wrong about once in a thousand, and
  a corner shot out of the arm for one frame. The cast shadow follows common tangents
  along the sleeve and fingers. A coat and the fur beneath it keep their own colours. The
  projection and lighting of each receiving surface are computed once along this path.
  A wave leads with the elbow and lets the wrist catch up. A fold guides the nearer paw
  around the other one before the forearms overlap.
  Storing a texture per angle would keep growing. The Stage reuses a small surface per changing part
  visible at once. Sharing one canvas across a pending batch changed earlier characters as well.
  A resting hand, foot or chest uses the same pixel grid as its moving version. Packing those drawings
  into a larger image used to shift the outlines slightly at the first hint of motion. Small
  drawings now share rows on a fixed pixel grid. The gap around each one keeps its neighbours
  out of the smaller mip levels. A repeated pose can reuse its paint at the same scale.
  The first upload of a surface can round its edges differently. It happens before drawing, including
  after revisiting a scene whose textures were released.
  An edit can start building a replacement while the player is still drawing the old scene.
  Retiring the drawings in the new constructor emptied the set and could free a group twice.
  The scene releases them at the swap. A first draw retires an older stage with the same
  entry in that player if its scene omitted cleanup. Setup work such as drawing a palette
  in 16-bit stays outside that handover. Painting after an async load can name
  the owner because other scenes may have drawn in between.
  The cast reserves the same slots even as it leaves the frame. Only a visible sprite needs
  fresh paint. Testing the corners of a turned drawing saves work on a tracking shot while
  bends and lights that can extend beyond the corners keep a wider margin.
  The far eye thins and fades as the head turns. Changing the opacity of a gradient on that
  first turn stalled the upload of the changing drawings in several shots. Every gradient on the
  cast puts its opacity in its colour stops, which keeps the reflection through the turn.
  Static paint stays on the CPU until uploaded. Changing contours share reusable surfaces. A held
  gradient on an accelerated 8-bit canvas could differ slightly from the same pose after a seek.
  The kit paints these small pieces at half precision and rounds once on upload. It falls back to
  the engine's CPU path where that precision is unavailable. The CPU path alone cost more than
  twice as long to paint and read back a busy 4K shot. Emptying a perspective scene to its sky
  colour each sample keeps the previous frame from showing through translucent scenery.
  The cast sheet fits the costume and the largest size needed on screen. Sending full-size sheets
  for distant figures cost more than the extra detail showed. A vest limits a turn and a suit hides
  the chest. Keeping those unused pictures on every actor pushed a cast of six over the scene budget.
  A custom pass can still ask for them. The scene that owns the actor pays for them then.
- **A scene with the cast in it.** Studying 01–08 together exposed gaps that a row of isolated props hid.
  The kit now draws layered ridges, islands and round crowns for the lake, a glazed dome and clothed
  cast for the moonbase, shelves and chairs for the cabin, and glass instruments, processors and several
  roof shapes at both city and tabletop scale. A low sun lights the edge facing it. The room light still
  separates a character from the background on the opposite edge. For a glossy floor or water, the Stage
  reflects a strip of the finished scene. This keeps the feet, moving lights and reflections together.
  It also reflects the background in that strip, so the scene chooses the bounds and adds foreground
  pieces afterwards. In perspective each reflected drawing follows the distance to a common plane.
  A moving wheel exposed a hole in a painted reflection. The hull and wheel can now repeat their
  live drawings in the water. Ripples follow the surface so the parts share one pattern through
  a turn. Wobbling each picture separately would drag the water along with it.
  The reference images stay guides. The kit builds the forms from geometry and colour.
  The light, section through a surface, rows of windows, foliage, moving reflections and clouds
  also work separately. This lets a new setting share the finish without redrawing a specific room.
  In a pullback, the cut end of the roof used to read as one straight bar. Each row now has
  its own edge, lit by the sky. A single vine can follow a shelf or frame the whole shot.
  Its leaves follow distance along a curve and keep their places under a moving light.
  A drawing inside a picture frame was running past the mat. An inset crops a drawing on
  a page, panel or prop, keeping its proportions and the coordinates of any marks inside it.
  It can use pixels from a sheet or paint at the new size without another texture.
  A bridge can carry a moving signal or a train. Both use the same curve for the deck and
  the load. Only a train needs the extra pictures and the distances between carriages.
  Even a small cabin can float above a jagged cliff when the scene uses the original
  guide points. A footing follows the final outline and bears on the highest spot under
  the full width. A narrow overlap of the two fills closes the seam from antialiasing.
- **The body leads and the loose parts follow.** Every pose could match its reference and the acting still
  looked like a puppet's: the arm lifted off a body that took no notice, the eyes moved in a still head and a
  lean tipped the torso like a board. In 0.31.0 the hips take part of a lean and the spine bends for the rest,
  so the rump stays over the feet. A look starts in the eyes and the head comes after them. A gesture starts in
  the hips, the hand opens at an even pace, and a long reach takes the weight along. The contact still decides:
  a hand that already holds something keeps the body where it was, and a head or a nod the scene set stays set.
  It takes the body over as gradually as it closes. A rule that only asked whether the other hand had begun to reach
  moved the head 30 units in one frame. One hand goes from mark to mark in the same way. A pose used to have room for
  one mark a hand, so the second wiped out the first, and a finger that had pointed at a button fell to the chest
  before it pressed it. The arm now knows both, and goes across (`hands.ts`).
  A hand on its way may not change at once either. A grip beside a surface was solved again from where it had been
  lifted to, and the elbow could come out on the other side, so now it is lifted as it is drawn. In profile, where
  neither half of an arm can come toward us, the arm bends to it with its own lengths. A surface keeps a hand out from
  before the hand leaves for it, or a paw would come up through the table. Whatever took that hand next, another pose,
  another mark or something to point at, forgot the table from one frame to the next. Now the table lets go bit by bit.
  An arm that turns (`swivel`) turned about a point in line with the forearm. On the way the paw still hangs from its
  wrist, so that isn't where the hand is, and the turn took it off its way and once into the wall it had been lifted
  from. Now it leaves the hand where it is drawn. In profile the way over the lip of a table could lead the hand behind
  its own shoulder, and the elbow went right round. It stays ahead of the shoulder. The far paw became its mirror image
  on the first frame of a press or a two-handed hold. How far a palm has turned over is a number now, and half way the
  paw is drawn the same on both sides.
  What trails (the tail, then its curl, and the ears) needs to know where the body was a moment ago. `perform`
  asks the act itself for its last second and a half, so a frame is still a function of time and a seek finds
  the same tail. The scenes rehearse the pose they draw, with the follow-through in it. The looks back are five
  frames of sixty apart, so all but the newest were made for an earlier frame. `perform` is made once for a scene
  and keeps them, and a frame asks for the act about once instead of seventeen times. Keeping them has a price: an act
  that reads what another act moves, as one squirrel looking at another through a camera the first one's act had set,
  drew one frame when played and another after a seek. Those belong in one act. Now and then `perform` asks again for a
  look it kept, and the console says so if the answer has changed.
  Turned down: a wind-up before every gesture (mannered, as in 0.21.0), a simulation carried from frame to
  frame, and body movement added after the hands are solved (it pulls them off the thing they hold).
- **Acts overlap.** A scene rarely has one thing going on. He looks at someone while he turns, breathes with a hand on
  its way, points as his mood changes. Each act had been checked by itself, on a pose at rest. Laid over one that was
  still changing it could move something from one frame to the next: the eyes as a turn began, an elbow as the pose
  under a hand on its mark gave way, a blink the next pose knew nothing of. The rule is now that whatever starts, ends
  or gives way amounts to nothing at that moment, whatever it is laid on. An arm goes from pose to pose in one way,
  with a mark or without. A hand between two marks is drawn from two arms, and what changes one changes both
  (`eachArm`). A pose passes on the times of its own blinks, so `alive` leaves out one of its schedule's beside them.
  What a scene sets on a pose itself stays as set, and it may start from nothing too: a nod keyed up from 0, a foot
  lifted off the floor.
  Such a moment lasts one frame, so nobody finds it by watching. It took a search: random acts on top of each other by
  the thousand, each step that looks too long halved until it is a fast move or a jump. The unit tests keep one of
  every kind that turned up.
- **A setting moves without being asked.** The references are stills, and a scene built to match one was a
  still with actors in it. One wind, a function of time and place, now reaches the grass, the crowns, a flag
  and a mill one after another. A painting says how it gives when it is baked: where its roots are, where its
  tips are and how far they travel. The shader moves the paint inside its own card, since painting the grass
  again on every frame would cost far more than the shot. It never reads past the drawing's own edges, where an atlas
  has another one. The sprite shader was already at WebGL2's sixteen
  attributes, so on the Stage a drawing that moves is a batch of its own with the wind in its uniforms. A far
  view is painted in layers that measure like the one picture they replace, so its clouds can cross the sun
  behind ridges that stay. The sun's path slides on the water. `hover` lets a camera at rest float by a few
  pixels. It is an option because a held frame is sometimes the point and a join needs the exact one. Turned
  down: a camera that never stops as a rule.
- **A richer picture still opens quickly.** The preview is reloaded all day, so a scene can't pay for its look there.
  Halfway through 0.31.0 every example opened later than before, for things nobody would have missed, and the director
  noticed. Four things were waited for, and each had its own answer.
  The graphics card compiled one shader after another, each when something first drew with it. The first stage of a
  page now asks for all of the kit's and the engine's at once, and the driver works on them side by side while the
  scene paints. A project with an older engine still gets the kit's share.
  A shader was longer than its job. The planet's wrote out two dozen noises one after another, which kept the compiler
  busy for seconds. A rock, a living world and a chart are shaders of their own now, and each asks for its noises in a
  loop whose length the compiler can't see.
  The rehearsal draws nothing anyone sees, and the picture waited for it. In the preview it now runs after the first
  frame, in slices between the others, and still stops the scene with the same message. A render waits for it as before,
  since a file with a broken contact in it is worth nothing.
  The rest is paint. A far hillside wore tens of thousands of trees, each painted lobe by lobe. A tree, a flower or a
  tuft of grass is painted a few times and stamped, thousands of marks in one tone go down as one path, and a nebula is
  worked out on the graphics card. The examples hold more than they did in 0.30.0, and most open in half to two thirds
  of the time.
- **A hard edge is paid for many times over.** A final frame is the average of pictures taken while the shutter is
  open: 12 to start with, then 36, 108 or 324, until two halves of them agree. The edge of a block, or the line where a
  floor cuts off the paper that stands on it, falls on whole pixels. As the camera moves it keeps the halves apart, and
  one frame of the post office took nine times the pictures of another. Once the world is drawn those lines are gone
  over again, one pixel wide, and each pixel takes in its neighbour from across the edge by the share of it that lies
  there (`edges.ts`). It costs less than a tenth of a millisecond and works from what the frame already holds, so a
  frame drawn twice is still the same frame, and a held one has clean edges too. The other half of the cost was
  painting a character again for a move nobody can see. His pose is put on a fine grid before he is painted, so
  pictures that fall on one point of it share the drawing, and what is drawn still depends on the pose alone. Turned
  down: multisampling. It saved as many pictures, but where see-through drawings overlap a frame drawn twice came out a
  rounding step apart, and in full floats each picture cost up to twice as much. Turned down too: a coarser grid for the
  whole body in a turn. It took a third off, and slow breathing would have ticked.
- **Painted in the order the references are painted.** Enlarged, they put down a lit silhouette first and then
  the same lobes in the body tone, moved off the light. Light is left only on the sunny side, in two or three
  tones. The kit had painted the body first and lit each lobe on its own. Lobes of one size at even steps read
  as a comb, a saw or fish scales, so crowns, clouds, rocks and the firs on a ridge are uneven by construction.
  Lamplight mixed straight into navy goes grey half way, and sent round the colour wheel it turned every lit floor and
  sky pink. With `litBy` a surface keeps its own colour at first and then goes over quickly, so a navy panel under a
  lamp turns bronze and then gold. A far tower or a rack is a quiet dark shape with a few warm windows, and one or two
  rooms with someone in them carry the scale. Turning the light never moves an outline, so a setting can be relit
  without its trees changing place, and one seed is the same city after dark. A camera that comes in magnifies the
  paint, and reading it in straight lines between texels showed as stairs along a slope. Paint drawn well above its
  size is read with a cubic now, since a sheet baked larger for the closest frame would fill the scene's budget.
  A prop's box is measured, not guessed. The boxes worked out by hand had cut the lid of the laptop in two shipped
  scenes, one of them the starter that sessions copy, and nobody had seen it. `bakeFit` paints the prop small once to
  find how far it reaches. A wall or a sky keeps the box its author gives, since there the cut is meant.
- **As much colour as before.** Shown both kits side by side, the director preferred 0.30.0's colours in every scene.
  The average amount of colour had gone up, so the average was the wrong thing to watch. What had gone down was where
  the eye goes: the darks were paler, the lit accents fewer, and hues that stood apart had been drawn together toward
  pink. Each place now starts from the older one's values and hues, compared at the same size, and what is new comes
  on top of them. `vivid` gives a colour more of itself without making it lighter. A blue mixed with an orange loses
  its colour, so a lamp's reach has a clear edge there and doesn't fade across the whole wall. The light a lamp leaves
  along warm fur was cream laid half over deep orange, which is pink. It goes through gold now.
- **A place is made of what someone keeps in it.** A wall of equal books and a row of equal windows read as a pattern,
  however well each is painted. The references fill a room with its owner's things and a view with other people's
  lives. The kit paints those too: shelves with uneven rows, a globe, an hourglass, a jar of nuts, a ladder and the
  window's light across the floor (`room.ts`), columns, an inlaid floor and a watchtower of stone (`stone.ts`), birds
  and petals on the wind (`aloft.ts`), and a bay with lived-in terraces, ferries and searchlights (`vista.ts`). A
  gallery's wall can be books from floor to ceiling, and it says where each shelf is, for the one that has to light up.
  What people read is there too, a page and an open book. All of them take the setting's light, so a new room is a
  choice of pieces. A copy beside its original gives the trick away: four clocks one above another, or the same print
  at both sides of a window. A shelf goes through eight things and a frame through five prints before one comes again,
  and neighbours start at different ones. Warm light and movement draw the eye wherever they are. An office with its
  lamp on had stood right behind the gold contacts of the starter's processor, and they were lost in it. A gallery is
  told which stretches of its wall have something before them that has to read (`clear`), and keeps those blue and
  empty. The six gestures had acted on an empty backdrop and now each has a room. The rover went back to the compact
  shape it had in 0.30.0, which the director preferred to a larger one with more machinery, and is drawn with more care
  instead. Turned down: butterflies, whose outlined wings read as clip art at every size tried.
- **A load is one thing to ask for.** Holding something in both arms took two marks, a clearance under the chin, a
  lean and the sway of the walk, each solved by the scene. A session new to the kit found four helpers and none that
  did all of it, and its load hung from one paw. `carry` takes the picture of the load and the pose, and finds a hold
  that both paws reach with their elbows bent. It gives way to the chin and to an arm about to straighten along one
  smooth curve. A first version corrected each frame after the fact, and the load twitched at a run. The next began to
  correct the moment the load left its table, which showed as a jump, and took the wrist to be freer than a closed grip
  is, so a paw could miss. The correction now grows from nothing as the load leaves, and is measured with the fingers
  as they will hold and the shoulder as far forward as it will come. Measured without that, the arms seemed too short
  for a tipped load and pulled it up into the chin. In profile the load is painted between the far arm and the body.
  Over the near sleeve the paws floated on it, and under that sleeve the shoulder showed as a stump. From the front the
  open paws had lain on a box like two loose hands. Arms laid right over it held it well and hid what was drawn on it,
  and a page nobody can read is no use in an explainer. The label of a mail tube and the corner of a tablet had gone
  the same way. So the arms stay behind what he holds and only the paws come round its edges. Where a paw belongs well
  inside the edge its arm lies over the load after all, or the hand is a loose one again. A pick-up starts with the
  open paws behind it as well. They swing out until they are clear of its sides and close round it from outside. Any
  sooner, and they seemed to come up through a slit in the page. Faded in, they looked like paws seen through it. So
  the load is drawn in two parts, what the paws have passed behind them and a slice still in front, which narrows to a
  line between them. That takes a drawing in one piece. Of a picture in layers each would show the one under it along
  the cut, so the stage refuses it. The arms had been the part that was cut, drawn once behind the load and once in
  front. They doubled in a fade, and the fingers of a paw on the middle of the load came all at once.
  A load at rest stays exactly where the scene stands it, so nothing takes it out of the face when it stands too high.
  The guide's own example did, and it took a look at every frame to see it. A low load placed by the height that fixed
  this stood above where it is carried, and sank through its table on the way to the arms. The guide now gives one height
  for the top and one for what the load stands on, which together work for any size. The console names a load that
  reaches the face or would sink, and by how much.
- **A face reads from any side.** The expressions had been drawn from the front and thinned out in the turn, so a
  frown in three quarters was a face at rest. A pressed brow now lies flat on its lid in every view and a firm mouth
  runs level to its corner. `tired` and `strained` joined the list, since most of what these squirrels act out is
  work. The view from behind got the care the front had: the shoulders round toward the light, the pack sits on the
  back and the tail stands in front of both. The light along a head's edge stops at the far eye, whose white it had
  turned pink.
- **One squirrel, all the way round.** In the turn the director saw a different animal, in 0.30.0 already and more so
  after the first redraw. The front and the side had been two designs (references 01 and 02 differ in the same ways) and
  the turn went from one to the other. A low wide head grew tall and narrow, a heavy brow came in, the orange cheek
  went under cream and the inner ear from pink to brown. There is one face now. Each marking has a place on the head,
  so far round and so high, and every view is that head turned. The lock on the crown is combed one way. Three even
  spikes had read as a crown. The body in profile went back to the sweep from the neck to the rump it had in 0.30.0,
  which the director preferred to the redrawn one.
  To go on from three quarters to profile a scene had to cut, since those are two drawings. The front view's `turn`
  now goes on to 2 and ends exactly in the side view. An outline is read as distances from its middle and goes over
  from one drawing to the other (`morph.ts`). Nothing dissolves: two bodies faded across each other had four arms for
  a moment and the room behind showed through. What goes out of sight is passed over by the edge of the body, what
  lies on the chest narrows with the side it lies on, and what he wears travels round. A line that both drawings have,
  the edge of the cream or a jacket's zip, is one line in both on its way across, or it showed twice. A vest is one
  garment from every side: its back comes round behind the arm while its zip goes on to the edge. At three quarters it
  had been a bib on a bare back, and the rest of it faded in on the way to profile. The far arm keeps its full
  thickness, comes in to lie along the edge of the chest, and is covered there from the inside. The last sliver of it
  fades, or it was gone from one frame to the next. Squeezed sideways it had shown a seam, and then a pointed sliver of
  a paw. A grip, a press or a hand on a wall holds all the way round, and a palm resting flat on a desk has to come off
  first. What he carries in both arms goes round with him, from before his chest to between the chest and the far arm,
  where the side view has it. The near arm comes over it first and then the chest, each from the side it is on. On the
  way he is drawn between two arms, each bent in its own way. A pin says which point of the hand goes to the mark, and
  each of the two brings it there from the shoulder he has at that moment. So they stay close together, and a finger
  comes to a button or a table top from outside it. A mark too near for that, one the shoulder passes over, they reach
  each from its own. An arm can go round its shoulder either way, and somewhere it has to change over. That lies behind
  his back, on the side the arm is on, and a mark that comes past it takes the arm over bit by bit. Turned down: one
  reach worked out for both, which lost loads held at a tilt and now and then a mark that either arm could touch, and
  each from its own shoulder all the way, which swung the finger round when a button was as high as that shoulder.
  `turnTo` makes it a step, with the eyes first and the tail last. `fromSide` turns a pose of the side view round, so a
  walk can end in a turn. The feet keep to the slope, the stair or the floor they stand on, also where it curves, with
  their depth, their footprints and what a wet floor shows of them. A walker still walks in one view: a turn in the
  middle of a step would slide the foot that carries him.
- **What the kit can see, it says.** The same session's scene was in the style, and most of its weak spots came from
  what the kit had kept to itself. The camera had bared a strip along the bottom where the frame before showed through,
  so a second came out differently after a seek and nothing told the author why. A frame now starts from the rig's sky
  colour, and the first time an edge is left without paint the console names the scene, the side and the camera. A
  painter that drew outside its box is named too. A lake view had its air painted in and the stage laid a second haze
  over it, which took the golden hour to one flat peach. The picture now carries that fact with it. The session had
  also painted a meadow and hills of its own in a few lobes, while a finished hillside stood far down the guide. The
  guide now opens with what is ready to use and what most often goes wrong. A rehearsal had stopped at the first fault,
  so five faults took five renders to find. It runs to the end and names each kind once for every actor, also when
  several go wrong at once, with when it begins and ends. Only an error that is thrown ends its sample, and the report
  says so. A pin out of reach is one: a function that catches it to try another hold has to find in a rehearsal what it
  will find in a frame. It stands him where the picture will: on the marks of the pose he is drawn in, not on those the
  walk left behind before he turned. A missed mark names the two calls that answer where to stand. Turned down: an
  error in place of the notice (a scene may mean its bare edge), and a look at every frame of the preview (it takes one
  in eight, a render looks once at each frame, and neither waits for the GPU).
- **A name doesn't say how a thing looks.** A session new to the kit meets it as a list of painters. One gave its
  librarian `vest` and got someone from a road crew. It built a second project just to look round in, and asked for
  pictures before anything else. The guide now opens with seven pages of them: all that the kit draws, each thing under
  the name it is called by, and a still from every example. A page holds many, since choosing is comparing. The kit
  draws them itself (`kit-sheet.ts`), so after a change to the look they are one render away, and a test fails when a
  painter is on none of them.
- **Keeping a move through a cut.** In a reference explainer the two halves of a comparison kept
  acting while the division moved across them. The scene on each side keeps its own camera and
  time. The boundary travels over the two views. One smooth ramp spread the movement
  over too much of the shot. A short burst over a longer glide brings the division in
  quickly and lets it settle without a jolt. The arriving picture travels with the edge.
  As the comparison ends the departing picture does that instead. Moving just the divider
  could draw a line across a face. Either motion can also carry a prop.
  Elsewhere, an object can lead the camera along
  a path and the next objects can answer it in sequence. Evaluating a delayed position along that
  path gives the same follow-through on a scrub back to the middle of the move. To carry a
  pan into another place, a close object can cover the moving seam. Its projected width
  includes the soft edges that could otherwise let a strip of the next view show early.
  Stretching a performance to fit a line can leave two paws following different clocks.
  The action can now meet a series of marks, stopping between two while the cast keeps
  breathing. Each hold gives back its exact time. Interpolating even equal times could
  put the hand a rounding step short and turn a light off again during contact.
- **16-bit is a version you name, not another skill.** A 10-second test showed the kit drew every scene
  unchanged, and all that was 16-bit was one module that turns what the Stage draws into pixel art layer by
  layer (`pixel.ts`), plus the craft of staging for it (`references/16-bit.md`) (history.md, 0.16.0). The
  drawing and its palette now use one sampling grid at every output size. Even a small change in
  the samples fed to a palette could recolour a whole plane. Only the final blocks grow at 4K, so
  every layer can reuse one smaller surface. A thin smile could disappear between blocks.
  The stage tells the artist the block size. The face uses that to set the width of the ink
  and keep a catchlight in each eye, even on a small drawing. A jumping sprite moves every
  frame, but the drawing holds. It aims from the middle of its arc over those frames.
  Aiming from the ground sent the eyes above the mark.
  With the shutter closed, extra passes sampled the same instant. Capping adaptive sampling
  on the example gave the same 4K file and saved about a sixth of the export time.
  The choice is a video's, in its treatment. Not a second skill (both would answer to "Nutlight", with a copied
  kit that drifts); not parameters (the grid and palettes were picked by looking); not a whole-frame filter
  (muddy and crawling). The converter knows nothing of squirrels: if another look is asked for in 16-bit, it
  can move to code-video then.
- **Music isn't bundled.** The tracks are licensed to the user, not for redistribution, and shipping them
  would make every video sound the same. The director's library comes first, then generated music after a
  yes; a score cut from several tracks lists its joins for the mix's checks ("What mix.py lists to listen
  to").
- **The images are the author's own,** made with ChatGPT's image model and shipped under the plugin's MIT
  license. They guide the code and never appear in a video.

## The decision

Build audara-studio as **one repo of Agent Skills around one engine: the pdoom-video engine as a starter
template the skill copies into each project, plus the method for using it**. The core is what made that
project easy to direct:

- **A live preview in the browser**, where the user watches the video take shape and asks for edits.
- **GLSL**, which lets the model draw almost anything, with three.js for 3D geometry and Canvas2D for type
  in the same frame.

Other frameworks are only suggested, through their own official skills, for videos the engine doesn't suit:
HyperFrames (free) first, Remotion (paid for companies) only as an optional last resort. Two small plugin
manifests, one for Claude Code and one for Codex. No MCP server; agents only as optional extras.

It has nine skills: **`code-video`** for the picture, **`soundtrack`** for the sound (a song or a script
turned into audio plus the timing data the engine reads, for a video made elsewhere too, and with an
ElevenLabs key, generated narration, music and effects: "Sound and ElevenLabs"; and a video's subtitles,
translations and dubbed tracks: "More languages"), **`video-ideas`** for
deciding what to make ("Before the brief"), **`devlog`** for a build with a video about it in view ("A
devlog: the build is the story"), **`video-repo`** for handing a finished project on ("Handing it on: a
repository"), **`youtube-package`** for publishing a finished video ("Publishing it: the YouTube package"),
**`shorts`** for a short cut from it and **`social-package`** for posting it anywhere else ("Delivering it
anywhere"), and **`nutlight-style`**, a house style the director can name ("A house style you can name: Nutlight").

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
  Critic rounds run only when the director asks (0.32.0). Asked for, a piece up to about 30 s gets one before
  the hand-off, and the render's review is its second. A round of notes gets none of its own: on a 13-minute video, critic rounds after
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

1. **Every frame depends only on the time `t`.** Randomness is seeded, flicker is keyed to the frame index
   (`frameIdx(t)`), and scenes that keep state opt in (`stateful`). That's why the preview matches the
   export, and why motion blur from averaged sub-frames and rendering in parallel segments both work.
2. **A live preview to direct the video:** a page that plays in real time with the song, a scrub bar with
   the scenes marked, `?t=23` links to any moment, a saved scene file reloading only that scene, and a
   failing scene showing its error and rendering black without breaking the others. It works because scenes
   stay fast (under 25 ms a frame) and motion blur is left to the export. In audara, `render.ts preview`
   starts it detached, so it outlives the agent's turn.
3. **Sync comes from data.** The analysis writes beats and word timings to JSON; scenes find lyric lines by
   their text, and the timeline snaps cuts to the beat grid. Nothing is timed by hand.
4. **Two briefing docs,** the treatment (palette, type, tone, looks to avoid, a brief per scene) and the
   engine guide (the scene API and its rules, scene authors asking "the lead" for engine changes), which
   kept 17 scenes made by parallel agents consistent.
5. **The model checks its own frames:** stills, contact sheets, `--only <scene>`, `verify`. This is the
   model's loop beside the user's preview, and most of the quality came from it.
6. **The render pipeline:** headless Chrome sending raw frames to ffmpeg, with adaptive motion blur, true 4K
   and BT.709 color tagging. Hard to get right, and nothing in it is specific to one video.

Only the palette, fonts, recurring visuals, the P(doom) overlay and the scenes themselves belong to
pdoom-video.

## Why this setup

- **A skill, not an MCP server.** Everything is local files and command-line scripts the agent can already
  run; a server would add a process and a protocol and gain nothing.
- **One engine at the core, and a method that doesn't depend on it.** The method (the f(t) rule, timing
  data, briefs, the two feedback loops) works the same in HyperFrames (a GSAP timeline seeked to `t`) and
  Remotion (`useCurrentFrame()`), so a video the engine doesn't suit can still use them. It is written as
  principles and defaults with reasons, not hard rules ("Room for the model").
- **Copy the engine in; don't publish it as an npm package.** Agents need to read and change the engine
  (pdoom-video added an overlay, stroke fonts and a remix hook to it), and code in `node_modules` is out of
  their reach.
- **Keep agent definitions small.** Skill folders are the one format both tools read; agent definitions
  differ between Claude Code and Codex, and Agent Plugins 1.0 leaves agents out. Both tools can start
  general-purpose subagents, so the coordination lives in the skill: briefing docs from templates and one
  subagent per scene when there are many.
- **The critic is a role, not a file,** and runs only on request: a general-purpose subagent started with the critic prompt from
  `critique.md`, reviewing contact sheets against the treatment with fresh eyes (its protocol comes from
  motion-video-kit: history.md, "Lessons from motion-video-kit"). In a full-cut round it looks first as a
  stranger and writes that down before it reads the treatment, so the treatment's arguments can explain a
  choice but not change what a viewer saw. The lead waits for it, since a critic left running dies with the
  turn.

## The engine, three.js and other frameworks

### three.js: yes, and it's already there

The engine is built on three.js (0.186). Scenes combine four ways of drawing in one frame: fullscreen GLSL
passes (`FSPass`), three.js scenes with meshes and cameras, Canvas2D layers for type (`Layer2D`) and GPU
lines (`LineBatch`). So three.js adds no new tool; it only needs to be explicit: the template ships one small
example scene per way of drawing, and the three.js rules are in `contract.md`, being the f(t) rule applied
to three.js (animation driven from `t`, never `THREE.Clock` or `requestAnimationFrame`; models loaded in
`init()`; linear color into `out`; physics and particles `stateful`). No React Three Fiber: it would add
React for nothing the engine needs.

### Another format: the same video, another frame

A director often wants one piece in two shapes, a 16:9 master and a 9:16 cut. Cropping loses what the edges
carried and keeps type sized for the other screen, so the second format is recomposed, as the same video at
another size: `--size 1080x1920` in every `render.ts` mode and `?size=` in the preview. The timeline, sound,
timing data and scenes are shared, so a cut or a fix lands in both; scenes lay out for the `W` and `H` they
get; and each format's files go to `out/<video>/<W>x<H>/`. A size with the video's own shape is refused:
that is the same picture smaller or bigger (`--scale` makes it bigger; history.md, 0.2.0). A second video
folder was the other way, but its timing data and audio would have had to be copied and would drift; a
format that needs another edit is still another video. A short is both: the same video at the new size, cut
to a passage of it, which the shorts skill renders with `--from`/`--to` into its own folder ("Delivering it
anywhere").

The preview lists a video's formats in a menu (history.md, 0.12.3): a vertical version made from one prompt
was otherwise reachable only through the link the agent printed. The menu reads the folders in
`out/<video>/`, which every command given `--size` makes, so nobody has a list to keep; a list in video.json
would need every agent to remember it.

### 4K: drawn again, not enlarged

`--scale N` makes a bigger master the engine's way: the canvas, render targets, `Layer2D` and `LineBatch` are
made N times the size, and every frame is drawn again while scenes keep laying out in the video's own
pixels, so what code draws has real detail at that size. 4K is `--scale 2` for 1080p and `--scale 3` for
720p. The work stays at 1×: a frame at `--scale 2` has four times the pixels to draw, read and encode, the
preview would drop frames, and the director approves the picture at 1×, which the bigger frame must match,
only sharper.

Files are the exception: `--scale` makes nothing new from an image or a footage frame, and beside sharp
code-drawn type a soft file shows more. So before such a render, each file gets the most real pixels its
source has, framing and frame numbers kept: footage cut again from a bigger original (`full/` only), a
build's moment filmed again from its log's command (small until the director approves the render: "Review
takes"), a Blender or Manim clip rendered again, a found image at
its largest (history.md, 0.14.3). A generated image is not made again, since the API takes no seed and
another generation is another picture that costs; its size is chosen when it is made, for its largest use.
What stays at its source's size plays enlarged, and the reply says which and why; remaking what takes hours
or tens of GB is offered first, with the enlarged shots as the other choice.

### Footage: frames, streamed when long

Footage plays as frames, never through a video element, which runs on the wall clock and seeks
asynchronously: the preview, a still and the render would each show another frame for the same `t`. A few
seconds are decoded at boot; minutes can't be (a minute at 1080p and 60 fps is about 30 GB decoded). Two
devlogs wrote their own streaming module, the second copying the first, so the template has it
(`src/engine/footage.ts`; `contract.md` has its rules): a shot is a folder `footage/<shot>/` with `full/`
frames for the render, half-size `proxy/` frames for the preview and a `manifest.json`; a scene's
`prepare(t0, t1)` asks for what a stretch shows, render.ts waits for it before every frame and the preview
loads ahead without waiting; one memory budget over every shot lets the least recently asked frames go,
never the ones about to be drawn. In the render a frame nobody prepared, or one that fails to load, stops
the video, so a stale frame never reaches the file. A project made earlier keeps its engine, and render.ts
and the player call `prepare` only where the engine has it.

### Any program: a shot made outside the browser

The engine isn't the narrow part of what a model can make here; leaving it was. Opus 5.5 without the plugin
rendered three of five tested prompts on the CPU in Python and one with ModernGL (history.md, 0.8.2), and a
model that knows a better renderer for a shot (a path tracer, a simulation, Blender, Manim) could use one
only by giving up the preview and its `?t=` links, verify, stills, sheets and the QC report's cut times. So
a program's frames come into the template as a streamed shot, and everything around a scene works on them
(history.md, 0.17.0). `scripts/shot.ts` and `contract.md` have the protocol.

- **A recipe beside the program,** `shots/<shot>/shot.json`, outside `footage/`, so editing a program
  changes nothing on screen until a make publishes.
- **`shot.ts make`** runs the program only when what the frames are made from changed, checks the frames,
  and publishes a new version folder, then the manifest naming it, written last and atomically. The
  manifest alone says which version is current, so a failed run leaves the shot as it was.
- **Versions, not frames rewritten in place.** Frames at fixed paths would let a render mix two makes, the
  browser revalidates a stable URL by size and time, and Windows can't rename a folder over a full one. A
  `--jobs` or resumed render refuses pieces of two versions, and one lock per shot covers every read and
  write of its state.
- **The preview reloads at its moment** when a shot's manifest is written; the frames are never watched.
- **`check` is the f(t) rule for a program,** on a sample: frames rendered again, each in a run of its own,
  compared by decoded pixels, which catches carried state, the clock and unseeded randomness.
- **What a shot doesn't do:** it is opaque, its motion blur is its own, cuts inside it are invisible to
  verify, and each change is a make, not a hot swap. Its command must be free and offline, since make runs
  it whenever the shot is stale.
- **What a session reads by default gained facts, no lean.** SKILL.md and backends.md's order of choice are
  as they were; the facts went where a session already looks when the engine doesn't suit or a scene shows
  footage, and init's AGENTS.md gains a line only in a project with a recipe. A project without shots
  renders the same pixels.

### A shot's draft and its final: a slow renderer behind a fast loop

The browser stays the editor, and Blender an opt-in way to make one shot. A path-traced shot costs seconds a
frame (a fur close-up, 6 s at 1920×804 on a laptop GPU; a 20-second short, 2 h 37 min on its author's machine),
so the director's notes can't wait on a final per edit (history.md, 0.22.0).

- **Two tiers, opt-in per recipe.** `"draft": { "size": 0.5 }` makes a plain `make` render the shot's draft (that
  fraction of the size, the program's cheaper settings) and `make --final` the final. A recipe without it keys,
  records and publishes exactly as before: no protocol number moved, so no shot went stale.
- **The draft is the same renderer, smaller and noisier.** Low-resolution Cycles kept the light, colour, glow
  from within, haze, depth of field and motion blur (34 dB from the final at a third of the size and 4 samples;
  38 dB at half and 16). EEVEE, 2.4 times faster there, came out at 16 to 19 dB, the light through fur gone and
  glass frosted: a cheaper path changes cost, never content.
- **Every frame, at the shot's rate.** Both tiers have the same fps and frame count, so the draft shows every
  moment and every `?t=` link the final will, and the engine picks frames as it always did. A draft no bigger
  than a proxy has none (`"proxy": false`).
- **A final only of what was seen.** `make --final` refuses inputs whose draft wasn't the version on screen
  (`--unreviewed` past it; with nothing published there is nothing to show first, and it makes the final): a
  final costs minutes to hours; with the version's record gone, its manifest's `"source"`, rate, length and
  sizes stand in (its pixels, and `"size1x"`, the 1× size, which a draft's pixels don't say), one without
  `"source"` asks for the draft first, and `--force` makes the tier it names. A final render and a poster
  refuse a shot's draft, only those and only for
  shots the page opened, judged by the manifest the page read, as the engine reads it (a byte-order mark
  dropped; a final published while it opened, or a load of the page discarded for a dependency bundled meanwhile,
  changes nothing) and the version's own record, so a project's own `"tier"` field beside a record means nothing;
  without a record, by what shot.ts wrote with that version, its `"tier"` beside a sha256 `"source"` and
  `"size1x"`, two whole numbers, never by the recipe, which may have been edited since (a recipe's own fields
  holding a `"tier"` and a sha256 `"source"` are no draft). Every page of a `--jobs` render opens the shots the first one opened,
  each manifest as that page read it (one that opened another version, an edit undone and a kept version put
  back say, another offset, or a shot more or less, renders nothing), and the refusal's command carries the
  render's `--scale`;
  ranges, `--only`, `--draft`, stills, sheets and verify work on a draft and name it.
- **Work kept, and stopped early, only where a recipe opts in.** A make looks up every kept version by key, so
  an edit undone publishes again without rendering; prune keeps the newest final and the versions a running
  render opened (its lease in `.audara-cache/leases/`). A final that was ended keeps the frames its make saw
  whole and its scale (status prints the command that resumes it, `--scale` included; a plain `make --final`
  takes the scale chosen last for those inputs: a final of them rendered or put back on screen, a make of one
  begun, or a `--scale` that found it made, whichever came last, kept for each set of inputs apart from the
  versions, so a draft of others in between, or the version pruned, changes nothing),
  and the next make of it renders only those missing; the frames kept from finals of other inputs, or another
  length, rate, size or quality, go only when another final is rendered or with `clean`, so a draft or a
  refused make loses none. In a recipe with two tiers inputs are looked at every 10 s while the program runs: a
  change ends its process tree (and the program itself, should the tree refuse), and a make started after the
  change takes over from the old one, judged by the files' names, sizes and times against those the running
  make last found, so a busy make costs no hashing. A frame is kept only if the make saw it whole while the
  inputs were as the key's: a look lists the run's folder before it reads the inputs' stamps, so a frame (with
  the files named by its number) listed by a look that found them as they were, and unchanged at the next, was
  written from them. That is written beside the run, so a make ended at any moment leaves only that, and a
  frame moves out of its run with all its files or not at all (it is drawn again), and a frame drawn again
  replaces all of its files, one the new run didn't write going; a frame cut short and kept all the same fails
  the whole shot's check (an error ffprobe reports counts: a JPEG cut short reads at its size with one), and each
  frame that doesn't read alone goes with its files and is drawn again, the rest kept; when each reads alone and
  the sequence doesn't, it is read once more, then the make stops with the frames kept, saying how to render
  them all again (an hour of final lost to a failed read is worse than a make to run again). An input written
  back to its bytes, or saved unchanged, ends the run alone, and what it drew since the look before is drawn
  again in the same make (three runs in a row that keep nothing end it: a program writing to its own inputs). A
  file named for no frame is the whole shot's: a run asked for some of the frames writes it for all of them,
  and may leave it unfinished until it ends, so it is taken only from a run that ended well, and a final made in
  more than one run says which it published from its last such run. A version is published only after a run of
  its program ends well, and those files are that run's: a make ended once every frame was whole leaves its
  frames kept, and the next make runs the program again, for its last frame at least, before it publishes; a file
  an earlier run wrote and the last one removed isn't published; at the look once a run ended well, what it keeps
  is what the program left (a frame's file written under a passing name and renamed at the end goes in under its
  name). A run whose program ends with an error by itself, or whose output shot.ts refuses (a link to a folder,
  say), keeps none of its frames and ends the make: a program can write a frame and then reject it, and only a
  run the make ended (a change of the inputs) or a make ended from outside keeps what its looks saw. Frames
  ffprobe can't read are not refused output: they are read once more, and failing again the make ends with what
  its looks saw kept, since the next make's check of the whole shot draws again any frame that doesn't read (an
  I/O error of a moment shouldn't cost a final its hours). A final
  whose inputs changed with their sizes and times as the looks found them, so that only the bytes read when it
  is published show it, is refused, and the frames that make drew go with it: which of them show the change
  can't be told (those of earlier makes, drawn before it began, stay).
  A recipe without tiers keeps
  its one look when the program is done and its output, so an edit undone while it ran publishes as it always
  did. A program left running by a make that died is ended only while it is the process that make started (its
  start time), never one the system gave its number since, and the make waits up to 15 s for it to go before it
  reads the kept frames; one that won't end stops the make, naming it, the frames as they were.
- **What other programs read stays put.** `.audara-cache/shots/<shot>.progress.json` (`shot`, `tier`, `phase`,
  `done`, `total`, `startedAt`, `updatedAt`, `pid`, `token`, `source`, and in a tiered make `stamps`, a digest
  of the inputs' names, sizes and times as it last found them; `updatedAt` within about 5 s in every
  phase) is live while its token is the lock's (`<shot>.lock`: `pid`, `token`, `at`) and that process runs.
- **`check` within a tolerance,** given by the recipe and kept out of the key: GPU Cycles differs between runs
  by a level on up to a few percent of the pixels, the denoiser spreading its rounding; a moved detail still
  fails. Each frame rendered again is also held to the shot as published, kept as JPEG only: put through the
  same JPEG, how far its pixels are from the shot's on average over 16×16 pixels (each cell whole: a side that
  isn't a multiple of 16 ends in a cell shifted inward, as a strip of a few pixels, alone, stood for the JPEG's
  rounding and failed a shot within its tolerance) came to 1.5 at most on the
  draft and the final at 1080p, where a glow 2% brighter came to 3 to 3.5 and one 4% brighter to 4 and more, so
  the bound is the tolerance's plus one. Pixels apart either way add up there, so a detail moved within a cell
  shows: thin bars moved by half their period passed an average of the pixels themselves (over 8×8 the same
  frame had come to 3, the bound), and faint ones, 15 levels over what they cover, the edge below too. Each pixel
  is also held to the tolerance plus 8 × the recipe's `quality`, what the JPEG moves a pixel by, on at most
  0.01% of them. `frame` renders one frame at full quality, at the final's scale, without
  publishing.
- **The kit, `assets/blender/`, copied on demand.** A bun launcher, so no machine's path to Blender enters a
  recipe or a key; one Blender process for every frame of a run, with persistent data; the scene built once
  and kept by the bytes of what builds it, so a cue (kept in the program's per-frame code) renders again
  without building again; an error in that code ends the run (Blender would render on with the last values);
  frames finished in AgX and sRGB, with the entry's post off; the engine's shutter in seconds. The realism
  pieces are a study's that cost little: linking (rims, catchlights, light from within), focus on a target,
  haze and a light's glow on camera rays only, monotone keys.
- **Turned down:** EEVEE as the draft (above); rendering a browser video in Blender (a GLSL scene has no Cycles
  equivalent); a GUI driven through an MCP server (blender.md's reasons stand, and their headless tools stop at
  120 s); a render.ts flag that makes finals (make stays explicit and visible); a draft at another frame rate (a
  note at a time would land on another frame); adaptive sampling (each run stops at another count, and check
  renders frames again); emission-sampling and bounce shortcuts by default (one did nothing on the machine that
  measured it); trusting a frame by its file's time (a copy that keeps its source's time passed for an old
  one); carrying on when a look finds the inputs back at the key's bytes (the frames drawn meanwhile showed the
  edit); a copy of the inputs for each run (long clips, paths from the project root, a build kept by the
  inputs' hash); hashing the inputs at every look, or watching them (an edit undone between two hashes still
  slips by, and a clip costs gigabytes); rendering a final whole when its program writes a file named for no
  frame (an hour of Blender lost to each harmless save); looking at a recipe without tiers while it runs (an
  edit undone meanwhile would no longer
  publish, which it always did); a mark of its own in each manifest for render.ts to know a shot's draft by
  (`"size1x"` beside a sha256 `"source"` is shot.ts's already, and a recipe's own fields could hold a mark just the
  same), or asking the recipe (edited since the version was made, it flipped the guard); a make reusing an input's
  hash while its size and time stay (one put back with other bytes of the same size and time was published: only
  `status` reuses them); keeping the frames of a run whose program ended with an error (a program can write a frame
  and then reject it; a crash late in a long final costs that run's frames, a make ended from outside keeps them);
  removing every kept frame when the whole shot's check
  fails (one frame cut short cost a slow final the hours of the others); keeping every ended final until a clean (a
  4K final's frames run to
  gigabytes); a stop signal programs would have to honour (ending the tree, then the program, covers the kit).
  Left for later: browser versions of the study's techniques, a GLB stand-in that previews a
  Blender shot live, a temporal filter for the denoiser's flicker.
- **What a session reads gained facts, no lean.** SKILL.md and blender.md's list of when Blender earns its place
  are as they were; the facts went to blender.md, contract.md, critique.md's Delivery (step 0) and the kit, and
  init's AGENTS.md speaks of drafts only in a project whose `shot.ts` makes them and whose recipe has one.

### Review takes: footage filmed small until the yes

Footage filmed from something built has the same problem as a path-traced shot: the director's notes wait on
it. One project's director asked for one shot in 4K, for a final render nobody had approved yet, and every later
take was filmed and kept at 3840×2160, the size written into the capture tools and their docs, while the
director watched proxies at 960×540 (history.md, 0.30.0). So a take is made for review first, and at the final's
size after the yes.

- **The draft and final that shots already had,** not a second model: the same words in the manifest (`"tier"`,
  `"size1x"`), the same refusal in `render.ts`, the same step 0 of Delivery. A capture command that can draw any
  range is a recipe for `shot.ts` with a `"draft"`; any other publishes its own folder and says its tier itself.
- **About 720 px on the short side,** as the size the program draws at, supersampling included, and few
  sub-frames: the cost is in what is drawn, and the preview shows less than that anyway. Never above what the shot
  fills at 1×.
- **The tier is written, not worked out from the size.** A one-sample take of a small shot has exactly its
  final's pixels. So a take marked `"draft"` never passes, whatever its size and the render's `--scale`, and one
  marked `"final"` is still held to what it says it needs (`"size1x"` times the scale, `"final"`'s samples and
  supersampling), which catches a draft's manifest with one word changed and a 1080p final in a 4K export.
- **No tier, no judgment.** A recording, a kept capture, a generated clip and every project from before play as
  they did: refusing what doesn't say would stop finished videos.
- **`--accept <shot>`** is the director's yes to a take enlarged, for that run only, named in its output.
- **Size and sampling are parameters of the capture command,** so both takes come from the same one; a constant
  in its code is how one 4K request became every take's size.
- **The final is compared with the approved take,** downscaled, a score per frame to say where to look and eyes to
  decide: motion blur moves any score, so there is no threshold.
- **Full-size faults** (flicker, fine detail) are looked for on a still and a few seconds at that size.
- **A plain `--draft` of the video is 720p too.** On a light video most of a draft's time is getting frames out of
  the browser (about 8 MB each at 1080p) and encoding them, so each frame is drawn at 1× as before and averaged down
  on the GPU before it leaves: the example's drafts took half the time, and nothing in `src/engine/` changed. A
  scene whose own drawing is the cost saves less. Drawing at two thirds of the size saved no more there and asked
  the engine for a scale under 1, which it and the scenes assume never happens.
- **Turned down:** judging by the size alone (above); a script that films every final (each build has its own
  command, and the refusal names the shots); the final's size in `video.json` (the render's `--scale` already
  says it); a mark in a file of its own beside the manifest (two files to keep in step); a pass mark for the
  comparison.

### The preview's frames: one a refresh

The render steps `t = n/fps` exactly, and the preview plays the same frames: at each display refresh the player
reads the soundtrack's clock at requestAnimationFrame's timestamp and shows the video frame nearest it, so a 60 fps
video on a 60 Hz display advances exactly one frame a refresh and a 30 fps video steps as in its MP4. The clock
follows the audio element only when it drifts more than 20 ms, and then gently, so a drift costs one held or skipped
frame. Before, on a live preview of 60 fps footage, 8 to 15% of refreshes showed a frame again or skipped ahead,
some of them 56-82 ms long (history.md, 0.13.2). Between jumps the frame shown never goes back, and a loop wraps on
the frame shown. Tools keep driving the player through `window.__audara`. An older engine keeps its old clock, and a
project made earlier takes the fix by copying the template's `soundtrack.ts` and `footage.ts`. In the preview alone,
a frame with bloom and halation both 0 skips the bloom pyramid.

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
engine's own stack reaches near-photographic frames. What made it look real was mostly scene-side: modelled
detail where the lens looks, one sun-sky-haze environment every material shares, procedural wear with fine
detail faded by its pixel footprint, a lens, and samples spread over the sub-frames by their index. So
audara takes it as an optional path that leaves every other video as it was (history.md, 0.8.0):

- **`references/realism.md`**: when a photographic shot earns its place (built and natural things, not
  people), what makes it read as real, the rules that keep it stable in motion, the cost, and the method
  (references, a prompt that names the bars, stills compared with the references within a time budget
  agreed with the director).
- **A kit copied on demand** into a project's `src/realism/`, scoped so it touches nothing it doesn't own
  (golden-temple edits three's shared shader chunks, which would reach every scene). Not in the template: a
  piece that doesn't ask for it never carries it.
- **One engine hook, `SUBFRAME`:** the sub-frame's index, so sampling patterns keep still surfaces identical
  from frame to frame (time can't stand in: with a zero shutter every sub-frame has the same time).
- **The preview plays it with less finish,** and a paused frame is rendered once more with the render's
  sub-frames, so the director sees the finish of any moment by pausing on it.
- **Fixed samples by default.** Jittered sub-frames never agree, so the adaptive sampler would climb to its
  cap and frames stopping at different counts would flicker.
- **Left out:** a tone operator (a small difference on the same frame, and it would also have to drive the
  adaptive sampler's error estimate); a shadow setting in the engine; golden-temple's world, volumetrics,
  god rays and water as kit code; a realism default or example video, which would pull every 3D piece
  toward one look.

### Remotion: optional, and only when it really helps

The user doesn't want to depend on a paid tool. Remotion is free for individuals and teams of up to three,
and paid from four, so it is never the default and never bundled. It would add HTML/CSS layout through
React, many variants from data, render-time audio, cloud rendering and a good studio preview, with official
agent skills for all of it. It would cost a second engine to template, document and test in two agents, a
weaker fit for shader-heavy work (a screenshot per frame, WebGL through ANGLE headless, the HDR post and
adaptive motion blur rebuilt), and a license for teams of four or more.

So `backends.md` has a short order of choice:

1. **The template** (the default), for anything it suits: generative, shader-heavy, music-synced, 3D.
2. **HyperFrames** (HeyGen, Apache-2.0, free), when HTML/CSS layout really helps: product or UI videos,
   text-heavy pieces. It covers most of what Remotion's layout would add.
3. **Remotion**, only for what HyperFrames doesn't cover, such as React components the user already has or
   cloud rendering, after telling the user about the license.

Both are used through their own skills, keeping audara's method and its `soundtrack` data (plain JSON). The
skill names the template as the default and what it's best at, so the model doesn't drift to a more popular
framework out of habit; the choice still belongs to the model, which says why when another approach, listed
or not, serves the video better.

## Sound and ElevenLabs

An optional part of `soundtrack`. With a key, the model can make the whole soundtrack; without one, nothing
else changes: music and effects are synthesized in code, `standin.py` gives a free local voice (Kokoro-82M,
Apache-2.0), and the user's own audio is analyzed as before.

### Why it earns its place

- **The timings come with the audio.** Text-to-speech with timestamps returns the time of every character,
  and a generated song's lyrics get word times too, written in the engine's `words[]` format, so scenes find
  narration words by their text as they find lyrics. pdoom-video had to force-align its narration after
  the fact; the heavy local path (Demucs plus forced alignment, about 4 GB of models) is now only for audio
  the user brings.
- **The music can be composed to fit the edit.** Generate the narration, measure its chapters, then compose
  from a plan whose sections last as long as the chapters. A composition plan costs no credits, so it can be
  reviewed before paying for the track. pdoom-video looped a fixed 204.8 s track under 581 s of narration.

### Where it goes, and where it doesn't

- **Not in `code-video`.** The picture method has to work with any audio, or none; its SKILL.md only points
  to `soundtrack`.
- **With any picture.** A video made outside the engine (filmed, AI video clips, another editor) gets its
  sound here: the scripts take `--out <dir>` in place of `--video`. Both descriptions say so, since a session
  making a commercial from AI clips loaded neither skill and wrote its own tools (history.md, 0.7.2).
- **Not through the ElevenLabs MCP server.** Each generation has to become timing JSON in the engine's
  format, with a record of the request, and be cached; a script does that in one step, the same in both
  tools.
- **Don't re-teach the API.** ElevenLabs' official skills ([elevenlabs/skills](https://github.com/elevenlabs/skills))
  are guides for app code and know nothing of this timing format. audara owns only the glue: three calls,
  the files they write and the timing JSON. Voice design, cloning and ElevenLabs' own dubbing are theirs; a
  video's narration in another language is `dub.py`'s ("More languages").

### Rules for the generation scripts

1. **Generated audio is an asset, not a build step.** Each generation costs credits and gives a different
   take. Generate once, keep the file, and save the exact request next to it (text, voice, model, settings,
   seed). Renders never call the API, and a script regenerates only when its request has changed.
2. **Ask before spending.** Without `--yes`, `eleven.py` prints what it would make and cost, and exits
   without spending. For music, show the free plan first. Make the voice's first block and check it before
   generating the rest. A budget the director sets counts as the yes.
3. **Keep the key out of the repo.** Read `ELEVENLABS_API_KEY` from the environment; never write it to a
   tracked file, print it or pass it as an argument. If it's missing, the skill goes on with the user's own
   audio or a placeholder, so the picture never waits. A key pasted into the chat lives for that session
   only, in a file in the session's temporary folder, deleted at the end.
4. **Keep the spoken text and the displayed text apart.** The narration is spelled the way it should sound
   ("pê dum" for P(doom)), so the timestamps are in spoken words, with a map back to the displayed words
   scenes look for.
5. **Check the result by transcription.** Speech-to-text confirms that the file says what the text says.
   The user approves it by ear when they want to.

`references/elevenlabs.md` keeps the lessons: one voice and the same settings for every file; a paragraph
is a block, and the picture cuts in the silence between blocks; acronyms written as they appear on screen;
the key lines generated several times. Since each request has a delivery of its own, a voice can drift
between paragraphs (four long narrations drew that note): longer paragraphs are the lever `eleven.py` has,
with the pitch diagnostic as the check. Sending the neighbours' text waits, because it changes the request
a block's cached file is compared with, so a take would read as stale and be paid for again.

### What mix.py lists to listen to

`mix.py build` measures the whole mix (loudness, true peak, each hit and the build into it) and, from the
stems it built, lists moments to listen to, each with its time for a `?t=` link: measurements, never a
verdict and never a failure. `soundtrack/references/score.md` and `mix.py` have the bars.

- **Voice over the bed, per narration line:** a line is listed when the bed sits under 10 LU below the voice
  on median (Torcoli et al., AES 2019, recommend at least 10 LU between commentary and music; a plan's own
  `under_voice` moves the bar), when its worst 100 ms above 300 Hz comes within 3 LU (an effect over a
  word), or when it sits 4 LU or more under the video's median line while under the plan's `under_voice`. A
  listed line names what plays in its worst window (the music, each effect), loudest first, against the line's
  voice as the window's own figure is, so the fix goes to the layer that masks the word.
- **Music under a clear line.** The same report gives the music alone across each measured line, including
  rests. A director lost the score several times in a passage where the voice came through. An effect can
  keep the bed loud while the music fades. The median momentary level shows how one paragraph compares
  with the next, and the quietest three seconds give a place to listen for a dip inside a long paragraph.
  Only the cue sheet and a listen can tell a lost passage from a deliberate rest, so there is no new alarm.
- **Effects against the music:** each effect as mixed against `music-only.wav` at the same moments, momentary
  loudness (K-weighted, 400 ms windows): listed when it comes over the music, with how long it stays over
  (a held tone stays, a hit passes), except over a rest in the music and an effect at one of the plan's `hits`
  from the hit to a second after it (a riser's lead-in and a long sound's tail count); and per line, the effects as a whole in
  the windows centred in the line where they come within 20 LU of the music, listed when their loudest tenth
  is over it, with the share of the line that is.
- **Music joins:** the bed's energy around the music's start and end, each join the plan declares inside the
  music file (`music.joins`) and each stop under the voice. Only the arrangement knows where a spliced
  score's joins are, so the agent declares them; `"intended"` marks one as meant.

Why: in two devlogs the director raised about a dozen music notes each (an abrupt cut, a hole or a surge at a join,
music stopping under the narration, a buried line), while the agent judged mixes by whole-mix loudness and built
such checks itself only after a note (history.md, 0.12.0, "The mix's moments to listen to"). A rebuild of an
approved 14-minute explainer showed the limits: the voice check listed 14 of its 30 lines with nothing in its notes
saying a word was lost, so a flag on audio the director approved by ear is listed for them, not fixed; with its
joins declared, the join check found two of the four join notes its director gave next, and missed a late entrance
and a harsh cut above 4 kHz: it hears energy, not timing or timbre. The checks carry a version of their own
(`STEM_CHECKS`), apart from the mix's: a change to them changes the report, not the audio, so an up-to-date mix
isn't rebuilt for it; a build says when the record's lists are older, and `--force` measures them again to the same
bytes.

The effects list came from a narrated, scored explainer whose director heard the effects as "too loud and
conflicting with the background music". Each effect's level is solved in its own band (about +3.5 dB there, a
range a client approved for short sounds on actions); held tones and long sounds at that lift compete with the
music for their whole length. In the first mix the effects' loudest tenth was 1 to 11 LU over the music on most
lines. The approved one moved every effect 8.5 dB down with their balance kept (held tones and hums further, and
the few the director had called good left as they were), and its effects' loudest moments sit 1.5 to 7 LU under
the music on every line: "over the music" lies between the two.
The solver's default stays: that project had set every level itself, and a lower default would re-level every
mix built so far, a change of taste for the gate in `evals/README.md`. What changed is what the build shows and
the levers: `effects_gain_db` moves every effect against the music with their balance kept (the fix that
director approved), and `"cluster": false` leaves an effect whole that the 150 ms stacking cut would soften
(another band, a level set by ear). The cut stays on by default: taking it off for levels set by hand would make
mixes built before louder. An effect whose loudest moment comes well after its onset (a hop's landing) is noted
with its lift there, against the music at that moment, when that is 3 dB more than the lift reported for its first
0.4 s (the loudest moment of music and effect there against the music's, which can be another moment): a level
set by hand is then less weak than its lift reads, one solved may stand out. It is not solved on a second window:
where the sound meets the picture is the director's call (`"align": "peak"`).

Left out: finding joins by analysis (the music's own section changes would read as joins), separating a
finished file's voice from its music, any judgement of how it sounds, and re-tuning the window rule on one
approved mix with no record of what its director would have flagged. A plan key marking an effect as a
continuous room sound (`"bed": true`) was turned down: that director's second note, to thin out the continuous
room sounds and keep the actions, is a choice made by listening, which `references/elevenlabs.md` asks for
(audition such a passage with them muted), not a level the mixer can set.

### Adding more tools later

Add a tool only when it writes data the engine reads or does a step the model can't do by itself, and keep
it behind one line in SKILL.md. Left out until a project needs them: stock footage, voice cloning. Tools
that joined this way: `render.ts poster`, which grew into youtube-package (0.7.0); image generation behind
the same spending rules (round 4); Blender and math references, each read only when in play; and SRT
subtitles from the word timings, with dubbed tracks (0.14.0).

## Writing the skills: Anthropic and OpenAI best practices

All nine skills follow the skill-writing guidance of Anthropic and of OpenAI, and the open Agent Skills spec
(links under Sources). The two agree on almost everything; where they differ, the stricter rule wins.

### Format, for both tools

- **Frontmatter:** only `name` and `description`, the portable minimum. Claude Code's extra fields are
  ignored by Codex, and the skills need none of them.
  - All seven stay model-invoked: the vision depends on them loading on their own. `video-repo` was the one
    in question, since Anthropic advises manual invocation for workflows with side effects. It stays
    model-invoked because a repository is something the user asks for in words ("put this in git"):
    loading the skill only supplies instructions, the request is what authorizes the changes, and nothing
    leaves the machine until they ask. Explicit-only would also take two mechanisms, one per tool (and a key
    both `quick_validate.py` scripts reject).
- **`name`:** lowercase letters, digits and hyphens, at most 64 characters, the folder's name, no "claude"
  or "anthropic".
- **`description`:** at most 1,024 characters, in the third person.
  - **Content:** what the skill does and when to use it, the main use case first, in the words users
    actually type.
  - **Near-misses** (OpenAI): name what it is not for, and where a neighbour covers it (code-video's
    exclusion of camera footage says `soundtrack` still does such a film's sound, so ruling out the picture
    doesn't rule out the plugin).
  - **A little insistent** (Anthropic), because models tend to under-trigger skills.
  - **First sentence first:** Claude Code cuts each listing at 1,536 characters, and Codex shortens
    descriptions first when its listing (2% of the context window) fills up.
- **Body:** well under 500 lines, ideally under about 5,000 tokens. Claude Code keeps a loaded skill's text
  for the rest of the session, and after compaction carries skills forward only within a 25,000-token
  budget, so SKILL.md is standing instructions for the whole session, and a map: what to do, and which
  reference to read when.
- **Size and checks:** SKILL.md stays under 8,000 bytes, since Codex cuts an invoked skill there, without a
  byte-order mark, and passes three validators, each catching something the others miss (`evals/README.md`,
  "Spec checks").
- **Files:** each reference one level deep, named for its content and linked with when to read it; one
  longer than 100 lines starts with a table of contents. No README, changelog or install guide inside a
  skill folder.
- **Paths:** forward slashes, relative to the skill's folder. No tool names ("view the PNG", not "use the
  Read tool") and no Claude-only variables in text both tools read.

### Writing

- **Only what the model doesn't know.** It already knows GLSL, three.js and ffmpeg. The skill adds the
  engine contract, the workflow, the pitfalls pdoom-video paid for, and where things are.
- **Freedom to match the risk:** exact commands for fragile steps (`init`, render, `verify`, `qc`, anything
  that spends); principles with reasons for creative work, which is most of it; the why instead of MUSTs (a
  rule in capitals is a sign the reason is missing); no fixed structure where the task doesn't need one
  ("Room for the model").
- **One default per choice, with a way out:** the template by default, another approach when it serves the
  video better.
- **Imperative steps with explicit inputs and outputs** (OpenAI): the command, what it prints, and the files
  it writes.
- **Checklists for workflows, loops for quality:** the session's steps as a checklist the agent keeps;
  render stills, look and fix; `verify` and fix; a critic when asked for, fix and verify.
- **One term per idea:** "scene", "treatment", "timeline", "preview", "render", "cut".
- **Nothing that goes stale in the instructions.** Model ids and API limits live in one reference file, or
  as documented script defaults.
- **Examples over descriptions**, chosen so they don't anchor one look ("Room for the model").

### Scripts

- **Scripts for deterministic work** (`init`, render, `qc`, timing conversion, mixing), instructions for
  judgment.
- **Scripts solve their own problems.** They catch errors and say how to fix them, explain every constant
  (why −14 LUFS, why that frozen-frame threshold), and declare their dependencies (PEP 723 for uv scripts).
- **Say whether to run a script or read it.** Validation output names the exact problem.

### Test before polishing

- **Evals first.** Before writing much, run the target tasks without the skills, note what goes wrong, and
  turn that into realistic task evals. Change the skills for failures that actually happened.
- **Trigger evals:** about 20 realistic requests per skill, half that should load it and half near-misses
  that shouldn't.
- **A creative-range eval:** the same open brief, with and without the skill, two or three times each. The
  skill must not make the results narrower or plainer; if it does, find what anchors them and cut it.
- **A gate for a change of taste:** the old text and the new, one change at a time, side by side on every
  model the plugin supports, judged blind in pairs by fresh judges (the judge's model recorded) and by the
  director (`evals/README.md`, "The gate for a change of taste"). See "Text that serves any reader".
- **Fresh sessions, every model.** Compare with and without the skill (in Claude Code, `skillOverrides`
  turns a skill off), using every model the user will run: Claude's strongest model (Fable 5.2 in 2026-11),
  Claude Opus, a smaller Claude model, and Codex's default model. The gate for a change of taste runs on
  the same list.
- **Claude A and Claude B:** one session improves the skills while a fresh one uses them on real tasks.
  Watch which files it reads: a file never read is unnecessary or badly linked.
- **Tools:** the evals run on their own harness (`evals/harness/`), since skill-creator's trigger loop and
  `claude plugin eval` need a shell native Windows doesn't give them. Also used: Anthropic's skill-creator
  (task evals, benchmarks, the description optimizer), Codex's `$skill-creator` and its validator,
  `skills-ref validate`, `claude --plugin-dir`, and `/doctor` for the listing cost.

## Layout

```
audara-studio/
├── README.md, LICENSE, NOTICE       # short README; MIT; credits pdoom-video, motion-video-kit, golden-temple, fonts
├── AGENTS.md, CLAUDE.md             # notes for agents working on this repo (CLAUDE.md imports AGENTS.md)
├── .claude-plugin/                  # Claude Code's manifest and marketplace
├── plugin.json                      # Agent Plugins 1.0, with Codex's fields under extensions.com.openai
├── .agents/plugins/marketplace.json # Codex's marketplace
├── docs/                            # design.md, history.md, prompts.md (for people), research/ (dated snapshots)
├── evals/                           # trigger and task evals, their harness, mocks of the paid APIs
└── skills/
    ├── code-video/                  # the picture: SKILL.md, references/, scripts (init.ts, qc.py, imagegen.py),
    │                                # assets/template-webgl/ (the engine init copies), assets/realism/ (the kit)
    ├── soundtrack/                  # the sound: eleven.py, standin.py, beats.py, align.py, mix.py, dub.py,
    │                                # subtitles.ts, heard.ts; references elevenlabs.md, score.md, dub.md,
    │                                # languages.md
    ├── video-ideas/                 # text only: directions, the prompt's three parts, where it stops
    ├── devlog/                      # text only: SKILL.md, references/rerun.md and log-template.md
    ├── video-repo/                  # SKILL.md, references/repository-files.md, scripts/audit.ts
    ├── youtube-package/             # SKILL.md, references, scripts (youtube.ts, yellow_pixel.py), assets/yellow-pixel/
    ├── shorts/                      # SKILL.md, references (cut, captions), scripts/shorts.ts
    ├── social-package/              # SKILL.md, references/platforms.md, scripts/social.ts
    └── nutlight-style/              # SKILL.md, references (look, motion, music, 16-bit), scripts/setup.ts,
                                     # assets (reference images, code kit, the scenes that picture it, examples)
```

`soundtrack` always ends with the same output, whichever path it takes: audio files plus `data/*.json` in
the formats the engine's `audio.ts` and `words.ts` read.

`code-video/references/`, each named in SKILL.md (or, for filming-a-build.md, which SKILL.md has no room
for, in the references that lead to it) with when to read it: `treatment-template.md` and
`style-template.md` (the brief and the shared look); `engine-guide-template.md` (the project's
`docs/ENGINE.md`); `contract.md` (the f(t) rule's edge cases, three.js, images and footage, 4K, cheaper
preview paths); `motion.md`; `glsl-cookbook.md`; `critique.md` (the director's loop, the stills loop, the
critic, the measured checks, hand-off and delivery); `images.md`, `blender.md`, `math.md` (optional tools);
`filming-a-build.md`; `realism.md`; `backends.md` (the order of choice).

### What `init` creates in a project

```
<project>/                       # one per brand, client or channel, with one video or many
├── AGENTS.md, CLAUDE.md         # conventions for later sessions ("Coming back later")
├── README.md                    # for the director: commands to watch and render (written once, then theirs)
├── package.json, vite.config.ts, index.html, tsconfig*.json
├── src/                         # the shared engine (src/engine/), the preview player (src/main.ts), look.ts
├── scripts/render.ts            # preview, link, stills, sheet, verify, perf, gpu, video, poster
├── scripts/font-instances.py, scripts/shot.ts
├── public/fonts/                # the shared fonts, with their licenses
├── docs/                        # ENGINE.md; STYLE.md with the first look; CHANNEL.md with the first package;
│                                # style/nutlight/ when a video names it; REPOSITORY.md once in git
├── videos/<name>/               # video.json, TREATMENT.md, CRITIQUE.md, timeline.ts, scenes/, audio/,
│                                # mix.json, assets/ (each with a line in SOURCES.md), data/, youtube/
├── videos/_shared/              # optional: what several videos use; no video.json, so not a video
├── footage/<shot>/, shots/<shot>/  # optional: streamed footage, and programs that draw shots
├── .audara-cache/               # caches and scratch work, git-ignored
└── out/<name>/                  # renders, sheets and reports, not committed
```

- **The project folder is Vite's root,** so each video's audio and data are served from inside it, with no
  symlinks (pdoom-video kept them outside and needed a plugin for Windows).
- **`words.json`** uses pdoom-video's `lyrics.json` format for sung and spoken lines alike.
- **Heavy model downloads** go to a user-level cache, not the project.
- **`.gitignore`:** `out/` (at any depth), `node_modules/`, `.env` and caches. init adds the entries a
  project's own `.gitignore` lacks, and doesn't count `/out/` as `out/`: a project whose file said `/out/`
  committed the reports a script wrote to a video's own `out/`. The rest of a repository is video-repo's.

## Sources

YouTube's own pages, for the youtube-package skill, are listed with their dates in
`skills/youtube-package/references/youtube.md`; besides them, [YouTube Blog: 4 metrics (a promise the video
doesn't deliver)](https://blog.youtube/creator-and-artist-stories/master-these-4-metrics/).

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
