// Shrubs, and the plants near the camera that frame a shot, painted once in Canvas2D the way the references build them
// (05, 06, 08). In the middle distance: heads of small rounded leaves, a flat lit cap on each, the cool leaves of the
// next head hanging over it, dark gaps between. Near the camera: few leaves, broad ones that rise and arch over, each
// in two flat tones that meet along its midrib, and slender sprigs of oval leaves standing out of them.
import type { Pt } from './art';
import { css, mixs, vivid } from './color';
import type { C2 } from './finish';
import { beyond, onto, sheetOver } from './nature';
import { lgrad } from './props';
import { densityOf, Stamps, type Mark } from './stamps';
import { clamp, lerp, mulberry32, smootherstep, smoothstep, TAU } from '../engine/util';

type Rnd = () => number;
/** The dark between the leaves, a leaf in shade, a plain leaf, one that takes the light, and the light on its edge. */
interface Greens { gap: string; shade: string; body: string; lit: string; edge?: string }
type Box = readonly [x0: number, y0: number, x1: number, y1: number];

/** One leaf that arches: from its stalk at (x, y) it rises along `a` (rad from straight up, to the right) and has
 * turned over by `bend` rad at its tip. `wid` its half-width, `tip` 0 pointed … 1 round, `split` −0.5..0.5 shows more
 * of its right or its left half. */
interface Arch { x: number; y: number; a: number; len: number; wid: number; bend: number; tip: number; split: number }

/** Add a line through the points to a path, rounding each corner. */
const run = (p: Path2D, pts: readonly Pt[]) => {
  for (let i = 0; i + 1 < pts.length; i++) p.quadraticCurveTo(pts[i]![0], pts[i]![1], (pts[i]![0] + pts[i + 1]![0]) / 2, (pts[i]![1] + pts[i + 1]![1]) / 2);
  p.lineTo(...pts[pts.length - 1]!);
};
/** The leaf's midrib and its two margins, shrunk about its stalk until it keeps inside `box`. */
function arch(l: Arch, box: Box) {
  const n = 14, rib: Pt[] = [], right: Pt[] = [], left: Pt[] = [];
  let x = 0, y = 0, k = 1;
  for (let i = 0; i <= n; i++) {
    const s = i / n, d = l.a + l.bend * s ** 1.3, m = l.a + l.bend * Math.max(0, (i - 0.5) / n) ** 1.3;
    if (i) { x += (Math.sin(m) * l.len) / n; y -= (Math.cos(m) * l.len) / n; }
    const w = l.wid * Math.max(0, Math.sin(Math.PI * s ** 0.84)) ** lerp(0.96, 0.6, l.tip) * smoothstep(-0.03, 0.24, s);
    rib.push([x, y]);
    right.push([x + Math.cos(d) * w * (1 + l.split), y + Math.sin(d) * w * (1 + l.split)]);
    left.push([x - Math.cos(d) * w * (1 - l.split), y - Math.sin(d) * w * (1 - l.split)]);
  }
  for (const [u, v] of [...right, ...left]) {
    if (u) k = Math.min(k, (box[u > 0 ? 2 : 0] - l.x) / u);
    if (v) k = Math.min(k, (box[v > 0 ? 3 : 1] - l.y) / v);
  }
  if (!(k > 0.64)) return null;
  const put = (ps: Pt[]) => ps.map(([u, v]): Pt => [l.x + u * k, l.y + v * k]);
  return { rib: put(rib), right: put(right), left: put(left), k };
}
/** Paint one arching leaf: dark at its stalk, its half toward the light `L` in `lit`, the other in `body`. */
function paintArch(c: C2, l: Arch, box: Box, L: Pt, dark: string, body: string, lit: string, edge?: string) {
  const s = arch(l, box);
  if (!s) return;
  const { rib, right, left } = s, n = rib.length - 1, mid = rib[Math.round(n * 0.45)]!, tip = rib[n]!, wid = l.wid * s.k;
  // (a hair past the margin: the light then fills the leaf's soft edge too, and leaves no dark line along it)
  const past = (side: Pt[]) => side.map(([u, v], i): Pt => { const dx = u - rib[i]![0], dy = v - rib[i]![1], q = 1 + 1.1 / Math.max(1, Math.hypot(dx, dy)); return [rib[i]![0] + dx * q, rib[i]![1] + dy * q]; });
  const halfOf = (side: Pt[]) => { const p = new Path2D(); p.moveTo(...rib[0]!); run(p, past(side).slice(1)); run(p, [...rib].reverse().slice(1)); p.closePath(); return p; };
  const leaf = new Path2D(); leaf.moveTo(...rib[0]!); run(leaf, right.slice(1)); run(leaf, [...left].reverse().slice(1)); leaf.closePath();
  const a = l.a + l.bend * 0.45 ** 1.3, sun = Math.cos(a) * L[0] + Math.sin(a) * L[1] > 0 ? right : left;
  // Along the leaf: from its stalk up to its crown, then on to its tip.
  const along = (stops: [number, string][]) => lgrad(c, rib[0]![0], rib[0]![1], lerp(mid[0], tip[0], 0.5), lerp(mid[1], tip[1], 0.5), stops);
  // It takes the light off the leaves behind it.
  c.save(); c.globalCompositeOperation = 'source-atop'; c.translate(-L[0] * wid * 0.2, -L[1] * wid * 0.2); c.fillStyle = css(dark, 0.5); c.fill(leaf); c.restore();
  c.fillStyle = along([[0, dark], [0.5, body], [1, body]]); c.fill(leaf);
  c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = along([[0, mixs(dark, lit, 0.12)], [0.46, lit], [1, lit]]); c.fill(halfOf(sun)); c.restore();
  c.save(); onto(c, leaf);
  if (wid > 22) {
    // Between two side veins the blade rises a little, so a big leaf is not one flat plane.
    c.fillStyle = css(mixs(body, lit, sun === right ? 0.2 : 0.8), 0.16);
    for (const [side, i] of [[right, 5], [left, 7], [sun, 9]] as const) {
      const p = new Path2D(); p.moveTo(...rib[i - 2]!); p.quadraticCurveTo(...rib[i]!, ...side[i + 1]!); p.lineTo(...side[i + 3]!); p.quadraticCurveTo(...rib[i + 1]!, ...rib[i - 1]!); p.closePath(); c.fill(p);
    }
  }
  if (edge && wid > 5) { c.fillStyle = edge; c.fill(beyond(leaf, -L[0] * wid * 0.1, -L[1] * wid * 0.1), 'evenodd'); }
  c.restore();
}
/** A slender stem of oval leaves in pairs, smaller toward its tip, leaning by `lean` rad. */
function sprig(c: C2, rnd: Rnd, x: number, y: number, len: number, lean: number, box: Box, L: Pt, T: Greens, k: number) {
  const stem = arch({ x, y, a: lean, len, wid: 1, bend: lean * 0.7 + 0.7 * (rnd() - 0.5), tip: 0, split: 0 }, box), pairs = 4 + Math.floor(3 * rnd());
  const leaves: { i: number; a: number; q: number; tip: number; pick: number }[] = [];
  for (let j = 0; j < pairs; j++) for (const side of [-1, 1]) {
    const s = 0.36 + (0.56 * (j + 0.2 * side + 0.3 * rnd())) / (pairs - 1);
    leaves.push({ i: clamp(s) * 14, a: side * (1.12 - 0.5 * s + 0.24 * (rnd() - 0.5)), q: (0.34 - 0.15 * s) * (0.82 + 0.3 * rnd()), tip: rnd(), pick: rnd() });
  }
  leaves.push({ i: 14, a: 0.2 * (rnd() - 0.5), q: 0.2 + 0.05 * rnd(), tip: rnd(), pick: rnd() });
  if (!stem) return;
  const { rib } = stem, dark = mixs(T.gap, T.shade, 0.5);
  c.save(); c.lineJoin = 'round'; c.strokeStyle = mixs(T.shade, T.body, 0.4); c.lineWidth = Math.max(1.2, len * 0.021);
  const p = new Path2D(); p.moveTo(...rib[0]!); run(p, rib.slice(1, -1)); c.stroke(p); c.restore(); // (its last leaf covers the end)
  for (const f of leaves) {
    const i = Math.min(13, Math.floor(f.i)), [u, v] = rib[i]!, [u1, v1] = rib[i + 1]!, dir = Math.atan2(u1 - u, v - v1), size = f.q * len * stem.k;
    const lit = f.pick > 0.45 ? k * (0.4 + 0.6 * f.pick) : 0.12 * k;
    paintArch(c, { x: lerp(u, u1, f.i - i), y: lerp(v, v1, f.i - i), a: dir + f.a, len: size, wid: size * 0.25, bend: f.a * 0.3, tip: 0.5 + 0.5 * f.tip, split: 0.5 * (f.tip - 0.5) },
      box, L, dark, mixs(T.shade, T.body, 0.5 * lit), mixs(T.shade, T.lit, 0.75 * lit));
  }
}
/** One plant near the camera, `r` its reach: a few broad leaves from one root. Those in the middle stand, the outer
 * ones arch over and hang, and one or two short ones cross in front. */
function plant(c: C2, rnd: Rnd, x: number, y: number, r: number, box: Box, L: Pt, T: Greens, k: number, thin: boolean) {
  const n = (thin ? 7 : 5) + Math.floor(2 * rnd()), all: (Arch & { pick: number; front: boolean })[] = [], crossing = 1 + Math.floor(2 * rnd());
  for (let i = 0; i < n + crossing; i++) {
    const front = i >= n, u = front ? (rnd() < 0.5 ? -1 : 1) * (0.4 + 0.6 * rnd()) : ((i + 0.5 + 0.7 * (rnd() - 0.5)) / n) * 2 - 1, side = Math.sign(u) || 1, m = Math.abs(u);
    const len = r * (front ? 1.15 + 0.4 * rnd() : (1.62 - 0.22 * m) * (0.78 + 0.3 * rnd()));
    all.push({
      x: x - u * r * (front ? 0.3 : -0.14), y: y + r * (front ? 0.24 * rnd() : 0), a: side * (front ? 0.3 + 0.4 * m : 1.1 * m) + 0.2 * (rnd() - 0.5), len,
      wid: len * (thin ? 0.05 + 0.03 * rnd() : (front ? 0.15 : 0.17) + 0.06 * rnd()), bend: side * (front ? 1.3 + 0.8 * rnd() : 0.1 + (0.5 + 1.1 * rnd()) * m), tip: thin ? 0 : 0.75 * rnd(), split: 0.8 * (rnd() - 0.5), pick: rnd(), front,
    });
  }
  const stand = rnd(), lean = 0.9 * (rnd() - 0.5), at = rnd() - 0.5, seed = Math.floor(rnd() * 2 ** 31);
  if (stand < 0.4 && !thin) sprig(c, mulberry32(seed), x + at * r, y - r * 0.1, r * (1.5 + stand), lean, box, L, T, k);
  // The tall ones stand behind, the ones that arch over come forward.
  all.sort((p, q) => Number(p.front) - Number(q.front) || Math.abs(p.bend) - Math.abs(q.bend));
  for (const [i, l] of all.entries()) {
    const rank = i / all.length, a = l.a + l.bend * 0.4, face = clamp(0.6 + 0.4 * (Math.sin(a) * L[0] - Math.cos(a) * L[1]));
    // One leaf in three takes the light, the others show a little of it: enough to part each from the next.
    const f = l.pick > 0.66 ? k * face : (0.16 + 0.5 * l.pick) * k;
    const own = mixs(T.shade, T.body, 0.2 + 0.8 * rank);
    paintArch(c, l, box, L, T.gap, mixs(own, T.lit, 0.4 * f), mixs(own, T.lit, 0.14 + 0.86 * f), T.edge && l.pick > 0.8 ? css(T.edge, 0.85 * f) : undefined);
  }
}

/** A mass of small round leaves about (x, y), each about `leaf` px: they overlap all round its edge, turned every way, some twice
 * the size of others. */
function leaves(rnd: Rnd, x: number, y: number, rx: number, ry: number, leaf: number): Path2D {
  const p = new Path2D(), start = rnd() * TAU;
  p.ellipse(x, y, Math.max(0, rx - leaf * 0.7), Math.max(0, ry - leaf * 0.7), 0, 0, TAU);
  for (let a = start; a < start + TAU;) {
    const q = leaf * (0.5 + 0.92 * rnd() ** 1.5), long = 1.08 + 0.56 * rnd(), out = 0.18 + 0.5 * rnd(), turn = a + 1.3 * (rnd() - 0.5);
    const u = x + Math.cos(a) * Math.max(0, rx - q * out), v = y + Math.sin(a) * Math.max(0, ry - q * out);
    p.moveTo(u + Math.cos(turn) * q * long, v + Math.sin(turn) * q * long); p.ellipse(u, v, q * long, q, turn, 0, TAU);
    a += (q * (1.42 + 0.5 * rnd())) / Math.max(1, Math.hypot(rx * Math.sin(a), ry * Math.cos(a)));
  }
  return p;
}
/** How big the leaves of a head are, and how far it reaches past its radius. */
const leafOf = (r: number) => clamp(r * 0.17, 4, 13), past = (r: number) => 2.3 * leafOf(r) + 3;
/** The outline of head number `seed`, and its size: the same whatever light falls on it. */
function headOf(seed: number, r: number) {
  const rnd = mulberry32(seed), ry = r * (0.62 + 0.24 * rnd()), leaf = leafOf(r) * (0.85 + 0.3 * rnd());
  return { ry, leaf, S: leaves(rnd, 0, 0, r, ry, leaf) };
}
/** One head of a shrub about the origin: the lit leaves of its crown, and over them the leaves in shade below. `f` 0..1
 * is how much light reaches it. */
function paintHead(c: C2, seed: number, r: number, L: Pt, T: Greens, f: number) {
  const { ry, leaf, S } = headOf(seed, r), own = mulberry32(seed + 977), x = 0, y = 0, cool = mixs(T.shade, T.body, 0.3 + 0.7 * Math.min(1, f * 2.4));
  c.fillStyle = lgrad(c, L[0] * r, L[1] * ry, 0, 0, [[0, vivid(mixs(cool, T.lit, f), 1.24)], [1, vivid(mixs(cool, T.lit, 0.62 * f), 1.16)]]); c.fill(S);
  c.save(); onto(c, S);
  const deep = 0.2 + 0.26 * own() + 0.16 * f, slide = 0.5 * r * (own() - 0.5);
  const under = (q: number) => leaves(own, -L[0] * r * q - L[1] * slide, -L[1] * ry * q + L[0] * slide, r * 1.06, ry * 1.04, leaf * 1.15);
  c.fillStyle = mixs(cool, T.lit, 0.2 * f); c.fill(under(deep));
  c.fillStyle = lgrad(c, 0, -ry * 0.2, 0, ry * 1.2, [[0, T.shade], [1, mixs(T.shade, T.gap, 0.6)]]); c.fill(under(deep + 0.22));
  // Single leaves stand out of the mass: bright ones along the crown, and a few that still catch something in the shade.
  const bright = new Path2D(), faint = new Path2D(), sun = Math.atan2(L[1], L[0]), many = Math.round(clamp(r / leaf, 3, 9) * (0.3 + 1.5 * f));
  for (let i = 0; i < many; i++) {
    const low = i % 3 === 2, a = sun + (low ? 3.6 : 2.5) * (own() - 0.5), d = low ? 0.5 * own() : 0.42 + 0.5 * own(), q = leaf * (0.42 + 0.34 * own()), turn = own() * TAU, u = x + Math.cos(a) * r * d, v = y + Math.sin(a) * ry * d + (low ? ry * 0.24 : 0), p = low ? faint : bright;
    p.moveTo(u + Math.cos(turn) * q * 1.5, v + Math.sin(turn) * q * 1.5); p.ellipse(u, v, q * 1.5, q * 0.78, turn, 0, TAU);
  }
  c.fillStyle = vivid(mixs(cool, T.lit, Math.min(1, 0.06 + f)), 1.28); c.fill(bright);
  c.fillStyle = mixs(T.shade, T.lit, 0.06 + 0.2 * f); c.fill(faint);
  // Low in the head the leaves open on the dark.
  for (let i = 0; i < 2; i++) { c.fillStyle = css(T.gap, 0.3 + 0.35 * own()); c.fill(leaves(own, x + r * 1.3 * (own() - 0.5), y + ry * (0.3 + 0.5 * own()), r * (0.16 + 0.2 * own()), r * (0.1 + 0.1 * own()), leaf * 0.7)); }
  c.restore();
}
/** The heads of one bank: a few dozen painted, by size, drawing and light, and set down wherever they grow. */
class Heads {
  private readonly stamps: Stamps;
  private readonly made = new Map<string, number>();
  private readonly marks: Mark[] = [];
  constructor(density: number, private readonly L: Pt, private readonly T: Greens) { this.stamps = new Stamps(density); }
  private stamp(key: string, r: number, paint: (g: C2) => void) {
    let i = this.made.get(key);
    if (i === undefined) { const out = r + past(r); this.made.set(key, i = this.stamps.add(out * 2, r * 1.72 + past(r) * 2, out, r * 0.86 + past(r), paint)); }
    return i;
  }
  /** One at (x, y), `r` to a side. `pick` 0..1 says which one stands there, `k` how much light gets to it. */
  grow(x: number, y: number, r: number, pick: number, k: number) {
    const { L, T } = this, step = r > 30 ? 1.26 : 1.42, size = step ** Math.floor(Math.log(r) / Math.log(step) + 1e-6), of = Math.floor(pick * 6), seed = 61 + (of % 2) * 17 + Math.round(size);
    // One head in three is full in the light, one in three catches some, the rest stand in the shade of the others.
    const f = (Math.round(2.6 * Math.sqrt(k * [0.08, 0.42, 1][of >> 1]!)) / 2.6) ** 2, id = `${size.toFixed(1)} ${seed}`;
    // Its shadow falls on the heads behind it, and never past them.
    this.marks.push({ i: this.stamp(id, size, (g) => { g.fillStyle = css(T.gap, 0.62); g.fill(headOf(seed, size).S); }), x: x - L[0] * size * 0.1, y: y - L[1] * size * 0.12, atop: true },
      { i: this.stamp(`${id} ${f.toFixed(2)}`, size, (g) => paintHead(g, seed, size, L, T, Math.min(1, f))), x, y });
  }
  set(c: C2) { this.stamps.put(c, this.marks); this.stamps.done(); }
}

export interface BushOpts {
  /** A leaf in shade, and one in the light. A cool `base` under a warm `lit` is a lamp on a hedge at night. */
  base: string; lit: string;
  /** Near the camera: the scene's warm light, on the margin of a few leaves. */
  edge?: string;
  seed?: number;
  /** Heads or plants along the bank (default one per 60 px) and their radii, from and to (default 40 to 90 px). One
   * number is the largest. */
  n?: number; r?: number | readonly [number, number];
  light?: Pt;
  /** 0..1, how strong the light is (default 1). */
  litK?: number;
  /** False keeps even a bank of big heads a hedge in the middle distance. */
  leaves?: boolean;
  /** Near the camera: 0..1, the share of plants with long narrow blades (default 0). */
  blades?: number;
}
/**
 * A bank of shrubs filling (0..w, 0..h) from the bottom up, its top an uneven line near y = top, its two ends sinking
 * to the ground. With heads up to the size of the default it is the middle distance: a hedge, the planting under a
 * deck, the far side of a path. With big ones (`r` reaching 100 px or more) it is the plants near the camera: broad
 * leaves that arch over, sprigs standing out of them. Hold `seed` and turn `light` or `litK`: every leaf stays put.
 */
export function paintBushes(c0: C2, w: number, h: number, top: number, o: BushOpts) {
  const rnd = mulberry32(o.seed ?? 1), [r0, r1] = typeof o.r === 'number' ? [o.r * 0.45, o.r] : o.r ?? [40, 90], m = o.light ?? [0.3, -1], near = r1 >= 100 && (o.leaves ?? true);
  const lm = Math.hypot(m[0], m[1]) || 1, L: Pt = [m[0] / lm, m[1] / lm], k = clamp(o.litK ?? 1), span = h - top, size = (r0 + r1) / 2;
  const n = o.n ?? Math.ceil(w / (size * (near ? 1.05 : 0.92))), all: { x: number; y: number; r: number }[] = [];
  // Rows from the uneven top line down to the ground, each a little wider than the one above it.
  const rows = Math.max(2, Math.min(12, Math.ceil(span / (size * (near ? 1.15 : 0.95)))));
  for (let j = 0; j < rows; j++) {
    const v = j / (rows - 1), count = j ? Math.max(2, Math.round(n * (near ? 0.6 : 0.9))) : n, inset = (near ? 0.03 : 0.08) * w * (1 - v) ** 1.4;
    for (let i = 0; i < count; i++) {
      const r = Math.min(lerp(r0, r1, rnd() ** 1.2), Math.max(1, (w - 2) / 2.8)), side = near ? r * 1.14 + 2 : r + past(r), e = side + inset;
      const x = clamp(lerp(e, w - e, (i + 0.5 + 0.8 * (rnd() - 0.5)) / count), side, Math.max(side, w - side)), end = clamp(Math.min(x, w - x) / (w * 0.16));
      // The last row stands at the foot: near the camera on it, farther off half under it.
      const back = top + r * 0.55, y = lerp(back, Math.max(back, h + (near ? -0.5 : 0.3) * r), v) + ((j ? 0.24 * (rnd() - 0.5) : 0.2 * rnd()) + (1 - v) * (1 - end) * 0.42) * span;
      all.push({ x, y: near ? y : Math.max(y, r * 0.86 + past(r)), r });
      // A small head by the shoulder of a big one: a hedge of equal heads reads as a pile of balls.
      if (!near) {
        const s = r * (0.34 + 0.24 * rnd()), out = s + past(s), u = x + (rnd() < 0.5 ? -1 : 1) * r * (0.5 + 0.4 * rnd());
        all.push({ x: clamp(u, out, Math.max(out, w - out)), y: Math.max(y + r * (0.5 * rnd() - 0.34), s * 0.86 + past(s)), r: s });
      }
    }
  }
  // Higher on the bank is farther back.
  all.sort((p, q) => p.y - 0.3 * p.r - (q.y - 0.3 * q.r));
  const gap = mixs(o.base, '#000000', near ? 0.6 : 0.52), T: Greens = { gap, shade: mixs(o.base, gap, near ? 0.5 : 0.28), body: o.base, lit: o.lit, edge: o.edge };
  sheetOver(c0, 0, 0, w, h, (c) => {
    // The dark the leaves stand in, down to the ground under each of them.
    const mass = new Path2D();
    for (const { x, y, r } of all) {
      const q = r * (near ? 0.46 : 0.62), v = y + r * (near ? 0.6 : 0.16), foot = clamp(x + 0.12 * (w / 2 - x), q, w - q);
      mass.moveTo(x + q, v); mass.ellipse(x, v, q, q * 0.84, 0, 0, Math.PI * 2);
      mass.moveTo(x - q * 0.94, v); mass.lineTo(x + q * 0.94, v); mass.quadraticCurveTo(x + q * 0.6, (v + h) / 2, foot + q * 0.9, h); mass.lineTo(foot - q * 0.9, h); mass.quadraticCurveTo(x - q * 0.6, (v + h) / 2, x - q * 0.94, v); mass.closePath();
    }
    c.fillStyle = lgrad(c, 0, top, 0, h, [[0, mixs(gap, T.shade, 0.4)], [1, gap]]); c.fill(mass);
    const box: Box = [3, 3, w - 3, h + r1];
    const heads = near ? undefined : new Heads(densityOf(c), L, T);
    for (const { x, y, r } of all) {
      const reach = k * (1 - (near ? 0.8 : 0.94) * smootherstep(0.1, near ? 0.8 : 0.62, clamp((y - 0.4 * r - top) / Math.max(1, span))));
      if (heads) heads.grow(x, y, r, rnd(), reach);
      else plant(c, rnd, x, y + r * 0.62, r, box, L, T, reach, rnd() < (o.blades ?? 0));
    }
    if (!heads) return;
    heads.set(c);
    // The ground's dark climbs into the lowest of them.
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = lgrad(c, 0, top + span * 0.3, 0, h, [[0, css(gap, 0)], [1, css(gap, 0.72)]]); c.fillRect(0, 0, w, h);
  });
}
