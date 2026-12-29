// The buildings of a city (08). By night a tower is two or three broad planes of navy. Its lit panes stand in columns, two
// or three side by side, that run down a good part of the face and stop, and some towers have one tall bright bay. The
// light of the streets stands between the towers, not on them: dark buildings against a warm mist. The roofs and the gaps
// make the skyline, so each kind has its own outline.
import { clamp, lerp, mulberry32, noise2, smoothstep } from '../engine/util';
import { css, mixs } from './color';
import { band, pool, type C2 } from './finish';
import type { Rig } from './light';
import type { SettingPalette } from './palette';
import { ell, lgrad } from './props';
import { densityOf, Stamps, type Mark } from './stamps';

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

/** The colours a tower takes. By night the setting's own; by day it is blue glass, or pale stone warm in the sun. */
const coats = new WeakMap<Rig, SettingPalette[]>();
function coat(R: Rig, stone: boolean): SettingPalette {
  if (R.night >= 0.45) return R.c;
  let both = coats.get(R);
  if (!both) {
    const k = R.c;
    both = [
      { ...k, towerSide: mixs(k.towerSide, k.water, 0.55), tower: mixs(k.water, k.skyTop, 0.5), towerEdge: mixs(k.skyMid, k.skyLow, 0.42) },
      { ...k, towerSide: mixs(k.hill, k.wallShade, 0.22), tower: mixs(k.wallLit, k.towerEdge, 0.28), towerEdge: mixs(k.skyLow, k.paper, 0.4) },
    ];
    coats.set(R, both);
  }
  return both[stone ? 1 : 0]!;
}

const KINDS: readonly TowerKind[] = ['slab', 'arch', 'setback', 'peak', 'round', 'arch', 'blade', 'slab', 'twin', 'round'];

/** One building, centred at its foot (x, y), `w` wide and `h` tall with its mast. */
export function paintTower(c: C2, R: Rig, x: number, y: number, w: number, h: number, o: TowerOptions = {}) {
  if (!(w > 0 && h > 0)) return;
  const seed = o.seed ?? Math.round(x * 7 + h),
    k = coat(R, mulberry32(seed * 4481 + 3)() < 0.36),
    far = clamp(o.far ?? 0.18),
    model = clamp(o.model ?? 0),
    lit = clamp(((o.model ?? 0) - 1) * 2),
    day = R.night < 0.45,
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
    const dx = clamp(w * 0.105, 2.9, 10),
      dy = clamp(w * 0.15, 3.6, 12.5),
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
      strong = 1 - 0.3 * far,
      sets = [new Path2D(), new Path2D(), new Path2D()];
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
          sets[run ? (one < 0.43 ? 1 : 2) : 0]!.rect(x0 + gap + j * dx, v, dx * 0.56, dy * 0.44);
        }
      j += spark() < 0.7 ? 1 : 2;
    }
    sets.forEach((p, i) => { c.fillStyle = css(glow, strong * [0.55, 0.78, 0.96][i]!); c.fill(p); });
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
    if (!day && far < 0.3 && wide > 20 && spark() < 0.62) {
      // A tube of light runs the height of the tower where two of its planes meet.
      const tone = spark() < 0.5 ? warm : cool, q = clamp(wide * 0.034, 1.2, 4), at = spark() < 0.6 ? s : lerp(x0, s, 0.1), from = top + w * (0.06 + 0.3 * spark());
      for (const [wider, a] of [[7, 0.1], [3.4, 0.2], [1, 1]] as const) {
        c.fillStyle = lgrad(c, 0, from, 0, 0, [[0, css(tone, a)], [0.6, css(tone, a * 0.8)], [1, css(tone, a * 0.3)]]);
        c.fillRect(at - (q * wider) / 2, from, q * wider, -from);
      }
      c.fillStyle = css(white, 0.75);
      c.fillRect(at - q * 0.18, from, q * 0.36, -from * 0.8);
    }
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

/** A tower of glass with its lights on, centred at its foot (x, y): a narrow bright face, lit floors and a glazed crown
 * under a mast. `uplight` lights it from the street in that colour. Stand it among the darker towers of `paintTower`. */
export function paintHighrise(
  c: C2,
  R: Rig,
  x: number,
  y: number,
  w: number,
  h: number,
  o: { seed?: number; far?: number; crown?: boolean; lantern?: boolean; uplight?: string } = {}
) {
  if (!(w > 0 && h > 0)) return;
  const k = coat(R, false),
    far = clamp(o.far ?? 0.18),
    rnd = mulberry32(o.seed ?? Math.round(x + 5 * h));
  const day = R.night < 0.45,
    fog = (col: string) => mixs(col, k.towerHaze, far);
  const shade = fog(k.towerSide),
    edge = fog(k.towerEdge),
    body = fog(k.tower);
  const lamp = fog(mixs(k.lampLight, k.cloudLit, 0.24)),
    glass = fog(day ? mixs(k.windowWarm, k.paper, 0.3) : k.slot);
  c.save();
  c.translate(x, y);
  const r = w / 2,
    shoulder = -h + Math.min(0.18 * h, w * 0.85),
    crown = o.crown ?? rnd() < 0.52;
  const foot = new Path2D();
  foot.moveTo(-r, 0);
  foot.lineTo(-r, shoulder + w * 0.43);
  if (crown) foot.bezierCurveTo(-r, shoulder, 0.1 * r, shoulder - 0.17 * w, 0.5 * r, shoulder);
  else {
    foot.lineTo(-0.81 * r, shoulder + 0.15 * w);
    foot.lineTo(r * 0.47, shoulder);
  }
  foot.lineTo(r, shoulder + w * 0.27);
  foot.lineTo(r, 0);
  foot.closePath();
  c.save();
  c.clip(foot);
  c.fillStyle = lgrad(c, -r, 0, r, 0, [
    [0, edge],
    [0.04, body],
    [0.26, shade],
    [0.57, body],
    [0.71, body],
    [0.72, edge],
    [0.75, shade],
    [0.9, body],
    [1, edge],
  ]);
  c.fillRect(-r, -h, w, h);
  const variant = Math.abs(o.seed ?? Math.round(x)) % 6;
  const pane = crown || variant === 3 ? glass : edge;
  c.fillStyle = lgrad(c, 0, shoulder, 0, 0, [
    [0, pane],
    [0.36, css(pane, 0.93)],
    [0.42, css(pane, 0.68)],
    [1, css(pane, 0.22)],
  ]);
  c.fillRect(0.46 * r, shoulder, 0.41 * r, h);
  c.fillStyle = css(k.paper, 0.34);
  c.fillRect(0.49 * r, shoulder, 0.042 * w, h);
  const n = Math.max(2, Math.floor(w / 13)),
    dy = Math.max(5, w * 0.136);
  const lit = rnd() * 0.38 + 0.43;
  const highlight = mixs(glass, k.paper, 0.37);
  // Panes of one tone and strength go down as one shape: a tower has hundreds.
  const dark = new Path2D(), seams = new Path2D(), panes = [lamp, highlight].map((tone) => ({ tone, at: [new Path2D(), new Path2D(), new Path2D()] }));
  for (let j = 0; j < n; j++) {
    const u = -r + (0.09 + (j * 0.58) / n) * w,
      { at } = panes[rnd() < 0.43 ? 0 : 1]!;
    for (let v = shoulder + w * 0.27; v < -3; v += dy) {
      const on = rnd() < lit;
      (on ? at[Math.floor(rnd() * 3)]! : dark).rect(u, v, (0.356 * w) / n, dy * (variant === 4 ? 0.52 : 0.31));
      if (j === 0) seams.rect(r * 0.51, v, r * 0.41, 0.65);
    }
  }
  c.fillStyle = css(shade, 0.7);
  c.fill(dark);
  for (const { tone, at } of panes) at.forEach((p, i) => { c.fillStyle = css(tone, 0.6 + 0.2 * i); c.fill(p); });
  c.fillStyle = css(shade, 0.28);
  c.fill(seams);
  // Some buildings catch a continuous reflection. Others break
  // into bands of light on the curved landings between floors.
  if (variant === 2 || variant === 3) {
    const x = variant === 2 ? -0.71 * r : -0.54 * r;
    c.fillStyle = lgrad(c, 0, shoulder, 0, 0, [
      [0, highlight],
      [0.3, glass],
      [0.87, css(edge, 0.13)],
    ]);
    c.fillRect(x, shoulder, w * 0.157, h);
    c.fillStyle = css(k.paper, 0.64);
    c.fillRect(x, shoulder, w * 0.034, h);
    c.fillStyle = shade;
    c.fillRect(x + w * 0.16, shoulder, w * 0.041, h);
  } else if (variant === 0 || variant === 5) {
    const line = new Path2D(), core = new Path2D(), glow = new Path2D();
    for (let z = shoulder + w * 0.49; z < -dy; z += dy * (variant === 0 ? 6 : 3)) {
      const h = dy * 0.92;
      band(c, 0, z, r, 0.63 * h, h, shade, body, edge);
      glow.rect(-r, z - h * 0.4, w * 0.92, h * 1.1);
      line.rect(-r, z, w * 0.88, h * 0.26);
      core.rect(-r * 0.92, z + h * 0.03, w * 0.8, h * 0.12);
    }
    c.fillStyle = css(highlight, 0.24);
    c.fill(glow);
    c.fillStyle = highlight;
    c.fill(line);
    c.fillStyle = css(k.paper, 0.6);
    c.fill(core);
  }
  c.fillStyle = lgrad(c, 0, -h, 0, 0, [
    [0, css(edge, 0)],
    [0.61, css(edge, 0)],
    [1, css(edge, 0.36)],
  ]);
  c.fillRect(-r, -h, w, h);
  if (o.uplight) {
    // Spill from the doors and a narrow reflection up the glass.
    c.fillStyle = lgrad(c, 0, -0.71 * h, 0, 0, [
      [0, css(o.uplight, 0)],
      [0.58, css(o.uplight, 0.22)],
      [0.88, css(o.uplight, 0.81)],
      [1, k.paper],
    ]);
    c.fillRect(-r, -0.71 * h, w, 0.71 * h);
    c.fillStyle = lgrad(c, 0, -h, 0, 0, [
      [0, css(k.paper, 0)],
      [0.28, css(k.paper, 0.83)],
      [0.72, css(k.paper, 0.37)],
      [1, k.paper],
    ]);
    c.fillRect(-r, -h, w * 0.086, h);
    c.fillRect(r * 0.31, -h, w * 0.044, h);
  }
  if (o.lantern) {
    // A glazed spine that tapers with the roof. A wide slot of
    // reflected sky beside it breaks up the grid of lit floors.
    const u = r * 0.18;
    c.beginPath();
    c.moveTo(-u, -h + w * 0.26);
    c.lineTo(u, shoulder + w * 0.24);
    c.lineTo(r * 0.34, 1);
    c.lineTo(-r * 0.52, 1);
    c.lineTo(-r * 0.39, shoulder + w * 0.31);
    c.closePath();
    c.fillStyle = lgrad(c, -r * 0.52, 0, r * 0.34, 0, [
      [0, shade],
      [0.12, edge],
      [0.23, k.paper],
      [0.29, glass],
      [0.73, edge],
      [0.81, glass],
      [1, shade],
    ]);
    c.fill();
    c.fillStyle = css(k.paper, 0.89);
    for (let v = shoulder + w * 0.32; v < 0; v += dy) c.fillRect(-r * 0.19, v, r * 0.24, dy * 0.62);
    pool(c, 0.09 * w, shoulder + w * 0.33, w * 0.77, w * 0.38, glass, 0.72);
    pool(c, -w * 0.13, 0, w * 0.79, h * 0.33, k.lampLight, 0.94);
  }
  c.restore();
  c.strokeStyle = css(edge, 0.7);
  c.lineWidth = Math.max(0.75, w * 0.012);
  c.stroke(foot);
  if (crown) {
    c.fillStyle = css(pane, 0.76);
    c.fillRect(w * 0.23, shoulder + w * 0.3, w * 0.112, Math.min(w * 1.6, h * 0.22));
    c.fillStyle = css(k.paper, 0.5);
    c.fillRect(w * 0.25, shoulder + w * 0.32, w * 0.05, Math.min(w * 1.5, h * 0.2));
    c.fillStyle = shade;
    c.fillRect(-0.12 * w, -h, 0.023 * w, h + shoulder + 0.05 * w);
    c.fillStyle = lamp;
    c.fill(ell(-0.1 * w, -h, 1.28, 1.28));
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
  /** Painted once the towers stand and before the houses and gardens along the front, e.g. the light of a town. */
  behind?: () => void;
}

/** What a lit building lays on the water in front of it: where it stands, how wide and tall, and its light. */
export interface Shine { x: number; w: number; h: number; tone: string }
/** The lights of a city in the water at its foot (y): under each one a broken column that opens and thins on its way here.
 * Give it what `paintSkyline` returns. */
export function paintShine(c: C2, y: number, shines: readonly Shine[], o: { seed?: number; alpha?: number; long?: number } = {}) {
  const rnd = mulberry32(o.seed ?? 91), alpha = o.alpha ?? 1, long = o.long ?? 0.8, steps = 5;
  // Strokes of one tone and strength go down as one shape.
  const inks = new Map<string, Path2D[]>();
  for (const { x, w, h, tone } of shines) {
    const paths = inks.get(tone) ?? Array.from({ length: steps }, () => new Path2D()), tall = h * long;
    inks.set(tone, paths);
    c.fillStyle = lgrad(c, 0, y, 0, y + tall * 0.7, [[0, css(tone, 0.34 * alpha)], [0.4, css(tone, 0.13 * alpha)], [1, css(tone, 0)]]);
    c.fillRect(x - w * 0.3, y, w * 0.6, tall * 0.7);
    for (let i = 0, n = 16 + tall * 0.24; i < n; i++) {
      const v = rnd() ** 1.25, at = y + v * tall, l = w * (0.24 + 0.6 * rnd()) * (0.8 + 0.7 * v), t = 0.8 + 2.4 * v * rnd(), u = x + w * (rnd() - 0.5) * (0.5 + 0.8 * v);
      const p = paths[Math.min(steps - 1, Math.floor((1 - v) * steps * (0.6 + 0.6 * rnd())))]!;
      p.moveTo(u - l / 2, at);
      p.quadraticCurveTo(u, at - t, u + l / 2, at);
      p.quadraticCurveTo(u, at + t, u - l / 2, at);
    }
  }
  for (const [tone, paths] of inks) paths.forEach((p, i) => { c.fillStyle = css(tone, (0.12 + (0.72 * i) / (steps - 1)) * alpha); c.fill(p); });
}

/** A city street seen across water or land. Towers stand in small groups with sky between them, low where the view
 * opens and tall at the sides, and every one takes its light from the opening. Returns the lights it would throw on water. */
export function paintSkyline(c: C2, R: Rig, o: SkylineOptions): Shine[] {
  const { from, to, y, height } = o, shines: Shine[] = [];
  if (!(to > from && height > 0)) return shines;
  const k = R.c,
    centre = o.centre ?? (from + to) / 2,
    gap = o.gap ?? (to - from) * 0.12,
    ranks = o.ranks ?? 3,
    seed = o.seed ?? 5,
    glow = o.glow ?? (R.night < 0.45 ? 0 : 0.8);
  const rise = (u: number) => smoothstep(gap * 0.28, gap * 0.5 + height * 1.06, Math.abs(u - centre));
  const lamps = mixs(k.windowWarm, k.lampLight, 0.5);
  const rows = [
    // far off: a carpet of small roofs that crosses the opening too
    { far: 0.8, w: [8, 17], h: [0.06, 0.3], low: 0.5, join: 0.5, space: 0.34, group: 6, glass: 0.4, set: 15 },
    { far: 0.5, w: [14, 30], h: [0.18, 0.62], low: 0.36, join: 0.4, space: 0.6, group: 4, glass: 0.56, set: 17 },
    { far: 0.22, w: [25, 47], h: [0.32, 0.84], low: 0.4, join: 0.32, space: 0.9, group: 3, glass: 0.6 },
    { far: 0.03, w: [42, 76], h: [0.46, 1.04], low: 0.42, join: 0.2, space: 1.3, group: 3, glass: 0.62 },
    { far: 0, w: [86, 128], h: [1.06, 1.36], low: 0, join: 0.16, space: 2.6, group: 2, glass: 0.5 },
  ].slice([3, 1, 0, 0][ranks - 1], ranks === 4 ? 5 : 4);
  const copies = new Stamps(densityOf(c));
  rows.forEach((row, n) => {
    const rnd = mulberry32(seed + 71 * n);
    let last: TowerKind | undefined,
      left = 2;
    const kindOf = (tall: number, w: number) => {
      let kind: TowerKind | undefined;
      if (tall > w * 2.2) do kind = KINDS[Math.floor(rnd() * KINDS.length)]!; while (kind === last);
      if (kind === 'setback' && row.far > 0 && row.far < 0.3 && rnd() < 0.3) kind = 'lantern';
      return (last = kind);
    };
    // Every other tower is glass with its lights on. The dark ones between them give those their shine.
    const build = (g: C2, u: number, foot: number, w: number, tall: number, seed: number, sun: 1 | -1) => {
      const kind = kindOf(tall, w), glass = rnd(), bright = rnd(), bay = rnd(), tone = rnd();
      const lit = glass < row.glass && tall > w * 2.4;
      if (lit) paintHighrise(g, R, u, foot, w, tall, { seed, far: row.far * 0.8, crown: bright < 0.6, lantern: glow > 0 && row.far < 0.4 && bay < 0.24, uplight: glow > 0 && tone < 0.3 ? (tone < 0.18 ? k.slot : k.lampLight) : undefined });
      else paintTower(g, R, u, foot, w, tall, {
        kind,
        seed,
        far: row.far * lerp(1, 0.86 + 0.28 * rnd(), 0.7),
        sun,
        glow: glow * lerp(0.4, 1, rnd()) * (row.far > 0.4 ? 1 : 0.7),
        model: glow && row.far > 0.1 && bright < 0.3 ? 0.4 + bright : 0,
        bay: glow && row.far < 0.7 && w > 14 && bay < (row.far < 0.1 ? 0.8 : 0.5) ? (tone < 0.66 ? 'cool' : 'warm') : undefined,
      });
      return lit ? (tone < 0.24 ? k.windowWarm : tone < 0.8 ? k.slot : k.metalLit) : bay < 0.4 && row.far < 0.1 ? (tone < 0.66 ? k.slot : k.windowWarm) : undefined;
    };
    // Far off a few towers stand for all of them: each copy sinks behind the street to a height of its own.
    const set = Array.from({ length: row.set ?? 0 }, (_, i) => {
      const at = i / (row.set! - 1), w = lerp(row.w[0]!, row.w[1]!, clamp(0.3 + 0.5 * at + 0.5 * (rnd() - 0.5))), tall = height * lerp(row.h[0]! * row.low, row.h[1]!, at);
      let tone: string | undefined;
      const seed0 = seed + 97 * i + n, sun = i % 2 ? 1 : -1;
      return { w, tall, tone: () => tone, i: copies.add(w * 1.7 + 8, tall * 1.03 + 8, w * 0.85 + 4, tall * 1.03 + 6, (g) => { tone = build(g, 0, 0, w, tall, seed0, sun); }) };
    });
    const marks: Mark[] = [], lit: { u: number; w: number; tall: number; one: number; tone: () => string | undefined }[] = [];
    for (let u = from + rnd() * 20; u < to; ) {
      const up = rise(u), size = rnd(), tall = height * lerp(row.h[0]!, row.h[1]!, size ** 1.35) * lerp(row.low * (size > 0.8 ? 1.5 : 1), 1, up);
      let w = lerp(row.w[0]!, row.w[1]!, rnd()) * lerp(0.72, 1, up);
      // Only the far ranks cross the opening, and the closest stands well clear of it.
      const clear = !row.far ? gap * 0.5 + height * 0.86 : row.far < 0.1 ? gap * 0.5 : row.far < 0.4 ? gap * 0.36 : 0;
      if (Math.abs(u - centre) >= clear) {
        const one = rnd();
        if (set.length) {
          const pick = set[Math.min(set.length - 1, set.findIndex((q) => q.tall >= tall) + Math.floor(3 * one))]!;
          w = pick.w;
          marks.push({ i: pick.i, x: u, y: y + pick.tall - tall });
          lit.push({ u, w, tall, one, tone: pick.tone });
        } else {
          const tone = build(c, u, y, w, tall, seed + Math.round(u * 3) + n, u < centre ? 1 : -1);
          lit.push({ u, w, tall, one, tone: () => tone });
        }
      } else left = 0;
      if (--left > 0) u += w * (1 - row.join * rnd());
      else {
        left = 1 + Math.floor(rnd() * row.group);
        u += w * (1 + row.space * rnd());
      }
    }
    if (marks.length) {
      c.save();
      c.beginPath();
      c.rect(from - height, y - 2 * height, to - from + 2 * height, 2 * height);
      c.clip();
      copies.put(c, marks);
      c.restore();
    }
    if (glow > 0) for (const { u, w, tall, one, tone } of lit) {
      const shine = tone();
      if (!shine) continue;
      pool(c, u, y, w * 0.9, tall * 0.2, one < 0.6 ? k.lampLight : k.slot, 0.6 * glow);
      if (row.far < 0.7) shines.push({ x: u, w: w * 0.8, h: tall, tone: shine });
    }
    if (n === rows.length - 1) return;
    // Air between one rank and the next, and the light of the streets standing in it, in patches. By night that air shines.
    const air = glow > 0 ? mixs(k.towerHaze, k.slot, 0.28) : k.towerHaze;
    c.fillStyle = lgrad(c, 0, y - height * 0.3, 0, y, [
      [0, css(air, 0)],
      [1, css(air, 0.12 + 0.34 * row.far + 0.08 * glow)],
    ]);
    c.fillRect(from, y - height * 0.3, to - from, height * 0.3);
    if (glow > 0 && row.far > 0.1) {
      for (let u = from; u < to; u += height * (0.06 + 0.24 * rnd())) {
        // Where the view opens the light lies low along the water.
        const open = lerp(0.3, 1, rise(u)),
          wide = height * (0.12 + 0.24 * rnd());
        pool(c, u, y - height * 0.01, wide, wide * (0.5 + 0.6 * rnd()) * open, lamps, glow * (0.6 + 0.6 * rnd()) * lerp(0.75, 1, row.far));
      }
      // Here and there a shaft of light stands over the roofs.
      const beam = mulberry32(seed + 1301 + n);
      for (let u = from; u < to; u += height * (0.2 + 0.5 * beam())) pool(c, u, y, height * (0.016 + 0.03 * beam()), height * (0.3 + 0.5 * beam()), beam() < 0.5 ? k.slot : k.lampLight, 0.34 * glow);
    }
  });
  copies.done();
  o.behind?.();
  // The waterfront: low houses under wide slabs, a garden on each roof, and trees between them, so no tower stands bare
  // on the line. The street is one painting, each of its tones laid once.
  const rnd = mulberry32(seed + 977),
    spark = mulberry32(seed + 1201),
    night = glow > 0,
    green = mixs(mixs(k.plant, k.towerSide, night ? 0.5 : 0.34), k.towerHaze, night ? 0.08 : 0.3),
    glass = { warm: new Path2D(), cool: new Path2D(), hot: new Path2D(), dark: new Path2D() },
    walls = new Path2D(), slabs = new Path2D(), coves = new Path2D(), bars = new Path2D(), leaves = new Path2D(), tips = new Path2D(), dots = new Path2D();
  const bush = (u: number, v: number, s: number) => {
    leaves.moveTo(u + s, v);
    leaves.arc(u, v, s, 0, Math.PI * 2);
    const t = s * (0.4 + 0.24 * rnd());
    tips.moveTo(u + s * 0.2 + t, v - s * 0.42);
    tips.arc(u + s * 0.2, v - s * 0.42, t, 0, Math.PI * 2);
  };
  for (let u = from; u < to; ) {
    const open = rise(u);
    if (rnd() < 0.62) {
      const wide = height * (0.08 + 0.17 * rnd()) * lerp(0.7, 1, open), dy = height * lerp(0.014, 0.022, open) * (0.86 + 0.3 * rnd());
      let a = u, b = u + wide;
      if (night) pool(c, u + wide / 2, y - dy, wide * 0.9, dy * 3.6, lamps, 0.6 * glow);
      for (let i = 0, n = 1 + Math.floor(lerp(1.6, 4.8, open) * rnd()); i < n; i++) {
        const foot = y - i * dy, top = foot - dy, warm = spark() < lerp(0.94, 0.7, open);
        walls.rect(a, top, b - a, dy);
        for (let v = a + dy * 0.2; v < b - dy * 0.5; ) {
          const pane = Math.min(dy * (0.36 + 0.8 * rnd()), b - dy * 0.2 - v), is = spark();
          (is < 0.3 ? glass.dark : is < 0.46 ? glass.hot : warm ? glass.warm : glass.cool).rect(v, top + dy * 0.2, pane, dy * 0.8);
          v += pane + dy * (0.08 + 0.1 * rnd());
          bars.rect(v - dy * 0.1, top + dy * 0.2, dy * 0.07, dy * 0.8);
        }
        slabs.rect(a - dy * 0.3, top - dy * 0.1, b - a + dy * 0.6, dy * 0.26);
        coves.rect(a, top + dy * 0.16, b - a, dy * 0.11);
        // Each floor stands back from the one below, more on one side.
        const in0 = (b - a) * 0.24 * rnd(), in1 = (b - a) * 0.24 * rnd();
        if (i === n - 1 || rnd() < 0.6) {
          const at = i === n - 1 ? a + in0 * 0.5 : b - in1, end = i === n - 1 ? b - in1 * 0.5 : b;
          if (end > at) leaves.rect(at, top - dy * 0.36, end - at, dy * 0.3);
          for (let v = at; v < end; ) { const s = dy * (0.2 + 0.46 * rnd() ** 2.2); bush(v, top - dy * 0.22 - s * 0.5, s); v += s * (0.7 + 0.9 * rnd()); }
        }
        a += in0; b -= in1;
      }
      u += wide * (1.04 + 0.3 * rnd());
    } else {
      // Tree tops of every size under one low arch.
      const wide = height * (0.04 + 0.1 * rnd()), tall = height * (0.014 + 0.018 * rnd()) * lerp(0.62, 1, open);
      for (let v = 0; v < wide; v += tall * (0.3 + 0.6 * rnd())) {
        const s = tall * (0.34 + 0.6 * rnd()), up = tall * (0.5 + 1.5 * Math.sin((v / wide) * Math.PI) * (0.6 + 0.4 * rnd()));
        bush(u + v, y - up, s);
        leaves.rect(u + v - s * 0.7, y - up, s * 1.4, up);
      }
      for (let i = 0; i < 3; i++) dots.rect(u + wide * spark(), y - tall * (0.2 + 0.9 * spark()), 1.8, 1.8);
      u += wide * (0.8 + 0.5 * rnd());
    }
  }
  const sky = mixs(k.skyMid, k.paper, 0.46);
  for (const [p, tone] of [
    [walls, mixs(k.tower, k.towerSide, 0.4)],
    [glass.dark, mixs(k.towerSide, k.towerEdge, 0.3)],
    [glass.warm, night ? k.windowWarm : sky],
    [glass.cool, night ? mixs(k.slot, k.tower, 0.24) : mixs(sky, k.tower, 0.2)],
    [glass.hot, night ? mixs(k.lampLight, k.paper, 0.4) : k.paper],
    [bars, mixs(k.towerSide, k.tower, 0.3)],
    [slabs, mixs(mixs(k.tower, k.towerEdge, 0.62), k.paper, night ? 0.24 : 0.5)],
    [coves, night ? k.lampLight : mixs(k.tower, k.towerEdge, 0.4)],
    [leaves, green],
    [tips, mixs(green, night ? k.plantLit : k.skyLow, 0.3)],
    ...(night ? [[dots, k.lampLight] as const] : []),
  ] as const) {
    c.fillStyle = tone;
    c.fill(p);
  }
  return shines;
}
