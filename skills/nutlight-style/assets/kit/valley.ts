// A broad landscape or the view through a window. Sky, headlands,
// reflected light and the rim on the leaves all share the same sun.
import { clamp, lerp, mulberry32 } from '../engine/util';
import type { Rig } from './light';
import { bake, pack, polyPath, type Art, type Illustration, type Pt } from './art';
import type { Stage } from './stage';
import type { Squirrel, SqPose, SqDrawOpts } from './squirrel';
import { css, mixs } from './color';
import { pool, type C2 } from './finish';
import {
  bakeAt,
  paintMeadow,
  paintWildflowers,
  paintPines,
  paintCrown,
  ell,
  lgrad,
  paintCloud,
  paintDaisy,
  paintIsland,
  paintLake,
  paintLeaf,
  paintRidge,
} from './props';

export interface ValleyOptions {
  /** Fractions across and down the painting. null for a shaded inlet. Sun radius in art units. */
  sun?: number | null;
  horizon?: number;
  radius?: number;
  seed?: number;
  /** Number of forested islands, including the two near banks. */
  islands?: number;
  /** Height of the peaks in drawing units. */
  relief?: number;
}

function lakePlan(w: number, h: number, R: Rig, o: ValleyOptions) {
  const y = h * (o.horizon ?? 0.42),
    water = h - y;
  const d = o.sun ?? (R.L[0] > 0 ? 0.83 : 0.17);
  const r = o.radius ?? Math.min(w * 0.05, y * 0.26);
  const m = o.relief ?? y * 0.68;
  if (!(w > 0 && y > 0 && water > 0 && m > 0 && r > 0 && Number.isFinite(w + h + m + r + d)))
    throw Error('Keep the horizon inside the painting and sizes positive');
  return { y, water, d, x: w * d, r, sy: y - r * 0.66, m, sun: o.sun !== null };
}

/** One bake. Extend the rectangle beyond the shot for a camera pan.
 * Returns the horizon and the light's centre and radius in art units. */
export function paintValley(c: C2, w: number, h: number, R: Rig, o: ValleyOptions = {}) {
  const k = R.c,
    seed = o.seed ?? 7,
    rnd = mulberry32(seed);
  const { y, water, d, x, r, sy, m, sun } = lakePlan(w, h, R, o);
  c.save();
  c.beginPath();
  c.rect(0, 0, w, h);
  c.clip();
  c.fillStyle = lgrad(c, 0, 0, 0, y, [
    [0, k.skyTop],
    [0.28, mixs(k.skyTop, k.skyMid, 0.23)],
    [0.61, mixs(k.skyMid, k.cloudLit, 0.39)],
    [0.76, mixs(k.skyLow, k.lampLight, 0.19)],
    [1, k.skyLow],
  ]);
  c.fillRect(0, 0, w, y + 1);
  if (sun) {
    pool(c, x, sy, r * 7.3, r * 4.7, k.sunGlow, 0.72);
    pool(c, x, sy, r * 4.24, r * 2.61, k.waterLit, 0.63);
  }
  for (let i = 0; i < clamp((w / m) * 0.83, 3, 18); i++) {
    const px = i === 0 ? x + Math.sign(0.5 - d) * m * 1.61 : (i + rnd()) * Math.min(w / 3, m * 1.21),
      py = y - m * (0.62 + 0.41 * rnd());
    const alpha = clamp((Math.abs(px - x) - r * 1.6) / (r * 3), 0.08, 0.82);
    c.save();
    c.translate(px - m * 0.84, py);
    c.globalAlpha *= alpha;
    paintCloud(c, 1.78 * m, m * (0.31 + 0.188 * rnd()), R, {
      edge: R.rig === 'golden' ? 0.64 : 0.39,
      light: [px < x ? 1 : -1, -0.28],
      seed: seed + i,
      base: mixs(k.cloud, k.skyMid, 0.86),
      lit: mixs(k.cloudLit, k.windowWarm, 0.48),
    });
    c.restore();
  }
  // The light catches small detached clouds at the sides of the valley.
  for (const dir of [-1, 1]) {
    const px = x + dir * (m * (dir > 0 ? 0.49 : 1.34) + r * 0.68),
      py = y - m * (dir > 0 ? 0.944 : 0.599);
    c.save();
    c.translate(px - m * 0.65, py);
    c.globalAlpha *= 0.76;
    paintCloud(c, m * (dir > 0 ? 1.05 : 1.31), m * (dir > 0 ? 0.38 : 0.26), R, {
      seed: seed + 301 + dir,
      edge: R.rig === 'golden' ? 0.67 : 0.41,
      light: [-dir, -0.18],
      base: mixs(k.cloud, k.skyMid, 0.91),
      lit: mixs(k.cloudLit, k.windowWarm, 0.36),
    });
    c.restore();
  }
  for (let i = 0; i < 67; i++) {
    const px = w * rnd(),
      py = y - (0.1 + 1.13 * rnd()) * m;
    c.save();
    c.translate(px, py);
    c.globalAlpha *= 0.19 + 0.59 * rnd();
    paintCloud(c, m * (0.12 + 0.89 * rnd()), (0.008 + 0.029 * rnd()) * m, R, {
      seed: i * 31 + seed,
      streak: true,
      edge: 0.96,
      base: mixs(k.skyMid, k.cloud, 0.41),
      lit: mixs(k.cloudLit, k.windowWarm, 0.38),
    });
    c.restore();
  }
  if (sun) {
    pool(c, x, y, 4.4 * r, 3.68 * r, k.sunEdge, 0.82);
    pool(c, x, sy, 1.6 * r, 1.6 * r, k.sun, 0.72);
    const disc = mixs(k.lampLight, k.leafLit, 0.267);
    c.fillStyle = lgrad(c, x, sy - r, x, sy + r, [
      [0, mixs(disc, k.sunEdge, 0.11)],
      [0.42, disc],
      [1, mixs(disc, k.waterLit, 0.27)],
    ]);
    c.fill(ell(x, sy, r, r));
  }
  // A valley tapers to the horizon below the light. Change the span
  // and grade of each range so successive peaks don't trace one another.
  for (let i = 0; i < 4; i++) {
    const high = m * [0.72, 0.77, 0.45, 0.32][i]!;
    const knots: Pt[] = [];
    let u = 0;
    while (true) {
      const distance = Math.abs(u - d) * w;
      const size = clamp((distance - r * (i * 0.88 - 0.23)) / (m * (1.14 + 0.38 * i)), 0, 1);
      const peak = (0.59 + 0.38 * rnd()) * (knots.length % 2 ? 1 : 0.69);
      const hh = peak * size + [0.108, 0.075, 0, 0][i]! * (1 - size);
      knots.push([u, 1 - hh]);
      if (u === 1) break;
      const step = (m * (0.295 + rnd() * 0.307)) / w;
      u = Math.min(1, u + Math.max(0.01, distance < 2 * r ? Math.min((r * 0.58) / w, step) : step));
    }
    const base = [
      mixs(k.hillFar, k.haze, 0.29),
      mixs(k.hill, k.leafMid, 0.1),
      mixs(k.hill, k.leafMid, 0.55),
      mixs(k.leafMid, k.hill, 0.31),
    ][i]!;
    c.save();
    c.translate(0, y - high);
    paintRidge(c, w, high, R, {
      sun: d,
      seed: seed + 10 * i,
      base,
      lit: mixs(k.hillLit, k.leafWarm, 0.16),
      knots,
      forest: i === 3 ? Math.max(4, m * 0.054) : i === 2 ? m * 0.023 : 0,
    });
    pool(c, x, high, r * (6.2 - i * 0.53), high * 0.31, sun ? k.haze : k.hillLit, sun ? 0.21 : 0.15);
    c.restore();
  }
  pool(c, x, y, r * 5.17, r * 0.98, sun ? k.sunGlow : k.haze, sun ? 0.28 : 0.2);
  c.save();
  c.translate(0, y);
  paintLake(c, w, water, R, { seed: seed + 82, sun: sun ? d : null, glare: 0.34 });
  // The broad path of sky colour narrows to a much thinner strip
  // of direct sun. A warm wash over the entire lake hid its depth.
  if (sun) {
    c.save();
    c.beginPath();
    c.rect(0, 0, w, water);
    c.clip();
    pool(c, x, 0, r * 6.32, water * 0.891, k.haze, 0.726);
    pool(c, x, 0, r * 2.49, water * 0.79, k.sunEdge, 0.978);
    pool(c, x, 0, r * 1.24, water * 0.81, k.lampLight, 0.926);
    // A pool of broken light. Pack the rows at the horizon and leave
    // gaps between longer wavelets near the camera. Their little broken
    // ends still read at a distance, where a row of ellipses looks ruled.
    const ripples = mulberry32(seed + 138);
    const flash = mixs(k.waterLit, k.lampLight, 0.47);
    const gleam = mixs(flash, k.lampLight, 0.16);
    const warm = mixs(k.haze, k.sunEdge, 0.49);
    for (let i = 0; i < 818; i++) {
      const t = ripples() ** 1.27;
      const px = x + (ripples() + ripples() - 1) * r * (0.52 + 0.92 * t);
      const py = t * water;
      const wide = r * (0.259 + 0.47 * t) * (0.16 + ripples());
      const dy = water * (0.00186 + 0.0057 * t) * (0.56 + 0.62 * ripples());
      const bright = ripples() > 0.048 + 0.32 * t;
      c.fillStyle = css(
        bright ? (ripples() < 0.62 - t * 0.281 ? gleam : flash) : warm,
        (0.39 + 0.6 * ripples()) * (1 - t) ** 0.45
      );
      // One wave with two broken edges. Taper each end to a point.
      c.beginPath();
      c.moveTo(px - wide, py);
      for (let side = -1; side <= 1; side += 2) {
        for (let j = -4; j <= 4; j++) {
          const scatter = j * 0.193 + 0.174 * (ripples() - 0.5);
          const height = (0.21 + ripples()) * dy * (1 - 0.119 * Math.abs(j));
          c.lineTo(px - side * scatter * wide, py + side * height);
        }
        c.lineTo(px - side * wide, py);
      }
      c.fill();
    }
    c.restore();
  }
  // Keep the glint open. Stagger long wooded points, a low skerry,
  // then the two near banks. Change shore with the sun, including an
  // off-centre view, so a panning camera never uncovers an empty join.
  const n = Math.round(o.islands ?? 9);
  if (!Number.isFinite(n) || n < 0) throw Error('Give a nonnegative number of islands');
  const span = Math.max(x, w - x);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.62) / n,
      far = (1 - t) ** 1.8;
    const side = (i % 2 === 0) === x > w / 2 ? -1 : 1;
    const reach = Math.max(0, side < 0 ? x : w - x);
    const small = i % 4 === 0,
      point = i % 4 === 2 && i < n - 2;
    const h0 = water * (0.097 + 0.238 * t + 0.012 * rnd()) * (point ? 1.108 + 0.247 * t : i ? 0.881 : 0.79);
    const height = (small ? (i ? 0.267 : 0.791) + rnd() * 0.17 : 1) * h0;
    const width = height * (small ? 2.36 + 1.76 * rnd() : 3.64 + 3.98 * rnd()) * (point ? 1.38 : 1);
    const inset = small
      ? 0.009 + 0.021 * rnd()
      : point
        ? (1 - t) * (0.116 + 0.48 * (1 - t) ** 3 * rnd())
        : i % 4 === 1
          ? 0.007 + 0.145 * rnd()
          : 0.309 + 0.292 * rnd();
    const gap = r * (0.846 + 0.39 * rnd() + 0.159 * t) + reach * inset * 0.87;
    const center =
      i >= n - 2
        ? x + side * Math.max(width * 0.52 + 0.91 * r, reach - width * (0.27 + 0.22 * rnd()))
        : x + side * (gap + width * 0.5 + (i === 0 ? 0.029 * span : 0));
    // Leave room for the shore, wavelets and the outermost trees.
    if (center + width * 0.59 < 0 || center - width * 0.59 > w) continue;
    c.save();
    c.translate(center, (0.021 + 0.612 * t ** 1.377) * water);
    paintIsland(c, width, height, R, {
      seed: seed + 31 + i,
      base: mixs(mixs(k.leafTeal, k.water, 0.46), k.hill, far * 0.43),
      lit: mixs(k.leafWarm, k.hillLit, 0.186 + far * 0.648),
      reflection: 0.69 + 0.29 * t,
      light: [-side, -0.2],
      crest: side < 0 ? 1 : -1,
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
    /** Broad leaves with open arcs for a sill or near corner. */
    broad?: boolean;
    /** Vary the tips around this roundness. 0 for a point, 1 for a spoon. */
    tip?:number;
    density?: number;
  } = {}
) {
  const k = R.c,
    rnd = mulberry32(o.seed ?? 11),
    L = o.light ?? R.L;
  const body = o.base ?? mixs(k.leafTeal, k.plant, 0.11),
    lit = o.lit ?? mixs(k.leafTealLit, k.plantLit, 0.66);
  const broad = o.broad ?? false;
  const n = o.density ?? (broad ? 7 : 26);
  const fit = [-w * .495, -h * .995, w * .99, h * .99] as const;
  const taper = Math.min(1, w / h);
  c.save();
  c.fillStyle = body;
  c.fill(ell(0, -0.16 * h, 0.32 * w, 0.158 * h));
  for (let layer = 0; layer < 3; layer++) {
    const depth = layer * 0.5;
    for (let i = 0; i < n; i++) {
      const u = (2 * (i + rnd())) / n - 1,
        aa = (u * (1.16 + 0.39 * depth) + 0.46 * (rnd() - 0.5)) * taper;
      const size = (broad ? 0.74 + 0.24 * rnd() : 0.48 + 0.48 * rnd()) * (1 - 0.54 * depth);
      const len = size * Math.min(h, (w * 0.41) / Math.max(0.001, Math.abs(Math.sin(aa))));
      const bx = u * w * (0.086 + 0.122 * depth),
        by = -h * (0.022 + 0.066 * rnd() + 0.031 * depth);
      const edge = (Math.sin(aa) * L[0] - Math.cos(aa) * L[1]) * 0.5 + 0.5;
      const face = clamp(edge * (0.3 + 0.7 * rnd()) * (0.85 - 0.49 * depth));
      if (broad) {
        const tilt = aa + 0.11 * (rnd() - 0.5);
        const catchLight = face * (0.6 + 0.7 * rnd());
        const tone = mixs(body, k.leafNear, 0.08 + 0.57 * depth);
        paintLeaf(c, bx, by, len, len * (0.275 + 0.17 * rnd()) * taper, tilt, mixs(tone, lit, 0.13 * face), {
          fit,
          light: L,
          tip: clamp((o.tip ?? 0.09) + (rnd() - 0.5) * 0.18),
          bow: -Math.sign(tilt) * (0.34 + 1.09 * rnd()),
          lit: mixs(tone, lit, catchLight),
          litA: 0.55 + 0.3 * rnd(),
          edge: rnd() < 0.5 && catchLight > 0.38 ? mixs(lit, k.leafWarm, 0.48) : undefined,
          edgeW: 0.05,
        });
        continue;
      }
      const base = mixs(body, lit, face * 0.49);
      paintLeaf(c, bx, by, len, len * (0.095 + 0.185 * rnd()) * taper, aa, base, {
        fit,
        light: L,
        lit: mixs(body, lit, 0.55 * face + 0.11),
        tip: clamp((o.tip ?? 0.475) + (rnd() - 0.5) * 0.95),
        bow: (rnd() - 0.5) * 2.4,
        edge: rnd() < face * 0.71 ? k.leafLit : undefined,
        edgeW: 0.092,
      });
    }
    // Leave the stems tall in a narrow gap. A full daisy's
    // outstretched leaves need more room than the flower itself.
    if (layer !== 1 || !o.flowers) continue;
    if (w < h * 1.424) {
      c.save();
      c.translate(0, -h * .078);
      paintWildflowers(c, R, w * .771, h * .907, { n: o.flowers, seed: o.seed, light: L });
      c.restore();
    } else {
      for (let i = 0; i < o.flowers; i++) {
        const f = lerp(-0.79, 0.79, (i + rnd()) / o.flowers);
        c.save();
        c.translate(w * f * 0.19, -h * 0.09);
        c.rotate(f * 0.7);
        c.scale(1, 0.68 + 0.32 * rnd());
        const span = Math.min(h * .971, w * .624);
        paintDaisy(c, R, span * (0.5 + 0.34 * rnd()), span * (0.045 + 0.034 * rnd()));
        c.restore();
      }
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
  const green = o.foliage ?? mixs(k.leafTeal, k.water, 0.21);
  const bark = o.bark ?? mixs(k.leafMid, k.leafNear, 0.72),
    warm = mixs(k.wood, mixs(k.leafWarm, k.warmLight, 0.58), 0.61);
  const limb = new Path2D(
    'M-80 656 Q-25 386 78 218 Q85 148 112 -19 H227 Q208 90 179 162 Q262 112 363 -21 H484 Q434 54 386 109 Q601 74 706 -24 H779 Q603 129 374 134 Q166 331 78 496 Q25 591 -54 657 Z'
  );
  c.save();
  c.scale(w / 1080, h / 690);
  c.beginPath();
  c.rect(0, 0, 1080, 690);
  c.clip();
  c.fillStyle = green;
  c.fill(new Path2D('M0 270 Q79 199 104 125 Q352 38 583 35 Q852 109 890 37 L970 -10 H-1Z'));
  const shade = mulberry32((o.seed ?? 39) + 1393);
  // The smaller tree seen through the fork. Keep the fine silhouette
  // behind the trunk and light just the tops that reach past it.
  for (let j = 0; j < 3; j++) {
    // Each cluster has a branch, even at the open end where the
    // smaller clusters need not touch their neighbours.
    const base = mixs(green, k.leafMid, 0.81 - 0.29 * j);
    const root = 270 + 102 * j;
    c.fillStyle = mixs(base, bark, .36);
    c.beginPath();
    c.moveTo(0, root + 25);
    c.quadraticCurveTo(140, root - 42, 281, root - 2);
    c.quadraticCurveTo(361, root + 21, 469, root + 109);
    c.quadraticCurveTo(350, root + 28, 278, root + 14);
    c.quadraticCurveTo(152, root - 20, 0, root + 57);
    c.fill();
    for (let i = 0; i < 24; i++) {
      const x = 36 + i * 19 + shade() * 30,
        y = 256 + 104 * j + 0.546 * Math.max(0, x - 277) + shade() * 81;
      const start = x - 72;
      c.beginPath();
      c.moveTo(start, root - 14 + .00084 * (start - 154) ** 2);
      c.quadraticCurveTo(x - 39, y - 14, x, y - 19);
      c.strokeStyle = mixs(base, bark, .35);
      c.lineWidth = 4;
      c.stroke();
      c.save();
      c.translate(x, y);
      paintCrown(c, R, 21 + 36 * shade(), {
        base,
        lit: mixs(base, k.leafLit, 0.24 + 0.31 * shade()),
        light: L,
        seed: Math.floor(shade() * 79193),
      });
      c.restore();
    }
  }
  c.fillStyle = bark;
  c.fill(limb);
  c.save();
  c.clip(limb);
  c.fillStyle = lgrad(c, 125, 139, 303, 269, [
    [0, bark],
    [0.54, mixs(bark, k.woodDark, 0.19)],
    [0.83, mixs(bark, k.wood, 0.61)],
    [1, warm],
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
  c.fillStyle = mixs(k.wood, warm, 0.31);
  c.fill(
    new Path2D(
      'M14 581 Q227 279 268 198 L252 243 Q279 202 319 152 L296 191 L354 119 Q304 185 356 144 Q452 145 696 39 L667 124 L370 234 L101 558Z'
    )
  );
  c.fillStyle = warm;
  c.fill(
    new Path2D(
      'M130 469 Q170 354 275 222 L249 267 Q348 130 407 104 L386 117 Q454 115 628 45 L698 68 L369 182 L168 513Z M151 186 Q209 82 198 45 L193 92 L232 5 L210 96 L173 167Z'
    )
  );
  c.fillStyle = mixs(bark, k.woodDark, 0.62);
  c.fill(
    new Path2D(
      'M146 253 Q186 126 375 -3 L237 -2 L102 197 Q173 96 170 84 Q163 169 111 251Z M287 181 Q428 99 564 78 L518 98 Q604 91 662 50 L491 52 L361 120 Z'
    )
  );
  const streaks = mulberry32(131 + (o.seed ?? 39));
  for (let i = 0; i < 42; i++) {
    const y = 76 + streaks() * 358,
      x = 380 - 0.883 * (y - 132) - streaks() * 71;
    c.save();
    c.translate(x, y);
    c.rotate(0.52 + 0.22 * streaks());
    c.scale(0.4 + 0.75 * streaks(), 0.4 + 0.46 * streaks());
    c.fillStyle = i % 3 === 1 ? css(warm, 0.71) : css(bark, 0.74);
    c.fill(new Path2D('M-7 1Q-8 -23 -2 -68 Q -2 -13 7 0 L1 -11 Q6 9 1 69Z'));
    c.restore();
  }
  c.lineWidth = 2.8;
  c.strokeStyle = k.leafWarm;
  c.stroke(limb);
  c.restore();
  c.fillStyle = bark;
  c.fill(new Path2D('M541 95 Q784 91 932 -36 Q790 101 562 103Z M160 123 Q283 100 292 -21 L309 -34 Q279 104 160 132Z'));
  // A few lit clusters break the long dark shape. Smaller strokes turn
  // along the branch instead of lining up in a row along the frame.
  for (let j = 0; j < 30; j++) {
    const x = j < 5 ? rnd() * 131 : j < 10 ? 223 + rnd() * 203 : 475 + rnd() * 475;
    const y = x < 168 ? 51 + rnd() * 121 : x < 456 ? 36 + 22 * rnd() : 8 + rnd() * 64 + (j % 4 === 0 ? 82 : 0);
    const r = 30 + 53 * rnd();
    if (y > 83) {
      c.beginPath();
      c.moveTo(x - r, 11);
      c.quadraticCurveTo(x - 1.03 * r, y - .6 * r, x, y - .37 * r);
      c.strokeStyle = bark;
      c.lineWidth = r * .114;
      c.stroke();
    }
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
        0.46 * len,
        d,
        mixs(leaf, warm, clamp(lit * 0.86)),
        {
          lit: mixs(green, k.leafLit, clamp(0.03 + lit * 0.81)),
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
  // A flat foot and four round corners. Closing the crown with a
  // spline across its full width bowed the foot through the floor.
  const stone = new Path2D();
  stone.moveTo(-.402, 0);
  stone.bezierCurveTo(-.493, 0, -.498, -.06, -.481, -.206);
  stone.lineTo(-.437, -.388);
  stone.quadraticCurveTo(-.383, -.478, -.321, -.673);
  stone.bezierCurveTo(-.25, -.864, lane - .224, -top, lane - .062, -top);
  stone.bezierCurveTo(lane + .116, -top, .262, -.927, .356, -.697);
  stone.lineTo(.431, -.442);
  stone.bezierCurveTo(.449, -.284, .491, -.196, .489, -.1);
  stone.quadraticCurveTo(.488, 0, .398, 0);
  stone.closePath();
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
  c.fillStyle = mixs(base, lit, .13);
  c.fill(new Path2D('M-.48 -.62 Q-.27 -1.08 .06 -.83 L.164 -.725 L.054 -.766 L-.053 -.73 L-.19 -.809 Z'));
  c.fillStyle = mixs(lit, k.leafWarm, .37);
  c.fill(new Path2D('M-.411 -.916 L-.26 -.893 L-.097 -.954 L.071 -.91 L-.037 -.949 Q.102 -.939 .211 -.831 L.37 -.748 L.5 -.58 V-1.21 H-.49Z'));
  c.fillStyle = css(lit, .47);
  c.fill(new Path2D('M-.021 -.781 L.105 -.778 L.173 -.716 L.124 -.688 Z M.122 -.808 L.179 -.791 L.242 -.742 Z M.257 -.644 L.383 -.501 L.418 -.346 Z'));
  c.lineWidth = .023;
  c.strokeStyle = css(k.leafWarm, 0.58);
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
  /** Backlight from the painted disc. 0 turns it off. */
  sunlight?: number;
  /** Extra wind from −1 to 1 by time and x across the slope. */
  gust?: (t: number, x: number) => number;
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
  /** In stage units. Also the origin for particles crossing the sun. */
  readonly sun?: { x: number; y: number; r: number; horizon: number };
  private glints: { x: number; y: number; w: number; phase: number }[] = [];
  private gleam: string;
  private key: string;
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
  private sunlight: number;
  private readonly gust?: HillsideOptions['gust'];
  private stems: { art: Art; x: number; y: number; scale: number; phase: number; turn: number }[] = [];
  private blades: { x: number; y: number; rot: number; scale: number; phase: number }[] = [];
  constructor(R: Rig, o: HillsideOptions = {}) {
    const k = R.c,
      seed = o.seed ?? 47,
      rnd = mulberry32(seed),
      res = o.res ?? 1;
    // Bright indoor and morning rigs inherit the night field colours.
    this.dusk = R.rig === 'golden';
    this.sunlight = o.sunlight ?? (this.dusk ? 1 : 0.48);
    if (!(this.sunlight >= 0 && this.sunlight <= 1)) throw Error('Set sunlight between 0 and 1');
    this.gleam = mixs(k.waterLit, k.sun, 0.49);
    this.key = mixs(k.windowWarm, k.sunEdge, 0.624);
    const day = R.night < 0.48;
    const straw = day ? mixs(k.plantLit, k.leafWarm, 0.29) : mixs(k.fieldLit, k.leafWarm, 0.27);
    const green = day ? k.plant : mixs(k.meadow, k.fieldShade, 0.18);
    const greenLow = day ? k.leafTeal : mixs(k.plant, k.leafTeal, 0.28);
    const greenLit = day ? k.plantLit : k.fieldLit;
    this.y = o.y ?? 895;
    this.slope = o.slope ?? 0.153;
    const nf = o.flowers ?? 1;
    if (!(nf >= 0 && res > 0 && Number.isFinite(nf + res + this.slope + this.y)))
      throw Error('Give the hillside a finite position, slope, positive resolution and nonnegative flower density');
    this.gust = o.gust;
    this.angle = Math.atan(this.slope);
    this.side = o.tree === 'right' ? -1 : 1;
    if (o.view !== false) {
      const view = { sun: this.side === 1 ? 0.82 : 0.18, horizon: 0.38, radius: 95, seed, relief: 342, ...o.view };
      const plan = lakePlan(2240, 1180, R, view);
      this.lake = bake(2240, 1180, (c) => paintValley(c, 2240, 1180, R, view), { rim: 0, res: 0.86 * res });
      if (plan.sun) {
        this.sun = { x: plan.x - 160, y: plan.sy - 50, r: plan.r, horizon: plan.y - 50 };
        // Keep the live glints inside the open water beneath the sun.
        const random = mulberry32(seed + 831);
        for (let i = 0; i < 46; i++) {
          const v = random() ** 1.18;
          this.glints.push({ x: random() - 0.5, y: v, w: 0.041 + 0.29 * random(), phase: random() * 6.283 });
        }
      }
    }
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
          // Close the bank below the uneven row of treetops. The
          // lake would show through the gap between two independent
          // crowns on a pan, or under the far range on a steep grade.
          const bank = new Path2D();
          bank.moveTo(0, 763);
          for (let i = 0; i <= 80; i++) {
            const u = i / 80;
            bank.lineTo(2380 * u, 192 + 457 * u + 39 * Math.sin(u * 11));
          }
          bank.lineTo(2380, 763);
          bank.closePath();
          c.fillStyle = lgrad(c, 0, 418, 0, 752, [
            [0, mixs(a, k.fieldShade, 0.59)],
            [1, k.leafTeal],
          ]);
          c.fill(bank);
          c.fillRect(0, 668, 2380, 95);
          c.translate(1870, 268);
          c.transform(1, -0.208, 0, 1, 0, 0);
          paintPines(c, 523, 404, {
            seed: seed + 5,
            n: 26,
            ground: 0.103,
            hr: [81, 202],
            base: k.leafMid,
            lit: k.leafMoon,
          });
          c.restore();
          for (let j = 0; j < 7; j++) {
            c.save();
            const size = 127 + 159 * rnd();
            c.translate(1973 + 88 * j, 692 - 27 * j + 62 * rnd());
            c.scale(1.21, 1.02);
            paintBoulder(c, R, size, 0.6 * size, { base: a, lit: b, seed: j + seed });
            c.restore();
          }
          for (let j = 0; j < 4; j++)
            for (let i = 0; i < 109; i++) {
              const u = i / 108,
                r = 12 + 24 * rnd();
              c.save();
              c.translate(
                21 + u * 2348,
                192 + 452 * u + 32 * j + 39 * Math.sin(u * 11) + 17 * Math.sin(u * 31 + j) + 11 * Math.cos(i * 17)
              );
              paintCrown(c, R, r, {
                seed: i + seed + j * 109,
                base: mixs(k.fieldShade, k.leafMid, rnd() * 0.48),
                lit: mixs(k.field, k.leafWarm, rnd() * 0.61),
                light: [0.285, -1.2],
              });
              c.restore();
            }
          c.save();
          // An open pan can expose the shadowed slope between
          // the crowns and the nearest pines.
          c.translate(0, 269);
          c.transform(1, 0.106, 0, 1, 0, 0);
          paintPines(c, 1564, 263, {
            seed: seed + 971,
            n: 63,
            base: mixs(a, k.leafMid, 0.52),
            lit: mixs(k.leafWarm, k.field, 0.51),
            litK: 0.68,
            hr: [101, 224],
          });
          c.restore();
          c.save();
          c.translate(0, 349);
          paintPines(c, 2380, 385, {
            seed: seed + 36,
            n: 41,
            base: k.leafTeal,
            lit: mixs(k.leafMid, k.leafWarm, 0.38),
            hr: [120, 265],
          });
          c.restore();
        },
        { rim: 0, res: 0.68 * res }
      );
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
        c.translate(0, 62);
        paintMeadow(c, 2550, 263, R, {
          flowers: Math.round(37 * nf),
          petal: mixs(k.lampLight, k.sun, 0.24),
          body: 0.51,
          n: 419,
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
          c.translate(0, 45 + i * 54);
          paintMeadow(c, 2490, 191 + i * 78, R, {
            seed: seed + 2 + i,
            flowers: Math.round((26 + 8 * i) * nf),
            n: 477 - i * 123,
            body: 0.49,
            base: i ? greenLow : mixs(green, greenLit, 0.23),
            lit: i ? greenLit : mixs(straw, k.lampLight, 0.47),
            petal: mixs(k.lampLight, k.sun, 0.26),
          });
          c.restore();
        }
        const line = mulberry32(seed + 43);
        for (let j = 0; j < 11; j++) {
          const x = 172 + j * 219 + (line() - 0.5) * 141;
          c.save();
          c.translate(x, 232 + 91 * line());
          paintWildflowers(c, R, 126 + 74 * line(), 138 + 37 * line(), {
            n: Math.round((1 + 2 * line()) * nf),
            seed: seed + j,
            shade: line() * 0.13,
            petal: k.lampLight,
          });
          c.restore();
        }
      },
      { res: 0.94 * res, rim: 0 }
    );
    const teal = mixs(k.leafTeal, k.plant, 0.09);
    // Paint a few clusters once. Place many along the slope so a
    // gust can move between them without redrawing the meadow.
    // Hide the ends of the stems in the blades underneath. Draw
    // inside the atlas clip so the fade cannot affect other plants.
    const roots = (c: C2, w: number, h: number) => {
      c.globalCompositeOperation = 'destination-out';
      c.fillStyle = lgrad(c, 0, -h, 0, 0, [
        [0, 'rgba(0,0,0,0)'],
        [0.51, 'rgba(0,0,0,0.48)'],
        [0.97, 'black'],
      ]);
      c.fillRect(-w / 2, -h, w, h + 19);
    };
    const flowers = (offset: number, n: number, w: number, h: number): Illustration => [
      w + 38,
      h + 38,
      (c) => {
        paintWildflowers(c, R, w, h, {
          n,
          seed: seed + offset,
          base: mixs(teal, k.plant, 0.56),
          lit: k.fieldLit,
          petal: mixs(k.lampLight, k.paper, 0.18),
          heart: k.windowWarm,
        });
        roots(c, w + 14, h * 0.56);
      },
      { origin: [w / 2 + 19, h + 20], rim: 0.078 },
    ];
    const count = Math.min(62, Math.round(nf * 11));
    const plants = pack<string>(
      {
        spray: [
          552,
          360,
          (c) => {
            paintSpray(c, R, 502, 291, {
              seed: seed + 16,
              density: 17,
              base: teal,
              lit: mixs(k.water, k.plantLit, 0.14),
            });
            paintWildflowers(c, R, 504, 327, {
              seed: seed + 17,
              n: Math.round(5 * nf),
              base: mixs(teal, k.plant, 0.62),
              shade: 0.006,
              petal: k.lampLight,
              heart: mixs(k.warmLight, k.wall, 0.13),
            });
            paintSpray(c, R, 431, 168, {
              seed: seed + 19,
              tip: 0.893,
              base: teal,
              lit: mixs(teal, k.plantLit, 0.28),
              density: 11,
              broad: true,
            });
            roots(c, 532, 71);
          },
          { origin: [276, 350], rim: 0.14 },
        ],
        leaves: [
          499,
          323,
          (c) =>
            paintSpray(c, R, 474, 301, {
              seed: seed + 147,
              density: 11,
              tip: 0.91,
              base: mixs(teal, k.plant, 0.153),
              lit: mixs(k.leafTeal, k.plantLit, 0.68),
            }),
          { origin: [249.5, 311], rim: 0.1 },
        ],
        ...(o.rocks !== false
          ? {
              stone: [
                448,
                260,
                (c) => paintBoulder(c, R, 433, 218, { seed }),
                { origin: [224, 248], rim: 0.21 },
              ] as Illustration,
            }
          : {}),
        ...(count > 0
          ? { daisies: flowers(76, 2, 166, 145), bud: flowers(73, 1, 114, 136), sprig: flowers(121, 4, 186, 156) }
          : {}),
      },
      0.94 * res
    );
    this.spray = plants.spray!;
    this.leaves = plants.leaves!;
    this.stone = plants.stone;
    if (count > 0) {
      const random = mulberry32(seed + 21);
      const choices = [plants.daisies, plants.bud, plants.sprig];
      for (let i = 0; i < count; i++) {
        const x = (2184 * (i + random())) / count - 132;
        const depth = random();
        const scale = 0.443 + 0.45 * depth;
        const y = this.floor(x) + 36 + 98 * depth;
        this.stems.push({
          art: choices[Math.floor(random() * 3)]!,
          x,
          y,
          scale,
          phase: random() * 6.28,
          turn: this.angle + this.side * random() * 0.59 - 0.21,
        });
      }
    }
    for (let i = 0; i < 11; i++) {
      const x = -163 + i * 211 + 84 * rnd();
      this.blades.push({
        x,
        y: this.floor(x) + 249 + 83 * rnd(),
        rot: 0.46 * (rnd() - 0.35) + this.side * 0.733,
        scale: 0.584 + 0.396 * rnd(),
        phase: rnd() * 6.28,
      });
    }
  }
  private wind(t: number, x: number) {
    return this.gust ? clamp(this.gust(t, x), -1, 1) : 0;
  }
  floor(x: number) {
    return this.y + (x - 960) * this.slope;
  }

  /** Plant the feet at floor(x) and follow the grade. Face the
   * audience by default. Give view:'side' for a profile walkTo. */
  stand(st: Stage, actor: Squirrel, x: number, pose: SqPose, o: SqDrawOpts = {}) {
    const view = o.view ?? 'front';
    actor.draw(st, x, this.floor(x), actor.onSlope(pose, this.slope, { view, face: o.face }), {
      tint: this.dusk
        ? [0.638, 0.674, 0.562]
        : this.sun
          ? [1 - 0.24 * this.sunlight, 1 - 0.205 * this.sunlight, 1 - 0.32 * this.sunlight]
          : undefined,
      light: this.dusk ? { rim: 0.62 } : undefined,
      sources:
        this.sunlight && this.sun
          ? [
              {
                ...this.sun,
                r: 3470,
                depth: 5.28,
                near: 0.83,
                wash: 0.554 * this.sunlight,
                width: 7.5,
                color: this.key,
                rim: 3.28 * this.sunlight,
                backlight: true,
              },
            ]
          : undefined,
      ...o,
      view,
    });
  }
  back(st: Stage, t: number) {
    if (this.lake)
      st.sprite(this.lake, 960, 540, { depth: 5.28, haze: 0, tint: this.dusk ? [1.218, 1.027, 0.976] : undefined });
    if (this.sun) {
      const { x, y, r, horizon } = this.sun,
        depth = 5.28;
      if (this.dusk) st.glow(x, y, r * 4.19, this.gleam, { depth, haze: 0, alpha: 0.051 });
      const length = (1130 - horizon) * 0.72;
      for (const mark of this.glints) {
        const { x: u, y: v, w, phase } = mark,
          q = phase + t * (1.3 + v * 1.44);
        const k = Math.max(0, Math.sin(q)) ** 2;
        if (k < 0.01) continue;
        const px = x + r * (u * (0.57 + v * 0.23) + Math.cos(q) * 0.093);
        const py = horizon + 5 + v * length;
        st.rect(px, py, r * w * (0.49 + k * 1.27), 0.79 + v * 3.62, this.gleam, {
          depth,
          haze: 0,
          alpha: k * (0.52 - v * 0.31),
          add: 0.88,
          gain: 1.34,
        });
      }
    }
    if (this.ridge) st.sprite(this.ridge, 960, this.y - 119, { depth: 1.79, haze: 0.011 });
    if (this.tree)
      st.sprite(this.tree, 960 - 1010 * this.side, -24, {
        depth: 1.22,
        haze: 0,
        sx: 1.07 * this.side,
        sy: 1.13,
        bend: 0.009 * Math.sin(t * 1.48) - 0.023 * this.wind(t, 960 - 812 * this.side),
      });
    st.sprite(this.turf, 960, this.y, { rot: this.angle, tint: this.dusk ? [1.2, 0.99, 0.62] : undefined });
  }
  front(st: Stage, t: number) {
    st.sprite(this.flowers, 960, this.y - 24, { rot: this.angle, tint: this.dusk ? [1.281, 0.985, 0.401] : undefined });
    const tint: [number, number, number] | undefined = this.dusk ? [1.21, 0.928, 0.594] : undefined;
    for (const f of this.stems) {
      const sway =
        0.068 * Math.sin(t * 2.17 + f.phase) + 0.092 * Math.sin(t * 2.7 - f.x * 0.007) + 0.258 * this.wind(t, f.x);
      st.sprite(f.art, f.x, f.y, { scale: f.scale, rot: f.turn + sway * 0.42, bend: sway, depth: 0.88, tint });
    }
    const xNear = 960 - this.side * 936;
    const yNear = this.floor(xNear);
    st.sprite(this.spray, xNear, yNear + 36, {
      depth: 0.884,
      scale: 0.793,
      tint: this.dusk ? [1.142, 0.926, 0.576] : undefined,
      rot: this.angle + 0.036 * this.side,
      bend: 0.037 * Math.cos(t * 1.15) + 0.13 * this.wind(t, xNear),
    });
    st.sprite(this.spray, xNear + 123 * this.side, yNear + 159, {
      depth: 0.86,
      scale: 0.725,
      tint: this.dusk ? [1.18, 0.962, 0.621] : undefined,
      rot: this.angle + 0.152 * this.side,
      sx: -this.side,
      bend: 0.065 * Math.sin(t * 0.83) + 0.162 * this.wind(t, xNear + 123 * this.side),
    });
    st.sprite(this.leaves, xNear + 12 * this.side, yNear + 289, {
      depth: 0.849,
      scale: 1.078,
      sx: this.side,
      bend: 0.031 * Math.cos(t * 1.6) + 0.088 * this.wind(t, xNear + 12 * this.side),
      rot: this.angle - 0.13 * this.side,
    });
    st.sprite(this.spray, xNear + 337 * this.side, yNear + 258, {
      depth: 0.844,
      scale: 0.768,
      bend: 0.089 * Math.cos(t * 1.79) + 0.128 * this.wind(t, xNear + 337 * this.side),
      rot: this.angle + 0.368 * this.side,
    });
    if (this.stone)
      for (const x of [374, 1172])
        st.sprite(this.stone, x, this.floor(x) + 272, { depth: 0.85, sx: x > 960 ? 1 : -1, rot: this.angle });
    for (const [j, b] of this.blades.entries())
      st.sprite(j % 4 ? this.leaves : this.spray, b.x, b.y, {
        scale: b.scale,
        rot: b.rot,
        bend: 0.071 * Math.cos(t * 1.72 + b.phase) + 0.156 * this.wind(t, b.x),
        gain: 0.789,
        tint: this.dusk ? [0.839, 1.09, 1.178] : undefined,
        depth: 0.76,
      });
  }
}
