// Distant planes for a window, a terrace or an outdoor shot. The
// skyline and the rail each own their reflections at the water's edge.
import { clamp, lerp, mod, mulberry32, noise2, pointAtLength, smoothstep, type V2 } from '../engine/util';
import { pack, polyPath, rr, type Art, type Illustration, type Pt } from './art';
import { css, litBy, mixs } from './color';
import { band, pool, strip, type C2 } from './finish';
import type { Rig } from './light';
import { drawSun, StarField } from './live';
import { Path } from './motion';
import { bakeAt, drawGlints, ell, lgrad, paintWaterline, rgrad } from './props';
import { firMark, Garden, paintCloud, paintLake, paintRidge, planted, planting } from './nature';
import { paintRange } from './peaks';
import type { Stage } from './stage';
import { paintShine, paintSkyline, type Shine } from './towers';
import { paintFolk } from './folk';
import { densityOf } from './stamps';

export interface SkyOptions {
  /** World y of the far shore. */
  horizon?: number;
  /** Sun centre and radius, or false for a clear view. */
  sun?: (V2 & { r?: number }) | false;
  seed?: number;
  /** Scale of the baked textures, e.g. .7 behind glass. */
  res?: number;
}

/** A sky with the horizon tied to the camera, heaped clouds on both sides of the view,
 * thin level ones across it and the sun or first stars behind them. */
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
    // Heaps of unequal size, lit from over the opening between them. By night the greater group stands where the last
    // light is and takes its colour; the other keeps closer to the sky.
    const heaps = [
      { w: 1420, h: 118, side: 1, of: [[0.82, 1], [0.9, 0.56], [0.67, 0.62], [0.55, 0.3], [0.3, 0.86], [0.2, 0.5], [0.05, 0.6]] },
      { w: 1330, h: 158, side: -1, of: [[0.5, 1], [0.38, 0.74], [0.27, 0.5], [0.15, 0.28], [0.64, 0.7], [0.78, 0.9], [0.92, 0.6]] },
    ] as const;
    heaps.forEach(({ w, h: low, side, of }, i) => {
      const h = low * (day ? 1 : 1.46);
      // The nearer group takes the last light all over, the other the sky's, and both turn rose at the foot.
      const lit = day ? mixs(k.cloudLit, k.lampLight, 0.3) : i ? mixs(k.cloudLit, k.paper, 0.14) : mixs(k.cloud, k.cloudLit, 0.42),
        base = day ? mixs(mixs(k.cloud, k.cloudLit, 0.3), k.skyMid, 0.24) : mixs(k.cloud, k.cloudLit, i ? 0.5 : 0.2);
      this.clouds.push(
        bakeAt(
          w,
          h + 110,
          0,
          h,
          (c) => {
            // The last light lies along the horizon under the heaps.
            if (!day) pool(c, w * (i ? 0.4 : 0.62), 4, w * 0.36, 78, k.skyLow, i ? 0.8 : 0.42);
            for (const [at, size] of [...of].sort((a, b) => b[1] - a[1])) {
              const high = h * 0.94 * size,
                wide = Math.min(w, high * (2.1 + 0.5 * size));
              c.save();
              c.translate(clamp(at * w - wide / 2, 0, w - wide), -high * 0.96);
              paintCloud(c, wide, high, R, { seed: seed + Math.round(at * 90) + 7 * i, edge: day ? 0.24 : -0.8, light: [side * (day ? 1 : 0.4), day ? -0.55 : -1], base, lit });
              c.restore();
            }
          },
          { res }
        )
      );
    });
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
      top: day ? mixs(k.skyTop, k.slotDim, 0.22) : mixs(k.skyTop, k.skyMid, 0.5),
      bottom: day ? k.skyLow : mixs(k.skyMid, k.haze, 0.62),
      yTop: b - Math.max(313, y),
      yBottom: b - 57,
      horizon: { y: b - 40, width: day ? 105 : 74, color: day ? k.lampLight : k.skyLow, k: day ? 0.15 : 0.4 },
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
      st.sprite(this.clouds[i]!, [-420, 985, 0][i]! + shift * (i < 2 ? 0.4 : 1), y - [122, 112, day ? 157 : 96][i]!, {
        depth: 11 - i,
        haze: 0,
        alpha: i === 2 ? 0.42 : day ? 0.92 : 1,
        sy: i < 2 ? 1 : day ? 0.786 : 0.68,
      });
    }
  }
}

// Foot and its reflection turn together about the centre of the ellipse.
export const quayInset = (w: number, h: number) => Math.min(h * 0.22, w * 0.038);

/** A planted quay with an illuminated lip. Local origin at the water
 * below its centre, width w and garden height h. */
export function paintQuay(c: C2, R: Rig, w: number, h: number, seed = 2, garden = new Garden(densityOf(c), R)) {
  const k = R.c,
    rnd = mulberry32(seed),
    r = w / 2,
    d = quayInset(w, h),
    day = R.night < 0.45;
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
  // A tree stays a tree: a deeper bank has more ranks of them, hardly larger ones.
  const tree = h > 36 ? 36 + (h - 36) * 0.3 : h, ranks = h > 60 ? [0.38, 0.2, 0] : h > 46 ? [0.26, 0] : [0.16, 0];
  for (const back of ranks) {
    const near = !back;
    for (const u of planted(rnd, r * (0.9 - 0.24 * back), tree * (near ? 0.4 : 0.52))) {
      const v = Math.sqrt(Math.max(0, 1 - (u / r) ** 2)),
        size = tree * Math.min(1, v * 1.1) * (near ? 0.2 + 0.2 * rnd() : 0.3 + 0.3 * rnd());
      garden.crown(u, near ? v * d * 0.5 : -back * h * v, size, rnd() * 997, planting(R, Math.round(2 * (near ? rnd() ** 1.3 : 0.5 * rnd())) / 2));
    }
    garden.set(c);
    // The lamps stand between the two ranks, so they light the back one and draw the front one's edge.
    for (let i = 0; i < (near ? 0 : w / 60); i++) {
      const u = (rnd() - 0.5) * w * 0.8;
      if (!day) pool(c, u, -0.5 * back * h, tree * 0.44, tree * 0.36, k.windowWarm, 0.5);
    }
  }
  c.restore();
  // Lamps among the leaves, in twos and threes. By day they are out.
  for (let i = 0; i < (day ? 0 : w / 40); i++) {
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
  const lip = (wide: number, tone: string) => {
    c.beginPath();
    c.ellipse(0, -d * 1.47, r, d, 0, 0, Math.PI);
    c.lineWidth = wide;
    c.strokeStyle = tone;
    c.stroke();
  };
  if (!day) lip(2.4 + d * 0.34, css(k.windowWarm, 0.3));
  lip(1.1 + d * 0.1, day ? mixs(k.deckLit, k.paper, 0.5) : mixs(k.windowWarm, k.lampLight, 0.5));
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

export interface TerraceOptions {
  floors?: number;
  seed?: number;
  /** How round the decks look: the depth of a ring over its width, at the foot. */
  pitch?: number;
  /** How high above the foot the viewer's eye is. Floors over it arch and show their lit ceilings, floors under it show
   * their decks, as on a balcony beside the camera. Without it all of them are seen from above, as far below us. */
  eye?: number;
  /** Share one garden between several terraces. */
  garden?: Garden;
}

/** Round balconies, lit rooms behind glass and planted roofs, centred at the foot. Adapt the number of storeys to a
 * balustrade or to a city block. The larger a floor is drawn, the more there is to see in its rooms. */
export function paintTerrace(c: C2, R: Rig, radius: number, h: number, o: TerraceOptions = {}) {
  if (!(radius > 0 && h > 0)) return;
  const k = R.c,
    seed = o.seed ?? 26,
    rnd = mulberry32(seed),
    beds = o.garden ?? new Garden(densityOf(c), R),
    day = R.night < 0.45,
    eye = o.eye,
    n = Math.max(1, Math.round(o.floors ?? 3)),
    dy = h / n,
    pitch = clamp(o.pitch ?? 0.118, 0.01, 1);
  // Deep blue slabs that turn through the light in flat plates, up to the rose of the low sky.
  // By day they are cream in the sun and blue in the shade, and the glass is deeper than the walls.
  const clay = mixs(k.tower, k.towerEdge, day ? 0.62 : 0.32),
    wall = day ? mixs(clay, k.paper, 0.4) : mixs(clay, k.cloud, 0.3),
    dark = day ? mixs(k.tower, k.skyTop, 0.4) : mixs(wall, k.towerSide, 0.62),
    pale = day ? mixs(wall, mixs(k.paper, k.windowWarm, 0.12), 0.8) : mixs(wall, k.metalLit, 0.5),
    rose = day ? mixs(k.paper, k.windowWarm, 0.24) : mixs(pale, k.skyLow, 0.46),
    ink = mixs(k.towerSide, k.tower, 0.4),
    gold = day ? mixs(k.skyTop, k.tower, 0.4) : k.windowWarm,
    cream = day ? mixs(k.windowWarm, k.paper, 0.4) : mixs(k.lampLight, k.paper, 0.3),
    peach = day ? mixs(k.skyTop, k.skyMid, 0.5) : mixs(k.windowWarm, k.skyLow, 0.42),
    glass = day ? mixs(k.skyTop, k.towerSide, 0.45) : mixs(k.tower, k.cloud, 0.36);
  // How far the near half of a level ring hangs below its ends. Over the eye it arches instead.
  const sag = (y: number, r: number) => (eye ? r * pitch * clamp((y + eye) / eye, -1.5, 1) : Math.min(dy * 0.39, r * pitch));
  const half = (p: Path2D, y: number, r: number, b: number, back = false, far = false) =>
    p.ellipse(0, y, r, Math.abs(b), 0, back ? Math.PI : 0, back ? 0 : Math.PI, b < 0 !== (back !== far));
  const between = (y0: number, y1: number, r: number) => {
    const p = new Path2D();
    half(p, y0, r, sag(y0, r));
    half(p, y1, r, sag(y1, r), true);
    p.closePath();
    return p;
  };
  const plates = (r: number, m: number) => {
    const g = c.createLinearGradient(-r, 0, r, 0),
      at = (j: number) => (1 - Math.cos((j * Math.PI) / m)) / 2;
    for (let j = 0; j < m; j++) {
      const u = clamp((at(j) + at(j + 1)) / 2 + (j % 2 ? 0.045 : -0.045)),
        tone = u < 0.5 ? mixs(dark, wall, u * 2) : u < 0.8 ? mixs(wall, pale, (u - 0.5) / 0.3) : mixs(pale, rose, (u - 0.8) / 0.2);
      g.addColorStop(at(j), tone);
      g.addColorStop(at(j + 1), tone);
    }
    return g;
  };

  // A floor of rooms round a drum, from the ceiling y0 to the floor y1. Each bay is a thing of its own: a doorway into a
  // brighter room, pictures, shelves, a winter garden, or glass with the lights low.
  const rooms = (y0: number, y1: number, r: number) => {
    const tall = y1 - y0,
      close = tall > 60,
      m = Math.round(clamp(r / (tall * 0.17), close ? 5 : 7, 15)),
      b0 = sag(y0, r),
      b1 = sag(y1, r),
      x = (j: number) => -r * Math.cos((j * Math.PI) / m),
      at = (u: number, v: number) => {
        const q = Math.sqrt(Math.max(0, 1 - (u / r) ** 2));
        return lerp(y0 + b0 * q, y1 + b1 * q, v);
      },
      box = (p: Path2D, u0: number, u1: number, v0: number, v1: number) => {
        p.moveTo(u0, at(u0, v0)); p.lineTo(u1, at(u1, v0)); p.lineTo(u1, at(u1, v1)); p.lineTo(u0, at(u0, v1)); p.closePath();
      },
      arch = (p: Path2D, u0: number, u1: number, v0: number) => {
        const s = (u1 - u0) / 2, mid = u0 + s, high = Math.min(s, tall * 0.2), top = at(mid, v0) + high;
        p.moveTo(u0, at(u0, 1)); p.lineTo(u0, top); p.ellipse(mid, top, s, high, 0, Math.PI, 0); p.lineTo(u1, at(u1, 1)); p.closePath();
      },
      inks = new Map<string, Path2D>(),
      on = (tone: string) => { let p = inks.get(tone); if (!p) inks.set(tone, (p = new Path2D())); return p; },
      lay = () => { for (const [tone, p] of inks) { c.fillStyle = tone; c.fill(p); } inks.clear(); };
    const drum = between(y0, y1 + 1, r), top = Math.min(y0, y0 + b0), foot = Math.max(y1, y1 + b1) + 1,
      over = (fill: string | CanvasGradient) => { c.fillStyle = fill; c.fillRect(-r, top, 2 * r, foot - top); };
    c.save();
    c.clip(drum);
    // Seen small a floor is a row of panes, each with a light of its own: round windows or plain glass, most of them warm.
    const warm = rnd() < 0.7 || day, round = rnd() < 0.6;
    over(lgrad(c, -r, 0, r, 0, close
      ? [[0, ink], [0.05, mixs(ink, gold, 0.5)], [0.2, mixs(peach, gold, 0.5)], [0.5, gold], [0.78, mixs(gold, cream, 0.1)], [0.95, peach], [1, mixs(ink, peach, 0.5)]]
      : [[0, ink], [0.3, mixs(dark, warm ? peach : wall, 0.4)], [0.7, mixs(wall, warm ? peach : pale, 0.5)], [1, dark]]));
    const frame = css(mixs(peach, wall, 0.42), 0.9), shade = css(mixs(ink, peach, 0.24), 0.86), leaf = mixs(k.plant, ink, 0.36), leafLit = mixs(k.plant, k.plantLit, 0.4),
      books = [k.book1, k.book2, k.book3, k.book4].map((tone) => mixs(tone, peach, day ? 0.5 : 0.2)), arches: number[][] = [], dim = new Path2D();
    for (let j = 0; j < m; j++) {
      const u0 = x(j), u1 = x(j + 1), w = u1 - u0, pick = rnd(), one = rnd(), two = rnd();
      if (!close) {
        const p = on(pick < (warm ? 0.2 : 0.55) ? glass : !warm && pick < 0.84 ? mixs(glass, k.slot, 0.5) : pick < 0.66 ? gold : mixs(gold, cream, 0.75));
        if (round) arch(p, u0 + w * 0.13, u1 - w * 0.13, 0.2);
        else box(p, u0 + w * 0.06, u1 - w * 0.06, 0.08, 1);
      } else if (pick < 0.17) box(dim, u0, u1, 0, 1);
      else if (pick < 0.55) {
        const a = u0 + w * (0.14 + 0.16 * one), b = a + w * (0.5 + 0.16 * two), v = 0.24 + 0.08 * one;
        arch(on(frame), a - w * 0.06, b + w * 0.06, v - 0.035);
        arches.push([a, b, v]);
      } else if (pick < 0.72) {
        // Pictures under a wall light.
        box(on(css(peach, 0.8)), u0, u1, 0.1, 1);
        for (const [a, b, v, z] of [[0.14, 0.48, 0.3, 0.52], [0.56, 0.84, 0.28 + 0.1 * one, 0.42 + 0.06 * two], [0.56, 0.78, 0.5 + 0.06 * one, 0.66]] as const) {
          box(on(frame), u0 + w * a, u0 + w * b, v, z);
          box(on(j % 2 ? css(k.slot, 0.7) : css(cream, 0.9)), u0 + w * (a + 0.03), u0 + w * (b - 0.03), v + 0.014, z - 0.014);
        }
      } else if (pick < 0.86) {
        // Shelves of books.
        box(on(shade), u0 + w * 0.06, u1 - w * 0.06, 0.16, 1);
        for (let row = 0; row < 5; row++) {
          const v = 0.19 + row * 0.15;
          for (let u = u0 + w * 0.1; u < u1 - w * 0.14; ) {
            const wide = w * (0.03 + 0.04 * rnd()), high = 0.07 + 0.045 * rnd();
            if (rnd() < 0.86) box(on(books[Math.floor(4 * rnd())]!), u, u + wide * 0.86, v + 0.125 - high, v + 0.125);
            u += wide;
          }
          box(on(css(cream, 0.8)), u0 + w * 0.08, u1 - w * 0.08, v + 0.125, v + 0.137);
        }
      } else {
        // Palms and hanging plants against the light.
        for (let q = 0; q < 9; q++) {
          const p = on(q % 3 ? leaf : leafLit), u = u0 + w * (0.24 + 0.52 * rnd()), up = q < 6, root = up ? at(u, 1) : at(u, 0), len = tall * (up ? 0.5 + 0.34 * rnd() : 0.26 + 0.2 * rnd()), lean = (rnd() - 0.5) * w * 0.9;
          const tip = up ? root - len : root + len, mid = (root + tip) / 2 + (up ? -len * 0.22 : 0), thick = tall * 0.045;
          p.moveTo(u, root);
          p.quadraticCurveTo(u + lean * 0.2 - thick, mid, u + lean, tip);
          p.quadraticCurveTo(u + lean * 0.4 + thick, mid + thick, u, root);
          p.closePath();
        }
      }
    }
    lay();
    // Through each doorway another room, brightest at its ceiling.
    for (const [a, b, v] of arches as [number, number, number][]) {
      const p = new Path2D();
      arch(p, a, b, v);
      c.fillStyle = lgrad(c, 0, y0 + tall * 0.3, 0, y1, [[0, cream], [0.4, mixs(cream, gold, 0.4)], [1, gold]]);
      c.fill(p);
      arch(on(css(gold, 0.55)), lerp(a, b, 0.24), lerp(a, b, 0.62), v + 0.2);
      arch(on(css(cream, 0.9)), lerp(a, b, 0.3), lerp(a, b, 0.6), v + 0.24);
    }
    lay();
    // The ceiling is bright, and the floor lies in the shade of what stands on it.
    over(lgrad(c, 0, y0, 0, y1, [[0, css(cream, day ? 0 : 0.7)], [0.1, css(k.lampLight, day ? 0 : 0.2)], [0.26, css(gold, 0)], [0.56, css(ink, 0)], [1, css(mixs(ink, k.warmLight, 0.3), day ? 0.3 : 0.66)]]));
    if (close) {
      c.fillStyle = lgrad(c, 0, y0, 0, y1, [[0, glass], [0.5, mixs(glass, ink, 0.4)], [1, ink]]);
      c.fill(dim);
      // Lamps let into it wash down the walls.
      if (!day) for (let i = 0, q = m * 2; i < q; i++) { const u = -r * Math.cos(((i + 0.5) * Math.PI) / q); pool(c, u, at(u, 0.04), r * 0.07, tall * 0.4, k.lampLight, 0.24); }
      if (b0 < 0) {
        const p = new Path2D();
        half(p, y0, r, b0);
        half(p, y0 - b0 * 0.2, r, b0 * 0.36, true);
        c.fillStyle = css(mixs(gold, cream, 0.5), day ? 0.3 : 0.95);
        c.fill(p);
        const spots = new Path2D();
        for (let i = 0; i < m * 2; i++) { const u = -r * 0.9 * Math.cos(((i + 0.5) * Math.PI) / m / 2), v = at(u, 0) - b0 * 0.3; spots.moveTo(u + r * 0.016, v); spots.ellipse(u, v, r * 0.016, r * 0.006, 0, 0, Math.PI * 2); }
        c.fillStyle = k.paper;
        c.fill(spots);
      }
      for (let i = 0, q = Math.round(m * 0.7); i < q; i++) {
        const u = r * 0.84 * (((i + 0.5) / q) * 2 - 1) + r * 0.05 * (rnd() - 0.5), v = at(u, 0.14 + 0.14 * rnd()), s = tall * 0.034, p = on(mixs(ink, k.windowWarm, day ? 0.1 : 0.34));
        on(css(ink, 0.7)).rect(u - 0.6, at(u, 0), 1.2, v - at(u, 0));
        p.moveTo(u + s * 1.6, v); p.ellipse(u, v, s * 1.6, s * 1.4, 0, 0, Math.PI, true); p.closePath();
        if (day) continue;
        pool(c, u, v + s, tall * 0.24, tall * 0.18, cream, 0.7);
        const bulb = on(k.paper);
        bulb.moveTo(u + s, v); bulb.ellipse(u, v, s, s * 0.4, 0, 0, Math.PI);
      }
      lay();
    }
    // Pillars between the bays, dark to the sky and gold to the room, with a tube of light on a few.
    const tubes: [number, number][] = [];
    for (let j = 0; j <= m; j++) {
      const u = x(j), post = (j + (seed % 2)) % (close ? 2 : 3) === 0, turn = Math.sin((j * Math.PI) / m), w = Math.max(0.8, turn * r * (post ? 0.07 : 0.012) + 0.6);
      box(on(mixs(dark, wall, 0.3)), u - w / 2, u + w / 2, 0, 1);
      if (close && j < m) { const g = (u + x(j + 1)) / 2; box(on(css(dark, 0.55)), g - 0.7, g + 0.7, 0, 1); }
      if (!post || !j || j === m) continue;
      if (!day) box(on(css(mixs(rose, gold, 0.4), 0.85)), u + w * 0.26, u + w * 0.5, 0, 1);
      if (close) box(on(mixs(wall, pale, 0.3)), u - w * 0.1, u + w * 0.26, 0, 1);
      if (rnd() < 0.7) tubes.push([u, w]);
    }
    lay();
    if (!day && tall > 26) for (const [u, w] of tubes) strip(c, u - w * 0.3, at(u, 0.2), w * 0.3, tall * 0.56, k.lampLight, k.paper);
    // The evening sky in the glass near both turns, and a few level reflections across it.
    over(lgrad(c, -r, 0, r, 0, [[0, css(k.slot, day ? 0 : 0.34)], [0.1, css(k.slot, 0)], [0.92, css(k.slot, 0)], [1, css(k.slot, day ? 0 : 0.24)]]));
    if (close) {
      const p = on(css(k.paper, 0.09));
      for (let i = 0; i < 4; i++) {
        const u = r * (rnd() * 1.5 - 0.8), w = r * (0.03 + 0.09 * rnd());
        p.moveTo(u, top); p.lineTo(u + w, top); p.lineTo(u + w - tall * 0.3, foot); p.lineTo(u - tall * 0.3, foot); p.closePath();
      }
      lay();
    }
    c.restore();
  };

  // Shrubs of every size along a rim, a few small trees among them, and here and there a clump over the edge.
  const garden = (y: number, a: number, b: number, j: number) => {
    const rng = mulberry32(seed + 27 * j),
      room = Math.min(0.3 * dy, 0.24 * a),
      p = room > 24 ? 24 + (room - 24) * 0.12 : room;
    if (p < 3) return;
    const rim = (x: number) => Math.sqrt(Math.max(0, 1 - (x / (a * 1.02)) ** 2));
    for (const front of [false, true])
      for (const x of planted(rng, a * 0.99, p * (front ? 0.62 : 0.86))) {
        const size = p * (front ? 0.26 + 0.42 * rng() ** 1.4 : 0.5 + 0.5 * rng());
        const tone = planting(R, Math.round(2 * (front ? rng() : 0.6 * rng())) / 2);
        // Seen from below only what stands at the rim shows, seen from above the far rank stands behind the near one.
        const at = y + b * rim(x) * (b < 0 ? 1 : front ? 0.94 : -0.2);
        if (!front && room > 24 && rng() < 0.22) beds.tree(x, at + p * 0.2, p * (0.6 + 0.3 * rng()), rng() * 997, tone);
        else beds.crown(x, at + (b < 0 ? p * 0.16 : 0), size, rng() * 997, tone);
      }
    beds.set(c);
    if (day) return;
    const spark = mulberry32(seed + 27 * j + 13);
    for (const x of planted(spark, a * 0.94, p * 3.2)) {
      const v = y + b * rim(x) * 0.9 - p * 0.16;
      pool(c, x, v, p * 0.9, p * 0.7, k.windowWarm, 0.7);
      c.fillStyle = k.lampLight;
      c.fill(ell(x, v, Math.max(0.7, p * 0.06), Math.max(0.8, p * 0.07)));
    }
  };

  // The light of each floor stands round it in the night air.
  if (!day) for (let i = 0; i < n; i++) for (const u of [-0.84, 0.84]) pool(c, u * radius, -h + (i + 0.6) * dy, Math.min(0.36 * radius, dy * 0.8), dy * 0.7, k.windowWarm, 0.4);
  for (let i = 0; i < n; i++) {
    const y = -h + i * dy,
      a = radius * (i === n - 1 ? 1.06 : i === 0 && n > 1 ? 0.94 : 1),
      A = 1.09 * a,
      r = eye ? a * 0.86 : a,
      thick = Math.min(0.2 * dy, 0.24 * a),
      under = y + thick,
      b0 = sag(y, A),
      b1 = sag(under, A),
      line = Math.max(1, thick * 0.16);
    if (b1 < 0) {
      // From below: the ceiling of the balcony in the light of a ring let into it.
      const soffit = ell(0, under, A, -b1), ring = new Path2D();
      ring.ellipse(0, under, A * 0.985, -b1 * 0.985, 0, 0, Math.PI * 2);
      ring.moveTo(A * 0.93, under);
      ring.ellipse(0, under, A * 0.93, -b1 * 0.8, 0, 0, Math.PI * 2, true);
      c.save();
      c.clip(soffit);
      c.fillStyle = lgrad(c, -A, 0, A, 0, day ? [[0, dark], [1, pale]] : [[0, mixs(dark, k.skyLow, 0.2)], [0.5, mixs(wall, k.skyLow, 0.5)], [1, mixs(rose, k.windowWarm, 0.4)]]);
      c.fillRect(-A, under + b1, 2 * A, -2 * b1);
      if (!day) {
        c.lineJoin = 'round';
        for (const [w, alpha] of [[7, 0.2], [4, 0.26], [2, 0.4]] as const) {
          c.strokeStyle = css(k.windowWarm, alpha);
          c.lineWidth = line * w;
          c.stroke(ring);
        }
      }
      c.fillStyle = day ? mixs(pale, k.paper, 0.6) : cream;
      c.fill(ring);
      c.restore();
    }
    rooms(under, y + dy, r);
    if (b0 > 0) {
      // The deck, in front of the rooms that stand on it.
      const deck = new Path2D(), foot = eye && i ? r : 0;
      half(deck, y, A, b0);
      if (foot) {
        const t = Math.acos(foot / A);
        deck.ellipse(0, y, A, b0, 0, Math.PI, Math.PI + t);
        half(deck, y, foot, sag(y, foot), true);
        deck.ellipse(0, y, A, b0, 0, 2 * Math.PI - t, 2 * Math.PI);
      } else half(deck, y, A, b0, true, true);
      deck.closePath();
      c.fillStyle = lgrad(c, -A, y, A, y, [[0, dark], [0.6, mixs(wall, k.leafMid, 0.34)], [1, dark]]);
      c.fill(deck);
    }
    garden(y, a, b0, i);
    const lip = new Path2D();
    half(lip, y, A, b0);
    half(lip, under, A, b1, true);
    lip.closePath();
    c.fillStyle = plates(A, thick > 14 ? 13 : 7);
    c.fill(lip);
    const edge = (at: number, b: number, w: number, tone: string) => {
      const p = new Path2D();
      half(p, at, A, b);
      c.strokeStyle = tone;
      c.lineWidth = w;
      c.stroke(p);
    };
    edge(y, b0, Math.max(0.7, thick * 0.05), css(mixs(pale, k.paper, 0.5), 0.8));
    if (b1 >= 0) {
      // From above: a line of light under the lip, and its glow on the slab.
      if (!day) {
        c.save();
        c.clip(lip);
        for (const [w, alpha] of [[6, 0.16], [3.4, 0.24]] as const) edge(under, b1, line * w, css(k.windowWarm, alpha));
        c.restore();
      }
      edge(under, b1, line, day ? css(dark, 0.6) : mixs(k.lampLight, k.windowWarm, 0.3));
    } else {
      if (thick > 14) edge(y + thick * 0.8, sag(y + thick * 0.8, A), thick * 0.05, css(dark, 0.55));
      edge(under, b1, Math.max(0.8, thick * 0.05), css(dark, 0.7));
    }
  }
  if (!o.garden) beds.done();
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
      const pale = R.night < 0.45 ? 0 : 1, side = mixs(k.deck, k.haze, 0.42 * pale), top = mixs(k.deckLit, k.paper, 0.5 * pale);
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
        [0, 25, k.towerSide], [0, 19, side], [0, 5, top],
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

/** A small ferry, bow to the right, with its wake and its lights in the water. Origin amidships at the waterline. */
function paintBoat(c: C2, R: Rig) {
  const k = R.c, day = R.night < 0.45,
    hull = day ? mixs(k.tower, k.skyTop, 0.3) : mixs(k.towerSide, k.tower, 0.6),
    house = day ? k.paper : mixs(k.towerEdge, k.paper, 0.4),
    pane = day ? mixs(k.skyTop, k.towerSide, 0.4) : k.lampLight,
    foam = mixs(k.waterLit, k.paper, 0.6);
  // The wake opens behind it and thins out.
  c.fillStyle = lgrad(c, -128, 0, -20, 0, [[0, css(foam, 0)], [0.6, css(foam, 0.24)], [1, css(foam, 0.7)]]);
  c.fill(new Path2D('M-22-1C-60-2-96 1-128 4C-96 3.4-60 1.6-24 1.6Z'));
  c.fill(new Path2D('M-24 1.4C-60 4-92 9-122 15C-88 11-56 7-22 3.4Z'));
  const body = (c: C2) => {
    c.fillStyle = hull;
    c.fill(new Path2D('M-27-8L33-9.5C31-5 27-1.4 22 0L-22 0C-25-2-27-5-27-8Z'));
    c.fillStyle = day ? k.paper : k.windowWarm;
    c.fill(new Path2D('M-26.8-6.4L31.6-7.6L31-6.2L-26.4-5Z'));
    c.fillStyle = house;
    c.fill(rr(-21, -16.6, 41, 8.4, [2.4, 5, 0, 0]));
    c.fill(rr(-12, -22.4, 21, 6.4, [2, 4, 0, 0]));
    c.fillStyle = mixs(house, k.towerSide, 0.36);
    c.fillRect(-22, -17.4, 44, 1.5);
    c.fillStyle = pane;
    for (let i = 0; i < 6; i++) c.fillRect(-18.4 + i * 6, -14.4, 4, 3.6);
    for (let i = 0; i < 3; i++) c.fillRect(-9.6 + i * 6, -20.6, 4.4, 2.8);
    c.fillStyle = hull;
    c.fillRect(-3, -29, 1, 7);
    c.fillStyle = day ? k.warn : k.paper;
    c.fill(ell(-2.5, -28.6, 1.2, 1.2));
  };
  paintWaterline(c, 76, 30, body, { seed: 5, alpha: 0.56, stretch: 0.72, ripple: 1.4 });
  if (day) return;
  for (let i = 0; i < 6; i++) pool(c, -16.4 + i * 6, 11, 2.4, 13, k.lampLight, 0.5);
}

/** Layered waterfront. The baked planes carry the architecture, quays
 * and ripples. Live lamps and reflections share the planes they sit on. */
export class Vista {
  readonly sky: Horizon;
  readonly rail?: Skyrail;
  private ridge: Art;
  private lake: Art;
  private city: Art;
  /** The islands beyond the boats and those in front of them. */
  private banks: Art[];
  private boat: Art;
  private beam?: Art;
  private lamps?: StarField;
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
        // One great mountain off the middle with lower ones beside it, far hills in the sky's own colour behind them and
        // wooded ones in front.
        const v = clamp((x + 480) / 2880, 0.3, 0.76),
          rock = day ? mixs(k.hill, k.skyTop, 0.4) : mixs(k.skyMid, k.hill, 0.5),
          glow = day ? mixs(k.hillLit, k.skyMid, 0.36) : mixs(rock, mixs(k.cloud, k.cloudLit, 0.3), 0.5),
          air = { ...R, c: { ...k, hillFar: day ? rock : mixs(rock, k.haze, 0.4) } };
        c.save();
        c.translate(-480, y - 226);
        paintRange(c, 2880, 232, air, {
          seed,
          sun: 1.3,
          peaks: [[v - 0.045, 0.98], [v + 0.05, 0.52], [v + 0.13, 0.4], [v - 0.15, 0.46], [v - 0.24, 0.6], [v + 0.24, 0.58], [v + 0.36, 0.42], [v - 0.36, 0.44], [v + 0.5, 0.56], [v - 0.5, 0.5]],
          base: rock,
          lit: glow,
        });
        c.restore();
        for (let i = 0; i < 2; i++) {
          // They stand only in the opening, and run out at both ends behind the first towers.
          const high = i ? 74 : 112, wide = i ? 1180 : 1500, hills: Pt[] = [[0, 1]];
          for (let u = 0.05, n = 0; u < 0.97; n++) {
            const out = clamp(Math.min(u, 1 - u) / 0.2), open = clamp(Math.abs(u - 0.5) / 0.3);
            hills.push([u, 1 - out * (0.34 + 0.62 * open) * (n % 2 ? 0.42 + 0.2 * rnd() : 0.8 + 0.2 * rnd())]);
            u += (0.03 + 0.045 * rnd()) * (2880 / wide);
          }
          hills.push([1, 1]);
          c.save();
          c.translate(x - wide * 0.5, y - high + 4);
          const body = day ? mixs(rock, k.leafMid, 0.1 + 0.14 * i) : mixs(rock, k.hill, 0.12 + 0.24 * i);
          paintRidge(c, wide, high, R, { seed: seed + 11 * i + 3, knots: hills, base: body, lit: mixs(body, glow, 0.3), sun: 0.9, forest: i ? 10 : 0 });
          c.restore();
        }
      },
      { res: 0.72 * res }
    );
    // Some of the valley's lamps twinkle.
    const open = (spires ? 330 : 280) * 0.56;
    if (!day) this.lamps = new StarField({ seed: seed + 5, n: 30, x: x - open, y: y - 60, w: 2 * open, h: 50, size: [0.7, 1.7], sparkle: 0 });
    const water = Math.ceil(clamp(o.waterHeight ?? 970, 0, 970)),
      shine = day ? 0.24 : 1; // of windows and lamps in the water
    let shines: Shine[] = [];
    this.city = bakeAt(
      2760,
      610,
      420,
      610 - y,
      (c) => {
        // The town in the valley, where the towers leave the view open: streets of lamps that climb the slopes, thickest
        // near the water, in a haze that pales from gold through rose to the blue of the night.
        // (Numbers of their own, so the gardens below stand where they do by day.)
        const spark = mulberry32(seed + 211), half = (spires ? 330 : 280) * 0.66;
        const town = () => {
          for (const [u, rx, ry, a] of [[0, 1.7, 104, 0.8], [-0.34, 0.8, 62, 0.8], [0.4, 0.6, 46, 0.7]] as const) {
            c.save();
            c.translate(x + u * half, y - 2);
            c.scale(rx * half, ry);
            c.fillStyle = rgrad(c, 0, 0, 1, [[0, css(k.lampLight, a)], [0.24, css(mixs(k.windowWarm, k.skyLow, 0.4), 0.74 * a)], [0.5, css(k.cloudLit, 0.36 * a)], [0.76, css(k.cloud, 0.16 * a)], [1, css(k.cloud, 0)]]);
            c.fillRect(-1, -1, 2, 1.1);
            c.restore();
          }
          const lamps = [new Path2D(), new Path2D(), new Path2D()];
          for (let j = 0; j < 60; j++) {
            const up = 6 + 84 * spark() ** 1.6,
              wide = 50 + 190 * spark(),
              from = x + (spark() - 0.5) * 2 * half - wide / 2,
              slope = (spark() - 0.5) * 0.16,
              bow = 9 * (spark() - 0.5);
            for (let u = 0; u < wide; u += 2.4 + 9 * spark() ** 2) {
              const side = 1 - Math.abs(from + u - x) / half;
              if (spark() > 2.6 * side || noise2((from + u) * 0.03, j * 3.7, seed) < 0.3) continue;
              const s = 1.3 + 1.9 * spark() ** 2, v = y - up + u * slope + bow * Math.sin((u / wide) * Math.PI);
              if (s > 2.9) pool(c, from + u, v, 10, 10, k.lampLight, 0.5);
              lamps[spark() < 0.3 ? 0 : spark() < 0.5 + up * 0.006 ? 1 : 2]!.rect(from + u, v, s, s);
            }
          }
          [css(k.windowWarm, 0.95), css(mixs(k.lampLight, k.paper, 0.3), 0.8), k.paper].forEach((tone, i) => { c.fillStyle = tone; c.fill(lamps[i]!); });
        };
        shines = paintSkyline(c, R, {
          from: -420,
          to: 2340,
          y: y - 4,
          height: 430,
          centre: x,
          gap: spires ? 330 : 280,
          seed,
          ranks: 4,
          behind: day ? undefined : town,
        });
        c.fillStyle = k.deck;
        c.fillRect(-420, y - 5, 2760, 5);
        for (let u = -420; u < 2340; u += 4 + 15 * rnd() + 60 * rnd() ** 8) {
          const wide = 1.4 + 9 * rnd() ** 3;
          strip(c, u, y - 4.4, wide, 1.5 + 0.8 * rnd(), rnd() < 0.12 ? k.slot : k.lampLight, k.paper, 0.45 + 0.55 * rnd());
        }
      },
      { res }
    );
    // The water is soft and the city is full of fine light, so each has its own scale.
    this.lake = bakeAt(
      2760,
      Math.max(8, water + 2),
      420,
      2 - y,
      (c) => {
        const sun = this.sky.sun;
        c.save();
        c.translate(-420, y - 2);
        paintLake(c, 2760, 974, R, {
          seed,
          sun: sun ? (sun.x + 420) / 2760 : null,
          base: day ? mixs(k.towerSide, k.screenGlow, 0.45) : mixs(k.tower, k.structLit, 0.82),
          lit: day ? k.windowWarm : k.waterLit,
        });
        c.restore();
        if (!day) {
          // The last of the sky lies along the far shore, and the lit town below its own lamps. These have draws of their
          // own, so that the banks stand in the same places by day and by night.
          const spark = mulberry32(seed + 307);
          c.fillStyle = lgrad(c, 0, y, 0, y + 150, [[0, css(k.skyLow, 0.34)], [0.3, css(k.cloud, 0.3)], [1, css(k.cloud, 0)]]);
          c.fillRect(-420, y, 2760, 150);
          pool(c, x, y, open * 1.7, 120, k.windowWarm, 0.44);
          for (let i = 0; i < 13; i++) shines.push({ x: x + (spark() + spark() - 1) * open * 1.2, w: 9 + 26 * spark(), h: 90 + 200 * spark(), tone: i % 3 ? k.windowWarm : k.lampLight });
          // Long level ripples pick up the blue of the towers, fewer and wider toward us.
          for (const [tone, alpha, n] of [[k.waterLit, 0.24, 90], [mixs(k.waterLit, k.paper, 0.4), 0.3, 40], [k.towerSide, 0.24, 80]] as const) {
            const p = new Path2D();
            for (let i = 0; i < n; i++) {
              const v = spark() ** 1.4, at = y + 12 + v * 560, l = (30 + 190 * v) * (0.3 + 0.9 * spark()), t = 0.8 + 3.4 * v * (0.4 + 0.6 * spark()), u = -420 + 2760 * spark();
              p.moveTo(u, at); p.quadraticCurveTo(u + l * 0.4, at - t, u + l, at); p.quadraticCurveTo(u + l * 0.6, at + t * 0.7, u, at);
            }
            c.fillStyle = css(tone, alpha);
            c.fill(p);
          }
        }
        paintShine(c, y, shines, { seed, alpha: shine });
      },
      { res: res * 0.66 }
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
    let garden: Garden | undefined;
    this.banks = [
      { rows: [0, 1], half: 700, up: 212, down: 290 },
      { rows: [2, 3], half: 1140, up: 216, down: 520 },
    ].map(({ rows, half, up, down }) => bakeAt(
      2 * half,
      up + Math.min(water, down),
      half - x,
      up - y,
      (c) => {
        const beds = (garden ??= new Garden(densityOf(c), R));
        for (const side of [-1, 1]) {
          for (const i of rows) {
            const w = 272 + 126 * i,
              u = x + side * (96 + 103 * i + w / 2 + rnd() * 64);
            const v = y + 27 + i * 49 + 31 * rnd();
            c.save();
            c.translate(u, v);
            pool(c, 0, 18, w * 0.67, 83, k.towerSide, 0.78);
            const bars = [k.netCyan, k.lampLight].map((tone) => ({ tone, at: [0, 1, 2, 3, 4].map(() => new Path2D()) }));
            for (let j = 0; j < 17; j++) {
              const p = (rnd() - 0.5) * w * 0.87,
                size = 7 + 6 * rnd();
              const { tone, at } = bars[rnd() > 0.75 ? 0 : 1]!;
              for (let l = 0; l < 50; l++) {
                const q = l / 50;
                at[Math.floor(5 * rnd() * (1 - q))]!.rect(p + rnd() * 4, q * 165, size * rnd(), 1.5 + 6 * rnd());
              }
              pool(c, p, 42, 11, 82, tone, 0.19 * shine);
            }
            for (const { tone, at } of bars) at.forEach((p, j) => { c.fillStyle = css(tone, 0.068 * (j + 0.5) * shine); c.fill(p); });
            // By night the far gardens sink into the blue, and only the near ones keep their green.
            const sink = day ? 0 : i < 2 ? 0.52 : 0.26,
              grove = { ...R, c: { ...k, plant: mixs(k.plant, k.towerSide, sink * 0.7), plantLit: mixs(k.plantLit, k.leafTealLit, sink), leafTealLit: mixs(k.leafTealLit, k.tower, sink * 0.6) } };
            const height = 39 + 14 * i;
            const d = quayInset(w, height);
            paintWaterline(
              c,
              w + 34,
              151 + 76 * i,
              (c) => {
                // A small district to a garden: a tall house of round floors, a broad low one beside it, and a third on the
                // wide near quays. Which of them stands in front changes from one to the next.
                const lead = rnd() < 0.5 ? -1 : 1, tall = 27 + 7 * i + 7 * rnd(), clear = height * (i > 1 ? 0.62 : 0.8);
                const homes = [
                  { at: lead * -0.16 - 0.1 * (rnd() - 0.5), r: tall, h: clear + 46 + 15 * i + 22 * rnd(), n: i > 1 ? 4 : 3, back: 5 },
                  { at: lead * 0.12 + 0.06 * (rnd() - 0.5), r: tall * (1.45 + 0.3 * rnd()), h: clear + 15 + 5 * i + 9 * rnd(), n: 2, back: 0 },
                  ...(i ? [{ at: lead * -0.33 + 0.05 * (rnd() - 0.5), r: tall * (1.05 + 0.3 * rnd()), h: clear + 6 + 8 * rnd(), n: i > 1 ? 2 : 1, back: 2 }] : []),
                  ...(i > 2 ? [{ at: lead * 0.31, r: tall * 0.86, h: clear + 40 + 18 * rnd(), n: 3, back: 4 }] : []),
                ];
                homes.sort((a, b) => b.back - a.back).forEach(({ at, r, h, n, back }, j) => {
                  c.save();
                  c.translate(at * w, -13 - back);
                  paintTerrace(c, grove, r, h, { floors: n, seed: seed + side * i * 11 + 5 * j, garden: beds });
                  c.restore();
                });
                paintQuay(c, grove, w, height, seed + side * 14 + i, beds);
              },
              { seed: seed + 11 * i + side, alpha: 0.689, stretch: 0.79, ripple: 1.86, inset: d }
            );
            c.restore();
          }
        }
      },
      { res: res * 0.72 }
    ));
    garden!.done();
    this.boat = bakeAt(190, 58, 132, 30, (c) => paintBoat(c, R), { res: Math.max(1.4, 1.5 * res) });
    if (!day) this.beam = bakeAt(110, 470, 55, 466, (c) => {
      for (let i = 0; i < 5; i++) {
        const wide = 50 * (1 - i * 0.18);
        c.fillStyle = lgrad(c, 0, 0, 0, -460, [[0, css(k.paper, 0.2)], [0.3, css(mixs(k.slot, k.paper, 0.5), 0.11)], [1, css(k.slot, 0)]]);
        c.fill(polyPath([[-2, 0], [-wide, -462], [wide, -462], [2, 0]]));
      }
    }, { res: 0.5 });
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
      R = this.R,
      k = R.c,
      y = this.sky.y;
    this.sky.draw(st, t);
    st.sprite(this.ridge, 0, 0, { depth: depth * 1.68, blur: blur * 0.8, haze: 0 });
    const night = R.night >= 0.45, x = this.centre;
    if (this.beam) for (const [u, at, wide, speed] of [[-96, 0.3, 0.3, 0.21], [58, 2.1, 0.24, 0.17]] as const)
      st.sprite(this.beam, x + u, y - 12, { depth: depth * 1.4, haze: 0, add: 0.6, alpha: 0.5, rot: wide * Math.sin(t * speed * Math.PI + at) });
    o.flight?.(depth * 1.32);
    // Small craft keep to their lanes behind the towers, a white light ahead and a red one behind.
    if (night) for (let i = 0; i < 12; i++) {
      const way = i % 2 ? 1 : -1, u = mod((i * 0.618 + way * t * (0.008 + 0.002 * (i % 5))) * 2400, 2400) + x - 1200, v = y - 96 - 31 * (i % 6) - 5 * (i % 4) + 3 * Math.sin(t * 0.4 + i);
      const far = { depth: depth * 1.2, haze: 0 };
      st.glow(u, v, 7, k.lampLight, { ...far, gain: 0.9 });
      st.disc(u, v, 1.7, k.paper, { ...far, gain: 1.3 });
      st.disc(u - way * 7, v + 0.6, 1.1, k.warn, { ...far, gain: 1.2 });
    }
    st.sprite(this.lake, 0, 0, { depth, haze: 0, blur });
    st.sprite(this.city, 0, 0, { depth, haze: 0, blur });
    this.lamps?.draw(st, t, { depth, twinkle: 2.4, gain: 1.2, mask: (_x, v) => clamp((v - y + 72) / 40) });
    this.rail?.draw(st, t, { depth, blur, speed: o.train });
    st.reflect(960, y + 1, 2640, 363, { depth, alpha: 0.41, blur: 1.46, stretch: 1.3, waterTime: t });
    const bank = { depth: depth * 0.74, haze: 0.021, blur: blur * 0.71 };
    st.sprite(this.banks[0]!, 0, 0, bank);
    // Two boats cross the bay between the near islands and the far ones. They come from behind the near ones and go there.
    for (const [start, speed, row, size] of [[-150, 17, 121, 1], [330, -12, 113, 0.84]] as const) {
      const u = mod(start + speed * t + 640, 1280) - 640, shown = clamp((600 - Math.abs(u)) / 90);
      if (!shown) continue;
      const v = y + row + 0.8 * Math.sin(t * 1.3 + start);
      st.sprite(this.boat, x + u, v, { ...bank, alpha: shown, sx: Math.sign(speed) * size, sy: size, rot: 0.012 * Math.sin(t * 0.9 + start) });
      if (night) st.glow(x + u, v - 5 * size, 40 * size, k.windowWarm, { ...bank, ry: 17 * size, alpha: 0.4 * shown });
    }
    st.sprite(this.banks[1]!, 0, 0, bank);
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
