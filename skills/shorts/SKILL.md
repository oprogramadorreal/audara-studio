---
name: shorts
description: "Cuts a short from a longer video: finds the passage that stands on its own (or takes the one named), makes it vertical 9:16 or another size, recomposing an audara video at that size or reframing any MP4 shot by shot, with captions burned in for viewers who watch muted, one file per language, and the original left untouched. Use it whenever the user wants a short, a Reel, a TikTok, a vertical or square clip, a teaser or a highlight cut from a video they have, for YouTube Shorts, Instagram, TikTok, X or anywhere, even if they only say \"make a short from this\" or \"corte vertical\". Not for a new video made from scratch, portrait included, or a whole video in another shape kept in step with it (code-video), a post's text, cover and upload steps for a finished file (social-package), or a YouTube package for a finished video including an editable Short (youtube-package)."
---

# shorts

The user has a video and wants a short version of it for the feeds. Make it from what exists and leave the original as it is: the short's record and captions go in `videos/<video>/shorts/<name>/`, its files in `out/<video>/shorts/<name>/`, nothing elsewhere in the video's folder (shorts.ts refuses it; beside an MP4 outside a project, `<stem>-delivery/` holds both). Their words outrank this skill. `<skill>` is this skill's folder, `<soundtrack>` and `<code-video>` the skills beside it; other paths are the project's.

## Fixed
- **The original stays as it was.** No change to its video.json, scenes, audio or render. A short is new files; a layout fix a scene needs for portrait is proven not to touch the landscape frames (`render.ts stills` hashes before and after).
- **Recompose before you crop.** An audara video renders the passage at the new size, its scenes laying themselves out for it (code-video's "Another format"). An MP4 gets one crop per shot, chosen by looking; the whole frame on a blurred fill only where no crop keeps what matters. Never stretch.
- **Captions are burned in** by default: Instagram, TikTok and Threads take no caption file, and many watch muted. The SRT stays beside it. A clean copy (no captions) when asked, or when one file carries several languages (YouTube's subtitle and audio tracks).
- **Money waits for a yes.** Captions in another language need only a translation; a dub for it is soundtrack's paid job, with its own offer.
- **Honest.** The passage says what the video says; no line moved to change its meaning, no claim the video doesn't make.

## The cut
Keep this checklist in your notes.
- [ ] **The source.** An audara video: its words (`data/words.json`), its mix, the moments its treatment and timeline name. An MP4: its timed captions, a transcript, else soundtrack's `align.py transcribe` (free); a short with no speech needs none.
- [ ] **The passage.** One moment that stands alone: it opens on its promise (a feed gives no click to answer: code-video's treatment-template), holds one idea to its payoff, and ends on a finished thought. Its length is what the idea takes, within the limits of the places it goes (references/cut.md: a Short with music that could be claimed stays at 1:00 or under). Named by them: take it. Else offer two or three, each with its first and last line, its length and why it works, and go on with the best unless they choose. `shorts.ts snap` puts the edges on sentence boundaries and frames, and shows the words there; its range (whole frames, a rational fps) goes in `short.json` and serves every version. A dub's version: `snap --lang <code>` on that range says which dubbed sentence an edge cuts.
- [ ] **The frame.** An audara video: `render.ts video --video <video> --size 1080x1920 --from A --to B --out out/<video>/shorts/<name>/picture.mp4`, then `render.ts sheet --video <video> --size 1080x1920 --from A --to B`; a scene that crowds or overflows gets a layout fix, landscape stills unchanged. When it names a review take (footage still small), that shot's final is made (code-video's critique.md, Delivery, step 0) and `picture.mp4` rendered again before the captions are burned. An MP4: `shorts.ts shots`, a crop per shot from its contact sheet (references/cut.md), `shorts.ts cut`.
- [ ] **Captions.** Per language: soundtrack's `subtitles.ts ... --vertical --from A --to B --out videos/<video>/shorts/<name>/<version>.srt`, A and B the captions' edges snap printed, never rounded: where the cut's sound ends before its picture they differ from the picture's, which would caption the next word (a translation says `--on original` or `--on dub`; exit 2 names a translated sentence an edge cuts, and where all of it runs: move the edge; or, nothing heard, a file from before, deleted by you only if the stretch has no speech), then `shorts.ts captions` and `burn`. The look and the safe area: references/captions.md. Look at one frame per script before the rest.
- [ ] **Sound.** `shorts.ts audio`, toward -14 LUFS: `--media picture.mp4` (the original voice, already on the short's clock), or `--video --lang` for a dub, cut on the same range (taken only when soundtrack's dub.py finds it current: anything less stops and says why, with the free step when there is one; a track the director approved as it is: `--media videos/<video>/languages/<code>/mix.wav`). `--fade-in`/`--fade-out` only where an edge cuts sound.
- [ ] **Check and look.** `shorts.ts check` on every file (fix a FAIL; look at a WARN and say what it was), `shorts.ts sheet --guides`, and look: the first frame (it shows before play), words inside the guides, the last line finished.
- [ ] **Hand-off**, in the user's language: each file with its language, size and length; the passage's first and last line and why; what the check found; what was cropped or refit and why; anything left to decide. Then, for the places they named, social-package: the post's text, cover, caption action and upload steps. `short.json` and `NOTES.md` keep their choices.

## Versions
A version is what is written on screen and what is heard: `en` (English captions, the original voice), `es` (Spanish captions over it), `es-dub` (the Spanish dub, Spanish captions), `clean` (no captions). The file is `<name>.<version>.mp4` at 1080x1920; another encode of the same version (X's web upload takes at most 1200x1900, 40 fps and 25 Mbps; Instagram's and Threads' publishing APIs take no edit lists: `<name>.<version>.api.mp4`, from `burn --no-edit-lists`) is `<name>.<version>.<profile>.mp4`, never in its place. "On X too" reuses the approved version.

## Commands
From the project folder (`shorts.ts` is `bun <skill>/scripts/shorts.ts`; `--help` has every option).

| Step | Command |
|---|---|
| Edges on sentences | `shorts.ts snap --video <video> --from <s> --to <s>` |
| Shots of an MP4 | `shorts.ts shots <media> --from <s> --to <s> --out <dir>` |
| Reframe an MP4 | `shorts.ts cut <media> --from <s> --to <s> --plan <plan.json> --out <picture.mp4>` |
| Sound | `shorts.ts audio --media <picture.mp4> --out <wav>` (a dub: `--video <video> --lang <code> --from <s> --to <s>`) |
| Captions | `shorts.ts captions <srt> --lang <code> --out <ass>` |
| The delivered file | `shorts.ts burn <picture.mp4> --ass <ass> [--audio <wav>] --out <mp4>` |
| For an API with no edit lists | `shorts.ts burn <name>.<version>.mp4 --no-edit-lists --out <name>.<version>.api.mp4` |
| Look | `shorts.ts sheet <mp4> --guides --out <png>` |
| Check | `shorts.ts check <mp4>` |

## Read when
- references/cut.md: choosing the passage, its length, reframing an MP4, the sound at the edges, short.json.
- references/captions.md: the captions' look, fonts for every script, the safe area, burning them.
- soundtrack's references/languages.md: a short in more languages (the preset, the offer, a dub).
