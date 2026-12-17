// Distant planes for a window, a terrace or an outdoor shot. The
// skyline and the rail each own their reflections at the water's edge.
import { clamp, lerp, mod, mulberry32, pointAtLength, smoothstep, type V2 } from '../engine/util';
import { rr, type Art } from './art';
import { css, mixs } from './color';
import { band, pool, strip, type C2 } from './finish';
import type { Rig } from './light';
import { drawSun, StarField } from './live';
import { Path } from './motion';
import {
  bakeAt,
  drawGlints,
  ell,
  lgrad,
  paintBushes,
  paintCloud,
  paintCloudBank,
  paintCrown,
  paintLake,
  paintRidge,
} from './props';
import { paintSpire } from './structures';
import type { Stage } from './stage';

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
              edge: day ? 0.23 : 0.83,
              light: [i ? -0.79 : 0.82, -0.49],
              base: i ? mixs(k.cloud, k.cloudLit, 0.56) : mixs(k.cloud, k.skyMid, day ? 0 : 0.15),
              lit: i ? mixs(k.cloudLit, k.lampLight, 0.69) : mixs(k.cloudLit, k.skyMid, day ? 0 : 0.21),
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
            c.translate(1750 * rnd(), -207 + 125 * rnd());
            paintCloud(c, 80 + rnd() * 326, 5 + rnd() * 16, R, { streak: true, seed: i + seed, edge: 0.58 });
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
      top: day ? mixs(k.towerSide, k.towerFar, 0.43) : mixs(k.towerSide, k.towerEdge, 0.49),
      bottom: day ? mixs(k.skyLow, k.skyTop, 0.67) : mixs(k.metalLit, k.towerEdge, 0.54),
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
      st.sprite(this.clouds[i]!, [-128, 934, 0][i]! + shift, y - [95, 78, 58][i]!, {
        depth: 11 - i,
        haze: 0,
        alpha: day ? 0.79 : i === 2 ? 0.42 : i ? 0.91 : 0.77,
        sy: day ? 1 : i === 0 ? 0.771 : i === 1 ? 0.805 : 0.68,
      });
    }
  }
}

/** A single faceted residential tower. Centre of its foot at (x,y).
 * A narrow sunward face, lit floors and a glazed crown under a mast. */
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
  const k = R.c,
    far = clamp(o.far ?? 0.18),
    rnd = mulberry32(o.seed ?? Math.round(x + 5 * h));
  const day = R.night < 0.45,
    fog = (col: string) => mixs(col, k.towerHaze, far);
  const shade = fog(k.towerSide),
    edge = fog(k.towerEdge),
    body = fog(k.tower);
  const lamp = fog(mixs(k.lampLight, k.cloudLit, 0.24)),
    glass = fog(day ? k.paper : k.slot);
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
  for (let j = 0; j < n; j++) {
    const u = -r + (0.09 + (j * 0.58) / n) * w,
      palette = rnd() < 0.43 ? lamp : highlight;
    for (let v = shoulder + w * 0.27; v < -3; v += dy) {
      const on = rnd() < lit;
      c.fillStyle = css(on ? palette : shade, on ? 0.5 + 0.5 * rnd() : 0.7);
      c.fillRect(u, v, (0.356 * w) / n, dy * (variant === 4 ? 0.52 : 0.31));
      if (j === 0) {
        c.fillStyle = css(shade, 0.28);
        c.fillRect(r * 0.51, v, r * 0.41, 0.65);
      }
    }
  }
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
    for (let z = shoulder + w * 0.49; z < -dy; z += dy * (variant === 0 ? 6 : 3)) {
      const h = dy * 0.92;
      band(c, 0, z, r, 0.63 * h, h, shade, body, edge);
      strip(c, -r, z, w * 0.88, h * 0.26, highlight, k.paper, 0.91);
    }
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
    strip(c, w * 0.23, shoulder + w * 0.3, w * 0.112, Math.min(w * 1.6, h * 0.22), pane, k.paper, 0.76);
    c.fillStyle = shade;
    c.fillRect(-0.12 * w, -h, 0.023 * w, h + shoulder + 0.05 * w);
    c.fillStyle = lamp;
    c.fill(ell(-0.1 * w, -h, 1.28, 1.28));
  }
  c.restore();
}

/** A planted quay with an illuminated lip. Local origin at the water
 * below its centre, width w and garden height h. */
export function paintQuay(c: C2, R: Rig, w: number, h: number, seed = 2) {
  const k = R.c,
    rnd = mulberry32(seed),
    r = w / 2,
    d = Math.min(h * 0.22, w * 0.038);
  band(c, 0, -d * 1.5, r, d, d * 0.56, k.deck, k.leafMid, k.deckLit);
  c.save();
  c.translate(-r * 0.965, -d * 1.47 - h);
  paintBushes(c, r * 1.93, h, h * 0.28, {
    base: k.leafTeal,
    lit: k.leafMoon,
    edge: k.leafWarm,
    n: Math.ceil((w / h) * 3),
    r: [h * 0.19, h * 0.46],
    seed,
    litK: 0.96,
  });
  c.restore();
  for (let i = 0; i < (w / h) * 1.4; i++) {
    const tx = (rnd() - 0.5) * w * 0.84,
      sy = 0.85 + rnd() * 1.6;
    c.save();
    c.translate(tx, -d * 1.5 - 0.31 * h);
    c.scale(1, sy);
    paintCrown(c, R, h * (0.35 + rnd() * 0.16), {
      seed: i + seed,
      base: mixs(k.leafMid, k.leafTealLit, 0.56),
      lit: k.plantLit,
    });
    c.restore();
  }
  for (let i = 0; i < w / 18; i++) {
    const a = rnd() * Math.PI,
      u = r * Math.cos(a),
      y = (0.91 * Math.sin(a) - 1.82) * d;
    strip(c, u, y - 0.27 * d, 1 + 3 * rnd(), 1 + 0.26 * d, k.windowWarm, k.lampLight);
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
  const garden = (y: number, a: number, ry: number, j: number) => {
    if (a <= 40) return;
    const rng = mulberry32(seed + 27 * j);
    const p = Math.min(0.262 * dy, 0.225 * a);
    const count = Math.min(45, Math.ceil((a / p) * 2.81));
    for (let i = 0; i < count; i++) {
      const q = ((i + 0.2 + rng() * 0.6) / count) * 2 - 1;
      const x = a * q * 0.985,
        d = ry * Math.sqrt(1 - q * q);
      c.save();
      c.translate(x, y + d - 0.24 * p);
      const b = mixs(k.leafTeal, k.plant, 0.39 * rng());
      paintCrown(c, R, p * (0.47 + 0.72 * rng()), {
        seed: seed + 21 * j + i,
        base: b,
        lit: i % 3 ? k.leafTealLit : k.plantLit,
      });
      if (i % 3 === 1) {
        pool(c, 0, -p * 0.09, p * 0.83, p * 0.61, k.windowWarm, 0.62);
        c.fillStyle = k.lampLight;
        c.fill(ell(-p * 0.21, -p * 0.16, p * 0.048, p * 0.062));
      }
      c.restore();
    }
  };
  for (let i = 0; i < n; i++) {
    const y = -h + i * dy,
      a = r * (i === n - 1 ? 1.1 : 1),
      ry = Math.min(dy * 0.39, a * pitch);
    const warm = rnd() > 0.55,
      tint = warm ? k.windowWarm : k.deckLit;
    const thick = Math.min(0.146 * dy, 0.207 * a);
    c.fillStyle = lgrad(c, -a, 0, a, 0, [
      [0, k.towerSide],
      [0.24, k.tower],
      [0.52, k.metal],
      [0.78, tint],
      [1, k.towerSide],
    ]);
    c.fillRect(-a, y, 2 * a, dy + 1);
    const panes = 10 + (i % 3) * 2;
    for (let j = 0; j < panes; j++) {
      const t = (j * Math.PI) / panes,
        x = a * Math.cos(t),
        v = y + ry * Math.sin(t);
      const w = x - a * Math.cos(t + Math.PI / panes);
      const sunlit = warm ? rnd() > 0.29 : rnd() > 0.84;
      const room = sunlit ? k.windowWarm : tint;
      c.fillStyle = lgrad(c, 0, v, 0, v + dy, [
        [0, k.towerSide],
        [0.23, k.towerSide],
        [0.62, mixs(k.tower, room, sunlit ? 0.71 : 0.38)],
        [1, k.towerSide],
      ]);
      c.fillRect(x - 0.95 * w, v, 0.9 * w, dy);
      if (w > 2 && rnd() > 0.36)
        strip(c, x - 0.84 * w, v + dy * 0.21, w * 0.72, dy * (0.27 + rnd() * 0.41), room, k.paper, sunlit ? 1 : 0.6);
      if (w > 12 && sunlit) {
        pool(c, x - 0.41 * w, v + 0.58 * dy, w * 1.89, dy * 0.55, k.windowWarm, 0.71);
        c.fillStyle = css(k.lampLight, 0.71);
        c.fillRect(x - 0.69 * w, v + dy * 0.19, w * 0.25, dy * 0.62);
      }
      c.fillStyle = css(k.paper, 0.48);
      c.fillRect(x - w, v, Math.max(0.5, 0.016 * a), dy);
    }
    c.fillStyle = lgrad(c, -a, y, a, y, [
      [0, k.tower],
      [0.23, k.deck],
      [0.61, k.tower],
      [0.91, k.struct],
      [1, k.towerSide],
    ]);
    c.fill(ell(0, y, 1.09 * a, ry));
    if (i === 0 || i % 2 === 1 || a > 117) garden(y, a, ry, i);
    const p = new Path2D();
    p.ellipse(0, y, 1.09 * a, ry, 0, 0, Math.PI);
    p.ellipse(0, y + thick, 1.09 * a, ry, 0, Math.PI, 0, true);
    p.closePath();
    c.fillStyle = lgrad(c, -a, 0, a, 0, [
      [0, k.towerSide],
      [0.31, k.tower],
      [0.64, k.deckLit],
      [0.73, k.towerEdge],
      [0.93, k.tower],
      [1, k.towerSide],
    ]);
    c.fill(p);
    c.save();
    c.clip(p);
    for (const q of [-0.74, -0.52, -0.42, 0.14, 0.4, 0.41, 0.69, 0.738, 0.92]) {
      c.fillStyle = css(q > 0.4 ? k.paper : k.deckLit, q < 0 ? 0.23 : 0.33);
      c.fillRect(q * a, y, 0.037 * a, ry + thick);
    }
    c.restore();
    c.beginPath();
    c.ellipse(0, y + thick, a * 1.09, ry, 0, 0, Math.PI);
    c.strokeStyle = warm ? k.lampLight : k.atmosphere;
    c.lineWidth = Math.max(1, thick * 0.17);
    c.stroke();
    pool(c, a * 0.37, y + thick + ry, a * 0.76, thick * 1.74, k.windowWarm, 0.42);
  }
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
    o: {
      scale?: (u: number) => number;
      ground?: number;
      res?: number;
      piers?: number;
    } = {}
  ) {
    const k = R.c,
      L = route.len;
    this.scale = (u) => Math.max(0.025, o.scale?.(u) ?? 0.16 + 0.84 * u * u);
    if (L <= 0) throw new Error('Skyrail needs a path with length');
    // Over each equal interval of the picture, integrate how far along
    // the line a car has to travel to cover those pixels.
    for (let i = 1; i <= 256; i++) {
      this.lengths[i] = this.lengths[i - 1]! + L / 256 / this.scale((i - 0.5) / 256);
      this.samples.push({ x: (L * i) / 256, y: 0 });
    }
    const m = 64 * Math.max(...this.samples.map((_, i) => this.scale(i / 256)), 1);
    const xs = route.pts.map((p) => p.x),
      ys = route.pts.map((p) => p.y);
    const x0 = Math.min(...xs) - m,
      y0 = Math.min(...ys) - m,
      ground = o.ground ?? Math.max(...ys) + 100;
    const x1 = Math.max(...xs) + m,
      y1 = Math.max(ground, ...ys) + m;
    this.track = bakeAt(
      x1 - x0,
      y1 - y0,
      -x0,
      -y0,
      (c) => {
        const n = o.piers ?? 12;
        for (let i = 0; i < n; i++) {
          const u = (i + 0.5) / n,
            { x, y } = route.atU(u),
            s = this.scale(u);
          const w = 14 * s,
            b = Math.max(y, ground);
          c.fillStyle = lgrad(c, x - w, 0, x + w, 0, [
            [0, k.deckLit],
            [0.33, k.deck],
            [0.74, k.towerSide],
            [1, k.tower],
          ]);
          c.fillRect(x - w, y + 4 * s, 2 * w, b - y);
          c.fillStyle = k.towerSide;
          c.beginPath();
          c.moveTo(x - 2.5 * w, y);
          c.lineTo(x + 2.5 * w, y);
          c.lineTo(x + w, y + 38 * s);
          c.lineTo(x - w, y + 38 * s);
          c.fill();
        }
        const path = new Path2D();
        for (const [a, b, color] of [
          [0, 25, k.towerSide],
          [0, 19, k.deck],
          [0, 5, k.deckLit],
          [0, 2.3, k.lampLight],
          [14, 15, k.towerEdge],
        ] as const) {
          const strip = new Path2D();
          for (let i = 0; i <= 200; i++) {
            const u = i / 200,
              p = route.atU(u);
            if (!i) strip.moveTo(p.x, p.y + a * this.scale(u));
            else strip.lineTo(p.x, p.y + a * this.scale(u));
          }
          for (let i = 200; i >= 0; i--) {
            const u = i / 200,
              p = route.atU(u);
            strip.lineTo(p.x, p.y + b * this.scale(u));
          }
          c.fillStyle = color;
          c.fill(strip);
        }
        for (let i = 0; i < route.pts.length; i++) {
          const p = route.pts[i]!;
          if (i) path.lineTo(p.x, p.y);
          else path.moveTo(p.x, p.y);
        }
        c.lineWidth = 1;
        c.strokeStyle = k.lampLight;
        c.stroke(path);
      },
      { res: o.res ?? 1 }
    );
    const car = (nose: boolean) =>
      bakeAt(
        154,
        45,
        77,
        41,
        (c) => {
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
          c.fill(rr(-70, -26, nose ? 72 : 134, 17, 6));
          c.fillStyle = k.screenGlow;
          if (nose) {
            c.beginPath();
            c.moveTo(-51, -28);
            c.lineTo(-18, -28);
            c.lineTo(-35, -4);
            c.lineTo(-67, -4);
            c.fill();
          }
          for (let i = nose ? 5 : 0; i < 10; i++) strip(c, -65 + i * 13, -22, 9, 9, k.lampLight, k.paper);
          strip(c, -68, -6, 136, 3, k.windowWarm, k.paper);
        },
        { res: 1.15 }
      );
    this.cab = car(true);
    this.car = car(false);
  }

  draw(st: Stage, t: number, o: { depth?: number; speed?: number; phase?: number; cars?: number; blur?: number } = {}) {
    const depth = o.depth ?? 2.1,
      opts = { depth, haze: 0, blur: o.blur ?? 0.4 };
    st.sprite(this.track, 0, 0, opts);
    const length = this.lengths[256]!,
      n = o.cars ?? 5,
      size = 150;
    const lead = (o.phase ?? 0.94) * length - t * (o.speed ?? 176);
    const position = mod(lead + n * size, length + (n + 1) * size) - n * size;
    const at = (s: number) => this.route.at(pointAtLength(this.samples, this.lengths, s).x);
    for (let i = n - 1; i >= 0; i--) {
      const a = position + i * size,
        b = a + size;
      if (a < 0 || b > length) continue;
      const p = at(a),
        q = at(b);
      const alpha = smoothstep(0, 28, Math.min(a, length - b));
      const scale = Math.hypot(q.x - p.x, q.y - p.y) / size;
      st.sprite(i ? this.car : this.cab, (p.x + q.x) / 2, (p.y + q.y) / 2, {
        ...opts,
        alpha,
        scale,
        rot: Math.atan2(q.y - p.y, q.x - p.x),
      });
      if (!i) st.glow(p.x, p.y - 4 * scale, 27 * scale, this.R.c.lampLight, { depth, haze: 0, alpha: 0.61 * alpha });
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
  private streaks: V2[] = [];

  constructor(
    private R: Rig,
    o: VistaOptions = {}
  ) {
    this.sky = new Horizon(R, o);
    const k = R.c,
      y = this.sky.y,
      seed = o.seed ?? 32,
      res = o.res ?? 1;
    const x = (this.centre = o.centre ?? 1030),
      day = R.night < 0.45;
    const rnd = mulberry32(seed);
    this.ridge = bakeAt(
      2880,
      548,
      480,
      438 - y,
      (c) => {
        const color = mixs(k.towerFar, day ? k.tower : k.hill, 0.58);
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
          base: mixs(color, k.towerHaze, day ? 0.55 : 0.22),
          lit: mixs(color, k.metalLit, 0.91),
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
          base: mixs(color, day ? k.towerEdge : k.hill, day ? 0.37 : 0.63),
          lit: mixs(color, k.towerEdge, 0.77),
          sun: 0.78,
        });
        c.restore();
        for (let i = 0; i < 1660; i++) {
          const u = rnd(),
            v = rnd(),
            hy = y - 25 - 82 * Math.abs(Math.sin(6 * rnd())) * v;
          c.fillStyle = css(i % 4 ? k.windowWarm : k.paper, 0.22 + u * 0.68);
          c.fillRect(-480 + 2880 * rnd(), hy, 1 + 2.7 * u, 0.9 + v);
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
        const sun = this.sky.sun;
        c.save();
        c.translate(-420, y - 2);
        paintLake(c, 2760, 974, R, {
          seed,
          sun: sun ? (sun.x + 420) / 2760 : null,
          base: day ? mixs(k.tower, k.screenGlow, 0.37) : mixs(k.tower, k.structLit, 0.82),
          lit: day ? k.lampLight : k.waterLit,
        });
        c.restore();
        const block = (a: number, b: number, d: number) => {
          for (let u = a; u < b; ) {
            const w = (14 + 32 * rnd()) * d;
            const h = w * (1.69 + 5.19 * rnd() ** 2),
              far = clamp(0.97 - d * 0.62);
            paintHighrise(c, R, u, y, w, h, { far, seed: seed + Math.floor(u) });
            if (rnd() < 0.43) this.streaks.push({ x: u, y: h * 0.67 });
            u += w * (0.64 + rnd() * 0.67);
          }
        };
        block(-400, 2310, 0.53);
        block(-400, x - 146, 1.06);
        block(x + 163, 2300, 1.056);
        for (const side of [-1, 1]) {
          for (let i = 0; i < 20; i++) {
            const u = x + side * (128 + i * 64 + 36 * rnd()),
              w = 21 + 54 * rnd();
            const h = Math.min(575, (Math.abs(u - x) / 437 + 0.33) * (132 + 194 * rnd()));
            if (i % 4 === 2) paintSpire(c, R, u, y, w, h, 0.23, { roof: i % 8 === 2 ? 'needle' : 'lantern' });
            else
              paintHighrise(c, R, u, y, w, h, {
                seed: seed + (side < 0 ? 16 : 0) + i,
                far: 0.04 + 0.124 * rnd(),
                lantern: i % 6 === 0 || i % 6 === 1,
              });
          }
        }
        if (day) {
          const skyline = mulberry32(seed + 319);
          for (const side of [-1, 1]) {
            for (let i = 0; i < 8; i++) {
              const dx = 76 + i * 61,
                w = 16 + 40 * skyline();
              const u = x + side * dx;
              const h = (175 + 0.37 * dx) * (0.53 + 0.71 * skyline());
              paintHighrise(c, R, u, y, w, h, { seed: seed + i, far: 0.14, crown: i % 3 === 0 });
            }
          }
        } else {
          // A few spires at either side of the gap in the skyline.
          for (const side of [-1, 1]) {
            for (let i = 0; i < 6; i++) {
              const dx = [162, 248, 372, 426, 502, 644][i]!;
              const u = x + side * dx;
              const w = 22 + dx * 0.067;
              const h = dx * (0.54 + 0.24 * Math.sin(4.73 * i + side) ** 2) + (i % 3 === 1 ? 41 : 0);
              paintHighrise(c, R, u, y, w, h, {
                seed: 3 * i + side + seed,
                far: 0.28 - 0.039 * i,
                crown: i % 3 !== 0,
                lantern: i % 4 === 3,
              });
              pool(c, u - w * 0.13, y, w * 0.65, 0.23 * h, k.lampLight, 0.66);
            }
          }
          // The waterfront bends into the distance. Street lamps
          // follow the two banks, with short cross streets between.
          for (let j = 0; j < 9; j++) {
            const n = 56 - j * 4;
            const a = x - 121 + j * 21,
              b = x + 137 - j * 5;
            const v = y - 10 - 8.2 * j;
            const lamp = mixs(k.lampLight, k.paper, 0.43);
            pool(c, (a + b) / 2, v, (b - a) * 0.62, 19, k.windowWarm, 0.1);
            for (let i = 0; i < n; i++) {
              const u = lerp(a, b, (i + rnd() * 0.74) / n);
              const d = v - 3.1 * rnd() + Math.sin(u * 0.024 - j * 0.77) * 3;
              c.fillStyle = css(i % 7 ? k.lampLight : k.slot, 0.31 + 0.66 * rnd());
              c.fillRect(u, d, 1.2 + 4.3 * rnd(), 1.87);
              if (i % 6 === 0) pool(c, u, d, 11, 7, lamp, 0.39);
            }
          }
          for (let i = 0; i < 51; i++) {
            const u = x + (rnd() - 0.5) * 1636;
            const light = i % 2 ? k.slot : k.lampLight;
            pool(c, u, y - 8, rnd() * 8 + 5, 25 + rnd() * 117, light, 0.46);
            pool(c, u, y - 13, rnd() * 44 + 31, 9 + rnd() * 26, light, 0.51);
          }
        }
        // Strips of light from the lit windows at the far shore, broken
        // by rows of increasingly long ripples toward the viewer.
        for (const p of this.streaks) {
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
        for (let i = -420; i < 2340; i += 3 + 18 * rnd())
          strip(c, i, y - 5, 2 + 12 * rnd(), 2 + rnd(), k.lampLight, k.windowWarm);
        pool(c, x, y - 7, 812, 79, k.metalLit, 0.14);
      },
      { res: res * 0.81 }
    );
    if (o.rail !== false) {
      const route = Path.through(
        [
          { x: -365, y: y - 178 },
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
      this.rail = new Skyrail(R, route, { ground: y, res, piers: 16, scale: (u) => 0.24 + 2.38 * (u - 0.31) ** 2 });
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
            const bg = day ? k.tower : k.towerSide;
            pool(c, 0, 18, w * 0.73, 55, bg, 0.76);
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
            const count = i === 0 ? 1 : Math.floor(rnd() * 2 + 1);
            for (let j = 0; j < count; j++) {
              const tx = side * ((j + 0.23 + rnd() * 0.52) / count - 0.5) * w * 0.75,
                r = 31 + rnd() * (i ? 69 : 29);
              const h = 56 + rnd() * i * 75;
              c.save();
              c.translate(tx, -14);
              paintTerrace(c, R, r, h, { floors: Math.ceil(h / (28 + r * 0.49)), seed: seed + side * i * 11 + j });
              c.restore();
            }
            paintQuay(c, R, w, 39 + 14 * i, seed + side * 14 + i);
            c.restore();
          }
        }
      },
      { res: res * 0.72 }
    );
  }

  draw(st: Stage, t: number, o: { blur?: number; depth?: number; train?: number } = {}) {
    const depth = o.depth ?? 3.26,
      blur = o.blur ?? 0.52,
      k = this.R.c,
      y = this.sky.y;
    this.sky.draw(st, t);
    st.sprite(this.ridge, 0, 0, { depth: depth * 1.68, blur: blur + 0.23, haze: 0.09 });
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
