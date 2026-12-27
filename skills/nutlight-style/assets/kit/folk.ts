// The small squirrels of the middle distance: at a desk behind a lit window, on a balcony across the hall, in a garden
// under glass. They are painted into their picture and don't act.
import { rr } from './art';
import { mixs } from './color';
import type { C2 } from './finish';
import type { Rig } from './light';
import { FUR } from './palette';
import { ell } from './props';

/** The air standing in a computing hall. Its small figures sink into it unless told otherwise. */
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
