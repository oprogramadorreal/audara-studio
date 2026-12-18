// Posts and rafters, from a drawing on a desk to a cut-open attic.
import { clamp, lerp, mulberry32 } from '../engine/util';
import { polyPath, type Pt } from './art';
import { css, mixs } from './color';
import { paving, stud, type C2 } from './finish';
import type { Rig } from './light';
import { ell, lgrad } from './props';

/** A few tapered grain lines and the knot the adjacent rings bend around.
 * Boards use a local frame with the grain along y. */
export function woodGrain(c: C2, w: number, h: number, dark: string, lit: string, seed: number) {
  if (w < 9 || h < 36) return;
  const rnd = mulberry32(seed),
    x = w * (0.32 + 0.36 * rnd()),
    y = h * (0.18 + 0.64 * rnd());
  const knot = rnd() > 0.38,
    rx = Math.min(w * 0.073, h * 0.03);
  c.save();
  c.beginPath();
  c.rect(0, 0, w, h);
  c.clip();
  for (let i = 0; i < 7; i++) {
    const u = (w * (i + 0.12 + 0.71 * rnd())) / 7;
    const a = y - h * rnd(),
      b = y + h * rnd(),
      d = knot ? Math.sign(u - x) * rx * 1.6 : 0;
    c.fillStyle = css(i % 3 ? dark : lit, 0.038 + rnd() * 0.081);
    c.beginPath();
    c.moveTo(u, a);
    c.bezierCurveTo(u + 0.91 * rx, a + 0.4 * (y - a), u + d, y - 4 * rx, u + d, y);
    c.quadraticCurveTo(u + d, y + 4 * rx, u, b);
    c.quadraticCurveTo(u + d + 0.55 * rx, y + 5 * rx, u + d + 0.42 * rx, y);
    c.quadraticCurveTo(u + rx * 1.07, (y + a) / 2, u, a);
    c.fill();
  }
  if (knot) {
    c.fillStyle = css(dark, 0.15);
    c.fill(ell(x, y, rx, 2.23 * rx));
    c.fillStyle = css(lit, 0.17);
    c.fill(ell(x + 0.31 * rx, y - 0.34 * rx, rx * 0.62, 1.7 * rx));
  }
  c.restore();
}

/** A timber centred on a line. Both square ends stop on their marks.
 * Turn it and the bevel takes the light on the new side. */
export function paintBeam(
  c: C2,
  R: Rig,
  from: Pt,
  to: Pt,
  width: number,
  o: {
    base?: string;
    lit?: string;
    pins?: boolean;
    seed?: number;
  } = {}
) {
  const dx = to[0] - from[0],
    dy = to[1] - from[1],
    length = Math.hypot(dx, dy);
  if (!(length > 0 && width > 0)) return;
  const k = R.c,
    base = o.base ?? k.beam,
    lit = o.lit ?? mixs(base, k.beamLit, 0.78);
  const dark = mixs(base, R.hex.shadow, 0.59);
  const x = dy / length,
    y = -dx / length,
    sign = x * R.L[0] + y * R.L[1] < 0 ? -1 : 1;
  const bevel = width * 0.123;
  c.save();
  c.transform(x * sign, y * sign, -y, x, from[0], from[1]);
  c.translate(-width * 0.5, 0);
  c.fillStyle = lgrad(c, 0, 0, width, 0, [
    [0, dark],
    [0.19, mixs(dark, base, 0.29)],
    [0.76, base],
    [1, mixs(lit, base, 0.82)],
  ]);
  c.fillRect(0, 0, width, length);
  c.fillStyle = css(dark, 0.57);
  c.fillRect(0, 0, 1.51 * bevel, length);
  c.fillStyle = css(lit, 0.68);
  c.fillRect(width - bevel, 0, bevel, length);
  c.fillStyle = css(k.lampLight, 0.3);
  c.fillRect(width - 0.17 * bevel, 0, 0.17 * bevel, length);
  woodGrain(c, width, length, dark, lit, o.seed ?? Math.round(3 * length + from[0]));
  if (o.pins && length >= width * 1.5) {
    for (const d of [width * 0.527, length - width * 0.527]) stud(c, R, 0.5 * width, d, width * 0.101, k.metal);
  }
  c.restore();
}

export interface GableOptions {
  /** Ridge position across the front (a fraction) and drop of the right eave. */
  peak?: number;
  drop?: number;
  /** Offset to the back of the roof. [0,0] leaves only the front. */
  back?: Pt;
  /** Rafter thickness. */
  thickness?: number;
  /** Crossbar and braces. Set false for an open front. */
  truss?: boolean;
  roof?: string;
  /** Light on the tiles, separate from the lamp on the braces. */
  sky?: string;
  beam?: string;
  seed?: number;
}

/** Left eave at the origin. Rise is up from the line between eaves.
 * Clip a back wall to cut(bottom) before furnishing the room. */
export function gable(w: number, rise: number, o: GableOptions = {}) {
  if (!(w > 0 && rise > 0)) throw Error('Give the gable positive width and rise');
  const d = o.drop ?? 0,
    p = clamp(o.peak ?? 0.5, 0.05, 0.95);
  const left: Pt = [0, 0],
    right: Pt = [w, d],
    peak: Pt = [w * p, d * p - rise];
  const cut = (bottom: number) => polyPath([left, peak, right, [w, bottom], [0, bottom]]);
  return { left, right, peak, cut };
}

/** The same front on a cottage, station canopy or market stall. The
 * ridge runs back from the peak. Tile only the planes turned towards us. */
export function paintGable(c: C2, R: Rig, w: number, rise: number, o: GableOptions = {}) {
  const { left, right, peak } = gable(w, rise, o);
  const k = R.c,
    th = o.thickness ?? Math.min(w * 0.033, rise * 0.13),
    seed = o.seed ?? 47;
  if (!(th > 0)) throw Error('Give the roof a positive beam width');
  const [bx, by] = o.back ?? [-0.289 * w, -0.234 * rise],
    span = Math.hypot(bx, by);
  const base = o.beam ?? k.beam;
  const courses = (len: number) => Math.max(2, Math.min(56, Math.round(len / (th * 1.28))));
  const point = (to: Pt, t: number): Pt => [lerp(peak[0], to[0], t), lerp(peak[1], to[1], t)];
  const beam = (a: Pt, b: Pt, n: number, post = false) =>
    paintBeam(c, R, a, b, th * n, { base, seed: seed + 17 * a[0] + b[0], pins: post });
  for (const e of [left, right]) {
    const dx = e[0] - peak[0],
      dy = e[1] - peak[1],
      len = Math.hypot(dx, dy);
    if ((e === left ? 1 : -1) * (dx * by - dy * bx) <= 0) continue;
    c.save();
    c.transform(bx / span, by / span, dx / len, dy / len, peak[0], peak[1]);
    const fill = o.roof ?? k.roof,
      light = o.sky ?? mixs(fill, k.skyMid, 0.43);
    const rows = courses(len),
      cols = Math.max(2, Math.min(45, Math.round(span / (2.71 * th))));
    paving(c, R, [0, 0, span, len], fill, {
      cols,
      rows,
      gap: th * 0.04,
      edge: th * 0.045,
      light,
      round: th * 0.035,
      seed,
      variation: 0.26,
    });
    // A shadow where one course laps the next.
    c.fillStyle = css(k.roofEdge, 0.85);
    for (let i = 1; i < rows; i++) c.fillRect(0, (len * i) / rows, span, (0.21 * len) / rows);
    c.fillStyle = css(k.roofEdge, 0.71);
    c.fillRect(0, 0, span, th * 0.25);
    c.fillStyle = css(light, 0.57);
    c.fillRect(0, 0, span, th * 0.045);
    c.fillStyle = css(k.roofEdge, 0.68);
    c.fillRect(0, len - th * 0.17, span, th * 0.17);
    c.restore();
  }
  if (o.truss !== false) {
    c.save();
    c.clip(polyPath([left, peak, right]));
    const l = point(left, 0.461),
      r = point(right, 0.461);
    for (const e of [left, right]) beam(point(e, 0.246), [peak[0], peak[1] + 0.461 * rise], 0.61);
    beam(peak, [peak[0], peak[1] + 0.461 * rise], 0.94);
    beam(l, r, 0.81, true);
    c.restore();
  }
  // Offset the two edges along their normals. Their intersection
  // is the same cut on both boards, even on an asymmetric roof.
  const side = (e: Pt, sign: number) => {
    const dx = e[0] - peak[0],
      dy = e[1] - peak[1],
      len = Math.hypot(dx, dy);
    return { e, len, n: [(sign * dy) / len, (-sign * dx) / len] as Pt };
  };
  const a = side(left, -1),
    b = side(right, 1);
  const d = Math.max(1e-9, 1 + a.n[0] * b.n[0] + a.n[1] * b.n[1]);
  const joint: Pt = [(a.n[0] + b.n[0]) / d, (a.n[1] + b.n[1]) / d];
  const step = (x: Pt, n: Pt, k: number): Pt => [x[0] + th * k * n[0], x[1] + th * k * n[1]];
  const line = (k: number): Pt[] => [step(left, a.n, k), step(peak, joint, k), step(right, b.n, k)];
  const band = (u: number, v: number) => polyPath([...line(u), ...line(v).reverse()]);
  c.save();
  const fascia = band(-0.54, 0.54);
  c.fillStyle = base;
  c.fill(fascia);
  c.clip(fascia);
  for (const s of [a, b]) {
    c.save();
    c.clip(polyPath([step(s.e, s.n, -0.54), step(peak, joint, -0.54), step(peak, joint, 0.54), step(s.e, s.n, 0.54)]));
    beam(point(s.e, (-th * Math.hypot(...joint)) / s.len), s.e, 1.08);
    c.restore();
  }
  c.restore();
  const roof = o.roof ?? k.roof;
  c.fillStyle = k.roofEdge;
  c.fill(band(0.2, 0.69));
  c.fillStyle = roof;
  c.fill(band(0.32, 0.57));
  // From the end each slate is a wedge. Its thin lip catches
  // light above the next course even on the far side of a ridge.
  const sky = o.sky ?? mixs(roof, k.skyMid, 0.47);
  const glint = css(sky, 0.74);
  for (const s of [a, b]) {
    const n = courses(s.len);
    const tip = (t: number, k: number): Pt => {
      const p = step(peak, joint, k), e = step(s.e, s.n, k);
      return [lerp(p[0], e[0], t), lerp(p[1], e[1], t)];
    };
    const rnd = mulberry32(seed + n);
    for (let i = n - 1; i >= 0; i--) {
      const start = i / n, end = (i + 1) / n;
      c.fillStyle = mixs(roof, sky, 0.19 * rnd());
      c.fill(polyPath([tip(start, 0.37), tip(start, 0.66), tip(end, 0.81), tip(end, 0.48)]));
      c.fillStyle = glint;
      c.fill(polyPath([tip(start, 0.66), tip(end, 0.81), tip(end, 0.745), tip(start, 0.602)]));
      c.fillStyle = k.roofEdge;
      c.fill(polyPath([tip(start, 0.37), tip(end, 0.48), tip(end, 0.31), tip(start, 0.31)]));
    }
  }
}
