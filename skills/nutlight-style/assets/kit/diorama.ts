// A model can be as simple as one painting. The guide marks in that
// painting are also the camera targets, moving lights and places to touch.
import { clamp, mulberry32 } from '../engine/util';
import { smooth, type Art, type Pt } from './art';
import { css, mixs } from './color';
import { band, pool, relief, type C2 } from './finish';
import { paintPlatform } from './instruments';
import type { Rig } from './light';
import { Path } from './motion';
import { bakeAt, ell, lgrad, paintCrown, paintLake } from './props';
import type { Stage, SpriteOpts, DrawOpts } from './stage';
import { paintHighrise, paintTerrace } from './vista';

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
    const r = width * 0.19;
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
  } = {}
): Pt {
  if (!(w > 0 && h > 0)) return [0, 0];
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
  const glass = {
    ...R,
    c: {
      ...k,
      tower: mixs(k.deck, k.deckLit, 0.69),
      towerEdge: mixs(k.slot, k.paper, 0.52),
      towerHaze: mixs(k.metalLit, k.paper, 0.31),
      towerSide: mixs(k.towerSide, k.deckLit, 0.31),
      slot: mixs(k.slot, k.paper, 0.28),
    },
  };
  pool(c, centre, base - 0.37 * h, r * 0.67, 0.79 * h, k.slot, 0.35);
  const far = o.far ?? 0.24;
  for (let j = 0; j < n; j++) {
    const x = ((2 * j + 1) / n - 1) * r + (rnd() - 0.5) * 0.4 * bw;
    const bw1 = bw * (0.62 + rnd() * 0.6);
    if (Math.abs(x - centre) < bw * 0.86) continue;
    const height = h * (0.25 + 0.63 * rnd());
    if (j % 5 === 2) {
      c.save();
      c.translate(x, base);
      paintTerrace(c, R, bw1 * 0.44, height * 0.71, { floors: 3, seed: j + seed, pitch: 0.19 });
      c.restore();
    } else paintHighrise(c, glass, x, base, bw1, height, { seed: seed + j, far });
  }
  const tower = Math.min(w * 0.35, bw * 1.36, h * 0.35);
  paintHighrise(c, glass, centre, base, tower, h, { far: far * 0.35, crown: true, seed: seed + 71 });
  for (let i = 0; i < 1.84 * n; i++) {
    const x = (1.79 * rnd() - 0.89) * r;
    const hue = i % 4 ? k.lampLight : k.paper;
    pool(c, x, base - 0.12 * d, 0.54 * bw, 0.33 * h, hue, 0.35);
    pool(c, x, base + 0.126 * d, 0.54 * bw, 0.08 * h, hue, 0.75);
    c.fillStyle = hue;
    c.fill(ell(x, base, 0.066 * bw, 0.11 * d));
  }
  pool(c, centre, base, tower * 1.51, 0.25 * h, k.lampLight, 0.88);
  pool(c, centre - 0.1 * tower, base - h, 6, 6, k.paper, 0.72);
  for (let i = 0; i < 2 * n + 4; i++) {
    const q = rnd() * Math.PI,
      x = r * 0.91 * Math.cos(q),
      y = base + Math.sin(q) * d * 0.73;
    const height = d * (0.41 + 0.63 * rnd());
    c.save();
    c.translate(x, y);
    c.scale(1, 0.9 + rnd());
    c.fillStyle = k.leafNear;
    c.fillRect(-1, -height * 0.68, 2, height * 0.68);
    c.translate(0, -height * 0.23);
    paintCrown(c, R, height * 0.57, {
      seed: i + seed,
      base: mixs(k.leafMid, k.plant, 0.45),
      lit: i % 3 ? k.plantLit : k.leafWarm,
    });
    c.restore();
  }
  c.restore();
  return [centre - 0.1 * tower, base - h];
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
  /** Extra space above the far lip for tall items. */
  headroom?: number;
  /** Paint the floor inside the lip. Default water. */
  ground?: (c: C2, model: Diorama) => void;
  /** All scenery, from back to front. Default a miniature city.
   * Use model.local for the base of a tree, monument, instrument... */
  place?: (c: C2, model: Diorama) => void;
}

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
      light = o.light ?? k.slot;
    if (!(rx > 0 && ry > 0 && th >= 0 && top >= ry && Number.isFinite(rx + top + th)))
      throw Error('Give the display table positive radii and non-negative thickness and headroom');
    this.art = bakeAt(
      2 * rx + 16,
      top + ry + th + 12,
      rx + 8,
      top + 5,
      (c) => {
        const a = 0.93 * rx,
          b = 0.92 * ry;
        c.save();
        if (th > 0) {
          // A smaller foot set back beneath the polished drum.
          band(c, 0, th * 0.78, rx * 0.86, ry * 0.85, 0.22 * th, k.structDeep, k.metal, k.metalLit);
          c.lineCap = 'round';
          c.lineWidth = th * 0.059;
          c.strokeStyle = light;
          c.beginPath();
          c.ellipse(0, 0.982 * th, rx * 0.86, ry * 0.85, 0, 1.43, 1.72);
          c.stroke();
        }
        paintPlatform(c, R, rx, ry, 0.727 * th, { ticks: 0, band: 0, polish: 0.82, chrome: 0.32 });
        if (th > 0)
          for (const start of [0.044, Math.PI - 0.78]) {
            c.save();
            c.beginPath();
            c.ellipse(0, 0, rx, ry, 0, start, start + 0.736);
            c.ellipse(0, th * 0.117, rx, ry, 0, start + 0.736, start, true);
            c.closePath();
            c.fillStyle = light;
            c.fill();
            c.restore();
          }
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
        c.clip(ell(0, ry * 0.311, a, b));
        if (o.ground) o.ground(c, this);
        else {
          c.translate(-a, -b);
          paintLake(c, 2 * a, 2 * b, R, { seed, sun: null, base: mixs(k.tower, k.screenGlow, 0.53), lit: k.waterLit });
          const random = mulberry32(seed);
          pool(c, a * 1.23, b * 0.93, a * 1.32, b * 1.34, k.slot, 0.34);
          for (let i = 0; i < 134; i++) {
            const x = random() * 2 * a,
              y = random() * b * 0.8;
            const col = i % 5 === 0 ? k.slot : i % 3 ? k.paper : k.sun;
            pool(c, x, y + 0.84 * b, 3 + random() * 7, b * 1.11, col, 0.48);
            for (let j = 0; j < 24; j++) {
              const u = random();
              c.fillStyle = css(col, (1 - u) * 0.82);
              c.fillRect(x + 7 * random(), y + 2 * b * u, 2 + 11 * random(), 0.5 + 2 * u);
            }
          }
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
    return [u * 0.87 * this.rx, (v * 0.744 + 0.1555) * this.ry - h];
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
    const block = (name: string, x: number, y: number, w: number, h: number, n: number, q: number) => {
      c.save();
      const [u, v] = this.local([x, y]);
      c.translate(u, v);
      c.scale(s, s);
      const mast = paintDistrict(c, R, w, h, { count: n, seed: seed + q });
      this.marks.set(name, [u + mast[0] * s, v + mast[1] * s]);
      c.restore();
    };
    const road = (pts: Pt[], width: number, height: number) => {
      const curve = Path.through(
        pts.map(([u, v]) => {
          const [x, y] = this.local([u, v, height * s]);
          return { x, y };
        })
      );
      paintViaduct(c, R, curve, width * s, { pitch: 0.34, height: height * s });
    };
    // Link the blocks with a foreshortened garden. Follow the same
    // map coordinates as the road and the tops of the walls.
    const park = (contour: Pt[]) => {
      const footprint = smooth(
        contour.map(([u, v]) => this.local([u, v])),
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
        c.lineWidth = w * s;
        c.strokeStyle = col;
        c.stroke(footprint);
      }
      relief(c, R, footprint, [-this.rx, -this.ry, 2 * this.rx, 2 * this.ry], mixs(k.leafMoon, k.plantLit, 0.51), {
        edge: 4 * s,
        lit: k.fieldLit,
        detail: () => {
          const rnd = mulberry32(seed);
          for (let i = 0; i < 63; i++)
            pool(
              c,
              (rnd() * 2 - 1) * this.rx,
              (rnd() * 2 - 1) * this.ry,
              (19 + 61 * rnd()) * s,
              29 * s,
              i % 3 ? k.lampLight : k.leafMid,
              0.72
            );
        },
      });
      c.restore();
    };
    c.save();
    c.clip(ell(0, this.ry * 0.31, this.rx * 0.93, this.ry * 0.92));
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
    block('north', -0.024, -0.36, 237, 102, 9, 3);
    block('bay', 0.53, -0.19, 262, 169, 8, 4);
    block('west', -0.559, 0.09, 315, 152, 8, 5);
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
    block('spire', -0.227, 0.084, 180, 221, 5, 6);
    block('east', 0.639, 0.077, 274, 176, 7, 7);
    block('port', -0.786, 0.493, 179, 89, 4, 31);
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
        [-0.452, 0.656],
        [-0.346, 0.813],
        [-0.193, 0.998],
        [-0.084, 1.267],
        [-0.056, 1.66],
      ],
      35,
      39
    );
    block('park', 0.604, 0.305, 211, 121, 6, 28);
    block('south', -0.512, 0.883, 186, 66, 6, 8);
    for (let j = 0; j < 32; j++) {
      const u = -0.932 + (1.092 * j) / 32;
      if (u < -0.162 && u > -0.64) continue;
      c.save();
      const [x, y] = this.local([u, Math.sqrt(1 - u * u) * 1.058 + 0.082 * Math.sin(j * 11.08)]);
      c.translate(x, y);
      c.scale(s, s * 1.25);
      paintCrown(c, R, 15 + 8 * Math.sin(4.157 * j), {
        seed: j + seed,
        base: k.leafMid,
        lit: j % 3 ? k.plantLit : k.metalLit,
      });
      c.restore();
    }
  }
}
