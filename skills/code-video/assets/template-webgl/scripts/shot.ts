#!/usr/bin/env bun
// Shots made by a program: a picture drawn outside the browser (a Python or NumPy renderer, ModernGL, a path
// tracer, Blender, Manim, a native GPU program, a composition another framework renders to frames) played by
// the engine as a streamed shot (src/engine/footage.ts), so the preview, its ?t= links, stills, sheets, verify,
// the render and the QC report work on it as on any scene.
//
//   status [<shot>...]                each shot: current, stale (and what changed), not made yet, or footage
//                                     this script didn't make (a capture, cut footage: left as it is); a make
//                                     in progress, and a shot's draft (below)
//   make [<shot>...] [--force] [--scale N] [--final] [--unreviewed]
//                                     runs the program of each stale shot (all shots with a recipe, or those
//                                     named; --force: current ones too), checks its frames, encodes them and
//                                     publishes them; a running preview reloads at its moment. --scale N: N times
//                                     the recipe's size (a 4K master from a 1080p one); the scale a shot was last
//                                     made at stays until another is given, and a final takes the one chosen last
//                                     for its inputs (a final of them rendered or put back on screen, a make of one
//                                     begun, or a --scale that found it made)
//   frame <shot> --t <seconds> [--final [--scale N]]
//                                     one frame of the shot at that time, rendered by its program and written as
//                                     a PNG under out/shot-frames/<shot>/ (its path is printed), publishing
//                                     nothing: a still at a note's moment before a make
//   check <shot> [--n 4]              the f(t) rule for a program: renders --n frames again, each alone in a run
//                                     of its own, and two neighbours in one run started mid-shot, and compares
//                                     their pixels with the shot's (exit code 1 when one differs). It samples:
//                                     a frame it didn't render again can still be wrong
//   clean [<shot>...]                 removes every version this script made of a shot but the one its manifest
//                                     names and those a running render opened, and a copy of one cut short (a
//                                     folder without this script's record in it is never removed); and the
//                                     frames kept from ended finals that no make of the recipe as it is resumes
//
// A shot's recipe is shots/<shot>/shot.json at the project root, beside the program's own files. Its paths are
// the recipe folder's; one that starts with / is the project root's:
//   { "command": ["uv", "run", "render.py", "--out", "{out}", "--first", "{first}", "--last", "{last}"],
//     "fps": 30, "frames": 240,       (or "duration": 8, in seconds)
//     "size": [1920, 1080],           the frames' size at the 1x scale: the size the shot fills at its largest
//     "inputs": ["**"],               what the frames are made from (default: every file of the recipe folder,
//                                     hidden ones too, a .env the program reads; never a tool's own folders,
//                                     node_modules, .venv, __pycache__, .git, nor what a system or an editor
//                                     leaves, .DS_Store, a swap file); a change to one, or to any field above,
//                                     makes the shot stale. [] when the command is all there is
//     "cwd": ".",                     where the command runs (default: the recipe folder)
//     "quality": 2,                   the full frames' JPEG quality, 2 (best) to 31 (default 2)
//     "manifest": { ... },            fields of your own for the published manifest (a title, settings)
//     "draft": { "size": 0.5 },       optional: the shot has two tiers (below), its draft at this fraction of the
//                                     1x size (1: the same size, for a small shot whose draft only takes fewer samples)
//     "check": { "max": 1, "share": 0.001 } }
//                                     optional: check's tolerance for a renderer whose runs differ by rounding (a
//                                     GPU path tracer): a frame rendered alone and inside a run agree when no
//                                     channel differs by more than "max" (0-255) and at most "share" of the pixels
//                                     differ at all; against the shot as published (JPEG), by "max" + 1 on
//                                     average over 16x16 pixels (how far apart, either way), and pixel by pixel
//                                     by more than "max" + 8 x the recipe's "quality" on at most 0.01% of the
//                                     pixels ("max": 0 compares exactly). Not part of what the frames are made from
// The command is run as it is written (no shell), with these in its arguments and as environment variables:
//   {out}    AUDARA_SHOT_OUT     the folder to write the frames to (absolute)
//   {first}  AUDARA_SHOT_FIRST   the first frame to write, from 1
//   {last}   AUDARA_SHOT_LAST    the last frame to write (inclusive)
//   {frames} AUDARA_SHOT_FRAMES  how many frames the whole shot has
//   {fps}    AUDARA_SHOT_FPS     their rate
//   {width} {height}  AUDARA_SHOT_WIDTH, AUDARA_SHOT_HEIGHT  the pixels to write: the recipe's size times the scale
//   {scale}  AUDARA_SHOT_SCALE
//   {tmp}    AUDARA_SHOT_TMP     a scratch folder for this run alone (the recipe folder is an input: write
//                                nothing there)
//   {shot}   AUDARA_SHOT_NAME
//   {tier}   AUDARA_SHOT_TIER    draft or final, in a recipe with "draft" only (refused in any other)
//            AUDARA_SHOT_INPUTS  what the frames are made from, without the tier, size or fps: the inputs' bytes
//                                and the command, hashed. A build shared by a shot's draft, its final and
//                                check's runs (a scene, a cache) is kept under .audara-cache/ by it
// Tiers: a recipe with "draft" makes the shot's draft by default, at the draft's size ({scale} is that
// fraction; never --scale), and the final, at the recipe's size times its scale, with make --final. Both have
// the shot's fps and frame count, so a draft shows every moment the final will; samples and denoising are the
// program's, chosen by {tier} in the program or given in the command: "manifest" is only copied to what is published,
// so a number of samples written there changes no frame and makes no shot stale. A plain make keeps a shot current at least at draft quality, so a final of the current inputs
// satisfies it; --force makes the tier that is published again; --scale goes with --final. make --final
// refuses while the version on screen was made from other inputs, since then nobody has seen what it would
// show: make the draft and show it first (--unreviewed: the final anyway); with nothing published yet it makes
// the final, there being nothing to show first. A draft no bigger than a proxy has
// none ("proxy": false). The manifest says "tier" ("draft" or "final"; a manifest without one is final), the
// final's "scale" and "source", the inputs' identity: a draft and the final made from it share it. render.ts
// refuses to make a final render or poster from a shot's draft.
// Frame k (from 1) is the picture at (k - 1) / fps seconds into the shot, written as <out>/<k in six digits>.<ext>
// (frames {first}..{last}: 000001.png and on for a whole shot, 000120.png for a run that starts at 120; png, jpg,
// bmp, tif, ppm or webp, one kind per shot), each at exactly width x height, opaque (an alpha channel is dropped:
// a transparent layer goes in as images, references/contract.md). Any other file the program writes there (an
// events.json, the camera per frame), in a folder of its own or not, is kept with the frames, in their version's
// folder, where a scene reads it from the Footage that plays them (`${clip.base}/camera.json`); manifest.json,
// made.json, contact.jpg, full and proxy are this script's names there, in any case of letters, and two names
// that differ only by case are refused (one file on Windows and macOS). In a recipe with two tiers, a file named by
// a frame's number (cam/000012.json, 000012/depth.exr) goes with that frame, and any other is the whole shot's: a
// run asked for some of the frames writes it for all {frames} of them, since a final made in more than one run
// publishes the last run's. A link to a file is kept as a copy of
// that file, and a link to a folder is refused: a version holds its own files. A frame must not depend on the frames
// written before it in the same run: check renders frames alone and compares. A program that must step from the
// start (a simulation) steps there by itself, in every run, to the same pixels. Its command must be free and
// offline: make runs it whenever the shot is stale, and check runs it again (a generated clip is cut from its
// file, which is the input).
//
// Published, under footage/<shot>/: a version folder, never written again once it is there, holding full/ (the
// frames, JPEG), proxy/ (half the 1x size, for the preview), made.json (what they were made from: the inputs'
// hashes, each frame's pixel hash, the scale), contact.jpg and the program's other files; then manifest.json,
// written last, naming that folder ("dir"): the engine reads it, and it alone says which version is current. The
// version before stays (a render that opened it before keeps reading it), and so do a shot's newest final and the
// versions a running render.ts opened (.audara-cache/leases/); older ones are removed, and a make whose inputs
// match a version kept publishes that one again instead of rendering. The frames are made under
// .audara-cache/shots/ first, in a folder of that run's own, so a failed run leaves the shot as it was and a run
// that was ended shares nothing with the next; but a final that was ended keeps the frames its make saw whole (a
// frame, with the files named by its number, listed by a look that found the inputs as they were and unchanged at
// the next) and its scale, and the next make of the same final renders only those missing (status gives its
// command); those kept from a final of other inputs, or another length, rate, size or quality, go when another
// final is made, or with clean. A program a make that died left running is ended by the next make of its final,
// which stops, naming it, if it won't end. In a recipe with two tiers, make looks at its inputs every 10 s while
// the program runs: a change ends it and its processes (nothing is published), and a make started for the new
// inputs takes over; an input written back to the bytes it had, or saved unchanged, ends the run alone, and what
// it drew since the look before is drawn again; one without looks at them when its program is done, as it always
// did. A make keeps .audara-cache/shots/<shot>.progress.json while it runs ({ shot, tier: draft, final or null,
// phase: preparing, rendering or encoding, done, total, startedAt, updatedAt, pid, token, source, and in a tiered
// make stamps, a digest of its recipe's and inputs' names, sizes and times as it last found them }, written whole
// and renamed into place, updatedAt within about 5 s in every phase; removed when the make ends; true while its
// token is the lock's and the lock's process runs), and a tiered one says how far it is every 30 s of a long make.
// Everything that reads or writes a shot's state runs under one lock per shot (.audara-cache/shots/<shot>.lock,
// { pid, token, at }). Other programs read these two files: their names and fields stay as they are.
import { copyFileSync, cpSync, existsSync, linkSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, rmdirSync, statSync, writeFileSync, openSync, closeSync, unlinkSync, type Dirent } from 'node:fs';
import path from 'node:path';

const PROJECT = path.resolve(import.meta.dir, '..');
const SHOTS = path.join(PROJECT, 'shots');
const FOOTAGE = path.join(PROJECT, 'footage');
const CACHE = path.join(PROJECT, '.audara-cache', 'shots');
/** Where a running render.ts lists the shot versions its page opened (<its pid>.json): prune keeps them. */
const LEASES = path.join(PROJECT, '.audara-cache', 'leases');
/**
 * The protocol between this script, the program and the engine: a change of it makes every shot stale. 2: the
 * files a program writes in folders beside its frames are published (1 dropped them, so a version made by it can
 * lack files its program wrote).
 */
const PROTOCOL = 2;
/** What a manifest this script published says it is ("made"); the engine reads "dir" only from such a manifest. */
const MADE_BY = 'scripts/shot.ts';
const NAME = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
const FRAME = /^(\d{6})\.(png|jpe?g|bmp|tiff?|ppm|webp)$/i;
const VERSION = /^g(\d+)-[0-9a-f]{8}$/;
/** A make's scratch folder under .audara-cache/shots/<shot>/: the version's name, then a part that is one run's own. */
const STAGE = /^g\d+-[0-9a-f]{8}(\.[0-9a-z-]+)?$/;
/** A copy of a version on its way into footage/<shot>/ (publishing across volumes): <version>.partial, which nothing reads. */
const PARTIAL = '.partial';
/** A final's frames kept across makes under .audara-cache/shots/<shot>/: final-<its key, 16 hex digits>. */
const STORE = /^final-[0-9a-f]{16}$/;
/**
 * Names in a version folder that are this script's: a program that writes one of them is stopped. Compared without
 * their case: CONTACT.JPG is contact.jpg where the file system ignores it (Windows, macOS).
 */
const RESERVED = new Set(['manifest.json', 'made.json', 'contact.jpg', 'full', 'proxy']);
/**
 * Never inputs, wherever a pattern reaches: folders a program, a tool or this script write into, and what a system
 * or an editor leaves beside the files it shows (Finder's .DS_Store, vim's swap file: one appearing during an hour's
 * make would stop it as an input changed). Any other hidden file is an input like the rest: a .env the program reads.
 */
const NEVER = /(^|\/)(node_modules|__pycache__|\.git|\.venv|\.audara-cache|\.cache|\.[a-z]+_cache|\.ipynb_checkpoints|out|footage)(\/|$)|(^|\/)(\.DS_Store|\._[^/]*|Thumbs\.db|desktop\.ini|\.[^/]*\.sw[a-p]|\.#[^/]*)$|\.pyc$/;

class Fail extends Error {}
/** A run whose program ended with an error on its own, or whose output this script refused: what it wrote may be what it rejected. */
class RunFailed extends Fail {}
const fail = (msg: string): never => { throw new Fail(msg); };
const rel = (p: string) => path.relative(PROJECT, p).split(path.sep).join('/');
const log = (s = '') => console.log(s);
const tail = (s: string) => s.trim().split(/\r?\n/).slice(-3).join(' ');

// ------------------------------------------------------------------ arguments
const argv = process.argv.slice(2);
const MODES = ['status', 'make', 'frame', 'check', 'clean'];
const mode = argv[0] ?? '';
if (mode === '-h' || mode === '--help' || !mode) {
  const head = readFileSync(import.meta.path, 'utf8').split(/\r?\n/).slice(1);
  log(head.slice(0, head.findIndex((l) => !l.startsWith('//'))).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
  process.exit(mode ? 0 : 1);
}
const names: string[] = [];
const opts = new Map<string, string | true>();
for (let i = 1; i < argv.length; i++) {
  const a = argv[i]!;
  if (a === '--force' || a === '--final' || a === '--unreviewed') opts.set(a.slice(2), true);
  else if (a === '--scale' || a === '--n' || a === '--t') { const v = argv[++i]; if (v === undefined) fail(`${a} needs a value`); opts.set(a.slice(2), v!); }
  else if (a.startsWith('-')) fail(`unknown option ${a} (bun scripts/shot.ts --help)`);
  else names.push(a);
}

// ------------------------------------------------------------------ recipes
interface Recipe {
  shot: string;
  dir: string;
  file: string;
  command: string[];
  cwd: string;
  inputs: string[];
  fps: number;
  frames: number;
  size: [number, number];
  quality: number;
  manifest: Record<string, unknown>;
  /** The draft's fraction of the 1x size, in a recipe with two tiers ("draft"); null in one without. */
  draft: number | null;
  /** check's tolerance ("check"), or null: exact. */
  tolerance: { max: number; share: number } | null;
}
type Tier = 'draft' | 'final';

function readJson(file: string): any {
  const text = readFileSync(file, 'utf8').replace(/^﻿/, '');
  try { return JSON.parse(text); } catch (e) { return fail(`${rel(file)} is not valid JSON: ${(e as Error).message}`); }
}

const hasRecipe = (shot: string) => existsSync(path.join(SHOTS, shot, 'shot.json'));

/** The recipe as it is on disk now. */
function recipe(shot: string): Recipe {
  const dir = path.join(SHOTS, shot), file = path.join(dir, 'shot.json');
  if (!existsSync(file)) fail(`no recipe for ${shot}: write shots/${shot}/shot.json (bun scripts/shot.ts --help)`);
  const r = readJson(file);
  const where = `shots/${shot}/shot.json`;
  if (!r || typeof r !== 'object') fail(`${where}: not a JSON object`);
  if (!Array.isArray(r.command) || !r.command.length || !r.command.every((x: unknown) => typeof x === 'string'))
    fail(`${where}: "command" must be a list of strings, the program and its arguments (no shell)`);
  const fps = Number(r.fps);
  if (!(fps > 0)) fail(`${where}: "fps" must be a number above 0`);
  const frames = r.frames !== undefined ? Number(r.frames) : Math.round(Number(r.duration) * fps);
  if (!(Number.isInteger(frames) && frames > 0)) fail(`${where}: needs "frames" (a whole number above 0) or "duration" in seconds`);
  const size = r.size;
  if (!Array.isArray(size) || size.length !== 2 || !size.every((x: unknown) => Number.isInteger(x) && (x as number) >= 2))
    fail(`${where}: "size" must be [width, height] in whole pixels: the shot's size at the 1x scale, at its largest on screen`);
  const inputs = r.inputs === undefined ? ['**'] : r.inputs;
  if (!Array.isArray(inputs) || !inputs.every((x: unknown) => typeof x === 'string' && x.trim()))
    fail(`${where}: "inputs" must be a list of paths or patterns (default: ["**"], the recipe folder; [] when the command is all there is)`);
  const quality = r.quality === undefined ? 2 : Number(r.quality);
  if (!(Number.isInteger(quality) && quality >= 2 && quality <= 31)) fail(`${where}: "quality" must be a whole number from 2 (best) to 31`);
  const cwd = resolveIn(dir, typeof r.cwd === 'string' ? r.cwd : '.');
  if (!existsSync(cwd) || !statSync(cwd).isDirectory()) fail(`${where}: "cwd" ${r.cwd} isn't a folder`);
  const manifest = r.manifest === undefined ? {} : r.manifest;
  if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) fail(`${where}: "manifest" must be an object`);
  let draft: number | null = null;
  if (r.draft !== undefined) {
    const f = Number(r.draft?.size);
    if (!r.draft || typeof r.draft !== 'object' || !(f > 0 && f <= 1))
      fail(`${where}: "draft" must be { "size": <a fraction of the 1x size, above 0, at most 1> } (0.5: half the width and height; 1: the same size, with the program's cheaper settings)`);
    if (Math.round(size[0] * f) < 2 || Math.round(size[1] * f) < 2) fail(`${where}: a draft at ${f} of ${size.join('x')} is under 2 pixels wide or high`);
    draft = f;
  } else if (r.command.some((a: string) => a.includes('{tier}')))
    fail(`${where}: the command asks for {tier}, which only a recipe with two tiers gets: add "draft": { "size": 0.5 } (the draft's fraction of the size), or take {tier} out`);
  let tolerance: Recipe['tolerance'] = null;
  if (r.check !== undefined) {
    const max = Number(r.check?.max), share = Number(r.check?.share);
    if (!r.check || typeof r.check !== 'object' || !(Number.isInteger(max) && max >= 0 && max <= 255) || !(share >= 0 && share < 1))
      fail(`${where}: "check" must be { "max": <the largest channel difference, 0 to 255>, "share": <the share of pixels that may differ, from 0, under 1> }`);
    tolerance = { max, share };
  }
  return { shot, dir, file, command: r.command, cwd, inputs, fps, frames, size: [size[0], size[1]], quality, manifest, draft, tolerance };
}
/** The pixels of a shot's draft: its fraction of the 1x size. */
const draftPixels = (r: Recipe): [number, number] => [Math.round(r.size[0] * r.draft!), Math.round(r.size[1] * r.draft!)];

/** A recipe path: the recipe folder's, or the project root's when it starts with /. */
const resolveIn = (dir: string, p: string) => (p.startsWith('/') ? path.join(PROJECT, p.slice(1)) : path.resolve(dir, p));

/** Every file under a folder, hidden ones too, as project paths; a folder that is never an input isn't entered. */
function filesUnder(dir: string, take: (p: string) => void) {
  for (const d of readdirSync(dir, { withFileTypes: true })) {
    const f = path.join(dir, d.name), p = rel(f);
    if (NEVER.test(p)) continue;
    // (a link to a file counts as the file; a link to a folder isn't followed, as a pattern doesn't follow one)
    if (d.isDirectory()) filesUnder(f, take);
    else if ((d.isSymbolicLink() ? statSync(f, { throwIfNoEntry: false }) : d)?.isFile()) take(p);
  }
}

/**
 * The files a recipe's inputs name: sorted project paths. The recipe itself counts by what it asks for (keyOf),
 * not by its bytes, so a field of its own for the manifest changes the manifest alone. Hidden files count: a
 * program reads its .env or its dot-named settings as it reads any file. A pattern has to name a file (one that
 * names none is a path mistyped, and a shot that never goes stale), where the recipe is one: a folder holding
 * the recipe alone, its program all in the command, has no input files and needs none.
 */
function inputFiles(r: Recipe): string[] {
  const out = new Set<string>(), recipeFile = rel(r.file);
  for (const pattern of r.inputs) {
    const fromRoot = pattern.startsWith('/');
    const base = fromRoot ? PROJECT : r.dir;
    const pat = fromRoot ? pattern.slice(1) : pattern;
    let found = 0;
    const take = (p: string) => {
      if (p === recipeFile) found++;
      else if (!p.startsWith('..') && !NEVER.test(p)) { out.add(p); found++; }
    };
    if (!/[*?[{]/.test(pat) || pat === '**') {
      // (a folder, the default included, is walked without entering a tool's folders)
      const f = pat === '**' ? base : path.resolve(base, pat);
      const st = statSync(f, { throwIfNoEntry: false });
      if (st?.isFile()) take(rel(f));
      else if (st?.isDirectory()) filesUnder(f, take);
    } else {
      // (any other pattern is Bun's to scan, so it selects what it always did: its levels, a leading !, ../ and
      // Windows' separators. The scan enters a tool's folders, whose files are turned down one by one: 100,000
      // of them took it 90 ms here, where a matcher of our own over the walk chose other files for `!*.ts`)
      for (const g of new Bun.Glob(pat).scanSync({ cwd: base, onlyFiles: true, dot: true })) take(rel(path.resolve(base, g)));
    }
    if (!found) fail(`shots/${r.shot}/shot.json: the input ${pattern} names no file${fromRoot ? '' : ` in shots/${r.shot}/ (a path from the project root starts with /)`}`);
  }
  return [...out].sort();
}

/** sha256 of a file, read a piece at a time (an input can be a long clip). */
async function hashFile(file: string) {
  const h = new Bun.CryptoHasher('sha256');
  for await (const chunk of Bun.file(file).stream()) h.update(chunk);
  return h.digest('hex');
}
const sha = (data: string | Uint8Array) => new Bun.CryptoHasher('sha256').update(data).digest('hex');

type Key = ReturnType<typeof keyFrom>;
/**
 * What a shot's frames are made from, hashed: the protocol, the command as written, the fields that change the
 * frames, the inputs' bytes. A recipe with two tiers adds the tier (and a draft its size, in place of the scale
 * it never has); one without keys as it always did.
 */
async function keyOf(r: Recipe, scale: number, tier?: Tier) {
  return keyFrom(r, await hashInputs(r), scale, tier);
}
/** The recipe's input files and their hashes, by their project paths. */
/**
 * Hashes read while a status runs, by file and its size and time, so it reads a file once (null otherwise: a make
 * reads the bytes each time it checks its key, as a file put back with its size and time would pass for the old).
 */
let hashed: Map<string, string> | null = null;
async function hashInputs(r: Recipe) {
  const files: [string, string][] = [];
  for (const f of inputFiles(r)) {
    const abs = path.join(PROJECT, f), st = hashed ? statSync(abs, { throwIfNoEntry: false }) : undefined, memo = st ? `${abs}\n${st.size}:${st.mtimeMs}` : '';
    let h = memo ? hashed!.get(memo) : undefined;
    if (h === undefined) { h = await hashFile(abs); if (memo) hashed!.set(memo, h); }
    files.push([f, h]);
  }
  return files;
}
/** keyOf, from the inputs' hashes already read. */
function keyFrom(r: Recipe, files: [string, string][], scale: number, tier?: Tier) {
  const base = { protocol: PROTOCOL, command: r.command, cwd: rel(r.cwd), inputs: r.inputs, fps: r.fps, frames: r.frames, size: r.size };
  const what: Record<string, unknown> = r.draft === null ? { ...base, scale, quality: r.quality }
    : tier === 'draft' ? { ...base, quality: r.quality, tier: 'draft', draft: r.draft } : { ...base, scale, quality: r.quality, tier: 'final' };
  return { key: sha(JSON.stringify({ ...what, files })), files, what, source: sourceOf(what, files) };
}
/**
 * The inputs' identity (AUDARA_SHOT_INPUTS, a tiered manifest's "source"): the command, where it runs, the
 * inputs asked for and their bytes; not the tier, size or rate. A version's record gives it as well.
 */
const sourceOf = (what: Record<string, unknown>, files: [string, string][]) =>
  sha(JSON.stringify({ command: what.command, cwd: what.cwd, inputs: what.inputs, files }));

// ------------------------------------------------------------------ the published shot
interface Made {
  'shot.ts': number;
  shot: string;
  key: string;
  dir: string;
  /** The version the manifest named when this one was published (kept for a render that opened it). */
  previous: string | null;
  frames: number;
  fps: number;
  size: [number, number];
  scale: number;
  pixels: [number, number];
  hashes: string[];
  inputs: [string, string][];
  what: Record<string, unknown>;
  other: string[];
  at: string;
  seconds: number;
  /** In a recipe with two tiers: which this version is (its scale is then the final's, in both). */
  tier?: Tier;
  /** The inputs' identity (sourceOf), in a recipe with two tiers. */
  source?: string;
  /** false: a draft no bigger than a proxy, published without proxy/. */
  proxy?: false;
}

const shotDir = (shot: string) => path.join(FOOTAGE, shot);
/** A version's record, read from its own folder; null when it isn't one this script made for the shot. */
function record(shot: string, dir: string): Made | null {
  try {
    const m = JSON.parse(readFileSync(path.join(shotDir(shot), dir, 'made.json'), 'utf8'));
    return m && m['shot.ts'] && m.shot === shot && m.dir === dir ? (m as Made) : null;
  } catch { return null; }
}
/** A version's inputs' identity, from its record (a version made before tiers has one too). */
const sourceOfMade = (m: Made) => sourceOf(m.what ?? {}, m.inputs ?? []);
function manifestOf(shot: string): Record<string, any> | null {
  const f = path.join(shotDir(shot), 'manifest.json');
  return existsSync(f) ? readJson(f) : null;
}
/** Whether a manifest is one this script published. */
const ours = (m: Record<string, any> | null) => !!m && m.made === MADE_BY && typeof m.dir === 'string' && VERSION.test(m.dir);
/** The record of the version the manifest names: the manifest is what says which version is current. */
function made(shot: string): Made | null {
  const man = manifestOf(shot);
  if (!ours(man)) return null;
  const f = path.join(shotDir(shot), man!.dir, 'made.json');
  if (!existsSync(f)) return null;
  const m = readJson(f);
  return m && m['shot.ts'] && m.dir === man!.dir ? (m as Made) : null;
}
/**
 * Whether a version's folder holds every frame, full and proxy, numbered 1..frames, and the program's other files
 * it recorded, each a file of the version's own: one that is a link (a version published before links were
 * copied as files, or a file swapped for one since) changes with what it leads to, so the version isn't whole.
 */
function complete(shot: string, m: Made) {
  for (const kind of m.proxy === false ? ['full'] : ['full', 'proxy']) {
    const dir = path.join(shotDir(shot), m.dir, kind);
    let have: Set<string>;
    try { have = new Set(readdirSync(dir)); } catch { return false; }
    for (let k = 1; k <= m.frames; k++) if (!have.has(`${String(k).padStart(6, '0')}.jpg`)) return false;
  }
  return (m.other ?? []).every((f) => { try { return lstatSync(path.join(shotDir(shot), m.dir, f)).isFile(); } catch { return false; } });
}

type State =
  | { kind: 'current'; made: Made }
  | { kind: 'stale'; made: Made | null; why: string[] }
  | { kind: 'unmade' }
  | { kind: 'orphan'; made: Made }
  | { kind: 'foreign' };

async function stateOf(shot: string, scale?: number): Promise<State> {
  const m = made(shot), man = manifestOf(shot);
  if (!hasRecipe(shot)) return m ? { kind: 'orphan', made: m } : { kind: 'foreign' };
  if (man && !ours(man)) return { kind: 'foreign' };
  if (!m) return man ? { kind: 'stale', made: null, why: [`its version's record (footage/${shot}/${man.dir}/made.json) isn't there`] } : { kind: 'unmade' };
  const r = recipe(shot);
  // (a version is current against its own tier's key: a draft of these inputs is a current draft)
  const k = await keyOf(r, scale ?? m.scale, r.draft === null ? undefined : m.tier === 'draft' ? 'draft' : 'final');
  const whole = complete(shot, m);
  if (k.key === m.key && whole) return { kind: 'current', made: m };
  return { kind: 'stale', made: m, why: whyStale(m, k, whole) };
}

function whyStale(m: Pick<Made, 'inputs' | 'what'>, k: Key, whole: boolean) {
  const why: string[] = [];
  if (!whole) why.push('its frames aren\'t all there');
  const was = new Map(m.inputs), now = new Map(k.files);
  for (const [f, h] of now) if (!was.has(f)) why.push(`${f} is new`); else if (was.get(f) !== h) why.push(`${f} changed`);
  for (const f of was.keys()) if (!now.has(f)) why.push(`${f} is gone`);
  for (const key of Object.keys(k.what) as (keyof typeof k.what)[])
    if (JSON.stringify(k.what[key]) !== JSON.stringify((m.what as any)?.[key])) why.push(`its ${key} changed`);
  return why.length ? why : ['its recipe changed'];
}

/** Every shot there is: a recipe in shots/, or a folder in footage/. */
function allShots() {
  const dirs = (p: string) => { try { return readdirSync(p, { withFileTypes: true }).filter((d) => d.isDirectory() && NAME.test(d.name)).map((d) => d.name); } catch { return []; } };
  return [...new Set([...dirs(SHOTS).filter(hasRecipe), ...dirs(FOOTAGE)])].sort();
}

/** The folders named like a shot's versions, oldest first (a name taken: a new version never uses it). */
function versions(shot: string) {
  try {
    return readdirSync(shotDir(shot), { withFileTypes: true }).filter((d) => d.isDirectory() && VERSION.test(d.name)).map((d) => d.name)
      .sort((a, b) => Number(VERSION.exec(a)![1]) - Number(VERSION.exec(b)![1]));
  } catch { return []; }
}
/** The copies of a version cut short on their way in (a make that died while publishing across volumes): <version>.partial. */
function partials(shot: string) {
  try {
    return readdirSync(shotDir(shot), { withFileTypes: true }).filter((d) => d.isDirectory() && d.name.endsWith(PARTIAL) && VERSION.test(d.name.slice(0, -PARTIAL.length))).map((d) => d.name);
  } catch { return []; }
}
/**
 * Whether a folder is a version this script made for this shot, or a copy of one cut short: its own record says
 * so (a copy's record is copied first). Only those are ever removed.
 */
function madeHere(shot: string, folder: string) {
  try {
    const m = JSON.parse(readFileSync(path.join(shotDir(shot), folder, 'made.json'), 'utf8'));
    return !!m && m['shot.ts'] && m.shot === shot && m.dir === (folder.endsWith(PARTIAL) ? folder.slice(0, -PARTIAL.length) : folder);
  } catch { return false; }
}
/**
 * Removes a folder this script made, its record last: a removal stopped halfway by a file held open (Windows)
 * leaves a folder still known as this script's, so the next make or clean finishes it. Throws what stopped it.
 */
function removeOwned(dir: string) {
  for (const f of readdirSync(dir)) if (f !== 'made.json') rmSync(path.join(dir, f), { recursive: true, force: true, maxRetries: 3 });
  rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
}
/**
 * Removes the folders named, of the shot's, that this script made (by their record). One it can't remove (a file
 * open in another program, on Windows) stays, named, for the next make or clean.
 */
function drop(shot: string, folders: string[]) {
  const removed: string[] = [], left: string[] = [];
  for (const v of folders) {
    const dir = path.join(shotDir(shot), v);
    if (!madeHere(shot, v)) {
      // (a copy that died before its record was written is an empty folder: removed as one, which removes nothing else)
      if (v.endsWith(PARTIAL)) try { rmdirSync(dir); removed.push(v); } catch { /* it holds something: not this script's to remove */ }
      continue;
    }
    try { removeOwned(dir); removed.push(v); }
    catch (e) { left.push(`${v} (${(e as NodeJS.ErrnoException).code ?? (e as Error).message})`); }
  }
  return { removed, left };
}
/**
 * Removes the shot's copies cut short and nothing else (run under the shot's lock, so no make is still writing
 * one). It lists only those: it never reads which versions there are, so no failed read of the folder can put a
 * published version among what it removes.
 */
const reclaim = (shot: string) => drop(shot, partials(shot));
/**
 * Removes the versions this script made for the shot but those in `keep`, and its copies cut short: what's
 * published is published already. `keep` comes from the manifest, never from a listing of the folder.
 */
function prune(shot: string, keep: (string | null | undefined)[], final = true) {
  const held = [...keep, ...leased(shot), final ? newestFinal(shot) : null];
  const a = drop(shot, versions(shot).filter((v) => !held.includes(v))), b = reclaim(shot);
  return { removed: [...a.removed, ...b.removed], left: [...a.left, ...b.left] };
}
/** The versions of the shot that a running render.ts opened: its lease names them (one file a render, by its pid). */
function leased(shot: string) {
  let files: string[] = [];
  try { files = readdirSync(LEASES).filter((f) => /^\d+\.json$/.test(f)); } catch { return []; }
  const out: string[] = [];
  for (const f of files) {
    try {
      const l = JSON.parse(readFileSync(path.join(LEASES, f), 'utf8'));
      if (alive(Number(l.pid)) && typeof l.shots?.[shot] === 'string') out.push(l.shots[shot]);
    } catch { /* (one being written, or a stray file: says nothing) */ }
  }
  return out;
}
/** A shot's newest final among its versions (by its record), in a recipe with two tiers: kept by prune, as the hour it cost. */
function newestFinal(shot: string) {
  return versions(shot).reverse().find((v) => record(shot, v)?.tier === 'final') ?? null;
}

// ------------------------------------------------------------------ tools
async function run(cmd: string[], o: { cwd?: string; env?: Record<string, string>; quiet?: boolean } = {}) {
  let p;
  try {
    p = Bun.spawn(cmd, { cwd: o.cwd ?? PROJECT, env: { ...process.env, ...o.env }, stdout: o.quiet ? 'pipe' : 'inherit', stderr: o.quiet ? 'pipe' : 'inherit', stdin: 'ignore' });
  } catch (e) {
    return fail(`can't start ${cmd[0]}: ${(e as Error).message}`);
  }
  const [out, err] = o.quiet ? await Promise.all([new Response(p.stdout as ReadableStream).text(), new Response(p.stderr as ReadableStream).text()]) : ['', ''];
  const code = await p.exited;
  return { code, out, err };
}

/**
 * Runs a shot's program, its output to this one's, and calls `tick` about every second while it runs (progress,
 * a look at the inputs); `tick` answers a reason to end it, and the program and every process it started are
 * then ended (`stopped` says why).
 */
async function runProgram(cmd: string[], o: { cwd: string; env: Record<string, string>; tick?: (pid: number) => Promise<string | null> }) {
  let p;
  try {
    p = Bun.spawn(cmd, { cwd: o.cwd, env: o.env, stdout: 'inherit', stderr: 'inherit', stdin: 'ignore' });
  } catch (e) {
    return fail(`can't start ${cmd[0]}: ${(e as Error).message}`);
  }
  let stopped: string | null = null, done = false;
  const exited = p.exited.then((c) => { done = true; return c; });
  while (!done && o.tick && !stopped) {
    await Promise.race([exited, Bun.sleep(1000)]);
    if (!done) stopped = await o.tick(p.pid);
  }
  // (a program that ended by itself while a look decided to end it wasn't ended by the make: its own end counts,
  // an error among them)
  if (!stopped || done) return { code: await exited, stopped: null };
  killTree(p.pid);
  // (and the program itself, should its tree refuse: the Blender kit's launcher ends Blender when it goes)
  try { p.kill(9); } catch {}
  await Promise.race([exited, Bun.sleep(15_000)]);
  if (!done) { log(`  its program (process ${p.pid}) didn't end when asked: end it by hand (nothing it writes now is kept)`); return { code: -1, stopped }; }
  return { code: await exited, stopped };
}
/** Ends a process and every process it started (Windows: taskkill /T; elsewhere its descendants by ps, deepest first). */
function killTree(pid: number) {
  if (!(Number.isInteger(pid) && pid > 0)) return;
  if (process.platform === 'win32') { Bun.spawnSync(['taskkill', '/PID', String(pid), '/T', '/F'], { stdout: 'ignore', stderr: 'ignore' }); return; }
  const kids = new Map<number, number[]>();
  try {
    const ps = Bun.spawnSync(['ps', '-A', '-o', 'pid=', '-o', 'ppid='], { stdout: 'pipe', stderr: 'ignore' });
    for (const l of ps.stdout.toString().split('\n')) {
      const [c, p] = l.trim().split(/\s+/).map(Number);
      if (c! > 0 && p! > 0) kids.set(p!, [...(kids.get(p!) ?? []), c!]);
    }
  } catch { /* (no ps: the process alone) */ }
  const order: number[] = [];
  const walk = (q: number) => { for (const c of kids.get(q) ?? []) if (!order.includes(c)) { walk(c); order.push(c); } };
  walk(pid);
  for (const q of [...order, pid]) try { process.kill(q, 'SIGKILL'); } catch {}
}

function needTools() {
  for (const t of ['ffmpeg', 'ffprobe']) if (!Bun.which(t)) fail(`${t} isn't on the PATH (it comes with ffmpeg: https://ffmpeg.org/download.html)`);
}

/** Retries a rename that Windows refuses for a moment (a file open in the preview's server, an antivirus scan). */
function renameRetry(from: string, to: string) {
  for (let i = 0; ; i++) {
    try { renameSync(from, to); return; }
    catch (e) {
      const code = (e as NodeJS.ErrnoException).code;
      if (i >= 20 || !['EPERM', 'EBUSY', 'EACCES'].includes(code ?? '')) throw e;
      Bun.sleepSync(50 + i * 50);
    }
  }
}
function writeAtomic(file: string, text: string) {
  const tmp = `${file}.${process.pid}.tmp`;
  writeFileSync(tmp, text);
  try { renameRetry(tmp, file); }
  catch (e) { try { unlinkSync(tmp); } catch {} throw e; }
}

/** Whether the process a lock names is running. */
function alive(pid: number) {
  if (!(pid > 0)) return false;
  try { process.kill(pid, 0); return true; } catch (e) { return (e as NodeJS.ErrnoException).code === 'EPERM'; }
}
/** A lock file's owner: its process and the token that run wrote, or what was unreadable about it. */
function lockOwner(f: string) {
  try {
    const age = Date.now() - statSync(f).mtimeMs;
    try { const j = JSON.parse(readFileSync(f, 'utf8')); return { pid: Number(j.pid) || 0, token: String(j.token ?? ''), age }; }
    catch { return { pid: 0, token: '', age }; }
  } catch { return null; }
}
/**
 * Creates a lock file with `body` in it, or answers false when one is there. It appears whole (a hard link to a
 * file already written), so another run never finds it empty; where the drive can't link, it is made empty and
 * filled at once, and an empty one younger than a minute counts as held (lockOwner's age).
 */
function createLock(f: string, body: string) {
  const tmp = `${f}.${process.pid}.${Math.random().toString(36).slice(2)}.tmp`;
  try {
    writeFileSync(tmp, body);
    try { linkSync(tmp, f); return true; }
    catch (e) {
      const code = (e as NodeJS.ErrnoException).code;
      if (code === 'EEXIST') return false;
      try { const fd = openSync(f, 'wx'); writeFileSync(fd, body); closeSync(fd); return true; }
      catch (e2) { if ((e2 as NodeJS.ErrnoException).code === 'EEXIST') return false; throw e2; }
    }
  } finally { try { unlinkSync(tmp); } catch {} }
}
const held = (o: { pid: number; age: number } | null) => !!o && (alive(o.pid) || (!o.pid && o.age < 60_000));
/** Removes a lock file only while it is still the one `owner` describes (its token), so a successor's is never removed. */
function removeIfStill(f: string, token: string) {
  const o = lockOwner(f);
  if (o && o.token === token) try { unlinkSync(f); } catch {}
}
/**
 * Takes the shot's lock, or stops: one process at a time reads or writes a shot's state. A lock whose process has
 * ended is taken back under a second, short-held lock (<shot>.lock.reclaim), which re-reads it before removing it:
 * two runs that both find it abandoned can't both take it, and none removes a lock another run has just taken.
 * Released, a lock is removed only if it is still this run's.
 */
function lock(shot: string, want: { changed?: (p: Progress) => boolean } = {}) {
  mkdirSync(CACHE, { recursive: true });
  const f = path.join(CACHE, `${shot}.lock`), reclaim = `${f}.reclaim`;
  const token = `${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const body = JSON.stringify({ pid: process.pid, token, at: new Date().toISOString() });
  let waitUntil = 0;
  const release = () => removeIfStill(f, token);
  for (let i = 0; i < 50 || Date.now() < waitUntil; i++) {
    if (createLock(f, body)) return Object.assign(release, { token });
    const o = lockOwner(f);
    if (held(o)) {
      // (a make of a shot with two tiers stops by itself within its next look at its recipe and inputs, 10 s, when
      // they changed: one started after that waits for it and takes over, instead of failing on its lock. Their
      // names, sizes and times against those the running make last found as they were say so, without reading a
      // byte; a change undone leaves it running, and this one says it's busy)
      const p = progressOf(shot, o!), stops = !!(want.changed && p?.tier && want.changed(p));
      if (stops && !waitUntil) {
        waitUntil = Date.now() + 60_000;
        log(`  ${shot}: its recipe or inputs changed after the make running (process ${o!.pid}) began: it stops by itself if they now make other frames, and this one takes over (waiting up to a minute)`);
      }
      // (one that has found them as they are now goes on, an input saved with its bytes as they were: busy at once)
      if (!waitUntil || Date.now() >= waitUntil || (p?.tier && !stops))
        // (how far it is only for a make of a shot with two tiers: one without is refused in the words it always was)
        fail(`${shot} is being made by another run${o!.pid ? ` (process ${o!.pid}${p?.tier ? `: ${p.tier}, ${p.phase}${p.total ? ` ${p.done}/${p.total} frames` : ''}` : ''})` : ''}; wait for it, or end it`);
      Bun.sleepSync(500);
      continue;
    }
    if (!o) continue; // (released meanwhile: try again)
    const rtoken = `${token}-r`;
    if (createLock(reclaim, JSON.stringify({ pid: process.pid, token: rtoken, at: new Date().toISOString() }))) {
      try {
        const again = lockOwner(f);
        if (again && !held(again) && again.token === o.token) try { unlinkSync(f); } catch {}
      } finally { removeIfStill(reclaim, rtoken); }
    } else {
      // (another run is taking it back: wait for it; one that died doing so leaves a reclaim lock to take back too)
      const r = lockOwner(reclaim);
      if (r && !held(r) && r.age > 10_000) removeIfStill(reclaim, r.token);
      Bun.sleepSync(100);
    }
  }
  return fail(`can't take ${rel(f)}`);
}

// ------------------------------------------------------------------ progress
interface Progress {
  shot: string;
  tier: Tier | null;
  phase: 'preparing' | 'rendering' | 'encoding';
  done: number;
  total: number;
  startedAt: string;
  updatedAt: string;
  pid: number;
  token: string;
  source: string;
  /** A make of a shot with two tiers: the digest of its recipe's and inputs' names, sizes and times as it last found them. */
  stamps?: string;
}
const progressFile = (shot: string) => path.join(CACHE, `${shot}.progress.json`);
/** The progress of the make that holds the shot's lock (`owner`, its lock file): only while it is that make's. */
function progressOf(shot: string, owner: { token: string } | null): Progress | null {
  if (!owner?.token) return null;
  try {
    const p = JSON.parse(readFileSync(progressFile(shot), 'utf8'));
    return p && p.token === owner.token ? (p as Progress) : null;
  } catch { return null; }
}
/**
 * A make's progress, kept beside its lock in .audara-cache/shots/<shot>.progress.json (written whole, every few
 * seconds, and removed when the make ends); in a recipe with two tiers, said in a line every 30 s once the make has
 * run that long (one without keeps the output it always had).
 */
function tracker(shot: string, token: string, tier: Tier | null, total: number, source: string, stamps?: string) {
  const t0 = Date.now(), seen: [number, number][] = [];
  let p: Progress = { shot, tier, phase: 'preparing', done: 0, total, startedAt: new Date(t0).toISOString(), updatedAt: '', pid: process.pid, token, source, ...(stamps ? { stamps } : {}) };
  let wrote = 0, said = t0;
  const write = () => {
    p.updatedAt = new Date().toISOString();
    try { mkdirSync(CACHE, { recursive: true }); writeAtomic(progressFile(shot), JSON.stringify(p) + '\n'); } catch { /* (progress is a courtesy: never a reason to fail) */ }
    wrote = Date.now();
  };
  write();
  // (a heartbeat: updatedAt stays within about 5 s in every phase, the encode's hashing and ffmpeg passes too,
  // so a reader can tell a make still running from one that stopped without a word)
  const beat = setInterval(() => { if (Date.now() - wrote >= 4500) write(); }, 5000);
  beat.unref?.();
  return {
    update(done: number, phase: Progress['phase'] = done ? 'rendering' : 'preparing') {
      const now = Date.now(), changed = phase !== p.phase, moved = done !== p.done;
      p = { ...p, done, phase };
      seen.push([now, done]);
      while (seen.length > 2 && now - seen[0]![0] > 60_000) seen.shift();
      if (changed || (moved && now - wrote >= 1000) || now - wrote >= 5000) write();
      if (tier && now - t0 >= 30_000 && now - said >= 30_000) {
        said = now;
        const [a, b] = [seen[0]!, seen.at(-1)!], rate = (b[1] - a[1]) / ((b[0] - a[0]) / 1000);
        const left = rate > 0 ? (total - done) / rate : NaN;
        log(`  ${shot}: ${tier ? `${tier}, ` : ''}${phase === 'preparing' ? `preparing (${Math.round((now - t0) / 1000)} s, no frame yet)` : `${done}/${total} frames`}${rate > 0 && phase === 'rendering' ? `, ${(1 / rate).toFixed(1)} s a frame over the last minute, about ${left >= 90 ? `${Math.round(left / 60)} min` : `${Math.round(left)} s`} left` : ''}`);
      }
    },
    /** The recipe and inputs as the make now holds them as they were (a digest of their stamps). */
    saw(stamps: string) { if (p.stamps !== stamps) { p = { ...p, stamps }; write(); } },
    end() {
      clearInterval(beat);
      try { const o = JSON.parse(readFileSync(progressFile(shot), 'utf8')); if (o.token === token) unlinkSync(progressFile(shot)); } catch {}
    },
  };
}

/**
 * What an entry a program wrote is: a file or a folder. A link to a file counts as that file, and is published
 * as a file of the version's own (make copies what it leads to). A link to a folder, or to nothing, is refused:
 * a version holds its own files, and none of them may change or go once it is published, as a link's would with
 * what it leads to ({tmp}, gone with the run; an input, edited later).
 */
function entryKind(dir: string, d: Dirent, name: string): 'file' | 'folder' {
  if (d.isDirectory()) return 'folder';
  if (d.isFile()) return 'file';
  let s;
  try { s = statSync(path.join(dir, d.name)); }
  catch { return fail(`the program wrote ${name}, a link that leads nowhere: write the file itself`); }
  if (s.isFile()) return 'file';
  return fail(s.isDirectory()
    ? `the program wrote ${name}, a link to a folder: a version holds its own files, so write them there (a link to a file is published as that file)`
    : `the program wrote ${name}, which is neither a file nor a folder`);
}
/** Every file under the folder `dir`, as paths from it with / (a folder holding none gives none); `name` is the folder's own path, for what is said of an entry. */
function filesIn(dir: string, name: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
    (entryKind(dir, d, `${name}/${d.name}`) === 'folder' ? filesIn(path.join(dir, d.name), `${name}/${d.name}`).map((g) => `${d.name}/${g}`) : [d.name]));
}

/**
 * The frames a program wrote into `out`, for frames first..last: their extension as written, and the other files
 * there, those in folders by their path from `out` (meta/camera.json).
 */
function framesWritten(out: string, first: number, last: number) {
  const files = existsSync(out) ? readdirSync(out, { withFileTypes: true }) : [];
  const frames = new Map<number, string>(), other: string[] = [];
  const pad = (k: number) => String(k).padStart(6, '0');
  for (const d of files) {
    const f = d.name, folder = entryKind(out, d, f) === 'folder';
    const m = folder ? null : FRAME.exec(f);
    if (m) {
      const k = Number(m[1]);
      if (frames.has(k)) fail(`the program wrote frame ${pad(k)} twice (${pad(k)}.${frames.get(k)} and ${f}): one file per frame`);
      frames.set(k, m[2]!);
      continue;
    }
    if (RESERVED.has(f.toLowerCase())) fail(`the program wrote ${f}, a name this script keeps for itself (${[...RESERVED].join(', ')}, in any case of letters): name it otherwise`);
    other.push(...(folder ? filesIn(path.join(out, f), f).map((g) => `${f}/${g}`) : [f]));
  }
  // (two names that differ only by case are one file on Windows and macOS: a version has to read the same on every machine)
  const names = new Map<string, string>();
  for (const f of other) {
    for (let at = f.indexOf('/'); ; at = f.indexOf('/', at + 1)) {
      const part = at < 0 ? f : f.slice(0, at), was = names.get(part.toLowerCase());
      if (was !== undefined && was !== part) fail(`the program wrote ${was} and ${part}, names that differ only by the case of their letters: one file where the file system ignores it (Windows, macOS); name one otherwise`);
      names.set(part.toLowerCase(), part);
      if (at < 0) break;
    }
  }
  other.sort();
  const exts = new Set(frames.values());
  if (exts.size > 1) fail(`the program wrote frames of more than one kind (${[...exts].join(', ')}): one kind per shot`);
  const missing: number[] = [], extra: number[] = [];
  for (let k = first; k <= last; k++) if (!frames.has(k)) missing.push(k);
  for (const k of frames.keys()) if (k < first || k > last) extra.push(k);
  const show = (a: number[]) => a.slice(0, 5).map(pad).join(', ') + (a.length > 5 ? ` and ${a.length - 5} more` : '');
  if (!frames.size) fail(`the program wrote no frames into ${out} (it was asked for ${first}..${last}, as ${pad(first)}.png and on; {out} is that folder)`);
  if (missing.length) fail(`the program didn't write frame${missing.length > 1 ? 's' : ''} ${show(missing)} (asked for ${first}..${last})`);
  if (extra.length) fail(`the program wrote frame${extra.length > 1 ? 's' : ''} ${show(extra)}, outside the ${first}..${last} it was asked for`);
  return { ext: [...exts][0]!, other };
}

/** Each frame's size and pixel format, as ffprobe decodes them; `strict`: any error ffprobe reports fails it too. */
async function probeFrames(out: string, ext: string, first: number, count: number, fps: number, strict = false) {
  const r = await run(['ffprobe', '-v', 'error', '-f', 'image2', '-framerate', String(fps), '-start_number', String(first), '-i', path.join(out, `%06d.${ext}`),
    '-show_entries', 'frame=width,height,pix_fmt', '-of', 'csv=p=0'], { quiet: true });
  if (r.code !== 0 || (strict && r.err.trim())) fail(`ffprobe can't read the frames in ${out}: ${tail(r.err)}`);
  const rows = r.out.trim().split(/\r?\n/).filter(Boolean).map((l) => { const [w, h, f] = l.split(','); return { w: Number(w), h: Number(h), fmt: f ?? '' }; });
  if (rows.length !== count) fail(`ffprobe read ${rows.length} of the ${count} frames in ${out}: one can't be decoded`);
  return rows;
}

/** sha256 of each frame's decoded pixels (RGB, 8 bits), so metadata and encoders don't count, only the picture. */
async function pixelHashes(out: string, ext: string, first: number, count: number, w: number, h: number) {
  const p = Bun.spawn(['ffmpeg', '-v', 'error', '-f', 'image2', '-start_number', String(first), '-i', path.join(out, `%06d.${ext}`),
    '-frames:v', String(count), '-f', 'rawvideo', '-pix_fmt', 'rgb24', 'pipe:1'], { stdout: 'pipe', stderr: 'pipe', stdin: 'ignore' });
  const size = w * h * 3, hashes: string[] = [];
  let hasher = new Bun.CryptoHasher('sha256'), filled = 0;
  const err = new Response(p.stderr as ReadableStream).text();
  for await (const chunk of p.stdout as ReadableStream<Uint8Array>) {
    let off = 0;
    while (off < chunk.length) {
      const take = Math.min(size - filled, chunk.length - off);
      hasher.update(chunk.subarray(off, off + take));
      filled += take; off += take;
      if (filled === size) { hashes.push(hasher.digest('hex')); hasher = new Bun.CryptoHasher('sha256'); filled = 0; }
    }
  }
  if ((await p.exited) !== 0 || hashes.length !== count || filled) fail(`ffmpeg couldn't decode the frames in ${out}: ${tail(await err) || `${hashes.length} of ${count}`}`);
  return hashes;
}

/** What one run of the program is asked for: the tier (null without tiers), the {scale} it gets, the pixels it writes. */
interface Job { tier: Tier | null; scale: number; pixels: [number, number]; source: string }
/** A run at a tier: a draft at its fraction of the 1x size, a final (or a shot without tiers) at `scale` times it. */
function jobOf(r: Recipe, source: string, tier: Tier | null, scale: number): Job {
  if (tier === 'draft') return { tier, scale: r.draft!, pixels: draftPixels(r), source };
  return { tier, scale, pixels: [r.size[0] * scale, r.size[1] * scale], source };
}

/**
 * Runs the program for frames first..last of `job` into `out`, its scratch in `tmp`; checks what it wrote.
 * `tick` (a make's) is called while it runs, and may end it with a reason.
 */
async function render(r: Recipe, job: Job, first: number, last: number, out: string, tmp: string, tick?: (pid: number) => Promise<string | null>) {
  const [w, h] = job.pixels;
  mkdirSync(out, { recursive: true });
  mkdirSync(tmp, { recursive: true });
  const vars: Record<string, string> = {
    out: path.resolve(out), first: String(first), last: String(last), frames: String(r.frames), fps: String(r.fps),
    width: String(w), height: String(h), scale: String(job.scale), tmp: path.resolve(tmp), shot: r.shot, ...(job.tier ? { tier: job.tier } : {}),
  };
  const cmd = r.command.map((a) => a.replace(job.tier ? /\{(out|first|last|frames|fps|width|height|scale|tmp|shot|tier)\}/g : /\{(out|first|last|frames|fps|width|height|scale|tmp|shot)\}/g, (_, k: string) => vars[k]!));
  const env: Record<string, string | undefined> = { ...process.env, ...Object.fromEntries(Object.entries(vars).map(([k, v]) => [`AUDARA_SHOT_${k === 'shot' ? 'NAME' : k.toUpperCase()}`, v])), AUDARA_SHOT_INPUTS: job.source };
  // (a tier only where the recipe has two: one left in this environment by a caller says nothing of this shot)
  if (!job.tier) delete env.AUDARA_SHOT_TIER;
  log(`  ${r.shot}: frames ${first}..${last} at ${w}x${h}${job.tier ? ` (${job.tier === 'draft' ? 'its draft' : 'final'})` : ''}: ${cmd.map((a) => (/\s/.test(a) ? JSON.stringify(a) : a)).join(' ')}`);
  const t0 = Date.now();
  const res = await runProgram(cmd, { cwd: r.cwd, env: env as Record<string, string>, tick });
  if (res.stopped) fail(res.stopped);
  if (res.code !== 0) throw new RunFailed(`${r.shot}: the program exited with code ${res.code} (its output is above); the shot is as it was`);
  // (output refused is the run's own failure: none of it is kept, whatever the looks saw)
  let written: ReturnType<typeof framesWritten>;
  try { written = framesWritten(out, first, last); }
  catch (e) { throw e instanceof Fail && !(e instanceof RunFailed) ? new RunFailed(e.message) : e; }
  const { ext, other } = written;
  // (frames ffprobe can't read are read once more, an I/O error of a moment costing nothing; read wrong again, the make
  // ends as it stands, its looks' frames kept: the next make's check of the whole shot draws again any that don't read)
  const rows = await probeFrames(out, ext, first, last - first + 1, r.fps).catch((e: unknown) => {
    if (!(e instanceof Fail)) throw e;
    log(`  ${r.shot}: ${e.message}; reading them once more`);
    return probeFrames(out, ext, first, last - first + 1, r.fps);
  });
  const wrong = rows.findIndex((x) => x.w !== w || x.h !== h);
  if (wrong >= 0) throw new RunFailed(`${r.shot}: frame ${String(first + wrong).padStart(6, '0')}.${ext} is ${rows[wrong]!.w}x${rows[wrong]!.h}, not the ${w}x${h} asked for ({width}x{height}: ${job.tier === 'draft' ? 'the draft\'s fraction of the recipe\'s size' : 'the recipe\'s size times the scale'})`);
  const alpha = rows.some((x) => /rgba|bgra|argb|abgr|gbrap|yuva|^ya/.test(x.fmt));
  return { ext, other, alpha, seconds: (Date.now() - t0) / 1000 };
}

/** Engine support for a shot's versions (manifest "dir"): this project's src/engine/footage.ts. */
function engineCheck() {
  const f = path.join(PROJECT, 'src', 'engine', 'footage.ts');
  if (!existsSync(f)) fail('this project\'s engine has no streamed footage (src/engine/footage.ts): the code-video skill\'s references/contract.md, "Images and footage", says how to take it');
  if (!readFileSync(f, 'utf8').includes(`'${MADE_BY}'`))
    fail('this project\'s src/engine/footage.ts reads no "dir" from a manifest, which a shot made by a program needs: copy the code-video skill\'s template src/engine/footage.ts over it (keep what the project changed in it on purpose), then make the shot');
}
/** Whether this project's preview reloads when a shot's manifest is written (its vite.config.ts, from 0.17.0). */
/**
 * Whether this project's render.ts compares the shots' manifests before a --jobs render joins its pieces (from
 * 0.17.0): an older one, kept by a project that took this script and footage.ts alone, joins pieces that show two
 * versions of a shot made again meanwhile. A project without a render.ts renders nothing to warn about.
 */
const guards = () => {
  try { return readFileSync(path.join(PROJECT, 'scripts', 'render.ts'), 'utf8').includes('shotManifests'); } catch { return true; }
};
const reloads = () => {
  try { return readFileSync(path.join(PROJECT, 'vite.config.ts'), 'utf8').includes('SHOT_MANIFEST'); } catch { return false; }
};
/**
 * Whether this project's render.ts refuses to make a final render from a shot's draft (from 0.22.0): an older
 * one writes <video>.mp4 from a draft's frames without a word. A project without a render.ts renders nothing.
 */
const draftGuard = () => {
  try { return readFileSync(path.join(PROJECT, 'scripts', 'render.ts'), 'utf8').includes('draftShots'); } catch { return true; }
};
const proxySize = (size: [number, number]): [number, number] => [Math.max(2, Math.round(size[0] / 2)), Math.max(2, Math.round(size[1] / 2))];
/** Whether a version at these pixels gets proxies: a draft at or under the proxy's size is its own proxy. */
const hasProxy = (pixels: [number, number], size: [number, number]) => { const [pw, ph] = proxySize(size); return pixels[0] * pixels[1] > pw * ph; };
/**
 * The manifest the engine reads: the recipe's own fields, then what the frames are (their version's folder in
 * "dir"); in a recipe with two tiers, which one this is, the final's scale, the inputs' identity and the 1x size
 * the version was made for too (a draft's pixels don't say it).
 */
function manifestFor(r: Recipe, m: Made) {
  const base = { ...r.manifest, frames: m.frames, fps: m.fps, size: m.pixels, proxy: m.proxy === false ? false : proxySize(m.size), dir: m.dir, made: MADE_BY, recipe: `shots/${r.shot}/shot.json` };
  return m.tier ? { ...base, tier: m.tier, scale: m.scale, source: m.source, size1x: m.size } : base;
}
/**
 * The scale a shot is at when its version's record is gone: read from the size the manifest gives against the
 * recipe's, when that is a whole multiple; otherwise make stops and asks for --scale rather than replace a bigger
 * master with a smaller one. A shot's draft says the final's scale in its manifest.
 */
function scaleOf(shot: string, man: Record<string, any> | null, r: Recipe) {
  if (!ours(man)) return 1;
  if (r.draft !== null && man!.tier === 'draft') { const s = Number(man!.scale); return Number.isInteger(s) && s >= 1 && s <= 4 ? s : 1; }
  const [w, h] = Array.isArray(man!.size) ? man!.size.map(Number) : [NaN, NaN];
  const s = w / r.size[0];
  if (Number.isInteger(s) && s >= 1 && s <= 4 && h === r.size[1] * s) return s;
  return fail(`${shot}: its version's record is gone and its manifest's size (${man!.size}) isn't a whole multiple of the recipe's ${r.size.join('x')}: give --scale to make it again`);
}
const tidy = (shot: string) => { try { if (!readdirSync(path.join(CACHE, shot)).length) rmSync(path.join(CACHE, shot), { recursive: true, force: true }); } catch {} };
/**
 * Removes a scratch folder under .audara-cache/shots/ once its run is over. One that can't be removed (a file of
 * it open in another program, on Windows) is said and left: what the run did, a publish included, stands, and an
 * error here would report a make that published as one that failed.
 */
function discard(dir: string) {
  try { rmSync(dir, { recursive: true, force: true, maxRetries: 3 }); }
  catch (e) { log(`  ${rel(dir)}/ couldn't be removed (${(e as NodeJS.ErrnoException).code ?? (e as Error).message}: open in another program?): scratch, free to delete`); }
}
/**
 * Removes the scratch folders that makes of this shot left behind: run under the shot's lock, so each one there
 * is a run's that ended before it could (ended by hand, a machine that went down). One still held, by that run's
 * program if it runs on, is said and left for the next make. A check's folder, kept for its frames to be compared,
 * is not a make's and stays, and so do the frames kept from finals that were ended (sweepStores).
 */
function sweep(shot: string) {
  let left: string[] = [];
  try { left = readdirSync(path.join(CACHE, shot)).filter((d) => STAGE.test(d)); } catch { return; }
  for (const d of left) discard(path.join(CACHE, shot, d));
  tidy(shot);
}
/** `n` things: `1 frame`, `2 frames`. */
const plural = (n: number, what: string) => `${n} ${what}${n === 1 ? '' : 's'}`;
/** The folder that keeps a final's frames across makes: named by its key, what it is in its store.json. */
const storeName = (key: string) => `final-${key.slice(0, 16)}`;
interface Store { scale: number; source: string; frames: number; fps: number; size: [number, number] }
/**
 * The folders kept from finals whose makes were ended, the latest first (`t`: when a make of it last began), with
 * what each is (none known without its store.json).
 */
function stores(shot: string): (Partial<Store> & { dir: string; t: number })[] {
  let names: string[] = [];
  try { names = readdirSync(path.join(CACHE, shot)).filter((d) => STORE.test(d)); } catch { return []; }
  return names.map((d) => {
    const dir = path.join(CACHE, shot, d);
    let s: Partial<Store> = {}, t = 0;
    try { s = JSON.parse(readFileSync(path.join(dir, 'store.json'), 'utf8')); t = statSync(path.join(dir, 'store.json')).mtimeMs; } catch {}
    return { ...s, dir, t };
  }).sort((a, b) => b.t - a.t);
}
/**
 * Whether the frames a final's make left (`s`) are those a final of the recipe as it is (its inputs' hashes,
 * `files`) makes at that folder's scale: its name is that final's, so its inputs, command, length, rate, size and
 * quality are the same. A recipe without tiers resumes none.
 */
const resumable = (s: Partial<Store> & { dir: string }, r: Recipe, files: [string, string][]) =>
  r.draft !== null && Number.isInteger(s.scale) && path.basename(s.dir) === storeName(keyFrom(r, files, s.scale!, 'final').key);
/**
 * The scale chosen last for a final of these inputs at the recipe's length, rate and size: a final of them
 * rendered (by its record, or by the manifest that names it when its record is gone), a make of one that was ended
 * (its frames resumable), or a final of them rendered, put back on screen or found there by a make (chosen.json, which
 * outlives a version pruned), whichever came
 * last; undefined when there is none.
 */
function finalScale(shot: string, r: Recipe, files: [string, string][]): number | undefined {
  const source = keyFrom(r, files, 1, 'final').source, chosen: { scale: number; t: number }[] = [];
  const fits = (frames: unknown, fps: unknown, size: unknown, scale: number) =>
    frames === r.frames && fps === r.fps && JSON.stringify(size) === JSON.stringify([r.size[0] * scale, r.size[1] * scale]);
  for (const v of versions(shot)) {
    const m = record(shot, v);
    if (m?.tier === 'final' && sourceOfMade(m) === source && fits(m.frames, m.fps, m.pixels, m.scale)) chosen.push({ scale: m.scale, t: Date.parse(m.at) || 0 });
  }
  const man = manifestOf(shot), s = Number(man?.scale);
  if (ours(man) && !made(shot) && man!.tier === 'final' && man!.source === source && Number.isInteger(s) && s >= 1 && s <= 4 && fits(man!.frames, man!.fps, man!.size, s))
    try { chosen.push({ scale: s, t: statSync(path.join(shotDir(shot), 'manifest.json')).mtimeMs }); } catch {}
  for (const x of stores(shot)) if (resumable(x, r, files)) chosen.push({ scale: x.scale!, t: x.t });
  const c = choices(shot)[choiceOf(r, source)];
  if (c && Number.isInteger(c.scale) && c.scale >= 1 && c.scale <= 4) chosen.push({ scale: c.scale, t: Number(c.at) || 0 });
  return chosen.sort((a, b) => b.t - a.t)[0]?.scale;
}
/** The scales a make put a final on screen at, or found one there, by its inputs, length, rate and size (chosen.json). */
const choices = (shot: string): Record<string, { scale: number; at: number }> => {
  try {
    const c = JSON.parse(readFileSync(path.join(CACHE, shot, 'chosen.json'), 'utf8'));
    return Object.fromEntries(Object.entries(c && typeof c === 'object' && !Array.isArray(c) ? c : {}).filter(([, v]: [string, any]) => v && Number.isInteger(v.scale) && Number.isFinite(v.at))) as Record<string, { scale: number; at: number }>;
  } catch { return {}; }
};
const choiceOf = (r: Recipe, source: string) => `${source} ${r.frames} ${r.fps} ${r.size.join('x')}`;
/** Notes that a make rendered a final of these inputs at `scale`, put a kept one back on screen, or found it there: the scale chosen for them since. */
function choose(shot: string, r: Recipe, source: string, scale: number) {
  try {
    const c = { ...choices(shot), [choiceOf(r, source)]: { scale, at: Date.now() } };
    // (the newest few: one for each set of inputs a shot was finished with lately)
    const keep = Object.entries(c).sort(([, a], [, b]) => b.at - a.at).slice(0, 32);
    mkdirSync(path.join(CACHE, shot), { recursive: true });
    writeAtomic(path.join(CACHE, shot, 'chosen.json'), JSON.stringify(Object.fromEntries(keep)) + '\n');
  } catch {}
}
/**
 * The scale a make or a frame of this tier uses: the one given; for a final, the one chosen last for these inputs;
 * then the one the shot was last made at (a draft keeps its final's), or its manifest's when its record is gone.
 */
const scaleFor = (shot: string, r: Recipe, tier: Tier | null, files: [string, string][], given?: number) =>
  given ?? (tier === 'final' ? finalScale(shot, r, files) : undefined) ?? made(shot)?.scale ?? scaleOf(shot, manifestOf(shot), r);
/**
 * Before a final is rendered, and on a clean: the frames kept from ended finals that no make of the recipe as it is
 * (`r`, its inputs' hashes `files`; null: none) resumes go, said. Those it resumes stay, at any scale, as all of
 * them do until then: a make that renders a draft, or that is refused, removes none. One whose program is still
 * running and won't end stays, said, for the next.
 */
async function sweepStores(shot: string, r: Recipe | null, files: [string, string][] | null) {
  for (const s of stores(shot)) {
    if (r && files && resumable(s, r, files)) continue;
    const left = await endOrphan(s.dir);
    if (left) { log(`  ${shot}: the frames kept from a final of other inputs, or another length, rate, size or quality (${rel(s.dir)}), stay: its program (process ${left}) is still running and didn't end when asked; end it by hand, and the next final removes them`); continue; }
    discard(s.dir);
    if (!existsSync(s.dir)) log(`  ${shot}: removed the frames kept from a final of other inputs, or another length, rate, size or quality, whose make was ended (${rel(s.dir)})`);
  }
  tidy(shot);
}
/** When a process started, as the system gives it (compared, never read), or null when that can't be learned. */
function startOf(pid: number): string | null {
  if (!(Number.isInteger(pid) && pid > 0)) return null;
  try {
    const p = process.platform === 'win32'
      ? Bun.spawnSync(['powershell', '-NoProfile', '-NonInteractive', '-Command', `(Get-Process -Id ${pid} -ErrorAction Stop).StartTime.ToFileTimeUtc()`], { stdout: 'pipe', stderr: 'ignore', stdin: 'ignore' })
      : Bun.spawnSync(['ps', '-o', 'lstart=', '-p', String(pid)], { stdout: 'pipe', stderr: 'ignore', stdin: 'ignore' });
    const s = p.stdout.toString().trim();
    return p.exitCode === 0 && s ? s : null;
  } catch { return null; }
}
/** Whether a process runs on: one that ended and that its parent hasn't reaped yet (elsewhere than Windows) writes nothing. */
function running(pid: number) {
  if (!alive(pid)) return false;
  if (process.platform === 'win32') return true;
  try {
    const p = Bun.spawnSync(['ps', '-o', 'stat=', '-p', String(pid)], { stdout: 'pipe', stderr: 'ignore', stdin: 'ignore' });
    return p.exitCode === 0 && !/^[ZX]|E/.test(p.stdout.toString().trim());
  } catch { return true; }
}
/**
 * Ends the program a final's make left running (its make ended, the program didn't: elsewhere than Windows a
 * child outlives its parent), named in its folder's owner.json, so nothing more is written there: only while it
 * is that process, started when owner.json says (a number the system has given to another process since is left
 * alone, and so is one whose start can't be learned). Waits up to 15 s for it to go, and answers the process that
 * didn't (0: none runs).
 */
async function endOrphan(store: string): Promise<number> {
  let o: any;
  try { o = JSON.parse(readFileSync(path.join(store, 'owner.json'), 'utf8')); } catch { return 0; }
  const program = Number(o.program);
  if (alive(Number(o.make)) || !alive(program) || !o.started || startOf(program) !== o.started) return 0;
  killTree(program);
  // (async: the progress file's heartbeat goes on meanwhile)
  for (const end = Date.now() + 15_000; Date.now() < end; await Bun.sleep(250)) if (!running(program)) return 0;
  return running(program) && startOf(program) === o.started ? program : 0;
}
/** A file's size and time as a look sees it (a link: the file it leads to): compared with itself at another look, never read as a time. */
const stampOf = (f: string) => { const s = statSync(f, { throwIfNoEntry: false }); return s?.isFile() ? `${s.size}:${s.mtimeMs}` : null; };
/** The files under a run's folder now, by their paths from it with /, each with its stamp. */
function listRun(dir: string) {
  const out = new Map<string, string>();
  const walk = (d: string, pre: string) => {
    let ents: Dirent[] = [];
    try { ents = readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const e of ents) {
      if (e.isDirectory()) walk(path.join(d, e.name), `${pre}${e.name}/`);
      else { const s = stampOf(path.join(d, e.name)); if (s) out.set(`${pre}${e.name}`, s); }
    }
  };
  walk(dir, '');
  return out;
}
/** The frame a file a program wrote goes with: its image (000012.png) or a file named by its number (cam/000012.json, 000012/depth.exr); null: the whole shot's. */
const frameOf = (f: string) => { for (const p of f.split('/')) { const m = /^(\d{6})(\.|$)/.exec(p); if (m) return Number(m[1]); } return null; };
/**
 * What a look at a run adds to what may be kept of it (`rec`): each frame of first..last whose image and own files
 * are all as the last look that found the inputs as the key's listed them (`prev`); at the look once the run's program
 * ended well with the inputs as they were (`ended`), each file of the whole shot too, which a run writes for all the
 * frames and may leave unfinished before then. A file named for a frame another run makes is left out. Returns
 * whether `rec` changed.
 */
function settle(rec: Map<string, string>, prev: Map<string, string> | null, cur: Map<string, string>, first: number, last: number, frames: number, ended = false) {
  if (!prev) return false;
  const groups = new Map<number, string[]>(), whole: string[] = [];
  for (const f of cur.keys()) {
    const k = frameOf(f), image = !f.includes('/') && FRAME.test(f);
    if (k !== null && k >= first && k <= last) { if (!groups.has(k)) groups.set(k, []); groups.get(k)!.push(f); }
    else if (!image && (k === null || k < 1 || k > frames)) whole.push(f);
  }
  let changed = false;
  const put = (f: string) => { const s = cur.get(f)!; if (rec.get(f) !== s) { rec.set(f, s); changed = true; } };
  for (const fs of groups.values()) if (fs.some((f) => !f.includes('/') && FRAME.test(f)) && fs.every((f) => prev.get(f) === cur.get(f))) fs.forEach(put);
  if (ended) for (const f of whole) if (prev.get(f) === cur.get(f)) put(f);
  return changed;
}
/**
 * Moves what a run's record names (run-<id>.json, beside its folder) into the folder's frames/, each file only while
 * it is as a look saw it (a link: a copy of what it leads to), then removes the run, its scratch and, last, its
 * record (a make ended midway leaves it for the next to finish). Nothing else a run wrote is read. A frame goes with
 * all its own files or not at all (its image last), so one left out is made again whole; a file of the whole shot
 * that won't move is copied, and one that can't be stops the make, its record kept for the next.
 */
function take(store: string, id: string) {
  const run = path.join(store, `run-${id}`), rec = path.join(store, `run-${id}.json`), done = path.join(store, 'frames');
  let files: Record<string, string> = {};
  try { files = JSON.parse(readFileSync(rec, 'utf8')).files ?? {}; } catch {}
  const move = (f: string) => {
    const from = path.join(run, f), to = path.join(done, f), link = lstatSync(from).isSymbolicLink();
    mkdirSync(path.dirname(to), { recursive: true });
    if (!link) try { renameRetry(from, to); return; } catch {}
    const part = path.join(store, `.part-${process.pid}-${Math.random().toString(36).slice(2, 8)}`);
    try { copyFileSync(link ? realpathSync(from) : from, part); renameRetry(part, to); } finally { rmSync(part, { force: true }); }
  };
  const frames = new Map<number, string[]>(), whole: string[] = [];
  // (a frame's files are those named by its number beside its image; any other is the whole shot's)
  const imaged = new Set(Object.keys(files).filter((f) => !f.includes('/') && FRAME.test(f)).map((f) => frameOf(f)!));
  for (const f of Object.keys(files)) { const k = frameOf(f); if (k !== null && imaged.has(k)) { if (!frames.has(k)) frames.set(k, []); frames.get(k)!.push(f); } else whole.push(f); }
  // (what frames/ holds of each frame already: a frame taken again replaces all of it, a file its run didn't write goes)
  const had = new Map<number, string[]>();
  try { for (const g of listRun(done).keys()) { const k = frameOf(g); if (k !== null) had.set(k, [...(had.get(k) ?? []), g]); } } catch {}
  for (const [k, fs] of frames) {
    if (fs.some((f) => stampOf(path.join(run, f)) !== files[f])) continue;
    for (const g of had.get(k) ?? []) if (!fs.includes(g)) rmSync(path.join(done, g), { force: true });
    const image = fs.filter((f) => !f.includes('/') && FRAME.test(f)), own = fs.filter((f) => !image.includes(f));
    // (one that won't move takes the frame out with all its files: it is made again)
    try { for (const f of [...own, ...image]) move(f); }
    catch { for (const f of fs) rmSync(path.join(done, f), { force: true }); }
  }
  for (const f of whole) {
    if (stampOf(path.join(run, f)) !== files[f]) continue;
    try { move(f); } catch (e) { fail(`${rel(path.join(run, f))} couldn't be moved or copied into ${rel(done)}/ (${(e as NodeJS.ErrnoException).code ?? (e as Error).message}: open in another program?): nothing was published; make it again, and the frames seen whole are kept`); }
  }
  discard(run);
  discard(path.join(store, `tmp-${id}`));
  rmSync(rec, { force: true });
}
/**
 * What the makes of this tier left in its folder, gathered into its frames/: what each run's record names (a later
 * run's over an earlier one's); everything else there but store.json and owner.json goes. Returns the frame numbers
 * there and their extension.
 */
function gather(store: string, frames: number) {
  const done = path.join(store, 'frames');
  mkdirSync(done, { recursive: true });
  const ents = readdirSync(store, { withFileTypes: true }), recs: { id: string; at: number }[] = [];
  for (const d of ents) {
    const m = d.isFile() ? /^run-(.+)\.json$/.exec(d.name) : null;
    if (m) try { const at = Number(JSON.parse(readFileSync(path.join(store, d.name), 'utf8')).at); if (at >= 0) recs.push({ id: m[1]!, at }); } catch {}
  }
  const ids = new Set(recs.map((x) => x.id));
  for (const d of ents) {
    if (['frames', 'store.json', 'owner.json'].includes(d.name)) continue;
    const m = d.isFile() ? /^run-(.+)\.json$/.exec(d.name) : d.isDirectory() ? /^(?:run|tmp)-(.+)$/.exec(d.name) : null;
    if (m && ids.has(m[1]!)) continue;
    // (a run no look kept anything of, its scratch, a record cut short, a copy that died)
    if (d.isDirectory()) discard(path.join(store, d.name)); else rmSync(path.join(store, d.name), { force: true });
  }
  for (const r of recs.sort((a, b) => a.at - b.at)) take(store, r.id);
  const have = new Map<number, string>();
  for (const f of readdirSync(done)) { const m = FRAME.exec(f); if (m) have.set(Number(m[1]), m[2]!.toLowerCase()); }
  // (frames of two kinds, from a program changed meanwhile under the same key: none can be trusted)
  if (new Set(have.values()).size > 1) { for (const f of readdirSync(done)) rmSync(path.join(done, f), { recursive: true, force: true }); have.clear(); }
  return have;
}
/**
 * The frames of a folder that don't read on their own: each image probed alone, a frame bad when it is missing, reads
 * other than one picture or at another size than asked, or when ffprobe reports an error about it (a JPEG cut short
 * reads at its size with one). A probe that can't start stops the make.
 */
async function badFrames(dir: string, frames: number, pixels: [number, number]) {
  let ext = '';
  for (const g of readdirSync(dir)) { const m = FRAME.exec(g); if (m) { ext = m[2]!; break; } }
  if (!ext) return [];
  const bad: number[] = [], all = Array.from({ length: frames }, (_, i) => i + 1);
  // (eight at a time: a long final's frames, read one by one, would take minutes)
  for (let i = 0; i < all.length; i += 8) await Promise.all(all.slice(i, i + 8).map(async (k) => {
    const file = path.join(dir, `${String(k).padStart(6, '0')}.${ext}`);
    if (!existsSync(file)) { bad.push(k); return; }
    const p = await run(['ffprobe', '-v', 'error', '-i', file, '-show_entries', 'frame=width,height', '-of', 'csv=p=0'], { quiet: true });
    const rows = p.out.trim().split(/\r?\n/).filter(Boolean), [w, h] = (rows[0] ?? '').split(',').map(Number);
    if (p.code !== 0 || p.err.trim() || rows.length !== 1 || w !== pixels[0] || h !== pixels[1]) bad.push(k);
  }));
  return bad.sort((a, b) => a - b);
}
/** Ranges of frame numbers in 1..frames that `have` lacks. */
function missing(have: Map<number, string>, frames: number) {
  const out: [number, number][] = [];
  for (let k = 1; k <= frames; k++) {
    if (have.has(k)) continue;
    if (out.length && out.at(-1)![1] === k - 1) out.at(-1)![1] = k; else out.push([k, k]);
  }
  return out;
}

// ------------------------------------------------------------------ the modes
/** A version, said: its folder, its frames and pixels, and in a recipe with two tiers which one it is. */
const said = (m: Made) => `${m.dir}, ${m.tier === 'draft' ? 'its draft, ' : m.tier === 'final' ? 'final, ' : ''}${m.frames} frames at ${m.pixels.join('x')}`;
/**
 * Whether the version on screen shows what these inputs would: made from the same inputs, at the same rate,
 * length and size (a draft of them, or a final at another scale). Otherwise nobody has seen what a final of
 * them would show.
 */
const shows = (m: Made, r: Recipe, source: string) =>
  sourceOfMade(m) === source && m.fps === r.fps && m.frames === r.frames && m.size?.[0] === r.size[0] && m.size?.[1] === r.size[1];
/**
 * Why nobody has seen what a final of these inputs would show, or null: the version on screen was made from other
 * inputs, rate, length or size, by its record; with its record gone, by its manifest, whose "source" and "size1x"
 * (a shot with two tiers has both) name its inputs and its 1x size; with nothing published, nothing was there to see.
 */
function unseen(shot: string, r: Recipe, before: Made | null, man: Record<string, any> | null, kFinal: Key, kDraft: Key): string | null {
  if (before) return shows(before, r, kFinal.source) ? null
    : `the version on screen (${said(before)}) was made from other inputs than these (${whyStale(before, kDraft, true).filter((w) => !/its (tier|draft|scale) changed/.test(w)).join('; ') || 'its recipe changed'})`;
  if (!ours(man)) return null;
  const gone = `its record, footage/${shot}/${man!.dir}/made.json, isn't there`;
  if (!/^[0-9a-f]{64}$/.test(String(man!.source))) return `the version on screen (${man!.dir}) can't say what it was made from (${gone}, and its manifest has no "source")`;
  const size = man!.tier === 'draft' ? draftPixels(r) : [r.size[0] * Number(man!.scale), r.size[1] * Number(man!.scale)];
  const why = [
    ...(man!.source !== kFinal.source ? [`its inputs changed: ${gone} to say which`] : []),
    ...(man!.fps !== r.fps ? ['its fps changed'] : []),
    ...(man!.frames !== r.frames ? ['its frames changed'] : []),
    ...(JSON.stringify(man!.size) !== JSON.stringify(size) || JSON.stringify(man!.size1x) !== JSON.stringify(r.size) ? ['its size changed'] : []),
  ];
  return why.length ? `the version on screen (${man!.dir}, ${man!.tier === 'draft' ? 'its draft' : 'final'}, ${man!.frames} frames at ${[man!.size].flat().join('x')}) was made from other inputs than these (${why.join('; ')})` : null;
}
/**
 * Whether the shot's recipe or inputs differ from those the running make (its progress `p`) last found as they
 * were: their names, sizes and times, read without a byte of them, so a file removed, renamed or brought in with
 * an old time counts too (a recipe that can't be read counts: the running make stops on it by itself).
 */
function changedFrom(shot: string, p: Progress) {
  if (!p.stamps) return false;
  try { return sha(stamps(recipe(shot))) !== p.stamps; } catch { return true; }
}

async function make(shot: string, o: { force: boolean; scale?: number; final: boolean; unreviewed: boolean }) {
  const unlock = lock(shot, { changed: (p) => changedFrom(shot, p) });
  try {
    const r = recipe(shot);
    const man = manifestOf(shot);
    if (man && !ours(man)) fail(`footage/${shot}/ holds footage this script didn't make (a capture, or cut footage): name the recipe's folder otherwise, or move that footage away`);
    // (copies a run before left cut short go first, whatever this make turns out to do: one can hold the space the
    // new version needs, and a shot that is current would otherwise keep it)
    const dead = reclaim(shot);
    if (dead.removed.length || dead.left.length)
      log(`  ${shot}: ${dead.removed.length ? `removed ${dead.removed.join(', ')}, the copy a run before left cut short` : ''}${dead.removed.length && dead.left.length ? '; ' : ''}${dead.left.length ? `${dead.left.join(', ')} couldn't be removed yet (open in another program?)` : ''}`);
    sweep(shot);
    const tiered = r.draft !== null;
    if (tiered && o.scale !== undefined && !o.final)
      fail(`${shot}: a shot's draft is never scaled (it is the draft's fraction of the 1x size): --scale goes with --final (bun scripts/shot.ts make --final --scale ${o.scale} ${shot})`);
    const before = made(shot);
    // (the version on screen is the one the manifest names, its record there or not)
    const current: string | null = ours(man) ? man!.dir : null;
    if (!tiered) {
      const scale = o.scale ?? before?.scale ?? scaleOf(shot, man, r);
      const k = await keyOf(r, scale);
      if (!o.force && before && before.key === k.key && complete(shot, before)) return rewrite(r, man, before);
      return await makeVersion(r, { k, job: jobOf(r, k.source, null, scale), scale, current, token: unlock.token });
    }
    // (the recipe and inputs as they are before being read: what the make's looks while its program runs compare with)
    const base = stamps(r);
    const files = await hashInputs(r);
    // what this make is for: the final when asked; otherwise a shot at least as good as its draft (a final of these
    // inputs is current too), and --force makes the tier on screen again
    // (the tier on screen: its record's, or the manifest's when the record is gone)
    const shown = before ? (before.tier === 'draft' ? 'draft' : 'final') : ours(man) && (man!.tier === 'draft' || man!.tier === 'final') ? man!.tier as Tier : null;
    const target: Tier = o.final || (o.force && shown === 'final') ? 'final' : 'draft';
    // (the scale is the final's: the one given; for a final, the one chosen last for these inputs (finalScale);
    // then the one the shot was last made at, which a draft keeps)
    const scale = scaleFor(shot, r, target, files, o.scale);
    const kFinal = keyFrom(r, files, scale, 'final'), kDraft = keyFrom(r, files, scale, 'draft');
    const fits = (m: Made) => m.key === kFinal.key || (target === 'draft' && m.key === kDraft.key);
    if (!o.force) {
      if (before && fits(before) && complete(shot, before)) {
        // (a make --final that finds the final it asks for on screen: that scale is the one chosen, over a make at
        // another one that was ended)
        if (target === 'final') choose(shot, r, kFinal.source, scale);
        return rewrite(r, man, before);
      }
      // (a version kept from before with these inputs, an edit undone say: published again, nothing rendered)
      const kept = versions(shot).reverse().map((v) => record(shot, v)).filter((m): m is Made => !!m && fits(m) && complete(shot, m));
      const again = kept.find((m) => m.key === kFinal.key) ?? kept[0];
      if (again) {
        writeAtomic(path.join(shotDir(shot), 'manifest.json'), JSON.stringify(manifestFor(r, again), null, 1) + '\n');
        if (again.key === kFinal.key) choose(shot, r, kFinal.source, scale);
        log(`  ${shot}: ${said(again)}, kept from a make of these same inputs, is on screen again: nothing to render`);
        log(reloads() ? '  a running preview reloads at its moment' : '  reload the preview to see it (this project\'s vite.config.ts doesn\'t reload it on a new shot)');
        return;
      }
    }
    const unshown = target === 'final' && !o.unreviewed ? unseen(shot, r, before, man, kFinal, kDraft) : null;
    if (unshown)
      fail(`${shot}: ${unshown}, so nobody has seen what this final would show: make its draft and show it first (bun scripts/shot.ts make ${shot}, then a ?t= link), and make the final once it is approved. --unreviewed makes the final anyway, for a director who asked for it without looking`);
    const k = target === 'final' ? kFinal : kDraft;
    if (target === 'final') await sweepStores(shot, r, files);
    await makeVersion(r, { k, job: jobOf(r, k.source, target, scale), scale, current, token: unlock.token, base });
    if (target === 'final') choose(shot, r, k.source, scale);
    if (target === 'draft') log(`  ${shot} is a draft: bun scripts/shot.ts make --final ${shot} makes the final, before a final render`);
  } finally { unlock(); }
}

/** A make with nothing to render: its manifest written again when the recipe's own fields changed, or nothing. */
function rewrite(r: Recipe, man: Record<string, any> | null, m: Made) {
  // (the recipe's own manifest fields changed alone: the frames stay, the manifest is written again)
  const want = manifestFor(r, m);
  if (JSON.stringify(man) !== JSON.stringify(want)) {
    writeAtomic(path.join(shotDir(r.shot), 'manifest.json'), JSON.stringify(want, null, 1) + '\n');
    log(`  ${r.shot}: current; its manifest written again for the recipe's own fields`);
  } else log(`  ${r.shot}: current (${m.tier ? said(m) : `${m.dir}, ${m.frames} frames at ${m.pixels.join('x')}`}): nothing to make`);
}

/** The sizes and times of a recipe's inputs and of the recipe itself: what make looks at while the program runs. */
function stamps(r: Recipe) {
  return [r.file, ...inputFiles(r).map((f) => path.join(PROJECT, f))].map((f) => { const s = statSync(f, { throwIfNoEntry: false }); return `${f}\n${s?.size}\n${s?.mtimeMs}`; }).join('\n');
}

/**
 * Renders a version of the shot (`k`, `job`), checks, encodes and publishes it, then prunes. In a recipe with two
 * tiers the inputs are looked at every 10 s while the program runs, and what it wrote is kept as those looks saw it
 * whole: a final's under .audara-cache/shots/<shot>/final-<key>/ until it is published, so a make of it that is
 * ended leaves its frames for the next; a draft's for this make alone.
 */
async function makeVersion(r: Recipe, a: { k: Key; job: Job; scale: number; current: string | null; token: string; base?: string }) {
  const { shot } = r, { k, job, scale, current } = a, final = job.tier === 'final';
  // (a version's number is never used twice: past the highest folder there, or a run that died midway)
  const taken = versions(shot).map((v) => Number(VERSION.exec(v)![1]));
  let n = Math.max(0, ...taken) + 1, dir = `g${n}-${k.key.slice(0, 8)}`;
  while (existsSync(path.join(shotDir(shot), dir)) || existsSync(path.join(shotDir(shot), `${dir}${PARTIAL}`))) dir = `g${++n}-${k.key.slice(0, 8)}`;
  // (a scratch folder no other run was ever given: the program of a make that was ended may still be running,
  // and writing its frames into the folder that make gave it)
  const stage = path.join(CACHE, shot, `${dir}.${process.pid}-${Math.random().toString(36).slice(2, 8)}`);
  const raw = path.join(stage, 'raw'), pub = path.join(stage, 'pub');
  // (a recipe with two tiers keeps what its looks saw whole: a final's across makes, a draft's within this one)
  const store = final ? path.join(CACHE, shot, storeName(k.key)) : job.tier === 'draft' ? path.join(stage, 'kept') : null;
  const progress = tracker(shot, a.token, job.tier, r.frames, k.source, a.base === undefined ? undefined : sha(a.base));
  // (the frames there are so far: those kept, and those of the run going on)
  let counting: string[] = [raw], owner = 0;
  const count = () => counting.reduce((s, d) => { try { return s + readdirSync(d).filter((f) => FRAME.test(f)).length; } catch { return s; } }, 0);
  // What the looks at the run going on saw. `base`: the recipe's and inputs' stamps taken before the hash that gave
  // this key, or found since with the same key; while a look finds them so, nothing was written to them since.
  // `prev`: the run's files at the last look that found them so. `rec`: what may be kept of the run, its record
  // (run-<id>.json, beside its folder: the folder is the program's).
  let base = a.base ?? '', lookAt = Date.now() + 10_000, troubled = 0;
  let runDir = '', id = '', first = 1, last = r.frames, prev: Map<string, string> | null = null, rec = new Map<string, string>(), restart: string | null = null;
  const writeRec = () => writeAtomic(path.join(store!, `run-${id}.json`), JSON.stringify({ at: Date.now(), files: Object.fromEntries(rec) }));
  /** The recipe and inputs whose stamps differ between two looks, as project paths. */
  const touched = (x: string, y: string) => {
    const split = (t: string) => { const l = t.split('\n'), m = new Map<string, string>(); for (let i = 0; i + 2 < l.length; i += 3) m.set(l[i]!, `${l[i + 1]}:${l[i + 2]}`); return m; };
    const p = split(x), q = split(y);
    return [...new Set([...p.keys(), ...q.keys()])].filter((g) => p.get(g) !== q.get(g)).map(rel).join(', ');
  };
  const changed = (why: string[], done: number, ended: boolean) => `${shot}: its recipe or inputs changed while it was being made (${why.join('; ')}), at ${done} of ${r.frames} frames: ${ended ? 'its program was ended and ' : ''}nothing was published; make it again${final ? ' (the frames of this final made before the change are kept, should these inputs come back)' : ''}`;
  const written = (paths: string) => `${shot}: its recipe or inputs were written while it was being made (${paths}), their bytes as they were`;
  const tick = async (pid: number) => {
    const done = count();
    progress.update(done);
    // (a recipe without tiers is looked at once its program is done, as it always was)
    if (!job.tier) return null;
    if (pid && pid !== owner) {
      owner = pid;
      if (final) try { writeFileSync(path.join(store!, 'owner.json'), JSON.stringify({ make: process.pid, program: pid, started: startOf(pid) })); } catch {}
    }
    if (Date.now() < lookAt) return null;
    lookAt = Date.now() + 10_000;
    // (the run's files first, then the inputs: a file a look listed before it found them as `base` was written from
    // them, and whole then if the next look finds it as it was, whatever that look finds of the inputs)
    // (a look that can't list the run or write its record keeps nothing new: the record of the look before stands)
    let cur: Map<string, string> | null = null;
    try { cur = listRun(runDir); if (settle(rec, prev, cur, first, last, r.frames)) writeRec(); } catch { cur = null; }
    let why: string[] = [];
    try {
      const now = stamps(recipe(shot));
      if (now === base) { troubled = 0; if (cur) prev = cur; return null; }
      const again = await keyOf(recipe(shot), scale, job.tier);
      troubled = 0;
      if (again.key === k.key) {
        // (written, its bytes as they were: what the program drew since the last look may show what they held
        // meanwhile, so the run ends and the rest is drawn again; this is said only if the program doesn't end)
        restart = now;
        return `${written(touched(base, now))}, and its program didn't end when asked: nothing was published; make it again${final ? ' (the frames seen whole are kept)' : ''}`;
      }
      why = whyStale({ inputs: k.files, what: k.what }, again, true);
    } catch (e) {
      // (a recipe being written, a file named in it gone: looked at again in 2 s, and a third time ends the run)
      if (!(e instanceof Fail) || ++troubled < 3) { lookAt = Date.now() + 2000; return null; }
      why = [(e as Error).message];
    }
    return changed(why, done, true);
  };
  // (the frames this make took into a final's store, which a change its looks couldn't see takes out again)
  const madeHere = new Set<number>();
  try {
    let out: Awaited<ReturnType<typeof render>> & { raw: string };
    if (store) {
      if (final) {
        // (a program that a make of this final which died left running is ended before a frame is read: one that
        // won't end stops this make, the frames left as they are)
        const left = await endOrphan(store);
        if (left) fail(`${shot}: process ${left}, the program of a make of this final that was ended, is still running and didn't end when asked (another user's, or one this session may not end): end it by hand, then bun scripts/shot.ts make --final --scale ${scale} ${shot} again; the frames kept so far are left as they are`);
      }
      mkdirSync(store, { recursive: true });
      // (what its frames are, for status and for a make that resumes it at its scale)
      if (final) writeFileSync(path.join(store, 'store.json'), JSON.stringify({ scale, source: k.source, frames: r.frames, fps: r.fps, size: r.size } satisfies Store) + '\n');
      let have = gather(store, r.frames);
      const done = path.join(store, 'frames');
      counting = [done];
      if (have.size) log(`  ${shot}: ${have.size} of its ${r.frames} frames ${have.size === 1 ? 'is' : 'are'} kept from a make of this final that was ended: rendering the other ${r.frames - have.size}`);
      let seconds = 0, alpha = false, idle = 0, runs = have.size ? 1 : 0;
      // (what the last run of this make that ended well wrote for the whole shot: a version is published only after
      // one, so a program that failed, or a make ended before its program was done, never stands for one)
      let ended: Set<string> | null = null;
      const ofShot = (g: string) => { const q = frameOf(g); return q === null || q < 1 || q > r.frames; };
      let retried = false, lenient = false, whole: { ext: string; other: string[]; rows: Awaited<ReturnType<typeof probeFrames>> };
      for (;;) {
        for (let todo = missing(have, r.frames); todo.length || !ended; todo = missing(have, r.frames)) {
          if (!todo.length) log(`  ${shot}: its ${r.frames} frames are kept, but no run of its program has ended well since they were made: frame ${r.frames} is made again, for what its program writes for the whole shot`);
          [first, last] = todo[0] ?? [r.frames, r.frames];
          id = `${process.pid}-${Math.random().toString(36).slice(2, 8)}`;
          runDir = path.join(store, `run-${id}`);
          const before = have.size;
          counting = [done, runDir];
          prev = null; rec = new Map(); restart = null; runs++;
          let got: Awaited<ReturnType<typeof render>> | null = null;
          const began = Date.now();
          // (a run ended for an input written with its bytes as they were goes on below, once its program is gone)
          try { got = await render(r, job, first, last, runDir, path.join(store, `tmp-${id}`), tick); }
          catch (e) {
            // (a run its program ended with an error, or whose output this script refused, keeps none of its frames and
            // ends the make, a restart due or not: a program can write a frame, then reject it; one the make ended, or a
            // make that was ended, keeps what its looks saw)
            if (e instanceof RunFailed) { rmSync(path.join(store, `run-${id}.json`), { force: true }); discard(runDir); discard(path.join(store, `tmp-${id}`)); throw e; }
            if (restart === null || running(owner)) throw e;
          }
          // (every run counts in the time the make took, one whose frames are drawn again too)
          seconds += got?.seconds ?? (Date.now() - began) / 1000;
          if (got) {
            // (the look once its program is done: all it wrote counts while the inputs are still as `base`)
            const cur = listRun(runDir);
            let now = '';
            for (let i = 0; ; i++) {
              try { now = stamps(recipe(shot)); break; }
              catch (e) { if (!(e instanceof Fail)) throw e; if (i >= 2) fail(changed([e.message], count(), false)); await Bun.sleep(2000); }
            }
            // (the program done and the inputs as `base`: what it left is what counts, a file it renamed or removed
            // since a look saw it included)
            if (now === base) { rec.clear(); settle(rec, cur, cur, first, last, r.frames, true); writeRec(); alpha ||= got.alpha; ended = new Set([...cur.keys()].filter(ofShot)); }
            else {
              if (settle(rec, prev, cur, first, last, r.frames)) writeRec();
              let again: Key | null = null;
              try { again = await keyOf(recipe(shot), scale, job.tier ?? undefined); }
              catch (e) { if (!(e instanceof Fail)) throw e; fail(changed([e.message], count(), false)); }
              if (again!.key !== k.key) fail(changed(whyStale({ inputs: k.files, what: k.what }, again!, true), count(), false));
              restart = now;
            }
          }
          for (const g of rec.keys()) { const q = frameOf(g); if (q !== null && q >= 1 && q <= r.frames) madeHere.add(q); }
          take(store, id);
          have = gather(store, r.frames);
          if (restart !== null) {
            const left = r.frames - have.size;
            log(`  ${written(touched(base, restart))}: ${got ? 'what its program wrote after the look before is left out' : 'its program was ended'}${left ? `, and the ${plural(left, 'frame')} not seen whole before then ${left === 1 ? 'is' : 'are'} made again` : ', every frame seen whole before then'}`);
            base = restart;
            progress.saw(sha(base));
          }
          if (have.size > before) idle = 0;
          else if (++idle >= 3) fail(`${shot}: three runs in a row kept no frame, ${restart !== null ? `its recipe or inputs written each time, their bytes as they were (${touched(a.base ?? '', base)}): a program writes its scratch to {tmp}, never to its recipe folder` : `their frames couldn't be moved into ${rel(done)}/ (open in another program?)`}; nothing was published${final ? ' (the frames seen whole are kept for the next make --final)' : ''}`);
        }
        counting = [done];
        // (the files for the whole shot are those the run that ended well left: one an earlier run wrote and this one
        // didn't, a file it removed when done say, goes)
        for (const g of listRun(done).keys()) if (ofShot(g) && !ended!.has(g)) rmSync(path.join(done, g), { force: true });
        // (every frame of the shot, those kept included, checked as one run's: numbered 1..frames, one kind, the size
        // asked for, and no error from ffprobe, which a frame cut short can pass with. A frame that fails on its own
        // goes with its own files and is made again, once; when every frame fails alone, all go: every make of this
        // tier would fail on them; when none does, the sequence is read once more minding only what fails, then kept)
        try {
          const { ext, other } = framesWritten(done, 1, r.frames);
          const rows = await probeFrames(done, ext, 1, r.frames, r.fps, !lenient);
          const wrong = rows.findIndex((x) => x.w !== job.pixels[0] || x.h !== job.pixels[1]);
          if (wrong >= 0) fail(`frame ${String(1 + wrong).padStart(6, '0')}.${ext} is ${rows[wrong]!.w}x${rows[wrong]!.h}, not the ${job.pixels.join('x')} asked for`);
          whole = { ext, other, rows };
        } catch (e) {
          if (!(e instanceof Fail)) throw e;
          const bad = await badFrames(done, r.frames, job.pixels);
          if (!bad.length) {
            if (!lenient) { lenient = true; continue; }
            return fail(final ? `${shot}: the frames kept for this final each read whole, but not as one shot (${e.message}): they are kept in ${rel(store)}/ for the next make; delete that folder to render them all again` : `${shot}: the frames of this draft each read whole, but not as one shot (${e.message}): make it again`);
          }
          if (bad.length === r.frames) {
            discard(done);
            return fail(`${shot}: the frames kept for this ${job.tier} don't make a whole shot (${e.message}): they were removed; make it again`);
          }
          for (const g of listRun(done).keys()) { const q = frameOf(g); if (q !== null && bad.includes(q)) rmSync(path.join(done, g), { force: true }); }
          const which = `${bad.length === 1 ? 'frame' : 'frames'} ${bad.join(', ')}`;
          if (retried) return fail(`${shot}: ${which} of this ${job.tier} again didn't read as whole (${e.message}): removed with ${bad.length === 1 ? 'its' : 'their'} own files${final ? ', the other frames kept' : ''}; make it again`);
          retried = true;
          log(`  ${shot}: ${which} of this ${job.tier} didn't read as whole (${e.message}): removed with ${bad.length === 1 ? 'its' : 'their'} own files and made again`);
          have = gather(store, r.frames);
          continue;
        }
        break;
      }
      // (a file named for no frame is the whole shot's: in a version made in more than one run, the last run's that ended well)
      const shotFiles = whole.other.filter((g) => { const q = frameOf(g); return q === null || q < 1 || q > r.frames; });
      if (runs > 1 && shotFiles.length) log(`  ${shot}: this ${job.tier} was made in more than one run, so ${shotFiles.join(', ')}, named for no frame, ${shotFiles.length > 1 ? 'are' : 'is'} the last run's that ended well: a run asked for some of the frames writes such a file for the whole shot, all ${r.frames} frames (references/contract.md)`);
      out = { ext: whole.ext, other: whole.other, alpha: alpha || whole.rows.some((x) => /rgba|bgra|argb|abgr|gbrap|yuva|^ya/.test(x.fmt)), seconds, raw: done };
    } else {
      out = { ...(await render(r, job, 1, r.frames, raw, path.join(stage, 'tmp'), tick)), raw };
    }
    progress.update(r.frames, 'encoding');
    if (out.alpha) log(`  ${shot}: the frames have an alpha channel, which a shot drops (it is opaque): a transparent layer goes in as images (references/contract.md, "Images and footage")`);
    const [w, h] = job.pixels;
    const hashes = await pixelHashes(out.raw, out.ext, 1, r.frames, w, h);
    // (a draft no bigger than a proxy is its own: no proxy/, and the preview reads full/)
    const proxied = job.tier !== 'draft' || hasProxy(job.pixels, r.size);
    mkdirSync(path.join(pub, 'full'), { recursive: true });
    if (proxied) mkdirSync(path.join(pub, 'proxy'), { recursive: true });
    const input = ['-f', 'image2', '-framerate', String(r.fps), '-start_number', '1', '-i', path.join(out.raw, `%06d.${out.ext}`), '-frames:v', String(r.frames)];
    const [pw, ph] = proxySize(r.size);
    for (const [args, what] of [
      [[...input, '-pix_fmt', 'yuvj444p', '-q:v', String(r.quality), path.join(pub, 'full', '%06d.jpg')], 'full frames'],
      ...(proxied ? [[[...input, '-vf', `scale=${pw}:${ph}:flags=lanczos`, '-q:v', '4', path.join(pub, 'proxy', '%06d.jpg')], 'proxies']] : []),
    ] as [string[], string][]) {
      const e = await run(['ffmpeg', '-v', 'error', '-y', ...args], { quiet: true });
      if (e.code !== 0) fail(`${shot}: ffmpeg couldn't encode the ${what}: ${tail(e.err)}`);
    }
    const step = Math.max(1, Math.floor(r.frames / 12)), shown = Math.min(12, Math.ceil(r.frames / step)), cols = Math.min(4, shown), rows = Math.ceil(shown / cols);
    const c = await run(['ffmpeg', '-v', 'error', '-y', '-i', path.join(pub, 'full', '%06d.jpg'), '-vf', `select='not(mod(n,${step}))',scale=320:-2,tile=${cols}x${rows}`, '-frames:v', '1', '-q:v', '4', path.join(pub, 'contact.jpg')], { quiet: true });
    if (c.code !== 0) { rmSync(path.join(pub, 'contact.jpg'), { force: true }); log(`  ${shot}: no contact sheet (ffmpeg: ${tail(c.err)})`); }
    for (const f of out.other) {
      const from = path.join(out.raw, f);
      mkdirSync(path.dirname(path.join(pub, f)), { recursive: true });
      // (a link is published as the file it leads to, found first: a copy of the link itself would be a link)
      copyFileSync(lstatSync(from).isSymbolicLink() ? realpathSync(from) : from, path.join(pub, f));
    }
    // (the recipe and the inputs again, read afresh: a change while the program ran would publish frames of another one)
    const now = recipe(shot), again = await keyOf(now, scale, job.tier ?? undefined);
    if (again.key !== k.key) {
      // (a final whose inputs changed with their sizes and times as the looks last found them: which frames show the
      // change can't be told, so those this make drew go, with the files for the whole shot; frames of earlier makes
      // stay, drawn before it began from the inputs its key names)
      let unseen = false;
      try { unseen = !!(final && store) && stamps(now) === base; } catch {}
      if (unseen) {
        const done = path.join(store!, 'frames');
        for (const g of listRun(done).keys()) { const q = frameOf(g); if (q === null || q < 1 || q > r.frames || madeHere.has(q)) rmSync(path.join(done, g), { force: true }); }
      }
      fail(`${shot}: its recipe or inputs changed while it was being made (${whyStale({ inputs: k.files, what: k.what }, again, true).join('; ')}): nothing was published${unseen ? `, and the ${plural(madeHere.size, 'frame')} this make drew ${madeHere.size === 1 ? 'was' : 'were'} removed (the change kept the files' sizes and times, so which frames show it can't be told)` : ''}; make it again (a program writes its scratch files to {tmp}, never to its recipe folder)`);
    }
    const record: Made = {
      'shot.ts': PROTOCOL, shot, key: k.key, dir, previous: current, frames: r.frames, fps: r.fps, size: r.size, scale, pixels: [w, h], hashes,
      inputs: k.files, what: k.what, other: out.other, at: new Date().toISOString(), seconds: Math.round(out.seconds * 10) / 10,
      ...(job.tier ? { tier: job.tier, source: k.source } : {}), ...(proxied ? {} : { proxy: false as const }),
    };
    writeFileSync(path.join(pub, 'made.json'), JSON.stringify(record, null, 1) + '\n');
    // publish: the version's folder whole, under a name nothing has used, then the manifest that names it
    const folder = shotDir(shot), dest = path.join(folder, dir);
    mkdirSync(folder, { recursive: true });
    try { renameRetry(pub, dest); }
    catch {
      // (another volume, or a folder that won't move: copied in under a name nothing reads, then renamed. Its
      // record goes in first, so a copy cut short is known as this script's; one that fails here, a full disk
      // or a rename refused, is removed here, or it would keep the space its own retry needs. Only a folder
      // this run made is removed: one that appeared under the name while the program ran is somebody else's.
      // Its record goes last, as in any removal, so one stopped halfway is finished by the next make or clean)
      const part = path.join(folder, `${dir}${PARTIAL}`);
      let created = false;
      try {
        mkdirSync(part);
        created = true;
        cpSync(path.join(pub, 'made.json'), path.join(part, 'made.json'));
        cpSync(pub, part, { recursive: true });
        renameRetry(part, dest);
      } catch (e) {
        let kept = '';
        if (created) try { removeOwned(part); } catch { kept = `; footage/${shot}/${dir}${PARTIAL}/ couldn't be removed: the next make or clean removes it`; }
        fail(`${shot}: its new version couldn't be put in footage/${shot}/ (${(e as Error).message}); the shot is as it was${kept}`);
      }
    }
    try { writeAtomic(path.join(folder, 'manifest.json'), JSON.stringify(manifestFor(now, record), null, 1) + '\n'); }
    catch (e) {
      rmSync(dest, { recursive: true, force: true });
      fail(`${shot}: footage/${shot}/manifest.json couldn't be replaced (${(e as Error).message}: open in another program?); the shot is as it was`);
    }
    if (store) discard(store);
    log(`  ${shot}: made ${dir}: ${r.frames} frames at ${w}x${h}${job.tier ? ` (${job.tier === 'draft' ? 'its draft' : 'final'})` : ''} in ${record.seconds} s (footage/${shot}/${dir}/, contact.jpg there to look at)${out.other.length ? `; with ${out.other.join(', ')}` : ''}`);
    // (the version before stays, for a render that opened it before this one was published; older ones go)
    const pruned = prune(shot, [dir, current]);
    if (pruned.left.length) log(`  ${shot}: published; ${pruned.left.join(', ')} couldn't be removed yet (open in another program?): the next make or clean removes it`);
    log(reloads() ? '  a running preview reloads at its moment' : '  reload the preview to see it (this project\'s vite.config.ts doesn\'t reload it on a new shot)');
  } finally {
    discard(stage);
    tidy(shot);
    progress.end();
  }
}

/** Each frame's decoded pixels (RGB, 8 bits), for check's tolerance. */
async function pixelData(out: string, ext: string, first: number, count: number, w: number, h: number) {
  const r = Bun.spawn(['ffmpeg', '-v', 'error', '-f', 'image2', '-start_number', String(first), '-i', path.join(out, `%06d.${ext}`),
    '-frames:v', String(count), '-f', 'rawvideo', '-pix_fmt', 'rgb24', 'pipe:1'], { stdout: 'pipe', stderr: 'pipe', stdin: 'ignore' });
  const [data, err, code] = await Promise.all([new Response(r.stdout as ReadableStream).bytes(), new Response(r.stderr as ReadableStream).text(), r.exited]);
  const size = w * h * 3;
  if (code !== 0 || data.length !== size * count) fail(`ffmpeg couldn't decode the frames in ${out}: ${tail(err) || `${Math.floor(data.length / size)} of ${count}`}`);
  return Array.from({ length: count }, (_, i) => data.subarray(i * size, (i + 1) * size));
}
/**
 * How frame k of a run (`out`) differs from the shot as published, whose frames are kept as JPEG only, the frame put
 * through the same JPEG: `block`, how far apart its pixels are on average over 16x16 pixels, in the channel and
 * cell where most, where the JPEG's rounding and a renderer's noise stay small and a change of colour or light, faint
 * but broad, or a detail moved inside a cell stands out (on the kit's example at 1080p, its draft and its final: the
 * same frame 1.5 at most, a glow 2% brighter 3 to 3.5, 4% brighter 4 and more); `over`, the share of pixels apart by
 * more than `edge` (a thin detail moved, bright against what it covers; the JPEG's own outliers stay under it).
 */
async function fromShot(out: string, ext: string, k: number, published: string, quality: number, jpg: string, edge: number, width: number) {
  const e = await run(['ffmpeg', '-v', 'error', '-y', '-f', 'image2', '-start_number', String(k), '-i', path.join(out, `%06d.${ext}`), '-frames:v', '1', '-pix_fmt', 'yuvj444p', '-q:v', String(quality), jpg], { quiet: true });
  if (e.code !== 0) fail(`ffmpeg couldn't encode frame ${k} of ${out}: ${tail(e.err)}`);
  const pixels = async (f: string) => {
    const p = Bun.spawn(['ffmpeg', '-v', 'error', '-i', f, '-f', 'rawvideo', '-pix_fmt', 'rgb24', 'pipe:1'], { stdout: 'pipe', stderr: 'pipe', stdin: 'ignore' });
    const [data] = await Promise.all([new Response(p.stdout as ReadableStream).bytes(), p.exited]);
    return data;
  };
  const [a, b] = await Promise.all([pixels(jpg), pixels(published)]);
  if (!a.length || a.length !== b.length || a.length % (width * 3)) fail(`couldn't compare frame ${k} with ${rel(published)}, the shot as published`);
  return { block: cellsApart(a, b, width), over: differ(a, b, edge).share };
}
/**
 * The largest mean of how far two frames' pixels are apart, |a - b|, over a cell of 16x16 pixels, in any channel.
 * Pixels apart either way add up, so a detail moved inside its cell shows. Every cell is whole: where a side isn't a
 * multiple of 16, its last cell is its last 16 pixels, overlapping the one before (a strip of a few pixels, its
 * own cell, would stand for the JPEG's rounding alone).
 */
function cellsApart(a: Uint8Array, b: Uint8Array, w: number, n = 16) {
  const h = a.length / 3 / w;
  const starts = (size: number) => { const s: number[] = []; for (let x = 0; x + n <= size; x += n) s.push(x); if (size % n) s.push(Math.max(0, size - n)); return s; };
  let max = 0;
  for (const y0 of starts(h)) for (const x0 of starts(w)) {
    const y1 = Math.min(h, y0 + n), x1 = Math.min(w, x0 + n), count = (y1 - y0) * (x1 - x0);
    for (let c = 0; c < 3; c++) {
      let sum = 0;
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * w + x) * 3 + c; sum += Math.abs(a[i]! - b[i]!); }
      max = Math.max(max, sum / count);
    }
  }
  return max;
}
/** The share of pixels that may differ from the shot as published by more than check's edge: the JPEG's rare outliers, no detail. */
const THIN = 0.0001;
/** How two frames differ: the largest channel difference, and the share of pixels that differ by more than `above` (at all, by default). */
function differ(a: Uint8Array, b: Uint8Array, above = 0) {
  let max = 0, n = 0;
  for (let i = 0; i < a.length; i += 3) {
    const d = Math.max(Math.abs(a[i]! - b[i]!), Math.abs(a[i + 1]! - b[i + 1]!), Math.abs(a[i + 2]! - b[i + 2]!));
    if (d > max) max = d;
    if (d > above) n++;
  }
  return { max, share: n / (a.length / 3) };
}

async function check(shot: string, n: number) {
  const unlock = lock(shot);
  const dir = path.join(CACHE, shot, `check-${Date.now()}`);
  const bad: string[] = [];
  let count = 0, tol: Recipe['tolerance'] = null, apart = 0, thin = 0, edge = 0, worst = { max: 0, share: 0 };
  try {
    const st = await stateOf(shot);
    if (st.kind !== 'current') return fail(st.kind === 'stale' ? `${shot} is stale (${st.why.join('; ')}): make it first, then check it` : `${shot} has no frames made by this script to check: bun scripts/shot.ts make ${shot}`);
    const m = st.made, r = recipe(shot), N = m.frames;
    // (the version on screen, as it was made: its tier, and the scale a draft's fraction or a final's)
    const tier: Tier | null = r.draft === null ? null : m.tier === 'draft' ? 'draft' : 'final';
    const job: Job = { tier, scale: tier === 'draft' ? r.draft! : m.scale, pixels: m.pixels, source: sourceOfMade(m) };
    // (no difference allowed is the exact comparison a recipe without a tolerance gets)
    tol = r.tolerance && r.tolerance.max > 0 ? r.tolerance : null;
    // (pixel by pixel against the shot as published: the tolerance plus what the JPEG moves, more at a lower quality)
    if (tol) edge = tol.max + 8 * r.quality;
    // single frames spread over the shot, the last first, each in a run of its own, then two neighbours in one run started mid-shot
    const c = Math.max(1, Math.min(n, N));
    const singles = [...new Set(Array.from({ length: c }, (_, i) => (c <= 1 ? 1 : 1 + Math.round((i * (N - 1)) / (c - 1)))))].reverse();
    let i = 0;
    const again = async (a: number, b: number) => {
      const out = path.join(dir, `${a}-${b}${tol ? `-${i++}` : ''}`);
      const got = await render(r, job, a, b, out, path.join(dir, `tmp-${a}-${b}${tol ? `-${i}` : ''}`));
      count += b - a + 1;
      return { out, ext: got.ext };
    };
    if (!tol) {
      const pairAt = Math.max(1, Math.min(N - 1, Math.floor(N / 2) + 1));
      const calls: [number, number][] = [...singles.map((k) => [k, k] as [number, number]), ...(N > 1 ? [[pairAt, pairAt + 1] as [number, number]] : [])];
      for (const [a, b] of calls) {
        const { out, ext } = await again(a, b);
        const hashes = await pixelHashes(out, ext, a, b - a + 1, m.pixels[0], m.pixels[1]);
        hashes.forEach((h, j) => { if (h !== m.hashes[a - 1 + j]) bad.push(`frame ${a + j} (from a run of ${a}..${b})`); });
      }
    } else {
      // (a renderer whose runs differ by rounding: each sampled frame rendered alone and inside a short run, the two
      // compared within the tolerance; and the one rendered alone against the shot as published (fromShot))
      for (const k of singles) {
        const [a, b] = N === 1 ? [1, 1] : k === 1 ? [1, 2] : [k - 1, k];
        const x = await again(k, k), y = await again(a, b);
        const [px] = await pixelData(x.out, x.ext, k, 1, m.pixels[0], m.pixels[1]);
        const py = await pixelData(y.out, y.ext, a, b - a + 1, m.pixels[0], m.pixels[1]);
        const d = differ(px!, py[k - a]!);
        worst = { max: Math.max(worst.max, d.max), share: Math.max(worst.share, d.share) };
        if (d.max > tol.max || d.share > tol.share) bad.push(`frame ${k} (alone, and in a run of ${a}..${b}: by up to ${d.max} on ${(d.share * 100).toFixed(3)}% of the pixels)`);
        const s = await fromShot(x.out, x.ext, k, path.join(shotDir(shot), m.dir, 'full', `${String(k).padStart(6, '0')}.jpg`), r.quality, path.join(dir, `shot-${k}.jpg`), edge, m.pixels[0]);
        apart = Math.max(apart, s.block);
        thin = Math.max(thin, s.over);
        if (s.block > tol.max + 1) bad.push(`frame ${k} (alone, and the shot as published: by ${s.block.toFixed(1)} on average over 16x16 pixels)`);
        else if (s.over > THIN) bad.push(`frame ${k} (alone, and the shot as published: by more than ${edge} on ${(s.over * 100).toFixed(3)}% of the pixels)`);
      }
    }
  } finally { unlock(); }
  if (bad.length) {
    log(tol
      ? `check ${shot}: ${bad.length} of the ${count} frames rendered again differ by more than the recipe's tolerance allows (${tol.max} at most, on ${(tol.share * 100).toFixed(3)}% of the pixels; from the shot as published, ${tol.max + 1} on average over 16x16 pixels, and ${edge} on ${(THIN * 100).toFixed(3)}% of the pixels): ${bad.join(', ')}.`
      : `check ${shot}: ${bad.length} of the ${count} frames rendered again differ from the shot: ${bad.join(', ')}.`);
    log(`  A frame depends on more than its time: on what the program drew before it in the same run (state carried from frame to frame),`);
    log(`  on something that isn't an input (the clock, unseeded randomness, a file outside "inputs"), or on the GPU's rounding${tol ? ' (past the tolerance)' : ''}.`);
    log(`  The frames rendered again are in ${rel(dir)}/ to compare.`);
    process.exitCode = 1;
  } else {
    discard(dir);
    tidy(shot);
    log(tol
      ? `check ${shot}: the ${count} frames rendered again, each alone and inside a run, agree within the recipe's tolerance (by up to ${worst.max}, on ${(worst.share * 100).toFixed(3)}% of the pixels at most), and with the shot as published (by up to ${apart.toFixed(1)} on average over 16x16 pixels, by more than ${edge} on ${(thin * 100).toFixed(3)}% of the pixels) (a sample: a frame not rendered again isn't checked)`
      : `check ${shot}: the ${count} frames rendered again, alone and from the middle, agree with the shot pixel for pixel (a sample: a frame not rendered again isn't checked)`);
  }
}

/**
 * One frame of the shot at `t` seconds into it, as a PNG under out/: at its draft, or its final (or as a shot without
 * tiers is made) at the scale given, or the one a make of it would use.
 */
async function frame(shot: string, t: number, final: boolean, scaleOpt?: number) {
  const unlock = lock(shot);
  const dir = path.join(CACHE, shot, `frame-${Date.now()}`), t0 = Date.now();
  try {
    const r = recipe(shot);
    const tier: Tier | null = r.draft === null ? null : final ? 'final' : 'draft';
    if (tier === 'draft' && scaleOpt !== undefined) fail(`${shot}: a shot's draft is never scaled: --scale goes with --final (bun scripts/shot.ts frame ${shot} --t ${t} --final --scale ${scaleOpt})`);
    const k = Math.min(r.frames, Math.max(1, Math.floor(t * r.fps + 1e-6) + 1));
    const files = await hashInputs(r), source = keyFrom(r, files, 1, tier ?? undefined).source;
    const scale = tier === 'draft' ? 1 : scaleFor(shot, r, tier, files, scaleOpt);
    const job = jobOf(r, source, tier, scale);
    const got = await render(r, job, k, k, path.join(dir, 'raw'), path.join(dir, 'tmp'));
    const folder = path.join(PROJECT, 'out', 'shot-frames', shot);
    mkdirSync(folder, { recursive: true });
    const file = path.join(folder, `${shot}-${+((k - 1) / r.fps).toFixed(3)}s${tier ? `-${tier}` : ''}${job.tier !== 'draft' && scale > 1 ? `-${scale}x` : ''}.png`);
    const e = await run(['ffmpeg', '-v', 'error', '-y', '-f', 'image2', '-start_number', String(k), '-i', path.join(dir, 'raw', `%06d.${got.ext}`), '-frames:v', '1', file], { quiet: true });
    if (e.code !== 0) fail(`${shot}: ffmpeg couldn't write ${rel(file)}: ${tail(e.err)}`);
    const secs = (Date.now() - t0) / 1000;
    log(`${shot}: frame ${k} of ${r.frames}, ${+((k - 1) / r.fps).toFixed(3)} s into the shot, at ${job.pixels.join('x')}${tier === 'draft' ? ": its draft's size and samples (--final: the final's)" : tier === 'final' ? ', final' : ''}, in ${secs.toFixed(1)} s with the program's start (a make of its ${r.frames} frames: an estimate of ${r.frames} times that, from this one frame); nothing published`);
    log(file);
  } finally {
    discard(dir);
    tidy(shot);
    unlock();
  }
}

async function status(shots: string[]) {
  hashed = new Map();
  if (!shots.length) { log('no shots: a shot made by a program has its recipe in shots/<shot>/shot.json (bun scripts/shot.ts --help)'); return; }
  for (const s of shots) {
    const st = await stateOf(s);
    const at = (m: Made) => `${m.dir}, ${m.tier === 'draft' ? 'its draft, ' : m.tier === 'final' ? 'final, ' : ''}${m.frames} frames at ${m.pixels.join('x')}${m.scale > 1 ? ` (scale ${m.scale})` : ''}, made ${m.at.replace('T', ' ').slice(0, 16)}`;
    if (st.kind === 'current') log(`${s}: current (${at(st.made)})${st.made.tier === 'draft' ? `: a draft, so bun scripts/shot.ts make --final ${s} before the final render` : ''}`);
    else if (st.kind === 'stale') log(`${s}: stale: ${st.why.join('; ')}${st.made ? ` (playing ${at(st.made)})` : ''}`);
    else if (st.kind === 'unmade') log(`${s}: not made yet (bun scripts/shot.ts make ${s})`);
    else if (st.kind === 'orphan') log(`${s}: plays as made (${at(st.made)}); its recipe, shots/${s}/shot.json, isn't here, so it can't be made again here`);
    else log(`${s}: footage this script didn't make (a capture or cut footage): left as it is`);
    // (a make going on: only while the process that holds the lock runs, and its progress there is that make's; a
    // check, a frame or a clean holds the lock with none, and a make has none before it renders: nothing said)
    const owner = lockOwner(path.join(CACHE, `${s}.lock`));
    if (held(owner)) {
      const p = progressOf(s, owner);
      if (p) log(`${s}: being made by process ${owner!.pid} (${p.tier ? `${p.tier}, ` : ''}${p.phase}${p.phase === 'preparing' ? '' : `, ${p.done}/${p.total} frames`}, since ${p.startedAt.replace('T', ' ').slice(0, 16)})`);
    } else {
      // (a final whose make was ended: its frames wait for the next make of it, at its scale, while the recipe is as
      // it was; those no make of the recipe as it is uses wait for a clean or the next final)
      const kept = stores(s), now = kept.length ? await asItIs(s) : null;
      for (const st of kept) {
        const frames = new Set<string>();
        try { for (const f of readdirSync(path.join(st.dir, 'frames'))) if (FRAME.test(f)) frames.add(f.slice(0, 6)); } catch {}
        // (and the frames its runs' records name, which a make of it takes first)
        try {
          for (const x of readdirSync(st.dir).filter((x) => /^run-.+\.json$/.test(x)))
            try { for (const f of Object.keys(JSON.parse(readFileSync(path.join(st.dir, x), 'utf8')).files ?? {})) if (FRAME.test(f)) frames.add(f.slice(0, 6)); } catch {}
        } catch {}
        if (!frames.size || typeof now === 'string') continue;
        if (now && resumable(st, now.r, now.files)) log(`${s}: a make of a final at scale ${st.scale} was ended with ${plural(frames.size, 'frame')} made: bun scripts/shot.ts make --final --scale ${st.scale} ${s} renders only the rest while its inputs are as they were then`);
        else log(`${s}: ${plural(frames.size, 'frame')} kept from a final of other inputs, or another length, rate, size or quality, whose make was ended (${rel(st.dir)}/): no make of the recipe as it is uses them; bun scripts/shot.ts clean ${s} removes them, as its next final does`);
      }
    }
  }
}

/**
 * The recipe as it is and its inputs' hashes (none for a recipe without tiers: it keeps no final's frames), null
 * without a recipe, or why it can't be read.
 */
async function asItIs(shot: string): Promise<{ r: Recipe; files: [string, string][] } | string | null> {
  if (!hasRecipe(shot)) return null;
  try { const r = recipe(shot); return { r, files: r.draft === null ? [] : await hashInputs(r) }; }
  catch (e) { if (e instanceof Fail) return e.message; throw e; }
}

async function clean(shot: string) {
  const unlock = lock(shot);
  try {
    // (the frames kept from ended finals: those no make of the recipe as it is resumes go, and a recipe that can't
    // be read keeps them all)
    if (stores(shot).length) {
      const now = await asItIs(shot);
      if (typeof now === 'string') log(`  ${shot}: kept the frames of its ended finals: its recipe can't be read (${now})`);
      else {
        await sweepStores(shot, now?.r ?? null, now?.files ?? null);
        for (const x of stores(shot)) if (now && resumable(x, now.r, now.files))
          log(`  ${shot}: kept ${rel(x.dir)}/, the frames of an ended final of this recipe, for bun scripts/shot.ts make --final --scale ${x.scale} ${shot} (removing that folder gives their space back)`);
      }
    }
    const man = manifestOf(shot);
    // (footage with a manifest that isn't this script's is left as it is. With no manifest yet, nothing says
    // which version is current: every version stays, and only copies cut short go, a first make's that died)
    if (man && !ours(man)) { log(`  ${shot}: no versions made by this script`); return; }
    const { removed, left } = man ? prune(shot, [man.dir], false) : reclaim(shot);
    if (!man && !removed.length && !left.length) { log(`  ${shot}: no versions made by this script`); return; }
    log(`  ${shot}: ${removed.length ? `removed ${removed.join(', ')}` : 'no other version of its own to remove'}${left.length ? `; couldn't remove ${left.join(', ')} (open in another program?)` : ''}`);
    if (left.length) process.exitCode = 1;
  } finally { unlock(); }
}

try {
  if (!MODES.includes(mode)) fail(`unknown mode ${mode}: ${MODES.join(', ')} (bun scripts/shot.ts --help)`);
  for (const s of names) if (!NAME.test(s)) fail(`${s}: a shot's name is a folder name (letters, digits, . _ -)`);
  const scale = opts.has('scale') ? Number(opts.get('scale')) : undefined;
  if (scale !== undefined && !(Number.isInteger(scale) && scale >= 1 && scale <= 4)) fail(`--scale ${opts.get('scale')}: a whole number from 1 to 4`);
  const final = opts.has('final'), unreviewed = opts.has('unreviewed');
  if (final && mode !== 'make' && mode !== 'frame') fail('--final is for make (the final of a shot with two tiers) and frame');
  if (unreviewed && (mode !== 'make' || !final)) fail('--unreviewed goes with make --final: the final of inputs whose draft nobody has seen');
  if (opts.has('t') && mode !== 'frame') fail('--t is for frame: bun scripts/shot.ts frame <shot> --t <seconds into the shot>');
  if (mode === 'status') await status(names.length ? names : allShots());
  else if (mode === 'make') {
    needTools();
    const todo = names.length ? names : allShots().filter(hasRecipe);
    if (!todo.length) fail('no recipes: a shot made by a program has its recipe in shots/<shot>/shot.json (bun scripts/shot.ts --help)');
    engineCheck();
    for (const s of todo) await make(s, { force: opts.has('force'), scale, final, unreviewed });
    if (!guards()) log("this project's scripts/render.ts is older than this script: a `video --jobs` render doesn't stop when a shot is made again while it runs, so make no shot during one (the code-video skill's scripts/init.ts --force updates render.ts, keeping the old one as render.ts.orig)");
    if (!draftGuard() && todo.some((s) => { try { return recipe(s).draft !== null; } catch { return false; } }))
      log("this project's scripts/render.ts is older than shot tiers: it renders a shot's draft into <video>.mp4 without a word, so make --final each shot with a draft before a final render (the code-video skill's scripts/init.ts --force updates render.ts, keeping the old one as render.ts.orig)");
  } else if (mode === 'frame') {
    needTools();
    if (names.length !== 1) fail('frame of one shot: bun scripts/shot.ts frame <shot> --t <seconds into the shot>');
    const t = Number(opts.get('t'));
    if (!opts.has('t') || !(Number.isFinite(t) && t >= 0)) fail('frame needs --t <seconds into the shot>, from 0');
    await frame(names[0]!, t, final, scale);
  } else if (mode === 'check') {
    needTools();
    if (names.length !== 1) fail('check one shot: bun scripts/shot.ts check <shot>');
    const n = opts.has('n') ? Number(opts.get('n')) : 4;
    if (!(Number.isInteger(n) && n >= 1)) fail(`--n ${opts.get('n')}: a whole number from 1`);
    await check(names[0]!, n);
  } else {
    for (const s of names.length ? names : allShots()) await clean(s);
  }
} catch (e) {
  if (e instanceof Fail) { console.error(`shot: ${e.message}`); process.exit(1); }
  throw e;
}
