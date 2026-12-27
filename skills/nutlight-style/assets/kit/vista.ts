// Distant planes for a window, a terrace or an outdoor shot. The
// skyline and the rail each own their reflections at the water's edge.
import { clamp, mod, mulberry32, noise2, pointAtLength, smoothstep, type V2 } from '../engine/util';
import { pack, polyPath, rr, type Art, type Illustration, type Pt } from './art';
import { css, litBy, mixs } from './color';
import { band, pool, strip, type C2 } from './finish';
import type { Rig } from './light';
import { drawSun, StarField } from './live';
import { Path } from './motion';
import { bakeAt, drawGlints, ell, lgrad, paintWaterline } from './props';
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

/** Round balconies, lit rooms behind glass and planted roofs, centred at the foot. Adapt the number of storeys to a
 * balustrade or to a city block. From about 70 units of radius the rooms are lived in: lamps, furniture, someone home. */
export function paintTerrace(
  c: C2,
  R: Rig,
  radius: number,
  h: number,
  o: { floors?: number; seed?: number; pitch?: number; garden?: Garden } = {}
) {
  if (!(radius > 0 && h > 0)) return;
  const k = R.c,
    seed = o.seed ?? 26,
    rnd = mulberry32(seed),
    r = radius,
    beds = o.garden ?? new Garden(densityOf(c), R);
  const n = Math.max(1, Math.round(o.floors ?? 3)),
    dy = h / n,
    pitch = clamp(o.pitch ?? 0.118, 0.01, 1);
  // Smooth pale walls turning through the light, lit rooms behind glass, and a warm line under each lip.
  const day = R.night < 0.45,
    wall = mixs(mixs(k.tower, k.towerEdge, day ? 0.36 : 0.52), k.paper, day ? 0.5 : 0.17),
    pale = mixs(mixs(wall, k.paper, 0.5), k.skyLow, day ? 0 : 0.12),
    dark = mixs(wall, k.towerSide, 0.62),
    ink = mixs(k.towerSide, k.tower, 0.4);
  const garden = (y: number, a: number, ry: number, j: number) => {
    const rng = mulberry32(seed + 27 * j),
      room = Math.min(0.3 * dy, 0.24 * a),
      p = room > 24 ? 24 + (room - 24) * 0.3 : room;
    if (p < 3) return;
    // From the back rim to the front, so the near leaves overlap the far ones.
    for (const front of [false, true])
      for (const x of planted(rng, a * 0.98, p * (front ? 0.8 : 1))) {
        const d = ry * Math.sqrt(Math.max(0, 1 - (x / (a * 1.02)) ** 2)),
          size = p * (front ? 0.34 + 0.4 * rng() : 0.5 + 0.62 * rng());
        beds.crown(x, y + (front ? d * 0.94 : -d * 0.2), size, rng() * 997, planting(R, Math.round(2 * (front ? rng() : 0.6 * rng())) / 2));
      }
    beds.set(c);
    if (day) return;
    for (const x of planted(rng, a * 0.94, p * 3.4)) {
      const d = y + ry * Math.sqrt(Math.max(0, 1 - (x / (a * 1.02)) ** 2)) * 0.9;
      pool(c, x, d - p * 0.1, p * 0.8, p * 0.6, k.windowWarm, 0.62);
      c.fillStyle = k.lampLight;
      c.fill(ell(x, d - p * 0.12, Math.max(0.7, p * 0.045), Math.max(0.8, p * 0.055)));
    }
  };
  for (let i = 0; i < n; i++) {
    const y = -h + i * dy,
      a = r * (i === n - 1 ? 1.06 : i === 0 && n > 1 ? 0.94 : 1),
      ry = Math.min(dy * 0.39, a * pitch),
      thick = Math.min(0.2 * dy, 0.24 * a),
      warm = rnd() < 0.88,
      room = day ? mixs(k.skyMid, k.paper, 0.5) : warm ? k.windowWarm : mixs(k.tower, k.slot, 0.6),
      bright = day ? k.paper : warm ? mixs(k.lampLight, k.paper, 0.3) : mixs(k.slot, k.paper, 0.5),
      dim = (u: number) => (day || !warm ? mixs : litBy)(ink, room, u),
      foot = (x: number) => y + dy + ry * Math.sqrt(Math.max(0, 1 - (x / a) ** 2)),
      tall = dy - thick;
    // The rooms: light fills the drum and dies at both turns.
    const drum = new Path2D();
    drum.rect(-a, y, 2 * a, dy + 1);
    c.fillStyle = lgrad(c, -a, 0, a, 0, [
      [0, ink],
      [0.06, dim(0.46)],
      [0.2, dim(0.8)],
      [0.42, room],
      [0.62, mixs(room, bright, warm ? 0.66 : 0.3)],
      [0.8, room],
      [0.93, dim(0.7)],
      [1, dim(0.26)],
    ]);
    c.fill(drum);
    c.save();
    c.clip(drum);
    const lived = a > 70 && !day;
    if (lived) {
      // The back wall: panels a step off its colour, and a doorway into a brighter room.
      const door = Math.floor(rnd() * 6);
      for (let j = 0, x = -a * 0.94; x < a * 0.94; j++) {
        const w = a * (0.12 + 0.2 * rnd()), top = y + thick + tall * (0.2 + 0.16 * rnd());
        c.fillStyle = j === door ? css(bright, 0.82) : css(dim(j % 2 ? 0.66 : 0.9), 0.5);
        if (j === door) c.fill(rr(x, y + thick + tall * 0.26, w * 0.7, tall + ry, [w * 0.35, w * 0.35, 0, 0]));
        else c.fillRect(x, top, w, dy + ry);
        if (j !== door && w > a * 0.2) {
          c.fillStyle = css(bright, 0.5);
          c.fill(rr(x + w * 0.24, top + tall * 0.14, w * 0.4, tall * 0.2, 1.5));
        }
        x += w * (1.1 + 0.5 * rnd());
      }
    }
    // Light from a cove runs round under the slab above. The floor lies in the shade of what stands on it.
    c.fillStyle = lgrad(c, 0, y + thick, 0, y + dy + ry, [
      [0, css(bright, day ? 0 : 0.9)],
      [0.12, css(bright, day ? 0 : 0.4)],
      [0.4, css(bright, 0)],
      [0.62, css(dim(0.5), 0)],
      [1, css(dim(0.5), day ? 0.3 : 0.62)],
    ]);
    c.fillRect(-a, y, 2 * a, dy + ry);
    if (lived) {
      const shade = dim(0.36);
      for (const x of planted(rnd, a * 0.84, a * 0.3)) {
        const s = tall * (0.3 + 0.12 * rnd()), at = foot(x) - tall * 0.05, pick = rnd();
        c.save();
        c.translate(x, at);
        if (pick < 0.3) paintFolk(c, R, 0, 0, (tall * 0.4) / 100, { pose: pick < 0.12 ? 'back' : 'stand', fur: (['amber', 'coral', 'tan'] as const)[Math.floor(3 * rnd())], face: rnd() < 0.5 ? 1 : -1, far: 0.24, air: dim(0.6) });
        else if (pick < 0.62) {
          // A sofa or a long table with a lamp on it.
          c.fillStyle = shade;
          c.fill(rr(-s * 0.9, -s * 0.42, s * 1.8, s * 0.42, s * 0.12));
          c.fill(rr(-s * 0.9, -s * 0.66, s * 0.34, s * 0.5, s * 0.1));
          pool(c, s * 0.62, -s * 0.86, s * 0.9, s * 0.7, bright, 0.7);
          c.fillStyle = bright;
          c.fill(polyPath([[s * 0.42, -s * 0.72], [s * 0.52, -s], [s * 0.76, -s], [s * 0.86, -s * 0.72]]));
          c.fillStyle = shade;
          c.fillRect(s * 0.61, -s * 0.72, s * 0.06, s * 0.32);
        } else if (pick < 0.84) {
          // A tall plant in a pot.
          c.fillStyle = mixs(k.plant, shade, 0.4);
          for (let q = -2; q <= 2; q++) { c.save(); c.translate(0, -s * 0.3); c.rotate(q * 0.42 + 0.1 * rnd()); c.fill(ell(0, -s * 0.62, s * 0.13, s * 0.6)); c.restore(); }
          c.fillStyle = shade;
          c.fill(polyPath([[-s * 0.2, -s * 0.34], [s * 0.2, -s * 0.34], [s * 0.14, 0], [-s * 0.14, 0]]));
        } else {
          // Shelves with books.
          c.fillStyle = shade;
          c.fillRect(-s * 0.5, -s * 1.5, s, s * 1.5);
          for (let q = 0; q < 4; q++) { c.fillStyle = css(q % 2 ? bright : k.skyLow, 0.5); c.fillRect(-s * 0.42, -s * (1.4 - q * 0.36), s * (0.5 + 0.34 * rnd()), s * 0.2); }
        }
        c.restore();
      }
      // Lamps hang from the ceiling, in a row.
      for (let j = 0, m = Math.round(clamp(a / 60, 2, 6)); j < m; j++) {
        const x = a * 0.78 * (((j + 0.5) / m) * 2 - 1), yy = y + thick + ry * Math.sqrt(1 - (x / a) ** 2) + tall * 0.2;
        c.fillStyle = css(shade, 0.7);
        c.fillRect(x - 0.6, yy - tall * 0.2, 1.2, tall * 0.18);
        pool(c, x, yy, tall * 0.34, tall * 0.26, k.paper, 0.72);
        c.fillStyle = k.paper;
        c.fill(ell(x, yy, tall * 0.055, tall * 0.036));
      }
    }
    // Panes between pale posts, and the evening sky in the glass near both turns.
    const panes = Math.max(5, Math.round(clamp(a / 13, 5, 14)));
    for (let j = 0; j <= panes; j++) {
      const x = -a * Math.cos((j * Math.PI) / panes), post = j % 3 === 0, w = Math.max(0.7, a * (post ? 0.026 : 0.009));
      if (!lived && rnd() < 0.24) {
        c.fillStyle = css(rnd() < 0.4 ? bright : ink, 0.32);
        c.fillRect(x, y, a * Math.cos((j * Math.PI) / panes) - a * Math.cos(((j + 1) * Math.PI) / panes), dy + ry);
      }
      c.fillStyle = post ? mixs(dark, wall, 0.4) : css(dark, 0.8);
      c.fillRect(x - w / 2, y, w, dy + ry);
      if (post && w > 2) {
        c.fillStyle = css(mixs(pale, k.lampLight, day ? 0 : 0.5), 0.85);
        c.fillRect(x + w * 0.2, y, w * 0.3, dy + ry);
      }
    }
    c.fillStyle = lgrad(c, -a, 0, a, 0, [[0, css(k.slot, day ? 0 : 0.34)], [0.14, css(k.slot, 0)], [0.9, css(k.slot, 0)], [1, css(k.slot, day ? 0 : 0.26)]]);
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
    const rim = (at: number, wide: number, tone: string) => {
      c.beginPath();
      // (past both ends, where it turns out of sight, so a wide one has no square end)
      c.ellipse(0, at, a * 1.085, ry, 0, wide > 3 ? -0.5 : 0.02, Math.PI + (wide > 3 ? 0.5 : -0.02));
      c.strokeStyle = tone;
      c.lineWidth = wide;
      c.stroke();
    };
    c.fillStyle = lgrad(c, -1.09 * a, 0, 1.09 * a, 0, [
      [0, dark],
      [0.17, mixs(dark, wall, 0.5)],
      [0.44, wall],
      [0.64, pale],
      [0.8, mixs(pale, wall, 0.5)],
      [1, mixs(dark, wall, 0.3)],
    ]);
    c.fill(lip);
    if (!day) {
      // The lamps under it light its lower half from below.
      c.save();
      c.clip(lip);
      for (const wide of thick > 6 ? [1.5, 1, 0.55] : [1.1]) rim(y + thick, Math.max(3.1, thick * wide), css(warm ? mixs(k.skyLow, k.windowWarm, 0.4) : k.slot, thick > 6 ? 0.2 : 0.4));
      c.restore();
    }
    rim(y, Math.max(0.7, thick * 0.05), css(mixs(pale, k.paper, 0.5), 0.8));
    rim(y + thick, Math.max(1, thick * 0.15), day ? css(dark, 0.6) : bright);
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

/** Layered waterfront. The baked planes carry the architecture, quays
 * and ripples. Live lamps and reflections share the planes they sit on. */
export class Vista {
  readonly sky: Horizon;
  readonly rail?: Skyrail;
  private ridge: Art;
  private lake: Art;
  private city: Art;
  private banks: Art;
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
          rock = day ? mixs(mixs(k.skyMid, k.cloud, 0.4), k.tower, 0.38) : mixs(k.skyMid, k.hill, 0.5),
          glow = day ? mixs(k.skyMid, k.cloudLit, 0.6) : mixs(rock, mixs(k.cloud, k.cloudLit, 0.3), 0.5),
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
        shines = paintSkyline(c, R, {
          from: -420,
          to: 2340,
          y: y - 4,
          height: 430,
          centre: x,
          gap: spires ? 330 : 280,
          seed,
          ranks: 4,
        });
        // The town in the valley, where the towers leave the view open: streets of lamps that climb the slopes, thickest
        // near the water, in a warm haze of their own.
        // (Numbers of their own, so the gardens below stand where they do by day.)
        const spark = mulberry32(seed + 211), half = (spires ? 330 : 280) * 0.66;
        if (!day) {
          pool(c, x, y - 4, half * 1.5, 58, k.windowWarm, 0.5);
          pool(c, x - half * 0.3, y - 2, half * 0.7, 26, k.lampLight, 0.62);
        }
        const lamps = [new Path2D(), new Path2D(), new Path2D()];
        for (let j = 0; j < (day ? 0 : 54); j++) {
          const up = 6 + 74 * spark() ** 1.7,
            wide = 50 + 190 * spark(),
            from = x + (spark() - 0.5) * 2 * half - wide / 2,
            slope = (spark() - 0.5) * 0.16,
            bow = 9 * (spark() - 0.5);
          for (let u = 0; u < wide; u += 2.4 + 9 * spark() ** 2) {
            const side = 1 - Math.abs(from + u - x) / half;
            if (spark() > 2.6 * side || noise2((from + u) * 0.03, j * 3.7, seed) < 0.3) continue;
            const s = 1.2 + 1.7 * spark() ** 2;
            lamps[spark() < 0.3 ? 0 : spark() < 0.5 + up * 0.006 ? 1 : 2]!.rect(from + u, y - up + u * slope + bow * Math.sin((u / wide) * Math.PI), s, s);
          }
        }
        [css(k.windowWarm, 0.9), css(mixs(k.lampLight, k.paper, 0.3), 0.7), k.paper].forEach((tone, i) => { c.fillStyle = tone; c.fill(lamps[i]!); });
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
    this.banks = bakeAt(
      2760,
      460 + Math.min(water, 750),
      420,
      460 - y,
      (c) => {
        const garden = new Garden(densityOf(c), R);
        for (const side of [-1, 1]) {
          for (let i = 0; i < 4; i++) {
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
                  paintTerrace(c, grove, r, h, { floors: n, seed: seed + side * i * 11 + 5 * j, garden });
                  c.restore();
                });
                paintQuay(c, grove, w, height, seed + side * 14 + i, garden);
              },
              { seed: seed + 11 * i + side, alpha: 0.689, stretch: 0.79, ripple: 1.86, inset: d }
            );
            c.restore();
          }
        }
        garden.done();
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
    st.sprite(this.ridge, 0, 0, { depth: depth * 1.68, blur: blur * 0.8, haze: 0 });
    o.flight?.(depth * 1.32);
    st.sprite(this.lake, 0, 0, { depth, haze: 0, blur });
    st.sprite(this.city, 0, 0, { depth, haze: 0, blur });
    this.lamps?.draw(st, t, { depth, twinkle: 2.4, gain: 1.2, mask: (_x, v) => clamp((v - y + 72) / 40) });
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
