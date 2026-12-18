import * as N from '../../../src/nutlight';

import { R, buggy } from './paint';
const k = R.c,
  radius = 18;
const road = N.Path.through(
  [
    { x: 790, y: 441 },
    { x: 1034, y: 438 },
    { x: 1251, y: 444 },
    { x: 1455, y: 461 },
    { x: 1696, y: 453 },
    { x: 1902, y: 451 },
  ],
  false,
  48
);

export const wake = 5.67;
const mast: N.Pt = [-9, -86];
export function chassis(t: number) {
  // The track is measured along the surface. Decrease the
  // distance to drive left. The chassis rides on both axles.
  const s = 937 - 607 * N.sweep((t - wake - 0.25) / 2.521, 0.47);
  const a = road.roll(s - 47, radius),
    b = road.roll(s + 47, radius);
  const slope = Math.atan2(b.y - a.y, b.x - a.x);
  const frame = new N.Attachment([0.5 * (a.x + b.x), 0.5 * (a.y + b.y)], slope);
  return { frame, a, b, beacon: frame.point(mast), s };
}
export class Cart {
  wheel = N.bakeAt(44, 44, 22, 22, (c) => N.paintWheel(c, R, radius, { rim: buggy.rim, accent: k.windowWarm, tread: 11 }), {
    res: 2,
  });
  cabin = N.bakeAt(
    222,
    155,
    114,
    111,
    (c) => {
      for (const x of [-72, 25]) {
        c.fillStyle = k.ink;
        c.fill(N.ell(x, -2, 16, 17));
        c.fill(N.rr(x - 10, -19, 21, 34, 6));
      }
      c.fillStyle = k.structDeep;
      c.fill(N.rr(-74, -21, 142, 26, 6));
      N.relief(
        c,
        R,
        new Path2D('M-87 -10L-81 -44L-66 -54L-49 -76Q-15 -84 25 -73L42 -48H61Q68 -48 71 -39L76 -11L68 -6H-81Z'),
        [-87, -80, 163, 76],
        buggy.body,
        {
          lit: buggy.lit,
          edge: 5,
          detail: (g) => {
            g.fillStyle = buggy.shade;
            g.fill(
              N.polyPath([
                [-103, -75],
                [-27, -70],
                [-38, -37],
                [-51, -12],
                [-114, -1],
              ])
            );
            g.fillStyle = buggy.hatch;
            g.fill(N.rr(-91, -44, 57, 26, 3));
            g.fillStyle = buggy.window;
            g.fill(
              N.polyPath([
                [-63, -50],
                [-49, -71],
                [-29, -71],
                [-34, -49],
              ])
            );
            g.fill(
              N.polyPath([
                [-28, -49],
                [-23, -71],
                [7, -71],
                [9, -49],
              ])
            );
            g.fill(
              N.polyPath([
                [14, -49],
                [12, -70],
                [24, -68],
                [35, -49],
              ])
            );
            g.fillStyle = buggy.flash;
            g.fill(
              N.polyPath([
                [-19, -50],
                [-10, -71],
                [-2, -71],
                [-12, -50],
              ])
            );
            g.fillStyle = k.metal;
            g.fill(N.rr(43, -43, 27, 21, 2));
            g.fillStyle = k.windowWarm;
            g.fillRect(-74, -21, 151, 4);
            g.fillStyle = buggy.seam;
            g.fillRect(11, -46, 2, 27);
            g.fill(N.rr(2, -43, 7, 3, 1));
            g.fillStyle = k.structDeep;
            g.fillRect(-76, -40, 22, 13);
            g.fillStyle = buggy.vent;
            for (let i = 0; i < 3; i++) g.fillRect(-74, -38 + 4 * i, 19, 1);
            g.fillStyle = k.led;
            for (const i of [-80, -52, 63]) g.fill(N.rr(i, -36, 7, 7, 2));
          },
        }
      );
      for (const x of [-47, 47]) {
        c.fillStyle = buggy.guard;
        c.fill(N.rr(x - 22, -23, 45, 14, 5));
        c.fillStyle = k.structDeep;
        c.beginPath();
        c.arc(x, 0, 21, Math.PI, 2 * Math.PI);
        c.fill();
        c.fillStyle = k.baseMetal;
        c.fillRect(x - 11, -24, 20, 2);
      }
      c.fillStyle = k.metalLit;
      c.fillRect(19, -107, 1.8, 36);
      c.fillRect(-69, -59, 2.1, 24);
      c.fillStyle = k.metal;
      c.fill(N.rr(-19, -85, 23, 9, 2));
      c.fillStyle = k.led;
      c.fill(N.rr(-13, -89, 9, 6, 2));
    },
    { res: 1.88 }
  );
  draw(st: N.Stage, t: number) {
    const { frame, a, b, beacon } = chassis(t);
    const power = N.sweep((t - wake) / 0.12);
    const [x, y] = frame.point([-31, 16]);
    st.contact(x, y, 304, 36, { rot: frame.angle, alpha: 0.874 });
    st.sprite(this.cabin, ...frame.pivot, frame.sprite());
    for (const q of [a, b]) {
      st.contact(q.contact.x, q.contact.y, 56, 7, { alpha: 0.92, rot: q.tangent });
      st.sprite(this.wheel, q.x, q.y, { rot: q.rot });
    }
    const pulse = power * (0.57 + 0.43 * Math.sin((t - wake) * 14));
    st.glow(...beacon, 21, k.led, { alpha: pulse, gain: 3.4 });
    st.glow(...frame.point([-79, -32]), 32, k.lampLight, { alpha: power, gain: 1.29 });
    for (const x of [-77, -49]) st.disc(...frame.point([x, -32]), 4, k.paper, { alpha: power, gain: 2.7 });
  }
}
