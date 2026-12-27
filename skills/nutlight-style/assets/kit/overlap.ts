// Optional rehearsal of pairs of drawings. Guides have width in the
// picture, not in depth. Two cards passing one another should be free
// to overlap on screen. A turning card can actually cut through another.
import { Matrix4, type Object3D } from 'three';
import { hash } from '../engine/util';
import type { Pt } from './art';
import type { BodyPart } from './squirrel';

// Live cutouts already use drawing units. Placed art uses one
// art width per mesh unit. Keep both relative to the same pivot
// used when drawing or asking for a socket.
export interface DrawingPlane {
  readonly mesh: Object3D;
  readonly units?: number;
}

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
  {
    radius = 0,
    avoid = [],
  }: { radius?: number; avoid?: readonly Pick<BodyPart, 'a' | 'b' | 'r' | 'endRadius' | 'outline'>[] } = {}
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
  for (const { a, b, r, endRadius = r } of avoid)
    if (
      !(
        r >= 0 &&
        endRadius >= 0 &&
        Number.isFinite(r + endRadius) &&
        a.every(Number.isFinite) &&
        (!b || b.every(Number.isFinite))
      )
    )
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
    for (const q of avoid)
      if (
        reaches(p, q.a, q.b ?? q.a, q.r + radius, (q.endRadius ?? q.r) - q.r) &&
        (!q.outline || meets(q.outline, { a: p, r: radius }))
      )
        continue candidate;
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

/** Test one end disc against a second stroke whose radius changes
 * linearly. Minimise squared distance to its centre minus the square
 * of their combined radius. A nonpositive quadratic term means the
 * larger end already contains the smaller. */
function reaches(p: Pt, a: Pt, b: Pt, start: number, delta: number) {
  if (!delta) return distance2(p, a, b) < Math.max(0, start - eps) ** 2;
  const x = b[0] - a[0],
    y = b[1] - a[1];
  const u = p[0] - a[0],
    v = p[1] - a[1];
  const d = x * x + y * y - delta * delta;
  const t = d > 0 ? Math.max(0, Math.min(1, (x * u + y * v + start * delta) / d)) : delta > 0 ? 1 : 0;
  return (u - t * x) ** 2 + (v - t * y) ** 2 < Math.max(0, start + delta * t - eps) ** 2;
}

/** r is the sum of the two starting radii, ab and cd the changes
 * along each stroke. At a crossing the axes already meet. Otherwise
 * slide an interior pair along the direction of their separation:
 * the gap changes linearly until it reaches the end of a stroke.
 * Thus the minimum occurs at an end disc or an axes crossing. */
export function cross(a: Pt, b: Pt, c: Pt, d: Pt, r: number, ab = 0, cd = 0) {
  const bound = r + Math.max(0, ab) + Math.max(0, cd);
  if (
    Math.max(a[0], b[0]) + bound < Math.min(c[0], d[0]) ||
    Math.max(c[0], d[0]) + bound < Math.min(a[0], b[0]) ||
    Math.max(a[1], b[1]) + bound < Math.min(c[1], d[1]) ||
    Math.max(c[1], d[1]) + bound < Math.min(a[1], b[1])
  )
    return false;
  if (side(a, c, d) * side(b, c, d) < 0 && side(c, a, b) * side(d, a, b) < 0) return true;
  return reaches(a, c, d, r, cd) || reaches(b, c, d, r + ab, cd) || reaches(c, a, b, r, ab) || reaches(d, a, b, r + cd, ab);
}

// At a corner, count the adjacent edges from the same side. If the
// cut runs along an edge, only the intervals reached from both sides
// are filled. A line just resting on an edge is still outside.
function spans(loop: readonly Pt[], x: number, y: number, dx: number, dy: number) {
  const plus: number[] = [],
    minus: number[] = [];
  let a = loop[loop.length - 1]!,
    u = (a[0] - x) * dx + (a[1] - y) * dy,
    v = (a[1] - y) * dx - (a[0] - x) * dy;
  for (const b of loop) {
    const p = (b[0] - x) * dx + (b[1] - y) * dy,
      q = (b[1] - y) * dx - (b[0] - x) * dy;
    const above = v > eps !== q > eps,
      below = v < -eps !== q < -eps;
    if (above || below) {
      const at = Math.abs(v) <= eps ? u : Math.abs(q) <= eps ? p : u + ((p - u) * v) / (v - q);
      if (above) plus.push(at);
      if (below) minus.push(at);
    }
    u = p;
    v = q;
  }
  plus.sort((a, b) => a - b);
  minus.sort((a, b) => a - b);
  const runs: Pt[] = [];
  for (let i = 0, j = 0; i < plus.length && j < minus.length; ) {
    const lo = Math.max(plus[i]!, minus[j]!),
      hi = Math.min(plus[i + 1]!, minus[j + 1]!);
    if (hi > lo + eps) runs.push([lo, hi]);
    if (plus[i + 1]! < minus[j + 1]!) i += 2;
    else j += 2;
  }
  return runs;
}

export function inOutline(p: Pt, loop: readonly Pt[]) {
  return spans(loop, p[0], p[1], 1, 0).some(([a, b]) => a < -eps && b > eps);
}

// Does an open segment enter the inside? Test the whole segment,
// including a crossing exactly at a vertex or a line across a notch.
function enters(a: Pt, b: Pt, loop: readonly Pt[]) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    len = Math.hypot(dx, dy);
  if (len < eps) return inOutline(a, loop);
  return spans(loop, a[0], a[1], dx / len, dy / len).some(([l, r]) => l < len - eps && r > eps);
}
function edgeInside(a: readonly Pt[], b: readonly Pt[]) {
  let p = a[a.length - 1]!;
  for (const q of a) {
    if (enters(p, q, b)) return true;
    p = q;
  }
  return false;
}
function meets(loop: readonly Pt[], part: Pick<BodyPart, 'a' | 'b' | 'r' | 'endRadius' | 'outline'>) {
  const { a, b = a, r, endRadius = r, outline } = part;
  if (outline) {
    if (edgeInside(loop, outline) || edgeInside(outline, loop)) return true;
    // Coincident outlines have no edge in the other's interior.
    return spans(outline, 0, a[1], 1, 0).some(([l, h]) => inOutline([0.5 * (l + h), a[1]], loop));
  }
  if (!r && !endRadius) return enters(a, b, loop);
  let p = loop[loop.length - 1]!;
  for (const q of loop) {
    if (cross(a, b, p, q, r, endRadius - r)) return true;
    p = q;
  }
  return inOutline(a, loop);
}

type Range = { name: string; lo: number; hi: number };

// Cut round-ended strokes along a shared line. Express the two
// intervals in the same units of travel, even at different art scales.
function slice(parts: readonly BodyPart[], x: number, y: number, dx: number, dy: number) {
  const s = Math.hypot(dx, dy),
    u = dx / s,
    v = dy / s;
  const result: Range[] = [];
  for (const { name, a, b = a, r, endRadius = r, outline } of parts) {
    if (outline) {
      for (const [lo, hi] of spans(outline, x, y, u, v)) result.push({ name, lo: lo / s, hi: hi / s });
      continue;
    }
    const ax = (a[0] - x) * u + (a[1] - y) * v,
      ay = (a[1] - y) * u - (a[0] - x) * v;
    const bx = (b[0] - x) * u + (b[1] - y) * v,
      by = (b[1] - y) * u - (b[0] - x) * v;
    if (Math.min(ay - r, by - endRadius) > 0 || Math.max(ay + r, by + endRadius) < 0) continue;
    let lo = Infinity,
      hi = -Infinity;
    // Two circular ends.
    if (Math.abs(ay) < r - eps || (!r && Math.abs(ay) < eps)) {
      const q = Math.sqrt(Math.max(0, r * r - ay * ay));
      lo = ax - q;
      hi = ax + q;
    }
    if (Math.abs(by) < endRadius - eps || (!endRadius && Math.abs(by) < eps)) {
      const q = Math.sqrt(Math.max(0, endRadius * endRadius - by * by));
      lo = Math.min(lo, bx - q);
      hi = Math.max(hi, bx + q);
    }
    // The straight sides touch both discs. With different radii
    // their normals tip towards the narrow end. In the nested
    // case the larger cap already covers the entire section.
    const w = bx - ax,
      h = by - ay,
      len = Math.hypot(w, h);
    if (len > Math.abs(r - endRadius)) {
      const along = (r - endRadius) / len;
      const across = Math.sqrt(1 - along * along);
      for (const side of [-across, across]) {
        const nx = (along * w - side * h) / len;
        const ny = (along * h + side * w) / len;
        const dy = h + ny * (endRadius - r);
        if (Math.abs(dy) <= eps) continue;
        const t = -(ay + ny * r) / dy;
        if (t >= 0 && t <= 1) {
          const p = ax + w * t + nx * (r + t * (endRadius - r));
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
 * guides, or local guides and their two drawing planes. Leave a deliberate
 * crossing (e.g. finger over handle) out of the checks for that beat.
 * Coplanar strokes on non-uniformly scaled artwork err on the safe side. */
export function overlaps(a: readonly BodyPart[], b: readonly BodyPart[], first?: DrawingPlane, second?: DrawingPlane) {
  const hits: [string, string][] = [];
  // A bent limb can enter more than one stroke. Report each pair once.
  const hit = (a: string, b: string) => {
    if (!hits.some((p) => p[0] === a && p[1] === b)) hits.push([a, b]);
  };
  if (!!first !== !!second) throw Error('Use both drawings in space or both on stage');
  if (first && second && first !== second) {
    const A = first.mesh,
      B = second.mesh;
    A.updateWorldMatrix(true, false);
    B.updateWorldMatrix(true, false);
    // From first drawing (Y down), to second (also Y down).
    const f = 1 / (first.units ?? 1), g = second.units ?? 1;
    const change = new Matrix4().copy(B.matrixWorld).invert().multiply(A.matrixWorld);
    const basis = new Matrix4();
    change.multiply(basis.makeScale(f, -f, f));
    const m = change.premultiply(basis.makeScale(g, -g, g)).elements;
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
      for (const p of left) for (const q of right) if (p.lo < q.hi - eps && q.lo < p.hi - eps) hit(p.name, q.name);
      return hits;
    }
    if (Math.abs(m[14]) > eps) return hits;
    const point = ([x, y]: Pt): Pt => [m[0] * x + m[4] * y + m[12], m[1] * x + m[5] * y + m[13]];
    // Largest stretch of the linear part in the picture plane.
    const scale = (Math.hypot(m[0] + m[5], m[1] - m[4]) + Math.hypot(m[0] - m[5], m[1] + m[4])) / 2;
    a = a.map((p) => ({
      name: p.name,
      r: p.r * scale,
      endRadius: (p.endRadius ?? p.r) * scale,
      a: point(p.a),
      b: p.b && point(p.b),
      outline: p.outline?.map(point),
    }));
  }
  // Most hands are nowhere near a face. A part clear of the box round all of b is clear of each of them.
  let left = Infinity,
    top = Infinity,
    right = -Infinity,
    bottom = -Infinity;
  for (const { a: p, b: q = p, r, endRadius = r } of b) {
    const wide = Math.max(r, endRadius);
    left = Math.min(left, p[0] - wide, q[0] - wide);
    right = Math.max(right, p[0] + wide, q[0] + wide);
    top = Math.min(top, p[1] - wide, q[1] - wide);
    bottom = Math.max(bottom, p[1] + wide, q[1] + wide);
  }
  for (const p of a) {
    const { a: from, b: to = from } = p,
      wide = Math.max(p.r, p.endRadius ?? p.r);
    if (
      Math.max(from[0], to[0]) + wide < left ||
      Math.min(from[0], to[0]) - wide > right ||
      Math.max(from[1], to[1]) + wide < top ||
      Math.min(from[1], to[1]) - wide > bottom
    )
      continue;
    for (const q of b) {
      if (!cross(from, to, q.a, q.b ?? q.a, p.r + q.r, (p.endRadius ?? p.r) - p.r, (q.endRadius ?? q.r) - q.r)) continue;
      if (p.outline ? meets(p.outline, q) : !q.outline || meets(q.outline, p)) hit(p.name, q.name);
    }
  }
  return hits;
}

/** Check a gesture against the other hand and the head. These are
 * small clearance guides, so a deliberate clap or a hand on a cheek
 * can show up too. Compare other named parts with overlaps directly. */
export function checkHands(parts: readonly BodyPart[], layered = false, clearForearms: boolean | 'N' | 'F' = false) {
  const a: BodyPart[] = [],
    b: BodyPart[] = [],
    face: BodyPart[] = [];
  for (const p of parts) {
    const id = p.name;
    if (id === 'pawN' || id === 'fingerN' || id === 'tipN') a.push(p);
    else if (id === 'pawF' || id === 'fingerF' || id === 'tipF') b.push(p);
    else if (id === 'head' || id === 'muzzle' || id === 'hat' || id === 'cap') face.push(p);
  }
  const hits = [...(layered ? [] : overlaps(a, b)), ...overlaps(a, face), ...overlaps(b, face)];
  // An elbow behind a cheek can be deliberate. Check only the
  // sleeves requested, independently of the order of the paws.
  if (clearForearms) {
    const sleeves = parts.filter((p) =>
      clearForearms === true ? p.name === 'forearmN' || p.name === 'forearmF' : p.name === 'forearm' + clearForearms
    );
    hits.push(...overlaps(sleeves, face));
  }
  return hits.map(([left, right]) => left + ' overlaps ' + right);
}
