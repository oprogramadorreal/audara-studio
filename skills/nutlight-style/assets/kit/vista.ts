// Distant planes for a window, a terrace or an outdoor shot. The
// skyline and the rail each own their reflections at the water's edge.
import { clamp, mod, mulberry32, noise2, pointAtLength, smoothstep, type V2 } from '../engine/util';
import { pack, rr, type Art, type Illustration } from './art';
import { css, mixs } from './color';
import { band, pool, strip, type C2 } from './finish';
import type { Rig } from './light';
import { drawSun, StarField } from './live';
import { Path } from './motion';
import { bakeAt, drawGlints, ell, lgrad, paintWaterline } from './props';
import { firMark, paintCloud, paintCloudBank, paintCrown, paintLake, paintRidge, planted, planting } from './nature';
import type { Stage } from './stage';
import { paintSkyline } from './towers';

export interface SkyOptions {
  /** World y of the far shore. */
  horizon?: number;
  /** Sun centre and radius, or false for a clear view. */
  sun?: (V2 & { r?: number }) | false;
  seed?: number;
  /** Scale of the baked textures, e.g. .7 behind glass. */
  res?: number;
}

/** A sky with the horizon tied to the camera, two ranks of clouds,
 * separate streaks of light and the sun or first stars behind them. */
export class Horizon {
  readonly sun: SkyOptions['sun'];
  readonly y: number;
  private clouds: Art[] = [];
  private stars?: StarField;
  constructor(
    private R: Rig,
    o: SkyOptions = {}
  ) {
    const k = R.c,
      seed = o.seed ?? 32,
      day = R.night < 0.45;
    this.y = o.horizon ?? 320;
    this.sun = o.sun ?? (day ? { x: 1510, y: this.y - 174, r: 67 } : false);
    if (R.night > 0.72)
      this.stars = new StarField({
        seed,
        n: 407,
        x: -250,
        w: 2420,
        y: -156,
        h: this.y + 126,
        bright: 8,
        size: [0.62, 1.86],
      });
    const res = (o.res ?? 1) * 0.67;
    const air = { ...R, c: { ...k, hill: day ? k.skyLow : mixs(k.skyMid, k.cloud, 0.56) } };
    for (const i of [0, 1]) {
      const w = i ? 1190 : 1430,
        h = i ? 288 : 198;
      this.clouds.push(
        bakeAt(
          w,
          h,
          0,
          h,
          (c) => {
            c.translate(0, -h);
            paintCloudBank(c, w, h, air, {
              seed: seed + i * 5,
              n: i ? 26 : 23,
              edge: day ? 0.37 : 0.16,
              light: [i ? -0.79 : 0.82, -0.49],
              base: i ? mixs(k.cloud, k.cloudLit, day ? 0.56 : 0.3) : mixs(k.cloud, k.skyMid, day ? 0 : 0.15),
              lit: i ? mixs(k.cloudLit, k.lampLight, day ? 0.69 : 0.24) : mixs(k.cloudLit, k.skyMid, day ? 0 : 0.21),
            });
          },
          { res }
        )
      );
    }
    this.clouds.push(
      bakeAt(
        1920,
        210,
        0,
        210,
        (c) => {
          const rnd = mulberry32(seed + 17);
          for (let i = 0; i < 17; i++) {
            c.save();
            const x = rnd(),
              y = rnd(),
              width = 80 + rnd() * 326;
            c.translate(1 + (1918 - width) * x, -205 + 135 * y);
            paintCloud(c, width, 5 + rnd() * 16, R, { streak: true, seed: i + seed, edge: 0.58 });
            c.restore();
          }
        },
        { res }
      )
    );
  }

  draw(st: Stage, t: number) {
    const k = this.R.c,
      y = this.y,
      day = this.R.night < 0.45;
    const b = st.project(960, y, 12).y;
    st.sky({
      top: day ? mixs(k.skyTop, k.slotDim, 0.22) : mixs(k.towerSide, k.towerEdge, 0.49),
      bottom: day ? k.skyLow : mixs(k.metalLit, k.towerEdge, 0.54),
      yTop: b - Math.max(313, y),
      yBottom: b - 57,
      horizon: { y: b - 56, width: 105, color: day ? k.lampLight : k.skyLow, k: day ? 0.15 : 0.58 },
    });
    this.stars?.draw(st, t, { alpha: 0.93, gain: 1.52 });
    if (this.sun) {
      const { x, y: sy, r = 68 } = this.sun;
      if (day) {
        const sun = { depth: 14, haze: 0 };
        st.glow(x, sy, 6.3 * r, k.sunEdge, { ...sun, gain: 0.23 });
        st.glow(x, sy, 2.7 * r, k.windowWarm, { ...sun, gain: 0.47 });
        st.disc(x, sy, r, mixs(k.windowWarm, k.lampLight, 0.73), { ...sun, gain: 1.24 });
      } else drawSun(st, x, sy, r, { depth: 14, haze: 0, color: k.windowWarm, gain: 0.81 });
    }
    for (let i = 0; i < this.clouds.length; i++) {
      const shift = 124 * Math.sin(t * (0.019 + 0.007 * i) + i * 2.5);
      st.sprite(this.clouds[i]!, [-128, 934, 0][i]! + shift, y - [95, 78, day ? 157 : 58][i]!, {
        depth: 11 - i,
        haze: 0,
        alpha: day ? (i === 2 ? 0.42 : 0.79) : i === 2 ? 0.42 : i ? 0.91 : 0.77,
        sy: day ? 0.786 : i === 0 ? 0.771 : i === 1 ? 0.805 : 0.68,
      });
    }
  }
}

// Foot and its reflection turn together about the centre of the ellipse.
export const quayInset = (w: number, h: number) => Math.min(h * 0.22, w * 0.038);

/** A planted quay with an illuminated lip. Local origin at the water
 * below its centre, width w and garden height h. */
export function paintQuay(c: C2, R: Rig, w: number, h: number, seed = 2) {
  const k = R.c,
    rnd = mulberry32(seed),
    r = w / 2,
    d = quayInset(w, h);
  band(c, 0, -d * 1.56, r, d, d * 0.56, k.deck, k.leafMid, k.deckLit);
  // A dark mass of leaves, then two ranks of crowns with a few firs among them. No two stand alike or evenly apart.
  c.save();
  c.translate(0, -d * 1.47);
  c.fillStyle = lgrad(c, 0, -h * 0.6, 0, 0, [
    [0, planting(R, 0.2).base],
    [1, k.leafNear],
  ]);
  c.beginPath();
  c.moveTo(-r * 0.97, 0);
  c.bezierCurveTo(-r * 0.86, -0.42 * h, -r * 0.4, -0.5 * h, 0, -0.44 * h);
  c.bezierCurveTo(r * 0.44, -0.52 * h, r * 0.88, -0.36 * h, r * 0.97, 0);
  c.fill();
  const firs = new Path2D();
  for (let i = 0; i < w / 130 + 1; i++)
    firMark(firs, rnd, (rnd() - 0.5) * w * 0.74, -0.1 * h, h * (0.9 + 0.75 * rnd()), h * (0.3 + 0.16 * rnd()));
  c.fillStyle = mixs(planting(R, 0).base, k.leafNear, 0.3);
  c.fill(firs);
  for (const near of [false, true]) {
    const at = planted(rnd, r * 0.9, h * (near ? 0.42 : 0.56));
    for (const u of at) {
      const v = Math.sqrt(Math.max(0, 1 - (u / r) ** 2)),
        size = h * v * (near ? 0.2 + 0.2 * rnd() : 0.34 + 0.3 * rnd());
      c.save();
      c.translate(u, near ? v * d * 0.5 : -0.16 * h * v);
      c.scale(1, 0.92 + 0.34 * rnd());
      paintCrown(c, R, size, { seed: Math.floor(rnd() * 997), ...planting(R, near ? rnd() ** 1.4 : 0.5 * rnd()) });
      c.restore();
    }
  }
  c.restore();
  // Lamps among the leaves, in twos and threes.
  for (let i = 0; i < w / 46; i++) {
    const a = rnd() * Math.PI,
      y = (0.91 * Math.sin(a) - 1.82) * d;
    for (let j = 0; j < 1 + Math.floor(3 * rnd()); j++) {
      const u = r * 0.96 * Math.cos(a) + j * (5 + 5 * rnd());
      if (Math.abs(u) > r * 0.97) continue;
      pool(c, u, y - 0.2 * d, h * 0.24, h * 0.2, k.windowWarm, 0.5);
      c.fillStyle = k.lampLight;
      c.fill(ell(u, y - 0.2 * d, 1 + 0.5 * rnd(), 1.2));
    }
  }
  c.beginPath();
  c.ellipse(0, -d * 1.47, r, d, 0, 0, Math.PI);
  c.lineWidth = 0.91 + d * 0.08;
  c.strokeStyle = k.windowWarm;
  c.stroke();
}

export interface VistaOptions extends SkyOptions {
  /** Visible water below the horizon, in drawing units. For a view
   * through a window, include the camera's travel at the far plane.
   * Crops the bakes only. The reflections and shoreline stay put. */
  waterHeight?: number;
  /** Opening between the two shores. */
  centre?: number;
  /** Leave out the elevated line and train. */
  rail?: boolean;
  /** Use the same streets and track by day and by night. */
  district?: 'spires' | 'harbour';
}

/** Round balconies, glass walls and a planted roof, centred at the
 * foot. Adapt the number of storeys to a balustrade or to a city block. */
export function paintTerrace(
  c: C2,
  R: Rig,
  radius: number,
  h: number,
  o: { floors?: number; seed?: number; pitch?: number } = {}
) {
  if (!(radius > 0 && h > 0)) return;
  const k = R.c,
    seed = o.seed ?? 26,
    rnd = mulberry32(seed),
    r = radius;
  const n = Math.max(1, Math.round(o.floors ?? 3)),
    dy = h / n,
    pitch = clamp(o.pitch ?? 0.118, 0.01, 1);
  // Smooth pale walls turning through the light, lit rooms behind glass, and a warm line under each lip.
  const day = R.night < 0.45,
    wall = mixs(mixs(k.tower, k.towerEdge, 0.36), k.paper, day ? 0.5 : 0.24),
    pale = mixs(mixs(wall, k.paper, 0.46), k.skyLow, day ? 0 : 0.14),
    dark = mixs(wall, k.towerSide, 0.62),
    ink = mixs(k.towerSide, k.tower, 0.4);
  const garden = (y: number, a: number, ry: number, j: number) => {
    const rng = mulberry32(seed + 27 * j),
      p = Math.min(0.3 * dy, 0.24 * a);
    if (p < 3) return;
    // From the back rim to the front, so the near leaves overlap the far ones.
    for (const front of [false, true])
      for (const x of planted(rng, a * 0.98, p * (front ? 0.8 : 1))) {
        const d = ry * Math.sqrt(Math.max(0, 1 - (x / (a * 1.02)) ** 2)),
          size = p * (front ? 0.34 + 0.4 * rng() : 0.5 + 0.62 * rng());
        c.save();
        c.translate(x, y + (front ? d * 0.94 : -d * 0.2));
        c.scale(1, 0.86 + 0.32 * rng());
        paintCrown(c, R, size, { seed: Math.floor(rng() * 997), ...planting(R, front ? rng() : 0.4 * rng()) });
        c.restore();
        if (front && rng() < 0.16 && !day) {
          pool(c, x, y + d * 0.9 - p * 0.1, p * 0.7, p * 0.5, k.windowWarm, 0.6);
          c.fillStyle = k.lampLight;
          c.fill(ell(x, y + d * 0.9 - p * 0.12, Math.max(0.7, p * 0.045), Math.max(0.8, p * 0.055)));
        }
      }
  };
  for (let i = 0; i < n; i++) {
    const y = -h + i * dy,
      a = r * (i === n - 1 ? 1.06 : i === 0 && n > 1 ? 0.94 : 1),
      ry = Math.min(dy * 0.39, a * pitch),
      thick = Math.min(0.2 * dy, 0.24 * a),
      warm = rnd() < 0.8,
      room = day ? mixs(k.skyMid, k.paper, 0.5) : warm ? k.windowWarm : mixs(k.towerEdge, k.slot, 0.36),
      bright = day ? k.paper : warm ? mixs(k.lampLight, k.paper, 0.36) : mixs(k.slot, k.paper, 0.4);
    // The rooms: one soft light across the drum, dim at both turns and under the ceiling.
    const drum = new Path2D();
    drum.rect(-a, y, 2 * a, dy + 1);
    c.fillStyle = lgrad(c, -a, 0, a, 0, [
      [0, ink],
      [0.1, mixs(ink, room, 0.3)],
      [0.34, mixs(ink, room, 0.82)],
      [0.6, mixs(room, bright, warm ? 0.72 : 0.34)],
      [0.82, mixs(ink, room, 0.86)],
      [1, mixs(ink, room, 0.18)],
    ]);
    c.fill(drum);
    c.save();
    c.clip(drum);
    // Some bays have a curtain drawn, and the lower part of a room is furnished and darker.
    const panes = Math.max(5, Math.round(clamp(a / 11, 5, 15)));
    for (let j = 0; j < panes; j++) {
      const x0 = -a * Math.cos((j * Math.PI) / panes),
        x1 = -a * Math.cos(((j + 1) * Math.PI) / panes),
        one = rnd();
      if (one < 0.3) {
        c.fillStyle = css(one < 0.12 ? bright : ink, one < 0.12 ? 0.5 : 0.36);
        c.fillRect(x0, y, x1 - x0, dy + ry);
      }
      if (a > 70 && one > 0.42) {
        // Something stands in the room: a cupboard, a plant, someone's lamp.
        const w = (x1 - x0) * (0.3 + 0.4 * rnd()),
          t = dy * (0.16 + 0.2 * rnd()),
          foot = y + dy + ry * Math.sin(((j + 0.5) * Math.PI) / panes);
        c.fillStyle = css(mixs(ink, room, 0.3), 0.72);
        c.fillRect(x0 + (x1 - x0 - w) * rnd(), foot - t, w, t);
      }
      c.fillStyle = css(j % 3 ? mixs(ink, wall, 0.5) : dark, 0.92);
      c.fillRect(x0 - 0.5, y, Math.max(0.7, a * (j % 3 ? 0.011 : 0.022)), dy + ry);
    }
    c.fillStyle = lgrad(c, 0, y + thick, 0, y + dy, [
      [0, css(ink, 0.6)],
      [0.26, css(ink, 0.08)],
      [0.6, css(ink, 0)],
      [1, css(ink, 0.34)],
    ]);
    c.fillRect(-a, y, 2 * a, dy + ry);
    c.restore();
    // The deck, then its planting, then the parapet in front of both.
    c.fillStyle = lgrad(c, -a, y, a, y, [
      [0, dark],
      [0.6, mixs(wall, k.leafMid, 0.34)],
      [1, dark],
    ]);
    c.fill(ell(0, y, 1.09 * a, ry));
    if (i === 0 || i % 2 === 1 || a > 117) garden(y, a, ry, i);
    const lip = new Path2D();
    lip.ellipse(0, y, 1.09 * a, ry, 0, 0, Math.PI);
    lip.ellipse(0, y + thick, 1.09 * a, ry, 0, Math.PI, 0, true);
    lip.closePath();
    if (!day) pool(c, a * 0.12, y + thick + ry * 1.2, a * 0.96, thick * 1.5 + ry * 0.4, warm ? k.windowWarm : k.slot, 0.36);
    c.fillStyle = lgrad(c, -1.09 * a, 0, 1.09 * a, 0, [
      [0, dark],
      [0.17, mixs(dark, wall, 0.5)],
      [0.44, wall],
      [0.64, pale],
      [0.8, mixs(pale, wall, 0.5)],
      [1, mixs(dark, wall, 0.3)],
    ]);
    c.fill(lip);
    c.beginPath();
    c.ellipse(0, y, a * 1.085, ry, 0, 0, Math.PI);
    c.strokeStyle = css(mixs(pale, k.paper, 0.5), 0.7);
    c.lineWidth = Math.max(0.7, thick * 0.05);
    c.stroke();
    c.beginPath();
    c.ellipse(0, y + thick, a * 1.085, ry, 0, 0.02, Math.PI - 0.02);
    c.strokeStyle = day ? css(dark, 0.6) : bright;
    c.lineWidth = Math.max(0.9, thick * 0.12);
    c.stroke();
  }
}

export interface TrainOpts {
  depth?: number;
  speed?: number;
  /** Initial position of the cab as a fraction of the line. */
  phase?: number;
  cars?: number;
  blur?: number;
}

export interface SkyrailOpts {
  scale?: (u: number) => number;
  /** A height or a bank in drawing coordinates. Sampled once at setup. */
  ground?: number | ((x: number) => number);
  res?: number;
  /** Equal spacing, or anchors at fractions of the route with
   * individual foot heights (base defaults to ground). */
  piers?: number | readonly { u: number; base?: number }[];
}

function railScale(o: SkyrailOpts, u: number) {
  const s = o.scale?.(u) ?? .16 + .84 * u * u;
  if (!Number.isFinite(s)) throw Error('Give a finite rail scale');
  return Math.max(.025, s);
}

/** A bridge following the route. Draw at (0, 0) with a train,
 * light, cable or other load on the same path. */
export function bakeTrack(R: Rig, route: Path, o: SkyrailOpts = {}): Art {
  const k = R.c, L = route.len;
  if (!(L > 0 && Number.isFinite(L))) throw Error('Give a track with finite length');
  const piers = o.piers ?? 12;
  const supports: readonly { u: number; base?: number }[] = typeof piers === 'number'
    ? Array.from({ length: piers }, (_, i) => ({ u: (i + .5) / piers }))
    : piers;
  // Include the actual feet and deck heights. A short flared
  // section can lie between two evenly spaced samples.
  let widest = 1, x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  const measure = (u: number) => {
    const s = railScale(o, u);
    widest = Math.max(widest, s);
    return s;
  };
  const stations = route.pts.map(({ x, y }, i) => {
    x0 = Math.min(x0, x); x1 = Math.max(x1, x);
    y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    return measure(route.L[i]! / L);
  });
  const widths = supports.map(({ u }) => measure(u));
  const joints: (V2 & { s: number })[] = [];
  for (let u = 0; u < 1; ) {
    const s = measure(u), p = route.atU(u);
    joints.push({ s, x: p.x, y: p.y });
    u += Math.max(12, 51 * s) / L;
  }
  const ground = o.ground ?? y1 + 100, m = widest * 64;
  x0 -= m; x1 += m; y0 -= m;
  const feet = supports.map(({ u, base = ground }, j) => {
    const { x, y } = route.atU(u);
    const s = widths[j]!, w = 14 * s;
    if (typeof base === 'number') {
      if (!Number.isFinite(base)) throw Error('Give a finite pier base');
      return { x, y, s, w, base, high: base };
    }
    // Fit the whole sole against the bank. A single height at the
    // centre leaves one corner in the air on a curved bridge.
    const clip = new Path2D(), r = 1.45 * w, n = Math.ceil(r);
    let high = Infinity, low = -Infinity, grade = 0, centre = 0;
    clip.moveTo(x - 3 * w, y0);
    for (let i = -n; i <= n; i++) {
      const px = x + r * i / n, py = base(px);
      if (!Number.isFinite(py)) throw Error('Skyrail needs a ground height at x=' + px);
      if (i === -n) clip.lineTo(x - 3 * w, py);
      if (i === 0) centre = py;
      if (Math.abs(i) === n) grade += Math.sign(i) * py / (2 * r);
      clip.lineTo(px, py);
      if (i === n) clip.lineTo(x + 3 * w, py);
      high = Math.min(high, py);
      low = Math.max(low, py);
    }
    clip.lineTo(x + 3 * w, y0);
    return { x, y, s, w, base: low, high, bank: { clip, centre, grade } };
  });
  for (const p of feet) y1 = Math.max(y1, p.base);
  y1 += m;
  return bakeAt(
    x1 - x0,
    y1 - y0,
    -x0,
    -y0,
    (c) => {
      // Bake against the same samples as the tyres. On a steep slope
      // crop the column capitals under the rail.
      const path = new Path2D();
      for (const p of route.pts) path.lineTo(p.x, p.y);
      const below = new Path2D(path);
      below.lineTo(route.pts[route.pts.length - 1]!.x, y1);
      below.lineTo(route.pts[0]!.x, y1);
      c.save();
      c.clip(below);
      for (const { x, y, s, w, base, high, bank } of feet) {
        if (base <= y) continue;
        const footing = high > y + 48 * s;
        if (footing) {
          c.save();
          c.transform(1, bank?.grade ?? 0, 0, 1, x, bank?.centre ?? base);
          pool(c, 0, 0, w * 2.84, w * .32, k.structDeep, .63);
          c.restore();
        }
        if (bank) { c.save(); c.clip(bank.clip); }
        c.fillStyle = lgrad(c, x - w, 0, x + w, 0, [
          [0, k.deckLit], [.33, k.deck], [.74, k.towerSide], [1, k.tower],
        ]);
        c.fillRect(x - w, y - 2 * w, 2 * w, base - y + 2 * w);
        c.fillStyle = css(k.structDeep, .45);
        c.fillRect(x - w * .51, y, .22 * w, base - y);
        c.fillRect(x + w * .16, y, .11 * w, base - y);
        for (let row = y + 56 * s; s > .16 && row < base - 9 * s; row += 82 * s) {
          c.fillStyle = k.tower;
          c.fillRect(x - w, row, 2 * w, 2.7 * s);
          c.fillStyle = k.deckLit;
          c.fillRect(x - w, row + 2 * s, 1.58 * w, 1.4 * s);
        }
        c.fillStyle = k.towerSide;
        c.beginPath();
        c.moveTo(x - 2.5 * w, y - 3 * w);
        c.lineTo(x + 2.5 * w, y - 3 * w);
        c.lineTo(x + w, Math.min(y + 46 * s, base));
        c.lineTo(x - w, Math.min(y + 46 * s, base));
        c.fill();
        if (footing) {
          const top = high - 11 * s;
          c.fillStyle = k.tower;
          c.fillRect(x - w * 1.45, top, w * 2.9, base - top);
          c.fillStyle = k.towerEdge;
          c.fillRect(x - w * 1.45, top, w * 2.9, 2 * s);
        }
        if (bank) c.restore();
      }
      c.restore();
      for (const [a, b, color] of [
        [0, 25, k.towerSide], [0, 19, k.deck], [0, 5, k.deckLit],
        [0, 2.3, k.lampLight], [14, 15, k.towerEdge],
      ] as const) {
        const strip = new Path2D();
        for (let i = 0; i < route.pts.length; i++) {
          const p = route.pts[i]!;
          strip.lineTo(p.x, p.y + a * stations[i]!);
        }
        for (let i = route.pts.length - 1; i >= 0; i--) {
          const p = route.pts[i]!;
          strip.lineTo(p.x, p.y + b * stations[i]!);
        }
        c.fillStyle = color;
        c.fill(strip);
      }
      // Expansion joints along the outside of the deck.
      for (const p of joints) {
        const s = p.s;
        c.fillStyle = css(k.structDeep, .65);
        c.fillRect(p.x, p.y + 5 * s, 2 * s, 14 * s);
        c.fillStyle = k.towerEdge;
        c.fillRect(p.x, p.y + 6 * s, s, 10 * s);
      }

      c.lineWidth = 1;
      c.strokeStyle = k.lampLight;
      c.stroke(path);
    },
    { res: o.res ?? 1 }
  );
}

/** A receding track. Measure its length in train-lengths as well as
 * pixels. That way the cars shrink, slow down and stay coupled together
 * on the far bend. The track and the cars share the same curve. */
export class Skyrail {
  private car: Art;
  private cab: Art;
  private track: Art;
  private lengths = new Float32Array(257);
  private samples: V2[] = [{ x: 0, y: 0 }];
  private scale: (u: number) => number;
  constructor(
    private R: Rig,
    readonly route: Path,
    o: SkyrailOpts = {}
  ) {
    const k = R.c,
      L = route.len;
    this.scale = u => railScale(o, u);
    this.track = bakeTrack(R, route, o);
    // Measure distance in car units as the view recedes. An inside
    // bend consumes height times angle at the roof. A chord across
    // a small turn loses about angle²/24 of its length. Account for
    // both in the spacing so cars don't shorten through a dip.
    const direction = (s: number) => {
      const h = 19 * this.scale(s / L), a = route.at(s - h), b = route.at(s + h);
      return Math.atan2(b.y - a.y, b.x - a.x);
    };
    let previous = direction(0);
    for (let i = 1; i <= 256; i++) {
      const x = L * i / 256, angle = direction(x);
      const step = L / 256 / this.scale((i - .5) / 256);
      const bend = previous - angle;
      // For an inside bend, estimate the turn over one car at the
      // shorter roof radius. Each roof corner gives up H*tan(turn/2)
      // to stay on its side of the joint. Its cubic term adds twice
      // the ratio H/r to the chord correction. Limit speed on tight turns.
      const ratio = Math.max(0, 37 * bend / step);
      const turn = 150 * bend / (step * Math.max(.5, 1 - ratio));
      const loss = ratio + turn * turn * (1 + 2 * ratio) / 24;
      this.lengths[i] = this.lengths[i - 1]! + step * Math.max(.44, 1 - loss);
      this.samples.push({ x, y: 0 });
      previous = angle;
    }
    const car = (nose: boolean): Illustration => [154, 45, (c) => {
      const p = nose ? new Path2D() : rr(-74, -33, 148, 33, 8);
      if (nose) {
        p.moveTo(-74, -3);
        p.bezierCurveTo(-47, -32, -31, -33, 3, -33);
        p.lineTo(71, -33);
        p.lineTo(74, 0);
        p.lineTo(-74, 0);
        p.closePath();
      }
      c.fillStyle = lgrad(c, 0, -33, 0, 0, [
        [0, k.paper],
        [0.27, k.metalLit],
        [0.33, k.tower],
        [0.85, k.towerSide],
        [1, k.deckLit],
      ]);
      c.fill(p);
      c.clip(p);
      c.fillStyle = k.bezel;
      c.fill(rr(-70, -26, 140, 17, 6));
      if (nose) {
        c.fillStyle = k.screenGlow;
        c.beginPath();
        c.moveTo(-51, -28);
        c.lineTo(-18, -28);
        c.lineTo(-35, -4);
        c.lineTo(-67, -4);
        c.fill();
        c.fillStyle = css(k.paper, .47);
        c.beginPath();
        c.moveTo(-31, -28);
        c.lineTo(-27, -28);
        c.lineTo(-44, -5);
        c.lineTo(-48, -5);
        c.fill();
        strip(c, -71, -9, 8, 5, k.lampLight, k.paper);
      }
      c.fillStyle = k.metalLit;
      c.fill(rr(-12, -30, 24, 24, 3));
      c.fillStyle = k.tower;
      c.fill(rr(-10, -25, 20, 16, 2));
      for (const x of [-8, 1]) strip(c, x, -23, 7, 11, k.slotDim, k.paper);
      for (let i = 0; i < 8; i++) {
        if (nose && i < 4) continue;
        const x = i < 4 ? -63 + i * 12 : 17 + (i - 4) * 12;
        strip(c, x, -23, 9, 10, k.lampLight, k.paper, i % 3 ? .95 : .71);
      }
      c.fillStyle = css(k.structDeep, .62);
      c.fillRect(-10, -13, 20, 3.2);
      c.fillRect(-.7, -31, 1.4, 26);
      c.fillRect(-74, -3, 148, 3);
      c.fillStyle = css(k.paper, .47);
      c.fillRect(nose ? -21 : -70, -32, nose ? 82 : 132, 1.27);
      c.fillStyle = css(k.rackGroove, .86);
      for (let i = 0; i < 5; i++) c.fillRect(49 + i * 3, -31, 1.3, 3);
      strip(c, -68, -6, 136, 2.7, k.windowWarm, k.paper);
    }, { origin: [77, 41] }];
    const cars = pack({ cab: car(true), car: car(false) }, 1.55);
    this.cab = cars.cab;
    this.car = cars.car;
  }

  /** The pose drawn for car i (0 for the cab), or null beyond
   * the ends. At x,y is the centre of its bottom edge. */
  carAt(t: number, o: TrainOpts = {}, i = 0) {
    const length = this.lengths[256]!, n = o.cars ?? 5, size = 150;
    if (!Number.isInteger(n) || n < 0) throw Error('Give a whole number of cars');
    if (i < 0 || i >= n || !Number.isInteger(i)) return null;
    const lead = (o.phase ?? .94) * length - t * (o.speed ?? 176);
    const position = mod(lead + n * size, length + (n + 1) * size) - n * size;
    const a = position + i * size, b = a + size;
    if (a < 0 || b > length) return null;
    const s0 = pointAtLength(this.samples, this.lengths, a).x;
    const s1 = pointAtLength(this.samples, this.lengths, b).x;
    const scale = this.scale((s0 + s1) / (2 * this.route.len));
    const car = this.route.chassis(s0, s1, { clearance: 4 * scale, height: 33 * scale });
    const alpha = smoothstep(0, 28, Math.min(a, length - b));
    return { ...car, sx: car.width / size, sy: scale, s0, s1, alpha };
  }

  draw(st: Stage, t: number, o: TrainOpts = {}) {
    const depth = o.depth ?? 2.1, n = o.cars ?? 5;
    const opts = { depth, haze: 0, blur: o.blur ?? .4 };
    st.sprite(this.track, 0, 0, opts);
    if (!n) return;
    const path = this.route, k = this.R.c;
    const cars = [];
    const link = (x: number, y: number, dx: number, dy: number, scale: number, alpha: number, color: string) => {
      const reach = Math.hypot(dx, dy);
      const ink = { depth, haze: 0, alpha, rot: Math.atan2(dy, dx) };
      st.rect(x + dx / 2, y + dy / 2, reach, scale * 12, k.bezel, ink);
      st.rect(x + dx / 2, y + dy / 2, reach, scale * 5, color, ink);
    };
    for (let i = n - 1; i >= 0; i--) {
      const car = this.carAt(t, o, i);
      if (!car) continue;
      const { x, y, rot, alpha, s0, s1, sx, sy: scale } = car;
      const ux = Math.cos(rot), uy = Math.sin(rot);
      // Short moving supports between each rigid car and its two axles.
      const mark = { depth, haze: 0, alpha };
      for (const part of [.2, .8]) {
        const s = s0 + part * (s1 - s0), radius = scale * 3.95;
        const wheel = path.roll(s, radius);
        const dx = x + ux * (part - .5) * car.width + uy * scale * 4 - wheel.x;
        const dy = y + uy * (part - .5) * car.width - ux * scale * 4 - wheel.y;
        link(wheel.x, wheel.y, dx, dy, scale, alpha, k.deck);
        st.disc(wheel.x, wheel.y, radius, k.tower, mark);
        st.disc(wheel.x, wheel.y, radius * .52, k.metalLit, mark);
      }
      // Connect the vestibules behind the painted car ends.
      const rear = cars[cars.length - 1];
      if (rear) {
        const x0 = x + ux * 64 * sx + uy * 15 * scale;
        const y0 = y + uy * 64 * sx - ux * 15 * scale;
        link(x0, y0, rear.joinX - x0, rear.joinY - y0, scale, Math.min(alpha, rear.alpha), k.towerSide);
      }
      cars.push({ i, x, y, sx, scale, rot, alpha,
        joinX: x - ux * 64 * sx + uy * 15 * scale, joinY: y - uy * 64 * sx - ux * 15 * scale });
    }
    for (const { i, x, y, rot, alpha, sx, scale } of cars) {
      st.sprite(i ? this.car : this.cab, x, y, { ...opts, alpha, sx, sy: scale, rot });
      if (!i) st.glow(x - Math.cos(rot) * 71 * sx + Math.sin(rot) * 5 * scale,
        y - Math.sin(rot) * 71 * sx - Math.cos(rot) * 5 * scale,
        27 * scale, k.lampLight, { depth, haze: 0, alpha: .61 * alpha });
    }
  }
}

/** Layered waterfront. The baked planes carry the architecture, quays
 * and ripples. Live lamps and reflections share the planes they sit on. */
export class Vista {
  readonly sky: Horizon;
  readonly rail?: Skyrail;
  private ridge: Art;
  private city: Art;
  private banks: Art;
  private centre: number;

  constructor(
    private R: Rig,
    o: VistaOptions = {}
  ) {
    const centre = o.centre ?? 1030;
    if (!Number.isFinite(centre) || centre < -420 || centre > 2340)
      throw Error('Place the opening in the painted skyline (−420..2340)');
    const sun = o.sun ?? (R.night < 0.45 ? { x: centre + 91, y: (o.horizon ?? 320) - 208, r: 69 } : false);
    this.sky = new Horizon(R, { ...o, sun });
    const k = R.c,
      y = this.sky.y,
      seed = o.seed ?? 32,
      res = o.res ?? 1;
    const x = (this.centre = centre),
      day = R.night < 0.45;
    const spires = o.district ? o.district === 'spires' : day;
    const rnd = mulberry32(seed);
    this.ridge = bakeAt(
      2880,
      548,
      480,
      438 - y,
      (c) => {
        const color = mixs(mixs(k.skyMid, k.cloud, 0.4), day ? k.tower : k.towerSide, day ? 0.42 : 0.34),
          glow = mixs(k.skyMid, k.cloudLit, day ? 0.5 : 0.38);
        c.save();
        c.translate(-480, y - 298);
        const v = clamp((x + 480) / 2880, 0.34, 0.72);
        paintRidge(c, 2880, 343, R, {
          seed,
          knots: [
            [0, 0.7],
            [v - 0.26, 0.74],
            [v - 0.18, 0.72],
            [v - 0.051, 0.232],
            [v - 0.034, 0.36],
            [v, 0.471],
            [v + 0.023, 0.531],
            [v + 0.04, 0.509],
            [v + 0.084, 0.552],
            [v + 0.116, 0.47],
            [v + 0.129, 0.543],
            [v + 0.24, 0.28],
            [1, 0.37],
          ],
          base: mixs(color, k.haze, 0.2),
          lit: mixs(color, glow, 0.82),
          sun: 0.88,
        });
        c.translate(0, 85);
        paintRidge(c, 2880, 239, R, {
          seed: seed + 11,
          knots: [
            [0, 0.32],
            [v - 0.22, 0.21],
            [v - 0.114, 0.48],
            [v - 0.08, 0.36],
            [v - 0.049, 0.51],
            [v - 0.032, 0.46],
            [v - 0.02, 0.553],
            [v + 0.02, 0.51],
            [v + 0.08, 0.45],
            [v + 0.14, 0.61],
            [v + 0.21, 0.24],
            [1, 0.38],
          ],
          base: mixs(color, k.haze, 0.44),
          lit: mixs(color, mixs(glow, k.haze, 0.4), 0.7),
          sun: 0.78,
        });
        c.restore();
        // The town in the valley: lamps along a few streets that climb and thin out.
        if (!day)
          for (let j = 0; j < 7; j++) {
            const wide = 640 - j * 66,
              slope = (rnd() - 0.5) * 0.05;
            for (let u = -wide; u < wide; u += 5 + 26 * rnd() ** 2) {
              const at = noise2(u * 0.013, j * 3.7, seed);
              if (at < 0.42) continue;
              c.fillStyle = css(rnd() < 0.3 ? k.windowWarm : k.lampLight, (0.3 + 0.6 * rnd()) * (1 - j * 0.09));
              c.fillRect(x + u, y - 9 - j * 7.6 - 9 * at + u * slope, 1.1 + 1.5 * rnd(), 1.1);
            }
          }
      },
      { res: 0.59 * res }
    );
    const water = Math.ceil(clamp(o.waterHeight ?? 970, 0, 970));
    this.city = bakeAt(
      2760,
      610 + water,
      420,
      610 - y,
      (c) => {
        const sun = this.sky.sun,
          streaks: V2[] = [];
        c.save();
        c.translate(-420, y - 2);
        paintLake(c, 2760, 974, R, {
          seed,
          sun: sun ? (sun.x + 420) / 2760 : null,
          base: day ? mixs(k.towerSide, k.screenGlow, 0.45) : mixs(k.tower, k.structLit, 0.82),
          lit: day ? k.windowWarm : k.waterLit,
        });
        c.restore();
        paintSkyline(c, R, {
          from: -420,
          to: 2340,
          y: y - 4,
          height: 430,
          centre: x,
          gap: spires ? 330 : 280,
          seed,
          ranks: 4,
        });
        for (let u = -410; u < 2330; u += 34 + 120 * rnd()) streaks.push({ x: u, y: 60 + 190 * rnd() ** 2 });
        // Strips of light from the lit windows at the far shore, broken
        // by rows of increasingly long ripples toward the viewer.
        for (const p of streaks) {
          const l = p.y,
            color = rnd() < 0.6 ? k.windowWarm : k.slot;
          c.fillStyle = lgrad(c, 0, y, 0, y + l, [
            [0, css(color, 0.55)],
            [0.28, css(color, 0.3)],
            [1, css(color, 0)],
          ]);
          c.fillRect(p.x, y, 2 + 5 * rnd(), l);
          for (let i = 0; i < 36; i++) {
            const v = rnd();
            c.fillStyle = css(color, (1 - v) * 0.33 * rnd());
            c.fillRect(p.x - 6 * rnd(), y + v * l, 6 + v * rnd() * 18, 0.62 + v);
          }
        }
        c.fillStyle = k.deck;
        c.fillRect(-420, y - 6, 2760, 6);
        for (let u = -420; u < 2340; u += 4 + 15 * rnd() + 60 * rnd() ** 8) {
          const wide = 1.4 + 9 * rnd() ** 3;
          strip(c, u, y - 5, wide, 1.5 + 0.8 * rnd(), rnd() < 0.12 ? k.slot : k.lampLight, k.paper, 0.45 + 0.55 * rnd());
        }
        pool(c, x, y - 7, 812, 79, k.metalLit, 0.14);
      },
      { res: res * 0.81 }
    );
    if (o.rail !== false) {
      const route = Path.through(
        spires
          ? [
              { x: Math.min(-415, x - 1033), y: y - 106 },
              { x: x - 756, y: y - 50 },
              { x: x - 508, y: y - 47 },
              { x: x - 212, y: y - 88 },
              { x: x + 46, y: y - 83 },
              { x: x + 373, y: y - 48 },
              { x: x + 578, y: y - 58 },
              { x: Math.max(x + 872, 2300), y: y - 166 },
            ]
          : [
              { x: Math.min(-365, x - 812), y: y - 178 },
              { x: x - 545, y: y - 53 },
              { x: x - 303, y: y - 18 },
              { x: x - 66, y: y - 54 },
              { x: x + 142, y: y - 24 },
              { x: x + 370, y: y - 43 },
              { x: x + 653, y: y - 151 },
              { x: Math.max(x + 852, 2240), y: y - 245 },
            ],
        false,
        32
      );
      this.rail = new Skyrail(R, route, {
        ground: y,
        res,
        piers: 16,
        scale: (u) => (spires ? 0.48 + 0.54 * (u - 0.43) ** 2 : 0.24 + 2.38 * (u - 0.31) ** 2),
      });
    }
    this.banks = bakeAt(
      2760,
      460 + Math.min(water, 750),
      420,
      460 - y,
      (c) => {
        for (const side of [-1, 1]) {
          for (let i = 0; i < 4; i++) {
            const w = 272 + 126 * i,
              u = x + side * (96 + 103 * i + w / 2 + rnd() * 64);
            const v = y + 27 + i * 49 + 31 * rnd();
            c.save();
            c.translate(u, v);
            pool(c, 0, 18, w * 0.67, 83, k.towerSide, 0.78);
            for (let j = 0; j < 17; j++) {
              const p = (rnd() - 0.5) * w * 0.87,
                size = 7 + 6 * rnd();
              const col = rnd() > 0.75 ? k.netCyan : k.lampLight;
              for (let l = 0; l < 50; l++) {
                const q = l / 50;
                c.fillStyle = css(col, 0.34 * rnd() * (1 - q));
                c.fillRect(p + rnd() * 4, q * 165, size * rnd(), 1.5 + 6 * rnd());
              }
              pool(c, p, 42, 11, 82, col, 0.19);
            }
            const height = 39 + 14 * i;
            const d = quayInset(w, height);
            paintWaterline(
              c,
              w + 34,
              151 + 76 * i,
              (c) => {
                const count = i === 0 ? 1 : Math.floor(rnd() * 2 + 1);
                for (let j = 0; j < count; j++) {
                  const slot = (w * 0.93) / count,
                    anchor = (j + 0.5 - count / 2) * slot,
                    slide = rnd() - 0.5,
                    radius = 31 + rnd() * (i ? 69 : 29);
                  const r = Math.min(radius, slot * 0.378);
                  const tx = side * (anchor + slide * (slot - r * 2.61));
                  const h = 67 + rnd() * i * 77;
                  c.save();
                  c.translate(tx, -14);
                  paintTerrace(c, R, r, h, { floors: Math.ceil(h / (28 + r * 0.49)), seed: seed + side * i * 11 + j });
                  c.restore();
                }
                paintQuay(c, R, w, height, seed + side * 14 + i);
              },
              { seed: seed + 11 * i + side, alpha: 0.689, stretch: 0.79, ripple: 1.86, inset: d }
            );
            c.restore();
          }
        }
      },
      { res: res * 0.72 }
    );
  }

  draw(
    st: Stage,
    t: number,
    o: {
      blur?: number;
      depth?: number;
      train?: number;
      /** Flight between the mountain and the skyline. Draw at the given depth. */
      flight?: (depth: number) => void;
    } = {}
  ) {
    const depth = o.depth ?? 3.26,
      blur = o.blur ?? 0.52,
      k = this.R.c,
      y = this.sky.y;
    this.sky.draw(st, t);
    st.sprite(this.ridge, 0, 0, { depth: depth * 1.68, blur: blur + 0.23, haze: 0.09 });
    o.flight?.(depth * 1.32);
    st.sprite(this.city, 0, 0, { depth, haze: 0.027, blur });
    this.rail?.draw(st, t, { depth, blur, speed: o.train });
    st.reflect(960, y + 1, 2640, 363, { depth, alpha: 0.41, blur: 1.46, stretch: 1.3, waterTime: t });
    st.sprite(this.banks, 0, 0, { depth: depth * 0.74, haze: 0.021, blur: blur * 0.71 });
    for (let i = 0; i < 4; i++)
      drawGlints(st, this.R, this.centre, y + 79 + i * 112, 288 + 176 * i, 139, t, {
        n: 40,
        seed: 79 + i,
        depth,
        k: 0.41,
        streak: 0,
        color: i % 2 ? k.waterLit : k.lampLight,
        len: 11 + i * 4,
      });
  }
}
