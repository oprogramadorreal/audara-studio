import * as N from '../../../src/nutlight';

import { R, buggy } from './paint';
const k = R.c,
  radius = 23,
  axle = 51;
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
const mast: N.Pt = [-13, -112];
export function chassis(t: number) {
  // The track is measured along the surface. Decrease the
  // distance to drive left. The chassis rides on both axles.
  const s = 937 - 607 * N.sweep((t - wake - 0.25) / 2.521, 0.47);
  const a = road.roll(s - axle, radius),
    b = road.roll(s + axle, radius);
  const slope = Math.atan2(b.y - a.y, b.x - a.x);
  const frame = new N.Attachment([0.5 * (a.x + b.x), 0.5 * (a.y + b.y)], slope);
  return { frame, a, b, beacon: frame.point(mast), s };
}
export class Cart {
  wheel = N.bakeAt(54, 54, 27, 27, (c) => N.paintWheel(c, R, radius, { rim: buggy.rim, accent: k.windowWarm, tread: 13 }), {
    res: 2,
  });
  // A tractor for rough ground (04): the driver's glass cab over the middle, a blunt nose with a window of its own.
  cabin = N.bakeAt(
    240,
    170,
    122,
    136,
    (c) => {
      const plate = (pts: N.Pt[], top: string, foot: string) => {
        const y = pts.map((p) => p[1]);
        c.fillStyle = N.lgrad(c, 0, Math.min(...y), 0, Math.max(...y), [[0, top], [1, foot]]);
        c.fill(N.polyPath(pts));
      };
      // The far wheels, and the frame between them.
      for (const x of [-81, 24]) {
        c.fillStyle = k.ink;
        c.fill(N.ell(x, -2, 18, 22));
        c.fillStyle = buggy.hatch;
        c.fill(N.ell(x - 2, -3, 7, 11));
      }
      c.fillStyle = buggy.under;
      c.fill(N.rr(-70, -24, 146, 25, 5));
      c.fillStyle = buggy.hatch;
      c.fill(N.rr(-22, -12, 46, 11, 3));
      c.fillStyle = k.windowWarm;
      c.fillRect(-14, -9, 13, 3);
      c.fillRect(4, -9, 9, 3);
      // The bed behind the cab, and the guard over the back wheel.
      plate([[28, -52], [84, -46], [92, -36], [90, -26], [28, -22]], buggy.lit, buggy.body);
      plate([[24, -30], [36, -38], [70, -38], [88, -26], [90, -16], [80, -16], [68, -26], [38, -26], [28, -14], [20, -14]], buggy.body, buggy.shade);
      // The nose: its front in shade, the flank in the light.
      plate([[-92, -52], [-60, -58], [-56, -20], [-88, -18]], buggy.shade, buggy.guard);
      plate([[-60, -58], [-30, -60], [-22, -22], [-56, -20]], buggy.lit, buggy.body);
      c.fillStyle = buggy.window;
      c.fill(N.polyPath([[-88, -47], [-65, -52], [-63, -33], [-85, -30]]));
      c.fillStyle = buggy.flash;
      c.fill(N.polyPath([[-85, -46], [-76, -48], [-81, -32], [-84, -31]]));
      for (const [x, y] of [[-86, -26], [-64, -28]] as const) {
        c.fillStyle = buggy.hatch;
        c.fill(N.ell(x + 1, y, 5.4, 4.6));
        c.fillStyle = k.windowWarm;
        c.fill(N.ell(x, y, 3.8, 3.4));
      }
      c.fillStyle = k.windowWarm;
      c.fill(N.rr(-50, -51, 9, 4, 1));
      c.fillStyle = buggy.seam;
      c.fillRect(-46, -42, 14, 1.4);
      c.fillRect(-45, -38, 14, 1.4);
      // Guard over the near front wheel.
      plate([[-84, -14], [-78, -26], [-64, -32], [-38, -32], [-24, -24], [-18, -10], [-26, -10], [-36, -22], [-66, -22], [-76, -10]], buggy.lit, buggy.body);
      // The cab: roof, posts and three panes.
      plate([[-44, -56], [-29, -101], [25, -101], [34, -54], [30, -46], [-42, -48]], buggy.lit, buggy.body);
      plate([[-44, -56], [-29, -101], [-21, -101], [-34, -48], [-42, -48]], buggy.shade, buggy.guard);
      for (const pane of [
        [[-39, -57], [-27, -95], [-9, -95], [-14, -57]],
        [[-8, -57], [-4, -95], [10, -95], [11, -57]],
        [[16, -57], [15, -95], [22, -95], [28, -57]],
      ] as N.Pt[][]) {
        plate(pane, buggy.glass, buggy.window);
        c.save();
        c.clip(N.polyPath(pane));
        c.fillStyle = N.css(buggy.flash, 0.8);
        const x = pane[1]![0];
        c.fill(N.polyPath([[x + 3, -99], [x + 11, -99], [x - 7, -52], [x - 15, -52]]));
        c.restore();
      }
      c.fillStyle = buggy.lit;
      c.fill(N.rr(-33, -106, 61, 7, 3));
      c.fillStyle = buggy.shade;
      c.fillRect(-29, -99.5, 53, 1.6);
      c.fillStyle = buggy.seam;
      c.fillRect(-7, -52, 1.6, 26);
      c.fill(N.rr(3, -46, 8, 2.6, 1));
      // On the roof: the beacon's lamp, and a mast.
      c.fillStyle = buggy.hatch;
      c.fill(N.rr(-22, -110, 19, 5, 2));
      c.fillStyle = k.led;
      c.fill(N.rr(-18, -115, 11, 6, 2.4));
      c.fillStyle = k.metalLit;
      c.fillRect(17, -130, 1.7, 26);
      c.fillRect(64, -66, 1.7, 20);
    },
    { res: 1.88 }
  );
  draw(st: N.Stage, t: number) {
    const { frame, a, b, beacon } = chassis(t);
    const power = N.sweep((t - wake) / 0.12);
    const [x, y] = frame.point([-26, 21]);
    st.contact(x, y, 330, 36, { rot: frame.angle, alpha: 0.874 });
    st.sprite(this.cabin, ...frame.pivot, frame.sprite());
    for (const q of [a, b]) {
      st.contact(q.contact.x, q.contact.y, 66, 8, { alpha: 0.92, rot: q.tangent });
      st.sprite(this.wheel, q.x, q.y, { rot: q.rot });
    }
    const pulse = power * (0.57 + 0.43 * Math.sin((t - wake) * 14));
    st.glow(...beacon, 21, k.led, { alpha: pulse, gain: 3.4 });
    st.glow(...frame.point([-84, -27]), 34, k.lampLight, { alpha: power, gain: 1.29 });
    for (const [x, y] of [
      [-86, -26],
      [-64, -28],
    ] as const)
      st.disc(...frame.point([x, y]), 3.4, k.paper, { alpha: power, gain: 2.7 });
  }
}
