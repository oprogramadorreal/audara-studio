import * as N from '../../../src/nutlight';

export const sky = N.rig('golden'),
  start = 2.61;
const gust = (x: number, span: number) => (x + Math.hypot(x, span)) * 0.5;
export const spin = (t: number) => 0.28 + 0.121 * t + 4.37 * gust(t - 1, 0.16) - 3.3 * gust(t - 3.57, 0.469);
export const drift = (t: number) => N.cam(930 + t * 35, 531 - 12 * t, 1.03 + t * 0.06);
export const aim = { x: 1080, y: 423, r: 365 };
export function hub(t: number) {
  const k = N.smootherstep(0.35, 1.387, t);
  return { x: 1164 + 5 * k, y: 449 - 87 * k + 5 * Math.sin(4 * t), r: 116 };
}
export function bridge(t: number, u: number) {
  return N.matchAt(u, N.focusAt(drift(t), hub(t)), aim, { bow: 32 });
}
export function wheel(paper = false): N.Illustration {
  const k = sky.c;
  return [
    800,
    800,
    (c) => {
      c.translate(400, 400);
      for (let i = 0; i < 4; i++) {
        const color = paper ? k.paper : i % 2 ? k.holo : N.FUR.coral.base;
        const fold = new Path2D('M0 0 Q-165 -82 -115 -364 Q-65 -150 130 -152 Q87 -36 0 0 Z');
        N.relief(c, sky, fold, [-141, -364, 351, 364], color, { edge: 9 });
        c.fillStyle = N.mixs(color, sky.hex.shadow, 0.37);
        c.fill(new Path2D('M0 0 Q87 -181 130 -152 Q102 -43 0 0'));
        c.save();
        c.clip(fold);
        c.fillStyle = N.css(paper ? k.tower : k.paper, 0.84);
        c.fill(new Path2D('M-108 -311 Q-69 -191 78 -158 L52 -141 Q-57 -163 -108 -277Z'));
        c.restore();
        c.rotate(Math.PI / 2);
      }
    },
  ];
}

// The sails turn on a fixed pin. The reflection stays with the light.
export const axle: N.Illustration = [136, 136, (c) => N.stud(c, sky, 68, 68, 43, sky.c.windowWarm)];
