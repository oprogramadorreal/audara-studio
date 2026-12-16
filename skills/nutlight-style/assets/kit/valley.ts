// A broad landscape or the view through a window. Sky, headlands,
// reflected light and the rim on the leaves all share the same sun.
import { clamp, lerp, mulberry32 } from '../engine/util';
import type { Rig } from './light';
import { bake, polyPath, smooth, type Art, type Pt } from './art';
import type { Stage } from './stage';
import type { Squirrel, SqPose, SqDrawOpts } from './squirrel';
import { css, mixs } from './color';
import { pool, type C2 } from './finish';
import {
  bakeAt,
  paintMeadow,
  paintPines,
  paintCrown,
  ell,
  lgrad,
  paintCloud,
  paintCloudBank,
  paintDaisy,
  paintIsland,
  paintLake,
  paintLeaf,
  paintRidge,
} from './props';

export interface ValleyOptions {
  /** Fractions across and down the painting. null for a shaded inlet. */
  sun?: number | null;
  horizon?: number;
  radius?: number;
  seed?: number;
  /** Number of forested islands, including the two near banks. */
  islands?: number;
  /** Height of the peaks in drawing units. */
  relief?: number;
}

/** One bake. Extend the rectangle beyond the shot for a camera pan.
 * Returns the horizon and the light's centre and radius in art units. */
export function paintValley(c: C2, w: number, h: number, R: Rig, o: ValleyOptions = {}) {
  const k = R.c,
    seed = o.seed ?? 7,
    rnd = mulberry32(seed);
  const y = h * (o.horizon ?? 0.42),
    water = h - y,
    sun = o.sun !== null;
  const d = o.sun ?? (R.L[0] > 0 ? 0.83 : 0.17),
    x = w * d;
  const r = o.radius ?? Math.min(w * 0.05, y * 0.26),
    sy = y - r * 0.68;
  const m = o.relief ?? y * 0.68;
  if (!(w > 0 && y > 0 && water > 0 && m > 0 && r > 0))
    throw Error('Keep the horizon inside the painting and sizes positive');
  c.save();
  c.beginPath();
  c.rect(0, 0, w, h);
  c.clip();
  c.fillStyle = lgrad(c, 0, 0, 0, y, [
    [0, k.skyTop],
    [0.48, mixs(k.skyMid, k.sunGlow, 0.18)],
    [0.76, mixs(k.skyLow, k.lampLight, 0.19)],
    [1, k.skyLow],
  ]);
  c.fillRect(0, 0, w, y + 1);
  if (sun) {
    pool(c, x, sy, r * 9, r * 5, k.sunGlow, 0.91);
    pool(c, x, sy, r * 4.24, r * 2.61, k.waterLit, 0.82);
  }
  for (let i = 0; i < clamp((w / m) * 1.05, 3, 24); i++) {
    const px = rnd() * w,
      py = y - m * (0.62 + 0.36 * rnd());
    const alpha = clamp((Math.abs(px - x) - r * 1.6) / (r * 3), 0.08, 0.82);
    c.save();
    c.translate(px - m * 1.04, py);
    c.globalAlpha *= alpha;
    paintCloudBank(c, 2.1 * m, m * (0.28 + 0.17 * rnd()), R, {
      n: 8,
      light: [px < x ? 1 : -1, -0.28],
      seed: seed + i,
      base: mixs(k.cloud, k.skyMid, 0.42),
      lit: mixs(k.cloudLit, k.windowWarm, 0.43),
    });
    c.restore();
  }
  for (let i = 0; i < 44; i++) {
    const px = w * rnd(),
      py = y - (0.1 + 1.13 * rnd()) * m;
    c.save();
    c.translate(px, py);
    c.globalAlpha *= 0.29 + 0.53 * rnd();
    paintCloud(c, m * (0.18 + rnd()), (0.014 + 0.053 * rnd()) * m, R, {
      seed: i * 31 + seed,
      streak: true,
      base: mixs(k.skyMid, k.cloud, 0.41),
      lit: mixs(k.cloudLit, k.windowWarm, 0.38),
    });
    c.restore();
  }
  if (sun) {
    pool(c, x, y, 4.4 * r, 3.68 * r, k.sunEdge, 0.82);
    pool(c, x, sy, 1.6 * r, 1.6 * r, k.sun, 0.72);
    c.fillStyle = lgrad(c, x, sy - r, x, sy + r, [
      [0, mixs(k.lampLight, k.sunEdge, 0.21)],
      [0.42, k.lampLight],
      [1, mixs(k.lampLight, k.waterLit, 0.37)],
    ]);
    c.fill(ell(x, sy, r, r));
  }
  // A valley tapers to the horizon below the light. Change the span
  // and grade of each range so successive peaks don't trace one another.
  for (let i = 0; i < 4; i++) {
    const high = m * [0.92, 0.74, 0.49, 0.38][i]!;
    const knots: Pt[] = [];
    let u = 0;
    while (true) {
      const distance = Math.abs(u - d) * w;
      const size = clamp((distance - r * (i * 0.78 + 0.44)) / (m * (1.68 + 0.49 * i)), 0, 1);
      const peak = (0.36 + 0.64 * rnd()) * (knots.length % 2 ? 0.99 : 0.57);
      const hh = peak * size + [0.085, 0.037, 0, 0][i]! * (1 - size);
      knots.push([u, 1 - hh]);
      if (u === 1) break;
      const step = (m * (0.17 + rnd() * 0.395)) / w;
      u = Math.min(1, u + Math.max(0.01, distance < 2 * r ? Math.min((r * 0.58) / w, step) : step));
    }
    const base = [mixs(k.hillFar, k.haze, 0.12), k.hill, mixs(k.hill, k.leafMid, 0.55), mixs(k.leafMid, k.hill, 0.17)][i]!;
    c.save();
    c.translate(0, y - high);
    paintRidge(c, w, high, R, {
      sun: d,
      seed: seed + 10 * i,
      base,
      lit: mixs(base, k.hillLit, 0.84),
      knots,
      forest: i === 3 ? Math.max(4, m * 0.042) : 0,
    });
    pool(c, x, high, r * 5.1, high * 0.55, sun ? k.sunGlow : k.haze, sun ? 0.105 : 0.18);
    c.restore();
  }
  pool(c, x, y, r * 4, r * 1.08, sun ? k.sunGlow : k.haze, sun ? 0.19 : 0.2);
  c.save();
  c.translate(0, y);
  paintLake(c, w, water, R, { seed: seed + 82, sun: sun ? d : null });
  if (sun) {
    c.save();
    c.beginPath();
    c.rect(0, 0, w, water);
    c.clip();
    pool(c, x, 0, r * 4.6, water * 1.21, k.sunEdge, 0.65);
    pool(c, x, 0, r * 0.74, water * 1.16, k.lampLight, 0.76);
    for (let i = 0; i < 276; i++) {
      const t = rnd() ** 1.4;
      const px = x + (rnd() + rnd() - 1) * r * (0.48 + 1.29 * t);
      c.fillStyle = css(rnd() < 0.5 ? k.lampLight : k.sunEdge, (0.62 + 0.38 * rnd()) * (1 - t) ** 0.54);
      c.fill(ell(px, t * water, r * (0.05 + 0.41 * rnd()), (0.0009 + 0.0035 * t) * water));
    }
    c.restore();
  }
  // Keep the glint open. Stagger long wooded points, a low skerry,
  // then the two near banks. Change shore with the sun, including an
  // off-centre view, so a panning camera never uncovers an empty join.
  const n = o.islands ?? 9;
  const span = Math.max(x, w - x);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.62) / n,
      far = (1 - t) ** 1.8;
    const side = (i % 2 === 0) === x > w / 2 ? -1 : 1;
    const reach = side < 0 ? x : w - x;
    const small = i % 4 === 0;
    const h0 = water * (0.057 + 0.26 * t + 0.025 * rnd());
    const height = (small ? 0.39 + rnd() * 0.46 : 1) * h0;
    const width = height * (small ? 1.56 + 2.7 * rnd() : 3.5 + 4.61 * rnd());
    const inset = small ? 0.025 + 0.085 * rnd() : 0.018 + (i % 4 === 2 ? 0.53 : 0.26) * rnd();
    const gap = r * (0.85 + 0.38 * rnd()) + reach * inset;
    const center =
      i >= n - 2
        ? x + side * Math.max(width * 0.52 + 0.88 * r, reach - width * (0.08 + 0.24 * rnd()))
        : x + side * (gap + width * 0.5 + (i === 0 ? 0.056 * span : 0));
    c.save();
    c.translate(center, (0.026 + 0.64 * t ** 1.55) * water);
    paintIsland(c, width, height, R, {
      seed: seed + 31 + i,
      base: mixs(mixs(k.leafMid, k.water, 0.31), k.hill, far * 0.64),
      lit: mixs(mixs(k.leafMid, k.leafMoon, 0.63), k.hillLit, far * 0.58),
      reflection: 0.37 + 0.35 * t,
    });
    c.restore();
  }
  c.restore();
  c.restore();
  return { x, y: sy, r, horizon: y };
}

/** A leafy clump growing up from the origin. Unlike an edge-to-edge
 * hedge it has its own silhouette on all four sides, even at the foot. */
export function paintSpray(
  c: C2,
  R: Rig,
  w: number,
  h: number,
  o: {
    base?: string;
    lit?: string;
    seed?: number;
    flowers?: number;
    light?: Pt;
    density?: number;
  } = {}
) {
  const k = R.c,
    rnd = mulberry32(o.seed ?? 11),
    L = o.light ?? R.L;
  const body = o.base ?? mixs(k.leafTeal, k.plant, 0.11),
    lit = o.lit ?? mixs(k.leafTealLit, k.plantLit, 0.66);
  const n = o.density ?? 26;
  c.save();
  c.fillStyle = body;
  c.fill(ell(0, -0.16 * h, 0.32 * w, 0.158 * h));
  for (let layer = 0; layer < 3; layer++) {
    const depth = layer * 0.5;
    for (let i = 0; i < n; i++) {
      const u = (2 * (i + rnd())) / n - 1,
        aa = u * (1.16 + 0.39 * depth) + 0.46 * (rnd() - 0.5);
      const size = (0.48 + 0.48 * rnd()) * (1 - 0.54 * depth);
      const len = size * Math.min(h, (w * 0.41) / Math.max(0.001, Math.abs(Math.sin(aa))));
      const bx = u * w * (0.086 + 0.122 * depth),
        by = -h * (0.022 + 0.066 * rnd() + 0.031 * depth);
      const edge = (Math.sin(aa) * L[0] - Math.cos(aa) * L[1]) * 0.5 + 0.5;
      const face = clamp(edge * (0.3 + 0.7 * rnd()) * (0.85 - 0.49 * depth));
      const base = mixs(body, lit, face * 0.49);
      paintLeaf(c, bx, by, len, len * (0.095 + 0.185 * rnd()), aa, base, {
        light: L,
        lit: mixs(body, lit, 0.55 * face + 0.11),
        tip: rnd() * 0.95,
        bow: (rnd() - 0.5) * 2.4,
        edge: rnd() < face * 0.71 ? k.leafLit : undefined,
        edgeW: 0.092,
      });
    }
    if (layer === 1)
      for (let i = 0; i < (o.flowers ?? 0); i++) {
        const f = lerp(-0.79, 0.79, (i + rnd()) / (o.flowers || 1));
        c.save();
        c.translate(w * f * 0.19, -h * 0.09);
        c.rotate(f * 0.7);
        c.scale(1, 0.68 + 0.32 * rnd());
        paintDaisy(c, R, h * (0.51 + 0.41 * rnd()), h * (0.05 + 0.067 * rnd()));
        c.restore();
      }
  }
  c.restore();
}

/** An overhanging tree, rooted at the left of the picture. Mirror the
 * art and the light for the other corner. The bottom and right edges
 * are open, so it can frame a doorway, road or window. */
export function paintBough(
  c: C2,
  R: Rig,
  w: number,
  h: number,
  o: { seed?: number; light?: Pt; foliage?: string; bark?: string } = {}
) {
  const k = R.c,
    L = o.light ?? R.L,
    rnd = mulberry32(o.seed ?? 39);
  const green = o.foliage ?? mixs(k.leafTeal, k.water, 0.16);
  const bark = o.bark ?? mixs(k.woodDark, k.leafNear, 0.58),
    warm = mixs(k.wood, k.leafWarm, 0.66);
  const limb = new Path2D(
    'M-12 667 Q-13 467 99 276 Q132 173 123 -9 H213 Q212 87 192 183 Q285 114 328 -7 H459 Q405 92 374 112 Q584 101 677 -14 H750 Q631 147 330 161 Q128 350 42 623 L28 560 Z'
  );
  c.save();
  c.scale(w / 1080, h / 690);
  c.beginPath();
  c.rect(0, 0, 1080, 690);
  c.clip();
  c.fillStyle = green;
  c.fill(new Path2D('M0 294 Q102 212 144 148 Q627 81 843 96 L970 -10 H-1Z'));
  c.fillStyle = bark;
  c.fill(limb);
  c.save();
  c.clip(limb);
  c.fillStyle = lgrad(c, 125, 139, 303, 269, [
    [0, bark],
    [0.41, mixs(bark, k.woodDark, 0.13)],
    [0.68, mixs(bark, k.wood, 0.62)],
    [0.9, warm],
  ]);
  c.fillRect(0, 0, 763, 654);
  c.fillStyle = mixs(bark, k.leafMid, 0.47);
  c.fill(new Path2D('M-10 479 Q76 175 314 45 Q94 214 56 353 Q105 233 289 115 Q180 185 86 370 L128 309 Q38 461 24 566Z'));
  c.fillStyle = mixs(bark, k.leafNear, 0.51);
  c.fill(
    new Path2D(
      'M83 311 Q137 163 152 91 L153 130 Q189 7 137 -61 L99 8 Q149 131 83 311 M240 136 Q346 37 343 -10 L407 -12 Q349 49 348 89 L370 59 Q344 104 213 218 Q299 117 296 107Z'
    )
  );
  c.fillStyle = mixs(bark, k.wood, 0.43);
  c.fill(new Path2D('M269 188 Q401 99 652 97 Q507 126 465 143 L467 134 Q438 145 408 148 Q515 117 368 149Z'));
  c.fillStyle = warm;
  c.fill(
    new Path2D(
      'M77 439 Q264 204 273 158 L258 206 Q276 185 312 114 L296 155 L359 101 Q319 149 336 145 Q447 164 699 62 L667 124 L370 234 L101 558Z'
    )
  );
  c.lineWidth = 8;
  c.strokeStyle = k.leafWarm;
  c.stroke(limb);
  c.restore();
  // A few lit clusters break the long dark shape. Smaller strokes turn
  // along the branch instead of lining up in a row along the frame.
  for (let j = 0; j < 22; j++) {
    const x = j < 5 ? rnd() * 132 : 323 + rnd() * 618;
    const y = x < 168 ? 96 + rnd() * 148 : 42 + rnd() * 78 + (j % 4 === 0 ? 35 : 0);
    const r = 50 + 63 * rnd();
    c.save();
    c.translate(x, y);
    paintCrown(c, R, r, { base: green, lit: mixs(green, warm, 0.23), seed: Math.floor(rnd() * 1e5), light: L });
    for (let i = 0; i < 11; i++) {
      const u = (i + 0.5) / 11,
        d = 1.15 - u * 2.31 + Math.PI;
      const lit = Math.max(0, Math.sin(d) * L[0] - Math.cos(d) * L[1] + 0.18 * rnd()) ** 2;
      const len = r * (0.43 + 0.45 * rnd());
      const leaf = mixs(green, k.leafNear, 0.06 + 0.55 * rnd());
      // A handful of leaves catch the low sun on one side.
      paintLeaf(
        c,
        (u - 0.5) * r * 1.03,
        r * (-0.36 + 0.55 * rnd()),
        len,
        0.52 * len,
        d,
        mixs(leaf, warm, clamp(lit * 0.68)),
        {
          lit: mixs(green, k.leafLit, clamp(0.03 + lit * 0.68)),
          light: L,
          bow: 1.4 * rnd() - 0.7,
          edge: lit > 0.92 ? k.leafLit : undefined,
          edgeW: 0.082,
        }
      );
    }
    c.restore();
  }
  c.restore();
}

/** A worn stone with a broken sunward edge. Origin at bottom centre. */
export function paintBoulder(
  c: C2,
  R: Rig,
  w: number,
  h: number,
  o: { base?: string; lit?: string; seed?: number; light?: Pt } = {}
) {
  const k = R.c,
    rnd = mulberry32(o.seed ?? 17),
    base = o.base ?? mixs(k.leafMid, k.leafNear, 0.41),
    lit = o.lit ?? k.leafMoon;
  const top = 0.93 + 0.06 * rnd(),
    lane = 0.18 * (rnd() - 0.5);
  c.save();
  c.scale((o.light ?? R.L)[0] < 0 ? -w : w, h);
  const stone = smooth(
    [
      [-0.48, -0.011],
      [-0.448, -0.36],
      [-0.32, -0.68],
      [lane - 0.1, -top * 0.98],
      [lane + 0.071, -top],
      [0.33, -0.71],
      [0.44, -0.43],
      [0.48, -0.023],
    ],
    true,
    0.65
  );
  c.fillStyle = base;
  c.fill(stone);
  c.clip(stone);
  c.fillStyle = lgrad(c, 0, -1, 0, 0, [
    [0, mixs(base, lit, 0.65)],
    [0.49, base],
    [1, mixs(base, k.leafNear, 0.69)],
  ]);
  c.fillRect(-0.5, -1, 1, 1);
  for (let i = 0; i < 15; i++) {
    const x = rnd() - 0.44,
      y = -1 + rnd() * 0.89;
    c.fillStyle = css(rnd() > 0.51 ? lit : k.leafNear, 0.14 + 0.22 * rnd());
    c.fill(
      polyPath([
        [x, y],
        [x + 0.07, y - 0.121],
        [x + 0.2, y - 0.15],
        [x + 0.27, y + 0.05],
        [x + 0.13, y - 0.04],
        [x + 0.026, y + 0.06],
      ])
    );
  }
  c.fillStyle = lgrad(c, -0.18, -0.89, 0.38, -0.33, [
    [0, css(lit, 0.04)],
    [0.64, lit],
    [1, mixs(lit, k.leafWarm, 0.67)],
  ]);
  c.fill(
    new Path2D(
      'M-.49 -.62 Q-.24 -.85 -.04 -.81 L-.19 -.88 Q.11 -.84 .24 -.68 L.2 -.78 Q.341 -.71 .39 -.45 L.45 -.46 L.49 -.16 L.61 -1.03 H-.51Z'
    )
  );
  c.lineWidth = 0.039;
  c.strokeStyle = css(k.leafWarm, 0.47);
  c.stroke(stone);
  c.restore();
}

export interface HillsideOptions {
  /** Centre of the line the actors stand on, then its rise per unit to the right (positive downhill). */
  y?: number;
  slope?: number;
  /** false keeps the view open for a town, a stage or another painting. */
  view?: ValleyOptions | false;
  /** Which side the tree frames. */
  tree?: 'left' | 'right' | false;
  forest?: boolean;
  rocks?: boolean;
  /** Multiplier for the wildflowers. */
  flowers?: number;
  seed?: number;
  res?: number;
}

/** Layered clearing in 1920 by 1080 art coordinates. Draw back(), then
 * characters at [x, floor(x)] and front(). The pictures are ordinary
 * Art and can also be placed separately on a DepthStage. */
export class Hillside {
  readonly tree?: Art;
  readonly lake?: Art;
  readonly ridge?: Art;
  readonly turf: Art;
  readonly flowers: Art;
  readonly spray: Art;
  readonly leaves: Art;
  readonly stone?: Art;
  private y: number;
  readonly slope: number;
  private side: number;
  private angle: number;
  private dusk: boolean;
  private blades: { x: number; y: number; rot: number; scale: number; phase: number }[] = [];
  constructor(R: Rig, o: HillsideOptions = {}) {
    const k = R.c,
      seed = o.seed ?? 47,
      rnd = mulberry32(seed),
      res = o.res ?? 1;
    // Bright indoor and morning rigs inherit the night field colours.
    this.dusk = R.rig === 'golden';
    const day = R.night < 0.48;
    const straw = day ? mixs(k.plantLit, k.leafWarm, 0.29) : k.fieldLit;
    const green = day ? k.plant : k.field;
    const greenLow = day ? k.leafTeal : k.meadow;
    const greenLit = day ? k.plantLit : k.meadowLit;
    this.y = o.y ?? 895;
    this.slope = o.slope ?? 0.14;
    this.angle = Math.atan(this.slope);
    this.side = o.tree === 'right' ? -1 : 1;
    if (o.view !== false)
      this.lake = bake(
        2240,
        1180,
        (c) =>
          paintValley(c, 2240, 1180, R, {
            sun: this.side === 1 ? 0.82 : 0.18,
            horizon: 0.38,
            radius: 95,
            seed,
            relief: 342,
            ...o.view,
          }),
        { rim: 0, res: 0.86 * res }
      );
    if (o.tree !== false)
      this.tree = bake(
        1130,
        683,
        (c) => paintBough(c, R, 1130, 683, { seed: seed + 5, light: [this.side * R.L[0], R.L[1]] }),
        { anchor: [0, 0], res: 0.83 * res, rim: 0 }
      );
    if (o.forest !== false)
      this.ridge = bakeAt(
        2380,
        763,
        1190,
        511,
        (c) => {
          c.scale(this.side, 1);
          c.translate(-1190, -511);
          const a = mixs(k.leafMid, k.water, 0.26),
            b = mixs(k.leafMoon, k.leafMid, 0.38);
          paintRidge(c, 2380, 673, R, {
            seed: seed + 1,
            knots: [
              [0, 0.08],
              [0.15, 0.17],
              [0.28, 0.4],
              [0.46, 0.58],
              [0.64, 0.84],
              [0.69, 0.79],
              [0.779, 0.955],
              [0.85, 0.79],
              [0.93, 0.37],
              [1, 0.23],
            ],
            forest: 108,
            base: a,
            lit: b,
          });
          c.save();
          c.translate(1870, 193);
          paintPines(c, 523, 374, { seed: seed + 5, n: 29, ground: 0.19, hr: [57, 204], base: k.leafMid, lit: k.leafMoon });
          c.restore();
          for (let j = 0; j < 7; j++) {
            c.save();
            const size = 116 + 211 * rnd();
            c.translate(1831 + 100 * j, 631 - 27 * j + 99 * rnd());
            c.scale(1.21, 1.02);
            paintBoulder(c, R, size, 0.6 * size, { base: a, lit: b, seed: j + seed });
            c.restore();
          }
          for (let j = 0; j < 3; j++)
            for (let i = 0; i < 81; i++) {
              const u = i / 80,
                r = 18 + 29 * rnd();
              c.save();
              c.translate(24 + u * 2310, 321 + 352 * u + 39 * j + 43 * Math.sin(u * 11));
              paintCrown(c, R, r, {
                seed: i + seed + j * 83,
                base: mixs(k.fieldShade, k.leafMid, rnd()),
                lit: mixs(k.field, k.leafWarm, rnd() * 0.49),
              });
              c.restore();
            }
          c.save();
          c.translate(0, 360);
          paintPines(c, 2380, 385, {
            seed: seed + 36,
            n: 35,
            base: k.leafTeal,
            lit: mixs(k.leafMid, k.leafWarm, 0.38),
            hr: [98, 298],
          });
          c.restore();
        },
        { rim: 0, res: 0.68 * res }
      );
    const nf = o.flowers ?? 1;
    this.turf = bakeAt(
      2550,
      682,
      1275,
      252,
      (c) => {
        c.translate(-1275, -252);
        c.fillStyle = lgrad(c, 0, 212, 0, 443, [
          [0, straw],
          [0.31, green],
          [0.68, greenLow],
          [1, k.leafTeal],
        ]);
        c.fillRect(0, 211, 2550, 478);
        c.translate(0, 68);
        paintMeadow(c, 2550, 263, R, {
          flowers: Math.round(36 * nf),
          body: 0.49,
          n: 451,
          seed: seed + 1,
          base: green,
          lit: straw,
        });
      },
      { res: 0.75 * res, rim: 0 }
    );
    this.flowers = bakeAt(
      2490,
      393,
      1245,
      121,
      (c) => {
        c.translate(-1245, -121);
        for (let i = 0; i < 2; i++) {
          c.save();
          c.translate(0, 51 + i * 56);
          paintMeadow(c, 2490, 191 + i * 78, R, {
            seed: seed + 2 + i,
            flowers: Math.round((28 + 11 * i) * nf),
            n: 501 - i * 80,
            body: 0.49,
            base: i ? greenLow : green,
            lit: i ? greenLit : mixs(straw, k.lampLight, 0.31),
            petal: mixs(k.lampLight, k.sun, 0.26),
          });
          c.restore();
        }
      },
      { res: 0.94 * res, rim: 0 }
    );
    const teal = mixs(k.leafTeal, k.plant, 0.17);
    this.spray = bakeAt(
      670,
      388,
      335,
      379,
      (c) =>
        paintSpray(c, R, 519, 345, {
          seed: seed + 16,
          flowers: Math.round(6 * nf),
          base: teal,
          lit: mixs(k.plant, k.plantLit, 0.31),
        }),
      { res: 0.91 * res, rim: 0.14 }
    );
    this.leaves = bakeAt(
      604,
      357,
      302,
      345,
      (c) =>
        paintSpray(c, R, 474, 301, {
          seed: seed + 147,
          density: 18,
          base: mixs(teal, k.leafNear, 0.16),
          lit: mixs(k.plant, k.leafLit, 0.53),
        }),
      { res: 0.89 * res, rim: 0.1 }
    );
    if (o.rocks !== false)
      this.stone = bakeAt(448, 260, 224, 248, (c) => paintBoulder(c, R, 433, 218, { seed }), { res: 0.9 * res, rim: 0.21 });
    for (let i = 0; i < 11; i++) {
      const x = -102 + i * 211 + 79 * rnd();
      this.blades.push({
        x,
        y: Math.max(1232, this.floor(x) + 296 + 117 * rnd()),
        rot: 0.63 * rnd() - 0.3,
        scale: 0.7 + 0.42 * rnd(),
        phase: rnd() * 6.28,
      });
    }
  }
  floor(x: number) {
    return this.y + (x - 960) * this.slope;
  }

  /** Plant both front-view feet on the grade. Draw profile walks and
   * actors on level props separately, at floor(x) or the prop's height. */
  stand(st: Stage, actor: Squirrel, x: number, pose: SqPose, o: Omit<SqDrawOpts, 'view'> = {}) {
    actor.draw(
      st,
      x,
      this.floor(x),
      { ...pose, grade: this.slope * (o.face ?? 1) },
      {
        tint: this.dusk ? [0.86, 0.83, 0.96] : undefined,
        light: this.dusk ? { rim: 1.35 } : undefined,
        ...o,
        view: 'front',
      }
    );
  }
  back(st: Stage, t: number) {
    if (this.lake) st.sprite(this.lake, 960, 540, { depth: 5.28, haze: 0 });
    if (this.ridge) st.sprite(this.ridge, 960, this.y - 115, { depth: 1.79, haze: 0.006 });
    if (this.tree)
      st.sprite(this.tree, 960 - 1010 * this.side, -24, {
        depth: 1.19,
        haze: 0,
        sx: 1.07 * this.side,
        sy: 1.13,
        bend: 0.009 * Math.sin(t * 1.48),
      });
    st.sprite(this.turf, 960, this.y, { rot: this.angle });
  }
  front(st: Stage, t: number) {
    st.sprite(this.flowers, 960, this.y - 24, { rot: this.angle });
    if (this.stone)
      for (const x of [374, 1172])
        st.sprite(this.stone, x, this.floor(x) + 285, { depth: 0.85, sx: x > 960 ? 1 : -1, rot: this.angle });
    for (const [j, b] of this.blades.entries())
      st.sprite(j % 4 ? this.leaves : this.spray, b.x, b.y, {
        scale: b.scale,
        rot: b.rot,
        bend: 0.071 * Math.cos(t * 1.72 + b.phase),
        gain: 0.78,
        depth: 0.76,
      });
  }
}
