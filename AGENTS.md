# audara-studio

A plugin for Claude Code and Codex with nine Agent Skills; `skills/` is the product. `skills/code-video/` makes
the picture (SKILL.md, references, scripts, and `assets/template-webgl/`, the engine `init.ts` copies into each
user's project); `skills/soundtrack/` makes the audio and its timing data, subtitles, and a narration's translations and dubbed tracks;
`skills/video-ideas/` (text only) helps choose what to make and writes a starting prompt or script;
`skills/devlog/` (text only), while something is built with a video about it in view, keeps a development log
and the moments worth showing runnable again at any size, for code-video to film later; `skills/video-repo/`
puts a project in git for someone else to clone and render; `skills/youtube-package/` makes a finished video's thumbnails, title, description, tags and subtitles, and the
same in more languages; `skills/shorts/` cuts a short from a finished video (9:16, captions burned in, a file per
language) and leaves the original as it was; `skills/social-package/` gets a video or a short ready to post on
YouTube Shorts, Instagram, TikTok, X and other places; `skills/nutlight-style/` (loaded only when the style is named: text, reference images and
a code kit a project copies, the squirrels and the stage they live on) directs the Nutlight house style through
the other skills' steps. `evals/` tests all nine. `docs/design.md` says how it works and why, `docs/history.md`
how it got there, with the evidence: before changing a behavior, search them for the topic and read the
section it lands in (a heading, or a bold label and its paragraphs), since most choices answer something that
once went wrong. `docs/research/` holds dated research snapshots, not current behavior:
they aren't updated as it changes. `docs/prompts.md` keeps tested example prompts for people, each entry a record
of its run; no skill reads it.

## How we work
- Simple and effective over complete: a tool joins only when it clearly earns its place. Free tools first;
  a paid one is a last resort, with its license or cost stated.
- The README stays short: what it is, install, first video. Details go in linked docs.
- Python only through uv (`uv run`, PEP 723 inline dependencies).
- Skill text says what and why, in plain words, never MUST; the director's words outrank its defaults.
- Ask the user plain questions about what they will see or pay for; make technical calls yourself and say
  what you chose.
- Don't name the user's other projects (their folders, videos, titles or characters) in skills, docs, evals,
  commit messages or PR text: say what they were ("an 8-minute explainer").

## Checks
- Each SKILL.md stays under 8,000 bytes (Codex cuts an invoked skill there), has no byte-order mark, and
  passes the three validators in `evals/README.md` ("Spec checks").
- Eval cases live in `evals/tasks/cases.ts`; `bun evals/tasks/cases.ts` writes every `case.json`. Don't edit
  those by hand.
- A change to what the skills say about taste (the look, pacing, the critic's bar) runs the gate in
  `evals/README.md` first, one change at a time: the old text beside the new on every model the plugin
  supports, judged blind by fresh judges and by the director. Prefer a check on something rendered to a
  line that says which way to lean, and name no model in a skill (`docs/design.md`, "Text that serves any
  reader").
- A behavior change updates every place that states it: SKILL.md and its references, the AGENTS.md section
  `skills/code-video/scripts/init.ts` writes into projects, the README, the eval cases, `docs/design.md`
  (edited in place: what it does and why, and what was turned down; the mechanics stay in the skills and
  code) and `docs/history.md` (a short dated entry at the end: what prompted it, what changed and where that
  now lives, the evidence that decided it, and what was left out or not run, as each applies). Review rounds,
  test tallies and session narration go in the pull request, not the docs.
- Include the version bump in the same PR as changes to the shipped plugin, including skill text,
  references, scripts and assets. Before calling the PR ready to merge, compare with the base branch and
  verify that `plugin.json` and `.claude-plugin/plugin.json` both have the same higher `version` and that
  the matching `docs/history.md` heading includes it. One bump per PR covers follow-up commits.
- A task eval takes an hour or more per case and tool, and anything that spends (ElevenLabs, image generation) waits
  for the user's yes; the evals mock both (`evals/README.md`).
- Eval runs work inside `evals/results/`, below this file. The harness keeps this file and CLAUDE.md out of
  Claude Code's runs (`claudeMdExcludes` in `evals/harness/`); keep it that way.
- `.vscode/settings.json` keeps VS Code from watching `evals/results/`: a Codex run's uv cache there set off
  1,559 searches at once and left the machine no memory (`docs/history.md`, 0.13.1); keep it that way.
- In Git Bash on Windows, don't hand `/dev/null` to a native tool: bun wrote a file named `nul`.
