// Stone in a setting's light: a flagged floor and the star inlaid in it, columns, a balustrade, a fire bowl and round
// towers. Temples, squares, castles and harbour lights are made of these few. One stone is five tones, warm where the
// light falls and violet away from it, and everything here is painted with them.
import { clamp, hash, lerp, mulberry32, TAU } from '../engine/util';
import { css, mixs, vivid } from './color';
import { pool, type C2 } from './finish';
import type { Rig } from './light';
import { Path } from './motion';
import { ell, lgrad, paintVine, rgrad } from './props';

/** One stone in this light: lit, its own colour, in shade, the joints, and the edge that catches the light. */
export function stoneIn(R: Rig, color?: string) {
  const k = R.c, base = color ?? mixs(k.brick, k.kerbTop, 0.5), cool = mixs(R.hex.shadow, k.hill, 0.5);
  return {
    base: vivid(base, 1.16), lit: vivid(mixs(base, mixs(R.hex.key, k.kerbTop, 0.34), 0.56), 1.2), glow: mixs(R.hex.rim, k.lampLight, 0.55),
    shade: vivid(mixs(base, cool, 0.58), 1.24), deep: vivid(mixs(base, mixs(cool, R.hex.shadow, 0.6), 0.86), 1.2),
  };
}
type Stone = ReturnType<typeof stoneIn>;
/** Old gold for a rim or a ring, in the same five tones. */
const gilt = (R: Rig): Stone => { const k = R.c; return { base: mixs(k.windowWarm, k.wood, 0.36), lit: k.windowWarm, glow: mixs(k.lampLight, k.paper, 0.3), shade: vivid(mixs(k.wood, k.hill, 0.24), 1.1), deep: mixs(k.woodDark, k.hill, 0.2) }; };
type Box = readonly [number, number, number, number];
const sunward = (R: Rig) => (R.L[0] >= 0 ? 1 : -1);
/** Across a round shaft of radius r about x: shade with the sky in its far edge, then the stone, then the light. */
function barrel(c: C2, R: Rig, S: Stone, r: number, x = 0) {
  const s = sunward(R) * r;
  return lgrad(c, x - s, 0, x + s, 0, [[0, mixs(S.shade, S.deep, 0.5)], [0.09, mixs(S.shade, R.c.hill, 0.34)], [0.32, S.shade], [0.55, S.base], [0.78, S.lit], [0.94, S.glow], [1, S.lit]]);
}
/** Half of a level ring round the axis, the near half: it sags below the eye and arches above it. */
const near = (p: Path2D, y: number, r: number, bow: number, back = false) => {
  const up = bow < 0, from = back ? Math.PI : 0, to = back ? 0 : Math.PI;
  p.ellipse(0, y, r, Math.max(0.01, r * Math.abs(bow)), 0, up ? -from : from, up ? -to : to, up !== back);
};
/** One round course of stone from y down to y + h, `r` at the top and `r2` at the foot, its side bulging by `belly`. */
function course(c: C2, R: Rig, S: Stone, y: number, h: number, r: number, bow: (y: number) => number, o: { r2?: number; belly?: number; fill?: string | CanvasGradient; face?: string } = {}) {
  const { r2 = r, belly = 0, face = mixs(S.lit, S.base, 0.36) } = o, p = new Path2D(), top = bow(y), foot = bow(y + h), wide = Math.max(r, r2) + belly;
  if (foot < 0) { c.fillStyle = S.deep; c.fill(ell(0, y + h, r2, r2 * -foot)); }
  near(p, y, r, top);
  p.bezierCurveTo(-r - belly * 1.3, y + h * 0.16, -r2 - belly * 1.3, y + h * 0.84, -r2, y + h);
  near(p, y + h, r2, foot, true);
  p.bezierCurveTo(r2 + belly * 1.3, y + h * 0.84, r + belly * 1.3, y + h * 0.16, r, y);
  c.fillStyle = o.fill ?? barrel(c, R, S, wide); c.fill(p);
  // Light on its shoulder, dark under its belly.
  const sag = Math.max(0, r2 * foot);
  c.save(); c.clip(p);
  c.fillStyle = lgrad(c, 0, y, 0, y + h + sag, [[0, css(S.glow, 0.34)], [0.3, css(S.glow, 0)], [0.55, css(S.deep, 0)], [1, css(S.deep, 0.52)]]);
  c.fillRect(-wide * 1.2, y - r, wide * 2.4, h + 2 * r + sag); c.restore();
  if (top > 0) { c.fillStyle = face; c.fill(ell(0, y, r, r * top)); }
  const rim = new Path2D(); near(rim, y, r, top);
  c.strokeStyle = css(S.glow, 0.72); c.lineWidth = Math.max(0.8, Math.min(h * 0.09, r * 0.022)); c.stroke(rim);
}

export interface ColumnOptions {
  /** Half the width of the shaft at its foot (default a sixteenth of the height). */
  r?: number;
  color?: string;
  /** The viewer's eye above its foot: rings above it arch, those below it sag (default a fifth of the height). */
  eye?: number;
  /** 0..1, how far up a vine has climbed (default 0). */
  ivy?: number;
  seed?: number;
}
/** A fluted column on a moulded base, h high, standing on the origin. It narrows on the way up. Leave 1.5 r on each side. */
export function paintColumn(c: C2, R: Rig, h: number, o: ColumnOptions = {}) {
  const { r = h / 16, seed = 5, ivy = 0, eye = h * 0.2 } = o, k = R.c, S = stoneIn(R, o.color ?? mixs(k.paper, k.kerbTop, 0.62));
  const dip = (y: number) => clamp((y + eye) / h, -1, 1) * 0.3, s = sunward(R), rnd = mulberry32(seed);
  const at = (v: number) => r * (1 - 0.15 * v ** 1.7), foot = -1.02 * r, head = -h + 0.98 * r, long = foot - head;
  c.save();
  // The capital, seen from below, from the top down.
  const t = at(1);
  course(c, R, S, -h + 0.4 * r, 0.38 * r, 1.4 * t, dip, { r2: 1.06 * t, belly: 0.05 * r });
  c.fillStyle = S.deep; c.fillRect(-1.5 * t, -h + 0.3 * r, 3 * t, 0.08 * r);
  c.fillStyle = barrel(c, R, S, 1.5 * t); c.fillRect(-1.5 * t, -h, 3 * t, 0.31 * r);
  c.fillStyle = css(S.glow, 0.8); c.fillRect(-1.5 * t, -h + 0.27 * r, 3 * t, 0.04 * r);
  course(c, R, gilt(R), -h + 0.77 * r, 0.13 * r, 1.12 * t, dip);
  // The base, from the plinth up.
  c.fillStyle = barrel(c, R, S, 1.42 * r); c.fillRect(-1.42 * r, -0.36 * r, 2.84 * r, 0.36 * r);
  c.fillStyle = mixs(S.lit, S.glow, 0.4); c.fillRect(-1.42 * r, -0.39 * r, 2.84 * r, 0.06 * r);
  c.fillStyle = lgrad(c, 0, -0.33 * r, 0, 0, [[0, css(S.deep, 0)], [1, css(S.deep, 0.5)]]); c.fillRect(-1.42 * r, -0.33 * r, 2.84 * r, 0.33 * r);
  course(c, R, S, -0.68 * r, 0.3 * r, 1.27 * r, dip, { belly: 0.09 * r });
  course(c, R, S, -0.78 * r, 0.12 * r, 1.1 * r, dip, { fill: barrel(c, R, { ...S, lit: S.base, glow: S.lit, base: S.shade }, 1.1 * r) });
  course(c, R, S, -1 * r, 0.22 * r, 1.15 * r, dip, { belly: 0.07 * r });
  // The shaft: in a hollow the light falls on the wall away from it.
  const shaft = new Path2D(), steps = 10, side = (d: number, from: number, to: number) => { for (let i = 0; i <= steps; i++) { const v = lerp(from, to, i / steps); shaft.lineTo(d * at(v), foot - long * v); } };
  near(shaft, foot, r, dip(foot)); side(-1, 0, 1); near(shaft, head, t, dip(head), true); side(1, 1, 0); shaft.closePath();
  c.fillStyle = barrel(c, R, S, r); c.fill(shaft);
  c.save(); c.clip(shaft);
  const n = 11, dark = new Path2D(), lit = new Path2D(), edge = new Path2D();
  const slice = (p: Path2D, a: number, b: number) => {
    const lo = 0.04, hi = 0.96, put = (u: number, v: number) => p.lineTo(at(v) * Math.sin(u), foot - long * v + at(v) * dip(foot - long * v) * Math.cos(u)), cap = (0.42 * r * Math.abs(Math.sin(b) - Math.sin(a))) / long;
    p.moveTo(at(lo) * Math.sin(a), foot - long * lo + r * dip(foot) * Math.cos(a));
    for (let i = 1; i <= steps; i++) put(a, lerp(lo, hi, i / steps));
    for (const [q, u] of [[0.16, 0.72], [0.5, 1], [0.84, 0.72]] as const) put(lerp(a, b, q), hi + cap * u);
    for (let i = steps; i >= 0; i--) put(b, lerp(lo, hi, i / steps));
    for (const [q, u] of [[0.84, 0.72], [0.5, 1], [0.16, 0.72]] as const) put(lerp(a, b, q), lo - cap * u);
    p.closePath();
  };
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (Math.PI * (i + 0.12)) / n, b = a + (Math.PI * 0.76) / n, m = lerp(a, b, 0.5 - 0.06 * s);
    slice(dark, s > 0 ? m : a, s > 0 ? b : m); slice(lit, s > 0 ? a : m, s > 0 ? lerp(a, m, 0.62) : lerp(m, b, 0.38));
    const u = -Math.PI / 2 + (Math.PI * i) / n;
    for (let j = 0; j <= steps; j++) { const v = j / steps, x = at(v) * Math.sin(u), y = foot - long * v; if (j) edge.lineTo(x, y); else edge.moveTo(x, y); }
  }
  c.fillStyle = lgrad(c, -s * r, 0, s * r, 0, [[0, css(S.deep, 0.62)], [0.6, css(S.deep, 0.5)], [1, css(S.shade, 0.6)]]); c.fill(dark);
  c.fillStyle = lgrad(c, -s * r, 0, s * r, 0, [[0, css(S.base, 0.2)], [0.45, css(S.lit, 0.5)], [1, css(S.glow, 0.9)]]); c.fill(lit);
  c.strokeStyle = lgrad(c, -s * r, 0, s * r, 0, [[0, css(S.lit, 0.24)], [0.5, css(S.glow, 0.42)], [1, css(k.lampLight, 0.95)]]); c.lineWidth = r * 0.022; c.stroke(edge);
  // Old stone: some worn patches.
  for (let i = 0; i < 7; i++) pool(c, r * (rnd() - 0.5) * 1.6, foot - long * rnd(), r * (0.3 + 0.4 * rnd()), r * (0.7 + 1.5 * rnd()), rnd() < 0.5 ? S.lit : S.shade, 0.2);
  c.fillStyle = lgrad(c, 0, head - 0.3 * r, 0, head + 2.6 * r, [[0, css(S.deep, 0.75)], [1, css(S.deep, 0)]]); c.fillRect(-r, head - 0.4 * r, 2 * r, 3 * r);
  c.fillStyle = lgrad(c, 0, foot + 0.2 * r, 0, foot - 1.4 * r, [[0, css(S.deep, 0.5)], [1, css(S.deep, 0)]]); c.fillRect(-r, foot - 1.4 * r, 2 * r, 1.7 * r);
  c.restore();
  if (ivy > 0) {
    // It winds round: only the passes across the front are seen.
    const turns = 1 + 2.6 * ivy, top = ivy * long, pts: { x: number; y: number }[][] = [[]];
    for (let i = 0; i <= 240; i++) { const u = i / 240, a = -s * 1.2 + s * TAU * turns * u, y = -0.2 * r - u * top; if (Math.cos(a) > -0.12) pts[pts.length - 1]!.push({ x: at(clamp((u * top) / long)) * 1.05 * Math.sin(a), y: y - r * 0.12 * Math.cos(a) }); else if (pts[pts.length - 1]!.length) pts.push([]); }
    for (const [i, line] of pts.entries()) if (line.length > 6) {
      const shade = new Path2D(); line.forEach((p, j) => { if (j) shade.lineTo(p.x - s * 0.05 * r, p.y + 0.09 * r); else shade.moveTo(p.x - s * 0.05 * r, p.y + 0.09 * r); });
      c.save(); c.globalCompositeOperation = 'source-atop'; c.strokeStyle = css(S.deep, 0.42); c.lineCap = 'round'; c.lineWidth = 0.3 * r; c.stroke(shade); c.restore();
      paintVine(c, R, Path.through(line), { seed: seed + i, size: r * 0.4, base: mixs(k.leafTeal, k.plant, 0.62), lit: k.plantLit, edge: k.leafLit });
    }
  }
  c.restore();
}

export interface FlagOptions {
  /** How deep a flag is, in drawing units (default a twelfth of the height). */
  size?: number;
  color?: string; seed?: number;
  /** The way to the light over the ground, from above: [1, −1] is right and away from us. Default: the rig's side, low and far. */
  sun?: readonly [number, number];
  /** 0..1, how much grows in the joints. */
  moss?: number;
}
/** A floor of worn stone flags seen from above, to lay with `facing: 'ground'`. No two are cut alike; each edge turned to
 * the light catches it, and small plants stand in the joints. */
export function paintFlags(c: C2, R: Rig, [x, y, w, h]: Box, o: FlagOptions = {}) {
  const k = R.c, S = stoneIn(R, o.color), { seed = 16, size = h / 12, moss = 0.4 } = o, rnd = mulberry32(seed), [lx, ly] = o.sun ?? [sunward(R) * 0.7, -0.8], gap = size * 0.022;
  if (!(w > 0 && h > 0 && size > 0)) return;
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  c.fillStyle = mixs(S.deep, S.shade, 0.3); c.fillRect(x, y, w, h);
  const tones = [0, 1, 2, 3, 4, 5, 6].map((i) => (i < 5 ? mixs(mixs(S.shade, S.base, 0.5), mixs(S.base, S.lit, 0.62), i / 4) : mixs(S.base, i < 6 ? k.hill : k.hillLit, 0.26)));
  const flags = tones.map(() => new Path2D()), worn = [new Path2D(), new Path2D()], lit = new Path2D(), dim = new Path2D(), crack = new Path2D(), joints: [number, number][] = [];
  const strip = (p: Path2D, a: readonly [number, number], b: readonly [number, number], nx: number, ny: number, t: number) => { p.moveTo(a[0], a[1]); p.lineTo(b[0], b[1]); p.lineTo(b[0] - nx * t, b[1] - ny * t); p.lineTo(a[0] - nx * t, a[1] - ny * t); p.closePath(); };
  for (let top = y - size * rnd(); top < y + h; ) {
    const deep = size * (0.74 + 0.56 * rnd());
    let left = x - size * 1.6 * rnd();
    while (left < x + w) {
      const long = deep * (0.95 + 1.25 * rnd() ** 1.4), j = () => (rnd() - 0.5) * 0.06 * size;
      const q = [[left + gap + j(), top + gap + j() * 0.6], [left + long - gap + j(), top + gap + j() * 0.6], [left + long - gap + j(), top + deep - gap + j() * 0.6], [left + gap + j(), top + deep - gap + j() * 0.6]] as const;
      const p = flags[Math.floor(rnd() * tones.length)]!, soft = size * 0.05, m = [(q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2] as const;
      p.moveTo(m[0], m[1]);
      for (const i of [1, 2, 3, 0]) p.arcTo(q[i]![0], q[i]![1], q[(i + 1) % 4]![0], q[(i + 1) % 4]![1], soft);
      p.closePath();
      const edge = size * 0.04;
      strip(ly < 0 ? lit : dim, q[0], q[1], 0, -1, edge); strip(ly < 0 ? dim : lit, q[2], q[3], 0, 1, edge * 0.8);
      strip(lx > 0 ? lit : dim, q[1], q[2], 1, 0, edge * 0.7); strip(lx > 0 ? dim : lit, q[3], q[0], -1, 0, edge * 0.6);
      // Feet have polished some, and the frost has split a few.
      const cx = left + long * (0.3 + 0.4 * rnd()), cy = top + deep * (0.35 + 0.3 * rnd());
      if (rnd() < 0.6) { const a = long * (0.2 + 0.18 * rnd()), b = deep * (0.2 + 0.16 * rnd()), g = worn[rnd() < 0.62 ? 0 : 1]!; g.moveTo(cx + a, cy); g.bezierCurveTo(cx + a * 0.9, cy + b * 1.2, cx - a * 0.7, cy + b * 0.8, cx - a * 1.1, cy + b * 0.1); g.bezierCurveTo(cx - a * 0.8, cy - b * 1.1, cx + a * 0.6, cy - b * 0.7, cx + a, cy); }
      if (rnd() < 0.2) { let px = left + long * (0.2 + 0.6 * rnd()), py = top + gap; crack.moveTo(px, py); const lean = (rnd() - 0.5) * size * 0.3, end = 0.5 + 0.5 * rnd(); for (let i = 1; i <= 5; i++) { px += lean + (rnd() - 0.5) * size * 0.16; py = top + gap + ((deep - 2 * gap) * end * i) / 5; crack.lineTo(px, py); } }
      if (rnd() < moss) joints.push([left + (rnd() < 0.5 ? 0 : long * rnd()), top + (rnd() < 0.5 ? 0 : deep)]);
      left += long;
    }
    top += deep;
  }
  flags.forEach((p, i) => { c.fillStyle = tones[i]!; c.fill(p); });
  c.fillStyle = css(S.lit, 0.17); c.fill(worn[0]!); c.fillStyle = css(S.shade, 0.15); c.fill(worn[1]!);
  const specks = [new Path2D(), new Path2D()];
  for (let i = 0; i < 620; i++) { const p = specks[i % 2]!, q = size * (0.008 + 0.018 * rnd()), sx = x + w * rnd(), sy = y + h * rnd(); p.moveTo(sx + q * 1.5, sy); p.ellipse(sx, sy, q * 1.5, q, 0, 0, TAU); }
  c.fillStyle = css(S.glow, 0.34); c.fill(specks[0]!); c.fillStyle = css(S.deep, 0.3); c.fill(specks[1]!);
  c.lineJoin = 'round';
  c.save(); c.translate(-lx * size * 0.018, -ly * size * 0.018); c.strokeStyle = css(S.glow, 0.5); c.lineWidth = size * 0.02; c.stroke(crack); c.restore();
  c.strokeStyle = css(S.deep, 0.75); c.lineWidth = size * 0.024; c.stroke(crack);
  c.fillStyle = css(S.deep, 0.42); c.fill(dim);
  c.fillStyle = css(S.glow, 0.74); c.fill(lit);
  const blades = [new Path2D(), new Path2D()], buds = new Path2D();
  for (const [px, py] of joints) {
    const n = 4 + Math.floor(5 * rnd());
    for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (rnd() - 0.5) * 2.3, l = size * (0.1 + 0.15 * rnd()), bx = px + size * 0.16 * (rnd() - 0.5), ex = bx + Math.cos(a) * l, ey = py + Math.sin(a) * l, t = l * 0.17, p = blades[rnd() < 0.55 ? 0 : 1]!; p.moveTo(bx - t, py); p.quadraticCurveTo((bx + ex) / 2 - t, (py + ey) / 2, ex, ey); p.quadraticCurveTo((bx + ex) / 2 + t, (py + ey) / 2, bx + t, py); p.closePath(); }
    if (rnd() < 0.34) for (let i = 0; i < 3; i++) { const bx = px + size * 0.22 * (rnd() - 0.5), by = py - size * (0.1 + 0.12 * rnd()), q = size * 0.026; buds.moveTo(bx + q, by); buds.ellipse(bx, by, q, q, 0, 0, TAU); }
  }
  c.fillStyle = mixs(k.leafTeal, k.plant, 0.7); c.fill(blades[0]!); c.fillStyle = k.plantLit; c.fill(blades[1]!); c.fillStyle = k.paper; c.fill(buds);
  c.restore();
}

/** A star of cut stone set in a floor, seen from above, r across from the origin to its rim. `points` long rays with a
 * short one between each two; every ray has a light side and a dark one. */
export function paintInlay(c: C2, R: Rig, r: number, o: { points?: number; color?: string; colors?: readonly [ray: string, between: string, rim: string]; seed?: number } = {}) {
  const k = R.c, S = stoneIn(R, o.color), n = Math.max(3, Math.round(o.points ?? 8)), rnd = mulberry32(o.seed ?? 8);
  const [ray, between, rim] = o.colors ?? [mixs(k.windowWarm, S.lit, 0.2), mixs(k.water, S.shade, 0.24), mixs(k.tower, k.water, 0.42)], gold = mixs(k.windowWarm, k.lampLight, 0.3);
  const ring = (q: number, wide: number, color: string) => { c.strokeStyle = color; c.lineWidth = wide * r; c.stroke(ell(0, 0, q * r, q * r)); };
  c.save();
  c.fillStyle = rgrad(c, 0, 0, r, [[0, S.lit], [0.6, mixs(S.lit, S.base, 0.5)], [1, S.base]]); c.fill(ell(0, 0, r, r));
  ring(0.91, 0.13, rim); ring(0.985, 0.018, gold); ring(0.836, 0.018, gold); ring(1.0, 0.01, css(S.deep, 0.7));
  // The rim: a gold diamond, two small ones, a gold diamond.
  const big = new Path2D(), small = new Path2D(), m = 8 * Math.max(3, Math.round(n * 0.75));
  for (let i = 0; i < m; i++) { const a = (TAU * i) / m, q = (i % 2 ? 0.02 : 0.042) * r, p = i % 2 ? small : big, u = Math.cos(a), v = Math.sin(a), d = 0.91 * r; p.moveTo(u * (d + q), v * (d + q)); p.lineTo(u * d - v * q * 0.8, v * d + u * q * 0.8); p.lineTo(u * (d - q), v * (d - q)); p.lineTo(u * d + v * q * 0.8, v * d - u * q * 0.8); p.closePath(); }
  c.fillStyle = gold; c.fill(big); c.fillStyle = S.lit; c.fill(small);
  const star = (long: number, wide: number, turn: number, light: string, dark: string) => {
    for (const d of [-1, 1]) {
      const p = new Path2D();
      for (let i = 0; i < n; i++) { const a = (TAU * (i + turn)) / n, b = a + (d * Math.PI) / n; p.moveTo(0, 0); p.lineTo(Math.cos(a) * long * r, Math.sin(a) * long * r); p.lineTo(Math.cos(b) * wide * r, Math.sin(b) * wide * r); p.closePath(); }
      c.fillStyle = d > 0 ? light : dark; c.fill(p);
    }
  };
  star(0.7, 0.3, 0.5, vivid(mixs(between, k.hillLit, 0.3), 1.3), vivid(mixs(between, rim, 0.6), 1.2)); star(0.81, 0.24, 0, mixs(ray, S.glow, 0.3), vivid(mixs(ray, k.brick, 0.56), 1.2));
  c.fillStyle = rim; c.fill(ell(0, 0, 0.155 * r, 0.155 * r)); ring(0.155, 0.016, gold); ring(0.09, 0.012, gold);
  c.fillStyle = gold; for (let i = 0; i < 8; i++) c.fill(ell(Math.cos((TAU * i) / 8) * 0.12 * r, Math.sin((TAU * i) / 8) * 0.12 * r, 0.012 * r, 0.012 * r));
  c.fillStyle = rgrad(c, 0, 0, 0.08 * r, [[0, k.lampLight], [1, gold]]); c.fill(ell(0, 0, 0.062 * r, 0.062 * r));
  // Joints through all of it, and wear.
  const cut = new Path2D(); for (let i = 0; i < n; i++) { const a = (TAU * (i + 0.5)) / n; cut.moveTo(Math.cos(a) * 0.7 * r, Math.sin(a) * 0.7 * r); cut.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  c.strokeStyle = css(S.deep, 0.4); c.lineWidth = r * 0.006; c.stroke(cut);
  const dust = new Path2D(); for (let i = 0; i < 150; i++) { const a = TAU * rnd(), d = r * Math.sqrt(rnd()) * 0.98, q = r * (0.002 + 0.006 * rnd()); dust.moveTo(Math.cos(a) * d + q, Math.sin(a) * d); dust.ellipse(Math.cos(a) * d, Math.sin(a) * d, q, q * 0.7, 0, 0, TAU); }
  c.fillStyle = css(S.glow, 0.32); c.fill(dust);
  c.restore();
}

/** Turned stone about x from y down to y + h. `profile` lists [share of h from the top, half-width]. */
function turned(c: C2, R: Rig, S: Stone, x: number, y: number, h: number, profile: readonly (readonly [number, number])[]) {
  const p = new Path2D(), wide = Math.max(...profile.map(([, r]) => r)), n = profile.length;
  const side = (d: 1 | -1) => { for (let i = 0; i < n; i++) { const [v, r] = profile[d > 0 ? i : n - 1 - i]!, X = x + d * r, Y = y + v * h; if (d > 0 && !i) p.moveTo(X, Y); else if (!i) p.lineTo(X, Y); else { const [u, q] = profile[d > 0 ? i - 1 : n - i]!, m = y + ((u + v) / 2) * h; p.bezierCurveTo(x + d * q, m, x + d * r, m, X, Y); } } };
  side(1); side(-1); p.closePath();
  c.fillStyle = barrel(c, R, S, wide, x); c.fill(p);
}
/** A balustrade w long and h high (its posts and their stone balls stand a third higher), the origin at the middle of its
 * foot. What is behind it shows between the balusters. A post stands on each end, half of it in this picture, so
 * bakeTiles joins one length to the next. */
export function paintBalustrade(c: C2, R: Rig, w: number, h: number, o: { n?: number; color?: string } = {}) {
  const S = stoneIn(R, o.color ?? mixs(R.c.kerbTop, R.c.brick, 0.34)), n = o.n ?? Math.max(1, Math.round(w / (0.56 * h))), post = 0.27 * h, inner = w - 2 * post, k = R.c;
  c.save();
  const slab = (x: number, y: number, wide: number, tall: number) => {
    c.fillStyle = lgrad(c, 0, y, 0, y + tall, [[0, S.lit], [0.4, S.base], [1, mixs(S.shade, S.base, 0.2)]]); c.fillRect(x, y, wide, tall);
    c.fillStyle = S.glow; c.fillRect(x, y, wide, tall * 0.13);
    c.fillStyle = css(S.deep, 0.5); c.fillRect(x, y + tall * 0.9, wide, tall * 0.1);
  };
  // The far edge of the foot, in its own shade.
  c.fillStyle = S.deep; c.fillRect(-w / 2, -0.17 * h, w, 0.06 * h);
  for (let i = 0; i < n; i++) turned(c, R, S, -inner / 2 + (inner * (i + 0.5)) / n, -0.84 * h, 0.7 * h, [[0, 0.1 * h], [0.07, 0.1 * h], [0.1, 0.062 * h], [0.17, 0.082 * h], [0.24, 0.044 * h], [0.38, 0.05 * h], [0.66, 0.118 * h], [0.84, 0.056 * h], [0.89, 0.09 * h], [0.93, 0.1 * h], [1, 0.1 * h]]);
  slab(-w / 2, -h, w, 0.17 * h); slab(-w / 2, -0.15 * h, w, 0.15 * h);
  c.fillStyle = css(S.deep, 0.4); c.fillRect(-w / 2, -0.835 * h, w, 0.03 * h);
  for (const x of [-w / 2, w / 2]) {
    c.fillStyle = barrel(c, R, S, post, x); c.fillRect(x - post, -1.03 * h, 2 * post, 1.03 * h);
    const panel = (dx: number, dy: number, color: string) => { c.fillStyle = color; c.beginPath(); c.roundRect(x - 0.62 * post + dx, -0.86 * h + dy, 1.24 * post, 0.66 * h, 0.1 * post); c.fill(); };
    panel(0, 0, S.deep); panel(-sunward(R) * 0.05 * post, 0.03 * h, mixs(S.shade, S.base, 0.5));
    c.save(); c.translate(x, -0.53 * h); c.rotate(Math.PI / 4); c.fillStyle = mixs(k.windowWarm, S.lit, 0.3); c.fillRect(-0.23 * post, -0.23 * post, 0.46 * post, 0.46 * post); c.restore();
    slab(x - 1.18 * post, -1.12 * h, 2.36 * post, 0.12 * h); slab(x - 1.18 * post, -0.13 * h, 2.36 * post, 0.13 * h);
    turned(c, R, S, x, -1.38 * h, 0.27 * h, [[0, 0.02 * h], [0.1, 0.09 * h], [0.4, 0.135 * h], [0.72, 0.09 * h], [0.84, 0.07 * h], [1, 0.12 * h]]);
  }
  c.restore();
}

/** A bowl for a fire on a carved foot, the origin at the middle of its foot: the rim lies h above it and is r to each
 * side. Draw the wood and the flame (live.ts's Flame) in it. */
export function paintBrazier(c: C2, R: Rig, h: number, r: number, o: { color?: string } = {}) {
  const S = stoneIn(R, o.color), k = R.c, s = sunward(R), flat = 0.124, dip = (y: number) => lerp(0.17, flat, clamp(-y / h));
  c.save();
  c.fillStyle = barrel(c, R, S, 0.54 * r); c.fillRect(-0.54 * r, -0.13 * h, 1.08 * r, 0.13 * h);
  c.fillStyle = mixs(S.lit, S.glow, 0.45); c.fillRect(-0.54 * r, -0.15 * h, 1.08 * r, 0.026 * h);
  c.fillStyle = lgrad(c, 0, -0.12 * h, 0, 0, [[0, css(S.deep, 0)], [1, css(S.deep, 0.5)]]); c.fillRect(-0.54 * r, -0.12 * h, 1.08 * r, 0.12 * h);
  course(c, R, S, -0.215 * h, 0.075 * h, 0.44 * r, dip, { belly: 0.035 * r });
  // A drum that swells like a bud, cut in ribs.
  const ribs = (path: Path2D, half: (v: number) => number, y0: number, y1: number, n: number, round: number) => {
    c.save(); c.clip(path);
    const lit = new Path2D(), dark = new Path2D(), put = (p: Path2D, a: number, b: number) => { for (const [u, from, to] of [[a, 0, 1], [b, 1, 0]] as const) for (let i = 0; i <= 10; i++) { const v = lerp(from, to, i / 10), X = half(v) * Math.sin(u), Y = lerp(y0, y1, v) + half(v) * round * Math.cos(u); if (from === 0 && !i) p.moveTo(X, Y); else p.lineTo(X, Y); } p.closePath(); };
    for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (Math.PI * i) / n, b = a + Math.PI / n, m = (a + b) / 2; put(s > 0 ? dark : lit, a, lerp(a, m, 0.55)); put(s > 0 ? lit : dark, lerp(m, b, 0.35), lerp(m, b, 0.92)); }
    c.fillStyle = css(S.deep, 0.42); c.fill(dark);
    c.fillStyle = lgrad(c, -s * r, 0, s * r, 0, [[0, css(S.base, 0.3)], [0.5, css(S.lit, 0.5)], [1, css(S.glow, 0.85)]]); c.fill(lit);
    c.restore();
  };
  const stem = (v: number) => r * (0.36 - 0.1 * Math.sin(Math.PI * clamp(v * 1.12)) + 0.05 * v), low = -0.215 * h, high = -0.6 * h, drum = new Path2D();
  for (let i = 0; i <= 12; i++) drum.lineTo(-stem(i / 12), lerp(low, high, i / 12));
  for (let i = 12; i >= 0; i--) drum.lineTo(stem(i / 12), lerp(low, high, i / 12));
  drum.ellipse(0, low, stem(0), stem(0) * dip(low), 0, 0, Math.PI); drum.closePath();
  c.fillStyle = barrel(c, R, S, 0.4 * r); c.fill(drum); ribs(drum, stem, low, high, 9, 0.15);
  c.fillStyle = lgrad(c, 0, high, 0, high + 0.12 * h, [[0, css(S.deep, 0.7)], [1, css(S.deep, 0)]]); c.save(); c.clip(drum); c.fillRect(-r, high, 2 * r, 0.12 * h); c.restore();
  course(c, R, gilt(R), -0.63 * h, 0.05 * h, 0.4 * r, dip, { belly: 0.025 * r });
  const cup = (v: number) => r * (0.3 + 0.655 * Math.sin((Math.PI / 2) * v) ** 1.15), y0 = -0.64 * h, y1 = -0.975 * h, bowl = new Path2D(), deep = (v: number) => lerp(y0, y1, 1 - Math.cos((Math.PI / 2) * v));
  for (let i = 0; i <= 14; i++) bowl.lineTo(-cup(i / 14), deep(i / 14));
  for (let i = 14; i >= 0; i--) bowl.lineTo(cup(i / 14), deep(i / 14));
  bowl.ellipse(0, y0, cup(0), cup(0) * flat, 0, 0, Math.PI); bowl.closePath();
  c.fillStyle = barrel(c, R, S, r); c.fill(bowl);
  c.save(); c.clip(bowl);
  const lobes = [new Path2D(), new Path2D()], count = 11;
  for (let i = 0; i < count; i++) {
    const a = -Math.PI / 2 + (Math.PI * i) / count, b = a + Math.PI / count, m = (a + b) / 2;
    for (const [p, from, to] of [[lobes[s > 0 ? 0 : 1]!, a, lerp(a, m, 0.5)], [lobes[s > 0 ? 1 : 0]!, lerp(m, b, 0.3), lerp(m, b, 0.9)]] as const) {
      for (let j = 0; j <= 10; j++) { const v = (j / 10) * 0.8, X = cup(v) * Math.sin(from), Y = deep(v) + cup(v) * flat * Math.cos(from); if (j) p.lineTo(X, Y); else p.moveTo(X, Y); }
      const v = 0.84; p.lineTo(cup(v) * Math.sin((from + to) / 2), deep(v) + cup(v) * flat * Math.cos(from));
      for (let j = 10; j >= 0; j--) { const v = (j / 10) * 0.8; p.lineTo(cup(v) * Math.sin(to), deep(v) + cup(v) * flat * Math.cos(to)); }
      p.closePath();
    }
  }
  c.fillStyle = css(S.deep, 0.46); c.fill(lobes[0]!);
  c.fillStyle = lgrad(c, -s * r, 0, s * r, 0, [[0, css(S.base, 0.35)], [0.5, css(S.lit, 0.55)], [1, css(S.glow, 0.9)]]); c.fill(lobes[1]!);
  c.fillStyle = lgrad(c, 0, y1, 0, y1 + 0.12 * h, [[0, css(S.deep, 0.8)], [1, css(S.deep, 0)]]); c.fillRect(-r, y1, 2 * r, 0.13 * h);
  c.restore();
  // The rim and its beads, and the dark of the bowl.
  const gold = gilt(R), lip = new Path2D();
  near(lip, -h, r, flat); near(lip, -h + 0.075 * h, 0.985 * r, flat, true); lip.closePath();
  c.fillStyle = barrel(c, R, gold, r); c.fill(lip);
  c.strokeStyle = css(gold.deep, 0.6); c.lineWidth = r * 0.012; const groove = new Path2D(); near(groove, -h + 0.071 * h, 0.985 * r, flat); c.stroke(groove);
  const beads = new Path2D(), shine = new Path2D();
  for (let i = 0; i < 21; i++) { const a = (Math.PI * (i + 0.5)) / 21, x = -0.97 * r * Math.cos(a), y = -h + 0.039 * h + 0.97 * r * flat * Math.sin(a), q = 0.022 * r * (0.45 + 0.55 * Math.sin(a)); beads.moveTo(x + q, y); beads.ellipse(x, y, q, 0.021 * r, 0, 0, TAU); shine.moveTo(x + q * 0.6, y - 0.007 * r); shine.ellipse(x + s * q * 0.2, y - 0.007 * r, q * 0.4, 0.007 * r, 0, 0, TAU); }
  c.fillStyle = gold.deep; c.fill(beads); c.fillStyle = k.lampLight; c.fill(shine);
  c.fillStyle = mixs(k.rackGroove, S.deep, 0.3); c.fill(ell(0, -h, r, r * flat));
  c.fillStyle = rgrad(c, 0, -h, r * 0.8, [[0, css(k.warmLight, 0.5)], [1, css(k.warmLight, 0)]]); c.save(); c.clip(ell(0, -h, 0.94 * r, 0.94 * r * flat)); c.fillRect(-r, -h - r, 2 * r, 2 * r); c.restore();
  c.strokeStyle = S.glow; c.lineWidth = r * 0.014; c.stroke(ell(0, -h, r, r * flat));
  c.restore();
}

export interface StoneTowerOptions {
  /** Floors between the foot and the gallery (default 3). */
  tiers?: number;
  color?: string; seed?: number;
  /** 0..1, how much air lies between: far ones take the haze's colour. */
  far?: number;
  /** 0..1, how many windows are lit (default .5). */
  lit?: number;
  ivy?: boolean;
}
/** A round stone tower on the origin, r to each side at its foot and h high: courses of cut blocks, arched windows, a
 * gallery on brackets, an open lantern room, and a bronze dish on top for a fire, its hollow at (0, −h). */
export function paintStoneTower(c: C2, R: Rig, r: number, h: number, o: StoneTowerOptions = {}) {
  const { tiers = 3, seed = 4, far = 0, lit = 0.5 } = o, k = R.c, rnd = mulberry32(seed), air = (col: string) => mixs(col, mixs(k.haze, k.hill, 0.4), 0.62 * far), own = stoneIn(R, o.color ?? mixs(k.brick, k.kerbTop, 0.42));
  const S = Object.fromEntries(Object.entries(own).map(([n, v]) => [n, air(v)])) as Stone, s = sunward(R), eye = 0.42 * h, dip = (y: number) => clamp((y + eye) / h, -1, 1) * 0.3;
  const wall = -0.72 * h, at = (y: number) => r * lerp(1, 0.76, clamp(y / wall)), point = (a: number, y: number, k = 1): [number, number] => [at(y) * k * Math.sin(a), y + at(y) * k * dip(y) * Math.cos(a)];
  c.save();
  const drum = new Path2D(); near(drum, 0, r, dip(0)); drum.lineTo(...point(-Math.PI / 2, wall)); near(drum, wall, at(wall), dip(wall), true); drum.closePath();
  c.fillStyle = barrel(c, R, S, r); c.fill(drum);
  c.save(); c.clip(drum);
  // Blocks, narrower toward the edges as they turn away, in a few tones over the light.
  const rows = Math.round((0.72 * h) / (r * 0.19)), tall = -wall / rows, blocks = [0, 1, 2, 3].map(() => new Path2D()), joints = new Path2D();
  for (let i = 0; i < rows; i++) {
    const y = -i * tall, step = 0.36, first = -Math.PI / 2 + step * (i % 2 ? 0.1 : 0.6) - 0.1 * rnd();
    for (let a = first - step; a < Math.PI / 2; a += step) {
      const u = clamp(a, -1.57, 1.57), v = clamp(a + step, -1.57, 1.57), pick = rnd();
      if (v - u < 0.03) continue;
      const p = blocks[Math.min(3, Math.floor(pick * 6))];
      if (p && pick < 0.66) { p.moveTo(...point(u, y)); p.lineTo(...point((u + v) / 2, y)); p.lineTo(...point(v, y)); p.lineTo(...point(v, y - tall)); p.lineTo(...point((u + v) / 2, y - tall)); p.lineTo(...point(u, y - tall)); p.closePath(); }
      joints.moveTo(...point(u, y)); joints.lineTo(...point(u, y - tall));
    }
    for (let j = 0; j <= 12; j++) { const q = point(-1.57 + (3.14 * j) / 12, y); if (j) joints.lineTo(...q); else joints.moveTo(...q); }
  }
  [css(S.glow, 0.2), css(S.deep, 0.26), css(S.lit, 0.3), css(S.shade, 0.34)].forEach((tone, i) => { c.fillStyle = tone; c.fill(blocks[i]!); });
  c.strokeStyle = css(S.deep, 0.42); c.lineWidth = Math.max(0.7, r * 0.011); c.stroke(joints);
  c.fillStyle = lgrad(c, 0, wall, 0, wall + 0.12 * h, [[0, css(S.deep, 0.72)], [1, css(S.deep, 0)]]); c.fillRect(-r, wall - r, 2 * r, 0.12 * h + r);
  c.restore();
  const floor = -wall / tiers, glass = air(mixs(k.windowWarm, k.warmLight, 0.4)), hole = air(mixs(own.deep, k.rackGroove, 0.55));
  for (let i = 0; i < tiers; i++) {
    const y = -i * floor;
    if (i) course(c, R, S, y - 0.012 * h, 0.022 * h, at(y) * 1.05, dip);
    for (const a of i === 0 ? [-0.78, 0.78] : [-0.92, 0, 0.92]) {
      const [x, foot] = point(a, y - floor * 0.3), wide = r * 0.115 * Math.cos(a) ** 0.8, high = floor * 0.42, on = hash(seed, i, Math.round(a * 9)) < lit;
      const arch = (grow: number, dx: number) => { const p = new Path2D(), q = wide + grow; p.moveTo(x + dx - q, foot + grow * 0.6); p.lineTo(x + dx - q, foot - high + q); p.ellipse(x + dx, foot - high + q, q, q * 1.15, 0, Math.PI, TAU); p.lineTo(x + dx + q, foot + grow * 0.6); p.closePath(); return p; };
      c.fillStyle = css(S.glow, 0.75); c.fill(arch(r * 0.045, 0)); c.fillStyle = S.shade; c.fill(arch(r * 0.03, 0)); c.fillStyle = hole; c.fill(arch(0, 0));
      if (on) { c.save(); c.clip(arch(0, 0)); c.fillStyle = glass; c.fill(arch(-r * 0.018, -s * r * 0.022)); c.fillStyle = air(k.lampLight); c.fill(arch(-r * 0.055, -s * r * 0.022)); c.fillStyle = hole; c.fillRect(x - s * r * 0.022 - r * 0.008, foot - high * 1.2, r * 0.016, high * 1.3); c.restore(); pool(c, x, foot - high * 0.45, wide * 3.4, high, k.warmLight, 0.34 * (1 - 0.5 * far)); }
      c.fillStyle = S.lit; c.fillRect(x - wide - r * 0.05, foot + r * 0.01, 2 * wide + r * 0.1, r * 0.045);
    }
  }
  // The gallery stands out on brackets; its parapet has gaps to look through.
  const deck = wall - 0.012 * h, wide = 1.12 * r, arms = new Path2D(), dark = new Path2D(), flare = new Path2D(), knee = deck + 0.062 * h;
  for (let i = 0; i <= 12; i++) { const a = -1.5 + (3 * i) / 12, q = 0.05 * r * (0.35 + 0.65 * Math.cos(a)), x = at(wall) * Math.sin(a), y = deck + at(wall) * dip(deck) * Math.cos(a), out = (wide - at(wall)) * Math.sin(a) * 0.8; for (const [p, d] of [[arms, 0], [dark, -s * q * 0.8]] as const) { p.moveTo(x - q + d, y + 0.062 * h); p.lineTo(x + q + d, y + 0.062 * h); p.lineTo(x + out + q + d, y); p.lineTo(x + out - q + d, y); p.closePath(); } }
  course(c, R, S, deck - 0.016 * h, 0.022 * h, wide, dip);
  near(flare, deck, 0.95 * wide, dip(deck)); near(flare, knee, at(wall), dip(deck), true); flare.closePath();
  c.fillStyle = barrel(c, R, { ...S, glow: S.base, lit: mixs(S.shade, S.base, 0.6), base: S.shade, shade: mixs(S.shade, S.deep, 0.5) }, wide); c.fill(flare);
  c.fillStyle = css(S.deep, 0.7); c.fill(dark); c.fillStyle = barrel(c, R, S, wide); c.fill(arms);
  const top = deck - 0.016 * h, room = top - 0.135 * h, inner = 0.58 * r;
  // The dish, its rim first: from below its hollow is only the light on that rim.
  const bronze = Object.fromEntries(Object.entries(gilt(R)).map(([n, v]) => [n, air(v)])) as Stone, dish = -h, cornice = room - 0.026 * h;
  course(c, R, bronze, dish, 0.018 * h, 0.76 * r, dip);
  course(c, R, { ...bronze, lit: bronze.base, glow: bronze.lit, base: mixs(bronze.base, bronze.shade, 0.6) }, dish + 0.016 * h, cornice - dish - 0.016 * h, 0.72 * r, dip, { r2: 0.34 * r, belly: 0.05 * r });
  course(c, R, S, cornice, 0.03 * h, inner * 1.16, dip);
  // Behind the parapet, the lantern room: a glow between its columns.
  c.fillStyle = air(mixs(k.woodDark, k.warmLight, 0.36)); c.fillRect(-inner, room, 2 * inner, top - room);
  c.fillStyle = lgrad(c, 0, room, 0, top, [[0, css(air(k.warmLight), 0.35)], [1, css(air(k.lampLight), 0.9)]]); c.fillRect(-inner, room, 2 * inner, top - room);
  for (let i = 0; i <= 6; i++) { const a = -1.5 + (3 * i) / 6, x = inner * Math.sin(a), q = 0.052 * r * (0.5 + 0.5 * Math.cos(a)); c.fillStyle = barrel(c, R, S, q, x); c.fillRect(x - q, room, 2 * q, top - room); }
  for (let i = 0; i < 6; i++) { const a = -1.25 + (2.5 * i) / 5, x = inner * Math.sin(a), q = 0.16 * r * Math.cos(a) ** 0.7; c.fillStyle = S.shade; const p = new Path2D(); p.rect(x - q, room, 2 * q, 0.05 * h); p.moveTo(x + 0.8 * q, room + 0.052 * h); p.ellipse(x, room + 0.052 * h, 0.8 * q, 0.036 * h, 0, 0, -Math.PI, true); c.fill(p, 'evenodd'); }
  const wallTop = top - 0.03 * h, parapet = new Path2D(); near(parapet, wallTop, wide, dip(wallTop)); near(parapet, top, wide, dip(top), true); parapet.closePath();
  c.fillStyle = barrel(c, R, S, wide); c.fill(parapet);
  for (let i = 0; i <= 10; i++) { const a = -1.5 + (3 * i) / 10, q = 0.066 * r * (0.3 + 0.7 * Math.cos(a)), x = wide * Math.sin(a), y = wallTop + wide * dip(wallTop) * Math.cos(a); c.fillStyle = mixs(S.shade, S.lit, clamp(0.5 + 0.5 * s * Math.sin(a))); c.fillRect(x - q, y - 0.028 * h, 2 * q, 0.034 * h); c.fillStyle = S.glow; c.fillRect(x - q, y - 0.03 * h, 2 * q, 0.006 * h); }
  if (o.ivy) for (const [i, [x, up]] of [[-0.74, 0.62], [-0.5, 0.86], [-0.2, 0.4]].entries())
    paintVine(c, R, Path.through([0, 0.25, 0.5, 0.75, 1].map((v) => { const y = v * up! * wall; return { x: s * at(y) * (x! + 0.1 * Math.sin(v * 7 + i * 2)), y }; })), { seed: seed + i, size: 0.17 * r, base: mixs(k.leafTeal, k.plant, 0.5), lit: k.plantLit });
  c.restore();
}
