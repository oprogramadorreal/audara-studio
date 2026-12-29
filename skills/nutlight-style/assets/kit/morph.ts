// One thing drawn from two sides, and the drawing between them (part of the Nutlight kit: scenes import from
// './index'). Each outline is read as its distance from its own middle, in the same directions as the other's, so
// what is at the top stays at the top. For closed shapes without deep hollows: a body, a haunch, a paw.
import type { Pt } from './art';
import { lerp, TAU } from '../engine/util';

const RAYS = 144, STEP = TAU / RAYS;
const WAY = Array.from({ length: RAYS }, (_, i): Pt => [Math.cos(i * STEP), Math.sin(i * STEP)]);

/** An outline as distances from its middle. */
export interface Rays { x: number; y: number; r: Float64Array }

/** Read an outline, its points in order round it, either way. */
export function rays(line: readonly Pt[]): Rays {
  const n = line.length, [x0, y0] = line[0]!;
  let area = 0, x = 0, y = 0;
  for (let i = 0; i < n; i++) {
    const a = line[i]![0] - x0, b = line[i]![1] - y0, q = line[(i + 1) % n]!, u = q[0] - x0, v = q[1] - y0;
    const k = a * v - u * b;
    area += k; x += k * (a + u); y += k * (b + v);
  }
  if (!Math.abs(area)) throw Error('Give an outline with some area');
  x = x0 + x / (3 * area); y = y0 + y / (3 * area);
  const r = new Float64Array(RAYS);
  let a = line[0]![0] - x, b = line[0]![1] - y, from = Math.atan2(b, a);
  for (let i = 1; i <= n; i++) {
    const q = line[i % n]!, u = q[0] - x, v = q[1] - y, cross = a * v - b * u, way = Math.atan2(v, u), by = way - from;
    const to = from + (by > Math.PI ? by - TAU : by < -Math.PI ? by + TAU : by);
    // (a hair past either end, so that no direction falls between two edges)
    for (let k = Math.ceil(Math.min(from, to) / STEP - 1e-6), last = Math.max(from, to) / STEP + 1e-6; k <= last; k++) {
      const j = ((k % RAYS) + RAYS) % RAYS, [dx, dy] = WAY[j]!, d = dx * (v - b) - dy * (u - a);
      if (d) r[j] = Math.max(r[j]!, cross / d);
    }
    a = u; b = v; from = way;
  }
  return { x, y, r };
}

/** `v` of the way from one outline to the other: the outline there, and what carries the inside of each drawing onto
 * it, its shading and its marks along with it. */
export function between(a: Rays, b: Rays, v: number) {
  const x = lerp(a.x, b.x, v), y = lerp(a.y, b.y, v);
  const line = WAY.map(([dx, dy], i): Pt => { const r = lerp(a.r[i]!, b.r[i]!, v); return [x + dx * r, y + dy * r]; });
  return { line, a: carry(a, b, v, x, y), b: carry(b, a, 1 - v, x, y) };
}

// The stretch that brings one shape nearest to the other, as much of it as the way they have come, about their middles.
function carry(from: Rays, to: Rays, k: number, x: number, y: number) {
  let xx = 0, xy = 0, yy = 0, ux = 0, uy = 0, vy = 0;
  for (let i = 0; i < RAYS; i++) {
    const [dx, dy] = WAY[i]!, p = from.r[i]! ** 2, q = from.r[i]! * to.r[i]!;
    xx += p * dx * dx; xy += p * dx * dy; yy += p * dy * dy;
    ux += q * dx * dx; uy += q * dx * dy; vy += q * dy * dy;
  }
  const d = xx * yy - xy * xy;
  const m11 = lerp(1, (ux * yy - uy * xy) / d, k), m21 = lerp(0, (uy * xx - ux * xy) / d, k);
  const m12 = lerp(0, (uy * yy - vy * xy) / d, k), m22 = lerp(1, (vy * xx - uy * xy) / d, k);
  return new DOMMatrix([m11, m12, m21, m22, x - m11 * from.x - m21 * from.y, y - m12 * from.x - m22 * from.y]);
}
