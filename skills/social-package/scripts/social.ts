#!/usr/bin/env bun
// audara-studio social-package: check a post against what its destination documents, and make its cover.
// Nothing to install: Bun runs it; ffprobe and ffmpeg (on PATH, or where FFPROBE and FFMPEG point) read the
// video and draw the cover.
//
// Usage (from the project folder; paths are relative to it):
//   check: bun <skill>/scripts/social.ts check <post folder> [--media <file.mp4>] [--premium] [--destination <name>]
//          [--route app|api] [--full]
//          The post folder is posts/<destination>/<code>/: a whole video's (videos/<video>/posts/...) or a
//          short's (videos/<video>/shorts/<name>/posts/...). The destination comes from that path, or from
//          --destination: youtube-shorts, instagram, tiktok, x, facebook, linkedin, threads, bluesky.
//          Its text, text.txt (for youtube-shorts, title.txt and description.txt), is counted as the destination
//          counts it: characters, not bytes; X's weighted count (a link 23, Chinese, Japanese, Korean and emoji 2
//          each, most other characters 1); Bluesky's graphemes. Hashtags, @mentions and links are counted too (for
//          X, every domain under an ending twitter-text knows is a link, main.py, README.md and a.camera too, a
//          port or a query after one with no path counted as text; elsewhere, only what reads as a link). Caption
//          files in the folder (.srt, .vtt) are held to what the destination takes; a missing upload.md is noted.
//          --full: for youtube-shorts, also require a nonblank title.txt and a cover.jpg, cover.jpeg or cover.png
//          in this folder that decodes as a still image (ffprobe), at least 640 px tall and at most 50 MB.
//          Without it, check limits only.
//          --media: the file to upload, read with ffprobe: a video (a still image isn't one), its container and
//          codecs (the ones the place lists; audara's H.264 with AAC in MP4 goes everywhere), its length (the
//          file's, or its packets' where it records none, as a WebM streamed while recording doesn't; with
//          neither, a warning; over a limit by under a second, to the millisecond: 5:00.021; a stream that says it
//          lasts half a frame or more past what its packets reach, as a download cut short does, a FAIL
//          everywhere, its length and rates read from what they reach), size (TikTok's posting API: 360 to 4096 px a
//          side), frame rate (from the frames it shows: its packets' times on the stream's own clock, no decoding,
//          less those an edit list hides, as before a cut copied from a GOP's middle, one per time shown, a frame a
//          microsecond or less after the one before that frame shown twice, each time off by up to s, half a tick and
//          half a millisecond; its average, those frames over the time they show, to the end of the last (a whole
//          frame at least in a regular picture, every frame within s of one steady grid, one after another, the grid
//          that fits them best in the worst case) or the stream's length if longer, as far as its packets reach,
//          held to a place's lowest rate L: under when its frames over that time less twice s fall short of L, no
//          other allowance (a regular picture at NTSC's 23.976 against Facebook's 24 is a warning: it doesn't say
//          whether that counts); and the fastest it holds, held to its highest L: over when some frames get ahead of
//          a clock ticking at L by more than twice s (both ends of a stretch off by up to s), in whole numbers on the
//          stream's clock, equality within, one stray frame set aside in a picture that isn't regular, of five frames
//          or more, the stretch that decides it named, its frames and their rate ("up to"); so one frame early, late
//          or extra doesn't count, and a burst does, and so does a steady 61 fps for a second, or a steady 60.5 or
//          60.3, on any clock; never the rate a line says, rounded; and whether the rate is fixed: every frame within s
//          of one grid fitted to them, its frames tried in turn first, one isolated frame early, late, extra or missing
//          allowed, and the picture's end by the grid's next slot, so a frame dropped every half second, 60 fps then
//          57, or a last frame held a second, isn't), video bitrate, shape (as shown: a non-square pixel's file is
//          measured as it displays), its pixels' shape, interlacing (stored turned, as a phone's footage is, burn's
//          fix alone: it deinterlaces before turning it upright), 4:2:0 colour, an MP4's edit lists, its index at the
//          front (faststart), its sound's AAC profile, rate, channels and bitrate (the most its MP4's or MOV's esds
//          declares, if more than it averages), and its bytes. A fix that encodes again gives ffmpeg's command for
//          any file, every sample of its sound kept in step, and the sample rate and channels the place takes where
//          the file's aren't (-ar 48000, -ac 2): for Instagram and Threads, whose APIs take no edit list, a copy with
//          none (sound that starts late padded with silence from the picture's start; the whole copy starts 1,024
//          samples later, AAC's start-up delay, 21 ms at 48 kHz), elsewhere an ordinary MP4; and through those two
//          APIs, shorts.ts burn <file.mp4> --no-edit-lists --out <name>.<version>.api.mp4, with what that copy will be
//          by each: 1,024 samples of its sound longer than what it keeps (burn's, its picture, its sound at 48 kHz,
//          21 ms; the encode's, its picture or its sound, the longer, at the rate it writes, the file's or 48 kHz, 64
//          ms at 16 kHz), its frames averaged over their time and those samples; where an average falls under the
//          API's lowest rate, that said for its copy, and a constant 30 fps copy instead, one command with every fix
//          the file needs; where a length passes its longest, a cut to whole frames first; then a check of the copy
//          again.
//          --premium: the X account has Premium (posts up to 25,000 characters, longer and bigger videos; through
//          X's API, Premium or verified).
//          --route: how the post goes up. app (the default): by hand, in the place's app or on its website. api:
//          through the place's publishing API (a scheduler, or a script). A limit a place documents only for its
//          API is a note on app and a FAIL on api: TikTok's 360 to 4096 px a side, 23 to 60 fps, codecs,
//          containers, 10:00, 4 GB and 2,200 characters (its 3:00, which some accounts pass, warns); Instagram's
//          1920 px wide, 23 to 60 fps, 25 Mbps of video, codecs, containers, no edit lists, its index at the front,
//          progressive scan, 4:2:0 colour, sound of 48 kHz at most in mono or stereo, shapes from 0.01:1 to 10:1
//          (width to height, as shown), 3 s to 15:00 and 300 MB; Threads' no edit lists, its index at the front,
//          progressive scan, 100 Mbps of video and shapes from 0.01:1 to 10:1 (the rest its API page gives, 1920 px
//          wide, 23 to 60 fps, 4:2:0, sound, codecs, containers, 5:00 and 1 GB, FAILs on both routes, the app taken
//          to match); Facebook's 3 to 90 s, 540x960 at least, 24 to 60 fps at a fixed rate,
//          shapes from 9:16 to 16:9 (its error 1363040; its table gives 9:16, a note), progressive scan, 4:2:0
//          colour, codecs, and sound in AAC-LC, stereo, 48 kHz, 128 kbps or more; X's 0.5 s at least. X's web
//          upload's (1920x1200, 40 fps, 25 Mbps, 2.39:1; X Help's 2:20, 4 hours with Premium) is a note on api,
//          where X's API's holds (60 fps, 3:1, 20:00, 6 hours with Premium). The formats X's API page gives (4:2:0
//          colour, progressive scan, square pixels, AAC-LC, so not Main or HE-AAC, mono or stereo) FAIL on both
//          routes: X Help gives its web upload none of its own. YouTube, LinkedIn and Bluesky give no separate API
//          limits here.
//          FAIL means an incomplete Shorts post with --full or a limit the destination documents for that route
//          (its app, its web upload or its publishing API, as the line says). warn and note are advice: an
//          encoding that suits every place, or what another route to the same place takes, is a note.
//          Exit 1 on a FAIL, 2 when the command is wrong.
//   cover: bun <skill>/scripts/social.ts cover <video | image.png> [--at <s | m:ss>] --out <cover.jpg> [--preview <png>]
//          The frame on screen at --at (the last one shown at or before it, in seconds from its first frame, and
//          before the picture's end, both read exactly on the stream's clock, and taken by its own time there; the
//          first frame without it) of its first video stream (the one it reports),
//          at the size it shows, in square pixels (a video of non-square pixels, 720x480 of 2:3 shown square,
//          gives 480x480), or the image given at its own size, as an sRGB JPEG, about quality 93, lowered until
//          the file is under 8 MB (Instagram's limit for a cover; the others take more). A frame ffmpeg doesn't
//          decode at its time (a stream copy that starts on an open GOP's leading frame) is refused, as shorts.ts
//          refuses it, and nothing is written. --preview: a PNG of it
//          at full size, beside the centre 3:4 the Instagram profile grid shows and small (135 px wide, as a feed
//          shows a cover), labelled. --out and --preview never name the source or each other, by another name or
//          a hard link either, nor a name the file system can't hold (on Windows <>:"|?*, a dot or a space at
//          its end, CON or NUL; anywhere, over 255 characters), nor one a folder the other needs, through a link
//          or junction either. Both are made before either is written, and their folders last, one at a time, and
//          put in place together, so a run that fails leaves both names as they were, and no folder it made (only
//          those: the folders that were there stay). Each is written whole into a file made new
//          beside it under a short name of the run's own (.3f9a2c71.part.jpg, created exclusively); the
//          file at its name is set aside under another and put back if either can't be put in place, else
//          removed: a hard link at either name leaves the file it links to as it was, and a file already beside it
//          (cover.part.jpg, the user's or an earlier output) is never touched.
//
// Every limit is in LIMITS below, with where it is documented and the day that page was read. They change
// often: when a platform's own page says otherwise, the page is right, and LIMITS is what to update.

import { randomBytes } from 'node:crypto';
import { closeSync, copyFileSync, existsSync, fstatSync, lstatSync, mkdirSync, mkdtempSync, openSync, readFileSync, readlinkSync, readSync, readdirSync, realpathSync, renameSync, rmdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { TLD_COUNTRY, TLD_GENERIC } from './twitter-text-tlds';

const argv = process.argv.slice(2);
const MODES = ['check', 'cover'];
const mode = argv[0] && !argv[0].startsWith('--') ? argv[0] : '';
const rest = argv.slice(1);
const VALUED = new Set(['media', 'destination', 'route', 'at', 'out', 'preview']);
const MODE_OF: Record<string, string> = { media: 'check', destination: 'check', premium: 'check', full: 'check', route: 'check', at: 'cover', out: 'cover', preview: 'cover' };
const opts = new Map<string, string>();
const positional: string[] = [];
for (let i = 0; i < rest.length; i++) {
  const a = rest[i];
  if (!a.startsWith('--')) { positional.push(a); continue; }
  const k = a.slice(2);
  if (k === 'help' || k === 'h') opts.set('help', '1');
  else if (k === 'premium' || k === 'full') opts.set(k, '1');
  else if (VALUED.has(k)) {
    const v = rest[i + 1];
    if (v === undefined || v.startsWith('--')) fail(`--${k} needs a value`);
    opts.set(k, v); i++;
  } else fail(`unknown option --${k} (see: bun <skill>/scripts/social.ts --help)`);
}
const opt = (k: string, d?: string) => opts.get(k) ?? d;

function fail(msg: string): never { console.error(`social: ${msg}`); process.exit(2); }
function usage(): never {
  // the header: the comment lines after the #! line, up to the first that isn't one
  const lines = readFileSync(import.meta.path, 'utf8').split(/\r?\n/).slice(1);
  const end = lines.findIndex((l) => !l.startsWith('//'));
  console.log(lines.slice(0, end < 0 ? lines.length : end).map((l) => l.slice(3)).join('\n'));
  process.exit(0);
}
if (!mode || opts.has('help') || mode === 'help') usage();
if (!MODES.includes(mode)) fail(`unknown mode "${mode}": use ${MODES.join(' or ')}`);
for (const k of opts.keys()) if (MODE_OF[k] && MODE_OF[k] !== mode) fail(`--${k} is for ${MODE_OF[k]}, not ${mode}`);
// how a post goes up: by hand in the place's app or on its website (the default), or through its publishing API
const ROUTE = opt('route', 'app')!;
if (ROUTE !== 'app' && ROUTE !== 'api') fail(`--route ${ROUTE}: use app (by hand, in the app or on the website) or api (its publishing API: a scheduler, or a script)`);
const API = ROUTE === 'api';

// ---------------------------------------------------------------------------------------------------------------
// The limits, each with its source and the day it was read (out of the research behind this skill, 2026-12-11).
// A size in "MB" or "GB" on a platform's page is read as 1024-based (the larger reading, so a FAIL is never
// stricter than the page); Bluesky's is given in bytes.

const KiB = 1024, MiB = 1024 * KiB, GiB = 1024 * MiB;
type Source = { name: string; url: string };
// `api`: a limit only the place's publishing API documents (the app and the website give none): a FAIL on --route
// api, a note by hand (the default route)
type Rule = { n: number; src: Source; read: string; api?: boolean };
const rule = (n: number, src: Source, read = '2026-12-11'): Rule => ({ n, src, read });
const apiRule = (n: number, src: Source, read = '2026-12-11'): Rule => ({ n, src, read, api: true });
// The codecs a place lists (ffprobe's names), where it lists them, and what a file in another one gets there: FAIL
// where the place takes only those; warn where it only recommends them. A place that lists none here (YouTube,
// LinkedIn, Bluesky: the research found no codec list, only containers) gets a note, as a codec the place lists beyond
// H.264 and HEVC does: audara delivers H.264 with AAC, which every place here takes. Containers the same way
// (`containers`, by containerOf's names: mp4, mov, webm, mkv, avi, mpeg, ts, wmv, flv, 3gp), at the level the place's
// own words give them. `api`: the list is only the place's publishing API's (Instagram's, TikTok's, Facebook's), so
// its level holds on --route api and a file outside it is a note by hand.
type Codecs = { list: string[]; level: Level; where: string; src: Source; read: string; api?: boolean };
const codecs = (list: string[], level: Level, where: string, src: Source, read = '2026-12-11'): Codecs => ({ list, level, where, src, read });
const apiCodecs = (list: string[], level: Level, where: string, src: Source, read = '2026-12-11'): Codecs => ({ ...codecs(list, level, where, src, read), api: true });

const SRC = {
  ytSettings: { name: 'YouTube Help, video settings', url: 'https://support.google.com/youtube/answer/57404' },
  ytHashtags: { name: 'YouTube Help, hashtags', url: 'https://support.google.com/youtube/answer/6390658' },
  ytShorts: { name: 'YouTube Help, Shorts up to 3 minutes', url: 'https://support.google.com/youtube/answer/15424877' },
  ytLinks: { name: 'YouTube Help, links in Shorts', url: 'https://support.google.com/youtube/answer/13748639' },
  ytFormats: { name: 'YouTube Help, supported file formats', url: 'https://support.google.com/youtube/troubleshooter/2888402' },
  ytCover: { name: 'YouTube Help, custom thumbnails', url: 'https://support.google.com/youtube/answer/72431' },
  ytTitleShown: { name: 'vidIQ (third-party)', url: 'https://vidiq.com/blog/post/youtube-shorts-titles/' },
  igApi: { name: 'Instagram Graph API, IG User media', url: 'https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/ig-user/media' },
  igReels: { name: 'Instagram, Reels', url: 'https://about.instagram.com/features/reels/' },
  igHashtags: { name: 'Instagram via Social Media Today, 2025-12-18', url: 'https://www.socialmediatoday.com/news/instagram-implements-new-limits-on-hashtag-use/808309/' },
  igTips: { name: 'Instagram, recommendation tips', url: 'https://creators.instagram.com/blog/instagram-recommendations-eligibility-tips-creators' },
  ttPost: { name: 'TikTok Content Posting API, Direct Post', url: 'https://developers.tiktok.com/doc/content-posting-api-reference-direct-post' },
  ttMedia: { name: 'TikTok Content Posting API, media', url: 'https://developers.tiktok.com/docs/en/content-posting-api-media-transfer-guide' },
  ttApp4000: { name: 'onlinemarketing.de, 2023-08-04 (TikTok gives no figure)', url: 'https://onlinemarketing.de/social-media-marketing/tiktok-captions-limit-4000-zeichen' },
  ttHashtags5: { name: 'Social Media Today, 2025-08-17 (TikTok gives no figure)', url: 'https://www.socialmediatoday.com/news/tiktok-implements-five-hashtag-limit-per-post/757857/' },
  ttElements: { name: 'TikTok Creator Academy', url: 'https://www.tiktok.com/creator-academy/en/article/elements-of-tiktok-video' },
  ttStudio: { name: 'TikTok Creator Academy, Studio Web', url: 'https://www.tiktok.com/creator-academy/article/power-of-tiktok-studio-web' },
  ttWebHelp: { name: 'TikTok Help, tools for creators', url: 'https://www.tiktok.com/support/faq_detail?id=7581820704895703564&lang=en' },
  ttRewards: { name: 'TikTok Help, Creator Rewards Program', url: 'https://www.tiktok.com/support/faq_detail?id=7581821550694013452&lang=en' },
  xCount: { name: 'X docs, counting characters', url: 'https://docs.x.com/resources/fundamentals/counting-characters' },
  xPremium: { name: 'X Help, Premium', url: 'https://help.x.com/en/using-x/x-premium-how-to' },
  xVideos: { name: 'X Help, x-videos', url: 'https://help.x.com/en/using-x/x-videos' },
  xLonger: { name: 'X Help, longer videos', url: 'https://help.x.com/en/using-x/premium-longer-videos' },
  xApi: { name: 'X API, media best practices', url: 'https://docs.x.com/x-api/media/quickstart/best-practices' },
  xHashtags: { name: 'Business Today, 2025-06-26 (Musk on hashtags)', url: 'https://www.businesstoday.in/technology/news/story/esthetic-nightmare-elon-musk-says-hashtags-will-be-banned-on-x-ads-starting-tomorrow-481950-2025-06-26' },
  fbCreators: { name: 'Facebook creators, unoriginal content', url: 'https://creators.facebook.com/blog/combating-unoriginal-content' },
  fbReelsApi: { name: 'Facebook Reels Publishing API', url: 'https://developers.facebook.com/docs/video-api/guides/reels-publishing' },
  fbCaptions: { name: 'Graph API, video captions', url: 'https://developers.facebook.com/docs/graph-api/reference/video/captions/' },
  liVideo: { name: 'LinkedIn Help, video', url: 'https://www.linkedin.com/help/linkedin/answer/a548372' },
  liPost: { name: 'LinkedIn Help, post length', url: 'https://www.linkedin.com/help/learning/answer/a528176' },
  liCaptions: { name: 'LinkedIn Help, captions', url: 'https://www.linkedin.com/help/linkedin/answer/a7486279' },
  liAutoCaptions: { name: 'LinkedIn Help, automatic captions', url: 'https://www.linkedin.com/help/linkedin/answer/a1360638' },
  liSeeMore: { name: 'third-party figures; LinkedIn gives none', url: '(AuthoredUp and Hootsuite guides, which disagree)' },
  thApi: { name: 'Threads API overview', url: 'https://developers.facebook.com/docs/threads/overview' },
  bsVideo: { name: 'Bluesky lexicon app.bsky.embed.video', url: 'https://github.com/bluesky-social/atproto/blob/main/packages/api/lexicons/app/bsky/embed/video.json' },
  bsPost: { name: 'Bluesky lexicon app.bsky.feed.post', url: 'https://github.com/bluesky-social/atproto/blob/main/packages/api/lexicons/app/bsky/feed/post.json' },
  bsLength: { name: 'Bluesky, 2026-08-26 (via Gigazine)', url: 'https://gigazine.net/gsc_news/en/20260826-bluesky-post-video-10-min/' },
  bsFormats: { name: 'Bluesky blog, video, 2024-09-11', url: 'https://bsky.social/about/blog/09-11-2024-video' },
} satisfies Record<string, Source>;

const LIMITS = {
  'youtube-shorts': {
    title: rule(100, SRC.ytSettings),              // characters
    titleShown: rule(40, SRC.ytTitleShown),        // shelves and feed tiles cut a title about here
    description: rule(5000, SRC.ytSettings),       // characters
    coverHeight: rule(640, SRC.ytCover),           // minimum height in pixels
    coverBytes: rule(50 * MiB, SRC.ytCover),       // desktop upload
    hashtags: rule(60, SRC.ytHashtags),            // over this, YouTube ignores every hashtag on the video
    seconds: rule(180, SRC.ytShorts),              // over this, a square or vertical upload is a long-form video
    claimSeconds: rule(60, SRC.ytShorts),          // over this, any copyright claim blocks the Short worldwide
    linksClickable: rule(0, SRC.ytLinks),          // URLs in a Short's description aren't links
    // ".MOV .MPEG-1 .MPEG-2 .MPEG4 .MP4 .MPG .AVI .WMV .MPEGPS .FLV 3GPP WebM DNxHR ProRes CineForm HEVC" (MPEG-2 as a
    // transport stream too, as cameras record it); another (Matroska) often goes up all the same: a warning
    containers: codecs(['mp4', 'mov', 'mpeg', 'ts', 'avi', 'wmv', 'flv', '3gp', 'webm'], 'warn', 'YouTube lists the formats it takes as', SRC.ytFormats),
  },
  instagram: {
    text: rule(2200, SRC.igApi),                   // characters in a caption
    hashtags: rule(5, SRC.igHashtags),             // a Reel or post, since December 2025 (the API page still says 30)
    mentions: rule(20, SRC.igApi),
    recommendSeconds: rule(180, SRC.igReels),      // longer Reels aren't recommended to new audiences
    seconds: rule(20 * 60, SRC.igReels),           // the longest Reel
    // the rest of what it takes is its publishing API's "Reel specifications" (the app documents none of it): a FAIL
    // on --route api, a note by hand
    apiSeconds: rule(15 * 60, SRC.igApi), apiMinSeconds: rule(3, SRC.igApi), apiBytes: rule(300 * MiB, SRC.igApi),
    width: apiRule(1920, SRC.igApi),               // pixels: "Maximum columns (horizontal pixels): 1920"
    fpsMin: apiRule(23, SRC.igApi), fpsMax: apiRule(60, SRC.igApi),
    mbps: apiRule(25, SRC.igApi),                  // "Video bitrate: VBR, 25Mbps maximum" (the video's, measured)
    yuv420: apiRule(1, SRC.igApi),                 // 4:2:0 colour only (documented; the number isn't used)
    // "MOV or MP4 (MPEG-4 Part 14), no edit lists, moov atom at the front of the file"; "progressive scan" (the
    // numbers aren't used)
    noEditLists: apiRule(1, SRC.igApi), moovFront: apiRule(1, SRC.igApi), progressive: apiRule(1, SRC.igApi),
    audioRate: apiRule(48000, SRC.igApi), audioChannels: apiRule(2, SRC.igApi),
    // "Required aspect ratio is between 0.01:1 and 10:1 but we recommend 9:16" (width to height, as it displays)
    aspectMin: apiRule(0.01, SRC.igApi), aspectMax: apiRule(10, SRC.igApi),
    shape: rule(9 / 16, SRC.igTips),               // 9:16 without borders, for recommendations
    // "HEVC or H.264", "AAC" (the API's spec; Meta's ad spec says H.264; the app lists none)
    videoCodecs: apiCodecs(['h264', 'hevc'], 'FAIL', "Instagram's publishing API takes", SRC.igApi),
    audioCodecs: apiCodecs(['aac'], 'FAIL', "Instagram's publishing API takes", SRC.igApi),
    containers: apiCodecs(['mp4', 'mov'], 'FAIL', "Instagram's publishing API takes", SRC.igApi), // "MOV or MP4"
  },
  tiktok: {
    textApi: rule(2200, SRC.ttPost),               // UTF-16 units, posting API (what a scheduler can send)
    textApp: rule(4000, SRC.ttApp4000),            // characters, the app (reported)
    hashtags: rule(5, SRC.ttHashtags5),            // reported cap
    hashtagsAdvised: rule(3, SRC.ttElements),      // "2 to 3 relevant hashtags"
    seconds: rule(60 * 60, SRC.ttStudio),          // uploads in the app and on Studio Web
    // "All TikTok creators can post 3-minute videos, while some have access to post 5-minute or 10-minute videos"
    // (a warning through the API: its creator info says which); "The longest video a developer can send via the
    // initialize Upload Video endpoint is 10 minutes" (a FAIL through the API)
    apiSeconds: rule(180, SRC.ttMedia), apiMaxSeconds: rule(10 * 60, SRC.ttMedia),
    rewardsSeconds: rule(60, SRC.ttRewards),       // Creator Rewards pays for videos at least a minute long
    bytes: rule(30 * GiB, SRC.ttStudio),
    apiBytes: rule(4 * GiB, SRC.ttMedia),          // through the posting API (a scheduler)
    shortSide: rule(720, SRC.ttWebHelp),          // "720x1280 or higher" (Help Center, web upload)
    // "Minimum of 360 pixels for both height and width", "Maximum of 4096 pixels for both height and width" (the
    // posting API's; the app and Studio Web give none, so it FAILs on --route api only)
    apiMinSide: rule(360, SRC.ttMedia), apiMaxSide: rule(4096, SRC.ttMedia),
    // "Minimum of 23 FPS", "Maximum of 60 FPS": the posting API's too (the app and Studio Web give none)
    fpsMin: apiRule(23, SRC.ttMedia), fpsMax: apiRule(60, SRC.ttMedia),
    // "H.264 (recommended), H.265, VP8 or VP9" in MP4, WebM or MOV: the only codecs TikTok lists, its posting API's
    // (the web upload names MP4 and WebM, no codec); no audio codec anywhere
    videoCodecs: apiCodecs(['h264', 'hevc', 'vp8', 'vp9'], 'FAIL', "TikTok's posting API, the only codec list TikTok gives, takes", SRC.ttMedia),
    // "MP4 (recommended), WebM, MOV" (the posting API); "MP4 or WebM" (the web upload): MOV is a note by hand
    containers: apiCodecs(['mp4', 'webm', 'mov'], 'FAIL', "TikTok's posting API takes", SRC.ttMedia),
    webContainers: codecs(['mp4', 'webm'], 'note', "TikTok's web upload names", SRC.ttWebHelp),
  },
  x: {
    text: rule(280, SRC.xCount),                   // weighted (twitter-text v3: see xWeighted)
    textPremium: rule(25000, SRC.xPremium),
    url: rule(23, SRC.xCount),                     // what any link counts
    hashtags: rule(1, SRC.xHashtags),              // advice: X's owner calls them unneeded; banned in X ads
    seconds: rule(140, SRC.xVideos),               // an account without Premium (by hand: X Help)
    secondsPremium: rule(4 * 3600, SRC.xLonger),   // x.com and iOS; Android 10 minutes
    secondsAndroid: rule(10 * 60, SRC.xLonger),
    // the API's (--route api), a Post's video: "0.5 seconds–20 minutes" without Premium, "0.5 seconds–6 hours" for
    // "X Premium / verified accounts" (a note by hand, where X Help's hold)
    apiSeconds: rule(20 * 60, SRC.xApi), apiSecondsPremium: rule(6 * 3600, SRC.xApi), apiMinSeconds: apiRule(0.5, SRC.xApi),
    bytes: rule(512 * MiB, SRC.xVideos), bytesPremium: rule(16 * GiB, SRC.xLonger),
    // the web upload (x.com's composer, where a caption file goes): at most 1920x1200 or 1200x1900, 40 fps, 25 Mbps,
    // shapes from 1:2.39 to 2.39:1 (X Help, x-videos); the bitrate is the video's, measured (its stream's, else the
    // file's less its sound). (No container list was read for X: a file not in MP4 is a note.) They FAIL by hand and
    // are notes on --route api, where the API's 60 fps and 1:3 to 3:1 FAIL.
    web: { landscape: [1920, 1200], portrait: [1200, 1900], fps: 40, mbps: 25, aspect: 2.39, src: SRC.xVideos, read: '2026-12-11' },
    aspect: rule(3, SRC.xApi),                     // the API: between 1:3 and 3:1
    fpsMax: rule(60, SRC.xApi),                    // the API (--route api): the fastest frames
    // the format rules of X's API page FAIL on both routes (X Help gives its web upload no format of its own):
    yuv420: rule(1, SRC.xApi),                     // YUV 4:2:0 only
    progressive: rule(1, SRC.xApi),                // "Must use progressive scan"
    squarePixels: rule(1, SRC.xApi),               // "Pixel aspect ratio: must have 1:1"
    audioChannels: rule(2, SRC.xApi),              // mono or stereo
    aacLC: rule(1, SRC.xApi),                      // "AAC-LC only (HE-AAC not supported)": Main, HE-AAC... FAIL
    srtBytes: rule(1 * MiB, SRC.xApi),             // SRT only
    // "H.264 High Profile recommended"; "AAC-LC only (HE-AAC not supported)"
    videoCodecs: codecs(['h264'], 'warn', 'X recommends', SRC.xApi),
    audioCodecs: codecs(['aac'], 'FAIL', 'X takes', SRC.xApi),
  },
  facebook: {
    hashtags: rule(5, SRC.fbCreators),             // advice: "up to five hashtags, no links in captions"
    apiSeconds: rule(90, SRC.fbReelsApi), apiMinSeconds: rule(3, SRC.fbReelsApi), // the app takes any length
    // the rest is its Reels publishing API's "Video Specifications" too (the app documents none of it): a FAIL on
    // --route api, a note by hand
    fpsMin: apiRule(24, SRC.fbReelsApi), fpsMax: apiRule(60, SRC.fbReelsApi),     // the API's; the app says none
    // "1080 x 1920 pixels (recommended). Minimum is 540 x 960 pixels" (the short side 540, the long 960)
    minShort: apiRule(540, SRC.fbReelsApi), minLong: apiRule(960, SRC.fbReelsApi),
    // its table says "9 x 16"; its error 1363040 "Aspect ratios for videos need to be between 16x9 and 9x16": the wider
    // range is what FAILs, the table's 9:16 a note
    aspect: apiRule(16 / 9, SRC.fbReelsApi),
    // "Fixed frame rate", "Progressive scan", "Chroma subsampling 4:2:0" (the numbers aren't used)
    fixedRate: apiRule(1, SRC.fbReelsApi), progressive: apiRule(1, SRC.fbReelsApi), yuv420: apiRule(1, SRC.fbReelsApi),
    // "Codec – AAC Low Complexity", "Sample rate – 48kHz", "Channels – Stereo", "Audio bitrate – 128kbs+"
    aacLC: apiRule(1, SRC.fbReelsApi), audioRate: apiRule(48000, SRC.fbReelsApi), stereo: apiRule(2, SRC.fbReelsApi),
    audioKbps: apiRule(128, SRC.fbReelsApi),
    srtBytes: rule(200 * KiB, SRC.fbCaptions),     // filename.locale.srt
    // "H.264/H.265 (VP9, AV1 also accepted)", "AAC-LC": the Reels publishing API's; the app documents no format
    videoCodecs: apiCodecs(['h264', 'hevc', 'vp9', 'av1'], 'FAIL', "Facebook's Reels publishing API takes", SRC.fbReelsApi),
    audioCodecs: apiCodecs(['aac'], 'FAIL', "Facebook's Reels publishing API takes", SRC.fbReelsApi),
    // ".mp4 (recommended)": a recommendation, so a note on either route
    containers: codecs(['mp4'], 'note', "Facebook's Reels publishing API (a scheduler; the app lists none) recommends", SRC.fbReelsApi),
  },
  linkedin: {
    text: rule(3000, SRC.liPost),                  // characters
    seeMore: rule(140, SRC.liSeeMore),             // shown on a phone before "see more" (about 210 on a computer)
    seconds: rule(15 * 60, SRC.liVideo), minSeconds: rule(3, SRC.liVideo), minSecondsApp: rule(2, SRC.liVideo),
    bytes: rule(5 * GiB, SRC.liVideo), minBytes: rule(75 * KiB, SRC.liVideo),
    longSide: rule(4096, SRC.liVideo), shortSide: rule(2304, SRC.liVideo), // 256x144 to 4096x2304
    minLong: rule(256, SRC.liVideo), minShort: rule(144, SRC.liVideo),
    aspect: rule(2.4, SRC.liVideo),                // between 1:2.4 and 2.4:1
    fpsMin: rule(10, SRC.liVideo), fpsMax: rule(60, SRC.liVideo),
    mbps: rule(30, SRC.liVideo),
    captionFiles: rule(1, SRC.liCaptions),         // one SRT a video
    // automatic captions for every member and Page, reviewable before viewers see them, in these languages
    autoCaptions: { langs: ['English', 'Spanish', 'Portuguese', 'French', 'German', 'Italian', 'Indonesian', 'Turkish', 'Arabic', 'Dutch'], src: SRC.liAutoCaptions, read: '2026-12-11' },
    // "MP4, MOV, WEBM, MKV and others" (AVI, WMV, MPEG1/2 among them); no codec list. Another is a note
    containers: codecs(['mp4', 'mov', 'webm', 'mkv', 'avi', 'wmv', 'mpeg'], 'note', 'LinkedIn names, among others,', SRC.liVideo),
  },
  threads: {
    // its publishing API's spec (the Threads API overview's video specifications), the app taken to match for these:
    text: rule(500, SRC.thApi),                    // characters
    seconds: rule(5 * 60, SRC.thApi), bytes: rule(1 * GiB, SRC.thApi),
    width: rule(1920, SRC.thApi),
    fpsMin: rule(23, SRC.thApi), fpsMax: rule(60, SRC.thApi),
    yuv420: rule(1, SRC.thApi),
    audioRate: rule(48000, SRC.thApi), audioChannels: rule(2, SRC.thApi),
    // and the API's alone, as Instagram's same lines are (a FAIL on --route api, a note by hand): "MOV or MP4 (MPEG-4
    // Part 14), no edit lists, moov atom at the front of the file", "progressive scan", "VBR, 100 Mbps maximum" (the
    // video's, measured), "Required aspect ratio is between 0.01:1 and 10:1 but we recommend 9:16"
    noEditLists: apiRule(1, SRC.thApi), moovFront: apiRule(1, SRC.thApi), progressive: apiRule(1, SRC.thApi),
    mbps: apiRule(100, SRC.thApi), aspectMin: apiRule(0.01, SRC.thApi), aspectMax: apiRule(10, SRC.thApi),
    // "HEVC or H.264", "AAC" (the publishing API's spec; the app is taken to match)
    videoCodecs: codecs(['h264', 'hevc'], 'FAIL', 'Threads takes', SRC.thApi),
    audioCodecs: codecs(['aac'], 'FAIL', 'Threads takes', SRC.thApi),
    containers: codecs(['mp4', 'mov'], 'FAIL', 'Threads takes', SRC.thApi), // "MOV or MP4"
  },
  bluesky: {
    text: rule(300, SRC.bsPost),                   // graphemes
    textBytes: rule(3000, SRC.bsPost),             // UTF-8 bytes
    seconds: rule(10 * 60, SRC.bsLength),          // since 2026-08-26
    bytes: rule(300_000_000, SRC.bsVideo),
    vttBytes: rule(20_000, SRC.bsVideo), vttTracks: rule(20, SRC.bsVideo), // WebVTT only
    // "Bluesky currently supports .mp4, .mpeg, .webm, and .mov video files" (the lexicon stores an MP4)
    containers: codecs(['mp4', 'mpeg', 'webm', 'mov'], 'FAIL', 'Bluesky takes', SRC.bsFormats),
  },
};
type Destination = keyof typeof LIMITS;
const DESTINATIONS = Object.keys(LIMITS) as Destination[];
const LABEL: Record<Destination, string> = {
  'youtube-shorts': 'YouTube Shorts', instagram: 'Instagram', tiktok: 'TikTok', x: 'X', facebook: 'Facebook',
  linkedin: 'LinkedIn', threads: 'Threads', bluesky: 'Bluesky',
};
// Where no destination documents a frame rate, the range the documented ones share is advice.
const FPS_USUAL = [23, 60];
// The publishing API whose own limits a line names (LIMITS: api)
const API_NAME: Partial<Record<Destination, string>> = {
  instagram: "Instagram's publishing API", tiktok: "TikTok's posting API", facebook: "Facebook's Reels publishing API", x: "X's API",
  threads: "Threads' publishing API",
};
/** The places whose publishing API's own limits were read (LIMITS: api); the others are checked as by hand. */
const API_READ: Destination[] = ['instagram', 'tiktok', 'x', 'facebook', 'threads'];
/** A limit's level on the route checked: one only the place's API documents (api) is a note by hand. */
const at = (r: { api?: boolean } | undefined, level: Level = 'FAIL'): Level => r?.api && !API ? 'note' : level;
/** What a note by hand says of such a limit: where it holds. */
const handTail = (r: { api?: boolean } | undefined) => r?.api && !API ? '; a FAIL on --route api (a scheduler, or a script); by hand, the app and the website give no such limit' : '';

// ---------------------------------------------------------------------------------------------------------------
// Helpers

const FFPROBE = process.env.FFPROBE || 'ffprobe';
const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const INSTALL = 'install ffmpeg (Windows: winget install Gyan.FFmpeg; macOS: brew install ffmpeg; Linux: sudo apt install ffmpeg), or set FFMPEG and FFPROBE to its programs';

function run(cmd: string[], cwd?: string): { code: number; out: string; err: string } {
  let p: ReturnType<typeof Bun.spawnSync>;
  try { p = Bun.spawnSync(cmd, { cwd, stdout: 'pipe', stderr: 'pipe' }); }
  catch { fail(`${cmd[0]} didn't start: ${INSTALL}`); }
  return { code: p.exitCode ?? -1, out: p.stdout.toString(), err: p.stderr.toString() };
}
function rel(p: string): string {
  const r = path.relative(process.cwd(), p);
  return (r && !r.startsWith('..') && !path.isAbsolute(r) ? r : p).replace(/\\/g, '/');
}
const num = (n: number) => n.toLocaleString('en-US');
const bytes = (b: number) => b >= GiB ? `${(b / GiB).toFixed(2)} GB` : b >= MiB ? `${(b / MiB).toFixed(1)} MB` : `${Math.max(1, Math.round(b / KiB))} KB`;
const cite = (r: { src: Source; read: string }) => ` (${r.src.name}, read ${r.read})`;
function clock(sec: number): string {
  const s = Math.round(sec), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}` : `${m}:${String(r).padStart(2, '0')}`;
}
/** A length to the millisecond: 5:00.021. */
function clockMs(sec: number): string {
  const ms = Math.round(sec * 1000);
  return `${clock(Math.floor(ms / 1000))}.${String(ms % 1000).padStart(3, '0')}`;
}
/** A length against a limit, as a line says it: to the second, but to the millisecond when it is over the limit by
 *  less than a second (5:00.021 against 5:00, which "5:00" would hide; a millisecond over at least). */
const lengthOver = (sec: number, limit: number) => sec > limit && sec - limit < 1 ? clockMs(Math.max(sec, limit + 0.001)) : clock(sec);
/** Seconds from "m:ss", "h:mm:ss" or a plain number; undefined for anything else, "0:99" included. */
function parseClock(s: string): number | undefined {
  const m = /^(?:(\d+):)?(\d{1,2}):(\d{2}(?:\.\d+)?)$/.exec(s.trim());
  if (m) {
    if (+m[3] >= 60 || (m[1] !== undefined && +m[2] > 59)) return undefined;
    return (m[1] ? +m[1] * 3600 : 0) + +m[2] * 60 + +m[3];
  }
  return /^\d+(\.\d+)?$/.test(s.trim()) ? +s : undefined;
}
/** The same time exactly, as a fraction of whole numbers (`num`/`den`, den a power of ten), for comparing with a
 *  stream's clock in its own ticks, where a float can land either side (350 ticks of 1/1000 s are 0.35000000000000003
 *  s as one); undefined where parseClock gives none. */
function exactClock(s: string): { num: bigint; den: bigint } | undefined {
  if (parseClock(s) === undefined) return undefined;
  const parts = s.trim().split(':'), [whole, frac = ''] = parts.pop()!.split('.');
  const den = 10n ** BigInt(frac.length);
  const minutes = parts.reduce((a, p) => a * 60n + BigInt(p), 0n);
  return { num: (minutes * 60n + BigInt(whole)) * den + BigInt(frac || '0'), den };
}
/** `num`/`den` (den above 0) as a decimal to `places` places, rounded half away from zero, worked in whole numbers:
 *  no float on the way, so 0.34999999999999999 is said as that, not 0.35, and any number of places (a float's
 *  toFixed stops at 100, and threw after the cover was written). */
function decimal(num: bigint, den: bigint, places: number): string {
  const neg = num < 0n, a = neg ? -num : num;
  const t = ((2n * a * 10n ** BigInt(places) + den) / (2n * den)).toString().padStart(places + 1, '0');
  return (neg && /[1-9]/.test(t) ? '-' : '') + (places ? `${t.slice(0, -places)}.${t.slice(-places)}` : t);
}
const chars = (s: string) => [...s].length;
const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
const graphemes = (s: string) => [...segmenter.segment(s)].map((g) => g.segment);
function opening(s: string, n = 60): string {
  const first = s.split('\n')[0];
  return chars(first) > n ? [...first].slice(0, n - 3).join('') + '...' : first;
}

/** A post's text as the destination gets it: UTF-8 without a byte-order mark, its ends trimmed. Undefined (and a
 *  FAIL) when the file isn't UTF-8. */
function readPost(file: string, add: Add): string | undefined {
  const name = path.basename(file);
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(readFileSync(file)).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim();
  } catch {
    add('FAIL', name, 'not UTF-8: save it as UTF-8 so every character arrives as written');
    return undefined;
  }
}

// Hashtags (# or the full-width ＃ some keyboards type, then letters, marks, digits or _, not digits alone) and
// @mentions (letters, digits, _ and inner dots), each found where the platforms find them: not inside a word.
const HASHTAG = /(?<![\p{L}\p{M}\p{N}_&#＃/])[#＃]([\p{L}\p{M}\p{N}_]*[\p{L}\p{M}_][\p{L}\p{M}\p{N}_]*)/gu;
const MENTION = /(?<![\p{L}\p{M}\p{N}_.@＠])[@＠]([A-Za-z0-9_](?:[A-Za-z0-9_.]*[A-Za-z0-9_])?)/gu;
const unique = (xs: string[]) => [...new Set(xs.map((x) => x.toLowerCase()))];
const hashtagsIn = (s: string) => unique([...s.matchAll(HASHTAG)].map((m) => '#' + m[1]));
const mentionsIn = (s: string) => unique([...s.matchAll(MENTION)].map((m) => '@' + m[1]));

// Links, found as twitter-text finds them (its extractor and conformance/tld_lib.yml,
// https://github.com/twitter/twitter-text), since X counts each one 23:
// - after a character that isn't a Latin letter, a digit, @, $ or # (Chinese or Japanese right before one is fine);
// - with http(s)://, a domain in any script and an ending twitter-text knows; then a port, a path and a query of Latin
//   (accents too), Cyrillic, digits and URL punctuation only, the path ending on a letter, a digit or + - = _ # /.
//   So text right after a link, Japanese or a full stop, is text again (X counts each Japanese character 2);
// - without, a domain in Latin letters (its ending may be in any script) whose ending twitter-text knows: one of its
//   generic endings or country codes, below, or punycode (xn--...); not after - _ . or /, so an email address isn't
//   one. X counts every one of these 23, a single name under a country code too ("audara.io", "fal.ai", and file
//   names that look like one: "main.py", "README.md"): twitter-text v3 (extractUrlsWithIndices) keeps every domain it
//   finds without a protocol; the exception for short ones under a country code was its 1.x library's. Without a
//   path, such a link is its domain alone: a port or a query right after it ("example.com:8080",
//   "example.com?utm_source=video") counts as text, as twitter-text 3.1.0 counts it; with a path, all of it is the link.
// An ending twitter-text doesn't know (example.zz, https://example.zz/a) is no link: its characters count as text.
// twitter-text's own lists of endings, as its 3.1.0 release has them (js/src/regexp/validGTLD.js and validCCTLD.js,
// https://github.com/twitter/twitter-text; unchanged on its master since 2020-03-31, read 2026-12-11): 1,259 generic
// endings and 315 country codes, in every script it lists, kept in twitter-text-tlds.ts beside this file with their
// copyright and license (Apache License 2.0, its text in LICENSE-twitter-text.txt).
const COUNTRY = new Set(TLD_COUNTRY);
const LATIN = '\\u00c0-\\u00d6\\u00d8-\\u00f6\\u00f8-\\u00ff\\u0100-\\u024f\\u0253\\u0254\\u0256\\u0257\\u0259\\u025b\\u0263\\u0268\\u026f\\u0272\\u0289\\u028b\\u02bb\\u0300-\\u036f\\u1e00-\\u1eff';
const URL_RE = (() => {
  const dc = '[^\\s\\x21-\\x2f\\x3a-\\x40\\x5b-\\x60\\x7b-\\x7e\\ufffe\\ufeff\\uffff\\u202a-\\u202e]'; // a domain's character
  const gp = `[a-z\\u0400-\\u04ff0-9!*';:=+,.$/%#\\[\\]\\-\\u2013_~|&@${LATIN}]`;                      // a path's
  const parens = `\\((?:${gp}+|${gp}*\\(${gp}+\\)${gp}*)\\)`;
  const end = `(?:[+\\-a-z\\u0400-\\u04ff0-9=_#/${LATIN}]|${parens})`;
  // (a port, the path, captured for the rule on country codes below, and a query)
  const rest = `(?::\\d+)?((?:/(?:${gp}*(?:${parens}${gp}*)*${end})?)?)(?:\\?[a-z0-9!?*'@();:&=+$/%#\\[\\]\\-_.,~|]*[a-z0-9\\-_&=#/])?`;
  // (an ending: one of twitter-text's, not followed by a letter, digit, @, + or -; or punycode)
  const tlds = [...TLD_GENERIC, ...TLD_COUNTRY].sort((a, b) => b.length - a.length).join('|');
  const ending = `(?:(?:${tlds})(?![0-9a-z@+\\-])|xn--[\\-0-9a-z]+)`;
  const before = '(?<![A-Za-z0-9@＠$#＃\\u202a-\\u202e';
  return new RegExp(
    `${before}])https?://(?:(?:${dc}(?:[_-]|${dc})*)?${dc}\\.)+${ending}${rest}` +
    `|${before}._/\\-])((?:[\\-a-z0-9${LATIN}]+\\.)+)(${ending})${rest}`, 'giu');
})();
/** The links in a text, where twitter-text finds them (above): what X counts 23 each. `plain`: a domain with no
 *  protocol, no www., no path, under a two-letter country code ("main.py", "README.md", "audara.io"), which X counts
 *  but a reader takes for a file's name as often as for a site's. */
function urlsIn(s: string): { url: string; at: number; plain: boolean }[] {
  const out: { url: string; at: number; plain: boolean }[] = [];
  for (const m of s.matchAll(URL_RE)) {
    const [labels, tld, path] = [m[2], m[3], m[4]]; // (group 1: a link with http(s)://'s path)
    // (a country code under a second-level com, co, org... reads as a site: bbc.co.uk, globo.com.br)
    const plain = labels !== undefined && /^[a-z]{2}$/i.test(tld) && COUNTRY.has(tld.toLowerCase()) && !path && !/^www\./i.test(labels)
      && !/\.(com|co|org|net|gov|edu|ac)\.$/i.test(labels);
    // (without a protocol or a path, the link is the domain alone: a port or a query after it is text, as twitter-text
    // 3.1.0's extractUrlsWithIndices has it; the search goes on after them, as its does)
    out.push({ url: labels !== undefined && !path ? labels + tld : m[0], at: m.index!, plain });
  }
  return out;
}
/** The links a note about links in a caption is about (the places that don't count them, only advise on them): text
 *  with a protocol, a www. start, a generic ending, or a country-code domain with a path ("audara.io/x"); not a bare
 *  name under a country code ("main.py, README.md, setup.sh" are files, not links, to most readers). */
const linksIn = (s: string) => urlsIn(s).filter((u) => !u.plain).map((u) => u.url);

/** X's weighted length, by twitter-text's v3 rules (https://github.com/twitter/twitter-text, config/v3.json): the
 *  text in Unicode NFC; a link (as twitter-text finds it: urlsIn) 23 whatever its length; an emoji (a whole
 *  sequence: a flag, a skin tone, a family) 2; code points up to U+10FF (Latin, Greek, Cyrillic, Hebrew, Arabic,
 *  Indic, Thai...) and
 *  U+2000-200D, U+2010-201F, U+2032-2037 (spaces, dashes, quotes, primes) 1; everything else 2 (Chinese, Japanese,
 *  Korean, most symbols). */
function xWeighted(text: string): number {
  const s = text.normalize('NFC');
  const light = (cp: number) => cp <= 0x10ff || (cp >= 0x2000 && cp <= 0x200d) || (cp >= 0x2010 && cp <= 0x201f) || (cp >= 0x2032 && cp <= 0x2037);
  const emoji = (g: string) => /\p{Regional_Indicator}|\u20E3/u.test(g) || (/\p{Extended_Pictographic}/u.test(g) && (g.length > 1 || g.codePointAt(0)! > 0x10ff));
  const plain = (t: string) => graphemes(t).reduce((w, g) => w + (emoji(g) ? 2 : [...g].reduce((n, ch) => n + (light(ch.codePointAt(0)!) ? 1 : 2), 0)), 0);
  let w = 0, from = 0;
  for (const u of urlsIn(s)) { w += plain(s.slice(from, u.at)) + LIMITS.x.url.n; from = u.at + u.url.length; }
  return w + plain(s.slice(from));
}

type Level = 'ok' | 'note' | 'warn' | 'FAIL';
type Finding = { level: Level; what: string; msg: string };
type Add = (level: Level, what: string, msg: string) => void;

function report(out: Finding[], dest: Destination): number {
  const pad = Math.min(16, Math.max(...out.map((f) => f.what.length)));
  for (const f of out) console.log(`${f.level.padEnd(4)}  ${f.what.padEnd(pad)}  ${f.msg}`);
  const fails = out.filter((f) => f.level === 'FAIL').length;
  if (fails && dest === 'youtube-shorts' && opts.has('full')) console.log(`${fails} problem(s): the Shorts post is incomplete or exceeds YouTube's limits.`);
  else if (fails) console.log(`${fails} problem(s): ${LABEL[dest]} would refuse, cut or ignore them where the line says.`);
  else console.log(`Nothing ${LABEL[dest]} documents against it. This checks limits, not whether it is good: watch it on a phone.`);
  return fails;
}

// ---------------------------------------------------------------------------------------------------------------
// Media, read with ffprobe

type Media = {
  bytes: number; duration?: number; container: string; format: string; mbps?: number; faststart?: boolean;
  /** an MP4's or MOV's tracks that carry an edit list (an elst box: ffmpeg writes one for AAC's start-up delay and for
   *  B-frames), read from its boxes (mp4Layout) */
  editLists?: number;
  /** 'packets': the file records no length (a WebM streamed as it was recorded), so it was measured from its packets */
  lengthFrom?: 'file' | 'packets';
  /** the video's own bitrate (Mbps): its stream's, as the file records it, else the file's less its sound's */
  videoMbps?: { mbps: number; from: string };
  /** set where its video stream says it lasts half a frame or more past what its packets reach (a download cut short:
   *  its last frames missing, shortOfStream): what it says against what they hold, said (frameRates' short) */
  short?: string;
  /** index: the stream's in the file (the one read, and the one ffmpeg takes a frame from); w x h: the frame as stored
   *  (turned as it plays); dw x dh: as it displays (its pixels' shape applied), for shape; frames: the frames it shows,
   *  one per time shown (shownFrames, frameRates), else its packets, as the file records them or as counted; fps: its
   *  average rate, those frames over the time they show (frameRates), as a line says it (snapped), else its header's;
   *  times: when each frame shows, from the first, gaps: the times between them, tick: its clock's step, span: the time
   *  its frames show, and regular: every frame on one steady grid, one after another (frameRates), all in seconds;
   *  clock: the same frames on the stream's own clock, exact, for every verdict on a rate (ticks: each frame's time in
   *  ticks after the first; n/d: a tick in seconds; span: the time they show, in ticks); origin: its first shown
   *  frame's time, in seconds after the file's start (where ffmpeg's -ss counts from); field: its field order as
   *  ffprobe names it (progressive, tt, bb, tb, bt, unknown, or none); turned: stored turned or upside down, a display
   *  matrix (rotation) turning it upright as it plays */
  video?: { index: number; codec: string; profile: string; w: number; h: number; dw: number; dh: number; sar: string; field: string; turned: boolean; frames?: number; pixFmt: string; fps?: number; times?: number[]; gaps?: number[]; tick?: number; span?: number; regular?: boolean; clock?: Clock; origin?: number; bits: number; space: string; range: string; transfer: string };
  /** profile: AAC's as ffprobe names it (LC, Main, HE-AAC, HE-AACv2, LTP...); kbps: its bitrate, the larger of what it
   *  averages (its stream's, as the file records it) and the most an MP4 or a MOV declares for it (its esds box: ffmpeg
   *  writes the rate it was set to there, so a quiet or silent track set to 192k isn't read as the few kbps it
   *  averages) */
  audio?: { codec: string; profile: string; rate: number; channels: number; kbps?: number };
};
/** A picture's frames on its stream's own clock (frameRates): `ticks`, each frame's time after the first, one per
 *  time shown, whole numbers; a tick is `n`/`d` seconds; `span`, the time they show, in ticks, the whole tick at or
 *  after where they end; `end`, where they end, as pictureEnd gives it, an exact fraction of ticks, end[0] / end[1]
 *  (frameRates: 31.2 ticks for 26 frames at 50 fps on 1/60 s, 26/50 s; where none is exact, rounded down); `first`, the first frame's own time on that
 *  clock, as its packet gives it (frame k's is first + ticks[k]); `decoded`, read from its frames as the decoder gives
 *  them (shownFrames: its packets give no pts). */
type Clock = { ticks: number[]; n: number; d: number; span: number; end: [bigint, bigint]; first: number; decoded: boolean };

/** A positive number from ffprobe's text, or undefined ("N/A", 0, nothing). */
const positive = (x: unknown) => { const n = parseFloat(String(x ?? '')); return Number.isFinite(n) && n > 0 ? n : undefined; };

/** A file as ffprobe reads it: its first video stream (not a cover picture attached to it) and its first audio one.
 *  `rates`: read the frames the video shows (shownFrames: every video packet's time) for its rates (frameRates). */
function probe(file: string, rates = true): { media?: Media; error?: string } {
  const r = run([FFPROBE, '-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', file]);
  if (r.code !== 0) return { error: r.err.trim().split('\n').pop() || `ffprobe exited ${r.code}` };
  let j: any;
  try { j = JSON.parse(r.out); } catch { return { error: 'ffprobe gave no answer it could read' }; }
  const streams: any[] = j.streams ?? [];
  const vs = streams.find((s) => s.codec_type === 'video' && !s.disposition?.attached_pic);
  const as = streams.find((s) => s.codec_type === 'audio');
  const rate = (s?: string) => { const m = /^(\d+)\/(\d+)$/.exec(s ?? ''); return m && +m[2] ? +m[1] / +m[2] : undefined; };
  const format = String(j.format?.format_name ?? '');
  const media: Media = {
    bytes: statSync(file).size,
    duration: positive(j.format?.duration) ?? positive(vs?.duration),
    container: containerOf(file, format, String(j.format?.tags?.major_brand ?? '')), format,
  };
  if (media.duration) media.lengthFrom = 'file';
  else if (vs && media.container !== 'image') {
    // a file that records no length (a WebM streamed as it was recorded: a browser's MediaRecorder, or ffmpeg writing
    // to a pipe) is as long as its packets' times say
    const span = packetSpan(file);
    if (span) { media.duration = span; media.lengthFrom = 'packets'; }
  }
  if (j.format?.bit_rate) media.mbps = +j.format.bit_rate / 1e6;
  else if (media.duration) media.mbps = media.bytes * 8 / media.duration / 1e6;
  if (vs) {
    // a phone's video stored sideways shows turned: its displayed size is what platforms see
    const turn = Number(vs.side_data_list?.find((d: any) => d.rotation !== undefined)?.rotation ?? vs.tags?.rotate ?? 0) || 0;
    const rot = Math.abs(turn) % 180;
    // (a display matrix that turns it, or flips it upside down: either way its rows as it plays aren't its rows as
    // stored)
    const mx = String(vs.side_data_list?.find((d: any) => d.displaymatrix !== undefined)?.displaymatrix ?? '').split(/\r?\n/)
      .map((l) => l.replace(/^\s*[0-9a-f]+:/i, '').trim()).filter(Boolean).join(' ').split(/\s+/).map(Number);
    const turned = Math.abs(turn) % 360 !== 0 || (mx.length === 9 && mx[4] < 0);
    const pixFmt = String(vs.pix_fmt ?? '');
    const deep = /p(9|10|12|14|16)(le|be)?$/.exec(pixFmt);
    const bits = +(vs.bits_per_raw_sample ?? 0) || (deep ? +deep[1] : 8);
    // its pixels' shape (sample aspect ratio): a 720x480 frame of 2:3 pixels displays 480x480, square
    const sm = /^(\d+):(\d+)$/.exec(String(vs.sample_aspect_ratio ?? ''));
    const sar = sm && +sm[1] > 0 && +sm[2] > 0 ? +sm[1] / +sm[2] : 1;
    const [cw, ch, dw] = [+vs.width, +vs.height, Math.round(+vs.width * sar)];
    const index = +vs.index || 0;
    // its rates, from the frames it shows (a variable rate's burst hides in its average: 120 fps for half a second
    // averages 24 over 4.5 s; and the header's average counts frames an edit list hides, over a stream's length that
    // can end before its last frame does); not for a picture ffmpeg reads as an image (a PNG, a JPEG). A video in a
    // still picture's codec (Motion JPEG, PNG or GIF frames in a MOV, an AVI, an animated GIF) is read as any other:
    // a burst hides in its average too, and a download of it can be cut short. One frame of such a codec is a still
    // picture (checkMedia), unless its file states more frames and lasts past it (shortOfStream: a download cut short)
    const still = media.container === 'image';
    const shown = rates && !still ? shownFrames(file, vs) : undefined;
    const fr = shown ? frameRates(shown, vs) : undefined;
    media.video = {
      index, codec: String(vs.codec_name ?? '?'), profile: String(vs.profile ?? ''),
      w: rot === 90 ? ch : cw, h: rot === 90 ? cw : ch, dw: rot === 90 ? ch : dw, dh: rot === 90 ? dw : ch,
      sar: sar !== 1 ? `${sm![1]}:${sm![2]}` : '1:1', field: String(vs.field_order ?? ''), turned,
      // (its frames: those it shows, else the packets the file records, else, a still picture's codec, those counted,
      // never its length times a nominal rate)
      frames: fr?.times.length ?? positive(vs.nb_frames) ?? (still || STILL_CODECS.has(String(vs.codec_name)) ? packetCount(file, index) : undefined),
      pixFmt, fps: fr?.fps ?? rate(vs.avg_frame_rate) ?? rate(vs.r_frame_rate), times: fr?.times, gaps: fr?.gaps, tick: fr?.tick, span: fr?.span, regular: fr?.regular, clock: fr?.clock, bits,
      // (where its first shown frame is, in seconds after the file's start, where ffmpeg's -ss counts from)
      origin: shown ? Math.max(0, shown.times[0] * shown.tick - (parseFloat(j.format?.start_time) || 0)) : undefined,
      space: String(vs.color_space ?? ''), range: String(vs.color_range ?? ''), transfer: String(vs.color_transfer ?? ''),
    };
    // (a stream that says it lasts half a frame or more past what its packets reach: a download cut short. Its length
    // is what they reach, every stream's, not what the file says: a second of 60 fps cut before its frame 49 says
    // 1.000 s and holds 0.800)
    if (fr?.short) { media.short = fr.short; media.duration = packetSpan(file) ?? fr.span; }
    // (a file is as long as its picture plays at least: one whose last frame shows long after the rest can record its
    // video stream, and so the file, as ending before that frame does)
    if (fr && media.duration !== undefined && fr.span > media.duration + fr.period + 1e-6) media.duration = fr.span;
    // the video's bitrate: its stream's (MP4 records it; Matroska's muxers often as a BPS tag), else the file's less
    // its sound's
    const own = positive(vs.bit_rate) ?? positive(vs.tags?.BPS) ?? positive(vs.tags?.['BPS-eng']);
    if (own) media.videoMbps = { mbps: own / 1e6, from: "its video stream's" };
    else if (media.duration) {
      const sound = as ? positive(as.bit_rate) ?? positive(as.tags?.BPS) ?? positive(as.tags?.['BPS-eng']) ?? 0 : 0;
      media.videoMbps = { mbps: (media.bytes * 8 / media.duration - sound) / 1e6, from: `the file's${as ? ', less its sound' : ''}` };
    }
  }
  const layout = /mp4|mov/.test(format) ? mp4Layout(file) : undefined;
  if (layout) { media.faststart = layout.moovFirst; media.editLists = layout.editLists; }
  if (as) {
    const avg = positive(as.bit_rate) ?? positive(as.tags?.BPS) ?? positive(as.tags?.['BPS-eng']);
    const most = Math.max(avg ?? 0, layout?.audioMaxBitrate ?? 0);
    media.audio = { codec: String(as.codec_name ?? '?'), profile: String(as.profile ?? ''), rate: +(as.sample_rate ?? 0), channels: +(as.channels ?? 0), kbps: most > 0 ? most / 1000 : undefined };
  }
  return { media };
}

/** A stream's packets, counted (ffprobe reads them without decoding). */
function packetCount(file: string, index: number): number | undefined {
  const r = run([FFPROBE, '-v', 'error', '-select_streams', String(index), '-count_packets', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', file]);
  return r.code === 0 ? positive(r.out.trim()) : undefined;
}

/** A packet's time from ffprobe's csv of pts,dts,...,flags: its pts, else its dts; undefined with neither, or when
 *  ffprobe flags it discard (D: what an edit list hides, as the frames before a cut copied from inside a GOP). */
function packetTime(p: string[]): number | undefined {
  if (p.length < 3 || p[p.length - 1].includes('D')) return undefined;
  return [p[0], p[1]].map((x) => parseFloat(x)).find(Number.isFinite);
}

/** A file's length from its packets' times (pts, else dts; those an edit list hides left out), read without decoding:
 *  from the first packet's start to the last one's end. Undefined when ffprobe reads no packet with a time. */
function packetSpan(file: string): number | undefined {
  const r = run([FFPROBE, '-v', 'error', '-show_entries', 'packet=pts_time,dts_time,duration_time,flags', '-of', 'csv=p=0', file]);
  if (r.code !== 0) return undefined;
  let start = Infinity, end = -Infinity;
  for (const line of r.out.split('\n')) {
    const p = line.trim().split(','), t = packetTime(p), d = parseFloat(p[2]);
    if (t === undefined) continue;
    start = Math.min(start, t);
    end = Math.max(end, t + (Number.isFinite(d) ? d : 0));
  }
  return end > start ? end - start : undefined;
}

/** The frames a video stream shows, as a player shows them, from its packets (read without decoding): those with a
 *  time (pts, else dts), less those ffprobe flags discard (D: what an edit list hides, as the frames before a cut
 *  copied from inside a GOP, at negative times) and any before the stream's first shown time (its start_time); one per
 *  distinct time, in the order they show (a file with B-frames stores them out of it). `times` on the stream's own
 *  clock (its time base, a tick `n`/`d` seconds; with none, microseconds), whole ticks, `tick` that clock's step in
 *  seconds, `last` the last frame's packet duration on it (0 when its packet gives none), `reach` the latest end any
 *  of those packets gives (its time plus its duration: with B-frames the last in decode order, which can be held,
 *  isn't the last shown). Undefined when no packet carries a time. A stream with a packet that gives the time it is
 *  decoded but not the time it shows (pts missing, dts there: an AVI with B-frames, whose first frame, decoded at 0,
 *  shows at tick 1) is read from its frames as the decoder gives them instead (decoding it, slower): each at the time
 *  ffmpeg's filters see it, its best-effort timestamp (one missing, as that AVI's last, the frame before's plus its
 *  duration, as ffmpeg counts it), with its own duration. (shorts.ts reads them the same way, from packets and,
 *  for those streams, from their decoded frames: what the two check is the same picture.) */
function shownFrames(file: string, vs: any): Shown | undefined {
  const tb = /^(\d+)\/(\d+)$/.exec(String(vs.time_base ?? ''));
  const exact = !!tb && +tb[1] > 0 && +tb[2] > 0;
  // (the times in the clock's own ticks, exact; with no time base, in seconds as ffprobe prints them, to the microsecond)
  const [n, d] = exact ? [+tb![1], +tb![2]] : [1, 1_000_000], tick = n / d, scale = exact ? 1 : 1e6;
  const idx = String(+vs.index || 0);
  const r = run([FFPROBE, '-v', 'error', '-select_streams', idx, '-show_entries', `packet=${exact ? 'pts,dts,duration' : 'pts_time,dts_time,duration_time'},flags`, '-of', 'csv=p=0', file]);
  if (r.code !== 0) return undefined;
  let rows = r.out.split('\n').map((line) => line.trim().split(','));
  const decoded = rows.some((p) => packetTime(p) !== undefined && !Number.isFinite(parseFloat(p[0])));
  if (decoded) {
    const f = run([FFPROBE, '-v', 'error', '-select_streams', idx, '-show_entries', `frame=${exact ? 'best_effort_timestamp,duration' : 'best_effort_timestamp_time,duration_time'}`, '-of', 'csv=p=0', file]);
    if (f.code !== 0) return undefined;
    let prev: number | undefined, prevDur = 0;
    rows = f.out.split('\n').filter((line) => line.trim()).map((line) => {
      const [b, du] = line.trim().split(','), dur = parseFloat(du) || 0;
      let t = parseFloat(b);
      if (!Number.isFinite(t)) t = prev === undefined ? 0 : prev + prevDur;
      [prev, prevDur] = [t, dur];
      return [String(t), 'N/A', String(dur), '_'];
    });
  }
  const startPts = exact ? parseFloat(vs.start_pts) : NaN, startTime = parseFloat(vs.start_time);
  const start = Number.isFinite(startPts) ? startPts : Number.isFinite(startTime) ? Math.round(startTime / tick) : -Infinity;
  // (each time shown, and the longest packet duration given at it)
  const at = new Map<number, number>();
  let reach = -Infinity;
  for (const p of rows) {
    const t0 = packetTime(p);
    if (t0 === undefined) continue;
    const t = Math.round(t0 * scale), dur = Math.round((parseFloat(p[2]) || 0) * scale);
    if (t < start) continue;
    at.set(t, Math.max(at.get(t) ?? 0, dur > 0 ? dur : 0));
    reach = Math.max(reach, t + (dur > 0 ? dur : 0));
  }
  if (!at.size) return undefined;
  const times = [...at.keys()].sort((a, b) => a - b);
  return { times, n, d, tick, last: at.get(times[times.length - 1])!, reach, decoded };
}
type Shown = { times: number[]; n: number; d: number; tick: number; last: number; reach: number; decoded?: boolean };

/** A video's rates from the frames it shows (shownFrames), one per time shown: a frame a microsecond or less after the
 *  one before ((p_k - p_prev) x n x 1,000,000 <= d, in whole ticks of n/d s: float seconds put a 1 µs tick just over
 *  1e-6, 1,000,000 fps) is that frame shown twice, left out, so a repeat a tick after the first frame doesn't lift 91
 *  frames in 4 s over TikTok's 23. Every rate, peak and average reads the frames left. `times`, when each shows, from
 *  the first, `gaps`, the times between them, `tick`, the clock's step, all in seconds; `clock`, the same on the
 *  stream's own clock, exact (Clock); `regular`, a regular picture (regularGrid: every frame within timeSlack of one
 *  steady grid, one after another, none excepted, from 3 frames) and `P` its period; `span`, how long its picture
 *  shows: from its first frame to its end by the rule shorts.ts keeps word for word (pictureEnd: its last frame's
 *  time plus its packet's duration, else `period`, the stream's frame period: its r_frame_rate, 240 at most, else its
 *  average, else its median gap; or the stream's duration where that is longer, as far as its packets reach; a
 *  regular picture's N periods, unless its packets hold it past them), never the file's (its sound can run longer),
 *  and on `clock` the whole tick at or after that; `short`, set where the stream's duration says half a frame or
 *  more past what its packets reach (shortOfStream, the rule shorts.ts's cut, burn and check keep: a download cut
 *  short, its last frames missing), its frames said at its rate (1/P in a regular picture, else `period`'s); and
 *  `fps`, its average as a line says it: its frames over that span, the rate the clocks can't tell from
 *  it where there is one (`snap`), else as measured. What "on average" says, never the header's avg_frame_rate, which
 *  counts the frames an edit list hides (120 at 120 fps before a cut copied from a GOP's middle) over the stream's
 *  length (a last frame shown long after the rest: 73 frames over 4 s, 18.25 fps, which ffprobe gives as 30, its
 *  stream 2.433 s long). A verdict reads the clock (under, peak), never `fps`. */
function frameRates(s: Shown, vs: any): { times: number[]; gaps: number[]; tick: number; span: number; period: number; regular: boolean; P?: number; fps?: number; clock: Clock; short?: string } {
  const { tick, n, d } = s, N = BigInt(n), D = BigInt(d);
  const ticks: number[] = [];
  for (const p of s.times) { const k = p - s.times[0]; if (!ticks.length || BigInt(k - ticks[ticks.length - 1]) * N * 1_000_000n > D) ticks.push(k); }
  const times = ticks.map((k) => k * tick);
  const gaps = times.slice(1).map((x, i) => x - times[i]);
  const rate = (x?: string) => { const m = /^(\d+)\/(\d+)$/.exec(x ?? ''); return m && +m[1] > 0 && +m[2] > 0 ? +m[1] / +m[2] : undefined; };
  const nominal = rate(vs.r_frame_rate), header = rate(vs.avg_frame_rate);
  const median = [...gaps].sort((a, b) => a - b)[Math.floor(gaps.length / 2)];
  const period = nominal && nominal <= 240 ? 1 / nominal : header ? 1 / header : median ?? 0;
  const grid = regularGrid(times, tick);
  // (where it ends, in ticks after its first frame, by the rule shorts.ts keeps word for word (pictureEnd): its last
  // frame's own end, the stream's length as far as its packets reach, a regular picture's N periods; for the clock's
  // sums in whole numbers, the whole tick at or after it, so no time before its end reads as past it)
  const lastAt = s.times[s.times.length - 1] - s.times[0];
  const said = positive(vs.duration), says = said !== undefined ? Math.round(said / tick) : undefined;
  const pic = pictureEnd(ticks, lastAt, s.last, s.reach - s.times[0], Math.round(period / tick), grid ? grid.P / tick : undefined, says ?? 0, tick);
  const spanT = Math.ceil(pic.end), span = pic.end * tick;
  // (that end as an exact fraction of ticks, for --at to be compared with exactly (cover): a whole number of ticks as
  // it is; a regular picture's N periods, where N times a period read exactly lands within a millionth of a tick of
  // it: its frames' own, their last tick over N - 1, or the fraction nearest its fitted period with N or less below
  // (26 frames at 30 fps on 1/40 s, 4/3 ticks each, end at 26/30 s: read to a millionth of a tick, 0.86666667 was
  // taken, past it), else a rate the stream gives (r_frame_rate, avg_frame_rate) or a whole or television one; else
  // the float pictureEnd gives, rounded down to a millionth of a tick, so a time at its very edge is refused and none
  // past it taken (26 frames at 12.5 fps on 1/60 s, before their 24/5 ticks were read, ended a hair past 2.08 s, and
  // --at 2.08 was taken))
  const F = ticks.length, frac = (x?: string) => { const m = /^(\d+)\/(\d+)$/.exec(x ?? ''); return m && +m[1] > 0 && +m[2] > 0 ? [BigInt(m[1]), BigInt(m[2])] : undefined; };
  let end: [bigint, bigint] | undefined = Number.isInteger(pic.end) ? [BigInt(pic.end), 1n] : undefined;
  if (!end && grid) {
    const periods = [F > 1 ? [BigInt(ticks[F - 1]), BigInt(F - 1)] : undefined, nearestFraction(grid.P / tick, F)];
    for (const r of [frac(vs.r_frame_rate), frac(vs.avg_frame_rate), [BigInt(Math.round(1 / grid.P)), 1n], [BigInt(Math.round(1.001 / grid.P) * 1000), 1001n]]) if (r && r[0] > 0n) periods.push([r[1] * D, r[0] * N]);
    for (const p of periods) if (p && p[1] > 0n && Math.abs(F * Number(p[0]) / Number(p[1]) - pic.end) <= 1e-6) { end = [BigInt(F) * p[0], p[1]]; break; }
  }
  end ??= [BigInt(Math.floor((Number.isFinite(pic.end) ? pic.end : 0) * 1e6)), 1_000_000n];
  // (a download cut short, by the rule shorts.ts keeps word for word: its claim, the stream's duration as ffprobe gives
  // it, none for a file that records none; and the frames its container states, for one frame left of many)
  const cut = says !== undefined ? shortOfStream(ticks, s.reach - s.times[0], s.last, grid ? grid.P / tick : undefined, says, positive(vs.nb_frames) ?? 0) : null;
  const R = grid ? 1 / grid.P : period > 0 ? 1 / period : 0;
  const short = cut ? `its stream says ${(says! * tick).toFixed(3)} s (${num(cut.held + cut.missing)} frames at ${fpsText(R)}) and its packets hold ${(cut.reach * tick).toFixed(3)} s (${num(cut.held)} frame${cut.held === 1 ? '' : 's'}): the file is short of what it says, its last frame${cut.missing === 1 ? '' : 's'} missing (a download cut short?)` : undefined;
  return { times, gaps, tick, span, period, regular: !!grid, P: grid?.P, fps: span > 0 ? snap(ticks.length, span, tick) : undefined, clock: { ticks, n, d, span: spanT, end, first: s.times[0], decoded: !!s.decoded }, short };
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

/** What the clocks' rounding can cost a frame's time (s, the timestamp slack): half a tick of its own clock, and half
 *  a millisecond more for the millisecond clock it may have been rounded to before (WebM and Matroska keep times in
 *  milliseconds, and a copy into an MP4 carries that rounding onto its finer clock: a steady 30 fps from 33 and 34 ms
 *  steps, copied onto 1/16384 s, steps 540, 541, 557 and 558 ticks). */
const timeSlack = (tick: number) => tick / 2 + 0.0005;

/** The grid that fits frames best in the worst case (minimax): of the lines t = a + k x P through frames shown at
 *  `t` (seconds) in slots `k` (whole numbers, rising), the one whose farthest frame is nearest, its start `a`, its
 *  period `P` and how far that frame is (`far`). How far the farthest is, half the band t - k x P spans, is convex in
 *  P and least between the shortest and the longest step (the time between two frames over their slots): a
 *  golden-section search finds its narrowest, to the double, as shorts.ts's does. Not least squares, which can miss
 *  a fit that holds: 36 frames of a steady 60.5 fps on a millisecond clock fit 1/60.5 s steps within 0.475 ms, and
 *  the least-squares period missed by 0.509. Nor a bisection over the slopes of the frames' convex hull, which an edge
 *  slope its upper and lower chains share turned the wrong way: a steady 60.5 fps, 243 frames on a millisecond clock
 *  copied onto 1/15360 s, fits within 0.522 ms and read 0.577, over its 0.533. */
function minimax(k: number[], t: number[]): { a: number; P: number; far: number } {
  const n = t.length;
  const at = (P: number) => {
    let hi = -Infinity, lo = Infinity;
    for (let i = 0; i < n; i++) { const r = t[i] - k[i] * P; if (r > hi) hi = r; if (r < lo) lo = r; }
    return { a: (hi + lo) / 2, P, far: (hi - lo) / 2 };
  };
  if (n < 2) return at(0);
  let a = Infinity, b = -Infinity;
  for (let i = 1; i < n; i++) { const s = (t[i] - t[i - 1]) / (k[i] - k[i - 1]); if (s < a) a = s; if (s > b) b = s; }
  const g = (Math.sqrt(5) - 1) / 2;
  let x1 = b - g * (b - a), x2 = a + g * (b - a), w1 = at(x1).far, w2 = at(x2).far;
  for (let i = 0; i < 200 && b - a > 1e-15 * Math.abs(b); i++) {
    if (w1 <= w2) { b = x2; x2 = x1; w2 = w1; x1 = b - g * (b - a); w1 = at(x1).far; }
    else { a = x1; x1 = x2; w1 = w2; x2 = a + g * (b - a); w2 = at(x2).far; }
  }
  return at((a + b) / 2);
}

/** The fraction nearest `x` (> 0) with `most` or less below, as [above, below]: the last of its continued fraction's
 *  convergents within that, or the semiconvergent past it where that is nearer (a fitted period of 4.8 ticks, 24/5). */
function nearestFraction(x: number, most: number): [bigint, bigint] | undefined {
  if (!(x > 0) || !Number.isFinite(x) || most < 1) return undefined;
  let [p0, q0, p1, q1] = [0, 1, 1, 0], y = x;
  for (let i = 0; i < 64; i++) {
    const a = Math.floor(y), q2 = q0 + a * q1;
    if (q2 > most) break;
    [p0, q0, p1, q1] = [p1, q1, p0 + a * p1, q2];
    if (y - a < 1e-12) break;
    y = 1 / (y - a);
  }
  const k = Math.floor((most - q0) / q1), [p, q] = [p0 + k * p1, q0 + k * q1];
  return q > 0 && Math.abs(p / q - x) < Math.abs(p1 / q1 - x) ? [BigInt(p), BigInt(q)] : [BigInt(p1), BigInt(q1)];
}
/** Whether frames shown at `t` (seconds from the first, in order) make a regular picture: every one within timeSlack
 *  of a + k x P for k = 0, 1, 2... in turn, none excepted, a and P the grid that fits them best in the worst case
 *  (minimax); from 3 frames (2 gaps). It holds across a change of clock: a steady 61 fps on a millisecond clock
 *  copied onto 1/16384 s steps 262, 278 and 279 ticks, its gaps more than a tick apart, but every frame is within
 *  half a millisecond and half a tick of 1/61 s steps. shorts.ts keeps the same rule. Undefined when they don't; else
 *  P. */
function regularGrid(t: number[], tick: number): { P: number } | undefined {
  if (t.length < 3) return undefined;
  const g = minimax(t.map((_, k) => k), t);
  return g.P > 0 && g.far <= timeSlack(tick) + 1e-9 ? { P: g.P } : undefined;
}

/** Whether a video's frames average under `lo` fps (L), a place's lowest rate, met when frames / (span - 2s - 1e-6) >=
 *  L: its frames, one per time shown, over the time they show (frameRates' span), that time less what the clocks'
 *  rounding can cost its two ends (twice timeSlack), and no other allowance (TikTok's and Instagram's 23 have no NTSC
 *  version: 92 frames at 22.98 fps fail it; NTSC's 23.976 against a 24 is said by ntscOf). In whole numbers on the
 *  stream's clock (a tick n/d s; 2s + 1e-6 = n/d + 1001/1,000,000 s), so equality is within: under when (span - 1) x n
 *  x 1,000,000 - 1,001 x d > 0 and frames x d x 1,000,000 < L times it. So a 4 s 23 fps file's copy at 22.88 doesn't
 *  meet 23. With no frames read, its header's rate under L. Never the rate a line says (snapped). `primeRate`: the
 *  sample rate of a copy that starts 1,024 samples later (AAC's start-up delay, in a copy with no edit list), its
 *  picture that much longer. */
function under(v: NonNullable<Media['video']>, lo: number, primeRate?: number): boolean {
  const c = v.clock;
  if (c) {
    // (scaled by d x 1,000,000 x the sample rate: the span, its two ends' slack, and 1,024 samples of a copy's sound)
    const sr = BigInt(primeRate ?? 1), [n, d] = [BigInt(c.n), BigInt(c.d)];
    const shortest = (BigInt(c.span) - 1n) * n * 1_000_000n * sr - 1001n * d * sr + (primeRate ? 1024n * d * 1_000_000n : 0n);
    return shortest > 0n && BigInt(c.ticks.length) * d * 1_000_000n * sr < BigInt(lo) * shortest;
  }
  if (v.fps === undefined || !(v.fps > 0)) return false;
  // (no frames read: its header's rate, over the time a copy adds where it counts its frames)
  return (primeRate && v.frames ? v.frames / (v.frames / v.fps + 1024 / primeRate) : v.fps) < lo - 1e-9;
}
/** NTSC's version of a lowest rate L of 24, 30 or 60 (L x 1000/1001: 23.976, 29.97, 59.94, how video carries film's
 *  24), named where a video's frames are a regular picture on that rate's grid within its timestamps' error (every
 *  frame within s of one grid of 1001/(1000 L) s steps, in whole numbers on its clock: the band its times span about
 *  it, (max - min) of p_k x n x 1000L - k x 1001 x d, at most 2s, (n + d/1000) x 1000L): '23.976' for 24. A place
 *  that documents L doesn't say whether that counts, so it is a warning there, not a FAIL; undefined for any other. */
function ntscOf(v: NonNullable<Media['video']>, lo: number): string | undefined {
  const name = ({ 24: '23.976', 30: '29.97', 60: '59.94' } as Record<number, string>)[lo], c = v.clock;
  if (!name || !v.regular || !c) return undefined;
  const [n, d, a, b] = [BigInt(c.n), BigInt(c.d), BigInt(lo * 1000), 1001n];
  let hi: bigint | undefined, low: bigint | undefined;
  c.ticks.forEach((p, k) => { const u = BigInt(p) * n * a - BigInt(k) * b * d; if (hi === undefined || u > hi) hi = u; if (low === undefined || u < low) low = u; });
  return hi !== undefined && (hi - low!) * 1000n <= (1000n * n + d) * a ? name : undefined;
}

/** k frames over `span` seconds as a rate: the whole rate, or a television one (23.976, 29.97, 59.94...), that the
 *  clocks can't tell from it (k at that rate within the rounding of the span's two ends, twice timeSlack), the nearer
 *  of them; else k / span. What a line says, never what decides a verdict (under, peak). */
function snap(k: number, span: number, tick: number): number {
  const fps = k / span, n = Math.round(fps), tv = Math.round(fps * 1.001);
  let best = fps, miss = 2 * timeSlack(tick) + 1e-6;
  for (const c of [n, [24, 30, 48, 60, 120].includes(tv) ? tv * 1000 / 1001 : 0]) if (c > 0 && Math.abs(span - k / c) <= miss) { best = c; miss = Math.abs(span - k / c); }
  return best;
}

/** A rate as a fraction of whole numbers, a/b fps: a limit of 60 is 60/1; a file's own average its frames over its
 *  span, (frames x d)/(span x n) on its clock. */
type Q = { a: bigint; b: bigint };
const perSecond = (L: number): Q => ({ a: BigInt(L), b: 1n });
const ownAverage = (c: Clock): Q => ({ a: BigInt(c.ticks.length) * BigInt(c.d), b: BigInt(c.span) * BigInt(c.n) });
const qNumber = (L: Q) => Number(L.a) / Number(L.b);
const bigMax = (x: bigint, y: bigint) => (x > y ? x : y);
/** How far a picture's frames (`c`, on its own clock) get ahead of a clock ticking at L = a/b fps (peak's rule), in
 *  whole numbers: U_k = p_k x n x a - k x b x d (u_k = t_k - k/L, times a x d); D is the largest U_i - U_j for i < j,
 *  D1 the least D over the frames with any one removed (the later frames' k each one less: U_k + b x d after it), read
 *  in one pass each way from prefix maxima and drawdowns and suffix minima and drawdowns. `lead`: D for a regular
 *  picture (it has no stray frame to set aside: setting a middle one aside halved a steady 60.3 fps's drift, and it
 *  passed 60 on a millisecond clock and failed copied onto 1/90000 s), D1 for any other of five frames or more (four
 *  left: a cadence to stray from), else D. `aside`: the frame set aside for it (-1 for none); `I` and `J`, the
 *  stretch that gives D. */
function ahead(c: Clock, L: Q, regular: boolean): { lead: bigint; aside: number; I: number; J: number } {
  const N = c.ticks.length, [n, d] = [BigInt(c.n), BigInt(c.d)], bd = L.b * d;
  const u = c.ticks.map((p, k) => BigInt(p) * n * L.a - BigInt(k) * bd);
  let D = 0n, I = 0, J = 0;
  for (let b = 1, top = 0; b < N; b++) { if (u[top] - u[b] > D) { D = u[top] - u[b]; I = top; J = b; } if (u[b] > u[top]) top = b; }
  if (regular || N < 5) return { lead: D, aside: -1, I, J };
  // (over u[0..m-1]: where its highest is, and its largest drawdown)
  const preTop: number[] = [-1], preD: bigint[] = [0n];
  for (let m = 1; m <= N; m++) {
    const b = m - 1, top = preTop[m - 1];
    preD.push(top >= 0 ? bigMax(preD[m - 1], u[top] - u[b]) : 0n);
    preTop.push(top < 0 || u[b] > u[top] ? b : top);
  }
  // (over u[m..N-1]: where its lowest is, and its largest drawdown)
  const sufLow: number[] = new Array(N + 1), sufD: bigint[] = new Array(N + 1);
  [sufLow[N], sufD[N]] = [-1, 0n];
  for (let m = N - 1; m >= 0; m--) {
    const low = sufLow[m + 1];
    sufD[m] = low >= 0 ? bigMax(sufD[m + 1], u[m] - u[low]) : 0n;
    sufLow[m] = low < 0 || u[m] < u[low] ? m : low;
  }
  let best: { lead: bigint; aside: number; I: number; J: number } | undefined;
  for (let m = 0; m < N; m++) {
    let x = bigMax(preD[m], sufD[m + 1]);
    if (m >= 1 && m + 1 < N) x = bigMax(x, u[preTop[m]] - u[sufLow[m + 1]] - bd);
    if (best === undefined || x < best.lead) best = { lead: x, aside: m, I, J };
  }
  return best!;
}
/** Whether a lead (ahead's, in its units: seconds x a x d) passes 2s + 1e-6 = n/d + 1001/1,000,000 s, what both ends
 *  of a stretch may be off: lead x 1,000,000 > (n x 1,000,000 + 1,001 x d) x a, in whole numbers, so equality is within
 *  (24 frames whose two stretches lead by exactly 1,002 µs on a 1/1000000 clock pass 60; a tick less time, they fail). */
const pastSlack = (lead: bigint, c: Clock, L: Q) => lead * 1_000_000n > (BigInt(c.n) * 1_000_000n + 1001n * BigInt(c.d)) * L.a;

/** The shortest stretch of frames shown at `t` (seconds, in order), the one at `aside` left out (its later frames a
 *  slot earlier), that gets ahead of a clock ticking at `L` fps by `least` at least: [i, j], indexes into t. For each
 *  last frame, the latest first one far enough ahead, from a stack of the frames ahead of every later one so far. */
function shortestAhead(t: number[], L: number, aside: number, least: number): [number, number] {
  const idx = t.map((_, k) => k).filter((k) => k !== aside), u = idx.map((k, r) => t[k] - r / L);
  const stack: number[] = [];
  let best: [number, number] = [0, idx.length - 1];
  for (let b = 0; b < u.length; b++) {
    // (the stack's u falls from its bottom: the last one still at least u[b] + least)
    let lo = 0, hi = stack.length - 1, a = -1;
    while (lo <= hi) { const m = (lo + hi) >> 1; if (u[stack[m]] >= u[b] + least) { a = stack[m]; lo = m + 1; } else hi = m - 1; }
    if (a >= 0 && b - a < best[1] - best[0]) best = [a, b];
    while (stack.length && u[stack[stack.length - 1]] <= u[b]) stack.pop();
    stack.push(b);
  }
  return [idx[best[0]], idx[best[1]]];
}

/** Whether a video's frames come faster than L fps (a fraction a/b: Q), and if so how fast: the stretch that decides
 *  it, its rate (`fps`, and as a line says it, `text`) and `where`, its frames and their times; `regular`, set for a
 *  regular picture (frameRates), whose own rate is named once, all its intervals over their time (a steady 66 fps on a
 *  millisecond clock is 66, three frames 10 ms apart 100). Undefined when they don't. The rule (shorts.ts keeps a
 *  copy of exactly this):
 *  - The frames shown, one per time shown (frameRates: a microsecond or less after the one before, in whole ticks, is
 *    that frame shown twice), p_k in the stream's ticks, a tick n/d s; L a fraction a/b of whole numbers (perSecond,
 *    or ownAverage: the file's frames over its span in ticks).
 *  - s, the timestamp slack: half a tick plus half a millisecond (timeSlack).
 *  - The frames run ahead of a clock ticking at L: U_k = p_k x n x a - k x b x d, whole numbers (BigInt); D = max over
 *    i < j of (U_i - U_j): how far frames i..j got ahead (more frames in less time than L allows).
 *  - D1 = the least D over the file with any one frame removed (the later frames' k each one less: U_k + b x d),
 *    computed in O(n) from prefix maxima and drawdowns and suffix minima and drawdowns (ahead).
 *  - The lead is D for a regular picture (no stray frame to set aside), D1 for any other of five frames or more (four
 *    left: a cadence to stray from), D for fewer.
 *  - Over L when lead x 1,000,000 > (n x 1,000,000 + 1,001 x d) x a, that is lead > 2s + 1e-6 (both ends of a stretch
 *    may be off by s), in whole numbers: equality is within (pastSlack). The stretch that decides it is named: its
 *    frames and their rate ("up to X fps"): of those ahead by D1 (less s, what rounding can hide) with that frame set
 *    aside, the shortest (30 fps dropping a frame every half second is 30 fps for 13 intervals, not 28.25 over 97),
 *    widened to the one that gives D where that holds it at the same rate (setting aside a frame inside a steady run
 *    splits it: 4 s at 30 fps after a first frame held 21 ms is frames 2 to 120, not 62 to 120).
 *  So a 120 fps burst in 12 fps footage is over 40; 61 fps held two seconds is over 60; a steady 61, 60.5 or 60.3 is
 *  over 60 on a millisecond clock and after a change of clock, a steady 61 for one second too (36 frames at 60.5 fps,
 *  45 at 60.3, 65 at 61, on 1/1000 s and copied onto 1/90000); a steady 60 isn't, on a millisecond clock or copied
 *  onto 1/16384 or 1/90000 s; a steady 30 with one frame early or extra isn't over 40, nor 60 fps of 120 fps
 *  footage's even frames with frame 5 kept too over 60, nor a steady 40 with two frames repeated a tick of 1/1000000 s
 *  later, on any clock; frames two ticks of 1/90 s apart are over 30; three frames 10 ms apart are over 60, three 17
 *  ticks of 1/1024 s apart aren't. No packet times: its header's rate against the limit. Never the average a line
 *  says (snapped). */
function peak(v: NonNullable<Media['video']>, L: Q): { fps: number; text: string; where: string; regular?: boolean } | undefined {
  const c = v.clock, limit = qNumber(L);
  if (v.times === undefined || v.tick === undefined || c === undefined) return v.fps !== undefined && v.fps > limit + 0.01 ? { fps: v.fps, text: fpsText(v.fps), where: '' } : undefined;
  const t = v.times, far = ahead(c, L, !!v.regular);
  if (!pastSlack(far.lead, c, L)) return undefined;
  const s2 = 2 * timeSlack(v.tick), n = t.length - 1;
  if (v.regular) return { ...rateHeld(n, t[n] - t[0], s2, v.fps), where: '', regular: true };
  // (the shortest stretch ahead by D1, or the one D gives where that holds it at the same rate; D1 in seconds)
  const [a, b] = shortestAhead(t, limit, far.aside, Number(far.lead) / (Number(L.a) * c.d) - timeSlack(v.tick));
  const short = rateHeld(b - a, t[b] - t[a], s2, v.fps), wide = rateHeld(far.J - far.I, t[far.J] - t[far.I], s2, v.fps);
  const [i, j, held] = far.I <= a && b <= far.J && wide.text === short.text ? [far.I, far.J, wide] : [a, b, short];
  const sec = (x: number) => x.toFixed(3);
  return { ...held, where: ` (frames ${num(i + 1)} to ${num(j + 1)}, ${sec(t[i])} to ${sec(t[j])} s)` };
}
/** Whether a video's frames keep a fixed rate, from the frames it shows (frameRates), judged against one grid
 *  (onOneGrid): every frame within timeSlack of start + k x period, k one after another, all but one isolated frame,
 *  and the picture's end (frameRates' span) where that grid's next slot leaves it. So a steady 30 fps on a
 *  millisecond clock is one, and so is the same copied onto a 1/16384 s clock (its steps of 540 to 558 ticks all
 *  within half a millisecond and half a tick of one grid), 29.97 on a millisecond clock, or 60 on a 1/100 s one (steps
 *  of 10 and 20 ms, every frame within 3.4 ms of its slot); and 60 fps then 57.14 (1,000 then 1,050 ticks of 1/60000 s,
 *  its steps within a millisecond of each other) isn't, its frames 25 ms off any one grid, nor 30 fps then 24, nor a
 *  frame dropped every half second (8 steps of two), nor a last frame held a second. `usual`: its median gap, `lo` and
 *  `hi` its shortest and longest, `last`, how long its last frame shows where the picture's end is what leaves the
 *  grid, in seconds. Undefined with fewer than 4 gaps. */
function rateVaries(v: NonNullable<Media['video']>): { varies: boolean; usual: number; lo: number; hi: number; last?: number } | undefined {
  if (v.times === undefined || v.gaps === undefined || v.tick === undefined || v.gaps.length < 4) return undefined;
  const sorted = [...v.gaps].sort((a, b) => a - b), usual = sorted[Math.floor(sorted.length / 2)];
  const grid = onOneGrid(v.times, timeSlack(v.tick) + 1e-9, v.span);
  const last = grid.end && v.span !== undefined ? v.span - v.times[v.times.length - 1] : undefined;
  return { varies: !grid.fixed, usual, lo: sorted[0], hi: sorted[sorted.length - 1], last };
}
/** Whether frames shown at `t` (seconds, in order) sit on one fixed-rate grid within `tol` (rateVaries), and the
 *  picture that ends at `end` (seconds) with them. A fixed rate is one where every frame shows within `tol` of start +
 *  k x period (both fitted: the line that keeps the farthest frame nearest), k one after another, all but one isolated
 *  frame: one early, late or extra (off the grid, or on a slot its neighbour has), or one missing (a step of two), or an
 *  early or late one, off the grid with the step of two it left beside it; and its end at most a frame after the last
 *  slot (a short last frame is one too), or two where that one frame is free (a frame missing at the end, its last held
 *  twice as long). Read first with k = 0, 1, 2... in turn, none excepted (the clock's own steps can't mislead it: 60 fps
 *  on a 1/100 s clock steps 10 and 20 ms); else each frame at its nearest slot of a grid read from the frames (a first
 *  period, the median time over w gaps in a row, w enough for the clock's steps to average out, then the mean of those
 *  within a quarter of it, its phase the frames' places round the circle, then a least-squares line, twice), and
 *  each isolated frame that could be the one left out tried in turn. `end`: set where the frames hold a grid that the
 *  picture's end leaves. */
function onOneGrid(t: number[], tol: number, end?: number): { fixed: boolean; end?: boolean } {
  const n = t.length, all = t.map((_, i) => i);
  /** the least-squares line through the frames `idx` at slots `k`: its start and its period */
  const line = (idx: number[], k: number[]) => {
    let sk = 0, st = 0;
    for (const i of idx) { sk += k[i]; st += t[i]; }
    const [mk, mt] = [sk / idx.length, st / idx.length];
    let num = 0, den = 0;
    for (const i of idx) { num += (k[i] - mk) * (t[i] - mt); den += (k[i] - mk) ** 2; }
    const P = den > 0 ? num / den : 0;
    return { a: mt - P * mk, P };
  };
  /** the line that keeps the farthest of the frames `idx`, at slots `k` (rising), nearest: its start, its period, and
   *  how far that frame is (minimax, the same fit as a regular picture's) */
  const fit = (idx: number[], k: number[]) => minimax(idx.map((i) => k[i]), idx.map((i) => t[i]));
  /** whether the picture ends by the slot after `last` (a short last frame too), or the one after that when `spare` */
  const ends = (g: { a: number; P: number }, last: number, spare: boolean) => end === undefined || end <= g.a + (last + (spare ? 2 : 1)) * g.P + tol;
  // (every frame in turn, none excepted)
  const seq = fit(all, all);
  if (seq.far <= tol) return ends(seq, n - 1, true) ? { fixed: true } : { fixed: false, end: true };
  // (each frame's slot on a grid read from them)
  const mean = (t[n - 1] - t[0]) / (n - 1);
  const w = Math.max(1, Math.min(Math.floor((n - 1) / 4), Math.ceil(10 * tol / mean)));
  const steps: number[] = [];
  for (let i = 0; i + w < n; i++) steps.push((t[i + w] - t[i]) / w);
  const median = [...steps].sort((x, y) => x - y)[Math.floor(steps.length / 2)];
  const near = steps.filter((x) => Math.abs(x / median - 1) <= 0.25);
  const P0 = near.reduce((s, x) => s + x, 0) / near.length;
  let sin = 0, cos = 0;
  for (const x of t) { sin += Math.sin(2 * Math.PI * x / P0); cos += Math.cos(2 * Math.PI * x / P0); }
  const phase = Math.atan2(sin, cos) / (2 * Math.PI) * P0;
  const k = t.map((x) => Math.round((x - phase) / P0));
  for (let pass = 0; pass < 2; pass++) { const L = line(all, k); if (!(L.P > 0)) return { fixed: false }; for (let i = 0; i < n; i++) k[i] = Math.round((t[i] - L.a) / L.P); }
  // (the steps that aren't one: one isolated frame makes two at most)
  const odd: number[] = [];
  for (let i = 1; i < n; i++) if (k[i] - k[i - 1] !== 1) odd.push(i);
  if (odd.length > 2) return { fixed: false };
  // (the frames that could be the one: beside a step that isn't one, and the farthest from the line)
  const L = line(all, k), off = (i: number) => Math.abs(t[i] - L.a - k[i] * L.P);
  let worst = 0;
  for (let i = 1; i < n; i++) if (off(i) > off(worst)) worst = i;
  const maybe = new Set([-1, worst, ...odd.flatMap((i) => [i - 1, i])]);
  let endOff = false;
  for (const skip of maybe) {
    const idx = skip < 0 ? all : all.filter((i) => i !== skip);
    // (k one after another: one step of two at most, a frame missing, or the slot the one left out was due at, beside it)
    let missing = 0, at = -1, ok = true;
    for (let m = 1; m < idx.length && ok; m++) {
      const step = k[idx[m]] - k[idx[m - 1]];
      if (step < 1) ok = false;
      else if (step > 1) { missing += step - 1; at = m; }
    }
    if (!ok || missing > 1 || (skip >= 0 && missing === 1 && !(idx[at - 1] === skip - 1 && idx[at] === skip + 1))) continue;
    const g = fit(idx, k);
    if (g.far > tol) continue;
    // (the last frame's slot: its own, or the one after the last kept where it is the one left out)
    if (ends(g, skip === n - 1 ? k[n - 2] + 1 : k[n - 1], skip < 0 && missing === 0)) return { fixed: true };
    if (skip !== n - 1) endOff = true;
  }
  return { fixed: false, end: endOff };
}
const over = (v: NonNullable<Media['video']>, limit: number) => peak(v, perSecond(limit)) !== undefined;
/** The rate of k gaps in `span` seconds, and as a line says it: a whole rate where the clock can't tell them apart
 *  (`slack`, what rounding to it can cost the span), or `also` (the file's average) where it can't tell those apart,
 *  else to two decimals. */
function rateHeld(k: number, span: number, slack: number, also?: number): { fps: number; text: string } {
  const n = Math.round(k / span);
  const close = (c?: number) => c !== undefined && c > 0 && Math.abs(span - k / c) <= slack + 1e-6;
  return { fps: k / span, text: close(n) ? `${n} fps` : close(also) ? fpsText(also!) : `${(k / span).toFixed(2)} fps` };
}

/** The container, by the names LIMITS lists them with: mp4, mov and 3gp told apart by the file's brand, webm and mkv
 *  by its EBML DocType (ffprobe names both "matroska,webm"); "image" for a picture file (PNG, JPEG, WebP...). */
function containerOf(file: string, format: string, brand: string): string {
  if (/^mov,mp4/.test(format)) { const b = brand.trim().toLowerCase(); return b === 'qt' ? 'mov' : /^3g/.test(b) ? '3gp' : 'mp4'; }
  if (/^matroska/.test(format)) return ebmlDocType(file) === 'webm' ? 'webm' : 'mkv';
  if (/_pipe$|^image2$/.test(format)) return 'image';
  return ({ mpeg: 'mpeg', mpegts: 'ts', asf: 'wmv' } as Record<string, string>)[format] ?? format.split(',')[0];
}

/** A Matroska file's DocType ("webm" or "matroska"), from the EBML header at its start. */
function ebmlDocType(file: string): string | undefined {
  const fd = openSync(file, 'r');
  try {
    const b = Buffer.alloc(128), n = readSync(fd, b, 0, 128, 0);
    if (n < 8 || b.readUInt32BE(0) !== 0x1a45dfa3) return undefined;
    const i = b.indexOf(Buffer.from([0x42, 0x82]), 4); // the DocType element
    if (i < 0 || i + 3 > n) return undefined;
    let len = 1; // its size: a variable-length integer, as long as its first byte's leading zeros say
    while (len <= 8 && !(b[i + 2] & (0x80 >> (len - 1)))) len++;
    let size = b[i + 2] & (0xff >> len);
    for (let k = 1; k < len; k++) size = size * 256 + b[i + 2 + k];
    return b.toString('latin1', i + 2 + len, Math.min(n, i + 2 + len + size)).replace(/\0+$/, '');
  } finally { closeSync(fd); }
}

/** An MP4's or MOV's layout, from its boxes, without decoding: `moovFirst`, whether its index (moov) comes before its
 *  data (mdat), so it plays while it downloads (from the top-level boxes); `editLists`, how many of its tracks carry
 *  an edit list (moov > trak > edts > elst), read from the index alone; `audioMaxBitrate`, the most its first sound
 *  track declares (bits a second: mdia > minf > stbl > stsd > mp4a > esds, or mp4a > wave > esds as a MOV keeps it,
 *  its DecoderConfigDescriptor's maxBitrate).
 *  Each undefined where the boxes don't say. */
function mp4Layout(file: string): { moovFirst?: boolean; editLists?: number; audioMaxBitrate?: number } {
  const fd = openSync(file, 'r');
  try {
    const size = fstatSync(fd).size, b = Buffer.alloc(16);
    let moovFirst: boolean | undefined, moov: { off: number; len: number } | undefined;
    for (let off = 0; off + 8 <= size;) {
      readSync(fd, b, 0, 16, off);
      let len = b.readUInt32BE(0), head = 8;
      const type = b.toString('latin1', 4, 8);
      if (len === 1) { len = Number(b.readBigUInt64BE(8)); head = 16; } else if (len === 0) len = size - off;
      if (len < head) break;
      if (type === 'mdat' && moovFirst === undefined) moovFirst = false;
      if (type === 'moov') { if (moovFirst === undefined) moovFirst = true; moov = { off: off + head, len: Math.min(len, size - off) - head }; break; }
      off += len;
    }
    if (!moov || moov.len > 512 * MiB) return { moovFirst };
    const m = Buffer.alloc(moov.len);
    readSync(fd, m, 0, moov.len, moov.off);
    // (the boxes inside one, each as its type and its contents' bounds)
    const children = (from: number, to: number) => {
      const out: { type: string; from: number; to: number }[] = [];
      for (let off = from; off + 8 <= to;) {
        let len = m.readUInt32BE(off), head = 8;
        if (len === 1 && off + 16 <= to) { len = Number(m.readBigUInt64BE(off + 8)); head = 16; } else if (len === 0) len = to - off;
        if (len < head || off + len > to) break;
        out.push({ type: m.toString('latin1', off + 4, off + 8), from: off + head, to: off + len });
        off += len;
      }
      return out;
    };
    let editLists = 0, audioMaxBitrate: number | undefined, sound = false;
    const child = (box: { from: number; to: number } | undefined, type: string, skip = 0) => box && children(box.from + skip, box.to).find((c) => c.type === type);
    for (const trak of children(0, m.length).filter((c) => c.type === 'trak')) {
      const edts = children(trak.from, trak.to).filter((c) => c.type === 'edts');
      if (edts.some((e) => children(e.from, e.to).some((c) => c.type === 'elst'))) editLists++;
      // (the first sound track's declared bitrate: its handler 'soun', its sample entry an mp4a with an esds)
      const mdia = child(trak, 'mdia'), hdlr = child(mdia, 'hdlr');
      if (sound || !hdlr || hdlr.to - hdlr.from < 12 || m.toString('latin1', hdlr.from + 8, hdlr.from + 12) !== 'soun') continue;
      sound = true;
      try {
        const stsd = child(child(child(mdia, 'minf'), 'stbl'), 'stsd');
        const entry = stsd && children(stsd.from + 8, stsd.to)[0]; // (a full box, then its entry count)
        if (!entry || entry.type !== 'mp4a') continue;
        // (a sound sample entry: 28 bytes before its boxes, 16 more in QuickTime's version 1, 36 in its version 2; its
        // esds right inside it, as an MP4 has it, or inside a wave box, as ffmpeg writes a MOV's)
        const version = m.readUInt16BE(entry.from + 8), skip = 28 + (version === 1 ? 16 : version === 2 ? 36 : 0);
        const esds = child(entry, 'esds', skip) ?? child(child(entry, 'wave', skip), 'esds');
        if (!esds) continue;
        // (its descriptors: a tag, a size of up to 4 bytes of 7 bits, then the contents)
        const descriptor = (o: number) => {
          let size = 0, i = o + 1;
          for (let k = 0; k < 4; k++) { const b = m[i++]; size = size * 128 + (b & 0x7f); if (!(b & 0x80)) break; }
          return { tag: m[o], from: i };
        };
        let d = descriptor(esds.from + 4);
        if (d.tag === 3) { // ES_Descriptor: its id, its flags and what they add, then the DecoderConfigDescriptor
          let o = d.from + 2;
          const flags = m[o++];
          if (flags & 0x80) o += 2;
          if (flags & 0x40) o += 1 + m[o];
          if (flags & 0x20) o += 2;
          d = descriptor(o);
        }
        if (d.tag === 4) audioMaxBitrate = positive(m.readUInt32BE(d.from + 5));
      } catch {} // (boxes cut short: no declared rate)
    }
    return { moovFirst, editLists, audioMaxBitrate };
  } finally { closeSync(fd); }
}

const CODEC: Record<string, string> = { h264: 'H.264', hevc: 'HEVC', aac: 'AAC', mp3: 'MP3', mpeg4: 'MPEG-4 Part 2', vp9: 'VP9', vp8: 'VP8', av1: 'AV1', opus: 'Opus', prores: 'ProRes', mjpeg: 'Motion JPEG', pcm_s16le: 'PCM' };
const codecName = (c: string) => CODEC[c] ?? c.toUpperCase();
/** An AAC stream of a profile other than LC (Main, HE-AAC, HE-AACv2, LTP...), as ffprobe names it; none or unknown
 *  isn't one. */
const notLC = (a?: Media['audio']) => !!a && a.codec === 'aac' && !!a.profile && !/^(LC|unknown)$/i.test(a.profile);
const aacName = (p: string) => /^HE/i.test(p) ? p : `AAC ${p}`;
function shapeOf(w: number, h: number): string {
  for (const [a, b] of [[9, 16], [16, 9], [1, 1], [4, 5], [3, 4], [4, 3]]) if (Math.abs(w / h - a / b) < 0.01) return `${a}:${b}`;
  return w >= h ? `${(w / h).toFixed(2)}:1` : `1:${(h / w).toFixed(2)}`;
}
// (a whole rate within 0.02% is that rate: packet times in microseconds put 120 fps at 119.99; 29.97 stays)
const fpsText = (f: number) => `${Math.abs(f - Math.round(f)) < Math.max(0.005, f * 2e-4) ? Math.round(f) : f.toFixed(2)} fps`;
/** A video's frame rate as a line says it: its average (its frames over the time they show), and where a stretch of
 *  it is faster, that too ("up to", its frames and their times): the stretch that puts it over `limit` where one is
 *  given and it is faster than the average, else the one faster than its average (as `peak` reads one). A regular
 *  picture over `limit` is its own measure alone, named once: a steady 61 fps is "61 fps" against 60. */
const rateText = (v: NonNullable<Media['video']>, limit?: number) => {
  const p = limit !== undefined ? peak(v, perSecond(limit)) : undefined;
  if (p?.regular) return p.text;
  if (v.fps === undefined) return p ? `${p.text}${p.where}` : 'frame rate unknown';
  const avg = fpsText(v.fps);
  const faster = (x?: { fps: number; text: string }) => x !== undefined && x.fps > v.fps! && x.text !== avg;
  const top = [p, v.clock !== undefined ? peak(v, ownAverage(v.clock)) : undefined].find(faster);
  return top ? `${avg} on average, up to ${top.text}${top.where}` : avg;
};
/** Whether a place's publishing API takes no edit list (LIMITS: noEditLists, Instagram's and Threads'). */
const refusesEdits = (dest: Destination) => !!(LIMITS[dest] as any).noEditLists;
/** An encode in H.264 and AAC for a place; `vf`, a filter for its picture. Every sample of its sound kept, in step with
 *  its picture. Where the place's API takes no edit list (Instagram, Threads; on either route, as a copy made by hand
 *  may go up through the API later), the copy with none, so a fix for another line doesn't fail that one: no B-frames,
 *  -use_editlist 0, sound that starts after the picture padded with silence from the picture's start (aresample's
 *  first_pts=0; left alone, with no edit list to place it, it would play from the start), and ffmpeg starts the whole
 *  file 1,024 samples later, AAC's start-up delay (21 ms at 48 kHz, which an edit list would otherwise hide; its first
 *  frame shows that much longer), so the copy is that much longer. (Leaving out those 1,024 samples instead kept the
 *  length and erased a click in the first 21 ms.) Elsewhere an ordinary MP4, whose edit lists place each track: as
 *  long as it was, and its average rate the same (the copy with none holds a 24 fps file of 4 s at 23.87, under
 *  Facebook's API's 24). `sound`: the options its sound needs there (soundFix: -ar 48000, -ac 2). */
const ffmpegEncode = (dest: Destination, vf = '', sound = '') => {
  const pic = vf ? ` -vf ${vf}` : '';
  return refusesEdits(dest)
    ? `ffmpeg -i <in>${pic} -af aresample=async=1:first_pts=0 -c:v libx264 -bf 0 -pix_fmt yuv420p -c:a aac${sound} -b:a 192k -use_editlist 0 -movflags +faststart <out.mp4>`
    : `ffmpeg -i <in>${pic} -c:v libx264 -pix_fmt yuv420p -c:a aac${sound} -b:a 192k -movflags +faststart <out.mp4>`;
};
/** What a place's encode adds for a file's sound, so the copy a fix makes doesn't fail another line (a 96 kHz file's
 *  encode for Instagram kept 96 kHz, over its 48): the sample rate the place takes (Instagram's and Threads' 48 kHz at
 *  most, Facebook's API's 48 kHz) and its channels (mono or stereo; Facebook's API stereo), as options (`opts`, ''
 *  for none), and `rate`, the sample rate the encode writes, whose 1,024 samples start a copy with no edit list that
 *  much later. */
function soundFix(dest: Destination, a?: Media['audio']): { opts: string; rate?: number } {
  if (!a || !(a.rate > 0)) return { opts: '', rate: a?.rate };
  const L: any = LIMITS[dest];
  // (Facebook's API takes 48 kHz in stereo, not at most)
  const exact = L.stereo !== undefined;
  const ar: number | undefined = L.audioRate && (exact ? a.rate !== L.audioRate.n : a.rate > L.audioRate.n) ? L.audioRate.n : undefined;
  const ac = exact ? a.channels !== L.stereo.n : L.audioChannels !== undefined && a.channels > L.audioChannels.n;
  return { opts: `${ar ? ` -ar ${ar}` : ''}${ac ? ' -ac 2' : ''}`, rate: ar ?? a.rate };
}
/** Whether the route checked goes through a publishing API that takes no edit list: there burn's copy is its
 *  --no-edit-lists one. */
const noEditsHere = (dest: Destination) => API && refusesEdits(dest);
/** shorts.ts burn on the file, with `more` options: on such a route its copy for the API (--no-edit-lists, named
 *  <name>.<version>.api.mp4, beside the approved version), else an ordinary copy (B-frames and the edit lists ffmpeg
 *  writes: every place takes it by hand). */
const burnCopy = (dest: Destination, more = '') => `shorts.ts burn <file.mp4>${more}${noEditsHere(dest) ? ' --no-edit-lists --out <name>.<version>.api.mp4' : ' --out <copy.mp4>'}`;
const encodeFix = (dest: Destination, sound = '') => `${burnCopy(dest)} makes H.264 and AAC (the shorts skill); for any file: ${ffmpegEncode(dest, '', sound)}`;
const CLEAN_TAIL = "with no edit list, its picture and sound in step and every sample kept (sound that starts late padded with silence from the picture's start; the whole file starts 1,024 samples later, AAC's start-up delay, 21 ms at 48 kHz, and is that much longer)";
/** What a place's encode keeps, said after it where its copy has no edit list. */
const encodeTail = (dest: Destination) => refusesEdits(dest) ? `, ${CLEAN_TAIL}` : '';
// (said only where the place's API takes no edit list, Instagram's and Threads', so its encode is the copy with none)
const editListFix = (sound = '') => `shorts.ts burn <file.mp4> --no-edit-lists --out <name>.<version>.api.mp4 writes a copy with none (the shorts skill); for any file: ${ffmpegEncode('instagram', '', sound)} encodes it again ${CLEAN_TAIL}`;
// (burn --fps only lowers a rate: a slower file is made a constant rate by showing each frame as long as it lasts)
const RAISE_FIX = (dest: Destination, fps: number, sound = '') => `${ffmpegEncode(dest, `fps=${fps}`, sound)} makes a constant ${fps} fps copy, each frame repeated for as long as it shows (shorts.ts burn --fps only lowers a rate); a video made with code-video renders again at ${fps} fps (render.ts video --fps ${fps})`;
const FASTSTART_FIX = 'ffmpeg -i <in> -c copy -movflags +faststart <out.mp4> moves it without encoding again';
// (for a file with no edit list, kept with none: ffmpeg writes them unless told not to)
const FASTSTART_CLEAN = 'ffmpeg -i <in> -c copy -use_editlist 0 -movflags +faststart <out.mp4> moves it without encoding again, and with no edit list';
const orList = (xs: string[]) => xs.length > 1 ? `${xs.slice(0, -1).join(', ')} or ${xs[xs.length - 1]}` : xs[0];
const andList = (xs: string[]) => xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}` : xs[0];

/** A codec against the list the place gives (`r`), at the level that list has there (Codecs, by LIMITS; a list only
 *  its API gives, a note by hand). In the list, or a place that gives none, a codec other than audara's (H.264 or
 *  HEVC, AAC) is a note: audara delivers H.264 with AAC, which every place here takes. */
function checkCodec(dest: Destination, kind: 'video' | 'audio', c: string, r: Codecs | undefined, P: Add, sound = '') {
  const what = `${codecName(c)} ${kind}`;
  if (r && !r.list.includes(c)) { P(at(r, r.level), '', `${what}: ${r.where} ${orList(r.list.map(codecName))}${cite(r)}${handTail(r)}. ${encodeFix(dest, sound)}`); return; }
  if ((kind === 'video' ? ['h264', 'hevc'] : ['aac']).includes(c)) return;
  P('note', '', `${what}: ${r ? `${r.where} it${cite(r)}` : `${LABEL[dest]} lists no ${kind} codec`}; audara delivers H.264 with AAC (shorts.ts burn), which every place here takes`);
}

const CONTAINER: Record<string, string> = { mp4: 'MP4', mov: 'MOV', webm: 'WebM', mkv: 'Matroska (MKV)', avi: 'AVI', mpeg: 'MPEG-PS', ts: 'MPEG-TS', wmv: 'WMV', flv: 'FLV', '3gp': '3GP', gif: 'GIF', ogg: 'Ogg' };
const containerName = (c: string) => CONTAINER[c] ?? c.toUpperCase();
/** The fix for a container: a copy into an MP4 without encoding again; but through a publishing API that takes no edit
 *  list (Instagram's, Threads'), where that copy writes them (ffmpeg's MP4 does, for AAC's start-up delay and for
 *  B-frames), the encode with none. */
const remuxFix = (dest: Destination, sound = '') => noEditsHere(dest)
  ? `a copy into an MP4 without encoding again (-c copy) writes edit lists, which ${API_NAME[dest]} refuses: ${encodeFix(dest, sound)} encodes it into one${encodeTail(dest)}`
  : `ffmpeg -i <in> -c copy -movflags +faststart <out.mp4> moves H.264 or HEVC with AAC into an MP4 without encoding again; other codecs: ${encodeFix(dest, sound)}`;

/** The container against the list the place gives (LIMITS: containers), at its level there (a list only its API
 *  gives, a note by hand); a place that gives none gets a note for anything but MP4, which every place here takes.
 *  TikTok's web upload names MP4 and WebM only, said by hand. */
function checkContainer(dest: Destination, c: string, L: any, P: Add, sound = '') {
  const REMUX_FIX = remuxFix(dest, sound);
  const r: Codecs | undefined = L.containers, web: Codecs | undefined = L.webContainers, what = `${containerName(c)} file`;
  const offWeb = !API && web !== undefined && !web.list.includes(c);
  const webSays = offWeb ? `${web!.where} ${orList(web!.list.map(containerName))}${cite(web!)}` : '';
  if (r && !r.list.includes(c)) {
    const tail = offWeb && r.api ? `; a FAIL on --route api (a scheduler, or a script); by hand, ${webSays}` : handTail(r);
    P(at(r, r.level), '', `${what}: ${r.where} ${orList(r.list.map(containerName))}${cite(r)}${tail}. ${REMUX_FIX}`);
  } else if (!r && c !== 'mp4') P('note', '', `${what}: no list of containers was read for ${LABEL[dest]}; audara delivers MP4, which every place here takes. ${REMUX_FIX}`);
  // (the web upload's list, said on the app route only: its posting API takes the file)
  else if (offWeb) P(web!.level, '', `${what}: ${webSays}; its posting API (a scheduler) and the app take it. ${REMUX_FIX}`);
}

/** The same shape at most `max` px wide, in even sizes (9:16 and 16:9 at their usual 1080 and 1920): what
 *  shorts.ts burn --size makes from the file (it refuses another shape). */
function narrower(w: number, h: number, max = 1920): string {
  if (Math.abs(w / h - 9 / 16) < 0.01) return '1080x1920';
  return `${max}x${Math.max(2, Math.round(max * h / w / 2) * 2)}`;
}

// Codecs of still pictures: a file of one of these, one frame or none counted, is a picture, not a video (unless it
// is a download cut short to one: its file states more frames, and a stream that lasts past it); of several frames
// (Motion JPEG in a MOV, an animated GIF), a video, read as any other
const STILL_CODECS = new Set(['png', 'apng', 'mjpeg', 'jpeg2000', 'jpegls', 'webp', 'bmp', 'tiff', 'gif', 'qoi']);
const STILL_NAME: Record<string, string> = { mjpeg: 'JPEG', webp: 'WebP', gif: 'GIF' };

function checkMedia(dest: Destination, file: string, add: Add) {
  const name = path.basename(file);
  const { media: m, error } = probe(file);
  if (!m) { add('FAIL', name, `ffprobe can't read it (${error}): not a video file, or a damaged one`); return; }
  const v = m.video;
  if (!v) { add('FAIL', name, 'no video in it'); return; }
  // a video plays for a time: a still picture (a cover, a frame) isn't one, whatever its name (its frames as it shows
  // them, else as the file records them, else its packets counted); one frame left of a download cut short is a video
  // cut short, said below
  const frames = v.frames ?? 0;
  if (m.container === 'image' || (STILL_CODECS.has(v.codec) && frames < 1.5 && !m.short)) {
    add('FAIL', name, `a still picture (${STILL_NAME[v.codec] ?? codecName(v.codec)}, ${v.w}x${v.h}), not a video: ${LABEL[dest]} posts a video file (MP4). A cover goes in its own field (upload.md says where)`);
    return;
  }
  const found: Finding[] = [];
  const P: Add = (level, _what, msg) => found.push({ level, what: name, msg });
  const L: any = LIMITS[dest];
  // the frame as stored, for pixel limits; as it displays (its pixels' shape applied), for its shape
  const { w, h, dw, dh } = v;
  const shape = shapeOf(dw, dh);
  const secs = m.duration;
  const premium = opts.has('premium');
  // (an encode's options for its sound where the place takes another rate or other channels: every encode named
  // carries them, so a fix for one line doesn't fail another)
  const SFX = soundFix(dest, m.audio);
  const ENCODE_FIX = encodeFix(dest, SFX.opts);
  // (who documents a limit: the place, or its publishing API where only that gives it)
  const who = (r: Rule) => r.api ? API_NAME[dest] : LABEL[dest];
  // its length: the file's, else its packets' (a streamed WebM records none); with neither, the length limits go
  // unchecked, a warning
  const LENGTH_FIX = 'ffmpeg -i <in> -c copy <out.webm> (<out.mp4> for H.264 or HEVC) writes the length into a copy without encoding again';
  if (secs === undefined) P('warn', '', `no length: the file records none and its packets carry no times to measure one by, so no length limit was checked (a recording cut short?); ${LENGTH_FIX}`);
  else if (m.lengthFrom === 'packets') P('note', '', `the file records no length (a WebM streamed as it was recorded: a browser's MediaRecorder, or ffmpeg writing to a pipe), and some players show none: ${secs.toFixed(2)} s, measured from its packets; ${LENGTH_FIX}`);
  // a stream that says it lasts half a frame or more past what its packets reach (shortOfStream: a download cut short,
  // its last frames missing: a second of 60 fps cut before frame 49 says 1.000 s and holds 0.800): a FAIL on every
  // place and route, its length and rates here read from what its packets reach (shorts.ts's cut and burn refuse it too)
  if (m.short) P('FAIL', '', `${m.short}: its length and frame rate here are what its packets hold; get the whole file again (download or export it again) and check it again`);

  // the container and the codecs, each against the list the place gives where it gives one (LIMITS: containers,
  // videoCodecs, audioCodecs); then what suits every place (8-bit 4:2:0, 23 to 60 fps, the index first) as notes, a
  // FAIL where the place says so
  checkContainer(dest, m.container, L, P, SFX.opts);
  checkCodec(dest, 'video', v.codec, L.videoCodecs, P, SFX.opts);
  if (m.audio) checkCodec(dest, 'audio', m.audio.codec, L.audioCodecs, P, SFX.opts);
  if (v.codec === 'h264' && v.bits > 8) P('note', '', `${v.bits}-bit H.264 (${v.profile || v.pixFmt}): most phones can't play it; 8-bit (yuv420p) plays everywhere. ${ENCODE_FIX}`);
  if (!/^(yuvj?420p|nv12|nv21|p010)/.test(v.pixFmt)) {
    const r: Rule | undefined = L.yuv420;
    const msg = `${v.pixFmt || 'unknown'} colour: ${r ? `${r.api ? API_NAME[dest] : LABEL[dest]} takes 4:2:0 only${cite(r)}${handTail(r)}` : `${LABEL[dest]} lists no colour format; phones play 4:2:0 (yuv420p)`}; -pix_fmt yuv420p makes it. ${ENCODE_FIX}`;
    P(r ? at(r) : 'note', '', msg);
  }
  // the frame rate: a place's lowest against the file's average (the frames it shows over the time they show, under:
  // never the rate a line says, and no NTSC allowance), its highest against the fastest the file holds (peak: a burst
  // at 120 fps in a file that averages 24 is over 60, and so is a steady 61 fps, on any clock)
  if (v.fps !== undefined && dest !== 'x') {
    const [lo, hi] = [L.fpsMin?.n ?? FPS_USUAL[0], L.fpsMax?.n ?? FPS_USUAL[1]];
    const slow = under(v, lo), fast = over(v, hi);
    // (a range only a place's API gives, Instagram's, TikTok's and Facebook's: a FAIL on --route api, a note by hand)
    const r: Rule | undefined = L.fpsMax;
    // (a regular picture at NTSC's version of the lowest, 23.976 for Facebook's 24, is named, not passed or failed: the
    // place documents L and doesn't say whether that counts; a warning there, a note by hand where only its API says L)
    const ntsc = slow && !fast ? ntscOf(v, lo) : undefined;
    if (ntsc) {
      const tail = r?.api && !API ? '; a warning on --route api (a scheduler, or a script); by hand, the app and the website give no such limit' : '';
      const says = r ? `${who(r)} documents ${lo} to ${hi} fps${cite(r)} and doesn't say whether ${ntsc} counts${tail}` : `${LABEL[dest]} lists no frame rate; the places that give one take ${lo} to ${hi} fps and don't say whether ${ntsc} counts`;
      P(r ? at(r, 'warn') : 'note', '', `${ntsc} fps, ${lo} by name: ${says}; a constant 30 fps copy is safe: ${RAISE_FIX(dest, 30, SFX.opts)}`);
    } else if (slow || fast) {
      const says = r ? `${r.api ? API_NAME[dest] : LABEL[dest]} takes ${lo} to ${hi} fps${cite(r)}${handTail(r)}` : `${LABEL[dest]} lists no frame rate; the places that give one take ${lo} to ${hi} fps`;
      // (a slower file needs its frames repeated, which burn --fps doesn't do; a constant 30 suits every place)
      P(r ? at(r) : 'note', '', `${rateText(v, fast ? hi : undefined)}: ${says}; ${slow ? RAISE_FIX(dest, 30, SFX.opts) : `${burnCopy(dest, ' --fps 30')} makes it 30`}`);
    }
  }
  // a fixed frame rate (Facebook's Reels publishing API: a FAIL on --route api, a note by hand), from the frames it
  // shows, against one grid that its end keeps too: 30 fps then 24 averages 27 and isn't one, nor is one dropping a
  // frame every half second, nor one whose last frame shows a second
  const fixed: Rule | undefined = L.fixedRate, varied = fixed ? rateVaries(v) : undefined;
  if (fixed && varied?.varies) {
    const ms = (s: number) => `${+(s * 1000).toFixed(1)} ms`, cfr = (v.fps ?? 30) > 45 ? 60 : 30;
    const apart = ms(varied.lo) === ms(varied.hi) ? `its frames ${ms(varied.lo)} apart` : `its frames ${ms(varied.lo)} to ${ms(varied.hi)} apart, ${ms(varied.usual)} most often`;
    P(at(fixed), '', `${rateText(v)}, a variable rate (${apart}${varied.last !== undefined ? `, its last shown ${ms(varied.last)}, the picture's end off its grid` : ''}): ${who(fixed)} takes a fixed frame rate${cite(fixed)}${handTail(fixed)}; ${ffmpegEncode(dest, `fps=${cfr}`, SFX.opts)} makes a constant ${cfr} fps copy${encodeTail(dest)}`);
  }
  // an MP4's or MOV's layout: Instagram's and Threads' publishing APIs take no edit list (ffmpeg writes one for AAC's
  // start-up delay and for B-frames) and the index at the front, a FAIL on --route api and a note by hand; elsewhere
  // the index at the end is advice
  const noEdits: Rule | undefined = L.noEditLists;
  if (noEdits && m.editLists) P(at(noEdits), '', `edit lists in ${m.editLists === 1 ? 'one track' : `${m.editLists} tracks`} (they move a track's start: ffmpeg writes them for AAC's start-up delay and for B-frames): ${who(noEdits)} takes an MP4 or MOV with none${cite(noEdits)}${handTail(noEdits)}; ${editListFix(SFX.opts)}`);
  if (m.faststart === false) {
    const late = "its index (moov) is at the end: it can't start playing until it has all downloaded";
    const r: Rule | undefined = L.moovFront;
    if (r) P(at(r), '', `${late}, and ${who(r)} takes it at the front only${cite(r)}${handTail(r)}; ${!m.editLists ? FASTSTART_CLEAN : API ? 'the copy without edit lists above puts it there too' : FASTSTART_FIX}`);
    else P('note', '', `${late}; ${FASTSTART_FIX}`);
  }
  // interlaced video (a field order ffprobe knows: tt, bb, tb, bt): the publishing APIs of Instagram, Threads and
  // Facebook (a FAIL on --route api, a note by hand) and X take progressive scan only, and X square pixels only (a FAIL
  // on both routes, as X's other format rules are). Stored turned (a phone's, on its side), its fields are rows only as
  // stored: ffmpeg turns it upright before any filter, so a plain encode's bwdif finds them as columns and leaves it
  // combed; burn deinterlaces it as stored, then turns it upright, so for such a file burn is the fix
  const interlaced = /^(tt|bb|tb|bt)$/.test(v.field);
  const scan: Rule | undefined = L.progressive;
  const deinterlace = v.turned
    ? `${burnCopy(dest)} makes it progressive (the shorts skill), deinterlacing it as stored before turning it upright; it is stored turned, and a plain encode with bwdif would deinterlace it after ffmpeg turns it upright, leaving it combed`
    : `${ffmpegEncode(dest, 'bwdif=mode=send_frame', SFX.opts)} deinterlaces it, a whole picture a frame at the same rate${encodeTail(dest)}; or ${burnCopy(dest)}, which makes an interlaced picture progressive as it encodes (the shorts skill)`;
  if (interlaced && scan) P(at(scan), '', `interlaced (field order ${v.field}): ${who(scan)} takes progressive scan only${cite(scan)}${handTail(scan)}; ${deinterlace}`);
  if (v.sar !== '1:1' && dest === 'x') P('FAIL', '', `pixels of ${v.sar}, not square (${w}x${h} stored, shown ${dw}x${dh}): X takes square pixels only, a pixel aspect of 1:1${cite(LIMITS.x.squarePixels)}; shorts.ts burn <file.mp4> --out <copy.mp4> writes it in square pixels at the size it shows; for any file: ${ffmpegEncode(dest, `scale=${Math.round(dw / 2) * 2}:${Math.round(dh / 2) * 2},setsar=1`, SFX.opts)}`);
  if (!m.audio) P('note', '', 'no sound: it plays silent');
  if (v.transfer === 'smpte2084' || v.transfer === 'arib-std-b67') P('note', '', `HDR (${v.transfer}): where it plays in SDR its colours change; look at it on a phone`);

  // each destination's own limits
  if (dest === 'youtube-shorts') {
    const Y = LIMITS['youtube-shorts'];
    if (dw > dh) P('FAIL', '', `${dw}x${dh}${dw !== w ? ` as shown (${w}x${h} stored)` : ''}, wider than tall: YouTube makes it a long-form video, not a Short (a Short is square or vertical)${cite(Y.seconds)}`);
    if (secs !== undefined && secs > Y.seconds.n) P('FAIL', '', `${lengthOver(secs, Y.seconds.n)}: over 3:00, YouTube makes it a long-form video, not a Short${cite(Y.seconds)}`);
    else if (secs !== undefined && secs > Y.claimSeconds.n) P('note', '', `${lengthOver(secs, Y.claimSeconds.n)}, over a minute: a Short this long with any copyright claim (its music too) is blocked worldwide until the claim is resolved${cite(Y.claimSeconds)}`);
  }
  if (dest === 'instagram') {
    const I = LIMITS.instagram;
    if (secs !== undefined && secs > I.seconds.n) P('FAIL', '', `${lengthOver(secs, I.seconds.n)}: over 20:00, the longest Reel${cite(I.seconds)}`);
    else if (secs !== undefined && secs > I.recommendSeconds.n) P('warn', '', `${lengthOver(secs, I.recommendSeconds.n)}: Reels over 3:00 aren't recommended to new audiences${cite(I.recommendSeconds)}`);
    // (its publishing API's own limits: a FAIL on --route api, a note by hand)
    const api: Level = API ? 'FAIL' : 'note';
    if (secs !== undefined && secs > I.apiSeconds.n && secs <= I.seconds.n) P(api, '', `${lengthOver(secs, I.apiSeconds.n)}, over 15:00: the app takes it, a scheduler using Instagram's publishing API doesn't${cite(I.apiSeconds)}`);
    if (secs !== undefined && secs < I.apiMinSeconds.n) P(api, '', `under 3 s: Instagram's publishing API takes 3 s at least${cite(I.apiMinSeconds)}`);
    if (m.bytes > I.apiBytes.n) P(api, '', `${bytes(m.bytes)}: over 300 MB, a scheduler using Instagram's publishing API refuses it${cite(I.apiBytes)}`);
    if (w > I.width.n) P(at(I.width), '', `${w} px wide: Instagram's publishing API takes 1920 at most${cite(I.width)}${handTail(I.width)}; ${burnCopy(dest, ` --size ${narrower(dw, dh)}`)} makes a copy of the same shape it takes`);
    if (Math.abs(dw / dh - I.shape.n) > 0.01) P('warn', '', `${shape}, not 9:16: Instagram recommends vertical 9:16 without borders, and plays other shapes small${cite(I.shape)}`);
  }
  if (dest === 'tiktok') {
    const T = LIMITS.tiktok;
    // (its posting API's own limits: a FAIL on --route api, a note by hand; its 3:00 is every account's, some post
    // 10:00, so a warning there; over 10:00 its Upload Video endpoint takes nothing, a FAIL there)
    const api: Level = API ? 'FAIL' : 'note';
    if (secs !== undefined && secs > T.seconds.n) P('FAIL', '', `${lengthOver(secs, T.seconds.n)}: over 60 minutes, the longest TikTok upload${cite(T.seconds)}`);
    if (secs !== undefined && secs > T.apiMaxSeconds.n && secs <= T.seconds.n) P(api, '', `${lengthOver(secs, T.apiMaxSeconds.n)}: the app and Studio Web take it; TikTok's posting API (a scheduler) takes 10:00 at most, from any account${cite(T.apiMaxSeconds)}`);
    else if (secs !== undefined && secs > T.apiSeconds.n && secs <= T.seconds.n) P(API ? 'warn' : 'note', '', `${lengthOver(secs, T.apiSeconds.n)}: the app and Studio Web take it; through TikTok's posting API (a scheduler) every account can post 3:00, some 10:00${API ? ' (its creator info says which)' : ''}${cite(T.apiSeconds)}`);
    if (secs !== undefined && secs < T.rewardsSeconds.n) P('note', '', `${clock(secs)}: under a minute, so Creator Rewards doesn't pay for it (fine for reach)${cite(T.rewardsSeconds)}`);
    if (m.bytes > T.bytes.n) P('FAIL', '', `${bytes(m.bytes)}: over 30 GB${cite(T.bytes)}`);
    else if (m.bytes > T.apiBytes.n) P(api, '', `${bytes(m.bytes)}: Studio Web takes it; TikTok's posting API (a scheduler) takes 4 GB at most${cite(T.apiBytes)}`);
    // the posting API's 360 to 4096 px a side: the app and Studio Web give no size limit (the web upload asks for
    // 720x1280 or more), so a 320x320 file goes up by hand
    const [lo, hi] = [T.apiMinSide.n, T.apiMaxSide.n];
    const sides = (r: Rule) => `${w}x${h}: TikTok's posting API${API ? '' : ' (a scheduler, or a script: --route api)'} takes ${lo} to ${hi} px a side${cite(r)}${API ? '' : '; by hand, the app and Studio Web give no size limit'}`;
    if (Math.max(w, h) > hi) P(api, '', `${sides(T.apiMaxSide)}; shorts.ts burn <file.mp4> --size ${fitIn(dw, dh, [hi, hi])} --out <copy.mp4> makes a copy of the same shape it takes`);
    else if (Math.min(w, h) < lo) P(api, '', `${sides(T.apiMinSide)}; a render at 720x1280 or more, as its web upload asks`);
    if (Math.max(w, h) <= hi && Math.min(w, h) < T.shortSide.n) P(API ? 'note' : 'warn', '', `${w}x${h}: TikTok's web upload asks for 720x1280 or more${cite(T.shortSide)}`);
  }
  if (dest === 'x') {
    const X = LIMITS.x, W = X.web;
    // the web upload's limits FAIL by hand (x.com's composer) and are notes on --route api, where the API's hold (60
    // fps, 1:3 to 3:1, 0.5 s to 20:00); its frame rate is the fastest the file holds (peak: a burst at 120 fps in a
    // file that averages 24 is over 40, and so is a steady 41 fps)
    const web: Level = API ? 'note' : 'FAIL';
    const fits = (w <= W.landscape[0] && h <= W.landscape[1]) || (w <= W.portrait[0] && h <= W.portrait[1]);
    const fast = over(v, W.fps);
    const heavy = m.videoMbps !== undefined && m.videoMbps.mbps > W.mbps;
    if (!fits || fast || heavy) {
      // the copy for X's web upload: the approved language version encoded again beside it, never in its place (the
      // social-package skill's recipe)
      const size = Math.abs(dw / dh - 9 / 16) < 0.01 ? '720x1280' : Math.abs(dw / dh - 16 / 9) < 0.01 ? '1280x720' : fitIn(dw, dh);
      const [fps, profile] = [30, `x-web-${Math.min(...size.split('x').map(Number))}p30`];
      const what = [[!fits ? `${w}x${h}` : '', fast ? rateText(v, W.fps) : ''].filter(Boolean).join(' at '), heavy ? `${m.videoMbps!.mbps.toFixed(1)} Mbps of video (${m.videoMbps!.from})` : ''].filter(Boolean).join(', ');
      P(web, '', `${what}: X's web upload takes at most 1920x1200 (1200x1900 upright), ${W.fps} fps and ${W.mbps} Mbps (${W.src.name}, read ${W.read})${API ? ', not its API' : ''}; shorts.ts burn <name>.<version>.mp4 --size ${size} --fps ${fps} --out <name>.<version>.${profile}.mp4 makes a copy it takes from the approved version (its captions and voice as they are), beside it`);
    }
    if (API && over(v, X.fpsMax.n)) P('FAIL', '', `${rateText(v, X.fpsMax.n)}: X's API takes ${X.fpsMax.n} fps at most${cite(X.fpsMax)}; ${burnCopy(dest, ' --fps 30')} makes it 30`);
    const ratio = Math.max(dw / dh, dh / dw);
    if (ratio > W.aspect + 0.001) {
      const wide = ratio > X.aspect.n + 0.001;
      const api = wide ? `, and its API from 1:3 to 3:1${cite(X.aspect)}` : `; X's API takes up to 3:1 (a scheduler)${cite(X.aspect)}`;
      P(wide ? 'FAIL' : web, '', `${shape}: X's web upload takes shapes from 1:${W.aspect} to ${W.aspect}:1 (${W.src.name}, read ${W.read})${api}. A 16:9 version goes up: code-video renders one at another size; footage is cropped or padded to it`);
    }
    // its length: X Help's figures by hand, the API's on --route api (each a note on the other route)
    if (secs !== undefined) {
      const [most, apiMost] = premium ? [X.secondsPremium, X.apiSecondsPremium] : [X.seconds, X.apiSeconds];
      const who = premium ? 'a Premium account' : 'an account without Premium';
      if (secs < X.apiMinSeconds.n) P(at(X.apiMinSeconds), '', `${secs.toFixed(2)} s: X's API takes 0.5 s at least${cite(X.apiMinSeconds)}${handTail(X.apiMinSeconds)}`);
      if (!API) {
        if (secs > most.n) P('FAIL', '', `${lengthOver(secs, most.n)}: ${who} posts ${clock(most.n)} at most${cite(most)}${premium ? '' : '; a shorter cut, or --premium if the account has it'} (through X's API, --route api: ${premium ? '6 hours' : '20:00'})`);
        else if (premium && secs > X.secondsAndroid.n) P('note', '', `${lengthOver(secs, X.secondsAndroid.n)}: Premium posts it from x.com and iOS; the Android app takes 10:00${cite(X.secondsAndroid)}`);
      } else if (secs > apiMost.n) P('FAIL', '', `${lengthOver(secs, apiMost.n)}: X's API takes ${premium ? '6 hours' : '20:00'} at most from ${premium ? 'a Premium or verified account' : 'an account without Premium'}${cite(apiMost)}${premium ? '' : '; a shorter cut, or --premium if the account has Premium or is verified'}`);
      else if (secs > most.n) P('note', '', `${lengthOver(secs, most.n)}: X's API takes it (${premium ? '6 hours' : '20:00'} at most${cite(apiMost)}); by hand, ${who} posts ${clock(most.n)} at most${cite(most)}`);
    }
    if (!premium && m.bytes > X.bytes.n) P('FAIL', '', `${bytes(m.bytes)}: an account without Premium uploads 512 MB at most${cite(X.bytes)}`);
    else if (premium && m.bytes > X.bytesPremium.n) P('FAIL', '', `${bytes(m.bytes)}: over 16 GB${cite(X.bytesPremium)}`);
    if (notLC(m.audio)) P('FAIL', '', `${aacName(m.audio!.profile)} audio: X takes AAC-LC only (AAC's low-complexity profile)${cite(X.aacLC)}; ${ENCODE_FIX} (ffmpeg's AAC is LC)`);
    if (m.audio && m.audio.channels > X.audioChannels.n) P('FAIL', '', `${m.audio.channels} audio channels: X takes mono or stereo${cite(X.audioChannels)}; -ac 2 makes stereo`);
  }
  if (dest === 'facebook') {
    const F = LIMITS.facebook;
    // (its Reels publishing API's: a FAIL on --route api, a note by hand)
    if (secs !== undefined && (secs > F.apiSeconds.n || secs < F.apiMinSeconds.n)) P(API ? 'FAIL' : 'note', '', `${secs > F.apiSeconds.n ? lengthOver(secs, F.apiSeconds.n) : `${secs.toFixed(2)} s`}: Facebook takes any length as a Reel; a scheduler using its Reels publishing API takes 3 to 90 s${cite(F.apiSeconds)}`);
    // its smallest picture, 540x960: a short side of 540 and a long one of 960, either way up (its shapes run from 9:16
    // to 16:9)
    if (Math.min(w, h) < F.minShort.n || Math.max(w, h) < F.minLong.n) P(at(F.minShort), '', `${w}x${h}: ${who(F.minShort)} takes 540x960 at least (1080x1920 recommended)${cite(F.minShort)}${handTail(F.minShort)}; a render at 1080x1920, as it recommends (code-video renders at any size)`);
    // its shapes: its error 1363040 takes 9:16 to 16:9, wider than its table's 9:16, so only outside that range FAILs
    const ratio = Math.max(dw / dh, dh / dw);
    if (ratio > F.aspect.n + 0.01) P(at(F.aspect), '', `${shape}: ${who(F.aspect)} takes shapes from 9:16 to 16:9 (its error 1363040)${cite(F.aspect)}${handTail(F.aspect)}. A 9:16 version goes up: code-video renders one at another size; footage is cropped or padded to it`);
    else if (API && Math.abs(dw / dh - 9 / 16) > 0.01) P('note', '', `${shape}, not 9:16: the table of Facebook's Reels publishing API gives 9:16, its error 1363040 any shape from 9:16 to 16:9${cite(F.aspect)}`);
    // its sound: AAC-LC, stereo, 48 kHz, 128 kbps or more
    if (m.audio) {
      const A = m.audio;
      const SOUND_FIX = 'ffmpeg -i <in> -c:v copy -c:a aac -ar 48000 -ac 2 -b:a 192k -movflags +faststart <out.mp4> encodes the sound again as AAC-LC, stereo, 48 kHz and 192 kbps (as shorts.ts burn writes it), the picture as it was';
      if (notLC(A)) P(at(F.aacLC), '', `${aacName(A.profile)} audio: ${who(F.aacLC)} takes AAC-LC (AAC's low-complexity profile)${cite(F.aacLC)}${handTail(F.aacLC)}; ${SOUND_FIX}`);
      if (A.rate !== F.audioRate.n) P(at(F.audioRate), '', `${A.rate / 1000} kHz audio: ${who(F.audioRate)} takes 48 kHz${cite(F.audioRate)}${handTail(F.audioRate)}; ${SOUND_FIX}`);
      if (A.channels !== F.stereo.n) P(at(F.stereo), '', `${A.channels === 1 ? 'mono' : `${A.channels}-channel`} audio: ${who(F.stereo)} takes stereo${cite(F.stereo)}${handTail(F.stereo)}; ${SOUND_FIX}`);
      if (A.kbps !== undefined && A.kbps < F.audioKbps.n) P(at(F.audioKbps), '', `${Math.round(A.kbps)} kbps audio: ${who(F.audioKbps)} takes 128 kbps or more${cite(F.audioKbps)}${handTail(F.audioKbps)}; ${SOUND_FIX}`);
    }
  }
  if (dest === 'linkedin') {
    const K = LIMITS.linkedin;
    if (secs !== undefined && secs > K.seconds.n) P('FAIL', '', `${lengthOver(secs, K.seconds.n)}: over 15:00, LinkedIn's longest video${cite(K.seconds)}`);
    if (secs !== undefined && secs < K.minSecondsApp.n) P('FAIL', '', `${secs.toFixed(1)} s: LinkedIn takes 3 s at least (2 s in the app)${cite(K.minSeconds)}`);
    else if (secs !== undefined && secs < K.minSeconds.n) P('warn', '', `${secs.toFixed(1)} s: LinkedIn on a computer takes 3 s at least (the app 2 s)${cite(K.minSeconds)}`);
    if (m.bytes > K.bytes.n) P('FAIL', '', `${bytes(m.bytes)}: over 5 GB${cite(K.bytes)}`);
    if (m.bytes < K.minBytes.n) P('FAIL', '', `${bytes(m.bytes)}: LinkedIn takes 75 KB at least${cite(K.minBytes)}`);
    const [long, short] = [Math.max(w, h), Math.min(w, h)];
    if (long > K.longSide.n || short > K.shortSide.n || long < K.minLong.n || short < K.minShort.n) P('FAIL', '', `${w}x${h}: LinkedIn takes 256x144 to 4096x2304${cite(K.longSide)}`);
    if (Math.max(dw, dh) / Math.min(dw, dh) > K.aspect.n + 0.001) P('FAIL', '', `${shape}: LinkedIn takes shapes from 1:2.4 to 2.4:1${cite(K.aspect)}`);
    if (m.mbps !== undefined && m.mbps > K.mbps.n) P('FAIL', '', `${m.mbps.toFixed(1)} Mbps: LinkedIn takes 30 Mbps at most${cite(K.mbps)}; shorts.ts burn makes a smaller file`);
  }
  if (dest === 'threads') {
    const H = LIMITS.threads;
    if (secs !== undefined && secs > H.seconds.n) P('FAIL', '', `${lengthOver(secs, H.seconds.n)}: over 5:00, the longest Threads video${cite(H.seconds)}`);
    if (m.bytes > H.bytes.n) P('FAIL', '', `${bytes(m.bytes)}: over 1 GB${cite(H.bytes)}`);
    if (w > H.width.n) P('FAIL', '', `${w} px wide: Threads takes 1920 at most${cite(H.width)}; ${burnCopy(dest, ` --size ${narrower(dw, dh)}`)} makes a copy of the same shape it takes`);
  }
  // the video's bitrate, measured (its stream's, else the file's less its sound's): Instagram's publishing API takes 25
  // Mbps at most, Threads' 100 (a FAIL on --route api, a note by hand)
  const vmax: Rule | undefined = dest === 'instagram' || dest === 'threads' ? L.mbps : undefined;
  if (vmax && m.videoMbps !== undefined && m.videoMbps.mbps > vmax.n) P(at(vmax), '', `${m.videoMbps.mbps.toFixed(1)} Mbps of video (${m.videoMbps.from}): ${who(vmax)} takes ${vmax.n} Mbps at most${cite(vmax)}${handTail(vmax)}; ${burnCopy(dest)} makes a copy held near 20 Mbps`);
  if (dest === 'bluesky') {
    const B = LIMITS.bluesky;
    if (secs !== undefined && secs > B.seconds.n) P('FAIL', '', `${lengthOver(secs, B.seconds.n)}: over 10:00, the longest Bluesky video${cite(B.seconds)}`);
    if (m.bytes > B.bytes.n) P('FAIL', '', `${bytes(m.bytes)} (${num(m.bytes)} bytes): Bluesky takes 300,000,000 bytes at most${cite(B.bytes)}`);
  }
  if ((dest === 'instagram' || dest === 'threads') && m.audio) {
    // (Instagram's are its publishing API's: a FAIL on --route api, a note by hand)
    const A: { audioRate: Rule; audioChannels: Rule } = LIMITS[dest];
    if (m.audio.rate > A.audioRate.n) P(at(A.audioRate), '', `${m.audio.rate / 1000} kHz audio: ${who(A.audioRate)} takes 48 kHz at most${cite(A.audioRate)}${handTail(A.audioRate)}; -ar 48000 makes it (every encode named here carries it)`);
    if (m.audio.channels > A.audioChannels.n) P(at(A.audioChannels), '', `${m.audio.channels} audio channels: ${who(A.audioChannels)} takes mono or stereo${cite(A.audioChannels)}${handTail(A.audioChannels)}; -ac 2 makes stereo (every encode named here carries it)`);
  }
  // the shapes Instagram's and Threads' publishing APIs take, width to height as it displays: 0.01:1 to 10:1 (a FAIL on
  // --route api, a note by hand); inside that range, 9:16 is their advice
  if (dest === 'instagram' || dest === 'threads') {
    const [lo, hi]: Rule[] = [L.aspectMin, L.aspectMax];
    if (dw / dh > hi.n * 1.001 || dw / dh < lo.n * 0.999) P(at(hi), '', `${shape}${dw !== w || dh !== h ? ` as shown (${w}x${h} stored)` : ''}: ${who(hi)} takes shapes from 0.01:1 to 10:1, width to height, and recommends 9:16${cite(hi)}${handTail(hi)}. A 9:16 version goes up: code-video renders one at another size; footage is cropped or padded to it`);
  }
  // the copy with no edit list a fix above offers through Instagram's or Threads' publishing API: ffmpeg starts it
  // 1,024 samples later, AAC's start-up delay, its first frame shown that much longer, so its picture is that much
  // longer and averages its frames over that (a 4 s 23 fps file's copy averages 22.88 fps, under the 23 both take),
  // and the copy is that much longer than what it keeps: burn --no-edit-lists keeps the picture's length, the encode
  // the longer of picture and sound (4 s of picture and 6 s of sound: burn's copy 4.021 s, the encode's 6.021 s, both
  // 29.84 fps); a 5:00 file's runs 5:00.021, over Threads' 5:00. The samples are each copy's own, at the rate it writes:
  // burn writes its sound at 48 kHz (21 ms), the encode the file's rate (64 ms at 16 kHz: 93 frames in 4 s average
  // 23.13 fps from burn, 22.88 from the encode, under 23), or 48 kHz where the place takes no more (soundFix's -ar
  // 48000, which the encode named carries: a 96 kHz file's encode kept 96 kHz and failed that line). What each will
  // be, the copy to make where one fails (one command with every fix the file needs: its sound's rate, and a constant
  // 30 fps where its average falls short; cut to whole frames, its first ones, where it runs long), and a check of it
  // again
  if (API && refusesEdits(dest) && m.audio && m.audio.rate > 0 && secs !== undefined && found.some((f) => /--no-edit-lists|aresample=async=1:first_pts=0/.test(f.msg))) {
    const encRate = SFX.rate ?? m.audio.rate;
    const [primeB, primeE] = [1024 / 48000, 1024 / encRate], pic = v.span ?? secs;
    const [burnLen, encLen] = [pic + primeB, Math.max(pic, secs) + primeE];
    const frames = v.frames !== undefined && v.frames > 0 ? v.frames : undefined;
    const [avgB, avgE] = frames !== undefined ? [frames / (pic + primeB), frames / (pic + primeE)] : [undefined, undefined];
    const sameLen = Math.round(burnLen * 1000) === Math.round(encLen * 1000);
    const sameAvg = avgB === undefined || fpsText(avgB) === fpsText(avgE!);
    const lo: Rule = L.fpsMin, most: Rule = dest === 'instagram' ? LIMITS.instagram.apiSeconds : LIMITS.threads.seconds;
    // (a file already under the rate has a line naming the constant 30 fps copy)
    const slowBy = (sampleRate: number) => frames !== undefined && under(v, lo.n, sampleRate) && !under(v, lo.n);
    const [slowB, slowE] = [slowBy(48000), slowBy(encRate)];
    const isOver = (len: number) => len > most.n + 1e-6;
    const long = isOver(encLen) && secs <= most.n;
    // (the command named is the encode, with the options its sound needs: at a constant 30 fps where its own copy falls
    // short)
    const rate = slowE ? 30 : v.fps;
    let cmd = ffmpegEncode(dest, slowE ? 'fps=30' : '', SFX.opts);
    const ms = (s: number) => `${Math.round(s * 1000)} ms`;
    const average = avgB === undefined ? '' : sameAvg ? `average ${fpsText(avgB)}` : `average ${fpsText(avgB)} from burn and ${fpsText(avgE!)} from the encode`;
    const what = sameLen && sameAvg
      ? `the copy with no edit list that a fix above makes (burn --no-edit-lists, or the encode) will be ${clockMs(burnLen)} long${average ? ` and ${average}` : ''}`
      : `the copy with no edit list that a fix above makes will be ${clockMs(burnLen)} long from burn --no-edit-lists (its picture's length) and ${clockMs(encLen)} from the encode (${secs > pic + 1e-6 ? "its sound's, longer" : "its picture's"})${average ? `, and ${average}` : ''}`;
    const delay = primeB === primeE ? `${ms(primeB)} at 48 kHz${encRate !== m.audio.rate ? `, which both write, the encode with -ar 48000` : ''}` : `${ms(primeB)} at 48 kHz in burn's copy, which writes its sound at that rate, ${ms(primeE)} at ${encRate / 1000} kHz in the encode's, which keeps the file's`;
    const says = [`${what}: ffmpeg starts it ${num(1024)} samples later, AAC's start-up delay (${delay}), its first frame shown that much longer`];
    const takes = `the ${lo.n} fps ${API_NAME[dest]} takes${cite(lo)}`;
    if (slowB && slowE) says.push(`${sameAvg ? `${fpsText(avgB!)} is` : `${fpsText(avgB!)} and ${fpsText(avgE!)} are`} under ${takes}, so make it at a constant 30 fps, each frame repeated as long as it shows`);
    else if (slowE) says.push(`the encode's ${fpsText(avgE!)} is under ${takes}, burn's ${fpsText(avgB!)} isn't: make it with burn --no-edit-lists, or by the encode at a constant 30 fps, each frame repeated as long as it shows`);
    else if (slowB) says.push(`burn's ${fpsText(avgB!)} is under ${takes}, the encode's ${fpsText(avgE!)} isn't: make it by the encode`);
    if (long) {
      const over = Math.max(1, Math.round((encLen - most.n) * 1000));
      // (whole frames at its rate: the first `keep` of them, read up to t, under a millisecond before the last one ends)
      const keep = rate ? Math.floor((most.n - primeE) * rate + 1e-9) : 0;
      const t = rate ? Math.floor(keep / rate * 1000) / 1000 : 0;
      if (keep > 0) cmd = cmd.replace('ffmpeg -i <in>', `ffmpeg -t ${t} -i <in>`);
      const whose = sameLen || isOver(burnLen) ? '' : ` (the encode's; burn's isn't)`;
      says.push(`${lengthOver(encLen, most.n)}${whose} is over the ${clock(most.n)} ${API_NAME[dest]} takes by ${over} ms${cite(most)}, so cut at least that much first${keep > 0 ? `, a whole frame at least (its first ${num(keep)} frames, ${t} s)` : ' from its end'}`);
    }
    const make = slowB || slowE || (long && cmd.includes(' -t ')) ? `: ${cmd} makes that copy` : '';
    P(slowB || slowE || long ? 'warn' : 'note', '', `${says.join('; ')}${make}; check the copy again (social.ts check <post folder> --media <copy> --route api)`);
  }

  const sound = m.audio ? `${codecName(m.audio.codec)}${m.audio.profile && m.audio.codec === 'aac' ? ` ${m.audio.profile}` : ''} ${m.audio.rate / 1000} kHz ${m.audio.channels === 1 ? 'mono' : m.audio.channels === 2 ? 'stereo' : `${m.audio.channels} ch`}` : 'no sound';
  const shown = dw !== w || dh !== h ? `, shown ${dw}x${dh}: pixels ${v.sar}` : '';
  const vrate = m.videoMbps ? `, ${m.videoMbps.mbps.toFixed(1)} Mbps video` : '';
  const summary = `${w}x${h} (${shape}${shown}), ${rateText(v)}, ${secs !== undefined ? `${clock(secs)} (${secs.toFixed(2)} s${m.lengthFrom === 'packets' ? ', measured' : ''})` : 'length unknown'}, ${containerName(m.container)}, ${codecName(v.codec)}${v.profile ? ` ${v.profile}` : ''} ${v.pixFmt}${interlaced ? ` interlaced (${v.field})` : ''}${vrate} + ${sound}, ${bytes(m.bytes)}${m.faststart ? ', index at the front' : ''}`;
  add(found.some((f) => f.level === 'FAIL' || f.level === 'warn') ? 'note' : 'ok', name, summary);
  for (const f of found) add(f.level, f.what, f.msg);
}

/** The largest even size of the same shape inside a box: X's web limits unless another is given. */
function fitIn(w: number, h: number, [bw, bh] = w >= h ? LIMITS.x.web.landscape : LIMITS.x.web.portrait): string {
  const k = Math.min(1, bw / w, bh / h);
  return `${Math.floor(w * k / 2) * 2}x${Math.floor(h * k / 2) * 2}`;
}

// ---------------------------------------------------------------------------------------------------------------
// check

function check() {
  if (positional.length !== 1) fail('check takes one post folder: bun <skill>/scripts/social.ts check videos/<video>/posts/instagram/en');
  const given = positional[0];
  if (!existsSync(given)) fail(`${given}: no such folder`);
  const dir = statSync(given).isDirectory() ? path.resolve(given) : path.dirname(path.resolve(given));
  const segs = dir.split(/[\\/]/);
  const at = segs.lastIndexOf('posts');
  const inPath = at >= 0 ? segs[at + 1] : undefined;
  const code = at >= 0 ? segs[at + 2] : undefined;
  const named = opt('destination');
  if (named && !DESTINATIONS.includes(named as Destination)) fail(`--destination ${named}: use one of ${DESTINATIONS.join(', ')}`);
  if (!named && !inPath) fail(`${rel(dir)}: no posts/<destination>/ in its path; pass --destination (${DESTINATIONS.join(', ')})`);
  if (!named && !DESTINATIONS.includes(inPath as Destination)) fail(`posts/${inPath}/ isn't a destination this checks (${DESTINATIONS.join(', ')}): rename the folder, or pass --destination`);
  const dest = (named ?? inPath) as Destination;
  const out: Finding[] = [];
  const add: Add = (level, what, msg) => out.push({ level, what, msg });
  console.log(`${rel(dir)}/: ${LABEL[dest]}${code ? `, ${code}` : ''}${named && inPath && named !== inPath ? ` (--destination; the path says ${inPath})` : ''}${API ? ', through its publishing API (--route api)' : ''}`);
  if (opts.has('premium') && dest !== 'x') add('note', '--premium', 'is for X: not used here');
  if (opts.has('full') && dest !== 'youtube-shorts') add('note', '--full', 'is for YouTube Shorts: checking limits only here');
  if (API && !API_READ.includes(dest)) add('note', '--route', `api: no limits of ${LABEL[dest]}'s publishing API were read beyond those its pages give every upload, so it is checked as by hand`);

  if (dest === 'youtube-shorts') {
    checkShortsText(dir, add);
    if (opts.has('full')) checkShortsCover(dir, add);
  } else checkPostText(dest, dir, add);
  checkCaptionFiles(dest, dir, add);

  const media = opt('media');
  if (media) {
    if (!existsSync(media) || statSync(media).isDirectory()) fail(`--media ${media}: no such file`);
    checkMedia(dest, path.resolve(media), add);
  } else add('note', 'media', 'not checked (--media <file.mp4>: the file to upload)');
  if (!existsSync(path.join(dir, 'upload.md'))) add('note', 'upload.md', 'none: the steps to post it go there');
  if (report(out, dest)) process.exit(1);
}

/** YouTube Shorts: a title and a description, as for any YouTube video. */
function checkShortsText(dir: string, add: Add) {
  const Y = LIMITS['youtube-shorts'];
  if (existsSync(path.join(dir, 'text.txt'))) add('note', 'text.txt', "YouTube takes a title and a description (title.txt, description.txt): this file isn't read");
  let title = '';
  const titleFile = path.join(dir, 'title.txt');
  if (existsSync(titleFile)) {
    const t = readPost(titleFile, add);
    if (t !== undefined) {
      const lines = t.split('\n').map((l) => l.trim()).filter(Boolean);
      title = lines[0] ?? '';
      const n = chars(title);
      if (!title) add('FAIL', 'title.txt', 'empty: YouTube needs a title');
      else if (lines.length > 1) add('FAIL', 'title.txt', `${lines.length} lines: one title, on one line`);
      else if (n > Y.title.n) add('FAIL', 'title.txt', `${n} characters: YouTube's limit is ${Y.title.n}${cite(Y.title)}`);
      else if (/[<>]/.test(title)) add('FAIL', 'title.txt', `has < or >, which YouTube refuses${cite(Y.title)}`);
      else add('ok', 'title.txt', `${n} characters: "${title}"`);
      if (title && lines.length === 1 && n <= Y.title.n && n > Y.titleShown.n) add('note', 'title.txt', `Shorts shelves and feed tiles cut a title near ${Y.titleShown.n} characters (a third-party figure): here after "${[...title].slice(0, Y.titleShown.n).join('')}"`);
    }
  } else if (opts.has('full')) add('FAIL', 'title.txt', 'missing: a full Shorts post needs its publishing title here');
  else add('warn', 'title.txt', "none: YouTube takes the file's name as the title");
  let desc = '';
  const descFile = path.join(dir, 'description.txt');
  if (existsSync(descFile)) {
    const d = readPost(descFile, add);
    if (d !== undefined) {
      desc = d;
      const n = chars(desc);
      if (!desc) add('note', 'description.txt', 'empty');
      else if (n > Y.description.n) add('FAIL', 'description.txt', `${num(n)} characters: YouTube's limit is ${num(Y.description.n)}${cite(Y.description)}`);
      else if (/[<>]/.test(desc)) add('FAIL', 'description.txt', `has < or > (line ${desc.split('\n').findIndex((l) => /[<>]/.test(l)) + 1}), which YouTube refuses${cite(Y.description)}`);
      else add('ok', 'description.txt', `${num(n)} characters; it opens "${opening(desc)}"`);
      const links = linksIn(desc);
      if (links.length) add('note', 'links', `${links.slice(0, 3).join(', ')}${links.length > 3 ? ` and ${links.length - 3} more` : ''}: links in a Short's description aren't clickable; the link back to the video is its Related Video, set in Studio${cite(Y.linksClickable)}`);
    }
  } else add('note', 'description.txt', 'none');
  const tags = hashtagsIn(`${title}\n${desc}`);
  if (tags.length > Y.hashtags.n) add('FAIL', 'hashtags', `${tags.length}: over ${Y.hashtags.n}, YouTube ignores every hashtag on the video${cite(Y.hashtags)}`);
  else if (tags.length) add('ok', 'hashtags', `${tags.length}: ${tags.join(' ')} (up to three show by the title)`);
  if (tags.includes('#shorts')) add('note', 'hashtags', "#Shorts isn't needed: a square or vertical video up to 3:00 is a Short by its shape and length");
}

/** A preview or a frame time alone leaves the post without the picture the director chose. */
function checkShortsCover(dir: string, add: Add) {
  const covers = readdirSync(dir).filter((f) => /^cover\.(jpe?g|png)$/i.test(f));
  if (!covers.length) return add('FAIL', 'cover', 'missing: put cover.jpg, cover.jpeg or cover.png in this post folder');
  const Y = LIMITS['youtube-shorts'];
  const problems = new Map<string, string>();
  for (const name of covers) {
    const file = path.join(dir, name);
    const png = /\.png$/i.test(name);
    try {
      const st = statSync(file);
      if (!st.isFile() || !st.size) { problems.set(name, 'expected a nonempty image file'); continue; }
      if (st.size > Y.coverBytes.n) { problems.set(name, `over ${bytes(Y.coverBytes.n)}, the desktop thumbnail limit${cite(Y.coverBytes)}`); continue; }
      // A decoder can supply a missing JPEG end marker. Check both ends as well as decoding the pixels.
      const b = readFileSync(file);
      const whole = png
        ? b.subarray(0, 8).toString('hex') === '89504e470d0a1a0a' && b.subarray(-12).toString('hex') === '0000000049454e44ae426082'
        : b[0] === 0xff && b[1] === 0xd8 && b[b.length - 2] === 0xff && b[b.length - 1] === 0xd9;
      if (!whole) { problems.set(name, `expected a complete ${png ? 'PNG' : 'JPEG'} image`); continue; }
    } catch { problems.set(name, 'cannot read the cover file'); continue; }
    // Read just this image, even in a path containing % or digits. A probe of the header alone accepts bad data.
    const r = run([FFPROBE, '-v', 'error', '-err_detect', 'crccheck+explode', '-f', 'image2', '-pattern_type', 'none',
      '-count_frames', '-show_entries', 'stream=codec_name,width,height,nb_read_frames', '-of', 'csv=p=0', file]);
    const [codec, w, h, frames] = r.out.trim().split(',');
    if (r.code || r.err.trim() || codec !== (png ? 'png' : 'mjpeg') || !(+w > 0 && +h > 0) || frames !== '1')
      problems.set(name, 'cannot decode the cover as a still image');
    else if (+h < Y.coverHeight.n) problems.set(name, `${h} px tall: a Shorts cover needs at least ${Y.coverHeight.n} px${cite(Y.coverHeight)}`);
    else add('ok', name, `${w}x${h} ${png ? 'PNG' : 'JPEG'} cover`);
  }
  // A leftover export doesn't invalidate a usable pick. Name it so the uploader knows which to avoid.
  for (const [name, why] of problems) add(problems.size === covers.length ? 'FAIL' : 'warn', name, why);
}

/** Every other destination: one text, text.txt. */
function checkPostText(dest: Exclude<Destination, 'youtube-shorts'>, dir: string, add: Add) {
  for (const f of ['title.txt', 'description.txt']) if (existsSync(path.join(dir, f))) add('note', f, `${LABEL[dest]} takes one text, text.txt: this file isn't read`);
  const file = path.join(dir, 'text.txt');
  if (!existsSync(file)) { add('note', 'text.txt', 'none: it goes up with no text'); return; }
  const text = readPost(file, add);
  if (text === undefined) return;
  if (!text) { add('note', 'text.txt', 'empty: it goes up with no text'); return; }
  const tags = hashtagsIn(text), mentions = mentionsIn(text), links = linksIn(text);
  const n = chars(text);
  const opens = `; it opens "${opening(text)}"`;
  const linkList = `${links.slice(0, 3).join(', ')}${links.length > 3 ? ` and ${links.length - 3} more` : ''}`;
  const tagList = tags.length ? `${tags.length}: ${tags.join(' ')}` : '';

  if (dest === 'instagram') {
    const I = LIMITS.instagram;
    if (n > I.text.n) add('FAIL', 'text.txt', `${num(n)} characters: Instagram's limit is ${num(I.text.n)}${cite(I.text)}`);
    else add('ok', 'text.txt', `${num(n)} of ${num(I.text.n)} characters${opens}`);
    if (tags.length > I.hashtags.n) add('FAIL', 'hashtags', `${tagList}: Instagram takes ${I.hashtags.n} a post since December 2025${cite(I.hashtags)}`);
    else if (tags.length) add('ok', 'hashtags', tagList);
    if (mentions.length > I.mentions.n) add('FAIL', 'mentions', `${mentions.length} @mentions: Instagram takes ${I.mentions.n}${cite(I.mentions)}`);
    if (links.length) add('note', 'links', `${linkList}: a link in a caption is plain text on Instagram; say "link in bio" and put it there`);
  }
  if (dest === 'tiktok') {
    const T = LIMITS.tiktok;
    const u = text.length; // UTF-16 units, as TikTok's posting API counts ("UTF-16 runes"): an emoji is 2
    const counted = u === n ? `${num(n)} characters` : `${num(n)} characters (${num(u)} UTF-16 units, as TikTok's API counts)`;
    if (n > T.textApp.n) add('FAIL', 'text.txt', `${counted}: over ${num(T.textApp.n)}, the app's limit as reported${cite(T.textApp)}`);
    // (the posting API's 2,200: a FAIL on --route api; by hand a warning, the app's figure being reported, not TikTok's)
    else if (u > T.textApi.n) add(API ? 'FAIL' : 'warn', 'text.txt', `${counted}: over ${num(T.textApi.n)}, the limit of TikTok's posting API (a scheduler using it refuses it); the app is reported to take ${num(T.textApp.n)}${cite(T.textApi)}`);
    else add('ok', 'text.txt', `${counted}${opens}`);
    if (tags.length > T.hashtags.n) add('warn', 'hashtags', `${tagList}: TikTok is reported to stop a post at ${T.hashtags.n}${cite(T.hashtags)}`);
    else if (tags.length >= 2 && tags.length <= T.hashtagsAdvised.n) add('ok', 'hashtags', tagList);
    else add('note', 'hashtags', `${tagList || 'none'}: TikTok advises 2 to 3 that say what it is about${cite(T.hashtagsAdvised)}`);
  }
  if (dest === 'x') {
    const X = LIMITS.x;
    const premium = opts.has('premium');
    const max = premium ? X.textPremium : X.text;
    const wt = xWeighted(text);
    const how = 'as X counts (a link 23, Chinese, Japanese, Korean and emoji 2 each)';
    if (wt > max.n) add('FAIL', 'text.txt', `${num(wt)} ${how}: the limit is ${num(max.n)}${premium ? ' with Premium' : ' (25,000 with Premium: --premium)'}${cite(max)}`);
    else add('ok', 'text.txt', `${num(wt)} of ${num(max.n)} ${how}${opens}`);
    if (premium && wt > X.text.n && wt <= max.n) add('note', 'text.txt', 'over 280: the timeline shows its start with "Show more"; a longer post can\'t be scheduled yet');
    if (tags.length > X.hashtags.n) add('note', 'hashtags', `${tagList}: X's owner calls them unneeded and X bans them in ads; one at most, or none`);
    else if (tags.length) add('ok', 'hashtags', tagList);
  }
  if (dest === 'facebook') {
    const F = LIMITS.facebook;
    add('ok', 'text.txt', `${num(n)} characters${opens}`);
    if (tags.length > F.hashtags.n) add('warn', 'hashtags', `${tagList}: Facebook advises five at most${cite(F.hashtags)}`);
    else if (tags.length) add('ok', 'hashtags', tagList);
    if (links.length) add('note', 'links', `${linkList}: Facebook advises no links in a Reel's caption (it reaches fewer people)`);
  }
  if (dest === 'linkedin') {
    const K = LIMITS.linkedin;
    if (n > K.text.n) add('FAIL', 'text.txt', `${num(n)} characters: LinkedIn's limit is ${num(K.text.n)}${cite(K.text)}`);
    else add('ok', 'text.txt', `${num(n)} of ${num(K.text.n)} characters${opens}`);
    if (n > K.seeMore.n) {
      const cut = [...text].slice(0, K.seeMore.n).join('').replace(/\n/g, ' / ');
      add('note', 'see more', `a phone shows about the first ${K.seeMore.n} characters before "see more", a computer about 210 (${K.seeMore.src.name}): here up to "...${[...cut].slice(-40).join('')}"`);
    }
    if (tags.length) add('ok', 'hashtags', tagList);
  }
  if (dest === 'threads') {
    const H = LIMITS.threads;
    if (n > H.text.n) add('FAIL', 'text.txt', `${num(n)} characters: Threads' limit is ${H.text.n}${cite(H.text)}`);
    else add('ok', 'text.txt', `${num(n)} of ${H.text.n} characters${opens}`);
    if (tags.length) add('ok', 'hashtags', tagList);
  }
  if (dest === 'bluesky') {
    const B = LIMITS.bluesky;
    const g = graphemes(text.normalize('NFC')).length, b = Buffer.byteLength(text, 'utf8');
    if (g > B.text.n) add('FAIL', 'text.txt', `${num(g)} graphemes (characters as seen; an emoji is 1): Bluesky's limit is ${B.text.n}${cite(B.text)}`);
    else if (b > B.textBytes.n) add('FAIL', 'text.txt', `${num(b)} bytes: Bluesky's limit is ${num(B.textBytes.n)}${cite(B.textBytes)}`);
    else add('ok', 'text.txt', `${g} of ${B.text.n} graphemes${opens}`);
    if (tags.length) add('ok', 'hashtags', tagList);
  }
}

/** Caption files beside the post: what each destination takes. A file meant for a clean video only: a burned
 *  video with captions turned on shows the words twice. */
function checkCaptionFiles(dest: Destination, dir: string, add: Add) {
  const files = readdirSync(dir).filter((f) => /\.(srt|vtt)$/i.test(f)).sort();
  if (dest === 'linkedin') {
    const A = LIMITS.linkedin.autoCaptions;
    add('note', 'captions', `LinkedIn adds automatic captions (${andList(A.langs)}) unless "Add auto captions" is switched off when posting: off for a video with captions burned in; for a clean one, ${files.length ? 'the caption file here' : 'its one SRT (on a computer)'} or the automatic ones, read before viewers see them ("Review captions before viewers can see them")${cite(A)}`);
  }
  if (!files.length) return;
  const size = (f: string) => statSync(path.join(dir, f)).size;
  const vtt = files.filter((f) => /\.vtt$/i.test(f)), srt = files.filter((f) => /\.srt$/i.test(f));
  const none = (f: string) => add('note', f, `${LABEL[dest]} takes no caption file: captions burned into the video${dest === 'threads' ? '' : ', or its own automatic ones'}`);
  if (dest === 'instagram' || dest === 'tiktok' || dest === 'threads') { files.forEach(none); return; }
  if (dest === 'bluesky') {
    const B = LIMITS.bluesky;
    for (const f of srt) add('FAIL', f, `Bluesky takes WebVTT (.vtt) only, ${num(B.vttBytes.n)} bytes a file${cite(B.vttBytes)}; ffmpeg -i ${f} ${f.replace(/\.srt$/i, '.vtt')} makes one (this SRT is ${num(size(f))} bytes; the VTT comes out about as big)`);
    for (const f of vtt) {
      if (size(f) > B.vttBytes.n) add('FAIL', f, `${num(size(f))} bytes: Bluesky takes ${num(B.vttBytes.n)} a caption file${cite(B.vttBytes)}; fewer, longer cues make it smaller`);
      else add('ok', f, `${num(size(f))} of ${num(B.vttBytes.n)} bytes`);
    }
    if (vtt.length > B.vttTracks.n) add('FAIL', 'captions', `${vtt.length} files: Bluesky takes ${B.vttTracks.n} a video${cite(B.vttTracks)}`);
    return;
  }
  // YouTube, X, Facebook and LinkedIn take SubRip
  for (const f of vtt) add(dest === 'youtube-shorts' ? 'ok' : 'FAIL', f, dest === 'youtube-shorts' ? `${bytes(size(f))}; YouTube takes WebVTT` : `${LABEL[dest]} takes SRT (.srt) only; ffmpeg -i ${f} ${f.replace(/\.vtt$/i, '.srt')} makes one`);
  for (const f of srt) {
    const b = size(f);
    if (dest === 'x' && b > LIMITS.x.srtBytes.n) add('FAIL', f, `${bytes(b)}: X takes 1 MB a caption file${cite(LIMITS.x.srtBytes)}`);
    else if (dest === 'facebook' && b > LIMITS.facebook.srtBytes.n) add('FAIL', f, `${bytes(b)}: Facebook takes 200 KB a caption file${cite(LIMITS.facebook.srtBytes)}`);
    else if (dest === 'facebook' && !/^.+\.[a-z]{2}_[A-Z]{2}\.srt$/.test(f)) add('FAIL', f, `Facebook reads the language from the name: <name>.<locale>.srt, e.g. ${f.replace(/(\.[A-Za-z_-]+)?\.srt$/i, '')}.en_US.srt${cite(LIMITS.facebook.srtBytes)}`);
    else add('ok', f, `${bytes(b)}; for a clean video (a burned one with captions on shows the words twice)`);
  }
  if (dest === 'linkedin' && files.length > LIMITS.linkedin.captionFiles.n) add('warn', 'captions', `${files.length} files: LinkedIn takes one caption file a video${cite(LIMITS.linkedin.captionFiles)}`);
}

// ---------------------------------------------------------------------------------------------------------------
// cover

const COVER_MAX = 8_000_000; // bytes: Instagram's 8 MB for a cover, read as the smaller number

/** Two paths that name one file: the same path (case folded where the file system folds it, symbolic links followed
 *  where they exist), or, both existing, the same file on disk (its device and file number), which is how a hard link
 *  under another name shows. */
function sameFile(a: string, b: string): boolean {
  const norm = (p: string) => { let r = path.resolve(p); try { r = realpathSync(r); } catch {} return process.platform === 'win32' || process.platform === 'darwin' ? r.toLowerCase() : r; };
  if (norm(a) === norm(b)) return true;
  try {
    const [x, y] = [statSync(a, { bigint: true }), statSync(b, { bigint: true })];
    return x.ino !== 0n && x.ino === y.ino && x.dev === y.dev; // (0: a file system that gives no file numbers)
  } catch { return false; } // (one of them doesn't exist yet)
}
/** Where a path really is, there or not yet, as subtitles.ts's placeOf reads it: the deepest of its folders that is
 *  there taken to where it is (a link or junction to a folder), the parts not there yet after it as given; a link to a
 *  folder not there yet taken to where it leads. Its own last part isn't followed. Said without Windows' \\?\ prefix
 *  for a long path, so two places compare as one spelling. */
function placeOf(p: string, hops = 0): string {
  const bare = (x: string) => x.replace(/^\\\\\?\\UNC\\/, '\\\\').replace(/^\\\\\?\\/, '');
  const r = path.resolve(p), rest = [path.basename(r)];
  for (let dir = path.dirname(r); ; ) {
    try { return path.join(bare(realpathSync.native(dir)), ...rest); } catch {}
    if (hops < 32) try { return placeOf(path.join(path.resolve(path.dirname(dir), bare(readlinkSync(dir))), ...rest), hops + 1); } catch {}
    const up = path.dirname(dir);
    if (up === dir) return r;
    rest.unshift(path.basename(dir));
    dir = up;
  }
}
/** What keeps a file from being made at `p`, as words to follow its name, or undefined: a name Windows can't give a
 *  file, there (any of <>:"|?* or a control character, a dot or a space at its end, a device's name, as CON, NUL or
 *  COM1, with any extension), a name past the 255 characters a name can have (UTF-16 units on Windows, bytes
 *  elsewhere), its own or a folder's it would make, a folder at it, or a file where a folder it needs would be. Asked
 *  of every output before any work, so none is written where another can't be (a preview named bad?.png, or with a
 *  name of 256 characters, failed only once the cover was replaced). */
function destinationProblem(p: string): string | undefined {
  const win = process.platform === 'win32', { root } = path.parse(p);
  for (const part of p.slice(root.length).split(path.sep).filter(Boolean)) {
    if (win && (/[<>:"|?*\x00-\x1f]/.test(part) || /[. ]$/.test(part))) return `: "${part}" is a name Windows can't give a file (none of <>:"|?*, no dot or space at its end): name it another way`;
    if (win && /^(con|prn|aux|nul|com\d|lpt\d)(\..*)?$/i.test(part)) return `: "${part}" is a device's name on Windows, not a file's: name it another way`;
    const size = win ? part.length : Buffer.byteLength(part);
    if (size > 255) return `: a name of ${size} ${win ? 'characters' : 'bytes'}, past the 255 a name can have: name it shorter`;
  }
  if (existsSync(p) && statSync(p).isDirectory()) return ' is a folder: name a file';
  for (let dir = path.dirname(p); ; dir = path.dirname(dir)) {
    if (existsSync(dir)) return statSync(dir).isDirectory() ? undefined : `: ${rel(dir)} is a file, not a folder`;
    if (path.dirname(dir) === dir) return undefined;
  }
}
/** Puts each output's bytes at its name, every one or none. Each is written whole first into a file made new beside
 *  it, under a short name of the run's own (.3f9a2c71.part.jpg, its extension kept: one built on the output's name
 *  passed the 255 characters a name can have), created exclusively (another name where one is there), so never a
 *  file already there (the user's, an earlier output named cover.part.jpg) nor a hard link to one. Then a file at an
 *  output's name is renamed aside, to another name of the run's own, and each new one renamed into place, which
 *  replaces the name and never writes into the file that had it (an --out that is a hard link to another file leaves
 *  that file as it was). Where one can't be put in place, those put in place go and the files set aside are put back
 *  (a preview that couldn't be renamed into place had left the cover replaced). The run removes its own files only:
 *  what it made, and what it set aside once every output is in place. */
function installAll(outs: { out: string; bytes: Uint8Array }[]) {
  const made: string[] = [], aside: (string | undefined)[] = [], placed: number[] = [];
  // (undoes what is done so far: the files set aside put back, the new ones put in place without one removed, the
  // run's files removed; a file that can't be put back is kept where it is, and said)
  const undo = () => {
    const kept: string[] = [];
    outs.forEach(({ out }, i) => {
      if (aside[i]) { try { renameSync(aside[i]!, out); } catch { kept.push(aside[i]!); } }
      else if (placed.includes(i)) try { rmSync(out, { force: true }); } catch {}
    });
    for (const f of made) if (!kept.includes(f)) try { rmSync(f, { force: true }); } catch {}
    return kept.map((f, i) => `${i ? ';' : ' ('}the file that was there is kept as ${rel(f)}`).join('') + (kept.length ? ')' : '');
  };
  const own = (out: string) => {
    for (let tries = 1; ; tries++) {
      const f = path.join(path.dirname(out), `.${randomBytes(4).toString('hex')}.part${path.extname(out)}`);
      try { const fd = openSync(f, 'wx'); made.push(f); return { f, fd }; }
      catch (e) { if ((e as NodeJS.ErrnoException).code !== 'EEXIST' || tries >= 20) { undo(); fail(`can't write beside ${rel(out)} (${(e as Error).message})`); } }
    }
  };
  const staged = outs.map(({ out, bytes }) => {
    const { f, fd } = own(out);
    try { writeFileSync(fd, bytes); closeSync(fd); }
    catch (e) { try { closeSync(fd); } catch {} undo(); fail(`can't write ${rel(out)} (${(e as Error).message})`); }
    return f;
  });
  const cant = (out: string, e: unknown): never => { const k = undo(); fail(`can't replace ${rel(out)} (${(e as Error).message}): is it open? Close it and run again${k}`); };
  outs.forEach(({ out }, i) => {
    if (!existsSync(out)) return;
    const { f, fd } = own(out);
    closeSync(fd);
    try { renameSync(out, f); aside[i] = f; } catch (e) { cant(out, e); }
  });
  staged.forEach((f, i) => { try { renameSync(f, outs[i].out); placed.push(i); } catch (e) { cant(outs[i].out, e); } });
  for (const f of aside) if (f) try { rmSync(f, { force: true }); } catch {}
}
function cover() {
  if (positional.length !== 1) fail('cover takes one video or image: bun <skill>/scripts/social.ts cover out/<video>/shorts/<name>/<name>.en.mp4 --at 3.2 --out out/<video>/shorts/<name>/cover.jpg');
  const src = path.resolve(positional[0]);
  if (!existsSync(src) || statSync(src).isDirectory()) fail(`${positional[0]}: no such file`);
  const outArg = opt('out');
  if (!outArg) fail('cover needs --out <cover.jpg>');
  if (!/\.jpe?g$/i.test(outArg)) fail(`--out ${outArg}: a cover is a JPEG (.jpg)`);
  const outFile = path.resolve(outArg);
  if (sameFile(outFile, src)) fail('--out names the source: write the cover to another file');
  const previewArg = opt('preview');
  if (previewArg && !/\.png$/i.test(previewArg)) fail(`--preview ${previewArg}: the preview is a PNG (.png)`);
  if (previewArg && (sameFile(path.resolve(previewArg), src) || sameFile(path.resolve(previewArg), outFile))) fail(`--preview ${previewArg} names the source or the cover: write the preview to another file`);
  // (each a file that can be made there: said before any work, not at the end, and before either is written)
  for (const [k, p] of [['out', outFile], ['preview', previewArg && path.resolve(previewArg)]] as const) {
    const problem = p ? destinationProblem(p) : undefined;
    if (problem) fail(`--${k} ${opt(k)}${problem}`);
  }
  // (nor is one a folder the other needs, where each really is (placeOf: --preview cover.jpg/preview.png made a folder
  // cover.jpg, then failed, and left it there; so did alias/cover.jpg/p.png beside work/cover.jpg, alias a junction to
  // work))
  if (previewArg) {
    const fold = (p: string) => (process.platform === 'win32' || process.platform === 'darwin' ? p.toLowerCase() : p);
    const [a, b] = [fold(placeOf(outFile)), fold(placeOf(path.resolve(previewArg)))];
    if (b.startsWith(a + path.sep) || a.startsWith(b + path.sep)) fail(`--out ${outArg} and --preview ${previewArg}: one names a folder the other needs, so it can't be a file too: name them apart`);
  }
  const image = /\.(png|jpe?g|webp|bmp|tiff?)$/i.test(src);
  if (image && opts.has('at')) fail('--at picks a frame of a video: an image is its own frame');
  // (--at as a float for the seek with no frames read, and exactly as typed, a fraction, for the stream's clock)
  let at = 0, atX = { num: 0n, den: 1n };
  if (opts.has('at')) {
    const a = parseClock(opt('at')!), x = exactClock(opt('at')!);
    if (a === undefined || !x) fail(`--at ${opt('at')}: use seconds (3.2) or m:ss (0:03)`);
    [at, atX] = [a, x];
  }
  // (--at said from that fraction, never through a float: 0.34999999999999999 is said as typed, not as 0.35 or
  // 0.34999999999999998, and so are 101 decimals, which a float's toFixed refused after the cover was written)
  const atPlaces = atX.den.toString().length - 1, atSaid = decimal(atX.num, atX.den, atPlaces);
  // (a video's frames read too, for the one on screen at --at)
  const { media: m, error } = probe(src, !image);
  if (!m?.video) fail(`${positional[0]}: ${error ? `ffprobe can't read it (${error})` : 'no picture in it'}`);
  const v = m.video;
  // its frames on the stream's own clock (probe's: each frame's time in ticks after the first, a tick n/d s), where
  // they were read; --at is compared with them in whole numbers, at x d against ticks x n, read exactly as typed (a
  // float can land either side of an edge: 350 ticks of 1/1000 s are 0.35000000000000003 s as one)
  const c = !image && v.origin !== undefined && v.span !== undefined ? v.clock : undefined;
  const [N, D] = c ? [BigInt(c.n), BigInt(c.d)] : [1n, 1n], upTo = atX.num * D;
  const reaches = (ticks: number) => BigInt(Math.round(ticks)) * N * atX.den <= upTo;
  // --at falls before the picture's end: with its frames read, counted from its first shown frame to the end of its
  // last, the picture's length check reports (its span: 30 frames shown from 2 s of a file whose sound runs 0 to 3 s
  // last 1 s, and --at 1.5 is past them; seven frames at 20 fps on a 1/1000 s clock end at 350 ticks, and --at 0.35
  // is past them, 0.349 not); its end where pictureEnd puts it, as an exact fraction of ticks (Clock's end), never
  // rounded up, so cover takes the times shorts.ts's length holds and none past it (26 frames at 50 fps on 1/60 s end
  // at 31.2 ticks, 0.520 s: 0.530 was taken as the end was rounded up to 32; 26 at 30 fps on 1/40 s at 26/30 s, and
  // 0.86666667 was taken as 34 2/3 ticks were read to a millionth); with none read, the file's length
  if (c) {
    const whole = m.duration !== undefined && Math.abs(m.duration - v.span!) > 5e-4 ? ` of the ${m.duration.toFixed(2)} s file` : '';
    const from = v.origin! > 5e-4 || whole ? `, its picture from its first frame (at ${v.origin!.toFixed(2)} s${whole})` : '';
    if (c.end[0] * N * atX.den <= upTo * c.end[1]) fail(`--at ${atSaid}: the video lasts ${v.span!.toFixed(2)} s${from}`);
  } else if (!image && m.duration !== undefined && at >= m.duration) fail(`--at ${atSaid}: the video lasts ${m.duration.toFixed(2)} s`);
  // the frame on screen at --at: the last one shown at or before it, on the stream's own clock from its first shown
  // frame (probe's), taken by its own time, never by an offset from it: a seek to --at itself passes a frame shown
  // across that time by (the last of a 6 s, 30 fps video, shown from 5.967 s, at 5.99), and one half a millisecond
  // before the frame reached the frame before it (frames 0.5 ms apart on a 1 MHz clock: --at 0.0009995 took the
  // first, not the second). ffmpeg keeps the file's own times (-copyts), so a frame decoded carries its packet's time,
  // as probe read it, and the one taken is the one at that time, within half a tick of its clock either side, where no
  // other can be; decoding stops just after it (trim). The seek only says where decoding starts (-noaccurate_seek: the
  // keyframe at or before the frame before it); a frame decoding from there doesn't give (an open GOP's leading frame,
  // made from frames before its keyframe) is taken decoding from the start. The first frame of a stream read from its
  // decoded frames (its packets give no pts) is the first one decoding gives, by no time; any other's first frame is
  // taken at its own time too (a stream copy starting on an open GOP's leading frame, at 0, decodes first at 0.025 s:
  // taken by no time, that was the cover for --at 0.01, a picture that starts after it). With no frames read, the seek
  // is to --at
  let shownFrom = '', pick: { seek?: number; filter: string; missing?: string } | undefined;
  if (c) {
    const { ticks, n, d } = c;
    let k = 0;
    while (k + 1 < ticks.length && reaches(ticks[k + 1])) k++;
    // (when it starts, where that isn't --at: to --at's decimals, three at least (0.0005 s isn't said as 0.001 for
    // --at 0.0009995), more where those would say --at itself, its zeros past the third left off)
    const A = BigInt(ticks[k]) * N;
    if (A * atX.den !== upTo) {
      let p = Math.max(3, atPlaces);
      while (((2n * A * 10n ** BigInt(p) + D) / (2n * D)) * atX.den >= atX.num * 10n ** BigInt(p)) p++;
      shownFrom = `, shown from ${decimal(A, D, p).replace(/(\.\d{3}\d*?)0+$/, '$1')} s`;
    }
    // (its own time P in ticks, and P - 1/2 and P + 1/2 in seconds, to the decimals that hold an eighth of a tick;
    // decoding stops a millisecond after it)
    const P = BigInt(c.first + ticks[k]);
    let q = 0;
    while (10n ** BigInt(q) * N < 8n * D) q++;
    const [lo, hi] = [-1n, 1n].map((h) => decimal((2n * P + h) * N, 2n * D, q));
    const end = decimal((2n * P + 1n) * N * 1000n + 2n * D, 2000n * D, 6);
    // (a frame that doesn't come out at its time, from its seek or from the start, is said, as shorts.ts says it, and
    // nothing is written: which frame shows there can't be told)
    const missing = `${rel(src)}: its frame at ${(ticks[k] * n / d).toFixed(3)} s (timestamp ${P} in ${n}/${d} s) isn't a frame ffmpeg decodes at that time, from the keyframe before it or from the file's start: a leading frame of an open GOP whose earlier frames the file doesn't hold (a stream copy that starts on one), or a frame decoded at another time than its packets give. Nothing is written: make an MP4 of it first (ffmpeg -i ${rel(src)} -c:v libx264 -crf 16 -c:a aac <name>.mp4) and use that`;
    pick = k === 0 && c.decoded ? { filter: 'setpts=PTS-STARTPTS,' }
      : { seek: k > 0 ? Math.max(0, v.origin! + ticks[k - 1] * n / d) : undefined, filter: `trim=end=${end},select='between(t,${lo},${hi})',setpts=PTS-STARTPTS,`, missing };
  }

  // the frame as RGB, read through the video's own colour matrix and range (HD is BT.709, SD BT.601 when the file
  // doesn't say), then JPEG's own YCbCr (BT.601, full range), so its colours are the video's in sRGB
  const matrix = v.space === 'bt709' ? 'bt709' : /bt470bg|smpte170m|bt601/.test(v.space) ? 'bt601' : v.h >= 720 ? 'bt709' : 'bt601';
  const range = v.range === 'pc' || /^yuvj/.test(v.pixFmt) ? 'pc' : 'tv';
  const alpha = /^(rgba|bgra|argb|abgr|ya|yuva|gbrap|pal8)/.test(v.pixFmt);
  // a video's frame at the size it shows, in square pixels (a JPEG's pixels are square: 720x480 of 2:3 pixels, shown
  // 480x480, is drawn 480x480, so a square in it stays square); an image keeps its own pixels
  const [W, H] = image ? [v.w, v.h] : [v.dw, v.dh];
  const squared = W !== v.w || H !== v.h;
  const tmp = mkdtempSync(path.join(os.tmpdir(), 'audara-cover-'));
  // (removed however the run ends: a failure exits at once, past the finally below)
  process.on('exit', () => rmSync(tmp, { recursive: true, force: true }));
  try {
    // the frame, once, as plain RGB (a PPM: quick to read again for each quality tried)
    const rgb = path.join(tmp, 'frame.ppm');
    const toRgb = image ? 'format=rgb24' : `scale=w=${W}:h=${H}:in_color_matrix=${matrix}:in_range=${range},setsar=1,format=rgb24`;
    const take = (seek?: number) => {
      const input = image ? ['-i', src]
        : pick ? ['-copyts', '-noaccurate_seek', ...(seek !== undefined ? ['-ss', seek.toFixed(6)] : []), '-i', src]
        : ['-ss', at.toFixed(6), '-i', src];
      const only = pick?.filter ?? '';
      // (from the video stream probe read, by its index: left to itself ffmpeg takes the largest of several, so a file
      // of two would give one stream's size and another's picture)
      return run([...(alpha
        // (a JPEG has no transparency: transparent pixels go on black, not on whatever colour they hide)
        ? [FFMPEG, '-v', 'error', '-y', '-f', 'lavfi', '-i', `color=c=black:s=${W}x${H}`, ...input, '-filter_complex', `[1:${v.index}]${only}scale=w=${W}:h=${H},setsar=1,format=rgba[f];[0:v][f]overlay=shortest=1,format=rgb24[o]`, '-map', '[o]']
        : [FFMPEG, '-v', 'error', '-y', ...input, '-map', `0:${v.index}`, '-vf', only + toRgb]), '-frames:v', '1', '-an', rgb]);
    };
    let t = take(pick?.seek);
    if (pick?.seek !== undefined && t.code === 0 && !existsSync(rgb)) t = take();
    if (t.code === 0 && !existsSync(rgb) && pick?.missing) { console.error(`social: ${pick.missing}`); process.exit(1); }
    if (t.code !== 0 || !existsSync(rgb)) fail(`ffmpeg couldn't take the frame: ${t.err.trim().split('\n').pop() || 'it gave none'}`);
    // then JPEG at ffmpeg's finest step (-q:v 2), or the finest under 8 MB. (Said outright: left to ffmpeg, the
    // step to JPEG's YCbCr keeps a video's BT.709 tag and shifts the colours.)
    const trial = (q: number) => {
      const f = path.join(tmp, `q${q}.jpg`);
      const r = run([FFMPEG, '-v', 'error', '-y', '-i', rgb, '-vf', 'scale=out_color_matrix=bt601:out_range=pc,format=yuvj420p', '-frames:v', '1', '-q:v', String(q), f]);
      if (r.code !== 0 || !existsSync(f)) fail(`ffmpeg couldn't write the JPEG: ${r.err.trim().split('\n').pop()}`);
      return { q, f, size: statSync(f).size };
    };
    let best = trial(2);
    if (best.size >= COVER_MAX) {
      let under: ReturnType<typeof trial> | undefined, last = best;
      for (let lo = 3, hi = 31; lo <= hi;) { // the finest quality under 8 MB
        const mid = (lo + hi) >> 1;
        last = trial(mid);
        if (last.size < COVER_MAX) { under = last; hi = mid - 1; } else lo = mid + 1;
      }
      if (!under) { console.log(`${rel(outFile)}: still ${bytes(last.size)} at ffmpeg's lowest JPEG quality: make the picture smaller first.`); process.exit(1); }
      best = under;
    }
    const { q, size: written } = best;
    const quality = jpegQuality(readFileSync(best.f));
    // (the preview made too before either is written: a run that fails writes neither)
    const preview = previewArg ? previewSheet(best.f, W, H, path.resolve(previewArg), tmp) : undefined;
    // (both put in place together or neither (installAll): never written into a file --out or --preview names, which
    // can be a hard link to another, nor over one beside it)
    // (the folders they need made last, once everything is checked, one at a time from the deepest that is there, each
    // kept as made; if the run then fails, those and no others are taken away again, the deepest first, only while
    // empty, never a link: a recursive mkdir's answer, \\?\C:\..., read as another path, once took every folder above
    // them to the drive's root, and a junction)
    const madeDirs: string[] = [];
    process.on('exit', (code) => { if (code !== 0) for (const dir of [...madeDirs].reverse()) try { if (!lstatSync(dir).isSymbolicLink()) rmdirSync(dir); } catch {} });
    for (const f of [outFile, preview?.out]) {
      if (!f) continue;
      const missing: string[] = [];
      for (let x = path.dirname(f); !existsSync(x) && path.dirname(x) !== x; x = path.dirname(x)) missing.unshift(x);
      for (const x of missing) try { mkdirSync(x); madeDirs.push(x); } catch (e) { fail(`can't make the folder for ${rel(f)} (${(e as Error).message})`); }
    }
    installAll([{ out: outFile, bytes: readFileSync(best.f) }, ...(preview ? [{ out: preview.out, bytes: readFileSync(preview.made) }] : [])]);
    // (--at to as many decimals as it was given, two at least: 0.349 isn't said as 0.35; then when the frame taken
    // starts, where that isn't --at exactly)
    const what = image ? rel(src) : `the frame at ${decimal(atX.num, atX.den, Math.max(2, atPlaces))} s of ${rel(src)}${shownFrom}${opts.has('at') ? '' : ' (the first; --at <s> picks another)'}`;
    console.log(`${rel(outFile)}: ${W}x${H} JPEG, ${bytes(written)}, about quality ${quality ?? '?'} (ffmpeg -q:v ${q}), sRGB; ${what}`);
    if (squared) console.log(`  drawn as the video shows it, in square pixels: it stores ${v.w}x${v.h} of ${v.sar} pixels`);
    const shape = shapeOf(W, H);
    if (shape !== '9:16') console.log(`  ${shape}, not 9:16: Instagram crops a cover to its centre 9:16; TikTok and YouTube Shorts ask for 9:16; X wants the video's own shape`);
    const minHeight = LIMITS['youtube-shorts'].coverHeight.n;
    if (H < minHeight) console.log(`  under ${minHeight} px tall: YouTube takes a Short's cover from ${minHeight} px tall`);
    else if (Math.min(W, H) < 1080) console.log(`  smaller than 1080x1920, the size TikTok asks for a cover`);
    if (v.transfer === 'smpte2084' || v.transfer === 'arib-std-b67') console.log(`  the video is HDR (${v.transfer}): the cover's colours won't match it; look at it`);
    if (alpha) console.log('  its transparent pixels are on black (a JPEG has no transparency)');
    if (preview) console.log(preview.said);
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}

/** A JPEG's quality on the usual 0-100 scale, estimated from its first quantization table against the standard
 *  one (as libjpeg scales it), by the sum of their entries. */
function jpegQuality(b: Buffer): number | undefined {
  const STD = [16, 11, 10, 16, 24, 40, 51, 61, 12, 12, 14, 19, 26, 58, 60, 55, 14, 13, 16, 24, 40, 57, 69, 56, 14, 17, 22, 29, 51, 87, 80, 62,
    18, 22, 37, 56, 68, 109, 103, 77, 24, 35, 55, 64, 81, 104, 113, 92, 49, 64, 78, 87, 103, 121, 120, 101, 72, 92, 95, 98, 112, 100, 103, 99];
  for (let i = 2; i + 4 < b.length;) {
    if (b[i] !== 0xff) { i++; continue; }
    const marker = b[i + 1];
    if (marker === 0xda) return undefined;
    if (marker === 0xdb) {
      const wide = b[i + 4] >> 4; // 16-bit entries
      const t = Array.from({ length: 64 }, (_, k) => wide ? b.readUInt16BE(i + 5 + 2 * k) : b[i + 5 + k]);
      const sum = t.reduce((a, c) => a + c, 0);
      let best = 0, gap = Infinity;
      for (let q = 1; q <= 100; q++) {
        const s = q < 50 ? 5000 / q : 200 - 2 * q;
        const d = Math.abs(STD.reduce((a, c) => a + Math.min(255, Math.max(1, Math.floor((c * s + 50) / 100))), 0) - sum);
        if (d < gap) { gap = d; best = q; }
      }
      return best;
    }
    i += 2 + b.readUInt16BE(i + 2);
  }
  return undefined;
}

/** The preview: the cover at full size with the grid's 3:4 drawn on it, the centre 3:4 the Instagram profile grid
 *  shows, and the cover 135 px wide, as a feed shows it; labels when this ffmpeg can draw text. A cover bigger
 *  than a phone's screen (over 1920 px) is drawn at 1920, as a phone shows it at most. Made in `tmp` (`made`), for
 *  cover to write to `out` with the line that says it (`said`). */
function previewSheet(jpg: string, W: number, H: number, outPng: string, tmp: string) {
  const [cw, ch] = W / H > 3 / 4 ? [Math.round(H * 3 / 4), H] : [W, Math.round(W * 4 / 3)];
  const [cx, cy] = [Math.floor((W - cw) / 2), Math.floor((H - ch) / 2)];
  const k = Math.min(1, 1920 / Math.max(W, H));
  const [dw, dh, dcw, dch, dcx, dcy] = [W, H, cw, ch, cx, cy].map((x) => Math.round(x * k));
  const sw = 135, sh = Math.max(1, Math.round(135 * H / W));
  const fs = Math.max(18, Math.round(Math.max(dw, dh) / 60));
  const pad = Math.round(fs * 1.5);
  const top = pad + Math.round(fs * 2.8);
  const smallCol = Math.max(sw, fs * 9);
  const [x1, x2] = [pad, pad + dw + pad];
  const x3 = x2 + dcw + pad;
  const CW = x3 + smallCol + pad, CH = top + Math.max(dh, dch, sh) + pad;
  const font = findFont();
  const filters = ffmpegFilters();
  const labels = font && filters.has('drawtext');
  const fit = k < 1 ? `,scale=${dw}:${dh}:flags=area` : '';
  const graph = [
    `[0:v]format=rgb24,split=3[a][b][c]`,
    // (the grid's edge in yellow on a dark line, so it shows on a yellow picture too)
    `[a]format=rgb24${fit},drawbox=x=${dcx}:y=${dcy}:w=${dcw}:h=${dch}:color=0x101010@0.8:t=${Math.max(4, Math.round(dw / 135))},drawbox=x=${dcx}:y=${dcy}:w=${dcw}:h=${dch}:color=0xFFD400:t=${Math.max(2, Math.round(dw / 270))}[full]`,
    `[b]crop=${cw}:${ch}:${cx}:${cy}${k < 1 ? `,scale=${dcw}:${dch}:flags=area` : ''}[grid]`,
    `[c]scale=${sw}:${sh}:flags=area[small]`,
    `color=c=0x202428:s=${CW}x${CH}:r=1,format=rgb24[bg]`,
    `[bg][full]overlay=${x1}:${top}[o1]`, `[o1][grid]overlay=${x2}:${top}[o2]`, `[o2][small]overlay=${x3}:${top}${labels ? '[o3]' : '[out]'}`,
  ];
  if (labels) {
    copyFileSync(font!, path.join(tmp, 'label' + path.extname(font!)));
    const texts = [
      [k < 1 ? `${W}x${H}, drawn at ${dw}x${dh}` : `full size, ${W}x${H}`, `yellow: what the grid shows`],
      [`Instagram profile grid`, `the centre 3:4, ${cw}x${ch}`],
      [`small`, `${sw} px wide`],
    ];
    texts.forEach((t, i) => writeFileSync(path.join(tmp, `label${i}.txt`), t.join('\n')));
    const draw = texts.map((_, i) => `drawtext=fontfile=label${path.extname(font!)}:textfile=label${i}.txt:expansion=none:fontsize=${fs}:fontcolor=0xF2F2F2:line_spacing=${Math.round(fs / 4)}:x=${[x1, x2, x3][i]}:y=${pad}`).join(',');
    graph.push(`[o3]${draw}[out]`);
  }
  // (ffmpeg writes it in the run's own folder; cover writes it whole beside --preview and renames it into place, once
  // the cover is made too)
  const made = path.join(tmp, 'preview.png');
  const r = run([FFMPEG, '-v', 'error', '-y', '-i', jpg, '-filter_complex', graph.join(';'), '-map', '[out]', '-frames:v', '1', made], tmp);
  if (r.code !== 0 || !existsSync(made)) { console.log(`no preview: ffmpeg said ${r.err.trim().split('\n').pop()}; nothing written`); process.exit(1); }
  return { out: outPng, made, said: `${rel(outPng)}: the cover ${k < 1 ? `drawn at ${dw}x${dh}` : 'at full size'} (yellow: the centre 3:4 the Instagram profile grid shows, ${cw}x${ch} from y ${cy} to ${cy + ch}), that crop, and ${sw} px wide as a feed shows it${labels ? '' : `; unlabelled (${font ? "this ffmpeg can't draw text" : 'no font found'})`}` };
}

function ffmpegFilters(): Set<string> {
  const r = run([FFMPEG, '-hide_banner', '-filters']);
  return new Set(r.out.split('\n').map((l) => l.trim().split(/\s+/)[1]).filter(Boolean));
}

/** A font for the preview's labels: the plugin's own (code-video's template ships Archivo), else a system one. */
function findFont(): string | undefined {
  const candidates = [
    path.join(import.meta.dir, '..', '..', 'code-video', 'assets', 'template-webgl', 'public', 'fonts', 'Archivo-w1000-500.ttf'),
    'C:/Windows/Fonts/segoeui.ttf', 'C:/Windows/Fonts/arial.ttf',
    '/System/Library/Fonts/Supplemental/Arial.ttf', '/Library/Fonts/Arial.ttf',
    '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', '/usr/share/fonts/TTF/DejaVuSans.ttf', '/usr/share/fonts/dejavu/DejaVuSans.ttf',
  ];
  return candidates.find((f) => existsSync(f));
}

// ---------------------------------------------------------------------------------------------------------------

if (mode === 'check') check();
else cover();
