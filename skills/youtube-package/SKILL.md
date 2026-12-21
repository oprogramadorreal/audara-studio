---
name: youtube-package
description: "Makes a finished video's YouTube package, including a YouTube Shorts package for each editable Short. Three thumbnail options with one publishing title, description, tags and timed subtitles, also in other languages. Use to get a video ready to upload to YouTube or for a thumbnail, YouTube title, description, chapters, tags, subtitles or changes to them, even just \"thumb\", \"miniatura\" or \"make it clickable\". For a package and post, do the package first. A post alone or a finished Short file needing one cover goes to social-package, a cut to shorts, video edits and title cards to code-video, working titles and thumbnails before making a video to video-ideas."
---

# youtube-package

"A thumbnail" or "get it ready for YouTube" gets the whole package. If they ask for thumbnails only, an edit or one other part alone, do just that. Use `videos/<video>/youtube/` or `youtube/` beside a standalone video. Their words outrank this skill.

**YouTube Shorts.** Package each selected Short with its own `video.json` and `timeline.ts` separately. Read `youtube/NOTES.md` and existing files first. Keep approved titles and art. Fill gaps, including `youtube/title.txt` even with a working title in `video.json`, three PNGs at its native `size`, concise `description.txt` without chapters, and `tags.txt`. Localize title, description and thumbnail text in `youtube/<code>/` on request. Leave the original untouched. For a requested post give social-package the same title and recommended PNG (references/youtube.md § Shorts). A post alone or one cover for a nested cut or MP4 goes to social-package.

**Only on request**, Yellow Pixel (just yellow pixel letters on black) follows references/art.md § Yellow Pixel first. With supplied phrases, make one PNG each, the rest of the package if asked.

## Fixed
- **The pair promises what the video delivers, early.** The first seconds keep the viewers who clicked, and play in the thumbnail's place on hover and in phone feeds. Metaphor and new art are fine; an invented result, quote or endorsement isn't. When the opening doesn't pay off the best promise, say so and offer the change (code-video makes it); never change the video here.
- **Money waits for a yes.** Generated images cost: an OpenAI key, or Codex's built-in images on the plan's limits. Say what you'd make and what it costs first. A key in the environment isn't a yes; the user's own words are ("use generated images", a budget), earlier ones in the project included.
- **Rights:** fonts, images and footage keep their licences; no one's face or likeness without their consent; every file from outside gets a line in `youtube/SOURCES.md`. API keys stay in the environment.
- **Their words.** A title or thumbnail text they decided ("the title will be", "I want the text") is used exactly; a stronger version goes beside it with why, never in its place. One offered as a start ("something like", "a suggestion") is yours to keep or improve, saying what changed.

## The bar
Three options a stranger would notice in a crowded feed at 168 px wide and read in a second: three different bets (subject, situation, layout, words or none; one a format that worked in the niche), not one design restyled, all with the same title. The title says what the picture doesn't; together they open one question the video answers. Each picture is the video's own world, staged better: a frame with words on it is a start; crop, simplify, relight and grade until it reads small. "Go all out" means more ideas, finished art and honest looking, not more paid calls or more rounds.

## A session
Keep this checklist in your notes. Use it all for a package, just the steps needed for a part. Explore once (about six ideas, three finished, one critic round). Fixes after review are part of finishing.
- [ ] **The video.** Its treatment (idea, words, Decisions, Never claim), script or lyrics, timeline, `docs/STYLE.md`, and its key moments seen (`render.ts sheet`). One line: what a viewer gets from it, and what its first 30 s show. Write in the video's language.
- [ ] **The channel.** `docs/CHANNEL.md`: name and link, language, thumbnail style (typeface file, colours, faces, words), title voice, links and credits it repeats, the user's decisions apart from what you inferred. Without it: what the user said, an earlier project they point to, else ask once for its link and go on meanwhile; its recent thumbnails and titles show what its audience knows; note it there.
- [ ] **The niche** (network allowed; references/art.md): videos on this subject a viewer would see beside it, and those that far outran their channel's views. One option takes the format of the one that best fits this video (never its pixels or brand), rebuilt from the video's own material; none fits: say so.
- [ ] **Ideas.** About six rough pictures (quick crops, placeholder type) and 10 to 20 titles, together. Keep their approved title or write the missing one in `youtube/title.txt`. For thumbnails only, pass the title to `preview --title` without writing it. Three pictures differ in what viewers see and why they'd click. Post the rough sheet (roughs and scratch stay in `out/`) and the titles you're weighing, and go on. Reasons in `NOTES.md`.
- [ ] **Art.** Each idea gets the means it needs (references/art.md): the video's own frames and plates, a plate staged in the engine, the user's photos, generated images after a yes, code. Type in the channel's typeface.
- [ ] **Finish** each as `youtube/thumbnail-N.png`, native size for Shorts, otherwise 1280x720 by default, its source beside it so a word can change later: an HTML page through `shoot`, or any pipeline.
- [ ] **Look as viewers do.** Look at every image in `preview` (for Shorts use uncropped copies instead), again after any change. Then a critic: a fresh subagent that starts without this conversation, given only the preview images and the title, answers: what does each promise; what reads first at 168 px; what is confusing, illegible, ordinary or misleading; does each give its own reason to click; which one change would help most. No subagent: look again yourself, and say so. A last look at full size.
- [ ] **Words.** `description.txt` (plain text, short unless asked) and `tags.txt`, only what gets pasted (references/youtube.md). Long-form chapters from timing data checked against the cut. Timed narration gets subtitles.
- [ ] **Check.** `check --full` for a package, plain `check` for a part. Add `--size WxH` for Shorts. Resolve every FAIL.
- [ ] **Hand-off** in the user's language, following references/youtube.md § Hand-off. Read and record decisions in `youtube/NOTES.md`, channel-wide ones in `docs/CHANNEL.md`.
- [ ] **More languages**, after a whole package: the offer in references/languages.md (no credits for the packages; dubbed tracks a separate, paid choice).

## Commands
From the project, `youtube.ts` is `bun <skill>/scripts/youtube.ts` in this skill. `<soundtrack>` is the sibling skill. For a file, pass its package folder instead of `--video`.

| Step | Command |
|---|---|
| A page to PNG | `youtube.ts shoot videos/<video>/youtube/thumbnail-1.html [--size WxH]` |
| The niche | `youtube.ts niche <links> --video <video>` |
| As viewers see it | `youtube.ts preview --video <video> --channel "<name>" [--niche <dir>]` |
| Check the package | `youtube.ts check --video <video> [--full] [--size WxH]` |
| Subtitles | `bun <soundtrack>/scripts/subtitles.ts --video <video> --lang <code>` |

## Read when
- references/art.md: the pictures, type, `imagegen.py`, niche and critic.
- references/youtube.md: the words (title, description, chapters, tags) and YouTube's limits, testing and policy, with sources.
- references/languages.md: more languages and their Studio steps.

## Gotchas
- A Bun or Node script doesn't go in `videos/` (`bun run check` reads it as browser code and fails): HTML or Python there; scratch in `out/`.
