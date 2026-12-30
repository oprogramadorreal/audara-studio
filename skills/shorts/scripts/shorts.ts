#!/usr/bin/env bun
// audara-studio shorts: the pieces of a short cut from a longer video. Where to cut it (snap), its picture at 9:16
// from a plain MP4 (shots, cut), its sound (audio), its captions (words, captions, burn), and a look at and a check
// of the file a destination takes (sheet, check). Bun runs it as it is; ffmpeg and ffprobe come from PATH, or from
// FFMPEG and FFPROBE (the paths of other builds). Burning captions needs an ffmpeg with libass (its ass filter).
// A file's clock starts at its first displayed frame: its frames, its sound (one that starts later stays later) and
// its words are all counted from there. A range is half-open: its first frame, up to its end frame, not included.
// A picture's frames are those a player shows (the packets an edit list hides left out), and it lasts to the end of its
// last frame (its timestamp plus its duration; in a regular picture, every frame within s, half a tick of its clock
// and half a millisecond, of one grid of consecutive slots, the one whose largest miss is least, at least its period,
// so a short final sample is a whole frame), or to where its stream ends, whichever is later (a variable rate's last
// frame can come long after; a steady one's can be held, by its own sample or, with B-frames, by the stream's, which
// a constant copy repeats through its end), as far as its packets reach (a stream that says longer, a download cut
// short before its last frame, is said, and cut and burn refuse what it doesn't hold), and never to the file's end
// alone: its sound can run on. Its frames are one per time shown (one a microsecond or less after the one before, in
// ticks of its clock, is that frame shown twice: every rate and average reads them; cut and burn count what they
// write as encoded). Its average rate is its frames over that length. A steady picture at its own rate (a burn capped
// at that rate too) has its frames, a held last one as many as it shows for; any other frame count at a constant rate
// is that length times the rate, rounded half up (59 frames at 60 fps are 30 at 30).
// A frame rate is over a limit L by one rule, the rate rule, in every mode (and social-package's check), in whole
// numbers on the picture's clock (equality is within): when a stretch of the shown frames gets ahead of a clock
// ticking at L (more frames in less time than L allows) by more than 2s + 1 us (both its ends may be off by s), one
// stray frame set aside in an irregular picture of five frames or more (a regular one, every frame on one grid, has
// none to set aside); the stretch that decides it is named, its frames and their rate. A project's own fps is read as
// the decimal it declares (29.97 is 2997/100, as the engine places its frames); an MP4's rate as the MP4 gives it.
// A picture is placed as it is shown: upright, progressive and in square pixels (an interlaced one's fields made
// frames, as stored, before it is turned upright; anamorphic footage's pixels made square, first).
// An output never replaces a file the mode reads (one named, or one it finds: a dub's track, video.json), under its
// own name or a hard link (exit 2). Nor is anything written in a project's video folder (videos/<video>/ with a
// video.json, any of them), by its name or any other way to it (a link, a link to a link, an 8.3 name, a subst drive,
// \\localhost\c$: the folder itself, by its identity, and every folder it leads to), but inside its own shorts/
// folder, the short's record and captions; nor over a file its video.json names (its sound), wherever that is: a
// short leaves the original as it was, its files go in out/<video>/shorts/<name>/ (exit 2). --out naming a folder is
// refused before anything is touched. Every file a run writes passes one gate first, all of a run's files before
// any is written (shots' list and contact sheets too), and is written to a new file the run makes for it alone in
// the output's folder (.<8 hex>.part.mp4), then put in place: a hard link at the output's name is replaced, never
// written through, and nothing else is ever removed. cut, burn and audio stop on a frame or sound their input can't
// decode (exit 1).
//
// Usage (from the project folder; paths are relative to it; times are seconds, or m:ss):
//   snap:     bun <skill>/scripts/shorts.ts snap (--video <video> [--lang <code>] | --words <words.json> [--media <file>])
//             --from <s> --to <s> [--fps N] [--pre 0.15] [--post 0.35] [--json]
//             Where a passage starts and ends, on its words: the words between --from and --to, a word or a sentence
//             either edge cuts, and both edges moved out to that sentence's start and end (never to the nearer
//             boundary inside; in words with no sentence marks, as lyrics often are, a line's), with --pre and --post
//             seconds of air, never into the word before or after (a word of it that starts before the word before
//             ends, or ends after the next starts, is clipped there, every one said; words that only touch, one
//             ending at or before the other starts with no frame between them, never words that overlap, the frame
//             before the first or after the last, said, the part of the other it takes in clipped; a passage they
//             leave no frame, or frames that hold none of
//             --from to --to, refused), on the video's frames (every edge, a frame's or a word's, to the
//             microsecond: a word that starts within one of a frame starts on it). Prints the
//             passage's text and length, each edge with the words around it and its air, the word-free sound its cut
//             delivers there (before the first word from the later of its first frame and the word before that ends
//             last, after the word that ends last to the earlier of where its sound ends and the next word, 0 before a
//             word that sound never reaches; an edge of that sound inside a word, the one that holds it, said instead,
//             JSON's "inside"; what held --pre or --post back, only that, named; JSON's "air", "lastBefore", and
//             "air" for the range inside the stretch too), and the edges that
//             stay inside the stretch instead, when the passage holds more: the sentences as spoken wholly inside
//             --from and --to, every word heard once and whole (none the picture's end or the video's audio cuts or
//             leaves out), from their earliest start to their latest end, when they follow one another with no other
//             word in their time, played in the order spoken, word after word (a sentence either edge cuts, none of
//             it; an edit that reverses or interleaves their words, none). No word between
//             --from and --to: each edge rounds inward to a frame inside the pause they lie in, when it holds a
//             whole frame and those frames hold part of the stretch (else outward, to the frames that hold it; never
//             frames that hold none of it; a word they catch clipped and said, as a passage's is, its JSON with every
//             field a passage's has). The words it reports are always those its frames hold,
//             to the microsecond. Each edge is the frame's own
//             time, exact, in text and JSON (the shortest decimal that reads back as it: 1.3666666666666667 for frame
//             41 at 30 fps), so --from and --to passed on (to snap, cut or subtitles.ts) keep its frame and words.
//             The range: its first frame and its end frame (whole
//             numbers) and the frame rate as a fraction (30000/1001): --fps, else video.json's fps (60 when it gives
//             none, as the engine takes it) or the media's (the rate cut uses: --fps with --media is refused unless it
//             is that rate). A project's fps, and --fps with --video, is the decimal
//             as written (29.97 is 2997/100: the engine's frame k at k / 29.97); with --words, 29.97 is NTSC's
//             30000/1001. A --media's frames are read by their timestamps, as a
//             player shows them (those an edit list hides left out): one whose frames don't all sit on a steady rate
//             (frame k at k / rate within a quarter frame, none missing: a phone's varying rate, a dropped frame) is
//             said to vary, where, and its edges are the source's own frames, given as their timestamps in its time
//             base, with the constant rate cut makes it; the words a range holds are those in the sound a cut of it
//             delivers (from its first frame for its frames at that rate, which can end before the source's frames
//             were timed to), the end moved later by whole frames until it carries every word asked for, else each
//             it can't carry said, clipped (in text, and in JSON's "clipped"; "sound" is that span); the edges inside
//             the stretch offered only where their cut's sound holds their sentences and nothing else, each word
//             whole; the captions' edges (subtitles.ts
//             --from and --to) that sound's, printed on their own line ("captions") where they differ from the
//             picture's, which are cut's, else said to be the same ("the captions' edges too"; JSON's "captions",
//             always); a steady one ends at its last frame's end, counted (one held past its rate's frame, as many
//             as it shows for, which cut repeats it as), never past what its packets hold (a download cut short, its
//             frames missing, said). Its words are those heard while the picture lasts: one past its end left out,
//             said, one across it cut to it, said, and in "clipped" by its own time. A --from past the source's end,
//             a stretch with no frame left, or edges whose frames make no whole frame at the constant rate cut makes
//             (a variable rate's frames 1/120 s apart, at 24 fps), is refused (exit 2), as cut would refuse it.
//             --video reads data/words.json where the
//             words are heard, by soundtrack's scripts/heard.ts (beside this skill: subtitles.ts and youtube-package's
//             check read them by it too). First, which file played, the mix among them, is the one they were timed
//             on: by its sha256 (words.json's audioSha256; else, kept none, for a path the words name, "audio" or
//             source.audio, the one the mix's record kept for that path while it holds (that path itself before
//             another name for the same file now, a hard link), whatever is there now (renamed, replaced), else
//             that of the file there now; so the record finds where the mix placed that
//             file though the video plays it only inside the mix; the mix's as its record gives it, while that
//             holds), else that path, else a name only one file played has. A path naming nothing there or kept:
//             what they were timed on can't be told, said. A name two or more share, nothing saying which, and no
//             placement of them in the mix's record by a sha256: where they are heard can't be told, and snap
//             refuses (exit 2), asking for the file's path or audioSha256 in words.json, as subtitles.ts does. Then
//             each file video.json plays is taken on its own: the video's mix, audio/mix.wav, at the words' times
//             (in the file they were timed on) plus each placement the mix gives that file
//             (audio/mix.wav.request.json: every voice block and the music playing it, by its sha256, each its own
//             shift, to a sample, and only while it plays, so a recording used twice is heard twice, a word across
//             two blocks that carry on one another once, and a trimmed song's cut lyric not at all), when its record
//             was made from these words and the mix is the one it made (their sha256 are the files' now), and only
//             with something tying the words to the mix (it played their file, the file they were timed on is the
//             mix itself, or its record names no layer and no file played is theirs: a mix that never played their
//             file holds none of them when the video plays that file itself); the file they were timed on, at their
//             times; any other file (music) aside. None of them played: their own times, with a note saying why. On
//             the video's clock: video.json's audio as one file plays it from 0; each segment of its list puts a word
//             at its "at" plus the word's time less its "from", cut to the segment (to the microsecond, as the render
//             trims it; one cut so said where a range holds it, what is heard of it and what is lost at each end, and
//             in "clipped" by its time as spoken, with the part heard, "heard": every clipped word has one, null
//             where none is heard), so a word no segment plays is left out, one a segment plays twice is there
//             twice, and
//             segments that carry on one another (one mix split in two: the same clock and windows that touch, each
//             to a microsecond) are one. The video ends where its final
//             render (out/<video>/<video>.mp4) does, its frames counted (a last one held, as many as it shows for),
//             else where the render will end it, as subtitles.ts and the check end it too: its length as the engine
//             resolves it (video.json's duration,
//             else where its last segment ends, its at + dur as given, else data/audio.json's duration, else its one
//             audio file's length) in the frames the render makes of it, round(length x fps) at its fps (4.015 s at
//             30 fps ends at 4.000 s; a segment at 0 for 49/48 s at 24 fps is 24.5 frames, so 25). With
//             --lang <code>, that language's dub (dub/<code>/data/words-placed.json), refused unless placed from
//             languages/<code>/narration.txt, or its own script dub/<code>/dub.txt where there is one, as it is now
//             (its paragraphs, each run of whitespace one space): the
//             edges stay as given (the short's range, one picture for every version), and a dubbed sentence either
//             edge cuts is reported.
//             --words: any words.json (align.py transcribe, or `words` below), in the media's own time; from `words`,
//             an edge inside a caption's cue is said to be an estimate. --media reads its frame rate and length.
//             --json: as JSON (range: {first, end, fps}, or {variable, timeBase, firstPts, endPts, constant}).
//   words:    bun <skill>/scripts/shorts.ts words <file.srt> --out <words.json>
//             A caption file's cues as words.json lines, each cue's words spread over its time by their length, marked
//             as made from captions (source.kind "captions"): for snap and subtitles.ts when a plain MP4 comes with
//             captions and no word timings. A cue that ends before it starts, or out of order, is refused, as in
//             captions.
//   shots:   bun <skill>/scripts/shorts.ts shots <media> [--from <s> --to <s>] [--threshold 0.3] --out <dir>
//             The cuts in a stretch of a plain MP4 (where ffmpeg's scene score passes --threshold): shots.json
//             ([{"start", "end"}], in the stretch's own time: 0 s at the frame nearest --from, as cut's plan counts)
//             and contact sheets (shots-1.png ...), each shot's first, middle and last frame as shown, with a centred
//             9:16 window outlined and ticks at each tenth of the width along the top (the x of cut's plan). A video
//             made with code-video knows its cuts (its timeline) and renders at 9:16 itself (render.ts video --size
//             1080x1920): this is for footage and MP4s without their code.
//   cut:      bun <skill>/scripts/shorts.ts cut <media> --from <s> --to <s> --plan <plan.json> --out <picture.mp4>
//             [--size 1080x1920]
//             A plain MP4's stretch at 9:16 (or --size), from the frame nearest --from up to the one nearest --to, its
//             sound from that first frame's time. The cut is a constant rate: one that varies (as snap reads it) made
//             constant (its rate, where it varies and the first frame's time, said, and its sound's end, said, when
//             its frames at that rate end before the source's were timed to), each frame the source's frame on
//             screen at its time, its first frame first, its sound to the edge nearest --to and silence where the
//             constant rate's last frame runs past it (the source's sound there left out), a frame held past its rate's
//             frame repeated through its end (a steady picture's last one, shown from 1.967 to 3 s at 30 fps, is 31
//             frames), a short last sample kept as a whole frame. A stretch that asks for a frame the file's stream
//             says it has and its packets don't hold (a download cut short: its last frame missing) is refused before
//             anything is written (exit 1). Its frames are counted as written: any other count than it says writes
//             nothing (exit 1), as when packets ffprobe lists don't decode. The
//             window is placed on the picture as it is shown (pixels that aren't square made square), and the cut
//             has square pixels.
//             plan.json: {"shots": [{"at": 0, "x": 0.5}, {"at": 4.2, "x": 0.31}, {"at": 9.0, "fit": true}]}, times in
//             the cut's own time (the first at 0), each held until the next: x places the window's centre (a fraction
//             of the source's width; an optional y does the same down), fit shows the whole frame on a blurred copy of
//             itself (for text or a screen across the frame). The source's sound is kept, where it plays, to the
//             sample. Reports each shot's choice and how much the window is scaled up.
//   audio:    bun <skill>/scripts/shorts.ts audio (--video <video> --lang <code> --from <s> --to <s> | --media <file>
//             [--from <s> --to <s>]) --out <file.wav> [--fade-in <s>] [--fade-out <s>] [--target -14]
//             The short's sound: a language's dubbed full track (languages/<code>/mix.wav) cut on the source's range,
//             or any file's sound, whole or a stretch (the passage's own render, picture.mp4, for the original voice:
//             it is already on the short's clock, as the video plays it), to the sample, a sound that starts after the
//             picture's first frame kept where it starts. A dub's track is taken only when soundtrack's dub.py status
//             (free, through uv) finds it made from the dub as it is now. Anything short of that is refused (exit 2):
//             a track older than the dub, a dub.py that can't be asked or doesn't answer, a job without the language,
//             each with the reason and the first free step when it is known (dub.py place or mix); an original it
//             can't read (its data/words.json changed after its mix was built, the usual cause), said, and that
//             building the original's mix again changes the original (the director's call; its render may need to
//             follow). A track the director has approved as it is: --media videos/<v>/languages/<c>/mix.wav --from
//             <s> --to <s> cuts it without the check (on that video's frames, as --video does); each refusal gives
//             that command with every option given (the fades and --target too). No fades unless asked: --fade-in and
//             --fade-out are for an edge that cuts sound (music under the first or last word), about 0.1 s in and
//             0.3 s out. Measured (integrated loudness, true peak), turned up or down by one fixed gain toward
//             --target LUFS, no further than keeps the true peak at -1.5 dBTP (room for the AAC encode, which burn
//             holds to -1 dBTP; no limiter or compressor: the mix stays as it was mixed), measured again. 48 kHz
//             stereo, 24-bit.
//   captions: bun <skill>/scripts/shorts.ts captions <file.srt> --out <file.ass> [--lang <code>] [--size 1080x1920]
//             [--font "<family>"] [--fontsdir <dir>] [--px 64] [--box]
//             An SRT as captions to burn: white bold type with a dark outline (--box: on a dark box, a line each,
//             for a busy picture), the SRT's own line breaks kept, centred at the bottom of the box the short-form
//             apps' buttons and text leave clear. On 1080x1920: 64 px type, a block at most 660 px wide (x 120 to
//             780, clear of TikTok's buttons right of x 780), its bottom edge at y 1248, the outline or the box
//             included; another vertical, square or 4:5 frame takes the same fractions (the sides and the type of its
//             width, the bottom of its height); a landscape frame its own: type 5% of the height, 7% up from the
//             bottom, 10% in from the sides. The face: --font, else one this system has for the language's script
//             (Arial on Windows, Noto Sans elsewhere when installed). Right to left for Arabic, Hebrew, Persian and
//             Urdu (from --lang, or the text). Reports the look, the box, and the longest line against it, estimated
//             and, with an ffmpeg that has libass, as libass draws it, outline or box included (a line with no
//             spaces, as Japanese, Chinese, Thai, Khmer, Lao and Burmese are written, doesn't wrap: break it in the SRT).
//             An SRT (or WebVTT) with a cue whose end isn't after its start, or that starts before the cue before
//             it, or that lasts no hundredth of a second once timed in ASS's hundredths (0.001 to 0.004 s; its times
//             read in whole milliseconds, half a hundredth rounded up: 0.135 to 0.145 s is 0.14 to 0.15), is
//             refused, the cue named, nothing written (exit 1). Only SubRip's tags (<b> <i> <u> <s>, <font>) are
//             read as tags, so a < or > in the text is drawn (x < 3), and a brace or backslash there as itself.
//   burn:     bun <skill>/scripts/shorts.ts burn <picture.mp4> --out <file.mp4> [--ass <file.ass>] [--audio <file.wav>]
//             [--size 720x1280] [--fps 30] [--fontsdir <dir>] [--no-edit-lists]
//             The file a destination takes: the picture from its first frame with the captions drawn in (--ass), the
//             sound from --audio (else the picture's own, where it plays it), H.264 High, yuv420p, square pixels, CRF
//             18 held to 20 Mb/s (a buffer of 4 Mb a second of picture, up to 40, so even a short file's average stays
//             under 24 Mb/s: X on the web and Instagram's publishing API take 25 at most), a closed GOP every 2 s, its
//             index at the front (faststart), AAC-LC 48 kHz stereo 192 kb/s, every sample of the sound kept, as long
//             as the picture; its bitrate is measured on the file and reported. An ordinary MP4, which every place
//             takes by hand: B-frames, and the edit lists ffmpeg writes (the picture's for their delay, the sound's
//             for the AAC encoder's 1024 samples of priming). --no-edit-lists: a copy for the publishing APIs that
//             refuse edit lists (Instagram's and Threads'), named <name>.<version>.api.mp4 (burn
//             <name>.<version>.mp4 --no-edit-lists --out <name>.<version>.api.mp4): no B-frames (at that CRF, a
//             quarter larger on rendered motion graphics, about the same on camera footage) and no edit list in any
//             track, read back from its index, so the whole file plays 1024 samples (21 ms) later, behind the
//             priming: picture and sound in step, every sample kept, the file 21 ms longer. Its true peak is read
//             after the AAC encode, which raises it (1.6 dB measured on speech over music): while it is over -1 dBTP,
//             the sound alone is encoded again from its source, quieter by the excess and 0.5 dB, the picture copied,
//             up to 4 times, each reported; still over, nothing is written (exit 1). --size scales it (720x1280 for
//             X on the web), --fps caps its frame rate (30 for X on the web, which takes 40 at most) everywhere in
//             the file, not on average: a picture whose own rate is over it, or over it by the rate rule (any stretch
//             of its frames, a variable rate's burst too, ahead of the cap by more than its ends' rounding, half a
//             tick of its clock and half a millisecond each, one stray frame set aside in an irregular picture), is
//             made a constant --fps, the stretch said, and the written file is read by the same rule on its own
//             clock, its closest frames reported; a picture within the cap only by its own clock's rounding, over it
//             on the finer clock it is written on, is encoded again, made a constant --fps (still over the cap,
//             nothing is written: exit 1). --fps only caps: a 20 fps picture stays 20. To raise a rate (some places
//             take 23 or 24 fps at least: frames / (length - 2s - 1 us) at least that), make it constant first, its
//             frames repeated (ffmpeg -i <in> -vf fps=30 <out.mp4>), or render it at 30; a regular 23.976 is said to
//             be 24 by name, unverified (Facebook documents 24 to 60), the 30 fps copy named as the safe one.
//             A steady picture is written at its own constant rate, a last frame held past its rate's frame repeated
//             through its end (a variable rate is kept as it is, unless its last frame is held so: then made the
//             constant rate cut makes, said). Made constant, a steady picture at its own rate keeps each frame in its
//             slot; any other (capped below its rate, or a variable rate) shows at each slot's time the frame on screen
//             then in the source's true time (a regular picture's frames on their grid, 67 ms on a millisecond clock
//             at 66.667), its first frame first; how they are picked never changes how many there are. At a constant
//             rate the frames are counted before the encode: a steady
//             picture at its own rate, uncapped or at an --fps that is its rate, as snap and cut count it (its
//             frames, a held last one as many as it shows for, a short last sample its own slot), otherwise its
//             length times the rate rounded half up (59 frames at 60 fps, --fps 30: 30); the encode held to that
//             count and the sound as long as the picture it makes. A picture whose stream says frames its packets
//             don't hold (a download cut short), in its own frames, is refused before any conversion, at any --fps
//             (exit 1), and so is one too short for one frame at the rate (exit 2). Its frames are
//             counted as written: any other count than the picture's (made constant, as many as it shows for)
//             writes nothing (exit 1), as when ffmpeg writes a variable rate on a coarser clock than its frames come
//             (--fps makes it constant first). A file that records no length (a streamed WebM) is as long as its
//             packets' times say.
//   sheet:    bun <skill>/scripts/shorts.ts sheet <file.mp4> [--n 8 | --times <s,s,...>] [--guides] --out <file.png>
//             Frames of a file in one image, as shown, each with its time. --guides draws the safe areas of the ad
//             specs on a vertical, square or 4:5 frame (1080x1920's numbers as fractions: Google's 288/672/48/192 px
//             in yellow, Meta's 14%/35%/6% in cyan, a third-party reading of TikTok's 240/660/120 in magenta and its
//             buttons from x 780 below y 840 filled) and the captions' box in white; on a landscape frame, the 90%
//             title-safe area. They are ad-overlay guides: the platforms publish no safe area for posts.
//   check:    bun <skill>/scripts/shorts.ts check <file.mp4> [--from <s> --to <s>]
//             The delivered file: its length (against --to minus --from, to a frame; with no edit lists, the AAC
//             encoder's 21 ms of priming allowed too) and its frames as a player shows them (those an edit list hides
//             left out, one per time shown: the encoded count said beside them where they differ), counted; a stream
//             that says half a frame or more past what its packets reach fails (a download cut short?); size (pixels
//             that aren't square warn: an app that ignores their shape shows the
//             picture stretched), frame rate (the fastest it holds, not its average, by the rate rule: over a limit L
//             when a stretch of its frames gets ahead of a clock ticking at L by more than 2s + 1 us, s being half a
//             tick of the file's clock and half a millisecond, in whole numbers on that clock, one stray frame set
//             aside in an irregular picture of five frames or more; the stretch that decides it named, its frames,
//             and their rate when it is faster than the file's (a steady 61, 60.5 or 60.3 fps timed in milliseconds
//             is over 60 on that clock and copied onto a finer one; a steady 60 isn't, nor a steady 30 with one stray
//             frame over 40); a variable rate (its frames on no
//             steady rate) warns, its average, its frames over its length, said; over 60 fails, over 40 names X on
//             the web's limit; a rate said as the whole one its clock can't tell it from), codecs, profile, pixel
//             format, its index at the
//             front (faststart), its sound's loudness and true peak (over -1 dBTP fails), and its first and last
//             frames.
//             Exit 1 when something fails; a warning doesn't fail it. A silent sound and a black first or last frame
//             are warnings, things to look at (a passage can be silent on purpose, a fade can start or end on black):
//             the first frame is what a feed shows before play where no cover is set.
//
// ffmpeg: Windows: winget install Gyan.FFmpeg. macOS: brew install ffmpeg-full (Homebrew's plain ffmpeg has had no
// libass since 2026-01-13; ffmpeg-full isn't put on PATH: FFMPEG="$(brew --prefix ffmpeg-full)/bin/ffmpeg").
// Debian and Ubuntu: sudo apt install ffmpeg.

import { closeSync, copyFileSync, existsSync, fstatSync, linkSync, lstatSync, mkdirSync, mkdtempSync, openSync, readdirSync, readFileSync, readlinkSync, readSync, realpathSync, renameSync, rmSync, statSync, writeFileSync, writeSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// (the files this run made for its writes (claim), each until it is placed under its own name: removed on any exit
// before that, a failed probe of one too; never a file the run didn't make. And its temporary folders (tmp), which
// hold only files it made or linked there: removed on any exit too)
const OWN = new Set<string>(), TEMPS = new Set<string>();
process.on('exit', () => {
  for (const f of OWN) { try { rmSync(f, { force: true }); } catch {} }
  for (const d of TEMPS) { try { rmSync(d, { recursive: true, force: true }); } catch {} }
});
const argv = process.argv.slice(2);
const MODES =['snap', 'words', 'shots', 'cut', 'audio', 'captions', 'burn', 'sheet', 'check'];
const mode = argv[0] && !argv[0].startsWith('--') ? argv[0] : '';
const VALUED = new Set(['video', 'lang', 'words', 'media', 'from', 'to', 'fps', 'pre', 'post', 'out', 'threshold', 'plan',
  'size', 'fade-in', 'fade-out', 'target', 'font', 'fontsdir', 'px', 'ass', 'audio', 'n', 'times', 'root']);
const FLAGS = new Set(['json', 'guides', 'box', 'no-edit-lists']);
const ALLOWED: Record<string, string[]> = {
  snap: ['video', 'lang', 'words', 'media', 'from', 'to', 'fps', 'pre', 'post', 'json'],
  words: ['out'],
  shots: ['from', 'to', 'threshold', 'out'],
  cut: ['from', 'to', 'plan', 'out', 'size'],
  audio: ['video', 'lang', 'media', 'from', 'to', 'out', 'fade-in', 'fade-out', 'target'],
  captions: ['out', 'lang', 'size', 'font', 'fontsdir', 'px', 'box'],
  burn: ['out', 'ass', 'audio', 'size', 'fps', 'fontsdir', 'no-edit-lists'],
  sheet: ['n', 'times', 'guides', 'out'],
  check: ['from', 'to'],
};
const opts = new Map<string, string>();
const positional: string[] = [];
for (let i = mode ? 1 : 0; i < argv.length; i++) {
  const a = argv[i];
  if (!a.startsWith('--')) { positional.push(a); continue; }
  const k = a.slice(2);
  if (k === 'help' || k === 'h') opts.set('help', '1');
  else if (FLAGS.has(k)) opts.set(k, '1');
  else if (VALUED.has(k)) {
    const v = argv[i + 1];
    if (v === undefined || v.startsWith('--')) fail(`--${k} needs a value`);
    opts.set(k, v); i++;
  } else fail(`unknown option --${k} (see: bun <skill>/scripts/shorts.ts --help)`);
}
const opt = (k: string, d?: string) => opts.get(k) ?? d;

function fail(msg: string): never { console.error(`shorts: ${msg}`); process.exit(2); }
/** A failure of the work itself (ffmpeg failed, a file couldn't be written), not of how it was asked: exit 1. */
function broke(msg: string): never { console.error(`shorts: ${msg}`); process.exit(1); }
function usage(): never {
  const head: string[] = [];
  for (const l of readFileSync(import.meta.path, 'utf8').replace(/\r\n?/g, '\n').split('\n').slice(1)) {
    if (!l.startsWith('//')) break;
    head.push(l.slice(3));
  }
  console.log(head.join('\n'));
  process.exit(0);
}
if (!mode || opts.has('help') || mode === 'help') usage();
if (!MODES.includes(mode)) fail(`unknown mode "${mode}": use ${MODES.join(', ')}`);
for (const k of opts.keys()) {
  if (k !== 'root' && !ALLOWED[mode].includes(k)) fail(`--${k} isn't an option of ${mode} (see --help)`);
}

const ROOT = path.resolve(opt('root', '.')!);
const WIN = process.platform === 'win32';
const FFMPEG = process.env.FFMPEG || 'ffmpeg';
// (an ffprobe beside the FFMPEG named, before the one on PATH: the same build)
const FFPROBE = process.env.FFPROBE || (() => {
  if (!process.env.FFMPEG) return 'ffprobe';
  const beside = path.join(path.dirname(process.env.FFMPEG), WIN ? 'ffprobe.exe' : 'ffprobe');
  return existsSync(beside) ? beside : 'ffprobe';
})();

// ---------------------------------------------------------------------------------------------------------------
// small helpers

const rel = (p: string) => {
  const r = path.relative(ROOT, p);
  return (r && !r.startsWith('..') && !path.isAbsolute(r) ? r : p).replace(/\\/g, '/');
};
function readText(file: string): string { return readFileSync(file, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n'); }
function readJson(file: string): any {
  try { return JSON.parse(readText(file)); } catch (e) { fail(`${rel(file)}: not readable JSON (${(e as Error).message})`); }
}
const fix = (t: number, n = 3) => t.toFixed(n);
const t4 = (t: number) => +t.toFixed(4);
const t6 = (t: number) => +t.toFixed(6);
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const even = (x: number) => Math.max(2, 2 * Math.round(x / 2));
const lastLine = (s: string) => s.trim().split('\n').filter((l) => l.trim()).pop()?.trim() ?? '';
const graphemes = (s: string) => [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s)].map((g) => g.segment);

/** Seconds from a plain number (12.5), m:ss(.s) or h:mm:ss(.s); undefined for anything else. */
function parseClock(s: string): number | undefined {
  const m = /^(?:(\d+):)?(\d{1,2}):(\d{2}(?:\.\d+)?)$/.exec(s.trim());
  if (m) {
    if (+m[3] >= 60 || (m[1] !== undefined && +m[2] > 59)) return undefined;
    return (m[1] ? +m[1] * 3600 : 0) + +m[2] * 60 + +m[3];
  }
  return /^\d+(\.\d+)?$/.test(s.trim()) ? +s : undefined;
}
function seconds(k: string): number | undefined {
  const v = opt(k);
  if (v === undefined) return undefined;
  const s = parseClock(v);
  if (s === undefined) fail(`--${k} ${v}: seconds (12.5) or m:ss (1:02.5)`);
  return s;
}
function need(k: string, what: string): number {
  const s = seconds(k);
  if (s === undefined) fail(`needs --${k} <s>: ${what}`);
  return s;
}
function numOpt(k: string, d: number, ok: (x: number) => boolean, what: string): number {
  const v = opt(k);
  if (v === undefined) return d;
  const x = Number(v);
  if (!Number.isFinite(x) || !ok(x)) fail(`--${k} ${v}: ${what}`);
  return x;
}
/** A frame rate as a fraction, so a frame's time is exact: num/den frames a second, `text` as ffmpeg writes it. */
type Rate = { num: number; den: number; text: string; fps: number };
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
/** A frame rate from 30000/1001 (as given), 29.97 (NTSC's 30000/1001), 30 (30/1) or 12.5 (25/2); null for anything
 *  else. */
function rational(s: string | number | undefined | null): Rate | null {
  if (s === undefined || s === null) return null;
  const str = String(s).trim();
  let num: number, den: number;
  const m = /^(\d+)\/(\d+)$/.exec(str);
  if (m) { num = +m[1]; den = +m[2]; }
  else if (/^\d+(\.\d+)?$/.test(str)) {
    const x = +str;
    const ntsc = [24, 30, 48, 60, 120, 240].find((b) => Math.abs(x - b * 1000 / 1001) < 0.006);
    if (ntsc) { num = ntsc * 1000; den = 1001; } else { num = Math.round(x * 1000); den = 1000; }
  } else return null;
  if (!(num > 0 && den > 0)) return null;
  const g = gcd(num, den);
  num /= g; den /= g;
  return num / den <= 1000 ? { num, den, text: `${num}/${den}`, fps: num / den } : null;
}
/** A project's frame rate as it declares it (video.json's fps, or a rate its render is asked for): the exact decimal
 *  it writes, 29.97 as 2997/100, not NTSC's 30000/1001, as the engine places frame k at k / fps with fps as written;
 *  null for anything else. (30000/1001's frame 300 is at 10.01 s, before the engine's 10.01001, so its edge let the
 *  word before it in.) An MP4's own rate stays its own (rational). */
function declared(x: unknown): Rate | null {
  if (typeof x !== 'number' || !Number.isFinite(x) || !(x > 0)) return null;
  const m = /^(\d+)(?:\.(\d+))?$/.exec(String(x));
  if (!m) return null;
  let num = BigInt(m[1] + (m[2] ?? '')), den = 10n ** BigInt((m[2] ?? '').length);
  const g = (a: bigint, b: bigint): bigint => (b ? g(b, a % b) : a), k = g(num, den);
  num /= k; den /= k;
  if (num > BigInt(Number.MAX_SAFE_INTEGER) || den > BigInt(Number.MAX_SAFE_INTEGER)) return null;
  const r = { num: Number(num), den: Number(den) };
  return r.num / r.den <= 1000 ? { ...r, text: `${r.num}/${r.den}`, fps: r.num / r.den } : null;
}
/** The common rate nearest a variable one's average (what a constant copy of it plays at). */
function standardRate(x: number): Rate {
  const all = ['24000/1001', '24/1', '25/1', '30000/1001', '30/1', '50/1', '60000/1001', '60/1'].map((t) => rational(t)!);
  return all.reduce((p, q) => (Math.abs(q.fps - x) < Math.abs(p.fps - x) ? q : p));
}
/** The first index of a sorted list whose value is at least x (the list's length when none is). */
function lowerBound(xs: number[], x: number): number {
  let lo = 0, hi = xs.length;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (xs[mid] < x) lo = mid + 1; else hi = mid; }
  return lo;
}
function parseSize(s: string, k = 'size'): { W: number; H: number } {
  const m = /^(\d+)x(\d+)$/.exec(s);
  if (!m || +m[1] < 16 || +m[2] < 16 || +m[1] % 2 || +m[2] % 2) fail(`--${k} ${s}: <width>x<height> in even pixels (H.264 needs even sizes), e.g. 1080x1920`);
  return { W: +m[1], H: +m[2] };
}
/** Two paths that name one file: one file by its identity where both exist (a hard link to it, a link followed, a
 *  name in another case where the file system folds it), else by the path (case folded where the system folds it). */
function sameFile(a: string, b: string): boolean {
  try {
    const x = statSync(a, { bigint: true }), y = statSync(b, { bigint: true });
    if (x.ino !== 0n && x.ino === y.ino && x.dev === y.dev) return true;
  } catch {}
  const norm = (p: string) => { let r = path.resolve(p); try { r = realpathSync.native(r); } catch {} return process.platform === 'win32' || process.platform === 'darwin' ? r.toLowerCase() : r; };
  return norm(a) === norm(b);
}
// the extension a mode's file is written with while it is made (ffmpeg reads the format from it)
const PART_EXT: Record<string, string> = { cut: '.mp4', audio: '.wav', burn: '.mp4', sheet: '.png', words: '.json', captions: '.ass' };
/** A NEW FILE FOR EACH WRITE: a short name in `out`'s folder that nothing holds (.<8 hex>.part.mp4, ending in `ext`,
 *  the mode's, which ffmpeg reads the format from), made by this run alone (exclusively, wx: where a file or folder
 *  holds the name, another), open for writing, once `out` has passed the gate (guard). Every file is written there
 *  and then put in place (place), and only such a file is removed, on a failure or an exit before it is placed. A
 *  predictable name (x.part.json) was taken as the run's to clear: words --out story.json deleted the story.part.json
 *  an earlier run had written as its output; and one built on the output's (x.<6 hex>.part.json) passed the 255
 *  characters a name may have where the output's own, 245, didn't. */
function claimFd(out: string, ext = PART_EXT[mode] ?? path.extname(out)): { file: string; fd: number } {
  guard([out]);
  for (let k = 0; ; k++) {
    const file = path.join(path.dirname(out), `.${Math.floor(Math.random() * 0x100000000).toString(16).padStart(8, '0')}.part${ext}`);
    try {
      const fd = openSync(file, 'wx');
      OWN.add(file);
      return { file, fd };
    } catch (e) {
      if ((e as any)?.code === 'EEXIST' && k < 100) continue;
      return broke(`can't make a file beside ${rel(out)} to write it in (${(e as Error).message})`);
    }
  }
}
/** That file's name, closed, for ffmpeg or a copy to write: a file of the run's own, so writing it writes nothing else. */
const claim = (out: string, ext?: string) => { const { file, fd } = claimFd(out, ext); closeSync(fd); return file; };
/** Text written to a new file made for it alone (claimFd), then put in place. */
function writeNew(out: string, text: string, ext?: string) {
  const { file, fd } = claimFd(out, ext);
  try { writeSync(fd, text); } finally { closeSync(fd); }
  place(file, out);
}
const INPUT_KEYS = ['media', 'ass', 'audio', 'plan', 'words'];
/** Where the file system puts a path, there or not yet: the deepest part of it that exists, through its links (the
 *  system's own realpath: a junction followed, an 8.3 short name and the case as stored), and the rest as named; a
 *  link to a place not there yet taken to where it leads (writing there makes that place, and the link then leads to
 *  it), as soundtrack's subtitles.ts places a path (placeOf), its own last part followed too. videos/v/audio a
 *  junction to a shared/ not made yet once let words --out shared/mix.wav/words.json make a folder of the mix.wav
 *  video.json names there, and audio --out shared/mix.wav write that mix: the path stopped above the link. */
function real(p: string, hops = 0): string {
  const r = path.resolve(p), rest: string[] = [];
  for (let dir = r; ; ) {
    try { return path.join(realpathSync.native(dir), ...rest); } catch {}
    if (hops < 32) try { return real(path.join(path.resolve(path.dirname(dir), readlinkSync(dir)), ...rest), hops + 1); } catch {}
    const up = path.dirname(dir);
    if (up === dir) return r;
    rest.unshift(path.basename(dir));
    dir = up;
  }
}
/** A path compared as the file system compares names (its case folded where the system folds it). */
const caseOf = (p: string) => (WIN || process.platform === 'darwin' ? p.toLowerCase() : p);
/** Whether a path is a folder or lies inside it; `strictly`, inside it only. */
function inside(p: string, dir: string, strictly = false): boolean {
  const r = path.relative(caseOf(path.resolve(dir)), caseOf(path.resolve(p)));
  return r === '' ? !strictly : r.split(path.sep)[0] !== '..' && !path.isAbsolute(r);
}
/** A file or folder's identity: its volume and file number, the same by any name for it (a junction, an 8.3 short
 *  name, a subst drive, \\localhost\c$: each gave the same), else (a file system that numbers none) its real path. */
function idOf(p: string): string | undefined {
  try {
    const s = statSync(p, { bigint: true });
    return s.ino !== 0n ? `${s.dev}:${s.ino}` : `@${caseOf(realpathSync.native(p))}`;
  } catch { return undefined; }
}
const isDir = (p: string) => { try { return statSync(p).isDirectory(); } catch { return false; } };
/** The project's video folders: each folder of videos/ that holds a video.json (a folder of media under ~/Videos, or
 *  a project with none, has none, and keeps nothing). */
function videoFolders(): string[] {
  const videos = path.join(ROOT, 'videos');
  try { return readdirSync(videos).filter((x) => existsSync(path.join(videos, x, 'video.json'))); } catch { return []; }
}
/** EVERY FOLDER A PROJECT'S VIDEO FOLDER REACHES, by identity (idOf), each with its video and the path the walk took
 *  to it through that folder (videos/v/audio for the folder a junction there leads to): from videos/<x>/, its folders
 *  and, through each link to a folder (a junction, a symbolic link), the folders it leads to and theirs, each once (a
 *  link back up ends there), its own shorts/ folder left out wherever it is reached (where shorts/ is that folder
 *  itself, not a link to another). Only folders are read, never a file's details: a video folder of 2,000 folders
 *  and 20,000 files added 0.1 s to a run, one of 10,000 folders 0.5 to 0.7 s. Read once a run. videos/v/audio a
 *  junction to shared/, and out/j one to videos/v/audio, once let out/j/mix.wav replace the mix: its name is in out/,
 *  its place in shared/. A link to a place not there yet has no identity: where it leads is kept by its place
 *  (LINKED, real), the folder or file it will be. */
let KEPT: Map<string, { v: string; at: string }> | undefined;
/** The places the walk's links lead to that aren't there yet (a junction to a folder not made, a link to a file not
 *  made), each where it is (real) with its video and the link: the video's, made or not, as the folders it reaches. */
let LINKED: { place: string; v: string; at: string }[] = [];
function keptFolders(): Map<string, { v: string; at: string }> {
  if (KEPT) return KEPT;
  KEPT = new Map(); LINKED = [];
  for (const v of videoFolders()) {
    const F = path.join(ROOT, 'videos', v), S = path.join(F, 'shorts');
    const own = isDir(S) && caseOf(real(S)) === caseOf(path.join(real(F), 'shorts')) ? idOf(S) : undefined;
    const queue = [F];
    for (let i = 0; i < queue.length; i++) {
      const d = queue[i], id = idOf(d);
      if (!id || id === own || KEPT.has(id)) continue;
      KEPT.set(id, { v, at: d });
      let entries: any[];
      try { entries = readdirSync(d, { withFileTypes: true }); } catch { continue; }
      for (const e of entries) {
        const c = path.join(d, e.name);
        if (e.isDirectory() || (e.isSymbolicLink() && isDir(c))) queue.push(c);
        else if (e.isSymbolicLink() && !existsSync(c)) LINKED.push({ place: real(c), v, at: c });
      }
    }
  }
  return KEPT;
}
/** The files each project's video.json names (its sound, its segments' files, any string in it that names a file,
 *  relative to its folder), by identity, wherever they are: a mix kept outside the folder is the original's too; and
 *  by where the file system puts the name (real), so one not made yet is the original's to make. */
let NAMED: Map<string, { v: string; file: string; key: string }> | undefined;
function namedFiles(): Map<string, { v: string; file: string; key: string }> {
  if (NAMED) return NAMED;
  NAMED = new Map();
  for (const v of videoFolders()) {
    const F = path.join(ROOT, 'videos', v);
    let doc: unknown;
    try { doc = JSON.parse(readText(path.join(F, 'video.json'))); } catch { continue; }
    const walk = (x: unknown, key: string) => {
      if (typeof x === 'string') {
        const f = path.resolve(F, x), at = `@${caseOf(real(f))}`;
        try { if (statSync(f).isFile()) { const id = idOf(f); if (id && !NAMED!.has(id)) NAMED!.set(id, { v, file: f, key }); } } catch {}
        if (!isDir(f) && !NAMED!.has(at)) NAMED!.set(at, { v, file: f, key });
      } else if (Array.isArray(x)) x.forEach((y, i) => walk(y, `${key}[${i}]`));
      else if (x && typeof x === 'object') for (const [k, y] of Object.entries(x)) walk(y, key ? `${key}.${k}` : k);
    };
    walk(doc, '');
  }
  return NAMED;
}
/** A PROJECT'S VIDEO FOLDER STAYS AS IT WAS: an output (a file, or shots' folder: `folder`) is refused (exit 2) in
 *  videos/<x>/, any x with a video.json, whatever the mode reads, but inside its own shorts/ folder, which holds the
 *  short's record and captions. Both where it is named and where the file system puts it (real: a junction followed)
 *  are checked, against each folder as named and where it leads, so a link in or out of one doesn't pass it. Its
 *  shorts/ folder counts only where it is that folder itself (its real path the folder's, then shorts), not a link to
 *  another; and a file goes inside it, not in its place. Then by identity: the deepest folder of the output that
 *  exists (a file's own folder, shots' folder itself) is none the video's folder reaches (keptFolders), whatever way
 *  it is named, but the video's folder itself where the output goes in its shorts/ folder not made yet; and the
 *  output, a file or a folder, is no file its video.json names (namedFiles), made or not (a folder made where one
 *  goes keeps it from being made), nor inside a place a link in the video's folder leads to that isn't there yet
 *  (LINKED); nor a file where a folder above one of those, not made yet, goes. audio --video v --lang es --out
 *  videos/v/audio/mix.wav once replaced the mix dub.py measures the dub against; so did one from a render of the
 *  short, which reads nothing in videos/, and through videos/v made a junction elsewhere, a shorts/ junction to
 *  videos/v/audio, and a junction to a junction (out/j to videos/v/audio, itself one to shared/). On Windows a name
 *  ending in a dot or a space, or holding a colon, is refused: Bun takes it as written and ffmpeg as Windows reads it
 *  (the dot dropped, the colon a stream inside a file), two places for one name. */
function keepOriginal(p: string, who: string, folder = false, tail = '') {
  if (WIN) {
    const r = path.resolve(p), names = r.slice(path.parse(r).root.length).split(/[\\/]/).filter(Boolean);
    if (names.some((x) => /[. ]$/.test(x) || x.includes(':'))) fail(`${who}: a name that ends in a dot or a space, or holds a colon, is read two ways on Windows (the dot or space dropped, the colon a stream inside another file): name it plainly`);
  }
  const at = [path.resolve(p), real(p)];
  for (const v of videoFolders()) {
    const F = path.join(ROOT, 'videos', v), Fr = real(F), S = path.join(F, 'shorts'), Sr = real(S);
    if (!at.some((x) => inside(x, F) || inside(x, Fr))) continue;
    const own = caseOf(Sr) === caseOf(path.join(Fr, 'shorts'));
    if (own && at.every((x) => !(inside(x, F) || inside(x, Fr)) || inside(x, S, !folder) || inside(x, Sr, !folder))) continue;
    // (the link said where the name alone would pass: out of the folder, or inside its shorts/)
    const named = inside(at[0], F) || inside(at[0], Fr), byName = !named || (own && (inside(at[0], S, !folder) || inside(at[0], Sr, !folder)));
    const via = byName ? ` through a link (it lands in ${rel(at[1])})` : '';
    const why = !own && inside(at[0], S) ? `its shorts/ folder is a link to ${rel(Sr)}, so it is kept as the rest is`
      : own && !folder && at.some((x) => (inside(x, S) && !inside(x, S, true)) || (inside(x, Sr) && !inside(x, Sr, true))) ? 'a file goes inside its shorts/ folder, not in that folder\'s place'
      : 'only its shorts/ folder takes the short\'s record and captions';
    fail(`${who} is inside videos/${v}/${via}, the original video's folder, which a short leaves as it was (${why}): write it to out/${v}/shorts/<name>/${tail}`);
  }
  const target = path.resolve(p);
  let d = folder ? target : path.dirname(target);
  while (!isDir(d)) { const up = path.dirname(d); if (up === d) break; d = up; }
  const k = keptFolders().get(idOf(d) ?? ''), rest = path.relative(d, target).split(path.sep);
  // (the video's folder itself, its shorts/ not made yet: the output goes in that shorts/ folder, which it may)
  const toShorts = k && k.at === path.join(ROOT, 'videos', k.v) && caseOf(rest[0]) === 'shorts' && (folder || rest.length > 1);
  if (k && !toShorts) fail(`${who} is inside videos/${k.v}/ by another way to it (it is ${rel(path.join(k.at, path.relative(d, target)))}, through a link or another name for the folder), the original video's folder, which a short leaves as it was (only its shorts/ folder takes the short's record and captions): write it to out/${k.v}/shorts/<name>/${tail}`);
  // (where a link in a video's folder leads, not there yet: the video's, as it will be once made)
  const rt = real(target), l = (keptFolders(), LINKED).find((x) => inside(rt, x.place));
  if (l) fail(`${who} is where ${rel(l.at)} leads (${rel(l.place)}, not made yet), a link in videos/${l.v}/, the original video's folder, which a short leaves as it was (only its shorts/ folder takes the short's record and captions): write it to out/${l.v}/shorts/<name>/${tail}`);
  // (a file, not there yet, where a folder above such a place goes, or above a file video.json names not made yet:
  // that place could never be made. videos/v/audio a junction to shared/session, neither made, and words --out
  // shared wrote a file named shared; a folder there is fine, and a file beside it, shared/other.json)
  if (!folder && !existsSync(rt)) {
    const above = LINKED.find((x) => inside(x.place, rt, true));
    if (above) fail(`${who} would be a file where a folder goes: ${rel(above.at)}, a link in videos/${above.v}/, the original video's folder, leads to ${rel(above.place)}, not made yet, which a file at ${rel(rt)} would keep from being made: write it to out/${above.v}/shorts/<name>/${tail}`);
    const under = [...namedFiles()].find(([k, x]) => k.startsWith('@') && inside(k.slice(1), rt, true) && !existsSync(x.file))?.[1];
    if (under) fail(`${who} would be a file where a folder goes: videos/${under.v}/video.json names ${rel(under.file)} (${under.key}), not made yet, which a file at ${rel(rt)} would keep from being made: write it to out/${under.v}/shorts/<name>/${tail}`);
  }
  const n = namedFiles().get(idOf(target) ?? '') ?? namedFiles().get(`@${caseOf(real(target))}`);
  if (n) fail(`${who} is ${rel(n.file)}, the file videos/${n.v}/video.json names (${n.key}), which a short leaves as it was: write it to out/${n.v}/shorts/<name>/${tail}`);
}
/** THE GATE EVERY WRITE PASSES: each file a run writes is kept from the original's (keepOriginal: a project's video
 *  folders, wherever a link to one leads, and the files its video.json names), checked once, before it is written.
 *  claimFd, which makes the file every write goes to, calls it for its file; a mode that writes several (shots: its
 *  list and its contact sheets) calls it first for all of them, so a run that would replace one refuses whole, before
 *  anything is written. `who` says the file in a refusal. shots --out external once replaced external/shots.json and
 *  external/shots-1.png, which video.json named, where words --out external/shots.json was refused: only shots'
 *  folder was checked, never its files. */
const GUARDED = new Set<string>();
function guard(files: string[], who = (f: string) => `--out ${rel(f)}`, tail = '') {
  for (const f of files) {
    const p = path.resolve(f), key = caseOf(p);
    if (GUARDED.has(key)) continue;
    keepOriginal(p, who(p), false, tail);
    GUARDED.add(key);
  }
}
/** EVERY FOLDER A RUN MAKES, checked before any is made: each folder of `dir` not made yet, from the one below the
 *  deepest that is down to `dir` itself, is kept from the original's as an output is (keepOriginal: a project's
 *  video folders, wherever a link to one leads, and a file its video.json names, made or not). words --out
 *  external/mix.wav/words.json once made a folder of the mix.wav a video.json named and hadn't made yet, and shots
 *  --out external/track.wav one of its track.wav, so neither could be made. The run's own temporary folders (tmp)
 *  are its alone. */
function checkFolders(dir: string, who: (d: string) => string) {
  const missing: string[] = [];
  for (let d = path.resolve(dir); !existsSync(d); ) { missing.unshift(d); const up = path.dirname(d); if (up === d) break; d = up; }
  for (const d of missing) keepOriginal(d, who(d), true);
}
/** --out, checked against every file the mode reads: those named (positional, --media ...) and `read`, the ones it
 *  finds itself (a dub's track, video.json); kept out of a project's video folders (keepOriginal); and never a folder
 *  (a file mode writes a file: a folder there once reached the rename, and was said to be open in a player). */
function outPath(what: string, read: string[] = []): string {
  const o = opt('out');
  if (!o) fail(`needs --out <${what}>`);
  const p = path.resolve(ROOT, o);
  // (an output never replaces what it is made from, under its own name or a hard link: the original stays as it was)
  const named = [...positional, ...INPUT_KEYS.map((k) => opt(k)).filter((v): v is string => !!v)];
  for (const f of [...named.map((x) => path.resolve(ROOT, x)), ...read]) {
    if (sameFile(f, p)) fail(`--out ${o} is ${rel(f)}, an input: write to another file, so the input stays as it was`);
  }
  guard([p], () => `--out ${o}`);
  const asFile = `--out names the file to write (${o.replace(/[\\/]+$/, '')}/<name>${PART_EXT[mode] ?? ''})`;
  if (isDir(p)) fail(`--out ${o} is a folder: ${asFile}`);
  if (/[\\/]$/.test(o)) fail(`--out ${o} names a folder (it ends in a slash): ${asFile}`);
  checkFolders(path.dirname(p), (d) => `the folder ${rel(d)}, which --out ${o} would make,`);
  try { mkdirSync(path.dirname(p), { recursive: true }); }
  catch (e) { fail(`--out ${o}: can't make the folder it goes in (${(e as Error).message})`); }
  return p;
}
function inputPath(p: string | undefined, what: string): string {
  if (!p) fail(`needs ${what} (see --help)`);
  const f = path.resolve(ROOT, p);
  if (!existsSync(f)) fail(`${p} doesn't exist (paths are relative to ${ROOT})`);
  return f;
}
/** A file written under a name of its own (claim) and given its name when complete: a failed run never leaves half a
 *  file under the name a destination takes. The rename replaces the name, so a hard link there to another file (the
 *  original's words.json) is replaced, the other file left as it was. */
function place(part: string, out: string) {
  guard([out]);
  OWN.delete(part);
  try { renameSync(part, out); }
  catch (e) { broke(`can't replace ${rel(out)} (${(e as Error).message}): is it open in a player? Close it and run again; the new file is ${rel(part)}`); }
}
const tmp = () => { const d = mkdtempSync(path.join(os.tmpdir(), 'audara-shorts-')); TEMPS.add(d); return d; };
const drop = (dir: string) => { try { rmSync(dir, { recursive: true, force: true }); } catch {} TEMPS.delete(dir); };
/** THE CAPTIONS AS LIBASS IS GIVEN THEM: the ass filter on the run's own short copy of the captions, in its temporary
 *  folder `work`, and of their faces' folder (`fontsdir`: each file in it, linked where it can be, else copied, under
 *  a short name; libass reads a face by its name inside the file): libass opens the path a filter names as it is, and
 *  can't open one over 260 characters on Windows, so burn --ass with a captions file named in 240 letters, which
 *  captions writes, failed to read it. */
function assFilter(work: string, ass: string, fontsdir?: string): string {
  const a = path.join(work, 'c.ass');
  copyFileSync(ass, a);
  if (!fontsdir) return `ass=filename=${filterPath(a)}`;
  const f = path.join(work, 'f');
  mkdirSync(f);
  let i = 0;
  for (const name of readdirSync(fontsdir)) {
    const from = path.join(fontsdir, name);
    try { if (!statSync(from).isFile()) continue; } catch { continue; }
    const to = path.join(f, `${i++}${path.extname(name).slice(0, 8)}`);
    try { linkSync(from, to); } catch { copyFileSync(from, to); }
  }
  return `ass=filename=${filterPath(a)}:fontsdir=${filterPath(f)}`;
}

// ---------------------------------------------------------------------------------------------------------------
// ffmpeg and ffprobe

const INSTALL = 'Windows: winget install Gyan.FFmpeg; macOS: brew install ffmpeg-full, then FFMPEG="$(brew --prefix ffmpeg-full)/bin/ffmpeg" (it isn\'t put on PATH); Debian and Ubuntu: sudo apt install ffmpeg';
function run(bin: string, args: string[], cwd?: string) {
  let r: ReturnType<typeof Bun.spawnSync>;
  try { r = Bun.spawnSync([bin, ...args], { cwd, stdin: 'ignore', stdout: 'pipe', stderr: 'pipe' }); }
  catch (e) {
    const env = bin === FFPROBE ? 'FFPROBE' : 'FFMPEG';
    // (anything else that stops it starting, as a .cmd wrapper that can't take a % in an argument, said as it is)
    if ((e as any)?.code !== 'ENOENT' && !/not found/i.test(String((e as Error)?.message))) return broke(`couldn't start ${bin}: ${(e as Error)?.message ?? e}${process.env[env] ? ` (${env}=${process.env[env]}: name the program itself, not a script around it)` : ''}`);
    return fail(`${bin} not found${process.env[env] ? ` (${env}=${process.env[env]})` : ''}. Install ffmpeg (${INSTALL}), then open a new terminal so it is on PATH, or set ${env} to its path.`);
  }
  return { code: r.exitCode ?? -1, out: r.stdout?.toString() ?? '', err: r.stderr?.toString() ?? '', bytes: r.stdout as Buffer };
}
/** The decoder's own words where ffmpeg's log says its input didn't decode, else undefined. */
const decodeError = (err: string) => /(Decoding error|Error (while decoding|submitting packet to decoder|processing packet in decoder)|corrupt decoded frame)[^\r\n]*/i.exec(err)?.[0].trim();
const damaged = (what: string, bad: string) => `ffmpeg failed ${what}: its input doesn't decode whole (${bad}), a damaged file? Nothing is written`;
/** ffmpeg, or a failure that says what it was doing; `partial`, the file it was writing, is removed when it fails. A
 *  failure to decode its input (WHOLE) is said as that, the decoder's own words. */
function ffmpeg(args: string[], what: string, partial?: string) {
  const r = run(FFMPEG, ['-nostdin', '-hide_banner', '-y', ...args]);
  if (r.code !== 0) {
    if (partial) { rmSync(partial, { force: true }); OWN.delete(partial); }
    const bad = decodeError(r.err);
    broke(bad ? damaged(what, bad) : `ffmpeg failed ${what} (exit ${r.code}): ${lastLine(r.err)}`);
  }
  return r;
}
/** EVERY FRAME AND SAMPLE DECODED, OR NOTHING WRITTEN: ffmpeg stops on its input's first decoding error (-xerror) in
 *  what cut, burn and audio deliver. Left to go on, the constant rate's fps filter filled a frame that didn't decode
 *  with the one before: a 30-frame picture whose last packet was zeroed came out as 30 frames, its white last frame
 *  black, and passed the count. */
const WHOLE = ['-xerror'];
let FILTERS: string | undefined;
function hasFilter(name: string): boolean {
  FILTERS ??= run(FFMPEG, ['-hide_banner', '-filters']).out;
  return new RegExp(`^\\s*[A-Z.|]+\\s+${name}\\s`, 'm').test(FILTERS);
}
/** A path or a text as an option's value inside an ffmpeg filter graph: escaped once for the option (its quotes and
 *  colons) and again for the graph (its commas, semicolons and brackets), so a drive's colon, a space, a quote or a
 *  bracket in it is read as itself. (Tested with C:/.../we'ird, [dir];x/cap.ass.) */
function filterValue(s: string): string {
  const forOption = s.replace(/[\\':]/g, (c) => '\\' + c);
  return forOption.replace(/[\\'[\],;]/g, (c) => '\\' + c);
}
const filterPath = (p: string) => filterValue(WIN ? path.resolve(p).replace(/\\/g, '/') : path.resolve(p));
/** drawtext's face: by name through fontconfig (Arial on Windows and macOS, the default sans elsewhere). */
const LABEL_FONT = WIN || process.platform === 'darwin' ? 'Arial' : 'Sans';
const label = (text: string, x: number, y: number, size: number, color = 'white') =>
  `drawtext=font=${LABEL_FONT}:expansion=none:text=${filterValue(text)}:x=${Math.round(x)}:y=${Math.round(y)}:fontsize=${size}:fontcolor=${color}`;

/** A file as ffprobe reads it. `rate` is its picture's constant frame rate; a variable one (its frames off every
 *  steady rate's grid, as a phone records) has `vfr` set, and `rate` is then the constant rate a cut of it is made at
 *  (the real one, else the common rate nearest its average). `avgFps` is its frames over its picture's length. `w`
 *  and `h` are its picture as it is shown (upright, in square pixels); `stored` is its frame as stored and `sar` the
 *  shape of its pixels (1: square; 2/3: each a third narrower than tall, as anamorphic footage is), so a 720x480 frame
 *  of 2:3 pixels is shown 480x480. `claims`: the length its stream says, when that is half a frame or more past what
 *  its packets reach (a download cut short: shortBy), else 0. `period` and `phase`: a regular picture's grid (cadence,
 *  phaseOf). */
type Media = { file: string; w: number; h: number; stored: { w: number; h: number }; sar: number; fps: number; avgFps: number; rate: Rate | null; vfr: boolean;
  irregular: string; frames?: Frames; period?: number; phase?: number; ticks?: number; hold: number; duration: number; vdur: number; claims: number; adur: number; measured: boolean; v?: any; a?: any; format: any };
/** A picture's frames as a player shows them, from its packets (no decoding): each packet's time (its pts, else its
 *  dts) in its time base, leaving out the packets ffprobe flags discard (D: what an edit list hides, as the GOP before
 *  a stream-copied cut) and any before the stream's first shown time (its start_time), one frame per distinct time,
 *  in order; the last one's packet duration in it (`last`: 0 when the packet gives none); and `reach`, the latest end
 *  any of those packets gives (its time plus its duration: with B-frames the last in decode order, which can be held,
 *  isn't the last shown). `shown`: the same frames one per time shown, in ticks: one a microsecond or less after the
 *  one before ((p - q) x n x 1000000 <= d on an n/d s clock; floating-point seconds once put a 1 us tick just over a
 *  microsecond, a frame 1,000,000 fps after the one before) is that frame shown twice and left out. Every rate,
 *  cadence, peak, average and length this script reads from frames reads `shown`, as social.ts's check does; `pts`,
 *  the frames encoded, is what the decoding checks count (cut and burn counting what they wrote). `keys`: the times of
 *  its keyframes (packets flagged K), in order, where a decoder can start. A stream with a packet that gives the time
 *  it is decoded but not the time it shows (pts missing, dts there: an AVI with B-frames, or MPEG-PS, whose first
 *  frame, decoded at 0, shows at tick 1) is read from its frames as the decoder gives them instead (decoding it,
 *  slower), the rule social.ts keeps word for word: each at the time ffmpeg's filters see it, its best-effort
 *  timestamp (one missing, as that AVI's last, the frame before's plus its duration, as ffmpeg counts it), with its
 *  own duration, and no keyframe named (a stretch of it is decoded from its start). Read by their dts, every frame of
 *  that AVI was a frame early: cut --from 0.467 opened on frame 13, not 14. */
type Frames = { tb: string; pts: number[]; shown: number[]; last: number; reach: number; keys: number[] };
function packetFrames(file: string, v: any): Frames | undefined {
  const tb = String(v.time_base ?? '1/90000');
  const [n, d] = tb.split('/').map(Number);
  if (!(n > 0 && d > 0)) return undefined;
  const int = (s: unknown) => (/^-?\d+$/.test(String(s ?? '').trim()) ? +String(s).trim() : NaN);
  // (the stream's first shown time, in its ticks)
  const start = Number.isFinite(int(v.start_pts)) ? int(v.start_pts) : Number.isFinite(parseFloat(v.start_time)) ? Math.round(parseFloat(v.start_time) * d / n) : -Infinity;
  const r = run(FFPROBE, ['-v', 'error', '-select_streams', String(v.index), '-show_entries', 'packet=pts,dts,duration,flags', '-of', 'compact=p=0', file]);
  let rows: { t: number; dur: number; key: boolean }[] = [];
  const packets = r.out.split(/\r?\n/).map((line) => {
    const f: Record<string, string> = {};
    for (const kv of line.trim().split('|')) { const i = kv.indexOf('='); if (i > 0) f[kv.slice(0, i)] = kv.slice(i + 1); }
    return f;
  }).filter((f) => !(f.flags ?? '').includes('D'));
  // (a packet not discarded with a dts and no pts, as social.ts asks)
  if (packets.some((f) => !Number.isFinite(int(f.pts)) && Number.isFinite(int(f.dts)))) {
    const fr = run(FFPROBE, ['-v', 'error', '-select_streams', String(v.index), '-show_entries', 'frame=best_effort_timestamp,duration', '-of', 'csv=p=0', file]);
    let prev: number | undefined, prevDur = 0;
    rows = fr.out.split('\n').filter((line) => line.trim()).map((line) => {
      const [b, du] = line.trim().split(','), dur = parseFloat(du) || 0;
      let t = parseFloat(b);
      if (!Number.isFinite(t)) t = prev === undefined ? 0 : prev + prevDur;
      [prev, prevDur] = [t, dur];
      return { t: Math.round(t), dur: dur > 0 ? Math.round(dur) : 0, key: false };
    }).filter((p) => p.t >= start);
  } else for (const f of packets) {
    const t = Number.isFinite(int(f.pts)) ? int(f.pts) : int(f.dts);
    if (!Number.isFinite(t) || t < start) continue;
    rows.push({ t, dur: int(f.duration) > 0 ? int(f.duration) : 0, key: (f.flags ?? '').includes('K') });
  }
  const pts = [...new Set(rows.map((p) => p.t))].sort((x, y) => x - y);
  if (!pts.length) return undefined;
  const shown: number[] = [];
  for (const p of pts) if (!shown.length || (p - shown[shown.length - 1]) * n * 1000000 > d) shown.push(p);
  let last = 0, reach = -Infinity;
  for (const p of rows) {
    if (p.t === pts[pts.length - 1] && p.dur > last) last = p.dur;
    reach = Math.max(reach, p.t + p.dur);
  }
  const keys = [...new Set(rows.filter((p) => p.key).map((p) => p.t))].sort((x, y) => x - y);
  return { tb, pts, shown, last, reach, keys };
}
function readFrames(file: string, v: any): Frames {
  return packetFrames(file, v) ?? fail(`${rel(file)}: ffprobe lists none of its picture's frames`);
}
/** s, the slack a frame's time can carry: half a tick of its own clock and half a millisecond (a millisecond clock's
 *  rounding carried onto a finer clock by a copy, plus this clock's own: a steady 61 fps timed in milliseconds,
 *  copied onto a 1/16384 s clock, steps 262, 278 and 279 ticks). The rule social.ts's check keeps too. */
const slack = (tick: number) => tick / 2 + 0.0005;
/** A picture's shown frames, one per time shown, as seconds after the first, and its clock's tick. */
function timesOf(f: Frames): { t: number[]; tick: number } {
  const [n, d] = f.tb.split('/').map(Number), tick = n / d;
  return { t: f.shown.map((p) => (p - f.shown[0]) * tick), tick };
}
/** REGULAR: a picture's frame period P (seconds) when every shown frame (one per time shown) is within s (slack) of
 *  one grid of consecutive slots, frame k in slot k for k = 0..n, none excepted (a frame missing, early, late or
 *  extra breaks it); the grid is the one that fits them best in the worst case (minimax: the period and phase whose
 *  largest miss is least), not least squares, which missed by 0.004 ms a steady 60.5 fps that fits within 0.475 ms.
 *  Undefined for one that isn't, or that has fewer than two gaps (two frames fit any grid). Where a picture ends reads
 *  it (a short last sample made a whole period), the rate rule (a regular picture has no stray frame to set aside),
 *  and anything else that asks. social.ts keeps the same rule. */
function cadence(f: Frames): number | undefined {
  const { t, tick } = timesOf(f), n = t.length - 1;
  if (n < 2) return undefined;
  // (the band t_k - k x P spans is convex in P and least between the closest and the farthest gap: a golden-section
  // search finds its narrowest, to the double)
  const width = (P: number) => {
    let hi = -Infinity, lo = Infinity;
    for (let k = 0; k <= n; k++) { const r = t[k] - k * P; if (r > hi) hi = r; if (r < lo) lo = r; }
    return hi - lo;
  };
  let a = Infinity, b = 0;
  for (let k = 1; k <= n; k++) { const g = t[k] - t[k - 1]; if (g < a) a = g; if (g > b) b = g; }
  const g = (Math.sqrt(5) - 1) / 2;
  let x1 = b - g * (b - a), x2 = a + g * (b - a), w1 = width(x1), w2 = width(x2);
  for (let i = 0; i < 200 && b - a > 1e-15 * b; i++) {
    if (w1 <= w2) { b = x2; x2 = x1; w2 = w1; x1 = b - g * (b - a); w1 = width(x1); }
    else { a = x1; x1 = x2; w1 = w2; x2 = a + g * (b - a); w2 = width(x2); }
  }
  const P = (a + b) / 2;
  return P > 0 && width(P) / 2 <= slack(tick) + 1e-9 ? P : undefined;
}
/** Where a regular picture's grid lies: the middle of the band its frames' t_k - k x P span (the minimax fit's phase),
 *  seconds after its first frame. Slot k of the grid is at k x P plus this. */
function phaseOf(f: Frames, P: number): number {
  const { t } = timesOf(f);
  let hi = -Infinity, lo = Infinity;
  t.forEach((x, k) => { const r = x - k * P; if (r > hi) hi = r; if (r < lo) lo = r; });
  return (hi + lo) / 2;
}
/** WHERE A PICTURE ENDS, in ticks of its own clock after its first shown frame. One rule, which shorts.ts and social.ts
 *  keep word for word. `shown`: its frames, one per time shown, in ticks after the first; `at`: its last frame's time;
 *  `last`: that frame's packet duration (0: none given); `ends`: the furthest end its packets give (a packet's time
 *  plus its duration); `frame`: the stream's frame period, for a last frame whose packet gives none; `P`: a regular
 *  picture's period (the minimax grid both scripts read), undefined for any other; `says`: the length the stream states
 *  (0: none); `tick`: the clock's step in seconds; all but `tick` in ticks. Its packets end it where a decoder ends its
 *  last frame (`at` plus its duration, else `frame`), or past that as far as both the stream says and a packet reaches
 *  (with B-frames the sample held longest in decode order needn't be the last shown: a stream that lasts 2.967 s, its
 *  last frame's own packet ending at 2 s). A regular picture ends N periods (N its frames) after its first frame's
 *  slot, as exact as its period, never rounded to its clock first nor moved by its grid's phase (36 frames of 60.5 fps
 *  on a millisecond clock, 0.595 s, once read 0.596 with the phase added), unless its packets show a hold: they end it
 *  past its grid's end (the grid's phase, the middle of the band its frames' t_k - k x P span, plus N periods) by more
 *  than its clock's rounding (half a tick and half a millisecond), and its last frame lasts longer than the longest
 *  step between its frames (a step its clock rounded is no hold: 26 frames at 24 fps on a 1/40 s clock, each time
 *  rounded to the nearest, the last at tick 42 for 2 ticks, as long as the step before it, were read as held to 44
 *  ticks, 1.100 s, past the grid's end at 43.33, and burn --fps 15 made 17 frames, not 16); a hold ends it there, on
 *  its grid. So a short last sample is a whole frame (a stream copy's 60 frames on a 30 fps grid, the last lasting
 *  1/120 s, end at 2 s); so is a last frame a tick short of its slot (30 fps on a 1/40 s clock, the last at tick 38 for
 *  one tick, ended at 39 ticks, 29.25 frames, and lost that frame); 26 frames at 50 fps on a 1/60 s clock, each time
 *  rounded up, end at 31.2 ticks, where their grid's end rounded to a whole tick first, 32, made 27 frames, the last
 *  held; and the same picture's times rounded up, down or to the nearest end alike. `end`: that, a whole number of
 *  ticks where it is within a millionth of one; `hold`: how far its packets carry it past where a decoder ends its last
 *  frame (0 where its grid ends it), which a constant copy repeats it through. */
function pictureEnd(shown: number[], at: number, last: number, ends: number, frame: number, P: number | undefined, says: number, tick: number): { end: number; hold: number } {
  const own = at + (last > 0 ? last : frame), packets = Math.max(own, Math.min(says, ends));
  const whole = (x: number) => (Math.abs(x - Math.round(x)) <= 1e-6 ? Math.round(x) : x);
  if (P === undefined) return { end: packets, hold: packets - own };
  let hi = -Infinity, lo = Infinity, step = 0;
  shown.forEach((t, k) => { const r = t - k * P; if (r > hi) hi = r; if (r < lo) lo = r; if (k) step = Math.max(step, t - shown[k - 1]); });
  const phase = (hi + lo) / 2, N = shown.length;
  if (packets - at > step && packets > phase + N * P + 0.5 + 0.0005 / tick + 1e-9) return { end: whole(packets - phase), hold: packets - own };
  return { end: whole(N * P), hold: 0 };
}
/** How long a picture's last frame shows, to the picture's end (seconds). */
function lastShows(m: Media): number {
  const f = m.frames;
  if (!f) return m.fps > 0 ? 1 / m.fps : 0;
  const [n, d] = f.tb.split('/').map(Number);
  return m.vdur - (f.pts[f.pts.length - 1] - f.pts[0]) * n / d;
}
/** The frames a picture's length (its span, m.ticks) makes at a constant rate R: rounded half up, in whole numbers on
 *  its clock (59 frames at 60 fps, 0.983 s, are 29.5 at 30: 30), never from a figure rounded first. Without its frames
 *  read, its length in seconds likewise. */
function framesAt(m: Media, R: Rate): number {
  if (m.frames && m.ticks !== undefined) return framesIn(m.ticks, m.frames.tb, R);
  return Math.floor(m.vdur * R.num / R.den + 0.5 + 1e-9);
}
/** THE FRAMES A SPAN MAKES at a constant rate R: `ticks` of a clock of time base `tb` times R, rounded half up, in
 *  whole numbers; the one count of a stretch's frames (framesAt, framesOf, snap). Seconds subtracted and then
 *  multiplied counted 6 ticks of 1/40 s, 4.5 frames at 30 fps, as 5 from 0.10 s and as 4 (4.499999999999999) from
 *  0.20 s. A span that isn't a whole number of ticks (a regular picture's, by its grid: ticksBetween) is counted as
 *  it is, a half up within a billionth. */
function framesIn(ticks: number, tb: string, R: Rate): number {
  if (!Number.isInteger(ticks)) {
    const [n, d] = tb.split('/').map(Number);
    return ticks > 0 ? Math.floor(ticks * n * R.num / (d * R.den) + 0.5 + 1e-9) : 0;
  }
  const [n, d] = tb.split('/').map((x) => BigInt(x));
  const t = BigInt(ticks);
  if (t <= 0n) return 0;
  const num = t * n * BigInt(R.num), den = d * BigInt(R.den);
  return Number((2n * num + den) / (2n * den));
}
/** The ticks of a picture's clock from its frame `a` to its frame `b` (shown frames, counted from 0; b its frame count:
 *  its end, m.ticks), as its frames are counted (framesIn): a regular picture's by its grid, b - a periods, its end N
 *  periods from its first frame's slot (pictureEnd), so a count doesn't hang on the way its clock rounded each
 *  frame's time (26 frames at 50 fps on a 1/60 s clock, each rounded up, are 25 from frame 1, its time 0.8 tick late,
 *  to the end, where their timestamps say 24.33); any other's by their timestamps, its end where its packets end it. */
function ticksBetween(m: Media, a: number, b: number): number {
  const f = m.frames!, [n, d] = f.tb.split('/').map(Number), N = f.shown.length;
  const P = m.period !== undefined ? m.period * d / n : undefined;
  const at = (k: number) => (k >= N ? m.ticks! : P !== undefined ? k * P : f.shown[k] - f.shown[0]);
  const t = at(b) - at(a);
  return Math.abs(t - Math.round(t)) <= 1e-6 ? Math.round(t) : t;
}
/** A steady picture's frames at its rate, made constant: its last one held to the picture's end counted as the frames
 *  it shows for (a constant copy repeats it: 60 frames at 30 fps, the last shown from 1.967 to 3 s, are 90), never
 *  fewer than it shows (one per time shown), nor more than its packets hold (m.ticks reaches no further). The one
 *  count snap, cut and a burn at its own rate (uncapped, or capped at that rate) give it. */
const steadyFrames = (m: Media) => Math.max(m.frames?.shown.length ?? 0, m.rate ? framesAt(m, m.rate) : Math.round(m.vdur * m.fps));
/** Two rates the same, as fractions. */
const sameRate = (x: Rate | null | undefined, y: Rate | null | undefined) => !!x && !!y && x.num * y.den === y.num * x.den;
/** A DOWNLOAD CUT SHORT: a stream that says it lasts half a frame or more past what its packets hold. One rule, which
 *  shorts.ts and social.ts keep word for word, in whole ticks of the stream's own clock from its first shown frame.
 *  `shown`: its frames, one per time shown, in ticks after the first; `ends`: the furthest end its packets give (a
 *  packet's time plus its duration); `last`: its last frame's packet duration (0: none given, and that frame lasts a
 *  gap); `P`: a regular picture's period in ticks (the minimax grid both scripts read), undefined for any other;
 *  `says`: the length the stream states (its duration), in ticks; `declared`: the frames its container states (the
 *  stream's nb_frames), 0 when it states none. reach = `ends`, and in a regular picture at least the last frame's
 *  time plus P rounded half up to whole ticks (a short last sample made whole; P read to a millionth of a tick, so an
 *  exact half, 1.5 ticks for 50 fps on a 1/75 s clock, rounds up wherever the search for P lands); gap = the median
 *  of the gaps between shown frames (an even count's lower middle, so a whole number of ticks); short when
 *  2 x (says - reach) >= gap. Null when not short; else `reach`, `gap`, `held` (the frames shown) and `missing`: what
 *  the stream says past reach at the picture's own pace (its frames over the time from its first to its last),
 *  rounded half up, one at least. One frame is short only when `declared` is over 1 and its packet gives a duration:
 *  gap = `last`, reach = `ends`, the same test, and `missing` the frames declared less the one held (a download cut
 *  to its first packet: its index says 600 frames and 20 s, and one 33 ms packet is left; counted by that packet's
 *  pace, rounded to the millisecond, it read 606); a genuine one-frame video, its container stating one frame or
 *  none, never is; nor is a stream of no frame. It replaced two readings that counted slots at different rates (a
 *  steady or cut rate, 60 at most for a variable picture; a regular grid's period, else the stream's nominal rate
 *  up to 240) and disagreed on 59 of 24,963 synthetic downloads cut short: a 120 fps picture jittered by up to 4 ms,
 *  its last frame missing, was short to one; a steady 40 fps on a 1/75 s clock, its last frame missing, to the
 *  other. */
function shortOfStream(shown: number[], ends: number, last: number, P: number | undefined, says: number, declared: number): { reach: number; gap: number; held: number; missing: number } | null {
  const N = shown.length;
  if (N === 1) {
    if (!(declared > 1 && last > 0)) return null;
    const gap = last, reach = ends;
    if (2 * (says - reach) < gap) return null;
    return { reach, gap, held: 1, missing: declared - 1 };
  }
  if (N < 2) return null;
  const gaps = shown.slice(1).map((p, k) => p - shown[k]).sort((a, b) => a - b), gap = gaps[(gaps.length - 1) >> 1], at = shown[N - 1];
  const reach = Math.max(ends, P !== undefined ? at + Math.floor(P + 0.5 + 1e-6) : ends, last > 0 ? ends : at + gap);
  if (2 * (says - reach) < gap) return null;
  return { reach, gap, held: N, missing: Math.max(1, Math.floor((says - reach) * (N - 1) / at + 0.5)) };
}
/** A picture whose stream says it lasts longer than its packets hold (a download cut short: its last frames missing),
 *  by that rule (shortOfStream) on its own clock, before any conversion, never at another rate: at a cap of 30, 48 of
 *  60 frames at 60 fps held looked like the 30 the stream asks for, and burn --fps 30 wrote 0.8 s of a 1 s file. Its
 *  claim: its stream's duration as ffprobe gives it (a file that records none claims nothing), up to `to` s after its
 *  first frame where a stretch ends there, and the frames it states (nb_frames: a file down to one packet is short
 *  only by them). `says` and `reach` in seconds; `all` the frames the whole stream says, `holds` those its packets
 *  hold. Null for any other picture. */
function shortBy(m: Media, to = Infinity): { says: number; reach: number; holds: number; all: number } | null {
  const f = m.frames, stated = +m.v?.duration || 0;
  if (!f || !(stated > 0)) return null;
  const [n, d] = f.tb.split('/').map(Number), tick = n / d;
  const shown = f.shown.map((p) => p - f.shown[0]), P = m.period !== undefined ? m.period / tick : undefined, says = Math.round(stated / tick);
  const declared = /^\d+$/.test(String(m.v?.nb_frames ?? '').trim()) ? +m.v.nb_frames : 0;
  const at = (s: number) => shortOfStream(shown, f.reach - f.pts[0], f.last, P, s, declared);
  if (!at(Math.min(says, Math.round(to / tick)))) return null;
  const s = at(says)!;
  return { says: says * tick, reach: s.reach * tick, holds: s.held, all: s.held + s.missing };
}
/** That, said ('' for a picture whose packets hold what is asked). */
function shortOf(m: Media, to = Infinity): string {
  const s = shortBy(m, to);
  return s ? `its stream says ${fix(s.says)} s (${s.all} frames at ${m.rate!.text} fps) and its packets hold ${fix(s.reach)} s (${s.holds} frame${s.holds === 1 ? '' : 's'}): the file is short of what it says, its last frame${s.all - s.holds === 1 ? '' : 's'} missing (a download cut short?)` : '';
}
/** The seconds between a picture's frames as shown (one per time shown), and its clock's tick (its time base): a
 *  timestamp is rounded to that clock, so a gap can read short by up to half a tick. */
function frameGaps(f: Frames): { gaps: number[]; tick: number } {
  const [n, d] = f.tb.split('/').map(Number);
  const gaps: number[] = [];
  for (let i = 1; i < f.shown.length; i++) gaps.push((f.shown[i] - f.shown[i - 1]) * n / d);
  return { gaps, tick: n / d };
}
/** A verdict of the rate rule: `over`, and the stretch that decides it, its frames `first` to `last` (shown frames,
 *  counted from 0), from `from` to `to` s after the first, and their rate, `fps`, (last - first) / (to - from). */
type Over = { over: boolean; fps: number; first: number; last: number; from: number; to: number };
/** A rate as a fraction a/b of whole numbers, frames a second: a limit 60 is 60/1, a cap its Rate's num/den, a file's
 *  own average its frames (one per time shown) over its span in ticks of its n/d s clock, frames x d / (span x n). */
type Frac = { a: bigint; b: bigint };
const frac = (num: number, den = 1): Frac => ({ a: BigInt(num), b: BigInt(den) });
/** A picture's span in whole ticks of its clock, for the rate rules' sums in whole numbers: its end (pictureEnd) where
 *  that is a whole number of ticks, else the next one, as social.ts's clock reads it, so both scripts rule alike. */
const wholeTicks = (m: Media) => BigInt(Math.ceil(m.ticks!));
/** A picture's own average as a fraction (avgFps), null without its frames and span. */
function averageOf(m: Media): Frac | null {
  if (!m.frames || !(m.ticks! > 0)) return null;
  const [n, d] = m.frames.tb.split('/').map((x) => BigInt(x));
  return { a: BigInt(m.frames.shown.length) * d, b: wholeTicks(m) * n };
}
const REGULAR = new WeakMap<Frames, boolean>();
const regular = (f: Frames) => { if (!REGULAR.has(f)) REGULAR.set(f, cadence(f) !== undefined); return REGULAR.get(f)!; };
/** THE RATE RULE (social.ts's check keeps a copy of exactly this), in whole numbers on the picture's clock, so
 *  equality is within in both scripts. The frames are one per time shown (Frames' `shown`: one a microsecond or less
 *  after the one before is that frame shown twice), kept in their stream's ticks p_k, n/d s a tick; L a fraction a/b.
 *  Over L, the frames run ahead of a clock ticking at L: U_k = p_k x n x a - k x b x d (u_k = t_k - k/L, scaled by
 *  d x a: whole numbers, BigInt past 2^53); D = the largest U_i - U_j over i < j, how far frames i..j got ahead (more
 *  frames in less time than L allows). D1 = the least D with any one frame set aside (the later frames' k each one
 *  less: U_k + b x d), found in one pass from prefix maxima and drawdowns and suffix minima and drawdowns. The lead is
 *  D for a REGULAR picture (cadence: every frame on one grid within s, so no stray frame to set aside: a steady 60.3,
 *  45 frames, passed 60 on a 1/1000 s clock and failed copied to 1/90000 s when setting a middle frame aside halved
 *  its drift), D1 for any other of five frames or more (four left: a cadence to stray from), D for fewer. s, the
 *  timestamp slack: half a tick plus half a millisecond (slack), so 2s + 1e-6 s = n/d + 1001/1000000 s: over L when
 *  lead x 1000000 > (n x 1000000 + 1001 x d) x a (both ends of a stretch may be off by s). The stretch that decides it
 *  is named: its frames and their rate. One rule, where a burst, a two-second run, the whole file, a regular file and
 *  a few-gaps fallback each had an allowance and they disagreed at their edges. It holds the decisions made before
 *  it: a 120 fps burst in 12 fps footage fails 40; 61 fps held for two seconds fails 60; a steady 61 or 60.5 fails 60
 *  on a millisecond clock and after a time-base change, a steady 61 for one second too, and a steady 60.3; a steady 60
 *  passes on a millisecond clock and copied onto 1/16384 and 1/90000 s; a steady 30 with one stray frame passes 40;
 *  120 fps's even frames and frame 5 pass 60; frames two 1/90 s ticks apart fail 30; three frames 10 ms apart fail
 *  60; three frames 17 ticks of 1/1024 s apart pass 60; a lead of exactly 1,002 us on a 1/1000000 s clock passes 60;
 *  a steady 30 or 40 on a 1/1000000 s clock with two frames repeated a tick later isn't over 60. A verdict never comes
 *  from a rounded or snapped figure, nor from seconds in floating point. */
function rateOver(f: Frames, L: Frac): Over {
  const [n, d] = f.tb.split('/').map((x) => BigInt(x));
  const p = f.shown, N = p.length, tick = Number(n) / Number(d);
  // (at: each shown frame's index among the picture's frames, for the stretch named)
  const at: number[] = [];
  for (let k = 0, e = 0; k < N; k++) { while (f.pts[e] !== p[k]) e++; at.push(e); }
  const said = (over: boolean, i: number, j: number): Over => {
    const ti = (p[i] - p[0]) * tick, tj = (p[j] - p[0]) * tick;
    return { over, fps: j > i && tj > ti ? (j - i) / (tj - ti) : 0, first: at[i], last: at[j], from: ti, to: tj };
  };
  if (N < 2) return said(false, 0, 0);
  const P = L.b * d, U = p.map((x, k) => BigInt(x - p[0]) * n * L.a - BigInt(k) * P);
  // (prefix: the largest U up to k and where, and the largest drawdown up to k and its pair; null: none yet)
  const pmax: bigint[] = [U[0]], pAt = [0], pdd: (bigint | null)[] = [null], pi = [0], pj = [0];
  for (let k = 1; k < N; k++) {
    const dd = pmax[k - 1] - U[k], was = pdd[k - 1];
    if (was === null || dd > was) { pdd[k] = dd; pi[k] = pAt[k - 1]; pj[k] = k; } else { pdd[k] = was; pi[k] = pi[k - 1]; pj[k] = pj[k - 1]; }
    if (U[k] > pmax[k - 1]) { pmax[k] = U[k]; pAt[k] = k; } else { pmax[k] = pmax[k - 1]; pAt[k] = pAt[k - 1]; }
  }
  // (suffix: the least U from k on and where, and the largest drawdown from k on and its pair)
  const smin: bigint[] = [], sAt: number[] = [], sdd: (bigint | null)[] = [], si: number[] = [], sj: number[] = [];
  smin[N - 1] = U[N - 1]; sAt[N - 1] = N - 1; sdd[N - 1] = null; si[N - 1] = sj[N - 1] = N - 1;
  for (let k = N - 2; k >= 0; k--) {
    const dd = U[k] - smin[k + 1], was = sdd[k + 1];
    if (was === null || dd > was) { sdd[k] = dd; si[k] = k; sj[k] = sAt[k + 1]; } else { sdd[k] = was; si[k] = si[k + 1]; sj[k] = sj[k + 1]; }
    if (U[k] < smin[k + 1]) { smin[k] = U[k]; sAt[k] = k; } else { smin[k] = smin[k + 1]; sAt[k] = sAt[k + 1]; }
  }
  let lead = pdd[N - 1]!, i = pi[N - 1], j = pj[N - 1];
  if (N >= 5 && !regular(f)) {
    // (frame m set aside: the stretches before it, after it, and across it, whose later end is a frame earlier at L;
    // on a tie the one across it is named, the widest: ten frames two ticks apart on 1/90 s are frames 0 to 10)
    let best: bigint | null = null;
    for (let m = 0; m < N; m++) {
      let dd: bigint | null = null, a = 0, b = 0;
      const before = m >= 1 ? pdd[m - 1] : null, after = m + 1 < N ? sdd[m + 1] : null;
      if (before !== null) { dd = before; a = pi[m - 1]; b = pj[m - 1]; }
      if (after !== null && (dd === null || after > dd)) { dd = after; a = si[m + 1]; b = sj[m + 1]; }
      if (m >= 1 && m + 1 < N) { const x = pmax[m - 1] - smin[m + 1] - P; if (dd === null || x >= dd) { dd = x; a = pAt[m - 1]; b = sAt[m + 1]; } }
      if (dd !== null && (best === null || dd < best)) { best = dd; i = a; j = b; }
    }
    lead = best!;
  }
  return said(lead * 1000000n > (n * 1000000n + 1001n * d) * L.a, i, j);
}
/** The stretch a verdict names: its frames and their times. */
const stretchOf = (o: Over, whose = 'its') => `${whose} frames ${o.first} to ${o.last} (${fix(o.from)}-${fix(o.to)} s)`;
/** k frames over `span` seconds as a line says the rate: the whole rate, or a television one (23.976, 29.97,
 *  59.94...), that the clocks can't tell from it (k at that rate within its two ends' slack, 2s), the nearer of them;
 *  else k / span. Only what is printed, never a verdict (social.ts's check says it so too): three frames 17 ticks of
 *  1/1024 s apart, 0.0498 s, are 60 fps, not 60.235. */
function snapRate(k: number, span: number, tick: number): number {
  const fps = k / span, n = Math.round(fps), tv = Math.round(fps * 1.001);
  let best = fps, miss = 2 * slack(tick) + 1e-6;
  for (const c of [n, [24, 30, 48, 60, 120].includes(tv) ? tv * 1000 / 1001 : 0]) if (c > 0 && Math.abs(span - k / c) <= miss) { best = c; miss = Math.abs(span - k / c); }
  return best;
}
/** The fastest a picture's frames come, by that rule held to its own average: the rate of the stretch that decides it,
 *  else the average. */
function fastestOf(m: Media): number {
  const avg = averageOf(m);
  if (!m.frames || !avg || !(m.avgFps > 0)) return m.fps;
  const o = rateOver(m.frames, avg);
  return o.over ? o.fps : m.avgFps;
}
/** A lowest rate L (whole frames a second) against a picture's frames (one per time shown) over its span, in whole
 *  numbers on its clock: met when frames / (span - 2s - 1e-6) >= L, the clocks' rounding allowed and nothing else
 *  (23 has no NTSC version: 22.98 fps is under it). One case is named, not passed: 'ntsc', a REGULAR picture on the
 *  grid of L x 1000/1001 for L of 24, 30 or 60 (23.976, 29.97, 59.94: NTSC's version of L): every frame within s of
 *  one grid of 1001/(1000 L) s steps, in whole numbers on its clock, how long its last frame lasts aside (read from
 *  its span instead, a 29.97 whose last sample was 34 ms was under and a true 24 whose last lasted 3 ms more was
 *  named 23.976); L by name, which a place that documents L may or may not take; else 'under'. social.ts's check
 *  keeps the same rule (ntscOf). */
function lowest(m: Media, L: number): 'met' | 'ntsc' | 'under' {
  const f = m.frames;
  if (!f || !(m.ticks! > 0)) return m.avgFps >= L ? 'met' : 'under';
  const [n, d] = f.tb.split('/').map((x) => BigInt(x));
  const k = BigInt(f.shown.length), T = wholeTicks(m), l = BigInt(L);
  // (span - 2s - 1e-6 = ((T - 1) x n x 1000000 - 1001 x d) / (d x 1000000) s)
  const room = (T - 1n) * n * 1000000n - 1001n * d;
  if (room <= 0n || k * d * 1000000n >= l * room) return 'met';
  if ([24, 30, 60].includes(L) && m.period !== undefined) {
    // (the band u_i = p_i x n x 1000L - i x 1001 x d spans, t_i - i x 1001/(1000 L) scaled by d x 1000L, at most 2s:
    // (hi - lo) x 1000 <= (1000n + d) x 1000L)
    const a = l * 1000n;
    let hi = 0n, lo = 0n;
    f.shown.forEach((p, i) => { const u = BigInt(p - f.shown[0]) * n * a - BigInt(i) * 1001n * d; if (u > hi) hi = u; if (u < lo) lo = u; });
    if ((hi - lo) * 1000n <= (1000n * n + d) * a) return 'ntsc';
  }
  return 'under';
}
/** The first frame (one per time shown) that leaves a steady rate's grid (frame k at k / rate after the first, within
 *  a quarter frame: a frame missing, held or drifting off), or -1 when none does. */
function offGrid(f: Frames, c: Rate): number {
  const [n, d] = f.tb.split('/').map(Number);
  const s = n * c.num / (d * c.den);
  for (let k = 0; k < f.shown.length; k++) if (Math.abs((f.shown[k] - f.shown[0]) * s - k) >= 0.25) return k;
  return -1;
}
/** Where a picture's frames (one per time shown) leave a steady rate, said. */
function irregularity(f: Frames, c: Rate, k: number): string {
  const [n, d] = f.tb.split('/').map(Number);
  const t = (i: number) => (f.shown[i] - f.shown[0]) * n / d;
  const step = (i: number) => (t(i) - t(i - 1)) * c.fps;
  let uneven = 0;
  for (let i = 1; i < f.shown.length; i++) if (Math.abs(step(i) - 1) > 0.25) uneven++;
  const all = uneven > 1 ? `; ${uneven} uneven steps in all` : '';
  return Math.abs(step(k) - 1) > 0.25
    ? `after its frame at ${t(k - 1).toFixed(4)} s the next comes ${(t(k) - t(k - 1)).toFixed(4)} s later, ${step(k).toFixed(2)} frames at ${c.text}${step(k) > 1 ? ': a frame dropped there, or a pause' : ''}${all}`
    : `its frames drift off a steady ${c.text}: the one at ${t(k).toFixed(4)} s is a quarter frame or more off it${all}`;
}
/** Where each of a file's streams starts and ends by its packets' times (no decoding), by stream index: the length
 *  of a file that records none (a WebM streamed as it was recorded: a browser's MediaRecorder, ffmpeg writing to a
 *  pipe). A packet with no duration ends where it starts, plus `frame(index)`. */
function packetSpans(file: string, frame: (index: number) => number): Map<number, { start: number; end: number }> {
  const r = run(FFPROBE, ['-v', 'error', '-show_entries', 'packet=stream_index,pts_time,duration_time', '-of', 'csv=p=0', file]);
  const spans = new Map<number, { start: number; end: number }>();
  for (const line of r.out.split(/\r?\n/)) {
    const [i, t, d] = line.split(',').map((x) => parseFloat(x));
    if (!Number.isFinite(i) || !Number.isFinite(t)) continue;
    const s = spans.get(i) ?? { start: Infinity, end: -Infinity };
    s.start = Math.min(s.start, t);
    s.end = Math.max(s.end, t + (Number.isFinite(d) && d > 0 ? d : frame(i)));
    spans.set(i, s);
  }
  return spans;
}
/** A file as ffprobe reads it. `rate` is its picture's frame rate. Every frame's timestamp is read (its packets, no
 *  decoding: a fraction of a second for ten minutes), the frames a player shows (packetFrames). The picture is
 *  constant only when each sits on a steady rate's grid, frame k at k / rate after the first within a quarter frame,
 *  none missing; else `vfr` is set (a phone's varying rate, frames dropped), `irregular` says where, and `rate` is the
 *  constant rate a cut of it is made at (the real one, else the common rate nearest its average). With `frames`
 *  (snap, shots, cut, burn and check, which read them), a picture none of whose frames ffprobe lists is refused. The
 *  picture's length, `vdur`, is the longer of its stream's and its frames' (from the first shown to the end of the
 *  last: its timestamp plus its packet's duration, else the stream's frame period, and in a regular picture, `period`
 *  set, at least that period), never the file's, which its sound can make longer (`ticks`: the same on its clock);
 *  its average rate, `avgFps`, its frames over that length. A file that records no length (a streamed WebM: ffprobe
 *  says N/A) is as long as its packets' times say (`measured`). `v` and `a`: the picture and the sound it reads, its
 *  first video stream that isn't a cover picture and its first audio stream, which every ffmpeg read of the file names
 *  by index (-map 0:<index>, [0:<index>]): left to ffmpeg, a second, larger picture was read for the shots, the
 *  sheet and check's frames while cut took the first. */
function media(file: string, needPicture = true, frames = false): Media {
  const r = run(FFPROBE, ['-v', 'error', '-show_format', '-show_streams', '-of', 'json', file]);
  if (r.code !== 0) fail(`${rel(file)}: ffprobe can't read it (${lastLine(r.err)})`);
  const j = JSON.parse(r.out || '{}');
  const streams: any[] = j.streams ?? [];
  const v = streams.find((s) => s.codec_type === 'video' && !s.disposition?.attached_pic);
  const a = streams.find((s) => s.codec_type === 'audio');
  if (needPicture && !v) fail(`${rel(file)} has no picture`);
  let w = +v?.width || 0, h = +v?.height || 0;
  const stored = { w, h };
  // (a phone's footage stored on its side: ffmpeg turns it upright, so its size is the turned one)
  const rot = +(v?.side_data_list?.find((d: any) => d.rotation !== undefined)?.rotation ?? v?.tags?.rotate ?? 0);
  const turned = Math.abs(rot) % 180 === 90;
  if (turned) [w, h] = [h, w];
  // (pixels that aren't square, as anamorphic footage stores them: the picture as shown is its width times their
  // shape, so every window and frame is placed on that, and what is written has square pixels; turned upright, a
  // pixel's shape turns with it)
  const sm = /^(\d+):(\d+)$/.exec(String(v?.sample_aspect_ratio ?? ''));
  let sar = sm && +sm[1] > 0 && +sm[2] > 0 ? +sm[1] / +sm[2] : 1;
  if (turned) sar = 1 / sar;
  if (Math.abs(sar - 1) < 1e-3) sar = 1;
  if (sar !== 1 && w) w = even(w * sar);
  const real = rational(v?.r_frame_rate), avg = rational(v?.avg_frame_rate);
  let R = real && real.fps <= 240 ? real : avg;
  // (every frame's timestamp, read from its packets: the picture's length, its average, and a steady rate's grid)
  const ft = v ? (frames ? readFrames(file, v) : packetFrames(file, v)) : undefined;
  // its length: the file's, else (a streamed WebM records none, and ffmpeg would be told -t 0) its packets': each
  // stream from its start to its last packet's end, the file from its start to the last end of all
  let duration = +j.format?.duration || 0, vdur = +v?.duration || 0, adur = +a?.duration || 0;
  const measured = !duration && !vdur && !adur && streams.length > 0;
  if (measured) {
    const spans = packetSpans(file, (i) => (v && i === v.index && R ? 1 / R.fps : 0));
    const from = (s: any, span?: { start: number }) => (Number.isFinite(parseFloat(s?.start_time)) ? parseFloat(s.start_time) : span?.start ?? 0);
    const vs = v ? spans.get(v.index) : undefined, as = a ? spans.get(a.index) : undefined;
    if (vs && vs.end > from(v, vs)) vdur = vs.end - from(v, vs);
    if (as && as.end > from(a, as)) adur = as.end - from(a, as);
    const ends = [...spans.values()].filter((s) => Number.isFinite(s.end));
    const t0 = from(j.format, { start: Math.min(...ends.map((s) => s.start)) });
    if (ends.length) duration = Math.max(0, Math.max(...ends.map((s) => s.end)) - t0);
  }
  // (the picture's length reconciled with its frames, from its first frame shown to the end of its last (pictureEnd:
  // its time plus its packet's duration, or the stream's length as far as its packets reach; a regular picture's N
  // periods, but where its packets hold it past them). A variable rate's last frame can come long after: frames to
  // 2.400 s, then one at 3.983 s, and ffprobe gave the stream 2.417 s, so burn cut the frame and the sound under it; a
  // steady one's last frame can be held: 60
  // frames at 30 fps, the last shown from 1.967 to 3 s; with B-frames the sample held can be the last decoded, not
  // the last shown: the stream lasts 2.967 s, its last frame's own packet ends at 2.000. Not the file's length: its
  // sound can run longer. Its average rate is its frames (one per time shown: a frame repeated a tick later, 1 us,
  // raised 91 frames in 4 s to 92) over that length, never ffprobe's when the frames say
  // otherwise: 36.25 fps there, not the 60 ffprobe counts over the stream's 2.417 s; 30 for the 60 frames a
  // stream-copied cut shows, not the 60.5 ffprobe counts with the 120 its edit list hides. Never past what its packets
  // hold, as far as any reaches, its last frame its own slot at least: a download cut short before its last packet
  // says 1 s in its index and holds frames to 0.983 s, its last frame missing (`claims`, below: the length it says,
  // which cut and burn refuse; a rounded-up last sample once filled that frame's slot with the one before). `hold`: how
  // long the picture lasts past where a decoder ends its last frame (its own packet's end), which a constant copy
  // repeats it through)
  let avgFps = avg?.fps || real?.fps || 0;
  let period: number | undefined, phase: number | undefined, ticks: number | undefined, hold = 0;
  if (ft) {
    const [n, d] = ft.tb.split('/').map(Number), tick = n / d;
    period = cadence(ft);
    if (period !== undefined) phase = phaseOf(ft, period);
    const e = pictureEnd(ft.shown.map((p) => p - ft.shown[0]), ft.pts[ft.pts.length - 1] - ft.pts[0], ft.last, ft.reach - ft.pts[0],
      Math.round((R ? 1 / R.fps : 0) / tick), period !== undefined ? period / tick : undefined, Math.round(vdur / tick), tick);
    ticks = e.end;
    vdur = ticks * tick;
    if (vdur > 0) avgFps = ft.shown.length / vdur;
    hold = e.hold * tick;
  }
  // (steady: on the grid of the rate ffprobe gives, its average's, the common rate nearest the frames' average, or
  // that average whole or as it is; one a steady picture's frames all sit on, as a steady 66 fps on a millisecond
  // clock does, which ffprobe calls 132)
  let vfr = false, irregular = '';
  if (ft && R) {
    const steady = [R, avg, standardRate(avgFps), rational(Math.round(avgFps)), rational(+avgFps.toFixed(3))].find((c) => c && offGrid(ft!, c) < 0);
    vfr = !steady;
    if (steady) R = steady;
  }
  if (vfr) {
    // (a regular picture at its own period's rate, the common one where that is within a thousandth of it: 30 fps on
    // a 1/40 s clock was once made 40, the clock's rate ffprobe gives, every third frame repeated)
    const own = period ? 1 / period : 0, near = own ? standardRate(own) : undefined;
    R = near ? (Math.abs(near.fps - own) <= own / 1000 ? near : rational(+own.toFixed(3))!)
      : real && real.fps <= 60 ? real : standardRate(avgFps || (avg ?? real)!.fps);
    const k = ft ? offGrid(ft, R) : -1;
    if (k > 0) irregular = irregularity(ft!, R, k);
  }
  if (needPicture && !R) fail(`${rel(file)}: ffprobe gives no frame rate for its picture`);
  const m: Media = { file, w, h, stored, sar, fps: R?.fps ?? 0, avgFps, rate: R, vfr, irregular, frames: ft, period, phase, ticks, hold, duration, vdur: vdur || duration,
    claims: 0, adur: adur || (a ? duration : 0), measured, v, a, format: j.format ?? {} };
  m.claims = shortBy(m)?.says ?? 0;
  return m;
}
/** The filter that makes a picture's pixels square, at the size it is shown (m.w x m.h): first in every graph that
 *  places a window or a mark on it. Nothing for square pixels. */
const squarePixels = (m: Media): string[] => (m.sar !== 1 ? [`scale=${m.w}:${m.h}:flags=lanczos`, 'setsar=1'] : []);
/** What ffmpeg's autorotate does to a picture its display matrix turns or flips (a phone's footage stored on its
 *  side), as filters, read from the matrix as ffmpeg reads it (a right-angle turn, then a flip), and the filters that
 *  undo it: none for a picture shown as stored, null for a turn by another angle. */
function turnOf(m: Media): { redo: string[]; undo: string[] } | null {
  const sd = (m.v?.side_data_list ?? []).find((d: any) => d.rotation !== undefined || d.displaymatrix !== undefined);
  const mx = String(sd?.displaymatrix ?? '').split(/\r?\n/).map((l) => l.replace(/^\s*[0-9a-f]+:/i, '').trim()).filter(Boolean).join(' ').split(/\s+/).map(Number);
  // (the angle ffmpeg turns it by, clockwise, 0 to 360: ffprobe's rotation is counterclockwise; an older ffprobe's
  // rotate tag, clockwise)
  let theta = sd?.rotation !== undefined ? -Math.round(+sd.rotation) : Math.round(+(m.v?.tags?.rotate ?? 0));
  if (!Number.isFinite(theta)) return null;
  theta -= 360 * Math.floor(theta / 360 + 0.9 / 360);
  const full = mx.length === 9 && mx.every(Number.isFinite);
  const m0 = full ? mx[0] : -1, m3 = full ? mx[3] : Math.abs(theta - 90) < 1 ? -1 : 1, m4 = full ? mx[4] : Math.abs(theta) < 1 ? 1 : -1;
  const self = (f: string[]) => ({ redo: f, undo: [...f].reverse() });
  if (Math.abs(theta - 90) < 1) return m3 > 0 ? self(['transpose=cclock_flip']) : { redo: ['transpose=clock'], undo: ['transpose=cclock'] };
  if (Math.abs(theta - 180) < 1) return self([...(m0 < 0 ? ['hflip'] : []), ...(m4 < 0 ? ['vflip'] : [])]);
  if (Math.abs(theta - 270) < 1) return m3 < 0 ? self(['transpose=clock_flip']) : { redo: ['transpose=cclock'], undo: ['transpose=clock'] };
  if (Math.abs(theta) < 1) return self(m4 < 0 ? ['vflip'] : []);
  return null;
}
/** An interlaced picture (its fields in either order) made progressive, a frame for each frame, before anything scales
 *  it: scaled or encoded as frames, its two fields woven together comb every moving edge, and Instagram's API and X
 *  take progressive scan only. Its fields are rows as it is stored: one ffmpeg turns upright first (its display
 *  matrix) is turned back, made progressive, and turned upright again (made progressive turned, its fields are columns
 *  and every frame stays combed). */
function progressive(m: Media): string[] {
  if (!/^(tt|bb|tb|bt)$/.test(String(m.v?.field_order ?? ''))) return [];
  const t = turnOf(m);
  return [...(t?.undo ?? []), 'bwdif=mode=send_frame', ...(t?.redo ?? [])];
}
const sarText = (m: Media) => String(m.v?.sample_aspect_ratio ?? '').replace(':', '/');

/** Where a file's picture starts: its first displayed frame, in seconds after the point ffmpeg reads the file from
 *  (its start time, the earliest of its streams). 0 for a file with no picture, or one whose picture comes first; a
 *  sound that starts before the picture (an encoder's priming, a camera's pre-roll) puts it after 0. Every time on a
 *  picture's clock counts from here: its frames, its sound, its words. */
const ORIGIN = new Map<string, number>();
function originOf(m: Media): number {
  if (!m.v) return 0;
  if (ORIGIN.has(m.file)) return ORIGIN.get(m.file)!;
  // (its first frame as a player shows it: packetFrames)
  const f = m.frames ?? packetFrames(m.file, m.v);
  const [n, d] = (f?.tb ?? '1/1').split('/').map(Number);
  const o = f ? Math.max(0, f.pts[0] * n / d - (+m.format.start_time || 0)) : 0;
  ORIGIN.set(m.file, o);
  return o;
}
/** A picture's frames, one per time shown: their timestamps in its time base, in order, and their times on its clock. */
function frameTimes(m: Media): { tb: string; pts: number[]; times: number[] } {
  const { tb, shown: pts } = m.frames ?? readFrames(m.file, m.v);
  const [n, d] = tb.split('/').map(Number);
  return { tb, pts, times: pts.map((p) => (p - pts[0]) * n / d) };
}
const SR = 48000;
/** THE SOUND A CUT DELIVERS, on the source's clock: from its first frame's time `a` for its `total` frames at the
 *  constant rate R (frames / fps), never past `end`, where the stretch ends on the source's clock. One span, which cut
 *  takes its sound by (soundOn) and snap reads a range's words by: a variable rate's frames made constant can last
 *  less than the times they were stamped at, and the sound then stops before the stretch's end (30 frames at 30 fps
 *  on a 1/40 s clock, each time rounded down: frames 5 to 6, 0.15 to 0.2 s, one frame, carried the sound to 0.1833 s,
 *  and the word at 0.187-0.197 s snap said they held was silent in the cut). */
function deliveredSound(a: number, total: number, R: Rate, end: number): { start: number; end: number } {
  return { start: a, end: Math.min(a + total * R.den / R.num, end) };
}
/** The input and the filter that take `dur` seconds of a file's sound from `a` s on its picture's clock (0 at its
 *  first displayed frame; a file with no picture, at its sound's start): exactly round(dur * 48000) samples of 48 kHz
 *  stereo float, the sound where the file plays it. A sound that starts after the picture keeps its silence before it
 *  (aresample's first_pts fills it), an encoder's priming before 0 is left out, and the end is padded with silence.
 *  No -ss at 0: ffmpeg's seek there drops an AAC stream's first frame (1024 samples). A long way in, a seek 10 s
 *  before `a`, then the exact cut by timestamp. `until`: where the sound stops, on the same clock, to the sample, the
 *  rest of `dur` silence (a variable rate's cut: its sound ends at the edge it picked, though its last frame made
 *  constant runs past it). */
function soundOn(m: Media, a: number, dur: number, until?: number): { input: string[]; filter: string; samples: number } {
  const S = a > 30 ? Math.floor(a - 10) : 0;
  const start = Math.round((originOf(m) + a - S) * SR);
  const N = Math.round(dur * SR);
  // (the samples from `a` to `until`, counted as N is, so an `until` at the picture's end trims none)
  const K = until === undefined ? N : Math.max(0, Math.min(N, Math.round((until - a) * SR)));
  return {
    input: [...(S > 0 ? ['-ss', String(S)] : []), '-i', m.file],
    filter: [`aresample=${SR}:async=1:min_hard_comp=0.02:first_pts=0`, 'aformat=sample_fmts=flt:channel_layouts=stereo',
      `atrim=start_pts=${start}`, 'asetpts=PTS-STARTPTS', ...(K < N ? [`atrim=end_sample=${K}`] : []), `apad=whole_len=${N}`, `atrim=end_sample=${N}`].join(','),
    samples: N,
  };
}
/** Where a file's sound starts and ends on its picture's clock. */
function soundSpan(m: Media): { start: number; end: number } {
  const start = m.a ? (+m.a.start_time || 0) - (+m.format.start_time || 0) - originOf(m) : 0;
  return { start, end: start + (m.adur || m.duration) };
}
/** A stretch of a picture as whole frames on a constant clock, half-open: the first frame at `a` s (the frame nearest
 *  --from), `total` frames at the constant rate R (a variable rate made constant; a held frame repeated through its
 *  end, as a steady picture's last one shown past its rate's frame), and how ffmpeg reads it: `seek`, the -ss it is
 *  decoded from, and `first`, the time of its first frame (frame `k`, the source's frame shown at `a`) as the filters
 *  see it in ticks of `tb`, its clock, from which it is taken (startOf; a frame held from before `a` is that frame:
 *  `skip` copies of it left out once made constant), and `span`, the seconds read from there, half a frame past the
 *  stretch's end; `hold`, that the picture lasts past where a decoder ends its last frame (Media's hold), so it is
 *  repeated through explicitly; `grid`, how the constant clock picks its frames (gridOf, atRate: a regular picture's
 *  from its frame k). The sound is taken from `a`, the first frame's own time, so picture and sound start together,
 *  up to `end`, where the stretch ends on the source's clock: a variable rate's edge (a frame's start, or the
 *  picture's end), which its frames made constant can end before or after (0.0167 to 0.4167 s is 9.6 frames at 24
 *  fps, written as 10), a steady picture's a + total / R. */
type Stretch = { a: number; total: number; end: number; k: number; seek: number; first: number; tb: string; R: Rate; skip: number; span: number; hold: number; grid: Grid; stop?: { pts: number; tail: number } };
function framesOf(m: Media, from: number, to: number): Stretch {
  const R = m.rate!, F = R.fps, off = originOf(m);
  const { times, pts, tb } = frameTimes(m);
  let a: number, total: number, k: number, end: number, stop: Stretch['stop'];
  if (m.vfr) {
    // (a variable rate: the source's own frame nearest --from (snap gives its timestamp), and the end on the frame
    // edge nearest --to (a frame's start, or the picture's end), as the constant rate's are; its frames counted on
    // its clock's ticks (framesIn), and none from that end frame on taken (stop): one starting there, on the grid's
    // last slot by its phase, once showed in the cut's last frame, the next shot's first)
    const edges = [...times, Math.max(m.vdur, times[times.length - 1])];
    const nearest = (xs: number[], t: number) => {
      const i = lowerBound(xs, t);
      return i <= 0 ? 0 : i >= xs.length ? xs.length - 1 : t - xs[i - 1] < xs[i] - t ? i - 1 : i;
    };
    k = nearest(times, from); a = times[k];
    const e = nearest(edges, Math.min(to, m.vdur));
    end = edges[e];
    total = framesIn(ticksBetween(m, k, e), tb, R);
    if (e < pts.length && e > k) stop = { pts: pts[e] - pts[k], tail: times[e] - times[e - 1] + 1 / F };
  } else {
    // (a steady one: frame f at f / R, its last frame held to the picture's end counted as the frames it shows for)
    const f0 = Math.round(from * F), f1 = Math.min(Math.round(to * F), steadyFrames(m));
    a = f0 * R.den / R.num; total = f1 - f0; end = a + total / F;
    k = Math.min(Math.max(f0, 0), times.length - 1);
  }
  const skip = Math.max(0, Math.round((a - times[k]) * F));
  const { seek, first } = startOf(m, k);
  return { a, total, end, k, seek, first, tb, R, skip, span: off + a + total / F - seek + 0.5 / F, hold: m.hold, grid: gridOf(m, R, k), stop };
}
const seekArgs = (s: number) => (s > 0 ? ['-ss', s.toFixed(6)] : []);
/** WHERE A STRETCH IS DECODED FROM: its first frame (frame k, its time p in ticks) from the keyframe at or before it by
 *  the time it shows (its packets'), sought a tick before that keyframe, so an open GOP's leading frame (stored after
 *  the keyframe it shows before, made from frames before that keyframe) has those frames: a seek to the frame itself
 *  began at that next keyframe, by the time it is stored, and gave the frame after it (a cut of one frame at 0.625 s,
 *  30 fps on a 1/40 s clock, B-frames in open GOPs, held the frame at 0.65 s). `seek`: that, a whole number of ticks
 *  after the file's start, to the microsecond (none, decoding from the start, where it would be at or before it), so
 *  `first`, the frame's time as the filters see it (ffmpeg's times less the seek and the file's start, to the nearest
 *  tick), is exact, and the stretch is taken from it by that time (constantClock), never by a time in seconds. Which
 *  frame that gives is checked before anything is written (decodeAt). */
function startOf(m: Media, k: number, fromStart = false): { seek: number; first: number } {
  const f = m.frames ?? readFrames(m.file, m.v), p = f.shown[k], [n, d] = f.tb.split('/').map((x) => BigInt(x));
  const M = 1000000n, start = BigInt(Math.round((+m.format.start_time || 0) * 1e6));
  let K: number | undefined;
  for (const x of f.keys) if (x <= p) K = x;
  if (K !== undefined && !fromStart) {
    // (a whole number of ticks that is a whole number of microseconds: a multiple of q)
    const q = d / BigInt(gcd(Number(n * M), Number(d))), j0 = BigInt(K - 1);
    const j = (j0 >= 0n ? j0 / q : -((-j0 + q - 1n) / q)) * q, ss = j * n * M / d - start;
    if (ss > 0n) return { seek: Number(ss) / 1e6, first: p - Number(j) };
  }
  // (from the start: ffmpeg takes the file's start off its times, rescaled to the nearest tick, a half away from 0)
  const x = start * d, y = n * M, off = ((2n * (x < 0n ? -x : x) + y) / (2n * y)) * (x < 0n ? -1n : 1n);
  return { seek: 0, first: p - Number(off) };
}
/** A PICTURE'S FRAME k, DECODED WHERE IT IS: decoded from its seek (startOf) and taken from its time there (settb,
 *  trim), the first frame ffmpeg gives is that frame, at that time; else it is decoded from the file's start
 *  (`fromStart`: from there only) and checked again; else nothing is written. A frame not there by its time is one
 *  that doesn't decode from either place (an open GOP's leading frame whose earlier frames the file doesn't hold: a
 *  stream copy that starts on one) or one decoded at another time than its packets give; either way which frame a
 *  cut, a burn or a sheet would open on can't be told, so none is guessed, and the file is said to be made again
 *  (an MP4 of it, which keeps the frames that decode). A packet on the way that doesn't decode is said as a damaged
 *  file, as when the whole is decoded. Cut, shots, burn (frame 0) and sheet take their frames so. */
function decodeAt(m: Media, k: number, fromStart = false): { seek: number; first: number } {
  const f = m.frames ?? readFrames(m.file, m.v);
  const opens = (x: { seek: number; first: number }) => {
    const r = run(FFMPEG, ['-nostdin', '-hide_banner', ...seekArgs(x.seek), '-i', m.file, '-map', `0:${m.v.index}`,
      '-vf', `settb=${f.tb},trim=start_pts=${x.first},showinfo`, '-frames:v', '1', '-f', 'null', '-']);
    // (a packet on the way that doesn't decode: a damaged file, said as the decoding of the whole is)
    const bad = decodeError(r.err);
    if (bad) broke(damaged(`reading ${rel(m.file)}`, bad));
    const got = /\bn:\s*0\s+pts:\s*(-?\d+)/.exec(r.err);
    return !!got && +got[1] === x.first;
  };
  const s = startOf(m, k, fromStart);
  if (opens(s)) return s;
  const z = s.seek > 0 ? startOf(m, k, true) : undefined;
  if (z && opens(z)) return z;
  const [n, d] = f.tb.split('/').map(Number), t = (f.shown[k] - f.shown[0]) * n / d;
  return broke(`${rel(m.file)}: its frame at ${fix(t)} s (timestamp ${f.shown[k]} in ${f.tb} s) isn't a frame ffmpeg decodes at that time, from the keyframe before it or from the file's start: a leading frame of an open GOP whose earlier frames the file doesn't hold (a stream copy that starts on one), or a frame decoded at another time than its packets give. Nothing is written: make an MP4 of it first (ffmpeg -i ${rel(m.file)} -c:v libx264 -crf 16 -c:a aac <name>.mp4) and use that`);
}
/** A stretch decoded where its first frame is (decodeAt), its span read from there. */
function decodedFrom(m: Media, st: Stretch): Stretch {
  const s = decodeAt(m, st.k);
  return { ...st, ...s, span: st.span + st.seek - s.seek };
}
/** How the fps filter picks a picture's frames at a constant rate R (atRate): null for a steady picture at its own
 *  rate, each of its frames in its own slot (round=near: frame k, within a quarter frame of k / R, is frame k, as snap
 *  and steadyFrames count it); 0 for an irregular one, whose times are what its timestamps say; else a regular
 *  picture's grid, its period P and its phase (phaseOf) from the stretch's first frame, its frame k (the frame its
 *  times read from: 0 for the whole picture). */
type Grid = null | 0 | { P: number; phase: number };
function gridOf(m: Media, R: Rate, k = 0): Grid {
  if (!m.vfr && sameRate(R, m.rate)) return null;
  if (m.period === undefined || m.phase === undefined) return 0;
  const t = frameTimes(m).times;
  return { P: m.period, phase: m.phase - (t[k] - k * m.period) };
}
/** The fps filter at a constant rate R, keeping a last frame that starts on its rate's frame however short its own
 *  sample (eof_action=pass rounds the stream's end up, where the default, to the nearest, dropped a stream copy's last
 *  frame, 1/120 s long on a 30 fps grid), and a last frame held past its own end repeated through it (repeatLast), for
 *  the count that bounds the encode (-frames:v, or trim) to end. Never past where the picture's packets reach: a file
 *  whose stream says longer than its packets (a download cut short) stays short, and is refused; nor past a frame
 *  that doesn't decode (WHOLE).
 *  `grid` (gridOf): null keeps a steady picture's frames in their slots (round=near). Otherwise slot k shows the frame
 *  on screen at k / R in the picture's true time, its first frame first, where its sound starts: rounded up
 *  (round=up), so a frame that starts on a slot's time is on it and one that starts after it isn't. An irregular
 *  picture's times as its timestamps give them, which the filter rescales exactly, in whole numbers. A regular one's
 *  each put on its grid: frame k at (round((T - phase) / P) - round(-phase / P)) x P, on a microsecond clock, less
 *  2 us for that clock's rounding of the result. round=near showed the frame on screen half a slot later, so a 120 fps
 *  burst's first frame, 1/120 s before the next, gave its slot to a later one at 24 fps; a shift as wide as the
 *  clock's slack (10.5 ms on a 1/50 s clock) pulled 50 fps's frame 2, at 40 ms, into the slot at 33.3 ms, and moved
 *  the stream's end, so 500 frames at 30 fps made 29.97 were 499; 2 us taken off every time put an opening's second
 *  frame, 2 us in on a microsecond clock, on 0 in place of the white first one; and slots counted from 0, not from
 *  the grid's phase, put 60 fps on a 1/75 s clock (frames 0 1 2 3 5 6 ... ticks, 5 ms early on average) at 30 as
 *  frames 0 3 4 7 8, its frames 2 and 3 on one slot. The stream's end is put on the grid too (setpts times it as a
 *  frame), and never less than half a period after the last frame's slot: 30 fps on a 1/40 s clock, its last frame at
 *  tick 38 lasting one tick, ended at 29.5 slots, rounded onto the last frame's own, and the fps filter left that
 *  frame out. */
const atRate = (R: Rate, hold = 0, grid: Grid = null) => {
  const num = (x: number) => x.toPrecision(17);
  const snap = (g: { P: number; phase: number }) => {
    const s = `(round((T-(${num(g.phase)}))/${num(g.P)})-${Math.round(-g.phase / g.P)})*${num(g.P)}/TB-2`;
    return `if(isnan(PREV_OUTPTS),${s},max(${s},PREV_OUTPTS+${num(g.P / 2)}/TB))`;
  };
  return [
    ...(grid === null ? [`fps=${R.text}:eof_action=pass`]
      : grid === 0 ? [`fps=${R.text}:round=up:eof_action=pass`]
      : ['settb=1/1000000', `setpts='${snap(grid)}'`, `fps=${R.text}:round=up:eof_action=pass`]),
    ...repeatLast(R, hold)];
};
/** A last frame held past where a decoder ends it (`hold` seconds: a stream that lasts 2.967 s by a B-frame's sample
 *  held in decode order, its last frame shown from 1.967 s, ended at 2.000 s), repeated past the fps filter's end for
 *  that and a frame more, which the count's bound cuts off; nothing for any other picture. A frame repeated at every
 *  end once filled a last frame that didn't decode, and the count passed. */
const repeatLast = (R: Rate, hold: number) => (hold > 1e-6 ? [`tpad=stop_mode=clone:stop_duration=${(hold + 1 / R.fps).toFixed(6)}`] : []);
/** The filters that put a stretch (framesOf) on its constant clock: its first frame at 0 s, a frame every 1/R s (the
 *  fps filter repeats a frame through its end, a held last one included: atRate, before `skip`, so a stretch inside
 *  the hold has its frames; a variable rate's slot k the frame on screen at k / R, its first frame first), `skip`
 *  copies of a frame held from before the stretch left out, and its `total` frames, no more. */
const constantClock = (s: Stretch) => [
  // (its first frame and those after it taken by their times on the source's own clock (startOf), exactly, before any
  // time is moved; a variable rate's stretch that ends on a frame: that frame and those after it left out likewise,
  // before its frames are put on the constant clock; its last frame then held through to the end frame's time and a
  // frame more, which the count cuts off)
  `settb=${s.tb}`, `trim=start_pts=${s.first}${s.stop ? `:end_pts=${s.first + s.stop.pts}` : ''}`, 'setpts=PTS-STARTPTS',
  ...atRate(s.R, s.stop ? 0 : s.hold, s.grid), ...(s.stop ? [`tpad=stop_mode=clone:stop_duration=${s.stop.tail.toFixed(6)}`] : []),
  ...(s.skip ? [`trim=start_frame=${s.skip}`, 'setpts=PTS-STARTPTS'] : []), `trim=end_frame=${s.total}`].join(',');

type Loud = { I: number; TP: number; S: number; LRA: number };
/** ffmpeg's EBU R128 meter (as mix.py measures): integrated loudness, loudness range, the true peak (4x oversampled)
 *  and the loudest short-term (3 s) window. A mono file is measured as dual mono, as two speakers play it. `index`:
 *  the sound media() chose in a file it didn't write (else its first). */
function loudness(file: string, mono = false, index?: number): Loud {
  const r = run(FFMPEG, ['-nostdin', '-hide_banner', '-nostats', '-i', file, '-map', index === undefined ? '0:a:0' : `0:${index}`, '-af',
    `ebur128=peak=true:framelog=info${mono ? ':dualmono=true' : ''}`, '-f', 'null', '-']);
  const at = r.err.lastIndexOf('Summary:');
  if (r.code !== 0 || at < 0) broke(`ffmpeg's loudness meter (ebur128) failed on ${rel(file)}: ${lastLine(r.err)}`);
  const s = r.err.slice(at);
  const num = (re: RegExp) => { const m = re.exec(s); return !m ? NaN : /inf/.test(m[1]) ? -Infinity : +m[1]; };
  let S = -Infinity;
  for (const m of r.err.slice(0, at).matchAll(/\bS:\s*(-?\d+(?:\.\d+)?)/g)) S = Math.max(S, +m[1]);
  return { I: num(/I:\s*(-?inf|-?\d+(?:\.\d+)?)\s*LUFS/), LRA: num(/LRA:\s*(-?inf|-?\d+(?:\.\d+)?)\s*LU\b/),
    TP: num(/True peak:\s*Peak:\s*(-?inf|-?\d+(?:\.\d+)?)/), S: S < -100 ? -Infinity : S };
}
const SILENT = -69.9; // (BS.1770's absolute gate: an integrated reading at -70 LUFS is silence)
const db = (x: number, unit: string) => Number.isFinite(x) ? `${x.toFixed(1)} ${unit}` : `-inf ${unit}`;

// ---------------------------------------------------------------------------------------------------------------
// words (as soundtrack's subtitles.ts reads them)

// (the sentence ends dub.py and subtitles.ts split on: ., !, ?, ... and their CJK, Arabic and Devanagari forms)
const SENT_END = /[.!?…。！？؟।॥]+["'”’»」』)\]]*$/;
const NOT_END = /^(\d{1,2}\.|mr\.|mrs\.|ms\.|dr\.|st\.|sr\.|sra\.|jr\.|vs\.|e\.g\.|i\.e\.|z\.b\.|bzw\.|ca\.|nr\.|prof\.)$/i;
/** A word, a sentence's end marked; `first` and `last`: the first and last word of its line (a caption's cue, when the
 *  words came from one: the only times there that are exact). */
/** A timed word; `was`, its end before the picture's end cut it (snap --media: a word across the end is clipped);
 *  `id`, its place in the words as spoken (a word with no time counted), `sid` its sentence there, of `sn` words, and
 *  `os`-`oe` its time as spoken, whole, on the same clock as start and end (wordsOf), kept when it is placed, cut or
 *  left out: the length as spoken is oe - os. */
type Word = { w: string; start: number; end: number; sent: boolean; first: boolean; last: boolean; was?: number; id: number; sid: number; sn: number; os: number; oe: number };

// soundtrack's scripts/heard.ts, beside this skill: where a video's words are heard and where the video ends, the one
// rule its subtitles.ts and youtube-package's check read too. Loaded by snap --video, the one mode that needs it
const HEARD_TS = path.resolve(import.meta.dir, '..', '..', 'soundtrack', 'scripts', 'heard.ts');
type Heard = typeof import('../../soundtrack/scripts/heard.ts');
async function heardRule(): Promise<Heard> {
  if (!existsSync(HEARD_TS)) fail(`snap --video reads where a video's words are heard, and where it ends, by the soundtrack skill's scripts/heard.ts, which isn't at ${HEARD_TS.replace(/\\/g, '/')}: install the whole audara-studio plugin, its skills side by side (--words reads any words.json without it)`);
  return await import(HEARD_TS);
}

/** A language's folder: languages/<code>/, or a project's older youtube/<code>/ when that holds its translation and
 *  languages/<code>/ doesn't (as subtitles.ts and dub.py find it: read where it is, nothing moved). */
function langDir(vdir: string, code: string): { dir: string; legacy: boolean } {
  const neutral = path.join(vdir, 'languages', code), old = path.join(vdir, 'youtube', code);
  if (!existsSync(path.join(neutral, 'narration.txt')) && existsSync(path.join(old, 'narration.txt'))) return { dir: old, legacy: true };
  return { dir: neutral, legacy: false };
}

/** A translation's paragraphs, its whitespace made single (as subtitles.ts and dub.py read narration.txt). */
function paragraphsOf(file: string): string[] {
  return readText(file).split(/\n\s*\n/).map((p) => p.split(/\s+/).filter(Boolean).join(' ')).filter(Boolean);
}
/** Whether a dub's placed words (dub/<code>/data/words-placed.json) were placed from the language's narration.txt as
 *  it is now: subtitles.ts's rule. The paragraphs dub.py recorded against the translation's, each run of whitespace
 *  one space (so "nowhere" and "now here" differ); from an older dub.py, which recorded none, its words against them,
 *  spaces aside (its words needn't split where the text has spaces, as in Chinese or Japanese). */
function placedFrom(doc: any, narration: string): boolean {
  const paras = paragraphsOf(narration);
  const one = (s: string) => s.split(/\s+/).filter(Boolean).join(' ');
  if (Array.isArray(doc?.source?.paragraphs)) {
    const said: string[] = doc.source.paragraphs.map(String);
    return said.length === paras.length && said.every((s, i) => one(s) === paras[i]);
  }
  const said: string[] = (doc?.lines ?? []).map((l: any) => (l?.words ?? []).map((w: any) => w.w).join(' '));
  return said.length === paras.length && said.every((s, i) => s.replace(/\s+/g, '') === paras[i].replace(/\s+/g, ''));
}

// soundtrack's dub.py, beside this skill: its status says whether a language's track is made from what is there now
const DUB_PY = path.resolve(import.meta.dir, '..', '..', 'soundtrack', 'scripts', 'dub.py');
const dubCmd = (step: string, video: string, code: string) => uvCmd(DUB_PY, `${step} --video ${video} --lang ${code}`);
const MIX_PY = path.resolve(import.meta.dir, '..', '..', 'soundtrack', 'scripts', 'mix.py');
const uvCmd = (script: string, rest: string) => { const p = rel(script); return `uv run ${/\s/.test(p) ? `"${p}"` : p} ${rest}`; };
/** A program's error output in one line: its first, or a Python traceback's last (the error itself). */
function firstLine(s: string): string {
  const ls = s.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  return !ls.length ? '' : /^Traceback \(most recent call last\)/.test(ls[0]) ? ls[ls.length - 1] : ls[0];
}
/** dub.py status (free, through uv, from the project folder) for one language: its row and what it said on its error
 *  output (with --json, its report goes there), or why it couldn't be asked. */
function dubStatus(video: string, code: string): { row: { state?: string[]; next?: string }; err: string } | { why: string } {
  if (!existsSync(DUB_PY)) return { why: `soundtrack's dub.py isn't beside this skill (${DUB_PY.replace(/\\/g, '/')})` };
  let r: ReturnType<typeof Bun.spawnSync>;
  try { r = Bun.spawnSync(['uv', 'run', '--quiet', DUB_PY, 'status', '--video', video, '--json'], { cwd: ROOT, stdin: 'ignore', stdout: 'pipe', stderr: 'pipe', timeout: 300000 }); }
  catch (e) { return { why: `uv couldn't start (${(e as Error)?.message ?? e}): Python here runs through uv, https://docs.astral.sh/uv/` }; }
  const out = r.stdout?.toString() ?? '', err = r.stderr?.toString() ?? '';
  const line = out.split(/\r?\n/).map((l) => l.trim()).filter((l) => l.startsWith('{')).pop();
  let j: any;
  try { j = JSON.parse(line ?? ''); } catch { return { why: `dub.py status gave no answer (exit ${r.exitCode}): ${firstLine(err) || firstLine(out) || 'nothing on its output'}` }; }
  if (!j?.ok) return { why: `dub.py status: ${j?.message ?? `exit ${r.exitCode}`}` };
  const row = (j.rows ?? []).find((x: any) => x?.lang === code);
  if (!row) return { why: `dub.py's job (videos/${video}/dub/job.json) has no ${code}` };
  return { row, err };
}

/** A words.json's words in order, a sentence's end marked. `place` puts them on the video's clock (snap --video:
 *  heard.ts's mapWords, through the stretches of their file the video plays: a word cut to one, one in none left out,
 *  one played twice there twice); without it, at their own times, none before 0. Words with no sentence marks at
 *  all, as lyrics often are, end one at each line's end; in punctuated words a line's end is not one (a caption's cue
 *  can end mid-sentence). Each word keeps its place and sentence as spoken (id, sid, of sn words, a word with no time
 *  counted) and its time as spoken (os-oe: `place` moves it as it moves the word, never cuts it), before anything
 *  leaves a word out or cuts one: snap's range inside the stretch is judged on them. */
function wordsOf(doc: any, place?: (ws: Word[]) => Word[]): Word[] {
  const out: Word[] = [];
  const said = (doc?.lines ?? []).map((line: any) => (line?.words ?? []).filter((w: any) => String(w?.w ?? '').trim()));
  const lines = said.map((ws: any[]) => ws.filter((w: any) => typeof w?.start === 'number' && typeof w?.end === 'number'));
  const ends = (t: string) => SENT_END.test(t) && !NOT_END.test(t);
  const marked = lines.some((ws: any[]) => ws.some((w) => ends(String(w.w).trim())));
  const sidOf = new Map<any, number>(), idOf = new Map<any, number>(), sizes: number[] = [];
  let sid = 0;
  for (const ws of said) ws.forEach((w: any, i: number) => {
    sidOf.set(w, sid); idOf.set(w, idOf.size); sizes[sid] = (sizes[sid] ?? 0) + 1;
    if (marked ? ends(String(w.w).trim()) : i === ws.length - 1) sid++;
  });
  for (const ws of lines) {
    ws.forEach((w: any, i: number) => {
      const text = String(w.w).trim(), s = sidOf.get(w)!;
      out.push({ w: text, start: w.start, end: w.end, sent: marked ? ends(text) : i === ws.length - 1, first: i === 0, last: i === ws.length - 1, id: idOf.get(w)!, sid: s, sn: sizes[s], os: w.start, oe: w.end });
    });
  }
  const heard = place ? place(out) : out.filter((w) => w.end > Math.max(w.start, 0)).map((w) => ({ ...w, start: Math.max(w.start, 0) }));
  return heard.sort((a, b) => a.start - b.start);
}

// ---------------------------------------------------------------------------------------------------------------
// snap

async function snap() {
  // (one tolerance for every edge, a frame's or a word's: a microsecond, the grid the words are placed on (heard.ts's
  // EPS) and the render cuts at. A time within it of a frame is on that frame, so a word timed at 0.03333333 s starts
  // on frame 1 at 30 fps, where the cut falls, not after it)
  const TOL = 1e-6;
  const given = { from: need('from', 'where the passage starts'), to: need('to', 'where it ends') };
  if (!(given.to > given.from)) fail(`--from ${given.from} --to ${given.to}: the passage ends before it starts`);
  const pre = numOpt('pre', 0.15, (x) => x >= 0 && x <= 5, 'seconds of air before the first word, 0 to 5');
  const post = numOpt('post', 0.35, (x) => x >= 0 && x <= 5, 'seconds of air after the last word, 0 to 5');
  let R: Rate | null = null;
  // (--fps with --video is a rate the project's render is asked for (render.ts --fps): a decimal as the engine takes
  // it, 29.97 as 2997/100; with --words, a media's, 29.97 as NTSC's 30000/1001)
  const fpsOpt = opt('fps')?.trim();
  if (fpsOpt !== undefined) {
    R = opt('video') && /^\d+(\.\d+)?$/.test(fpsOpt) ? declared(+fpsOpt) : rational(fpsOpt);
    if (!R) fail(`--fps ${opt('fps')}: frames a second, such as 30, 29.97 or 30000/1001`);
  }
  let words: Word[];
  let source: string;
  let end = Infinity, endFrom = '';
  let counted: number | undefined; // (the frames a file holds at the range's rate, counted on its packets: its end is the last one's end)
  let video = '';
  let cues = '';  // (words spread over a caption file's cues by shorts.ts words: only a cue's edges are exact)
  let dub = '';   // (--lang: a dub's words, checked against the range as given, which every version shares)
  let vfr: { tb: string; pts: number[]; times: number[] } | null = null, vm: Media | undefined;
  const notes: string[] = [];
  let clipped = 0; // (--media: words past its picture's end, left out)
  if (opt('video')) {
    if (opt('words') || opt('media')) fail('--video reads the video\'s own words; --words (with --media) reads any words.json: one or the other');
    video = opt('video')!;
    const vdir = path.join(ROOT, 'videos', video);
    if (!existsSync(path.join(vdir, 'video.json'))) fail(`--video ${video}: no videos/${video}/video.json in ${ROOT}`);
    const vj = readJson(path.join(vdir, 'video.json'));
    // (its fps as the engine reads it, src/video.ts: a positive number, as written (29.97 is 2997/100: frame k at
    // k / 29.97), 60 when it gives none, as heard.ts's renderedLength counts its frames; --fps over it)
    if (!R) {
      const own = vj?.fps;
      R = own === undefined ? declared(60) : declared(own);
      if (!R) fail(`videos/${video}/video.json's "fps" (${JSON.stringify(own)}) isn't a frame rate the engine takes: a positive number, such as 60 (with none, it takes 60). Fix it, or pass --fps N`);
    }
    const H = await heardRule();
    // the video's end: its final render, its frames counted, else where the render will end it, as subtitles.ts and
    // youtube.ts check end it (heard.ts renderedLength: the length as the engine resolves it, in the frames render.ts
    // makes of it, round(length x fps), so 4.015 s at 30 fps ends at 4.000 s and a word at 4.005 s isn't heard)
    const render = path.join(ROOT, 'out', video, `${video}.mp4`);
    if (existsSync(render)) {
      const rm = media(render, true, true);
      end = rm.duration || Infinity; endFrom = rel(render);
      if (!rm.vfr && rm.frames && rm.rate?.text === R.text) { counted = steadyFrames(rm); end = counted * R.den / R.num; }
    } else {
      process.env.FFPROBE ||= FFPROBE; // (its one audio file's length read by the ffprobe this script uses)
      // (at video.json's fps as it gives it, 60 when it gives none, or --fps when that's another rate; the end on the
      // range's own rate)
      const own = typeof vj.fps === 'number' && vj.fps > 0 && declared(vj.fps)?.text === R.text ? vj.fps : R.fps;
      const rendered = H.renderedLength(vdir, vj, own);
      if (rendered.frames !== undefined) { counted = rendered.frames; end = counted * R.den / R.num; endFrom = rendered.from; }
    }
    const code = opt('lang');
    if (code) {
      if (!/^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$/.test(code)) fail(`--lang ${code}: a language code such as pt-BR, es or ja`);
      const placed = path.join(vdir, 'dub', code, 'data', 'words-placed.json');
      if (!existsSync(placed)) fail(`no ${code} dub placed: videos/${video}/dub/${code}/data/words-placed.json doesn't exist (dub.py places it). Captions in ${code} over the original voice are cut where the original is: leave --lang out`);
      // (the placement is the one the track says only when it was placed from the translation as it is now)
      const narration = path.join(langDir(vdir, code).dir, 'narration.txt');
      const doc = readJson(placed);
      if (!existsSync(narration)) fail(`the ${code} dub's translation, ${rel(narration)}, doesn't exist: what ${rel(placed)} was placed from can't be checked`);
      // (what the dub says: the translation, or its own script where it departs from it, as dub.py reads them)
      const own = path.join(vdir, 'dub', code, 'dub.txt'), script = existsSync(own) ? own : narration;
      if (!placedFrom(doc, script)) fail(`the ${code} dub in videos/${video}/dub/${code}/ was placed from another text than ${rel(script)}, so its times aren't the words it says now. Place it again (free): ${dubCmd('place', video, code)}; then mix`);
      words = wordsOf(doc);
      source = `${rel(placed)} (the ${code} dub, in video time, placed from ${rel(script)} as it is)`;
      dub = code;
    } else {
      const wf = path.join(vdir, 'data', 'words.json');
      if (!existsSync(wf)) fail(`videos/${video}/data/words.json doesn't exist: snap reads the narration's or lyrics' timed words (eleven.py tts, align.py, or align.py transcribe for speech with no script)`);
      // (the words where they are heard, by soundtrack's heard.ts: each file video.json plays on its own, the mix where
      // its record holds, the file they were timed on, cut at the video's end; else their own times, and a note why)
      const doc = readJson(wf);
      const heard = H.wordsTiming(vdir, doc, end);
      // (which file they were timed on can't be told, a name two files played share and nothing saying which: no
      // passage is guessed, as subtitles.ts writes no subtitles)
      if (heard.ambiguous) fail(`where videos/${video}/data/words.json's words are heard can't be told, so no passage was snapped: ${heard.ambiguous}`);
      // (each piece on its own, as mapWords places them, so a word keeps its time as spoken moved by its piece)
      words = wordsOf(doc, (ws) => heard.pieces.flatMap((p: { off: number }) => H.mapWords(ws, [p as any]).map((w: Word) => ({ ...w, os: w.os + p.off, oe: w.oe + p.off }))));
      // (each placement of their file in the mix, once: a recording it plays twice has two, the record's shift_s
      // only the first)
      const shifts = heard.shifts.some((x) => Math.abs(x) >= 0.0005) ? heard.shifts : [];
      source = `${rel(wf)}${shifts.length ? ` (${shifts.map((x) => `${x > 0 ? '+' : ''}${x.toFixed(3)}`).join(' and ')} s, where the video's mix plays them)` : ''}`;
      if (Array.isArray(vj.audio) && heard.mapped.length) {
        const plays = new Map<string, string[]>();
        for (const s of heard.mapped) plays.set(s.name, [...(plays.get(s.name) ?? []), `at ${+s.at.toFixed(3)} s from ${+s.from.toFixed(3)} s for ${Number.isFinite(s.dur) ? `${+s.dur.toFixed(3)} s` : 'the rest'}`]);
        source += `, on the video's clock where video.json plays ${[...plays].map(([name, ss]) => `${name}: ${ss.join('; ')}`).join('; and ')}`;
      }
      notes.push(...heard.notes);
    }
  } else if (opt('words')) {
    if (opt('lang')) fail('--lang picks a video\'s dub (with --video); with --words, name the dub\'s words file itself');
    const wf = inputPath(opt('words'), '--words <words.json>');
    const doc = readJson(wf);
    words = wordsOf(doc);
    source = rel(wf);
    if (doc?.source?.kind === 'captions') cues = String(doc.source.file ?? 'a caption file');
    if (opt('media')) {
      const m = media(inputPath(opt('media'), '--media <file>'), true, true);
      // (the rate cut uses for it, its own: an --fps other than that put the edges, words and captions on frames cut
      // doesn't make. --fps 24 over a steady 30 fps file captioned a word at 0.201-0.207 s that cut, on 30, ended
      // before, silent. --fps is for --video, and --words alone)
      if (R && m.rate && !sameRate(R, m.rate)) fail(`--fps ${opt('fps')}: ${rel(m.file)} is ${m.rate.text} fps, the rate cut uses for it, so snap reads it at that rate too: leave --fps out with --media (it is for --video, and --words alone)`);
      if (m.vfr) {
        // (a variable frame rate: the source's own frames, by their timestamps; cut makes the picture constant)
        vfr = frameTimes(m); vm = m;
        R = m.rate;
        notes.push(`the frame rate varies (${+m.avgFps.toFixed(3)} fps on average, up to ${+fastestOf(m).toFixed(3)}; ${m.irregular}): the edges are the source's own frames, given as their timestamps in its time base (${vfr.tb} s); cut makes the picture a constant ${m.rate!.text} fps`);
      }
      if (!R) R = m.rate;
      end = m.vdur || m.duration; endFrom = rel(m.file);
      // (a constant rate's frames counted, not its length rounded to the microsecond: 37 frames at 30 fps are
      // 1.233333 s, which would leave the last one out; a last frame held to the picture's end counted as the frames it
      // shows for, which cut repeats it as: 60 frames at 30 fps, the last shown from 1.967 to 3 s, end at 3 s)
      if (!m.vfr && m.frames && m.rate?.text === R!.text) { counted = steadyFrames(m); end = counted * R!.den / R!.num; }
      // (a download cut short, in its own frames, whatever rate the edges are on)
      const short = shortOf(m);
      if (short) notes.push(`${rel(m.file)}: ${short}: its end is where its packets end, and cut and burn refuse it`);
      // (only the words heard while the picture lasts, as a project's are: one past its end left out, one across it
      // cut to it, whatever follows, so a word at 2.1-2.8 s under a 2 s picture's longer sound is no passage, and one
      // at 1.8-2.8 s ends at 2 s, its own end kept (was), so snap's "clipped" says it)
      const past = words.filter((w) => !(w.start < end - TOL));
      const across = words.filter((w) => w.start < end - TOL && w.end > end);
      words = words.filter((w) => w.start < end - TOL).map((w) => (w.end > end ? { ...w, end, was: w.end } : w));
      if (past.length) {
        notes.push(`${past.length} word${past.length === 1 ? '' : 's'} from ${fix(past[0].start)} s on left out: past the picture's end (${fix(end)} s, ${endFrom})`);
        clipped = past.length;
      }
      for (const w of across) notes.push(`"${w.w}" (${fix(w.os)}-${fix(w.oe)} s) runs past the picture's end (${fix(end)} s, ${endFrom}): cut to it`);
    }
    if (!R) fail('--words needs the media\'s frame rate: --fps N, or --media <file> to read it');
  } else fail('needs --video <video> (its narration or lyrics) or --words <words.json> (any media\'s)');
  // (an empty passage is refused, never given as a negative length)
  if (given.from >= end - TOL) fail(`--from ${fix(given.from)} s is past the source's end (${fix(end)} s, ${endFrom}): no passage there`);
  if (!words.length && !clipped) fail(`${source}: no timed words`);

  // the frames: on a constant rate, frame f at f * den / num s; on a variable one, the source's own (`times`), the
  // source's end after its last. A range is half-open, its first frame and its end frame (the first one after it).
  // down(t): the last frame at or before t, up(t): the first at or after it, each within TOL; an edge is compared to a
  // time by them alone (f > down(t): after t), never by its time in floating point beside another tolerance
  const rateText = R!.text, F = R!.fps, den = R!.den, num = R!.num;
  const times = vfr?.times;
  const nFrames = times ? times.length : counted ?? (Number.isFinite(end) ? Math.floor((end + TOL) * F) : Infinity);
  const T = (f: number) => (times ? (f >= times.length ? end : times[f]) : f * den / num);
  const down = (t: number) => {
    if (!times) return Math.floor((t + TOL) * F);
    let k = lowerBound(times, t);
    while (k < times.length && times[k] <= t + TOL) k++;
    return k === times.length && end <= t + TOL ? k : Math.max(0, k - 1);
  };
  const up = (t: number) => (times ? lowerBound(times, t - TOL) : Math.max(0, Math.ceil((t - TOL) * F)));
  // (an edge as given out: the frame's own time, exact (JSON's numbers, and the shortest decimal that reads back as it
  // in text: 1.3666666666666667 for frame 41 at 30 fps), so --from and --to passed on (to snap, cut or subtitles.ts)
  // land on the same frame and keep the same words; 1.3667, past it by 33 us, let the next sentence in)
  const at = (f: number) => T(f);
  const range = (fa: number, fb: number) => vfr
    ? { variable: true, timeBase: vfr.tb, firstPts: vfr.pts[fa], endPts: fb < vfr.pts.length ? vfr.pts[fb] : null, constant: rateText }
    : { first: fa, end: fb, fps: rateText };
  /** The frames the delivered cut has: a constant rate's own, a variable one's once made constant, counted on its
   *  clock's ticks as cut counts them (ticksBetween, framesIn), the end past its last frame the picture's own end. */
  const count = (fa: number, fb: number) => (vfr ? framesIn(ticksBetween(vm!, fa, fb), vfr.tb, R!) : fb - fa);
  const framesSay = (fa: number, fb: number) => vfr
    ? `the source's frames ${fa} to ${fb}, timestamps ${vfr.pts[fa]} up to ${fb < vfr.pts.length ? vfr.pts[fb] : 'its end'} in ${vfr.tb} s; ${count(fa, fb)} frames once made a constant ${rateText} fps`
    : `frames [${fa}, ${fb}) at ${rateText} fps, ${fb - fa} frames`;
  /** A range that holds no whole frame at the rate cut makes it is refused, never given with 0 frames, which cut
   *  refuses: a variable rate's frames 1/120 s apart are no frame at 24 fps. */
  const whole = (fa: number, fb: number) => {
    if (count(fa, fb) < 1) fail(`--from ${fix(given.from)} --to ${fix(given.to)}: the frames there (${at(fa)} to ${at(fb)} s, ${framesSay(fa, fb)}) make no whole frame at the constant ${rateText} fps cut makes the picture, so there is nothing to cut: widen the range`);
  };
  const n = words.length;
  const say = (ws: Word[]) => ws.map((w) => w.w).join(' ');
  const quote = (s: string, max = 60) => (s.length > max ? s.slice(0, max - 1) + '…' : s);
  /** Where the sound a cut of frames [fa, fb) delivers ends (deliveredSound: from the first frame's time for its
   *  frames at the rate cut makes, never past the end frame's time), as cut takes it; the end frame's time itself
   *  when within TOL of it (the same end, by its own number). */
  const soundEnd = (fa: number, fb: number) => {
    const e = deliveredSound(T(fa), count(fa, fb), R!, T(fb)).end;
    return e > T(fb) - TOL ? T(fb) : e;
  };
  /** THE CAPTIONS' EDGES: the sound a cut of frames [fa, fb) delivers, its first frame's time to soundEnd, which
   *  subtitles.ts --from and --to take so the captions say what the cut plays (snap's text); the picture's edges are
   *  cut's. Said once where they are the same. Beep. at 0.187-0.197 s and Next. at 0.220 s, a cut of 0.15-0.225 s
   *  whose sound ends at 0.2167 s: subtitles.ts on the picture's edges captioned "Beep. Next.", the cut plays Beep. */
  const captionsOf = (fa: number, fb: number) => ({ from: at(fa), to: soundEnd(fa, fb) });
  const captionsSay = (fa: number, fb: number) => {
    const c = captionsOf(fa, fb);
    return c.to === at(fb) ? ', the captions\' edges too'
      : `\n  captions  ${c.from} s to ${c.to} s (${(c.to - c.from).toFixed(2)} s): the captions' edges, subtitles.ts --from and --to, where the cut's sound ends; the edges above are the picture's, cut --from and --to`;
  };
  /** The words frames [fa, fb) hold, in the sound a cut of them delivers, to the microsecond (one ending where it
   *  starts, or starting where it ends, isn't in it): what snap reports for the frames it returns, in every case. */
  const held = (fa: number, fb: number) => words.filter((w) => w.end > T(fa) + TOL && w.start < soundEnd(fa, fb) - TOL);
  /** The end frame fb moved later by whole frames until the sound a cut delivers carries words i0 to i1, never into
   *  the word after (part of it would be heard) nor past the picture's end. */
  const fitEnd = (fa: number, fb: number, i0: number, i1: number) => {
    const need = Math.max(...words.slice(i0, i1 + 1).map((w) => w.end)), next = i1 + 1 < n ? words[i1 + 1].start : Infinity;
    let f = fb;
    while (soundEnd(fa, f) < need - TOL && f < nFrames && soundEnd(fa, f + 1) <= next + TOL) f++;
    return f;
  };
  const sentencesOf = (ws: Word[]) => (ws.length ? ws.filter((w) => w.sent).length + (ws[ws.length - 1].sent ? 0 : 1) : 0);

  // a dub's words against the range as given: the short's picture is cut on one range for every version, so a dub's
  // sentence its edges cut is reported, and the edges stay
  if (dub) {
    const fa = Math.round(given.from * F), fb = Math.min(Math.round(given.to * F), nFrames);
    if (!(fb > fa)) fail(`--from ${fix(given.from)} --to ${fix(given.to)}: no frame between them (the video ends at ${fix(end)} s, ${endFrom})`);
    const ta = T(fa), tb = T(fb);
    const sents: { i0: number; i1: number }[] = [];
    for (let i = 0, s = 0; i < n; i++) if (words[i].sent || i === n - 1) { sents.push({ i0: s, i1: i }); s = i + 1; }
    const cuts = (['from', 'to'] as const).flatMap((edge) => {
      const t = edge === 'from' ? ta : tb;
      const s = sents.find((x) => words[x.i0].start < t - TOL && words[x.i1].end > t + TOL);
      if (!s) return [];
      const w = words.slice(s.i0, s.i1 + 1).find((x) => x.start < t - TOL && x.end > t + TOL);
      return [{ edge, at: t, sentence: say(words.slice(s.i0, s.i1 + 1)), start: words[s.i0].start, end: words[s.i1].end, word: w ? w.w : null }];
    });
    const heard = words.filter((w) => w.end > ta + TOL && w.start < tb - TOL);
    if (cuts.length) {
      const cf = cuts.find((c) => c.edge === 'from'), ct = cuts.find((c) => c.edge === 'to');
      notes.push(`the short's picture is cut on one range for every version. To keep the ${dub} dub's sentences whole, a range that suits both voices: snap --video ${video} --from ${cf ? cf.start : ta} --to ${ct ? ct.end : tb} (without --lang), then this check on what it proposes; or no ${dub}-dub version of this short`);
    }
    const res = { fps: rateText, source, given, kept: true, range: range(fa, fb), from: at(fa), to: at(fb), frames: fb - fa, seconds: t4(tb - ta),
      captions: captionsOf(fa, fb), text: say(heard), words: heard.length, cuts, notes };
    if (opts.has('json')) { console.log(JSON.stringify(res, null, 2)); return; }
    console.log(`snap: ${source}, ${rateText} fps`);
    console.log(`  kept      ${res.from} s to ${res.to} s (${(tb - ta).toFixed(2)} s, ${framesSay(fa, fb)}): the range as given, the one every version of the short is cut on${captionsSay(fa, fb)}`);
    for (const c of cuts) console.log(`  ${c.edge.padEnd(4)} ${c.at}: cuts the ${dub} dub's sentence "${quote(c.sentence)}" (${fix(c.start, 2)}-${fix(c.end, 2)} s)${c.word ? `, inside the word "${c.word}"` : ''}`);
    if (!cuts.length) console.log(`  neither edge cuts a sentence of the ${dub} dub`);
    console.log(`  the dub's words inside (${heard.length}):`);
    console.log(`    ${res.text || '(none)'}`);
    for (const x of notes) console.log(`  note: ${x}`);
    return;
  }

  // (what a cut of frames from fa, its sound to S, delivers of a word: the part inside that sound, null where none;
  // "clipped" lists each word it holds only in part, or a passage's word it leaves out, by its time as spoken, with
  // that part, "heard". And a word the source plays in part (an edit, the picture's end, before 0 s): what is heard
  // of it and what is lost at each end, said. A passage's and a pause's alike, and the start of the next word a
  // touching end's frame takes in: a word a pause's frames caught, rounding outward, once had its text and no
  // "clipped", as did "w10", its first 7 ms in the frame after "w9.")
  const heardIn = (w: Word, fa: number, S: number) => { const from = Math.max(w.start, T(fa)), to = Math.min(w.end, S); return to > from + TOL ? { from, to } : null; };
  const playedInPart = (w: Word) => w.start > w.os + TOL || (w.was === undefined && w.end < w.oe - TOL);
  const clippedSaid = (ws: Word[], fa: number, S: number) => [...new Set(ws)].sort((x, y) => x.start - y.start)
    .map((w) => ({ w: w.w, start: w.os, end: w.oe, heard: ((h) => (h ? { from: t6(h.from), to: t6(h.to) } : null))(heardIn(w, fa, S)) }));
  const partNote = (w: Word, fa: number, S: number) => {
    const h = heardIn(w, fa, S);
    const src = { start: w.start - w.os, end: w.oe - w.end };
    const cutOff = { start: Math.max(0, Math.min(T(fa), w.end) - w.start), end: Math.max(0, w.end - Math.max(S, w.start, T(fa))) };
    const srcSays = { start: video ? 'before the video\'s audio plays it' : 'before 0 s, where the source starts', end: w.was !== undefined ? `past the picture's end (${fix(end)} s, ${endFrom})` : 'after the video\'s audio stops playing it' };
    const cutSays = { start: `before the cut starts (${at(fa)} s)`, end: `after the sound the cut delivers ends (${fix(S, 4)} s)` };
    const side = (which: 'first' | 'last', parts: [number, string][]) => {
      const p = parts.filter(([x]) => x > TOL);
      return !p.length ? '' : p.length === 1 ? `its ${which} ${fix(p[0][0])} s ${p[0][1]}` : `its ${which} ${fix(p[0][0] + p[1][0])} s: ${p.map(([x, why]) => `${fix(x)} s ${why}`).join(', ')}`;
    };
    const ends = [side('first', [[src.start, srcSays.start], [cutOff.start, cutSays.start]]), side('last', [[cutOff.end, cutSays.end], [src.end, srcSays.end]])].filter(Boolean);
    return h ? `"${w.w}" is heard in part, ${fix(h.to - h.from)} s of its ${fix(w.oe - w.os)} s (${fix(w.os)}-${fix(w.oe)} s as spoken, ${fix(h.from)}-${fix(h.to)} s heard): ${ends.join('; ')}`
      : `"${w.w}" isn't heard, none of its ${fix(w.oe - w.os)} s (${fix(w.os)}-${fix(w.oe)} s as spoken): ${ends.join('; ')}`;
  };
  const listed = (ws: Word[]) => { const s = ws.map((w) => `"${w.w}" (${fix(w.start)}-${fix(w.was ?? w.end)} s)`); return `${s.length > 1 ? `${s.slice(0, -1).join(', ')} and ${s[s.length - 1]}` : s[0]} ${s.length === 1 ? 'is' : 'are'} clipped`; };
  // (where the source ends, said only where known: words alone at a rate have no end, and "Infinity s" was said)
  const endsAt = Number.isFinite(end) ? `the source ends at ${fix(end)} s, ${endFrom}` : '';
  const lengthSaid = (secs: number) => (secs > 180 ? `${secs.toFixed(1)} s: over 3 minutes, YouTube doesn't count it as a Short and Instagram doesn't recommend it to new viewers`
    : secs > 60 ? `${secs.toFixed(1)} s: over a minute, a YouTube Short with any copyright claim (library or licensed music) is blocked everywhere` : '');

  // the words the stretch holds (one ending where it starts, or starting where it ends, to the microsecond, isn't in it)
  const first = words.findIndex((w) => w.end > given.from + TOL);
  let last = -1;
  for (let i = n - 1; i >= 0; i--) if (words[i].start < given.to - TOL) { last = i; break; }
  if (first < 0 || last < first) {
    // (no word between them: each edge rounds inward to a frame, inside the pause they lie in (from the last word
    // ending at or before --from to the first starting at or after --to; else the source's start and end), when the
    // pause holds a whole frame: 0.22 to 0.71 s at 30 fps between words ending at 0.215 and starting at 0.715 is
    // [7, 21), where [6, 22) took in the end of one and the start of the other; and when those frames hold part of
    // the stretch. Else (a pause with no whole frame, or a stretch inside one frame, the frame after it all the pause
    // offers) the frames that hold the stretch, outward, and the words they hold said; never frames that hold none
    // of it: 0.412 to 0.418 s, inside the frame at 0.4 s, was rounded to 0.4333-0.4667 s, after it)
    let lo = 0, hi = end;
    for (const w of words) { if (w.end <= given.from + TOL) lo = Math.max(lo, w.end); else if (w.start >= given.to - TOL) hi = Math.min(hi, w.start); }
    const pa = up(lo), pb = Math.min(down(hi), nFrames), holds = (fa: number, fb: number) => T(fa) < given.to - TOL && T(fb) > given.from + TOL;
    let fa = 0, fb = 0, inPause = pb - pa >= 1;
    if (inPause) { fa = clamp(up(given.from), pa, pb - 1); fb = clamp(down(given.to), fa + 1, pb); inPause = holds(fa, fb); }
    if (!inPause) { fa = down(given.from); fb = Math.min(up(given.to), nFrames); }
    if (!(fb > fa)) fail(`--from ${fix(given.from)} --to ${fix(given.to)}: no frame between them${endsAt ? ` (${endsAt})` : ''}`);
    if (!holds(fa, fb)) fail(`--from ${fix(given.from)} --to ${fix(given.to)}: no frame holds any of that stretch (the frames nearest are ${at(fa)} to ${at(fb)} s${endsAt ? `; ${endsAt}` : ''})`);
    whole(fa, fb);
    const got = held(fa, fb), S = soundEnd(fa, fb), k = words.findIndex((w) => w.start >= given.to - TOL), nk = k < 0 ? n : k;
    // (a word its frames catch, rounding outward, is clipped, with the part heard, and said, as a passage's is: "Cc."
    // at 0.3-0.405 s in the frame 0.4-0.4333 s that holds 0.412-0.418 s, 5 ms of it heard)
    const startCut = got.filter((w) => w.start < T(fa) - TOL), endCut = got.filter((w) => w.end > S + TOL), inPart = got.filter(playedInPart);
    const own: string[] = [];
    for (const w of inPart) own.push(partNote(w, fa, S));
    const one = (ws: Word[], a: string, b: string) => (ws.length === 1 ? a : b);
    if (startCut.length) own.push(`${listed(startCut)}: the cut starts at ${at(fa)} s, where the frame that holds --from ${fix(given.from)} starts, and ${one(startCut, 'it ends', 'they end')} inside that frame, before the stretch asked for`);
    if (endCut.length) own.push(`${listed(endCut)}: the sound a cut of this range delivers ends at ${fix(S, 4)} s (its ${count(fa, fb)} frame${count(fa, fb) === 1 ? '' : 's'} at ${rateText} fps from ${at(fa)} s), in the frame that holds --to ${fix(given.to)}, and ${one(endCut, 'it starts', 'they start')} there, after the stretch asked for`);
    const long = lengthSaid(T(fb) - T(fa));
    if (long) own.push(long);
    if (Number.isFinite(end) && fb >= nFrames && k < 0) own.push(`the end is the video's (${fix(end, 2)} s, from ${endFrom})`);
    // (its edges as a passage's are given: no word between them, the pause's words on each side, the word-free sound
    // the cut delivers there as the air on both, the word an edge of its sound falls in)
    const pw = words.reduce((x: Word | null, w) => (w.end <= given.from + TOL && (!x || w.end > x.end) ? w : x), null), nw = k < 0 ? null : words[k];
    const air = t6(Math.max(0, Math.min(S, hi) - Math.max(T(fa), lo)));
    const holding = (x: number) => words.filter((w) => w.start < x - TOL && w.end > x + TOL).sort((x2, y) => y.end - x2.end)[0] ?? null;
    const said = (w: Word | null) => (w ? { w: w.w, start: t6(w.start), end: t6(w.end) } : null);
    const ctx = { before: say(words.slice(Math.max(0, nk - 4), nk)), after: say(words.slice(nk, Math.min(n, nk + 5))), lastBefore: pw ? t4(pw.end) : null, firstAfter: nw ? t4(nw.start) : null, air };
    // (each side as known: the word there, else the source's start or end, else, with no end known (words alone), no
    // later timed word; "to Infinity s (the source ends)" was said)
    const pauseWhy = `no word is heard between --from ${fix(given.from)} and --to ${fix(given.to)}: they lie in a pause from ${fix(lo)} s (${pw ? `"${pw.w}" ends` : 'the source starts, no earlier timed word'})${nw ? ` to ${fix(hi)} s ("${nw.w}" starts)` : Number.isFinite(hi) ? ` to ${fix(hi)} s (the source ends, no later timed word)` : ', with no later timed word'}`;
    const edges = {
      from: { moved: Math.abs(at(fa) - given.from) > 0.5 / F, estimate: false, why: pauseWhy, ...ctx, inside: said(holding(T(fa))) },
      to: { moved: Math.abs(at(fb) - given.to) > 0.5 / F, estimate: false, why: pauseWhy, ...ctx, inside: said(holding(S)) },
    };
    const msg = inPause ? `no word is heard between ${fix(given.from)} s and ${fix(given.to)} s: the edges are on the frames inside that pause (${at(fa)} to ${at(fb)} s), no word in them`
      : pb - pa < 1 ? `no word is heard between ${fix(given.from)} s and ${fix(given.to)} s, and no whole frame lies in that pause (${fix(lo)}-${fix(hi)} s): the frames nearest (${at(fa)} to ${at(fb)} s) hold ${got.length ? `"${quote(say(got))}"` : 'no word'}`
      : `no word is heard between ${fix(given.from)} s and ${fix(given.to)} s, and no whole frame lies between them: the edges are on the frame${count(fa, fb) === 1 ? '' : 's'} that hold${count(fa, fb) === 1 ? 's' : ''} it (${at(fa)} to ${at(fb)} s), ${got.length ? `with "${quote(say(got))}"` : count(fa, fb) === 1 ? 'no word in it' : 'no word in them'}`;
    if (opts.has('json')) console.log(JSON.stringify({ fps: rateText, source, given, range: range(fa, fb), from: at(fa), to: at(fb), frames: count(fa, fb), seconds: t4(T(fb) - T(fa)),
      sound: { from: at(fa), to: S }, captions: captionsOf(fa, fb), clipped: clippedSaid([...startCut, ...got.filter((w) => (w.was ?? w.end) > S + TOL), ...inPart], fa, S),
      text: say(got), words: got.length, sentences: sentencesOf(got), edges, inward: null, notes: [...notes, ...own, msg] }, null, 2));
    else { console.log(`snap: ${msg} (${framesSay(fa, fb)})${captionsSay(fa, fb)}`); for (const x of [...notes, ...own]) console.log(`  note: ${x}`); }
    return;
  }
  const sentStart = (i: number) => { let k = i; while (k > 0 && !words[k - 1].sent) k--; return k; };
  const sentEnd = (i: number) => { let k = i; while (k < n - 1 && !words[k].sent) k++; return k; };

  /** Of the words before word i (by start), the one that ends last, -1 for none; of words 0 to i, likewise. */
  const endsLastBefore = (i: number) => { let p = i - 1; for (let k = 0; k < i - 1; k++) if (words[k].end > words[p].end) p = k; return p; };
  const endsLastTo = (i: number) => endsLastBefore(i + 1);
  /** The first frame of a passage that starts at word i: --pre before it, never before the end of the word before (or
   *  0), the one before it that ends last (words that overlap: the one just before can end first, and --pre once
   *  reached into another's end). Where that word ends after word i starts, word i is clipped there, said, as the end
   *  mirrors (endEdge). Only where the two touch, that word ending at or before word i starts with no frame boundary
   *  between them, the frame at or before word i, said (word i inside the one before once took that frame too: a cut
   *  wholly inside "Pre.", none of the stretch asked for). The first word has none before it: only the frame at or
   *  before it, never a note about another. */
  const startEdge = (i: number) => {
    const p = endsLastBefore(i);
    const w = words[i], lo = i > 0 ? words[p].end : 0;
    let f = Math.max(down(Math.max(w.start - pre, lo, 0)), up(lo));
    let touch = '';
    if (f > down(w.start) && lo <= w.start + TOL) {
      f = down(w.start);
      if (i > 0) touch = `"${words[p].w}" runs into "${w.w}" with no frame between them: the cut falls on the frame before "${w.w}", which may clip the end of "${words[p].w}"`;
    }
    return { f, touch };
  };
  /** The end frame (the first one after it) of a passage that ends with word i: --post after the word up to it that
   *  ends last (words that overlap: "Long" at 0.1-0.8 s over "end." at 0.2-0.4 s, --post 0.15 once counted from
   *  "end." and stopped at 0.8 s), not into the word after (or past the end). The last word has none after it: only
   *  the frame at or after it. The next word's start is a limit no advance passes: word i's own frame and an earlier
   *  word that ends later are carried to it, never past it (fitEnd likewise), and each word that ends later is
   *  clipped there, said ("Long" with "Oh." at 0.5 s and "Later." at 0.7-0.9 s after it once took the end to 0.8 s,
   *  all of "Oh." and half of "Later." in its captions; "end." at 0.2-0.52 s, word i, then to 0.5333 s and "Oh."
   *  in them). Only where the passage's words touch the next, the latest end at or before its start with no frame
   *  boundary between them, the frame after that end, said (a word that merely started in the frame the next starts
   *  in once took it too, running on to 0.8 s: "Oh." and "Later." in a cut of a stretch they lie after). */
  const endEdge = (i: number) => {
    const wi = words[i], w = words[endsLastTo(i)], nx = i < n - 1 ? words[i + 1] : null, hi = Math.min(nx ? nx.start : Infinity, end);
    const touches = !!nx && w.end <= nx.start + TOL && up(w.end) > down(nx.start);
    const limit = !nx ? Infinity : touches ? up(w.end) : down(nx.start);
    let f = Math.min(up(Math.min(w.end + post, hi)), down(hi));
    if (f < up(wi.end)) f = Math.max(f, Math.min(up(wi.end), limit));
    if (f < up(w.end)) f = Math.max(f, Math.min(up(w.end), limit));
    const touch = touches && f > down(nx!.start) ? `"${w.w}" runs into "${nx!.w}" with no frame between them: the cut falls on the frame after "${w.w}", which may clip the start of "${nx!.w}"` : '';
    return { f: Math.min(f, nFrames), touch };
  };

  // (each edge's air: the word-free sound a cut of the range delivers there, never below 0. Before the first word,
  // from the later of its first frame and the end of the word before that ends last; after the word up to the last
  // that ends last, to the earlier of where its sound ends (heardTo) and the next word's start. Where an edge of the
  // sound falls inside a word, that word said instead.
  // --pre 0.3 before "Cc." at 0.7 s, "Aa" ending at 0.6 s over "bb." at 0.2-0.4 s, the word just before, once said
  // 0.3 s and 0.40 s; the cut has 0.1 s. A cut whose sound ends at 0.1833 s, before "Beep." at 0.187-0.197 s ends, was
  // said to leave 0.003 s after it, its picture's end; "Early." running into the frame a cut starts on, 0.021 s.
  // Only inside the sound, [T(fa), S]: a first word it never reaches has no air before it, 0 (37 ms once, of a cut
  // whose sound ends before "Beep." starts). The word an edge of the sound falls in is the one whose span holds it,
  // strictly, of all of them, else none; at the end one of the passage's own first, clipped (the word before the
  // first or after the last once stood for it, named where the edge lay in another word or in silence))
  const airOf = (fa: number, fb: number, i0: number, i1: number) => {
    const p = endsLastBefore(i0), q = endsLastTo(i1), S = soundEnd(fa, fb), nx = i1 < n - 1 ? words[i1 + 1] : null, Ws = words[i0].start;
    const free = { from: Ws < S - TOL ? Math.max(0, Ws - Math.max(T(fa), p >= 0 ? words[p].end : -Infinity)) : 0, to: Math.max(0, Math.min(S, nx ? nx.start : Infinity) - words[q].end) };
    const holding = (x: number) => words.map((w, k) => ({ w, k })).filter(({ w }) => w.start < x - TOL && w.end > x + TOL);
    const atEnd = holding(S), own = atEnd.filter(({ k }) => k <= i1).sort((x, y) => y.w.end - x.w.end);
    const inside = { from: holding(T(fa)).sort((x, y) => y.w.end - x.w.end)[0]?.w ?? null, to: (own[0] ?? atEnd[0])?.w ?? null };
    return { p, q, S, nx, free, inside };
  };

  // the start: a sentence the given --from cuts, or a word, is taken whole
  const sA = sentStart(first);
  const fromCutsWord = words[first].start < given.from - TOL;
  const fromInside = sA < first;
  const startWord = sA;
  // the end: likewise, to the end of the sentence --to cuts
  const sB = sentEnd(last);
  const toCutsWord = words[last].end > given.to + TOL;
  const toInside = sB > last;
  const endWord = sB;
  const a = startEdge(startWord), b0 = endEdge(endWord), b = { ...b0, f: fitEnd(a.f, b0.f, startWord, endWord) };
  if (!(b.f > a.f) && words[startWord].start < end - TOL) {
    const pw = endsLastBefore(startWord), nw = endWord < n - 1 ? words[endWord + 1] : null;
    fail(`--from ${fix(given.from)} --to ${fix(given.to)}: no frame holds "${say(words.slice(startWord, endWord + 1))}" (${fix(words[startWord].start, 2)}-${fix(Math.max(...words.slice(startWord, endWord + 1).map((w) => w.end)), 2)} s) without part of the words around it${pw >= 0 ? `: "${words[pw].w}" ends at ${fix(words[pw].end, 2)} s` : ''}${nw ? `${pw >= 0 ? ',' : ':'} "${nw.w}" starts at ${fix(nw.start, 2)} s` : ''}. A wider --from and --to takes their sentences in`);
  }
  if (!(b.f > a.f)) fail(`--from ${fix(given.from)} --to ${fix(given.to)}: the passage's words lie past the source's end (${fix(end)} s, ${endFrom}): no frame holds them`);
  // (a cut that holds none of the stretch asked for, its frames all before or after it, is refused, never offered: the
  // words around a passage that overlap it can leave it frames only outside a stretch that falls between them)
  if (!(T(a.f) < given.to - TOL && T(b.f) > given.from + TOL)) {
    const pw = endsLastBefore(startWord), nw = endWord < n - 1 ? words[endWord + 1] : null;
    fail(`--from ${fix(given.from)} --to ${fix(given.to)}: the frames that hold "${say(words.slice(startWord, endWord + 1))}" free of the words around it, ${at(a.f)} s to ${at(b.f)} s, hold none of that stretch${pw >= 0 ? `: "${words[pw].w}" ends at ${fix(words[pw].end, 2)} s` : ''}${nw ? `${pw >= 0 ? ',' : ':'} "${nw.w}" starts at ${fix(nw.start, 2)} s` : ''}. A wider --from and --to takes their sentences in`);
  }
  whole(a.f, b.f);
  if (a.touch) notes.push(a.touch);
  if (b.touch) notes.push(b.touch);
  // (the sound a cut delivers (deliveredSound) carrying every word asked for: the end later by whole frames where it
  // can be, else each word it can't carry said, clipped)
  const heardTo = soundEnd(a.f, b.f), moved = b.f - b0.f;
  // (one the picture's end cut is clipped too, by its own end (was): its note says so already, unless the sound
  // ends before the picture's)
  const unheard = words.slice(startWord, endWord + 1).filter((w) => (w.was ?? w.end) > heardTo + TOL);
  // (moved as far as it can go and still short: the note says so, never that it carries the word it clips)
  const stillShort = unheard.some((w) => w.end > heardTo + TOL);
  if (moved) notes.push(`the end is ${moved} frame${moved === 1 ? '' : 's'} later than its words alone ask, at ${at(b.f)} s: a cut's sound runs from its first frame for its frames at ${rateText} fps, to ${fix(heardTo, 4)} s here, shorter than the source's frames were timed, ${stillShort ? 'as far as it can go' : `and so carries "${words[endWord].w}"`}`);
  // (a word the source plays in part, shorter than spoken: the video's audio cuts it (a segment's edge, the video's
  // end), or it starts before 0 s; said, what is heard of it (the part inside the sound the cut delivers) and what is
  // lost at each end, and in "clipped" by its time as spoken, with the part heard. A segment playing 0.1 s of
  // "Final." once passed for all of it; "Example." at -0.2-1.1 s on a 1 s picture was said heard for 1.1 s, all its
  // loss at its start, though the sound is 0-1 s. Each loss said apart, what the source never plays and what the
  // cut's own edges leave out; none heard, null: "cc." at 0.3-0.6 s, played from 0.4 s, in a cut from 0.6333 s, was
  // said heard from 0.6333 to 0.6 s, its first 0.333 s before the video's audio plays it. Every clipped word has its
  // heard part in JSON, null where none: one the cut's edge left out wholly once had none at all)
  const inPart = words.slice(startWord, endWord + 1).filter(playedInPart);
  for (const w of inPart) notes.push(partNote(w, a.f, heardTo));
  // (each edge's clipped words in one note, with what holds that edge: the word before, that ends after the first
  // starts; the next word's start; the picture's end. "Long" and "end." both past "Oh." once had a note for "Long"
  // alone, that said the cut stopped short of "Oh.", while it took in part of it)
  const startCut = words.slice(startWord, endWord + 1).filter((w) => w.start < T(a.f) - TOL), pA = endsLastBefore(startWord);
  if (startCut.length && pA >= 0) notes.push(`${listed(startCut)}: the cut starts at ${at(a.f)} s, and it can't start earlier without taking in part of "${words[pA].w}" (it ends at ${fix(words[pA].end, 4)} s)`);
  const endCut = unheard.filter((w) => w.end > heardTo + TOL), nB = endWord < n - 1 ? words[endWord + 1] : null;
  if (endCut.length) notes.push(`${listed(endCut)}: the sound a cut of this range delivers ends at ${fix(heardTo, 4)} s (its ${count(a.f, b.f)} frame${count(a.f, b.f) === 1 ? '' : 's'} at ${rateText} fps from ${at(a.f)} s), and it can't end later without ${b.f >= nFrames || !nB ? 'going past the picture\'s end' : `taking in ${heardTo > nB.start + TOL ? 'more' : 'part'} of "${nB.w}"`}`);
  // (words spread over a caption's cue: an edge inside a cue rests on an estimated word time)
  const estimate = { from: !!cues && !words[startWord].first, to: !!cues && !words[endWord].last };
  if (estimate.from) {
    let k = startWord;
    while (k > 0 && !words[k].first) k--;
    notes.push(`the start is inside a caption cue (it starts at ${fix(words[k].start, 2)} s, in ${cues}): a word's time there is the cue's time shared by length, so this edge is an estimate. Look at the frames there (sheet), or time the words on the voice (soundtrack's align.py)`);
  }
  if (estimate.to) {
    let k = endWord;
    while (k < n - 1 && !words[k].last) k++;
    notes.push(`the end is inside a caption cue (it ends at ${fix(words[k].end, 2)} s, in ${cues}): a word's time there is the cue's time shared by length, so this edge is an estimate. Look at the frames there (sheet), or time the words on the voice (soundtrack's align.py)`);
  }
  // the edges inside the given stretch instead: the sentences as spoken (sid, before the picture's end or an edit left
  // a word out or cut one) wholly inside it, every word of each heard once, whole (as long as spoken: not cut by an
  // edit or the picture's end), from --from to --to, chosen before they are fitted to frames; offered when they are
  // one run as played, no word of another sentence in their time, their words played in the order spoken, one after
  // another (id), and the passage holds more; else none. A sentence either edge cuts, "Start." at 0.1-0.4 s from
  // 0.25, once came in; so did "Long." 0.7-1.0 s between two that qualified, "Next" with its "end." past the
  // picture's end, "Final." the video's audio plays 0.1 s of, and "go. Don't" for "Don't go." an edit played in turn
  let inward: { from: number; to: number; captions: { from: number; to: number }; text: string; air: { from: number; to: number } } | null = null;
  const playedWhole = (w: Word) => w.was === undefined && w.start <= w.os + TOL && w.end >= w.oe - TOL;
  const spoken = new Map<number, Word[]>();
  for (const w of words) (spoken.get(w.sid) ?? spoken.set(w.sid, []).get(w.sid)!).push(w);
  const within = new Set([...spoken].filter(([, ws]) => ws.length === ws[0].sn && new Set(ws.map((w) => w.id)).size === ws.length
    && ws.every((w) => playedWhole(w) && w.start >= given.from - TOL && w.end <= given.to + TOL)).map(([sid]) => sid));
  const runOf = words.flatMap((w, i) => (within.has(w.sid) ? [i] : []));
  if (runOf.length) {
    const i0 = runOf[0], i1 = runOf[runOf.length - 1], mine = words.slice(i0, i1 + 1);
    const lo = Math.min(...mine.map((w) => w.start)), hi = Math.max(...mine.map((w) => w.end));
    const inOrder = mine.every((w, k) => k === 0 || w.id === mine[k - 1].id + 1);
    const alone = runOf.length === i1 - i0 + 1 && inOrder && words.every((w) => within.has(w.sid) || !(w.end > lo + TOL && w.start < hi - TOL));
    if (alone && words.slice(startWord, endWord + 1).some((w) => !within.has(w.sid))) {
      const ia = startEdge(i0), ib = { f: fitEnd(ia.f, endEdge(i1).f, i0, i1) };
      // (only a range that holds a whole frame at the cut's rate, one snap would refuse isn't offered; and only one
      // whose cut's sound, its first frame to where that sound ends, holds its sentences and nothing else, each word
      // wholly inside: the next word kept its end from moving, and the frame offered for "Beep." at 0.187-0.197 s,
      // 0.15-0.2 s, played to 0.1833 s, silent, its text empty; "hello." ending at 0.170 s, no frame between it and
      // "Beep.", put its last 20 ms first in a range offered as "its whole sentences only")
      const heard = ib.f > ia.f && count(ia.f, ib.f) >= 1 ? held(ia.f, ib.f) : [], want = words.slice(i0, i1 + 1);
      const only = heard.length === want.length && want.every((w) => heard.includes(w) && w.start >= T(ia.f) - TOL && (w.was ?? w.end) <= soundEnd(ia.f, ib.f) + TOL);
      if (only) { const ai = airOf(ia.f, ib.f, i0, i1).free; inward = { from: at(ia.f), to: at(ib.f), captions: captionsOf(ia.f, ib.f), text: say(heard), air: { from: t6(ai.from), to: t6(ai.to) } }; }
    }
  }
  // (the words reported are the words its frames hold, always: a cut that falls inside the word before or after, no
  // frame between them, holds part of it, and says so)
  const chosen = words.slice(startWord, endWord + 1), passage = held(a.f, b.f);
  const extra = passage.filter((w) => !chosen.includes(w));
  if (extra.length) notes.push(`its frames (${at(a.f)} to ${at(b.f)} s) also hold part of ${extra.map((w) => `"${w.w}" (${fix(w.start, 2)}-${fix(w.end, 2)} s)`).join(' and ')}, so the text says ${extra.length === 1 ? 'it' : 'them'} too`);
  const sentences = sentencesOf(passage);
  const frames = count(a.f, b.f);
  const secs = T(b.f) - T(a.f);
  if (lengthSaid(secs)) notes.push(lengthSaid(secs));
  if (Number.isFinite(end) && b.f >= nFrames && endWord === n - 1) notes.push(`the end is the video's (${fix(end, 2)} s, from ${endFrom})`);
  const why = (side: 'from' | 'to') => {
    if (side === 'from') {
      if (fromCutsWord) return `--from ${fix(given.from)} cuts the word "${words[first].w}" (${fix(words[first].start, 2)}-${fix(words[first].end, 2)} s)${fromInside ? `, inside a sentence that starts at ${fix(words[sA].start, 2)} s` : ''}`;
      if (fromInside) return `--from ${fix(given.from)} starts inside a sentence; it starts at ${fix(words[sA].start, 2)} s`;
      return `--from ${fix(given.from)} is before a sentence's start (${fix(words[first].start, 2)} s)`;
    }
    if (toCutsWord) return `--to ${fix(given.to)} cuts the word "${words[last].w}" (${fix(words[last].start, 2)}-${fix(words[last].end, 2)} s)${toInside ? `, inside a sentence that ends at ${fix(words[sB].end, 2)} s` : ''}`;
    if (toInside) return `--to ${fix(given.to)} ends inside a sentence; it ends at ${fix(words[sB].end, 2)} s`;
    return `--to ${fix(given.to)} is after a sentence's end (${fix(words[last].end, 2)} s)`;
  };
  const before = (i: number) => words.slice(Math.max(0, i - 4), i);
  const after = (i: number) => words.slice(i, Math.min(n, i + 5));
  const A = airOf(a.f, b.f, startWord, endWord), pB = A.p, qB = A.q;
  const insideSaid = (w: Word | null) => (w ? { w: w.w, start: t6(w.start), end: t6(w.end) } : null);
  const edgeWords = (i: number, side: 'from' | 'to') => side === 'from'
    ? { before: say(before(i)), after: say(after(i)), lastBefore: pB >= 0 ? t4(words[pB].end) : null, firstAfter: t4(words[i].start), air: t6(A.free.from), inside: insideSaid(A.inside.from) }
    : { before: say(before(i + 1)), after: say(after(i + 1)), lastBefore: t4(words[qB].end), firstAfter: i < n - 1 ? t4(words[i + 1].start) : null, air: t6(A.free.to), inside: insideSaid(A.inside.to) };
  const result = {
    fps: rateText, source, given,
    range: range(a.f, b.f), from: at(a.f), to: at(b.f), frames, seconds: t4(secs),
    sound: { from: at(a.f), to: heardTo }, captions: captionsOf(a.f, b.f),
    clipped: clippedSaid([...startCut, ...unheard, ...inPart, ...extra.filter((w) => w.start < T(a.f) - TOL || (w.was ?? w.end) > heardTo + TOL || playedInPart(w))], a.f, heardTo),
    text: say(passage), words: passage.length, sentences,
    edges: {
      from: { moved: Math.abs(at(a.f) - given.from) > 0.5 / F, estimate: estimate.from, why: why('from'), ...edgeWords(startWord, 'from') },
      to: { moved: Math.abs(at(b.f) - given.to) > 0.5 / F, estimate: estimate.to, why: why('to'), ...edgeWords(endWord, 'to') },
    },
    inward, notes,
  };
  if (opts.has('json')) { console.log(JSON.stringify(result, null, 2)); return; }
  console.log(`snap: ${source}, ${rateText} fps`);
  console.log(`  given     ${fix(given.from)} s to ${fix(given.to)} s (${(given.to - given.from).toFixed(2)} s)`);
  console.log(`  proposed  ${result.from} s to ${result.to} s (${secs.toFixed(2)} s, ${framesSay(a.f, b.f)})${captionsSay(a.f, b.f)}`);
  const ef = result.edges.from, et = result.edges.to;
  // (the air said is the cut's, and what bounds it, named: what --pre or --post asked said only where it gives less,
  // and then only what held it back. "Long" at 0.1-0.8 s, the last word, its cut stopped at 0.8 s, once blamed the
  // source's end at 1 s; with --fps alone the shortfall went unsaid)
  const lessThan = (x: number, asked: number) => x < asked - TOL;
  const secs4 = (x: number) => +x.toFixed(4);
  const span = (w: Word) => `"${w.w}" (${fix(w.start, 2)}-${fix(w.end, 2)} s)`;
  const reached = words[startWord].start < A.S - TOL;
  const leadIn = !reached ? `its sound ends at ${fix(A.S, 4)} s, before its first word starts`
    : A.inside.from ? `it starts inside ${span(A.inside.from)}${A.free.from > TOL ? `, then ${secs4(A.free.from)} s before its first word` : ''}`
    : A.free.from > TOL ? `${secs4(A.free.from)} s before its first word` : 'at its first word';
  const leadWhy = !reached || A.inside.from ? ''
    : pB >= 0 ? ` (the word before, "${words[pB].w}", ends at ${fix(words[pB].end, 2)} s${lessThan(A.free.from, pre) ? `${T(a.f) > words[pB].end + TOL ? `, the first frame after it at ${at(a.f)} s` : ''}: not the ${pre} s --pre asks` : ''})`
    : lessThan(A.free.from, pre) ? ` (the source starts at 0 s: not the ${pre} s --pre asks)` : '';
  console.log(`  from ${result.from}: ${ef.why}; ${leadIn}${leadWhy}${ef.estimate ? ' (an estimate: inside a cue)' : ''}`);
  console.log(`      ${startWord > 4 ? "… " : ""}${quote(ef.before, 50)} | ${quote(ef.after, 50)}${startWord + 5 < n ? " …" : ""}`);
  const We = words[qB].end, nx = A.nx, endShort = We > A.S + TOL, theirs = !!A.inside.to && A.inside.to !== words[qB];
  const tail = endShort ? `the cut's sound ends ${secs4(We - A.S)} s before its last word ends${theirs ? `, inside ${span(A.inside.to!)}` : ''}`
    : A.inside.to ? `${A.free.to > TOL ? `${secs4(A.free.to)} s after its last word, then ` : ''}it ends inside ${span(A.inside.to)}`
    : A.free.to > TOL ? `${secs4(A.free.to)} s after its last word` : 'at its last word';
  // (what held the tail back, only what did: the picture's end frame short of --post after the last word, held by the
  // next word or the source's end, or by the frames there; the sound the cut delivers ending before that frame does)
  const bounds: string[] = [];
  if (!A.inside.to && !endShort && lessThan(A.free.to, post)) {
    if (T(b.f) < We + post - TOL) {
      // (the frame after it would take in part of the next word, or pass the source's end)
      const byEnd = b.f >= nFrames || T(b.f + 1) > end + TOL, byNext = !!nx && T(b.f + 1) > nx.start + TOL && nx.start <= end;
      bounds.push(byNext ? `the next word, "${nx!.w}", starts at ${fix(nx!.start, 2)} s` : byEnd ? `the source ends at ${fix(end, 2)} s` : `the frames there end it at ${at(b.f)} s`);
    }
    if (A.S < T(b.f) - TOL) bounds.push(`the sound the cut delivers ends at ${fix(A.S, 4)} s, before its last frame does at ${at(b.f)} s`);
  }
  const tailWhy = bounds.length ? ` (${bounds.join('; ')}: not the ${post} s --post asks)` : !A.inside.to && !endShort && nx ? ` (the next word, "${nx.w}", starts at ${fix(nx.start, 2)} s)` : '';
  console.log(`  to   ${result.to}: ${et.why}; ${tail}${tailWhy}${et.estimate ? ' (an estimate: inside a cue)' : ''}`);
  console.log(`      ${endWord + 1 > 4 ? "… " : ""}${quote(et.before, 50)} | ${et.after ? quote(et.after, 50) : "(the end of the words)"}${endWord + 6 < n ? " …" : ""}`);
  if (inward) console.log(`  or inside the given stretch: ${inward.from} s to ${inward.to} s (${(inward.to - inward.from).toFixed(2)} s), its whole sentences only${inward.captions.to === inward.to ? ', the captions\' edges too' : `; the captions' edges ${inward.captions.from} s to ${inward.captions.to} s`}`);
  console.log(`  text (${passage.length} words, ${sentences} sentence${sentences === 1 ? '' : 's'}):`);
  console.log(`    ${result.text}`);
  for (const x of notes) console.log(`  note: ${x}`);
}

// ---------------------------------------------------------------------------------------------------------------
// SubRip

/** A cue: its times in seconds and, as written, in whole milliseconds (`ms`: its start and end), its lines as
 *  written, `name` (its number as the file gives it, else its place, and its timing line), and `vtt`, from a WebVTT
 *  (whose tags and entities differ: tagsOf, webText). */
type Cue = { start: number; end: number; ms: [number, number]; lines: string[]; name: string; vtt: boolean };
/** A timing line's time in whole milliseconds, as SubRip and WebVTT write it (00:00:00,145 is 145, never the
 *  0.14499999999999999 s a sum of seconds makes). */
function srtTime(s: string): number | undefined {
  const m = /^(?:(\d+):)?(\d{1,2}):(\d{2})[,.](\d{1,3})$/.exec(s.trim());
  if (!m) return undefined;
  return (((m[1] ? +m[1] : 0) * 60 + +m[2]) * 60 + +m[3]) * 1000 + +m[4].padEnd(3, '0');
}
/** An SRT's (or a WebVTT's) cues in order. One whose end isn't after its start, or that starts before the cue before
 *  it, is refused (exit 1), named, before anything is written: a clipped translation once wrote a cue from 0.217 to
 *  0.150 s, and captions silently kept the cues around it. */
function parseSrt(file: string): Cue[] {
  const cues: Cue[] = [];
  let count = 0, before = '';
  const text = readText(file), vtt = /^WEBVTT(?:[ \t]|$)/.test(text.split('\n', 1)[0]);
  for (const block of text.split(/\n[ \t]*\n/)) {
    const ls = block.split('\n').map((l) => l.trimEnd());
    const k = ls.findIndex((l) => l.includes('-->'));
    if (k < 0) continue;
    count++;
    const m = /^\s*(\S+)\s*-->\s*(\S+)/.exec(ls[k]);
    const a = m ? srtTime(m[1]) : undefined, b = m ? srtTime(m[2]) : undefined;
    if (a === undefined || b === undefined) fail(`${rel(file)}: a timing line SubRip can't read: "${ls[k].trim()}" (00:00:01,000 --> 00:00:03,500)`);
    // (the cue as the file numbers it, else its place in it)
    const name = `cue ${/^\d+$/.test(ls[k - 1]?.trim() ?? '') ? ls[k - 1].trim() : count} (${ls[k].trim()})`;
    if (!(b > a)) broke(`${rel(file)}: ${name} ends ${b < a ? 'before it starts' : 'where it starts'}: nothing is written. Make the subtitles again (a translation clipped to a short stretch can do this), or fix that cue`);
    const prev = cues[cues.length - 1];
    if (prev && a < prev.ms[0]) broke(`${rel(file)}: ${name} starts before the cue before it (${before}): out of order, nothing is written. Make the subtitles again, or put the cues in order`);
    const lines = ls.slice(k + 1).filter((l) => l.trim() !== '');
    if (lines.length) { cues.push({ start: a / 1000, end: b / 1000, ms: [a, b], lines, name, vtt }); before = name; }
  }
  return cues;
}
// (a language written without spaces: two of its lines join with nothing between them)
const CJK = /[\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\u3000-\u303f\uff00-\uffef]/u;
/** A cue line's tags, which aren't its text: in an SRT, SubRip's formatting tags only (<b> <i> <u> <s>, <font ...>
 *  and their closing forms, any case), so any other < or > is text (every <...> left out once made x < 3 and y > 0
 *  "x  0"); in a WebVTT, every tag (it writes a literal < as &lt;: webText). */
const tagsOf = (vtt: boolean) => (vtt ? /<[^>]*>/g : /<\/?[bius]>|<font\b[^>]*>|<\/font\s*>/gi);
const ENTITY: Record<string, string> = { lt: '<', gt: '>', amp: '&', nbsp: '\u00a0', lrm: '\u200e', rlm: '\u200f' };
/** A WebVTT line's entities as the characters they stand for (&lt; is <), once its tags are read; an SRT's as written. */
const webText = (l: string, vtt: boolean) => (vtt ? l.replace(/&(lt|gt|amp|nbsp|lrm|rlm);/g, (_, e) => ENTITY[e]) : l);
/** A cue line's text: its tags (tagsOf) and an SSA override an SRT carries ({\an8}) left out. */
const plain = (l: string, vtt = false) => webText(l.replace(tagsOf(vtt), '').replace(/\{\\[^}]*\}/g, ''), vtt).trim();
function joinLines(lines: string[], vtt = false): string {
  return lines.map((l) => plain(l, vtt)).filter(Boolean).reduce((s, l) => !s ? l : s + (CJK.test(s.slice(-1)) && CJK.test(l[0]) ? '' : ' ') + l, '');
}

// ---------------------------------------------------------------------------------------------------------------
// words

function words() {
  const srt = inputPath(positional[0], 'the caption file: words <file.srt> --out <words.json>');
  const out = outPath('words.json');
  const cues = parseSrt(srt);
  if (!cues.length) fail(`${rel(srt)}: no cues`);
  const seg = new Intl.Segmenter(undefined, { granularity: 'word' });
  const lines = cues.map((c) => {
    const text = joinLines(c.lines, c.vtt);
    // (a run with no spaces, as Japanese and Chinese are written: its words, a mark kept on the word before it)
    const toks: string[] = [];
    for (const t of text.split(/\s+/).filter(Boolean)) {
      if (!CJK.test(t) || graphemes(t).length <= 4) { toks.push(t); continue; }
      for (const s of seg.segment(t)) {
        if (!s.segment.trim()) continue;
        if (!s.isWordLike && toks.length && CJK.test(t)) toks[toks.length - 1] += s.segment;
        else toks.push(s.segment);
      }
    }
    const len = toks.map((t) => graphemes(t).length);
    const total = len.reduce((x, y) => x + y, 0) + Math.max(0, toks.length - 1); // (a space's share between words)
    let acc = 0;
    const ws = toks.map((w, i) => {
      const s = c.start + (c.end - c.start) * acc / total;
      acc += len[i];
      const e = c.start + (c.end - c.start) * acc / total;
      acc += 1;
      return { w, start: +s.toFixed(3), end: +e.toFixed(3) };
    });
    return { text, words: ws };
  });
  // (marked as made from cues, so snap says when an edge rests on a word's estimated time)
  const doc = { source: { kind: 'captions', tool: 'audara-studio shorts/scripts/shorts.ts words', file: rel(srt), note: 'Each cue is a line; its words are spread over its time by their length: a cue\'s start and end are exact, a word\'s times inside it are estimates.' }, lines };
  // (written to a new file of its own, then put in place: a hard link at --out to the original's timed words once took
  // this file's in place of theirs)
  writeNew(out, JSON.stringify(doc, null, 2) + '\n');
  const n = lines.reduce((x, l) => x + l.words.length, 0);
  console.log(`${rel(out)}: ${lines.length} lines (one a cue), ${n} words, ${fix(cues[0].start, 2)} to ${fix(cues[cues.length - 1].end, 2)} s, from ${rel(srt)}`);
  console.log('  each cue\'s words are spread over its time by their length: a cue\'s edges are exact, a word\'s are estimates (align.py song <media> --lyrics <text> times them on the voice)');
}

// ---------------------------------------------------------------------------------------------------------------
// shots

function shots() {
  const src = inputPath(positional[0], 'the media: shots <media> --out <dir>');
  const dir = path.resolve(ROOT, opt('out') ?? fail('needs --out <dir> (shots.json and the contact sheets go there)'));
  keepOriginal(dir, `--out ${opt('out')}`, true);
  const folders = () => checkFolders(dir, (d) => (d === dir ? `--out ${opt('out')}` : `the folder ${rel(d)}, which --out ${opt('out')} would make,`));
  folders();
  // (a file where its folder goes, or a folder where its file goes: refused before anything is read or written)
  if (existsSync(dir) && !isDir(dir)) fail(`--out ${opt('out')} is a file: shots writes a folder (shots.json and its contact sheets)`);
  const folderAt = (f: string) => { if (isDir(f)) fail(`--out ${opt('out')}: ${rel(f)} is a folder, where shots writes that file: move it, or another --out`); };
  folderAt(path.join(dir, 'shots.json'));
  const m = media(src, true, true);
  const from = seconds('from') ?? 0, to = Math.min(seconds('to') ?? m.vdur, m.vdur);
  if (from >= m.vdur) fail(`--from ${from}: past the media's end (${m.vdur.toFixed(2)} s)`);
  if (!(to > from)) fail(`--from ${from} --to ${to}: an empty stretch (the media is ${m.vdur.toFixed(2)} s)`);
  const th = numOpt('threshold', 0.3, (x) => x > 0 && x < 1, 'a scene score between 0 and 1 (0.3 to 0.5 is the usual range)');
  // (the stretch as cut takes it: the frame nearest --from is 0 s, a variable rate made constant, so shots.json's
  // times are the plan's)
  let st = framesOf(m, from, to);
  const { a, total, R } = st;
  if (total < 1) fail(`--from ${from} --to ${to}: no whole frame between them`);
  st = decodedFrom(m, st);
  const F = R.fps, dur = total / F, b = a + dur;
  // (the picture media() read, by its index: left to ffmpeg, a second, larger one was read)
  const head = [...seekArgs(st.seek), '-t', st.span.toFixed(6), '-i', src, '-map', `0:${m.v.index}`];
  const clock = constantClock(st);
  const r = ffmpeg(['-nostats', ...head, '-vf', `${clock},select='gt(scene,${th})',metadata=print`, '-f', 'null', '-'], `reading ${rel(src)}'s scene scores`);
  const found: { t: number; score: number }[] = [];
  for (const x of r.err.matchAll(/pts_time:(-?[\d.]+)[\s\S]*?lavfi\.scene_score=([\d.]+)/g)) found.push({ t: +x[1], score: +x[2] });
  // (a cut on a frame: one within two frames of another is the same change, a flash or a fast dissolve)
  const cuts: { f: number; score: number }[] = [];
  for (const c of found) {
    const f = Math.round(c.t * F);
    if (f <= 0 || f >= total) continue;
    const prev = cuts[cuts.length - 1];
    if (prev && f - prev.f <= 2) { if (c.score > prev.score) { prev.f = f; prev.score = c.score; } continue; }
    cuts.push({ f, score: c.score });
  }
  const edges = [0, ...cuts.map((c) => c.f), total];
  const list = edges.slice(0, -1).map((f, i) => ({ start: t4(f / F), end: t4(edges[i + 1] / F), f0: f, f1: edges[i + 1] }));
  const ROWS = 6; // (shots on a contact sheet)
  // (nothing it writes replaces the media it reads or a file of the original's (guard), nor is a folder where a file
  // of it goes: each of its files checked, all before any is written, so it writes all of them or none)
  const files = ['shots.json', ...Array.from({ length: Math.ceil(list.length / ROWS) }, (_, k) => `shots-${k + 1}.png`)].map((x) => path.join(dir, x));
  for (const f of files) {
    if (sameFile(src, f)) fail(`--out ${opt('out')}: ${rel(f)} is the media it reads: another folder, so the media stays as it was`);
    folderAt(f);
  }
  guard(files, (f) => `--out ${opt('out')}: its ${path.basename(f)}`, ' (shots writes none of its files)');
  folders();
  try { mkdirSync(dir, { recursive: true }); }
  catch (e) { fail(`--out ${opt('out')}: can't make that folder (${(e as Error).message})`); }
  // (each file written to a new file of its own, then put in place, as every mode writes)
  const listFile = path.join(dir, 'shots.json');
  writeNew(listFile, JSON.stringify(list.map(({ start, end }) => ({ start, end })), null, 2) + '\n', '.json');

  // contact sheets: each shot's first, middle and last frame, the centred 9:16 window outlined
  const tw = m.w >= m.h ? 480 : 270, th2 = even(tw * m.h / m.w), band = 24, pad = 6;
  const picks = list.map((s) => [s.f0, Math.min(s.f1 - 1, Math.round((s.f0 + s.f1) / 2)), Math.max(s.f0, s.f1 - 1)]);
  const uniq = [...new Set(picks.flat())].sort((x, y) => x - y);
  const work = tmp();
  const sheets: string[] = [];
  try {
    const ww = Math.round(th2 * 9 / 16), wx = Math.round((tw - ww) / 2);
    const boxes = [
      ...(m.w / m.h > 9 / 16 + 0.01 ? [`drawbox=x=${wx}:y=0:w=${ww}:h=${th2}:color=yellow:t=2`] : []),
      ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => `drawbox=x=${Math.round(k * tw / 10) - 1}:y=0:w=2:h=${k === 5 ? 16 : 9}:color=white@0.9:t=fill`),
    ];
    const sel = uniq.map((f) => `eq(n,${f})`).join('+');
    ffmpeg(['-nostats', ...head,
      '-vf', `${clock},select='${sel}',scale=${tw}:${th2},setsar=1,${boxes.join(',')},pad=iw:ih+${band}:0:${band}:color=0x1c1c1c`,
      '-fps_mode', 'passthrough', path.join(work, 'u%05d.png')], 'drawing the shots\' frames');
    // (a frame the stretch ends before, when the media is shorter than its header says: the last one read)
    const fileOf = (f: number) => {
      for (let k = uniq.indexOf(f); k >= 0; k--) { const p = path.join(work, `u${String(k + 1).padStart(5, '0')}.png`); if (existsSync(p)) return p; }
      return broke(`ffmpeg drew none of ${rel(src)}'s frames between ${a} and ${b} s`);
    };
    for (let s0 = 0, k = 1; s0 < list.length; s0 += ROWS, k++) {
      const part = list.slice(s0, s0 + ROWS);
      const seq = path.join(work, `s${k}`);
      mkdirSync(seq);
      let i = 0;
      for (const [j] of part.entries()) for (const f of picks[s0 + j]) copyFileSync(fileOf(f), path.join(seq, `${String(++i).padStart(4, '0')}.png`));
      const labels: string[] = [];
      part.forEach((s, r2) => {
        const y = pad + r2 * (th2 + band + pad) + 5;
        const at = [s.f0, picks[s0 + r2][1], picks[s0 + r2][2]].map((f) => (f / F).toFixed(2));
        labels.push(label(`shot ${s0 + r2 + 1}  ${s.start.toFixed(2)}-${s.end.toFixed(2)} s`, pad + 6, y, 15));
        labels.push(label(`middle ${at[1]} s`, pad + (tw + pad) + 6, y, 15));
        labels.push(label(`last ${at[2]} s`, pad + 2 * (tw + pad) + 6, y, 15));
      });
      const out = path.join(dir, `shots-${k}.png`), sheetPart = claim(out, '.png');
      const tile = `tile=3x${part.length}:padding=${pad}:margin=${pad}:color=0x1c1c1c`;
      const args = (lab: boolean) => ['-loglevel', 'error', '-framerate', '1', '-i', path.join(seq, '%04d.png'), '-vf', lab && labels.length ? `${tile},${labels.join(',')}` : tile, '-frames:v', '1', '-update', '1', sheetPart];
      if (!hasFilter('drawtext') || run(FFMPEG, ['-nostdin', '-hide_banner', '-y', ...args(true)]).code !== 0) ffmpeg(args(false), 'tiling the contact sheet', sheetPart);
      place(sheetPart, out);
      sheets.push(out);
    }
  } finally { drop(work); }
  console.log(`shots: ${rel(src)} ${fix(a, 3)}-${fix(b, 3)} s (${dur.toFixed(2)} s, ${total} frames at ${R.text} fps): ${list.length} shot${list.length === 1 ? '' : 's'}, ${cuts.length} cut${cuts.length === 1 ? '' : 's'} where the scene score passes ${th}`);
  if (m.vfr) console.log(`  note: the frame rate varies (${+m.avgFps.toFixed(3)} fps on average; ${m.irregular}): read at a constant ${R.text} fps, as cut makes it`);
  list.forEach((s, i) => console.log(`  ${String(i + 1).padStart(2)}  ${s.start.toFixed(3)}-${s.end.toFixed(3)} s  (${(s.end - s.start).toFixed(2)} s)${i ? `  cut score ${cuts[i - 1].score.toFixed(2)}` : ''}`));
  console.log(`  ${rel(path.join(dir, 'shots.json'))} (times in the stretch's own time: 0 s at ${fix(a, 3)} s, as cut's plan counts them)`);
  console.log(`  contact sheets: ${sheets.map(rel).join(', ')}: each shot's first, middle and last frame, the centred 9:16 window in yellow, ticks at each tenth of the width (x in cut's plan)`);
  if (!cuts.length) console.log('  no cut found: one shot. A slow dissolve or a moving camera passes no threshold; a lower --threshold (0.2) finds softer cuts');
}

// ---------------------------------------------------------------------------------------------------------------
// cut

function cut() {
  const src = inputPath(positional[0], 'the media: cut <media> --from s --to s --plan <plan.json> --out <picture.mp4>');
  const m = media(src, true, true);
  const from = need('from', 'where the cut starts in the media'), b0 = need('to', 'where it ends');
  if (!(b0 > from)) fail(`--from ${from} --to ${b0}: the cut ends before it starts`);
  if (from >= m.vdur) fail(`--from ${from}: past the media's end (${m.vdur.toFixed(2)} s)`);
  const planFile = inputPath(opt('plan'), '--plan <plan.json> ({"shots": [{"at": 0, "x": 0.5}, ...]})');
  const out = outPath('picture.mp4');
  const { W: TW, H: TH } = parseSize(opt('size', '1080x1920')!);
  // the range, half-open, on the picture's frames: the frame nearest --from first (0 s on the cut's clock, where the
  // plan and shots.json start), up to the frame nearest --to; a variable rate made constant, a held frame repeated
  let st = framesOf(m, from, b0);
  const { a, total, R } = st;
  // (a stretch that asks for a frame the stream says it has and its packets don't hold: refused before anything is
  // written, not filled with the frame before it)
  const short = shortOf(m, b0);
  if (short) broke(`${rel(src)}: ${short}. Nothing is written: cut it from a whole copy of the file, or end the cut before its end (--to ${fix(m.vdur)})`);
  if (total < 1) fail(`--from ${from} --to ${b0}: no whole frame between them (the media is ${m.vdur.toFixed(3)} s)`);
  st = decodedFrom(m, st);
  const F = R.fps, dur = total / F, b = a + dur;
  // the window: the largest of the target's shape in the source, moved across it (or down it, in a taller source)
  const A = TW / TH;
  let cw: number, ch: number;
  if (m.w / m.h > A) { ch = m.h; cw = Math.min(m.w - (m.w % 2), even(m.h * A)); }
  else { cw = m.w; ch = Math.min(m.h - (m.h % 2), even(m.w / A)); }
  const plan = readJson(planFile);
  const entries: any[] = Array.isArray(plan?.shots) ? plan.shots : fail(`${rel(planFile)}: {"shots": [{"at": 0, "x": 0.5}, {"at": 4.2, "fit": true}, ...]}`);
  if (!entries.length) fail(`${rel(planFile)}: its "shots" list is empty`);
  type Seg = { f0: number; f1: number; fit: boolean; x: number; y: number; left: number; top: number; clamped: string };
  const segs: Seg[] = [];
  entries.forEach((e, i) => {
    const where = `${rel(planFile)} shot ${i + 1}`;
    if (typeof e?.at !== 'number' || !(e.at >= 0)) fail(`${where}: "at" (seconds in the cut's own time) is missing or negative`);
    const fit = e.fit === true;
    if (!fit && (typeof e.x !== 'number' || !(e.x >= 0 && e.x <= 1))) fail(`${where}: "x" (the window's centre, 0 to 1 across the source) or "fit": true`);
    if (e.y !== undefined && (typeof e.y !== 'number' || !(e.y >= 0 && e.y <= 1))) fail(`${where}: "y" is a fraction, 0 to 1 down the source`);
    const f0 = Math.round(e.at * F);
    if (i === 0 && f0 !== 0) fail(`${where}: the first shot is at ${e.at} s; start the plan at 0 (what the cut shows from its first frame)`);
    if (segs.length && f0 <= segs[segs.length - 1].f0) fail(`${where}: at ${e.at} s is not after the shot before it (each "at" later than the last, on different frames)`);
    if (f0 >= total) { console.log(`  note: ${where} at ${e.at} s is past the cut's end (${dur.toFixed(2)} s): left out`); return; }
    const x = fit ? 0.5 : e.x, y = e.y ?? 0.5;
    const rawL = Math.round(x * m.w - cw / 2), rawT = Math.round(y * m.h - ch / 2);
    const left = clamp(rawL, 0, m.w - cw), top = clamp(rawT, 0, m.h - ch);
    const clamped = fit ? '' : rawL < left ? 'held at the left edge' : rawL > left ? 'held at the right edge' : rawT !== top ? 'held at an edge' : '';
    segs.push({ f0, f1: total, fit, x, y, left, top, clamped });
  });
  segs.forEach((s, i) => { if (i < segs.length - 1) s.f1 = segs[i + 1].f0; });
  // a fit shot's crop isn't seen: it keeps the window where it was, so the expression changes only where it shows
  segs.forEach((s, i) => { if (s.fit && i > 0) { s.left = segs[i - 1].left; s.top = segs[i - 1].top; } });
  // values held between frames: each change half a frame before its frame, so a time's rounding can't move it
  const T = (f: number) => ((f - 0.5) / F).toFixed(6);
  const piecewise = (vals: number[]) => {
    // (built from the last shot back; a shot with the same value as the next needs no change of its own)
    let e = String(vals[vals.length - 1]);
    for (let i = vals.length - 2; i >= 0; i--) if (vals[i] !== vals[i + 1]) e = `if(lt(t,${T(segs[i + 1].f0)}),${vals[i]},${e})`;
    return e;
  };
  const xe = piecewise(segs.map((s) => s.left)), ye = piecewise(segs.map((s) => s.top));
  const scaleTo = `scale=${TW}:${TH}:flags=lanczos,setsar=1`;
  const crop = `crop=w=${cw}:h=${ch}:x='${xe}':y='${ye}'`;
  const fits = segs.filter((s) => s.fit);
  let graph: string;
  // (the picture as it is shown: pixels that aren't square made square first, so the window is the shape it shows; on
  // the constant clock, a frame held past its rate's frame repeated through its end: a steady picture's last frame
  // shown from 1.967 to 3 s is 31 frames of a cut to 3 s, not one, which left the cut 2 s long)
  const clock = [...progressive(m), constantClock(st), ...squarePixels(m)].join(',');
  // (the picture media() read, by its index: [0:v] is ffmpeg's first video stream, a cover picture too)
  const pic = `[0:${m.v.index}]`;
  if (!fits.length) graph = `${pic}${clock},${crop},${scaleTo},format=yuv420p[v]`;
  else {
    const on = fits.map((s) => `gte(t,${T(s.f0)})*lt(t,${s.f1 >= total ? '1e9' : T(s.f1)})`).join('+');
    graph = [
      `${pic}${clock},split=3[c][b][f]`,
      `[c]${crop},${scaleTo}[framed]`,
      `[b]scale=${TW}:${TH}:force_original_aspect_ratio=increase,crop=${TW}:${TH},boxblur=20:2,setsar=1[fill]`,
      `[f]scale=${TW}:${TH}:force_original_aspect_ratio=decrease:force_divisible_by=2:flags=lanczos,setsar=1[whole]`,
      `[fill][whole]overlay=(W-w)/2:(H-h)/2[fit]`,
      `[framed][fit]overlay=0:0:enable='${on}',format=yuv420p[v]`,
    ].join(';');
  }
  // the sound: the same stretch on the picture's clock, where the file plays it (a sound that starts late stays late),
  // to the sample, from the first frame's time up to where the stretch ends on the source's clock (st.end): a variable
  // rate's frames made constant can run past the edge it picked (0.0167 to 0.4167 s, 9.6 frames at 24 fps, is 10, to
  // 0.4333 s), and silence fills that, never the sound after the edge (a click at 0.425 s was heard)
  const heard = deliveredSound(a, total, R, st.end);
  const snd = m.a ? soundOn(m, a, dur, heard.end) : undefined;
  if (snd) graph += `;[1:${m.a.index}]${snd.filter}[a]`;
  // (a new file of its own, which ffmpeg writes: writing over a hard link at a fixed .part name wrote through it)
  const part = claim(out);
  ffmpeg([...WHOLE, ...seekArgs(st.seek), '-t', st.span.toFixed(6), '-i', src, ...(snd ? snd.input : []), '-filter_complex', graph, '-map', '[v]', ...(snd ? ['-map', '[a]'] : []),
    '-frames:v', String(total), '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p',
    ...(snd ? ['-c:a', 'aac', '-b:a', '320k', '-ar', '48000', '-ac', '2'] : []), '-movflags', '+faststart', part], `cutting ${rel(src)}`, part);
  // (the frames written, counted as a player shows them: a cut that says 90 frames and holds 60 isn't left as one)
  const got = media(part, true, true), wrote = got.frames!.pts.length;
  if (wrote !== total) {
    rmSync(part, { force: true });
    broke(`ffmpeg wrote ${wrote} frames of the ${total} the cut has (${fix(a)}-${fix(b)} s at ${R.text} fps): ${rel(out)} isn't written`);
  }
  place(part, out);
  const scaleUp = TH / ch;
  console.log(`cut: ${rel(src)} ${fix(a)}-${fix(b)} s (${m.w}x${m.h}, ${R.text} fps) -> ${rel(out)}: ${got.w}x${got.h}, ${got.vdur.toFixed(3)} s, ${wrote} frames${m.a ? ', its sound kept' : ', no sound (the source has none)'}`);
  if (!m.vfr && Math.round(a * F) + total > (m.frames?.shown.length ?? 0) && lastShows(m) > 1.5 / F) console.log(`  note: the source's last frame shows ${lastShows(m).toFixed(3)} s, to its end at ${m.vdur.toFixed(3)} s: repeated through it, ${R.text} fps`);
  if (m.sar !== 1) console.log(`  note: the source's pixels aren't square (${sarText(m)}: stored ${m.stored.w}x${m.stored.h}, shown ${m.w}x${m.h}): the window is placed on the picture as it is shown, and the cut has square pixels`);
  if (m.vfr) console.log(`  note: the source's frame rate varies (${+m.avgFps.toFixed(3)} fps on average; ${m.irregular}): the cut starts on its frame at ${fix(a, 4)} s (the one nearest --from), its sound from there, and is a constant ${R.text} fps, a frame repeated or left out where the source's rate changed${m.a && st.end < b - 0.5 / SR ? `; its sound ends at the source's frame edge at ${fix(st.end, 4)} s (the one nearest --to), silence after it to the cut's end at ${fix(b, 4)} s` : ''}`);
  else if (Math.abs(a - from) > 0.001 || Math.abs(b - Math.min(b0, m.vdur)) > 0.001) console.log(`  note: on the source's frames: --from ${from} --to ${b0} cut from the frame nearest each (${fix(a, 4)} s, and ${fix(b, 4)} s, the end frame not included)`);
  // (its frames made constant lasting less than their stamped times: the sound after theirs isn't in the cut, said)
  if (m.a && heard.end < st.end - 0.5 / SR) console.log(`  note: its sound ends at ${fix(heard.end, 4)} s (its ${total} frame${total === 1 ? '' : 's'} at ${R.text} fps from ${fix(a, 4)} s), before the stretch's end on the source's clock at ${fix(st.end, 4)} s: what the source plays between them isn't in the cut. snap --media ${rel(src)} --words <words.json> says a word that falls there, and widens a range until the sound a cut delivers carries its words`);
  if (b0 > m.vdur + 0.001) console.log(`  note: --to ${b0} is past the media's end: the cut ends there (${b.toFixed(3)} s)`);
  if (m.a) { const sp = soundSpan(m); if (sp.start > a + 0.01) console.log(`  note: the source's sound starts ${sp.start.toFixed(3)} s after its first frame (${(sp.start - a).toFixed(3)} s into the cut): kept there, silence before it`); }
  for (const s of segs) {
    const span = `${(s.f0 / F).toFixed(2)}-${(s.f1 / F).toFixed(2)} s`;
    if (s.fit) {
      const fw = m.w / m.h >= TW / TH ? TW : Math.round(TH * m.w / m.h), fh = m.w / m.h >= TW / TH ? Math.round(TW * m.h / m.w) : TH;
      console.log(`  ${span.padEnd(16)} fit: the whole frame (about ${fw}x${fh}) on a blurred copy of itself`);
    } else console.log(`  ${span.padEnd(16)} x ${s.x.toFixed(2)}${ch < m.h ? `, y ${s.y.toFixed(2)}` : ''}: the ${cw}x${ch} window from ${ch < m.h ? `(${s.left}, ${s.top})` : `x ${s.left}`} of ${ch < m.h ? `${m.w}x${m.h}` : m.w}${s.clamped ? ` (${s.clamped}: it can't leave the frame)` : ''}`);
  }
  if (segs.some((s) => !s.fit) && scaleUp > 1.05) console.log(`  the window is scaled up ${scaleUp.toFixed(2)}x to ${TW}x${TH}: softer than a picture made at that size (a video made with code-video renders sharp at it: render.ts video --size ${TW}x${TH})`);
}

// ---------------------------------------------------------------------------------------------------------------
// audio

function audio() {
  // (no fade by default: snap leaves air around the words, and a fade there would take the first or last word down)
  const fi = numOpt('fade-in', 0, (x) => x >= 0 && x <= 10, 'seconds, 0 to 10');
  const fo = numOpt('fade-out', 0, (x) => x >= 0 && x <= 10, 'seconds, 0 to 10');
  const target = numOpt('target', -14, (x) => x >= -40 && x <= -5, 'integrated loudness in LUFS, such as -14');
  let src: string;
  let fps: Rate | null = null;
  let dubbed: { video: string; code: string } | null = null;
  const notes: string[] = [];
  const read: string[] = []; // (the files it finds and reads itself, which --out can't be)
  if (opt('video')) {
    if (opt('media')) fail('--video reads a dub\'s track; --media any file\'s sound: one or the other');
    const v = opt('video')!;
    const vdir = path.join(ROOT, 'videos', v);
    if (!existsSync(path.join(vdir, 'video.json'))) fail(`--video ${v}: no videos/${v}/video.json in ${ROOT}`);
    fps = rational(readJson(path.join(vdir, 'video.json')).fps ?? null);
    read.push(path.join(vdir, 'video.json'));
    const code = opt('lang');
    if (code) {
      if (!/^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$/.test(code)) fail(`--lang ${code}: a language code such as pt-BR, es or ja`);
      const { dir, legacy } = langDir(vdir, code);
      src = path.join(dir, 'mix.wav');
      if (!existsSync(src)) fail(`no ${code} dub's full track: ${rel(src)} doesn't exist (dub.py writes it). For captions in ${code} over the original voice, the sound is the passage's own render: audio --media <picture.mp4>`);
      if (legacy) notes.push(`${rel(dir)}/ is this project's older place for ${code} (from before 0.24.0), read where it is`);
      dubbed = { video: v, code };
      read.push(src);
    } else fail(`--video reads a dub (--lang <code>). The original voice is the passage's own render, already on the short's clock: audio --media out/${v}/shorts/<name>/picture.mp4 (a video can play other files, several pieces or silence, which its mix alone doesn't say)`);
  } else if (opt('media')) {
    if (opt('lang')) fail('--lang picks a video\'s dub (with --video); with --media, name the dub\'s file itself');
    src = inputPath(opt('media'), '--media <file>');
    // (a file in a video's folder, as a dub's track named itself: its range is on that video's frames, as --video's)
    const inVideos = path.relative(path.join(ROOT, 'videos'), src), under = inVideos.split(/[\\/]/);
    const vj = under.length > 1 && under[0] !== '..' && !path.isAbsolute(inVideos) ? path.join(ROOT, 'videos', under[0], 'video.json') : '';
    if (vj && existsSync(vj)) { try { fps = rational(JSON.parse(readText(vj))?.fps ?? null); read.push(vj); } catch {} }
  } else fail('needs --video <video> --lang <code> (a dub) or --media <file> (any file\'s sound: the passage\'s render for the original voice)');
  const out = outPath('file.wav', read);
  const m = media(src, false);
  if (!m.a) fail(`${rel(src)} has no sound`);
  // (--media alone: the whole file, so the passage's render is taken as it is)
  const whole = !!opt('media') && opt('from') === undefined && opt('to') === undefined;
  let a = whole ? 0 : need('from', 'where the stretch starts');
  let b = whole ? (m.v ? m.vdur : m.adur || m.duration) : need('to', 'where it ends');
  if (!(b > a)) fail(`--from ${a} --to ${b}: the stretch ends before it starts`);
  // (a video's range, as snap gives it (exact) or as typed to a few decimals (1.3667), is on its frames: those frames'
  // exact times)
  if (fps) {
    const R = fps;
    const onFrame = (t: number) => { const f = t * R.fps; return Math.abs(f - Math.round(f)) < 0.01 ? Math.round(f) * R.den / R.num : t; };
    a = onFrame(a); b = onFrame(b);
  }
  const dur = b - a;
  if (fi + fo > dur) fail(`--fade-in ${fi} and --fade-out ${fo} are longer than the stretch (${dur.toFixed(2)} s)`);
  // a dub's track is used only when dub.py status (free) finds it made from what is there now; anything short of that
  // stops, saying why, the first free step when it is known, and how to cut a track the director approved as it is
  if (dubbed) {
    const { video: v, code } = dubbed;
    const st = dubStatus(v, code);
    const q = (s: string) => (/\s/.test(s) ? `"${s}"` : s);
    // (the same command on the track itself: every option given carried over, the fades and the target included)
    const carried = ['from', 'to', 'fade-in', 'fade-out', 'target', 'out', 'root'].filter((k) => opts.has(k)).map((k) => `--${k} ${q(opt(k)!)}`).join(' ');
    const asIs = `A track the director has approved as it is is cut without this check: shorts.ts audio --media ${q(rel(src))} ${carried}`;
    if ('why' in st) fail(`${rel(src)} can't be checked against the ${code} dub as it is now (${st.why}), so it isn't used. ${asIs}`);
    const state = st.row.state ?? [];
    const stale = state.find((x) => x.startsWith('not current: '));
    const reasons = stale ? stale.slice('not current: '.length).split('; ').filter(Boolean) : [];
    if (reasons.some((r) => /reference can't be read/.test(r))) {
      // (the original the dub is measured against: its words.json edited after its mix was built is the usual cause.
      // Building that mix again changes the original video's sound, which a short leaves as it is: said, never
      // offered as a step of the short's)
      const said = st.err.split(/\r?\n/).map((l) => l.trim()).find((l) => l.startsWith('The reference:')) || firstLine(st.err);
      const what = /older than [^:]*words\.json/.test(said) ? ` The original's data/words.json changed after its mix (audio/mix.wav) was built.` : '';
      const mixAgain = /mix\.py build/.test(said) ? ` Building the original's mix again (${uvCmd(MIX_PY, `build --video ${v}`)}) changes the original video's sound: the director's call, not a step of the short's, and its render may need to follow (then dub.py status names the dub's own steps).` : '';
      fail(`${rel(src)} can't be checked against the ${code} dub as it is now: dub.py status can't read the original it measures the dub against${said ? ` (${said.replace(/\.$/, '')})` : ''}, so it isn't used.${what}${mixAgain} ${asIs}`);
    }
    if (reasons.length) {
      const r0 = reasons[0];
      const step = /speak/.test(r0) ? `The narration made in ${code} is older than its text or its settings: speak makes what changed (paid, inside the approved job: the director's yes first), then place and mix (free)`
        : /\(place( again)?\)/.test(r0) ? `First free step: ${dubCmd('place', v, code)}, then ${dubCmd('mix', v, code)}`
        : /\(mix( again)?\)/.test(r0) ? `First free step: ${dubCmd('mix', v, code)}`
        : `Next, as dub.py status says: ${st.row.next ?? r0}`;
      fail(`${rel(src)} isn't made from the ${code} dub as it is now (dub.py status: ${reasons.join('; ')}). ${step}. ${asIs}`);
    }
    const open = state.filter((x) => /open in its placement|^heard no$|^STOPPED/.test(x));
    notes.push(`dub.py status: ${rel(src)} is made from the ${code} dub's placement as it is now${open.length ? ` (${open.join('; ')})` : ''}`);
  }
  // where the file plays its sound, on its picture's clock (0 at its first frame; a file with no picture, its own)
  const span = soundSpan(m);
  if (a >= span.end) fail(`--from ${a}: past the sound's end (${span.end.toFixed(2)} s, ${rel(src)})`);
  if (m.v && span.start > a + 0.001) notes.push(`the sound starts ${span.start.toFixed(3)} s after the picture's first frame: kept there, ${(span.start - a).toFixed(3)} s of silence before it, as the file plays`);
  if (b > span.end + 0.001) notes.push(`the sound ends at ${span.end.toFixed(3)} s: the last ${(b - span.end).toFixed(3)} s are silence`);
  const work = tmp();
  try {
    // 1. the stretch, its length to the sample, on the picture's clock, faded where asked, as 32-bit float (nothing
    // clips before the gain)
    const cutWav = path.join(work, 'cut.wav');
    const s = soundOn(m, a, dur);
    const fades = [fi > 0 ? `afade=t=in:st=0:d=${fi}` : '', fo > 0 ? `afade=t=out:st=${(dur - fo).toFixed(6)}:d=${fo}` : ''].filter(Boolean);
    ffmpeg([...WHOLE, ...s.input, '-map', `0:${m.a.index}`, '-af', [s.filter, ...fades].join(','), '-c:a', 'pcm_f32le', cutWav], `cutting ${rel(src)}`);
    const before = loudness(cutWav);
    // 2. one gain: toward the target, no further than the -1.5 dBTP ceiling allows (room for the AAC encode, which
    // moves peaks a little: the delivered file stays at or under -1 dBTP)
    const CEIL = -1.5;
    let gain = 0, why = '';
    if (!(before.I > SILENT)) why = 'silent (under the -70 LUFS gate): left as it is';
    else {
      const want = target - before.I, room = CEIL - before.TP;
      gain = Math.min(want, room);
      if (room < want - 0.05) why = `the true peak bounds it: ${want > 0 ? '+' : ''}${want.toFixed(2)} dB would reach ${target} LUFS and take the peak to ${(before.TP + want).toFixed(1)} dBTP, over the ${CEIL} dBTP ceiling (room for the AAC encode, so the delivered file stays under -1 dBTP), so it stops ${(want - gain).toFixed(2)} dB short. No limiter or compressor: the mix keeps its dynamics; a louder short needs a louder mix (soundtrack's mix plan, "loudness")`;
    }
    const write = (g: number) => ffmpeg(['-i', cutWav, '-af', `volume=${g.toFixed(4)}dB`, '-ar', String(SR), '-ac', '2', '-c:a', 'pcm_s24le', path.join(work, 'out.wav')], `writing ${rel(out)}`);
    write(gain);
    let after = loudness(path.join(work, 'out.wav'));
    // (the gain is linear, so the peak moves with it; a rounding past the ceiling is taken back once)
    if (after.TP > CEIL + 0.01 && Number.isFinite(after.TP)) { gain -= after.TP - CEIL + 0.02; write(gain); after = loudness(path.join(work, 'out.wav')); }
    const part = claim(out);
    copyFileSync(path.join(work, 'out.wav'), part);
    place(part, out);
    console.log(`audio: ${rel(src)} ${fix(a)}-${fix(b)} s (${dur.toFixed(3)} s, ${s.samples} samples) -> ${rel(out)}: 48 kHz stereo, 24-bit; ${fi || fo ? `fades ${fi} s in, ${fo} s out` : 'no fades'}`);
    console.log(`  measured  ${db(before.I, 'LUFS')} integrated, true peak ${db(before.TP, 'dBTP')}, loudest 3 s ${db(before.S, 'LUFS')}`);
    console.log(`  gain      ${gain >= 0 ? '+' : ''}${gain.toFixed(2)} dB toward ${target} LUFS${why ? `: ${why}` : ''}`);
    console.log(`  result    ${db(after.I, 'LUFS')} integrated, true peak ${db(after.TP, 'dBTP')}, loudest 3 s ${db(after.S, 'LUFS')}`);
    // (EBU R 128 s1, for short items: the loudest 3 s at most 5 LU over the target)
    if (Number.isFinite(after.S) && after.I > SILENT && after.S > after.I + 5 + 0.05) console.log(`  note: its loudest 3 s are ${(after.S - after.I).toFixed(1)} LU over the whole: a loud moment that will stand out (EBU R 128 s1 keeps a short item's within 5 LU)`);
    if (dur < 3) console.log(`  note: under 3 s, the integrated reading rests on few blocks: the numbers are rough`);
    for (const x of notes) console.log(`  note: ${x}`);
  } finally { drop(work); }
}

// ---------------------------------------------------------------------------------------------------------------
// captions

// Where captions go on a 1080x1920 frame: 64 px bold type with a 5 px outline, the block centred between x 120 and
// 780 (660 px) with its bottom edge at y 1248, outline (or --box's box) included: clear of TikTok's buttons (from x
// 780, below y 840), inside Google's vertical ad safe zone (672 px from the bottom) and Meta's (35% from the bottom).
// Another vertical, square or 4:5 frame takes the same fractions of its own (the sides and the type of its width, the
// bottom of its height); a landscape frame its own: type 5% of the height, 7% up, 10% in. Sheet's white box draws it.
const CAPTION = { px: 64, outline: 5, left: 120, right: 300, bottom: 672 };
/** The captions' box on a frame (the outer edge of the outline or box), and the type's size. */
function captionBox(W: number, H: number): { px: number; left: number; right: number; bottom: number; vertical: boolean } {
  const vertical = H >= W;
  if (!vertical) return { px: Math.round(0.05 * H), left: Math.round(0.10 * W), right: Math.round(0.10 * W), bottom: Math.round(0.07 * H), vertical };
  // (1080x1920's numbers as fractions of the width, the bottom of the height; multiplied first, so a half rounds up)
  const ofW = (n: number) => Math.round(n * W / 1080);
  return { px: ofW(CAPTION.px), left: ofW(CAPTION.left), right: ofW(CAPTION.right), bottom: Math.round(CAPTION.bottom * H / 1920), vertical };
}
const RTL = new Set(['ar', 'he', 'iw', 'fa', 'ur', 'yi', 'ps', 'sd', 'ug', 'dv', 'ckb', 'syr']);
type Script = 'latin' | 'ja' | 'zh-hans' | 'zh-hant' | 'ko' | 'deva' | 'beng' | 'arab' | 'hebr' | 'thai';
// a face per script that each system ships (Windows, macOS) or that Noto has (anywhere else)
const FACES: Record<Script, { win: string; mac: string; noto: string }> = {
  latin: { win: 'Arial', mac: 'Arial', noto: 'Noto Sans' },
  ja: { win: 'Yu Gothic', mac: 'Hiragino Sans', noto: 'Noto Sans CJK JP' },
  'zh-hans': { win: 'Microsoft YaHei', mac: 'PingFang SC', noto: 'Noto Sans CJK SC' },
  'zh-hant': { win: 'Microsoft JhengHei', mac: 'PingFang TC', noto: 'Noto Sans CJK TC' },
  ko: { win: 'Malgun Gothic', mac: 'Apple SD Gothic Neo', noto: 'Noto Sans CJK KR' },
  deva: { win: 'Nirmala UI', mac: 'Kohinoor Devanagari', noto: 'Noto Sans Devanagari' },
  beng: { win: 'Nirmala UI', mac: 'Kohinoor Bangla', noto: 'Noto Sans Bengali' },
  arab: { win: 'Arial', mac: 'Geeza Pro', noto: 'Noto Sans Arabic' },
  hebr: { win: 'Arial', mac: 'Arial Hebrew', noto: 'Noto Sans Hebrew' },
  thai: { win: 'Leelawadee UI', mac: 'Thonburi', noto: 'Noto Sans Thai' },
};
function scriptOf(code: string | undefined, text: string): Script {
  const base = code?.split('-')[0].toLowerCase();
  const sub = code?.split('-')[1]?.toLowerCase();
  if (base === 'ja') return 'ja';
  if (base === 'zh') return sub === 'hant' || sub === 'tw' || sub === 'hk' ? 'zh-hant' : 'zh-hans';
  if (base === 'ko') return 'ko';
  if (base && ['hi', 'mr', 'ne', 'sa'].includes(base)) return 'deva';
  if (base === 'bn') return 'beng';
  if (base && ['ar', 'fa', 'ur', 'ps', 'sd', 'ug', 'ckb'].includes(base)) return 'arab';
  if (base && ['he', 'iw', 'yi'].includes(base)) return 'hebr';
  if (base === 'th') return 'thai';
  if (base) return 'latin';
  // no --lang: the text's own script
  if (/\p{Script=Arabic}/u.test(text)) return 'arab';
  if (/\p{Script=Hebrew}/u.test(text)) return 'hebr';
  if (/[\p{Script=Hiragana}\p{Script=Katakana}]/u.test(text)) return 'ja';
  if (/\p{Script=Hangul}/u.test(text)) return 'ko';
  if (/\p{Script=Han}/u.test(text)) return 'zh-hans';
  if (/\p{Script=Devanagari}/u.test(text)) return 'deva';
  if (/\p{Script=Bengali}/u.test(text)) return 'beng';
  if (/\p{Script=Thai}/u.test(text)) return 'thai';
  return 'latin';
}
let FC: string | undefined;
function fontconfigHas(family: string): boolean {
  if (FC === undefined) { try { const r = Bun.spawnSync(['fc-list', ':', 'family'], { stdout: 'pipe', stderr: 'pipe' }); FC = r.exitCode === 0 ? r.stdout.toString() : ''; } catch { FC = ''; } }
  return FC.split('\n').some((l) => l.split(',').some((f) => f.trim().toLowerCase() === family.toLowerCase()));
}
function defaultFace(script: Script): { face: string; how: string } {
  const f = FACES[script];
  if (WIN) return { face: f.win, how: 'Windows has it' };
  if (fontconfigHas(f.noto)) return { face: f.noto, how: 'installed here' };
  if (process.platform === 'darwin') return { face: f.mac, how: 'macOS has it' };
  return { face: 'sans-serif', how: `${f.noto} isn't installed (fc-list), so fontconfig picks a sans face; install it, or name one with --font` };
}
// (libass sizes type by its line, ascent plus descent: Arial's em is 64/1.117 = 57 px at size 64, Noto Sans's 47 px)
const LINE_PER_EM: Record<string, number> = { arial: 1.117, 'noto sans': 1.362 };
/** A line's width in ems, roughly, for a bold sans: a check against the box, not a layout. */
function ems(line: string): number {
  let w = 0;
  for (const g of graphemes(line)) {
    if (/\s/.test(g)) w += 0.28;
    else if (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\u3000-\u303f\uff00-\uffef]/u.test(g)) w += 1;
    else if (/[.,:;'!|il1ijtfrI()[\]\-]/.test(g)) w += 0.33;
    else if (/[mwMW@%]/.test(g)) w += 0.9;
    else if (/[A-Z0-9]/.test(g)) w += 0.68;
    else if (/\p{Script=Arabic}/u.test(g)) w += 0.33; // (joined letters: measured 0.3 em in Arial Bold)
    else if (/\p{Script=Hebrew}/u.test(g)) w += 0.5;
    else w += 0.58;
  }
  return w;
}
/** A cue's time (whole milliseconds, as its timing line writes it) in ASS's hundredths of a second, as its events are
 *  timed: in whole numbers, half a hundredth rounded up (145 ms is 15, 135 is 14), one rule for the check and the
 *  events. */
const centis = (ms: number) => Math.floor((Math.max(0, ms) + 5) / 10);
const assTime = (ms: number) => {
  const cs = centis(ms);
  const h = Math.floor(cs / 360000), mi = Math.floor(cs / 6000) % 60, s = Math.floor(cs / 100) % 60;
  return `${h}:${String(mi).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs % 100).padStart(2, '0')}`;
};
/** A cue's line as ASS text. Its tags (tagsOf) aren't text: <i> <b> <u> become ASS's own, the others are left out;
 *  any other < or > is text. No text becomes an override or an escape: an SSA override an SRT carries ({\an8}) is
 *  left out, every brace left is escaped (\{ and \}, which libass draws as braces), and a backslash before n, N or h
 *  (C:\new) gets a word joiner after it (U+2060, drawn as nothing), where libass read a space, a line break or a hard
 *  space. A WebVTT's entities are read last (webText), so its &lt;b&gt; stays text. */
function assText(line: string, vtt = false): string {
  return webText(line.replace(/\{\\[^}]*\}/g, '').replace(/\\(?=[nNh])/g, '\\\u2060').replace(/[{}]/g, (c) => '\\' + c)
    .replace(tagsOf(vtt), (tag) => { const m = /^<(\/?)([biu])(?:\.[^>\s]*)?>$/i.exec(tag); return m ? `{\\${m[2].toLowerCase()}${m[1] ? 0 : 1}}` : ''; }), vtt);
}

type Box = { x0: number; x1: number; y0: number; y1: number };
/** Where libass draws the captions at each time, on a mid-grey frame: the box of the pixels it changed (null where
 *  it drew nothing). */
function measureAss(ass: string, W: number, H: number, times: number[], fontsdir?: string): (Box | null)[] {
  if (!times.length) return [];
  let at = String(+times[times.length - 1].toFixed(3));
  for (let i = times.length - 2; i >= 0; i--) at = `if(eq(N,${i}),${+times[i].toFixed(3)},${at})`;
  const work = tmp();
  const graph = `color=c=0x808080:s=${W}x${H}:r=1:d=${times.length},settb=1/1000,setpts='(${at})/TB',`
    + `${assFilter(work, ass, fontsdir)},format=gray[v]`;
  const r = run(FFMPEG, ['-nostdin', '-hide_banner', '-loglevel', 'error', '-filter_complex', graph, '-map', '[v]', '-fps_mode', 'passthrough', '-f', 'rawvideo', '-']);
  drop(work);
  if (r.code !== 0) broke(`libass couldn't draw ${rel(ass)} (ffmpeg exit ${r.code}): ${lastLine(r.err)}`);
  const px = new Uint8Array(r.bytes.buffer, r.bytes.byteOffset, r.bytes.byteLength);
  const size = W * H;
  return times.map((_, k) => {
    const f = px.subarray(k * size, (k + 1) * size);
    if (f.length < size) return null;
    const bg = f[0];
    let x0 = W, x1 = -1, y0 = H, y1 = -1;
    for (let y = 0; y < H; y++) {
      const row = y * W;
      for (let x = 0; x < W; x++) {
        if (Math.abs(f[row + x] - bg) > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      }
    }
    return x1 < 0 ? null : { x0, x1, y0, y1 };
  });
}

function captions() {
  const srt = inputPath(positional[0], 'the caption file: captions <file.srt> --out <file.ass>');
  const out = outPath('file.ass');
  const { W, H } = parseSize(opt('size', '1080x1920')!);
  const cues = parseSrt(srt);
  if (!cues.length) fail(`${rel(srt)}: no cues`);
  const code = opt('lang');
  if (code && !/^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$/.test(code)) fail(`--lang ${code}: a language code such as pt-BR, ar or ja`);
  const all = cues.map((c) => c.lines.join(' ')).join(' ');
  const script = scriptOf(code, all);
  const rtl = code ? RTL.has(code.split('-')[0].toLowerCase()) : script === 'arab' || script === 'hebr';
  const fontsdir = opt('fontsdir') ? inputPath(opt('fontsdir'), '--fontsdir <dir>') : undefined;
  const chosen = opt('font') ? { face: opt('font')!, how: '--font' } : defaultFace(script);
  if (/[,\n]/.test(chosen.face)) fail(`--font ${chosen.face}: a family name without commas`);
  // the type and the box: 1080x1920's numbers as fractions of the frame (vertical, square, 4:5); a landscape frame's own
  const cb = captionBox(W, H);
  const px = opt('px') !== undefined ? numOpt('px', CAPTION.px, (x) => x >= 8 && x <= H / 4, `type size in the frame's pixels, 8 to ${Math.floor(H / 4)}`) : cb.px;
  const outline = Math.max(1, Math.round(px * CAPTION.outline / CAPTION.px));
  const boxed = opts.has('box'); // (BorderStyle 3: a dark box behind each line, its padding the Outline value)
  const pad = Math.round(px / 4);
  // (libass places the words by the margins and draws the outline, or the box, around them: the margins are moved in
  // by its width, so what is drawn stays inside the box)
  const edge = boxed ? pad : outline;
  const mL = cb.left + edge, mR = cb.right + edge, mV = cb.bottom + edge;
  const box = W - cb.left - cb.right, textW = W - mL - mR;
  const enc = rtl ? -1 : 1;
  const head = [
    '[Script Info]',
    `; audara-studio shorts.ts captions, from ${path.basename(srt)}`,
    'ScriptType: v4.00+',
    `PlayResX: ${W}`,
    `PlayResY: ${H}`,
    'ScaledBorderAndShadow: yes',
    'WrapStyle: 3',
    '',
    '[V4+ Styles]',
    'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
    `Style: Default,${chosen.face},${px},&H00FFFFFF,&H00FFFFFF,${boxed ? '&H60000000' : '&H00141414'},&H80000000,-1,0,0,0,100,100,0,0,${boxed ? 3 : 1},${edge},0,2,${mL},${mR},${mV},${enc}`,
    '',
    '[Events]',
    'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text',
  ];
  // (ASS times an event to a hundredth of a second: a cue that rounds to no length there, 0.001 to 0.004 s, would never
  // show, and is refused before anything is written, as parseSrt refuses one that ends before it starts)
  for (const c of cues) if (!(centis(c.ms[1]) > centis(c.ms[0]))) broke(`${rel(srt)}: ${c.name} is ${assTime(c.ms[0])} to ${assTime(c.ms[1])} in ASS, which times captions to a hundredth of a second: it would never show, so nothing is written. Make it a hundredth of a second long or more, or fix that cue`);
  const events = cues.map((c) => `Dialogue: 0,${assTime(c.ms[0])},${assTime(c.ms[1])},Default,,0,0,0,,${c.lines.map((l) => assText(l, c.vtt)).join('\\N')}`);
  // (written to a new file of its own, measured there and then put in place: libass reads it by that short name,
  // where the output's own, 245 characters in a deep folder, passed the 260 Windows lets ffmpeg open)
  const part = claim(out);
  writeFileSync(part, [...head, ...events, ''].join('\n'));

  // the report: the longest line, against the box
  const lines = cues.flatMap((c, i) => c.lines.map((l) => ({ text: plain(l, c.vtt), cue: i })));
  const longest = lines.reduce((x, y) => (graphemes(y.text).length > graphemes(x.text).length ? y : x));
  const em = px / (LINE_PER_EM[chosen.face.toLowerCase()] ?? 1.25);
  const est = (l: string) => Math.round(ems(l) * em);
  const wide = lines.filter((l) => est(l.text) > textW);
  const many = cues.filter((c) => c.lines.length > 2);
  const look = boxed ? `white on a dark box (${pad} px around each line)` : `white with a ${outline} px dark outline`;
  console.log(`captions: ${cues.length} cues from ${rel(srt)} -> ${rel(out)}`);
  console.log(`  ${W}x${H}: ${chosen.face} bold ${px} px (${chosen.how}), ${look}; the block's bottom at y ${H - cb.bottom}, between x ${cb.left} and ${W - cb.right} (${box} px wide), ${boxed ? 'the box' : 'the outline'} included: the words inside x ${mL} to ${W - mR}${rtl ? '; right to left (Encoding -1)' : ''}`);
  console.log(`  longest line: ${graphemes(longest.text).length} characters, "${longest.text}" (cue ${longest.cue + 1}): about ${est(longest.text)} px of the ${textW} px the words have (an estimate)`);
  const noSpace = (t: string) => !/\s/.test(t.trim());
  if (wide.length) console.log(`  ${wide.length} line(s) estimated wider than the box: ${noSpace(wide[0].text) ? 'with no spaces, libass doesn\'t wrap them: they run past the box. Break them in the SRT (subtitles.ts --vertical)' : 'libass wraps them at a space, onto another line'}`);
  if (many.length) console.log(`  ${many.length} cue(s) of more than two lines: three lines reach up into the picture`);
  // measured: as libass draws them (the outline or the box included), where this ffmpeg has it
  if (hasFilter('ass')) {
    // (a frame each, in memory: a whole long video's captions are measured by their 40 widest cues)
    const MEASURE = 40;
    const widestOf = (c: Cue) => Math.max(...c.lines.map((l) => est(plain(l, c.vtt)))) * 10 + c.lines.length;
    const picked = cues.map((c, i) => ({ c, i })).sort((x, y) => widestOf(y.c) - widestOf(x.c)).slice(0, MEASURE).sort((x, y) => x.i - y.i);
    if (cues.length > MEASURE) console.log(`  measuring the ${MEASURE} widest of the ${cues.length} cues`);
    const boxes = measureAss(part, W, H, picked.map(({ c }) => (c.start + c.end) / 2), fontsdir);
    const drawn = boxes.map((b, k) => ({ b, i: picked[k].i })).filter((x) => x.b) as { b: Box; i: number }[];
    if (!drawn.length) console.log('  measured: libass drew nothing at the cues\' times (no face for these characters?): look at a burned frame');
    else {
      const widest = drawn.reduce((x, y) => (y.b.x1 - y.b.x0 > x.b.x1 - x.b.x0 ? y : x));
      const highest = drawn.reduce((x, y) => (y.b.y0 < x.b.y0 ? y : x));
      const lowest = Math.max(...drawn.map((x) => x.b.y1));
      console.log(`  measured (libass, this machine's faces): the widest caption ${widest.b.x1 - widest.b.x0 + 1} px with its ${boxed ? 'box' : 'outline'} (cue ${widest.i + 1}); the highest reaches y ${highest.b.y0} (cue ${highest.i + 1}), the lowest bottom y ${lowest}`);
      // (a pixel of antialiasing either way)
      const past = drawn.filter((x) => x.b.x0 < cb.left - 1 || x.b.x1 > W - cb.right);
      if (past.length) {
        const unbroken = past.some((x) => cues[x.i].lines.some((l) => noSpace(plain(l, cues[x.i].vtt))));
        console.log(`  ${past.length} caption(s) drawn past the box's sides (cue ${past.slice(0, 5).map((x) => x.i + 1).join(', ')}): ${unbroken ? 'a line with no space libass can wrap at. Break it in the SRT' : 'a word wider than the box (libass wraps only between words). Shorten or break the line in the SRT, or a smaller --px'}`);
      }
      const below = drawn.filter((x) => x.b.y1 > H - cb.bottom);
      if (below.length) console.log(`  ${below.length} caption(s) drawn below the box's bottom (y ${H - cb.bottom}; cue ${below.slice(0, 5).map((x) => x.i + 1).join(', ')}): a face with a deep descent, or a smaller --px`);
      const tall = drawn.filter((x) => (x.b.y1 - x.b.y0) > 2.6 * px + 2 * edge);
      if (tall.length) console.log(`  ${tall.length} caption(s) drawn on three or more lines (cue ${tall.slice(0, 5).map((x) => x.i + 1).join(', ')}): shorter lines (subtitles.ts --vertical) keep them to two`);
    }
  } else console.log(`  not measured: this ffmpeg has no ass filter (libass), which burn needs too (${INSTALL})`);
  if (fontsdir) console.log(`  fonts from ${rel(fontsdir)} come before the system's; a character the face lacks still falls back to another face, so look at a burned frame (sheet)`);
  if (script !== 'latin' && !opt('font')) console.log(`  the ${script} script: ${chosen.face}; another face with --font (and --fontsdir for one in the project)`);
  place(part, out);
}

// ---------------------------------------------------------------------------------------------------------------
// burn

const MAX_MBPS = 20;  // (burn's picture at most, in Mb/s)
const POST_MBPS = 25; // (the most X on the web and Instagram's publishing API take, the whole file)

function burn() {
  const pic = inputPath(positional[0], 'the picture: burn <picture.mp4> --out <file.mp4>');
  const out = outPath('file.mp4');
  const m = media(pic, true, true);
  const ass = opt('ass') ? inputPath(opt('ass'), '--ass <file.ass>') : undefined;
  const sound = opt('audio') ? inputPath(opt('audio'), '--audio <file.wav>') : undefined;
  const fontsdir = opt('fontsdir') ? inputPath(opt('fontsdir'), '--fontsdir <dir>') : undefined;
  if (fontsdir && !ass) fail('--fontsdir is for the captions\' faces: it goes with --ass');
  const enc = run(FFMPEG, ['-hide_banner', '-encoders']).out;
  if (!/libx264/.test(enc)) fail(`this ffmpeg (${FFMPEG}) has no libx264 (H.264) encoder: install a full build (${INSTALL})`);
  if (ass && !hasFilter('ass')) fail(`this ffmpeg (${FFMPEG}) has no ass filter: it was built without libass, which draws the captions. ${INSTALL}. Or set FFMPEG to another build's path`);
  const notes: string[] = [];
  let TW = m.w, TH = m.h;
  if (opt('size')) {
    ({ W: TW, H: TH } = parseSize(opt('size')!));
    if (Math.abs(TW / TH - m.w / m.h) > 0.01 * (m.w / m.h)) fail(`--size ${TW}x${TH} has another shape than the picture (${m.w}x${m.h}): cut or render it at that shape first`);
  }
  const capRate = opt('fps') !== undefined ? rational(opt('fps')) : null, cap = capRate?.fps ?? 0;
  if (opt('fps') !== undefined && !cap) fail(`--fps ${opt('fps')}: the most frames a second, such as 30`);
  // (a download cut short, in the picture's own frames, before any conversion: at --fps 30, 48 of the 60 frames its
  // stream says at 60 fps once read as the 30 it asked for, and 0.8 s of a 1 s file was written)
  const short = shortOf(m);
  if (short) broke(`${rel(pic)}: ${short}. Nothing is written: burn a whole copy of the file`);
  // (its first frame, decoded at its time from the start, the picture taken from it by that time: a stream copy that
  // starts on an open GOP's leading frame, which doesn't decode, once opened on the frame after it a tick early)
  const start = decodeAt(m, 0, true);
  // (the captions and their faces as libass is given them: short copies of the run's own)
  const work = ass ? tmp() : '', captions = ass ? assFilter(work, ass, fontsdir) : '';
  // (--fps caps the rate everywhere in the file, not on average, by the rate rule (rateOver), from the frames'
  // timestamps: a variable rate's 120 fps burst among 12 fps footage averages under 30 and its frames 0 to 60 still
  // come at 120. Over the cap makes the whole picture a constant cap, the stretch said. Its two ends' rounding is
  // allowed for, half a tick of its clock and half a millisecond each, and one stray frame, no more: a 30 fps picture
  // timed in milliseconds steps 33 and 34 ms and passes, and on a 1/90 s clock ten gaps of two ticks, 45 fps, are
  // over. The cap only lowers a rate: a 20 fps picture stays 20)
  let capped = false;
  const within: string[] = []; // (what is said of a picture taken as within the cap, unsaid if it proves not to be)
  const closestOf = (f: Frames) => {
    const { gaps, tick } = frameGaps(f);
    let closest = Infinity;
    for (const g of gaps) closest = Math.min(closest, g);
    return { closest, tick };
  };
  const ms = (s: number) => `${(s * 1000).toFixed(1)} ms`;
  const fpsOf = (s: number) => (Number.isFinite(s) && s > 0 ? +(1 / s).toFixed(2) : 0);
  const apart = (s: number) => (Number.isFinite(s) ? `its closest frames ${ms(s)} apart` : 'a single frame');
  const clockOf = (tick: number) => (tick > 0 ? `1/${+(1 / tick).toFixed(3)} s` : 'its');
  if (cap) {
    const { closest, tick } = closestOf(m.frames!);
    const o = rateOver(m.frames!, frac(capRate!.num, capRate!.den));
    // (a picture whose own rate is over the cap, a single frame at 120 fps too, or one the rate rule finds over it)
    if (m.fps > cap + 0.01 || o.over) {
      capped = true;
      if (o.over && m.fps <= cap + 0.01) notes.push(`${stretchOf(o, 'the picture\'s')} come at ${+o.fps.toFixed(2)} fps, over --fps ${opt('fps')} (on its ${clockOf(tick)} clock; ${+m.avgFps.toFixed(3)} fps on average${m.vfr ? ', a variable rate' : ''}): made a constant ${opt('fps')} fps, so none come faster`);
    } else {
      within.push(`the picture is ${m.vfr ? `${+m.avgFps.toFixed(3)} fps on average, a variable rate` : `${+m.fps.toFixed(3)} fps`}, ${apart(closest)}: already within --fps ${opt('fps')}`);
      // (a rate under the 23 or 24 some places take at least, by the lowest-rate rule social.ts's check keeps (lowest):
      // --fps doesn't raise it. A regular 23.976 is 24 by name, not verified: Facebook documents 24 to 60 fps)
      const avg = m.avgFps || m.fps, low = lowest(m, 24), copy = `ffmpeg -i ${rel(pic)} -vf fps=30 -c:v libx264 -crf 18 <picture.30.mp4>`;
      if (low === 'ntsc') within.push(`the picture is ${+(24000 / 1001).toFixed(3)} fps, 24 by name: Facebook documents 24 to 60 fps and doesn't say whether ${+(24000 / 1001).toFixed(3)} counts; a constant 30 fps copy is safe: ${copy}, then burn that`);
      else if (low === 'under') within.push(`--fps only caps: the picture stays ${+avg.toFixed(3)} fps on average, under the 23 or 24 fps some places take at least. To raise it, make it a constant rate first, its frames repeated (${copy}), or render it at 30, then burn that`);
      notes.push(...within);
    }
  }
  if (ass) {
    const head = readText(ass);
    const rx = +(/^PlayResX:\s*(\d+)/m.exec(head)?.[1] ?? 0), ry = +(/^PlayResY:\s*(\d+)/m.exec(head)?.[1] ?? 0);
    if (rx && ry && Math.abs(rx / ry - TW / TH) > 0.01 * (TW / TH)) notes.push(`the captions were laid out for ${rx}x${ry} and the picture is ${TW}x${TH}: they come out stretched. Make them for this shape: captions --size ${TW}x${TH}`);
  }
  // (the picture from its first frame at 0 s: the captions' clock, and the sound's; pixels that aren't square made
  // square, at the size it is shown; made a constant rate `r` by the fps filter, which repeats a frame through its end,
  // a short last sample kept and a last frame held past its own end repeated through it, a steady picture at its own
  // rate keeping each frame in its slot, any other putting on slot k the frame on screen at k / r (atRate))
  const vfOf = (r: Rate | null) => {
    const vf: string[] = [...progressive(m), `settb=${m.frames!.tb}`, `trim=start_pts=${start.first}`, 'setpts=PTS-STARTPTS'];
    if (TW !== m.w || TH !== m.h || m.sar !== 1) vf.push(`scale=${TW}:${TH}:flags=lanczos`, 'setsar=1');
    if (r) vf.push(...atRate(r, m.hold, gridOf(m, r)));
    if (ass) vf.push(captions);
    // (an untagged picture is taken as HD video is, BT.709, and tagged so: players guess otherwise)
    if (!m.v?.color_space || m.v.color_space === 'unknown') vf.push('setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709');
    vf.push('format=yuv420p');
    return vf.join(',');
  };
  if (m.sar !== 1) notes.push(`the picture's pixels aren't square (${sarText(m)}: stored ${m.stored.w}x${m.stored.h}, shown ${m.w}x${m.h}): written in square pixels at ${TW}x${TH}`);
  const length = m.vdur;
  if (!(length > 0)) fail(`${rel(pic)}: no length to read, from the file or its packets' times`);
  if (m.measured) notes.push(`${rel(pic)} records no length (a WebM streamed as it was recorded, say): ${length.toFixed(3)} s, measured from its packets`);
  const aIn = sound ? media(sound, false) : undefined;
  if (sound && !aIn!.a) fail(`--audio ${opt('audio')}: no sound in it`);
  const has = sound ? true : !!m.a;
  // (CRF 18 held to 20 Mb/s: X on the web and Instagram's publishing API take 25 Mb/s at most, and a noisy picture at
  // CRF 18 alone came out at 128. The buffer, 4 Mb a second of picture up to 40, keeps even a short file's average
  // under 24 Mb/s: the encoder may spend 90% of it at once on top of the cap)
  const bufMb = clamp(4 * length, 1, 40);
  // (the sound on the picture's clock, as long as the picture to the sample: --audio from its start, the picture's own
  // where the picture plays it, a late start kept late)
  const heardIn = sound ? aIn! : m;
  // (192 kb/s and no more: Instagram's publishing API gives AAC at 128 kb/s, which may be a ceiling)
  const AAC = ['-c:a', 'aac', '-profile:a', 'aac_low', '-b:a', '192k', '-ar', String(SR), '-ac', '2'];
  // (an ordinary MP4, every sample of the sound kept: ffmpeg writes an edit list per track, the picture's to hide its
  // B-frames' delay, the sound's to hide the AAC encoder's 1024 samples of priming, and every place takes it by hand.
  // --no-edit-lists, for the publishing APIs that refuse them: no B-frames, so the picture's frames start at 0 as they
  // are shown, and the finished file is copied with none, which moves the whole file 1024 samples (21 ms) later behind
  // the priming, picture and sound together, every sample kept, the file 21 ms longer. The copy comes last: a sound
  // encoded again for its true peak beside a picture copied from a file with no edit lists would be moved a second
  // time, the picture only, 21 ms out of step. Leaving out the sound's first 1024 samples for the priming instead kept
  // the length and erased an opening attack (a click at 2-18 ms gone, its true peak -1.5 dBTP down to -14.3). No
  // B-frames cost a quarter more bytes on rendered motion graphics at CRF 18 (8.07 MB against 6.23 for 8 s of
  // 1080p60), about none on camera footage)
  const noEdits = opts.has('no-edit-lists');
  let part = ''; // (a new file of its own, made at the first encode: claim)
  // (no -t: the picture ends at its frames (-frames:v), the sound at its samples (soundOn). ffmpeg's -t left out a
  // constant rate's last frame: 239 frames at 60 fps written at 30 were 119 of 120 under -t 3.983333)
  const tail = ['-movflags', '+faststart', '-f', 'mp4'];
  // (a steady picture is written at its own constant rate, which changes none of its frames and repeats a last one
  // held past its rate's frame through its end: an encode with B-frames keeps no last frame's duration, so 60 frames
  // at 30 fps, the last shown from 1.967 to 3 s, came out a 2 s picture. A variable rate is kept as it is, unless its
  // last frame is held so: then it is made the constant rate a cut makes, said)
  const held = lastShows(m), ownRate = !m.vfr || held > 1.5 / m.fps ? m.rate : null;
  if (held > 1.5 / m.fps) notes.push(`its last frame shows ${held.toFixed(3)} s, to the picture's end at ${length.toFixed(3)} s: repeated through it${m.vfr && !capped ? `, the picture made a constant ${m.rate!.text} fps (its variable rate: a frame repeated or left out where it changes)` : ''}`);
  // (the frames an encode writes, derived once, before it: a steady picture at its own rate, uncapped or at an --fps
  // that is its rate, the count snap and cut give it (steadyFrames: its frames, a last one held as many as it shows
  // for; a short last sample its own slot, so 60 frames at 30 fps whose last lasts 1/120 s, one or two of them 40
  // ticks of 1/15360 s late, are 60, not the 59 that 1.975 s rounds to, which lost the last frame, at --fps 30 too);
  // at another --fps, or a variable rate made constant, the picture's length at that rate rounded half up (framesAt:
  // 59 frames at 60 fps, 0.983 s, are 30 at 30; 239 are 120); else its own frames. The encode bounded by that count,
  // and the sound as long as the picture it makes, to the sample. A picture too short for one frame at the rate is
  // refused before anything is written, and so, above, is one whose stream says frames its packets don't hold)
  let made: Rate | null = null; // (the constant rate the picture was last written at, none for its own variable one)
  let want = 0, outLen = length;
  let snd: ReturnType<typeof soundOn> | undefined;
  const encode = (fps: boolean) => {
    made = fps ? capRate! : ownRate;
    want = !made ? m.frames!.pts.length : !m.vfr && sameRate(made, m.rate) ? steadyFrames(m) : framesAt(m, made);
    if (want < 1) fail(`${rel(pic)} is ${m.frames!.pts.length} frame${m.frames!.pts.length === 1 ? '' : 's'}, ${length.toFixed(3)} s: ${+(length * made!.fps).toFixed(3)} of a frame at ${made!.text} fps, which rounds (half up) to no frame, so nothing is written. Burn it without --fps, or a longer picture`);
    outLen = made ? want * made.den / made.num : length;
    snd = has ? soundOn(heardIn, 0, outLen) : undefined;
    part ||= claim(out);
    const args = [...WHOLE, '-i', pic, ...(sound ? ['-i', sound] : []), '-map', `0:${m.v.index}`, ...(has ? ['-map', sound ? `1:${aIn!.a.index}` : `0:${m.a.index}`] : []),
      '-vf', vfOf(made), '-frames:v', String(want), '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'medium', '-crf', '18', '-maxrate', `${MAX_MBPS}M`, '-bufsize', `${+bufMb.toFixed(2)}M`, '-pix_fmt', 'yuv420p',
      ...(noEdits ? ['-bf', '0'] : []), '-g', String(Math.max(1, Math.round(2 * (made ? made.fps : m.fps)))), '-flags', '+cgop',
      ...(snd ? ['-af', snd.filter, ...AAC] : []), ...tail, part];
    ffmpeg(args, `burning ${rel(out)}`, part);
  };
  encode(capped);
  // (the cap read on what was written, by the rate rule on its own clock, with none of the source's slack. A source
  // within the cap only by its own clock's rounding (on a 1/75 s clock, frames 2 and 3 ticks apart by turns, a frame
  // a tick late now and then: 6.7 ms ahead of 30 fps at most, within the 14.3 ms its two ends' rounding allows there)
  // is over it on the finer clock it is written on: encoded again, made a constant --fps, and read again)
  let fastest = '';
  if (cap) {
    const capL = frac(capRate!.num, capRate!.den);
    let wf = readFrames(part, media(part).v), o = rateOver(wf, capL), { closest, tick } = closestOf(wf);
    if (o.over && !capped) {
      for (const x of within) notes.splice(notes.indexOf(x), 1);
      notes.push(`the picture is within --fps ${opt('fps')} only by its own clock's rounding: written on a ${clockOf(tick)} clock ${stretchOf(o)} came at ${+o.fps.toFixed(2)} fps, so it was encoded again, made a constant ${opt('fps')} fps`);
      capped = true;
      encode(true);
      wf = readFrames(part, media(part).v); o = rateOver(wf, capL); ({ closest, tick } = closestOf(wf));
    }
    if (o.over) {
      rmSync(part, { force: true });
      broke(`the encoded picture's ${stretchOf(o, '').trim()} come at ${+o.fps.toFixed(2)} fps on its ${clockOf(tick)} clock, over --fps ${opt('fps')}: ${rel(out)} isn't written`);
    }
    // (its closest frames, said: at most the rate they make, or within its clock's rounding or one stray frame, which
    // the rate rule allows, when they are closer than 1/cap by more than half a tick)
    const tight = closest < 1 / cap - tick / 2 - 1e-6;
    const rounded = closest < 1 / cap - 1e-6 ? `, its ${clockOf(tick)} clock's rounding allowed` : '';
    fastest = !Number.isFinite(closest) ? ` (a single frame, within --fps ${opt('fps')})`
      : tight ? `, within --fps ${opt('fps')} (${apart(closest)}, ${fpsOf(closest)} fps there: its ${clockOf(tick)} clock's rounding or a stray frame, which the rate rule allows)`
      : `, at most ${fpsOf(closest)} fps (${apart(closest)}, within --fps ${opt('fps')}${rounded})`;
  }
  // (the frames written, counted as a player shows them: the picture's own, or at a constant rate as many as it shows
  // for, its last frame to its end (its length at the rate, rounded half up); any other count isn't left as the file:
  // a picture shorter than its sound isn't published. The sound's encodes below copy them)
  const r = made as Rate | null, wrote = media(part, true, true).frames!.pts.length;
  if (wrote !== want) {
    rmSync(part, { force: true });
    broke(`ffmpeg wrote ${wrote} frames of the ${want} ${r ? `the picture shows for at a constant ${r.text} fps (${length.toFixed(3)} s, rounded half up)` : `the picture has (a variable rate: frames closer than the clock ffmpeg writes it on, 1/${+(rational(m.v?.r_frame_rate)?.fps ?? m.fps).toFixed(3)} s, are left out)`}: ${rel(out)} isn't written${r ? '' : `. --fps makes it a constant rate (--fps 30)`}`);
  }
  // the delivered file's true peak at or under -1 dBTP: the AAC encode moves it (1.6 dB over the WAV's measured on
  // speech over music, more on bursts of noise, and not in step with the gain), so it is read on the encoded file, and
  // while it is over, the sound alone is encoded again from its source, quieter by the excess and 0.5 dB, the picture
  // copied
  const TP_MAX = -1.0, TRIES = 4;
  let peak = NaN;
  if (snd) {
    const sndFilter = snd.filter;
    peak = loudness(part).TP;
    if (peak > TP_MAX) {
      const work = tmp();
      try {
        let gain = 0;
        for (let k = 1; k <= TRIES && peak > TP_MAX && snd; k++) {
          const was = peak;
          gain -= was - TP_MAX + 0.5;
          const again = path.join(work, 'again.mp4');
          ffmpeg([...WHOLE, '-i', part, ...snd.input, '-map', '0:v:0', '-map', `1:${heardIn.a.index}`, '-c:v', 'copy', '-af', `${sndFilter},volume=${gain.toFixed(2)}dB`, ...AAC, ...tail, again],
            `encoding ${rel(out)}'s sound again`);
          peak = loudness(again).TP;
          copyFileSync(again, part);
          notes.push(`the AAC encode took the true peak to ${db(was, 'dBTP')}, over ${TP_MAX} dBTP: the sound encoded again (try ${k} of ${TRIES}), ${gain.toFixed(2)} dB from its source, the picture as it was: ${db(peak, 'dBTP')}`);
        }
      } finally { drop(work); }
      if (peak > TP_MAX) {
        rmSync(part, { force: true });
        broke(`the encoded sound's true peak is still ${db(peak, 'dBTP')} after ${TRIES} encodes, each quieter, over the ${TP_MAX} dBTP ceiling: ${rel(out)} isn't written.\n${notes.filter((x) => x.startsWith('the AAC encode')).map((x) => `  ${x}`).join('\n')}\nA quieter --audio (audio --target a few LU lower) is the next thing to try`);
      }
    }
  }
  if (noEdits) {
    // (the finished file copied with no edit list in any track, each read back from its index)
    const work = tmp();
    try {
      const bare = path.join(work, 'bare.mp4');
      ffmpeg(['-i', part, '-map', '0', '-c', 'copy', '-use_editlist', '0', '-movflags', '+faststart', '-f', 'mp4', bare], `copying ${rel(out)} with no edit lists`);
      const left = editLists(bare);
      if (left) {
        rmSync(part, { force: true });
        broke(`this ffmpeg (${FFMPEG}) wrote edit lists in ${left} track${left === 1 ? '' : 's'} though told to write none (-use_editlist 0): ${rel(out)} isn't written`);
      }
      copyFileSync(bare, part);
    } finally { drop(work); }
  }
  place(part, out);
  const got = media(out);
  if (noEdits) notes.push(`no edit lists, for the publishing APIs that refuse them (Instagram's and Threads'): no B-frames${snd ? `, and the whole file 1024 samples (${(1024 / SR * 1000).toFixed(1)} ms) later behind the AAC encoder's priming, picture and sound together, every sample kept: ${got.vdur.toFixed(3)} s against the picture's ${outLen.toFixed(3)}` : ''}`);
  if (has) {
    const span = soundSpan(heardIn);
    if (span.start > 0.01) notes.push(`the sound starts ${span.start.toFixed(3)} s in${sound ? ` (${rel(sound)}'s own clock)` : ', after the picture\'s first frame'}: kept there, silence before it`);
    if (Math.abs(span.end - outLen) > 1 / m.fps) notes.push(span.end > outLen ? `the sound is ${(span.end - outLen).toFixed(2)} s longer than the picture: cut at the picture's end` : `the sound is ${(outLen - span.end).toFixed(2)} s shorter than the picture: silence after it`);
  }
  if (!has) notes.push('no sound: the picture has none and no --audio was given');
  const bytes = Bun.file(out).size, mb = (bytes / 1e6).toFixed(1);
  // the bitrate, measured on the file: the whole file's average (what the places that post it count), and the picture's
  const fileMbps = got.duration > 0 ? bytes * 8 / got.duration / 1e6 : NaN;
  const picMbps = +got.v?.bit_rate > 0 ? +got.v.bit_rate / 1e6 : NaN;
  const mbps = (x: number) => (Number.isFinite(x) ? `${x.toFixed(x < 1 ? 2 : 1)} Mb/s` : 'unknown');
  if (fileMbps > POST_MBPS) notes.push(`${mbps(fileMbps)} on average, over the ${POST_MBPS} Mb/s X on the web and Instagram's publishing API take: a smaller --size, or a picture with less noise or grain`);
  console.log(`burn: ${rel(pic)}${ass ? ` + ${rel(ass)}` : ''}${sound ? ` + ${rel(sound)}` : ''} -> ${rel(out)}`);
  console.log(`  ${got.w}x${got.h}, ${+got.fps.toFixed(3)} fps${fastest}, ${got.vdur.toFixed(3)} s, H.264 ${got.v?.profile ?? ''} ${got.v?.pix_fmt ?? ''}, ${got.a ? `AAC ${got.a.sample_rate} Hz ${got.a.channels} ch, true peak ${db(peak, 'dBTP')}` : 'no sound'}, ${mb} MB, ${wrote} frames`);
  console.log(`  bitrate ${mbps(fileMbps)} on average, the picture ${mbps(picMbps)} (held near ${MAX_MBPS}; X on the web and Instagram's publishing API take ${POST_MBPS} at most)`);
  for (const x of notes) console.log(`  note: ${x}`);
  console.log(`  check it: bun <skill>/scripts/shorts.ts check ${rel(out)}; look at it: sheet ${rel(out)} --guides --out <file.png>`);
  if (work) drop(work);
}

// ---------------------------------------------------------------------------------------------------------------
// sheet

function sheet() {
  const src = inputPath(positional[0], 'the file: sheet <file.mp4> --out <file.png>');
  const out = outPath('file.png');
  const m = media(src);
  let times: number[];
  if (opt('times')) {
    if (opt('n')) fail('--n or --times, not both');
    times = opt('times')!.split(',').map((x) => { const s = parseClock(x); if (s === undefined) fail(`--times ${opt('times')}: seconds or m:ss, separated by commas`); return s; });
  } else {
    const n = numOpt('n', 8, (x) => Number.isInteger(x) && x >= 1 && x <= 48, 'how many frames, 1 to 48');
    times = Array.from({ length: n }, (_, i) => (i + 0.5) * m.vdur / n);
  }
  times = times.map((t) => clamp(t, 0, Math.max(0, m.vdur - 1 / (m.fps || 30))));
  const portrait = m.h > m.w;
  const tw = portrait ? 360 : 640, th = even(tw * m.h / m.w), band = 28, pad = 8;
  const cols = Math.min(times.length, portrait ? 4 : 3), rows = Math.ceil(times.length / cols);
  const guides = opts.has('guides');
  // the guides, on the frame at its own size (so they scale down with it): 1080x1920's numbers as fractions of a
  // vertical, square or 4:5 frame (the sides of its width, the heights of its height), as captions places them
  const vertical = m.h >= m.w;
  const sx = m.w / 1080, sy = m.h / 1920, t = Math.max(2, Math.round(m.w / 180));
  const rect = (x0: number, y0: number, x1: number, y1: number, color: string, th2: number | 'fill' = t) =>
    `drawbox=x=${Math.round(x0)}:y=${Math.round(y0)}:w=${Math.round(x1 - x0)}:h=${Math.round(y1 - y0)}:color=${color}:t=${th2}`;
  const cb = captionBox(m.w, m.h);
  const marks = !guides ? [] : vertical ? [
    rect(48 * sx, 288 * sy, m.w - 192 * sx, m.h - 672 * sy, 'yellow'),                          // Google's vertical ad safe zone
    rect(0.06 * m.w, 0.14 * m.h, 0.94 * m.w, 0.65 * m.h, 'cyan'),                                // Meta's Reels ads
    rect(120 * sx, 240 * sy, m.w - 120 * sx, m.h - 660 * sy, 'magenta'),                         // TikTok ads (third-party reading)
    rect(780 * sx, 840 * sy, m.w - 120 * sx, m.h - 660 * sy, 'magenta@0.35', 'fill'),            // TikTok's buttons: from x 780, below y 840
    // the captions' box (three lines tall)
    rect(cb.left, m.h - cb.bottom - 3 * cb.px, m.w - cb.right, m.h - cb.bottom, 'white', Math.max(1, Math.round(t / 2))),
  ] : [rect(0.05 * m.w, 0.05 * m.h, 0.95 * m.w, 0.95 * m.h, 'yellow')];                          // 90% title-safe (SMPTE ST 2046-1)
  // (each time's frame as shown, read from where that frame starts: a frame held across the time, as a last one held
  // to the picture's end, starts before it, and a seek to the time itself passes it by)
  const shownTimes = m.frames ? frameTimes(m).times : undefined;
  // (each frame decoded where it is and taken by its time there, checked (decodeAt): a seek to an open GOP's leading
  // frame began at the keyframe after it and gave that keyframe)
  const frameAt = (t: number) => {
    if (!shownTimes) return { input: ['-ss', Math.max(0, t).toFixed(6)], take: [] as string[] };
    const s = decodeAt(m, Math.max(0, lowerBound(shownTimes, t + 1e-6) - 1));
    return { input: seekArgs(s.seek), take: [`settb=${m.frames!.tb}`, `trim=start_pts=${s.first}`] };
  };
  const work = tmp();
  try {
    times.forEach((at, i) => {
      // (the guides on the picture as it is shown: square pixels first)
      const x = frameAt(at);
      ffmpeg(['-loglevel', 'error', ...x.input, '-i', src, '-map', `0:${m.v.index}`, '-frames:v', '1',
        '-vf', [...x.take, ...squarePixels(m), ...marks, `scale=${tw}:${th}`, 'setsar=1', `pad=iw:ih+${band}:0:${band}:color=0x1c1c1c`].join(','),
        '-update', '1', path.join(work, `${String(i + 1).padStart(3, '0')}.png`)], `reading the frame at ${at.toFixed(2)} s`);
    });
    const labels = times.map((at, i) => label(`${at.toFixed(2)} s`, pad + (i % cols) * (tw + pad) + 6, pad + Math.floor(i / cols) * (th + band + pad) + 5, 18));
    const sheetH = pad + rows * (th + band + pad);
    const legend = !guides ? [] : vertical ? [
      'yellow  Google ads: 288 top, 672 bottom, 48 left, 192 right',
      'cyan  Meta Reels ads: 14% top, 35% bottom, 6% sides',
      'magenta  TikTok ads: 240 top, 660 bottom, 120 sides, buttons',
      '    from x 780 below y 840 (third-party readings, approximate)',
      'white  the captions\' box',
      `ad-overlay guides${m.w === 1080 && m.h === 1920 ? '' : ' (1080x1920\'s, scaled)'}, not the platforms' rules for posts`,
    ] : ['yellow  90% title-safe area (SMPTE ST 2046-1)'];
    const legendH = legend.length ? legend.length * 24 + 12 : 0;
    // (a sheet of one or two frames is widened for its legend's lines)
    const tile = `tile=${cols}x${rows}:padding=${pad}:margin=${pad}:color=0x1c1c1c${legendH ? `,pad=w=${filterValue('max(iw,500)')}:h=ih+${legendH}:x=0:y=0:color=0x1c1c1c` : ''}`;
    const legendLabels = legend.map((l, i) => label(l, pad + 4, sheetH + 6 + i * 24, 16, i === legend.length - 1 ? '0xbbbbbb' : 'white'));
    const part = claim(out);
    const args = (lab: boolean) => ['-loglevel', 'error', '-framerate', '1', '-i', path.join(work, '%03d.png'), '-vf',
      lab ? [tile, ...labels, ...legendLabels].join(',') : tile, '-frames:v', '1', '-update', '1', part];
    let labelled = hasFilter('drawtext') && run(FFMPEG, ['-nostdin', '-hide_banner', '-y', ...args(true)]).code === 0;
    if (!labelled) ffmpeg(args(false), 'tiling the sheet', part);
    place(part, out);
    console.log(`sheet: ${rel(src)} (${m.w}x${m.h}, ${m.vdur.toFixed(2)} s) -> ${rel(out)}: ${times.length} frame${times.length === 1 ? '' : 's'} at ${times.map((x) => x.toFixed(2)).join(', ')} s`);
    if (!labelled) console.log(`  no labels: this ffmpeg has no drawtext (or no face for it); the frames are in that order, left to right${guides ? `; the guides: ${legend.map((l) => l.trim()).join('; ')}` : ''}`);
    else if (guides) console.log(`  guides: ${legend.map((l) => l.trim()).join('; ')}`);
  } finally { drop(work); }
}

// ---------------------------------------------------------------------------------------------------------------
// check

/** The top-level boxes of an MP4, in order (ftyp, moov, mdat ...): faststart puts moov before mdat. */
function topBoxes(file: string): string[] {
  const fd = openSync(file, 'r');
  try {
    const size = fstatSync(fd).size, buf = Buffer.alloc(16), out: string[] = [];
    let pos = 0;
    while (pos + 8 <= size && out.length < 100) {
      readSync(fd, buf, 0, 16, pos);
      let len = buf.readUInt32BE(0);
      const type = buf.toString('latin1', 4, 8);
      if (len === 1) len = Number(buf.readBigUInt64BE(8));
      else if (len === 0) len = size - pos;
      if (len < 8) break;
      out.push(type);
      pos += len;
    }
    return out;
  } finally { closeSync(fd); }
}
/** How many of an MP4's tracks carry an edit list (moov > trak > edts > elst), from its index alone. */
function editLists(file: string): number {
  const fd = openSync(file, 'r');
  let b = Buffer.alloc(0);
  try {
    // (the moov box, found among the top-level boxes and read whole; the media isn't read)
    const size = fstatSync(fd).size, head = Buffer.alloc(16);
    for (let pos = 0; pos + 8 <= size;) {
      readSync(fd, head, 0, 16, pos);
      let len = head.readUInt32BE(0);
      const type = head.toString('latin1', 4, 8);
      if (len === 1) len = Number(head.readBigUInt64BE(8)); else if (len === 0) len = size - pos;
      if (len < 8) break;
      if (type === 'moov') { b = Buffer.alloc(Math.min(len, size - pos)); readSync(fd, b, 0, b.length, pos); break; }
      pos += len;
    }
  } finally { closeSync(fd); }
  let n = 0;
  const walk = (s: number, e: number, p: string) => {
    for (let pos = s; pos + 8 <= e;) {
      let len = b.readUInt32BE(pos), hdr = 8;
      const type = b.toString('latin1', pos + 4, pos + 8);
      if (len === 1) { len = Number(b.readBigUInt64BE(pos + 8)); hdr = 16; } else if (len === 0) len = e - pos;
      if (len < hdr || pos + len > e) break;
      const at = p ? `${p}/${type}` : type;
      if (at === 'moov/trak/edts/elst') n++;
      else if (at === 'moov' || at === 'moov/trak' || at === 'moov/trak/edts') walk(pos + hdr, pos + len, at);
      pos += len;
    }
  };
  walk(0, b.length, '');
  return n;
}
/** The luma of a file's first or last frame: its brightest pixel and its mean (signalstats, 8-bit). The last read
 *  from `lastAt` (the last frame's time, seconds from the file's start) less a quarter second, else from half a second
 *  before the file's end. `index`: the picture media() read. */
function frameLuma(file: string, which: 'first' | 'last', index: number, lastAt?: number): { max: number; avg: number } | null {
  const args = which === 'first' ? ['-i', file, '-frames:v', '1']
    : lastAt !== undefined && Number.isFinite(lastAt) ? [...seekArgs(lastAt - 0.25), '-i', file] : ['-sseof', '-0.5', '-i', file];
  const r = run(FFMPEG, ['-nostdin', '-hide_banner', '-nostats', ...args, '-map', `0:${index}`, '-vf', 'signalstats,metadata=print', '-f', 'null', '-']);
  const maxes = [...r.err.matchAll(/lavfi\.signalstats\.YMAX=(\d+)/g)], avgs = [...r.err.matchAll(/lavfi\.signalstats\.YAVG=([\d.]+)/g)];
  if (!maxes.length) return null;
  const k = which === 'first' ? 0 : maxes.length - 1;
  return { max: +maxes[k][1], avg: +(avgs[Math.min(k, avgs.length - 1)]?.[1] ?? 0) };
}

function check() {
  const file = inputPath(positional[0], 'the file: check <file.mp4>');
  const m = media(file, false, true);
  let fails = 0, warns = 0;
  const ok = (s: string) => console.log(`ok    ${s}`);
  const warn = (s: string) => { warns++; console.log(`WARN  ${s}`); };
  const bad = (s: string) => { fails++; console.log(`FAIL  ${s}`); };
  console.log(`check: ${rel(file)}`);
  const v = m.v, F = m.fps;
  if (!v) bad('no picture');
  else {
    // length, against the stretch it was cut from
    const a = seconds('from'), b = seconds('to');
    if ((a === undefined) !== (b === undefined)) fail('--from and --to go together: the stretch the file was cut from');
    // (its frames counted on its packets as a player shows them, not its length times a rate: a steady 61 fps that
    // ffprobe guesses is a varying 60 has 244 frames in 4 s, not 240, and a stream-copied cut's 60 frames at 30 fps
    // aren't the 180 with the 120 its edit list hides; and its rate, a varying one's average (its frames over its
    // length, 18.25 fps for 73 frames in 4 s that ffprobe calls 30), not the common rate nearest, and that average
    // too where it is another than its steady rate's, as when its last frame is held; a rate no whole or television
    // one said as the one the clocks can't tell it from (snapRate: 1024/17 as 60), which no verdict reads). Its frames
    // one per time shown, as every rate reads them; the encoded count said beside them where one is repeated a
    // microsecond or less after the one before
    const ft = m.frames ?? readFrames(file, v);
    const frames = ft.shown.length, encoded = ft.pts.length;
    const counted = `${frames} frames${encoded !== frames ? `, ${encoded} encoded: ${encoded - frames} a microsecond or less after the one before, that frame shown twice` : ''}`;
    const isAvg = m.avgFps > 0 && (m.vfr || Math.abs(m.avgFps - F) > 0.01 * F);
    let shownFps = isAvg ? m.avgFps : F;
    // (that rate as a fraction, for the rate rule: the file's own average, its steady rate, or the one said)
    let ownL = isAvg ? averageOf(m) : m.rate ? frac(m.rate.num, m.rate.den) : null;
    const nice = (x: number) => Math.abs(x - Math.round(x)) < 1e-6 || [24, 30, 48, 60, 120].some((c) => Math.abs(x - c * 1000 / 1001) < 1e-6);
    const said = m.vdur > 0 && !nice(shownFps) ? snapRate(frames, m.vdur, frameGaps(ft).tick) : 0;
    if (said > 0 && nice(said) && Math.abs(said - shownFps) <= 0.01 * shownFps) {
      shownFps = said;
      ownL = Number.isInteger(said) ? frac(said) : frac(Math.round(said * 1.001) * 1000, 1001);
    }
    if (a !== undefined && b !== undefined) {
      const want = b - a, off = m.vdur - want;
      // (a file with no edit lists, as burn --no-edit-lists writes for the publishing APIs, is longer by the AAC
      // encoder's 1024 samples of priming, which an edit list would hide: they come ahead of picture and sound alike)
      const priming = m.a?.codec_name === 'aac' && /mp4/.test(String(m.format.format_name ?? '')) && editLists(file) === 0 ? 1024 / (+m.a.sample_rate || SR) : 0;
      if (Math.abs(off) <= 1 / F + 1e-3) ok(`length ${m.vdur.toFixed(3)} s (${counted}), the stretch's ${want.toFixed(3)} s to a frame`);
      else if (priming && Math.abs(off - priming) <= 1 / F + 1e-3) ok(`length ${m.vdur.toFixed(3)} s (${counted}), the stretch's ${want.toFixed(3)} s to a frame and the AAC encoder's ${(priming * 1000).toFixed(1)} ms of priming, which a file with no edit lists carries ahead of picture and sound`);
      else bad(`length ${m.vdur.toFixed(3)} s: the stretch ${a}-${b} s is ${want.toFixed(3)} s, ${Math.abs(off).toFixed(3)} s ${off > 0 ? 'longer' : 'shorter'} (${Math.round(Math.abs(off) * shownFps)} frames)`);
    } else ok(`length ${m.vdur.toFixed(3)} s (${counted})`);
    // (a download cut short: its stream says half a frame or more past what its packets reach (shortOfStream, the
    // rule social.ts's check keeps), as cut and burn refuse it; its length above is what its packets hold)
    const cutShort = shortBy(m);
    if (cutShort) bad(`the stream says ${fix(cutShort.says)} s, its packets reach ${fix(cutShort.reach)} s: a download cut short? (${cutShort.all} frames at ${m.rate!.text} fps said, ${cutShort.holds} held; cut and burn refuse it)`);
    if (m.vdur > 180) warn(`over 3 minutes: YouTube doesn't count it as a Short, Instagram doesn't recommend a reel that long to new viewers`);
    // size (its shape as shown)
    const shape = Math.abs(m.w / m.h - 9 / 16) < 0.01 ? '9:16' : Math.abs(m.w / m.h - 16 / 9) < 0.01 ? '16:9' : Math.abs(m.w / m.h - 1) < 0.01 ? '1:1' : Math.abs(m.w / m.h - 4 / 5) < 0.01 ? '4:5' : `${(m.w / m.h).toFixed(3)}:1`;
    const sw = m.stored.w, sh = m.stored.h;
    if (sw % 2 || sh % 2) bad(`size ${sw}x${sh}: odd, which H.264 players refuse`);
    else if (m.sar !== 1) warn(`size ${sw}x${sh} in pixels that aren't square (${sarText(m)}), shown ${m.w}x${m.h} (${shape}): an app that ignores the pixels' shape shows it stretched. burn writes square pixels`);
    else ok(`size ${m.w}x${m.h} (${shape})`);
    // frame rate: the fastest the file holds, by its frames' timestamps (rateOver, THE RATE RULE social.ts's check
    // keeps too): over a limit when a stretch of its frames gets ahead of a clock ticking at it by more than its two
    // ends' slack, one stray frame set aside in an irregular picture, the stretch that decides it named (its frames,
    // and their rate when it is faster than the file's). Never the average or the stream's rate in its place: a 120
    // fps burst among 12 fps footage averages under 31. A variable rate is its frames off every steady rate's grid,
    // not ffprobe's two rates apart (a steady 66 fps on a millisecond clock, which it calls 132; a cut's 30 fps beside
    // the 120 it hides)
    if (m.vfr) warn(`frame rate ${+m.avgFps.toFixed(3)} fps on average, a variable rate (${m.irregular || 'its frames on no steady rate'}), which some apps play unevenly`);
    const at60 = rateOver(ft, frac(60)), at40 = rateOver(ft, frac(40));
    const own = shownFps > 0 && ownL ? rateOver(ft, ownL) : undefined;
    // (the rate said is the stretch's that decides it, when it is faster than the file's own)
    const upTo = (o: Over) => (o.fps > shownFps * 1.005 + 0.01 ? `, up to ${+o.fps.toFixed(2)} fps` : '');
    if (at60.over) bad(`frame rate ${+shownFps.toFixed(3)} fps${upTo(at60)}: over 60 (${stretchOf(at60)}), more than the destinations play (burn --fps 30 makes it constant)`);
    else ok(`frame rate ${+shownFps.toFixed(3)} fps${own?.over ? upTo(own) : ''}${at40.over ? ` (X on the web takes 40 at most, ${stretchOf(at40)}${upTo(at40)} over it: burn --fps 30 for it)` : ''}`);
    // codecs
    if (v.codec_name !== 'h264') bad(`video codec ${v.codec_name}: the destinations all take H.264 (burn writes it)`);
    else if (!/^high$/i.test(v.profile ?? '')) warn(`H.264 profile ${v.profile}: burn writes High, which every destination takes`);
    else ok(`H.264 High${v.level ? `, level ${(v.level / 10).toFixed(1)}` : ''}`);
    if (v.pix_fmt !== 'yuv420p') bad(`pixel format ${v.pix_fmt}: phones play yuv420p (8-bit 4:2:0); others fail or are converted`);
    else ok('pixel format yuv420p');
  }
  // the index at the front
  const boxes = topBoxes(file);
  const moov = boxes.indexOf('moov'), mdat = boxes.indexOf('mdat');
  if (moov < 0) bad(`no moov box among ${boxes.slice(0, 6).join(', ') || 'none'}: not a complete MP4`);
  else if (mdat >= 0 && moov > mdat) bad('the index (moov) is after the media (mdat): it plays only once downloaded. ffmpeg -movflags +faststart puts it in front (burn does)');
  else ok('faststart: the index (moov) is before the media');
  // sound
  const a = m.a;
  if (!a) warn('no sound');
  else {
    const parts = [`${a.codec_name}${a.profile ? ` ${a.profile}` : ''}`, `${a.sample_rate} Hz`, `${a.channels} channel${a.channels === 1 ? '' : 's'}`];
    if (a.codec_name !== 'aac') bad(`audio ${parts.join(', ')}: the destinations take AAC`);
    else if (+a.sample_rate !== 48000 && +a.sample_rate !== 44100) warn(`audio ${parts.join(', ')}: 48 kHz (or 44.1) is what the destinations take`);
    else if (a.channels !== 2) warn(`audio ${parts.join(', ')}: stereo is what the destinations expect`);
    else ok(`audio ${parts.join(', ')}`);
    const l = loudness(file, a.channels === 1, a.index);
    const level = `${db(l.I, 'LUFS')} integrated, true peak ${db(l.TP, 'dBTP')}`;
    // (silence can be meant, a passage with no sound: a review item, not a fault of the file)
    if (!(l.I > SILENT)) warn(`sound: silent (${level}): to look at. Fine for a passage meant to be silent; otherwise its sound is missing (burn --audio, or the picture's own track)`);
    else if (l.TP > -1.0) bad(`sound: ${level}: over the -1 dBTP ceiling the delivered file keeps, so a platform's own encode can clip it${l.TP >= 0 ? ' (and it clips once decoded)' : ''}. Make it with burn (its picture, --audio its sound): burn reads the true peak after the AAC encode and encodes the sound again, quieter, until it is at or under -1 dBTP`);
    else if (Math.abs(l.I - -14) > 2) warn(`sound: ${level}: platforms play about -14 LUFS, turning louder files down and quieter ones mostly not up (audio --target -14)`);
    else ok(`sound: ${level}`);
  }
  // first and last frames: black can be meant (a fade in or out), so each is a review item, with why it matters
  // (the last frame from where it starts, as a player shows it: one held for a second starts a second before the end)
  let lastAt: number | undefined;
  if (m.frames) { const [n, d] = m.frames.tb.split('/').map(Number); lastAt = m.frames.pts[m.frames.pts.length - 1] * n / d - (+m.format.start_time || 0); }
  if (v) for (const which of ['first', 'last'] as const) {
    const y = frameLuma(file, which, v.index, lastAt);
    if (!y) warn(`${which} frame: couldn't read it`);
    else if (y.max <= 32) warn(`${which} frame is black (brightest pixel ${y.max} of 255): to look at. ${which === 'first' ? 'The first frame is what a feed shows before play where no cover is set, and what some apps take for the cover' : 'The short ends on nothing, and a loop back to its start shows a black flash'}; fine where a fade is meant`);
    else ok(`${which} frame isn't black (brightest pixel ${y.max}, mean ${y.avg.toFixed(0)})`);
  }
  console.log(fails ? `\n${fails} failure${fails === 1 ? '' : 's'}${warns ? `, ${warns} warning${warns === 1 ? '' : 's'}` : ''}` : `\npasses${warns ? `, ${warns} warning${warns === 1 ? '' : 's'}` : ''}`);
  if (fails) process.exit(1);
}

// ---------------------------------------------------------------------------------------------------------------

await ({ snap, words, shots, cut, audio, captions, burn, sheet, check } as Record<string, () => void | Promise<void>>)[mode]();
