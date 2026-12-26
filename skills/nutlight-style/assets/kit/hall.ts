// What stands behind a gallery's rails: racks in their niches, lit rooms with someone at work, and the deep hall seen
// where the wall is open. A bay is 300 units wide and as tall as its storey, so nothing in it stretches. Distance is a
// matter of colour: the middle of the hall sinks into blue air and its sides stay dark and clear.
import { lerp, mulberry32 } from '../engine/util';
import { polyPath, rr } from './art';
import { css, litBy, mixs } from './color';
import { pool, type C2 } from './finish';
import type { Rig } from './light';
import { FUR } from './palette';
import { ell, lgrad, paintLeaf } from './props';
import { paintReadout } from './readout';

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
    sink = 0.12 * R.night + (o.far ?? 0) * 0.8;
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
    sink = (col: string, keep = 1) => mixs(col, haze, 0.62 * air * keep);
  const body = mixs(k.struct, k.metal, 0.5);
  return {
    air,
    haze,
    sink,
    deep: sink(mixs(k.structDeep, k.struct, 0.3), 0.8),
    rack: sink(mixs(k.struct, k.metal, 0.06)),
    body: sink(body),
    face: sink(mixs(body, k.structLit, 0.2)),
    edge: sink(mixs(k.metalLit, k.structLit, 0.35), 0.8),
    warm: mixs(mixs(k.led, k.windowWarm, 0.42), haze, 0.34 * air),
    cool: mixs(k.slot, haze, 0.3 * air),
    off: sink(mixs(k.slotOff, k.structLit, 0.3)),
  };
}
type Tones = ReturnType<typeof tones>;

/** Three racks sunk between pilasters, each under one bright header. */
function racks(c: C2, t: Tones, h: number, top: number, seed: number, lamps: Lamp[]) {
  const rnd = mulberry32(seed);
  c.fillStyle = lgrad(c, 0, top, 0, h, [
    [0, mixs(t.body, t.deep, 0.42)],
    [0.3, t.body],
    [1, t.face],
  ]);
  c.fillRect(-1, 0, 302, h + 14);
  const warm = rnd() < 0.62;
  for (let j = 0; j < 3; j++) {
    const x = j * 100;
    c.fillStyle = lgrad(c, x, 0, x + 17, 0, [
      [0, t.deep],
      [0.74, t.deep],
      [1, mixs(t.deep, t.body, 0.55)],
    ]);
    c.fillRect(x, 0, 15, h + 14);
    c.fillStyle = css(t.edge, 0.42);
    c.fillRect(x + 15, 0, 1.7, h + 14);
    c.fillStyle = css(t.deep, 0.3);
    c.fillRect(x + 88, 0, 12, h + 14);
    const rx = x + 25,
      ry = top + 19,
      w = 57,
      foot = h + 4;
    if (foot - ry < 40) continue;
    c.fillStyle = css(t.deep, 0.78);
    c.fill(rr(rx - 3, ry - 3, w + 6, foot - ry + 14, 4));
    c.fillStyle = t.rack;
    c.fill(rr(rx, ry, w, foot - ry + 8, 2.4));
    const head = rnd() < 0.86 ? t.cool : t.warm;
    pool(c, rx + w / 2, ry + 8, w * 0.72, 17, head, 0.4);
    c.fillStyle = head;
    c.fillRect(rx + 4, ry + 5, w - 8, 6.4);
    c.fillStyle = css(mixs(head, '#FFFFFF', 0.55), 0.8);
    c.fillRect(rx + 4, ry + 5, w - 8, 1.8);
    // Units, some at rest. Lights gather on the left with one or two at the right hand end.
    const pitch = 14.6;
    for (let i = 0, y = ry + 19; y < foot - 8; i++, y += pitch) {
      c.fillStyle = css(t.deep, 0.72);
      c.fillRect(rx + 1.5, y + pitch - 4, w - 3, 1.3);
      const kind = rnd(),
        on = rnd() < 0.78 ? (warm ? t.warm : t.cool) : warm ? t.cool : t.warm;
      const mark = (u: number, v: number, a: number, b: number, col: string) => {
        c.fillStyle = col;
        c.fillRect(rx + u, y + v, a, b);
      };
      if (kind < 0.2) {
        mark(5, 0, 11, 7.4, on);
        mark(20, 2.4, 22, 2, t.off);
      } else if (kind < 0.42) {
        mark(5, 1, 4, 4, on);
        mark(11, 1, 5, 4, on);
        mark(20, 0.4, 18, 5, on);
      } else if (kind < 0.6) {
        for (let n = 0; n < 4; n++) if (n !== 2 || rnd() < 0.5) mark(6 + n * 7, 1.2, 3.8, 3.8, n % 3 ? on : t.cool);
      } else if (kind < 0.74) {
        mark(5, 0, 11, 3, on);
        mark(5, 4.6, 11, 3, on);
        mark(20, 1.6, 15, 2.6, t.off);
      } else mark(5, 2, 13 + 20 * rnd(), 2.2, t.off);
      if (rnd() < 0.72) {
        const right = rnd() < 0.7 ? t.cool : t.warm;
        mark(w - 8, 0, 3, 3.6, right);
        if (rnd() < 0.4) mark(w - 8, 4.8, 3, 2.6, right);
      }
      if (rnd() < 0.06) lamps.push({ x: rx + w - 6.5, y: y + 2, seed: seed * 7 + i, warm: false });
    }
    c.fillStyle = css(t.edge, 0.34);
    c.fillRect(rx, ry, 1.2, foot - ry);
  }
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

/** A lit room behind glass. Warm ones are offices, cool ones laboratories. */
function room(c: C2, R: Rig, t: Tones, h: number, top: number, seed: number, cool: boolean, above: boolean) {
  const k = R.c,
    rnd = mulberry32(seed * 31 + 7),
    lamp = cool ? k.slot : k.windowWarm,
    foot = h - 2;
  // Light fills the room and thins toward the ceiling, by way of rose over the hall's blue.
  const peach = mixs(mixs(lamp, k.paper, 0.2), litBy(k.hubBg, lamp, 0.8), 0.3);
  const wall = cool ? litBy(t.body, k.slot, 0.23) : peach,
    high = cool ? litBy(t.body, k.slot, 0.06) : mixs(peach, litBy(k.hubBg, lamp, 0.36), 0.52),
    low = cool ? litBy(t.body, k.slot, 0.17) : mixs(peach, k.led, 0.22);
  c.save();
  c.beginPath();
  c.rect(0, top, 300, h - top + 14);
  c.clip();
  c.fillStyle = lgrad(c, 0, top, 0, foot, [
    [0, high],
    [0.5, wall],
    [0.8, wall],
    [1, low],
  ]);
  c.fillRect(-1, top, 302, h - top + 14);
  // Doors and partitions, a step off the wall.
  const dark = mixs(wall, high, 0.62),
    pale = mixs(wall, cool ? k.slot : k.lampLight, cool ? 0.16 : 0.34),
    lintel = foot - Math.min(168, (foot - top) * 0.72);
  let u = -20 + 60 * rnd();
  for (let i = 0; i < 3 && u < 290; i++) {
    const w = 38 + 58 * rnd();
    c.fillStyle = css(i % 2 ? pale : dark, 0.72);
    c.fillRect(u, lintel + (i % 2) * 13, w, foot - lintel);
    c.fillStyle = css(i % 2 ? dark : pale, 0.6);
    c.fillRect(u + 5, lintel + 7 + (i % 2) * 13, w - 10, foot - lintel);
    u += w + 20 + 60 * rnd();
  }
  if (above) {
    // Seen from below, the ceiling shows with its lamps set flat in it.
    const rise = Math.min(46, (foot - top) * 0.2);
    c.fillStyle = css(mixs(high, t.body, cool ? 0.3 : 0.16), 0.9);
    c.fillRect(0, top, 300, rise);
    c.fillStyle = css(pale, 0.5);
    c.fillRect(0, top + rise, 300, 1.8);
    for (const at of [64, 214]) {
      const y = top + rise * 0.56;
      pool(c, at, y + 6, 88, 46, cool ? k.slot : k.lampLight, cool ? 0.26 : 0.46);
      c.fillStyle = cool ? mixs(k.slot, k.paper, 0.72) : mixs(k.lampLight, k.paper, 0.3);
      if (cool) c.fill(rr(at - 38, y - 2.4, 76, 4.8, 2.4));
      else c.fill(ell(at, y, 31, 6.6));
    }
  } else for (const at of [78, 226]) {
    const y = top + Math.min(90, (foot - top) * 0.3);
    c.fillStyle = t.deep;
    c.fillRect(at - 0.8, top, 1.6, y - top);
    pool(c, at, y + 8, 92, 84, cool ? k.slot : k.lampLight, cool ? 0.24 : 0.42);
    c.fillStyle = t.deep;
    c.fill(polyPath([[at - 5, y - 11], [at + 5, y - 11], [at + 20, y], [at - 20, y]]));
    c.fillStyle = cool ? mixs(k.slot, k.paper, 0.6) : k.lampLight;
    c.fill(ell(at, y, 19, 3.4));
  }
  // A pale coat would melt into a warm wall.
  const furs = cool ? (['amber', 'coral', 'tan', 'chestnut', 'golden'] as const) : (['amber', 'coral', 'amber', 'chestnut', 'coral'] as const),
    who = () => furs[Math.floor(rnd() * furs.length)]!;
  // Someone is in for about half the desks.
  const folk = (x: number, y: number, o: FolkOptions, likely = 0.5) => {
    const fur = who();
    if (rnd() < likely) paintFolk(c, R, x, y, 0.86, { fur, air: cool ? wall : t.haze, far: cool ? 0.2 : 0.03, ...o });
  };
  // Neighbours have odd and even seeds, so the same room never stands next to itself.
  const at = 28 + 20 * rnd(),
    set = (seed + (rnd() < 0.5 ? 2 : 0)) % 4;
  if (cool && set % 2) {
    // Something floating in a lit tube, and whoever looks after it.
    const x = 92 + 40 * rnd(),
      tall = Math.min(150, (foot - top) * 0.62),
      y = foot - tall;
    pool(c, x, y + tall * 0.5, 96, tall * 0.74, k.slot, 0.3);
    c.fillStyle = lgrad(c, x - 27, 0, x + 27, 0, [
      [0, css(k.slot, 0.4)],
      [0.16, css(k.slot, 0.12)],
      [0.72, css(k.slot, 0.09)],
      [0.86, css(k.paper, 0.5)],
      [1, css(k.slot, 0.3)],
    ]);
    c.fillRect(x - 27, y, 54, tall);
    const mid = y + tall * 0.46,
      s = 15;
    c.fillStyle = mixs(k.slot, k.paper, 0.62);
    c.fill(polyPath([[x, mid - s], [x + s * 0.87, mid - s / 2], [x, mid], [x - s * 0.87, mid - s / 2]]));
    c.fillStyle = mixs(k.slot, k.paper, 0.22);
    c.fill(polyPath([[x - s * 0.87, mid - s / 2], [x, mid], [x, mid + s], [x - s * 0.87, mid + s / 2]]));
    c.fillStyle = mixs(k.slot, k.structDeep, 0.22);
    c.fill(polyPath([[x + s * 0.87, mid - s / 2], [x, mid], [x, mid + s], [x + s * 0.87, mid + s / 2]]));
    for (const [v, high] of [[y - 9, 14], [foot - 20, 20]] as const) {
      c.fillStyle = t.deep;
      c.fill(rr(x - 33, v, 66, high, 3));
      c.fillStyle = mixs(k.slot, k.paper, 0.3);
      c.fillRect(x - 26, v + (v < foot - 30 ? high - 2.4 : 2), 52, 2.2);
      c.fillStyle = css(t.edge, 0.6);
      c.fillRect(x + 31, v, 1.6, high);
    }
    folk(x + 84, foot, { pose: 'stand', face: -1 }, 0.62);
    if (rnd() < 0.5) pot(c, R, t, x + 142, foot, 0.8, seed);
  } else if (cool && set === 0) {
    // A wall display, and someone taking it in.
    const w = 172,
      tall = Math.min(116, (foot - top) * 0.52),
      y = foot - tall - Math.min(62, (foot - top) * 0.22);
    pool(c, 120, y + tall / 2, w * 0.86, tall * 0.98, k.slot, 0.24);
    c.fillStyle = k.bezel;
    c.fill(rr(120 - w / 2 - 4, y - 4, w + 8, tall + 8, 6));
    c.fillStyle = k.screen;
    c.fill(rr(120 - w / 2, y, w, tall, 4));
    c.save();
    c.translate(120 - w / 2, y);
    paintReadout(c, R, w, tall, { diagram: rnd() < 0.5 ? 'network' : 'orbit', seed });
    c.restore();
    folk(232, foot, { pose: 'stand', face: -1 }, 0.6);
    if (rnd() < 0.6) pot(c, R, t, 281, foot, 0.8, seed);
  } else if (set === 2) {
    // Two at one long table, a screen each.
    chair(c, t, at + 36, foot, 1);
    folk(at + 40, foot - 20, { pose: 'sit', face: 1 }, 0.8);
    desk(c, R, t, at + 98, foot, 1, k.slot);
    if (rnd() < 0.6) {
      chair(c, t, at + 218, foot, -1);
      folk(at + 214, foot - 20, { pose: 'sit', face: -1 });
      desk(c, R, t, at + 158, foot, -1, k.slot);
    } else pot(c, R, t, at + 192, foot, 1.06, seed);
  } else if (set === 0) {
    pot(c, R, t, at, foot, 1.22, seed);
    chair(c, t, at + 66, foot, 1);
    folk(at + 70, foot - 20, { pose: 'sit', face: 1 });
    desk(c, R, t, at + 128, foot, 1, k.slot);
  } else {
    // A bookcase and someone on the way past it.
    const x = at + 118,
      tall = Math.min(120, (foot - top) * 0.56);
    c.fillStyle = mixs(k.woodDark, t.body, 0.3);
    c.fill(rr(x, foot - tall, 104, tall, 3));
    const spines = [k.book1, k.book2, k.book3, k.book4, k.pot];
    for (let r = 0, y = foot - tall + 6; y < foot - 24; r++, y += 29) {
      c.fillStyle = mixs(k.woodDark, k.structDeep, 0.4);
      c.fillRect(x + 5, y, 94, 24);
      for (let b = x + 8; b < x + 92; ) {
        const w = 4 + 5 * rnd(),
          g = 15 + 7 * rnd();
        if (rnd() < 0.84) {
          c.fillStyle = mixs(spines[Math.floor(rnd() * 5)]!, wall, 0.16);
          c.fillRect(b, y + 24 - g, w - 0.8, g);
        }
        b += w;
      }
      c.fillStyle = css(k.lampLight, 0.4);
      c.fillRect(x + 5, y + 24, 94, 1.6);
    }
    folk(at + 62, foot, { pose: 'stand', face: rnd() < 0.5 ? 1 : -1 });
    pot(c, R, t, x + 130, foot, 0.94, seed + 3);
  }
  // Glass over it all: one broad reflection and a frame.
  c.fillStyle = css(mixs(k.paper, lamp, 0.3), 0.075);
  const s = 40 + 150 * rnd();
  c.fill(polyPath([[s, top], [s + 62, top], [s + 62 - (h - top) * 0.34, h], [s - (h - top) * 0.34, h]]));
  c.fill(polyPath([[s + 74, top], [s + 82, top], [s + 82 - (h - top) * 0.34, h], [s + 74 - (h - top) * 0.34, h]]));
  if (t.air > 0) {
    c.fillStyle = css(t.haze, 0.13 * t.air);
    c.fillRect(-1, top, 302, h - top + 14);
  }
  c.restore();
  for (const x of [0, 150]) {
    const w = x ? 4.4 : 8;
    c.fillStyle = mixs(t.body, t.deep, 0.5);
    c.fillRect(x - w / 2, top, w, h - top + 14);
    c.fillStyle = css(mixs(t.edge, lamp, 0.4), 0.7);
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
  if (kind === 'racks') racks(c, t, h, top, seed, lamps);
  else if (kind === 'offices' || kind === 'lab') room(c, R, t, h, top, seed, kind === 'lab', o.above);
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

/** The far end of a computing hall: bright blue air with towers of machines standing in it, each rank a step nearer
 * and darker than the one behind. For what shows past a balcony or behind anything that hangs in a hall. Returns the
 * shafts its lifts can run on. */
export function paintDepths(
  c: C2,
  R: Rig,
  o: { from: number; to: number; top: number; foot: number; cx?: number; seed?: number }
): { lifts: { x: number; top: number; foot: number }[] } {
  const lifts: { x: number; top: number; foot: number }[] = [];
  const { from, to, top, foot } = o,
    k = R.c,
    tall = foot - top;
  if (!(to > from && tall > 0)) return { lifts };
  const cx = o.cx ?? (from + to) / 2,
    rnd = mulberry32(o.seed ?? 8),
    air = hallAir(R),
    glow = mixs(air, k.deckLit, 0.8);
  c.fillStyle = lgrad(c, 0, top, 0, foot, [
    [0, mixs(k.hubBg, k.struct, 0.5)],
    [0.26, k.hubBg],
    [0.52, mixs(air, glow, 0.5)],
    [0.74, glow],
    [1, mixs(glow, k.slot, 0.14)],
  ]);
  c.fillRect(from, top, to - from, tall);
  pool(c, cx, lerp(top, foot, 0.62), (to - from) * 0.34, tall * 0.44, mixs(k.deckLit, k.slot, 0.3), 0.5);
  const cool = mixs(k.slot, air, 0.2),
    warm = mixs(k.windowWarm, air, 0.22);
  for (let rank = 0; rank < 3; rank++) {
    // Lift shafts stand between the ranks. The hall runs its cabins on them.
    if (rank)
      for (let i = 0; i < 2; i++) {
        const x = cx + (rank * 2 + i * 4 - 5) * (to - from) * (0.05 + 0.012 * rnd()),
          high = lerp(top, foot, 0.12 + 0.12 * rnd());
        c.fillStyle = css(mixs(air, k.struct, 0.3 * rank), 0.9);
        c.fillRect(x - 5, high, 10, foot - high);
        c.fillStyle = css(glow, 0.5);
        c.fillRect(x + 3.4, high, 1.6, foot - high);
        lifts.push({ x, top: high + 26, foot: lerp(top, foot, 0.86) });
      }
    const dark = mixs(mixs(air, glow, 0.35 - 0.17 * rank), k.struct, [0.2, 0.44, 0.7][rank]!),
      face = mixs(dark, glow, [0.36, 0.27, 0.17][rank]!),
      rim = mixs(face, k.metalLit, 0.34);
    for (let x = from + rnd() * 60, left = 2; x < to; ) {
      const w = lerp(34, 66, rnd()) * (1 + 0.36 * rank),
        near = Math.exp(-(((x - cx) / 420) ** 2)),
        h = tall * lerp(0.36, 0.84, rnd()) * (1 - 0.3 * near) * (1 - 0.05 * rank),
        toward = x < cx ? 1 : -1,
        shape = rnd();
      c.save();
      c.translate(x + w / 2, foot);
      c.scale(toward, 1);
      const p = new Path2D(),
        r = w / 2;
      if (shape < 0.34) {
        // A shoulder steps down on the side of the light.
        const step = h * (0.72 + 0.14 * rnd());
        p.addPath(polyPath([[-r, 6], [-r, -h], [r * 0.24, -h], [r * 0.24, -step], [r, -step], [r, 6]]));
      } else if (shape < 0.62) p.addPath(polyPath([[-r, 6], [-r, -h + w * 0.2], [-r * 0.62, -h], [r * 0.62, -h], [r, -h + w * 0.2], [r, 6]]));
      else p.addPath(polyPath([[-r, 6], [-r, -h], [r, -h + w * 0.16], [r, 6]]));
      if (shape > 0.5 && shape < 0.8) {
        c.fillStyle = dark;
        c.fillRect(-r * 0.3, -h - w * 0.7, Math.max(1.6, w * 0.05), w * 0.8);
      }
      c.fillStyle = dark;
      c.fill(p);
      c.save();
      c.clip(p);
      c.fillStyle = face;
      c.fillRect(r * 0.24, -h, r, h + 6);
      c.fillStyle = css(rim, 0.6);
      c.fillRect(r - 1.8, -h, 1.8, h);
      c.fillStyle = css(k.structDeep, 0.16);
      for (let v = -h + w * (0.7 + rnd()); v < 0; v += w * (0.9 + rnd())) c.fillRect(-r, v, w, 2.2);
      c.fillStyle = lgrad(c, 0, -h * 0.55, 0, 0, [
        [0, css(glow, 0)],
        [1, css(glow, [0.85, 0.7, 0.5][rank]!)],
      ]);
      c.fillRect(-r, -h * 0.55, w, h * 0.55 + 6);
      c.restore();
      // One line of lights down a dark face. Many towers have none.
      if (rnd() < 0.62) {
        const col = rnd() < 0.8 ? cool : warm,
          s = 2.6 + 0.9 * rank,
          at = lerp(-r * 0.7, 0, rnd());
        c.fillStyle = css(col, 0.55 + 0.13 * rank);
        c.fillRect(at, -h + w * 0.42, s, s * 3.4);
        for (let i = 0; i < 6; i++) if (rnd() < 0.72) c.fillRect(at, -h + w * 0.42 + s * (5.4 + i * 3), s, s * 1.3);
      }
      c.restore();
      if (--left > 0) x += w * (0.76 + 0.3 * rnd());
      else {
        left = 1 + Math.floor(rnd() * 3);
        x += w * (1.4 + (2.6 - 0.4 * rank) * rnd());
      }
    }
    // Air between the ranks.
    c.fillStyle = lgrad(c, 0, lerp(top, foot, 0.4), 0, foot, [
      [0, css(air, 0)],
      [1, css(glow, 0.3)],
    ]);
    c.fillRect(from, lerp(top, foot, 0.4), to - from, tall * 0.6);
  }
  return { lifts };
}
