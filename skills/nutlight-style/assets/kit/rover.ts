// A jeep for rough ground, the Moon's or anyone's (04): it rides a path, sinks on its springs as it brakes, throws dust,
// leaves its prints behind it and has one of the crew at the wheel.
import { clamp, hash, lerp, noise1, smoothstep, TAU } from '../engine/util';
import { polyPath, rr, type Art, type Pt } from './art';
import { css, mixs } from './color';
import { Attachment } from './contact';
import { paintWheel } from './field';
import { pool, type C2 } from './finish';
import { paintFolk, type FolkOptions } from './folk';
import type { Rig } from './light';
import type { Path } from './motion';
import { bakeAt, ell, lgrad } from './props';
import type { DrawOpts, Stage } from './stage';

const RADIUS = 20,
  AXLE = 48,
  MAST: Pt = [-15, -92],
  AERIAL: Pt = [37, -52];

export interface RoverPaint {
  /** The enamel, and the stripe down its side. */
  base?: string;
  stripe?: string;
  /** Who is driving. Null leaves the seat empty. */
  driver?: FolkOptions['fur'] | null;
  /** What is tied to the roof (default true). */
  load?: boolean;
}

/** The body without its wheels, seen from its left with its nose a little toward us. It is 170 wide. The origin is
 * halfway between the axles, 48 units to each side. */
export function paintRover(c: C2, R: Rig, o: RoverPaint = {}) {
  const k = R.c,
    enamel = o.base ?? mixs(k.baseMetal, k.paper, 0.5),
    stripe = o.stripe ?? k.windowWarm,
    lit = mixs(enamel, k.paper, 0.74),
    low = mixs(enamel, k.metalLit, 0.42),
    shade = mixs(enamel, k.metal, 0.52),
    dusk = mixs(k.metal, k.metalLit, 0.12),
    guard = mixs(k.metal, k.metalLit, 0.32),
    deep = mixs(k.structDeep, k.metal, 0.4),
    tyre = mixs(k.structDeep, k.metal, 0.12),
    seam = mixs(low, k.metal, 0.5),
    pane = mixs(k.screen, k.metal, 0.3),
    glass = mixs(k.screen, k.slot, 0.48),
    flash = mixs(k.slot, k.paper, 0.56),
    tail = k.led,
    crate = mixs(k.solar, k.metalLit, 0.12),
    roll = mixs(k.led, k.windowWarm, 0.3);
  const fill = (col: string | CanvasGradient, ...pts: Pt[]) => {
    c.fillStyle = col;
    c.fill(polyPath(pts));
  };
  const fall = (top: number, foot: number, a: string, b: string) => lgrad(c, 0, top, 0, foot, [[0, a], [1, b]]);
  const line = (d: string, col: string, w: number) => {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.stroke(new Path2D(d));
  };
  c.save();
  c.lineJoin = c.lineCap = 'round';
  // Behind everything: the far wheels, the spare on the tail, and the frame that carries it all.
  for (const x of [-77, 21]) {
    c.fillStyle = tyre;
    c.fill(ell(x, 0, 16, 19.5));
    c.fillStyle = deep;
    c.fill(ell(x - 3.4, 0, 9, 13));
    c.fillStyle = guard;
    c.fill(ell(x - 4.4, 0, 5, 7.6));
  }
  c.fillStyle = tyre;
  c.fill(ell(83, -33, 7, 16.5));
  c.fillStyle = guard;
  c.fill(ell(86, -33, 3.2, 9));
  fill(deep, [-84, -16], [76, -14], [70, 1], [-78, 1]);
  fill(guard, [-22, -9], [22, -9], [19, -2], [-19, -2]);
  // The nose, turned from the light, and the bonnet, which looks at the sky.
  fill(fall(-46, -12, shade, dusk), [-89, -42], [-84, -48], [-57, -44.5], [-61, -38], [-60, -11], [-87, -15]);
  fill(fall(-55, -43, lit, enamel), [-85, -47.5], [-64, -54.5], [-37, -50.5], [-57, -44]);
  line('M-72 -46.2L-51.5 -51.8', seam, 0.9);
  // The windshield leans back from it.
  fill(deep, [-66, -54], [-51, -80], [-25, -77], [-36, -49.5]);
  fill(fall(-78, -52, pane, glass), [-62, -55], [-49.6, -77.4], [-28.6, -75], [-39, -52]);
  fill(css(flash, 0.5), [-55, -67.6], [-49.6, -77.4], [-43, -76.7], [-53.4, -54]);
  fill(css(flash, 0.3), [-40, -76.4], [-37.4, -76], [-47.4, -53.2], [-50, -53.6]);
  // The long side.
  const side = new Path2D('M-60 -11L-62 -38Q-61.4 -44.6 -56 -45.4L-37 -50.6L-26.6 -75Q-25 -79 -20.6 -79H26Q30.6 -79 32.6 -75.4L48 -50L72 -48Q79 -47 79.6 -41L80.6 -14Q80.6 -8.6 75 -8.6H-56.6Q-60 -8.6 -60 -11Z');
  c.fillStyle = lgrad(c, 0, -79, 0, -8, [[0, lit], [0.4, lit], [0.52, enamel], [0.8, low], [1, shade]]);
  c.fill(side);
  c.save();
  c.clip(side);
  c.fillStyle = lgrad(c, 40, 0, 82, 0, [[0, css(low, 0)], [1, css(shade, 0.6)]]);
  c.fillRect(40, -50, 44, 44);
  // The shoulder catches the light and shades what is under it.
  fill(k.paper, [-60, -44], [-37, -49.4], [79, -46.6], [79, -45], [-37, -47.8], [-60, -42.6]);
  fill(css(shade, 0.5), [-61, -42.6], [-37, -47.6], [80, -45], [80, -42.6], [-37, -44.6], [-61, -40]);
  fill(stripe, [-62, -36.4], [81, -34.6], [81, -30], [-62, -31.4]);
  fill(mixs(stripe, k.lampLight, 0.8), [-62, -36.4], [81, -34.6], [81, -33.6], [-62, -35.4]);
  fill(dusk, [-62, -30.2], [81, -28.8], [81, -27.4], [-62, -28.6]);
  // Two windows on a lit cab. The driver's tail fills the back seat.
  const cab = new Path2D();
  for (const pts of [
    [[-31.6, -52.6], [-22.6, -74.4], [-2, -74.6], [-2, -52.4]],
    [[4, -52.4], [4, -74.6], [25, -74.6], [40.6, -51.6]],
  ] as Pt[][])
    cab.addPath(polyPath(pts));
  c.strokeStyle = deep;
  c.lineWidth = 3.4;
  c.stroke(cab);
  c.fillStyle = fall(-76, -52, pane, glass);
  c.fill(cab);
  c.save();
  c.clip(cab);
  pool(c, 2, -49, 44, 15, k.windowWarm, 0.5);
  if (o.driver !== null) paintFolk(c, R, -8, -31, 0.42, { fur: o.driver ?? 'tan', face: -1, air: glass });
  c.fillStyle = css(deep, 0.9);
  c.fill(rr(-31, -56, 4, 9, 2));
  fill(css(flash, 0.26), [-8, -76], [-3, -76], [-15, -50], [-20, -50]);
  fill(css(flash, 0.4), [22, -76], [30, -76], [18, -50], [10, -50]);
  fill(css(flash, 0.26), [33, -76], [36, -76], [24, -50], [21, -50]);
  c.restore();
  // Doors, a handle each, an acorn on the first, vents over the back wheel, a lamp on the tail.
  const seams = 'M-33.4 -47V-22M1 -48.6V-13.4M1 -13.4H-22M43.4 -47L36 -30M1 -13.4H23M-52 -45.8L-54 -40';
  line(seams, seam, 1.15);
  c.save();
  c.translate(1.1, 0.5);
  line(seams, css(k.paper, 0.6), 0.5);
  c.restore();
  for (const x of [-8.4, 8]) {
    c.fillStyle = seam;
    c.fill(rr(x - 1, -43.4, 9.4, 4, 1.6));
    c.fillStyle = k.paper;
    c.fill(rr(x, -43, 7.4, 1.8, 0.8));
  }
  c.fillStyle = dusk;
  c.fill(ell(-15, -21.4, 6.8, 6.8));
  c.fillStyle = stripe;
  c.fill(new Path2D('M-18.6 -22.4C-18.6 -18.6 -16.6 -16.6 -15 -15.8C-13.4 -16.6 -11.4 -18.6 -11.4 -22.4Z'));
  c.fillStyle = k.lampLight;
  c.fill(new Path2D('M-19.4 -22.4C-19.2 -25.4 -17 -26.4 -15 -26.4C-13 -26.4 -10.8 -25.4 -10.6 -22.4ZM-15.6 -28H-14.4V-26H-15.6Z'));
  c.fillStyle = seam;
  for (let i = 0; i < 3; i++) c.fill(rr(54, -43.6 + 2.6 * i, 13, 1.3, 0.6));
  c.fillStyle = tail;
  c.fill(rr(74, -44, 7, 9, 2));
  c.fillStyle = k.lampLight;
  c.fill(rr(76, -42.4, 3, 4, 1));
  c.restore();
  // The roof, its rack and what it carries.
  fill(k.paper, [-50.6, -81.4], [-24.6, -78.2], [30, -78.4], [8, -82.2]);
  fill(low, [-24.6, -78.2], [30, -78.4], [31.6, -76.8], [-25.6, -76.4]);
  if (o.load ?? true) {
    const box = (x: number, y: number, w: number, h: number, col: string) => {
      fill(mixs(col, deep, 0.5), [x, y], [x, y - h], [x - 8, y - h - 1.6], [x - 8, y - 1.6]);
      fill(mixs(col, k.paper, 0.5), [x, y - h], [x - 8, y - h - 1.6], [x + w - 8, y - h - 1.8], [x + w, y - h]);
      fill(fall(y - h, y, mixs(col, k.paper, 0.16), col), [x, y], [x, y - h], [x + w, y - h], [x + w, y]);
    };
    box(-6, -80, 17, 11, crate);
    for (const x of [-2, 6]) fill(stripe, [x, -80], [x, -91], [x + 2, -91], [x + 2, -80]);
    box(13.6, -80, 12, 7.6, enamel);
    c.fillStyle = roll;
    c.fill(rr(8, -96.6, 20, 7.4, 3.7));
    c.fillStyle = mixs(roll, k.lampLight, 0.6);
    c.fill(rr(10, -96.2, 17, 2, 1));
    c.fillStyle = mixs(roll, deep, 0.5);
    c.fill(ell(9.6, -92.9, 2.5, 3.6));
  }
  line('M-24 -85.4H30M-22 -85.4V-78.6M2 -85.4V-78.6M28 -85.4V-78.6', deep, 2.4);
  line('M-24 -85.8H30', low, 1.1);
  // Four lamps along its front edge, and the beacon on its foot.
  fill(deep, [-50, -87.4], [-25, -84.6], [-25, -78.6], [-50, -81.8]);
  for (let i = 0; i < 4; i++) {
    const x = -47 + i * 6.3,
      y = -84.4 + i * 0.72;
    c.fillStyle = low;
    c.fill(ell(x, y, 2.7, 2.5));
    c.fillStyle = k.lampLight;
    c.fill(ell(x - 0.3, y, 1.9, 1.8));
  }
  c.fillStyle = deep;
  c.fill(rr(-19.4, -90, 9, 12, 1.6));
  c.fillStyle = k.led;
  c.fill(rr(-18.6, -96, 7.4, 7.6, 3.4));
  c.fillStyle = k.lampLight;
  c.fill(rr(-17, -95, 2.2, 5, 1.1));
  c.fillStyle = deep;
  c.fill(rr(AERIAL[0] - 2.4, AERIAL[1] - 2, 5, 6, 1.4));
  // Wells for the wheels, under squared arches.
  for (const x of [-AXLE, AXLE]) {
    c.fillStyle = tyre;
    c.beginPath();
    c.arc(x, 0, 24.6, Math.PI, 0);
    c.lineTo(x + 24.6, 3);
    c.lineTo(x - 24.6, 3);
    c.fill();
    c.fillStyle = fall(-29, -5, guard, dusk);
    c.fill(new Path2D(`M${x - 31} -5L${x - 28.4} -18L${x - 18} -29H${x + 18}L${x + 28.4} -18L${x + 31} -5H${x + 24}A24 24 0 0 0 ${x - 24} -5Z`));
    fill(low, [x - 28.4, -18], [x - 18, -29], [x + 18, -29], [x + 28.4, -18], [x + 27, -17.4], [x + 17.2, -27.2], [x - 17.2, -27.2], [x - 27, -17.4]);
    c.fillStyle = deep;
    for (const u of [-24.6, -13, 0, 13, 24.6]) c.fill(ell(x + u, Math.abs(u) > 20 ? -15.4 : -24.8, 1.1, 1.1));
  }
  // The step between them.
  fill(dusk, [-20, -12.6], [20, -12.6], [18, -5.6], [-18, -5.6]);
  fill(low, [-20, -12.6], [20, -12.6], [19.6, -11.2], [-19.6, -11.2]);
  c.fillStyle = stripe;
  c.fill(rr(-13, -9.6, 9, 2, 1));
  c.fill(rr(4, -9.6, 9, 2, 1));
  // The face: a grille of upright slots between two lamps, and a bumper with a winch.
  const at = (u: number, v: number): Pt => [lerp(-88.6, -61.4, u), lerp(-42.4 + 3.4 * u, -15 + 3.6 * u, v)];
  fill(deep, at(0.05, 0.14), at(0.95, 0.12), at(0.95, 0.66), at(0.05, 0.66));
  for (let i = 0; i < 5; i++) {
    const u = 0.35 + 0.068 * i;
    fill(i % 2 ? guard : shade, at(u, 0.2), at(u + 0.03, 0.2), at(u + 0.03, 0.6), at(u, 0.6));
  }
  for (const u of [0.19, 0.83]) {
    const [x, y] = at(u, 0.4);
    for (const [rx, ry, col] of [[4.9, 5.8, low], [3.9, 4.7, deep], [3.3, 4, k.windowWarm]] as const) {
      c.fillStyle = col;
      c.fill(ell(x, y, rx, ry));
    }
    c.fillStyle = k.paper;
    c.fill(ell(x - 0.5, y - 0.4, 1.9, 2.5));
  }
  fill(stripe, at(0, 0.7), at(1, 0.7), at(1, 0.8), at(0, 0.8));
  fill(fall(-19, -6, guard, deep), [-94, -18.6], [-58, -14], [-58, -5.4], [-93, -9.4]);
  fill(low, [-94, -18.6], [-58, -14], [-58, -12.6], [-94, -17]);
  fill(dusk, [-58, -14], [-49, -14.6], [-52, -6], [-58, -5.4]);
  c.fillStyle = deep;
  c.fill(rr(-82, -15, 13, 7.4, 2));
  c.fillStyle = stripe;
  c.fill(rr(-80, -13.4, 9, 4.2, 1.6));
  c.fillStyle = tail;
  for (const x of [-90, -64]) c.fill(rr(x, x < -80 ? -13.6 : -10.6, 3, 4.6, 1.2));
  c.restore();
}

/** What a spring answers `t` seconds after a push. */
const answer = (t: number, hz: number, damp: number) => {
  const w = TAU * hz,
    d = w * Math.sqrt(1 - damp * damp);
  return (Math.exp(-damp * w * t) * Math.sin(d * t)) / d;
};
/** A spring's give at time t when `push` is what moves its foot. */
const spring = (push: (time: number) => number, t: number, hz: number, damp: number, n: number) => {
  const step = 2.6 / (damp * TAU * hz) / n;
  let x = 0;
  for (let i = 0; i < n; i++) x += push(t - (i + 0.5) * step) * answer((i + 0.5) * step, hz, damp) * step;
  return x;
};

export interface RoverOptions extends RoverPaint {
  scale?: number;
  /** Which way it faces: −1 left (default) or 1 right. */
  face?: 1 | -1;
  /** The dust it throws and the colour of its prints. */
  dust?: string;
  res?: number;
}
export interface Ride {
  t: number;
  s: number;
  /** Units a second along the road. */
  speed: number;
  /** The body on its springs. Use `frame.point` for anything fixed to it. */
  frame: Attachment;
  wheels: { x: number; y: number; rot: number; contact: { x: number; y: number }; tangent: number }[];
  /** The lamp on the roof. */
  beacon: Pt;
  place: (t: number) => number;
}

/** A rover on its road, a path across the ground from left to right. `ride(place, t)` puts it `place(t)` units along;
 * decrease that to drive left. Draw it after the ground and before what stands in front. Everything that moves comes
 * from `place`: the wheels, the dip as it brakes, the aerial, the dust and the prints. */
export class Rover {
  private body: Art;
  private wheel: Art;
  private prints: Art;
  private x0: number;
  private s: number;
  private face: number;
  private dust: string;
  constructor(
    private R: Rig,
    readonly road: Path,
    private o: RoverOptions = {}
  ) {
    const res = o.res ?? 1.9,
      s = (this.s = o.scale ?? 1),
      k = R.c;
    this.face = -(o.face ?? -1);
    this.dust = o.dust ?? mixs(k.regolith, k.paper, 0.3);
    this.body = bakeAt(200, 126, 102, 106, (c) => paintRover(c, R, o), { res: res * s });
    this.wheel = bakeAt(54, 54, 27, 27, (c) => paintWheel(c, R, RADIUS, { rim: mixs(k.metalLit, k.paper, 0.4), accent: o.stripe ?? k.windowWarm, tread: 13 }), { res: res * s * 1.05 });
    // Two lines of prints, the far one closer to its neighbour in the distance.
    const xs = road.pts.map((p) => p.x),
      ys = road.pts.map((p) => p.y),
      x0 = (this.x0 = Math.min(...xs) - 20),
      y0 = Math.min(...ys) - 20 * s,
      ink = mixs(k.regolithShade, k.rock, 0.6);
    this.prints = bakeAt(Math.max(...xs) - x0 + 20, Math.max(...ys) - y0 + 12 * s, -x0, -y0, (c) => {
      const dark = new Path2D(),
        pale = new Path2D();
      for (const [off, w, h] of [[-9.6, 7, 1.3], [0.6, 8, 1.7]] as const)
        for (let d = 0; d < road.len; d += 5.2 * s) {
          const p = road.at(d);
          for (const [path, dy] of [[dark, 0], [pale, h * 0.9 * s]] as const)
            path.addPath(polyPath([[p.x - w * 0.5 * s, p.y + (off + h) * s + dy], [p.x - w * 0.2 * s, p.y + (off - h) * s + dy], [p.x + w * 0.2 * s, p.y + (off - h) * s + dy], [p.x - 0.1 * w * s, p.y + (off + h) * s + dy]]));
        }
      c.fillStyle = css(this.dust, 0.5);
      c.fill(pale);
      c.fillStyle = css(ink, 0.62);
      c.fill(dark);
    }, { res: 1.2, rim: 0 });
  }

  ride(place: (t: number) => number, t: number): Ride {
    const { road, s: k, face } = this,
      s = place(t),
      e = 1 / 24,
      speed = (place(t + e) - place(t - e)) / (2 * e);
    // Stones under the wheels. The body feels half of it, later.
    const rough = (d: number, v: number) => 1.7 * k * smoothstep(20, 220, Math.abs(v)) * Math.max(0, noise1(d / (13 * k), 5)),
      push = (u: number) => (place(u + e) - 2 * place(u) + place(u - e)) / (e * e);
    const wheels = [-1, 1].map((i) => {
      const w = road.roll(s + i * AXLE * k, RADIUS * k);
      return { ...w, y: w.y - rough(s + i * AXLE * k, speed) };
    });
    const [a, b] = [wheels[0]!, wheels[1]!],
      late = place(t - 0.07),
      heave = 0.4 * (rough(late - AXLE * k, speed) + rough(late + AXLE * k, speed)),
      slope = Math.atan2(b.contact.y - a.contact.y, b.contact.x - a.contact.x),
      dip = clamp(-0.0058 * spring(push, t, 1.55, 0.34, 14), -0.085, 0.085);
    const frame = new Attachment([(a.x + b.x) / 2, (a.contact.y + b.contact.y) / 2 - RADIUS * k - heave], slope + dip, k);
    return { t, s, speed, frame, wheels, beacon: frame.point([face * MAST[0], MAST[1]]), place };
  }

  /** `lights` 0..1. `from`: where on the road its prints begin (default the end behind it). */
  draw(st: Stage, r: Ride, o: DrawOpts & { lights?: number; from?: number } = {}) {
    const { s: k, face, road, R } = this,
      { lights = 1, from, ...layer } = o,
      on = clamp(lights) * (o.alpha ?? 1),
      p = R.c,
      { frame, wheels } = r;
    // Its prints, as far as it has come.
    const back = from ?? (face > 0 ? road.len : 0),
      u = (d: number) => (road.at(d).x - this.x0) / this.prints.w,
      ends = [u(r.s), u(back)].sort((a, b) => a - b) as [number, number];
    if (ends[1] - ends[0] > 0.002) st.sprite(this.prints, 0, 0, { ...layer, crop: [clamp(ends[0]), 0, clamp(ends[1]), 1], rim: 0 });
    const [x, y] = frame.point([-face * 14, RADIUS]);
    st.contact(x, y - 1 * k, 236 * k, 30 * k, { ...layer, rot: frame.angle, alpha: 0.9 * (o.alpha ?? 1) });
    st.glow(...frame.point([-face * 150, RADIUS + 3]), 92 * k, p.lampLight, { ...layer, ry: 13 * k, alpha: on * 0.8, gain: 0.8 });
    this.puffs(st, r, layer, false);
    st.sprite(this.body, ...frame.pivot, { ...layer, rot: frame.angle, sx: face * k, sy: k });
    for (const w of wheels) {
      st.contact(w.contact.x, w.contact.y, 60 * k, 8 * k, { ...layer, alpha: 0.92 * (o.alpha ?? 1), rot: w.tangent });
      st.sprite(this.wheel, w.x, w.y, { ...layer, rot: w.rot, scale: k });
    }
    // The aerial goes on swinging after the rest has stopped.
    const e = 1 / 24,
      sway = clamp(-0.0105 * spring((u) => (r.place(u + e) - 2 * r.place(u) + r.place(u - e)) / (e * e), r.t, 2.1, 0.11, 34), -0.7, 0.7),
      root = frame.point([face * AERIAL[0], AERIAL[1]]),
      whip: { x: number; y: number; w: number }[] = [];
    let [ax, ay] = root;
    for (let i = 0; i <= 9; i++) {
      whip.push({ x: ax, y: ay, w: 1 - 0.55 * (i / 9) });
      const a = frame.angle + face * 0.1 + sway * (i / 9) ** 1.4;
      ax += 6.4 * k * Math.sin(a);
      ay -= 6.4 * k * Math.cos(a);
    }
    st.line(whip, 1.8 * k, mixs(p.metalLit, p.paper, 0.4), layer);
    st.disc(ax, ay, 2.1 * k, p.led, layer);
    this.puffs(st, r, layer, true);
    st.glow(...r.beacon, 21 * k, p.led, { ...layer, alpha: on * (0.57 + 0.43 * Math.sin(r.t * 14)), gain: 3.4 });
    st.glow(...frame.point([-face * 83, -31]), 34 * k, p.lampLight, { ...layer, alpha: on, gain: 1.29 });
    for (const [lx, ly] of [[-83.6, -31.2], [-66, -29]] as const) st.disc(...frame.point([face * lx, ly]), 2.6 * k, p.paper, { ...layer, alpha: on, gain: 2.7 });
  }

  /** Dust off the treads. It has no air to hang in, so each grain flies its own arc and falls, and a low veil of the
   * finest lies along the track a moment longer. */
  private puffs(st: Stage, r: Ride, layer: DrawOpts, near: boolean) {
    const { s: k, road, dust } = this,
      e = 1 / 24,
      speed = (u: number) => (r.place(u + e) - r.place(u - e)) / (2 * e),
      a = layer.alpha ?? 1;
    if (!near)
      for (let j = 0; j < 14; j++) {
        const step = 0.075,
          born = (Math.floor(r.t / step) - j) * step,
          age = r.t - born,
          v = speed(born),
          go = smoothstep(40, 260, Math.abs(v)) * smoothstep(1.02, 0.2, age) * smoothstep(0, 0.09, age);
        if (go <= 0.02) continue;
        const at = road.at(r.place(born) - Math.sign(v) * (AXLE + 14) * k),
          size = (15 + 24 * age) * k * (0.8 + 0.5 * hash(j, Math.round(born / step)));
        st.disc(at.x - v * 0.1 * age, at.y - (3 + 8 * age) * k, size, dust, { ...layer, ry: size * 0.4, feather: size * 0.8, alpha: 0.24 * go * a });
      }
    const step = 0.02,
      first = Math.floor(r.t / step);
    for (let j = 0; j < 46; j++) {
      const n = first - j,
        born = n * step,
        age = r.t - born,
        v = speed(born),
        go = smoothstep(24, 230, Math.abs(v));
      if (go <= 0.02) continue;
      for (const i of [-1, 1]) {
        if (hash(n, i, 3) > 0.5 !== near) continue;
        const u = (q: number) => hash(n, i, q),
          at = road.at(r.place(born) + i * AXLE * k - Math.sign(v) * 12 * k),
          x = at.x - v * (0.02 + 0.2 * u(5)) * age,
          fall = (-(30 + 96 * u(7) ** 1.6) * go * age + 118 * age * age) * k;
        if (fall > 3 * k) continue;
        const size = (0.8 + 3.2 * u(9) ** 3) * k * (0.7 + 0.7 * age);
        st.disc(x, at.y + (near ? 1 : -5) * k + fall, size, dust, { ...layer, feather: size * 0.7, alpha: go * a * (0.45 + 0.5 * u(11)) * smoothstep(0.92, 0.3, age) * smoothstep(0, 0.04, age) });
      }
    }
  }
}
