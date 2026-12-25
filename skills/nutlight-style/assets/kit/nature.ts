// Open country and sky, painted once in Canvas2D: clouds, mountains, conifers, crowns of leaves, wooded islands and
// the water between them. Every shape is built the way the references build it (05, 07, 08): a silhouette of rounded
// lobes of very unequal size, one flat body tone with a slow gradient in it, and the light as a second shape that shows
// only on the side toward the sun. Detail gathers there and at the skyline. The rest stays quiet.
import { clamp, hash, lerp, mulberry32, smootherstep, TAU } from '../engine/util';
import { polyPath, type Pt } from './art';
import { css, mixs } from './color';
import type { C2 } from './finish';
import type { Rig } from './light';
import { GroundLine, lgrad, rgrad } from './props';
import type { SunPath } from './stir';

type Rnd = () => number;
/** A round lobe of a cloud, a bush or a rock. */
interface Puff { x: number; y: number; r: number }

/**
 * A scratch sheet over (x, y, w, h) at the caller's resolution. What is erased or masked on it touches nothing painted
 * earlier on `c`, and it is laid back texel on texel.
 */
export function sheetOver(c: C2, x: number, y: number, w: number, h: number, paint: (g: C2, s: number) => void) {
  const m = CanvasRenderingContext2D.prototype.getTransform.call(c);
  const s = Math.hypot(m.a, m.b) || 1, dx = m.e + x * s, dy = m.f + y * s, fx = dx - Math.floor(dx), fy = dy - Math.floor(dy);
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.ceil(w * s + fx) + 1); cv.height = Math.max(1, Math.ceil(h * s + fy) + 1);
  const g = cv.getContext('2d', { willReadFrequently: true })!;
  g.translate(fx, fy); g.scale(s, s); g.translate(-x, -y);
  g.beginPath(); g.rect(x, y, w, h); g.clip();
  paint(g, s);
  c.drawImage(cv, x - fx / s, y - fy / s, cv.width / s, cv.height / s);
  cv.width = cv.height = 1;
}
/** The side the light comes from, always from above the horizon. */
const skyward = (R: Rig, light?: Pt): Pt => {
  const x = light ? light[0] : R.L[0], y = light ? light[1] : Math.min(R.L[1], -0.38), m = Math.hypot(x, y) || 1;
  return [x / m, y / m];
};
/** Paint on only within `p`, over what already fills it. Light laid on this way never thickens the shape's own edge. */
export const onto = (c: C2, p: Path2D) => { c.clip(p); c.globalCompositeOperation = 'source-atop'; };
/** One path of all the lobes. */
const lobes = (ps: readonly Puff[], dx = 0, dy = 0, k = 1, wide = 1) => {
  const p = new Path2D();
  for (const { x, y, r } of ps) { p.moveTo(x + dx + r * k * wide, y + dy); p.ellipse(x + dx, y + dy, r * k * wide, r * k, 0, 0, TAU); }
  return p;
};

// ------------------------------------------------------------------------------------------------------------
// Clouds
// ------------------------------------------------------------------------------------------------------------
/**
 * A heap of billows standing on y = 0 across 0..w. Each of `heads` ([place 0..1, height 0..1]) is one full round dome.
 * The billows step down from it on both sides, about half its size at once and then unevenly smaller, and end in a tail
 * of little ones along the base, further on one side. No two neighbours are the same size: equal ones read as scallops.
 */
function heap(rnd: Rnd, w: number, h: number, heads: readonly (readonly [number, number])[], tail = 1): Puff[] {
  const out: Puff[] = [], least = h * 0.034;
  const add = (x: number, y: number, r: number) => { if (x - r * 1.05 > 0 && x + r * 1.05 < w) out.push({ x, y, r }); };
  for (const [u, k] of heads) {
    const H = k * h, r0 = H * (0.4 + 0.085 * rnd()), lead = rnd() < 0.5 ? -1 : 1;
    add(u * w, r0 - H, r0);
    for (const s of [-1, 1]) {
      const long = s === lead;
      let x = u * w, r = r0, top = H;
      for (let i = 0; i < 9; i++) {
        const back = i > 1 && rnd() < 0.34; // a larger one again, further out
        let n = r * (i ? (back ? 1.1 + 0.4 * rnd() : 0.5 + (long ? 0.4 : 0.28) * rnd()) : 0.44 + 0.24 * rnd());
        // Ease down toward the end of the box, so the cloud finishes in its tail and is never cut.
        const room = (s < 0 ? x : w - x) - r * 0.6;
        if (n > room * 0.42) n = room * 0.42;
        top *= i ? 0.62 + (long ? 0.3 : 0.16) * rnd() : 0.6 + 0.2 * rnd();
        top = Math.min(top, room * 0.8);
        if (n < least || top < least) break;
        x += s * (r * (0.56 + 0.26 * rnd()) + n * (0.3 + 0.4 * rnd()));
        const y = Math.min(-0.12 * n, n - Math.max(top, n * 0.9));
        add(x, y, n);
        // A small one or two riding on its outer shoulder.
        for (let j = 0; j < (n > h * 0.09 ? 2 : 1); j++) {
          const a = -Math.PI / 2 + s * (0.25 + 1.15 * rnd()), q = n * (0.24 + 0.3 * rnd());
          add(x + Math.cos(a) * n * 0.94, Math.min(-0.1 * q, y + Math.sin(a) * n * 0.94), q);
        }
        r = n;
      }
      let q = Math.min(r, h * 0.06) * 0.9;
      const run = h * (long ? 1.5 : 0.5) * tail * k, end = x + s * run;
      while ((end - x) * s > 0) {
        q = Math.max(h * 0.012, q * (0.84 + 0.2 * rnd()));
        x += s * q * (0.9 + 1.1 * rnd());
        add(x, -q * (0.1 + 0.5 * rnd()), q * (0.8 + 0.5 * rnd()));
      }
    }
  }
  return out;
}
/** Everything under the billows' own skyline down to the base, so no chink shows between two of them. */
function belly(ps: readonly Puff[], inset: number): Path2D {
  const p = new Path2D(), x0 = Math.min(...ps.map((q) => q.x - q.r)), x1 = Math.max(...ps.map((q) => q.x + q.r));
  const n = clamp(Math.ceil((x1 - x0) / 3), 24, 480);
  p.moveTo(x0, 0);
  for (let i = 0; i <= n; i++) {
    const x = lerp(x0, x1, i / n);
    let y = 0;
    for (const q of ps) { const d = (x - q.x) / (q.r * 1.05); if (Math.abs(d) < 1) y = Math.min(y, q.y - q.r * Math.sqrt(1 - d * d)); }
    if (y < 0) p.lineTo(x, Math.min(0, y + inset)); // (a gap between two of them closes straight across)
  }
  p.lineTo(x1, 0);
  p.closePath();
  return p;
}
/**
 * Paint a heap: the lit shape first, then the same billows a little smaller and moved off the light in the body's
 * tone, so the light is left standing as a crescent on the outermost billows only, its inner edge as lobed as the
 * outer one. `turn`: how far the shadow has moved, in radii.
 */
function paintHeap(g: C2, ps: readonly Puff[], h: number, L: Pt, lit: string, body: string, low: string, turn: number, rnd: Rnd) {
  if (!ps.length) return;
  const big = Math.max(...ps.map((p) => p.r));
  g.save();
  g.beginPath(); g.rect(-1e5, -1e5, 2e5, 1e5 + h * 0.012); g.clip(); // a level base
  g.fillStyle = lgrad(g, 0, -h, 0, 0, [[0, lit], [0.66, mixs(lit, body, 0.42)], [1, low]]);
  g.fill(lobes(ps, 0, 0, 1, 1.05)); g.fill(belly(ps, 0.6));
  const shade: Puff[] = [], a = Math.atan2(L[1], L[0]);
  for (const p of ps) {
    const k = Math.sqrt(p.r / big), off = turn * p.r * k;
    const q = { x: p.x - L[0] * off, y: p.y - L[1] * off, r: p.r * (1.01 - 0.05 * k) };
    shade.push(q);
    if (p.r < big * 0.3) continue;
    // Billows on the shadow's own edge, about as large as the crescent is wide.
    for (let b = -1.35 + 0.4 * rnd(); b < 1.6;) {
      const r = q.r * (0.1 + 0.2 * rnd() ** 1.6), d = q.r - r * (0.36 + 0.5 * rnd());
      shade.push({ x: q.x + d * Math.cos(a + b), y: q.y + d * Math.sin(a + b), r });
      b += (r / q.r) * (1.7 + 1.5 * rnd()) + 0.06;
    }
  }
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = lgrad(g, 0, -h * 0.98, 0, 0, [[0, mixs(body, lit, 0.12)], [0.46, body], [1, low]]);
  g.fill(lobes(shade, 0, 0, 1, 1.05)); g.fill(belly(shade, 0.6));
  g.restore();
}
/** A long level streak around y = 0 across 0..w: a few flat strokes laid over each other, both ends drawn to a point. */
export function streakPath(rnd: Rnd, w: number, h: number): Path2D {
  const p = new Path2D();
  const stroke = (x: number, y: number, l: number, t: number) => {
    const m = x + l * (0.28 + 0.44 * rnd()), up = t * (0.8 + 0.5 * rnd());
    p.moveTo(x, y);
    p.bezierCurveTo(lerp(x, m, 0.5), y - up * 0.35, lerp(x, m, 0.72), y - up, m, y - up);
    p.bezierCurveTo(lerp(m, x + l, 0.3), y - up, lerp(m, x + l, 0.46), y - up * 0.22, x + l, y);
    p.bezierCurveTo(lerp(m, x + l, 0.4), y + t * 0.3, lerp(x, m, 0.7), y + t * 0.34, x, y);
  };
  stroke(0, 0, w, h * 0.62);
  const n = 2 + Math.floor(3 * rnd()), at = 0.12 + 0.3 * rnd();
  for (let i = 0; i < n; i++) {
    const l = w * (0.12 + 0.26 * rnd()), x = clamp(at + 0.42 * rnd(), 0.05, 0.94) * w - l * 0.4;
    stroke(clamp(x, w * 0.03, w * 0.97 - l), -h * (0.1 + 0.42 * rnd()), l, h * (0.34 + 0.4 * rnd()));
  }
  return p;
}
/** Take the foot of the sheet away, slowly. */
function fadeFoot(g: C2, x: number, w: number, y0: number, y1: number, left: number) {
  g.save(); g.globalCompositeOperation = 'destination-out';
  g.fillStyle = lgrad(g, 0, y0, 0, y1, [[0, 'rgba(0,0,0,0)'], [1, css('#000', 1 - left)]]);
  g.fillRect(x, y0, w, y1 - y0 + 1e3);
  g.restore();
}
/** The cloud's own tones under this sky. At night it keeps close to the air around it. */
function skyTones(R: Rig, base: string, lit: string) {
  const k = R.c, night = smootherstep(0.7, 0.95, R.night);
  return {
    lit: mixs(lit, mixs(base, lit, 0.62), 0.42 * night),
    body: mixs(base, k.skyMid, 0.16 + 0.1 * night),
    low: mixs(base, mixs(k.skyMid, k.skyLow, 0.4), 0.52),
    far: (col: string) => mixs(col, mixs(k.skyMid, k.skyLow, 0.32), 0.42),
  };
}
export interface CloudOptions { seed?: number; base?: string; lit?: string; light?: Pt; streak?: boolean; edge?: number }
/**
 * A cloud by itself in the box (0..w, 0..h) (07, 08): a high head off the middle with its shoulders, billows running
 * out along a flat base, a fainter heap standing behind it, and a streak or two across the foot. The sun side of the
 * outer billows is lit. `edge` 0..1 narrows that light to a sliver. `streak` gives one of the thin level clouds that
 * lie near a low sun instead. The base sinks into the sky. The same seed gives the same cloud.
 */
export function paintCloud(c: C2, w: number, h: number, R: Rig, o: CloudOptions = {}) {
  if (!(w > 0 && h > 0)) return;
  const rnd = mulberry32(o.seed ?? 5), T = skyTones(R, o.base ?? R.c.cloud, o.lit ?? R.c.cloudLit), L = skyward(R, o.light);
  if (o.streak) {
    c.save(); c.translate(0, h * 0.72);
    c.fillStyle = lgrad(c, 0, -h * 0.7, 0, h * 0.2, [[0, T.lit], [0.75, mixs(T.lit, T.body, 0.3)], [1, mixs(T.lit, T.body, 0.7)]]);
    c.fill(streakPath(rnd, w, h * 0.5));
    // A shorter strand beside it, so the pair never reads as one spindle.
    const a = 0.24 + 0.24 * rnd(), x = rnd() * (1 - a) * w;
    c.translate(x, h * (rnd() < 0.5 ? -0.3 : 0.16)); c.globalAlpha *= 0.72;
    c.fill(streakPath(rnd, w * a, h * 0.26));
    c.restore();
    return;
  }
  const left = rnd() < 0.5, u0 = left ? 0.3 + 0.12 * rnd() : 0.58 + 0.12 * rnd(), s = left ? 1 : -1;
  const foot = h * 0.9, H = foot * 0.97, turn = lerp(0.34, 0.13, clamp(o.edge ?? 0.3));
  // Never wider than a full dome allows. A long box takes a second, lower dome down the slope.
  const second: [number, number][] = w > h * 2.1 ? [[clamp(u0 + s * (0.2 + 0.16 * rnd()), 0.1, 0.9), 0.4 + 0.22 * rnd()]] : [];
  sheetOver(c, 0, 0, w, h, (g) => {
    g.translate(0, foot);
    // A paler heap behind, its dome over the long slope.
    const bw = w * 0.8;
    g.save(); g.translate(left ? w * 0.16 : w * 0.04, -H * 0.02);
    paintHeap(g, heap(rnd, bw, H * 0.72, [[left ? 0.52 + 0.14 * rnd() : 0.34 + 0.14 * rnd(), 0.72 + 0.28 * rnd()]], 1.4), H * 0.7, L, T.far(T.lit), T.far(T.body), T.far(T.low), turn, rnd);
    g.restore();
    paintHeap(g, heap(rnd, w, H, [[u0, 1], ...second]), H, L, T.lit, T.body, T.low, turn, rnd);
    fadeFoot(g, 0, w, -H * 0.3, 0, 0.5);
    // Light caught along the base.
    g.fillStyle = css(mixs(T.lit, T.body, 0.16), 0.9);
    for (let i = 0; i < 3; i++) {
      const sw = w * (0.2 + 0.36 * rnd());
      g.save(); g.translate(clamp(u0 + s * (0.05 + 0.32 * rnd()) - 0.5 * sw / w, 0, 1 - sw / w) * w, H * (0.045 - 0.05 * i * rnd()));
      g.fill(streakPath(rnd, sw, H * (0.03 + 0.03 * rnd())));
      g.restore();
    }
  });
}
/**
 * A long range of cloud (0..w, 0..h) behind a horizon or at a city's feet: heaps of unequal height in two ranks, the
 * far one paler, and a level foot that sinks into the air. `n`: about how many billows across.
 */
export function paintCloudBank(c: C2, w: number, h: number, R: Rig, o: Omit<CloudOptions, 'streak'> & { n?: number } = {}) {
  if (!(w > 0 && h > 0)) return;
  const rnd = mulberry32(o.seed ?? 7), T = skyTones(R, o.base ?? R.c.cloud, o.lit ?? R.c.cloudLit), L = skyward(R, o.light);
  const foot = h * 0.92, H = foot * 0.97, turn = lerp(0.34, 0.13, clamp(o.edge ?? 0.3));
  const count = Math.max(2, Math.round((o.n ?? w / 70) / 6.5));
  sheetOver(c, 0, 0, w, h, (g) => {
    g.translate(0, foot);
    for (const near of [false, true]) {
      const heads: [number, number][] = [], main = Math.floor(rnd() * count), n = count + (near ? 1 : 0);
      for (let i = 0; i < n; i++)
        heads.push([clamp((i + 0.5 + 0.7 * (rnd() - 0.5)) / n, 0.05, 0.95), (near ? 0.5 : 1) * (i === main ? 1 : 0.34 + 0.42 * rnd())]);
      const F = near ? (col: string) => col : T.far;
      paintHeap(g, heap(rnd, w, H, heads, near ? 1.5 : 1.15), H * (near ? 0.55 : 1), L, F(T.lit), F(T.body), F(T.low), turn, rnd);
    }
    fadeFoot(g, 0, w, -H * 0.42, 0, 0.12);
    g.fillStyle = css(mixs(T.lit, T.body, 0.4), 0.62);
    for (let i = 0; i < 6; i++) {
      const sw = w * (0.08 + 0.2 * rnd());
      g.save(); g.translate((w - sw) * rnd(), -H * 0.2 * rnd());
      g.fill(streakPath(rnd, sw, H * (0.018 + 0.026 * rnd())));
      g.restore();
    }
  });
}


// ------------------------------------------------------------------------------------------------------------
// Conifers
// ------------------------------------------------------------------------------------------------------------
/**
 * A small fir as one outline, for a treeline or an island: a bare spike, then three to six drooping tiers, each a little
 * wider than the last and no two alike. `foot` is the ground, `t` its height, `w` the spread of its lowest boughs.
 */
export function firMark(p: Path2D, rnd: () => number, x: number, foot: number, t: number, w: number) {
  const n = t < 11 ? 2 : t < 24 ? 3 : t < 60 ? 4 : 6, top = foot - t, lean = (rnd() - 0.5) * w * 0.1;
  const right: Pt[] = [], left: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const u = (i + 1) / n, y = top + t * (0.12 + 0.86 * u ** 0.92), half = (w / 2) * (0.24 + 0.76 * u ** 0.86);
    for (const [side, out] of [[1, right], [-1, left]] as const) {
      const reach = half * (0.8 + 0.36 * rnd()), drop = (t / n) * (0.08 + 0.2 * rnd());
      out.push([x + lean * (1 - u) + side * reach, y + drop], [x + lean * (1 - u) + side * reach * (0.42 + 0.14 * rnd()), y - (t / n) * 0.05]);
    }
  }
  p.moveTo(x + lean, top);
  for (const q of right) p.lineTo(q[0], q[1]);
  p.lineTo(x, foot);
  for (let i = left.length - 1; i >= 0; i -= 2) { p.lineTo(left[i]![0], left[i]![1]); p.lineTo(left[i - 1]![0], left[i - 1]![1]); }
  p.closePath();
}

// ------------------------------------------------------------------------------------------------------------
// Mountains and wooded hills
// ------------------------------------------------------------------------------------------------------------
/**
 * The skyline through the knots. Rock goes down in a few unequal steps, a shelf and then a drop, many on one flank and
 * few on the next. A wooded hill rolls. Neither carries small noise: that is what makes a ridge look torn. It has no
 * side toward the sun: the same mountains stand there at dusk.
 */
function skyline(rnd: Rnd, knots: readonly Pt[], w: number, h: number, wooded: boolean): Pt[] {
  const at = knots.map(([x, y]): Pt => [x * w, y * h]), out: Pt[] = [at[0]!];
  for (let i = 1; i < at.length; i++) {
    const [x0, y0] = at[i - 1]!, [x1, y1] = at[i]!, d = Math.hypot(x1 - x0, y1 - y0), fall = Math.abs(y1 - y0);
    if (wooded) {
      const n = clamp(Math.ceil((x1 - x0) / 7), 2, 220);
      for (let j = 1; j <= n; j++) {
        const u = j / n, x = lerp(x0, x1, u), s = u * u * (3 - 2 * u);
        out.push([x, lerp(y0, y1, lerp(u, s, 0.8)) + h * 0.012 * Math.sin(x * 0.021 + i) * Math.sin(Math.PI * u)]);
      }
      continue;
    }
    const broken = rnd() < 0.56;
    const n = clamp(Math.round((d / Math.max(9, h * (broken ? 0.13 : 0.24))) * (0.8 + 0.5 * rnd())), 1, 12);
    // Alternate a gentle run and a steep one. Their shares are unequal and sum to the whole fall.
    const steps = Array.from({ length: n }, (_, j) => ({ run: 0.6 + 0.8 * rnd(), drop: (j % 2 === (y1 > y0 ? 1 : 0) ? 1.5 : 0.52) * (0.6 + 0.8 * rnd()) }));
    const runs = steps.reduce((a, s) => a + s.run, 0), drops = steps.reduce((a, s) => a + s.drop, 0);
    const k = clamp(fall / Math.max(1, d) * 1.8) * (broken ? 0.9 : 0.5);
    let a = 0, b = 0;
    steps.forEach((s, j) => {
      a += s.run / runs; b += s.drop / drops;
      const x = lerp(x0, x1, j === n - 1 ? 1 : a), y = lerp(y0, y1, j === n - 1 ? 1 : lerp(a, b, k));
      // A lip at the edge of a shelf.
      if (j < n - 1 && broken && rnd() < 0.55) out.push([x - (x1 - x0) * 0.012, Math.max(2, y - h * 0.006 * (1 + rnd()))]);
      out.push([x, Math.min(h, Math.max(1, y))]);
    });
  }
  return out;
}
const heightAt = (path: readonly Pt[], x: number) => {
  let i = 0, j = path.length - 1;
  if (x <= path[0]![0]) return path[0]![1];
  if (x >= path[j]![0]) return path[j]![1];
  while (i + 1 < j) { const m = (i + j) >> 1; if (path[m]![0] <= x) i = m; else j = m; }
  const [a, y] = path[i]!, [b, v] = path[j]!;
  return lerp(y, v, (x - a) / Math.max(1e-6, b - a));
};
/** A mountain's light: buttresses hang from the skyline on the side of each summit toward the sun and thin out down the slope. */
function buttresses(c: C2, rnd: Rnd, path: readonly Pt[], h: number, sun: number, lit: string, deep: string, rock: number) {
  const n = path.length;
  for (let i = 1; i < n - 1; i++) {
    const [x, y] = path[i]!;
    // Summits only: the highest point for some way on both sides.
    const near = (h - y) * 0.42;
    if (path.some(([u, v]) => Math.abs(u - x) < near && v < y - 0.01) || h - y < h * 0.12) continue;
    const s = sun > x ? 1 : -1, H = h - y;
    let end = i;
    while (end + s > 0 && end + s < n - 1 && path[end + s]![1] >= path[end]![1] - h * 0.02 && Math.abs(path[end + s]![0] - x) < H * 2.6) end += s;
    const ridge: Pt[] = [];
    for (let j = i; j !== end + s; j += s) ridge.push(path[j]!);
    if (ridge.length < 2) continue;
    const far = ridge[ridge.length - 1]![0];
    // One broad warm plane, from a spine that wanders down from the summit.
    const spine: Pt[] = [[x, y]];
    for (let v = 0.12, u = x; v < 0.78; v += 0.1 + 0.08 * rnd()) { u += s * H * (0.085 * (rnd() - 0.24)); spine.push([u, y + H * v]); }
    c.fillStyle = lgrad(c, x, y, x + s * H * 0.3, y + H * 0.82, [[0, css(lit, 0.62)], [0.4, css(lit, 0.3)], [1, css(lit, 0)]]);
    // Where it runs into the next mountain the seam slants back under it, never straight down.
    const heel = ridge[ridge.length - 1]![1], under = (v: number, k: number): Pt => [far - s * Math.min((h - heel) * 0.62, Math.abs(far - spine[spine.length - 1]![0]) * 0.7) * k, lerp(heel, h, v)];
    c.fill(polyPath([...ridge.map(([u, v]): Pt => [u, v - 3]), under(0.24, 0.16), under(0.42, 0.4), under(0.7, 0.62), under(1, 1), [spine[spine.length - 1]![0], h], ...spine.reverse()]));
    // The buttresses. Each has a crisp edge in shade against the next one, and melts into the plane lower down. No two are
    // the same width. They crowd under the summit and get rare along the ridge, and a level stretch has none: evenly
    // spaced they turn into a comb.
    for (let j = 0; j < ridge.length - 1;) {
      const e = Math.min(ridge.length - 1, j + 1 + Math.floor(3.6 * rnd() * rnd())), [a, b] = ridge[j]!, [u, v] = ridge[e]!, m = Math.abs(u - a), crown = ridge.slice(j + 1, e + 1);
      const along = Math.abs(a - x) / Math.max(1, H), level = Math.abs(v - b) < m * 0.2;
      j = e;
      if (m < 2 || rnd() < (level ? 0.62 : 0.06) + 0.46 * along + 0.3 * clamp(1 - H / (h * 0.5))) continue;
      const room = h - b, l = room * (0.18 + 0.5 * rnd()) * (0.55 + 0.45 * Math.min(1, H / Math.max(1, room))), dx = s * l * (0.2 + 0.3 * rnd()), k = 1 - 0.45 * clamp(along);
      const side = (k: number, w: number): Pt => [lerp(a, u, w) + dx * k, lerp(b, v, w) + l * k];
      c.fillStyle = lgrad(c, a, b, a + dx, b + l, [[0, css(deep, 0.42 * k)], [0.55, css(deep, 0.24 * k)], [1, css(deep, 0)]]);
      c.fill(polyPath([[a - s * 2, b - 2], [lerp(a, u, 0.44), lerp(b, v, 0.44) - 2], side(0.34, 0.3), side(0.62, 0.42), side(1, 0.14), side(0.52, -0.06), side(0.24, 0.05)]));
      c.fillStyle = lgrad(c, a, b, a + dx, b + l * 0.94, [[0, css(lit, 0.86 * k)], [0.5, css(lit, 0.44 * k)], [1, css(lit, 0)]]);
      c.fill(polyPath([[lerp(a, u, 0.34), lerp(b, v, 0.34) - 3], ...crown.map(([p, q]): Pt => [p, q - 3]), side(0.2, 1.02), side(0.42, 0.84), side(0.56, 0.98), side(0.94, 0.62), side(0.6, 0.46), side(0.36, 0.52), side(0.2, 0.36)]));
    }
    // The shade side stays one tone. Two faint planes keep it from being a cut-out.
    for (let j = 0; j < 2 + Math.round(3 * rock); j++) {
      const a = H * (0.16 + 0.3 * j + 0.16 * rnd()), top = heightAt(path, x - s * a), l = (h - top) * (0.4 + 0.3 * rnd());
      c.fillStyle = lgrad(c, x, top, x, top + l, [[0, css(j % 2 ? deep : lit, 0.13 + 0.2 * rock)], [1, css(j % 2 ? deep : lit, 0)]]);
      c.fill(polyPath([[x - s * a, top - 3], [x - s * (a + H * 0.13), heightAt(path, x - s * (a + H * 0.13)) - 3], [x - s * (a + H * 0.2) - s * l * 0.32, top + l], [x - s * a - s * l * 0.1, top + l * 0.62]]));
    }
  }
}
/** Bare rock among trees: its foot at (x, y), `w` wide, up to `h` high, in blocks about `step` across. */
interface Outcrop { x: number; y: number; w: number; h: number; step: number; base: string; lit: string; deep: string }
/** A clump of round crowns standing around (x, y): a big one, others of unequal size over its top and sides. */
function clump(rnd: Rnd, x: number, y: number, w: number, h: number): Puff[] {
  if (!(w > 0 && h > 0)) return [];
  const r = Math.min(w * 0.3, h * 0.46), out: Puff[] = [{ x: x + w * 0.1 * (rnd() - 0.5), y: y - h * 0.44, r }];
  const n = 4 + Math.floor(4 * rnd());
  for (let i = 0; i < n; i++) {
    const a = Math.PI * (1 + (i + 0.2 + 0.6 * rnd()) / n), q = r * (0.42 + 0.44 * rnd());
    out.push({ x: x + Math.cos(a) * (w * 0.5 - q), y: y - h * 0.36 + Math.sin(a) * (h * 0.64 - q), r: q });
  }
  return out;
}
/** Paint a clump: its lit shape, then the same shape moved off the light in the shade's tone. Its foot melts into whatever
 * stands behind it, or into `ground` on a crest, where part of it can hang over the open air. */
function paintClump(c: C2, ps: readonly Puff[], L: Pt, turn: number, rim: string, shade: string, ground?: string) {
  const melt = (col: string, a: number) => (ground ? mixs(ground, col, a) : css(col, a));
  const y0 = Math.min(...ps.map((p) => p.y - p.r)), y1 = Math.max(...ps.map((p) => p.y + p.r * 0.7)), all = lobes(ps, 0, 0, 1, 1.06);
  c.fillStyle = lgrad(c, 0, y0, 0, y1, [[0, rim], [0.5, mixs(rim, shade, 0.4)], [0.72, melt(mixs(rim, shade, 0.8), 0.6)], [1, melt(shade, 0)]]);
  c.fill(all);
  c.save(); onto(c, all);
  c.fillStyle = lgrad(c, 0, y0, 0, y1, [[0, mixs(shade, rim, 0.14)], [0.56, shade], [1, melt(shade, 0)]]);
  const p = new Path2D();
  for (const { x, y, r } of ps) { const d = turn * r; p.moveTo(x - L[0] * d + r, y - L[1] * d); p.ellipse(x - L[0] * d, y - L[1] * d, r * 1.02, r * 0.98, 0, 0, TAU); }
  c.fill(p);
  c.restore();
}
/**
 * The woods on a hill: clumps of rounded crowns, back to front, each lit on its own sunny side, and only as far as the
 * slope it stands on faces the sun. Away from the light they nearly melt into one dark mass. Firs stand along the
 * crest in loose groups with sky between them, and a few among the crowns. `rocks` break through where they stand.
 * Each growth has draws of its own: a scene that turns from day to night keeps every tree where it was.
 */
function woods(c: C2, rnd: Rnd, path: readonly Pt[], w: number, h: number, tree: number, sun: number, base: string, lit: string, deep: string, air: string, rocks: readonly Outcrop[] = [], sunny: (x: number) => number = () => 0.3) {
  const span = tree * 2.4, slope = (x: number) => (heightAt(path, x + span) - heightAt(path, x - span)) / (2 * span), drift = rnd() * TAU;
  const faces = (x: number) => clamp(sunny(x) + slope(x) * clamp((sun - x) / (tree * 3), -1, 1) * 2 + 0.15 * Math.sin(x / tree * 0.23 + drift) + 0.09 * Math.sin(x / tree * 0.61 + 2 * drift));
  const body = (v: number) => mixs(mixs(base, deep, 0.42 * (1 - v)), air, 0.4 * v * v);
  type Growth = { x: number; y: number; v: number; fir: number; seed: number; rock?: Outcrop };
  const seed = () => Math.floor(rnd() * 2 ** 31);
  const all: Growth[] = [], area = path.reduce((a, [x, y], i) => a + (i ? (x - path[i - 1]![0]) * (h - y) : 0), 0);
  const count = clamp(Math.round(area / (tree * tree * 0.36)), 12, 3200);
  for (let i = 0; i < count; i++) {
    const x = w * rnd(), v = rnd() ** 1.1, top = heightAt(path, x), y = lerp(top, h, v) + tree * 0.3;
    const keep = rnd(), fir = rnd() < 0.045 ? tree * (0.6 + 0.5 * rnd()) : 0, own = seed();
    // Fewer on the dark side, where they would hardly show. Any that could reach the skyline, on a slope too, stay.
    const crest = Math.max(top, heightAt(path, x - tree * 0.9), heightAt(path, x + tree * 0.9));
    if (y - tree * 1.2 > crest && keep > 0.35 + 1.3 * faces(x)) continue;
    if (top < h - 1) all.push({ x, y, v, fir, seed: own });
  }
  for (const rock of rocks) all.push({ x: rock.x, y: rock.y, v: 1, fir: 0, seed: seed(), rock });
  // The crest row closes the skyline, a scalloped edge with no straight run in it.
  for (let x = 0; x < w; x += tree * (0.34 + 0.5 * rnd())) if (heightAt(path, x) < h - tree * 0.12) all.push({ x, y: heightAt(path, x) + tree * 0.34, v: 0, fir: 0, seed: seed() });
  for (let x = tree * rnd(); x < w;) {
    for (let i = 1 + Math.floor(5 * rnd() ** 1.5); i > 0 && x < w; i--) {
      if (heightAt(path, x) < h - 1) all.push({ x, y: heightAt(path, x) + tree * 0.24, v: 0, fir: tree * (0.52 + 0.74 * rnd() ** 1.5), seed: seed() });
      x += tree * (0.15 + 0.26 * rnd());
    }
    x += tree * (0.3 + 2.1 * rnd() ** 2);
  }
  all.sort((a, b) => a.y - b.y);
  c.save();
  c.beginPath(); c.rect(0, 0, w, h); c.clip();
  for (const { x, y, v, fir, seed, rock } of all) {
    const rnd = mulberry32(seed), s = sun > x ? 1 : -1, f = faces(x) * (1 - 0.5 * v) * (0.45 + 0.75 * rnd());
    if (rock) {
      c.save(); c.translate(x, y);
      crag(c, rnd, -rock.w / 2, rock.w / 2, (u) => rock.h * (0.72 + 0.28 * Math.sin(Math.PI * clamp(0.5 + u / rock.w * 0.8))), rock.step, s, rock.base, rock.lit, rock.deep);
      c.restore();
      continue;
    }
    if (fir) {
      const p = new Path2D(), foot = Math.min(y, h + tree * 0.1), t = Math.min(fir, foot - 1), wide = t * (0.36 + 0.12 * rnd());
      firMark(p, rnd, x, foot, t, wide);
      c.fillStyle = lgrad(c, 0, foot - t, 0, foot, [[0, mixs(deep, base, 0.24)], [1, mixs(deep, body(v), 0.7)]]);
      c.fill(p);
      if (f > 0.4 && t > 9) { c.save(); onto(c, p); c.fillStyle = css(mixs(base, lit, 0.7), 0.7 * f); c.translate(-s * wide * 0.12, t * 0.05); const cut = new Path2D(); cut.rect(-1e4, -1e4, 2e4, 2e4); cut.addPath(p); c.fill(cut, 'evenodd'); c.restore(); }
      continue;
    }
    const cw = tree * (0.62 + 0.9 * rnd() ** 1.6), ps = clump(rnd, x, y, cw, Math.min(y - 1, tree * (0.4 + 0.34 * rnd())));
    if (!ps.length) continue;
    const low = body(clamp(v + 0.1)), shade = mixs(low, deep, 0.3 * (1 - v));
    paintClump(c, ps, [s * 0.74, -0.66], 0.36, mixs(shade, lit, clamp(0.05 + 0.84 * (f - 0.17))), mixs(shade, lit, 0.2 * clamp(f - 0.1)), v ? undefined : mixs(base, deep, 0.5));
  }
  c.restore();
}
/** A broad-leaved tree on a rim: pads of leaves held out on a bent bare trunk, each lobed above and flat beneath. */
function padTree(c: C2, rnd: Rnd, x: number, foot: number, t: number, side: number, dark: string, leaf: string, lit: string, light: number) {
  const bend = (rnd() - 0.5) * 0.3 * t, own = rnd() < 0.5 ? 1 : -1, at = (u: number): Pt => [x + bend * u * u, foot - t * 0.8 * u];
  const pads: { x: number; y: number; r: number; u: number }[] = [
    { x: 0.03, y: 0.84, r: 0.23, u: 0.9 }, { x: 0.29 * own, y: 0.66, r: 0.2, u: 0.66 }, { x: -0.26 * own, y: 0.56, r: 0.185, u: 0.56 },
    { x: 0.17 * own, y: 0.44, r: 0.13, u: 0.42 }, { x: -0.1 * own, y: 0.7, r: 0.15, u: 0.72 },
  ].map((p) => ({ x: x + bend * p.u * p.u + t * (p.x + 0.07 * (rnd() - 0.5)), y: foot - t * (p.y + 0.06 * (rnd() - 0.5)), r: t * p.r * (0.86 + 0.32 * rnd()), u: p.u }));
  c.fillStyle = dark;
  const limb = (a: Pt, b: Pt, w0: number, w1: number, bow: number) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1, nx = -dy / m, ny = dx / m, q: Pt = [(a[0] + b[0]) / 2 + nx * bow, (a[1] + b[1]) / 2 + ny * bow], p = new Path2D();
    p.moveTo(a[0] + nx * w0, a[1] + ny * w0); p.quadraticCurveTo(q[0] + nx * w0 * 0.7, q[1] + ny * w0 * 0.7, b[0] + nx * w1, b[1] + ny * w1);
    p.lineTo(b[0] - nx * w1, b[1] - ny * w1); p.quadraticCurveTo(q[0] - nx * w0 * 0.7, q[1] - ny * w0 * 0.7, a[0] - nx * w0, a[1] - ny * w0); p.closePath(); c.fill(p);
  };
  limb([x, foot + t * 0.02], at(0.98), t * 0.034, t * 0.012, t * 0.03 * own);
  for (const p of pads) limb(at(p.u * 0.62), [p.x, p.y + p.r * 0.2], t * 0.016, t * 0.008, -t * 0.03 * Math.sign(p.x - x));
  pads.sort((a, b) => a.y - b.y);
  for (const p of pads) {
    const ps: Puff[] = [], n = 5 + Math.floor(3 * rnd());
    for (let i = 0; i < n; i++) { const u = (2 * (i + 0.5)) / n - 1, q = p.r * (0.3 + 0.24 * rnd()) * (1 - 0.34 * u * u); ps.push({ x: p.x + u * p.r * 0.96, y: p.y - q * (0.2 + 0.4 * rnd()) - p.r * 0.16 * (1 - u * u), r: q }); }
    ps.push({ x: p.x + p.r * 0.2 * (rnd() - 0.5), y: p.y - p.r * 0.36, r: p.r * 0.42 });
    paintClump(c, ps, [side * 0.74, -0.66], 0.3, mixs(leaf, lit, light), leaf, dark);
  }
}
/** A wooded cliff: blocks of rock stand one before the other down the slope, each with a quiet face, a plane turned from
 * the light, a crack or two and a lip of turf. Trees stand on the shelves and run down the gullies between blocks. */
function cliff(c: C2, rnd: Rnd, path: readonly Pt[], w: number, h: number, tree: number, sun: number, rock: number,
  T: { stone: string; base: string; lit: string; deep: string; shade: string; air: string }, crest?: () => void) {
  const peak = Math.min(...path.map((p) => p[1])), H = h - peak, dark = mixs(T.base, T.deep, 0.7), leaf = mixs(T.base, T.deep, 0.24), turf = mixs(T.base, T.lit, 0.3);
  // The rock behind it all, already in the air: no sky shows between two blocks.
  c.fillStyle = lgrad(c, 0, peak, 0, h, [[0, mixs(T.stone, T.shade, 0.4)], [1, mixs(T.stone, T.air, 0.6)]]);
  c.fill(polyPath([...path, [w, h], [0, h]]));
  interface Block { top: Pt[]; y: number; down: number; front: boolean }
  const blocks: Block[] = [];
  // Along the skyline a block ends where the ground drops away, or when it has grown wide enough.
  for (let i = 0; i < path.length - 1;) {
    const top: Pt[] = [path[i]!], wide = Math.max(tree * 0.8, H * (0.16 + 0.34 * rnd()));
    let j = i;
    while (j < path.length - 1) {
      const [a, b] = path[j]!, [u, v] = path[j + 1]!, steep = Math.abs(v - b) > 1.1 * (u - a) && Math.abs(v - b) > H * 0.045;
      if (steep || (u - path[i]![0] > wide && j > i)) break;
      top.push([u, v]); j++;
    }
    if (top.length > 1) blocks.push({ top, y: Math.min(...top.map((p) => p[1])), down: Math.sign(top[top.length - 1]![1] - top[0]![1] + (path[Math.min(path.length - 1, j + 1)]![1] - path[j]![1])) || 1, front: false });
    i = Math.max(j, i + 1);
  }
  // Shelves lower down, standing in front.
  const count = Math.round((1.4 + 1.5 * w / H) * rock);
  for (let i = 0; i < count; i++) {
    const x = w * ((i + 0.15 + 0.7 * rnd()) / count), sky = heightAt(path, x), y = lerp(sky, h, 0.3 + 0.36 * rnd()), wide = H * (0.2 + 0.26 * rnd()), tilt = (rnd() - 0.5) * 0.22;
    if (y - sky < tree * 0.8 || h - y < H * 0.12) continue;
    const top: Pt[] = [];
    for (let j = 0; j <= 4; j++) top.push([x + wide * (j / 4 - 0.5 + (j % 4 ? 0.08 * (rnd() - 0.5) : 0)), y + wide * tilt * (j / 4 - 0.5) + (j % 4 ? 0 : wide * 0.05) - H * 0.02 * rnd()]);
    blocks.push({ top, y, down: rnd() < 0.5 ? -1 : 1, front: true });
  }
  blocks.sort((a, b) => a.y - b.y);
  const rise = (top: readonly Pt[], x: number) => heightAt(top, x);
  for (const [n, { top, y, down, front }] of blocks.entries()) {
    const [ax, ay] = top[0]!, [bx, by] = top[top.length - 1]!, W = bx - ax, s = sun > (ax + bx) / 2 ? 1 : -1, tone = 0.9 * (rnd() - 0.5);
    // The two edges fall away outward, the downhill one further, each in two or three unequal drops.
    const edge = (x: number, y: number, d: number, k: number) => {
      const out: Pt[] = [[x, y]];
      let u = x, v = y;
      while (v < h) { const fall = (h - y) * (0.16 + 0.34 * rnd()) + 2; u += d * fall * k * (0.3 + 1.4 * rnd()); v += fall; out.push([u, v]); if (rnd() < 0.5) { u += d * W * 0.03 * rnd(); out.push([u, v + 1]); } }
      return out;
    };
    const left = edge(ax, ay, -1, down < 0 ? 0.2 : 0.07), right = edge(bx, by, 1, down > 0 ? 0.2 : 0.07);
    const body = worn([...top, ...right.slice(1), [right[right.length - 1]![0], h + 4], [left[left.length - 1]![0], h + 4], ...left.slice(1).reverse()], Math.min(W, H) * 0.035);
    const face = mixs(T.stone, tone > 0 ? T.lit : T.shade, (tone > 0 ? 0.12 : 0.3) * Math.abs(tone));
    c.fillStyle = lgrad(c, 0, y, 0, h, [[0, mixs(face, T.lit, 0.16)], [0.3, face], [1, mixs(face, T.air, 0.55)]]);
    c.fill(body);
    c.save(); onto(c, body);
    // the light on the part of the face toward it
    c.fillStyle = lgrad(c, (s > 0 ? bx : ax) + s * W * 0.1, y, lerp(ax, bx, s > 0 ? 0.3 : 0.7), y + (h - y) * 0.6, [[0, css(T.lit, 0.4)], [0.5, css(T.lit, 0.16)], [1, css(T.lit, 0)]]);
    c.fill(body);
    // the plane turned from the light, its edge breaking down the block
    const away = s > 0 ? left : right, turn: Pt[] = [], share = W * (0.18 + 0.2 * rnd());
    for (let v = y - 4, u = (s > 0 ? ax : bx) + s * share; v < h + 20; v += (h - y) * (0.14 + 0.18 * rnd())) { turn.push([u, v]); u += s * W * 0.12 * (rnd() - 0.42) - s * (h - y) * 0.018; }
    c.fillStyle = lgrad(c, 0, y, 0, h, [[0, css(T.shade, 0.62)], [0.5, css(T.shade, 0.42)], [1, css(T.shade, 0.06)]]);
    c.fill(polyPath([[away[0]![0] - s * W, y - 9], ...turn, [away[away.length - 1]![0] - s * W, h + 20]]));
    // long facets, and cracks that start at the lip
    for (let i = 0; i < 2 + Math.floor(2 * rnd()); i++) {
      const u = lerp(ax, bx, 0.1 + 0.8 * rnd()), m = W * (0.07 + 0.13 * rnd()), v = y + (h - y) * 0.5 * rnd() ** 1.4, l = (h - y) * (0.16 + 0.34 * rnd()), d = (u > (ax + bx) / 2 ? 1 : -1) * l * 0.12;
      c.fillStyle = lgrad(c, 0, v, 0, v + l, [[0, css(i % 2 ? T.shade : T.lit, i % 2 ? 0.34 : 0.15)], [1, css(i % 2 ? T.shade : T.lit, 0)]]);
      c.fill(polyPath([[u, v], [u + m, v - m * 0.3], [u + m * 0.8 + d * 0.6, v + l * 0.55], [u + m * 0.5 + d, v + l], [u + d * 0.7, v + l * 0.62]]));
    }
    for (let i = 0; i < 2; i++) {
      const u = lerp(ax, bx, 0.24 + 0.6 * rnd()), l = (h - y) * (0.12 + 0.3 * rnd()), m = Math.max(1, W * 0.014), d = (rnd() - 0.4) * l * 0.2;
      c.fillStyle = css(T.shade, 0.62);
      c.fill(polyPath([[u - m, y - 4], [u + m, y - 4], [u + m * 0.7 + d * 0.5, y + l * 0.5], [u + d, y + l], [u - m * 0.6 + d * 0.4, y + l * 0.46]]));
    }
    // light down the edge that faces it
    const e = Math.max(1.4, tree * 0.028);
    c.fillStyle = lgrad(c, 0, y, 0, h, [[0, css(T.lit, 0.8)], [0.36, css(T.lit, 0.3)], [0.8, css(T.lit, 0)]]);
    c.fill(beyond(body, -s * e, e * 0.4), 'evenodd');
    c.restore();
    // turf over the lip, hanging down unevenly
    const lip: Pt[] = [], step = tree * 0.11;
    for (let x = ax - tree * 0.03; x < bx + tree * 0.03; x += step * (0.6 + 0.9 * rnd())) lip.push([x, rise(top, x) + tree * (0.05 + 0.2 * rnd() ** 2.4)]);
    lip.push([bx + tree * 0.03, by + tree * 0.05]);
    const grass = [...top.map(([x, y]): Pt => [x, y - tree * 0.025]), ...lip.reverse()];
    c.fillStyle = turf; c.fill(worn(grass, tree * 0.04));
    c.save(); c.clip(worn(grass, tree * 0.04)); c.fillStyle = css(mixs(turf, T.lit, 0.6), 0.75);
    c.fill(polyPath([...top.map(([x, y]): Pt => [x, y - 9]), ...[...top].reverse().map(([x, y]): Pt => [x, y + tree * 0.018 * (1 + Math.sin(x * 0.2))])]));
    c.restore();
    if (crest && !front && blocks.slice(n + 1).every((b) => b.front)) { crest(); crest = undefined; }
    // What grows there: firs in loose groups, now and then a broad-leaved tree, low growth between them.
    const size = front ? 0.8 : 1;
    for (let x = ax + W * 0.06 + tree * 0.2 * rnd(); x < bx - W * 0.05;) {
      const kind = rnd(), foot = rise(top, x) + tree * 0.045;
      if (kind < 0.5) {
        for (let i = 1 + Math.floor(3.4 * rnd()); i > 0 && x < bx - W * 0.03; i--) {
          const y1 = rise(top, x) + tree * 0.05, t = Math.min(y1 - 2, size * tree * (0.34 + 0.66 * rnd() ** 1.2)), p = new Path2D();
          firMark(p, rnd, x, y1, t, t * (0.42 + 0.1 * rnd()));
          c.fillStyle = dark; c.fill(p);
          c.save(); onto(c, p); c.fillStyle = css(mixs(leaf, T.lit, 0.4), 0.5); c.fill(beyond(p, -s * t * 0.045, t * 0.03), 'evenodd'); c.restore();
          x += t * (0.22 + 0.16 * rnd());
        }
      } else if (kind < 0.66 && W > tree * 0.9) {
        const t = Math.min((foot - 3) / 1.24, size * tree * (0.62 + 0.34 * rnd())); // (its crown reaches a quarter past t)
        padTree(c, rnd, x, foot, t, s, dark, leaf, T.lit, 0.24); x += t * 0.42;
      } else {
        const m = Math.min(foot, tree * (0.24 + 0.4 * rnd()));
        const ps = clump(rnd, x + m * 0.4, foot + tree * 0.05, m, m * (0.5 + 0.3 * rnd()));
        if (ps.length) paintClump(c, ps, [s * 0.74, -0.66], 0.32, mixs(leaf, T.lit, 0.22), leaf, dark);
        x += m * 0.8;
      }
      x += tree * (0.06 + 0.5 * rnd() ** 2);
    }
    // A gully: one mass of growth running down where a front block meets the rock behind it, firs standing out of it.
    if (front) {
      const d = down > 0 ? -1 : 1, x0 = down > 0 ? ax : bx, len = Math.min(h - y, H * 0.5) * (0.5 + 0.5 * rnd()), ps: Puff[] = [], n = Math.max(6, Math.round(len / (tree * 0.13)));
      const run = (q: number) => x0 + d * len * (0.34 * q + 0.1 * Math.sin(q * 7 + n)) + d * tree * 0.1;
      for (let i = 0; i < n; i++) {
        const q = i / n, m = tree * (0.27 - 0.15 * q) * (0.8 + 0.4 * rnd());
        for (let j = 0; j < 6; j++) { const u = 2 * rnd() - 1; ps.push({ x: run(q) + m * 1.25 * u, y: y + len * q + m * (0.9 * rnd() - 0.4), r: m * (0.2 + 0.36 * rnd()) * (1.2 - 0.5 * u * u) }); }
      }
      for (let i = 0; i < 3; i++) {
        const q = 0.1 + 0.26 * i + 0.14 * rnd(), t = tree * (0.62 - 0.4 * q) * (0.7 + 0.5 * rnd()), p = new Path2D();
        firMark(p, rnd, run(q) + tree * 0.2 * (rnd() - 0.5), y + len * q, t, t * 0.46);
        c.fillStyle = dark; c.fill(p);
      }
      c.fillStyle = lgrad(c, 0, y, 0, y + len, [[0, dark], [0.6, mixs(dark, T.air, 0.12)], [1, css(mixs(dark, T.air, 0.3), 0)]]);
      c.fill(lobes(ps));
      for (let i = 0; i < 7; i++) {
        const q = 0.02 + 0.86 * rnd(), m = tree * (0.4 - 0.24 * q) * (0.7 + 0.6 * rnd()), some = clump(rnd, run(q) + m * 0.5 * (rnd() - 0.5), y + len * q + m * 0.3, m, m * 0.6);
        if (some.length) paintClump(c, some, [s * 0.74, -0.66], 0.24, mixs(leaf, T.lit, 0.2 * (1 - q)), leaf);
      }
    }
  }
  // The valley's air lies round its foot.
  c.globalCompositeOperation = 'source-atop';
  c.fillStyle = lgrad(c, 0, lerp(peak, h, 0.5), 0, h, [[0, css(T.air, 0)], [1, css(T.air, 0.7)]]);
  c.fillRect(0, 0, w, h);
}
export interface RidgeOptions {
  seed?: number;
  /** Skyline points [x, y] in shares of the box, both ends included. Leave a valley for the sun. */
  knots?: Pt[];
  base?: string; lit?: string;
  /** Where the sun stands across the box, 0..1. */
  sun?: number;
  /** Height of the trees, for a wooded hill. */
  forest?: number;
  /** 0..1. Harder planes for bare rock, ice or snow. On a wooded hill it opens cliffs under the trees, and from half way
   * up the hill is a cliff: a wall of blocks stepping down, with turf and trees only where there is a shelf (05). */
  rugged?: number;
  /** Draw on the finished skyline, before the trees: a cabin on a cliff, a mast. */
  crest?: (c: C2, ground: GroundLine) => void;
}
/**
 * One range of mountains or wooded hills in the box (0..w, 0..h). Bare rock is a single quiet mass that sinks into the
 * air, with its light gathered in chunky buttresses on the sunny side of each summit. `forest` clothes it in trees, and
 * with `rugged` too it is a wooded cliff.
 */
export function paintRidge(c: C2, w: number, h: number, R: Rig, o: RidgeOptions = {}) {
  if (!(w > 0 && h > 0) || (o.knots && o.knots.length < 2)) return;
  const k = R.c, rnd = mulberry32(o.seed ?? 11), base = o.base ?? k.hill, lit = o.lit ?? k.hillLit;
  const knots = o.knots ?? [[0, .48], [.12, .32], [.18, .45], [.33, .1], [.42, .42], [.47, .35], [.61, .69], [.68, .53], [.81, .83], [1, .54]];
  const sun = (o.sun ?? 0.8) * w, tree = o.forest ?? 0, rock = clamp(o.rugged ?? 0), wall = tree > 0 && rock >= 0.5, path = skyline(rnd, knots, w, h, tree > 0 && !wall);
  const deep = mixs(base, k.leafNear, 0.34), air = mixs(base, k.haze, 0.5), mass = polyPath([...path, [w, h], [0, h]]);
  const top = Math.min(...path.map((p) => p[1]));
  if (wall) {
    const green = o.base ?? mixs(k.leafMid, k.hill, 0.24);
    sheetOver(c, 0, 0, w, h, (g) => cliff(g, rnd, path, w, h, tree, sun, rock,
      { stone: mixs(mixs(k.hill, base, 0.4), air, 0.16), base: green, lit, deep: mixs(green, k.leafNear, 0.6), shade: mixs(k.hill, k.leafNear, 0.62), air },
      o.crest && (() => { g.save(); o.crest!(g, new GroundLine(path)); g.restore(); })));
    return;
  }
  c.save(); c.beginPath(); c.rect(0, 0, w, h); c.clip();
  c.fillStyle = lgrad(c, 0, top, 0, h, tree ? [[0, mixs(base, deep, 0.48)], [0.5, mixs(base, deep, 0.24)], [1, mixs(base, air, 0.4)]]
    : [[0, mixs(base, k.skyTop, 0.12)], [0.36, base], [1, air]]);
  c.fill(mass);
  c.save(); onto(c, mass);
  if (!tree) buttresses(c, rnd, path, h, sun, mixs(base, lit, lerp(0.8, 1, rock)), deep, rock);
  c.restore();
  if (o.crest) { c.save(); o.crest(c, new GroundLine(path)); c.restore(); }
  if (tree) {
    // Cliffs open where the slope is long enough to hold one, more of them on the side that faces the sun.
    const cliffs: Outcrop[] = [], stone = mixs(k.hill, base, 0.4), high = Math.max(...path.map((p) => h - p[1]));
    for (let i = 0; rock > 0 && i < Math.round((3 + (4 * w) / (h * 4)) * rock); i++) {
      const x = w * (0.04 + 0.92 * rnd()), top = heightAt(path, x), room = h - top, cw = Math.min(w * 0.2, high * (0.4 + 0.5 * rnd()));
      if (room < high * 0.3) continue;
      cliffs.push({ x, y: lerp(top, h, 0.5 + 0.42 * rnd()), w: cw, h: room * (0.26 + 0.2 * rnd()), step: cw * 0.36, base: mixs(stone, air, 0.12), lit: mixs(stone, lit, 0.8), deep: mixs(stone, k.leafNear, 0.5) });
    }
    woods(c, rnd, path, w, h, tree, sun, base, lit, deep, air, cliffs);
  }
  c.restore();
}

// ------------------------------------------------------------------------------------------------------------
// Rock
// ------------------------------------------------------------------------------------------------------------
/** A polygon with worn corners: each starts `r` short of its vertex, or halfway along a side shorter than that. */
const worn = (pts: readonly Pt[], r: number) => {
  const p = new Path2D(), n = pts.length;
  for (let i = 0; i < n; i++) {
    const b = pts[i]!;
    const toward = (e: Pt): Pt => { const k = Math.min(0.5, r / (Math.hypot(e[0] - b[0], e[1] - b[1]) || 1)); return [lerp(b[0], e[0], k), lerp(b[1], e[1], k)]; };
    const s = toward(pts[(i + n - 1) % n]!), e = toward(pts[(i + 1) % n]!);
    if (i) p.lineTo(s[0], s[1]); else p.moveTo(s[0], s[1]);
    p.quadraticCurveTo(b[0], b[1], e[0], e[1]);
  }
  p.closePath();
  return p;
};
/** Everything outside `p` moved by (dx, dy). Clipped to `p` and filled even-odd, it is the rim on the side `p` moved away from. */
export const beyond = (p: Path2D, dx: number, dy: number) => {
  const q = new Path2D();
  q.rect(-2e4, -2e4, 4e4, 4e4); q.addPath(p, new DOMMatrix([1, 0, 0, 1, dx, dy]));
  return q;
};
/**
 * One worn block standing on y = 0 from x0 to x1: a pale top plane, a body that darkens toward its foot, a plane turned
 * from the light, a crack or two, and the light itself along one edge and over the shoulder. The block slopes to a side
 * of its own. The light only picks which end goes dark.
 */
function slab(c: C2, rnd: Rnd, x0: number, x1: number, h: number, side: number, base: string, lit: string, deep: string, round = 0.13) {
  const w = x1 - x0, m = Math.min(w, h), own = rnd() < 0.5 ? 1 : -1, u = (v: number) => (own > 0 ? x0 + v * w : x1 - v * w);
  const tilt = 0.16 * (rnd() - 0.4), step = 0.2 + 0.16 * rnd();
  const p = worn([
    [u(-0.05), h * 0.02], [u(0.02 + 0.05 * rnd()), -h * (0.6 + 0.14 * rnd())], [u(step * 0.7), -h * (0.85 + 0.06 * rnd() - tilt)], [u(step + 0.1), -h * (0.98 - tilt)],
    [u(0.8 + 0.08 * rnd()), -h * (0.97 + tilt * 0.5)], [u(0.94), -h * (0.8 + tilt * 0.5)], [u(1.05), h * 0.02],
  ], m * round);
  c.fillStyle = lgrad(c, 0, -h, 0, 0, [[0, mixs(base, lit, 0.1)], [0.34, base], [1, mixs(base, deep, 0.4)]]);
  c.fill(p);
  c.save(); onto(c, p);
  const lip = 0.8 + 0.05 * rnd();
  c.fillStyle = mixs(base, lit, 0.2);
  c.fill(polyPath([[u(step * 0.6), -h * 1.2], [u(1.1), -h * 1.2], [u(1), -h * (lip - 0.04)], [u(0.74 + 0.1 * rnd()), -h * (lip + 0.05)], [u(step + 0.2), -h * (lip + 0.02)], [u(step), -h * (lip + 0.09 - tilt)]]));
  c.fillStyle = lgrad(c, 0, -h, 0, 0, [[0, css(deep, 0.42)], [0.7, css(deep, 0.3)], [1, css(deep, 0.16)]]);
  const bend = 0.1 * rnd(), knee = 0.36 + 0.1 * rnd();
  c.fill(polyPath(own === side
    ? [[u(-0.1), -h * 1.2], [u(step), -h * 1.2], [u(step + 0.06), -h * (lip + 0.02)], [u(step + 0.16 + bend), -h * 0.56], [u(step - 0.02), -h * knee], [u(step + 0.1), 2], [u(-0.1), 2]]
    : [[u(1.1), -h * 1.2], [u(0.88), -h * 1.2], [u(0.8), -h * (lip + 0.02)], [u(0.68 - bend), -h * 0.56], [u(0.84), -h * knee], [u(0.74), 2], [u(1.1), 2]]));
  const cracks = w > h * 1.2 ? 2 : 1;
  for (let i = 0; i < cracks; i++) {
    const v = 0.38 + (0.44 * (i + 0.2 + 0.6 * rnd())) / cracks, a = -h * (0.94 - 0.3 * rnd()), l = h * (0.26 + 0.4 * rnd()), t = Math.min(0.05, (0.028 * h) / w) * (0.6 + rnd()), d = -0.09 * rnd() * (h / w);
    c.fillStyle = css(deep, 0.44);
    c.fill(polyPath([[u(v), a], [u(v + t), a + l * 0.05], [u(v + d * 0.5 + t * 0.7), a + l * 0.5], [u(v + d), a + l], [u(v + d * 0.4 - t * 0.5), a + l * 0.44]]));
  }
  const e = m * 0.085;
  c.fillStyle = lgrad(c, 0, -h, 0, 0, [[0, lit], [0.5, css(lit, 0.8)], [1, css(lit, 0.1)]]);
  c.fill(beyond(p, -side * e, e * 0.42), 'evenodd');
  c.restore();
}
/** A mass of blocks from x0 to x1 on y = 0, their tops under `top(x)`. The tall ones stand behind, so no row of teeth appears. */
function crag(c: C2, rnd: Rnd, x0: number, x1: number, top: (x: number) => number, step: number, side: number, base: string, lit: string, deep: string) {
  const all: { x: number; w: number; h: number }[] = [];
  for (let x = x0; x < x1 - step * 0.2;) {
    const w = Math.min(x1 - x, step * (0.6 + 1.1 * rnd() ** 1.4)), left = x1 - x - w, wide = left < step * 0.3 ? w + left : w;
    all.push({ x, w: wide, h: Math.max(1, top(x + wide / 2) * (0.74 + 0.28 * rnd())) });
    x += wide;
  }
  all.sort((a, b) => b.h - a.h);
  for (const { x, w, h } of all) slab(c, rnd, Math.max(x0, x - w * 0.14), Math.min(x1, x + w * 1.14), h, side, base, lit, deep);
}

export interface RockOptions {
  seed?: number; base?: string; lit?: string; light?: Pt;
  /** 0..1, from freshly broken to worn smooth. */
  round?: number;
}
/** Rock standing on the origin, centred, w by h: one block, or two or three leaning on each other when it is wide. */
export function paintRock(c: C2, R: Rig, w: number, h: number, o: RockOptions = {}) {
  if (!(w > 0 && h > 0)) return;
  const k = R.c, rnd = mulberry32(o.seed ?? 1), base = o.base ?? k.rock, lit = o.lit ?? k.regolith, deep = mixs(base, k.leafNear, 0.62);
  const side = (o.light?.[0] ?? R.L[0]) < 0 ? -1 : 1, round = lerp(0.07, 0.3, clamp(o.round ?? 0.4)), left = rnd() < 0.5 ? 1 : -1;
  const block = (a: number, b: number, t: number) => { const u = (v: number) => left * (v - 0.5) * w * 0.92; slab(c, rnd, Math.min(u(a), u(b)), Math.max(u(a), u(b)), h * t, side, base, lit, deep, round); };
  c.save();
  c.beginPath(); c.rect(-w / 2, -h * 1.1, w, h * 1.1); c.clip(); // a level foot, for a shelf or a deck
  if (w > h * 0.9) {
    const split = 0.54 + 0.14 * rnd();
    block(0, split + 0.12, 0.97);
    if (w > h * 1.7) block(split - 0.1, 0.94, 0.56 + 0.2 * rnd());
    block(split + 0.06, 1, 0.3 + 0.2 * rnd());
  } else block(0, 1, 0.98);
  c.restore();
}
/**
 * A boulder half sunk in open ground (04): a low dome of worn planes with the light broken along its crest and down one
 * flank, the rest a single cool shade with a plane or two in it. Origin at bottom centre. `ground` drifts over its foot.
 */
export function paintStone(c: C2, R: Rig, w: number, h: number, o: RockOptions & { ground?: string } = {}) {
  if (!(w > 0 && h > 0)) return;
  const k = R.c, rnd = mulberry32(o.seed ?? 1), base = o.base ?? k.rock, lit = o.lit ?? k.regolith, deep = mixs(base, k.leafNear, 0.5);
  const side = (o.light?.[0] ?? R.L[0]) < 0 ? -1 : 1, r = w / 2, P = (x: number, y: number): Pt => [side * x * r, -y * h];
  // Its outline leans to a side of its own. `peak` is where the crest is, seen from the light's side.
  const own = rnd() < 0.5 ? 1 : -1, D = (x: number, y: number): Pt => [own * x * r, -y * h];
  const n = 6 + Math.floor(3 * rnd()), top = -0.24 + 0.34 * rnd(), peak = top * own * side, squat = 0.62 + 0.22 * rnd();
  const dome: Pt[] = [D(-1, -0.02)];
  for (let i = 1; i < n; i++) {
    const a = Math.PI * (1 - (i + 0.44 * (rnd() - 0.5)) / n), up = Math.sin(a) ** squat;
    dome.push(D(Math.cos(a) * (0.95 + 0.08 * rnd()) + top * 0.3 * up, up * (0.86 + 0.14 * rnd())));
  }
  dome.push(D(1, -0.02));
  const p = worn(dome, Math.min(w, h) * lerp(0.05, 0.2, clamp(o.round ?? 0.4)));
  c.fillStyle = lgrad(c, 0, -h, 0, 0, [[0, lit], [0.5, mixs(base, lit, 0.72)], [1, mixs(base, lit, 0.5)]]);
  c.fill(p);
  c.save(); onto(c, p);
  // Dents in the lit flank.
  for (let i = 0; i < (w > 26 ? 3 : 1); i++) {
    const x = peak + 0.24 + 0.5 * rnd(), y = 0.2 + 0.56 * rnd() * (1 - x * 0.5), a = 0.07 + 0.11 * rnd(), b = 0.08 + 0.14 * rnd();
    c.fillStyle = mixs(base, lit, 0.26 + 0.2 * rnd());
    c.fill(worn([P(x - a, y), P(x - a * 0.2, y + b), P(x + a, y + b * 0.4), P(x + a * 0.7, y - b * 0.5), P(x - a * 0.4, y - b * 0.8)], a * r * 0.4));
  }
  // The shade side, its edge stepping down from the crest in two or three unequal folds.
  const fold: Pt[] = [P(peak - 0.3, 1.3), P(peak + 0.02, 1.02)];
  let x = peak + 0.02, y = 0.94;
  while (y > 0.1) {
    const dx = 0.06 + 0.2 * rnd(), dy = 0.12 + 0.2 * rnd();
    fold.push(P(x + dx, y - dy * 0.3), P(x + dx * (0.2 + 0.5 * rnd()), y - dy));
    x += dx * 0.75; y -= dy;
  }
  fold.push(P(x + 0.1, -0.1), P(-1.3, -0.1), P(-1.3, 1.3));
  c.fillStyle = lgrad(c, 0, -h, 0, 0, [[0, mixs(base, deep, 0.1)], [1, mixs(base, deep, 0.55)]]);
  c.fill(polyPath(fold));
  if (w > 18) {
    const q = -0.62 + 0.3 * rnd();
    c.fillStyle = css(mixs(base, lit, 0.24), 0.8);
    c.fill(worn([P(peak - 0.02, 1.02), P(peak + 0.1, 0.62), P(peak - 0.02 + 0.16 * rnd(), 0.3), P(q + 0.2, 0.16), P(q, 0.5), P(q + 0.16, 0.9)], r * 0.05));
  }
  c.restore();
  if (o.ground) {
    // Dust has drifted against the foot, unevenly.
    c.fillStyle = o.ground;
    const drift: Pt[] = [[-r * 1.12, h * 0.05]];
    for (let i = 0; i <= 6; i++) drift.push([r * (i / 3 - 1) * 1.02, -h * (0.02 + (i % 2 ? 0.1 : 0.02) * rnd())]);
    drift.push([r * 1.12, h * 0.05]);
    c.fill(worn(drift, h * 0.05));
  }
}
/** A boulder in the grass or at the water's edge, worn round. Origin at bottom centre. */
export function paintBoulder(c: C2, R: Rig, w: number, h: number, o: Omit<RockOptions, 'round'> = {}) {
  const k = R.c;
  paintRock(c, R, w, h, { seed: 17, base: mixs(k.leafMid, k.leafNear, 0.3), lit: mixs(k.leafMoon, k.leafWarm, 0.3), ...o, round: 0.8 });
}

// ------------------------------------------------------------------------------------------------------------
// Trees up close
// ------------------------------------------------------------------------------------------------------------
/**
 * A spruce up close, its foot at (x, foot): a bare spike, then thick drooping boughs that end in rounded lobes. The two
 * sides are staggered and no bough repeats, so it never turns into a stack of triangles. `side` is where the light comes
 * from, 1 right or −1 left: there the upper edges of the boughs catch it. The other side stays one dark mass.
 */
function spruce(c: C2, rnd: Rnd, x: number, foot: number, t: number, w: number, side: number, base: string, deep: string, rim: string, glow: number) {
  const top = foot - t, stem = t * (0.03 + 0.02 * rnd()), cap = t * (0.13 + 0.05 * rnd()), lean = (rnd() - 0.5) * w * 0.1, n = clamp(Math.round(5 + t / 46), 5, 10);
  const ax = (y: number) => x + (lean * (foot - y)) / t, wide = (y: number) => (w / 2) * (0.13 + 0.87 * clamp((y - top) / (t - stem)) ** 0.94);
  const boughs: { y: number; s: number; r: number; d: number }[] = [];
  for (const s of [1, -1]) {
    const m = n + (rnd() < 0.5 ? 0 : 1), step = (t - stem - cap) / m;
    for (let j = 0; j < m; j++) {
      const y = top + cap + step * (j + 0.6 + 0.34 * (rnd() - 0.5));
      boughs.push({ y, s, r: wide(y) * (0.84 + 0.3 * rnd()), d: step * (0.95 + 0.3 * rnd()) });
    }
  }
  boughs.sort((a, b) => b.y - a.y);
  const sunny = mixs(base, rim, 0.24 * glow), e = Math.max(0.7, w * 0.018);
  c.fillStyle = mixs(deep, '#000000', 0.12);
  c.fill(polyPath([[ax(foot - stem * 3) - w * 0.018, foot - stem * 3], [ax(foot - stem * 3) + w * 0.018, foot - stem * 3], [x + w * 0.036, foot], [x - w * 0.036, foot]]));
  // The dark inside of the tree, seen between the boughs.
  c.fillStyle = deep;
  c.fill(polyPath([[ax(top + cap * 0.6), top + cap * 0.6], [ax(foot - stem) + w * 0.27, foot - stem * 1.4], [ax(foot - stem) - w * 0.27, foot - stem * 1.4]]));
  for (const { y, s, r, d } of boughs) {
    const cx = ax(y), X = (v: number) => cx + s * r * v, Y = (v: number) => y + d * v, p = new Path2D(), lit = s === side && glow > 0;
    p.moveTo(cx - s * w * 0.02, Y(-1.15));
    p.quadraticCurveTo(X(0.5), Y(-0.66), X(0.82), Y(-0.06));
    p.bezierCurveTo(X(1.02), Y(0.16), X(1.02), Y(0.58), X(0.8), Y(0.48));
    p.quadraticCurveTo(X(0.68), Y(0.4), X(0.6), Y(0.3));
    p.quadraticCurveTo(X(0.52), Y(0.72), X(0.32), Y(0.46));
    p.quadraticCurveTo(X(0.18), Y(0.74), cx - s * w * 0.02, Y(0.5));
    p.closePath();
    c.fillStyle = lgrad(c, cx, 0, X(1), 0, [[0, mixs(deep, base, 0.4)], [0.45, mixs(deep, base, 0.8)], [1, lit ? sunny : base]]);
    c.fill(p);
    c.save(); onto(c, p);
    c.fillStyle = lgrad(c, 0, Y(-0.6), 0, Y(0.16), [[0, css(deep, 0.72)], [1, css(deep, 0)]]);
    c.fillRect(Math.min(cx - s * w * 0.03, X(1.1)), Y(-1.3), Math.abs(X(1.1) - cx) + w * 0.03, d * 1.5);
    if (lit) {
      c.fillStyle = lgrad(c, cx, 0, X(1), 0, [[0, css(rim, 0)], [0.42, css(rim, 0.16 * glow)], [0.8, css(rim, 0.9 * glow)], [1, css(rim, glow)]]);
      c.fill(beyond(p, -side * e * 0.7, Math.max(e, d * 0.15)), 'evenodd');
    }
    c.restore();
  }
  // The spike: slightly hollow sides, and small lobes where the first boughs begin.
  const y1 = top + cap * 1.02, r1 = wide(y1) * 0.86, hx = ax(y1), tip = ax(top), p = new Path2D();
  p.moveTo(tip, top);
  p.quadraticCurveTo(hx + r1 * 0.3, y1 - cap * 0.5, hx + r1, y1 - cap * 0.08);
  p.quadraticCurveTo(hx + r1 * 1.02, y1 + cap * 0.1, hx + r1 * 0.62, y1 + cap * 0.02);
  p.quadraticCurveTo(hx + r1 * 0.34, y1 + cap * 0.22, hx, y1 + cap * 0.06);
  p.quadraticCurveTo(hx - r1 * 0.4, y1 + cap * 0.24, hx - r1 * 0.66, y1 + cap * 0.03);
  p.quadraticCurveTo(hx - r1 * 1.04, y1 + cap * 0.08, hx - r1, y1 - cap * 0.1);
  p.quadraticCurveTo(hx - r1 * 0.3, y1 - cap * 0.5, tip, top);
  p.closePath();
  c.fillStyle = lgrad(c, hx - side * r1, 0, hx + side * r1, 0, [[0, mixs(deep, base, 0.6)], [0.5, base], [1, mixs(base, rim, 0.3 * glow)]]);
  c.fill(p);
  if (glow > 0) { c.save(); onto(c, p); c.fillStyle = css(rim, 0.85 * glow); c.fill(beyond(p, -side * e * 0.9, e * 0.5), 'evenodd'); c.restore(); }
}
export interface PineOptions {
  base: string; lit: string; seed?: number;
  /** How many, and the range of their heights. */
  n?: number; hr?: [number, number];
  light?: Pt;
  /** 0..1, how strongly the sunny side of the boughs is picked out. */
  litK?: number;
  /** Share of the height given to the low growth they stand in. 0 plants them at the bottom edge. */
  ground?: number;
}
/**
 * A stand of spruces (0..w, 0..h): loose groups with sky between them, one of each clearly the tallest, the tall ones
 * behind, growing out of a low bank of leaves. Equal spikes at equal distances are what makes a drawn wood look computed.
 */
export function paintPines(c: C2, w: number, h: number, o: PineOptions) {
  if (!(w > 0 && h > 0)) return;
  const rnd = mulberry32(o.seed ?? 3), n = Math.max(1, Math.round(o.n ?? w / 46)), [h0, h1] = o.hr ?? [h * 0.42, h * 0.94];
  const deep = mixs(o.base, '#000000', 0.34), side = (o.light?.[0] ?? 0.7) < 0 ? -1 : 1, litK = clamp(o.litK ?? 0.8), bank = h * (o.ground ?? 0.16);
  const trees: { x: number; t: number; w: number }[] = [];
  for (let i = 0; i < n;) {
    const size = Math.min(n - i, 1 + Math.floor(5 * rnd() ** 1.2)), at = ((i + size / 2 + 0.8 * (rnd() - 0.5)) / n) * w, lead = Math.floor(rnd() * size);
    let x = at - (w / n) * size * 0.36;
    for (let j = 0; j < size; j++, i++) {
      const t = lerp(h0, h1, j === lead ? 0.66 + 0.34 * rnd() : 0.62 * rnd() ** 1.2), tw = t * (0.36 + 0.12 * rnd()), room = Math.min(tw * 0.6 + 2, w / 2);
      x += (w / n) * (0.42 + 0.62 * rnd());
      trees.push({ x: clamp(x, room, w - room), t, w: tw });
    }
  }
  trees.sort((a, b) => b.t - a.t);
  c.save(); c.beginPath(); c.rect(0, 0, w, h); c.clip();
  if (bank > 0) { c.fillStyle = mixs(o.base, deep, 0.6); c.fillRect(0, h - bank * 0.42, w, bank * 0.42); }
  for (const { x, t, w: tw } of trees) {
    const near = 1 - (0.5 * (t - h0)) / Math.max(1, h1 - h0);
    spruce(c, rnd, x, h - bank * (0.15 + 0.3 * rnd()), Math.min(t, h * 0.985), tw, side, mixs(o.base, deep, 0.3 * near), deep, o.lit, litK);
  }
  if (bank > 0)
    for (let row = 0; row < 2; row++)
      for (let x = -bank * rnd(); x < w + bank;) {
        const r = bank * (0.34 + 0.42 * rnd()), f = litK * rnd() ** 2;
        c.save(); c.translate(x, h - bank * (row ? -0.14 : 0.12));
        foliage(c, rnd, r, [side * 0.7, -0.72], mixs(o.base, deep, row ? 0.6 : 0.34), mixs(o.base, deep, row ? 0.36 : 0.1), mixs(o.base, o.lit, 0.62 * f));
        c.restore();
        x += r * (1.1 + 0.9 * rnd());
      }
  c.restore();
}
/** A mass of leaves about (x, y): one closed scalloped outline, uneven all round. */
function leafy(p: Path2D, rnd: Rnd, x: number, y: number, rx: number, ry: number, n: number) {
  const a0 = rnd() * TAU, at = Array.from({ length: n }, (_, i) => ({ a: a0 + (TAU * (i + 0.6 * (rnd() - 0.5))) / n, r: 0.79 + 0.14 * rnd() }));
  const point = (a: number, r: number): Pt => [x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r];
  const s = point(at[0]!.a, at[0]!.r);
  p.moveTo(s[0], s[1]);
  for (let i = 0; i < n; i++) {
    const b = at[(i + 1) % n]!, end = b.a + (i === n - 1 ? TAU : 0), span = end - at[i]!.a, r = (1.03 + 0.16 * rnd()) / Math.cos(span * 0.3);
    const q = point(at[i]!.a + span * 0.1, r), v = point(at[i]!.a + span * 0.9, r), e = point(end, b.r);
    p.bezierCurveTo(q[0], q[1], v[0], v[1], e[0], e[1]);
  }
  p.closePath();
}
/** A rounded bush or tree crown of radius `r` standing on the origin: masses of leaves in shade, and on each of those that face the light a smaller, brighter mass. */
function foliage(c: C2, rnd: Rnd, r: number, L: Pt, shade: string, body: string, lit: string) {
  const all: { x: number; y: number; q: number }[] = [{ x: 0.08 * (rnd() - 0.5), y: -0.52, q: 0.5 }];
  const n = 6 + Math.floor(3 * rnd());
  for (let i = 0; i < n; i++) {
    const a = Math.PI * (1.06 + (0.88 * (i + 0.3 + 0.4 * rnd())) / n), q = 0.24 + 0.16 * rnd();
    all.push({ x: Math.cos(a) * (0.98 - q), y: -0.34 + Math.sin(a) * (0.86 - q), q });
  }
  for (let i = 0; i < 4; i++) { const q = 0.2 + 0.12 * rnd(); all.push({ x: (i / 1.5 - 1) * 0.66 + 0.16 * (rnd() - 0.5), y: -q * 0.72, q }); }
  c.save(); c.scale(r, r);
  // Where the light falls has draws of its own, so turning it leaves every leaf in place.
  const p = new Path2D(), mid = new Path2D(), sun = new Path2D(), glint = mulberry32(Math.floor(rnd() * 2 ** 31));
  for (const { x, y, q } of all) {
    leafy(p, rnd, x, y, q * 1.08, Math.min(q, -y + 0.04), Math.round(9 + 9 * q));
    // How far this mass faces the light, from its place in the crown.
    const f = x * L[0] + (y + 0.5) * L[1] * 1.15 + 0.3 * (glint() - 0.5);
    leafy(mid, glint, x + L[0] * q * 0.3, y + L[1] * q * 0.32, q * 0.92, q * 0.86, 11);
    if (f > 0.02) {
      const k = 0.44 + 0.46 * clamp(f * 1.4);
      leafy(sun, glint, x + L[0] * q * (1.12 - k * 0.72), y + L[1] * q * (1.1 - k * 0.7), q * k, q * k * 0.8, 9);
    }
  }
  c.fillStyle = shade; c.fill(p);
  c.save(); onto(c, p);
  mid.moveTo(0.6, -0.4); mid.ellipse(0, -0.4, 0.6, 0.36, 0, 0, TAU);
  c.fillStyle = lgrad(c, 0, -1, 0, 0, [[0, body], [0.5, mixs(body, shade, 0.3)], [1, shade]]); c.fill(mid);
  c.fillStyle = lgrad(c, 0, -1.05, 0, -0.1, [[0, lit], [1, mixs(lit, body, 0.7)]]); c.fill(sun);
  c.restore();
  c.restore();
}
/** A rounded crown of leaves, or a bush, its foot at the origin (05, 07, 08). Only the masses toward the light catch it. */
export function paintCrown(c: C2, R: Rig, radius: number, o: { seed?: number; base?: string; lit?: string; light?: Pt } = {}) {
  if (!(radius > 0)) return;
  const base = o.base ?? R.c.plant, lit = o.lit ?? R.c.plantLit;
  foliage(c, mulberry32(o.seed ?? 29), radius, skyward(R, o.light), mixs(base, R.c.leafNear, 0.46), mixs(base, lit, 0.1), mixs(base, lit, 0.72));
}

/** Body and light for one plant of a group in a lit city: `u` 0 a deep teal … 1 olive. Spread it over a bed so that it
 * reads as many plants. Pass the result to paintCrown. */
export function planting(R: Rig, u: number) {
  const k = R.c, cool = mixs(k.leafTealLit, k.leafTeal, 0.42);
  return { base: mixs(cool, mixs(k.plant, k.leafTealLit, 0.15), u), lit: mixs(mixs(k.leafTealLit, k.plantLit, 0.4), k.plantLit, u) };
}
/** Places for a row of plants across -r..r, about `pitch` apart: bunched here and open there, never evenly spaced. */
export function planted(rnd: Rnd, r: number, pitch: number): number[] {
  const at: number[] = [];
  if (!(pitch > 0)) return at;
  for (let x = -r + pitch * 0.4 * rnd(); x < r && at.length < 400;) {
    at.push(x);
    x += pitch * (rnd() < 0.2 ? 1.3 + 0.9 * rnd() : 0.34 + 0.62 * rnd());
  }
  // The outer ones last, so a bank steps down at both ends.
  return at.sort((a, b) => Math.abs(a) - Math.abs(b));
}

// ------------------------------------------------------------------------------------------------------------
// Water
// ------------------------------------------------------------------------------------------------------------
/** One flat stroke of light on water: long, thin, drawn to a point at both ends. */
function dash(p: Path2D, rnd: Rnd, x: number, y: number, len: number, t: number) {
  const a = 0.1 * rnd();
  p.moveTo(x - len / 2, y);
  p.quadraticCurveTo(x - len * 0.27, y - t * 0.55, x - len * a, y - t * 0.5);
  p.quadraticCurveTo(x + len * 0.3, y - t * 0.42, x + len / 2, y + t * 0.04);
  p.quadraticCurveTo(x + len * 0.2, y + t * 0.52, x - len * a, y + t * 0.42);
  p.quadraticCurveTo(x - len * 0.32, y + t * 0.36, x - len / 2, y);
  p.closePath();
}
export interface LakeOptions {
  seed?: number;
  /** Where the sun stands along the horizon, 0..1. null: open shade, no path of light. */
  sun?: number | null;
  base?: string; lit?: string;
  /** 0..1, how strong the path of light is. */
  glare?: number;
  /** Half the width of that path at the horizon, in drawing units. */
  path?: number;
}
/**
 * Still water (0..w, 0..h), its horizon along the top edge. It takes the colour of the low sky far off and its own,
 * deeper and cooler, near us. The sun lays a solid column at the horizon that breaks into rows of dashes on the way here,
 * inside a wider band of warm ones. A few long tapered streaks cross the near water. The rest is left calm. Return its
 * result from the painter and the path glitters once the stage is stirred (Stage.stir).
 */
export function paintLake(c: C2, w: number, h: number, R: Rig, o: LakeOptions = {}): { path?: SunPath } {
  const k = R.c, rnd = mulberry32(o.seed ?? 24), base = o.base ?? k.water, glow = k.skyLow, lit = o.lit ?? mixs(k.lampLight, glow, 0.5);
  const shine = o.sun !== null, sun = (o.sun ?? 0.8) * w, glare = clamp(o.glare ?? 1), m = Math.min(w, h * 3), W = o.path ?? m * 0.036;
  const far = mixs(base, mixs(k.haze, k.hill, 0.35), 0.72), mid = mixs(base, mixs(k.skyMid, k.hill, 0.4), 0.5), near = mixs(base, k.skyTop, 0.34);
  c.save(); c.beginPath(); c.rect(0, 0, w, h); c.clip();
  c.fillStyle = lgrad(c, 0, 0, 0, h, [[0, far], [0.12, mixs(far, mid, 0.4)], [0.36, mid], [0.72, mixs(mid, near, 0.7)], [1, near]]);
  c.fillRect(0, 0, w, h);
  if (shine) {
    c.save(); c.translate(sun, 0); c.scale(1, (h * 0.84) / (W * 9));
    c.fillStyle = rgrad(c, 0, 0, W * 9, [[0, css(glow, 0.8 * glare)], [0.24, css(glow, 0.5 * glare)], [0.6, css(k.haze, 0.2 * glare)], [1, css(k.haze, 0)]]);
    c.fillRect(-W * 9, 0, W * 18, W * 9); c.restore();
  }
  // Calm reaches: wide, faint, and mostly far off.
  for (let i = 0; i < 9; i++) {
    const v = 0.05 + 0.85 * ((i + rnd()) / 9) ** 1.5, p = new Path2D();
    dash(p, rnd, w * rnd(), h * v, w * (0.4 + 0.5 * rnd()), h * (0.012 + 0.03 * v));
    c.fillStyle = css(i % 2 ? mixs(mid, far, 0.5) : near, 0.12 + 0.1 * rnd()); c.fill(p);
  }
  // Fine lines that follow the surface away from us, closer together with distance.
  for (const [col, alpha, count] of [[mixs(near, base, 0.6), 0.3, 120], [mixs(far, k.haze, 0.3), 0.24, 70]] as const) {
    for (let part = 0; part < 3; part++) {
      const p = new Path2D();
      for (let i = 0; i < count; i++) {
        const v = rnd() ** 1.7;
        dash(p, rnd, w * rnd(), h * v, m * (0.012 + 0.075 * v) * (0.3 + 1.4 * rnd() ** 2), h * (0.0014 + 0.0044 * v));
      }
      c.fillStyle = css(col, alpha * (0.4 + 0.3 * part)); c.fill(p);
    }
  }
  // Long streaks of sky across the near water, gathered toward the light.
  for (let i = 0; i < 18; i++) {
    const v = 0.24 + 0.74 * rnd(), p = new Path2D(), x = shine && i % 3 ? sun + (rnd() + rnd() - 1) * m * 0.42 : w * rnd(), l = m * (0.05 + 0.2 * rnd() ** 1.6) * (0.5 + v);
    dash(p, rnd, x, h * v, l, h * (0.004 + 0.007 * v));
    if (rnd() < 0.5) dash(p, rnd, x + l * (rnd() - 0.5) * 0.7, h * (v + 0.008 + 0.006 * v), l * (0.3 + 0.3 * rnd()), h * (0.003 + 0.004 * v));
    c.fillStyle = css(mixs(far, shine ? glow : k.haze, 0.4), (0.3 + 0.4 * rnd()) * (shine ? 1 : 0.6)); c.fill(p);
  }
  if (shine && glare > 0) {
    const hot = mixs(lit, k.lampLight, 0.55), warm = mixs(glow, lit, 0.2);
    // The warm band around the column.
    for (let i = 0; i < 190; i++) {
      const v = (i / 190) ** 1.45, p = new Path2D(), spread = W * (1.6 + 2.6 * v) * (rnd() + rnd() - 1);
      dash(p, rnd, sun + spread, h * v * 0.94, W * (0.4 + 1.3 * v) * (0.4 + 1.1 * rnd()), h * (0.003 + 0.011 * v));
      c.fillStyle = css(warm, glare * (0.3 + 0.5 * rnd()) * (1 - v) ** 0.55); c.fill(p);
    }
    // The column. Its rows overlap at the horizon, so it is whole there with ragged sides, and part on the way here.
    for (let y = 0, i = 0; y < h * 0.86; i++) {
      const v = y / h, t = h * (0.0046 + 0.014 * v), p = new Path2D(), l = W * (2.5 - 1.5 * v) * (0.72 + 0.5 * rnd());
      dash(p, rnd, sun + W * (0.3 + 0.8 * v) * (rnd() - 0.5), y + t * 0.5, l, t);
      if (rnd() < 0.4 + v) dash(p, rnd, sun + W * (rnd() < 0.5 ? -1 : 1) * (0.7 + 0.8 * rnd() + v), y + t * rnd(), l * (0.2 + 0.36 * rnd()), t * 0.7);
      c.fillStyle = css(mixs(hot, lit, clamp(v * 1.3)), glare * (1 - v) ** 0.42); c.fill(p);
      y += t * (0.26 + 1.5 * v + 0.5 * rnd() * v);
    }
  }
  c.restore();
  return shine && glare > 0 ? { path: { x: sun, y: 0, r: W, h: h * 0.86 } } : {};
}
/**
 * What stands on the far side of still water, seen in it: `art` (w by h above the waterline, its foot at the origin) upside
 * down in one flat deep tone, drawn out, its edges broken by the ripples into level strokes that widen toward us. `tall`: how much of h the art really fills. The
 * image is gone by there, so its tips never end as loose specks.
 */
function mirror(c: C2, rnd: Rnd, art: CanvasImageSource & { width: number; height: number }, w: number, depth: number, tone: string, sky: string, alpha: number, tall: number) {
  sheetOver(c, -w * 0.54, 0, w * 1.08, depth, (g, s) => {
    const rows = Math.max(1, Math.ceil(depth * s)), foot = art.height;
    // Bands of a few texels, each shifted as a whole: a row of its own for every texel turns into static.
    for (let y = 0; y < rows;) {
      const v = y / rows, band = Math.max(1, Math.round((0.7 + 2.6 * v) * (0.7 + 0.7 * rnd()) * Math.max(1, s))), sy = foot * (1 - Math.min(1, (y + band) / rows)), sh = Math.max(1, (foot * band) / rows);
      const dx = (rnd() - 0.5) * w * 0.026 * v ** 0.8;
      g.drawImage(art, 0, Math.max(0, sy), art.width, sh, -w / 2 + dx, y / s, w, band / s + 0.5 / s);
      y += band;
    }
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = lgrad(g, 0, 0, 0, depth, [[0, css(tone, alpha)], [0.5 * tall, css(tone, alpha * 0.84)], [tall * 0.86, css(tone, alpha * 0.4)], [tall, css(tone, 0)], [1, css(tone, 0)]]);
    g.fillRect(-w, 0, 2 * w, depth);
    // The sky shows again between the ripples.
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 26; i++) {
      const v = 0.12 + 0.88 * rnd() ** 0.8, p = new Path2D();
      dash(p, rnd, w * (rnd() - 0.5), depth * v, w * (0.05 + 0.24 * rnd()), Math.max(0.8 / s, depth * (0.006 + 0.016 * v)));
      g.fillStyle = `rgba(0,0,0,${(0.3 + 0.5 * v).toFixed(3)})`; g.fill(p);
    }
    g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 9; i++) {
      const v = 0.06 + 0.5 * rnd(), p = new Path2D();
      dash(p, rnd, w * (rnd() - 0.5) * 0.8, depth * v, w * (0.04 + 0.16 * rnd()), Math.max(0.7 / s, depth * 0.007));
      g.fillStyle = css(sky, 0.22 + 0.2 * rnd()); g.fill(p);
    }
  });
}
export interface IslandOptions {
  seed?: number; base?: string; lit?: string;
  /** Length of the reflection as a share of h. 0 leaves it out. */
  reflection?: number;
  light?: Pt;
  /** Which end is the high one: 1 right, −1 left. */
  crest?: 1 | -1;
}
/**
 * A wooded island about (0, 0) on the waterline, w long and up to h high: a long low tail, woods rising to one end, a
 * cliff of big slabs there, a spit with a tree or two, a pale line of shore, and all of it again in the water.
 */
export function paintIsland(c: C2, w: number, h: number, R: Rig, o: IslandOptions = {}) {
  if (!(w > 0 && h > 0)) return;
  const seed = o.seed ?? 28, k = R.c, rnd = mulberry32(seed), base = o.base ?? k.leafMid, lit = o.lit ?? k.leafMoon;
  // Moving the light should neither turn the island round nor move its trees.
  const side = (o.light?.[0] ?? R.L[0]) < 0 ? -1 : 1, crest = o.crest ?? (hash(seed, 42) < 0.5 ? -1 : 1), reach = clamp(o.reflection ?? 0.72, 0, 1.4);
  const deep = mixs(base, k.leafNear, 0.46), rock = mixs(k.hill, base, 0.24), sand = mixs(mixs(base, lit, 0.46), k.hill, 0.2);
  // Along the island: 0 at the end of the tail, 1 at the tip of the spit.
  const X = (v: number) => (crest > 0 ? v : 1 - v) * w, peak = 0.62 + 0.12 * rnd(), end = 0.87 + 0.03 * rnd(), H = h * (0.5 + 0.1 * rnd()), f1 = rnd() * TAU, f2 = rnd() * TAU;
  const rise = (v: number) => {
    if (v <= 0.03 || v >= end) return 0;
    const a = v < peak ? Math.sin((Math.PI / 2) * ((v - 0.03) / (peak - 0.03))) ** 1.15 : Math.cos((Math.PI / 2) * ((v - peak) / (end - peak))) ** 0.36;
    return H * a * (0.9 + 0.07 * Math.sin(v * 13 + f1) + 0.045 * Math.sin(v * 29 + f2));
  };
  const n = clamp(Math.ceil(w / 5), 48, 320), path: Pt[] = [];
  for (let i = 0; i <= n; i++) path.push([(i / n) * w, h - rise(crest > 0 ? i / n : 1 - i / n)]);
  const cv = document.createElement('canvas'), at = CanvasRenderingContext2D.prototype.getTransform.call(c), s = Math.min(3, Math.max(0.5, Math.hypot(at.a, at.b)));
  cv.width = Math.max(2, Math.ceil(w * s)); cv.height = Math.max(2, Math.ceil(h * s));
  const g = cv.getContext('2d', { willReadFrequently: true })!;
  g.scale(cv.width / w, cv.height / h);
  const tree = clamp(h * 0.19, 2, w * 0.07), firs = new Path2D(), stand = (v: number, foot: number, t: number) => firMark(firs, rnd, X(v), foot, t, t * (0.38 + 0.1 * rnd()));
  // The spit, with a tree or two.
  g.save(); g.translate(0, h);
  const low = h * (0.06 + 0.03 * rnd()), spit = new Path2D();
  spit.moveTo(X(end - 0.1), 2); spit.quadraticCurveTo(X(end - 0.02), -low * 2.1, X(end + 0.04), -low * 1.2); spit.quadraticCurveTo(X(0.965), -low * 0.9, X(0.998), 0); spit.lineTo(X(0.998), 2); spit.closePath();
  g.fillStyle = lgrad(g, 0, -low * 1.6, 0, 0, [[0, side === crest ? sand : mixs(sand, deep, 0.4)], [1, mixs(rock, deep, 0.4)]]); g.fill(spit);
  g.restore();
  for (let i = 0; i < 2; i++) stand(end + 0.016 + 0.036 * i + 0.014 * rnd(), h - low * 0.8, h * (i ? 0.17 : 0.28) * (0.8 + 0.4 * rnd()));
  g.fillStyle = mixs(base, deep, 0.7); g.fill(firs);
  // The land, and what grows on it. Rocks and trees share one order, from the back to the shore.
  g.fillStyle = lgrad(g, 0, h - H, 0, h, [[0, mixs(base, deep, 0.56)], [1, mixs(base, deep, 0.4)]]); g.fill(polyPath([...path, [w, h], [0, h]]));
  const stone = { base: rock, lit: mixs(lit, k.hillLit, 0.4), deep: mixs(rock, k.leafNear, 0.62) };
  const cw = Math.min(w * 0.16, H * 1.1), rocks: Outcrop[] = [{ x: X(end - 0.075) - crest * cw * 0.1, y: h * 0.999, w: cw, h: rise(end - 0.075) * 0.96, step: cw * 0.52, ...stone }];
  if (w > h * 2.4) { const v = 0.3 + 0.2 * rnd(), rw = Math.min(w * 0.17, h * 0.9); rocks.push({ x: X(v), y: h, w: rw, h: Math.min(rise(v) * 0.6, h * 0.2), step: rw * 0.34, ...stone }); }
  woods(g, rnd, path, w, h, tree, side > 0 ? w * 4 : -w * 3, base, lit, deep, mixs(base, deep, 0.5), rocks, (x) => 0.04 + 0.7 * clamp(side > 0 ? x / w : 1 - x / w) ** 1.4);
  // A pale line where the land meets the water.
  if (reach > 0) mirror(c, rnd, cv, w, h * reach, mixs(mixs(k.water, k.leafNear, 0.5), base, 0.26), mixs(k.water, k.haze, 0.46), 0.84, clamp((H + tree * 1.1) / h, 0.3, 1));
  c.drawImage(cv, -w / 2, -h, w, h);
  cv.width = cv.height = 1;
  c.save(); c.translate(-w / 2, 0);
  const shore = new Path2D(), t = clamp(h * 0.016, 0.6, 5);
  for (let v = 0.004; v < 0.97;) { const l = 0.07 + 0.16 * rnd(), a = Math.min(1.004, v + l); dash(shore, rnd, X((v + a) / 2), t * (0.1 + 0.5 * rnd()), (a - v) * w * 1.16, t * (1.1 + 0.9 * rnd())); v = a - 0.02; }
  c.fillStyle = css(mixs(mixs(k.haze, sand, 0.4), k.waterLit, 0.2), 0.8); c.fill(shore);
  c.restore();
}
