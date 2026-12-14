#!/usr/bin/env bun
// audara-studio youtube-package: shoot, preview and check a video's YouTube package.
// Nothing to install: Bun serves the files on 127.0.0.1, Chrome renders them headless, and Bun's own WebSocket
// speaks the DevTools protocol to it, so it runs the same in Claude Code and Codex, from any folder, with no
// network needed for local files.
//
// Usage (from the project folder; paths are relative to it):
//   shoot:   bun <skill>/scripts/youtube.ts shoot <page.html> [more.html ...] [--size 1280x720] [--scale 1]
//            [--jpg [quality]] [--out <file|dir>]
//            Renders each HTML page at exactly --size CSS pixels (times --scale: --scale 3 makes 3840x2160 from a
//            1280x720 layout) to <page>.png beside it, once its fonts and images have loaded. The folder it runs
//            in is served at /, so a page loads `/public/fonts/X.ttf` or `plates/frame.png` (relative to itself)
//            alike. It reports each block of text: its type size, and that size at 168 px wide (the smallest
//            place its words are meant to be read); a block whose box enters the duration badge's corner; a typeface
//            that isn't drawing (a fallback face took over) and characters the typeface lacks (an Ê, a Ç); a file
//            that failed to load or decode. Text inside images or canvases isn't measured: look at it.
//   preview: bun <skill>/scripts/youtube.ts preview [<dir> | <image> ...] [--video <video>] [--title "..."]
//            [--channel "..."] [--duration m:ss] [--niche <dir>] [--lang en|pt|es] [--out <dir>]
//            The options as viewers meet them, one PNG each: sizes.png (every option at the widths YouTube shows
//            it, 500 px in search down to 100 in a playlist, on its dark and light pages, with the duration
//            badge); feed-dark.png and feed-light.png (each option in a home row, an up-next column and a phone
//            feed, its title wrapped and cut as there); and search.png (a search result, with as much of the
//            description as search shows). The other videos come from
//            --niche: images, with their titles and channels in niche.json ([{"file", "title", "channel",
//            "views", "duration"}]); without it, plain placeholders, and the preview then shows legibility and
//            the title's fit, not how the options stand out.
//   niche:   bun <skill>/scripts/youtube.ts niche [<link | id> ...] [--search "<words>"] [--channel <@handle | link>]
//            [--n 20] [--lang pt] [--region BR] [--video <video>] [--out <dir>]
//            Other videos' thumbnails and titles for preview's --niche, into out/<video>/youtube/niche/ (never
//            the project's assets: they are other people's images, for comparison only): niche.json and one
//            image each, added to what's there (a video already there takes this run's reading, the numbers
//            included when a key is set, and keeps its picture). Links (from the user, or found with a web
//            search) are read through YouTube's oEmbed endpoint: title, channel, picture. --search and
//            --channel need a YouTube Data API key in YOUTUBE_API_KEY (free; a search costs 100 of the 10,000
//            daily units, the rest 1 each), which also adds views, lengths, dates and how each video did
//            against its channel: its views as a multiple of the channel's average per video (lifetime views
//            over uploads) and of its subscribers, listed highest first, to find the videos whose package
//            outran their channel. It never scrapes youtube.com: YouTube's terms forbid automated access
//            outside its APIs. Needs the network.
//   check:   bun <skill>/scripts/youtube.ts check [<dir>] [--video <video>] [--duration <s | m:ss>]
//            [--full [--min-thumbnails N] [--size 1280x720] [--jpg]]
//            The package against YouTube's limits: each thumbnail (it decodes; 16:9, or --size's shape; 640 wide; its
//            bytes), title.txt, description.txt (length; characters YouTube refuses; chapters: 0:00 first, three
//            or more, ascending, each at least 10 s, the last too, against the video's length), tags.txt (the
//            500-character count YouTube applies) and the hashtags. Exit 1 when YouTube would refuse or ignore
//            something; a warning doesn't fail it. The text files are checked even when Chrome can't start.
//            --full also holds the package to the whole request: at least three PNG thumbnails at --size
//            (1280x720 unless given, JPEG with --jpg), title.txt, description.txt and tags.txt. Without it,
//            a missing part is only a note. For another number of options, --min-thumbnails N sets the minimum
//            for the video's own package only (a positive integer).
//            The video's length: --duration, else its final render, else where the render will
//            end it: the length as the engine reads it (video.json's duration, its audio segments,
//            data/audio.json, its one audio file) in the whole frames render.ts makes of it, round(length x fps)
//            at video.json's fps (4.015 s at 30 fps is 120 frames, ending at 4.000 s).
//            The package's languages are its youtube/<code>/ folders. Each is held to what it uploads: the title,
//            the description, its thumbnails with words, subtitles.<code>.srt and, when dubbed, mix.wav (as long
//            as the video, to a frame), the last two taken from the language's one folder only:
//            videos/<video>/languages/<code>/, or, in a project from before 0.24.0, youtube/<code>/ itself while
//            it holds the translation (narration.txt) and languages/<code>/ doesn't. A file in the other folder is
//            an older copy, named, and never what passes; one file by two paths (a linked folder, a link to the
//            file) is one file, never two copies (two names of a file, a hard link, are two files). An older copy
//            is called one to delete only when it is plainly the video's own, as subtitles.ts asks before it
//            writes, replaces or removes one: no other video reaches it (its folder, anywhere a link there leads,
//            and on through the links found there), no link or junction at it or on its path, and no link met in
//            any of that leading to it or a folder it is in, every folder there read (one that can't be, or a walk
//            past 200,000 entries, is no proof); else it is left, and what reads it, or what couldn't be read,
//            named. Tags stay one list for the video. The video's own
//            subtitles: languages/<code>/subtitles.<code>.srt, or youtube/subtitles.<code>.srt (where youtube.ts
//            srt writes them) while that is the only one, for its own language (the one data/words.json's
//            source.language or provenance.lang, from align.py transcribe or song, or dub/job.json's "from"
//            declares; else a language that is no translation anywhere); a package staged in another folder
//            for --video <video> has them there, as subtitles.<code>.srt in that language. A language in
//            languages/<code>/ with no youtube/<code>/ (made for another place) is named, never asked
//            for. Every subtitles.*.srt is read as YouTube reads SubRip (plain UTF-8, numbered, times in order,
//            inside the video). With --video and no folder, the video's package and then each language's are
//            checked; --full also asks the package for its subtitles when the narration is heard, as
//            soundtrack's subtitles.ts takes its words (its scripts/heard.ts, read from beside this skill): each
//            file video.json plays on its own, data/words.json in the video's mix (audio/mix.wav.request.json)
//            when that mix was made from these words (its record's sha256 of data/words.json) and is the one it
//            made (outputs["mix.wav"]): in every voice block and the music that play the file they were timed on
//            (by its sha256), each only while it plays, or as they are when timed on the mix itself (a mix that
//            never played their file holds none of them when the video plays that file); and at their own times
//            on the file they were timed on (by its sha256, audioSha256, or, with none, for the path the words
//            name, the sha256 the mix's record kept for that path while the record holds, whatever is there now,
//            else the sha256 now of the file there; each file played told by what it holds, never its name; the
//            file they name with no sha256 to tell it by, or a file played that isn't there or wasn't read and
//            could hold a word before the video's end, as that file or the mix, and nothing is placed);
//            put on the video's clock by video.json's segments, to the microsecond, until the video's end (where
//            the render ends it, in whole frames, before it is rendered). Narration heard nowhere needs no
//            subtitles. Whether a language's subtitles.<code>.srt is current is what subtitles.ts says, beside
//            heard.ts: its --print, run for each language with such a file, with check's --duration. Where its run
//            keeps a file there unless it holds the same bytes (none of the narration heard, or only notes to
//            write: exit 4), the file is current only when it holds them, a line's end CRLF or LF alike; with
//            nothing to write (exit 3), stale; where that run stops (exit 2), whether it is stale can't be told,
//            and neither of two copies is called one to upload (stopped only for a translated sentence the video
//            plays in part, it is asked again with --as-heard, which made such a file); else current. The command
//            it names to write them again is the one it ran, --duration too. A file it can't read (held open, a folder)
//            is said for its language, a failure with --full, and is never called one to upload, nor another copy one
//            to delete; nor is any copy that isn't a file it can read, an export by another name (alternate.srt) too:
//            such an older copy is only to be left as it is. Where the narration is heard can't be told (heard.ts
//            places nothing), the subtitles can't be judged, nor is any copy called one to upload or delete, whatever a
//            print says (a dub's matched one), which --full fails (a warning without it) until that is put right. A
//            command it names always carries --root and the project's folder, resolved, an argument in single quotes
//            where it needs any (bash, zsh and PowerShell take it as it is), or, one holding a single quote, the
//            arguments as a list. With --full, a language's translated sentence (its narration.txt, paired with the
//            original's as subtitles.ts pairs them, through heard.ts) that the video plays only part of, some of the
//            original's words not at all, is a warning naming it and what is heard of it ("Do ... enter."): check its
//            subtitles say what is heard (subtitles.ts stops there unless --as-heard says the translation is of what is
//            heard, which the file can't show).
//   srt:     bun <skill>/scripts/youtube.ts srt --video <video> --lang <code> [...]
//            Moved to the soundtrack skill (scripts/subtitles.ts, 0.24.0): subtitles serve every place a
//            video goes, not only YouTube. This forwards its options there, for projects that call it here;
//            an older project's files are rewritten where they are (a translation's in youtube/<code>/ while
//            languages/<code>/ has no narration.txt), and the video's own subtitles go where this command
//            always wrote them, youtube/subtitles.<code>.srt, in a new project as in an old one, while
//            languages/<code>/ has no subtitles.<code>.srt (subtitles.ts --own-in-youtube; subtitles.ts run
//            directly rewrites that file in place while it is there, and writes languages/<code>/ when it
//            isn't). A run with nothing to show writes and removes nothing (exit 2), naming the files left.
//            What it forwards to is said on stderr, so stdout holds only what subtitles.ts prints (--print).
// <dir> is the package folder: thumbnail-1.png ... and title.txt, description.txt, tags.txt. In an audara project,
// --video <video> means videos/<video>/youtube/, previews go to out/<video>/youtube/, and the video's length is
// read from its render (out/<video>/<video>.mp4), else as the engine resolves it, in the whole frames the render
// will make (ffprobe for media).
// Chrome: CHROME_PATH, else the usual install places, else Microsoft Edge (also Chromium).
//
// The limits and sizes below were checked against YouTube's help pages on 2026-10-12 (references/youtube.md).

import { existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, readlinkSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const argv = process.argv.slice(2);
const MODES = ['shoot', 'preview', 'niche', 'check', 'srt'];
const mode = argv[0] && !argv[0].startsWith('--') ? argv[0] : '';
const rest = argv.slice(1);
const VALUED = new Set(['size', 'scale', 'out', 'video', 'title', 'channel', 'duration', 'niche', 'lang', 'root', 'search', 'n', 'region', 'line', 'min-thumbnails']);
const opts = new Map<string, string>();
const positional: string[] = [];
// (srt forwards its options to soundtrack's subtitles.ts, which reads them)
for (let i = 0; i < rest.length && mode !== 'srt'; i++) {
  const a = rest[i];
  if (!a.startsWith('--')) { positional.push(a); continue; }
  const k = a.slice(2);
  if (k === 'jpg') { // --jpg takes an optional quality
    const q = rest[i + 1];
    opts.set('jpg', q && /^\d+$/.test(q) ? (i++, q) : '90');
  } else if (k === 'help' || k === 'h') opts.set('help', '1');
  else if (k === 'full') opts.set('full', '1');
  else if (VALUED.has(k)) {
    const v = rest[i + 1];
    if (v === undefined || v.startsWith('--')) fail(`--${k} needs a value`);
    opts.set(k, v); i++;
  } else fail(`unknown option --${k} (see: bun <skill>/scripts/youtube.ts --help)`);
}
const opt = (k: string, d?: string) => opts.get(k) ?? d;

function fail(msg: string): never { console.error(`youtube: ${msg}`); process.exit(2); }
function usage(): never {
  const lines = readFileSync(import.meta.path, 'utf8').split(/\r?\n/).slice(1);
  const end = lines.findIndex((l) => !l.startsWith('//'));
  console.log(lines.slice(0, end < 0 ? lines.length : end).map((l) => l.slice(3)).join('\n'));
  process.exit(0);
}
if (!mode || opts.has('help') || mode === 'help') usage();
if (!MODES.includes(mode)) fail(`unknown mode "${mode}": use ${MODES.join(', ')}`);
if (opts.has('min-thumbnails') && (mode !== 'check' || !opts.has('full'))) fail('--min-thumbnails needs check --full');
const minimum = opt('min-thumbnails', '3')!;
const minThumbnails = Number(minimum);
if (!/^\d+$/.test(minimum) || !Number.isSafeInteger(minThumbnails) || minThumbnails < 1) fail('--min-thumbnails needs a positive integer');

const ROOT = path.resolve(opt('root', '.')!);
/** Whether a path is the folder itself or inside it (a path on another drive is not). */
function inside(root: string, p: string): boolean {
  const rel = path.relative(root, p);
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
}

// ---------------------------------------------------------------------------------------------------------------
// YouTube's numbers (references/youtube.md has the sources and dates)
const MOBILE_UPLOAD_BYTES = 2 * 1024 * 1024; // the YouTube app refuses a bigger thumbnail; Studio on a computer takes up to 50 MB
const DESKTOP_UPLOAD_BYTES = 50 * 1024 * 1024;
const MIN_WIDTH = 640;                        // YouTube's minimum thumbnail width
const TITLE_MAX = 100;                        // characters
const DESCRIPTION_MAX = 5000;                 // characters
const TAGS_MAX = 500;                         // characters, counted as YouTube counts them (see tagsLength)
const HASHTAGS_MAX = 60;                      // over this, YouTube ignores every hashtag in the description
const HASHTAGS_MANY = 15;                     // well under that, a long list already reads as spam
const CHAPTER_MIN = 10;                       // seconds: the shortest chapter YouTube accepts
const CHAPTERS_MIN = 3;
// The duration badge sits in the bottom-right corner everywhere. Measured on YouTube (2026-10-12) it covers up to
// about 17% of the width and 18% of the height in today's layouts, about 20% by 23% in the classic 168 px up-next
// column, more for a long video: the last 256x166 px of a 1280x720 image, where text or a face gets hidden.
const BADGE_CORNER = { x: 0.8, y: 0.77 };
// Where a thumbnail shows, in CSS pixels, measured on YouTube on 2026-10-12 in a laptop's window: search (500),
// the home grid (three in a row: 344 at 1366 px wide, up to 528 on a big screen), the up-next column (about 215
// to 325; 168 in the classic layout, still served) and the playlist panel (100), where it is only recognized.
const REVIEW_WIDTHS = [500, 344, 250, 168, 100];
const SMALLEST = 168; // the smallest place a thumbnail's words are meant to be read
// Type under this many pixels at 168 px wide is likely too small to read there (a published video's set, which read at
// that size, had 14 to 19 px).
const SMALLEST_READABLE = 9;

// ---------------------------------------------------------------------------------------------------------------
// Chrome over the DevTools protocol

function findChrome(): { exe: string; name: string } {
  const env = process.env.CHROME_PATH;
  if (env) {
    if (!existsSync(env)) throw new Error(`CHROME_PATH=${env} doesn't exist`);
    return { exe: env, name: 'Chrome (CHROME_PATH)' };
  }
  const chrome: string[] = [], edge: string[] = [];
  if (process.platform === 'win32') {
    // (some sandboxes run commands without ProgramFiles or LOCALAPPDATA: the usual folders are tried as well)
    const local = process.env.LOCALAPPDATA ?? (process.env.USERPROFILE ? path.join(process.env.USERPROFILE, 'AppData', 'Local') : undefined);
    const bases = [local, process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], 'C:\\Program Files', 'C:\\Program Files (x86)'];
    for (const base of bases) if (base) {
      chrome.push(path.join(base, 'Google', 'Chrome', 'Application', 'chrome.exe'));
      edge.push(path.join(base, 'Microsoft', 'Edge', 'Application', 'msedge.exe'));
    }
  } else if (process.platform === 'darwin') {
    chrome.push('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');
    edge.push('/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge');
  } else {
    chrome.push('/opt/google/chrome/chrome', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser');
    edge.push('/usr/bin/microsoft-edge');
  }
  const c = chrome.find((p) => existsSync(p));
  if (c) return { exe: c, name: 'Chrome' };
  const e = edge.find((p) => existsSync(p));
  if (e) return { exe: e, name: 'Microsoft Edge' };
  throw new Error('Google Chrome not found. Install it (Windows: winget install Google.Chrome; macOS: brew install --cask google-chrome; Linux: the .deb or .rpm from https://www.google.com/chrome/), or set CHROME_PATH to a Chrome or Chromium executable.');
}

type Waiter = { method: string; sessionId?: string; resolve: (m: any) => void; reject: (e: Error) => void };
const CALL_TIMEOUT = 60_000;

class Chrome {
  private nextId = 0;
  private pending = new Map<number, { resolve: (r: any) => void; reject: (e: Error) => void; method: string; timer: ReturnType<typeof setTimeout> }>();
  private waiters: Waiter[] = [];
  private listeners: ((m: any) => void)[] = [];
  private dead?: Error;
  private constructor(private proc: ReturnType<typeof Bun.spawn>, private ws: WebSocket, private userDir: string, private stderr: string[]) {
    ws.onmessage = (ev) => {
      const m = JSON.parse(String(ev.data));
      if (m.id !== undefined) {
        const p = this.pending.get(m.id);
        if (!p) return;
        this.pending.delete(m.id);
        clearTimeout(p.timer);
        if (m.error) p.reject(new Error(`${p.method}: ${m.error.message}`));
        else p.resolve(m.result);
        return;
      }
      for (const l of this.listeners) l(m);
      for (let i = this.waiters.length - 1; i >= 0; i--) {
        const w = this.waiters[i];
        if (w.method === m.method && (!w.sessionId || w.sessionId === m.sessionId)) { this.waiters.splice(i, 1); w.resolve(m); }
      }
    };
    // When Chrome dies or the socket closes, everything waiting on it fails at once, with what Chrome last said.
    const die = (why: string) => {
      if (this.dead) return;
      this.dead = new Error(`${why}${this.tail()}`);
      for (const p of this.pending.values()) { clearTimeout(p.timer); p.reject(this.dead); }
      this.pending.clear();
      for (const w of this.waiters.splice(0)) w.reject(this.dead);
    };
    ws.onclose = () => die('the connection to Chrome closed');
    proc.exited.then((code) => die(`Chrome exited (code ${code})`));
  }

  /** Chrome's last lines on stderr, for an error message. */
  tail(): string {
    const lines = this.stderr.join('').split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(-4);
    return lines.length ? `; Chrome said: ${lines.join(' | ')}` : '';
  }

  /** Starts Chrome and connects to it. Failures throw (a mode that can go on without a browser, check, does), and
   *  every failed start ends the browser it began and removes its profile, so nothing is left running. */
  static async launch(): Promise<Chrome> {
    const { exe, name } = findChrome();
    const userDir = mkdtempSync(path.join(os.tmpdir(), 'audara-youtube-'));
    // Playwright's defaults for automation, --no-sandbox among them: Chrome's own sandbox can't start its GPU and
    // renderer processes inside another sandbox (Codex's), and the pages are this project's own files.
    const args = ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${userDir}`, '--no-sandbox',
      '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--mute-audio', '--force-color-profile=srgb',
      '--disable-extensions', '--disable-background-networking', '--disable-sync', '--disable-component-update',
      '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows',
      '--disable-breakpad', '--disable-hang-monitor', '--disable-dev-shm-usage', '--password-store=basic', '--use-mock-keychain',
      'about:blank'];
    let proc: ReturnType<typeof Bun.spawn>;
    try { proc = Bun.spawn([exe, ...args], { stdout: 'ignore', stderr: 'pipe' }); }
    catch (e) { cleanProfile(userDir); throw new Error(`${name} (${exe}) couldn't start: ${(e as Error).message}`); }
    const stderr: string[] = [];
    (async () => {
      const dec = new TextDecoder();
      for await (const chunk of proc.stderr as ReadableStream<Uint8Array>) { stderr.push(dec.decode(chunk)); if (stderr.length > 200) stderr.splice(0, 100); }
    })().catch(() => {});
    const said = () => { const l = stderr.join('').split(/\r?\n/).map((x) => x.trim()).filter(Boolean).slice(-4); return l.length ? `; it said: ${l.join(' | ')}` : ''; };
    const giveUp = async (why: string): Promise<never> => {
      if (proc.exitCode === null) proc.kill();
      await Promise.race([proc.exited, Bun.sleep(3000)]);
      await cleanProfileAsync(userDir);
      throw new Error(`${why}${said()}`);
    };
    // Chrome writes the port it took (and the browser's socket path) into DevToolsActivePort once it listens. On
    // Windows the file can be busy while Chrome writes it: a read that fails is tried again.
    const portFile = path.join(userDir, 'DevToolsActivePort');
    let lines: string[] = [];
    for (let waited = 0; waited < 30_000 && !lines[1]; waited += 50) {
      if (proc.exitCode !== null) return giveUp(`${name} (${exe}) exited at start (code ${proc.exitCode}). A sandbox that blocks starting a browser or opening a local port needs it allowed for this command`);
      if (existsSync(portFile)) {
        try { lines = readFileSync(portFile, 'utf8').split(/\r?\n/); } catch { lines = []; }
      }
      if (!lines[1]) await Bun.sleep(50);
    }
    if (!lines[1]) return giveUp(`${name} (${exe}) didn't open its DevTools port within 30 s`);
    let ws: WebSocket;
    try { ws = new WebSocket(`ws://127.0.0.1:${lines[0].trim()}${lines[1].trim()}`); }
    catch (e) { return giveUp(`couldn't connect to ${name}'s DevTools port: ${(e as Error).message}`); }
    const ok = await new Promise<boolean>((resolve) => {
      const t = setTimeout(() => resolve(false), 10_000);
      ws.onopen = () => { clearTimeout(t); resolve(true); };
      ws.onerror = () => { clearTimeout(t); resolve(false); };
    });
    if (!ok) { try { ws.close(); } catch {} return giveUp(`couldn't connect to ${name}'s DevTools port`); }
    if (name !== 'Chrome' && name !== 'Chrome (CHROME_PATH)') console.log(`(Chrome not found: using ${name})`);
    return new Chrome(proc, ws, userDir, stderr);
  }

  send(method: string, params: Record<string, unknown> = {}, sessionId?: string, timeoutMs = CALL_TIMEOUT): Promise<any> {
    if (this.dead) return Promise.reject(this.dead);
    const id = ++this.nextId;
    const msg: Record<string, unknown> = { id, method, params };
    if (sessionId) msg.sessionId = sessionId;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`${method}: no answer from Chrome within ${timeoutMs / 1000} s${this.tail()}`));
      }, timeoutMs);
      this.pending.set(id, { resolve, reject, method, timer });
      this.ws.send(JSON.stringify(msg));
    });
  }

  once(method: string, sessionId: string | undefined, timeoutMs: number, what: string): Promise<any> {
    if (this.dead) return Promise.reject(this.dead);
    return new Promise((resolve, reject) => {
      const w: Waiter = {
        method, sessionId,
        resolve: (m) => { clearTimeout(t); resolve(m); },
        reject: (e) => { clearTimeout(t); reject(e); },
      };
      const t = setTimeout(() => {
        const i = this.waiters.indexOf(w);
        if (i >= 0) this.waiters.splice(i, 1);
        reject(new Error(`${what}: not loaded within ${timeoutMs / 1000} s${this.tail()}`));
      }, timeoutMs);
      this.waiters.push(w);
    });
  }

  on(l: (m: any) => void) { this.listeners.push(l); }

  async page(width: number, height: number, scale = 1): Promise<Page> {
    const { targetId } = await this.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await this.send('Target.attachToTarget', { targetId, flatten: true });
    const p = new Page(this, sessionId);
    await Promise.all([
      this.send('Page.enable', {}, sessionId),
      this.send('Network.enable', {}, sessionId),
      this.send('Runtime.enable', {}, sessionId),
    ]);
    await p.size(width, height, scale);
    return p;
  }

  async close() {
    try { this.ws.close(); } catch {}
    if (this.proc.exitCode === null) this.proc.kill();
    await Promise.race([this.proc.exited, Bun.sleep(5000)]);
    await cleanProfileAsync(this.userDir);
  }
}

function cleanProfile(dir: string) { try { rmSync(dir, { recursive: true, force: true }); } catch {} }
async function cleanProfileAsync(dir: string) {
  // Windows keeps the profile's files locked for a moment after Chrome exits.
  for (let i = 0; i < 40; i++) {
    try { rmSync(dir, { recursive: true, force: true }); return; } catch { await Bun.sleep(100); }
  }
}

class Page {
  failures: string[] = [];
  private urls = new Map<string, string>();
  /** Every URL Chrome requested for the page, a redirect's first one too (its request then takes the next URL). */
  private requested = new Set<string>();
  constructor(private chrome: Chrome, private sessionId: string) {
    chrome.on((m) => {
      if (m.sessionId !== sessionId) return;
      if (m.method === 'Network.requestWillBeSent') { this.urls.set(m.params.requestId, m.params.request.url); this.requested.add(m.params.request.url); }
      else if (m.method === 'Network.responseReceived' && m.params.response.status >= 400)
        this.failed(`${m.params.response.status} ${shortUrl(m.params.response.url)}`);
      else if (m.method === 'Network.loadingFailed' && !m.params.canceled)
        this.failed(`${m.params.errorText} ${shortUrl(this.urls.get(m.params.requestId) ?? '')}`);
      else if (m.method === 'Runtime.exceptionThrown')
        this.failed(`script error: ${m.params.exceptionDetails?.exception?.description?.split('\n')[0] ?? m.params.exceptionDetails?.text}`);
    });
  }
  /** A failure, once (decoding a CSS image fetches it again, and a missing one fails again). */
  private failed(f: string) { if (!this.failures.includes(f)) this.failures.push(f); }
  size(width: number, height: number, scale = 1) {
    return this.chrome.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile: false }, this.sessionId);
  }
  async goto(url: string) {
    this.failures = [];
    this.urls.clear(); this.requested.clear();
    const loaded = this.chrome.once('Page.loadEventFired', this.sessionId, 60_000, shortUrl(url));
    const nav = await this.chrome.send('Page.navigate', { url }, this.sessionId);
    if (nav.errorText) throw new Error(`${shortUrl(url)}: ${nav.errorText}`);
    await loaded;
    // Fonts and two frames, so what the page shows is laid out and its images requested; then every image decoded
    // (a failure is reported, not hidden), then two frames: what the screenshot takes is what was laid out. Images
    // are <img>, SVG <image> and those CSS draws (a background, a mask, a border, a list marker, generated content,
    // on an element or its ::before and ::after): a broken one there loads fine and then draws nothing. Only what is
    // drawn counts: an image on a visible element with a box, or on a ::before or ::after that exists (a
    // display:contents element's too, which has no box of its own). A file there is decoded when Chrome requested
    // it for this page (decoding waits for a request still loading): it doesn't request an image-set() candidate it
    // didn't pick, and a url(#id) names an element of the page (an SVG mask), not a file. An inline data: image
    // isn't requested when broken, so it counts outside an image-set(), of whose candidates Chrome draws one
    // without saying which.
    await this.eval(`document.fonts.ready.then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))`);
    const requested = JSON.stringify([...this.requested]);
    const undecoded = await this.eval<string[]>(`Promise.resolve()
      .then(() => {
        const urls = new Set();
        for (const i of document.querySelectorAll('image')) if (i.href.baseVal) urls.add(new URL(i.href.baseVal, document.baseURI).href);
        const fetched = new Set(${requested});
        fetched.delete(location.href.split('#')[0]); // (the page itself: a url(#id) names one of its elements)
        const shown = (e) => { for (; e; e = e.parentElement) if (getComputedStyle(e).display === 'none') return false; return true; };
        for (const el of document.querySelectorAll('*')) {
          const boxed = el.getClientRects().length > 0;
          const contents = !boxed && getComputedStyle(el).display === 'contents' && shown(el.parentElement);
          for (const pseudo of [null, '::before', '::after']) {
            const cs = getComputedStyle(el, pseudo);
            const drawn = pseudo ? (boxed || contents) && cs.display !== 'none' && !/^(none|normal)$/.test(cs.content) : boxed;
            if (!drawn || cs.visibility !== 'visible') continue;
            for (const prop of ['background-image', 'mask-image', '-webkit-mask-image', 'border-image-source', 'list-style-image', 'content']) {
              const v = cs.getPropertyValue(prop);
              for (const m of v.matchAll(/url\\("((?:[^"\\\\]|\\\\.)*)"\\)/g)) {
                const u = new URL(m[1].replace(/\\\\(.)/g, '$1'), document.baseURI).href;
                if (u.startsWith('data:')) { if (!/image-set\\(/.test(v)) urls.add(u); }
                else if (fetched.has(u.split('#')[0])) urls.add(u.split('#')[0]);
              }
            }
          }
        }
        const decode = (i, u) => i.decode().then(() => '', () => u);
        return Promise.all([
          ...Array.from(document.images, (i) => decode(i, i.currentSrc || i.src)),
          ...Array.from(urls, (u) => { const i = new Image(); i.src = u; return decode(i, u); }),
        ]);
      })
      .then((bad) => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r([...new Set(bad.filter(Boolean))])))))`);
    for (const u of undecoded) this.failed(`image didn't decode: ${shortUrl(u)}`);
  }
  async eval<T = any>(expression: string): Promise<T> {
    const r = await this.chrome.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, this.sessionId);
    if (r.exceptionDetails) throw new Error(`page script: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`);
    return r.result.value as T;
  }
  async shot(file: string, width: number, height: number, format: 'png' | 'jpeg' = 'png', quality = 90) {
    const r = await this.chrome.send('Page.captureScreenshot', {
      format, ...(format === 'jpeg' ? { quality } : {}), clip: { x: 0, y: 0, width, height, scale: 1 }, captureBeyondViewport: true,
    }, this.sessionId, 120_000);
    mkdirSync(path.dirname(file), { recursive: true });
    writeNew(file, Buffer.from(r.data, 'base64'));
  }
}

function shortUrl(u: string): string {
  if (u.startsWith('data:')) return u.length > 48 ? u.slice(0, 45) + '...' : u; // (an inline image, maybe megabytes)
  try {
    const x = new URL(u);
    const p = decodeURIComponent(x.pathname);
    return p.startsWith('/__file/') ? files.get(p.slice(8)) ?? p : p.startsWith('/__page/') ? `(${p.slice(8)})` : x.host.startsWith('127.0.0.1') ? p.slice(1) : u;
  } catch { return u; }
}

// ---------------------------------------------------------------------------------------------------------------
// The local server: the folder at /, any other file the command was given at /__file/<n>, generated pages at /__page/

const files = new Map<string, string>();
const pages = new Map<string, string>();
function fileUrl(abs: string): string {
  if (inside(ROOT, abs)) return '/' + path.relative(ROOT, abs).split(path.sep).map(encodeURIComponent).join('/');
  const key = String(files.size);
  files.set(key, abs);
  return `/__file/${key}`;
}
let server: ReturnType<typeof Bun.serve> | undefined;
function serve(): string {
  server ??= Bun.serve({
    hostname: '127.0.0.1',
    port: 0,
    fetch(req) {
      let p: string;
      try { p = decodeURIComponent(new URL(req.url).pathname); } catch { return new Response('bad path', { status: 400 }); }
      if (p === '/favicon.ico') return new Response(null, { status: 204 });
      if (p.startsWith('/__page/')) {
        const html = pages.get(p.slice(8));
        return html ? new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8' } }) : new Response('no page', { status: 404 });
      }
      const abs = p.startsWith('/__file/') ? files.get(p.slice(8)) : path.resolve(ROOT, '.' + p);
      if (!abs || (!p.startsWith('/__file/') && !inside(ROOT, abs))) return new Response('outside the folder', { status: 403 });
      if (!existsSync(abs) || !statSync(abs).isFile()) return new Response('not found', { status: 404 });
      return new Response(Bun.file(abs));
    },
  });
  return `http://127.0.0.1:${server.port}`;
}

/** Runs a mode's browser work, and always stops Chrome and the server, however it ends. */
async function withChrome<T>(work: (chrome: Chrome, base: string) => Promise<T>): Promise<T> {
  const base = serve();
  try {
    const chrome = await Chrome.launch();
    try { return await work(chrome, base); }
    finally { await chrome.close(); }
  } finally { server?.stop(true); server = undefined; } // (a running server would keep the process alive)
}

// ---------------------------------------------------------------------------------------------------------------
// Helpers

const mb = (n: number) => `${(n / 1024 / 1024).toFixed(2)} MB`;
const kb = (n: number) => (n < 1024 * 1024 ? `${Math.round(n / 1024)} KB` : mb(n));
function sizeOpt(s: string): [number, number] {
  const m = /^(\d+)x(\d+)$/.exec(s);
  if (!m) fail(`--size ${s}: use WIDTHxHEIGHT, e.g. 1280x720`);
  return [+m[1], +m[2]];
}
function readText(file: string): string { return readFileSync(file, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n'); }
/** A file written whole, as a new file beside it renamed over it (as subtitles.ts writes): another name of the old
 *  file (a hard link: a thumbnail linked to an image kept elsewhere) keeps its bytes, never the new ones. The name
 *  beside it is removed first and made new (wx), so one left there, a hard link too, is never written through. */
function writeNew(file: string, data: string | Uint8Array) {
  const tmp = path.join(path.dirname(file), `.${path.basename(file)}.${process.pid}.tmp`);
  try {
    rmSync(tmp, { force: true });
    writeFileSync(tmp, data, { flag: 'wx' });
    renameSync(tmp, file);
  } catch (e) {
    try { rmSync(tmp, { force: true }); } catch {}
    throw e;
  }
}
function chars(s: string): number { return [...s].length; }
function esc(s: string): string { return s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!)); }
function clock(sec: number): string {
  const s = Math.round(sec), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}` : `${m}:${String(r).padStart(2, '0')}`;
}
/** Seconds from "m:ss", "h:mm:ss" or a plain number; undefined for anything else, "0:99" included. */
function parseClock(s: string): number | undefined {
  const m = /^(?:(\d+):)?(\d{1,2}):(\d{2})$/.exec(s.trim());
  if (m) {
    if (+m[3] > 59 || (m[1] !== undefined && +m[2] > 59)) return undefined;
    return (m[1] ? +m[1] * 3600 : 0) + +m[2] * 60 + +m[3];
  }
  return /^\d+(\.\d+)?$/.test(s.trim()) ? +s : undefined;
}
const IMAGE = /\.(png|jpe?g|webp|gif)$/i;
function thumbnailsIn(dir: string): string[] {
  return readdirSync(dir).filter((f) => /^thumbnail[-_ ]?\d+\.(png|jpe?g|webp|gif)$/i.test(f))
    .sort((a, b) => +(/\d+/.exec(a)![0]) - +(/\d+/.exec(b)![0]))
    .map((f) => path.join(dir, f));
}

/** An image's format and size from its header, without decoding it (what check falls back to without Chrome). */
function imageHeader(file: string): { kind: string; w?: number; h?: number } {
  const b = readFileSync(file);
  // (the format from its signature, the size only when the header is all there: a cut-off file is still that
  // format, and fails as one that doesn't decode)
  if (b.length >= 8 && b[0] === 0x89 && b.toString('latin1', 1, 4) === 'PNG') return b.length > 24 ? { kind: 'PNG', w: b.readUInt32BE(16), h: b.readUInt32BE(20) } : { kind: 'PNG' };
  if (b.length >= 6 && b.toString('latin1', 0, 3) === 'GIF') return b.length > 10 ? { kind: 'GIF', w: b.readUInt16LE(6), h: b.readUInt16LE(8) } : { kind: 'GIF' };
  if (b.length > 30 && b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') {
    const f = b.toString('latin1', 12, 16);
    if (f === 'VP8X') return { kind: 'WebP', w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
    if (f === 'VP8 ') return { kind: 'WebP', w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
    if (f === 'VP8L') { const v = b.readUInt32LE(21); return { kind: 'WebP', w: 1 + (v & 0x3fff), h: 1 + ((v >> 14) & 0x3fff) }; }
    return { kind: 'WebP' };
  }
  if (b.length > 4 && b[0] === 0xff && b[1] === 0xd8) {
    for (let i = 2; i + 9 < b.length;) {
      if (b[i] !== 0xff) { i++; continue; }
      const marker = b[i + 1];
      if (marker === 0xff) { i++; continue; } // a fill byte before the marker
      if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd9)) { i += 2; continue; } // markers without a length
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return { kind: 'JPEG', h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) };
      i += 2 + b.readUInt16BE(i + 2);
    }
    return { kind: 'JPEG' };
  }
  return { kind: '' };
}

/** The package folder, the video and its project (in an audara project) and where previews go. The project is
 *  where the video was found, not above the package folder: that can be anywhere with --video. */
function locate(): { dir: string; video?: string; proj?: string; outDir: string } {
  const video = opt('video');
  // (a mistyped folder fails here, rather than the check quietly reading the folder above it)
  for (const p of positional) if (!existsSync(p)) fail(`${p}: no such folder or file`);
  const dirArg = positional.find((p) => statSync(p).isDirectory());
  if (video) {
    const vdir = path.join(ROOT, 'videos', video);
    if (!existsSync(path.join(vdir, 'video.json'))) fail(`--video ${video}: no videos/${video}/video.json in ${ROOT}`);
    return { dir: dirArg ? path.resolve(dirArg) : path.join(vdir, 'youtube'), video, proj: ROOT, outDir: path.resolve(opt('out', path.join(ROOT, 'out', video, 'youtube'))!) };
  }
  const first = dirArg ?? positional[0];
  const dir = first ? (existsSync(first) && statSync(first).isDirectory() ? path.resolve(first) : path.dirname(path.resolve(first))) : ROOT;
  // videos/<video>/youtube/ given as a path: the same as --video (and videos/<video>/youtube/<code>/, a language's)
  const m = /[\\/]videos[\\/]([^\\/]+)[\\/]youtube$/.exec(dir);
  if (m && existsSync(path.join(dir, '..', 'video.json'))) {
    const proj = path.resolve(dir, '..', '..', '..');
    return { dir, video: m[1], proj, outDir: path.resolve(opt('out', path.join(proj, 'out', m[1], 'youtube'))!) };
  }
  const ml = /[\\/]videos[\\/]([^\\/]+)[\\/]youtube[\\/][^\\/]+$/.exec(dir);
  if (ml && existsSync(path.join(dir, '..', '..', 'video.json'))) {
    const proj = path.resolve(dir, '..', '..', '..', '..');
    return { dir, video: ml[1], proj, outDir: path.resolve(opt('out', path.join(proj, 'out', ml[1], 'youtube'))!) };
  }
  return { dir, outDir: path.resolve(opt('out', path.join(dir, 'preview'))!) };
}

/** The video's length in seconds: --duration, else its final render, else where the render will end it. */
async function videoLength(dir: string, video?: string, proj?: string): Promise<{ seconds?: number; from: string }> {
  const given = opt('duration');
  if (given) {
    const s = parseClock(given);
    if (s === undefined) fail(`--duration ${given}: use seconds (265.9) or m:ss (4:26)`);
    return { seconds: s, from: '--duration' };
  }
  const probe = (file: string) => {
    try {
      const r = Bun.spawnSync(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]);
      const s = parseFloat(r.stdout.toString());
      return r.exitCode === 0 && s > 0 ? s : undefined;
    } catch { return undefined; } // no ffprobe
  };
  if (video && proj) {
    const vdir = path.join(proj, 'videos', video);
    // the final render first: it is what gets uploaded
    const render = path.join(proj, 'out', video, `${video}.mp4`);
    if (existsSync(render)) { const s = probe(render); if (s) return { seconds: s, from: `out/${video}/${video}.mp4` }; }
    // then where the render will end it (soundtrack's heard.ts: the length as the engine resolves it, video.json's
    // duration, the end of its last audio segment, data/audio.json's duration, the single audio file's own length,
    // in the whole frames render.ts makes of it at video.json's fps: 4.015 s at 30 fps ends at 4.000 s)
    if (existsSync(path.join(vdir, 'video.json'))) {
      const e = (await heard()).renderedLength(vdir);
      if (e.seconds) return { seconds: e.seconds, from: `${e.from} (a render, once there, is read instead)` };
    }
  }
  const media = existsSync(dir) ? readdirSync(dir).find((f) => /\.(mp4|mov|mkv|webm)$/i.test(f)) : undefined;
  if (media) { const s = probe(path.join(dir, media)); if (s) return { seconds: s, from: media }; }
  return { from: 'unknown (pass --duration)' };
}

// ---------------------------------------------------------------------------------------------------------------
// shoot

type TextBlock = { text: string; size: number; x: number; y: number; w: number; h: number; family: string; fellBack: boolean; missing: string };

const MEASURE_TEXT = `(() => {
  // Each element's own text, with its type size after any transform, whether its typeface drew it, and which of
  // its characters the typeface lacks (drawn by a fallback). Boxes are layout boxes: strokes and shadows go past.
  const c = document.createElement('canvas').getContext('2d');
  const blocks = new Map();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const text = n.textContent.replace(/\\s+/g, ' ').trim();
    if (!text) continue;
    const el = n.parentElement, cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || el.closest('[hidden]')) continue;
    let op = 1; for (let e = el; e; e = e.parentElement) op *= +getComputedStyle(e).opacity;
    if (op < 0.05) continue;
    const range = document.createRange(); range.selectNodeContents(n);
    const r = range.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    let b = blocks.get(el);
    if (!b) {
      const scale = el.offsetWidth ? el.getBoundingClientRect().width / el.offsetWidth : 1;
      const family = cs.fontFamily.split(',')[0].replace(/["']/g, '').trim();
      b = { text: '', size: parseFloat(cs.fontSize) * scale, x1: 1e9, y1: 1e9, x2: -1e9, y2: -1e9, family, font: cs.fontStyle + ' ' + cs.fontWeight };
      blocks.set(el, b);
    }
    b.text += (b.text ? ' ' : '') + text;
    b.x1 = Math.min(b.x1, r.left); b.y1 = Math.min(b.y1, r.top); b.x2 = Math.max(b.x2, r.right); b.y2 = Math.max(b.y2, r.bottom);
  }
  const generic = /^(serif|sans-serif|monospace|cursive|fantasy|system-ui|ui-[a-z-]+)$/i;
  // A face that lacks a character draws it in the next one: measured against two generic faces, the width then
  // equals each generic's own, and so do the pixels. (Widths alone aren't enough: every Chinese, Japanese and Korean
  // face draws its characters a square wide, so a face that has them measures as the fallback does.)
  const ink = (f, s) => {
    const k = document.createElement('canvas').getContext('2d');
    k.font = f; const w = Math.min(4000, Math.ceil(k.measureText(s).width) + 8);
    k.canvas.width = w; k.canvas.height = 160; k.font = f; k.textBaseline = 'alphabetic'; k.fillText(s, 4, 118);
    const d = k.getImageData(0, 0, w, 160).data; let h = 0;
    for (let i = 3; i < d.length; i += 4) h = (h * 31 + d[i]) | 0;
    return h;
  };
  const lacks = (font, family, s) => {
    const w = (f) => { c.font = font + ' 100px ' + f; return c.measureText(s).width; };
    if (w('"' + family + '", monospace') !== w('monospace') || w('"' + family + '", serif') !== w('serif')) return false;
    return ink(font + ' 100px "' + family + '", monospace', s) === ink(font + ' 100px monospace', s)
      && ink(font + ' 100px "' + family + '", serif', s) === ink(font + ' 100px serif', s);
  };
  const failed = Array.from(document.fonts).filter((f) => f.status === 'error').map((f) => f.family.replace(/["']/g, ''));
  return { failed, blocks: Array.from(blocks.values(), (b) => {
    const isGeneric = generic.test(b.family);
    const fellBack = !isGeneric && lacks(b.font, b.family, b.text);
    const missing = isGeneric || fellBack ? '' : [...new Set(b.text.replace(/\\s/g, ''))].filter((ch) => lacks(b.font, b.family, ch)).join('');
    return { text: b.text, size: b.size, x: b.x1, y: b.y1, w: b.x2 - b.x1, h: b.y2 - b.y1, family: b.family, fellBack, missing };
  }) };
})()`;

async function shoot() {
  if (!positional.length) fail('shoot needs at least one HTML page: bun <skill>/scripts/youtube.ts shoot videos/<video>/youtube/thumbnail-1.html');
  const [W, H] = sizeOpt(opt('size', '1280x720')!);
  const scale = +opt('scale', '1')!;
  if (!(scale >= 0.5 && scale <= 4)) fail(`--scale ${opt('scale')}: use a number from 0.5 to 4`);
  const jpg = opts.has('jpg') ? +opt('jpg')! : 0;
  if (jpg && !(jpg >= 1 && jpg <= 100)) fail(`--jpg ${jpg}: a quality from 1 to 100`);
  const ext = jpg ? '.jpg' : '.png';
  const out = opt('out');
  const sources = positional.map((p) => path.resolve(p));
  for (const s of sources) {
    if (!/\.html?$/i.test(s)) fail(`${s}: shoot takes HTML pages (.html), so the image written beside it can't replace a source`);
    if (!existsSync(s)) fail(`${s}: no such page`);
    if (!inside(ROOT, s)) fail(`${s} is outside the folder this runs in (${ROOT}): run it from the project folder, or pass --root`);
  }
  const outIsFile = out !== undefined && /\.(png|jpe?g)$/i.test(out);
  if (outIsFile && sources.length > 1) fail('--out names one file, but there are several pages: give a folder');
  if (outIsFile && /\.jpe?g$/i.test(out!) !== Boolean(jpg)) fail(`--out ${out}: its extension doesn't match the format (${jpg ? 'JPEG with --jpg' : 'PNG without --jpg'})`);
  const dests = sources.map((src) => out ? (outIsFile ? path.resolve(out) : path.join(path.resolve(out), path.basename(src).replace(/\.html?$/i, ext))) : src.replace(/\.html?$/i, ext));
  // (two pages with one name, into one folder, would overwrite each other: refused before anything is drawn. Told by
  // what each place is; where that can't be told, one: Windows and macOS don't tell A.png from a.png, Linux does)
  const same = (a: string, b: string) => samePlaceAs(a, b) !== false;
  const clash = dests.filter((d, i) => dests.findIndex((e) => same(e, d)) !== i);
  if (clash.length) fail(`two pages would write the same image (${[...new Set(clash)].map((d) => path.relative(ROOT, d)).join(', ')}): rename one, or shoot them into separate folders`);
  // errors: the image isn't what the page asked for (a file missing, a face not drawing); notes: advice
  let errors = 0, notes = 0;
  await withChrome(async (chrome, base) => {
    const page = await chrome.page(W, H, scale);
    for (const [i, src] of sources.entries()) {
      const dest = dests[i];
      await page.goto(base + fileUrl(src));
      const { failed, blocks } = await page.eval<{ failed: string[]; blocks: TextBlock[] }>(MEASURE_TEXT);
      await page.shot(dest, W, H, jpg ? 'jpeg' : 'png', jpg || 90);
      const bytes = statSync(dest).size;
      console.log(`${path.relative(ROOT, dest)}: ${Math.round(W * scale)}x${Math.round(H * scale)}, ${kb(bytes)}${bytes > MOBILE_UPLOAD_BYTES ? `  (over 2 MB: the YouTube app can't upload it, Studio on a computer can; --jpg 90 makes it smaller)` : ''}`);
      const k = SMALLEST / W;
      for (const b of blocks) {
        const small = b.size * k;
        const corner = b.x + b.w > W * BADGE_CORNER.x && b.y + b.h > H * BADGE_CORNER.y;
        const wrong = [
          b.fellBack ? `looks drawn by a fallback face, not "${b.family}"` : '',
          b.missing ? `"${b.family}" seems to lack ${[...b.missing].map((ch) => `"${ch}"`).join(' ')} (drawn by a fallback face: look)` : '',
        ].filter(Boolean);
        const advice = [
          small < SMALLEST_READABLE ? `under ${SMALLEST_READABLE} px at ${SMALLEST} wide: likely too small to read there` : '',
          corner ? 'its box enters the duration badge\'s corner (see the preview)' : '',
        ].filter(Boolean);
        errors += wrong.length; notes += advice.length;
        const flags = [...wrong, ...advice];
        const text = b.text.length > 48 ? b.text.slice(0, 45) + '...' : b.text;
        console.log(`  text "${text}": ${Math.round(b.size)} px type, ${small.toFixed(1)} px at ${SMALLEST} wide, ${b.family}${flags.length ? `  <- ${flags.join('; ')}` : ''}`);
      }
      if (!blocks.length) console.log('  no live text (words inside images or canvases aren\'t measured: look at them)');
      for (const f of failed) { errors++; console.log(`  font "${f}" failed to load (check its url() path)`); }
      for (const f of page.failures) { errors++; console.log(`  failed: ${f}`); }
    }
  });
  if (errors) console.log(`${errors} problem line(s) above: the image isn't what the page asks for (it was written anyway). Exit 1.`);
  else if (notes) console.log(`${notes} note(s) above to look at in the preview.`);
  if (errors) process.exit(1);
}

// ---------------------------------------------------------------------------------------------------------------
// preview

const THEMES = {
  dark: { bg: '#0f0f0f', text: '#f1f1f1', meta: '#aaaaaa', card: '#272727', bar: '#3f3f3f' },
  light: { bg: '#ffffff', text: '#0f0f0f', meta: '#606060', card: '#f2f2f2', bar: '#dcdcdc' },
} as const;
type Theme = keyof typeof THEMES;
const WORDS = {
  en: { views: '12K views', age: '2 days ago', option: 'Option', home: 'Home', upnext: 'Up next', phone: 'Phone', search: 'Search', classic: 'classic', playlist: 'Playlist' },
  pt: { views: '12 mil visualizações', age: 'há 2 dias', option: 'Opção', home: 'Início', upnext: 'A seguir', phone: 'Celular', search: 'Busca', classic: 'clássico', playlist: 'Playlist' },
  es: { views: '12 k visualizaciones', age: 'hace 2 días', option: 'Opción', home: 'Inicio', upnext: 'A continuación', phone: 'Teléfono', search: 'Búsqueda', classic: 'clásico', playlist: 'Lista' },
};
type Lang = keyof typeof WORDS;

type Other = { src?: string; title?: string; channel?: string; views?: string; duration?: string };

/** The other videos for the feeds, from a folder of images (and its niche.json). */
function nicheFolder(dirOpt?: string): { others: Other[]; note: string } {
  if (!dirOpt) return { others: [], note: 'no --niche: the other videos are placeholders, so this shows legibility and the title\'s fit, not how the options stand out' };
  const dir = path.resolve(dirOpt);
  if (!existsSync(dir)) fail(`--niche ${dirOpt}: no such folder`);
  const meta = path.join(dir, 'niche.json');
  let others: Other[] = [];
  if (existsSync(meta)) {
    let list: any;
    try { list = JSON.parse(readText(meta)); } catch (e) { fail(`${meta}: not valid JSON (${(e as Error).message})`); }
    if (!Array.isArray(list)) fail(`${meta}: expected a list of {"file", "title", "channel", "views", "duration"}`);
    others = list.filter((o: any) => o?.file && existsSync(path.join(dir, o.file)))
      .map((o: any) => ({ src: fileUrl(path.join(dir, o.file)), title: o.title, channel: o.channel, views: o.views, duration: o.duration }));
  } else {
    others = readdirSync(dir).filter((f) => IMAGE.test(f)).sort().map((f) => ({ src: fileUrl(path.join(dir, f)) }));
  }
  if (!others.length) fail(`--niche ${dirOpt}: no images there`);
  const titled = others.every((o) => o.title);
  return { others, note: titled ? `${others.length} other videos from ${path.relative(ROOT, dir) || '.'}` : `${others.length} other videos without titles (no niche.json): their title lines are grey bars, so the comparison favours yours` };
}

// (single quotes only: it goes inside style="..." attributes)
const FONT_UI = `Roboto, Arial, 'Helvetica Neue', sans-serif`;

function thumbHtml(src: string | undefined, w: number, duration: string, radius: number, theme: Theme): string {
  const h = Math.round(w * 9 / 16);
  const t = THEMES[theme];
  const img = src ? `<img src="${src}" style="width:${w}px;height:${h}px;object-fit:cover;display:block;border-radius:${radius}px">`
    : `<div style="width:${w}px;height:${h}px;border-radius:${radius}px;background:linear-gradient(135deg,${t.card},${t.bar})"></div>`;
  // YouTube's badge: 12 px medium white on 80% black, about 8 px from the corner (4 in the smallest places).
  const inset = w >= 200 ? 8 : 4, lh = w >= 200 ? 20 : 18;
  const badge = duration ? `<span style="position:absolute;right:${inset}px;bottom:${inset}px;background:rgba(0,0,0,.8);color:#fff;font:500 12px/${lh}px ${FONT_UI};padding:0 4px;border-radius:4px">${esc(duration)}</span>` : '';
  return `<div style="position:relative;width:${w}px;height:${h}px;flex:none">${img}${badge}</div>`;
}

function titleHtml(title: string | undefined, size: number, line: number, color: string, bar: string, cls: string, weight = 500, lines = 2): string {
  if (title) return `<div class="${cls}" style="font:${weight} ${size}px/${line}px ${FONT_UI};color:${color};display:-webkit-box;-webkit-line-clamp:${lines};-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere">${esc(title)}</div>`;
  return `<div style="height:${line * 2}px;display:flex;flex-direction:column;gap:${line - size}px;padding-top:4px"><div style="height:${size - 4}px;width:95%;background:${bar};border-radius:3px"></div><div style="height:${size - 4}px;width:60%;background:${bar};border-radius:3px"></div></div>`;
}

function pageHtml(theme: Theme, width: number, body: string): string {
  const t = THEMES[theme];
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    html,body{margin:0;background:${t.bg};color:${t.text};font-family:${FONT_UI}}
    body{width:${width}px;padding:24px;box-sizing:border-box}
    .label{font:500 20px/28px ${FONT_UI};color:${t.text};margin:0 0 4px}
    .label span{color:${t.meta};font-weight:400;font-size:16px;margin-left:10px}
    .sub{font:400 13px/18px ${FONT_UI};color:${t.meta};margin:14px 0 8px}
    .row{display:flex;gap:16px;align-items:flex-start}
    .meta{font:400 14px/20px ${FONT_UI};color:${t.meta}}
    .meta12{font:400 12px/18px ${FONT_UI};color:${t.meta}}
    .avatar{width:36px;height:36px;border-radius:50%;background:${t.bar};flex:none;display:flex;align-items:center;justify-content:center;font:500 15px ${FONT_UI};color:${t.meta}}
    .section{padding:8px 0 22px;border-bottom:1px solid ${t.bar};margin-bottom:18px}
  </style></head><body data-width="${width}">${body}</body></html>`;
}

async function preview() {
  const { dir, video, proj, outDir } = locate();
  const given = positional.filter((p) => IMAGE.test(p)).map((p) => path.resolve(p));
  const thumbs = given.length ? given : existsSync(dir) ? thumbnailsIn(dir) : [];
  if (!thumbs.length) fail(`no thumbnails: put thumbnail-1.png ... in ${path.relative(ROOT, dir) || dir}, or name the images`);
  for (const t of thumbs) if (!existsSync(t)) fail(`${t}: no such image`);
  const titleFile = path.join(dir, 'title.txt');
  const title = opt('title') ?? (existsSync(titleFile) ? readText(titleFile).trim().split('\n')[0] : undefined);
  if (!title) fail(`no title: pass --title "..." or write ${path.relative(ROOT, titleFile)}`);
  const descFile = path.join(dir, 'description.txt');
  const description = existsSync(descFile) ? readText(descFile).trim() : '';
  const channel = opt('channel', 'Channel')!;
  const lang = opt('lang', /[ãõçáéíóúâêô]/i.test(title + description.slice(0, 300)) ? 'pt' : 'en') as Lang;
  if (!WORDS[lang]) fail(`--lang ${lang}: use ${Object.keys(WORDS).join(', ')}`);
  const w = WORDS[lang];
  const len = await videoLength(dir, video, proj);
  const duration = len.seconds ? clock(len.seconds) : '';
  const { others, note } = nicheFolder(opt('niche'));
  const ours = thumbs.map((t) => fileUrl(t));
  let pick = 0;
  const other = (): Other => (others.length ? others[pick++ % others.length] : {});

  // sizes.png: every option at every review width, on both pages (the finished image, scaled down)
  const where = [w.search, w.home, w.upnext, `${w.upnext} (${w.classic})`, w.playlist];
  const sizesBody = (['dark', 'light'] as Theme[]).map((theme) => {
    const t = THEMES[theme];
    const head = `<div class="row" style="margin-bottom:8px"><div style="width:84px;flex:none"></div>
      ${REVIEW_WIDTHS.map((px, i) => `<div class="meta12" style="width:${px}px;flex:none">${esc(where[i])} · ${px}</div>`).join('')}</div>`;
    const rows = ours.map((src, i) => `<div class="row" style="align-items:flex-end;margin-bottom:16px">
      <div style="width:84px;flex:none;font:500 14px ${FONT_UI};color:${t.meta}">${w.option} ${i + 1}</div>
      ${REVIEW_WIDTHS.map((px) => thumbHtml(src, px, duration, px >= 300 ? 12 : 8, theme)).join('')}</div>`).join('');
    return `<div style="background:${t.bg};padding:16px 20px 4px;border-radius:12px">${head}${rows}</div>`;
  }).join('');
  const sizesWidth = 84 + REVIEW_WIDTHS.reduce((a, b) => a + b + 16, 0) + 2 * 24 + 40;
  pages.set('sizes', pageHtml('dark', sizesWidth, `<div style="display:flex;flex-direction:column;gap:16px">${sizesBody}</div>`));

  // feed-<theme>.png: each option in a home row, an up-next column and a phone feed
  const feed = (theme: Theme) => {
    const t = THEMES[theme];
    pick = 0;
    // (another video shows its own duration when niche.json gives it, else no badge)
    const homeCard = (o: Other, cls: string) => `<div style="width:344px;flex:none">${thumbHtml(o.src, 344, o.duration ?? '', 12, theme)}
      <div style="display:flex;gap:12px;margin-top:12px"><div class="avatar">${esc((o.channel ?? '').slice(0, 1).toUpperCase())}</div>
      <div style="flex:1;min-width:0">${titleHtml(o.title, 16, 22, t.text, t.bar, cls)}<div class="meta" style="margin-top:4px">${esc(o.channel ?? '')}</div><div class="meta">${esc(o.views ?? '')}</div></div></div></div>`;
    // (today's up-next column: the title beside the picture, three lines at most)
    const nextItem = (o: Other, cls: string) => `<div style="display:flex;gap:12px;margin-bottom:8px">${thumbHtml(o.src, 250, o.duration ?? '', 8, theme)}
      <div style="width:160px">${titleHtml(o.title, 14, 20, t.text, t.bar, cls, 500, 3)}<div class="meta12" style="margin-top:4px">${esc(o.channel ?? '')}</div><div class="meta12">${esc(o.views ?? '')}</div></div></div>`;
    const phoneItem = (o: Other, cls: string) => `<div style="width:390px;margin-bottom:14px">${thumbHtml(o.src, 390, o.duration ?? '', 0, theme)}
      <div style="display:flex;gap:12px;padding:10px 12px 0"><div class="avatar">${esc((o.channel ?? '').slice(0, 1).toUpperCase())}</div>
      <div style="flex:1;min-width:0">${titleHtml(o.title, 14, 20, t.text, t.bar, cls)}<div class="meta12" style="margin-top:2px">${esc([o.channel, o.views].filter(Boolean).join(' · '))}</div></div></div></div>`;
    // (ours shows no view count: an invented one reads as real data; the other videos keep theirs)
    const me: Other = { title, channel, duration };
    const sections = ours.map((src, i) => {
      pick = 0; // every option meets the same videos, in the same places
      const mine = { ...me, src };
      const home = [other(), mine, other()];
      const next = [other(), mine, other(), other()];
      const phone = [mine, other()]; // a phone shows about one and a half videos: the next one is cut off below
      return `<div class="section"><div class="label">${w.option} ${i + 1}</div>
        <div class="row" style="gap:32px">
          <div><div class="sub">${w.home} · 344 px</div><div class="row">${home.map((o) => homeCard(o, o === mine ? 'mine home' : '')).join('')}</div></div>
          <div><div class="sub">${w.upnext} · 250 px</div>${next.map((o) => nextItem(o, o === mine ? 'mine upnext' : '')).join('')}</div>
          <div><div class="sub">${w.phone} · 390 px</div><div style="height:430px;overflow:hidden">${phone.map((o) => phoneItem(o, o === mine ? 'mine phone' : '')).join('')}</div></div>
        </div></div>`;
    }).join('');
    return pageHtml(theme, (3 * 344 + 2 * 16) + 32 + (250 + 12 + 160) + 32 + 390 + 48, sections);
  };
  pages.set('feed-dark', feed('dark'));
  pages.set('feed-light', feed('light'));

  // search.png: a search result on a computer shows the title at 18 px and about the description's first 130
  // characters, cut by YouTube with " ..." (a phone's search shows none of it)
  const flat = description.split('\n').filter((l) => l.trim()).join(' ');
  const SNIPPET = 130;
  const firstLines = chars(flat) > SNIPPET ? [...flat].slice(0, SNIPPET).join('').replace(/\s+\S*$/, '') + ' ...' : flat;
  const t = THEMES.dark;
  const searchRows = ours.map((src, i) => `<div class="section"><div class="label">${w.option} ${i + 1}<span>${w.search} · 500 px</span></div>
    <div class="row" style="margin-top:10px">${thumbHtml(src, 500, duration, 12, 'dark')}
    <div style="width:560px">${titleHtml(title, 18, 26, t.text, t.bar, 'mine search', 400)}
    <div style="height:10px;width:150px;background:${t.bar};border-radius:3px;margin-top:9px"></div>
    <div class="row" style="gap:8px;align-items:center;margin:12px 0"><div class="avatar" style="width:24px;height:24px;font-size:11px">${esc(channel.slice(0, 1).toUpperCase())}</div><span class="meta12">${esc(channel)}</span></div>
    <div class="meta12" style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${esc(firstLines || '(no description.txt yet)')}</div></div></div></div>`).join('');
  pages.set('search', pageHtml('dark', 24 * 2 + 500 + 16 + 560, searchRows));

  const cut = new Map<string, Set<string>>();
  const failures: string[] = [];
  await withChrome(async (chrome, base) => {
    const page = await chrome.page(1600, 900, 1);
    for (const name of ['sizes', 'feed-dark', 'feed-light', 'search']) {
      const width = +(/data-width="(\d+)"/.exec(pages.get(name)!)?.[1] ?? 1600);
      await page.size(width, 900, 1);
      await page.goto(`${base}/__page/${name}`);
      const height = await page.eval<number>('Math.ceil(document.documentElement.scrollHeight)');
      await page.size(width, height, 1);
      // Which places cut the title: a clamped title whose text runs past its two lines.
      for (const where of await page.eval<string[]>(`Array.from(document.querySelectorAll('.mine'), (e) => e.scrollHeight > e.clientHeight + 1 ? e.className.split(' ')[1] : '').filter(Boolean)`))
        (cut.get(where) ?? cut.set(where, new Set()).get(where)!).add(name);
      const file = path.join(outDir, `${name}.png`);
      await page.shot(file, width, height);
      console.log(`${path.relative(ROOT, file) || file}: ${width}x${height}`);
      for (const f of page.failures) if (!failures.includes(f)) failures.push(f);
    }
  });
  for (const f of failures) console.log(`  failed: ${f}`);
  if (failures.length) process.exitCode = 1;
  console.log(`title (${chars(title)} characters): ${cut.size ? `cut short in ${[...cut.keys()].join(', ')} (two lines at most there)` : 'whole everywhere shown'}`);
  console.log(`duration badge: ${duration || 'none'} (${len.from}); ${note}`);
  console.log('titles are set in Roboto where it\'s installed, else Arial, so where a long title breaks can differ from YouTube\'s by a word.');
}

// ---------------------------------------------------------------------------------------------------------------
// niche: other videos for the preview, through YouTube's own endpoints (oEmbed; the Data API with a key)

const YT_API = process.env.YOUTUBE_API_URL || 'https://www.googleapis.com/youtube/v3'; // (another base: a proxy, or the tests' mock)

/** The 11-character id in a YouTube link (watch, youtu.be, shorts, embed, live) or given alone. */
function videoId(s: string): string | undefined {
  const t = s.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(t)) return t;
  try {
    const u = new URL(t);
    if (/(^|\.)youtu\.be$/.test(u.hostname)) return /^\/([A-Za-z0-9_-]{11})/.exec(u.pathname)?.[1];
    if (/(^|\.)youtube(-nocookie)?\.com$/.test(u.hostname)) {
      const v = u.searchParams.get('v');
      if (v && /^[A-Za-z0-9_-]{11}$/.test(v)) return v;
      return /^\/(?:shorts|embed|live|v)\/([A-Za-z0-9_-]{11})/.exec(u.pathname)?.[1];
    }
  } catch {}
  return undefined;
}

/** A channel's @handle or UC... id, from a link or given alone. Handles can hold any letter (@ciência), and
 *  a link may carry them percent-encoded, so the path is decoded first, not matched with \w. */
function channelOf(arg: string): { handle?: string; cid?: string } {
  const decode = (s: string) => { try { return decodeURIComponent(s); } catch { return s; } };
  let parts: string[];
  try { parts = decode(new URL(arg).pathname).split('/').filter(Boolean); }
  catch { parts = decode(arg.trim()).split(/[/?#]/).filter(Boolean); } // (a link without https://, or a bare handle)
  const handle = parts.find((p) => p.startsWith('@') && p.length > 1);
  const cid = parts[0] === 'channel' ? parts[1] : parts.find((p) => /^UC[\w-]{22}$/.test(p));
  return { handle, cid };
}

function isoDuration(iso?: string): string | undefined {
  const m = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(iso ?? '');
  return m ? clock(+(m[1] ?? 0) * 3600 + +(m[2] ?? 0) * 60 + +(m[3] ?? 0)) : undefined;
}

/** A ratio as it reads: 12x, 3.4x, 0.25x. */
function multiple(r: number): number {
  return r >= 10 ? Math.round(r) : r >= 1 ? Math.round(r * 10) / 10 : Math.round(r * 100) / 100;
}

function views(n: number, lang: Lang): string {
  const locale = { en: 'en', pt: 'pt-BR', es: 'es' }[lang];
  const short = new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(n);
  return { en: `${short} views`, pt: `${short} visualizações`, es: `${short} visualizaciones` }[lang];
}

async function getJson(url: string, what: string): Promise<any> {
  let r: Response;
  try { r = await fetch(url, { signal: AbortSignal.timeout(20_000) }); }
  catch (e) { throw new Error(`${what}: no answer (${(e as Error).message}); a sandbox may need the network allowed for this command`); }
  const body = await r.text();
  if (!r.ok) {
    let why = body.slice(0, 160);
    try { why = JSON.parse(body).error?.message ?? why; } catch {}
    throw new Error(`${what}: HTTP ${r.status} ${why}`);
  }
  return JSON.parse(body);
}

async function niche() {
  const key = process.env.YOUTUBE_API_KEY;
  const search = opt('search'), channelArg = opt('channel');
  const count = Math.max(1, Math.min(50, Math.round(+opt('n', '20')!) || 20));
  const lang = opt('lang', 'en') as Lang;
  if (!WORDS[lang]) fail(`--lang ${lang}: use ${Object.keys(WORDS).join(', ')}`);
  const ids: string[] = [];
  for (const p of positional) {
    const id = videoId(p);
    if (!id) fail(`${p}: not a YouTube video link or id`);
    ids.push(id);
  }
  if ((search || channelArg) && !key) fail('--search and --channel use the YouTube Data API: set YOUTUBE_API_KEY (a free key from https://console.cloud.google.com with "YouTube Data API v3" enabled; a search costs 100 of the 10,000 daily units). Without one, pass video links: the user\'s, or found with a web search.');
  if (!ids.length && !search && !channelArg) fail('niche needs video links or ids, --search "<words>" or --channel <@handle> (see --help)');
  if (search) {
    const q = new URLSearchParams({ part: 'snippet', type: 'video', maxResults: String(count), q: search, key: key! });
    if (opts.has('lang')) q.set('relevanceLanguage', lang);
    if (opt('region')) q.set('regionCode', opt('region')!);
    for (const it of (await getJson(`${YT_API}/search?${q}`, 'YouTube search')).items ?? []) if (it.id?.videoId) ids.push(it.id.videoId);
  }
  if (channelArg) {
    const { handle, cid } = channelOf(channelArg);
    if (!handle && !cid) fail(`--channel ${channelArg}: give its @handle or its /channel/UC... link`);
    const c = await getJson(`${YT_API}/channels?${new URLSearchParams({ part: 'contentDetails', ...(cid ? { id: cid } : { forHandle: handle! }), key: key! })}`, 'YouTube channel');
    const uploads = c.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
    if (!uploads) fail(`--channel ${channelArg}: YouTube found no such channel`);
    const pl = await getJson(`${YT_API}/playlistItems?${new URLSearchParams({ part: 'contentDetails', playlistId: uploads, maxResults: String(count), key: key! })}`, 'the channel\'s uploads');
    for (const it of pl.items ?? []) if (it.contentDetails?.videoId) ids.push(it.contentDetails.videoId);
  }
  const unique = [...new Set(ids)];
  type Meta = { title?: string; channel?: string; channelId?: string; viewCount?: number; duration?: string; thumb?: string; big?: string; published?: string };
  const metas = new Map<string, Meta>();
  // a channel's size: subscribers (undefined when hidden) and its average views per video over its life
  const channels = new Map<string, { subscribers?: number; average?: number }>();
  if (key) {
    for (let i = 0; i < unique.length; i += 50) {
      const q = new URLSearchParams({ part: 'snippet,statistics,contentDetails', id: unique.slice(i, i + 50).join(','), key });
      for (const v of (await getJson(`${YT_API}/videos?${q}`, 'YouTube videos')).items ?? []) {
        const th = v.snippet?.thumbnails ?? {};
        metas.set(v.id, {
          title: v.snippet?.title, channel: v.snippet?.channelTitle, channelId: v.snippet?.channelId,
          viewCount: v.statistics?.viewCount !== undefined ? +v.statistics.viewCount : undefined,
          duration: isoDuration(v.contentDetails?.duration), thumb: (th.maxres ?? th.medium ?? th.high)?.url,
          big: th.maxres?.url, published: v.snippet?.publishedAt,
        });
      }
    }
    const cids = [...new Set([...metas.values()].map((m) => m.channelId).filter((c): c is string => !!c))];
    for (let i = 0; i < cids.length; i += 50) {
      const q = new URLSearchParams({ part: 'statistics', id: cids.slice(i, i + 50).join(','), key });
      for (const c of (await getJson(`${YT_API}/channels?${q}`, 'YouTube channels')).items ?? []) {
        const s = c.statistics ?? {};
        const subs = !s.hiddenSubscriberCount && s.subscriberCount !== undefined ? +s.subscriberCount : undefined;
        const average = +s.videoCount > 0 && s.viewCount !== undefined ? +s.viewCount / +s.videoCount : undefined;
        channels.set(c.id, { subscribers: subs || undefined, average: average || undefined });
      }
    }
  } else {
    for (const id of unique) {
      try {
        const j = await getJson(`https://www.youtube.com/oembed?${new URLSearchParams({ url: `https://www.youtube.com/watch?v=${id}`, format: 'json' })}`, `oEmbed for ${id}`);
        metas.set(id, { title: j.title, channel: j.author_name, thumb: j.thumbnail_url });
      } catch (e) { console.log(`  ${id}: skipped (${(e as Error).message})`); }
    }
  }
  const video = opt('video');
  const outDir = path.resolve(opt('out', video ? path.join(ROOT, 'out', video, 'youtube', 'niche') : path.join(ROOT, 'niche'))!);
  mkdirSync(outDir, { recursive: true });
  const listFile = path.join(outDir, 'niche.json');
  let list: Record<string, unknown>[] = [];
  if (existsSync(listFile)) {
    try { list = JSON.parse(readText(listFile)); } catch (e) { fail(`${listFile}: not valid JSON (${(e as Error).message})`); }
  }
  const have = new Map(list.filter((o) => typeof o.id === 'string').map((o) => [o.id as string, o]));
  const added: Record<string, unknown>[] = [], updated: Record<string, unknown>[] = [];
  for (const id of unique) {
    const m = metas.get(id);
    if (!m) continue;
    // how it did against its channel: its views as a multiple of the channel's average per video and of its subscribers
    const ch = m.channelId ? channels.get(m.channelId) : undefined;
    const against = m.viewCount === undefined || !ch ? {} : {
      ...(ch.average ? { channelAverage: Math.round(ch.average), vsChannel: multiple(m.viewCount / ch.average) } : {}),
      ...(ch.subscribers ? { subscribers: ch.subscribers, vsSubscribers: multiple(m.viewCount / ch.subscribers) } : {}),
    };
    const fresh: Record<string, unknown> = Object.fromEntries(Object.entries({
      url: `https://www.youtube.com/watch?v=${id}`, title: m.title, channel: m.channel, viewCount: m.viewCount,
      views: m.viewCount !== undefined ? views(m.viewCount, lang) : undefined, duration: m.duration, published: m.published?.slice(0, 10), ...against,
    }).filter(([, v]) => v !== undefined));
    // a video already in the folder takes what this run read (a run with a key after one without adds the numbers;
    // a new reading replaces the old comparison), and keeps its picture when the file is there
    const old = have.get(id);
    if (old && m.viewCount !== undefined) for (const k of ['channelAverage', 'vsChannel', 'subscribers', 'vsSubscribers']) delete old[k];
    if (old && typeof old.file === 'string' && existsSync(path.join(outDir, old.file))) { Object.assign(old, fresh); updated.push(old); continue; }
    // the biggest 16:9 picture there is (a 4:3 one has bars, which the preview's crop removes)
    let file: string | undefined;
    for (const u of new Set([m.big, `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`, `https://i.ytimg.com/vi/${id}/hq720.jpg`, m.thumb, `https://i.ytimg.com/vi/${id}/mqdefault.jpg`])) {
      if (!u) continue;
      try {
        const r = await fetch(u, { signal: AbortSignal.timeout(20_000) });
        if (!r.ok) continue;
        const buf = Buffer.from(await r.arrayBuffer());
        if (buf.length < 2000) continue; // the small grey stand-in YouTube serves for a size a video lacks
        file = `${id}.jpg`;
        writeNew(path.join(outDir, file), buf);
        break;
      } catch {}
    }
    if (!file) { console.log(`  ${id}: no picture could be fetched`); continue; }
    if (old) { Object.assign(old, { file }, fresh); updated.push(old); continue; }
    const entry = { file, id, ...fresh };
    list.push(entry);
    added.push(entry);
  }
  writeNew(listFile, JSON.stringify(list, null, 2) + '\n');
  console.log(`${path.relative(ROOT, listFile) || listFile}: ${added.length} added, ${updated.length} updated, ${list.length} in all${key ? '' : ' (titles and channels from oEmbed; YOUTUBE_API_KEY adds views, lengths and how each did against its channel)'}`);
  const shown = [...added, ...updated];
  const score = (o: Record<string, unknown>) => (o.vsChannel as number | undefined) ?? (o.vsSubscribers as number | undefined) ?? -1;
  const measured = shown.some((o) => score(o) >= 0);
  if (measured) console.log(`  highest first, against their channels: views over the channel's average per video (lifetime views over uploads), then over its subscribers; 2x its average or more: it outran its channel`);
  for (const o of measured ? [...shown].sort((a, b) => score(b) - score(a)) : shown) {
    const vs = [o.vsChannel !== undefined ? `${o.vsChannel}x its average` : '', o.vsSubscribers !== undefined ? `${o.vsSubscribers}x its subscribers` : ''].filter(Boolean).join(', ');
    console.log(`  ${o.id}  ${[(o.views as string) ?? '', vs, (o.published as string) ?? ''].filter(Boolean).join('  ')}  ${o.channel}: ${o.title}`);
  }
  console.log(`preview takes them with --niche ${path.relative(ROOT, outDir) || outDir}. Other people's images, for comparison only: keep them out of the project's assets and out of git.`);
}

// ---------------------------------------------------------------------------------------------------------------
// srt: moved to the soundtrack skill's scripts/subtitles.ts (0.24.0), since subtitles serve every place a video goes.
// This forwards to it, for projects and notes that call it here.

async function srt() {
  const script = path.resolve(import.meta.dir, '..', '..', 'soundtrack', 'scripts', 'subtitles.ts');
  if (!existsSync(script)) fail(`srt moved to the soundtrack skill's scripts/subtitles.ts, which isn't at ${script}: run it from there`);
  // (the video's own subtitles where this command always wrote them, youtube/subtitles.<code>.srt, while
  // languages/<code>/ has none: the same place every run, also after one that removed the file)
  const own = !['--out', '--words', '--help', '-h'].some((a) => rest.includes(a)) ? ['--own-in-youtube'] : [];
  const args = [...rest, ...own, ...(rest.includes('--root') ? [] : ['--root', ROOT])];
  // (said on stderr: stdout is subtitles.ts's alone, the bytes --print gives)
  console.error(`(youtube.ts srt is soundtrack's subtitles.ts now: bun ${path.relative(ROOT, script).replace(/\\/g, '/')} ${[...rest, ...own].join(' ')})`);
  const r = Bun.spawnSync([process.execPath, script, ...args], { stdout: 'inherit', stderr: 'inherit' });
  process.exit(r.exitCode ?? 1);
}

// ---------------------------------------------------------------------------------------------------------------
// where the narration is heard: soundtrack's scripts/heard.ts, beside this skill, the rule its subtitles.ts and
// shorts.ts snap read too (and where the video ends as the render will make it)

const HEARD_TS = path.resolve(import.meta.dir, '..', '..', 'soundtrack', 'scripts', 'heard.ts');
let heardModule: typeof import('../../soundtrack/scripts/heard.ts') | undefined;
async function heard(): Promise<typeof import('../../soundtrack/scripts/heard.ts')> {
  if (!existsSync(HEARD_TS)) fail(`where a video's narration is heard and how long the video is are read by the soundtrack skill's scripts/heard.ts, which isn't at ${HEARD_TS}: install the whole audara-studio plugin, its skills side by side`);
  return heardModule ??= await import(HEARD_TS);
}

// what soundtrack's subtitles.ts, beside heard.ts, writes now for a language of a video (--print: nothing written),
// each asked once. check decides from it alone whether a language's subtitles are current, rather than say again
// what that run writes: its own copy of those rules let spoken cues through, review after review
const SUBTITLES_TS = path.join(path.dirname(HEARD_TS), 'subtitles.ts');
type Printed = { run: string; out?: Buffer; kept?: boolean; none?: boolean; why?: string };
const prints = new Map<string, Promise<Printed>>();
// (as many runs at once as the machine has cores, the rest waiting their turn)
let running = 0;
const waiting: (() => void)[] = [];
async function inTurn<T>(job: () => Promise<T>): Promise<T> {
  if (running >= Math.max(2, os.availableParallelism?.() ?? os.cpus().length)) await new Promise<void>((go) => waiting.push(go));
  running++;
  try { return await job(); } finally { running--; waiting.shift()?.(); }
}
/** soundtrack's subtitles.ts with `args`, as a command to run from anywhere: always with --root and the project's
 *  folder (`proj`), resolved, since the run writes in the folder it runs in, and where check runs can't be compared
 *  with it safely (run from another project, it replaced that one's subtitles; in a folder that minds case, Test and
 *  test compared as one). An argument with anything but plain letters, digits and - _ . / is in single quotes,
 *  which bash, zsh and PowerShell all take as they are ($ never expanded: a project named Test$Cut was read as
 *  Test). One holding a single quote can't be quoted so in all three: the arguments are given as a list then, and
 *  said to be one, not a line to paste. */
function subsCommand(proj: string | undefined, args: string[]): string {
  const all = [...args, ...(proj ? ['--root', path.resolve(proj)] : [])];
  if (all.some((a) => a.includes('\''))) return `soundtrack's subtitles.ts with the arguments ${JSON.stringify(all)} (a list of its arguments, not a line for a shell: one holds a single quote)`;
  return `soundtrack's subtitles.ts ${all.map((a) => (/^[A-Za-z0-9_\-./]+$/.test(a) ? a : `'${a}'`)).join(' ')}`;
}
/** subtitles.ts --video `video` --lang `code` --print in project `proj` (--duration as check was given it): `run`,
 *  the command that writes them, from the same arguments; the bytes it would write (`kept`: exit 4, where its run
 *  keeps a file there unless it holds those bytes); `none`, nothing to write (exit 3); `why`, why it stops (exit 2),
 *  or can't be run. Each asked once, all at the same time (a package of 16 languages waits for one run, not 16).
 *  Stopped only for a translated sentence the video plays in part, asked again with --as-heard: that file was made
 *  so (the run writes none without it), and whether its words say what is heard is a finding of its own with --full
 *  (playedInPart); taken as stopped, no such package passed whole. */
function printedFor(proj: string, video: string, code: string, asHeard = false): Promise<Printed> {
  const k = `${proj}\n${video}\n${code}${asHeard ? '\n--as-heard' : ''}`;
  if (!prints.has(k)) prints.set(k, (async (): Promise<Printed> => {
    const given = ['--video', video, '--lang', code, ...(opt('duration') ? ['--duration', opt('duration')!] : []), ...(asHeard ? ['--as-heard'] : [])];
    const run = subsCommand(proj, given);
    if (!existsSync(SUBTITLES_TS)) return { run, why: `${run} says what it writes, and it isn't at ${SUBTITLES_TS}` };
    let exit: number | null, stdout: Buffer, stderr: string;
    try {
      [exit, stdout, stderr] = await inTurn(async () => {
        const r = Bun.spawn([process.execPath, SUBTITLES_TS, ...given, '--print', '--root', proj], { cwd: proj, stdout: 'pipe', stderr: 'pipe' });
        const [o, e] = await Promise.all([new Response(r.stdout).arrayBuffer().then((b) => Buffer.from(b)), new Response(r.stderr).text()]);
        return [await r.exited, o, e] as const;
      });
    } catch (e) { return { run, why: `${run} couldn't be run (${(e as Error).message})` }; }
    if (exit === 0 || exit === 4) return { run, out: stdout, kept: exit === 4 };
    if (exit === 3) return { run, none: true };
    if (exit === 2 && !asHeard && /--as-heard \(the translation then says what the video plays/.test(stderr)) {
      const again = await printedFor(proj, video, code, true);
      if (!again.why) return again;
    }
    const lines = stderr.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const said = (lines.find((l) => l.startsWith('subtitles: ')) ?? lines.find((l) => /^(error|\w*Error)\b/.test(l)) ?? '').replace(/^subtitles: /, '');
    return { run, why: `${run} stops${said ? ` (${said.length > 400 ? `${said.slice(0, 400)}...` : said})` : ` (exit ${exit})`}` };
  })());
  return prints.get(k)!;
}

/** Whether any of the video's narration is heard in it: a word of data/words.json somewhere the video plays it (its
 *  mix, or the file it was timed on, on the video's clock), before the video's end. One that never plays (a voice
 *  block after the end, between the segments that play the mix) has no subtitles to give. `unsure`: why that can't
 *  be told (heard.ts's ambiguous: the file the words name with no sha256 to tell it by, a file played not there or
 *  not read that could hold one of them, a word with no text). `words`: how many spoken words it has. */
async function narrationHeard(vdir: string, video: string, proj: string): Promise<{ heard: boolean; unsure?: string; words: number }> {
  const wordsFile = path.join(vdir, 'data', 'words.json');
  if (!existsSync(wordsFile)) return { heard: false, words: 0 };
  let doc: any;
  try { doc = JSON.parse(readText(wordsFile)); } catch { return { heard: true, words: 0 }; } // (unreadable: subtitles.ts says why)
  const end = (await videoLength(path.join(vdir, 'youtube'), video, proj)).seconds ?? Infinity;
  const { wordsTiming, mapWords, spoken, wordsFlaw } = await heard();
  // (a word whose text is blank, a timed space, says nothing: heard.ts's spoken)
  const words = (doc?.lines ?? []).flatMap((l: any) => (l?.words ?? []).filter((w: any) => typeof w?.start === 'number' && typeof w?.end === 'number' && spoken(w)));
  const timing = wordsTiming(vdir, doc, end);
  // (a word whose text isn't a string, or whose time isn't a number of seconds, makes the file unreadable, whatever
  // else it holds: heard.ts's wordsFlaw)
  if (timing.ambiguous && (words.length || wordsFlaw(doc))) return { heard: false, unsure: timing.ambiguous, words: words.length };
  const heardHere = end > 0 && mapWords(words as { start: number; end: number }[], timing.pieces).some((w) => w.end > 0 && w.start < end);
  return { heard: heardHere, words: words.length };
}

/** The translated sentences of a language's narration.txt the video plays only part of (some of their original's
 *  words not at all), each time it does, named with what is heard of it: soundtrack's heard.ts pairs them with the
 *  original's and finds where the video plays them, as its subtitles.ts does (which stops there unless --as-heard
 *  says the translation is of what is heard). None when where the narration is heard can't be told, or the
 *  paragraphs aren't one a line (subtitles.ts says why). */
async function playedInPart(vdir: string, video: string, proj: string, narration: string, code: string): Promise<string[]> {
  const wordsFile = path.join(vdir, 'data', 'words.json');
  if (!existsSync(wordsFile) || !existsSync(narration)) return [];
  let doc: any;
  try { doc = JSON.parse(readText(wordsFile)); } catch { return []; }
  const end = (await videoLength(path.join(vdir, 'youtube'), video, proj)).seconds ?? Infinity;
  const H = await heard();
  const timing = H.wordsTiming(vdir, doc, end);
  if (timing.ambiguous) return [];
  // (each line's timed words, as subtitles.ts takes them: a blank one, saying nothing, dropped first, each line kept
  // in its place)
  const lines = (Array.isArray(doc?.lines) ? doc.lines : []).map((l: any) => (Array.isArray(l?.words) ? l.words : [])
    .filter((w: any) => typeof w?.start === 'number' && H.spoken(w)).map((w: any) => ({ w: w.w as string, start: w.start, end: w.end })));
  const paras = H.paragraphsOf(readText(narration));
  if (paras.length !== lines.length) return [];
  const out: string[] = [];
  for (const p of H.sentencePairs(paras, lines, code)) for (const play of H.playsOf(p.ows, timing.pieces, 0, end)) {
    if (!play.missing.length) continue;
    const t0 = Math.min(...play.placed.flatMap((x) => x.words.map((w) => w.start + x.pc.off)));
    out.push(`"${H.joinTimed(p.tw)}" (paragraph ${p.para}) at ${t0.toFixed(2)} s: the video plays "${H.heardOf(p.ows, play.missing)}" of "${H.heardOf(p.ows, [])}"`);
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// check

type Finding = { level: 'ok' | 'note' | 'warn' | 'FAIL'; what: string; msg: string };

/** YouTube's count for the tags field: every character, a comma between tags, and quotes around a tag with a space. */
function tagsLength(tags: string[]): number {
  return tags.reduce((n, t) => n + chars(t) + (/\s/.test(t) ? 2 : 0), 0) + Math.max(0, tags.length - 1);
}

/** The chapter list YouTube reads: the first run of lines starting with a timestamp, when it starts at 0:00.
 *  A timestamp that isn't a time ("0:99", "0:100", "0:10:0", "1:22:33:44") is reported, not read as the time it
 *  would add up to or as a shorter time with the rest in the name: the whole run of digits and colons is the
 *  stamp, and it is one when a part after a colon has two digits (so "16:9" or "1:1" opening a line is none). */
function chapters(desc: string): { list: { t: number; label: string; line: number }[]; stray: number; invalid: string[] } {
  const lines = desc.split('\n');
  const stamp = /^\s*[([]?(\d+(?::\d+)+)(?!\d|:\d)[)\]]?\s*[-–—:|]?\s*(.*)$/;
  const list: { t: number; label: string; line: number }[] = [];
  const invalid: string[] = [];
  let stray = 0;
  for (let i = 0; i < lines.length; i++) {
    const m = stamp.exec(lines[i]);
    if (!m || !/:\d{2}/.test(m[1])) { if (list.length) break; continue; }
    const t = parseClock(m[1]);
    if (t === undefined) { invalid.push(`line ${i + 1}: "${m[1]}" isn't a time`); continue; }
    if (!list.length && t !== 0) { stray++; continue; }
    list.push({ t, label: m[2].trim(), line: i + 1 });
  }
  return { list, stray, invalid };
}

async function check() {
  const { dir, video, proj } = locate();
  if (!existsSync(dir)) fail(`${dir}: no such folder`);
  // with --video and no folder named: the video's package, then each language's
  const folders = [dir];
  if (video && !positional.length && path.basename(dir) === 'youtube') {
    // each language of the YouTube package (youtube/<code>/: its title, description and thumbnails with words),
    // checked with its subtitles and dub from the language's own folder. A language in languages/<code>/ alone was
    // made for another place, or not offered on YouTube yet: the package's check names it, and never asks for it
    for (const c of youtubeLanguages(dir)) folders.push(path.join(dir, c));
  }
  // (what subtitles.ts --print says for each language with its subtitles there, asked of all at once before any
  // folder is checked: one after another, 16 languages took 16 runs' time)
  if (video && proj) {
    const codes = new Set<string>(), vdir = path.join(proj, 'videos', video);
    for (const d of folders) {
      // (as checkFolder tells them: a language's folder, youtube/<code>/; the package's, youtube/ itself)
      if (path.basename(path.dirname(d)) === 'youtube') { if (existsSync(path.join(langAssets(d), `subtitles.${path.basename(d)}.srt`))) codes.add(path.basename(d)); }
      else if (path.basename(d) === 'youtube' && path.dirname(d) === vdir) {
        for (const f of ownSubtitles(vdir).srts) { const m = /^subtitles\.(.+)\.srt$/i.exec(path.basename(f)); if (m) codes.add(m[1]); }
      }
    }
    for (const c of codes) void printedFor(proj, video, c);
  }
  let fails = 0;
  for (const d of folders) {
    if (folders.length > 1) {
      const lang = d === dir ? undefined : langAssets(d);
      console.log(`\n${path.relative(ROOT, d).replace(/\\/g, '/') || d}/${lang && lang !== d ? ` (and ${path.relative(ROOT, lang).replace(/\\/g, '/')}/)` : ''}`);
    }
    fails += await checkFolder(d, video, proj);
  }
  if (folders.length > 1) console.log(fails ? `\n${fails} problem(s) in all.` : `\nNothing YouTube would refuse in the ${folders.length - 1} language folder(s) or the package.`);
  if (fails) process.exit(1);
}

/** A language's own folder, beside its YouTube text in youtube/<code>/: videos/<video>/languages/<code>/, or the
 *  youtube/<code>/ folder itself in a project from before 0.24.0 that keeps its translation there (and none in
 *  languages/<code>/), as soundtrack's subtitles.ts and dub.py resolve it. */
function langAssets(ytLangDir: string): string {
  const code = path.basename(ytLangDir), vdir = path.dirname(path.dirname(ytLangDir));
  const neutral = path.join(vdir, 'languages', code);
  return !existsSync(path.join(neutral, 'narration.txt')) && existsSync(path.join(ytLangDir, 'narration.txt')) ? ytLangDir : neutral;
}

/** Whether a folder's entry is a folder there: a link or junction to one too, followed; one to a folder not there
 *  (moved, or on a drive not plugged in) isn't, and is passed over, not a stop. */
function isFolder(p: string): boolean {
  try { return statSync(p).isDirectory(); } catch { return false; }
}

// (whether two paths are one place is told by where each is, samePlaceAs: its folder by what it is, its entry there
// by name; names not there yet are read as a folder that ignores case may read them, foldName below)
/** Whether two paths are one place, one file by two paths (a linked folder): never two copies, since deleting "the
 *  other" would delete the one there is. Two names of one file (a hard link) are two files here, as everywhere in
 *  these scripts: a file written whole is renamed over one name, and the other keeps its bytes. Told by where each
 *  is (samePlaceAs), never by how the names read; where that can't be told, two: each is checked, and an older copy
 *  among them still named. */
const samePlace = (a: string, b: string) => samePlaceAs(a, b) === true;
/** Whether two paths there are one file read by two paths: one place, or where each really is the same place, a link
 *  to the file followed too (languages/en/subtitles.en.srt a file link to youtube/subtitles.en.srt is one file, never
 *  two copies). Two names of one file (a hard link) stay two, and so do two that can't be told one. */
function oneFile(a: string, b: string): boolean {
  if (samePlace(a, b)) return true;
  try { return samePlaceAs(realPlace(a), realPlace(b)) === true; } catch (e) { if (e instanceof Unread) return false; throw e; }
}
/** The group of paths that may be one file with a path (samePlace or oneFile): where it really is, a link to the file
 *  followed (realPlace), its folder by keyOf; there, the entry it is (entryOf: a name in another case or an 8.3 name
 *  read as the entry it opens), and its name loose (foldName). So one file by two paths shares an entry (a linked
 *  folder, a link to the file, another spelling of its name), and two entries are two groups, never one file here: a
 *  file's two names (a hard link), or two whose names differ only in case where a folder minds it. A path whose entry
 *  can't be told (not there, or a link by another name) is found by its loose name, among all with it. Asked once a
 *  path, for a check (which changes nothing). A path whose place can't be read, or with no file number, is '*', which
 *  may be any. So a path is compared with the few that may be it, never with every other: 150 subtitle files in
 *  youtube/ were compared in pairs, each pair read again, and so were 150 names of one file (hard links), and 150
 *  whose names differ only in case in a folder that minds it, grouped by their loose name. */
type Group = '*' | { entry: string; loose: string };
function groupOf(): (f: string) => Group {
  const seen = new Map<string, Group>();
  return (f) => {
    let g = seen.get(f);
    if (g === undefined) {
      try {
        const r = realPlace(f), dir = path.dirname(r), k = keyOf(dir, true);
        const e = /^[=?]/.test(k) ? null : entryOf(dir, path.basename(r));
        g = /^[=?]/.test(k) ? '*' : typeof e === 'string' ? { entry: `${k}/${e}`, loose: `${k}/${foldName(e)}` } : { entry: '', loose: `${k}/${foldName(path.basename(r))}` };
      } catch (e) { if (!(e instanceof Unread)) throw e; g = '*'; }
      seen.set(f, g);
    }
    return g;
  };
}
/** Paths by their group (groupOf), added to a map given, or a new one: each under its entry, or, that not told, its
 *  loose name alone; and under its loose name among all with it. */
function grouped(fs: string[], group: (f: string) => Group, m = new Map<string, string[]>()): Map<string, string[]> {
  const put = (k: string, f: string) => { const l = m.get(k); if (l) l.push(f); else m.set(k, [f]); };
  for (const f of fs) { const g = group(f); if (g === '*') put('*', f); else { put(g.entry ? `=${g.entry}` : `?${g.loose}`, f); put(`~${g.loose}`, f); } }
  return m;
}
/** Those of grouped paths that may be one file with a path: its entry's, and those with its loose name whose entry
 *  can't be told; its entry not told, all with its loose name; and '*' (or, its own '*', all). */
function mayBe(m: Map<string, string[]>, f: string, group: (f: string) => Group): string[] {
  const g = group(f), at = (k: string) => m.get(k) ?? [];
  if (g === '*') return [...m].filter(([k]) => !k.startsWith('~')).flatMap(([, l]) => l);
  return [...(g.entry ? [...at(`=${g.entry}`), ...at(`?${g.loose}`)] : at(`~${g.loose}`)), ...at('*')];
}

/** A folder or an entry that couldn't be read while proving a file is a video's own, or a walk past its bound: no
 *  proof, so nothing is replaced, removed or called one to delete. Where (past the bound, what led there), and the
 *  error. */
class Unread extends Error {
  constructor(readonly at: string, why: unknown, readonly bound = false) { super(String((why as Error)?.message ?? why).replace(/, \w+ '[^']*'$/, '')); }
}
/** Whether an error says a path isn't there (nor can be: a file where a folder would be), the one error read as
 *  absence, and only where a thing may be missing by design. */
const absent = (e: unknown) => ['ENOENT', 'ENOTDIR'].includes((e as { code?: string })?.code ?? '');
/** What a place there is, to tell two apart: its device and file number, so one folder by two names (a link's, an 8.3
 *  name, another case) is one, and two whose names only fold alike (k and the Kelvin sign K are two folders on
 *  Windows, one name to toLowerCase) are two. Where the file system gives no number, its exact path, so two are kept
 *  apart unless spelled alike. Where a link leads (stat), or, for its entry, the link itself (lstat). undefined when
 *  it isn't there; what can't be read throws Unread. Asked once a path, a run. Names compared as text, folded or not,
 *  prove no two folders one. (A file's two names in one folder are told by name, entryOf: a hard link's are two.) */
const IDS = new Map<string, string | null>();
function idOf(p: string, entry = false): string | undefined {
  const k = `${entry ? 'l' : 's'}${p}`;
  if (!IDS.has(k)) {
    try {
      const st = entry ? lstatSync(p, { bigint: true }) : statSync(p, { bigint: true });
      IDS.set(k, st.ino ? `${st.dev}:${st.ino}` : `=${p}`);
    } catch (e) { if (!absent(e)) throw new Unread(p, e); IDS.set(k, null); }
  }
  return IDS.get(k) ?? undefined;
}
/** The place there nearest to a path (the path, or the deepest folder above it that is there), its idOf, and the
 *  names below it, not there yet. */
function nearest(p: string): { at: string; id: string; names: string[] } {
  let at = path.resolve(p), id = idOf(at);
  const names: string[] = [];
  while (!id && path.dirname(at) !== at) { names.unshift(path.basename(at)); at = path.dirname(at); id = idOf(at); }
  return { at, id: id ?? '?', names };
}
/** A name not there yet as a file system that ignores case may take it: composed, then in lower, upper and lower
 *  case again (the Kelvin sign as k, dotless i as i, ß as ss), and on Windows without the dots and spaces it drops
 *  from a name's end. Wider than any file system's own, so a name it may take for another counts as that one; and so
 *  on every system, since whether a folder minds case can't be told from the system (a Mac's volume, a Windows
 *  folder, may or may not). For names, never to tell two paths there apart: idOf does that. */
const foldName = (n: string) => {
  const f = n.normalize('NFC').toLowerCase().toUpperCase().toLowerCase();
  return process.platform === 'win32' ? f.replace(/[. ]+$/, '') : f;
};
/** A folder's names, read once a run by what the folder is (idOf): asked of a folder again (another name in it, one
 *  more link to it), the same list, never read again (a run writes only once it has asked). What can't be read
 *  throws Unread. */
const LISTS = new Map<string, Set<string>>();
function listOf(dir: string): Set<string> {
  const id = idOf(dir) ?? `=${dir}`;
  let l = LISTS.get(id);
  if (!l) { try { l = new Set(readdirSync(dir)); } catch (e) { throw new Unread(dir, e); } LISTS.set(id, l); }
  return l;
}
/** Which entry of a folder there a name is, told by name: the name, listed; else the one listed in another case
 *  that the name opens (both one entry, by idOf: a folder that ignores case); else, for another name the file system
 *  gives an entry (an 8.3 name), the entry it opens by that name. null when the folder has no entry by that name;
 *  undefined when it has, but which can't be told (a link by another name). Never by what the entry holds alone: a
 *  file's two names (a hard link) are two entries. What can't be read throws Unread. */
function entryOf(dir: string, n: string): string | null | undefined {
  const p = path.join(dir, n);
  let link: boolean;
  try { link = lstatSync(p).isSymbolicLink(); } catch (e) { if (absent(e)) return null; throw new Unread(p, e); }
  const listed = listOf(dir);
  if (listed.has(n)) return n;
  const me = idOf(p, true), cased = [...listed].filter((x) => x.toLowerCase() === n.toLowerCase() && idOf(path.join(dir, x), true) === me);
  if (cased.length === 1) return cased[0];
  if (link || cased.length) return undefined;
  let r: string;
  try { r = path.basename(realpathSync.native(p)); } catch (e) { throw new Unread(p, e); }
  return listed.has(r) ? r : undefined;
}
/** Where a place is, as a key: its nearest place there by idOf, and the names below that as written; or, loose, those
 *  names by foldName (a name not there yet that may become another's is counted the same, so the run refuses rather
 *  than guess). */
const nameKey = (names: string[], loose: boolean) => names.map((n) => (loose ? foldName(n) : n)).join('/');
const keyOf = (p: string, loose = false) => { const n = nearest(p); return `${n.id}|${nameKey(n.names, loose)}`; };
/** The keys a place is found by among others (keyOf): its own, then one for each folder it is in, each with that
 *  folder's path (a prefix of the place's own, as written). A place is in another when one of these is the other's
 *  key: a look-up a folder deep, never a comparison with every other place. */
function keysAbove(p: string, loose = false): [string, string][] {
  const { at, id, names } = nearest(p), out: [string, string][] = [];
  for (let j = names.length; j >= 0; j--) out.push([`${id}|${nameKey(names.slice(0, j), loose)}`, path.join(at, ...names.slice(0, j))]);
  for (let d = at, up = path.dirname(d); up !== d; d = up, up = path.dirname(d)) { const u = idOf(up); if (u) out.push([`${u}|`, up]); }
  return out;
}
/** Whether two paths are one place, where writing or removing either acts on the other: their folders, every link on
 *  them followed (realPlace), told by what they are (keyOf), and their own last names, not followed, told by name (a
 *  file there by another name, a hard link or a link to the file, is a name of its own). In a folder there, by each
 *  name's entry (entryOf): one entry is one place, two are two, and a name not there is another than one that is,
 *  since the file system's own look-up missed it. Names not there yet, below one folder: one when alike, two when
 *  they read differently. true, false, or undefined when it can't be told: names not there yet that differ but that
 *  the file system may take as one (foldName: a letter in another case, which a folder may or may not mind, the long
 *  s for s, the Kelvin sign for K), an entry whose name can't be told, or a place that can't be read. Each place
 *  that asks says which way an untold answer goes, and none takes it for one place to write or remove as its own. */
function samePlaceAs(a: string, b: string): boolean | undefined {
  try {
    const ra = path.resolve(a), rb = path.resolve(b);
    const da = nearest(realPlace(path.dirname(ra))), db = nearest(realPlace(path.dirname(rb)));
    const na = [...da.names, path.basename(ra)], nb = [...db.names, path.basename(rb)];
    if (da.id !== db.id || na.length !== nb.length) return false;
    if (na.every((n, i) => n === nb[i])) return true;
    // (two names in one folder there: each its entry, by name; none there, they are told as names not there yet)
    const ea = da.names.length ? null : entryOf(da.at, na[0]), eb = da.names.length ? null : entryOf(da.at, nb[0]);
    if (ea === undefined || eb === undefined) return undefined;
    if (ea !== null || eb !== null) return ea === eb;
    return nameKey(na, true) === nameKey(nb, true) ? undefined : false;
  } catch (e) {
    if (e instanceof Unread) return undefined;
    throw e;
  }
}
/** The most entries the walk reads, every video's reach together: past it, no proof. */
const WALK_BOUND = 200_000;
type Member = { real: string; via: string; start: boolean };
type Reach = { owner: string; id: string; members: Member[]; strict: Map<string, Member>; loose: Map<string, Member> };
type Link = { link: string; to: string; entry: string };
type Survey = { reaches: Reach[]; links: Map<string, Link[]> };
const SURVEYS = new Map<string, Survey | Unread>();
/** What each video can reach: its folder (videos/<name>/ with a video.json, a linked one too, two names for one
 *  folder one video), where it really is, and every place a link or junction in it leads to, followed to the end
 *  (realPlace), and every place a link there leads to in turn, until none is new: a link to a folder outside, and a
 *  link there back into another video's folder, make both of them this video's reach. And the folder's own package
 *  (its languages/ and youtube/), likewise. Each place by the path the video reaches it by, and found by where it
 *  is (keyOf, loose). With every link met (in a reach, or an entry of videos/), by its entry (the folder it is in and
 *  its name there), and where it leads (by keyOf, loose). Nothing a reader can get to by a link is skipped: a place
 *  in one already in the reach isn't added again (keysAbove: a look-up for each folder it is in, not a comparison
 *  with each place), and a folder already read isn't read again, each told by what it is (idOf), never by its name,
 *  so a loop of links ends and two folders named alike are both read. Read once a run: about 0.1 s for 2,000
 *  folders and 20,000 files, and 0.2 ms more a link.
 *  A folder or an entry that can't be read throws Unread (only videos/, languages/ and youtube/ may be missing, a
 *  folder's video.json, which makes it no video, and a place a link leads to, not there yet), and so does a walk
 *  past WALK_BOUND entries, with the link (or the folder) that led there. */
function survey(root: string): Survey {
  const key = path.resolve(root);
  if (!SURVEYS.has(key)) {
    try { SURVEYS.set(key, surveyOf(key)); } catch (e) { if (!(e instanceof Unread)) throw e; SURVEYS.set(key, e); }
  }
  const s = SURVEYS.get(key)!;
  if (s instanceof Unread) throw s;
  return s;
}
function surveyOf(root: string): Survey {
  const reaches: Reach[] = [], links: Survey['links'] = new Map(), met = new Set<string>();
  const listed = new Map<string, { name: string; link: boolean; dir: boolean }[]>();
  let read = 0;
  const top = (p: string) => { try { return lstatSync(p); } catch (e) { if (absent(e)) return undefined; throw new Unread(p, e); } };
  // (a link met, told by its entry: the folder it is in, by what that is, and its name there as listed; never by what
  // the link itself is, since one link by two names in two folders, a hard link's, leads where each folder takes it.
  // And where it leads, followed to the end, kept with the others that lead there)
  const meet = (l: string, named = path.basename(l)) => {
    const to = realPlace(l), up = path.dirname(l), entry = `${idOf(up) ?? `=${up}`}|${named}`;
    if (!met.has(entry)) {
      met.add(entry);
      const k = keyOf(to, true), x = { link: l, to, entry }, there = links.get(k);
      if (there) there.push(x); else links.set(k, [x]);
    }
    return to;
  };
  // (a folder's entries, read once by whichever path reaches it, each counted once toward the bound)
  const list = (spelled: string, id: string, from: string) => {
    let l = listed.get(id);
    if (l) return l;
    let entries: import('node:fs').Dirent[];
    try { entries = readdirSync(spelled, { withFileTypes: true }); } catch (e) { throw new Unread(spelled, e); }
    read += entries.length;
    if (read > WALK_BOUND) throw new Unread(from, `the walk passed ${WALK_BOUND.toLocaleString('en')} entries, its bound`, true);
    l = entries.map((e) => {
      let link = e.isSymbolicLink(), dir = e.isDirectory();
      // (a type the folder's listing doesn't give: asked of the entry itself)
      if (!link && !dir && !e.isFile()) try { const st = lstatSync(path.join(spelled, e.name)); link = st.isSymbolicLink(); dir = st.isDirectory(); } catch (er) { throw new Unread(path.join(spelled, e.name), er); }
      return { name: e.name, link, dir };
    });
    listed.set(id, l);
    return l;
  };
  // (one video's reach, from its folder or folders: each place by the path the video reaches it by; walked without
  // following a link, each link's place added, unless it is in one added already, and walked in turn. A start that
  // is a link is met by its name as listed: met already, an entry of videos/; else asked of its folder, entryOf)
  const reach = (owner: string, starts: string[], met = false) => {
    if (!met) for (const s of starts) if (top(s)?.isSymbolicLink()) meet(s, entryOf(path.dirname(s), path.basename(s)) ?? path.basename(s));
    const id = keyOf(realPlace(owner));
    if (reaches.some((r) => r.id === id)) return;
    const r: Reach = { owner, id, members: [], strict: new Map(), loose: new Map() }, walked = new Set<string>();
    const queue: { via: string; real: string; from: string }[] = [];
    const add = (via: string, real: string, from: string, start: boolean) => {
      if (keysAbove(real).some(([k]) => r.strict.has(k))) return;
      const m = { real, via, start }, loose = keyOf(real, true);
      r.members.push(m);
      r.strict.set(keyOf(real), m);
      if (!r.loose.has(loose)) r.loose.set(loose, m);
      queue.push({ via, real, from });
    };
    const walk = (spelled: string, real: string, from: string) => {
      const id = idOf(real);
      if (!id) throw new Unread(spelled, 'it was gone when read');
      if (walked.has(id)) return;
      walked.add(id);
      for (const e of list(spelled, id, from)) {
        const c = path.join(spelled, e.name);
        if (e.link) add(c, meet(c), c, false);
        else if (e.dir) walk(c, path.join(real, e.name), from);
      }
    };
    for (const s of starts) add(s, realPlace(s), s, true);
    for (let i = 0; i < queue.length; i++) {
      const m = queue[i];
      let dir = false;
      try { dir = statSync(m.via).isDirectory(); } catch (e) { if (!absent(e)) throw new Unread(m.via, e); }
      if (dir) walk(m.via, m.real, m.from);
    }
    reaches.push(r);
  };
  reach(root, [path.join(root, 'languages'), path.join(root, 'youtube')]);
  const vs = path.join(root, 'videos');
  let names: string[] = [];
  if (top(vs)) try { names = readdirSync(vs); } catch (e) { if (!absent(e)) throw new Unread(vs, e); }
  for (const n of names) {
    const v = path.join(vs, n);
    if (top(v)?.isSymbolicLink()) meet(v);
    try { statSync(path.join(v, 'video.json')); } catch (e) { if (absent(e)) continue; throw new Unread(path.join(v, 'video.json'), e); }
    reach(v, [v], true);
  }
  return { reaches, links };
}
/** Where a path really is, there or not yet, every link on it followed to the end: the path itself, a link at its end
 *  too; or, not there, its deepest part there with the rest as given. A link to a place not there is followed by the
 *  path it names (a relative one from where the link really is), and so is that one, until a path that is no link: a
 *  place there, or a name not there in a folder that is. What can't be read throws Unread, and so do more than 40
 *  links one after another. */
function realPlace(p: string, hops = 0): string {
  const r = path.resolve(p);
  let isLink: boolean;
  try { isLink = lstatSync(r).isSymbolicLink(); } catch (e) {
    if (!absent(e)) throw new Unread(r, e);
    const up = path.dirname(r);
    return up === r ? r : path.join(realPlace(up, hops), path.basename(r));
  }
  try { return realpathSync.native(r); } catch (e) { if (!isLink || !absent(e)) throw new Unread(r, e); }
  if (hops >= 40) throw new Unread(r, 'more than 40 links one after another');
  let named: string;
  try { named = readlinkSync(r); } catch (e) { throw new Unread(r, e); }
  return realPlace(path.resolve(realPlace(path.dirname(r), hops), named), hops + 1);
}
/** The other video a file is (c): of the reaches but the run's own (told by keyOf), one with a place where the file
 *  really is, or a folder it is in (keysAbove, loose: a link there to a folder outside, and one in that back into this
 *  video's, make that folder the other video's too). The video whose own folder holds it first, then one a link takes
 *  there. With the folder it is in by that video's path (and its name there, when the place is the file itself), and,
 *  reached by a link, that link, by the video's path, and where it leads: the file itself, or a folder it is in. A run
 *  or a check for another never writes, rewrites or removes it, or calls it one to delete. undefined when it is
 *  none's. */
function claimedBy(real: string, above: [string, string][], reaches: Reach[], own: string[]): NotOwn | undefined {
  const mine = new Set(own.map((d) => keyOf(realPlace(d)))), others = reaches.filter((r) => !mine.has(r.id));
  for (const starts of [true, false]) for (const r of others) for (const [k, at] of above) {
    const m = r.loose.get(k);
    if (!m || (starts && !m.start)) continue;
    const file = at === real, folder = file ? path.dirname(m.via) : path.join(m.via, path.dirname(real).slice(at.length));
    const claim = { video: r.owner, folder, ...(file ? { name: path.basename(m.via) } : {}) };
    return m.start ? { claim } : { claim, link: m.via, to: m.real, file };
  }
  return undefined;
}
/** Where a link leads: where it really is, or, its target not there, the path it names. */
function linkTarget(l: string): string {
  try { return realpathSync.native(l); } catch { try { return path.resolve(path.dirname(l), readlinkSync(l)); } catch { return ''; } }
}
/** The first part of a path that is a link or a junction, a folder's or the file's own, from the project folder down
 *  (or, for a path outside it, from where the two part: the parts both have, as written, the drive's letter in
 *  either case; a part written otherwise is checked too), and where it leads; undefined when none is. A part that
 *  can't be read throws Unread. */
function linkOn(p: string, root: string): { link: string; to: string } | undefined {
  const ps = path.resolve(p).split(path.sep), rs = path.resolve(root).split(path.sep);
  let i = 0;
  while (i < ps.length && i < rs.length && (ps[i] === rs[i] || (i === 0 && ps[i].toLowerCase() === rs[i].toLowerCase()))) i++;
  for (let j = Math.max(i, 1); j < ps.length; j++) {
    const at = ps.slice(0, j + 1).join(path.sep);
    let isLink: boolean;
    try { isLink = lstatSync(at).isSymbolicLink(); } catch (e) { if (absent(e)) return undefined; throw new Unread(at, e); }
    if (isLink) return { link: at, to: linkTarget(at) };
  }
  return undefined;
}
type NotOwn = { claim?: { video: string; folder: string; name?: string }; link?: string; to?: string; file?: boolean; onPath?: boolean; entry?: boolean; unread?: { at: string; why: string; bound: boolean } };
/** Why a file, there or not yet, isn't plainly a video's own, the only kind a run writes, replaces or removes and check
 *  calls one to delete; undefined when it is. Proof that it is, rather than every way a link could reach it found
 *  (each round of review found one more): its entry is no link (a link there, to a place there or not, would have
 *  the run write where it leads); (c) no other video reaches where it really is (claimedBy: each video's reach,
 *  every place its links lead to, and theirs, in survey); (a) there, no part of its path is a link (linkOn); (b) no
 *  link met leads to it or to a folder it is in, each followed to the end, but for one on the path given (told by
 *  its entry), how a new file there is reached (there from before, (a) refuses it). Anything read for that failing,
 *  or a walk past its bound, is no proof either (unread: where, and the error). */
function notPlainlyOwn(file: string, root: string, own: string[]): NotOwn | undefined {
  try {
    const f = path.resolve(file), { reaches, links } = survey(root);
    let there = false;
    try { if (lstatSync(f).isSymbolicLink()) return { link: f, to: linkTarget(f), entry: true }; there = true; } catch (e) { if (!absent(e)) throw new Unread(f, e); }
    const real = path.resolve(realPlace(f)), above = keysAbove(real, true);
    const claim = claimedBy(real, above, reaches, own);
    if (claim) return claim;
    const on = there ? linkOn(f, root) : undefined;
    if (on) return { ...on, onPath: true };
    // (each link on the path given, by its entry as the survey tells one: the folder it is in, and its name there)
    const onPath = new Set<string>();
    for (let d = path.dirname(f), up = path.dirname(d); up !== d; d = up, up = path.dirname(d)) {
      let link = false;
      try { link = lstatSync(d).isSymbolicLink(); } catch (e) { if (!absent(e)) throw new Unread(d, e); }
      const id = link ? idOf(up) : undefined, name = id ? entryOf(up, path.basename(d)) : undefined;
      if (name) onPath.add(`${id}|${name}`);
    }
    for (const [k, at] of above) {
      const l = links.get(k)?.find((x) => !onPath.has(x.entry));
      if (l) return { link: l.link, to: l.to, file: at === real };
    }
    return undefined;
  } catch (e) {
    if (e instanceof Unread) return { unread: { at: e.at, why: e.message, bound: e.bound } };
    throw e;
  }
}
/** A link that has a file read elsewhere, said in a refusal or in check's reason to leave one: the link, by the path
 *  it is reached by, and what it leads to, this file itself or a folder it is in; and, a link another video reaches
 *  it by, whose. rel names a path for the reader. */
export function linkSaid(w: NotOwn, rel: (p: string) => string): string {
  const who = w.claim ? rel(w.claim.video) : '';
  return `${rel(w.link!)} is a link to ${w.file ? rel(w.to!) : `${rel(w.to!) || '.'}, a folder it is in`}, so it is read there too${w.claim ? `, as ${who && who !== '.' ? who : 'this folder'}'s` : ''}`;
}

/** The YouTube package's languages: its youtube/<code>/ folders with a title, a description or (a project from before
 *  0.24.0) a translation. */
function youtubeLanguages(yt: string): string[] {
  if (!existsSync(yt)) return [];
  return readdirSync(yt).sort().filter((f) => isFolder(path.join(yt, f))
    && ['title.txt', 'description.txt', 'narration.txt'].some((x) => existsSync(path.join(yt, f, x))));
}

/** The narration's language where something says it: data/words.json's source.language (align.py transcribe), else
 *  its provenance.lang (align.py song, which a corrected transcript goes through), else the dub's approved job
 *  (dub/job.json "from"), as soundtrack's subtitles.ts reads it. */
function declaredLanguage(vdir: string): string | undefined {
  const ok = (c: unknown): c is string => typeof c === 'string' && /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$/i.test(c.trim());
  const read = (file: string) => { try { return JSON.parse(readText(path.join(vdir, file))); } catch { return undefined; } };
  const words = read('data/words.json');
  for (const c of [words?.source?.language, words?.provenance?.lang, read('dub/job.json')?.from]) if (ok(c)) return c.trim();
  return undefined;
}

/** The video's own subtitles: languages/<code>/subtitles.<code>.srt, or, while that isn't there, youtube/
 *  subtitles.<code>.srt (where youtube.ts srt writes them, and subtitles.ts rewrites them in place, in a new project
 *  as in one from before 0.24.0). The own language is the one the words
 *  or the dub's job declare; else any language that is no translation, in languages/<code>/ or youtube/<code>/ (an
 *  older project's Spanish in youtube/es/ is never the video's own, whatever languages/es/ holds). */
function ownSubtitles(vdir: string): { code?: string; srts: string[]; older: string[]; folders: string[]; isOwn: (c: string) => boolean } {
  const yt = path.join(vdir, 'youtube'), langs = path.join(vdir, 'languages');
  const declared = declaredLanguage(vdir);
  const base = (c: string) => c.split('-')[0].toLowerCase();
  const translation = (c: string) => [path.join(langs, c), path.join(yt, c)].some((d) => ['narration.txt', 'mix.wav'].some((f) => existsSync(path.join(d, f))));
  const isOwn = (c: string) => !translation(c) && (!declared || base(c) === base(declared));
  const codes = new Set<string>();
  if (existsSync(langs)) for (const c of readdirSync(langs)) if (isFolder(path.join(langs, c))) codes.add(c);
  if (existsSync(yt)) for (const f of readdirSync(yt)) { const m = /^subtitles\.(.+)\.srt$/i.exec(f); if (m) codes.add(m[1]); }
  const own = [...codes].sort().filter(isOwn);
  const srts: string[] = [], older: string[] = [];
  for (const c of own) {
    const now = path.join(langs, c, `subtitles.${c}.srt`), before = path.join(yt, `subtitles.${c}.srt`);
    if (existsSync(now)) { srts.push(now); if (existsSync(before) && !oneFile(now, before)) older.push(before); }
    else if (existsSync(before)) srts.push(before);
  }
  return { code: declared, srts, older, folders: own.map((c) => path.join(langs, c)).filter((d) => existsSync(d)), isOwn };
}

async function checkFolder(dir: string, video?: string, proj?: string): Promise<number> {
  const out: Finding[] = [];
  const add = (level: Finding['level'], what: string, msg: string) => out.push({ level, what, msg });
  // a language's folder (videos/<video>/youtube/<code>/): what is uploaded for that language, its subtitles and dub
  // from its own folder (languages/<code>/, or an older project's youtube/<code>/ itself)
  const langCode = path.basename(path.dirname(dir)) === 'youtube' && video ? path.basename(dir) : undefined;
  const assets = langCode ? langAssets(dir) : undefined;
  let fps = 30;
  if (video && proj) try { fps = +JSON.parse(readText(path.join(proj, 'videos', video, 'video.json'))).fps || 30; } catch {}

  // thumbnails: decoded by Chrome when it starts (what it can't decode, YouTube won't either), else read from
  // their headers, so a browser problem never stops the rest of the check
  const thumbs = existsSync(dir) ? thumbnailsIn(dir) : [];
  const full = opts.has('full');
  const [wantW, wantH] = sizeOpt(opt('size', '1280x720')!);
  let decoded = false;
  const sizes = new Map<string, [number, number, string]>();
  const judge = (name: string, kind: string, w: number, h: number, bytes: number) => {
    sizes.set(name, [w, h, kind]);
    const desc = `${w}x${h} ${kind}, ${kb(bytes)}`;
    // (the shape asked for: 16:9 by default, 9:16 for a Short's --size 1080x1920)
    if (Math.abs(w / h - wantW / wantH) > 0.01) add('FAIL', name, `${desc}: not ${shapeOf(wantW, wantH)}, so YouTube letterboxes or crops it`);
    // (YouTube's minimum: 640 wide for a video's, 640 high for a Short's)
    else if ((wantH > wantW ? h : w) < MIN_WIDTH) add('FAIL', name, `${desc}: under YouTube's minimum ${wantH > wantW ? 'height' : 'width'} of ${MIN_WIDTH}`);
    else if (bytes > DESKTOP_UPLOAD_BYTES) add('FAIL', name, `${desc}: over 50 MB, YouTube's limit`);
    else if (bytes > MOBILE_UPLOAD_BYTES) add('warn', name, `${desc}: over 2 MB, so the YouTube app can't upload it (Studio on a computer can); shoot --jpg 90 makes it smaller`);
    else add('ok', name, desc);
  };
  if (thumbs.length) {
    const headers = thumbs.map((f) => ({ file: f, name: path.basename(f), bytes: statSync(f).size, ...imageHeader(f) }));
    for (const h of headers) if (!h.kind) add('FAIL', h.name, 'not a PNG, JPEG, GIF or WebP file');
    const readable = headers.filter((h) => h.kind);
    try {
      await withChrome(async (chrome, base) => {
        const page = await chrome.page(800, 600, 1);
        for (const h of readable) {
          pages.set('img', `<!doctype html><img id="i" src="${fileUrl(h.file)}">`);
          await page.goto(`${base}/__page/img`);
          const r = await page.eval<{ w: number; h: number; ok: boolean; alpha: boolean }>(`(() => {
            const i = document.getElementById('i');
            if (!i.complete || !i.naturalWidth) return { w: 0, h: 0, ok: false, alpha: false };
            const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight;
            const g = c.getContext('2d'); g.drawImage(i, 0, 0);
            const d = g.getImageData(0, 0, c.width, c.height).data;
            let alpha = false; for (let k = 3; k < d.length; k += 4) if (d[k] < 255) { alpha = true; break; }
            return { w: i.naturalWidth, h: i.naturalHeight, ok: true, alpha };
          })()`);
          if (!r.ok) { add('FAIL', h.name, `${h.kind} that doesn't decode (truncated or damaged)`); continue; }
          judge(h.name, h.kind, r.w, r.h, h.bytes);
          if (r.alpha) add('warn', h.name, 'has transparent pixels: YouTube shows them over its own background, which differs between the dark and light pages');
        }
        decoded = true;
      });
    } catch (e) {
      console.log(`(thumbnails not decoded, read from their headers only: ${(e as Error).message.split('\n')[0]})`);
    }
    // (every whole PNG, GIF, WebP and JPEG states its size in its header: one that doesn't is cut off or damaged)
    if (!decoded) for (const h of readable) {
      if (h.w && h.h) judge(h.name, h.kind, h.w, h.h, h.bytes);
      else add('FAIL', h.name, `${h.kind} whose header is cut off or damaged (no size in it), so it won't decode`);
    }
  } else add('note', 'thumbnails', langCode ? "none (the video's thumbnails without words serve every language)" : 'none (thumbnail-1.png ...)');

  // title
  const titleFile = path.join(dir, 'title.txt');
  if (existsSync(titleFile)) {
    const lines = readText(titleFile).split('\n').map((l) => l.trim()).filter(Boolean);
    const title = lines[0] ?? '';
    const n = chars(title);
    if (!title) add('FAIL', 'title.txt', 'empty');
    else if (lines.length > 1) add('FAIL', 'title.txt', `${lines.length} lines: one title, on one line (alternatives go in NOTES.md)`);
    else if (n > TITLE_MAX) add('FAIL', 'title.txt', `${n} characters: YouTube's limit is ${TITLE_MAX}`);
    else if (/[<>]/.test(title)) add('FAIL', 'title.txt', 'has < or >, which YouTube refuses');
    else add('ok', 'title.txt', `${n} characters: "${title}"`);
  } else add('note', 'title.txt', 'none');

  // description: length, refused characters, chapters, hashtags
  const len = await videoLength(dir, video, proj);
  const descFile = path.join(dir, 'description.txt');
  if (existsSync(descFile)) {
    const desc = readText(descFile).trim();
    const n = chars(desc);
    const first = desc.split('\n')[0];
    // (YouTube's help counts 5,000 characters, its Data API 5,000 bytes: an accent takes two, an emoji four)
    const bytes = Buffer.byteLength(desc, 'utf8');
    if (!desc) add('FAIL', 'description.txt', 'empty');
    else if (n > DESCRIPTION_MAX) add('FAIL', 'description.txt', `${n} characters: YouTube's limit is ${DESCRIPTION_MAX}`);
    else if (/[<>]/.test(desc)) add('FAIL', 'description.txt', `has < or > (line ${desc.split('\n').findIndex((l) => /[<>]/.test(l)) + 1}), which YouTube refuses`);
    else add('ok', 'description.txt', `${n} characters${bytes !== n ? `, ${bytes} bytes` : ''}; it opens "${first.slice(0, 90)}${first.length > 90 ? '...' : ''}"`);
    if (n <= DESCRIPTION_MAX && bytes > DESCRIPTION_MAX) add('warn', 'description.txt', `${bytes} bytes: Studio takes ${DESCRIPTION_MAX} characters, but an upload through YouTube's API (or a tool using it) counts bytes and may refuse it`);
    // (plain lists read fine; these show their marks literally)
    if (/(^|\n)#{1,6} |\*\*[^*\n]+\*\*|\[[^\]\n]+\]\([^)\n]+\)/.test(desc))
      add('warn', 'description.txt', 'has Markdown (a "# " heading, **bold** or [text](link)): YouTube shows the marks as typed');
    const { list, stray, invalid } = chapters(desc);
    if (invalid.length) add('FAIL', 'chapters', `timestamps that aren't times (seconds and minutes run 0 to 59): ${invalid.join('; ')}`);
    if (list.length) {
      const bad: string[] = [];
      if (list.length < CHAPTERS_MIN) bad.push(`${list.length} chapters: YouTube needs at least ${CHAPTERS_MIN}`);
      for (let i = 1; i < list.length; i++) {
        const gap = list[i].t - list[i - 1].t;
        if (gap <= 0) bad.push(`line ${list[i].line}: ${clock(list[i].t)} doesn't come after ${clock(list[i - 1].t)}`);
        else if (gap < CHAPTER_MIN) bad.push(`line ${list[i - 1].line}: "${list[i - 1].label}" lasts ${gap} s, under ${CHAPTER_MIN} s`);
      }
      for (const c of list) if (!c.label) bad.push(`line ${c.line}: a timestamp without a title`);
      const last = list[list.length - 1];
      if (len.seconds !== undefined) {
        if (last.t >= len.seconds) bad.push(`line ${last.line}: ${clock(last.t)} is past the video's end (${clock(len.seconds)}, from ${len.from})`);
        else if (len.seconds - last.t < CHAPTER_MIN) bad.push(`line ${last.line}: the last chapter lasts ${(len.seconds - last.t).toFixed(1)} s, under ${CHAPTER_MIN} s (video ${clock(len.seconds)}, from ${len.from})`);
      }
      const shortest = Math.min(...list.slice(1).map((c, i) => c.t - list[i].t), len.seconds !== undefined ? len.seconds - last.t : Infinity);
      if (bad.length) add('FAIL', 'chapters', `YouTube ignores the whole list: ${bad.join('; ')}`);
      else add('ok', 'chapters', `${list.length}, from 0:00 to ${clock(last.t)}, the shortest ${Number.isFinite(shortest) ? `${Math.round(shortest * 10) / 10} s` : 'unknown'}${len.seconds !== undefined ? `, in a video of ${clock(len.seconds)} (${len.from})` : '; the video\'s length is unknown (pass --duration), so the last chapter wasn\'t checked'}`);
    } else if (stray) add('warn', 'chapters', 'timestamps, but none at 0:00 first: YouTube makes no chapters from them');
    else add('note', 'chapters', 'none');
    const tags = new Set((desc.match(/(^|\s)#[\p{L}\p{N}_]+/gu) ?? []).map((h) => h.trim().toLowerCase()));
    if (tags.size > HASHTAGS_MAX) add('FAIL', 'hashtags', `${tags.size}: over ${HASHTAGS_MAX}, YouTube ignores every hashtag in the description`);
    else if (tags.size > HASHTAGS_MANY) add('warn', 'hashtags', `${tags.size}: a list that long reads as spam; two to four about the video do the job`);
    else if (tags.size) add('ok', 'hashtags', `${tags.size}: ${[...tags].join(' ')} (YouTube shows up to three it finds most engaging by the title)`);
  } else add('note', 'description.txt', 'none');

  // subtitles, and a language's dubbed track: each from the one folder the language resolves to (languages/<code>/,
  // or an older project's youtube/<code>/ that holds its translation while languages/<code>/ doesn't); a file in the
  // other is an older copy, named, and never the one that counts. The video's own: languages/<code>/'s, or an older
  // project's youtube/subtitles.<code>.srt while languages/<code>/ has none
  const srtsIn = (d: string) => existsSync(d) ? readdirSync(d).filter((f) => /\.srt$/i.test(f)).sort().map((f) => path.join(d, f)) : [];
  const vdir = video && proj ? path.join(proj, 'videos', video) : undefined;
  const relV = (f: string) => vdir ? path.relative(vdir, f).replace(/\\/g, '/') : path.basename(f);
  const top = !langCode && !!vdir && path.basename(dir) === 'youtube' && path.dirname(dir) === vdir;
  const own: ReturnType<typeof ownSubtitles> = top ? ownSubtitles(vdir!) : { srts: [], older: [], folders: [], isOwn: () => true };
  // (an older copy is called one to delete only when it is plainly the video's own (notPlainlyOwn, as subtitles.ts
  // asks before it replaces or removes one): else left, and what reads it named, another video, the link at it, on
  // its path or leading to it from anywhere a video reaches, a file link too; or, a folder or entry there that
  // couldn't be read, or a walk past its bound, no proof, said)
  const leave = (f: string, it: string) => {
    const base = proj ?? path.dirname(path.dirname(dir)), relP = (p: string) => path.relative(base, p).replace(/\\/g, '/') || '.';
    const w = notPlainlyOwn(f, base, [vdir ?? base]);
    if (!w) return undefined;
    if (w.unread) return w.unread.bound ? `leave ${it}: whether it is the video's own can't be told, since past ${relP(w.unread.at)}, ${w.unread.why}, and a link beyond could lead to it (undo that link, or keep fewer entries behind it, then check again)`
      : `leave ${it}: whether it is the video's own can't be told, since ${relP(w.unread.at)} couldn't be read (${w.unread.why}), and a link there could lead to it (make that readable, then check again)`;
    if (w.claim && !w.link) {
      const subs = /^(youtube([\\/][^\\/]+)?|languages[\\/][^\\/]+)$/.test(path.relative(w.claim.video, w.claim.folder));
      return `leave ${it}: it is ${relP(w.claim.video) === '.' ? 'this folder' : relP(w.claim.video)}'s too, ${relP(path.join(w.claim.folder, w.claim.name ?? path.basename(f)))}, ${subs ? 'where its subtitles are read from' : 'in its folder'} (unlink that folder to keep each video's files its own)`;
    }
    if (w.entry) return `leave ${it}: it is a link to ${relP(w.to!)}, so deleting it changes what is read there (undo that link to keep the video's files its own)`;
    if (w.onPath) return `leave ${it}: its path goes through ${relP(w.link!)}, a link to ${relP(w.to!)}, so it may be another's (undo that link to keep the video's files its own)`;
    return `leave ${it}: ${linkSaid(w, relP)} (undo that link, so each file is read from one place)`;
  };
  // (a package staged in another folder for the video: its own subtitles.<code>.srt there, in the video's own
  // language as ownSubtitles tells it, are the package's)
  const staged = !langCode && !top && vdir && existsSync(path.join(vdir, 'video.json')) ? ownSubtitles(vdir) : undefined;
  const stagedOwn = staged ? srtsIn(dir).filter((f) => { const m = /^subtitles\.(.+)\.srt$/i.exec(path.basename(f)); return !!m && staged.isOwn(m[1]); }) : [];
  // (whether the video's timed narration is heard, as subtitles.ts and snap read it (heard.ts): whether the package
  // needs subtitles, and where it can't be told, a finding of its own. Whether a language's subtitles are current is
  // subtitles.ts --print's to say, below)
  const narration: { heard: boolean; unsure?: string; words: number } = video && proj ? await narrationHeard(path.join(proj, 'videos', video), video, proj) : { heard: false, words: 0 };
  const timed = narration.heard;
  const codeOf = (f: string) => /^subtitles\.(.+)\.srt$/i.exec(path.basename(f))?.[1] ?? '';
  // (a file that couldn't be read, locked say: what it would tell can't be told, for this language alone)
  const unreadWhy = (e: unknown, f: string) => `${relV((e as { path?: string }).path ?? f)} couldn't be read (${(e as { code?: string }).code ?? (e as Error).message})`;
  const lf = (b: Buffer) => b.toString('latin1').replace(/\r\n/g, '\n');
  /** Whether `f`, language c's own subtitles (subtitles.<code>.srt: another file, an export of its own, is the run
   *  that made it's to say), is current, stale or can't be told, as subtitles.ts --print alone says (with check's
   *  --duration): its bytes, where a run keeps a file unless it holds them (exit 4: `kept`), current only when the
   *  file holds them, a line's end CRLF or LF alike, else stale; nothing to write (exit 3), stale (`none`); a run that
   *  stops (exit 2), `why`; else (exit 0) current. First, the file read: one that can't be (held open, a folder) is
   *  `unread`, said for its language by checkSrt, and never called current (it was "upload this one, delete the
   *  other", "ok package", the warning beside them). Where the narration is heard can't be told, no file is
   *  judged (`unsure`, said once, below): a dub's print, placed in video time, matched a file, and check called the
   *  other copy one to delete beside "the subtitles can't be judged". */
  type Verdict = { st: 'current'; kept?: boolean } | { st: 'stale'; none: boolean } | { st: 'unknown'; why: string; unread?: boolean; unsure?: boolean };
  const verdicts = new Map<string, Promise<Verdict>>();
  const staleOf = (f: string, c: string): Promise<Verdict> => {
    const k = `${f}\n${c}`;
    if (!verdicts.has(k)) verdicts.set(k, (async (): Promise<Verdict> => {
      let had: Buffer;
      try {
        const at = statSync(f);
        if (!at.isFile()) return { st: 'unknown', why: `${relV(f)} ${at.isDirectory() ? 'is a folder' : 'isn\'t a file'}, not a subtitle file`, unread: true };
        had = readFileSync(f);
      } catch (e) { return { st: 'unknown', why: unreadWhy(e, f), unread: true }; }
      if (narration.unsure) return { st: 'unknown', why: 'the subtitles can\'t be judged while where the narration is heard can\'t be told', unsure: true };
      if (!video || !proj) return { st: 'current' };
      const p = await printedFor(proj, video, c);
      if (p.why) return { st: 'unknown', why: p.why };
      if (p.none) return { st: 'stale', none: true };
      if (!p.kept) return { st: 'current' };
      return lf(had) === lf(p.out!) ? { st: 'current', kept: true } : { st: 'stale', none: false };
    })());
    return verdicts.get(k)!;
  };
  // (why a file isn't one to call one to upload or to delete: a folder, not a file, or not read, held open say. Asked
  // of every copy named so, the language's own and an export by another name, alternate.srt, alike: a folder was
  // called one to upload, and a folder one to delete)
  const unfit = (f: string): string | undefined => {
    try { const at = statSync(f); if (!at.isFile()) return `${at.isDirectory() ? 'is a folder' : 'isn\'t a file'}, not a subtitle file`; readFileSync(f); return undefined; }
    catch (e) { return `couldn't be read (${(e as { code?: string }).code ?? (e as Error).message})`; }
  };
  // (the language's own subtitles, or, in the package's folder, each language's: all asked at once)
  const current = langCode ? srtsIn(assets!).filter((f) => path.basename(f).toLowerCase() === `subtitles.${langCode.toLowerCase()}.srt`) : [...own.srts, ...stagedOwn];
  const byPrint = Promise.all(current.map(async (f) => ({ f, c: langCode ?? codeOf(f), st: await staleOf(f, langCode ?? codeOf(f)) })));
  let srts: string[];
  if (langCode) {
    srts = srtsIn(assets!);
    if (assets !== dir) {
      const why = existsSync(path.join(assets!, 'narration.txt')) ? ` (its translation, narration.txt, is there)` : '';
      // (a file here that is the one there, through a linked folder or a link to the file, is no older copy)
      for (const f of srtsIn(dir)) {
        const now = path.join(assets!, path.basename(f));
        if (existsSync(now) && oneFile(f, now)) continue;
        // (the file there called one to upload only when it isn't stale itself: judged for the language's own,
        // subtitles.<code>.srt, alone. Where that can't be told, neither is called one to delete. An older entry that
        // isn't a file it can read is only to be left as it is: the file there has a finding of its own, and "keep
        // both" beside its "delete this file" said two things)
        const managed = path.basename(f).toLowerCase() === `subtitles.${langCode.toLowerCase()}.srt`;
        const there = existsSync(now), not = there ? unfit(now) : undefined, gone = unfit(f);
        const st: Verdict = !there ? { st: 'current' } : not ? { st: 'unknown', why: `${relV(now)} ${not}` }
          : narration.unsure ? { st: 'unknown', why: 'the subtitles can\'t be judged while where the narration is heard can\'t be told' }
          : managed ? await staleOf(now, langCode) : { st: 'current' }, del = leave(f, 'this one') ?? 'delete this one';
        add('warn', relV(f), `an older copy: this language's subtitles are in ${relV(assets!)}/ now${why}, so this file isn't the one to upload; ${!there ? `${subsCommand(proj, ['--video', `${video}`, '--lang', langCode, ...(opt('duration') ? ['--duration', opt('duration')!] : [])])} writes ${relV(path.join(assets!, `subtitles.${langCode}.srt`))}`
          : gone ? `it ${gone}: leave it as it is`
          : st.st === 'current' ? `upload ${relV(now)} and ${del}` : st.st === 'stale' ? `nor is ${relV(now)}, stale (below); ${del}` : `whether ${relV(now)} is can't be told yet (${st.why}), so keep both until it can`}`);
      }
      if (existsSync(path.join(dir, 'mix.wav')) && !(existsSync(path.join(assets!, 'mix.wav')) && oneFile(path.join(dir, 'mix.wav'), path.join(assets!, 'mix.wav')))) add('warn', relV(path.join(dir, 'mix.wav')), `an older copy: this language's dubbed track is ${relV(path.join(assets!, 'mix.wav'))} now${why}, so this one isn't the track to upload; dub.py mix writes it there`);
    } else if (vdir) {
      // (an older project's language read in youtube/<code>/: what languages/<code>/ holds isn't this language's)
      const other = path.join(vdir, 'languages', langCode);
      const stray = [...srtsIn(other), path.join(other, 'mix.wav')].filter((f) => existsSync(f) && !oneFile(f, path.join(dir, path.basename(f)))).map(relV);
      if (stray.length) add('note', `languages/${langCode}/`, `${stray.join(', ')} not read: this language's translation is in ${relV(dir)}/ (this project's older place), so its subtitles and dub are taken from there`);
    }
  } else {
    // (an older copy by any path is never one to upload: only its own entry, the same place, is passed over, never a
    // file of its own that shares its bytes, a hard link (one for en-US hid that language's upload). The current
    // ones come first, then each file once: one reached by two paths, a linked folder or a link to the file, is
    // checked as one. Each path is compared only with those in its group, the few that may be it (groupOf))
    const group = groupOf(), may = (m: Map<string, string[]>, f: string) => mayBe(m, f, group);
    const current = grouped(own.srts, group), older = grouped(own.older, group), seen = new Map<string, string[]>();
    const all = [...srtsIn(dir), ...own.srts, ...own.folders.flatMap(srtsIn)]
      .filter((f) => may(current, f).some((s) => samePlace(s, f)) || !may(older, f).some((o) => samePlace(o, f)));
    srts = all.filter((f) => { const one = may(seen, f).some((g) => oneFile(f, g)); grouped([f], group, seen); return !one; });
    for (const f of own.older) {
      const c = /^subtitles\.(.+)\.srt$/i.exec(path.basename(f))![1];
      // (the current one called one to upload only when it isn't stale itself. Where that can't be told, neither is
      // called one to delete. An older one that isn't a file it can read is only to be left as it is: the current
      // one's own finding speaks for it)
      const st = await staleOf(path.join(vdir!, 'languages', c, `subtitles.${c}.srt`), c), del = leave(f, 'the other') ?? 'delete the other', gone = unfit(f);
      add('warn', `subtitles.${c}.srt`, `two copies: youtube/subtitles.${c}.srt is the older one, no longer written once languages/${c}/subtitles.${c}.srt is there (subtitles.ts and youtube.ts srt both write that one); ${gone ? `it ${gone}: leave it as it is`
        : st.st === 'current' ? `upload languages/${c}/subtitles.${c}.srt and ${del}`
        : st.st === 'stale' ? `neither is one to upload while languages/${c}/subtitles.${c}.srt is stale (below); ${del}` : `whether languages/${c}/subtitles.${c}.srt is one to upload can't be told yet (${st.why}), so keep both until it can`}`);
    }
  }
  for (const f of srts) checkSrt(f, len, add, full);
  const wav = assets && existsSync(path.join(assets, 'mix.wav')) ? path.join(assets, 'mix.wav') : undefined;
  if (wav) checkTrack(wav, len, fps, langCode, add);
  // (a language made for another place, or not on YouTube yet: never asked for here, only named)
  if (top) {
    const inPackage = new Set(youtubeLanguages(dir)), langs = path.join(vdir!, 'languages');
    const others = existsSync(langs) ? readdirSync(langs).sort().filter((c) => !inPackage.has(c) && isFolder(path.join(langs, c))
      && ['narration.txt', 'mix.wav'].some((f) => existsSync(path.join(langs, c, f)))) : [];
    for (const c of others) {
      const has = [existsSync(path.join(langs, c, 'narration.txt')) && 'a translation', existsSync(path.join(langs, c, `subtitles.${c}.srt`)) && 'subtitles', existsSync(path.join(langs, c, 'mix.wav')) && 'a dubbed track'].filter((x): x is string => !!x);
      const list = has.length > 1 ? `${has.slice(0, -1).join(', ')} and ${has[has.length - 1]}` : has[0];
      add('note', `languages/${c}/`, `${list}; ${c} isn't in this YouTube package (no youtube/${c}/ with a title or description): add one if ${c} is wanted on YouTube`);
    }
  }

  // tags
  const tagsFile = path.join(dir, 'tags.txt');
  if (langCode) {
    if (existsSync(tagsFile)) add('note', 'tags.txt', "YouTube keeps one tag list per video, not one per language: this one isn't uploaded (the video's is youtube/tags.txt)");
  } else if (existsSync(tagsFile)) {
    const tags = readText(tagsFile).split(/[,\n]/).map((t) => t.trim()).filter(Boolean);
    const total = tagsLength(tags);
    const dupes = tags.filter((t, i) => tags.findIndex((u) => u.toLowerCase() === t.toLowerCase()) !== i);
    if (!tags.length) add('FAIL', 'tags.txt', 'empty');
    else if (total > TAGS_MAX) add('FAIL', 'tags.txt', `${total} characters as YouTube counts them (a comma between tags, quotes around one with a space): the limit is ${TAGS_MAX}`);
    else if (tags.some((t) => /[<>]/.test(t))) add('FAIL', 'tags.txt', 'a tag has < or >, which YouTube refuses');
    else add('ok', 'tags.txt', `${tags.length} tags, ${total} of ${TAGS_MAX} characters as YouTube counts them`);
    if (dupes.length) add('warn', 'tags.txt', `repeated: ${dupes.join(', ')}`);
  } else add('note', 'tags.txt', 'none');

  // the request: the whole package, with --full (a narrower request makes some parts optional)
  // (subtitles where the video has timed narration it plays: none to give when it never does. Where it is heard
  // can't be told: whether they are needed, and where their cues go, can't be judged, and subtitles.ts won't make
  // them until that is put right. A problem for --full)
  if (narration.unsure) add(full ? 'FAIL' : 'warn', 'subtitles', `where the narration (videos/${video}/data/words.json) is heard can't be told, so the subtitles can't be judged (whether the package needs them, and where their cues go): ${narration.unsure}`);
  // (a language's own subtitles that aren't what subtitles.ts writes now, as its --print says: with nothing to write
  // (none of the narration heard, no note), or where its run keeps a file unless it holds the same bytes (none of the
  // narration heard, or only notes to write: a note left beside words no longer played, a dub's placement from
  // before or one moved past the end, an empty transcript, a timed space). That run removes nothing, and stops while
  // they are there, so they stay until deleted: never called fine. One to delete only when it is plainly the video's
  // own, as an older copy is (leave): one another video reaches is named with it, and left. Where whether they are
  // stale can't be told (that run stops), never one to delete: run it to see why, then check again. One that can't be
  // read is said by checkSrt, above)
  const judged = await byPrint, stale = judged.filter((j) => j.st.st !== 'current');
  for (const { f, c, st } of stale) {
    if (st.st === 'unknown' && (st.unread || st.unsure)) continue;
    const run = (await printedFor(proj!, video!, c)).run;
    if (st.st === 'unknown') { add('warn', relV(f), `whether these subtitles are what subtitles.ts writes now can't be told: ${st.why}. Run ${run} to see why, then check again`); continue; }
    if (st.st !== 'stale') continue;
    const it = leave(f, 'this file');
    add(full ? 'FAIL' : 'warn', relV(f), `stale: ${st.none ? `subtitles.ts writes no subtitles for ${c} now (nothing it would show is heard in the video, and there is no note), so these show words it never plays, and it removes nothing`
      : `these aren't what subtitles.ts writes for ${c} now, and it stops while they are there: where none of the narration (videos/${video}/data/words.json) is heard, or only notes would be shown, it writes its notes, or a dub's words as it places them now, only where no file holds others`}. ${it ? `${it[0].toUpperCase()}${it.slice(1)}`
      : `If the video has no speech now, delete this file${st.none ? `; if it has, ${run}` : `, then run ${run} again; if it has, subtitles.ts`} says why its words aren't heard`}`);
  }
  // (subtitles kept where subtitles.ts writes only the same bytes: its notes, or a dub's words, none of the narration
  // heard)
  const given = judged.some((j) => j.st.st === 'current' && j.st.kept) && !stale.length;
  const wantSrt = !timed ? '' : langCode ? `subtitles.${langCode}.srt` : 'subtitles.<code>.srt';
  if (langCode) {
    // (the subtitles from the language's own folder only: an older copy elsewhere doesn't count)
    const lm = ['title.txt', 'description.txt', wantSrt].filter((f) => f && !existsSync(path.join(f === wantSrt ? assets! : dir, f)));
    const named = (f: string) => f === wantSrt && assets !== dir ? relV(path.join(assets!, f)) : f;
    if (full) for (const f of lm) add('FAIL', 'package', `${named(f)} is missing${f === wantSrt ? ` (${subsCommand(proj, ['--video', `${video}`, '--lang', langCode, ...(opt('duration') ? ['--duration', opt('duration')!] : [])])} writes it)` : ''}`);
    else if (lm.length) add('note', 'package', `no ${lm.map(named).join(', ')} yet`);
    if (full && !lm.length && !narration.unsure && !stale.length) add('ok', 'package', `${langCode}: the title, the description${wantSrt ? ' and the subtitles' : given ? ' and the subtitles (none of the narration is heard: they are its dub\'s, or its notes)' : ' (no timed narration heard in the video, so no subtitles)'}${thumbs.length ? `, ${thumbs.length} thumbnail(s)` : ''}${wav ? ', the dubbed track' : ''}`);
    // (a translated sentence the video plays only part of: the subtitles may carry the whole sentence's translation
    // over what is heard of it, "No entres." over "Do ... enter.". subtitles.ts stops there unless --as-heard says
    // the translation is of what is heard, which a file can't show: a warning, never a failure)
    const srtHere = path.join(assets!, `subtitles.${langCode}.srt`);
    if (full && wantSrt && existsSync(srtHere) && proj && video) {
      for (const s of await playedInPart(path.join(proj, 'videos', video), video, proj, path.join(assets!, 'narration.txt'), langCode))
        add('warn', `subtitles.${langCode}.srt`, `${s}: check the subtitles say what is heard (a translation of the whole sentence may not: "Do not enter." with "not" cut reads "Do enter.")`);
    }
    for (const [name, [w, h, kind]] of full ? sizes : new Map()) if (w !== wantW || h !== wantH || kind !== (opts.has('jpg') ? 'JPEG' : 'PNG')) add('FAIL', 'package', `${name} is ${w}x${h} ${kind}, not the ${wantW}x${wantH} asked for`);
    return report(out, full);
  }
  if (full && wantSrt && !own.srts.length && !stagedOwn.length) {
    const c = (staged ?? own).code ?? '<code>';
    add('FAIL', 'package', `no subtitles.${c}.srt${staged ? ' in this folder' : ''}: the package has the narration's subtitles in the video's own language (${subsCommand(proj, ['--video', `${video}`, '--lang', c, ...(opt('duration') ? ['--duration', opt('duration')!] : [])])}, to languages/${c}/${staged ? ', then a copy here' : ''})`);
  }
  const missing = ['title.txt', 'description.txt', 'tags.txt'].filter((f) => !existsSync(path.join(dir, f)));
  // (the package's thumbnails are PNG, as the skill makes them; --jpg when JPEG was asked for)
  const wantKind = opts.has('jpg') ? 'JPEG' : 'PNG';
  const allRight = [...sizes.values()].every(([w, h, kind]) => w === wantW && h === wantH && kind === wantKind);
  if (full) {
    const noun = thumbs.length === 1 ? 'thumbnail' : 'thumbnails';
    if (thumbs.length < minThumbnails) {
      const needs = minThumbnails === 3 ? 'the full package has three options' : `asked for at least ${minThumbnails}`;
      add('FAIL', 'package', `${thumbs.length} ${noun}: ${needs}`);
    }
    if (thumbs.length > 3) add('note', 'package', `${thumbs.length} thumbnails: Test & Compare takes three of them`);
    for (const [name, [w, h, kind]] of sizes) {
      if (w !== wantW || h !== wantH) add('FAIL', 'package', `${name} is ${w}x${h}, not the ${wantW}x${wantH} asked for`);
      if (kind !== wantKind) add('FAIL', 'package', `${name} is ${kind}, not ${wantKind}${wantKind === 'PNG' ? ' (--jpg if JPEG was asked for)' : ''}`);
    }
    for (const f of missing) add('FAIL', 'package', `${f} is missing`);
    if (thumbs.length >= minThumbnails && !missing.length && allRight && sizes.size === thumbs.length) add('ok', 'package', `complete: ${thumbs.length === 3 ? 'three' : thumbs.length} ${wantW}x${wantH} ${wantKind} ${noun}, the title, the description and the tags`);
  } else if (missing.length || thumbs.length < 3) {
    add('note', 'package', `${thumbs.length} thumbnail(s)${missing.length ? `; no ${missing.join(', ')}` : ''} (fine for a narrower request; --full holds it to the whole package)`);
  }

  return report(out, full, thumbs.length > 0 && !decoded);
}

const shapeOf = (w: number, h: number) => { const g = (a: number, b: number): number => (b ? g(b, a % b) : a); const d = g(w, h); return `${w / d}:${h / d}`; };

function report(out: Finding[], full: boolean, undecoded = false): number {
  const pad = Math.max(...out.map((f) => f.what.length));
  for (const f of out) console.log(`${f.level.padEnd(4)}  ${f.what.padEnd(pad)}  ${f.msg}`);
  const fails = out.filter((f) => f.level === 'FAIL').length;
  if (fails) console.log(`${fails} problem(s): YouTube would refuse or ignore them${full ? ', or the package is incomplete' : ''}.`);
  else console.log(`Nothing YouTube would refuse${undecoded ? ' in what could be read (the thumbnails from their headers only: they weren\'t decoded)' : ''}. This checks limits, not whether it is good: look at the preview.`);
  return fails;
}

/** A SubRip file as YouTube reads it: plain UTF-8, numbered blocks, times in order and inside the video. */
function checkSrt(file: string, len: { seconds?: number; from: string }, add: (l: Finding['level'], w: string, m: string) => void, full = false) {
  const name = path.basename(file);
  // (one that can't be read, held open say, or a folder, is said for its language, a failure with --full, and the
  // rest is checked: never called one to upload, nor another copy one to delete, above)
  let buf: Buffer;
  try {
    const at = statSync(file);
    if (!at.isFile()) { add(full ? 'FAIL' : 'warn', name, `${at.isDirectory() ? 'is a folder' : 'isn\'t a file'}, not a subtitle file, so it wasn't checked: move it, then write the subtitles there`); return; }
    buf = readFileSync(file);
  } catch (e) { add(full ? 'FAIL' : 'warn', name, `couldn't be read (${(e as { code?: string }).code ?? (e as Error).message}), so it wasn't checked: close what holds it, then check again`); return; }
  let text: string;
  try { text = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch { add('FAIL', name, 'not UTF-8: YouTube asks for plain UTF-8'); return; }
  if (text.startsWith('\uFEFF')) { add('warn', name, 'starts with a byte-order mark: YouTube asks for plain UTF-8 without one'); text = text.slice(1); }
  const blocks = text.replace(/\r\n?/g, '\n').trim().split(/\n\s*\n/).filter((b) => b.trim());
  if (!blocks.length) { add('FAIL', name, 'no subtitles in it'); return; }
  const T = /^(\d{2}):(\d{2}):(\d{2})[,.](\d{3})\s*-->\s*(\d{2}):(\d{2}):(\d{2})[,.](\d{3})/;
  const sec = (m: RegExpExecArray, o: number) => +m[o] * 3600 + +m[o + 1] * 60 + +m[o + 2] + +m[o + 3] / 1000;
  const bad: string[] = [], warn: string[] = [];
  let prevStart = -1, prevEnd = -1, first = 0, last = 0, three = 0, marks = 0;
  blocks.forEach((b, i) => {
    const ls = b.split('\n');
    const n = /^\d+$/.test(ls[0].trim()) ? 1 : 0;
    const m = T.exec(ls[n] ?? '');
    if (!m) { bad.push(`block ${i + 1} ("${ls[0].slice(0, 30)}"): no "00:00:01,000 --> 00:00:02,500" line`); return; }
    if (!n) warn.push(`block ${i + 1} has no number`);
    else if (+ls[0] !== i + 1) warn.push(`block ${i + 1} is numbered ${ls[0].trim()}`);
    if ([m[2], m[3], m[6], m[7]].some((x) => +x > 59)) { bad.push(`block ${i + 1}: a time that isn't one (minutes and seconds run 0 to 59)`); return; }
    const a = sec(m, 1), z = sec(m, 5);
    if (z <= a) bad.push(`block ${i + 1}: ends before it starts`);
    if (a < prevStart) bad.push(`block ${i + 1} starts before block ${i}`);
    else if (a < prevEnd - 0.001) warn.push(`block ${i + 1} starts before block ${i} ends (both show at once)`);
    const lines = ls.slice(n + 1).filter((l) => l.trim());
    if (!lines.length) bad.push(`block ${i + 1} has no text`);
    if (lines.length > 2) three++;
    if (lines.some((l) => /<\/?[a-z]+[^>]*>|\{\\/i.test(l))) marks++;
    if (i === 0) first = a;
    prevStart = a; prevEnd = z; last = Math.max(last, z);
  });
  if (len.seconds !== undefined && last > len.seconds + 0.5) bad.push(`it runs to ${clock(last)}, past the video's end (${clock(len.seconds)}, from ${len.from})`);
  if (three) warn.push(`${three} subtitle(s) of three lines or more`);
  if (marks) warn.push(`${marks} subtitle(s) with style marks (<i>, {\\an8}): YouTube reads the basic form, and may show them as typed`);
  if (bad.length) add('FAIL', name, bad.slice(0, 4).join('; ') + (bad.length > 4 ? `; and ${bad.length - 4} more` : ''));
  else add('ok', name, `${blocks.length} subtitles, ${clock(first)} to ${clock(last)}, plain UTF-8 SubRip`);
  for (const w of warn.slice(0, 4)) add('warn', name, w);
}

/** A dubbed audio track (WAV): as long as the video, to a frame, as YouTube's audio tracks want it. */
function checkTrack(file: string, len: { seconds?: number; from: string }, fps: number, code: string | undefined,
                    add: (l: Finding['level'], w: string, m: string) => void) {
  const b = readFileSync(file);
  if (b.length < 44 || b.toString('ascii', 0, 4) !== 'RIFF' || b.toString('ascii', 8, 12) !== 'WAVE') { add('FAIL', 'mix.wav', 'not a WAV file'); return; }
  let o = 12, rate = 0, ch = 0, bits = 0, data = -1;
  while (o + 8 <= b.length) {
    const id = b.toString('ascii', o, o + 4), size = b.readUInt32LE(o + 4);
    if (id === 'fmt ') { ch = b.readUInt16LE(o + 10); rate = b.readUInt32LE(o + 12); bits = b.readUInt16LE(o + 22); }
    if (id === 'data') { data = Math.min(size, b.length - o - 8); break; }
    o += 8 + size + (size % 2);
  }
  if (!rate || !ch || !bits || data < 0) { add('FAIL', 'mix.wav', 'a WAV whose header is cut off or damaged'); return; }
  const d = data / (rate * ch * bits / 8);
  const desc = `${clock(d)} (${d.toFixed(3)} s), ${rate / 1000} kHz, ${ch === 2 ? 'stereo' : ch === 1 ? 'mono' : `${ch} channels`}, ${bits}-bit, ${mb(b.length)}`;
  if (len.seconds === undefined) add('note', 'mix.wav', `${desc}; the video's length is unknown (pass --duration), so it wasn't compared`);
  else if (Math.abs(d - len.seconds) > 1 / fps + 1e-6) add('FAIL', 'mix.wav', `${desc}: the video lasts ${len.seconds.toFixed(3)} s (${len.from}); an audio track is the video's length (dub.py mix makes it so)`);
  else add('ok', 'mix.wav', `${desc}, the video's length to a frame; in Studio: Languages, ${code ?? 'the language'}, Dub: Add`);
}

// ---------------------------------------------------------------------------------------------------------------

try {
  if (mode === 'shoot') await shoot();
  else if (mode === 'preview') await preview();
  else if (mode === 'niche') await niche();
  else if (mode === 'srt') await srt();
  else await check();
} catch (e) {
  server?.stop(true);
  fail(e instanceof Error ? e.message : String(e));
}
