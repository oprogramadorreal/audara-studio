// A receding ground plane for painted settings. Bake it once, then
// place the painting at any depth. Positive y points toward the viewer.
import { polyPath, rr } from './art';
import { css, mixs } from './color';
import { pool, type C2 } from './finish';
import type { Rig } from './light';
import { ell, lgrad } from './props';
import { paintStone, streakPath } from './nature';
import { mulberry32, clamp, hash, lerp, noise2 } from '../engine/util';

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
  // Low swells all over it: a thread of shade with a thread of light along its back, short and many, flat in the distance.
  const swell = [new Path2D(), new Path2D(), new Path2D()], swells = Math.round(clamp((w * h) / 1500, 40, 420));
  for (let j = 0; j < swells; j++) {
    const t = ((j + rnd()) / swells) ** 1.2, long = lerp(0.06, 0.4, t) * h * (0.5 + 1.6 * rnd() ** 2), thick = h * lerp(0.004, 0.017, t) * (0.6 + 0.8 * rnd()), x = rnd() * w, y = t * h;
    if (noise2(x / (40 + 160 * t) + 9, y / (10 + 30 * t), seed) < 0.42) continue;
    const shade = streakPath(rnd, long, thick);
    swell[j % 2]!.addPath(shade, new DOMMatrix([1, 0, 0, 1, x, y]));
    if (rnd() < 0.7) swell[2]!.addPath(shade, new DOMMatrix([0.8, 0, 0, 0.5, x + side * long * 0.14, y - thick * 0.8]));
  }
  c.fillStyle = css(mixs(base, rock, 0.5), 0.34); c.fill(swell[0]!);
  c.fillStyle = css(mixs(base, rock, 0.3), 0.4); c.fill(swell[1]!);
  c.fillStyle = css(mixs(lit, k.paper, 0.3), 0.42); c.fill(swell[2]!);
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
      const a = max * (0.15 + 0.81 * t) * (0.05 + 0.95 * rnd() ** lerp(5.4, 3.4, t)),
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
        const soil = mixs(mixs(base, lit, lerp(0.8, 0.34, t)), rock, 0.26),
          stone = mixs(rock, base, 0.2 + 0.34 * hue);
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

/** A pressurised hull standing on the ground, for a base, a tank or a cabin (04): a barrel of white enamel in flat facets,
 * bolted together with hoops, its near end on the right with a round hatch sunk deep in it. A long one has a lit arched
 * door in its wall, portholes, and its machinery on its back. `glow` turns it into a glazed tunnel with the lamps on
 * inside, `fan` cuts a half-round window high in the wall, `tower` stands a small control room on it. `end(c)` draws on
 * the round hatch (radius 1). Centre the origin under the hull. */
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
    seed?: number;
    end?: (c: C2) => void;
  } = {}
) {
  if (!(w > 0 && h > 0)) return;
  const k = R.c,
    steel = o.base ?? k.baseMetal,
    hot = o.accent ?? k.windowWarm,
    side = R.L[0] < 0 ? -1 : 1,
    seed = o.seed ?? Math.round(w * 7 + h);
  const lit = mixs(steel, k.paper, 0.62),
    mid = mixs(steel, k.metal, 0.12),
    low = mixs(steel, k.metal, 0.34),
    shade = mixs(steel, k.metal, 0.6),
    deep = mixs(mixs(steel, k.metal, 0.94), k.ink, 0.3),
    seam = mixs(shade, deep, 0.45);
  const y = h * 0.47,
    a = Math.min(0.27 * h, 0.2 * w),
    x1 = -w / 2 + a * 0.5,
    x2 = w / 2 - a,
    n = Math.max(1, Math.round(o.ribs ?? 3)),
    fine = Math.max(0.6, h * 0.011);
  /** Half a ring round the barrel, on the side that shows. */
  const ring = (x: number, r = 1, wide = 1) => {
    const p = new Path2D();
    p.ellipse(x, 0, a * wide, y * r, 0, Math.PI * 0.5, Math.PI * 1.5);
    return p;
  };
  /** The wall between two rings, from one height to another (−1 the top, 1 the foot), as the barrel's curve carries it. */
  const wall = (from: number, to: number, top: number, foot: number) => {
    const p = new Path2D(), A = Math.asin(top), B = Math.asin(foot);
    p.ellipse(from, 0, a, y, 0, Math.PI - B, Math.PI - A);
    p.ellipse(to, 0, a, y, 0, Math.PI - A, Math.PI - B, true);
    p.closePath();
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
  const dot = (x: number, v: number, r: number, col: string) => { c.fillStyle = col; c.fill(ell(x, v, r, r)); };
  /** A hoop bolted round the barrel at x. */
  const hoop = (x: number, wide: number, up: number, tone = mid, bolts = true) => {
    c.lineCap = 'butt';
    c.lineWidth = wide * 1.5; c.strokeStyle = css(deep, 0.5); c.stroke(ring(x + wide * 0.62, up * 0.985));
    c.lineWidth = wide; c.strokeStyle = lgrad(c, 0, -y, 0, y, [[0, lit], [0.2, mixs(tone, lit, 0.6)], [0.5, tone], [0.82, mixs(tone, shade, 0.7)], [1, deep]]); c.stroke(ring(x, up));
    c.lineWidth = wide * 0.24; c.strokeStyle = css(seam, 0.9); c.stroke(ring(x - wide * 0.46, up));
    c.strokeStyle = css(lit, 0.85); c.stroke(ring(x + wide * 0.36, up));
    if (bolts && h > 40) for (const v of [-0.78, -0.5, -0.16, 0.2, 0.54, 0.82]) dot(x - a * Math.sqrt(1 - v * v), v * y * up, wide * 0.17, deep);
  };
  c.save();
  // The shade it stands in, thrown away from the light.
  c.fillStyle = css(k.rock, 0.66);
  c.fill(ell(-side * w * 0.05, 0, w * 0.56, h * 0.055));
  c.translate(0, -h * 0.5);

  if (o.glow) {
    // A tunnel of glass. The lamps are brightest along its middle, and its ribs stand dark against them.
    const tube = wall(x1, x2 + a, -1, 1);
    tube.addPath(ell(x2 + a * 0.4, 0, a, y));
    c.fillStyle = lgrad(c, 0, -y, 0, y, [[0, mixs(hot, k.led, 0.62)], [0.16, mixs(hot, k.led, 0.16)], [0.42, mixs(hot, k.lampLight, 0.94)], [0.6, mixs(hot, k.lampLight, 0.5)], [0.84, mixs(hot, k.led, 0.3)], [1, mixs(hot, deep, 0.62)]]);
    c.fill(tube);
    c.save();
    c.clip(tube);
    const dark = mixs(deep, mixs(hot, k.led, 0.6), 0.3);
    // A rail and the floor inside, and a glint along the glass.
    c.fillStyle = css(dark, 0.62); c.fillRect(-w / 2, y * 0.5, w, y * 0.6);
    c.fillStyle = css(k.lampLight, 0.7); c.fillRect(-w / 2, y * 0.47, w, h * 0.016);
    c.fillStyle = css(dark, 0.7); c.fillRect(-w / 2, y * 0.12, w, h * 0.02);
    c.fillStyle = css(k.paper, 0.6); c.fillRect(-w / 2, -y * 0.66, w, h * 0.026);
    for (let j = 0; j <= n + 1; j++) {
      const x = lerp(x1, x2 + a, (j + 0.2) / (n + 1));
      c.lineWidth = h * 0.055; c.strokeStyle = dark; c.stroke(ring(x));
      c.lineWidth = h * 0.014; c.strokeStyle = css(k.lampLight, 0.7); c.stroke(ring(x + h * 0.03));
    }
    c.restore();
    // It plugs into thick collars, lit from inside along their lips.
    for (const [x, m] of [[x1 + a * 0.3, 1.1], [x2 + a * 0.9, 1.12]] as const) {
      hoop(x, h * 0.13, m, low, false);
      c.lineWidth = h * 0.026; c.strokeStyle = mixs(hot, k.lampLight, 0.5); c.stroke(ring(x + h * 0.075, m * 0.98));
    }
    c.fillStyle = deep;
    for (const x of [x1, x2]) c.fill(rr(x - a - h * 0.05, y * 0.94, h * 0.16, h * 0.07, h * 0.012));
    pool(c, 0, 0, w * 0.62, h * 0.8, hot, 0.3);
    pool(c, -a, y * 1.08, w * 0.56, h * 0.09, hot, 0.5);
    c.restore();
    return;
  }

  // On its back, seen against the sky: a small control room, or a tank and a mast.
  const back = lerp(x1, x2, 0.56);
  if (o.tower) {
    const t = h * 0.3, q = w * 0.3, X = back;
    const box = polyPath([[X - q * 0.6, -y + 4], [X - q * 0.46, -y - t], [X + q * 0.46, -y - t], [X + q * 0.62, -y + 4]]);
    c.fillStyle = lgrad(c, X - q * 0.5, 0, X + q * 0.6, 0, side > 0 ? [[0, low], [0.6, mid], [0.62, lit], [1, lit]] : [[0, lit], [0.36, lit], [0.38, mid], [1, low]]);
    c.fill(box);
    c.fillStyle = k.paper; c.fill(rr(X - q * 0.5, -y - t - h * 0.03, q, h * 0.04, h * 0.018));
    c.save(); c.clip(box);
    c.fillStyle = css(shade, 0.6); c.fillRect(X - q, -y - t * 0.24, 2 * q, h * 0.012); c.fillRect(X - q, -y - t + h * 0.01, 2 * q, h * 0.02);
    for (const [u, v, g] of [[-0.36, 0.17, 0], [-0.16, 0.17, 0], [0.04, 0.12, 0], [0.26, 0.22, 1]] as const) {
      c.fillStyle = deep; c.fill(rr(X + q * u - h * 0.012, -y - t * 0.78 - h * 0.012, q * v + h * 0.024, t * 0.34 + h * 0.024, h * 0.014));
      c.fillStyle = g ? k.lampLight : mixs(k.metal, k.slot, 0.3); c.fill(rr(X + q * u, -y - t * 0.78, q * v, t * 0.34, h * 0.008));
      c.fillStyle = css(g ? hot : k.slot, 0.6); c.fillRect(X + q * u, -y - t * 0.78 + t * 0.2, q * v, t * 0.05);
    }
    c.restore();
    for (const [u, t2] of [[-0.3, 0.2], [0.34, 0.34]] as const) { c.fillStyle = low; c.fillRect(X + q * u, -y - t - h * t2, h * 0.014, h * t2); dot(X + q * u + h * 0.007, -y - t - h * t2, h * 0.02, k.led); }
  } else if (w > h * 1.1) {
    const X = back - h * 0.06, l = h * 0.44, r = h * 0.1;
    for (const u of [-0.7, 0.62]) { c.fillStyle = deep; c.fillRect(X + l * 0.5 * u - h * 0.02, -y - r, h * 0.05, r * 1.4); }
    c.fillStyle = lgrad(c, 0, -y - 2.3 * r, 0, -y - 0.2 * r, [[0, k.paper], [0.3, lit], [0.62, mid], [1, shade]]);
    c.fill(rr(X - l * 0.5, -y - r * 2.3, l, r * 2, r * 0.9));
    c.fillStyle = low; c.fill(ell(X + l * 0.5 - r * 0.7, -y - r * 1.3, r * 0.52, r * 0.98)); dot(X + l * 0.5 - r * 0.7, -y - r * 1.3, r * 0.24, deep);
    c.fillStyle = css(seam, 0.8); for (const u of [-0.24, 0.06]) c.fillRect(X + l * u, -y - r * 2.28, h * 0.012, r * 1.96);
  }

  // The enamel, panel by panel. Every facet has a tone of its own, and every panel is a little off from the next.
  const joints = Array.from({ length: n + 2 }, (_, j) => (j === 0 ? x1 : j === n + 1 ? x2 : lerp(x1, x2, (j + 0.16 * (hash(seed, j, 1) - 0.5)) / (n + 1))));
  const facets = [[-1, -0.9, lit], [-0.9, -0.42, mixs(lit, mid, 0.3)], [-0.42, 0.34, mid], [0.34, 0.82, low], [0.82, 1, shade]] as const;
  c.fillStyle = mid; c.fill(wall(x1, x2, -1, 1));
  for (let j = 0; j <= n; j++) {
    const from = joints[j]!, to = joints[j + 1]! + 0.6, off = hash(seed, j, 2);
    for (const [top, foot, tone] of facets) { c.fillStyle = off < 0.5 ? mixs(tone, k.paper, 0.16 * (0.5 - off)) : mixs(tone, shade, 0.34 * (off - 0.5)); c.fill(wall(from, to, top, foot)); }
    // A sheen runs down one end of each.
    c.fillStyle = lgrad(c, from - a, 0, to - a, 0, [[0, css(shade, 0.34)], [0.24, css(shade, 0)], [0.66, css(k.paper, 0)], [0.8, css(k.paper, 0.3)], [1, css(k.paper, 0)]]);
    c.fill(wall(from, to, -0.94, 0.84));
  }
  // Seams along the facets, and light coming back up off the ground.
  c.save(); c.clip(wall(x1, x2, -1, 1));
  c.fillStyle = lgrad(c, 0, y * 0.5, 0, y, [[0, css(k.metalLit, 0)], [1, css(mixs(k.metalLit, hot, 0.3), 0.4)]]); c.fillRect(-w / 2, y * 0.5, w, y * 0.5);
  c.fillStyle = css(seam, 0.85); for (const v of [-0.42, 0.34]) c.fillRect(-w / 2, y * v, w, fine);
  c.fillStyle = css(k.paper, 0.6); for (const v of [-0.42, 0.34]) c.fillRect(-w / 2, y * v + fine, w, fine * 0.6);
  c.restore();
  // What each panel carries: a porthole, a hatch, vents, a sign.
  const lamp = lgrad(c, 0, -y * 0.3, 0, y * 0.24, [[0, hot], [0.6, mixs(hot, k.lampLight, 0.8)], [1, k.lampLight]]), wide = (x2 - x1) / (n + 1);
  const open = o.door ?? w > h * 1.5;
  if (h > 40) for (let j = o.fan || open ? 1 : 0; j <= n; j++) {
    const x = lerp(joints[j]!, joints[j + 1]!, 0.5) - a, q = Math.floor(hash(seed, j, 3) * 4), r = Math.min(h * 0.075, wide * 0.24);
    if (wide < h * 0.16) continue;
    if (q < 2) {
      dot(x, -y * 0.04, r * 1.62, seam); dot(x, -y * 0.06, r * 1.46, lit); dot(x, -y * 0.04, r * 1.16, deep);
      c.fillStyle = lamp; c.fill(ell(x, -y * 0.04, r, r));
      c.fillStyle = css(k.paper, 0.7); c.fill(ell(x - r * 0.3, -y * 0.04 - r * 0.36, r * 0.42, r * 0.24, -0.5));
      pool(c, x, -y * 0.02, r * 2.6, r * 2.4, hot, 0.36);
    } else if (q === 2) {
      c.fillStyle = seam; c.fill(rr(x - r * 1.5, -y * 0.3, r * 3, y * 0.52, r * 0.4));
      c.fillStyle = mixs(mid, lit, 0.6); c.fill(rr(x - r * 1.32, -y * 0.3 + r * 0.18, r * 2.64, y * 0.52 - r * 0.36, r * 0.3));
      c.fillStyle = deep; c.fill(rr(x + r * 0.5, -y * 0.06, r * 0.5, r * 0.9, r * 0.2));
      c.fillStyle = hot; c.fillRect(x - r * 0.9, -y * 0.2, r * 1.1, r * 0.34);
    } else {
      c.fillStyle = deep; for (let i = 0; i < 4; i++) c.fill(rr(x - r * 1.4, -y * 0.22 + i * r * 0.72, r * 2.8, r * 0.34, r * 0.14));
    }
    // Low on the wall, a mark or a grating.
    c.fillStyle = q % 2 ? hot : css(deep, 0.7); c.fill(rr(x - r * 0.9, y * 0.48, r * (q % 2 ? 1.6 : 2.4), r * (q % 2 ? 0.42 : 0.9), r * 0.14));
  }
  for (let j = 1; j <= n; j++) hoop(joints[j]!, h * 0.042, 1.02);

  if (o.fan) {
    // Half a wheel of glass with the room's light behind it.
    const r = Math.min(0.29 * h, wide * 1.5 + a * 0.5), fx = lerp(x1, x2, 0.42) - a, fy = -y * 0.2, glass = new Path2D();
    glass.moveTo(fx - r, fy); glass.arc(fx, fy, r, Math.PI, 0); glass.closePath();
    c.save(); c.transform(0.94, -0.03, 0, 1, fx * 0.06, 0);
    c.lineJoin = 'round';
    c.lineWidth = h * 0.085; c.strokeStyle = seam; c.stroke(glass);
    c.lineWidth = h * 0.06; c.strokeStyle = lit; c.stroke(glass);
    c.fillStyle = lgrad(c, 0, fy - r, 0, fy, [[0, mixs(hot, k.led, 0.3)], [0.55, mixs(hot, k.lampLight, 0.7)], [1, k.lampLight]]); c.fill(glass);
    c.save(); c.clip(glass);
    c.strokeStyle = css(mixs(deep, hot, 0.3), 0.9); c.lineWidth = h * 0.017;
    c.beginPath();
    for (const q of [0.2, 0.4, 0.6, 0.8]) { c.moveTo(fx, fy); c.lineTo(fx - r * 1.2 * Math.cos(Math.PI * q), fy - r * 1.2 * Math.sin(Math.PI * q)); }
    c.moveTo(fx + r * 0.52, fy); c.arc(fx, fy, r * 0.52, 0, Math.PI, true);
    c.stroke();
    c.restore(); c.restore();
    pool(c, fx, fy - r * 0.4, r * 1.7, r * 1.5, hot, 0.32);
  }

  // The near end: a bolted flange, and a hatch sunk in it. The wall of the recess is lit on the side that faces the light.
  c.lineWidth = h * 0.09; c.strokeStyle = css(deep, 0.42); c.stroke(ring(x2 - h * 0.03, 0.98));
  c.fillStyle = shade; c.fill(ell(x2 - h * 0.05, 0, a * 1.02, y * 1.045));
  c.fillStyle = lgrad(c, 0, -y, 0, y, [[0, mid], [0.5, low], [1, deep]]); c.fill(ell(x2 - h * 0.025, 0, a * 1.03, y * 1.05));
  c.fillStyle = side > 0 ? lgrad(c, x2 - a, -y * 0.6, x2 + a, y * 0.7, [[0, mid], [0.42, lit], [0.7, k.paper], [1, mid]]) : lgrad(c, x2 - a, 0, x2 + a, 0, [[0, mid], [1, shade]]);
  c.fill(ell(x2, 0, a * 1.03, y * 1.05));
  c.save(); c.translate(x2, 0); c.scale(a, y);
  c.fillStyle = seam; c.fill(ell(0, 0, 0.82, 0.83));
  c.fillStyle = lgrad(c, -0.8, 0, 0.8, 0, side > 0 ? [[0, low], [0.3, shade], [1, deep]] : [[0, deep], [1, shade]]); c.fill(ell(0, 0, 0.79, 0.81));
  c.save(); c.clip(ell(0, 0, 0.79, 0.81));
  c.fillStyle = deep; c.fill(ell(0.16, 0.02, 0.74, 0.77));
  c.translate(0.2, 0.02); c.scale(0.68, 0.72);
  c.fillStyle = lgrad(c, -1, -0.8, 1, 0.8, side > 0 ? [[0, shade], [0.5, low], [1, mid]] : [[0, low], [1, shade]]); c.fill(ell(0, 0, 1, 1));
  if (o.end) { c.save(); c.clip(ell(0, 0, 1, 1)); o.end(c); c.restore(); }
  else {
    // Two leaves, a lit pane, a wheel to turn.
    c.fillStyle = css(deep, 0.75); c.fillRect(-0.03, -1, 0.06, 2); c.fillRect(-1, 0.18, 2, 0.03);
    c.fillStyle = seam; c.fill(rr(-0.74, -0.52, 0.52, 0.36, 0.08)); c.fillStyle = mixs(hot, k.lampLight, 0.5); c.fill(rr(-0.68, -0.48, 0.4, 0.28, 0.06));
    c.strokeStyle = deep; c.lineWidth = 0.09; c.stroke(ell(0.44, -0.04, 0.24, 0.16)); c.fillStyle = hot; c.fillRect(0.2, 0.34, 0.5, 0.07);
  }
  c.restore(); c.restore();
  for (let i = 0; i < 14; i++) { const q = (i / 14) * 2 * Math.PI + 0.2; dot(x2 + a * 0.925 * Math.cos(q), y * 0.94 * Math.sin(q), h * 0.0115, seam); }
  c.lineWidth = fine; c.strokeStyle = css(k.paper, 0.9); c.beginPath(); c.ellipse(x2, 0, a * 1.02, y * 1.04, 0, side > 0 ? -1.5 : Math.PI * 0.6, side > 0 ? 0.5 : Math.PI * 1.5); c.stroke();
  // Its other end closes with a hoop too.
  hoop(x1 + h * 0.03, h * 0.06, 1.035);

  // Its feet: a skid, and blocks with a lamp on each.
  c.fillStyle = deep; c.fill(rr(x1 - a * 0.7, y * 0.93, x2 - x1 + a * 0.9, h * 0.045, h * 0.018));
  const feet = Math.max(2, Math.round(w / h) + 1);
  for (let i = 0; i < feet; i++) {
    const x = lerp(x1 - a * 0.5, x2 + a * 0.1, i / (feet - 1));
    c.fillStyle = deep; c.fill(polyPath([[x - h * 0.05, y * 0.86], [x + h * 0.05, y * 0.86], [x + h * 0.1, y * 1.07], [x - h * 0.1, y * 1.07]]));
    c.fillStyle = low; c.fillRect(x - h * 0.1, y * 1.02, h * 0.2, h * 0.014);
    c.fillStyle = hot; c.fill(rr(x - h * 0.03, y * 0.94, h * 0.06, h * 0.022, h * 0.008));
  }
  if (open && h > 24) {
    // A lit arch in the long wall: a porch in front of it, a step, and its light on the ground.
    const x = x1 - a + Math.max(h * 0.2, wide * 0.55), foot = y * 1.05, w1 = 0.21 * h, t1 = 0.56 * h;
    pool(c, x + h * 0.02, foot + h * 0.03, h * 0.46, h * 0.085, hot, 0.72);
    c.fillStyle = seam; c.fill(arch(x, foot, w1 * 1.78, t1 * 1.2));
    c.fillStyle = lgrad(c, x - w1, 0, x + w1, 0, side > 0 ? [[0, low], [0.6, lit], [1, k.paper]] : [[0, k.paper], [0.4, lit], [1, low]]); c.fill(arch(x, foot, w1 * 1.64, t1 * 1.16));
    c.fillStyle = mixs(hot, deep, 0.42); c.fill(arch(x, foot, w1 * 1.18, t1 * 1.02));
    c.fillStyle = lgrad(c, 0, foot - t1, 0, foot, [[0, hot], [0.45, mixs(hot, k.lampLight, 0.95)], [1, mixs(hot, k.lampLight, 0.4)]]); c.fill(arch(x + w1 * 0.03, foot, w1, t1 * 0.95));
    c.fillStyle = css(mixs(deep, hot, 0.3), 0.85); c.fillRect(x - h * 0.006, foot - t1 * 0.94, h * 0.014, t1 * 0.94); c.fillRect(x - w1 * 0.5, foot - t1 * 0.5, w1, h * 0.014);
    c.fillStyle = css(k.paper, 0.75); c.fillRect(x + w1 * 0.12, foot - t1 * 0.42, h * 0.012, t1 * 0.3);
    c.fillStyle = low; c.fill(rr(x - w1 * 1.05, foot - h * 0.018, w1 * 2.1, h * 0.036, h * 0.01));
    c.fillStyle = hot; c.fill(rr(x + w1 * 1.04, foot - t1 * 0.78, h * 0.03, h * 0.07, h * 0.01));
    pool(c, x, foot - t1 * 0.46, h * 0.36, h * 0.44, hot, 0.36);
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
