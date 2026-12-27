// What is aloft over a landscape: birds that beat and glide, butterflies, leaves and petals on the wind. Live, each a
// plain function of time, and drawn as a few ribbons and discs with nothing baked, so a scene has them for almost nothing.
import { hash, lerp, mod, smootherstep, TAU } from '../engine/util';
import { mixs, type Col } from './color';
import type { Rig } from './light';
import { drift1 } from './motion';
import type { DepthStage } from './depth';
import type { DrawOpts, Stage } from './stage';

const layerOf = (o: DrawOpts): DrawOpts => ({ depth: o.depth, haze: o.haze, screen: o.screen, clip: o.clip });
/** Beating (1) for a while, then gliding (0), over and over. */
const burst = (turn: number) => smootherstep(-0.35, 0.3, Math.sin(TAU * turn));

export interface FlockOptions extends DrawOpts {
  /** How many (default 7) and the leader's wingspan in px (default 34). */
  n?: number; size?: number;
  /** The way they fly: 1 to the right (default), −1 to the left. */
  toward?: 1 | -1;
  color?: Col; seed?: number;
}
/** Birds crossing a sky. (x, y) is the leader's place now: move it along and the others come after it in a loose
 * echelon, each a little off its place. A run of wingbeats passes down the line, then they glide. White birds by day,
 * dark ones against a low sun or a night. */
export function drawFlock(st: Stage, R: Rig, x: number, y: number, t: number, o: FlockOptions = {}) {
  const { n = 7, size = 34, toward = 1, seed = 3, alpha = 1 } = o, k = R.c, layer = layerOf(o);
  const pale = R.night < 0.48 && R.rig !== 'golden';
  const color = o.color ?? (pale ? mixs(k.paper, k.skyMid, 0.12) : mixs(k.leafNear, k.haze, 0.26));
  for (let i = n - 1; i >= 0; i--) {
    const h = (j: number) => hash(seed, i, j), row = Math.ceil(i / 2), s = size * (i ? lerp(0.74, 0.96, h(1)) : 1);
    const beats = burst(t * 0.17 - row * 0.05 + 0.12 * h(4)), beat = TAU * t * (2.3 + 0.25 * h(5)) - row * 0.9 + h(6);
    const up = lerp(0.36 + 0.05 * Math.sin(t * 1.1 + i), 0.12 + 0.72 * Math.sin(beat), beats);
    const tip = lerp(-0.14, -0.1 + 0.8 * Math.sin(beat - 1), beats);
    const cx = x - toward * size * (row * 1.35 + 0.5 * (h(2) - 0.5)) + size * 0.4 * drift1(t * 0.21, seed + i);
    const cy = y + (i % 2 ? -0.62 : 0.8) * size * row * (0.7 + 0.5 * h(3)) + size * (0.34 * drift1(t * 0.27 + 9, seed + 40 + i) - 0.07 * beats * Math.sin(beat));
    const roll = 0.13 * drift1(t * 0.3 + 4, seed + 80 + i), c = Math.cos(roll), q = Math.sin(roll);
    const at = (u: number, v: number, w: number) => ({ x: cx + u * c - v * q, y: cy + u * q + v * c, w });
    const wing = (d: 1 | -1) => {
      const a = 0.21 * s, b = 0.31 * s, wx = a * Math.cos(up), wy = -a * Math.sin(up), tx = wx + b * Math.cos(tip), ty = wy - b * Math.sin(tip);
      return [at(d * tx, ty, 0.08), at(d * lerp(wx, tx, 0.52), lerp(wy, ty, 0.46) - 0.018 * s, 0.62), at(d * wx, wy, 0.96), at(d * wx * 0.5, wy * 0.62, 1.1)];
    };
    st.line([...wing(-1), at(0, 0, 1.16), ...wing(1).reverse()], 0.074 * s, color, { ...layer, alpha });
    // The body, its head forward and its tail behind.
    if (s > 13) st.line([at(-0.2 * s * toward, 0.03 * s, 0.35), at(-0.06 * s * toward, 0.022 * s, 1), at(0.09 * s * toward, 0.012 * s, 0.86), at(0.17 * s * toward, 0, 0.42)], 0.088 * s, color, { ...layer, alpha });
  }
}

/** Birds with a place in a DepthStage, so a post, a sail or a head passes in front of them. Make them beside the set; each
 * frame, before show(), give the leader's place in the world. `wing` is a wingspan in world units (default 0.62). */
export class Flock {
  private card: ReturnType<DepthStage['drawing']>;
  constructor(private st: DepthStage, private R: Rig, private o: Pick<FlockOptions, 'n' | 'toward' | 'color' | 'seed' | 'alpha'> & { wing?: number } = {}) {
    // Room for the line behind the leader, and for its two sides.
    const s = 30, rows = Math.ceil(((o.n ?? 7) - 1) / 2), w = s * (1.35 * rows + 2.6), h = s * (2.3 * rows + 2.4), lead = 1.2 * s;
    this.card = st.drawing(((o.wing ?? 0.62) * w) / s, [0, 0, 0], {
      size: [w, h], origin: [(o.toward ?? 1) > 0 ? w - lead : lead, s * (0.98 * rows + 1.1)], facing: 'camera', fog: false, occlude: false, castShadow: false,
    });
  }
  draw(t: number, [x, y, z]: readonly [number, number, number]) {
    this.card.mesh.position.set(x, y, z);
    this.card.paint(this.st, (px, py) => drawFlock(this.st, this.R, px, py, t, { ...this.o, size: 30 }));
  }
}

/** A butterfly that wanders within `roam` px of (x, y), its wings quick for a moment and then held open. */
export function drawButterfly(st: Stage, R: Rig, x: number, y: number, t: number, o: DrawOpts & { size?: number; roam?: number; color?: Col; seed?: number } = {}) {
  const { size: s = 30, roam = 90, seed = 5, alpha = 1 } = o, k = R.c, layer = { ...layerOf(o), alpha }, color = o.color ?? k.lampLight;
  const place = (t: number) => [
    x + roam * (0.86 * drift1(t * 0.19, seed) + 0.14 * drift1(t * 0.83, seed + 1)),
    y + roam * (0.5 * drift1(t * 0.23 + 5, seed + 2) + 0.13 * drift1(t * 1.1, seed + 3)),
  ] as const;
  const [px, py] = place(t), [ax] = place(t - 0.1), beats = burst(t * 0.43 + hash(seed, 7)), beat = Math.sin(TAU * 6.1 * t);
  const open = lerp(0.8 + 0.12 * Math.sin(t * 1.7), 0.56 + 0.42 * beat, beats), lean = 0.5 * Math.max(-1, Math.min(1, (px - ax) / (0.02 * roam)));
  const c = Math.cos(lean), q = Math.sin(lean), dark = mixs(k.leafNear, k.woodDark, 0.4), pale = mixs(color, k.paper, 0.55);
  const lift = -0.1 * s * beats * beat;
  const wing = (u: number, v: number, rx: number, ry: number, turn: number, tone: Col) => {
    for (const d of [-1, 1]) st.disc(px + d * u * open * s * c - v * s * q, py + lift + d * u * open * s * q + v * s * c, rx * s * Math.max(0.12, open), tone, { ...layer, ry: ry * s, rot: lean + d * turn * open });
  };
  // A dark edge shows only on the outer side of each wing.
  wing(0.3, -0.17, 0.35, 0.24, 0.72, dark);
  wing(0.2, 0.17, 0.24, 0.19, -0.6, dark);
  wing(0.27, -0.145, 0.31, 0.21, 0.72, color);
  wing(0.175, 0.15, 0.2, 0.165, -0.6, color);
  wing(0.2, -0.09, 0.17, 0.1, 0.72, pale);
  st.line([{ x: px + 0.27 * s * q, y: py + lift - 0.27 * s * c, w: 0.5 }, { x: px, y: py + lift, w: 1 }, { x: px - 0.28 * s * q, y: py + lift + 0.28 * s * c, w: 0.4 }], 0.085 * s, dark, layer);
}

export interface AdriftOptions extends DrawOpts {
  /** The part of the view they cross: [x, y, w, h] in px (default the whole frame). */
  box?: readonly [number, number, number, number];
  /** How many at once (default 14) and the length of each in px (default 15). */
  n?: number; size?: number;
  /** px per second along the wind (default 110; negative to the left) and down (default 24). */
  speed?: number; fall?: number;
  petals?: boolean;
  colors?: readonly Col[]; seed?: number;
}
/** Leaves (or petals) carried across a view, turning edge on and flat again, the near ones larger and quicker. */
export function drawAdrift(st: Stage, R: Rig, t: number, o: AdriftOptions = {}) {
  const { box: [x, y, w, h] = [-60, 60, 2040, 860], n = 14, size = 15, speed = 110, fall = 24, seed = 11, alpha = 1 } = o, k = R.c, layer = layerOf(o);
  const colors = o.colors ?? (o.petals ? [k.paper, k.lampLight, mixs(k.sunEdge, k.paper, 0.5)] : [k.leafWarm, k.plantLit, k.rug]);
  if (!speed) return;
  for (let i = 0; i < n; i++) {
    const r = (j: number) => hash(seed, i, j), near = r(1), s = size * lerp(0.62, 1.3, near), pace = lerp(0.66, 1.3, near) * speed;
    const u = mod(r(2) + (t * Math.abs(pace)) / w, 1), way = speed > 0 ? u : 1 - u;
    const px = x + way * w + 34 * drift1(t * 0.4, seed + i), py = y + (0.04 + 0.86 * r(3)) * h + (fall * u * w) / Math.abs(pace) * 0.5 + 20 * Math.sin(TAU * (t * (0.24 + 0.16 * r(4)) + r(5)));
    const flat = Math.cos(t * (1.7 + 1.9 * r(6)) + TAU * r(7)), turn = TAU * r(8) + t * (r(9) - 0.5) * 1.6 + 0.7 * Math.sin(t * 1.3 + TAU * r(10));
    const a = alpha * smootherstep(0, 0.07, u) * (1 - smootherstep(0.92, 1, u)), tone = colors[Math.floor(r(11) * colors.length)]!;
    const color = flat > 0 ? tone : mixs(tone, R.hex.shadow, 0.3), c = Math.cos(turn), q = Math.sin(turn), wide = 0.12 + 0.88 * Math.abs(flat);
    if (o.petals) st.disc(px, py, s * 0.5, color, { ...layer, ry: s * 0.36 * wide, rot: turn, alpha: a });
    else st.line([-0.5, -0.24, 0.06, 0.32, 0.5].map((v, j) => ({ x: px + v * s * c, y: py + v * s * q, w: [0.1, 0.74, 1, 0.62, 0.05][j]! })), s * 0.46 * wide, color, { ...layer, alpha: a });
  }
}
