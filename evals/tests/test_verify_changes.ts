#!/usr/bin/env bun
// Offline checks of what `render.ts verify` says changed since an earlier report:
//   bun evals/tests/test_verify_changes.ts
// Executes the actual functions from render.ts (the thumbnails beside a report, the rounding-step test and
// changesSince) on synthetic shots. No Chrome or GPU; a temp folder for the thumbnail files.
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const source = await Bun.file(path.resolve(import.meta.dir, '../../skills/code-video/assets/template-webgl/scripts/render.ts')).text();
const transpiler = new Bun.Transpiler({ loader: 'ts' });
function extract(start: string, end: string) {
  const a = source.indexOf(start), b = source.indexOf(end, a);
  assert(a >= 0 && b > a, `renderer extraction markers changed: ${start}`);
  return transpiler.transformSync(source.slice(a, b));
}
const js = extract('const ROUND_MAX = 2', '\nasync function verify(');
const SCALE = 1, ONLY: string[] = [], HASH_VERSION = 2;
const R = new Function('path', 'existsSync', 'readFileSync', 'Buffer', 'Bun', 'SCALE', 'ONLY', 'HASH_VERSION',
  `${js}\nreturn { ROUND_MAX, ROUND_SHARE, THUMB_W, THUMB_H, packThumbs, readThumbs, digestOf, roundingSized, changesSince };`)(
  path, existsSync, readFileSync, Buffer, Bun, SCALE, ONLY, HASH_VERSION);

const W = 1920, H = 1080, PX = W * H, CELLS = R.THUMB_W * R.THUMB_H * 3;
const tmp = mkdtempSync(path.join(os.tmpdir(), 'audara-verify-changes-'));
let failed = 0;
function test(name: string, fn: () => void) {
  try { fn(); console.log(`ok   ${name}`); } catch (e) { failed++; console.log(`FAIL ${name}\n${(e as Error).stack}`); }
}
const b64 = (u: Uint8Array) => Buffer.from(u).toString('base64');
/** A shot: a hash, a thumbnail of one grey (plus `bump` on cell 0) and sums of that grey over the frame (plus `dsum`). */
function shot(t: number, hash: string, grey = 100, bump = 0, dsum = 0) {
  const th = new Uint8Array(CELLS).fill(grey);
  th[0] = grey + bump;
  return { t, scenes: ['a'], hash, thumb: b64(th), sum: [grey * PX + dsum, grey * PX, grey * PX] };
}
const info = { video: 'v', logicalWidth: W, logicalHeight: H, fps: 30, exporting: true, duration: 10, timeline: [] };
const prevReport = (shots: { t: number; hash: string }[], thumbs?: string) => ({
  video: 'v', size: [W, H], scale: SCALE, fps: 30, path: 'full quality (ctx.export)', only: null, hashVersion: HASH_VERSION,
  duration: 10, timeline: [], at: '2026-12-10T10:00:00.000Z', shots: shots.map(({ t, hash }) => ({ t, scenes: ['a'], hash })),
  ...(thumbs ? { thumbs: { sha256: thumbs } } : {}),
});

test('thumbnails round-trip through the file beside the report, bound by its digest', () => {
  const shots = [shot(0, 'h0'), shot(0.49997, 'h1', 80, 3), shot(1 / 3, 'h2', 200, 0, 12345)];
  const bytes: Uint8Array = R.packThumbs(shots, [W, H]);
  const rep = path.join(tmp, 'verify.json');
  writeFileSync(`${rep}.thumbs`, bytes);
  const m = R.readThumbs(rep, R.digestOf(bytes));
  assert(m instanceof Map, String(m));
  assert.deepEqual([...m.keys()], [0, 0.49997, 1 / 3]);  // (times as exact keys, as the report keeps them)
  assert.equal(m.get(0.49997).thumb[0], 83);
  assert.equal(m.get(1 / 3).sum[0], 200 * PX + 12345);
  assert.match(R.readThumbs(rep, undefined), /no thumbnails \(an older render\.ts\)/);
  assert.match(R.readThumbs(rep, 'f'.repeat(64)), /another run's/);
  assert.match(R.readThumbs(path.join(tmp, 'elsewhere.json'), R.digestOf(bytes)), /no elsewhere\.json\.thumbs beside it/);
});

test('a rounding step passes; a level more in a cell, a tint of the whole frame, or sums past the bound do not', () => {
  const rec = (s: ReturnType<typeof shot>) => ({ thumb: new Uint8Array(Buffer.from(s.thumb, 'base64')), sum: s.sum });
  const most = Math.floor(R.ROUND_SHARE * PX) * R.ROUND_MAX;  // 0.05% of the pixels moving 2 levels
  const base = rec(shot(0, 'x'));
  assert.equal(R.roundingSized(base, rec(shot(0, 'y')), PX), true);
  assert.equal(R.roundingSized(base, rec(shot(0, 'y', 100, 1, most)), PX), true);
  assert.equal(R.roundingSized(base, rec(shot(0, 'y', 100, 1, most + 1)), PX), false);
  assert.equal(R.roundingSized(base, rec(shot(0, 'y', 100, 2)), PX), false);
  assert.equal(R.roundingSized(base, rec(shot(0, 'y', 101)), PX), false);  // every cell +1: the sums move by the frame
});

test('changesSince counts every changed hash, and lists the rounding-sized ones apart from the stretches', () => {
  const was = [shot(0, 'a'), shot(0.5, 'b'), shot(1, 'c'), shot(1.5, 'd'), shot(2, 'e')];
  const now = [shot(0, 'a'), shot(0.5, 'B', 100, 1), shot(1, 'C', 100, 0, 500), shot(1.5, 'D', 140), shot(2, 'E', 100, 9)];
  const thumbs = R.readThumbs(path.join(tmp, 'v2.json'), (() => {
    const b = R.packThumbs(was, [W, H]); writeFileSync(path.join(tmp, 'v2.json.thumbs'), b); return R.digestOf(b);
  })());
  const c = R.changesSince(prevReport(was), 'out/v/verify.json', now, info, [], thumbs, PX);
  assert.equal(c.report.compared, 5);
  assert.equal(c.report.changed, 4);  // (the exact count of hashes that changed)
  assert.deepEqual(c.report.roundingOnly, { count: 2, times: [0.5, 1] });
  assert.equal(c.report.thumbs, 'compared');
  assert.deepEqual(c.report.stretches.map((s: any) => [s.from, s.to]), [[1.5, 2]]);
  assert.match(c.lines[0], /: 2 of 5 sampled frames, in 1\.500–2\.000 s \('a'\)/);
  assert.match(c.lines[1], /^2 more changed by a rounding step at most.*: 0\.500 s, 1\.000 s$/);

  const only = R.changesSince(prevReport(was), 'x', [shot(0, 'a'), shot(0.5, 'B', 100, 1)], info, [], thumbs, PX);
  assert.match(only.lines[0], /: no sampled frame beyond a rounding step \(2 compared\)/);
  assert.match(only.lines[1], /^1 changed by a rounding step at most/);

  const none = R.changesSince(prevReport(was), 'x', now, info, [], 'no verify.json.thumbs beside it', PX);
  assert.equal(none.report.roundingOnly.count, 0);
  assert.deepEqual(none.report.stretches.map((s: any) => [s.from, s.to]), [[0.5, 2]]);
  assert.match(none.lines.at(-1), /every changed frame counts: no verify\.json\.thumbs beside it/);
});

rmSync(tmp, { recursive: true, force: true });
if (failed) { console.log(`${failed} failed`); process.exit(1); }
console.log('all passed');
