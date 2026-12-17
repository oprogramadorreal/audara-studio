import * as N from '../../../src/nutlight';

export const R = N.relight('moonbase', {
  key: '#FFE098',
  rim: '#7CE7FF',
  fill: '#393C61',
  post: { exposure: 0.977, grain: 0.012, vignette: 0.245, bloom: 0.78, ca: 0.19 },
  palette: {
    metal: '#303565',
    metalLit: '#819BD3',
    device: '#161C43',
    structDeep: '#020629',
    stripAmber: '#FFAE58',
    slot: '#00D9FF',
    holo: '#41DBFF',
    screen: '#000F39',
    led: '#FF7B00',
    windowWarm: '#FFAA37',
  },
});
const exterior = N.relight('moonbase', {
  palette: {
    skyTop: '#18234C',
    haze: '#B2ADBD',
    leafMid: '#616379',
    leafNear: '#242851',
    metalLit: '#D2D8E9',
    solar: '#122B6C',
    baseMetal: '#D7D5DF',
    windowWarm: '#FFAA2D',
    lampLight: '#FFE182',
  },
});
const k = R.c;
export const poles: N.Pt[] = [
  [915, 166],
  [1261, 198],
  [1701, 213],
];
const at = (c: N.C2, x: number, y: number, f: (c: N.C2) => void) => {
  c.save();
  c.translate(x, y);
  f(c);
  c.restore();
};
export function camp() {
  let stones!: N.Art;
  const ground = N.bakeAt(
    1890,
    482,
    -224,
    -146,
    (c) => {
      const L = exterior;
      at(c, 210, 164, (g) => {
        N.paintRidge(g, 1890, 199, L, {
          knots: [
            [0, 0.13],
            [0.091, 0.521],
            [0.156, 0.358],
            [0.18, 0.435],
            [0.249, 0.149],
            [0.286, 0.37],
            [0.371, 0.62],
            [0.451, 0.54],
            [0.502, 0.59],
            [0.556, 0.489],
            [0.61, 0.66],
            [0.68, 0.47],
            [0.751, 0.65],
            [0.853, 0.352],
            [0.91, 0.45],
            [1, 0.16],
          ],
          base: '#2D3551',
          lit: '#AFB1C4',
          forest: 0,
          sun: 1.1,
          seed: 86,
          rugged: 0.872,
        });
      });
      at(c, 218, 239, (g) =>
        N.paintRidge(g, 1830, 128, L, {
          knots: [
            [0, 0.26],
            [0.105, 0.417],
            [0.164, 0.349],
            [0.227, 0.436],
            [0.284, 0.368],
            [0.47, 0.573],
            [0.81, 0.23],
            [1, 0.434],
          ],
          lit: '#CDD3DA',
          base: '#6B7283',
          sun: 1,
          seed: 616,
          rugged: 0.623,
        })
      );
      // Split at the near edge of the road, before baking the ground.
      // A moving wheel disappears behind a foreground boulder and
      // the rock keeps the same cast shadow as its distant neighbours.
      stones = N.bakeAt(
        1900,
        153,
        0,
        -101,
        (front) =>
          at(c, 208, 303, (g) =>
            N.paintScree(g, L, 1900, 251, {
              front: { c: front, edge: 158 },
              base: '#514F70',
              lit: '#D0CADA',
              rock: '#151939',
              maxSize: 115,
              density: 3.79,
              seed: 58,
              clear: (x, y, w) => (y < 92 && w > 14) || (y < 168 && x > 738 && w > 5),
            })
          ),
        { res: 1.19, rim: 0 }
      );
      for (const [x, y] of poles)
        at(c, x, y, (g) => {
          const col = L.c.baseMetal;
          g.fillStyle = N.metal(g, L, -1.8, 2.5);
          g.fillRect(-1.8, 0, 4.3, 174);
          for (const d of [-1, 1]) {
            g.fillStyle = col;
            g.fillRect(23 * d, 46, 1.72, 115);
            g.fillStyle = k.ink;
            g.fillRect(9 * d, 31, 2.7, 142);
            g.fillStyle = col;
            g.fillRect(9 * d, 35, 1.24, 110);
            g.strokeStyle = col;
            g.lineWidth = 1.07;
            g.beginPath();
            g.moveTo(0, 57);
            g.lineTo(37 * d, 182);
            g.stroke();
          }
        });
      at(c, 1401, 393, (g) =>
        N.paintDome(g, L, 273, 134, {
          light: '#FFB735',
          inside: (e) => {
            e.fillStyle = '#404369';
            e.fill(N.rr(-0.163, -0.382, 0.36, 0.38, 0.022));
            e.fillStyle = k.windowWarm;
            e.fillRect(-0.125, -0.352, 0.27, 0.26);
            e.fillStyle = '#582532';
            e.fillRect(0, -0.352, 0.016, 0.32);
            N.pool(e, -0.016, -0.134, 0.31, 0.29, k.windowWarm, 0.57);
          },
        })
      );
      for (const x of [752, 932, 1112]) at(c, x, 376, (g) => N.paintPod(g, L, 231, 56, { ribs: 9, base: '#B57842' }));
      for (const [x, w, h] of [
        [1205, 156, 82],
        [1072, 148, 97],
        [885, 179, 88],
        [1557, 62, 34],
      ])
        at(c, x, 386, (g) => {
          N.paintPod(g, L, w, h, {
            base: '#898CAA',
            ribs: 3,
            end:
              x === 1072
                ? (e) => {
                    e.fillStyle = k.ink;
                    e.fillRect(-0.84, -0.48, 1.14, 1.48);
                    e.fillStyle = k.windowWarm;
                    e.fillRect(-0.72, -0.34, 0.98, 1.4);
                    e.fillStyle = k.lampLight;
                    e.fillRect(-0.67, -0.32, 0.112, 1.4);
                  }
                : undefined,
          });
          g.fillStyle = k.metalLit;
          g.fillRect(-12, -h - 17, 2, 20);
          if (x === 885 || x === 1072) {
            g.translate(12, -h + 3);
            N.paintPod(g, L, 76, 22, { ribs: 2 });
          }
        });
      for (const [x, y, h] of [
        [654, 374, 51],
        [735, 374, 63],
        [472, 389, 39],
        [542, 389, 39],
        [1284, 410, 56],
        [1445, 412, 56],
      ])
        at(c, x, y, (g) => N.paintArray(g, L, 1.71 * h, h, { slant: x > 1017 ? -0.778 : 0.622 }));
      at(c, 1658, 390, (g) => {
        N.paintPod(g, L, 78, 34);
        g.fillStyle = N.metal(g, L, -7, 7);
        g.fillRect(-7, -68, 14, 39);
        g.strokeStyle = L.c.structDeep;
        g.lineWidth = 3;
        g.stroke(new Path2D('M-20 -32L-3 -70Q19 -57 11 -33'));
      });
    },
    { res: 1.19, rim: 0 }
  );
  return { ground, stones };
}
export function dish() {
  return N.bakeAt(
    153,
    147,
    78,
    90,
    (c) => {
      N.relief(c, exterior, new Path2D('M-59 -29 Q-27 43 21 9 Q45 -4 59 -29Z'), [-59, -29, 118, 48], k.baseMetal);
      c.fillStyle = N.lgrad(c, -48, -43, 48, -19, [
        [0, k.paper],
        [0.346, k.baseMetal],
        [1, k.metal],
      ]);
      c.fill(N.ell(0, -29, 59, 9));
      c.strokeStyle = k.metal;
      c.lineWidth = 1.51;
      c.stroke(new Path2D('M-45 -24 L0 -67 L45 -24 M0 -67 L0 -22'));
      c.fillStyle = k.metal;
      c.fill(N.rr(-4, -78, 9, 18, 3));
      c.fillStyle = N.metal(c, exterior, -7, 7);
      c.fillRect(-7, 11, 14, 21);
      c.translate(0, 28);
      c.fillStyle = k.structDeep;
      c.fill(N.ell(0, 0, 10, 10));
      c.fillStyle = k.metalLit;
      c.fill(N.ell(0, 0, 7, 7));
    },
    { res: 1.3 }
  );
}

function visor(c: N.C2) {
  const shell = N.ell(0, -79, 86, 84);
  N.relief(c, R, shell, [-87, -164, 174, 165], '#B59F9D', { gloss: 0.51, lit: '#FFE3B8' });
  c.fillStyle = N.metal(c, R, -65, 64);
  c.fill(N.rr(-66, -18, 134, 18, 7));
  N.relief(c, R, N.ell(25, -84, 63, 61, 0.29), [-41, -146, 133, 123], '#0A1944', {
    gloss: 0.198,
    inset: true,
    lit: '#16437E',
  });
  c.strokeStyle = '#97C7FF';
  c.lineWidth = 2;
  c.beginPath();
  c.arc(29, -89, 54, 5.28, 6.73);
  c.stroke();
  c.fillStyle = N.css(k.paper, 0.72);
  c.fill(N.ell(69, -117, 3, 10, -0.38));
  N.relief(c, R, N.ell(-47, -84, 15, 26), [-62, -110, 30, 52], k.baseMetal);
  for (let i = 0; i < 4; i++) c.fillRect(-42 + i * 11, -46 + i * 3.21, 6, 6);
}
const port = (d: number) =>
  N.smooth(
    [
      [d, 402],
      [94 + d, 56 + d],
      [177 + d, d],
      [1441 - d, d],
      [1507 - d, 44 + d],
      [1669 - d, 453],
      [1584 - d, 591 - d],
      [1524 - d, 634 - d],
      [102 + d, 636 - d],
      [d, 540 - d],
    ],
    true,
    0.21
  );
export function bridge() {
  return N.bakeAt(
    2190,
    1100,
    106,
    145,
    (c) => {
      c.save();
      c.translate(306, -78);
      const wall = N.rr(-429, -125, 2330, 1360, 21);
      wall.addPath(port(30));
      c.fillStyle = k.structDeep;
      c.fill(wall, 'evenodd');
      N.paintOpening(c, R, 1669, 613, { outline: port, edge: 61, lamp: 0, light: '#FFAE38', glass: 0.005 });
      c.restore();
      at(c, 433, 67, (g) => {
        g.rotate(0.236);
        N.strip(g, -4, -31, 13, 343, k.windowWarm, k.paper);
      });
      at(c, 1816, -6, (g) => {
        g.rotate(-0.34);
        N.strip(g, -4, -31, 15, 223, k.windowWarm, k.paper);
      });
      at(c, 35, -12, (g) => {
        const lamp = '#FFAF26';
        g.fillStyle = N.lgrad(g, 22, 23, 153, 802, [
          [0, '#764030'],
          [0.36, '#CF6322'],
          [0.77, '#6C453C'],
          [1, '#323454'],
        ]);
        g.fillRect(-140, -153, 359, 1046);
        g.fillStyle = k.metal;
        g.fill(
          N.polyPath([
            [276, -103],
            [354, -103],
            [159, 784],
            [72, 834],
          ])
        );
        for (const [i, y] of [38, 224, 431, 694, 892].entries()) {
          at(g, 0, y, (z) => {
            const w = 397 - i * 38;
            N.pool(z, 65, 51, 233, 183, lamp, 0.961);
            z.transform(1, 0.175 - i * 0.054, 0, 1, 0, 0);
            N.paintWorktop(z, R, w, { depth: 15, shift: 54, base: '#A58174', accent: lamp });
            N.strip(z, -w / 2, 22, w * 0.931, 8, lamp, k.paper);
            if (i === 1) {
              z.translate(94, 2);
              N.paintSmallPlant(z, R, 1.7, 15);
              z.translate(-62, 0);
              N.paintSmallPlant(z, R, 2.49, 62, 2);
              z.translate(1, -93);
              N.paintSpray(z, R, 203, 109, { base: '#182B10', lit: '#868332', broad: true, seed: 33, density: 13 });
            }
            if (i === 2) {
              z.translate(107, -1);
              N.paintBookRow(z, R, 94, 86, 342);
              z.translate(-73, 0);
              visor(z);
            }
            if (i === 3) {
              N.paintSmallPlant(z, R, 2.42, 37);
              z.translate(85, 0);
              N.paintSmallPlant(z, R, 1.3, 34);
            }
            if (i === 4) N.paintBookRow(z, R, 216, 134);
          });
        }
      });
      at(c, 1270, 797, (g) => {
        g.transform(1, 0.039, 0, 1, 0, 0);
        N.paintWorktop(g, R, 1950, { base: '#0A0E31', depth: 62, shift: 90, accent: '#B17269', cabinet: 179 });
        for (const i of [-2, -1, 0, 1, 2]) {
          at(g, 22 + i * 362, -161, (z) =>
            N.paintConsole(z, R, 375, {
              tilt: 0,
              slant: -0.273,
              draw: (ctx) =>
                i === -1
                  ? N.paintTelemetry(ctx, R, 490, 275, { light: k.slot, seed: i + 7 })
                  : N.paintReadout(ctx, R, 490, 275, {
                      light: k.slot,
                      diagram: i === 2 ? 'bars' : i === -2 ? 'network' : i ? 'code' : 'wire',
                      seed: i + 67,
                    }),
            })
          );
        }
        at(g, -411, -6, (z) => {
          z.scale(1, 1.731);
          N.paintKeyboard(z, R, 397);
        });
        for (let i = 0; i < 9; i++) {
          N.strip(g, -619 + i * 44, -65, 39, 8, i % 3 ? k.slot : k.led, k.paper);
          N.strip(g, -638 + i * 43, -39, 36, 6, i % 4 ? k.slot : k.led, k.paper);
          if (i > 4) N.strip(g, -674 + i * 43, -26, 34, 4, k.slot, k.paper);
        }
      });
      at(c, 1440, 892, (g) => {
        g.transform(1, 0.046, 0, 1, 0, 0);
        N.paintWorktop(g, R, 1326, {
          base: '#DC996B',
          depth: 92,
          shift: 261,
          cabinet: 146,
          accent: k.windowWarm,
          wash: '#FFD79C',
          surface: (e) => {
            N.pool(e, 216, 19, 536, 151, '#FFB642', 0.76);
            N.strip(e, -633, -83, 9, 185, k.led, k.paper);
          },
        });
        N.pool(g, -266, 1, 176, 38, k.ink, 0.86);
      });
      at(c, 1177, 858, (g) => {
        N.band(g, 0, 0, 166, 31, 29, N.metal(g, R, -166, 166), k.metal, k.metalLit);
        N.band(g, 0, -2, 141, 25, 4, k.metal, k.structDeep, k.slot);
        N.strip(g, -56, 3, 113, 7, k.slot, k.paper);
      });
    },
    { res: 1.1, rim: 0 }
  );
}
export function counter() {
  return N.bakeAt(
    2300,
    673,
    154,
    344,
    (c) => {
      at(c, 964, 83, (g) => {
        g.transform(1, 0.108, 0, 1, 0, 0);
        N.paintWorktop(g, R, 2430, {
          depth: 86,
          shift: 171,
          base: '#060927',
          cabinet: 285,
          accent: '#55466A',
          wash: '#101A45',
          surface: (z, w, h) => {
            N.strip(z, 234, -76, 207, 8, k.windowWarm, k.paper);
            N.strip(z, 234, -67, 9, h * 0.814, k.windowWarm, k.paper);
            N.strip(z, 243, 61, 361, 9, k.windowWarm, k.paper);
            N.strip(z, -w * 0.5, -75, 541, 8, k.led, k.paper);
          },
        });
        for (const x of [-430, -221, 51, 535, 910])
          N.gleam(g, x, -80, 58, 171, x % 2 ? k.slot : k.windowWarm, { drift: 19, alpha: 0.201, seed: x });
      });
      at(c, 813, 96, (g) => {
        g.scale(1, 0.446);
        N.paintConsole(g, R, 702, {
          slant: -0.365,
          tilt: 0.191,
          draw: (z) => N.paintTelemetry(z, R, 490, 275, { light: k.slot, seed: 18 }),
        });
      });
      at(c, 1469, 113, (g) => {
        g.scale(1, 0.44);
        N.paintConsole(g, R, 296, {
          tilt: 0.208,
          slant: -0.116,
          draw: (z) => N.paintReadout(z, R, 490, 275, { diagram: 'code' }),
        });
      });
      at(c, 341, 44, (g) => {
        g.scale(-1, 1);
        N.paintMug(
          g,
          N.relight('moonbase', { palette: { device: '#655666', chairLit: '#BC89A7', windowWarm: '#1C4166' } }),
          3.08
        );
      });
      at(c, 81, 61, (g) => {
        g.scale(-1, 1);
        N.paintBooks(g, R, 353);
      });
      at(c, 1892, 65, (g) => N.paintPottedPlant(g, R, 1.48));
      at(c, 1845, 167, (g) => N.paintBooks(g, R, 322));
    },
    { rim: 0, res: 0.912 }
  );
}
