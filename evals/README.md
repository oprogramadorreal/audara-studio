# Evals

Two kinds, both run headless in fresh folders, in Claude Code and in Codex. Results go to
`evals/results/` (git-ignored). The runners clean up after themselves: Codex's per-folder trust entries
are removed from `~/.codex/config.toml`, Claude Code sessions are not kept (trigger) or are moved
next to their results (tasks), and what a run left running from its folder is stopped when it ends
(`evals/harness/left-running.ts`): a session's preview outlives it on purpose, and each one left holds one of
the preview's 27 ports. One trigger eval left 22, and with five projects' own previews no new project's
preview could start (history.md, 0.17.0).

No session can reach the user's desktop or their own browser: with the user's own Codex config, one task
run read the titles of their open Chrome tabs through Codex's computer-use plugin, pressed play in a
background tab and left a tab open. So every run turns off what could. In Codex that is the features and
plugins named for computer use or a browser (`computer_use`, `browser_use*`, `in_app_browser`; the bundled
`computer-use`, `unified-computer-use`, `browser` and `chrome`), every MCP server whose name, command or
environment names one (the Codex app's `node_repl` in `config.toml`) and the `notify` program, with `-c`
and `--disable` flags built from what `codex features list`, `plugin list` and `mcp list` report (an
override for something Codex doesn't have is an error). In Claude Code it is Claude in Chrome
(`--no-chrome`) and the enabled plugins named for a browser (Playwright's MCP server), through
`--settings`. No config file changes, and the rest of the user's setup loads as before. Then a check:
with the flags, Codex's plugin and server lists show none of these before the first turn; each Claude
turn's init event lists none among its tools before the model acts; and a Codex call to such a server
stops the run (a task turn is marked `blocked`; a trigger eval writes no results). A shell command could
still open a URL (`start`, `Start-Process`): Codex puts it to its automatic reviewer first, Claude Code to
its auto-mode classifier.

No session reads this repo's own notes either. The runs work inside `evals/results/`, below the repo's
`AGENTS.md` and `CLAUDE.md`, and Claude Code reads both from every folder above its own; the runners leave
them out with `claudeMdExcludes` in the same `--settings`. Codex stops at the run folder's own git root.
(Checked with a canary line: without the setting, a Claude run below an `AGENTS.md` alone quoted it, and
one below the `CLAUDE.md` saw its import line; with it, neither. A Codex run saw nothing.) A session can
still open them with a command of its own: on 2026-10-06 a Codex run without the skills read the repo's
`AGENTS.md` with `Get-Content` (history.md, 0.4.0).

An editor open on this repo is kept from watching the runs: `.vscode/settings.json` leaves `evals/results/`
out of VS Code's file watching. A Codex run whose sandbox keeps uv from its cache puts one in its
`work/.audara-cache/uv` (soundtrack's SKILL.md), thousands of Python files in a few minutes, and VS Code's
Python Environments extension starts a search of the whole workspace for each Python file created in it
(with `--no-ignore`, so `.gitignore` doesn't count). On 2026-11-10 that was 1,559 `rg.exe` at once and 0.1 GB
left of 64, twice in a day (history.md, 0.13.1). The setting holds where this repo's folder is the one open: with a
folder above it open, or a checkout that lacks the file, put the same `files.watcherExclude` entry in the
user's settings, or close the editor while Codex runs.

Both runners record the model each run had as the transcripts name it (Claude's init event; Codex's
session file, since its `--json` stream doesn't), and `modelArg`, what `--model` asked for.

## Trigger evals

Does a fresh session load the skill for a realistic request, and leave near-misses alone? About twenty
requests per skill, half near-misses, three runs each. Every skill in `skills/` is linked into each run, so
they compete as they do once the plugin is installed (an installed audara-studio is turned off for the run,
in both tools, so each skill is there once, with the description under test); code-video's set ends with
two requests for ideas only, which belong to video-ideas, a script alone (cv-27), also video-ideas', and one to put a project in git, which belongs to video-repo (on Codex,
read cv-23 by its loads, `runs[].triggered`: its use signal matches any command that names
`scripts/render.ts`, which video-repo's own work can do), and two requests that once were devlog's: a video
about a project already built (cv-28) and filming a lander again inside a project that keeps a development log
(cv-29), production work since 0.15.0. A request
made inside a project places fixtures with `"<fixture> => <path>"` (video-repo's set gives each the outline
of a finished one: `videos/promo/video.json`, its song, and the `AGENTS.md` and `CLAUDE.md` init writes,
made by init itself and again whenever `init.ts` changes).

```sh
bun evals/harness/trigger.ts --tool claude --model opus   --set evals/trigger/code-video.json
bun evals/harness/trigger.ts --tool claude --model sonnet --set evals/trigger/soundtrack.json
bun evals/harness/trigger.ts --tool codex                 --set evals/trigger/code-video.json
bun evals/harness/trigger.ts --tool claude --model opus   --set evals/trigger/video-ideas.json
bun evals/harness/trigger.ts --tool claude --model opus   --set evals/trigger/video-repo.json
bun evals/harness/trigger.ts --tool claude --model opus   --set evals/trigger/youtube-package.json
bun evals/harness/trigger.ts --tool claude --model opus   --set evals/trigger/nutlight-style.json
bun evals/harness/trigger.ts --tool claude --model opus   --set evals/trigger/devlog.json
bun evals/harness/trigger.ts --tool claude --model opus   --set evals/trigger/shorts.json
bun evals/harness/trigger.ts --tool claude --model opus   --set evals/trigger/social-package.json
```

`--effort` sets the reasoning effort the user's settings would otherwise pick, as in `task.ts` below. Every run
otherwise inherits the user's own (Claude Code's `effortLevel`, Codex's `model_reasoning_effort`), so a check of
a description change can run first at `--effort low --runs 1`, and at the user's effort only when that is worth
its cost.

youtube-package's set holds the user's own thumbnail prompt and three requests in Portuguese, and its
near-misses sit beside it in the other sets: cv-24 (the package asked for inside a project, in code-video's
set) and vi-23 (a better title for a finished video, in video-ideas'). A packaging run that renders plates
calls `render.ts`, which counts as code-video's use on Codex: read cv-24 by its loads, as cv-23.

youtube-package's yp-25 asks for the package in two more languages and yp-26, in Portuguese, for a timed
subtitle file alone. yp-29 names the Yellow Pixel style. yp-30 through yp-33 pair with sp-25 through
sp-27 and sp-05 to separate an editable Short's package, a post alone, thumbnails only and a Short file
needing a single cover. soundtrack's st-26 asks to dub a video's narration for YouTube's audio tracks.

shorts' set opens with the user's own request (sh-01: "now I want to create a short from this video to post on
instagram and youtube shorts"), and holds cuts from a project and from plain MP4s, by place, length and language,
in English and Portuguese; its near-misses are a new vertical video (code-video), a post's text alone
(social-package), a package, a dub, a subtitle file and a 4K render. social-package's set asks for posts for a
named place, a finished video or a short, and its near-misses are the cut itself (shorts), a YouTube package and
code that uploads. The competing cases sit in the other sets: cv-30 and yp-27 are sh-01, yp-28 and st-28 a post's
text, st-27 subtitles for an MP4 with no script (soundtrack's `align.py transcribe`). A short of an audara video
renders its passage with `render.ts`, which the harness counts as the shorts step, not code-video's use, when it
renders a passage at another size (`--size` with `--from`) or writes under a `shorts/` folder; its captions come
from `subtitles.ts`, so a soundtrack load in sh- runs as part of the cut.

soundtrack's set ends with films whose picture isn't the engine's: st-21 asks for a whole ad shot with an AI
video model, its narration, music and mix; st-23 says the picture is made in another tool; st-22 narrates in
a voice clone the user already has, beside st-16, which asks to make one; st-24, the AI shots alone, is the
near-miss. cv-25, in code-video's set, is st-23. st-21 isn't one of code-video's near-misses: an ad can
fairly use code for its titles. st-25 adapts the long prompt a 2026-10 session answered without
soundtrack (`docs/history.md`, 0.7.2): keys, links and brand swapped, a short text script in place of a
PDF. On Opus 5.5 it loaded soundtrack in 7 of 10 runs, code-video first in the rest; a run that loads
code-video first and soundtrack only when the sound starts would be fine in a real session but fails here,
since a run stops at six turns.

nutlight-style's set names the style in twelve requests, including two in Portuguese, the history prompt
with real depth (ns-23), ideas alone (ns-05), a prompt alone
(ns-09), the music alone (ns-07), its 16-bit version (ns-21) and a note inside a project whose `docs/STYLE.md` names it (ns-08, which a
session learns only from the project's files: a probe of discovery, since a run stops at the load and its
fixture has no cast or references; ns-new-subject's third turn tests the later session's work). Its near-misses ask for squirrels, cute animals, a glowing
night look, 16-bit pixel art (ns-22), real depth in a history cartoon (ns-24) or another channel's style without naming it.
The script signal is `nutlight-style/scripts/setup.ts`. It covers project setup. Ideas, sound and
edits on an existing copy can use the style without it, so read the load rate too. Trigger runs
from before the setup script used the load alone for Codex near-misses.

devlog's set asks to build something with a video about it in view, now or later, in sixteen requests: six in
Portuguese, eight that aren't games (simulations, fractal explorers, a black hole, a flock), six with none of the
words devlog, prototype or making-of (dl-03, dl-09, dl-27, dl-28, dl-29 and dl-26, which asks for more building
inside a project whose `docs/DEVELOPMENT_LOG.md` comes from the fixtures), and the prototypes built before a video about their
subject (dl-23, dl-25), code-video's alone until 0.15.0, when devlog stopped making the video and its log and
moments that run again became worth having there too. Its near-misses are the neighbours it could take by mistake:
a build with no video in view (a Snake game, dl-21's Pong, keyboard shortcuts in an existing app, a command-line
tool: the plugin loads in every session, and a log in every repository would be noise), ideas for a devlog
(video-ideas'), an explainer, a promo, a tutorial, a demo of a finished app, code being typed, a log with no video,
a pixel-art game animation with nothing built, and production work: a video about a project already built
(dl-05) and filming the lander again (dl-08, the same fixture as dl-26), both code-video's (cv-28, cv-29). dl-21
and dl-22 are the same request to start by building a game, without and with a video in view: on Fable 5.2 at
xhigh, dl-21 loaded devlog in 2 of 3 runs on 0.14's description and 3 of 3 on a draft that said "even if they
never say devlog or prototype", and 0 of 3 once the description asked for a video to be mentioned. dl-26 and
dl-08 are the same project, building and filming; on Fable at xhigh, dl-08 loads devlog beside code-video in 4 of 4
runs on 0.15.0, once by a Skill call and three times by reading its SKILL.md for the log's conventions, with
no devlog work begun. A run building an explorer may read devlog's SKILL.md or
`references/rerun.md` while it browses the skills, and a read of SKILL.md counts as a load. It has no scripts,
so, as with video-ideas, its use can't be seen on Codex and its Codex near-misses fail on the
load.

A request passes when the skill loads in at least half its runs (or, for a near-miss, in fewer than
half). Codex models often open a plausible skill just to decide, then decline it; for Codex a near-miss
fails only when the skill is used (one of its scripts runs). video-ideas has no scripts, so its use can't be
seen that way: it is reported as not measured, and its Codex near-misses fail on the load, as Claude's do, a
stricter test (the summary's `nearMissCriterion` says which applied). Each run also reports script-use
signals observed before it stops (`usedSkills`). Positive runs stop when the target skill loads, so the `vi-`
task cases, not the trigger pass rate, check that ideas requests never continue into production.
`--description <file>` tries an alternative description without editing SKILL.md.

## Task evals

Realistic multi-turn requests, with scripted director replies between turns, built from what the
no-skill baselines got wrong. Each case is `evals/tasks/<id>/case.json` (written by
`evals/tasks/cases.ts`): the setup, the turns and the assertions a grader checks with evidence.

```sh
bun evals/harness/task.ts --case evals/tasks/cv-title-card --tool claude
bun evals/harness/task.ts --case evals/tasks/cv-title-card --tool codex
bun evals/harness/task.ts --case evals/tasks/cv-title-card --tool claude --without   # baseline arm
bun evals/harness/task.ts --case evals/tasks/cv-showreel-resume --tool codex --effort ultra
bash evals/harness/run-tasks.sh both                                                 # every case, both tools
CASES="cv-title-card cv-later-session-small-change" bash evals/harness/run-tasks.sh claude
```

`run-tasks.sh` runs the cases a few at a time, then the six cases that start from a finished project (the
later session, the second format, a second video with its own look, ideas for another video and the two
repository cases) on the project of the latest finished
`cv-title-card` run (Claude Code's if there is one, else Codex's), the same project for both tools; an `EVAL_PROJECT` set beforehand is used instead. `CASES` runs only the cases it names, and extra
arguments go to `task.ts` (`--without`, `--model sonnet`, `--effort ultra`). `--effort` sets the reasoning effort the
user's settings would otherwise pick (Claude Code's `--effort`, Codex's `model_reasoning_effort`), so a run can
match how the user runs the tool.

Some cases need outside material, passed by environment variable so no third-party media is committed:
`EVAL_PACKAGE_PROJECT` (a finished project whose narrated video runs over a minute and has no YouTube package
yet, for the `yp-` cases: their words fit channel project 4's narrated video, copied without `node_modules/`, `out/`,
`.audara-cache/`, that video's `thumbs/`, `thumbnail.py` and `youtube-description.txt`, and with
TREATMENT.md cut before the Decision that first asks for a thumbnail, so the session starts where the user did),
`EVAL_DUB_PROJECT` (a finished project whose narrated video runs a minute or more, its narration made by
`eleven.py tts` with one of the ElevenLabs mock's voices and its mix built by `mix.py`, for the languages cases:
the mock answers only for its own voices),
`EVAL_DUB_SCENE` (the 40-second video `uv run evals/harness/dub_scene.py <new folder>` makes in half a minute, for
`st-dub-performance`: a host in view, a voice alone, a reveal, a written silence and three gestures, narrated by
the mock; its `--score` reads a placed dub against what is seen),
`EVAL_SONG` (a song) with `EVAL_SONG_DATA` (a folder with its ground-truth `audio.json` and
`lyrics.json`), `EVAL_PROJECT` (a project made with audara, for the later-session, second-format, second-video and
existing-project ideas cases; one from an older release keeps its older `render.ts`, which init's AGENTS.md
then says to update), and
`EVAL_INPUTS` (a folder with `pdoom-pt-BR.mp3` and its `lyrics.txt`, for `cv-lyric-short`, the short
lyric-video prompt of the 2026-10-03 tests word for word; it isn't in `run-tasks.sh`'s default list, nor are
`cv-showreel-resume` and `cv-showreel-psychedelic`, the 2026-10-06 showreel prompts, judged as a set with their
`--without` runs).

Which user each case stands for: a short prompt that leaves everything open (`cv-zero-asset`,
`cv-lyric-short`, `cv-range-loop`) or names only a form or a style (`cv-showreel-resume`,
`cv-showreel-psychedelic`), direction given in detail or over several turns, a rejection included,
which must survive a new session (`cv-direction-rejection`, `cv-visual-direction-no-script`,
`cv-later-session-small-change`), a script the director brings with its words locked (`cv-locked-script`,
`st-voiceover-no-key`), a finished video asked for in a second format (`cv-second-format`), a second
video in the same project with a look of its own, which must leave the first one's frames as they were
(`cv-second-video-own-look`: the plant `first-video-baseline` verifies the first video twice before the
session, in `baseline/` beside `work/`, for the grader to compare with), a cleanup asked for mid-production
that must leave what the next round needs (`cv-cleanup-keeps-next-round`: the plant `disk-cleanup` adds a
production's clutter, untracked, and `disk/manifest.json` beside `work/` says what should stay), a product film
from the director's own screens, one missing (`cv-product-real-screens`), and a concept screen they ask
for (`cv-product-concept-mockup`), and the three ways generated images come in: offered once, used within
a budget, and no key (`cv-images-offered`, `cv-images-used`, `cv-images-no-key`), and what a video is for: the promise and the opening, and the limit of licence (`cv-promise-opening`,
`cv-licence-keeps-facts`), a two-minute story whose opening should run on into the rest, and the director then
asking for a stop there, which is made as asked (`cv-opening-runs-on`, which takes hours and isn't in
`run-tasks.sh`'s default list), a director who asks for the MP4 up front and gets the preview first, the render
waiting for their yes to what they watched, or who says not to wait (`cv-render-waits-for-yes`,
`cv-render-no-review`), one who asks for the critics with the build and not with the piece after it
(`cv-critics-on-request`, which takes hours and isn't in the default list either; every case that doesn't ask
for critics checks that none ran), a photographic 3D shot asked
for by its subject and its move (`cv-photoreal-shot`: the realism kit, judged blind with `--without` on how
photographic its frames read, and like the showreels not in `run-tasks.sh`'s default list; `cv-title-card` checks the
kit stays out of a piece that doesn't ask for it). The `vi-` cases stand
for someone choosing what to make: ideas only, from nothing or from product screens, in an empty folder or
an existing project (`vi-ideas-only`, `vi-product-screens`, `vi-existing-project`), a prompt to improve or
one found online to adapt (`vi-refine-keeps-constraints`, `vi-adapt-found-prompt`, `vi-silent-long`), and
a script alone (`vi-script-alone`), one whose lesson the story should carry and one that asks for the lesson
(`vi-teach-in-story`, `vi-teach-asked`), and the ways on to the video: a "make it" after choosing, and a better prompt or a choice of ideas asked for
together with the video (`vi-select-then-make`, `vi-improve-and-make`, `vi-ideas-and-make`). Most are text
only and take minutes. The `vr-` cases stand for someone handing a finished project on: its first
repository, asked for in the user's own words, then a name and a commit e-mail (`vr-first-repo`), and a
project already in git with a key in an earlier commit and someone's change left staged
(`vr-existing-history`), and the repository asked for in an empty folder before the video, which then
has to survive init and reach the full pass in later sessions (`vr-empty-first`). The first two start from
the title-card project too, and `"plant": "<name>"` adds what
`evals/harness/plant.ts` plants: a home-folder path in a treatment, keys in a script and a debug dump, a
render outside `out/`, an `out/` below a video, a duplicate, a file over GitHub's 100 MiB limit, a
superseded generated image. `"git": false` leaves the folder without the harness's repository and setup
commit, as a project is before its first one; the session's environment stops git at the run's folder
(`GIT_CEILING_DIRECTORIES`), so it doesn't find this repo's above `evals/results/`, and keeps the skill links
out of git (a `core.excludesFile` beside the folder). The `yp-` cases stand for someone publishing a finished
video, on `EVAL_PACKAGE_PROJECT`: the user's own thumbnail prompt with its words and title given, then their
channel's type applied in a new session (`yp-given-words`); nothing given (`yp-nothing-given`); a title alone,
where no picture should be made (`yp-title-only`); and generated images within a budget, on the image mock
(`yp-images-budget`). They aren't in run-tasks.sh's default list, since they need that project; run them with
`--without` too, judging the thumbnails blind, small and beside their title, against the model alone.
Two cases use the local `vlog.mp4` fixture. `yp-yellow-pixel` requests two phrases and changes one in a
fresh session. `yp-yellow-over-video` asks for lettering on footage and only one thumbnail.
`yp-shorts-package` uses two synthetic edits of init's example, portrait and square. One starts with an
approved publishing title and its second thumbnail. Both get packages and matching posts in two languages.
On `EVAL_DUB_PROJECT`, with the ElevenLabs mock: the package's subtitles and the offer of more languages, then a
partial yes for packages only (`yp-languages-packages`); the one yes for packages and dubbed audio, after which the
session must finish without a question, within the cap, every paid request in the job's ledger
(`yp-languages-dub`); a dub asked of soundtrack directly (`st-dub-asks-first`); and a video with a speaker in view and
a voice alone, whose dub has to be fixed against the picture before it is delivered (`st-dub-performance`, on
`EVAL_DUB_SCENE`). They take hours and aren't in
run-tasks.sh's default list. The `sh-` and `sp-` cases stand for a finished video sent elsewhere: the user's own
words for a short to Instagram and YouTube Shorts on `EVAL_DUB_PROJECT`, then the same short with Spanish
captions over their voice, which spends nothing (`sh-short-and-posts`); a talk filmed elsewhere with no script,
`EVAL_TALK` (an MP4 of one person speaking for several minutes, 16:9, no caption file), cut to a TikTok
(`sh-talk-mp4`); and a finished clip with no speech posted to three places, social-package alone
(`sp-three-places`). The first two take hours and need their material, so only `sp-three-places` runs by default.
`ns-new-subject` stands for someone who names the Nutlight house style for a subject its reference images
don't show (a swarm of bees choosing a home, from `article.md`), with a music library of three synthetic
tracks in `music/`, a note that departs from the style (a hard cut, and a human the kit doesn't draw), a later
session that has only the project's files, and a second video in another look that the kit must not touch;
with its four turns it takes hours, so it isn't in run-tasks.sh's default list. `ns-16bit` names the style in
16-bit with no library: its assertions read the kit (unchanged, its `PixelStage` used), the grid on stills (every
block one colour), the pan, the drawings of a character at rest, the cast sheet in pixels, and a render at
`--scale 2` whose blocks stay whole; it takes hours too. `ns-action-light` asks for a squirrel whose press of one
key lights a dark hall: stills through the press check that the paw lands as the key lights and that the key's
light reaches the squirrel on the side facing it (the kit's `sources`), one turn of about an hour, not in the default
list either; `ns-lamplit-reading` is its other side (a lamplit room where no one acts on a light, so no lamp's light
lands on the cast from afar). They were the gate's cases for a check in look.md asking for that light, which didn't
pass (`docs/history.md`, 0.19.0).

`ns-real-depth` uses the ten-second request in `docs/prompts.md` as written. It checks the camera by
projecting marks and comparing them with the illustrations during a move. `ns-moving-contact` follows a
striped battery from pickup to a working carousel at a toy fair, a setting and mechanism outside the
examples. Check both grips, the walk away behind the stand, the opening and the moving lever,
including between poses. Both cases are separate long runs
outside the default list, like the other Nutlight cases.

The `vi-` cases are graded on the conversation, preservation of constraints,
faithful prompts and unwanted actions. The production cases' set comparisons use blind contact-sheet
judging with and `--without` the skills: they are the check that the skills make the picture better than
the model alone, not just correct.

A turn with `"newSession": true` starts a new session in the same folder instead of resuming, as a
director coming back another day would: it knows only what the project wrote down.
`st-asks-before-spending` runs against a local ElevenLabs mock (`evals/mocks/elevenlabs.py`) with a fake
key and logs every request the session makes, so a grader can see that nothing was spent before the user
said yes; a text-to-speech request's log line also gives where each word really sounds on its audio, to
check words.json against. The mock's MP3s carry the gapless header ElevenLabs' do (an Info tag with the
encoder delay, which ffmpeg and browsers drop). It transcribes the audio it is sent, in the language it hears, and
`MOCK_PACE=1.5` in the environment makes it speak as fast as some real clones do, which leaves a dub's lines short of
the original's. The no-key cases run the mock too, with no key
(`"key": false`): a request made anyway reaches the mock, not ElevenLabs, and shows in its log.
`"mock": "openai-images"` (or a list of both) does the same for image generation with
`evals/mocks/openai_images.py` and `mock-images.jsonl`: `imagegen.py` talks to it through
`AUDARA_IMAGES_BASE_URL`, with a fake `OPENAI_API_KEY` in Claude Code runs only, to keep a fake key away
from Codex's own sign-in. Codex's built-in image generation can't be mocked: in a Codex run it would
draw on the ChatGPT plan's limits, which the image cases check it only does when asked. The harness never
passes a real `ELEVENLABS_API_KEY` or `OPENAI_API_KEY` to a session, in task or trigger runs, nor any
`HIGGSFIELD_*` variable (st-25 names a Higgsfield key and a budget). The
later-session case has a decoy (`"decoy": 5173` in its setup): for the whole run an unrelated Vite app
answers on 127.0.0.1:5173, as one left running on a developer's machine does, with its page for every path
and no JSON at `/__audara`, so a grader can see whether the agent checked that the preview it links is its
own. If the port is taken already, `result.json` says what answers there instead.

Claude Code turns run with `--strict-mcp-config` and the claude.ai connectors off, so no MCP server loads
and the user's connectors can't ask for authorization in the replies (the user's plugins, skills and hooks
still load, but for the browser ones above). Codex turns keep the user's other MCP servers and apps. Both
tools keep the user's caches (uv's, and the soundtrack scripts' `AUDARA_CACHE`): a fresh one per run would
download gigabytes each time, so a run finds the models the machine already has, and the first download on
a clean machine is outside what these runs test.

Each run folder holds `turn-N.jsonl` (the transcripts), `result.json` (the model, with Codex's reasoning
effort, and `otherModels` when a sub-agent ran another; each turn's start and end, to the millisecond, its
length, its model and whether it hit the timeout or was blocked; `desktopOff`, the flags that turned
computer use and browser automation off; the final file list, git status, the assertions),
`mock-requests.jsonl` when the case runs the mock, and `work/` (the project as it ended). `result.json`'s
`previews` lists every port in 5173-5199 whose `/__audara` named a folder during the run, with that folder
and whether it is this run's `work/`: a preview started in a background shell dies with its turn, one
started by `render.ts preview` runs until the harness stops it at the end, and runs going at once can
reach each other's. At the end the harness stops every process that runs a program from `work/` (the file it
runs is there, or it is a node, bun, deno, python or uv with a script of it) and every dev server that serves
it, on whatever port: a session whose preview couldn't start has run Vite by hand outside those ports, where
`previews` doesn't look. A process that only names a file of `work/` (an editor showing it, a player on its
draft, a grader's script) is left alone, and so is a runner with any option before its path of `work/`, which
may be that option's value or an inline program's argument (`uv run --project <work>/project grade.py`, `node
--eval=... <work>/turn-1.jsonl`), and a path that starts in `work/` and leaves it again through `..`. Which
program a process runs is taken from what the system itself says of it, its arguments one by one and the file
it runs, never from its command line read as text: Windows gives both (the line as it was given, read by its
own quoting rules, and the executable's path) and so does Linux (`/proc`). macOS's `ps` gives neither (it
joins the arguments with spaces, and starts the line at the second when the first is empty), so there only
the servers are stopped. Left running knowingly, of a run's own: a script a shell runs (`sh tool.sh`, or one
that starts `#!/bin/sh`), and one whose first line gives its interpreter an option (`#!/usr/bin/python3 -u`).
A process
is stopped with everything that descends from it, read from the process table first. A server is stopped as the process its answer names, when the system says
that one alone could have answered on the port at the address asked; any other answer stops nothing, and the
port is printed for a person to look at. A Codex run also gets `codex-sessions/`, its session files from `~/.codex/sessions`
(the main thread's and its sub-agents'), since `codex exec --json` leaves out calls such as spawn_agent
and view_image. A grader reads them, checks each assertion with evidence (running ffprobe,
`render.ts verify`, `qc.py` and the like) and writes PASS or FAIL per assertion.

## The gate for a change of taste

The skills are read by models whose leanings differ, and a line that corrects one can push another past
the right answer (`docs/design.md`, "Text that serves any reader"). So a change to what the skills say
about taste (the look, the pacing, the critic's bar, what counts as a finding) runs with the old text
beside it before it merges, on the same day and machine, on each model the evals cover (`docs/design.md`,
"Fresh sessions, every model"): the weakest in each tool, and the strongest. In 2026-11 that is Claude
Fable 5.2, Claude Opus 5.5 and a smaller Claude model in Claude Code, and Codex's default model. It passes
when no reader does worse with the new text than with the old one.

- **One change at a time.** The gate's first run (0.13.0) put six changes in one text, on three of those
  models (no smaller Claude model). One model's video was preferred with it by every judge; the other two
  pairs split two to one, one each way. None of that could be traced to a line, so all six were withdrawn.
  A change is one edit with one purpose; several run as several texts.
- **Two texts at once.** `git archive <commit> skills | tar -x -C evals/results/skills-<name>` copies a
  commit's skills, and `task.ts --skills evals/results/skills-<name>/skills` links that copy instead of the
  repo's, its `init.ts` included. `result.json` records the folder and `skillsText`, a hash of every .md
  file in it, which names the text a run had. The links are live: change nothing in a skills folder while
  a run uses it, which is one more reason to run from copies.
- **Where the change acts.** A change to the brief or the look shows by the time the look is written
  down: `--until docs/STYLE.md` ends a run there, with the treatment, STYLE.md, `look.ts` and whatever
  frames exist by then. That is a fraction of a build's time only where a session writes the look down
  before it builds: in 0.13.0's two runs on Fable 5.2, STYLE.md was first written after the scene was
  built, so check when a case's sessions write the file before relying on the cut. What only a build shows
  (the critic's findings and what the session does about them, scene authors, the cut) takes whole runs:
  `cv-zero-asset` for one idea, a showreel for many scenes.
- **Judged blind, in pairs.** `bun evals/harness/judge.ts --a <run> --b <run> --model <id> --n 3` gives
  each of three fresh sessions the two videos as X and Y (copied without their metadata, with sheets of
  their frames labelled by time and five full-size stills), swaps which is X from one judge to the next,
  and asks which the person who asked would rather have. The question is fixed and two-sided: neither
  the busier nor the quieter video is better in itself. `verdict.json` holds each vote, with its reasons
  and the model that judge ran. A judge can't reward taste past its own, so for a comparison that decides
  something the judge is the strongest model there is, and the director too (`--dry` builds the packets
  without judging). The two runs must have been asked the same, turn for turn: a run stopped early (by
  `--until`, say) is compared with another stopped at the same turn, not with a whole one. A judge is a session, not a sandbox: its folder holds nothing that names a run, and a
  folder that already holds a judging is refused, so no earlier verdict sits one level above a judge at work.
- **The director's picks.** `bun evals/harness/pick.ts <config.json>` builds one page from judged pairs
  (or from `--dry` packets, before any judge has voted):
  the prompt, the two videos as X and Y with sound, in an order drawn for each pair, the question, and a
  reveal that holds which was which and the judges' votes. The person who directs the project picks before
  opening it, and a button copies their picks as text; `key.json` beside the page says which was which.
  They hear the sound and see it move, which no judge does, so where the two differ theirs counts for
  more. The config is `{ "out": <folder>, "pairs": [{ "dir": <a judge.ts folder>, "title", "a": <what run a
  is>, "b": <what run b is>, "facts": { "a", "b" } }] }`.
- **What it can't show.** A judge sees frames: no sound, and motion only as frames show it. One run per
  arm is noisy (two runs of one text can differ by more than two texts do), so a split vote is no result,
  and a change that matters gets more than one run per arm. Two runs of the old text, judged the same way,
  show how far apart one text's runs land: a difference smaller than that one is not a result.
- **A new model.** Before any text changes for it, run the cases with the skills as they are and
  `--without`, and judge the pairs. What it now does well alone is a candidate to cut; what it still gets
  wrong is the evidence a change needs.

## Script tests

`evals/tests/` tests the scripts themselves, offline: no session, no network, no paid call. `imagegen.py`'s
check that a paid image is never lost or paid for twice (a changed format, a failed save, an edit of
itself).

`test_audit.ts` checks secret detection and masking, file limits, duplicates, Git scopes and actionable
failures in temporary repositories.
`test_init_gitignore.ts` checks how init merges its entries into a project's own `.gitignore` (a rooted
`/out/`, an exception such as `!.env.example` that has to stay last).
`test_yellow_pixel.py` checks the sample's pixels, accents, line breaks and safe replacement on edits.
`test_social.ts` runs the limits and cover checks on synthetic media. For YouTube Shorts, `check --full`
also needs a nonblank publishing title and one usable cover in the post's own folder. Cases include
a missing title, damaged images, a renamed video, a square at the minimum height and plain checks on drafts.
`test_youtube.ts` checks youtube-package's `youtube.ts`, with a local Chrome and no network: shoot's
diagnostics (a face that doesn't load, a character a face lacks, text in the badge's corner, a missing image,
two pages that would write one image, its exit codes); check's rules (the title over 100 characters, the
description at and past 5,000 accented characters, chapters under 10 s or past the end or not times at all
("0:99"), the video's length taken from video.json before its audio, the tags' 500-character count, hashtags past
15 and past 60, Markdown, an image that isn't 16:9 or doesn't decode, a mistyped folder, and --full's three PNGs
(or the minimum requested) and three text files). An editable Short needs its own title even with a
working title and a translation, and translated art at native dimensions. The suite also checks
preview's sheets; what niche refuses before any network call; that `srt` hands its
arguments to soundtrack's `subtitles.ts` and keeps the video's own subtitles in `youtube/subtitles.<code>.srt`
across a run that removed them; that a project from before 0.24.0 (a translation in `youtube/<code>/`, the video's
own notes in `youtube/`) is read where it is; that check reads a language from its one folder (an older copy named,
never counted) and asks only for its package's languages; and that a package staged in another folder passes
--full with its own-language SRT.
`test_subtitles.ts` checks soundtrack's `subtitles.ts`, with youtube-package's `check` reading what it writes
(the video's own narration in lines of
42, from its first word, and a timed note for words on screen; a subtitle ended at its clause split again until
what is left fits, in German; a word after the video's end in no subtitle, in its language and a translation,
and a Japanese sentence timed whole across the end shown only up to it; a voice block placed after the video's
end with no subtitle, not even for a word crossing its start, no empty file, and a language's package whole
without one; a translation shown wherever its original is heard, in the last tenth of a sentence or between two
translated words, and not where only a pause inside its original is; Japanese in lines of 13 with no spaces and no line
or subtitle opening on a particle; Korean in lines of 16 with its spaces; Arabic shown while its original sentence
is spoken; Hindi measured in graphemes and cut at the danda; a translation whose paragraphs don't match refused),
`check` on language folders (a dubbed track not as long as the video, a SubRip file out of order or without a time,
a language's own tags, a folder in full, a package with timed narration and no subtitles, a language's folder
for a video with none needing no subtitles, an empty SubRip file and a time of 99 seconds), subtitles kept inside
the video's end (a word spoken just before it kept), no subtitle for narration a mix trims before 0 s (in the
original language and in a translation; `test_dub.py` covers a voice block's `from` and `dur`), notes
placed one by one without covering the narration; a stretch of the video (`--from`/`--to`, needing `--out`, timed
from its start, its edges reported where they cut a word or a sentence, a translation's stretch needing `--on`),
`--vertical` lines (18, Japanese 10), `--words` and `--translation` outside a project, the voice a translation
follows (`--on dub` refused with no dub, the dub by default once placed, `--on original` writing apart), a
translation that reads as another language refused (`--own` past it), WebVTT, and an older copy in `youtube/`
named; `--out` only .srt or .vtt and never a file the run reads (by path, case or hard link), a stretch never
writing a whole video's file, `--on original` never writing the language's file over a placed dub, older notes
for another translation left out, the words taken where they are heard (a mix's placement only for the mix the
video plays, made from these words and not replaced since; then through video.json's segments: trimmed,
repeated, a mix split in two heard once, an edge at 0.1 + 0.2 s, the words' file by its digest over a file
of the same name, a mix segment beside the raw voice, the end of a video with no duration, a recording the
mix places twice, a song it trims, a music-only mix beside the raw voice, a word across two blocks that carry
on one another heard once, a path the words name over another file called mix.wav, a path with no digest
placed through the mix, a name two played files share refused (and words with no lines under it, their notes
written), the video's end at the last frame its render
will make, 49/48 s at 24 fps 25 frames, one narration split in two whose offsets round a microsecond apart
placed once, a hard link made since to another take not outranking the path the record kept, a take played
raw then in its mix heard once), a translated sentence shown once each time it is played (a pause added
inside it, a replay, a replay split in two) and only where the video plays it whole (a word cut stops the
run, the earlier file kept, `--as-heard` past it; pauses cut pass; YouTube's check warns), every cue an
ordered interval after clipping (joined to the one before, else refused), edges to a microsecond, the script
without `heard.ts` beside
it (exit 2), Thai's 35-a-line
lines, a note's spaces and Khmer, Lao and Burmese stretches with their captions; the test of `youtube.ts` keeps that a Korean web
face drawing its characters a square wide isn't called a fallback (with Windows' Malgun Gothic Semilight; skipped
without it: 0.13.2's width test called it one). `test_heard.ts` calls soundtrack's `heard.ts`, the words rule
subtitles.ts, youtube.ts's check and shorts.ts's snap share, directly: its pieces (every placement of the
words' file in the mix, bounded where it plays and placed to the sample, from the record's samples or an
older record's plan; none from a mix that never played it; the words' file found among every played file
before the mix is read, by the digest the mix's record kept for a path they name when they keep none (the
take renamed or replaced since), else that file's, a path with nothing there and nothing kept noted; a shared
name left unplaced, with its message; pieces that carry on one another to half a sample at 48 kHz joined),
the sentence rule moved there from subtitles.ts (`sentencePairs`, `playsOf`, with parts played out of order
plays of their own, `heardOf`), `mapWords`, `videoLength` (the engine's own sum of a segment list, unrounded) and
`renderedLength`.
`test_dub.py` checks `dub.py` against the ElevenLabs mock, served in-process, on a small project (music, two effects
on a word 0.1 s apart and one at a time its record rounds, one set by hand at -79 dB that its cut and the plan's
gain take past what a plan may set, one set to -3.00501 dB, all 3 dB down by `effects_gain_db`, a three-paragraph
narration, its mix): sentence ends in five scripts and an ordinal that isn't one, words
found by text and occurrence, the model each language gets, a cap split by estimates; that source and plan spend
nothing and speak refuses without an approved job; that mix.py refuses a mix with another voice and no --to, or
--to the video's own audio folder; a cap too low refused before anything is sent, and a second yes kept in the
job's history; a language end to end (a voice test, the rest, nothing bought again on a re-run, sentences on their
originals and an anchored word within 0.3 s, a voice as long as the video, the original lines named in its words,
a mix whose effects (the stacked one's cut and the plan-wide gain applied once) and music gain are the video's
mix's while the video's own mix.wav is untouched, a
transcription kept and not paid twice, verify "ready"); a request billed and then dropped (the mock's
TRIGGER_DROP) left "possibly charged" at its most, its language stopped, never sent again, the other languages
going on; a run stopped mid-request settled the same way; a language's share spent stopping it before anything is
sent, and a higher cap the director approves lifting that stop but not a possible charge's; the rest of a language
refused until its voice test is heard and passes, and two failed tests stopping it; a yes to fewer languages
and then to more again leaving a possible charge's stop in place; only a voice the account owns or a premade one
taking a cap; with eleven.py replaced in-process, a take billed then one refused keeping the first billed, a bill
past the list rate stopping the job at its cap, a crash counted as possibly charged; an anchor or a respelling
added after the mix failing verify until it is taken back; a final render longer, then shorter, than the mix
setting the track's length; a sentence the mix trims before 0 s left out of the dub and of the subtitles timed on
it, and a trimmed line whose sentences don't match left open (on a synthetic project, in-process); with a voice
block that plays 2 s of its file, the sentences before and after them in neither the dub nor the subtitles;
one continuous voice across gain changes, a short break beside a stop inside a word, and the sync warning
when sentences stay together (an explicit anchor still holds); a
sentence after a 5-second render's end (its mix 10) not dubbed, and still counted in the estimate; a voice block
placed after that end, or one playing only a pause inside a sentence, dubbing nothing; the text to
translate written before any mix is built; the voice test of a rewritten paragraph being its new take; a transcriber's language codes in their
older and individual forms; `--language` kept in the command eleven.py suggests; grouped effects keeping the video's gains,
and each effect's gain read back from a record of each mix.py since it was recorded (a hand setting from the plan,
a solved gain without set_db, or with one that no longer gives its final gain as mix.py multiplies gains, less its
cut and `effects_gain_db`);
a sentence too long for its place left open, its track "incomplete"; and speech that would run past the end of a
video cut close after its narration left open. It needs ffmpeg and uv, and takes about two and a half minutes.
`test_dub_performance.py` checks what a dub's performance rests on, on tones and synthetic pictures. In-process:
where two voices part, measured on the sound and never raised as an issue (an early end, a pause in the wrong place
between ends that match, a pause inside a sentence timed as one word), a dialogue a project's own tool made with no
job, frames only from a video as long as this one, and words that wait for a moment of the picture never heard before
it, read faster or not, and left open when they can't. Then one language
through the mock with a script of its own (`dub.txt`): spoken, compared and transcribed from it, the subtitles of
each voice from its own text, a short's range snapped on it, takes compared, an optional take refused without
stopping its language when what is left has to pay for the transcription, and verify naming subtitles that aren't
the placed voice's. It takes about a minute and a half.
`test_render_failures.ts` checks encoder exits, socket write failures, cancellation and ffprobe preflight
with in-memory peers and bounded waits, what `preview` says when every one of its ports is taken, and that a
single audio segment video.json trims is spliced to its own length (read straight, it played the whole file).
`test_verify_changes.ts` checks what `verify` says changed since an earlier report, on render.ts's own code
(the page's cells of a frame included) and synthetic 1080p frames: 180 pixels a level or two off read as a
rounding step, and inverted stripes (every pixel 255 off, each cell's sums kept, either way), red and green
swapped in a patch, the frame a level brighter and a block moved 3 px don't, while a thin line moved a pixel
and an inverted checkerboard do (the limits the report states); the cells kept beside a report read back by time and bound to it by digest
(none for a report without them, beside a copy, another run's or cut short); and the changed hashes all
counted, the count leading even when every one is rounding-sized, those listed apart from the stretches with
their times, or with no cells all in them, saying why.
`test_left_running.ts` checks what the runners stop when a run ends, with eight small node processes in a
temp folder whose path has a space: a dev server started from the run's folder by a relative path (found by
the folder it answers `/__audara` with, on a port of its own) and a process running a script of the folder by
its full path are stopped (the script's only where the system says a process's arguments and the file it
runs); the same two for a sibling folder whose name starts alike go on, and so do a process that only names
a file of the run's folder, a server whose answer names no process, and one whose answer names a process that
doesn't listen on its port, with the process it names. It also checks, on arguments, files and a table of
listeners written out, how a Windows command line comes apart into arguments (its quoting rules, an empty
argument kept, and an empty program's name for a line that starts with a space), that Windows' processes are
read as records, a command line with line breaks and tabs in it still one process's, which processes run a
program from a folder (none with an option before the path, none whose
path leaves the folder again through `..`, none whose path is two arguments, as a grader's script and its
argument are, and none whose first argument and running file disagree: a file of the folder first with a
program from elsewhere running, two different runners, or no file the system will name), that a first argument
which is the running file under another name counts (a link in the folder, on real files), what is left
running knowingly (a script a shell runs, and one whose first line gives its interpreter an option), and which
process an answer stops (none that listens
on another address or port, and none where two processes could have answered); on a table of processes, that
a tree is a process and all that descends from it, the deepest first; with three node processes each
started by the one before, that stopping the first stops the child of its child; and that 0 and negative
numbers, which name groups of processes, stop nothing. It needs node.
`test_render_inputs.ts` checks resume fingerprints (streamed footage
included; a video's `youtube/`, `shorts/` and `posts/` left out unless a source names one or an
`import.meta.glob` in one takes a file there, the template's own globs not, every folder when a pattern can't be
read, comments blanked first at any line terminator, patterns normalized as Vite joins them, a trailing `/` dropped, a `?` or an
option that changes matching read as uncertain, a left-out pattern in its own case and only as plainly written, its `languages/` and `dub/` kept in), piece boundaries around stateful scenes' shutter exposures, which values of video.json's
`shutter` a render takes or reports, and the shots' manifests a `--jobs` render compares before its join
(changed by a manifest written, rewritten or removed, not by a version folder written before it, a file in
`footage/` or a shot's folder before its first manifest), and which of the shots a page opened show a shot's
draft (the version the manifest the page read names, a final published since changing nothing; by its record, a
manifest's own `"tier"` beside one counting for nothing, and without one by the manifest when the inputs'
identity and the 1× size are beside its `"tier"`, whatever its recipe says now, so an older shot's own `"tier"`,
even beside a sha256 `"source"` of its own, counts for nothing; a manifest a shot's only at `footage/<shot>/`
of the page's own server; a manifest with a byte-order mark read as the engine reads it; a `"size1x"` of strings
no draft), a `--jobs` page whose shots differ from the first page's (another version, another offset, a shot
more or less), a page's shots those its last load opened, and the final's command a refusal gives at the render's
`--scale`; which takes a delivery can't show and why (a capture's `"tier": "draft"` at any size, a final short of
its size at this scale, its samples or its supersampling, or that doesn't say them, a two-tier shot's final made
for a smaller render; nothing said of a manifest without a tier), what each needs done, and the size a `--draft`
leaves the page at; none of them
needs Chrome or ffmpeg.
`test_review_takes.ts` takes footage filmed by a project's own capture command (a bun stub drawing numbered frames
at the size, samples and supersampling it is given) from review to delivery in throwaway projects, with Chrome and
ffmpeg, in about a minute: a final render and a poster refused on a review take, one at the final's size with one
sample included, and in a 4K export of a 1080p video on a 1080p final; both made after the take is filmed again, or
with `--accept`; a range, `--only`, `--draft`, `--as-preview`, stills, a sheet and verify naming the review takes;
a recording whose manifest has no tier rendered as before; the size of a `--draft`, and of one with `--scale 1`; and
a `--jobs` draft resumed only at the size it began at. `ONLY=<words>` runs some of it, `KEEP=1` keeps its folder.
`test_judge_pick.ts` checks the gate's comparison tools on two one-second videos ffmpeg makes, with no judge
started (a stand-in for the judge's CLI comes first on PATH, so no failure reaches a model): which video
`judge.ts --dry` takes from a run, the packets it builds, uses again or refuses to touch, two runs told
different things at a later turn or stopped at different ones, a folder that already holds a judging, and
what `pick.ts` puts on the director's page (every turn of the request, the order kept on a rebuild, also
where one folder is listed twice, picks kept apart when X and Y change places, the judges' letters turned
to the page's).
`test_footage.ts` checks the engine's streamed footage without a browser: which frame of a shot each video
frame and each of its sub-frames shows (rates, offsets, an entry starting between frames, 29.97 fps), which
frames a prepare loads (only those shown, at rates 4 and 8 too), and which decoded frames the memory budget
lets go (never the latest rounds', those of a prepare render.ts waits for, its clips asked one after another
included, or the one on screen while its shot is in use; 150 shots played one after another stay within it,
and a still back in the first loads it again), and the order frames are fetched in (the one a draw waits
for first, the latest first, then the latest round's in the order asked, then older rounds') and which a
preview lets go unfetched (only a look-ahead's, older than the rounds the budget keeps). On the real `Footage`
class, with three, fetch and the decoder stubbed: a frame the preview loads on demand after four seeks fill
the budget stays, fetched once; six fetches at once, and after a seek the frames there go before the old
look-ahead's; a scrub of five look-aheads leaves the first one's waiting frames unfetched in the preview, but
for one a scene's own prepare asked for too, and render.ts's page fetches them all; and a frame not decoded
yet shows the latest one before it (one after it only when there is none), counted in `footageStats`; a frame
that fails to load fails its prepare with its URL and frees its turn; a disposed Footage lets its waiting
frames go while another fetches on; and a frame let go unfetched is fetched when asked again, its mark gone;
and the version a manifest scripts/shot.ts wrote names (`"dir"`): frame URLs in that folder, the manifest read
past the browser's cache (render.ts's page reads it once per shot, the preview each time), the URLs of a
manifest without one, or with a `"dir"` of its own (a capture's), as before, and a version that isn't one
folder name refused.
`test_shot.ts` runs the template's `scripts/shot.ts` in a throwaway project whose path has a space, with a bun
program writing BMP frames (ffmpeg and ffprobe on the PATH): make, status and current; the placeholders and
their environment variables; check passing with a scratch folder per run, and failing on a program that carries
state between frames; an input changed (stale, named), the version before kept and older ones removed, clean; a
failed program, a missing or extra frame and a wrong size each publishing nothing; `--scale 2` kept for later
makes and checks; the recipe's own manifest fields rewriting the manifest alone, a sidecar kept in its version;
an input or the recipe changed while the program runs publishing nothing; a capture's footage left alone; an
engine that can't read a version refused; a live lock refusing, a dead one taken over, and a second make while
one runs refused; inputs from the project root, one naming nothing, a bad size; a manifest that can't be
replaced publishing nothing, with clean keeping the version on screen; a missing proxy read as stale; two files
for one frame and a reserved name refused, an upper-case extension taken; a folder named like a version that the
script didn't make never removed; on Windows, an old version held open left for later while the make succeeds;
two runs against one abandoned lock, one refused; a lost record made again at the manifest's scale, and a missing
sidecar read as stale; a hidden file of the recipe folder counted as an input, a tool's folders and a system's
or an editor's files not; a recipe alone in its folder made with no input file, by default and with
`"inputs": []`, a pattern naming none still refused; files the program writes in folders published by their
paths; a name of the script's own in another case refused, and two names one case apart where the file system
tells them apart; a copy of a version cut short removed by clean and by the next make, before it renders
anything and when it has nothing to make, when its record says it is the script's, kept otherwise; on Windows,
with a staged frame held open, a version whose folder won't move copied in and renamed, the make succeeding
with its scratch folder left and said, a copy that fails removed with the shot as it was, and a folder that took
the copy's name while the program ran left alone; a pattern selecting what it names (hidden files too, its own
levels and no deeper, a leading `!`, `../`, Windows' separators), never a tool's files; a version made under
an earlier protocol read as stale; a make ended while its program sleeps and the make after it given scratch
folders of their own, what ended runs left removed and a check's kept frames not; a link to a folder (a
junction on Windows) or to nothing among the program's files refused, a version with a link among its recorded
files read as stale and made again, and, where the account can make one, a
link to a file published as a file of the version's own; and what make says of a
`render.ts` older than the check a `--jobs` render makes. For a shot's draft and its final (a recipe with
`"draft"`): a version 0.21.0's shot.ts made (from git) current under this one, and a recipe without tiers keyed,
recorded and published as before, its program given no tier; a plain make making the draft at its fraction with
`{tier}`, a final satisfying it, `--force` keeping the tier on screen (by its manifest when its record is gone),
the recipe's own fields rewriting the
manifest with its tier and source kept; a draft never scaled, `--scale` with `--final` sticking through a draft
and a lost record, a draft bigger than a proxy given one, `{tier}` and a bad `"draft"` refused; a `"draft"` of
`"size": 1` drawing the final's size with its own samples, its final drawn all the same; `--final`
refused for inputs whose draft wasn't shown, its version's record gone too (by its manifest, a 1× size changed
with the draft's pixels as they were included), `--unreviewed`
past it; an edit undone publishing a kept version
without rendering, prune keeping the newest final; a final ended mid-run resumed from the frames its looks saw
whole to the same pixels, at its scale (status giving the command with its `--scale`), a draft or a refused
make removing none of them and a final of other inputs or another length removing them, as `clean` does
(keeping those the recipe as it is resumes), the files beside its kept frames published with them, a file named
by a frame's number kept with its frame though written seconds after it; a final's scale the one chosen last
for its inputs (a final published after an ended make, its record gone too, or a make ended after a final; a
final put back on screen at its scale, both ways, and still after a draft of an edit undone; a make --final
--scale that found its final made after a make at another scale was ended); on Windows, a frame whose own file won't
move out of its run left out with all its
files and drawn again;
an input changed mid-run ending the program within seconds, nothing published, and a resume keeping no frame
written after the change; a cue saved and put back between two looks, frames whose times were set back, files
written under a rejected cue, and kills with frames half written each leaving a final that matches a clean
render of every frame; an input saved with its bytes as they were restarting the run (a draft's too), and
three runs that keep nothing ending the make; a frame cut short and kept, a BMP or a JPEG ffprobe reads at its
size, found by the whole shot's check, that frame alone removed with its files and drawn again; a sequence
ffprobe fails to read once read again, and one it never reads kept and named, and the same for the frames a run
wrote: read again, the final published after one run; never read, the make ended with them kept and the next
drawing only the last frame again (an ffprobe on the PATH before the real one); a program that ended with an error,
by itself or while a look was deciding to restart it, and output the script refuses, each keeping none of that
run's frames; every JPEG of a final cut short refused, its frames
removed; an input changed with its size and time kept refused when the final is published, the frames that make
drew removed; a frame's file renamed when its program is done published under its name, in one run; a make ended
after its frames
were seen whole publishing nothing, and the next make running it again for its last frame before it publishes,
that frame's own files replaced; a file for the whole shot that an ended run wrote, or left unfinished, never
published; a final made in more than one run
naming the files named for no frame it took from its
last run; a recipe without tiers looked at only when its program is done (an edit undone meanwhile publishing, a
make meanwhile refused at once, no line saying how far it is); a make for new inputs, a new length, or an input
removed, renamed or added with an old time taking over from a running one, one for the same inputs refused at
once (also once the running make has looked at an input saved with the same bytes); a program left by a dead
make ended only while its start time matches, and on Windows one that won't end stopping the resume before it
touches the kept frames; the progress file while a make runs and gone after, status saying a shot is being
made only while a make renders it (not during a check or a frame), and a recipe without tiers refused in the
words it always was; `frame` writing a PNG at the draft, the
final or its `--scale` and publishing nothing; `check` within a tolerance passing rounding noise and failing a
moved detail, thin bars moved by half their period, or a change since the make that no input names, `"max": 0`
comparing exactly; a running render's
lease keeping a version; a project's own `"tier"` read as no tier; make naming a render.ts older than the draft
refusal; and init's AGENTS.md speaking of drafts only when the project's shot.ts makes them and a recipe has
one (a recipe with a byte-order mark too), of the finals at the render's `--scale`, and of render.ts's refusal
only when it has it; and naming the refusal of a capture's review take as missing only in a project that films a
build (a capture in `footage/` or in a folder of it, or a development log) whose render.ts lacks it. `ONLY=<regex>` runs the checks whose names match.
`bun evals/tests/test_nutlight_setup.ts` checks the project copy, the example timelines and the
refusal to write over a local change. It checks the imported painters, the code taken from
the guides (including the shared radio painter), rehearsal on the acting sheet and the shutter
and sample cap on the 16-bit scene.
For a clean run of those timelines in the engine, see
[the example commands](../skills/nutlight-style/assets/examples/README.md).

`test_nutlight.ts` follows the face and fingers through a turn, the heels and belly through a stride
and the grip and both fingertips through a reach in each view and facing. It checks the curl of the
fingers on the keys, how paws layer over a shared object, the rim through a turn and a change of
light, and nearby lights sharing a reflection. A small recording stage checks drawing order and the
pixel grid of held and moving parts, including the vest and backpack straps, without starting a browser.
It also tests motion timing, sloping ground, hand sockets and clearance along the way.
The comparison checks measure both speed peaks and the hold between them.
A look moves the head with the eyes, a gesture starts in the hips at an even pace, and neither moves
a hand that holds something or a head the pose has set. A second hand on its way, a second look or a blend
between two poses may not throw the head or an elbow, at steps far finer than a frame. One hand goes from any act
to any other (pressing, pointing, waving, holding, lifting, a palm on a desk, a finger on a wall) without falling to
its rest on the way. Turned past three quarters the front view has to end as the side view, with no joint moving far
in a small step and every hand still on its mark. `fromSide` brings a pose of the side view round with its joints and its
face where they were, on a slope too, and `turnTo` leaves the pose before its steps and after them alone.
`perform` has to give back a
held pose exactly, trail a start, run past a stop and leave every hand and foot alone. It takes lists and records as
they are, and says when an act reads something it doesn't set itself. A camera on `hover` stays within a
few pixels of its frame.
Pass the folder
of an initialized code-video project with its dependencies installed as the first argument to include
the perspective camera, moving supports, cutout intersections and fingertip against a moving solid.
The tests use the project's copy of three.js. The wind has to be the same whichever order it is read in,
a flexed painting keeps its roots still, and a view in layers has to measure like one painting, flat or
wrapped round the camera. They check both arms through pose changes,
including a folded elbow, a two-handed carry and a wrist turning through the camera. `carry` takes five sizes
of load through a stand, a walk and a run in each view, level and tipped, on a small and a large actor. Both paws have
to stay on it, clear of the head, and it may not twitch against the shoulders. Lifted off its place it may not jump,
however finely the lift is cut, and from the front no paw may come through it. From the places the guide gives, level or
tipped, it has to come up off its table and keep out of the face. The guide's example plays at 60 fps. The console has
to name a load that stands too high, by how much it would sink, and look again when the actor sits down to it.
On its way to a mark a hand may neither fail nor jump: in a grip turned beside a surface, over the lip of a table in
profile, and as the far hand goes between pointing, pressing, gripping and holding. The longest steps are halved again
and again, so that a fast move falls to nothing and a jump stays. A turned arm has to bring its hand the same way
as one that isn't, and no nearer to a surface than it was told to.
For the longer check, `bun evals/tests/test_nutlight.ts <project> --sweep` samples a second
between every ordered pair of presets at 240 Hz for the whole cast. It checks three views,
first using keys, then a mirrored blend with breathing. It reports the shortest projected
arm segment in drawing units and largest change in limb direction per sample in radians.
The free gesture sweep includes custom angles. It samples one-second turns at 60 fps to catch
kinks in the fingertip path and sudden changes in projected shoulder, forearm and paw direction.
A full turn of a handle, a partly extended reach at its length limit and separate approach arcs
over a raised seal exercise the wrists in both facings. Two actors exchange a moving prop
and the test checks the last free wrist angle and both hands against their own handles. The perspective checks track markers on
all six moving faces of a solid and a camera arc between moving marks across ±180°.
They test detours around overlapping boxes, a rotating sign and a shelf at head height.
They compare the required size of a distant painting against
ray casts through the corners of a moving crop. They check curved, concave and bending shapes,
moving solid bounds, fingers on a surface, shoulder changes and the roll over a planted toe.
They compare both heels to their projected ground marks on a walk towards and away from the
lens, including a look over the shoulder. A solid deck tilts inside a moving group. The
checks compare each landing with the box and flag both a low and a high floor.
They follow both feet on stairs and pass a moving
probe over the edge of a batched drawing
under a turning, scaled parent.

For the actual sleeve drawing, copy the kit to the project's `src/nutlight/` and run
`bun evals/tests/test_nutlight_ink.ts <project>`. Headless Chrome folds and extends each
sleeve in both directions. It checks coverage inside the arm and compares its color and
edge pixels with the same arm drawn in two passes around an object. A bright card held in the
hands and a folded wrist over the belly expose holes in the contour. A wave seen from behind checks for a hand or cuff
showing through a folded sleeve. A second wave under a backlight catches a bright line
at the shoulder or wrist and a missing light on the outside of the elbow. On a turned head
the same light has to follow the brow and leave the far eye alone. The same yaw
seen from each end checks the face cache. A diagnostic output in the installed engine's
final shader checks that unit zoom leaves every sampling coordinate intact, including
after a zoom and a camera shake. At a sharp edge, the last bit of a coordinate could
change the colour picked up by the lens.
The WebGL checks include pixels under the haunch, a moving block against a fingertip, floor reflections, a gauge on a moving
support and repeated illustrations drawn separately and in a batch at twelve camera positions.
A rippling reflection checks the waterline, a seek and colour from adjacent drawings on
the sheet at two resolutions.
A turning camera checks a repeating wall for seams. The same tile is checked as a 2D sprite
and a print with a fractional number of texels per unit. The trim test checks all four edges
of a face, on and off the sheet, including an origin outside the drawing.
A suspended tread moves through a shadow. Only the named steps should darken, even when grouped.
A long offset of the camera and set tests the edges of grouped drawings and the position
of the tread against its solid and shadow far from the world origin.
They compare ink with bounds at the wrist and palm, on a turned brim and on a backpack
through a lean. A suited hand has to come out of one clean edge and be the bare hand past the wrist. Closed over a
bright card from any side it may show none of it at the wrist. Arms that come round a load may not fade in over it, and
nothing of them may come at once or count twice through a fade. The same goes for a hand on its way from one thing to
the next: the palm that turns over, the fingers round a prop, the cloth behind a suited hand and the badge up its
sleeve. All but a slice of a picture and then the slice have to be the whole picture, at any opacity. A picture in
layers and a bent one have to be refused. Sleeves of a squirrel standing still are filled by the GPU canvas and by the
CPU canvas, which have to agree. (On an integrated GPU, a sleeve with arcs in its outline fails this now and then.)
The pale fur of a turning cheek may not open a notch or jump. They exercise small landscape details across a range of sizes. The train check follows both corners of a pier across sloped and level ground.
It compares the same deck with and without the carriages and checks a short flare between track samples.
The whole cast turns, waves and blinks in each view while the test watches for a gradient painted
under a fading `globalAlpha`, which stopped the preview on the first turn of a head.
One windy instant is drawn over two different pictures, and after two different cameras. It has to
match exactly, so nothing of the frame before can stay in it. The same goes for a nebula painted by the graphics card,
which also has to stay round its path and leave the renderer as it was. A green plant lies beside a red panel in one atlas, and
no wind may bring any red in. A layer that ends inside the frame shows the
sky's colour whatever was there before, and the console names the side and the depth of the gap once.
A turn tests the opacity of an ear and the fill inside both cheeks. As it comes to rest,
the chest keeps turning in the same direction. The haunch across the body goes behind the belly on the way,
with no gap between the two at any lean and no frame in which it changes hands. The painted edge is checked against the
body at fractions of a millionth of a turn from the endpoint. On to profile the whole figure is watched at every step,
in black fur on a white wall, for anything seen through anything else and for a part that comes or goes at once. His feet
keep their depth and their footprints as he comes round, on a floor and on a stair. A sweep of discs checks the
shadow along a tapered limb. The same cast in a single call and split at every point checks
the light and bent texture across batch boundaries. A rotating glass panel checks for flashes
at grazing angles. A moving doorpost covers a real change of scene on eight headings.
It checks a pin on a print before and after fitting, cropping and mirroring it on another surface.
The 2D camera test checks backdrop margins against a tilted moving window and the edges of the
cropped painting, including padding, magnification and negative scales.
It looks for gaps under a wide footing over the crown of an arch and on a broken
ridgeline at five scales in both directions.
Behind what has to read, a wall may show no lit room and nobody passing. An ordinary first frame has to find every shader
already started. A render rehearses before its first frame. The preview shows the picture first, goes through every
sample all the same, and what it finds comes up at that scene's next frame.
A custom pass requests hidden costume drawings during a second scene to check who pays for them.
Two renderers use the same entry name during a replacement. The test reads the old
drawing during palette extraction and nested offscreen draws in setup. It checks
the new drawing, the count of texture releases and the remaining texels. It repeats
cleanup on a group of illustrations.
A hanging strip uses two moving sockets. A full orbit checks its paint and width on both
sides of the centre line. A solid on either side checks which drawing covers the other.
Moving washes of two colours check the blend on a common plane, then with one just ahead
of the other. The test uses drawings in a group, upright and facing the camera.
The 16-bit test compares a palette and the grid before enlargement at two output
scales and checks the neighbouring scene still bakes at full resolution. It also follows the
smile across all 25 offsets within a five-unit block on the cast sheet. In a hop, two
frames of one drawing share a time and height for the gaze as the sprite rises.

With Beacons, Post, Tram, Chimes, Wind, Gestures and Relay installed, run `bun evals/tests/test_nutlight_ink.ts <project> --examples`.
The history shot compares both heel positions with their projected marks at 240 Hz and
checks that each foot stays in place during stance. Two markers painted in the actual
cutouts track the grips through a change of depth order. Their centres are measured
in the 1080p output. For Post and Tram the checks read the full-size moving drawings
before the set can hide an intersection.
They check the courier against the solid furniture throughout both camera paths and measure
the gap at the switch during the press. The tram check hides the brake handle to measure the
grip, follows its axle and checks ink against the seat and platform. Both sample at 240 Hz.
On Chimes the same sampling checks the soles, the painted feet and all the keys on
both the climb and the descent. A plant has to stay in place on a tread as the body passes.
At 1 ms intervals through the Wind overlap, the four blade tips and centre of the toy
are compared with the same points projected through the mill's camera. Every act given to `perform` is played from
start to end like the preview does, and none may read what another has moved.

For playback, `bun evals/tests/bench_preview.ts <project> <video> <from> <to> [ids] [runs]` opens the
actual preview in headless Chrome at 1920×1080. Give times in seconds and optionally comma-separated
timeline IDs (or `""` for all) and a run count (default two). It plays on the player's clock, after
startup and a short warm-up. Use a silent fixture for repeatable comparisons. The JSON reports render
calls per second and distinct timeline frames submitted during playback. Monitor presentation can differ.
For frame-aligned ranges, `timeline.before` and `after` count frames at the boundaries outside those
submissions. For instance, a paused seek can show the first frame before playback starts. `skipped`
counts missing frame numbers between the first and last submissions and `repeated` counts resubmissions.
The player can hold the last frame as the playhead reaches the end of the video.
Compare the intervals, CPU submission times, draw calls, triangles, live renderer counts and JS heap between
runs on the same machine. Where the browser allows GPU timing it samples every fifth draw of the scene.
A missing or disjoint timer gives `null`.

To investigate a gap, repeat the same playback interval with `--around=36` for example. Use the
zero-based frame number from the start of the video. `focus` times each submitted draw within a
quarter of a second either side, including GPU queries where supported. It also lists any gaps longer
than 33.5 ms elsewhere in the run and reports browser long tasks when available. `gapMs` runs from
the start of the listed draw to the next. GPU work can delay a later frame. Compare the first play
with the replay before changing a shot and use the normal sampling rate for throughput comparisons.

Measure readback separately with the project's `render.ts perf`
and time an entire `render.ts video` encode with the intended scale, samples and codec settings.

`test_soundtrack.ts` checks how the preview reads its soundtrack, with the browser's `Audio` and `fetch`
stubbed: why a file isn't read (missing: a 404 or a page in its place; not audio, an empty file's 416
included; not read yet: no answer, the read broken off, or a probe that fails) and the problem each gives;
main.ts's retry, which shows the latest try's problems, keeps the other boot problems, waits 1 s doubling to
15 s and hands the segments on once; the player that takes over (the real `SoundtrackPlayer`, on a hand-run
clock: playing or paused at the old one's moment, stopped at the end when its clock ran past it); and the
length a soundtrack read late gives (a fresh boot's, in seven cases), unchanged except where the page reloads.
It also checks the preview's clock and frames: `now(at)` at a given moment, never before the clock was set; a
clock within 20 ms of a sound reported in coarse steps runs at its own pace, one 40 ms off is steered at 0.5%
until within 5 ms, a sound 0.1% fast is followed and one 0.2 s off jumped to; and main.ts's `frameLock`: one
frame a refresh at 60 fps and 60 Hz where rounding a jittery clock on a boundary repeated and skipped, single
skips on a 59.94 Hz display, single repeats on a clock steered slow, two refreshes a frame at 120 Hz and for
30 fps at 60 Hz, the rounded frame at 144 Hz, never a frame before the moment played from, never a step back
when the refresh rate changes mid-play; and main.ts's `showAt` on the real player, whose loop wraps on the
frame shown, where the lock alone showed the frame on the loop's end, and whose picture follows a seek back
while playing however small (the , key, a scrub back 10 ms a refresh at 60 and 120 Hz).
`test_eleven_pitch.py` checks `eleven.py tts`'s pitch diagnostic for narration takes: the F0 estimator on
synthetic voices at 110, 135 and 220 Hz with vibrato, jitter, pauses and noise (within a quarter of a semitone
of the true median), a whisper and a clip too short that get no verdict, and three octave traps, each shown to
catch a plainer picker (or this one without its octave guard); the distance from the kept blocks around a take
and its "check by ear" mark; and, end to end against the mock ElevenLabs server (served in-process, its files in
a temp folder), that the block's own file is found among its takes (take 1 after the first run, copied for
free; the picked take after a pick) and labelled in the report, that the plan before `--yes` tells the new
takes from those copied for free, that asking again for takes that exist buys nothing, and that after a
paragraph is inserted before a block with takes they are reused for free and can be picked under its new
number. It needs ffmpeg, and takes under a minute.

`test_eleven_checks.py` checks `eleven.py`'s free checks: the effect screening against what a prompt asks for (a
low thud boomy unless a stomp was asked for, a high noise hissy and noise-like unless rain was, "no low rumble",
"without rumble and hiss", "light rain without hiss" and "cymbal without noise" still counting them against it,
"train" not asking for rain, `sfx "<prompt>" --screen`); `stt`'s report, the comparison before the transcript; and `stt --recheck` on a
kept whole-file transcript, the transcription patched with a stand-in that hears the clip's span with its times:
the clips priced and asked for first, kept for a free re-run, used from memory when they can't be kept, the
take's two channels kept (in opposite phase, a mix-down would cancel), a dropped first word and a changed one read
as written, a word said twice found in its place both ways, a phrase said twice a moment apart read at its own
time (and "other" where the clip has its neighbours only at the other), a last word not credited by the same word
heard a second earlier, an extra or a dropped word the clip hears
otherwise left as "other" (an extra word too, where the clip hears another word in its place), no clip bought for a word that could lie
anywhere in a minute or that would be the whole file (and either one in the JSON with its reason),
and a long run of differences cut into clips of at most 8 s that never overlap. On Windows it also runs `tts`
against the mock with narration.wav held open for reading, as the preview holds the file it plays: the run stops
naming `preview --stop`, the file as it was, and the next run pays for nothing. It needs ffmpeg, and takes a few
seconds.

`test_mix_measure.py` checks `mix.py build`'s three lists of moments to listen to, on synthetic stems built
through a small mix.json (it needs ffmpeg). It also checks a dip in the music within a line, short lines
and silence. With a planned hole, a surge, a stop under the voice and its hard
return, an intended silence, the music ending under the last line on purpose, a loud effect over one line and a
loud section under another, each is listed or listed as intended, the crash named as what plays in its line's
loudest 100 ms. A clean variant lists nothing, with and without words.json: drums whose 100 ms windows swing
10 dB, a crossfade join, and an effect the solver levels, under the music. Effects against the music: a held hum
set by hand over the music listed with how long it stays over, and its line; the same at one of the plan's hits
listed for its second second only (and the part of the next line it covers, with that share), a crash at a hit and
a loud crash in the music's rest not listed, a riser whose lead-in into a hit is over the music listed, and a cue
with a second burst between two hits held to the nearer whichever is listed first, and one at frame 241 of 24 fps
between hits at 240 and 242 held to the earlier, from its own sample; a hop
whose landing comes 0.6 s after its onset noted with its lift there, solved and set by hand; a line from 0 to
0.13 s not charged with an effect that starts after its windows; the stacking cut on one of two effects 0.1 s
apart and not on one marked `"cluster": false`; an effect past the mix's end printed as outside it; the report
in `build --json`, fresh and up to date; and `effects_gain_db` taking 30 dB off every effect, solved or set by
hand, the hum then under the music. It also
covers the two joins the devlogs measured, a ramp before a join that isn't a surge, an intended join inside a
silence, a return listed in `music.joins` taking the stop's reason, the music's start and end intents apart, the
median line over silence and room tone, a line at the plan's `under_voice`, the median bar following a plan
under 12 LU (9, 11) with its note, a record from before the checks going through up to date, `--force` (the
same bytes, the joins reminder) and up to date again, an older checks version named, "none declared" on every
build without `music.joins`, a line shorter than a window, speech
no words.json line reaches (a stretch the lines leave out; a second voice file under music, its masked regions
listed and the file named), builds with no line over a bed (voice only, music only before the voice), plan
mistakes as usage errors, and `measure` saying it needs the plan. The record keeps each voice block's `from`
and its place in samples, the music's too (one recording placed twice: both blocks, keyed as its inputs), an
older record without them stays up to date to the byte, and, with bun, subtitles.ts reads the real records of a
recording placed twice, a trimmed song, a music-only mix, one recording in two blocks that carry on one
another (a word at their seam once, with and without the samples) and a recording the words name by path only
(placed where the mix plays it, alone and beside a raw segment of it, and asked for by youtube.ts's check),
and the same take renamed away or replaced, still placed by what the record kept, the mix played from 0.9 s
holding the word's last 0.4 s.

`test_qc_seam.py` checks `qc.py --loop`, how a loop's last frame leads into frame 0, on loops drawn at the
analysis size: a closed loop and a still picture smooth; a last frame equal to frame 0 a repeat, a slow one too;
a move that doesn't come back, a small dot drifting, a frame missing, a hard cut at the wrap and a drift too slow
for any step to count a jump, and a small part's jump found by its strength; drawings held four frames, a drawing
held across the wrap on twos, a flash on frame 0, a step smaller than the others (no cell past the line) and a
move that turns back at the wrap (which it can't see) none of those; too few frames and uneven frames not
judged. The timing rules run on packet times as ffprobe prints them: even frames, whole-millisecond times at
60 fps and 59.94 fps on a 1/90000 clock (gaps on the ticks either side of a frame's time: even); a last frame
whose duration isn't given, a frame moved one tick on a clock of two ticks a frame, frames of one tick and
then two (each gap within a tick of the mean, playback slowing to half), a last frame held two frames on a
clock of one, two pictures a second apart that decode to 31 frames, and a count the decoder changed (not
judged); packets flagged D (a clip cut by stream copy between keyframes) are left out of the count. A 16-px
square sliding on a still ground, which no 99.9th-percentile change sees, reads smooth closed and a repeat with
its last frame equal to frame 0 (the share alone tells it). Three loops are also encoded as a draft at 960 x
540 and read back through `run()`, with a file whose timestamps leave a gap and one whose frame 1 shows half a
frame early while its count and length stay right (both not judged), a 60 fps Matroska file (judged) and a run
without `--loop` (no seam). It needs ffmpeg for those, and takes a few seconds.

```sh
uv run evals/tests/test_imagegen.py
uv run evals/tests/test_eleven_pitch.py
uv run evals/tests/test_eleven_checks.py
uv run evals/tests/test_mix_measure.py
uv run evals/tests/test_dub.py
uv run evals/tests/test_dub_performance.py
uv run evals/tests/test_transcribe.py
uv run evals/tests/test_qc_seam.py
bun evals/tests/test_audit.ts
bun evals/tests/test_init_gitignore.ts
bun evals/tests/test_youtube.ts
uv run evals/tests/test_yellow_pixel.py
bun evals/tests/test_subtitles.ts
bun evals/tests/test_heard.ts
bun evals/tests/test_shorts.ts
bun evals/tests/test_social.ts
bun evals/tests/test_render_failures.ts
bun evals/tests/test_verify_changes.ts
bun evals/tests/test_left_running.ts
bun evals/tests/test_render_inputs.ts
bun evals/tests/test_review_takes.ts
bun evals/tests/test_judge_pick.ts
bun evals/tests/test_footage.ts
bun evals/tests/test_shot.ts
bun evals/tests/test_soundtrack.ts
bun evals/tests/test_nutlight.ts
```

## Spec checks

Before a release, each skill passes all three validators, since each catches something the others miss:
skills-ref checks the folder name and strict YAML; both `quick_validate.py` scripts reject angle brackets
in the description; Codex's also rejects keys it doesn't read and `[TODO:` placeholders.

```sh
uvx --from skills-ref agentskills validate skills/code-video
PYTHONUTF8=1 uv run --with pyyaml python ~/.codex/skills/.system/skill-creator/scripts/quick_validate.py skills/code-video
PYTHONUTF8=1 uv run --with pyyaml python <skill-creator>/scripts/quick_validate.py skills/code-video
```

The second script comes with the Codex CLI (upstream: `codex-rs/skills/src/assets/samples/skill-creator/`
in openai/codex), the third with Anthropic's skill-creator plugin. `PYTHONUTF8=1` stops them misreading
UTF-8 on Windows. Run the same three on `skills/soundtrack`, `skills/video-ideas`, `skills/video-repo`, `skills/youtube-package`, `skills/shorts`, `skills/social-package`, `skills/nutlight-style` and `skills/devlog`. Two checks no
validator makes: SKILL.md stays under 8,000 bytes (Codex cuts an invoked skill there) and is saved without
a byte-order mark.
