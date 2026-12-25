// The meadow passes close to the lens. The mountains lie at infinity.
// Mount the same foreground illustration on either side of the line.
import * as N from '../../../src/nutlight';
import { R, k, navy, teal, gold, warm } from './car';

export function hillside(st: N.DepthStage) {
  const trees = N.bake(
    1792,
    554,
    (c) => {
      N.paintPines(c, 1792, 554, { base: N.mixs(k.leafTeal, k.leafMid, 0.18), lit: N.mixs(k.leafTealLit, gold, 0.3), seed: 34, n: 26, hr: [130, 500], ground: 0 });
    },
    { res: 0.612, anchor: [0.5, 1], flex: { root: [0, 554], tip: [0, 60], sway: 9, flutter: 0.3 } }
  );
  const forest = [-11, 7].map((x) => st.place(trees, 18, [x, -4.253, -4.62], { facing: 'fixed', castShadow: false }));
  const twig = N.bake(1024, 672, (c) => N.paintBough(c, R, 1024, 672, { seed: 21 }), { res: 0.776, flex: { root: [170, 230], tip: [930, 290], sway: 12, flutter: 0.3, leaf: 70 } });
  const near = st.place(twig, 4.53, [-11.44, 1.56, 1.37], { facing: 'fixed', castShadow: false });
  const rush = N.bakeAt(652, 370, 326, 366, (c) => {
    N.paintSpray(c, R, 571, 315, { seed: 11, base: k.leafTeal, density: 24, flowers: 8 });
    N.paintWildflowers(c, R, 510, 311, { n: 17, seed: 10 });
  }, { flex: { root: [0, 0], tip: [0, -310] } });
  for (const [x, y, z, w] of [
    [-10.12, -1.42, 1.55, 4.8],
    [-4, -1.19, 2.5, 2.84],
    [0.17, -1.32, 1.55, 3.3],
    [9.88, -0.84, 1.32, 2.54],
  ] as const)
    st.place(rush, w, [x, y, z], { facing: 'fixed', castShadow: false });
  const rock = N.bakeAt(
    946,
    870,
    473,
    861,
    (c) => {
      N.paintBoulder(c, R, 946, 841, { base: k.structDeep, lit: k.hill, seed: 39 });
      c.translate(-449, -626);
      N.paintMeadow(c, 898, 245, R, { body: 0.58, n: 247, flowers: 45 });
    },
    { res: 0.61 }
  );
  for (const x of [9.85, 11.87]) st.place(rock, 3.89, [x, -3.68, 1.3], { facing: 'fixed', castShadow: false });
  const fence = N.bakeAt(
    866,
    112,
    0,
    110,
    (c) => {
      for (let x = 14; x <= 810; x += 24)
        N.moulding(c, R, new Path2D('M' + x + ' 0 v-75'), 6, { color: teal, lit: k.warmLight });
      for (const y of [-5, -64]) {
        N.moulding(c, R, new Path2D('M9 ' + y + ' H862'), 18, { color: navy, lit: k.metalLit });
        N.strip(c, 12, y - 5, 850, 5, k.wood, gold);
      }
      for (const x of [18, 222, 426, 630, 834]) {
        N.enamel(c, R, [x - 14, -86, 28, 86], navy, { radius: 8, trim: teal, pins: false });
        N.stud(c, R, x, -88, 14, k.lampLight);
        N.pool(c, x, -88, 22, 22, warm, 0.36);
      }
    },
    { res: 0.68 }
  );
  st.place(fence, 4.96, [7.909, -0.05, -1.14], { facing: 'fixed' });
  const fringe = N.bakeAt(
    851,
    396,
    426,
    389,
    (c) => {
      N.paintSpray(c, R, 837, 365, { seed: 19, base: k.leafMid, flowers: 8 });
      N.paintWildflowers(c, R, 657, 302, { n: 8, seed: 17 });
      c.translate(-409, -12);
      N.paintMeadow(c, 820, 168, R, { n: 229, flowers: 23 });
    },
    { res: 0.84, flex: { root: [0, 0], tip: [0, -350] } }
  );
  st.place(fringe, 2.21, [8.72, -0.747, 1.47], { facing: 'fixed', castShadow: false });
  const far = st.place(twig, 5.44, [10.93, 1.76, -1.76], { facing: 'fixed', castShadow: false });
  far.rotation.y = Math.PI;

  return { near, far, forest };
}
