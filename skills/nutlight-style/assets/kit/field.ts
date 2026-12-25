// A receding ground plane for painted settings. Bake it once, then
// place the painting at any depth. Positive y points toward the viewer.
import { polyPath, rr } from './art';
import { css, mixs } from './color';
import { pool, type C2 } from './finish';
import type { Rig } from './light';
import { ell, lgrad } from './props';
import { paintStone, streakPath } from './nature';
import { mulberry32, clamp, lerp, noise2 } from '../engine/util';

/** Pebbles, dunes or broken stone on a low plain. Top left origin.
 * The larger pieces are replaced by the caller's painter when supplied,
 * so the same spacing and shadows work with shells, debris, grass or ice. */
export function paintScree(
  c: C2,
  R: Rig,
  w: number,
  h: number,
  o: {
    seed?: number;
    base?: string;
    lit?: string;
    rock?: string;
    maxSize?: number;
    density?: number;
    /** A clear path or foundation, in drawing units. */
    clear?: (x: number, y: number, width: number) => boolean;
    /** Put stones rooted below the path and their shadows on a second,
     * transparent painting. Use the same origin. Draw it over the actors. */
    front?: { c: C2; edge: number | ((x: number) => number) };
    /** The painter starts at the foot, centred below a patch w by h. */
    stone?: (c: C2, w: number, h: number, seed: number) => void;
  } = {}
) {
  if (!(w > 0 && h > 0)) return;
  const k = R.c,
    seed = o.seed ?? 17,
    rnd = mulberry32(seed);
  const base = o.base ?? k.regolithShade,
    lit = o.lit ?? k.regolith,
    rock = o.rock ?? k.rock;
  const max = o.maxSize ?? Math.min(w * 0.058, h * 0.42);
  const side = R.L[0] < 0 ? -1 : 1;
  c.save();
  c.beginPath();
  c.rect(0, 0, w, h);
  c.clip();
  c.fillStyle = lgrad(c, 0, 0, 0, h, [
    [0, mixs(base, lit, 0.9)],
    [0.25, mixs(base, lit, 0.67)],
    [1, mixs(base, lit, 0.28)],
  ]);
  c.fillRect(0, 0, w, h);
  // Long drifts of dust, pale over dark, flatter and closer together with distance. None of them crosses the whole
  // plain, and wide stretches are left alone.
  const drifts = Math.round(clamp((w / h) * 9, 14, 90));
  for (let j = 0; j < drifts; j++) {
    const t = ((j + rnd()) / drifts) ** 1.35,
      wide = lerp(0.1, 0.42, rnd() ** 1.6) * Math.min(w, h * 7),
      thick = h * lerp(0.008, 0.055, t) * (0.6 + 0.9 * rnd()),
      dark = rnd() < 0.52;
    c.save();
    c.translate(rnd() * (w + wide) - wide, t * h);
    c.fillStyle = css(dark ? mixs(base, rock, 0.4) : mixs(lit, k.paper, 0.2), dark ? 0.24 + 0.34 * rnd() : 0.2 + 0.4 * rnd());
    c.fill(streakPath(rnd, wide, thick));
    c.restore();
  }
  // Shallow craters, drawn as the plain sees them: a flat ring, its near wall in the light and its far one in shade.
  for (let j = 0; j < Math.round(drifts * 0.4); j++) {
    const t = ((j + rnd()) / (drifts * 0.4)) ** 1.2, r = h * lerp(0.05, 0.34, t) * (0.4 + 0.9 * rnd() ** 2), q = r * lerp(0.1, 0.2, t), x = rnd() * w, y = h * t;
    if (o.clear?.(x, y, r)) continue;
    c.fillStyle = css(mixs(base, rock, 0.34), 0.5); c.fill(ell(x, y, r, q));
    c.fillStyle = mixs(base, lit, 0.5 - 0.2 * t); c.fill(ell(x - side * r * 0.12, y + q * 0.22, r * 0.86, q * 0.72));
    c.strokeStyle = css(lit, 0.7); c.lineWidth = Math.max(0.6, q * 0.16);
    c.beginPath(); c.ellipse(x, y, r, q, 0, side > 0 ? 2.2 : 0.2, side > 0 ? 3.6 : 1.4); c.stroke();
    c.beginPath(); c.ellipse(x, y + q * 0.1, r * 1.03, q * 1.06, 0, 0.3, 2.5); c.stroke();
  }
  // Grit, in patches. Each larger grain is lit on one side and throws a little shade to the other.
  const n = Math.round(Math.min(4200, (w * h) / 210));
  for (let i = 0; i < n; i++) {
    const t = rnd(),
      x = rnd() * w,
      y = h * t;
    if (noise2(x / (60 + 200 * t), y / (14 + 46 * t), seed) < 0.36) continue;
    const r = (0.12 + 0.88 * t) * h * (0.0014 + 0.014 * rnd() ** 4);
    c.fillStyle = css(rock, 0.24 + 0.5 * rnd());
    c.fill(ell(x - side * r * 0.5, y, r * 1.5, r * 0.42));
    if (r > 0.9) {
      c.fillStyle = css(lit, 0.8);
      c.fill(ell(x + side * r * 0.3, y - r * 0.3, r * 0.66, r * 0.36));
    }
  }
  if (max > 0) {
    const ground = c,
      front = o.front;
    if (front) {
      front.c.save();
      front.c.beginPath();
      front.c.rect(0, 0, w, h);
      front.c.clip();
    }
    const count = Math.ceil(140 * clamp(((o.density ?? 1) * w * h) / (max * max * 42), 0, 12));
    // Back to front by construction. Distant pieces coalesce into
    // one shadow and a fleck with no need for their smaller facets.
    for (let j = 0; j < count; j++) {
      const t = (j + rnd()) / count,
        y = h * t,
        x = rnd() * w;
      // A few boulders, and many more stones than those.
      const a = max * (0.15 + 0.81 * t) * (0.05 + 0.95 * rnd() ** 5),
        b = a * (0.3 + 0.2 * rnd());
      const hue = rnd(),
        stretch = rnd();
      if (o.clear?.(x, y, a)) continue;
      const c = front && y > (typeof front.edge === 'number' ? front.edge : front.edge(x)) ? front.c : ground;
      c.save();
      c.translate(x, y);
      c.fillStyle = css(rock, 0.3 + 0.41 * t);
      const dx = -side * (0.65 + stretch * 0.82) * a;
      c.fill(
        polyPath([
          [-0.48 * a, -0.073 * b],
          [dx, -0.16 * b],
          [dx * 0.81, 0.07 * b],
          [dx * 0.51, 0.09 * b],
          [dx * 0.36, 0.18 * b],
          [0.44 * a, 0.032 * b],
        ])
      );
      c.fillStyle = css(rock, 0.78);
      c.fill(ell(0, 0, 0.51 * a, 0.084 * b));
      if (a < 5) {
        c.fill(
          polyPath([
            [-a * 0.5, 0],
            [0, -b],
            [0.5 * a, 0],
          ])
        );
      } else if (o.stone) o.stone(c, a, b, seed + j);
      else {
        const soil = mixs(base, lit, lerp(0.8, 0.34, t)),
          stone = mixs(rock, base, 0.42 + 0.3 * hue);
        paintStone(c, R, a, b, { seed: seed + j, base: stone, lit: mixs(base, lit, 0.94), round: hue, ground: soil });
        // Its own rubble gathers at the foot. It stays inside the stone's width so a clear lane stays clear.
        if (a > 22) {
          const chips = 2 + Math.floor(4 * hue);
          for (let q = 0; q < chips; q++) {
            const u = (((q * 0.618 + hue) % 1) - 0.5) * 0.92,
              s = a * (0.05 + 0.08 * ((q * 0.37 + stretch) % 1));
            c.save();
            c.translate(a * u, b * (0.05 + 0.08 * ((q * 0.71 + hue) % 1)));
            paintStone(c, R, s, s * 0.6, { seed: seed + j * 7 + q, base: stone, lit });
            c.restore();
          }
        }
      }
      c.restore();
    }
    front?.c.restore();
  }
  c.restore();
}

/** A tilted sheet of glass in a folding stand. Bottom centre.
 * Useful for solar panels, information boards and greenhouse panes.
 * Top edge moves right by slant times h. Draw into the glass in
 * its own coordinates, from (0,0) to (w,h). */
export function paintArray(
  c: C2,
  R: Rig,
  w: number,
  h: number,
  o: {
    slant?: number;
    base?: string;
    frame?: string;
    cols?: number;
    rows?: number;
    draw?: (c: C2) => void;
  } = {}
) {
  if (!(w > 0 && h > 0)) return;
  const k = R.c,
    steel = o.frame ?? k.baseMetal,
    base = o.base ?? k.solar;
  const shade = mixs(steel, k.structDeep, 0.73),
    lit = mixs(steel, k.paper, 0.71);
  const s = o.slant ?? -0.83,
    dx = h * s,
    bar = 0.052 * h;
  c.save();
  c.fillStyle = css(k.structDeep, 0.69);
  c.fill(ell(dx * 0.26, 0, (w + Math.abs(dx)) * 0.58, 0.07 * h));
  for (const x of [-0.43 * w, 0.43 * w]) {
    const leg = new Path2D();
    leg.moveTo(x + dx, 0);
    leg.lineTo(x + dx, -h);
    leg.lineTo(x, h * -0.03);
    leg.closePath();
    c.lineJoin = 'round';
    c.lineWidth = bar * 1.84;
    c.strokeStyle = shade;
    c.stroke(leg);
    c.lineWidth = 0.54 * bar;
    c.strokeStyle = steel;
    c.stroke(leg);
    c.fillStyle = k.structDeep;
    c.fillRect(x + dx - 2 * bar, -1.2 * bar, 4.3 * bar, 1.5 * bar);
  }
  c.transform(1, 0, -s, 1, dx - w / 2, -h);
  c.fillStyle = shade;
  c.fillRect(-bar, -bar, w + bar * 2, h + bar * 1.18);
  c.fillStyle = lit;
  c.fillRect(-bar, -bar, w + bar * 2, h + bar * 0.79);
  c.fillStyle = lgrad(c, 0, 0, 0, h, [
    [0, mixs(base, k.slot, 0.12)],
    [1, base],
  ]);
  c.fillRect(0, 0, w, h);
  c.beginPath();
  c.rect(0, 0, w, h);
  c.clip();
  c.save();
  if (o.draw) o.draw(c);
  else {
    const cols = o.cols ?? 4,
      rows = o.rows ?? 2;
    c.fillStyle = css(lit, 0.83);
    for (let i = 1; i < cols; i++) c.fillRect((i * w) / cols - 0.23 * bar, 0, 0.46 * bar, h);
    for (let i = 1; i < rows; i++) c.fillRect(0, (i * h) / rows - 0.31 * bar, w, 0.62 * bar);
    c.fillStyle = css(k.slot, 0.32);
    for (let i = 1; i < rows * 7; i++) c.fillRect(0, (i * h) / rows / 7, w, 0.116 * bar);
  }
  c.restore();
  c.fillStyle = css(k.paper, 0.11);
  c.fill(
    polyPath([
      [0, 0],
      [w * 0.69, 0],
      [w * 0.22, h],
      [0, h],
    ])
  );
  c.restore();
}

/** A pressurised hull standing on the ground, for a base, a tank or a cabin (04): a panelled barrel whose near end, on the
 * right, swells into a nose. One side is in the light and the other in a cool shade of the same enamel. A long one has a
 * lit arched door in its wall. `glow` turns it into a glazed tunnel with the lamps on inside, `fan` cuts a half-round
 * window high in the wall, `tower` stands a small control room on its back. `end(c)` draws on the round hatch in the nose
 * (radius 1). Centre the origin under the hull. */
export function paintPod(
  c: C2,
  R: Rig,
  w: number,
  h: number,
  o: {
    base?: string;
    accent?: string;
    ribs?: number;
    glow?: boolean;
    fan?: boolean;
    tower?: boolean;
    door?: boolean;
    end?: (c: C2) => void;
  } = {}
) {
  if (!(w > 0 && h > 0)) return;
  const k = R.c,
    steel = o.base ?? k.baseMetal,
    hot = o.accent ?? k.windowWarm,
    side = R.L[0] < 0 ? -1 : 1;
  const lit = mixs(steel, k.paper, 0.5),
    mid = mixs(steel, k.metal, 0.2),
    shade = mixs(steel, k.metal, 0.76),
    deep = mixs(mixs(steel, k.metal, 0.9), k.ink, 0.36),
    seam = css(mixs(shade, deep, 0.7), 0.8);
  const y = h * 0.47,
    a = Math.min(0.24 * h, 0.2 * w),
    b = Math.min(0.5 * h, 0.4 * w),
    x1 = -w / 2 + a,
    x2 = w / 2 - b,
    n = Math.max(1, Math.round(o.ribs ?? 3));
  // Half a ring round the barrel, on the side that shows.
  const ring = (x: number, k = 1) => {
    const p = new Path2D();
    p.ellipse(x, 0, a * k, y, 0, Math.PI * 0.5, Math.PI * 1.5);
    return p;
  };
  const arch = (x: number, foot: number, wide: number, tall: number) => {
    const p = new Path2D(), r = wide / 2;
    p.moveTo(x - r, foot);
    p.lineTo(x - r, foot - tall + r);
    p.arc(x, foot - tall + r, r, Math.PI, 0);
    p.lineTo(x + r, foot);
    p.closePath();
    return p;
  };
  c.save();
  // The shade it stands in, thrown away from the light, and a plinth with its feet.
  c.fillStyle = css(k.rock, 0.6);
  c.fill(ell(-side * w * 0.06, 0, w * 0.55, h * 0.05));
  c.translate(0, -h * 0.5);
  if (o.tower) {
    const t = h * 0.3, q = w * 0.3, X = x2 - w * 0.16;
    const box = polyPath([[X - q * 0.56, -y + 4], [X - q * 0.44, -y - t], [X + q * 0.44, -y - t], [X + q * 0.6, -y + 4]]);
    c.fillStyle = lgrad(c, X - q * 0.5, 0, X + q * 0.6, 0, side > 0 ? [[0, shade], [0.62, mixs(shade, mid, 0.5)], [0.64, lit], [1, mid]] : [[0, lit], [0.36, mid], [0.38, shade], [1, shade]]);
    c.fill(box);
    c.fillStyle = lit;
    c.fill(rr(X - q * 0.46, -y - t - h * 0.02, q * 0.92, h * 0.035, h * 0.015));
    c.save();
    c.clip(box);
    for (const [u, v, g] of [[-0.3, 0.2, 0], [-0.06, 0.15, 0], [0.24, 0.2, 1]] as const) {
      c.fillStyle = deep;
      c.fill(rr(X + q * u - q * 0.01, -y - t * 0.74 - h * 0.008, q * v + q * 0.02, t * 0.3 + h * 0.016, h * 0.012));
      c.fillStyle = g ? k.lampLight : mixs(k.metal, k.slot, 0.16);
      c.fill(rr(X + q * u, -y - t * 0.74, q * v, t * 0.3, h * 0.008));
    }
    c.strokeStyle = seam;
    c.lineWidth = h * 0.008;
    c.stroke(new Path2D(`M${X - q} ${-y - t * 0.24}H${X + q}M${X + q * 0.18} ${-y - t}V${-y}`));
    c.restore();
  }
  const body = new Path2D();
  body.moveTo(x1, -y);
  body.lineTo(x2, -y);
  body.bezierCurveTo(x2 + b * 0.62, -y, x2 + b, -y * 0.62, x2 + b, 0);
  body.bezierCurveTo(x2 + b, y * 0.66, x2 + b * 0.66, y, x2, y);
  body.lineTo(x1, y);
  body.bezierCurveTo(x1 - a * 0.8, y, x1 - a, y * 0.6, x1 - a, 0);
  body.bezierCurveTo(x1 - a, -y * 0.64, x1 - a * 0.72, -y, x1, -y);
  body.closePath();
  if (o.glow) {
    // Lamps inside: the glass is brightest along the middle, and the ribs stand dark against it.
    c.fillStyle = lgrad(c, 0, -y, 0, y, [[0, mixs(hot, k.led, 0.4)], [0.2, hot], [0.44, mixs(hot, k.lampLight, 0.9)], [0.62, mixs(hot, k.lampLight, 0.6)], [1, mixs(hot, deep, 0.45)]]);
    c.fill(body);
    c.save();
    c.clip(body);
    const dark = mixs(deep, mixs(hot, k.led, 0.5), 0.3);
    c.fillStyle = css(dark, 0.75);
    for (const v of [-0.42, 0.3]) c.fillRect(-w / 2, y * v, w, h * 0.028);
    for (let j = 0; j <= n + 1; j++) {
      const x = x1 + ((x2 + b * 0.6 - x1) * j) / (n + 1);
      c.lineWidth = h * 0.05; c.strokeStyle = dark; c.stroke(ring(x));
      c.lineWidth = h * 0.014; c.strokeStyle = css(k.lampLight, 0.5); c.stroke(ring(x + h * 0.026));
    }
    c.restore();
    // It plugs into a thick collar.
    for (const [x, m] of [[x2 + b * 0.62, 1.12], [x1 - a * 0.1, 1.06]] as const) {
      const col = mixs(shade, mixs(hot, k.rock, 0.6), 0.45);
      c.save(); c.translate(x, 0); c.scale(1, m);
      c.lineWidth = h * 0.17; c.strokeStyle = mixs(col, deep, 0.6); c.stroke(ring(0, 0.8));
      c.lineWidth = h * 0.1; c.strokeStyle = col; c.stroke(ring(h * 0.012, 0.8));
      c.lineWidth = h * 0.022; c.strokeStyle = mixs(col, k.lampLight, 0.5); c.stroke(ring(h * 0.05, 0.8));
      c.restore();
    }
    pool(c, 0, 0, w * 0.6, h * 0.8, hot, 0.3);
    c.restore();
    return;
  }
  // Enamel: along the back it catches the light, the flank turns away from it, and the nose looks into it (or not).
  c.fillStyle = lgrad(c, 0, -y, 0, y, [[0, lit], [0.055, mid], [0.1, mixs(shade, mid, 0.5)], [0.34, mixs(shade, mid, 0.12)], [0.7, shade], [0.88, mixs(shade, deep, 0.45)], [1, deep]]);
  c.fill(body);
  c.save();
  c.clip(body);
  const nose = new Path2D();
  nose.ellipse(x2, 0, a * 0.9, y * 1.02, 0, Math.PI * 0.5, Math.PI * 1.5);
  nose.lineTo(w, -h); nose.lineTo(w, h);
  nose.closePath();
  if (side > 0) {
    c.fillStyle = lgrad(c, x2 - a, -y, x2 + b, y * 0.7, [[0, mid], [0.3, lit], [0.62, mid], [1, mixs(mid, shade, 0.5)]]);
    c.fill(nose);
    // It rounds back into shade at its edge and underneath.
    c.fillStyle = lgrad(c, 0, y * 0.1, 0, y, [[0, css(shade, 0)], [0.62, css(shade, 0.5)], [1, css(deep, 0.92)]]);
    c.fill(nose);
  } else {
    c.fillStyle = lgrad(c, x2 - a, 0, x2 + b, 0, [[0, css(deep, 0.12)], [1, css(deep, 0.6)]]);
    c.fill(nose);
    c.fillStyle = lgrad(c, x1 - a, 0, x2, 0, [[0, css(lit, 0.9)], [0.3, css(mid, 0.8)], [0.75, css(mid, 0)]]);
    c.fillRect(-w / 2, -y, w, y * 1.5);
  }
  // Panels: rings round the barrel, two long seams, and on the nose the plates that run out from its hatch.
  c.strokeStyle = seam;
  c.lineWidth = Math.max(0.5, h * 0.011);
  for (let j = 1; j <= n; j++) {
    const x = x1 + ((x2 - x1) * (j - 0.25 * (j % 2))) / (n + 0.4);
    c.stroke(ring(x));
    c.save(); c.translate(h * 0.013, 0); c.strokeStyle = css(lit, 0.34); c.stroke(ring(x)); c.restore();
  }
  c.stroke(new Path2D(`M${-w / 2} ${-y * 0.66}H${x2 - a * 0.7}M${-w / 2} ${y * 0.56}H${x2 - a * 0.72}`));
  c.lineWidth = Math.max(0.6, h * 0.018);
  c.strokeStyle = css(side > 0 ? lit : mid, 0.9);
  c.stroke(ring(x2, 0.9));
  c.lineWidth = Math.max(0.5, h * 0.01);
  c.strokeStyle = seam;
  const hx = x2 + b * 0.16, hr = Math.min(a * 0.62, b * 0.44), hy = y * 0.72;
  c.beginPath();
  for (const [u, v, X, Y] of [[0.5, -0.86, b * 0.62, -y], [1, -0.2, b * 1.1, -y * 0.42], [1, 0.32, b * 1.1, y * 0.5], [0.4, 0.92, b * 0.5, y * 1.05]] as const) {
    c.moveTo(hx + hr * u, hy * v);
    c.quadraticCurveTo(hx + (hr * u + X) * 0.55, hy * v * 0.5 + Y * 0.45, x2 + X, Y);
  }
  c.stroke();
  // The hatch, and what is painted on it.
  c.save();
  c.translate(hx, 0); c.scale(hr, hy);
  c.fillStyle = mixs(shade, deep, 0.3); c.fill(ell(0, 0, 1.06, 1.03));
  c.fillStyle = side > 0 ? lgrad(c, -1, -0.8, 1, 0.8, [[0, mid], [0.46, lit], [1, mid]]) : lgrad(c, -1, 0, 1, 0, [[0, mixs(shade, mid, 0.5)], [1, shade]]);
  c.fill(ell(0, 0, 1, 1));
  if (o.end) { c.beginPath(); c.ellipse(0, 0, 1, 1, 0, 0, 7); c.clip(); o.end(c); }
  else {
    c.fillStyle = mixs(shade, deep, 0.4); c.fill(ell(-0.55, 0.06, 0.2, 0.08));
    c.fillStyle = hot; c.fillRect(-0.36, -0.44, 0.34, 0.05);
  }
  c.restore();
  // Marks in the light's own colour, and vents low down.
  const wall = x2 - a - x1;
  if (h > 40 && wall > h * 0.3) {
    c.fillStyle = hot;
    c.fill(rr(x1 + h * 0.04, -y * 0.52, h * 0.13, h * 0.055, h * 0.012));
    c.fillStyle = css(hot, 0.75);
    c.fillRect(x1 + wall * 0.62, y * 0.14, h * 0.08, h * 0.016); c.fillRect(x1 + wall * 0.62, y * 0.21, h * 0.05, h * 0.016);
    c.fillStyle = css(deep, 0.8);
    c.fill(rr(x1 + wall * 0.52, y * 0.66, h * 0.2, h * 0.07, h * 0.01));
  }
  if (o.fan) {
    // Half a wheel of glass with the room's light behind it.
    const r = Math.min(0.3 * h, wall * 0.55 + a * 0.6), fx = x1 + r * 0.8, fy = -y * 0.26, pane = new Path2D();
    pane.moveTo(fx - r, fy); pane.arc(fx, fy, r, Math.PI, 0); pane.closePath();
    c.save(); c.transform(0.92, -0.05, 0, 1, fx * 0.08, 0);
    c.lineWidth = h * 0.05; c.strokeStyle = side > 0 ? mid : lit; c.stroke(pane);
    c.fillStyle = lgrad(c, 0, fy - r, 0, fy, [[0, mixs(hot, k.led, 0.25)], [0.6, mixs(hot, k.lampLight, 0.7)], [1, k.lampLight]]);
    c.fill(pane);
    c.save(); c.clip(pane);
    c.strokeStyle = css(mixs(deep, hot, 0.35), 0.85); c.lineWidth = h * 0.014;
    c.beginPath();
    for (const q of [0.22, 0.42, 0.62, 0.82]) { c.moveTo(fx, fy); c.lineTo(fx - r * 1.2 * Math.cos(Math.PI * q), fy - r * 1.2 * Math.sin(Math.PI * q)); }
    c.moveTo(fx + r * 0.5, fy); c.arc(fx, fy, r * 0.5, 0, Math.PI, true);
    c.stroke();
    c.restore(); c.restore();
    pool(c, fx, fy - r * 0.4, r * 1.7, r * 1.5, hot, 0.3);
  }
  c.restore();
  // Its foot: a dark plinth, blocks under it, lamplight on their near faces.
  c.fillStyle = deep;
  c.fill(rr(x1 - a * 0.5, y * 0.9, w - a - b * 0.6, h * 0.06, h * 0.02));
  for (const u of [0.02, 0.36, 0.7, 0.98]) {
    const x = lerp(x1 - a * 0.3, x2 + b * 0.36, u);
    c.fillStyle = mixs(deep, k.ink, 0.3); c.fill(rr(x - h * 0.06, y * 0.92, h * 0.13, h * 0.075, h * 0.014));
    c.fillStyle = css(hot, 0.8); c.fillRect(x - h * 0.02, y * 0.95, h * 0.07, h * 0.02);
  }
  if ((o.door ?? w > h * 1.5) && h > 24) {
    // A lit arch in the long wall, in a deep frame, spilling light on the ground.
    const x = x1 + h * 0.06, foot = y * 1.02, wide = 0.2 * h, tall = 0.5 * h;
    c.fillStyle = mixs(shade, mixs(hot, k.rock, 0.5), 0.4); c.fill(arch(x, foot, wide * 1.5, tall * 1.13));
    c.fillStyle = css(mid, 0.8); c.lineWidth = h * 0.012; c.strokeStyle = css(lit, 0.7); c.stroke(arch(x, foot, wide * 1.5, tall * 1.13));
    c.fillStyle = mixs(hot, deep, 0.34); c.fill(arch(x, foot, wide * 1.16, tall * 1.04));
    c.fillStyle = lgrad(c, 0, foot - tall, 0, foot, [[0, hot], [0.5, mixs(hot, k.lampLight, 0.9)], [1, mixs(hot, k.lampLight, 0.3)]]);
    c.fill(arch(x, foot, wide, tall * 0.97));
    c.strokeStyle = css(mixs(deep, hot, 0.4), 0.8); c.lineWidth = h * 0.012;
    c.stroke(new Path2D(`M${x} ${foot - tall * 0.96}V${foot}M${x - wide / 2} ${foot - tall * 0.55}h${wide}`));
    pool(c, x, foot - tall * 0.4, h * 0.34, h * 0.42, hot, 0.34);
    pool(c, x + side * h * 0.04, foot + h * 0.02, h * 0.36, h * 0.07, hot, 0.5);
  }
  c.restore();
}

/** Wheel at the origin. All marks turn with the tread. Add light
 * from the room with the sprite so it stays put as the wheel rolls. */
export function paintWheel(
  c: C2,
  R: Rig,
  r: number,
  o: {
    tread?: number;
    rim?: string;
    accent?: string;
    hub?: (c: C2) => void;
  } = {}
) {
  if (!(r > 0)) return;
  const k = R.c,
    rim = o.rim ?? k.metalLit,
    accent = o.accent ?? k.led;
  const dim = mixs(rim, k.structDeep, 0.51),
    dark = mixs(k.structDeep, k.ink, 0.67);
  const t = Math.round(o.tread ?? 16);
  c.save();
  c.scale(r, r);
  c.fillStyle = dark;
  c.fill(ell(0, 0, 1, 1));
  c.fillStyle = mixs(k.metal, dark, 0.72);
  c.fill(ell(0, 0, 0.88, 0.88));
  c.save();
  c.clip(ell(0, 0, 1, 1));
  for (let i = 0; i < t; i++) {
    c.fillStyle = dim;
    c.fill(rr(-1, -0.783 / t, 0.17, 1.566 / t, 0.032));
    c.rotate((2 * Math.PI) / t);
  }
  c.restore();
  for (const [a, col] of [
    [0.71, dark],
    [0.6, rim],
    [0.51, dim],
    [0.46, dark],
  ] as const) {
    c.fillStyle = col;
    c.fill(ell(0, 0, a, a));
  }
  c.save();
  c.scale(0.52, 0.52);
  if (o.hub) {
    c.clip(ell(0, 0, 1, 1));
    o.hub(c);
  } else {
    for (let i = 0; i < 6; i++) {
      c.fillStyle = rim;
      c.fill(
        polyPath([
          [-0.11, -1],
          [0.12, -1],
          [0.22, -0.17],
          [-0.19, -0.17],
        ])
      );
      c.rotate(Math.PI / 3);
    }
    c.fillStyle = dim;
    c.fill(ell(0, 0, 0.63, 0.63));
    c.fillStyle = accent;
    c.fill(ell(0, 0, 0.44, 0.44));
  }
  c.restore();
  c.restore();
}
