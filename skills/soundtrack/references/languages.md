# More languages

A video's narration in other languages: its translation, timed subtitles, and dubbed audio tracks. Wherever
the video goes, it's the same work: a YouTube package, a short with captions burned in, a post. This page is
what the user sees, chooses and gets. The skill that delivers it adds its own parts and its upload steps:
youtube-package (a title, description and thumbnails per language, Studio's Languages tab), shorts (captions
burned in a short, one file per language), social-package (a post's text per language). The dub's method is
references/dub.md.

Contents: What the user gets · The preset · Before offering · The offer · After the answer · The translation
· Subtitles · The dubbed tracks · Where the files are · Sources

## What the user gets

- **By default** (no question): subtitles in the video's own language when it has timed narration
  (`data/words.json`), as the delivery needs them: an upload file for a whole video, captions for a short.
  A narrow request (one title, one caption) gets that part and no offer.
- **More languages** (one question, after a whole delivery: a YouTube package, a short, a post): the same
  delivery in the preset's other languages. Each gets the narration's translation and its timed subtitles,
  plus what the delivery adds for it. Nothing is generated, so no credits: say "no generation credits", not
  "free" (it takes their time and yours).
- **Dubbed audio** (a separate choice in the same question, only when the narration was made with an
  ElevenLabs voice the account owns or one of ElevenLabs' premade voices): a complete audio track per
  language, `languages/<code>/mix.wav`, their voice performing the narration in that language over the video's
  own music and effects, as long as the video. A short in that language takes its stretch. It spends credits: one
  yes covers the whole batch, up to a cap they agree.

## The preset

The 15 languages with the most native-speaking YouTube users, by one estimate (BeMultilingual, "The Top 21
Viewed Languages On YouTube", 2025 figures): YouTube users per country times the share of each country that
speaks the language natively. It counts speakers, not views or watch time, and its Indonesian entry counts
Javanese speakers. Then Chinese, which the ranking leaves out (YouTube is blocked in mainland China) and which
directors asked for in every package anyway. Call it "a 16-language preset", never "the most-watched
languages". It is YouTube's ranking. No other platform publishes one, and these languages cover the largest
audiences on the others too, so it is the default for every destination. The user's own list comes first.

| # | Language | Code | Default variant (say it; the user can change it) |
|---|---|---|---|
| 1 | Spanish | es | neutral Latin American (Studio: "Spanish (Latin America)" if the channel lists it) |
| 2 | English | en | American |
| 3 | Hindi | hi | standard Hindi, everyday words over Sanskritised ones |
| 4 | Portuguese | pt-BR | Brazilian |
| 5 | Arabic | ar | Modern Standard Arabic |
| 6 | Russian | ru | |
| 7 | Japanese | ja | |
| 8 | German | de | "du", as German social video speaks to its viewers |
| 9 | Bengali | bn | Bangla as written in Bangladesh and West Bengal |
| 10 | French | fr | France |
| 11 | Vietnamese | vi | |
| 12 | Turkish | tr | |
| 13 | Indonesian | id | |
| 14 | Korean | ko | |
| 15 | Italian | it | |
| 16 | Chinese | zh-Hans | Simplified, Mandarin voice; Traditional (zh-Hant, Noto Sans TC) for Taiwan and Hong Kong if asked |

The video's own language counts once: a Portuguese video is offered the other 15; a video in a language
outside the preset (Dutch, Polish) is offered all 16. Name every language that would be added, in the user's
language, by its name: a code alone ("bn") left a director asking which language it was. The user can name a
subset, or another language: follow them.

## Before offering

Free, and quick; the offer needs these:

- **Timed narration.** Subtitles and dubs are timed on `data/words.json`. A video without narration still
  gets its translated text (titles, descriptions, a post's text, thumbnail words): the offer says so. Media
  with speech and no script gets its words from `align.py transcribe` (SKILL.md).
- **Whether a dub is possible:** the video's mix built by `mix.py` (`audio/mix.wav` and its record: a dub
  keeps its music and effects), and a narration made by `eleven.py` with a voice the account owns or one of
  ElevenLabs' premade voices (a Voice Library voice can carry a credit multiplier no cap can hold; `dub.py
  plan` says so). Without these, offer the translations only, and say in a line what a dub would need.
- **The estimate:** `uv run <soundtrack>/scripts/dub.py plan --video <video> --from <code> --langs <codes>`
  (`<soundtrack>` is this skill's folder): credits per language, the models (a language the original model
  doesn't speak gets one that does), the account's credits left, a cap that covers it. It spends nothing.
  With no ElevenLabs key it says so: offer the translations, and the dub once a key is set.

## The offer

One message, in the user's language, at the end of the delivery's hand-off, then one question. The delivering
skill says what each language adds there (references/languages.md in youtube-package has its wording). Its
shape, with the real values (adapt the words; keep every part):

> **More languages.** A 16-language preset adds 15: Spanish, English, Hindi, Arabic, Russian, Japanese,
> German, Bengali, French, Vietnamese, Turkish, Indonesian, Korean, Italian, Chinese (Simplified).
> 1. **Translations only, no generation credits:** each language gets <what the delivery adds: its title,
>    description and thumbnails with words; its short with captions burned in; its post's text> and timed
>    subtitles.
> 2. **With dubbed audio:** everything in 1, plus a full-length audio track per language in your voice
>    "<name>", over the video's own music and effects. At most about N ElevenLabs credits at the list rate
>    (each language's voice test checked before the rest is made, a check of every track, retries); likely
>    about L, at the rate your account was billed for this narration. I won't spend more than C (you have M).
>    It takes hours: one yes covers all 15, and I'll finish without asking again unless finishing would need
>    more than C or something you'd decide. I adapt the wording and the delivery to each language and check them
>    against the picture. My checks are frames and measurements: the accent and the acting are for your ear.
>
> Text inside the video stays in Portuguese.

Options: translations only / with dubbed audio, up to C credits / neither. In Claude Code ask with the
question tool; in Codex, as a plain question. Their answer, in their words, goes in `NOTES.md`; a partial
yes ("only Spanish and English", "no dub for Hindi") is the scope. A request for subtitles in a language is a
yes to its translation, never to a dub.

## After the answer

Translations only: make them, check them, hand off. With the dub: right after the yes, write the job
(`dub.py plan ... --approve "<their words>" --cap C`, references/dub.md), then the translations and what the
delivery adds, then the dubs, language by language, the most viewers first. From the yes on, they can leave:

- **No routine questions.** A line of progress per language finished (files, measured numbers, credits so
  far), never ending in a question. A choice you'd normally offer (a title's alternative, a variant) is made,
  noted in `NOTES.md` with the alternative, and goes on.
- **Ask only** when finishing needs something outside the yes: more credits than the cap, another voice or
  a model the job doesn't list, a change of what the video says. A language that hits one stops; the others
  go on, and the hand-off says what each stopped one needs.
- **Interrupted** (a closed session, a full context): `dub.py status --video <video>` says where each
  language stands and what was spent; go on from there. Paid audio already made is never bought again.

## The translation

`dub.py source --video <video>` writes the narration's lines as paragraphs; translate them into
`languages/<code>/narration.txt`, one paragraph per line and sentence for sentence where the language allows.
It is the source of every caption over the original voice, and what the dub says unless the dub has words of its
own. Keep the meaning, the facts and the promises; make it sound spoken in that language (a
narrator, not a document), numbers as that language writes them. The director's script is locked; its
translation is yours, faithful to it. Ask a fresh subagent to
read each as a native editor when you can, and say whose reading it is.

A dub is a performance: before writing one, read references/dub.md, "The performance". Where it needs other words
than the translation (a line that has to follow a face or a reveal, a joke that works another way there), they go
in `dub/<code>/dub.txt`, and `narration.txt` stays the faithful one.

## Subtitles

`bun <soundtrack>/scripts/subtitles.ts --video <video> --lang <code>` (`--help` for the rest):

- No `languages/<code>/narration.txt`: the video's own narration, to `languages/<code>/subtitles.<code>.srt`.
  A `--lang` other than the language the words declare (words.json's `source.language` or, after `align.py song`, its `provenance.lang`; else the dub job's) is
  refused without a translation, as is text that reads as another language, so a missing translation never
  ships under another language's name; `--own` says the narration really is in `--lang`.
- With it: each translated sentence shown while its original sentence is spoken, once each time the video
  plays it, never over a pause alone (its words spread by length over that speech, each word in the part of it
  the video plays that holds most of its share; pauses cut or added are fine; never across a pause of a
  second or more; Japanese, Chinese, Thai, Khmer, Lao and Burmese split into their
  words first); once the dub is placed from what it says now (`dub/<code>/dub.txt` when there is one, else
  `narration.txt`; the paragraphs it recorded, word for word, runs of spaces
  as one: "nowhere" isn't "now here"), that text timed on the
  dubbed voice (made again after placing, with `--on dub`: a dub placed before its text changed is then refused,
  not passed over for the original's voice). `--on original` keeps the translation on the original voice
  (subtitles over the original speech); a file on the voice the language's
  `subtitles.<code>.srt` doesn't follow goes to its own `--out`, never that file (refused, naming it).
- A translated sentence the video plays only in part (a word cut from inside, or by the video's end or a
  stretch's edge, or its parts played out of order: "car." before "Red") stops the run: its translation may no longer say what is heard ("Do not enter." with "not"
  cut reads "Do enter.", and "No entres." would still show). Nothing is written, a file from before is kept,
  and the run exits 2 naming each such sentence and what is heard of it ("Do ... enter."), with the ways on:
  play the whole sentence, move the stretch's edge, or translate the line as heard and run again with
  `--as-heard` (the translation then spread over the words heard). In a project the translation is the
  language's own narration.txt, so for a short the way on is the edge. YouTube's check warns about such a
  sentence; it can't tell whether its subtitles say what is heard.
- A stretch of the video (a short): `--from <s> --to <s> --out <file>` writes only what is heard there, timed
  from its start, to its own file in the short's folder: nothing in `languages/<code>/`, `youtube/` or
  `youtube/<code>/`, where a whole video's subtitles go, in a project or beside media outside one, by any name,
  through a linked folder or where a link leads, made yet or not, nor that file by another name, nor any file
  named `subtitles.<code>.srt` or in a folder that holds one (a stretch written where a junction led deleted a
  video's only subtitles); a word within a microsecond of `--from` or `--to` is outside it (give the
  captions' edges snap printed, which end where the cut's sound ends); it says when an edge cuts a word or a sentence, and where that sentence starts
  or ends; a translated sentence it cuts stops the run, as above, saying where all of it runs.
- Every cue ends after it starts and starts no earlier than the one before ends, after spacing, clipping and
  rounding: one left with no time joins the cue before when both are narration and fit two lines together
  (said in a note); else nothing is written, a file from before is kept, and the run exits 2 naming it (end
  later, or a shorter translation).
  `--vertical` makes lines for captions burned into a 9:16 frame (18 characters; Japanese, Chinese and
  Korean 10, Thai, Khmer, Lao and Burmese 16).
- `--out <file.vtt>` writes WebVTT, for Bluesky. `--out` ends in .srt or .vtt and is never a file the run reads
  (by its path, or the same file by another name, a hard link);
  a file is written as a new one renamed over the old, so another name for the old keeps its bytes.
- The words are taken where they are heard, by `scripts/heard.ts`, which subtitles.ts, youtube.ts's check
  and shorts.ts's snap share. First, what the recording they were timed on was, by its sha256: `audioSha256`,
  else the take the mix's record kept at the path they name while it holds (a take renamed or replaced since
  is still placed where the mix plays it), else the file at that path, there and read; with none of those the
  run refuses (restore it, or give its `audioSha256`). Words that name no recording and give no sha256 are
  taken at their own times, no played file theirs, unless the video plays the mix whose record was made from
  them, which places them as mix.py did. Every played file that is there is told by its sha256
  alone, never its name: a copy of that recording, the mix its record made, or neither. One that isn't there, or
  can't be read, could be either, so where the part the video plays could hold a word (as the recording, or
  where the record places the words), or could join, within half a sample, a part that holds one, the run
  refuses and names it (restore it, or drop that segment if it plays
  no speech); otherwise it is left aside, with a note. A word whose text isn't a string, or whose time isn't a number of
  seconds (or is missing where others have one), stops the run, naming its line, and so does a mix record there
  that can't be read; a blank word isn't spoken. Where it refuses, subtitles.ts exits 2, youtube.ts's `check --full` fails
  and `snap` refuses. Then each file video.json plays is taken on
  its own: the video's mix
  (`audio/mix.wav`) when its record (`audio/mix.wav.request.json`) was made from these words (it holds this
  words.json's sha256) and the mix is the one it made (its `outputs` sha256): wherever the mix plays the file
  the words were timed on, each voice block and the music by its sha256, a word at its time plus that block's
  placement while the block plays it, to the sample (one recording placed twice is heard twice, and a word
  across two blocks that carry on one another once; a song the mix trims loses the lyrics it cut), or as they
  are when the file found is the mix itself; a mix that never played their file
  holds none of them when the video plays that file itself; the words' own file; music aside. Then onto the
  video's clock through those segments: `at` plus the time past `from`, edges exact to the microsecond as the
  render cuts them, segments that continue each other as one (the same clock and windows that touch, each to a
  half a sample at 48 kHz, 10.4 µs, what the mix places to: a take played raw and then inside its mix carries
  on), a word cut to its segment, one in no segment
  left out (not heard), a segment played twice heard twice; before a render, the video ends where its render will, in whole frames
  (its length, a last segment's `at + dur` as given, times video.json's fps, 60 when it gives none, rounded:
  4.015 s at 30 fps ends at 4.000, and 49/48 s at 24 fps is 25 frames). None of them: their own times, with a note saying
  which failed (a mix the video doesn't play, words retimed since, a mix replaced since). The engine's scenes
  read words.json's own times, so a video that places its voice elsewhere shows its words early in its scenes;
  the subtitles follow the sound.
- Media outside a project: `--words <words.json> [--translation <narration.txt>] --out <file>`.
- Lines and speeds follow Netflix's guides (42 characters a line, Japanese 13, Korean and Chinese 16; two
  lines; 5/6 s to 7 s on screen). They carry the narration word for word, so a fast voice reads fast: the
  report gives the speed against the language's guide, to mention, not to fix by cutting words.
- Japanese and Chinese have no spaces: a space after each sentence's last mark in `narration.txt` lets the
  dub time each sentence (the voice doesn't read spaces); the subtitles leave the spaces out. Thai has none
  between words either, only between phrases: its lines break between words (35 a line, Netflix's Thai guide),
  and words timed one by one are joined with none. Khmer, Lao and Burmese, with no Netflix guide, take Thai's.
- Words the picture shows in the video's language while nobody speaks (a count, a label) can get timed notes,
  their spaces kept as written (Thai "สวัสดี ครับ"):
  `languages/<code>/notes.tsv`, `time<TAB>seconds<TAB>[the words]`, placed where no narration subtitle is (an
  older project's `youtube/<code>/notes.tsv` is read when the new folder has none and it was written for the
  text used: the same narration.txt there, or none for the video's own language; else it is left out, and
  said).

## The dubbed tracks

references/dub.md is the method (the performance, the job and its cap, placing, mixing, checks). What matters to the
user: the track replaces the narration, keeps the music and effects as the video has them, and is as long
as the video, so it plays in sync with it; the picture isn't changed (its words stay in the original
language). Each language's track is checked against the video and the original mix by `dub.py verify`.
Where a dubbed track can be uploaded beside the video (YouTube, a Facebook Page) it is one file among the
video's tracks; everywhere else a language with a dub is its own upload, its own short or post.

## Where the files are

`videos/<video>/languages/<code>/`: `narration.txt` (a translation; none for the video's own language),
`subtitles.<code>.srt`, `notes.tsv`, and with a dub `mix.wav` and its record (the dub's working files stay
in `dub/<code>/`). The delivery's own files go where its skill puts them (`youtube/<code>/`,
`shorts/<name>/`, `posts/`). A project from before 0.24.0 has its translations in `youtube/<code>/` (and
the video's own subtitles in `youtube/`): subtitles.ts, dub.py, shorts.ts and youtube.ts read and write a
translation there while that folder holds its `narration.txt` and `languages/<code>/` doesn't, and the video's
own subtitles at `youtube/subtitles.<code>.srt` while `languages/<code>/` has none, so an upload that used
that file gets the new words. `youtube.ts srt`, the older command, writes them there in any project while
`languages/<code>/` has none. No run that hears nothing removes a file, and a run for the whole video
that hears none of the narration (a blank word isn't speech), or would write no spoken cue, only notes,
changes no existing file unless it would write the same bytes: it stops
(exit 2), says why nothing is heard, and names each subtitle file the upload would read (a stretch's run, its
own file), for the user to delete if the video, or the stretch, has no speech now, then run again; a file not
plainly this video's is named to leave as it is, one that can't be read (held open) to leave until it can
be, and a folder where the file goes stops the run. Deciding that by itself, a run once deleted both uploads of a
video that still spoke, and a note once replaced its spoken cues. A dub placement that can't be read stops
the run too (place the dub again), rather than fall back to the original's timing. `--print` writes nothing
and prints exactly what a run would write: exit 0, or 4 when that guard holds (a run writes it only where
the file is missing or the same), 3 for nothing to write, 2 for a stop. YouTube's check asks it for each
language: under the guard a file that differs is stale. A run that writes `languages/<code>/`'s copy leaves the
older one as it is and names it for the user to delete: `languages/` is read first, but the older copy would be
read as current again if that one moved. It is named so only with no `--out`, or one spelling that file
exactly; any other `--out` that reaches it, differs from it only in case, or only reads like it, stops the
run. A run
replaces or removes an existing subtitle file only when it is plainly the video's own: no link on its path or at
it, and no other video reaching it: not in another video's folder, nor anywhere that folder's links lead, on
through the links there, each followed to its end. Otherwise it stops (exit 2) and names the video or the link,
which is the user's to undo, and it never ends with a stale copy still the one uploaded; a folder it can't read
stops it too, since a link there could lead to the file, and so do links reaching past 200,000 entries. `--words` writes nothing in a project video's folder: `--video` does, with the project's checks. Nothing is moved, so no paid file is made again; a new language goes in
`languages/`, and where both places hold one, `languages/` is read and the other named as an older copy.

## Sources

Ranking: bemultilingual.ca/blog/youtube-languages (read 2026-11-17). Subtitle lines and speeds: Netflix's
timed-text style guides (partnerhelp.netflixstudios.com: general requirements, article 215758617; timing,
360051554394; the guides for each language, read 2026-11-17). Where each platform takes subtitle files and
extra audio tracks: social-package's references/platforms.md (read 2026-12-11).
