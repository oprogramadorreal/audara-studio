#!/usr/bin/env bun
// Review takes and drafts end to end: bun evals/tests/test_review_takes.ts
// A project init makes in a temp folder, whose own capture command (written here: a disc crossing thin bars, drawn at
// the size, supersampling and sub-frames asked for) publishes takes to footage/, played by a short 1080p video that
// render.ts renders with Chrome and ffmpeg. The tests that can't share a project's footage have a project each, and
// run at once. Nothing is spent. About a minute.
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const SKILL = path.resolve(import.meta.dir, '../../skills/code-video');
const root = realpathSync(mkdtempSync(path.join(os.tmpdir(), 'audara footage-')));
const BUN = process.execPath;
function check(value: unknown, message: string): asserts value { if (!value) throw new Error(message); }

/** The project's own capture command: size, supersampling and sub-frames are its parameters, and it marks what it made. */
const CAPTURE = `
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
const a = Object.fromEntries(process.argv.slice(2).join(' ').split('--').filter(Boolean).map((x) => x.trim().split(' ')));
const [w, h] = a.size.split('x').map(Number), ss = +(a.supersample ?? 1), samples = +a.samples, frames = +(a.frames ?? 4), fps = +(a.fps ?? 10);
const W = w * ss, H = h * ss, dir = 'footage/' + a.shot;
for (const d of ['full', 'proxy']) { rmSync(dir + '/' + d, { recursive: true, force: true }); mkdirSync(dir + '/' + d, { recursive: true }); }
const [pw, ph] = a.at1x.split('x').map((x) => Math.round(+x / 2));
const ff = Bun.spawn(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'gray', '-s', W + 'x' + H, '-r', String(fps), '-i', 'pipe:0', '-filter_complex',
  '[0:v]scale=' + w + ':' + h + ':flags=area,format=yuvj420p,split[f][q];[q]scale=' + pw + ':' + ph + ':flags=area[p]', '-map', '[f]', '-q:v', '2', dir + '/full/%06d.jpg', '-map', '[p]', '-q:v', '2', dir + '/proxy/%06d.jpg'], { stdin: 'pipe' });
for (let k = 0; k < frames; k++) {
  const sum = new Uint16Array(W * H);
  for (let s = 0; s < samples; s++) {
    // (a shutter of half a frame, its sub-frames centred on the frame's time)
    const t = (k + ((s + 0.5) / samples - 0.5) * 0.5) / fps, cx = (0.2 + t * 1.2) * W, cy = 0.5 * H, r = 0.12 * H;
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++)
      sum[i] += (x - cx) ** 2 + (y - cy) ** 2 < r * r ? 240 : (x * 48 / W) % 1 < 0.12 ? 150 : 30 + 60 * y / H;
  }
  ff.stdin.write(Uint8Array.from(sum, (v) => v / samples));
  await ff.stdin.flush();
}
ff.stdin.end();
if (await ff.exited) process.exit(1);
const [fw, fh] = a.at1x.split('x').map(Number);
writeFileSync(dir + '/manifest.json', JSON.stringify({ title: a.shot, frames, fps, size: [w, h], proxy: [pw, ph], tier: a.tier, size1x: [fw, fh], samples, supersample: ss,
  final: { samples: +a.finalSamples }, source: { run: 'run-1', from: 0, to: frames } }));
`;
const SCENE = `
import type * as THREE from 'three';
import { Scene, type Frame } from '../../../src/engine/scene';
import { openFootage, type Footage } from '../../../src/engine/footage';
const RECTS = { run: [0, 0, 1920, 1080], inset: [1240, 40, 640, 360], long: [0, 0, 1920, 1080] } as const;
export default class extends Scene {
  private clips: [keyof typeof RECTS, Footage][] = [];
  override async init() { for (const s of SHOTS) this.clips.push([s, await openFootage(this.ctx, s)]); }
  override prepare(t0: number, t1: number) { return Promise.all(this.clips.map(([, c]) => c.prepare(t0, t1))); }
  override render(f: Frame, out: THREE.WebGLRenderTarget) { for (const [s, c] of this.clips) this.ctx.comp.draw(this.ctx.renderer, c.frame(f.t), out, { rect: [...RECTS[s]] }); }
  override dispose() { for (const [, c] of this.clips) c.dispose(); }
}
`;
/** The first project, installed once; the others are copies of it that link its packages. */
let first = '';
function project(name: string, shots: string[], duration: number, fps = 10) {
  const dir = path.join(root, name);
  if (!first) {
    const r = Bun.spawnSync([BUN, path.join(SKILL, 'scripts/init.ts'), dir, '--video', 'cut'], { stdout: 'pipe', stderr: 'pipe' });
    check(existsSync(path.join(dir, 'node_modules/vite')), `init: ${r.stdout}${r.stderr}`);
    first = dir;
  } else {
    cpSync(first, dir, { recursive: true, filter: (f) => !['node_modules', 'out', 'footage'].includes(path.relative(first, f).split(path.sep)[0]!) });
    // (a render keeps its dependency cache in node_modules: a folder of the project's own holding links)
    mkdirSync(path.join(dir, 'node_modules'));
    for (const d of readdirSync(path.join(first, 'node_modules'))) if (!d.startsWith('.vite')) symlinkSync(path.join(first, 'node_modules', d), path.join(dir, 'node_modules', d), 'junction');
  }
  mkdirSync(path.join(dir, 'tools'), { recursive: true });
  writeFileSync(path.join(dir, 'tools/capture.ts'), CAPTURE);
  writeFileSync(path.join(dir, 'videos/cut/video.json'), JSON.stringify({ title: 'cut', size: [1920, 1080], fps, audio: null, duration, bpm: 120 }));
  writeFileSync(path.join(dir, 'videos/cut/scenes/play.ts'), `const SHOTS = ${JSON.stringify(shots)} as const;\n${SCENE}`);
  const tl = path.join(dir, 'videos/cut/timeline.ts');
  writeFileSync(tl, readFileSync(tl, 'utf8').replace(/return \[[\s\S]*\];/, "return [E('play', 'play', 0, audio.duration)];"));
  const run = async (args: string[]) => {
    const p = Bun.spawn([BUN, ...args], { cwd: dir, stdout: 'pipe', stderr: 'pipe' });
    const [o, e, code] = await Promise.all([new Response(p.stdout).text(), new Response(p.stderr).text(), p.exited]);
    return { code, out: o + e };
  };
  const file = (f: string) => path.join(dir, f);
  return {
    dir, file, exists: (f: string) => existsSync(file(f)),
    render: (...args: string[]) => run(['scripts/render.ts', args[0]!, '--video', 'cut', ...args.slice(1)]),
    async film(shot: string, o: Record<string, string | number>) {
      const r = await run(['tools/capture.ts', ...Object.entries({ shot, ...o }).flatMap(([k, v]) => [`--${k}`, String(v)])]);
      check(r.code === 0, `capture ${shot}: ${r.out}`);
    },
    manifest: (shot: string) => JSON.parse(readFileSync(file(`footage/${shot}/manifest.json`), 'utf8')),
    setManifest(shot: string, change: Record<string, unknown>) {
      const f = file(`footage/${shot}/manifest.json`);
      writeFileSync(f, JSON.stringify({ ...JSON.parse(readFileSync(f, 'utf8')), ...change }));
    },
  };
}
const size = (file: string) => Bun.spawnSync(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0:s=x', file]).stdout.toString().trim();
const frames = (file: string) => Bun.spawnSync(['ffmpeg', '-v', 'error', '-i', file, '-map', '0:v', '-f', 'framemd5', '-']).stdout.toString().split('\n').filter((l) => l && !l.startsWith('#')).map((l) => l.split(',').at(-1)!.trim());
/** PSNR of b, brought to a's size, against a: how alike two pictures of different sizes are. */
const psnr = (a: string, b: string, at: string) => Number(/average:(\S+)/.exec(Bun.spawnSync(['ffmpeg', '-hide_banner', '-i', a, '-i', b, '-lavfi', `[1:v]scale=${at}:flags=area[s];[0:v][s]psnr`, '-f', 'null', '-']).stderr.toString())?.[1].replace('inf', '99'));

const cases: [string, () => Promise<void>][] = [];
const test = (name: string, run: () => Promise<void>) => cases.push([name, run]);

const REVIEW = { size: '1280x720', at1x: '1920x1080', samples: 1, finalSamples: 4, tier: 'draft' };
const a = project('takes', ['run', 'inset'], 0.4), b = project('jobs', ['long'], 9, 5), c = project('old', ['run'], 0.4);

test('a capture\'s review takes: every look renders them and names them; the final render and a poster stop at any --scale, writing nothing, until each is filmed at the size and samples that render needs, or --accept names it', async () => {
  await Promise.all([a.film('run', REVIEW), a.film('inset', { ...REVIEW, size: '640x360', at1x: '640x360' })]);
  const named = /review takes here, not for a final render or a poster: inset \(640x360, 1 sample a frame; a final render at --scale [12] needs (640x360|1280x720), 4 samples a frame\), run \(1280x720, 1 sample a frame; a final render at --scale [12] needs (1920x1080|3840x2160), 4 samples a frame\)/;
  const looks: [string, string[], string][] = [
    ['stills', ['stills', '--t', '0.2'], 'out/cut/stills/f_0000.20.png'],
    ['stills at 2x', ['stills', '--t', '0.2', '--scale', '2', '--out', 'out/2x'], 'out/2x/f_0000.20.png'],
    ['a sheet', ['sheet', '--n', '2', '--out', 'out/cut/sheet.png'], 'out/cut/sheet.png'],
    ['verify', ['verify'], 'out/cut/verify.json'],
    ['a range', ['video', '--from', '0.1', '--to', '0.3'], 'out/cut/cut-0.1-0.3.mp4'],
    ['--only', ['video', '--only', 'play'], 'out/cut/cut-only-play.mp4'],
    ['--draft', ['video', '--draft'], 'out/cut/cut-draft.mp4'],
    ['--as-preview', ['video', '--as-preview'], 'out/cut/cut-preview.mp4'],
    ['a poster --as-preview', ['poster', '--t', '0.2', '--as-preview'], 'out/cut/poster-preview.png'],
  ];
  // (the first alone: it builds the project's dependency cache, which renders started at once would each build)
  for (const some of [looks.slice(0, 1), looks.slice(1, 5), looks.slice(5)]) await Promise.all(some.map(async ([what, args, file]) => {
    const r = await a.render(...args);
    check(r.code === 0 && a.exists(file) && named.test(r.out), `${what}: ${r.code} ${r.out}`);
  }));
  check(size(a.file('out/cut/cut-draft.mp4')) === '1280x720', `a draft's size: ${size(a.file('out/cut/cut-draft.mp4'))}`);
  const stops = async (args: string[], ...says: RegExp[]) => {
    const r = await a.render(...args);
    check(r.code === 1 && !a.exists('out/cut/cut.mp4') && !a.exists('out/cut/poster.png') && !a.exists('out/named.mp4') && says.every((x) => x.test(r.out)), `${args.join(' ')}: ${r.code} ${r.out}`);
  };
  const film = /film them again with the project's own capture command at the final's size and sampling, the same run, camera, frames and rate/;
  await Promise.all([
    stops(['video'], /run: a review take \(1280x720, 1 sample a frame\); this render needs 1920x1080, 4 samples a frame/, /inset: a review take \(640x360, 1 sample a frame\); this render needs 640x360, 4 samples a frame/, film, /--accept inset,run/),
    stops(['video', '--scale', '2', '--out', 'out/named.mp4'], /run: a review take .*this render needs 3840x2160, 4 samples a frame/, film),
    stops(['poster', '--t', '0.2'], /a poster, the frame at full quality, isn't made from these takes/, film),
    stops(['poster', '--t', '0.2', '--accept', 'run'], /isn't made from this take:\n {2}inset: a review take/),
    stops(['video', '--accept', 'rnu,run'], /--accept rnu: this video opens no such shot. The shots it opens: inset, run/),
  ]);
  // (the inset's review take relabelled: its final's pixels, one sample; and the run filmed at 1x)
  a.setManifest('inset', { tier: 'final' });
  await a.film('run', { ...REVIEW, size: '1920x1080', samples: 4, tier: 'final' });
  await stops(['video'], /isn't made from this take:\n {2}inset: fewer samples than the 4 its final takes \(640x360, 1 sample a frame\); this render needs 640x360, 4 samples a frame/);
  // the approved picture, only cleaner: a review take's frame against the final's, brought to its size
  await a.film('inset', { ...REVIEW, size: '640x360', at1x: '640x360', samples: 4, tier: 'final' });
  const before = a.file('out/cut/stills/f_0000.20.png');
  const [same, poster, final, bigger] = await Promise.all([
    a.render('stills', '--t', '0.2', '--out', 'out/after'), a.render('poster', '--t', '0.2'), a.render('video'), a.render('video', '--scale', '2', '--out', 'out/named.mp4')]);
  check(same.code === 0 && !/review take/.test(same.out), `stills of finals: ${same.out}`);
  const like = psnr(before, a.file('out/after/f_0000.20.png'), '1920x1080');
  check(like > 24 && like < 60, `the final's frame against the review take's: ${like} dB (the same picture, not the same take)`);
  check(poster.code === 0 && a.exists('out/cut/poster.png'), `a poster of finals: ${poster.out}`);
  check(final.code === 0 && size(a.file('out/cut/cut.mp4')) === '1920x1080', `the final render: ${final.out}`);
  // (a 4K master of the 1080p video: the finals made for 1x aren't enough)
  check(bigger.code === 1 && !a.exists('out/named.mp4') && /run: smaller than the 3840x2160 it fills in this render \(1920x1080, 4 samples a frame\)/.test(bigger.out) && /inset: smaller than the 1280x720/.test(bigger.out), `a 4K master from 1x finals: ${bigger.code} ${bigger.out}`);
  await a.film('run', { ...REVIEW, size: '3840x2160', samples: 4, tier: 'final' });
  const master = await a.render('video', '--scale', '2', '--accept', 'inset', '--out', 'out/named.mp4');
  check(master.code === 0 && size(a.file('out/named.mp4')) === '3840x2160' && /accepted as they are \(--accept\): inset, smaller than the 1280x720 it fills in this render \(640x360, 4 samples a frame\)/.test(master.out), `the 4K master, the inset accepted: ${master.code} ${master.out}`);
});

test('a draft is 720 px on its short side, drawn at the video\'s size: in pieces, the same frames as in one run and no jump where they meet; --scale 1 keeps the video\'s size, and pieces of one size don\'t resume a render of the other', async () => {
  await b.film('long', { ...REVIEW, size: '640x360', frames: 45, fps: 5 });
  check((await b.render('stills', '--t', '0')).code === 0, 'the first render');
  const [whole, pieces, full] = await Promise.all([
    b.render('video', '--draft', '--crf', '0', '--out', 'out/whole.mp4'), b.render('video', '--draft', '--crf', '0', '--jobs', '2', '--out', 'out/pieces.mp4'),
    b.render('video', '--draft', '--scale', '1', '--crf', '0', '--from', '0', '--to', '1', '--out', 'out/full.mp4')]);
  check(whole.code === 0 && pieces.code === 0 && full.code === 0, `${whole.out}\n${pieces.out}\n${full.out}`);
  check(/1280x720 \(drawn at 1920x1080; --scale 1 keeps that size\)/.test(whole.out) && size(b.file('out/pieces.mp4')) === '1280x720' && size(b.file('out/full.mp4')) === '1920x1080', `sizes: ${whole.out}`);
  const one = frames(b.file('out/whole.mp4')), two = frames(b.file('out/pieces.mp4'));
  check(one.length === 45 && new Set(one).size > 40 && one.join() === two.join() && !/WARNING/.test(pieces.out) && !/weren't compared/.test(pieces.out), `in one run and in pieces: ${one.length}, ${two.length} frames; ${pieces.out}`);
  const like = psnr(b.file('out/whole.mp4'), b.file('out/full.mp4'), '1280x720');
  check(like > 38, `a draft's frames against the video's own size, brought down: ${like} dB`);
  // (a render that stops with one piece done: a frame of the other is missing)
  const missing = b.file('footage/long/full/000044.jpg'), kept = readFileSync(missing);
  rmSync(missing);
  const cut = async (n: string, ...more: string[]) => {
    const r = await b.render('video', '--draft', '--jobs', '2', '--out', `out/${n}.mp4`, ...more);
    check(r.code === 1 && /1 of 2 pieces are done/.test(r.out), `the render cut short: ${r.code} ${r.out}`);
  };
  await Promise.all([cut('small'), cut('large', '--scale', '1')]);
  const [toLarge, toSmall] = await Promise.all([b.render('video', '--draft', '--jobs', '2', '--resume', '--scale', '1', '--out', 'out/small.mp4'), b.render('video', '--draft', '--jobs', '2', '--resume', '--out', 'out/large.mp4')]);
  for (const r of [toLarge, toSmall]) check(r.code === 1 && /made before a change of --scale/.test(r.out), `resumed at the other size: ${r.code} ${r.out}`);
  writeFileSync(missing, kept);
});

test('a manifest without a tier renders as before (a recording, a kept capture), a shot in a folder of a folder is seen, and a project whose src/main.ts can\'t send a smaller frame drafts at the video\'s size', async () => {
  await c.film('run', REVIEW);
  c.setManifest('run', { tier: undefined });
  const main = c.file('src/main.ts'), text = readFileSync(main, 'utf8');
  check(text.includes('    streamsSmaller: true,\n'), 'main.ts says it can');
  writeFileSync(main, text.replace('    streamsSmaller: true,\n', ''));
  const final = await c.render('video'), draft = await c.render('video', '--draft');
  check(final.code === 0 && c.exists('out/cut/cut.mp4') && !/review take|--accept/.test(final.out), `no tier: ${final.code} ${final.out}`);
  check(draft.code === 0 && size(c.file('out/cut/cut-draft.mp4')) === '1920x1080', `an older main.ts: ${draft.code} ${draft.out}`);
  cpSync(c.file('footage/run'), c.file('footage/cut/run'), { recursive: true });
  writeFileSync(c.file('footage/cut/run/manifest.json'), JSON.stringify({ ...c.manifest('run'), tier: 'draft' }));
  const scene = c.file('videos/cut/scenes/play.ts');
  writeFileSync(scene, readFileSync(scene, 'utf8').replace('openFootage(this.ctx, s)', "openFootage(this.ctx, 'cut/' + s)"));
  const deep = await c.render('video', '--out', 'out/deep.mp4');
  check(deep.code === 1 && /cut\/run: a review take/.test(deep.out) && !c.exists('out/deep.mp4'), `footage/cut/run: ${deep.code} ${deep.out}`);
});

const only = process.env.ONLY ? new RegExp(process.env.ONLY) : null, chosen = cases.filter(([n]) => !only || only.test(n));
const results = await Promise.all(chosen.map(async ([name, run]) => {
  try { await run(); console.log('PASS ' + name); return true; }
  catch (e) { console.log(`FAIL ${name}: ${(e as Error).message}`); return false; }
}));
if (process.env.KEEP) console.log(root);
else for (let i = 0; i < 10; i++) { try { rmSync(root, { recursive: true, force: true }); break; } catch { await Bun.sleep(300); } }
console.log(`${results.filter(Boolean).length}/${chosen.length} checks passed`);
process.exit(results.every(Boolean) ? 0 : 1);
