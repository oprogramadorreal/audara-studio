# The places

What each place takes and shows, as its own pages said on 2026-12-11 (a few numbers come from reliable
reporting where the place publishes none: marked "reported"). These pages change often: when a composer says
otherwise, it wins, and the date here gets updated. `social.ts` holds the same numbers in one table.

Contents: One file for all · The words · Covers · Captions · Audio tracks and languages · AI labels · YouTube
Shorts · Instagram · TikTok · X · Facebook · LinkedIn · Threads · Bluesky · Sources

## One file for all

One 9:16 master plays everywhere: MP4, H.264 High, yuv420p, progressive, a closed GOP, the index at the front
(faststart), AAC-LC stereo 48 kHz (Facebook's Reels API asks for 128 kbps or more; shorts' burn writes 192), square pixels, the picture held near
20 Mb/s (X's web upload and Instagram's posting API take 25 Mbps at most), a fixed 30 or 60 fps (never over 60; Threads needs 23 or more,
Facebook's Reels API 24), 1080x1920. Through Instagram's and Threads' publishing APIs, which take no edit lists, a copy
with none goes up instead: `shorts.ts burn <name>.<version>.mp4 --no-edit-lists --out <name>.<version>.api.mp4`.
Its length is what differs most:

| Place | Longest | Biggest file | Notes |
|---|---|---|---|
| YouTube Shorts | 3:00 | | over 1:00 with any copyright claim: blocked everywhere |
| Instagram | 20 min (app; the publishing API: 3 s to 15 min) | 300 MB (API) | over 3:00: shown only to followers; the publishing API takes 1920 px wide and 25 Mbps of video at most, shapes from 0.01:1 to 10:1 |
| TikTok | 60 min (the posting API: 10 min) | 30 GB (Studio Web; the posting API: 4 GB) | Creator Rewards pays only over 1:00; the posting API takes 360 to 4096 px a side (the app and Studio Web give no size limit; the web upload asks for 720x1280 or more) |
| X | 2:20 free, longer with Premium (X's API: 0.5 s to 20 min, 6 hours with Premium or verified) | 512 MB free | web upload: at most 1920x1200 or 1200x1900, 40 fps, 25 Mbps of video, shapes 1:2.39 to 2.39:1 |
| Facebook | no limit for Reels in the app (the Reels publishing API: 3 to 90 s) | | the Reels publishing API takes 540x960 at least, a fixed 24 to 60 fps, AAC-LC stereo at 48 kHz and 128 kbps or more |
| LinkedIn | 15 min | 5 GB | |
| Threads | 5 min | 1 GB | width at most 1920; its publishing API takes 100 Mbps of video at most, no edit lists, the index at the front, progressive scan, shapes from 0.01:1 to 10:1 |
| Bluesky | 10 min (since August 2026) | 300 MB | |

`social.ts check` holds a file to the way it goes up: by hand, in the place's app or on its website (the
default), or through its publishing API (`--route api`: a scheduler, or a script). A limit only the API
documents is a note by hand and a FAIL through the API: TikTok's 360 to 4096 px a side, 23 to 60 fps, codecs and
containers, 10:00, 4 GB and 2,200 characters (its 3:00, which some accounts pass, a warning); Instagram's 1920 px
wide, 23 to 60 fps, 25 Mbps of video, codecs and containers, no edit lists, the index at the front, progressive
scan, 4:2:0 colour, sound of 48 kHz at most in mono or stereo, shapes from 0.01:1 to 10:1 (width to height, as it
displays; 9:16 recommended), 3 s to 15:00 and 300 MB; Threads' no edit lists,
the index at the front, progressive scan and 100 Mbps of video, and the same shapes (the rest its API page gives,
1920 px wide, 23 to 60 fps, 4:2:0, sound, codecs and containers, holds by hand too);
Facebook's 3 to 90 s, 540x960 at least, 24 to 60
fps at a fixed rate, progressive scan, 4:2:0 colour, codecs, shapes from 9:16 to 16:9, and AAC-LC sound in stereo
at 48 kHz and 128 kbps or more; X's 0.5 s at least. Facebook's table gives 9:16 alone, but its error 1363040 takes
"between 16x9 and 9x16", so only a shape outside that range fails there (another shape inside it is a note). X's
web upload limits and X Help's lengths (2:20, 4 hours with Premium) are notes through its API, where the API's
own (60 fps, 1:3 to 3:1, 20:00, 6 hours for a Premium or verified account) hold. The formats X's API page gives
(4:2:0, progressive scan, square pixels, AAC-LC, mono or stereo) fail on both routes, as X Help gives its web
upload none of its own. AAC of another profile (Main, HE-AAC, read from the file) isn't AAC-LC, for X and for
Facebook's API. For YouTube, LinkedIn and Bluesky no separate API limits were read.

ffmpeg writes an MP4 with edit lists unless told not to (for AAC's start-up delay, and for B-frames), and
Instagram's and Threads' publishing APIs take none (Facebook's Reels page says nothing of them). `shorts.ts burn`
writes an ordinary MP4, which every place takes by hand; its `--no-edit-lists` copy, `<name>.<version>.api.mp4`,
is the one for those two APIs. For another file, `ffmpeg -i in.mp4 -af aresample=async=1:first_pts=0 -c:v libx264
-bf 0 -pix_fmt yuv420p -c:a aac -b:a 192k -use_editlist 0 -movflags +faststart out.mp4` writes none and keeps
every sample of its sound in step with its picture: sound that starts after the picture is padded with silence
from the picture's start (left alone, with no edit list to place it, it would play from the start), and ffmpeg
starts the whole file 1,024 samples later, AAC's start-up delay (21 ms at 48 kHz; its first frame shows that much
longer), so the copy is that much longer. Leaving those samples out instead kept the length and erased what the
first 21 ms held (a click at 2 to 18 ms was gone); a copy with `-c copy -use_editlist 0` alone came out 0.07 s
longer, by its B-frames' delay. So through those two APIs `social.ts check` says what the copy will be: its
length, 1,024 samples longer than what it keeps (burn's copy keeps the picture's length, the encode the longer of
picture and sound: 4 s of picture with 6 s of sound make 4.021 s and 6.021 s), and its frames' average rate over
their own time and those samples (29.84 fps from either). The samples are each copy's own, at the rate it writes:
burn writes its sound at 48 kHz (21 ms), the encode keeps the file's rate (64 ms at 16 kHz), so 93 frames in 4 s
with 16 kHz sound average 23.13 fps from burn and 22.88 from the encode, and check says so for each. A 4 s 23 fps
file's copy averages 22.88 fps, under the 23 both APIs take: there it names a constant 30 fps copy instead (the
encode with `-vf fps=30`). Every encode check names carries what the file's sound needs where the place takes
another rate or other channels (`-ar 48000`, `-ac 2`), and its copy's delay is read at the rate it writes: 92
frames at 23.08 fps with 96 kHz sound kept 96 kHz through the plain encode, and with `-ar 48000` alone averaged
22.96, so the one command named has both, `-ar 48000` and `-vf fps=30`, and its copy passes at 29.84. A 5:00
file's runs 5:00.021, over Threads' 5:00: there it says to cut at least that much first, a whole frame at least
(`-t` before `-i` in the encode keeps the first frames that fit). Then the copy is checked again. A length over a
limit by under a second is said to the millisecond (5:00.021).
For the other places a fix's encode is an ordinary MP4 (the same without `-af`,
`-bf 0` and `-use_editlist 0`), as long as it was and at the same average rate: the copy with no edit lists holds
a 24 fps file of 4 s at 23.87, under the 24 Facebook's Reels API takes. In a file with none,
`ffmpeg -i in.mp4 -c copy -use_editlist 0 -movflags +faststart out.mp4` moves an index at the end to the front; a
plain `-c copy` writes edit lists again, so for those two APIs a file in another container goes into an MP4 by the
encode. An
interlaced file (a field order ffprobe reads as tt, bb, tb or bt) gets `-vf bwdif=mode=send_frame` in the same
encode; `shorts.ts burn` makes it progressive as it encodes. Stored turned (a phone's footage, on its side), only
burn does: ffmpeg turns a file upright before any filter, so the plain encode's `bwdif` finds its fields as columns
and leaves it combed, while burn deinterlaces it as stored, then turns it upright.

A frame rate is read from the frames a player shows: the video's packets' times on the stream's own clock (no
decoding), less those an edit list hides and any before the stream's start (a cut copied with `-c copy` from
inside a GOP keeps the frames before it, flagged discarded, at negative times: 120 at 120 fps before 60 shown at
30, which pass X's 60). Each time may be off by s, half a tick of that clock and half a millisecond (half a tick
for its own clock, half a millisecond for one its times may have been rounded to before: WebM and Matroska keep
milliseconds, and a copy into an MP4 carries them onto its finer clock). A regular picture is every frame within s
of one steady grid, one after another, none excepted, the grid that fits them best in the worst case (the period
and start that keep the farthest frame nearest; a least-squares line missed a steady 60.5 fps that fits within
0.475 ms). Its average is those frames over the time they show,
from the first to the end of the last (its time plus its packet's duration, in a regular picture a whole frame at
least: 60 frames on a 30 fps grid whose last lasts 1/120 s show for 2 s, 30 fps, not 30.38 over 1.975 s), or the
stream's length, if longer, as far as its packets reach (never the file's, whose sound can run longer), not the
header's: 73 frames whose last shows long after the rest, to 4 s, average 18.25 fps, under TikTok's API's 23,
where ffprobe gives 30 over a stream it says is 2.433 s long. The frames are one per time shown: a frame a
microsecond or less after the one before, counted in whole ticks of its clock, is that frame shown twice and
left out, so a second at 40 fps with two frames repeated a tick of 1/1000000 s later is 40 fps, not a million,
and 91 frames in 4 s with a repeat a tick after the first are 91, under TikTok's 23. A file whose stream says it
lasts half a frame or more past what its packets reach (a frame the median gap between its frames, in ticks of
its clock; a regular picture's last frame a whole slot; the rule shorts.ts keeps word for word: a download cut short: a second of 60 fps cut
before its frame 49 says 1.000 s and holds 0.800; a file down to one frame, when its container states more and
that packet's duration leaves half a frame or more of what it says), fails everywhere, its length and rates read
from what the packets reach. A video in a still picture's codec (Motion JPEG, PNG, GIF) is read the same way;
only a file read as an image is a still.
A place's lowest rate L is met when its frames over that time, less what its two ends may be off (twice s),
reach L, and no other allowance, never the rate a line says: TikTok's and Instagram's 23 have no NTSC version, so
92 frames at 22.98 fps fail it. One case is named, not passed: a regular picture on the grid of NTSC's version of
an L of 24, 30 or 60 (L x 1000/1001: 23.976, 29.97, 59.94, how video carries film's 24), within its timestamps'
error, is a warning where L is a place's lowest, as Facebook's Reels API documents 24 to 60 fps and doesn't say
whether 23.976 counts; a constant 30 fps copy is safe. So 72 frames at 23.976 fps (3.003 s) are that warning
there, on a millisecond clock and copied onto 1/90000 s alike; a true 24 passes, and 23.9 fps fails. Its highest
rate L is held to the fastest the file holds: its frames run ahead of a clock ticking at L where frames i to j
take less time than j - i intervals at L, and the most any stretch of them gets ahead is over L when
it passes twice s, what both ends of a stretch may be off, counted in whole numbers on the file's clock, so a
lead of exactly that is within (24 frames whose two stretches lead by exactly 1,002 µs on a 1/1000000 clock pass 60).
In a picture that isn't regular, one stray frame set aside (in a file of five frames or more: four left keep a
cadence to stray from); a regular picture has none to set aside, and its whole drift counts (setting a middle
frame of a steady 60.3 fps aside halved it, and it passed 60 on a millisecond clock and failed copied onto
1/90000 s). The line names that stretch, its frames and their rate ("up to"); a regular
picture over a limit is named by its own rate. So a variable-rate file can average 24 fps with half a second at
120, which X's 40 fps refuses; two seconds at 61 fps in a file that averages 60 are over 60, and so is a steady
61 fps on a millisecond clock (16 and 17 ms apart), a steady 60.5 fps (242 frames in 4 s), a steady 60.3 (45
frames), or a steady 61 for one second (60 intervals in 0.984 s), on any clock:
copied onto a 1/16384 s clock (its steps of 262 to 279 ticks more than a tick apart)
or a 1/90000 s one it still is; a steady 66 fps there is 66; three frames 10 ms apart are over 60, while three
frames 17 ticks of 1/1024 s apart (60 fps, rounded) are 60. A steady 60 is 60 on a millisecond
clock and copied onto another, and one frame early, late or extra doesn't count: a steady 30 with one isn't over
40, nor is 60 fps of a 120 fps file's even frames with frame 5 kept too over 60, though on a millisecond clock its
times (0, 17, 33, 42, 50 ms) put three frames 16, 9 and 8 ms apart. A fixed rate (Facebook's
Reels API) is read from the same frames against one grid, a start and a period fitted to them (the same worst-case
fit): every frame within s of the start plus a whole number of periods, one after another, and
one frame at most may disturb it (early, late, extra or missing; a frame on the slot its neighbour has is that
one), and the picture ends by the grid's next slot (a short last frame too; one held twice as long is that frame).
Its frames are tried in turn first, so a coarse clock's steps can't mislead it: a steady 60 fps on a 1/100 s clock
steps 10 and 20 ms, every frame within 3.4 ms of its slot. So a steady 30 or 29.97 fps on a millisecond clock is
one, and so is the same 30 copied onto a 1/16384 s clock (intervals of 540 to 558 ticks); 30 fps then 24,
averaging 27, isn't one, nor is 60 fps then 57 (its intervals within a millisecond of each other, but its frames
25 ms off any one grid), nor is 30 fps that drops a frame every half second, nor 4 s at 30 fps whose last frame
shows a second more (24 fps over 5 s), and one frame early, late, extra or missing still is.
A slower file needs a constant-rate copy (the encode above with `-vf fps=30`, each frame repeated as long as it shows) or a render again
at 30 fps (`render.ts video --fps 30`); `shorts.ts burn --fps` only lowers a rate.

The codecs each place lists: Instagram and Threads, H.264 or HEVC with AAC; TikTok's posting API, H.264, H.265,
VP8 or VP9 (its only list); Facebook's Reels publishing API, H.264 or H.265 (VP9 and AV1 also), AAC-LC; X
recommends H.264 and takes AAC-LC only (AAC Main or HE-AAC fails); YouTube, LinkedIn and Bluesky list containers, no codec. H.264 with AAC
goes everywhere, so audara delivers that; `social.ts check` fails a codec only where the place's own list leaves
it out, and where that list is only its API's (Instagram's, TikTok's, Facebook's), only on `--route api`: a
note by hand.

The containers each place lists: Instagram and Threads, MP4 or MOV; TikTok's posting API, MP4, WebM or MOV (its
web upload names MP4 and WebM); Bluesky, MP4, MPEG, WebM or MOV; YouTube, MP4, MOV, MPEG, AVI, WMV, FLV, 3GPP
and WebM among others; LinkedIn, MP4, MOV, WebM, MKV, AVI, WMV and MPEG "and others"; Facebook's Reels API
recommends MP4; X's list wasn't readable. MP4 goes everywhere. `social.ts check` fails another container where
the place's list is all it takes (Threads, Bluesky; Instagram and TikTok on `--route api`, their lists being
their APIs', a note by hand), warns on YouTube, notes it elsewhere;
and a still picture (a PNG or JPEG cover, whatever its name) isn't a video anywhere. A file that records no
length (a WebM streamed as it was recorded: a browser's MediaRecorder, or ffmpeg writing to a pipe) is
measured from its packets, with a note; with no times to measure by either, a warning. `ffmpeg -i in.webm -c
copy out.webm` writes the length into a copy.
The shape it checks is the one a player shows: a file of non-square pixels (720x480 at 2:3 shows square) is
held to its displayed shape, and to its stored pixels for sizes; `social.ts cover` draws its frame that shape,
in square pixels (a 480x480 cover).

A square or vertical video of 3:00 or less uploaded to YouTube becomes a Short, whatever it was made for.
No place wants another platform's watermark: always upload the file audara made, never one saved from an app.

## The words

Written for each place, in each language asked; the first line carries what the video is, in the words people
search for it (Instagram's search, YouTube's, TikTok's and Google's for public Instagram accounts read the
words, not the picture).

| Place | Words | Hashtags | Links |
|---|---|---|---|
| YouTube Shorts | title 100 (about 40 show), description 5,000 | up to 3 show by the title; over 60 and all are ignored | not clickable: Related video, set in Studio |
| Instagram | caption 2,200, @mentions 20 | at most 5 (since December 2025, reported) | not clickable: "link in bio" |
| TikTok | caption 2,200 (the posting API; the app may take more, reported) | 2 to 3 (TikTok's advice); 5 at most (reported) | not clickable: "link in bio" |
| X | 280, counted as X counts (most characters 1; Chinese, Japanese, Korean and emoji 2; any link 23, found as X finds it: a bare domain such as audara.io, and a file name that looks like one, main.py or README.md, is a link too, under any ending in twitter-text's own lists, a.camera and b.photography included; with no path, a port or a query after a bare domain is text: example.com?utm_source=video is 23 + 17); Premium 25,000, cut in the feed | 0 or 1 (reported: X's owner calls them unneeded; none in X ads) | clickable |
| Facebook | the caption; no limit that matters | up to 5 (Facebook's advice) | links lower reach |
| LinkedIn | 3,000, about 140 shown before "see more" | no figure documented | clickable |
| Threads | 500 | no figure documented | clickable |
| Bluesky | 300 graphemes | no figure documented | clickable |

Elsewhere, `social.ts check` notes a link only where it reads as one: with http(s)://, www., a generic ending
(.com, .dev), or a path (audara.io/x); main.py, README.md and setup.sh are file names there.

X translates posts itself (since 2026), so a post per language matters less there than elsewhere; TikTok
translates captions for viewers. Alt text, where a place has a field for it (Bluesky, Threads, X: 1,000
characters), is one plain sentence of what the video shows.

## Covers

- **Instagram:** an uploaded cover, a 1080x1920 sRGB JPEG under 8 MB; the profile grid shows its centre 3:4
  (y 240 to 1680), so its words and subject sit there. Adjust the grid crop after posting.
- **YouTube Shorts:** an uploaded cover (9:16, 2160x3840 recommended, 640 high at least) on a verified account
  (Studio, Settings, Channel, Feature eligibility; YouTube's help, read 2026-12-11; some accounts may still lack
  it). Prepare one cover for the post. If the account can only pick a frame, say which frame to select in
  Studio too. The cover shows in search, channels and subscriptions. The Shorts feed plays the video itself.
- **TikTok:** a cover uploaded in the app or on TikTok Studio on the web; through the API, only a frame's time.
- **X:** the first frame, or an image in Media Studio (verified accounts). **LinkedIn:** an image uploaded on
  a computer. **Threads, Bluesky:** the first frame. So the short's first frame should read as a cover: its
  subject and words visible, never black.

## Captions

| Place | A caption file | Its own automatic captions |
|---|---|---|
| YouTube Shorts | SRT and others in Studio; not documented to show in the Shorts player | on, published automatically |
| Instagram | none | on by default: Advanced settings, captions off |
| TikTok | none for posts | on every upload: edit or remove in the app |
| X | SRT on the web composer (and Media Studio) | X makes translated captions itself since 2026 |
| Facebook | `<name>.<locale>.srt` under 200 KB for videos (for Reels, unconfirmed) | on |
| LinkedIn | one SRT, on a computer | automatic captions in 10 languages, reviewed before viewers see them if you choose; off with "Add auto captions" |
| Threads | none | none |
| Bluesky | WebVTT, up to 20 tracks of 20,000 bytes each | none |

Burned captions serve every place; a caption file in the same language never goes on a burned video. A clean
video with caption files: YouTube (many languages), X on the web, LinkedIn on a computer, Facebook, Bluesky.

## Audio tracks and languages

Only YouTube (multi-language audio, Shorts included, with advanced features) and a Facebook Page (up to 20 of
your own dubbed tracks on a Reel, through Meta Business Suite: Reels composer, "Closed captions and
translations") take more than one audio track. Everywhere else a language with a dub is its own post: its own
file with its captions burned in, its own words. Instagram's and YouTube's own automatic dubbing exist (free,
a voice they pick, worse under music); say they're there.

## AI labels

| Place | Needs a label | Doesn't |
|---|---|---|
| YouTube | realistic altered or synthetic content; AI music that is the main focus | animation, your own cloned voice, AI scripts or captions |
| Instagram, Facebook | "a reel with a realistic AI voiceover", realistic AI images or video; unlabelled since 2 December 2026, it loses recommendations | clearly animated pictures alone |
| TikTok | photoreal AI images; a voice that sounds like a real, recognizable person (your own clone, if it passes as you) | animated or stylized pictures with a generic voice |
| X | voluntary ("Add content disclosures") | |
| LinkedIn | shown only from a file's Content Credentials (audara renders carry none) | |

The answer, per place, in upload.md: which case applies and why. A label doesn't lower reach where the places
say so (Meta, TikTok); an honest one keeps it on Meta.

## YouTube Shorts

For an explicit package, youtube-package handles the options and the publishing title first. Check each
selected editable Short at its own dimensions (`youtube.ts check --video <name> --full --size WxH`).
With a post requested too, or a post for a Short already packaged, use the same pair:

- For a Short with `videos/<name>/video.json` and `timeline.ts`, use that video's `youtube/` and
  `posts/youtube-shorts/<code>/`. In the post, copy the publishing `title.txt` exactly and use the concise
  `description.txt`. The working title in `video.json` never stands in for the publishing file.
- Use the director's pick or the recommendation in `youtube/NOTES.md`. Copy that `thumbnail-N.png` to
  `cover.png` or run `social.ts cover <thumbnail-N.png> --out <post>/cover.jpg`. Name the option in
  `upload.md`. Use `youtube/<code>/` for translated titles, descriptions and artwork with words. Keep
  the same option number and use the original PNG for a wordless pick. Preserve approved work and flag
  conflicting approvals. Never replace a pick with an unrelated frame.
- A post alone does not commission a package. Use the available parts. Fill any gaps in the post, taking
  a frame with `social.ts cover <file.mp4> --at <s> --out <post>/cover.jpg` if there is no artwork.
  A cut in `shorts/<name>/` with `short.json` keeps its own posts there. An external MP4 keeps
  `<stem>-delivery/posts/`. Neither borrows a parent video's package.
- Run `social.ts check <post> --full --media <file.mp4>` on each complete Shorts post. This adds two
  requirements to the limits check in that folder, a nonblank `title.txt` and a still image that
  decodes as `cover.jpg`, `cover.jpeg` or `cover.png` (at least 640 px tall, at most 50 MB for desktop).
  A preview, frame time or `upload.md` alone cannot supply the image.
  Compare the title and cover with the pick yourself. For limits alone leave
  off `--full`. Without `--media` the video goes unchecked.

Upload in Studio (desktop: Create, Upload; up to 15 at once) or the app. A Short's link back to the full video
is its **Related video** (Studio, Content, the Short, Related video: needs advanced features; the API can't set
it). Studio's own "Create clip or Short" makes a vertical cut with blurred bars and its own captions, and
links back by itself: a free fallback, worse than a recomposed one. Several languages on one Short: the clean
file, a subtitle file per language, dubbed tracks (Languages, Dub). A/B testing doesn't cover Shorts.

## Instagram

One reel per language. Before sharing: cover (Edit cover, Add from camera roll), captions off (Advanced
settings, Show captions) when they're burned in, the AI label when it applies (Advanced settings). Trial reels
(shown to non-followers first) suit a cut they're unsure of: their choice, in the app.

## TikTok

One post per language (often a separate account per language). Upload in the app or TikTok Studio on the web.
Cover in the editor (Cover, upload). Auto captions: Edit captions, turn off when burned in. The AI-generated
content toggle when it applies (it can't be removed later). A landscape video can go as it is (TikTok offers a
"Full screen" button); a letterboxed 16:9 inside 9:16 reads as copied from another app. Explainers with named
sources fit its STEM feed.

## X

Web composer: the video, then "Upload captions (.srt)" when it's clean. The free web upload takes at most
1920x1200 or 1200x1900, 40 fps (its fastest frames, not its average) and 25 Mbps of video: a 720x1280 30 fps copy of the approved language version,
beside it (`shorts.ts burn <name>.<version>.mp4 --size 720x1280 --fps 30 --out
<name>.<version>.x-web-720p30.mp4`; burn holds it under 25 Mbps and reports the bitrate it measured). It takes shapes from 1:2.39 to
2.39:1 (X's API, a scheduler's route, 1:3 to 3:1): a wider picture needs a 16:9 version. Free accounts: 2:20 and
512 MB; ask whether the account is Premium when the video is longer.

## Facebook

A Reel from the Page (or Meta Business Suite for dubbed tracks). Caption files: `name.pt_BR.srt` form. Cross-
posting from Instagram loses the dubbed tracks. Through its Reels publishing API (a scheduler): 3 to 90 s, 540x960
at least (1080x1920 recommended), a fixed 24 to 60 fps, progressive, 4:2:0, AAC-LC in stereo at 48 kHz and 128
kbps or more (`shorts.ts burn` writes its sound so: AAC-LC, stereo, 48 kHz, 192 kbps).

## LinkedIn

On a computer: the video, its one caption file (English through the API), a cover image. The first 140
characters carry the post. LinkedIn adds automatic captions to every member's and Page's video, in English,
Spanish, Portuguese, French, German, Italian, Indonesian, Turkish, Arabic and Dutch, unless "Add auto captions"
is switched off when posting: off for a video with captions burned in. For a clean one, its caption file or the
automatic ones; "Review captions before viewers can see them" holds them for a read first (in the app, the
review is on the website; a scheduled post's are ready only once it's posted).

## Threads

No captions of any kind: burned in is the only way. 500 characters. Through its publishing API (a scheduler), the
copy with no edit lists (`shorts.ts burn <name>.<version>.mp4 --no-edit-lists --out <name>.<version>.api.mp4`),
its index at the front, progressive, 100 Mbps of video at most.

## Bluesky

Up to 20 WebVTT caption tracks, 20,000 bytes each (a long narration's file can pass that: `social.ts check`
reports each file's size in the post folder), alt text for the video, 300 graphemes of text.

## Sources

Read 2026-12-11 unless dated. YouTube Help: what counts as a Short, its length
and copyright claims (support.google.com/youtube/answer/15424877), uploading (answer/12779649), titles and
descriptions (answer/57404), hashtags (answer/6390658), Related video (answer/14075157), links in Shorts
descriptions (answer/13748639), file formats (support.google.com/youtube/troubleshooter/2888402), custom thumbnails (answer/72431), caption files (answer/2734698), automatic
captions (answer/6373554), multi-language audio (answer/13338784), AI disclosure (answer/14328491), Clips and
Shorts from your own video (answer/15824265), A/B testing (answer/18997321). Instagram
Help: reels length, captions, covers, AI labels; Meta Business Help: Reels specs, safe zones, Business Suite
dubbed tracks; Meta newsroom on AI labels (2 December 2026); Instagram's publishing API, its Reel
specifications (developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/ig-user/media,
read 2026-12-11: "MOV or MP4 (MPEG-4 Part 14), no edit lists, moov atom at the front of the file", HEVC or
H.264, "progressive scan", 4:2:0, 23 to 60 fps, 1920 columns at most, "Video bitrate: VBR,
25Mbps maximum", AAC at 48 kHz at most, mono or stereo, 3 s to 15 minutes, 300 MB, "Required aspect ratio is
between 0.01:1 and 10:1 but we recommend 9:16"). TikTok Support: upload
limits, captions, covers, AI-generated content (effective 24 September 2025), Creator Rewards; TikTok for
Developers: content posting API (caption 2,200, cover timestamp, containers and codecs, 360 to 4096 px a side,
23 to 60 fps, 3 minutes for every account and 5 or 10 for some, "The longest video a developer can send via the
initialize Upload Video endpoint is 10 minutes": developers.tiktok.com/docs/en/content-posting-api-media-transfer-guide,
read 2026-12-11). X's API: media best practices (docs.x.com/x-api/media/quickstart/best-practices, read
2026-12-11: a Post's video 0.5 seconds to 20 minutes and 512 MB, 0.5 seconds to 6 hours and 16 GB for X Premium
or verified accounts; 60 fps at most, 1:3 to 3:1, YUV 4:2:0, "Pixel aspect ratio: must have 1:1", "Must use
progressive scan", AAC-LC, mono or stereo). X Help: video upload FAQ
(help.x.com/en/using-x/x-videos: 2:20, 512 MB, the web upload's 1920x1200, 40 fps and 25 Mbps), captions
(help.x.com/en/using-x/upload-caption-srt-file), counting characters (developer.x.com, twitter-text v3:
every domain without a protocol counts as a link, under the endings in its 3.1.0 lists, validGTLD.js and
validCCTLD.js, which `scripts/twitter-text-tlds.ts` keeps with their Apache License 2.0).
Facebook's Reels publishing guide (developers.facebook.com/docs/video-api/guides/reels-publishing, read
2026-12-11: 3 to 90 seconds, "Minimum is 540 x 960 pixels", 24 to 60 fps, "Fixed frame rate", "Progressive scan",
"Chroma subsampling 4:2:0", H.264 or H.265 (VP9 and AV1 also), "Codec – AAC Low Complexity", "Sample rate –
48kHz", "Channels – Stereo", "Audio bitrate – 128kbs+"; its table's aspect ratio "9 x 16", its error 1363040's
"Aspect ratios for videos need to be between 16x9 and 9x16"; nothing on edit lists).
LinkedIn Help: video specs, captions, automatic captions (linkedin.com/help/linkedin/answer/a1360638). Threads:
its API overview (developers.facebook.com/docs/threads/overview, read 2026-12-11: "MOV or MP4 (MPEG-4 Part 14),
no edit lists, moov atom at the front of the file", "HEVC or H264, progressive scan, closed GOP, 4:2:0 chroma
subsampling", 23 to 60 fps, 1920 columns at most, "VBR, 100 Mbps maximum", AAC at 48 kHz at most in mono or
stereo, 5 minutes, 1 GB, "Required aspect ratio is between 0.01:1 and 10:1 but we recommend 9:16"; alt text). Bluesky: its blog
(video formats, 11 September 2024; video length, August 2026) and lexicon (captions, alt text). Hashtag caps and the reported numbers: from the
research snapshot in this change's pull request.
