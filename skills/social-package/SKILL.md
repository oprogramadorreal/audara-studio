---
name: social-package
description: "Gets a finished video or short ready to post wherever the user names, YouTube Shorts, Instagram, TikTok, X, Facebook, LinkedIn, Threads or Bluesky: each place's post text within its limits (a Short's title and description, a caption, hashtags as that place uses them), a cover or the frame to use, caption files where the place takes them, the AI-label answer and the upload steps, in each language asked, checked against what each place documents. Use it whenever the user wants a video or short posted, described or captioned for one of those places, asks what a platform needs for a video, or wants a finished Short file ready for YouTube with one cover, even if they only say \"post this on Instagram\" or \"manda pro TikTok\". Not for cutting or reframing a short (shorts, which hands over here), a YouTube package or thumbnails including for editable Shorts (youtube-package first, then here if a post was also requested), or making or changing the video (code-video)."
---

# social-package

The video is made; the user names where it goes. For each place, in each language asked: which file to upload, the words that go with it, the cover, what to do about captions, the AI-label answer and the steps, in `posts/<place>/<code>/` beside what is posted: `videos/<video>/posts/` for a whole video including an editable Short, `videos/<video>/shorts/<name>/posts/` for a cut, `<stem>-delivery/posts/` for an MP4 outside a project. Places: `youtube-shorts`, `instagram`, `tiktok`, `x`, `facebook`, `linkedin`, `threads`, `bluesky`. Their words outrank this skill. `<skill>` is this skill's folder, `<shorts>` and `<soundtrack>` the skills beside it.

**YouTube Shorts.** A package for each selected `videos/<name>/` with its own `video.json` and `timeline.ts` goes to youtube-package first (three native thumbnails, separate publishing title, description, tags and `youtube.ts check --video <name> --full --size WxH`). Only make posts when asked. For a post alone, keep it to the post. A nested cut or standalone file keeps its paths above. Leave the original untouched.

For a requested post use this Short's `youtube/title.txt`, `youtube/description.txt` and the chosen or recommended `youtube/thumbnail-N.png` named in `youtube/NOTES.md`. Take translated words and art from `youtube/<code>/` where requested, reusing wordless art. Copy that title exactly to the post's `title.txt` and that picture to `cover.png`, or convert it with `social.ts cover` to `cover.jpg`. Keep approved work and fill gaps. Without a package use the post steps below.

## Fixed
- **Each place's own rules, dated.** references/platforms.md has them with sources; `social.ts check` holds the words and the file to them. Where a place says otherwise today, it wins: say so, and note the date.
- **Nothing is posted from here.** No sign-in, no scheduling, no account keys: the user uploads, and `upload.md` says exactly what goes where and what only they can do.
- **Honest words.** The post says what the video shows: no invented result, quote or endorsement, no claim the video doesn't make. The AI label is answered as the place defines it, not as reach would prefer.
- **The approved file stays.** A place that can't take it (X's web upload: 1200x1900, 40 fps, 25 Mbps and 2.39:1 at most) gets the approved file encoded again beside it, its captions and voice as they are (the command below), named for that place, never in its place; a shape it refuses needs another cut (shorts).
- **One layer of captions.** A video with captions burned in gets no caption file in the same language, and the steps turn the app's automatic captions off where it allows.

## A post
Keep this checklist in your notes.
- [ ] **What goes where.** Each place named, the file for it (the short's version in that language, or the whole video), and its container, length, size, frame rate and bitrate against the place's limits. One it can't take: the fix, or the plain fact ("2:40 is over X's 2:20 for free accounts: Premium takes it, X's API up to 20:00 through a scheduler, or a shorter cut from shorts").
- [ ] **The words**, per place and language (references/platforms.md, "The words"), in the video's language first. A Short: `title.txt` (its point in the first 40 characters) and `description.txt`; everywhere else one `text.txt`. Its first line says what the video is, in the words people search; the link to the full video as that place allows ("link in bio" where links don't work); hashtags as that place counts them. Another language: the same post translated as soundtrack's references/languages.md translates, its captions in that language too.
- [ ] **The cover.** Without a chosen picture, where one is uploaded (Instagram, a YouTube Short, TikTok in the app, X's Media Studio, LinkedIn), use `social.ts cover` from a frame that reads small, its words inside the centre 3:4 the Instagram grid shows. Elsewhere the first frame is the cover: say if it doesn't read as one. One cover per post. The options stay in the package.
- [ ] **Captions.** Burned in: turn the app's own off (LinkedIn's "Add auto captions" too). A clean file: the caption files the place takes (YouTube, X on the web, LinkedIn on a computer, Facebook; VTT for Bluesky), named by language, from soundtrack's subtitles.ts on the voice that file plays (a short's: `<version>.<code>.srt`, since `subtitles.<code>.srt` is a whole video's name, which subtitles.ts keeps from a stretch). A whole video with speech going where no caption file is taken (Instagram, TikTok, Threads): offer a copy with captions burned in (shorts' captions and burn steps over the whole video, at its own size).
- [ ] **The AI label**, a line per place: needed or not, and why (references/platforms.md, "AI labels").
- [ ] **upload.md**, per place and language: the file, the words ready to paste, the cover or the frame, what to do with captions, the AI-label answer, the link back to the full video (a Short: Related video in Studio, by hand), and what only they can do.
- [ ] **Check.** `social.ts check <posts/place/code> --media <file>` for each. Add `--full` for a complete Shorts post (nonblank `title.txt` and a readable `cover.jpg`, `cover.jpeg` or `cover.png` in that folder). Plain `check` tests limits only. Add `--route api` when a scheduler or a script posts it (limits only the API documents then FAIL; Instagram and Threads then take the `.api.mp4` copy shorts' `burn --no-edit-lists` makes, checked itself too: it runs 21 ms longer); fix every FAIL. A text-only check says the file wasn't checked.
- [ ] **Hand-off**, in the user's language: a line per place (its folder, the file, the first line of its words, what they do by hand), what the check found, what is theirs to decide. More languages: the offer in soundtrack's references/languages.md, once, after the first whole set.

## Commands
From the project folder (`social.ts` is `bun <skill>/scripts/social.ts`; `--help` has every option).

| Step | Command |
|---|---|
| Check a post | `social.ts check videos/<video>/shorts/<name>/posts/instagram/en --media <mp4>` |
| Full Shorts post | `social.ts check videos/<name>/posts/youtube-shorts/en --full --media <mp4>` |
| A cover | `social.ts cover <mp4> --at <s> --out <cover.jpg> --preview <png>` |
| A file for X's web upload | `bun <shorts>/scripts/shorts.ts burn <name>.<version>.mp4 --size 720x1280 --fps 30 --out <name>.<version>.x-web-720p30.mp4` |
| Caption files | `bun <soundtrack>/scripts/subtitles.ts --video <video> --lang <code> [--from <s> --to <s> --on original\|dub] --out <file.srt or .vtt>` (`--on`: the voice the file plays; `--from`/`--to` as snap printed them; a translated sentence played in part stops it) |

## Read when
- references/platforms.md: each place's limits, words, covers, captions, audio tracks and AI labels, with sources and dates.
