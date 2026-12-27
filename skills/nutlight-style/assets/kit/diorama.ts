// A model can be as simple as one painting. The guide marks in that
// painting are also the camera targets, moving lights and places to touch.
import { clamp, mulberry32 } from '../engine/util';
import { smooth, type Art, type Pt } from './art';
import { css, mixs } from './color';
import { band, pool, relief, strip, type C2 } from './finish';
import { paintPlatform } from './instruments';
import type { Rig } from './light';
import { Path } from './motion';
import { bakeAt, ell, lgrad } from './props';
import { Garden, paintLake, planting } from './nature';
import type { Stage, SpriteOpts, DrawOpts } from './stage';
import { densityOf } from './stamps';
import { paintHighrise, paintTower } from './towers';
import { paintTerrace } from './vista';

/** A path supplied in picture coordinates, at road level. The top is
 * foreshortened across curves and straights alike. The path stays usable
 * for the traffic. Set height to zero for a road at ground level. */
export function paintViaduct(
  c: C2,
  R: Rig,
  path: Path,
  width: number,
  o: {
    pitch?: number;
    height?: number;
    piers?: number;
    edge?: string;
    pavement?: string;
  } = {}
) {
  if (!(width > 0 && path.len > 0)) return;
  const k = R.c,
    h = Math.max(0, o.height ?? width * 1.25),
    pitch = clamp(o.pitch ?? 0.33, 0.04, 1);
  const count = Math.max(0, o.piers ?? Math.ceil(path.len / (2.4 * width)));
  const edge = o.edge ?? k.windowWarm,
    light = mixs(edge, k.paper, 0.54);
  const deck = new Path2D();
  for (let i = 0; i < path.pts.length; i++) {
    const p = path.pts[i]!;
    if (i) deck.lineTo(p.x, p.y / pitch);
    else deck.moveTo(p.x, p.y / pitch);
  }
  const stroke = (d: number, w: number, col: string) => {
    c.save();
    c.translate(0, d);
    c.scale(1, pitch);
    c.lineWidth = w * width;
    c.strokeStyle = col;
    c.stroke(deck);
    c.restore();
  };
  c.save();
  c.lineJoin = 'round';
  if (h > 0) {
    stroke(h, 1.17, css(R.hex.shadow, 0.36));
    const r = width * 0.23;
    for (let i = 0; i < count; i++) {
      const { x, y } = path.atU((i + 0.5) / count);
      pool(c, x, y + h, 2.7 * r, r, R.hex.shadow, 0.74);
      c.fillStyle = lgrad(c, x - r, 0, x + r, 0, [
        [0, k.metalLit],
        [0.36, k.deckLit],
        [0.57, k.towerSide],
        [1, k.metalLit],
      ]);
      c.fillRect(x - r, y, r * 2, h);
      c.fillStyle = k.towerSide;
      c.beginPath();
      c.moveTo(x - 2 * r, y);
      c.lineTo(x + 2 * r, y);
      c.lineTo(x + r, y + 0.34 * h);
      c.lineTo(x - r, y + 0.34 * h);
      c.fill();
    }
    const th = Math.min(h, width * 0.23);
    stroke(th, 1, k.towerSide);
    stroke(0.48 * th, 1, k.deck);
    stroke(0.19 * th, 1, k.metalLit);
  }
  stroke(0, 1.53, css(edge, 0.31));
  stroke(0, 1.19, edge);
  stroke(0, 0.99, light);
  stroke(0, 0.75, o.pavement ?? k.deck);
  c.setLineDash([width * 0.44, width * 0.31]);
  stroke(0, 0.037, css(k.paper, 0.93));
  c.restore();
}

/** A low hall, greenhouse or observatory centred at its foot. The roof
 * has one set of radial ribs, continued as mullions down the wall. */
export function paintCupola(
  c: C2,
  R: Rig,
  r: number,
  height: number,
  o: { panes?: number; pitch?: number; glass?: string; trim?: string } = {}
) {
  if (!(r > 0 && height > 0)) return;
  const k = R.c,
    d = Math.min(r * clamp(o.pitch ?? 0.21, 0.025, 1), height * 0.34);
  const glass = o.glass ?? k.towerSide,
    trim = o.trim ?? k.metalLit;
  const light = mixs(k.slot, k.paper, 0.32),
    n = Math.max(3, Math.round(o.panes ?? 9));
  const h = Math.min(r * 1.1, (height - d) * 0.81),
    shoulder = h - height;
  c.save();
  band(c, 0, -d * 1.26, r * 1.12, d, 0.26 * d, k.deckLit, k.tower, trim);
  const cap = new Path2D();
  cap.ellipse(0, shoulder, r, h, 0, Math.PI, Math.PI * 2);
  cap.ellipse(0, shoulder, r, d, 0, 0, Math.PI);
  cap.closePath();
  const base = lgrad(c, -r, 0, r, 0, [
    [0, trim],
    [0.06, glass],
    [0.18, k.deckLit],
    [0.25, k.deck],
    [0.38, glass],
    [0.73, k.tower],
    [0.84, k.towerSide],
    [0.98, trim],
    [1, glass],
  ]);
  band(c, 0, shoulder, r, d, -shoulder - d, base, glass, trim);
  c.fillStyle = base;
  c.fill(cap);
  c.save();
  c.clip(cap);
  pool(c, 0.19 * r, shoulder - 0.87 * h, 0.96 * r, h, light, 0.52);
  for (let j = 0; j < n; j++) {
    const x = r * Math.cos((Math.PI * (j + 0.35)) / n);
    const path = new Path2D();
    path.moveTo(0, -height);
    path.bezierCurveTo(x * 0.69, -height, x, shoulder - 0.56 * h, x, shoulder + d);
    c.strokeStyle = j === 2 || j === n - 1 ? light : css(k.deckLit, 0.72);
    c.lineWidth = r * (j === 2 ? 0.09 : 0.018);
    c.stroke(path);
  }
  c.restore();
  for (let j = 0; j <= n; j++) {
    const a = (Math.PI * j) / n,
      x = r * Math.cos(a),
      y = shoulder + d * Math.sin(a);
    c.fillStyle = css(trim, 0.77);
    c.fillRect(x - r * 0.019, y, r * 0.038, -shoulder - d);
    c.beginPath();
    c.moveTo(0, -height);
    c.bezierCurveTo(x * 0.67, -height, x, shoulder - 0.48 * h, x, y);
    c.lineWidth = r * 0.052;
    c.strokeStyle = css(R.hex.shadow, 0.69);
    c.stroke();
    if (j === n) break;
    const u = r * Math.cos(a + Math.PI / n),
      w = x - u;
    const v = shoulder + d * Math.sin(a + (0.5 * Math.PI) / n);
    strip(
      c,
      u + 0.27 * w,
      v + 0.16 * (-shoulder - d),
      w * 0.46,
      (-shoulder - d) * (j === 3 ? 0.81 : 0.39),
      j % 3 === 0 ? k.windowWarm : light,
      k.paper,
      j % 5 === 2 ? 0.48 : 0.94
    );
  }
  c.lineWidth = 0.034 * r;
  c.strokeStyle = trim;
  c.stroke(cap);
  c.restore();
}

/** Spaced by distance down a path in the painting. Put the feet on
 * the bank of a river, a terrace, or either side of a road. */
export function paintPromenade(
  c: C2,
  R: Rig,
  path: Path,
  size: number,
  o: { seed?: number; count?: number; lamps?: number; lit?: string; garden?: Garden } = {}
) {
  if (!(size > 0 && path.len > 0)) return;
  const k = R.c,
    rnd = mulberry32(o.seed ?? 11);
  const count = Math.max(0, Math.round(o.count ?? path.len / (size * 0.69)));
  const lamps = o.lamps ?? 6,
    garden = o.garden ?? new Garden(densityOf(c), R);
  const at = Array.from({ length: count }, (_, i) => ({
    ...path.atU((i + 0.17 + 0.66 * rnd()) / count),
    h: size * (0.64 + 0.62 * rnd()),
    lamp: lamps > 0 && i % lamps === Math.floor(lamps * 0.5),
    kind: Math.floor(28 * rnd()),
  }));
  for (const { x, y, h } of at) pool(c, x, y, h * 0.67, h * 0.166, R.hex.shadow, 0.67);
  for (const { x, y, h, lamp, kind } of at) {
    if (!lamp) {
      const tone = planting(R, (kind % 4) / 3);
      garden.tree(x, y, h * 0.35, kind, { base: tone.base, lit: o.lit ?? tone.lit });
      continue;
    }
    // What stands behind the lamp first.
    garden.set(c);
    c.fillStyle = k.struct;
    c.fillRect(x - 0.031 * h, y - 0.81 * h, 0.062 * h, 0.81 * h);
    pool(c, x, y - 0.85 * h, 0.56 * h, 0.56 * h, k.lampLight, 0.83);
    c.fillStyle = k.lampLight;
    c.fill(ell(x, y - 0.85 * h, 0.076 * h, 0.093 * h));
    c.fillStyle = k.paper;
    c.fill(ell(x, y - 0.87 * h, 0.05 * h, 0.062 * h));
  }
  garden.set(c);
  if (!o.garden) garden.done();
}

/** One planted city block, centred at the foot. Useful on a distant
 * skyline, an island or a model. The returned point is the tall mast. */
export function paintDistrict(
  c: C2,
  R: Rig,
  w: number,
  h: number,
  o: {
    count?: number;
    seed?: number;
    centre?: number;
    pitch?: number;
    far?: number;
    garden?: Garden;
  } = {}
): Pt {
  if (!(w > 0 && h > 0)) return [0, 0];
  const garden = o.garden ?? new Garden(densityOf(c), R);
  const k = R.c,
    seed = o.seed ?? 27,
    rnd = mulberry32(seed),
    n = Math.max(1, Math.round(o.count ?? 7));
  const r = w * 0.5,
    d = Math.min(r * clamp(o.pitch ?? 0.24, 0.03, 1), h * 0.29),
    slab = Math.min(d * 0.39, 10);
  const centre = r * clamp(o.centre ?? 0, -0.74, 0.74);
  const bw = w / (n + 1),
    base = -d * 0.94 - slab;
  c.save();
  pool(c, 0, base + 0.75 * d, 1.25 * r, d * 2.46, k.lampLight, 0.55);
  band(c, 0, base, r, d, slab, k.deckLit, k.plant, k.lampLight);
  pool(c, centre, base, r * 0.85, d, k.lampLight, 0.54);
  // In a lit model most of the towers are glass, bright from the street up. The dark ones between them set those off.
  const glass = {
    ...R,
    c: {
      ...k,
      tower: mixs(k.tower, k.slot, 0.42),
      towerEdge: mixs(k.slot, k.paper, 0.72),
      towerHaze: mixs(k.metalLit, k.paper, 0.31),
      towerSide: mixs(k.towerSide, k.deckLit, 0.3),
      slot: mixs(k.slot, k.paper, 0.24),
    },
  };
  pool(c, centre, base - 0.37 * h, r * 0.67, 0.79 * h, k.slot, 0.35);
  const far = o.far ?? 0.13;
  for (let j = 0; j < n; j++) {
    const x = ((2 * j + 1) / n - 1) * r + (rnd() - 0.5) * 0.4 * bw;
    const bw1 = bw * (0.73 + rnd() * 0.58);
    if (Math.abs(x - centre) < bw * 0.86) continue;
    // A narrow spire rises above its neighbours.
    const height = Math.min(h, 1.33 * w) * (0.39 + 0.49 * rnd());
    if ((j + seed) % 8 === 1) {
      c.save();
      c.translate(x, base);
      paintTerrace(c, R, bw1 * 0.44, height * 0.71, { floors: 3, seed: j + seed, pitch: 0.19, garden });
      c.restore();
    } else if (j % 3 === 1)
      paintTower(c, R, x, base, bw1, height, { seed: seed + j * 5, far, sun: x < centre ? 1 : -1, model: 0.3, bay: 'cool', glow: 1 });
    else paintHighrise(c, glass, x, base, bw1, height, { seed: seed + j * 5, far, uplight: j % 2 ? k.lampLight : k.slot });
  }
  // One landmark, told from the rest by its height and the light up its side.
  const tower = Math.min(w * 0.32, bw * 1.26, h * 0.33);
  if (seed % 3)
    paintHighrise(c, glass, centre, base, tower, h, { far: far * 0.35, crown: true, seed: 6 * seed + 2, lantern: seed % 4 !== 0, uplight: seed % 3 === 1 ? k.lampLight : k.slot });
  else paintTower(c, R, centre, base, tower, h, { kind: 'peak', seed: 6 * seed, far: far * 0.35, model: 0.5, bay: 'cool', glow: 1 });
  for (let i = 0; i < 1.84 * n; i++) {
    const x = (1.79 * rnd() - 0.89) * r;
    const hue = i % 4 ? k.lampLight : k.paper;
    pool(c, x, base - 0.12 * d, 0.24 * bw, 0.36 * h, hue, 0.23);
    pool(c, x, base + 0.126 * d, 0.39 * bw, 0.06 * h, hue, 0.8);
    c.fillStyle = hue;
    c.fill(ell(x, base, 0.066 * bw, 0.11 * d));
  }
  pool(c, centre, base, tower * 1.39, 0.16 * h, k.lampLight, 0.85);
  const mast = seed % 3 ? centre - 0.1 * tower : centre;
  pool(c, mast, base - h, 6, 6, k.paper, 0.72);
  for (let i = 0; i < 1.42 * n + 5; i++) {
    const q = rnd() * Math.PI,
      x = r * 0.91 * Math.cos(q),
      y = base + Math.sin(q) * d * 0.73;
    const height = d * (0.43 + 0.52 * rnd());
    const kind = Math.floor(28 * rnd());
    garden.tree(x, y, height * (0.42 + 0.26 * rnd()), kind, planting(R, (kind % 4) / 3));
  }
  garden.set(c);
  if (!o.garden) garden.done();
  c.restore();
  return [mast, base - h];
}

/** Coordinates on the disc in radii, from -1 to 1. Right, toward
 * the viewer, and optionally height above the model in drawing units. */
export type Site = readonly [number, number, number?];
export interface DioramaOptions {
  rx?: number;
  ry?: number;
  thickness?: number;
  seed?: number;
  light?: string;
  res?: number;
  /** Depth below the stand to paint its reflection on the floor, in pixels. */
  reflection?: number;
  /** Extra space above the far lip for tall items. */
  headroom?: number;
  /** Paint the floor inside the lip. Default water. */
  ground?: (c: C2, model: Diorama) => void;
  /** All scenery, from back to front. Default a miniature city.
   * Use model.local for the base of a tree, monument, instrument... */
  place?: (c: C2, model: Diorama) => void;
}

// Two equal ellipses. One bounds the opening, the other the lower
// floor. The local unit disc stays in their intersection.
const wellX = 0.911,
  wellY = 0.868,
  drop = 0.311;
export class Diorama {
  readonly art: Art;
  readonly rx: number;
  readonly ry: number;
  readonly thickness: number;
  /** Named drawing points in the same coordinates as the painter. */
  readonly marks = new Map<string, Pt>();
  constructor(R: Rig, o: DioramaOptions = {}) {
    const k = R.c,
      rx = (this.rx = o.rx ?? 580),
      ry = (this.ry = o.ry ?? 148);
    const th = (this.thickness = o.thickness ?? rx * 0.21);
    const seed = o.seed ?? 47,
      top = ry + (o.headroom ?? rx * 0.48),
      reflection = Math.max(0, o.reflection ?? 0),
      light = o.light ?? k.slot;
    if (!(rx > 0 && ry > 0 && th >= 0 && top >= ry && Number.isFinite(rx + top + th + reflection)))
      throw Error('Give the display table positive radii and non-negative thickness and headroom');
    this.art = bakeAt(
      2 * rx + 16,
      top + ry + th + 12 + reflection,
      rx + 8,
      top + 5,
      (c) => {
        const a = wellX * rx,
          b = wellY * ry;
        c.save();
        if (th > 0) {
          if (reflection) {
            // The stand is a cylinder. Each column of reflected light
            // begins at a different height on its elliptical footprint.
            const rx1 = rx * 0.86,
              ry1 = ry * 0.85;
            c.save();
            pool(c, 0, th + ry * 0.38, rx, ry * 0.79, R.hex.shadow, 0.94);
            const apron = (a: number, b: number, color: string, power: number) => {
              const path = new Path2D();
              const x = rx1 * Math.cos(a),
                x1 = rx1 * Math.cos(b);
              path.ellipse(0, th, rx1, ry1, 0, a, b);
              path.lineTo(x1, th + ry + reflection);
              path.lineTo(x, th + ry + reflection);
              path.closePath();
              const y = th + ry1 * Math.sin((a + b) * 0.5);
              c.fillStyle = lgrad(c, 0, y - ry1 * 0.23, 0, th + ry + reflection, [
                [0, css(color, power)],
                [0.34, css(color, 0.85 * power)],
                [1, css(color, 0)],
              ]);
              c.fill(path);
            };
            apron(0, Math.PI, k.towerSide, 0.72);
            for (let j = 0; j < 13; j++) apron(j * 0.24, (j + 0.91) * 0.24, j % 3 ? k.deck : k.metalLit, 0.42);
            for (const [a, b] of [
              [0.07, 0.91],
              [1.43, 1.72],
              [2.23, 3.07],
            ]) {
              apron(a, b, light, 0.31);
              apron(a + 0.03, a + 0.104, k.paper, 0.24);
              const m = (a + b) * 0.5;
              pool(c, rx1 * Math.cos(m), th + ry1 * Math.sin(m), rx * 0.24, ry * 0.37, light, 0.495);
            }
            c.restore();
          }
          // A smaller foot set back beneath the polished drum.
          band(c, 0, th * 0.78, rx * 0.86, ry * 0.85, 0.22 * th, k.structDeep, k.metal, k.metalLit);
          c.lineCap = 'round';
          c.lineWidth = th * 0.059;
          c.strokeStyle = light;
          for (const a of [0.56, 1.43, Math.PI - 0.85]) {
            c.beginPath();
            c.ellipse(0, 0.956 * th, rx * 0.86, ry * 0.85, 0, a, a + 0.29);
            c.stroke();
          }
        }
        paintPlatform(c, R, rx, ry, 0.727 * th, { ticks: 0, band: 0, polish: 0.82, chrome: 0.514 });
        if (th > 0)
          for (const start of [0.044, Math.PI - 0.78]) {
            c.save();
            c.beginPath();
            c.ellipse(0, 0, rx, ry, 0, start, start + 0.736);
            c.ellipse(0, th * 0.131, rx, ry, 0, start + 0.736, start, true);
            c.closePath();
            c.fillStyle = light;
            c.fill();
            c.restore();
          }
        // Sky and window reflections on the broad bevel.
        c.save();
        c.clip(ell(0, 0, rx, ry));
        c.fillStyle = lgrad(c, -rx, 0, rx, 0, [
          [0, css(k.metalLit, 0.38)],
          [0.12, css(k.tower, 0.75)],
          [0.17, css(k.deckLit, 0.71)],
          [0.185, css(k.lampLight, 0.92)],
          [0.2, css(k.paper, 0.53)],
          [0.234, css(k.tower, 0.61)],
          [0.41, css(k.deck, 0.87)],
          [0.616, css(k.deckLit, 0.83)],
          [0.89, css(k.deck, 0.84)],
          [1, css(k.metalLit, 0.78)],
        ]);
        c.fillRect(-rx, -ry, 2 * rx, ry * 2);
        c.restore();
        c.fillStyle = lgrad(c, -a, 0, a, 0, [
          [0, k.metalLit],
          [0.12, k.tower],
          [0.24, k.deck],
          [0.43, k.hubBg],
          [0.77, k.metal],
          [0.92, k.tower],
          [1, k.deckLit],
        ]);
        const well = ell(0, 0, a, b);
        c.fill(well);
        c.save();
        c.clip(well);
        c.lineWidth = rx * 0.011;
        c.strokeStyle = light;
        c.beginPath();
        c.ellipse(0, 0.196 * ry, a, b, 0, 0, Math.PI * 2);
        c.stroke();
        c.save();
        c.clip(ell(0, ry * drop, a, b));
        if (o.ground) o.ground(c, this);
        else {
          c.translate(-a, -b);
          paintLake(c, 2 * a, 2 * b, R, { seed, sun: null, base: mixs(k.tower, k.waterLit, 0.68), lit: k.slot });
          const random = mulberry32(seed);
          pool(c, a * 1.23, b * 0.93, a * 1.32, b * 1.74, k.slot, 0.56);
          const bars = [k.slot, k.paper, k.sun].map((col) => ({ col, at: [0, 1, 2, 3].map(() => new Path2D()) }));
          for (let i = 0; i < 134; i++) {
            const x = random() * 2 * a,
              y = random() * b * 0.8;
            const { col, at } = bars[i % 5 === 0 ? 0 : i % 3 ? 1 : 2]!;
            pool(c, x, y + 0.84 * b, 3 + random() * 7, b * 1.11, col, 0.48);
            for (let j = 0; j < 24; j++) {
              const u = random();
              at[Math.floor(4 * u)]!.rect(x + 7 * random(), y + 2 * b * u, 2 + 11 * random(), 0.5 + 2 * u);
            }
          }
          for (const { col, at } of bars)
            at.forEach((p, j) => {
              c.fillStyle = css(col, 0.72 - 0.2 * j);
              c.fill(p);
            });
        }
        c.restore();
        c.restore();
        // Towers may project above the far edge. Stop at the near lip.
        c.beginPath();
        c.ellipse(0, 0, a, b, 0, 0, Math.PI);
        c.lineTo(-a, -top);
        c.lineTo(a, -top);
        c.closePath();
        c.clip();
        if (o.place) o.place(c, this);
        else this.city(c, R, seed);
        c.restore();
        c.lineWidth = rx * 0.004;
        c.strokeStyle = mixs(light, k.paper, 0.47);
        c.beginPath();
        c.ellipse(0, 0, a, b, 0, 0, Math.PI);
        c.stroke();
      },
      { res: o.res ?? 1 }
    );
  }
  local([u, v, h = 0]: Site): Pt {
    return [u * 0.85 * this.rx, (v * 0.692 + drop / 2) * this.ry - h];
  }
  /** Follow a site or a named landmark while moving or scaling the table. */
  point(x: number, y: number, site: Site | string, scale = 1): Pt {
    const mark = typeof site === 'string' ? this.marks.get(site) : this.local(site);
    if (!mark) throw Error('No such landmark on the model: ' + site);
    const [u, v] = mark;
    return [x + scale * u, y + scale * v];
  }
  /** A palm on the far edge of the table. u from -1 to +1. */
  rim(x: number, y: number, u: number, front = false, scale = 1): Pt {
    const v = clamp(u, -1, 1);
    return [x + scale * this.rx * v, y + (front ? 1 : -1) * scale * this.ry * Math.sqrt(1 - v * v)];
  }
  draw(st: Stage, x: number, y: number, o: DrawOpts & Pick<SpriteOpts, 'scale' | 'sources' | 'blur' | 'tint'> = {}) {
    st.sprite(this.art, x, y, o);
  }
  private city(c: C2, R: Rig, seed: number) {
    const k = R.c,
      s = this.rx / 580;
    c.save();
    c.scale(s, s);
    const garden = new Garden(densityOf(c), R);
    const local = ([u, v, h = 0]: Site): Pt => {
      const [x, y] = this.local([u, v, h * s]);
      return [x / s, y / s];
    };
    const block = (name: string, x: number, y: number, w: number, h: number, n: number, q: number) => {
      c.save();
      const [u, v] = local([x, y]);
      c.translate(u, v);
      const mast = paintDistrict(c, R, w, h, { count: n, seed: seed + q, garden });
      this.marks.set(name, [(u + mast[0]) * s, (v + mast[1]) * s]);
      c.restore();
    };
    const row = (pts: Pt[], height = 0) =>
      Path.through(
        pts.map(([u, v]) => {
          const [x, y] = local([u, v, height]);
          return { x, y };
        })
      );
    const road = (pts: Pt[], width: number, height: number) => {
      paintViaduct(c, R, row(pts, height), width, {
        pitch: 0.39,
        height,
        pavement: mixs(k.deck, k.deckLit, 0.32),
      });
    };
    const line = (pts: Pt[], size: number, q: number) => {
      paintPromenade(c, R, row(pts), size, { seed: seed + q, lamps: (q % 7) + 4, garden });
    };
    // Link the blocks with a foreshortened garden. Follow the same
    // map coordinates as the road and the tops of the walls.
    const park = (contour: Pt[]) => {
      const footprint = smooth(
        contour.map(([u, v]) => local([u, v])),
        true,
        0.54
      );
      c.save();
      c.lineJoin = 'round';
      for (const [w, col] of [
        [17, k.tower],
        [12, k.metalLit],
        [9, k.lampLight],
        [6, k.paper],
      ] as const) {
        c.lineWidth = w;
        c.strokeStyle = col;
        c.stroke(footprint);
      }
      relief(c, R, footprint, [-580, -this.ry / s, 1160, (2 * this.ry) / s], mixs(k.leafTealLit, k.plantLit, 0.72), {
        edge: 4,
        lit: k.fieldLit,
        detail: () => {
          const rnd = mulberry32(seed);
          for (let i = 0; i < 103; i++)
            pool(
              c,
              (rnd() * 2 - 1) * 580,
              ((rnd() * 2 - 1) * this.ry) / s,
              12 + 58 * rnd(),
              16,
              i % 3 ? k.lampLight : k.leafMid,
              0.78
            );
        },
      });
      c.restore();
    };
    c.save();
    c.clip(ell(0, (this.ry * drop) / s, 580 * wellX, (this.ry * wellY) / s));
    park([
      [-1.2, -1.3],
      [0.1, -0.9],
      [0.12, -0.36],
      [-0.29, -0.19],
      [-0.07, 0.33],
      [-0.3, 0.64],
      [0.24, 1.21],
      [-1.31, 1.4],
    ]);
    park([
      [0.33, -0.69],
      [1.36, -1.2],
      [1.4, 0.98],
      [0.49, 0.45],
      [0.38, 0.26],
      [0.456, 0.06],
      [0.29, -0.24],
    ]);
    c.restore();
    line(
      [
        [-0.93, -0.21],
        [-0.77, -0.46],
        [-0.29, -0.57],
        [0.08, -0.52],
      ],
      38,
      52
    );
    line(
      [
        [0.34, -0.43],
        [0.62, -0.46],
        [0.78, -0.36],
        [0.91, -0.14],
        [0.98, 0.06],
      ],
      39,
      29
    );
    block('north', -0.083, -0.26, 169, 122, 5, 3);
    block('bay', 0.517, -0.19, 161, 182, 4, 4);
    block('west', -0.59, 0.09, 244, 157, 7, 5);
    road(
      [
        [-1.18, 0.25],
        [-0.71, 0.14],
        [-0.601, 0.02],
        [-0.356, -0.11],
        [-0.18, -0.39],
        [0.34, -0.43],
        [0.65, -0.23],
        [1.18, -0.118],
      ],
      24,
      17
    );
    block('spire', -0.24, 0.084, 152, 229, 4, 6);
    block('east', 0.65, 0.077, 166, 157, 3, 7);
    block('port', -0.774, 0.468, 164, 118, 4, 31);
    road(
      [
        [-0.46, 0.19],
        [-0.313, 0.213],
        [-0.176, 0.11],
        [-0.146, 0.28],
        [-0.26, 0.507],
        [-0.363, 0.789],
      ],
      13,
      0
    );
    line(
      [
        [-0.224, 0.167],
        [-0.28, 0.286],
        [-0.268, 0.389],
        [-0.362, 0.51],
      ],
      31,
      21
    );
    line(
      [
        [-0.169, 0.26],
        [-0.138, 0.385],
        [-0.243, 0.569],
        [-0.196, 0.746],
        [0.085, 1.17],
      ],
      42,
      27
    );
    // Both routes continue under the lip. Keep their centre-lines
    // clear of the blocks, with a little extra room for the shoulders.
    road(
      [
        [1.19, -0.12],
        [0.85, -0.18],
        [0.451, -0.19],
        [0.318, 0.025],
        [0.344, 0.255],
        [0.557, 0.433],
        [0.864, 0.806],
        [1.03, 1.22],
      ],
      27,
      6
    );
    road(
      [
        [-1.22, 0.34],
        [-0.754, 0.286],
        [-0.536, 0.278],
        [-0.386, 0.4],
        [-0.441, 0.629],
        [-0.346, 0.813],
        [-0.193, 0.998],
        [-0.084, 1.267],
        [-0.056, 1.66],
      ],
      33,
      44
    );
    line(
      [
        [-0.374, 0.21],
        [-0.262, 0.18],
        [-0.143, 0.225],
        [-0.093, 0.324],
      ],
      30,
      37
    );
    line(
      [
        [0.421, 0.018],
        [0.56, 0.112],
        [0.783, 0.15],
        [0.88, 0.293],
        [0.887, 0.48],
      ],
      38,
      64
    );
    block('park', 0.527, 0.31, 145, 123, 3, 24);
    c.save();
    const dome = local([0.752, 0.335]);
    this.marks.set('dome', [dome[0] * s, (dome[1] - 68) * s]);
    c.translate(...dome);
    pool(c, 0, -12, 66, 23, k.lampLight, 0.92);
    paintCupola(c, R, 36, 68, { pitch: 0.23 });
    c.restore();
    line(
      [
        [0.58, 0.322],
        [0.709, 0.385],
        [0.859, 0.449],
        [0.964, 0.143],
      ],
      33,
      38
    );
    line(
      [
        [-0.911, 0.03],
        [-0.872, 0.136],
        [-0.834, 0.146],
        [-0.762, 0.14],
      ],
      39,
      4
    );
    block('south', -0.549, 0.879, 159, 69, 5, 8);
    line(
      [
        [-0.802, 0.466],
        [-0.634, 0.501],
        [-0.568, 0.655],
        [-0.402, 0.795],
      ],
      40,
      24
    );
    line(
      [
        [-0.271, 0.884],
        [-0.151, 0.915],
        [0.02, 0.99],
        [0.188, 1.083],
      ],
      59,
      62
    );
    for (let j = 0; j < 32; j++) {
      const u = -0.913 + (1.092 * j) / 32;
      if (u < -0.138 && u > -0.63) continue;
      const [x, y] = local([u, Math.sqrt(1 - u * u) * 1.109 + 0.082 * Math.sin(j * 11.08)]);
      garden.crown(x, y, 15 + 8 * Math.sin(4.157 * j), seed + j, planting(R, Math.round(1.5 + 1.5 * Math.sin(2.7 * j)) / 3), 1.5);
    }
    garden.set(c);
    garden.done();
    c.restore();
  }
}
