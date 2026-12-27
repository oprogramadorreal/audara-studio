// What stands behind a gallery's rails: racks in their niches, lit rooms with someone at work, and the deep hall seen
// where the wall is open. A bay is 300 units wide and as tall as its storey, so nothing in it stretches. Distance is a
// matter of colour: the middle of the hall sinks into blue air and its sides stay dark and clear.
import { lerp, mulberry32 } from '../engine/util';
import { polyPath, rr } from './art';
import { css, mixs } from './color';
import { pool, strip, type C2 } from './finish';
import type { Rig } from './light';
import { FUR } from './palette';
import { ell, lgrad, paintBookRow, paintLeaf } from './props';
import { paintReadout } from './readout';
import { paintOpening, paintWorkstation } from './worktop';

/** `view` is an open bay: the deep hall shows between its pillars. `window` leaves the glass clear for the scene. */
export type Bay = 'racks' | 'offices' | 'lab' | 'window' | 'view';
/** A light that blinks once in a while, in the bay's units. */
export type Lamp = { x: number; y: number; seed: number; warm: boolean };

/** The air standing in the hall. */
export const hallAir = (R: Rig) => mixs(R.c.towerHaze, R.c.skyLow, 0.5);

export interface FolkOptions {
  /** `sit` at a desk, `stand` in profile, or `back`, looking away with the tail over the back. */
  pose?: 'sit' | 'stand' | 'back';
  fur?: keyof typeof FUR;
  /** 1 faces right, −1 left. */
  face?: 1 | -1;
  /** How far it has sunk into `air`, 0..1. */
  far?: number;
  air?: string;
}

/** A small squirrel for a lit window or a far balcony, about 100 units tall and too small to act. Origin between its
 * feet, or under the seat. For anyone who moves, draw a real `Squirrel`. */
export function paintFolk(c: C2, R: Rig, x: number, y: number, s: number, o: FolkOptions = {}) {
  const f = FUR[o.fur ?? 'amber'],
    pose = o.pose ?? 'sit',
    air = o.air ?? hallAir(R),
    sink = 0.05 * R.night + (o.far ?? 0) * 0.8;
  const [base, lit, shade, deep, cream] = [f.base, f.light, f.shade, f.deep, f.cream].map((q) => mixs(q, air, sink)) as [
    string, string, string, string, string,
  ];
  const ink = mixs('#1A1020', air, sink);
  const up = pose === 'sit' ? 0 : 17;
  const path = (d: string) => new Path2D(d);
  c.save();
  c.translate(x, y);
  c.scale(s * (o.face ?? 1), s);
  const tail = () => {
    const p = path('M-6 0C-2-32-10-52-11-68C-13-101-60-108-71-77C-77-55-55-42-45-55C-37-33-41-9-27 0Z');
    c.fillStyle = base;
    c.fill(p);
    c.save();
    c.clip(p);
    c.fillStyle = lit;
    c.fill(path('M-11-68C-13-101-60-108-71-77C-64-91-32-91-28-66C-26-50-24-22-18 0L-6 0C-2-32-10-52-11-68Z'));
    c.fillStyle = shade;
    c.fill(path('M-73-70C-70-84-50-84-47-68C-46-56-60-50-66-58Z'));
    c.fill(path('M-45-55C-37-33-41-9-27 0L-20 0C-32-14-30-38-40-60Z'));
    c.restore();
  };
  if (pose === 'back') {
    c.fillStyle = shade;
    c.fill(path('M-17 0C-24-30-16-52 0-54C16-52 24-30 17 0Z'));
    c.fillStyle = deep;
    for (const u of [-11, 11]) c.fill(path(`M${u - 7}-84C${u - 7}-98 ${u - 2}-104 ${u}-106C${u + 3}-102 ${u + 7}-96 ${u + 7}-84Z`));
    c.fillStyle = base;
    c.fill(ell(0, -72, 20, 18));
    c.translate(24, -2);
    c.scale(0.94, 0.86);
    tail();
    c.restore();
    return;
  }
  c.translate(-8, 0);
  tail();
  c.translate(8, 0);
  c.fillStyle = shade;
  c.fill(path(`M4 ${-88 - up}C4 ${-100 - up} 8 ${-106 - up} 12 ${-108 - up}C16 ${-103 - up} 18 ${-96 - up} 17 ${-86 - up}Z`));
  c.fillStyle = base;
  if (up) {
    c.fill(path('M-13-8C-17-38-8-62 5-66L20-64C28-46 26-18 21-6Z'));
    c.fill(ell(6, -10, 17, 12));
    c.fillStyle = shade;
    c.fill(rr(-6, -7, 17, 7, 3.4));
    c.fill(rr(8, -7, 19, 7, 3.4));
  } else {
    c.fill(path('M-14 0C-18-26-8-46 5-50L20-48C28-34 27-12 24 0Z'));
    c.fillStyle = lit;
    c.fill(ell(12, -10, 19, 12));
    c.fillStyle = shade;
    c.fill(rr(16, -6, 20, 7, 3.4));
  }
  c.fillStyle = cream;
  c.fill(path(`M14 ${-46 - up}C27 ${-40 - up} 28 ${-22 - up * 0.7} 23 ${-14 - up * 0.4}C16 ${-22 - up * 0.6} 13 ${-34 - up} 14 ${-46 - up}Z`));
  c.strokeStyle = base;
  c.lineWidth = 8.5;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(6, -38 - up);
  c.quadraticCurveTo(14, -24 - up, up ? 27 : 36, -29 - up);
  c.stroke();
  // Head, muzzle and the near ear.
  c.fillStyle = base;
  c.fill(ell(14, -68 - up, 21, 18.5));
  c.fill(path(`M-4 ${-80 - up}C-6 ${-94 - up} -3 ${-103 - up} 1 ${-108 - up}C7 ${-101 - up} 10 ${-94 - up} 9 ${-82 - up}Z`));
  c.fillStyle = deep;
  c.fill(path(`M-1 ${-83 - up}C-2 ${-93 - up} 0 ${-98 - up} 1.6 ${-101 - up}C5 ${-96 - up} 6 ${-91 - up} 5.6 ${-83 - up}Z`));
  c.fillStyle = cream;
  c.fill(path(`M13 ${-55 - up}C10 ${-64 - up} 20 ${-68 - up} 27 ${-67 - up}C37 ${-67 - up} 41 ${-61 - up} 37 ${-56 - up}C32 ${-49 - up} 18 ${-48 - up} 13 ${-55 - up}Z`));
  c.fill(ell(23, -72 - up, 6.4, 7.8));
  c.fillStyle = ink;
  c.fill(ell(24.6, -71.6 - up, 4.2, 5.8));
  c.fill(ell(37.4, -63.6 - up, 3, 2.3));
  c.restore();
}

/** The tones of one bay, sunk `air` of the way into the hall. */
function tones(R: Rig, air: number) {
  const k = R.c,
    haze = hallAir(R),
    sink = (col: string, keep = 1) => mixs(col, haze, 0.46 * air * keep);
  const body = mixs(k.struct, k.metal, 0.42);
  return {
    air,
    haze,
    sink,
    deep: sink(mixs(k.structDeep, k.struct, 0.35), 0.8),
    rack: sink(mixs(k.struct, k.structDeep, 0.35)),
    unit: sink(mixs(k.struct, k.metal, 0.46)),
    body: sink(body),
    face: sink(mixs(body, k.structLit, 0.2)),
    edge: sink(mixs(k.metalLit, k.structLit, 0.35), 0.8),
    warm: mixs(mixs(k.led, k.windowWarm, 0.36), haze, 0.16 * air),
    cool: mixs(k.slot, haze, 0.16 * air),
    dim: sink(mixs(k.slotDim, k.struct, 0.5)),
    off: sink(mixs(k.slotOff, k.structLit, 0.36)),
  };
}
type Tones = ReturnType<typeof tones>;

/** The lights of a wall of machines, gathered by colour: a bay has hundreds, and each tone goes down as one shape. */
type Lights = Record<'unit' | 'groove' | 'edge' | 'off' | 'dim' | 'cool' | 'warm', Path2D>;
const lightsOf = (): Lights => ({ unit: new Path2D(), groove: new Path2D(), edge: new Path2D(), off: new Path2D(), dim: new Path2D(), cool: new Path2D(), warm: new Path2D() });
/** What can stand in a cabinet, 58 wide: how high it is and how it is drawn. A shelf holds two to four of a kind
 * before the next one starts, as people fill them. */
const UNITS: readonly (readonly [height: number, paint: (q: Lights, x: number, y: number, rnd: () => number, warm: boolean) => void])[] = [
  // Blades standing side by side, a light on top of each.
  [31, (q, x, y, rnd, warm) => {
    for (let i = 0; i < 6; i++) {
      const u = x + 3 + i * 8.9;
      q.unit.rect(u, y + 1, 7.4, 28);
      q.edge.rect(u, y + 1, 1, 28);
      (rnd() < 0.72 ? (warm ? q.warm : q.cool) : q.off).rect(u + 1.8, y + 4, 4, 4.4);
      q.groove.rect(u + 1.8, y + 13, 4, 11);
    }
  }],
  // A switch: two rows of ports.
  [17, (q, x, y, rnd, warm) => {
    q.unit.rect(x + 2, y + 1, 54, 14.6);
    for (let i = 0; i < 16; i++) (rnd() < 0.62 ? (rnd() < 0.84 === warm ? q.warm : q.cool) : q.off).rect(x + 5 + (i % 8) * 6.2, y + 3.4 + (i > 7 ? 5.8 : 0), 4.3, 3.9);
  }],
  // Chunky status blocks, the light seen from across the hall.
  [15, (q, x, y, rnd, warm) => {
    q.unit.rect(x + 2, y + 1, 54, 12.6);
    q.edge.rect(x + 2, y + 1, 54, 0.9);
    const n = 1 + Math.floor(3 * rnd());
    for (let i = 0; i < 4; i++) (i < n ? (warm ? q.warm : q.cool) : q.dim).rect(x + 5 + i * 9.4, y + 4.2, 7.6, 6.2);
    q.cool.rect(x + 49, y + 4.2, 3.6, 2.6);
    q.off.rect(x + 49, y + 8, 3.6, 2.6);
  }],
  // Drawers of disks, one light at the end of each.
  [25, (q, x, y, rnd, warm) => {
    for (let i = 0; i < 6; i++) {
      const u = x + 2 + (i % 2) * 27.4, v = y + 1 + Math.floor(i / 2) * 7.8;
      q.unit.rect(u, v, 26, 6.4);
      q.off.rect(u + 3, v + 2.4, 13, 1.7);
      (rnd() < 0.7 ? (warm ? q.warm : q.cool) : q.dim).rect(u + 20.4, v + 1.6, 3.6, 3.2);
    }
  }],
  // A slim server at rest.
  [10, (q, x, y, rnd) => {
    q.unit.rect(x + 2, y + 1, 54, 8);
    (rnd() < 0.7 ? q.cool : q.warm).rect(x + 5, y + 3.2, 3.6, 3.6);
    q.off.rect(x + 11, y + 4.2, 12 + 20 * rnd(), 1.7);
  }],
];
/** Cabinets of machines in their recess, each under one bright header, with now and then a tall display among them. */
function racks(c: C2, R: Rig, t: Tones, h: number, top: number, seed: number, lamps: Lamp[]) {
  const rnd = mulberry32(seed), foot = h + 4, head = top + 16, tall = foot - head;
  c.fillStyle = lgrad(c, 0, top, 0, h, [[0, t.deep], [0.3, mixs(t.deep, t.body, 0.5)], [1, t.body]]);
  c.fillRect(-1, 0, 302, h + 14);
  if (tall < 60) return;
  const q = lightsOf(), x0 = 40, w = 58, step = 64.6, show = rnd() < 0.3 && tall > 180 ? (rnd() < 0.5 ? 0 : 2) : -1, heads: [number, string][] = [];
  c.fillStyle = css(t.deep, 0.9);
  c.fill(rr(x0 - 6, head - 7, 262, tall + 20, 5));
  for (let j = 0; j < 4; j++) {
    const x = x0 + j * step;
    if (j === show) {
      display(c, R, t, x, head, w + step, tall - 14, seed);
      j++;
      continue;
    }
    c.fillStyle = lgrad(c, x, 0, x + w, 0, [[0, mixs(t.rack, t.edge, 0.34)], [0.05, t.rack], [0.92, t.rack], [1, mixs(t.rack, t.edge, 0.16)]]);
    c.fill(rr(x, head, w, tall + 8, 2.4));
    let warm = rnd() < 0.4;
    heads.push([x, rnd() < 0.78 ? t.cool : t.warm]);
    for (let y = head + 17; y < foot - 12; ) {
      // The same unit over and over for a shelf, then a gap for the air.
      const [high, paint] = UNITS[Math.floor(rnd() ** 1.15 * UNITS.length)]!, n = high > 20 ? 1 + Math.floor(2.4 * rnd()) : 2 + Math.floor(3 * rnd());
      if (rnd() < 0.3) warm = !warm;
      for (let i = 0; i < n && y + high < foot - 4; i++, y += high) paint(q, x, y, rnd, warm);
      if (rnd() < 0.12) lamps.push({ x: x + w - 6.5, y: y - 6, seed: seed * 7 + j + y, warm: false });
      q.groove.rect(x + 2, y + 1.4, w - 4, 2.4);
      y += 5.5;
      if (y > foot - 24) break;
    }
  }
  for (const [tone, p] of [[t.unit, q.unit], [t.deep, q.groove], [css(t.edge, 0.4), q.edge], [t.off, q.off], [t.dim, q.dim], [t.cool, q.cool], [t.warm, q.warm]] as const) { c.fillStyle = tone; c.fill(p); }
  for (const [x, tone] of heads) {
    pool(c, x + w / 2, head + 8, w * 0.8, 24, tone, 0.5);
    c.fillStyle = tone;
    c.fillRect(x + 4, head + 5, w - 8, 6.4);
    c.fillStyle = css(mixs(tone, '#FFFFFF', 0.6), 0.85);
    c.fillRect(x + 4, head + 5.6, w - 8, 2.2);
  }
}
/** A tall screen built in among the cabinets. */
function display(c: C2, R: Rig, t: Tones, x: number, y: number, w: number, h: number, seed: number) {
  const k = R.c;
  c.fillStyle = k.bezel;
  c.fill(rr(x, y, w, h, 7));
  c.fillStyle = lgrad(c, 0, y, 0, y + h, [[0, k.screen], [1, mixs(k.screen, k.screenGlow, 0.24)]]);
  c.fill(rr(x + 4, y + 4, w - 8, h - 8, 4));
  c.save();
  c.translate(x + 4, y + 4);
  const tall = Math.min(h - 8, (w - 8) * 2);
  paintReadout(c, R, w - 8, tall, { diagram: seed % 2 ? 'orbit' : 'network', seed });
  c.restore();
  pool(c, x + w / 2, y + h * 0.4, w * 0.85, h * 0.56, k.slot, 0.26);
  c.strokeStyle = css(t.edge, 0.5);
  c.lineWidth = 1.4;
  c.stroke(rr(x, y, w, h, 7));
}
/** The pier between two bays, with a warm lamp down it on every other one. */
function pier(c: C2, R: Rig, t: Tones, h: number, top: number, seed: number) {
  const k = R.c, rnd = mulberry32(seed * 13 + 5), wide = 30;
  c.fillStyle = lgrad(c, 0, 0, wide + 4, 0, [[0, t.deep], [0.2, mixs(t.deep, t.body, 0.7)], [0.34, t.face], [0.74, t.body], [1, t.deep]]);
  c.fillRect(-2, 0, wide + 6, h + 12);
  c.fillStyle = css(t.edge, 0.55);
  c.fillRect(8.6, 0, 1.8, h + 12);
  c.fillStyle = mixs(t.deep, t.body, 0.3);
  c.fillRect(-2, top + (h - top) * 0.78, wide + 6, 3.4);
  if (rnd() > 0.62) return;
  const y = top + 24, long = Math.min(52 + 86 * rnd(), (h - top) * 0.42), lamp = k.windowWarm;
  // Its light stays off the bay before, which may be open to the hall.
  c.save();
  c.beginPath();
  c.rect(-2, 0, 304, h + 14);
  c.clip();
  pool(c, 18, y + long * 0.4, 84, 40 + long * 0.8, lamp, 0.42);
  c.restore();
  strip(c, 3, y, 28, 7.6, mixs(k.led, k.lampLight, 0.46), k.paper);
  strip(c, 13.4, y + 5, 7.4, long, mixs(k.led, k.lampLight, 0.46), k.paper);
}

/** A desk with a screen on it, from the side. Origin on the floor under the middle of the desk. */
function desk(c: C2, R: Rig, t: Tones, x: number, y: number, dir: 1 | -1, glow: string) {
  const k = R.c,
    top = mixs(t.face, t.edge, 0.3);
  c.save();
  c.translate(x, y);
  c.scale(dir, 1);
  c.fillStyle = mixs(t.body, t.deep, 0.45);
  c.fillRect(-30, -31, 6, 31);
  c.fillRect(8, -31, 26, 31);
  c.fillStyle = css(t.edge, 0.3);
  c.fillRect(12, -24, 18, 1.4);
  c.fillRect(12, -14, 18, 1.4);
  c.fillStyle = top;
  c.fill(rr(-38, -35, 78, 5, 1.6));
  c.fillStyle = t.deep;
  c.fillRect(15, -43, 6, 9);
  c.fill(rr(8, -36.6, 20, 2.4, 1));
  pool(c, 4, -58, 44, 34, glow, 0.42);
  const screen = polyPath([[-4, -80], [27, -74], [29, -43], [-3, -46]]);
  c.fillStyle = k.bezel;
  c.fill(polyPath([[-7, -83], [30, -76.5], [32, -40.6], [-6, -43.4]]));
  c.fillStyle = lgrad(c, 0, -80, 0, -43, [
    [0, mixs(glow, '#FFFFFF', 0.28)],
    [1, mixs(glow, k.screenGlow, 0.5)],
  ]);
  c.fill(screen);
  c.fillStyle = css('#FFFFFF', 0.5);
  for (const [u, v, w] of [[2, -72, 12], [2, -66, 17], [2, -60, 9], [4, -53, 15]] as const) c.fillRect(u, v, w, 2.2);
  c.restore();
}

/** An office chair from behind the sitter. */
function chair(c: C2, t: Tones, x: number, y: number, dir: 1 | -1) {
  c.save();
  c.translate(x, y);
  c.scale(dir, 1);
  c.fillStyle = t.deep;
  c.fillRect(3, -14, 5, 12);
  c.fill(rr(-12, -3.4, 34, 3.4, 1.6));
  c.fill(rr(-15, -21, 40, 8, 4));
  c.fillStyle = mixs(t.deep, t.body, 0.5);
  c.fill(rr(-22, -62, 15, 46, 6.5));
  c.fillStyle = css(t.edge, 0.5);
  c.fill(rr(-22, -60, 2.4, 40, 1.2));
  c.restore();
}

function pot(c: C2, R: Rig, t: Tones, x: number, y: number, s: number, seed: number) {
  const rnd = mulberry32(seed + 5),
    k = R.c,
    leaf = mixs(mixs(k.plant, k.leafTealLit, 0.4), t.haze, 0.1),
    lit = mixs(mixs(k.plantLit, k.leafTealLit, 0.3), t.haze, 0.06);
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.fillStyle = t.body;
  c.fill(polyPath([[-19, -30], [19, -30], [16, 0], [-16, 0]]));
  c.fillStyle = t.face;
  c.fill(polyPath([[5, -30], [19, -30], [16, 0], [6, 0]]));
  c.fillStyle = css(t.edge, 0.55);
  c.fillRect(-20, -32, 40, 3);
  for (const [a, len] of [[-1.05, 34], [1.0, 36], [-0.55, 47], [0.58, 45], [0.04, 54]] as const)
    paintLeaf(c, 0, -30, len * (0.9 + 0.2 * rnd()), 11, a, leaf, { lit });
  c.restore();
}

/** Who is in: a pale coat would melt into a warm wall, and a red one turns pink in the light of the screens. */
const crew = (rnd: () => number, cool: boolean) => {
  const furs = cool ? (['amber', 'golden', 'amber', 'chestnut', 'amber'] as const) : (['amber', 'coral', 'amber', 'chestnut', 'coral'] as const);
  return furs[Math.floor(rnd() * furs.length)]!;
};
/** A console room behind a gold lit frame, its screens on and as a rule someone at them. */
function lab(c: C2, R: Rig, t: Tones, h: number, top: number, seed: number) {
  const k = R.c,
    rnd = mulberry32(seed * 31 + 7),
    w = 292,
    tall = h - top - 6,
    frame = rnd() < 0.8 ? k.windowWarm : k.slot;
  c.fillStyle = lgrad(c, 0, top, 0, h, [[0, t.deep], [0.4, t.body], [1, t.face]]);
  c.fillRect(-1, 0, 302, h + 14);
  c.save();
  c.translate(4, top + 7);
  pool(c, w / 2, 14, w * 0.62, 72, frame, 0.34);
  paintOpening(c, R, w, tall, {
    edge: 21,
    radius: 54,
    light: frame,
    divisions: 2,
    glass: 0.24,
    inside: (q) => {
      const back = mixs(k.module, k.slot, 0.1);
      q.fillStyle = lgrad(q, 0, 0, 0, tall, [[0, k.structDeep], [0.2, mixs(k.structDeep, back, 0.6)], [0.62, back], [0.86, mixs(back, k.slot, 0.3)], [1, k.metal]]);
      q.fillRect(0, 0, w, tall);
      // Machines along the far wall, then a line of light under the ceiling.
      const p = lightsOf(), foot = tall * 0.86;
      for (let j = 0; j < 4; j++) {
        const x = 24 + j * 63;
        q.fillStyle = css(k.struct, 0.72);
        q.fillRect(x, 66, 58, foot - 66);
        for (let y = 76, i = Math.floor(rnd() * 5); y < foot - 34; i += 2) { const [high, paint] = UNITS[i % 5]!; paint(p, x, y, rnd, rnd() < 0.3); y += high + 4; }
      }
      q.globalAlpha *= 0.62;
      for (const [tone, path] of [[k.metal, p.unit], [k.slotOff, p.off], [k.slotDim, p.dim], [k.slot, p.cool], [k.led, p.warm]] as const) { q.fillStyle = tone; q.fill(path); }
      q.globalAlpha /= 0.62;
      strip(q, 34, 46, w - 68, 5, mixs(k.slot, k.paper, 0.2), k.paper);
      pool(q, w / 2, tall * 0.62, w * 0.5, tall * 0.4, k.slot, 0.32);
      q.save();
      q.translate(w * 0.5, tall - 6);
      const seat = rnd();
      paintWorkstation(q, R, 262, { seed, plant: rnd() > 0.5, shift: 12, chair: seat < 0.34 });
      if (seat >= 0.34) paintFolk(q, R, seat < 0.7 ? 4 : -74, 2, 1.14, { pose: seat < 0.7 ? 'back' : 'stand', face: 1, fur: crew(rnd, true), far: 0.03, air: back });
      q.restore();
    },
  });
  c.restore();
}
/** An office in lamplight behind its glass: an amber wall, books, screens, a plant, someone at a desk. */
function office(c: C2, R: Rig, t: Tones, h: number, top: number, seed: number, above: boolean) {
  const k = R.c,
    rnd = mulberry32(seed * 31 + 7),
    foot = h - 2,
    lamp = k.windowWarm,
    lit = mixs(k.wallLit, lamp, 0.5),
    dark = mixs(k.woodDark, k.metal, 0.36),
    shade = mixs(lit, dark, 0.46);
  c.save();
  c.beginPath();
  c.rect(0, top, 300, h - top + 14);
  c.clip();
  c.fillStyle = lgrad(c, 0, top, 0, foot, [[0, mixs(lit, dark, 0.62)], [0.24, mixs(lit, k.lampLight, 0.16)], [0.66, mixs(lit, dark, 0.2)], [1, shade]]);
  c.fillRect(-1, top, 302, h - top + 14);
  // The wall turns into shade past a corner, and a door stands open to a brighter room.
  const corner = 196 + 40 * rnd(), lintel = foot - Math.min(170, (foot - top) * 0.7);
  c.fillStyle = css(dark, 0.3);
  c.fillRect(corner, top, 110, foot - top);
  c.fillStyle = css(k.lampLight, 0.5);
  c.fillRect(corner + 22, lintel, 48, foot - lintel);
  c.fillStyle = css(dark, 0.5);
  c.fillRect(corner + 18, lintel - 4, 56, 4);
  c.fillRect(corner + 18, lintel, 4, foot - lintel);
  // Lamps set in the ceiling, or hung from it when we look across.
  if (above) {
    const rise = Math.min(40, (foot - top) * 0.17);
    c.fillStyle = css(mixs(dark, lit, 0.24), 0.92);
    c.fillRect(0, top, 300, rise);
    c.fillStyle = css(k.lampLight, 0.6);
    c.fillRect(0, top + rise, 300, 1.8);
    for (const at of [58, 150, 242]) {
      pool(c, at, top + rise * 0.6, 84, 62, k.lampLight, 0.6);
      c.fillStyle = k.lampLight;
      c.fill(ell(at, top + rise * 0.55, 25, 5.4));
    }
  } else
    for (const at of [66, 158, 246]) {
      const y = top + Math.min(76, (foot - top) * 0.26);
      c.fillStyle = dark;
      c.fillRect(at - 0.9, top, 1.8, y - top);
      pool(c, at, y + 12, 86, 96, k.lampLight, 0.62);
      c.fill(polyPath([[at - 5, y - 12], [at + 5, y - 12], [at + 21, y], [at - 21, y]]));
      c.fillStyle = k.lampLight;
      c.fill(ell(at, y, 20, 3.6));
    }
  // Books on two shelves, or a pinned plan.
  const shelf = foot - Math.min(150, (foot - top) * 0.6);
  if (rnd() < 0.62)
    for (const [u, v, long] of [[26, shelf, 128], [44, shelf - 48, 92]] as const) {
      if (v < top + 60) continue;
      c.save();
      c.translate(u, v);
      paintBookRow(c, R, long, 32, seed + v);
      c.fillStyle = dark;
      c.fillRect(-5, 0, long + 10, 5);
      c.restore();
    }
  else {
    c.fillStyle = css(k.paper, 0.5);
    c.fillRect(34, shelf - 44, 108, 74);
    c.fillStyle = css(dark, 0.42);
    for (const [u, v, a] of [[44, -34, 60], [44, -24, 82], [44, -14, 46]] as const) c.fillRect(u, shelf + v, a, 3.4);
    c.fillStyle = css(k.slot, 0.7);
    c.fillRect(112, shelf - 2, 20, 22);
  }
  // Two at one table, or one at the desk and a plant.
  const at = 36 + 18 * rnd(), work = t.air > 0.4 ? t : tones(R, 0.1), two = rnd() < 0.5;
  chair(c, work, at + 30, foot, 1);
  paintFolk(c, R, at + 34, foot - 20, 0.92, { pose: 'sit', face: 1, fur: crew(rnd, false), far: 0.06, air: shade });
  desk(c, R, work, at + 94, foot, 1, k.slot);
  if (two) {
    chair(c, work, at + 212, foot, -1);
    if (rnd() < 0.7) paintFolk(c, R, at + 208, foot - 20, 0.92, { pose: 'sit', face: -1, fur: crew(rnd, false), far: 0.06, air: shade });
    desk(c, R, work, at + 152, foot, -1, k.slot);
  } else pot(c, R, work, at + 172, foot, 1.16, seed);
  // The far end of the floor in shade, then the glass over it all.
  c.fillStyle = lgrad(c, 0, foot - 40, 0, foot + 6, [[0, css(dark, 0)], [1, css(dark, 0.55)]]);
  c.fillRect(0, foot - 40, 300, 50);
  c.fillStyle = css(mixs(k.paper, lamp, 0.3), 0.1);
  const s = 40 + 150 * rnd(), lean = (h - top) * 0.34;
  c.fill(polyPath([[s, top], [s + 58, top], [s + 58 - lean, h], [s - lean, h]]));
  c.fill(polyPath([[s + 70, top], [s + 78, top], [s + 78 - lean, h], [s + 70 - lean, h]]));
  if (t.air > 0) {
    c.fillStyle = css(t.haze, 0.1 * t.air);
    c.fillRect(-1, top, 302, h - top + 14);
  }
  c.restore();
  for (const x of [0, 100, 200]) {
    const w = x ? 4.2 : 9;
    c.fillStyle = mixs(t.body, t.deep, 0.6);
    c.fillRect(x - w / 2, top, w, h - top + 14);
    c.fillStyle = css(mixs(t.edge, lamp, 0.6), 0.8);
    c.fillRect(x + w / 2 - 1.4, top, 1.4, h - top + 14);
  }
}

/** One bay from its top left, `h` tall in its own units. Its ceiling is at `top`, under the slab of the floor above. */
export function paintBay(
  c: C2,
  R: Rig,
  kind: Bay,
  o: { h: number; top: number; seed: number; air: number; above: boolean; end?: boolean }
): Lamp[] {
  const t = tones(R, o.air),
    lamps: Lamp[] = [],
    { h, top, seed } = o;
  if (kind === 'racks' || kind === 'lab') {
    if (kind === 'racks') racks(c, R, t, h, top, seed, lamps);
    else lab(c, R, t, h, top, seed);
    pier(c, R, t, h, top, seed);
  } else if (kind === 'offices') office(c, R, t, h, top, seed, o.above);
  else {
    if (kind === 'window') {
      // Clear the wall behind the glass. The floor hides the overlap at the bottom.
      c.clearRect(-1, 0, 302, h + 10);
      c.fillStyle = css(R.c.holo, 0.05);
      const u = 70 + (seed % 7) * 24;
      c.save();
      c.clip(rr(0, 0, 300, h + 10, 0));
      for (const [x, w] of [[u, 44], [u + 56, 8]] as const) c.fill(polyPath([[x, 0], [x + w, 0], [x + w - h * 0.4, h], [x - h * 0.4, h]]));
      c.restore();
    }
    // A pillar with a few lights down it stands at the end of each opening.
    const w = o.end ? 34 : 9;
    const shade = mixs(t.deep, t.body, 0.42);
    c.fillStyle = lgrad(c, -w / 2, 0, w / 2, 0, [
      [0, shade],
      [0.55, shade],
      [0.56, t.body],
      [0.84, t.body],
      [0.85, t.face],
      [1, t.face],
    ]);
    c.fillRect(-w / 2, 0, w, h + 10);
    c.fillStyle = css(t.edge, 0.6);
    c.fillRect(w / 2 - 1.4, 0, 1.4, h + 10);
    if (o.end)
      for (let i = 0; i < 5; i++) {
        c.fillStyle = i % 4 === 2 ? t.warm : t.cool;
        c.fillRect(-5, top + 26 + i * 15 + (i > 2 ? 9 : 0), 4.4, i ? 4.4 : 12);
      }
  }
  return lamps;
}

/** The far end of a computing hall: bright blue air with columns of machines standing in it from floor to roof, each rank
 * nearer and darker than the one behind, galleries of the far wall between them with a room lit here and there, and
 * modules hung on lines of light. For what shows past a balcony or behind anything that hangs in a hall. Returns the
 * shafts its lifts can run on. */
export function paintDepths(
  c: C2,
  R: Rig,
  o: { from: number; to: number; top: number; foot: number; cx?: number; seed?: number }
): { lifts: { x: number; top: number; foot: number }[] } {
  const lifts: { x: number; top: number; foot: number }[] = [];
  const { from, to, top, foot } = o,
    k = R.c,
    tall = foot - top,
    wide = to - from;
  if (!(wide > 0 && tall > 0)) return { lifts };
  const cx = o.cx ?? (from + to) / 2,
    rnd = mulberry32(o.seed ?? 8),
    air = hallAir(R),
    glow = mixs(k.deckLit, k.slot, 0.36),
    at = (v: number) => lerp(top, foot, v);
  c.fillStyle = lgrad(c, 0, top, 0, foot, [[0, mixs(k.hubBg, k.struct, 0.66)], [0.24, k.hubBg], [0.5, air], [0.74, mixs(air, glow, 0.62)], [1, mixs(glow, k.slot, 0.2)]]);
  c.fillRect(from, top, wide, tall);
  pool(c, cx, at(0.7), wide * 0.36, tall * 0.5, mixs(glow, k.slot, 0.3), 0.55);
  // The galleries of the far wall bend with the near ones.
  const bend = (x: number, y: number) => y + (y - at(0.72)) * 0.55 * ((x - cx) / (wide * 0.5)) ** 2;
  const ring = (y: number, high: number, tone: string) => {
    const p = new Path2D();
    for (let i = 0; i <= 40; i++) { const x = from + (wide * i) / 40; p.lineTo(x, bend(x, y)); }
    for (let i = 40; i >= 0; i--) { const x = from + (wide * i) / 40; p.lineTo(x, bend(x, y) + high); }
    c.fillStyle = tone;
    c.fill(p);
  };
  for (const [v, far] of [[0.3, 0.2], [0.47, 0.1], [0.63, 0]] as const) {
    const y = at(v), rooms = [new Path2D(), new Path2D()], posts = new Path2D(), high = 34 - 60 * far;
    ring(y - high, high, css(mixs(air, k.struct, 0.5), 0.62));
    for (let x = from + 30 * rnd(); x < to; ) {
      const w = 26 + 70 * rnd();
      if (rnd() < 0.46) rooms[rnd() < 0.62 ? 0 : 1]!.rect(x, bend(x + w / 2, y) - high + 5, w, high - 5);
      x += w + 8 + 60 * rnd() ** 2;
    }
    c.fillStyle = mixs(k.windowWarm, air, 0.22 + far); c.fill(rooms[0]!);
    c.fillStyle = mixs(k.slot, air, 0.42 + far); c.fill(rooms[1]!);
    ring(y, 13, mixs(air, k.struct, 0.3 - far));
    ring(y - 1.6, 2.4, css(mixs(k.metalLit, k.slot, 0.4), 0.8));
    ring(y + 9, 2, css(mixs(k.slot, air, 0.3), 0.6));
    for (let x = from; x < to; x += 17) posts.rect(x, bend(x, y) - 15, 1.5, 15);
    c.fillStyle = css(mixs(air, k.struct, 0.62), 0.8); c.fill(posts);
    ring(y - 16, 1.8, css(mixs(air, k.struct, 0.62), 0.85));
  }
  for (let rank = 0; rank < 3; rank++) {
    // Lift shafts stand between the ranks. The hall runs its cabins on them.
    if (rank)
      for (let i = 0; i < 2; i++) {
        const x = cx + (rank * 2 + i * 4 - 5) * wide * (0.05 + 0.012 * rnd()), high = at(0.08 + 0.1 * rnd());
        c.fillStyle = css(mixs(air, k.struct, 0.3 * rank), 0.9);
        c.fillRect(x - 5, high, 10, foot - high);
        c.fillStyle = css(glow, 0.6);
        c.fillRect(x + 3.4, high, 1.6, foot - high);
        lifts.push({ x, top: high + 26, foot: at(0.86) });
      }
    const dark = mixs(mixs(air, glow, 0.3 - 0.14 * rank), k.struct, [0.34, 0.62, 0.86][rank]!),
      face = mixs(dark, glow, [0.34, 0.26, 0.2][rank]!),
      rim = mixs(face, k.metalLit, 0.5),
      sets = [new Path2D(), new Path2D(), new Path2D()],
      s = 2.5 + rank;
    for (let x = from - 20 + rnd() * 90; x < to; ) {
      const w = lerp(40, 74, rnd()) * (1 + 0.42 * rank), r = w / 2, toward = x < cx ? 1 : -1, m = x + r,
        // Most go right up out of sight. The rest stop short under a stepped head.
        whole = rnd() < 0.6, y = whole ? top : at(0.2 + 0.3 * rnd()), step = w * (0.4 + 0.5 * rnd());
      c.fillStyle = dark;
      if (whole) c.fillRect(m - r, y, w, foot - y + 6);
      else { c.fillRect(m - r, y + step, w, foot - y); c.fillRect(m - r * (toward > 0 ? 1 : 0.3), y, r * 1.3, step + 2); c.fillRect(m - toward * r * 0.4, y - w * 0.6, Math.max(1.6, w * 0.05), w * 0.62); }
      // The side toward the light, with its bright corner.
      const u = toward > 0 ? m + r * 0.42 : m - r, side = r * 0.58, y1 = whole ? y : y + step;
      c.fillStyle = face; c.fillRect(u, y1, side, foot - y1 + 6);
      c.fillStyle = css(rim, 0.8); c.fillRect(toward > 0 ? m + r - 2 : m - r, y1, 2, foot - y1);
      c.fillStyle = css(k.structDeep, 0.26);
      for (let v = y1 + w * (0.5 + rnd()); v < foot; v += w * (1.1 + 0.9 * rnd())) c.fillRect(m - r, v, w, 2.6);
      // Its machines light up in blocks, a header over each.
      const left = toward > 0 ? m - r + w * 0.12 : m - r * 0.3, across = Math.max(1, Math.floor((w * 0.52) / (s * 2.1)));
      for (let v = y1 + w * 0.4; v < foot - 40; ) {
        const rows = 3 + Math.floor(9 * rnd());
        if (rnd() < 0.66) {
          const warm = rnd() < 0.3;
          sets[warm ? 1 : 2]!.rect(left, v, across * s * 2.1 - s * 0.6, s * 0.9);
          for (let i = 1; i <= rows; i++) for (let j = 0; j < across; j++) if (rnd() < 0.5) sets[rnd() < 0.8 === warm ? 1 : 0]!.rect(left + j * s * 2.1, v + i * s * 2.2, s * 1.4, s);
        }
        v += (rows + 2.5) * s * 2.2 + w * 0.3 * rnd();
      }
      x += w * (rnd() < 0.55 ? 1.06 + 0.2 * rnd() : 2 + (2.2 - 0.3 * rank) * rnd());
    }
    [css(mixs(k.slot, air, 0.34 - 0.12 * rank), 0.85), mixs(k.led, air, 0.3 - 0.1 * rank), mixs(mixs(k.slot, k.paper, 0.3), air, 0.24 - 0.1 * rank)].forEach((tone, i) => { c.fillStyle = tone; c.fill(sets[i]!); });
    // Air between the ranks, thick at the foot of the hall.
    c.fillStyle = lgrad(c, 0, at(0.3), 0, foot, [[0, css(air, 0)], [0.6, css(glow, [0.3, 0.2, 0.08][rank]!)], [1, css(mixs(glow, k.slot, 0.3), [0.74, 0.6, 0.34][rank]!)]]);
    c.fillRect(from, at(0.3), wide, tall * 0.7);
    if (rank !== 1) continue;
    // Modules hung on lines of light.
    for (let i = 0; i < 11; i++) {
      const x = from + (wide * (i + 0.2 + 0.6 * rnd())) / 11, y = at(0.24 + 0.34 * rnd()), warm = i % 4 === 1, tone = warm ? k.led : k.slot, e = 9 + 7 * rnd();
      c.fillStyle = css(tone, 0.75);
      c.fillRect(x - 1, top, 2, y - top);
      pool(c, x, y, e * 4.4, e * 4.4, tone, 0.5);
      paintCube(c, x, y, e, tone, k.paper, k.structDeep);
    }
  }
  return { lifts };
}
/** A glowing cube seen from a corner. */
function paintCube(c: C2, x: number, y: number, s: number, tone: string, light: string, dark: string) {
  const a = s * 0.87;
  c.fillStyle = mixs(tone, light, 0.62);
  c.fill(polyPath([[x, y - s], [x + a, y - s / 2], [x, y], [x - a, y - s / 2]]));
  c.fillStyle = mixs(tone, light, 0.24);
  c.fill(polyPath([[x - a, y - s / 2], [x, y], [x, y + s], [x - a, y + s / 2]]));
  c.fillStyle = mixs(tone, dark, 0.2);
  c.fill(polyPath([[x + a, y - s / 2], [x, y], [x, y + s], [x + a, y + s / 2]]));
}
