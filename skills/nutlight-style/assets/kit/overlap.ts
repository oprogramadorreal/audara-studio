// Optional rehearsal of pairs of drawings. Guides have width in the
// picture, not in depth. Two cards passing one another should be free
// to overlap on screen. A turning card can actually cut through another.
import { Matrix4 } from 'three';
import { hash } from '../engine/util';
import type { Pt } from './art';
import type { Cutout } from './cutout';
import type { BodyPart } from './squirrel';

const eps = 1e-7;

function distance2(p: Pt, a: Pt, b: Pt) {
  const x = b[0] - a[0],
    y = b[1] - a[1],
    u = p[0] - a[0],
    v = p[1] - a[1];
  const k = Math.min(1, Math.max(0, (x * u + y * v) / (x * x + y * y || 1)));
  return (u - k * x) ** 2 + (v - k * y) ** 2;
}

/** Seeded placements in a rectangle (X/Y in the picture or X/Z
 * on the ground). Radius leaves room for each item. Keep a route
 * clear with an avoid stroke, or pass several for a curved path.
 * Run once at setup. Returns fewer than n when space runs out. */
export function scatter(
  n: number,
  seed: number,
  x: number,
  y: number,
  w: number,
  h: number,
  { radius = 0, avoid = [] }: { radius?: number; avoid?: readonly Pick<BodyPart, 'a' | 'b' | 'r'>[] } = {}
): Pt[] {
  if (
    !(
      Number.isSafeInteger(n) &&
      n >= 0 &&
      w >= 0 &&
      h >= 0 &&
      radius >= 0 &&
      [x, y, w, h, seed, radius].every(Number.isFinite)
    )
  )
    throw Error('Give a whole number of placements and a finite area and radius');
  for (const { a, b, r } of avoid)
    if (!(r >= 0 && Number.isFinite(r) && a.every(Number.isFinite) && (!b || b.every(Number.isFinite))))
      throw Error('Give each obstacle finite points and a nonnegative radius');
  const gap = 2 * radius;
  if (gap > w || gap > h) return [];
  const points: Pt[] = [];
  // Only the eight neighbouring cells and our own can conflict.
  // One bucket per occupied cell, even for very sparse fields.
  const step = Math.max(gap, Math.max(w, h) / 1e6);
  const cols = gap ? Math.ceil(w / step) + 3 : 0;
  const cells = new Map<number, Pt[]>();
  candidate: for (let i = 0; points.length < n && i < n * 24; i++) {
    const dx = hash(seed, i, 1) * (w - gap),
      dy = hash(seed, i, 2) * (h - gap);
    const p: Pt = [x + radius + dx, y + radius + dy];
    for (const q of avoid) if (distance2(p, q.a, q.b ?? q.a) < (q.r + radius) ** 2) continue candidate;
    if (gap) {
      const key = Math.floor(dx / step) + Math.floor(dy / step) * cols;
      for (let a = -1; a <= 1; a++)
        for (let b = -1; b <= 1; b++) {
          const near = cells.get(key + a + b * cols);
          if (near) for (const q of near) if ((q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 < gap * gap) continue candidate;
        }
      const cell = cells.get(key);
      if (cell) cell.push(p);
      else cells.set(key, [p]);
    }
    points.push(p);
  }
  return points;
}

const side = (p: Pt, a: Pt, b: Pt) => (p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0]);

export function cross(a: Pt, b: Pt, c: Pt, d: Pt, r: number) {
  if (side(a, c, d) * side(b, c, d) < 0 && side(c, a, b) * side(d, a, b) < 0) return true;
  const rr = Math.max(0, r - eps) ** 2;
  return distance2(a, c, d) < rr || distance2(b, c, d) < rr || distance2(c, a, b) < rr || distance2(d, a, b) < rr;
}

type Range = { name: string; lo: number; hi: number };

// Cut round-ended strokes along a shared line. Express the two
// intervals in the same units of travel, even at different art scales.
function slice(parts: readonly BodyPart[], x: number, y: number, dx: number, dy: number) {
  const s = Math.hypot(dx, dy),
    u = dx / s,
    v = dy / s;
  const result: Range[] = [];
  for (const { name, a, b = a, r } of parts) {
    const ax = (a[0] - x) * u + (a[1] - y) * v,
      ay = (a[1] - y) * u - (a[0] - x) * v;
    const bx = (b[0] - x) * u + (b[1] - y) * v,
      by = (b[1] - y) * u - (b[0] - x) * v;
    if (Math.min(ay, by) > r || Math.max(ay, by) < -r) continue;
    let lo = Infinity,
      hi = -Infinity;
    // Two circular ends.
    if (Math.abs(ay) < r - eps || (!r && Math.abs(ay) < eps)) {
      const q = Math.sqrt(Math.max(0, r * r - ay * ay));
      lo = ax - q;
      hi = ax + q;
    }
    if (Math.abs(by) < r - eps || (!r && Math.abs(by) < eps)) {
      const q = Math.sqrt(Math.max(0, r * r - by * by));
      lo = Math.min(lo, bx - q);
      hi = Math.max(hi, bx + q);
    }
    // The two sides of the strip between the centres.
    const h = by - ay;
    if (Math.abs(h) > eps) {
      const w = bx - ax,
        k = r / Math.hypot(w, h);
      for (const d of [-k, k]) {
        const t = -(ay + d * w) / h;
        if (t >= 0 && t <= 1) {
          const p = ax + w * t - d * h;
          lo = Math.min(lo, p);
          hi = Math.max(hi, p);
        }
      }
    }
    if (hi > lo + eps || (!r && hi >= lo)) result.push({ name, lo: lo / s, hi: hi / s });
  }
  return result;
}

/** Report named pairs to inspect. Supply two sets of stage-space
 * guides, or local guides and their two cutouts. Leave a deliberate
 * crossing (e.g. finger over handle) out of the checks for that beat.
 * Coplanar strokes on non-uniformly scaled artwork err on the safe side. */
export function overlaps(a: readonly BodyPart[], b: readonly BodyPart[], first?: Cutout, second?: Cutout) {
  const hits: [string, string][] = [];
  if (!!first !== !!second) throw Error('Use both drawings in space or both on stage');
  if (first && second && first !== second) {
    const A = first.mesh,
      B = second.mesh;
    A.updateWorldMatrix(true, false);
    B.updateWorldMatrix(true, false);
    // From first drawing (Y down), to second (also Y down).
    const flip = new Matrix4().makeScale(1, -1, 1);
    const m = new Matrix4().copy(B.matrixWorld).invert().multiply(A.matrixWorld).multiply(flip).premultiply(flip).elements;
    const l = Math.hypot(m[2], m[6]);
    if (l > 1e-10) {
      // Only points on the intersection of the two planes can meet.
      // On the first card this line is given by the second card's Z=0.
      const dx = -m[6] / l,
        dy = m[2] / l;
      const x = (-m[14] * dy) / l,
        y = (m[14] * dx) / l;
      const left = slice(a, x, y, dx, dy);
      const right = slice(
        b,
        m[0] * x + m[4] * y + m[12],
        m[1] * x + m[5] * y + m[13],
        m[0] * dx + m[4] * dy,
        m[1] * dx + m[5] * dy
      );
      for (const p of left) for (const q of right) if (p.lo < q.hi - eps && q.lo < p.hi - eps) hits.push([p.name, q.name]);
      return hits;
    }
    if (Math.abs(m[14]) > eps) return hits;
    const point = ([x, y]: Pt): Pt => [m[0] * x + m[4] * y + m[12], m[1] * x + m[5] * y + m[13]];
    // Largest stretch of the linear part in the picture plane.
    const scale = (Math.hypot(m[0] + m[5], m[1] - m[4]) + Math.hypot(m[0] - m[5], m[1] + m[4])) / 2;
    a = a.map((p) => ({ name: p.name, r: p.r * scale, a: point(p.a), b: p.b && point(p.b) }));
  }
  for (const p of a) for (const q of b) if (cross(p.a, p.b ?? p.a, q.a, q.b ?? q.a, p.r + q.r)) hits.push([p.name, q.name]);
  return hits;
}

/** Check a gesture against the other hand and the head. These are
 * small clearance guides, so a deliberate clap or a hand on a cheek
 * can show up too. Compare other named parts with overlaps directly. */
export function checkHands(parts: readonly BodyPart[]) {
  const a = parts.filter((p) => /^(paw|finger|tip)N$/.test(p.name));
  const b = parts.filter((p) => /^(paw|finger|tip)F$/.test(p.name));
  const face = parts.filter((p) => p.name === 'head');
  return [...overlaps(a, b), ...overlaps(a, face), ...overlaps(b, face)].map(
    ([left, right]) => left + ' overlaps ' + right
  );
}
