// A mountain range the way reference 07 paints one: single mountains, each standing in front of the one before, that step
// down toward the sun. The side away from it is one quiet slope that pales toward its foot. On the sunny side tongues of
// warm light hang from the ridge, crowded under the summit, with the slope's own shade left between them.
import { clamp, lerp, mulberry32, smoothstep } from '../engine/util';
import { polyPath, type Pt } from './art';
import { css, mixs, vivid } from './color';
import type { C2 } from './finish';
import type { Rig } from './light';
import { onto, worn } from './nature';
import { lgrad, rgrad } from './props';

type Rnd = () => number;
/** A flank from the summit at (0, 0) down to (run, high): short runs of rock, a gentle one and then a drop, no two alike.
 * `joints`: where in `pts` one knuckle ends and the next begins. */
interface Flank { pts: Pt[]; joints: number[] }
function flank(rnd: Rnd, high: number, run: number, n: number, rough: number): Flank {
  const share = Array.from({ length: n }, () => 0.35 + rnd() ** 1.7), sum = share.reduce((a, b) => a + b, 0);
  // A blunt summit, steep under it, easing out toward the foot.
  const fall = (u: number) => high * (u < 0.06 ? 0.9 * u : 1.32 * u - 0.32 * u * u - 0.024 * (1 - u)), pts: Pt[] = [[0, 0]], joints = [0];
  let u = 0;
  for (let i = 0; i < n; i++) {
    const v = i === n - 1 ? 1 : u + share[i]! / sum, y0 = pts[pts.length - 1]![1], y1 = i === n - 1 ? high : fall(v), k = 0.36 + 0.3 * rnd();
    pts.push([run * lerp(u, v, k), lerp(y0, y1, k * lerp(1, 0.3 + 0.4 * rnd(), rough))]);
    if (rnd() < rough) pts.push([run * lerp(u, v, 0.9), lerp(y0, y1, 0.92 + 0.12 * rnd())]);
    // The next knuckle stands up a little where this one ends. Not every one: a notch at each joint is a saw.
    const up = i < n - 1 && rnd() < 0.55 * rough ? high * 0.03 * (0.3 + rnd()) * (1 - 0.7 * v) : 0;
    joints.push(pts.length);
    pts.push([run * v, Math.max(y1 - up, 0.01 * high)]);
    u = v;
  }
  return { pts, joints };
}
/** `body`: the shaded slope. `lit`: where the sun reaches. `deep`: in the clefts. `foot`: the air it stands in. */
interface Rock { body: string; lit: string; deep: string; foot: string; rim?: string }
/** One mountain, its summit at (x, y) and its foot on `ground`. `s`: which side the sun is on. */
function mountain(c: C2, rnd: Rnd, x: number, y: number, ground: number, s: number, broad: number, T: Rock) {
  const H = ground - y, away = flank(rnd, H, H * broad * (2.1 + 0.5 * rnd()), 7 + Math.floor(3 * rnd()), 0.5), near = flank(rnd, H, H * broad * (1.5 + 0.3 * rnd()), 10 + Math.floor(4 * rnd()), 1);
  const at = ([u, v]: Pt, side: number): Pt => [x + side * u, y + v];
  const mass = polyPath([...[...away.pts].reverse().map((p) => at(p, -s)), ...near.pts.slice(1).map((p) => at(p, s)), [x + s * near.pts[near.pts.length - 1]![0], ground + 4], [x - s * away.pts[away.pts.length - 1]![0], ground + 4]]);
  c.fillStyle = lgrad(c, 0, y, 0, ground, [[0, T.body], [0.4, mixs(T.body, T.foot, 0.16)], [0.74, mixs(T.body, T.foot, 0.58)], [1, T.foot]]);
  c.fill(mass);
  c.save(); onto(c, mass);
  // The spine wanders down from the summit. On its sunny side the whole slope is a little warmer.
  const spine: Pt[] = [[0, 0]];
  for (let v = 0.1, u = 0; v < 0.94; v += 0.09 + 0.1 * rnd()) { u += 0.085 * (rnd() - 0.12); spine.push([u * H * broad, v * H]); }
  const sunny = [...near.pts.map((p) => at(p, s)), ...spine.reverse().map((p) => at(p, s))];
  c.fillStyle = lgrad(c, x, y, x + s * H * 0.3, y + H * 0.8, [[0, css(T.lit, 0.42)], [0.26, css(T.lit, 0.24)], [0.6, css(T.lit, 0.05)], [0.8, css(T.lit, 0)]]);
  c.fill(polyPath(sunny));
  // The shade is deepest right beside it.
  c.fillStyle = rgrad(c, x, y, H * 0.74, [[0, css(T.deep, 0.32)], [0.4, css(T.deep, 0.18)], [1, css(T.deep, 0)]]);
  c.fill(polyPath([[x, y - 4], [x - s * H * 1.2, y + H * 0.4], [x - s * H * 0.6, ground], ...spine.map((p) => at(p, s)).filter((_, i) => i < spine.length)]));
  // Tongues of light. Each hangs from one knuckle, crisp along its shaded edge, and runs out down the slope to a point.
  for (let i = 0; i < near.joints.length - 1; i++) {
    const a = near.joints[i]!, b = near.joints[i + 1]!, crown = near.pts.slice(a, b + 1), [ux, uy] = crown[0]!, [vx, vy] = crown[crown.length - 1]!, room = H - uy;
    if (i > 1 && rnd() < 0.12) continue;
    const long = room * (i ? 0.26 + 0.42 * rnd() : 0.44 + 0.14 * rnd()), lean = 0.5 + 0.3 * rnd(), tip: Pt = [ux + long * lean + (vx - ux) * 0.2, uy + long];
    const edge = (p: Pt, k: number, off: number): Pt => [lerp(p[0], tip[0], k) + off * (vx - ux), lerp(p[1], tip[1], k)];
    const k = 0.94 - 0.34 * clamp(uy / H);
    // The cleft beside it.
    if (i) {
      c.fillStyle = lgrad(c, ...at([ux, uy], s), ...at(tip, s), [[0, css(T.deep, 0.5 * k)], [0.6, css(T.deep, 0.26 * k)], [1, css(T.deep, 0)]]);
      c.fill(polyPath([at([ux - (vx - ux) * 0.06, uy - 3], s), at([ux + (vx - ux) * 0.2, uy], s), at(edge([ux, uy], 0.5, 0.12), s), at(tip, s), at(edge([ux, uy], 0.44, -0.12), s)]));
    }
    c.fillStyle = lgrad(c, ...at([ux, uy], s), ...at(tip, s), [[0, css(T.lit, k)], [0.36, css(T.lit, 0.76 * k)], [0.74, css(T.lit, 0.34 * k)], [1, css(T.lit, 0)]]);
    c.fill(polyPath([
      at([ux + (vx - ux) * (i ? 0.1 : 0), uy - 3], s), ...crown.slice(1).map(([p, q]) => at([p, q - 3], s)),
      at(edge([vx, vy], 0.3, -0.16 - 0.1 * rnd()), s), at(edge([vx, vy], 0.42, 0.02), s), at(edge([vx, vy], 0.72, -0.1), s),
      at(tip, s), at(edge([ux, uy], 0.66, 0.02 + 0.1 * rnd()), s), at(edge([ux, uy], 0.5, 0.2), s), at(edge([ux, uy], 0.26, 0.04), s),
    ]));
  }
  // The crest itself, a thread of the sun.
  const crest = new Path2D(), thick = Math.max(0.9, H * 0.011);
  near.pts.forEach((p, i) => { const [x, y] = at([p[0], p[1] - 1], s); if (i) crest.lineTo(x, y); else crest.moveTo(x, y); });
  [...near.pts].reverse().forEach((p) => crest.lineTo(...at([p[0] - thick * 0.5, p[1] + thick * (1.5 - (0.9 * p[1]) / H)], s)));
  crest.closePath();
  c.fillStyle = lgrad(c, x, y, ...at([H * broad * 1.2, H], s), [[0, css(T.rim ?? T.lit, 0.95)], [0.6, css(T.rim ?? T.lit, 0.5)], [1, css(T.lit, 0)]]);
  c.fill(crest);
  // A few loose ones lower down, where the slope folds.
  for (let i = 0; i < 4; i++) {
    const u = H * broad * (0.34 + 0.2 * i + 0.16 * rnd()), v = H * (0.5 + 0.09 * i + 0.06 * rnd()), l = H * (0.12 + 0.14 * rnd()), m = l * (0.16 + 0.14 * rnd());
    c.fillStyle = lgrad(c, ...at([u, v], s), ...at([u + l * 0.8, v + l], s), [[0, css(T.lit, 0.4)], [1, css(T.lit, 0)]]);
    c.fill(polyPath([at([u, v], s), at([u + m, v + m * 0.5], s), at([u + l * 0.6, v + l * 0.56], s), at([u + l * 0.9, v + l], s), at([u + l * 0.4, v + l * 0.62], s)]));
  }
  // Ribs hang from the crest of the shaded slope too, a tone lighter or darker, each crisp along one edge and gone below.
  for (let i = 0; i < away.joints.length - 1; i++) {
    const a = away.pts[away.joints[i]!]!, b = away.pts[away.joints[i + 1]!]!, w = b[0] - a[0], l = (H - a[1]) * (0.3 + 0.46 * rnd()), lean = 0.22 + 0.3 * rnd(), dark = i % 2 === 0, k = 0.3 - 0.14 * (a[1] / H);
    const tip: Pt = [a[0] + l * lean + w * 0.3, a[1] + l];
    c.fillStyle = lgrad(c, ...at(a, -s), ...at(tip, -s), [[0, css(dark ? T.deep : T.rim ?? T.lit, dark ? k : k * 0.72)], [0.5, css(dark ? T.deep : T.rim ?? T.lit, 0.5 * k)], [1, css(dark ? T.deep : T.lit, 0)]]);
    c.fill(polyPath([at([a[0], a[1] - 4], -s), at([b[0] - w * 0.1, b[1] - 4], -s), at([lerp(b[0], tip[0], 0.34) - w * 0.2, lerp(b[1], tip[1], 0.34)], -s), at([lerp(b[0], tip[0], 0.7), lerp(b[1], tip[1], 0.7)], -s), at(tip, -s), at([lerp(a[0], tip[0], 0.56) - w * 0.06, lerp(a[1], tip[1], 0.56)], -s), at([lerp(a[0], tip[0], 0.24) + w * 0.05, lerp(a[1], tip[1], 0.24)], -s)]));
  }
  // Fine flutes down from the whole crest, a few long among many short: what tells rock from a paper cut-out. Each tone
  // goes down as one shape.
  const flutes = [new Path2D(), new Path2D(), new Path2D()];
  for (const [F, side] of [[near, s], [away, -s]] as const) {
    let i = 1;
    const last = F.pts[F.pts.length - 1]![0];
    for (let u = H * 0.02 * rnd(); u < last * 0.86; u += H * (0.018 + 0.05 * rnd() ** 1.6)) {
      while (i < F.pts.length - 1 && F.pts[i]![0] < u) i++;
      const [x0, y0] = F.pts[i - 1]!, [x1, y1] = F.pts[i]!, v = lerp(y0, y1, clamp((u - x0) / Math.max(1e-6, x1 - x0))), room = H - v;
      const l = room * (0.07 + 0.36 * rnd() ** 2.4), t = H * (0.006 + 0.012 * rnd()) + l * 0.03, lean = l * (side === s ? 0.44 + 0.3 * rnd() : 0.16 + 0.26 * rnd());
      const p = flutes[side === s ? (rnd() < 0.5 ? 0 : 1) : rnd() < 0.6 ? 1 : 2]!;
      p.moveTo(...at([u, v - 3], side)); p.lineTo(...at([u + t, v - 3 + t * 0.4], side)); p.lineTo(...at([u + t * 0.8 + lean * 0.46, v + l * 0.5], side)); p.lineTo(...at([u + lean, v + l], side)); p.lineTo(...at([u + lean * 0.34, v + l * 0.46], side)); p.closePath();
    }
  }
  ([[T.rim ?? T.lit, 0.62], [T.deep, 0.42], [T.lit, 0.26]] as const).forEach(([tone, k], i) => {
    c.fillStyle = lgrad(c, 0, y, 0, ground, [[0, css(tone, k)], [0.5, css(tone, k * 0.6)], [0.92, css(tone, 0)]]);
    c.fill(flutes[i]!);
  });
  // The shaded slope has a fold or two, hardly there.
  for (let i = 0; i < 3; i++) {
    const u = H * broad * (0.3 + 0.34 * i + 0.2 * rnd()), v = H * (0.34 + 0.14 * i + 0.1 * rnd()), l = H * (0.2 + 0.2 * rnd());
    c.fillStyle = lgrad(c, ...at([u, v], -s), ...at([u - l * 0.2, v + l], -s), [[0, css(i % 2 ? T.foot : T.deep, i % 2 ? 0.3 : 0.13)], [1, css(i % 2 ? T.foot : T.deep, 0)]]);
    c.fill(polyPath([at([u, v], -s), at([u + l * 0.5, v + l * 0.3], -s), at([u + l * 0.9, v + l * 0.9], -s), at([u + l * 0.2, v + l], -s), at([u - l * 0.2, v + l * 0.6], -s)]));
  }
  c.restore();
}

/**
 * One mountain of bare rock under a single hard light (04). Spurs run down from its crest, each with a face in the light
 * and one turned from it, and smaller ones stand out from those, so the whole of it is planes: pale ones, half lit ones
 * and, on the side away from the light, deep ones. All of them sink into the ground's own tone at the foot.
 */
function crag(c: C2, rnd: Rnd, x: number, y: number, ground: number, s: number, broad: number, T: Rock) {
  const H = ground - y, away = flank(rnd, H, H * broad * (1.9 + 0.6 * rnd()), 6 + Math.floor(3 * rnd()), 0.75), near = flank(rnd, H, H * broad * (2 + 0.7 * rnd()), 7 + Math.floor(3 * rnd()), 0.8);
  const at = ([u, v]: Pt): Pt => [x + s * u, y + v];
  const mass = worn([...[...away.pts].reverse().map(([u, v]) => at([-u, v])), ...near.pts.slice(1).map(at), at([near.pts[near.pts.length - 1]![0], H + 4]), at([-away.pts[away.pts.length - 1]![0], H + 4])], H * 0.03);
  const half = mixs(T.lit, T.body, 0.5);
  c.fillStyle = lgrad(c, 0, y, 0, ground, [[0, T.lit], [0.62, mixs(T.lit, T.foot, 0.3)], [1, T.foot]]);
  c.fill(mass);
  c.save(); onto(c, mass);
  const plane = (col: string, k: number, pts: Pt[]) => {
    const v = pts.map((p) => p[1]), a = Math.min(...v), b = Math.max(...v), sink = (h: number) => k * (1 - 0.86 * smoothstep(0.52, 1, h / H));
    c.fillStyle = lgrad(c, 0, y + a, 0, y + b, [[0, css(col, sink(a))], [0.5, css(col, sink((a + b) / 2))], [1, css(col, sink(b))]]);
    c.fill(polyPath(pts.map(at)));
  };
  /** A line that wanders from a to b, in short straight runs. */
  const wander = (a: Pt, b: Pt, n: number, by: number) => {
    const p: Pt[] = [a];
    for (let i = 1; i < n; i++) { const t = i / n; p.push([lerp(a[0], b[0], t) + by * (rnd() - 0.5), lerp(a[1], b[1], t + (0.5 * (rnd() - 0.5)) / n)]); }
    p.push(b);
    return p;
  };
  // Where the spurs leave the crest, from the far side of the mountain to the bright one, and where they reach the ground.
  const J = away.joints.map((i): Pt => [-away.pts[i]![0], away.pts[i]![1]]), K = near.joints.map((i) => near.pts[i]!);
  const tops = ([...J.slice(1, -1).reverse(), [0, 0], ...K.slice(1, -1)] as Pt[]).filter((p, i) => p[1] === 0 || i % 2 === 0 || rnd() < 0.55);
  const spurs = tops.map((p) => ({ p, line: wander(p, [p[0] * 1.06 + H * broad * (0.1 + 0.34 * rnd()) * (p[0] < 0 ? -0.5 : 1), H * (p[1] === 0 ? 0.98 : 0.86 + 0.14 * rnd())], 6, 0.13 * H) }));
  // The far side as a whole looks away from the light.
  const main = spurs.find((q) => q.p[1] === 0)!;
  plane(half, 1, [[0, -6], ...main.line, [-H * 5, H], [-H * 5, -6]]);
  spurs.forEach(({ p, line }, i) => {
    const far = p[0] < 0 || p[1] === 0, before = spurs[i - 1]?.p ?? [-away.pts[away.pts.length - 1]![0] * 0.8, H * 0.8] as Pt, u = lerp(p[0], before[0], 0.46 + 0.3 * rnd()), v = lerp(p[1], before[1], 0.5), room = H - Math.max(p[1], v);
    // Its shaded face: from the spur's edge to the gully beside it, ragged below.
    const low: Pt = [lerp(line[4]![0], u, 0.5), H * (0.62 + 0.3 * rnd())], gully = wander([u, v - 6], low, 4, 0.1 * H);
    const reach = p[1] === 0 ? 6 : 4 + Math.floor(3 * rnd()), k = far ? 0.95 - 0.25 * rnd() : 0.42 + 0.34 * rnd();
    plane(far ? T.deep : T.body, k, [[p[0], p[1] - 6], ...line.slice(1, reach), ...gully.reverse()]);
    // A lighter plane inside it, where the rock turns a little back.
    if (room > H * 0.3) {
      const [q, r] = [line[1]!, line[3]!], w = (q[0] - u) * 0.7;
      plane(far ? half : T.lit, far ? 0.62 : 0.5, [[q[0] - w * 0.2, q[1] + room * 0.03], [r[0] - w * 0.16, r[1]], [lerp(r[0], u, 0.5), r[1] + room * 0.16], [lerp(q[0], u, 0.62), lerp(q[1], r[1], 0.5)]]);
    }
    // Small spurs of its own, down both of its faces.
    for (let j = 0; j < 3; j++) {
      const o = line[1 + j]!, dir = j % 2 ? -1 : 1, l = room * (0.12 + 0.2 * rnd()), a: Pt = [o[0] + dir * H * broad * (0.05 + 0.12 * rnd()), o[1] + H * 0.05 * rnd()], b: Pt = [a[0] + dir * l * 0.34, a[1] + l];
      const w = l * (0.24 + 0.22 * rnd());
      plane(dir < 0 && far ? T.deep : T.body, 0.5 + 0.35 * rnd(), [a, [a[0] + w * 0.1, a[1] + l * 0.4], b, [a[0] - w * 0.5, a[1] + l * 0.72], [a[0] - w, a[1] + l * 0.34]]);
      plane(T.rim ?? T.lit, far ? 0.3 : 0.62, [a, [a[0] + w * 0.7, a[1] + l * 0.3], [a[0] + w * 0.5, a[1] + l * 0.62], b, [a[0] + w * 0.1, a[1] + l * 0.4]]);
    }
    // The spur's own edge, where the light first meets it.
    if (!(p[0] < 0)) plane(T.rim ?? T.lit, 0.8, [...line.slice(0, 5), ...line.slice(0, 5).reverse().map(([a, b], i): Pt => [a + H * (0.01 + 0.012 * i), b])]);
  });
  // Paler where the crest looks at the light.
  for (let i = 0; i < K.length - 1; i++) {
    const a = K[i]!, b = K[i + 1]!, d = H * (0.03 + 0.06 * rnd());
    plane(T.rim ?? T.lit, 0.8, [[a[0], a[1] - 5], [b[0], b[1] - 5], [lerp(a[0], b[0], 0.9), b[1] + d * 0.2], [lerp(a[0], b[0], 0.6), lerp(a[1], b[1], 0.6) + d], [lerp(a[0], b[0], 0.34), lerp(a[1], b[1], 0.34) + d * 0.4]]);
  }
  c.restore();
}

export interface RangeOptions {
  /** Bare rock with no air in front of it, on a moon or an asteroid: hard light from the setting's own side, deep shade
   * in tongues, no mist at the foot. */
  bare?: boolean;
  seed?: number;
  /** Where the sun stands across the box, 0..1. The summits step down toward it on both sides. */
  sun?: number;
  /** Half the width left open there for the sun, in the painter's units (default a third of h). */
  gap?: number;
  base?: string; lit?: string;
  /** Your own summits instead of the painter's: how far across the box and how high, both 0..1. */
  peaks?: readonly Pt[];
}
/**
 * A range of mountains in the box (0..w, 0..h), highest far from the sun and lowest beside it, over a far line of hills
 * that has nearly the sky's own colour. Bare rock and air: put wooded hills (paintRidge) or water in front of its foot.
 */
export function paintRange(c: C2, w: number, h: number, R: Rig, o: RangeOptions = {}) {
  if (!(w > 0 && h > 0)) return;
  const k = R.c, rnd = mulberry32(o.seed ?? 11), at = (o.sun ?? 0.8) * w, gap = o.gap ?? h / 3, base = o.base ?? k.hill, lit = o.lit ?? mixs(k.hillLit, k.haze, 0.6);
  c.save(); c.beginPath(); c.rect(0, 0, w, h); c.clip();
  if (o.bare) {
    // Three ranks, the far ones lower and closer to the ground's own tone.
    const s = R.L[0] < 0 ? -1 : 1, deep = mixs(base, k.ink, 0.12);
    for (let rank = 0; rank < 3; rank++) {
      const far = (2 - rank) / 2, all: [number, number][] = [];
      for (let x = -h * rnd(), n = 0; x < w + h; n++) {
        // Low beside the open side, and past it lower than before.
        const d = Math.abs(x - at), room = clamp((d - gap * (0.4 + 0.3 * rank)) / (h * 1.6));
        if (room > 0.12 || rank < 2) {
          const tall = h * (rank === 2 ? lerp(0.2, x < at === at > w / 2 ? 0.98 : 0.6, room) * (n % 2 ? 0.56 + 0.2 * rnd() : 0.86 + 0.14 * rnd()) : (rank ? 0.42 : 0.34) * (0.5 + 0.5 * rnd()));
          all.push([x, tall]);
          // A high one has shoulders stepping down beside it.
          if (rank === 2 && n % 2 === 0) for (let i = 1, q = x, side = rnd() < 0.66 ? s : -s; i <= 2; i++) { q += side * tall * (0.42 + 0.2 * rnd()); all.push([q, tall * (0.8 - 0.2 * i + 0.08 * rnd())]); }
        }
        x += h * (rank === 2 ? 1.15 + 0.8 * rnd() : 0.7 + 0.6 * rnd());
      }
      all.sort((a, b) => a[1] - b[1]);
      for (const [x, tall] of all) {
        const veil = (col: string) => mixs(col, mixs(base, lit, 0.62), 0.5 * far);
        crag(c, rnd, x, h - tall, h + 2, s, rank === 2 ? 0.86 : 1.2, { body: veil(mixs(base, lit, 0.46)), lit: veil(mixs(base, lit, 0.9)), deep: veil(deep), foot: veil(mixs(base, lit, 0.76)), rim: veil(mixs(lit, k.paper, 0.4)) });
      }
    }
    c.restore();
    return;
  }
  // Two lines of low hills behind everything. They cross under the sun: each has its last summit on one side of it and runs
  // out on the other.
  for (let i = 0; i < 2; i++) {
    const body = mixs(k.hillFar, k.haze, i ? 0.52 : 0.72), dir = i ? 1 : -1, tops: Pt[] = [];
    for (let x = at + dir * gap * (0.8 + 0.8 * rnd()), n = 0; x > -h && x < w + h; n++) {
      tops.push([x, h * (n ? 0.2 + 0.13 * rnd() : 0.15 + 0.11 * rnd())]);
      x += dir * h * (0.5 + 0.36 * rnd());
    }
    for (const [x, tall] of tops.reverse()) {
      const a = flank(rnd, tall, tall * (3.1 + 1.2 * rnd()), 6, 0.4), b = flank(rnd, tall, tall * (3 + 1.4 * rnd()), 6, 0.4);
      c.fillStyle = lgrad(c, 0, h - tall, 0, h, [[0, body], [1, mixs(body, k.haze, 0.5)]]);
      c.fill(polyPath([...[...a.pts].reverse().map(([u, v]): Pt => [x - u, h - tall + v]), ...b.pts.slice(1).map(([u, v]): Pt => [x + u, h - tall + v]), [x + b.pts[b.pts.length - 1]![0], h + 4], [x - a.pts[a.pts.length - 1]![0], h + 4]]));
    }
  }
  // The summits on each side, from the sun outward.
  const all: { x: number; tall: number; side: number; n: number }[] = [];
  if (o.peaks) for (const [u, v] of o.peaks) all.push({ x: u * w, tall: v * h * 0.985, side: u * w < at ? -1 : 1, n: v });
  else for (const side of [-1, 1]) {
    let x = at + side * (gap * 1.5 + h * (0.4 + 0.22 * rnd())), n = 0;
    while (x > -h * 1.6 && x < w + h * 1.6) {
      // Up to the full height in four steps. Then massifs: a high one, a lower shoulder, a high one again.
      const steps = [0.4 + 0.08 * rnd(), 0.5 + 0.1 * rnd(), 0.76 + 0.08 * rnd(), 1];
      const tall = steps[n] ?? (n % 2 ? 0.86 + 0.14 * rnd() : 0.52 + 0.2 * rnd());
      all.push({ x, tall: tall * h * 0.985, side, n });
      n++;
      x += side * h * (n % 3 === 2 ? 0.52 + 0.2 * rnd() : 0.8 + 0.34 * rnd());
    }
  }
  // Each stands in front of the next one out. Lower ones stand before the gaps between them, nearer to us and darker.
  all.sort((a, b) => b.n - a.n);
  const low = o.peaks ? [] : all.filter((m) => m.n > 0).map((m) => ({ x: m.x + m.side * h * (0.34 + 0.24 * rnd()), tall: m.tall * (0.42 + 0.16 * rnd()), side: m.side, n: -1 }));
  for (const m of [...all, ...low]) {
    const near = clamp(1 - (Math.abs(m.x - at) - gap) / (h * 2.6)), own = m.n < 0 ? mixs(base, k.leafMid, 0.3) : mixs(base, k.hillFar, 0.2 * (m.n % 2) + 0.1 * rnd());
    const body = vivid(mixs(own, k.haze, 0.26 * near * near), 1.14);
    mountain(c, rnd, m.x, h - m.tall, h, -m.side, 1, {
      body, lit: mixs(body, lit, 0.86), deep: mixs(body, k.leafMid, 0.34), foot: mixs(mixs(body, k.hillFar, 0.34), k.haze, 0.05 + 0.3 * near), rim: mixs(lit, k.cloudLit, 0.4),
    });
  }
  c.restore();
}
