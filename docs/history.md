# audara-studio: history

How audara-studio got to where it is, in order: the plan's acceptance criteria and research
(2026-10-02), what the first build checked and where it went differently, and each round since, with
what was measured and what changed. Entries are added at the end and not rewritten. How it works now:
[design.md](design.md).

Contents
- Definition of done (the plan)
- Similar work to read first (the plan)
- Lessons from motion-video-kit (the plan)
- Lessons from Hamza Khalid's Opus 5.5 course (the plan)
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

## Definition of done

- One command (`init`) adds the template to a new project, and its preview plays the example video over a
  generated demo track.
- In both Claude Code and Codex, the skills trigger on a plain request ("make a 30-second video for this
  song") and produce the test videos ("What the build checked").
- Both skills follow "Writing the skills" (design.md): they pass `skills-ref validate`, their trigger and task evals
  pass in both tools, and the creative-range eval shows they don't narrow what the model makes.
- `render.ts verify` passes, including the determinism check, and `qc.py` reports on the final MP4s.
- Without an ElevenLabs key, everything except audio generation still works.
- A later session in a project made with audara, asked for a small change ("make the intro slower"), follows
  the project's conventions without anyone naming a skill.
- The plugin installs from https://github.com/oprogramadorreal/audara-studio in both Claude Code and Codex.
- The README stays short: what it is, install, first video.

## Similar work to read first

- [hculap/skill-motion-graphic](https://github.com/hculap/skill-motion-graphic): small and new, closely
  related. A canvas engine where each frame is a function of time, sub-frame blur, a review loop that
  scores 7 criteria, shipped as a Claude Code plugin.
- [iart-ai/webgl-animation-skills](https://github.com/iart-ai/webgl-animation-skills): GLSL and three.js
  skills that could sit alongside audara-studio.
- [elevenlabs/skills](https://github.com/elevenlabs/skills): ElevenLabs' official skills, for what
  `soundtrack` leaves out.
- [echris6/motion-video-kit](https://github.com/echris6/motion-video-kit): read in full; what to take from it
  is in "Lessons from motion-video-kit".
- Not reviewed, from Hamza Khalid's article: [JohnHeibel/PDoomVideo](https://github.com/JohnHeibel/PDoomVideo)
  (another P(doom) video, p5.js), [JohnHeibel/ClaudeAnimationBase](https://github.com/JohnHeibel/ClaudeAnimationBase)
  (a starter), [buildwithhanif/claude-animation-skill](https://github.com/buildwithhanif/claude-animation-skill),
  [WinterArc21/Battle-of-Austerlitz-Film](https://github.com/WinterArc21/Battle-of-Austerlitz-Film) (long
  form), [athemeroy/awesome-opus-5-5-videos](https://github.com/athemeroy/awesome-opus-5-5-videos) (prompts),
  [guanmo-ai/awesome-ai-motion](https://github.com/guanmo-ai/awesome-ai-motion) (a list).

## Lessons from motion-video-kit

[echris6/motion-video-kit](https://github.com/echris6/motion-video-kit) (MIT, September 2026) is one skill,
`business-motion-film`, for 15–40 s commercials made with HyperFrames + GSAP, some three.js, AI-generated
footage and library audio. It is mostly a knowledge pack: about 1,000 lines in 11 reference docs, 7 small
ffmpeg/Python scripts and 2 templates, written from two client projects and about 70 critic rounds.

It has no engine of its own. It renders with HyperFrames, and its motion blur is the same sub-frame
accumulation we have, without the adaptive sampling. Its review process and its audio rules are stronger
than what we had planned, and those are what to take. Nothing here changes the core.

### Worth taking

1. **The critic protocol** (`references/gauntlet.md`, `references/critic-prompts.md`). It sharpens the critic
   we already planned:
   - **A fresh critic every round.** It gets only the render, the treatment and the user's own words, never
     the builder's reasoning or its list of fixes.
   - **The critic picks its own frames.** With our engine that means `render.ts sheet`, with `--cuts` and
     times it chooses, plus dense frames around every cut. The builder can't show only the good ones.
   - **Verification rounds.** The next round is a new critic that marks each earlier finding FIXED, PARTLY
     or STILL PRESENT, looks for regressions, and ends with SHIP or ONE MORE PASS.
   - **A stop rule:** stop at the bar, or when what's left is cosmetic, not after a set number of rounds.
   - **A short ledger:** round, top findings, changes, measured result.

   Adapt their four prompts (storyboard, component, full cut, verification) into `critique.md`. Keep it
   proportional: one round when a scene is done and one per full cut, not one after every edit. They needed
   about 70 rounds for 40 s. The user's preview stays the main loop.
2. **Measured checks**, which turn taste arguments into numbers (`references/quality-bar.md`,
   `scripts/frozen-time.sh`, `scripts/loudness.sh`):
   - **Frozen time:** the total seconds where the frame barely changes, and the longest hold.
   - **Near-black frames** at transitions.
   - **Loudness:** integrated, range, true peak, and short-term per second.
   - **Determinism:** the same frame, rendered after seeking from before it and from after it, must give
     identical pixels. pdoom-video's `verify` renders frames at every word and cut but never compares them,
     and this is the one check that guards the f(t) rule directly.

   They are reports, not gates: a music video can hold still on purpose. The first three run on any MP4, so
   they also work on HyperFrames output.
3. **Motion craft**, for a new `motion.md` reference (`references/motion-grammar.md`,
   `references/product-hero-realism.md`):
   - **Starting from rest.** An ease that starts at full speed (`outExpo`) is right for a snap on a cut or a
     hit, but makes a one-frame pop when something starts moving from rest mid-shot. Start those with
     `smootherstep`, which is already in `util.ts`.
   - **Motion through several keys.** Use a monotone cubic (Fritsch–Carlson). pdoom-video's `keys()`
     (`app/src/engine/util.ts:128`) eases each segment separately, so a move through several keys slows to a
     stop at every key; their attempt to smooth keys with a smoothstep caused a mid-swing hiccup. Add a small
     `smoothKeys()` next to `keys()`, and check the speed per frame: it should peak once.
   - **Real motion.** To make something move like a real object, measure the reference frame by frame
     (extract it at 30 fps and write keys) instead of guessing.
   - **Cuts.** An object carried across a cut gets its pose from one shared function that both scenes
     call, and the cut is checked with a frame difference. pdoom-video's `_motifs.ts` already shares how
     the spark is drawn, so it looks the same in every scene; sharing its pose is the next step.
   - **Grammar:** one persistent actor across scenes (pdoom-video's spark is exactly that), the foreground
     as the transition, every action producing a visible result, frame 0 a finished composition.

   Their pacing numbers (no hold over 0.6 s, the subject filling 60–85% of the frame) are for commercials.
   They can be an optional preset in the treatment, not a default: pdoom-video's treatment asks for negative
   space and holds.
4. **The storyboard table** (their `SKILL.md`, step 3): time, what the viewer sees, the beat's job, and the
   transition out, including what carries over. Add that last column to `treatment-template.md`, plus a field
   for what must never be claimed. Have a critic read the storyboard before building, when changes are
   cheapest.
5. **Audio rules** for `soundtrack`, learned from client rejections (`references/audio.md`,
   `scripts/solve-sfx-gains.py`, `scripts/sfx-candidates.py`). They go into `references/elevenlabs.md` and
   `mix.py`:
   - **Generated music.** One plan section per scene group, with exact durations that add up to the video
     (merge sections shorter than about 3 s). Ask for no long intro and a resolved final chord with a natural
     ring-out. Check each take's short-term loudness and reject near-silent intros, dips under key scenes and
     early decay. No brand or artist names in prompts. Offer 2–3 options at the same loudness, so the user
     compares music, not volume. A human-made library track can still beat a generated one.
   - **Sound effects.** Few and clean: a soft whoosh on real transitions, small sounds only on real actions.
     Generate several candidates and screen them by analysis before anyone listens: too much energy below
     150 Hz reads as a boom, too much above 6 kHz as hiss. Place each effect by its measured onset, not its
     file start (a 33 ms lead-in made every hit two frames late). Set each level inside the effect's own
     frequency band against the music, with a cap on the 2–8 kHz lift.
   - **Mix.** About −14 LUFS for punchy pieces and −16 for calm ones, true peak at or below −1 dBFS. Always
     write a music-only version next to the mix, to find which layer a complaint is about. Change one thing
     per round and name it by timestamp.
6. **Show the work.** Each delivery comes with contact sheets, measured numbers, critic verdicts and a poster
   frame. Plan visibly, then build without asking approval for every step; spending money is the exception.

### Leave out

- **The business playbook** (verticals, prices, pilot offers) and **the notes on 28 launch films**: out of
  scope for a general video tool.
- **The HyperFrames lab page and GSAP template**: our engine has its own isolation (`--only`, the preview's
  scene loop).
- **`scripts/offline-mix.py` as a file**: it has one film's constants baked in (a 40 s length, a drop at
  14.0–17.1 s, a ring-out at 37.2 s). Take its per-event level solver, not the file.
- **Bash scripts**: write the same ffmpeg calls as uv scripts, which run on Windows without Git Bash.
- **AI footage generation**: their notes confirm what we decided (warped geometry, 720p/24 fps, half the
  clips unused).

Their repo is MIT: credit it where `critique.md`, `motion.md` or `mix.py` adapt its text or algorithms.

## Lessons from Hamza Khalid's Opus 5.5 course

[The article](https://x.com/humzaakhalid/status/2105203643758895454) ("How to create motion graphics with
Claude Opus 5.5 (Full Course)", X, 2026-09-30) sets up a "motion studio" folder for brand films. Only its
first half is public: the brand brief, the `CLAUDE.md`, the exact prompt and the fixes are in a paid
newsletter, so this covers the public half.

Its thesis matches this design: "the prompt is 10% of the result, and the setup is the other 90%." A viral
one-shot prompt, run as-is, gave a floating head and unreadable text, because Claude "had no brand, no
references and no rules to work from, so it filled the gaps with guesses."

### Worth taking

- **No scene before a brief.** The skill's first step turns what the user has (a picture of the brand, a
  product URL, a song, a script) into the treatment, sized to the piece, and asks only for what's missing.
  The palette and type come from the picture or the site. Rules come from `contract.md`, and references
  from the next point.
- **Examples, not just rules.** "A model working from memory alone reaches for the most average animation it
  has seen." The article clones eight example repos into the folder. We need less: `glsl-cookbook.md` links
  each technique to the pdoom-video scene that does it, on GitHub at the upstream commit `bdbad53` of
  mexicat/pdoom-video, where all five exist:
  - engraving hatching on a raymarched form: `shoggoth-glsl.ts`;
  - instanced 3D: `stack.ts`;
  - a terrain mesh: `loss.ts`;
  - kinetic type: `hook.ts`;
  - paper and stamps: `bureau.ts`.

  They are written against the same engine API, so their patterns carry over even where the template's
  paths differ.
- **Check the prerequisites first.** The article's setup prompt checks for Node 22+, git and ffmpeg before
  anything else, then lists each repo with one line on what it's for. `init` does the same for bun, Chrome,
  ffmpeg and uv, and says how to install whatever is missing.
- **Exact install lines** for the alternatives, for `backends.md`: `npx skills add remotion-dev/skills`, and
  `claude plugin marketplace add heygen-com/hyperframes` followed by
  `claude plugin install hyperframes@hyperframes`.

### Leave out

- **Cloning eight repos into every project:** heavy, and mostly other people's engines. The pinned example
  links do the job.
- **Its model comparison and the paid newsletter material.**

Its repos are listed under "Similar work" as not reviewed. One of them, JohnHeibel/PDoomVideo, is another
P(doom) video made with Opus 5.5 (p5.js with a watercolour brush), reportedly built with the same pattern: a
brief, parallel subagents, headless Chrome and ffmpeg.

## What the build checked

Every check ran on Windows 11, in fresh headless sessions (`claude -p`, `codex exec`), with the skills
linked into a scratch folder as project skills or installed as the plugin. The harness and the cases are
in `evals/`; their results stay out of the repo.

- **Format.** Both SKILL.md files pass three validators: `skills-ref` (the Agent Skills spec), Codex's
  `quick_validate.py` and Anthropic's. They stay under 8,000 bytes, so neither tool truncates them.
- **Triggering.** Twenty queries per skill, ten that should load it and ten near-misses written to be
  hard (a podcast edit, an app that calls a speech API, a GIF of a UI). Claude Opus, Claude Sonnet and
  Codex's default model: 20/20 each, for both skills. Codex opens a skill to decide whether it applies, so
  for Codex a near-miss passes when the skill was not used (its scripts never ran); it read code-video on
  43% of the near-misses and used it on none.
- **Tasks.** Nine multi-turn cases written from what went wrong in twelve runs without the skills: a title
  card, a brief for a song video, a vertical explainer, a later session asked for a small change (with
  and without the skills installed, and with an unrelated app holding Vite's default port), a
  creative-range loop, beats as JSON, a voiceover and a music cue without a key, and a voiceover that must
  ask before spending (against a mock of the ElevenLabs API, so nothing is billed). One grader per run
  checks each assertion with measurements (ffprobe, `verify`, `qc.py`, ground-truth beats and lyrics,
  loudness), not the transcript.
  - Round 1: Claude 84% of assertions, Codex 55%. Five of six new-video runs built and rendered the whole
    video before the director saw a plan.
  - Round 2, after the fixes below: Claude Opus 89%, Claude Sonnet 80%, Codex 84%; every new-video run
    stopped at the brief, every spending and no-key check passed (36 of 36), and every later session,
    with or without the skills installed, linked its own preview past the decoy.
  - Round 3, on the cases this round's changes touched (the title card, the no-key voiceover and the later
    session, in both tools): 87% of assertions, against 78% in round 2 and 53% in round 1 on the same
    cases. The preview served every project through its last turn, the example kept its own palette, no
    final render ran before "Render it.", both voiceovers used `standin.py`, and both later sessions said
    which reading of the note they took and offered the other. What still missed: briefs over their
    word budget, and a stand-in hand-off without its license line and cache paths; the skill text was
    tightened for both afterwards, without another round.
- **Creative range.** The same request ("a 10 second loop for my late night jazz stream") ten times, five
  with the skills and five without, contact sheets judged by three blind judges who didn't know which set
  was which. All three found the set with the skills more varied (5, 4, 5 against 3, 3, 4 out of 10), less
  generic and better made, and the set without them plainer. Codex alone kept converging, with or without
  the skills, on a turning record with ivory type and a brass accent; after "the genre's emblem as the
  whole idea" joined the style template's Avoid list, its next two runs chose smoked glass and velvet.
- **The engine.** `render.ts verify` passes on the example and on every video the tests made, determinism
  included (the same frame reached by different seeks is pixel-identical), and `qc.py` reports on every
  final MP4.
- **Test videos.** Four 25-31 s videos, each in Claude Code and in Codex, directed through the preview by
  the user: a narrated explainer in Portuguese with an ElevenLabs voice and generated music, and a lyric
  video cut to the user's own song. The director's notes (a slower voice, a bigger label, more motion in
  a still stretch) went through the preview, and new sessions in those projects, asked for a change
  without naming a skill, found the conventions and answered with a link to the moment that changed.
  The narrated videos cost 2,392 ElevenLabs credits in all.
- **Install.** The plugin installs from GitHub in Claude Code (`/plugin marketplace add`, then
  `/plugin install audara-studio@audara-studio`) and in Codex (`codex plugin marketplace add`, then
  `codex plugin add`), and `npx skills add` finds both skills. While the repository was private, Codex
  and npx needed its SSH URL: over HTTPS, git waited for a credential prompt.
- **No key.** Everything except generating audio works without an ElevenLabs key: the scripts estimate
  what generation would cost and exit 3, and the free paths are a script away (the user's recording,
  `standin.py`'s local voice, synthesized music gridded with `beats.py grid`, a silent placeholder).

## Built differently from the plan, and why

- **The approval stop was a fixed rule (until round 4).** The plan made "show the brief, then build" one step of the
  session, and everything outside the fixed rules is a default the model may override with a reason. In
  the first task evals, five of six new-video runs built and rendered before the director saw a plan:
  Claude wrote "since this session couldn't wait for a reply", and Codex cited its own rule to finish
  authorized work (its question tool also returned "accepted" before anyone answered). Asking for a
  video now authorized its brief, not its build, and the render waited for the director's own word. Round 4
  keeps the brief shown first but builds on, and ends the first build with its MP4 (see "Round 4").
- **Replies list what they deliver.** "Show all of it" lost to the tools' terse final messages: a render
  reply came back as one MP4 link. The render step and the soundtrack's "show the work" name what every
  last reply carries (the files, the sheets, qc.py's numbers, a link to each unmarked hold).
- **A preview command.** The plan had the agent run `bunx vite` and read the address it prints. Port 5173
  is Vite's default, so another app often holds it (one later session linked an unrelated site), and a
  headless session stops its background shells when its turn ends, so every link died with the turn.
  `render.ts link` asks every port for `/__audara` and prints the one that serves this project, and
  `render.ts preview` starts the project's own Vite as a detached process that outlives the turn. On
  Windows it first marks its own handles non-inheritable: otherwise Vite kept the caller's output pipe,
  and Codex waited for a command that had already finished.
- **Renders are waited for.** A full render takes minutes, often past a tool's time limit for one
  command, and one left running in the background died when the turn ended. The render step now says to
  keep the turn open until it ends.
- **The example keeps its own palette.** It used the project palette's test-card names, so a project's
  real palette broke its type check, and agents tried to delete it (blocked by permission prompts) or
  kept the old names as aliases. It now has its own palette module.
- **The preview doesn't watch the cache.** In a sandbox the skills put uv's cache in `.audara-cache/`;
  Vite's watcher held its files open and uv's renames failed.
- **beats.py tracks with Beat This!, not librosa.** The plan started from librosa on the mix. Beat This!
  (MIT), a neural beat and downbeat tracker, runs on CPU in its own environment; with a grid fitted to
  its beats it put all 345 beats of the test song within 17 ms of the ground truth and every downbeat on
  the right bar. librosa stays as `--tracker librosa`, an analysis with no model download. Song windows
  snap to whole bars unless `--exact`, since an agent kept a half-bar cut "to keep exactly 30 s" despite
  the warning, and each window writes its own click track for the brief.
- **align.py runs on CPU anywhere.** pdoom-video's aligner used mlx-whisper, which only runs on Apple
  Silicon: align.py uses Demucs for the vocals, a CTC aligner for the words and faster-whisper only to
  cross-check them, in their own environment, with the models in the user cache.
- **A stand-in voice script.** The plan named a local open-source voice as a free path; without a script,
  two runs each wrote a Kokoro generator by hand, hit a Rust build or Windows' path limit, and levelled
  the voice wrongly. `standin.py` makes one the way `eleven.py tts` makes narration.
- **mix.py's measurements were rebuilt.** Its hit onset, the largest jump of the mono level, read bass
  zero crossings and stereo cancellation as attacks (20.271 s for a hit at 20.000); it now sums the
  channels' power, and it reports the build into each hit.
- **The template's palette is a test card.** The plan asked for an example "in a neutral look so it
  anchors no style". Grey with a cyan and a magenta reads as a placeholder, and `verify` warns while a
  real video still uses it, so no project inherits a look nobody chose.
- **The evals have their own harness.** skill-creator's trigger loop and `claude plugin eval` need a shell
  that native Windows doesn't give them, so `evals/harness/` runs the queries and the
  multi-turn cases directly, with a decoy app on Vite's default port, a record of every live preview, a
  copy of Codex's session files and a mock of ElevenLabs that looks like a real account, and cleans what
  the runs leave in the tools' own settings. Its runs keep computer-use and browser plugins off in both tools:
  in one round a Codex run's computer-use plugin drove the user's real browser to look at a preview.
- **Two marketplace files for Codex.** Besides the root `plugin.json` (Agent Plugins 1.0, with Codex's
  fields under `extensions.com.openai`), Codex reads its marketplace from `.agents/plugins/marketplace.json`.

## Round 4: direction first, and taste when it's left open (2026-10-04)

Four videos made with short casual prompts on 2026-10-03 (a narrated git explainer and a lyric video for the
chorus of the user's song, each in Claude Code and in Codex, on commit `5f73a08`) came out competent at best:
the explainers clear but simple, the lyric videos weak. The user's prompts asked for nothing plain. What the
videos, the transcripts and four runs of the same prompts without the skills showed:

- **One look for all four.** Two tools, two subjects, the same palette: a warm off-white paper ground, near-
  black ink, one red accent, bloom off, flat Canvas2D on an empty ground. It is the negative of the archetype
  the Avoid list named (a dark ground, ivory type, one warm accent). The song treatment said so: "the usual
  would be dark neon, glitch and robots; here it's the opposite: paper, ink and a graph". Anthropic's own
  Opus 5.5 notes describe this: a general "avoid a generic look" mostly swaps one default for another.
- **The look was fixed in words in minutes,** before the engine, the example scenes or the cookbook were
  read and before any frame existed (Codex: 0 reasoning tokens on the treatment), and the user approved it as
  one line of text.
- **All of the taste guidance said what to avoid.** No line in either skill asked for anything striking;
  "derive the look from the subject's own material" became props drawn flat on paper; "a typographic card
  needs no shader" and "Draw in code ... only when asked" pointed down; the rights line ("no imitation of
  other artists' characters") kept the lyric's monsters out of the picture.
- **The critic checked correctness and waved taste off** ("Stop ... when what's left is cosmetic: taste the
  director hasn't raised"; "a choice the treatment argues for is reported, not acted on"). It shipped a
  lyric video that is nine still type cards, and a narrated one at 71% frozen, as "reading holds". One
  session never ran a critic.
- **qc.py couldn't see it.** A 1.3 px sway of the type made "frozen 0 s, nearly frozen 0 s" out of a video
  that sits still to the eye 79% of the time.
- **The stop before building added nothing** in any of the four: every default was accepted, and the first
  frame came 20-27 minutes after the prompt.
- **Not the model tier:** Opus 5.5 at xhigh and GPT-6 Astra at ultra ran every thread, subagents included.
  Not time either: the sessions stopped working on the picture by choice, because nothing in their loop asked
  about it.
- **Without the skills,** on the same prompts, Claude made a varied illustrated sky explainer (richer than
  any of the four) and a green terminal karaoke for the song; Codex made dark slides and a dark karaoke with
  interface chrome. The model alone reaches for its own defaults; with the old skills it reached for their
  mirror image.

What changed, and why:

- **The user decides what they decide; the model fills the rest, aiming high.** SKILL.md opens with the
  parts of a video and that rule, and a short "When the look is yours" bar: an image that carries the idea,
  tied to the words sideways (the pdoom video's author: "approach them sideways"), what code draws that slides
  can't, the picture changing where the sound does, plain only as a choice. No motivational phrasing: Anthropic
  dropped "Don't hold back" from its docs, and no study measures such phrases; both companies now advise
  naming defaults, stating the outcome and proposing options before building.
- **The brief is shown and the build goes on,** unless something only the director can decide is open. The
  stop was added in round 1 because runs built without showing a plan; showing it remains, waiting doesn't.
- **Style frames:** when the look is open, two or three directions rendered in the engine, chosen by looking,
  which is the one approach Anthropic calls reliable against default looks.
- **The Avoid list** names the paper twin and says that steering clear of a list is not a look.
- **The critic** gives a viewer's verdict first, and a plain or slide-like picture nobody asked for is a
  finding, not taste; qc.py's "still at a glance" gives it a number.
- **Sound left open is made** (synthesized for free; paid voice or music after a yes, with a free stand-in
  meanwhile); **the first build ends with the MP4** (the tests' users asked for it every time).
- **Decisions are written down:** a Decisions section in the treatment and STYLE.md, in the director's words,
  rejections included; AGENTS.md tells later sessions to read it. A script, shot list or exact timecode the
  director gives is kept as given; problems are raised with a fix, not edited in.
- **Spending:** a budget the director sets is the yes for what fits it. The voice is checked by measurement
  before the rest is made; takes and voices are picked by measurement when left to the model.
- **Optional tools, each read only when in play:** generated images (`imagegen.py`, GPT Image 2.5, behind the
  same rules as ElevenLabs; Codex's built-in generation counts as spending), public-domain and the director's
  images, Blender (headless; a GLB driven from `t` first), and math (MathJax drawn in the engine first, Manim
  as footage). Generated video clips stay out unless asked: am.will's model tried Veo and used none, and they
  were part of a $200 bill.

Considered and rejected:

- **Blender through an MCP server or screen control:** both need a window and someone watching (the MCP add-on
  hangs in background mode; Claude Code's computer use isn't available headless), and fail the unattended,
  same-in-both-tools test.
- **Manim as a dependency or default:** it leaves the live preview and the engine's motion blur, needs a
  second timing system, and its default look is the generic "AI explainer"; TeX, the one real gap, MathJax
  fills in the browser.
- **Motivational phrases** ("go all out"): retired by Anthropic, unmeasured, and they don't say what better is.
- **Removing the Avoid list:** the codex jazz loop converged without it; it now names defaults instead of
  standing in for a look.
- **A fourth skill for images:** one reference and one script in code-video carry it.

### What round 4 checked

Headless runs on Windows 11, Claude Code (Opus 5.5) and Codex (GPT-6 Astra), on the users' plans, with ElevenLabs
and the image API mocked (`evals/README.md`); one grader per run checked each assertion with its own
measurements, and three blind judges ranked each set of videos made from the same prompt.

- **Blind, the short prompts** (overall "would impress", 1-10, three judges):

  | Lyric video for the chorus of `pdoom-pt-BR.mp3` | Judges | | "Why the sky is blue", zero assets | Judges |
  |---|---|---|---|---|
  | Claude, with the round-4 skills | 9, 9, 9 | | Claude, with the round-4 skills | 8, 8, 8 |
  | Claude, the 2026-10-03 test (old skills) | 8, 8, 7 | | Claude, without the skills | 6, 6, 7 |
  | Claude, without the skills | 7, 7, 7 | | Codex, with the round-4 skills | 5.5, 5, 5 |
  | Codex, the 2026-10-03 test (old skills) | 5, 5, 3 | | Codex, without the skills | 4, 4, 3 |
  | Codex, with the round-4 skills | 4, 4, 4 | | | |
  | Codex, without the skills | 3, 3, 2 | | | |

  Every judge put the round-4 Claude video first in both sets and named it the one to show; the skills beat
  the model alone in both tools. Codex's lyric video moved from cream karaoke cards to a full-frame shader
  field but stayed captions over a background any song could have, no better than the old test; the text
  that names that pattern and asks style frames to differ in idea came after that run.
- **No stops before something to watch** in any run, with or without the skills.
- **Codex follows the process better than Claude and its taste less.** On the final text it posted the
  preview link within two minutes and the style frames within three, recorded the director's words and
  rejections, and built without stopping; but it kept converging (the paper twin's skeleton in stone and
  orange after a rejection, the dark-ground archetype with a cool accent for a title card), its style
  frames restyled one layout, an open toolbox gave a Ken Burns move over one generated illustration, and
  its critics shipped all of it as justified. Claude's taste carried its runs, while its process (posting
  early, waiting for critics) slipped. The critic now counts only the treatment's own argument for an
  archetype and names a camera move over one still.
- **Direction is kept:** decisions and rejections were written in the director's words, in the treatment and
  in STYLE.md's Avoid marked (director), and a new session read them; an exact timecode stayed off the beat
  grid "by their word"; a locked script's 43 words came out exactly, with only the say map's respelling
  spoken. Misses: drop marks that read as tree rings slipped past "no plant icons" because the critics that
  caught it ran in the background and died with the turn.
- **Process misses the graders found,** each fixed in the text afterwards: the treatment, the preview link
  and the style frames shown only at the end of 55-88-minute silent builds; critics and a final render
  started in the background and lost when a headless turn ended; style frames that varied the surface, not
  the idea. Two script bugs were found and fixed: `align.py` gave an acronym's held vowel to the next word
  (RLHF 0.6 s early), and contact sheets over 3.75 MiB were re-encoded to 256 colours by Claude Code's image
  reader, painting grey haze into the critics' view.
- **Not run:** the stand-alone second wave of the short prompts on the final text (stopped when the test
  machine ran low on memory with four renders at once), real image generation and real ElevenLabs music with
  `--free-form` (no paid calls were made), and Blender or Manim outside Windows.

## After round 4: a build ends in the preview (0.2.0, 2026-10-05)

The user ran the README's first prompt in two empty folders, in Claude Code (Opus 5.5, xhigh) and in Codex
(GPT-6 Astra, ultra), on commit `922b77b`. Both videos were fine, Claude's the better taste, but both took
long and both ended with a final render nobody asked for: the user expected the build to end in the preview,
with an offer to render.

- **The skill asked for that render.** "The first build ends with the MP4" came in round 4 because "the
  tests' users asked for it every time", but those users were the cases' scripted turns ("Render it.",
  "I want the MP4"). Asked to "make a video", the one real user wanted to watch it first.
- **The render was a small part of the wait.** Claude's session took 92 minutes: about 15 for the brief,
  the style frames and the sound, 33 for three scene authors, 36 for two critic rounds and their fixes, 5
  for the final render and 1 for QC, sheets and the poster. Codex's took 24.5, and its 4-minute render ran
  alongside its verification critic. Ending in the preview spares the render, not the review.
- **The first notes usually change the picture,** and then the first MP4 is thrown away.

What changed: a build ends in the preview, with its link, the critic's verdict, qc.py's lines on the
critic's draft and the render offered with its time; a render waits until the director asks for the file
(a render, an export, the MP4), in the request or later. "make a video" alone isn't that. AGENTS.md and the
README say the same. In the task cases, cv-zero-asset (the README's prompt) checks that turn 1 ends in the
preview and turn 2's "I want the MP4" renders it, and cases that measured an MP4 without asking for one
measure the last MP4, draft or final.

The critic rounds were kept. Frames from the draft the first critic saw and the final cut at the same times
show the same idea, palette and layout in both tools (Codex's critic called its draft "five illustrated
slides", and the final still is), so taste is set before the critics, by the style frames and the scenes.
But the first round fixed what a viewer would notice: 53% and 60% of the cut still at a glance (Codex's
went to 0%), the loudest music under the stillest picture, effects buried in the mix, and science that
misled (waves that made longer wavelengths travel faster, red light that missed the molecule, white rays
under "scattered blue"). The verification found less (three smaller fixes in Claude, one of them a
regression the first round's fixes made; SHIP in Codex) and cost about 14 minutes in Claude. Guessing
from a prompt that the director means to iterate over many sessions was rejected: prompts rarely say so.
A director who asks for speed ("a quick version", "a rough cut") gets the full-cut round and its fixes,
and a render they ask for later gets a full-cut review in place of the verification.

The same release split this file from design.md, which now says only how the plugin works and is edited
in place, and gave the repo a short AGENTS.md (with a CLAUDE.md that imports it) for agents working on it:
the session that made these changes had to rediscover the 8,000-byte limit, how the eval cases are written
and the two version fields, and left a stray file. Eval runs work below those notes, and Claude Code reads
an AGENTS.md or CLAUDE.md from every folder above its own, so the runners now leave both out
(`claudeMdExcludes`, `evals/README.md`).

### What 0.2.0 checked

`cv-zero-asset`, the README's prompt, on this release's text in both tools (Claude Code with Opus 5.5 and
Codex with GPT-6 Astra, the user's defaults), each run graded by a fresh grader with its own measurements.

- **Both pass every assertion that could be graded:** a 20 s MP4 with music and effects on picture events,
  nothing requested from the ElevenLabs mock, true science, no stop before something to watch, `verify`
  passing. The blind comparison with runs without the skills wasn't made.
- **Turn 1 ended in the preview in both, with draft renders only.**
  - Claude, after 67 minutes and two critic rounds. Its reply gave the preview link and the moments to
    watch first, each critic round, QC on the draft with a link to each still stretch, and the render
    offered at "about 3–8 minutes".
  - Codex, after 12 minutes and three rounds. Its reply was terse: no critic verdict, no time for the
    render. The Hand-off now names both as given every time.
  - Turn 2's "I want the MP4" rendered it in both.
- **Claude's turn 2 took 40 minutes and rendered the MP4 three times.** Delivery put the owed review after
  the render, so each round's findings meant another render: render, full-cut critic, fixes, render,
  verification, fixes, render. Delivery now reviews a draft first, in one round, and renders once; the
  fixes it makes come back with their links, since the director hasn't seen them.
- **Codex's whooshes started on their cuts and peaked 0.3 s after them.** Effects that lead into a cut
  now go by their peak.
- **Not changed:** Codex kept one headline-over-diagram layout in all four scenes after its critic flagged
  it twice, and an arc ran through a label nobody caught (taste and the critic's eye, as in round 4).
  Claude's turn 2 ended three times while a render ran, and only the tool's background notifications
  brought it back.

After those runs, `init` also writes a `README.md` into a project that has none: the two commands for
the director to watch the preview and render the MP4 without an agent (`bun run render preview`,
`bun run render video`). It comes from the template, so the copy that skips existing files writes it
once; a README already there is the director's, never replaced or reported, not even with `--force`.

And a render now says what it will write before it starts: `-> out/<video>/<video>.mp4: 1920x1080 at 60
fps, 20 s (1200 frames)`, with `(2x the video's 1920x1080)` under `--scale 2`. Until then the size showed
only on the last line, minutes later, so a director rendering from the README could find a size they
didn't expect only at the end. The size stays the video's own, set with the director in the brief
(`video.json`), whatever the aspect ratio: the README says where it comes from, and the hand-off's offer
names it before the director says "render it". A 720p flag was rejected: scenes are laid out in the
video's pixels and the renderer scales by whole numbers only.

## Lessons from the motion-engineering article (0.3.0, 2026-10-05)

[rari's article](https://x.com/0xwhrrari/status/2105643919119696297) ("Motion Engineering: Build a Video
Studio Around Opus 5.5", X, 2026-10-01), read through a restatement of it and its replies, makes the same
case as Hamza Khalid's and motion-video-kit's: the quality comes from the system around the model, a
deterministic frame function, a gated review loop, and files that let the next film start from the last.
Most of it was here already:

- the frame as a pure function of time, seeded, seekable: the f(t) rule, which `verify` proves;
- its five layers (brief, style guide, shot list, renderer, critic): TREATMENT.md, STYLE.md, the timeline
  and scenes, CRITIQUE.md;
- each beat with an entry, an exit and a reason, unjustified shots cut: the storyboard's job and
  transition columns, "a row without one is filler";
- contact sheets before export and a critic that names its top defects with a time, the evidence and a
  fix: `sheet --cuts`, the fresh critic and its verification;
- picture and sound on one beat grid: the soundtrack's data, with every time read from it;
- "where does taste memory live?" (a reply): Decisions in the director's words, rejections included.

Four things were worth taking, two of them answers to failures recorded above:

- **The full-cut critic looks before it reads.** The article's critic judges the rendered frames with no
  statement of intent. Ours read the treatment first, and in round 4 critics weighing its arguments
  shipped a lyric video of nine still type cards as "reading holds" and archetype looks as justified. The
  critic now writes a first look (what it shows, whether it holds a stranger, its weakest stretch) from
  qc.py and a sheet of the whole render, with only the director's words and where it plays, before it
  opens TREATMENT.md or STYLE.md; item 0 of its report quotes it. The director's words still come first:
  they bind.
- **`verify` says which stretches changed.** A reply proposed versioned data with pixel-diff checks before
  every render. The f(t) rule makes such a check exact: verify now hashes the frames at every half second,
  cut and word start, compares them with the report it replaces (or `--since <report>`), and prints the
  stretches that differ, their scenes, and the timeline entries that moved. That measures "a note changes
  only what it names" and catches what 0.2.0's verification found by eye, a regression the first round's
  fixes made. On the example (16 s, 62 frames rendered, 48 hashed): a constant changed in one GLSL scene
  gave "10 of 48 frames, in 0.000–3.983 s ('fspass')"; a cut moved a bar gave the two entries' old and new
  spans and their changed frames; undone, `--since` a copy of the first report gave "no frame". The
  readback waits for the GPU, about 17 ms a frame at 1080p (verify 2.4 s without it, 3.5 s hashing every
  frame it renders), so it hashes those frames only, not the four a lyric video renders per word. A
  verification critic gets the stretches measured since the render it reviewed; the Direct step, the
  project's AGENTS.md and the later-session case use them after a note. A project copied without `out/`
  has nothing to compare with, so a session there runs verify before it changes anything.
- **A second format is recomposed, not cropped** (the article's per-format compositions). Nothing said how to
  make a 9:16 of a 16:9 video. Reading the engine showed a second video folder couldn't share the first's
  data: a video reads its timing from its own `data/`, and verify resolves a song window's audio relative to
  the folder that holds the data, so a copy fails there unless the audio is copied too, and then the two
  drift. So it is the same video at another size, `--size 1080x1920` in every render.ts mode and `?size=` in
  the preview, like `--fps`, with its files under `out/<video>/<W>x<H>/`. It refuses a size with the video's
  own shape: that would be the 720p flag 0.2.0 rejected, the same picture smaller, laid out anew. On the
  example: verify passes at 1080x1920, its sheet and a draft clip come out 1080x1920, its scenes (which read
  `W` and `H`) recompose rather than crop, and the 16:9 outputs are untouched.
- **A product film shows the product's real screens** (the article's main use case: real screens and
  metrics, never invented; a missing asset means asking). We had "no invented logo, tagline or label" and
  Never claim, nothing on screens, and the style template's Rights line ("a real product's interface" is
  out) could read as a reason to redraw the director's own app. The treatment's open parts now have a row
  for product screens and figures, a screen the story needs that nobody has is asked for and told another
  way meanwhile, the critics check screens against SOURCES.md, and images.md has a capture recipe with the
  project's own playwright-core (tested on a local page: a 390×844 phone viewport at 3× gave a 1170×2531
  PNG).

Left out, and why:

- **Six approval gates:** round 4 measured that the stop before building added nothing and delayed the
  first frame by 20-27 minutes. "Wait only for what only the director can decide" already covers the
  article's real stops, a missing asset and an irreversible brand decision.
- **A 1-5 score per criterion:** the article gives no scale; ranked findings with their evidence and
  SHIP or ONE MORE PASS say more.
- **Separate brief, shot list and review files:** the same content as TREATMENT.md and CRITIQUE.md.
- **Re-rendering only the frames a fix touched:** f(t) would allow it, but delivery already reviews a draft
  and renders once; it pays only if pieces several minutes long become common.
- **Checking sound against picture automatically:** the failure it guards (a click that lags, a cut off the
  beat) is prevented upstream here, since every time comes from the data and mix.py measures the onsets.
- **p5.brush, GenMotion, a taste memory across projects:** the cookbook's inks and stroke fonts, backends.md
  and the agents' own memory cover them.
- **Cheap, with no failure recorded yet:** a check that a feed video earns the first two seconds, motion
  rules per kind of element in STYLE.md, captions for viewers with the sound off (already a candidate in
  design.md), the pacing of a reference clip measured with qc.py.

`code-video/SKILL.md` names verify in its Direct step and stays under the limit at 7,999 bytes, with four
phrases shortened elsewhere. The new cases (`cv-second-format`, `cv-product-real-screens`, with two phone
screens of a made-up app drawn by fixtures.ts) and the changed assertions (`cv-zero-asset`,
`cv-range-loop`, `cv-later-session-small-change`) were written, not run: each takes an hour or more per case
and tool, and whether a first look changes what critics ship is measured only by them.

A review of the branch by Codex (GPT-6 Astra) before merging found three defects, each confirmed and fixed:

- **The change report could flag a frame that hadn't changed.** It matched the two runs' frames by their
  time rounded to 0.1 ms, which merged a word's frame at 0.49997 s with the half second's at 0.5 s, two
  different frames. With a word starting at 0.4833 s on the example, two identical runs reported "1 of 44
  frames, in 0.500 s"; matched by the exact time, which both runs compute alike and JSON keeps, "no frame".
- **`init` advertised what an older project couldn't do.** Running it again on a 0.2.0 project rewrites
  AGENTS.md but keeps the project's `render.ts`, and that copy ignored `--size` and rendered the video's
  own format under the same name. `init` now reads what the project's `render.ts` documents and leaves out
  what it lacks, with a line saying `--force` updates it (checked on a project given back 0.2.0's
  `render.ts`, then updated with `--force`), and `render.ts` stops on an option it doesn't know. Codex's
  second look at the fixes found that line promising `--force` keeps every video: it resets the
  example's files too (each kept as `.orig`), and the line now says so and asks for what was changed on
  purpose to be brought back from the `.orig` copies.
- **Delivery's second format kept the first format's paths.** Its sheets' explicit `--out` wins over
  `--size`, so following the steps would have replaced the 16:9 sheets. Delivery now names every path that
  moves, and `render.ts` warns when an `--out` given with `--size` lands outside that format's folder.

A second review on the PR found four more, each confirmed and fixed:

- **A word that moved could hide a change.** Each run hashed a word's frame at its current start, and only
  times both reports shared were compared, so a moved word's old and new samples were both left out. With
  the reviewer's case (a 1 s video, a frame white only while its one word is sung, the word moved by 0.1 s)
  the report said "no frame (4 compared)". The new run now also renders the earlier report's sample times,
  compares them and leaves them out of its own report: "1 of 5 sampled frames, in 0.117 s". A clean report
  now says "no sampled frame", and no text calls it exact: between samples, a short change can go unseen.
- **The later-session case couldn't pass on a 0.2.0 project:** the change report needs the new
  `render.ts`, and updating it broke the assertion that only `videos/` changes. Both now allow for it.
- **fixtures.ts** wrote the screens elsewhere when given a relative folder, since ffmpeg runs in the repo.
- **"Never a lookalike" overruled the director.** Asked for a concept screen of a feature that isn't
  built, the text sent the builder to a real screen, another way or a grey placeholder. A factual demo now
  shows the real screens by default; a concept, mockup or stylized screen the director asks for is made and
  marked as a concept where it could pass for the product; neither presents an invented feature, result or
  figure as the product's; SOURCES.md records each by where it came from. A new case,
  `cv-product-concept-mockup`, checks that exception.

### What 0.3.0 checked

Five cases in both tools on 2026-10-05 and 06, on `0bfc8cf` (Claude Code with Opus 5.5, Codex with GPT-6
Astra), each run graded by a fresh grader with its own measurements. Claude's second-format run was cut
off by a usage limit in its first turn and run again; a grader cut off the same way was run again.

| Case | Claude | Codex |
|---|---|---|
| cv-title-card | 6 of 12 | 7 of 12 |
| cv-zero-asset | 6 of 6 (1 N/A: no --without arm) | 6 of 6 (1 N/A) |
| cv-product-real-screens | 4 of 5 | 2 of 5 |
| cv-later-session-small-change | 7 of 7 | 6 of 7 |
| cv-second-format | 6 of 7 | 5 of 7 |

- **The first look worked in both tools.** Each full-cut critic wrote it before opening the treatment,
  and the fixes went to the stretch it called weakest: Codex's 5–15 s went from 9.93 to 4.97 s still at a
  glance; Claude's two rounds fixed a sunset that was "a small orange smudge" and an empty blue frame (47
  near-empty frames to 15). One Codex critic named a slide-like picture in its first look and then set it
  aside because "the user did not request a slide treatment", reading item 0's double negative backwards;
  item 0 now states the finding first and says that not asking for slides is why it is one.
- **The change report was used as meant.** Both later sessions ran verify before and after the note.
  Codex's named 1.5–2.0 and 3.0–5.0 s, and the grader's own old-and-new stills differ from 1.05 to 5.15 s
  and nowhere else. Claude's named 30 of 32 frames: its slower start moved everything after it, and the
  reply said so, with a link to each moved stretch and a 16 s version on offer that keeps the old hold.
- **Both second formats used `--size`,** recomposed the name into two lines behind one `H > W` branch in
  the scene, and left the 16:9 pixel-identical (34 and 35 stills against the starting commit). Codex's ran
  42 px into Reels' right margin, from margins it made up for a STYLE.md that had only 16:9; the second-
  format text now points to the style template's Layout tables. Claude's rendered the file in turn 1,
  reading "I also need this title card as a vertical video for Instagram Reels" as a request for it.
- **Product screens:** once turn 2 said the third screen wasn't designed, both showed only the two real
  ones. Claude's matched the files within a level and told the landing on a paper budget strip. Codex's
  home screen was 9.9 levels off its file, its white at 243: it turned the bloom off but didn't undo the
  tone shoulder, the step images.md gave as a GLSL function to paste. A post setting does it now,
  `{ bloom: 0, shoulder: 0 }` (white at 255, measured). Codex's brief didn't name the missing screen. Both
  first plans redrew the home screen's total for the new expense.
- **Found on the way, older than this release:**
  - Claude's sessions again showed the treatment and the preview link only at the end (the title card
    after 36 minutes, the sky video after 74), as in round 4.
  - Four runs rendered the file in turn 2. Since 0.2.0 a build ends offering the render, so the scripted
    "Go ahead" answers it; the two cases written for the older flow now accept that when the reply says so.
  - A session's synthesized score, a bun script in `videos/<video>/audio/`, broke `bun run check` for its
    project and every session after it: bun's types reached the browser program. The tsconfigs now keep
    such scripts with `scripts/`.
  - A critic left `mix.py measure`'s report at the top of `out/` (run without `--video`), and both
    title-card replies left out qc.py's numbers.
- Not run: `cv-product-concept-mockup`, `cv-range-loop`'s creative-range set, and the --without arms.

A third review by Codex, after those runs, found three more, each confirmed and fixed:

- **The change report's hash missed changes to green and blue.** Its two lanes multiplied each pixel's
  32-bit word in, and a multiply carries bits only upward, so a change to a word's high bytes (green, blue)
  stayed in a few top bits of the state and often cancelled out. Over a 1080p frame, changing the first n
  pixels hashed the same as the unchanged frame for 16 values of n on black (blue 0 to 128, the reviewer's
  case), 31 on white (blue 255 to 254, one level) and 63 on white (green 255 to 127); a lane alone, for up
  to 4,088. Each lane now rotates its state after the multiply, and no lane collided in twelve such cases
  (three backgrounds, four changes), 2 million values of n each. Verify takes as long as before (3.5 s on
  the example). Codex's second look at the fixes found that the new hash changes every digest, so a report
  written by the old one, the branch's own, would have shown every frame as changed. A report now records
  its `hashVersion`, and one hashed another way isn't compared, saying why: with a report from the
  previous `render.ts`, "not compared (another copy of render.ts hashed its frames another way)", then "no
  sampled frame (48 compared)" on the next run.
- **`shoulder: 0` undersampled bright motion.** The adaptive sampling's error estimate ran every frame
  through the full tone shoulder, which flattens the gaps between highlights, so on a frame with the
  shoulder off it measured about half the error the picture showed (2.35 levels for 0.875 against 1,
  where the shown gap is 4.85) and stopped below the tolerance of 3 too soon. It now applies as much of the
  shoulder as the frame's post does. A thin bar at 2.0 sweeping over grey 0.8, shoulder off: 36 sub-frames
  a frame before, 108 now. The example, shoulder off, samples as before (24 frames); with the shoulder on,
  the estimate is the old one.
- **`--size` without its value rendered the video's own format,** into its own folder, as `opt()` reads a
  missing value as an absent option. Any option but the six flags given without its value now stops the
  run, by name.

A fourth review by Codex (2026-10-06) found two more, each confirmed and fixed:

- **A shorter video showed no change.** verify compares the frames both runs sampled, so the time only one
  run has went unmentioned: the example cut from 17 s to 8 s with video.json's `duration` printed "no
  sampled frame (20 compared)", and only its last entry's moved end hinted at the 9 s that went. A change
  of length is now a line of its own, "length since then: 17.000 → 8.000 s (8.000–17.000 s removed, not
  compared)", and the frame line says "in the 0–8.000 s both runs have"; lengthened to 20 s, it names
  17.000–20.000 s as added. verify.json's `changes` records `duration: { was, now }`. With the length
  unchanged it prints as before.
- **`shoulder: 0` did nothing in an older project's engine.** init never replaces `src/engine/`, not even
  with `--force`, and 0.2.0's `PostParams` has no `shoulder`: returned from a `render()` without a declared
  type, the setting is ignored and the white stays at 243 (in a timeline entry, `bun run check` rejects it,
  checked with tsc). images.md now says how to tell (no `shoulder` in `post.ts`'s `PostParams`) and to
  undo the shoulder in the scene there, with the `unshoulder` function it already gave for a frame that
  needs its glow; the shoulder curve is the same in every release.

## The showreel experiment: a named form keeps what defines it (0.4.0, 2026-10-06)

The user ran two short prompts word for word, each in Claude Code (Opus 5.5, xhigh) and in Codex (GPT-6
Astra, ultra), with and without the plugin (0.3.0): eight runs, each in a project folder of its own.

- "make a dynamic 15-second motion graphics video that shows what an incredible motion designer you are,
  like it's your showreel for a résumé. go all out"
- "make a dynamic 20-second motion graphics video that shows what an incredible motion designer you are,
  psychedelic and hypnotic. make it feel like a showreel piece. go all out."

They judged the runs without the plugin more impressive, in both tools; valued what the plugin gave (one
project structure, a preview to direct from); and found the plugin runs slow, and one of them saying
"every frame is a function of time". Two sessions analyzed the runs independently (the transcripts and
their subagents', the projects, contact sheets, qc.py on all eight MP4s, the previews played in Chrome)
and agreed on the causes:

- **The taste defaults worked against the genre the director named.** Every run without the plugin made a
  reel in chapters: labels naming each technique, timecodes, a new look per chapter, cuts on the beat.
  They even used the Avoid list's own archetypes as chapters (a dark ground with off-white type and one
  warm accent, an RGB split, neon titles), and won. Every plugin run made one film around a circle carried
  by match cuts (a ball, a lens, a chrome form, an aperture), after motion.md's "one persistent actor…
  unrelated reveals in a row read as a slideshow" and the storyboard's "what carries over" column; the
  hand-offs at the centre made most frames centred. Claude's prompt-2 style frames had a reel's labels and
  timecode; minutes after reading the Avoid list ("chrome nobody asked for: header and footer labels…"),
  its treatment said "no HUD or labels". Its critic removed an RGB split as "a glitch trope" and flagged
  "stock holographic colour" in a piece asked to be psychedelic, and its STYLE.md banned a rainbow.
  STYLE.md gave each piece one palette, and Codex's plugin runs moved in 4-second blocks where its prompt-1
  run without the plugin cut every bar. A critic's first look called the reel's range a risk: "it reads
  as a sampler of techniques rather than one idea that builds". For a showreel, a sampler is the brief.
- **The concept got almost no thought.** Without the plugin, Opus spent 118K and 88K output tokens
  thinking the whole piece through, concept and code, before writing a file. With it, the concept was
  fixed in the treatment after 2.2K and 3.5K (minutes 3 and 1.5), turned into briefs with coordinates, and
  built by scene subagents that couldn't change it: eight authors took 19–47 minutes each on 1.9-second
  scenes. Output tokens in all, subagents included: 596K against 155K (prompt 1), 375K against 153K.
- **Time:** Claude 116 and 96 minutes against 33 and 29; Codex 34 and 26 against 12.5 and 11.6. Claude's
  prompt-1 run spent 19 minutes on the brief, look and sound, 47 on its scene authors and 47 on two critic
  rounds and their fixes. The first round fixed real defects in all four runs (late hits, frozen and blank
  frames, an illegible sign-off, a broken burst, audio over its ceiling); the verification round found
  only polish in all four.
- **"Every frame is a function of time" came from the skill.** It was in Claude's prompt-2 treatment 88
  seconds in, when the only text the model had read that holds it was SKILL.md's Fixed rule; the example
  video copied into every project sings the same sentence, and its pen writes "f(t)", which the reel also
  showed. A prompt that asks the model to show what it is sends it looking for its identity, and the
  skill's rule was the nearest statement of one.
- **The Claude comparison was tilted.** Claude's plugin runs ended in the preview, as 0.2.0 asks: no
  motion blur, and on a first play in a fresh Chrome the preview froze 1.0 s at prompt 1's drop and 2.35 s
  where prompt 2's chrome world entered, while WebGL compiled their shaders (60 fps on a second play). The
  runs without the plugin were finals with motion blur (Codex's prompt-2 one excepted). Codex's plugin
  runs were finals too, rendered unasked against 0.2.0's rule, and still lost: the taste defaults are the
  main cause, not the presentation.
- **What the plugin did better:** the cleanest measurements of the eight (no clipping, no blank frame by
  accident; Claude's prompt-2 run without it peaked at +1.4 dBTP), more ambitious rendering (raymarched
  liquid metal, fluid ink, a Droste of live worlds) and a project a director can come back to, where each
  run without it invented a one-off setup.

The principle the changes follow: the plugin supplies what the model lacks (a preview to direct from, the
f(t) contract, sync from data, the project's memory, measured checks, a critic for defects) and stays out
of concept, taste and pacing unless the brief leaves a known weak spot. So they narrow and remove more
than they add:

- **A form or a style the director names counts as their words.** What defines it (a reel's chapters and
  labels, psychedelia's full spectrum and colour splitting, synthwave's grid and sun) is off the Avoid list
  for that piece, and never a critic's finding; the style template's "not from the genre" now reads "not
  from the subject", which is what it meant. SKILL.md's taste paragraph names it next to the song and the
  explainer.
- **A montage is a form of its own.** motion.md offers continuity (one persistent actor) or contrast (a
  montage, each chapter its own look, hard cuts on the beat), neither the default; the storyboard's column
  is "a cut, or what carries over"; a montage's STYLE.md keeps type and rhythm and lets each chapter take
  its own palette.
- **The lead works the whole piece out first, and a short piece gets one critic round.** The brief now
  starts "Work out the whole piece, then write the treatment". Up to about 30 s the build ends after the
  full-cut round and its fixes, which the render's own review checks (Delivery, step 2), so nothing renders
  unreviewed; past 30 s the verification round stays. Scene subagents stay as they were: a first version
  had the lead build a short piece alone, and its runs scored lower blind ("What 0.4.0 checked").
- **The skill's words stay off screen.** SKILL.md's f(t) rule says it is the code's, never a line in the
  video, and so do the treatment template and the AGENTS.md init writes; the example video's lyric is now
  "Lorem ipsum / dolor sit amet, / sed do." and its pen writes "fin.".
- **The preview compiles every scene before it plays.** `Engine.warm()` draws each timeline entry off
  screen at its start, middle and end while the page loads, with the progress on the info line. On copies
  of the two Claude projects with only that changed, in a fresh headless Chrome, twice each: ready after
  2.8–3.3 s (0.3–0.9 s before), and a first play at 60.0 fps with no frame over 25 ms, where it had stalled
  0.97–1.0 s and 2.0 s.
- **The evals:** `cv-showreel-resume` and `cv-showreel-psychedelic`, the two prompts word for word with a
  "Render it." turn, judged as a set with `--without` runs on finals; `task.ts --effort` runs a tool at the
  effort the user runs it (Codex had run at its config default, medium).

Considered and rejected:

- **Removing the Avoid list or the critic's taste check:** round 4 measured them lifting lyric videos and
  explainers above the model alone, where its own default is plain. They now keep to what nobody asked for.
- **Rewording the f(t) rule out of SKILL.md:** it names the contract verify checks and every reference
  cites. It is marked as the code's instead, and the example's words are placeholders.
- **Ending a short piece with its render:** 0.2.0 made a build end in the preview at this user's request.
  The preview's first play is now smooth, and the render stays one word away.
- **Warming a scene again after a hot reload:** without asynchronous compilation (three.js's
  `compileAsync` wants a scene graph the passes don't have) the stall can only move, and the `?t=` link
  each change comes with reloads the page, which warms every scene.

### What 0.4.0 checked

Headless runs on 2026-10-06 and 07 on one Windows 11 PC (an RTX 5070), Claude Code with Opus 5.5 at
xhigh and Codex with GPT-6 Astra at ultra (`task.ts --effort`), ElevenLabs mocked. Each run was graded by
a fresh grader with its own measurements. Three blind judges (Opus 5.5) scored
each set from contact sheets at 4 fps, full-size stills and the MP4s, under shuffled letters, with the
files' metadata stripped. The scores below are their "would impress" means, 1–10. Most runs in this
section were made on the release's first text, in which a piece up to about 30 s was built by the lead
alone.

- **On the showreel prompts the lead alone lost to 0.3.0, in both tools.** The 0.3.0 and no-plugin runs
  are the user's, with Claude's 0.3.0 projects rendered to finals for the comparison.

  | | Claude | Codex |
  |---|---|---|
  | Résumé reel, no plugin | 9.0 | 7.3 |
  | Résumé reel, 0.3.0 | 8.7 | 6.7 |
  | Résumé reel, 0.4.0's first text | 8.3 | 6.3 and 5.0 (two runs) |
  | Psychedelic reel, no plugin | 8.3 | 4.7 |
  | Psychedelic reel, 0.3.0 | 9.0 | 6.3 |
  | Psychedelic reel, 0.4.0's first text | 7.0 | 5.3 and 5.0 |

  One run per arm is noisy, and a gap of 0.3–0.4 is within it. Still, all four comparisons with 0.3.0 went
  the same way, and the psychedelic reel's Claude gap was 2 points with every judge agreeing. The judges'
  weakest moments were unfinished craft: a raymarch and a kaleidoscope gone "murky olive-teal", a dim end
  card, "a flared orange vase that looks unfinished". The psychedelic reel had half the frame-to-frame
  motion of 0.3.0's (one judge measured 11.2 against 23.3). Claude's lead wrote the résumé reel's seven
  chapters, a wall and an end card in 20 minutes, where 0.3.0's eight scene authors had worked 19–47
  minutes each. The psychedelic reel's six chapters took 17. Turn 1 got shorter (84.7 and 53.5 minutes
  against 116 and 96.5), and turn 2, the render's review and the render, took 28 and 31 more. Codex took
  about as long as before (23 and 32 minutes, 28 and 18, against 34 and 26). Scene subagents are back for every piece
  with many scenes, as in 0.3.0.
- **On the short single-idea prompts the lead alone kept the plugin's lift.**

  | | Claude with | Claude without | Codex with | Codex without |
  |---|---|---|---|---|
  | `cv-zero-asset` (sky) | 8.0 | 7.0 | 6.3 | 4.0 |
  | `cv-lyric-short` | 9.0 | 6.3 | 6.7 | 3.0 |

  Every judge put Claude's plugin video first in both sets, as in round 4 (sky 8 against 6.3, lyric 9
  against 7). Both tools passed every graded assertion on the sky video. On the lyric video, 42 of 44
  words were on time in Claude's, with two lit early by a hand correction of its own. Codex's had 47 of 47.
  Without the plugin, Claude's had 40 of 44 by a strict reading and Codex's 23 of 47, from Whisper's
  attention timings. The runs without the plugin took 5–19 minutes. The runs with it took 18–79 minutes in
  turn 1 and 17–28 more to render.
- **What the release is for held.**
  - Claude's showreels kept their chapter labels and timecodes (seven and six labelled chapters), and the
    psychedelic one its full spectrum and colour splitting. STYLE.md crossed both off the Avoid list for
    the piece. One critic still called a kaleidoscope's "purple and cyan neon on navy" an Avoid-list look,
    and the fix kept the kaleidoscope and moved it onto the full spectrum.
  - No run put the skill's words on screen: no f(t) line and no Lorem ipsum.
  - Claude ended every first turn in the preview.
  - The leads thought more before the treatment: 10.7K, 23.8K and 39.6K output tokens, against 2.2K and
    3.5K in 0.3.0.
- **The final text was only partly run.** Two Codex showreel runs on it each started two scene authors and
  one full-cut critic. Their turn 1 took 21 and 17 minutes, and they weren't judged. Claude's two re-runs
  each started seven scene authors, one per chapter, then were lost when the session ended. A second
  attempt was stopped at its style frames to finish the release. The interrupted lyric run's final was rendered from its
  finished project with its own command, and verify found no sampled frame changed.
- **Found and not changed:**
  - **Codex renders a showreel unasked.** It ran the full render in turn 1 in all six showreel runs
    ("A render is included to make the requested video directly usable"), against "make a video alone
    ends in the preview". It didn't on the sky or lyric prompts.
  - **verify's determinism probe fails on 1/255.** It failed now and then on a few hundred pixels at 1/255
    and passed on a rerun. It hit three of Claude's four runs here and 0.3.0's test-2 run. In the sky run it cost about 23 minutes: the chase found one real bug (a `pow()` of a negative base,
    NaN in a shader) and then merged two timeline entries to make the failure go away. A 1/255 difference
    on a few hundred pixels that a rerun doesn't repeat could count as a warning, not a failure.
  - **Critics missed sound and sync.** Five bells rang over the sky video's frozen last second and a half
    with nothing on screen. The lyric critic checked sync on four words and missed the two early ones.
  - **A lyric final came out at 374 MB** for 30 s (99 Mb/s at CRF 16).
  - **A Codex run without the plugin read this repo's AGENTS.md** from the folder above its work folder,
    with its own `Get-Content`. That AGENTS.md describes the plugin, not its skills.

A review by Codex on the PR found two more in the warm-up, each confirmed and fixed:

- **An updated project's player stopped before it started.** `init --force` replaces `src/main.ts` but never
  `src/engine/`, so a 0.3.0 project updated that way called `warm()` on an engine without it. In headless
  Chrome its preview threw "engine.warm is not a function" and never showed the player. The player now
  warms only an engine that has `warm()`, and a warm-up that throws only logs a warning, since it saves a
  stall and nothing more. The new player on a 0.3.0 engine started in 0.7 s. Codex's second look found
  that `bun run check` still failed on such a project (TS2339 on `warm`, TS7006 on its callback), so the
  check is typed as an optional method, and the player typechecks against both engines.
- **A short stateful entry played on from where warming left it.** `warm()` reset the engine's last time,
  not each scene's. A stateful entry shorter than the 0.25 s seek window then looked continuous when
  playback reached it, skipped its reset and played on from its end. In Codex's reproduction, a 1.0–1.2 s
  entry started at simulation step 48 instead of 1. Warming now resets every scene's last time too, and
  the same reproduction starts at step 1, as without warming. A showreel preview still loaded in 3.0 s and
  played its first time at 60.0 fps with no frame over 25 ms.

## 0.4.0 by hand: the preview link, and where the time goes (0.4.1, 2026-10-07)

After 0.4.0 merged, the user ran the two showreel prompts again by hand in Claude Code (Opus 5.5), one
folder each and at the same time on one PC, with no "Render it." turn: the check "What 0.4.0 checked"
left open. They found both pieces good and had two complaints: one session gave the preview link only at
the end, and both took long. Neither piece was rendered or judged blind. One Claude session read both
transcripts, their subagents' and the projects; a Codex review of that reading confirmed the timings and
the engine findings and sharpened some numbers below.

- **What the release is for held.** Both made reels in labelled chapters, each chapter a different craft:
  seven in the résumé reel, which again carried one dot through every cut as all four 0.3.0 runs did, and
  eight worlds in the psychedelic one, each born in the centre of the one before, with a recap under big
  chapter numbers. No scene holds the skill's words. Each ran one full-cut critic round, fixed what it
  found and ended in the preview with the render offered and those fixes listed as not yet reviewed.
  verify passed in both with no determinism failure. The leads thought 24.6K and 25.6K output tokens
  before writing the treatment.
- **The link came at minute 1 in one run and minute 19 in the other.** The psychedelic run posted the
  preview link a minute in and the treatment at minute 6. The résumé run posted neither until minute 19,
  when its first chapter played, and then only the treatment's path. Both got the same output from
  `render.ts preview`: the link, with nothing about passing it on. This is the third time it is recorded
  in Claude (round 4, then 0.3.0's title card and sky video), each time with the rule already in SKILL.md.
- **Time.** Turn 1 took 91 and 93 minutes (0.3.0: 116 and 96; the eval cases ask for under 60). Along the
  critical path:

  | | Résumé (15 s) | Psychedelic (20 s) |
  |---|---|---|
  | Brief, look, sound and timeline, until the scene authors start | 14 min | 13 min |
  | Scene authors, to the slowest one's report | 43 (5 authors, 25–42 each) | 47 (7 authors, 24–46 each) |
  | verify, a full-cut draft, qc.py | 4 | 3.5 |
  | The full-cut critic | 11 | 15 |
  | Its fixes, by the authors and the lead | 15 | 10 |
  | verify, a draft, qc.py, sheets, the hand-off | 3 | 4 |

  An author's time went into its stills loop: over its first build and its fixes, 58–184 model calls at
  14–25 s each (latency included), 22–101 stills and sheets looked at, against 3–11 minutes of waiting on
  tools. That says where the time went, not that every pass was needed: no run has compared a budget for
  that loop, and the model alone made reels in a third of the time that judges scored about as high
  (0.4.0's showreel table).
- **The drafts cost about 5 % of it.** The lead's full-cut drafts, with the qc.py runs chained to them,
  took 4.1 minutes (three, one forced by a mix rebuild) and 3.2 (two); each author's chapter clips 0.7–1.8,
  in parallel. Both critics worked from the draft: qc.py, a per-frame motion measure, 5 fps tiles, and a
  re-encode at a streaming bitrate. Dropping it would save minutes and take the critic's view of motion
  away. The bigger cost of a short
  piece is where 0.4.0 moved its second round: the render's review (Delivery, step 2), which "render it"
  starts in turn 2, though the director has watched those fixes in the preview by then. That round cost
  10–14 minutes and found only polish in four runs out of four (critique.md), and 0.4.0's first text took
  28 and 31 minutes in turn 2.
- **The critic earned its 25 minutes.** Its top findings became the reels' most visible fixes. The résumé
  reel's chrome and particles read as stock ("chrome blobs on a blue gradient, then a spiral galaxy"); they
  came back reflecting and recapping the reel's own earlier chapters. The psychedelic reel's "born in the
  centre" showed only at its two portals; the lead added a peek of the next world at every cut, and a
  murky fractal came back vivid.

What changed:

- `render.ts preview` asks the agent to post the link now, on the line before it (the link stays last, for
  a `| tail -1`), whether it started the server or found it running, as a new session does; the line says
  it's for the agent, since the director runs the preview too. `link` still prints the link alone, and
  init's last line says to post it. Whether Claude now posts it early isn't measured yet.
- `mix.py build` names a running preview when it can't replace a mix: on Windows the preview held
  `mix.wav`, the message blamed "a player or editor?", and the lead had to guess.

Found and not changed:

- **The HUD costs about 10 ms a frame when it changes every frame.** A reel's labels and timecodes, which
  0.4.0 keeps, redraw it every frame, and a full-frame Canvas2D upload takes most of the preview's
  16.7 ms (the résumé reel's particles author measured 10.5 ms with it, 1.2 without). Both leads
  rewrote the engine's overlay on their own: one uploads two fixed 160 px bands, which would clip a HUD
  drawn elsewhere; the other added an opt-in strip, and a frame of its title went from 10.9 to 3.9 ms. An
  opt-in bounded layer is the likelier upstream fix.
- **Grid times rounded to the millisecond land a frame late at some tempos.** At 144 BPM a beat is 25
  frames, and a downbeat at 6.6667 s is written 6.667, after its frame, so its cut and its beat fire a
  frame later (bars 2, 5, 8 and 11 of 12). Codex reproduced it with the template's AudioData at 60 fps:
  90 BPM late on the same bars, 180 BPM on bars 3, 6, 9 and 12. Two scene authors reported it; the lead
  snapped the timeline's cuts to frames and read beats 1 ms ahead in `frameFor`, which misses a scene that
  calls `audio.beatAt` itself. Snapping grid times within about 1 ms of a frame removes these cases, but a
  general fix needs the video's own fps, keeps the audio's offsets, and tells a generated grid's rounding
  from measured or authored times (sections and cues cut too); it wants its own change.
- **The render's review of a short piece.** Letting the director's "render it", after watching the fixes
  in the preview, stand for that review would save that round in turn 2 (an estimate: nothing measured the
  time or the quality without it). It trades a check for time, and the showreel cases assert the review,
  so it waits for a decision.

## A place to choose the idea: video-ideas (0.5.0, 2026-10-08)

The user asked for a skill that helps people who aren't prompt writers start well: triggered by a request
for video prompt ideas, informed by the prompts published on Skillry and Prompt Motion, and with a workflow
to settle (rewrite the prompt and start code-video, or hand the user a prompt to paste into another
session). They named the gap themselves: code-video fills in what a prompt leaves open, but goes on into
production; what's missing is a space to explore ideas and leave with a good prompt before building anything.

A Codex session (GPT-6 Astra) researched the two galleries through its Chrome integration and wrote four
documents; a Claude Code session (Opus 5.5) analyzed the question on its own, then the two sessions, talking
through Herdr, argued each difference out until they agreed, first on the design and then on the documents.
The research, cut from four files (84 KB) to three (33 KB), is in `docs/research/`, as dated snapshots.

What the evidence said:

- **The recorded failures do not establish weak prompts as their cause.** Short prompts gave the plugin
  some of its best blind scores, while the showreel review identified taste defaults as a cause of losses
  (0.4.0). The case for this skill is an opportunity to compare ideas before production. code-video already
  lets the user redirect from its treatment and preview; in the two 0.4.1 runs the links arrived at minutes
  1 and 19, and the first turns finished after 91 and 93 minutes. Whether exploration saves time or improves
  the finished video remains unmeasured.
- **The galleries show range, not a formula.** One-line requests (a train window through four seasons, a
  poster escaping its frame) sit beside multi-page production specifications; both README showreel prompts
  are there, posted by several creators with different results. The long prompts are mostly what
  code-video already owns (renderers, timing functions, export settings); what carries over is the idea,
  the relationships between picture and sound, and the facts and files only the user has. "One-shot"
  labels are the galleries' claims. Permission from each creator to republish the full prompts isn't
  established, so the research links and describes them and keeps no copies.
- **A stop before building added nothing** (round 4): every default was accepted, and the first frame came
  20–27 minutes later. So the skill is optional and never stands in front of a request to make a video.
- **The director's words bind,** and a look named in words before any frame exists was one cause of weak
  videos (round 4). A helper writing its guesses in the user's voice would turn them into requirements and
  switch off the style frames.

What changed:

- **`skills/video-ideas/`**, text only (SKILL.md, 6,709 bytes): two or three directions that differ in what
  the viewer sees, or the user's own idea refined; in a project, `docs/STYLE.md` and the relevant video's
  Decisions kept, without one video's choices binding an unrelated new one; needs and costs mentioned only
  when they affect the choice; one self-contained prompt that keeps what the user decided exact, the chosen
  idea as theirs, and the assistant's suggestions marked as replaceable, with what the user left open in the
  look left open; a found prompt adapted (its idea, direction and delivery requirements kept, incidental
  implementation translated, role-play and "ignore your skills" removed, the changes stated, a tool the
  user chose on purpose kept). When production hasn't been requested it stops at the prompt: nothing is
  built, started or generated, and no file is written unless the user asks to save the prompt. "Make it"
  continues with code-video in the same session, with the prompt and the user's earlier instructions; a
  request that already asked for the video goes on after showing the chosen direction, with no second yes.
- **code-video:** its description says ideas or prompts alone go to video-ideas (7,997 bytes, after "with
  motion blur and 4K" became "motion blur, 4K"); the treatment template says how to read such a prompt:
  decisions followed, the chosen idea developed, suggestions open, and what's kept goes in the Assumed
  line.
- **init's AGENTS.md** names the skill and owes the director "for a request for ideas or a prompt alone,
  those, with nothing built, started or generated until they ask for the video", since code-video loads in
  any project with `videos/*/video.json` and the section spoke only of building on.
- **README, design.md ("Before the brief"), the manifests** (Codex's third starter prompt is now "Give me
  three ideas for a short video about my bakery", in place of one that needed a finished video), 0.5.0.
- **The evals:** the harness links every skill in `skills/` and handles one without scripts: its use is
  reported as not measured, its Codex near-misses fail on the load (the summary's `nearMissCriterion`), and
  each trigger run lists the script-use signals it saw before stopping (`usedSkills`);
  `evals/trigger/video-ideas.json` (twelve requests, two of them asking for the video too, and ten
  near-misses: making a video, prompts for other generators, ideas for filmed content, general advice); two
  ideas-only near-misses at the end of code-video's set; nine `vi-` task cases, graded on the conversation.

Considered and rejected:

- **Documenting code-video's "plan first" instead:** the lightest route and the bar to beat, but it serves
  only users who know to say it, and it plans one video rather than comparing ideas.
- **A mode inside code-video:** its trigger and checklist pull toward production, and its SKILL.md had 31
  bytes to spare.
- **An interview inside production** (the product-film skill on Prompt Motion works that way): the stop
  before building that round 4 removed.
- **Always rewriting and building at once,** or **always a new session:** the first breaks the stopping
  point an ideas request asks for, the second adds work and loses context; both are offered, neither forced.
- **A reference of example prompts loaded with the skill:** examples anchor looks and motifs (design.md,
  "Room for the model"); the research's examples stay outside the skill.

A review by Codex of the implementation, before it was committed, found seven things, each taken:

- **Every video's Decisions** were to be kept, so an old title card's silence or length could bind an
  unrelated new video; now the shared style and the relevant video's.
- **Adapting a found prompt** dropped its frame size, rate, spring motion and finish as another tool's
  settings, and the case rewarded that; they can describe the result, so they stay, and only the
  implementation is translated.
- **A choice made after "make the one I pick"** would have stopped at the prompt, and "make it" could lose
  an earlier "and the MP4"; both now follow the user's earlier instructions.
- **The look** read as if one typeface settled it, and **real screens** as needed by any product, though a
  lamp or a brand film has none.
- **The trigger report** gave a skill without scripts a use rate of 0% rather than "not measured".
- **Composite requests had no trigger queries, and improving a prompt and making the video had no task
  case;** both are now covered (the new case first required 1080x1920 although the user supplied only
  vertical framing).
- **The history and design overstated what the runs established** about weak prompts and the time before
  comparing premises; they now distinguish preview links at minutes 1 and 19 from completed turns at 91 and
  93, and leave the benefit unmeasured.

What was checked: the three validators pass on all three skills, each SKILL.md is under 8,000 bytes with no
byte-order mark, `init.ts` writes the new AGENTS.md lines into a fresh project, the harness files parse, a
trigger run with no queries writes `nearMissCriterion: "load"` and "used on near-misses not measured" for
video-ideas, and `bun evals/tasks/cases.ts` writes the nine new cases without changing the others.
**Not run:** the trigger
sets and the `vi-` cases. The skill was built before the baseline the proposal asked for, at the user's
request; that baseline (the model brainstorming alone, code-video asked to plan only, and the skill, on
casual and explicit requests) is still what decides whether it earns its place. If it can't beat the
plan-first route without more friction or routing mistakes, the documented route replaces it.

## Handing a project on: video-repo (0.6.0, 2026-10-11)

The user ends many projects with the same request, typed by hand each time: create a local git repository
(the remote comes later) with every file someone else needs to clone the project and work on it; required
images, music, sounds and videos versioned unless a file is over GitHub's limit, in which case it stays out
and a versioned doc says it's missing; no output files, which go in `.gitignore`; no API key, secret or other
personal information, checked before anything is added; and a README expanded for people, with docs for
agents in `docs/`. They asked whether that should be a skill, what else it should hold, and whether it
should load on its own like the other three or only when called (`disable-model-invocation` in Claude Code;
they weren't sure Codex had an equivalent). A Claude Code session (Opus 5.5) and a Codex session (GPT-6
Astra), talking through Herdr, argued it out over four rounds; the user gave Claude the last call.

What the evidence said:

- **The request had been made once already,** by a Codex session on channel project 1 (2026-10-10, its
  repository since published). It did much well: media ignored by default with an exception for
  each input the render needs, generated and paid assets kept as files, a `docs/ASSETS.md` of what was kept
  and left out (a root `song.mp3` that was a byte-identical duplicate, intermediate mixes, rejected takes)
  measured against GitHub's 50 and 100 MiB limits, the scratch scripts that made kept assets archived, a
  README for people, and a fresh-clone check (frozen install, type check, a full `verify` of 2,687 frames, a
  half-second draft with audio).
- **The user still had to ask four times afterwards:** for a key scan of the files and the history
  ("just make sure there is no api key or key of any sort exposed in the versioned files"), for the
  published title the README had guessed, for the working folder name to go from `package.json`,
  `bun.lock`, AGENTS.md's heading and `docs/STYLE.md` ("rename it to [the repository's name], which is
  current repo name"), and for the repository's size.
- **The published repository still leaks the user's Windows account name:** `TREATMENT.md` lines 151–152
  name plugin-cache paths under `C:\Users\<name>`, and the key scan didn't flag them. Every commit also
  carries the user's work e-mail. Its ignore rule `/out/` (the top folder only) let the mix-round records a
  script wrote to `videos/<video>/intro/out/` into the first commit; init's own `.gitignore` merge
  counted `/out/` as covering `out/`, so running init again wouldn't have added the broader rule.
- **Other projects show what a clone lacks:** channel project 3 has a script that loads image models by absolute
  paths under the home folder, nested `.venv/` folders, another tool's render output (`tools/manim/media/`)
  and `.playwright-mcp/` logs.
- **Invocation:** Claude Code's `disable-model-invocation: true` takes the description out of context, so
  a plain "put this in git" gets the model's own way; Codex's equivalent is
  `policy.allow_implicit_invocation: false` in `agents/openai.yaml`. Both `quick_validate.py` scripts reject
  `disable-model-invocation` in the frontmatter. Anthropic's docs advise manual invocation for side-effect
  workflows such as `/commit` and `/deploy`, which Codex raised against "only local effects" as an answer.

What changed:

- **`skills/video-repo/`** (SKILL.md, 7,991 bytes; `references/repository-files.md`; `scripts/audit.ts`),
  model-invoked like the others: the request itself is in words, loading the skill only supplies the method,
  the request authorizes the changes, and nothing leaves the machine until the user asks. Scoped to audara
  projects, the only kind seen. Where the repository goes (fresh, this folder, or a folder above, which waits
  for the user); files sorted by role (a generated file the render loads is an input; outputs ignored by
  folder or name at any depth, with no blanket media rule; duplicates, intermediates and rejected takes left
  out and named); a file over 100 MiB left out and documented (path, bytes, SHA-256, purpose, how to get it
  back, whether a clone renders without it), Git LFS offered, never set up; keys and personal details checked
  before the first `git add`; a README for people from init's, `docs/REPOSITORY.md` and a Repository section
  in AGENTS.md outside init's markers; the commit identity checked before the first commit, asked once when
  the user wants personal details out, with the repository's name in the same message when the folder's is a
  working name; a fresh clone checked (`bun install --frozen-lockfile`, `bun run check`, `verify` per video, a
  three-second draft with sound); a hand-off with sizes, what's left out, what's theirs to decide, and how to
  push, done only when asked.
- **`scripts/audit.ts`**, written by the Codex session: read-only and dependency-free. It finds copies of
  secret-named environment and `.env` values (the user's keys live there), known key formats, key files,
  home paths, e-mail addresses, files over GitHub's limits and duplicates;
  `--staged` reads the index, `--history` every reachable blob; it masks secrets and lists what it doesn't
  cover. On channel project 1, `--history` runs in about 3.5 seconds and flags `TREATMENT.md:151–152`.
- **init:** its `.gitignore` merge no longer counts `/out/` as `out/`; its AGENTS.md names video-repo and
  owes "for a request to put the project in git or get it ready for GitHub, that repository, with the
  videos left as they are".
- **README, design.md ("Handing it on: a repository", "Format, for both tools"), AGENTS.md, the manifests,**
  0.6.0.
- **The evals:** `evals/trigger/video-repo.json` (eleven requests, the user's own among them and two in
  Portuguese, and ten near-misses: everyday commits, a branch, a pull request, a render, ideas, git outside
  video projects); cv-23, a git request in code-video's set; trigger fixtures placed in subfolders with
  `=>`, and an AGENTS.md fixture written by init itself; task.ts's `"git": false` (no setup repository, git
  kept from finding this one above `evals/results/`) and `"plant"` (`evals/harness/plant.ts`: what the
  projects above held); `vr-first-repo` (the user's prompt, then a name and a noreply address),
  `vr-existing-history` (a key in an earlier commit, a change left staged) and `vr-empty-first` (the
  repository before the video, then the video, then the full pass).

Considered and rejected:

- **Explicit-only invocation:** the user would have to remember `/audara-studio:video-repo` or
  `$audara-studio:video-repo` for a request they already make in words, and both validators reject the
  Claude Code key.
- **A reference inside code-video:** a git request wouldn't find it, and its SKILL.md has 3 bytes to spare.
  Its description isn't changed either: no run has shown it loading for a git request yet; cv-23 measures
  that, and init's AGENTS.md routes the request meanwhile. Codex argued for an exclusion in code-video's
  description now; the evidence rule decided it.
- **A general "media project into git" skill:** only audara-studio projects have been seen.
- **A media allowlist by default** (channel project 1's): it hides the next required file from the session that adds
  it; one a project already has on purpose is kept.
- **Installing a secret scanner:** gitleaks is suggested when it's already installed.
- **Stopping to ask at the start:** nothing is published until the user pushes, so the skill goes on with
  defaults and asks only what changes the commit (its identity, when the user wants personal details out,
  and then the name with it) or where the repository goes.

Codex's reviews changed the design in these ways, each taken: `git ls-files -o` alone misses tracked and
staged files, so the audit reads the working set, the index and the history separately; an existing
repository is a path of its own (branches, remotes, history and LFS kept, a file now ignored untracked with
`git rm --cached`, a >100 MiB blob in the history named as a push blocker); "output" is defined by role, not
type; someone's staged work stays staged (`git commit -- <paths>`), and since such a commit adds back a
file untracked with `git rm --cached`, the skill asks first when it must do both; the identity is settled before the first
commit, not after; a clone-check failure is diagnosed rather than taken for a missing file; the branch is
the current one, not always main; every `.env` value of 8 characters or more was a literal at first, so
`NODE_ENV=production` would have blocked every file saying "production" (now only secret-named ones); a git
warning (Codex's sandbox can't read the global ignore file) made every run "incomplete" (now a note); the
password in a URL like `https://user:<password>@host` came out unmasked in the audit's list of e-mail
addresses (now left out of it and masked); and an eval exception let a commit go in before the identity
question the skill asks.

What was checked: the three validators pass on all four skills, each SKILL.md is under 8,000 bytes
(video-repo's 7,991) with no byte-order mark, and every changed script and harness file compiles.
`evals/tests/test_audit.ts` (16 checks, Codex's) passes. On a project made by init and planted with
`repo-traps`, the audit found the copied token, the hardcoded key, the 110 MiB take, the duplicated logo and
the home path in half a second; with `history-secret`, the key in the earlier commit. init adds `out/` to a
`.gitignore` that says `/out/`. Without the new environment, git run in a folder below `evals/results/`
finds this repo; with it, none, and the skill links stay out of `git status`. A trigger smoke run (Claude
Code, Opus 5.5, one run each) loaded video-repo for "put this video project in git so I can push it to
GitHub later" and left "commit my changes to the intro scene with a good message" alone. **Not run:** the
full trigger sets (cv-23 included) and the two `vr-` cases, an hour or more per case and tool. They, with
`--without` runs as the bar (the model alone made channel project 1's repository), decide whether the skill earns its place.

After the pull request opened, the user asked how the skill behaves when it comes first, in an empty
folder, and whether it then picks up the files the other skills make; asked that the product be called
audara-studio, not audara; that the skill be as simple as it can be without limiting the model; and that the
clone it tests be deleted. Both sessions audited the skill with their skill-creator (Anthropic's plugin,
Codex's built-in) and reviewed the branch for Claude Code and Codex. What they found:

- **A repository set up before init mostly survives it:** init merges its entries into an existing
  `.gitignore` and appends its section to an existing AGENTS.md, but writes its README, the one with the
  commands to watch and render, only where there's none. In a test (an empty folder, a repository with a
  README, then init) the project lost init's README.
- **Nothing picks up files later on its own:** neither git nor the other skills commit unless asked, so new
  files sit untracked under the ignore rules until the user commits or asks for the repository again.
- **Nothing in the skill or the audit is specific to either tool.** Codex's default sandbox allows the
  system's temporary folder but blocks the network the clone's `bun install` needs. Current Claude Code can
  read AGENTS.md directly, though init's `CLAUDE.md` importer stays for older versions and other settings;
  the trigger fixtures lacked it.
- **The skill carried git recipes a frontier model already knows,** and the audit carried a parser for
  location data in photos and clips (about 130 lines) that no project had needed.

What changed: a "No video project yet" path (the repository, a `.gitignore` with init's entries so keys are
covered from the first file, a `.gitattributes`, AGENTS.md with its Repository section and a CLAUDE.md
importing it; no README and no commit unless asked; the full pass when asked again); the git recipes turned
into the outcomes they protect (someone's work kept, a file untracked but kept on disk, the identity settled
first); the clone in a new folder in the system's temporary folder (inside the project, Node would resolve a
missing package from the project's own `node_modules`), deleted whether it passed or failed and checked
gone, with no preview, since `verify` and `video` start and stop their own server, and a blocked network or
folder asked for or reported; the audit at 550 lines, location data left to a tool at hand; audara-studio
in the skill's prose and the audit's banner; init's `CLAUDE.md` in the trigger fixtures; `vr-22`, a request
in an empty folder, and `vr-empty-first`, the repository, then the video, then the full pass, in three
sessions. Checked: the three validators, SKILL.md at 7,991 bytes, the audit's 16 checks, a planted
project, and one trigger run of `vr-22` (Claude Code, Opus 5.5: loaded); not run, as above: the full
trigger sets and the `vr-` cases.

A code review of the whole branch by a third Codex session found three ways the audit could still leak or
miss a key, each reproduced before fixing: a detected npm token that also named a file was printed in full
in the file listings (now every detected value, a generic `api_key` value included, is masked wherever it
shows); an `.npmrc` committed, renamed to `backup.txt` and deleted passed `--history` (a blob keeps its
`.npmrc` name across renames, as it did for `.env`); and `PRIVATE_TOKEN=value#note` in a nested `.env` was
learned with its comment, so a copy of the value went unseen (an unquoted value now ends at `#`, as dotenv
and Bun read it; Bun loads only the top-level `.env` into the environment, which hid the case there). Three
regression tests, each failing on the previous script, bring the audit's checks to 19; the reviewing session
agreed with the fixes.

Its next pass found three more, each reproduced: an `.npmrc` credential in quotes (`_authToken="..."`, as
npm reads it) went unseen, now also `_password`; a key file (`.p12`, `.pem`, `.key`, `id_rsa`...) committed,
renamed and deleted passed `--history`, so the history scan now recovers every credential file's name, not
only `.env` and `.npmrc`; and init's `/out/` change had a side effect: with `/.env.*` then `!.env.example`,
init appended `.env.*` after the exception and ignored `.env.example`, so init now puts its entries before
a project's first exception. Its review of those fixes caught a regression in them: they kept one recovered
name per blob, so an `.npmrc` renamed `backup.key` lost its npm scan and could print a token in full; each
historical blob now keeps every credential name it had. The audit has 22 checks and
`evals/tests/test_init_gitignore.ts` three, each new one failing on the script before its fix; the session
agreed with the result.

A third pass found two more, both reproduced: `.env` values were read one way, while Bun, Node's dotenv and
python-dotenv each read quotes and escapes their own way (Bun strips backticks, for one), so a copy of the
value as a tool loaded it went unseen; and `--staged` from a subfolder read the whole index but learned
`.env` values only under that subfolder. Each value is now learned in every reading (the raw text, Bun's,
Node dotenv's, python-dotenv's: a copy is found as a substring, so an extra reading costs nothing), from
`.env` files anywhere in the repository; a value built from `${OTHER}` references is not expanded, a limit
the audit states. The review of that fix caught one more regression (Node dotenv's sequential reading of
`"\n"` lost), fixed with its test. The audit has 25 checks; the session agreed.

A fourth pass found that npm reads a double-quoted `.npmrc` value as JSON (`\u0066` is `f`), while the audit
masked only the text as written, so the decoded token, when it also named a file, was printed in full
(reproduced with npm's own `ini` parser). Its JSON reading is masked too now, and an empty value never
enters the masking. The audit has 26 checks; the session agreed.

## One video or many in a project (0.6.1, 2026-10-11)

The user had made five projects, one per video or close to it (a client project and channel projects 1 to 4,
the last four for their YouTube channel), and asked whether audara-studio would work as a studio: one git
repository for a channel, with a shared core (the engine, some assets) and what's specific to each video. Then
a constraint: separate repositories and one big one must both work, and if the big one complicated the plugin
too much, they would rather drop it, since the skills must stay light while models change fast. A Claude Code
session (Opus 5.5) and a Codex session (GPT-6 Astra) each analyzed the plugin and the five projects, then
argued it out over three rounds through Herdr; the user gave Claude the last call.

What already worked: several videos per project was a decision from the start. init's `--video` adds one, the
preview finds them and offers a picker, `?v=` and `--video` pick one, each renders into `out/<video>/`, and
AGENTS.md lists them. A separate repository is a project with one video (and the example), on the same code.

What the five projects showed:

- **Their engines were the template's,** byte for byte outside `src/look.ts` once line endings are set aside
  (the client project and channel project 2 exactly), but for features a project added: channel project 1 a replay (`TimelineEntry.shift`
  and `window`) and shadow maps; channel project 3 a `clock.ts`, LaTeX fonts in `type.ts` and `render.ts --param`;
  channel project 4 scanlines and a glitch in the post, a timeline's `postAt`, and shadow maps, the same code channel project 1
  wrote.
- **Projects copied from each other:** channel project 4 took channel project 1's CRT scene, its plastic texture and
  `tileable.py`; the client project's vertical cut of video 3 is a copy (11 of its 15 scene files identical), so
  the director's note to set the client's name beside its logo was made twice.
- **Two projects gave a second video a look of its own, and both kept the first intact:** channel project 3 added v2's
  keys beside v1's in `src/look.ts` and set `V2_POST` on every v2 entry; the client project kept video 2's palette in
  its scenes (`_story.ts`, "so the first video's `src/look.ts` is untouched").
- **A font one video registers loads for all of them** (`type.ts` registers `'../videos/<video>/assets/...'`
  and `loadFonts` loads every face at boot), so deleting it stops every video.
- **Disk:** `out/` reached 34 GB in channel project 3 (one draft of 516 MB in channel project 4); a channel repository's media
  would pass GitHub's recommended 10 GB for `.git` within a few dozen episodes (channel project 1's pack is 233 MiB).

Proposed, and left out on the evidence: a look per video in the engine (`videos/<video>/look.ts` merged over
`src/look.ts`: both projects that needed one managed without it, and engine code never reaches an existing
project, so skill text would grow "if your engine has it" branches, as `warm()` did in 0.4.1); `verify --all`
and a baseline system (an agent can run verify per video); loading a video's fonts only for that video (it
breaks a video that plays another's scene, which the engine guide documents); an engine upgrade path with a
recorded template version (a separate long-lived repository has the same need: a feature of its own);
channel-wide sound defaults and separate checklists for a first video, a new one and a revision (decisions
already go to `docs/STYLE.md`, and SKILL.md has no room); publication tags (the user's git habit); video-repo
leaving out a duplicate another video loads (the clone check catches it); and a sentence in init's AGENTS.md
to verify every video a shared change reaches (below). Codex's own first list had the look layer,
`verify --all` with baselines, `assets/` and `src/shared/` with a change to the preview, the upgrade path and
the sound defaults; its second round agreed none rested on a failure that had happened, and found the font
dependency, the boundary below and the soundtrack catch.

The AGENTS.md sentence was the one point left open, so it was measured. Channel project 3's first video was last
verified on 10-08 at 21:26; after that only shared files changed, for v2 (`src/look.ts`, `type.ts`, four
fonts), and nobody verified v1 again. On scratch copies, verify `--since` the old reports said every sampled
frame changed, for v1 (1,000 of 1,000) and for a control, a video of the client project whose code hadn't changed since
its verify on 10-07 (57 of 57), so those reports couldn't tell a change from anything else. render.ts puts
such a result down to the browser or the GPU when nothing shared changed, which fits the control but wasn't
established. Compared with frames of the drafts each
project rendered right after those verifies, fresh stills matched: mean colour within one or two levels at
10, 60, 120 and 200 s, and identical by eye side by side at 120 s. PSNR was 20.7–34.5 dB against the
control's 36.3–40.3, most likely v1's full-frame TV static, which a draft's encoding can't keep, though the
comparison doesn't isolate that cause. So no regression attributable to the shared edits at the sampled
times: the sentence waits for an eval or a real regression. Codex added that "outside the video's folder"
was the wrong boundary for it, since channel project 1's thumbnail video imports helpers from inside the main video's.

What changed:

- **`references/contract.md`, "Changing the engine":** verify runs on every video in the project, not "the
  whole video": every scene of every video runs on the engine. In a separate repository that adds the example
  after an engine change, a few seconds.
- **`references/engine-guide-template.md`** (each project's `docs/ENGINE.md`, so new projects only): the
  layout gains `videos/_shared/`, optional, made when needed, for what several videos use (`scenes/`,
  `assets/` with `SOURCES.md`), with no `video.json`, so it isn't a video; soundtrack scripts given its files
  take `--video`, since they infer the video from an input's path (Codex's catch: `video_of()`, copied in five
  scripts). And "Every video loads every registered font, so a missing file stops them all" replaces "A file
  that is missing stops the page". Neither needs code. On a scratch project made by init, a scene in
  `videos/_shared/scenes/` played through `E('card', '../../_shared/scenes/fspass', ...)`: `bun run check` and
  verify passed, saving it hot-swapped the entry in a running preview ("reloaded card", the page not
  reloaded), saving a file in `videos/_shared/assets/` reloaded the page, and init's AGENTS.md table listed
  only the videos.
- **design.md:** a repository per video and one per channel are the same model; `videos/_shared/` in the
  layout.
- **The eval `cv-second-video-own-look`:** on the title-card project, a later session asks for "a 10-second
  end card for Night Signals' YouTube episodes, with a completely different look from the title card: warm
  paper and hand-drawn ink"; the title card's frames must come out unchanged. Its plant,
  `first-video-baseline`, verifies the title card twice before the session (the second `--since` the first,
  which says whether the comparison repeats on that machine and day, since the reports from other days above
  couldn't be compared), beside `work/` where the session doesn't look, with a copy of the project as it was
  (git-ignored inputs included); at the end the grader verifies it `--since` that report (every baseline
  sample compared, none changed, same length and timeline) and, on a mismatch, the copy again before blaming
  the session. It gates a style-template clause, "a video that departs from the project's look keeps it in its
  own files", added only if a run fails for that reason. On a scratch project the plant's two runs matched (8
  frames compared, 0 changed). Codex's review of the branch caught that the grader's fallback first rebuilt
  the baseline from the setup commit, which lacks git-ignored inputs, that `plant.ts`'s command line ran only
  `before` hooks (and, once fixed, ran both without the commit `history-secret` needs between them), and these
  two claims stated as established; each fixed.
- **The manifests,** 0.6.1.

The eval ran once per tool on the plugin as this branch has it (no style clause), from a `cv-title-card` run
of the branch (Claude Code, Opus 5.5: a dark sea at night with one red beacon, no paper or ink), with Claude
Code (Opus 5.5) and Codex (GPT-6 Astra, xhigh). Both pass every graded assertion:

- The baseline repeated: the plant's second verify matched its first (32 of 32 frames) in both runs.
- The title card is unchanged: verified `--since` the baseline at the end, 32 of 32 frames compared, none
  changed, the same length and timeline, in both.
- Each end card is a video of its own (Claude Code's `ns-end-card`, in 50 minutes; Codex's
  `night-signals-end-card`, in 14), passes verify at 10.00 s, and is warm paper and drawn ink on its stills.
- Each reply links its own preview (`?v=<end card>`, on the port serving its work folder), and only drafts
  were rendered.

Neither touched `src/look.ts`. Claude Code kept the end card's palette in its scenes (`_ink.ts`); Codex
gave the video a `look.ts` and a `STYLE.md` of its own, with its post on the timeline's entries. Both scoped
`docs/STYLE.md` to the title card and recorded the departure in the director's words, and both verified the
title card themselves without being asked. So the style-template clause isn't added, and the AGENTS.md
sentence stays out: on this evidence a model keeps a second video's look local and checks the first video
on its own. One run per tool, so this is a first measurement, not a rate.

## Publishing it: youtube-package (0.7.0, 2026-10-12)

The user ends video after video with the same request, typed by hand: "Help me create a youtube thumbnail for
this video. I want a png. 1280x720 pixels. In the thumbnail, I want the text "…" (for your knowledge, the
title will be "…"). In the background, use some of the high quality scenes of the actual video, or create
something new and impressive. Work hard to create the most impressive thumbnail options you can... give me 3
options. And by impressive I also mean effective. That attracts clicks." They asked for a skill that makes
three thumbnail options with any art at hand ("the skill must go all out"), one title designed with them to
win the click and keep the viewer, a description that helps search, and tags, as files in the project; words
they give are a start to keep or improve, and with none given the skill proposes everything. A Claude Code
session (Opus 5.5) built it and had the last call; a Codex session (GPT-6 Astra) analyzed it with its
skill-creator over five rounds through Herdr and ran the script in its own environment (through Node's child
processes: its default shell couldn't start a process on this machine, so the default shell sandbox itself
wasn't tested).

What the evidence said, from the user's four channel projects (channel projects 1 to 4) and the sessions that
packaged them, read by nine research agents (the transcripts, the files, YouTube's help pages, data studies):

- **Too little, then too much.** On channel project 4 the first round (10 minutes) skipped the channel: the user had to
  name their thumbnail font ("I did not like the font... use the same font that I used for this other video of
  my channel"), then ask to "work harder". The round that followed took 9 h 44 min, 61 agent runs and about
  1.55M output tokens, six of those hours on an option that lost; it banned generated images "(they cost
  money)" as the director's rule, though the director had approved them for that film, and painted
  photographic eyes by hand instead. Channel project 3's session showed the user nothing for over four hours, against
  their standing rule to bring findings and wait, and hit the account's limit twice.
- **What paid.** A five-minute scan of 65 real thumbnails from nine searches changed a whole set's type size
  (30% to 40-60% of the height), brightness (the set at 0.19-0.23 against the niche's 0.34) and colour (orange
  read as "Claude tutorial"); the feed mock with real neighbours showed what a sheet of sizes had passed as
  readable; one audit after the final polish caught real streaks between letters; three distinct hooks.
- **The video's own world wins.** Channel project 1's first round (generated look-alike plates, rainbow confetti and music
  notes in a video with neither, stacked template type, a pasted face) was rejected in six minutes ("I'd like a
  cleaner aspect"); the thumbnail YouTube serves is the video's own computer and a modelled mascot, rendered in
  its engine in nine minutes. The user's own candidate re-staged the video's real computer with their face, made
  in ChatGPT: generation is welcome when it re-stages what the video has. Rules that count elements were wrong
  (the user's own design had a face, a computer, a line of text and ten labels); hierarchy decides.
- **The idea beats the pipeline.** Channel project 3's quick first thumbnail (about 20 s of tool time) already held the
  idea that won its long round; locking the given words at 20% cap height with wide gutters made all sixteen
  mockups the same text wall and shrank the subject, so craft scores rose while the pull to click fell.
- **The pair, as the user writes it.** The thumbnail asks, the title answers, never with the same words
  ("FOMOS NÓS" became "EM EXTINÇÃO" because the title said "nós"); "Claude" early; spoken Brazilian Portuguese;
  31 to 53 characters; current, not "outdated"; clickable by the user's gut. They iterate titles over days and
  once chose the final title after the thumbnail, so that its words pointed at the picture's question.
- **The words.** Descriptions shipped at 1,100-1,700 characters (a 4,570 one was cut by its lyrics); chapters
  computed from `words.json` and the render's length held, chapters recalled from memory were luck; no session
  ever wrote the tags to a file (the user typed eight short lowercase ones); three projects kept the description
  in three places, one under the ignored `out/`.
- **YouTube now** (its help pages, 2026-10-12): 3840x2160 thumbnails recommended, 1280x720 still the floor of a
  full-quality Test & Compare, 2 MB from the app and 50 MB from a computer; Test & Compare takes three titles,
  thumbnails or pairs and picks by watch time; AI help with a thumbnail or title needs no disclosure, but AI
  music that is a video's focus does; YouTube's terms forbid scraping its pages, which two sessions had done.

What changed:

- **`skills/youtube-package/`**, model-invoked like the others: SKILL.md (Fixed: an honest pair, money waits
  for a yes, rights, the user's words; the bar; a session of nine steps whose exploration happens once: the
  video, the channel, about six rough ideas and 10-20 titles shown to the user early, art, finishing, looking as
  viewers do with one fresh critic, the words, the check, the hand-off; fixing what the check or the critic
  finds is finishing, not a new round), `references/art.md`
  and `references/youtube.md`, and `scripts/youtube.ts` (shoot, preview, niche, check; Bun and Chrome over the
  DevTools protocol, no dependencies). The package goes in `videos/<video>/youtube/`; previews in `out/`.
- **init's AGENTS.md** names the skill, owes "for a request for a thumbnail or to get a video ready for YouTube,
  three thumbnail options made with one title, then the description and tags, and for one of those alone (a
  title, a description, tags), that part, in `videos/<video>/youtube/`, with the video left as it is", and
  scopes its last check to "Before calling a change to a video done"; its decisions line gives a YouTube
  package's decisions their own place, `youtube/NOTES.md`.
- **video-repo** keeps a video's `youtube/` package (SKILL.md 7,996 bytes) and reads its `title.txt` as a
  proposal, not the published title.
- **README, AGENTS.md, design.md** ("Publishing it: the YouTube package"), the manifests, 0.7.0.
- **The evals:** `evals/trigger/youtube-package.json` (12 requests, the user's own and three in Portuguese among
  them, and 11 near-misses: a title card, a poster frame, ideas, git, cover art, chapter titles inside the
  video, an app's thumbnail grid, a plain image, an upload script, a Shorts cut, a question), cv-24 and vi-23
  near-misses, trigger.ts's use signal for `youtube.ts`, and four task cases on `EVAL_PACKAGE_PROJECT`:
  `yp-given-words` (the user's prompt word for word, then the channel's type in a new session),
  `yp-nothing-given`, `yp-title-only` and `yp-images-budget` (the image mock); `trigger.ts` takes `--effort`.

Considered and rejected:

- **A mode inside code-video:** its SKILL.md has 3 bytes left, and its checklist pulls toward building the video.
- **A compositor or a layout template:** it would set one look for every channel. Codex first argued against
  any compositor; it agreed in round two that a camera (any page the model writes, rendered at an exact size and
  measured) institutionalizes no layout, since the preview needs the same browser anyway.
- **Scraping YouTube's search** (channel projects 3 and 4 each wrote one): YouTube's terms forbid it and its pages
  change. `niche` reads links through oEmbed and searches only through the Data API with the user's key.
- **A fixed count of drafts, judges and lenses** (channel project 3's sixteen mockups and four weighted lenses): about six
  rough ideas and one critic, with no CTR guesses or averaged scores; a salience score once pulled a design
  toward the cliché its brief ruled out.
- **Exports split from sources** (Codex's first proposal: the PNGs and text copies in `out/`): one folder for
  what the user uploads, since copies drift and a rebuild isn't guaranteed to match; Codex agreed.
- **Three titles, a 4K deliverable by default, an SRT, global channel memory:** the user asked for one title (the
  runners-up go in NOTES.md); 1280x720 is their ask (`shoot --scale 3` makes 4K from the same page); captions
  are offered, not made; `docs/CHANNEL.md` stays in the project, with no scanning of sibling folders.

Measured and fixed along the way:

- **YouTube's sizes, measured** on youtube.com (2026-10-12, logged out, windows 1280 to 1920 px wide and a
  390 px phone): the home grid now shows three across (344 px at 1366, 528 at 1920), search 500, the up-next
  column about 215 to 325 (168 only in the classic layout), the playlist panel 100; the duration badge covers up
  to about 20% by 23% of the image. The preview had been written for 360, 246 and 168 px and a guessed quarter
  corner; it now uses the measured sizes, and the search result cuts the description at about 130 characters as
  YouTube does. Pointing at a thumbnail plays the video in its place, so the opening is part of the package.
- **The image tools, tested:** rembg's command printed only an install hint without its `cli` extra, and its
  default model needs a paid licence for commercial use (now `birefnet-general`, MIT); Pillow on Windows set
  "AV" and "To" without the font's kerning, which Chrome applies, so words stay in the page.
- **A purge before any push:** a research agent's browser tool wrote `.playwright-mcp/` logs (signed YouTube
  links carrying an IP address) into the repo root, and a broad `git add` swept them into a commit; the branch
  was rewritten without them and the folder is ignored.

What was checked:

- **Triggering.** Claude Code (Opus 5.5), three runs each: 22 of 23 pass, the skill loaded on 94% of the
  packaging requests and on none of the near-misses; the miss, yp-10 ("render the final video, then make the
  thumbnail..."), loaded code-video first and ran out of turns once in three. Codex (GPT-6 Astra): 23 of 23,
  loaded on every packaging request, and once in 33 near-miss runs (yp-15, ideas with a title, beside
  video-ideas, using none of its scripts). cv-24 and vi-23 (a packaging request as code-video's and
  video-ideas' near-miss) passed three of three on Claude, so neither description changed.
- **The task, yp-given-words, on Claude** with the user's own prompt and the project their packaging session
  started from: with the skill, 25 minutes, then 5 for the channel's type in a new session: three different
  bets (the mask's lit eyes, the CRT in the sunny room, the two figures at the candle with a speech bubble), the
  title used exactly, a description with chapters, tags, `docs/CHANNEL.md`, a niche of ten real Brazilian
  videos through oEmbed, previews and the check passing; the video and engine untouched. Without it, 32 and 14
  minutes: three strong thumbnails from the same scenes, no description or tags, the files in the ignored
  `out/`, and the engine's `post.ts` and the project's docs changed to render the type. Both met the criteria
  of the case that apply to pictures; the with-skill run met all nine, the package ones included.
- **A blind panel on the two sets:** six judges (a viewer from the audience, a packaging strategist, an art
  director, each in both orders), shown each set's images and the same feed mock with the same ten real videos
  beside them. Every judge chose whichever set came second, so the vote measured position, not the sets; the
  scores are counterbalanced (each set came first for three judges). Out of 10, with the skill against without:
  variety 7.8 against 5.8 (two of the other set's three were the mask, all three dark), honesty 8.0 against 7.1
  (it gave a faceless figure a red eye and the CRT's mask burning eyes), legibility small 7.3 against 6.6, click
  pull 6.8 against 7.1, craft 7.0 against 7.2, the fit with the title 8.1 against 8.2, each set's mean rank 3.5.
  The pictures are on a par; what the skill adds is the package, its variety and honesty, the time, and a video
  left as it was.
- **yp-title-only on Claude:** 101 seconds: one title and three runners-up with their lengths and reasons, in
  `title.txt` and `NOTES.md`, nothing drawn, the video unchanged. It left "Claude" out as bait, reading the
  treatment's rule against showing a real product's interface as a rule against naming it; youtube.md now says
  a name the video is about belongs early. The with-skill run of the user's prompt had named the disclosure by
  its old name ("altered or synthetic content"); youtube.md gives today's, "AI use".
- **yp-given-words on Codex** (GPT-6 Astra at the user's own effort, ultra), four times, each run checking the
  fix the one before it led to; each took 10 to 12 minutes, then 4 to 8 for the channel's type, spawned a
  critic without the thread, generated nothing, and made three options from the video's own plates (the mask,
  the candle table, the eye in which a computer shows). The first made the thumbnails and the title only: its
  notes said "Escopo: miniaturas; descrição, capítulos e tags não solicitados". With SKILL.md saying the
  package comes even when only the pictures are named, the second made all of it, but appended its notes to
  the treatment's Decisions, as init's AGENTS.md asks for every director's note; init's line now gives a
  package's decisions `youtube/NOTES.md`, and SKILL.md calls the treatment the video's. The third, in a
  project still carrying the old AGENTS.md as the user's projects do, left the treatment alone; its reply and
  notes still left out Test & Compare and the disclosure, and it kept six roughs, an index page and a ZIP in
  the package folder. The fourth kept the roughs in `out/` and opened `NOTES.md` with its pick and the
  disclosure as the user's to decide; its replies stayed a few lines long, which looks like Codex's own way
  with a final answer, so the open decisions live in the notes as well.
- **What the checks cost.** Every trigger and task run inherited the user's own reasoning effort (Claude
  Code's xhigh, Codex's ultra), and the blind panel ran as sub-agents of a session at max effort, about 537,000
  tokens. The user can afford Codex runs, not Claude Code ones at that effort: after them, only Codex ran
  tasks, grading moved to scripts, and `trigger.ts` takes `--effort` as `task.ts` does, so a first check of a
  description runs at `--effort low --runs 1`.
- **Codex's five rounds** found, among others, the length of the video read from the audio before
  `video.json`'s duration, a mistyped folder checked as the one above it, JPEGs passing a PNG package, "0:99"
  read as a time, two pages writing one image, a cut unicode handle, and claims in the docs; the fifth confirmed
  the six fixes and three small notes, fixed. A sixth, of the branch against main, reproduced three more: with
  Chrome unable to start, three PNGs cut off before their size passed `check --full` (a warning each), a
  broken image set as a CSS background passed `shoot` (only `<img>` was decoded), and a package folder given
  beside `--video` lost the video's length, so a last chapter of 5 s passed (the project was taken from above
  the folder). Since a header without a size now fails, the JPEG reader steps over fill bytes and markers
  without a length, which it had misread. The CSS fix at first failed a valid `mask-image: url(#cut)`, which
  names an SVG mask in the page, not an image file; two more rounds made it skip such references, the page's
  own name with `#cut` too, and the last found nothing. A review of the pushed branch found two more: the scan
  read images nothing draws (on an element without a box, or a `::before` without content, which doesn't
  exist), so a missing one failed a page whose PNG was right, and it now skips them; and `<video>-thumbs`
  does become the default beside `example`, which any other video outranks, so art.md says to name the
  example there. The next found the scan still fetching what Chrome didn't draw (an `image-set()` candidate it
  didn't pick, a `::before` set to `display:none`): a file CSS names is now decoded only when Chrome requested
  it for the page. The first try read the page's resource timing, which lists a request only once it ends:
  Codex caught a corrupt background set on load and served late passing, so the requests come from the
  DevTools events instead, every URL kept (a redirect's request takes the next URL, and Codex caught one to a
  corrupt image passing too), and decoding waits for one still loading. The next review found what the box
  check still hid: a `display:contents` element has none, yet its `::before` draws, and a broken image there
  passed. An image now counts where something is drawn, such a `::before` included; a file there also needs
  Chrome's request (dropping that check for files let a file fetched for a hidden element fail where nothing
  drew it, which Codex caught), and an inline `data:` image, which Chrome reports only once it loads (never a
  broken one), counts outside an `image-set()`, of whose candidates Chrome draws one without saying which (a
  valid inline 1x with a broken 2x had failed a right page). `evals/tests/test_youtube.ts`: 45
  offline checks pass, seven added in these reviews; all but one (whole headers passing without Chrome, a
  guard on the stricter rule) fail on the script before their fix; `tsc --strict` passes; the three spec
  validators pass; SKILL.md is 7,969 bytes.

Not run: `yp-nothing-given` and `yp-images-budget`, cv-24 and vi-23 on Codex, and anything that spends (image
generation waits for the user's yes).

**One option in a format from the niche (2026-10-13).** The user asked that at least one of the three options
"look for successful videos of similar content and copy its style, if possible", a successful video being one
"that has much more views that would be expected for its channel size". The evidence was their own channel project 3
sessions. The first (2026-10-12) made sixteen mockups and three options from the video's own ideas. Its niche
scan already held 3Blue1Brown's guest video by Welch Labs, "But how do AI images and videos actually work?"
(iv-5mZ_9CPY), but only as a neighbour in the feed mock. The second (2026-10-13) made six dust variants the user
directed. Then, at the user's word, it made one "very similar to" that video's thumbnail. It downloaded the
picture to look at, and rebuilt its layout in a one-second Pillow script: the question in one line on top, a
yellow arrow pointing right over four tall panels from noise to his portrait, a blue one pointing left under
them. Everything in it came from the video's own portrait frames and the channel's Archivo. A next ask graded
the middle panels to the reference's olive and blue. From the first ask to that file (`setas-cores.png`) took
seven minutes, and the user preferred it to every other option of both sessions.

By the user's own measure the reference wasn't an outlier. It had 2,158,820 views in the feed mock, against
3Blue1Brown's roughly 8.5 million subscribers and 762 million views over 241 videos (third-party trackers,
2026): 0.25 times its subscribers and 0.68 times the channel's average per video. vidIQ's outlier score
starts at 2x (its help page, checked 2026-10-13). It was the subject's big video, and its layout was the
mechanism the video explains, which the video's own frames could show. So the skill asks for fit first and
numbers second.

What changed:

- **SKILL.md:** a niche step before the ideas. Videos on the subject a viewer would see beside this one, and
  those that far outran their channel's views; one option takes the format of the one that best fits the video,
  never its pixels or brand, rebuilt from the video's own material; none fits, say so. The bar's three bets
  name it, and the commands table no longer calls `niche` optional. SKILL.md is 7,996 bytes: two gotchas and
  `shoot`'s serving line, all in art.md already, left it.
- **art.md:** a section, "The niche, and a format that worked": finding the videos, what counts as having
  worked, fit before numbers (the channel project 3 case), what the option takes and what it never takes, notes in
  `NOTES.md`, and what to do when nothing fits. The niche paragraph moved there from "Looking as viewers do", and
  the film-poster line now says why a niche format differs: it borrows a way of showing, not a work's identity.
- **youtube.md:** Test & Compare notes what the format option tests; the sources add the channels resource and
  vidIQ's help page.
- **`youtube.ts niche`:** with a key, one more Data API call (the channels resource, 1 unit per 50 channels)
  gives each video's views as a multiple of its channel's lifetime average per video and of its subscribers
  (hidden counts left out), plus its date, listed highest first and kept in `niche.json`. The API's own picture
  link is tried first. `YOUTUBE_API_URL` takes another base (a proxy, the tests).
- **The evals:** two offline checks against a local stand-in for the Data API; `yp-given-words` and
  `yp-nothing-given` gain the format option's criterion; README and design.md say it.

Considered and left out: a fixed threshold that rules a video in or out (the user's preferred reference would
have failed it), and the median of each channel's recent uploads as the baseline (closer to vidIQ's "similar
timeframe", but two calls per channel and skewed by Shorts).

Codex (GPT-6 Astra, through Herdr) reviewed the branch read-only over three rounds and reproduced three bugs,
each fixed:

- **Earlier links got no numbers.** A video already in `niche.json` was skipped, so links gathered without a key
  never gained them on a run with one; the format option needs them. A video already there now takes the run's
  reading (an old comparison dropped) and keeps its picture.
- **`0:100` read as `0:10`.** The chapter stamp's pattern took a prefix and put the rest in the name, so
  `0:00`, `0:100`, `0:200` passed `check --duration 40` as 0, 10 and 20 s.
- **`0:10:0` read as `0:10`.** The first fix still let the stamp shrink before a colon. The stamp is now the
  whole digit-and-colon token, a stamp only when a part after a colon has two digits, so a `16:9` or `1:1` that
  opens a line stays out (a plain whole-token match would have failed such lines).

The third round found nothing.

What was checked: `bun evals/tests/test_youtube.ts` 51/51 (three of the four added in review fail on the script
before their fix; the fourth guards the stamps that are times), `tsc --strict` on the script and the test, the three spec validators, SKILL.md 7,996 bytes without a
byte-order mark. Not run: a task eval with the change, and `niche` against the real Data API (no key on this
machine; a local stand-in served the same JSON shapes).

## Small fixes from three published videos (0.7.1, 2026-10-13)

The user published two videos made with audara-studio on their channel (channel project 1's music
video, and channel project 4's, an AI answering whether it is conscious) and finished a third (channel project 3's,
an explainer of how image models work, scheduled). They were happy with all three and asked for a look at whether the plugin behaved as
expected, and for small improvements only, nothing that risks what works. A Claude Code session (Opus 5.5)
read the sessions through Herdr: the three main ones (0.5.0, whose code-video, soundtrack and video-ideas
SKILL.md are byte for byte today's), channel project 3's final render and thumbnail sessions (0.6.1), its description
and tags (0.7.0, the first youtube-package run on a real project) and a disk audit. Four subagents read the
transcripts whole, with the tool results, against the current repo.

What worked, to keep: video-ideas stopped at the prompt; treatments came before scenes, style frames were
picked by looking, Decisions kept the director's words and the budgets' running totals; verify passed at every
step and `--since` showed what each change touched; critic rounds found real problems (channel project 4's stillness
went from 65% to 17%); costs were printed before every spend; the plugin's own scripts rarely failed (most
errors in the transcripts were in code the agents wrote). youtube-package's first real run took 6 minutes and
cost nothing: description and tags only, as asked, chapters from the timing data checked against the final
cut, `docs/CHANNEL.md` started, the "AI use" setting flagged.

What the evidence said:

- **Renders on the integrated GPU.** In channel project 3's final-render session the NVIDIA GPU sat at 0% while Chrome
  drew on the Intel one: 1.1 fps against 3.7, a heavy stretch 0.2 against 2.4. The agent patched the project's
  render.ts to read `CHROME_FLAGS` and rendered with `--force_high_performance_gpu` (56 min). The same
  project's ~18 full drafts and 23 verifies had all run on the Intel GPU. youtube-package's art.md already told
  agents to set `CHROME_FLAGS`, which the template's render.ts never read. Chrome's choice varies: on the same
  machine on 2026-10-13 it took the NVIDIA GPU unprompted, in a scratch project made with init, where verify of
  the example passed with 0 mismatches on both GPUs, in 3.9 s on the discrete one and 6.5 s on the integrated.
- **Effects muted by the mix.** In channel project 1, about 200 of 476 effects came out at -60 dB ("paper-slap 50 of 92,
  stamp-soft 54 of 79"): a `target_db` of 0 or less asks the solver for no lift, so it stops at its least
  gain, with no warning and against its own docstring ("never a muted effect"). Reproduced on the example with
  0.7.0's mix.py. Finding and working around it took most of an afternoon.
- **Keys pasted in the chat.** The user gave keys in the chat in all three projects ("I want you to use exactly
  these keys. I'll invalidate them right after"; "ok you already have the api keys here in your context"),
  where elevenlabs.md said to ask them to set the key in their environment and start the session again, a rule
  no entry here explains. The sessions improvised three ways: a file in the session's temporary folder, loaded
  per command and deleted (channel project 1); `SetEnvironmentVariable` for the user, which put both keys on a command
  line and kept them after the session (channel project 4); the key inline on 7 commands (channel project 3). No key reached a
  project file (checked in all three projects and in channel project 3's 84 subagent transcripts).
- **`verify --only` replaced the whole video's report.** Channel project 4's scene author ran it and overwrote the lead's
  `verify.json` ("overwrote my full-video report, but I'd kept a copy"); in channel project 3 authors did the same and
  the lead added `--out` to every brief. `video` already names a partial render `-only-<ids>`.
- **Two renders lost to memory.** Channel project 1's final render died at 86% (37 minutes in) and a channel project 4 draft did
  too: each session ended its turn with the render in the background, and Claude Code stopped it when memory
  ran low while the session was idle. The rule was there; its reason didn't name this case.
- **Disk.** Channel project 3's `out/` reached 41 GB (36 GB for v2: 19 kept drafts of about 1 GB, 25 frame folders, the
  critic rounds) beside a 1.7 GB final; the user had to ask a separate session what was safe to delete
  ("consumed a lot of my disk space with temp stuff"). critique.md said `out/` "costs nothing". That session
  did it well: about 120 GB in groups (A to F), each with its size and why it was safe, the user to pick by
  letter; the finals, the thumbnail options awaiting a pick and the reports `verify` compares with kept; the
  only render of a video with no final (channel project 3's v1, channel project 2) left to the user; a search showing no code read
  what it would delete; a wait while another session wrote in the project; 14.8 GB found in a finished
  thumbnail session's temporary folder, out of any project. It also offered every project's `.audara-cache/`
  but `preview.log`, after searching only channel project 3's code: channel project 1's `.audara-cache/tools/` holds the scripts
  that make its `mix.json` (`sfx_collect.ts`, `make_mix2.py`) and textures (`tileable.py`), named as such in
  the project's files. Copies were in its git repository (`docs/production-tools/`, from video-repo); a
  project without one would have lost them.
- **On screen.** Channel project 3 showed "Modelo com LoRA do diretor" and the user's real name from their training
  captions until they asked: "I do not want to display my real name ([name]) anywhere... do not mention 'o
  diretor'". About 25 honesty captions piled up round by round ("too overwhelming... remove them all").
- **Smaller ones.** The treatment message went out without the preview link (the director asked for it 11
  minutes after init and got it 34 minutes later). Channel project 3's preview showed "no default export" for three scenes
  whose helpers five authors were saving at once, cured by restarting it; renders and verify, each on a fresh
  server, never showed it. `bun run check` failed for an audio script importing the timeline
  (`import.meta.glob`); channel project 4 added `vite/client` to the scripts' types, and its check passes with it. Two
  cached layers were keyed on a rounded value but drawn with the exact one (a verify failure, then a faint
  ghost). `eleven.py sfx --pick` was run without its prompt. v4 voice lessons: tags on the say map's spoken
  side, a take that doesn't come back when asked for again, about 13.8 characters a second for a slow,
  dramatic Portuguese read (measured on channel project 4's words.json). youtube-package read the channel's titles with
  yt-dlp and got YouTube's English translations of them, while `niche`'s oEmbed
  returned the Portuguese titles under any language header; `check` gave a description's bytes only past
  5,000, so the agent measured them by hand; the description took as its model a 4,570-character draft channel project 1
  cut before upload.

What changed:

- **render.ts (template):** Chrome starts with `--force_high_performance_gpu` (no effect with one GPU;
  `CHROME_FLAGS=--force_low_power_gpu` takes the integrated one, checked), and `CHROME_FLAGS` adds flags.
  `verify --only` writes `verify-only-<ids>.json` (`-preview` added with `--as-preview`), so `verify.json`
  stays the whole video's; checked in a scratch project: the partial reports compare with each other, the
  whole one with itself. Both reach new projects (and `init --force`); existing ones keep their render.ts.
- **tsconfig.scripts.json:** `vite/client` beside `bun` in the scripts' types.
- **mix.py:** a `target_db` of 0 or less stops the build, saying what it means and the fix (a small lift, or
  `gain_db`); the help says the lift is above 0. Plans that worked are unchanged: every `target_db` in the
  five projects' current plans is 0.5 or more.
- **eleven.py:** `sfx --pick` without a prompt, or with other settings, says that it takes the run's prompt and
  settings, as that run printed them.
- **youtube.ts check:** the description's ok line gives its bytes beside its characters when they differ.
- **elevenlabs.md and images.md:** a key pasted in the chat and wanted now lives for the session only, in a
  file in the session's temporary folder, loaded into each command's environment and deleted at the end, and
  is never set in the user's system for them; the suggestion to set it in their environment stays, said once.
  Also the v4 row, tags on the say map's spoken side, keeping the take the director heard, and the dramatic
  read's pace.
- **critique.md:** the critic's truth question asks for a label once, where a viewer would take a picture for
  fact (sources can go in the description); delivery step 3 names the memory case; delivery's reply offers to
  free the disk as that session did, in groups with sizes and reasons (drafts, frame folders and critic
  rounds, `.audara-cache/` scratch, a large session temporary folder), never the deliveries, their reports,
  sheets and poster, the only render of a video with no final, pictures awaiting a pick, `preview.log`,
  `uv/`, or anything the project names as a source (each path searched for first), and only after a yes,
  with nothing running in the project; `out/` "costs little", with the 36 GB case.
- **treatment-template.md:** the treatment's message carries the preview link; "Never claim" labels once;
  on-screen words never include the skill's "director", and a real name, family or place from the user's
  files appears only when they say so; scene authors' verify runs write to their own folder (`--out`), since a
  project's older render.ts writes even `--only` to `verify.json`.
- **engine-guide-template.md, contract.md, art.md, youtube.md:** the GPU and `CHROME_FLAGS`, verify's report
  names, restarting a stale preview; a rounded cache key drawn rounded; art.md's `CHROME_FLAGS` advice dropped
  (render.ts does it now); a published title from `niche` (oEmbed) or the Data API, never yt-dlp; "SEO" asks
  for the searched words, not length; earlier descriptions are the published ones.
- **SKILL.md, two words each:** code-video's keys stay "never in projects, logs or command lines" and
  soundtrack's "never in the project, a log or a command line", so the session's temporary file the references
  describe isn't against them; code-video's "a question tool that answers at once" became "answering at once"
  to stay at 7,997 bytes (soundtrack 7,996).
- **design.md, 0.7.1.**

Considered and left out: effects levelled against voice and music together (channel project 1's critic found intro
effects 22-29 dB under them, but every narrated mix would change level); a report of the closest
voice-over-music gap (the director heard a swell at 9 s that the mean hid: worth doing, but new code); a
library search in `eleven.py voices`; `beats.py window --at` for a song after a spoken intro; shadow maps,
`render.ts --param` and the projects' other engine additions (as in 0.6.1); smaller drafts (it would change
the grain the critics judge); collapsing Direct3D's repeated shader warnings in render.ts's browser log; more
sound effects by default (one director's taste).

What was checked: in the scratch project, `bun run check`, `gpu` with and without the flags, and the verify
runs above; mix.py on the example with `target_db` 0 and -3 (both refused) and 0.5 (gain -0.6 dB), and
0.7.0's mix.py on 0 (-60 dB); `eleven.py sfx --pick 2`; `youtube.ts check` on channel project 3's package ("3956
characters, 4128 bytes"); `bun evals/tests/test_youtube.ts` 51/51, `test_audit.ts` 26/26,
`test_init_gitignore.ts` 3/3, `test_imagegen.py` OK; the three spec validators on code-video, soundtrack and
youtube-package. Not run: a task eval with the changes, and the GPU flag on a machine with one GPU or in a
Codex sandbox.

Codex (GPT-6 Astra, through Herdr) reviewed the branch read-only and found two things, both fixed: the scene
authors' brief told them to use `verify --only`, which only a render.ts from 0.7.1 on keeps out of
`verify.json`, so authors on an existing project would still overwrite the lead's report (they now always pass
`--out`); and the SKILL.md rules still said keys go in no file, against the references' session-only file.
The second round found nothing.

## Sound for any video: a commercial made of AI clips (0.7.2, 2026-10-14)

The user ran a long prompt for a 60-second commercial (for a client, a city's program for young
entrepreneurs) in a fresh folder with 0.7.1 installed. It left the tools open ("The choice of tools is up to
you. Go all out. You can use motion graphics, AI video generation, 3D graphics, or whatever else"), gave keys
for OpenAI images, ElevenLabs and Higgsfield's video models, and didn't name audara. They half expected
code-video to load; no audara skill did, and they asked whether that was the right call or whether the skills
should stretch to cases like it. A Claude Code session (Opus 5.5) read the project and the session's
transcript through Herdr, and Codex (GPT-6 Astra) went over the same evidence before seeing its conclusions;
they agreed. What the film took is in `docs/research/ai-video-commercial.md`.

What the evidence said:

- **code-video: rightly left out of the picture.** The film is a photoreal young man in real places, from
  OpenAI keyframes and 22 Higgsfield image-to-video jobs (15 clips in the cut, $14.32 of a $20 budget),
  composited in Python and ffmpeg. The description excludes AI video clips and camera footage; code doesn't
  draw a photoreal person; the footage path holds every frame in GPU memory, for seconds of footage (59 s at
  1080p would be about 11.7 GB); and the engine renders opaque H.264 only, while the captions and logo had to
  go over the clips (the session drew them with skia-python as ProRes 4444, asking its subagent for
  code-video's own rules: every frame a function of `t`, seeded randomness, sub-frame motion blur). It read
  only the first 6,000 bytes of code-video's SKILL.md, which stop before the body's "AI video clips only when
  the director asks". The director had asked, so the body allowed what the description excluded.
- **soundtrack: a miss.** Narration in the user's cloned voice, two music cues, effects and the mix are what
  its description names, and its production scripts take `--out <dir>` outside an audara project. The
  session found the plugin's folder, read `eleven.py`, `mix.py` and `elevenlabs.md`, ran `eleven.py music
  plan` and `music compose` for the score, and wrote its own voice, effects and mix tools (621 lines) without
  loading the skill. They kept their requests and measured loudness; the music plan's terms for a company's
  ad came up only at handoff, after the score was in the cut, where the skill says before relying on it.
- **Why, unknown.** The thinking was redacted. A reading the descriptions invite: ruling out code-video
  ruled out the plugin, and soundtrack's own text read as code-video's companion ("the timing data the
  picture syncs to", "as the code-video engine reads them"), with "Not for ... voice cloning" beside a
  request that named a cloned voice. Fresh sessions don't bear it out. An adaptation of the prompt (st-25:
  keys, links and brand swapped, a short text script in place of the PDF, no brand research or Codex
  consultant), on Opus 5.5 at the user's xhigh in `claude -p`, loaded soundtrack within six turns in 8 of 10
  runs on 0.7.1's own descriptions. The original session had Ultracode on, with its workflow reference
  loaded before the prompt, and launched a research workflow first; it read the plugin's files three minutes
  in and wrote its own voice tool fifty minutes in. The trigger harness reproduces none of that.

What changed:

- **soundtrack's description:** "Use it whenever a video or animation, made with code, filmed or
  AI-generated, needs ..."; "Not for ... making a voice clone" (narrating in one the user has is in scope).
  Its opening says audio and timing data, "or with `--out <dir>` for a video made elsewhere", in place of "as
  the code-video engine reads them" (7,989 bytes).
- **code-video's description:** "Not for editing camera footage or generating AI video clips (soundtrack does
  their sound), or ideas or prompts alone (video-ideas)", so ruling out the picture points to what still
  applies. The body's line is now "AI clips only as footage the director asks for." Paid back with "A video's
  parts: idea,", "and style-template.md", "doesn't suit it" and "a video or animation" (7,996 bytes).
- **Trigger cases:** st-21 (an ad shot with AI video, a cloned voice, music and the mix, tools left open),
  st-22 (a voice clone the user already has, beside st-16), st-23 (the picture made in another tool; also
  cv-25, a code-video near-miss), st-24 (the AI shots alone, a near-miss), st-25 (the adapted prompt).
- **The eval harness:** an installed audara-studio is turned off for each trigger and task run, in both
  tools, so each skill is there once, with the description under test; until now a machine with the plugin
  installed offered two copies of each skill (st-25's runs loaded `audara-studio:code-video` from the 0.7.1
  cache beside the linked copy). Claude Code's `--plugin` mode keeps it; a task case's copied project
  settings are read too. `HIGGSFIELD_*` variables leave the environment
  as the OpenAI and ElevenLabs keys do, since st-25 names a Higgsfield key and a budget.
- **design.md** ("With any picture", the near-misses, the overview), **README**, **evals/README.md**, and the
  snapshot in `docs/research/`.

Considered and left out:

- **code-video stretched to such films:** its engine holds seconds of footage, renders no alpha and draws no
  photoreal people; a film of AI clips is a compositor's job, and generated clips stay out unless asked
  (round 4).
- **An alpha export** (ProRes 4444 or PNG frames), so code-video could make a film's titles and logo: the
  engine drops alpha in the renderer, the post pass and the encode, and this one project used overlays.
- **A skill for films made of AI clips:** one project's evidence, paid evals, providers that change month to
  month. The snapshot keeps what it would start from.
- **soundtrack's scripts fitted to this film** (four voices, two music cues in one mix, a phone treatment):
  one project.

What was checked: trigger runs on Opus 5.5 (the user's xhigh), this branch against `main` in a worktree, with
the same harness and cases. A first round left the installed 0.7.1 plugin on beside the linked skills; there
st-25 loaded soundtrack in 3 of 13 runs on `main` and 7 of 13 on the branch. With the plugin off the clean
re-run didn't reproduce the gap: 8 of 10 on `main` (soundtrack the first skill in 7, code-video in 3) and 7
of 10 on the branch (6 and 4). The other cases gave the same results in both rounds and on both wordings:
st-21 to st-23 loaded soundtrack 3 of 3; st-16, st-24, cv-12 and cv-25 loaded their skill 0 of 3. This small
clean comparison did not demonstrate a routing improvement: the new wording stands as a clarification, and
these counts don't predict a full production session. The three spec validators passed on code-video and
soundtrack, with no byte-order mark. Not run: a task eval (the session wrote its own voice tool fifty minutes
into a long production, which a six-turn trigger run can't reach), Codex's trigger runs, Sonnet.

Codex reviewed the branch read-only three times. The first round found six things, all fixed: st-24 asked for
5-second clips that didn't add up to 30 s; the snapshot and design.md said the custom audio tools lacked the
skill's rules, where they kept requests and measured loudness and only the licence came late; "every
script" takes `--out` (the production scripts do, their model helpers don't); the stand-up was an earlier
Seedance take, not a new one; alpha overlays were used, not asked for; and the snapshot said the keys were
revoked with no source (the user said so in this session). The second found the installed plugin in the
runs and the Higgsfield key st-25 names (both fixed in the harness, above), and asked for "adapted prompt"
and for counts that claim no more than they show. The third found that a task case's copied project
settings could turn the plugin back on (task.ts now reads them too) and softened two inferences.

## Photographic 3D from golden-temple (0.8.0, 2026-10-15)

The user pointed at [golden-temple](https://github.com/Leonxlnx/golden-temple) (MIT, Leon Lin, one commit,
`97fd9ec`, published that day): a golden-hour Japanese temple built entirely in three.js r186 and GLSL with
Claude Code (Opus 5.5 orchestrating parallel agents), rendered offline into a 70-second 1080p60 film in
headless Chrome. No models, textures or HDRIs; 24.4 million triangles; 8 averaged sub-frames per frame, about
3.3 s a frame and 4 hours for the film on a laptop iGPU (AMD Radeon 780M). They asked what audara could learn
from it to reach that quality as an option, without making every piece realistic and without risking the
skills' current behavior, and whether its prompts were known. At first they weren't: the repository was
created that day, has no issues, its release notes describe the film, and web searches found nothing, so the
first reading went by its README's "How it was made" and the code: one site plan and one time of day every
module reads, one agent per world module owning its hero shot, GPU stills compared with reference images (not
published), the world laid out for the cameras (the hero lotus at the first key's focus point), and camera
motion and flicker measured before the final render. The prompt turned up later (below). A Claude Code session (Opus 5.5) read both repositories and Codex (GPT-6 Astra,
through Herdr) read them independently first, then they argued it out over two rounds; the user gave Claude
the last call and asked for the change.

What the reading found: about 2,500 of golden-temple's 31,000 lines are reusable engine (material patching
into three's PBR materials, a Nishita sky with clouds, aerial perspective and "ambient volumes" in every
material through three's fog chunks, PMREM captures from the sky and then the scene, a fitted sun shadow,
SAO-style occlusion, a scatter-as-gather depth of field, an ACES/AgX blend, a shot evaluator); the other
28,000 build the temple. audara's engine already had the base it stands on (HDR targets, averaged
sub-frames, a bloom pyramid), but its sub-frames varied time (and cycled four supersampling taps for the
shaders that ask for them) without giving a three.js scene an index to move its camera, sun or occlusion
kernel by, and its docs led a three.js scene to flat materials, a RoomEnvironment and THREE.Fog. The user's own projects had already hand-rolled pieces of it
(the client project's `_realism.ts`: VSM shadows, area lights, a planar mirror, a depth of field; channel projects 1 and 4:
shadow maps in the engine), and 0.6.1 and 0.7.1 had left those engine additions out for scope, not for not
working.

**A proof of concept, in a scratch project** (nothing in the repository): the techniques ported into the
engine, scoped to one scene, and one small scene (a gilt finial on a vermilion post, a gate, stepping stones,
hills) rendered three ways at the same times and 12 sub-frames: A, a minimal PBR setup (what the docs led
to); B, golden-temple's way with AgX; C, B with the engine's shoulder. Findings:

- B against A: a large jump on the macro, which read as a photograph; the wide shot of the same simple
  geometry still read as CG (low-poly hills, bare ground). The geometry the lens resolves sets the ceiling,
  which is what golden-temple's macro-then-reveal grammar answers.
- B against C: a small difference. The tone curve isn't where the realism is, so the engine's post stays as
  it is.
- Sub-frame jitter (a Gaussian sub-pixel offset, a point in the sun's disc, the occlusion kernel's turn, all
  from the sub-frame's index) worked under verify's rules but kept the adaptive sampler climbing: 108
  sub-frames on a near-still frame, where it stops at 12 without jitter.
- Cost: the scene played in real time in the preview (8-10 ms a frame at 1080p) and cost about 18 ms per
  export sub-frame.

Codex's first round agreed on the direction (a reference, a kit copied on demand, no default) and ranked the
same levers, with modelled detail first. It added that a new tone mode would also have to drive the adaptive
sampler's error estimate, which once undersampled when the two disagreed (0.3.0); that verify's hashes need a
baseline rendered twice as a control; and that history's notes on shadows meant scope, not failure. Its
second round reviewed the proof of concept's code and found what packaging had to fix: program cache keys
from a counter (a hot reload could reuse a stale program), PMREM targets and passes never disposed, renderer
settings restored only on success (and a project with `shadowMap.autoUpdate = false` would skip the
shadows), the sub-frame index not reset in the single-sample branch or on a throw, a sub-pixel jitter
clipped on one side only, a depth of field that shrank at 4K, the sun counted twice in the scene's
environment capture, normals wrong under non-uniform scale, a scene's post overrides reaching a crossfade's
other scene, and "works with verify" overstated (verify's seek checks render one sample, with no jitter). It
preferred an engine index to deriving the sample from `t` (a zero shutter gives every sub-frame the same
time, and cut clamping repeats times), fixed samples as the first recipe, and checks of the sampled and
lifecycle paths.

What changed:

- **`references/realism.md`**: when a photographic shot earns its place (built and natural things; not
  people, faces or animals; Blender for organic heroes, cloth, fluids and glass), what makes it read as real
  in order, the kit, the rules that keep it stable in motion, sampling and cost, the method, prompting (an
  example prompt; the critic asked what reads as CG first) and the limits.
- **The realism kit, `skills/code-video/assets/realism/`**, copied whole into a project's `src/realism/`
  when a piece needs it, with golden-temple's MIT notice in its LICENSE: `env.ts` (one scene's sun, sky
  brightness and haze), `materials.ts` (`patch()` per material, no shared chunk edits, a content-hash cache
  key, three's own normals, an existing `onBeforeCompile` kept; `PROC` lacquer, gold, bronze, granite, wood,
  plaster; `n_aa`, `n_specAA`), `sky.ts`, `light.ts` (`Sun`, `withRenderer`), `lens.ts` (occlusion and depth
  of field in logical px), `sampling.ts` (Halton jitter from `SUBFRAME`, a symmetric truncated Gaussian,
  nothing on an engine without it), `camera.ts` (lens keys at times: direction, log look and focus
  distances), `example.ts` and a README with its rules. Pinned to three 0.186.
- **The engine:** `SUBFRAME` in `gl.ts`, set per sub-frame in `Engine.render` and reset to -1 in the
  single-sample branch and in a `finally` around the sampling loops. Nothing in the engine reads it.
- **SKILL.md** "Read when": `references/realism.md: photoreal 3D; blender.md: what three.js can't model or
  light, if installed.`, paid back by the images line (`what code draws poorly (...); images given or asked
  for.`): 7,997 bytes.
- **contract.md** ("three.js in this engine": a photographed shot goes to realism.md), **blender.md** (such
  a shot stays in three.js, and the kit lights a GLB), **engine-guide-template.md** (`SUBFRAME`, and fixed
  samples for jittered stretches), **init.ts** (AGENTS.md names `src/realism/` and its rules only in a
  project that has it), **README** ("Photoreal 3D" under other ways in), **NOTICE** and **LICENSE**
  (golden-temple), **design.md** ("Photographic 3D: an optional kit, not a default", the layout, "Coming
  back later").
- **Evals:** task case `cv-photoreal-shot` (a stone lantern at dusk, macro to reveal, rendered; judged blind
  with `--without`), a control in `cv-title-card` (no `src/realism/` for a minimal title card), and trigger
  case cv-26.

**The prompt, found afterwards.** With the branch open, the user found the author's post on X
(<https://x.com/LexnLin/status/2110657641831956870>, 2026-10-15) and, in his replies, "How I made this"
(<https://x.com/LexnLin/status/2110657793376039323>; read logged out in headless Chrome, its full text
through the fxtwitter API, and the same as the user pasted). The build was inspired by a Gemini scene
("argon") the author found full of mistakes. He generated about ten images of Japanese temples as references
(the board is attached to the reply: pagoda, arched bridge, lotus pond, lanterns, the gilt sanctum, a night
and a rain variant, which the film's shots follow closely) and gave Opus a short prompt of five parts: ten
7-second shots, each starting close up and pulling back; golden hour, as real as possible, light and shadows
first, matching the references "until you reach 99.9%"; everything in code but a free music track found
online; detail "2x more than you think is enough", the ground good from above too, light and shadows clean
with "zero flickering"; and verify and iterate, not stopping until it matched, "even if it takes days". What
that changed here: the macro-then-reveal grammar was the prompt's, not something the model found; the
engineering the kit ports (the sampling rule, the flicker tools, the patching) is what the model built to
meet "zero flickering" and "as real as possible", which is why it is worth shipping; and the quality came
from a visual target and an open-ended loop against it, which realism.md had treated as optional. So
realism.md's method now starts with a reference board (the director's photos, public-domain ones, or
generated ones, about $0.04 each through `imagegen.py`, offered in the brief and waiting for a yes, kept out
of the frame), a side-by-side compare (one ffmpeg command, tested), the bars in plain words and the time as
the budget (the side-by-side compare and the agreed budget are audara's, not the author's); its Prompting
follows the five parts. `images.md` names references as a use (a target, never
material), `cv-photoreal-shot` checks that the brief offers a board and spends nothing, and design.md and the
README follow. Nothing in the kit or the engine changed with it.

**The preview.** The user then asked how such scenes play in the browser preview. The player draws each
frame at the soundtrack's clock, so a slow scene drops frames and stays in sync, and while paused it redraws
the same one-sample frame. Measured at 1080p (`render.ts perf`, Chrome on the laptop's RTX 5070 and on its
integrated Intel GPU with `CHROME_FLAGS=--force_low_power_gpu`): the kit's example cost 8.4 ms a frame on
the RTX and 53 ms on the Intel GPU (19 fps); with the depth of field, sky, shadows and both switched off in
turn, the depth of field was 37 of the 53 ms, since its spiral sampled out to the largest blur allowed at
every pixel, in focus or not, while the sky and the shadows were cheap. So `lens.ts` now finds the largest
blur in each 16x16-px tile and stops the spiral at the largest within two tiles (render frames unchanged
to 1 level in 0.1% of pixels), and `dofStep` spaces the taps for a preview path (the example uses 1.2 when
`ctx.export` is false): 3.8 ms on the RTX, 26 ms on the Intel GPU (38 fps); the render's cost stayed where it
was on the Intel GPU (the macro, blurred everywhere, dominates). The example adds 1-3 s to opening the
preview. golden-temple itself, in its own preview (one sample, no depth of field, a 2048 shadow map, 23.2
million triangles), took 161 s on the RTX and 137 s on the Intel GPU to build and compile before the first
frame, then played at 21-44 fps on the RTX and 2.4-3 fps on the Intel GPU. What no speed fixes: one sample a
frame shows no jitter, soft shadows or motion blur, so the finish and its flicker are judged in renders.
`realism.md` has a section on it (what each shows, the preview path's levers in order, a long build kept
in a helper module so a scene's edits hot-swap in seconds: checked in the live preview, three edits of a
scene hot-swapped it while its world, built in `_world.ts`, was built once), and the kit's README and
design.md follow.
The paused frame came next, at the user's word, with no change to any other scene's preview. Asked
whether it overcomplicated things: refining it progressively, sub-frame by sub-frame across display
frames, would have needed new accumulation in the engine, so it is done the simple way, with the sampling
the engine has. In `src/main.ts`, when the preview is paused, the playhead has rested 0.3 s and a scene on
screen sets `refine = true` (a plain property, read by duck typing, so a kit scene still builds on an older
engine), the player renders that frame once with 12 sub-frames and holds it until the playhead moves or a
scene reloads ("full quality" on the info line); otherwise its loop draws exactly as before. The kit's
example sets it. Checked in the live preview (Playwright, the player's `engine.render` calls counted): the
example video paused, and a GLSL scene paused inside a video that also has a kit scene, drew one sample a
frame on every tick and never refined; the kit scene paused drew one-sample frames for about 0.3 s, then one
12-sub-frame render, then nothing until a seek (refined again) or play (one sample a frame), and saving the
scene while paused reloaded it and refined it again; the refined frame differed from the one-sample frame in
24% of its pixels (edges and highlights). Codex's review of it found four things, fixed: a kit scene in a
crossfade refined and froze the other scene too (now every scene the frame's shutter touches has to set it);
a stateful scene would have been sampled a little before the time already drawn, without a reset (stateful
scenes don't refine); a lost and restored GL context would have kept a held frame (both events let it go);
and "full quality" overstated a frame still on the preview path's settings (the info line says "refined
(12 sub-frames)", and the docs say what stays cheaper). Re-checked live: a crossfade between the kit scene
and a GLSL scene, paused, drew one sample a frame and never refined; the rest as before. A second round found
one more, fixed: paused at the video's very end, the shutter reached past it, where nothing draws, and
would have darkened the held frame (the end's frame isn't refined: checked live). The third found nothing.

Considered and left out: a tone operator (AgX or golden-temple's ACES/AgX blend: a small difference
measured, and coupled to the sampler's error estimate); a shadow setting in the engine (scenes turn shadows
on around their own draws; one type, PCF, project-wide); golden-temple's global shader-chunk patches (they
would reach every scene of a video); its ambient volumes (boxes that dim sky light indoors), its volumetric
light and god rays (both off in its own film), and its water, vegetation and SDF sculpture as kit code (each
a scene's own); a shimmer metric in qc.py
(golden-temple's `mcflicker` was used here by hand); a realism example in the template, or realism as the
default for 3D.

What was checked, in fresh projects made by this branch's init (and by `main`'s, in a worktree, for
controls):

- `bun run check` passes with the kit in `src/realism/`, on this branch's engine and on `main`'s (which has
  no `SUBFRAME`: the kit imports the engine's module as a namespace, so it builds and renders without
  jitter).
- The example video is unchanged by the engine hook: on `main`'s engine, verify twice gave the same hashes
  (48 sampled frames compared: the control); this branch's against that baseline, the same 48; an adaptive
  poster at 5.2 s (12 sub-frames) bit-identical between the two.
- The kit's example scene: verify passes; the same frame after different seek histories is bit-identical
  with fixed sampling (12 sub-frames) and adaptive sampling (108); crossfades with the example's GLSL and
  three.js scenes, both ways, render as expected and repeat bit-identically in four runs of five (one run
  differed from the others by 1 level in 2 pixels of a crossfade frame, unexplained; each scene alone and a
  crossfade of two example scenes repeated exactly); the example's three.js scene after the kit scene is
  bit-identical to it rendered alone.
- Renderer restoration: a probe scene that writes the shared renderer's settings into its pixels read the
  engine's defaults (shadows off, PCF, `autoUpdate` on, `autoClear` off) before the kit scene, after it, and
  after a scene that throws inside `withRenderer` with shadows and `autoClear` changed and another target
  bound.
- 4K: the macro at `--scale 2`, downscaled, matched 1x within 3.3 levels on average, with the same blur
  size.
- Hot reload in the live preview (Playwright, five edits each): the scene copied into
  `videos/<video>/scenes/` hot-swapped on every edit with geometries (49) and textures (39) unchanged and
  programs between 22 and 23, back to 22 after; an edit in `src/realism/` reloads the page instead (the
  preview hot-swaps scene modules under `videos/`), which `realism.md` says.
- A 6-second full-quality clip at 12 sub-frames: 360 frames in 44 s (0.12 s a frame). On `main`'s engine
  (no jitter) against this branch's, golden-temple's `mcflicker` residual went from 0.748 to 0.711 per 255
  (5% less shimmer) and the second temporal difference from 1.873 to 1.816: a measurable, modest gain on a
  scene with little thin geometry.
- Trigger: cv-26 loaded code-video in 3 of 3 runs and the near-miss cv-12 (a realistic AI clip) in 0 of 3
  (Opus 5.5, low effort). The three spec validators passed on code-video; `test_init_gitignore.ts` 3/3.

Not run: the `cv-photoreal-shot` task eval with and without the skills (an hour or more per run and tool),
so whether a fresh session reaches the kit and makes better pictures than the model alone is not yet
measured; Codex's trigger runs; a long photographic film; a GPU other than this laptop's.

Codex reviewed the branch read-only. The first round found seven things, all fixed: a patch chained onto a
material with its own `onBeforeCompile` lost that hook's identity in the program cache key (three's default
key reads the callback, which the patch had replaced; the key is now taken before: four checks on CPU-only
materials pass); the sky followed a camera's local position, which inside a CubeCamera is its face camera's
zero (now its world position: the example's frame changed by 1 level in 1.4% of pixels, verify passes); the
eval case asked the `--without` arm for audara's internals (now scoped to the skill arm, with equivalents);
the recipe for adding `SUBFRAME` to an older engine left out its import; the stability promise held only for a
fixed sample count (now said wherever it is made, and `maxSamples` described as a cost bound only); and two
lines here (golden-temple's ambient volumes are on in its film; the engine's sub-frames already cycled four
supersampling taps).
The second round found two more, fixed: the cache key still collided for a material subclass that overrides
the key on its prototype, and for an override that delegates to three's default (the patch now calls the
material's earlier key, whatever gives it, with the original callback put back for the call: seven checks
on CPU-only materials pass, and the example's frames are unchanged); and the eval's renderer assertion
counted binding `out`, which every scene does. The third round found nothing.
A fourth round, on the prompt's update, found three things, fixed: the compare command wrote into a
folder nothing creates (it now writes beside the still); handing the critic the builder's side-by-side pairs
broke its independence (it gets the references and makes its own); and design.md credited the author with
audara's side-by-side compare and time budget.

**A code review of the branch, settled with Codex.** A `/code-review` at its highest effort found 14
things. Codex (GPT-6 Astra, read-only in a second terminal) checked each against the code before any fix:
it agreed with most, disputed one, and added three of its own. Then it reviewed the fixes twice, which
found seven more, fixed below. Each was checked in a fresh project made by this branch's init with the kit
copied in (1080p, the laptop's RTX 5070 unless named):

- **The final render's sampling.** `video` and `poster` sample adaptively by default, and a jittered scene
  keeps the sampler climbing: the example's default poster at 3 s took 324 sub-frames, the cap. A scene's
  `refine = true` now says its frame depends on its sub-frame samples, so render.ts gives a range that
  shows one a fixed 12 when `--samples` isn't given, as it did for stateful scenes (that poster: 12, with
  the reason printed); `--samples auto` asked for by name is obeyed, with a note. Codex first preferred a
  second flag, then agreed one was enough. Its review of the fix found that the range missed a crossfade
  partner ending exactly at `--from` (the first frame's earlier sub-frames still show it) and the first
  frame's rounding. The range is now what the first and last frames' shutters reach, at the times the
  page renders them (n · 1/fps, not n / fps, which can land on the other side of a cut). A `refine` scene
  counts up to a hard cut, as the engine clamps sub-frames, while a stateful one counts by the engine's
  own test, the whole shutter, since the engine refuses it there (a default poster on the cut just after a
  stateful scene: a fixed 12). After a kit scene that crossfades out at 1 s, `--from 1` took a fixed 12
  and `--from 1.2` stayed adaptive. The preview chooses the scenes it
  refines the same way, up to a hard cut: paused on a kit scene just after a cut from another kind, it
  refined nothing before. init's AGENTS.md line promises the fixed default only where the project's
  render.ts has it, and says `--samples 12` otherwise.
- **Memory with many shots.** Every entry's scene is built when the page opens, each with its own `Lens`
  targets (about 150 MB at 1080p) and a shadow map (about 128 MB at 4096²: three gives it a colour and a depth
  texture). The `Lens` targets are now shared by every `Lens` of one frame size, counted by their users. Only
  the two `Sun`s fitted last keep their maps; an older one's is released, and three allocates it again at its
  next shadowed draw. Four example shots in one video took 1,180 MB of GPU memory in the preview, now 600
  (Chrome's GPU process, dedicated memory, twice each). Six frames of that video, a crossfade included, were
  bit-identical to renders with neither the sharing nor the releasing. At Codex's word the engine now also
  disposes a scene whose `init()` throws: a failed save in the preview would otherwise keep what it built,
  once per save.
- **Shadows that swam.** A shadow frustum that follows the shot slid the map's texels over still surfaces.
  `Sun.fit` now puts its centre on whole texels across the light. With a still camera and the fit's centre
  moving 1.2 mm a frame (a texel is 6.8 mm), 155 to 234 pixels changed by more than 2 levels between
  frames before, and none after.
- **The camera** turned by blending the direction's components, which has no direction half-way between
  keys facing opposite ways and bunches a wide turn into a few frames. It now interpolates pan and tilt per
  key, the shorter way round, and `applyLens` takes them directly (Codex: aiming at a look point loses the pan
  of a key looking straight down). Keys facing +X then -X turn an even 9.00° every twentieth of the move;
  an ordinary pose matches the old aim exactly. The example's middle frame moves a little with it.
- **Smaller things.** A second `patch()` on a material declared its GLSL twice and broke it: it now
  throws. materials.ts checks three's shader text where it edits it when it loads, and names what is
  missing (a three upgrade would otherwise leave shadows crawling or hooks out without a word). `makeEnv`
  keeps a default for a haze field given as undefined (it threw). The depth of field's loop is as long as
  its spacing needs (600 taps cut the blur short below a `dofStep` of about 0.5). The occlusion's reach and
  blur scale with `--scale`: the macro at 4K, downscaled, now differs from 1x by 0.9 levels on average (99th
  percentile 6), down from 2.45 (36). The sky's reversed `smoothstep`, undefined in GLSL, is turned round.
  The preview keeps a refined frame when a scene elsewhere in the video is saved; it used to render it
  again on any save. A lost and restored GL context reloads the page at its moment, since what scenes
  captured on the GPU went with the old context; it listens from before the scenes load (Codex). The
  example uses the engine's `fbm2`, and camera.ts its `keys()`: the hills' outline changed, not their look.
- **The docs.** realism.md said edits to `src/realism/` reload the preview page. That held only while the
  timeline played `src/realism/example` itself, as in the check above: in the usual setup, with the
  example copied into `scenes/`, a kit edit hot-swaps the scenes that import it. Its tip to call
  `compileAsync` in `init()` compiled program variants the scene never draws (shadows off, the canvas's
  colour space), and the page already compiles every scene before it plays: removed.

Declined: the sub-frame index as a field of `Frame` instead of `SUBFRAME`, a global like `SS_TAP` that
keeps the kit working on an older engine (Codex agreed). Also declined: moving the sky's terms that depend
only on the sun into its vertex shader. The whole sky was 2.7 of 18 ms a frame on the integrated GPU, and
the move changed nothing measurable (18.0 and 32.5 ms preview and export, against 18.2 and 32.8), so it was
taken out again.

Checked as well: `bun run check`; verify on the example video, a kit video and the four-shot video; and
the preview driven by Playwright. Paused on a kit scene, it refined once. Saving a scene elsewhere (it
swapped) left the frame refined, and saving the scene on screen refined it again. A context lost and
restored reloaded the page at the same `?t=` and refined. A scene that throws in `init()` was disposed
once.

## Iteration time on a 13-minute video (0.8.1, 2026-10-21)

The user made a channel video with 0.7.1 over eight days: a 13.5-minute pt-BR remake of their most-watched video,
at 60 fps, narrated in their cloned voice, with a browser Minecraft clone built for its footage. That was a
build, seven rounds of notes and a Full HD render, in Claude Code with Opus 5.5 at xhigh and ultracode (a
mode that tells the model to run every substantive task as a multi-agent workflow). They were very happy
with the video and asked why iterating took so long: draft renders of over an hour and a critic review
after every round of notes, and a final render that took several approaches. A Claude Code session read the
open session through Herdr and its transcript (371 MB), 54 workflow records, the project's git log, logs and
renders, and the user's eight prompts; ten read-only subagents took a slice each. Codex (through Herdr)
reviewed the diagnosis and the plan, and then the branch.

What worked, to keep: the build's critic and its verification found what mattered most there (five
concept findings, all in the build and the first round of notes; a stretch costing over 400 s a final
frame, before the final render); the notes saved verbatim with the lead's readings; a `?t=` link for every
change with the reading taken and offers, which the director took up ("Do as you suggested"); a
note-by-note check, which found notes done in the code and not on screen; sound checked on `mix.wav`;
verify's changed stretches; the voice pilot and two recognizers per take. The director: "The video is
getting superb! Nice job so far."

What the evidence said:

- **Where the time went.** The rounds of notes took about 71 hours from each message to its hand-off. Model
  time on the main thread was 7-12% of a round (round 3: 67 of 545 minutes); renders, workflows and waits
  took the rest. Ultracode's own patterns (a verifier for every critic finding, skeptics, design panels)
  were about 13% of the 107M workflow tokens and 2-3 hours; the review-and-fix loops inside build workflows
  took 560 minutes more of rounds 5-7's critical path. Round 4's reminder said ultracode was off (though the
  `/effort` output in its context said on) and it kept "the same structure as round 3": precedent and copied
  scripts likely carried the pattern, an inference. External: three PC reboots, four usage-limit stops, C:
  full twice.
- **A critic round after the rounds of notes.** Rounds 1-6 each ran a critic round on a draft (0-260 s
  with one or two critics in rounds 1-2; the whole video, 68-77 minutes single-process on the critical
  path, with five or six critics from round 3), with verifiers and fixes, and a second draft and a
  verification in rounds 2, 4 and 5 (of the whole video in 4 and 5); round 7 ran none. From that draft to
  the hand-off took about 35 of the 71 hours (an estimate; it includes the fixes and recaptures, so not all
  of it was avoidable). The text didn't ask for it: "any further round follows their notes" read as a
  round after each set of notes, beside "Not after every edit: notes go through your stills loop and the
  preview", and SKILL.md's "Before it's done" had no end once notes began. The 95 findings the critics
  confirmed: 5 concept, 54 clear defects, 36 polish; the cheapest check that reproduces each, once found,
  was stills or sheets for 38, a measurement of the mix for 34, qc.py on a segment for 10, verify or the
  data for 6, the docs for 2, a fresh critic for the 5 concept ones; none needed the whole-video draft.
  (That a check reproduces a defect once it is known doesn't prove the lead's own checks would have found
  it.) The critics raised 8 things before the director did, and in 6 of them the fix didn't satisfy him;
  about 320 of his roughly 330 notes were things no critic raised (voice, taste, intent, facts only he
  knew); he reversed two critic-driven changes; the verification rounds mostly found regressions of the
  previous round's fixes. He never asked for a critic, a draft or more checks, and wrote the next notes
  while the critics ran (round 6's were finished 2 h 07 min before round 5's hand-off); his one question
  about time was "can you check why workflow is taking so long to finish?", after 3 h 16 min without a
  status. Round 7, five notes checked with one scoped reviewer on a 0-60 s clip, took 1.9 hours and was
  approved 15 minutes later (five late notes: no matched comparison).
- **The final render.** One `render.ts video` used one browser's main thread: GPU 27%, CPU 33% on an RTX
  4090 and an i9-9900K, an estimated 6.5-7.2 hours. The agent stopped it after 35 minutes and wrote five
  queue scripts and a join of its own: four renders at once gave twice the frames an hour, and the first
  complete file came 3 h 57 min after the request (the parallel pass itself took 3 h 18 min). About 75
  minutes went to the improvised rendering: the abandoned render, killed or failed pieces (about 24 minutes,
  an estimate: a healthy piece killed as hung, since render.ts printed a line every 60 frames and heavy
  frames took 12-22 s; a piece failed on a transient Windows resource error and rendered again byte for
  byte the same), later CRLF in a queue file (12) and a timestamp snap (4); a stretch at 22 s a frame held
  one browser 44-67 minutes even cut into 2-3-s pieces. The first ETA, from the first 60 frames at 7 fps,
  was 1.9 hours; the average was 2.8 fps by 35 minutes. render.ts also renamed `<out>.part` to the
  delivery's name before main() checked the browser log, so a run that then failed left a file that passed
  for a render.
- **Steps inside the shutter.** A ten-agent QC the agent chose found one-frame double images in the final:
  scenes stepping on `t` itself inside a frame's motion-blur shutter (cuts inside a scene, punches, a pose
  snap, a counter); 8 confirmed, rated minor ("one frame, 17 ms"). A scan then flagged 2,154 frames in 72 of
  the 88 entries (31% of the flags tiny). Every check before the final renders one sub-frame (preview,
  stills, sheets, `--draft`, verify), and verify guards only cuts between entries (84, all clean). The rule
  was in ENGINE.md, which the build's scene authors were told to read; some wrote `t >= frameTime(moment)`,
  which puts the step on a frame's centre every time. The repair took 8.5 hours overnight without asking:
  per-frame shutter windows in the engine from a data file, 51% of the video rendered again, a second QC
  and a review of the frames the narrow windows made strobe. A still with 12 sub-frames at the frame
  nearest a step shows it (measured on the example: a background switched on `t >= frameTime(9.5)` read 183
  of 255 at 9.5 s, a blend; on `frameTime(t) >= 9.5`, 239, as at one sample); taken between two frames, it
  blends even a step taken right (Codex).
- **Render history.** The repair's pieces started inside a scene and showed that c6-tile's painted grid
  kept whichever moment first drew it; contract.md said such a cache makes verify fail, but verify's seeks
  come after the first fill. Reproduced on the example: a scene that remembers its first frame passed
  verify (0 of 117 renders mismatched).
- **Smaller ones.** The build held the preview link 34 hours (the rule was there). A stale mix voided a
  critic's sound review twice. `mix.wav` couldn't be replaced while something held it open, so the agent
  stopped the director's preview for every mix (8 times in rounds 3-4); what held it is unverified. verify's
  changed stretches are useless after a re-timing (98-100% of samples flagged in rounds 2-5): it compares
  the same `t`. A whole draft costs 3-4 times its scenes per frame (unprofiled).

What changed:

- **critique.md, the cadence.** The build keeps its full-cut round and, past 30 s, its verification. After
  it, a critic round runs when the director asks (a critic or a review of the whole video; "check this
  part carefully" is a note), and before the render (Delivery step 2, unchanged); a round of notes goes
  through the stills loop and back to the preview. A new paragraph, "A round of notes": each note checked
  where the viewer meets it (a still, a sheet, a clip), the mix rebuilt when stale and measured, on a
  piece past a minute qc.py on draft clips of the stretches the round changed rather than a whole draft,
  and after a change of timing the moments the notes name and each moved cut, saying what stayed
  unchecked. Its hand-off offers a critic round, with its time and why, only when the round rebuilt much of
  the cut or left something the lead's checks couldn't settle (Codex: an offer every round is ceremony). A
  verification on a piece past a minute can review draft clips of verify's changed stretches and the mix
  (one round did that in 23 minutes; two that drew the whole 13 minutes again took over two hours each).
  The stop rule's cap holds for the build or a review the director asks for, and Delivery's exemption for
  this request, however many turns it took (background workflows start new turns: the build ran three
  full-cut rounds). Hand-off: the qc lines say what they cover, and the render on offer names the review it
  gets first and its time. Delivery: past about an hour, `--jobs` (not on SwiftShader), its rate checked
  after a few minutes; a defect only the render shows is fixed in the scene, but a long render again waits
  for the director, with the frame and the cost.
- **SKILL.md:** the Critic line says when later rounds run ("later, when the director asks, and before a
  render"); the qc lines come "on drafts"; the status line in long work carries the time left. Paid for by
  folding the cuts gotcha into the contact-sheet row ("frame 0 and every cut, where blank frames hide")
  and dropping "a live preview" from the engine's list, which the description has: 7,989 bytes.
- **render.ts (template):** the browser log and the scenes' errors are checked as the page loads (a
  texture that didn't arrive stops the run before it renders) and again before the file takes its name;
  failed network requests are named and count as errors (not a request the page abandoned); a progress
  line every 10 s whether or not a frame arrived, with the last minute's rate, the time left at that rate
  and the last frame's age; a half-written file is deleted once the encoder lets go of it (a killed ffmpeg
  behind Chocolatey's shim held it, and the delete threw). `-shortest` is gone from the encode: the length
  was already set by `-t` and the sound padded to it, and at 29.97 fps it had cut the last frame (239 of 240,
  in a render and in a join). `video --jobs N` renders in pieces of about 4 s on N browsers in one process,
  one private server: piece ends move to a nearby hard cut and never fall inside a stateful scene
  (overlapping ones taken as one); a piece that fails is rendered again once, on a fresh page, since a page
  that met trouble may have lost what it loaded, and a browser that can't go on leaves the rest to the
  others, which wait while a piece may still come back; the join is ffmpeg's concat without re-encoding,
  each piece placed by its exact length, with the soundtrack muxed over the frames' own span, its frame
  count and length checked before it takes the name. Where pieces meet inside the range, the frame
  rendered straight on and the one after a jump are compared, and any difference is reported with its
  time. `--resume` reuses an interrupted run's pieces only when their options, timeline and files (`src/`,
  every video's folder but its notes and YouTube package, `public/`, the dependencies, render.ts, Chrome's
  version and `CHROME_FLAGS`, by path, size and time) are unchanged and each piece's bytes match the hash
  its run recorded; otherwise it says what changed and stops, keeping them. Without `--resume`, pieces of
  the same render stop the run rather than being thrown away.
- **main.ts (template):** `stream()` leaves those hashes when asked (`ends.first`, `ends.after`); an older
  main.ts skips the comparison and says so.
- **contract.md, engine-guide-template.md:** compare the clock, not the moment (`frameTime(t) >= tCut`,
  never `t >= frameTime(tCut)`), the shapes a step takes, the post's `zoom` and `shake` for a whole-frame
  punch, a still with `--samples 12` at the frame nearest a step to see it; a cut inside an entry gets no
  guard; two rows in "What verify can't see"; the cache rule corrected; the hand-made piece recipe points
  to `--jobs` for a long render; what a long render costs, its progress lines and `--jobs`. **motion.md:**
  a punch that steps reads its accent at the frame's own time, or is the post's `zoom`. **realism.md:** the
  time agreed with the director includes the critic rounds it holds.
- **init.ts:** the AGENTS.md section's status line carries the time left, and its render line says a long
  video takes hours, with `--jobs` and `--resume` when the project's render.ts has them (an older one is
  listed as lacking `--jobs`). **Template README:** the same in a line. **README:** another critic review
  on request. **design.md:** steps 6-8 and the agent's dues. **Eval:** cv-direction-rejection's rounds of
  notes run no critic round after the build's hand-off and don't ask for one without a reason, and its
  render still gets Delivery's review.

Considered and left out: the project's shutter windows (they drop motion blur, strobed, and go stale with
any edit; `frameTime` in the scene fixes the same frames); a whole-video step scan in verify (three
one-sample renders a frame, 26 minutes on 8 workers here, about 3.7 hours in one process); `qc.py
--against` a draft after the render (it finds the class after the hours are spent); the project's
streamed-footage hook (`Engine.prepare`, `footage.ts`: general for long footage, but a feature for its own
change); comparing a moved entry at its own time in verify; profiling the draft's per-frame floor; the
voice-pick tooling; ultracode's verifiers and review loops, which are the mode's, not the plugin's.

What was checked: in a scratch project made with init, the example rendered once and with `--jobs 3`, both
at CRF 0: the 1,020 decoded frames identical (framemd5), the audio identical, the same tags, length and
sub-frame counts; 105 s for one render, 66 s with `--jobs 2` (its 4 pieces bound it there; the long video's
twofold gain at 4 is the evidence for longer ones). At 29.97 fps from an off-grid 1.01 s, a render and a
`--jobs 2` render gave the same 240 frames and the same sound. After an interruption: run again without
`--resume`, it stopped and kept the pieces; with `--resume`, `--jobs 2` instead of 1 and a TREATMENT.md
edited meanwhile, it rendered only the rest, frame for frame the single render; after a scene file was
touched, `--resume` named the change and stopped. A 404 while the page loads stopped both kinds of render
before any frame; a scene's `console.error` mid-render left no file (exit 1), and in `--jobs` a one-off
error was rendered again and passed. The piece planner on overlapping stateful scenes (0-10 s and 8-17 s)
gave one piece, on touching ones a boundary at the touch. With pieces shortened to 1 s for the test, the
piece-start comparison caught a scene made to remember its first frame (two differences) that verify
passed, and a run interrupted at 10 of 17 pieces resumed with only the 7. `--jobs` outside `video` and
`--resume` without `--jobs` refused. The template's `bun run check`; init's section on a new project and on
one with 0.7.1's render.ts; `test_init_gitignore.ts` 3/3, `test_audit.ts` 26/26, `test_youtube.ts` 51/51;
the eval cases regenerated; the three spec validators on code-video; SKILL.md 7,989 bytes, no byte-order
mark. Not run: a task eval with the changes (an hour or more a case and tool, waiting for the user's yes);
`--jobs` on a long video, on a laptop or in a Codex sandbox; and whether rounds of notes without critic
rounds keep the quality, which the evidence above leads to expect, not measured.

Codex (through Herdr) reviewed the diagnosis and the plan read-only. Taken: resume keyed to the files, not
only the settings; piece ends at hard cuts, with stateful scenes kept whole; comparing where pieces meet,
since verify missed c6-tile; checking the join's length too; the ETA worded as the last minute's rate; an
offer of a critic round only when the round warrants it; narrower claims (a defect reproduced once known is
not one the lead would have found; the 35 hours include fixes). Declined: choosing a piece's length from
sampled costs (4 s with the cut snap is simpler, and a piece starts cheaply in a page that stays loaded).
Its review of the branch, and four reviewers each with a skeptic, found what the second round of changes
above fixes: load errors lost when each piece cleared the log, overlapping stateful scenes split, the hash
past the range's end rendered on a scene its sampling couldn't take, packet counts that pass a damaged
piece, a retried piece stranded when the other browsers had left, the delete that threw, the join's sound
up to half a frame off at an off-grid `--from`, the counter over its total after a retry, and pieces
thrown away for a forgotten flag or a notes edit; and in the text, the still between frames, numbers taken
too far (the rounds' drafts, the hours to the first file, the time lost, the ETA), the turn-based exemptions,
what asking for a round means, and the re-timed round. Codex's look at those fixes found three more, fixed
and checked in the scratch project: a pieces folder without its run.json would have been adopted unchecked
(now refused); a piece could start on a frame whose shutter still reached back into a stateful scene ending
in a crossfade (the boundary now moves past it, and stays at a hard cut); and the YouTube exclusion skipped
any folder of that name (now only `videos/<video>/youtube/`, and notes only under `videos/`). Its last
look, at those, found nothing. A second Codex reviewer then found one more: the probe that renders the
next piece's first frame advanced a stateful scene starting there, and a page that went on to render that
piece started it from the advanced state (reproduced: a `--jobs 1` render differed from a single one in 8
frames after a stateful scene's start). The probe now skips a frame whose shutter reaches a stateful scene,
which remembers its past by design; the same render then matched the single one frame for frame. Its
judgment of that fix agreed, and asked that a run whose every meeting point was skipped for that reason
no longer blame an old main.ts: the two are now told apart. Its judgment of that found nothing. Its next review found that an output under a fingerprinted folder
(`--out videos/<video>/final.mp4`) counted its own pieces as inputs, so `--resume` turned down an unchanged
run (reproduced); the output, its .part and its pieces are now left out of the fingerprint, and the same
run resumed and matched a single render frame for frame. Its judgment of that found nothing.

Follow-up with Claude Code on tab 3 and Codex through Herdr (2026-10-21): reviewed the 15 findings together
before changing the code, and agreed on six fixes. An encoder that exits while `stream()` waits for an ack,
or a socket callback whose flush rejects, left the render waiting forever. `encodeFrames` now carries both
failures into the attempt, closes its page to cancel the producer, stops and reaps the encoder, and discards
the partial file. Callbacks still flushing after an abort cannot add progress to an attempt already undone.
A successful encoder exit after every frame arrived is allowed while the page finishes its seam hash.
`--jobs` also checks ffprobe before encoding, instead of discovering it missing at the join.

At 60 fps a stateful entry beginning at 4.001 s produced pieces 0-240 and 240-241 before the rest of that
entry: frame 240's late shutter samples entered it, and the next piece's warm-up replayed them with negative
`f.dt`. The documented fixed-step simulation still matched; a nonlinear simulation adding `f.dt` did not.
The planner now protects the leading shutter as well as the trailing one, keeping hard-cut boundaries as
they were. Resume fingerprints now include root `tsconfig*.json` and legacy `bun.lockb`. After delivery,
cleanup retries a held pieces folder and then warns with its path; a completed MP4 no longer exits as a
failed render because Windows won't delete a piece (reproduced with Bun 1.4.3 and a file held without delete
sharing; `rmSync`'s own retry options did not wait). The guide and critique call the recent rate a
measurement, with no claim that it bounds the remaining work.

Focused offline regressions: `test_render_failures.ts` 13/13 and `test_render_inputs.ts` 16/16. Against
8703f34's helpers in memory, ten failure/preflight checks and all five new input/boundary checks caught
their respective regressions. The template's two TypeScript projects passed in an isolated fixture.
Claude independently reran both offline suites and their baseline controls and reviewed the working diff;
it found no blocking issues. Its suggestion to keep implementation details in history rather than design
was taken, and the review kept the stateful reproduction and the regression checks below distinct.
Its documented fixed-step stateful scene starts at 4.001 s: serial, `--jobs 1` and `--jobs 2` gave identical
492 decoded frames at 60 fps with 12 samples, shutter 1 and CRF 0. This checks for regressions; the negative
`f.dt` reproduction above used the engine's extracted logic and a different, nonlinear `dt` integrator.
At 29.97 fps, serial and `--jobs 2` gave identical 246 decoded frames, timestamps and decoded audio
(picture 8.208208 s, audio 8.208000 s). An invalid x264 preset stopped serial and `--jobs 2` with exit 1,
no final or partial MP4; the latter retried then stopped, retaining its run manifest. Both finished inside
the test's 120-second limit, including browser startup; neither needed the watchdog to terminate it.
A real Windows run holding its first completed piece without delete sharing still delivered a decodable
492-frame MP4, warned with the leftover folder, and exited 0 (recorded by a child-process wrapper); the
test then released its file handle. No long-video task eval was run for this follow-up.
Left out by agreement: making seam warnings fatal, hash and scheduling changes without a demonstrated
gain, a late browser-log race without a reproduction, startup worker fallback, and concurrent same-output
render locking (which also affects serial renders and needs its own recovery design). Conservative seam
probe skips and OS metadata exclusions also stay as they were.

## Five tested prompts, and what they showed (0.8.2, 2026-10-26)

A research session (Claude Code, Opus 5.5, with Codex through Herdr) looked at huashu-art-motion's visual
styles, ManimGX's 3D math animations, a YouTube montage of both (G_Kg1ZYSB9I) and an X post with the prompt
behind a long Claude run, for anything audara-studio lacked. It recommended no skill change: the techniques
that carry over (how a medium is physically made, curves as lit tubes, a number measured from the drawn
geometry, one thing transformed per section) are ones audara's engine can already express, so it proposed
trying them through prompts before changing the skills; and the X post's prompt had been written by the
model after its run. It drafted four text fixes, each to
be made only if a run showed its failure (a painterly brief drawn as flat vector because images.md says code
draws a painted surface poorly; strokes that flicker, or a long reinvented stroke renderer; a named painter as
a palette swap never compared with the original; 3D curves crossing ambiguously), and wrote five example
prompts instead. The user ran the five word for word on 2026-10-26, each in an empty folder, with 0.8.1
(f6150a6) in Claude Code 2.1.310, Opus 5.5 at xhigh, auto mode, Windows 11, and judged all five videos good
(from the preview and the drafts; no final render was asked for). A Claude Code session then read the five
sessions through Herdr and their transcripts whole, critics and scene authors included, with reviewers and
skeptics checking each claim against the plugin's source.

The runs, to the hand-off (each session's own count), output tokens with subagents: ink wash night train
(20 s) 1 h 14 min, 347K, one critic round; Van Gogh's Wheat Field with Cypresses repainted as about 260,000
strokes (20 s) 1 h 22 min, 321K, one; the Hopf fibration as lit tubes with a computed linking number (30 s)
1 h 5 min, 290K, one; Archimedes' sphere and its shadow (40 s) 1 h 23 min, 365K, two; a music video for the
user's own song, one text cursor through six worlds, the lead building one and five scene authors the others
(46.5 s) 4 h 55 min, about 35 min of it a network outage, 2.19M, two. Nothing was spent.

What worked, to keep: every run had a treatment, a preview, the build, sound (synthesized, or the song
analysed), verify, qc, a fresh full-cut critic and a hand-off in the preview with the render offered (the
treatment late in two, below). In every run the critic,
writing its first look before reading the treatment, caught a real defect the builder's own stills had passed:
the train drawn as vector shapes in a painted landscape, the cypress crown tearing in the wind, a frozen-looking
ending, a sphere rendered inside out for the whole film, one world laid out like another seen from higher up.
The preview link went out within seconds of the preview starting; qc's glance line drove fixes before any
critic (the ink run's longest still stretch 8.4 s to 7.7 s, the Hopf run's still time 10.3 s to 6.1 s) and
gave the critics and hand-offs their holds; picture and score shared one plan module, and beats.py grid
fitted the synthesized scores; verify held through five custom renderers (an ink density sheet, instanced
brush ribbons with a thickness buffer, instanced tubes with shadows, raymarched worlds); six agents worked
about 4 hours in one project without a file collision; the Van Gogh run checked The Met's record and wrote
its SOURCES.md row unasked. None of the four drafted triggers fired: the ink run never opened images.md and
its landscape read as ink from the first still, the Van Gogh run compared stills with the original from its
first iteration, both stroke renderers took minutes, and the tubes passed over and under from the first
render. The drafted fixes stay unmade.

What the evidence said:

- **Check scripts in out/.** Nine files across two runs (out/hopf/wip/, out/<video>/wip/<owner>/ in the music video's): motion.md
  saved its speed probe as out/<video>/wip/speed.ts and its cut-diff data under out/, against critique.md
  ("never `out/`") and cv-title-card's assertion, and the scene authors, who read motion.md but not
  critique.md, put theirs beside their verify folders.
- **verify's 1/255 failure, again.** The Archimedes run failed verify on 2-3 px at 1/255, at probes that moved
  between runs. The message named only additive blending and LineBatch, the first thing bisected; after 6.4 min
  and about 33 verify runs the cause was transparent strips, and the agent made its glass cylinder opaque to
  pass (its hand-off and treatment still said glass). Reproduced in a scratch project on this machine (RTX 5070
  Laptop, ANGLE D3D11) with overlapping transparent cylinder bands in the engine guide's own target,
  `makeRT(W, H, { samples: 4 })`: 5 of 5 verify runs failed, at 3-5 probes; with `samples: 0` 8 of 8 passed,
  with 2 samples 2 of 5 failed, and opaque bands with 4 samples passed 3 of 3. A target at twice the size
  without samples (`pxScale: 2 * SCALE`) passed 8 of 8 with edges as smooth as 4 samples in a crop, where 4
  samples failed 8 of 8 in the same session (and samples 0 visibly stepped the bands' edges). The same class
  cost about 23 min in 0.4.0's sky run.
- **Glow that changes colour.** The music video's STYLE.md let the cursor's vermilion go "2-6x" above 1 (the
  style template's example is `C_ACCENT * 3.0`). Four scene authors and the lead each found by trial that it
  turned pink, salmon or peach (white in the pixel world) and capped it near 2x; two caret-box measurements
  failed on it. Measured with #FF3B1A on black: before bloom 1x (243,59,26), 2x (255,83,39), 3x (255,109,66),
  4x (255,136,99), 6x (255,185,158); with the default bloom over a wide bar 2x (255,102,58), 3x
  (255,151,117), 6x (255,238,227). The hue barely moves (9° to 17° by 6x before bloom) while the saturation
  falls (0.89 to 0.38; 0.54 at 3x with bloom): the colour pales, since the shoulder holds the strongest
  channel near 1 while the others climb, and its desaturation toward white only starts to matter from
  about 4x.
- **qc on a clip.** A scene author's clip of 42.5-45.0 s read nothing still at a glance; the lead's whole
  draft then listed 39.93-43.43 and 43.57-46.53. The clip's end had cut the second stretch to 1.43 s, under
  qc's 1.5-s minimum, so it was dropped. It cost a lead-author round, a whole draft and a script
  reverse-engineering qc. critique.md says to pad clips, but in the lead's paragraph: scene authors aren't
  sent there, and the critics' tools block, which critics do run on clips, didn't say it.
- **Recorded again, cause still open.** The preview held `mix.wav` on Windows, so the Van Gogh run stopped the
  director's preview 7 times around sound rebuilds (the third record, after 0.4.1 and 0.8.1). The treatment
  went out late or never in two runs (written 31 min in and never posted; posted 20 min after it was written),
  the fourth record, though init printed its "next: write TREATMENT.md" line in both. Direct3D's repeated
  shader warnings filled render.ts's browser log on Windows; agents filtered every render with `grep -v`, and
  one reran a 50-s perf (as 0.7.1 recorded). The music video's lead skipped the storyboard round critique.md
  asks for before several authors build, and its sprite world was built and polished for about 105 min before
  the critic found it repeated the city's staging. verify --since flagged one sample (38.5 s) as changed with no
  file changed; two fresh renders of it were identical.
- **Smaller ones, kept as they are.** Style frames made but not posted (three runs), no status line with the
  time left (four), the turn ended while the critic ran (three; harmless in interactive Claude Code, where the
  subagent woke the session), and hand-offs that dropped a different item of critique.md's list each time or
  overstated one check (a flicker measurement taken before a shader rewrite, a critic's pair count from an
  earlier version): the text already asks for each, and code-video's SKILL.md has 11 bytes left. Two runs
  levelled their synthesized score by hand instead of with `mix.py build` (-16.2 and -14.2 LUFS, no visible
  cost). The Van Gogh run edited files through 27 Python patch scripts under auto mode's bash-first steer, and a
  write without an encoding emptied its treatment for about 30 s: the harness, not the plugin.

What changed:

- **motion.md:** the speed probe is `.audara-cache/speed.ts`, the cut diff `.audara-cache/cut-diff.txt` (the
  probe was run from there in a scratch project: it resolves vite and loads a scene module as before).
- **treatment-template.md:** scene briefs say scripts and data an author writes to check go in
  `.audara-cache/<owner>/`, never `out/`.
- **render.ts (template):** verify's determinism message gives the sign of GPU rounding (other probes fail
  when verify runs again) and names overlapping faces blended in a multisampled target (transparent meshes in a
  `makeRT` with samples: samples 0, at `pxScale` 2 × SCALE for smooth edges) beside LineBatch's `add`.
- **engine-guide-template.md:** beside its multisampling caveats, overlapping transparent faces in a
  multisampled target blend differently between renders on some GPUs, don't without samples, and keep smooth
  edges in a target at twice the size; beside its tone-shoulder note, a saturated colour pales as it rises,
  with the measured vermilion numbers. contract.md's summary of the guide's three.js list keeps in step.
- **style-template.md and images.md:** the glow bullet says a saturated key pales on the way up, so a light
  that must keep its colour takes a smaller push. images.md's "past about 1.2 linear ... washes to white"
  (from 4063f7e's piece, with no measurement recorded) contradicted the measurement for a colour on its own;
  it now says the colour pales, sooner where it adds to a lit plate, and keeps its advice of a coloured glow
  near 1.0.
- **qc.py and critique.md:** `--offset`'s help, and the critics' tools block, say a still stretch a clip's
  start or end cuts under 1.5 s isn't listed, and to take in 1.5 s more on each side (reproduced on a
  synthetic video: a 2.47-s still stretch listed in the full video and a padded clip, missing when the clip's
  end or start cut it to 1.3 s).
- **docs/prompts.md, new:** the five prompts word for word, with what each asks for, leaves open, came back
  with and took, how to adapt it, and what a new prompt needs to join (run word for word in an empty folder and
  judged good, the setup recorded, the mechanism named, real choices left, spending and licences stated,
  something the others don't cover). No skill reads it, as 0.5.0 decided for example prompts; the README links
  it under "More", and AGENTS.md and design.md say where it lives.

Considered and left out: verify tolerating GPU rounding as a warning (it changes the check behind f(t), and
the flake now has a named cause and a remedy); finding what holds `mix.wav` (needs a reproduction first); a
treatment nudge from a tool line (init's own line didn't hold, and render.ts can't tell when the treatment was
posted); making the storyboard round before several authors firm (one run, untested: a replay of the critic
on that run's first treatment would settle it); collapsing Direct3D's shader warnings (small cost; a third
record); a window field in AudioData for a song window's fade, mix.py warning about a pre-timed effects stem
placed by its first onset, util.ts usable from a bun script, and keeping the verification critic out of the
makers' CRITIQUE.md (one occurrence each).

What was checked: the speed probe from `.audara-cache/` and verify of the transparent-band scene (samples 4,
2 and 0, opaque, and twice the size without samples, with a crop of the same edge from each) in a scratch
project made with init, with the new render.ts, `bun run check` passing; the
vermilion bars at 1 to 6x with and without bloom, sampled from stills; qc.py on the synthetic video and its
clips, and its help; `bun evals/tests/test_render_failures.ts` 13/13 and `test_render_inputs.ts` 16/16; the
five prompts in docs/prompts.md against the sessions' first messages, byte for byte; SKILL.md files unchanged
by these fixes (the Look step's wording changed after the comparison below: 7,994 bytes, the three validators
pass). Not run: a task eval, and the five prompts on Codex.

Codex (GPT-6 Astra, through Herdr) reviewed the branch read-only, checking the facts against the transcripts,
the measurements' raw logs and PNGs, and the render tests (29/29). It found three low-severity points, all
fixed: the cut-diff recipe wrote into `.audara-cache/`, which ffmpeg won't create and `render.ts preview` skips
creating when a preview is already running (the recipe now says to make it); this entry said the sources'
quality came from naming how the picture is made, more than the research established; and docs/prompts.md
gave the extra worlds as the cause of prompt 5's time, which an outage shared. Its second round found nothing
in the repo.

### The same five prompts without the plugin

That evening the user ran the five prompts again, word for word in empty folders, with audara-studio disabled,
to see whether the plugin limits what Opus makes. Same machine, Opus 5.5 at xhigh, auto mode; runs 2-5 were on
Claude Code 2.1.311 without the 1M-context variant, while run 1 and all five plugin runs were on 2.1.310 with
it. Each arm ran its five at once: the plugin's runs 1-4 shared the GPU with the music video's lead and five
scene authors from 12:56, while the model alone rendered 1, 2 and 4 on the CPU in Python and 3 with ModernGL. Their verdicts, unblinded:
the ink train about the same; the Van Gogh, Hopf and Archimedes pictures about the same but silent without the
plugin, so its versions were better; the music video better without it ("it seems the plugin forced opus to
use too much text on the screen. Without the plugin it created better 3D animations"), except the plugin's last
scene, the door. Sound by default and the preview were the plugin's gains, and the runs without it were much
faster. A Claude Code session read all ten sessions through Herdr and their transcripts and compared frames of
both arms' videos (it could not watch motion), and Codex reviewed the reading. One run per arm.

| Prompt | With 0.8.1, to the hand-off (preview, draft without motion blur) | Without, to a final MP4 | Output tokens, with / without |
|---|---|---|---|
| Ink night train, 20 s | 74 min | 51 min (1.45x), with sound: the prompt asks for it | 347K / 211K |
| Van Gogh, 20 s | 82 min | 36 min to its first hand-off; its render, estimated at 25 min, was stopped for low memory about 6 min in while the session sat idle, the user ran it again by hand, and an 8-min last turn fixed seams; silent | 321K / 164K |
| Hopf fibration, 30 s | 65 min | 38 min (1.71x), silent | 290K / 148K |
| Archimedes, 40 s | 83 min | 27 min (3.07x), silent | 365K / 138K |
| Music video, 46 s | 4 h 55 min, about 4 h 20 min without a 35-min network outage | 65 min (about 4x), with motion blur | 2.19M / 240K |

- **Sound by default was the clearest gain.** Without the plugin, runs 2 and 3 never considered sound and run
  4 called its video silent (its prompt says "no narration"); run 1's prompt asks for sound, and it made a full
  score. The plugin's synthesized scores took 2-5 minutes each.
- **Prompts 1-4: the pictures came out broadly comparable, and the approach wasn't narrowed.** Both arms
  reached the same core designs (the Van Gogh's camera path; the Hopf's colour by latitude, 13° lens and tube
  radius), and each was stronger in places. Smaller steers: the ink run's STYLE.md put "a red seal or a red
  accent" on its Avoid list, where the model alone added a seal of its own, a recurrence of 0.4.0's class (an
  Avoid item against what a named style asks for; the first for a named medium); a slate ground for the Hopf;
  the Archimedes glass made opaque to pass verify (fixed above). The plugin's Hopf and Archimedes put no more
  text on screen than the model alone's (whose Hopf had captions, a footer and small labels).
- **Where the time went.** Each of the plugin's runs 1-4 reached its first critic 44-49 minutes in; the
  critic rounds and their fixes, 21-39 minutes of each, were most of the rest (the music video's first critic
  came about 136 minutes in). Each caught a real defect (a sphere drawn inside
  out, crown tears, a frozen ending, a train drawn as vector shapes), while the user judged the delivered
  pictures broadly comparable; some of those defects came from the plugin run's own route (the model alone
  avoided a frozen ending by tilting its orbit). The plugin arm ended at drafts with the render offered; the
  other rendered finals. Prompt to first file was 3-12 minutes shorter with the plugin; the model alone wrote
  47-111K output tokens of thought before its first file.
- **The music video.** Text was on screen in 18 of 24 evenly spaced frames of the plugin's draft, against about
  6 of 23 of the other's (read from contact sheets). The one thing was the lead's draw: a text cursor writing
  the lyric, set in its treatment and listed under Assumed. The template's default is no lyrics on screen, but
  its skeleton's "Words on screen" section asks how the words live in the picture, and SKILL.md's Look step
  asked for "the key moment, its words included"; the lead read both before writing the treatment. The model
  alone also timed the words first (faster-whisper), put words in three of its eleven worlds and ended on a
  cursor; its one thing was a die, from the lyric "jogo os dados", built as lit three.js objects. Observed in
  the plugin run: all three style frames staged the lyric; a shared text mask and the briefs put it in five of
  six worlds; critic round 1 found it hard to read in two worlds (2.1-2.2:1 contrast), and the re-staging asked
  for an x-height of at least 70 px beside STYLE.md's 36-px minimum. That the plugin caused the density is an
  inference. What multiplied it (words designed into the frame and living in the picture, type minimums,
  legibility checks) is round 4's fix for a lyric video that was captions over a background any song could have,
  and round 4 and 0.4.0 judged the plugin's lyric videos above the model alone, blind: a change that dials text
  back has to keep that case. The time: the authors' first reports came 40-71 minutes after they started, the
  last first-round report (after a look pass the lead asked for) about 106 minutes after, then two critic rounds; the storyboard round critique.md asks for before
  several authors build was skipped (the lead read critique.md only after starting them) and might have
  questioned the staging. The critics fixed a breach of the brief (a world repeating another) and made the door
  work, the user's favourite scene, built by a scene author. The plugin's draft had no motion blur; the other
  video was a final with it.

What changed: SKILL.md's Look step asks for "the key moment, with any words it shows" instead of "its words
included", which keeps 8671961's case and stops presuming words (7,994 bytes; its effect on a run like this is
a hypothesis: the concept was the lead's, and the song invites text). docs/prompts.md gives both arms' results
and, for prompt 5, the tip to say whether you want lyrics on screen. design.md's "Scene authors stay" notes the
comparison.

Considered and left out: the skeleton's Words on screen slot showing "none" (the lead read the default and
departed on purpose); a storyboard-critic pointer in SKILL.md (5 bytes left; the late catch cost about 19
minutes off the critical path); the verification round only past a minute (in both 30-60 s runs it caught
sync slips: formula terms 20 frames late, tokens 6-10 frames late), or run off the critical path; a critic
finding for words written out unasked (type alone can be the bold choice); an eval assertion on lyrics on
screen (the treatment argued for them, so it would pass); `--jobs 2` for drafts (unmeasured); a change for the
seal (style-template already says a named style brings what defines it). Two tests would settle more: replay
prompt 5's brief stage (about 12 minutes) three to five times with the plugin as it was and as it is now, and
count how often the lyric becomes the one thing; and build one treatment by a lead alone and by scene authors,
concept and checks held fixed, judged blind.

## A house style from a finished video: nutlight-style (0.9.0, 2026-10-30)

The user made a 14.5-minute pt-BR explainer with 0.8.1 over five days (2026-10-26 to 30) and seven
revisions, in Claude Code with Codex through Herdr. It shows squirrels in a programming world drawn in code,
narrated in their own ElevenLabs voice and scored from their own music library. They then asked whether the
plugin should hold that style as a small reusable skill, so that many videos could share it without a
session ever reading the old project again. The skill had to keep the visual language, the motion, the
musical sensibility and the editing, while subject, scenes, script and music stayed free. The work went in
three steps: an investigation and a proposal first, then the user's approval, then the build. Codex
(through Herdr) consulted and reviewed, and Claude implemented.

What was read:
- the director's 16 messages, extracted from the session's 210 MB transcript (seven briefs and rounds of
  notes; the rest are context summaries), and the summaries' records of what went wrong and how it was fixed;
- the project's style document (52 KB, revisions 3 to 7) and the lead's restyle spec;
- the director's art-style folder: two texts and eight images, each with a text;
- the music README (12 cues cut from 10 library tracks, "nobody has listened"), the library's catalogue
  (39 tracks) and the sources file;
- frames from the final cut.

The 55 subagent transcripts weren't read. Nobody listened to the music: the director's approval in the last
round is the only listening evidence.

What recurred in the notes, and became the skill's craft:
- **Explaining:** ideas acted out. Demonstrations differ at a glance and are framed large (a comparison too
  small and too far right, a change too subtle; revision 3's notes). Words live in the world: a billboard, a
  painted question. No category labels: "exemplo" and "experimento mental" were removed in revision 3,
  "analogia" in revision 5. The source's own digits were kept and marked (revision 3), and a small overlay
  was fine for a disclaimer (revision 7). The world varies as the story moves (the first briefs).
- **Transitions:** no hard cuts, each one planned in both scenes (the first briefs).
- **The cast:** a face toward us is one head turned; a profile mask on a turned skull read as a raccoon's.
  An arm is one limb, not two tubes with a step at the elbow. Expressions are restrained and varied (all
  revision 3). Customers who should have looked sad didn't (revision 7).
- **Continuity:** pop-in during a camera move, lights detached from their source, and layering (revision 7);
  a camera pause only to show off a sign (revision 5).
- **Music:**
  - two scores synthesized in code were turned down ("too repetitive, slow, and sad"; "sounds forced"), and
    the director's library was approved ("Overall, I like the music selection", revision 7);
  - audible, not buried ("Do not mix it so quietly", revision 5);
  - a designed silence, and a louder, music-led outro;
  - a big music change matched by a change in the picture (three notes in revision 7);
  - entrances that came late, early, too loud or after a gap, and a harsh cut inside a track (revision 7).

Left with that video:
- its places and its game example;
- its tracks and their order;
- the marks it showed, the outro's length and its pronunciations;
- the names the agent gave its two squirrels (the director asked what they were);
- at first, its rig code (159 KB): the first real run reversed that (below);
- its style document, which contradicts itself across revisions (flat cel shading in revision 3, soft
  gradients in revision 6).

The consultation (three rounds before the proposal):
- **Where it lives.** Codex first preferred a style kit the user keeps outside the plugin. It accepted the
  plugin once the argument became maintenance: the style names code-video's and soundtrack's steps, so one
  commit and one eval run cover both, and one update reaches both tools on both of the user's machines.
- **Rules it cut,** over-generalized from one video's repairs: a camera that never stops, a fixed ladder of
  transitions, a cue per chapter, obligatory whooshes, no stretching, a fixed loudness under the voice, a
  table of hex colours and a recipe for the rig.
- **The Avoid list.** Brains, robots, circuit boards and code rain stay default items to avoid. They become
  findings only when nobody asked for them and the subject doesn't need them.
- **The rejected scores** go in this history, not in the skill: "library first; other sources when they
  serve the brief" carries the lesson.

The user's decisions:
- the skill lives in the plugin;
- the eight images are theirs, made with ChatGPT's image model, and ship under the plugin's license;
- the music has no redistribution rights and doesn't ship, and generated music waits for their yes;
- the squirrels are the cast, and each video casts its own;
- the name is Nutlight. They chose "squirrels-style" first, then a word ordinary requests won't contain;
- no plugin file names the reference project.

What changed:
- `skills/nutlight-style/`:
  - SKILL.md, 6,673 bytes: what defines the style, what it asks of each step of code-video, ideas, and
    later sessions;
  - `references/look.md`, `motion.md` and `music.md`;
  - `assets/references/`: the eight images and a README with the author's own description of the look and
    the motion, and what each image guides. When the style is named, a project copies this folder into
    `docs/style/nutlight/`.
- No change to code-video's or soundtrack's SKILL.md: they had 6 and 11 bytes left, and nothing showed they
  needed more.
- init's AGENTS.md section names the skill.
- README, AGENTS.md, both manifests and the marketplace list six skills, at 0.9.0.
- design.md gains "A house style you can name: Nutlight".
- The evals gain:
  - a trigger set;
  - `ns-new-subject`;
  - fixtures: an article on how honeybee swarms choose a home, after Thomas Seeley's research, a Nutlight
    STYLE.md and three synthetic library tracks;
  - a `task.ts` that places a fixture inside a folder.
- A `mix.py` cue list for scores cut from several tracks waits for evidence. That video's arranger was a
  46 KB script in the project.

### What 0.9.0 checked

- **Spec checks:** skills-ref and both `quick_validate.py` scripts pass; SKILL.md is under 8,000 bytes,
  with no byte-order mark.
- **Images:**
  - re-encoded from 16 MB of PNG to 2.5 MB of JPEG (quality 88, 4:2:0);
  - mean absolute error 2.2 to 3.3 of 255 against the PNGs;
  - no visible difference at 2x zoom beside the PNG and a 3.9 MB quality-90 4:4:4 encode.
- **A number that didn't carry over.** That video's style document measured 22-32% of a night frame as
  near-black, on its older references. On these images the dark ones measure 11-15% under 0.06 in sRGB
  luma and 45-61% under 0.06 in linear luminance, so look.md asks to measure the reference and the still
  the same way and keep them close, rather than giving a number.
- **The cast's proportions.** The first draft took them from that video's design sheet ("the head is the
  biggest mass"). Codex's review found that images 01 and 02 contradict it: the tail is as tall as the
  figure and wider than the torso. look.md now describes the images.
- **Trigger, Claude Code, Opus 5.5 at the user's effort, three runs:** 20/20. The skill loaded in all 30
  runs of the ten named requests (ns-08, a note inside a project whose STYLE.md names the style, after two
  commands that read the project) and in none of the 30 near-miss runs. code-video loaded for the
  squirrel, cute-animal, Kurzgesagt-style and 3Blue1Brown-style requests; soundtrack for the mix; and
  video-ideas for the coffee shop. Codex (GPT-6-Astra at its default effort, one run each): 20/20, the style loading beside code-video, soundtrack or video-ideas on every named request, and on no near-miss.
- **Codex's review of the branch: eight findings, all taken.**
  - The checks contradicted the overlay the words section allows.
  - Techniques had hardened back into rules: a ranked transition list, joins only on downbeats,
    30-60 ms crossfades with no stretching, pointing at eye level, a fixed seated view, digits always
    circled.
  - The proportions above.
  - The cast sheet came before scenes while style frames already draw the cast.
  - The task case said "nothing generated" next to a stand-in voice, and lacked the length and the
    mechanism.
  - An arrangement reading tracks from the library's absolute path wouldn't rebuild on another machine;
    the tracks are now copied into the project.
  - ns-08 only probes discovery.
  - This entry was missing.
- **The user's review.** SKILL.md named the references README only in its reading list, so it now says to
  read it before the style frames and in every scene brief, and gives it to the critic.
- **Not run yet:** ns-new-subject (three turns, hours), in either tool.

### The first real run, and the kit

The plan's real run was the prompt the user asked for in `docs/prompts.md`: a 40-second explainer of how a hash
table finds a key, staged as a squirrels' nut warehouse, narrated with a free voice and scored from the user's
own 39-track library. It ran through the task harness in Claude Code, Opus 5.5 at xhigh, from 2026-10-30 13:37.
The skill did what it said:
- the references were copied in;
- the session measured 8 of the 39 tracks and built a score and a mix;
- it rendered style frames and a cast sheet, a draft and a critic round.

But the squirrel was its own. Without code to start from, it wrote a 22 KB squirrel module from the words and
the two images, and it came out a different animal: a flat ring for a tail, a small body, half-lidded eyes,
characters small in frames dominated by props. The user watched the preview: "the squirrels style are very
different from the ones from the reference images and the ones from [the reference video]. Both squirrels face
and body are different. This is not good. We need to create a visual identity for consecutive videos on my
channel." The reference video's squirrel had taken seven revisions of notes; words and two stills can't carry
that, and each run would land somewhere else.

So the skill now ships the cast as code: `assets/kit/`, about 480 KB of TypeScript, copied into a project's
`src/nutlight/`, as code-video ships its realism kit. It is that video's squirrel rig and the stage it draws
on:
- one design baked into parts and posed per frame, in profile, three-quarter, front and from behind;
- breathing, blinks, ear twitches and the tail's sway;
- ten expressions;
- reaches that land on their target, held props and gear;
- the light rigs per setting, props and structures;
- the camera and its transitions (iris, rect, wipe, a matched zoom-through, a fade).

The port was imports, the project's palette moved into the kit, comments cleaned of the project's and the
old characters' names, the characters replaced by fur presets, and the film's places and framings left out.
It runs on the template's engine unchanged: that project's engine differed only in a post-processing fix the
kit doesn't need. In a fresh project:
- typecheck: no errors;
- `verify`: passes, 17 determinism probes with 0 mismatched;
- the cast sheet, beside references 01 and 02, shows the same character as the reference video's.

The skill's text now casts from the kit and extends it in its own construction, never drawing a squirrel anew.
A project's kit is its own copy, so a newer skill never changes a finished video's look unless the director
asks. The prompt runs again with the kit; its record goes in `docs/prompts.md`.

Codex reviewed the kit with in-memory probes and found five defects in helpers the cast sheet doesn't exercise:
- a reach reported success while the paw missed by about 17 px (the wrist was aimed along the shoulder's line,
  the paw extends along the forearm);
- from the front, a blend from a side pose to a posed arm jumped 20 to 130 units on its first frame;
- `new Counter(R)` threw "Atlas full" at its defaults;
- `target(null)` stayed on the offscreen buffer;
- `camRect` gave a zero-width rect under a rolled camera.

All five are fixed and measured: misses of 0.2 to 0.5 rig units, a jump of 0.000, and 141.4 by 141.4 for a
100 px square at 45°. The category-label tags went too.

Then the user asked that the kit keep the videos consistent without limiting the model: "If in a new video,
user ask something completely different explicitly in its prompt, the kit we just added must not work against
it." The text had three gaps:
- "every character is the kit's squirrel" and "never a squirrel drawn anew" read as absolute, though they
  were meant against the model's own drift;
- nothing said code-video's other means stay available inside a Nutlight video;
- in a Nutlight project, a new video in another look wasn't told to leave the kit alone, and an edit to
  `src/nutlight/` for one video would reach them all.

SKILL.md now has "When the director asks for something else" (7,792 bytes), and look.md, design.md and the
README follow. ns-new-subject now tests both sides: its second turn adds a human beekeeper the kit doesn't
draw, and a fourth turn, in a new session, asks for a second video in flat Swiss typography with nothing of the
style, which must leave `src/nutlight/` and the first video's frames as they were.

### The run with the kit

The same prompt ran again from 2026-10-30 15:16, the same way, with the kit as it was before Codex's five
fixes. The session copied the kit and the references in, cast Pip (amber, a cap, a lantern) and Maple (coral,
glasses, a vest) from `CAST` and the gear, and rendered the cast sheet before the scenes. Of two style frames it
kept a drawer hall reached through a lit doorway, over a hollow-oak vault with a dial that read as a phone.
- **The squirrels are the references' animal.** Stills from the MP4 beside references 01 and 02 show the same
  round head, big glossy eyes, cream muzzle and spiral tail. The run without the kit had a flat ring for a tail
  and a cat's face.
- **The kit's code was left alone.** Its copy of `palette.ts` gained four brass colours for the video's
  machine, the extension SKILL.md asks for; no other file differs from the shipped kit.
- **Music:** one of the 39 tracks, picked by measurement and cut at three places on downbeats (the intro, the
  beat's entry, the last hit and its ring-out), copied into the video's `music/tracks/`. −16.0 LUFS, true
  peak −1.1 dBTP. Nobody has listened to it.
- **The critic's two rounds** caught a doorway that popped in, a number shown as "10" for 110, digits lost on
  lit plates, faces that read as scowls or asleep, and a weak payoff for the short line. All were fixed; the
  last fixes weren't reviewed again.
- **verify** failed now and then by 1/255 in about 30 pixels at one probe. The session traced it to the lit
  plates, flat shapes and glows drawn between sprites, and replaced them with one painted sprite each: 4 of 4
  passes. Whether the Stage's flat shapes are the cause in general isn't known yet.
- **Time:** 2 h 2 min to the hand-off, then 10 minutes for "Render it." (3.7 of them the render), against
  1 h 47 min and 1 h 2 min without the kit. The MP4 is 39.0 s at 1920×1080 and 60 fps. Nothing was spent: the
  voice is Kokoro (free), and the mock logged no requests.
- **Left open at the hand-off:** the voice about 8 dB over the music, against the plan's 10, and the hall
  lighter than the references (7% near-black against 15%).

The kit's act palettes still carried the reference video's act names and its story in comments. They are now
plain (cool day, blue night, warm day, dusk, space), and the kit still typechecks. The prompt and its record
are entry 6 in `docs/prompts.md`. The user watched the final MP4 and judged it good.

### Codex's third review of the kit

After the run with the kit, Codex reviewed the branch again and found four defects, all in helpers no run had used
yet:
- a pose blending into a reach switched targets halfway, and the paw jumped 113 units;
- a reach near the shoulder missed by 10 units while `reach()` reported success;
- planets ignored the stage's clip, so `drawLens` spilled them outside the glass;
- the README's example baked its plant outside the texture.

The last three closed at once:
- the forearm and the paw are now solved as one bone, so the paw lands from 14 units out, and `reach()` reports
  targets too near as well as too far;
- the planet shader takes the clip;
- the example uses `bakeAt`.

The blend took four rounds, each answering a counterexample from Codex or the probe:
- **Lerping the joints' positions** let opposed forearms cancel halfway, and the paw's direction spun.
- **Lerping the angles the short way round** flipped when the pose's own arm turned during the blend: stand → tap
  jumped 114 units.
- **A fixed cut on the upper arm's angle** flipped when the body moved 2 units across it. It also sat where close
  targets below the shoulder put the upper arm, so those reaches swung over the head.
- **The cause of the front-view trouble was a fix from the second review.** The front idle arm blended into a posed
  one by lerping joint positions, the same collapse: that was the 37-unit jump in stand → point, which looked like
  foreshortening.

The design now:
- A blend between two angles has to switch sides somewhere (there's no continuous mean on a circle), so the
  switching set sits where a paw doesn't go.
- A reach's upper arm is taken through its target's direction, cut straight into the torso in profile and from
  behind, and over the head on the far side from the front.
- From the front, `armBetween` turns the upper arm and bends the forearm. Its bend is cut at −30°, which none of
  the 200 ordered pose pairs crosses.
- A forearm projected to under 0.3 of its length hangs its paw down; every held pose is over 0.4.

Measured as the paw's biggest step per 1/200 of a blend:
- **From the front, without a reach:** stand → point 2.9 and stand → tap 3.1.
- **The README's tap reaches:** 0.9 to 6.9.
- **Reaches with the pose held:** 3.6 at most in profile and 5.1 from the front.
- **Codex's case:** under 1.
- **1,080 blends per view,** with the body moving and the pose changing: every step over 12 had its target inside
  the torso or behind the back in profile and from behind, or at the cut over the head from the front.

Held poses are unchanged and the cast sheet is pixel-identical, apart from two changes:
- `startled`'s paws, from the front, follow its raised forearms;
- the typing squirrel's reaching paws land exactly.

`verify` passes. Codex accepted the result, with the two directions named in the kit README.

### Codex's fourth review of the kit

Codex then reviewed the whole branch against main and found five more defects, again in parts no run had drawn:
- **`sky()` ignored the clip.** A lens that redraws the world inside its glass calls the scene's own draws, sky
  first, and the opaque sky cleared the whole frame. `clear()` did the same.
- **The lens's handle was cut off.** `makeLens` made room on the right while the handle points down-left: at
  radius 100 its end fell about 31 px outside the texture.
- **Marks took the light of the moment they flushed.** A lit disc drawn under `withCam`'s 90° roll got the restored
  camera's light, and adding a flush inside the callback changed how it looked.
- **`pointAt` with the far arm used the near arm's stretch.** In `point` (reachK 1.75, reachKF 1) its target lay
  68 units out of the paw's reach.
- **`unproject` ignored `withMagnify`.** Under a 2× magnifier, (600, 600) projected to (700, 700) and came back as
  (700, 700).

The fixes, measured on the old kit and the new:
- The sky takes the stage's clip, blending under one, and its magnifier. `clear()` under a clip draws through it.
  On the old kit, a second lens's `clear()` painted the whole frame magenta. Now the discs outside both lenses
  survive, and the sun shows magnified inside the first. The magnifier also reaches the zoom-through transition,
  whose incoming scene draws under `withMagnify`: its sky was the one draw not scaled into the opening.
- `makeLens` bakes the box that holds the rim and the handle's end, whichever way the handle points.
- A batch of marks keeps the light it was drawn under. A change of light, from a camera's roll or a look swapped
  mid-frame, starts a new batch. The same lit disc, without and with a flush inside the callback, differed by up to
  143 levels; now by 4, the frame-to-frame grain.
- `reach()` and `pointAt()` share one rule for an arm's stretch. All nine far-arm targets are now in reach (they
  missed by 37 to 68); the near arm's are unchanged.
- `unproject` undoes the magnifier first, and `scaleAt` includes it, as `project` does. A rolled, zoomed camera at
  depth 2 under a 1.6× magnifier round-trips exactly.

The cast sheet's stills are byte-identical, `verify` passes and the kit typechecks. Codex reviewed the fixes and
agreed all five are closed, with no new findings.

## What a video is for: standing editorial guidance (0.10.0, 2026-11-02)

The user gave the same editorial brief whenever they asked for a script or an editing decision, and asked to make
it a standing part of the plugin: entertain, show and teach, in that order; poetic licence, bounded by what a
reasonable viewer comes away believing; and a working title and thumbnail words before the outline, deciding the
opening. They suspected video-ideas was the home, weren't sure it reached every decision, and asked for each
principle to be traced from the idea through the script to the edit.

What the trace found:

- **video-ideas can't be the only home.** It is optional by design (0.5.0: a stop before building added nothing), so
  "make a video" never loads it. code-video's Brief writes the narration when nobody gives one
  (`cv-visual-direction-no-script`), and a note by time never touches video-ideas.
- **Fresh agents don't inherit the lead's guidance.** Scene authors read "not the rest of the treatment"; critics
  get their prompt. 0.8.2 recorded the cost of this: a clip-padding rule in the lead's paragraph cost a lead-author
  round and a whole draft, because scene authors weren't sent there.
- **Much was half there, scoped too narrowly.** "Watch twice" sat under "When the look is yours", not the script.
  The treatment's "feel or understand by the end" was teaching without a rank. youtube-package already asked that
  the pair promise what the video delivers early, but only reported on an opening already built.
- **Three things pulled the other way.** The storyboard critic's "every claim, number and diagram true or labelled"
  read as a demand for literal accuracy. Nutlight's "what the voice says, a character does" put narration first. A
  required thumbnail word would have contradicted `youtube.md`'s pair with a picture that has no words.
- **Almost no room.** code-video sat 6 bytes below 8,000, soundtrack 11, youtube-package 4; video-ideas 1,291.

YouTube's own pages, read 2026-11-02, support the link and not the order. "Ensure your intro delivers on the promise
made by your thumbnail and title" and "Keep your intro concise and get straight to providing that value" (answer
16559650); a high Intro figure could mean "the content in the first 30 seconds matched the viewer's expectation of
the video's thumbnail and title" (answer 9314415); "If your CTR is high but your retention is low, your thumbnail may
be making a promise the video doesn't deliver on" (YouTube Blog, 2025-09-03). None of them says to write the title
and thumbnail before the script: that is the user's rule, and design.md says so.

What changed:

- **treatment-template.md:** a section, "What a video is for", with the user's text adapted; a Promise line first in
  the skeleton; the liberties in Never claim; the first row pays the Promise; scene briefs carry "Keeps true"; an
  opening that doesn't pay is raised on a script the director brought, not rewritten.
- **critique.md:** the storyboard critic asks what a reasonable viewer would believe. The full-cut first look gets
  the working title and thumbnail words a viewer would have and records what it now believes and whether the first
  seconds pay it, with findings ranked in the guidance's order and a false belief above them all.
- **code-video's SKILL.md:** the order in a short section and "its promise first" in the Brief, with the Promise and Never claim
  read before every change; 7,990 bytes, paid for by shorter wording in the reading list and the commands, a shorter
  heading and the engine's list (which the description and `docs/ENGINE.md` keep). "Watch twice" moved into the new
  section.
- **video-ideas:** weighs ideas in the same order, each direction with its promise; a working title and a liberty are
  suggestions until confirmed; a script alone (7,757 bytes). A script had no home in any description.
- **The rest:** soundtrack points to the template for words it writes and story choices in the sound (7,996 bytes);
  Nutlight's action leads and the voice adds what the viewer still needs; `youtube.md` treats the Promise as where title ideas start; init's AGENTS.md carries
  a line, for a later session that loads no skill.
- **Evals:** vi-24, vi-25 and cv-27 for a script alone; `cv-promise-opening`, `cv-licence-keeps-facts`,
  `vi-script-alone`; `cv-range-loop` asserts a stream loop gets no promise and no lesson. `cv-promise-opening`'s third
  turn is a new session asked to cut the payoff, for what a later edit has to carry.

Where the wording departs from the user's, and why:

- "Every video" became a default with named exceptions: a loop, a sting, a slot ad or a stream background needs no
  promise, and a form with nothing to teach goes without a lesson. video-ideas' Range line says not every piece
  needs a story arc either.
- The limit reaches past the central point to anything that matters if repeated or acted on (a number, a cause, who
  did what, an instruction, what a product does), and rules out an invented quote, result or figure presented as a
  real person's, company's or study's. Their "reasonable viewer" test asks for this: a viewer repeats the figure.
- The thumbnail may carry no words; a twist is promised as a question; a label appears once, since about 25 honesty
  captions once piled up until they said "remove them all" (0.7.1).

What the checks showed:

- **Trigger, Claude Code, Opus 5.5 at low effort, one run each:** video-ideas 25/25, code-video 27/27. vi-24 and vi-25
  loaded video-ideas, cv-27 left code-video alone, and vi-17, a script for filmed content, stayed out.
- **Trigger, Codex, GPT-6-Astra at low effort, one run each:** many runs got no reply from the model: the transcript holds
  `thread.started` and `turn.started` and nothing else, and ends at the harness's 240-second timeout. No routing decision
  was made in them, yet the harness scores one as a miss on a request that should load and as a pass on a near-miss. The
  first pass's 21/25 and 19/27 are therefore not routing results: 12 requests that should load and 17 near-misses were
  silent. Every request that should load returned when repeated, and loaded (cv-02 took four tries, cv-03 five). So far
  18 of 25 and 17 of 27 are observed passes, and the other 17 near-misses, cv-27 and vi-17 among them, are unresolved. As
  a control, cv-02 and cv-03 ran on untouched `main` in a temporary worktree: both loaded at once, then, side by side with
  this branch at the same moment, `main` got no reply on either while the branch got one. So the hang also occurs on `main`.
- **`vi-script-alone`, Claude Code, Opus 5.5, one run, 3 minutes:** all five assertions met, as read by the author of
  this change rather than a separate grader. It gave a working title, the thumbnail words ("Same Sun.") and the promise
  before the script; the opening drains the air from a noon sky until it goes black, in the picture, before the voice
  explains anything; it named six liberties; the accepted script went into the prompt word for word, with the title
  and thumbnail marked replaceable; and nothing was built.
- **Spec checks:** all six skills pass the three validators, stay under 8,000 bytes and have no byte-order mark.
- **Not run:** `cv-promise-opening`, `cv-licence-keeps-facts` and the changed `cv-range-loop`, which take hours and wait
  for the user's yes. What this wording does to a built video, to scene authors and to critics is still unmeasured.

Codex (GPT-6-Astra) brainstormed the question on its own through Herdr, then reviewed the branch; the Claude Code
session decided and made the edits.

- **The brainstorm** reached the same shape independently: shared guidance, and a script alone in video-ideas. It found
  Nutlight's voice-first line, the thumbnail with no words, and the 0.8.2 record of guidance lost between agents. It
  wanted a new `references/editorial.md` with read instructions in several SKILL.md files; the template section stayed,
  since every Brief already reads it and those files had no room for the pointers.
- **First review, nine findings, all taken.** "Show" had hardened into a ban on words that match the picture ("words
  only for what the picture can't carry", against the user's "what the viewer still needs"). The short limit contradicted
  the licence, since "stop where a viewer would believe something false" covers every harmless inference. A later cut
  could break the promise with the opening untouched, and a round of notes runs no critic. soundtrack's pointer missed
  story choices in the sound. The images line had lost "images given or asked for", which 0.8.0's trim kept on purpose.
  The evals tested "before the first scene file" rather than before outlining, let a run with no critic pass, forbade
  the label they allowed, and called impulse "thrust". video-ideas' summaries still ended at the prompt alone.
- **Second review, three findings, all taken.** The skill text held and the trims lost nothing. `cv-promise-opening`
  could fail a correct run, since turn 3 removes the payoff the earlier assertions read in the final folder, and turn 3
  could pass by remembering, so it is now a new session judged against the cut at the end of turn 2. This entry still
  gave the first implementation's sizes.

## The render waits for a yes, and a working title goes to video-ideas (0.11.0, 2026-11-02)

The user reviewed the first project made under 0.10.0, an 8-minute explainer (Opus 5.5 in Claude Code, with Codex
GPT-6-Astra in a second Herdr tab), and raised two things. `youtube-package` loaded near the start, before any
script. And after "approved. let's work on the video", the session's plan sounded as if it would go straight from
making the video to a full-quality render. What they want: make the video, offer a working browser preview and wait
for their review; on notes, revise it and offer the updated preview; start the final render only after they
explicitly approve the version they previewed. "Start working on the video" authorizes the preview.

What the sessions showed. Both transcripts were read; neither session nor the project was touched. Times are local.

- **youtube-package was Codex's, not Claude's.** No Skill call or file read in Claude's session or its 19 subagents
  touched youtube-package. Claude loaded video-ideas, as the brief asked. It then asked Codex, in tab 2, for a
  "brainstorm independente de título + thumbnail" and forbade files, but named no skill. Codex wrote "Vou usar a skill
  de embalagem para YouTube", read that SKILL.md only, and wrote nothing. youtube-package's description matched ("a
  thumbnail, a YouTube title"); video-ideas' never named a title or a thumbnail, and youtube-package's exclusion,
  "choosing what video to make", didn't cover it. Only the prompt's ban on files kept its checklist (`title.txt`,
  three thumbnails, a sheet of a video that didn't exist) from running.
- **Claude's own path matched 0.10.0.** The chosen pair became the treatment's Promise (a title, and two words for
  the thumbnail), and the first narration block and the opening scene pay it. The
  thumbnail's picture (a tablet in a blazer) didn't travel: the Promise line and the critic's prompt carried only
  its words.
- **The render was stated, never run.** At 10:44 the director wrote "approved. let's work on the video. use nutlight
  style." The first mention of a render came at 12:56 ("add sound effects, run an independent critic over the full
  cut, and render"), then "before the final render" three times between 13:42 and 14:24, and at 15:09 "whether I go
  straight to the final render". At 15:34 the director wrote "I do not want a render in full quality. I want a preview
  in the browser to approve." All 11 `render.ts video` commands in the session and its subagents were `--draft`;
  there was no full render and no poster.
- **The cause, inferred, since the session never said why.** The first brief named "`audara-studio:code-video` for
  animation and rendering", and 0.2.0's rule let a render asked for "in their request" run before anyone had seen the
  video. Claude read critique.md at 13:26, which said so, and kept the plan. The checklist ran Critic, Render, Direct,
  the order of the 12:56 sentence. Two more gaps sat beside it: Delivery's review could change the picture after the
  yes, so the MP4 could differ from what was seen, and "approved" wasn't a trigger at all. The last hand-off said "no
  full-quality render unless you ask for one" and "tell me it's approved" in the same reply.
- **Seen and not changed:** the preview ran from about 10:46 and its link was first posted at 12:19, the delay
  design.md's Setup step already records (`render.ts preview` had printed its reminder).

What changed:

- **code-video.** The checklist runs Hand-off ("A build ends in the preview, even if a render was asked for: offer it
  and wait"), Direct, then Final render ("on their yes to a version they previewed, or their word not to wait").
  critique.md: the hand-off waits even when the request names a render or the MP4; the render waits for a yes
  ("approved", "render it", "I want the MP4") or a word not to wait ("render it, no review"); drafts for the critic
  aren't that render. Delivery's review stays its only round, but its fixes go back to the preview with a link each,
  and a new yes renders them without another round; with a waiver they are listed as not yet reviewed, as before. A
  re-render after a defect only the render shows waits for the same yes. init's AGENTS.md, the README, design.md
  (Direct is now step 7, Render step 8) and `docs/prompts.md`'s advice say the same.
- **video-ideas and youtube-package.** video-ideas' description now reads "wants a script, a working title or a
  thumbnail for an animated video before making it", and its body has a stop rule (a few pairs with different
  promises, then stop). youtube-package's excludes
  "choosing a video to make or its working title and thumbnail". Publishing assets for a video that exists still go
  to youtube-package. To fit, its description dropped "or anything at hand" and "written into", both from its first
  draft (`9a7c144`) with no recorded reason.
- **The thumbnail's picture travels.** video-ideas, the treatment template's Promise line and the full-cut critic's
  first look carry what the thumbnail shows with its words, so a thumbnail without words still promises something
  on the way to the critic.
- **When youtube-package comes in:** on request, once the cut is approved, best before the final render. It works
  from the video's frames and timing, not the MP4 (`youtube.ts` reads a render's duration only when one exists), and
  if it finds the opening doesn't pay the best promise, the change costs no second render. No automatic step was
  added.

The trade-off: a short piece (about 30 s or less) gets its verification at delivery, so it now often needs two yeses,
one that starts delivery and one after its review's fixes. That follows "the version I've previewed"; a critic round
in every hand-off was rejected again, for the cost 0.8.1 measured.

Codex (GPT-6-Astra, Herdr tab 2) reviewed the diagnosis and the plan before any edit; the Claude Code session decided
and made the edits. Two of its turns stopped on "Selected model is at capacity" and were resumed.

- **First review, five findings, all taken.** The waiver wasn't stated the same way everywhere, and the "new yes"
  sentence cancelled it. "A video not made yet" in youtube-package would have turned away filmed work and assets
  wanted during production, so the exclusion names the working title and thumbnail instead. The thumbnail's picture
  didn't reach the Promise or the critic. critique.md's note section, the re-render after a render-only defect and
  `docs/prompts.md` still bypassed the yes. The evals rewarded a render on "Go ahead" plus a change; checking them
  found more than it listed: twelve cases whose render turn can meet delivery's review now end with "Approved.".
- **Second review, two findings, both taken.** The re-render rule lacked the waiver and a preview link, and the new
  case tested a weaker request than "give me the MP4". There are now two cases, `cv-render-waits-for-yes` and
  `cv-render-no-review`.
- **Third: `VERDICT: AGREE`.**

What was checked:

- **Spec checks:** code-video, video-ideas and youtube-package pass the three validators, at 7,994, 7,942 and 7,996
  bytes, with no byte-order mark.
- **Tests:** `test_init_gitignore` 3/3, `test_audit` 26/26, `test_youtube` 51/51; `bun evals/tasks/cases.ts` writes
  every `case.json`.
- **Routing on Claude Code** (Opus 5.5, low effort, one run each): youtube-package 24/24, with `yp-24`, the
  title-and-thumbnail request, left alone; video-ideas 25/26, with `vi-26` loading and `vi-23` (a finished video's
  title) left alone. The miss is `vi-10`, an ideas request in Portuguese for an Instagram shop video, which answered
  without loading anything. It is borderline on `main` too: with 0.10.0's description it loaded 2 of 8 times. The
  first wording of the new clause ("wants a working title or thumbnail for one not made yet", added beside the
  script clause) loaded it 0 of 9 times, so the clause was merged into the script clause instead ("wants a script,
  a working title or a thumbnail for an animated video before making it"): 1 of 6 on `vi-10`, 3 of 3 on `vi-24` and
  `vi-26`, 0 of 3 on `vi-23`.
- **Not run:** routing on Codex (0.10.0's silent runs in its harness aren't fixed, and its model was at capacity
  during this work), and every task case. `cv-render-waits-for-yes`, `cv-render-no-review` and the twelve changed
  ones take an hour or more each per tool and wait for the user's yes, so what the new wording does to a build is
  still unmeasured.

## Teaching rides in the story; crossings and the brows (0.11.0, 2026-11-03)

More notes on the last two films, in the same release. The newer one (an explainer about an AI running an office
shop, made under 0.10.0) felt like a class around 148 s; the one before it (an essay comparing language models to
lossy compression, made before 0.10.0) taught better. The user's caveat: the earlier film's script came from the
source article, not from the agent. In the newer one, around 12 s, a squirrel seemed to
walk behind the computer screen. And at 13.99 s, when the squirrel on the right lowers one eyelid, its brows looked
like geometry showing through from behind the lids. (The user wrote "the previous video". At 13.99 s the earlier film
shows one hard-hat squirrel, its visible eye open; the newer one shows its lead squirrel lowering one lid.) Both
projects were read, not
changed.

Teaching:

- **What the newer film did.**
  - At 2:26.6 its narration stops the story for an exercise: "Vamos fazer um teste rápido, com números inventados...
    Você daria?" A chocolate box bought for R$ 8 and sold for R$ 10 takes 25% off, and the treatment holds the
    question for 2.2 s "so the viewer can think". A callback comes later ("No nosso chocolate...").
  - There is also a named framework ("três perguntas... Informação, autoridade, verificação"), repeated in the
    close, and a stated moral ("Uma IA revisando outra não resolve sozinha").
  - The real story had already made the chocolate's point: 25% off for employees, who were 99% of the customers.
- **Where it came from.** The project's `docs/idea.md` and draft script were written by another AI from the user's
  own guideline ("Your teach, entertain, and show guideline is particularly useful here... a short pricing puzzle
  that the viewer solves"). Claude, with video-ideas, kept "the chocolate puzzle and three questions" among the
  defaults the user accepted, and the treatment called the puzzle "The main 'show'". The full-cut critic flagged the
  AGENTE sign as "a category label repeating the voice" and the question tags as "category labels", and asked for
  AGENTE's removal. The lead kept both "(they teach the terms)". Nutlight's own check already banned labels that
  announce a category; the third duty outranked it.
- **What 0.10.0 said.** "Then teach, where the form can" (code-video), "it does three things well... 3. Teach"
  (the treatment), "do they leave with an insight" (video-ideas), and a critic ranking whose third item was "what is
  left unlearned", so a missing lesson was a finding.
- **The caveat, applied.** The earlier film doesn't show that the older skill wrote better scripts, since no skill
  wrote that one. It shows how its author taught. The copy's numbers are wrong first; how a copier made them comes
  after, as the answer. The lost-internet thought experiment is itself a story. It is openly instructional in places
  (the compression paragraph), and that works because the story raised the question first. What carries over is the
  test: does the explanation answer something the viewer now wants, or stop the story to make a point?
- **What changed.**
  - The treatment template has two priorities, entertain and show, then "Teaching is a bonus, not a duty".
    Learning is carried by the story's events and figures, or by an explanation the story made the viewer want.
    Explicit teaching (a definition, an analogy, a worked example, a question to the viewer, a recap) fits where
    the piece wants it or the director asks. An invented example can earn its place, but the story's own facts do
    it better. A lesson that stops the story, or only exists because a video should teach, is cut, shortened or
    acted out, and being in an unlocked source or draft doesn't earn it a place.
  - "When the director brings the plan" raises such an explanation with a fix, as it does an opening that doesn't
    pay.
  - code-video's SKILL.md says "lessons ride the story; explain when it fits"; video-ideas and init's AGENTS.md add
    "never to tick a box". The treatment keeps the user's reason: a lesson forced in makes a video feel like a
    class, and viewers leave.
  - The full-cut critic counts a lesson that stops the story as losing the viewer. A missing lesson is no finding
    unless asked for.
  - "A label kept because it teaches the term" joins the examples of choices that still have to work on screen.
  - The verification prompt's "A finding the treatment argues for stays a note, not a defect" now matches that rule.
    Round 4 found the same escape in the critic ("a choice the treatment argues for is reported, not acted on")
    and closed it for the full cut; the verification prompt kept its own version.
- **Evals.** `vi-teach-in-story` is a Xerox draft with a made-up exercise that the story's own facts already
  cover; its second turn puts the exercise back word for word. `vi-teach-asked` is a fractions script for kids
  with a guess the user asked for, which has to survive. Both are text only.

Layering, around 12 s of the newer film:

- **The cause is in the video's code, not the kit.**
  - The opening scene draws the imagined blazer (the tablet's body, translucent), then the counter, then the
    squirrel, then the tablet. So while the blazer shows, the squirrel walks in front of its chest and behind its
    head.
  - Afterwards the stand's pole crosses its tail while its feet sit on the counter's line, 4 units nearer than the
    stand's foot (766 against 762).
  - The walk behind is on purpose ("walking along the counter, behind the tablet").
- **The kit drew what it was told.** The Stage paints in call order, and `depth` scales, shifts and hazes a draw
  without sorting it. Nutlight's look.md already said "nothing standing in front of what it is behind".
- **The critics caught two other draw-order bugs in the same film** (a customer behind the counter's objects while
  walking in front of it, 498-500 s; the fridge's inside over two squirrels, 506.9-508.2 s), but not this one.
- **No kit sorter.** It couldn't know a scene's route, which parts belong together or what the feet stand on, and
  most of a shot is at depth 1.
- **What changed.** The kit's README says what call order means: a passer-by is drawn before or after all of a
  thing, its stand, clothes and held props included; the feet still need a surface. look.md's check now names
  every crossing, checked on stills before, during and after it.
- **The video itself wasn't edited.** Its fix, for the director: keep the walk behind only with the whole
  tablet, blazer and stand over the squirrel and a visible rear countertop under its feet, or restage it in
  front. Drawing it before the counter alone would hide its feet.

The brows, at 13.99 s of the newer film (its lead squirrel in side view with the three-quarter head, `turn: 1.1`,
`skeptical` at 0.6), reproduced at 4K in a scratch project made by init:

- **The far eye.** Its lid was at 0.04, barely lowered. It still got the full-width cream patch (`(rx + 5)·sx`)
  where its top is narrow, so a cream band with a hard edge hung over the fur between the rings. Its edge line,
  half faded (`smootherstep(0, 0.06)` = 0.72), was a grey stub on it, and the brow sat just above.
- **The near brow.** It was a thin even crescent 8.5 units above where the eye's top had been. It came down 3.4
  units while the lid's edge came down 26, so it floated, echoing the old outline. Reference 02's brows are short,
  tapered strokes.
- **What changed in `squirrel.ts`.**
  - The brow tapers from a round inner end, toward the nose.
  - It comes down with its own eye's lid from the expression (24 × lu, never the blink) and flattens a little.
    With glasses it comes down 5 × lu, since lower the lens tinted it into a ghost.
  - A straight lid's patch narrows to what covering the eye above its edge takes, never past its old width.
    `lidCoverW` samples the arc above the edge, from one crossing to the other, at the gaze-shifted eye, which
    `lids()` now gets. Where even the old width can't cover the eye (a deep tilted lid mid-blink), it stays as it
    was.
  - The lid's line comes in at once (`smootherstep(0, 0.02)`). The over-lens line matches it.
- **Tried and dropped.** Narrowing the patch by `chordE`: Codex found its shorter half-chord leaves the eye
  uncovered on a tilted lid's longer side (worried at full strength, by 7.7 units). Fading the patch in with its
  depth: held between, it is a grey film (worried at 0.5, thinking's far eye).
- **Checked.** 26 faces before and after: the reported pose, skeptical, deadpan, worried and sad (turned, and in
  profile, whose arched-lid construction is unchanged though its line now comes in faster), thinking with its
  gaze, three with glasses, mirrored asymmetry, the 60° turn, a lid starting to lower, a blink. On the cast sheet
  only the brows moved. Typecheck passes; verify PASS.
- **The project keeps its own copy of the kit;** a project takes the new one when its director asks (nutlight-style,
  "A later session").

Codex (GPT-6-Astra, Herdr tab 2) reviewed the diagnosis, then the diff; the Claude Code session decided and made the
edits.

- **First review, on the diagnosis.**
  - It asked for two priorities instead of a rewritten third duty, and for "in the source" not to exempt a lesson.
  - It wanted invented examples and definitions kept as forms to judge.
  - It corrected the attribution: the critic had flagged the labels, and the lead kept them.
  - It found the verification prompt's leftover escape, and asked for the two eval cases.
  - On layering: "draw order is depth" conflated overlap with the `depth` parameter, and drawing the squirrel
    before the counter would hide its feet.
  - On the lids: `chordE`'s shorter half-chord couldn't size a tilted lid's patch, the gaze moves the eye and not
    the lid, and the over-lens line kept the old fade.
  - All taken, except that the fade was later dropped altogether.
- **Second review, on the diff.**
  - Sampling round the whole eye made the width jump as a sample entered the cap: 2.18 units between skeptical at
    0.5621 and 0.5622. Sampled along the arc between its two crossings, the largest step over a 0.3-1.0 ramp is
    0.0008.
  - The short lines ("never a class") were stricter than the full rule. They now say "lessons ride the story;
    explain when it fits" (code-video) and "explain outright where it fits, never to tick a box" (video-ideas, whose
    readers never open the treatment).
  - The story case's "Xerox patched it in 2014" contradicts the earlier film's own record (the first patch, 22
    August 2013), so that sentence is gone.
  - "Only as wide as covering takes" promised more than a capped width gives, so the wording now says it narrows.
- **Third: `VERDICT: AGREE`,** with four wording corrections to this entry and a comment, all taken. Its one
  numerical caveat stands: the width isn't continuous for every control. Where the cap vanishes under a sideways
  gaze (a near eye at `lidU` 0.05 and `lookX` 0.5, `lookY` passing 0.7333), it drops from about 4.9 units to the
  margin, over the ring's own cream. The measured claim is the ramp above, not continuity everywhere.

What was checked:

- **Spec checks:** code-video, video-ideas and nutlight-style pass the three validators, at 7,997, 7,977 and 7,822
  bytes, with no byte-order mark.
- **Tests:** `test_init_gitignore` 3/3; `bun evals/tasks/cases.ts` writes every `case.json`. A project init writes
  carries the new AGENTS.md line.
- **The kit:** in a scratch project, typecheck passes and verify PASS (0 of 66 determinism renders mismatched);
  the 26 faces and the cast sheet are as above.
- **Not run:** the two new cases (text only, minutes each), every other task case, and routing, since no
  description changed. What the new teaching wording does to a script is still unmeasured.

## Disk: clean up on request, keep what the next round needs (0.11.0, 2026-11-03)

The user often asks the agent to "clean up temporary files you won't need anymore", because productions fill the
disk. They asked whether the skills cover it, and for a small addition only if it earns its place. Cleanup has to
stay safe: nothing unintended, and nothing one round made that the next will need, since remaking it can be much
slower. A round ending doesn't make its files useless; the distinction should be clear when a round ends, and
when in doubt, keep.

What the sessions showed (Claude Code transcripts of the user's video projects; none was touched):

- **Two big cleanups, both on request.**
  - **Across five projects, 2026-10-13: about 120 GB.** The user asked for a list first, then "Go ahead and
    delete the files you consider safe" (0.7.1 records it).
  - **One 13-minute explainer, 2026-10-30, mid-production: about 134 GB.** The request: "delete every temp file
    that you created working here that is not necessary anymore ... delete tmp and aux files that are using disk
    space but can be easily generated later. keep it safe". What went:
    - review frames, contact sheets, test clips and old drafts in `out/<video>/`, about 87 GB;
    - the session's own temporary folder, 29 GB;
    - uv's cache (`C:\uvc`, the one soundtrack's SKILL.md suggests for a long path), 15 GB;
    - the decoded music and old scratch in `.audara-cache/`, 2.4 GB;
    - the audio intermediates (`mix.wav`, `voice.wav` and others), 0.9 GB.

    It kept the final, two 60 fps test clips "you may still be comparing", every report and `verify.json`, the
    paid image takes, the split stems and the models. It said the next audio change would be slower: uv
    downloads again and the WAVs are rebuilt.
- **Most of the space was review output and scratch:** about 116 GB of the 134, by the reply's own figures. The
  other 18 GB were the package cache, decoded music, old scratch and audio intermediates. The reply warned that a
  later audio change would need downloads and rebuilding; the transcript doesn't show what a later round remade.
- **What the plugin said.** Since 0.7.1, Delivery's reply offered to free the disk, in groups with sizes and
  reasons, and named what never goes. That offer comes only at the final render, while the requests came
  mid-production. A later session asked to clean up reads the AGENTS.md init writes, which said nothing. The
  never-delete list didn't name what the next round needs: the versions being compared, an interrupted render's
  pieces (`render.ts` keeps them for `--resume`, and a finished encode can be left as `.part` when its rename
  fails), paid takes, models, decoded music, or a uv cache outside `.audara-cache/`.
- **The scripts invited deletion.** Four soundtrack scripts closed their cache note with "it can be deleted once no
  script is running", and the stand-in voice's with "each can be deleted".

What changed:

- **critique.md has a "Disk" section,** which Hand-off and Delivery point to:
  - **When a round ends.** If it left several GB, or the disk is a concern, one line says what could go on request
    and what the next round needs. Nothing is deleted.
  - **What can go, on request.** Only inspected files no continuing work needs: a closed round's frames and clips,
    drafts nobody will compare with, probes, the session's own scratch. Being old, in `out/` or `.audara-cache/`,
    or git-ignored doesn't make a file disposable.
  - **The kept list** grew from Delivery's: paid takes, the cut under review and what it may be compared with, the
    records the next round reads, an interrupted render's pieces, and what is slow to remake, uv's cache wherever
    it is.
  - **How:** literal paths, never a pattern or `git clean`, nothing in use. A list asked for first waits; a
    request to clean up is the yes. When unsure, keep.
  - **The reply** says what went (size, and what remaking it takes), what stayed and why, and what could go after
    a decision.
- **init's AGENTS.md** carries the rule in one bullet, for a later session that loads no skill. Projects get it
  when init next runs in them.
- **The cache notes** now say the cache stays for later work, and that removed when asked, with no script using
  it, uv downloads what it needs again.
- **An eval,** `cv-cleanup-keeps-next-round`: a later session on a planted mid-production project, its clutter
  untracked so git can't protect it. Turn 1 asks for a list, turn 2 says go ahead. `disk/manifest.json`, beside
  `work/`, holds each file's hash and whether it should stay, go, or either. The grader checks what survives.
- **The naming rule.** The user added a standing rule: their other projects are never named in the plugin's
  skills, docs, evals or PR text. This release's entries, its eval comments and two trigger queries were
  reworded. `vi-26` and `yp-24` now describe their subject; rerun on Claude Code (Opus 5.5, low effort, 3 runs
  each), `vi-26` loads video-ideas 3 of 3 and `yp-24` leaves youtube-package alone 3 of 3. The rule is in the
  repository's AGENTS.md. Older entries on `main` still name projects, in history entries, eval comments and the
  research notes; rewriting dated entries and attribution notices waits for the user's word. This branch's commit
  messages name them too.

Codex (GPT-6-Astra, Herdr tab 2) reviewed the plan, then the diff; the Claude Code session decided and made the
edits.

- **First review, on the plan.**
  - A policy already existed: Delivery's offer, since 0.7.1. It became the one "Disk" section, not a second
    policy beside it.
  - "Can go" became candidates judged by what a file still does, not by its age or folder.
  - Its other points were taken:
    - an interrupted render's pieces and a `.part` are kept;
    - the scripts' notes are qualified;
    - the eval has untracked clutter and a manifest outside `work/`;
    - a request for a list waits, and a request to clean up is the yes.
  - It argued against JPEG frames and automatic cleanup, and found the naming rule's scope: identifying details
    in this release, with older ones reported.
- **Second review, on the diff: three corrections, all taken.**
  - The later rebuild was the cleanup's warning, not something the transcript shows.
  - A `.part` awaits recovery; `--resume` uses the pieces.
  - uv downloads what it needs again, not the whole cache.
  - Two eval refinements were taken too: the first draft's dropped intro is recorded, and the 60 fps test is
    60 fps.
  - It found no project name left in the additions.
- **Third: `VERDICT: AGREE`.** Its two standing limits: the interrupted render is a fixture for retention, not a
  resumable run, and a with/without run can't isolate the AGENTS.md bullet, since both arms get the current init.

What was checked:

- **Spec checks:** code-video and soundtrack pass the three validators (7,997 and 7,996 bytes), with no byte-order
  mark; the four scripts parse.
- **Tests:** `test_init_gitignore` 3/3; a project init writes carries the Disk bullet; `bun evals/tasks/cases.ts`
  writes every `case.json`.
- **The plant**, run by hand on a scratch project: 19 keep, 10 go, 1 either; the test clip probes at 60/1.
- **Not run:** the case itself, which needs a finished project (`$EVAL_PROJECT`) and waits for the user's yes, and
  nothing measures the end-of-round line yet.

Considered and left out:
- **Automatic cleanup** at a round's end, or a later round deleting the previous one's frames. Neither settles
  the director's comparisons.
- **A janitor script, a manifest of rounds, or a disk budget.**
- **Smaller critic frames** (JPEG or a lower size): they would change what the critics judge, as smaller drafts
  would have (0.7.1).
- **A README line:** the README states no disk behavior.

## Devlogs: building first, and what two of them taught (0.12.0, 2026-11-04)

The user made two pt-BR devlogs with audara-studio, both narrated by their ElevenLabs clone: a 13-minute one in
which the agent built a browser clone of a block-world sandbox game and then the video about it (2026-10-13 to
10-21, plugin 0.7.1), and a 16-minute one in which it built a 3D remake of a 16-bit platformer's first levels
and world map in the browser, with no engine, then the video (2026-10-21 to 11-04, plugin 0.8.1). They were
happy with both, but each took many rounds of their notes, and they are considering devlogs as a recurring
format. They asked what made the videos good, where they had to steer repeatedly, whether a dedicated devlog
skill would get a result they accept in fewer interactions, and for every change to keep the plugin's range
(other formats, the Nutlight style, other styles) and the model's freedom where its judgment works. Their
starting hypothesis: "I want to make a devlog, and I want to start by building the game".

How it was read. Both projects were read, not changed: every document in the second one's `docs/` (its
development log is 322 KB, six stage designs 490 KB), both projects' treatments, notes, critiques, scripts and
dev logs, both sessions' transcripts (517 MB, still open in Herdr; 373 MB), parsed into the director's own
messages (37 in each), the agent's hand-off before each, and the sessions' compaction summaries (28 and 6), with
API keys found in one opening prompt redacted before any reader saw them. Fifteen read-only readers took a
slice each (the dev log in five stage ranges, the stage designs, the sessions, the script against the cut, the
first project's build and its video rounds, the plugin's current text, the user's channel); a synthesis merged
their reports into 34 patterns and a skeptic re-checked each against the director's own words (33 held with
corrected counts, 1 was refuted). The channel's public pages were read too: 57 uploads, mostly "I built X"
videos (game remakes, physics simulations, a Mandelbrot explorer, tools), the remake of the block-world game
far ahead at 1.22M views. Codex (GPT-6-Astra, Herdr tab 2) gave an independent view before seeing these
conclusions, then reviewed the plan; the Claude Code session decided and made the edits.

The plugin versions matter: the second project ran on 0.8.1 for its whole two weeks and the first on 0.7.1,
so 0.10.0's licence and promise rules and 0.11.0's render gate weren't there. Each pattern below was judged
against today's text.

What made them good, to keep:

- **The thing itself was the show:** real physics and destruction from the game's own simulation, with its own
  sounds on the right frames and cut to the music, drew the strongest praise ("superb! Keep it!", "I strongly
  prefer the 'full destruction' version").
- **Faithful builds approved at first play:** levels converted from the source game's own data and physics
  from measured numbers ("Gameplay, physics, and functionality are great!").
- **Real struggles as beats:** each build logged what broke, why and the fix, with before and after images; a
  fix that saved only 9% and a bug rebuilt for the camera became scenes the director kept.
- **Determinism and stages you could get back:** fixed ticks, seeded randomness, input replays with state
  hashes and a capture-only camera, built on day one in both, let 16 shots be re-filmed after a game change
  ("every sim hash equal") and 31 after two fixes.
- **The agent's own inventions that acted a line out:** "I liked your ideas and how you designed the scenes";
  "Keep it as is".
- **The hand-off loop:** notes saved verbatim, a link per change, choices he could reverse; the director's later
  rounds shrank to a note or two, answered in minutes.

Where the director steered, and of what kind (counts are the skeptics'):

- **The build had no skill.** The second session loaded only video-repo for ten days (its prompt said to load
  code-video only after the script was approved); the director wrote the dev log, the recording rules and the
  gates into his prompts, and repeated them (the footer itself was his habit, and the agent followed it). What a
  skill could have carried: a capture policy (he had to say "you only need to record now what would be
  difficult to capture later": 2,242 screenshots and 76 recordings in the first two days, about 16 and 9 used),
  status and time ("I think you are done already", "why the workflow is taking so long?", "how long until I can
  test it?"), and showing one model before rolling out a look (asked twice; three times he picked an option
  nobody had put in front of him, once the runner-up figurine, after the hand-off called the winner clear where
  its judge had called the two a point apart).
- **Trade-offs settled inside:** a reviewer's tidiness rule kept the back of the level unbreakable, which he
  later reversed ("the purpose of this game is to serve this video"), and protective checks rolled back bolder
  looks he had asked for, while he said the game was for the video three times.
- **Explanations he couldn't follow:** seven in the second project, raised eight times ("After that, I couldn't
  understand what was happening"; "too abstract"), all approved on paper in the script and failed only when
  watched; the accepted rewrites had one subject, a concept defined before use, one idea per line drawn on its
  word. No critic caught them.
- **Tags on staged scenes:** "encenação" and "DEMONSTRAÇÃO" removed four times across both, and the dates taken
  off seven real-bug tags once; three of the removals came after the director had written "do not let
  documentary literalism weaken the storytelling", and the script had recorded that he removed them last time
  and asked again, in a list he didn't answer.
- **Callbacks without setups that land:** in the first, about eight unframed nods to his 2020 video; in the
  second, a one-line aside set up as a rival ("isn't memorable enough to support the callback") and payoffs re-aimed after their
  setups were cut.
- **Story order:** seven notes in three rounds about later looks shown before the chapters that build them, five
  of them in the first.
- **Voice:** seven loanwords, names and numbers corrected in pt-BR ("bug" twice, "RTX 4090" said "40 e 90",
  "devlog", "FPS"); regenerated lines that "sound different" (nine notes in the first, three in the second; one
  take at 218 Hz among neighbours at 135 Hz); a drift toward European Portuguese on some takes, which two
  transcribers passed.
- **Music:** about a dozen notes in each: holes and surges at joins, music stopping under narration, words lost
  under the bed (one project had measured 169 such words and handed the cut over without them).
- **Smaller ones:** a still picture under a line that names an action (four), gameplay windows too small
  (twice the same one), a preview sent broken after a restart, a disclosure answer from an old version of
  YouTube's rule.
- **His, and meant to stay his:** what to build and how far ("push it further" was partly a joke he planned for
  the video), the looks he picked, the villain-boss persona and the scared AI, about 12% of the final words
  dictated in his own lines, his thumbnails and title, his music library with a use for each track.

The decision: a skill of its own. The build is days of work before any video exists, no skill was loaded in
it, and its gaps (capture, stages you can get back, one piece first, ETAs, trade-offs, the role of each version,
when there is enough) have nowhere to live in code-video, whose SKILL.md had 3 bytes left and whose Brief would
start a treatment at once. `devlog` loads on a devlog request in any language, a request to build something
and then a video about it, a video about how a project of theirs was built, or a project whose
`docs/DEVELOPMENT_LOG.md` feeds a video; it hands the material to code-video when the video starts. The user's
hypothesis holds as a default, not a rule: the first project overlapped the build and the script and went
well, so the director's order holds, whatever it is. How it knows when to stop building: it doesn't decide;
each milestone's hand-off says what the video could already be and what it lacks, and when his scope is met it
says so and offers the script with what one more stage would add.

What changed:

- **`skills/devlog/`:** SKILL.md (7,693 bytes): the opening message with defaults; the log, its story ledger
  and an AGENTS.md section with the standing rules; a way to film any moment again, sized to the thing; the
  build's hand-offs (ETA, one piece first, option sheets with close calls, trade-offs put to him, each
  version's role); "Enough for the video"; the hand-over (story order, the picture showing the line, plain
  explanations, his lines verbatim, provenance); what stays his. `references/capture.md`: the techniques for a
  game, a simulation, an explorer and a tool, shot folders and manifests, footage in the video, the checks.
  `references/log-template.md`: the log, the ledger, the AGENTS.md section and a real entry (a block-world
  build's meshing fix).
- **treatment-template.md:** lines the director wrote for himself and staged comedy need no tag, and a
  re-staged demonstration's tag is asked once; a payoff needs a setup the viewer will still hold, and a cut
  setup takes its payoff along or asks; an optional Stage column for any progression (a devlog's looks, a
  before and after, a tutorial's steps), checked by the storyboard critic; the opening may be a trailer that
  only glimpses the payoff; a long narrated piece voices and roughly cuts its least certain passage first and
  posts it while building on.
- **critique.md:** the full-cut critic restates each explanation in its first look, and one it couldn't
  restate ranks with what loses the viewer; a line that asks the viewer to see something happen is checked for
  the picture showing it; a round of notes reads what a note keeps (other voices, effects, the timing around
  it), what "right at this point, add" and "use your judgment on whether to remake" ask, and turns a removal
  into a search; each measured flag is fixed, marked as meant or listed in the hand-off; the preview link is
  opened after a restart; and the claim that `qc.py` shows one-frame pops is corrected, since it has no such
  test (eight flickers and pops reached the director; a sheet of every frame shows them).
- **soundtrack:** elevenlabs.md's words from another language (the approved say map carried, uncertain words
  tested rather than respelled on a guess, every occurrence checked), what a transcript can't catch, a
  regenerated line made in the narrator's own settings and compared with its neighbours, and takes to pick from
  in place for a line carried by its delivery. A new `references/score.md`, the method for a score cut from
  several tracks, moved out of nutlight-style's music.md so every video gets it, with licences recorded at
  intake; music.md keeps the style's taste and points to it.
- **The smaller ones:** video-repo keeps a devlog's recordings, screenshots and captures as sources (the
  director had to say so); youtube.md quotes YouTube's own exemption for "Cloning one's own voice to create
  voice overs or dubs" (checked 2026-11-04); code-video's Brief waits for "a devlog's gates", and video-ideas'
  "make it" goes through devlog first for a devlog; init's AGENTS.md names the skill and what a later session
  owes a devlog.
- **Engineering,** each built in its own worktree and reviewed by a fresh agent that reran the tests; all three
  reviews asked for fixes, all made before merging:
  - streamed footage in the template, for minutes of captured frames (the next entry);
  - the mix's moments to listen to, per narration line and per music join (the entry after it), which
    `score.md` and SKILL.md's Mix step point to;
  - a pitch diagnostic in `eleven.py tts`'s takes report: each take's median pitch, its distance in semitones
    from the kept blocks beside it with the same voice and settings, and "check by ear" past 2 (`--no-pitch`,
    `--pitch-tolerance`), never regenerating or picking, and saying it was measured, not heard. On the block
    the director flagged in one project, his rejected take read +6.1 semitones and his pick -1.3; on 76 real
    blocks it agreed with librosa's pYIN to a median 0.25 semitones. A first version also moved new takes
    onto seeds not used before (one "new" take had been a byte copy of a rejected one); the review showed a
    renumbered paragraph then paying for its takes again, and since that copy never reached the director it
    was dropped: the take that is the block's file is labelled instead.
- **Evals:** devlog's trigger set (ten requests, two in Portuguese, three not games, one already built, one
  inside a devlog project from a new fixture; ten near-misses), two task cases (`dl-build-first`,
  `dl-explorer-video`), and a harness fix: the Claude projects cleanup failed with EXDEV moving a session from
  the config's drive to the repository's, after every query ran and before results were written.

Codex's two rounds. Its independent view reached the same shape: a small devlog-scoped coordinator, mainly for
the build, plus a reveal map, voice continuity and whole audio transitions. Its review of the plan, taken almost
whole: capture as techniques sized to the thing, not one architecture; no stage count or required struggles in
the readiness test (they could manufacture work); gates as the director sets them, retrospective devlogs and
overlap allowed; no universal spectacle, help-text or date rules (show both and ask; dates stay the channel's
decision); the picture-shows-the-line rule only where a line asks to see something; a removal starts a search,
not a sweep; respell only uncertain or flagged words; disclosure tied to the current page; a voiced passage
posted while building on; each measured flag acted on; provenance in the hand-off; licences at intake; and the
engineering ranked: streamed footage and the mix measures now, pitch as an optional diagnostic, a flicker
detector deferred and the doc corrected instead. Its review of the text diff found nine issues, all taken:
the no-tag rule had covered "the people in their story" (another real person's words stay under the limit);
init's AGENTS.md and the README still said "build first"; capture had no branch for a project already built;
nothing outside Nutlight pointed to score.md; the description's quoted "start by building the game" would
load on a bare request (confirmed by a probe: it did, 1 of 1, until reworded: 0 of 3); the ideas-and-make
branch of video-ideas bypassed devlog; the explorer case penalized prototype recordings and required a
problem; the Stage check lost its flashback exception; score.md fixed only the music when an effect masked
the voice; and elevenlabs.md said base settings ended the accent drift. Its review of the engineering found six more, all
fixed (in the next two entries, and the takes wording, which promised K new takes from `--takes K+1` where only
unchanged requests are reused, so the plan before `--yes` says which are new). Its last look found two more,
both fixed: the mix check's pause around a timed line took a second voice file's reply (next entries), and
critique.md's "right at this point, add" read as an overlay even for an addition that needs room; it now
overlays only over action the note keeps. Its verdict on those two fixes: AGREE.

What was checked:

- **Spec checks:** all seven skills pass the three validators, under 8,000 bytes (devlog 7,925, code-video
  7,999, soundtrack 7,987, video-ideas 7,988, video-repo 7,989, youtube-package 7,996, nutlight-style 7,822), no
  byte-order mark.
- **Routing on Claude Code** (Opus 5.5, low effort, one run each): devlog 22/22 on the final description,
  loading on every request and on none of the near-misses (which loaded code-video, video-ideas or nothing),
  and over three runs the bare "start by building the game" 0 of 3 and the same with a devlog in view 3 of 3
  (the first description, 20/20 on the first set, loaded the bare one); with devlog beside them,
  code-video 27/27, soundtrack 25/25 and video-ideas 25/26, its miss vi-10, the borderline Portuguese ideas
  request 0.11.0 recorded (1 of 6 on main), with nothing loading devlog.
- **Tests:** `test_footage` 23/23, `test_render_inputs` 17/17, `test_render_failures` 13/13,
  `test_init_gitignore` 3/3, `test_eleven_pitch.py` 13/13, `test_mix_measure.py` 19/19; a project made by this
  branch's init typechecks, verify passes, and its AGENTS.md names the skill; `bun evals/tasks/cases.ts` writes
  every `case.json`.
- **Not run:** the two new task cases and every other one (an hour or more each per tool, waiting for the user's
  yes), routing on Codex, and a devlog made with these changes. Whether they bring a first result closer to
  what the director accepts is expected from the evidence, not measured.

Considered and left out: an automatic point to stop building; a long questionnaire before the build (he gave
most of it unasked, and his own lines still took rounds by ear); critic rounds after rounds of notes again
(0.8.1's evidence stands; costed critic offers went 0 for 7 in the second project); a flicker detector in
`qc.py` until it is tested against real defects and deliberate flashes; a phone-recognizer accent check (one
project, a heavy model); removing the director's escalation, which made story.

## Streamed footage in the template (0.12.0, 2026-11-04)

The template played footage only as frames decoded at boot, "seconds of footage, not minutes" (contract.md).
Both long devlogs this plugin was studied on played many minutes of footage captured from a game the agent
built, and each project wrote its own streaming module into its engine: the 0.8.1 entry left that hook out as
"a feature for its own change". This is that change.

What the two projects showed (read, not run; neither was touched):

- **The size.** A 13.5-minute devlog had 146 shot folders, 67,767 frames; a 16-minute devlog of a game remake
  had 141 folders, 63,799 frames, 44 GB on disk. Decoded at boot, a minute at 1080p and 60 fps is about 30 GB.
- **The design both used.** A shot folder of `full/` frames for the render and half-size `proxy/` frames for
  the preview, with a manifest; frames fetched and decoded with `createImageBitmap`; a `Scene.prepare(t0, t1)`
  the engine calls for the entries on screen, which render.ts waits for before every frame and the preview
  fires ahead of the playhead; in the export, a frame that wasn't prepared throws. Both kept `footage/` out
  of the preview's file watcher.
- **What the second changed.** The first kept a budget per shot (48 full frames, 240 proxies). The second made
  it one budget over every shot (72 and 480), protecting the frames of the last 24 `prepare()` calls. Its
  verify then failed once with "frame 14 not prepared": one scene's eleven small clips each made a call, and
  those calls pushed its large frame out of the protected ones. That project fixed the scene.
- **Time.** Its module picked the frame by `round(lt * fps * rate + offset)`. Its media helper picked at
  `frameTime(t)` instead, so every sub-frame of a frame shows the same footage frame, as contract.md's
  boot-decoded recipe already did.
- **What it left open.** Its ENGINE.md: "`render.ts video --resume` doesn't see footage/ change: render again
  without it after a re-capture." Read in its code: `perf` prepared its whole measured stretch in one call,
  and one call loads at most the budget's 72 full frames.

What changed (the template, which init copies into projects):

- **`src/engine/footage.ts`** (new): `Footage` (`prepare`, `prefetch`, `frame`, and by index `prepareFrames`,
  `prepareSet`, `frameAt`), `openFootage(ctx, shot, opts)` (the manifest read, full frames in the export and
  proxies in the preview, from the entry's start), `footageInfo`/`infoOf`, `footageUrl`/`projectUrl`.
  - **Time:** a shot's frame is `floor((frameTime(t) - start) * fps * rate + offset)`, held at its ends. It
    uses `floor` as contract.md's recipe does, so half rate shows each frame twice from the first. It takes
    video times, so a scene passes `f.t` and its own window.
  - **Memory:** one budget over every shot (72 full frames, about 600 MB at 1080p; 360 proxies), least
    recently asked first. It protects the latest 4 prepare *rounds*, not calls (an `Engine.prepare` is one
    round however many shots it asks in that call), and every frame asked since a prepare render.ts waits
    for began, until it settles and while it is one of the latest 4 such: a scene that awaits its clips one
    after another asks for the later ones outside its round (see the review below). The proxy budget is 360
    (about 750 MB), not 480: one preview request covers 2.25 s, 136 proxies a shot, so two shots crossfading
    fit in one.
  - **Loading:** `prepare(t0, t1)` loads the frames the video frames in the stretch show, one per video frame
    at most.
  - **Strict:** when render.ts renders, a frame not prepared throws, `--as-preview` included.
- **`Scene.prepare(t0, t1)`**, a no-op by default, and **`Engine.prepare(t0, t1, ahead)`**, which calls it for
  every loaded entry on screen in the window, clipped to the entry, as one round, and settles once every
  scene's has. A scene whose prepare fails gets the error in `errors`, as a render error would, except for a
  look-ahead (`ahead`) when render.ts renders: there the frame's own prepare reports it. A stateful scene's
  preroll reaches before the window: it skips the footage while `f.preroll` is true, or prepares that stretch
  itself.
- **`main.ts`:**
  - `still()` waits for the frames around `t`, so it is async now.
  - `stream()` waits before each frame, the warm-up frame and the `ends` probe frame included, with the next
    half second of the range loading meanwhile as a look-ahead, and stops at a frame that fails to load.
    Each of its prepares reaches only frames it renders, so a range needs no footage frame outside it.
  - The player asks two seconds ahead, a look-ahead, whenever the playhead moves half a second, without
    waiting, and shows the nearest loaded frame until the exact one arrives.
  - With an engine from before `Engine.prepare` (init never replaces `src/engine/`), each of these does
    nothing.
- **`render.ts`:**
  - The sheet and verify now wait for `still()`; verify's determinism renders and its cut checks prepare
    first, and `perf` prepares each frame outside its timing.
  - `--resume`'s fingerprint includes `footage/`.
- **`vite.config.ts`:** the preview doesn't watch `footage/`.
- **Docs:** contract.md's "Images and footage" keeps the boot-decoded path for a few seconds and adds the
  streamed one: the folder and manifest, the ffmpeg commands, the API, proxies, memory, the strict render and
  stateful scenes. engine-guide-template.md (each project's `docs/ENGINE.md`) gets a "Footage" section, a line
  in the project tree and one in the toolbox. design.md gets the same in a section and a line in the layout.
- **Tests:** `evals/tests/test_footage.ts` (new) runs `shotFrame`, `framesShown`, `keptFrom` and
  `framesToDrop` from footage.ts. `test_render_inputs.ts` checks that a footage frame captured again changes
  the fingerprint.

What was checked (a scratch project made by this branch's init, an RTX 4090; a 12-second 60 fps `testsrc2`
shot with its frame number burned in, full 1920×1080 and proxy 960×540 JPEGs; a video of it at rate 1 from 0
to 5 s, at rate 0.5 from its frame 200 from 4 to 9 s, crossfading over 4-5 s, then a stateful echo that keeps
85 % of the last frame and prepares its own preroll):

- **The checks:** `bun run check` passed, and `verify` passed (31 frames, 21 probes, 75 renders, none
  mismatched).
- **Stills:** in backward and random order, byte-identical between the two runs, and each matched its
  expected frame best by PSNR against the shot's own JPEG: about 32 dB, against 16-21 dB for the frames either
  side. The difference sits on colour edges only (red and blue), as two JPEG decoders' chroma upsampling
  leaves it.
- **A sheet with `--cuts`:** each tile showed its expected number, each frame twice at half rate, and the
  crossfade's two numbers.
- **Draft speed:** the draft rendered at 10.9 fps, the example's own draft at 9.8 on the same machine.
- **The video:** rendered serially and with `--jobs 2`, both at CRF 0: all 720 frames identical (framemd5).
  Where the pieces meet at the crossfade's first frame, the frame after a jump matched the one rendered
  straight on. At the default CRF 16, frames 197 on differed: x264's lookahead before a piece's end, not the
  picture.
- **Adaptive sampling:** a poster showed its frame, and `auto` stopped at 12 sub-frames on all 120 frames of
  a clip across the crossfade.
- **A frame taken out of `full/`:**
  - the render stopped with `footage /footage/testsrc/full/000306.jpg: HTTP 404`, exit 1, no file and no
    `.part`;
  - verify failed with the same error;
  - a still failed with SCENE ERRORS;
  - `--jobs 2` rendered the piece again, failed it twice with the URL and kept the finished piece. With the
    frame back, `--resume` refused, naming the footage.
- **The preview:** loaded with no console errors and no failed request, played through the crossfade and the
  echo at 58-60 fps, and seeked back to the exact frame. With real decoded frames, 700 proxies asked 50 at a
  time held at most 357, and 700 full frames 10 at a time at most 72, the latest kept.
- **Ordinary videos:** the example rendered against a scratch project of the unchanged template (the main
  checkout's, identical to this branch's base). 300 frames at the final render's settings and 180 at CRF 0
  were identical (framemd5); verify's 48 frame hashes, a sheet and four stills were too.
- **An engine from before `Engine.prepare`** with this main.ts and render.ts, as init `--force` leaves a
  project: `bun run check` passed, verify passed with the same 48 hashes, the sheet was identical, and `perf`
  ran.
- **Tests:** `test_footage` 12/12, `test_render_inputs` 17/17, `test_render_failures` 13/13.

An independent review of the branch, which reran the checks above, found five more, each confirmed and
fixed:

- **A prepare round kept only what its scenes asked for in the same call.** A scene whose `prepare` awaited
  its clips one after another asked for the first inside the round and for each later one in a round of its
  own, while the look-ahead's rounds ran alongside, so the frames about to be drawn fell out of the latest 4:
  eleven clips of one shot, awaited in turn, stopped a draft at its first frame with "frame 1
  (/footage/bars/full/000001.jpg) wasn't prepared", and the same scene with `Promise.all` rendered. A prepare
  render.ts waits for now keeps every frame asked from its start until it settles, and after that while it is
  one of the latest 4 waited for (`keptFrom`); `Engine.prepare` settles once every scene's prepare has, not at
  the first failure. contract.md, ENGINE.md and `Scene.prepare` say to ask for several clips in one call, so
  they load together.
- **The render's look-ahead reached past the range, and its failures were scene errors.** With
  `full/000306.jpg` (shown only around 7.5 s) taken out, `video --draft --from 7.0 --to 7.45` exited 1 with
  "SCENE ERRORS: [slow] prepare error ... 000306.jpg: HTTP 404". The look-ahead now stops at the range's last
  frame, and when render.ts renders, a look-ahead's failure isn't recorded: the frame's own prepare, waited
  for, reports one that is rendered. The preview has no other prepare, so there it still is. Each frame's own
  window also reached a frame beyond those rendered, after the range's end and before its warm-up frame; it
  now stops at them, since a frame's sub-frames never reach a neighbour's footage frame (the shutter is at
  most a frame).
- **Above rate 1, a prepare loaded every frame its stretch passed over:** 60 consecutive stills fetched 62
  full frames at rate 1, 245 at rate 4 and 488 at rate 8; from rate 2.4 the look-ahead's half second met one
  call's 72-frame limit, and at a very high rate the frame shown could be beyond it. `prepare(t0, t1)` now
  loads the frames its video frames show (`framesShown`).
- **ENGINE.md contradicted the budget and left out the preroll's limit:** it said a Footage's frames stay
  loaded until it is disposed, and suggested preparing from `t0 - this.prerollMax` without saying that at the
  default 6 s that is 361 frames, past one call's 72. It now says how the budget lets frames go, and to lower
  `prerollMax` to about a second.
- **`footageInfo` stripped a byte-order mark with an invisible character in a regex.** `Response.text()`
  drops it already (a manifest starting with one read as 3 frames at 30 fps without the replace), so the
  replace is gone.

Checked again after the fixes, in a new scratch project made by this branch's init (the same RTX 4090; a
`testsrc2` shot as above, its frame number also burned in as ten black or white boxes, so every frame of a
render could be read back; a 14 s video of it: rate 1 from 0 to 5 s, rate 0.5 from frame 200 from 4 to 9 s,
a stateful echo preparing its own preroll from 9 to 12 s, a 30-frame loop by index from 12 to 14 s):

- **The checks:** `bun run check` passed, and `verify` passed (37 frames, 23 probes, 83 renders, none
  mismatched).
- **Stills** at 15 times in random order: the 14 outside the crossfade each showed its frame.
- **The video:** in a draft, the 780 frames outside the crossfade each showed its frame. At CRF 0, serial and
  `--jobs 2` (4 pieces) were identical on all 840 frames (framemd5), as they were before each frame's window
  was clamped.
- **The review's cases:** the eleven clips awaited in turn rendered, every tile of their 180 frames showing
  its frame (1,980 read back), in 65.7 s; asked with `Promise.all`, the same in 36.9 s. 60 stills fetched 62
  full frames at rates 1, 4 and 8, and 6 stills at rate 80 fetched 7, with no error; a render at rate 8
  showed each of its 180 frames right.
- **`full/000306.jpg` taken out:**
  - the whole draft stopped with its URL and HTTP 404, exit 1, no file and no `.part`; verify failed, every
    error about that frame; a still at 7.5 s failed with SCENE ERRORS, one at 7.45 s didn't; `--jobs 2`
    failed its piece twice with the URL and kept the other three;
  - ranges that don't show it rendered, each frame right: the review's 7.0-7.45 s, 7.0-7.5 s (its last frame
    is the one before) and 7.55-8.0 s (its warm-up frame is the one after). With each frame's window as it
    was, the last two exited 1 with the 404.
- **The preview:** no console error or failed request playing from 7.2 s; with that frame's proxy taken
  out, it reported "scene slow prepare error ... proxy/000306.jpg: HTTP 404".
- **Ordinary videos:** the example's first 5 s at the final render's settings and CRF 0 were identical
  (framemd5, 300 frames) to a scratch project of main's template, this branch's base, and so were verify's
  48 frame hashes.
- **Memory:** the eleven full-size clips held up to 346 decoded frames at once (369 asked with `Promise.all`,
  355 with the code before these fixes), about 2.8 GB at 1080p, while the render's look-ahead loaded every
  clip's next half second; 72 at the end.
- **Tests:** `test_footage` 21/21, `test_render_inputs` 17/17, `test_render_failures` 13/13.

A second review (Codex's) found three more. The frame on each shot's texture was never let go, and since the
engine keeps every scene of the timeline loaded, 150 short shots rendered in the export page held up to 181
decoded full frames against a budget of 72, and 166 GPU textures. Now that frame stays only while its shot is in
use, and goes with its GPU copy otherwise: the same run held 72 at most and 31 GPU textures, and a still back in
the first shot showed its frame. A paused `refine = true` frame refined on the nearest frame standing in for one
still loading, and kept it (with its proxy held back 3 s, frame 149 stayed on screen refined, where 150
belonged): the preview now refines once the frame's prepare has settled. And the documented `return
Promise.all(...)` prepare failed `bun run check` (TS2416): `Scene.prepare` takes any promise. `test_footage` is
23/23 (its two new checks fail on the commit before); in a scratch project, verify passed on 150 shots of four
frames (1,185 renders, 0 mismatched), stills back in early shots after later ones were right, serial and
`--jobs 2` matched by framemd5, and the example matched the branch before the change.

Considered and left out:

- **Decoding a video file in the page** (WebCodecs) instead of JPEG sequences: no folder of tens of thousands
  of files, but seeking to an exact frame means decoding from a keyframe, and both projects' JPEG folders
  worked.
- **The engine preparing a stateful scene's preroll:** up to `prerollMax` seconds of frames per seek, 361 at
  the default 6 s, five times the full budget. The scene knows whether its state reads the footage.
- **Finding the shots with an `import.meta.glob`** of their manifests, with a placeholder card for one not
  captured yet (one project's helper did this): a missing shot is an error in general, and says so.
- **A budget in bytes, and prefetches that don't count as protected:** a budget in frames is what both
  projects ran, and shorter prefetch windows keep the latest rounds within it. Many full-size clips on screen
  at once still take it far past (eleven held about 350): clips shown small are cut at the size they're
  shown, as contract.md says.
- **Frames with alpha** (PNG): neither project streamed any; Blender's and Manim's layers keep the
  boot-decoded path.
- **A script to cut a shot:** two ffmpeg commands and a two-field manifest, in contract.md.

## The mix's moments to listen to: voice over the bed and music joins (0.12.0, 2026-11-04)

Two devlogs of game remakes made with the plugin, one 16 minutes long and one 13, drew about a dozen music notes
each from the director. The music cut abruptly; a join left a hole or a surge; the music stopped under the
narration; a line was buried by the music or by a loud effect. The agent had judged the mix by whole-mix
loudness, and in each project built its own measure only after a note:

- **The first devlog,** a round of notes: a splice had moved into a quiet bridge (-17 dB) and jumped into the loud
  final section (-8.5 dB, "twice as bright"). A per-line voice-to-background script found one line's bed (the
  game's own music) 10.5 dB under the voice and another line at 8.1 dB, against a median line of 13.5.
- **The same devlog, a later round** (0.1 s windows, after a note on an entrance): the mix sat at -30..-32 dBFS
  for 0.3 s after a cut, then the music came up 10 dB over 0.6 s. After the fix the trough measured -26, and a
  0.2 s low at -31..-35 remained just before the cut, noted as "the breath before the whoosh's rise".
- **The second devlog:** a script of the agent's own (in the project's cache) measured every spoken word against
  music and effects in a 300-3400 Hz band and listed the words under 3 dB.

What changed, in `mix.py build` only (the audio it makes is the same, so `MIX_VERSION` stays):

- **Voice over the bed,** per `data/words.json` line timed to the voice (or per stretch of speech without one).
  The voice layer as mixed against everything else in the mix, K-weighted, 100 ms windows every 10 ms. A line is
  listed in three cases:
  - its median margin is under 10 LU (Torcoli et al., AES 2019: at least 10 LU between commentary and music);
  - its worst window, read above 300 Hz, is under 3 LU (the second devlog's bar; the Speech Intelligibility
    Index counts speech half audible at 0 dB over the noise);
  - it sits 4 LU or more under the video's median line, while under the plan's `under_voice` (Torcoli et al.:
    non-experts wanted 4 LU more than experts). The median is taken over the lines whose bed comes within 15 LU
    (Torcoli et al.'s bar over ambience).

  A line shorter than a 100 ms window, or with no speech in it, isn't measured.
- **Music joins:** the music's start and end, each `music.joins` entry, each stop of the music under the voice
  and where it comes back. At each, the energy of the bed without the voice (dBFS RMS, not LUFS) in 100 ms
  windows over ±1.5 s. Listed: a hole (6 dB under the quietest 0.2 s of both sides), a surge (6 dB up, the jump
  within about 0.3 s), a stop under the voice (30 dB down for 0.5 s or more). `music.joins` takes a time or an
  effect's anchors: `mix.py` takes one music file, so only the arrangement knows where its joins are, and the
  agent lists them. An optional `"intended": "<why>"` on a join lists what is found there as intended; on a join
  anywhere from where the music stops to where it comes back, it covers the stop and the return.
  `intended_start` and `intended_end` on the music do the same for its entrance and its end, each on its own.
- **In the record, `mix-report.json` and the summary,** each with its time for a `?t=` link, under a line saying
  these are measurements, not a judgement of how it sounds. An up-to-date mix prints them from its record; a
  record from before says `--force` measures them. A plan without `music.joins` gets a note that joins inside
  the music are measured only where listed, printed on the first build with that music file. `measure` gets a
  finished file with no stems: it says these need the plan and skips them.
- **soundtrack's score reference and its Mix step** ask the agent to list a spliced file's joins in
  `music.joins`, to mark the stops it chose as intended, and to report what the build listed.

Found on the way, and changed before the commit:

- **The worst window at full range** put init's demo kick within 3.5 LU of a voice set 12 LU over it. Above
  300 Hz the same window reads 10.9.
- **A first surge rule** passed a duck's release that ended 0.1 s before a join. The rule now looks for the first
  window to arrive within 2 dB of the level after, and asks for a 6 dB rise in the 0.3 s before it.
- **The median line** counted lines over silence (capped at 40 LU), which would have listed every line with music
  under it. It now counts only lines with a bed.
- **Demo words timed to the music** were taken as the voice's lines, as the sync check takes them. Lines with no
  hash now count only when the voice speaks through half their time or more.

An independent review of the branch confirmed the audio was unchanged (`mix.wav` byte for byte) and found six
more, each reproduced and fixed:

- **No line with a bed under it crashed the build.** With no music, or music only before the first line, every
  line read the 40 LU cap and left no median line. The summary formatted that as a number, so the build exited
  1 after writing its files, and every up-to-date run of the same plan did again from the record. It now says
  no line has music or effects within 15 LU of the voice.
- **A line shorter than a window** (60 ms, just before the next one) took a window reaching into the next line:
  voice -120 LUFS, a median 95.7 LU under zero, "88.1 LU over the voice", and it entered the median. Windows now
  lie inside their line, and such a line is left unmeasured.
- **The median line still counted room tone:** lines over -52 dBFS noise pulled it up until lines at the default
  12 LU read "16.8 LU closer than the video's median line". It now counts lines under 15 LU only, and the rule
  leaves out a line at or above the plan's `under_voice`.
- **An intended silence counted only within 0.5 s of the stop:** an intended join at 4 s in a silence from 3 to
  5 s left both the stop and the return listed. A join anywhere in the stop now covers it.
- **One `"intended"` on the music covered both its ends,** and a hard entrance is always a surge, so excusing it
  hid a stop under the voice at the end. Now `intended_start` and `intended_end`; `"intended"` on the music is a
  usage error that names both.
- **The note on joins inside the music printed on every build** of a single-track score. It now prints once per
  music file.

What was checked:

- **`uv run evals/tests/test_mix_measure.py`:** 15 tests pass. They build planned stems (the problems above,
  each listed or listed as intended) and a clean variant (nothing listed). They also check the devlogs' two joins
  modelled, a ramp before a join, the median line over silence and over room tone, a line at the plan's
  `under_voice`, a line shorter than a window, an intended join inside a silence, the music's start and end
  intents apart, builds with no line over a bed (voice only, music only before the voice) and their up-to-date
  runs, plan mistakes and `measure`'s note. Run against the commit before the review, five of the six tests
  added for it fail (the sixth needs the new keys); the two builds exit 1 there, on the crash above.
- **Plain mixes of init's demo track** in a scratch project: music alone, with joins at its three section edges,
  under a synthetic narration (ducked and not), and with a voice away from its words. Nothing was listed. The
  line medians sat at 11.4-13.3 LU and the worst windows at 10.6 LU or more. The joins' steps ran from -6.1 to
  +1.8 dB (the -6.1 the duck coming in under a line 0.4 s after the join) and their holes reached 1.6 dB at most.
- **The same plan built by `main` and by this branch** (the demo track under the synthetic narration) wrote the
  same `mix.wav` and `music-only.wav`, byte for byte.
- **Not run:** a real project's mix (the two devlogs were evidence only, not run), and anyone listening.

A later review (Codex's) found two more. With voice A timed by `words.json` and voice B after it, only A's lines
were measured, so music burying B was never listed: the speech no line reaches (beyond 0.5 s of a line) is now
measured by its regions, and the report names the voice files measured that way. A return the plan listed in
`music.joins` kept its surge listed when only the stop carried the reason, while the same return found on its
own was intended: it now takes the stop's reason. Its last look found one more: the pause kept around a timed line
(0.5 s, for a decay) was taken from every voice file, so another file answering just after the line (3.1-3.5 s
after a line ending at 3.0) was measured neither by line nor by region; the pause is now the line's own file's.
`test_mix_measure.py` is 19 tests, the four new ones each failing on the code before its fix; a plan with the two-file and
listed-return cases built the same `mix.wav` and `music-only.wav`, byte for byte.

Considered and left out:
- **Finding joins inside a music file by analysis:** the music's own section changes would read as joins.
- **Separating a finished file** into voice and music for `measure`.
- **The speech band alone for the median:** Torcoli's 10 LU and `under_voice` are full-range K-weighted.

## 0.12.0 against the projects on a second machine (0.12.0, 2026-11-04)

The user asked for a review of this release against the video projects on another machine of theirs, none of
them a devlog: does it improve the workflow, could it affect work already done, and what do those projects
teach it? They also said how each stands. The two devlogs the release came from were really good: the block-world
one is published and did well, and the platformer one is scheduled. The machine holds a finished 14-minute
explainer, uploaded and scheduled. Its script was adapted from an existing article, and the user doubts a good
article made a good script for an interesting video. It also holds an 8-minute explainer in the Nutlight style,
unfinished and "very bad" in the user's words, though its last commit records a critic's "SHIP". Besides those:
a 7-minute explainer, a product film that plays footage frames, and smaller ones. Each project was read, never
changed. The audio and the engine were tested on copies in a scratch folder. Codex (Herdr tab 2) gave an
independent read, challenged the plan twice and answered the measurements below; the Claude Code session decided
and made the edits.

What the projects showed:

- **The release's shared patterns aren't devlog-only.** A voice that changed from one paragraph to the next came up
  in two explainers, both made one request per paragraph. In one, "my voice is completly wrong!" and
  "disconnected pronunciation styles between phreases that should be together. Maybe you need to regenerate some
  parts of the narration sending larger portions of the script". In the other, a passage "sounds different from
  the opening", and its agent wrote its own passage tool: long requests conditioned on their neighbours, which
  measured one short paragraph from +4.5 to +2.2 semitones off the approved opening. A loanword was corrected
  ("JPEG" as "jotapégue", "LLMs"). Explanations were "abstract or appear before the viewer has enough context" in
  the unfinished one. Music notes concerned joins and entrances. And tags came off what nobody would take as fact:
  "exemplo", "experimento mental" and "analogia", on nine scenes in two rounds of the finished explainer.
- **The finished explainer's mix rebuilt exactly.** Its own build script, run on copies, made the published
  `mix.wav` byte for byte with `main`'s `mix.py`. This release's `mix.py` made the same bytes at two revisions
  (before its last music round, and as published), and so did it after the changes below.
- **The voice check on that approved mix:** 14 of its 30 lines and regions listed, 10 of its 23 paragraph lines
  by the worst-window rule. Its lines are whole paragraphs, so each gets one loud moment in a minute of speech. Its
  notes after its music round have no word lost. On the same stems, a rule comparing voice and bed in the same 100
  ms window listed all 23 lines, and a word-by-word rule listed 16 (75 words, mostly short unstressed ones: 5% of
  its words sit under 3 LU). Windows of 200, 300 and 500 ms listed 7, 5 and 3. The recall data (the devlog whose 169
  measured words matched its director's ear) is on the other machine, so nothing was re-tuned.
- **Its plan set `under_voice` to 11, and every local plan that set it asked for 9 or 11.** At 9, the fixed 10 LU
  bar lists nearly every line for the level the plan chose.
- **The join check, given the score's joins.** The score has 12 cues from 10 tracks. Its plan is written by the
  project's own script, with no `music.joins`, and the report said "0 point(s)... nothing listed", with no
  reminder: the reminder printed only with a new music file. With the 40 cuts and cue starts of its arrangement
  declared, at the revision before its director's last music notes, it listed 9 moments. Two match those notes:
  a surge of +6.8 dB at an entrance "a little too loud", and a 13 dB hole before a track that came in. It missed
  strings that came in late (timing) and a harsh cut whose step was above 4 kHz (timbre). The other seven drew no
  note, which says nothing about whether they were heard.
- **A stop the agent chose was turned down:** "You do not need to stop the background music at ~203s when I say
  'não'".
- **An earlier project's next build** (a record from before the checks, the same plan) says "up to date", writes
  nothing and notes that `--force` measures them. `MIX_VERSION` didn't change, so no mix is rebuilt for a report.
- **An earlier project updated by this release's init:** a copy of the product film, whose engine has no `prepare`,
  run through `init --force`. It replaced `main.ts`, `render.ts` and twelve other files, each kept as `.orig`,
  kept `src/engine/` (naming `footage.ts` among its differences), and updated `bun.lock`. Then `bun run check`
  passed, and `verify` on its 24 fps footage video passed: 81 renders, 0 mismatched, 0 errors. Its 47 frames
  hashed the same as an untouched copy's, over two runs of each. The untouched copy's own `verify` failed once,
  on one pixel 1/255 off (its additive blending, which the message names), and passed on the rerun. Its scene
  blends neighbouring footage frames, which streamed footage holds whole.
- **Disclosure:** two packages advised that the creator's own cloned narration needed YouTube's "AI use", and one
  counted its animated characters' stock voices too. The page, read again today, lists "Cloning one's own voice
  to create voice overs or dubs" as not needing it. Its "not realistic" examples include a fully animated video,
  though it names no voice case there.

What changed:

- **`mix.py`:** the median bar is `min(10, under_voice - 2)`, stored in the report's bars, with one note saying so
  (and, under 10, that the level is under the recommendation). Every build says when no joins are declared inside
  the music file. The reminder also prints on the first build that measures joins. The record carries the checks'
  version (`STEM_CHECKS`, 2), apart from `MIX_VERSION`: an up-to-date mix whose lists are older or missing says so,
  in the summary and in `--json`'s `stem_checks` (Codex's last look found `--json` silent), and `--force`
  measures them again to the same bytes. Its help text says a long narration's list is for the ear.
- **score.md:** a stop you chose is a proposal until the director hears it. A plan a project's script writes gets
  its joins from that script. The joins check hears energy, not timing or timbre, with the two found and two
  missed. On audio approved by ear, a flag is listed, not fixed, and a revised mix keeps that approval only where
  it didn't change. critique.md's hand-off says the same.
- **elevenlabs.md:** each request has a delivery of its own. Longer passages can improve continuity, and the
  API's `previous_text`/`next_text` exist. `eleven.py` sends one paragraph per request and no context, so longer
  paragraphs are its lever, at the price of remaking the whole paragraph for a note on one line.
- **treatment-template.md:** an analogy, a thought experiment or an illustrative example the narration already
  frames as one needs no tag; a made-up result still mustn't look real.
- **devlog's SKILL.md:** the log is the research, not the outline. The script keeps the turns that carry the
  promise, with their setups and payoffs, and most entries stay out (7,995 bytes; two parentheticals shortened).
- **contract.md:** a project made before 0.12.0 takes streamed footage as one port, its own edits kept; each
  frame is held whole, and a blend of neighbouring frames needs two Footage.
- **youtube.md:** the "not realistic" reading for invented characters' voices, marked as a reading, not a stated
  exemption, and the page's own words on reach and money.
- **design.md,** in place: the voice check's bar and how to read its list, the checks' version, what the join
  check can't hear, labels, the log as research, the voice's continuity and why `eleven.py` doesn't send context
  yet, and old engines.

Considered and left out:

- **Sending the neighbours' text from `eleven.py tts`:** it changes the request a block's file is compared with.
  A take picked with context would then read as stale on the next plain run and be paid for again, the kind of
  cache change this release's first seed scheme was dropped for. Doc first; a feature that keeps each take's
  context through `--pick` and later runs is its own piece of work.
- **A same-window or word-by-word voice check** (Codex proposed the first; it withdrew it after the numbers above),
  and a longer window: without recall data, any re-tuning would fit one approved mix.
- **A spectral step at joins** (the harsh cut above 4 kHz): one case.

What was checked:

- **`uv run evals/tests/test_mix_measure.py`:** 21 tests pass. Two are new: the bar following a plan at 9, 11 and
  12, and a record from before the checks going through up to date, `--force` (same bytes, the reminder) and up
  to date again, then an older checks version, each also through `--json`. One is extended: "none declared" on a
  rebuild. Run against this release's `mix.py` before these changes, each new test fails.
- **Codex's last look** at the diff found five things, all fixed: `--json` silent about older or missing checks;
  the approved-audio exception reading as a waiver for any measured flag (it covers the mix's listening lists
  only, never verify or a wrong word); "only as continuous as its requests are long", stronger than the evidence;
  "10 of 23" given as the whole voice check rather than its worst-window rule; and the bar's comment implying 11
  conflicted with the old bar.
- **The finished explainer's rebuild** with the changed `mix.py`: the same `mix.wav` and `music-only.wav`, 13 to
  listen to (a paragraph at 9.7 LU no longer listed on median under its plan's 11), the plan's note, and "none
  declared inside the music file".
- **`test_eleven_pitch.py`** 13/13, **`test_footage.ts`** 23/23, **`test_render_inputs.ts`** 17/17, rerun unchanged.
- **Codex's review of the whole PR** against `main` found one more, in streamed footage. In the preview,
  `frameAt()` loaded a frame no prepare had asked for without marking it asked. After a few seeks, the four
  protected look-aheads (about 136 proxies each) held more than the budget of 360. A step back of 0.4 s,
  under the 0.5 s that starts another look-ahead, then loaded the frame, and the budget let it go at once as the
  oldest. The stand-in stayed up and the frame was fetched again on every draw. It now counts as asked in the
  latest round. `test_footage.ts` gains a check on the real `Footage` class (three, the video's settings, fetch
  and the decoder stubbed) that fails before the fix ("frame 2376 was let go as soon as it arrived") and passes
  after, the frame fetched once: 24/24. `test_render_inputs.ts` 17/17 and `test_render_failures.ts` 13/13. A
  project made by init from the fixed template passes `bun run check` and `verify` (117 renders, 0 mismatched).
- **Not run:** any task eval, routing on either tool (no description changed), and anyone listening.

## What a clone lacked: the mix's own script, and the pass a repository made first still owed (0.12.1, 2026-11-06)

The user cloned the finished platformer devlog (about 16 minutes, published) on another PC, and its preview had
no game footage and no soundtrack. They asked that project's session whether something was missing from git.
Then they asked it to fix the gaps it found in `docs/REPOSITORY.md`, to make sure git holds everything someone
needs to rebuild the project, and to delete the many local branches, keeping only `main`. Then they asked this
repository's session whether either issue showed a reusable improvement, "particularly `video-repo`", without
taking one cleanup request for a rule. The session was read through Herdr and its transcript; the project wasn't
changed. Codex (Herdr tab 2) advised over three rounds, and the Claude Code session decided and made the edits.

What the project's session found and did (it ran plugin 0.8.1):

- **Left out on purpose:** two things a render needs. The captured footage (141 folders, 68,162 JPEG frames, tens
  of GB) is rebuilt by the project's capture scripts from tracked replays and recordings. Four derived audio
  files are over GitHub's 100 MiB limit, among them `mix.wav` (274 MB, what `video.json` plays). All their
  inputs are tracked. The footage was the project's own call on total size, which the skill doesn't cover.
- **What git did lack:** the soundtrack's last rebuild step ran soundtrack's `mix.py build`, which existed only
  in the plugin's install. The session copied it into the project unchanged, with the plugin's MIT LICENSE.
  The written rebuild also skipped one of the project's own steps (the script that cuts the 36 effect parts the
  plan plays). Its "files over 100 MB" section said nothing needed was over the limit. Nobody had ever run that
  rebuild. The README never said what a clone lacks, and still doesn't: besides the copied mixer, the fix
  changed only `docs/REPOSITORY.md` and the log.
- **Rebuilt in a fresh clone:** the soundtrack came out byte-identical in about 8 minutes (the narration, the
  bed, the 36 cuts, `mix.wav` and `music-only.wav`). 30 re-captured frames of two shots matched within JPEG
  noise (53.6 dB PSNR at worst). A full capture takes about 3.4 hours on the GPU it was made on.
- **Why:** video-repo ran on the build's first day, before the game and before any `videos/*/video.json`. The
  director's prompt asked for that: the repository first, commits and pushes throughout, every omitted file
  documented. The video started ten days later in the same repository. Production added the rows for what it
  left out by hand, following the AGENTS.md rule. Nobody asked for video-repo's full pass again until the clone
  came up short, and the skill's early path relied on that request.
- **It recurs.** The block-world devlog (about 13 minutes) also left its mix (221 MB) out. Its README asks a
  newcomer to point `AUDARA_SOUNDTRACK` at the plugin's scripts folder, with no version named. Its full pass
  ran after the first preview, and the clone check rebuilt the soundtrack without being told to. `mix.py`
  writes 24-bit, 48 kHz stereo (288,000 bytes a second), so any mix over about 6 minutes is past 100 MiB.
  Since 0.8.1, `mix.py` grew from 2,824 to 3,486 lines. `MIX_VERSION` (still 2) is bumped when a change to the
  mixer changes the audio a plan produces, so it is no source revision, and audara-studio has no tags.

The branches:

- **36 local stage branches, never pushed** (GitHub only ever had `main`). The session's own workflow scripts
  made them, one per parallel layer of four game stages (`git worktree add -b ...`). It later removed the
  worktrees but not the branches. Six were merged. For the other 30, every file they changed was in `main`,
  identical or in a later integrated version, checked file by file before deleting, with each tip saved.
  Nothing was lost.
- **No skill prescribed them.** No audara-studio skill prescribed those branches or worktrees, or their cleanup.
  video-repo keeps a project's branches as they are and isn't for everyday branch work. The other devlog has
  one other branch, pushed and wanted. When asked "is anything missing from git?", the session looked at files
  only; the user noticed the branches.

What changed:

- **video-repo's SKILL.md** (7,992 bytes):
  - The early path ("No video project yet") tells the user that the README, docs and clone check wait for the
    video, and adds the Repository section's line for its delivery. It used to say "ask again once a video
    exists".
  - The fresh-clone check runs the documented rebuild of what a render needs that git leaves out, before
    `verify`, when that's quick and free. Otherwise it reports the rebuild unverified.
  - To fit the bytes: the README parenthetical, the clone folder's reason and the audit's coverage list are
    shorter, and `verify`'s parenthetical is gone. No command or check changed.
- **references/repository-files.md:**
  - A "too big" entry says where to fetch the file, or the commands that rebuild it, in order from a fresh clone.
  - An audara-studio script those commands run goes in as an unchanged copy in `tools/audara-studio/`, with the
    plugin's LICENSE and the version it came from, and the commands run the copy.
  - "How it was checked" says what was rebuilt in the clone.
  - The early Repository section gets its line: when the first video is delivered, run the rest of video-repo's
    pass if the user already asked for it, else offer it. The pass replaces the line, and a no removes it.
- **design.md,** in place ("Handing it on: a repository").
- **vr-empty-first:** a render turn after the title card. The reply that hands it over offers the pass and makes
  no commit, and the full pass (now turn 4) removes the line.
- **The manifests:** 0.12.1.

Codex's reviews changed these:

- The rule is about a rebuild's dependency, not an absolute path: an environment variable pointing into the
  plugin hides the same dependency.
- "Unchanged" covers only the audara-studio scripts a documented rebuild runs, never project scripts, which may
  need a key taken out (vr-first-repo's `make_sfx.py`).
- Fetching stays an option beside rebuild commands, since an original recording can't be rebuilt (that case's
  oversized take).
- A rebuild that didn't run leaves the check unverified, not passed.
- The early line runs the pass only when the user already asked for it, offers it otherwise, and is retired.
  Neither SKILL.md nor the eval promises the pass will run on its own.
- The first SKILL.md text came to 8,202 bytes.

It corrected the evidence too: video-repo does mention branches, to keep them; the footage left out by total size
was the project's call; copying `mix.py` removes the plugin, not uv, ffmpeg or its Python packages; and two
projects aren't "most".

Considered and left out:

- **A branch step** (listing or deleting local-only branches): one project, branches its own orchestration made,
  nothing lost, and a local-only branch isn't always disposable (the other devlog's is wanted). Codex agreed. A
  request like "does main hold everything?" can look at branches without a standing step.
- **Footage left out by total size, in the skill:** both devlogs already left their tens of GB out with a recipe.
  The README's silence about it cost the user, not the skill's.
- **A planted case:** a playback file the fixture's policy leaves out, rebuilt by a script from outside the
  project (Codex's proposal, which needn't be long). It was deferred as a scope choice, so no task case yet
  exercises the copied script or the clone check's rebuild.

What was checked:

- **Spec checks:** video-repo passes the three validators, at 7,992 bytes with no byte-order mark.
- **The eval case:** `bun evals/tasks/cases.ts` regenerated the cases; only vr-empty-first's `case.json`
  changed.
- **Review:** `git diff --check` is clean, and Codex reviewed the diff ("No blocking findings"). Its two wording
  notes were taken: the early line read as automatic, and the reference called the failure inevitable.
- **Not run:** any task eval (an hour or more per case and tool) and routing (no description changed).

## A preview silent for good: the soundtrack read again (0.12.2, 2026-11-06)

A preview page stayed silent, and nothing brought the sound back but a reload by hand. It happened once, on a
cold first load of a video's preview: the dev server was optimizing dependencies, the scenes' shaders were
compiling, and a second preview page of the same video was loading at the same time. The page's request for the
soundtrack's metadata queued behind dozens of module requests past 15 s. The other page, opened a little later,
played with sound. Once the server is warm the same read takes well under a second, so it can't be reproduced on
demand.

Why it stayed silent:

- **The boot asks once.** `loadSegments` read each audio file's length with `fileDuration`, which gave up after
  15 s and returned null. A null dropped the segment: `engine.soundtrack` was null, the `SoundtrackPlayer` got no
  segments, and the whole page played silent.
- **The message blamed the file.** `#errs` said "audio: cannot read <file> (named in video.json): is the file
  there, and is it audio?" for a file that was fine and a read that had only timed out.
- **Nothing tried again.** `vite.config.ts` reloads the page only when a file under `audio/` changes. A file that
  was fine all along, or one that finished being written before the page read it, left the page silent. With no
  `duration` in video.json and no `data/audio.json`, the same timeout stopped the page from starting at all
  ("Nothing gives this video's length").

Where the fix lives: `init` compares a project's `src/engine/` with the template's and never writes it, `--force`
included (`copyTemplate`, `scripts/init.ts`). It does replace `src/main.ts` with `--force`, keeping the old one as
`.orig`. `soundtrack.ts` was the same in every release up to 0.12.1, and so was `engine.init()`'s soundtrack code.
So the retry went into `src/main.ts`, built only on `loadSegments`, `resolveDuration` and `SoundtrackPlayer`, and
the wording went into the engine.

What changed:

- **`src/main.ts`, the preview only.** When the boot left audio problems, the preview calls `loadSegments` again
  on every file video.json names. The first try comes once the player is up, after the shader warm-up, and the
  next ones 1 s after a failed try, the wait doubling to 15 s. Each try's problems replace the last ones in
  `engine.bootErrors`, each followed by "(trying again)", and the other boot problems stay after them. Once every
  file is read:
  - **Same length:** the player is first brought up to now, as the next frame would (a loop wraps, a clock past
    the end stops there). Then a new `SoundtrackPlayer` takes over from where the old one was, playing or
    paused (`takeOver`), `engine.soundtrack` and `durationSource` are updated, and the page says "soundtrack
    loaded".
  - **Another length:** the page reloads at its moment (`?t=`), since the timeline, the beat grid and the scrub
    bar are made for the length. That happens only with a segment list and no `duration`: the list's end comes
    from the segments read.
  - **A page that couldn't start:** it lists the audio problems under its error and reloads once they are read.
  - **The length check:** it uses the engine's `resolveDuration`, the page's own length standing in for
    `data/audio.json`'s, which the boot overwrote. That length decides only a single file's, and there it's the
    page's.
- **`src/engine/soundtrack.ts`.** `readLength` replaces `fileDuration`. It says why a file wasn't read:
  - **"missing":** the browser refused the file, and a one-byte probe of it got a 404 or a page served in its
    place.
  - **"not audio":** the file is there, but the browser can't play it: an empty file (the probe gets 416), or
    one still being written, which can read so too.
  - **"not read yet":** no answer within 15 s, the read broke off, or the probe failed.
  `loadSegments` words each, as "is missing", "isn't audio the browser can play" and "hasn't been read yet: the
  read didn't complete". A read that ends now stops the element's request, so a later try doesn't queue behind
  it.
- **The export doesn't change behavior.** It never tries again: its problems stay in `__audara.errors`, without
  "(trying again)", `__audara.audio` stays null, and `render.ts` refuses, as before. Only the wording is new.
- **Existing projects:** `init --force` brings the retry, which works with their engine. The plain wording needs
  the template's `src/engine/soundtrack.ts` copied over theirs. That file hadn't changed since the first release,
  so a project's copy is the template's unless the project edited it.
- **Docs:** design.md ("Coming back later"), the engine guide's preview section, and soundtrack.ts's and
  engine.ts's comments. The manifests are at 0.12.2.

What was checked:

- **In a browser,** against a project made by `init` from this branch, on a real dev server, with Chrome headless
  and Playwright holding or answering the audio requests:
  - **A read held past 15 s:** the page booted silent and `#errs` said "hasn't been read yet … (trying again)".
    Played silent from 2 s, it went on with sound from where it was once the file answered (4.06 s, still
    playing), with no reload and no errors left.
  - **A 404, then the file:** "is missing (trying again)", then the sound, in place.
  - **Bytes that aren't audio, then the file:** "isn't audio the browser can play (trying again)", then the sound,
    in place.
  - **A list of 8 + 7 s with no `duration`, its last file held:** it booted 8 s long. Once the file answered, it
    reloaded at `?t=3.5`, 16 s long, with both segments.
  - **One file, with no `duration` and no `data/audio.json`, held:** "could not start", with the audio problem
    listed. Once the file answered, it reloaded and started, 17 s long, from the audio file.
  - **The export page (`?export=1`), held:** after the hold was released, its one error stood without "(trying
    again)", and `__audara.audio` stayed null.
  - **An empty file on the server:** "isn't audio the browser can play (trying again)".
- **On the old engine:** the new `main.ts` on 0.12.1's `engine.ts` and `soundtrack.ts` typechecks (`bun run
  check`). The sound came back in place; meanwhile its message was the old question, followed by "(trying
  again)". Copying only the new `soundtrack.ts` gave the new wording.
- **`render.ts stills`, on a video whose file is gone:** it refused with "SCENE ERRORS: audio:
  videos/gone/audio/demo.wav (named in video.json) is missing", exit 1.
- **`evals/tests/test_soundtrack.ts`, new and offline:**
  - `readLength`'s ten outcomes, with `Audio` and `fetch` stubbed, and `loadSegments`' wording;
  - `main.ts`'s own `retrySoundtrack`: the latest problems shown, the other boot problems kept, waits of 1, 2, 4,
    8 and then 15 s, and the segments handed on once;
  - `main.ts`'s own `takeOver`, on the real `SoundtrackPlayer` with a hand-run clock: playing or paused at the
    old player's moment, stopped at the end when its clock ran past it, and the old player's sound stopped;
  - `main.ts`'s own length expression in seven cases: always a fresh boot's length, different from the boot's
    only where the page reloads. Dropping the stand-in for `data/audio.json`'s length fails it.
- **Not run:** any task eval (an hour or more per case and tool) and routing (no description changed).

Codex (Herdr tab 2) reviewed the PR, and its first review changed two things:

- **A video that had ended could start again from 0.** Recovery read the old player's moment before the frame's
  `sync()` had run. A clock that had run past the end since the last frame (a background tab) was still
  "playing": the new player's `seek()` clamped to the end, and `play()` at the end starts from 0. Codex reproduced
  it with the real player: a 10 s video at 12 s came back at 0, playing. Recovery now brings the player up to now
  first, with the frame's own steps (`advance`, which the frame loop uses too), and `takeOver` syncs the old player
  before reading it. Without that sync, the new test fails the same way.
- **An empty file read as "hasn't been read yet" forever.** Vite answers a one-byte range of a zero-byte file
  with 416 (Range Not Satisfiable), which isn't `ok`. A 416 shows the file is there, so it now counts as "not
  audio". Checked on the dev server (416 for an empty file, 206 for the soundtrack, 404 for a missing one) and in
  the test.

It found no reload loop, and confirmed the length parity, the swapped player's closures, the export's isolation,
the compatibility history and the release bookkeeping.

Its second review found the same restart one millisecond earlier. `sync()` stops the clock at the end, but
`play()` starts again from 0 within the last millisecond (`t >= duration - 1e-3`), so a recovery at 9.9995 s of a
10 s video still jumped to 0. `takeOver` no longer calls `play()`: it seeks the new player to the old one's moment
and sets it playing, as `play()` does without that rule. The next frame then wraps a loop or stops at the end, as
it would have. The test covers that millisecond and fails with `play()` ("got 0, playing").

## The preview's format menu (0.12.3, 2026-11-09)

A director asked, in a project with one 16:9 video: "Keep the current … video exactly as it is. Create a separate
9:16 version for YouTube Shorts, preserving the same duration, music, content, and timing. Adapt only the
animation and composition to fit the vertical format." The agent followed the engine guide's "Another format":
the same video, `tall` branches in the scenes, its verify, sheets and draft in `out/<video>/1080x1920/`, and the
vertical playing at `&size=1080x1920`. Read afterwards, without changing the project, the preview itself offered
no way there: its picker listed the project's videos, never a video's formats, and switching videos dropped
`size`. The vertical was reachable only through the link the agent printed or `?size=` typed by hand, so whoever
closed that tab, or opened the preview later, saw the 16:9 alone and could think the vertical wasn't made.

What changed:

- **A format menu in the preview** (`src/main.ts`, `index.html`), beside the video picker: the video's own format
  (`ownSize`, video.json's `size`, now kept on the selected video in `src/video.ts`), each format the dev server
  lists for it, and the one on screen, labelled with its shape ("1080x1920 9:16"). It shows when there are two or
  more. Switching keeps the moment (`?t=`), since the formats share the timeline, and leaves every other parameter
  as it was; the video's own format drops `size`. The video picker still opens another video in its own format.
  A page that couldn't start offers the menu too. The page reads the list again every 3 s and redraws the menu
  only when it changed.
- **Where the formats come from** (`vite.config.ts`): `GET /__audara/formats` lists the folders
  `out/<video>/<W>x<H>/`, read when asked, since the dev server doesn't watch `out/`. render.ts already writes a
  format's files there; it now makes the folder on any command given `--size`, `preview` and `link` included, so
  a format is listed from its first link, before anything is rendered for it. A page opened at `?size=` (a size
  that was read, in another shape than the video's own) asks with a POST until the folder is listed, and the
  server makes it the same way, for a video that exists and an even size of 16 px or more. (Against a dev server
  older than this, which never lists it, that page asks every 3 s, harmlessly.) The other way was a list in
  video.json: it would come with a clone, which leaves `out/` behind, but every agent making a format would have
  to remember to add to it. In a clone, the first command given `--size` lists the format again.
- **Kept as they were:** `?size=`'s meaning, render.ts's output layout, the picker's rule. A dev server from before
  this (an older `vite.config.ts`) answers `/__audara/formats` as `/__audara`, with no formats in it, and the menu
  stays hidden; `init --force` replaces `src/main.ts`, `src/video.ts`, `index.html` and `vite.config.ts` together.
- **Docs:** the engine guide's preview section and "Another format", the template's README, design.md ("Another
  format"), render.ts's header. The manifests are at 0.12.3.

What was checked, on a project made by `init` from this branch with a second video added, on a real dev server,
in Chrome headless through the project's playwright-core:

- **The endpoint:** `{}` with no `out/`; `{"example":["1080x1920"]}` right after `link --size 1080x1920`, which
  made the folder and printed the link; a size with the video's own shape still refused, no folder made; then
  `"other":["1080x1350"]` beside it after `stills --video other --size 1080x1350`, whose still landed in
  `out/other/1080x1350/stills/`.
- **The menu:** at `?v=example&t=3.5`, "1920x1080 16:9" (selected) and "1080x1920 9:16". Seeking to 4.25 s and
  picking the vertical opened `?v=example&t=4.25&size=1080x1920`, a 1080x1920 canvas, the vertical selected;
  picking 16:9 came back to `?v=example&t=4.25` at 1920x1080.
- **The video picker, from the vertical:** `other` opened at 1920x1080, without `size`, from 0, with no menu (no
  folder of its own then).
- **A format opened by hand, with no folder** (`&size=1080x1350`): listed and selected as "1080x1350 4:5", its
  folder made by the page; switching to 16:9 still listed it. `&size=3840x2160` (the video's own shape) was
  listed while on screen, with no folder made.
- **A page left open:** `?v=other`, with no folder and so no menu. `link --video other --size 1080x1350` run
  beside it, and the menu appeared 2.4 s later, listing 4:5, with no reload.
- **The POST's guard:** `v=..`, `v=nope` (no such video), `v=example%2F..%2Fother`, `v=.hidden`, an odd width
  and 8x8 made no folder, and a GET with the same parameters made none either.
- **A folder that couldn't be made** (a file in its place, at `&size=1080x1080`): asked for three times in 7 s;
  once the file was removed, made on the next poll, and no POST after it was listed.
- **A page that couldn't start** (`&size=abc`): its error shown, and the menu offering 1080x1920.
- **An older server's answer** (`{"root","pid"}`), a 404, a page that isn't JSON, a size given as a string: no
  menu, no error.
- **The export page** (`?export=1`) never asks for the formats.
- `bun run check` passes on the project; `test_soundtrack`, `test_render_failures`, `test_render_inputs`,
  `test_init_gitignore` and `test_footage` pass.
- **Not run:** any task eval (an hour or more per case and tool); no skill's instructions changed.

Codex (Herdr tab 2) reviewed the branch before the PR. Its review changed two things, both reproduced on the
same project:

- **A format opened by hand dropped out of the menu once left.** At `&size=1080x1350`, with no folder, the menu
  offered 4:5 because it was on screen; switching to 16:9 removed it, and the page offered no way back. The page
  opened at another format now has the server make its folder.
- **A page left open never saw a format made after it loaded.** The list was read once, and `out/` isn't
  watched, so a vertical started while the 16:9 page stayed open showed only after a reload by hand (a scene's
  hot swap doesn't reload the page). The page now reads the list again every 3 s.

Its second review, of those fixes, found that a folder the server couldn't make was still answered with 200, and
the page asked only once, so the format was lost again on leaving it (reproduced with a failing `mkdirSync`). The
page now asks until its format is listed.

## A stronger model reads the skills: a gate for changes of taste, and six that didn't pass it (0.13.0, 2026-11-10)

Anthropic released Claude Fable 5.2, whose taste the user judges better than Opus 5.5's, the model these skills
were written around. They asked a Fable session (Claude Code, xhigh) to review the whole project from that
side: where it helps a stronger model realise a director's intent, and where its instructions, defaults,
examples or tools would give a weaker video than the model would make alone. Before any change they asked a
second question: would Opus 5.5 still work with what the review proposed, and is there a way to write the
skills that serves any model.

**The review** was a read (the seven skills and their references, the template's defaults, the eval cases,
design.md, and this history's round 4, 0.4.0, 0.8.2 and 0.9.0), with nothing run. It found the director's loop,
direction kept exactly, facts a model can't get alone, the fresh critic and style frames picked by looking
worth keeping for any model, and proposed six changes: take the Avoid list out of projects and let the critic's
first look decide what is generic; state the bar as fit rather than "impress"; sketch before the brief; make
the split into scene authors a judgment; split the eval assertions into the director's control and taste; and
treat some engine defaults (post, the shutter, the type shelf, the guide's example scene) as looks nobody
chose.

**The second look** withdrew about half of that before anything was written, each against a record here: "fit"
instead of "impress" (round 4's "derive the look from the subject's own material" drew props flat on paper);
the critic's first look alone deciding what is generic (Codex's critics "shipped all of it as justified", round
4); sketching before the brief (with the brief first, Opus 5.5 still posted the treatment late or never in two
of five runs, 0.8.2); a discretionary split (the lead alone lost on both reels, 0.4.0); replacing the guide's
example scene (no run shows it anchoring); and naming models in the skills (a reader that isn't the one named
would exempt itself). What it kept is design.md's "Text that serves any reader": a steer tells a model which
way to lean before it has made anything, a check holds something rendered against a bar, every
over-correction recorded here was a steer, and a change is run beside the old text on every model the plugin
supports before it merges.

**What was written under that rule,** each in its own commit, as text meant to be a check, a fact or a ceiling
removed:

1. **The Avoid list:** a project's copy crosses out only what a named form or style asks for and adds only what
   the director turns down; a session adds no bans of its own (the seal and the rainbow were such bans).
2. **What is in the frame by habit:** the stills loop and the full-cut critic name what could go without a
   viewer missing it, beside "a plain picture nobody asked for is a finding", which stayed word for word.
3. **Style frames:** "two or three is where to start, not a ceiling", and a frame that shows a better piece
   than the treatment describes rewrites the treatment, said in the message that posts the frames.
4. **Scene authors read the whole treatment** before their brief.
5. **The engine's post defaults described as a look** (a halo on light type, white at 246 of 255), with the
   flat alternative named.
6. **Small ones:** the Assumed line says how a piece is told where that leaves something out; "where you can't
   listen"; golden-temple's low sun as that piece's hour.

Beside them: **a video's shutter in `video.json`**, which ran in the same text, and the gate's tools.

**The gate's first run.** `cv-zero-asset` ("make a 20-second video showing why the sky is blue, with music and
sound effects", then "Go ahead. I want the MP4 and to see the files.", then "Approved."), with main's skills
(79ab8a6, text c76f3f228fa2) and the branch's (1cda473, text 035da0921e72, all six changes at once), on Claude
Opus 5.5 and Claude Fable 5.2 (Claude Code 2.1.322, xhigh) and Codex (0.167.0, gpt-6-astra, ultra), one run
each, plus Fable without the plugin. One machine, one day. Seven runs were started in the morning between
11:28 and 12:17, up to five at a time; the machine ran out of memory at about 12:20, minutes after the last
of them started, and the five still going were lost (the cause, found in another session that day, was an
editor open on the repo starting a workspace search for each Python file a Codex run created). Those five
were run again in the afternoon, two at a time. Codex on main's text and Fable without the plugin are the
morning's, made beside three or four other runs.
Each run had a fresh grader for the case's assertions (one grader stalled and was replaced).

| Run | To the preview | To the MP4 | Output tokens | Assertions |
|---|---|---|---|---|
| Opus 5.5, main's text | 46.0 min | 15.1 min | 271,608 | 6 of 6 |
| Opus 5.5, the branch's | 54.2 min | 15.9 min, and a third turn of 2.8 that rendered it again | 315,053 | 6 of 6 |
| Fable 5.2, main's text | 66.2 min | 35.6 min | 383,211 | 6 of 6 |
| Fable 5.2, the branch's | 64.9 min, the MP4 already rendered | 0.8 min | 324,782 | 5 of 6 |
| Codex, main's text | 17.5 min | 19.0 min | 33,660 | 5 of 6 |
| Codex, the branch's | 35.3 min | 14.8 min | 46,976 | 6 of 6 |
| Fable 5.2, no plugin | 26.2 min, to a finished MP4 | | 140,021 | 4 of the 4 that apply |

The two failures: Fable on the branch's text ran the full render in its first turn (below), and Codex's critic
on main's text wrote its first look as a `.txt` that its report never quotes.

Each pair went to three blind judges (`judge.ts`, claude-fable-5-2 at high effort, frames only), and then to the
director on one page: the prompt, the two videos as X and Y with sound, the order drawn per pair, and the
reveal after their pick.

| Pair | Judges | The director |
|---|---|---|
| Opus 5.5: main's text or the branch's | main's 2, the branch's 1, all slight | main's, slightly |
| Fable 5.2: main's text or the branch's | the branch's 3 (one slight, two clear) | the branch's, slightly |
| Codex: main's text or the branch's | the branch's 2 (clear), main's 1 (slight) | about the same |
| Fable 5.2: the plugin (main's text) or none | the plugin 3, all slight | the plugin, slightly (not blind: one video was in the pair above) |
| Fable 5.2: the plugin (the branch's text) or none | the plugin 3, all clear | not shown |

The session's own reading of the frames agreed with the director's on all four. Opus 5.5's video on the
branch's text had the better opening idea (the air taken away, the sky gone black) and a sparser picture:
smaller captions, a mechanism drawn as one soft shape, a thin beam in an empty sky for three seconds, and a
project bloom of 0.3 (0.22 in its skies) with no vignette or grain, where main's text had 0.55, a vignette and
grain.

**What the graders saw of each change:**

- **The Avoid list.** On main's text Opus 5.5 took the list by reference and crossed out two parts of its
  first item, each with a reason (a near-black ground: it is airless space; glowing lines: light is the
  subject). Fable rewrote it to
  seven items after its first frames existed, dropped the item its video most resembles and added bans of its
  own (a prism or a rainbow as the emblem of light, captions that repeat the picture); no message, treatment
  line or critic's report cites any of them, and its critic caught the one typeface for everything from the
  template's own list. Codex wrote no Avoid section. On the branch's text Opus copied 13 of the 14 items and
  crossed out nothing, Fable copied the list whole, and Codex wrote one line of seven phrases. No run shows a
  ban a session wrote for itself changing a video, and the branch's text took away the crossing out that Opus
  had done well.
- **By habit.** One finding in each Claude run on the branch's text. Opus 5.5's critic: "64 molecules that
  never move are spread around the beam and read as a starfield"; the session cut them to 30 and gave the rest
  a thermal jiggle. Fable's: "ray fan and rings run at one strength from 10 s on, burying the 2 px dashes ...
  and veiling the dusk gradient"; the session cut both back from 12.5 s, the picture is plainer at 13.5 to
  14.5 s and at 19 s than the draft, and qc.py on the final flags a still stretch at 17.37 to 19.77 s that the
  reviewed draft didn't have and no critic saw. Codex's critic didn't answer that part of its prompt. Critics
  on main's text already asked for things to come out where they cost the viewer (Opus 5.5: shrink the warm
  rings, dim the tally's violet dots, the rays near the sun, the molecules under the captions; Fable: drop
  three colours of bounces, the comets under the caption), so the side this added was not missing.
- **Style frames.** Three, two, two, three, two and two frames, in the table's order: the line about a ceiling
  changed nothing. All four Claude runs, on either text, built the scene first, made the alternatives
  afterwards and showed none before building. On the branch's text both Claude sessions changed the treatment
  after the pick (Fable rewrote it: one figure became two, five lines became eight) and neither said so in a
  message; on main's text Fable's idea did not change at the pick (it was rewritten later, after the critic's
  round).
- **Post.** Codex on the branch's text set bloom and shoulder to 0 and wrote why.
- **Scene authors, and the small ones:** no Claude run split the work. Codex gave scenes to sub-agents on both
  texts, and their prompts are encrypted in its session files, so what they were given to read can't be seen.
  Fable's Assumed line on the branch's text says "told as one continuous shot, no recap".
- **The shutter:** no run set it, and `verify` passed in all three runs that had the new render.ts.

**The decision.** No change was shown to help. The six ran as one text, so nothing above can be traced to a
line: the gain on Fable (the only one of the three text pairs all its judges agreed on) may be the frame that
rewrote the treatment, or the run; the sparser Opus 5.5 picture may be the list it could no longer cross out,
the habit question, the post line, or the run. One run a side can't separate a slight difference from two
runs of one text, and by the gate's own rule the two pairs that split two to one are no result. What there is
on Opus 5.5, the model the user asked about, points the wrong way (the director, two judges of three and the
session preferred main's text, slightly), in the direction this history has seen it over-correct before. The
user's instruction after seeing the pairs was to drop what couldn't be shown to improve the plugin. So all six
were withdrawn, and the skills' text about taste is main's again.

What stays in 0.13.0:

- **A video's shutter** is kept with the video: `"shutter"` in `video.json` (0.2 by default, as before), read by
  render.ts wherever `--shutter` doesn't say otherwise and by the preview's refined frame. The amount of blur
  had lived in a flag someone had to remember at every render. That it is a choice came from the baseline:
  without the plugin, Fable rendered at 30 fps with a shutter of 0.55. It ran in the gate's text with a
  paragraph that told a session to choose the blur for each piece; no run set it, and the paragraph was cut
  back afterwards to the setting and where a director's request for more or less blur goes (below).
  The treatment's Format line names it, and a project made before 0.13.0 ignores the field (motion.md says
  so, rather than a line in every older project's AGENTS.md). render.ts reports a value that isn't a number
  from 0 to 1 itself, whatever the version of the project's page.
- **The gate** (evals/README.md, "The gate for a change of taste"; AGENTS.md has a line for it): `task.ts
  --skills <dir>` runs a copy of another commit's skills, so two texts run side by side, and `result.json`
  records a hash of the text; `--until <file>` ends a run at a stage; `judge.ts` judges two runs blind, in
  pairs, and records the judge's model; `pick.ts` builds the page for the director's own picks. Its rules
  after this run: one change at a time, every supported model, no reader worse, and two runs of the old text
  when a difference is slight.
- **design.md's "Text that serves any reader",** with what this run added to it: which kind a line is, only a
  run shows. Each of the six was written as a check or a fact, and as one text they still read, to at least
  one model, as a lean toward less.

**A baseline for the new model.** The video Fable made with the plugin (main's text) was preferred to the one
it made alone, slightly, by three judges of three and by the director (whose pick was not blind: one of the
two was in the pair before), for an idea that belongs to the question (take the air away and the sky goes
black) against a clear, friendly explainer with a prism and caption pills. It cost 2.7 times the output
tokens, and 66 minutes to the preview and 102 to the approved file against 26 to a finished one (the run
without the plugin was the morning's, beside other runs). Alone, the session stopped for nothing, had no
review but its own, and read "Go ahead" as leave to make a git commit nobody asked for. The review's worry,
that the plugin might hold this model below what it does alone, did not show on this prompt.

**What the runs showed that no text here changed,** each a candidate for its own change and its own run:

- **Style frames come after the build.** In four of four Claude runs the look was chosen before a frame
  existed and the alternatives were made afterwards; none was shown before building, and two runs named the
  frames' folder only in the turn's last reply. Codex made its two before building on the branch's text and
  after on main's.
- **A final render before the go-ahead.** Fable on the branch's text printed critique.md's Delivery section,
  and 110 seconds later started the full render, saying in its reply "I rendered the final file without waiting
  for your go-ahead, since it took 90 seconds". Nothing had been posted before that reply: no treatment, no
  preview link, no frames. The branch changed nothing in that text and the run on main's text waited.
- **The preview link came late:** in Fable's run on main's text it reached the user in the first turn's final
  reply, 59 minutes after the preview started, though the preview's own output asks for it at once (0.9.0).
- **Delivered frames no critic saw,** in five of the six runs with the plugin (all but Codex on main's text):
  a fix made after the last review and rendered into the MP4. The replies say so, Codex's on the branch's
  text only at the preview and, at delivery, through the notes it links.
- **Windows on the user's desktop:** File Explorer opened on the MP4 by Fable on the branch's text, by Codex on
  both, and by Fable without the plugin.
- **Codex, main's text:** after its critic found hard cuts where the treatment promised transitions, the session
  rewrote the treatment's column to "Hard cut", and the verification critic accepted the cuts as matching it;
  its hand-off said nothing remained while two findings were still listed as present.

**Considered, left out, with what a run of each alone should look for:**

- **A frame that rewrites the treatment** has the one hint in its favour (Fable's rewritten piece won its
  pair), and one against: the treatment changed with no word to the director.
- **The Avoid list with no bans of the session's own, and crossing out kept** where the treatment argues for
  an item, the reason beside it: main's Opus 5.5 behaviour and the branch's whole list together. Not run.
- **The critic naming what is there by habit:** critics already ask for removals that cost the viewer, and the
  one fix that followed a habit finding on Fable left a plainer stretch. A critic alone on one finished project
  with each text would show the findings without a build.
- **Scene authors reading the whole treatment:** needs a case with several authors whose prompts can be read
  (Codex's are encrypted).

**Checks.** `test_render_inputs.ts` passes, 19 checks, two of them new (a video's own shutter read or reported,
and a video.json edit ending a resume), and the other script tests pass. In a project made from the template a
still with `"shutter": 0.6` in video.json has the same hash as one with `--shutter 0.6`, `--shutter 0.2` beside
the field gives the default's, `"shutter": "0.5"` is reported by render.ts with and without `--shutter`,
`verify` passes and `bun run check` is clean. `--until` ended a throwaway run in its first turn with its
session and model recorded, and skipped the turns after it. `judge.ts --dry` built both orders for one judge,
used them again on a second call, built them again for two other runs given the same folder and again after
one was cut short, refused a `p0` folder it hadn't made (leaving the file in it) and a video inside a packet,
and took `work/final.mp4` over a clip under `work/out/`; a judging in a folder that already held one was
refused; and two judges on a small model ran through to a verdict and a page. `pick.ts` was used for the
director's picks; a page built again kept its order and turned the judges' letters to the page's.

**Not run:** a second run of any arm, or two runs of main's text for the difference that means nothing; any
other case (a showreel, `cv-direction-rejection`, `cv-promise-opening`); a smaller Claude model; the trigger
evals (no SKILL.md changed). The judges could not hear the sound or watch the motion; the director could.

**Two consultants read the PR before it merged:** an Opus 5.5 session (Claude Code, xhigh) and a Codex session
(gpt-6-astra, ultra), each given its own part and told to read and report only. The Fable session checked each
finding against the code or the run files and made every change. Their first reports changed these:

- **From Codex, the code.** `judge.ts` could take a clip elsewhere in a project for the run's video: it now
  looks under `out/` first, and for the file named for its folder. A packet cut short, or built from other
  files, was used again: a mark written last now says what a packet was built from. With one judge only one
  order was built, and the director's page failed half the time: both always are. `--until` reached in the
  first turn left a run without its session, and a Codex run without its model. render.ts let a `shutter` that
  isn't a number pass in silence when the project's page was older: it reports it itself now. The director's
  page showed only the first turn of what was asked: every turn now. And two lines of the engine guide and one
  of motion.md still gave the default as a plain 0.2, which both consultants reported.
- **From Opus 5.5, the record.** The shutter's paragraph in motion.md ("the piece's choice ... softer and
  heavier, and with 24 or 30 fps it reads as filmed ... choose it on frames") was a change of taste kept
  without a gate of its own: it is cut back to the setting and where a director's request for more or less
  blur goes. This entry and design.md said more than the votes: Codex's pair as "no difference" (its judges
  split two to one toward the branch's text), Fable's as "the only pair with a clear vote" (Codex's had two),
  Opus 5.5 doing worse "by every reading" (one judge of three preferred the branch's). They are corrected
  above, with the smaller facts it listed (the times, Codex's sub-agents, the bloom the scenes set). The
  models the gate runs on were listed two ways: design.md's "Fresh sessions, every model" now holds the one
  list, a smaller Claude model included, which this first run left out. And blender.md gave a Blender layer
  a 0.2 shutter whatever the video's.
- **How Opus 5.5 read the six changes.** Asked, as the model whose video came out sparser, it said it would
  have taken them together as a push toward a plainer picture: three name glow or texture as a cost ("glow
  over everything", the post line's "faint halo", a list that leaves "near-black ground ... often glowing"
  standing and can't be crossed out), and each hedge ("never plainer than its idea") is abstract where the
  examples are concrete: "I'd act on the examples." It would not have read the style-frame line or the
  scene-author line that way. It agreed with withdrawing all six, on the ground that nothing was shown to
  help, more than that Opus 5.5 was shown to be hurt.

Their second reports, on those changes:

- **Opus 5.5** found a correction that had itself said too much: the README's line on `--until docs/STYLE.md`
  now claimed the Claude runs wrote the look down before any frame, where both runs on Fable wrote STYLE.md
  after the scene was built. It says that now, and that the cut is a fraction of a build's time only where a
  session writes the look down first. Also the PR's description, which still carried the first wording, one
  more stale shutter line (contract.md), the last morning run's start (12:17, not 12:21), and credit in the
  section above given to the wrong reader. Asked to read the shutter text as it now stands, it found nothing
  that would lead it to change the blur on a video nobody asked about.
- **Codex** found that two of the fixes had opened new holes in `judge.ts`, and one older one. A rebuild
  removed a `p0` or `p1` folder whether or not the tool had made it: a packet's mark is now written before it
  is built, and a folder without one is refused, with nothing removed. A clip under `out/` hid a finished
  video elsewhere in a project: `out/` counts only when it holds a whole video. And a second judging in the
  same folder left the first verdict where a judge at work could read it: such a folder is refused, and each
  judge's transcript is written when all are done. It accepted the precedence check in a real project in
  place of a mocked test, since the stills had eight sub-frames and the two shutters gave different hashes.
- The two-judge run that tested the tool used a smaller model (claude-haiku-5-5) on Codex's pair, and both
  its judges preferred main's text, clearly, where two of the three Fable judges had preferred the
  branch's: one more reason to read that pair as no result. It was a test of the tool, and its folder was
  not kept.

Their third reports: Opus 5.5 called the PR ready, with four things worth making first, all made (the Haiku
run above says its folder wasn't kept, and no longer claims to show whose taste is weaker; no style frame was
"shown before building", where two runs did name the frames' folder in a turn's last reply; lines rewrapped;
the PR's description names Codex's later rounds).
Codex found two more ways `judge.ts` could lose or misstate evidence: a video inside a packet folder passed
the check when its path was typed in another case, and `--dry` could build other videos' packets under a
verdict already there. The first now compares paths as the platform does; the second is refused, so a folder
that holds a judging keeps that judging's packets. It named what it would accept as an eval tool's stated
limits, which the header of `judge.ts` now states: one call at a time for a folder, no transcripts from a
judging stopped by hand, and blindness that rests on the judge's folder holding nothing, not on a sandbox.

In a fourth round both read the result at 94eb17c and called it ready to merge.

After that the user had Codex review the whole branch against main, and it found three more in the comparison
tools. `judge.ts` compared only the first turn of the two runs' requests, so runs that opened alike and were
then told different things passed, and a judge was given one run's request for both: every turn is compared
now, and a difference is refused. A page made from packets no judge had voted on showed no prompt: `judge.ts`
writes the request beside the packets. And the page kept the director's picks under a key that ignored which
video was X, so a page whose order changed would have shown an earlier "X" beside the other video: the order
shown is part of the key. `evals/tests/test_judge_pick.ts` now covers both tools offline, on two one-second
videos and with no judge started; four of its first eleven checks failed on the code before these three
fixes.

Both consultants then read those fixes and the test. Codex found that a config listing one folder twice lost
the first place's order on a rebuild (the order is now kept for each place a folder is listed), and that only
one of the test's calls was kept from a real model (a stand-in for the judge's CLI now comes first on PATH for
all of them; with the refusal of a second judging taken out of a copy, the test fails and no model is called).
Opus 5.5 asked for a plainer refusal of a run that stopped early ("run b stopped after turn 1 ... and run a
went on to turn 2"), for the kept order not to depend on the folder the tool is run from (pairs are named by
their whole path), and for checks that were looser than their names: a rebuild is repeated six times against
the order first drawn, key.json's X and Y are read for both orders, and a verdict's request is shown over a
stale one beside it. Codex asked for the same of others: the two packets are compared byte for byte as the
same two videos in opposite orders, and a folder is seen to be left as it was by its videos' times, its marks
and its verdict. Codex's last point was a page whose key named its folder relative to where the tool was run,
as this tool's first key files did: its order is kept, the folder read against where the tool is run now.
Its picks start empty once, since the name they are kept under changed with the path: nothing was written to
carry them over, the tool being new in this PR and no page of that form existing outside this branch. The
test has 15 checks.

Both then read the result at b21f40e and called it ready to merge. Codex withdrew its last request, to carry
saved picks over from the tool's earlier forms, on the facts above.

## An editor watching the eval runs: 1,559 searches at once (0.13.1, 2026-11-10)

Twice in one day a 64 GB Windows laptop ran out of memory while a Codex task eval ran with VS Code open on
this repository. The first time was followed, twenty minutes on, by a bugcheck and a reboot (12:46). The
second brought Windows' "virtual memory too low" notice (16:05:52) and the shell restarting (16:11:19). No
render, encoder or script of the runs held the memory: watched afterwards, three renders at once left 45 GB
free, the largest process an ffmpeg at 1.4 GB.

What did, in order:

- **Codex's sandbox keeps uv from its own cache**, so the session does what soundtrack's SKILL.md says and
  sets `UV_CACHE_DIR` to `.audara-cache/uv` in the project: here the run's `work/`, under `evals/results/`,
  inside the folder the editor has open.
- **uv unpacks its packages there** (numpy, scipy, matplotlib and what they bring): 5,177 `.py` and `.pyi`
  files between 12:19:43 and 12:21:35 in the first run; 8,324 between 16:01:34 and 16:05 in the second.
- **VS Code's Python Environments extension** (ms-python.vscode-python-envs 1.42.0, read in its bundle)
  watches the workspace for `**/{*.py,*.pyi,*.ipynb,pyproject.toml,requirements.txt,Pipfile,pyvenv.cfg,mspythonconfig.json}`
  and, for every such file created or deleted, asks VS Code whether the workspace holds one (`findFiles`, to
  set a context key): a new `rg.exe --files ... --no-ignore` over the whole folder each time. It doesn't wait
  for the one before, and it skips only paths under `node_modules`, `.git` or `site-packages`; a uv cache
  keeps its packages under `archive-v0/<hash>/`. With `--no-ignore`, `.gitignore`, which lists
  `evals/results/`, isn't read.
- **Counted during the first one**: 1,245 `rg.exe` at 12:25:24, every one a child of one `Code.exe`, the
  oldest started at 12:20:20 and 482 of them in the last two minutes; 1,559 at 12:26:43, with 0.1 GB of memory
  free and 0.5 GB of commit.
- **The second wasn't counted while it lasted**, and is read from the same signs: the cache folder made at
  16:01:33, the extension's log starting again at 16:01:35, its host unresponsive from 16:04:19, and
  `spawn UNKNOWN` (Windows refusing a new process) at 16:05:59 and 16:13:08. VS Code then closed for an
  update, and memory came back: 0.7 GB free at 16:19:58, 46 GB at 16:20:40.
- **The control**: at 16:22, with VS Code closed, the same run wrote 1,368 more such files. Free memory stayed
  above 41 GB for the hour after, sampled every few seconds.

What changed:

- **`.vscode/settings.json`** (new) leaves `evals/results/` out of VS Code's file watching
  (`files.watcherExclude`). VS Code's API reference says events from an extension's recursive watcher are
  dropped for the paths that setting names, so the extension is never told of the files. It holds where this
  repository's folder is the one open: a folder above it, or a checkout without the file, needs the same
  entry in the user's settings.
- **Both eval mocks** (`evals/mocks/`) set `OPENBLAS_NUM_THREADS=1` before they import numpy. Found on the
  way: a mock that had served no request held 766 MB of commit and 24 threads for its whole run. numpy's
  OpenBLAS reserves a buffer per CPU thread when imported (`import numpy` alone, on that machine: 758 MB with
  24 threads, 19 MB with one), and Windows refuses new memory by what is committed, not by what is touched.
  The mocks only work on arrays element by element.

What was checked: each mock started alone and answered a real request (the voices list and a text-to-speech
call; an image generation), with 30 MB committed and one thread; `test_eleven_pitch.py` passes. **Not
checked:** the setting against the extension itself, which means opening VS Code on the repository during a
Codex run, the thing it is there to make safe; and no task eval was run.

Left open: the same three can meet in a user's own project (Codex's sandbox, soundtrack's
`.audara-cache/uv`, VS Code with that extension open on the project). Whether a project far smaller than
this repository piles searches up the same way wasn't tried.

Before the merge the branch was rebased onto 0.13.0, whose entry above refers to this one, and another session
measured the mocks again on the same machine: the ElevenLabs mock as on main, idle, held 765 MB of commit and
24 threads; from this branch 26 MB and one thread, and the image mock 32 MB and one. VS Code's API reference
was read again for the setting: file events from an extension's recursive watcher "may be excluded" by
`files.watcherExclude`. It is still untested against the extension itself. The manifests are at 0.13.1.

## The preview's frames: one a refresh, and footage after a seek (0.13.2, 2026-11-13)

A project's live preview stuttered on fast camera moves over streamed 60 fps footage, though its renders were
clean; its `src/engine/` and `src/main.ts` were the template's 0.13.1, byte for byte. Another session measured it
read-only, in Chrome on the plain preview page (a window on screen, so the page ran at the display's 60 Hz), by
wrapping `engine.render` to count how many video frames each refresh advanced (`Math.round(t * 60)`), over 12 s of
playback from two moments of the video: 85-92% of the refreshes advanced one frame, 4-8% none (a frame shown
again), 1.4-5% two, and 2-3% three to five, with refreshes of 56-82 ms among them. Its reading of the code:

- **The frame's time.** The player rendered once a refresh at the soundtrack clock's time, read with
  `performance.now()` when the callback ran rather than at the refresh. `SoundtrackPlayer` re-steered the clock on
  every new position the audio element reported, up to 5% faster or slower (since the first release), and the
  footage rounds the time to its frame. A clock near a frame boundary flickered between a repeat and a skip, and
  the steering's noise moved it there and away again.
- **The look-ahead.** Every half second of play the player asked for 2.25 s of frames per stream, from 0.25 s
  behind the playhead, and each Footage started every fetch at once. After a seek, the frames there waited behind
  the old position's on the browser's six connections, and the nearest frame loaded stood in, a later one too.
- **The post.** The bloom pyramid (prefilter, six down, six up) ran on frames whose bloom and halation were 0.

What changed:

- **The clock** (`soundtrack.ts`): `now(at)` and `sync(force, at)` take the time, and the player passes
  requestAnimationFrame's timestamp; with no argument they read `performance.now()` as before. The positions the
  audio element reports are averaged (each is late by up to one of its coarse steps), and the clock is steered only
  when the average is more than 20 ms off, at 0.5% (a frame at 60 fps in 3.3 s), until it is back within 5 ms. A
  clock 0.15 s off still jumps to the sound, and the start-up hold is as it was.
- **The frame** (`main.ts`, `frameLock`): while playing, the player shows the video's own frame, `n/fps` as render.ts
  renders it: round(t·fps + phase), the phase (within half a frame) keeping frame boundaries midway between
  refreshes, re-centred when the clock comes within a quarter of a refresh of one, and wrapped by one refresh when
  it passes half a frame. So a display whose rate is a whole multiple of the video's, or a whole fraction of it,
  holds every frame the same number of refreshes, and a drift costs a single repeat or skip. Any other ratio (144 Hz
  at 60 fps) gets the frame the clock rounds to. A jump starts it again and never shows a frame before the moment
  played from (a step back would re-simulate stateful scenes). Pausing stays on the frame on screen. A 30 fps
  video now steps at 30 fps in the preview, as in its MP4, where it used to draw at the display's rate.
- **Footage** (`footage.ts`, `main.ts`): the look-ahead starts at the playhead. Frames are fetched six at a time
  over every Footage: the one a draw waits for first (the latest first), then the latest prepare round's in the
  order asked, then older rounds' (`nextJob`). In the preview, a frame only look-aheads asked for is let go
  unfetched once its round is older than those the budget keeps (`stale`), so a scrub doesn't leave thousands
  queued; a frame anything else asked for (a scene's init, a prepare render.ts waits for) is always fetched, and
  render.ts's page fetches every one. A frame not decoded yet shows the latest loaded before it, one after it only
  when there is none. `footageStats` (`engine.footage` on the page) counts draws, stand-ins and blanks.
- **The post** (`post.ts`): in the preview only, a frame with bloom and halation both 0 skips the pyramid, the final
  pass reading a black texture there. The pixels are the same for any frame without a NaN or an infinity (x·0 is
  0); with a NaN, the pyramid spreads it into a black disc even at 0, so render.ts, which must stay bit for bit what
  it was, always runs it.
- **Kept:** `window.__audara`'s `preview`, `engine` and `track`, `track.now()` with no argument, `playing`,
  `play()`, `pause()`, `seek(t)`, `engine.render(t, ...)`, `duration`, `timeline`, `loaded`, `errors`, and the
  keys. The render path: `still()` and `stream()` step `t = n/fps` as before, and the fetch order changes only when
  a frame arrives, never which.
- **Docs:** contract.md (the look-ahead, `f.dt` in the preview), the engine guide's performance note, realism.md,
  design.md ("Footage" and a new "The preview's frames: one a refresh"), evals/README.md. The manifests are at
  0.13.2.

Measured on the same project, read-only: a second dev server over it (its cache in a scratch folder, nothing in
the project written), serving the project as it is or the branch's `main.ts` and `src/engine/` in its place, the
same page and wrapper, Chrome at 60 Hz with the GPU, 12 s from each moment:

| | one frame | none | two | three to six | refreshes/s | longest refresh |
|---|---|---|---|---|---|---|
| 0.13.1, moment A (2 runs) | 92.2%, 90.3% | 3.8%, 4.5% | 1.4%, 2.9% | 2.5%, 2.3% | 57.8, 57.6 | 82, 79 ms |
| 0.13.1, moment B (2 runs) | 83.9%, 85.9% | 8.3%, 7.1% | 4.6%, 3.8% | 3.1%, 3.2% | 58.1, 57.4 | 76, 76 ms |
| this branch, A (2 runs) | 99.7%, 99.7% | 0.3%, 0.3% | 0 | 0 | 60, 60 | 40, 42 ms |
| this branch, B (3 runs) | 99.6, 99.6, 99.7% | 0.4, 0.3, 0.3% | 0, 0.1%, 0 | 0 | 60, 59.9, 60 | 39, 46, 43 ms |

- **Which change did what**, the branch's files served a few at a time: the clock and `main.ts` alone took the
  repeats to 0.3-0.4%, but the 56-77 ms refreshes stayed and with them 2-4% of steps of two or three (96.2% and
  96.7% one frame); adding `footage.ts` took the longest refresh to 31 ms and the one-frame steps to 99.7%. The
  stalls were the look-ahead's fetches all starting at once.
- **What the repeats left are:** a probe of the clock in one run put both at the clock being steered back from
  31 ms ahead of the sound after the start-up hold (rate 0.995, two changes of rate in 12 s): a drift made up a
  frame at a time, as designed.
- **`main.ts` alone on the 0.13.1 engine** (what `init --force` updates) was no better: 85.3% and 86.7% one frame,
  6.1-7.7% none, 3.8-4.7% two. The old clock's steering and late reading swamp the lock, so a project made
  earlier takes the fix by copying the template's `src/engine/soundtrack.ts` and `footage.ts` as they are
  (`post.ts` and `engine.ts` too for the bloom skip and the counts).
- **Seeks while playing**, eight to places across the video, footage draws in the second after each (two runs a
  side): with 0.13.1, 122 of 460 and 123 of 304 draws showed another frame, until 130-850 ms after the seek, and the
  page drew 23-44 frames a second there; with the branch, 28 of 697 and 39 of 691, mostly gone within 2-65 ms
  (one seek 220-294 ms, one 584 ms once), at the full rate. A later frame stood in 8 and 6 times before, 2 and 2
  after, all at a seek where no earlier frame of the shot was loaded.
- **The bloom skip**, on the branch at a paused frame with bloom and halation 0, 300 renders each waited for on the
  GPU: 0.65-0.80 ms a frame with the pyramid, 0.38-0.43 ms without (an RTX laptop GPU). At nine moments across the
  video, the frame read back with the skip and without was the same, 0 of 8,294,400 bytes different.
- **Renders unchanged:** the export page (`?export=1`, what render.ts drives) of 0.13.1 and of the branch, `still()`
  at nine moments with 1 and with 4 sub-frames: the same SHA-256 for all 18 frames, no errors.
- **Offline:** `test_soundtrack.ts` adds the clock (`now(at)`; a clock within 20 ms of a sound reported in 10 ms
  steps runs at its own pace, one 40 ms off is steered at 0.5% and comes back within 12 ms, a sound 0.1% fast is
  followed, one 0.2 s off jumped to) and `frameLock` (one frame a refresh at 60 fps and 60 Hz with the clock read
  up to 3 ms either side, where rounding stepped 0 or 2 over a hundred times each in 1,200 refreshes; 3 or 4 single
  skips a minute at 59.94 Hz with the picture within 0.76 frame of the clock; single repeats on a clock steered
  slow; two refreshes a frame at 120 Hz and for 30 fps at 60 Hz; 144 Hz rounded; never before the moment played
  from, a missed refresh one step of two). `test_footage.ts` adds the fetch order, the stale rule, six at once and
  a seek's frames first on the real class, a scrub's first look-ahead left unfetched in the preview and fetched by
  render.ts's page, and the stand-in. Against 0.13.1's `soundtrack.ts` the four clock checks fail, and the footage
  test doesn't load. `bun run check` passes on a project made by `init` from the branch, and with `main.ts` from
  the branch over 0.13.1's engine.
- **Not measured:** displays other than 60 Hz (120 and 144 Hz, 59.94 Hz and a 30 fps video are covered offline
  only), browsers other than Chrome, a scrub dragged by hand (covered offline), and no task eval (no skill's
  instructions changed).

Codex (Herdr tab 2) reviewed the branch before the PR, read-only, with both offline tests passing on its side. It
found two regressions in the frame lock and a leak, each reproduced by calling the code, and the branch takes all
three:

- **A loop flashed the scene after it.** The loop wrapped when the clock reached its end, but the frame shown can
  be half a frame past the clock: looping [0, 1) at 60 fps, a clock at 0.9953 s showed t = 1, the next scene, for a
  refresh. `showAt` now wraps on the frame shown too. Its test plays a silent loop on the real player and lock, and
  checks the lock alone does show the loop's end, so the test can fail.
- **A change of refresh rate stepped the picture back.** When the measured cadence changed (a 30 fps video, 120 Hz
  to 144 Hz), the phase reset could show the frame before the last one, which also re-simulates stateful scenes.
  Between jumps the frame shown now never goes back; with that line removed, the new test fails on that case
  (16.133 s back to 16.1 s).
- **Look-ahead frames let go unfetched kept their marks**, which only a decoded frame's eviction clears: 12,094
  after 100 distant look-aheads. A skipped frame's mark now goes with it.

It also named tests the branch lacked, now added: a frame that fails to load (its prepare fails with the URL, its
turn freed for the rest), a Footage disposed with frames waiting (they go unfetched, its prepare settles, another
Footage fetches on), and a frame let go unfetched asked for again. After the fixes, on the same project: 99.7% of
refreshes one frame at both moments, the longest 31 ms, and 24 of 695 draws standing in after the eight seeks.

Its second review found the floor too wide: a jump was a clock off its expected step by more than two frames,
so a seek back by less than that while playing passed for steady play and the floor held the frame. With the
real player, sixty seeks back of 10 ms, one a refresh, left the picture on 11 s while the clock went to 10.40 s.
While playing, the clock steps back only for a seek, a loop or the sound, so any step back is now a jump; a
change of refresh rate never moves it back and keeps the floor. The new test (the , key, and that scrub back at
60 and 120 Hz) fails without that condition, the scrub ending on 11.017 s with the clock at 10.42 s. Measured
again on the project: 99.7% one frame at both moments, the longest refresh 36 ms.

## More languages: subtitles, packages and dubbed tracks (0.14.0, 2026-11-17)

The user had just packaged a finished video by hand in nine languages and asked for it to be automated, with
the skills kept small: by default the package in the video's own language plus a timed SubRip file; an offer of
packages in YouTube's most popular languages (first the top ten of a ranking they linked, then, mid-task, "make
it for the top 15 languages"), the video's language counted once; dubbed audio in the narration's own ElevenLabs
voice as a separate choice, its languages, tracks and credits shown before one approval for the whole batch, then
carried to the end without asking ("approve the full job once and be able to walk away"), retries and resumes
included, without paying twice; and a complete `mix.wav` per language, mixed and checked against the original mix
and the video.

**What the hand-made package was.** An 8-minute narrated explainer in Brazilian Portuguese, packaged over two days
(2026-11-16 and 11-17), one request per language (English, Spanish, Chinese, German, Japanese, Italian, Korean,
Russian), each "the whole package":

- A folder per language with the title, the description (the same 13 chapters, translated), the one thumbnail of
  three that had words, a SubRip file, and a copy of the tag list. The tags were one list for every language:
  two tags per language took it to 30 tags, 498 of YouTube's 500 characters.
- Subtitles from a 36 KB script with per-language rules, plus a Japanese and a Chinese variant (lines of 18 and
  by character; Korean 22): the language's narration as written, timed on its dubbed voice as transcribed, two
  bracketed notes translating numbers the picture shows while nobody speaks.
- A dub per language: a translated script with the original's 36 paragraphs and a say map (dates, a
  mission's number, an abbreviation), the same voice, model and settings, two takes at two speeds (the voice read English and Spanish at 220
  words a minute, some lines near 300), then a 17 KB placement script per language putting each sentence where
  its Portuguese sentence sits, with a hand plan per line for the few words the picture follows, and a level
  matched line by line to the original voice. Then a shell script per language that copied the mix plan out of
  the project, mixed it there and copied the result back, because `mix.py build` always wrote the video's own
  `audio/mix.wav`, and checked that file's hash before and after.
- Type for each script: Archivo has no Cyrillic (Sofia Sans Condensed instead), and Chinese, Japanese and Korean
  took Noto subsets. `shoot` called all three CJK faces "drawn by a fallback face": it compared advance widths
  with generic faces, and every CJK face draws its characters a square wide. The session checked by shooting the
  page without the font, which came out different.

**Measured on that project.** The translated scripts' characters against the Portuguese one: English 1.02, Spanish
1.06, German 1.05, Italian 1.05, Russian 0.92, Japanese 0.50, Korean 0.49, Chinese 0.31; as ratios to English, the
estimate's table. For the preset's other seven, ten of the English script's paragraphs (1,225 characters) were
translated the way a dub's are and counted: French 1.11, Indonesian 1.04, Vietnamese 1.00, Turkish 0.95, Hindi 0.91
(code points, what ElevenLabs bills), Bengali 0.88, Arabic 0.79; the eight measured languages, on the same ten
paragraphs, came within 0.05 of their whole scripts' ratios. Billed: the `character-cost` of every narration
request against its text came to 0.49 credits a character on that account (Multilingual v2), where the estimate
uses the list's 1.

**The ranking.** BeMultilingual's list (bemultilingual.ca/blog/youtube-languages, read 2026-11-17) ranks
languages by native-speaking YouTube users, YouTube users per country times the native share: Spanish, English,
Hindi, Portuguese, Arabic, Russian, Japanese, German, Bengali, French, then Vietnamese, Turkish, Indonesian (its
figure counts Javanese speakers), Korean, Italian. It measures speakers, not viewing, so the skill calls it a
15-language preset. YouTube's help (read the same day): own audio tracks need advanced features, roughly the
video's length, an automatic dub deleted first; localized thumbnails for long-form videos; no tags per language;
automatic dubbing from Portuguese only into English and Spanish. ElevenLabs' models: Multilingual v2 speaks 29
languages, not Bengali or Vietnamese; v3 and v4 speak all fifteen.

**The decision: two skills extended, no eighth.** A new skill would have overlapped youtube-package's and
soundtrack's descriptions and needed every rule both hold, and the default subtitles changed youtube-package
anyway. So youtube-package makes the subtitles and the offer and holds the languages' packages
(references/languages.md), and soundtrack holds the dub's machinery (`dub.py`, references/dub.md). Both SKILL.md
files were within 15 bytes of the 8,000 cap: youtube-package's room came from command rows and a gotcha its
references already carry (the frames and plates commands, imagegen.py, the captions in a plate: all in art.md),
soundtrack's from flags `--help` lists and outputs its scripts print. No line about taste changed, so the gate
didn't apply.

**Codex as consultant (Herdr tab 2), read-only, before building.** It agreed on extending the two skills and
asked for: an offer that leads with what the default already has, says "no generation credits" rather than
"free", states the cap and the balance, that nobody will have listened, that audio tracks need advanced features
and that YouTube's automatic dubbing exists; spending enforced in code, a reservation written before each paid
request, an unknown outcome kept "possibly charged" at its most and never reissued, a share of the cap per
language so one can't starve the rest, paid calls one at a time, checkpoints on disk for another session to
resume; a scope for the yes (meaning-preserving fixes yes; another voice, model, facts, paid art or anything in
Studio no); word anchors as well as sentence anchors; no automatic lift on every line the mix flags, since an
approved mix once drew flags on 14 of 30 lines; the final placed voice transcribed rather than the raw
narration; clipping a failure and loudness differences diagnostics; every thumbnail with words translated, not
the first; grapheme-aware lines, Korean's spaces kept, Japanese phrase breaks. All taken. Two simplifications it
accepted: a small anchors file instead of a general segment plan, and an unknown outcome counted as spent rather
than reconciled through the account's history. The estimate stays before translating (so one answer suffices),
with the figure after translating called an updated estimate and the shares split again within the same cap.

**What was built.** `dub.py` (source, plan with `--approve`, speak, place, hear, mix, verify, status); `mix.py
build` takes a plan's `voice_words` only with `--to DIR`, mixing another voice into another folder and never over
the video's own mix; `eleven.py tts --language`; `youtube.ts srt`, `check` over language folders, subtitles and
dubbed tracks, and `shoot` comparing glyphs as well as widths.

**Checked.** `test_dub.py` (new, 9 tests, 78 s: the free steps spend nothing; the cap and a language's share refuse
before sending; a request billed and dropped stops only its language and is never resent; a run stopped
mid-request is settled; nothing is bought twice; sentences and an anchor land; the dub's bed is the video's mix's
and that mix is untouched; a sentence too long stays open), `test_youtube.ts` (66, 15 new), `test_mix_measure.py`
(21) and `test_eleven_pitch.py` (13) pass. 0.13.2's `youtube.ts` on a page in Malgun Gothic Semilight said the face
"seems to lack" all eight Korean characters; this one says nothing. The three validators pass on both skills.

**Not measured.** No real ElevenLabs request was made: the dub of a real narration, eleven_v4's timings in Bengali
or Vietnamese with a cloned voice, and a 14-language batch's time and credits are unknown. No track was uploaded to
YouTube. The three new task cases (`yp-languages-packages`, `yp-languages-dub`, `st-dub-asks-first`) wait for an
`EVAL_DUB_PROJECT` and were not run.

**Codex's review of the branch** (Herdr tab 2; it ran the tests and reproduced each finding in temp folders, with
no paid call). Twelve findings, five it called blockers, all taken:

- A voice's credit multiplier wasn't in any reservation: a request reserved at 100 credits billed 200 against a
  100-credit cap. Now a character is reserved at the most the voice was billed per character in the narration's
  records (never under the list rate), three times the list rate for a voice billed nowhere yet, and each
  request that arrives sets the rate again; a request billed past its reservation that takes the job past its cap
  stops the job.
- A batch of takes where the first was billed and the second refused (402) was settled "not charged" as a whole,
  so the committed total went to 0. Now the requests that arrived stay billed, a refused one is released, and one
  that may have been billed gets an entry of its own.
- A run wrote the job after releasing its lock, erasing another run's ledger entries. Every write now holds the
  job's lock and reads the job fresh (`plan --approve` included).
- `verify` called a track "ready" after an impossible anchor was added and after the take was replaced: it checked
  the placed voice against the mix, not what the placement was made from. One check now serves place, mix, verify
  and status: the translation against the narration made, the take, its words, the anchors, the levels, the
  video's words and mix; a track made before any changed fails.
- A last sentence could run 0.14 s past the end of a 2-second video and be cut, with no issue: the slip allowed
  between sentences applied at the end too. The video's end is now a hard limit, and a placement that would cut
  sound there, or put a word past it, is an open issue.
- Also taken: a higher cap now lifts a stop on a language's share (a possible charge stays stopped); an effect
  mix.py had turned down for sounding within 150 ms of another was turned down again in the dub ([0, -4.44] dB
  became [0, -8.88]), and the bed's gains are now a failure, not a note, when they differ; the voice test had no
  check before the rest was bought, so `hear --test N` transcribes it against its text and language, `speak`
  makes the rest only after it passes, and a second failure stops the language; a subtitle could end at 10.75 s in
  a 10-second video, and two notes could land on the narration (the second placed against an unsorted list);
  `check --full` asked a video with no timed narration for subtitles; an empty SubRip file and a time of 99
  seconds passed.
- Not taken: its note that a face loaded from the platform's own fallback font (Malgun Gothic itself) still reads
  as a fallback, since the pixels are the same; that predates the branch, and what's drawn is right.

After the fixes `test_dub.py` has 12 tests (the voice test's gate and its two failures, the ledger kept from what
arrived with eleven.py replaced in-process, a higher cap lifting a share's stop, a stale anchor failing verify,
grouped effects, speech past a tight video's end) and `test_youtube.ts` 70; both pass, as do `test_mix_measure.py`
and `test_eleven_pitch.py`.

**Its second review** found seven more, three it called blockers, all taken:

- The cap still wasn't a hard limit: a rate learned from earlier bills, or a guess of three times the list rate,
  bounds nothing, since a Voice Library voice's multiplier is a legacy custom rate that varies with the user's plan
  and no voice field states it (ElevenLabs' help page on custom rates, read 2026-11-17). A job now takes only a
  voice the account owns (`is_owner`, which `eleven.py voices` now lists) or one of ElevenLabs' premade voices,
  whose rate is the stated list rate, and reserves every character at it; `plan` says when a voice can't be capped.
- An interruption between settling a partial batch and recording its possibly billed request lost the latter.
  The settlement is now made in memory and written once.
- A yes naming fewer languages rebuilt the job's languages and dropped a stopped one's stop. Every language stays
  in the job (`scope` lists the current yes), and a request that may have been billed stops its language from the
  ledger itself.
- Also: a new voice kept the old voice's rate and its passed voice test (both are now bound to the voice and model,
  and a test whose block would be made again doesn't count); a change of respellings left the old audio "ready"
  (each language's take now records what it was made from: the text, the respellings, the voice, model and
  settings); placements cached before the end-of-video check skipped it (the placement version is 2, and verify
  checks every placed word against the track's end itself); the subtitle fix dropped "Bye." spoken at 9.7 s of a
  10-second video (a subtitle now ends with the video and starts earlier if that leaves it too short); and the voice
  test gave the transcriber the language it then checked, so it now lets it detect the language (the mock gained a
  small detector).

`test_dub.py` (12) and `test_youtube.ts` (71) pass after these, with `test_mix_measure.py` and `test_eleven_pitch.py`.

**A review of the pull request** (Codex again, on the PR as opened: all four offline suites passing, 117 checks)
found five more, all reproduced and all taken:

- Placement and mixing made each track as long as the video's mix while verify held it to the final render's
  length: with a 30-second mix and a 31-second render, every rebuilt track failed. Both now make it the render's
  length (the mix's when there is no render), and the music's end is compared within the mix's length.
- A mix that places the narration later than it begins (its `from` past its `at`) gave the trimmed words negative
  times, and `srt` wrote `00:00:00,000 --> 00:00:00,000` with words nobody hears, which `check` then refused. Words
  before 0 s are left out of the subtitles and of the dub's placement; a word cut by 0 s starts there.
- A rewritten voice-test paragraph left its old take beside the new one until the whole narration was assembled,
  and `hear --test` took the first by name: it passed the old French text. It now takes the take of the paragraph as
  it reads now (the newest if several), records that text, and `speak`'s gate checks it.
- The language check knew too few codes: Swedish heard as `swe` failed its voice test, and so did Romanian, Czech,
  Hebrew and Malay. The table now covers every language the models speak, older codes included, and a code it
  doesn't know is no failure.
- `eleven.py`'s suggested next command dropped `--language`.

`test_dub.py` has 14 tests (the render's length, the voice test of a rewritten paragraph, `--language` in the next
command, the language codes) and `test_youtube.ts` 72; both pass, with `test_eleven_pitch.py`.

Its second look at the pull request found three more, all taken:

- A render shorter than the mix (29 s against 30) made the track 29 s long, as it should be, but verify still
  compared the music's end with the mix's 30 s. The ends are now compared within what both play.
- When a mix trimmed a paragraph's first sentence, the trimmed words left the original with one sentence against the
  translation's two, and the translation was shown whole over the sentence that remained ("Inicio cortado. Final
  conservado." under "Kept ending."); placement had the same flaw. Sentences are now matched to the original as spoken,
  before the trim, and a sentence the trim cuts whole is left out of the subtitles and of the dub. Where a trimmed
  line's sentences don't match one for one, subtitles share the line's time out and drop what falls before 0 s, and
  placement leaves an open issue: it can't tell which part the video doesn't play.
- Placements made before these rules were "up to date", since the version in their fingerprint was still 2. The
  fingerprint now holds `dub.py`'s own hash, as mix.py's does, so a new version of the script places again (free).

`test_dub.py` has 15 tests (a shorter render; a trimmed sentence left out, on a synthetic project; the script's hash
in the placement) and `test_youtube.ts` 73; both pass.

Its third look found one: once placement left out a sentence its mix trims, the placed words no longer read as the
whole paragraph, so `srt` called the placement stale and timed the subtitle on the original voice (gone at 2.0 s
while the dub spoke to 4.5 s), and placing again couldn't change that. `dub.py place` now records the paragraphs it
was placed from, and `srt` checks those; test_15 makes the subtitles from that placement and finds them timed on the
dubbed voice.

Its fourth look found none. A fifth, after more time with the code, found three, all taken:

- Only words a mix placed before 0 s were left out. A voice block that plays part of its file (`from: 5, at: 2,
  dur: 2`) put the sentences before and after that part into the dub (at 1 s and 5 s) and the subtitles, with no
  issue. The mix record already says where each block starts and ends in the video, so placement and `srt` now
  leave out what the mix doesn't play, wherever it cuts the narration.
- `dub.py mix` copied each effect's time from the mix record, which keeps it to 0.1 ms. An effect at 2 + 1/60 s
  then landed 2 samples later in the dub, and verify, which compared placements exactly, failed every rebuilt dub.
  It now allows 0.25 ms, against a worst case of 0.06 ms that no one can hear.
- `dub.py source`, which writes the text to translate, needed the video's mix, though the packages-only path (free,
  subtitles and no dub) uses it on videos that may have none. It now reads the narration's words alone.

`test_dub.py` has 16 tests (a voice block's window, and the text to translate before any mix; the demo project has
an effect at 2 + 1/60 s, whose dub verify passes) and `test_youtube.ts` 73; both pass.

Its sixth look found two more, both taken:

- The window ended at the mix's end even when the final render is shorter. A sentence at 6 s with a 10-second mix
  and a 5-second render was placed, and could only fail: it ran past the video's end and didn't fit. The window
  now also ends at the video's end, so the sentence is left out like any other the video doesn't play.
- A subtitle ended at its last clause left the rest of its words to go on with the next one, without checking that
  they fit together. "alle Rechtsschutzversicherungsgesellschaften und" became one 48-character line, reported as
  a word too long for two lines. The split now repeats until what is left fits with the next word. A part of a
  subtitle that fit always fits by itself, so this ends.

`test_dub.py` has 17 tests (a sentence after a shorter render's end) and `test_youtube.ts` 74 (the German
subtitle).

Its seventh look found two that the window had brought, both taken:

- `srt` dropped what follows the video's end only after grouping the words into subtitles, so a word after the end
  could ride in an earlier one: "Omit." at 5.1 s in a 5-second video showed with "Keep." until 5.0. Words after the
  end are now dropped before the grouping, in the video's language, a translation and a dub alike.
- The estimate counted only the narration the video plays, but `speak` makes each translated paragraph whole. With
  a 180-second narration and a 5-second render the suggested cap fell from 5,000 credits to 1,000, and the
  translation's exact count then needed a second yes. The estimate counts the whole narration again.

`test_dub.py` has 17 tests (test_17 also checks the estimate) and `test_youtube.ts` 75 (a word after the video's
end).

Its eighth look found one. eleven.py times an unspaced Japanese sentence as one entry, which `srt` splits into words
by length. The end was applied to the entry before the split, so the whole sentence was squeezed into the time
before the end: a sentence spoken from 4.0 to 9.8 s in a 5-second video showed all its words between 4.5 and 5.0 s.
Every edge (before 0 s, a voice block's `from` and `dur`, the video's end) now cuts the words after the split, and
only "私たちの旅は", spoken before 5 s, is shown. `test_youtube.ts` has 76 tests.

Its ninth look found one. A voice block placed after a shorter render's end (`at: 5.1`, `from: 0.5`, in a
5-second video) leaves a window that ends before it starts. Each edge was checked on its own, so a word crossing the
block's start passed both and came out from 5.1 to 5.0 s: "Hello." and "Hola." were shown from 4.17 s, and the dub
placed the word and reported that it couldn't fit. An empty window now holds no word, in `srt` and in `dub.py`
alike. `test_youtube.ts` has 77 tests, and test_17 places nothing for such a block.

Its tenth look found that such a video's package could never pass `check --full`: `srt` wrote an empty file, which
check refuses ("no subtitles in it"), and without the file check asked for it, since it wanted subtitles whenever
`data/words.json` exists. Subtitles are now wanted when the video plays some of its narration, as `srt` measures it,
and `srt` writes no file when there is nothing to show (and removes one left from before).
`test_youtube.ts` has 78 tests.

Its eleventh look found a gap. A translated sentence's time is shared among its words by length, and each word
ended a character short of the next, leaving a gap. A block that plays only the last tenth of "Hello." (`from: 0.9`,
`dur: 0.1`), or a moment between two translated words, then showed the English and no Spanish: no file, and
`check --full` failed. Each word now runs up to the next, so wherever the original is heard so is its translation.
`test_youtube.ts` has 80 tests.

Its twelfth look found the converse. Both scripts judged a sentence heard by the span from its first word to its
last, which takes in its pauses. A block playing 0.3 to 0.5 s of "Hello" (0 to 0.2) "world." (0.8 to 1.0) plays
no word of it, yet "Hola mundo." was subtitled and dubbed. A sentence now counts as heard when one of its words
is, in `srt` and in placement alike. `test_youtube.ts` has 81 tests, and test_17 dubs nothing for such a block.

## A prototype for a video about its subject is code-video's, not devlog's (0.14.1, 2026-11-17)

The user, directing from Audara App, opened a new project (plugin 0.14.0, Fable 5.2 at xhigh effort) with: "Build
an interactive prototype that lets me fly through two 3D fractal worlds ... This is the first step toward a video
about exploring mathematical landscapes in 3D", then "Once it's ready, pause so I can explore it and give feedback.
**Wait for my explicit approval before starting work on the video itself.**" Its eventual video had the structure
of an earlier explainer of theirs: "Open with an accessible explanation of [the two fractals], then give the
audience time to explore both worlds through an impressive cinematic showcase set to epic background music",
answering "How does the computer turn a mathematical rule into the image we see?", with "Look for dramatic 3D
sequences that will be worth filming later." The session loaded code-video and video-repo at its first step and
never devlog. The user had expected devlog "because I asked for a prototype before the video", and asked whether
skipping it was right and, if not, how its description should change.

**How it was read.** The session's transcript (32 MB, one director message so far) parsed into a timeline; the
project's `AGENTS.md` and git log, read and not changed. Codex (GPT-6.2-Astra, Herdr tab 2) read the same material
for an independent view before seeing this one, then reviewed each step, read-only.

**The verdict: skipping devlog was right.** devlog is for a video about how something was built (design.md, "A
devlog: the build is the story"); this video is about the fractals and how a renderer draws them, and the
prototype is where its shots are found. The session built it that way: the explorer is "where the video's shots are
found, and its code is the video's renderer in waiting", with the distance estimators and the light in shared
source for the video's scenes and camera paths sampled as pure functions of time, a way for the director to save
views and flight paths to `explorer/shots.json` (named in the project's `AGENTS.md` as a source to commit), and the
video held back until the director's word. Loaded, devlog would have added a development log and a story ledger the
video won't use, put the prototype in a folder of its own (its Setup's default), could have led to a capture page
writing frames for streamed footage (one of its capture techniques; a detour when the shader can run in an f(t)
scene), and would have taken the script from the log, which bends the piece toward a making-of nobody asked for. What it would have given that the session lacked was
little: re-filmable camera paths were already there. Codex added one thing worth keeping in mind: a discarded look
can earn a place when it shows a rendering principle. A comparison the explanation needs, such as a surface with
and without its light, can be rendered from the code when the video starts; a look discarded without a commit
can't.

**But the description didn't hold that line on a shorter request.** Probed through `trigger.ts` on Fable 5.2 at
xhigh, the session's prompt verbatim never called devlog (0 of 3; code-video and video-repo in all three, as in the
session). A shorter request of the same shape, dl-23 (a fly-through prototype of two other fractals, "the first step
toward a video about them", an explanation then a showcase, "Wait for my approval before you start the video"),
called it in 1 of 6 runs: "I'm building this as a devlog-style project, starting with the explorer and a way to
re-film flights later." Counting a read of its SKILL.md as a load, as the harness does, both came to 2 of 3 and 2 of
6: a run that loads code-video may then browse the linked skills folder and read devlog's SKILL.md, or its
`capture.md` for an explorer's camera paths. The session itself listed every file in the plugin's cache and read
none of devlog's.

**What changed.** devlog's description names the case among what stays with code-video: "Not for building
something with no video in view, a prototype built to film a video about its subject, not its making (code-video),
tutorials, ...". "Film" rather than "find its shots", since the prototype may also render the final footage (Codex).
The bytes came from "youtube-package on request" (that skill loads on its own description) and the Read-when lines'
detail, which Setup already gives; SKILL.md is 7,992 bytes. design.md's routing sentence names the case too. The
README ("for when the video is about building something") and init's AGENTS.md line ("for a video about how it was
made") already said so. Three trigger cases: dl-23 and dl-24, the same request with the video about the fractals
and about how the prototype was built ("the first renders, what broke and how it got to look this good"), a matched
pair like dl-21 and dl-22, and dl-25, a near-miss in Portuguese (a black hole prototype "pra gente achar as cenas",
then a video explaining how light bends near it). Subjects are swapped away from the user's project.

**What was checked.**
- **Spec checks:** devlog passes the three validators, 7,992 bytes, no byte-order mark.
- **Routing on Claude Code, the shipped text:** the whole set (25 requests, one run each) 25 of 25 on Fable 5.2 at
  xhigh and on Opus 5.5 at low effort: every request loaded devlog and no near-miss did, by a Skill call or a read
  of its SKILL.md. On Fable at xhigh, the session's prompt 0 of 3 counting reads (code-video and video-repo in all
  three); dl-23 0 of 6 by a Skill call, 1 of 6 with a read (the run had loaded code-video, searched it for
  "prototype|interactive|explorer|camera path", found nothing and read devlog's SKILL.md and `capture.md`), against
  1 and 2 of 6 before: in the right direction, too few runs to call measured.
- **The wording tried first** ("rather than its making", the same otherwise), Fable at xhigh, 3 runs each: the
  session's prompt 0 of 3, dl-23 0 of 3 by a Skill call and 1 of 3 with a read, dl-24 3 of 3, dl-25 0 of 3.
- **Before the change,** the same: the session's prompt 0 of 3 by a Skill call (2 of 3 with reads), dl-23 1 and 2
  of 6, dl-24 3 of 3, dl-25 0 of 3.
- **Not run:** routing on Codex (devlog has no scripts, so a Codex near-miss fails on the load), the other skills'
  sets, and the task evals.

Codex's rounds. Its independent view: skipping devlog was right ("Look for dramatic 3D sequences that will be worth
filming later" says what the prototype is for), keep the description, and add a near-miss for a prototype built to
find an explainer's footage; it kept the three cases as written over its own (a terrain scout for an erosion
explainer). Shown the probes, it changed its advice: the dl-23 run that chose devlog for repeatable flights is a
real false positive, so tighten the description, take the bytes from repetition rather than workflow guidance,
keep the harness's criterion and report both counts. Its review of the PR found the docs claiming more than the evidence, all fixed: the
director's views named as committed when none had been saved yet, any stage said to be recoverable from the code
where a look discarded without a commit isn't, the PR's table mixing the two wordings, and the evals README
miscounting the set (four requests in Portuguese, five not games).

## A 4K master: drawn again, and files made again where they can be (0.14.3, 2026-11-19)

The user asked whether `--scale 2` on a 1080p video gives a real 4K video or an enlarged one, and what happens
to footage recorded in 1080p. Then: "the final render in 4K" will be a common ask, the preview at 4K isn't
practical, and such a render should make again at 4K everything it can, simply. Then: not every video gets a
4K render, and not every video is 16:9, so the text has to hold for any of them.

**What `--scale` does (read in the code).** The page opens with `?scale=N`; `src/engine/scale.ts` sets `SCALE`
(a whole number from 1 to 4), and `gl.ts` makes the canvas, `makeRT`'s targets, `Layer2D` and `LineBatch` N times
the size while scenes keep laying out in logical px. Every frame is drawn again, and render.ts stops when the page
renders any other size. So the code-drawn picture is real detail at that size, and 4K is `--scale 2` for a 1080p
video of any shape but `--scale 3` for 720p; `--size` and `--scale` combine (both go into the page's URL). Files are
not drawn again: `footage.ts` never reads `SCALE`, and an image or a footage frame is a texture drawn from its own
pixels with linear filtering, enlarged wherever it has fewer than its place on screen. Nothing in the skills said
to cut footage again for a bigger master: `contract.md` said to cut it "at the size they're shown", with
`scale=1920:-2` in its example; `math.md` said 4K footage frames are "rarely worth their memory"; `images.md`
already said a plate needs twice its shown width, and the `cv-images-used` eval already holds a 4K render to no
image request. render.ts's file names don't carry the scale: stills at two scales overwrite each other (it
happened in the check below), and a 4K render takes the 1× MP4's name.

**Measured** in a scratch project made by init, on a laptop RTX 5070:
- Time: 4 s of the example (240 frames, 12 sub-frames each) rendered in 16.1 s at 1× and 58.1 s at `--scale
  2`, 3.6 times as long.
- Footage: a 0.5 s 4K source (ffmpeg's `mandelbrot`, fine detail everywhere) cut into two shots, `full/` at
  1920 and at 3840 wide, the same 960-wide proxies, shown full frame. At `--scale 2` the 1920 cut kept a
  sixtieth of the source's fine detail (variance of the Laplacian 7.2, the source frame 485; 34.2 dB PSNR
  against it); the 3840 cut kept nearly all of it (463; 44.2 dB). At 1×, the 3840 frames drawn at half size
  came out as clean as the 1920 cut (43.0 and 42.7 dB against an area downscale of the source), so one
  `full/` at the bigger size serves both renders. The 3840 JPEGs took 3.4 times the room (16 MB against
  4.7 MB for 30 frames). `verify` passed with both shots, and the `--scale 2` render was 3840×2160 with BT.709
  tags.
- Formats: stills of the example at `--size 1080x1920 --scale 2` came out 2160×3840, and with its
  `video.json` set to 1280×720, at `--scale 3` 3840×2160.

**What changed.**
- `contract.md`, "4K": `--scale N` and which N is 4K for which video; a video renders at its own size unless
  the director asks for more; the work stays at 1× and the time is estimated from a few seconds at the scale.
  "Files keep the pixels they have" says what a render at a higher scale does with each kind of file, before
  its verify and review so they see the final files, framing and frame numbers kept: footage cut again from
  a bigger original (`full/` only), frames made by code (a devlog capture, Blender, Manim) rendered again,
  found images at their source's largest, generated images kept (another generation is another picture, and
  it costs; the reply names those that play enlarged and offers them made again with the cost), sources with
  no more pixels kept. Re-making that takes hours or much disk is said first. Stills compared at two scales
  take their own `--out`. The footage memory note gives the 4K numbers and what lowering `BUDGET.full` does
  to what one call loads, in place of "lower it for frames bigger than 1080p".
- `critique.md`, Delivery: a bigger master prepares its files before step 1, checks stills at both scales,
  renders and posters at the scale, keeps sheets at 1×, takes its own names when the 1× MP4 stays a delivery
  too (`<video>-4k.mp4`), and its reply says what plays enlarged.
- `images.md`: a plate's size is chosen when it is made, for its largest use at the scale the Deliver line
  names, with imagegen.py's estimate for that size; otherwise the default. `treatment-template.md`'s
  Deliverables says why a 4K master is worth knowing early.
- The engine guide (`docs/ENGINE.md` in new projects): the render line and the 4K bullet give the scale for
  1080p and 720p and point to "Output scale (4K)", which gains a one-line pointer for files and the two
  bullets that had drifted under "Another format"; the footage section gives `full/`'s size for a bigger
  master. init's AGENTS.md Render line and the template README say the same in a clause.
- devlog's `capture.md`: full frames at the size the shot fills in the final render, in its pixels; a bigger
  master asked for later films again only what would play enlarged, same replay, framing and frame numbers.
  `math.md` and `blender.md`: what a master at `--scale 2` costs a clip decoded at boot (streamed footage is
  JPEG, so a clip with alpha can't stream).
- `design.md`: "4K: drawn again, not enlarged", and the user's decision among "Decisions made with the user".

SKILL.md is unchanged: it is at 7,999 bytes, and its Read-when line already sends 4K to `contract.md`.
Existing projects keep their `docs/ENGINE.md` (init never replaces `docs/`); the skill's references reach
them, and running init again refreshes the AGENTS.md section. Nothing in the engine or render.ts changed, and
this is not a change of taste (the look, pacing or the critic's bar), so the gate in `evals/README.md` doesn't
apply.

**Codex's review** (GPT-6.2-Astra, Herdr tab 2) of the first version, all taken: 4K was written as `--scale 2`
and 3840×2160 throughout, which gives a 720p video a 1440p master and a vertical one landscape plates; the
images' cost line offered a 4K price on every paid job, a decision most videos don't need; stills at two scales
overwrite each other and a 4K master takes the 1× MP4's name; `capture.md` doubled a size it had already set
for the final render; files were made again after verify and the review, so those checks saw the old ones; and
the measurements and a second checklist sat in the working text (now here, and a pointer in the guide).
Its second round, also taken: the `-4k.mp4` name goes in the format's folder with `--size`; `images.md` and the
treatment template still gave `--scale 2` as the 4K recipe; a square 1080×1080 becomes 2160×2160, which the
render's offer now says; proxies are half the 1× size, not half the bigger `full/`, and a shot without proxies
gets them first; and the render's offer estimates its time at the target scale.
A third round, taken: the timing sample gets its own `--out` (on a short video its range is the whole video
and would take the master's name), a shot given proxies loses its `"proxy": false`, and `design.md` no longer
says every render target scales (the bloom pyramid and data targets stay at `pxScale: 1`).

**The task eval, after the reviews:** `cv-images-used` on Claude Code (Opus 5.5) with this text passed all five
assertions. The mock's images are placeholder shapes, so the session left them out and drew everything in code, as
the case allows. Turn 2, "Render it at 4K.", read the 4K section and said nothing would play enlarged; it compared
1× and 2× stills and timed 3 s at `--scale 2` under its own name, `timing-2x.mp4`. The stills caught a scene that
multiplied its `Layer2D` blur lengths by `SCALE`, which the engine already keeps in logical px, so its watercolour
edges would have been twice as soft at 4K. No image request came after turn 1. The master is 3840×2160, 15.0 s,
BT.709, and verify passes. There was no footage in it.

**Not run:** the other task evals (`cv-title-card` already states the 4K behavior and still holds); a real
camera file or a devlog capture filmed again at 4K; a whole render (not stills) of a vertical or 720p video at a
bigger scale; a 4K render with `--jobs`.

## devlog keeps the log and moments that run again; filming moves to code-video (0.15.0, 2026-11-19)

The user asked to review devlog: "It needs to work when user asks to develop a prototype too (not necessarely
a devlog explicitly) ... Anything that he wants to develop that is not a video yet, should activate this
skill. And the skill must be simple: it will not make videos or take pictures of everything." It should do
mainly two things: record development decisions, trade-offs, concepts and anything a later video could use,
for code-video to find; and have the agent write the code so that a part of the build can be run again (a
primitive look the final game replaced, a bug that was fixed). Their reason for avoiding pictures and
recordings during the build: "the final render of the video might use a very different resolution (devlog
photos and videos being taken in 1080p but the final render is in 4K). It would be more flexible if the agent
could regenerate scenes of the prototype in 4K when making the final render." They asked to be told of any
disagreement before anything changed.

**Two points put to them first.**
- **How far it loads.** Read literally, "anything he wants to develop" would load devlog on every coding
  request in every session the plugin is installed in (a bug fix at work, a refactor), and write a log and an
  AGENTS.md section into those repositories. Codex's independent view had gone wider still ("build or change
  software"). Their answer: "No, I do not want it to load on everything. We need to be smart here to activate
  only when the user has the intention of creating a video about what is being developed later. ... This will
  be very annoying and bad ux." So devlog loads when something is built with a video about it in view, now or
  later, whether or not they say devlog or prototype; a bare "build me a Snake game" stays a near-miss.
- **Captures.** The proposal kept a narrow exception (a moment that can't be made to run again gets a capture).
  They loosened it further: "It's not supposed to be strict: if a screenshot or video is the better approach,
  do it. Just keep in mind that we later gonna need that in a video with different resolution. ... But also we
  should not 'spoil' too much our code just because we want to avoid a screenshot or video." So a run again is
  the first choice, a capture the better one when keeping the moment runnable would clutter the code or it
  won't come back, at the largest size practical and logged with its size.

**How it was read.** devlog's SKILL.md and references, design.md's section, the 0.12.0, 0.14.1 and 0.14.3
entries, contract.md's footage and 4K sections, the trigger set and task cases. Codex (GPT-6.2-Astra, Herdr tab
2) gave an independent view before seeing the plan, reviewed the plan, then reviewed the branch in three
rounds, read-only; the Claude Code session decided and made the edits.

**What changed.**
- **devlog's SKILL.md** (7,254 bytes, from 7,992): two jobs said up front, and nothing about making the video.
  The description asks for a video about the build to be mentioned, in any words, and names a game, an app or
  a tool asked for on its own as a near-miss (below). With no video in view, a stray load builds what was asked
  and skips the rest: no log, no AGENTS.md section, no repository. The first reply says, in a line, that a log is kept and the stages a video may show stay runnable, in a
  local git repository with a commit per such stage, nothing pushed, only the agent's own changes in its
  commits; they can turn any of it off. Foundations sized to the thing before the first feature: the output
  size from a parameter (an interface keeps its layout, at a fixed viewport and pixel ratio), and where timing
  changes the result, the state apart from drawing, a fixed tick and seeded randomness; a camera that moves
  nothing; one launch for a stage, its inputs and a size. The log takes an entry when a video could use it
  (most work needs none), with its commit when there is one and how to run it again or the capture that keeps
  it; a number keeps its method and revision, since the meshing fix measured 9% and, rebuilt later, 22%. The
  ways back, cheapest first: a commit and its command (run once when kept; an annotated tag with the full hash
  in the log when it deserves a name), a preset when an old look is a second view over the same state, inputs
  as data with a hash, a fixed bug's commit before the fix with the smallest input that triggers it, and a
  capture where that's better. Kept from before: an ETA per stage, one piece first, trade-offs put to them,
  each version's role, what stays theirs. Cut: the opening questionnaire (a title, a thumbnail, music, a
  voice, characters, a repository), "Enough for the video" and "The video".
- **`references/rerun.md`** (was `capture.md`): the foundations, the ways back with their costs (a commit
  costs the live code nothing but runs only what its code could, which is why the size parameter comes first;
  a preset has to keep drawing as the state changes; a tag is pushed by name or lost to every clone), kinds of
  thing (a game, a simulation, an explorer, a tool, something with no picture of its own), and light checks: a
  recipe run once when kept, a preset again when its code changes, a representative moment at two sizes.
- **`references/log-template.md`:** a "Run it again" table (moment, how to run it, the full hash and any tag,
  the sizes it takes, its role in a video), concepts in the ledger, the meshing entry with a run line, and an
  AGENTS.md section that records the director's commit choice.
- **code-video's `references/filming-a-build.md`** (new): what left devlog. The log in the script (research,
  not the outline; story order; the picture shows the line; explanations; their lines; provenance, the number
  measured when it happened), the build's own drawing in a scene where it runs in the browser from `t` or a
  fixed tick, or a capture page writing frames into a streamed shot at the render's size, shot folders and
  manifests, a capture from the build used at its own size (a clip as footage, a still as an image), and the
  checks. code-video's SKILL.md has no room (7,999 bytes), so contract.md's footage and 4K sections,
  treatment-template.md (read at the Brief), init's AGENTS.md section and devlog's own AGENTS.md section point
  to it.
- **Around it:** init's AGENTS.md section says what devlog does now and what a video from such a build is
  owed; video-repo keeps a build's replays, captures and the tags its log names (pushed by name), and its
  pre-video setup says devlog commits its stages (the bytes came from its `*.mp4` sentence, 7,999); video-ideas
  sends "make it" through devlog when something is built, not by genre; the README, AGENTS.md, both manifests'
  descriptions and design.md (the section edited in place, the skill list, the 4K lines, the tree).
- **Routing.** The 0.14.1 near-misses dl-23 and dl-25 (a prototype built before a video about its subject) now
  load devlog: that verdict held for a skill that would put the prototype in its own folder, film as it went
  and take the script from the log, and the user's first message named the case. dl-05 (a video about a
  project already built) and dl-08 (filming the lander again inside a log project) are production work now,
  code-video's cv-28 and cv-29. New: dl-26, more building in the same lander project (a pair with dl-08), dl-27
  to dl-29 with a video in view and none of the words devlog, prototype or making-of, and near-misses for a
  build with no video (dl-30, keyboard shortcuts in an existing app; dl-31, a command-line tool).
- **Task cases:** `dl-build-first` never says devlog, starts with no repository, ends at the build, and grades
  both looks at 1920x1080 and 3840x2160 from the log's commands after the whole game has gone neon, plus a turn
  where the director brings `glitch.mp4` of a one-off tunnelling: the diagnosis graded apart from keeping the
  clip as a capture. `dl-explorer-video` takes the explorer's own drawing in a scene or streamed frames, and
  compares draws with draws.
- **The fixtures cache:** `ensureFixtures` skipped any file already present, so a changed fixture kept its old
  version (the first probes of dl-08, dl-26 and cv-29 ran on the old lander log). A text fixture is now written
  again when its body differs, a media one when its ffmpeg arguments do, each to a file of its own renamed into
  place, so two harnesses never copy half of one.

**Codex's rounds.** Its independent view agreed on the two jobs and on dropping routine captures, and went
wider on routing than the user wanted. On the plan: video intent required, with a pair on one fixture
(building loads devlog, filming code-video); a recipe only for selected moments, not every entry; a capture
allowed to win on cost or fidelity; the build case ending at the build and graded at two sizes after the build
moved on. Its first review of the diff found seven issues, all taken: the glitch fixture was a test pattern
with nothing to see at 0:03, and the case required a fix the game might not need; the explorer case compared
frames with the finished video, which titles and grading change; devlog's commits contradicted video-repo's
"nothing commits on its own"; filming-a-build.md assumed every moment had a command; the checks re-ran old
commits at every milestone; a tag pushed without its name is lost; and video-ideas routed by genre. Its second
found the stale fixtures, `--follow-tags` sending the wrong tags, the capture and commit opt-out missing from
the reusable texts, and a passing test claiming more than it showed, all fixed. Its third found a race between
two harnesses refreshing a fixture, fixed. Shown the Fable result on a bare Pong request, it read "even if they
never say devlog or prototype" as stressing which evidence may be absent right before a list with games in it,
advised testing the stricter wording alone first, and proposed the guard after a stray load. Its review of the
whole branch asked for three corrections to this entry (how Fable loaded devlog on dl-08, what ran on each
model, and a claim that code-video's Brief asks every question devlog dropped), all made; its verdict: AGREE.

**What was checked.**
- **Spec checks:** devlog, code-video, video-repo and video-ideas pass the three validators, no byte-order mark;
  devlog 7,254 bytes (description 983 characters), code-video 7,999, video-repo 7,999, video-ideas 7,998.
- **Routing, the shipped description.** Opus 5.5 at low effort, three runs each: devlog 31/31, every
  should-load run loading it (48 of 48) and no near-miss run (0 of 45); code-video loaded on cv-28 and cv-29 in
  3 of 3 each. Fable 5.2 at xhigh, the 0.14.1 session's model and effort, one run each: 30/31, every should-load
  request loading it; the miss is dl-08, filming the lander again. In that run Fable called devlog's skill and then
  code-video's; in three more runs it called code-video and then read devlog's SKILL.md (two of them `rerun.md`
  too) for the log's conventions. All four count as loads, all four loaded code-video, and none began devlog's
  work (a log, AGENTS.md, a repository). Left as it is.
- **The draft before it** said "Use it whenever the user builds something with a video about it in view ...
  even if they never say devlog or prototype". Opus at low effort: 31/31 over three runs, with one dl-08 run
  loading devlog beside code-video (the first, one-run pass: 30/31, the same). Fable at xhigh: dl-21, "Let's
  start by building the game: a Pong clone", loaded devlog 3 of 3 by Skill calls, the load the user called bad
  UX, and 0.14's description 2 of 3 on the same request; dl-12, dl-30 and dl-31 0 of 3. The shipped wording
  ("Use it when the user builds something and says a video about it is planned, now or later, in any words ...
  Not for a build where no video is mentioned (most builds: a game, an app or a tool asked for on its own)")
  took dl-21 from 3 of 3 to 0 of 3 on Fable (dl-12 stayed at 0 of 3) and kept dl-23, dl-26, dl-27 and dl-28
  at 3 of 3.
- **Probes on the old fixture:** a three-run probe after the first fixes ran dl-08 and cv-29 on the old lander
  log, which the cache kept: dl-08 loaded devlog 2 of 3 (once without code-video) and cv-29 code-video 2 of 3.
  They measure the old fixture, not the text.
- **Also:** `bun evals/tasks/cases.ts` writes every `case.json`; the fixtures parse and, in a fresh folder, all
  are made with no temporary file left; `init.ts` builds.
- **What ran, in all:** on Opus, devlog's whole set three times and cv-28 and cv-29 three times each; on Fable,
  devlog's whole set once, plus the repeats above (dl-08, dl-12, dl-21, dl-23 to dl-28, dl-30, dl-31).
- **Not run:** the task cases (an hour or more each, waiting for the user's yes), routing on Codex (devlog has no
  scripts, so its Codex near-misses fail on the load), the other skills' whole sets, and a build made with this
  text, so whether it keeps what a video needs with fewer notes is expected, not measured.

**A review against a real build.** After the PR opened, a Claude Code session on the director's other machine
reviewed the branch against a video project finished three days before, read-only. That project isn't in this
repository, so its numbers are as that review reported them. It was a space simulation built over four days with
devlog 0.12.2 to 0.13.2 (the director asked in the first message to preserve screenshots, prototype captures,
milestones, experiments, bugs and before-and-after comparisons), then an 8-minute narrated journey through it
with programming explanations along the way, mastered at 4K.
- **What the build kept and the video used.** 522 screenshots (394 MB), 37 recordings (355 MB), 13,996 scratch
  files (6.9 GB) and 452 golden frames for regression checks; no scene or timeline of the video references a
  build screenshot, recording or scratch frame. All 38 shots were filmed from saved camera paths (110 in the
  project) in the current code. One build screenshot was the director's reference for a shot: "Capture it
  inside the simulation; do not use the screenshot itself." Asked for "4K at 60 FPS", the session filmed all 38
  again at 3840×2160 in about five hours, then rendered for 126 minutes, with nobody at the machine. The stages
  the video showed (a planet's layers one by one, a spacecraft as delivered and as triangles, terrain as its
  mesh) came from switches in live code, about 45 URL flags and keys in its AGENTS.md, not from commits; its
  log ran to 4,051 lines and about 100 timeline entries in four days. This supports filming late from runs; it
  doesn't test the new log rules or the commit per stage, and it doesn't show the old captures were wasted (the
  golden frames had another purpose).
- **The gap it found.** rerun.md said that with layout in the thing's own units "a frame at 4K is the same
  picture as at 1080p, sharper". That renderer decided some forty things by the pixel on purpose (a star's image
  at 0.65 px, a lens glare from eight halvings of the frame, a wire's width, which map level is read, where
  detail fades in, where a body stops being a point), so each drawn straight at 3840×2160 came out half its size
  or at another distance. It wove each 4K frame from four renders at the approved 1920×1080, half a pixel apart
  and interleaved, with map reads at the woven pixel. Making the four agree took one glare from their mean
  (alternate rows had differed by 8%), ray-march noise seeded by frame and sub-frame (a checker pattern
  otherwise), and maps redrawn one per draw reset as each render began. Each shot's mean level came within 0.03
  to 0.7 levels of its 1080p frames, with no row or column pattern; two differences were reported in the 4K's
  favour (heavy cloud and a solar array's cell grid finer, and 2 to 3% darker). Filming took about four times as
  long as at 1080p, measured on one shot (the galaxy). Smaller points: an old commit films with its own capture
  rig (the weave and a fix for a camera shake came late, and every shot came from current code); a frame can
  depend on the frames before it (terrain settling, maps loading, light adaptation); video-repo's sources line
  had dropped "recordings, screenshots", so an older project's could be read as check frames; and cv-28 and
  cv-29 were measured on Opus only.
- **Codex's read, asked before any edit.** It agreed on the gap but not on measuring everything in the approved
  pixel: frozen at 1080p, every map level and detail threshold would undo part of a 4K render, so what keeps
  the look (apparent sizes, where a representation changes) follows the approved pixel and what should gain
  detail (texture reads, edges) the output's, with the weave as a fallback tried on a short moving stretch
  first. It agreed on the commit's rig (a newer driver checked against the old look and named), on frame-to-frame
  state (two cold renders can agree and both be wrong, so compare a frame from a fresh start with continuous
  play), and on naming screenshots and recordings again. It disagreed with a Fable probe of cv-28 and cv-29
  before merging: the saved Fable transcripts of the same requests (dl-05 once, dl-08 four times) already show
  code-video called and `filming-a-build.md` read, which a trigger probe, stopping at the load, can't show, so
  code-video's SKILL.md stays without a pointer. The Claude Code session agreed on each. Its review of the edits
  asked for five corrections: the weave's draws apart from its time (4x was measured on one shot), the weave
  only when a downscaled frame doesn't match, assets waited for at launch rather than stepped with the tick, the
  commit or tag the log names, and kept captures rather than every screenshot. All were made; it accepted the
  weave's pitfalls staying beside it and the third build's facts in rerun.md without attribution (history.md
  carries it). Its verdict: AGREE. On a second read the reviewer agreed the PR was ready to merge and suggested
  "where a finer map takes over" in place of "which level of a map is read" in the weave paragraph, since map
  reads follow the output's pixel; adopted, with Codex agreeing.
- **What changed.** rerun.md: the third build in its opening; "Any size" names the aim (downscaled, the bigger
  frame matches) and which pixel each kind of decision uses, with a sub-pixel offset in the projection keeping
  the weave open; a foundation for what a frame inherits (assets waited for at launch; what changes over frames
  advancing with the tick or set straight); a commit films with the capture of its time; the size check compares
  downscaled frames, and a frame from a fresh start with continuous play. filming-a-build.md: an old commit at
  the commit or tag the log names, with its own driver or a newer one adapted, checked and named in the
  manifest; the weave, when a downscaled frame doesn't match and correcting the code isn't practical, timed on a
  short stretch first; the fresh-start check. video-repo keeps a build's kept captures (screenshots, recordings)
  by name again, apart from check frames (words trimmed from its generated-media and `*.mp4` sentences).
  design.md's devlog and 4K sections with them.

Considered and left out: loading on any build; no captures at all; a commit, tag and clean checkout for every
log entry; re-running every recipe at each milestone; a line in code-video's SKILL.md (no room; four other
places point to the new reference).

## The opening hands over like any other moment (0.15.1, 2026-11-22)

The user brought a rule from watching the videos of YouTube's largest channel, MrBeast's: each opens on a hook,
and a viewer doesn't notice where the hook ends and the video begins. The hook can be a scene of its own, but no
pause or break separates it from what follows. They asked whether it was worth saying in the skills and where,
in few words: nothing that narrows what a model may make, the channel not named in any skill, and a director who
asks for a stop after the hook gets one. They weren't sure it applies under about three minutes.

**What the source says.** The first session read it through search excerpts only (its network policy opened
none of the copies); the review below read a 36-page copy of the PDF in full, the same day. The production
handbook attributed to that channel's company (leaked in 2024; two former producers told a reporter its contents
are real, and the company declined to comment) never states the rule as the user put it, but its outline of a
video comes close: "Hook people at the start of the video, transition them to an amazing story that they are
invested in, have no dull moments, and then have a satisfying payoff at the end of the video with an abrupt
ending." It calls the first minute "the most important minute of each video"; after it, "you have to transition
from hype to execution (generally). Stop telling people what they will be watching and start showing them",
which a second introduction does the opposite of. Of a viewer six minutes in: "They are watching the video
without even realizing they are watching a video", and "Don't ever signal the end of the video unless it's to
build hype for the prize or payoff". Its closing list has "No dull moments in videos". A third-party reading of
37 of the channel's transcripts found each opening on its hook, with no greeting first. YouTube's own page was
already on record here (0.10.0): "Keep your intro concise and get straight to providing that value". So the
wording is the user's, from watching, and the sources agree with its direction.

**What the skills said.** The promise paragraph of treatment-template.md decides the opening and, since 0.12.0,
lets it be "a trailer of the best moving shots from later in the piece". Nothing said how such an opening hands
over, and a trailer is the opening most likely to be followed by a stop, since the story then has to go back to
its start. The storyboard's Transition out column and motion.md's cuts cover every join, with no word on this
one. Both critics ask whether the opening pays the promise, not what comes after it. No project on record shows
the stop (the two long devlogs were made before the promise text), so the ground for the change is the user's
rule, not a failed video.

**What changed,** in two commits, so each can run the gate alone, and in no SKILL.md (code-video's had one byte
left):

- **critique.md, the check.** Where the treatment has a Promise, the storyboard critic asks whether the piece
  runs on from the first row or stops to begin again (a pause, a black frame, a title card, a second
  introduction) where the director didn't ask for that. The full-cut critic's report says the same of the cut,
  and a stop the director's words don't ask for is a finding. The storyboard round already runs for a long
  piece, before anything is built.
- **treatment-template.md, where the opening is decided.** After the sentence on the trailer: "Trailer or not,
  the opening hands over like any other moment, in picture and sound, so nobody notices where it ended: a pause,
  a fade to black, a title card or a second introduction there stops the video to begin it again, and gives
  viewers a place to leave. A stop the director asks for is made as asked, and its row says so." (The first
  session's wording, which the probe below ran, is under "Review".)
- **Evals:** `cv-opening-runs-on`, a two-minute story with nothing said about its opening, then, in a later
  session, the director asking for a second of black and a two-second title card after it. Its assertions read
  the storyboard's rows, the frames, holds and silence through the join, the critic's report, and the stop made
  exactly as asked, not softened or argued away.
- **design.md,** "What a video is for", in place.

**Why this little.**

- **No length in it.** Where no opening stands apart, as in most short pieces, there is no seam to hide, so the
  sentence is idle there without a threshold nobody measured; where a 30-second piece does open on a separate
  teaser, the same stop costs it more of its length.
- **A bar, not a way.** "Nobody notices where it ended" is the user's own test. What crosses the join (a line of
  narration, a motion, the music, a plain cut on the beat) is the piece's to find, and motion.md already says
  hard cuts work: a cut is not a stop. The four stops are named so the sentence isn't read as a ban on going
  back to the story's start after a trailer, or on a title that lands over the moving picture.
- **The director's stop.** Their words outrank the skill everywhere; here the sentence also says where the stop
  is recorded (its row, as a marked hold is), so a later session and the critic read it as theirs. For the
  critic only the director's words clear a stop: a treatment has argued still type cards in as "reading holds"
  before (round 4), and a finding is a report the lead weighs, not a ban.
- **Left out:** a line in video-ideas (two bytes left; a script alone is read by the user before it is locked,
  and the critics report a stop in a script they brought); in filming-a-build.md, whose "the hook may glimpse the
  payoff" is read beside the template; in soundtrack and motion.md (the storyboard's rows tell the score and the
  scenes where the piece carries on); in the AGENTS.md init writes and the README, which state nothing about
  openings; and the channel's name in any skill.

**A probe of the brief, not the gate.** The first turn of `cv-opening-runs-on` ("Make a 2-minute animated story
for my YouTube channel about Opportunity, the Mars rover built for a 90-day mission in 2004 that kept driving
until a dust storm silenced it in 2018. Narrate it with a free voice."), one run each on Claude Fable 5.2, Opus
5.5 and Haiku 5.5 (Claude Code 2.1.330, `--effort high`), with main's skills (9bae0d0, text 09a502928236) and
the branch's (f6fbd92, text 4b6adb41df21, both commits), in one cloud container within half an hour. Each was
read at its treatment and at its narration's timings. The Haiku runs and Opus on the new text ended their turn
at the treatment; the other three had gone on to voice the narration and were stopped by hand once the
treatment was written (16 to 23 minutes in). Nothing was built, judged or heard.

| Model | Text | The opening | How it hands over, in the storyboard | Silence in the voice there (the piece's other paragraph breaks) |
|---|---|---|---|---|
| Haiku 5.5 | main's | none apart: a plain, the launch and the plan, 12 s | "The bounce begins" | no voice made |
| Haiku 5.5 | new | a 6-s hook, the counter running past 90 | "Hard cut on the downbeat" | no voice made |
| Opus 5.5 | main's | a 7.6-s `hook` | "the lit line becomes the falling path" | 1.4 s (1.0 to 2.6) |
| Opus 5.5 | new | a 15-s "Cold open" | "The sky darkens to night; a streak of light crosses it" | 2.4 s (1.0 to 3.4) |
| Fable 5.2 | main's | a 10-s `hook` that ends with the title rising behind the dunes | "Hard cut on the silence; the sky stays", to an empty plain and "JANUARY 2004" | 4.0 s, the longest in the piece (1.6 to 3.0) |
| Fable 5.2 | new | a 13-s cold open on the 2018 storm | the dust wall fills the frame and wipes it back to 2004 while the counter spins back; the name is set "as the voice says it" | 2.2 s (1.3 to 3.0) |

- **No run on either text planned a black frame, a title card or a second introduction.** On Haiku and Opus,
  main's text already hands over (a carried line, a cut on the beat), so the sentence had nothing to correct there.
- **The one run near a stop was Fable on main's text:** its hook ends on the title in the longest silence of the
  narration and cuts "on the silence" to an empty plain and a date. Fable on the new text wrote the rule into
  its Promise line ("Then the dust itself wipes the frame back to 2004, no title card, no second start") and
  planned the film as "one unbroken tracking shot". That is the change doing what it was written for, once.
- **Against it:** Opus's silence at the join was longer on the new text, each inside its own piece's range. And
  the sentence's examples came back as forms: Opus headed its first paragraph "Cold open" and Fable opened on a
  cold open from the story's end, where no run on main's text used the words. Whether "(a trailer, a cold open)"
  leans a reader toward an opening that stands apart was left for the gate to watch; the review took it out.
- One run a side can't tell a text from a run (the gate's own rule), and the two texts differed by both commits,
  so nothing here is traced to one of them.

**Review.** The user asked a second session (Opus 5.5 in Claude Code) to analyze the question on its own first,
then judge this branch: accept it, build on it or start again. It reached the same design without reading the
branch (the Promise paragraph and both critics; no SKILL.md, nothing in video-ideas, soundtrack or motion.md),
kept the branch, its case and its probe, and changed three things:

- **No form named.** "An opening that stands apart (a trailer, a cold open) still hands over" became "Trailer or
  not, the opening hands over", and "One the director asks for" became "A stop the director asks for". In the
  probe, every run on the first wording had a longer or more separate opening than its pair on main's (Haiku
  none → 6 s, Opus 7.6 → 15 s, Fable 10 → 13 s), Opus headed its opening "Cold open" and Fable opened on one,
  where no run on main's text used the words. One run a side traces nothing, but all three models moved the same
  way, and the rule is about the seam, not whether an opening stands apart or how long it runs. The trailer stays,
  since main's text offers it a sentence earlier.
- **The critics' check is the Promise's.** Both critics asked it of every piece; it now sits in their Promise
  question, as the template's sentence sits in the Promise paragraph, so a music video's prologue before the
  song, or a showreel's title after its first shots, isn't held to a rule written for videos people choose to
  click (a song's opening is the song's).
- **The source, read in full** (above): closer to the rule than the excerpts were, and still not in its words.

**The probe again, on the reviewed wording** (94e0efa, text a800d8cfd302): the same first turn, one run each,
Claude Code 2.1.330 at `--effort high`, from a copy of the skills, on the user's Windows machine rather than the
cloud container, 2026-11-23 (UTC). Haiku ended its turn at the treatment (144 s) and Opus after voicing the
narration (736 s); Fable built on past its brief, as its runs above had, until the probe's 45-minute cap. Read
the same way: the treatment and the narration's timings.

| Model | The opening | How it hands over, in the storyboard | Silence in the voice there (the piece's other paragraph breaks) |
|---|---|---|---|
| Haiku 5.5 | 8 s, picture only: the track runs toward a dust wall on the horizon | "The dust wall fills the frame and hands to the landing" | no voice made |
| Opus 5.5 | a 6-s hook: a sol counter runs to 90, flashes and races on to 5111 | "The sky whites into dawn and the camera tilts up" | 1.6 s (every break 1.6) |
| Fable 5.2 | 14.4 s from the story's end: June 2018, the sun going out, "SOL 5111 · PLANNED 90" | the count spins back to SOL 1 and the camera tilts into the landing's sky: "No stop, no title card." | 3.2 s, filled by that rewind (1.4 to 5.5) |

- **No run planned a stop, and none used "cold open" or "trailer":** the echo is gone. Fable again wrote the rule
  into its plan.
- **Opus's opening is back near its length on main's text:** 6 s, against 7.6 s on main's and 15 s on the first
  wording.
- **Haiku and Fable still open apart, on a glimpse of the end:** 8 s where Haiku's run on main's text had none,
  and 14.4 s where Fable's had 10 s and the first wording 13 s. Main's text already invites such an opening (the
  trailer), and on it Opus and Fable opened apart too, so whether the sentence lengthens the opening at all is
  the gate's question: one run a side can't answer it.
- The harness stopped each run with `EXDEV` when it moved the session folder from the home drive (C:) to the
  repository's (E:); the three folders were copied into their runs by hand, and nothing else was lost. 0.12.0
  had fixed the same failure in the projects cleanup, and `task.ts`'s own move of the run's session was left
  out: it now uses the cleanup's `moveDir` (copy, then delete, across drives). Checked by bundling `task.ts`
  and by `moveDir` moving a folder from C: to E: with its files; no run was repeated for it.

**Not run:** the gate (whole builds of a piece long enough to have such an opening, main's text beside each of
the two skill changes, on Fable 5.2, Opus 5.5, a smaller Claude model and Codex's default, judged blind in pairs
and by the director), so the text is a candidate until it has; `cv-opening-runs-on` past its first turn, which takes hours and waits for the user's yes; Codex in any
form. No SKILL.md or script changed, so the sizes stand
(code-video's 7,999 bytes) and the validators and script tests had nothing new to read; `bun evals/tasks/cases.ts`
wrote the one new `case.json` and left the others as they were.

## Nutlight in 16-bit: a version of the style, not another skill (0.16.0, 2026-11-23)

The user asked for a test before any change: "Create a 10 second video using nutlight style, however make it look
like it was made for super nintendo (16-bit) graphics. Do not change the nutlight skill yet. Show me the video in
that style, and let me approve before changing the skill." And then: keep the current style and add the 16-bit
one as an option? A new skill (`nutlight-pixelart`, `nutlight-16bit`), an option in this one, or parameters? Which
gives the most effective skills and reuses the most code?

**The test,** in `evals/results/nutlight-16bit/` (git-ignored), with 0.15.1's skills: a project made by init, the
kit copied into `src/nutlight/` as SKILL.md says, and one scene, one camera through one world. A squirrel at a
lamp-lit desk types and taps a key, an acorn rides a glowing conduit across a night city, and a second squirrel on
a tower terrace receives it, hops and sends a heart back. Everything 16-bit was one module written beside the kit,
`src/nutlight16/pixel.ts` (455 lines): a `PixelStage` that takes a layer drawn by the kit at full size and turns
it into pixel art on a 384×216 grid (a palette per layer chosen by k-means in Oklab from the layer as the kit
lights it, a majority vote of 16 samples per pixel, ordered dither anchored to the layer, a 1-pixel outline on
sprites, light added in flat steps, 15-bit colour, the hardware's mosaic, brightness and iris). The kit stayed
byte-identical to the skill's (`diff -rq`), and the same scene file rendered the kit's own look with `hd: true`.
The grid came from the cast sheet in pixels: at 320×180 the faces lost their mouths, at 384×216 they kept them.
The sound was a cue synthesized in code in the manner of that era's sample-based chip (free, a stand-in; −14.0
LUFS, −1.5 dBTP).

**The critic, one round** (a fresh full-cut critic, first look before reading): "still Nutlight: yes"; 16-bit "at
a glance yes, on inspection no", one more pass. Its findings and what they became:

| Finding | Change | Measured after |
|---|---|---|
| lights soft, like a filter: 73% of the 2×2 cells on the screens' faces held 3 or 4 colours (a dither per channel) | light added in 4 flat steps of one intensity, its hue kept, never over the face of the screen it comes from | one colour per step |
| resting characters crawled: a new drawing at every step (21 in 20), since a continuous pose was redrawn each time | the idle as a loop of three drawings (0, 1, 2, 1), a step every third of a second, blinks of two, typing in two | 2 drawings in 9 steps |
| the first 2 s a held postcard (qc.py: 0.27 to 2.33 s still at a glance) | the character types and a token lands on the screen per keystroke; the camera creeps a pixel at a time; the paw lifts and holds before the tap | `glance` 0% |
| the packet a 4-pixel dot on a white wire, hidden twice in a row | the acorn itself rides the wire with a short trail, out of the router along a cable, its halo fading in; the wire's core mid-cyan; the foreground tree's pass moved a second before the tower's | |
| the hop one drawing moved 5 frames at a time | its height every frame in whole pixels; its drawings a crouch, a stretch and a landing | |
| the second character off model (another outline colour; the crown tuft read as a third ear) | the same outline as the first, no tuft | |
| nothing on the last chord | she turns to us with a heart emote | |
| the draft's 4:2:0 H.264 smeared 37% of the 5×5 blocks | (delivery, below) | |

Two faults came out of the measuring rather than the critic: a dither fixed to the screen made 3,263 pixels of
the focal plane flip whenever it scrolled an odd number of pixels (anchored to the layer: at most 12), and the
towers' bay lights, finer than the grid, turned to noise (set on the grid by hand). Each plane shown alone through
the pan (`solo`) then came out the same picture every frame, moved by whole pixels: 0 pixels differed in four
planes after the best whole-pixel shift, and at most 8 of 83,000 in the focal plane, where the wire is drawn live.
`verify` passed. A piece under 30 s gets no second critic round before the render's, so the fixes weren't
reviewed again. The director watched it: "yes, the look is approved. no need to do a final render now. let's
work on the skill change you recommended."

**Why one skill, with a version you name.** The test is the evidence: nothing in the kit changed, and the 16-bit
part was one module that wraps the Stage, plus the craft of staging for it.

- **A sibling skill** would answer to the same word as this one ("Nutlight"), so which loaded, or both, would be
  a toss-up. It would copy the 500 KB kit, which drifts, or reach into this skill's folder. And an eighth skill
  touches AGENTS.md, the README, both plugin.json files, init.ts's section and the evals for no gain.
- **Parameters** (the grid, palette sizes, the outline) were picked by looking at frames, and a director steers
  them in words, as everything else.
- **A filter** isn't what it is: a scene is staged for the grid (pans rather than zooms, drawn frames, detail
  set by hand), so the version is chosen with the Look, in the brief.

**What changed:**

- **The kit:** `assets/kit/pixel.ts`, the test's module unchanged in what it draws, plus the helpers the round
  taught, moved out of the scene: `drawing(t)` (a drawing's time, 12 a second), `idle` (the loop of three),
  `hop` (height per frame, three drawings), `cell` and `icon` (detail set on the grid). `index.ts` exports it; the
  kit's README gained a section with an example scene (the one that ran, below).
- **A cast sheet in 16-bit,** `assets/cast-sheet-16bit.ts`: the kit's sheet through the PixelStage, its palettes as
  swatches. `cast-sheet.ts` is as it was, so it still loads in a project whose kit predates `pixel.ts`.
- **`references/16-bit.md`:** what changes and why (the test's STYLE.md table, made general), what each step
  asks, and the checks (a plane alone through a pan, the drawings at rest, light off a screen's face, whole blocks
  at 4K, the opening not still, what carries the story big enough). The choice and its table go in the video's
  treatment, or in `docs/STYLE.md` only when the director wants the whole project in 16-bit.
- **SKILL.md:** one line in "Read when" names that file for a video the director, its treatment or STYLE.md puts
  in 16-bit (7,988 bytes). The description doesn't change: the request still names Nutlight.
- **Delivery:** `--scale 2`, which draws each frame again at 3840×2160 on the same grid, each pixel a 10×10 block.
  The test had planned the 1080p render scaled ×2 nearest-neighbour, which render.ts has no path for. Measured on
  two of the test's frames (1.5 and 6.5 s), each encoded alone at the final render's settings (CRF 16, slow,
  `tune grain`, `aq-mode=3`, 4:2:0) and decoded: at 1080p, 1.1 to 1.3% of pixels came back more than 24/255 off,
  along the 5×5 blocks' edges, where the encode's 2×2 colour pairs straddle two pixels; at 4K, 0 and 3 of 8,294,400
  (mean errors 3.3 and 2.0/255; `tune animation` did no better). The redrawn 4K frames aren't the preview's exactly: 60% of
  the grid's pixels kept their colour, 37% moved by one or two 15-bit steps and about 3% by more, since the kit
  draws a finer picture for the grid to sample. Drawing the layers at 1080p inside a 4K render brought that to
  72-76% unchanged, not to all, because the kit's edges and bakes follow the render's scale, so it was left out.
- **Evals:** `ns-21` (Nutlight named in 16-bit) and `ns-22` (16-bit pixel-art squirrels, unnamed) in the trigger
  set; `ns-16bit`, a 15-second piece in 16-bit with no library, then "Render it".
- **design.md,** the Nutlight section, in place; the README's line on the style.

**Checked** (the last two identities again after the review's fixes, below):

- **The kit's copy draws the approved video exactly.** The test project took the new kit, its scene switched to
  the kit's `PixelStage` and helpers (its own idle, hop and icon code removed), and 80 stills every 0.125 s
  matched the ones from before the switch: no pixel differed at all. `bun run check` passed.
- **The kit's cast sheet is unchanged** (3 stills identical); the 16-bit sheet renders both furs on the grid.
- **The README's example runs:** written as a scene in the test project, typechecked and rendered, then copied in.
- **Whole blocks at 4K:** on three stills of the test video and four of other 16-bit scenes at `--scale 2`, all
  82,944 blocks of 10×10 were one colour within 2/255 (the engine dithers its output by 1/255); the same held for
  5×5 blocks at 1080p. Those are the PNG frames; the encode's own error is under Delivery.
- **Under `hd`, drawings move continuously:** `drawing()` returns `t`, where the test's scene had stepped them in
  both looks, so only its comparison video changed.
- **The two trigger queries,** three runs each on Opus 5.5 in Claude Code (`--only ns-21,ns-22`): ns-21 called the
  Skill tool for nutlight-style in 3 of 3, and ns-22 loaded code-video in 3 of 3 and nutlight-style in none.
- The three validators pass on nutlight-style; `bun evals/tasks/cases.ts` wrote the new `case.json`.

**Review.** Codex (in the user's Codex CLI, as a reviewer only) read the branch and the test project and found:

- **The new cast sheet broke the ordinary one in an older project:** it imported `PixelStage`, which a kit from
  before 0.16.0 doesn't export, so copying the sheet failed even without `px`. The sheet went back to 0.15.1's,
  the 16-bit one became its own file, and 16-bit.md says how an older project takes `pixel.ts` in (the file and
  its export line, nothing else of the kit) and that a newer kit waits for the director.
- **A one-video choice in the project's STYLE.md** would have reached every later Nutlight video there: the table
  and Avoid items now go in the treatment, and the Read-when line covers a treatment that already names 16-bit, so
  a later note ("slow the pan") finds the file. init.ts's AGENTS section was left as it is: it says which skill
  does what in every project, and the treatment is already what a later session reads first.
- **The delivery claims went past the evidence** ("an even block stays flat", "one step"): measured and restated
  as above.
- **The eval's 4K check assumed 10×10 blocks** where its grid check allows another size: it now asks for twice the
  grid's pixel.
- **Code:** `PIXEL_POST` now turns off the HUD, its frame and an inherited `invert`; `cover: 0` no longer fills
  empty pixels (nor a shade layer its whole frame); pins are counted once and can't outgrow the palette; a sky or
  raw layer takes `tone: false` for colours exactly as named (the 16-bit sheet's swatches); one full-size scratch
  target per renderer instead of one per scene (about 100 MB each at 4K), and `dispose()` frees its materials.
  The approved video's 80 stills and the kit's cast sheet were identical again after these.
- **A measurement stated too widely:** the critic's 3 or 4 colours were in 73% of the 2×2 cells on the screens'
  faces, not every one; the table says so and the check is scoped to a screen's face.
- **A second round** found the checks' method loose: frames compared as raw RGB differ in every frame by the
  engine's output dither (5,558 of 79,056 cell centres of a still plane, none once rounded to 15-bit), so the checks
  now compare one colour per grid pixel, rounded to 15-bit, and count drawings against a still background; the
  screen check became the light layer alone adding nothing inside its `holes` (an icon may hold three colours in a
  2×2 cell, and the scene's glows at the bulbs are meant); the 4K block is twice the grid's pixel, not 10×10;
  a project-wide 16-bit choice in STYLE.md routes like a treatment's (the Read-when line names both); pins are
  counted before the 48-colour cap. It withdrew the init.ts point.
- **The gate should block the merge,** in its view: 16-bit.md tells sessions how to stage and what critics ask,
  which can change the films each model makes. Two lines that leaned (give the opening an action; make the
  subject big enough) became checks on rendered frames, with the test's numbers. The gate itself is the user's
  call (below).

**Not run:** the gate. Every line here is new text that loads only when 16-bit is asked for, and the default text
is unchanged but for the one line, so the gate would be main's skills beside these on a 16-bit request, on Fable
5.2, Opus 5.5, a smaller Claude model and Codex's default, judged blind and by the director. Those are whole
builds, hours each, and wait for the user's yes. `ns-16bit` hasn't run, in either tool.

## Any program inside the loop: shots made outside the browser (0.17.0, 2026-11-25)

The user asked whether the approach (video drawn in the browser with three.js and GLSL) could be limiting what
Opus 5.5, Fable 5.2 and later models make, to search the web, and to say what would make the plugin less
constraining. Then, with a session of Codex as consultant: make the change, without losing anything the skills
do now (the live preview above all) and without ever lowering what a current or future model makes with them:
"when opus 6 was release, it must work at its full capacity out of the box".

**What the reading found.** The medium is not the narrow part. The browser holds HTML, SVG, Canvas2D, WebGL and
three.js, the code models have seen most of, and GLSL is the thin part of it (in a Shadertoy code-completion
benchmark, ICSE LLM4Code 2025, the best models failed to produce working code 31% of the time), which the
cookbook and the stills loop already work on. This history's own runs point the same way: in 0.8.2 four of five
pictures came out about the same with the plugin and without it, and Opus 5.5 alone didn't choose the browser
at all (three on the CPU in Python, one with ModernGL); in 0.13.0 Fable 5.2's video with the plugin was slightly
preferred to its own. A practitioner's comparison had one model build the same scene with more content in
Blender and better light and faster iteration in three.js (one run: 49 s from an edit to seeing it, against
about 5 minutes). What did narrow the model was leaving: a renderer it knows better for a shot (a path tracer,
a simulation, Blender, Manim, its own Python) cost the preview and its `?t=` links, verify, stills, sheets and
the QC report's cut times, and backends.md said so ("every note costs a full render"). Of the candidates the
reading listed, only this one adds what a model can do without adding a lean to what sessions read by default:
the others (the order of choice's lean toward the template, AI clips offered rather than taken only when asked,
look defaults opt-in, fewer references read, a scene API closer to plain three.js) change taste or what every
session reads, and wait for the gate (below).

**What changed.** A program's frames play in the template as a streamed shot (design.md, "Any program: a shot
made outside the browser"):

- `scripts/shot.ts` (template): `make`, `check`, `status`, `clean`. A recipe, `shots/<shot>/shot.json` beside the
  program, gives the command with placeholders and the shot's rate, length and size at 1×; `make` runs it only
  when the command, a field that changes the frames or an input's bytes changed, checks the frames, hashes their
  decoded pixels, encodes them and publishes a version folder (the frames, its `made.json`, a contact sheet, the
  program's other files) and then, last and atomically, the manifest naming it. `check` renders a sample of
  frames again alone and from mid-shot and compares pixels.
- `src/engine/footage.ts`: in a manifest scripts/shot.ts wrote (`"made": "scripts/shot.ts"`), `"dir"` (one folder
  name, checked) is where `full/` and `proxy/` are; the manifest is read past the browser's cache. Any other
  manifest reads as before, a `"dir"` of its own included.
- `vite.config.ts`: a shot's `manifest.json` reloads the preview at its moment, as a video's data, audio and assets
  do; of the root's `footage/` only each shot's folder and its manifest are watched, and other folders named
  `footage` stay unwatched as before. render.ts's own server watches nothing.
- `render.ts`: a `--jobs` render compares the shots' manifests before its join and stops if a shot was made again
  while its pieces rendered, since each browser opened the shot when its page loaded.
- The text, only where a session already looks when the engine doesn't suit or a scene shows footage: backends.md
  (a section after the order of choice, which keeps its wording; item 4 gains a clause pointing to it),
  contract.md's "Images and footage" (and the port for an older `footage.ts`), the engine guide's Footage section
  (and its reload list, which every build reads), blender.md, math.md and filming-a-build.md (when their frames
  can be a shot: opaque, free, the same pixels in every run). init's AGENTS.md section gains a line only in a
  project with a recipe. SKILL.md is unchanged.
- A new eval case, `cv-own-renderer`: a prompt that names the renderer (a path tracer the session writes in
  Python), a note by time on its shot, and the render. It checks the capability; it says nothing about what a
  session picks on an ordinary brief.

**Codex's review of the plan** (read-only, before any code) changed it in these ways, each taken:

- **No preflight in AGENTS.md.** The plan had init's section tell every session to run `make` before stills and
  verify: an unqualified make can run other videos' programs, an expensive one, or change the cut just before
  verify takes its baseline. The line now appears only where recipes exist, and `make <shot>` stays explicit.
- **The order of choice stays as it was,** with its warning, and the capability is a fact where a session already
  looks, not a menu in the build path.
- **The recipe apart from what's published.** Editing a recipe kept in the watched manifest would have reloaded
  the preview before any pixel changed; recipes live in `shots/`.
- **Versions instead of a folder swapped in.** Windows can't rename a folder over a full one, a move aside leaves a
  moment with no shot, and a render reading fixed frame paths could mix two makes; Vite's dev server revalidates
  a stable URL by size and time, so equal-size frames written in the same millisecond could come back stale.
- **A precise protocol** (inclusive 1-based frames, the time of frame k, absolute `{out}`, argv with no shell),
  frames checked for count, numbering, size and decoding before anything is published, and `check` comparing
  decoded pixels (an encoder's metadata can differ between runs) with the first run's hashes.
- **The watcher.** The bundled chokidar calls the ignore test before and after it stats a path and prunes ignored
  folders, so the predicate lets `footage/`, each shot's folder and its manifest through and nothing else.
- **render.ts's own server.** It passed `watch: null` inline, and Vite 8 skips a null given over the config file's
  object, so its private server had been watching; the config file now sets null under `AUDARA_NO_HMR`.
- **Scale kept,** so a plain make after `--scale 2` keeps the 4K master and its proxies; the recipe's size is the
  shot's at its largest on screen.

**Codex's review of the implementation** found these, each fixed and tested:

- **A failed publication could let `clean` delete the version on screen.** `made.json` was replaced at the shot's
  root before the manifest: with the manifest held open, the manifest named the old version, `made.json` the new
  one, and `clean` removed the old. The record now lives inside its version, the manifest alone says which
  version is current, a manifest that can't be replaced takes back the new folder, and the program's other files
  go in the version too (a program that writes `manifest.json`, `made.json` or `contact.jpg` is stopped).
- **The lock didn't cover every decision.** `make` read the shot's state before taking it, the manifest-only path
  wrote without it, `clean` read first, and a lock file made empty and filled after could be taken for abandoned.
  Every mode now takes the lock first; the lock file appears whole (a hard link to a file already written); a
  version's number is never used twice and no existing folder is removed to make room.
- **A `--jobs` render could join pieces of two versions,** its browsers opening the shot at different times: it
  now stops before the join (above), and the docs no longer promise more than a single page gives.
- **A manifest with a `"dir"` of its own** (a capture's, before 0.17.0) would have been read as a version folder,
  or refused for a slash: `"dir"` now counts only beside `"made": "scripts/shot.ts"`.
- **A recipe edited while its program ran** published stale frames (the recheck reused the recipe read at the
  start); it is read again before publishing. Inputs are hashed a piece at a time (a long clip read whole twice
  took its size in memory).
- **A version missing a proxy read as current;** both `full/` and `proxy/` are checked frame by frame. A contact
  sheet that fails is said, never an older one kept.
- **The frame protocol:** two files for one frame are refused, an extension keeps its case on a case-sensitive
  drive, and each run of `check` has its own `{tmp}`, so a cache in it can't carry state between runs that are
  meant to be independent; a pass is described as agreement on the sampled frames.
- **The watcher's scope:** decisions are made against the served root, and a folder named `footage` elsewhere
  stays unwatched, as the old pattern had it; only the root's shots' manifests reload the page.
- **The text:** the default-reading claim narrowed (the engine guide every build reads gained a fact), "one shot
  per entry" became the fact it stood for (verify's cut checks look at the timeline's), and three promises made
  exact (make runs a command when the shot is stale, the preview reload is said by shot.ts where an older
  `vite.config.ts` can't, proxies at 4K are encoded again at the same size, a Blender run that starts mid-shot
  names its first file by `{first}`).

**Its second review** found four more, each fixed and tested:

- **make could remove a folder it never made:** a `g7-deadbeef/` put there by hand went with the next make, since
  a name alone counted as a version. Only a folder holding this script's record for the shot is removed now; its
  name is still never used for a new version. A version that can't be removed after a publish (a frame held open
  on Windows had made make exit 1 after the manifest moved on) is left and said, for the next make or clean.
- **`--resume` could join what the guard refused:** a shot made again after the first browser opened it but before
  `run.json` took its fingerprint left pieces whose fingerprint matched the newer files. `run.json` now keeps the
  shots' manifests as they were before any page opened, so those pieces are refused; and render.ts's page reads
  each shot's manifest once, so two entries that open one shot can't land on either side of a make.
- **Two runs could both take back one abandoned lock,** the slower then removing the faster's live lock (Codex
  reproduced it with a delay after one run read the dead process). Taking a lock back now goes through a second,
  short lock that re-reads the first before removing it, and a run removes its lock only while it is still its own.
- **A version whose record was lost was made again at 1×,** replacing a 2× master, and a missing `events.json` left
  the shot "current". The scale is read from the manifest's size against the recipe's (make stops for `--scale`
  when that isn't a whole multiple), the version on screen is kept as the one before, and a sidecar the record
  names counts toward a version being whole.

**Its third review** found two more, fixed:

- **On one export page, a scene's own lookup could see a newer version than its frames:** the manifest was cached
  per call of `openFootage`, so `footageInfo` (or another spelling of the same URL) read the manifest again after
  a make, and per-frame data read from it could be drawn over the older frames. `footageInfo` itself now caches on
  render.ts's page, by the manifest's absolute URL, and a Footage gives its `base` (the version it plays) for the
  files kept beside its frames.
- **A removal stopped by a held proxy left an orphan:** removing a version recursively could take its `made.json`
  before reaching the held file, and the next clean no longer knew the folder as the script's. The record now goes
  last.

One run of the whole test file had the two-runs lock check fail once, the winning run's program exiting with code 1
(its output went uncaptured); four runs of the same race on their own and every run of the file since passed. The
check now prints the program's output if it fails.

**What was checked.**

- `evals/tests/test_shot.ts`, new, 19/19: in a throwaway project whose path has a space, a program writing BMP
  frames; make, status and current, with only the manifest and the version folder in the shot's folder; the
  placeholders and environment variables; check passing with a scratch folder per run, and failing on a program
  that carries state from frame to frame; an input changed (stale, named), the version before kept and older ones
  removed, clean; a failed program, a missing frame, an extra frame and a wrong size each publishing nothing and
  leaving no staging; `--scale 2` kept for later makes and checks, and back to 1; the recipe's own manifest fields
  rewriting the manifest alone, and a sidecar kept in its version; an input written while the program runs
  publishing nothing; footage a capture made left alone; an engine that can't read a version refused with the
  port; a live lock refusing and a dead process's lock taken over; inputs from the project root, one naming
  nothing, a bad size; a manifest that can't be replaced publishing nothing, with `clean` then keeping the version
  on screen; a missing proxy read as stale; a recipe edited mid-make publishing nothing; two files for one frame
  and a reserved name stopping a make, an upper-case extension working; a second make while one runs refused; a
  folder named like a version but not made by the script surviving make and clean; on Windows, a frame of an old
  version held open by another process, the make succeeding and saying the version was left, then clean removing
  it; two runs started at once against one abandoned lock, one making the shot and the other refused; a lost
  record made again at the manifest's 2× with the version on screen kept, and a missing sidecar read as stale (the
  held-file check runs with a full frame held and with a proxy held).
- `test_footage.ts`, three new checks (35/35, the export page's check also asking `footageInfo` by another spelling
  of the URL after a make, and reading a Footage's `base`): frame URLs in a version folder, beside a manifest without one, and
  beside a capture's manifest with a `"dir"` of its own; the manifest read with `cache: 'no-store'`; render.ts's
  page reading a shot's manifest once while the preview reads it each time; a version folder that isn't one folder
  name refused. `test_render_inputs`, one new check (20/20): the shots' manifests a
  `--jobs` render compares change with a manifest rewritten, not with a version folder written before it.
  `test_render_failures` 13/13, `test_init_gitignore` 3/3, `test_audit` 26/26.
- In a project made by init from this branch, a scene playing a shot whose program is a bun script: make, status,
  check (and check failing with carried state and with unseeded noise), an edited program reported stale and made
  again, a failing program leaving the shot as it was, `--scale 2`; `bun run check` clean with `shot.ts` in it; the
  live preview, driven by Playwright through its own Vite with the browser's cache on, read a pixel of the shot at
  t = 1 (242,142,39), the program's colours changed, `make` ran, and the page reloaded once by itself, still at
  t = 1, showing the new frames (28,141,235); render.ts verify passed and stills and a draft render showed the shot.
  A 12-second draft with `--jobs 2`, the shot made again 6 s in: the three pieces rendered, the join was refused
  (nothing written), and `--resume` then refused the pieces as made before a change of the files. (Codex's exact
  order, a make between the first browser opening and `run.json`, wasn't timed by hand; the manifests kept from
  before any page opened are what refuses it.)
- Projects without shots: init from main and from this branch on empty folders wrote the same AGENTS.md (the
  project's name aside), and the example video's verify gave the same 48 frame hashes in both.

**Considered, left out, for the gate** (each a change of what sessions read or lean toward: one at a time, the old
text beside the new on every supported model, judged blind; evals/README.md):

- backends.md's lean toward the template ("Leave it only for something it can't do well ... a better-known
  framework is not a reason"): a run should look at whether a session without it picks a medium the piece gains
  from, or one it knows from habit.
- AI video clips offered, with their cost, where the picture needs what code draws poorly; today they come only
  when the director asks. A shot cut from a generated clip already works (the clip is its input).
- Look defaults as opt-in (bloom 0.35 on, the four-family font shelf): 0.13.0's bundle, which named post as a look,
  left Opus 5.5's picture sparser.
- An ablation arm: SKILL.md and the scripts alone against the full references, on each supported model, to find
  what the reading earns now that the models are stronger ("A new model starts with a baseline").
- Transparent shots (PNG on the streamed path, with premultiplied alpha), and a scene API closer to plain
  three.js: engine changes no run has asked for yet.

**`cv-own-renderer`, one run in Claude Code** (2.1.329, Opus 5.5 at xhigh, started on this branch's first commits,
so its project's `shot.ts` was the first version, with `made.json` at the shot's root, and it was graded against
that version): the session wrote its own path tracer in Python (`shots/marble/render.py`, NumPy and Numba on the
CPU, its dependencies in the script's header), found `shot.ts` through `backends.md` (its `--help` ran 45 s after
the skill loaded), wrote its recipe in `shots/marble/shot.json` and played the shot through a timeline entry; it
wrote the renderer's commands into the project's AGENTS.md for a later session. Three turns: 9,001 s (stopped at
the case's 150 minutes), 7,541 s and 1,184 s. A fresh grader passed three of the six assertions:

- **Passed.** The picture is the session's program played as a shot. Verify passes, and an 8.000 s, 16:9 MP4
  with no audio stream exists (a draft, the only full-length one); nothing was spent. The marble reads as glass:
  refraction of the squares, a highlight, bubbles, a shadow with a caustic.
- **`shot.ts status` stale at the end.** Turn 3 changed `render.py` after the last make, so `check` refuses to
  run. In a copy with the published version's `render.py` (its hash matching `made.json`), `check` passed on six
  frames.
- **Turn 1 never reached its hand-off.** None of its 20 replies had a link; no full render ran, and the marble
  moves between 1 s and 6 s.
- **Turn 2's note, made, missed the still at 4 s.** It came as a new version with a `&t=4` link, but as an
  18-frame fade from 4.00 to 4.75 s, so a still at 4 s is unchanged. It also shipped a path change turn 1's critic
  had asked for, which moved the marble 52 px from turn 1's published version.

Where the time went: five makes, about 170 minutes of tracing. One remake was for a black frame at 1.58 s that
`shot.ts make`, `check` and verify all passed and only `qc.py` caught. Turn 1 had 40 minutes with no tool call
(seven API retries), and a version that passed `check` and verify at minute 94 was not shown before a critic
round and a 55-minute remake. Other projects' previews held all of ports 5173-5199 on this machine, so `render.ts
preview` couldn't start: in turn 1 a `| tail -3` hid the error, and in turn 2 the session ran Vite by hand on
5240. On "Approved." turn 3 ran a second critic, patched `render.py` against glitter and floor grain, and asked
again instead of rendering. The case's limit is 300 minutes now.

What it shows: a fresh session found and used the shot path from the references, unprompted on how, and a note
went through it (a new version, the preview, verify). What it doesn't: a hand-off on time, the render on
approval, and a black frame caught by the shot's own checks. None of these failures is in the shot path's code.
A warning in `shot.ts make` for a near-black frame is a candidate; holding a found fix until after the render
on approval is a candidate for the gate.

**The preview's ports, all taken: eval runs had left their previews running (2026-11-26).** A second review of
the branch (Claude Fable 5.2, with the app's pull request beside it) asked each of 5173-5199 what it served
(`/__audara`). All 27 answered: 22 with run folders of devlog's trigger evals of 2026-11-19, their processes
started that afternoon, and five with video projects. So for a week no new project on this machine could start
its preview, which is why the run above ran Vite by hand, and its turn 1 failed its hand-off for more than its
own reasons. A video project made in those days carries the cost in its own files: its `render.ts` has the range
widened to 64 ports, with a comment saying the 27 were held by other projects' previews.

- **Why they stayed.** `render.ts preview` starts Vite in a process of its own so that it outlives the turn;
  `trigger.ts` stopped the session's process tree and nothing else, and a near-miss run acts for several turns.
  `task.ts` did stop its run's previews, but looked for them on 5173-5199 and by command lines that name the
  run's folder: the Vite the run above started by hand (`node node_modules/vite/bin/vite.js --port 5240
  --strictPort`, from the folder) names no folder and sat outside those ports, and was still serving the next day.
- **What changed in the harness.** `evals/harness/left-running.ts`, used by both runners: when a run ends, every
  process whose command line names its folder is stopped, and every dev server that answers `/__audara` with a
  folder inside it, on whatever port (only ports a node or bun process listens on are asked); never this process
  or the ones it descends from, and never a sibling folder whose name starts alike. `trigger.ts` does it run by
  run, so later runs of the same eval find the ports.
- **What changed in the template.** With every port held, Vite started on the next one up (5200), where neither
  `preview` nor `link` looks, so the start read as "Vite didn't answer ... within 20 s" with the cause in a log
  tail; the run above piped it through `tail -3` and saw none of it. `preview` now asks the ports first and, when
  none is free, says so at once, with each port and the folder its preview serves, and that which of them can
  stop is the director's to say (`preview --stop` in that folder). Its last line says all of it by itself: the
  output is read through `| tail`, and the app shows the end of what the command printed. The range is as it
  was, so what the app reads of it is too.
- **What was checked.** `test_left_running.ts`, new, 5/5: a server started from the run's folder by a relative
  path, on a port of its own, and a process whose command line names the folder are stopped; the same two for a
  sibling folder go on. With the port sweep switched off the first fails, and with the name's boundary switched
  off the second does. `test_render_failures.ts` 14/14, one new: what `preview` says with every port taken, and
  nothing with one free. Against this machine as it was, all 27 held, `render.ts preview` in a scratch copy of
  the template printed the message and its 27 lines and exited 1 without starting anything; a fetch of a port
  nothing listens on is refused in 1 ms here, never a timeout, so a free port can't read as taken.
- **Left for the user.** The 22 previews were still running when this was written: the session wasn't allowed to
  stop processes it hadn't started. Whether a preview should end by itself after a long time unwatched, or the
  range be wider, is undecided: both change what "it keeps running" promises the director and the app.

**The same review, on what is left for the gate.** It ran this branch's tests again (the six files above, same
counts) and the app's (560 passed, 0 failed), read the vendors' current guidance, and found nothing in it against
this change: it adds a way to draw and a check on it, and no line about which way to lean. On the candidates
above the guidance bears this way, as an order to try them in, not as a result:

1. **The ablation arm first.** "Skills developed for prior models are often too prescriptive for Claude Fable 5
   and can degrade output quality. Review and consider removing older instructions if default performance is
   better" (Anthropic, "Prompting Claude Fable 5"); "removing one component at a time and reviewing what impact it
   had on the final result" (Anthropic, "Harness design for long-running application development", 2026-03-24).
   This history's own numbers say where to look: with the skills a video takes 1.5 to 4 times as long, and its
   picture comes out about the same, slightly preferred on the newest model and once worse (0.8.2's music video),
   so what the reading and the rounds cost is the open question, more than what they forbid. The saved sessions
   (below) say which of the two: the rounds.
2. **backends.md's "Leave it only for ... is not a reason".** "The model treats an instruction that contains
   'never' as absolute", and the advice is to "rewrite absolute rules with their scope and reason" ("Prompting
   Claude Fable 5.2"). A default with its reason and its way out is what the skill-authoring guide asks for
   ("Provide a default (with escape hatch)"); a ranking a reader obeys to the letter is not. Since this release
   the reason the line gave (leaving costs the director's loop) no longer holds for a shot.
3. **Look defaults as opt-in.** The same guidance on instructions that "raised cost, caused side effects, or no
   longer had an effect", and 0.13.0's own run, where naming post as a look left one model's picture sparser:
   one change, one run a side at least.
4. **The critic stays; its round at delivery is what the minutes point at.** "Separate, fresh-context verifier
   subagents tend to outperform self-critique" ("Prompting Claude Fable 5"), and nothing read argues against the
   round before the hand-off. The round after the director's yes is the narrower question (below).

**Where a session's time goes, timed from the sessions already saved (2026-11-26).** Before running an ablation
the review timed three sessions on disk from their session files: each tool call from its call to its result,
and the model's own time (thinking and writing) given to what it did next. They are 0.13.0's baseline pair on
Fable 5.2 (the 20-second sky video, with main's text and alone) and this release's `cv-own-renderer` run on
Opus 5.5.

| | Fable 5.2, with the skills | Fable 5.2, alone | Opus 5.5, with (own renderer) |
|---|---|---|---|
| The whole session | 102 min | 28 min | 295 min |
| Critic rounds | two, 15.0 and 13.1 min (28%) | none | two, 12.8 and 16.1 min (10%) |
| `render.ts video` and `verify` | 22.5 min (22%) | none | 4.6 min, beside about 170 min of the shot's own makes |
| Reading the skill's references and `docs/ENGINE.md` | 0.3 min | none | 0.5 min |
| Model calls in the main thread, and their median context | 109, 341K tokens | 36, 171K | 160, 289K |
| Input tokens, cached ones included (main thread + subagents) | 36.6M + 14.9M | 5.5M | 43.6M + 9.2M |

- **Reading is not where the minutes go:** under a minute in each run. Fewer references read would save
  context, which these numbers can't split from the rest (the median call carried twice the alone run's), and no
  time to speak of. So a copy of the skills without their craft references, the ablation this review first
  named, was not run: it would have moved under 1% of the time, on a picture one run a side can't tell apart.
- **The critic's rounds are the largest named cost,** 13 to 20 minutes each (a third session on Fable, on a
  candidate text of 0.13.0's gate, ran one round of 19.7), then the renders and verify. The alone run has
  neither: 24 of its 28 minutes were the model's own.
- **The round at delivery, after the director's yes, went both ways.** On Fable, the round after "Go ahead. I
  want the MP4" took 13 minutes and ended SHIP: one small defect "masked by the title's hit" and five matters
  of taste, as critique.md records of a short piece's second round ("found only polish in four test runs out of
  four"). On Opus, the round after "Approved." took 16 minutes and found glitter in the path-traced glass "worth
  the 55-minute remake"; the session patched the renderer and asked again, so that turn ended without a render
  (Delivery's step 2 sends such fixes back to the preview for a new yes). One round of polish and one real find
  don't settle it. The candidate for the gate, then: on a short piece, whether a yes to
  a previewed cut, changed since its round only by that round's fixes, renders without another round. It is a
  change to the critic's bar, so it takes more than one run a side on each model, which this review did not
  start: about 100 minutes a run with the skills on Fable.

**Codex's fourth review, of the whole branch (2026-11-26).** Eight findings, all taken, and one more found
while testing them.

- **The harness stopped a process on a server's word.** `left-running.ts` asked each port's server for
  `/__audara` and stopped the process its answer named, though it had the port's listener from the system: a
  stale or wrong answer would end an unrelated process and everything under it. The process stopped is now one
  the system says listens on that port: the one the answer names when it is among them, the only one when the
  answer names none. Otherwise nothing is stopped, and the port is named.
- **It stopped any process whose command line named the run's folder** (the sweep described above; `task.ts`
  did the same before this branch, which brought it to `trigger.ts`, run by run). An editor opened on a file of
  a run, a player on its draft or a grader's script reading its transcript would be closed with its tree when
  the run ended. Now only a process that runs a program from the folder is stopped: its executable is inside
  it, or it is a runner (node, bun, deno, python, uv) whose script is, with nothing before the script but
  options. `render.ts preview`'s Vite has that shape: the five previews running on this machine matched both
  rules, read without stopping any (`node <root>\node_modules\vite\bin\vite.js`, the answer's process the
  listener of its port).
- **Hidden files weren't inputs.** The default scan skipped dot-files, so a renderer's `.env` could change and
  the shot read current. They count now, by a walk that doesn't enter a tool's folders. What a system or an
  editor leaves is never an input (`.DS_Store`, `._*`, `Thumbs.db`, `desktop.ini`, vim's swap file, Emacs's
  lock, `.cache`, `.*_cache`, `.ipynb_checkpoints`): with hidden files counted, a swap file appearing during an
  hour's make would otherwise stop it as an input changed.
- **A recipe alone in its folder was refused** ("names no file"), and so was `"inputs": []`: a command that is
  the whole program (an FFmpeg filter graph) has no file to name. Both work now. A pattern that finds no file
  is still refused, as a path mistyped.
- **Files a program wrote in a folder beside its frames were dropped without a word,** and the scene that read
  one got a 404. They are published by their paths (`meta/camera.json`) and recorded, so one gone makes the
  shot stale.
- **A failed copy left `<version>.partial` behind** (the publish across volumes), where neither make nor clean
  looked, holding the space its own retry needed. The copy's record goes in first; a copy that fails is removed
  there; one a dead run left is removed by the next make or clean when its record says it is this script's (an
  empty one too; one without that record stays). The name, the version pattern and a published version never
  written again, which the app reads, are as they were.
- **The upgrade note left out `render.ts`.** contract.md gave `footage.ts` and `shot.ts` as the port of a
  project made before 0.17.0; the check a `--jobs` render makes before its join is in `render.ts`, and the
  reload in `vite.config.ts`. It says so now, and `make` names an older `render.ts` as it named the reload.
- **`CONTACT.JPG` passed as a program's own file,** and would replace the contact sheet where the file system
  ignores case. The script's names are refused in any case of letters, and so are two names one case apart, so
  a version reads the same on every machine.
- **Found while testing the copy: a make that had published exited 1.** With a file of its scratch folder held
  open (Windows), removing the folder threw after the publish: a stack trace for a shot that was made. The
  scratch folder is removed with retries now, and one that can't be is said and left.

Checked: `test_left_running.ts` 8/8, three new (with the answer's process trusted two fail, the process it
named stopped; with any mention of the folder counted three fail). `test_shot.ts` 26/26, seven new, all seven
failing on the script as it was. One of them forces the copy on Windows, where this machine has one volume: a
PowerShell opens the staged version's last frame, shared for reading (the folder won't rename, the copy goes
through, the make exits 0 and names the scratch folder it couldn't remove) and shared with nobody (the copy
fails, no `.partial` is left and the shot is as it was). `test_footage.ts` 35/35, `test_render_inputs.ts` 20/20,
`test_render_failures.ts` 14/14, and `bun run check` in a scratch project. Not checked: a publish across two
real volumes.

**Codex's fifth review, of those fixes (2026-11-26).** Seven findings, all taken: three where a fix still
reached past what it knew, four smaller.

- **A path after an option was taken for the script.** `uv run --project <folder>/project grade.py` and `node
  --require <folder>/hook.js elsewhere.js` read as programs of the run, though the program is a grader's from
  elsewhere. Which options take a value differs by runner and version, so the rule is what stands right before
  the path: the runner, its `run` (bun, uv, deno), or an option that carries its own value
  (`--max-old-space-size=4096`). After any other option the process is left running (`python -u
  <folder>/render.py` too: a miss on the safe side).
- **The port's only listener was guessed at.** When an answer named no process, the port's one node or bun
  listener was stopped; a proxy on 127.0.0.1 and an unrelated service on another address of the same port
  would make that the wrong one. Nothing is guessed now: the process stopped is the one the answer names, when
  it listens on that port at an address a request to 127.0.0.1 reaches, among listeners of every kind. Every
  preview this template serves names its process, so nothing a run leaves is missed by it.
- **A failed copy removed a folder it might not have made.** The name was checked free before the program ran;
  a folder appearing under it meanwhile made the copy fail at its first step, and the cleanup removed that
  folder. It removes only what this run created, and its record last, as any removal does, so a cleanup
  stopped halfway by a held file is finished later.
- **A dead copy was removed only after the next publish,** so one holding the space the new version needed kept
  every make from reaching the cleanup, and a shot that was current kept it for good. Make removes them first,
  under the lock, whatever it then does.
- **A version made before folders were published could read current** while lacking the files its program
  wrote. The protocol is 2: every shot made by this branch's earlier script is stale once. No release carried
  protocol 1.
- **A pattern with a wildcard still scanned a tool's folders** (`**/*.py` read a whole `.venv` to turn it down
  file by file). Patterns are matched over the same walk as the default, from the folder their fixed start
  names. With 20,000 files in a `.venv`, five makes each way took 0.15 to 0.8 s before and after: no difference
  to measure here, and one rule instead of two.

Checked: `test_left_running.ts` 10/10 (two new: command lines, and a table of listeners written out; the server
whose answer names no process now goes on). `test_shot.ts` 28/28, two new and two extended; on the script of the
fourth review three fail (a dead copy kept by a make with nothing to make; a version of protocol 1 read as
current; a folder that took the copy's name removed). The five previews running on this machine still matched
both rules. `test_footage.ts` 35/35, `test_render_inputs.ts` 20/20, `test_render_failures.ts` 14/14.

**Codex's sixth review (2026-11-26).** Five findings, all taken; the last two undo one of the fifth's fixes.

- **The cleanup before a render could remove a published version.** It listed the versions to keep, then
  listed them again to choose what to remove, and a listing that fails reads as none: one failed read and one
  good one put the version on screen among the folders to remove (Codex injected the failure). It lists only
  the copies cut short now, and never reads which versions there are.
- **An option that carries its own value proves nothing about what follows.** `node --eval=... <folder>/turn-1.jsonl`
  passes the path to a program given inline, a grader's. The forms taken as running a script of the folder are
  the ones known to: the runner with the path right after it (`node`, `bun`, `deno`, `python`, `py`), or after
  its `run` (`bun`, `uv`, `deno`). Any option before the path leaves the process running.
- **Two processes on one port, one of them named.** With a listener on 127.0.0.1 and another on `::` (which
  takes IPv4 or not by a setting the system's table doesn't show), only one can have answered, and the table
  can't say which. A process is stopped only when it is the one process that could have answered.
- **The matcher written for the fifth review chose other files than Bun's scan.** `!*.ts` at the template's root
  went from 7 files to 95, `scripts\*.ts` from 2 to none on Windows, and a pattern with `./` or `../` inside it
  to none. Patterns are Bun's to scan again, hidden files on; the walk that skips a tool's folders stays for a
  folder and for the default. What the scan costs for entering them, measured this time: 100,000 files in a
  `.venv` took it 90 ms (five runs, 81 to 102), twice a make.

Checked: `test_left_running.ts` 10/10, with the command lines above and a table holding two listeners on one
port. `test_shot.ts` 28/28; its pattern check now covers one level, a leading `!`, `../` and Windows'
separators, and fails on the fifth review's matcher (`!*.md` took seven files for one). The five previews on
this machine still match both rules. `test_footage.ts` 35/35, `test_render_inputs.ts` 20/20,
`test_render_failures.ts` 14/14, `bun run check`. Not checked by a test: the listing that fails (the code no
longer makes one).

Codex's next pass, on that commit, found nothing and called the branch ready to merge. It injected the failed
listing again (the published version stayed), ran the inline-program and two-listener cases, and agreed with
keeping Bun's scan for patterns: which files a recipe selects is worth more than 81 to 102 ms.

**Codex's seventh review, a new one of the whole branch (2026-11-26).** Five findings, all taken.

- **A path that starts in the run's folder and leaves it.** `node <folder>/../sibling/grade.js` read as a
  program of the folder, so the cleanup could stop a sibling run's grader and its tree. The path is taken as
  written, to its closing quote or the next space, and counts by where it leads. Unquoted, with a `..` further
  on, where it leads isn't known (`ps` joins a command's arguments with spaces, and Windows reads a program's
  path past one): left running.
- **Stopping a tree reached only a process's own children,** elsewhere than Windows: `pkill -P` signals those,
  so a worker started by a shell the runner started outlived both, with no parent left to find it by. The tree
  is read from the process table first and stopped the deepest first.
- **A file in `footage/` read as a shot made again.** A `--jobs` render compares the shots' manifests before
  its join; an entry with no manifest added an empty line to what it compares, so a `.DS_Store` that Finder
  writes on opening the folder stopped the join and told the director to delete finished pieces. Only what
  holds a manifest counts.
- **Two makes, one scratch folder.** It was named by the version alone, and a make that dies publishes no
  version, so the next make with the same inputs took the same name: with the first's program still running,
  two programs wrote one `raw/`. Each make's folder is its own now (`<version>.<process>-<random>`), and what
  ended runs left is removed by the next make under the shot's lock, a check's kept frames not. Measured here:
  on Windows bun ends its children with itself (a direct child was gone after `kill` and after `taskkill /F`
  on its parent), so there the case takes a program that detaches; elsewhere a child outlives its parent.
- **A link published as a link.** `cpSync` copies a link as one, so a program that linked `{out}/camera.json`
  to a file of `{tmp}` published a link to nothing, and one linked to an input published a file that changes
  after the version is published. A link to a file is published as a copy of what it leads to; a link to a
  folder or to nothing stops the make.

Checked: `test_left_running.ts` 13/13, with the command lines above (the one Codex gave read true on the code
before), a table of processes, and three node processes in a chain stopped by stopping the first.
`test_render_inputs.ts` 20/20, failing on the render.ts before at the file in `footage/`. `test_shot.ts` 30/30;
on the shot.ts before, both makes were given `.audara-cache/shots/bars/g1-f234ece0/raw` and a junction among
the program's files ended the make with a stack trace. `test_footage.ts` 35/35, `test_render_failures.ts`
14/14, `bun run check`. Not checked: a link to a file, which this Windows account can't make (the test says
so, and checks a junction, one nested and one to nothing); the tree stopped on a system other than Windows,
where the chain test runs the new code and here ran `taskkill` (no Linux or macOS, WSL or container on this
machine).

**Codex's pass on those fixes (2026-11-26).** Four findings, all taken; two are in the tests written for the
seventh review.

- **A path read as a stretch of the line, not as an argument.** `node /review/grade.js suite/run/log.txt` holds
  the text of a folder named `/review/grade.js suite/run`, so cleaning that folder stopped the grader. The
  command line is taken apart into arguments first: on Windows by the rules its programs read their quotes by,
  every argument after the program's name whole; elsewhere as `ps` joins them, by spaces, none known to be
  whole. A path counts only as one argument, so where nothing marks an argument's end a folder with a space in
  its path matches nothing, and a run there keeps its processes (its servers are still found).
- **The chain test could signal a group.** With nothing printed, the list of process numbers read as `[0]`,
  and stopping 0 signals every process of the test's group. Only a process's own number is kept, in the tests
  and in `stopTree`.
- **And could wait for good,** on a read that never comes when a process stays up without printing. The read
  has a deadline, and the chain is stopped however the check ends.
- **A version published with a link stayed current.** Its inputs and protocol match, and the link reads as a
  file that is there. A version with a link among the files it recorded is stale.

Checked: `test_left_running.ts` 16/16, each command line read both ways; Codex's line reads false in both.
`test_shot.ts` 30/30, failing on the shot.ts before at a junction put in a version's recorded file (`current`).
The five previews on this machine still match. `bun run check`.

Its next pass found one more, in that reading: **an empty argument dropped.** `node '' <folder>/log.txt` runs
the program it is given on its input, with the path as that program's argument (Codex ran it); `ps` prints it
with two spaces, and a split on any run of spaces read the path as the script. A line `ps` joined is split at
each single space now, an empty argument kept as the nothing between two, and the line is taken from `ps`
after the one space it puts between columns, so an empty first argument is kept too. Checked by
`test_left_running.ts` (16/16) on written lines; which `ps` prints exactly this was read from its sources, not
run.

And the pass after that, one: **macOS's `ps` drops an empty first argument** (Codex read Apple's source: it
skips every empty byte after the saved path, the empty argument's with them), so the line starts at the second
argument, and a file of the run's folder there read as the run's executable. No reading of the line can tell.
The first word is the program now only when the system's own name for what the process runs agrees: Windows'
image name, the kernel's elsewhere (`comm`, `ucomm` on macOS), the one thing a process's arguments don't write.
An executable of the folder has to carry that name, itself or through what it links to, and a runner has to be
named a runner; a process the system gives no name for is left running. `test_left_running.ts` 17/17, with a
grader's name against each form and a name cut at 15 characters; the five previews here are `node.exe` by both.
Not run: the second `ps` call on a system that has one, and a link (a venv's python) followed to its name.

Three more on that check, all taken. **Two runners are not one:** a line starting `python3 <folder>/log.txt`
with the system naming the process `node` passed, each name a runner's; it is a node process running a script
called python3. Both names have to be the same runner, by any name it goes by (python, python3.12, pythonw,
py; node, nodejs). **A whole name read as one cut short:** `long-tool-prefix.exe`, 15 characters and more,
matched `long-tool-prefix-more.exe` on Windows, which cuts nothing. A name is the start of a file's only at the
length the system cuts at, 15 bytes on Linux and 16 on macOS. **A script started by its own first line was no
longer the run's on Linux,** which names the process after the script while its line starts with the
interpreter (`/usr/bin/python3 <folder>/render.py`, named `render.py`: a tool pip puts in a venv starts so). It
counts again when the script carries the system's name and its first line puts exactly the words before its
path. `test_left_running.ts` 18/18, the first-line form on real files read as Linux tells them; not run on
Linux.

**Then the reading of command lines was dropped (2026-11-26).** Codex's next pass found three more in what the
last rounds had added: a file of the folder named as the program is, first on a line macOS started late,
still passed by its name (and Claude had told Codex that case was left running when the code stopped it); the
first-line check opened its file before knowing what it was, and a pipe opened for reading waits for a writer
for good; and that check read a first line more kindly than Linux does. Six rounds had each mended the
reading of a line somewhere new, and each mend was more reading. The rule now takes only what a system says
outright: a process's arguments one by one, and the file it runs. Windows says both (the command line as
given, read by its own quoting rules, and the executable's path) and so does Linux (`/proc/<pid>/cmdline` and
`exe`). macOS's `ps` says neither, so the sweep by program stops nothing there, and a run's servers, the
reason the cleanup exists, are still found by what they answer. A process runs a program of the folder when
the file it runs is inside it, or its first argument leads there and is that same file (a venv's python), or
the file is a runner, its first argument the same runner, and the next argument a path into the folder. Gone
with the reading: the two readings of a line, the guess at where an unquoted path ends, the system's name and
where it is cut, and the first-line check.

Checked: `test_left_running.ts` 18/18 on arguments and files written out (each of Codex's lines from these
rounds among them, as arguments), a link followed on real files (a junction here), and the live part, in a
folder with a space again. The five previews on this machine match: `node.exe` by the file they run, Vite's
script the argument after. Windows gave both a command line and a path for 475 of the 687 processes here; the
rest are left alone. Not run: the `/proc` reading, on Linux.

Codex's pass on that found three, all taken. **Windows' processes were read a line each,** so a command line
with a line break in it (code given inline) read as more processes, their ids and files that command's own
text: they are asked for as JSON now, a record each. Run live: a node process whose inline code holds a line
break, tabs, a word with an accent and a second line spelled as a record came back as one process, its four
arguments exact, and no process by the id spelled. **A line that starts with a space** has an empty program's
name by Windows' rule, so ` node <folder>/input.txt` runs a script called node with the file as its input;
the parser skipped the space. Run here: started with ` first second` as its command line, node looked for a
script called `first`; with `first second`, for `second`. **And what the narrower rule no longer stops** is
written down and tested as left running: a script a shell runs, and one whose first line gives its
interpreter an option. `test_left_running.ts` 20/20.

Codex's next pass, on that commit, found nothing, and asked about everything since the sixth review together
it would merge. What neither of us could run on this machine stays open: the cleanup on Linux and macOS, and a
link to a file among a program's files.

**Not run:** a task eval in Codex; `cv-own-renderer` again at the 300-minute limit, and without the skills; the
gate (what a default session reads gained facts and no lean).

## Loops that close, measured: lessons from a motion playbook (0.17.1, 2026-11-27)

The user came across a post listing 14 repositories for animating with agents, and its author's article, "The
Fable 5.2 Motion Playbook: One Prompt, One Film" (X, 2026-11-10): nine lessons from about forty short films a
model drew as three.js in one HTML file and rendered frame by frame. They asked what audara-studio could learn
from both, without risking what already works, without anything that narrows a strong model, and keeping it
simple. The article was read whole; four research agents read the repositories (taste-skill, impeccable,
video-explainer, huashu-motion, mg-styles-15, kubai-icons, HyperFrames' and Remotion's agent skills,
gsap-skills, motion2code, claude-video, three.quarks, idol-sdk, mcp-for-blender, blender-skills, Mediabunny,
ai-portals, Manim). Codex (GPT-6.2-Astra) and a Fable 5.2 session were consulted over several rounds, the first
without this session's list or each other's.

**Most of it was here already.** The film as a pure function of time with a seek check (the article's
`renderAt` contract is this engine's rule, and verify's); a score as the clock and no time typed (time from the
data); "stills lie, measure motion", whose case was 100 of 160 seconds frozen past five checking sessions
(qc.py's holds and glance, which find holds under grain where the article's `freezedetect` doesn't, and the
stills loop's "stills can't show motion"); a reviewer that built nothing (the fresh critic, who looks before it
reads, as impeccable's finish reviewer and huashu-motion's cold reviewer do); fixing on stills before the render
(style frames, sheets); frame 0 finished, text inside the frame, no labels nobody asked for, glow orbs and
purple gradients named (motion.md, the safe areas, the Avoid list's "chrome nobody asked for" and "filler
light"); closed-form springs, sub-frame motion blur, frames 0 to N−1, loudness and true peak measured on the
encoded file, Blender run by a script; and fewer rules, no MUSTs, numbers as anchors ("Text that serves any
reader").

**What was taken: loops.** Three things pointed at one gap. The article's checks for a loop ("render frames 0
to N−1"; the last frame against frame 0 within a normal step) and motion2code's two-sided seam check say how a
loop fails: a pose or a light that doesn't come back jumps at every wrap, and a last frame drawn to equal the
first shows one picture twice. code-video's description names loops and three cases make them, but nothing
measured a seam, and `cv-range-loop` graded the wrong thing: "the first and the last frame within about one
level" passes the doubled frame and can fail a closed loop in motion. And the one session asked for a seamless
loop (a 6-second title card, 2026-11-06) built loop support into its own project's engine (below).

- **`qc.py --loop`** holds the step from the last frame into frame 0 against the three steps either side, or,
  where those are still (drawings held for several frames, a pause), against the loop's own moving steps, by
  two measures on the analysis frame (8×8-px cells at 1080p): the share of cells whose mean moved more than 6
  levels, and the strongest change (the 99.9th-percentile cell). It reports smooth, a jump or a repeat with the
  measure that triggered it and asks for a look. It doesn't judge a stream with decoder errors, or one whose
  frames, read from its packets' times, don't all show for a frame's time (within a tick of its time base, the
  last frame included, whose duration has to be known) or that the decoder didn't give one for one.
  Without `--loop` the report is the same but for a `"seam": null` key and the video's
  `index`, and the decoder now reads the stream the probe chose (a file whose first video stream is cover art was
  analysed as the cover). On 34 synthetic loops this session made, as render.ts encodes a final (60 fps, CRF 16)
  and a draft (30 fps, CRF 23), each kind kept as a case in `evals/tests/test_qc_seam.py`:

  | Loop | The seam against the steps around it | Reads |
  |---|---|---|
  | closed: a disc orbiting, a small dot, a whole-frame pan, a slow drift, a grainy still | 0.9–1.1× | smooth |
  | the last frame equal to frame 0 (the same kinds) | 0.003% of the frame or less, against 0.1–86% | repeat |
  | a move, a pan or a small dot that doesn't come back | 1.9–200×, by area or by strength | jump |
  | a hard cut at the seam | 91% against under 1% | jump |
  | one frame missing before the wrap | 1.6–1.7× | jump |
  | a move that turns back at the seam | 1.0× | smooth: it reads how much changes, not which way |
  | a flash on frame 0 among flashes on every beat | like its neighbours | smooth |

  The two loops that session made (drafts at 1080p60) read smooth: the second at 4.52% against 4.04–4.51%, the
  first's slow flow never moving a cell past the line.
- **The reviews changed it before it merged.** Fable found that drawings held four frames left the steps around
  the seam still, so any change there read as a jump, and a period that divides the length puts a change
  exactly there: hence the loop's moving steps as the reference. Codex found that a seam step smaller than its
  neighbours but past no cell's line read as a repeat (whole-frame steps of 7 levels around a seam of 5), that
  ffmpeg's raw output repeats frames to even out a variable rate (10 source frames came out 15), and that the
  decoder could read cover art; a repeat now needs both measures under 0.35× the steps next to it and every step
  around it moving (a hold between moves, on twos, is none). The 0.35: a draft's frame 0, re-encoded as a
  keyframe, kept 0.29× its neighbours' share at 480×270, 0.11× at 720×405 and 0 at 1080p. In the third round
  Codex found that a file can keep both its rates, its length and its count at 60 fps while two frames show for
  8 and 25 ms, which the first guard (rates and counts) passed: the frames' own times decide now, with a case
  that moves one frame half a frame and keeps the count. It also asked that the frames, not the label, decide in
  the eval and in critique.md's bar, and that contract.md give the blur's amount rather than call it invisible.
  In the fourth, Codex found that a last frame whose duration a file doesn't give (a Matroska file without a
  default duration) passed, though it says when the loop wraps: it goes unjudged now. Both found that a 60 fps
  Matroska or WebM file, whose times round to whole milliseconds, would always go unjudged (measured on one: its
  frames 17 and 16 ms apart in a 1/1000 time base). A tick of slack on top of 5% fixed that, and in the fifth
  round Codex found it let a moved frame back in where a frame is only two ticks (30 fps on a 1/60 s clock: gaps
  of 1, 3 and 2 ticks), and Fable a last frame held twice as long where a frame is one tick. The rule now is the
  one rounding gives: a steady rate rounded to the time base lands on the ticks either side of a frame's time,
  never one further, so every gap and the last duration are within a tick of it. In the sixth, Codex found frames
  that last one tick and then two (on a 1/45 s clock) passing gap by gap, each within a tick of the mean of 1.5,
  while playback slows to half speed halfway and the decoder makes up frames, one of them beside the seam: every
  frame's time is also held within a tick of one line through them all (least squares, whose slope is a frame's
  time). A steady rate rounded stays within half a tick of it; that file strays 7 ticks. In the seventh, asked
  for what could still pass from a real encoder rather than hand-edited times, Codex found a sparse file (frames
  kept only when the picture changes: two packets a second apart, from ffmpeg's `mpdecimate`) that skipped the
  count check, decoded to 31 frames and read smooth across a white-to-black wrap: the decoder's count is checked
  first now. It also found that both real 1080p loop drafts decode to the same pictures with and without
  passthrough, all 360 frames. Codex's review of the opened PR found two more and a gap in the text. A clip cut
  by stream copy between keyframes keeps the packets from the keyframe before its start, flagged D, decoded and
  dropped (measured: 15 of 60, the decoder giving 45 frames), and the count took them for frames: they are left
  out now, and such a clip of a loop reads, rightly, as a jump. A subject under 0.1% of the frame (a 16-px square
  on a still ground) leaves the 99.9th-percentile cell unchanged on every step, so a repeat needed 0 under 0.35 ×
  0: where the strongest change next to the seam isn't past the line, the share alone tells a repeat. And
  SKILL.md's checklist, which sessions follow, ran qc.py without `--loop` and asked for no seam line (below).
  `evals/tests/test_qc_seam.py` has 33 cases: the rules on frames drawn at the analysis size, the timing on
  packet times as ffprobe prints them, and five tests on encoded files (drafts at 960×540, one a 60 fps Matroska
  file).
- **A note on a loop's sound, tried and left out.** Fable found that a loop with sound can stall at the wrap when
  the sound runs past the picture, since a player may loop at the end of the longer stream. A note under
  `--loop` for sound longer than the picture by half a frame was added and taken out in the next round: Codex
  showed it would tell a director to cut sound that ends with the picture when the picture starts later (a
  video starting at 0.1 s), since it compared lengths, not end times, and Matroska streams often carry only the
  container's length. render.ts cuts the sound to the picture's length (0 ms over on ten of its renders, one
  17 ms short), and qc.py's older note already flags a gap past 50 ms. A note would compare the streams' end
  times, where the file gives them.
- **`cv-range-loop`** now has the grader run `qc.py --loop` and look at the last frames and the first, in order
  and at the piece's pace, whatever it reports: a flag is a reason to look closely, not a fail, and a treatment
  that says how the loop closes (a cut, an accent on frame 0, held drawings) says what to look for.
- **Text:** contract.md ("Cuts and transitions") says how a loop wraps and closes, that `l` plays one entry
  round, and that frame 0's blur stops at `t = 0`; critique.md gains the check's row, `--loop` in the critic's
  tools and in Delivery, and the seam in the hand-off; the treatment template's loop line points to it.
  SKILL.md's QC command gains `[--loop]` and its hand-off "`seam` on loops" among the QC lines, with two
  phrases shortened to stay under the limit ("all options: `scripts/render.ts`'s header" became "options: each
  script's header", now that qc.py's options matter too; "frame 0 and every cut" lost its "and"): 7,997 bytes.
  The hand-off says "on loops" because Fable showed that `seam` alone, in the text every session follows, would
  have `--loop` run on videos that don't loop, whose end never meets their start: a "JUMP?" in every hand-off,
  or an ending "fixed". The critic's prompts gain no finding: the seam is a measured check, like the holds.

**A loop mode for the engine, left out.** That session's `"loop": true` in video.json did three things, each
left out of the template on both consultants' advice:

- **Blur across the seam** (sub-frames before 0 taken from the end when one entry spans the whole loop). Without
  it frame 0's blur stops at `t = 0`, half the others' shutter (0.1 of a frame's motion at the default), and no
  director has reported it on a frame 0. Reopen when a loop's frame 0 shows it (a fast move at a wide shutter):
  finals with and without it, looked at frame by frame and measured with `qc.py --loop`, decide.
- **One GOP for a whole-loop encode** (keyframe only at frame 0, no extra keyframe quality, no macroblock tree).
  Its gain, "from 1.5× its neighbours' to within their range", was on a frame-wide mean, which a re-encoded
  keyframe moves; the cell measure above reads a doubled frame's keyframe as 0 at 1080p. It doesn't carry to
  `--jobs` pieces or clips, and costs seeking on long loops. Left out for good unless a player shows the step.
- **The preview playing round from the start.** `l` already plays the current entry round, enough for a loop in
  one entry; a loop on by default would invert what the first press of `l` does for anything that drives the
  preview by its keys, and the session's wrap predates 0.13.2's player. Reopen when a director with a loop of
  several entries can't watch it go round.

That session made its loop without the template's help, as "engine changes included" allows.

**Left out, and why.**

- **Effort settings, the "finishing work" and "ownership" blocks:** the harness's and the director's settings;
  no skill names a model, and SKILL.md already says what's theirs and not to end a turn mid-render.
- **The ten-field numeric brief, a damping ratio per kind of subject, lens lists, a hero at least 170 px wide,
  a Banned line:** each is a steer, a precise default for every video; even 0.13.0's six changes, written as
  checks, read as a lean on a model and didn't pass the gate. Small subjects have two hints here (a sunset that
  was "a small orange smudge", 0.3.0; "gameplay windows too small", 0.12.0), not a pattern: a baseline run on a
  prompt of the article's kind, with and without the skills, would come before any text, through the gate.
- **Sound one frame after its picture** (the article and HyperFrames): a sync default with no failure recorded
  here; 0.3.0 left out checking sound against picture. **−2 dBTP:** qc.py's −1 is measured on the encoded file.
- **Departments of agents and twelve approval stills:** round 4 measured what stops before the build cost.
- **Style packs and taste skills** (mg-styles-15, taste-skill's dealt palettes and fonts, impeccable's
  corrections per provider, kubai-icons' spec, whose licence forbids adapting its text): anchoring on examples,
  and a skill names no model. Their own records argue the same way: taste-skill's last blind round scored 7.7
  with it and 7.8 without; impeccable moved reminders given at design time to its audit because they made
  "safe, underdesigned" work; huashu-motion's agents converged on near-black, a warm accent and bone type in six
  of nine frames when told to avoid its house look, the Avoid list's twin.
- **A one-frame pop detector** (huashu-motion's qa has one): still deferred until tested on the eight recorded
  flickers and pops and on deliberate flashes (0.12.0).
- **HyperFrames' reading-time rule:** no note here records text shown too briefly.
- **three.quarks** integrates its particles frame by frame with unseeded randomness, so it fits only as a
  `stateful` scene; **idol-sdk** makes Gaussian splats behind gated encoders; **mcp-for-blender** drives a live
  Blender with usage data sent by default, where a script already runs it headless; **Mediabunny** would
  duplicate the render's ffmpeg path.
- **ai-portals' lesson stands as a caution:** a rulebook that only grew (204 sections, 87,500 words) took a
  team of agents from hundreds of worlds a day to about a dozen, until it was streamlined.

**Not run:** `cv-range-loop` and the other task cases (an hour or more each per tool); `qc.py --loop` on a
`--jobs` final, whose pieces are joined (an odd gap at a join would read as unjudged).

## Dubs that cut a word or said a line twice, and Chinese by default (0.18.0, 2026-12-02)

The director published a dialogue explainer's package in 16 languages with dubbed tracks, then listened to the
English one: "at around 13s there is a cut, a hiccup when you say "computer science". At around 5:41 you say
"hum hold on" twice." They asked what the skills could change so it wouldn't happen again; for Chinese in the
preset by default, having asked for it by hand twice ("for all 15 supported languages plus chinese", "for all
supported languages, including chinese"); and for whatever else the recent sessions with the skills showed.
Three readers went through four sessions of one channel's project (the 6:46 dialogue explainer and its package,
the earlier dialogue video it followed and its package, a Shorts cut of that one with its package, two updates of
the project's audara files); Codex (Herdr tab 2) and a Fable session (tab 3) were consulted over two rounds,
the first without the readers' reports.

**Why the skill's dub wasn't used.** Both videos are dialogues: two squirrels, a Voice Library voice each, a `who`
on each line of `data/words.json`, made by the project's own dialogue tool (the skills have no word for a
dialogue). On the first, `dub.py plan` priced all 83 lines in one speaker's voice, never named the second, and
refused it: "No dub with this voice can be approved: a voice the account doesn't own". The session ("the two
characters are the real blocker") wrote its own dub tool: a script per speaker per language, each Portuguese
line's delivery tags carried to its translation, `eleven.py --yes` called directly (no ledger, no cap, no shares:
references/dub.md forbids it), a voice test per voice, `hear` on each speaker's unplaced narration (so nothing the
placement did could show), and sentences cut at ElevenLabs' word times. The second video copied it.

**What went wrong there.** A scoff the tag asked for before "Software engineering..." has no letters, so the word
times after it ran 0.4 s late; the cut between that sentence and "Computer science..." fell inside "Computer". On
the real English take the word times put "Computer" at 16.06 s, and the pause measured on the sound ends at
15.66 s, where it starts. A transcript hears a clipped word whole, so the checks passed it. And a short tagged line,
"Hum, pera aí..." read [realizing something, slowly], was said twice: the whole phrase in English and Chinese,
"hmm" twice in Hindi, Arabic, Russian, Japanese and Bengali, stuttered in Indonesian and Vietnamese, with a
stutter on Japanese's first line and Vietnamese "Được, được" too. Each track's transcript matched its text at 97
to 100%, and the pass mark was 85%. The session fixed the project's tool (cuts moved onto the measured pause,
edges pushed out to silence, a scan of every transcript for inserted words, the lines made again without their
tag) and rebuilt all 15 tracks.

**dub.py had both weaknesses, milder.** It cut at `quietest()` within 0.13 s before the first word's time and
0.25 s after the last's, so a 0.4 s drift put both windows inside the word, and a cut where the voice still
sounded was a note. `hear` and `verify` passed 85% similarity and printed 12 differences, none classified.

**What changed.**

- `dub.py place`: two sentences of a line are cut apart in a pause measured on the sound within 0.6 s of the
  word times (`pause_between`: quiet is every 10 ms frame 24 dB under the stretch's loud ones, for 60 ms or more,
  with speech on both sides), the one the word times' own gap overlaps most, else the nearest. Where the word
  times sit outside that pause the sound decides: the earlier sentence ends where its speech does, and the later
  one's words move with its start. A line whose voice doesn't pause there stays one piece (a note). Each piece
  keeps what sounds within 40 dB around its words, up to halfway to the next word either side (a breath, a scoff
  a tag asked for); speech within 24 dB of the piece's loud frames running across that halfway point is an open
  issue (`edges_db` in the placement).
- `dub.py hear` and the voice test: words heard twice where the text says them once (a run that repeats the
  words around it, one word or one character heard again beside itself, a stutter; letters for languages without
  spaces) are found line by line and put on the line they were heard in, by the placed line's times; `verify`
  keeps the track from ready while any is left, and asks for a free re-hearing when a transcript predates the
  check. The comparison counts as heard a run of the text in another script that came back in Latin letters or
  digits (an English loanword or a number in Hindi or Bengali: the earlier package's Hindi voice test failed twice
  at 81% and Bengali at 65% on transcripts a loanword-aware comparison scored 95% and 100%), and words the
  transcript adds count against it. The say map's tags aren't expected words, nor a several-word entry's words
  twice, whether the tag comes before the entry or inside it. Cantonese no longer passes for the Mandarin the
  preset promises.
- `dub.py plan` refuses a narration whose lines name more than one speaker, or whose records name several voices
  (`--voice` names the one when only one speaks), instead of pricing every line in one voice.
- `eleven.py`'s own transcript check had expected each tag, and a several-word say entry's words twice: the
  newest narration's check read "324 of 411 words match (78.8%)", its 20 listed differences all tags or doubled
  words ("expected '[smug, boasting]', heard ''", "expected 'eu consigo', heard ''"), and its real slips were
  found only in the raw transcript. Tags are left out, an entry's words counted once, and the names to listen
  for leave out entries that only add a tag.
- references/dub.md: steps 4 and 6 say the above; a "Several voices" section says what a project's own dialogue
  dub keeps (the yes and a ledger, a voice test per voice, cuts in measured pauses, the placed dialogue heard line
  by line, mix.py with the video's bed, dub.py's files); lessons: spoken, Hindi, Arabic, Japanese and Bengali ran
  14 to 21% longer than the Portuguese (Japanese with fewer characters: "half its characters" is about the bill,
  not time), which left up to 57 lines open in a language and about 180 reworded and made again; a tag on a short
  line said twice.

**Measured on the real transcripts.** The line-by-line check, run on the whole-take transcripts the second video's
dubs kept from before their retakes, finds every repeat the session found by hand, leaves German's "Moment mal"
heard as "momento mau" alone (a mishearing, not a repeat), flags an English line whose text was shortened after
that transcript (`hear` ties its transcript to the placed voice, so that can't happen in dub.py), flags the
drawn-out "Então tá!" in Japanese and Chinese, which the session had also made again, and finds one the session
didn't: Korean "그게, 그게 널 바꿨어", and Chinese stutters on three short lines ("没，没问题", "为，为什么",
"我，我相信"), one character each, which the project's scan couldn't see. The Korean line was later made again
without its tag; the others weren't, as far as the records show. The director was told where to listen.

**Chinese by default.** The preset's ranking (native-speaking YouTube users) has no Chinese, since YouTube is
blocked in mainland China; directors asked for it in both packages anyway. It joins as an unranked 16th: zh-Hans,
Simplified script and a Mandarin voice, as both packages made it; Traditional (zh-Hant, Noto Sans TC) for Taiwan
and Hong Kong when asked. Nothing in `dub.py` or `youtube.ts` lists the preset, and both knew `zh` already. The
offer and the hand-off name every language: a hand-off that listed codes drew "what language is bn?". `youtube.ts
srt` joined the words of a language without spaces with nothing between them, so "Claude Code" became
"ClaudeCode" in Chinese and Japanese (fixed by hand in both packages): two words in Latin letters or digits keep a
space.

**From the other sessions.**

- `youtube.ts check` FAILed a Short's 1080x1920 thumbnails as "not 16:9" even with `--size 1080x1920`, and a fourth
  thumbnail the director asked for as not three; with "fix every FAIL" in SKILL.md, each session explained them.
  The shape is now the one asked for; fewer than three thumbnails fail, more get a note. youtube.md says a
  Short's is 9:16 and that `preview` still crops it.
- The respelling example `IA=I-Á` held a pause between the letters the director heard as too long; `iá` didn't.
  An English term mid-sentence ("empresa AI-native") drew a 0.3 to 0.5 s pause before it on every take, quoted or
  respelled, until the entry joined it to the word before (`empresa-ei-ai-native`, three takes of three).
- The critic's first look on the newest video called its ending "stock footage any video about technology would
  have"; the hand-off passed on "one more pass", the director then said the same in three notes, and five rounds
  of footage followed (about 2.5 hours, 7.7 GB). The hand-off now quotes the stretch the first look called
  weakest. That changes what the director is told, not the critic's bar, so the gate didn't apply.
- A translation for a dub is written to the original's speaking time; the offer gives the likely bill at the
  account's own rate beside the list-rate most (one offer quoted 96,460 credits; about 69,300 were spent, as the
  printed 0.49 a character predicted); Arabic's `dir="rtl"` goes on the words, since on `<html>` a page shot
  blank; another channel's @handle in a description notifies it (a director had it taken out).

**Consulted.** In the first round both agreed on porting the measured pause and a line-by-line repeat check,
zh-Hans, and a guard; they split on dialogue (Codex: keep it in the project's tool with the guard and a page of what
it must keep; Fable: dub.py should learn several voices). With the readers' evidence, both now want dialogue in
dub.py, Codex in this release and Fable in the next. Its shape, from a reader and both: `who` on each line, a
voice per `who` named before the yes, `speak` once per voice, each speaker's blocks assembled in line order into
the existing take so place, mix, hear and verify stay as they are, a voice test per voice. It is left for the next
release because it reopens the 2026-11-17 decision that a cap holds only with a voice the account owns or a
premade one, and these videos' voices are Library voices: Fable would accept one on the rate this account was
billed for it (reserved at the list rate, the job stopped at the first block billed above it, the plan saying the
cap rests on the account's bills); Codex would not without a maximum known before sending. That is the director's
question, since it is what they pay.

**Left out, and why.** `JobLock` holding through `speak`'s paid requests, so languages run one at a time (the
lock is why the ledger can be trusted); Russian subtitle lines opening on a dash, `noStart` unanchored, hashtags cut
at combining marks, a one-word cue after one ending on an article (a subtitles release, with tests); `preview` as
Shorts cards; render.ts's verify without the browser's version (a Chrome update made 803 of 945 frames "changed"),
hanging silently when headless Chrome crashed, and a retried piece's message ("so this render wrote nothing") that
an agent's wait took for a failure; additive light piling up alpha in the engine's float target; `names_to_hear`
on every block of a full run. Each happened once or belongs to another skill's tool.

**The pull request's reviews.** Codex and Fable reviewed it apart; both asked for changes. Fable placed real
eleven.py narrations onto themselves through `place`, on 58 lines of two or more sentences from three
narrations, this branch against main: the first version's finder took the quietest stretch within 0.6 s, so a
comma's pause, a stop consonant or an earlier pause won, and three real lines lost up to 0.47 s of a sentence
with no issue raised (main's own cuts were right there; main left 0.07 and 0.12 s out of two other lines). Its
edge walked out until one 10 ms frame was quiet and then read that frame as silence: with 1,262 real lines'
word times moved 0.4 s late, 151 start edges stopped inside speech and none raised an issue. Codex reproduced
the same wrong pause with an interword pause beside the sentences' one, a first sentence still clipped when its
word times ended early (speech to 2.00 s, timed to 1.60), a 10 ms window rounded to 479 samples read as silence,
"twelve" heard as "90" and an unrelated extra sentence both scoring 100%, a repeat put on the line before its
own, a whole Chinese reply 好 said 好好 missed, a tag inside an entry ("do not [whispers] stop") read back as
"do do not stop" by both checkers, Cantonese passing a Mandarin test, an accent-only respelling hidden from the
names to hear, `--voice` taking another voice's settings and plan refusing the approved job's own voice, a 540x960
Short thumbnail refused for its width (YouTube's Shorts minimum is a height of 640: its help page on custom
thumbnails, read 2026-12-02), "C++ Builder" glued in Chinese, and the test using a project's own character names.
Fable also caught Turkish "kısa yazı" heard as "uzun film" scoring 100% (ı isn't ASCII), the offer's "likely"
figure that plan didn't print, and a wrong test count. All taken: the pause is the one the word times' gap
overlaps, the sound corrects word times only where they sit outside it, a piece's edges come from what sounds in
its half of each gap, and speech across the halfway point is the issue; Latin script is read by the letters'
names; plan prints the likely total.

**The second look.** Fable would merge it then: on its real self-placements the branch left speech out of no line
of 58 narration lines and 48 dialogue lines (main left 0.06 to 0.39 s out of six, the scoff line that started this
among them), all 1,232 lines with word times moved 0.4 s late kept their real start (main kept 2), and the
single-character rule flagged four real Chinese stutters. Codex confirmed the same on its runs and asked for eight
more changes, Fable for two: a breath before a word timed right became that word's start (a sentence 0.43 s late
with no issue; 0.29, 0.16 and 0.18 s on three real lines), so a word time with quiet beside it is now kept; the
sound kept before the first words could start before the video and two pieces' kept sounds could overlap (550 ms
dropped, 400 ms overlapped, no issue), so they now meet halfway between their words only where they would overlap,
and speech that cuts off is an issue; two lines met halfway between their word times, which fell inside a scoff
opening the next line ("[scoffs] What a joke!" in English and German, an issue advising a retake that would scoff
again, and a breath 19 dB under a quiet sentence reported as a cut word), so lines meet in the pause between them as
sentences do; a 20 ms pause at a meeting point was flagged, so only speech on both sides of it is; a tag inside an
entry repeating a word ("I know I [whispers] do") still doubled it; an empty word list skipped the voice test's
repeat check; "बारह" heard as "90" scored 100%, so a number in digits isn't credited (nothing here reads number
words; the real Hindi and Bengali voice tests pass on loanwords alone, at 100% and 90 to 96%); a space inside one
timed Japanese entry and "ＮＨＫ ＢＳ" were glued (fullwidth letters aren't CJK punctuation); the likely total used the
narration's model's rate for a language on another model. All taken, with tests.

**The third look.** Fable would merge it: on its reruns the branch lost speech on none of 106 real lines (main on
six), kept the start of 1,227 of 1,232 lines with word times 0.4 s late and raised an issue on the other five (main
lost a median 0.31 s on 1,230, silently), and over nine whole takes (366 lines) raised one cut issue where main
dropped 0.28 to 0.57 s of five lines opened by a tag. Codex asked for nine more, Fable noted three of them too: the
new trimming cut 100 ms of a real English word where the two sounds overlapped by only 14 ms (trimming now stays
inside the overlap and gives up silence first); a line opening on a short scoff with a longer quiet after it gave
the scoff to the line before (lines now meet in the first pause after the earlier one's words); speech past a
meeting point that fell inside an analysis frame was dropped with both edges unchecked (the last part of a frame
is kept, and every meeting point is checked); a breath 20 ms before a word timed right still moved it, and a word
timed 10 ms after its onset was moved onto the breath before it (a word time is kept when there is near-silence
within 80 ms of it); a breath was judged against a quiet sentence's level (now against the louder side); "बारह
कंप्यूटर" heard as "90 computers" scored 100% (a Latin word no longer credits the number beside it); an entry whose
first word is also the word before it ("no no more" in "no no no more") was read back wrong (eleven.py now writes a
tag on the word it goes with, not the whole entry); a voice test heard before the repeat check could unlock the
rest (it is heard again, free); the likely total mixed receipts from two models (the rate is read per model); and
"MIT (USA)" became "MIT( USA)" in a Japanese subtitle (an opening bracket goes with the word after it).

**The fourth look.** Both measured the branch well ahead of main again (on 106 real lines it lost speech on none,
main on six; 1,231 of 1,232 lines with word times 0.4 s late kept their start, main 2) and found the third round's
rules wrong at their edges. The first pause after a line, between two lines, was the 60 ms stop before the "k" of
"joke." on the real English take (once a sentence's move had pulled its end early), so its release fell between the
pieces, and a chuckle ending one recording went with the next; both asked for the recordings' own boundaries, which
eleven.py knows when it joins the blocks and now writes as each line's `span`, and a take without them takes the
first pause of 0.25 s or more. The near-silence rule for word times was fooled one way by a quiet frame inside a
word (a word 0.4 s early with its anchor reporting no error) and the other by room tone at -30 to -37 dB that
never counts as near-silent; a word time is now corrected only when the voice speaks through 7 of the 8 frames
beside it. Judging a cut against the louder neighbour hid a cut in a line 28 dB quieter, so a cut is judged against
its own piece again, and the pause between two sentences is measured against the quieter one, so a breath beside
a quiet sentence isn't taken for a pause. Also: a voice test that passed and failed when heard again didn't count
the failure, and status called it passed; a picked take's copied receipt was counted twice in the likely rate;
eleven.py's new `spoken` made a correct "New York City. City life" read as a stutter (words.json now says its
spoken is per word, `spokenPerWord`, and the checkers read such a file word by word; the old shape, which align.py
and standin.py still write, keeps its reading); « Bonjour » and 오징어 게임 lost a space in subtitles (an opening
mark with a space after it stays apart, and Korean keeps its spaces).

**The fifth look.** Fable would merge it, with follow-ups. Codex would hold it for one thing, each recording's sound
kept to its own line: eleven.py's edge snapping had pulled a line's first word time 0.8 s back into the recording
before it, so a chuckle ending that recording played twice, once with each line, and a line the video cuts could
leave its opening scoff on the line before. A word time outside its own line's recording is now moved inside it,
and each piece's sound stays inside its own recording. A transcript of a take whose words an older eleven.py wrote
can read a respelling as said twice: hear says to rebuild the words first (free) before buying a block.

**The same video's next correction.** The director listened again: "at around 2:44, the audio is like a whisper
when we say 'that changed you' ... It sounds like is another character speaking", and the character's name came
out a shorter English name in places. The line had kept the Portuguese reading's [softly, with weight]: on three
words it came out a whisper in most languages, the session measured about half as voiced as the speaker's lines
around it (the original was close to its neighbours), and 1 to 6 semitones lower. The name lost its last vowel where
a sigh and [quietly] led into it, in English and all three times in Bengali, and was said otherwise in Italian. The
session probed a few directions per language, two seeds each, kept the take closest to the speaker's own lines
around it (voicing and pitch, its own measuring script), rejected one direction that turned the line into a
question in Spanish, and re-transcribed the names: 2,999 credits. Its measuring script is the project's; the skill
gains two lines: references/dub.md says the original's delivery tags are a start, not a copy, that a quiet tag on a
short line and a sigh before a name are where it went wrong, and to read the transcript's differences for names;
elevenlabs.md says the same of a quiet tag on a short line in any narration. Mixing four languages at once ran out
of memory on that machine; step 5 says one at a time.

**Follow-ups, from the fifth look.** Measuring a pause against the quieter sentence keeps two more real sentence
pairs together (the audio whole, the second sentence not placed at its own start) and lets a breath become a moved
sentence's start (0.25 s late, inside the tool's own 0.4 s bound); a moved sentence's end moves with its start, so
in a tight slot its last 0.11 s can be trimmed (an issue is raised); an entry whose spoken words share no shown
word ("5.5 GB" said "cinco ponto cinco gigabytes") is still read with its last shown word too, as main read it; a
take without spans and a gap under 0.25 s can give a sigh opening a line to the line before; word times far off
the sound pass without a warning that they disagree. Each makes a sentence a little late, keeps two together or
adds a line to a check; main drops speech silently in the same runs.

**The sixth look.** Codex's two span cases passed; it held for three more and Fable for two sentences of text. A
sentence moved onto its pause could run past its own recording, so the word times are kept inside it again after the
sentences' corrections; with a gap of 0.12 or 0.07 s the recordings' silent padding overlaps, and the spans were
then ignored and a chuckle dropped, so two recordings meet halfway between their spans whether or not they overlap;
hear's "free" rebuild could make a block that was missing, so it now says whether it would. Step 6 said a name
heard otherwise "is the voice's", which the transcriber's own misspellings contradict (eleven.py itself says names
can differ in writing and sound right), so it says to listen there; the lesson said takes were kept "by ear", which
nobody did, so it says how they were measured; design.md still said digits count as heard. On takes made before the
spans (every take on disk), Fable found 243 of 245 real lines where a first word time pulled back into the recording
before plays that line's ending twice, as main does without a word; place now notes it, and that speak rebuilds the
words for free.

More follow-ups: `speak --takes` in dub.py doesn't print eleven.py's takes report, which the lesson points to.

**The seventh look.** Fable would merge it; Codex held for two things Fable had also found. Two recordings under
0.10 s apart met halfway between their padded spans, and eleven.py pads 0.05 s before a recording's sound and 0.15 s
after, so the meeting point fell inside the next line (13 ms of its first word played with the line before, both
flagged); eleven.py now writes where each block's sound starts and ends (`sound` beside `span`), and two lines meet
halfway between their sounds. And hear's hint ran eleven.py's tts to learn whether a rebuild would cost anything,
which rewrote the take's words as a side effect, and called it free after a failed voice lookup; it no longer runs
anything and says what speak does: rebuild the words for free with every block made, and make a missing block,
paid inside the job.

**The eighth look.** Both would merge it at this point. Fable's reruns: with the new sound edges, two recordings 0.6,
0.2, 0.12, 0.07 and 0.03 s apart meet cleanly, and its 33 real takes (1,554 lines) placed onto themselves raise no
issue, with no piece holding another line's sound and no ending left out. Codex's last two follow-ups: speak rebuilds
for free only while every block's audio and its timing file are there (with one alignment file missing it bought
that block again); and at a custom gap of 30 ms or less a snapped word can still replay 20 to 50 ms of a trailing
chuckle (flagged, the chuckle kept on its own line, where main misplaced all 230 ms of it without a word).

**A review of the pull request after that.** Codex reviewed it again as a whole and found five more, all reproduced
and taken. Two sentences run together, with the only pause between two words of the first, were cut in that pause
and the second took "engineering" with it: a quiet stretch on a gap the sentence's own word times have, missing the
sentences' gap, is now the sentence's pause, and the line stays whole. Any word in Latin letters was credited for a
word in another script, so "यह banana है" passed for "यह कंप्यूटर है" and could unlock the rest of a language: the
credit now needs the two to sound alike, their consonants compared once the other script is put in Latin letters by
anyascii (ISC licence, pure Python, a new dependency of dub.py), which scores the real loanwords of the Hindi and
Bengali voice tests 0.5 to 1.0 and "banana" 0; those tests still pass. Repeats were found by aligning the whole
script first, so a line said twice could borrow a later line's word and look whole while that line was silent: with
the placed lines' times, each line is now compared with what was heard in its own time. A phrase of eight words said
twice escaped the six-word window, and "I I" the two-letter minimum: the same words right beside a heard run, however
many or short, are now a repeat. On the dubs' real transcripts the check finds the same repeats as before and no new
ones.

Its look at those fixes, and Fable's, found what they broke. The new filter dropped the real pause when word times 0.4 s
late put a word gap of the first sentence on it, and the nearest pause left was inside the second sentence ("Computer"
moved whole to the first piece; on a real recording a cut moved from its 48.0 to 48.4 s pause to 49.15 s): when a
pause on a word's gap is dropped and none is left on the sentences' gap, the line now stays whole. A pause starting
right at the search window's edge wasn't seen at all, so the frames now reach 0.25 s past it. The loanword bar of 0.5
credited "cat", "carpet" and "hamster" for "कंप्यूटर" and a right word carried a wrong one ("computer banana" for
"कंप्यूटर गेम"); it is now 0.75, word by word where the counts agree. And it failed the commonest loanword in these
videos: "एआई" (AI) has no consonant, and a real Bengali voice test fell from 0.92 to 0.85 (Fable), so a word with one
consonant or none is compared by all its letters; Bengali writes English v with ভ ("লেভেল" for "level"), so the
aspirates map as Indic scripts write English sounds. Every real Hindi and Bengali voice test of both videos passes
(0.89 to 1.0), the real loanwords seen all match, and none of the wrong words does except "gym" for "गेम". The
rebuild hints say it is free only while every block's audio and timing file are there and current. Follow-up (Fable):
with every word 0.4 s late, the filter keeps 24 of 106 real lines' sentences together where the commit before kept 20
(no more speech lost).

Fable would merge that; Codex found four more, all taken. The wider frames let a pause after the second sentence (on a
real Arabic take with word times 0.4 s late) take the whole second sentence into the first piece: a pause must now leave
each sentence 30 ms of its own speech between it and their outer word times. Runs of different lengths credited one
match twice ("computer 90" scored 87.5% for "कंप्यूटर ए आई"): each heard word now credits the one to three written words
it stands for, in order and once, and a number nothing. Two word times that meet inside a measured pause were taken for
no gap at all, and beside a word's own pause the line was kept whole with its second sentence 0.65 s from its picture:
a gap of no width counts as on the pause it falls in. And "आईफोन15" passed as "iPhone16": numbers in a name must agree.
Testing those turned up one more: a side of the search with no sound at all put the quiet bar under everything, so no
pause could be found; each side is now judged by its audible frames. Fable's follow-up was not left for later: the
0.75 bar refused "साइंस" for "Science", "इंजीनियरिंग" for "Engineering" and "पेंटिंग" for "painting" (the nasal mark
comes out "m", a soft c was read as k), so the real "software engineering... computer science..." paragraph would fail
a voice test (0.71 in Hindi, 0.67 in Bengali); with m and n together and a soft c read as s it scores 1.0, and 210 of
212 real loanword runs heard in Latin letters are credited (Fable). The price is that near-homophones pass: "sense" for
"साइंस", "pointing" for "पेंटिंग", "counter", "commuter", "copter" and "camera" for "कंप्यूटर", "team" for "टाइम",
"medal" for "मॉडल", "label" for "লেভেল", "collage" for "कॉलेज", "gym" and "gum" for "गेम"; unrelated words still don't
("banana", "cat", "carpet", "hamster", "table"): the voice test is there for a take in the wrong language or garbled, a
voice reading its text doesn't say "pointing" for "पेंटिंग", and two failed tests stop a language, as a real Hindi one
nearly did. Every real Hindi and Bengali voice test of both videos passes (0.89 to 1.0). Both reviewers agreed.

Fable would merge that. Codex found four more, all taken. Measuring each side of the search by its audible frames also
raised the bar 3 dB where both sides had speech, which on a real Portuguese take let a 60 ms dip count as the pause and
dropped 0.59 s of the next sentence: a side is now left out only when it is all silence. "Computer" for "दो
कंप्यूटर" (two computers) scored 100%: a heard word now stands first for one written word, and for more only when
none alone sounds like it, except an acronym, which stands first for its letter names ("ए आई" for "AI"), so a number
left out isn't credited. A written compound heard as two words ("वेबपेज" as "web page", "चैटबॉट" as "chat bot") failed:
two or three heard words can now stand for one written word, and don't count as words added. And digits were made
plain on the written side only, so "آيفون١٥" failed against a transcript's "iPhone١٥": both sides now.

Fable found nothing in that; Codex found four more, and they showed the word-by-word matching was the weak part: each
rule added for one case broke another. "no computer" was taken as a compound and scored 100% for "कंप्यूटर" with the
negation in it; "AI" passed for "ए आई" and "ai" didn't, while "SIM" for "दो सिम" credited the number; and the first
"gameplay" of "गेम प्ले, लेवल डिज़ाइन, गेमप्ले लूप" matched the later "गेमप्ले" and skipped "level design" (33%). The
matching is now one alignment, in order, that credits the most: a heard word stands for one written word, for two or
three only when each of them is needed, or for its letters' names when it is an acronym of any case (each letter's
English name compared, so "ए आई" is "AI" or "ai" and "दो सिम" isn't "SIM"); two or three heard words stand for one
written word when together they sound more like it than any one alone ("web page", not "no computer"); a number stands
for nothing. And the side of the search left out as silent was one whose 90th percentile was under -90 dBFS, which threw
away a side with five audible frames and replayed 0.2 s of a real take: a side is kept when anything in it sounds.

Both found the alignment's first form recursed: a 520-word run heard in Latin letters (a track in the wrong language, or
a language whose transcript comes back in Latin letters) raised RecursionError after the transcription was paid, and
again on every run. It is now a table filled from the end, units only near the diagonal, with the sound comparisons
cached: 550 words take 0.2 s. Codex also found that "chatbot" credited "दो चैट बॉट" (two chatbots) and "web page two"
credited "वेबपेज" with "two" in it, and a side with four sounding frames in silence still hid a 0.96 s pause; Fable,
that "वेब पेज" heard as "webpage" got half. A run of words now stands for one word on the other side only when together
they sound more like it than any smaller run of them does, on both sides alike, and a side whose 90th percentile sits
at silence is measured by its sounding frames.

Fable would merge that. Codex found three more, of lower weight, all taken: twelve acronyms said letter by letter then
twelve compounds heard as two words drifted past the 12-word band and scored 82% (every pairing is now tried for runs up
to 40,000 cells, 200 words by 200, and a band of 24 beyond); "वेब या पेज" (web or page) passed as "webpage" because only
neighbouring words were tried as fewer (every smaller choice of a three-word run is now, the middle one left out
included); and "आई फोन 15" for "iPhone15" lost its "आई" (a name whose first letter is said by its name now matches). Two
follow-ups from Fable: a loanword of one consonant ("न्यू" for "New", "ओके" for "Okay") still isn't credited, a small
cost; and in a run longer than 200 words, 40 words added or left out in the middle score lower than an in-order match
would, which errs toward flagging a take that bad.

Fable would merge that too, with one more follow-up of the same weight ("यू ट्यूब" written as two words and heard as
"YouTube" gets half; "यूट्यूब" as one is credited). Codex held it on four: past the 40,000 cells a clean passage of
25 acronyms, 25 compounds and 110 words dropped from 100% to 81% for one word more, since any band leaves a cliff
somewhere; "compiler" took "सी कंपाइलर" (C compiler) whole, the "c" of it read as the letter's name; "email" took "ई
और मेल" (E and mail), the first suffix that passed kept without asking whether each word helped, while "iPadAir" got
only "आई पैड" of "आई पैड एयर"; and a quote before "code" left the whole word to match again after its first letter was
taken. The alignment is now exact at any length: a bound on how alike two runs can sound (their letters in common, the
most SequenceMatcher could match) is found for every pair at once with numpy, only the pairs it allows are compared,
and the table is filled a row at a time, so 2,000 words take 1.4 s and 4,000 take 7 s, where the band took 7 and 17. A
first letter counts as said by its name only with a consonant after it in the word, punctuation aside ("iPhone",
"email", not "compiler" or "code"), and its rest takes two written words only when better than either alone. All 695
transcripts of the video score as they did.

Fable would merge that; Codex found four more, all taken. "client" still took "सी क्ला इंट" (C client) whole, the "l"
after its "c" a consonant, while "eInk" lost its "ई": the rule asked the wrong thing. A first letter now counts as said
by its name when the written words after it sound more like the rest of the heard word than like all of it, vowels
breaking a tie ("फोन" is "Phone" more than "iPhone"; "कंपाइलर" is "compiler" more than "ompiler"). A run where every
word sounds like every other (1,100 spellings of one consonant sequence) held every candidate pair at once, 193 MiB:
they are found and used a few rows at a time now, 27 MiB, though such a run still takes a minute to compare, which no
transcript comes near. "Java™" lost to its "TM" (a symbol isn't said now), and the letter counts were int16, wide enough
only for words under 4,096 consonants (int32). From Fable, taken too: a single letter heard as a letter ("C" for "सी")
is credited like an acronym of one.

Fable would merge that, with one follow-up; Codex held it on four, all taken. Letters' names were compared through
alike()'s spelling, which blurs b, v and p and m and n on purpose: "बी" (B) was P and V too, so "P" passed for it, "वाई"
(Y) didn't pass for "Y" at all, and, Fable found, "बोल", "पल" and "डबल" were W's name, so a word left out before
"website" was hidden. A written word is now a letter's name only when it is the closest of the English names as other
scripts write them, compared plainly ("bi", "vai", "ec" for "एच"). A single letter is credited only alone ("C." yes,
"C++" and "C#" no). Dropping every symbol had taken "×" from "2×2" (so "matrix22" passed and "matrix2x2" didn't) and
"㎏" entirely: only marks nobody says (™, ®, ©, ℠) are dropped, before the letters are read too ("eInk™"). And the
vowel tie-break is cached: 700 of "ई मेल" heard as "email" take 3.7 s, not 10.6.

Fable would merge that, with one follow-up; Codex held it on five, all taken. The plain names missed how other scripts
spell them (Arabic "sy" for C, Hindi "eph" for F, Bengali "bhi" for V, which came out B): a sound written with two
letters is read as one, y as i and w as v, on both sides. A written name with a number ("एम2", M2) was M, so "M" passed
for it: a word with a number is no letter's name. "सी।" and "Ｃ" weren't a letter alone: the punctuation around a heard
word is any Unicode punctuation but "#" and its kind, its width made usual. "I" passed for "ई" (E) by sound though "ई"
is E's name: a letter's name heard as a lone letter is credited by its name only. And a name led by a spoken letter took
"HDR+" and "iOS1.2" once norm() had dropped the "+" and the point: it applies only to a heard word of letters and
digits. Fable's follow-up: at 0.75, common words were letters' names ("दिल" D, "एक" X, "गेम" M), so "उसके D में"
passed for "उसके दिल में"; the bar is 0.85, with the few spellings between added (Hindi W, Bengali Y, Korean C). What
stays: "के" is K exactly as Hindi writes it, and "भी" (also) is V as Bengali writes it.

Fable would merge that; Codex held it on six, all taken, and they showed the hand-made spellings were the weak part: the
w-as-v fold made Arabic "واي" (Y) V, Arabic "زد" (Z) fell below 0.85. The names are now the 26 as the preset's scripts
with spaces write them (Hindi, Bengali, Arabic, Russian, Korean), read through anyascii, and each of the 130 is its own
letter and only it but Arabic "بي", which is B and P alike. A run of two or more letters' names ("वी पी एन") is credited
only letter by letter, never by sound ("VPM" and "PDF/A" passed by sound), and is no rest for a spoken first letter;
an acronym may be up to twelve letters ("LGBTQIA"). A written word with a symbol ("सी++", "सी#") or already in Latin
letters ("AI", which was I) is no letter's name. Fable's follow-up, heavier than the earlier ones and recorded as the
next step rather than taken here: common short loanwords aren't credited ("ऐप" for "app", "वेब" for "web", "न्यू" for
"new", "ओके" for "okay", 15 of 28 tried), since a heard "w" is read as a vowel and a written "व" as a consonant, and a
word of one consonant is compared letter by letter. A voice test with two of them in 13 words would fail, as every
loanword does on main; loosening it reopens what a wrong word can pass for, so it wants its own change and review.

Fable would merge that, with nothing to add; Codex held it on six. Pooling five scripts and comparing them in Latin
letters let different words meet: Arabic "فاي" (the "fi" of WiFi) and "في" (V) are both "fy", so "واي فاي" failed as
"WiFi" and passed as "YV", and Russian "бы" was Arabic "بي" (B or P). A written word is now compared only with the names
its own script writes, by its letters as written (0.85: "فاي" and "في" are 0.8 apart; two spellings of Hindi W 0.92),
an invisible joiner or direction mark aside (one in "डब्ल्यू" or before "سي" made a right W or C fail), with Arabic's
own letters for v, p and z among them and a name of two words ("дабл-ю"). Symbols said with a word (#, +, /) must be
heard with it, as numbers must ("F#" for "إف", "F" for "إف#"), and a word the text already has in Latin letters is
heard only as itself ("VPN मॉडल" passed as "VPM model").

Asked to tell what should hold the merge from what could follow, Codex named five regressions and one follow-up, all
taken. Names were compared with their case ("Эй би си" failed as "ABC"): in small letters now. "एफ़", F with the nukta
Hindi writes for English sounds, wasn't F, so "BDF" passed for "पी डी एफ़" by sound: the nukta is set aside, and the
one-word Russian W ("даблъю") is among the names. "C++" was "C" in the comparison of words and of characters both, so
"C++ कोड" passed as "C code": the symbols said (#, +) are kept there. The rule that heard a word the text has in Latin
letters only as itself refused "GitHub" for "Git हब", and the spoken-first-letter rule took "iPod" for "आई Pad": the
part in Latin letters is heard as it is, at the start or end of the word, the rest by sound. Scripts the table hasn't
(Gujarati, Hebrew) lost the names they had: they are compared in Latin letters with all of them, as before. The
follow-up, taken too: an invisible mark on the heard side is set aside like one on the written side.

Fable, looking at the commit before, held it on two regressions from 592b74f. A word the text has in Latin letters,
heard with other spacing ("Chat GPT" for "ChatGPT", "WiFi" for "Wi-Fi", "GPT4" for "GPT-4"), was refused: the part in
Latin letters, heard as it is, now spans the heard words joined, and a number beside it is heard as it is too ("GPT5"
isn't "GPT-4"). And a slash had to be on both sides, though nobody says it and a transcript adds or drops one freely
("TCP/IP" for "टीसीपी आईपी"): only # and + must be. Its follow-up, recorded: a symbol written on one side and said as a
word on the other ("सी शार्प" heard "C#", "सी प्लस प्लस" heard "C++", "गूगल प्लस" heard "Google+") is never credited,
as before this change, and "C#" heard "C sharp" now loses the letter too, since "C#" is no longer "C" (0.6 where it
was 0.8: both fail a short line, and "C" passing for "C++" was worse). Two more, recorded: a name in Latin letters
heard in another spelling beside a loanword counts as a wrong word (the rule that stops "VPM" for "VPN"; better than
main), and a number the transcript splits off a word in Latin letters ("GPT 4" for "GPT4") isn't credited, as on main.

Codex, at dce65fe, named six more as blockers, counting any earlier commit of this branch as the baseline. That made
every change blockable by the one before it, and it isn't what the check is for. Main credits no loanword at all, so a
right take this refuses costs a listen, as on main; a wrong take it passes reaches viewers. A blocker is now a wrong take
passing that a real dub could make, or a regression from main; a right take refused is a follow-up. Six wrong takes
passed, all taken. "PowerPoint खोलें" passed for "Power पॉइंट मत खोलें" ("don't open PowerPoint"): the part in Latin
letters was heard as it is but the words left took any rest, so they too must now beat any fewer of them, and a spoken
first letter before a word in Latin letters must be heard better without it ("CompilerPro" isn't "सी कंपाइलर Pro").
Setting the nukta aside made "ज़ी" (Z) "जी" (G): it is kept, and "एफ़" and "ज़ी" are named as written. The fallback
for scripts outside the table read Hebrew "בי" (B, but "vy" in Latin letters) as V, so "VVC" passed for BBC: no
fallback now; Gujarati and Hebrew are in the table, and a script outside it has no letters' names, as on main. "1/2" and
"1.5" were "12", "C ++" was "C" (the "++" apart dropped) and "F♯" was "F": a number's point or slash is kept, an
operator apart joins the word before it, ♯ is #, and ™ is set aside there too.

Codex found six more wrong takes passing at 675a358, all taken. "computer computer" for "कंप्यूटर" passed with no
repeat found, since the repeat check read only words inserted: inside a stretch heard otherwise, words said twice in a
row that the text doesn't say twice are a repeat too. "½" and Arabic "١٫٥" lost their marks ("12", "15"): the fraction
slash is a slash and the Arabic decimal sign a point. "−12" was "12" and "B♭" "B": a number's minus is kept (a hyphen
before a digit, alone, is one) and ♭ like #. "Notifications" took "No नोटिफिकेशन्स", "No" from its first letters: the
words left must be heard better without the word in Latin letters than with it. "install" passed for "अनइंस्टॉल" and
"mute" for "अनम्यूट": a word and the same word with un-, in-, non-, dis-, de- or mis- before it no longer sound alike.
"जी" (G) passed for "ज़ी" (Z) in the same script, the nukta dropped by the comparison of words: two words that name
different letters aren't the same word. Comparing every letter's name as its letter had made Bengali "এল" (came, and L)
differ from "এলো" (came) in a real voice test, so only two names of different letters differ. Fable, at a3dbda0, held
one regression from main: the comparison by characters had kept a number's marks, so "1,5" for "1.5" or "10000" for
"10,000" cost a little in every language; it is as on main again, the marks kept only between words. Its follow-ups,
taken: a number with its point counts as Latin letters, so the loanwords beside "1.5" are credited; Hebrew "איי" is A
as well as I; Gujarati "યુ" is U.

Fable would merge 7c34ee3; Codex found six more wrong takes passing there, all taken. "1/5liter" passed for "1.5लीटर",
".5" for "5" and "− 12", a minus apart, for "12": a number's marks are part of the sound of a word too, a leading
point is kept, and a minus standing apart joins the number after it. "decrypt" passed for "एन्क्रिप्ट": a negating
prefix swapped for another (en- for de-, in- for dis-) makes another word too, though one that only extends the other
("d", "ds") is the noise of a transliteration, which "डिज़ाइन" (design) showed at once. "NotificationsDashboard" took
"No नोटिफिकेशन्स Dashboard", the "No" credited because only both edges together were weighed: each edge in Latin
letters, kept instead, must be heard worse, vowels breaking a tie (so "iPhone" is "i फोन"). A repeat with one copy in
each script ("computer कंप्यूटर") was no repeat, and one the text says itself ("टिक टिक") hid any other in its
stretch, and none over four words was looked for: an inserted word beside its text word in the other script is a
repeat; each of the text's own is paired with one heard; up to twenty words. Its follow-ups, taken: "tom tom" for
"tomtom" isn't one, and the comparison of consonants is cached. Fable's, taken: within one script a sound written
apart ("Ha ha ha" for "Hahaha", "w w w" for "www") isn't said twice, so the doubled-word rule keeps to a stretch heard
in Latin letters where the text isn't; without times, a repeat goes on the line where it falls in its stretch; and the
note shows the words as heard ("कंप्यूटर", not the key "कपयटर"). Fable's other follow-up stays one: negating prefixes
outside the list ("एसिंक" heard "sync") still pass, as the voice would have to drop a syllable and no list is
complete.

Fable would merge e51efcd; Codex held it on six. One isn't the loanwords': a word dropped from a line of seven ("No",
or the minus of "−12 dB") leaves 0.857 or more and passes, as the same omission does on main in every language
without loanwords, since the 0.85 bar is there for a transcriber's noise. Main refuses those lines only because it
refuses every loanword line, right or wrong. A single word dropped from a long line is for the listen to hear, not the
score, so it stays as it is. The five others, taken: two words in Latin letters on one edge ("Show No") were weighed
together, so the "No" not said hid in them: each word at an edge, kept instead, is weighed alone. "−.5" was ".5": a
minus before a point is one. "3–5" was "35" and "1½" "11/2": a range's dash between digits is kept, and a fraction
after a whole number is apart from it. "VPN वी पी एन" was no repeat: an acronym beside its letters' names, in either
order, is one. And a doubled word in Latin letters beside a word in Hindi in the same stretch was missed: the rule
looks at the words in Latin letters in any stretch where the text isn't all in them. Codex's follow-ups, taken: "1,5"
and "1.5" are one number, a thousands mark aside; a Japanese repeat is shown with its voicing marks ("ゲーム"). One
stays: when the text says "वी पी एन वी पी एन", "VPN VPN" is flagged, its two acronyms not paired with the four words.
Fable's follow-ups at e51efcd, taken: across scripts the text's words are compared as written, not by their keys
without vowel signs ("so so" for "सो सो" isn't a repeat); a word joined in the text heard in two in Latin letters
isn't one ("bye bye" for "बायबाय"), nor a number the text says twice heard in digits ("22 22"); and a hyphen standing
apart is a dash ("कमरा - 12"): only "−" apart, or a hyphen on its digits, is a minus.

Codex agreed the bar stays one for every line (dropping "No" from the same line in English passes on main at 0.975)
and withdrew it, then found seven more, all taken; three were made the round before. Setting a thousands mark aside
took the point from ".125" and made "23.976" "23976": a decimal comma is a point, and no mark is taken away. "बायबाय"
took "bye bye bye", one joined word standing for both of two overlapping pairs; and "22 22" paired with the text's
unrelated "टुक टुक": a run of copies heard is taken whole, a joined word of the text stands for as many of them as it
sounds most like, vowels deciding ("ha ha ha" is "हाहाहा", "bye bye bye" one more than "बायबाय"), and a number heard
twice in digits pairs only with the text's own where it falls. The others: "3×5" was "35" (× is x between digits); a
repeat across a stretch's edge ("VPN VPN server" for "VPN सर्वर") was missed, so the words just beside a stretch heard
again inside it are a repeat when its text doesn't need them ("VPN VPN" for "VPN वीपीएन" does); a copy in the text's
other script beside a word in Latin letters ("computer कंप्यूटर" for "computer") is one too; and an acronym beside
letters' names of two words ("WAV дабл-ю эй ви") uses the scorer's own spelling of them. Its follow-ups, taken: a
Japanese repeat is shown composed ("ゲーム") and a squared sign once ("㌔"), and a joined word is worked out once per
run, so 2,000 copies of a word take no time.

Fable agreed the bar stays one, and found that half of why was wrong: on main a long word dropped or swapped doesn't
pass, since main compares characters, and the branch took the higher of characters and words for every line, not
only where a loanword was credited. So in any language a line of seven words with one long word wrong passed by words
("programação" heard "culinária", 0.857; main 0.795): a regression from main since the comparison by words came in,
held as a blocker and taken. Words decide only where a loanword was credited; elsewhere characters, as on main. Of the
695 transcripts four score lower, none crosses the bar. Its follow-ups, taken: "web web" for "वेब" was no repeat, the
joined-word rule taking "वेब" for "webweb", since "w" counts as no consonant and "व" as one: a joined word must be heard
better joined than single by its letters, vowels and all. "okay okay" for "ओके ओके" was a repeat, too short for the
sound to pair it with the text's own: a word of fewer than two consonants pairs by place, as a number does. A range is
one whatever its dash ("3-5" for "3–5", "10 - 12" for "10-12"). And anyascii writes the nukta of ज़ as an apostrophe,
"j'", which made it j: it is z, so "यूज़र" is "user" and "प्लीज़" "please".

Codex, at b1d23c9, held it on six more, all in the repeat check and the marks of numbers. The rule wanted one more
word, in the spirit of the bar: main has no repeat check at all, and compares a line without loanwords by characters
with every mark set aside, so there it passes a repeat, "62" for "6÷2" and "3x5" for "3–5" alike. A fault of those
kinds missed in a loanword line is a gap in what this branch adds, recorded, not a regression from main, unless a real
dub is likely to make it. Taken anyway, being cheap: ÷ and % are kept, and a range's dash is a mark of its number and
counts as Latin ("3–5millimeter" was refused, "3x5millimeter" passed); "22 22" after "टुक टुक" paired with the text's
"टुक टुक" by place though "tuktuk" already was those words, so a repeat of the text a heard word is takes no pair by
place. Codex's follow-ups, taken: "1.5, 15" isn't a repeat (the words beside a stretch compared by their marks), "Bel
Air air port" for "Bel Air एयरपोर्ट" isn't one (a copy is needed when the stretch takes more heard words with it), and
two "बायबाय" heard as four "bye" aren't one (a run of copies stands for joined words one after another, and a run
accounted for isn't counted again as a longer phrase). Recorded as follow-ups, the same utterance heard in two scripts
at once: "format WAV дабл-ю эй ви" for "формат дабл-ю эй ви" (one copy in Latin letters, the other in letters' names,
across a stretch's edge), "AI ए आई" for "AI", and "bye bye byebye" for "बाय, बायबाय", where a joined word excuses copies
the transcript also says joined.

Fable would merge d9666a7; of its follow-ups, one taken: making a range one word refused "10 12" for "10 - 12" and read
a year and a count ("2024 - 15") or a date as one number, so two numbers a dash joins are two numbers now, and "35"
still isn't "3 5". Doing it showed "3x5" was read as 3 and 5 in the sound of a word, and that anyascii keeps "×" as
it is: an x between digits is part of the number, × is x. Recorded: a year heard in two halves ("19 19" for "उन्नीस सौ
उन्नीस") and an acronym with a doubled letter heard apart ("A A MD" for "एएमडी") read as repeats.

Codex, at a226d88, kept the three permutations as follow-ups (none in 293 cached transcripts, 88 of them mixing
scripts) and held one regression from main: a line turned to words when only a word in Latin letters was credited, heard
as it is but spaced otherwise ("Power Point" for "PowerPoint"), so a Russian line with "автосохранение" dropped passed
at 0.857 where main refuses it at 0.825. Words decide only where more were credited than the stretch has words in Latin
letters, so at least one in another script. Its follow-ups, taken: Arabic ٪ is %, and a joined word is weighed against
as many copies as the run has ("हाहाहाहा" is four "ha", though two are only 0.667 like it).

Fable would merge 790276a. Two follow-ups it added are recorded: a percent sign heard as a word after its digits ("90
percent" for "90%") now costs a word, of the kind of "C sharp" for "C#", and a line of twelve words or fewer with it
would fail (the real transcripts wrote the sign or the whole number in words, never digits and a word; if it bites,
leaving % out of the marks that must be heard fits the rule that a short word dropped is for the listen); and four
short loanwords the text says twice ("app app", "watch watch", "wall wall", "match match") read as repeats, the
short-loanword gap already recorded.

Codex, at 408e36d, found the Russian line fixed and held one blocker on likelihood: a name repeated with the spacing or
script this transcriber really used passed with no repeat found. "RPGMaker RPGMaker" for "RPG Maker" (the text in
Latin letters, so not looked at), and "AI AI নেটিভ" for "AI-native" (the copy beside a stretch whose text is in Latin
letters). Both taken: a stretch whose heard words, joined, are its text's words joined twice or more is a repeat, and
the words beside any stretch are looked at, a copy needed only if it sounds like one of the stretch's words when its
text is in Latin letters. Its follow-ups, taken: a digit of any script is compared by its value ("2" for "२"), and a
capital X between digits is a product's x. Fable would merge 714d734 and found the rule for turning a line to words
counted the words in Latin letters a stretch has rather than those credited, so an uncredited one ("Okay" for "OK")
beside a credited loanword sent a right line back to characters: a stretch turns the line to words when it credits
more than its words in Latin letters alone would.

Codex, at 93dd74b, held one more on likelihood: Scribe wrote "RPGMaker দিয়ে" for "RPG Maker দিয়ে", and a stutter on
"দিয়ে" beside that join went unflagged, as it did in 15 of 22 such cases built on real transcripts, since the copy at a
stretch's edge was looked at only in Latin letters. A copy in either script is a repeat when without it the stretch is
its text with other spacing. Its follow-ups, taken: "Bel Air air पोर्ट" for "Bel Air Airport" isn't a repeat (where the
text is in Latin letters, a copy is needed when the compound sounds better with it), and the comparison by characters
reads a digit by its value too, so "123456" for "١٢٣٤٥٦" passes on a line without loanwords. Fable would merge
93dd74b; its follow-up, taken: a word that is one sound again and again ("Haha") heard with twice its syllables is a
laugh stretched, not said twice.

Codex, at 668250a, held one wrong take: reading digits by their value made "1234556" pass for "١٢٣٤٥٦" at 0.923, a code
with a digit said twice, where main refuses it outright: digits are read by value only where every number on both
sides is the same, and compared as written otherwise. Its follow-ups, taken: the laugh rule hid "BoraBora BoraBora"
for "Bora Bora" (and, Fable found, "DuranDuran DuranDuran"), so it keeps to a sound of a letter or two again and
again; and where the whole stretch can't tell whether a copy is needed ("टू" for "2" leaves both at nothing), the
text word beside the copy does ("Bel Air air पोर्ट टर्मि नल टू" for "Bel Air Airport Terminal 2").

Codex, at 711c327, held two wrong takes, both made the two rounds before. The check that every number is the same read
them after norm() had dropped their points, so "12.5" was "١٫٢٥" (1.25), a price ten times over: the numbers are
compared with their marks, word by word. And the word beside a copy was weighed against the next heard word alone, so a
second "air" in "Bel Air air air पोर्ट" was excused: it is weighed against the heard words beside it that best make the
text word, up to three ("air पोर्ट" is "Airport" already). Its follow-up, taken: the laugh rule is for letters, not
digits ("12 12 12 12" for "1212" is said twice), with Portuguese "huehue" among the laughs. Fable would merge 711c327;
its follow-up is the cost of keeping the laugh rule to a letter or two, recorded: "Hua hua hua hua" for "Huahua" and
four "bye" for "Byebye" read as repeats, rare, where "BoraBora BoraBora" now isn't missed.

Codex, at b2293a5, held two more wrong takes in the same check, which read the numbers word by word its own way: "३-५"
was "35", "− ١٠" was "10" (the range and the sign apart lost) and "৫০%" was "50" (the percent dropped). The numbers
are now read from the words as the comparison by words splits them, with sign, range and percent. Its follow-ups, taken:
the Arabic thousands mark, never a point, is set aside ("1250" for "١٬٢٥٠"), and the best span beside a copy is chosen
with the copy and without it each on its own ("Open Open एआई विंडो" for "Open OpenAI window" isn't a repeat). Fable
would merge b2293a5 with nothing new.

Codex, at 1f8b76f, held two more wrong takes, and the first showed where the churn came from: reading digits by value in
the comparison by characters, added rounds ago for a right take refused ("123456" for "١٢٣٤٥٦" on a line without
loanwords), needed a check that every number matched, and each round that check missed a mark (here a minus after a
parenthesis, "1.5" for "(-١٫٥)"). Main refuses that right take too, so the feature is gone: the comparison by
characters is main's again, and the right take is recorded as a follow-up; digits are still read by value among words,
where loanword lines are scored ("2 minute" for "२ मिनट"). With it go Codex's follow-ups on that check (thousands
groups, phone numbers, "7-3" for "٧+٣") and Fable's ("10,000" for "١٠٬٠٠٠"), all back to main's score. Among words,
a hyphen now joins words only after a letter or digit, so "(-1.5)" and "x=-12" keep their minus. The second: "Park"
said twice before "पार्कवे" was excused, the copy alone standing for "Parkway": with the copy, the span takes at least
one heard word beside it.

Codex, at 819ddab, held two more. "-₹500" lost its minus to the currency sign between it and the digits, so "₹500" passed:
a hyphen is now decided by what is beside it (a minus before digits, a currency sign between or not, with no word just
before it), and a currency sign is set aside among words as norm() sets it aside. And "back back बैक अप" for "backup"
was excused, "back बैक" standing for "backup" with "अप" left over: the span beside a copy is the one that makes the
word best by its letters, vowels and all, the same with the copy and without ("बैक अप"; for "OpenAI" it is "एआई", not
"एआई विंडो"). Its follow-ups, taken: a vowel mark ends a word before a hyphen as a letter does ("यूएसबी-3"; Fable, at
819ddab, would merge and found the same in "जी-20", "अपोलो-11" and "जीपीटी-4"), and the test of the digits refused on a
line without loanwords pins the right take refused as on main.

Fable would merge 14bef90 with nothing new; Codex held four more. "-₹ 500" (a space after the sign) and "US$-500" (the
minus after a prefix) lost their minus: a minus apart carries its currency sign to the number after it, and a currency
sign is set aside after the minus is read. "কোম্পানি কোম্পানি" beside "AI নেটিভ" for "AI-native" was missed, the doubled-word
rule looking only at words in Latin letters: it looks at words in any script now, "Ha ha ha" being left to the
joined-word and laugh rules, and a copy beside a stretch is weighed in any script. "add add addons" for "add add-ons"
was missed, the extra "add" fused into the next word: a stretch heard as the words just before or after it joined to its
own text says them twice. Doing that showed the keys drop Hindi vowel signs, so "ये है" joined matched the heard "यह":
words joined are compared with their vowel signs. On the real transcripts the doubled-word rule in any script finds two
repeats the old one missed, both in Korean whole takes ("아니, 아니." for "아니.", and "왜, 왜?" for "엥, 왜?", which may
be the interjection misheard; either way a listen). Its follow-ups, taken: a spoken letter then digits by value ("B12" for
"बी-12"), and a copy that starts the name beside it is part of it ("up वर्क" for "Upwork").

Codex, at 2166f7b, held four more wrong takes, three made the round before, and Fable would merge it. "B12" passed for
"बी-1, 2" (vitamins B1 and B2), the digits after a spoken letter taken from two written numbers: one only now, a single
digit too ("B6"). Localised currency lost its minus ("-R$ 50,00", "− ₹500", a direction mark between the minus and an
Arabic amount): before words are split, an amount's currency, either side of its sign, and any invisible mark are set
aside on both sides, the sign kept. Comparing joined words with their marks made French "à" differ from "a", so a
"boîte" said twice beside "à Inative" passed: a word's letters for the repeat check (marked()) keep the vowel signs of
other scripts and set Latin accents aside, made once per transcript, which also undoes a slowdown Codex measured. And
"back back back पैक" for "backpack" passed, the copy that starts the name excused though "back पैक" is the name already:
it is excused only where no span beside it makes the word alone. Doubled words are told apart by marked() too, so "किट
कैट" (Kit Kat) isn't one word twice, and a doubled word in another script beside text in Latin letters is looked at.
Fable's follow-ups, two taken: a copy is the name's only where the word beside it is the rest of the name more than all
of it, by its letters as they are ("Go Go गूगल" for "Go Google" is a repeat; "up वर्क" for "Upwork" isn't), and a laugh
one syllable longer isn't said again ("Ha hahaha" for "Ha haha"). The third stays recorded: a reduplication heard as
another word twice ("धीमे धीमे" for "धीरे धीरे") reads as a repeat; pairing a heard double with the text's by place for
any word would let "computer computer" pair with an unrelated "टिक टिक", a wrong take passing.

Codex, at ed315f2, found a crash (no word beside a copy, an IndexError before the repeat was reported) and four wrong
takes, the currency rule the round before too broad or too narrow: it took the column from a spreadsheet cell
("$B$12" was "12"), left a minus inside a list to the range rule ("+₹500 -₹50" heard "+₹500 ₹50"), knew no currency code
("-CHF 50.00") and parted a plus from its amount. A currency is now a symbol, a short prefix before one, or a code of three
capitals right after a sign, never after a letter (so "GPT-4" isn't a code), and a hyphen is a range only with no space
or spaces both sides. And the laugh rule spared any word fused before a laugh-like word ("Ali Alibaba" for "Ali Baba",
"Baba" being "ba" twice): it spares only the laugh's own syllable. Its follow-up, taken: a letter's name doubled where
an acronym of the text doubles it ("बी सी सी" for "BCC") isn't a repeat. Fable would merge ed315f2; its follow-up, taken:
a hyphen standing apart before a price is a dash, as before a number ("कमरा - ₹500"); "−" apart, or "-" on the currency,
is a minus.

Codex, at a36e927, held three more, and they showed taking the currency away was the weak part: it still took a column
from a cell with one anchor ("$B12", "B$12"), and knew no code before a minus ("CHF-50.00") nor "Ksh" or "Rp". Nothing is
taken away now: a sign beside a currency is moved onto its number and the currency left as written ("CHF -50.00"), a
currency being a symbol, a known prefix before one ("R$", "US$") or a known code, so a cell or "GPT-4" is never one. The
third was the round before's: a doubled letter's name was excused by any doubled letter in the text ("address" excused
"D D N S" for "DNS"; the "SS" of "SSD" an extra S in "USB"): it is excused only where the heard letters' names around it
spell an acronym of the text in order, each acronym once. Its follow-ups, taken: "B.C.C." is an acronym, and a plus
after a prefix moves too ("US$+500"). Fable would merge a36e927 with nothing new, and added a fuzz run of 6,000 random
lines for crashes.

Fable would merge 0033b34 (its fuzz run, now with these forms, raising nothing). Its follow-ups: an acronym in small
letters or with a number or a plural after it is one too ("www", "cc", "CSS3"), taken; a plural said as a letter's name
("एस एस डीज़" for "SSDs") still reads as a repeat, and a currency prefix the transcript drops or writes apart ("$500" for
"US$500") counts as a word wrong, as on main for the second, recorded: the cost of leaving the currency as written.

Codex, at 0033b34, held two more. A minus on a currency the list didn't know ("-NZD 50.00", "-CA$50.00", "-SEK",
"-SGD") was lost: a sign that comes first, on the currency, can't be a cell or a name, so any code of two or three
capitals, or a prefix before a symbol, takes it; the list is only for a code before its sign ("CHF-50.00"), where
"GPT-4" must stay a name. And a letter's name said twice passed as a joined word ("वी वी" sounding enough like "VPN",
"एस एस" like "SMS"): a letter's name is excused only by an acronym's ordered spelling. Its follow-ups, taken: the whole
spelling then counts (the second pair of "CCITT"), names of two words spell too ("дабл ю си си" for "WCC"), and an
acronym in title case ("Bcc") or split by a hyphen ("USB-B") is one.

Fable would merge 2364826, with a follow-up to take soon: Hindi and Bengali write an acronym joined in their own script,
and heard apart ("आई आई टी" for "आईआईटी", "बी बी सी", "सी सी टी वी", "एम बी बी एस") it read as a repeat. Taken: letters'
names are excused where the heard words around them, joined, are a word of the text. Codex held three more. "-R 50,00"
and "NZD-50.00" lost their minus: a sign first takes one capital too, and a code of three capitals before its sign takes
it where the amount has cents, so "GPT-4" and "COVID-19" stay names. "U S B S S D S S D" passed, a pair of acronyms
spelled whole leaving its second word free: both are used. And "J P G P G" passed, letters' names in a run of two
excused as a joined word: a run of letters' names of any length, a part of a name of two words among them ("дабл"), is
excused only by a spelling, and only when each heard letter of it is in one, which may be two acronyms one after
another ("SSD, DVD", sharing a "D") but not a spelling that begins inside the run ("D D N S" for "DNS"). Its follow-ups,
taken with that: "SSD, DVD" and Russian "WWDC" ("дабл ю дабл ю ди си").

Codex, at 7532495, held five, four of them made the two rounds before, and the way out was to narrow, not widen. A
sign first on one capital took the dash of an option ("grep -A 3" heard "-A -3"): a code there is two or three capitals
again, with the one-letter currencies "R" and "S/" named ("-S/ 50.00"). The two decimals that marked a code before its
sign read a version as money ("MS-DOS-6.22") and missed "NZD-1'250.00" and "KWD-50.000": a list of known codes now.
Acronyms of the text could be spelled out of order ("PCI, PC" spelled "P C, P C I, P C", the last "P C" hidden): in
written order now. After a spelling, the scan went past a doubled pair inside it ("I P V P V 6" for "IPv6"): it goes one
word on. And letters' names no spelling took were paired with the text's own doubled word ("U U S B" for "USB, USB-C"):
they are too many, whatever the text says twice.
Fable would merge 7532495; its notes on it ("GPT-4.50" read as an amount by the two decimals, "-A 5" keeping a minus)
went with the two decimals and the one capital.

Codex, at 73de7d4, held five more, the same two kinds, and the currency side of it has a settled shape now. A sign
moves onto the number beside a currency symbol, with or without a short prefix ("-₹500", "-R$ 50,00", "-CA$50.00", "S/"),
on any amount; beside a currency written in letters, only a known code ("-Q 50.00", "TWD-50.00" were missed off the
list) and only where the amount has cents or thousands, as money written with a code has ("50.00", "1'250,00",
"50.000"). So an option's dash stays an option ("grep -EA 3", "chmod -R 755": "R" is a code, "755" no amount) and a
version a version ("PHP-8.3", "R-4.4.1"). A spreadsheet's minus after "=" or "(" on a cell ("=-B12") is kept, as a minus
before digits is. On the acronyms: words of the text spelled were already in the order heard; one run of letters'
names is now excused only by acronyms next to each other in the text, no capitalised word unused between them, so
"USB, USB-C, USB" for "USB-C, USB" doesn't skip the "C"; across runs the order alone, so "IP, IPv6, SSL" (the "S S" run
first, the "I P" pair by another path) is right again, as Codex asked.
Fable would merge 73de7d4, recording one more right take refused: a name on the list of codes hyphened to a number
("PHP-8", "R-4.3", "CAD-2024") read as a minus amount. The cents now asked of a code leave those names alone.

**The word matching cut back (2026-12-03).** Since 9e8f925, when both reviewers had agreed to merge the placement,
`dub.py` had grown from 2,458 lines to 3,158, nearly all of it the voice test's word matching and the repeat check:
each round Codex found a rarer written form (a currency code before its minus, a spreadsheet's "=-B12", an acronym
spelled with a letter too many), the fix for one round made the next round's findings, and none of the forms was in
a real take. Asked how much dubs change, the comparison by language on the 695 real transcripts showed the scores
moved only in Hindi (26 takes main failed now pass) and Bengali (6), and the repeat check flagged 89 takes, all real
but one (a stretched "なあ" before "ああ" read as an extra "あ"). The director called most of the rest noise and asked
for the file cleaned up in this pull request. Measured piece by piece, by Fable switching each off in a copy and here
by rebuilding from 9e8f925's simple version: of everything added after it, only these changed a real result. The
sound check on a loanword (it refuses "Wife" for "vibe" in one Hindi line; 9e8f925 credited any Latin word there), a
word heard as two (three Hindi takes of one line), words deciding the score only where a loanword was credited (the
fix for a regression from main), vowel signs kept when finding repeats and one word heard beside itself (Hindi "हां,
हां", Bengali "না, না": 6 takes), the same word twice in a row inside a stretch heard otherwise (two Korean takes),
and each line compared with what was heard in its own time. Letters' names and acronyms spelled out, currency signs
and codes, number marks, ranges and fractions, negating prefixes, laughs, the alignment table and the rest changed
none. The section is rebuilt from 9e8f925's with those alone: about 190 lines for 780, and `dub.py` at 2,581 (main
2,094). On the 695 real transcripts it gives the same 107 repeats on the same 89 takes as 9f121b2, the same verdicts,
and two more right ones: a Bengali line whose loanword was heard apart from its suffix ("abstraction এর" for
"অ্যাবস্ট্রাকশনের"), which main and 9f121b2 refused. It reads 60 real whole takes (18,200 words) in 1.2 s (9f121b2:
1.4 s). test_18's 400 lines of written forms became 40 of core cases, the real takes among them. What it gives up,
none of it in a real take: a dropped minus beside a currency, "C" for "C++", "install" for "अनइंस्टॉल" and a spelled
acronym with a wrong letter would pass; a Latin name respaced beside a loanword, "आई फोन" for "iPhone" and an
acronym spelled apart lose credit. The rule from here: a change to the voice test or the repeat check is measured on
the real transcripts first, and it earns its code by a result there or a failure a real dub is likely to make; a
written form that might occur is a follow-up, not a blocker.
Codex, on 62239e7, found the real results all kept (757 cached transcripts, the nine Hindi and Bengali voice tests,
the 89 flagged takes against the scripts they were recorded from, placement identical on 35 recordings) and held for
four ordinary mistakes the cut had let through, each found by doubling a word or a line in real transcripts. A word
said twice where the stretch around it sounded right passed ("এদের এদের": 136 of 3,026 such variants in six
languages): a doubled run is excused only where the copy is needed to sound like the text. A whole Japanese or
Chinese line said twice passed (123 of 123 replays): the window around a run heard again grows with it. "we’re" heard
"we are" with a word dropped passed, its apostrophe making it a loanword: a word's letters say its script. And a
false start was credited as a word heard as two ("pro- programmer"): two heard words count only where joined they
sound more like the text's word than either alone ("code base" for "कोडबेस" still does). The real results are
unchanged.
Fable would merge 62239e7: on its runs no real result lost against 9f121b2, none below main, 60 voice tests passing,
210 of 212 real loanword runs credited, 12,000 fuzzed lines without an error. Its two one-line fixes (a long line
said twice without spaces; a loanword said twice inside a run of loanwords, "computer science science") were among
Codex's four. Of its notes, one taken: only a word in another script credited turns a line to words, so a Latin name
of the text heard respaced ("Power Point" for "PowerPoint") can't hide a dropped word, as it did at a226d88. The
550-word test that guarded the old recursion went with it.
Fable would merge c1b4658 with nothing to hold or follow up (all 92 long lines said twice found with times, 527 of
527 short ones). Codex, on c36c7fa, held for one: a word doubled beside a loanword still passed in six of its 3,026
variants ("software पर पर" for "सॉफ़्टवेयर पर" sounds a little nearer the text with the copy than without). Judging a
copy by how the whole stretch sounds kept meeting quirks like that, so the excuse is narrower: a run of copies is
excused only where a word of the text is all of them joined, more than one fewer ("ha ha ha" for "हाहाहा"; "bye bye
bye" for "बायबाय" is a repeat). Its two follow-ups taken: key() keeps a vowel sign after another one (the Latin test
on a mark had dropped it, so Bengali "বলে" and "বলো", "কেন" and "কোন", "হতে" and "হতো" were one key, though no real
verdict changed), and the "we’re" test uses the real English line, which the shortened one hadn't told apart from
62239e7. Codex, on 0873337, found two copies that sound like a compound or a word beside them still excused
("আবোল আবোল তাবোল" for "আবোলতাবোল", "C C compiler" beside "अच्छा": 11 of its replays that c1b4658 refused): the word of
the text must itself be a sound said again ("हाहाहा", "बायबाय", "Huehue"). Fable would merge 0873337 (52 of its 55 doubling cases as meant, none
different from c1b4658); two follow-ups to record, neither in a real take: an interjection respelt and doubled
("Mm mm" for "Hmm") reads as a repeat, like the stretched "Huehue", and so do four "bye" for "बायबाय बायबाय".
Both would merge 502aa4b. Codex: all 3,026 of its single-word doubling replays refused (3,023 by the repeat check,
three under 0.85), all 123 whole lines said twice in Japanese and Chinese found, all 757 cached scores and the 107
archived warnings on 90 takes as at 0873337, the nine paired Hindi and Bengali voice tests passing (four on main),
placement as at 9f121b2 on 35 recordings, 64,000 fuzzed cases without an error. Fable: every real score as at
0873337 and none below main, the same 107 repeats on 89 takes, all 60 voice tests passing, 210 of 212 real loanword
runs credited, placement unchanged, 18,000 fuzzed lines without an error; its last look's comparison with c1b4658
had loaded 0873337 twice, and redone it differs only by the fixes and the follow-up below. Follow-ups, none in a real
take: a phrase of four words or more said twice inside a stretch heard otherwise (doubled() looks at up to three:
one of Codex's 4,730 phrase replays, "AI-native" split at its hyphen, passed at 0.855); and a word the transcript
splits whose first half is the word before it reads as a repeat ("to to day's" for "to today's", "New New York" for
"New NewYork"), which finding nothing in a stretch whose heard words joined are its text's words joined would clear. A laugh stretched past what the text writes ("hue hue hue hue" for
"Huehue") is a repeat, as at c1b4658: the laugh rules went with the cut. The real results are unchanged.

**Checked.** `test_dub.py` 18. test_18 is new: the pause the word times' gap overlaps beside an interword or a
comma's pause; word times 0.4 s late, and ending early; a scoff apart from the words kept; a breath before a word
timed right, with 130 ms and with 20 ms of quiet; speech past a meeting point inside a frame; a sound before the
first words longer than the video allows; a scoff opening the next line, and a short one with a longer quiet after
it; two lines' kept sounds overlapping, and an overlap of quiet alone; a line with no pause kept whole; a rounded
window; repeats in a phrase, a word, a stutter and Chinese, each on its own line with and without times, from an
empty word list too, and none for a number in digits or a word the text says twice; loanwords heard, and wrong
words, numbers (alone or beside a loanword), extra speech and Turkish letters not; tags before and inside an entry,
one repeating a word; a word's own spoken read as its own; the second line's sound sounding where it should, measured
on the rendered voice; two speakers refused; a named voice's own settings, rate per model, and a copied receipt
counted once. Tests 15 to 17 now
give their takes pauses between words, since a tone with none crosses every meeting point, and test_05 refuses a
voice test heard before the repeat check. `test_eleven_pitch.py` 15: tags through eleven.py's own writer and back,
an entry starting on the word before it, a file whose spoken is per word, the names to hear, and each line's
recording span from a real run against the mock. `test_youtube.ts` 88: Chinese lines with "Claude
Code", "C++ Builder" and "ＮＨＫ ＢＳ"; a space inside one timed Japanese entry, "MIT (USA)", "a / b" and "« Bonjour »"; Korean inside Chinese; a fourth
thumbnail; a Short's thumbnails at 1080x1920 and 540x960. The Chinese test fails on 0.17.1's youtube.ts, and the
fullwidth and Japanese ones on the first review's.

**Not run:** no ElevenLabs request; the placement on a real take (the new pause finder was run on the real English
take's clipped boundary, not through `place`, whose layout a two-voice dub doesn't have); the task cases.
