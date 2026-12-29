# More languages

The YouTube package in other languages, and dubbed audio tracks for them. The work every destination shares
(the 16-language preset, what to check before offering, the offer's shape and its credits, the translation,
subtitles, the dub, and working on after the yes) is soundtrack's references/languages.md: read it before
offering, and again before making them. This page is what YouTube adds: each language's title, description
and thumbnails, the offer's YouTube lines, and where each file goes in Studio.

Contents: What the user gets · The offer · A language's package · Where each file goes · The hand-off ·
Sources

## What the user gets

- **By default** (no question): the package in the video's own language, as SKILL.md makes it, with the
  narration's timed subtitles (`languages/<code>/subtitles.<code>.srt`, from soundtrack's subtitles.ts) when
  the video has timed narration (`data/words.json`). A narrow request (a title, the description, one option)
  gets that part and no offer.
- **More languages** (the one question, after a whole package): the same package in the preset's other
  languages: in `youtube/<code>/` the title, the description with the same chapters, every thumbnail that has
  words with its words translated (the ones without words serve every language); in `languages/<code>/` the
  translation and its timed subtitles. No generation credits.
- **Dubbed audio** (a separate choice in the same question, on soundtrack's terms): `languages/<code>/mix.wav`
  per language, uploaded as the video's track in that language.

## The offer

Soundtrack's references/languages.md has its shape: one message at the end of the hand-off, then one question
(translations only / with dubbed audio, up to a cap / neither). For YouTube, open with the package and say
what each language adds, like this (adapt the words; keep every part):

> Your package (in `videos/<video>/youtube/`) has the title, the description with chapters, the tags, three
> thumbnails and timed Portuguese subtitles.
>
> **More languages.** A 16-language preset (YouTube's largest audiences, and Chinese) adds 15: ...
> 1. **Packages only, no generation credits:** each language gets its title, description, every thumbnail
>    that has words with them translated (those without words serve every language) and timed subtitles.
> 2. **Packages and dubbed audio:** everything in 1, plus a full-length audio track per language ... (as
>    soundtrack's page has it). Uploading audio tracks needs Studio's advanced features; YouTube's own
>    automatic dubbing is free, from Portuguese only into English and Spanish, in a voice it picks.
>
> Text inside the video stays in Portuguese.

## A language's package

For each selected editable Short, localize its own publishing files. Keep approved versions and fill
gaps in `youtube/<code>/title.txt`, `description.txt` (concise, without chapters) and the numbered
thumbnails with words. Use the Short's native size for each. A request for these files alone needs no
dub or new cut. For a post too, give social-package that title and the translated pick, or the original
picture if wordless.

- **For narrated videos, the translation first** (`languages/<code>/narration.txt`, as soundtrack's page says): the subtitles
  and this package say the same thing, and the dub performs it, in its own words where it needs them.
- **The title:** a title they decided is translated faithfully (its meaning, its promise, its words where the
  language allows) and sounds natural there; a stronger or shorter version goes in `NOTES.md` beside it,
  not in its place (a German translation of 67 characters had a 59-character one that kept the promise). A
  title that was yours is yours to adapt. The rules of references/youtube.md hold in every language. Ask a
  fresh subagent to read each as a native editor when you can, and say whose reading it is.
- **The description:** the same opening idea, any chapters at the same times with translated names, the same
  links and credits (a licence's attribution stays); hashtags in the language where they exist.
- **Tags:** YouTube keeps one tag list per video, not one per language: `youtube/tags.txt` stays the only
  one. Add a few of the biggest languages' words only while the 500 characters allow it; the language
  folders have none.
- **Thumbnails:** for Yellow Pixel use `youtube/<code>/thumbnail-N.pixel.txt` and the renderer in
  references/art.md where the script fits. Flag any needed font change first. Otherwise every option
  with words gets `youtube/<code>/thumbnail-N.html` and `.png`, the same
  picture with the words translated, as short and as large as the original's (a longer phrase gets a smaller
  size or fewer words, never a cut). Options without words aren't copied. Type in a face that has the script:
  the channel's typeface where it covers it (Archivo has no Cyrillic), else a Noto face of the same weight
  (Noto Sans JP, KR, SC, TC, Arabic, Devanagari, Bengali; OFL, its licence beside it, a line in `SOURCES.md`).
  Arabic is `dir="rtl"` on the words' element (on `<html>` it made `shoot` capture a blank frame). `shoot`
  each (it names a face that didn't draw), and look at each at 168 px.
- **Subtitles:** `bun <soundtrack>/scripts/subtitles.ts --video <video> --lang <code>` (`<soundtrack>` is the
  soundtrack skill's folder, beside this one), after the translation, and again after a dub is placed. If
  none of the narration is heard in the video it changes and removes no existing file and names the subtitle
  files the upload would read. Check asks subtitles.ts (`--print`, which writes nothing) for each language: a
  file it wouldn't write is stale, one it can't judge or can't read, or a folder, is recommended for nothing
  (`--full` fails an unreadable one), nor is any copy while the timing can't be told, and the command it shows
  is the one to run, from anywhere (it carries `--root`, quoted where needed); delete those it names to delete if the
  video has no speech now, and leave any it says is another video's.
- **Check:** `check --video <video> --full` (add `--size WxH` for Shorts) checks the whole package and
  the languages it finds. Compare the requested languages and the numbers of the options with words by
  hand, since the checker cannot infer them. It reads the text and thumbnails in each `youtube/<code>/`
  with the subtitles and dubbed track from that language's one folder (`languages/<code>/`, or an older
  project's `youtube/<code>/`). A dub should be as long as the video, to a frame. An
  older copy is named, never counted, and called one to delete only when it is plainly the video's own (no
  link to it or on its path, no other video reading it or reaching it through a chain of links, every folder
  read), else check says to leave it and
  names what reads it or what it couldn't read;
  one file reached two ways is one, a hard link a file of its own; a language made only for another place (a `languages/<code>/` with no
  `youtube/<code>/`) is noted, not required.

## Where each file goes

YouTube Studio, the video, **Languages** (help pages read 2026-11-17; Studio's menus move, so say where to
look rather than promise a button):

- **Title and description:** Add language, then "Title and description": `youtube/<code>/title.txt`,
  `description.txt`.
- **Subtitles:** "Subtitles", Upload file, With timing: `languages/<code>/subtitles.<code>.srt` (the video's
  own language's too; an older project's `youtube/<code>/`, and `youtube/subtitles.<code>.srt` where
  `youtube.ts srt` wrote it).
- **Dub:** "Dub", Add: `languages/<code>/mix.wav` (an older project's `youtube/<code>/mix.wav`). Needs Studio's advanced features; an automatic dub
  already there for that language has to be deleted first.
- **Thumbnail:** "Thumbnail", Add, for a long-form video: `thumbnail-N.png` of the option they picked.
  Without it, every language sees the original thumbnail. For Shorts prepare the localized covers for
  their posts. Check what the account offers before promising an upload for each language.

## The hand-off

In the user's language, as SKILL.md's hand-off, plus: a line per language, by its name (its folders, the
title, whether dubbed, anything left open or stopped); the credits spent against the estimate and the cap;
what was checked by measurement and what nobody has listened to; the Studio steps above, once. `NOTES.md`
gets a section per language: the files, the titles weighed, the variant, their decisions.

## Sources

YouTube Help, read 2026-11-17: multi-language audio and localized thumbnails
(support.google.com/youtube/answer/13338784), automatic dubbing (answer/15569972), translated titles and
descriptions (answer/6289575), subtitle files (answer/2734698) and adding them (answer/2734796). The preset
and the subtitle guides: soundtrack's references/languages.md.
