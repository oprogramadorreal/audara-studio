#!/usr/bin/env bun
// Offline checks of the template's scripts/shot.ts (shots made by a program): bun evals/tests/test_shot.ts
// Each check makes a throwaway project (in a folder whose path has a space) holding the template's shot.ts,
// footage.ts and vite.config.ts, and a recipe whose program is a small bun script writing BMP frames; needs
// ffmpeg and ffprobe on the PATH, as shot.ts does. No browser, no network, nothing spent.
import { chmodSync, cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, statSync, symlinkSync, unlinkSync, utimesSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const TEMPLATE = path.resolve(import.meta.dir, '../../skills/code-video/assets/template-webgl');

function check(value: unknown, message: string): asserts value {
  if (!value) throw new Error(message);
}
const cases: [string, () => void | Promise<void>][] = [];
const test = (name: string, run: () => void | Promise<void>) => cases.push([name, run]);

/** A test program: frames of a bar moving with time, as BMP. Its environment varies it (see `env` below). */
const PROGRAM = String.raw`
import { writeFileSync, appendFileSync, readFileSync, mkdirSync, symlinkSync, existsSync, unlinkSync } from 'node:fs';
const e = process.env;
const [out, first, last, w, h, fps] = process.argv.slice(2);
if (e.SIDE_DIR) { mkdirSync(out + '/meta/deep', { recursive: true }); mkdirSync(out + '/empty'); writeFileSync(out + '/meta/camera.json', '{"fov": 40}'); writeFileSync(out + '/meta/deep/notes.txt', 'x'); }
if (e.OTHER) for (const f of e.OTHER.split(',')) { if (f.endsWith('/')) mkdirSync(out + '/' + f, { recursive: true }); else writeFileSync(out + '/' + f, 'x'); }
if (e.SQUAT) { const part = out + '/../../../../../footage/bars/' + out.split(/[\\/]/).at(-2).split('.')[0] + '.partial'; mkdirSync(part, { recursive: true }); writeFileSync(part + '/keep.txt', 'x'); }
if (e.LINK) {
  // (links among what the program writes: to a file of {tmp}, which goes with the run, to a folder, and to nothing; "junction" is what Windows lets anyone make, to a folder only)
  const tmp = e.AUDARA_SHOT_TMP, link = (to, at) => { mkdirSync(require('node:path').dirname(at), { recursive: true }); symlinkSync(to, at, 'junction'); };
  mkdirSync(tmp + '/dir', { recursive: true }); writeFileSync(tmp + '/dir/a.txt', 'a'); writeFileSync(tmp + '/cam.json', '{"fov": 40}');
  for (const k of e.LINK.split(',')) {
    if (k === 'file') { symlinkSync(tmp + '/cam.json', out + '/camera.json'); mkdirSync(out + '/meta'); symlinkSync(tmp + '/cam.json', out + '/meta/cam.json'); }
    if (k === 'folder') link(tmp + '/dir', out + '/linked');
    if (k === 'deep') link(tmp + '/dir', out + '/meta/linked');
    if (k === 'nowhere') link(tmp + '/none', out + '/gone');
  }
}
const W = +(e.FORCE_W ?? w), H = +h, F = +fps;
if (e.LOG) appendFileSync(e.LOG, JSON.stringify({ pid: process.pid, first: +first, last: +last, argv: process.argv.slice(2), env: { out: e.AUDARA_SHOT_OUT, first: e.AUDARA_SHOT_FIRST, last: e.AUDARA_SHOT_LAST, frames: e.AUDARA_SHOT_FRAMES, fps: e.AUDARA_SHOT_FPS, width: e.AUDARA_SHOT_WIDTH, height: e.AUDARA_SHOT_HEIGHT, scale: e.AUDARA_SHOT_SCALE, tmp: e.AUDARA_SHOT_TMP, name: e.AUDARA_SHOT_NAME, tier: e.AUDARA_SHOT_TIER, inputs: e.AUDARA_SHOT_INPUTS } }) + '\n');
if (e.FAIL) process.exit(3);
// (INPROGRESS: a file for the whole shot kept while the run goes, removed when it ends well, events.json written then)
if (e.INPROGRESS) writeFileSync(out + '/events.inprogress.json', '[]');
if (e.PROVISIONAL) writeFileSync(out + '/camera.json', '{"provisional": true}');
if (e.SIDE) writeFileSync(out + '/events.json', '{"jump": [3]}');
if (e.RESERVED) writeFileSync(out + '/manifest.json', '{}');
if (e.TOUCH) writeFileSync(e.TOUCH, String(Date.now()));
if (e.RECIPE) { const r = JSON.parse(readFileSync(e.RECIPE, 'utf8')); r.fps = 25; writeFileSync(e.RECIPE, JSON.stringify(r)); }
if (e.SLEEP) Bun.sleepSync(+e.SLEEP);
if (e.DUP) writeFileSync(out + '/' + String(+first).padStart(6, '0') + '.png', 'x');
const EXT = e.JPG ? 'jpg' : e.EXT ?? 'bmp';
let carried = 0;
for (let k = +first; k <= +last; k++) {
  if (e.SKIP && k === +e.SKIP) continue;
  const t = (k - 1) / F, row = (W * 3 + 3) & ~3, px = Buffer.alloc(54 + row * H);
  px.write('BM'); px.writeUInt32LE(px.length, 2); px.writeUInt32LE(54, 10); px.writeUInt32LE(40, 14);
  px.writeInt32LE(W, 18); px.writeInt32LE(H, 22); px.writeUInt16LE(1, 26); px.writeUInt16LE(24, 28); px.writeUInt32LE(row * H, 34);
  if (e.STATE) carried++;
  // (DISPLACE: a frame rendered in a run of its own has its bar one pixel over, a detail moved that no tolerance excuses)
  // (CUE: a file of the recipe folder read for each frame, as a program's cues are, its number the shade)
  const x0 = Math.floor(((t * 0.5) % 1) * W) + (e.DISPLACE && first === last ? 1 : 0), shade = e.CUE ? +readFileSync(e.CUE, 'utf8') : +(e.SHADE ?? 200);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = 54 + y * row + x * 3, on = x >= x0 && x < x0 + W / 8;
    px[o] = on ? 40 : (shade * y) / H; px[o + 1] = on ? 140 : 30 + (carried % 7); px[o + 2] = on ? 250 : 20;
  }
  // (STRIPES: the whole frame 2-px light bars every 8 px from that column, the bar not drawn: moved by 4, each 8x8 or 16x16 average stays)
  // (STRIPEDIFF: the bars only that many levels over what they cover, faint)
  if (e.STRIPES) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = 54 + y * row + x * 3, on = ((x - +e.STRIPES) % 8 + 8) % 8 < 2, d = +(e.STRIPEDIFF ?? 0), bg = [(shade * y) / H, 30, 20]; for (let c = 0; c < 3; c++) px[o + c] = on ? (d ? bg[c] + d : 250) : bg[c]; }
  // (NOISE: one pixel a frame off by one, somewhere else every run, as a GPU path tracer's rounding)
  if (e.NOISE) { const at = Math.floor(Math.random() * W * H); px[54 + Math.floor(at / W) * row + (at % W) * 3] ^= 1; }
  if (e.FRAME_MS) Bun.sleepSync(+e.FRAME_MS);
  // (REWRITE: a file of the recipe folder saved again, its bytes as they were, at each frame)
  if (e.REWRITE) writeFileSync(e.REWRITE, readFileSync(e.REWRITE));
  // (SWAPCUE: after frame 6, that file written with other bytes of its size, its times put back as they were)
  if (e.SWAPCUE && k === 6) { const fs = require('node:fs'), st = fs.statSync(e.SWAPCUE); writeFileSync(e.SWAPCUE, '240'); fs.utimesSync(e.SWAPCUE, st.atime, st.mtime); }
  const file = out + '/' + String(k).padStart(6, '0') + '.' + EXT;
  // (JPG: the frame as a JPEG, as a renderer that writes them does)
  const encoded = e.JPG ? Bun.spawnSync(['ffmpeg', '-v', 'error', '-f', 'bmp_pipe', '-i', 'pipe:0', '-q:v', '2', '-f', 'mjpeg', 'pipe:1'], { stdin: px }).stdout : px;
  // (CUTJPG: every frame's file its first half only, as a writer that stops short writes it)
  const data = e.CUTJPG ? encoded.subarray(0, encoded.length >> 1) : encoded;
  // (SLOWWRITE: the frame written in two halves, that many ms apart: a frame in flight)
  if (e.SLOWWRITE) { writeFileSync(file, data.subarray(0, data.length >> 1)); Bun.sleepSync(+e.SLOWWRITE); appendFileSync(file, data.subarray(data.length >> 1)); }
  else writeFileSync(file, data);
  // (PENDINGONCE: the run's last frame with a file named by its number, 000012.pending.json, in the first run only)
  if (e.PENDINGONCE && k === +last && !existsSync(e.PENDINGONCE)) { writeFileSync(out + '/' + String(k).padStart(6, '0') + '.pending.json', '{}'); writeFileSync(e.PENDINGONCE, 'x'); }
  // (OLDTIME: the frame's time set back, as a copy that keeps its source's time does)
  if (e.OLDTIME) require('node:fs').utimesSync(file, new Date('2001-01-01'), new Date('2001-01-01'));
  // (EVENTS: a file for each frame drawn while the cue is not its usual 200)
  if (e.EVENTS && shade !== 200) { mkdirSync(out + '/events', { recursive: true }); writeFileSync(out + '/events/' + String(k).padStart(6, '0') + '.json', '{"shade": ' + shade + '}'); }
  // (FRAMELINK: for that frame, depth/<frame> a link to a folder of {tmp}, which this script refuses)
  if (e.FRAMELINK && k === +e.FRAMELINK) { const t = e.AUDARA_SHOT_TMP + '/depthdata'; mkdirSync(t, { recursive: true }); writeFileSync(t + '/d.bin', 'x'); mkdirSync(out + '/depth', { recursive: true }); symlinkSync(t, out + '/depth/' + String(k).padStart(6, '0'), 'junction'); }
  // (TMPSIDE: a file beside each frame under a name it has while it is written, 000001.camera.json.tmp, renamed at the end)
  if (e.TMPSIDE) writeFileSync(out + '/' + String(k).padStart(6, '0') + '.camera.json.tmp', '{"k": ' + k + '}');
  // (PERFRAME: a file beside each frame, the camera at that frame say; CAMLATE: written that many ms after it)
  if (e.PERFRAME) { if (e.CAMLATE) Bun.sleepSync(+e.CAMLATE); mkdirSync(out + '/cam', { recursive: true }); writeFileSync(out + '/cam/' + String(k).padStart(6, '0') + '.json', '{"k": ' + k + '}'); }
}
// (CAMRANGE: a file named for no frame, written at the run's end for the frames it was asked for)
if (e.CAMRANGE) writeFileSync(out + '/camera.json', JSON.stringify(Array.from({ length: +last - +first + 1 }, (_, i) => +first + i)));
if (e.EXTRA) writeFileSync(out + '/' + String(+last + 1).padStart(6, '0') + '.bmp', 'x');
// (ENDSLEEP: that many ms after the frames, finishing the whole shot's files; FAILONCE: the first run, the one that
// finds no such file, ends there with an error; SUMMARY: summary.json for the whole shot, written once it is done)
if (e.ENDSLEEP) Bun.sleepSync(+e.ENDSLEEP);
if (e.TMPSIDE) for (let k = +first; k <= +last; k++) { const b = out + '/' + String(k).padStart(6, '0') + '.camera.json'; require('node:fs').renameSync(b + '.tmp', b); }
if (e.FAILONCE && !existsSync(e.FAILONCE)) { writeFileSync(e.FAILONCE, 'x'); process.exit(9); }
if (e.SUMMARY) writeFileSync(out + '/summary.json', '{"frames": ' + e.AUDARA_SHOT_FRAMES + '}');
if (e.INPROGRESS) { unlinkSync(out + '/events.inprogress.json'); writeFileSync(out + '/events.json', '[]'); }
// (PROVISIONAL: camera.json for the whole shot, a placeholder from the start and every frame once the run is done)
if (e.PROVISIONAL) writeFileSync(out + '/camera.json', JSON.stringify(Array.from({ length: +e.AUDARA_SHOT_FRAMES }, (_, i) => i + 1)));
// (RANGEFILE: a file for the whole shot named by the run's range)
if (e.RANGEFILE) writeFileSync(out + '/range-' + first + '-' + last + '.json', '{}');
`;

const RECIPE = { command: ['bun', 'draw.ts', '{out}', '{first}', '{last}', '{width}', '{height}', '{fps}'], fps: 30, frames: 12, size: [64, 36] };

/** A throwaway project with the template's shot.ts, footage.ts and vite.config.ts, and the shot `bars`. */
/** Test folders that couldn't be removed (a process still in them): each fails the run. */
let leftovers = 0;
function project(recipe: Record<string, unknown> = RECIPE) {
  const root = mkdtempSync(path.join(os.tmpdir(), 'audara shot test-'));
  for (const f of ['scripts/shot.ts', 'src/engine/footage.ts', 'vite.config.ts']) {
    mkdirSync(path.dirname(path.join(root, f)), { recursive: true });
    cpSync(path.join(TEMPLATE, f), path.join(root, f));
  }
  mkdirSync(path.join(root, 'shots', 'bars'), { recursive: true });
  writeFileSync(path.join(root, 'shots', 'bars', 'draw.ts'), PROGRAM);
  writeFileSync(path.join(root, 'shots', 'bars', 'shot.json'), JSON.stringify(recipe));
  const shot = (args: string[], env: Record<string, string> = {}) => {
    const p = Bun.spawnSync(['bun', path.join(root, 'scripts', 'shot.ts'), ...args], { cwd: root, env: { ...process.env, ...env } });
    return { code: p.exitCode, out: p.stdout.toString() + p.stderr.toString() };
  };
  const json = (f: string) => JSON.parse(readFileSync(path.join(root, f), 'utf8'));
  const versions = () => readdirSync(path.join(root, 'footage', 'bars')).filter((d) => /^g\d+-/.test(d)).sort();
  // A folder that won't go (a process still in it) is said, not thrown: a throw here would hide the check that failed.
  const done = () => { try { rmSync(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); } catch (e) { console.log(`  LEFT ${root}: ${(e as Error).message}`); leftovers++; } };
  return { root, shot, json, versions, done };
}

test('status, make, then current: a version folder of full frames and proxies, made.json, and the manifest naming it last', () => {
  const p = project();
  try {
    check(/bars: not made yet/.test(p.shot(['status']).out), 'status before a make');
    const m = p.shot(['make']);
    check(m.code === 0, `make failed: ${m.out}`);
    const man = p.json('footage/bars/manifest.json'), made = p.json(`footage/bars/${man.dir}/made.json`);
    check(man.frames === 12 && man.fps === 30 && man.size.join('x') === '64x36' && man.proxy.join('x') === '32x18', `manifest ${JSON.stringify(man)}`);
    check(/^g1-[0-9a-f]{8}$/.test(man.dir) && man.made === 'scripts/shot.ts' && made.dir === man.dir && made.hashes.length === 12, `dir ${man.dir}, made ${made.dir}, ${made.hashes?.length} hashes`);
    const full = readdirSync(path.join(p.root, 'footage/bars', man.dir, 'full')), proxy = readdirSync(path.join(p.root, 'footage/bars', man.dir, 'proxy'));
    check(full.length === 12 && full[0] === '000001.jpg' && full[11] === '000012.jpg' && proxy.length === 12, `full ${full.length}, proxy ${proxy.length}`);
    check(existsSync(path.join(p.root, 'footage/bars', man.dir, 'contact.jpg')), 'no contact sheet in the version');
    check(readdirSync(path.join(p.root, 'footage/bars')).sort().join() === [man.dir, 'manifest.json'].sort().join(), `footage/bars holds ${readdirSync(path.join(p.root, 'footage/bars')).join(', ')}`);
    check(!existsSync(path.join(p.root, '.audara-cache/shots/bars')), 'staging left behind');
    check(!existsSync(path.join(p.root, '.audara-cache/shots/bars.lock')), 'lock left behind');
    check(/current \(g1-/.test(p.shot(['status']).out), 'status after a make');
    const again = p.shot(['make']);
    check(/nothing to make/.test(again.out) && p.versions().length === 1, `a second make: ${again.out}`);
  } finally { p.done(); }
});

test('the program gets the placeholders and the same as environment variables; {out} and {tmp} are absolute', () => {
  const p = project({ ...RECIPE, command: [...RECIPE.command, '{frames}', '{scale}', '{shot}', '{tmp}'] });
  try {
    const log = path.join(p.root, 'calls.jsonl');
    check(p.shot(['make'], { LOG: log }).code === 0, 'make failed');
    const call = JSON.parse(readFileSync(log, 'utf8').trim().split('\n')[0]!);
    check(call.first === 1 && call.last === 12, `first/last ${call.first}/${call.last}`);
    const e = call.env;
    check(e.first === '1' && e.last === '12' && e.frames === '12' && e.fps === '30' && e.width === '64' && e.height === '36' && e.scale === '1' && e.name === 'bars', `env ${JSON.stringify(e)}`);
    check(path.isAbsolute(e.out) && path.isAbsolute(e.tmp) && e.out.includes('.audara-cache'), `out ${e.out}, tmp ${e.tmp}`);
  } finally { p.done(); }
});

test('check passes for a program whose frames depend on their time alone, and fails (exit 1) when one carries state or noise', () => {
  const p = project();
  try {
    const log = path.join(p.root, 'calls.jsonl');
    check(p.shot(['make']).code === 0, 'make failed');
    const ok = p.shot(['check', 'bars'], { LOG: log });
    check(ok.code === 0 && /agree with the shot pixel for pixel/.test(ok.out), `check: ${ok.out}`);
    const tmps = readFileSync(log, 'utf8').trim().split(/\r?\n/).map((l) => JSON.parse(l).env.tmp);
    check(tmps.length === 5 && new Set(tmps).size === 5, `each run of check gets its own {tmp}: ${tmps.join(', ')}`);
    check(p.shot(['make', '--force'], { STATE: '1' }).code === 0, 'make with state failed');
    const bad = p.shot(['check', 'bars'], { STATE: '1' });
    check(bad.code === 1 && /differ from the shot/.test(bad.out), `check with state: ${bad.code} ${bad.out}`);
  } finally { p.done(); }
});

test('an input changed makes the shot stale, naming it; the next make keeps the version before and removes older ones', () => {
  const p = project();
  try {
    check(p.shot(['make']).code === 0, 'make 1 failed');
    writeFileSync(path.join(p.root, 'shots/bars/draw.ts'), PROGRAM + '\n// changed\n');
    const st = p.shot(['status']).out;
    check(/stale: shots\/bars\/draw\.ts changed/.test(st), `status: ${st}`);
    check(/stale/.test(p.shot(['check', 'bars']).out), 'check of a stale shot should refuse');
    check(!existsSync(path.join(p.root, '.audara-cache/shots/bars.lock')), 'a refused check left its lock');
    check(p.shot(['make']).code === 0, 'make 2 failed');
    writeFileSync(path.join(p.root, 'shots/bars/draw.ts'), PROGRAM + '\n// changed again\n');
    check(p.shot(['make']).code === 0, 'make 3 failed');
    const v = p.versions();
    check(v.length === 2 && v[0]!.startsWith('g2-') && v[1]!.startsWith('g3-'), `versions ${v.join(', ')}`);
    check(p.json('footage/bars/manifest.json').dir === v[1], 'the manifest names the newest');
    check(p.shot(['clean']).code === 0 && p.versions().join() === v[1], `after clean: ${p.versions().join(', ')}`);
  } finally { p.done(); }
});

test('a failed program, a missing frame, an extra frame or a wrong size publishes nothing and leaves the shot as it was', () => {
  const p = project();
  try {
    check(p.shot(['make']).code === 0, 'make failed');
    const before = readFileSync(path.join(p.root, 'footage/bars/manifest.json'), 'utf8');
    for (const [env, says] of [
      [{ FAIL: '1' }, /exited with code 3/],
      [{ SKIP: '5' }, /didn't write frame 000005/],
      [{ EXTRA: '1' }, /outside the 1\.\.12/],
      [{ FORCE_W: '60' }, /is 60x36, not the 64x36/],
    ] as [Record<string, string>, RegExp][]) {
      const r = p.shot(['make', '--force'], env);
      check(r.code === 1 && says.test(r.out), `${JSON.stringify(env)}: ${r.code} ${r.out}`);
      check(readFileSync(path.join(p.root, 'footage/bars/manifest.json'), 'utf8') === before, `${JSON.stringify(env)} changed the manifest`);
      check(p.versions().length === 1, `${JSON.stringify(env)} left a version folder`);
      check(!existsSync(path.join(p.root, '.audara-cache/shots/bars')), `${JSON.stringify(env)} left its staging`);
    }
  } finally { p.done(); }
});

test('--scale 2 makes the frames twice the size with proxies at half the 1x size, and the scale stays for later makes and checks', () => {
  const p = project();
  try {
    check(p.shot(['make', '--scale', '2']).code === 0, 'make --scale 2 failed');
    const man = p.json('footage/bars/manifest.json');
    check(man.size.join('x') === '128x72' && man.proxy.join('x') === '32x18', `manifest ${JSON.stringify(man)}`);
    check(/nothing to make/.test(p.shot(['make']).out), 'a plain make after --scale 2 should be current');
    check(p.shot(['check', 'bars', '--n', '2']).code === 0, 'check at the kept scale');
    check(p.shot(['make', '--scale', '1']).code === 0, 'make --scale 1 failed');
    const back = p.json('footage/bars/manifest.json');
    check(back.size.join('x') === '64x36' && p.json(`footage/bars/${back.dir}/made.json`).scale === 1, `back to 1: ${JSON.stringify(back)}`);
  } finally { p.done(); }
});

test('the recipe\'s own manifest fields changed alone rewrite the manifest, not the frames; the program\'s other files are published', () => {
  const p = project();
  try {
    check(p.shot(['make'], { SIDE: '1' }).code === 0, 'make failed');
    check(JSON.parse(readFileSync(path.join(p.root, 'footage/bars', p.json('footage/bars/manifest.json').dir, 'events.json'), 'utf8')).jump[0] === 3, 'events.json not kept with its version');
    writeFileSync(path.join(p.root, 'shots/bars/shot.json'), JSON.stringify({ ...RECIPE, manifest: { title: 'a bar' } }));
    check(/current \(g1-/.test(p.shot(['status']).out), 'a title alone should leave the frames current');
    const r = p.shot(['make']);
    check(r.code === 0 && /manifest written again/.test(r.out), `make: ${r.out}`);
    check(p.json('footage/bars/manifest.json').title === 'a bar' && p.versions().length === 1, 'title not written, or the frames made again');
    writeFileSync(path.join(p.root, 'shots/bars/shot.json'), JSON.stringify({ ...RECIPE, fps: 24 }));
    check(/stale: its fps changed/.test(p.shot(['status']).out), 'a field that changes the frames should make it stale');
  } finally { p.done(); }
});

test('an input written while the program runs publishes nothing: the program\'s scratch goes to {tmp}', () => {
  const p = project();
  try {
    const r = p.shot(['make'], { TOUCH: path.join(p.root, 'shots/bars/scratch.txt') });
    // (scratch.txt is new: the first key didn't have it)
    check(r.code === 1 && /changed while it was being made/.test(r.out) && !existsSync(path.join(p.root, 'footage/bars/manifest.json')), `${r.code} ${r.out}`);
  } finally { p.done(); }
  // (an input written with other bytes of the same size, its time put back as it was: its bytes are read again)
  const q = project();
  try {
    const cue = path.join(q.root, 'shots/bars/cue.txt'), then = new Date('2001-01-01T00:00:00Z');
    writeFileSync(cue, '100');
    utimesSync(cue, then, then);
    const r = q.shot(['make'], { CUE: 'cue.txt', SWAPCUE: cue });
    check(r.code === 1 && /changed while it was being made/.test(r.out) && !existsSync(path.join(q.root, 'footage/bars/manifest.json')), `the same size and time: ${r.code} ${r.out}`);
  } finally { q.done(); }
});

test('footage this script didn\'t make is left alone; an engine that can\'t read "dir" is refused with what to do; a live lock stops a second make', () => {
  const p = project();
  try {
    mkdirSync(path.join(p.root, 'footage/bars/full'), { recursive: true });
    writeFileSync(path.join(p.root, 'footage/bars/manifest.json'), '{"frames": 1, "fps": 30}');
    const foreign = p.shot(['make']);
    check(foreign.code === 1 && /didn't make/.test(foreign.out), `foreign: ${foreign.out}`);
    check(/didn't make/.test(p.shot(['status']).out), 'status of a capture');
    rmSync(path.join(p.root, 'footage'), { recursive: true });
    const engine = path.join(p.root, 'src/engine/footage.ts');
    const src = readFileSync(engine, 'utf8');
    // (an engine from before 0.17.0: its footage.ts doesn't know a manifest scripts/shot.ts wrote)
    writeFileSync(engine, src.split("'scripts/shot.ts'").join("'another'"));
    const old = p.shot(['make']);
    check(old.code === 1 && /reads no "dir"/.test(old.out), `old engine: ${old.out}`);
    writeFileSync(engine, src);
    mkdirSync(path.join(p.root, '.audara-cache/shots'), { recursive: true });
    writeFileSync(path.join(p.root, '.audara-cache/shots/bars.lock'), JSON.stringify({ pid: process.pid }));
    const locked = p.shot(['make']);
    check(locked.code === 1 && /being made by another run/.test(locked.out), `live lock: ${locked.out}`);
    writeFileSync(path.join(p.root, '.audara-cache/shots/bars.lock'), JSON.stringify({ pid: 999999 }));
    check(p.shot(['make']).code === 0, 'a dead process\'s lock should be taken over');
  } finally { p.done(); }
});

test('inputs from the project root (a leading /), an input that names nothing, and a recipe mistake are reported', () => {
  const p = project({ ...RECIPE, inputs: ['draw.ts', '/data/notes.txt'] });
  try {
    const missing = p.shot(['make']);
    check(missing.code === 1 && /\/data\/notes\.txt names no file/.test(missing.out), `missing: ${missing.out}`);
    mkdirSync(path.join(p.root, 'data'));
    writeFileSync(path.join(p.root, 'data/notes.txt'), 'a');
    check(p.shot(['make']).code === 0, 'make with a root input failed');
    writeFileSync(path.join(p.root, 'data/notes.txt'), 'b');
    check(/stale: data\/notes\.txt changed/.test(p.shot(['status']).out), 'a root input changed should make it stale');
    writeFileSync(path.join(p.root, 'shots/bars/shot.json'), JSON.stringify({ ...RECIPE, size: [64.5, 36] }));
    check(/"size" must be/.test(p.shot(['make']).out), 'a bad size should be reported');
  } finally { p.done(); }
});

test('a manifest that can\'t be replaced publishes nothing: the version it names stays, and clean keeps it', () => {
  const p = project();
  try {
    check(p.shot(['make']).code === 0, 'make failed');
    const g1 = p.json('footage/bars/manifest.json').dir;
    const manifest = path.join(p.root, 'footage/bars/manifest.json');
    // (a read-only file can't be replaced by a rename on Windows; elsewhere, a read-only folder stops the rename)
    const lockDown = process.platform === 'win32' ? manifest : path.join(p.root, 'footage/bars');
    chmodSync(lockDown, 0o555);
    let r;
    try { r = p.shot(['make', '--force']); } finally { chmodSync(lockDown, process.platform === 'win32' ? 0o644 : 0o755); }
    check(r.code === 1 && /couldn't be replaced|EPERM|EACCES/.test(r.out), `make over a locked manifest: ${r.code} ${r.out}`);
    check(p.json('footage/bars/manifest.json').dir === g1 && p.versions().join() === g1, `after the failure: manifest ${p.json('footage/bars/manifest.json').dir}, versions ${p.versions().join(', ')}`);
    check(p.shot(['clean']).code === 0 && p.versions().join() === g1, `clean removed the version on screen: ${p.versions().join(', ')}`);
    check(/current/.test(p.shot(['status']).out), 'status after the failure');
  } finally { p.done(); }
});

test('a version missing a proxy or a full frame is stale, not current, and make makes it again', () => {
  const p = project();
  try {
    check(p.shot(['make']).code === 0, 'make failed');
    const g1 = p.json('footage/bars/manifest.json').dir;
    rmSync(path.join(p.root, 'footage/bars', g1, 'proxy', '000001.jpg'));
    check(/stale: its frames aren't all there/.test(p.shot(['status']).out), 'a missing proxy should read as stale');
    const r = p.shot(['make']);
    check(r.code === 0 && p.json('footage/bars/manifest.json').dir !== g1, `make after a missing proxy: ${r.out}`);
  } finally { p.done(); }
});

test('a recipe edited while its program runs publishes nothing', () => {
  const p = project();
  try {
    const r = p.shot(['make'], { RECIPE: path.join(p.root, 'shots/bars/shot.json') });
    check(r.code === 1 && /changed while it was being made/.test(r.out) && /its fps changed/.test(r.out), `${r.code} ${r.out}`);
    check(!existsSync(path.join(p.root, 'footage/bars/manifest.json')), 'a manifest was published');
  } finally { p.done(); }
});

test('two files for one frame, or a file named like one of the script\'s own, stop the make; an upper-case extension works', () => {
  const p = project();
  try {
    const dup = p.shot(['make'], { DUP: '1' });
    check(dup.code === 1 && /wrote frame 000001 twice/.test(dup.out), `duplicate: ${dup.out}`);
    const reserved = p.shot(['make'], { RESERVED: '1' });
    check(reserved.code === 1 && /manifest\.json, a name this script keeps/.test(reserved.out), `reserved: ${reserved.out}`);
    check(p.shot(['make'], { EXT: 'BMP' }).code === 0, 'frames written as .BMP');
  } finally { p.done(); }
});

test('a second make of the same shot while one runs is refused; the first publishes', async () => {
  const p = project();
  try {
    const first = Bun.spawn(['bun', path.join(p.root, 'scripts', 'shot.ts'), 'make'], { cwd: p.root, env: { ...process.env, SLEEP: '3000' }, stdout: 'pipe', stderr: 'pipe' });
    for (let i = 0; i < 100 && !existsSync(path.join(p.root, '.audara-cache/shots/bars.lock')); i++) await Bun.sleep(50);
    const second = p.shot(['make', '--force']);
    check(second.code === 1 && /being made by another run/.test(second.out), `second make: ${second.code} ${second.out}`);
    check((await first.exited) === 0, 'the first make failed');
    check(p.versions().length === 1, `versions ${p.versions().join(', ')}`);
  } finally { p.done(); }
});

test('a folder named like a version that this script didn\'t make is never removed, by make or by clean', () => {
  const p = project();
  try {
    mkdirSync(path.join(p.root, 'footage/bars/g7-deadbeef'), { recursive: true });
    writeFileSync(path.join(p.root, 'footage/bars/g7-deadbeef/sentinel.txt'), 'keep');
    check(p.shot(['make']).code === 0, 'make failed');
    check(/^g8-/.test(p.json('footage/bars/manifest.json').dir), `a new version past the folder there: ${p.json('footage/bars/manifest.json').dir}`);
    writeFileSync(path.join(p.root, 'shots/bars/draw.ts'), PROGRAM + '\n// again\n');
    check(p.shot(['make']).code === 0 && p.shot(['clean']).code === 0, 'make or clean failed');
    check(existsSync(path.join(p.root, 'footage/bars/g7-deadbeef/sentinel.txt')), 'the folder this script did not make was removed');
  } finally { p.done(); }
});

test('a version that can\'t be removed after a publish is left for later, a frame or a proxy held: the make says so, clean finishes it', () => {
  if (process.platform !== 'win32') return; // (an open file holds a folder only on Windows)
  for (const kind of ['full', 'proxy']) {
  const p = project();
  try {
    check(p.shot(['make']).code === 0, 'make 1 failed');
    const g1 = p.json('footage/bars/manifest.json').dir;
    const held = path.join(p.root, 'footage/bars', g1, kind, '000001.jpg');
    // (a PowerShell holding a frame of the oldest version open, shared with nobody, as a viewer can)
    const holder = Bun.spawn(['powershell', '-NoProfile', '-Command', `$f = [IO.File]::Open('${held.replace(/'/g, "''")}', 'Open', 'Read', 'None'); Start-Sleep -Seconds 30; $f.Close()`], { stdout: 'ignore', stderr: 'ignore' });
    Bun.sleepSync(1500);
    try {
      writeFileSync(path.join(p.root, 'shots/bars/draw.ts'), PROGRAM + '\n// 2\n');
      check(p.shot(['make']).code === 0, 'make 2 failed');
      writeFileSync(path.join(p.root, 'shots/bars/draw.ts'), PROGRAM + '\n// 3\n');
      const r = p.shot(['make']);
      check(r.code === 0 && /couldn't be removed yet/.test(r.out), `make 3 with ${g1}'s ${kind} held: ${r.code} ${r.out}`);
      check(p.json('footage/bars/manifest.json').dir.startsWith('g3-'), 'the manifest did not advance');
    } finally { holder.kill(); }
    Bun.sleepSync(500);
    check(p.shot(['clean']).code === 0 && p.versions().length === 1, `clean afterwards (${kind} held before): ${p.versions().join(', ')}`);
  } finally { p.done(); }
  }
});

test('two runs that find one abandoned lock: one takes it and makes the shot, the other is refused', async () => {
  const p = project();
  try {
    mkdirSync(path.join(p.root, '.audara-cache/shots'), { recursive: true });
    writeFileSync(path.join(p.root, '.audara-cache/shots/bars.lock'), JSON.stringify({ pid: 999999, token: 'dead' }));
    const start = () => Bun.spawn(['bun', path.join(p.root, 'scripts', 'shot.ts'), 'make'], { cwd: p.root, env: { ...process.env, SLEEP: '2500' }, stdout: 'pipe', stderr: 'pipe' });
    const runs = [start(), start()];
    const codes = await Promise.all(runs.map((r) => r.exited));
    const outs = await Promise.all(runs.map(async (r) => `${await new Response(r.stdout as ReadableStream).text()}${await new Response(r.stderr as ReadableStream).text()}`));
    check(codes.filter((c) => c === 0).length === 1 && codes.filter((c) => c === 1).length === 1, `exit codes ${codes.join(', ')}: ${outs.join(' | ')}`);
    check(outs.some((o) => /being made by another run/.test(o)), `the refused run said: ${outs.join(' | ')}`);
    check(p.versions().length === 1 && !existsSync(path.join(p.root, '.audara-cache/shots/bars.lock')), `versions ${p.versions().join(', ')}`);
  } finally { p.done(); }
});

test('a version whose record is gone is made again at the scale its manifest says; a missing sidecar makes it stale', () => {
  const p = project();
  try {
    check(p.shot(['make', '--scale', '2'], { SIDE: '1' }).code === 0, 'make --scale 2 failed');
    const g1 = p.json('footage/bars/manifest.json').dir;
    rmSync(path.join(p.root, 'footage/bars', g1, 'made.json'));
    check(/stale: its version's record/.test(p.shot(['status']).out), 'a missing record should read as stale');
    check(p.shot(['make'], { SIDE: '1' }).code === 0, 'make after the record was lost failed');
    const man = p.json('footage/bars/manifest.json');
    check(man.size.join('x') === '128x72' && p.versions().includes(g1), `scale kept and the version on screen kept: ${JSON.stringify(man.size)}, ${p.versions().join(', ')}`);
    rmSync(path.join(p.root, 'footage/bars', man.dir, 'events.json'));
    check(/stale: its frames aren't all there/.test(p.shot(['status']).out), 'a missing sidecar should read as stale');
  } finally { p.done(); }
});

test('a hidden file of the recipe folder is an input; what a tool, a system or an editor leaves there is not', () => {
  const p = project();
  try {
    const dir = path.join(p.root, 'shots/bars');
    writeFileSync(path.join(dir, '.env'), 'SEED=1');
    mkdirSync(path.join(dir, '.settings'));
    writeFileSync(path.join(dir, '.settings/quality.json'), '{"spp": 64}');
    check(p.shot(['make']).code === 0, 'make failed');
    const inputs = p.json(`footage/bars/${p.json('footage/bars/manifest.json').dir}/made.json`).inputs.map((i: [string, string]) => i[0]);
    check(inputs.join() === 'shots/bars/.env,shots/bars/.settings/quality.json,shots/bars/draw.ts', `inputs ${inputs.join(', ')}`);
    writeFileSync(path.join(dir, '.env'), 'SEED=2');
    check(/stale: shots\/bars\/\.env changed/.test(p.shot(['status']).out), `a hidden input changed: ${p.shot(['status']).out}`);
    check(p.shot(['make']).code === 0, 'make 2 failed');
    for (const f of ['.DS_Store', '._draw.ts', 'Thumbs.db', 'desktop.ini', '.draw.ts.swp', '.#draw.ts']) writeFileSync(path.join(dir, f), 'x');
    for (const d of ['.venv/lib', '__pycache__', '.pytest_cache/v', '.ipynb_checkpoints', 'node_modules/a']) { mkdirSync(path.join(dir, d), { recursive: true }); writeFileSync(path.join(dir, d, 'x.py'), 'x'); }
    const st = p.shot(['status']).out;
    check(/bars: current/.test(st), `a tool's folders and a system's or an editor's files aren't inputs: ${st}`);
  } finally { p.done(); }
});

test('a recipe whose command is all there is needs no input file, by default or with "inputs": []; a pattern that names none is still refused', () => {
  const p = project({ ...RECIPE, command: ['bun', '../../tools/draw.ts', ...RECIPE.command.slice(2)] });
  try {
    const recipe = path.join(p.root, 'shots/bars/shot.json');
    mkdirSync(path.join(p.root, 'tools'));
    cpSync(path.join(p.root, 'shots/bars/draw.ts'), path.join(p.root, 'tools/draw.ts'));
    rmSync(path.join(p.root, 'shots/bars/draw.ts'));
    const m = p.shot(['make']);
    check(m.code === 0, `make with the recipe alone in its folder: ${m.out}`);
    const dir = p.json('footage/bars/manifest.json').dir;
    check(p.json(`footage/bars/${dir}/made.json`).inputs.length === 0 && /bars: current/.test(p.shot(['status']).out), 'no input files, and current');
    check(p.shot(['check', 'bars']).code === 0, 'check failed');
    writeFileSync(recipe, JSON.stringify({ ...RECIPE, command: ['bun', '../../tools/draw.ts', ...RECIPE.command.slice(2)], inputs: [] }));
    const none = p.shot(['make']);
    check(none.code === 0 && /bars: current/.test(p.shot(['status']).out), `"inputs": []: ${none.out}`);
    writeFileSync(recipe, JSON.stringify({ ...RECIPE, command: ['bun', '../../tools/draw.ts', ...RECIPE.command.slice(2)], fps: 25, inputs: [] }));
    check(/stale: its fps changed/.test(p.shot(['status']).out), 'the recipe\'s own fields still make it stale');
    writeFileSync(recipe, JSON.stringify({ ...RECIPE, command: ['bun', '../../tools/draw.ts', ...RECIPE.command.slice(2)], inputs: ['*.py'] }));
    const typo = p.shot(['make']);
    check(typo.code === 1 && /the input \*\.py names no file/.test(typo.out), `a pattern that names no file: ${typo.out}`);
  } finally { p.done(); }
});

test('files the program writes in folders beside its frames are published by their paths; one gone makes the shot stale', () => {
  const p = project();
  try {
    const m = p.shot(['make'], { SIDE_DIR: '1', SIDE: '1' });
    check(m.code === 0 && /with events\.json, meta\/camera\.json, meta\/deep\/notes\.txt/.test(m.out), `make: ${m.out}`);
    const dir = p.json('footage/bars/manifest.json').dir, at = (f: string) => path.join(p.root, 'footage/bars', dir, f);
    check(readFileSync(at('meta/camera.json'), 'utf8') === '{"fov": 40}' && existsSync(at('meta/deep/notes.txt')) && existsSync(at('events.json')), 'the files in folders aren\'t in the version');
    check(!existsSync(at('empty')), 'a folder holding nothing was published');
    check(p.json(`footage/bars/${dir}/made.json`).other.join() === 'events.json,meta/camera.json,meta/deep/notes.txt', `other ${p.json(`footage/bars/${dir}/made.json`).other}`);
    check(/bars: current/.test(p.shot(['status']).out), 'not current after the make');
    rmSync(at('meta/deep/notes.txt'));
    check(/stale: its frames aren't all there/.test(p.shot(['status']).out), 'a file gone from a folder of the version should read as stale');
  } finally { p.done(); }
});

test('a name of the script\'s own in another case, a folder named like one, or two names that differ only by case stop the make', () => {
  const p = project();
  try {
    for (const [other, says] of [['CONTACT.JPG', /wrote CONTACT\.JPG, a name this script keeps/], ['Made.json', /wrote Made\.json, a name this script keeps/], ['Full/', /wrote Full, a name this script keeps/]] as [string, RegExp][]) {
      const r = p.shot(['make'], { OTHER: other });
      check(r.code === 1 && says.test(r.out), `${other}: ${r.out}`);
      check(!existsSync(path.join(p.root, 'footage/bars')), `${other}: something was published`);
    }
    // (two files whose names differ only by case exist only where the file system tells them apart)
    writeFileSync(path.join(p.root, 'case'), 'x');
    if (!existsSync(path.join(p.root, 'CASE'))) {
      const r = p.shot(['make'], { OTHER: 'Camera.json,camera.json' });
      check(r.code === 1 && /names that differ only by the case/.test(r.out), `two names one case apart: ${r.out}`);
      const d = p.shot(['make'], { OTHER: 'Meta/,Meta/a.json,meta/,meta/b.json' });
      check(d.code === 1 && /wrote Meta and meta, names that differ only by the case/.test(d.out), `two folders one case apart: ${d.out}`);
    }
    check(p.shot(['make'], { OTHER: 'meta/,meta/a.json,meta/b.json,Camera.json' }).code === 0, 'names that don\'t collide were refused');
  } finally { p.done(); }
});

test('a copy of a version cut short (<version>.partial) is removed by clean and by the next make when its record says it is this script\'s', () => {
  const p = project();
  try {
    const folder = path.join(p.root, 'footage/bars');
    const partial = (name: string, record: object | null, file = true) => {
      mkdirSync(path.join(folder, `${name}.partial`, 'full'), { recursive: true });
      if (record) writeFileSync(path.join(folder, `${name}.partial`, 'made.json'), JSON.stringify(record));
      if (file) writeFileSync(path.join(folder, `${name}.partial`, 'full', '000001.jpg'), 'x'); else rmSync(path.join(folder, `${name}.partial`, 'full'), { recursive: true });
    };
    const mine = (name: string) => ({ 'shot.ts': 1, shot: 'bars', dir: name });
    // before any make, with no manifest: only the copies go
    partial('g1-0000aaaa', mine('g1-0000aaaa'));
    const first = p.shot(['clean']);
    check(first.code === 0 && /removed g1-0000aaaa\.partial/.test(first.out) && !existsSync(path.join(folder, 'g1-0000aaaa.partial')), `clean with no manifest: ${first.out}`);
    check(p.shot(['make']).code === 0, 'make failed');
    const g = p.json('footage/bars/manifest.json').dir;
    partial('g7-deadbeef', mine('g7-deadbeef'));
    partial('g8-deadbeef', null);
    partial('g9-deadbeef', null, false);
    partial('g10-deadbeef', { 'shot.ts': 1, shot: 'another', dir: 'g10-deadbeef' });
    const c = p.shot(['clean']);
    check(c.code === 0 && /g7-deadbeef\.partial/.test(c.out), `clean: ${c.out}`);
    const left = () => readdirSync(folder).filter((d) => d.endsWith('.partial')).sort().join();
    check(left() === 'g10-deadbeef.partial,g8-deadbeef.partial', `after clean: ${left()} (one without a record, one with another shot's: kept; an empty one and this script's: removed)`);
    check(existsSync(path.join(folder, g, 'full', '000001.jpg')) && /bars: current/.test(p.shot(['status']).out), 'clean touched the version on screen');
    // a make with nothing to make removes it too, and so does one whose program fails: before anything is rendered
    partial('g7-deadbeef', mine('g7-deadbeef'));
    const idle = p.shot(['make']);
    check(idle.code === 0 && /nothing to make/.test(idle.out) && /removed g7-deadbeef\.partial/.test(idle.out) && left() === 'g10-deadbeef.partial,g8-deadbeef.partial', `a make of a current shot: ${idle.out} (${left()})`);
    partial('g7-deadbeef', mine('g7-deadbeef'));
    writeFileSync(path.join(p.root, 'shots/bars/draw.ts'), PROGRAM + '\n// changed\n');
    const failed = p.shot(['make'], { FAIL: '1' });
    check(failed.code === 1 && left() === 'g10-deadbeef.partial,g8-deadbeef.partial', `a make whose program fails still frees the space first: ${failed.out} (${left()})`);
    partial('g7-deadbeef', mine('g7-deadbeef'));
    check(p.shot(['make']).code === 0, 'make 2 failed');
    check(left() === 'g10-deadbeef.partial,g8-deadbeef.partial', `after the next make: ${left()}`);
    check(/^g2-/.test(p.json('footage/bars/manifest.json').dir) && /bars: current/.test(p.shot(['status']).out), `the next version: ${p.json('footage/bars/manifest.json').dir}`);
  } finally { p.done(); }
});

test('a pattern selects what it names: hidden files too, its own levels, a leading !, ../, and never a tool\'s files', () => {
  const p = project({ ...RECIPE, inputs: ['**/*.ts', '/data/**/*.txt', '../shared/*.json', 'lib/{a,b}/*.py', '*.md'] });
  try {
    const recipe = (inputs: string[]) => writeFileSync(path.join(p.root, 'shots/bars/shot.json'), JSON.stringify({ ...RECIPE, inputs }));
    const put = (f: string) => { mkdirSync(path.dirname(path.join(p.root, f)), { recursive: true }); writeFileSync(path.join(p.root, f), 'x'); };
    const made = () => p.json(`footage/bars/${p.json('footage/bars/manifest.json').dir}/made.json`).inputs.map((i: [string, string]) => i[0]).join(' ');
    for (const f of ['shots/bars/sub/.hidden/z.ts', 'shots/bars/.venv/lib/site.ts', 'shots/bars/node_modules/a/index.ts', 'shots/bars/__pycache__/c.ts', 'shots/bars/notes.md',
      'shots/bars/sub/deep.md', 'data/a.txt', 'data/deep/.b.txt', 'data/node_modules/c.txt', 'data/skip.md', 'shots/shared/palette.json', 'shots/shared/deep/no.json',
      'shots/bars/lib/a/one.py', 'shots/bars/lib/b/two.py', 'shots/bars/lib/c/three.py']) put(f);
    const m = p.shot(['make']);
    check(m.code === 0, `make: ${m.out}`);
    check(made() === 'data/a.txt data/deep/.b.txt shots/bars/draw.ts shots/bars/lib/a/one.py shots/bars/lib/b/two.py shots/bars/notes.md shots/bars/sub/.hidden/z.ts shots/shared/palette.json', `inputs: ${made()}`);
    put('shots/bars/.venv/lib/more.ts');
    put('shots/bars/sub/more.md');
    check(/bars: current/.test(p.shot(['status']).out), 'a file added to a tool\'s folder, or below the level a pattern names, made the shot stale');
    writeFileSync(path.join(p.root, 'shots/shared/palette.json'), 'y');
    check(/stale: shots\/shared\/palette\.json changed/.test(p.shot(['status']).out), `an input beside the recipe folder changed: ${p.shot(['status']).out}`);
    // a leading ! takes what the rest doesn't match, at the pattern's own level: nothing below it
    recipe(['!*.md']);
    check(p.shot(['make']).code === 0 && made() === 'shots/bars/draw.ts', `!*.md: ${made()}`);
    if (process.platform === 'win32') {
      recipe(['sub\\.hidden\\*.ts', '..\\shared\\*.json']);
      check(p.shot(['make']).code === 0 && made() === 'shots/bars/sub/.hidden/z.ts shots/shared/palette.json', `Windows' separators in a pattern: ${made()}`);
    }
    recipe(['missing/**/*.ts']);
    const none = p.shot(['make']);
    check(none.code === 1 && /the input missing\/\*\*\/\*\.ts names no file/.test(none.out), `a pattern from a folder that isn't there: ${none.out}`);
  } finally { p.done(); }
});

test('a version made under an earlier protocol is stale: it may lack files its program wrote', () => {
  const p = project();
  try {
    check(p.shot(['make']).code === 0, 'make failed');
    const dir = p.json('footage/bars/manifest.json').dir, record = path.join(p.root, 'footage/bars', dir, 'made.json');
    const made = p.json(`footage/bars/${dir}/made.json`);
    check(made['shot.ts'] === 2 && made.what.protocol === 2, `protocol ${made['shot.ts']}, ${made.what?.protocol}`);
    writeFileSync(record, JSON.stringify({ ...made, 'shot.ts': 1, key: 'a'.repeat(64), what: { ...made.what, protocol: 1 } }));
    check(/stale: its protocol changed/.test(p.shot(['status']).out), `status: ${p.shot(['status']).out}`);
    check(p.shot(['make']).code === 0 && /^g2-/.test(p.json('footage/bars/manifest.json').dir), 'it wasn\'t made again');
  } finally { p.done(); }
});

test('a version that won\'t move into footage/ is copied in and renamed, its scratch left and said; a copy that fails is removed and the shot is as it was; a folder that took the copy\'s name meanwhile is not', async () => {
  if (process.platform !== 'win32') return; // (an open file keeps its folder from moving only on Windows; elsewhere it takes a second volume)
  // (a PowerShell that opens the new version's last frame as soon as it is encoded, in the staging folder, and holds
  // it: shared for reading, the folder can't be renamed but can be copied; shared with nobody, it can't be copied either.
  // "squat": shared for reading, and the program leaves a folder of its own under the name the copy would take)
  for (const how of ['Read', 'None', 'squat']) {
    const share = how === 'squat' ? 'Read' : how;
    const p = project();
    try {
      check(p.shot(['make']).code === 0, 'make 1 failed');
      const g1 = p.json('footage/bars/manifest.json').dir;
      writeFileSync(path.join(p.root, 'shots/bars/draw.ts'), PROGRAM + '\n// 2\n');
      const staged = path.join(p.root, '.audara-cache', 'shots', 'bars', '*', 'pub', 'full', '000012.jpg').replace(/'/g, "''");
      const holder = Bun.spawn(['powershell', '-NoProfile', '-Command',
        `while (-not (Test-Path '${staged}')) { Start-Sleep -Milliseconds 20 }; $p = (Resolve-Path '${staged}' | Select-Object -First 1).Path; $f = $null; ` +
        `while (-not $f) { try { $f = [IO.File]::Open($p, 'Open', 'Read', '${share}') } catch { Start-Sleep -Milliseconds 20 } }; Start-Sleep -Seconds 40; $f.Close()`], { stdout: 'ignore', stderr: 'ignore' });
      Bun.sleepSync(1500);
      let r: ReturnType<typeof p.shot>;
      try { r = p.shot(['make'], how === 'squat' ? { SQUAT: '1' } : {}); } finally { holder.kill(); await holder.exited; }
      const partial = readdirSync(path.join(p.root, 'footage/bars')).filter((d) => d.endsWith('.partial'));
      const dir = p.json('footage/bars/manifest.json').dir;
      if (how === 'squat') {
        check(r.code === 1 && /couldn't be put in footage\/bars\//.test(r.out) && dir === g1, `a name taken meanwhile: ${r.code} ${dir} ${r.out}`);
        check(partial.length === 1 && existsSync(path.join(p.root, 'footage/bars', partial[0]!, 'keep.txt')), `the folder that took the name was removed, though this run didn't make it: ${partial.join(', ')}`);
        check(p.shot(['clean']).code === 0 && existsSync(path.join(p.root, 'footage/bars', partial[0]!, 'keep.txt')), 'clean removed a folder without this script\'s record');
        continue;
      }
      check(!partial.length, `held shared with ${share}: ${partial.join(', ')} left in footage/bars (${r.out})`);
      if (share === 'Read') {
        check(r.code === 0 && dir.startsWith('g2-') && p.json(`footage/bars/${dir}/made.json`).dir === dir, `copied in and renamed: ${r.code} ${dir} ${r.out}`);
        check(readdirSync(path.join(p.root, 'footage/bars', dir, 'full')).length === 12 && /bars: current/.test(p.shot(['status']).out), 'the version copied in isn\'t whole');
        check(/\.audara-cache\/shots\/bars\/g2-[0-9a-f]{8}\.[0-9a-z-]+\/ couldn't be removed/.test(r.out), `a scratch folder held open is said, and the make still succeeds: ${r.out}`);
        // (the next make finds that folder under the shot's lock: a run's that is over, so it goes, now that nothing holds it)
        const left = () => readdirSync(path.join(p.root, '.audara-cache', 'shots', 'bars')).filter((d) => /^g\d+-/.test(d));
        check(left().length === 1, `the scratch folder held open: ${left().join(', ')}`);
        check(p.shot(['make']).code === 0 && !existsSync(path.join(p.root, '.audara-cache', 'shots', 'bars')), 'a make with nothing to make left the scratch folder of the run before');
      } else {
        check(r.code === 1 && /couldn't be put in footage\/bars\//.test(r.out) && /the shot is as it was/.test(r.out), `a copy that fails: ${r.code} ${r.out}`);
        check(dir === g1 && p.versions().join() === g1 && existsSync(path.join(p.root, 'footage/bars', g1, 'full', '000012.jpg')), `the shot isn't as it was: ${dir}, ${p.versions().join(', ')}`);
      }
    } finally { p.done(); }
  }
});

test('a make that was ended shares no scratch folder with the next: a program of it that runs on writes where no other run reads; what it left is removed, a check\'s frames kept', async () => {
  const p = project();
  const calls = () => { try { return readFileSync(path.join(p.root, 'calls.jsonl'), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
  let program = 0;
  try {
    // a make whose program sleeps before it draws, ended there. Whether its program runs on depends on the system
    // (bun ends its children with itself on Windows, not elsewhere): either way the next make is given a folder of its own
    const first = Bun.spawn(['bun', path.join(p.root, 'scripts', 'shot.ts'), 'make'], { cwd: p.root, env: { ...process.env, LOG: path.join(p.root, 'calls.jsonl'), SLEEP: '120000' }, stdout: 'ignore', stderr: 'ignore', stdin: 'ignore' });
    for (const until = Date.now() + 60_000; !calls().length && Date.now() < until;) await Bun.sleep(100);
    check(calls().length === 1, 'the first make\'s program did not start');
    program = calls()[0].pid;
    first.kill();
    await first.exited;
    const cache = path.join(p.root, '.audara-cache', 'shots', 'bars');
    // (and what other runs left: a make's folder under a version's bare name, and the frames a check kept to be compared)
    mkdirSync(path.join(cache, 'g7-0123abcd', 'raw'), { recursive: true });
    writeFileSync(path.join(cache, 'g7-0123abcd', 'raw', '000001.bmp'), 'x');
    mkdirSync(path.join(cache, 'check-123', '1-1'), { recursive: true });
    writeFileSync(path.join(cache, 'check-123', '1-1', '000001.bmp'), 'x');
    const again = p.shot(['make'], { LOG: path.join(p.root, 'calls.jsonl') });
    check(again.code === 0 && /^g1-/.test(p.json('footage/bars/manifest.json').dir), `the make after it: ${again.code} ${again.out}`);
    const [a, b] = calls().map((c) => c.env);
    check(calls().length === 2 && a.out !== b.out && a.tmp !== b.tmp, `both runs were given one folder: ${a.out} and ${b?.out}`);
    check(path.dirname(path.dirname(a.out)) === cache && path.dirname(path.dirname(b.out)) === cache, `the scratch folders aren't the shot's: ${a.out}, ${b.out}`);
    check(readdirSync(cache).join() === 'check-123', `left in the shot's scratch: ${readdirSync(cache).join(', ')}`);
    check(/bars: current/.test(p.shot(['status']).out), 'status after it');
  } finally {
    // (only a process's own number: 0, which a line without one would give, names this test's whole group)
    if (Number.isInteger(program) && program > 0) try { process.kill(program); } catch { /* it ended */ }
    await Bun.sleep(200);
    p.done();
  }
});

test('a link among the files a program wrote: to a file, published as a file of the version\'s own; to a folder or to nothing, refused; a version with a link among its recorded files is stale', () => {
  // (a link to a file takes a right Windows gives few accounts; one to a folder, a junction, anyone can make there)
  const probe = mkdtempSync(path.join(os.tmpdir(), 'audara link probe-'));
  let fileLinks = true;
  try { writeFileSync(path.join(probe, 'a'), 'a'); symlinkSync(path.join(probe, 'a'), path.join(probe, 'b')); } catch { fileLinks = false; }
  rmSync(probe, { recursive: true, force: true });
  if (!fileLinks) console.log('  (this account can\'t make a link to a file: only links to a folder and to nothing are checked here)');
  for (const [kind, said] of [['folder', /wrote linked, a link to a folder/], ['deep', /wrote meta\/linked, a link to a folder/], ['nowhere', /wrote gone, a link that leads nowhere/]] as [string, RegExp][]) {
    const p = project();
    try {
      const r = p.shot(['make'], { LINK: kind });
      check(r.code === 1 && said.test(r.out), `a link to ${kind}: ${r.code} ${r.out}`);
      check(!existsSync(path.join(p.root, 'footage/bars')), `a link to ${kind}: something was published`);
    } finally { p.done(); }
  }
  // (a version whose recorded file is a link, one published before links were copied as files, or a file swapped
  // for a link since: it reads as there, and changes with what it leads to. Stale, and made again as a file)
  {
    const p = project();
    try {
      check(p.shot(['make'], { SIDE: '1' }).code === 0, 'make failed');
      const g1 = p.json('footage/bars/manifest.json').dir, side = path.join(p.root, 'footage/bars', g1, 'events.json');
      rmSync(side);
      symlinkSync(process.platform === 'win32' ? path.join(p.root, 'shots') : path.join(p.root, 'shots/bars/shot.json'), side, 'junction');
      check(existsSync(side), 'the link doesn\'t read as there: the check proves nothing');
      const status = p.shot(['status']).out;
      check(/stale: its frames aren't all there/.test(status), `a recorded file that is a link: ${status}`);
      const r = p.shot(['make'], { SIDE: '1' }), g2 = p.json('footage/bars/manifest.json').dir;
      check(r.code === 0 && g2 !== g1 && lstatSync(path.join(p.root, 'footage/bars', g2, 'events.json')).isFile(), `made again with a file of its own: ${r.code} ${g2} ${r.out}`);
      check(/bars: current/.test(p.shot(['status']).out), 'status after it');
    } finally { p.done(); }
  }
  if (!fileLinks) return;
  const p = project();
  try {
    const r = p.shot(['make'], { LINK: 'file' });
    check(r.code === 0, `a link to a file: ${r.code} ${r.out}`);
    const dir = p.json('footage/bars/manifest.json').dir;
    for (const f of ['camera.json', 'meta/cam.json']) {
      const at = path.join(p.root, 'footage/bars', dir, f);
      check(lstatSync(at).isFile() && readFileSync(at, 'utf8') === '{"fov": 40}', `${f} wasn't published as a file of its own, with what the link led to`);
    }
    check(p.json(`footage/bars/${dir}/made.json`).other.join() === 'camera.json,meta/cam.json', `other: ${p.json(`footage/bars/${dir}/made.json`).other}`);
    check(!existsSync(path.join(p.root, '.audara-cache', 'shots', 'bars')), 'the scratch folder, where the links led, is still there: the check proves nothing');
  } finally { p.done(); }
});

test('make says so when the project\'s render.ts is older than the check a --jobs render makes; not when it has it or there is none', () => {
  const p = project();
  try {
    const note = /scripts\/render\.ts is older than this script/;
    const none = p.shot(['make']);
    check(none.code === 0 && !note.test(none.out), `no render.ts: ${none.out}`);
    writeFileSync(path.join(p.root, 'scripts/render.ts'), '// a render.ts from before 0.17.0\n');
    const old = p.shot(['make', '--force']);
    check(old.code === 0 && note.test(old.out) && /--jobs/.test(old.out), `an older render.ts: ${old.out}`);
    cpSync(path.join(TEMPLATE, 'scripts/render.ts'), path.join(p.root, 'scripts/render.ts'));
    const now = p.shot(['make', '--force']);
    check(now.code === 0 && !note.test(now.out), `the template's render.ts: ${now.out}`);
  } finally { p.done(); }
});

// ------------------------------------------------------------------ a shot's draft and its final (0.22.0)
const TIERED = { ...RECIPE, command: [...RECIPE.command, '{tier}'], draft: { size: 0.5 } };
const REPO = path.resolve(import.meta.dir, '../..');
/** The commit of 0.21.0, the last release before tiers: a version its shot.ts made must stay current. */
const BEFORE_TIERS = '4511ef3';
const calls = (log: string) => { try { return readFileSync(log, 'utf8').trim().split(/\r?\n/).filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
const edit = (p: ReturnType<typeof project>, tag: string) => writeFileSync(path.join(p.root, 'shots/bars/draw.ts'), PROGRAM + `\n// ${tag}\n`);
const start = (p: ReturnType<typeof project>, args: string[], env: Record<string, string> = {}) =>
  Bun.spawn(['bun', path.join(p.root, 'scripts', 'shot.ts'), ...args], { cwd: p.root, env: { ...process.env, ...env }, stdout: 'pipe', stderr: 'pipe', stdin: 'ignore' });
const output = async (r: ReturnType<typeof start>) => `${await new Response(r.stdout as ReadableStream).text()}${await new Response(r.stderr as ReadableStream).text()}`;
async function until(what: string, ok: () => boolean, ms = 60_000) {
  for (const end = Date.now() + ms; !ok(); await Bun.sleep(100)) if (Date.now() > end) throw new Error(`timed out waiting for ${what}`);
}
const isAlive = (pid: number) => { try { process.kill(pid, 0); return true; } catch (e) { return (e as NodeJS.ErrnoException).code === 'EPERM'; } };
function killTree(pid: number) {
  if (process.platform === 'win32') Bun.spawnSync(['taskkill', '/PID', String(pid), '/T', '/F'], { stdout: 'ignore', stderr: 'ignore' });
  else try { process.kill(pid, 'SIGKILL'); } catch {}
}
const pngSize = (file: string) => { const b = readFileSync(file); return `${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`; };
/** The folders kept from finals whose makes were ended, and the frames a make of each would keep: those in its frames/, and those its runs' records name. */
const stores = (p: ReturnType<typeof project>) => { try { const c = path.join(p.root, '.audara-cache/shots/bars'); return readdirSync(c).filter((d) => d.startsWith('final-')).map((d) => path.join(c, d)); } catch { return []; } };
const recorded = (d: string) => readdirSync(d).filter((r) => /^run-.+\.json$/.test(r)).flatMap((r) => { try { return Object.keys(JSON.parse(readFileSync(path.join(d, r), 'utf8')).files ?? {}); } catch { return []; } });
const keptFrames = (p: ReturnType<typeof project>) => stores(p).flatMap((d) => { try { return [...(existsSync(path.join(d, 'frames')) ? readdirSync(path.join(d, 'frames')) : []), ...recorded(d)]; } catch { return []; } }).filter((f) => /^\d{6}\.(?:bmp|jpg)$/.test(f)).length;
/**
 * A final of `bars` started and ended (its make and program killed) once `n` frames (?:is|are) kept: a frame is kept once
 * a look saw it whole (two looks, 10 s apart), so its frames take 4 s each, by default, and the run outlasts them.
 */
async function endedFinal(p: ReturnType<typeof project>, n: number, args: string[] = [], env: Record<string, string> = {}) {
  const run = start(p, ['make', '--final', ...args], { FRAME_MS: '4000', ...env });
  await until(`${n} frames of the final`, () => keptFrames(p) >= n, 120_000);
  killTree(run.pid);
  await run.exited;
}
/** A project whose shot `bars` reads its cue, shots/bars/cue.txt, for each frame (with CUE: 'cue.txt'). */
const cueProject = (frames = 24) => { const p = project({ ...TIERED, frames }); writeFileSync(path.join(p.root, 'shots/bars/cue.txt'), '200'); return p; };
const setCue = (p: ReturnType<typeof project>, v: string) => writeFileSync(path.join(p.root, 'shots/bars/cue.txt'), v);
/** The folder of the version on screen. */
const published = (p: ReturnType<typeof project>) => path.join(p.root, 'footage/bars', p.json('footage/bars/manifest.json').dir);
/** When a process started, asked as shot.ts asks. */
const startOf = (pid: number) => {
  const r = process.platform === 'win32'
    ? Bun.spawnSync(['powershell', '-NoProfile', '-NonInteractive', '-Command', `(Get-Process -Id ${pid} -ErrorAction Stop).StartTime.ToFileTimeUtc()`], { stdout: 'pipe', stderr: 'ignore', stdin: 'ignore' })
    : Bun.spawnSync(['ps', '-o', 'lstart=', '-p', String(pid)], { stdout: 'pipe', stderr: 'ignore', stdin: 'ignore' });
  return r.stdout.toString().trim();
};

test('a version made by 0.21.0\'s shot.ts stays current under this one; a recipe without tiers keys, records and publishes as it did, and its program gets no tier', () => {
  const old = Bun.spawnSync(['git', 'show', `${BEFORE_TIERS}:skills/code-video/assets/template-webgl/scripts/shot.ts`], { cwd: REPO, stdout: 'pipe', stderr: 'pipe' });
  if (old.exitCode !== 0) { console.log(`  (no commit ${BEFORE_TIERS} in this clone: skipped)`); return; }
  const p = project();
  const log = path.join(p.root, 'calls.jsonl');
  try {
    writeFileSync(path.join(p.root, 'scripts/shot.ts'), old.stdout);
    check(p.shot(['make'], { SIDE: '1' }).code === 0, 'make with 0.21.0\'s shot.ts failed');
    const manifest = path.join(p.root, 'footage/bars/manifest.json'), before = readFileSync(manifest, 'utf8');
    const g1 = p.json('footage/bars/manifest.json').dir, made1 = p.json(`footage/bars/${g1}/made.json`);
    cpSync(path.join(TEMPLATE, 'scripts/shot.ts'), path.join(p.root, 'scripts/shot.ts'));
    check(/bars: current \(g1-/.test(p.shot(['status']).out), `status under this shot.ts: ${p.shot(['status']).out}`);
    const again = p.shot(['make'], { SIDE: '1' });
    check(/nothing to make/.test(again.out) && readFileSync(manifest, 'utf8') === before, `a make under this shot.ts: ${again.out}`);
    check(p.shot(['make', '--final'], { SIDE: '1' }).out.includes('nothing to make'), '--final on a recipe without tiers changes nothing');
    const forced = p.shot(['make', '--force'], { SIDE: '1', LOG: log });
    check(forced.code === 0, `make --force: ${forced.out}`);
    const g2 = p.json('footage/bars/manifest.json').dir, made2 = p.json(`footage/bars/${g2}/made.json`);
    check(made2.key === made1.key && Object.keys(made2).join() === Object.keys(made1).join(), `the record: ${Object.keys(made2).join()} against ${Object.keys(made1).join()}, keys ${made2.key === made1.key}`);
    check(readFileSync(manifest, 'utf8') === before.split(g1).join(g2), 'the manifest differs from 0.21.0\'s by more than its version');
    const c = calls(log)[0];
    check(c.env.tier === undefined && c.env.inputs && c.argv.length === 6, `the program's tier: ${JSON.stringify(c.env)}`);
    check(!/over the last minute|preparing/.test(forced.out), `a short make says how far it is: ${forced.out}`);
  } finally { p.done(); }
});

test('a recipe with "draft": a plain make makes its draft at that fraction of the size, given {tier} and AUDARA_SHOT_TIER; make --final the final, from the same inputs; a final satisfies a plain make; --force keeps the tier', () => {
  const p = project(TIERED);
  const log = path.join(p.root, 'calls.jsonl');
  try {
    const d = p.shot(['make'], { LOG: log });
    check(d.code === 0 && /bars is a draft: bun scripts\/shot\.ts make --final bars/.test(d.out), `make: ${d.out}`);
    const man = p.json('footage/bars/manifest.json'), rec = p.json(`footage/bars/${man.dir}/made.json`);
    check(man.tier === 'draft' && man.size.join('x') === '32x18' && man.proxy === false && man.scale === 1 && /^[0-9a-f]{64}$/.test(man.source), `manifest ${JSON.stringify(man)}`);
    check(rec.tier === 'draft' && rec.proxy === false && rec.source === man.source && !existsSync(path.join(p.root, 'footage/bars', man.dir, 'proxy')), 'a draft at the proxy\'s size has a proxy');
    const c1 = calls(log)[0];
    check(c1.argv.at(-1) === 'draft' && c1.env.tier === 'draft' && c1.env.scale === '0.5' && c1.env.width === '32' && c1.env.height === '18' && c1.env.inputs === man.source, `the draft's run: ${JSON.stringify(c1)}`);
    const st = p.shot(['status']).out;
    check(/bars: current \(g1-[0-9a-f]+, its draft, 12 frames at 32x18/.test(st) && /make --final bars before the final render/.test(st), `status: ${st}`);
    check(/nothing to make/.test(p.shot(['make']).out), 'a second plain make');
    const f = p.shot(['make', '--final'], { LOG: log });
    const man2 = p.json('footage/bars/manifest.json'), c2 = calls(log)[1];
    check(f.code === 0 && man2.tier === 'final' && man2.size.join('x') === '64x36' && man2.proxy.join('x') === '32x18' && man2.source === man.source, `final: ${f.out} ${JSON.stringify(man2)}`);
    check(c2.argv.at(-1) === 'final' && c2.env.tier === 'final' && c2.env.scale === '1' && c2.env.inputs === c1.env.inputs, `the final's run: ${JSON.stringify(c2)}`);
    check(/nothing to make/.test(p.shot(['make']).out) && /nothing to make/.test(p.shot(['make', '--final']).out) && p.json('footage/bars/manifest.json').dir === man2.dir, 'a final of these inputs is current for a plain make');
    check(p.shot(['make', '--force'], { LOG: log }).code === 0 && calls(log).at(-1).env.tier === 'final' && p.json('footage/bars/manifest.json').tier === 'final', '--force made another tier than the one on screen');
    check(p.shot(['check', 'bars', '--n', '2']).code === 0, 'check of a final');
    // (the recipe's own fields alone: the manifest written again, its tier and source kept)
    writeFileSync(path.join(p.root, 'shots/bars/shot.json'), JSON.stringify({ ...TIERED, manifest: { title: 'a bar' } }));
    const t = p.shot(['make']);
    const man3 = p.json('footage/bars/manifest.json');
    check(/manifest written again/.test(t.out) && man3.title === 'a bar' && man3.tier === 'final' && man3.source === man.source, `a title alone: ${t.out} ${JSON.stringify(man3)}`);
  } finally { p.done(); }
});

test('a shot\'s draft is never scaled: --scale goes with --final and sticks, a draft keeps the final\'s scale (also when its record is lost); a draft bigger than a proxy has one; {tier} or a bad "draft" refused', () => {
  const p = project(TIERED);
  try {
    const r = p.shot(['make', '--scale', '2']);
    check(r.code === 1 && /never scaled/.test(r.out) && /make --final --scale 2 bars/.test(r.out), `--scale alone: ${r.out}`);
    check(p.shot(['make', '--final', '--scale', '2']).code === 0 && p.json('footage/bars/manifest.json').size.join('x') === '128x72', 'make --final --scale 2');
    edit(p, 'b');
    check(p.shot(['make']).code === 0, 'a draft after a 2x final');
    const d = p.json('footage/bars/manifest.json');
    check(d.tier === 'draft' && d.size.join('x') === '32x18' && d.scale === 2 && p.json(`footage/bars/${d.dir}/made.json`).scale === 2, `the draft: ${JSON.stringify(d)}`);
    rmSync(path.join(p.root, 'footage/bars', d.dir, 'made.json'));
    check(p.shot(['make', '--final']).code === 0 && p.json('footage/bars/manifest.json').size.join('x') === '128x72', 'the final after a draft whose record is lost, at the scale its manifest says');
    writeFileSync(path.join(p.root, 'shots/bars/shot.json'), JSON.stringify({ ...TIERED, draft: { size: 0.75 } }));
    edit(p, 'c');
    check(p.shot(['make']).code === 0, 'a draft at 0.75');
    const big = p.json('footage/bars/manifest.json');
    check(big.size.join('x') === '48x27' && big.proxy.join('x') === '32x18' && readdirSync(path.join(p.root, 'footage/bars', big.dir, 'proxy')).length === 12, `a draft bigger than a proxy: ${JSON.stringify(big)}`);
    for (const [recipe, says] of [
      [{ ...RECIPE, command: [...RECIPE.command, '{tier}'] }, /asks for \{tier\}, which only a recipe with two tiers gets/],
      [{ ...TIERED, draft: { size: 1.5 } }, /"draft" must be \{ "size"/],
      [{ ...TIERED, draft: 0.5 }, /"draft" must be \{ "size"/],
      [{ ...TIERED, check: { max: 1 } }, /"check" must be/],
    ] as [object, RegExp][]) {
      writeFileSync(path.join(p.root, 'shots/bars/shot.json'), JSON.stringify(recipe));
      const bad = p.shot(['make']);
      check(bad.code === 1 && says.test(bad.out), `${JSON.stringify(recipe)}: ${bad.out}`);
    }
  } finally { p.done(); }
});

test('"draft": { "size": 1 }: a draft of its final\'s size with fewer samples is still a draft, never taken for the final; samples in the command make the shot stale when they change, in "manifest" they change no frame', () => {
  // (a program that says what it drew: a bar averaged over its samples, the final's from the command, a draft's one)
  const BLUR = String.raw`
import { writeFileSync } from 'node:fs';
const [out, first, last, w, h, tier, finalSamples] = process.argv.slice(2), W = +w, H = +h, n = tier === 'final' ? +finalSamples : 1, row = (W * 3 + 3) & ~3;
for (let k = +first; k <= +last; k++) {
  const px = Buffer.alloc(54 + row * H);
  px.write('BM'); px.writeUInt32LE(px.length, 2); px.writeUInt32LE(54, 10); px.writeUInt32LE(40, 14); px.writeInt32LE(W, 18); px.writeInt32LE(H, 22); px.writeUInt16LE(1, 26); px.writeUInt16LE(24, 28);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let on = 0; for (let s = 0; s < n; s++) if (Math.abs(x - 3 * k - 6 * s / n) < 4) on++; px.fill(20 + 220 * on / n, 54 + y * row + x * 3, 57 + y * row + x * 3); }
  writeFileSync(out + '/' + String(k).padStart(6, '0') + '.bmp', px);
}
writeFileSync(out + '/drew.json', JSON.stringify({ width: W, height: H, samples: n }));`;
  const recipe = (samples: number, more: object = {}) => ({ ...RECIPE, command: ['bun', 'blur.ts', '{out}', '{first}', '{last}', '{width}', '{height}', '{tier}', String(samples)], draft: { size: 1 }, ...more });
  const p = project(recipe(16)), at = path.join(p.root, 'shots/bars/shot.json');
  const now = () => { const m = p.json('footage/bars/manifest.json'); return { ...m, drew: p.json(`footage/bars/${m.dir}/drew.json`) }; };
  try {
    writeFileSync(path.join(p.root, 'shots/bars/blur.ts'), BLUR);
    check(p.shot(['make']).code === 0, 'the draft');
    const d = now();
    check(d.tier === 'draft' && d.size.join() === RECIPE.size.join() && d.drew.samples === 1, `the draft: ${JSON.stringify(d)}`);
    check(p.shot(['make', '--final']).code === 0, 'the final');
    const f = now();
    check(f.tier === 'final' && f.size.join() === d.size.join() && f.dir !== d.dir && f.drew.samples === 16, `the final, of the draft's size: ${JSON.stringify(f)}`);
    // (the two to compare, frame by frame: the draft's version stays until the next make)
    const tier = (dir: string) => p.json(`footage/bars/${dir}/made.json`).tier + readdirSync(path.join(p.root, 'footage/bars', dir, 'full')).length;
    check(tier(d.dir) === `draft${RECIPE.frames}` && tier(f.dir) === `final${RECIPE.frames}`, `both versions: ${tier(d.dir)}, ${tier(f.dir)}`);
    writeFileSync(at, JSON.stringify(recipe(16, { manifest: { samples: 64 } })));
    check(p.shot(['make', '--final']).code === 0 && now().dir === f.dir && now().drew.samples === 16, 'samples written in "manifest": the same frames');
    writeFileSync(at, JSON.stringify(recipe(32)));
    check(/bars: stale/.test(p.shot(['status']).out) && p.shot(['make', '--final']).code === 1, `more samples asked of the final: ${p.shot(['status']).out}`);
    check(p.shot(['make']).code === 0 && p.shot(['make', '--final']).code === 0 && now().drew.samples === 32, `the final again: ${JSON.stringify(now())}`);
  } finally { p.done(); }
});
test('make --final refuses while the version on screen was made from other inputs, naming the draft to show first; --unreviewed makes it anyway; with nothing published it proceeds', () => {
  const p = project(TIERED);
  try {
    check(p.shot(['make', '--final']).code === 0 && p.json('footage/bars/manifest.json').tier === 'final', 'a first final with nothing published');
    edit(p, 'b');
    const manifest = readFileSync(path.join(p.root, 'footage/bars/manifest.json'), 'utf8');
    const r = p.shot(['make', '--final']);
    check(r.code === 1 && /was made from other inputs than these \(shots\/bars\/draw\.ts changed\)/.test(r.out) && /make its draft and show it first \(bun scripts\/shot\.ts make bars/.test(r.out) && /--unreviewed/.test(r.out), `refusal: ${r.out}`);
    check(readFileSync(path.join(p.root, 'footage/bars/manifest.json'), 'utf8') === manifest, 'the refusal changed the shot');
    check(p.shot(['make']).code === 0 && p.json('footage/bars/manifest.json').tier === 'draft', 'the draft of the new inputs');
    check(p.shot(['make', '--final']).code === 0 && p.json('footage/bars/manifest.json').tier === 'final', 'the final of the draft shown');
    edit(p, 'c');
    check(p.shot(['make', '--final', '--unreviewed']).code === 0 && p.json('footage/bars/manifest.json').tier === 'final', '--unreviewed');
    const alone = p.shot(['make', '--unreviewed']);
    check(alone.code === 1 && /goes with make --final/.test(alone.out), `--unreviewed without --final: ${alone.out}`);
  } finally { p.done(); }
});

test('make --final with the record of the version on screen gone: its manifest\'s "source", fps, frames and sizes stand in (a 1x size changed with the draft\'s fraction, its pixels as they were, too), and one without "source" asks for the draft first; --unreviewed makes it anyway; make --force makes the final on screen again, at its scale', () => {
  const p = project(TIERED);
  try {
    check(p.shot(['make']).code === 0, 'the draft');
    const d = p.json('footage/bars/manifest.json'), manifest = readFileSync(path.join(p.root, 'footage/bars/manifest.json'), 'utf8');
    check(JSON.stringify(d.size1x) === '[64,36]' && JSON.stringify(d.size) === '[32,18]', `the draft's manifest: ${manifest}`);
    rmSync(path.join(p.root, 'footage/bars', d.dir, 'made.json'));
    writeFileSync(path.join(p.root, 'shots/bars/shot.json'), JSON.stringify({ ...TIERED, fps: 25 }));
    const fps = p.shot(['make', '--final']);
    check(fps.code === 1 && /\(its fps changed\), so nobody has seen/.test(fps.out), `another rate: ${fps.out}`);
    // (twice the size and half the fraction: the draft's pixels stay 32x18, what a final would show doesn't)
    writeFileSync(path.join(p.root, 'shots/bars/shot.json'), JSON.stringify({ ...TIERED, size: [128, 72], draft: { size: 0.25 } }));
    const size = p.shot(['make', '--final']);
    check(size.code === 1 && /\(its size changed\), so nobody has seen/.test(size.out), `another 1x size, the draft's pixels as they were: ${size.out}`);
    writeFileSync(path.join(p.root, 'shots/bars/shot.json'), JSON.stringify(TIERED));
    edit(p, 'b');
    const r = p.shot(['make', '--final']);
    check(r.code === 1 && new RegExp(`\\(${d.dir}, its draft, 12 frames at 32x18\\) was made from other inputs than these \\(its inputs changed: its record, footage/bars/${d.dir}/made\\.json, isn't there to say which\\)`).test(r.out) && /make its draft and show it first \(bun scripts\/shot\.ts make bars/.test(r.out) && /--unreviewed/.test(r.out), `other inputs: ${r.out}`);
    check(readFileSync(path.join(p.root, 'footage/bars/manifest.json'), 'utf8') === manifest, 'a refusal changed the shot');
    check(p.shot(['make', '--final', '--unreviewed']).code === 0 && p.json('footage/bars/manifest.json').tier === 'final', '--unreviewed');
    // (a final at 2x, its record gone: --force reads its tier and scale from its manifest)
    check(p.shot(['make', '--final', '--scale', '2']).code === 0, 'the final at 2x');
    const f = p.json('footage/bars/manifest.json');
    rmSync(path.join(p.root, 'footage/bars', f.dir, 'made.json'));
    const force = p.shot(['make', '--force']);
    const after = p.json('footage/bars/manifest.json');
    check(force.code === 0 && after.dir !== f.dir && after.tier === 'final' && after.scale === 2 && JSON.stringify(after.size) === '[128,72]', `--force with the record gone: ${force.out} ${JSON.stringify(after)}`);
  } finally { p.done(); }
  const q = project();
  try {
    check(q.shot(['make']).code === 0, 'a shot without tiers');
    rmSync(path.join(q.root, 'footage/bars', q.json('footage/bars/manifest.json').dir, 'made.json'));
    writeFileSync(path.join(q.root, 'shots/bars/shot.json'), JSON.stringify(TIERED));
    const r = q.shot(['make', '--final']);
    check(r.code === 1 && /can't say what it was made from \(its record, footage\/bars\/g1-[0-9a-f]{8}\/made\.json, isn't there, and its manifest has no "source"\)/.test(r.out), `a manifest without "source": ${r.out}`);
    check(q.shot(['make']).code === 0 && q.shot(['make', '--final']).code === 0 && q.json('footage/bars/manifest.json').tier === 'final', 'its draft, then its final');
  } finally { q.done(); }
});

test('a version kept with the same inputs is published again, nothing rendered (an edit undone); prune keeps the newest final through later drafts', () => {
  const p = project(TIERED);
  const log = path.join(p.root, 'calls.jsonl');
  try {
    check(p.shot(['make']).code === 0 && p.shot(['make', '--final']).code === 0, 'draft and final of A');
    const gA = p.json('footage/bars/manifest.json').dir;
    for (const tag of ['b', 'c', 'd']) { edit(p, tag); check(p.shot(['make']).code === 0, `draft ${tag}`); }
    check(p.versions().includes(gA) && p.versions().length === 3, `the final of A pruned: ${p.versions().join(', ')}`);
    writeFileSync(path.join(p.root, 'shots/bars/draw.ts'), PROGRAM);
    const r = p.shot(['make'], { LOG: log });
    check(r.code === 0 && /kept from a make of these same inputs, is on screen again: nothing to render/.test(r.out) && p.json('footage/bars/manifest.json').dir === gA && !calls(log).length, `the edits undone: ${r.out}`);
    check(/bars: current \(g\d+-[0-9a-f]+, final/.test(p.shot(['status']).out), 'status after it');
  } finally { p.done(); }
});

test('a final whose make was ended keeps its frames: status says so, and the next make of that final renders only those missing, to the same pixels', async () => {
  const p = project(TIERED);
  const log = path.join(p.root, 'calls.jsonl');
  try {
    check(p.shot(['make']).code === 0, 'the draft');
    const first = start(p, ['make', '--final'], { LOG: log, FRAME_MS: '4000' });
    await until('five frames of the final', () => keptFrames(p) >= 5, 120_000);
    killTree(first.pid);
    await first.exited;
    // (elsewhere than Windows the program outlives its make: the next make ends it first)
    const st = p.shot(['status']).out;
    check(/a make of a final at scale 1 was ended with \d+ frames? made: bun scripts\/shot\.ts make --final --scale 1 bars renders only the rest/.test(st), `status: ${st}`);
    const r = p.shot(['make', '--final'], { LOG: log });
    const m = /(\d+) of its 12 frames (?:is|are) kept/.exec(r.out), last = calls(log).at(-1);
    check(r.code === 0 && m && +m[1]! >= 4 && last.first === +m[1]! + 1 && last.last === 12, `the make after it: ${r.out} ${JSON.stringify(last)}`);
    check(p.json('footage/bars/manifest.json').tier === 'final' && !stores(p).length, 'the final\'s frames weren\'t removed once it was published');
    check(p.shot(['check', 'bars', '--n', '3']).code === 0, 'check of a final made in two runs');
  } finally { p.done(); }
});

test('an input changed while the program runs ends it within seconds, saying at which frame, and publishes nothing; a final keeps the frames written before the change for those inputs, none after it', async () => {
  const p = project(TIERED);
  const log = path.join(p.root, 'calls.jsonl'), cue = path.join(p.root, 'shots/bars/cue.txt');
  try {
    writeFileSync(cue, '200');
    check(p.shot(['make'], { CUE: 'cue.txt' }).code === 0, 'the draft');
    const manifest = readFileSync(path.join(p.root, 'footage/bars/manifest.json'), 'utf8');
    const run = start(p, ['make', '--final'], { LOG: log, FRAME_MS: '2500', CUE: 'cue.txt' });
    await until('the program', () => calls(log).length > 0);
    const t0 = Date.now();
    // (after the make's first look at its inputs, 10 s in, found them as they were; the program reads the cue for
    // each frame, so the frames it writes from here show the new one)
    await Bun.sleep(12_000);
    writeFileSync(cue, '120');
    const code = await run.exited, out = await output(run);
    check(code === 1 && /changed while it was being made \(shots\/bars\/cue\.txt changed\), at \d+ of 12 frames: its program was ended and nothing was published/.test(out), `${code} ${out}`);
    // (its next look, 20 s in, ends it: the program alone would run 30 s)
    check(Date.now() - t0 < 26_000, `it took ${Date.now() - t0} ms, the program's whole run`);
    await Bun.sleep(500);
    check(!isAlive(calls(log)[0].pid), 'the program runs on');
    check(readFileSync(path.join(p.root, 'footage/bars/manifest.json'), 'utf8') === manifest, 'something was published');
    check(!existsSync(path.join(p.root, '.audara-cache/shots/bars.progress.json')) && !existsSync(path.join(p.root, '.audara-cache/shots/bars.lock')), 'progress or lock left');
    writeFileSync(cue, '200');
    const r = p.shot(['make', '--final'], { LOG: log, CUE: 'cue.txt' });
    const m = /(\d+) of its 12 frames (?:is|are) kept from a make of this final that was ended/.exec(r.out);
    check(r.code === 0 && m && +m[1]! >= 1 && +m[1]! <= 4, `the inputs back: ${r.out}`);
    // (every frame of the final as these inputs draw it: none written after the change was kept)
    const c = p.shot(['check', 'bars', '--n', '12'], { CUE: 'cue.txt' });
    check(c.code === 0, `check of the final made from kept frames: ${c.out}`);
  } finally { p.done(); }
});

test('a cue saved and undone between two looks ends the run and draws again what it drew since: the final matches a clean render of every frame', async () => {
  const p = cueProject(24);
  const log = path.join(p.root, 'calls.jsonl');
  try {
    check(p.shot(['make'], { CUE: 'cue.txt' }).code === 0, 'the draft');
    const run = start(p, ['make', '--final'], { LOG: log, FRAME_MS: '1000', CUE: 'cue.txt' });
    await until('the program', () => calls(log).length > 0);
    // (after the make's first look, 10 s in: another cue at 12 s, the cue as it was at 16 s, both before its next look)
    await Bun.sleep(12_000); setCue(p, '120'); await Bun.sleep(4_000); setCue(p, '200');
    const code = await run.exited, out = await output(run);
    check(code === 0 && /its recipe or inputs were written while it was being made \(shots\/bars\/cue\.txt\), their bytes as they were/.test(out), `the make: ${code} ${out}`);
    const runs = calls(log);
    check(runs.length === 2 && runs[1].first > 1 && runs[1].last === 24, `its runs: ${runs.map((c) => `${c.first}..${c.last}`).join(', ')}`);
    const c = p.shot(['check', 'bars', '--n', '24'], { CUE: 'cue.txt' });
    check(c.code === 0, `check of every frame: ${c.out}`);
  } finally { p.done(); }
});

test('frames whose times are set back (a copy keeping its source\'s time) are kept only when a look saw them before the change', async () => {
  const p = cueProject(60);
  const log = path.join(p.root, 'calls.jsonl');
  try {
    check(p.shot(['make'], { CUE: 'cue.txt' }).code === 0, 'the draft');
    const run = start(p, ['make', '--final'], { LOG: log, FRAME_MS: '1000', CUE: 'cue.txt', OLDTIME: '1' });
    await until('the program', () => calls(log).length > 0);
    await Bun.sleep(25_000); setCue(p, '120');
    const code = await run.exited, out = await output(run);
    check(code === 1 && /changed while it was being made/.test(out), `the make: ${code} ${out}`);
    setCue(p, '200');
    const r = p.shot(['make', '--final'], { CUE: 'cue.txt', OLDTIME: '1' });
    const m = /(\d+) of its 60 frames (?:is|are) kept/.exec(r.out);
    check(r.code === 0 && m && +m[1]! <= 25, `the make after: ${r.out}`);
    const c = p.shot(['check', 'bars', '--n', '60'], { CUE: 'cue.txt' });
    check(c.code === 0, `check of every frame: ${c.out}`);
  } finally { p.done(); }
});

test('files a run wrote under a rejected cue reach no final, the run having finished before the next look', async () => {
  const p = cueProject(20);
  const log = path.join(p.root, 'calls.jsonl');
  try {
    check(p.shot(['make'], { CUE: 'cue.txt', EVENTS: '1' }).code === 0, 'the draft');
    // (20 frames at 1.3 s: the run ends at about 26 s, after the cue changed at 22.5 s and before the look at 30 s)
    const run = start(p, ['make', '--final'], { LOG: log, FRAME_MS: '1300', CUE: 'cue.txt', EVENTS: '1' });
    await until('the program', () => calls(log).length > 0);
    await Bun.sleep(22_500); setCue(p, '120');
    const code = await run.exited, out = await output(run);
    check(code === 1 && /changed while it was being made/.test(out) && !/its program was ended/.test(out), `the make: ${code} ${out}`);
    setCue(p, '200');
    const r = p.shot(['make', '--final'], { CUE: 'cue.txt', EVENTS: '1' });
    check(r.code === 0 && /of its 20 frames (?:is|are) kept/.test(r.out), `the make after: ${r.out}`);
    const ev = path.join(published(p), 'events');
    check(!existsSync(ev), `events of the rejected cue published: ${existsSync(ev) ? readdirSync(ev).join(', ') : ''}`);
    const c = p.shot(['check', 'bars', '--n', '20'], { CUE: 'cue.txt' });
    check(c.code === 0, `check of every frame: ${c.out}`);
  } finally { p.done(); }
});

test('kills with frames in flight keep no cut or wrong frame, and the final ends whole', async () => {
  const p = cueProject(60);
  try {
    check(p.shot(['make'], { CUE: 'cue.txt' }).code === 0, 'the draft');
    let was = 0;
    for (const at of [33_000, 38_500]) {
      // (1.5 s a frame, its second half written 0.5 s after its first: one is often half written when the make is killed)
      const run = start(p, ['make', '--final'], { FRAME_MS: '1000', SLOWWRITE: '500', CUE: 'cue.txt' });
      await Promise.race([run.exited, Bun.sleep(at)]);
      killTree(run.pid);
      await run.exited;
      const m = /ended with (\d+) frames? made/.exec(p.shot(['status']).out), kept = m ? +m[1]! : 0;
      check(kept >= 1 && kept >= was, `kept after a kill at ${at} ms: ${kept} (${was} before)`);
      was = kept;
    }
    const r = p.shot(['make', '--final'], { CUE: 'cue.txt' });
    check(r.code === 0 && /of its 60 frames (?:is|are) kept/.test(r.out), `the make after: ${r.out}`);
    const c = p.shot(['check', 'bars', '--n', '60'], { CUE: 'cue.txt' });
    check(c.code === 0, `check of every frame: ${c.out}`);
  } finally { p.done(); }
});

test('a draft whose input is saved with the same bytes while it runs restarts its run, says so, and publishes a whole draft', async () => {
  const p = cueProject(24);
  const log = path.join(p.root, 'calls.jsonl');
  try {
    const run = start(p, ['make'], { LOG: log, FRAME_MS: '1000', CUE: 'cue.txt' });
    await until('the program', () => calls(log).length > 0);
    await Bun.sleep(14_000); setCue(p, '200');
    const code = await run.exited, out = await output(run);
    check(code === 0 && /its recipe or inputs were written while it was being made \(shots\/bars\/cue\.txt\), their bytes as they were: its program was ended, and the \d+ frames? not seen whole before then (?:is|are) made again/.test(out) && p.json('footage/bars/manifest.json').tier === 'draft', `the draft: ${code} ${out}`);
    const runs = calls(log);
    check(runs.length === 2 && runs[1].first > 1 && runs[1].last === 24, `its runs: ${runs.map((c) => `${c.first}..${c.last}`).join(', ')}`);
    const c = p.shot(['check', 'bars', '--n', '24'], { CUE: 'cue.txt' });
    check(c.code === 0, `check of every frame: ${c.out}`);
  } finally { p.done(); }
});

test('a program that saves an input of its own at every frame ends the make after three runs that keep no frame', async () => {
  const p = cueProject(24);
  try {
    const t = Date.now(), r = p.shot(['make'], { FRAME_MS: '500', CUE: 'cue.txt', REWRITE: 'cue.txt' });
    check(r.code === 1 && /three runs in a row kept no frame, its recipe or inputs written each time, their bytes as they were \(shots\/bars\/cue\.txt\)/.test(r.out) && /\{tmp\}/.test(r.out) && Date.now() - t < 60_000, `${r.code} in ${Date.now() - t} ms: ${r.out}`);
    check(!existsSync(path.join(p.root, 'footage/bars/manifest.json')), 'something was published');
  } finally { p.done(); }
});

test('a final made in more than one run names the files named for no frame it publishes from its last run; one made in one run says nothing', async () => {
  const p = project(TIERED);
  try {
    const d = p.shot(['make'], { CAMRANGE: '1' });
    check(d.code === 0 && !/more than one run/.test(d.out), `the draft: ${d.out}`);
    await endedFinal(p, 4, [], { CAMRANGE: '1' });
    const r = p.shot(['make', '--final'], { CAMRANGE: '1' });
    check(r.code === 0 && /this final was made in more than one run, so camera\.json, named for no frame, is the last run's that ended well: a run asked for some of the frames writes such a file for the whole shot, all 12 frames/.test(r.out), `the resumed final: ${r.out}`);
  } finally { p.done(); }
});

test('a frame is kept with the file named by its number written seconds after it, or not at all', async () => {
  const p = project(TIERED);
  try {
    check(p.shot(['make']).code === 0, 'the draft');
    for (const n of [3, 5]) await endedFinal(p, n, [], { PERFRAME: '1', FRAME_MS: '1000', CAMLATE: '3000' });
    // (every frame a make of it would keep has its camera beside it, in frames/ or in its run's record)
    for (const d of stores(p)) {
      const named = new Set<string>(recorded(d));
      try { for (const f of readdirSync(path.join(d, 'frames'))) named.add(f); for (const f of readdirSync(path.join(d, 'frames', 'cam'))) named.add(`cam/${f}`); } catch {}
      const frames = [...named].filter((f) => /^\d{6}\.bmp$/.test(f));
      check(frames.length >= 5 && frames.every((f) => named.has(`cam/${f.slice(0, 6)}.json`)), `a frame kept without its camera: ${[...named].sort().join(', ')}`);
    }
    const r = p.shot(['make', '--final'], { PERFRAME: '1' });
    check(r.code === 0, `make --final: ${r.out}`);
    const cams = readdirSync(path.join(published(p), 'cam'));
    check(cams.length === 12, `cam/: ${cams.join(', ')}`);
  } finally { p.done(); }
});

test('a frame cut short and left so for longer than two looks is kept, but the whole shot\'s check finds it: that frame alone is removed with its own files, said, and made again, the frames rendered meanwhile kept', async () => {
  const p = project(TIERED);
  const log = path.join(p.root, 'calls.jsonl');
  try {
    check(p.shot(['make']).code === 0, 'the draft');
    // (its first half written, then 40 s before the rest: two looks find it as it was)
    await endedFinal(p, 1, [], { FRAME_MS: '0', SLOWWRITE: '40000', PERFRAME: '1' });
    const r = p.shot(['make', '--final'], { LOG: log, PERFRAME: '1', RANGEFILE: '1' });
    check(r.code === 0 && /bars: frame 1 of this final didn't read as whole \(.+\): removed with its own files and made again/.test(r.out), `the resume: ${r.code} ${r.out}`);
    const runs = calls(log).map((c) => `${c.first}-${c.last}`);
    check(runs.join(' ') === '2-12 1-1', `the runs of the resume: ${runs.join(' ')}`);
    check(readdirSync(path.join(published(p), 'full')).length === 12 && readdirSync(path.join(published(p), 'cam')).length === 12, 'the version published');
    // (the files for the whole shot are the last run's that ended well: one the run before wrote and it didn't goes)
    const files = readdirSync(published(p));
    check(files.includes('range-1-1.json') && !files.includes('range-2-12.json'), `the files for the whole shot: ${files.join(', ')}`);
    check(p.shot(['check', 'bars', '--n', '3']).code === 0, 'check');
  } finally { p.done(); }
});

test('a final whose frames each read whole, but not as one sequence, is kept: ffprobe failing once on the sequence, the make reads it again and publishes; failing each time, it stops with its frames kept and says how to render them all again; the frames a run wrote, read once more, and failing again kept for the next make', () => {
  // (ffprobe on the PATH before the real one: on the sequence of the frames kept, frames/%06d, or those a run wrote,
  // run-<id>/%06d with PROBEAT=/run-, it fails as on an I/O error, once or always)
  const real = Bun.which('ffprobe');
  check(real, 'ffprobe is not on the PATH');
  const shim = mkdtempSync(path.join(os.tmpdir(), 'ffprobe shim '));
  writeFileSync(path.join(shim, 'shim.ts'), `const a = process.argv.slice(2), mark = ${JSON.stringify(path.join(shim, 'failed'))};
if (a.includes('image2') && a.some((x) => x.replaceAll('\\\\', '/').includes(process.env.PROBEAT || '/frames/%06d')) && process.env.PROBEFAIL && (process.env.PROBEFAIL === 'always' || !require('node:fs').existsSync(mark))) { require('node:fs').writeFileSync(mark, 'x'); console.error('Input/output error'); process.exit(1); }
const r = Bun.spawnSync([${JSON.stringify(real)}, ...a], { stdout: 'inherit', stderr: 'inherit', stdin: 'ignore' });
process.exit(r.exitCode ?? 1);
`);
  // (on Windows an .exe: a .cmd isn't given an argument with a %, as the sequence's %06d)
  if (process.platform === 'win32') check(Bun.spawnSync(['bun', 'build', path.join(shim, 'shim.ts'), '--compile', '--outfile', path.join(shim, 'ffprobe.exe')], { stdout: 'pipe', stderr: 'pipe' }).exitCode === 0, 'the shim was not built');
  else { writeFileSync(path.join(shim, 'ffprobe'), `#!/bin/sh\nexec bun "$(dirname "$0")/shim.ts" "$@"\n`); chmodSync(path.join(shim, 'ffprobe'), 0o755); }
  const key = Object.keys(process.env).find((k) => k.toUpperCase() === 'PATH') ?? 'PATH';
  const withShim = (mode: string, at = '') => ({ [key]: `${shim}${path.delimiter}${process.env[key]}`, PROBEFAIL: mode, PROBEAT: at });
  try {
    const p = project(TIERED);
    try {
      check(p.shot(['make']).code === 0, 'the draft');
      const r = p.shot(['make', '--final'], withShim('once'));
      check(existsSync(path.join(shim, 'failed')), `the shim was not used: ${r.out}`);
      check(r.code === 0 && p.json('footage/bars/manifest.json').tier === 'final' && !/frames? .* removed/.test(r.out), `once: ${r.code} ${r.out}`);
    } finally { p.done(); }
    const q = project(TIERED);
    try {
      check(q.shot(['make']).code === 0, 'the draft');
      const r = q.shot(['make', '--final'], withShim('always'));
      check(r.code === 1 && /bars: the frames kept for this final each read whole, but not as one shot \(.+\): they are kept in \.audara-cache\/shots\/bars\/final-[0-9a-f]+\/ for the next make; delete that folder to render them all again/.test(r.out), `always: ${r.code} ${r.out}`);
      check(keptFrames(q) === 12 && q.json('footage/bars/manifest.json').tier === 'draft', `the frames kept: ${keptFrames(q)}`);
    } finally { q.done(); }
    // (a draft keeps no frames: it says to make it again, and names no folder)
    const d = project(TIERED);
    try {
      const r = d.shot(['make'], withShim('always'));
      check(r.code === 1 && /bars: the frames of this draft each read whole, but not as one shot \(.+\): make it again/.test(r.out) && !/delete that folder/.test(r.out), `the draft: ${r.code} ${r.out}`);
    } finally { d.done(); }
    // (the frames a run wrote, failing once: read again, the final is published after one run of the program)
    rmSync(path.join(shim, 'failed'), { force: true });
    const o = project(TIERED);
    const olog = path.join(o.root, 'calls.jsonl');
    try {
      check(o.shot(['make']).code === 0, 'the draft');
      const r = o.shot(['make', '--final'], { ...withShim('once', '/run-'), LOG: olog });
      check(existsSync(path.join(shim, 'failed')), `the shim was not used on the run: ${r.out}`);
      check(r.code === 0 && /bars: ffprobe can't read the frames in .*: Input\/output error; reading them once more/.test(r.out) && o.json('footage/bars/manifest.json').tier === 'final', `a run read once more: ${r.code} ${r.out}`);
      check(calls(olog).length === 1, `the runs: ${calls(olog).map((c) => `${c.first}-${c.last}`).join(' ')}`);
    } finally { o.done(); }
    // (failing each time, once its frames were seen whole: the make ends, they are kept, and the next make draws only the
    // last frame again, for the files of the whole shot, before it publishes)
    const a = project(TIERED);
    const alog = path.join(a.root, 'calls.jsonl');
    try {
      check(a.shot(['make']).code === 0, 'the draft');
      const r = a.shot(['make', '--final'], { ...withShim('always', '/run-'), FRAME_MS: '0', ENDSLEEP: '25000', LOG: alog });
      check(r.code === 1 && /^shot: ffprobe can't read the frames in .*run-.*: Input\/output error\r?$/m.test(r.out) && a.json('footage/bars/manifest.json').tier === 'draft', `a run that can't be read: ${r.code} ${r.out}`);
      check(keptFrames(a) === 12, `the frames kept: ${keptFrames(a)}`);
      const again = a.shot(['make', '--final'], { LOG: alog });
      check(again.code === 0 && a.json('footage/bars/manifest.json').tier === 'final', `the make after it: ${again.code} ${again.out}`);
      const runs = calls(alog).map((c) => `${c.first}-${c.last}`).join(' ');
      check(runs === '1-12 12-12', `the runs: ${runs}`);
    } finally { a.done(); }
  } finally { rmSync(shim, { recursive: true, force: true }); }
});

test('a JPEG frame cut short, which ffprobe reads at its size with an error, is found by the whole shot\'s check and made again alone', async () => {
  const p = project({ ...TIERED, size: [640, 360] });
  const log = path.join(p.root, 'calls.jsonl');
  try {
    check(p.shot(['make'], { JPG: '1' }).code === 0, 'the draft');
    await endedFinal(p, 1, [], { FRAME_MS: '0', SLOWWRITE: '40000', JPG: '1' });
    const r = p.shot(['make', '--final'], { LOG: log, JPG: '1' });
    check(r.code === 0 && /bars: frame 1 of this final didn't read as whole \(.+\): removed with its own files and made again/.test(r.out), `the resume: ${r.code} ${r.out}`);
    const runs = calls(log).map((c) => `${c.first}-${c.last}`);
    check(runs.join(' ') === '2-12 1-1', `the runs of the resume: ${runs.join(' ')}`);
    check(p.shot(['check', 'bars', '--n', '3'], { JPG: '1' }).code === 0, 'check');
  } finally { p.done(); }
});

test('a final whose every JPEG is cut short, each read at its size with an error, is not published: its frames go, and the make says why', () => {
  const p = project({ ...TIERED, size: [640, 360], frames: 4 });
  try {
    check(p.shot(['make'], { JPG: '1' }).code === 0, 'the draft');
    const r = p.shot(['make', '--final'], { JPG: '1', CUTJPG: '1' });
    check(r.code === 1 && /bars: the frames kept for this final don't make a whole shot \(.+\): they were removed; make it again/.test(r.out), `the final: ${r.code} ${r.out}`);
    check(p.json('footage/bars/manifest.json').tier === 'draft' && keptFrames(p) === 0, `published or kept: ${p.json('footage/bars/manifest.json').tier}, ${keptFrames(p)} frames`);
  } finally { p.done(); }
});

test('output this script refuses (a link to a folder named for frame 4) fails the run as a program\'s error does: none of its frames are kept, so the next make draws them again and refuses it again', () => {
  const p = project(TIERED);
  const log = path.join(p.root, 'calls.jsonl');
  try {
    check(p.shot(['make']).code === 0, 'the draft');
    // (all 12 frames at once, then 25 s: two looks see them whole before the run ends and its output is refused)
    const env = { FRAME_MS: '0', ENDSLEEP: '25000', FRAMELINK: '4', LOG: log };
    const first = p.shot(['make', '--final'], env);
    check(first.code === 1 && /the program wrote depth\/000004, a link to a folder/.test(first.out) && keptFrames(p) === 0, `the first make: ${first.code} ${first.out} (${keptFrames(p)} frames kept)`);
    const again = p.shot(['make', '--final'], env);
    check(again.code === 1 && /a link to a folder/.test(again.out) && p.json('footage/bars/manifest.json').tier === 'draft', `the make after it: ${again.code} ${again.out}`);
    const runs = calls(log).map((c) => `${c.first}-${c.last}`);
    check(runs.join(' ') === '1-12 1-12', `the runs: ${runs.join(' ')}`);
  } finally { p.done(); }
});

test('a frame\'s own file written under a passing name (000001.camera.json.tmp) and renamed when the program is done is published under its name, in one run', () => {
  const p = project(TIERED);
  const log = path.join(p.root, 'calls.jsonl');
  try {
    check(p.shot(['make']).code === 0, 'the draft');
    // (all 12 frames at once, their files under the passing name seen by two looks, then renamed at the end)
    const r = p.shot(['make', '--final'], { FRAME_MS: '0', ENDSLEEP: '25000', TMPSIDE: '1', LOG: log });
    check(r.code === 0 && p.json('footage/bars/manifest.json').tier === 'final', `the final: ${r.code} ${r.out}`);
    const files = readdirSync(published(p));
    check(files.filter((f) => /^\d{6}\.camera\.json$/.test(f)).length === 12 && !files.some((f) => f.endsWith('.tmp')), `published: ${files.join(', ')}`);
    check(calls(log).length === 1, `runs: ${calls(log).map((c) => `${c.first}-${c.last}`).join(' ')}`);
  } finally { p.done(); }
});

test('a program that ends by itself, with an error, while a look decides to end it is not a run the make ended: its error is its own', async () => {
  const src = readFileSync(path.join(TEMPLATE, 'scripts/shot.ts'), 'utf8'), a = src.indexOf('async function runProgram('), b = src.indexOf('\n}\n', a);
  check(a >= 0 && b > a, 'runProgram not found in shot.ts');
  let killed = 0;
  const runProgram = new Function('fail', 'log', 'killTree', `${new Bun.Transpiler({ loader: 'ts' }).transformSync(src.slice(a, b + 2))}\nreturn runProgram;`)(
    (m: string) => { throw new Error(m); }, () => {}, () => { killed++; }) as (cmd: string[], o: { cwd: string; env: Record<string, string>; tick?: (pid: number) => Promise<string | null> }) => Promise<{ code: number; stopped: string | null }>;
  // (the program exits 9 after 1.2 s; the look, a second in, takes 2 s, then asks to end it)
  const env = process.env as Record<string, string>;
  const res = await runProgram(['bun', '-e', 'setTimeout(() => process.exit(9), 1200)'], { cwd: os.tmpdir(), env, tick: async () => { await Bun.sleep(2000); return 'written, its bytes as they were'; } });
  check(res.code === 9 && res.stopped === null && killed === 0, `the program ended by itself: ${JSON.stringify(res)}, ${killed} kills`);
  // (one still running when the look asks is ended, and the reason stands)
  const ended = await runProgram(['bun', '-e', 'setTimeout(() => {}, 20000)'], { cwd: os.tmpdir(), env, tick: async () => 'changed' });
  check(ended.stopped === 'changed' && killed === 1, `the program the make ended: ${JSON.stringify(ended)}, ${killed} kills`);
});

test('a final whose input changes with its size and time kept (the looks can\'t see it) is refused when published, and the frames that make drew go with it: put back, the next make draws them all again', () => {
  const p = cueProject(12);
  const cue = path.join(p.root, 'shots/bars/cue.txt'), log = path.join(p.root, 'calls.jsonl');
  try {
    writeFileSync(cue, '100');
    check(p.shot(['make'], { CUE: 'cue.txt' }).code === 0, 'the draft');
    const then = new Date('2001-01-01T00:00:00Z');
    utimesSync(cue, then, then);
    // (after frame 6 the cue is 240, its size and time as they were: frames 7-12 show it)
    const r = p.shot(['make', '--final'], { CUE: 'cue.txt', SWAPCUE: cue });
    check(r.code === 1 && /changed while it was being made .*nothing was published, and the 12 frames this make drew were removed/.test(r.out) && keptFrames(p) === 0, `the final: ${r.code} ${r.out} (${keptFrames(p)} frames kept)`);
    writeFileSync(cue, '100');
    const again = p.shot(['make', '--final'], { CUE: 'cue.txt', LOG: log });
    check(again.code === 0 && !/frames? (?:is|are) kept/.test(again.out) && calls(log).map((c) => `${c.first}-${c.last}`).join(' ') === '1-12', `the make after it: ${again.out}`);
    check(p.shot(['check', 'bars', '--n', '12'], { CUE: 'cue.txt' }).code === 0, 'check of every frame');
  } finally { p.done(); }
});

test('a program that ends with an error publishes nothing and keeps none of that run\'s frames; a make ended after its frames were seen whole, before its program was done, keeps them, and the next runs the program again for its last frame before it publishes, that frame\'s files replaced', async () => {
  const p = project(TIERED);
  const log = path.join(p.root, 'calls.jsonl'), once = path.join(p.root, 'failed-once');
  try {
    check(p.shot(['make']).code === 0, 'the draft');
    // (all 12 frames at once, then 25 s finishing summary.json, and an error before it is written: two looks see the frames)
    const failed = p.shot(['make', '--final'], { FRAME_MS: '0', ENDSLEEP: '25000', FAILONCE: once, SUMMARY: '1', LOG: log });
    check(failed.code === 1 && !existsSync(path.join(published(p), 'summary.json')) && p.json('footage/bars/manifest.json').tier === 'draft' && keptFrames(p) === 0, `the make that failed: ${failed.code} ${failed.out} (${keptFrames(p)} frames kept)`);
    const r = p.shot(['make', '--final'], { FAILONCE: once, SUMMARY: '1', LOG: log });
    check(r.code === 0 && !/frames? (?:is|are) kept/.test(r.out), `the next make: ${r.out}`);
    const runs = calls(log).map((c) => `${c.first}-${c.last}`);
    check(runs.join(' ') === '1-12 1-12', `the runs: ${runs.join(' ')}`);
    check(p.json('footage/bars/manifest.json').tier === 'final' && JSON.parse(readFileSync(path.join(published(p), 'summary.json'), 'utf8')).frames === 12, 'the final published, with its summary');
  } finally { p.done(); }
  const q = project(TIERED);
  const qlog = path.join(q.root, 'calls.jsonl'), pending = path.join(q.root, 'pending-once');
  try {
    check(q.shot(['make']).code === 0, 'the draft');
    // (all 12 frames, 000012.pending.json beside the last, then 60 s finishing: the make ended once its looks saw them)
    await endedFinal(q, 12, [], { FRAME_MS: '0', ENDSLEEP: '60000', SUMMARY: '1', PENDINGONCE: pending, LOG: qlog });
    const r = q.shot(['make', '--final'], { SUMMARY: '1', PENDINGONCE: pending, LOG: qlog });
    check(r.code === 0 && /bars: its 12 frames are kept, but no run of its program has ended well since they were made: frame 12 is made again, for what its program writes for the whole shot/.test(r.out), `the next make: ${r.out}`);
    const runs = calls(qlog).map((c) => `${c.first}-${c.last}`);
    check(runs.join(' ') === '1-12 12-12', `the runs: ${runs.join(' ')}`);
    const files = readdirSync(published(q));
    check(files.includes('summary.json') && !files.includes('000012.pending.json'), `published: ${files.join(', ')}`);
  } finally { q.done(); }
});

test('a file for the whole shot is kept only from a run that ended well: one a run that was ended wrote, and the run that ended well removed, is not published', async () => {
  const p = project(TIERED);
  try {
    check(p.shot(['make']).code === 0, 'the draft');
    await endedFinal(p, 3, [], { INPROGRESS: '1' });
    check(!stores(p).some((d) => recorded(d).includes('events.inprogress.json')), 'a file for the whole shot was kept from a run that was ended');
    const r = p.shot(['make', '--final'], { INPROGRESS: '1' });
    check(r.code === 0, `the resume: ${r.out}`);
    const files = readdirSync(published(p));
    check(files.includes('events.json') && !files.includes('events.inprogress.json'), `published: ${files.join(', ')}`);
  } finally { p.done(); }
});

test('a file for the whole shot a run wrote unfinished, before a save of an input with its bytes as they were ended that run, doesn\'t replace the one a run that ended well wrote', async () => {
  const p = project(TIERED);
  const recipeFile = path.join(p.root, 'shots/bars/shot.json');
  const frameNo = (f: string) => { for (const s of f.split('/')) { const m = /^(\d{6})(\.|$)/.exec(s); if (m) return Number(m[1]); } return null; };
  try {
    check(p.shot(['make']).code === 0, 'the draft');
    await endedFinal(p, 4);
    // (frames 1-3 and 7 on taken out of what the make kept: the resume runs 1-3, then 7-12)
    const drop = (f: string) => { const k = frameNo(f); return k !== null && (k <= 3 || k >= 7); };
    for (const d of stores(p)) {
      for (const r of readdirSync(d).filter((f) => /^run-.+\.json$/.test(f))) {
        const j = JSON.parse(readFileSync(path.join(d, r), 'utf8'));
        for (const f of Object.keys(j.files ?? {})) if (drop(f)) delete j.files[f];
        writeFileSync(path.join(d, r), JSON.stringify(j));
      }
      try { for (const f of readdirSync(path.join(d, 'frames'))) if (drop(f)) rmSync(path.join(d, 'frames', f), { force: true }); } catch {}
    }
    const run = start(p, ['make', '--final'], { PROVISIONAL: '1', ENDSLEEP: '40000', FRAME_MS: '0' });
    // (the second run, 7-12: its six frames seen whole while it finishes camera.json, then the recipe saved as it was)
    await until('frames 7-12 kept', () => keptFrames(p) >= 12, 240_000).catch(async (e) => { killTree(run.pid); throw new Error(`${e.message}: ${await output(run)}`); });
    writeFileSync(recipeFile, readFileSync(recipeFile));
    const [out, code] = await Promise.all([output(run), run.exited]);
    check(code === 0 && /bytes as they were/.test(out), `the resume: ${code} ${out}`);
    const cam = JSON.parse(readFileSync(path.join(published(p), 'camera.json'), 'utf8'));
    check(Array.isArray(cam) && cam.length === 12, `camera.json published: ${JSON.stringify(cam)}`);
  } finally { p.done(); }
});

test('a recipe without tiers is looked at once its program is done, as it always was: an input changed and changed back meanwhile publishes, a make meanwhile is refused at once, and no line says how far it is; its progress file is kept', async () => {
  const p = project();
  const cue = path.join(p.root, 'shots/bars/cue.txt');
  try {
    writeFileSync(cue, '200');
    const run = start(p, ['make'], { FRAME_MS: '2700', CUE: 'cue.txt' });
    const progress = path.join(p.root, '.audara-cache/shots/bars.progress.json');
    await until('its progress', () => existsSync(progress));
    check(JSON.parse(readFileSync(progress, 'utf8')).tier === null, 'its progress');
    await Bun.sleep(1000);
    // (other bytes, the same shade: the frames don't change, the inputs do, until they are put back)
    writeFileSync(cue, '200\n');
    const t = Date.now(), busy = p.shot(['make'], { CUE: 'cue.txt' });
    check(busy.code === 1 && /being made by another run/.test(busy.out) && !/takes over/.test(busy.out) && Date.now() - t < 10_000, `a make meanwhile: ${busy.out}`);
    await Bun.sleep(12_000);
    writeFileSync(cue, '200');
    const code = await run.exited, out = await output(run);
    check(code === 0 && /made g1-/.test(out), `the make: ${code} ${out}`);
    check(!/\b\d+\/12 frames\b|preparing \(\d/.test(out), `a line said how far it was: ${out}`);
  } finally { p.done(); }
});

test('a make for inputs that changed takes over from the make running for the old ones; a make for the same inputs is refused, saying how far it is', async () => {
  const p = project(TIERED);
  try {
    const first = start(p, ['make'], { FRAME_MS: '1500' });
    const progress = path.join(p.root, '.audara-cache/shots/bars.progress.json');
    await until('its progress', () => existsSync(progress));
    const same = p.shot(['make']);
    check(same.code === 1 && /being made by another run \(process \d+: draft, (preparing|rendering)/.test(same.out), `the same inputs: ${same.out}`);
    edit(p, 'b');
    const second = p.shot(['make']);
    check(second.code === 0 && /this one takes over/.test(second.out), `the new inputs: ${second.out}`);
    check((await first.exited) === 1, 'the first make published');
    check(/bars: current \(g\d+-[0-9a-f]+, its draft/.test(p.shot(['status']).out), 'not current after the takeover');
  } finally { p.done(); }
});

test('a make after the recipe\'s length changed takes over from the make running for the old one', async () => {
  const p = project(TIERED);
  try {
    const first = start(p, ['make'], { FRAME_MS: '1500' });
    await until('its progress', () => existsSync(path.join(p.root, '.audara-cache/shots/bars.progress.json')));
    await Bun.sleep(300);
    writeFileSync(path.join(p.root, 'shots/bars/shot.json'), JSON.stringify({ ...TIERED, frames: 16 }));
    const second = p.shot(['make']);
    check(second.code === 0 && /this one takes over/.test(second.out), `the longer recipe: ${second.out}`);
    check((await first.exited) === 1 && p.json('footage/bars/manifest.json').frames === 16, 'the first make published, or the second made the old length');
  } finally { p.done(); }
});

test('a make after an input was removed, renamed, or added with an old time takes over from the make running for the old ones; a change the running make has looked at and kept is refused at once', async () => {
  for (const [what, change] of [
    ['removed', (d: string) => unlinkSync(path.join(d, 'extra.txt'))],
    ['renamed', (d: string) => renameSync(path.join(d, 'extra.txt'), path.join(d, 'extra2.txt'))],
    ['added with an old time', (d: string) => { writeFileSync(path.join(d, 'wood.txt'), 'y'); utimesSync(path.join(d, 'wood.txt'), new Date(Date.now() - 3_600_000), new Date(Date.now() - 3_600_000)); }],
  ] as [string, (d: string) => void][]) {
    const p = project(TIERED);
    let first: ReturnType<typeof start> | null = null;
    try {
      const d = path.join(p.root, 'shots/bars'), old = new Date(Date.now() - 3_600_000);
      // (a cue the default ** covers, written an hour ago, as one copied in keeps its time)
      writeFileSync(path.join(d, 'extra.txt'), 'x');
      utimesSync(path.join(d, 'extra.txt'), old, old);
      first = start(p, ['make'], { FRAME_MS: '1500' });
      const progress = path.join(p.root, '.audara-cache/shots/bars.progress.json');
      await until('its progress', () => existsSync(progress));
      const stamps = JSON.parse(readFileSync(progress, 'utf8')).stamps;
      change(d);
      const second = p.shot(['make']);
      check(second.code === 0 && /this one takes over/.test(second.out), `${what}: ${second.out}`);
      check((await first.exited) === 1, `${what}: the first make published`);
      check(/bars: current \(g\d+-[0-9a-f]+, its draft/.test(p.shot(['status']).out), `${what}: not current after the takeover`);
      check(/^[0-9a-f]{64}$/.test(stamps), `${what}: its progress had stamps ${stamps}`);
    } finally { if (first) { killTree(first.pid); await first.exited; } p.done(); }
  }
  // (a file written again with the same bytes: the running make's look takes it as its own, and a make after that look is busy at once)
  const p = project(TIERED);
  let first: ReturnType<typeof start> | null = null;
  try {
    const cue = path.join(p.root, 'shots/bars/extra.txt');
    writeFileSync(cue, 'x');
    first = start(p, ['make'], { FRAME_MS: '2500' });
    await until('its progress', () => existsSync(path.join(p.root, '.audara-cache/shots/bars.progress.json')));
    const later = new Date(Date.now() + 2000);
    utimesSync(cue, later, later);
    await Bun.sleep(12_000);
    const t = Date.now(), busy = p.shot(['make']);
    check(busy.code === 1 && /being made by another run/.test(busy.out) && !/takes over/.test(busy.out) && Date.now() - t < 5_000, `the same bytes, looked at: ${busy.out}`);
    check((await first.exited) === 0, 'the first make, its inputs the same bytes');
  } finally { if (first) { killTree(first.pid); await first.exited; } p.done(); }
});

test('a final at --scale 2 whose make was ended keeps its scale: status gives its command, and a plain make --final resumes it at 2x; a refused make or a draft removes none of its frames', async () => {
  const p = project(TIERED);
  try {
    check(p.shot(['make']).code === 0, 'the draft');
    await endedFinal(p, 5, ['--scale', '2']);
    const st = p.shot(['status']).out;
    check(/a make of a final at scale 2 was ended with \d+ frames? made: bun scripts\/shot\.ts make --final --scale 2 bars renders only the rest/.test(st), `status: ${st}`);
    edit(p, 'b');
    check(p.shot(['make', '--final']).code === 1, 'a final of inputs nobody has seen');
    check(p.shot(['make']).code === 0, 'the draft of other inputs');
    writeFileSync(path.join(p.root, 'shots/bars/draw.ts'), PROGRAM);
    check(/kept from a make of these same inputs/.test(p.shot(['make']).out), 'the draft of the inputs back');
    check(stores(p).length === 1 && keptFrames(p) >= 5, `the kept frames: ${stores(p).length} folders, ${keptFrames(p)} frames`);
    const r = p.shot(['make', '--final']);
    const man = p.json('footage/bars/manifest.json');
    check(r.code === 0 && /of its 12 frames (?:is|are) kept/.test(r.out) && man.tier === 'final' && man.scale === 2 && man.size.join('x') === '128x72', `make --final: ${r.out} ${JSON.stringify(man)}`);
  } finally { p.done(); }
});

test('a final ended at one scale, then published at another: a plain make --final keeps the newer (nothing rendered) and frame --final renders at it, its record gone too; status gives the older one\'s --scale, 1 included, which still resumes it; a make at another scale ended after a final resumes on a plain make --final', async () => {
  const p = project(TIERED);
  try {
    check(p.shot(['make']).code === 0, 'the draft');
    await endedFinal(p, 3);
    check(p.shot(['make', '--final', '--scale', '2']).code === 0, 'the final at 2x');
    const g2 = p.json('footage/bars/manifest.json').dir;
    const st = p.shot(['status']).out;
    check(/a make of a final at scale 1 was ended with \d+ frames? made: bun scripts\/shot\.ts make --final --scale 1 bars renders only the rest/.test(st), `status: ${st}`);
    const plain = p.shot(['make', '--final']);
    check(/nothing to make/.test(plain.out) && !/frames (?:is|are) kept/.test(plain.out) && p.json('footage/bars/manifest.json').dir === g2 && p.json('footage/bars/manifest.json').size.join('x') === '128x72', `a plain make --final: ${plain.out}`);
    const still = () => { const f = p.shot(['frame', 'bars', '--t', '0.2', '--final']); return pngSize(f.out.trim().split(/\r?\n/).at(-1)!.trim()); };
    check(still() === '128x72', 'frame --final at the scale published last');
    rmSync(path.join(p.root, 'footage/bars', g2, 'made.json'));
    check(still() === '128x72', 'frame --final with that record gone');
    const lost = p.shot(['make', '--final']);
    check(lost.code === 0 && p.json('footage/bars/manifest.json').size.join('x') === '128x72' && !/frames (?:is|are) kept/.test(lost.out), `a plain make --final with the record gone: ${lost.out}`);
    const one = p.shot(['make', '--final', '--scale', '1']);
    check(one.code === 0 && /of its 12 frames (?:is|are) kept/.test(one.out) && p.json('footage/bars/manifest.json').size.join('x') === '64x36', `make --final --scale 1: ${one.out}`);
  } finally { p.done(); }
  const q = project(TIERED);
  try {
    check(q.shot(['make']).code === 0, 'the draft');
    await endedFinal(q, 3, ['--scale', '2']);
    check(q.shot(['make', '--final', '--scale', '1']).code === 0, 'the final at 1x');
    const plain = q.shot(['make', '--final']);
    check(/nothing to make/.test(plain.out) && q.json('footage/bars/manifest.json').size.join('x') === '64x36', `a plain make --final after a 1x final: ${plain.out}`);
    // (the 2x make begun again after that final, and ended)
    const meta = path.join(stores(q)[0]!, 'store.json'), was = statSync(meta).mtimeMs;
    const again = start(q, ['make', '--final', '--scale', '2'], { FRAME_MS: '4000' });
    await until('the 2x make begun again', () => { try { return statSync(meta).mtimeMs > was; } catch { return false; } });
    killTree(again.pid);
    await again.exited;
    const r = q.shot(['make', '--final']);
    check(r.code === 0 && /frames (?:is|are) kept/.test(r.out) && q.json('footage/bars/manifest.json').size.join('x') === '128x72', `a plain make --final after the 2x make: ${r.out}`);
  } finally { q.done(); }
});

test('a final put back on screen at its scale is the scale chosen last, both ways, as is a make --final --scale that finds its final made after a make at another scale was ended', async () => {
  const p = project(TIERED);
  const size = (x: ReturnType<typeof project>) => x.json('footage/bars/manifest.json').size.join('x');
  try {
    check(p.shot(['make']).code === 0, 'the draft');
    check(p.shot(['make', '--final', '--scale', '2']).code === 0 && size(p) === '128x72', 'the final at 2x');
    const g2 = p.json('footage/bars/manifest.json').dir;
    check(p.shot(['make', '--final', '--scale', '1']).code === 0 && size(p) === '64x36', 'the final at 1x');
    const g3 = p.json('footage/bars/manifest.json').dir;
    const back = p.shot(['make', '--final', '--scale', '2']);
    check(/is on screen again: nothing to render/.test(back.out) && p.json('footage/bars/manifest.json').dir === g2, `the 2x final put back: ${back.out}`);
    const plain = p.shot(['make', '--final']);
    check(/nothing to make/.test(plain.out) && p.json('footage/bars/manifest.json').dir === g2 && size(p) === '128x72', `a plain make --final after it: ${plain.out}`);
    const f = p.shot(['frame', 'bars', '--t', '0.2', '--final']);
    check(pngSize(f.out.trim().split(/\r?\n/).at(-1)!.trim()) === '128x72', `frame --final: ${f.out}`);
    check(/is on screen again/.test(p.shot(['make', '--final', '--scale', '1']).out) && p.json('footage/bars/manifest.json').dir === g3, 'the 1x final put back');
    const again = p.shot(['make', '--final']);
    check(/nothing to make/.test(again.out) && size(p) === '64x36', `a plain make --final after the 1x final put back: ${again.out}`);
    // (the 2x put back once more, then a draft of an edit, then the edit undone: the choice outlives the draft)
    check(/is on screen again/.test(p.shot(['make', '--final', '--scale', '2']).out) && size(p) === '128x72', 'the 2x final put back again');
    edit(p, 'b');
    check(p.shot(['make']).code === 0 && p.json('footage/bars/manifest.json').tier === 'draft', 'a draft of the edit');
    writeFileSync(path.join(p.root, 'shots/bars/draw.ts'), PROGRAM);
    const undone = p.shot(['frame', 'bars', '--t', '0.2', '--final']);
    check(pngSize(undone.out.trim().split(/\r?\n/).at(-1)!.trim()) === '128x72', `frame --final, the edit undone: ${undone.out}`);
    const chosen = p.shot(['make', '--final']);
    check(/is on screen again/.test(chosen.out) && p.json('footage/bars/manifest.json').dir === g2, `make --final, the edit undone: ${chosen.out}`);
  } finally { p.done(); }
  const q = project(TIERED);
  try {
    check(q.shot(['make']).code === 0 && q.shot(['make', '--final']).code === 0 && size(q) === '64x36', 'the draft, then the final at 1x');
    await endedFinal(q, 3, ['--scale', '2']);
    const one = q.shot(['make', '--final', '--scale', '1']);
    check(one.code === 0 && /nothing to make/.test(one.out), `make --final --scale 1: ${one.out}`);
    const plain = q.shot(['make', '--final']);
    check(plain.code === 0 && /nothing to make/.test(plain.out) && !/frames? (?:is|are) kept/.test(plain.out) && size(q) === '64x36', `a plain make --final after it: ${plain.out}`);
    check(/a make of a final at scale 2 was ended with \d+ frames? made: bun scripts\/shot\.ts make --final --scale 2 bars/.test(q.shot(['status']).out), 'status no longer offers the 2x make');
  } finally { q.done(); }
  // (a final rendered at 2x, then an edit's final at 1x, which prunes it: the edit undone, its draft and its final are at 2x)
  const s = project(TIERED);
  try {
    check(s.shot(['make']).code === 0 && s.shot(['make', '--final', '--scale', '2']).code === 0 && size(s) === '128x72', 'the draft, then the final at 2x');
    const g2 = s.json('footage/bars/manifest.json').dir;
    edit(s, 'b');
    check(s.shot(['make']).code === 0 && s.shot(['make', '--final', '--scale', '1']).code === 0 && size(s) === '64x36', 'the edit\'s draft, then its final at 1x');
    check(!existsSync(path.join(s.root, 'footage/bars', g2)), 'the 2x final was not pruned: the test proves nothing');
    writeFileSync(path.join(s.root, 'shots/bars/draw.ts'), PROGRAM);
    check(s.shot(['make']).code === 0 && s.json('footage/bars/manifest.json').tier === 'draft', 'the draft of the edit undone');
    const f = s.shot(['frame', 'bars', '--t', '0.2', '--final']);
    check(pngSize(f.out.trim().split(/\r?\n/).at(-1)!.trim()) === '128x72', `frame --final, the edit undone: ${f.out}`);
    check(s.shot(['make', '--final']).code === 0 && size(s) === '128x72', 'make --final, the edit undone');
  } finally { s.done(); }
});

test('a frame whose own file won\'t move out of its run is left out with all its files and made again, the version whole', async () => {
  if (process.platform !== 'win32') return; // (a file open without sharing keeps it from moving only on Windows)
  const p = project(TIERED);
  const log = path.join(p.root, 'calls.jsonl');
  try {
    // (a PowerShell that opens frame 5's camera file in the draft's first run as soon as it is written, shared with
    // nobody, so it can't be moved or copied, and holds it past the moves' retries)
    const cam = path.join(p.root, '.audara-cache', 'shots', 'bars', '*', 'kept', 'run-*', 'cam', '000005.json').replace(/'/g, "''");
    const holder = Bun.spawn(['powershell', '-NoProfile', '-Command',
      `while (-not (Test-Path '${cam}')) { Start-Sleep -Milliseconds 20 }; $p = (Resolve-Path '${cam}' | Select-Object -First 1).Path; $f = $null; ` +
      `while (-not $f) { try { $f = [IO.File]::Open($p, 'Open', 'Read', 'None') } catch { Start-Sleep -Milliseconds 20 } }; Start-Sleep -Seconds 16; $f.Close()`], { stdout: 'ignore', stderr: 'ignore' });
    Bun.sleepSync(1500);
    let r: ReturnType<typeof p.shot>;
    try { r = p.shot(['make'], { PERFRAME: '1', FRAME_MS: '300', LOG: log }); } finally { holder.kill(); await holder.exited; }
    const dir = published(p), runs = calls(log).map((c) => `${c.first}-${c.last}`).join(' ');
    check(r.code === 0 && p.json('footage/bars/manifest.json').tier === 'draft', `the draft: ${r.code} ${r.out}`);
    check(runs === '1-12 5-5', `the runs: ${runs} (${r.out})`);
    const cams = readdirSync(path.join(dir, 'cam')).sort();
    check(cams.length === 12 && JSON.parse(readFileSync(path.join(dir, 'cam', '000005.json'), 'utf8')).k === 5, `the camera files published: ${cams.join(' ')}`);
  } finally { p.done(); }
});

test('the frames kept from an ended final of other inputs go, said, when another final is made', async () => {
  const p = project(TIERED);
  try {
    check(p.shot(['make']).code === 0, 'the draft');
    await endedFinal(p, 3);
    edit(p, 'b');
    check(p.shot(['make']).code === 0 && stores(p).length === 1, 'the draft of other inputs');
    const r = p.shot(['make', '--final']);
    check(r.code === 0 && /removed the frames kept from a final of other inputs, or another length, rate, size or quality, whose make was ended/.test(r.out) && stores(p).length === 0, `make --final: ${r.out}`);
  } finally { p.done(); }
});

test('the frames kept from an ended final of another length go, said, when the final of the new length is made; status offers no resume for them, and a draft removes none', async () => {
  const p = project(TIERED);
  try {
    check(p.shot(['make']).code === 0, 'the draft');
    await endedFinal(p, 3);
    const old = stores(p);
    check(old.length === 1, `the kept frames: ${old.length} folders`);
    writeFileSync(path.join(p.root, 'shots/bars/shot.json'), JSON.stringify({ ...TIERED, frames: 16 }));
    const st = p.shot(['status']).out;
    check(!/renders only the rest/.test(st) && /\d+ frames? kept from a final of other inputs, or another length, rate, size or quality, whose make was ended \(\.audara-cache\/shots\/bars\/final-[0-9a-f]{16}\/\): no make of the recipe as it is uses them; bun scripts\/shot\.ts clean bars removes them/.test(st), `status after the length changed: ${st}`);
    check(p.shot(['make']).code === 0 && existsSync(old[0]!), 'a draft removed the kept frames');
    const r = p.shot(['make', '--final']);
    check(r.code === 0 && /removed the frames kept from a final of other inputs, or another length, rate, size or quality, whose make was ended/.test(r.out) && !existsSync(old[0]!) && stores(p).length === 0 && p.json('footage/bars/manifest.json').frames === 16, `make --final: ${r.out}`);
    const after = p.shot(['status']).out;
    check(!/frames kept|was ended/.test(after), `status after the final: ${after}`);
  } finally { p.done(); }
});

test('clean removes the frames kept from an ended final that no make of the recipe as it is resumes, and keeps, said, those one does', async () => {
  const p = project(TIERED);
  try {
    check(p.shot(['make']).code === 0, 'the draft');
    await endedFinal(p, 3);
    const kept = stores(p)[0]!;
    const c1 = p.shot(['clean', 'bars']);
    check(c1.code === 0 && existsSync(kept) && keptFrames(p) >= 3 && /kept \.audara-cache\/shots\/bars\/final-[0-9a-f]{16}\/, the frames of an ended final of this recipe, for bun scripts\/shot\.ts make --final --scale 1 bars/.test(c1.out), `clean with the recipe's own kept frames: ${c1.out}`);
    check(/a make of a final at scale 1 was ended with \d+ frames? made: bun scripts\/shot\.ts make --final --scale 1 bars renders only the rest/.test(p.shot(['status']).out), 'status after the clean');
    writeFileSync(path.join(p.root, 'shots/bars/shot.json'), JSON.stringify({ ...TIERED, frames: 16 }));
    const c2 = p.shot(['clean', 'bars']);
    check(c2.code === 0 && !existsSync(kept) && stores(p).length === 0 && /removed the frames kept from a final of other inputs, or another length, rate, size or quality, whose make was ended/.test(c2.out), `clean after the length changed: ${c2.out}`);
  } finally { p.done(); }
});

test('a final resumed keeps the files its first run wrote beside the frames it kept (a camera per frame)', async () => {
  const p = project(TIERED);
  try {
    check(p.shot(['make']).code === 0, 'the draft');
    await endedFinal(p, 5, [], { PERFRAME: '1' });
    const r = p.shot(['make', '--final'], { PERFRAME: '1' });
    check(r.code === 0 && /of its 12 frames (?:is|are) kept/.test(r.out), `make --final: ${r.out}`);
    const cams = readdirSync(path.join(p.root, 'footage/bars', p.json('footage/bars/manifest.json').dir, 'cam')).sort();
    check(cams.length === 12 && cams[0] === '000001.json' && cams[11] === '000012.json', `cam/: ${cams.join(', ')}`);
  } finally { p.done(); }
});

test('a program left by a make that died is ended by the next make only while it is the process that make started: a number given to another process since is left alone', async () => {
  const p = project(TIERED);
  const sleeper = () => Bun.spawn(['bun', '-e', 'setTimeout(() => {}, 120000)'], { stdout: 'ignore', stderr: 'ignore', stdin: 'ignore' });
  const left = sleeper(), other = sleeper();
  try {
    await Bun.sleep(500);
    check(p.shot(['make']).code === 0, 'the draft');
    await endedFinal(p, 3);
    // (its program as owner.json names it: that process, started when it says)
    writeFileSync(path.join(stores(p)[0]!, 'owner.json'), JSON.stringify({ make: 999999, program: left.pid, started: startOf(left.pid) }));
    check(p.shot(['make', '--final']).code === 0, 'the final');
    await Bun.sleep(500);
    check(!isAlive(left.pid), 'the program its make left was not ended');
    edit(p, 'b');
    check(p.shot(['make']).code === 0, 'the draft of other inputs');
    await endedFinal(p, 3);
    // (the number its program had, now another process's)
    writeFileSync(path.join(stores(p)[0]!, 'owner.json'), JSON.stringify({ make: 999999, program: other.pid, started: 'another start' }));
    check(p.shot(['make', '--final']).code === 0, 'the final of other inputs');
    check(isAlive(other.pid), 'a process that only has the number its program had was ended');
  } finally { killTree(left.pid); killTree(other.pid); p.done(); }
});

test('a program left by a make that died which won\'t end stops the next make of that final before it touches the frames kept, saying which process; once it is gone the make resumes', async () => {
  if (process.platform !== 'win32') { console.log('  (a taskkill that fails is set up on Windows only: skipped)'); return; }
  const p = project(TIERED);
  const shim = mkdtempSync(path.join(os.tmpdir(), 'audara taskkill-'));
  const left = Bun.spawn(['bun', '-e', 'setTimeout(() => {}, 120000)'], { stdout: 'ignore', stderr: 'ignore', stdin: 'ignore' });
  try {
    // (a taskkill that ends nothing: where.exe under its name, exit code 2)
    cpSync(path.join(process.env.SystemRoot ?? 'C:/Windows', 'System32', 'where.exe'), path.join(shim, 'taskkill.exe'));
    const denied = { PATH: `${shim}${path.delimiter}${process.env.PATH}` };
    await Bun.sleep(500);
    check(p.shot(['make']).code === 0, 'the draft');
    await endedFinal(p, 3);
    const store = stores(p)[0]!;
    writeFileSync(path.join(store, 'owner.json'), JSON.stringify({ make: 999999, program: left.pid, started: startOf(left.pid) }));
    const snap = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => { const g = path.join(d, e.name); return e.isDirectory() ? [g, ...snap(g)] : [`${g} ${statSync(g).size} ${statSync(g).mtimeMs}`]; }).sort();
    const was = snap(store).join('\n'), t = Date.now();
    const r = p.shot(['make', '--final'], denied);
    check(r.code === 1 && r.out.includes(`process ${left.pid}`) && /didn't end when asked/.test(r.out) && /bun scripts\/shot\.ts make --final --scale 1 bars again/.test(r.out), `the make: ${r.out}`);
    check(Date.now() - t >= 14_000 && isAlive(left.pid), `it took ${Date.now() - t} ms, the program ${isAlive(left.pid) ? 'running' : 'gone'}`);
    check(snap(store).join('\n') === was && p.json('footage/bars/manifest.json').tier === 'draft', 'the frames kept, or the shot, changed');
    killTree(left.pid);
    await left.exited;
    const again = p.shot(['make', '--final']);
    const m = /(\d+) of its 12 frames (?:is|are) kept/.exec(again.out);
    check(again.code === 0 && m && +m[1]! >= 3, `the make once it was gone: ${again.out}`);
    check(p.shot(['check', 'bars', '--n', '3']).code === 0, 'check');
  } finally { killTree(left.pid); rmSync(shim, { recursive: true, force: true }); p.done(); }
});

test('a make keeps its progress beside its lock while it runs, and status says so; both go when it ends', async () => {
  const p = project(TIERED);
  try {
    const run = start(p, ['make'], { FRAME_MS: '600' });
    const file = path.join(p.root, '.audara-cache/shots/bars.progress.json');
    const read = () => { try { return JSON.parse(readFileSync(file, 'utf8')); } catch { return null; } };
    await until('two frames in its progress', () => (read()?.done ?? 0) >= 2);
    const pr = read();
    check(pr.shot === 'bars' && pr.tier === 'draft' && pr.phase === 'rendering' && pr.total === 12 && pr.pid === run.pid && typeof pr.token === 'string' && /^[0-9a-f]{64}$/.test(pr.source) && /^[0-9a-f]{64}$/.test(pr.stamps) && pr.startedAt && pr.updatedAt, `progress ${JSON.stringify(pr)}`);
    const st = p.shot(['status']).out;
    check(new RegExp(`bars: being made by process ${run.pid} \\(draft, rendering, \\d+/12 frames`).test(st), `status: ${st}`);
    check((await run.exited) === 0 && !existsSync(file), 'its progress outlived it');
    check(!/being made/.test(p.shot(['status']).out), 'status after it');
  } finally { p.done(); }
});

test('status says a shot is being made only while a make renders it, not while a check or a frame holds its lock; a make of a recipe without tiers is refused in the words it always was', async () => {
  const p = project();
  const lock = path.join(p.root, '.audara-cache/shots/bars.lock'), progress = path.join(p.root, '.audara-cache/shots/bars.progress.json');
  const runs: ReturnType<typeof start>[] = [];
  try {
    check(p.shot(['make']).code === 0, 'the first make');
    const run = start(p, ['make', '--force'], { FRAME_MS: '600' });
    runs.push(run);
    await until('two frames in its progress', () => { try { return JSON.parse(readFileSync(progress, 'utf8')).done >= 2; } catch { return false; } });
    const busy = p.shot(['make', '--force']);
    check(busy.code === 1 && busy.out.includes(`shot: bars is being made by another run (process ${run.pid}); wait for it, or end it`), `a make meanwhile: ${busy.out}`);
    check(new RegExp(`bars: being made by process ${run.pid} \\(rendering, \\d+/12 frames`).test(p.shot(['status']).out), 'status during the make');
    check((await run.exited) === 0, 'the make');
    for (const args of [['check', 'bars'], ['frame', 'bars', '--t', '0.1']]) {
      const r = start(p, args, { FRAME_MS: '1500' });
      runs.push(r);
      await until(`the lock of ${args[0]}`, () => existsSync(lock));
      const st = p.shot(['status']).out;
      check(/bars: current/.test(st) && !/being made/.test(st), `status during ${args[0]}: ${st}`);
      check((await r.exited) === 0, `${args[0]}: ${await output(r)}`);
    }
  } finally { for (const r of runs) { killTree(r.pid); await r.exited; } p.done(); }
});

test('frame renders one frame as a PNG under out/shot-frames/, publishing nothing: the draft by default, --final at full size', () => {
  const p = project(TIERED);
  try {
    const r = p.shot(['frame', 'bars', '--t', '0.2']);
    const file = r.out.trim().split(/\r?\n/).at(-1)!.trim();
    check(r.code === 0 && /frame 7 of 12, 0\.2 s into the shot, at 32x18: its draft/.test(r.out) && file.endsWith(path.join('shot-frames', 'bars', 'bars-0.2s-draft.png')) && pngSize(file) === '32x18', `frame: ${r.out}`);
    const f = p.shot(['frame', 'bars', '--t', '0.2', '--final']);
    const ffile = f.out.trim().split(/\r?\n/).at(-1)!.trim();
    check(f.code === 0 && ffile.endsWith('bars-0.2s-final.png') && pngSize(ffile) === '64x36' && /a make of its 12 frames: an estimate of 12 times that, from this one frame/.test(f.out) && !/up to about/.test(f.out), `frame --final: ${f.out}`);
    const s = p.shot(['frame', 'bars', '--t', '0.2', '--final', '--scale', '2']);
    const sfile = s.out.trim().split(/\r?\n/).at(-1)!.trim();
    check(s.code === 0 && sfile.endsWith('bars-0.2s-final-2x.png') && pngSize(sfile) === '128x72', `frame --final --scale 2: ${s.out}`);
    check(/a shot's draft is never scaled/.test(p.shot(['frame', 'bars', '--t', '0.2', '--scale', '2']).out), 'frame of the draft at a scale');
    check(!existsSync(path.join(p.root, 'footage/bars')) && !existsSync(path.join(p.root, '.audara-cache/shots/bars')), 'frame published or left something');
    check(/needs --t/.test(p.shot(['frame', 'bars']).out), 'frame without --t');
  } finally { p.done(); }
  const q = project();
  try {
    const r = q.shot(['frame', 'bars', '--t', '9']);
    check(r.code === 0 && r.out.trim().endsWith('bars-0.367s.png') && /frame 12 of 12/.test(r.out), `a shot without tiers, past its end: ${r.out}`);
  } finally { q.done(); }
});

test('check\'s measure against the shot as published is over whole 16x16 cells: a side not a multiple of 16 ends in a whole cell shifted inward, so a strip of a few pixels weighs as much as it covers', () => {
  const src = readFileSync(path.join(TEMPLATE, 'scripts/shot.ts'), 'utf8'), a = src.indexOf('function cellsApart('), b = src.indexOf('\n}\n', a);
  check(a >= 0 && b > a, 'cellsApart not found in shot.ts');
  const cellsApart = new Function(`${new Bun.Transpiler({ loader: 'ts' }).transformSync(src.slice(a, b + 2))}\nreturn cellsApart;`)() as (a: Uint8Array, b: Uint8Array, w: number) => number;
  const frame = (w: number, h: number, off: (x: number, y: number) => number) => {
    const x = new Uint8Array(w * h * 3), y = new Uint8Array(w * h * 3);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) for (let c = 0; c < 3; c++) { x[(j * w + i) * 3 + c] = 100; y[(j * w + i) * 3 + c] = 100 + off(i, j); }
    return cellsApart(x, y, w);
  };
  // (34x20: 4 apart on the last two columns, and on the last four rows: each is 2/16 or 4/16 of its cell)
  check(Math.abs(frame(34, 20, (x) => (x >= 32 ? 4 : 0)) - 0.5) < 1e-9, `the last two columns: ${frame(34, 20, (x) => (x >= 32 ? 4 : 0))}`);
  check(Math.abs(frame(34, 20, (_, y) => (y >= 16 ? 4 : 0)) - 1) < 1e-9, `the last four rows: ${frame(34, 20, (_, y) => (y >= 16 ? 4 : 0))}`);
  // (a cell all apart is still found whole, inside or at an edge; a side under 16 is one cell)
  check(frame(34, 20, (x, y) => (x < 16 && y < 16 ? 9 : 0)) === 9 && frame(34, 20, (x, y) => (x >= 18 && y >= 4 ? 9 : 0)) === 9, 'a whole cell apart');
  check(Math.abs(frame(10, 6, (x) => (x === 0 ? 6 : 0)) - 0.6) < 1e-9, `a frame under 16: ${frame(10, 6, (x) => (x === 0 ? 6 : 0))}`);
});

test('check with a tolerance: frames that differ by rounding agree, a detail moved still fails, thin bars moved by half their period too, faint ones as well, and so does every frame when something not an input changed since the make; exact (or "max": 0), the same rounding fails; the tolerance makes nothing stale', () => {
  const p = project(TIERED);
  try {
    check(p.shot(['make'], { NOISE: '1' }).code === 0, 'make');
    const exact = p.shot(['check', 'bars', '--n', '2'], { NOISE: '1' });
    check(exact.code === 1 && /differ from the shot/.test(exact.out), `exact: ${exact.out}`);
    writeFileSync(path.join(p.root, 'shots/bars/shot.json'), JSON.stringify({ ...TIERED, check: { max: 1, share: 0.01 } }));
    check(/bars: current/.test(p.shot(['status']).out), 'a tolerance made the shot stale');
    const ok = p.shot(['check', 'bars', '--n', '3'], { NOISE: '1' });
    check(ok.code === 0 && /agree within the recipe's tolerance \(by up to 1, on 0\.\d+% of the pixels at most\), and with the shot as published \(by up to [01]\.\d on average over 16x16 pixels, by more than 17 on 0\.000% of the pixels\)/.test(ok.out), `within: ${ok.out}`);
    const moved = p.shot(['check', 'bars', '--n', '2'], { NOISE: '1', DISPLACE: '1' });
    check(moved.code === 1 && /differ by more than the recipe's tolerance allows \(1 at most, on 1\.000% of the pixels; from the shot as published, 2 on average over 16x16 pixels, and 17 on 0\.010% of the pixels\)/.test(moved.out), `a detail moved: ${moved.out}`);
    // (something that isn't an input changed since the make: every run agrees with the others, none with the shot)
    const other = p.shot(['check', 'bars', '--n', '2'], { NOISE: '1', SHADE: '120' });
    check(other.code === 1 && /frame \d+ \(alone, and the shot as published: by \d+\.\d on average over 16x16 pixels\)/.test(other.out), `an input that isn't one: ${other.out}`);
    // (thin light bars, moved by half their period inside each cell: its averages of the pixels stay, how far apart they are doesn't)
    check(p.shot(['make', '--force'], { NOISE: '1', STRIPES: '0' }).code === 0, 'make of the stripes');
    const still = p.shot(['check', 'bars', '--n', '2'], { NOISE: '1', STRIPES: '0' });
    check(still.code === 0 && /by more than 17 on 0\.000% of the pixels/.test(still.out), `the stripes where they were: ${still.out}`);
    const thin = p.shot(['check', 'bars', '--n', '2'], { NOISE: '1', STRIPES: '4' });
    check(thin.code === 1 && /frame \d+ \(alone, and the shot as published: by \d+\.\d on average over 16x16 pixels\)/.test(thin.out), `the stripes moved: ${thin.out}`);
    // (faint ones, 15 levels over what they cover: no pixel past the edge of 17, half of them apart)
    check(p.shot(['make', '--force'], { NOISE: '1', STRIPES: '0', STRIPEDIFF: '15' }).code === 0, 'make of the faint stripes');
    const faint = p.shot(['check', 'bars', '--n', '2'], { NOISE: '1', STRIPES: '0', STRIPEDIFF: '15' });
    check(faint.code === 0, `the faint stripes where they were: ${faint.out}`);
    const fainter = p.shot(['check', 'bars', '--n', '2'], { NOISE: '1', STRIPES: '4', STRIPEDIFF: '15' });
    check(fainter.code === 1 && /frame \d+ \(alone, and the shot as published: by \d+\.\d on average over 16x16 pixels\)/.test(fainter.out), `the faint stripes moved: ${fainter.out}`);
    // (no difference allowed: the exact comparison, with the shot's own hashes)
    writeFileSync(path.join(p.root, 'shots/bars/shot.json'), JSON.stringify({ ...TIERED, check: { max: 0, share: 0 } }));
    const zero = p.shot(['check', 'bars', '--n', '2'], { NOISE: '1' });
    check(zero.code === 1 && /differ from the shot/.test(zero.out), `"max": 0: ${zero.out}`);
  } finally { p.done(); }
});

test('a version a running render opened (its lease) is kept by prune, and by clean; one of a process that ended is not', () => {
  const p = project();
  try {
    check(p.shot(['make']).code === 0, 'make 1');
    const g1 = p.json('footage/bars/manifest.json').dir;
    mkdirSync(path.join(p.root, '.audara-cache/leases'), { recursive: true });
    const lease = (pid: number) => writeFileSync(path.join(p.root, `.audara-cache/leases/${pid}.json`), JSON.stringify({ pid, shots: { bars: g1 } }));
    lease(process.pid);
    for (const tag of ['b', 'c']) { edit(p, tag); check(p.shot(['make']).code === 0, `make ${tag}`); }
    check(p.versions().includes(g1) && p.versions().length === 3, `leased version pruned: ${p.versions().join(', ')}`);
    check(p.shot(['clean']).code === 0 && p.versions().includes(g1) && p.versions().length === 2, `clean: ${p.versions().join(', ')}`);
    rmSync(path.join(p.root, `.audara-cache/leases/${process.pid}.json`));
    lease(999999);
    edit(p, 'd');
    check(p.shot(['make']).code === 0 && !p.versions().includes(g1), `a dead render's lease kept it: ${p.versions().join(', ')}`);
  } finally { p.done(); }
});

test('a project\'s own "tier" among a recipe\'s manifest fields is no tier: no draft said, no final asked for', () => {
  const p = project({ ...RECIPE, manifest: { tier: 'draft' } });
  try {
    check(p.shot(['make']).code === 0, 'make');
    const man = p.json('footage/bars/manifest.json');
    check(man.tier === 'draft' && p.json(`footage/bars/${man.dir}/made.json`).tier === undefined, 'the recipe\'s field');
    const st = p.shot(['status']).out;
    check(/bars: current \(g1-[0-9a-f]+, 12 frames/.test(st) && !/draft/.test(st), `status: ${st}`);
  } finally { p.done(); }
});

test('make of a shot with a draft says so when the project\'s render.ts is older than shot tiers; not when it has the guard, nor for a shot without tiers', () => {
  const p = project(TIERED);
  try {
    const note = /older than shot tiers/;
    writeFileSync(path.join(p.root, 'scripts/render.ts'), '// a render.ts of 0.21.0: shotManifests\n');
    const old = p.shot(['make']);
    check(old.code === 0 && note.test(old.out) && /make --final each shot with a draft/.test(old.out), `an older render.ts: ${old.out}`);
    cpSync(path.join(TEMPLATE, 'scripts/render.ts'), path.join(p.root, 'scripts/render.ts'));
    check(!note.test(p.shot(['make', '--force']).out), 'the template\'s render.ts');
  } finally { p.done(); }
  const q = project();
  try {
    writeFileSync(path.join(q.root, 'scripts/render.ts'), '// a render.ts of 0.21.0: shotManifests\n');
    check(!/older than shot tiers/.test(q.shot(['make']).out), 'a shot without tiers');
  } finally { q.done(); }
});

test('init\'s AGENTS.md speaks of a shot\'s draft only when a recipe declares one and the project\'s shot.ts makes them, and names an older render.ts that lacks the refusal', () => {
  const root = mkdtempSync(path.join(os.tmpdir(), 'audara shot init-'));
  const init = (dir: string) => Bun.spawnSync(['bun', path.resolve(TEMPLATE, '../../scripts/init.ts'), dir, '--no-install'], { stdout: 'pipe', stderr: 'pipe' });
  const agents = (dir: string) => readFileSync(path.join(dir, 'AGENTS.md'), 'utf8');
  const says = /has a draft \(the recipe's `"draft"`\): a plain `make` makes the shot's draft/;
  try {
    const dir = path.join(root, 'p');
    mkdirSync(path.join(dir, 'shots/bars'), { recursive: true });
    writeFileSync(path.join(dir, 'shots/bars/shot.json'), JSON.stringify(RECIPE));
    init(dir);
    check(/Shots made by programs:\*\* `bars` is drawn/.test(agents(dir)) && !says.test(agents(dir)), 'a shot without tiers');
    // (written by Windows PowerShell 5.1, with a byte-order mark)
    writeFileSync(path.join(dir, 'shots/bars/shot.json'), '﻿' + JSON.stringify(TIERED));
    init(dir);
    check(says.test(agents(dir)) && /`bars` has a draft/.test(agents(dir)) && /render\.ts refuses a shot's draft there/.test(agents(dir)) && !/refusal to make a final render/.test(agents(dir)), 'a shot with a draft');
    check(/at the render's `--scale` for a bigger master: 2 for 4K from 1080p, 3 from 720p/.test(agents(dir)) && !/`--scale 2` for a 4K render/.test(agents(dir)), 'the finals at the render\'s scale');
    // (a project of 0.21.0: its shot.ts has no tiers, so AGENTS.md says nothing of them; its render.ts lacks the refusal)
    const old = (file: string) => Bun.spawnSync(['git', 'show', `${BEFORE_TIERS}:skills/code-video/assets/template-webgl/scripts/${file}`], { cwd: REPO, stdout: 'pipe' }).stdout;
    if (!old.length) return;
    writeFileSync(path.join(dir, 'scripts/render.ts'), old('render.ts'));
    const r = init(dir);
    check(/refusal to make a final render or a poster from a shot's draft/.test(agents(dir)) && !/render\.ts refuses a shot's draft there/.test(agents(dir)) && /no refusal of a final render from a shot's draft/.test(r.stdout.toString()), `an older render.ts: ${r.stdout}`);
    writeFileSync(path.join(dir, 'scripts/shot.ts'), old('shot.ts'));
    init(dir);
    check(!says.test(agents(dir)) && !/shot's draft/.test(agents(dir)), 'an older shot.ts');
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('init\'s AGENTS.md: footage of a build is filmed small for review and again for the approved final; run again without --force on a project whose render.ts predates the stop on a capture\'s review take, it says so where the project films a build, and what to check until then', () => {
  const root = mkdtempSync(path.join(os.tmpdir(), 'audara shot init-'));
  const init = (dir: string) => Bun.spawnSync(['bun', path.resolve(TEMPLATE, '../../scripts/init.ts'), dir, '--no-install'], { stdout: 'pipe', stderr: 'pipe' }).stdout.toString();
  const agents = (dir: string) => readFileSync(path.join(dir, 'AGENTS.md'), 'utf8');
  const lacks = /refusal to make a final render or a poster from a review take of the project's own capture command \(until then, read the `manifest\.json` of each shot in `footage\/`/;
  try {
    const dir = path.join(root, 'p');
    init(dir);
    check(/its moments filmed from the log's commands, small and fast while they review the cut \(about 720p on the short side/.test(agents(dir)) && /again at the final render's size and sampling once they approve/.test(agents(dir)), 'how a build is filmed');
    check(!/at the render's size/.test(agents(dir)) && /720 px on its short side \(`--draft --scale 1` keeps/.test(agents(dir)), 'the old line, or no word of a draft\'s size');
    // (0.29.0's render.ts, as any from before the stop: without --accept)
    const render = path.join(dir, 'scripts/render.ts'), now = readFileSync(render, 'utf8');
    writeFileSync(render, now.replaceAll('--accept <shot,...>', ''));
    const none = init(dir);
    check(!lacks.test(agents(dir)) && !/720 px on its short side/.test(agents(dir)) && !/review take/.test(none) && readFileSync(render, 'utf8') !== now, 'a project that films nothing it built, or a render.ts replaced without --force');
    mkdirSync(path.join(dir, 'footage/jump'), { recursive: true });
    writeFileSync(path.join(dir, 'footage/jump/manifest.json'), JSON.stringify({ frames: 1, fps: 60, made: 'scripts/shot.ts' }));
    init(dir);
    check(!lacks.test(agents(dir)), 'a shot of shot.ts\'s alone');
    writeFileSync(path.join(dir, 'footage/jump/manifest.json'), '\uFEFF' + JSON.stringify({ frames: 1, fps: 60 }));
    check(/no refusal of a final render from a capture's review take/.test(init(dir)) && lacks.test(agents(dir)), 'a capture of its own');
    // (a folder per video: footage/<video>/<shot>/, which render.ts judges too)
    mkdirSync(path.join(dir, 'footage/cut'), { recursive: true });
    renameSync(path.join(dir, 'footage/jump'), path.join(dir, 'footage/cut/jump'));
    writeFileSync(path.join(dir, 'AGENTS.md'), agents(dir).replace(lacks, 'gone'));
    check(/no refusal of a final render from a capture's review take/.test(init(dir)) && lacks.test(agents(dir)), 'a capture in a folder of footage/');
    rmSync(path.join(dir, 'footage'), { recursive: true });
    writeFileSync(path.join(dir, 'docs/DEVELOPMENT_LOG.md'), '# Development log');
    init(dir);
    check(lacks.test(agents(dir)), 'a development log');
    writeFileSync(render, now);
    init(dir);
    check(!lacks.test(agents(dir)), 'this render.ts');
  } finally { rmSync(root, { recursive: true, force: true }); }
});

let passed = 0;
for (const [name, run] of cases.filter(([n]) => !process.env.ONLY || new RegExp(process.env.ONLY).test(n))) {
  try { await run(); passed++; console.log('PASS ' + name); }
  catch (e) { console.log('FAIL ' + name + ': ' + (e as Error).message); }
}
const ran = cases.filter(([n]) => !process.env.ONLY || new RegExp(process.env.ONLY).test(n)).length;
console.log(`${passed}/${ran} checks passed${leftovers ? `, ${leftovers} folder(s) left behind` : ''}`);
process.exitCode = passed === ran && !leftovers ? 0 : 1;
