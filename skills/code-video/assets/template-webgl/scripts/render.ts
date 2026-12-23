#!/usr/bin/env bun
// Offline renderer. Drives the preview page in headless Chrome (?export=1) for one video:
//   stills:  bun scripts/render.ts stills --t 1.5,8,12.2 [--only id1,id2] [--out dir]   (stills, sheets and posters
//            hold the pixels the video gets, the engine's final target, never a screenshot of the page)
//   sheet:   bun scripts/render.ts sheet [--from 0] [--to <end>] [--n 12] [--only ids] [--out file.png]
//            (the whole video by default), or --times a,b,c, or --cuts: frame 0, the last frame, and around every
//            cut (every time an entry starts or ends): 0.1 s before, the frame before, the cut frame, the frame
//            after, 0.1 s after, a cut per row; with --times, those frames come after them. Each thumbnail is
//            labelled with its time and scene. Thumbnails have about the area of 480x270 whatever the shape
//            (480 wide for 16:9, 270 for 9:16), in as many columns as fit ~1940 px; with --cuts a row holds the
//            five frames of a cut, so 16:9 thumbnails shrink to 383 px wide; [--cols N] [--thumb <px wide>].
//            A sheet taller than ~2000 px or bigger than 3.75 MiB goes on in <file>-2.png, <file>-3.png ..., so
//            each stays readable and reaches a model's image input as it is.
//   poster:  bun scripts/render.ts poster --t 9.5 [--out out/<video>/poster.png]   (one frame at full quality:
//            adaptive sub-frames, as the video renders it)
//   verify:  bun scripts/render.ts verify   (renders every word, cut and half second; scene, browser and WebGL errors;
//            the soundtrack against the timeline, and the timing data against the soundtrack (a song's window, in
//            the window's time, must be the file that plays); gaps; determinism: the same frame reached by
//            different seeks must give identical pixels (a difference of a rounding step is rendered again, both
//            ways, and fails only if it comes back); motion blur must not carry a scene across a hard cut)
//            -> out/<video>/verify.json (with --only: verify-only-<ids>.json, so a check of a few entries never
//            replaces the whole video's report), exit code 1 when it fails (warnings, such as a project still
//            on the template's test-card palette, don't fail it). Its renders are fixed (one sub-frame, and
//            four over the whole frame time at the cuts): --samples and --shutter don't apply.
//            It also says what changed since the verify whose report it replaces (or the one --since <report>
//            names, say a copy kept when a critic round started): the stretches whose frames differ, by the hash
//            of their pixels at every half second, cut and word start, and at the times the earlier report
//            sampled (a frame is a function of t, so an equal hash is an unchanged frame; between samples, a
//            short change can go unseen), with their scenes, a change of length (the time only one run has
//            isn't compared), and the timeline entries added, removed or moved. A frame whose hash changed with
//            each cell's sums and moments in <report>.cells within a rounding step's tolerances is counted and
//            listed apart with its time: keep that file beside a copy of the report
//   video:   bun scripts/render.ts video [--from 0] [--to <end>] [--out out/<video>/<video>.mp4]
//            first prints the file it will write: its size (the video's, times --scale), fps and length
//            the final render: --samples auto --shutter 0.2 (or video.json's "shutter") --crf 16 --preset slow
//            --tune grain --x264 aq-mode=3
//            [--noaudio] [--fps <video's>]. Only the whole video, with every entry and the full-quality path, is
//            written to <video>.mp4 by default; anything less says what it is in its name, so it can't replace
//            the final render: <video>-<from>-<to>.mp4 for a range, -only-<ids> with --only, -draft, -preview
//            --draft: a quick look to watch in a player instead: --samples 1 (no motion blur), --preset veryfast
//            --crf 23, and 720 px on its short side (1280x720 for a 1920x1080 video; a smaller video keeps its
//            size): each frame is drawn at the video's size, then shrunk on the GPU before it leaves the browser,
//            which is where a light scene's draft spends its time. Named -draft (out/<video>/<video>-draft.mp4 for
//            the whole video); any of those options given as well still wins: --draft --scale 1 keeps the video's
//            own size, for a check that reads its pixels (the critic's clips, qc.py, a crop)
//            --samples N averages N sub-frames per frame over shutter×(1/fps): motion blur + temporal AA;
//            --samples auto picks the count per frame (4, 12, 36, 108 or 324, see Engine.render)
//            [--min-samples 4] [--max-samples 324] [--tol 3]. A stateful scene can't be sampled adaptively,
//            and a scene that sets `refine = true` (it jitters its sub-frames: the realism kit's) flickers
//            with it: with --samples left out, a range that shows either renders with a fixed 12.
//            Progress: a line every 10 s, its rate and time left from the last minute (early frames say
//            little about the rest). The browser log is checked before the file takes its name: a scene
//            error or a failed request mid-run leaves no file.
//            --jobs N: in pieces of about 4 s (ends moved to a nearby cut), N browsers at once, joined without
//            re-encoding, then given the soundtrack: the same frames sooner where one render leaves the
//            machine mostly idle (a 13.5-minute 60 fps final took one browser's thread, GPU 27 %, CPU 33 %, an
//            estimated 7 h; 4 at once rendered twice the frames an hour). Each browser is a Chrome with its own
//            GPU context and memory: on a laptop, 2; with `gpu` naming SwiftShader (no GPU), none. The pieces
//            wait in <out>.pieces/ until the join. After an interruption, the same command with --resume
//            renders only the missing ones while what they're made from is unchanged (the scenes, data and
//            assets under src/, videos/ and public/, the streamed footage in footage/, the options); otherwise
//            it says what changed and stops.
//            Without --resume, pieces of the same render stop the run instead of being thrown away. Where two
//            pieces meet, the frame rendered after a jump is compared with the one rendered straight on: a
//            difference means a scene there depends on what was drawn before it. A streamed shot made again
//            while the pieces render (scripts/shot.ts) stops the run before the join: each browser opened it
//            when its page loaded, so pieces could show two versions of it
//            A shot's draft (scripts/shot.ts: a shot with two tiers, made at its draft) is never the final
//            render, nor is a review take, the same thing made by the project's own capture command (its
//            footage/<shot>/manifest.json says "tier": "draft"): a video the final render's name would get, and a
//            poster, refuse while the page opens one, whatever its size and --scale, until its final is made (bun
//            scripts/shot.ts make --final <shot>, or the capture command run at the final's size and sampling),
//            and refuse a final under what this render needs: fewer pixels than its "size1x" times --scale, or
//            fewer "samples" or less "supersample" than its manifest's "final" asks for. --accept <shot,...>
//            renders those shots as they are, once the director has accepted them so. A range, --only, --draft and
//            --as-preview, stills, sheets and verify render every take as it is and say which are for review. A
//            manifest without a "tier" is no review take (a recording, a capture kept as it is)
//   perf:    bun scripts/render.ts perf --from 0 --to 5 [--only ids] [--samples 1]   (ms per frame: what the preview pays,
//            on the scenes' preview path, the engine's own share of it, and what an export pays on their
//            full-quality path, with the readback; a video frame also pays the transfer to ffmpeg and the encode)
//   gpu:     bun scripts/render.ts gpu   (the GPU Chrome renders with: on a laptop with two, the discrete one, since
//            Chrome starts with --force_high_performance_gpu; left to itself it sometimes took the integrated one,
//            several times slower on a heavy scene)
//   link:    bun scripts/render.ts link [--video <video>] [--t <seconds>]   (the live preview's link, to give the
//            director: http://127.0.0.1:<port>/?v=<video>&t=<seconds>, no &t= without --t. <port> is the first of
//            5173-5199, where the preview serves, whose dev server serves this folder: 5173 is Vite's default, so
//            another app or another project's preview may hold it. Starts no server and no browser. Exit code 1
//            when none serves this project: run preview, which starts one)
//   preview: bun scripts/render.ts preview [--video <video>] [--t <seconds>] [--stop]   (link, starting this project's
//            preview first when none runs: the project's own Vite, in a process of its own that outlives this
//            command, your turn and the shell that ran it, on the first free port of 5173-5199, its output in
//            .audara-cache/preview.log. It waits until the server answers for this folder, 20 s at most (exit
//            code 1 and the end of that log when it doesn't), then prints the link, after a line asking the agent
//            to post it to the director (link prints the link alone). Starts no browser. --stop
//            ends this project's preview, the dev servers of this folder on those ports and nothing else)
// Every mode (link and preview take only --video and --size):
//   --video <video> which video (default: the only one, else the first that isn't `example`, else `example`)
//   --only a,b      load only these timeline entries (the others render black)
//   --scale N       N x the video's size (--scale 2: 3840x2160 for a 1920x1080 video): stills, posters and
//                   videos come out at that physical size
//   --fps N         another frame rate than video.json's (frameIdx() follows it)
//   --size WxH      the video in another format (--size 1080x1920: a vertical version of a 16:9 video): the
//                   same timeline, sound and data, its scenes laid out for that frame (they read W and H, so
//                   they recompose, never crop), and everything written under out/<video>/<W>x<H>/ (verify.json,
//                   stills, sheets, <video>.mp4), so nothing of the video's own format is replaced. link and
//                   preview give the preview's link to that format (&size=WxH). Every mode makes that folder,
//                   and the preview's format menu offers each one it finds. A size with the video's own
//                   shape is refused: that is the same picture at another size (--scale), not a format
//   --samples, --shutter  sub-frames per frame (default 1, but auto for video and poster) and the shutter
//                   they spread over, as a fraction of the frame time (default: video.json's "shutter", else
//                   0.2; 0.5 is film's 180 degrees: more blur); every mode but verify
//   --as-preview    draw the scenes' preview path (ctx.export false, as the live preview does) instead of their
//                   full-quality one: put a heavy scene's cheaper preview beside its render, which must show the
//                   same picture, only cleaner (perf times both paths either way). Its output gets names of its
//                   own (stills-preview/, verify-preview.json, ...-preview.png and .mp4), so it lands beside
//                   the full-quality one instead of replacing it
//   --url <server>  render through a running dev server of this project instead of a private one (a private
//                   server never reloads: a file saved by anyone mid-run can't break the run)
//   --headed        show the browser
// CHROME_PATH (environment): the Chrome to drive. CHROME_FLAGS: extra Chrome flags, space-separated, after the
//   default ones (CHROME_FLAGS=--force_low_power_gpu: the integrated GPU instead)
// Output goes under out/<video>/ unless --out says otherwise.
// (playwright-core itself is loaded by launch(), when a browser is needed: link and preview need none, and
// start in less than half the time without it)
import type { Browser, Page } from 'playwright-core';
import { closeSync, existsSync, lstatSync, mkdirSync, openSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const argv = process.argv.slice(2);
const MODES = ['stills', 'sheet', 'poster', 'verify', 'video', 'perf', 'gpu', 'link', 'preview'];
const mode = argv[0] && !argv[0].startsWith('--') ? argv[0] : 'stills';
const opt = (k: string, d?: string) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : d; };
const flag = (k: string) => argv.includes(`--${k}`);
/**
 * Every option a mode reads (the header describes them). Anything else stops the run: ignored, an option this
 * copy doesn't know yet (--size on a render.ts older than it) would render something else under the same name.
 */
const OPTIONS = new Set(['accept', 'as-preview', 'cols', 'crf', 'cuts', 'draft', 'fps', 'from', 'headed', 'jobs', 'max-samples', 'min-samples',
  'n', 'noaudio', 'only', 'out', 'preset', 'resume', 'samples', 'scale', 'shutter', 'since', 'size', 'stop', 't', 'thumb', 'times',
  'to', 'tol', 'tune', 'url', 'video', 'x264']);
/** The options that take no value; every other one is followed by its value. */
const FLAGS = new Set(['as-preview', 'cuts', 'draft', 'headed', 'noaudio', 'resume', 'stop']);
/** video --jobs N: browsers rendering pieces at once (0: one render, as without the option). Set in main(). */
let JOBS = 0;
const PROJECT = path.resolve(import.meta.dir, '..');

class Fail extends Error {}
/** Stop with a message that says what to do (no stack trace). */
const fail = (msg: string): never => { throw new Fail(msg); };
/** A number option (or its default), or a message that says what's wrong with it. */
const num = (k: string, d: string) => {
  const s = opt(k, d) ?? '', x = Number(s);
  if (!s.trim() || !Number.isFinite(x)) fail(`--${k} ${s}: not a number`);
  return x;
};
/** A whole-number option of at least `min` (or its default). */
const int = (k: string, d: string, min = 1) => {
  const x = num(k, d);
  if (!Number.isInteger(x) || x < min) fail(`--${k} ${opt(k, d)}: a whole number${min > 0 ? ` from ${min} up` : ''}`);
  return x;
};
/** A comma-separated list of times in seconds. */
const timesOf = (k: string, s: string) => s.split(',').map((x) => {
  const v = Number(x.trim());
  if (!x.trim() || !Number.isFinite(v)) fail(`--${k} ${s}: '${x}' is not a time in seconds`);
  return v;
});

// ------------------------------------------------------------------ which video
function listVideos() {
  const dir = path.join(PROJECT, 'videos');
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(path.join(dir, d.name, 'video.json')))
    .map((d) => d.name)
    .sort();
}
/**
 * A project file's text, without the byte-order mark Windows PowerShell 5.1 puts at the start of every file
 * it writes as UTF-8 (Set-Content -Encoding utf8), which JSON.parse refuses.
 */
const projectText = (rel: string) => readFileSync(path.join(PROJECT, rel), 'utf8').replace(/^\uFEFF/, '');
/** A video.json that isn't JSON stops here, by name (the page would only fail to boot). */
function checkVideoJson(name: string) {
  const f = `videos/${name}/video.json`;
  try { JSON.parse(projectText(f)); }
  catch (e) { fail(`${f} is not valid JSON: ${(e as Error).message}`); }
}
/** The preview's rule (src/video.ts): the only video, else the first that isn't `example`, else `example`. */
const defaultVideo = (names: string[]) => (names.length <= 1 ? names[0] : names.find((n) => n !== 'example') ?? 'example');

const SCALE = Math.max(1, Math.round(+opt('scale', '1')!));
/**
 * --size <w>x<h>: the video in another format (a 9:16 version of a 16:9 one, say): the same timeline, sound
 * and data, its scenes laid out for that frame (they read W and H), written under out/<video>/<w>x<h>/ so
 * nothing of the video's own format is replaced. The size video.json already has is no override. Set in
 * main(), where a bad value can be reported.
 */
let SIZE: [number, number] | null = null;
function parseSize(video: string) {
  const s = opt('size');
  if (s === undefined) return;
  const m = /^(\d+)x(\d+)$/.exec(s.trim()), w = m ? +m[1]! : 0, h = m ? +m[2]! : 0;
  if (!(w >= 16 && h >= 16 && w % 2 === 0 && h % 2 === 0)) fail(`--size ${s}: <width>x<height> in even whole pixels (H.264 needs even sizes), e.g. 1080x1920`);
  const own = (JSON.parse(projectText(`videos/${video}/video.json`)) as { size?: unknown }).size;
  const [ow, oh] = Array.isArray(own) && own.length === 2 ? (own as number[]) : [1920, 1080];
  if (w === ow && h === oh) return;
  // (the same shape at another size is the same picture bigger or smaller, not another format: scenes are
  // laid out in the video's own pixels, so --scale makes it bigger and nothing makes it smaller)
  if (Math.abs(w / h - ow! / oh!) < 0.001)
    fail(`--size ${w}x${h} has the video's own shape (${ow}x${oh}): that is the same picture at another size, not another format. --scale 2 renders it at twice the size; a smaller file is an encode of the render (ffmpeg -vf scale=...)`);
  SIZE = [w, h];
}
const sizeTag = () => (SIZE ? `${SIZE[0]}x${SIZE[1]}` : null);
/** A quick look at a video: one sub-frame, a fast encode (see the header). */
const DRAFT = flag('draft');
/** The scenes' preview path (ctx.export false) instead of their full-quality one. */
const AS_PREVIEW = flag('as-preview');
/** A draft's short side, in px, unless --scale says its size. */
const DRAFT_SIDE = 720;
/** The size a video's frames leave the page at when it isn't the size they are drawn at (a draft's); null: as drawn. Set in main(). */
let SENT: [number, number] | null = null;
/** A frame of w x h at DRAFT_SIDE px on its short side, in even px (H.264); null when it is no bigger than that. */
function draftSize(w: number, h: number): [number, number] | null {
  const k = DRAFT_SIDE / Math.min(w, h);
  return k < 1 ? [2 * Math.round(w * k / 2), 2 * Math.round(h * k / 2)] : null;
}
/** --accept: the shots the director accepted as they are, for a final render or a poster. */
const ACCEPTED = (opt('accept') ?? '').split(',').map((s) => s.trim()).filter(Boolean);
type Sampling = number | { min: number; max: number; tol: number };
/**
 * Sub-frames per frame: --samples N (fixed) or --samples auto [--min-samples 4] [--max-samples 324] [--tol 3]
 * (adaptive, see Engine.render). The modes that make the final picture (video, poster) default to auto, so
 * the final render gets real motion blur without anyone remembering a flag; a draft and the modes for
 * looking (stills, sheet, verify, perf) to 1: crisp, and fast. Set in main(), where a bad value can be reported.
 */
let SAMPLES: Sampling = 1;
/**
 * The shutter, as a fraction of the frame time, in every mode: --shutter, else the video's own (video.json's
 * "shutter", read in main() once the video is known), else 0.2 (sub-frames spread over a fifth of a frame).
 */
let SHUTTER = 0.2;
/**
 * video.json's "shutter": null when the video has none. Any other value than a number from 0 to 1 throws, as
 * src/video.ts reports it on the page: checked here too, since a project's scripts and src can be of different
 * versions, and an older page would let the value pass unread.
 */
function ownShutter(video: string): number | null {
  const s = (JSON.parse(projectText(`videos/${video}/video.json`)) as { shutter?: unknown } | null)?.shutter;
  if (s === undefined) return null;
  if (typeof s === 'number' && s >= 0 && s <= 1) return s;
  throw new Error(`videos/${video}/video.json: "shutter" must be a number from 0 to 1, the fraction of each frame's time the motion blur spans (0.2 by default; 0.5 is film's 180 degrees). It is ${JSON.stringify(s)}.`);
}
const SAMPLES_GIVEN = opt('samples') !== undefined;
/** A range showing a stateful or a refine scene, rendered without --samples: this many fixed sub-frames instead of auto. */
const FIXED_SAMPLES = 12;
function parseSampling() {
  const s = opt('samples', (mode === 'video' && !DRAFT) || mode === 'poster' ? 'auto' : '1')!;
  SAMPLES = s === 'auto' ? { min: int('min-samples', '4'), max: int('max-samples', '324'), tol: num('tol', '3') } : int('samples', s);
  SHUTTER = num('shutter', '0.2');
  if (SHUTTER < 0 || SHUTTER > 1) fail(`--shutter ${SHUTTER}: a fraction of the frame time, from 0 to 1 (0.2 is a fifth of a frame)`);
}
/** How a sampling setting reads in a message. */
const describeSampling = (s: Sampling) => (typeof s === 'number'
  ? `${s} sub-frame${s === 1 ? ' per frame (no motion blur)' : `s per frame, shutter ${SHUTTER}`}`
  : `adaptive sub-frames (${s.min}–${s.max} per frame, tol ${s.tol}), shutter ${SHUTTER}`);
const hist = (h: Record<string, number>) => Object.entries(h).sort((a, b) => +a[0] - +b[0]).map(([k, v]) => `${k}:${v}`).join(' ');

/** What the page reports about the video (window.__audara). */
interface Info {
  video: string; title: string; duration: number; durationSource: string; fps: number;
  width: number; height: number; logicalWidth: number; logicalHeight: number; scale: number;
  audio: { file: string; at: number; from: number; dur: number; fadeOut?: number; trimmed?: boolean }[] | null;
  timeline: { id: string; start: number; end: number }[];
  errors: string[]; warnings: string[];
  /** What the scenes see as ctx.export (false with --as-preview). */
  exporting: boolean;
}

// ------------------------------------------------------------------ dev server
const samePath = (a: string, b: string) => {
  const n = (p: string) => path.resolve(p).replace(/[\\/]+$/, '');
  return process.platform === 'win32' ? n(a).toLowerCase() === n(b).toLowerCase() : n(a) === n(b);
};

/**
 * What a server says at GET /__audara: the folder it serves and its process (a vite.config.ts older than
 * `preview` doesn't say), from a dev server of a project like this one (vite.config.ts); 'another app' from
 * anything else; 'no answer' when something took the connection but said nothing in time; null when nothing
 * listens there.
 */
type Served = { root: string; pid?: number };
type Answer = Served | 'another app' | 'no answer' | null;
/** Asks the server at `url`, waiting `ms` at most. */
async function askServer(url: string, ms: number): Promise<Answer> {
  try {
    const r = await fetch(`${url}/__audara`, { signal: AbortSignal.timeout(ms) });
    const j = r.ok && (r.headers.get('content-type') ?? '').includes('json') ? ((await r.json().catch(() => null)) as { root?: unknown; pid?: unknown } | null) : null;
    return typeof j?.root === 'string' ? { root: j.root, ...(typeof j.pid === 'number' ? { pid: j.pid } : {}) } : 'another app';
  } catch (e) { return (e as Error)?.name === 'TimeoutError' ? 'no answer' : null; }
}

/** true: a dev server of this project; false: a server of something else; null: nothing there. */
async function servesThisProject(url: string): Promise<boolean | null> {
  const a = await askServer(url, 1500);
  return a && typeof a === 'object' ? samePath(a.root, PROJECT) : a === 'another app' ? false : null;
}

/**
 * The dev server a run renders through. `deps()`: the version of its pre-bundled dependencies (the `?v=` on
 * their URLs), which changes when it re-bundles them in a way a loaded page can't follow; unknown (undefined)
 * for a server given with --url.
 */
interface Server { url: string; stop: () => void; deps: () => string | undefined }

async function ensureServer(): Promise<Server> {
  const given = opt('url')?.replace(/\/+$/, '');
  if (given) {
    const ok = await servesThisProject(given);
    if (ok === null) fail(`nothing answers at ${given} (--url): start the preview (bun scripts/render.ts preview) or leave --url out`);
    if (!ok) fail(`the server at ${given} serves another project, not ${PROJECT}: leave --url out to start a private server`);
    return { url: given, stop: () => {}, deps: () => undefined };
  }
  // A private server for every run: no live reload or file watching, so a file saved mid-run (by you, the
  // director or another agent) can't reload the page under it; a preview's server would. It runs in this
  // process through Vite's API (well under a second): a child `bunx vite` survives its parent on Windows
  // (bunx starts node, and killing bunx leaves node running), so nothing is spawned.
  process.env.AUDARA_NO_HMR = '1'; // (read by vite.config.ts)
  let vite: typeof import('vite');
  try { vite = await import('vite'); } catch { return fail(`vite is not installed in ${PROJECT}: run "bun install" there first`); }
  // A scene that doesn't parse or imports a package that isn't installed, in any video, stops Vite's
  // dependency scan (vite.config.ts), which says so with a stack trace: this run reports its own scenes'
  // errors, and loads its page again if a dependency turns up late (openPage).
  const logger = vite.createLogger('error');
  const logError = logger.error;
  logger.error = (msg, o) => { if (!msg.includes('Failed to run dependency scan')) logError(msg, o); };
  // (its own dependency cache: under Bun its config hash differs from `bunx vite`'s, and sharing
  // node_modules/.vite would re-optimize the deps under a running preview)
  const server = await vite.createServer({
    root: PROJECT, cacheDir: path.join(PROJECT, 'node_modules', '.vite-render'), logLevel: 'error', customLogger: logger, clearScreen: false,
    server: { port: 0, strictPort: true, watch: null },
  });
  await server.listen();
  const url = server.resolvedUrls?.local[0]?.replace(/\/$/, '');
  if (!url || !(await servesThisProject(url))) fail('the private dev server did not start');
  // (not awaited: closing can stall under Bun, and the process exits right after)
  return { url: url!, stop: () => { void server.close(); }, deps: () => server.environments.client.depsOptimizer?.metadata.browserHash };
}

/**
 * Where the live preview serves: on 127.0.0.1 alone (vite.config.ts binds it there, so `localhost` may reach
 * another app on the same port), at 5173 or, when that is taken, the next free port.
 */
const PREVIEW_HOST = '127.0.0.1', PREVIEW_PORTS = Array.from({ length: 27 }, (_, i) => 5173 + i);
const PREVIEW_RANGE = `${PREVIEW_HOST}, ports ${PREVIEW_PORTS[0]}-${PREVIEW_PORTS.at(-1)}`;
/** What the preview started by `preview` prints (.audara-cache/ is git-ignored, and the preview doesn't watch it). */
const PREVIEW_LOG = path.join(PROJECT, '.audara-cache', 'preview.log');

/** Every preview port asked at once, each with a short timeout (one where nothing listens refuses at once). */
const askPorts = () => PREVIEW_PORTS.map((port) => askServer(`http://${PREVIEW_HOST}:${port}`, 500));
/** A dev server of this folder. */
const servesThis = (a: Answer): a is Served => !!a && typeof a === 'object' && samePath(a.root, PROJECT);
/**
 * A dev server of this folder, under this path or another: a server started in it by its 8.3 short name
 * (JOHNSM~1, common in %TEMP%) answers with that name, and refuses every page there (Vite's 403).
 */
const servesHere = (a: Answer): a is Served => { try { return !!a && typeof a === 'object' && samePath(realpathSync.native(a.root), PROJECT); } catch { return false; } };
/** This project's preview: the lowest port whose dev server serves this folder, and what it said; null when none does. */
async function thisPreview(asked = askPorts()) {
  for (const [i, a] of asked.entries()) {
    const r = await a;
    if (servesThis(r)) return { port: PREVIEW_PORTS[i]!, ...r };
  }
  return null;
}
/** --t: the one time a link starts at, or null. */
function linkTime() {
  const t = opt('t') === undefined ? null : timesOf('t', opt('t')!);
  if (t && (t.length !== 1 || t[0]! < 0)) fail(`--t ${opt('t')}: a link starts at one time, in seconds from 0`);
  return t ? t[0]! : null;
}
/** The link to give the director (t as the preview writes it into its own links). */
const linkTo = (port: number, video: string, t: number | null) =>
  `http://${PREVIEW_HOST}:${port}/?${new URLSearchParams({ v: video, ...(SIZE ? { size: sizeTag()! } : {}), ...(t === null ? {} : { t: String(+t.toFixed(3)) }) })}`;

/**
 * link: the address of this project's live preview, at --t when given; the lowest port that serves this
 * folder wins. When none does, exit code 1, with what holds those ports instead.
 */
async function link(video: string) {
  const t = linkTime(), asked = askPorts();
  const found = await thisPreview(asked);
  if (found) return void console.log(linkTo(found.port, video, t));
  const said = await Promise.all(asked);
  /** The ports whose answer `is` picks, in a few words ('5175 and 5176 are ...'), or nothing. */
  const held = (is: (a: Answer) => boolean, one: string, many: string) => {
    const ps = PREVIEW_PORTS.filter((_, i) => is(said[i]!));
    return !ps.length ? [] : [ps.length > 1 ? `${ps.slice(0, -1).join(', ')} and ${ps.at(-1)} ${many}` : `${ps[0]} ${one}`];
  };
  const stale = (it: string) => `(such as its 8.3 short name, under which Vite refuses every page): \`bun scripts/render.ts preview --stop\` stops ${it}`;
  const what = [
    ...held((a) => a === 'another app', 'serves another app', 'serve other apps'),
    ...held((a) => !!a && typeof a === 'object' && !servesHere(a), "is another project's preview", "are other projects' previews"),
    ...held((a) => a === 'no answer', 'took the connection but did not answer', 'took the connection but did not answer'),
    ...held(servesHere, `serves this folder through another path ${stale('it')}`, `serve this folder through other paths ${stale('them')}`),
  ];
  fail(`no preview of this project is running: run \`bun scripts/render.ts preview --video ${video}${SIZE ? ` --size ${sizeTag()}` : ''}${t === null ? '' : ` --t ${+t.toFixed(3)}`}\` yourself (the director doesn't run commands); it starts one that keeps running, and prints its link\n`
    + `  ${what.length ? `On ${PREVIEW_HOST}, ${what.join('; ')}.` : `Nothing answers on ${PREVIEW_RANGE}.`}`);
}

/**
 * Why no preview can start here, when every one of the preview's ports is taken, and by what; null while one is
 * free. A preview keeps running until it is stopped, so the ones nobody watches any more hold the ports. With all
 * of them held, Vite started on the next port up, where neither `preview` nor `link` looks: the start read as a
 * 20-second timeout, and sessions went around it (Vite by hand on a port of their own, a wider range in the
 * project's copy of this file). Which previews can go is the director's to say. The last line says it all by
 * itself, after the list: this command's output is read through `| tail`, and the app shows its end.
 */
function portsTaken(said: Answer[]): string | null {
  if (!said.length || said.some((a) => a === null)) return null;
  // (nothing answered anywhere, only timeouts: this machine's own address may not be reachable from here, a
  // sandbox say, which isn't ports taken; the start below says what it finds)
  if (said.every((a) => a === 'no answer')) return null;
  const previews = said.flatMap((a, i) => (a && typeof a === 'object' ? [`  ${PREVIEW_PORTS[i]}  ${a.root}`] : []));
  const apps = said.length - previews.length;
  const by = [...(previews.length ? [`${previews.length} by other projects' previews`] : []), ...(apps ? [`${apps} by other apps`] : [])].join(' and ');
  const taken = `all ${said.length} of the preview's ports (${PREVIEW_RANGE}) are taken, ${by}`;
  return previews.length
    ? `the preview can't start: ${taken}. The previews, by port and the folder each serves:\n${previews.join('\n')}\n`
      + `No preview was started: ${taken}. A preview keeps running until it is stopped, so the ones nobody watches any more hold the ports: tell the director which projects hold them (listed above) and ask which can stop; \`bun scripts/render.ts preview --stop\`, run in such a project's folder, frees its port. Then run this command again.`
    : `the preview can't start: ${taken}. Ask the director which of those apps can close, then run this command again.`;
}

/** The last lines of a log, indented, for a message; stack frames left out (the error above them says more). */
function logTail(file: string, n = 15) {
  let lines: string[] = [];
  try { lines = readFileSync(file, 'utf8').split(/\r?\n/).filter((l) => l.trim() && !/^\s+at /.test(l)); } catch {}
  return lines.length ? lines.slice(-n).map((l) => `  ${l}`).join('\n') : '  (empty)';
}

/**
 * Windows: makes every handle of this process non-inheritable, so the process it starts next gets its stdio
 * and nothing else. libuv starts a process with bInheritHandles=TRUE, which hands it every inheritable handle
 * of its parent. Bun makes its own std handles non-inheritable, but a shell that runs this command can pass
 * handles of its own: Windows PowerShell passes the pipe its caller reads the output from. A Vite that
 * inherited that pipe kept it open as long as it ran, so a caller that reads the output to its end (Codex
 * runs commands through PowerShell) waited for the preview to stop. Returns why it couldn't, or nothing.
 */
async function inheritNothing(): Promise<string | undefined> {
  try {
    const { dlopen, FFIType } = await import('bun:ffi');
    const k = dlopen('kernel32.dll', {
      GetProcessHandleCount: { args: [FFIType.i64, FFIType.ptr], returns: FFIType.bool },
      GetHandleInformation: { args: [FFIType.u64, FFIType.ptr], returns: FFIType.bool },
      SetHandleInformation: { args: [FFIType.u64, FFIType.u32, FFIType.u32], returns: FFIType.bool },
    });
    try {
      // (the arrays themselves go to each call, which takes their address then: an address kept from ptr()
      // goes stale if the array's storage moves)
      const count = new Uint32Array(1), flags = new Uint32Array(1);
      if (!k.symbols.GetProcessHandleCount(-1, count)) return 'GetProcessHandleCount failed';
      // (handles are multiples of 4: the scan stops once it has met them all, or at a bound far past them)
      for (let h = 4, seen = 0; seen < count[0]! && h < 1 << 22; h += 4) {
        if (!k.symbols.GetHandleInformation(h, flags)) continue;
        seen++;
        if (flags[0]! & 1 && !k.symbols.SetHandleInformation(h, 1, 0)) return `handle 0x${h.toString(16)} stays inheritable`;
      }
    } finally { k.close(); }
  } catch (e) { return (e as Error).message; }
}

/**
 * preview: link, starting this project's preview first when none runs. It runs the project's own Vite
 * (node_modules/vite, on node when there is one, as `bunx vite` would, else on bun) in a process of its own:
 * detached (a process group of its own, and on Windows no console), its output in PREVIEW_LOG, not waited
 * for, and holding no handle of this process but that log (inheritNothing), so whatever reads this command's
 * output gets to its end when the command ends. A host ends a turn by killing the shell's process tree
 * (taskkill /T /F on Windows); once this command is done, Vite is no longer in that tree, and it keeps
 * serving. It is found as link finds it, by asking the ports until one answers for this folder.
 */
async function preview(video: string) {
  const t = linkTime();
  // (said where the link is printed, whether this started the server or found it running, as a new session
  // does: sessions that read it only in the skill often held it back for 20 to 90 minutes. The director runs
  // this too, so it names who it's for; the link stays the last line, for a `| tail -1`. `link` prints the
  // link alone)
  const share = (port: number) => {
    console.log('(For the agent at work here: post this link to the director in a message now; they watch the build grow there.)');
    console.log(linkTo(port, video, t));
  };
  const asked = askPorts();
  const found = await thisPreview(asked);
  if (found) return share(found.port);
  // (no port left for it: said now, with what holds them, instead of a Vite that starts where nothing looks)
  const taken = portsTaken(await Promise.all(asked));
  if (taken) fail(taken);
  const vite = path.join(PROJECT, 'node_modules', 'vite');
  let bin: unknown;
  try { bin = (JSON.parse(readFileSync(path.join(vite, 'package.json'), 'utf8')) as { bin?: unknown }).bin; }
  catch { return fail(`vite is not installed in ${PROJECT}: run "bun install" there first`); }
  const entry = path.join(vite, typeof bin === 'string' ? bin : (bin as Record<string, string> | undefined)?.vite ?? 'bin/vite.js');
  let out: number;
  try { mkdirSync(path.dirname(PREVIEW_LOG), { recursive: true }); out = openSync(PREVIEW_LOG, 'w'); }
  catch (e) { return fail(`can't write the preview's log, ${PREVIEW_LOG}: ${(e as Error).message}`); }
  // (a log without color codes; and AUDARA_NO_HMR would stop the preview reloading when a file changes)
  const env: Record<string, string | undefined> = { ...process.env, NO_COLOR: '1' };
  delete env.AUDARA_NO_HMR;
  const kept = process.platform === 'win32' ? await inheritNothing() : undefined;
  if (kept) console.error(`render.ts: this process's handles stay inheritable (${kept}): whatever reads this command's output to its end may wait until the preview stops`);
  const server = Bun.spawn([Bun.which('node') ?? process.execPath, entry], { cwd: PROJECT, env, stdio: ['ignore', out, out], detached: true, windowsHide: true });
  closeSync(out);
  server.unref();
  const t0 = Date.now();
  for (;;) {
    await Bun.sleep(250);
    const up = await thisPreview();
    if (up) {
      // (--stop ends the process the server names: a vite.config.ts older than `preview` names none)
      const until = up.pid === undefined
        ? `until process ${server.pid} is ended (this project's vite.config.ts, older than render.ts's preview, doesn't say which process serves it, so \`preview --stop\` can't stop it)`
        : 'until `bun scripts/render.ts preview --stop`';
      console.log(`started this project's preview (Vite on port ${up.port}, process ${up.pid ?? server.pid}; its log: .audara-cache/preview.log). It keeps running after this command and your turn, ${until}.`);
      return share(up.port);
    }
    const code = server.exitCode;
    if (code === null && Date.now() - t0 < 20000) continue;
    if (code === null) server.kill();
    fail(`the preview did not start: ${code === null ? `Vite didn't answer for this folder on ${PREVIEW_RANGE} within 20 s, so it was stopped` : `Vite exited (code ${code})`}. The end of its log, .audara-cache/preview.log (stack frames left out):\n${logTail(PREVIEW_LOG)}`);
  }
}

/**
 * preview --stop: ends this project's preview: every dev server of this folder on the preview's ports (under
 * this path or another), through the process it names. Another app or project is never touched.
 */
async function stopPreview() {
  const said = await Promise.all(askPorts());
  const ours = PREVIEW_PORTS.flatMap((port, i) => { const a = said[i]!; return servesHere(a) ? [{ port, pid: a.pid }] : []; });
  if (!ours.length) return void console.log(`no preview of this project is running on ${PREVIEW_RANGE}: nothing to stop`);
  for (const { port, pid } of ours) {
    if (pid === undefined)
      fail(`the dev server on port ${port} serves this folder but doesn't say which process it is (its vite.config.ts is older than render.ts's preview): stop it where it was started, or end the process that listens on ${PREVIEW_HOST}:${port}`);
    try { process.kill(pid!); }
    catch (e) { fail(`could not stop this project's preview on port ${port} (process ${pid}): ${(e as Error).message}`); }
    for (let k = 0; servesHere(await askServer(`http://${PREVIEW_HOST}:${port}`, 500)); k++) {
      if (k === 50) fail(`process ${pid} was told to stop, but port ${port} still serves this folder`);
      await Bun.sleep(100);
    }
    console.log(`stopped this project's preview on port ${port} (process ${pid})`);
  }
}

// ------------------------------------------------------------------ browser
async function launch(): Promise<Browser> {
  const { chromium } = await import('playwright-core');
  // (--force_high_performance_gpu: on a laptop with two GPUs, Chrome on Windows sometimes draws on the integrated
  // one, whatever WebGL asks; one final render ran there at 1.1 fps, against 3.7 on the discrete one)
  const args = ['--force_high_performance_gpu', '--enable-gpu-rasterization', '--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'];
  if (process.env.CHROME_FLAGS) args.push(...process.env.CHROME_FLAGS.split(/\s+/).filter(Boolean));
  const exe = process.env.CHROME_PATH;
  try {
    return await chromium.launch({ ...(exe ? { executablePath: exe } : { channel: 'chrome' }), headless: !flag('headed'), args });
  } catch (e) {
    const msg = String((e as Error).message ?? e);
    if (/not found|doesn't exist|no such file|ENOENT|executable/i.test(msg))
      fail(`Google Chrome not found${exe ? ` at CHROME_PATH=${exe}` : ''}. Install it (Windows: winget install Google.Chrome; macOS: brew install --cask google-chrome; Linux: the .deb or .rpm from https://www.google.com/chrome/), or set CHROME_PATH to a Chrome or Chromium executable.\n  (${msg.split('\n')[0]})`);
    throw e;
  }
}

/** three.js's warning when a second copy of it loads: instanceof fails between objects of the two. */
const SECOND_THREE = /Multiple instances of Three\.js/i;
/** What that warning means once the reload (openPage) didn't clear it, and how to fix it. */
const SECOND_THREE_FIX = "Two copies of three.js loaded, so objects made by one fail the other's instanceof checks (a model draws black): something imports three.js by a second path (three/src/..., a URL, a package that brings its own copy). Import it only as 'three', and its addons as 'three/addons/...'; for a package's own copy, add resolve: { dedupe: ['three'] } to vite.config.ts. If nothing does, delete node_modules/.vite-render (the renders' dependency cache) and run again.";
/**
 * Browser log lines that mean something went wrong: errors, failed requests, WebGL errors (a draw the GPU
 * refused), a second copy of three.js.
 */
const isProblem = (l: string) => /^\[(error|pageerror|http |request failed)/.test(l) || /GL_INVALID|WebGL: INVALID|CONTEXT_LOST/.test(l) || SECOND_THREE.test(l);

/** The page for one video, booted; `preview`: the scenes draw their preview path (ctx.export false). */
async function openPage(browser: Browser, server: Server, video: string, preview = AS_PREVIEW) {
  // (the viewport is set to the video's logical size once the page has said what it is)
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const logs: string[] = [];
  // (the streamed shots this page opens: each reads footage/<shot>/manifest.json at the project root once, as its
  // scenes start, and what it read names the version it plays, whatever a make publishes after)
  const reads = shotReads(server.url);
  page.on('response', (r) => { try { reads.seen(r.url(), () => r.text()); } catch {} });
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') logs.push(`[${m.type()}] ${m.text()}`); });
  page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
  // (a console error names only the network error, net::ERR_NO_BUFFER_SPACE say: this names what failed to
  // load; a request the page abandoned itself, as a media element does, is no failure)
  page.on('requestfailed', (r) => { const why = r.failure()?.errorText ?? ''; if (!/ERR_ABORTED/.test(why)) logs.push(`[request failed] ${r.url()}: ${why}`); });
  page.on('response', async (r) => {
    if (r.status() < 400) return;
    const i = logs.push(`[http ${r.status()}] ${r.url()}`) - 1;
    // (a module the dev server can't compile answers 500 with the compiler's message inside; the browser
    // doesn't keep the body of a failed module, so ask again)
    if (r.status() !== 500) return;
    const body = await fetch(r.url()).then((x) => x.text()).catch(() => '');
    try {
      const why = (JSON.parse(/const error = (\{.*\})\s*$/m.exec(body)?.[1] ?? '{}') as { message?: string }).message;
      if (why) logs[i] += `: ${why.replace(/\s+/g, ' ').slice(0, 300)}`;
    } catch {}
  });
  const q = new URLSearchParams({ export: '1', v: video });
  if (preview) q.set('preview', '1');
  if (opt('only')) q.set('only', opt('only')!);
  if (SCALE !== 1) q.set('scale', String(SCALE));
  if (opt('fps')) q.set('fps', opt('fps')!);
  if (SIZE) q.set('size', sizeTag()!);
  for (let load = 1; ; load++) {
    const deps = server.deps();
    await page.goto(`${server.url}/?${q}`);
    // ready, or an error the page reports; a page that never boots (a module that doesn't compile, a broken
    // import) says why only in the browser log: give up 30 s after the first problem there
    const t0 = Date.now();
    let problemAt = 0;
    for (;;) {
      const st: string = await page.evaluate(() => { const a = (window as any).__audara; return a?.ready ? 'ready' : a?.error ? 'error' : ''; }).catch(() => '');
      if (st) break;
      if (!problemAt && logs.some(isProblem)) problemAt = Date.now();
      if ((problemAt && Date.now() - problemAt > 30000) || Date.now() - t0 > 180000)
        fail(`the page did not start (${problemAt ? 'it hit errors' : 'nothing after 3 minutes'}). The browser log:\n${logs.join('\n') || '(empty)'}`);
      await Bun.sleep(200);
    }
    // A package a scene imports that the server's dependency cache didn't hold yet (on the first run after a
    // scene starts importing it, see vite.config.ts) is bundled while the page loads, after the page took
    // three.js from the cache: the scene then holds a second copy of three.js. The server has them in one
    // bundle now, so the next load gets one copy. (A server given with --url doesn't say when it re-bundles:
    // three.js's warning about a second copy does.)
    const late = deps === undefined ? logs.some((l) => SECOND_THREE.test(l)) : server.deps() !== deps;
    if (!late || load === 3) break;
    console.log('loading the page again: the dev server bundled a dependency a scene imports as the page loaded (two copies of three.js otherwise)');
    logs.length = 0; // (the discarded load's)
    reads.reset(); // (the shots it opened: the next load opens its own)
  }
  const err: string | undefined = await page.evaluate(() => (window as any).__audara.error);
  if (err) {
    await Bun.sleep(300); // (the failed requests' messages, still arriving)
    fail(`the video failed to load:\n${err}${logs.length ? `\n${logs.join('\n')}` : ''}`);
  }
  const info: Info = await page.evaluate(() => {
    const p = (window as any).__audara;
    return {
      video: p.video, title: p.title, duration: p.duration, durationSource: p.durationSource, fps: p.fps, width: p.width, height: p.height,
      logicalWidth: p.logicalWidth, logicalHeight: p.logicalHeight, scale: p.scale, audio: p.audio, timeline: p.timeline, errors: p.errors, warnings: p.warnings,
      exporting: p.exporting,
    };
  });
  // (a segment video.json gives its own "dur": the browser measured every other one from its file's header)
  const spec = readJson(path.join('videos', info.video, 'video.json'))?.audio;
  if (info.audio && Array.isArray(spec)) info.audio = info.audio.map((s, i) => (spec[i]?.dur !== undefined ? { ...s, trimmed: true } : s));
  if (info.width !== info.logicalWidth * SCALE || info.height !== info.logicalHeight * SCALE)
    fail(`the page renders ${info.width}x${info.height}, expected ${info.logicalWidth * SCALE}x${info.logicalHeight * SCALE} (--scale ${SCALE})`);
  if (SIZE && (info.logicalWidth !== SIZE[0] || info.logicalHeight !== SIZE[1]))
    fail(`the page lays out ${info.logicalWidth}x${info.logicalHeight}, not the ${sizeTag()} --size asked for (a src/video.ts older than --size: take the template's)`);
  // (a misspelled id would load nothing and render black, and verify would pass on black frames)
  const ids = info.timeline.map((e) => e.id), unknown = ONLY.filter((id) => !ids.includes(id));
  if (unknown.length) fail(`--only ${unknown.join(',')}: no such entry in videos/${video}/timeline.ts. Its entries: ${ids.join(', ') || 'none'}`);
  await page.setViewportSize({ width: info.logicalWidth, height: info.logicalHeight });
  await Promise.all(reads.reading);
  return { page, logs, info, shots: reads.shots };
}
/**
 * The shots a page's document opens (shotOfManifest), each with its manifest as that document read it: decoded as
 * the engine decodes it (a byte-order mark dropped), or null when it can't be. `reset`, for a new load of the
 * page: what the load before opened, or reads still under way for it, say nothing of what this one plays.
 */
function shotReads(server: string) {
  const shots = new Map<string, Record<string, unknown> | null>(), reading: Promise<void>[] = [];
  let load = 0;
  return {
    shots, reading,
    seen(url: string, text: () => Promise<string>) {
      const shot = shotOfManifest(url, server);
      if (shot === null) return;
      const at = load;
      if (!shots.has(shot)) shots.set(shot, null);
      reading.push(text().then((t) => {
        const j: unknown = JSON.parse(t.replace(/^\uFEFF/, ''));
        if (at === load && j && typeof j === 'object') shots.set(shot, j as Record<string, unknown>);
      }).catch(() => {}));
    },
    reset() { load++; shots.clear(); reading.length = 0; },
  };
}
/** A shot's manifest on disk, decoded as the engine decodes it (a byte-order mark dropped); undefined when it can't be read. */
function manifestOnDisk(shot: string): Record<string, unknown> | undefined {
  try {
    const m: unknown = JSON.parse(readFileSync(path.join(PROJECT, 'footage', shot, 'manifest.json'), 'utf8').replace(/^\uFEFF/, ''));
    return m && typeof m === 'object' ? m as Record<string, unknown> : undefined;
  } catch { return undefined; }
}
const ONLY = (opt('only') ?? '').split(',').map((s) => s.trim()).filter(Boolean);

// ------------------------------------------------------------------ modes
/**
 * Render each frame and save it as a PNG of the output's size. Returns the sub-frames each one used.
 * The pixels are the engine's final target, the ones the video encodes, at every scale (the page's canvas
 * shows them downscaled at --scale 2).
 */
async function stills(page: Page, shots: { t: number; file: string }[]) {
  const used: number[] = [];
  for (const { t, file } of shots) {
    mkdirSync(path.dirname(file), { recursive: true });
    const k: number = await page.evaluate(([t, s, sh]) => (window as any).__audara.still(t, s, sh), [t, SAMPLES, SHUTTER] as const);
    await Bun.write(file, Buffer.from(await page.evaluate(() => (window as any).__audara.png()), 'base64'));
    used.push(k);
  }
  return used;
}

/** A frame on a contact sheet: its time, and what it is in its row ('cut', '-1f' ... with --cuts). */
interface Tile { t: number; tag?: string }
/**
 * Contact-sheet geometry, in px of the sheet image. A sheet is looked at whole, and a viewer (a person, or a
 * model's image input) scales a big one down to fit: past about 2000 px a side the thumbnails stop being
 * readable. So a page is at most `maxW` x `maxH`, and a thumbnail has by default the area of a 480x270 one,
 * whatever the frame's shape, so every frame shows at the same scale (480x270 for 16:9, 270x480 for 9:16).
 * And a page reaches a model's image input as it is only up to 2000 px a side and `maxBytes` (Claude Code's
 * reader): past that, the reader re-encodes it first, as a 256-colour PNG without dithering, which turns the
 * soft glow and grain of a dark frame into flat grey blotches around everything bright, defects that aren't
 * in the video. So a page is an opaque (RGB) PNG, as stills are, and one over `maxBytes` is cut between rows.
 */
const SHEET = { maxW: 1940, maxH: 2000, maxBytes: 3.75 * 2 ** 20, area: 480 * 270, pad: 4, label: 22 };

/**
 * Contact sheets: each group of tiles starts a row of its own and wraps at `cols`; thumbnails `tw` px wide
 * (the height from the frame's aspect), each under a label with its time, its scene and its tag. Rows that
 * don't fit in SHEET.maxH go on further pages, out-2.png, out-3.png ..., as do those that would take a
 * page's PNG past SHEET.maxBytes. Returns the files written.
 */
async function sheet(page: Page, info: Info, groups: Tile[][], cols: number, tw: number, out: string) {
  const th = Math.max(1, Math.round((tw * info.logicalHeight) / info.logicalWidth));
  const rows: Tile[][] = [];
  for (const g of groups) for (let i = 0; i < g.length; i += cols) rows.push(g.slice(i, i + cols));
  const perPage = Math.max(1, Math.floor((SHEET.maxH - SHEET.pad) / (th + SHEET.label + SHEET.pad)));
  const pages: Tile[][][] = [];
  for (let i = 0; i < rows.length; i += perPage) pages.push(rows.slice(i, i + perPage));
  const ext = path.extname(out), base = out.slice(0, out.length - ext.length);
  const files: string[] = [];
  mkdirSync(path.dirname(out), { recursive: true });
  for (const pageRows of pages) {
    const pngs: string[] = await page.evaluate(async ({ rows, tw, th, pad, lab, samples, shutter, maxBytes }) => {
      const P = (window as any).__audara;
      const cv = document.createElement('canvas');
      cv.width = Math.max(...rows.map((r) => r.length)) * (tw + pad) + pad;
      cv.height = rows.length * (th + lab + pad) + pad;
      const c = cv.getContext('2d')!;
      c.fillStyle = '#222'; c.fillRect(0, 0, cv.width, cv.height);
      c.imageSmoothingQuality = 'high';
      // each frame as the video gets it, as stills() saves it, put on a canvas and scaled down from there
      const fc = document.createElement('canvas');
      fc.width = P.width; fc.height = P.height;
      const fx = fc.getContext('2d')!;
      for (const [r, row] of rows.entries()) for (const [k, tile] of row.entries()) {
        await P.still(tile.t, samples, shutter); // (async: it waits for streamed footage first)
        const x = pad + k * (tw + pad), y = pad + r * (th + lab + pad);
        fx.putImageData(await P.frame(), 0, 0);
        c.drawImage(fc, x, y + lab, tw, th);
        // the label: time and scene(s) on screen at the left, the tile's tag at the right (the cut frame brightest)
        c.font = '15px monospace';
        let room = tw - 4;
        if (tile.tag) {
          c.textAlign = 'right'; c.fillStyle = tile.tag === 'cut' ? '#fff' : '#9a9a9a';
          c.fillText(tile.tag, x + tw - 2, y + 16);
          room -= c.measureText(tile.tag).width + 10;
        }
        const on = P.timeline.filter((e: any) => tile.t >= e.start && tile.t < e.end).map((e: any) => e.id);
        c.textAlign = 'left'; c.fillStyle = '#ddd';
        c.fillText(`${tile.t.toFixed(3)}s  ${on.join('+') || '—'}`, x + 2, y + 16, Math.max(8, room));
      }
      // rows [r0, r1) as one opaque (RGB) PNG, as png() writes stills (toDataURL writes RGBA, a sixth bigger),
      // or, over maxBytes, halved between rows until each half fits
      const png = async (r0: number, r1: number): Promise<string[]> => {
        const part = new OffscreenCanvas(cv.width, (r1 - r0) * (th + lab + pad) + pad);
        part.getContext('2d', { alpha: false })!.drawImage(cv, 0, -r0 * (th + lab + pad));
        const blob = await part.convertToBlob({ type: 'image/png' }), m = (r0 + r1) >> 1;
        if (r1 - r0 > 1 && blob.size > maxBytes) return [...(await png(r0, m)), ...(await png(m, r1))];
        return [await new Promise<string>((ok) => { const r = new FileReader(); r.onload = () => ok(r.result as string); r.readAsDataURL(blob); })];
      };
      return png(0, rows.length);
    }, { rows: pageRows, tw, th, pad: SHEET.pad, lab: SHEET.label, samples: SAMPLES, shutter: SHUTTER, maxBytes: SHEET.maxBytes });
    for (const url of pngs) {
      files.push(files.length ? `${base}-${files.length + 1}${ext}` : out);
      await Bun.write(files.at(-1)!, Buffer.from(url.split(',')[1]!, 'base64'));
    }
  }
  // pages left over from an earlier, longer sheet of the same name would pass for part of this one
  for (let i = files.length + 1; existsSync(`${base}-${i}${ext}`); i++) rmSync(`${base}-${i}${ext}`);
  return { files, th, rows: rows.length, cols: Math.max(...rows.map((r) => r.length)) };
}

/**
 * Adaptive sampling refuses stateful scenes (it renders sub-frames out of time order), and a scene that sets
 * `refine = true` jitters its sub-frames (the realism kit's camera, sun and occlusion samples), so the
 * adaptive sampler keeps climbing on it and stops frames at different counts, which average different sets
 * of samples: a flicker. Before a render meets either mid-way, take a fixed count instead; when --samples
 * auto was asked for by name, stop for a stateful scene and only say so for a refine one. `first`, `last`:
 * the times of the first and last frames rendered, as the page computes them (n * dt). The scenes looked for
 * are those their shutters reach (a crossfade partner that ended just before the first frame still shows in
 * its earlier sub-frames): a stateful one by the engine's own test, which takes the whole shutter (Engine.render
 * refuses one there), a refine one only up to a hard cut, where the engine keeps every sub-frame on its
 * frame's side (Engine.sameSide).
 */
async function settleSampling(page: Page, first: number, last: number, dt: number) {
  if (typeof SAMPLES === 'number') return;
  const found: { stateful: string[]; refine: string[] } = await page.evaluate(({ first, last, dt, shutter }) => {
    const E = (window as any).__audara.engine;
    const w = dt * shutter, scene = (e: any) => E.loaded.get(e.id)?.scene;
    const side = (t: number, ts: number) => (typeof E.sameSide === 'function' ? E.sameSide(t, ts) : ts);
    const lo = side(first, Math.max(0, first - w / 2)), hi = side(last, last + w / 2);
    return {
      stateful: E.timeline.filter((e: any) => last + w / 2 >= e.start && first - w / 2 < e.end && scene(e)?.stateful).map((e: any) => e.id),
      refine: E.timeline.filter((e: any) => hi >= e.start && lo < e.end && scene(e)?.refine === true && !scene(e).stateful).map((e: any) => e.id),
    };
  }, { first, last, dt, shutter: SHUTTER });
  const list = (ids: string[], what: string) => `${ids.map((x) => `'${x}'`).join(', ')} ${ids.length > 1 ? 'are' : 'is'} ${what}`;
  if (found.stateful.length) {
    const which = list(found.stateful, 'stateful');
    if (SAMPLES_GIVEN) fail(`--samples auto: ${which}, and adaptive sampling renders sub-frames out of time order, which a simulation can't follow: give a fixed count, e.g. --samples ${FIXED_SAMPLES}`);
    SAMPLES = FIXED_SAMPLES;
    console.log(`sub-frames: a fixed ${FIXED_SAMPLES} per frame, since ${which} (adaptive sampling needs stateless scenes); --samples N sets another count`);
  } else if (found.refine.length) {
    const which = list(found.refine, 'jittered (refine = true)');
    if (SAMPLES_GIVEN) { console.log(`--samples auto, as asked: ${which}, and frames the sampler stops at different counts average different samples, which can flicker; --samples ${FIXED_SAMPLES} holds them still`); return; }
    SAMPLES = FIXED_SAMPLES;
    console.log(`sub-frames: a fixed ${FIXED_SAMPLES} per frame, since ${which}: the adaptive sampler would stop its frames at different counts, which average different samples and flicker; --samples N sets another count`);
  }
}

/**
 * ffmpeg inputs and filter for the soundtrack over [from, to): the segments trimmed and spliced with
 * silence between them (no mixing: each file as it is, with only the segments' own fade-outs).
 */
function spliceAudio(segs: NonNullable<Info['audio']>, from: number, to: number) {
  const files = [...new Set(segs.map((s) => s.file))];
  const inputs = files.flatMap((f) => ['-i', path.join(PROJECT, f)]);
  const parts: string[] = [];
  const labels: string[] = [];
  let t = from, k = 0;
  const fmt = 'aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo';
  const silence = (d: number) => { parts.push(`anullsrc=r=48000:cl=stereo,atrim=duration=${d.toFixed(6)},${fmt}[p${k}]`); labels.push(`[p${k++}]`); };
  for (const s of [...segs].sort((a, b) => a.at - b.at)) {
    const a = Math.max(t, s.at), b = Math.min(to, s.at + s.dur);
    if (b <= a) continue;
    if (a > t + 1e-6) silence(a - t);
    const fx: string[] = [];
    if (s.fadeOut) {
      const fadeAt = s.at + s.dur - s.fadeOut; // video time where the fade starts
      if (a >= fadeAt) {
        const remaining = s.at + s.dur - a;
        fx.push(`volume=${Math.min(1, remaining / s.fadeOut)}`, `afade=t=out:st=0:d=${remaining.toFixed(6)}`);
      } else if (b > fadeAt) fx.push(`afade=t=out:st=${(fadeAt - a).toFixed(6)}:d=${s.fadeOut}`);
    }
    const i = files.indexOf(s.file) + 1; // input 0 is the video pipe
    parts.push(`[${i}:a]atrim=start=${(s.from + a - s.at).toFixed(6)}:end=${(s.from + b - s.at).toFixed(6)},asetpts=PTS-STARTPTS,${fmt}${fx.length ? ',' + fx.join(',') : ''}[p${k}]`);
    labels.push(`[p${k++}]`);
    t = b;
  }
  if (to > t + 1e-6) silence(to - t);
  parts.push(`${labels.join('')}concat=n=${labels.length}:v=0:a=1[aout]`);
  return { inputs, filter: parts.join(';') };
}

/** ffmpeg with libx264 (and ffprobe for --jobs), or a message that says how to get it. */
function checkFfmpeg(probe = false) {
  let r: ReturnType<typeof Bun.spawnSync>;
  try { r = Bun.spawnSync(['ffmpeg', '-hide_banner', '-encoders']); }
  catch { return fail('ffmpeg not found. Install it (Windows: winget install Gyan.FFmpeg; macOS: brew install ffmpeg; Linux: sudo apt install ffmpeg), then open a new terminal so it is on PATH.'); }
  if (r.exitCode !== 0) fail(`ffmpeg does not run (ffmpeg -encoders exited with ${r.exitCode}): reinstall it.`);
  if (!/libx264/.test(String(r.stdout ?? ''))) fail('this ffmpeg has no libx264 (H.264) encoder: install a full build (Windows: winget install Gyan.FFmpeg; macOS: brew install ffmpeg; Linux: sudo apt install ffmpeg).');
  if (probe) {
    try { r = Bun.spawnSync(['ffprobe', '-version']); }
    catch { return fail('ffprobe not found: --jobs needs it to check the joined video. Install a full ffmpeg build, then open a new terminal.'); }
    if (r.exitCode !== 0) fail(`ffprobe does not run (ffprobe -version exited with ${r.exitCode}): reinstall a full ffmpeg build.`);
  }
}

/** x264's settings: the final render encodes slowly at a low CRF (fine grain and gradients survive); a draft is for judging motion. */
const x264 = () => ({ preset: opt('preset', DRAFT ? 'veryfast' : 'slow')!, crf: opt('crf', DRAFT ? '23' : '16')!, tune: opt('tune', 'grain')!, params: opt('x264', 'aq-mode=3')! });

/**
 * ffmpeg's arguments that add the soundtrack over [from, to) to the picture in input 0, and the audio
 * encode: (the picture sets the length: the sound is cut or padded to `frames`).
 */
function soundArgs(segs: NonNullable<Info['audio']>, from: number, to: number, frames: number, fps: number) {
  const args: string[] = [];
  const s = segs[0]!;
  if (segs.length === 1 && s.at === 0 && s.from === 0 && !s.fadeOut && !s.trimmed && from < s.dur - 1e-3) {
    // one file from 0: read it straight for the clip's length (a file that ends sooner just ends, and
    // apad fills the rest with silence; the length the browser read from the file's header isn't trusted).
    // A segment with its own "dur" is spliced, cut where video.json cuts it (read straight, a one-second
    // segment of a four-second file once played all four)
    args.push('-ss', String(from), '-t', String(to - from), '-i', path.join(PROJECT, s.file));
    args.push('-map', '0:v', '-map', '1:a', '-af', 'apad');
  } else {
    const splice = spliceAudio(segs, from, to);
    args.push(...splice.inputs, '-filter_complex', splice.filter, '-map', '0:v', '-map', '[aout]');
  }
  return { inputs: args, encode: ['-c:a', 'aac', '-b:a', '320k', '-t', (frames / fps).toFixed(6)] };
}

/**
 * The run's progress, a line at least every 10 s whether or not a frame arrived (a heavy frame can take
 * longer than that: a run that prints nothing for minutes looks hung, and one was killed for it). The rate
 * and the time left come from the last minute or so, not from the start: early frames say little about the
 * rest (one final render's first frames ran at 7 fps, its average was under 3).
 */
function progress(total: number, extra = () => '') {
  const t0 = performance.now();
  let done = 0, lastAt = t0;
  const marks: [number, number][] = [[t0, 0]];
  const line = () => {
    const now = performance.now();
    marks.push([now, done]);
    while (marks.length > 2 && now - marks[1]![0] >= 60000) marks.shift();
    const [ta, fa] = marks[0]!;
    const rate = (done - fa) / Math.max(1e-3, (now - ta) / 1000);
    const s = (total - done) / rate;
    const left = rate > 0 ? `${s < 90 ? `${Math.round(s)} s` : `${Math.round(s / 60)} min`} left at that rate` : 'time left unknown yet';
    const since = done ? `, the last frame ${((now - lastAt) / 1000).toFixed(0)} s ago` : '';
    process.stdout.write(`${process.stdout.isTTY ? '\r' : ''}${done}/${total} frames  ${rate.toFixed(1)} fps over the last ${Math.round((now - ta) / 1000)} s  ${left}  ${((now - t0) / 60000).toFixed(1)} min in${since}${extra()}   ${process.stdout.isTTY ? '' : '\n'}`);
  };
  const timer = setInterval(line, 10000);
  return {
    frame() { done++; lastAt = performance.now(); },
    /** Takes back `n` frames of an attempt that failed (they will be rendered again). */
    undo(n: number) { done -= n; for (const m of marks) m[1] = Math.min(m[1], done); },
    stop() { clearInterval(timer); if (done) line(); if (process.stdout.isTTY) process.stdout.write('\n'); },
    seconds: () => (performance.now() - t0) / 1000,
  };
}

/**
 * What can make a finished encode wrong: a scene that threw, or a browser or WebGL error (a footage frame
 * that failed to load), since `logs` was last cleared. Said as a message, or '' when there is none.
 */
async function pageTrouble(page: Page, logs: string[]) {
  const errors: string[] = await page.evaluate(() => (window as any).__audara.errors);
  if (errors.length) return 'SCENE ERRORS:\n' + errors.join('\n');
  if (!logs.some(isProblem)) return '';
  return `browser or WebGL errors occurred:\n${logs.filter(isProblem).slice(0, 20).join('\n')}${logs.some((l) => SECOND_THREE.test(l)) ? `\n${SECOND_THREE_FIX}` : ''}`;
}

/**
 * Deletes a half-written file, waiting a moment while the encoder still holds it (a killed ffmpeg behind a
 * shim, as Chocolatey installs it, lets go a little after the shim exits); a file left over does no harm,
 * since the next try overwrites it. Also used for the pieces folder after delivery: false means cleanup
 * failed, not that the completed video failed.
 */
async function discard(file: string, recursive = false) {
  for (let i = 0; i < 10; i++) { try { rmSync(file, { force: true, recursive }); return true; } catch { await Bun.sleep(200); } }
  return false;
}

/**
 * Renders frames [n0, n1) of the page's video and encodes them into `file` (with the soundtrack when `segs`
 * is given), calling `onFrame` for each frame handed to the encoder. Returns the sub-frames each frame used,
 * as a histogram. `file` is the caller's to rename or delete. `ends`: the hashes video --jobs compares where
 * its pieces meet (stream()).
 */
async function encodeFrames(page: Page, info: Info, n0: number, n1: number, fps: number, file: string, segs: Info['audio'], onFrame: () => void, ends?: { first: boolean; after: boolean }) {
  const [OW, OH] = SENT ?? [info.width, info.height], total = n1 - n0, from = n0 / fps, to = n1 / fps, enc = x264();
  const args = ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${OW}x${OH}`, '-r', String(fps), '-i', 'pipe:0'];
  const sound = segs?.length ? soundArgs(segs, from, to, total, fps) : null;
  if (sound) args.push(...sound.inputs);
  // Frames are sRGB (toSRGB in the final pass): convert with the BT.709 matrix and tag the stream,
  // otherwise ffmpeg converts with BT.601 while players and YouTube decode untagged HD as BT.709.
  // scale tags the matrix and range; primaries and transfer need setparams (the -color_* output flags don't reach the stream).
  args.push('-vf', 'vflip,scale=out_color_matrix=bt709,setparams=color_primaries=bt709:color_trc=bt709', '-c:v', 'libx264', '-preset', enc.preset, '-crf', enc.crf, '-pix_fmt', 'yuv420p', '-tune', enc.tune, '-x264-params', enc.params);
  if (sound) args.push(...sound.encode);
  args.push('-movflags', '+faststart', '-f', 'mp4', file);
  const ff = Bun.spawn(args, { stdin: 'pipe', stdout: 'inherit', stderr: 'inherit' });
  let frames = 0, aborting = false;
  let rejectFailure!: (error: Error) => void;
  const failed = new Promise<never>((_, reject) => { rejectFailure = reject; });
  // The encoder can fail while the page waits for an ack. Its exit and socket write errors belong to
  // this attempt, rather than a detached callback that leaves the page streaming forever.
  void failed.catch(() => {});
  void ff.exited.then((code) => {
    if (code !== 0 || frames < total)
      rejectFailure(new Fail(`ffmpeg exited with code ${code} after ${frames}/${total} frames (its message is above), so this render wrote nothing`));
  }, rejectFailure);
  const server = Bun.serve({
    port: 0,
    fetch(req, srv) { return srv.upgrade(req) ? undefined : new Response('ws only', { status: 400 }); },
    websocket: {
      maxPayloadLength: Math.max(64 * 1024 * 1024, OW * OH * 4 + 1024),
      async message(ws, msg) {
        if (aborting) return;
        try {
          ff.stdin.write(msg as Uint8Array);
          await ff.stdin.flush();
          if (aborting) return;
          frames++;
          onFrame();
          ws.send(String(frames)); // ack: the page keeps at most a few frames ahead of ffmpeg (bounded memory at 4K)
        } catch (e) { rejectFailure(new Fail(`could not send a frame to ffmpeg: ${(e as Error).message}`)); }
      },
    },
  });
  let used: Record<string, number>;
  try {
    used = await Promise.race([
      page.evaluate((o) => (window as any).__audara.stream(o), { from, to, fps, ws: `ws://localhost:${server.port}`, samples: SAMPLES, shutter: SHUTTER, inflight: 4, ends, ...(SENT ? { size: SENT } : {}) }),
      failed,
    ]);
    // The page may finish sending before the receiver finishes writing. Either wait can fail.
    while (frames < total) await Promise.race([Bun.sleep(20), failed]);
    ff.stdin.end();
    const code = await ff.exited;
    if (code !== 0) fail(`ffmpeg failed with exit code ${code} (its message is above), so this render wrote nothing`);
    return used;
  } catch (e) {
    // Closing the failed page cancels its producer as well as our wait for it. A worker opens a fresh
    // page before retrying; callbacks still flushing cannot add progress after this attempt is undone.
    aborting = true;
    server.stop(true);
    try { ff.stdin.end(); } catch {}
    if (ff.exitCode === null) ff.kill();
    await page.close().catch(() => {});
    await ff.exited;
    await discard(file);
    throw e;
  } finally {
    aborting = true;
    server.stop(true);
  }
}

/** About how long a piece of a --jobs render is: short enough that a stretch of heavy frames doesn't hold up one browser for hours (one video had 5 s at 22 s a frame), long enough that starting one costs little. */
const PIECE_SECONDS = 4;

/**
 * Frames [n0, n1) cut into half-open pieces of about PIECE_SECONDS. An end moves to a hard cut when one is
 * near (the picture starts afresh there, so a piece that starts on one renders what a single render does,
 * even through a scene that breaks the f(t) rule), and never falls inside a stateful scene (overlapping ones
 * taken as one stretch), whose state a jump re-simulates only so far back (Scene.preroll): nor on a frame
 * whose shutter reaches into either end of one that crossfades (a hard cut keeps every sub-frame on its
 * own side). Its first exposed frame belongs to the same piece, so the next piece's warm-up can't replay it.
 */
function planPieces(n0: number, n1: number, fps: number, cuts: number[], stateful: [number, number][], shutter: number) {
  const len = Math.max(1, Math.round(PIECE_SECONDS * fps));
  const at = (t: number) => Math.ceil(t * fps - 1e-6); // the first frame at or after a time
  const hard = [...new Set(cuts.map(at))].filter((c) => c > n0 && c < n1);
  /** The first frame whose shutter can reach the start of a stateful entry. */
  const first = (s: number) => (cuts.some((c) => Math.abs(c - s) < 1e-6) ? at(s) : Math.ceil(s * fps - shutter / 2 - 1e-9));
  /** The first frame whose sub-frames all fall after `e`, the end of a stateful entry. */
  const past = (e: number) => (cuts.some((c) => Math.abs(c - e) < 1e-6) ? at(e) : Math.ceil(e * fps + shutter / 2 - 1e-9));
  const spans: [number, number][] = [];
  for (const [s, e] of stateful.map(([s, e]): [number, number] => [first(s), past(e)]).sort((x, y) => x[0] - y[0])) {
    const last = spans.at(-1);
    if (last && s < last[1]) last[1] = Math.max(last[1], e);
    else spans.push([s, e]);
  }
  const pieces: [number, number][] = [];
  for (let a = n0; a < n1;) {
    let b = a + len;
    const near = hard.filter((c) => c >= a + len / 2 && c <= a + 1.5 * len);
    if (near.length) b = near.reduce((x, c) => (Math.abs(c - (a + len)) < Math.abs(x - (a + len)) ? c : x));
    const inside = spans.find(([s, e]) => s < b && b < e);
    if (inside) b = inside[0] > a ? inside[0] : inside[1];
    if (n1 - b < len / 2) b = n1; // (no stub of a piece at the end)
    b = Math.min(b, n1);
    pieces.push([a, b]);
    a = b;
  }
  return pieces;
}

/**
 * A module's text as Vite reads it before it looks for globs: its comments blanked (`code`), and its strings',
 * templates' and regular expressions' contents too (`bare`), each as long as the text, its lines kept. A line
 * ends at any of JavaScript's line terminators (LF, CR, U+2028, U+2029), which a line comment, the `#!` line and
 * a regular expression stop at; a string stops at LF and CR alone. null when the reading loses its way: a string,
 * template, comment or regular expression left open, or a / after a `}`, which could start a regular expression
 * or divide.
 */
function commentsBlanked(text: string) {
  const n = text.length, code = text.split(''), bare = text.split(''), line = /[\n\r\u{2028}\u{2029}]/u, lines = /[\n\r\u{2028}\u{2029}]/gu;
  const blank = (a: number, b: number, both = false) => { for (let k = a; k < b; k++) if (!line.test(text[k]!)) { bare[k] = ' '; if (both) code[k] = ' '; } };
  const eol = (from: number) => { lines.lastIndex = from; return lines.exec(text)?.index ?? n; };
  const word = /[\p{L}\p{N}_$]+/uy;
  // (opens: per template's ${ still open, the { inside it not yet closed; heads: per ( open, whether an if, while,
  // for or with leads it, after whose ) a / starts a regular expression)
  const opens: number[] = [], heads: boolean[] = [];
  let i = 0, last = '', name = '', head = false;
  if (text.startsWith('#!')) { i = eol(0); blank(0, i, true); }
  while (i < n) {
    const c = text[i]!;
    if (c === '/' && text[i + 1] === '/') { const e = eol(i); blank(i, e, true); i = e; continue; }
    if (c === '/' && text[i + 1] === '*') { const e = text.indexOf('*/', i + 2); if (e < 0) return null; blank(i, e + 2, true); i = e + 2; continue; }
    if (c === "'" || c === '"') {
      // (an escape takes the character after its backslash, or a CR LF whole)
      let e = i + 1;
      while (e < n && text[e] !== c && text[e] !== '\n' && text[e] !== '\r') e += text[e] !== '\\' ? 1 : text.startsWith('\r\n', e + 1) ? 3 : 2;
      if (text[e] !== c) return null;
      blank(i + 1, e); i = e + 1; last = c; continue;
    }
    // (a template's text, from its ` or the } closing one of its ${, to its ` or its next ${)
    if (c === '`' || (c === '}' && opens.at(-1) === 0)) {
      if (c === '}') opens.pop();
      let e = i + 1;
      while (e < n && text[e] !== '`' && !(text[e] === '$' && text[e + 1] === '{')) e += text[e] === '\\' ? 2 : 1;
      if (e >= n) return null;
      blank(i + 1, e);
      if (text[e] === '`') { i = e + 1; last = '`'; } else { opens.push(0); i = e + 2; last = '{'; }
      continue;
    }
    if (c === '/') {
      if (last === '}') return null;
      const regex = last === ')' ? head : last === 'a' ? /^(return|typeof|instanceof|in|of|new|delete|void|throw|case|do|else|yield|await)$/.test(name) : !/[\]'"`]/.test(last);
      if (!regex) { i++; last = '/'; continue; }
      let e = i + 1;
      for (let set = false; e < n && !line.test(text[e]!) && (set || text[e] !== '/'); e++) {
        if (text[e] === '\\') { if (line.test(text[e + 1] ?? '')) break; e++; } else if (text[e] === '[') set = true; else if (text[e] === ']') set = false;
      }
      if (text[e] !== '/') return null;
      blank(i + 1, e);
      for (i = e + 1, word.lastIndex = i; word.test(text); i = word.lastIndex);
      last = ']'; continue;
    }
    if (/\s/.test(c)) { i++; continue; }
    word.lastIndex = i;
    const w = word.exec(text)?.[0];
    // (a word after a . is a property's name, return or not)
    if (w) { name = last === '.' ? '' : w; last = 'a'; i += w.length; continue; }
    // (a !, ++ or -- right after an operand closes it: x! / 2, i++ / 2)
    if ((c === '!' || ((c === '+' || c === '-') && text[i + 1] === c)) && /[\p{L}\p{N}_$)\]]/u.test(text[i - 1] ?? '')) { i += c === '!' ? 1 : 2; last = ']'; continue; }
    if (c === '(') heads.push(last === 'a' && /^(if|while|for|with)$/.test(name));
    head = c === ')' && (heads.pop() ?? false);
    if (c === '{' && opens.length) opens[opens.length - 1]++;
    if (c === '}' && opens.length) opens[opens.length - 1]--;
    last = c; i++;
  }
  return opens.length ? null : { code: code.join(''), bare: bare.join('') };
}

/**
 * What a source's `import.meta.glob` calls take, as Vite reads them, for inputsFingerprint: per call, the patterns
 * it takes and those it leaves out (a leading `!`), from the project's root with / between, normalized as Vite
 * joins them to their folder (a `/` pattern from the root, a `./` or `../` one from the folder of `file`, the
 * source's own path, one starting with `**` anywhere; `//`, `./` and `x/..` gone, among the wildcards too, and
 * a trailing / as Vite's matcher drops it). Its comments are blanked first, as Vite blanks them, so a call in one
 * is none and one can stand before a call's `(`. null when a call's patterns aren't all in its text, so any file
 * could be one it takes: a variable or an expression, a template's `${}`, an alias (`@/`), options other than an
 * object literal of eager, import, query and as (`base` moves the patterns, `caseSensitive` and `exhaustive`
 * change what they match), the name in code with no call after it (`typeof`), a text whose reading loses its way
 * (commentsBlanked), or a pattern beyond what
 * Bun.Glob and Vite's matcher read alike: `*`, `**` as a whole folder's name, flat `{a,b}` and plain text (not a
 * `?`, which Vite's matcher reads as one UTF-16 unit and Bun.Glob as one character, a `[`, an escape, a group,
 * braces in braces, a `..` left after normalizing, so one reaching out of the project, or a `**` one its
 * normalizing turns into another). A `!` pattern is kept only as plainly written: past its `/`, `./` or `../`,
 * one a normalizing would change (a `//`, a `.` or `..` folder, a trailing /) isn't, since Vite's matcher may
 * normalize it in another order (a `**` one ending in `//` leaves nothing out there), and one not kept leaves nothing
 * out, which only takes more. One kept is read from the folder those taken share, as Vite's matcher reads it: one
 * from above that folder, which leaves nothing out there, isn't kept either, and a `**` one is put below it.
 */
function importGlobs(text: string, file: string) {
  if (!text.includes('import.meta.glob')) return [];
  const read = commentsBlanked(text);
  if (!read) return null;
  const { code, bare } = read, calls: { take: string[]; drop: string[] }[] = [], dir = path.posix.dirname(file.split(path.sep).join('/'));
  const plain = (r: string) => !/[[\]()!\\|?]/.test(r) && !r.includes('..') && r.split('/').every((s) => !s.includes('**') || s === '**')
    && !/[{}]/.test(r.replace(/\{[^{}]*,[^{}]*\}/g, ''));
  const call = /\bimport\.meta\.glob\b/g;
  while (call.exec(bare)) {
    let i = call.lastIndex;
    const space = () => { while (/\s/.test(code[i] ?? '')) i++; };
    // (a string as its quotes hold it; null for a template's ${}, an escape, or what isn't a string)
    const literal = () => {
      const q = code[i], e = code.indexOf(q ?? '', i + 1), s = code.slice(i + 1, e);
      if ((q !== "'" && q !== '"' && q !== '`') || e < 0 || /[\\\n\r\u{2028}\u{2029}]/u.test(s) || (q === '`' && s.includes('${'))) return null;
      i = e + 1;
      return s;
    };
    space();
    // (its type, import.meta.glob<{ default: T }>, bracket by bracket: an arrow's > closes none)
    if (bare[i] === '<') for (let depth = 0; i < bare.length;) { const c = bare[i++]; if (c === '<') depth++; else if (c === '>' && bare[i - 2] !== '=' && --depth === 0) break; }
    space();
    if (bare[i] !== '(') return null;
    i++;
    space();
    const patterns: (string | null)[] = [];
    if (code[i] === '[') {
      for (i++, space(); i < code.length && code[i] !== ']'; space()) {
        patterns.push(literal());
        space();
        if (code[i] === ',') i++; else if (code[i] !== ']') { patterns.push(null); break; }
      }
      i++;
    } else patterns.push(literal());
    space();
    // (the call's end or its options next, an object literal whose keys are only those that leave which files match
    // as it is: eager, import, query and as. A + after the patterns, caseSensitive, exhaustive, base, another key,
    // a spread, a computed key or options of another kind make the patterns others)
    if (code[i] === ',') {
      i++;
      space();
      if (bare[i] === '{') {
        for (i++, space(); bare[i] !== '}'; space()) {
          const quote = code[i] === "'" || code[i] === '"' ? code.indexOf(code[i]!, i + 1) : -1, key = quote > 0 ? code.slice(i + 1, quote) : /^[A-Za-z_$][\w$]*/.exec(code.slice(i))?.[0];
          if (!key || !['eager', 'import', 'query', 'as'].includes(key)) return null;
          i = quote > 0 ? quote + 1 : i + key.length;
          space();
          if (code[i] !== ':') return null;
          // (its value, to the , or } that ends it at its own depth)
          for (let depth = 0, c = bare[++i]; i < bare.length && (depth || (c !== ',' && c !== '}')); c = bare[++i]) depth += '([{'.includes(c!) ? 1 : ')]}'.includes(c!) ? -1 : 0;
          if (bare[i] === ',') i++; else if (bare[i] !== '}') return null;
        }
        i++;
        space();
        if (code[i] === ',') { i++; space(); }
      }
    }
    if (code[i] !== ')') return null;
    const take: string[] = [], drop: string[] = [];
    for (const p of patterns) {
      if (p === null) return null;
      const not = p.startsWith('!'), q = not ? p.slice(1) : p;
      // (a ! one only as plainly written, past its /, ./ or ../: one a normalizing would change, a // or a trailing
      // / or a . or .. folder, Vite's matcher may read in another order, and left out it leaves nothing out, which
      // only takes more)
      if (not && !q.replace(/^(\/|\.\/|(\.\.\/)+)/, '').split('/').every((s) => s && s !== '.' && s !== '..')) continue;
      // (normalized, then one trailing / dropped, as Vite's matcher drops it)
      const r = (q.startsWith('/') ? path.posix.join('.', q.slice(1)) : q.startsWith('./') || q.startsWith('../') ? path.posix.join(dir, q) : q.startsWith('**') ? path.posix.normalize(q) : null)?.replace(/(.)\/$/, '$1') ?? null;
      if (r === null || (q.startsWith('**') && !r.startsWith('**')) || !plain(r)) return null;
      (not ? drop : take).push(r);
    }
    // (Vite's matcher reads a ! pattern from the folder those taken share, up to their first wildcard or file name:
    // one whose own such folder is above it leaves nothing out, a ** one leaves out below it. With a ** one taken,
    // that folder is the disk's root: only a ** one is kept)
    const base = (r: string) => { const s = r.split('/'), k = s.findIndex((x) => /[*{}]/.test(x)), b = s.slice(0, k < 0 ? s.length : k); if (b.at(-1)?.includes('.')) b.pop(); return b; };
    const shared = take.map(base).reduce<string[] | null>((a, b) => { if (!a) return b; let k = 0; while (k < a.length && a[k] === b[k]) k++; return a.slice(0, k); }, null)?.join('/') ?? '';
    const anywhere = take.some((r) => r.startsWith('**')), from = shared && !anywhere ? `${shared}/` : '';
    calls.push({ take, drop: drop.filter((r) => r.startsWith('**') || (!anywhere && r.startsWith(from))).map((r) => r.startsWith('**') ? from + r : r) });
  }
  return calls;
}

/**
 * What a render's frames depend on besides its options: the project's code, data and assets (src/, videos/
 * with every video's scenes, since one can remix another's, public/, the streamed footage in footage/, the
 * dependencies, root tsconfig*.json, render.ts itself), by path, size and modification time, and the
 * browser. A video's notes (the .md files under videos/: a treatment's Decisions, the critic's ledger) aren't
 * inputs, nor is what is made from it for delivery, in folders at its top level that neither the engine nor a
 * render reads: youtube/ (its YouTube package), shorts/ (its short cuts' records and captions) and posts/ (its
 * posts' words), so a post written while a render waits to resume costs it no pieces. One of those a source
 * names (a scene importing `../shorts/<name>/short.json`: any code or data file in src/, public/, index.html
 * or a video's folder whose text has `shorts/`, or a path ending in the folder itself as a directory import does,
 * `'../shorts'`, in any case, `.mts` and `.cts` modules too) is an input again, in every video. So is one holding
 * a file such a source's `import.meta.glob` takes (a timeline's glob of every short.json below it names no
 * folder), read as Vite reads it: its comments blanked first, its patterns joined to the project (`/`) or the
 * source's folder (`./`, `../`) and normalized, `!` leaving out only as plainly written (one with a `//`, a `.` or
 * `..` folder or a trailing / leaves nothing out). Where it can't be sure what Vite's matcher takes,
 * it takes more: every one is an input when a call's patterns aren't plainly in its text (a variable, a `${}`, an
 * alias, a `?`, a `[` or other syntax Bun.Glob reads otherwise, a pattern reaching out of the project, an option
 * that changes what they match, such as caseSensitive, a text whose reading loses its way: see importGlobs), and
 * a pattern taken matches as written or in any case, one left
 * out only as written. And so on through what those folders' own files name and take. The project's
 * own scripts and configs aren't read for it (this file names all three). languages/ and dub/ stay inputs: a scene or video.json can
 * read a dub's track or its placed words. A folder of one of those names
 * deeper in (assets/posts/) is an input like any other. Nor is the render's own output (`skip`: the file, its
 * .part and its pieces, wherever --out puts them).
 * --resume reuses pieces only while it is unchanged: a shot captured again can't be resumed over. (A file a
 * scene reads from outside these folders isn't in it, and links aren't followed.)
 */
function inputsFingerprint(browser: string, skip: string[]) {
  const delivery = new Set(['youtube', 'shorts', 'posts']);
  const named = new Set<string>(), left: string[] = [], globs: { take: [Bun.Glob, Bun.Glob][]; drop: Bun.Glob[] }[] = [];
  let unread = false;
  // (any case: Windows and macOS find ../Shorts/ in shorts/)
  const source = /\.(ts|tsx|mts|cts|js|jsx|mjs|cjs|json|html|css|glsl|frag|vert|wgsl)$/i, mention = /(?<![\w-])(youtube|shorts|posts)[\\/]|[\\/](youtube|shorts|posts)(?=['"`])/gi;
  const h = new Bun.CryptoHasher('sha1');
  h.update(`${browser}\n${process.env.CHROME_FLAGS ?? ''}\n`);
  const walk = (rel: string, all = false) => {
    const abs = path.join(PROJECT, rel);
    if (!existsSync(abs) || skip.some((x) => samePath(abs, x))) return;
    const st = lstatSync(abs), parts = rel.split(path.sep), inVideos = parts[0] === 'videos';
    if (st.isDirectory()) {
      if (!all && inVideos && parts.length === 3 && delivery.has(parts[2]!.toLowerCase())) { left.push(rel); return; }
      for (const n of readdirSync(abs).sort()) walk(path.join(rel, n), all);
    } else if (st.isFile() && !(inVideos && rel.endsWith('.md'))) {
      h.update(`${rel}\t${st.size}\t${st.mtimeMs}\n`);
      if (source.test(rel) && /^(src|videos|public)[\\/]|^index\.html$/.test(rel)) {
        try {
          const text = readFileSync(abs, 'utf8'), calls = importGlobs(text, rel);
          for (const m of text.matchAll(mention)) named.add((m[1] ?? m[2])!.toLowerCase());
          if (calls) for (const c of calls) globs.push({ take: c.take.map((p) => [new Bun.Glob(p), new Bun.Glob(p.toLowerCase())]), drop: c.drop.map((p) => new Bun.Glob(p)) }); else unread = true;
        } catch {}
      }
    }
  };
  // (a folder left out's files, as a glob sees them: from the project, with / between; one a glob takes and doesn't
  // leave out makes the folder an input. Where Bun.Glob and Vite's matcher could differ, it takes more: a pattern
  // taken matches as written or in any case, like a path a source names (both: a final sigma lowercases by its
  // neighbours), one left out only as written, as Vite's does, and none leaves out a file whose path has a name
  // starting with a dot, which Vite's * and ** don't reach)
  const list = (rel: string): string[] => {
    const abs = path.join(PROJECT, rel);
    if (skip.some((x) => samePath(abs, x))) return [];
    const st = lstatSync(abs);
    return st.isDirectory() ? readdirSync(abs).flatMap((n) => list(path.join(rel, n))) : st.isFile() ? [rel.split(path.sep).join('/')] : [];
  };
  const taken = (rel: string) => list(rel).some((f) => globs.some((g) => g.take.some(([p, lower]) => p.match(f) || lower.match(f.toLowerCase()))
    && (/(^|\/)\./.test(f) || !g.drop.some((p) => p.match(f)))));
  const configs = readdirSync(PROJECT).filter((n) => /^tsconfig.*\.json$/.test(n)).sort();
  for (const rel of ['src', 'videos', 'public', 'footage', 'index.html', 'vite.config.ts', 'package.json', 'bun.lock', 'bun.lockb', ...configs, path.join('scripts', 'render.ts')]) walk(rel);
  // (a delivery folder a source names or globs: read after the rest, so the order of the walk doesn't decide it,
  // and its own sources read too, until no other is named or globbed: a scene importing shorts/ that imports posts/)
  const read = new Set<string>();
  for (let more = true; more;) {
    more = false;
    for (const rel of left) if (!read.has(rel) && (unread || named.has(rel.split(path.sep)[2]!.toLowerCase()) || taken(rel))) { read.add(rel); walk(rel, true); more = true; }
  }
  return h.digest('hex');
}

/** A video file's frame count and its picture's length in seconds, as ffprobe reads them (without decoding). */
function probeFrames(file: string) {
  let r: ReturnType<typeof Bun.spawnSync>;
  try { r = Bun.spawnSync(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-count_packets', '-show_entries', 'stream=nb_read_packets,duration', '-of', 'json', file]); }
  catch { return fail('ffprobe not found: it comes with ffmpeg (a full build); --jobs counts the frames of its pieces with it'); }
  try {
    const s = (JSON.parse(String(r.stdout)) as { streams?: { nb_read_packets?: string; duration?: string }[] }).streams?.[0];
    return { frames: Number(s?.nb_read_packets), seconds: Number(s?.duration) };
  } catch { return { frames: NaN, seconds: NaN }; }
}

/** A file's SHA-1: a piece kept for --resume must be the bytes its run wrote. */
const fileHash = async (file: string) => new Bun.CryptoHasher('sha1').update(await Bun.file(file).arrayBuffer()).digest('hex');

/** A browser rendering pieces: its page is replaced when it crashed or met trouble its loaded state may keep. */
interface Worker { browser: Browser; page: Page; logs: string[]; crashed: boolean; renewed: number }

/**
 * video --jobs N: the range in pieces, rendered by N browsers at once (one is the page already open), each
 * piece encoded on its own without sound, then joined without re-encoding and given the soundtrack, as
 * video() gives it. A render takes one browser's main thread and leaves most of a desktop's GPU and CPU idle
 * (one final render: GPU 27 %, CPU 33 %); four at once rendered twice as many frames an hour. The pieces stay
 * in <out>.pieces/ until the joined file is checked: a piece that fails is rendered again once, on a fresh
 * page (a browser that ran out of some resource), and after an interruption --resume renders only the
 * missing ones.
 */
async function videoInPieces(first: { browser: Browser; page: Page; logs: string[] }, server: Server, name: string, info: Info, from: number, to: number, fps: number, out: string, jobs: number) {
  checkFfmpeg(true);
  const n0 = Math.round(from * fps), n1 = Math.round(to * fps), total = n1 - n0;
  const segs = flag('noaudio') ? null : info.audio;
  // (an error while the page loaded, a texture that didn't arrive say, stops the run now: each piece starts
  // with an empty log, which would lose it)
  const early = await pageTrouble(first.page, first.logs);
  if (early) fail(`${early}\nso nothing was rendered`);
  const shape: { cuts: number[]; stateful: [number, number][] } = await first.page.evaluate(() => {
    const E = (window as any).__audara.engine;
    return { cuts: [...(E.cuts ?? [])], stateful: E.timeline.filter((e: any) => E.loaded.get(e.id)?.scene?.stateful).map((e: any) => [e.start, e.end]) };
  });
  const pieces = planPieces(n0, n1, fps, shape.cuts, shape.stateful, SHUTTER);
  /** Whether frame n's shutter reaches a stateful entry. */
  const touchesStateful = (n: number) => shape.stateful.some(([s, e]) => s < (n + SHUTTER / 2) / fps && e > (n - SHUTTER / 2) / fps);
  const dir = `${out}.pieces`, runFile = path.join(dir, 'run.json');
  const pieceFile = ([a, b]: [number, number]) => path.join(dir, `${String(a).padStart(7, '0')}-${String(b).padStart(7, '0')}.mp4`);
  type Ends = { first?: string; after?: string; sha1?: string } | null;
  const endsOf = (x: [number, number]): Ends => { try { return JSON.parse(readFileSync(`${pieceFile(x)}.json`, 'utf8')) as Ends; } catch { return null; } };
  // what the pieces are made from: --resume reuses them only when all of it is the same (an edited scene,
  // texture or soundtrack-timed data changes the fingerprint; --jobs itself may differ), the streamed shots'
  // manifests as they were before any page opened among it (a shot made again before the fingerprint was taken
  // would otherwise let pieces of two versions through)
  const runOf = { video: name, fps, frames: [n0, n1], pieces, samples: SAMPLES, shutter: SHUTTER, x264: x264(), scale: SCALE, sent: SENT, size: SIZE, only: ONLY, asPreview: AS_PREVIEW, timeline: info.timeline, inputs: inputsFingerprint(first.browser.version(), [out, `${out}.part`, dir]), shots: new Bun.CryptoHasher('sha1').update(SHOTS_AT_START).digest('hex'), opened: new Bun.CryptoHasher('sha1').update(JSON.stringify(OPENED)).digest('hex') };
  const run = JSON.stringify(runOf, null, 1);
  let kept = 0;
  // (files a run.json doesn't vouch for, from an older render.ts or put there by hand, are never adopted)
  if (existsSync(dir) && !existsSync(runFile) && readdirSync(dir).length)
    fail(`${dir} holds files no run of this render.ts recorded, so they can't be checked: delete the folder to render every piece`);
  if (existsSync(runFile)) {
    let before: Record<string, unknown> = {};
    try { before = JSON.parse(readFileSync(runFile, 'utf8')); } catch {}
    const differs = Object.keys(runOf).filter((k) => JSON.stringify(before[k]) !== JSON.stringify((runOf as Record<string, unknown>)[k]));
    const changed = [...new Set(differs.map((k) => (k === 'inputs' || k === 'shots' || k === 'opened' ? 'the files (a scene, its data, an asset, the footage, render.ts or the browser)' : k === 'frames' || k === 'pieces' ? 'the range' : k === 'x264' ? 'the encoder settings' : k === 'sent' ? '--scale (a draft is 720 px on its short side without it)' : k === 'video' || k === 'timeline' ? `the ${k}` : `--${k === 'asPreview' ? 'as-preview' : k}`)))].join(', ');
    const has = pieces.filter((x) => existsSync(pieceFile(x))).length;
    // (hours of pieces aren't thrown away for a forgotten flag, nor kept for a render they don't belong to)
    if (!differs.length && !flag('resume') && has)
      fail(`${has} pieces of this same render are in ${dir}: --resume renders only the rest; delete the folder to render them all again`);
    if (differs.length && flag('resume'))
      fail(`--resume: the pieces in ${dir} were made before a change of ${changed}, so they don't belong to this render; delete the folder to render them all again`);
    if (!differs.length) {
      // (a piece is renamed into place only when complete; one whose bytes changed since is rendered again)
      for (const x of pieces) if (existsSync(pieceFile(x))) {
        const sha1 = endsOf(x)?.sha1;
        if (sha1 && sha1 === (await fileHash(pieceFile(x)))) kept++;
        else rmSync(pieceFile(x), { force: true });
      }
    } else {
      rmSync(dir, { recursive: true, force: true });
      console.log(`deleted the pieces an earlier render left in ${dir}, made before a change of ${changed}`);
    }
  } else if (flag('resume')) console.log(`--resume: no pieces of an earlier run in ${dir}, so every piece renders`);
  mkdirSync(dir, { recursive: true });
  await Bun.write(runFile, run);
  const todo = pieces.filter((x) => !existsSync(pieceFile(x)));
  const count = Math.max(1, Math.min(jobs, todo.length));
  announce(info, out, from, to, fps, total, segs, `, in ${pieces.length} pieces on ${count} browser${count === 1 ? '' : 's'}${kept ? ` (${kept} done by an earlier run)` : ''}`);
  const watch = (w: Worker) => w.page.on('crash', () => { w.crashed = true; });
  /** A new page for a worker after a crash or a failed piece; false when it can't get a clean one. */
  const renew = async (w: Worker) => {
    if (++w.renewed > 3) return false;
    await w.page.close().catch(() => {});
    try {
      const f = await openPage(w.browser, server, name);
      Object.assign(w, { page: f.page, logs: f.logs, crashed: false });
      watch(w);
      // (a shot made again, or its manifest written otherwise, since the first page opened: this page would render
      // pieces of another version of it, or of the same at another offset; the same manifests are the same drafts)
      const moved = otherVersions(f.shots);
      if (moved) { console.log(`\na new page opened its shots otherwise than the first (${moved}): it renders nothing`); return false; }
      return !(await pageTrouble(w.page, w.logs));
    } catch { return false; }
  };
  // the other browsers, each with its own page on the same private server
  const workers: Worker[] = [{ ...first, crashed: false, renewed: 0 }, ...(await Promise.all(Array.from({ length: count - 1 }, async () => {
    const browser = await launch();
    extraBrowsers.push(browser);
    const { page, logs, shots } = await openPage(browser, server, name);
    const moved = otherVersions(shots);
    if (moved) fail(`a shot changed as the render's browsers opened (${moved}), so its pieces would show two versions of it; nothing was rendered. Run the render again`);
    const w: Worker = { browser, page, logs, crashed: false, renewed: 0 };
    // (the first page already loaded as cleanly: another one's trouble gets one fresh page before it counts)
    const trouble = await pageTrouble(page, logs);
    if (trouble && !(await renew(w))) fail(`${trouble}\nso nothing was rendered`);
    return w;
  })))];
  for (const w of workers) watch(w);
  const queue = todo.map((piece) => ({ piece, tries: 0 }));
  const used: Record<string, number> = {};
  let running = 0, failure = '';
  const p = progress(todo.reduce((s, x) => s + x[1] - x[0], 0), () => `  pieces ${pieces.length - queue.length - running}/${pieces.length}`);
  await Promise.all(workers.map(async (w) => {
    for (;;) {
      if (failure) break;
      const job = queue.shift();
      // (none waiting, but a piece still rendering elsewhere may come back to be rendered again)
      if (!job) { if (!running) break; await Bun.sleep(250); continue; }
      running++;
      const file = pieceFile(job.piece), part = `${file}.part`;
      w.logs.length = 0;
      let frames = 0, ok = false;
      try {
        // the hashes where pieces meet, at the boundaries inside the range only (the frame after the range
        // may show a scene this render's sampling can't take), and not where the next frame shows a stateful
        // scene: rendering it ahead would advance that scene's state, which this page keeps if it renders the
        // next piece too (and a stateful scene remembers its past by design)
        const after = job.piece[1] < n1 && !touchesStateful(job.piece[1]);
        const u = await encodeFrames(w.page, info, job.piece[0], job.piece[1], fps, part, null, () => { frames++; p.frame(); }, { first: job.piece[0] > n0, after });
        const trouble = await pageTrouble(w.page, w.logs);
        // (a scene that throws throws again: only a browser's trouble is worth another try)
        if (trouble.startsWith('SCENE ERRORS')) { failure = trouble; await discard(part); }
        else if (trouble) throw new Error(trouble);
        else {
          const ends = await w.page.evaluate(() => (window as any).__audara.streamEnds ?? null);
          await Bun.write(`${file}.json`, JSON.stringify({ ...ends, sha1: await fileHash(part) }));
          renameSync(part, file);
          for (const [k, v] of Object.entries(u)) used[k] = (used[k] ?? 0) + v;
          ok = true;
        }
      } catch (e) {
        await discard(part);
        p.undo(frames);
        const why = String((e as Error)?.message ?? e).split('\n').slice(0, 10).join('\n');
        if (!w.crashed) job.tries++;
        if (job.tries < 2) { console.log(`\npiece ${job.piece[0]}-${job.piece[1]} failed, rendering it again: ${why}`); queue.push(job); }
        else failure = `piece ${job.piece[0]}-${job.piece[1]} (${(job.piece[0] / fps).toFixed(2)}-${(job.piece[1] / fps).toFixed(2)} s) failed twice: ${why}`;
      }
      running--;
      // a page that crashed or met trouble is replaced: what it loaded may be missing something
      if (!ok && !failure && !(await renew(w))) { console.log('\na browser could not go on: the others render the rest'); break; }
    }
  }));
  p.stop();
  if (!failure && queue.length) failure = 'no browser could go on before the pieces were done';
  if (failure) {
    const done = pieces.filter((x) => existsSync(pieceFile(x))).length;
    fail(`${failure}\n${done} of ${pieces.length} pieces are done in ${dir}; once the cause is fixed, the same command with --resume renders only the rest (while what they're made from is unchanged)`);
  }
  // (each browser opened the streamed shots when its page loaded: a shot made again meanwhile, scripts/shot.ts,
  // could leave pieces showing two versions of it)
  if (shotManifests() !== SHOTS_AT_START)
    fail(`a shot was made again while the pieces rendered (a footage/<shot>/manifest.json changed), so they may show two versions of it; nothing was joined. Delete ${dir} and render again (--resume refuses these pieces)`);
  // the join: the pieces as they are, one after the other, each placed by its exact length (by its
  // container's rounded one, a 29.97 fps join lost a frame), then the soundtrack over the frames' own span
  const list = path.join(dir, 'pieces.txt'), part = `${out}.part`;
  await Bun.write(list, pieces.map((x) => `file '${path.basename(pieceFile(x))}'\nduration ${((x[1] - x[0]) / fps).toFixed(6)}`).join('\n') + '\n');
  const sound = segs?.length ? soundArgs(segs, n0 / fps, n1 / fps, total, fps) : null;
  const args = ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, ...(sound ? sound.inputs : []), '-c:v', 'copy', ...(sound ? sound.encode : []), '-movflags', '+faststart', '-f', 'mp4', part];
  const join = Bun.spawnSync(args, { stdout: 'inherit', stderr: 'inherit' });
  if (join.exitCode !== 0) { await discard(part); fail(`joining the pieces failed (ffmpeg exit code ${join.exitCode}, its message is above); the pieces are kept in ${dir}`); }
  const got = probeFrames(part);
  if (got.frames !== total || !(Math.abs(got.seconds - total / fps) < 0.5 / fps)) {
    await discard(part);
    fail(`the joined video has ${got.frames} frames over ${got.seconds} s, not ${total} over ${(total / fps).toFixed(3)} s; the pieces are kept in ${dir}`);
  }
  // where one piece ends and the next starts, the frame rendered straight on and the one rendered after a jump
  // must be the same: a scene that remembers what it drew before (a cache filled by whichever frame reached it
  // first) shows here what no single render or verify can show
  const seams: number[] = [];
  let checked = 0, stateful = 0, unsupported = false;
  for (let i = 0; i + 1 < pieces.length; i++) {
    const a = endsOf(pieces[i]!), b = endsOf(pieces[i + 1]!);
    // (every piece after the range's first asks for its first frame's hash: a main.ts that leaves none
    // predates the check; a missing `after` is a meeting point next to a stateful scene, skipped above)
    if (!b?.first) { unsupported = true; continue; }
    if (!a?.after) { stateful++; continue; }
    checked++;
    if (a.after !== b.first) seams.push(pieces[i + 1]![0]);
  }
  try { renameSync(part, out); }
  catch (e) { fail(`the video is complete in ${part}, but ${out} can't be replaced (open in a player?): ${(e as Error).message}`); }
  if (!(await discard(dir, true))) console.warn(`the video is complete in ${out}, but its pieces could not be removed: ${dir}. Close anything holding them, then delete that folder when convenient.`);
  console.log(`wrote ${out} (${DRAFT ? 'a draft: ' : ''}${total} frames in ${(p.seconds() / 60).toFixed(1)} min on ${count} browser${count === 1 ? '' : 's'}, ${(SENT ?? [info.width, info.height]).join('x')} @ ${fps} fps${segs?.length ? '' : ', no audio'})`);
  if (Object.keys(used).length) console.log(`sub-frames per frame (count:frames)${kept ? ', the pieces this run rendered' : ''}: ${hist(used)}`);
  if (unsupported) console.log("the frames where pieces meet weren't compared: this project's src/main.ts is older than that check (the code-video skill's init.ts --force updates it)");
  if (stateful) console.log(`${stateful} place${stateful === 1 ? '' : 's'} where pieces meet beside a stateful scene, which remembers its past by design, ${stateful === 1 ? "wasn't" : "weren't"} compared`);
  if (seams.length)
    console.log(`WARNING: where ${seams.length} of the ${checked} pieces meet, the first frame of a piece, rendered after a jump, differs from the same frame rendered straight on from the one before it: a scene there remembers what it drew before (docs/ENGINE.md: every frame a function of t), so the video may jump at ${seams.map((n) => `${(n / fps).toFixed(3)} s`).join(', ')}. Make that scene a function of t and render again.`);
}
/**
 * Every shot's footage/<shot>/manifest.json as written, which scripts/shot.ts writes last when it makes a shot
 * again. Only what holds a manifest counts: anything else that appears in footage/ during a render (Finder's
 * .DS_Store, a shot's folder before its first manifest) says nothing about a shot the render shows.
 */
function shotManifests() {
  const dir = path.join(PROJECT, 'footage');
  let shots: string[] = [];
  try { shots = readdirSync(dir).sort(); } catch { return ''; }
  return shots.flatMap((s) => { try { return [`${s}\n${readFileSync(path.join(dir, s, 'manifest.json'), 'utf8')}`]; } catch { return []; } }).join('\n');
}
/** The shots' manifests when this run started, before any page opened (videoInPieces compares them before the join). */
let SHOTS_AT_START = '';
/** The shots a page opened, each with its manifest as the page read it (the one on disk when that read can't be had). */
function openedManifests(shots: Map<string, Record<string, unknown> | null>) {
  const out: Record<string, string> = {};
  for (const [shot, read] of [...shots].sort(([a], [b]) => a.localeCompare(b))) {
    out[shot] = JSON.stringify(read ?? manifestOnDisk(shot) ?? null);
  }
  return out;
}
/**
 * The shots the first page opened and their manifests (openedManifests), which the draft refusal judged: every other
 * page of the run opens the same, each manifest as it was (a version, an offset or anything else it says).
 */
let OPENED: Record<string, string> = {};
/** How a page's shots differ from the first page's, said; '' when they don't. */
function otherVersions(shots: Map<string, Record<string, unknown> | null>) {
  const now = openedManifests(shots), dir = (m?: string) => { try { return String(JSON.parse(m!).dir ?? 'its manifest'); } catch { return 'no manifest'; } };
  for (const shot of new Set([...Object.keys(OPENED), ...Object.keys(now)])) {
    if (!(shot in now)) return `${shot}, opened on the first page, isn't there`;
    if (!(shot in OPENED)) return `${shot} is opened there, not on the first page`;
    if (now[shot] !== OPENED[shot]) return `${shot} plays ${dir(now[shot])} there, ${dir(OPENED[shot])} on the first page${dir(now[shot]) === dir(OPENED[shot]) ? ', its manifest written again between them' : ''}`;
  }
  return '';
}
/** Browsers a --jobs run opened besides the first, closed when the run ends however it ends. */
const extraBrowsers: Browser[] = [];
/**
 * Of the shots a page opened, those whose version on screen is a shot's draft (scripts/shot.ts, a shot with two
 * tiers), with the version each plays: the one the manifest the page read names (the one on disk when that read
 * can't be had), a draft by the record in the version's own folder, made.json, which only shot.ts writes, so a
 * project's own "tier" in a manifest says nothing here; without that record, by the manifest's "tier" when the
 * inputs' identity and the 1x size are beside it ("source", a sha256, and "size1x", two whole numbers), which shot.ts writes with a
 * version of a shot with two tiers (a recipe's own fields can hold a "tier" and a "source", never with those; and a
 * recipe edited since says nothing of a version made before). `tiered`: the shot has two tiers, and then its frames'
 * px and its 1x size, by the same record or manifest.
 */
function draftShots(opened: Map<string, Record<string, unknown> | null>) {
  const out: { shot: string; dir: string; draft: boolean; tiered: boolean; pixels: [number, number] | null; size1x: [number, number] | null }[] = [];
  const whole = (x: unknown) => (Array.isArray(x) && x.length === 2 && x.every((v: unknown) => Number.isInteger(v) && (v as number) > 0) ? x as [number, number] : null);
  for (const [shot, read] of [...opened].sort(([a], [b]) => a.localeCompare(b))) {
    try {
      const m = read ?? manifestOnDisk(shot);
      if (m?.made !== 'scripts/shot.ts' || typeof m.dir !== 'string' || !/^g\d+-[0-9a-f]{8}$/.test(m.dir)) continue;
      let record: Record<string, unknown> | null = null;
      try { record = JSON.parse(readFileSync(path.join(PROJECT, 'footage', shot, m.dir, 'made.json'), 'utf8')); } catch {}
      const tier = record ? record.tier : /^[0-9a-f]{64}$/.test(String(m.source)) && whole(m.size1x) ? m.tier : undefined;
      const tiered = tier === 'draft' || tier === 'final';
      out.push({ shot, dir: m.dir, draft: tier === 'draft', tiered, pixels: tiered ? whole(record ? record.pixels : m.size) : null, size1x: tiered ? whole(record ? record.size : m.size1x) : null });
    } catch { /* (footage this script didn't make, or no manifest: nothing to say) */ }
  }
  return out;
}
/** A take of a shot with a draft and a final: what it is, and why a delivery at this render's scale can't show it yet. */
interface Take {
  shot: string;
  /** A review take: a shot's draft (scripts/shot.ts), or a capture whose manifest says "tier": "draft". */
  draft: boolean;
  /** Made by scripts/shot.ts, so that makes its final; otherwise the project's own capture command does. */
  made: boolean;
  /** What it is: its frames' size and, when its manifest says them, its sub-frames and supersampling. */
  is: string;
  /** What this render needs of it, said the same way ('' when its manifest doesn't say). */
  needs: string;
  /** Why it isn't what a final render or a poster needs ('' when it is). */
  why: string;
}
/**
 * Of the shots a page opened, those with a draft and a final, each judged for a delivery at `scale`. Two kinds say
 * they have them: a shot scripts/shot.ts made from a recipe with a draft (draftShots; its record gives its sizes, or
 * its manifest when that is gone), and a capture the project's own tools published, whose footage/<shot>/manifest.json
 * says "tier": "draft" or "final" in shot.ts's words. A capture's manifest also says what its frames are ("size",
 * "samples" per frame, "supersample": how many times wider and taller than "size" each was drawn) and what the final
 * needs ("size1x", the px the shot fills at the 1x scale, as shot.ts writes it, times the render's scale; "final": {
 * "samples", "supersample" }, and its "size" where there is no "size1x"). A draft never passes, whatever its size: a
 * one-sample take of a small shot has its final's pixels. Nor does a final under what it needs, or one that doesn't
 * say what it is where its needs are given: a draft's manifest with only its tier changed, or a 1x final in a 4K
 * master. A manifest with no "tier" (a recording, a kept capture, a project from before this) isn't judged.
 */
function takes(opened: Map<string, Record<string, unknown> | null>, scale: number): Take[] {
  const versions = new Map(draftShots(opened).map((v) => [v.shot, v]));
  const px = (x: unknown): [number, number] | null => (Array.isArray(x) && x.length === 2 && x.every((v) => typeof v === 'number' && v > 0) ? [x[0], x[1]] : null);
  const amount = (x: unknown) => (typeof x === 'number' && x > 0 ? x : null);
  const said = (size: [number, number] | null, samples: number | null, supersample: number | null) =>
    [size ? size.join('x') : '', samples ? `${samples} sample${samples === 1 ? '' : 's'} a frame` : '', supersample && supersample !== 1 ? `drawn ${supersample}x larger` : ''].filter(Boolean).join(', ');
  const out: Take[] = [];
  for (const [shot, read] of [...opened].sort(([a], [b]) => a.localeCompare(b))) {
    const m = read ?? manifestOnDisk(shot), v = versions.get(shot);
    if (!m) continue;
    let size: [number, number] | null, at1x: [number, number] | null, draft: boolean;
    let has = { samples: null as number | null, supersample: null as number | null }, asks = { ...has };
    if (m.made === 'scripts/shot.ts') {
      if (!v?.tiered) continue;
      ({ draft } = v), size = v.pixels, at1x = v.size1x;
    } else {
      if (m.tier !== 'draft' && m.tier !== 'final') continue;
      const f = (m.final && typeof m.final === 'object' ? m.final : {}) as Record<string, unknown>;
      draft = m.tier === 'draft', size = px(m.size), at1x = px(m.size1x);
      has = { samples: amount(m.samples), supersample: amount(m.supersample) };
      asks = { samples: amount(f.samples), supersample: amount(f.supersample) };
      if (!at1x && px(f.size)) at1x = px(f.size)!.map((x) => x / scale) as [number, number];
    }
    const need = at1x ? [Math.round(at1x[0] * scale), Math.round(at1x[1] * scale)] as [number, number] : null;
    const why: string[] = [];
    if (draft) why.push('a review take');
    else {
      // (within a px: a size worked out from a fraction is rounded)
      if (need && !size) why.push('its manifest gives no "size"');
      else if (need && size && (size[0] < need[0] - 1 || size[1] < need[1] - 1)) why.push(`smaller than the ${need.join('x')} it fills in this render`);
      if (asks.samples && !(has.samples && has.samples >= asks.samples)) why.push(has.samples ? `fewer samples than the ${asks.samples} its final takes` : 'its manifest gives no "samples"');
      if (asks.supersample && asks.supersample > (has.supersample ?? 1)) why.push(`drawn at less than the ${asks.supersample}x its final takes`);
    }
    out.push({ shot, draft, made: m.made === 'scripts/shot.ts', is: said(size, has.samples, has.supersample), needs: said(need, asks.samples, asks.supersample), why: why.join(', ') });
  }
  return out;
}
/** What to do about takes a delivery can't show, a line each: shot.ts makes its shots' finals, the project's capture command the others. */
function finalsNeeded(short: Take[], scale: number) {
  const made = short.filter((k) => k.made).map((k) => k.shot);
  return [
    ...short.map((k) => `  ${k.shot}: ${k.why}${k.is ? ` (${k.is})` : ''}${k.made || !k.needs ? '' : `; this render needs ${k.needs}`}`),
    ...(made.length ? [`  ${made.join(', ')}: ${finalCommand(made, scale)}`] : []),
    ...(made.length < short.length ? [`  ${short.filter((k) => !k.made).map((k) => k.shot).join(', ')}: film ${short.length - made.length > 1 ? 'them' : 'it'} again with the project's own capture command at the final's size and sampling, the same run, camera, frames and rate ("tier": "final" in the manifest once the frames are in)`] : []),
  ].join('\n');
}
/** The command that makes these shots' finals for a render at `scale`: a scaled render, a 4K master say, wants them at its scale. */
function finalCommand(drafts: string[], scale: number) {
  return `bun scripts/shot.ts make --final${Number.isInteger(scale) && scale > 1 ? ` --scale ${scale}` : ''} ${drafts.join(' ')}`;
}
/**
 * The shot whose manifest a response is: footage/<shot>/manifest.json at the root of the server the page renders
 * from, the one folder scripts/shot.ts publishes to; a project's own capture may sit deeper there (footage/<video>/<shot>/,
 * named by that path). A clip a scene streams from another URL (another folder named
 * footage, another server) is none of its shots, whatever its folder is called.
 */
function shotOfManifest(url: string, served: string): string | null {
  try {
    const u = new URL(url), root = new URL(`${served.replace(/\/+$/, '')}/`);
    if (u.origin !== root.origin || !u.pathname.startsWith(root.pathname)) return null;
    const m = /^footage\/(.+)\/manifest\.json$/.exec(u.pathname.slice(root.pathname.length));
    return m ? decodeURIComponent(m[1]!) : null;
  } catch { return null; }
}
/**
 * This run's lease, .audara-cache/leases/<pid>.json: the shot versions its page opened, which scripts/shot.ts
 * keeps while this process runs, so a make (or two) meanwhile can't remove a version a page is reading.
 */
const LEASE = path.join(PROJECT, '.audara-cache', 'leases', `${process.pid}.json`);
function lease(opened: { shot: string; dir: string }[]) {
  if (!opened.length) return;
  try {
    mkdirSync(path.dirname(LEASE), { recursive: true });
    writeFileSync(`${LEASE}.tmp`, JSON.stringify({ pid: process.pid, at: new Date().toISOString(), shots: Object.fromEntries(opened.map((o) => [o.shot, o.dir])) }) + '\n');
    renameSync(`${LEASE}.tmp`, LEASE);
  } catch { /* (a lease protects a render from a make meanwhile; without one it runs as before) */ }
}

/** What a video run will write, said before the minutes or hours it takes: a size or length nobody wanted is stopped now, not found at the end. */
function announce(info: Info, out: string, from: number, to: number, fps: number, total: number, segs: Info['audio'], how = '') {
  const scaled = SCALE !== 1 ? ` (${SCALE}x the video's ${info.logicalWidth}x${info.logicalHeight})` : SENT ? ` (drawn at ${info.width}x${info.height}; --scale 1 keeps that size)` : '';
  const shown = path.relative(process.cwd(), out), enc = x264();
  console.log(`-> ${shown.startsWith('..') || path.isAbsolute(shown) ? out : shown}: ${(SENT ?? [info.width, info.height]).join('x')}${scaled} at ${fps} fps, ${+(to - from).toFixed(3)} s (${total} frames)${segs?.length ? '' : ', no audio'}${how}`);
  console.log(`${DRAFT ? 'DRAFT, a quick look, not the final render (leave out --draft for that): ' : ''}${describeSampling(SAMPLES)}; x264 ${enc.preset}, CRF ${enc.crf}`);
}

async function video(page: Page, logs: string[], info: Info, from: number, to: number, fps: number, out: string) {
  checkFfmpeg();
  mkdirSync(path.dirname(out), { recursive: true });
  // written beside the target and renamed when complete: a failed render leaves no file that passes for one
  const part = `${out}.part`;
  const segs = flag('noaudio') ? null : info.audio;
  const n0 = Math.round(from * fps), n1 = Math.round(to * fps), total = n1 - n0;
  // (an error while the page loaded, a texture that didn't arrive say, stops the run now, not hours on)
  const early = await pageTrouble(page, logs);
  if (early) fail(`${early}\nso nothing was rendered`);
  announce(info, out, from, to, fps, total, segs);
  const p = progress(total);
  let used: Record<string, number>;
  try { used = await encodeFrames(page, info, n0, n1, fps, part, segs, p.frame); }
  finally { p.stop(); }
  // (a scene that threw or a browser error mid-run, such as a footage frame that failed to load, can leave a
  // wrong frame in a file that looks complete: checked before the file takes the target's name)
  const trouble = await pageTrouble(page, logs);
  if (trouble) { await discard(part); fail(`${trouble}\nso nothing was written to ${out}`); }
  try { renameSync(part, out); }
  catch (e) { fail(`the video is complete in ${part}, but ${out} can't be replaced (open in a player?): ${(e as Error).message}`); }
  console.log(`wrote ${out} (${DRAFT ? 'a draft: ' : ''}${total} frames in ${p.seconds().toFixed(1)}s, ${(SENT ?? [info.width, info.height]).join('x')} @ ${fps} fps${segs?.length ? '' : ', no audio'})`);
  console.log(`sub-frames per frame (count:frames): ${hist(used)}`);
}

/**
 * verify: the checks that run in the page. Renders a frame at every word (start ±1 frame, middle, end),
 * every cut (±1 frame) and every half second; then the determinism probes; then the soundtrack's files.
 */
async function verifyInPage(page: Page, earlier: number[]) {
  return page.evaluate(async ({ earlier, cellsW, cellsH, roundMax, roundShare }) => {
    const p = (window as any).__audara, E = p.engine;
    const fps: number = p.fps, D: number = p.duration, f1 = 1 / fps;
    const TL = p.timeline as { id: string; start: number; end: number }[];
    const words = E.words.words as { w: string; start: number; end: number }[];
    const yieldNow = () => new Promise((r) => setTimeout(r, 0));
    const at = (t: number) => TL.filter((e) => t >= e.start && t < e.end).map((e) => e.id);
    // what a frame at t shows, loaded before it renders (streamed footage; nothing with an engine from before
    // Engine.prepare). A scene whose prepare fails has the error in E.errors, which fails verify: it goes on.
    const ready = async (t: number) => { if (typeof E.prepare === 'function') await E.prepare(t - f1, t + f1).catch(() => {}); };

    const N = p.width * p.height * 4;
    const ref = new Uint8Array(N), cur = new Uint8Array(N);
    /**
     * A 64-bit hash of a frame's pixels (two 32-bit xor-multiply-rotate lanes over its 32-bit words). A frame is
     * a function of t, so the same frame hashes the same in every run: equal hashes, unchanged pixels. (The
     * rotation matters: a multiply carries bits only upward, so without it a change to a pixel's green or blue,
     * the high bytes of its word, lived in a few top bits and often cancelled out: one level of blue over part
     * of a white frame hashed the same as the frame.) A change to it bumps HASH_VERSION.
     */
    const hash = (b: Uint8Array) => {
      const u = new Uint32Array(b.buffer, b.byteOffset, b.byteLength >> 2);
      let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
      for (let i = 0; i < u.length; i++) {
        const k = u[i]!;
        h1 = Math.imul(h1 ^ k, 2654435761); h1 = (h1 << 13) | (h1 >>> 19);
        h2 = Math.imul(h2 ^ k, 1597334677); h2 = (h2 << 17) | (h2 >>> 15);
      }
      h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
      h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
      return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
    };
    /**
     * A frame's cells (CELLS_W x CELLS_H): for each, the exact sums of its pixels' R, G and B and two moments of
     * their brightness (R + G + B) about the cell's centre, across and down (each pixel's offset doubled, to stay a
     * whole number), as base64 of float64s: what the next verify needs to tell a hash changed by no more than a
     * rounding step of the GPU's can from a change (changesSince). The moments see pixels moved inside a cell,
     * which its sums don't.
     */
    const CW = cellsW, CH = cellsH, W = p.width, H = p.height;
    const colCell = Int32Array.from({ length: W }, (_, x) => Math.floor((x * CW) / W));
    const rowCell = Int32Array.from({ length: H }, (_, y) => Math.floor((y * CH) / H));
    const edge = (cellOf: Int32Array, n: number) => {  // (each cell's first and one-past-last pixel, added)
      const lo = new Float64Array(n).fill(Infinity), hi = new Float64Array(n);
      cellOf.forEach((c, x) => { lo[c] = Math.min(lo[c]!, x); hi[c] = Math.max(hi[c]!, x + 1); });
      return lo.map((v, c) => v + hi[c]!);
    };
    const cx2 = edge(colCell, CW), cy2 = edge(rowCell, CH), acc = new Float64Array(CW * CH * 5);
    const cells = (b: Uint8Array) => {
      acc.fill(0);
      for (let y = 0, i = 0; y < H; y++) {
        const cy = rowCell[y]!, dy = 2 * y + 1 - cy2[cy]!, row = cy * CW;
        for (let x = 0; x < W; x++, i += 4) {
          const cx = colCell[x]!, o = (row + cx) * 5, r = b[i]!, g = b[i + 1]!, bl = b[i + 2]!, v = r + g + bl;
          acc[o] += r; acc[o + 1] += g; acc[o + 2] += bl; acc[o + 3] += (2 * x + 1 - cx2[cx]!) * v; acc[o + 4] += dy * v;
        }
      }
      const u = new Uint8Array(acc.buffer);
      let bin = '';
      for (let k = 0; k < u.length; k += 0x8000) bin += String.fromCharCode(...u.subarray(k, k + 0x8000));
      return { cells: btoa(bin) };
    };

    // 1. every word, cut and half second. The frames at every half second, frame 0 and the last, both sides of
    // every cut and each word's first are also hashed, for the next verify to compare (a readback waits for the
    // GPU, about 17 ms a frame at 1080p, so not every frame: a lyric video has four per word)
    const times = new Set<number>([0, D - f1]), hashed = new Set<number>([0, D - f1]);
    for (const w of words) for (const t of [w.start - f1, w.start + f1, (w.start + w.end) / 2, w.end]) times.add(t);
    for (const w of words) hashed.add(w.start + f1);
    for (const e of TL) for (const t of [e.start - f1, e.start + f1, e.end - f1]) { times.add(t); hashed.add(t); }
    for (let t = 0; t < D; t += 0.5) { times.add(t); hashed.add(t); }
    let frames = 0;
    const shots: { t: number; scenes: string[]; hash: string; cells: string }[] = [];
    for (const t of [...times].sort((a, b) => a - b)) {
      if (t < 0 || t >= D) continue;
      await p.still(t); frames++;
      if (hashed.has(t)) {
        await E.readPixelsAsync(ref);
        shots.push({ t, scenes: at(t), hash: hash(ref), ...cells(ref) });
      }
      if (frames % 20 === 0) await yieldNow();
    }
    // ...and the times the earlier report hashed that this run doesn't sample (a word that moved: its old start),
    // so a change there is compared too. They are compared, not kept in this report, so the list doesn't grow.
    const again: { t: number; scenes: string[]; hash: string; cells: string }[] = [];
    for (const t of earlier) {
      if (!(t >= 0 && t < D) || hashed.has(t)) continue;
      await p.still(t);
      await E.readPixelsAsync(ref);
      again.push({ t, scenes: at(t), hash: hash(ref), ...cells(ref) });
    }

    // 2. determinism: a frame must not depend on what was rendered before it. Each probe time is rendered
    // after seeking from 1 s before, from 1 s after and from 0, and (when no stateful scene is on screen)
    // straight after the previous frame, as the export renders it; the pixels must be identical.
    // A difference no bigger than a rounding step (at most ROUND_MAX/255, on at most ROUND_SHARE of the frame) is
    // rendered again, the reference and the variant back to back, up to three times: a frame that depends on how
    // it was reached differs every time, and stays an error, as does one that differs by more on a later try.
    // One that matches never depended on it: the GPU rounded a few pixels of the last pass the other way from some
    // moment of the run on, with the same inputs (seen on a laptop GPU through ANGLE/D3D11, in runs of 20 s and
    // more, where every frame rendered after that moment had the new rounding however it was reached). It is kept
    // in the report as `once` and listed as a warning; the reference rendered again serves the variants after it.
    const compare = () => {
      let differing = 0, maxDiff = 0;
      for (let i = 0; i < N; i += 4) {
        const d = Math.max(Math.abs(ref[i]! - cur[i]!), Math.abs(ref[i + 1]! - cur[i + 1]!), Math.abs(ref[i + 2]! - cur[i + 2]!));
        if (d) { differing++; if (d > maxDiff) maxDiff = d; }
      }
      return { differing, maxDiff };
    };
    const roundingStep = (c: { differing: number; maxDiff: number }) => c.differing > 0 && c.maxDiff <= roundMax && c.differing <= (N / 4) * roundShare;
    const snap = (t: number) => Math.round(t * fps) / fps;
    const probes = new Set<number>();
    for (const e of TL) { probes.add(snap(e.start)); if (e.start > 0) probes.add(snap(e.start) - f1); }
    const ws = words.length <= 8 ? words : Array.from({ length: 8 }, (_, i) => words[Math.floor((i * words.length) / 8)]!);
    for (const w of ws) probes.add(snap((w.start + w.end) / 2));
    for (let i = 0; i < 16; i++) probes.add(snap(D * ((0.5 + i * 0.6180339887) % 1))); // spread evenly, not on the beat grid
    const render = async (from: number, t: number, into: Uint8Array) => {
      await ready(from);
      await ready(t);
      E.render(from, f1, false, 1);
      E.render(t, f1, false, 1);
      await E.readPixelsAsync(into);
    };
    const statefulAt = (t: number) => at(t).some((id) => E.loaded.get(id)?.scene?.stateful);
    type Variant = { from: number; how: string; differing: number; maxDiff: number; once?: { differing: number; maxDiff: number } };
    const probeResults: { t: number; scenes: string[]; variants: Variant[] }[] = [];
    for (const t of [...probes].filter((t) => t >= 0 && t < D).sort((a, b) => a - b)) {
      const variants: { from: number; how: string }[] = [];
      if (t - 1 >= 0) variants.push({ from: t - 1, how: 'seek from 1 s before' });
      if (t + 1 < D) variants.push({ from: t + 1, how: 'seek from 1 s after' });
      // (near either end, a second seek from the other side, so frame 0 and the last frames are probed too)
      if (t - 1 < 0 && t + 2 < D) variants.push({ from: t + 2, how: 'seek from 2 s after' });
      if (t + 1 >= D && t - 2 >= 0) variants.push({ from: t - 2, how: 'seek from 2 s before' });
      if (t > 1.5) variants.push({ from: 0, how: 'seek from 0' });
      if (t - f1 >= 0 && !statefulAt(t)) variants.push({ from: t - f1, how: 'step from the previous frame' });
      if (variants.length < 2) continue;
      const res: Variant[] = [];
      await render(variants[0]!.from, t, ref);
      res.push({ ...variants[0]!, differing: 0, maxDiff: 0 });
      for (const v of variants.slice(1)) {
        await render(v.from, t, cur);
        let c = compare(), once: Variant['once'];
        if (roundingStep(c)) {
          const first = c;
          for (let k = 0; k < 3 && roundingStep(c); k++) {
            await render(variants[0]!.from, t, ref);
            await render(v.from, t, cur);
            c = compare();
          }
          if (!c.differing) once = first;
        }
        res.push({ ...v, ...c, ...(once ? { once } : {}) });
      }
      probeResults.push({ t, scenes: at(t), variants: res });
      await yieldNow();
    }

    // 3. motion blur at the hard cuts: no sub-frame of the frames either side of a cut may show a scene from
    // across it (it would double-expose the cut in every export with --samples); 4 sub-frames, widest shutter
    const leaks: { cut: number; t: number; entries: string[] }[] = [];
    for (const b of E.cuts as number[]) {
      const n = Math.ceil(b * fps - 1e-6); // the first frame at or after the cut
      for (const t of [(n - 1) / fps, n / fps]) {
        if (t < 0 || t >= D) continue;
        await ready(t);
        E.render(t, f1, false, 4, 1);
        const across = ([...E.lastEntries] as string[]).filter((id) => {
          const e = TL.find((x) => x.id === id)!;
          return t >= b ? e.end <= b : e.start >= b;
        });
        if (across.length) leaks.push({ cut: b, t, entries: across });
      }
    }

    // 4. the soundtrack: every file readable, every segment inside its file
    const segs = (p.audio ?? []) as { file: string; at: number; from: number; dur: number }[];
    const meta = (url: string) => new Promise<number | null>((resolve) => {
      const a = new Audio();
      a.preload = 'metadata';
      a.onloadedmetadata = () => resolve(Number.isFinite(a.duration) ? a.duration : null);
      a.onerror = () => resolve(null);
      a.src = url;
    });
    const fileLengths: Record<string, number | null> = {};
    for (const s of segs) if (!(s.file in fileLengths)) fileLengths[s.file] = await meta('/' + s.file.split('/').map(encodeURIComponent).join('/'));
    return { frames, shots, again, px: [W, H], probes: probeResults, cuts: E.cuts as number[], leaks, segments: segs, fileLengths };
  }, { earlier, cellsW: CELLS_W, cellsH: CELLS_H, roundMax: ROUND_MAX, roundShare: ROUND_SHARE });
}

/** A project file as JSON, or null when it is missing or isn't JSON. */
function readJson(rel: string): any {
  try { return JSON.parse(projectText(rel)); } catch { return null; }
}
/** The record the soundtrack skill's beats.py window writes into a window's audio.json and words.json. */
interface WindowRecord { song: string; from: number; to: number; file: string; fade?: number | null; name?: string; exact?: boolean }
const windowOf = (doc: any): WindowRecord | null => {
  const w = doc?.window;
  return w && typeof w === 'object' && typeof w.file === 'string' && Number.isFinite(w.from) && Number.isFinite(w.to) ? w : null;
};
/** The command that cuts the window again, from the whole song's data the soundtrack skill keeps in data/song/. */
const recut = (video: string, w: WindowRecord) =>
  `the soundtrack skill's beats.py window --video ${video} --from ${w.from} --to ${w.to}${w.fade ? ` --fade ${w.fade}` : ''}${w.name ? ` --name ${w.name}` : ''}${w.exact ? ' --exact' : ''}`;

/**
 * The timing data (data/audio.json, data/words.json) against what the video plays. A window of a song is in the
 * window's time, so the video has to play the window file (on its own, or as the music of a mix placed at 0) and
 * both files have to be that window's: otherwise every cut and lyric is off while each frame looks fine.
 * `lengthFix(file)`: what to do when data/audio.json's length isn't the one file the video plays.
 */
function checkTimingData(video: string, files: string[], duration: number) {
  const dir = `videos/${video}`, errors: string[] = [], warnings: string[] = [];
  const A = readJson(`${dir}/data/audio.json`), Wd = readJson(`${dir}/data/words.json`);
  const winA = windowOf(A), winW = windowOf(Wd);
  const named = (f: string) => (f.startsWith(`${dir}/`) ? f.slice(dir.length + 1) : f);
  if (winA) {
    const own = path.posix.normalize(`${dir}/${winA.file}`);
    const mix = files.map((f) => ({ f, m: readJson(`${f}.request.json`)?.resolved?.music }))
      .find(({ m }) => typeof m?.file === 'string' && path.posix.normalize(m.file) === own);
    if (!files.includes(own) && !mix)
      errors.push(`audio: data/audio.json is the window ${winA.from}–${winA.to} s of ${winA.song} (the soundtrack skill's beats.py window), in the window's time, but video.json ${files.length ? `plays ${files.map(named).join(', ')}` : 'plays no audio'}: set "audio": "${winA.file}" in ${dir}/video.json, with no "duration"`);
    else if (mix && Math.abs((+mix.m.at || 0) - (+mix.m.from || 0)) > 0.0005)
      warnings.push(`audio: ${named(mix.f)} holds the window from ${+mix.m.at || 0} s, but data/ is in the window's own time: place the window at 0 in mix.json`);
  }
  const lines: any[] = Array.isArray(Wd?.lines) ? Wd.lines : [];
  const timedTo = (doc: any) => (typeof doc?.audioSha256 === 'string' && doc.audioSha256 ? doc.audioSha256 : null);
  const sameWindow = (x: WindowRecord, y: WindowRecord) => x.file === y.file && x.from === y.from && x.to === y.to && x.song === y.song;
  // (a narration's words are timed to the narration, which a mix places: not the window's to match)
  if (lines.length && Wd?.source?.kind !== 'narration') {
    if (winA && !(winW && sameWindow(winA, winW)) && !(timedTo(Wd) && timedTo(Wd) === timedTo(A))) {
      const last = Math.max(0, ...lines.flatMap((l) => (Array.isArray(l?.words) ? l.words : []).map((x: any) => (Number.isFinite(x?.end) ? x.end : 0))));
      const what = winW ? `they are the window ${winW.from}–${winW.to} s's` : last > duration + 0.05 ? `they run to ${last.toFixed(2)} s, past the window's end at ${duration.toFixed(2)} s: the whole song's words, in the song's time` : 'it has no window record';
      errors.push(`words: data/words.json is not this window's words (${what}): if they are the song's, move the file to ${dir}/data/song/words.json; then cut the window again: ${recut(video, winA)}`);
    } else if (!winA && winW && !(timedTo(A) && timedTo(A) === timedTo(Wd)))
      errors.push(`words: data/words.json holds the words of the window ${winW.from}–${winW.to} s of ${winW.song}, in the window's time, but data/audio.json ${A ? `is not that window's data${typeof A.audioFile === 'string' ? ` (it was made from ${A.audioFile})` : ''}` : 'is missing'}: to play the window, cut it again (${recut(video, winW)}); to play the whole song, put ${dir}/data/song/words.json in its place`);
  }
  const win = winA ?? winW, made = typeof A?.audioFile === 'string' ? A.audioFile : null;
  const lengthFix = (file: string) => win ? `cut the window again: ${recut(video, win)}`
    : !made ? `the analysis was made from another file: analyze this one (the soundtrack skill's beats.py)`
    : path.posix.normalize(`${dir}/${made}`) === file ? `${made} has changed since it was analyzed: analyze it again (the soundtrack skill's beats.py)`
    : `the analysis was made from ${made}: play that file, or analyze this one (the soundtrack skill's beats.py)`;
  return { errors, warnings, lengthFix };
}

type Shot = { t: number; scenes: string[]; hash: string };
/**
 * How verifyInPage hashes a frame, kept in the report: a report hashed another way isn't compared, since every
 * frame would differ (2: the lanes rotate their state; 1, unmarked: they didn't).
 */
const HASH_VERSION = 2;
type Entry = { id: string; start: number; end: number };
/**
 * A difference of a rounding step: at most ROUND_MAX/255 on at most ROUND_SHARE of the frame's pixels. A laptop GPU
 * through ANGLE/D3D11 failed a full verify about 7 runs in 10 by 1/255 on 20-180 pixels, with the scenes' output,
 * the bloom targets and every post parameter bit-identical on those frames: from some moment of a long run on, the
 * last 8-bit pass rounded a few pixels the other way however the frame was reached. In a run, verifyInPage
 * renders such a probe again and compares the pixels; across runs, changesSince lists apart a frame whose cells
 * changed no more than such a step can.
 */
const ROUND_MAX = 2, ROUND_SHARE = 5e-4;
/**
 * Each hashed frame's cells (verifyInPage's `cells`), in a file beside the report (`<report>.cells`) that the report
 * names by its digest, so a report copied without it, or beside another run's, is compared by hash alone. The
 * format: "AVC1", u16 cells across and down, u32 the frame's pixels across and down, u32 the count; then per frame
 * f64 t and its cells' five f64s each (little-endian). About 6 KB a frame.
 */
const CELLS_W = 16, CELLS_H = 9, CELLS_MAGIC = 'AVC1', CELL_VALUES = CELLS_W * CELLS_H * 5;
type Celled = Shot & { cells: string };
function packCells(shots: Celled[], px: number[]): Uint8Array {
  const rec = 8 + CELL_VALUES * 8;
  const buf = new Uint8Array(20 + shots.length * rec), dv = new DataView(buf.buffer);
  buf.set(new TextEncoder().encode(CELLS_MAGIC), 0);
  dv.setUint16(4, CELLS_W, true); dv.setUint16(6, CELLS_H, true);
  dv.setUint32(8, px[0]!, true); dv.setUint32(12, px[1]!, true); dv.setUint32(16, shots.length, true);
  shots.forEach((s, k) => {
    const o = 20 + k * rec, v = cellValues(s.cells);
    dv.setFloat64(o, s.t, true);
    for (let j = 0; j < CELL_VALUES; j++) dv.setFloat64(o + 8 + 8 * j, v[j]!, true);
  });
  return buf;
}
/** A frame's cells as verifyInPage sends them (base64 of float64s in the platform's order: little-endian here). */
const cellValues = (b64: string) => { const u = Buffer.from(b64, 'base64'); return new Float64Array(u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength)); };
const digestOf = (b: Uint8Array) => new Bun.CryptoHasher('sha256').update(b).digest('hex');
/** The cells beside an earlier report, by time, with the frame's size, or why there are none to compare with. */
function readCells(report: string, digest: unknown): { px: number[]; at: Map<number, Float64Array> } | string {
  const f = `${report}.cells`, name = path.basename(f);
  if (typeof digest !== 'string') return 'it has no cells (an older render.ts)';
  if (!existsSync(f)) return `no ${name} beside it`;
  let buf: Uint8Array;
  try { buf = new Uint8Array(readFileSync(f)); } catch (e) { return `${name} can't be read (${(e as Error).message})`; }
  if (digestOf(buf) !== digest) return `the ${name} beside it is another run's`;
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  if (buf.length < 20 || new TextDecoder().decode(buf.subarray(0, 4)) !== CELLS_MAGIC
    || dv.getUint16(4, true) !== CELLS_W || dv.getUint16(6, true) !== CELLS_H) return `${name} is in another format`;
  const n = dv.getUint32(16, true), rec = 8 + CELL_VALUES * 8, at = new Map<number, Float64Array>();
  if (buf.length !== 20 + n * rec) return `${name} is cut short`;
  for (let k = 0; k < n; k++) {
    const o = 20 + k * rec, v = new Float64Array(CELL_VALUES);
    for (let j = 0; j < CELL_VALUES; j++) v[j] = dv.getFloat64(o + 8 + 8 * j, true);
    at.set(dv.getFloat64(o, true), v);
  }
  return { px: [dv.getUint32(8, true), dv.getUint32(12, true)], at };
}
/**
 * Whether two renders of a frame (W x H) differ by no more than a rounding step can, as far as their cells tell: at
 * most ROUND_SHARE of the pixels moving at most ROUND_MAX levels in each channel changes each channel's cell sums by
 * ROUND_MAX for each such pixel in all, and a brightness moment by 3 x ROUND_MAX times the cell's width (or height).
 * It is evidence, not the cause: a change that small passes too (a thin line moved a pixel), and so would one
 * that moves no cell's sums or moments (a cell's content mirrored).
 */
function roundingSized(a: Float64Array, b: Float64Array, px: number[]) {
  const k = Math.floor(ROUND_SHARE * px[0]! * px[1]!), w = Math.ceil(px[0]! / CELLS_W), h = Math.ceil(px[1]! / CELLS_H);
  const most = [k * ROUND_MAX, k * ROUND_MAX, k * ROUND_MAX, 3 * k * ROUND_MAX * w, 3 * k * ROUND_MAX * h];
  if (a.length !== CELL_VALUES || b.length !== CELL_VALUES) return false;
  const off = [0, 0, 0, 0, 0];
  for (let i = 0; i < CELL_VALUES; i++) off[i % 5] += Math.abs(a[i]! - b[i]!);
  return off.every((v, j) => v <= most[j]!);
}
/**
 * What changed since an earlier verify of the same video (`prev`, its report): the frames both rendered at the
 * same times, compared by the hash of their pixels, so a sampled frame that changed is known, not guessed (a frame is
 * a function of t); a change of length; and the timeline entries that were added, removed or moved. A frame whose
 * hash changed with its cells within what a rounding step can change (roundingSized, against the earlier report's
 * `cells`, or why there are none) is counted apart from the stretches, with its time. `lines` are for the console,
 * `report` for verify.json. A report from another size, scale, frame rate, path or --only isn't compared.
 */
function changesSince(prev: any, from: string, shots: Celled[], info: Info, timeline: Entry[], cells: ReturnType<typeof readCells>) {
  const d = typeof prev?.at === 'string' ? new Date(prev.at) : null, two = (n: number) => String(n).padStart(2, '0');
  const when = d && !isNaN(+d) ? `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}` : 'an earlier run';
  const head = `changed since the verify of ${when} (${from})`;
  const was = (k: string, a: unknown, b: unknown) => (JSON.stringify(a) === JSON.stringify(b) ? null : `${k} ${JSON.stringify(a)}, now ${JSON.stringify(b)}`);
  const why = !Array.isArray(prev?.shots) ? 'it predates frame hashes'
    : (prev.hashVersion ?? 1) !== HASH_VERSION ? 'another copy of render.ts hashed its frames another way'
    : prev.video !== info.video ? `it is of video ${JSON.stringify(prev.video)}`
    : was('size', prev.size, [info.logicalWidth, info.logicalHeight]) ?? was('scale', prev.scale, SCALE) ?? was('fps', prev.fps, info.fps)
      ?? was('path', prev.path, info.exporting ? 'full quality (ctx.export)' : 'preview (--as-preview)') ?? was('--only', prev.only, ONLY.length ? ONLY : null);
  if (why) return { lines: [`changes: not compared with ${from} (${why})`], report: { since: from, compared: false, why } };
  // a change of length: the time only one run has can't be compared, so it is named (a video cut to half its
  // length with its timeline left as it was would otherwise show no sampled frame changed)
  const D = info.duration, D0 = typeof prev.duration === 'number' && Number.isFinite(prev.duration) ? prev.duration : D;
  const resized = Math.abs(D0 - D) > 1e-6, both = Math.min(D0, D);
  // (keyed by the exact time: both runs compute it the same way, and JSON keeps a number exactly; a rounded
  // key would merge a word's frame at 0.49997 s with the half second's at 0.5, two different frames)
  const before = new Map<number, string>((prev.shots as Shot[]).map((s) => [s.t, s.hash]));
  // stretches of changed frames: a run of them, broken by a frame that is the same (a time only one run
  // rendered, such as a word that moved, is neither)
  // (a frame changed by a rounding step at most counts in `changed` and is listed apart, outside the stretches)
  const runs: Shot[][] = [], rounding: number[] = [];
  let compared = 0, changed = 0, open = false;
  for (const s of [...shots].sort((a, b) => a.t - b.t)) {
    const h = before.get(s.t);
    if (h === undefined) continue;
    compared++;
    if (h === s.hash) { open = false; continue; }
    changed++;
    const was = typeof cells === 'string' ? undefined : cells.at.get(s.t);
    if (was && typeof cells !== 'string' && roundingSized(was, cellValues(s.cells), cells.px)) { rounding.push(s.t); open = false; continue; }
    if (open) runs.at(-1)!.push(s); else { runs.push([s]); open = true; }
  }
  const real = changed - rounding.length;
  const stretches = runs.map((r) => ({ from: r[0]!.t, to: r.at(-1)!.t, scenes: [...new Set(r.flatMap((s) => s.scenes))] }));
  const named = (ids: string[]) => (ids.length ? ids.map((x) => `'${x}'`).join(', ') : 'no scene');
  const span = (s: { from: number; to: number }) => (s.from === s.to ? `${s.from.toFixed(3)} s` : `${s.from.toFixed(3)}–${s.to.toFixed(3)} s`);
  const old = new Map<string, Entry>(Array.isArray(prev.timeline) ? (prev.timeline as Entry[]).map((e) => [e.id, e]) : []);
  const now = new Map<string, Entry>(timeline.map((e) => [e.id, e]));
  const moved: string[] = [];
  const at = (e: Entry) => `${e.start.toFixed(3)}–${e.end.toFixed(3)}`;
  for (const [id, e] of now) {
    const o = old.get(id);
    if (!o) moved.push(`'${id}' added at ${at(e)} s`);
    else if (Math.abs(o.start - e.start) > 1e-6 || Math.abs(o.end - e.end) > 1e-6) moved.push(`'${id}' ${at(o)} → ${at(e)} s`);
  }
  for (const id of old.keys()) if (!now.has(id)) moved.push(`'${id}' removed`);
  const ts = (xs: number[]) => xs.slice(0, 8).map((t) => `${t.toFixed(3)} s`).join(', ') + (xs.length > 8 ? ', …' : '');
  // (the hashes that changed come first, every one of them: the cells' measurements are evidence about a frame, and
  // some changes keep them all, such as a checkerboard of black and white squares inverted)
  const within = `${CELLS_W}x${CELLS_H} cells' sums and moments within a rounding step's tolerances`;
  const lines = [!changed
    ? `${head}: no sampled frame${resized ? ` in the 0–${both.toFixed(3)} s both runs have` : ''} (${compared} compared)`
    : !real
    ? `${head}: ${changed} of ${compared} sampled frames' hashes${resized ? ` in the 0–${both.toFixed(3)} s both runs have` : ''}, ${changed === 1 ? 'its' : 'each with its'} ${within}`
    : `${head}: ${real} of ${compared} sampled frames, in ${stretches.map((s) => `${span(s)} (${named(s.scenes)})`).join('; ')}`
      + (real > 0.9 * compared && compared >= 10 ? ' — nearly every frame: as after a change to what every scene shares (src/look.ts, POST, the engine, a font); if nothing like that changed, the browser or the GPU did' : '')];
  if (rounding.length)
    lines.push(`${real ? `${rounding.length} more whose hash changed, each with its ${within}: ` : 'at '}${ts(rounding)}${rounding.length > 8 ? ' (every time in changes.roundingSized.times)' : ''}: as when a GPU rounds a few pixels the other way, or a change those measurements don't see (a thin line moved a pixel, a pattern of black and white squares inverted); look at any outside the change`);
  else if (changed && typeof cells === 'string') lines.push(`(every changed frame counts: ${cells}, so a rounding step can't be told from a change)`);
  if (resized) lines.push(`length since then: ${D0.toFixed(3)} → ${D.toFixed(3)} s (${both.toFixed(3)}–${Math.max(D0, D).toFixed(3)} s ${D < D0 ? 'removed' : 'added'}, not compared)`);
  if (moved.length) lines.push(`timeline since then: ${moved.join('; ')}`);
  return { lines, report: { since: from, at: prev.at ?? null, compared, changed,
    roundingSized: { count: rounding.length, times: rounding, by: "hashes that changed, each cell's channel sums and brightness moments within what a rounding step can change: evidence, not the cause" },
    cells: typeof cells === 'string' ? cells : 'compared', stretches, duration: resized ? { was: D0, now: D } : null, timeline: moved } };
}

async function verify(page: Page, info: Info, logs: string[], out: string) {
  const t0 = performance.now();
  // the earlier report to compare with: --since <report>, else the one this run replaces
  const since = opt('since') ? path.resolve(opt('since')!) : out;
  if (opt('since') && !existsSync(since)) fail(`--since ${opt('since')}: no such report (an earlier verify.json, kept for instance in a critic round's folder)`);
  let prev: any = null;
  try { prev = existsSync(since) ? JSON.parse(readFileSync(since, 'utf8')) : null; } catch {}
  // (the earlier report's sample times, so a frame it sampled that this run wouldn't, such as a moved word's, is compared too)
  const earlier: number[] = Array.isArray(prev?.shots) ? prev.shots.map((s: Shot) => s.t).filter((t: unknown) => typeof t === 'number' && Number.isFinite(t)) : [];
  // (read before this run writes its own beside the report it replaces)
  const prevCells = prev ? readCells(since, prev.cells?.sha256) : 'none';
  const r = await verifyInPage(page, earlier);
  const errors: string[] = [], warnings: string[] = [...info.warnings];
  const D = info.duration;
  // scene and boot errors, as they stand after all those renders
  const sceneErrors: string[] = await page.evaluate(() => (window as any).__audara.errors);
  errors.push(...sceneErrors);
  // determinism
  const bad = r.probes.filter((p) => p.variants.some((v) => v.differing > 0));
  const perScene: Record<string, { probes: number; mismatches: number }> = {};
  for (const p of r.probes) for (const id of p.scenes.length ? p.scenes : ['(none)']) {
    const s = (perScene[id] ??= { probes: 0, mismatches: 0 });
    s.probes++;
    if (p.variants.some((v) => v.differing > 0)) s.mismatches++;
  }
  // (one line per scene; every probe and variant is in the report)
  const groups = new Map<string, typeof bad>();
  for (const p of bad) {
    const k = p.scenes.length ? p.scenes.map((s) => `'${s}'`).join(' + ') : 'no scene';
    groups.set(k, [...(groups.get(k) ?? []), p]);
  }
  for (const [k, ps] of groups) {
    const all = r.probes.filter((p) => (p.scenes.length ? p.scenes.map((s) => `'${s}'`).join(' + ') : 'no scene') === k).length;
    const vs = ps.flatMap((p) => p.variants.filter((v) => v.differing > 0));
    const hows = [...new Set(vs.map((v) => v.how))];
    const ts = ps.map((p) => p.t.toFixed(3));
    errors.push(`determinism: ${k} renders the same t differently at ${ps.length} of ${all} probes (t=${ts.slice(0, 6).join(', ')}${ts.length > 6 ? ', …' : ''}; up to ${Math.max(...vs.map((v) => v.differing))} px differ, max ${Math.max(...vs.map((v) => v.maxDiff))}/255) when reached by ${hows.join(' / ')} instead of "${ps[0]!.variants[0]!.how}". A frame must depend on t only: look for Math.random(), Date.now(), performance.now(), state kept between render() calls, a render target not fully overwritten, or (a few pixels off by 1/255, at other probes when verify runs again) overlapping faces blended in a multisampled target (transparent meshes in a makeRT with samples: use samples 0, at pxScale 2 * SCALE for smooth edges) or added (LineBatch blend 'add': use 'max'), which some GPUs round differently from one render to the next.`);
  }
  // (differences of a rounding step that didn't come back when both renders were made again: verifyInPage, step 2)
  const once = r.probes.flatMap((p) => p.variants.filter((v) => v.once).map((v) => ({ t: p.t, ...v.once! })));
  if (once.length) {
    const ts = [...new Set(once.map((o) => o.t.toFixed(3)))];
    warnings.push(`determinism: at ${ts.length} of ${r.probes.length} probes (t=${ts.slice(0, 6).join(', ')}${ts.length > 6 ? ', …' : ''}) a render differed by a rounding step (up to ${Math.max(...once.map((o) => o.differing))} px and ${Math.max(...once.map((o) => o.maxDiff))}/255) and matched on a later try, the reference and the variant rendered again back to back: as when a GPU rounds a few pixels of the last pass the other way from some moment of a long run on, however a frame is reached (a frame that depends on what came before it went on differing)`);
  }
  // motion blur across the cuts
  for (const l of r.leaks)
    errors.push(`motion blur: with --samples, the frame at ${l.t.toFixed(3)} s blends in ${l.entries.map((x) => `'${x}'`).join(', ')} from across the cut at ${l.cut.toFixed(3)} s (a double exposure on the cut): the engine keeps sub-frames on their frame's side of a cut (Engine.render, sameSide), so look there`);
  // entries left out by --only render black: what verify checked is only what was loaded
  if (ONLY.length) {
    const left = info.timeline.map((e) => e.id).filter((id) => !ONLY.includes(id));
    if (left.length) warnings.push(`--only ${ONLY.join(',')}: ${left.join(', ')} not loaded (they rendered black; verify the whole video before calling it done)`);
  }
  // the soundtrack against the timeline
  for (const [file, len] of Object.entries(r.fileLengths)) if (len === null) errors.push(`audio: cannot read ${file}`);
  for (const s of r.segments) {
    const len = r.fileLengths[s.file];
    if (len != null && s.from + s.dur > len + 0.05) errors.push(`audio: a segment of ${s.file} plays ${s.from.toFixed(3)}–${(s.from + s.dur).toFixed(3)} s, past the file's end (${len.toFixed(3)} s)`);
  }
  // the timing data against what plays (one fix per problem: a window not played says so, not its length)
  const timing = checkTimingData(info.video, [...new Set(r.segments.map((s) => s.file))], D);
  errors.push(...timing.errors);
  warnings.push(...timing.warnings);
  if (r.segments.length) {
    const end = Math.max(...r.segments.map((s) => s.at + s.dur));
    const single = r.segments.length === 1 && r.segments[0]!.at === 0 && r.segments[0]!.from === 0;
    const len = single ? r.fileLengths[r.segments[0]!.file] : null;
    if (single && info.durationSource === 'data/audio.json' && len != null && Math.abs(len - D) > 0.1) {
      if (!timing.errors.length) errors.push(`audio: data/audio.json says the video is ${D.toFixed(3)} s but ${r.segments[0]!.file} is ${len.toFixed(3)} s: ${timing.lengthFix(r.segments[0]!.file)}`);
    } else if (Math.abs(end - D) > 0.1)
      warnings.push(end < D ? `audio: the soundtrack ends at ${end.toFixed(2)} s, the video at ${D.toFixed(2)} s (silence at the end)` : `audio: the video ends at ${D.toFixed(2)} s and cuts the soundtrack (which runs to ${end.toFixed(2)} s)`);
  } else warnings.push('audio: none (a silent video)');
  // gaps: time with no scene renders black
  const spans = [...info.timeline].sort((a, b) => a.start - b.start);
  let covered = 0;
  for (const e of spans) {
    if (e.start > covered + 1e-6) warnings.push(`no scene from ${covered.toFixed(3)} to ${Math.min(e.start, D).toFixed(3)} s (renders black)`);
    covered = Math.max(covered, e.end);
  }
  if (covered < D - 1e-6) warnings.push(`no scene from ${covered.toFixed(3)} to ${D.toFixed(3)} s (renders black)`);
  // (WebGL errors are console warnings: a draw the GPU refused leaves part of a frame missing)
  const browserErrors = logs.filter(isProblem);
  errors.push(...browserErrors.map((l) => `browser: ${l}${SECOND_THREE.test(l) ? ` ${SECOND_THREE_FIX}` : ''}`));
  const passed = errors.length === 0;
  const renders = r.probes.reduce((n, p) => n + p.variants.length, 0);
  const rel = path.relative(PROJECT, since), from = rel.startsWith('..') || path.isAbsolute(rel) ? since : rel.replace(/\\/g, '/');
  const changes = prev ? changesSince(prev, from, [...r.shots, ...r.again], info, info.timeline, prevCells)
    : { lines: ['changes: none to compare (the first verify here: the next one names the stretches that change after it)'], report: null };
  const cellsFile = packCells(r.shots, r.px);
  const result = {
    passed, at: new Date().toISOString(), video: info.video, title: info.title, duration: D, durationSource: info.durationSource, fps: info.fps,
    size: [info.logicalWidth, info.logicalHeight], scale: SCALE, frames: r.frames, only: ONLY.length ? ONLY : null,
    path: info.exporting ? 'full quality (ctx.export)' : 'preview (--as-preview)',
    determinism: { probes: r.probes.length, renders, mismatches: bad.length, perScene, details: r.probes },
    cuts: { times: r.cuts, motionBlurLeaks: r.leaks },
    audio: { segments: r.segments, fileLengths: r.fileLengths },
    timeline: info.timeline, errors, warnings, browserLog: logs, seconds: +((performance.now() - t0) / 1000).toFixed(1),
    changes: changes.report,
    // (the frames step 1 hashed, with their scenes: what the next verify compares; their cells in the file beside
    // the report, which it names by digest)
    hashVersion: HASH_VERSION, shots: r.shots.map(({ t, scenes, hash }) => ({ t, scenes, hash })),
    cells: { file: `${path.basename(out)}.cells`, sha256: digestOf(cellsFile), grid: [CELLS_W, CELLS_H] },
  };
  mkdirSync(path.dirname(out), { recursive: true });
  await Bun.write(`${out}.cells`, cellsFile);
  await Bun.write(out, JSON.stringify(result, null, 2));
  console.log(`verify ${info.video}${info.exporting ? '' : " (the scenes' preview path)"}: ${passed ? 'PASS' : 'FAIL'}  ${r.frames} frames, ${r.probes.length} determinism probes (${renders} renders, ${bad.length} mismatched), ${r.cuts.length} cut${r.cuts.length === 1 ? '' : 's'} checked for motion-blur leaks (${r.leaks.length} leaking), ${errors.length} error${errors.length === 1 ? '' : 's'}, ${warnings.length} warning${warnings.length === 1 ? '' : 's'}  (${result.seconds}s)`);
  for (const e of errors) console.log(`  error: ${e}`);
  for (const w of warnings) console.log(`  warning: ${w}`);
  for (const l of changes.lines) console.log(`  ${l}`);
  console.log(`  report: ${out}`);
  return passed;
}

/** perf's timing loop, run in the page: ms per frame until the GPU is done (and with the readback). */
function measure(page: Page, o: { from: number; n: number; fps: number; bare: boolean; readback: boolean }) {
  return page.evaluate(async ({ from, n, fps, bare, readback, samples, shutter }) => {
    const P = (window as any).__audara, E = P.engine;
    const buf = new Uint8Array(P.width * P.height * 4);
    const stats = (ms: number[]) => {
      const s = [...ms].sort((a, b) => a - b);
      return { avg: s.reduce((a, b) => a + b, 0) / s.length, p50: s[s.length >> 1]!, p95: s[Math.floor(s.length * 0.95)]!, max: s[s.length - 1]! };
    };
    const frame: number[] = [], full: number[] = [], used: Record<number, number> = {};
    // (streamed footage, loaded outside the timing, as the preview loads it ahead; an engine from before
    // Engine.prepare has nothing to load)
    const ready = (t: number) => (!bare && typeof E.prepare === 'function' ? E.prepare(t - 1 / fps, t + 1 / fps) : null);
    E.bare = bare; // (no scene at all: the engine's own post-processing and HUD)
    await ready(from);
    E.render(from, 1 / fps, false); E.sync(); // (the seek, outside the timing)
    for (let i = 0; i < n; i++) {
      await ready(from + i / fps);
      const a = performance.now();
      const k = E.render(from + i / fps, 1 / fps, false, samples, shutter);
      E.sync();
      frame.push(performance.now() - a);
      if (readback) { await E.readPixelsAsync(buf); full.push(performance.now() - a); }
      used[k] = (used[k] ?? 0) + 1;
    }
    E.bare = false;
    return { frame: stats(frame), full: readback ? stats(full) : null, used };
  }, { ...o, samples: SAMPLES, shutter: SHUTTER });
}

// ------------------------------------------------------------------ main
async function main() {
  if (!MODES.includes(mode)) fail(`unknown mode '${mode}': use one of ${MODES.join(', ')}`);
  const unknown = argv.filter((a) => a.startsWith('--') && !OPTIONS.has(a.slice(2)));
  if (unknown.length)
    fail(`${unknown.join(', ')}: not an option of this render.ts (its header lists every one). An instruction that names it is for a newer copy: the code-video skill's scripts/init.ts run again with --force updates the project's scripts, keeping each old file as <file>.orig`);
  // (an option given without its value reads as not given: --size alone would render the video's own format
  // into its own folder, a bare --out would write to the default path)
  const bare = argv.filter((a, i) => a.startsWith('--') && !FLAGS.has(a.slice(2)) && (argv[i + 1] === undefined || argv[i + 1]!.startsWith('--')));
  if (bare.length) fail(`${bare.join(', ')}: no value after it (the header says what each option takes)`);
  if (opt('accept') !== undefined && mode !== 'video' && mode !== 'poster') fail(`--accept is for a final render or a poster; ${mode} renders every take as it is`);
  if (DRAFT && mode !== 'video') fail(`--draft is for video (a quick look at the motion); ${mode} ${mode === 'poster' ? 'is the full-quality frame' : 'renders one sub-frame per frame already'}`);
  if ((opt('jobs') !== undefined || flag('resume')) && mode !== 'video') fail(`--jobs and --resume are for video (a render in pieces, several at once)`);
  if (flag('resume') && opt('jobs') === undefined) fail('--resume reuses the pieces of an interrupted --jobs run: give --jobs (any count) and every other option as that run');
  if (opt('url') && opt('jobs') !== undefined) fail('--jobs renders through its own private server; leave --url out');
  JOBS = opt('jobs') === undefined ? 0 : int('jobs', '1');
  parseSampling();
  if (mode === 'verify' && (SAMPLES_GIVEN || opt('shutter') !== undefined))
    console.log("verify: --samples and --shutter don't apply (its renders are fixed: one sub-frame, and four over the whole frame time at the cuts)");
  // (stopping needs no video)
  if (mode === 'preview' && flag('stop')) return stopPreview();
  const videos = listVideos();
  const name = opt('video') ?? defaultVideo(videos);
  if (!name) fail(`no videos in ${PROJECT}: add videos/<video>/video.json`);
  if (!videos.includes(name!)) fail(`unknown video '${name}' (--video): the videos here are ${videos.join(', ') || 'none'}`);
  checkVideoJson(name!);
  // (the video's own shutter, where --shutter doesn't say otherwise for this run; a value that can't be one is
  // reported either way)
  let own: number | null = null;
  try { own = ownShutter(name!); } catch (e) { fail((e as Error).message); }
  if (opt('shutter') === undefined) SHUTTER = own ?? SHUTTER;
  parseSize(name!);
  // (the format's folder, made by whichever command names it first, preview and link too: the preview's format
  // menu lists the folders it finds there)
  if (SIZE) mkdirSync(path.join(PROJECT, 'out', name!, sizeTag()!), { recursive: true });
  if (mode === 'link') return link(name!);
  if (mode === 'preview') return preview(name!);
  const OUT = path.join(PROJECT, 'out', name!, ...(SIZE ? [sizeTag()!] : []));
  console.log(`video: ${name}${SIZE ? ` at ${sizeTag()} (--size: into out/${name}/${sizeTag()}/)` : ''}${opt('video') ? '' : ` (default; others: ${videos.filter((v) => v !== name).join(', ') || 'none'})`}`);
  // (an explicit --out wins over --size: one copied from a command for the video's own format, such as
  // --out out/<video>/sheet.png, would replace that format's file)
  if (SIZE && opt('out')) {
    const o = path.resolve(opt('out')!);
    const under = (dir: string) => { const r = path.relative(dir, o); return !!r && !r.startsWith('..') && !path.isAbsolute(r); };
    // (a short's folder, out/<video>/shorts/, holds no file of the video's own format)
    if (under(path.join(PROJECT, 'out', name!)) && !under(OUT) && !under(path.join(PROJECT, 'out', name!, 'shorts')))
      console.log(`warning: --out ${opt('out')} is outside out/${name}/${sizeTag()}/, where --size keeps this format's files: if a file of the video's own format is there, this run replaces it`);
  }

  SHOTS_AT_START = shotManifests();
  const server = await ensureServer();
  let browser: Browser | undefined;
  let ok = true;
  try {
    browser = await launch();
    // (perf opens the preview path's page itself: this one draws the full-quality path)
    const { page, logs, info, shots } = await openPage(browser, server, name!, AS_PREVIEW && mode !== 'perf');
    if (mode !== 'verify' && info.errors.length) fail('SCENE ERRORS:\n' + info.errors.join('\n'));
    // (the shot versions the page opened: kept from a make meanwhile; a review take among the shots is said, and is
    // never the final render)
    lease(draftShots(shots));
    OPENED = openedManifests(shots);
    const all = takes(shots, SCALE), review = all.filter((k) => k.draft);
    const unknownShots = ACCEPTED.filter((a) => !shots.has(a));
    if (unknownShots.length) fail(`--accept ${unknownShots.join(',')}: this video opens no such shot. The shots it opens: ${[...shots.keys()].sort().join(', ') || 'none'}`);
    /** Names the review takes a look shows (any render but a delivery). */
    const sayReview = () => {
      if (!review.length) return;
      const made = review.filter((k) => k.made).map((k) => k.shot);
      console.log(`review takes here, not for a final render or a poster: ${review.map((k) => `${k.shot}${k.is ? ` (${k.is}${k.needs && !k.made ? `; a final render at --scale ${SCALE} needs ${k.needs}` : ''})` : ''}`).join(', ')}${made.length ? `. ${finalCommand(made, SCALE)} makes ${made.length < review.length ? `${made.join(', ')}'s` : made.length > 1 ? 'their finals' : 'its final'}${SCALE === 1 ? ' (with --scale N for a render at N times the size)' : ''}` : ''}`);
    };
    /** Stops a delivery that a take isn't ready for, unless --accept names it. */
    const deliver = (what: string) => {
      const short = all.filter((k) => k.why), stops = short.filter((k) => !ACCEPTED.includes(k.shot)), as = short.filter((k) => ACCEPTED.includes(k.shot));
      if (stops.length)
        fail(`${what} isn't made from ${stops.length > 1 ? 'these takes' : 'this take'}:\n${finalsNeeded(stops, SCALE)}\nThen run this again. --accept ${[...as, ...stops].map((k) => k.shot).join(',')} renders ${stops.length > 1 ? 'them' : 'it'} as ${stops.length > 1 ? 'they are' : 'it is'}, enlarged where smaller, once the director has accepted that. A range, --only, --draft or --as-preview renders every take as it is, named for what it is`);
      if (as.length) console.log(`accepted as they are (--accept): ${as.map((k) => `${k.shot}, ${k.why}${k.is ? ` (${k.is})` : ''}`).join('; ')}`);
    };
    if (mode === 'poster' && !AS_PREVIEW) deliver('a poster, the frame at full quality,');
    else if (['stills', 'sheet', 'verify', 'poster'].includes(mode)) sayReview();
    const fps = info.fps, D = info.duration;
    // the export's last frame (video() renders frames 0 .. round(D * fps) - 1)
    const lastFrame = Math.max(0, Math.round(D * fps) - 1);
    const inside = (t: number, k = 't') => {
      if (t < 0 || t >= D) fail(`--${k} ${t}: outside the video, which runs from 0 to ${D} s (its last frame is at ${(lastFrame / fps).toFixed(3)} s)`);
    };
    if (mode === 'verify') {
      // (the preview path's report and one of a few entries get names of their own: qc.py --cuts, the delivery and
      // the next whole verify read verify.json)
      const report = ['verify', ...(ONLY.length ? [`only-${ONLY.join('+')}`] : []), ...(AS_PREVIEW ? ['preview'] : [])].join('-') + '.json';
      ok = await verify(page, info, logs, path.resolve(opt('out', path.join(OUT, report))!));
    } else if (mode === 'gpu') {
      console.log(await page.evaluate(() => {
        const gl = document.createElement('canvas').getContext('webgl2')!;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
      }));
    } else if (mode === 'stills') {
      const times = timesOf('t', opt('t') ?? '0');
      for (const t of times) inside(t);
      const dir = path.resolve(opt('out', path.join(OUT, AS_PREVIEW ? 'stills-preview' : 'stills'))!);
      const shots = times.map((t) => ({ t, file: path.join(dir, `f_${t.toFixed(2).padStart(7, '0')}.png`) }));
      const used = await stills(page, shots);
      if (typeof SAMPLES !== 'number') shots.forEach((s, i) => console.log(`t=${s.t}: ${used[i]} sub-frames`));
      console.log(shots.map((s) => s.file).join('\n'));
    } else if (mode === 'poster') {
      if (opt('t') === undefined) fail('poster needs --t <seconds>: the moment that best stands for the video (that one frame is rendered at full quality)');
      const ts = timesOf('t', opt('t')!);
      if (ts.length !== 1) fail(`--t ${opt('t')}: a poster is one frame, so one time`);
      const t = ts[0]!;
      inside(t);
      const file = path.resolve(opt('out', path.join(OUT, `poster${AS_PREVIEW ? '-preview' : ''}.png`))!);
      if (path.extname(file).toLowerCase() !== '.png') fail(`--out ${opt('out')}: a poster is written as a .png file`);
      await settleSampling(page, t, t, 1 / fps);
      const [k] = await stills(page, [{ t, file }]);
      console.log(`poster at ${t} s: ${k} sub-frame${k === 1 ? '' : 's'}, shutter ${SHUTTER}, ${info.width}x${info.height}`);
      console.log(file);
    } else if (mode === 'sheet') {
      const clampN = (m: number) => Math.min(Math.max(0, m), lastFrame);
      const groups: Tile[][] = [];
      const tags: string[] = [];
      if (flag('cuts')) {
        // where blank or broken frames hide: frame 0, the last frame, and every cut (every time an entry starts
        // or ends inside the video: a hard cut, either edge of a crossfade, a scene against black), each as the
        // frame at or after it with its neighbours and 0.1 s either side, on a row of its own
        groups.push([{ t: 0, tag: 'first' }, { t: lastFrame / fps, tag: 'last' }]);
        const k = Math.max(1, Math.round(0.1 * fps)), s = (k / fps).toFixed(2);
        const bounds = info.timeline.flatMap((e) => [e.start, e.end]).filter((b) => b > 1e-6 && b < D - 1e-6);
        const cutFrames = [...new Set(bounds.map((b) => Math.ceil(b * fps - 1e-6)))].sort((a, b) => a - b);
        for (const n of cutFrames) {
          const row: (Tile & { m: number })[] = [];
          for (const [m, tag] of [[n - k, `-${s}s`], [n - 1, '-1f'], [n, 'cut'], [n + 1, '+1f'], [n + k, `+${s}s`]] as const)
            if (!row.some((x) => x.m === clampN(m))) row.push({ m: clampN(m), t: clampN(m) / fps, tag });
          groups.push(row.map(({ t, tag }) => ({ t, tag })));
        }
        tags.push('cuts');
      }
      if (opt('times')) {
        const times = timesOf('times', opt('times')!);
        for (const t of times) inside(t, 'times');
        groups.push(times.map((t) => ({ t })));
        tags.push('times');
      }
      if (!groups.length) {
        // the whole video by default
        const from = num('from', '0'), to = num('to', String(D)), n = int('n', '12');
        if (!(to > from) && n > 1) fail(`--from ${from} --to ${to}: an empty range`);
        groups.push(Array.from({ length: n }, (_, i) => ({ t: clampN(Math.round((from + ((to - from) * i) / Math.max(1, n - 1)) * fps)) / fps })));
        tags.push(`${from}-${+to.toFixed(3)}`);
      }
      // thumbnails of the same area whatever the frame's shape, as many columns as fit (a cut per row with
      // --cuts), each thumbnail made narrower if the columns asked for wouldn't fit
      const aspect = info.logicalWidth / info.logicalHeight;
      let tw = opt('thumb') ? int('thumb', '480', 16) : Math.round(Math.sqrt(SHEET.area * aspect));
      const cols = opt('cols') ? int('cols', '4') : flag('cuts') ? 5 : Math.max(1, Math.floor((SHEET.maxW - SHEET.pad) / (tw + SHEET.pad)));
      if (!opt('thumb')) tw = Math.max(16, Math.min(tw, Math.floor((SHEET.maxW - SHEET.pad) / cols) - SHEET.pad));
      const out = path.resolve(opt('out', path.join(OUT, 'sheets', `sheet_${tags.join('+')}${AS_PREVIEW ? '-preview' : ''}.png`))!);
      if (path.extname(out).toLowerCase() !== '.png') fail(`--out ${opt('out')}: a sheet is written as a .png file`);
      const r = await sheet(page, info, groups, cols, tw, out);
      const frames = groups.reduce((a, g) => a + g.length, 0);
      console.log(`sheet: ${frames} frame${frames === 1 ? '' : 's'}, ${r.rows} row${r.rows === 1 ? '' : 's'} of up to ${r.cols}, thumbnails ${tw}x${r.th}${r.files.length > 1 ? `, on ${r.files.length} pages` : ''}`);
      console.log(r.files.join('\n'));
    } else if (mode === 'perf') {
      const from = num('from', '0'), to = num('to', String(Math.min(D, 5)));
      const n = Math.round((Math.min(to, D) - from) * fps); // (counted by index: adding 1/fps to t drifts)
      if (!(n > 0)) fail(`--from ${from} --to ${to}: nothing to measure`);
      // the scenes read ctx.export once, when they start: the preview's path is timed in a page of its own
      const pv = await openPage(browser, server, name!, true);
      if (pv.info.errors.length) fail("SCENE ERRORS (the scenes' preview path):\n" + pv.info.errors.join('\n'));
      const bare = await measure(pv.page, { from, n, fps, bare: true, readback: false });
      const pre = await measure(pv.page, { from, n, fps, bare: false, readback: false });
      const pvErrors: string[] = await pv.page.evaluate(() => (window as any).__audara.errors);
      if (pvErrors.length) fail("SCENE ERRORS (the scenes' preview path):\n" + pvErrors.join('\n'));
      logs.push(...pv.logs);
      await pv.page.close();
      const exp = await measure(page, { from, n, fps, bare: false, readback: true });
      const f = (x: number) => x.toFixed(1);
      console.log(`perf ${name}: ${n} frames from ${from} s, ${info.width}x${info.height}${SAMPLES === 1 ? '' : `, sub-frames per frame ${hist(exp.used)}`}`);
      console.log(`  preview  avg ${f(pre.frame.avg)} ms  p50 ${f(pre.frame.p50)}  p95 ${f(pre.frame.p95)}  max ${f(pre.frame.max)}   until the GPU is done, on the scenes' preview path: what the live preview pays`);
      console.log(`           = the engine alone ${f(bare.frame.avg)} (post-processing, every frame pays it) + the scenes ${f(Math.max(0, pre.frame.avg - bare.frame.avg))}`);
      console.log(`  export   avg ${f(exp.full!.avg)} ms  p95 ${f(exp.full!.p95)}   on their full-quality path (ctx.export), the frame read back too`);
      console.log(`           a video frame costs more: the run also sends each frame to ffmpeg and encodes it (time a few seconds of video --draft for that)${SAMPLES === 1 ? ', and by default renders it as several sub-frames' : ''}`);
    } else if (mode === 'video') {
      const from = num('from', '0'), to = Math.min(num('to', String(D)), D);
      if (!(to > from)) fail(`--from ${from} --to ${to}: nothing to render`);
      // only the whole video, every entry, on the full-quality path takes the final render's name: anything
      // less is named for what it is, so a quick clip can't replace the delivery
      const whole = from <= 1e-9 && to >= D - 1e-9;
      // (and the final render is never made from a review take, whatever --out names)
      if (whole && !ONLY.length && !DRAFT && !AS_PREVIEW) deliver('the final render');
      else sayReview();
      // (a draft leaves the page smaller, unless --scale says its size or the project's src/main.ts can't)
      if (DRAFT && opt('scale') === undefined && await page.evaluate(() => (window as any).__audara.streamsSmaller === true)) SENT = draftSize(info.width, info.height);
      // (the frames video() renders, at the times the page's stream() computes: n * dt from round(from * fps)
      // up to round(to * fps), that one left out)
      const dt = 1 / fps;
      await settleSampling(page, Math.round(from * fps) * dt, (Math.round(to * fps) - 1) * dt, dt);
      const parts = [name!, ...(whole ? [] : [`${+from.toFixed(3)}-${+to.toFixed(3)}`]), ...(ONLY.length ? [`only-${ONLY.join('+')}`] : []), ...(DRAFT ? ['draft'] : []), ...(AS_PREVIEW ? ['preview'] : [])];
      const out = path.resolve(opt('out', path.join(OUT, `${parts.join('-')}.mp4`))!);
      if (JOBS) await videoInPieces({ browser, page, logs }, server, name!, info, from, to, fps, out, JOBS);
      else await video(page, logs, info, from, to, fps, out);
    }
    // (video checks its frames itself, before its file takes the target's name)
    if (mode !== 'verify' && mode !== 'video') {
      const finalErrors: string[] = await page.evaluate(() => (window as any).__audara.errors);
      if (finalErrors.length) fail('SCENE ERRORS:\n' + finalErrors.join('\n'));
    }
    if (mode !== 'verify' && logs.length) console.error('BROWSER LOG:\n' + logs.slice(0, 40).join('\n'));
    if (mode !== 'verify' && mode !== 'video' && logs.some(isProblem)) fail(`browser or WebGL errors occurred; the render is incomplete (see the log above)${logs.some((l) => SECOND_THREE.test(l)) ? `\n${SECOND_THREE_FIX}` : ''}`);
  } finally {
    await Promise.all(extraBrowsers.map((b) => b.close().catch(() => {})));
    await browser?.close();
    server.stop();
    try { rmSync(LEASE, { force: true }); } catch {}
  }
  if (!ok) process.exitCode = 1;
}

try {
  await main();
} catch (e) {
  const msg = String((e as Error)?.message ?? e);
  if (e instanceof Fail) console.error(`render.ts: ${msg}`);
  // (a dev server given with --url reloads the page when a file changes)
  else if (/context was destroyed|navigation/i.test(msg))
    console.error(`render.ts: the page reloaded mid-run: a file changed and the dev server given with --url (${opt('url')}) reloads on changes. Run it again, or leave --url out: a private server never reloads.`);
  // an exception thrown in the page (e.g. adaptive sampling refusing a stateful scene): its message, without the stack
  else if (/^(page\.)?evaluate:/.test(msg)) console.error(`render.ts: ${msg.replace(/^(page\.)?evaluate:\s*(Error:\s*)?/, '').split('\n')[0]}`);
  else console.error(e);
  process.exitCode = 1;
}
// (explicit: an in-process dev server or a socket left open must not keep the process alive)
process.exit(process.exitCode ?? 0);
