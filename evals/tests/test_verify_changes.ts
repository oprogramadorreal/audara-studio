#!/usr/bin/env bun
// Offline checks of what `render.ts verify` says changed since an earlier report:
//   bun evals/tests/test_verify_changes.ts
// Executes the actual code from render.ts (the page's cells of a frame, the file of them beside a report, the
// rounding-step test and changesSince) on synthetic frames. No Chrome or GPU; a temp folder for the files.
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
  `${js}\nreturn { ROUND_MAX, ROUND_SHARE, CELLS_W, CELLS_H, packCells, readCells, cellValues, digestOf, roundingSized, changesSince };`)(
  path, existsSync, readFileSync, Buffer, Bun, SCALE, ONLY, HASH_VERSION);
// (the page's own code for a frame's cells, from inside verifyInPage)
const pageCells = new Function('p', 'cellsW', 'cellsH', 'btoa',
  `${extract('    const CW = cellsW, CH = cellsH', '    // 1. every word')}\nreturn cells;`);

const W = 1920, H = 1080;
const cellsOf = pageCells({ width: W, height: H }, R.CELLS_W, R.CELLS_H, btoa) as (b: Uint8Array) => { cells: string };
const tmp = mkdtempSync(path.join(os.tmpdir(), 'audara-verify-changes-'));
let failed = 0;
function test(name: string, fn: () => void) {
  try { fn(); console.log(`ok   ${name}`); } catch (e) { failed++; console.log(`FAIL ${name}\n${(e as Error).stack}`); }
}
/** A frame (RGBA, as readPixels gives it) drawn by f(x, y) -> [r, g, b]. */
function frame(f: (x: number, y: number) => number[]) {
  const b = new Uint8Array(W * H * 4);
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) { const c = f(x, y); b[i] = c[0]!; b[i + 1] = c[1]!; b[i + 2] = c[2]!; b[i + 3] = 255; }
  return b;
}
const scene = (x: number, y: number) => [(x * 7 + y * 3) % 200 + 20, (x * 3 + y * 5) % 180 + 30, ((x ^ y) & 63) + 90];
const base = frame(scene);
const vals = (b: Uint8Array) => R.cellValues(cellsOf(b).cells) as Float64Array;
const rounded = (b: Uint8Array) => R.roundingSized(vals(base), vals(b), [W, H]);

test("a few pixels a level or two off read as a rounding step; changes that keep a cell's sums don't", () => {
  const few = base.slice();  // (180 pixels, a level or two, as the laptop GPU's flake had them)
  for (let k = 0; k < 180; k++) { const i = ((k * 104729) % (W * H)) * 4; few[i] += 1; few[i + 1] -= 2; }
  assert.equal(rounded(few), true);
  assert.equal(rounded(base.slice()), true);
  // Codex's case: 30-pixel black and white stripes, inverted (every pixel 255 off; each cell's sums unchanged)
  const stripes = frame((x) => (Math.floor(x / 30) % 2 ? [255, 255, 255] : [0, 0, 0]));
  const inverted = frame((x) => (Math.floor(x / 30) % 2 ? [0, 0, 0] : [255, 255, 255]));
  assert.equal(R.roundingSized(vals(stripes), vals(inverted), [W, H]), false);
  const hstripes = frame((_, y) => (Math.floor(y / 30) % 2 ? [255, 255, 255] : [0, 0, 0]));
  const hinverted = frame((_, y) => (Math.floor(y / 30) % 2 ? [0, 0, 0] : [255, 255, 255]));
  assert.equal(R.roundingSized(vals(hstripes), vals(hinverted), [W, H]), false);
  // red and green swapped in a patch (brightness kept), the whole frame a level brighter, a block moved 3 px
  assert.equal(rounded(frame((x, y) => { const c = scene(x, y); return x > 900 && x < 1000 && y > 500 && y < 600 ? [c[1]!, c[0]!, c[2]!] : c; })), false);
  assert.equal(rounded(frame((x, y) => scene(x, y).map((v) => v + 1))), false);
  const block = (dx: number) => frame((x, y) => (x >= 700 + dx && x < 740 + dx && y >= 300 && y < 340 ? [250, 250, 250] : [10, 10, 10]));
  assert.equal(R.roundingSized(vals(block(0)), vals(block(3)), [W, H]), false);
  // the limit, as the report says: a thin line moved a pixel is a change that small
  const line = (dx: number) => frame((x, y) => (x === 765 + dx && y >= 240 && y < 360 ? [210, 210, 210] : [10, 10, 10]));
  assert.equal(R.roundingSized(vals(line(0)), vals(line(1)), [W, H]), true);
  // and so is a checkerboard of 30-pixel squares inverted (Codex's): each 120-pixel cell holds a balanced 4 x 4 of
  // them, so its sums and moments don't move; the changed hash is what the report leads with
  const board = (flip: number) => frame((x, y) => ((Math.floor(x / 30) + Math.floor(y / 30) + flip) % 2 ? [255, 255, 255] : [0, 0, 0]));
  assert.equal(R.roundingSized(vals(board(0)), vals(board(1)), [W, H]), true);
});

test('cells round-trip through the file beside the report, bound by its digest', () => {
  const shots = [{ t: 0, cells: cellsOf(base).cells }, { t: 0.49997, cells: cellsOf(base).cells }, { t: 1 / 3, cells: cellsOf(base).cells }];
  const bytes: Uint8Array = R.packCells(shots, [W, H]);
  const rep = path.join(tmp, 'verify.json');
  writeFileSync(`${rep}.cells`, bytes);
  const m = R.readCells(rep, R.digestOf(bytes));
  assert(typeof m !== 'string', String(m));
  assert.deepEqual(m.px, [W, H]);
  assert.deepEqual([...m.at.keys()], [0, 0.49997, 1 / 3]);  // (times as exact keys, as the report keeps them)
  assert.deepEqual([...m.at.get(1 / 3)], [...vals(base)]);
  assert.match(R.readCells(rep, undefined), /no cells \(an older render\.ts\)/);
  assert.match(R.readCells(rep, 'f'.repeat(64)), /another run's/);
  assert.match(R.readCells(path.join(tmp, 'elsewhere.json'), R.digestOf(bytes)), /no elsewhere\.json\.cells beside it/);
  writeFileSync(path.join(tmp, 'short.json.cells'), bytes.subarray(0, 100));
  assert.match(R.readCells(path.join(tmp, 'short.json'), R.digestOf(bytes.subarray(0, 100))), /cut short/);
});

test('changesSince counts every changed hash, and lists the rounding-sized ones apart, with their times', () => {
  const few = base.slice();
  for (let k = 0; k < 50; k++) few[((k * 7919) % (W * H)) * 4] += 1;
  const moved = frame((x, y) => scene(x + 2, y));
  const c0 = cellsOf(base).cells, cFew = cellsOf(few).cells, cMoved = cellsOf(moved).cells;
  const shot = (t: number, hash: string, cells: string) => ({ t, scenes: ['a'], hash, cells });
  const was = [shot(0, 'a', c0), shot(0.5, 'b', c0), shot(1, 'c', c0), shot(1.5, 'd', c0), shot(2, 'e', c0)];
  const now = [shot(0, 'a', c0), shot(0.5, 'B', cFew), shot(1, 'C', cFew), shot(1.5, 'D', cMoved), shot(2, 'E', cMoved)];
  const b = R.packCells(was, [W, H]);
  writeFileSync(path.join(tmp, 'v2.json.cells'), b);
  const cells = R.readCells(path.join(tmp, 'v2.json'), R.digestOf(b));
  const info = { video: 'v', logicalWidth: W, logicalHeight: H, fps: 30, exporting: true, duration: 10, timeline: [] };
  const prev = { video: 'v', size: [W, H], scale: SCALE, fps: 30, path: 'full quality (ctx.export)', only: null, hashVersion: HASH_VERSION,
    duration: 10, timeline: [], at: '2026-12-10T10:00:00.000Z', shots: was.map(({ t, hash }) => ({ t, scenes: ['a'], hash })) };
  const c = R.changesSince(prev, 'out/v/verify.json', now, info, [], cells);
  assert.equal(c.report.compared, 5);
  assert.equal(c.report.changed, 4);  // (the exact count of hashes that changed)
  assert.equal(c.report.roundingSized.count, 2);
  assert.deepEqual(c.report.roundingSized.times, [0.5, 1]);
  assert.match(c.report.roundingSized.by, /evidence, not the cause/);
  assert.equal(c.report.cells, 'compared');
  assert.deepEqual(c.report.stretches.map((s: any) => [s.from, s.to]), [[1.5, 2]]);
  assert.match(c.lines[0], /: 2 of 5 sampled frames, in 1\.500–2\.000 s \('a'\)/);
  assert.match(c.lines[1], /^2 more whose hash changed, each with its 16x9 cells' sums and moments within a rounding step's tolerances: 0\.500 s, 1\.000 s: .*; look at any outside the change$/);

  // (one changed hash, its cells within the tolerances: the count of hashes leads, not "no frame changed")
  const only = R.changesSince(prev, 'x', [shot(0, 'a', c0), shot(0.5, 'B', cFew)], info, [], cells);
  assert.match(only.lines[0], /: 1 of 2 sampled frames' hashes, its 16x9 cells' sums and moments within a rounding step's tolerances$/);
  assert.match(only.lines[1], /^at 0\.500 s: as when a GPU rounds/);
  const same = R.changesSince(prev, 'x', [shot(0, 'a', c0)], info, [], cells);
  assert.match(same.lines[0], /: no sampled frame \(1 compared\)$/);

  const none = R.changesSince(prev, 'x', now, info, [], 'no verify.json.cells beside it');
  assert.equal(none.report.roundingSized.count, 0);
  assert.deepEqual(none.report.stretches.map((s: any) => [s.from, s.to]), [[0.5, 2]]);
  assert.match(none.lines.at(-1), /every changed frame counts: no verify\.json\.cells beside it/);
});

rmSync(tmp, { recursive: true, force: true });
if (failed) { console.log(`${failed} failed`); process.exit(1); }
console.log('all passed');
