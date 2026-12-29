// Open country and sky, painted once in Canvas2D: clouds, mountains, conifers, crowns of leaves, wooded islands and
// the water between them. Every shape is built the way the references build it (05, 07, 08): a silhouette of rounded
// lobes of very unequal size, one flat body tone with a slow gradient in it, and the light as a second shape that shows
// only on the side toward the sun. Detail gathers there and at the skyline. The rest stays quiet.
import { clamp, hash, lerp, mulberry32, smootherstep, TAU } from '../engine/util';
import { paintScale, polyPath, type Pt } from './art';
import { css, litBy, mixs, vivid } from './color';
import type { C2 } from './finish';
import type { Rig } from './light';
import { GroundLine, lgrad, rgrad } from './props';
import { densityOf, Stamps, type Mark } from './stamps';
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
    const H = k * h, r0 = H * (0.34 + 0.07 * rnd()), lead = rnd() < 0.5 ? -1 : 1;
    add(u * w, r0 - H, r0);
    // The head is a cluster, never one disc: a billow almost as large leans on it and a smaller one sits lower on its
    // other side, each with another on its shoulder.
    for (const s of [lead, -lead]) {
      const n = r0 * (s === lead ? 0.68 + 0.16 * rnd() : 0.46 + 0.2 * rnd()), x = u * w + s * r0 * (0.74 + 0.24 * rnd()), y = r0 - H + r0 * (s === lead ? 0.12 + 0.3 * rnd() : 0.4 + 0.4 * rnd()), a = -Math.PI / 2 + s * (0.3 + 0.7 * rnd()), q = n * (0.4 + 0.24 * rnd());
      add(x, y, n);
      add(x + Math.cos(a) * n * 0.8, y + Math.sin(a) * n * 0.8, q);
    }
    // Two or three more break its crown.
    for (let i = 0, m = 2 + Math.floor(2 * rnd()), a0 = -Math.PI / 2 - 0.9 * lead; i < m; i++) {
      const a = a0 + lead * (0.62 * i + 0.3 * rnd()), q = r0 * (0.26 + 0.2 * rnd()), d = r0 - q * (0.62 + 0.3 * rnd());
      add(u * w + Math.cos(a) * d, r0 - H + Math.sin(a) * d, q);
    }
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
  // Nothing hangs over: under a billow that stands furthest out the side goes on down in smaller ones, each a little
  // further out, or the mass below it would end in a straight wall.
  for (const s of [-1, 1]) {
    let edge = -Infinity;
    for (let y = -h; y < -h * 0.03;) {
      const q = h * (0.045 + 0.06 * rnd());
      let here = -Infinity;
      for (const p of out) { const d = p.r * p.r - (p.y - y) ** 2; if (d > 0) here = Math.max(here, s * p.x + Math.sqrt(d)); }
      if (here >= edge) edge = here;
      else if (edge - here > q * 0.3) { const x = edge - q * (0.62 - 0.5 * rnd()); add(s * x, Math.min(y, -0.2 * q), q); edge = Math.max(edge, x + q * 0.9); }
      y += q * (0.7 + 0.7 * rnd());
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
  // Inside the mass a few billows stand in front of the others, and the light finds their heads too.
  const inner = new Path2D(), arc = 0.74 + 0.16 * rnd(), out = Math.hypot(Math.cos(arc) + 0.5, Math.sin(arc)), turned = Math.atan2(Math.sin(arc), Math.cos(arc) + 0.5), up = lerp(a, L[0] < 0 ? -Math.PI + 0.7 : -0.7, 0.8), ux = Math.cos(up), uy = Math.sin(up), kept: Puff[] = [];
  for (const p of ps) {
    if (p.r < big * 0.24 || p.r > big * 0.8 || kept.length > 3) continue;
    const x = p.x + ux * p.r * 1.25, y = p.y + uy * p.r * 1.25;
    if (!shade.some((q) => Math.hypot(q.x - x, q.y - y) < q.r * 0.84) || kept.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < (q.r + p.r) * 1.1)) continue;
    kept.push(p);
    inner.moveTo(p.x + p.r * Math.cos(up - arc), p.y + p.r * Math.sin(up - arc));
    inner.arc(p.x, p.y, p.r, up - arc, up + arc);
    inner.arc(p.x - ux * p.r * 0.5, p.y - uy * p.r * 0.5, p.r * out, up + turned, up - turned, true);
    inner.closePath();
  }
  g.fillStyle = lgrad(g, 0, -h, 0, -h * 0.1, [[0, css(lit, 0.6)], [1, css(lit, 0.3)]]);
  g.fill(inner);  g.fillStyle = lgrad(g, 0, -h, 0, -h * 0.1, [[0, css(lit, 0.72)], [1, css(lit, 0.2)]]);
  g.fill(inner);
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
    // At night its mass has to stand off the sky by itself: with only its rim lit it is a line drawing.
    body: mixs(mixs(base, k.skyMid, 0.16 + 0.1 * night), lit, 0.32 * night),
    low: mixs(base, mixs(k.skyMid, k.skyLow, 0.4), 0.52),
    far: (col: string) => mixs(col, mixs(k.skyMid, k.skyLow, 0.32), 0.42),
  };
}
const crescent = (edge = 0.3) => edge < 0 ? lerp(0.44, 1, clamp(-edge)) : lerp(0.44, 0.13, clamp(edge));
export interface CloudOptions { seed?: number; base?: string; lit?: string; light?: Pt; streak?: boolean; edge?: number }
/**
 * A cloud by itself in the box (0..w, 0..h) (07, 08): a high head off the middle with its shoulders, billows running
 * out along a flat base, a fainter heap standing behind it, and a streak or two across the foot. The sun side of the
 * outer billows is lit. `edge` 0..1 narrows that light to a sliver; toward −1 the whole heap is lit and the shade keeps
 * to its foot, as when the sun is down behind you. `streak` gives one of the thin level clouds that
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
  const foot = h * 0.9, H = foot * 0.97, turn = crescent(o.edge);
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
  const foot = h * 0.92, H = foot * 0.97, turn = Math.min(crescent(o.edge), 0.9 * crescent(o.edge) - 0.02);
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
  const n = t < 11 ? 2 : t < 24 ? 4 : t < 60 ? 5 : 6, top = foot - t, lean = (rnd() - 0.5) * w * 0.1;
  const right: Pt[] = [], left: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const u = (i + 1) / n, y = top + t * (0.12 + 0.86 * u ** 0.92), half = (w / 2) * (0.24 + 0.76 * u ** 0.86);
    for (const [side, out] of [[1, right], [-1, left]] as const) {
      const reach = half * (0.8 + 0.36 * rnd()), drop = (t / n) * (0.08 + 0.2 * rnd());
      out.push([x + lean * (1 - u) + side * reach, y + drop], [x + lean * (1 - u) + side * reach * (0.42 + 0.14 * rnd()), y - (t / n) * 0.05]);
    }
  }
  p.moveTo(x + lean, top);
  // A bough sweeps out and down from the trunk. Its end is round, not cut to a point.
  const round = t < 14 ? 0 : 0.3;
  let [px, py] = [x + lean, top];
  for (let i = 0; i < right.length; i += 2) {
    const [ex, ey] = right[i]!, [nx, ny] = right[i + 1]!;
    if (round) { const qx = lerp(ex, px, round * 0.5), qy = lerp(ey, py, round); p.quadraticCurveTo(lerp(px, ex, 0.4), lerp(py, ey, 0.66), qx, qy); p.quadraticCurveTo(ex, ey, lerp(ex, nx, round), lerp(ey, ny, round) + (t / n) * 0.04); } else p.lineTo(ex, ey);
    p.lineTo(nx, ny); px = nx; py = ny;
  }
  p.lineTo(x, foot);
  for (let i = left.length - 1; i >= 0; i -= 2) {
    const [nx, ny] = left[i]!, [ex, ey] = left[i - 1]!, [ix, iy] = i > 1 ? left[i - 2]! : [x + lean, top];
    p.lineTo(nx, ny);
    if (round) { p.lineTo(lerp(ex, nx, round), lerp(ey, ny, round) + (t / n) * 0.04); const qx = lerp(ex, ix, round * 0.5), qy = lerp(ey, iy, round); p.quadraticCurveTo(ex, ey, qx, qy); p.quadraticCurveTo(lerp(ix, ex, 0.4), lerp(iy, ey, 0.66), ix, iy); } else p.lineTo(ex, ey);
  }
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
interface Outcrop { x: number; y: number; w: number; h: number; step: number; base: string; lit: string; deep: string; /** Which end stands free: 1 right, -1 left. */ face?: 1 | -1 }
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
/** What a wood is painted in. `lits`: what the sun turns its crowns to. `air`: what the foot of the slope fades into. */
interface WoodTones { base: string; deep: string; air: string; lits: readonly string[] }
/** The trees a picture's woods are made of, each painted when it is first asked for. Woods of the same tones and tree size
 * that share one share its trees. */
export class Grove {
  readonly stamps: Stamps;
  private readonly made = new Map<string, number>();
  constructor(density: number, readonly seed: number) { this.stamps = new Stamps(density); }
  /** Stamp `n` of a kind, `size` wide (a fir: high). Its shape is its own, whatever light is on it. */
  tree(fir: boolean, n: number, size: number, T: TreeTones): number {
    const key = `${fir ? 'f' : 'l'}${n} ${size.toFixed(2)} ${T.body}${T.shade}${T.lit}${T.k}${T.k > 0.3 ? T.s : ''}`, had = this.made.get(key);
    if (had !== undefined) return had;
    const { stamps } = this, rnd = mulberry32(this.seed + n * 77 + (fir ? 5 : 0)), tall = fir ? size : size * (1.16 + 0.44 * rnd()), px = (tall * stamps.density) / paintScale();
    const i = fir ? stamps.add(size * 0.72, tall * 1.04, size * 0.36, tall * 1.02, (g) => woodFir(g, rnd, tall, T, px)) : stamps.add(size * 1.2, tall * 1.12, size * 0.6, tall * 1.06, (g) => broadleaf(g, rnd, size, tall, T, px));
    this.made.set(key, i);
    return i;
  }
  /** Bush `n` of the size `w` by `h`, or spruce `n`, `h` high. */
  near(kind: 'bush' | 'spruce', n: number, w: number, h: number, T: TreeTones): number {
    const key = `${kind}${n} ${w} ${h} ${T.body}${T.shade}${T.lit}${T.k}${T.s}`, had = this.made.get(key);
    if (had !== undefined) return had;
    const rnd = mulberry32(this.seed + n * 131 + h), i = kind === 'bush'
      ? this.stamps.add(w * 1.16, h * 1.3, w * 0.58, h * 1.16, (g) => bush(g, rnd, w, h, T))
      : this.stamps.add(w * 1.3, h * 1.04, w * 0.65, h * 1.02, (g) => spruce(g, rnd, 0, 0, h, w, T.s, T.body, T.shade, T.lit, T.k));
    this.made.set(key, i);
    return i;
  }
}
/** One tree of a wood: `body` over `shade`, and `lit` on the side the sun is on (`s`), `k` of it. */
interface TreeTones { shade: string; body: string; lit: string; s: number; k: number }
/** A broad-leaved tree standing on the origin, w by h: one ragged crown, its foot and its far side in the dark. In the
 * sun the whole crown turns to it, with a brighter edge on that side. `px`: how many texels high, which is how much is
 * worth drawing. */
function broadleaf(c: C2, rnd: Rnd, w: number, h: number, { shade, body, lit, s, k }: TreeTones, px: number) {
  const p = new Path2D(), own = rnd() < 0.5 ? -1 : 1, few = px < 15;
  const mass = (q: Path2D, x: number, y: number, rx: number, ry: number, n: number) => {
    if (few) { q.moveTo(x * w + rx * w, -y * h); q.ellipse(x * w, -y * h, rx * w, ry * h, 0, 0, TAU); } else leafy(q, rnd, x * w, -y * h, rx * w, ry * h, n);
  };
  // Heads of unequal height over a skirt as wide as they are: narrower below, a crown is a mushroom.
  mass(p, (0.02 + 0.1 * rnd()) * own, 0.7, 0.27 + 0.05 * rnd(), 0.28, 8);
  mass(p, -(0.19 + 0.05 * rnd()) * own, 0.42 + 0.14 * rnd(), 0.25, 0.25, 7);
  mass(p, (0.2 + 0.05 * rnd()) * own, 0.36 + 0.12 * rnd(), 0.26, 0.24, 7);
  mass(p, 0.05 * own, 0.18, 0.45, 0.2, 9);
  const crown = mixs(body, lit, 0.72 * k);
  c.fillStyle = lgrad(c, s * w * 0.12, -h, -s * w * 0.12, 0, [[0, crown], [0.4, mixs(crown, shade, 0.18)], [0.86, mixs(crown, shade, 0.8)], [1, shade]]);
  c.fill(p);
  if (px < 7) return;
  // Alone in its cell, so painting atop needs no clip.
  c.globalCompositeOperation = 'source-atop';
  if (!few) { const q = new Path2D(); mass(q, -s * 0.26, 0.4, 0.3, 0.26, 8); mass(q, s * 0.1, 0.2, 0.28, 0.15, 7); c.fillStyle = css(shade, 0.46); c.fill(q); }
  // The sun on its edge, or a breath of the sky on top of a dark one.
  const edge = k > 0.3 ? vivid(mixs(lit, '#FFFFFF', 0.1), 1.15) : lit, strong = k > 0.3 ? 0.85 * k : 0.5;
  c.fillStyle = lgrad(c, s * w * 0.1, -h, -s * w * 0.05, -h * 0.24, [[0, css(edge, strong)], [0.55, css(edge, 0.7 * strong)], [1, css(edge, 0)]]);
  c.fill(beyond(p, -(k > 0.3 ? s : 0.2 * s) * w * 0.12, h * (0.07 + 0.03 * rnd())), 'evenodd');
  if (k > 0.3 && !few) { const q = new Path2D(); mass(q, s * 0.12, 0.6, 0.13, 0.08, 6); mass(q, -s * 0.06, 0.82, 0.12, 0.07, 6); c.fillStyle = css(lit, 0.6 * k); c.fill(q); }
}
/**
 * A bush on a slope in a low sun (07), its foot on the origin: ragged heads of leaves, the light lying along their tops and
 * torn along its lower edge, single leaves of it below, brown shade underneath. Alone in its cell.
 */
function bush(c: C2, rnd: Rnd, w: number, h: number, { shade, body, lit, s, k }: TreeTones) {
  const n = clamp(Math.round((w / h) * 1.7), 2, 6), heads: Puff[] = [], p = new Path2D();
  for (let i = 0; i < n; i++) {
    const u = ((i + 0.5 + 0.5 * (rnd() - 0.5)) / n) * 2 - 1, r = h * (0.26 + 0.17 * rnd()) * (1 - 0.3 * u * u);
    heads.push({ x: u * (w * 0.5 - r * 0.7), y: -(h - r) * (0.72 + 0.28 * rnd()) * (1 - 0.34 * u * u), r });
  }
  for (const { x, y, r } of heads) leafy(p, rnd, x, y, r * 1.3, r, Math.round(9 + 4 * rnd()));
  for (let i = 0; i < n + 1; i++) leafy(p, rnd, ((i / n) * 2 - 1) * w * 0.38, -h * 0.2, w * 0.17, h * 0.3, 8);
  p.rect(-w * 0.45, -h * 0.24, w * 0.9, h * 0.38);
  p.moveTo(w * 0.36, -h * 0.36); p.ellipse(0, -h * 0.36, w * 0.36, h * 0.34, 0, 0, TAU);
  // The whole of it in the light first, then again a little lower in its own colour: what stays is the edge.
  c.fillStyle = k > 0.2 ? mixs(body, vivid(mixs(lit, '#FFFFFF', 0.16), 1.1), k) : mixs(body, lit, 0.3); c.fill(p);
  c.globalCompositeOperation = 'source-atop';
  c.translate(-s * h * 0.03, h * 0.05);
  c.fillStyle = lgrad(c, 0, -h, 0, h * 0.1, [[0, body], [0.36, mixs(body, shade, 0.3)], [0.8, shade], [1, shade]]);
  c.fill(p);
  c.translate(s * h * 0.03, -h * 0.05);
  const leaves = (q: Path2D, m: number, spread: number, top: number, low: number, size: number) => {
    for (let i = 0; i < m; i++) {
      const { x, y, r } = heads[Math.floor(rnd() * n)]!, a = x + r * spread * (2 * rnd() - 1), b = y + r * lerp(top, low, rnd()), l = r * size * (0.6 + 0.8 * rnd()), turn = (rnd() - 0.5) * 1.6;
      q.moveTo(a + Math.cos(turn) * l, b + Math.sin(turn) * l); q.ellipse(a, b, l, l * 0.56, turn, 0, TAU);
    }
  };
  // Heads further back are painted first, and each one's shade falls on the light of the one behind it.
  heads.sort((a, b) => a.y - b.y);
  for (const { x, y, r } of heads) {
    const under = new Path2D(), sun = new Path2D(), bite = new Path2D();
    leafy(under, rnd, x - s * r * 0.1, y + r * 0.34, r * 1.36, r, 11);
    c.fillStyle = css(mixs(body, shade, 0.55), 0.8); c.fill(under);
    leafy(sun, rnd, x + s * r * 0.12, y - r * 0.2, r * 1.16, r * 0.74, 12);
    c.fillStyle = lgrad(c, x + s * r * 0.6, y - r, x - s * r * 0.3, y + r * 0.6, [[0, mixs(body, lit, k)], [0.55, mixs(body, lit, 0.78 * k)], [1, mixs(body, lit, 0.42 * k)]]);
    c.fill(sun);
    for (let i = 0; i < 5; i++) { const u = (i + 0.2 + 0.6 * rnd()) / 5; leafy(bite, rnd, x + s * r * 0.12 + r * 1.2 * (2 * u - 1), y + r * (0.52 - 0.5 * (2 * u - 1) ** 2 + 0.24 * (rnd() - 0.5)), r * (0.16 + 0.16 * rnd()), r * (0.12 + 0.14 * rnd()), 6); }
    c.fillStyle = mixs(body, shade, 0.42); c.fill(bite);
  }
  const loose = new Path2D(), dim = new Path2D();
  leaves(loose, 5 + 2 * n, 1.1, 0.1, 0.9, 0.12); leaves(dim, 3 * n, 1.3, 0.7, 2, 0.15);
  c.fillStyle = css(mixs(body, lit, 0.7 * k), 0.8); c.fill(loose);
  c.fillStyle = css(body, 0.55); c.fill(dim);
}
/** Where a bank falls away in front of a view: `line(x)` is where its bushes begin, and the sun is on side `s`. */
export interface BankOptions { line: (x: number) => number; s: number; seed: number; bush: { shade: string; body: string; lit: string }; fir: { shade: string; body: string; lit: string }; rock: { base: string; lit: string } }
/**
 * The bank behind a hillside in a low sun (07), over 0..w by 0..h: bushes in rows with the light along their tops, spruces
 * in groups of unequal height among them, tall toward both ends so that the view stays open between, and violet rock
 * under those on the sun's side.
 */
export function paintBank(c: C2, w: number, h: number, R: Rig, { line, s, seed, bush: B, fir: F, rock }: BankOptions) {
  const rnd = mulberry32(seed), grove = new Grove(densityOf(c), seed), X = (u: number) => (s > 0 ? u : 1 - u) * w;
  // Everything that stands on the bank, by where its foot is.
  const all: { y: number; mark?: Mark; paint?: () => void }[] = [], put = (i: number, x: number, y: number) => all.push({ y, mark: { i, x, y } });
  const ground = new Path2D();
  ground.moveTo(0, h);
  for (let i = 0; i <= 60; i++) { const x = (i / 60) * w; ground.lineTo(x, line(x) + 16); }
  ground.lineTo(w, h); ground.closePath();
  c.fillStyle = B.shade; c.fill(ground);
  const WIDE = [66, 88, 116, 150], HIGH = [0.44, 0.56, 0.5, 0.62, 0.52, 0.42, 0.6, 0.48];
  const shrub = (x: number, y: number, k: number, most = 8) => {
    const n = Math.floor(rnd() * most), bw = WIDE[n % 4]!;
    put(grove.near('bush', n, bw, Math.round(bw * HIGH[n]!), { ...B, s, k }), x, y);
  };
  // Light and shade lie across the bank in broad patches.
  const [a, b] = [rnd() * TAU, rnd() * TAU], sun = (x: number, y: number) => 0.62 + 0.3 * Math.sin(x * 0.0082 + a + y * 0.006) + 0.24 * Math.sin(x * 0.021 - y * 0.017 + b);
  for (let row = 0; row < 7; row++)
    for (let x = -40 * rnd(); x < w + 40; x += 34 + 46 * rnd()) {
      const y = line(x) + 30 + row * 36 + 20 * rnd(), k = sun(x, y);
      if (y < h + 40) shrub(x, y, k > 0.52 ? 1 : k > 0.3 ? 0.62 : 0.3);
    }
  const TALL = [84, 104, 128, 158, 196, 240, 292], spruces = (u: number, n: number, spread: number, low: number, high: number, down: number) => {
    const lead = Math.floor(rnd() * n);
    for (let i = 0; i < n; i++) {
      const j = i === lead ? high : low + Math.floor((high - low) * rnd()), t = TALL[j]!, x = X(u + (spread * (i + 0.7 * (rnd() - 0.5))) / n - spread / 2);
      put(grove.near('spruce', j + 7 * (i % 2), Math.round(t * 0.45), t, { ...F, s, k: 0.95 }), x, line(x) + 34 + down * (0.5 + 0.7 * rnd()));
    }
  };
  spruces(0.03, 4, 0.08, 2, 5, 40); spruces(0.125, 4, 0.075, 1, 5, 150); spruces(0.225, 3, 0.05, 0, 3, 70); spruces(0.33, 2, 0.03, 1, 2, 90); spruces(0.45, 2, 0.026, 1, 3, 70);
  spruces(0.6, 2, 0.03, 0, 3, 60); spruces(0.75, 3, 0.05, 1, 4, 50); spruces(0.845, 5, 0.09, 2, 6, 40); spruces(0.95, 5, 0.1, 3, 6, 40); spruces(0.69, 2, 0.04, 1, 4, 130); spruces(0.9, 3, 0.1, 2, 5, 170);
  for (const [u, rw, rh, down] of [[0.86, 420, 214, 150], [0.985, 330, 262, 196]] as const) {
    const x = X(u), y = line(x) + down;
    all.push({ y: y - 60, paint: () => { c.save(); c.translate(x, y); paintRock(c, R, rw, rh, { seed: seed + rw, base: rock.base, lit: rock.lit, light: [s * 0.8, -0.6], round: 0.1 }); c.restore(); } });
  }
  all.sort((p, q) => p.y - q.y);
  let run: Mark[] = [];
  for (const g of all) { if (g.mark) run.push(g.mark); else { grove.stamps.put(c, run); run = []; g.paint!(); } }
  grove.stamps.put(c, run);
  grove.stamps.done();
}
/** A fir of a wood standing on the origin, `t` high: dark, turning to the sun along one side. */
function woodFir(c: C2, rnd: Rnd, t: number, { shade, body, lit, s, k }: TreeTones, px: number) {
  const p = new Path2D(), w = t * (0.4 + 0.13 * rnd()), foot = mixs(shade, body, 0.7);
  firMark(p, rnd, 0, 0, t, w);
  c.fillStyle = lgrad(c, 0, -t, 0, 0, [[0, shade], [0.7, mixs(shade, body, 0.4)], [1, foot]]);
  c.fill(p);
  if (k < 0.2 || px < 7) return;
  c.globalCompositeOperation = 'source-atop';
  c.fillStyle = lgrad(c, s * w * 0.5, 0, -s * w * 0.12, 0, [[0, css(lit, 0.8 * k)], [0.5, css(lit, 0.42 * k)], [1, css(lit, 0)]]);
  c.fillRect(-w, -t * 1.02, 2 * w, t * 1.1);
  if (px > 20) { c.fillStyle = css(vivid(mixs(lit, '#FFFFFF', 0.12), 1.15), 0.8 * k); c.fill(beyond(p, -s * w * 0.07, t * 0.016), 'evenodd'); }
}
/**
 * The woods on a hill (05, 07): one dark mass, tree behind tree down the slope, that the sun warms in broad patches where
 * the ground faces it and along its whole crest. Firs stand clear of each other on the skyline, and among the rest more
 * of them between those patches. `rocks` break through where they stand. Every tree is one of a few dozen (Stamps).
 * Each growth has draws of its own: a scene that turns from day to night keeps every tree where it was.
 */
function woods(c: C2, rnd: Rnd, path: readonly Pt[], w: number, h: number, tree: number, sun: number, { base, deep, air, lits }: WoodTones, rocks: readonly Outcrop[] = [], sunny: (x: number) => number = () => 0.3, shared?: Grove) {
  const draw = Math.floor(rnd() * 2 ** 30), grove = shared ?? new Grove(densityOf(c), draw), { stamps } = grove, px = tree * stamps.density, near = clamp((px - 10) / 24);
  // The skyline, looked up thousands of times.
  const step = Math.max(0.5, tree * 0.12), tops = Float32Array.from({ length: Math.ceil(w / step) + 2 }, (_, i) => heightAt(path, i * step));
  const top = (x: number) => tops[clamp(Math.round(x / step), 0, tops.length - 1)]!, span = tree * 2.4;
  // Patches several trees across, so neighbours share a tone. A tone for every tree is only noise from far away.
  const [a, b, d] = [rnd() * TAU, rnd() * TAU, rnd() * TAU], u = 1 / tree;
  const patch = (x: number, y: number) => 0.5 + 0.34 * Math.sin(x * u * 0.36 + a + 1.4 * Math.sin(y * u * 0.4 + b)) + 0.2 * Math.sin(x * u * 0.83 - y * u * 0.6 + d);
  const faces = (x: number, y: number) => {
    const s = clamp((sun - x) / (tree * 3), -1, 1), lie = sunny(x) + ((top(x + span) - top(x - span)) / (2 * span)) * s * 1.7;
    return clamp((lie - 0.16) * 1.3) * (0.2 + 0.8 * smootherstep(0.3, 0.8, patch(x, y)));
  };
  const bodies = [mixs(base, deep, 0.5), mixs(base, deep, 0.12), mixs(base, air, 0.4)].map((body, i) => ({ body, shade: mixs(body, deep, 0.74 - 0.16 * i) })), LIGHT = [0.12, 0.42, 0.72, 1];
  // Sizes and shapes: a few of each kind. A stamp is painted when the first tree asks for it.
  // As many shapes and tints as the wood can use: a small one of all different trees would be painted tree by tree.
  const many = (w * (h - path.reduce((s, p) => s + p[1], 0) / path.length)) / (0.19 * tree * tree), shapes = px < 13 ? 3 : px < 24 || many < 900 ? 4 : 6, sizes = (a: number, b: number) => Array.from({ length: shapes }, (_, i) => lerp(a, b, (i / (shapes - 1)) ** 1.15));
  const kinds = { leaf: sizes(0.38, 0.72), fir: sizes(0.52, 1.4) }, known: number[] = [];
  const stamp = (fir: boolean, n: number, tone: number, light: number, s: number, tint: number): number => (known[((((fir ? 1 : 0) * 8 + n) * 4 + tone) * 4 + light) * 4 + (light ? (s > 0 ? 2 : 0) + tint : 0)] ??= (() => {
    const { body, shade } = bodies[tone]!, lit = light ? vivid(litBy(body, lits[tint]!, 0.36 + 0.1 * light), 1.16) : mixs(body, air, 0.5);
    return grove.tree(fir, n, tree * (fir ? kinds.fir[n]! : kinds.leaf[n]!), { body, shade, lit, s, k: fir && !light ? 0 : LIGHT[light]! });
  })());
  type Growth = { i: number; x: number; y: number; rock?: Outcrop };
  const all: Growth[] = [];
  const grow = (x: number, y: number, v: number, fir: boolean, n: number, r: Rnd) => {
    // Smaller where the picture leaves no room above it.
    const k = fir ? kinds.fir : kinds.leaf;
    const need = (n: number) => tree * k[n]! * (fir ? 1.04 : 1.64) + 1;
    while (n > 0 && need(n) > y) n--;
    if (need(n) > y) return;
    const f = faces(x, y) * lerp(0.78, 0.74 + 0.52 * r(), near), light = f > 0.62 ? 3 : f > 0.36 ? 2 : f > 0.14 ? 1 : 0, tone = clamp(Math.round(2.3 * v - 0.35 + (0.5 + 0.5 * near) * (r() - 0.5)), 0, 2);
    all.push({ i: stamp(fir, n, tone, light, sun > x ? 1 : -1, light && near > 0.4 && many > 900 ? Math.floor(r() * lits.length) : 0), x, y });
  };
  const seed = () => mulberry32(Math.floor(rnd() * 2 ** 31));
  // Row behind row, from the crest down to the foot. Trees of a few units are far ones, and stand looser.
  const loose = clamp(14 / tree, 1, 2), cell = tree * 0.4 * loose, rows = Math.min(400, Math.ceil((h - Math.min(...path.map((p) => p[1]))) / cell) + 1);
  for (let j = 0; j < rows; j++)
    for (let x = -tree * 0.3 * rnd(); x < w + tree * 0.2; x += tree * loose * (0.28 + 0.4 * rnd())) {
      const crest = top(x), y = crest + tree * 0.34 + j * cell + cell * 0.9 * rnd(), own = seed();
      if (y > h + tree * 0.24 || crest > h - 1) continue;
      const v = clamp((y - crest) / Math.max(1, h - crest));
      const fir = own() < lerp(0.42, 0.12, smootherstep(0.4, 0.8, patch(x, y))) * (j ? 1 : 0.4);
      grow(x, y + (fir ? tree * 0.06 : 0), v, fir, Math.floor(shapes * (fir ? 0.7 : 1) * own()), own);
    }
  // Firs on the skyline: some in pairs, no two of a height, sky between most of them.
  for (let x = tree * 0.4 * rnd(); x < w;) {
    const own = seed(), y = top(x);
    if (y < h - tree * 0.3) grow(x, y + tree * 0.2, 0, true, Math.floor(shapes * own() ** 1.25), own);
    x += tree * (rnd() < 0.34 ? 0.2 + 0.16 * rnd() : 0.46 + 0.5 * rnd()) + (rnd() < 0.08 ? tree * (0.5 + 0.9 * rnd()) : 0);
  }
  for (const rock of rocks) {
    all.push({ i: -1, x: rock.x, y: rock.y, rock });
    // It comes out from under the trees: some stand along its top and against its landward side.
    const own = seed(), open = rock.face ?? 1;
    for (let u = -0.08; u < 0.94; u += (tree / rock.w) * (0.2 + 0.26 * own())) grow(rock.x + open * (u - 0.5) * rock.w, rock.y + 0.01 + tree * (0.06 + 0.2 * own()) - rock.h * 0.96 * crag(u), 0.4, own() < 0.24, Math.floor(0.7 * shapes * own()), own);
    for (let i = 0; i < 2; i++) grow(rock.x - open * (rock.w * 0.5 + tree * (0.1 + 0.3 * i)), rock.y + 0.01 * i, 0.7, false, Math.floor(0.7 * shapes * own()), own);
  }
  // Those on a rock's top come right after it, whatever their foot says.
  const order = new Map<Growth, number>();
  let under = -1;
  for (const g of all) { if (g.rock) under = g.y; order.set(g, under > g.y ? under : g.y); }
  all.sort((p, q) => order.get(p)! - order.get(q)!);
  c.save();
  c.beginPath(); c.rect(0, 0, w, h); c.clip();
  let run: Mark[] = [];
  for (const g of all) {
    if (!g.rock) { run.push(g); continue; }
    stamps.put(c, run); run = [];
    c.save(); c.translate(g.x, g.y); bluff(c, seed(), g.rock, sun > g.x ? 1 : -1); c.restore();
  }
  stamps.put(c, run);
  c.restore();
  if (!shared) stamps.done();
}
/** How high a rock stands along its width, 0 landward … 1 at its open end: out of the ground, then sheer down. */
const crag = (u: number) => u < 0.66 ? 0.46 + 0.54 * Math.sin((Math.PI / 2) * clamp((u + 0.14) / 0.8)) : Math.cos((Math.PI / 2) * clamp((u - 0.66) / 0.5)) ** 0.6;
/**
 * Bare rock at the water or among trees (07): one broad cliff about (0, 0), quiet and in the shade, that drops at its
 * open end. A few folds run down it the way that end falls. Only the end takes the sun, along its edge.
 */
function bluff(c: C2, rnd: Rnd, { w, h, step, base, lit, deep, face }: Outcrop, s: number) {
  const open = face ?? (rnd() < 0.5 ? 1 : -1), n = clamp(Math.round(w / step), 2, 6), sunny = open === s, X = (u: number) => open * w * (u - 0.5);
  const at = (u: number, v: number): Pt => [X(u), -h * v], outline: Pt[] = [[X(-0.14), h * 0.03]], count = 9 + n;
  for (let i = 0; i <= count; i++) { const u = lerp(-0.1, 1.13, i / count) + (i % count ? 0.05 * (rnd() - 0.5) : 0); outline.push(at(u, crag(u) * (0.93 + 0.09 * rnd()))); }
  outline.push([X(1.19), h * 0.03]);
  const mass = worn(outline, Math.min(step * 0.12, h * 0.05));
  c.fillStyle = lgrad(c, 0, -h, 0, 0, [[0, mixs(base, lit, 0.14)], [0.55, base], [1, mixs(base, deep, 0.42)]]);
  c.fill(mass);
  c.save(); onto(c, mass);
  // Each fold: a broad face in the shade that ends in a cleft, bent once on its way down.
  for (let i = 0; i < n; i++) {
    const u = (i + 0.3 + 0.5 * rnd()) / n, q = (0.3 + 0.3 * rnd()) / n, fall = 0.04 + 0.16 * u, t = crag(u), k = 0.35 + 0.25 * rnd(), foot = -0.05 + (rnd() < 0.5 ? 0.26 * rnd() : 0), bend = (rnd() - 0.4) * 0.05, away = open === s ? -1 : 1;
    c.fillStyle = lgrad(c, 0, -h * t, 0, 0, [[0, css(deep, 0.34)], [1, css(deep, 0.08)]]);
    c.fill(polyPath([at(u, 1.1), at(u + bend + fall * 0.4, t * k), at(u + fall, foot), at(u + fall + away * q * 0.7, foot), at(u + bend + fall * 0.4 + away * q * 1.2, t * k * 0.8), at(u + away * q * 0.8, 1.1)]));
    c.fillStyle = css(deep, 0.5);
    c.fill(polyPath([at(u - 0.012, 1.1), at(u + 0.014, 1.1), at(u + bend + fall * 0.4 + 0.008, t * k), at(u + fall, foot), at(u + bend + fall * 0.4 - 0.008, t * k)]));
    c.fillStyle = css(lit, 0.13);
    c.fill(polyPath([at(u, 1.1), at(u - away * q * 0.5, 1.1), at(u + bend + fall * 0.4 - away * q * 0.36, t * k), at(u + fall, foot), at(u + bend + fall * 0.4, t * k)]));
  }
  if (sunny) {
    const edge = [at(0.7, 1.12), at(0.8, 0.86), at(0.86, 0.62), at(0.94, 0.4), at(0.98, 0.16), at(1.07, -0.05), at(1.4, -0.05), at(1.4, 1.12)];
    c.fillStyle = lgrad(c, X(1.12), -h * 0.36, X(0.78), -h * 0.52, [[0, css(lit, 0.95)], [0.45, css(lit, 0.6)], [1, css(lit, 0.12)]]);
    c.fill(polyPath(edge));
  }
  c.fillStyle = css(vivid(mixs(lit, '#FFFFFF', 0.08), 1.15), sunny ? 0.72 : 0.3);
  c.fill(beyond(mass, -s * Math.min(w * 0.02, h * 0.04), h * 0.022), 'evenodd');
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
    woods(c, rnd, path, w, h, tree, sun, { base, deep, air, lits: [lit, mixs(lit, k.leafLit, 0.4)] }, cliffs);
  }
  c.restore();
}

// ------------------------------------------------------------------------------------------------------------
// Rock
// ------------------------------------------------------------------------------------------------------------
/** A polygon with worn corners: each starts `r` short of its vertex, or halfway along a side shorter than that. */
export const worn = (pts: readonly Pt[], r: number) => {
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
 * A boulder half sunk in open ground (04): a low dome of worn planes in one cool shade, with the light along its crest and
 * down the flank that faces it, a broad band with an uneven lower edge. Origin at bottom centre. `ground` drifts over its
 * foot.
 */
export function paintStone(c: C2, R: Rig, w: number, h: number, o: RockOptions & { ground?: string } = {}) {
  if (!(w > 0 && h > 0)) return;
  const k = R.c, rnd = mulberry32(o.seed ?? 1), base = o.base ?? k.rock, lit = o.lit ?? k.regolith, deep = mixs(base, k.leafNear, 0.5);
  const side = (o.light?.[0] ?? R.L[0]) < 0 ? -1 : 1, r = w / 2, P = (x: number, y: number): Pt => [side * x * r, -y * h];
  // The outline, from the shaded end to the bright one. Its crest leans to a side of its own.
  const n = 7 + Math.floor(3 * rnd()), top = -0.34 + 0.6 * rnd(), squat = 0.6 + 0.24 * rnd(), dome: [number, number][] = [[-1, -0.02]];
  for (let i = 1; i < n; i++) {
    const a = Math.PI * (1 - (i + 0.5 * (rnd() - 0.5)) / n), up = Math.sin(a) ** squat;
    dome.push([Math.cos(a) * (0.94 + 0.08 * rnd()) + top * 0.36 * up, up * (0.84 + 0.16 * rnd())]);
  }
  dome.push([1, -0.02]);
  const p = worn(dome.map(([x, y]) => P(x, y)), Math.min(w, h) * lerp(0.05, 0.18, clamp(o.round ?? 0.4)));
  c.fillStyle = lgrad(c, 0, -h, 0, 0, [[0, mixs(base, deep, 0.06)], [0.6, mixs(base, deep, 0.24)], [1, mixs(base, deep, 0.6)]]);
  c.fill(p);
  c.save(); onto(c, p);
  // A plane or two in the shade, turned a little toward the sky.
  for (let i = 0; i < (w > 22 ? 2 : w > 9 ? 1 : 0); i++) {
    const x = -0.66 + 0.62 * i + 0.24 * rnd(), y = 0.6 + 0.16 * rnd(), a = 0.2 + 0.16 * rnd(), b = 0.26 + 0.22 * rnd();
    c.fillStyle = css(mixs(base, lit, 0.26), 0.72);
    c.fill(polyPath([P(x - a * 0.5, y + 0.1), P(x + a * 0.4, y + 0.2), P(x + a, y - b * 0.3), P(x + a * 0.5, y - b), P(x - a * 0.1, y - b * 0.66), P(x - a * 0.8, y - b * 0.9)]));
  }
  // The flank that faces us, half lit, a wedge down from the crest between the shade and the light.
  if (w > 18) {
    const x = 0.02 + 0.2 * rnd(), b = 0.16 + 0.14 * rnd();
    c.fillStyle = lgrad(c, 0, -h * 0.8, 0, 0, [[0, mixs(base, lit, 0.4)], [0.7, mixs(base, lit, 0.22)], [1, css(mixs(base, lit, 0.16), 0.2)]]);
    c.fill(polyPath([P(x, 0.94), P(x + b * 1.6, 0.8), P(x + b * 2.4, 0.36), P(x + b * 1.9, 0), P(x + b * 0.4, 0), P(x - b * 0.4, 0.4)]));
  }
  // Where the crest begins to see the light.
  let peak = 0;
  for (let i = 1; i < dome.length; i++) if (dome[i]![1] > dome[peak]![1]) peak = i;
  const start = Math.max(1, peak - (rnd() < 0.5 ? 1 : 0)), crest = dome.slice(start, -1), under: [number, number][] = [];
  for (let i = crest.length - 1; i >= 0; i--) {
    const [x, y] = crest[i]!, u = crest.length > 1 ? i / (crest.length - 1) : 1, thick = (0.12 + 0.3 * u ** 0.8) * (0.66 + 0.7 * rnd());
    under.push([x - 0.1 - 0.16 * u * rnd(), y - thick * (0.5 + 0.5 * y)]);
    if (i && rnd() < 0.4) under.push([lerp(x, crest[i - 1]![0], 0.5) - 0.03, lerp(y, crest[i - 1]![1], 0.5) - thick * (0.44 + 0.2 * rnd())]);
  }
  const out = (q: [number, number]): Pt => P(q[0] * 1.06, q[1] * 1.06 + 0.02);
  c.fillStyle = lgrad(c, 0, -h, 0, 0, [[0, lit], [0.6, mixs(base, lit, 0.82)], [1, mixs(base, lit, 0.6)]]);
  c.fill(polyPath([...crest.map(out), [side * r * 1.1, -h * 0.02], P(0.86, 0.04), ...under.map(([x, y]) => P(x, y))]));
  // A second tone inside the light, where that flank turns down, and a chip out of it.
  if (w > 14) {
    c.fillStyle = css(mixs(base, lit, 0.5), 0.7);
    const [x, y] = crest[Math.min(crest.length - 1, 1 + Math.floor(crest.length * 0.5))]!;
    c.fill(polyPath([P(x - 0.02, y - 0.06), P(x + 0.16, y - 0.18), P(x + 0.1, y - 0.36), P(x - 0.06, y - 0.3), P(x - 0.12, y - 0.16)]));
  }
  // A thread of light along the rest of the top.
  c.strokeStyle = css(lit, 0.5); c.lineWidth = Math.max(0.7, h * 0.05);
  c.beginPath(); for (let i = Math.max(1, start - 2); i <= start; i++) { const [x, y] = P(...dome[i]!); if (i === Math.max(1, start - 2)) c.moveTo(x, y); else c.lineTo(x, y); }
  c.stroke();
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
/**
 * A boulder in the grass or at the water's edge, worn round (07): one low dome in a cool shade. The light starts thin on
 * its crest, is broadest on the shoulder that faces it and slims down that flank, beside a plane in half light, and a
 * paler plane or two turn toward the sky. Origin at bottom centre.
 */
export function paintBoulder(c: C2, R: Rig, w: number, h: number, o: Omit<RockOptions, 'round'> = {}) {
  if (!(w > 0 && h > 0)) return;
  // By day stone is grey. In a low light it takes the violet of the leaves' shade (07).
  const k = R.c, day = clamp((0.6 - R.night) / 0.5), rnd = mulberry32(o.seed ?? 17);
  const base = o.base ?? mixs(mixs(k.leafMid, k.leafNear, 0.3), mixs(k.rock, k.hill, 0.45), day);
  const lit = o.lit ?? mixs(mixs(k.leafTealLit, k.leafMoon, 0.35), mixs(k.regolith, k.hillLit, 0.4), day), half = mixs(base, lit, 0.36);
  const side = (o.light?.[0] ?? R.L[0]) < 0 ? -1 : 1, off = (v: number, by: number) => v * (1 + by * (rnd() - 0.5));
  // Its outline from the shaded foot (u 0) over the crest to the bright one (u 1), and the same line drawn in by a share d
  // toward the middle of its foot. It climbs gently out of the shade and drops steeply on the other side, a tall one steeply
  // on both, and none is quite even.
  const lean = off(0.12, 2.6), tall = clamp((h / w - 0.4) / 0.7), f1 = 6.28 * rnd(), f2 = 6.28 * rnd();
  const at = (u: number, d = 0): Pt => {
    const a = Math.PI * (1 - u), up = Math.max(0, Math.sin(a)), r = 1 + 0.03 * Math.sin(3 * a + f1) * up + 0.016 * Math.sin(5 * a + f2) * up;
    return [side * (Math.cos(a) + lean * up) * r * (1 - d) * w * 0.48, -(up ** lerp(lerp(1.12, 0.62, u), 1, tall)) * r * (1 - d) * h * 0.96];
  };
  const dome = worn([...Array.from({ length: 27 }, (_, i) => at(i / 26)), at(1, 0.14), at(0, 0.14)], w * 0.05);
  c.fillStyle = lgrad(c, 0, -h, 0, 0, [[0, mixs(base, lit, 0.08)], [0.4, base], [1, mixs(base, k.leafNear, 0.35)]]);
  c.fill(dome);
  c.save(); onto(c, dome);
  const plane = (col: string | CanvasGradient, pts: Pt[]) => { c.fillStyle = col; c.fill(polyPath(pts)); };
  // Where the light begins, its broadest place, and the corner where it turns down the flank.
  const from = off(0.28, 0.3), wide = off(0.65, 0.08), turn = wide + 0.08, along = (t: number) => lerp(from, wide, t);
  if (w > 24) plane(half, [at(from, -0.1), at(from + 0.02, 0.04), at(along(0.2), off(0.13, 0.4)), at(along(0.45), off(0.25, 0.3)), at(along(0.6), off(0.2, 0.2)), at(along(0.76), off(0.27, 0.2)), at(wide + 0.02, 0.17), at(wide, -0.2)]);
  if (w > 40) {
    // The flank in half light. A dark cleft runs between it and the light.
    plane(half, [at(wide - 0.01, 0.17), at(wide + 0.05, off(0.35, 0.12)), at(turn + 0.06, off(0.39, 0.12)), at(turn + 0.1, off(0.49, 0.1)), at(0.93, off(0.45, 0.12)), at(1, off(0.51, 0.1)), [side * w, 0], at(turn, -0.2)]);
    if (w > 70) plane(mixs(base, half, 0.2), [at(wide - 0.03, 0.17), at(turn - 0.02, 0.2), at(turn + 0.08, off(0.23, 0.1)), at(0.9, off(0.29, 0.2)), at(turn + 0.07, off(0.34, 0.1)), at(turn, 0.3)]);
  }
  plane(lgrad(c, 0, -h, 0, 0, [[0, lit], [0.5, mixs(base, lit, 0.94)], [1, mixs(base, lit, 0.76)]]), [
    at(from, -0.1), at(from, 0.012), at(along(0.3), off(0.035, 0.4)), at(along(0.56), off(0.075, 0.3)), at(along(0.68), off(0.06, 0.3)), at(wide - 0.03, off(0.17, 0.1)),
    at(turn, off(0.22, 0.12)), at(lerp(turn, 1, 0.4), off(0.16, 0.2)), at(lerp(turn, 1, 0.55), off(0.19, 0.2)), at(1, off(0.15, 0.3)), [side * w, 0], at(0.86, -0.4), at(turn, -0.4), at(0.5, -0.3)]);
  // On most, a long leaf of the light comes off the broad place, over the shade.
  if (w > 70 && rnd() < 0.75) {
    const tip = along(off(0.4, 0.8)), d = off(0.37, 0.24);
    plane(mixs(base, lit, 0.74), [at(tip, d), at(lerp(tip, wide, 0.42), d - 0.09), at(wide - 0.05, 0.16), at(turn - 0.02, 0.21), at(wide - 0.02, d - 0.05), at(lerp(tip, wide, 0.5), d + 0.05)]);
  }
  c.restore();
}

// ------------------------------------------------------------------------------------------------------------
// Trees up close
// ------------------------------------------------------------------------------------------------------------
/**
 * A spruce up close, its foot at (x, foot): a thin spike, then bough over bough, each a feather that sags out of the
 * stem and droops to a point with a smaller spray or two under it, a long one and a short one in turn (07). The two
 * sides are staggered and no bough repeats, so it never turns into a stack of triangles. `side` is where the light
 * comes from, 1 right or −1 left: there the backs of the boughs catch it. The other side stays one dark mass.
 */
function spruce(c: C2, rnd: Rnd, x: number, foot: number, t: number, w: number, side: number, base: string, deep: string, rim: string, glow: number) {
  const top = foot - t, stem = t * (0.035 + 0.025 * rnd()), cap = t * (0.05 + 0.03 * rnd()), lean = (rnd() - 0.5) * w * 0.08, n = clamp(5 + t / 30, 5, 20);
  const ax = (y: number) => x + (lean * (foot - y)) / t, reach = (y: number) => (w / 2) * (0.1 + 0.9 * clamp((y - top) / (t - stem)) ** 0.86);
  c.fillStyle = mixs(deep, '#000000', 0.12);
  c.fill(polyPath([[ax(foot - stem * 3) - w * 0.018, foot - stem * 3], [ax(foot - stem * 3) + w * 0.018, foot - stem * 3], [x + w * 0.036, foot], [x - w * 0.036, foot]]));
  const boughs: { y: number; s: number; r: number; d: number; q: number }[] = [];
  for (const s of [1, -1])
    for (let y = top + cap * (0.5 + 0.6 * rnd()), j = rnd() < 0.5 ? 0 : 1; ; j++) {
      const step = ((t - cap) / n) * (0.56 + 0.8 * ((y - top) / t)) * (0.84 + 0.32 * rnd()), d = step * 1.5;
      if (y + d * 0.5 > foot - stem * 0.6) break;
      boughs.push({ y, s, r: reach(y + d * 0.5) * (j % 2 ? 0.95 + 0.17 * rnd() : 0.72 + 0.2 * rnd()), d, q: rnd() });
      y += step;
    }
  // From the ground up, so each one hangs over the next below it.
  boughs.sort((a, b) => b.y - a.y);
  const lit = mixs(base, rim, 0.84 * glow), warm = mixs(base, rim, 0.4 * glow), dim = mixs(deep, base, 0.4), edge = mixs(deep, base, 0.85), half = mixs(dim, rim, 0.16), faint = mixs(dim, rim, 0.09);
  for (const { y, s, r, d, q } of boughs) {
    const cx = ax(y), X = (u: number) => cx + s * r * u, sun = s === side && glow > 0, y0 = y - d, H = d * (1.34 + 0.3 * q) + r * 0.12, Y = (v: number) => y0 + H * v, p = new Path2D();
    // Its back drops out of the stem, then flares out and lifts a little at the tip.
    const back: Pt[] = [[cx - s * w * 0.012, y0], [X(0.17), Y(0.5)], [X(0.62), Y(0.97)], [X(1), Y(0.96)]];
    p.moveTo(...back[0]!);
    p.bezierCurveTo(...back[1]!, ...back[2]!, ...back[3]!);
    // Under it hang smaller sprays, each a claw of the same curve, further in and lower than the last.
    let u = 1, v = 0.96;
    for (let i = 0, m = clamp(Math.round(r / (d * 0.62)), 1, 3); i < m; i++) {
      const nu = u - (0.24 + 0.08 * rnd()), nv = v - 0.02, tu = nu + 0.05 * rnd(), tv = v + 0.12 + 0.07 * rnd();
      p.quadraticCurveTo(X(lerp(u, nu, 0.5)), Y(v + 0.035), X(nu), Y(nv));
      p.quadraticCurveTo(X(nu - 0.03), Y(lerp(nv, tv, 0.7)), X(tu), Y(tv));
      u = tu; v = tv;
    }
    p.quadraticCurveTo(X(u * 0.5), Y(v + 0.04), cx - s * w * 0.012, Y(v - 0.04));
    p.closePath();
    c.fillStyle = lgrad(c, cx, 0, X(1), 0, sun ? [[0, deep], [0.4, dim], [1, base]] : [[0, deep], [0.6, dim], [1, edge]]);
    c.fill(p);
    // The light lies along that back, broad in the middle, and runs out at the tip: first half light, then the sun. On
    // the other side only the sky's.
    for (const [from, thick, tone] of sun ? [[0.14 + 0.14 * q, 0.4, half], [0.36 + 0.12 * q, 0.3, warm], [0.5 + 0.14 * q, 0.17 + 0.08 * q, lit]] as const : [[0.16 + 0.2 * q, 0.3, faint]] as const) {
      const at = (a: Pt, b: Pt): Pt => [lerp(a[0], b[0], from), lerp(a[1], b[1], from)];
      const [A, B, C, D] = back as [Pt, Pt, Pt, Pt], BC = at(B, C), c2 = at(C, D), m1 = at(BC, c2), start = at(at(at(A, B), BC), m1), l = new Path2D();
      l.moveTo(...start);
      l.bezierCurveTo(...m1, ...c2, ...D);
      l.bezierCurveTo(lerp(D[0], c2[0], 0.7), lerp(D[1], c2[1], 0.7) + d * thick * 0.7, m1[0], m1[1] + d * thick, start[0], start[1] + d * thick * 0.24);
      l.closePath();
      c.fillStyle = tone;
      c.fill(l);
    }
  }
  // The spike, lit down one side.
  const y1 = top + cap * 1.35, r1 = reach(y1) * 0.8, hx = ax(y1), tip = ax(top);
  const spike = (a: number, b: number, tone: string) => { c.fillStyle = tone; c.beginPath(); c.moveTo(tip, top); c.quadraticCurveTo(hx + a * 0.25, y1 - cap * 0.62, hx + a, y1); c.quadraticCurveTo(hx + (a + b) / 2, y1 - cap * 0.18, hx + b, y1 - cap * 0.05); c.quadraticCurveTo(hx + b * 0.25, y1 - cap * 0.62, tip, top); c.fill(); };
  spike(r1, -r1, dim);
  if (glow > 0) spike(side * r1, side * r1 * 0.2, lit);
}
export interface PineOptions {
  base: string; lit: string; seed?: number;
  /** How many, and their heights, from and to. One number is the tallest. */
  n?: number; hr?: number | readonly [number, number];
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
  const rnd = mulberry32(o.seed ?? 3), n = Math.max(1, Math.round(o.n ?? w / 46)), [h0, h1] = typeof o.hr === 'number' ? [o.hr * 0.45, o.hr] : o.hr ?? [h * 0.42, h * 0.94];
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
  // A crown a few texels wide needs no single leaves. Told by the size in the finished film, so a sketch of it has the same.
  const fine = clamp((r * densityOf(c)) / paintScale() / 24, 0.3, 1), few = (n: number) => Math.max(4, Math.round(n * fine));
  const n = Math.round((6 + Math.floor(3 * rnd())) * (0.5 + 0.5 * fine)), low = fine < 0.6 ? 3 : 4;
  for (let i = 0; i < n; i++) {
    const a = Math.PI * (1.06 + (0.88 * (i + 0.3 + 0.4 * rnd())) / n), q = (0.24 + 0.16 * rnd()) * (1.22 - 0.22 * fine);
    all.push({ x: Math.cos(a) * (0.98 - q), y: -0.34 + Math.sin(a) * (0.86 - q), q });
  }
  for (let i = 0; i < low; i++) { const q = (0.2 + 0.12 * rnd()) * (1.22 - 0.22 * fine); all.push({ x: ((2 * i) / (low - 1) - 1) * 0.66 + 0.16 * (rnd() - 0.5), y: -q * 0.72, q }); }
  c.save(); c.scale(r, r);
  // Where the light falls has draws of its own, so turning it leaves every leaf in place.
  const p = new Path2D(), mid = new Path2D(), sun = new Path2D(), glint = mulberry32(Math.floor(rnd() * 2 ** 31));
  for (const { x, y, q } of all) {
    leafy(p, rnd, x, y, q * 1.08, Math.min(q, -y + 0.04), few(9 + 9 * q));
    // How far this mass faces the light, from its place in the crown.
    const f = x * L[0] + (y + 0.5) * L[1] * 1.15 + 0.3 * (glint() - 0.5);
    leafy(mid, glint, x + L[0] * q * 0.3, y + L[1] * q * 0.32, q * 0.92, q * 0.86, few(11));
    if (f > 0.02) {
      const k = 0.44 + 0.46 * clamp(f * 1.4);
      leafy(sun, glint, x + L[0] * q * (1.12 - k * 0.72), y + L[1] * q * (1.1 - k * 0.7), q * k, q * k * 0.8, few(9));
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
/** Beds of crowns set down from a few painted ones, so that a hundred cost little more than a dozen. `crown` notes one with
 * its foot at (x, y), in the tones `planting` gives, and `set` puts down on `c` those noted since the last time, in that
 * order, from where its origin is now. Every bed of one painting can share a garden. */
export class Garden {
  private readonly stamps: Stamps;
  private readonly made = new Map<string, number>();
  private marks: Mark[] = [];
  constructor(density: number, private readonly R: Rig, private readonly light?: Pt) { this.stamps = new Stamps(density); }
  /** `tall` stretches it upward. */
  crown(x: number, y: number, r: number, seed: number, tone: { base: string; lit: string }, tall = 1) { this.plant(x, y, r, seed, tone, tall, 0); }
  /** A small tree: such a crown, `r` to a side, on a forked stem. */
  tree(x: number, y: number, r: number, seed: number, tone: { base: string; lit: string }) { this.plant(x, y, r, seed, tone, 1.4, 0.55); }
  private plant(x: number, y: number, r: number, seed: number, tone: { base: string; lit: string }, stretch: number, stem: number) {
    if (!(r > 0)) return;
    // The smaller they are, the fewer sizes and shapes tell them apart.
    const small = r < 20, step = small ? 1.4 : 1.17, size = step ** Math.round(Math.log(r) / Math.log(step)), n = Math.abs(Math.floor(seed)) % (small ? 3 : 7), key = `${size.toFixed(2)} ${n} ${stretch}${stem}${tone.base}${tone.lit}`;
    let i = this.made.get(key);
    if (i === undefined) {
      const tall = stretch * [1, 0.88, 1.12, 1.26, 0.95, 1.05, 1.18][n]!, foot = stem * size, lean = n % 2 ? 1 : -1;
      i = this.stamps.add(size * 2.3, size * 1.36 * tall + foot, size * 1.15, size * 1.26 * tall + foot, (g) => {
        g.fillStyle = this.R.c.leafNear;
        if (stem) g.fillRect(-0.07 * size, -foot - 0.3 * size, 0.14 * size, foot + 0.3 * size);
        g.save();
        g.translate(0, -foot); g.scale(1, tall);
        paintCrown(g, this.R, size, { seed: 31 + n * 7, ...tone, light: this.light });
        g.restore();
        if (!stem) return;
        g.strokeStyle = css(this.R.c.leafNear, 0.85); g.lineWidth = 0.085 * size; g.lineCap = 'round'; g.lineJoin = 'round';
        g.beginPath();
        g.moveTo(-0.32 * lean * size, -foot - 0.62 * size); g.lineTo(0, -foot - 0.12 * size); g.lineTo(0.27 * lean * size, -foot - 0.84 * size);
        g.moveTo(0, -foot * 0.7); g.lineTo(0.02 * lean * size, -foot - 1.1 * size);
        g.stroke();
      });
      this.made.set(key, i);
    }
    this.marks.push({ i, x, y });
  }
  set(c: C2) { this.stamps.put(c, this.marks); this.marks = []; }
  done() { this.stamps.done(); this.made.clear(); }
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
/** The low sun's disc and the middle of its path: pale yellow, a step from the gold round it. White would be another light. */
export const sunColor = (R: Rig) => vivid(mixs(mixs(R.c.sun, R.c.lampLight, 0.78), R.c.sunEdge, 0.08), 1.34);
export interface LakeOptions {
  seed?: number;
  /** Where the sun stands along the horizon, 0..1. null: open shade, no path of light. */
  sun?: number | null;
  base?: string; lit?: string;
  /** 0..1, how strong the path of light is. */
  glare?: number;
  /** Half the width of that path at the horizon, in drawing units. */
  path?: number;
  /** 0..1, how much of the sky lies on it (default 1; 0 with `sun: null`): the low sky far off, then the upper sky, and its own colour only near us. */
  sky?: number;
}
/** The water's colour from the horizon (0) to us (1), away from the light. */
type Depths = [number, string][];
function waterTones(R: Rig, own = R.c.water, sky = 1): Depths {
  const k = R.c, base = vivid(own, 1.34), deep = vivid(mixs(own, k.leafMid, 0.46), 1.22), far = mixs(base, mixs(k.hill, k.haze, 0.34), 0.62);
  // Seen flat, far water is a mirror and near water is a window: from halfway in, the lake's own colour, at its fullest.
  const air = mixs(k.haze, k.skyMid, 0.5), low = vivid(mixs(air, k.hill, 0.28), 1.06), high = vivid(mixs(air, mixs(k.skyTop, base, 0.42), 0.68), 1.12), near = vivid(mixs(base, k.skyTop, 0.2), 1.2);
  // The far shore stands in it upside down, a thin band under the horizon.
  return ([[0, far, mixs(low, k.hill, 0.62)], [0.02, mixs(far, base, 0.14), mixs(low, k.hill, 0.4)], [0.05, mixs(far, base, 0.35), low], [0.1, mixs(far, base, 0.6), mixs(low, high, 0.34)], [0.24, base, high], [0.5, mixs(base, deep, 0.5), near], [1, deep, mixs(base, deep, 0.25)]] as const).map(([v, shade, open]) => [v, mixs(shade, open, sky)]);
}
const waterAt = (tones: Depths, v: number) => { let i = 1; while (i < tones.length - 1 && tones[i]![0] < v) i++; const [a, from] = tones[i - 1]!, [b, to] = tones[i]!; return mixs(from, to, clamp((v - a) / (b - a))); };
/** The water's colour where something stands in it, `v` of the way from the horizon to us (0..1), under that much `sky`. */
export const lakeTone = (R: Rig, v: number, sky = 1) => waterAt(waterTones(R, R.c.water, sky), v);
/**
 * Still water (0..w, 0..h), its horizon along the top edge (07). It is painted with the sky's own colours: the low sky's
 * along the horizon, the upper sky's further in, and near us the lake's. Under the sun lies a pool of its fire, wide at
 * the horizon and drawn in toward us, and down the middle of that a path of light about as wide as the disc: packed level
 * strokes far off, then the water shows between them and long orange tatters drift out to both sides. Return its result
 * from the painter and the path glitters once the stage is stirred (Stage.stir).
 */
export function paintLake(c: C2, w: number, h: number, R: Rig, o: LakeOptions = {}): { path?: SunPath } {
  const k = R.c, rnd = mulberry32(o.seed ?? 24), lit = o.lit ?? mixs(sunColor(R), k.skyLow, 0.06);
  const shine = o.sun !== null, sun = (o.sun ?? 0.8) * w, glare = clamp(o.glare ?? 1), m = Math.min(w, h * 3), W = o.path ?? m * 0.02, sky = clamp(o.sky ?? (shine ? 1 : 0));
  const tones = waterTones(R, o.base, sky), deep = tones[tones.length - 1]![1];
  c.save(); c.beginPath(); c.rect(0, 0, w, h); c.clip();
  c.fillStyle = lgrad(c, 0, 0, 0, h, tones);
  c.fillRect(0, 0, w, h);
  const hot = mixs(k.skyLow, k.haze, 0.4), gold = mixs(k.sunEdge, k.lampLight, 0.24);
  if (shine) {
    const fire = (reach: number, long: number, stops: [number, string][]) => {
      c.save(); c.translate(sun, 0); c.scale(1, (h * long) / reach);
      c.fillStyle = rgrad(c, 0, 0, reach, stops); c.fillRect(-reach, 0, reach * 2, reach); c.restore();
    };
    fire(W * 15, 1.12, [[0, css(hot, 0.96 * glare)], [0.2, css(hot, 0.84 * glare)], [0.42, css(k.haze, 0.58 * glare)], [0.7, css(mixs(k.haze, k.hill, 0.4), 0.24 * glare)], [1, css(k.hill, 0)]]);
    fire(W * 3.9, 1.1, [[0, css(gold, 0.95 * glare)], [0.34, css(gold, 0.74 * glare)], [0.66, css(mixs(gold, hot, 0.6), 0.36 * glare)], [1, css(hot, 0)]]);
  }
  // Many strokes of one tone go down as one shape: that is what makes a thousand of them cheap.
  const strokes = (n: number, tone: string, alpha: number, put: (p: Path2D, i: number) => void) => { const p = new Path2D(); for (let i = 0; i < n; i++) put(p, i); c.fillStyle = css(tone, alpha); c.fill(p); };
  // A piece of sky lying on the swell: level strokes laid against each other, so its ends are ragged.
  const sheet = (p: Path2D, x: number, y: number, len: number, t: number) => {
    const n = 3 + Math.floor(3 * rnd());
    for (let j = 0; j < n; j++) dash(p, rnd, x + len * 0.62 * (rnd() - 0.5), y + t * 0.52 * (j - n / 2), len * (0.34 + 0.6 * rnd()), t * (0.6 + 0.7 * rnd()));
  };
  // The surface comes toward us in bands, each a step darker and a step paler than the water there: fine lines that open
  // out on the way, and lying between them the sky, rose where it is far from the light and orange on both sides of it.
  const bands = 6, rose = mixs(mixs(k.haze, k.skyMid, 0.5), k.skyTop, 0.3), ember = mixs(k.haze, k.skyLow, 0.4);
  for (let b = 0; b < bands; b++) {
    const mid = ((b + 0.5) / bands) ** 1.45, here = waterAt(tones, mid), v = () => ((b + rnd()) / bands) ** 1.45;
    const line = (p: Path2D) => { const at = v(); dash(p, rnd, w * rnd(), h * at, m * (0.016 + 0.09 * at) * (0.3 + 1.5 * rnd() ** 2), h * (0.0014 + 0.004 * at)); };
    if (sky > 0) {
      strokes(7, mixs(here, rose, 0.5 - 0.3 * mid), 0.5 * sky, (p) => { const at = v(); sheet(p, w * rnd(), h * at, m * (0.05 + 0.2 * at) * (0.5 + rnd()), h * (0.004 + 0.016 * at)); });
      if (shine) strokes(8, mixs(here, ember, 0.74), 0.66 * glare * sky, (p) => { const at = v(); sheet(p, sun + (rnd() + rnd() - 1) * W * (7 + 11 * at), h * at, m * (0.03 + 0.12 * at) * (0.5 + rnd()), h * (0.003 + 0.011 * at)); });
    }
    strokes(52, mixs(here, deep, 0.62), 0.5, line);
    strokes(40, mixs(here, mixs(k.haze, k.hill, 0.3), 0.5 - 0.22 * mid), 0.44, line);
  }
  // Threads of the low sky lie across all of it, gathered toward the light.
  const thread = shine ? mixs(k.haze, k.skyLow, 0.5) : mixs(k.haze, k.hill, 0.3);
  for (const alpha of [0.24, 0.4, 0.62])
    strokes(shine ? 24 : 12, thread, alpha * (shine ? 1 : 0.6), (p, i) => {
      const v = 0.06 + 0.92 * rnd() ** 0.9, x = shine && i % 5 > 1 ? sun + (rnd() + rnd() - 1) * m * 0.34 : w * rnd(), l = m * (0.03 + 0.13 * rnd() ** 1.8) * (0.4 + v);
      dash(p, rnd, x, h * v, l, h * (0.0022 + 0.0042 * v));
      if (rnd() < 0.4) dash(p, rnd, x + l * (rnd() - 0.5) * 0.8, h * (v + 0.005 + 0.006 * v), l * (0.3 + 0.3 * rnd()), h * (0.0016 + 0.003 * v));
    });
  if (shine && glare > 0) {
    // Tatters of fire on both sides, longer and further out toward us.
    for (const [tone, alpha] of [[hot, 0.5], [mixs(hot, gold, 0.4), 0.62], [mixs(hot, gold, 0.7), 0.7]] as const)
      strokes(70, tone, alpha * glare, (p) => { const v = rnd() ** 1.15, off = (rnd() < 0.5 ? -1 : 1) * W * (0.7 + (1.1 + 3.4 * v) * rnd() ** 1.6); dash(p, rnd, sun + off, h * v * 0.97, W * (0.5 + 1.9 * v) * (0.4 + 1.1 * rnd()), h * (0.002 + 0.0084 * v) * (0.6 + 0.7 * rnd())); });
    // The path: row on row of strokes whose ends never line up. Whole at the horizon, it opens on the way here.
    const rows = (tone: string, alpha: number, n: number, wide: number, to: number) => strokes(n, tone, alpha * glare, (p, i) => {
      const v = ((i + rnd()) / n) ** 1.32 * to, spread = W * (0.62 + 0.9 * v) * wide;
      dash(p, rnd, sun + spread * (rnd() + rnd() - 1) * 1.5, h * v, W * (1.7 - 0.7 * v) * (0.35 + 1.15 * rnd()) * wide, h * (0.0028 + 0.0082 * v) * (0.6 + 0.6 * rnd()));
    });
    rows(gold, 0.8, 170, 1.25, 0.98);
    rows(mixs(lit, gold, 0.5), 0.86, 170, 1, 0.95);
    // The water shows between them, more of it with every wave nearer.
    strokes(80, mixs(waterAt(tones, 0.5), hot, 0.5), 0.5 * glare, (p) => { const v = 0.16 + 0.82 * rnd() ** 0.8; dash(p, rnd, sun + W * (rnd() - 0.5) * (2.4 + 2 * v), h * v, W * (0.5 + 1.1 * rnd()), h * (0.002 + 0.006 * v)); });
    rows(lit, 0.96, 190, 0.7, 0.92);
  }
  c.restore();
  return shine && glare > 0 ? { path: { x: sun, y: 0, r: W, h: h * 0.9 } } : {};
}
/**
 * What stands on the far side of still water, seen in it: `art` (w by h above the waterline, its foot at the origin) upside
 * down in one flat deep tone, drawn out and swaying a little, so its tips are soft. Level strokes of the `water` cross it,
 * more of them on the way here. `tall`: how much of h the art really fills. The image is gone by there, so its tips never
 * end as loose specks.
 */
function mirror(c: C2, rnd: Rnd, art: HTMLCanvasElement, w: number, depth: number, tone: string, water: string, sky: string, alpha: number, tall: number) {
  // It is soft, so it is made at half size and in two steps: three images over each other, a little shorter and longer
  // than one another, whose tips blur downward and nowhere else, and then those moved sideways band by band.
  const fine = densityOf(c), s = Math.min(1.2, fine * 0.5), wide = Math.max(2, Math.ceil(w * s)), rows = Math.max(2, Math.ceil(depth * s)), side = Math.ceil(wide * 0.012) + 1;
  const canvas = (pw: number) => { const cv = document.createElement('canvas'); cv.width = pw; cv.height = rows; return cv; };
  const still = canvas(wide), cv = canvas(wide + 2 * side), p = still.getContext('2d', { willReadFrequently: true })!, q = cv.getContext('2d', { willReadFrequently: true })!;
  p.scale(1, -1);
  for (const [long, share] of [[1.07, 0.5], [1, 0.62], [0.93, 1]] as const) { p.globalAlpha = share; p.drawImage(art, 0, -rows * long, wide, rows * long); }
  const a = rnd() * TAU, b = rnd() * TAU;
  for (let y = 0; y < rows; y += 2) {
    const u = y / s, dx = wide * (y / rows) ** 0.7 * (0.0036 * Math.sin(u * 0.38 + a) + 0.0024 * Math.sin(u * 0.97 + b) + 0.0012 * Math.sin(u * 2.3 + a + b));
    q.drawImage(still, 0, y, wide, 2, side + dx, y, wide, 2);
  }
  q.globalCompositeOperation = 'source-in';
  q.fillStyle = lgrad(q, 0, 0, 0, rows, [[0, css(tone, alpha)], [0.3 * tall, css(tone, alpha * 0.8)], [tall * 0.7, css(tone, alpha * 0.46)], [Math.min(1, tall * 1.04), css(tone, 0)], [1, css(tone, 0)]]);
  q.fillRect(0, 0, cv.width, rows);
  c.drawImage(cv, -w / 2 - side / s, 0, cv.width / s, rows / s);
  still.width = still.height = cv.width = cv.height = 1;
  // The water shows again between the ripples, and here and there the sky.
  for (let i = 0; i < 4; i++) {
    const p = new Path2D();
    for (let j = 0; j < 9; j++) { const v = 0.08 + 0.9 * ((i + rnd()) / 4) ** 0.8; dash(p, rnd, w * (rnd() - 0.5) * (1 - 0.3 * v), depth * v, w * (0.05 + 0.26 * rnd() ** 1.5), Math.max(0.8 / fine, depth * (0.004 + 0.01 * v))); }
    c.fillStyle = css(water, 0.2 + 0.13 * i); c.fill(p);
  }
  const glints = new Path2D();
  for (let i = 0; i < 8; i++) dash(glints, rnd, w * (rnd() - 0.5) * 0.84, depth * (0.05 + 0.6 * rnd()), w * (0.05 + 0.2 * rnd()), Math.max(0.7 / fine, depth * 0.005));
  c.fillStyle = css(sky, 0.3); c.fill(glints);
}
export interface IslandOptions {
  seed?: number; base?: string; lit?: string;
  /** Length of the reflection as a share of h. 0 leaves it out. */
  reflection?: number;
  light?: Pt;
  /** Which end is the high one: 1 right, −1 left. */
  crest?: 1 | -1;
  /** The water it stands in, where it shows between the ripples of its image. Default: the lake's, halfway out. */
  water?: string;
}
/**
 * A wooded island about (0, 0) on the waterline, w long and up to h high (07): firs along the whole crest, the trees below
 * them lit where the slope faces the sun, bare rock at the water, a thin pale line of shore, and all of it again, softer,
 * in the lake. Some are long points that run down to the tip in a row of firs. The others stand high to the end, stop in
 * a cliff and leave a spit beyond it with a tree or two.
 */
export const paintIsland = (c: C2, w: number, h: number, R: Rig, o: IslandOptions = {}) => island(c, w, h, R, o);
/** The same. A picture with many islands gives them one `grove`. */
export function island(c: C2, w: number, h: number, R: Rig, o: IslandOptions = {}, grove?: Grove) {
  if (!(w > 0 && h > 0)) return;
  const seed = o.seed ?? 28, k = R.c, rnd = mulberry32(seed), base = o.base ?? k.leafMid, lit = o.lit ?? k.leafMoon;
  // Moving the light should neither turn the island round nor move its trees.
  const side = (o.light?.[0] ?? R.L[0]) < 0 ? -1 : 1, crest = o.crest ?? (hash(seed, 42) < 0.5 ? -1 : 1), reach = clamp(o.reflection ?? 0.72, 0, 1.4);
  const deep = mixs(base, k.leafNear, 0.36), rock = vivid(mixs(k.hill, base, 0.62), 1.2), sand = mixs(mixs(base, lit, 0.4), k.hill, 0.3), air = mixs(base, mixs(k.hill, k.water, 0.5), 0.62);
  // Along the island: 0 at the end of the tail, 1 at the tip.
  const point = w > h * 2.6 && hash(seed, 7) < 0.5, X = (v: number) => (crest > 0 ? v : 1 - v) * w, tree = 2 * 1.5 ** Math.round(Math.log(clamp(h * 0.2, 2, Math.max(2, w * 0.07)) / 2) / Math.log(1.5));
  const peak = (point ? 0.38 : 0.52) + 0.14 * rnd(), end = point ? 0.965 : 0.84 + 0.03 * rnd(), H = h * (0.56 + 0.09 * rnd()), f1 = rnd() * TAU, f2 = rnd() * TAU;
  const rise = (v: number) => {
    if (v <= 0.015 || v >= end) return 0;
    const a = v < peak ? Math.sin((Math.PI / 2) * ((v - 0.015) / (peak - 0.015))) ** 1.1 : Math.cos((Math.PI / 2) * ((v - peak) / (end - peak))) ** (point ? 1.25 : 0.3);
    return H * a * (0.91 + 0.06 * Math.sin(v * 13 + f1) + 0.03 * Math.sin(v * 29 + f2));
  };
  const n = clamp(Math.ceil(w / 5), 48, 320), path: Pt[] = [];
  for (let i = 0; i <= n; i++) path.push([(i / n) * w, h - rise(crest > 0 ? i / n : 1 - i / n)]);
  const cv = document.createElement('canvas'), at = CanvasRenderingContext2D.prototype.getTransform.call(c), s = Math.min(3, Math.max(0.5, Math.hypot(at.a, at.b))), part = (v: number) => v - Math.floor(v);
  const fx = part(at.e - (w / 2) * s), fy = part(at.f - h * s);
  cv.width = Math.max(2, Math.ceil(w * s + fx)); cv.height = Math.max(2, Math.ceil(h * s + fy));
  const g = cv.getContext('2d', { willReadFrequently: true })!;
  g.translate(fx, fy); g.scale(s, s);
  // The spit: a low back of ground, and what found a hold on it.
  const low = h * (point ? 0.022 : 0.05 + 0.02 * rnd()), from = end - 0.09, spit = new Path2D();
  spit.moveTo(X(from), h + 2); spit.lineTo(X(from), h - low);
  spit.bezierCurveTo(X(end - 0.02), h - low * 1.3, X(end + 0.012), h - low * 1.9, X(lerp(end, 1, 0.34)), h - low * 1.3);
  spit.bezierCurveTo(X(lerp(end, 1, 0.56)), h - low * 0.86, X(lerp(end, 1, 0.8)), h - low * 0.6, X(0.999), h); spit.lineTo(X(0.999), h + 2); spit.closePath();
  if (!point) {
    const firs = new Path2D();
    for (let i = 0; i < 2; i++) { const t = h * (i ? 0.17 : 0.27) * (0.8 + 0.4 * rnd()); firMark(firs, rnd, X(lerp(end, 1, i ? 0.42 + 0.1 * rnd() : 0.14 + 0.1 * rnd())), h - low * 0.9, t, t * (0.44 + 0.1 * rnd())); }
    g.fillStyle = lgrad(g, 0, h * 0.7, 0, h, [[0, deep], [1, mixs(deep, base, 0.5)]]); g.fill(firs);
  }
  g.fillStyle = lgrad(g, 0, h - low * 1.8, 0, h, [[0, side === crest ? mixs(sand, lit, 0.34) : mixs(sand, deep, 0.4)], [1, mixs(rock, deep, 0.4)]]); g.fill(spit);
  // The land, and what grows on it. Rocks and trees share one order, from the back to the shore.
  g.fillStyle = lgrad(g, 0, h - H, 0, h, [[0, mixs(base, deep, 0.56)], [1, mixs(base, air, 0.3)]]); g.fill(polyPath([...path, [w, h], [0, h]]));
  const stone = { base: mixs(rock, k.leafNear, 0.2), lit: vivid(mixs(lit, k.skyMid, 0.3), 1.1), deep: mixs(rock, k.leafNear, 0.62) }, rocks: Outcrop[] = [], foot = tree * 0.26;
  if (!point) { const rw = Math.min(w * 0.19, H * 1.15); rocks.push({ x: X(end - 0.045) - (crest * rw) * 0.32, y: h + foot, w: rw, h: rise(end - 0.08) * 0.98 + foot, step: rw * 0.27, face: crest, ...stone }); }
  for (let i = 0; i < (w > h * 2 ? 2 : 1); i++) {
    const v = (point ? 0.52 : 0.2) + 0.24 * i + 0.14 * rnd(), rh = Math.min(rise(v) * 0.5, h * (0.09 + 0.12 * rnd())), rw = rh * (1.6 + 2 * rnd());
    if (rh > h * 0.05) rocks.push({ x: X(v), y: h + foot * (rnd() < 0.5 ? 1 : 0.2), w: rw, h: rh + foot, step: rh * 0.8, base: stone.base, lit: mixs(rock, stone.lit, 0.6), deep: stone.deep, face: rnd() < 0.5 ? 1 : -1 });
  }
  woods(g, rnd, path, w, h, tree, side > 0 ? w * 4 : -w * 3, { base, deep, air, lits: [lit, mixs(lit, k.leafLit, 0.5)] }, rocks, (x) => 0.1 + 0.8 * clamp(side > 0 ? x / w : 1 - x / w) ** 1.3, grove);
  // Upside down in the water, in the lake's own deep colour.
  if (reach > 0) mirror(c, rnd, cv, w, h * reach, mixs(vivid(mixs(k.water, k.leafTeal, 0.4), 1.15), base, 0.2), o.water ?? lakeTone(R, 0.5), mixs(k.haze, k.hill, 0.5), 0.88, clamp((H + tree * 1.1) / h, 0.3, 1));
  c.drawImage(cv, -w / 2 - fx / s, -h - fy / s, cv.width / s, cv.height / s);
  cv.width = cv.height = 1;
  c.save(); c.translate(-w / 2, 0);
  // A pale line where the land meets the water, thin and uneven, and a last glint off each tip.
  const shore = new Path2D(), t = clamp(h * 0.012, 0.5, 3.4);
  for (let v = 0.004; v < 0.985;) { const l = 0.03 + 0.13 * rnd(), a = Math.min(1.002, v + l); dash(shore, rnd, X((v + a) / 2), t * (0.1 + 0.9 * rnd()), (a - v) * w * 1.12, t * (0.8 + 1.2 * rnd())); v = a - 0.012 + (rnd() < 0.2 ? 0.02 * rnd() : 0); }
  const pale = mixs(mixs(k.haze, k.hill, 0.66), k.waterLit, 0.1);
  for (const v of [0, 1]) {
    const tip = new Path2D(), l = w * (0.05 + 0.05 * rnd());
    dash(tip, rnd, X(v), t * 0.3, l, t * 0.9);
    c.fillStyle = css((X(v) > w / 2 ? 1 : -1) === side ? mixs(k.skyLow, k.waterLit, 0.5) : pale, 0.8); c.fill(tip);
  }
  c.fillStyle = css(pale, 0.5); c.fill(shore);
  // Flat stones and little beaches reach out past the line, so it isn't ruled.
  for (let i = 0; i < 6; i++) {
    const v = 0.06 + 0.84 * ((i + rnd()) / 6), l = Math.min(w * 0.11, h * (0.12 + 0.5 * rnd())), q = Math.max(0.8, h * (0.012 + 0.016 * rnd())), stone = new Path2D(), wet = new Path2D();
    dash(wet, rnd, X(v), q * 0.62, l * 1.12, q * 1.5); dash(stone, rnd, X(v), 0, l, q * 1.7);
    c.fillStyle = css(pale, 0.62); c.fill(wet);
    c.fillStyle = mixs(rock, deep, 0.3 + 0.3 * rnd()); c.fill(stone);
  }
  c.restore();
}
