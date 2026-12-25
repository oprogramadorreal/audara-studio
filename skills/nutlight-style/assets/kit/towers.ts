// The buildings of a city (08). By night a tower is two or three broad planes of navy. Its lit panes stand in columns, two
// or three side by side, that run down a good part of the face and stop, and some towers have one tall bright bay. The
// light of the streets stands between the towers, not on them: dark buildings against a warm mist. The roofs and the gaps
// make the skyline, so each kind has its own outline.
import { clamp, lerp, mulberry32, noise2, smoothstep } from '../engine/util';
import { css, mixs } from './color';
import { pool, type C2 } from './finish';
import type { Rig } from './light';
import { ell, lgrad } from './props';

/** The roof and the outline under it. `block` is a low, wide building with more of its windows lit. */
export type TowerKind = 'slab' | 'setback' | 'peak' | 'round' | 'arch' | 'blade' | 'lantern' | 'twin' | 'block';
export interface TowerOptions {
  /** Picks the windows, and the kind unless `kind` names one. */
  seed?: number;
  kind?: TowerKind;
  /** 0 near and crisp … 1 the farthest, sunk in the air. */
  far?: number;
  /** The side its light comes from: 1 the right, −1 the left. */
  sun?: 1 | -1;
  /** A tall lit bay on the bright side. By default one tower in six has one. */
  bay?: 'cool' | 'warm' | false;
  /** The light of the street on its lowest floors, 0..1. */
  glow?: number;
  /** 0 a building outdoors … 1 one in a lit model: paler planes, more glass. Up to 1.5 it is white, lit from below. */
  model?: number;
}

const KINDS: readonly TowerKind[] = ['slab', 'arch', 'setback', 'peak', 'round', 'arch', 'blade', 'slab', 'twin', 'round'];

/** One building, centred at its foot (x, y), `w` wide and `h` tall with its mast. */
export function paintTower(c: C2, R: Rig, x: number, y: number, w: number, h: number, o: TowerOptions = {}) {
  if (!(w > 0 && h > 0)) return;
  const k = R.c,
    far = clamp(o.far ?? 0.18),
    model = clamp(o.model ?? 0),
    lit = clamp(((o.model ?? 0) - 1) * 2),
    day = R.night < 0.45,
    seed = o.seed ?? Math.round(x * 7 + h),
    rnd = mulberry32(seed * 7919 + 13),
    // The lights draw their own numbers, so one seed is the same building by day and by night.
    spark = mulberry32(seed * 6151 + 5);
  const kind = o.kind ?? (h < w * 1.6 ? 'block' : KINDS[Math.floor(rnd() * KINDS.length)]!);
  const pick = rnd(),
    bay = o.bay ?? (kind !== 'block' && kind !== 'twin' && w > 11 && pick < 0.17 ? (pick < 0.11 ? 'cool' : 'warm') : false);
  const air = (col: string, keep = 1) => mixs(col, k.towerHaze, 0.88 * far * keep);
  // Neighbours differ a little in tone, so a row of them does not read as one wall.
  const own = (rnd() - 0.5) * 0.16,
    clear = spark() < 0.34,
    last = spark() < 0.4;
  // The bright side takes the colour low in the sky. A lit model is mostly glass, down to its shaded face.
  const glass = mixs(k.towerEdge, k.slot, 0.45);
  const dark = air(mixs(mixs(mixs(k.towerSide, k.tower, 0.62 + own), glass, 0.62 * model), k.paper, 0.4 * lit)),
    // On one tower in three the face to the light is glass, a clear blue.
    mid = air(mixs(mixs(mixs(k.tower, k.towerEdge, (clear && !day ? 0.62 : 0.32) + own), mixs(glass, k.paper, 0.3), 0.72 * model), k.paper, 0.45 * lit)),
    pale = air(mixs(mixs(mixs(k.tower, k.towerEdge, 0.58 + own), k.skyLow, day ? 0 : far > 0.1 && last ? 0.62 : 0.13), k.paper, 0.07 + 0.55 * model), 0.6),
    edge = air(mixs(k.towerEdge, k.paper, 0.4), 0.7),
    // By day a bay is glass too, and gives back the sun or the sky.
    warm = mixs(day ? mixs(k.windowWarm, k.paper, 0.45) : mixs(k.lampLight, k.windowWarm, 0.22), k.towerHaze, 0.42 * far),
    cool = mixs(day ? mixs(k.skyMid, k.paper, 0.4) : k.slot, k.towerHaze, 0.42 * far),
    shine = day ? 0 : 1,
    white = mixs(k.paper, k.towerHaze, 0.3 * far);
  // By day the glass gives back the sky instead of a lamp.
  const pane = day ? mixs(k.skyMid, k.paper, 0.46) : lit > 0.3 ? mixs(k.tower, k.towerEdge, 0.4) : mixs(warm, k.paper, 0.6 * model);
  const r = w / 2,
    fine = Math.max(0.7, w * 0.014),
    split = 0.56 + 0.16 * rnd();

  const planes = (x0: number, x1: number, at = split) =>
    lgrad(c, x0, 0, x1, 0, [
      [0, dark],
      [at, dark],
      [at, mid],
      [0.89, mid],
      [0.89, pale],
      [1, pale],
    ]);

  // By day panes give back the sky in loose patches. By night they are lit in columns.
  const windows = (x0: number, x1: number, y0: number, y1: number, much: number, tone = pane) => {
    const dx = clamp(w * 0.105, 2.9, 7),
      dy = clamp(w * 0.15, 3.6, 9),
      n = Math.floor((x1 - x0) / dx),
      gap = (x1 - x0 - n * dx) / 2 + dx * 0.22;
    if (day || lit > 0.3) {
      for (let j = 0; j < n; j++)
        for (let i = 0, v = y0; v < y1; i++, v += dy) {
          const part = noise2(j * 0.42 + seed * 3.1, i * 0.23, seed),
            one = spark();
          if (part < 0.3 - 0.75 * much || one < 0.24) continue;
          c.fillStyle = css(tone, (day ? 0.3 : 0.52) + 0.45 * one * one);
          c.fillRect(x0 + gap + j * dx, v, dx * 0.52, dy * 0.28);
        }
      return;
    }
    // Two of three towers burn warm, the third cool. Far off a pane is a speck, and fewer of them reach us.
    const glow = tone !== pane || spark() < 0.68 ? mixs(tone, k.paper, 0.34) : mixs(cool, k.paper, 0.5),
      strong = 1 - 0.3 * far;
    for (let j = spark() < 0.5 ? 1 : 0; j < n; ) {
      const group = 1 + Math.floor(2.4 * spark()),
        on = spark() < 0.5 + 0.6 * much,
        a = lerp(y0, y1, 0.46 * spark() ** 1.3),
        b = lerp(a, y1, 0.3 + 0.7 * spark());
      for (let g = 0; g < group && j < n; g++, j++)
        for (let v = y0; v < y1; v += dy) {
          const run = on && v >= a && v <= b,
            one = spark();
          if (one > (run ? 0.86 : 0.05 + 0.12 * much)) continue;
          c.fillStyle = css(glow, strong * (run ? 0.7 + 0.35 * one : 0.45 + 3 * one));
          c.fillRect(x0 + gap + j * dx, v, dx * 0.56, dy * 0.44);
        }
      j += spark() < 0.7 ? 1 : 2;
    }
  };

  // One straight-sided volume, with its foot sunk in the air and in the light of the street.
  const shaft = (path: Path2D, x0: number, x1: number, top: number, much: number, at = split) => {
    const s = lerp(x0, x1, at),
      wide = x1 - x0;
    c.fillStyle = planes(x0, x1, at);
    c.fill(path);
    c.save();
    c.clip(path);
    if (wide > 15) {
      // A few seams between panels keep a wide plane from looking empty.
      for (let i = 0; i < 3; i++) {
        c.fillStyle = css(i % 2 ? mid : k.towerSide, 0.42);
        c.fillRect(lerp(x0, s, 0.12 + (0.76 * (i + rnd() * 0.7)) / 3), top, fine, -top);
      }
    }
    windows(x0 + wide * 0.06, s - wide * 0.05, top + w * 0.24, -w * 0.12, much);
    c.fillStyle = css(edge, 0.62);
    c.fillRect(s - fine / 2, top, fine, -top);
    c.fillStyle = lgrad(c, 0, top, 0, 0, [
      [0, css(edge, 0.95)],
      [0.55, css(edge, 0.5)],
      [1, css(edge, 0.1)],
    ]);
    c.fillRect(x1 - fine * 1.3, top, fine * 1.3, -top);
    c.fillStyle = css(edge, 0.66);
    c.fillRect(x0, top, wide, fine);
    c.fillStyle = lgrad(c, 0, -Math.min(h * 0.62, w * 4.2), 0, 0, [
      [0, css(k.towerHaze, 0)],
      [1, css(mixs(k.towerHaze, k.towerEdge, 0.24), 0.24 + 0.5 * far)],
    ]);
    c.fillRect(x0, top, wide, -top);
    const lamp = o.glow ?? 0;
    if (lamp > 0) {
      // Over navy a yellow light turns grey. It comes up through rose instead, as the air over a lit street does.
      const rose = mixs(k.windowWarm, '#C85AA8', 0.5),
        up = Math.min(h * 0.24, w * 0.9);
      c.fillStyle = lgrad(c, 0, -up, 0, 0, [
        [0, css(rose, 0)],
        [0.55, css(rose, 0.2 * lamp)],
        [1, css(mixs(rose, k.windowWarm, 0.7), 0.6 * lamp)],
      ]);
      c.fillRect(x0, -up, wide, up);
      // The ground floor is lit from inside, in a few openings.
      const door = clamp(w * 0.13, 1.6, 9);
      for (let u = x0 + door * (0.4 + spark()); u < x1 - door; u += door * (1.3 + 1.6 * spark())) {
        if (spark() < 0.3) continue;
        c.fillStyle = css(mixs(k.lampLight, k.paper, 0.3), lamp * (0.6 + 0.4 * spark()));
        c.fillRect(u, -door * (0.7 + 0.5 * spark()), door * (0.5 + 0.4 * spark()), door * 1.3);
      }
    }
    c.restore();
  };
  const box = (x0: number, x1: number, top: number) => {
    const p = new Path2D();
    p.rect(x0, top, x1 - x0, -top);
    return p;
  };
  const poly = (pts: readonly (readonly [number, number])[]) => {
    const p = new Path2D();
    pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
    p.closePath();
    return p;
  };
  const mast = (at: number, foot: number, top: number, wide = Math.max(1.3, w * 0.05)) => {
    c.fillStyle = lgrad(c, 0, foot, 0, top, [
      [0, mid],
      [1, edge],
    ]);
    c.fill(poly([[at - wide / 2, foot], [at - 0.35, top], [at + 0.35, top], [at + wide / 2, foot]]));
    if (spark() < 0.4 && !day) {
      pool(c, at, top, 3.4, 3.4, k.windowWarm, 0.7);
      c.fillStyle = k.lampLight;
      c.fill(ell(at, top, 0.9, 0.9));
    }
  };
  // A bay with rounded ends, the light strongest under its head and thinning down to the street.
  const bright = (x0: number, x1: number, top: number, foot: number) => {
    const wide = x1 - x0,
      tall = foot - top;
    if (!bay || tall < wide * 2) return;
    const tone = bay === 'cool' ? cool : warm;
    pool(c, (x0 + x1) / 2, top + tall * 0.42, wide * 2.1, tall * 0.62, tone, 0.34 * shine);
    const p = new Path2D();
    p.roundRect(x0, top, wide, tall, wide / 2);
    c.fillStyle = lgrad(c, 0, top, 0, foot, [
      [0, mixs(tone, white, 0.5)],
      [0.2, tone],
      [0.62, mixs(tone, mid, 0.3)],
      [1, mixs(tone, mid, 0.72)],
    ]);
    c.fill(p);
    c.save();
    c.clip(p);
    c.fillStyle = css(mid, 0.3);
    if (wide > 4) for (let v = top + wide; v < foot; v += clamp(w * 0.09, 3, 6)) c.fillRect(x0 + wide * 0.3, v, wide, 0.8);
    c.fillStyle = css(white, 0.72);
    c.fillRect(x0, top, Math.max(0.8, wide * 0.16), tall);
    c.restore();
  };

  c.save();
  c.translate(x, y);
  if (o.sun === -1) c.scale(-1, 1);
  if (kind === 'block') {
    const top = -h * 0.93,
      a = lerp(-0.7, 0.1, rnd()) * r;
    c.fillStyle = mid;
    c.fillRect(a, -h, r * 0.56, h * 0.1);
    shaft(box(-r, r, top), -r, r, top, 0.62, 0.7);
    windows(r * 0.44, r * 0.8, top + w * 0.16, -2, 0.3, warm);
  } else if (kind === 'setback') {
    // Each tier narrows and rises out of the one below, up to a needle.
    const tiers = [[0.3, 0.86], [0.55, 0.77], [1, rnd() < 0.5 ? 0.52 : 0.66]] as const;
    const peak = -h * 0.93;
    mast(0, peak, -h);
    c.fillStyle = planes(-r * 0.3, r * 0.3, 0.5);
    c.fill(poly([[-r * 0.3, -h * 0.86], [-r * 0.07, peak], [r * 0.07, peak], [r * 0.3, -h * 0.86]]));
    for (const [a, v] of tiers) shaft(box(-r * a, r * a, -h * v), -r * a, r * a, -h * v, 0.2);
    bright(r * (2 * split - 1) + r * 0.12, r * 0.7, -h * tiers[2][1] + w * 0.22, -h * 0.13);
  } else if (kind === 'peak') {
    // The faces fold in to a small flat top, the one toward the light brighter above the fold.
    const top = -h * 0.92,
      fold = top + Math.min(w * 0.94, h * 0.26),
      s = lerp(-r, r, split);
    mast(0, top, -h);
    c.fillStyle = mixs(dark, mid, 0.45);
    c.fill(poly([[-r, fold + 1], [-r * 0.32, top], [r * 0.08, top], [s + 1, fold + 1]]));
    c.fillStyle = pale;
    c.fill(poly([[s, fold + 1], [r * 0.06, top], [r * 0.32, top], [r, fold + 1]]));
    shaft(box(-r, r, fold), -r, r, fold, 0.24);
    bright(s + r * 0.12, r * 0.7, fold + w * 0.12, -h * 0.2);
  } else if (kind === 'round') {
    // One shoulder curves over and catches a long line of light.
    const top = -h * 0.96,
      turn = Math.min(w * 1.1, h * 0.36),
      a = -r * 0.12;
    const p = new Path2D();
    p.moveTo(-r, 0);
    p.lineTo(-r, top);
    p.lineTo(a, top);
    p.bezierCurveTo(lerp(a, r, 0.62), top, r, top + turn * 0.42, r, top + turn);
    p.lineTo(r, 0);
    p.closePath();
    if (rnd() < 0.5) mast(-r * 0.6, top + 1, -h);
    shaft(p, -r, r, top, 0.24);
    const line = new Path2D();
    line.moveTo(a, top + fine);
    line.bezierCurveTo(lerp(a, r, 0.62), top + fine, r - fine, top + turn * 0.42, r - fine, top + turn);
    line.lineTo(r - fine, -h * 0.42);
    c.strokeStyle = css(mixs(edge, white, 0.4), 0.9);
    c.lineWidth = fine * 1.8;
    c.stroke(line);
    bright(lerp(-r, r, split) + r * 0.08, r * 0.74, top + turn * 0.52, -h * 0.24);
  } else if (kind === 'arch') {
    // Both shoulders are round, and the light runs up one side and over the head.
    const top = -h * (rnd() < 0.4 ? 0.9 : 0.975),
      turn = Math.min(w * 0.5, h * 0.2);
    const head = (inset: number) => {
      const p = new Path2D(),
        q = r - inset;
      p.moveTo(-q, 0);
      p.lineTo(-q, top + turn);
      p.bezierCurveTo(-q, top + turn * 0.36, -q * 0.66, top + inset, -q * 0.22, top + inset);
      p.lineTo(q * 0.3, top + inset);
      p.bezierCurveTo(q * 0.72, top + inset, q, top + turn * 0.36, q, top + turn);
      p.lineTo(q, 0);
      return p;
    };
    if (top > -h * 0.95) mast(0, top + 1, -h);
    const p = head(0);
    p.closePath();
    shaft(p, -r, r, top, 0.3);
    c.save();
    c.beginPath();
    c.rect(-r * 0.3, top - 2, r * 1.4, h * 0.66);
    c.clip();
    c.strokeStyle = css(mixs(edge, white, 0.45), 0.9);
    c.lineWidth = fine * 1.8;
    c.stroke(head(fine));
    c.restore();
    bright(lerp(-r, r, split) + r * 0.08, r * 0.76, top + turn * 0.62, -h * 0.2);
  } else if (kind === 'blade') {
    // The roof is one slope, its high corner carried up into a mast.
    const top = -h * 0.88,
      fall = Math.min(w * 0.72, h * 0.2);
    const p = poly([[-r, 0], [-r, top], [-r * 0.72, top], [r, top + fall], [r, 0]]);
    mast(-r * 0.84, top + 1, -h);
    shaft(p, -r, r, top, 0.22);
    c.strokeStyle = css(edge, 0.9);
    c.lineWidth = fine * 1.4;
    c.beginPath();
    c.moveTo(-r * 0.72, top + fine);
    c.lineTo(r, top + fall + fine);
    c.stroke();
    bright(lerp(-r, r, split) + r * 0.1, r * 0.72, top + fall + w * 0.12, -h * 0.16);
  } else if (kind === 'lantern') {
    // A glazed room on the roof, lit from inside, with the mast standing on its lid.
    const roof = -h * 0.7,
      top = -h * 0.88,
      a = r * 0.46;
    mast(0, top, -h);
    pool(c, 0, (roof + top) / 2, w * 0.95, h * 0.17, cool, 0.5 * shine);
    c.fillStyle = lgrad(c, -a, 0, a, 0, [
      [0, mixs(cool, mid, 0.45)],
      [0.3, cool],
      [0.62, mixs(cool, white, 0.55)],
      [0.66, cool],
      [1, mixs(cool, mid, 0.25)],
    ]);
    c.fillRect(-a, top, 2 * a, roof - top);
    c.fillStyle = css(mid, 0.36);
    for (let v = top + 3; v < roof; v += clamp(w * 0.12, 3, 7)) c.fillRect(-a, v, 2 * a, 0.8);
    c.fillStyle = pale;
    c.fillRect(-a * 1.12, top - fine * 2, a * 2.24, fine * 2.6);
    shaft(box(-r * 0.76, r * 0.76, roof), -r * 0.76, r * 0.76, roof, 0.2);
    shaft(box(-r, r, -h * 0.58), -r, r, -h * 0.58, 0.26);
  } else if (kind === 'twin') {
    // Two blades of unequal height share one entrance.
    for (const [x0, x1, v] of [[r * 0.08, r, 0.84], [-r, -r * 0.08, 0.7]] as const) {
      const m = lerp(x0, x1, 0.56),
        top = -h * v,
        rise = h * 0.13;
      c.fillStyle = mid;
      c.fill(poly([[m - w * 0.09, top + 1], [m, top - rise * 0.5], [m, top + 1]]));
      c.fillStyle = pale;
      c.fill(poly([[m, top + 1], [m, top - rise * 0.5], [m + w * 0.1, top + 1]]));
      mast(m, top - rise * 0.4, top - rise * (v > 0.8 ? 1.2 : 0.9), Math.max(1.2, w * 0.034));
      shaft(box(x0, x1, top), x0, x1, top, 0.34);
    }
    shaft(box(-r, r, -h * 0.17), -r, r, -h * 0.17, 0.4);
  } else {
    // A plain slab with its lift housing, and sometimes a mast.
    const tall = rnd() < 0.45,
      top = -h * (tall ? 0.86 : 0.965),
      a = lerp(-0.56, -0.1, rnd()) * r;
    if (tall) mast(a + r * 0.3, top, -h);
    c.fillStyle = mid;
    c.fillRect(a, top - Math.min(w * 0.12, h * 0.035), r * 0.62, w * 0.14);
    shaft(box(-r, r, top), -r, r, top, rnd() < 0.3 ? 0.44 : 0.2);
    bright(lerp(-r, r, split) + r * 0.12, r * 0.7, top + w * 0.3, -h * 0.18);
  }
  c.restore();
}

export interface SkylineOptions {
  /** The ends of the street and the line it stands on. */
  from: number;
  to: number;
  y: number;
  /** The tallest roofs, at the outer ends. They step down toward `centre`. */
  height: number;
  /** Where the city opens to show what is behind it, and how wide that opening is. */
  centre?: number;
  gap?: number;
  seed?: number;
  /** Ranks of buildings: 1 a hint of a city behind a hill, 3 the whole of it (default), 4 adds a few close towers at
   * the outer ends that can run out of the top of the picture and frame it. */
  ranks?: 1 | 2 | 3 | 4;
  /** Light standing in the streets between the towers, 0..1 (default 0.8 by night). */
  glow?: number;
}

/** A city street seen across water or land. Towers stand in small groups with sky between them, low where the view
 * opens and tall at the sides, and every one takes its light from the opening. */
export function paintSkyline(c: C2, R: Rig, o: SkylineOptions) {
  const { from, to, y, height } = o;
  if (!(to > from && height > 0)) return;
  const k = R.c,
    centre = o.centre ?? (from + to) / 2,
    gap = o.gap ?? (to - from) * 0.12,
    ranks = o.ranks ?? 3,
    seed = o.seed ?? 5,
    glow = o.glow ?? (R.night < 0.45 ? 0 : 0.8);
  const rise = (u: number) => smoothstep(gap * 0.3, gap * 0.5 + height * 1.35, Math.abs(u - centre));
  const lamps = mixs(k.windowWarm, k.lampLight, 0.5);
  const rows = [
    // far off: a carpet of small roofs that crosses the opening too
    { far: 0.86, w: [8, 17], h: [0.06, 0.26], low: 0.55, join: 0.5, space: 0.5, group: 5, glass: 0.24 },
    { far: 0.56, w: [13, 26], h: [0.16, 0.5], low: 0.42, join: 0.4, space: 1.5, group: 3, glass: 0.42 },
    { far: 0.26, w: [20, 38], h: [0.3, 0.74], low: 0.4, join: 0.32, space: 2.2, group: 3, glass: 0.22 },
    { far: 0.03, w: [30, 56], h: [0.44, 1], low: 0.42, join: 0.24, space: 3.4, group: 2, glass: 0 },
    { far: 0, w: [74, 118], h: [1.06, 1.36], low: 0, join: 0.2, space: 4.2, group: 2, glass: 0 },
  ].slice([3, 1, 0, 0][ranks - 1], ranks === 4 ? 5 : 4);
  rows.forEach((row, n) => {
    const rnd = mulberry32(seed + 71 * n);
    let last: TowerKind | undefined,
      left = 2;
    for (let u = from + rnd() * 20; u < to; ) {
      const up = rise(u),
        w = lerp(row.w[0]!, row.w[1]!, rnd()) * lerp(0.72, 1, up),
        tall = height * lerp(row.h[0]!, row.h[1]!, rnd() ** 1.5) * lerp(row.low, 1, up);
      // Only the far ranks cross the opening, and the closest stands well clear of it.
      const clear = !row.far ? gap * 0.5 + height * 1.1 : row.far < 0.1 ? gap * 0.5 : row.far < 0.4 ? gap * 0.36 : 0;
      if (Math.abs(u - centre) >= clear) {
        let kind: TowerKind | undefined;
        if (tall > w * 2.2) do kind = KINDS[Math.floor(rnd() * KINDS.length)]!; while (kind === last);
        if (kind === 'setback' && row.far > 0 && row.far < 0.3 && rnd() < 0.3) kind = 'lantern';
        last = kind;
        const glass = rnd(),
          bright = rnd(),
          bay = rnd(),
          tone = rnd();
        paintTower(c, R, u, y, w, tall, {
          kind,
          seed: seed + Math.round(u * 3) + n,
          far: row.far * lerp(1, 0.86 + 0.28 * rnd(), 0.7),
          sun: u < centre ? 1 : -1,
          glow: glow * lerp(0.4, 1, rnd()) * (row.far > 0.4 ? 1 : 0.7),
          // Some of the far ones are glass from top to bottom and stand pale among the rest.
          model: glow && glass < row.glass ? 0.5 + 0.5 * bright : 0,
          bay: glow && row.far < 0.7 && w > 14 && bay < 0.28 ? (tone < 0.66 ? 'cool' : 'warm') : undefined,
        });
      } else left = 0;
      if (--left > 0) u += w * (1 - row.join * rnd());
      else {
        left = 1 + Math.floor(rnd() * row.group);
        u += w * (1 + row.space * rnd());
      }
    }
    if (n === rows.length - 1) return;
    // Air between one rank and the next, and the light of the streets standing in it, in patches.
    c.fillStyle = lgrad(c, 0, y - height * 0.3, 0, y, [
      [0, css(k.towerHaze, 0)],
      [1, css(k.towerHaze, 0.12 + 0.34 * row.far)],
    ]);
    c.fillRect(from, y - height * 0.3, to - from, height * 0.3);
    if (glow > 0 && row.far > 0.1) {
      for (let u = from; u < to; u += height * (0.06 + 0.24 * rnd())) {
        // Where the view opens the light lies low along the water.
        const open = lerp(0.3, 1, rise(u)),
          wide = height * (0.12 + 0.24 * rnd());
        pool(c, u, y - height * 0.01, wide, wide * (0.5 + 0.6 * rnd()) * open, lamps, glow * (0.6 + 0.6 * rnd()) * lerp(0.75, 1, row.far));
      }
    }
  });
  // The shore: low fronts and dark clumps of trees along the street, so no tower stands bare on the line.
  const rnd = mulberry32(seed + 977),
    spark = mulberry32(seed + 1201),
    leaf = mixs(mixs(k.plant, k.towerSide, glow > 0 ? 0.56 : 0.34), k.towerHaze, glow > 0 ? 0.12 : 0.3);
  for (let u = from; u < to; ) {
    const wide = height * (0.04 + 0.1 * rnd()),
      tall = height * (0.012 + 0.016 * rnd());
    if (rnd() < 0.36) {
      if (glow > 0) pool(c, u + wide / 2, y - tall * 0.5, wide * 1.2, tall * 4, lamps, 0.7 * glow);
      c.fillStyle = mixs(k.tower, k.towerEdge, 0.3);
      c.fillRect(u, y - tall * 1.3, wide, tall * 1.3);
      c.fillStyle = glow > 0 ? k.windowWarm : mixs(k.skyMid, k.paper, 0.46);
      for (let v = u + 1; v < u + wide - 3; v += 5 + 5 * rnd()) c.fillRect(v, y - tall * 0.86, 3.2 + 1.4 * rnd(), tall * 0.46);
      u += wide * (1.05 + 0.5 * rnd());
    } else {
      // Tree tops of every size under one low arch.
      const p = new Path2D();
      for (let v = 0; v < wide; v += tall * (0.3 + 0.7 * rnd())) {
        const s = tall * (0.36 + 0.7 * rnd()),
          up = tall * (0.5 + 1.5 * Math.sin((v / wide) * Math.PI) * (0.6 + 0.4 * rnd()));
        p.moveTo(u + v + s, y - up);
        p.arc(u + v, y - up, s, 0, Math.PI * 2);
        p.rect(u + v - s * 0.7, y - up, s * 1.4, up);
      }
      c.fillStyle = leaf;
      c.fill(p);
      for (let i = 0; i < (glow > 0 ? 3 : 0); i++) {
        c.fillStyle = css(lamps, 0.6 + 0.4 * spark());
        c.fillRect(u + wide * spark(), y - tall * (0.2 + 0.9 * spark()), 1.7, 1.7);
      }
      u += wide * (0.9 + 0.7 * rnd());
    }
  }
}
