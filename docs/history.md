# audara-studio: history

How audara-studio got to where it is, in order: the plan's acceptance criteria and research (2026-10-02),
what the first build checked and where it went differently, and each round since. How it works now:
[design.md](design.md).

Each entry says what prompted a change, what changed and where that now lives, the evidence that decided it,
and what was left out or not checked; the review rounds, test tallies and session detail behind it are in its
pull request and in git. The entries were compacted on 2026-12-03; the full text before then is
`git show 9deaa7c04da6fa8973ad62baaef4683b1e64cdb2:docs/history.md`. New entries go at the end, in the same
shape (AGENTS.md, "Checks"). To find something, search for its topic or version and read that entry, or the
bold-labelled paragraph the search lands in.

Contents
- Definition of done
- Similar work to read first
- Lessons from motion-video-kit
- Lessons from Hamza Khalid's Opus 5.5 course
- What the build checked
- Built differently from the plan, and why
- Round 4: direction first, and taste when it's left open (2026-10-04)
- After round 4: a build ends in the preview (0.2.0, 2026-10-05)
- Lessons from the motion-engineering article (0.3.0, 2026-10-05)
- The showreel experiment: a named form keeps what defines it (0.4.0, 2026-10-06)
- 0.4.0 by hand: the preview link, and where the time goes (0.4.1, 2026-10-07)
- A place to choose the idea: video-ideas (0.5.0, 2026-10-08)
- Handing a project on: video-repo (0.6.0, 2026-10-11)
- One video or many in a project (0.6.1, 2026-10-11)
- Publishing it: youtube-package (0.7.0, 2026-10-12)
- Small fixes from three published videos (0.7.1, 2026-10-13)
- Sound for any video: a commercial made of AI clips (0.7.2, 2026-10-14)
- Photographic 3D from golden-temple (0.8.0, 2026-10-15)
- Iteration time on a 13-minute video (0.8.1, 2026-10-21)
- Five tested prompts, and what they showed (0.8.2, 2026-10-26)
- A house style from a finished video: nutlight-style (0.9.0, 2026-10-30)
- What a video is for: standing editorial guidance (0.10.0, 2026-11-02)
- The render waits for a yes, and a working title goes to video-ideas (0.11.0, 2026-11-02)
- Teaching rides in the story; crossings and the brows (0.11.0, 2026-11-03)
- Disk: clean up on request, keep what the next round needs (0.11.0, 2026-11-03)
- Devlogs: building first, and what two of them taught (0.12.0, 2026-11-04)
- Streamed footage in the template (0.12.0, 2026-11-04)
- The mix's moments to listen to: voice over the bed and music joins (0.12.0, 2026-11-04)
- 0.12.0 against the projects on a second machine (0.12.0, 2026-11-04)
- What a clone lacked: the mix's own script, and the pass a repository made first still owed (0.12.1, 2026-11-06)
- A preview silent for good: the soundtrack read again (0.12.2, 2026-11-06)
- The preview's format menu (0.12.3, 2026-11-09)
- A stronger model reads the skills: a gate for changes of taste, and six that didn't pass it (0.13.0, 2026-11-10)
- An editor watching the eval runs: 1,559 searches at once (0.13.1, 2026-11-10)
- The preview's frames: one a refresh, and footage after a seek (0.13.2, 2026-11-13)
- More languages: subtitles, packages and dubbed tracks (0.14.0, 2026-11-17)
- A prototype for a video about its subject is code-video's, not devlog's (0.14.1, 2026-11-17)
- A 4K master: drawn again, and files made again where they can be (0.14.3, 2026-11-19)
- devlog keeps the log and moments that run again; filming moves to code-video (0.15.0, 2026-11-19)
- The opening hands over like any other moment (0.15.1, 2026-11-22)
- Nutlight in 16-bit: a version of the style, not another skill (0.16.0, 2026-11-23)
- Any program inside the loop: shots made outside the browser (0.17.0, 2026-11-25)
- Loops that close, measured: lessons from a motion playbook (0.17.1, 2026-11-27)
- Dubs that cut a word or said a line twice, and Chinese by default (0.18.0, 2026-12-02)

## Definition of done

- One command (`init`) adds the template to a new project, and its preview plays the example video over a generated
  demo track.
- In Claude Code and Codex the skills trigger on a plain request ("make a 30-second video for this song"), pass
  `skills-ref validate` and their trigger and task evals, make the test videos, and don't narrow what the model
  makes (the creative-range eval).
- `render.ts verify` passes, determinism included, `qc.py` reports on the final MP4s, and everything but audio
  generation works without an ElevenLabs key.
- A later session in an audara project, asked for a small change ("make the intro slower"), follows the project's
  conventions without anyone naming a skill.
- The plugin installs from GitHub in both tools, and the README stays short: what it is, install, first video.

## Similar work to read first

- hculap/skill-motion-graphic, the closest: a canvas engine where each frame is a function of time, sub-frame blur,
  a review loop that scores 7 criteria, shipped as a Claude Code plugin. iart-ai/webgl-animation-skills: GLSL and
  three.js skills that could sit alongside. elevenlabs/skills: for what `soundtrack` leaves out.
  echris6/motion-video-kit: read in full (next section).
- Not reviewed, from Hamza Khalid's article: JohnHeibel/PDoomVideo (another P(doom) video, p5.js),
  JohnHeibel/ClaudeAnimationBase, buildwithhanif/claude-animation-skill, WinterArc21/Battle-of-Austerlitz-Film,
  athemeroy/awesome-opus-5-5-videos, guanmo-ai/awesome-ai-motion.

## Lessons from motion-video-kit

[echris6/motion-video-kit](https://github.com/echris6/motion-video-kit) (MIT, September 2026) is one skill for
15–40 s commercials made with HyperFrames + GSAP, written from two client projects and about 70 critic rounds, with
no engine of its own. Its review process and audio rules were stronger than what we had planned, and were taken; it
is credited where `critique.md`, `motion.md` or `mix.py` adapt it.

1. **The critic protocol** (their `gauntlet.md` and `critic-prompts.md`), now in `critique.md`:
   - **A fresh critic every round,** given only the render, the treatment and the user's own words, never the
     builder's reasoning or its list of fixes.
   - **The critic picks its own frames** (`render.ts sheet --cuts` at times it chooses, dense frames around every
     cut), so the builder can't show only the good ones.
   - **Verification rounds:** a new critic marks each earlier finding FIXED, PARTLY or STILL PRESENT, looks for
     regressions, and ends with SHIP or ONE MORE PASS.
   - **A stop rule** (at the bar, or when what's left is cosmetic, not after a set number of rounds) and **a short
     ledger** (round, top findings, changes, measured result).
   - **Their four prompts** (storyboard, component, full cut, verification), **kept proportional:** one round when
     a scene is done and one per full cut, not one per edit (they needed about 70 rounds for 40 s). The user's
     preview stays the main loop.
2. **Measured checks,** as reports, not gates (a music video can hold still on purpose): frozen time, near-black
   frames, loudness, and determinism (a frame reached by seeking from before and after gives identical pixels), the
   one check that guards the f(t) rule directly.
3. **Motion craft,** into `motion.md` (`smootherstep` from rest, a monotone cubic through several keys, a pose
   shared across a cut, one persistent actor), and **the storyboard table** in `treatment-template.md` (the beat's
   job, the transition out, what must never be claimed), read by a critic before building. Their pacing numbers (no
   hold over 0.6 s) are for commercials: an option, not a default.
4. **Audio rules learned from client rejections,** into `references/elevenlabs.md` and `mix.py`: music offered as
   2–3 options at the same loudness; effects placed by their measured onset (a 33 ms lead-in made every hit two
   frames late); a mix at about −14 LUFS punchy or −16 calm, true peak at or below −1 dBFS, with a music-only
   version beside it.
5. **Show the work** (sheets, numbers, critic verdicts, a poster frame), and build without asking approval for each
   step, spending excepted.

**Left out:** the business playbook (out of scope); the HyperFrames lab page (our engine has `--only` and the
preview's scene loop); `offline-mix.py` as a file (one film's constants baked in; its level solver was taken); Bash
scripts (uv scripts run on Windows); AI footage (their notes confirm warped geometry and half the clips unused).

## Lessons from Hamza Khalid's Opus 5.5 course

[The article](https://x.com/humzaakhalid/status/2105203643758895454) (X, 2026-09-30; only its first half is public)
argues what this design does: "the prompt is 10% of the result, and the setup is the other 90%". A viral one-shot
prompt run as-is gave a floating head and unreadable text, because Claude "had no brand, no references and no rules
to work from, so it filled the gaps with guesses."

- **Taken:** no scene before a brief (the first step turns what the user has into the treatment and asks only for
  what's missing); examples, not just rules ("A model working from memory alone reaches for the most average
  animation it has seen"), as `glsl-cookbook.md`'s links to the pdoom-video scene for each technique, pinned at
  upstream commit `bdbad53`; `init` checking its prerequisites first; exact install lines for the alternatives in
  `backends.md`.
- **Left out:** cloning eight example repos into every project (heavy, mostly other people's engines; pinned links
  do the job), its model comparison and the paid material.

## What the build checked

Fresh headless sessions (`claude -p`, `codex exec`) on Windows 11, with the harness and cases in `evals/`.

- **Triggering.** Ten queries per skill that should load it and ten hard near-misses (a podcast edit, an app that
  calls a speech API, a GIF of a UI): 20/20 on Claude Opus, Claude Sonnet and Codex's default model. Codex opens a
  skill to decide whether it applies, so there a near-miss passes when the skill wasn't used: it read code-video on
  43% of near-misses and used it on none.
- **Tasks.** Nine multi-turn cases from what went wrong in twelve runs without the skills, graded by measurements,
  not the transcript. Round 1: Claude 84% of assertions, Codex 55%, and five of six new-video runs built and
  rendered before the director saw a plan. Round 2, after the fixes below: Opus 89%, Sonnet 80%, Codex 84%; every
  new-video run stopped at the brief, 36 of 36 spending and no-key checks passed, and every later session linked
  its own preview past a decoy on Vite's port. Round 3, on the cases it touched: 87%, against 78% in round 2 and
  53% in round 1. Still missed: briefs over their word budget, a stand-in hand-off without its license line (the
  text was tightened, not re-run).
- **Creative range.** "a 10 second loop for my late night jazz stream", five runs with the skills and five without:
  all three blind judges found the set with them more varied (5, 4, 5 against 3, 3, 4 of 10), less generic and
  better made. Codex alone kept converging on a turning record with ivory type and a brass accent; after "the
  genre's emblem as the whole idea" joined the style template's Avoid list, its next two runs chose smoked glass
  and velvet.
- **Test videos.** The user directed a narrated Portuguese explainer and a lyric video to their own song in each
  tool, 25–31 s each (the narrated ones cost 2,392 ElevenLabs credits), and new sessions asked for a change without
  naming a skill found the conventions. `verify` passed on every video, determinism included. Without a key the
  scripts estimate the cost and exit 3, with free paths a script away.

## Built differently from the plan, and why

- **The approval stop was a fixed rule (until round 4).** In the first task evals five of six new-video runs built
  and rendered before the director saw a plan: Claude wrote "since this session couldn't wait for a reply", and
  Codex cited its own rule to finish authorized work (its question tool returned "accepted" before anyone
  answered). Asking for a video then authorized its brief, not its build; round 4 kept the brief shown first but
  builds on.
- **A preview command.** The plan's `bunx vite` broke twice over: another app often held port 5173 (a later session
  linked an unrelated site), and a headless session's background shells die with its turn. `render.ts link` asks
  each port for `/__audara`; `render.ts preview` starts Vite detached, with its handles non-inheritable on Windows
  (else Codex waited on a finished command).
- **Renders are waited for** (one left in the background died with the turn), and **replies list what they
  deliver** (a render reply had come back as one MP4 link).
- **beats.py tracks with Beat This!, not librosa:** with a fitted grid, all 345 beats of the test song within 17 ms
  and every downbeat on its bar. Song windows snap to whole bars unless `--exact`, since an agent kept a half-bar
  cut "to keep exactly 30 s" despite the warning. **align.py runs on CPU anywhere** (pdoom-video's mlx-whisper
  needs Apple Silicon).
- **`standin.py`:** without it, two runs each hand-wrote a Kokoro voice, hit a Rust build or Windows' path limit,
  and levelled it wrongly. **mix.py's onsets** read bass zero crossings and stereo cancellation as attacks (20.271
  s for a hit at 20.000) and now sum the channels' power.
- **The template's palette is a test card** that `verify` warns about, so no project inherits a look nobody chose;
  the example has its own palette (sharing the project's broke its type check, and agents tried to delete it). The
  preview doesn't watch uv's cache (Vite held its files open, and uv's renames failed).
- **The evals have their own harness** (`evals/harness/`), since skill-creator's loop and `claude plugin eval` need
  a shell native Windows lacks; it keeps computer-use and browser plugins off, after a Codex run's computer-use
  plugin drove the user's real browser.

## Round 4: direction first, and taste when it's left open (2026-10-04)

Four videos from short casual prompts on 2026-10-03 (a narrated git explainer and a lyric video for the chorus of
the user's song, in Claude Code and Codex) came out competent at best, though nothing asked for plain. The videos,
transcripts and runs without the skills showed:

- **One look for all four:** a paper ground, near-black ink, one red accent, flat Canvas2D, the negative of the
  archetype the Avoid list named (a dark ground, ivory type, one warm accent). As Anthropic's Opus 5.5 notes say, a
  general "avoid a generic look" mostly swaps one default for another. The look was fixed in words in minutes,
  before any frame (Codex: 0 reasoning tokens on the treatment).
- **All the taste guidance said what to avoid.** "derive the look from the subject's own material" became props
  drawn flat on paper; the rights line kept the lyric's monsters out.
- **The critic waved taste off** ("Stop ... when what's left is cosmetic: taste the director hasn't raised"; "a
  choice the treatment argues for is reported, not acted on"), and shipped a lyric video of nine still type cards
  and a narrated one 71% frozen as "reading holds". qc.py read "frozen 0 s" for a video still to the eye 79% of the
  time (a 1.3 px sway).
- **The stop before building added nothing:** every default was accepted, and the first frame came 20–27 minutes
  after the prompt.
- **Not the model tier or time** (Opus 5.5 at xhigh, GPT-6 Astra at ultra): the sessions stopped working on the
  picture because nothing in their loop asked about it. Without the skills Claude made a sky explainer richer than
  any of the four; each model alone reached for its own defaults, and with the old skills for their mirror image.

**What changed.** The user decides what they decide and the model fills the rest, aiming high (SKILL.md's "When the
look is yours"). The brief is shown and the build goes on unless something only the director can decide is open
(round 1's stop came because runs didn't show a plan: showing stays, waiting goes). When the look is open, two or
three style frames rendered in the engine are chosen by looking, the one approach Anthropic calls reliable against
default looks. The Avoid list names the paper twin, and the critic's viewer verdict comes first: a plain or
slide-like picture nobody asked for is a finding, with qc.py's "still at a glance" as its number. Decisions go down
in the director's words, rejections included, and a director's script or timecode is kept as given. A budget the
director sets is the yes for what fits it. Optional tools (generated images, Blender, math) are read only when in
play; generated video clips stay out unless asked (am.will's model tried Veo and used none, and they were part of a
$200 bill). Sound left open is made, and the first build ended with the MP4, since the tests' users asked for it
every time (0.2.0 reversed this).

**Considered and rejected:** Blender through MCP or screen control (both need a window and someone watching); Manim
as a default (it leaves the live preview and motion blur, and its default look is the generic "AI explainer";
MathJax fills TeX); motivational phrases ("go all out": retired by Anthropic, unmeasured, and they don't say what
better is); removing the Avoid list (Codex's jazz loop converged without it); a fourth skill for images.

**What round 4 checked** (Opus 5.5 and GPT-6 Astra, paid APIs mocked, three blind judges scoring "would impress",
1–10):

- **The lyric video:** Claude with the round-4 skills 9, 9, 9; with the old skills 8, 8, 7; without 7, 7, 7; Codex
  5, 5, 3 old, 4, 4, 4 new, 3, 3, 2 without. **"Why the sky is blue":** Claude 8, 8, 8 with, 6, 6, 7 without; Codex
  5.5, 5, 5 and 4, 4, 3. The skills beat the model alone in both tools, but Codex's lyric video stayed captions
  over a background any song could have, no better than before; the text naming that pattern came after that run.
- **Codex follows the process better than Claude, and its taste less:** link in two minutes, style frames in three;
  but it kept converging (the paper twin in stone and orange after a rejection), its style frames restyled one
  layout, and its critics shipped all of it as justified. The critic now counts only the treatment's own argument
  for an archetype. Claude's taste carried its runs while its process slipped.
- **Direction held:** a locked script's 43 words came out exactly, and a timecode stayed off the beat grid "by
  their word". **Fixed in the text:** treatments and links shown only at the end of 55–88-minute silent builds;
  critics started in the background and lost with a headless turn. **Fixed in the scripts:** `align.py` gave an
  acronym's held vowel to the next word (RLHF 0.6 s early), and contact sheets over 3.75 MiB were re-encoded to
  256 colours by Claude Code's image reader, painting grey haze into the critics' view.
- **Not run:** a second wave on the final text, real image or ElevenLabs music generation, Blender or Manim outside
  Windows.

## After round 4: a build ends in the preview (0.2.0, 2026-10-05)

The README's first prompt, run by the user in both tools, made fine videos (Claude's the better taste), but both
took long and ended with a final render nobody asked for: the user expected the build to end in the preview, with
an offer to render. Round 4's "the first build ends with the MP4" rested on the cases' scripted "Render it."; asked
to "make a video", the one real user wanted to watch it first, and first notes usually throw that MP4 away. The
render was a small part of the wait: of Claude's 92 minutes, 5 were the render and 36 two critic rounds and their
fixes. Ending in the preview spares the render, not the review.

**What changed.** A build ends in the preview with its link, the critic's verdict, qc.py's lines and the render
offered with its time. A render waits until the director asks for the file (a render, an export, the MP4), in the
request or later; "make a video" alone isn't that (`cv-zero-asset`'s second turn). (Changed in 0.11.0: a render
the request asks for waits for the director's yes to a version they've previewed.)

**The critic rounds were kept.** Draft and final frames show the same idea and layout (Codex's critic called its
draft "five illustrated slides", and the final still is), so taste is set before the critics. But the first round
fixed what a viewer would notice: 53% and 60% of the cut still at a glance, the loudest music under the stillest
picture, and science that misled. The verification found less (three smaller fixes in Claude, one a regression the
first round's fixes made; SHIP in Codex) and cost about 14 minutes. Guessing from a prompt that the director will
iterate was rejected (prompts rarely say so). A director who asks for speed ("a quick version", "a rough cut") gets
the full-cut round and its fixes, and a render asked for later gets a full-cut review in place of the verification.

**What 0.2.0 checked** (`cv-zero-asset`, both tools): every gradable assertion passed, and turn 1 ended in the
preview, Claude's after 67 minutes and Codex's after 12 with a terse reply (the Hand-off now names the verdict and
render time every time). Claude's turn 2 rendered three times, the owed review coming after each render; Delivery
now reviews a draft in one round and renders once. Codex's whooshes peaked 0.3 s after their cuts, so effects into
a cut go by their peak. Not changed: Codex's one layout in all four scenes after its critic flagged it twice.

**Also in 0.2.0.** This file split from design.md, and the repo got a short AGENTS.md: the session had rediscovered
the 8,000-byte limit, how eval cases are written and the two version fields. Eval runs leave both out, since Claude
Code reads them from every folder above (`claudeMdExcludes`). `init` writes a README with the preview and render
commands into a project that has none, never over the director's. A render prints its size before it starts, not
only on its last line minutes later, and the size stays the video's own (`video.json`). A 720p flag was rejected:
scenes are laid out in the video's pixels and the renderer scales by whole numbers only.

## Lessons from the motion-engineering article (0.3.0, 2026-10-05)

[rari's article](https://x.com/0xwhrrari/status/2105643919119696297) ("Motion Engineering", X, 2026-10-01) makes
Hamza Khalid's and motion-video-kit's case: the quality comes from the system around the model. Most of it was here
(the f(t) rule, a brief, style guide, shot list and critic, one beat grid, Decisions as taste memory). Four things
were taken:

- **The full-cut critic looks before it reads.** In round 4, critics that read the treatment first shipped nine
  still type cards as "reading holds" and archetype looks as justified. The critic now writes a first look (what it
  shows, whether it holds a stranger, its weakest stretch) from qc.py and a sheet of the whole render, with only
  the director's words, before opening TREATMENT.md or STYLE.md (`critique.md`, item 0).
- **`verify` says which stretches changed** since the report it replaces or `--since` one: frames hashed at every
  half second, cut and word start, with the scenes and timeline entries that moved. It measures "a note changes
  only what it names" and catches the kind of regression 0.2.0's verification found by eye; only those frames are
  hashed, as the GPU readback costs about 17 ms a frame at 1080p. A project copied without `out/` has nothing to
  compare with, so a session there runs verify before changing anything.
- **A second format is recomposed, not cropped:** a copied video folder drifts from the first's data, so it is the
  same video at another size (`--size 1080x1920`, `?size=` in the preview, files under `out/<video>/<W>x<H>/`). A
  size with the video's own shape is refused, the 720p flag 0.2.0 rejected.
- **A product film shows the product's real screens:** the Rights line could read as a reason to redraw the
  director's own app. A screen the story needs and nobody has is asked for, critics check screens against
  SOURCES.md, and `images.md` has a capture recipe.

**Left out:** six approval gates (round 4 measured that the stop added nothing and delayed the first frame 20–27
minutes); a 1–5 score per criterion (no scale given; ranked findings say more); separate brief, shot list and
review files; re-rendering only the frames a fix touched (delivery renders once; it pays only for pieces several
minutes long); checking sound against picture automatically (prevented upstream: every time comes from the data,
and mix.py measures onsets); a taste memory across projects; and, cheap but with no failure recorded yet, a feed
video's first two seconds, captions for sound-off viewers, a reference clip's pacing measured with qc.py.

**Reviews.** Codex's reviews found real bugs, each fixed. The change report could flag a frame that hadn't changed
(frames matched by time rounded to 0.1 ms, so two identical runs reported one) and could hide real changes (a
moved word's samples dropped, a shorter video reported unchanged, a hash that let green and blue changes cancel
out), so a clean report says "no sampled frame", never exact. `init` re-run on a 0.2.0 project
advertised `--size` to the old `render.ts` it kept, so it now advertises only what that `render.ts` documents.
`shoulder: 0` undersampled bright motion: the adaptive sampler's error estimate ran every frame through the full
tone shoulder (2.35 levels measured where 4.85 showed), and now applies as much as the frame's post does. One
finding changed a decision: "Never a lookalike" overruled the director's request for a concept screen, so a factual
demo shows the real screens by default, and a concept the director asks for is made and marked as one where it
could pass for the product (`cv-product-concept-mockup`).

**What 0.3.0 checked** (five cases, both tools; assertions passed, Claude then Codex: `cv-title-card` 6 and 7 of
12, `cv-zero-asset` 6 and 6 of 6, `cv-product-real-screens` 4 and 2 of 5, `cv-later-session-small-change` 7 and 6
of 7, `cv-second-format` 6 and 5 of 7):

- **The first look worked:** fixes went to the stretch it called weakest (Codex's 5–15 s from 9.93 to 4.97 s still
  at a glance; Claude's sunset that was "a small orange smudge"). One Codex critic named a slide-like picture, then
  set it aside because "the user did not request a slide treatment"; item 0 now states the finding first.
- **The change report was used as meant:** Codex's named 1.5–2.0 and 3.0–5.0 s, and the grader's stills differ from
  1.05 to 5.15 s and nowhere else. **Second formats** left the 16:9 pixel-identical, though Codex's ran 42 px into
  Reels' margin from margins it made up (the text now points to the style template's Layout tables). **Product
  screens:** Codex's came out 9.9 levels off its file, white at 243, so a post setting `{ bloom: 0, shoulder: 0 }`
  now shows a screen as captured.
- **Older than this release:** Claude again posted the treatment and link only at the end (after 36 and 74
  minutes), as in round 4. **Not run:** `cv-product-concept-mockup`, the creative-range set, the `--without` arms.

## The showreel experiment: a named form keeps what defines it (0.4.0, 2026-10-06)

The user ran two prompts word for word in Claude Code (Opus 5.5) and Codex (GPT-6 Astra), with and without the
plugin (0.3.0):

- "make a dynamic 15-second motion graphics video that shows what an incredible motion designer you are, like it's
  your showreel for a résumé. go all out"
- "make a dynamic 20-second motion graphics video that shows what an incredible motion designer you are,
  psychedelic and hypnotic. make it feel like a showreel piece. go all out."

They judged the runs without the plugin more impressive in both tools, valued the plugin's project structure and
preview, and found its runs slow, one saying "every frame is a function of time". Two independent analyses agreed:

- **The taste defaults worked against the genre the director named.** Every run without the plugin made a reel in
  chapters (labels, timecodes, a look per chapter, cuts on the beat), even using the Avoid list's archetypes as
  chapters, and won. Every plugin run converged on one film around a circle carried by match cuts, after
  motion.md's "one persistent actor" and the storyboard's "what carries over"; Claude's critic removed an RGB split
  as "a glitch trope" and flagged "stock holographic colour" in a piece asked to be psychedelic. A critic called
  the range a risk: "a sampler of techniques rather than one idea that builds". For a showreel, a sampler is the
  brief.
- **The concept got almost no thought:** Opus alone thought 118K and 88K output tokens before writing a file; with
  the plugin the concept was fixed after 2.2K and 3.5K and built by scene authors that couldn't change it (19–47
  minutes each on 1.9-second scenes). Claude took 116 and 96 minutes against 33 and 29, Codex 34 and 26 against
  12.5 and 11.6. The first critic round fixed real defects in all four plugin runs; the verification round found
  only polish.
- **"Every frame is a function of time" came from the skill** (SKILL.md's Fixed rule, and the example video's
  lyric): a prompt asking the model to show what it is sends it looking for its identity.
- **The comparison was tilted** for Claude (its plugin runs ended in the preview without motion blur, and stalled
  up to 2.35 s on a first play while shaders compiled), but Codex's plugin runs were finals and still lost: the
  taste defaults are the main cause. The plugin's runs measured cleanest and left a project to come back to.

**What changed,** on the principle that the plugin supplies what the model lacks (a preview, the f(t) contract,
sync from data, the project's memory, measured checks, a critic for defects) and stays out of concept, taste and
pacing unless the brief leaves a known weak spot:

- **A form or style the director names counts as their words:** what defines it (a reel's chapters and labels,
  psychedelia's full spectrum and colour splitting) is off the Avoid list for that piece and never a critic's
  finding; the style template's "not from the genre" now reads "not from the subject".
- **A montage is a form of its own** in `motion.md` (continuity or contrast, neither the default): the storyboard's
  column is "a cut, or what carries over", and each chapter may take its own palette.
- **The lead works the whole piece out first** ("Work out the whole piece, then write the treatment"), and a piece
  up to about 30 s gets one critic round, its fixes checked by the render's own review (`critique.md`, Delivery);
  past 30 s the verification round stays. Scene subagents stay: a first version had the lead build a short piece
  alone, and it scored lower blind (below).
- **The skill's words stay off screen:** the f(t) rule is marked as the code's, and the example's lyric is now
  "Lorem ipsum".
- **The preview compiles every scene before it plays** (`Engine.warm()`): a first play at 60 fps where it had
  stalled up to 2 s. Warming again after a hot reload was left out: without asynchronous compilation the stall only
  moves.
- **The evals** `cv-showreel-resume` and `cv-showreel-psychedelic`, and `task.ts --effort` (Codex had run at its
  default effort, medium).

**Considered and rejected:** removing the Avoid list or the critic's taste check (round 4 measured them lifting
lyric videos and explainers above the model alone; they now keep to what nobody asked for); rewording the f(t) rule
out of SKILL.md (it names the contract verify checks); ending a short piece with its render (builds end in the
preview at the user's request, 0.2.0).

**What 0.4.0 checked** (Opus 5.5 at xhigh, GPT-6 Astra at ultra; three blind Opus 5.5 judges, "would impress"
means, 1–10, on finals, Claude's 0.3.0 projects rendered to finals for it, where the director had compared
previews; most runs on the first text, where the lead built a piece up to about 30 s alone):

- **On the showreels the lead alone lost to 0.3.0 in both tools.** Résumé reel, Claude then Codex: no plugin 9.0
  and 7.3, 0.3.0 8.7 and 6.7, the first text 8.3 and 6.3/5.0. Psychedelic: no plugin 8.3 and 4.7, 0.3.0 9.0 and
  6.3, the first text 7.0 and 5.3/5.0. One run per arm is noisy, but all four comparisons with 0.3.0 went the same
  way, the psychedelic Claude gap was 2 points with every judge agreeing, and the weakest moments were unfinished
  craft ("murky olive-teal"). The lead alone shortened Claude's turn 1 by 31–43 minutes (84.7 and 53.5 against 116
  and 96.5). So scene subagents are back for every piece with many scenes.
- **On short single-idea prompts it kept the lift:** the sky video Claude 8.0 with, 7.0 without, Codex 6.3 and 4.0;
  the lyric video 9.0 and 6.3, 6.7 and 3.0, every judge putting Claude's plugin video first, as in round 4. Lyric
  sync: 42 of 44 and 47 of 47 words on time with the plugin, 40 of 44 and 23 of 47 without.
- **What the release is for held:** Claude's reels kept chapters, labels and the full spectrum, no skill words
  reached the screen, and the leads thought 10.7K–39.6K tokens before the treatment. The final text's own runs
  weren't judged.
- **Found, not changed:** Codex rendered a showreel unasked in all six runs ("A render is included to make the
  requested video directly usable"). verify's determinism probe fails now and then at 1/255 on a few hundred pixels
  and passes on a rerun: in the sky run the chase cost about 23 minutes, found one real bug (a `pow()` of a
  negative base, NaN in a shader) and then merged two timeline entries to make the failure go away; such a
  difference could be a warning. Critics missed five bells over the sky video's
  frozen last second and a half. A lyric final came out at 374 MB for 30 s. A Codex run without the plugin read
  this repo's AGENTS.md from the folder above with its own `Get-Content`.

**The PR review** found that `init --force` never replaces `src/engine/`, so an updated 0.3.0 project's player
called a `warm()` its engine lacked: the player now warms only an engine that has it. And `warm()` reset the
engine's last time but not each scene's, so a stateful entry shorter than the seek window skipped its reset (in
Codex's reproduction a 1.0–1.2 s entry started at simulation step 48, not 1); it now resets every scene's.

## 0.4.0 by hand: the preview link, and where the time goes (0.4.1, 2026-10-07)

The user ran 0.4.0's two showreel prompts (a résumé reel and a psychedelic one) again by hand in Claude Code (Opus
5.5), with no "Render it." turn: the check 0.4.0 left open. Both pieces were good, with two complaints: one session
gave the preview link only at the end, and both took long. Neither was rendered or judged blind.

- **What 0.4.0 is for held:** reels in labelled chapters, each a different craft, one full-cut critic round, an end
  in the preview with the render offered.
- **The link came at minute 1 in one run and minute 19 in the other,** though both had the same output from
  `render.ts preview`: the link, with nothing about passing it on. This is the third record in Claude (round 4,
  0.3.0), each time with the rule already in SKILL.md.
- **Time.** Turn 1 took 91 and 93 minutes (the eval cases ask for under 60). On the critical path: 14 and 13
  minutes to the scene authors, 43 and 47 for them, 11 and 15 for the critic, 15 and 10 for its fixes. An author's
  time went into its stills loop (58–184 model calls, 22–101 stills looked at, against 3–11 minutes waiting on
  tools). No run has compared a budget for that loop, and the model alone made reels in a third of the time that
  judges scored about as high. The drafts cost about 5%, and the critic's view of motion comes from them.
- **The critic earned its 25 minutes:** its top findings became the most visible fixes (stock "chrome blobs on a
  blue gradient" came back reflecting and recapping the reel's own earlier chapters).

**What changed:** `render.ts preview` now asks the agent to post the link at once (`link` still prints it alone);
whether Claude now does isn't measured. `mix.py build` names a running preview when it can't replace a mix: on
Windows the preview held `mix.wav`.

**Found and not changed:**

- **A HUD that changes every frame costs about 10 ms** (a full-frame Canvas2D upload); both leads rewrote the
  overlay themselves (one strip went from 10.9 to 3.9 ms), and an opt-in bounded layer is the likelier fix.
- **Grid times rounded to the millisecond land a frame late at some tempos** (at 144 BPM, a downbeat at 6.6667 s
  written 6.667; also at 90 and 180 BPM). A general fix needs the video's fps and must tell a generated grid's
  rounding from measured or authored times: its own change.
- **The render's review of a short piece** (10–14 minutes, only polish in four runs of four) could be replaced by
  the director's "render it" after watching the fixes, but nothing measured that, and the showreel cases assert the
  review: it waits for a decision.

## A place to choose the idea: video-ideas (0.5.0, 2026-10-08)

The user asked for a skill to help people who aren't prompt writers start well, informed by the prompts
published on Skillry and Prompt Motion: code-video fills in what a prompt leaves open but goes on into
production, and nothing offered a space to explore ideas and leave with a good prompt first. The research is in
`docs/research/`, as dated snapshots.

**The evidence.** The recorded failures don't establish weak prompts as their cause: short prompts gave some of
the best blind scores, and the showreel review blamed taste defaults (0.4.0). The case is comparing ideas before
production; whether that saves time or improves the video is unmeasured (code-video already lets the user
redirect: in the 0.4.1 runs its preview links came at minutes 1 and 19, the first turns ended at 91 and 93).
What carries over from the galleries' long prompts is the idea, how picture and sound relate, and what only the
user has; permission to republish them isn't established, so the research links and keeps no copies. A stop
before building added nothing (round 4: every default accepted, the first frame 20–27 minutes later), so the
skill is optional and never stands in front of a request to make a video; and a helper writing its guesses in
the user's voice would turn them into requirements.

**What changed.** `skills/video-ideas/`, text only: directions that differ in what the viewer sees, then one
self-contained prompt, the user's decisions exact and the suggestions marked replaceable; a found prompt adapted
with its idea and delivery (frame size, rate, finish) kept. It stops at the prompt unless the video was asked
for; "make it" goes on with code-video in the same session. code-video's description and init's AGENTS.md
(`scripts/init.ts`) route an ideas-only request to it, since code-video loads in any project with
`videos/*/video.json`. Evals: a trigger set and nine `vi-` cases.

**Rejected:** documenting code-video's "plan first" (the lightest route and the bar to beat, but only for users
who know to say it, and it plans one video rather than comparing ideas); a mode in code-video (it pulls toward
production; 31 bytes left); an interview inside production (the stop round 4 removed); always building at once,
or always a new session (one breaks the stop, the other loses context); example prompts loaded with the skill
(examples anchor looks and motifs).

**Not run:** the trigger sets and the `vi-` cases. The skill was built, at the user's request, before the
baseline its proposal asked for (the model alone, code-video asked only to plan, the skill); if it can't beat the
plan-first route without more friction or routing mistakes, the documented route replaces it.

## Handing a project on: video-repo (0.6.0, 2026-10-11)

The user ends many projects with the same request, typed by hand: a local git repository with every file someone
needs to clone the project and work on it, required media versioned unless over GitHub's limit (then left out
and documented), no outputs, no key, secret or personal information, and a README for people. They asked whether
that should be a skill and whether it should load on its own.

**The first repository made by hand** (a Codex session on channel project 1, 2026-10-10, since published) came
out well: render inputs kept by exception, generated and paid assets kept, a `docs/ASSETS.md` of what was left
out (a root `song.mp3` duplicated byte for byte, intermediate mixes, rejected takes), a fresh-clone check. It
still took four follow-ups (a key scan, "just make sure there is no api key or key of any sort exposed in the
versioned files"; the published title the README had guessed; the working folder name out of the files; the
size), and kept a leak: `TREATMENT.md` lines 151–152 name paths under `C:\Users\<name>`, which the scan missed;
every commit carries the user's work e-mail; and `/out/` (the top folder only) let records in
`videos/<video>/intro/out/` into the first commit, while init's merge counted `/out/` as covering `out/`.
Another project adds what a clone lacks: models loaded by absolute home paths, nested `.venv/`, another tool's
render output.

**What changed.** `skills/video-repo/`, model-invoked: the request is in words, loading only supplies the
method, and nothing leaves the machine until the user asks. (Claude Code's `disable-model-invocation` takes the
description out of context, so "put this in git" would get the model's own way; both tools' validators reject
the key.) SKILL.md and `references/repository-files.md` hold the method (files by role, not type; Git LFS
offered, never set up; keys and personal details checked before the first `git add`, the commit identity
before the first commit). `scripts/audit.ts` (Codex's)
finds key copies, key files, home paths, e-mails, oversized files and duplicates in the working set, the index
and the history (on channel project 1 it flags `TREATMENT.md:151–152`); only secret-named `.env` values count,
since as literals `NODE_ENV=production` would have blocked every file saying "production". init no longer counts
`/out/` as `out/`. Evals: a trigger set, cv-23 (a git request in code-video's set), `evals/harness/plant.ts`
(what these projects held) and the `vr-` cases.

**Rejected:** explicit-only invocation (a command to remember for a request made in words); a reference inside
code-video (a git request wouldn't find it; code-video's description stays until cv-23 shows a need); a general
media-project skill (only audara projects seen); a media allowlist by default (it hides the next required
file); installing a secret scanner (gitleaks if already there); asking at the start (nothing is published before
a push, so it asks only the commit identity and name, or where the repository goes).

**Not run:** the full trigger sets and the `vr-` cases; they, with `--without` runs as the bar (the model alone
made channel project 1's repository), decide whether the skill earns its place.

**After the pull request opened,** the user asked how it behaves first, in an empty folder, and that it be as
simple as it can be without limiting the model. init writes its README only where none exists, so a repository
made first cost a test project init's README: SKILL.md's "No video project yet" path writes none. Git recipes
a frontier model knows became the outcomes they protect, and the audit lost a 130-line photo-location parser no
project needed.

**The audit's leaks.** Four more Codex passes each found a way it could print or miss a key, each reproduced and
fixed with a test in `evals/tests/test_audit.ts`: values printed in full in file listings; `.npmrc` and key
files committed, renamed and deleted passing `--history`; `.env` values read one way while Bun, Node's dotenv
and python-dotenv each read quotes their own way (each reading is learned; `${OTHER}` isn't expanded, a stated
limit); and init appending its entries after a project's `!.env.example`, ignoring it.

## One video or many in a project (0.6.1, 2026-10-11)

The user had five projects, one per video or close to it (a client's, and four for their YouTube channel), and
asked whether audara-studio would work as a studio: one repository for a channel, with a shared core. Separate
repositories and one big one had both to work, and if the big one complicated the plugin too much they would
rather drop it, since the skills have to stay light while models change fast. Several videos per project had
worked from the start (init's `--video`, the preview's picker, `out/<video>/`), and a separate repository is a
project with one video, so nothing asks which.

**What the projects showed.** Their engines were the template's but for features each added; projects copied
scenes and scripts from each other; two gave a second video a look of its own and kept the first intact without
help; a font one video registers loads for all, so deleting it stops every video; `out/` reached 34 GB, and a
channel repository's media would pass GitHub's recommended 10 GB within a few dozen episodes.

**Proposed for the studio and left out,** none resting on a failure that had happened: a look per video in the
engine (both projects managed without; engine code never reaches an existing project, so skill text would grow
"if your engine has it" branches, as `warm()` did in 0.4.1); `verify --all` with baselines (verify per video
does it); fonts loaded per video (breaks a video that plays another's scene); an engine upgrade path (a feature
of its own); channel-wide sound defaults (decisions go to `docs/STYLE.md`); and a line in init's AGENTS.md to
verify every video a shared change reaches.

**A measurement that couldn't be compared.** That last line was measured. One video, last verified on 10-08, had
had only shared files changed since. `verify --since` its old report said every sampled frame changed (1,000 of
1,000), and so did a control whose code hadn't changed since 10-07 (57 of 57): reports from another day or
machine couldn't tell a change from anything else. Fresh stills against drafts rendered right after those
verifies matched (mean colour within one or two levels; PSNR 20.7–34.5 dB against the control's 36.3–40.3, most
likely the video's TV static). No regression, so the line waits for an eval or a real one.

**What changed.** `references/contract.md` ("Changing the engine") verifies every video in the project after an
engine change; `references/engine-guide-template.md` (new projects only) gains an optional `videos/_shared/` and
"Every video loads every registered font, so a missing file stops them all". The eval `cv-second-video-own-look`
asks a later session for an end card with a completely different look while the title card's frames stay
unchanged; since old reports couldn't be compared, its plant verifies the title card twice on the run's own
machine and day. It gates a clause for style-template.md, "a video that departs from the project's look keeps it
in its own files", added only if a run fails for that reason. One run per tool (Claude Code, Opus 5.5; Codex,
GPT-6 Astra): both passed (32 of 32 frames unchanged), neither touched `src/look.ts`, and both verified the title
card unasked, so neither the clause nor the AGENTS.md line was added. A first measurement, not a rate.

## Publishing it: youtube-package (0.7.0, 2026-10-12)

The user ends video after video with the same request, typed by hand: "Help me create a youtube thumbnail for
this video. I want a png. 1280x720 pixels. In the thumbnail, I want the text "…" (for your knowledge, the title
will be "…"). In the background, use some of the high quality scenes of the actual video, or create something
new and impressive. Work hard to create the most impressive thumbnail options you can... give me 3 options. And
by impressive I also mean effective. That attracts clicks." They asked for a skill that makes the three options
("the skill must go all out") with one title designed with them, a description and tags, as files in the
project; words they give are a start to keep or improve.

The evidence, from the sessions that packaged the user's four channel videos:

- **Too little, then too much.** A first round (10 minutes) skipped the channel: the user had to name their font
  ("I did not like the font... use the same font that I used for this other video of my channel") and ask to
  "work harder". The next took 9 h 44 min and 61 agent runs, six hours on an option that lost, and banned
  generated images "(they cost money)" as the director's rule though they had approved them. Another session
  showed the user nothing for over four hours.
- **What paid:** a five-minute scan of 65 real thumbnails changed a set's type size (30% to 40-60% of the
  height) and brightness (0.19-0.23 against the niche's 0.34); a feed mock with real neighbours showed what a
  sheet of sizes had passed.
- **The video's own world wins.** Generated look-alikes, confetti the video doesn't have and a pasted face were
  rejected in six minutes ("I'd like a cleaner aspect"); the video's own computer and mascot, rendered in its
  engine, won. The user's own candidate re-staged that computer with their face: generation is welcome when it
  re-stages what the video has. Counting elements was wrong; hierarchy decides.
- **The idea beats the pipeline.** A quick first thumbnail (about 20 s of tool time) held the idea that won the
  long round; locking the given words at 20% cap height made all sixteen mockups one text wall, and craft scores
  rose while the pull to click fell.
- **The pair.** The thumbnail asks, the title answers, never in the same words (a thumbnail's words changed
  where the title already used one of them); "Claude" early; 31 to 53 characters. Chapters computed from
  `words.json` held, chapters from memory were luck; no session wrote the tags to a file.
- **YouTube** (2026-10-12): 1280x720 is still the floor of a full-quality Test & Compare; AI help with a
  thumbnail or title needs no disclosure; its terms forbid scraping, which two sessions had done.

**What changed.** `skills/youtube-package/` (SKILL.md, `references/art.md`, `references/youtube.md`,
`scripts/youtube.ts`): one exploration (about six rough ideas, 10-20 titles shown early), one fresh critic,
money only after a yes, the package in `videos/<video>/youtube/`; init's AGENTS.md routes a packaging request to
it with the video left as it is. Evals: a trigger set and four `yp-` cases.

**Rejected:** a mode in code-video (3 bytes left; it pulls toward building the video); a compositor or layout
template (one look for every channel, where a camera, any page rendered at an exact size, sets none); scraping
YouTube (its terms; `niche` uses oEmbed and the Data API); a fixed count of drafts and judges, CTR guesses or
averaged scores (a salience score once pulled a design toward the cliché its brief ruled out); exports split
from sources (copies drift); three titles, 4K by default, an SRT, channel memory across projects (the user asked
for one title at 1280x720; captions offered).

**Measured and fixed.** YouTube's real tile sizes (youtube.md, measured 2026-10-12) replaced the preview's guessed
360, 246 and 168 px; rembg's default model needs a paid licence for commercial use, and Pillow on Windows drops the
font's kerning (art.md says what to use instead). A research agent's `.playwright-mcp/` logs (signed links carrying an
IP) went into a commit; the branch was rewritten before any push.

**What was checked.**

- **Triggering:** Claude Code (Opus 5.5) 22 of 23 cases, loaded on 94% of packaging requests and no near-miss;
  Codex (GPT-6 Astra) 23 of 23. cv-24 and vi-23 passed, so code-video's and video-ideas' descriptions stayed.
- **yp-given-words on Claude:** with the skill, 25 minutes: three different bets, the title used exactly,
  description, chapters, tags, the video and engine untouched. Without it, 32: three strong thumbnails, no
  description or tags, files in ignored `out/`, the engine's `post.ts` changed to render the type.
- **A blind panel** of six judges: every one chose whichever set came second, so the vote measured position.
  Counterbalanced scores out of 10, with the skill against without: variety 7.8 / 5.8, honesty 8.0 / 7.1,
  legibility small 7.3 / 6.6, click pull 6.8 / 7.1, craft 7.0 / 7.2, fit with the title 8.1 / 8.2. The pictures
  are on a par; the skill adds the package, variety, honesty, time, and a video left as it was.
- **yp-title-only** left "Claude" out as bait, reading a rule against showing a product's interface as one
  against naming it; youtube.md says a name the video is about belongs early.
- **yp-given-words on Codex,** four runs: the first made only thumbnails and title, calling the rest not asked
  for, so SKILL.md says the package comes even when only the pictures are named; the second wrote its notes into
  the treatment's Decisions, so a package's go to `youtube/NOTES.md`; its replies stay a few lines, so open
  decisions live in the notes.
- **Cost:** the runs inherited the user's effort (xhigh, ultra), and the panel took about 537,000 tokens. The
  user can afford Codex runs, not Claude Code ones at that effort: the rest of that release's task runs were Codex's,
  grading moved to scripts, and `trigger.ts` takes `--effort` (a first check: `--effort low --runs 1`).
- Codex's reviews found `check` passing broken images and failing right ones: an image counts only where Chrome
  draws it (`evals/tests/test_youtube.ts`). **Not run:** `yp-nothing-given`, `yp-images-budget`, cv-24 and
  vi-23 on Codex, anything that spends.

**One option in a format from the niche (2026-10-13).** The user asked that one of the three options "look for
successful videos of similar content and copy its style, if possible", a successful video being one "that has
much more views that would be expected for its channel size". The evidence: at the user's word, a session rebuilt
the layout of Welch Labs' guest video on 3Blue1Brown ("But how do AI images and videos actually work?") from the
video's own frames in seven minutes, and the user preferred it to every other option of two sessions. By their
measure it wasn't an outlier: 2,158,820 views, 0.25 times the channel's subscribers and 0.68 times its average
per video, where vidIQ's outlier score starts at 2x; it was the subject's big video, and its layout was the
mechanism the video explains. So SKILL.md gains a niche step, fit first and numbers second (art.md, "The niche,
and a format that worked"): one option takes the best-fitting format, never its pixels or brand, rebuilt from
the video's material, and `niche` reports views as multiples of each channel's average and subscribers. Left
out: a fixed threshold (the user's preferred reference would have failed it) and recent uploads' median (two
calls per channel, skewed by Shorts). **Not run:** a task eval, and `niche` against the real Data API.

## Small fixes from three published videos (0.7.1, 2026-10-13)

The user published two videos made with audara-studio on their channel and finished a third, was happy with all
three, and asked whether the plugin behaved as expected, with small improvements only, nothing that risks what
works. What worked stays: video-ideas stopped at the prompt, treatments came before scenes, verify `--since`
showed what each change touched, critic rounds found real problems (one video's stillness went from 65% to
17%), costs came before every spend, and youtube-package's first real run took 6 minutes.

- **Renders on the integrated GPU.** One final render ran at 1.1 fps on the Intel GPU against 3.7 on the NVIDIA,
  a heavy stretch 0.2 against 2.4, and its ~18 drafts had all run there; art.md's `CHROME_FLAGS` advice was never
  read by render.ts. The template's render.ts now asks Chrome for the high-performance GPU and reads
  `CHROME_FLAGS` (new projects only).
- **Effects muted by the mix.** About 200 of 476 effects came out at -60 dB: a `target_db` of 0 or less asks for
  no lift, so the solver stopped at its least gain without a warning. mix.py now refuses it.
- **Keys pasted in the chat** ("I want you to use exactly these keys. I'll invalidate them right after"), in all
  three projects, where elevenlabs.md said to restart with the key in the environment, a rule nothing explained.
  One session set it in the user's system, putting both keys on a command line and keeping them after. A pasted
  key now lives for the session only, in a file in its temporary folder (elevenlabs.md, images.md).
- **`verify --only` replaced the whole video's report** ("overwrote my full-video report, but I'd kept a copy"):
  it writes `verify-only-<ids>.json`, and scene authors pass `--out`, since an older render.ts doesn't.
- **Two renders lost to memory:** each was left in the background when its session ended the turn, and Claude
  Code stopped it when memory ran low; critique.md names the case.
- **Disk.** One `out/` reached 41 GB beside a 1.7 GB final, and critique.md said it "costs nothing". A separate
  session freed about 120 GB in groups with sizes and reasons, but offered every project's `.audara-cache/`
  after searching one project's code, and another's holds the scripts that make its mix and textures.
  critique.md's delivery now offers that cleanup, never deliveries or anything the project names as a source,
  after a yes. (Changed in 0.11.0, "Disk": cleanups on request at any time, keeping what the next round needs.)
- **On screen.** A video showed "Modelo com LoRA do diretor" and the user's real name until: "I do not want to
  display my real name ([name]) anywhere... do not mention 'o diretor'"; about 25 honesty captions piled up
  ("too overwhelming... remove them all"). treatment-template.md keeps the word "director" and a real name from
  the user's files off screen unless they say so, and labels come once, where a viewer would take it for fact.
- **Smaller ones:** the treatment's message carries the preview link; a stale preview is restarted; a rounded
  cache key is drawn rounded; a published title comes from `niche` or the Data API, never yt-dlp (it returned
  YouTube's English translations).

**Considered and left out:** effects levelled against voice and music together (every narrated mix would
change); a report of the closest voice-over-music gap (new code); the projects' engine additions (as in 0.6.1);
smaller drafts (they would change the grain the critics judge); more effects by default (one director's taste).
**Not run:** a task eval, and the GPU flag on a one-GPU machine or in Codex's sandbox.

## Sound for any video: a commercial made of AI clips (0.7.2, 2026-10-14)

The user ran a long prompt for a client's 60-second commercial in a fresh folder with 0.7.1 installed. It left
the tools open ("The choice of tools is up to you. Go all out. You can use motion graphics, AI video generation,
3D graphics, or whatever else") and didn't name audara. No audara skill loaded, and they asked whether that was
right. What the film took is in `docs/research/ai-video-commercial.md`.

- **code-video was rightly left out:** a photoreal man from OpenAI keyframes and 22 Higgsfield image-to-video
  jobs ($14.32 of a $20 budget), composited in Python and ffmpeg. Code draws no photoreal person, the footage
  path holds seconds in GPU memory, and the engine renders opaque H.264 while the captions had to go over the
  clips. The session read only code-video's first 6,000 bytes, before the body's "AI video clips only when the
  director asks", which allowed what the description excluded.
- **soundtrack was a miss:** the session ran `eleven.py` for its music and wrote its own narration, effects and
  mix tools (621 lines) without loading the skill; the music plan's terms for a company's ad came up only after
  the score was in the cut.
- **Why, unknown** (the thinking was redacted). soundtrack's description read as code-video's companion. Fresh
  sessions don't bear it out: st-25 (the prompt adapted: keys, links and brand swapped, a short text script in
  place of the PDF) loaded soundtrack in 8 of 10 runs on 0.7.1's descriptions (Opus 5.5).

**What changed.** soundtrack's description names filmed and AI-generated videos and `--out <dir>` for one made
elsewhere, and rules out only making a voice clone (narrating in one the user has is in scope); code-video's
sends AI clips' sound to soundtrack. Trigger cases st-21 to st-25. The harness turns an installed audara-studio
off for every run (st-25's runs had loaded the installed copy beside the linked one).

**Left out:** code-video stretched to such films (no alpha, no photoreal people: a compositor's job); an alpha
export (one project); a skill for films of AI clips (one project, paid evals, providers that change monthly);
soundtrack's scripts fitted to this film.

**What the counts show.** With the installed plugin on, st-25 loaded soundtrack in 3 of 13 runs on `main` and 7
of 13 on the branch; with it off the gap didn't reproduce: 8 of 10 on `main`, 7 of 10 on the branch (code-video
first in the rest). No routing improvement was shown: the wording stands as a clarification. **Not run:** a task
eval (the voice tool came fifty minutes in, beyond a trigger run), Codex's trigger runs, Sonnet.

## Photographic 3D from golden-temple (0.8.0, 2026-10-15)

The user pointed at [golden-temple](https://github.com/Leonxlnx/golden-temple) (MIT, Leon Lin, commit `97fd9ec`):
a golden-hour Japanese temple built in three.js and GLSL with Claude Code (Opus 5.5), a 70-second 1080p60 film
rendered in headless Chrome with no models, textures or HDRIs, 24.4 million triangles and 8 averaged sub-frames a
frame (about 4 hours on a laptop iGPU). They asked what audara could learn from it to reach that quality as an
option, without making every piece realistic or risking current behavior. About 2,500 of its 31,000 lines are
reusable engine (PBR material patching, a sky, aerial perspective in every material, a fitted sun shadow,
occlusion, a depth of field); the other 28,000 build the temple. audara's engine averaged sub-frames but gave a
three.js scene no index to jitter by, and its docs led to flat materials and THREE.Fog. The user's own projects
had hand-rolled shadows, area lights and a depth of field, which 0.6.1 and 0.7.1 left out of the engine for
scope, not for not working.

**A proof of concept** rendered one small scene three ways at 12 sub-frames. golden-temple's way read as a
photograph on the macro, while the wide shot of the same simple geometry still read as CG: the geometry the lens
resolves sets the ceiling, which its macro-then-reveal grammar answers. AgX against the engine's shoulder was a
small difference, so the engine's post stays. Sub-frame jitter kept the adaptive sampler climbing (108 sub-frames
on a near-still frame, 12 without). Codex agreed on a kit copied on demand, never a default, and added that a new
tone mode would also have to drive the sampler's error estimate, which once undersampled when they disagreed
(0.3.0).

**What changed.** `skills/code-video/references/realism.md`, and the realism kit in
`skills/code-video/assets/realism/`, copied into a project's `src/realism/` only when a piece needs it, with
golden-temple's MIT notice. One engine hook, `SUBFRAME` in `gl.ts` (the sub-frame's index, -1 for a single
sample), which nothing in the engine reads. Evals: `cv-photoreal-shot` (a stone lantern at dusk, macro to reveal,
judged blind with `--without`), a control in `cv-title-card` (no `src/realism/`), trigger case cv-26.

**The prompt, found afterwards** (the author's "How I made this" on X,
<https://x.com/LexnLin/status/2110657793376039323>): about ten generated images of temples as references, and ten
7-second shots each pulling back from a close-up; golden hour, as real as possible, matching the references "until
you reach 99.9%"; detail "2x more than you think is enough", "zero flickering"; verify and iterate "even if it
takes days". So macro-then-reveal was the prompt's, not the model's find; what the kit ports is what the model
built to meet "zero flickering" and "as real as possible", which is why it is worth shipping; and the quality came
from a visual target and an open-ended loop, which realism.md had treated as optional. Its method now starts with
a reference board (generated ones at about $0.04 each, after a yes, never in the frame), a side-by-side compare
and an agreed time budget (those two are audara's, not the author's). The critic makes its own pairs: the
builder's would break its independence.

**The preview.** At 1080p the kit's example cost 8.4 ms a frame on a laptop RTX 5070 and 53 ms on its integrated
GPU, the depth of field 37 of the 53; `lens.ts` now stops its taps at the largest blur nearby and `dofStep` thins
them on a preview path: 3.8 and 26 ms. golden-temple itself built for 137-161 s, then played at 2.4-3 fps on the
integrated GPU. One sample a frame shows no jitter, soft shadows or motion blur, so the finish is judged in
renders. At the user's word a paused `refine = true` frame is rendered once at 12 sub-frames and held (24% of its
pixels differed from one sample); refining progressively would have needed new accumulation in the engine.

**Checked:** the example video unchanged by the hook (48 frames against a baseline verified twice); the kit
building on an engine without `SUBFRAME`; the kit scene bit-identical after different seek histories, its
crossfades in four runs of five (one differed by 1 level in 2 pixels, unexplained). Jitter took `mcflicker`'s
residual on a 6-second clip from 0.748 to 0.711 per 255 (5% less shimmer): a modest gain on a scene with little
thin geometry. Stability holds only for a fixed sample count, and the docs say so. cv-26 loaded code-video in 3
of 3 runs, the near-miss cv-12 (a realistic AI clip) in 0 of 3 (Opus 5.5). **Not run:** `cv-photoreal-shot`
with and without the skills, so whether a fresh session reaches the kit and beats the model alone isn't measured;
Codex's trigger runs; a long photographic film; another GPU.

**A code review, settled with Codex.** Adaptive sampling on a jittered scene ran the example's poster to 324
sub-frames, the cap, so render.ts renders a `refine` range at a fixed 12 unless `--samples` says otherwise. Each
entry's scene is built when the page opens, with `Lens` targets (about 150 MB at 1080p) and a shadow map (about
128 MB at 4096²): sharing targets, and keeping maps only for the two `Sun`s fitted last, took four shots from
1,180 MB of GPU memory to 600. `Sun.fit` snaps to whole texels (155-234 pixels of a still camera's frames changed
by over 2 levels, now none). The camera blended direction components, with no direction half-way between opposite
keys; it now interpolates pan and tilt. materials.ts names any of three's shader text it can't find, so a three
upgrade can't leave shadows crawling silently.

Considered and left out: a tone operator (a small difference, coupled to the sampler's error estimate); a shadow
setting in the engine (scenes turn shadows on around their own draws); golden-temple's global shader-chunk
patches (they would reach every scene of a video); its ambient volumes, volumetric light and god rays (the last
two off in its own film), water, vegetation and SDF sculpture as kit code (each a scene's own); a shimmer metric
in qc.py (golden-temple's `mcflicker` was used by hand); a realism example in the template, or realism as the
default for 3D; the sub-frame index as a field of `Frame` (a global keeps the kit working on an older engine);
the sky's sun-only terms in its vertex shader (no measurable change).

## Iteration time on a 13-minute video (0.8.1, 2026-10-21)

The user made a 13.5-minute pt-BR channel video at 60 fps with 0.7.1 over eight days (a build, seven rounds of
notes, a Full HD render) in Claude Code with Opus 5.5 at xhigh and ultracode, a mode that runs every task as a
multi-agent workflow. Very happy with it ("The video is getting superb! Nice job so far."), they asked why
iterating took so long: draft renders of over an hour, a critic review after every round of notes, and a final
render that took several approaches. A session read the 371 MB transcript, 54 workflow records and the project.

**What worked, to keep:** the build's critic and verification (all five concept findings came in the build and
the first round of notes); the notes saved verbatim; a `?t=` link for every change, with offers the director took
("Do as you suggested"); a note-by-note check, which found notes done in the code and not on screen.

**A critic round after every round of notes.** The rounds took about 71 hours from message to hand-off; model
time on the main thread was 7-12% of a round, and ultracode's own patterns (a verifier per critic finding,
skeptics, design panels) were about 13% of 107M workflow tokens. Rounds 1-6 each ran a critic round on a draft
(from round 3 the whole video, 68-77 minutes on the critical path, five or six critics); round 7 ran none. From
that draft to the hand-off took about 35 of the 71 hours (an estimate that includes the fixes and recaptures, so
not all of it was avoidable). The text didn't ask for it: "any further round follows their notes" read as a
round after each set of notes. Of the 95 confirmed findings, the cheapest check that reproduces each once found
was stills or sheets for 38, a measurement of the mix for 34, qc.py on a segment for 10, verify or the data for
6, the docs for 2, and a fresh critic only for the 5 concept ones; none needed the whole-video draft
(reproducing a known defect doesn't prove the lead would have found it). The critics raised 8 things before the
director did, and in 6 the fix didn't satisfy them; about 320 of their roughly 330 notes were things no critic
raised (voice, taste, intent, facts only they knew); they reversed two critic-driven changes; verification rounds
mostly found regressions of the last round's fixes. They never asked for a critic; their one question about time was
"can you check why workflow is taking so long to finish?", after 3 h 16 min without a status. Round 7, one
scoped reviewer on a 0-60 s clip, took 1.9 hours and was approved 15 minutes later (five late notes: no matched
comparison).

**The final render.** One `render.ts video` used one browser's main thread (GPU 27%, CPU 33%), an estimated
6.5-7.2 hours. The agent stopped it and improvised queue scripts and a join: four renders at once doubled the
frames an hour, but about 75 minutes went to the improvising (a healthy piece killed as hung, since render.ts
printed a line only every 60 frames). Its first ETA, from the first 60 frames, was 1.9 hours, while the average
was 2.8 fps by 35 minutes. render.ts also named the file before checking the browser log, so a failed run left a
file that passed for a render.

**Steps inside the shutter.** A QC found one-frame double images in the final: scenes stepping on `t` inside a
frame's motion-blur shutter; a scan flagged 2,154 frames in 72 of 88 entries. Every check before the final
renders one sub-frame, and verify guards only cuts between entries. Authors had written `t >= frameTime(moment)`,
which puts the step on a frame's centre. The repair took 8.5 hours overnight without asking. Also: a scene's
cached grid kept whichever moment first drew it, which verify's seeks, coming after the first fill, can't catch
(reproduced on the example: a scene that remembers its first frame passed verify, 0 of 117 renders mismatched);
the build held the preview link 34 hours though the rule was there; a stale mix voided a critic's sound review
twice; `mix.wav` couldn't be replaced while held, so the agent stopped the director's preview 8 times (what
held it is unverified); verify's changed stretches flag 98-100% after a re-timing.

What changed:
- **critique.md, the cadence.** After the build's full-cut round (and, past 30 s, its verification), a critic
  round runs when the director asks ("check this part carefully" is a note) and before the render; a round of
  notes goes through the stills loop, with qc.py past a minute on draft clips of what changed (one round did that
  in 23 minutes; two that drew the whole 13 minutes took over two hours each). Its hand-off offers a critic round
  only when it rebuilt much of the cut or left something the lead's checks couldn't settle (Codex: an offer every
  round is ceremony). SKILL.md's Critic line and status line follow.
- **render.ts (template):** load errors stop a run before any frame and before the file takes its name; a progress
  line every 10 s with the last minute's rate; `-shortest` gone (at 29.97 fps it cut the last frame). `video --jobs N`
  renders pieces of about 4 s on N browsers, a piece's end moved to a hard cut nearby and never inside a stateful
  scene, comparing frames where pieces meet; `--resume` reuses pieces only while inputs are unchanged and hashes
  match.
- **contract.md, engine-guide-template.md:** compare the clock, not the moment (`frameTime(t) >= tCut`), a
  `--samples 12` still at the frame nearest a step to see it; the cache rule corrected. Eval
  cv-direction-rejection: rounds of notes run no critic round after the hand-off.

Considered and left out: the project's per-frame shutter windows (they drop motion blur, strobe and go stale with
any edit; `frameTime` in the scene fixes the same frames); a whole-video step scan in verify (about 3.7 hours in
one process); `qc.py --against` a draft after the render (it finds the class after the hours are spent); the
project's streamed-footage hook (a feature for its own change); comparing a moved entry at its own time in
verify; profiling the draft's per-frame floor; the voice-pick tooling; ultracode's verifiers and review loops,
which are the mode's, not the plugin's; a piece length from sampled costs (4 s with the cut snap is simpler).

Checked: one render and `--jobs 3` gave identical decoded frames and audio; `--jobs 2` took 66 s against 105 s
(its 4 pieces bound it; the long video's twofold gain at 4 is the evidence for longer ones); the comparison where
pieces meet caught a scene that remembers its first frame, which verify passed (`evals/tests/test_render_*.ts`).
Codex found the class `--jobs` brings: probing the next piece's first frame advanced a stateful scene starting
there, so the probe skips frames whose shutter reaches one. **Not run:** a task eval; `--jobs` on a long video;
whether rounds of notes without critic rounds keep the quality, which the evidence leads to expect, not measured.

**Follow-up (2026-10-21).** Six fixes from 15 findings, among them an encoder exiting mid-render that left the
render waiting forever, and a stateful entry beginning at 4.001 s at 60 fps whose next piece's warm-up replayed
shutter samples with negative `f.dt`, so the planner protects the leading shutter too. Left out by agreement:
fatal seam warnings, hash and scheduling changes without a demonstrated gain, a browser-log race without a
reproduction, startup worker fallback, and locking concurrent renders to one output (it needs its own design).

## Five tested prompts, and what they showed (0.8.2, 2026-10-26)

A research session (Opus 5.5, with Codex) looked at huashu-art-motion's styles, ManimGX's 3D math animations and
an X post's prompt (written by the model after its run) and recommended no skill change: what carries over (how a
medium is physically made, curves as lit tubes, a number measured from the drawn geometry) the engine already
expresses. It drafted four text fixes to make only if a run showed the failure (a painterly brief drawn as flat
vector; flickering strokes; a named painter as a palette swap; ambiguous 3D crossings) and wrote five prompts,
which the user ran word for word on 0.8.1, each in an empty folder (Opus 5.5 at xhigh), and judged all good: an
ink wash night train, Van Gogh's Wheat Field with Cypresses as about 260,000 strokes, the Hopf fibration as lit
tubes, Archimedes' sphere and its shadow, and a music video for the user's song built by a lead and five scene
authors. Times are in the table below; nothing was spent.

**What worked, to keep.** In every run the critic, writing its first look before reading the treatment, caught a
real defect the builder's stills had passed (a train drawn as vector shapes in a painted landscape, a frozen
ending, a sphere rendered inside out for the whole film, one world laid out like another). verify held through
five custom renderers. None of the four drafted failures appeared, so the fixes stay unmade.

What the evidence said, and what changed:
- **Check scripts in out/.** motion.md saved its probes under `out/`, against critique.md, and scene authors, who
  read motion.md but not critique.md, followed. motion.md and treatment-template.md now say `.audara-cache/`.
- **verify's 1/255 failure.** The Archimedes run failed verify on 2-3 px at moving probes and, after about 33
  verify runs, made its glass opaque to pass (its hand-off still said glass). Overlapping transparent faces in
  the engine guide's own 4-sample `makeRT` failed 5 of 5 runs; without samples 8 of 8 passed, and twice the size
  without samples (`pxScale: 2 * SCALE`) passed 8 of 8 with edges as smooth. The same class cost about 23 min in
  0.4.0's sky run. render.ts's determinism message and the engine guide now name it and the remedy.
- **Glow that changes colour.** STYLE.md let the vermilion cursor go "2-6x" above 1 (the style template's example
  was `C_ACCENT * 3.0`); five builders each found by trial that it turned pink or salmon. Measured, the hue moves
  only 9° to 17° by 6x while the saturation falls from 0.89 to 0.38: the shoulder holds the strongest channel near
  1 while the others climb. The engine guide, style-template.md and images.md now say a saturated colour pales on
  the way up (images.md's unmeasured "washes to white" contradicted the measurement for a colour on its own).
- **Clips cut too short for qc.** A scene author's clip read nothing still because its end cut a still stretch to
  1.43 s, under qc's 1.5-s minimum; it cost a round, a whole draft and a script reverse-engineering qc. critique.md
  said to pad clips, but in the lead's paragraph: guidance stated only to the lead doesn't reach scene authors.
  qc.py's `--offset` help and the critics' tools block now say to take 1.5 s more on each side.
- **docs/prompts.md, new:** the five prompts word for word, with what each took and how to adapt it. No skill
  reads it, as 0.5.0 decided (examples a skill reads anchor its looks); the README links it.

Recorded again, cause open: the preview held `mix.wav` on Windows (the third record); the treatment went out late
or never in two runs (the fourth record); the music video's lead skipped the storyboard round before several
authors built, and a world was polished for about 105 min before the critic found it repeated another's staging.

Considered and left out: verify tolerating GPU rounding (it weakens the check behind f(t), and the flake now has a
named cause); finding what holds `mix.wav` (needs a reproduction); a treatment nudge from a tool line (init's
own line didn't hold); a firm storyboard round (one run; replaying the critic on that treatment would settle it);
style frames not posted, no time left in the status line, hand-offs that dropped or overstated an item (the text
already asks for each, and SKILL.md had 11 bytes left); collapsing Direct3D's shader warnings (small cost); a
window field in AudioData for a song window's fade, a mix.py warning about a pre-timed effects stem, util.ts
usable from a bun script, and keeping the verification critic out of CRITIQUE.md (one occurrence each). Not run:
a task eval, the prompts on Codex.

### The same five prompts without the plugin

That evening the user ran the five again with audara-studio disabled, to see whether the plugin limits what Opus
makes: same machine, Opus 5.5 at xhigh, one run per arm (runs 2-5 without the 1M-context variant the others
had). Each arm ran its five at once, the plugin's runs 1-4 sharing the GPU with the music video's six agents.
Opus 5.5 without the plugin rendered three on the CPU in Python and one with ModernGL. The user's verdicts,
unblinded: the ink train about the same; the Van Gogh, Hopf and Archimedes pictures about the same but silent
without the plugin, so its versions were better; the music video better without it ("it seems the plugin
forced opus to use too much text on the screen. Without the plugin it created better 3D animations"), except
the plugin's last scene, the door.

| Prompt | With 0.8.1, to the hand-off (draft), critic rounds | Without, to a final MP4 | Output tokens, with / without |
|---|---|---|---|
| Ink night train, 20 s | 74 min, 1 | 51 min, with sound: the prompt asks for it | 347K / 211K |
| Van Gogh, 20 s | 82 min, 1 | 36 min to its first hand-off; silent | 321K / 164K |
| Hopf fibration, 30 s | 65 min, 1 | 38 min, silent | 290K / 148K |
| Archimedes, 40 s | 83 min, 2 | 27 min, silent | 365K / 138K |
| Music video, 46 s | 4 h 55 min (about 4 h 20 min without a network outage), 2 | 65 min (about 4x) | 2.19M / 240K |

- **Sound by default was the clearest gain;** the plugin's synthesized scores took 2-5 minutes each.
- **Prompts 1-4: comparable pictures, the approach not narrowed.** The critic rounds and fixes were 21-39 minutes
  of each plugin run, and some defects they caught came from the run's own route. One steer: the ink run's
  STYLE.md put "a red seal or a red accent" on its Avoid list, where the model alone added a seal: 0.4.0's class
  again (an Avoid item against what a named style asks for). Prompt to first file was 3-12 minutes shorter with
  the plugin; the model alone wrote 47-111K output tokens of thought before its first file.
- **The music video.** Text was on screen in 18 of 24 evenly spaced frames of the plugin's draft, against about 6
  of 23 of the other's. The one thing carried through the worlds was the lead's draw, a lyric-writing cursor; the
  template's default is no lyrics on screen, but SKILL.md's Look step asked for "the key moment, its words
  included". The model alone's was a die, from the lyric "jogo os dados", built as lit three.js objects. That the
  plugin caused the density is an inference. What multiplied it (words designed into the frame, type minimums,
  legibility checks) is round 4's fix for a lyric video that was captions over any background, and round 4 and
  0.4.0 judged the plugin's lyric videos above the model alone, blind: a change that dials text back keeps that.
  The critics made the door work, the user's favourite scene, built by a scene author.

What changed: SKILL.md's Look step asks for "the key moment, with any words it shows", which keeps the case
8671961 wrote "its words included" for and stops presuming words (its effect on a run like this is a hypothesis:
the concept was the lead's, and the song invites text). docs/prompts.md gives both arms' results and tells
prompt 5's users to say whether they want lyrics on screen.

Considered and left out: the Words on screen slot showing "none" (the lead read the default and departed on
purpose); a storyboard-critic pointer in SKILL.md (5 bytes left; the late catch cost about 19 minutes off the
critical path); the verification round only past a minute, or off the critical path (in both 30-60 s runs it
caught sync slips: formula terms 20 frames late, tokens 6-10); a critic finding for unasked words (type alone can
be the bold choice); an eval assertion on lyrics (the treatment argued for them, so it would pass); `--jobs 2` for
drafts (unmeasured); a change for the seal (style-template already says a named style brings what defines it).
Two tests would settle more: replay prompt 5's brief stage (about 12 minutes) three to five times with the old
and new text, counting how often the lyric becomes the one thing; and build one treatment by a lead alone and by
scene authors, concept and checks held fixed, judged blind.

## A house style from a finished video: nutlight-style (0.9.0, 2026-10-30)

The user made a 14.5-minute pt-BR explainer with 0.8.1 over seven revisions: squirrels in a programming world
drawn in code, narrated in their ElevenLabs voice, scored from their own music library. They asked for that
style as a small reusable skill, so many videos could share it without a session reading the old project: the
look, motion, musical sensibility and editing kept, subject, scenes, script and music free. The sources were the
director's 16 messages, the style document, eight reference images and the library's catalogue (39 tracks).
Nobody listened to the music: the director's approval in the last round is the only listening evidence.

**What recurred in the notes became the skill's craft** (`references/look.md`, `motion.md`, `music.md`): ideas
acted out, words living in the world, no category labels ("exemplo", "experimento mental", "analogia" removed),
no hard cuts, a face toward us as one head turned. Two scores synthesized in code were turned down ("too
repetitive, slow, and sad"; "sounds forced") and the director's library approved ("Overall, I like the music
selection"), audible ("Do not mix it so quietly"). **Left with that video:** its places, tracks and marks, the
names the agent gave its squirrels, at first its rig code (159 KB: the first real run reversed that, below), and
its style document, which contradicts itself across revisions (flat cel shading in 3, soft gradients in 6).

**The consultation with Codex.** It first wanted a style kit outside the plugin, and agreed to the plugin on
maintenance: the style names code-video's and soundtrack's steps, so one commit and one eval run cover both, and
one update reaches both tools on both of the user's machines. Rules cut as over-generalized from one video's
repairs: a camera that never stops, a fixed ladder of transitions, a cue per chapter, obligatory whooshes, no
stretching, a fixed loudness under the voice, a table of hex colours and a recipe for the rig. Brains, robots,
circuit boards and code rain stay items to avoid, findings only when nobody asked for them and the subject
doesn't need them. The rejected scores stay here, not in the skill: "library first; other sources when they
serve the brief" carries the lesson.

**The user's decisions:** the skill lives in the plugin; the eight images are theirs, made with ChatGPT's image
model, and ship under the plugin's license; the music has no redistribution rights and doesn't ship, and
generated music waits for their yes; the squirrels are the cast, each video casting its own; the name is
Nutlight ("squirrels-style" first, then a word ordinary requests won't contain); no plugin file names the
reference project.

**What changed.** `skills/nutlight-style/`: SKILL.md, `references/look.md`, `motion.md`, `music.md`, and
`assets/references/` (the eight images and a README of the author's description). code-video's and soundtrack's
SKILL.md unchanged (6 and 11 bytes left, and nothing showed they needed more). Evals: a trigger set and
`ns-new-subject` (a honeybee swarm choosing a home, after Thomas Seeley's research). A `mix.py` cue list for
scores cut from several tracks waits for evidence.

**What was checked.** That video's style document measured 22-32% of a night frame as near-black; the dark
images here measure 11-15% under 0.06 in sRGB luma and 45-61% in linear luminance, so look.md asks to measure the
reference and the still the same way rather than giving a number. The first draft's proportions came from that
video's design sheet ("the head is the biggest mass"), which images 01 and 02 contradict, so look.md describes
the images. Trigger: the skill loaded in all 30 Claude Code runs of the ten named requests (Opus 5.5) and in none
of the 30 near-miss runs (squirrels, cute animals, Kurzgesagt- and 3Blue1Brown-style went to code-video); Codex
(GPT-6-Astra) 20/20. Codex's review loosened techniques that had hardened back into rules (joins only on
downbeats, digits always circled), and the tracks are copied into the project so it rebuilds elsewhere. The
references README, once only in the reading list, is read before the style frames, in every scene brief and by
the critic. Not run then: ns-new-subject (three turns, hours).

**The first real run, and the kit.** The prompt now entry 6 of `docs/prompts.md` (a 40-second explainer of how a
hash table finds a key, staged as a squirrels' nut warehouse; Opus 5.5 at xhigh) did what the skill said, but the
squirrel was its own: with no code to start from, it wrote a 22 KB squirrel module from words and two images, a
different animal (a flat ring for a tail, a small body, half-lidded eyes). The user: "the squirrels style are
very different from the ones from the reference images and the ones from [the reference video]. Both squirrels
face and body are different. This is not good. We need to create a visual identity for consecutive videos on my
channel." The reference video's squirrel had taken seven revisions of notes; words and two stills can't carry
that, and each run would land somewhere else. So the skill ships the cast as code, `assets/kit/` (about 480 KB of
TypeScript copied into a project's `src/nutlight/`, as code-video ships its realism kit): the reference video's
squirrel rig and the stage it draws on, its names and places taken out. It runs on the template's engine
unchanged, and its cast sheet beside references 01 and 02 shows the reference video's character. The skill casts
from the kit and extends it, never drawing a squirrel anew; a project's kit is its own copy, so a newer skill
never changes a finished video's look unless the director asks.

**Not against the director.** The user: "If in a new video, user ask something completely different explicitly in
its prompt, the kit we just added must not work against it." The text read as absolute ("every character is the
kit's squirrel", meant against the model's own drift), said nothing of code-video's other means inside a
Nutlight video, and didn't tell a video in another look to leave `src/nutlight/` alone, though an edit there
reaches every video. SKILL.md now has "When the director asks for something else"; ns-new-subject tests a human
beekeeper the kit doesn't draw, and a later video in flat Swiss typography that must leave `src/nutlight/` and
the first video's frames as they were.

**The run with the kit** (the same prompt): the squirrels are the references' animal (round head, big glossy
eyes, cream muzzle, spiral tail, where the run without the kit had a flat ring for a tail and a cat's face), and
the kit's code was left alone but for four brass colours in its `palette.ts`. One of the 39 tracks was picked
by measurement and cut at three places on downbeats; nobody has listened to it. The critic's two rounds caught a
doorway that popped in, "10" shown for 110 and faces that read as scowls, all fixed. verify failed now and then
by 1/255 until lit plates and glows drawn between sprites became painted sprites; whether the Stage's flat shapes
are the cause in general isn't known. 2 h 2 min to the hand-off, against 1 h 47 min and 1 h 2 min without the
kit; nothing was spent. Left open: the voice about 8 dB over the music against the plan's 10, and the hall
lighter than the references (7% near-black against 15%). The user judged the final MP4 good.

**Codex's reviews of the kit**, probing in memory helpers no run had drawn, found 14 defects over three reviews
(reaches that reported success while the paw missed, a sky that ignored a lens's clip, marks lit by the moment they
flushed, among others), all fixed; held poses and the cast sheet stayed as they were, apart from two visible changes
(`startled`'s front paws following its raised forearms, the typing squirrel's reach landing). The arm blend took four
designs, each broken by a counterexample: lerping joint positions (opposed forearms cancel half-way); lerping angles
the short way round (stand → tap jumped 114 units); a fixed cut on the upper arm's angle (it flipped when the body
moved 2 units); and a 37-unit front-view jump came from an earlier fix lerping positions again. A blend between two
angles has to switch sides somewhere (there's no continuous mean on a circle), so the switch sits where a paw doesn't
go: in 1,080 blends per view, every paw step over 12 units per 1/200 of a blend had its target inside the torso,
behind the back, or at the cut over the head.

## What a video is for: standing editorial guidance (0.10.0, 2026-11-02)

The user gave the same editorial brief with every script or editing decision and asked to make it standing:
entertain, show and teach, in that order; poetic licence, bounded by what a reasonable viewer comes away believing;
a working title and thumbnail words before the outline, deciding the opening. (Teaching as a duty changed in
0.11.0, "Teaching rides in the story".) It couldn't live in video-ideas alone
(optional by design since 0.5.0: "make a video" never loads it, and code-video's Brief writes narration nobody
gave), and fresh agents don't inherit the lead's guidance (0.8.2 lost a round and a draft to that). Three lines
pulled the other way and were reworded: the storyboard critic's "every claim, number and diagram true or labelled",
Nutlight's "what the voice says, a character does", and a required thumbnail word (a thumbnail may have none).
YouTube's pages (read 2026-11-02) back the link, not the order ("Ensure your intro delivers on the promise made by
your thumbnail and title"): writing title and thumbnail first is the user's rule.

**What changed.** The guidance went into code-video's `references/treatment-template.md` ("What a video is for",
the Promise line, Never claim, "Keeps true" in every scene brief), which every Brief already reads, not a new
`references/editorial.md` (Codex's proposal): code-video had 6 bytes left, soundtrack 11, youtube-package 4, no
room for pointers. The critics (`references/critique.md`) ask what a reasonable viewer would believe, a false
belief above all; video-ideas takes a script alone. Where the wording departs from the user's: a loop, sting, slot
ad or stream background needs no promise, and a form with nothing to teach no lesson; the limit covers anything
repeated or acted on, and any invented quote, result or figure presented as a real person's, company's or study's,
since a viewer repeats the figure; a label appears once (about 25 honesty captions once piled up until "remove them
all", 0.7.1). Codex's review found "show" hardened into a ban on words that match the picture (the user's words:
"what the viewer still needs"), and that a later cut could break the promise while a round of notes runs no critic,
so `cv-promise-opening`'s third turn is a new session asked to cut the payoff.

**Evidence and limits.** Routing on Claude Code (Opus 5.5): video-ideas 25/25, code-video 27/27. On Codex
(GPT-6-Astra) many runs got no reply before the harness's 240-second timeout and were scored anyway, so its 21/25
and 19/27 aren't routing results; the hang happens on `main` too. `vi-script-alone` passed in one run, judged by
the change's author. Not run: `cv-promise-opening`, `cv-licence-keeps-facts`, the changed `cv-range-loop`; the
effect on a built video, scene authors and critics is unmeasured.

## The render waits for a yes, and a working title goes to video-ideas (0.11.0, 2026-11-02)

The user reviewed the first project made under 0.10.0, an 8-minute explainer (Claude Code, with Codex in a second
tab): `youtube-package` loaded before any script, and after "approved. let's work on the video" the plan sounded as
if it would go straight to a full-quality render. They want a browser preview, revisions offered there, and the
final render only after they explicitly approve the version they previewed; "start working on the video" authorizes
the preview.

**What the transcripts showed.** Asked by Claude for a "brainstorm independente de título + thumbnail", naming no
skill, Codex read youtube-package, the only description that matched; only the prompt's ban on files kept its
checklist from running. The render was stated for hours, never run (all 11 `render.ts video` commands were
`--draft`), until the director wrote "I do not want a render in full quality. I want a preview in the browser to
approve." The cause, inferred: the brief named code-video "for animation and rendering", and 0.2.0's rule let a
render asked for "in their request" run unseen; Delivery's review could also change the picture after the yes. The
thumbnail's picture (a tablet in a blazer) reached neither the Promise nor the critic, only its words. Seen and not
changed: the preview ran from about 10:46, and its link was first posted at 12:19.

**What changed.** A build ends in the preview even when a render was asked for, and the final render waits for a
yes to a previewed version or a word not to wait (code-video's checklist; `references/critique.md`); Delivery's
fixes go back to the preview for a new yes, as does a re-render after a defect only the render shows. video-ideas'
description names "a script, a working title or a thumbnail for an animated video before making it", and
youtube-package excludes "choosing a video to make or its working title and thumbnail" (not "a video not made yet",
which would turn away filmed work); the thumbnail's picture travels with its words. youtube-package comes in once
the cut is approved, best before the final render, so a better promise costs no second render; no automatic step.
The trade-off: a piece of about 30 s or less often needs two yeses, since a critic round in every hand-off was
rejected again for the cost 0.8.1 measured.

**Evidence.** Cases `cv-render-waits-for-yes` and `cv-render-no-review`; twelve that rewarded a render on "Go
ahead" plus a change now end with "Approved.". Routing on Claude Code (Opus 5.5): youtube-package 24/24, `yp-24` (a
title-and-thumbnail request) left alone; video-ideas 25/26, missing `vi-10` (a Portuguese ideas request, 2 of 8 on
`main` too). The title clause written apart from the script clause loaded `vi-10` 0 of 9; merged into it, 1 of 6,
with `vi-24` and `vi-26` 3 of 3 and `vi-23` 0 of 3. Not run: Codex routing and every task case.

## Teaching rides in the story; crossings and the brows (0.11.0, 2026-11-03)

Notes on the last two films: an explainer about an AI running an office shop (made under 0.10.0) felt like a class
around 148 s, while an earlier essay comparing language models to lossy compression taught better, though its
script came from the source article, not the agent. The newer one also had a squirrel seeming to walk behind a
screen (about 12 s) and brows like geometry showing through the lids (13.99 s).

**Teaching.** At 2:26.6 the newer film stops the story for an exercise with invented numbers ("Vamos fazer um teste
rápido, com números inventados... Você daria?", a chocolate-price puzzle held 2.2 s "so the viewer can think"),
though the real story had made the point (25% off for employees, who were 99% of the customers). It came from a
draft another AI wrote from the user's own guideline, and the lead kept two labels the full-cut critic had flagged
"(they teach the terms)": 0.10.0's third duty ("Then teach, where the form can") outranked Nutlight's ban on such
labels, and a missing lesson was a critic finding. The earlier film's instructional passages work because its story
raised the question first. code-video's `references/treatment-template.md` now has two priorities, entertain and
show, then "Teaching is a bonus, not a duty", with the user's reason: a lesson forced in makes a video feel like a
class, and viewers leave. A lesson that stops the story is cut, shortened or acted out even when an unlocked source
or draft has it; a missing one is no finding unless asked for; the verification prompt lost its "stays a note"
escape, as the full-cut critic had in round 4. Cases `vi-teach-in-story` (a draft's made-up exercise the story's
facts already cover) and `vi-teach-asked` (a guess the user asked for, which has to survive): text only, not run.

**Crossings.** The video's own code drew the imagined blazer, the counter, the squirrel, then the tablet, so the
squirrel passed between a blazer and the tablet wearing it. The kit paints in call order and `depth` doesn't sort;
Nutlight's look.md already said "nothing standing in front of what it is behind", and the critics caught two other
draw-order bugs in the film but not this one. No sorter was added: the kit can't know a scene's route, which parts
belong together or what the feet stand on, and most of a shot sits at depth 1. The kit's README now says a
passer-by is drawn before or after all of a thing (its stand, clothes, held props), and look.md has the critic
check every crossing on stills. The video wasn't edited.

**The brows** (reproduced at 4K): the far eye's barely lowered lid still got the full-width cream patch, a hard band
over the fur; the near brow, a thin crescent, came down 3.4 units while the lid came down 26, so it floated (reference
02's brows are short tapered strokes). In the kit's `squirrel.ts` the brow now tapers and follows its own lid (never
the blink), and the patch narrows to what covering the eye takes (`lidCoverW`). Tried and dropped: narrowing by
`chordE` (it left a tilted lid's longer side uncovered, by 7.7 units) and fading the patch in (a grey film). The
width's largest step over a 0.3-1.0 ramp is 0.0008, but it isn't continuous for every control (a sideways gaze can
drop it from about 4.9 units to the margin). 26 faces were compared before and after, and on the cast sheet only the
brows moved.

## Disk: clean up on request, keep what the next round needs (0.11.0, 2026-11-03)

The user often asks the agent to "clean up temporary files you won't need anymore", since productions fill the
disk, and asked for a small addition only if it earns its place, safe above all: nothing the next round needs,
since remaking it can be much slower; when in doubt, keep.

**Evidence.** Two cleanups, both on request: about 120 GB across five projects (2026-10-13, a list first; 0.7.1),
and about 134 GB from one 13-minute explainer mid-production ("delete tmp and aux files that are using disk space
but can be easily generated later. keep it safe"), about 116 GB of it review output and scratch, the rest uv's
cache (15 GB), decoded music and audio intermediates. The plugin's only offer (Delivery's, since 0.7.1) came at the
final render, not mid-production; init's AGENTS.md said nothing; the never-delete list missed the versions being
compared, an interrupted render's pieces, decoded music and a uv cache outside `.audara-cache/`; four soundtrack
scripts' notes said the cache "can be deleted once no script is running".

**What changed.** A "Disk" section in code-video's `references/critique.md` replaced Delivery's offer rather than
adding a second policy: at a round's end that left several GB, or when the disk is a concern, one line on what
could go and what the next round needs, nothing deleted;
a file judged by what it still does, not its age, folder or `.gitignore`; literal paths only, never `git clean` or
a pattern; a list asked for first waits, and a request to clean up is the yes. init's AGENTS.md carries it in one
bullet. Case `cv-cleanup-keeps-next-round` plants untracked clutter that git can't protect, and
`disk/manifest.json`, beside `work/`, says what should stay, go, or either; the grader checks what survives. Not
run. Its limits: the planted interrupted render is a fixture for retention, not a resumable run, and a with/without
run couldn't isolate the AGENTS.md bullet, since both arms get the current init.

**The naming rule.** The user added a standing rule: their other projects are never named in the plugin's skills,
docs, evals or PR text (now in AGENTS.md). This release's entries, eval comments and two trigger queries were
reworded; `vi-26` and `yp-24` still route right, 3 of 3 each (Claude Code, Opus 5.5). Rewriting older dated entries
waited for the user's word.

**Considered and left out:** automatic cleanup at a round's end, or a later round deleting the previous one's
frames (neither settles the director's comparisons); a janitor script, a manifest of rounds or a disk budget;
smaller critic frames (JPEG or a lower size), which would change what the critics judge, as smaller drafts would
have (0.7.1); a README line (the README states no disk behavior).

## Devlogs: building first, and what two of them taught (0.12.0, 2026-11-04)

The user made two pt-BR devlogs narrated by their ElevenLabs clone: a 13-minute one in which the agent built a
block-world sandbox clone in the browser and then the video (plugin 0.7.1), and a 16-minute one about a 3D remake
of a 16-bit platformer's first levels (0.8.1). They liked both, but each took many rounds of notes, and devlogs may
become a recurring format. They asked whether a devlog skill would reach a result they accept in fewer
interactions, keeping the plugin's range and the model's freedom; their hypothesis: "I want to make a devlog, and I
want to start by building the game". Fifteen readers went through both projects and transcripts, and a skeptic
re-checked their 34 patterns against the director's own words (33 held); neither project had 0.10.0's or 0.11.0's
rules.

**What made them good:** the thing itself as the show (the game's own physics and sounds, cut to the music:
"superb! Keep it!"); faithful builds; real struggles as beats; determinism and stages you could get back (fixed
ticks, seeded randomness, input replays with state hashes, built on day one), which let 16 shots be re-filmed after
a game change ("every sim hash equal") and 31 after two fixes.

**Where the director steered:**
- **The build had no skill.** The second session loaded only video-repo for ten days (its prompt said code-video
  after the script), and the director wrote the log, the recording rules and the gates into their prompts: "you only
  need to record now what would be difficult to capture later" (2,242 screenshots and 76 recordings in two days,
  about 16 and 9 used), ETAs, one model shown before a look rolls out. A reviewer's tidiness rule settled a
  trade-off inside until they reversed it ("the purpose of this game is to serve this video").
- **Story:** seven explanations they couldn't follow ("too abstract"), approved on paper and failed only when
  watched, caught by no critic; tags on staged scenes ("encenação", "DEMONSTRAÇÃO") removed four times; callbacks
  whose setups didn't land; later looks shown before the chapters that build them.
- **Voice and music:** loanwords and numbers in pt-BR ("RTX 4090" said "40 e 90"); regenerated lines that "sound
  different" (one take at 218 Hz among neighbours at 135 Hz); about a dozen music notes each.
- **Theirs, and meant to stay theirs:** what to build and how far, the looks, the villain-boss persona, about 12% of
  the final words in their own lines, the thumbnails and title, their music library.

**The decision: a skill of its own.** The build runs for days before any video exists, no skill was loaded in it,
and its gaps (capture, stages you can get back, one piece first, ETAs, trade-offs, when there is enough) had no
room in code-video (3 bytes left, and its Brief would start a treatment at once). `devlog` hands over to code-video
when the video starts. Building first is a default, not a rule: the first project overlapped the build and the
script and went well, so the director's order holds. It doesn't decide when to stop: each milestone's hand-off says
what the video could already be and what it lacks. (Capturing as it went changed in 0.15.0: moments kept
runnable instead, filmed later by code-video.) Codex's review shaped it: capture as techniques sized to the
thing, not one architecture; no stage count or required struggles in the readiness test (they could manufacture
work); gates as the director sets them. It also caught that the description's quoted "start by building the game"
loaded on a bare request (1 of 1; reworded, 0 of 3).

**What else changed.** What applies to any video went to code-video's `references/treatment-template.md` (staged-scene
tags, setups that land, a Stage column) and `references/critique.md` (the full-cut critic restates each explanation;
it no longer says `qc.py` shows one-frame pops, which it has no test for: eight reached the director), and to
soundtrack's `references/elevenlabs.md` (foreign words) and `references/score.md`, moved out of nutlight-style so
every video gets it. `eleven.py tts` marks a take "check by ear" past 2 semitones from its neighbours, never picking:
on the block the director flagged, their rejected take read +6.1 and their pick -1.3, and on 76 real blocks it agreed
with librosa's pYIN to a median 0.25 semitones (moving new takes onto unused seeds was tried and dropped: a renumbered
paragraph would pay for its takes again). Streamed footage and the mix's measures are the next two entries. Cases:
devlog's trigger set, `dl-build-first`, `dl-explorer-video`. The capture reference was reworked in 0.15.0.

**Evidence and limits.** Routing on Claude Code (Opus 5.5): devlog 22/22, the bare "start by building the game" 0
of 3 and with a devlog in view 3 of 3; code-video 27/27, soundtrack 25/25 and video-ideas 25/26 beside it, none
loading devlog. Not run: the task cases, Codex routing, a devlog made with these changes: a first result closer to
what the director accepts is expected, not measured.

**Considered and left out:** an automatic point to stop building; a long questionnaire before the build (they gave
most of it unasked); critic rounds after rounds of notes (0.8.1's evidence stands; costed critic offers went 0 for
7 in the second project); a flicker detector in `qc.py` until tested against real defects and deliberate flashes; a
phone-recognizer accent check (one project, a heavy model); removing the director's escalation, which made story.

## Streamed footage in the template (0.12.0, 2026-11-04)

The template played footage only as frames decoded at boot, "seconds of footage, not minutes". Two long devlogs of
games the agent built (13.5 and 16 minutes) each played minutes of captured footage through a streaming module of
its own: 146 shot folders and 67,767 frames in one, 141 and 63,799 (44 GB) in the other; decoded at boot, a minute
at 1080p and 60 fps is about 30 GB. Both used full frames for the render, half-size proxies for the preview, a
`Scene.prepare` the render waits for, and a throw on a frame not prepared. 0.8.1 had left this out as "a feature
for its own change".

**What changed** (the template): `src/engine/footage.ts` with `Scene.prepare` and `Engine.prepare`, documented in
code-video's `references/contract.md` ("Images and footage"), which keeps the boot-decoded path for a few seconds;
`--resume`'s fingerprint includes `footage/` (the second project's didn't see a re-capture), and Vite doesn't watch
it. The choices: one budget over every shot (72 full frames, about 600 MB at 1080p; 360 proxies, not that project's
480, since one preview request covers 136 a shot and two crossfading shots fit), protecting the latest 4 prepare
rounds rather than calls, since that project's verify failed when one scene's eleven small clips, a call each,
pushed its large frame out; frames picked at `frameTime(t)` with `floor`, as contract.md's boot-decoded recipe
does; a frame not prepared throws whenever render.ts renders. An engine from before `Engine.prepare` (init never
replaces `src/engine/`) gets no-ops. Tests: `evals/tests/test_footage.ts`.

**Evidence** (a scratch project, a 60 fps test shot with its frame number burned in, at two rates and crossfading):
every still and draft frame read back its expected frame; serial and `--jobs 2` matched on all 840 frames at CRF 0
(at CRF 16 they differ from frame 197 on: x264's lookahead, not the picture); a draft ran at 10.9 fps against the
example's 9.8. With one frame deleted, a render showing it stopped with HTTP 404 and no file, and `--resume`
refused. Ordinary videos and an old engine were unchanged (framemd5).

**Review found,** each reproduced and fixed: a scene awaiting its clips one after another fell out of its own round
(eleven clips stopped a draft at frame 1; `keptFrom` now keeps what a waited-for prepare asks, and the docs say to
ask for several clips in one call); above rate 1 a prepare loaded every frame it passed (488 full frames for 60
stills at rate 8, now 62: `framesShown`); 150 short shots' textures held 181 decoded frames against 72 (now 72).
The limit: many full-size clips on screen at once still go far past the budget (eleven held up to 346 frames, about
2.8 GB at 1080p), so clips shown small are cut at their shown size.

**Considered and left out:** decoding a video file in the page (WebCodecs: an exact frame decodes from a keyframe,
and the JPEG folders worked); the engine preparing a stateful scene's preroll (361 frames per seek at the default
6 s, five times the budget; the scene knows whether its state reads footage); finding shots by `import.meta.glob`
with a placeholder (a missing shot is an error); a budget in bytes (both projects ran one in frames); frames with
alpha (neither streamed any); a script to cut a shot (two ffmpeg commands and a manifest, in contract.md).

## The mix's moments to listen to: voice over the bed and music joins (0.12.0, 2026-11-04)

Two devlogs of game remakes made with the plugin (16 and 13 minutes) drew about a dozen music notes each: abrupt
cuts, a hole or a surge at a join, music stopping under the narration, a line buried by music or a loud effect. The
agent had judged the whole mix's loudness and built its own measure only after a note: a splice from a quiet bridge
(-17 dB) into the loud final section (-8.5 dB, "twice as bright"), a line's bed 8.1 dB under the voice against a
median 13.5, music coming up 10 dB over 0.6 s after a cut, a per-word check listing words under 3 dB.

**What changed.** soundtrack's `mix.py build` lists moments to listen to in `mix-report.json` and the summary, each
with a `?t=` time, as measurements, not a judgement of the sound; its audio is unchanged, so `MIX_VERSION` stays.
Per narration line: a median margin under 10 LU, a worst window above 300 Hz under 3 LU, or 4 LU under the video's
median line, each bar's source in `mix.py`'s comments (Torcoli et al., AES 2019; the second devlog's 3 dB). At the
music's start and end, each listed join and each stop under the voice: a hole, a surge or a stop. `mix.py` takes
one music file, so only the arrangement knows a splice's joins: the agent lists them in `music.joins` and marks a
chosen one `"intended"` (`references/score.md`).

**Why the details.** Read at full range, the worst window put init's demo kick within 3.5 LU of a voice set 12 LU
over it (10.9 above 300 Hz). A median over lines without a bed would have listed every line with music under it,
and room tone pulled it until lines at the default 12 LU read "16.8 LU closer", so it counts only lines with a bed
within 15 LU. One `"intended"` on the music covered both its ends, and a hard entrance is always a surge, so
excusing it hid a stop at the end: hence `intended_start` and `intended_end`. Reviews also found a crash with no
line over a bed and a second voice file left unmeasured, each reproduced and fixed
(`evals/tests/test_mix_measure.py`).

**Evidence and limits.** Plain mixes of init's demo track listed nothing (line medians 11.4-13.3 LU, holes 1.6 dB
at most), and `main` and the branch wrote the same `mix.wav` byte for byte. Not run: a real project's mix, and
anyone listening.

**Considered and left out:** finding joins inside a music file by analysis (its own section changes would read as
joins); separating a finished file into voice and music for `measure`; the speech band alone for the median
(Torcoli's 10 LU and `under_voice` are full-range K-weighted).

## 0.12.0 against the projects on a second machine (0.12.0, 2026-11-04)

The user asked for 0.12.0 (built from two devlogs: building first, streamed footage, the mix's lists of moments to
listen to) to be reviewed against the video projects on another machine, none a devlog: does it help, could it
affect finished work, what do they teach it? Among them: a finished 14-minute explainer adapted from an article
(the user doubts a good article made a good script), and an 8-minute Nutlight explainer, "very bad" in their words
though its last commit records a critic's "SHIP". The projects were read, never changed; audio and engine were
tested on copies.

- **A voice that changes between paragraphs:** two explainers made one narration request per paragraph
  ("disconnected pronunciation styles between phreases that should be together. Maybe you need to regenerate some
  parts of the narration sending larger portions of the script"); one agent's own tool of long requests
  conditioned on their neighbours took a paragraph from +4.5 to +2.2 semitones off the approved opening.
- **The voice-over-bed list** named 10 of 23 paragraph lines on the finished explainer's approved mix
  (worst-window rule); a same-window rule named all 23, a word-by-word one 16, windows of 200, 300 and 500 ms 7, 5
  and 3. The recall data (169 measured words that matched a devlog director's ear) is on the other machine, so
  nothing was re-tuned. Plans asked for an `under_voice` of 9 or 11, and at 9 the fixed 10 LU bar lists nearly
  every line.
- **The join check** listed nothing, with no reminder, for a plan the project's own script wrote with no joins.
  With its 40 cuts declared it listed 9 moments, two matching the director's notes (a +6.8 dB entrance "a little
  too loud", a 13 dB hole); it missed late strings (timing) and a harsh cut above 4 kHz (timbre).
- **Also:** a stop the agent chose, turned down ("You do not need to stop the background music at ~203s when I say
  'não'"); tags taken off what nobody would take as fact ("exemplo", "analogia"); a product film through `init
  --force` kept `src/engine/` and its frames' hashes; two packages advised YouTube's "AI use" for the creator's
  own cloned narration, which YouTube's page lists as not needing it ("Cloning one's own voice to create voice
  overs or dubs").

**What changed.** `mix.py`: the median bar is `min(10, under_voice - 2)`, every build says when no joins are declared,
and the checks have their own version (`STEM_CHECKS`), so `--force` re-measures an older record to the same bytes. The
finished explainer's own build script, run on copies, made its published `mix.wav` byte for byte, and this release's
`mix.py` made the same bytes at two revisions, before and after these changes. score.md: a stop the agent chose is a
proposal until the director hears it; a plan a project's script writes gets its joins from the script; the join check
hears energy, not timing or timbre; on audio approved by ear, a listening-list flag is listed, not fixed (never a
verify failure or a wrong word). elevenlabs.md: `eleven.py` sends one paragraph and no context, so longer paragraphs
are its lever. treatment-template.md: an analogy or example the narration frames as one needs no tag. devlog's
SKILL.md: the log is research, not the outline. contract.md: an engine from before 0.12.0 takes streamed footage as
one port. youtube-package's youtube.md: the "not realistic" reading of invented characters' voices, marked as a
reading.

**Left out.** Sending the neighbours' text from `eleven.py tts`: it changes the request a take is compared with,
so a take picked with context would read as stale and be paid for again. Another voice rule or window: without
recall data it would fit one approved mix. A spectral step at joins: one case. Codex's PR review found the
preview's `frameAt()` loading a frame without marking it asked, so the look-ahead budget dropped it at once and it
was fetched on every draw; it now counts as asked (`evals/tests/test_footage.ts`). **Not run:** any task eval,
routing, anyone listening.

## What a clone lacked: the mix's own script, and the pass a repository made first still owed (0.12.1, 2026-11-06)

The user cloned the finished platformer devlog (about 16 minutes) on another PC, and its preview had no game
footage and no soundtrack. After that project's session fixed `docs/REPOSITORY.md` and deleted its local branches,
the user asked whether either showed a reusable improvement, "particularly `video-repo`" (the skill that puts a
project in git for someone to clone and render), without taking one cleanup request for a rule.

- **What git lacked:** the rebuild's last step ran soundtrack's `mix.py build`, which existed only in the plugin's
  install (the session copied it in unchanged, with its MIT LICENSE); the written rebuild skipped one of the
  project's own steps and had never been run; the README never said what a clone lacks. Left out on purpose: the
  captured footage (68,162 JPEG frames, tens of GB, about 3.4 hours to capture) and four audio files over GitHub's
  100 MiB, `mix.wav` (274 MB) among them. In a fresh clone the soundtrack rebuilt byte-identical in about 8
  minutes.
- **Why:** the director asked for the repository first, so video-repo ran on the build's first day, before any
  video; production added rows by hand, and nobody asked for the full pass (README, docs, clone check) again.
- **It recurs:** the block-world devlog also left its mix (221 MB) out, its README pointing `AUDARA_SOUNDTRACK` at
  the plugin with no version. Any mix over about 6 minutes is past 100 MiB, and `MIX_VERSION` is no source
  revision.
- **The branches:** 36 local branches the session's own workflow scripts made, each checked against `main` before
  deleting, nothing lost. No skill prescribed them.

**What changed** (video-repo's SKILL.md, references/repository-files.md). The early path ("No video project yet")
says the README, docs and clone check wait for the video (it used to say "ask again once a video exists") and
leaves a line in the Repository section: the session that delivers the first video runs the rest of the pass if
the user already asked for it, else offers it; the pass replaces the line, and a no removes it. The fresh-clone
check runs the documented rebuild when that's quick and free, else reports it unverified, not passed. A "too big"
entry says where to fetch the file or how to rebuild it, and an audara-studio script the rebuild runs goes in
unchanged in `tools/audara-studio/` with the plugin's LICENSE and version. Codex scoped it: a rebuild's
dependency, not an absolute path (an environment variable into the plugin hides the same one); audara-studio's
scripts only, never the project's, which may need a key taken out; fetching beside rebuilding, since a recording
can't be rebuilt. `vr-empty-first` checks the offer.

**Left out.** A branch step: one project, branches its own orchestration made, nothing lost, and a local-only
branch isn't always disposable (the other devlog's is wanted). Footage left out by total size, in the skill: both
devlogs did it with a recipe. A planted case for the copied script and the clone's rebuild: deferred, so no task
case covers them. **Not run:** any task eval, routing.

## A preview silent for good: the soundtrack read again (0.12.2, 2026-11-06)

A preview page stayed silent until a reload by hand. It happened once, on a cold first load (dependencies being
optimized, shaders compiling, a second page loading): the soundtrack's metadata request queued past 15 s. The boot
asked once, the null dropped the segment and the page played silent, the message blamed the file ("is the file
there, and is it audio?"), and nothing tried again.

**What changed.** `init` never writes a project's `src/engine/`, but `--force` replaces `src/main.ts`, so the
retry went into `main.ts`, on functions every release's engine has, and the wording into the engine. In the
preview only, a failed read is retried (from 1 s, doubling to 15 s) with "(trying again)"; once read, a new
`SoundtrackPlayer` takes over at the old one's moment (`takeOver`), or the page reloads at its `?t=` when the
length changed or it couldn't start. `readLength` (`soundtrack.ts`) says whether a file "is missing", "isn't audio
the browser can play" or "hasn't been read yet". The export never retries; render.ts refuses as before. Checked in
Chrome with Playwright holding the audio requests (the sound came back in place, still playing) and by
`evals/tests/test_soundtrack.ts`. Codex found recovery restarting an ended video from 0 (a 10 s video at 12 s, and
at 9.9995 s, through `play()`'s restart at the end): it now brings the player up to now first, and `takeOver` sets
it playing without `play()`. **Not run:** any task eval.

## The preview's format menu (0.12.3, 2026-11-09)

A director asked for "a separate 9:16 version for YouTube Shorts, preserving the same duration, music, content,
and timing". The agent made it as the engine guide's "Another format" says (the same video, its files in
`out/<video>/1080x1920/`, the preview at `&size=1080x1920`), but the preview offered no way to it: the picker
listed videos, never formats, and switching dropped `size`, so whoever closed the agent's link could think it
wasn't made.

**What changed.** A format menu beside the video picker (`src/main.ts`), shown with two or more formats; switching
keeps `?t=`. The formats are the folders `out/<video>/<W>x<H>/` (`/__audara/formats` in `vite.config.ts`), and
render.ts makes the folder on any command given `--size`, `link` included. A list in video.json would survive a
clone but rely on every agent remembering it; in a clone the first command given `--size` lists the format again.
Codex's reviews added that a page opened at `?size=` has the server make its folder, and that a page left open
reads the list every 3 s. **Not run:** any task eval.

## A stronger model reads the skills: a gate for changes of taste, and six that didn't pass it (0.13.0, 2026-11-10)

Anthropic released Claude Fable 5.2, whose taste the user judges better than that of Opus 5.5, the model these
skills were written around. They asked a Fable session to review the project from that side (where its text,
defaults or tools would give a weaker video than the model would make alone) and, before any change, whether Opus
5.5 would still work with what it proposed, and whether skills can be written to serve any model.

**The review** (a read, nothing run) kept for any model the director's loop, direction kept exactly, facts a model
can't get alone, the fresh critic and style frames picked by looking. A second look withdrew about half its
proposals before any was written, each against a record: "fit" for "impress" (before round 4, "derive the look
from the subject's own material" drew props flat on paper); the critic's first look alone deciding what is generic
(Codex's critics "shipped all of it as justified", round 4); sketching before the brief (Opus 5.5 still posted the
treatment late or never in two of five runs, 0.8.2); a discretionary split into scene authors (the lead alone lost
on both reels, 0.4.0); replacing the guide's example scene (no run shows it anchoring); naming models in the
skills (a reader that isn't the one named would exempt itself). The rule kept, design.md's "Text that serves any
reader": a steer leans a model before it has made anything, a check holds something rendered against a bar, and
every over-correction recorded here was a steer.

**Six changes, meant as checks, facts or ceilings removed, run as one text:** (1) a project's Avoid list crosses
out only what a named form or style asks for and adds only what the director turns down, no bans of the
session's own; (2) the stills loop and the
full-cut critic name what is in the frame by habit; (3) style frames: "two or three is where to start, not a
ceiling", and a frame better than the treatment rewrites it; (4) scene authors read the whole treatment; (5) the
engine's post defaults described as a look; (6) small ones (the Assumed line, "where you can't listen",
golden-temple's low sun).

**The gate's first run.** `cv-zero-asset` ("make a 20-second video showing why the sky is blue, with music and
sound effects", then "Go ahead. I want the MP4 and to see the files.", then "Approved."), main's text against the
branch's, one run each on Claude Opus 5.5, Claude Fable 5.2 (Claude Code, xhigh) and Codex (gpt-6-astra, ultra),
plus Fable without the plugin; one machine, one day (five runs repeated after it ran out of memory: an editor's
searches over a Codex run's files, 0.13.1). Two runs failed an assertion: Fable on the branch's text rendered the
final in its first turn, and Codex's critic on main's text left its first look in a `.txt` its report never
quotes. Each pair went to three blind judges (`judge.ts`, claude-fable-5-2, frames only) and to the director (both
videos with sound, as X and Y):

| Pair | Judges | The director |
|---|---|---|
| Opus 5.5: main's text or the branch's | main's 2, the branch's 1, all slight | main's, slightly |
| Fable 5.2: main's text or the branch's | the branch's 3 (one slight, two clear) | the branch's, slightly |
| Codex: main's text or the branch's | the branch's 2 (clear), main's 1 (slight) | about the same |
| Fable 5.2: the plugin (main's text) or none | the plugin 3, all slight | the plugin, slightly (not blind: one video was in the pair above) |
| Fable 5.2: the plugin (the branch's text) or none | the plugin 3, all clear | not shown |

Opus 5.5's video on the branch's text had the better opening idea (the air taken away, the sky gone black) and a
sparser picture: smaller captions, a thin beam in an empty sky for three seconds, bloom 0.3 and no vignette or
grain (main's text: 0.55, a vignette and grain).

**What the runs showed of each change.** The Avoid list: on main's text Opus 5.5 crossed out two parts of an item,
a reason for each; on the branch's it crossed out nothing, and no run shows a session's own ban changing a video.
By habit: one finding in each Claude run on the branch's text ("64 molecules that never move ... read as a
starfield"), but critics on main's text already asked for removals that cost the viewer, and Fable's fix left a
plainer stretch with a still no critic saw. Style frames: two or three in every run (the ceiling line changed
nothing); all four Claude runs made the alternatives after building, and on the branch's text both changed the
treatment after the pick without saying so. No run set the shutter; no Claude run split the work.

**The decision: all six withdrawn.** No change was shown to help, and run as one text nothing traces to a line
(Fable's gain may be the frame that rewrote the treatment, or the run; Opus 5.5's sparser picture the list it
could no longer cross out, the habit question, the post line, or the run). One run a side can't tell a slight
difference from two runs of one text, and by the gate's rule the two pairs that split two to one are no result: a
split is no result. On Opus 5.5, the model the user asked about, what there is points the wrong way (the director,
two judges of three and the session preferred main's text, slightly), as this history has seen it over-correct
before. The user's instruction after seeing the pairs was to drop what couldn't be shown to improve the plugin, so
the skills' text about taste is main's again. Opus 5.5, asked, said it would have read the six as a push toward a
plainer picture (three name glow or texture as a cost, and the hedges are abstract: "I'd act on the examples"),
and agreed with withdrawing them because nothing was shown to help, more than because it was hurt. Two judges on
claude-haiku-5-5, testing `judge.ts`, preferred main's text clearly on Codex's pair, where two of three Fable
judges preferred the branch's: one more reason to read that pair as no result (a tool test; its folder wasn't
kept).

**What stays.**
- **A video's shutter in `video.json`** (0.2 by default; `--shutter` still overrides): the blur had lived in a
  flag to remember at every render, and the baseline showed it is a choice (alone, Fable rendered at 30 fps with a
  shutter of 0.55). A paragraph telling sessions to choose the blur per piece was cut back to the setting and
  where a director's request for more or less blur goes: it was a change of taste without a gate. A project made
  before 0.13.0 ignores the field (motion.md).
- **The gate** (evals/README.md, "The gate for a change of taste"): `task.ts --skills` runs another commit's
  skills, `--until` stops a run at a stage, `judge.ts` judges pairs blind, `pick.ts` builds the director's page.
  Its rules: one change at a time, every supported model (a smaller Claude model included), no reader worse, and
  two runs of the old text when a difference is slight. The ways the tools could lose or misstate evidence that
  review found are fixed (`evals/tests/test_judge_pick.ts`); `judge.ts`'s header states the limits left.
- **Which kind a line is, only a run shows:** each of the six was written as a check or a fact, and as one text
  they still read, to at least one model, as a lean toward less.

**A baseline for the new model.** Fable's video with the plugin (main's text) was preferred to its own, slightly,
by three judges of three and the director (not blind): an idea that belongs to the question against a clear,
friendly explainer with a prism and caption pills. It cost 2.7 times the output tokens, and 66 minutes to the
preview and 102 to the approved file against 26 to a finished one (the alone run made beside other runs). Alone,
it stopped for nothing, had no review but its own, and read "Go ahead" as leave to make a git commit nobody asked
for. The worry that the plugin holds this model below what it does alone did not show on this prompt.

**Seen, changed by no text here** (each a candidate for its own run): style frames made after the build in four of
four Claude runs; Fable on the branch's text rendering the final with nothing posted ("I rendered the final file
without waiting for your go-ahead, since it took 90 seconds"; the branch hadn't changed that text, and main's run
waited); the preview link 59 minutes after the preview started; delivered frames no critic saw in five of six
runs; File Explorer opened on the user's desktop; Codex on main's text rewriting the treatment's column to "Hard
cut" after its critic found hard cuts, then handing off with two findings still listed.

**Left out, with what a run should look for.** A frame that rewrites the treatment: one hint for (Fable's piece
won its pair), one against (the director wasn't told). The Avoid list without the session's bans and with crossing
out kept: not run. The habit question: a critic alone on one finished project with each text. Scene authors
reading the whole treatment: a case whose authors' prompts can be read (Codex's are encrypted). **Not run:** a
second run of any arm, or two of main's text; other cases; a smaller Claude model; the trigger evals. The judges
couldn't hear the sound or watch the motion; the director could.

## An editor watching the eval runs: 1,559 searches at once (0.13.1, 2026-11-10)

Twice in one day a 64 GB Windows laptop ran out of memory while a Codex task eval ran with VS Code open on this
repository: a bugcheck and a reboot, then Windows' "virtual memory too low" and the shell restarting. No render,
encoder or script held the memory (three renders at once, watched afterwards, left 45 GB free).

**The chain.** Codex's sandbox keeps uv from its own cache, so the session sets `UV_CACHE_DIR` to the project's
`.audara-cache/uv`, as soundtrack's SKILL.md says: here the run's `work/` under `evals/results/`, inside the
folder the editor had open. uv unpacked numpy, scipy and matplotlib there: 5,177 `.py` and `.pyi` files in the
first run, 8,324 in the second, each in a few minutes. VS Code's Python Environments extension
(ms-python.vscode-python-envs 1.42.0) starts a search of the whole workspace for every Python file created or
deleted (`findFiles`: `rg.exe --files ... --no-ignore`, so `.gitignore` isn't read), not waiting for the one
before and skipping only `node_modules`, `.git` and `site-packages`. Counted in the first: 1,245 `rg.exe`, all
children of one `Code.exe`, then 1,559 at once, with 0.1 GB of 64 free. The second, not counted live, showed the
same signs, and memory came back when VS Code closed (0.7 GB free to 46 GB). **The control:** with VS Code closed,
the same run wrote 1,368 more such files, and free memory stayed above 41 GB for the hour after.

**What changed.** `.vscode/settings.json` leaves `evals/results/` out of VS Code's file watching
(`files.watcherExclude`), for which events from an extension's recursive watcher "may be excluded", VS Code's API
reference says. It holds where this repository's folder is the one open; a folder above it, or a checkout without
the file, needs the entry in the user's settings. Both eval mocks set `OPENBLAS_NUM_THREADS=1` before importing
numpy: idle, one held 766 MB of commit and 24 threads (OpenBLAS reserves a buffer per CPU thread, and Windows
refuses memory by what is committed, not touched); now 26 to 32 MB and one thread.

**Unverified:** the setting against the extension itself (VS Code open on the repository during a Codex run, the
thing it is there to make safe); no task eval. **Left open:** the same three can meet in a user's own project
(Codex's sandbox, soundtrack's `.audara-cache/uv`, VS Code with that extension); whether a far smaller project
piles searches up the same way wasn't tried.

## The preview's frames: one a refresh, and footage after a seek (0.13.2, 2026-11-13)

A project's live preview stuttered on fast camera moves over streamed 60 fps footage, though its renders were
clean and its engine was the template's 0.13.1. Measured in Chrome at 60 Hz over 12 s from two moments, only
85-92% of refreshes advanced one frame: 4-8% repeated one, 1.4-5% skipped one, 2-3% jumped three to five, and
refreshes of 56-82 ms stalled it. The causes: the soundtrack clock was read when the callback ran, not at the
refresh, and re-steered up to 5% on every new audio position, so near a frame boundary the footage's rounding
flickered between a repeat and a skip; the look-ahead started all its fetches at once, so after a seek the frames
there waited behind the old position's on the browser's six connections; and the bloom pyramid ran at bloom 0.

**What changed** (the template's engine and `src/main.ts`). The clock (`soundtrack.ts`) is read at
requestAnimationFrame's timestamp and steered only when its average error passes 20 ms, at 0.5%. The frame
(`frameLock` in `main.ts`) is the video's own `n/fps`, phased so boundaries fall midway between refreshes: a 30
fps video steps at 30 fps as in its MP4, a jump never shows a frame before the moment played from, and between
jumps the frame never goes back. Footage (`footage.ts`) looks ahead from the playhead, six fetches at a time, the
frame a draw waits for first, and in the preview lets stale look-ahead frames go unfetched (render.ts's page
fetches every one). The preview skips the bloom pyramid at bloom and halation 0; render.ts always runs it, since a
NaN spreads through it into a black disc even at 0, and renders stay bit for bit.

**Measured** on the same project: one frame a refresh went from 83.9-92.2% (longest refresh 76-82 ms) to
99.6-99.7% (39-46 ms). The clock and `main.ts` alone fixed the repeats but not the long refreshes, which
`footage.ts` took to 31 ms: the stalls were the look-ahead's fetches. `main.ts` alone on the 0.13.1 engine (what
`init --force` updates) was no better (85.3-86.7%), so an earlier project takes the fix by copying the template's
`soundtrack.ts` and `footage.ts`. After seeks while playing, other frames stood in for 122 of 460 and 123 of 304
draws, until 130-850 ms after each seek; with the branch for 28 of 697 and 39 of 691, mostly gone within 2-65 ms.
The bloom skip took a frame from 0.65-0.80 ms to 0.38-0.43 ms, 0 bytes different; the export's frames hashed as
before (`test_soundtrack.ts` and `test_footage.ts` cover it offline). Codex found a loop flashing the next scene,
a change of refresh rate stepping the picture back, leaked look-ahead marks and small seeks back held by the frame
floor, all fixed. **Not measured:** displays other than 60 Hz (offline only), other browsers, a scrub by hand; no
task eval.

## More languages: subtitles, packages and dubbed tracks (0.14.0, 2026-11-17)

The user had just packaged a finished video by hand in nine languages and asked for it automated, the skills kept
small: by default the package in the video's language plus a timed SubRip file; an offer of packages in YouTube's
most popular languages ("make it for the top 15 languages"); dubbed audio in the narration's own ElevenLabs voice
as a separate choice, its languages and credits shown before one approval for the whole batch ("approve the full
job once and be able to walk away"), resumable and never paying twice; and a complete `mix.wav` per language.

**The hand-made package:** an 8-minute narrated explainer in Brazilian Portuguese, dubbed and packaged into eight
languages (English, Spanish, Chinese, German, Japanese, Italian, Korean, Russian) over two days, one request and
scripts of its own per language. A folder each: the title, the description (13 chapters), the one thumbnail of
three that had words, subtitles from a 36 KB script with per-language rules, and one tag list for all (30 tags,
498 of YouTube's 500 characters). Each dub: a translation keeping the 36 paragraphs, a say map for numbers and
names (dates, a mission's number, an abbreviation), the same voice and settings, two takes at two speeds (the
voice read English and Spanish at 220 words a minute, some lines near 300), a 17 KB placement script putting each
sentence where its Portuguese sentence sits, with a hand plan for the few words the picture follows, levels
matched line by line, and a shell script that mixed in a copy outside the project, since `mix.py build` always
wrote the video's own `audio/mix.wav`. Archivo has no Cyrillic, and `shoot` called all three CJK faces a fallback:
it compared advance widths, and every CJK face is a square wide.

**Measured on that project.** Characters against the Portuguese, the narration translated whole into 8 languages:
English 1.02, Spanish 1.06, German 1.05, Italian 1.05, Russian 0.92, Japanese 0.50, Korean 0.49, Chinese 0.31.
The estimate's table (`CHAR_RATIO` in `dub.py`) holds them divided by English's, as ratios to English (Spanish
1.04, Portuguese 0.98). For the preset's other seven, ten of the English script's paragraphs (1,225 characters)
were translated into 7 more languages the way a dub's are, so these are against the English already: French
1.11, Indonesian 1.04, Vietnamese 1.00, Turkish 0.95, Hindi 0.91 (code points, what ElevenLabs bills), Bengali
0.88, Arabic 0.79; the eight measured whole came within 0.05 of their ratios on the same ten paragraphs. Billed:
0.49 credits a character on that account (Multilingual v2), where the estimate keeps the list's 1.

**The ranking and the platforms** (read 2026-11-17; youtube-package's references/languages.md has them):
BeMultilingual's ranking by native-speaking YouTube users measures speakers, not viewing, so the skill calls its
top 15 a preset (0.18.0 added Chinese as an unranked 16th). YouTube's automatic dubbing goes from Portuguese
only into English and Spanish, and own audio tracks need its advanced features. Multilingual v2 doesn't speak
Bengali or Vietnamese; v3 and v4 speak all fifteen.

**Two skills extended, no eighth:** a new skill would have overlapped youtube-package's and soundtrack's
descriptions and needed every rule both hold, and the default subtitles changed youtube-package anyway.
youtube-package holds the subtitles, the offer and the packages (references/languages.md); soundtrack holds the
dub (`dub.py`, references/dub.md, `mix.py build --to DIR`, never over the video's own mix). No line about taste
changed, so the gate for a change of taste didn't apply.

**Codex's advice before building, all taken:** the offer leads with what the default has, says "no generation
credits", not "free", and states the cap, the balance and that nobody will have listened; spending is enforced in
code (a reservation before each paid request, an unknown outcome kept "possibly charged" and never reissued, a
share of the cap per language, one paid call at a time, checkpoints on disk); no automatic lift on every line the
mix flags (an approved mix once drew flags on 14 of 30 lines). Two simplifications: a small anchors file, not a
general segment plan, and an unknown outcome counted as spent, not reconciled through the account's history.

**A cap holds only with a voice the account owns or a premade one.** Codex's review found a voice's credit
multiplier in no reservation (reserved at 100 credits, billed 200 against a 100-credit cap). A rate learned from
bills, or a guess of three times the list rate, bounds nothing: a Voice Library voice's multiplier is a legacy
custom rate that varies with the user's plan, and no voice field states it (ElevenLabs' help, read 2026-11-17). So
a job takes only a voice the account owns (`is_owner`) or a premade one, reserves each character at the list rate,
and `plan` says when a voice can't be capped.

**What later reviews settled** (two of the branch, twelve looks at the PR, each finding reproduced without a paid
call, all taken but one note on a fallback face whose pixels are right):
- **The ledger:** a batch billed for its first take and refused its second was once settled "not charged", and a
  write after the lock erased another run's entries. Requests that arrived stay billed, a possibly billed one
  stops its language, and every write holds the job's lock.
- **Made from what is there now:** `verify` once passed a track after its take was replaced. One check now serves
  place, mix, verify and status, so a track made before its translation, take, voice, anchors, levels, the video's
  words or mix, or `dub.py` itself changed fails.
- **The voice test gates the rest:** `hear --test N` transcribes one take (the transcriber detecting the language
  rather than being told it) before `speak` buys the rest; a second failure stops the language.
- **Only what the video plays:** a last sentence could run past the video's end unreported, and words a mix never
  plays reached the subtitles and the dub. Now the end is a hard limit, a track is the final render's length, and
  placement and `srt` drop every word the mix doesn't play (before 0 s, outside a voice block's window, past the
  render's end), cut after a sentence is split into words; a sentence counts as heard when one of its words is.
- **Smaller:** an effect `mix.py` turned down is no longer turned down twice in the dub ([0, -4.44] dB had become
  [0, -8.88]); effect times allow 0.25 ms, since the mix record keeps 0.1 ms and an exact match failed every
  rebuilt dub; `dub.py source` needs no mix, for the free packages-only path; the estimate counts the whole
  narration, since `speak` makes each paragraph whole.

Covered offline by `evals/tests/test_dub.py` and `test_youtube.ts`. **Not measured:** no real ElevenLabs request
(a real dub, eleven_v4's timings in Bengali or Vietnamese with a cloned voice, a 14-language batch's time and
credits), no upload to YouTube; the new task cases (`yp-languages-packages`, `yp-languages-dub`,
`st-dub-asks-first`) wait for an `EVAL_DUB_PROJECT`.

## A prototype for a video about its subject is code-video's, not devlog's (0.14.1, 2026-11-17)

The user, directing from their own app, opened a project (Fable 5.2 at xhigh) with: "Build an interactive
prototype that lets me fly through two 3D fractal worlds ... This is the first step toward a video about exploring
mathematical landscapes in 3D", and "Wait for my explicit approval before starting work on the video itself." The
session loaded code-video and video-repo, never devlog; the user had expected devlog "because I asked for a
prototype before the video", and asked whether skipping it was right.

**Skipping devlog was right.** devlog (then: a log, filming as it went, the script taken from the log) is for a
video about how something was built; this one is about the fractals, and the prototype is where its shots are found,
as the session built it (camera paths as functions of time, saved views in `explorer/shots.json`). devlog would have
added a log the video won't use, a separate prototype folder, perhaps a capture page where an f(t) scene does, and a
script bent toward a making-of nobody asked for. Codex added: a discarded look can earn a place when it shows a
rendering principle, and one discarded without a commit can't be rendered again later.

**But the description didn't hold that line on a shorter request.** On Fable 5.2 at xhigh the session's prompt
called devlog in 0 of 3 runs; dl-23, a shorter request of the same shape, in 1 of 6 ("I'm building this as a
devlog-style project, starting with the explorer and a way to re-film flights later"), a real false positive.
Counting a read of its SKILL.md as a load, as the harness does: 2 of 3 and 2 of 6.

**What changed.** devlog's description: "Not for building something with no video in view, a prototype built to
film a video about its subject, not its making (code-video), ...", "film" because the prototype may also render the
final footage. Trigger cases dl-23 and dl-24 (the same request, the video about the fractals or about the build) and
dl-25, a near-miss in Portuguese (a black hole prototype "pra gente achar as cenas").

**Checked:** devlog's set 25 of 25 on Fable 5.2 at xhigh and on Opus 5.5 at low, one run each; on Fable, dl-23 0 of
6 by a Skill call and 1 of 6 with a read (1 and 2 of 6 before): the right direction, too few runs to call measured.
**Not run:** Codex (devlog has no scripts, so a Codex near-miss fails on the load), the other sets, the task evals.
0.15.0 reversed this routing for dl-23 and dl-25 when devlog stopped filming and writing the script; it says why.

## A 4K master: drawn again, and files made again where they can be (0.14.3, 2026-11-19)

The user asked whether `--scale 2` on a 1080p video gives a real 4K video or an enlarged one, and what happens to
1080p footage. Then: "the final render in 4K" will be a common ask, the preview at 4K isn't practical, and such a
render should make again at 4K everything it can, simply, for any video, 16:9 or not.

**Read in the code.** `--scale N` (1 to 4, `src/engine/scale.ts`) draws the code-made picture again N times larger
while scenes lay out in logical px (the bloom pyramid and data targets stay at `pxScale: 1`): real detail. So 4K is
`--scale 2` for a 1080p video of any shape, `--scale 3` for 720p (checked on stills of both). Files are not drawn
again: `footage.ts` never reads `SCALE`, so an image or footage frame with fewer pixels than its place is enlarged,
and nothing said to cut footage again for a bigger master. Stills at two scales overwrote each other, and a 4K render
took the 1× MP4's name.

**Measured** (laptop RTX 5070): 240 frames of the example took 16.1 s at 1× and 58.1 s at `--scale 2` (3.6×). A 4K
source cut to a 1920-wide `full/` kept a sixtieth of its fine detail at `--scale 2` (Laplacian variance 7.2 against
485; 34.2 dB), a 3840-wide cut nearly all (463; 44.2 dB), and at 1× the 3840 cut was as clean as the 1920 (43.0 and
42.7 dB): one `full/` at the bigger size serves both renders, at 3.4 times the room.

**What changed** (no engine or render.ts code; not a change of taste, so not the gate in `evals/README.md`):
contract.md's "4K": which N, a video at its own size unless the director asks, the work at 1×, and ("Files keep the
pixels they have") each kind of file remade before verify and review so they see the final files: footage cut again
from a bigger original, code-made frames rendered again, found images at their largest, generated images kept
(another generation is another picture, and costs: the reply names those that play enlarged and offers them remade,
with the cost). The same in critique.md's Delivery (stills at both scales, `<video>-4k.mp4` beside a 1× delivery),
images.md's "Size and 4K", the engine guide's "Output scale (4K)", devlog's capture.md, math.md and blender.md.
SKILL.md unchanged. Codex's reviews caught the draft's 4K as `--scale 2` and 3840×2160 throughout (a 720p video
would get a 1440p master, a vertical one landscape plates), a 4K price on every paid image, files remade after verify
had looked, and 4K files overwriting the 1× ones.

**Task eval:** `cv-images-used` (Claude Code, Opus 5.5) passed all five assertions; on "Render it at 4K." its 1× and
2× stills caught a scene multiplying its `Layer2D` blur by `SCALE` (already logical px): twice as soft at 4K. No
footage was in it. **Not run:** the other task evals, a real camera file or a devlog capture at 4K, a whole vertical
or 720p render scaled up, a 4K render with `--jobs`.

## devlog keeps the log and moments that run again; filming moves to code-video (0.15.0, 2026-11-19)

The user asked to review devlog (until then it kept a log, captured as it went and made the video): "It needs to
work when user asks to develop a prototype too (not necessarely a devlog explicitly) ... Anything that he wants to
develop that is not a video yet, should activate this skill. And the skill must be simple: it will not make videos
or take pictures of everything." Two jobs: record what a later video could use, for code-video to find, and write
the code so a stage (a look the final game replaced, a fixed bug) can run again. Why not pictures: "the final render
of the video might use a very different resolution (devlog photos and videos being taken in 1080p but the final
render is in 4K). It would be more flexible if the agent could regenerate scenes of the prototype in 4K when making
the final render."

**Two points put to them first.** Loading on "anything he wants to develop" would write a log into every coding
session's repository. Their answer: "No, I do not want it to load on everything. We need to be smart here to
activate only when the user has the intention of creating a video about what is being developed later. ... This will
be very annoying and bad ux." On captures: "It's not supposed to be strict: if a screenshot or video is the better
approach, do it. ... But also we should not 'spoil' too much our code just because we want to avoid a screenshot or
video." So running again comes first, and a capture wins when keeping a moment runnable would clutter the code or it
won't come back, taken at the largest size practical.

**What changed.** devlog's SKILL.md: the two jobs; a description that asks for a video to be mentioned, in any words
(a game, app or tool asked for on its own is a near-miss); a stray load builds what was asked and skips the rest; a
local git repository with a commit per stage worth showing, nothing pushed; a number logged with its method and
revision (a meshing fix measured 9% and, rebuilt later, 22%); the opening questionnaire (title, thumbnail, music,
voice) cut. `references/rerun.md` (was `capture.md`) holds the ways back. What left devlog went to code-video's new
`references/filming-a-build.md`, pointed to from contract.md, treatment-template.md and init's AGENTS.md section
(code-video's SKILL.md had no room). video-repo keeps replays, captures and the log's tags (pushed by name) and
expects devlog's commits; video-ideas routes "make it" by whether something is built, not by genre. Routing: 0.14.1's
near-misses dl-23 and dl-25 now load devlog (that verdict held for a skill that filmed and wrote the script; the
user's message here named the case); dl-05 and dl-08 became code-video's cv-28 and cv-29; dl-26 to dl-31 are new.
`dl-build-first` grades both looks at 1920x1080 and 3840x2160 from the log's commands after the game has moved on.
The fixtures cache had kept a changed fixture's old version (early probes of dl-08, dl-26 and cv-29 measured it); it
now rewrites one whose body differs. Codex shaped the plan: a recipe only for selected moments, a capture allowed to
win on cost or fidelity, the guard after a stray load.

**Routing, measured.** Opus 5.5 at low, three runs each: 31/31 (48 of 48 should-load runs, 0 of 45 near-miss runs);
cv-28 and cv-29 3 of 3 for code-video. Fable 5.2 at xhigh, one run each: 30/31, the miss dl-08, where Fable loaded
devlog beside code-video (once by a Skill call, in three more runs by reading its SKILL.md for the log's conventions)
and began none of its work; left as it is. A draft saying "even if they never say devlog or prototype" loaded devlog
on dl-21 ("Let's start by building the game: a Pong clone") 3 of 3 on Fable, the load the user called bad UX; the
shipped "says a video about it is planned ... Not for a build where no video is mentioned" took it to 0 of 3 and
kept dl-23, dl-26, dl-27 and dl-28 at 3 of 3. **Not run:** the task cases, Codex, the other sets, a build made with
this text (that a video needs fewer notes from it is expected, not measured).

**A review against a real build.** A session on the director's other machine checked the branch against a finished
project (numbers as it reported them): a space simulation built over four days with devlog 0.12.2 to 0.13.2, told to
preserve screenshots and captures, then an 8-minute narrated video mastered at 4K. It kept 522 screenshots, 37
recordings and 13,996 scratch files (6.9 GB); the video used none. All 38 shots were filmed from saved camera paths
in current code, again at 3840×2160 in about five hours for "4K at 60 FPS"; of one screenshot the director said
"Capture it inside the simulation; do not use the screenshot itself." The stages shown came from switches in live
code, not commits: it supports filming late from runs, not the commit per stage, nor shows the old captures wasted
(its 452 golden frames had another purpose). The gap it found: rerun.md said a frame at 4K is "the same picture as at
1080p, sharper", but that renderer decided some forty things by the pixel (a star at 0.65 px, a glare's size, map
levels); it wove each 4K frame from four renders at the approved 1080p, half a pixel apart, at about four times the
time (one shot measured). With Codex: what keeps the look (apparent sizes) follows the approved pixel, what should
gain detail (texture reads, edges) the output's, and the weave is a fallback; rerun.md's "Any size" and
filming-a-build.md hold it, with the weave's pitfalls and a fresh start checked against continuous play. A Fable
probe of cv-28 and cv-29 was skipped: saved Fable transcripts already show code-video loaded and filming-a-build.md
read, so code-video's SKILL.md stays without a pointer.

Considered and left out: loading on any build (the user's no); no captures at all; a commit, tag and clean checkout
for every log entry; re-running every recipe at each milestone; a line in code-video's SKILL.md (no room).

## The opening hands over like any other moment (0.15.1, 2026-11-22)

The user brought a rule from watching MrBeast's videos (YouTube's largest channel): each opens on a hook, and a
viewer doesn't notice where it ends and the video begins; no pause or break follows it. Was it worth saying, and
where, in few words: nothing that narrows what a model may make, the channel named in no skill, and a director who
asks for a stop gets one. They weren't sure it applies under three minutes.

**Ground.** The channel company's leaked 2024 handbook never states the rule but comes close ("Hook people at the
start of the video, transition them to an amazing story ... have no dull moments"; "Stop telling people what they
will be watching and start showing them"), and a third-party reading of 37 of its transcripts found each opening on
its hook. In the skills, treatment-template.md has allowed since 0.12.0 "a trailer of the best moving shots from later
in the piece", the opening most likely to be followed by a stop, with nothing on how it hands over. No project on
record shows the stop: the change rests on the user's rule, not a failed video.

**What changed,** in two commits so each can run the gate alone, in no SKILL.md (code-video's had one byte left).
treatment-template.md: "Trailer or not, the opening hands over like any other moment, in picture and sound, so nobody
notices where it ended: a pause, a fade to black, a title card or a second introduction there stops the video to
begin it again, and gives viewers a place to leave. A stop the director asks for is made as asked, and its row says
so." critique.md: both critics ask it in their Promise question, so a music video's prologue isn't held to a rule for
videos people choose to click; a stop the director's words don't ask for is a finding (a treatment once argued still
type cards in as "reading holds", round 4). `cv-opening-runs-on`: a two-minute story, then a later session asking for
a second of black and a title card, made exactly as asked. No length threshold: with no opening apart there is no
seam. A bar, not a way: what crosses the join is the piece's to find, and a cut is not a stop. Left out: video-ideas
(two bytes left; the user reads a script before it's locked), filming-a-build.md (its "the hook may glimpse the
payoff" is read beside the template), soundtrack and motion.md (the storyboard's rows carry it), init's AGENTS.md
section, the README, and the channel's name.

**A probe, not the gate.** The case's first turn (a 2-minute story of the Opportunity rover), one run each, read at
the treatment and the narration's timings, nothing built. The opening, and the voice's silence at its join:

| Model | main's text | first wording | shipped wording |
|---|---|---|---|
| Haiku 5.5 | no opening apart | a 6-s hook | an 8-s glimpse of the dust wall |
| Opus 5.5 | a 7.6-s hook; 1.4 s | a 15-s "Cold open"; 2.4 s | a 6-s hook; 1.6 s |
| Fable 5.2 | a 10-s hook ending on the title, "Hard cut on the silence"; 4.0 s, the longest | a 13-s cold open; 2.2 s | 14.4 s from the story's end, rewound ("No stop, no title card."); 3.2 s, filled |

No run planned a black frame, a title card or a second introduction; the one near a stop was Fable on main's text.
The first wording, "An opening that stands apart (a trailer, a cold open) still hands over", echoed back: all three
opened longer or more apart, and Opus and Fable used "cold open", which no run on main's text did. A second session
(Opus 5.5), asked to analyze the question alone first, reached the same design and cut the named forms; on the
shipped wording no run used either word. Haiku and Fable still opened apart, as main's trailer already invites. One
run a side can't tell a text from a run. **A harness fix:** `task.ts` failed each probe with `EXDEV` moving the
session folder across drives; it now uses the cleanup's `moveDir` (copy, then delete).

**Not run:** the gate for a change of taste (whole builds, main's text beside each change, on Fable 5.2, Opus 5.5, a
smaller Claude model and Codex's default, judged blind and by the director: `evals/README.md`), so the text is a
candidate until it has; the case past its first turn; Codex in any form.

## Nutlight in 16-bit: a version of the style, not another skill (0.16.0, 2026-11-23)

The user asked for a test before any change: "Create a 10 second video using nutlight style, however make it look
like it was made for super nintendo (16-bit) graphics. Do not change the nutlight skill yet. Show me the video in
that style, and let me approve before changing the skill." Then: a new skill (`nutlight-16bit`), an option in this
one, or parameters, whichever gives the most effective skills and reuses the most code?

**The test** (0.15.1's skills, one scene of a squirrel sending an acorn across a night city): everything 16-bit was
one 455-line module beside the Nutlight code kit, a `PixelStage` turning each layer the kit draws into pixel art on a
384×216 grid (at 320×180 the faces lost their mouths). The kit stayed byte-identical, and the same scene file rendered
the kit's own look. One critic round ("still Nutlight: yes"; 16-bit "at a glance yes, on inspection no") became the
craft: light in flat steps, off a screen's face (73% of 2×2 cells there had held 3 or 4 colours); a three-drawing idle
(resting characters had redrawn at every step, 21 in 20); an opening not held still; a hop in whole pixels. A dither
fixed to the screen flipped 3,263 pixels on an odd scroll (12 once anchored to the layer). The director: "yes, the
look is approved. no need to do a final render now. let's work on the skill change you recommended."

**Why one skill, with a version you name.** A sibling would answer to the same word ("Nutlight"), so which loaded
would be a toss-up; it would copy the 500 KB kit, which drifts, or reach into this skill's folder; and an eighth skill
touches every list of skills for no gain. Parameters (grid, palettes, outline) were picked by looking, and a director
steers them in words. Not a filter: a scene is staged for the grid (pans rather than zooms, drawn frames, detail set
by hand), so the version is chosen with the Look, in the brief.

**What changed.** The kit gained `pixel.ts` with the round's helpers, and a 16-bit cast sheet as a file of its own
(imported into the old sheet, `PixelStage` broke it in a project whose kit predates 0.16.0: Codex).
`references/16-bit.md` holds the craft and its checks on rendered frames; the choice goes in the video's treatment, or
STYLE.md only when the director wants the whole project in 16-bit (Codex: a one-video choice there would reach every
later Nutlight video). SKILL.md gained one Read-when line; the description is unchanged. Evals ns-21, ns-22 (a
near-miss), `ns-16bit`. Delivery is `--scale 2` (render.ts has no nearest-neighbour upscale), each grid pixel twice
its 1080p width each way (the test's 5×5 pixels became 10×10 blocks): at the final encode settings (4:2:0), 1080p had
1.1 to 1.3% of pixels over 24/255 off along the 5×5 blocks' edges, 4K 0 and 3 of 8,294,400. Redrawn at 4K, 60% of grid
pixels keep the preview's colour and 37% move one or two 15-bit steps; drawing the layers at 1080p inside a 4K render
reached only 72-76%, so it was left out.

**Checked.** The kit's copy draws the approved video exactly (80 stills, no pixel different); within each PNG, all
82,944 10×10 blocks of seven 4K stills are one colour within 2/255 (the engine dithers its output by 1/255), as are
the 5×5 blocks at 1080p. Checks between frames compare one colour per grid pixel rounded to 15-bit, since raw RGB
differs in every frame by that dither. ns-21 loaded nutlight-style 3 of 3 on Opus 5.5; ns-22 loaded code-video 3 of 3
and nutlight-style in none. Codex held that the gate should block the merge (16-bit.md tells sessions how to stage);
two leaning lines (give the opening an action; make the subject big enough) became checks with the test's numbers.
**Not run:** the gate for a change of taste (main's skills beside these on a 16-bit request, on Fable 5.2, Opus 5.5, a
smaller Claude model and Codex's default, judged blind and by the director: `evals/README.md`; the new lines load only
when 16-bit is asked for), and `ns-16bit` in either tool.

## Any program inside the loop: shots made outside the browser (0.17.0, 2026-11-25)

The user asked whether the approach (video drawn in the browser with three.js and GLSL) could be limiting what Opus
5.5, Fable 5.2 and later models make, and what would make the plugin less constraining; then, with Codex as
consultant, to make the change without losing anything the skills do (the live preview above all) or ever lowering
what a model makes: "when opus 6 was release, it must work at its full capacity out of the box".

**What the reading found.** The medium is not the narrow part: the browser holds the code models have seen most of,
and GLSL, its thin part (in a Shadertoy code-completion benchmark, ICSE LLM4Code 2025, the best models failed to
produce working code 31% of the time), already has the cookbook and the stills loop. In 0.8.2 four of five pictures
came out about the same with the plugin and without, Opus 5.5 alone never choosing the browser (Python on the CPU
three times, ModernGL once); in 0.13.0 Fable 5.2's with the plugin was slightly preferred. What narrowed a model
was leaving: a renderer it knows better for a shot (a path tracer, a simulation, Blender, Manim) cost the preview and
its `?t=` links, verify, stills, sheets and the QC report; backends.md said "every note costs a full render". This
change adds what a model can do with no lean in what sessions read; the other candidates change taste and wait for
the gate (below).

**What changed.** A program's frames play as a streamed shot; `scripts/shot.ts` (its header) and contract.md's
"Images and footage" hold how. A recipe, `shots/<shot>/shot.json`, sits beside the program; `make` runs it only when
its command or inputs changed, checks and hashes the frames, publishes a version folder never written again and,
last, the manifest naming it; `check` renders a sample again and compares decoded pixels. `footage.ts` reads a version
folder only in a manifest shot.ts wrote; `vite.config.ts` reloads the preview when a shot's manifest changes; a
`--jobs` render stops before its join if a shot was made again meanwhile. Text only where a session already looks
(backends.md, contract.md, the engine guide, blender.md, math.md, filming-a-build.md); init's AGENTS.md line only in a
project with a recipe; SKILL.md unchanged. `cv-own-renderer` (a path tracer the session writes in Python, a note by
time, the render) checks the capability, not what a session picks on an ordinary brief.

**Choices Codex's review of the plan caused.** No preflight in AGENTS.md: a `make` before every stills and verify
can run other videos' programs, an expensive one, or change the cut just before verify's baseline, so `make <shot>`
stays explicit. backends.md's order of choice unchanged, with its warning: a fact where sessions already look, not a
menu. Recipes apart from what's published, since a recipe in the watched manifest would reload the preview before any
pixel changed. Versions instead of a folder swapped in: Windows can't rename over a full folder, a move aside leaves a
moment with no shot, a render could mix two makes, and Vite revalidates a stable URL by size and time. The watcher
lets through only each shot's folder and manifest; render.ts's own server had been watching (Vite 8 ignores an inline
`watch: null`).

**The code reviews** (Codex, seven rounds) found real bugs, fixed with tests in `evals/tests/test_shot.ts`,
`test_footage.ts` or `test_render_inputs.ts` (a listing that fails was checked by injecting the fault, not by a test):
a failed publish letting `clean` delete the version on screen (the manifest alone now says which is current), **a lock
that didn't cover every decision** (every mode now takes it first), renders joining two versions, removals of folders
the script never made, inputs missed (a `.env`) or chosen other than by Bun's scan (`!*.ts`: 7 files to 95), stale
versions read as current, links published as links, and **a version whose record was lost made again at 1×**,
replacing a 2× master: the scale is now read from the manifest's size against the recipe's, and make stops for
`--scale` when that isn't a whole multiple. In a project made by init, the preview reloaded by itself when `make`
published, a `--jobs 2` draft refused its join when the shot was made again mid-render, and without shots the
example's 48 frame hashes matched main's. Not checked: a publish across two real volumes, a link to a file.

**Left out, for the gate** (each changes what sessions read or lean toward: one at a time, the old text beside the new
on every supported model, judged blind; `evals/README.md`): backends.md's lean ("Leave it only for something it can't
do well ... a better-known framework is not a reason"); AI video clips offered with their cost where code draws poorly
(today only when asked); look defaults opt-in (bloom 0.35, the four-family font shelf: 0.13.0's bundle left Opus 5.5's
picture sparser); an ablation arm (SKILL.md and the scripts alone against the references); transparent shots and a
scene API closer to plain three.js (no run has asked).

**`cv-own-renderer`, one run** (Claude Code, Opus 5.5 at xhigh, on the branch's first `shot.ts`): the session wrote a
path tracer in Python, found `shot.ts` through backends.md unprompted on how, and played its marble as a shot. Turn 1
stopped at the case's 150 minutes; a fresh grader passed three of six. Passed: the program played as a shot, verify,
an 8-second draft, nothing spent, the marble reading as glass. Failed: `status` stale at the end (the renderer edited
after its last make); turn 1 never reached its hand-off; turn 2's note, made as a fade from 4.00 to 4.75 s, left the
still at 4 s unchanged. Time: about 170 minutes of tracing over five makes, one for a black frame at 1.58 s that
`make`, `check` and verify passed and only `qc.py` caught; on "Approved." a second critic round and a patch instead of
the render. None of it is in the shot path's code; candidates: a near-black warning in `make`, and holding a found fix
until after the render on approval (for the gate). The case's limit is 300 minutes now.

**The preview's ports, all taken: eval runs had left their previews running (2026-11-26).** That run couldn't start
its preview (a `| tail -3` hid the error; then it ran Vite by hand on 5240). A second review (Claude Fable 5.2) asked
each of 5173-5199 what it served (`/__audara`): all 27 answered, 22 with run folders of devlog's trigger evals of
2026-11-19, five with video projects. For a week no new project here could start its preview, and a video project
made then widened the range to 64 ports in its own `render.ts`. A preview outlives its turn on purpose; `trigger.ts`
stopped only the session's process tree, and `task.ts` missed a Vite started by hand outside the range. Now
`evals/harness/left-running.ts`, in both runners, stops at a run's end what runs a program from its folder and every
dev server that answers `/__audara` with a folder inside it, on any port; and `preview`, with no port free, says so at
once in its last line (output is read through `| tail`), each port with its folder, leaving which to stop to the
director. The range is unchanged, so what the app reads is too. Left for the user: the 22 previews (the session
wasn't allowed to stop processes it hadn't started), and whether a preview should end after long unwatched or the
range widen: both change what "it keeps running" promises.

**Which processes a cleanup may stop: only what the system says (2026-11-26).** Codex's reviews found
`left-running.ts` stopping a process on a server's word (a wrong `/__audara` answer would end an unrelated process
tree) and any process whose command line named the run's folder (an editor, a player, a grader). A server's process
is now stopped only when the system says it listens on that port and it is the one that could have answered. Six
rounds then each mended the reading of a command line somewhere new (options, `..`, spaces, empty arguments, names cut
at 15 or 16 bytes, macOS's `ps` dropping an empty first argument), each mend more reading, so the reading was dropped:
the rule takes only what a system says outright, a process's arguments one by one and the file it runs. Windows and
Linux (`/proc`) say both; macOS's `ps` says neither, so the sweep by program stops nothing there, and a run's servers,
the reason the cleanup exists, are still found by what they answer. The forms that count are in `left-running.ts`; a
script a shell runs is left running on purpose. Windows gave both for 475 of 687 processes here. Not run: the cleanup
on Linux and macOS.

**Where a session's time goes (2026-11-26).** The second review timed three saved sessions: 0.13.0's baseline pair on
Fable 5.2 (a 20-second video, with the skills and alone) and the run above on Opus 5.5.

| | Fable 5.2, with | Fable 5.2, alone | Opus 5.5, with (own renderer) |
|---|---|---|---|
| The whole session | 102 min | 28 min | 295 min |
| Critic rounds | 15.0 + 13.1 min (28%) | none | 12.8 + 16.1 min (10%) |
| Renders and verify | 22.5 min (22%) | none | 4.6 min, beside about 170 min of makes |
| Reading references | 0.3 min | none | 0.5 min |

Reading takes under a minute, so an ablation of the craft references would move under 1% of the time and was not run
(it may still save context: the median call carried 341K tokens against the alone run's 171K). The critic's rounds are
the largest named cost, and the round after the director's yes went both ways: polish ending SHIP on Fable, glitter
found in the glass on Opus, so that turn ended without a render. The candidate for the gate: on a short piece, whether
a yes to a previewed cut changed only by its round's fixes renders without another round, over more than one run a
side. The vendors' guidance found nothing against this change and orders the candidates (not a result): the ablation
arm first ("Skills developed for prior models are often too prescriptive for Claude Fable 5 and can degrade output
quality"; with the skills a video takes 1.5 to 4 times as long for about the same picture); then backends.md's "Leave
it only for ... is not a reason" ("The model treats an instruction that contains 'never' as absolute", and its reason,
the director's loop, no longer holds for a shot); then look defaults opt-in; the critic stays ("Separate,
fresh-context verifier subagents tend to outperform self-critique").

**Not run:** a task eval in Codex; `cv-own-renderer` again at 300 minutes, and without the skills; the gate (what a
default session reads gained facts and no lean).

## Loops that close, measured: lessons from a motion playbook (0.17.1, 2026-11-27)

The user came across a post listing 14 repositories for animating with agents, and its author's article, "The
Fable 5.2 Motion Playbook: One Prompt, One Film" (X, 2026-11-10): nine lessons from about forty short films a
model drew as three.js in one HTML file. They asked what audara-studio could learn from both, without risking what
already works, without anything that narrows a strong model, and keeping it simple. Research agents read the
repositories; Codex and a Fable session were consulted over several rounds.

**Most of it was here already:** the film as a pure function of time with a seek check, "stills lie, measure
motion" (qc.py's holds find holds under grain where the article's `freezedetect` doesn't), a reviewer that built
nothing (the fresh critic), frame 0 finished, frames 0 to N−1, fewer rules and no MUSTs.

**What was taken: loops.** The article's loop checks and motion2code's two-sided seam check say how a loop fails:
a pose or a light that doesn't come back jumps at every wrap, and a last frame drawn to equal the first shows one
picture twice. Nothing here measured a seam; `cv-range-loop` graded the wrong thing ("the first and the last frame
within about one level" passes the doubled frame and can fail a closed loop in motion); and the one session asked
for a seamless loop (a 6-second title card, 2026-11-06) built loop support into its own project's engine.

- **`qc.py --loop`** measures the step from the last frame into frame 0 against the steps around it and reports
  smooth, a jump or a repeat, asking for a look. On 34 synthetic loops closed ones read 0.9–1.1× their neighbours,
  well apart from doubled frames, moves that don't come back and missing frames; that session's two real loops read
  smooth. The rules and the measurements behind each are in qc.py's seam section and `evals/tests/test_qc_seam.py`.
  The reviews made the loop's own moving steps the reference where drawings are held (Fable) and, over seven rounds
  of files whose rates and counts looked right while their frames didn't (Codex), had the frames' own times decide.
- **A note on a loop's sound, tried and left out:** it compared lengths, so it would tell a director to cut sound
  that ends with a picture starting later; render.ts cuts the sound to the picture and qc.py flags a gap past
  50 ms. A note would compare the streams' end times.
- **`cv-range-loop`** has the grader run `qc.py --loop` and watch the wrap at the piece's pace: a flag is a reason
  to look, not a fail. contract.md ("Cuts and transitions") and critique.md say how a loop wraps and is checked;
  SKILL.md's hand-off says "`seam` on loops", since `seam` alone would have `--loop` run on videos that don't loop.

**A loop mode for the engine, left out.** That session's `"loop": true` did three things, each left out of the
template on both consultants' advice:

- **Blur across the seam.** Without it frame 0's blur stops at `t = 0`, half the others' shutter; no director has
  reported it. Reopen when a loop's frame 0 shows it (a fast move at a wide shutter): finals with and without it,
  looked at frame by frame and measured with `qc.py --loop`, decide.
- **One GOP for a whole-loop encode.** The session measured its gain on a frame-wide mean, which a re-encoded
  keyframe moves; the cell measure reads a doubled frame's keyframe as 0 at 1080p. It doesn't carry to `--jobs`
  pieces or clips and costs seeking. Left out for good unless a player shows the step.
- **The preview playing round from the start.** `l` already plays the current entry round; on by default it would
  invert `l`'s first press for anything driving the preview by its keys. Reopen when a director with a loop of
  several entries can't watch it go round.

**Left out, and why.**

- **Effort settings, "finishing work" and "ownership" blocks:** the harness's and the director's; no skill names a
  model.
- **A ten-field numeric brief, damping ratios, lens lists, a hero at least 170 px wide, a Banned line:** each a
  precise default for every video; 0.13.0's six changes, written as checks, read as a lean and didn't pass the gate
  for a change of taste (evals/README.md). Small subjects have two hints ("a small orange smudge", 0.3.0; "gameplay
  windows too small", 0.12.0), not a pattern: a baseline run with and without the skills would come first.
- **Sound one frame after its picture** (no failure recorded); **−2 dBTP** (qc.py's −1 is measured on the encoded
  file); **departments of agents, twelve approval stills** (round 4: a stop before the build added nothing).
- **Style packs and taste skills** (mg-styles-15, taste-skill, impeccable, kubai-icons, whose licence forbids
  adapting its text): anchoring on examples. Their own records agree: taste-skill's last blind round scored 7.7
  with it and 7.8 without; impeccable moved design-time reminders to its audit for making "safe, underdesigned"
  work; huashu-motion's agents, told to avoid its house look, converged on one look in six of nine frames.
- **A one-frame pop detector** (deferred until tested on the eight recorded flickers and pops, 0.12.0);
  **HyperFrames' reading-time rule** (no note records text shown too briefly); **three.quarks** (unseeded: only as a
  `stateful` scene); **idol-sdk** (gated encoders); **mcp-for-blender** (usage data sent by default; a script
  already runs Blender headless); **Mediabunny** (duplicates the ffmpeg path).
- **ai-portals' caution:** a rulebook that only grew (204 sections, 87,500 words) took a team of agents from
  hundreds of worlds a day to about a dozen, until it was streamlined.

**Not run:** `cv-range-loop` and the other task cases; `qc.py --loop` on a `--jobs` final, whose pieces are joined.

## Dubs that cut a word or said a line twice, and Chinese by default (0.18.0, 2026-12-02)

The director published a dialogue explainer's package in 16 languages with dubbed tracks, then listened to the
English one: "at around 13s there is a cut, a hiccup when you say "computer science". At around 5:41 you say
"hum hold on" twice." They asked what the skills could change so it wouldn't happen again; for Chinese in the
preset by default, having asked for it by hand twice ("for all 15 supported languages plus chinese", "for all
supported languages, including chinese"); and for whatever else the recent sessions showed. Three readers went
through four sessions of that channel's project (the 6:46 explainer, an earlier dialogue video, a Shorts cut, their
packages); Codex and a Fable session were consulted.

**Why the skill's dub wasn't used.** Both videos are dialogues: two characters, a Voice Library voice each, a `who`
on each line of `data/words.json`, made by the project's own dialogue tool. `dub.py plan` priced all 83 lines in
one speaker's voice and refused it: "No dub with this voice can be approved: a voice the account doesn't own". The
session ("the two characters are the real blocker") wrote its own dub tool: a script per speaker per language, the
Portuguese delivery tags carried to each translation, `eleven.py --yes` called directly (no ledger, no cap, no
shares, which references/dub.md forbids), `hear` on each speaker's unplaced narration, and sentences cut at
ElevenLabs' word times. The second video copied it.

**What went wrong.** A scoff the tag asked for has no letters, so the word times after it ran 0.4 s late and the
cut before "Computer science..." fell inside "Computer" (the word times put it at 16.06 s; the measured pause ends
at 15.66 s, where it starts). A transcript hears a clipped word whole. And a short tagged line, "Hum, pera aí..."
read [realizing something, slowly], was said twice in most of the 15 languages: the whole phrase in English and
Chinese, "hmm" twice in Hindi, Arabic, Russian, Japanese and Bengali, stuttered in Indonesian and Vietnamese. Each
track's transcript matched its text at 97 to 100%; the pass mark was 85%. The session fixed its tool and rebuilt
all 15 tracks. `dub.py` had both weaknesses, milder: its cut windows (0.13 s before the first word's time, 0.25 s
after the last's) both fell inside the word at a 0.4 s drift, and `hear` passed 85% with 12 unclassified
differences.

**What changed.**

- **`dub.py place`** cuts a line's sentences apart in a pause measured on the sound (`pause_between`), the one the
  word times' own gap overlaps; where the word times sit outside it the sound decides, and a line that doesn't
  pause there stays whole. Each piece keeps what sounds around its words (a breath, a scoff); lines meet between
  their recordings, which eleven.py now writes per line (`span`, `sound`); speech across a meeting point is an open
  issue.
- **`hear`, the voice test and `verify`** find words heard twice line by line (a phrase, a word, a stutter) and keep
  the track from ready while any is left. A loanword the transcriber writes in Latin letters counts as heard when it
  sounds like the word (the earlier package's Hindi voice test failed twice at 81% and Bengali at 65% on transcripts
  a loanword-aware comparison scored 95% and 100%); a number in digits doesn't; tags aren't expected; Cantonese no
  longer passes for the Mandarin the preset promises.
- **`dub.py plan`** refuses a narration whose lines name more than one speaker, or whose records name several
  voices (`--voice` names the one when only one speaks), instead of pricing it in one voice.
- **`eleven.py`'s transcript check** expected each tag and a several-word say entry's words twice: a narration read
  "324 of 411 words match (78.8%)", all 20 listed differences tags or doubled words, its real slips found only in
  the raw transcript. Tags are left out and an entry's words counted once (`spokenPerWord`).
- **references/dub.md:** steps 4 and 6, "Several voices" (what a project's own dialogue dub keeps), and lessons:
  Hindi, Arabic, Japanese and Bengali ran 14 to 21% longer spoken than the Portuguese (up to 57 lines open in a
  language, about 180 reworded and made again); a tag on a short line was said twice.

**Measured on the real transcripts** the second video's dubs kept from before their retakes, the check finds every
repeat the session found by hand, leaves a mishearing alone, and finds what the project's scan couldn't: a Korean
repeat and one-character Chinese stutters on three short lines ("没，没问题"). The director was told where to listen.

**Chinese by default.** The preset's ranking (native-speaking YouTube users) has no Chinese, since YouTube is
blocked in mainland China; directors asked for it in both packages anyway. It joins as an unranked 16th: zh-Hans,
Simplified script and a Mandarin voice; Traditional (zh-Hant, Noto Sans TC) for Taiwan and Hong Kong when asked
(youtube-package's references/languages.md). The offer and the hand-off name every language (a list of codes drew
"what language is bn?"). `youtube.ts srt` glued "Claude Code" into "ClaudeCode" in Chinese and Japanese: two words
in Latin letters or digits keep a space.

**From the other sessions.**

- `youtube.ts check` FAILed a Short's 1080x1920 thumbnails as "not 16:9" even with `--size`, and a fourth one
  asked for, and "fix every FAIL" had each session explain them: the shape is now the one asked for, and more than
  three get a note.
- Respellings (soundtrack's elevenlabs.md): `IA=I-Á` held a pause heard as too long, `iá` didn't; an English term
  mid-sentence drew a 0.3 to 0.5 s pause on every take until joined to the word before (three takes of three).
- The critic's first look called the newest video's ending "stock footage any video about technology would have";
  the hand-off passed on "one more pass", the director said the same in three notes, and five rounds of footage
  followed (about 2.5 hours, 7.7 GB). The hand-off now quotes the stretch the first look called weakest
  (code-video's critique.md): what the director is told, not the critic's bar, so the taste gate didn't apply.
- The offer gives the likely bill at the account's own rate beside the list-rate most (one quoted 96,460 credits;
  about 69,300 were spent, as the printed 0.49 a character predicted); Arabic's `dir="rtl"` goes on the words
  (languages.md); another channel's @handle in a description notifies it (youtube.md).

**The same video's next correction.** The director listened again: "at around 2:44, the audio is like a whisper
when we say 'that changed you' ... It sounds like is another character speaking", and the character's name came
out otherwise in places. The carried [softly, with weight] made a whisper in most languages, about half as voiced
as the speaker's lines around it and 1 to 6 semitones lower; a sigh and [quietly] before the name took its last
vowel (in English, and all three times in Bengali). The session kept, per language, the direction whose take came
closest to the speaker's own lines by voicing and pitch (one turned the line into a question in Spanish): 2,999
credits. references/dub.md says the original's tags are a start, not a copy, and to listen where a name was heard
otherwise; elevenlabs.md says it of a quiet tag on any short line. Four mixes at once ran out of memory: step 5
says one language at a time.

**Consulted.** Both agreed on the measured pause, a line-by-line repeat check, zh-Hans and a guard; they split on
dialogue (Codex: keep it in the project's tool with the guard and a page of what it must keep; Fable: dub.py
should learn several voices). With the readers' evidence both want it in dub.py, Codex now, Fable next release:
`who` on each line, a voice per `who` named before the yes, each speaker's blocks assembled in line order into the
existing take so place, mix, hear and verify stay as they are, a voice test per voice. It waits because it reopens
the 2026-11-17 decision that a cap holds only with a voice the account owns or a premade one, and these are Library
voices: Fable would accept a cap on the rate the account was billed for it (reserved at the list rate, the job
stopped at the first block billed above it); Codex would not without a maximum known before sending. That is the
director's question, since it is what they pay.

**Left out, and why** (each happened once or belongs to another skill's tool): `JobLock` held through `speak`'s
paid requests, so languages run one at a time (the lock is why the ledger can be trusted); four subtitle faults
(Russian lines opening on a dash, `noStart` unanchored, hashtags cut at combining marks, a one-word cue after an
article: a subtitles release, with tests); `preview` as Shorts cards; render.ts's verify without the browser's
version (a Chrome update made 803 of 945 frames "changed"), its silent hang when headless Chrome crashed, and a
retried piece's message an agent took for a failure; additive light piling up alpha in the float target;
`names_to_hear` on every block of a full run.

**The reviews, on the placement.** Codex and Fable reviewed the pull request apart over many rounds, measuring on
real takes placed onto themselves, branch against main. The first pause finder took the quietest stretch within
0.6 s, so a comma's pause or a stop consonant won (three real lines lost up to 0.47 s, no issue raised), and its
edges stopped at the first quiet 10 ms frame (151 of 1,262 lines with word times 0.4 s late started inside speech,
silently); later rounds found a breath taken for a word's start and a scoff or a chuckle given to the wrong line,
hence the recordings' own `span` and `sound`. At the end the branch lost speech on none of 106 real lines (main on
six) and kept the start of 1,231 of 1,232 lines with word times 0.4 s late (main 2). Limits recorded, where main
drops speech silently: a breath can start a moved sentence (0.25 s late); word times far off the sound pass without
a warning; on takes made before the spans, 243 of 245 real lines whose first word time was pulled back into the
recording before replay that recording's ending, as on main (`place` notes it; `speak` rebuilds the words free,
but only while every block's audio and timing file are there and current: with one alignment file missing it
bought that block again). And `dub.py speak --takes` doesn't print eleven.py's takes
report, which the lesson points to.

**The reviews, on the word matching.** The first rounds found real holes: "twelve" heard as "90" and Turkish "kısa
yazı" heard as "uzun film" scored 100%, and any Latin word was credited for a loanword ("banana" for "कंप्यूटर"): a
loanword now has to sound like the word, through anyascii (ISC licence, pure Python, a new dependency of dub.py),
and near-homophones passing ("camera" for "कंप्यूटर") is the accepted price, since the voice test is there for a
take in the wrong language or garbled. Three rulings came out. A blocker is a wrong take a real dub could make
passing, or a regression from main; a right take refused is a follow-up, since main credits no loanword at all. The
0.85 bar stays one for every line: a word dropped from a line of seven leaves 0.857 and passes, as on main, since
the bar is for a transcriber's noise and one dropped word is for the listen. And words decide a score only where a
word in another script was credited, characters elsewhere as on main (the higher of the two everywhere had passed
"programação" heard as "culinária", 0.857; main 0.795). Digits read by their value in the comparison by characters
were added for a right take ("123456" for "١٢٣٤٥٦") and taken out again: each round its guard missed a mark, and
main refuses that take too. Past that, each round found a rarer written form.

**The word matching cut back (2026-12-03).** Since 9e8f925, when both reviewers had agreed to merge the placement,
`dub.py` had grown 700 lines, from 2,458 to 3,158, nearly all of it the voice test's word matching and the repeat
check: each round Codex found a rarer written form (a currency code before its minus, a spreadsheet's "=-B12", an
acronym spelled with a letter too many), the fix for one round made the next round's findings, and none of the
forms was in a real take. Asked how much dubs change, the comparison by language on the 695 real transcripts showed
scores moved only in Hindi (26 takes main failed now pass) and Bengali (6), and the repeat check flagged 89 takes,
all real but one (a stretched "なあ" read as an extra "あ"). The director called most of the rest noise and asked
for the file cleaned up in this pull request. Measured piece by piece (each switched off in a copy, and rebuilt
from 9e8f925's simple version), only these changed a real result: the sound check on a loanword (it refuses "Wife"
for "vibe" in one Hindi line), a word heard as two (three Hindi takes of one line), words deciding the score only
where a loanword was credited, vowel signs kept when finding repeats and one word heard beside itself (Hindi and
Bengali, 6 takes), the same word twice in a row inside a stretch heard otherwise (two Korean takes), and each line
compared with what was heard in its own time. Letters' names and spelled acronyms, currency signs and codes, number
marks, ranges and fractions, negating prefixes, laughs, the alignment table and the rest changed none. The section
was rebuilt from 9e8f925's with those alone: about 190 lines for 780, `dub.py` at 2,581 (main 2,094). On the 695
real transcripts it gives the same 107 repeats on the same 89 takes as the full version (9f121b2), the same
verdicts, and two more right ones (a Bengali loanword heard apart from its suffix, which main and the full version
refused); test_18's 400 lines of written forms became 40 of core cases, real takes among them. What it gives up,
none of it in a real take: a dropped minus beside a currency, "C" for "C++", "install" for "अनइंस्टॉल" and a
spelled acronym with a wrong letter would pass; a Latin name respaced beside a loanword, "आई फोन" for "iPhone" and
an acronym spelled apart lose credit. The rule from here: a change to the voice test or the repeat check is
measured on the real transcripts first, and earns its code by a result there or a failure a real dub is likely to
make; a written form that might occur is a follow-up, not a blocker.

After the cut both reviewers doubled words and lines in real transcripts and found what it let through (a word said
twice where the stretch around it sounded right, 136 of 3,026 such variants; a whole Japanese or Chinese line said
twice, 123 of 123; a false start credited; a word doubled beside a loanword), all fixed: a run of copies is excused
only where the text's word is itself a sound said again and is all of them joined ("ha ha ha" for "हाहाहा"). Both
would merge the final version: every real score as at 0873337 (a revision after the cut) and none below main, the same
107 repeats, all 60 real voice tests passing, every single-word and whole-line doubling replay caught, placement
unchanged. Follow-ups, none in a real take: a phrase of four words or more said twice inside a stretch heard otherwise
passes; a split word whose first half is the word before ("to to day's"), a stretched laugh and "Mm mm" for "Hmm" read
as repeats.

**Checked** in `evals/tests/test_dub.py` (test_18), `test_eleven_pitch.py` and `test_youtube.ts`.

**Not run:** no ElevenLabs request; the placement on a real dub's take (the new pause finder was run on the real
English take's clipped boundary, not through `place`, whose layout a two-voice dub doesn't have); the task cases.

## Light that reaches the actor, and motion that arrives: polishing Nutlight (0.19.0, 2026-12-05)

The director asked to refine the style's art and motion across everything it draws, building on what gives the
squirrels their personality, with a Kurzgesagt video as inspiration and two of its frames as the bar: "the green
light from the keyboard catches the fingertip and face, connecting the character to the action in a deep blue
scene", and "the pool of teal light draws attention to the character and the paper, while the purple surroundings
and blurred foreground shapes give the room depth".

**What the video showed** (contact sheets, one frame every 2 s and 15-30 fps through four moments): a key's light is
full on the contact frame and gone in about 0.9 s, on what faces it only, the face's as a crisp crescent; a head
lift travels in one to five frames and settles over five or six, its soft parts trailing; a lifted paper relights
the room after it, over about 2 s. Its figure is monochrome in the room's blue, which Nutlight must not take, and
most of its scene changes are hard cuts, so Nutlight's transitions were left as they are.

**What changed.** The kit: a `Source` (stage.ts and the sprite shader, squirrel.ts) lights what it reaches in the
draw's own composite, the two that reach a part most at once; `poseKeys` stages a change part by part, `{ plain:
true }` the old blend (`ACT` holds the timings); `strike()` and `aimed()` give one contact's clock and the aim's face;
`drawShaft`, a pool in a light's own hue with its shaft. The kit's README names them. `ns-action-light` and
`ns-lamplit-reading` are its eval cases, one where a light is acted on and one where none is. No skill text changed:
a check in look.md asking for that light did not pass the gate (below).

**Decided on renders** (four shots, each one scene file drawn with main's kit and the branch's: a 5-second press of
a key, its close view, a night study under a pendant lamp, a dusk hillside with a lantern; and a sheet of edge cases):
- An added cyan on orange fur sums to white, and a mix over the whole reach greys it, so the surface turns to the
  light only close round it (`SOURCE.near`, on a squirrel never past a paw's length), fully in the inner third,
  toward the light's colour at about its own value or lit by it, whichever is brighter (a cyan key turns the paw
  teal, a warm lamp makes warm fur richer); a fading light draws the patch in rather than thinning the mix, which
  would grey it again.
- A rim of one width all round the lower contour read as an outline, so it is strongest where an edge looks
  straight at the source, gone with the cube of the reach, none on a part the source sits inside, and none on the
  limbs, ears and tail, whose inner edges and joints it traced.
- A second pass over each part made a fading squirrel more opaque (0.3 of alpha came out 0.51) and left rings at the
  discs of an arm, so the light is computed in the sprite's own composite.
- One light per part made two lamps inside one panel cancel and a part's light change hands in a frame where two
  crossed, so each part takes the two that reach it most, each at every pixel.
- The one-eyed aim read as sleepy; `aimed()` narrows both eyes, in code, so every reader gets the same face.
- Drifting soft foreground shapes read as pebbles; `drawDrift` was dropped (the blurred still foreground gives the
  depth).
- `poseKeys`' leads could reach back across a key, so no part's window starts before the previous key's time or
  outlasts its gap.

**Checked.** Without sources, main's cast sheet and its 16-bit sheet render pixel-identical on the new kit;
`render.ts verify` passes on the proposed press; the edge sheet (a profile blink, a squirrel faded over a
checkerboard, one under a clip, a small one, a mirrored rotated shelf lit at its end, a lamp in a box's corner, two
lamps on one panel, two crossing on one squirrel, partial flat fills) shows each as intended.

**The gate** (evals/README.md) ran one change: look.md's check "every light sits on its source" gaining "and
reaches the character beside it on the side facing it (a paw on a lit key, a face over a screen: the kit's
`sources`)", the two copies of the skills differing only there. Both cases ran on Fable 5.2, Opus 5.5, Haiku 5.5 and
Codex's default model, each pair on one day; every delivery was rendered again on the shipping kit (a kit file a
session had changed kept as it left it: three library runs kept their own `squirrel.ts`) and judged blind by three
Fable 5.2 judges. The line did not pass. Opus was preferred with it on both cases; Codex split both and Fable its
press, 2-1, which settles nothing; Fable's library went 3-0 without it, having read the line. Haiku was preferred
without it on both by every judge, though neither of its sessions given the line read that far (one stopped seven
lines short), so runs that never saw the change landed as far apart as any pair here. The judges' reasons were
mostly the staging and the room; where one named the light (Opus's library without the line: squirrels "pasted over
the sofa rather than lit by the lamp", a page's glow reading as a light on a belly), both arms had passed the lamp
to both squirrels. The kit does without the
line: all twelve Fable, Opus and Codex sessions lit their characters with `sources` in both arms, the six without
the line included (Haiku in one of four). Haiku reached look.md's closing checks in one session of four, which bears
on any check kept there.

**Left out:** the check line above; characters washed in the room's colour; purple-and-teal worlds; a wedge of light
as a transition (it needs a blackout); a lit row on the cast sheet; a shadow under a resting paw on the belly; a
sentence in motion.md naming `poseKeys`' lead (it would be a gated line of its own). A lit draw inside a 16-bit layer
keeps the grid: every 5x5 block within one code value (the output's dither), none further; its light survives in a
palette that has its hue, which one extracted from an unlit draw may lack, as the README says. **Not run:** the live
preview's frame time with sources on; the director's blind picks of the gate's pairs.

## Soft things bend: a tail that trails, leaves that stir, clouds afloat (0.20.0, 2026-12-06)

The director asked to improve the drawing and the animation of everything the Nutlight kit draws (settings,
objects, characters), keeping a look that is already in use on the channel: the squirrels and settings nearer the
eight reference images, the motion as fluid as the Kurzgesagt video 0.19.0 studied.

**What the renders showed.** Beside the references, at twice the size, the squirrels' faces and bodies held up;
the tail's bands read airbrushed where references 02 and 07 have crisp ones. In motion every part was a rigid card:
the tail turned about its root as a board, plants and trees could not move at all, and `alive` never moved the
eyes, though motion.md says it does. The video's settings are never still (wind, drifting things, soft parts
trailing); a kit scene had stars, packets and a cursor. And a scene that wanted a cloud in the open sky had only
`paintCloudBank`, whose flat foot is made to stand behind a horizon.

**What changed** (the kit only; its README names each part):
- `Stage.sprite`'s `bend` and `bendFrom` (stage.ts, stage-gl.ts): the art follows a circular arc from its anchor,
  its length kept, in the vertex shader; the sprite quad is 16 strips. The shader was at 16 attributes, so the bend's
  curvature and pivot ride in the fourth components of `iRim` and `iRimC`.
- The squirrel (squirrel.ts): a pose's `tailBend`; `alive` lets the plume answer the root's sway 0.45 s later,
  `walk` and `hop` trail it (the hop rings a little after landing, the ears with it), `poseKeys` runs a change of
  pose up the tail (`ACT.flex`, `flexLag`, `flexMax`). `glance()` and its use in `alive`, only where the pose's
  expression sets no `lookX` or `lookY`. The blur inside the tail's bands went from 6 and 3.5 rig units to 3.4 and
  2.3, so each band reads as a shape.
- Props (props.ts): `paintCloud`, `paintMeadow`, `drawSteam`, `drawGlints`.

**Decided on renders** (a 5-second test scene written once and drawn with main's kit and the branch's: two
squirrels at a desk on a terrace at night, one walking in, both hopping; and the cast sheet at twice the size):
- The idle flex is kept small (the plume turns about 0.07 rad more than its root at most), after the references'
  "one coherent rounded form"; larger values were not tried.
- A cloud bank used as a floating cloud shows its flat foot and its straight sides, so the test keeps banks behind
  the trees on both kits and the new cloud in the sky.
- The crisper tail bands, on the cast sheet at twice the size beside main's: the spiral reads as nested shapes,
  as in references 02 and 07.

**Checked.** A scene of sprites alone drawn without the new options (turned, mirrored, cropped, clipped, lit by a
source, under a turned camera) comes out the same on both kits to within 3 code values in 0.2% of the pixels, plus
three pixels on a cropped sprite's edge: the strips change which triangle rounds a pixel. The project's `bun run
check` passes with the kit in place.

**Left out:** a mirror pass for polished floors; a squash that keeps the body's volume; flexing ears; any change
to the squirrels' faces, bodies or furs, or to the painters of the objects (monitor, lamp, chairs, machines), which
gain motion only. **Not run:** the taste gate (no skill text changed) and the task evals; the 16-bit sheet on the
new kit; `render.ts verify` and the live preview's frame time; the director's look at the crisper tail, which
two numbers in `paintTail` undo.

## The same world, drawn as the references draw it: every painter, every move (0.21.0, 2026-12-08)

The director asked to improve the artwork and the animation of every visual element of the Nutlight kit
(settings, objects, characters): the same world, in use on the channel, with more polished drawings and smoother,
more expressive movement. The eight reference images were the visual target, the squirrels and their settings
first; for how a movement starts, changes speed and settles, the Kurzgesagt video 0.19.0 drew on, studied here
frame by frame ("the study" below). They asked for one five-second scene, rendered before and after and shown
side by side.

**What the comparison showed.** One scene was written once and drawn with both kits: a squirrel walks in to a
desk on a terrace at night, a city behind; it presses a key, the screen fills, a pulse runs down a conduit to a
tower, which answers; the squirrel turns to us and hops. Beside the references at the same size, the kit differed
in how a form is built:
- The squirrel: every fur mass was a soft ball (a fill under a radial glow) where references 01, 02 and 08 have
  flat fills told apart by a few crisp planes. The body was short under its head (the references have 1.5 to 1.9
  heads from chin to floor), the head near a circle, the cream an owl mask at three-quarter, the resting arm a
  third leg, the paw an ellipse with three lines, the tail a thin spiral, on the tan fur dark chocolate beside a
  light body.
- The setting: far towers were pale slabs brighter than the sky beside them (0.33 to 0.36 against 0.20 to 0.27 of
  luma) with windows 1.3 times their faces, where reference 05's are dark shapes with lit bays; 69% of the frame
  sat in one band of value; a pine was a feather on a stick, a cloud a symmetric emblem with a ruled base, the
  moon a shaded grey ball in a wide halo.
- Light: a lamp's cone and halo, a window's glow and a screen's code hung in the air as veils (a warm wash turned
  a blue tower grey-violet) where the references' light lies on surfaces.
- Motion, measured against the study (a move leaves from rest, its parts arrive frames apart, the slow part
  last; a pass beyond the mark is small and single): `pop` was 17% grown on its first frame, a walk's feet slid 33
  to 39 px at each contact, a hop was a sine that left the ground at full speed (339 units a second for a hop of
  54) after a squash of 0.075 s, a blink was 0.16 s, a pressed key could only ride the paw (nothing went in under
  it and came back behind it), and the tail's idle sway repeated itself visibly.

**What changed** (the kit only; its README says what a scene author needs, and each painter's comment its why):
- The squirrel (squirrel.ts, palette.ts): one shading recipe (`furTones`, `furMass`) paints every mass; a pear
  body drawn 1.08 times as tall from the line of the feet (`TORSO`), haunches inside it, a wide-cheeked head whose
  cream rises over each eye and runs into a wide muzzle with fur in a V between, tall tufted ears (both showing
  at three-quarter), eyes that meet the viewer from a three-quarter head, a mouth that is one line bent each
  frame, mitten paws whose pointing finger ends on `joints().tip`, lids that close (the cheek's fur from below,
  the patch's cream from above, under a dark line); one tail art for every view, its tones steps of the fur's own
  base and a step under the body, standing behind the figure; the rim is the fur's pale tone (light.ts
  `CHAR_LIGHT.rimFur`).
- Its motion (squirrel.ts, motion.ts): `pop` and `spring` leave at rest, and `bob`, `sway` and `shake` wander
  without repeating or stalling; `lead`, `springRest`, `drift1`, `softLimit`; `hop` crouches, stretches, flies a
  parabola and gives on landing; planted feet (`plantN`, `plantF`) and a `walkTo` of whole steps, at most four a
  second, that turns into a run as its pace rises (leaning in, riding higher, its tail with it) and gives on
  arrival; each `POSE` with a line of its own, and a standing
  pose's feet on the ground while its body leans or stretches; `poseKeys` arrives eyes first, with a blink on a
  turn that `alive` knows of (`blinkIn`, `blinkAlso`); a head turn whose drawings change by a cut between two
  frames (`heldTurn`, `poseKeys`' `start`); `aimed` that draws the body back; a 0.28 s blink; a breath that
  travels chest to tail; typing that rests; `strike`'s `sink`.
- The air and the light (stage.ts, stage-gl.ts, color.ts, light.ts): in a dark air a far thing sinks into the
  night and its lights stay, dimmer by plane (`hazeAt`, `AIR_KEEPS`, `airKeeps`); by day depth alone hazes less
  (`HAZE_FAR_SUN`), so a far tower keeps a lit side; `matte` for a pale thing that is no light; `lands` for light
  that lies on what is behind it; night palettes that step back plane by plane, a `HUB` palette, and a golden
  hour whose near towers are its own aubergine.
- Structures (structures.ts): towers of racks with cabinets, fans and capped roofs that return where their bays
  are (`CylData`), a few of their lights bright and the rest a step under them, `farTone`, `paintRackWall`,
  `paintRack`, `paintHangModule`, `paintHallRing`; spires, balconies, arches and a room that take the light.
- Nature and sky (props.ts, live.ts, art.ts): broad-leaved bushes edged with leaf tips, firs, a meadow in
  clumps, clouds in ranks with a short soft foot, a flat cream moon with seas, fewer and finer stars, hills, a
  sea, pots that take the night.
- Objects (props.ts, art.ts): a monitor that lights its desk, a keyboard of keys, lamps whose light is on the
  surface and a halo out of the shade, grounded chairs, code that glows without washing out, a window glow
  (`drawWindowGlow`) that wakes a tower's own bays, conduits whose pulse has a direction (`pulseDir`).

**What decided it.** Each choice was made on renders of the same files with both kits: the five-second scene,
the cast and character sheets beside references 01 and 02, galleries of the props and structures, one test scene
under all thirteen rigs, and the 16-bit sheet. Parts redrawn nearer the references did not at first agree where
they met (a maroon tail beside an orange body, a hedge and plants gone near black, a city as bright at depth 8 as
at 5, a walk that glided): the rules above come from that. Numbers where a picture could be measured: the home
tower's lights 0.68 of luma against faces of 0.15, each tower behind dimmer (0.65, 0.65, 0.57); the hedge 0.12
(0.17 on 0.20.0); amber's tail 58.9 L* against a body of 63.2 (references 02 and 08: a tail 14 under the body;
01: about level with it).

Judges who were not told which kit was which compared the same pictures and frame strips from both, the
references beside them. They took the new kit on the world and on the body's drawing. All of them took the old
kit on the faces from the front (the redraw had ringed each eye in cream, "goggles", and shortened the ears,
where reference 01 has cream that rises over the eye and runs into the muzzle), on the walk-in ("a seated pose
that slides": the walk was right in numbers and its legs did not show at the size it is watched) and on the turn
and hop (a hop too small to read, and a ghost of two heads where the head's drawings cross-faded), and most on
the ten poses, which had come to share one torso. A reading of the code against 0.20.0 found what a scene written
for it would have met: gear sets that no longer fitted the squirrel's atlas, a tower of many narrow columns that
threw, toast that turned olive under the act looks, a window glow that vanished while a look darkened, far
lights that cost two draws each, `shake` over three times as fast at the same `freq`, a gaze that snapped after a
pose key. The kit described above answers both (bright far lights that overlap still cost two draws each). In it
a landed foot moves 0.004 units a frame in the scene's walk, a hop's head dips 37 units in its crouch and is past
half of that for twelve frames (16 units and three frames on 0.20.0) with its top where it was, no frame of the
scene's head turn draws two heads at 60, 30 or 24 frames a second, and no gear set or tower throws. Judged blind
again by others, it was taken on the turn and hop and on the poses by all, and on the faces and the walk-in by
most: one still preferred the old face from the front, where a smile's cheeks rise over the eyes, and the hop's
crouch still barely showed where the scene puts it under the turn's blink. They named two more things, changed
since: a run's tail, laid back from its root, stood off the back and read as a sack hung on the rump (it leans in
with the body now, its plume bent back), and a near tower under the golden rig kept the night's cobalt and stood
out of the light as a cold slab (`GOLDEN` has its own structure colours; `AFTERGLOW` keeps the night's). They
also found the tail's dark bands heavy; those stayed, being close to reference 02's (sampled on its tail: the
hollow 31.6 L*, the dark band 43.0, the mid band 59.0; amber's are 30.7, 42.9 and 59.7).

**Left out:** a grade in post, reflections of characters, a perspective ground, mountains and round-crowned
trees; calmer `pop` and `spring` defaults (options); a leg with a knee (the haunch is still a round mass over a
small foot, so a run reads through the body's lean and the foot's reach); a stronger soft gradient inside each
fur mass (the judges asked; the recipe keeps a gentle drift under flat planes); the cheeks of a smile from the
front, which rise over the eyes; a head turn on a clock that is off the frame grid and given no `start` (it can
still show two heads); feet that follow a change made after `alive` or `aimed`; one batch for bright far lights
that overlap (two draws each). Far towers under the golden rig are still one orange value, a near tower under the
atrium rig is a pale grey against its plum light, and the night city is dimmer than reference 05's. **Not run:**
the taste gate (SKILL.md and its references are as they were; the kit's README changed with the kit, whose
pictures were judged blind instead) and the task evals; the live preview's frame time (the five-second scene
renders about 8% slower than on 0.20.0).

## A shot's draft and its final, and a Blender kit (0.22.0, 2026-12-08)

The director saw [keep-warm](https://github.com/awesomeguy2323/keep-warm), a public 20-second short whose models,
fur, rig, animation, light and score were all made by code, Claude driving Blender's Cycles from Python, and
asked to keep making and editing videos as today, with the fast browser preview, plus an optional high-quality
Blender render when a video calls for it, without changing anything for videos that don't.

**What the study found** (measured on a Windows laptop with an RTX 5070 at 55 W and Blender 5.2.2 unless said).
keep-warm had no interactive loop: every image was Cycles, each edit rebuilt a shot's scene (58 s for one) and
rendered it again, 2 h 37 min for 480 frames on its author's fanless machine, about 6 s a frame at 1920×804 and
28 samples here. A low-resolution Cycles render of the same scene was a faithful preview of all but fine detail:
its own preview (a third of the size, 4 samples, denoised) cost 0.9 s a frame at 34 dB from the final, half the
size at 16 samples 1.5 s at 38 dB, and about 0.5 to 0.9 s a frame stayed whatever the settings (syncing the
scene, the hair's ray-tracing structure, denoising). EEVEE was no preview of that look: 16 to 19 dB, the light
through the down gone and glass frosted, for 2.4 times the speed. What carried the realism, switched off one at a
time: strand fur (36 to 87% of a frame's time), a very shallow focus, one warm light in a blue night with light
linking, a hidden light whose shadow linking let it through the skin but not the down (+32%), haze and a point
light's glow computed in the shaders on camera rays only (+2%, where sampled volumes cost +34% and looked worse),
and motion blur. `shot.ts` already ran a headless Blender program; it had no tier, made a proxy only after the
full render, matched only the current version and kept two, couldn't resume, looked at inputs only at the end,
compared exact hashes (GPU Cycles with its denoiser differed by a level on about 0.03% of pixels there), and wrote
no progress.

**What changed.** A recipe opts in with `"draft": { "size": 0.5 }`: a plain `make` renders the shot's draft and
`make --final` the final, the same frames at the same rate (`shot.ts`'s header, contract.md's "Images and
footage"). `make --final` refuses inputs whose draft wasn't on screen; a kept version of the same inputs is
published again; prune keeps the newest final and what a running render opened; a final that was ended keeps the
frames its make saw whole and its scale; in such a recipe inputs are looked at every 10 s, a change ending the
program's process tree, and a make for new inputs takes over (a recipe without tiers keeps its one look at the
end); a progress file sits beside the lock; `frame` renders one PNG; a recipe's `"check"` gives a tolerance,
each frame still held to the shot as published. `render.ts` refuses a final render
and a poster while the manifest its page read names a shot's draft, and names drafts in stills, sheets and
verify. The kit, `assets/blender/` (its README), is copied on demand: a bun launcher and a Python module for the
program (an error in a cue ends the run), and a 3-second example. blender.md, contract.md, critique.md's Delivery (step 0:
the finals before verify, the review and the render), the engine guide, the template's README and init's
AGENTS.md section say it where they already speak of shots; design.md has the choices and what was turned down.
A recipe without `"draft"` keys, records and publishes as before.

**Evidence.** The script tests (for tiers, for init's AGENTS.md and for render.ts's reading of drafts) run
without Blender. End to end with Blender 5.2.2 on the kit's example: the draft, 90 frames at 960×540
and 8 samples, in 35 s (44 s the first time, compiling the GPU's kernels); one frame in 2.3 s at the draft and
5.3 s at the final; the final, 90 frames at 1920×1080 and 64 samples, in 327 s; a final render and a poster
refused while the shot was a draft, the render and its QC clean once it was final. After a cue changed,
`--final` refused, and the draft took 35 s without building the scene again; a final ended at 30 frames was
finished by the next make rendering 61; a cue changed during a final ended it a second later, nothing published
and no Blender left. One frame rendered alone twice differed by a level on 4.1% of its pixels (so did a frame
alone against one inside a run), so the example's tolerance is 2 levels on 8%. A project made by 0.21.0 with a
Blender shot without tiers, its scripts replaced by these: the shot still current, the same manifest, the final
render byte for byte the same, and init writing the same AGENTS.md; under 0.21.0's `shot.ts`, a recipe with a
draft stopped at once, naming the update. On Blender 4.2.23, the oldest the launcher takes, the example failed
before its first frame until the module switched on the node trees 4.x doesn't make for a new material, then
rendered (its first frame after 7 minutes of compiling kernels for a newer GPU), the look a little apart from
5.2's. With a cue left out of `inputs` and changed by 4%, the tolerant `check` failed on the frame it changed;
with the cue restored, 30 frames passed, within 2 levels of the shot as published.

**A final's frames kept by what was seen, not by their times.** The review of this release found a final
that could publish what its inputs never asked for: a cue saved and put back between two looks published the
frames drawn meanwhile; frames a program copied with their source's times passed for older ones; events
written under a rejected cue reached the next final; a camera written for the frames a run was asked for was
cut short by a resume. A make now keeps a frame, with the files named by its number, only if a look that found
the inputs as the key's listed it and the next look found it unchanged, noted beside the run so a make ended at
any moment leaves only that (`shot.ts`, design.md's "Work kept"); an input written back to its bytes ends the
run alone and the rest is drawn again; a file named for no frame is the whole shot's (contract.md), and a final
made in more than one run says which it took from its last run; the kit's `blender.json` moved beside its log.
Each of those four cases is now a test: the first three published wrong pixels or files before and match a clean
render of every frame after, pixels and the files named by a frame's number alike; the fourth, a camera named for
no frame, is the last run's, as the make now says. A rule per file instead of per frame kept a frame without its
camera. The same review gave a
final the scale chosen last for its inputs (an older 1x partial had replaced a newer 2x final; a final put back
on screen counts from then), made the next
final and `clean` remove the frames of an ended final of another length, rate, size or quality, stopped a
resume while the program a dead make left won't end, judged a takeover by the inputs' names, sizes and times
(a removed input defeated it), held the review guard to the manifest when the version's record is gone (with the
1× size, `"size1x"`: twice the size at half the fraction kept a draft's pixels and passed), and wrote the 4K
master as the render's `--scale` (3 for a 720p video), in the refusal's command too. It publishes a version
only after a run of its program ends well (a program that failed after its frames were seen whole was published
by the next make without running), with that run's files for the whole shot (one a resumed run removed was
published); makes again only the frames that don't read alone (one frame cut short removed every kept frame);
keeps the scale chosen for each set of inputs (a draft of an edit undone had forgotten it); has `--force` read
the tier from the manifest when the record is gone (it made a draft); judges a manifest without a record by its
recipe in render.ts (a recipe without a draft whose own fields held a `"tier"` and a sha256 `"source"`
blocked its delivery); and has every page of a `--jobs` render play the versions the first one opened (an edit
undone left the manifest's bytes as before while a page played a draft). `check` compares pixel by pixel too,
and by how far apart the pixels are on average over 16×16 (an average of the pixels missed thin bars moved
within their cells, and faint ones passed the per-pixel edge too): the kit's final at 1080p came within 1.5 of
its shot, a glow 2% brighter 3 to 3.5 and 4% brighter 4 and more, against the bound of 3. Left out of it: rendering
a final whole when its program writes a file named for no frame (an hour of
Blender lost to each harmless save), a copy of the inputs for each run, and hashing the inputs at every look.
The review also found a make without tiers that published an input put back with other bytes of the same size and
time (status's reuse of a hash by size and time had reached the make: it is status's alone again); a recipe
edited after a draft that flipped the delivery guard (a manifest without a record is now judged by what shot.ts
wrote with it, `"size1x"` beside a sha256 `"source"`, never by the recipe); `--jobs` pages that joined
pieces of another version or another offset of a shot without a word (every page now opens the same shots, each
manifest as the first page read it); a run whose program rejected a frame and exited with an error, published
by a retry of the last frame (such a run now keeps nothing); a `camera.json` an ended run left unfinished
replacing a whole one (the files for the whole shot come only from a run that ended well); a frame's own file a
retry no longer wrote, published beside it; a JPEG cut short that ffprobe read at its size with an error (its
errors now send each frame to be read alone); one failed read of the sequence deleting every good frame (it is
read again, then the frames are kept); the scale of a final lost when its version was pruned (a final rendered
now notes it too); and a 2-pixel strip at a frame's edge failing `check` within its tolerance (every cell is a
whole 16×16 now). A further pass found a manifest saved with a byte-order mark hiding a draft from the render
(it is read as the engine reads it now, as is a "size1x" of strings no longer taken for shot.ts's); a page load
discarded for a dependency bundled meanwhile counting the shots it opened; a program's own error, ended while a
look decided to restart it, taken for the make's doing (its frames were published by the retry); an input
changed with its size and time kept refused at publishing but its frames kept for the next make (they go now);
output shot.ts refused, a link to a folder, kept for a retry that left it out; every JPEG of a final cut short
taken as the format's diagnostic; and a frame's file renamed at the end leaving the run with nothing to move.
Each is now a test that failed before the change. Treating every check of a run's output as refused output went
too far: one ffprobe read error on a finished final threw all its frames away, so a run's frames that don't read
are read once more, and failing again are kept for the next make's check, as before.

**Left out:** browser versions of the study's techniques (a light's glow in the realism kit's haze, AgX in the
engine, shaded fur ribbons with a faked inner glow), a GLB stand-in that previews a Blender shot live, and a
temporal filter for the denoiser's flicker (its flicker at final samples on fur is to be measured first).
blender.md's list of when Blender earns its place is unchanged. **Not run:** the taste gate (no skill's text
leans another way: the facts went where sessions already look) and the task evals; a draft and its final on
macOS or Linux.

## Effects under the music, a GPU's rounding, and a word rechecked in its place (0.23.0, 2026-12-10)

A narrated, scored explainer in the Nutlight style needed a dozen fixes in its own session, and its agent wrote
them up for the plugin. Each was taken only where it serves other projects.

**The effects against the music.** Its director heard the effects as "too loud and conflicting with the
background music". Measured as momentary loudness against `music-only.wav`, the effects' loudest tenth was 1 to
11 LU over the music on most lines; the mix they approved moved the effects 8.5 dB down with their balance kept
(held tones and hums further, the few the director had called good left as they were) and sits 1.5 to 7 LU under
it on every line. `mix.py build` now lists each effect
that comes over the music and for how long (a held tone stays over, a hit passes), and per line the effects as a
whole (`effects_over_music` in the report, the record and `build --json`; the music's rests left out, and an
effect at one of the plan's `hits` from the hit to a second after it); a listed line names what plays in its loudest 100 ms; an effect whose
loudest moment comes well after its onset, solved or set by hand, is noted with its lift there (the motivating
hop's landing read 0 dB); `"effects_gain_db"` moves every effect with their balance kept, and `"cluster": false`
keeps an effect from the 4.4 dB cut for one within 150 ms of another. A dub repeats each effect's gain as set
(`set_db` in the record) with the same cut and plan-wide gain, since a gain that ends up past what a plan may set
(-79 dB, cut) can't be written back. Where it lives: `mix.py`'s plan help, `docs/design.md` ("What mix.py lists
to listen to"), `references/elevenlabs.md` and `score.md`, and a Checks line in Nutlight's `music.md`. That
director's second note, to thin out continuous room sounds and keep the actions (the effects' layer came down
1.6 to 3.5 dB), went to `elevenlabs.md` as their case and a listening step, not a rule.

**Effects screening and the transcript.** Screening had rejected 70 of 106 candidates, every robot stomp as boomy
(93 to 98% of its energy under 150 Hz) and a projector's whir as hissy: a word the prompt asks for (a stomp,
rain, steam) no longer counts against a candidate, unless the prompt says no to any such word, through "and", "or"
and commas ("without rumble and hiss", "light rain without hiss", "cymbal without noise"). `stt` prints its comparison before the transcript (a console that keeps the start
of a long output kept only the transcript), and `--recheck` transcribes a clip 1.5 s either side of each
difference on its own: a whole file's transcript had dropped a soft first word after music and read a word said
earlier in place of the one said, and clips read both as written. A difference is found between its neighbours
in the clip, at the whole file's times for them (a phrase said twice was credited by its other place), a clip that hears neither reading decides
nothing, clips keep the file's channels, close ones join up to 8 s, and none is bought that would be the whole file
or for a word that could lie anywhere in a long stretch (a first word dropped after a minute of music). On Windows a narration the preview plays can't be
replaced; `tts` and `standin.py` now stop saying so and how to get out, the takes kept (0.8.2 recorded the held
`mix.wav` with its cause open).

**verify and a GPU's rounding.** 0.8.2 left out tolerating GPU rounding while that flake had a named cause. This
one had none: on a laptop GPU through ANGLE/D3D11, a full verify of a long video failed about 7 runs in 10 by
1/255 on 20 to 180 pixels, with the scenes' output, the bloom targets and every post parameter bit-identical, and
the same rounding put untouched frames in "changed since". A determinism probe off by a rounding step (at most
2/255 on 0.05% of the frame) is now rendered again both ways, up to three times, and fails if it comes back; across
runs, a frame whose hash changed by no more than that can, by each of 16×9 cells' channel sums and brightness
moments in `verify.json.cells` beside the report, is listed apart from the stretches with its time, as evidence
and not a cause; every such hash is counted, and when no other changed, that count leads the line (thumbnails of
cell means were tried first: inverted stripes, every pixel 255 off, passed them; an inverted checkerboard still
passes the moments). On
a scratch project a 9-pixel change was listed apart and a 60×60 one as a stretch; a report copied without its
cells counts every changed frame and says why. It lives in render.ts, the engine guide, `critique.md` (copy both files) and `docs/design.md`.

**Smaller.** The kit's squirrel warned of a reach that misses while a pose was still blending into it (it warns
once the reach is whole); `contract.md` has three three.js lines (coplanar faces, a flat card's depth offset per
shot, marched light that stops at what is opaque); an effect placed wholly outside the mix no longer stops the
summary.

**Left out:** a fix to the headphones of that project's own character (the plugin's kit has none); a lower default
lift for effects (a change of taste for the gate, and it would re-level every mix built so far); a `"bed"` key
for continuous sounds; a cluster cut that compares bands (an opt-out instead); solving a late-peaking effect on a
second window. ElevenLabs lowered batch speech-to-text to $0.20 an hour (2026-11-17); `STT_USD_PER_HOUR` still
says $0.22. No SKILL.md changed. **Not run:** the taste gate (no text leans a new way: the levels and the lists
are measured, and the one Nutlight line is a check), the task evals, verify on another GPU or on macOS or Linux,
and a paid `--recheck`.

## Free of any one platform: shorts, posts, and languages for every place (0.24.0, 2026-12-11)

The user asked for audara to leave a director free of any one platform: make the video, then say where it goes,
in words like "now I want to create a short from this video to post on instagram and youtube shorts", and get what
each place needs, the original left as it was. The languages (the 16-language preset, translations, subtitles,
dubbed tracks) lived in youtube-package, though only a title and thumbnails are YouTube's. `docs/design.md`
("Delivering it anywhere") holds the design.

**Languages moved to soundtrack.** `youtube.ts srt` became soundtrack's `subtitles.ts` (`youtube.ts srt` hands
its arguments on, so an older note still works), and the offer, the preset and the translation rules became
soundtrack's `references/languages.md`; youtube-package keeps a page of what is YouTube's (a language's title,
description, thumbnails, Studio's steps). A language's translation, subtitles and dubbed track now live in
`videos/<video>/languages/<code>/`, its YouTube text and thumbnails still in `youtube/<code>/`. A project from
before reads and writes where its translation is (`youtube/<code>/` holding a narration.txt and
`languages/<code>/` none), in `subtitles.ts`, `dub.py` and youtube.ts's `check` alike, so a job and its ledger
resume where they were and nothing paid is bought again; when both hold a narration.txt, `languages/` wins and
the older copy is named, with whether its text differs, and `dub.py speak` pays for nothing until one of two
different texts is gone. The video's own subtitles stay at `youtube/subtitles.<code>.srt` while
`languages/<code>/` has none, so an upload that read that file gets the new words. youtube.ts's `check` takes a
language's subtitles and track only from its one folder, and asks only for the languages its YouTube package
has: a check that pooled both folders once passed a superseded translation's subtitles, and one that counted
every translation failed a YouTube package over Spanish made for TikTok; `youtube.ts srt` keeps the video's
own subtitles there across a run that removed them (a whole-video run with nothing heard that writes `languages/`'s
copy, by default or as its `--out` through any path, removes that one too, whether `languages/` held one or not:
it was read as current again; a stretch never does, since an empty one written through a linked folder deleted a
video's only subtitles), older notes are read only for the same translation (old
notes once entered a new Spanish text), and a stretch never writes in a folder where a whole video's subtitles go, under any name or through any
link, those folders listed through their links and the destination resolved from its deepest existing folder
(a language folder that was itself a junction let a stretch delete the only subtitles, and so did a words
folder reached through one), nor under a whole video's name or beside one; an older copy that is the same file
by another path is no second copy, and a file another video's subtitles are read from, through a link either
way, is never written, rewritten or removed by a run for this one (the run stops instead), nor called deletable
by YouTube's check, which counts a hard link as a file of its own (layouts linking one video's folders into
another's deleted or replaced that video's only subtitles 898 times in 1,656 runs, and none now); then an existing
file is replaced or removed only when plainly the video's own, with no link on its path or leading to it from
anywhere in the videos' folders, a folder that can't be read stopping the run, and `--words` writes nothing in a
project video's folder (a shorts caption folder linked between videos, an unreadable folder and words nested in a
video's folder each let a run delete or misplace subtitles; over 1,962 layouts, 32 runs changed a file a link
leads to before, and none in a project now; then each video's walk follows its links to every folder they
reach, since a chain of links out of the project and back had let a run delete another video's only subtitles
(over 2,152 layouts, cc5c205 changed another video's files in 28 runs and advised a linked delete in 22, and
none now, for about 40 ms a run); then places are told apart by the file system's identity, not by names folded
alike (two folders `k` and `K`, the Kelvin sign, hid a link and a shared caption file was deleted), and the walk
looks a target up by its folders rather than against every earlier one (1,600 links took 6.6 s, now 0.44 s); then an `--out` is the video's own file only as spelled, and names in
one folder are told apart by the entry each names, not by file number (a hard-linked backup named in another
case, and a long-s name, each deleted the only upload), then only exactly as spelled, case included, since a folder that tells case
apart keeps a `Subtitles.en.srt` of its own (tests now probe the folder rather than assume Windows ignores case,
checked on Windows folders set to tell case apart), and heard.ts tells a played file by its sound first (its sha256 against the record's), by name only where the
file isn't there, the folder asked how it compares names (a stricter match missed a renamed take, a looser one
took `B.wav` for the recorded `b.wav`, and by name a hard-linked mix and look-alike names lost their timing);
each time a run took the video for silent and deleted both uploads, and after a locked file and a hard link
under two names did the same, no run that hears nothing removes a file, and a whole-video run that hears none of
the narration changes an existing file only to the same bytes: it stops and names the files for the user to
delete (only those plainly the video's); YouTube's check compares the file with `subtitles.ts --print`, byte for
byte, after a removal only when every played file was told, a rewrite guarded by cue texts and the check's own
copy of the writer's rules each had a hole (a note replaced spoken cues; a subtitle missing its "No" passed);
a dub placement that can't be read stops the run; the guard holds too where only notes would be written,
and a blank word isn't speech; check takes each language's verdict from `--print`'s exit and bytes; and
heard.ts knows the recording the words were timed on by its sha256 or refuses, tells every played file there
by its sha256 alone, and refuses where a missing or unread one could hold a word: trying each missing file in
each role first found 864 disagreements in 1,600 small projects and fixed them, but that model of the file
system drifted again (a path spelled another way, a digest a restored mix revealed, 1.1 s a call), so it was
replaced by the rule, which a 4,000-world sweep finds no case against, refusing in about 9% of them where every
restored version agreed; a missing piece that could join a word's piece refuses too, a mix record that can't
be read is never no record, word times must be numbers, and check's command always carries a quoted `--root`; two file-symlink cases
were reviewed through a simulated file system and are skipped here, where Windows makes no file links without
developer mode).
Subtitles, `snap` and YouTube's check take the words where they are heard, by one module, soundtrack's
`heard.ts` (three copies differed in every review): in the mix, only when the video plays that mix, it was made
from these words and it is the file the record made (trusting the record alone moved an SRT 4 s for a video that
played its narration directly, and kept a replaced mix's timing), and wherever it played the file they were
timed on, each voice block and the music with its own placement (a recording placed twice lost its second use, a
trimmed song kept its cut lyric, a music-only mix put a caption over silence; `mix.py` now records each block's
place in samples, since seconds rounded to the millisecond split one recording at a seam and said "Hello. Hello.");
in their own file, found among every played file, the mix included, by its digest (with none, the one the mix's
record kept for a path the words name, else that of the file there now: without it the mix's placement of that
file was lost, and renaming the take moved its cue from 0.7 to 0.2 s), then a path, then a unique
name (a music file of the same name won once, and a mix.wav beat the path the words named, and a hard link
made since outranked the path the record kept; a name two played files share is refused, since guessing put a
caption over silence);
each segment on its own (a mix segment hid the raw voice after it), through video.json's segments onto the
video's clock (a segment noted instead of mapped left a word heard at 7.2 s at 2.2), segments that continue
each other as one, compared to half a sample at 48 kHz (a split mix said "Hello. Hello.", a split whose two
offsets rounded a microsecond apart lost its first piece, and a take played raw then in its mix composed its
offsets 2 µs apart and said it twice), to the last frame the render will make (only `snap`
stopped there: 4.015 s at 30 fps ends at 4.000; a length rounded to the microsecond first lost a frame, and
`snap` takes 60 fps when video.json gives none, as the engine does). Thai's lines are 35, Netflix's Thai guide, and Khmer, Lao and
Burmese, which have none, take Thai's rule (they were treated as spaced, so a stretch of one lost its caption).
A translated sentence shows once each time the video plays it, each word where most of its share is heard
(asked of any placement, it was spread into every one, and "Hola mundo." showed over a pause; a pause put
inside a sentence said "Hola! Hola!"; parts played out of order are plays of their own, since "Red car." played
back to front showed "rojo. Coche"), and only where all of it is heard: a sentence played in part stops the
run and keeps the earlier file, unless `--as-heard` says the translation follows what is heard (spread over the
words heard, "Do not enter." with "not" cut read "Do enter." under "No entres."; YouTube's check warns about
one). Every cue is an ordered interval after clipping, joined to the one before or refused (a clipped
translation wrote one ending before it started, and `shorts.ts captions`, which dropped it, now refuses it, and
one ASS's hundredths leave with no time, read from whole milliseconds, since 0.145 s read as 14.4999 hundredths); captions are drawn as written, an SRT's formatting tags the only tags
(`x < 3 and y > 0` lost its middle). `subtitles.ts` also cuts a stretch of the video for a
short (`--from`/`--to`, timed from its start, an edge to a microsecond and `snap`'s edges printed exact, since
1.3667 brought the next sentence in, a project's rate as declared, since 29.97 taken as 30000/1001 did too,
and an edge in a pause rounded inward, since a selection between two words took in both, never to no whole frame
at the cut's rate; saying when an edge cuts a word or a sentence), writes lines for a
vertical frame (`--vertical`), follows the voice it is told (`--on original|dub`), writes WebVTT, and refuses a
"translation" that reads as another language or a `--lang` other than the one the words declare, since a
missing translation would otherwise ship as subtitles (English words once came out as `subtitles.fr.srt`).

**Two skills.** `shorts` cuts a short: the passage (offered with its first and last lines when not named, its
edges snapped to sentences and frames), recomposed at 1080x1920 for an audara video through `render.ts
--size --from --to`, or reframed shot by shot from a contact sheet for any MP4, with captions burned in, a file
per language (`en`, `es`, `es-dub`, `clean`), its record in `videos/<video>/shorts/<name>/short.json`.
`social-package` writes each place's post (YouTube Shorts, Instagram, TikTok, X, Facebook, LinkedIn, Threads,
Bluesky) with `social.ts check` counting text as each place counts it (X's weights, Bluesky's graphemes) and
checking the file against each place's own limits (a codec outside a place's documented list fails there, not
everywhere; a limit only a place's API documents fails only with `--route api`, since TikTok's 360 px minimum,
Instagram's API width and TikTok's frame-rate list failed files uploaded by hand; Threads' and Facebook's APIs
have their own, read on 2026-12-11 (Facebook's fixed rate is one fitted grid with one disturbed frame allowed, its end
on the grid too: 8 dropped in 4 s had passed, a steady 30 copied onto a finer clock had failed, and a last frame
held a second had passed; Instagram's and Threads' shapes run from 0.01:1 to 10:1), AAC Main no longer passes as AAC-LC, a MOV's
declared AAC rate is read from its `wave` box, and through those APIs `check` says what the `.api.mp4` copy will
be, 1,024 samples of its own sound longer, 21 ms at burn's 48 kHz and 64 ms for an encode at 16 kHz, since a 23
fps master's averaged 22.88 and a 5:00 one's ran 5:00.021, read from the command offered, which carries every fix
the file needs, since one kept 96 kHz sound; a lowest rate is met with no allowance but the timestamps' rounding,
since meeting it at 1000/1001 passed 22.98 fps under TikTok's 23, and a regular 23.976 against Facebook's 24 is a
warning, which Facebook's documents don't settle), and `social.ts cover` for a cover frame, the one on screen at `--at`, before the picture's end, read exactly in
ticks (a seek to 5.99 s in a 6 s file, its last frame shown from 5.967, found none; 1.5 s into a one-second
picture that starts 2 s into its file returned its last frame; 0.35 s passed a 0.35 s picture by a float), taken by its own time (a fixed seek step back took the frame
before, 0.5 ms earlier, and turned a transparent video's cover black), a stream with no presentation times read from
its decoded frames (an AVI with B-frames lost its cover, then took each frame one early), any other frame at its own time or refused (an open GOP's
leading frame gave a later one), the end exact, and cover and preview put in place together, the old ones put
back and the folders it made, one at a time, removed on failure, no others (a preview that couldn't be renamed
left a new cover; a recursive mkdir's `\\?\` path made the cleanup remove folders that were there before, and a
junction). A short's sound and picture share one clock, the first
displayed frame's: a cut that started the sound at zero once moved a tone that began 0.8 s late to the first
frame. A dub's track is taken only when `dub.py` finds it current, so one whose freshness can't be told is
refused too. No script writes over its own input, the ones it finds itself and hard links included (a dub cut
once replaced its language's 12 s track with 1 s), and a short writes nothing in a project video's folder but inside
its `shorts/`, nor in a folder it reaches through a link, nor over a file its `video.json` names, made yet or not,
nor make a folder at such a name, nor write where its links lead, made yet or not (a junction to a folder not
made yet let a run make the reserved mix a folder), every write passing one check, the folders known by their identity on disk (a dub's cut sent to `audio/mix.wav`
replaced the original's mix, as did the passage's own sound read from `out/`, a write through a junction, one
through a chain of them, and `shots` over a storyboard and poster named outside the folder). Every output is written into a new file of
the run's own, under a short name so a long one still fits, and renamed into place (a hard-linked `.part` carried a write into the original's mix, a fixed `.part`
name deleted a file the user had named so, and youtube.ts's thumbnails and social.ts's covers wrote through a link
at their own name). A frame rate is constant only when every timestamp is on its
grid (two dropped frames once passed a 1% test and froze edges between real frames), and a cut on a varying
rate takes its sound from its first frame's time, each constant frame the one on screen at its time (rounding to
the nearest, ffmpeg's default, opened a 120 fps passage made 24 on a later frame), in true time, a regular
picture's frames on their grid, its phase included, any other's as stamped (an allowance borrowed from the rate
rule moved a 50 fps file's frames on a 1/50 s clock and lost a frame 1 ms after the first, its shift wrote 499
frames of 500, and a grid counted from zero took 60 fps on a 1/75 s clock as 0 3 4 7), a packet that doesn't decode
a failure (padding the last frame hid one, written black), a regular picture on a coarse clock cut at its own rate
(30 fps on 1/40 s was cut at 40) and ending N periods after its first frame unless its packets show a hold (it lost its last frame, then a
grid end rounded to its clock first added one), the same end in `social.ts cover`, no frame from `--to`'s on (a
phase snap put it in the last slot, and a seek past an open GOP's leading frame made the cut that excluded frame),
packets with no presentation time read from the decoded frames (an AVI's cuts opened a frame early),
`snap`'s words those in the sound a cut delivers, widened to carry them or named (a one-frame range lost its only
word), the captions' edges that sound's (32 of 384 sweeps captioned a word the cut doesn't play), an inner range
of the sentences wholly inside the stretch, offered only where its sound holds them whole and nothing else (238
of 455 offered were wrong, then 594 of 726 took in a sentence an edge cut, and words overlapping, past the picture's end or half played by
an audio edit still let one in; it is now judged on the words as spoken, in the order spoken), `--fps`
refused with `--media` where it differs from the rate `cut` uses (a 24 fps reading of a 30 fps file captioned a
word its cut didn't play), a span's frames counted in ticks (two six-tick spans made 5 and 4), its sound ending at the frame
edge nearest `--to` (a click past it was heard), every step on the one picture stream `check` reads (with a second,
larger stream, `shots` showed it and `cut` the other); a file is over a top rate when its frames run ahead of a clock ticking at it by more than their
timestamps' rounding, one stray frame set aside in a picture that isn't regular, from five frames up (a steady
60.3 passed 60 with a middle frame set aside), in whole numbers on the file's clock, equality within (two
scripts computing in seconds parted at a lead of exactly the allowance), a frame a microsecond after another
the same frame counted in ticks (one tick read as 1,000,000 fps): one rule in both scripts: it replaced five
parts with allowances of their own (a burst, two seconds, the whole file, a regular file, a few gaps), which
disagreed at their edges, a 120 fps burst averaging 26 having passed X's 40, 61 fps held for two seconds 60, a
steady 60.5 and 61 passed 60 after a copy onto a finer clock, and one extra frame on a millisecond clock read as a
burst; both copies and a direct reading of the rule agreed on 1,663 synthetic timings over nine seeds once two
differences were fixed, and in whole numbers on 9,088 timings over twelve seeds. A regular picture is the one grid that fits it best in the worst case (least squares
missed a steady 60.5 by 0.004 ms). `burn --fps` holds it, its frame count rounded once and bounding the encode (an ordinary 60 to 30 fps
conversion lost a frame to `-t` and was refused). Rates and
averages come from the frames a player shows (a stream-copied cut's hidden 120 fps failed X; 73 frames over 4 s
passed TikTok's 23 as 30), a Motion JPEG or PNG-coded video's too (one cut short, and one with a 120 fps burst,
passed unread as stills; only a file read as an image is a still). A picture lasts to the end of its last frame (a variable-rate recording's stream said
2.417 s for 4, and `burn` dropped its last frame and the tone under it; a steady one's last frame held to 3 s came
out at 2 s; a short last sample is a whole frame; a held sample that isn't the last shown is repeated through
the stream's end, where `burn` once wrote 2 s of picture under 3 s of sound), and `cut` and `burn` refuse a file
with fewer frames than they said (9 of 240 were lost silently), and leave no partial file; a download cut short
is refused before anything is written, at any `--fps` (its missing last frame was filled with the one before,
and a cap of 30 wrote 24 frames), and fails both checks by one rule, a stream saying half a frame (the median
gap) past what its packets reach (counted in slots at each script's own rate, 59 of 24,963 synthetic cuts parted
them, a jittered 120 fps picture missing its last frame passing one and a steady 61 on a 1/90 s clock the
other; the one rule and an exact reading agreed on 50,040 cuts over 24 seeds), a file down to one frame
included when its container states more (a download cut to its first packet, 600 frames said, passed both); `burn` counts a steady picture as `snap` and `cut` do,
capped at its own rate too (a frame shifted 2.6 ms lost the last one). With `--media`, `snap` leaves out words
past the picture's end and cuts one across it.
`burn` writes an ordinary MP4, every sample kept; `burn --no-edit-lists` makes the `.api.mp4` copy Instagram's and
Threads' APIs take (no B-frames, picture and sound moved together by AAC's start-up delay: some 25 to 30% more
bytes on rendered graphics), since taking the delay from the sound's first 1,024 samples erased an opening click,
and `social.ts`'s repair, which reset the sound's start, moved late sound 1 s early. Both make an interlaced
source progressive, deinterlaced as stored (a rotated clip stayed combed). `burn` measures the true
peak after the AAC encode and encodes the sound again quieter while it is over -1 dBTP (a WAV at -1.5 came out
at +0.1), and holds the picture near 20 Mb/s (a noisy X copy came out at 128 Mbps), in square pixels. A talk with no script gets its words from `align.py transcribe` (faster-whisper, local, free), and
`song` aligns the corrected transcript on the same clock, gaps inside the track kept (one put a word 1 s early
before), its first frame looked for to the stream's end or the run stopped (eight packets read missed a stream
copy's first frame behind 25 hidden ones, and the words were timed from the sound, a second off), which also lists stretches with sound and no word: in a test clip Whisper dropped the closing sentence in all five
settings tried, at high confidence on the rest. `render.ts`'s resume fingerprint leaves a video's `youtube/`, `shorts/` and `posts/` out, so a post written
while a render waits costs it no pieces, unless a source names one (a scene importing a short's record reused
stale frames when the version changed) or an `import.meta.glob` in one takes a file there, its patterns read as
Vite reads them, comments blanked first (a line comment ends at any line terminator), patterns joined and
normalized as Vite joins them, a trailing `/` dropped as its matcher drops it, every folder when one can't be
read alike (a `?`, a `[`, a path out of the project, an option such as `caseSensitive` that changes what they
match), a pattern taken as written or in any case and one left out only as written, and only when plainly written
(a `//`, a `.` or `..` folder or a trailing `/` leaves nothing out, since Vite's matcher may normalize it in another
order) (a glob of every short.json
below a timeline named none; `!**/SHORT.json`, a POSIX class, a comment before the call's `(`, `/videos/./v/**`,
a `?` over a two-unit character, a comment ended by U+2028, `./**/*.json/`, `caseSensitive: false` and `!**/short.json//` each
let an edited short.json through; checked against Vite's own matcher on 26,768 calls, 1,409 missed before, none now,
and its scanner on 918 texts); `languages/` and `dub/` stay in, since a scene can import a dub's placed
words and video.json can play its track (leaving them out let a changed placement reuse stale frames).

**The evidence that decided it.** Research read on 2026-12-11 (sources in `social-package/references/platforms.md`
and `shorts/references/captions.md`): Instagram, TikTok and Threads take no caption file; YouTube takes one for a
Short but nothing documents it in the Shorts player, and it publishes its own automatic captions; X takes an SRT
only in its web composer, and refuses over 1920x1200 or 1200x1900 and 40 fps there, hence the 720x1280 30 fps copy;
over a minute with a copyright claim a Short is blocked; a 3-minute Reel is the most Instagram recommends to
non-followers. So captions are burned in everywhere by default, with the SRT kept beside. The caption box (x 120 to
780, above y 1248) is what the four apps' buttons and text leave clear on 1080x1920.

A final render plays a single audio segment only for the length video.json gives it (it read the whole file, so
sound the subtitles rightly left out was heard). X's tables of domain endings are twitter-text 3.1.0's, in their own file with its Apache 2.0 license and a NOTICE
entry.

**Left out:** a languages skill (its description would compete with soundtrack's and every delivery skill's); a
skill per platform; shorts inside code-video; posting through the places' APIs; AI reframing models. **Not run:**
the task evals (`sh-short-and-posts` and `sh-talk-mp4` need a narrated project and a filmed talk), the
taste gate (no text about the look of a video changed: the captions' look is the short's own, measured against the
apps' buttons), and anything on macOS or Linux.

## Yellow Pixel thumbnails on request (0.25.0, 2026-12-14)

The director wanted a finished thumbnail with different words, leaving ordinary requests alone.
The original drawing script showed how it made the type bold while keeping the gaps in narrow letters.
`youtube-package/scripts/yellow_pixel.py` with the same GNU Unifont reproduced every pixel at 1280×720.
The skill ships a fresh example with other words. Its art reference covers the request and later edits,
and `youtube.ts` can check a full package with the number of options requested.

No new skill or default art direction. The preset renders the specified design directly, so the check
compared pixels. The taste gate and the long task evals were not run.

## Contacts, lights and the score in a narrated explainer (0.26.0, 2026-12-14)

The director lost the music in parts of an eight-minute explainer. A later mix brought one paragraph's
median music level up from −35.6 to −31.1 LUFS. The voice check alone could miss the whole difference.
Soundtrack's `mix.py` now reports the music alone by line and locates the quietest three seconds within
it. Its score reference and Nutlight's music checks say how to compare those passages with the planned
rests. No gain, warning threshold or listening preference changed.

Repeated notes on hands inside props and arms through benches led back to three different things.
A reach put the paw's middle on the surface, the resting arm stretched with the other one, and a flat
character in a 3D set could have no room for its swing. The Nutlight kit now stretches each arm separately
and gives both arms' joints and the grip used by `hold`. Correcting a palm target once by the length and
direction of the finger still missed by up to 20 rig units in a tap test as the wrist turned. `reachTip`
solves directly to the fingertip. The kit's README and the motion check now spell out how to check
both arms against the moving surface from approach through release. Code-video's scene contract covers
clearance, haze behind a card and a crowd
that flickered as a pan changed the facing and draw order of stationary figures.

The face also changed colour in a frame when a third light displaced the second. The scene fixed it by
grouping nearby sources. The kit's optional `lightBank` does that before the Stage picks two lights. In
a three-light test, the largest channel step on the face fell from 225 to 6 out of 255 across five frames.
The cast sheet matched at both sampled times. The project's costumes and 3D sets stayed out. No change
to art direction or pacing. The checks measure the existing contact and overlap requirements.
The taste gate and long task evals were not run.

## A pause inside a word (0.26.1, 2026-12-15)

In a narrated explainer the English dub left 0.93 s of silence inside a word. The take was intact and
the transcript matched 99.8%. Of 953 cuts within recordings across 15 languages, four missed the gap
between the timed words. Each landed in 60 to 80 ms of quiet inside speech. The edge check heard quiet
there too.

`soundtrack/scripts/dub.py` now rejects those short dips away from the gap. On the same takes it found
shorter breaks inside the gap in English, French and Japanese, within 6 ms of the reviewed edits. In
German the consonant ran into the next vowel. The two sentences stay together, the second 2.31 s early.
Trying the shorter cut everywhere would have split 15 other pairs that already played together, changing
more voices and potentially costing another transcription for each.

Thirty joined sentences in nine languages already started early. Only the picture tells which need to
move, so `place` and `verify` report the offsets for review (references/dub.md). An explicit word anchor
still holds. Placement also follows one continuous recording across gain changes, allowing a sample for
rounding. The mix had 22 such regions and needed a project workaround to reach the second.
The replay used existing takes without paid transcription. No change of taste. Long task evals stayed out.

## Nutlight between the poses (0.27.0, 2026-12-15)

The director wanted the whole kit closer to the eight reference pictures and movement as fluid as an
animated explainer. In slow turns a timed cut still changed the face in a frame. A bent arm showed
its joins, a stride barely lifted the haunch and a lit panel could cover the hands that held it.

The kit in `skills/nutlight-style/assets/kit` projects the face and clothing through each turn, draws
a continuous arm and carries the weight over planted feet. Either fingertip can land on a target.
Hands can come forward of a shared prop. The Stage reuses drawings as poses change and reflects the
finished picture underfoot. The kit's README maps the new scenery and instruments to the references.

The checks follow joints between frames. In a lab shot a fingertip landed on the frame the light
changed. In a lakeside shot the low sun lit the wrong side of the cast until the rim followed it.
After releasing textures, a first upload changed a few pixels by one level. It now happens before
painting. At close range the shift from a held drawing to a moving one still showed on the fingers
and chest until they shared a pixel grid. The model city showed why either paw may need to come
in front of the glass.
Existing projects keep their own copy. The direction in the skill and its look and motion guides
stayed the same. The taste comparison and long task evals stayed out.

## Nutlight drawings in motion and at depth (0.28.0, 2026-12-18)

The director wanted the detail of the eight stills, the timing of an animated explainer and
the same drawings in a world a camera could move through. In `skills/nutlight-style/assets/kit`
the cast follows a moving mark. Close views of the first two stills led to a shorter
cheek marking and a curved reflection in the iris. The far eye narrows into the turn.
A comparison keeps both scenes playing. Measuring the
moving division showed a burst of speed early in the move followed by a long glide.
The kit can give a move that timing. Rooms, landscapes and instruments come in parts to
build other settings. A pullback to a night skyline led to individually lit courses
of slate and a leafy stem that can follow any path. Setup can install the short scenes
from the guides. `DepthStage` puts the illustrations in perspective. Turning the
squirrels into models would have changed their appearance. Walking away from the lens gets its own view. The elbow
hides the returning cuff and the two heels follow the route in either direction.
A low sun exposed an inner edge at the shoulder. Its light now tapers along the arm.
In a walk on a pier, measuring height from the wrong side buried both feet. The walk
can read the top of a support and rehearsal can compare the marks with that face.
A painted reflection missed a turning wheel. A moving reflection can now share
ripples with nearby drawings on the same water.
On the approach, a rope flickered against its fitting and nearly vanished along
the line of sight. A painted strip can now keep its width between two moving marks.
At the other end of the shot a trail of steam exposed two washes changing places
on the same plane. Their blend now follows the drawing order through the move.

In `assets/examples` a torch could cross an arm between good poses. A finger pad could enter
a moving switch while its tip stayed on the mark. The kit checks the path and can align a hand
with a moving surface. Simple bounds still call for inspecting a crossing. Close views of a
fold, a wave and a steep key press exposed joins at the wrist and scallops in the shadow.
The silhouette, shade and contact guides now follow the bend into the hand.
Updating textures cost more than painting
the cast in a busy shot. The kit shares accelerated surfaces and sizes the drawings to the shot.
The first turn in several shots still hitched. Timing the frames around it in
`bench_preview.ts` traced it to the fading iris. Its colours now fade together.
A 4K comparison exposed drift along grouped edges. The camera transform now comes before
the rounding that caused it. A hairline through a distant rail kept the shutter sampling
one frame hundreds of times. A repeating drawing now wraps across those joins.
On solid steps, one painted trim can soften the change of colour around the edge.
The action can pause on a shared grip or a switch while the
characters keep reacting.
A moving cast sheet tries six gestures and checks the contacts between frames.
Using one radio in two colours exposed a type tied to the first coat. The drawing
guide now doubles as the source for both characters on different stages.
On the 16-bit sheet a smile could shrink to a dot. Its line now follows the grid size.
The eyes on a held drawing aim from the height of the jump. Looking inside the shutter
caught a chest turning back for less than a millisecond. The rig now measures the end of
a turn from its resting pose.
The example with a closed shutter skips extra samples that gave the same file.
A slow preview edit emptied a set and could release grouped scenery twice. The player
now keeps the old drawing through the swap, even while picking a new 16-bit palette.
A stage can claim art made after a wait.
Repeating a shot with identical drawings, bloom and halation gave two colours
on a few sharp edges. At unit zoom the final pass in the code-video template's
`post.ts` now keeps the original coordinates. The lens effect and the limits in
`verify` stayed in place.
Existing projects keep their own copy. The style direction stayed the same. The live model
comparisons and long task runs stayed out.

## YouTube packages for editable Shorts (0.29.0, 2026-12-21)

The director wanted a publishing title and three options for each selected Short. Routing every Short
to a single post left the working title and one cover standing in for a package. The youtube-package
and social-package skills and init's project guidance now distinguish an editable video from a cut
or standalone file. Each requested package fills gaps around approved work at the video's own size.
The post, when requested, reuses the title and pick in its language.

A synthetic portrait package showed that the existing full YouTube check already handles native sizes
and separate titles. Plain post checks allow a missing title and skip covers. `social.ts check --full`
adds both requirements for Shorts. A truncated JPEG still decoded, so the check looks for the image's
end as well. The examples and tests use synthetic media. No live model evaluations, paid generation
or uploads were run.

## Filmed small for review, at the final's size after the yes (0.30.0, 2026-12-23)

The director of a video of a few minutes about a game built in an external engine asked for footage filmed from
something built to be made at about 720p until they approve a final render. They had asked for one shot in 4K,
"because the final video will be rendered in 4K", and every take after it was filmed and kept at 3840×2160: the
size went into the capture tools and their docs, and the next agent inherited it. No final had been approved, and
the preview showed proxies. The last two rounds took 36 recordings (10,858 frames, about 285 minutes of
recording) for a stretch of 3,877 frames, one shot filmed six times. Drafts of three of the clips at 640 px wide,
with fewer sub-frames too, took 2.9, 3.2 and 5.9 minutes against about 15, 13 and 31 to 35 at 4K. Two days
before, the agent had begun drawing at 3840×2160 and saving at 1920×1080 for cleaner edges: 52 takes whose
manifests said 1920×1080. One request was read too widely, the supersampling was the agent's own choice, and the
skills agreed with both: filming-a-build.md said "filmed now at the video's final size", devlog "filming what it
needs at its final size".

**What changed.** filming-a-build.md ("Small for review, full size for the final") has the rule, the manifest
that says a take is for review and what its final needs, and how the final's takes are filmed and compared after
the yes; critique.md's Delivery (step 0) calls for them. The manifest uses `shot.ts`'s words. `render.ts` stops a
final render and a poster on a capture's review take, whatever its size and `--scale`, and on a final under what
the render needs, a two-tier shot's 1× final in a 4K export included; `--accept <shot,...>` renders those the
director takes as they are, and every other mode names the review takes. A manifest with no `"tier"` is treated as
before. A recipe's `"draft": { "size": 1 }` is allowed, for a shot whose review take differs only by its samples.
A plain `video --draft` leaves the browser at 720 px on its short side, and the critics' and qc.py's drafts say
`--scale 1`, so what they judge is as it was (0.7.1). init's AGENTS.md carries the rule in a project that films a
build, and init says when a project's `render.ts` predates the refusal. What 0.14.3 and 0.15.0 decided stands: a
final render in 4K makes again in 4K what it can, at the final render. design.md ("Review takes") has the
choices.

**Evidence.** A small capture command of its own, a stub that draws numbered frames at the size and samples given
(`evals/tests/test_review_takes.ts`), taken through review and delivery: refused at 720p, and at the final's own
size with one sample; refused in a 4K export of a 1080p video with a 1080p final; rendered after filming again or
with `--accept`; ranges, `--only`, `--draft`, `--as-preview`, stills, sheets and verify working and naming the
takes. A frame put in from another moment stood out in the comparison's scores (0.948 beside 0.968). On an RTX
4090, 180 frames of the example took 19.5 and 19.2 s as a full-size draft and 9.2 and 9.7 s at 720p; drawing at two
thirds of the size saved the same share. A second of its final render at `--crf 0` has the same video MD5 as
0.29.0's.

**Not run or left out:** the task evals (`dl-explorer-video` now asks for this), a build in an external engine, a
draft of a heavy scene, and any paid generation. An engine scale under 1 (it saved no more, and the engine and
the scenes assume whole scales).

## Nutlight acts with the whole body, in settings that live (0.31.0, 2026-12-25)

The director found that videos in the style still had "some of that 'AI slop' feel". They asked for everything the kit
draws to come as close as it can to the eight references, for movement as smooth as the Kurzgesagt videos, and for
improvements any later session gets from the kit. Beside the references at the same size, the parts drawn one by
one held up better than what joined them. An arm lifted off a body that took no notice of it. In a setting nothing
moved unless an actor touched it. Trees, clouds and hedges were built from lobes of one size, each with its own light.

On the 26th they compared the two kits side by side and asked for more. The squirrel turned into a different animal on
his way round, more so than before. From the side he had looked better in 0.30.0, and so had the Moon rover and the
colours of every scene. The scenes took longer to open while showing about as much.

**What changed.** All of it is in `skills/nutlight-style/assets/kit`, apart from the few lines that let the engine start
its shaders early. design.md has the reasons ("The body leads and the loose parts follow", "Acts overlap", "A setting
moves without being asked", "A richer picture still opens quickly", "A hard edge is paid for many times over", "Painted
in the order the references are painted", "As much colour as before", "A place is made of what someone keeps in it", "A
load is one thing to ask for", "A face reads from any side", "One squirrel, all the way round", "What the kit can see,
it says", "A name doesn't say how a thing looks").
- The squirrels (`squirrel.ts`). One face holds at every angle, and the front view turns on into profile with the whole
  body, what it wears and what it carries, without a cut (`turnTo`, `fromSide`, `morph.ts`). The body in profile has
  the sweep it had in 0.30.0. The spine bends in a lean, the head follows the eyes, and a gesture, a wave, a long reach
  and a walk seen head-on take the weight with them. The tail's curl bends on its own. `perform` gives a whole act its
  follow-through, and `drag` does it for a lamp or a ribbon. The view from behind is redrawn. Every expression reads in
  three quarters and in profile, and `tired` and `strained` are new. `carry` puts a load in both arms, in any view,
  still or walking, and from the front only the paws come round its edges, so what is drawn on it can be read. A hand
  goes straight from one mark to the next (`hands.ts`). Acts can be laid over one another, and whatever starts, ends
  or gives way does it without a jump.
- The settings, redrawn from 03–08: open country (`nature.ts`, `peaks.ts`, `shrubs.ts`), city towers (`towers.ts`) and
  a waterfront with lived-in terraces, ferries and searchlights (`vista.ts`), the computing hall (`hall.ts`) with a
  wall of books for an archive, rooms with what people keep and read in them (`room.ts`), a square of stone
  (`stone.ts`), the Moon base with a rover that has its old shape and a driver (`rover.ts`), planets with weather, the
  Earth's coastlines (`earth.ts`) and nebulas (`nebula.ts`).
- What moves by itself. `stir.ts` is one wind for both stages, and `valley` a lake view whose clouds and sun path
  move. `aloft.ts` has birds and petals. `hover` floats a camera at rest, for a scene that asks for it.
- What it costs. A page's shaders compile side by side while the scene paints, the preview shows the picture before it
  rehearses, and what repeats is painted once and stamped (`stamps.ts`). A final frame settles after fewer pictures:
  `edges.ts` smooths the edges of blocks and of what stands on a floor, and pictures too close in time to tell a pose
  apart share the drawing of it.
- Drawings at an angle to each other in the depth stage are sorted by where they overlap in the picture, so a ladder no
  longer blanks out part of the shelves it leans on.
- Paint drawn far above its baked size is read smoothly (`stage-gl.ts`). `bakeFit` finds the box of a prop by itself.
- What a first scene trips over. `Stage.begin` empties the frame to the sky colour, and the console names an edge no
  layer covers or a bake that came out empty. A view with its own air takes no second haze. Meadows, hills and lakes
  have colours of their own under `morning`, `dusk` and `ember`. A rehearsal names every kind of fault it finds in
  every actor, and not only the first. The guide opens with "Ready-made" and seven pages of pictures, everything the
  kit draws under its name (`kit-sheet.ts`).
- The examples and the two starter scenes in the guides use all of this, so a session that copies one has it from
  the start.

**Evidence.** Each painter was put beside its reference at the same scale and redrawn until the difference was one of
subject. After the second look each was also put beside its older self, since 0.30.0 had been the better of the two
where the director said so. The same scenes rendered with both kits are in the pull request, one of them a new set built
after 05. A session with the skills and no sight of this work was asked in one sentence for a scene that shows what a
cache is. In about twelve minutes it had eight seconds in the style, one squirrel acting the idea out, and `verify`
passed. The frames held up where they used the kit's painters and looked thin where it had painted its own meadow, path
and tree. Of the eight things it said had cost it time, six were changed in the kit and two in the guide.

A second session came after those changes, on how a search engine finds a page so fast. It took about 22 minutes, with
a set of its own in a gallery, two squirrels acting and `verify` passed. What had helped most were the ready-made walls
and the functions for acting. It named eighteen things that had held it up. The first was working out where to stand
for a hand to reach. Seeing what the painters paint had taken a project of its own. The page in its last seconds showed
the paws jump from behind it to before it, which led to the way a load is held now. Twelve of the eighteen are answered
in the kit and its guide, and three in part.

What the eye takes for a glitch was searched for, down to a millionth of a move. Of 480 grips and touches drawn in
every view, 94 had something that changed at once in 0.30.0. One is left, a faint edge in a fade. No pickup, lift or
turn into profile has one, in any outfit. `verify` caught the frame before leaving a trace twice: the wind was laid out
round the camera of the last frame, and the sky layer of a lake view ended in a half clear row at the horizon. It can't
see into what `perform` remembers, as one page keeps its first answer, so the console says when an act reads what
another has moved. A render of every example with the cut sides of its paintings marked in magenta found two laptops
without the top of their lids, both from before this change.

`alive` gives a squirrel glances and blinks of his own. In 0.30.0 a look that the scene directed stopped one from one
frame to the next in 139 of 400 tries. They fade now, and a turn says beforehand when it will blink.

That was one case of a wider fault. A scene lays acts over one another, a hand that sets off in a turn or a cheer over
a press, and several such pairs could jump, each in its own way. So acts were stacked at random, two to six deep, and
searched for a joint that is somewhere else an instant later. Of 11,620 stacks six still have one. Most of those take
what no scene sets out to do: a slope laid over a slope, a mark inside his own shoulder, a turn changed after the hand
was placed. Of 1,877 hands that set off for a mark in reach while he turns, one has a jump, two units at an elbow, and
none goes through the surface it comes to. None of 1,344 turns with a load loses it.

On an RTX 5070 Laptop, nine scenes took 1.5 to 3.4 seconds to open in a new browser with 0.30.0 and take 1.2 to 1.9. A
reload took 0.4 to 2.1 seconds and takes 0.4 to 1.2, the same for the starter and the library and shorter for the
other seven. Playback keeps up with the display in both, at about 170 frames a second.

The final render was timed last, and it had grown without anyone noticing. A frame of the library averaged three times
the pictures it had in 0.30.0, since what had been added to it stood on the floor with hard edges. With those smoothed,
two seconds of each of twelve scenes average 23% fewer pictures than in 0.30.0, and all twelve render in 150 seconds,
where it was 164. None takes longer. One clip made for the comparison does, 20 seconds in place of 14. Two squirrels
fill its frame and turn without a pause, and every step into profile is painted, where 0.30.0 cut to another drawing.

**Not run or left out.** The task evals, and the taste gate, since no text about taste changed. Systems other than
Windows, and GPUs other than the two of one laptop. From the second session's list: a silent video in the engine's
guide, smaller Look and Cast steps for one short scene, plainer words in one of `verify`'s notices, and a drawer that
opens.

Turned down: a wind-up before each gesture, a simulation carried from frame to frame, and a camera that never rests as
a rule. A project's kit is its own copy, so finished videos stay as they were.

## Critic rounds run only on request (0.32.0, 2026-12-29)

**What prompted it.** The director asked for no critic rounds unless they ask, and for the full workflow, as it was,
when they do. Until now every build past half a minute got a full-cut critic and a verification, and longer pieces a
storyboard and a scene round too. Another full-cut round ran before the final render of any picture changed since. A
large follow-up (new scenes, a new ending) counted as a build by the text, and could bring rounds of its own. Plain
frame notes never did (0.8.1). A round takes minutes, and the director would rather rely on the agent's own checks.

**What changed.** `critique.md`, "The critic": critics run only when the director asks, in the message, in STYLE.md's
Decisions or in the treatment. A request asks for someone other than the agent to look. It covers the work it came with
until that is delivered, the review before its render included, and not what they ask for next. Asking for care, for the
best or for a review of the whole video is not one: the agent does that review itself. Without a request, the
agent reviews its own build: `verify`, a draft of the whole at full size read with `qc.py`, the sheets, and a reply
that says no critic reviewed it. With one, the cadence, the ledger and the four prompts are what they were: the prompts
didn't change by a byte. The same holds in nutlight-style, and for a thumbnail's critic in youtube-package. A native
reader of a translation or a dub stays, as it checks a language and not the work's taste.

**Evidence.** A planning question on fourteen situations, answered by Sonnet 5.6 with the old text and the new, and by
Codex with the new. With the old text twelve of them started critics. With the new, the seven without a request start
none and the seven with one start theirs. The question found a fault in the first wording: critics asked for with a
build, notes made since, then "render it" skipped the review before the render, which now has its own sentence. A second
fault came from review: "review the whole video" still brought critics, as the old text had taken it for asking for one.
Then the same 35-second explainer was asked for twice in Claude Code. Without a request it started no agent, ran its
own checks and said that no critic had reviewed it. With "Run your critics on it" it ran a full-cut critic, made the
fixes, and had a fresh one verify them, with the ledger and files of before.

**Not run or left out.** The task evals, whose cases say now what each expects of critics, with a new one that asks for
them (`cv-critics-on-request`). The taste gate, since the cadence changed and no text about taste did. Whether videos
come out worse without the rounds is the director's to judge: nothing here measured it.

Turned down: a flag or a setting in the plugin, since the director's words are enough and any harness can carry them,
and fewer rounds when asked, since they asked for the workflow whole.

## A dub is a performance (0.33.0, 2026-12-29)

**What prompted it.** The director's dubs came back good and still needed a second pass. A line named a 3D model before
it appeared, a short opening sounded translated, a character finished early and went on moving its mouth in silence.
Asking the agent to act the part, adapt the words and make better takes fixed each one. The director asked for that to
be the first delivery, in every language, without having to ask.

**What the dubs already made showed.** Fifteen dubs of an 8-minute narrated explainer had passed every check with no
open issue and transcripts of 98 to 99.6%. Yet between 1 and 20 of their 35 lines, depending on the language, stopped
more than a second before the original, one by six seconds. The translations had been written tight, to fit, as the
text asked. Nothing in the tool or the guidance looked at the result beside the picture, and one text served as both the
translation and the dub's script, so every adaptation also changed the subtitles over the original voice.

**What changed.** `dub.md` opens with "The performance": see the original first, let what is on screen decide how
tightly the words are held, adapt, direct, see the dub play before it is transcribed, and say what was judged and how.
`dub.py look` draws the frames over both voices on one clock and lists where they part. `dub/<code>/dub.txt` holds the
dub's words where they leave the translation. An anchor can wait for a moment of the picture (`@83.4`). Takes come back
compared, and an optional take or rewrite is refused, with nothing stopped, when it would leave too little to check the
track. The voice test is paid once: when a language is whole in its voice, the tested paragraph is rewritten like any
other (it is the hardest, so the likeliest to be directed again). `verify` says when the subtitles aren't the placed voice's. A project with none of these files is placed as
before: four languages of that explainer came out the same to the sample.

**Evidence.** The same prompt ran with the old skill and the new one, on the mock's voice, in Claude Code (two models)
and once in Codex. Fresh judges, one model, saw both dubs against the picture, unlabeled and in both orders, and said
which they would publish. On a made scene (a host in view, a pause, a reveal, a cut inside a line; Spanish and German)
and on a minute of the explainer (nobody in view; English and German) the new text took 35 votes of 48, and 14 of the
16 the judges called clear. With the voice as fast as the real one had been, a line of the old text left up to 3.8 s of
the picture talking to nobody; the new text's longest gap there was 1.4 s. The old text's votes were about wording: a
phrase padded to fill a third of a second, a build carried over from the original, a count turned into nouns to fit.
Two sentences of "The performance" answer those (read the script without the original beside it; a small gap costs less
than a line nobody would say). Better takes cost more, inside the approved cap: 17 to 29% more credits on the made
scene in Claude Code, twice as many in Codex.

The evals' ElevenLabs mock had to be mended first. It answered every transcription with all it had said since it
started, so the second language of any session failed its voice test. It now transcribes the audio it is sent.

**Not run or left out.** No paid voice was generated for this, so how a directed take sounds is still for an ear. The
mock's voice is tones: it shows words and times, not acting. The other task evals.

Turned down: predicting a line's length from its text (about 10% off on those dubs, and wrong about half the short
lines), stretching a voice to fill its time, a share of the original's speech a dub has to cover, raising an early end as
an open issue (an agent would obey it, and an early end can be right), and several voices in `dub.py`, which stays the
director's call on how a cap holds.
