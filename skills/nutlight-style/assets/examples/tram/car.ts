// Baked once. The long sides and the front trim share one packed sheet.
import * as N from '../../../src/nutlight';
export const R = N.rig('golden'),
  k = R.c,
  blue = N.rig('blueHour').c;
export const navy = blue.struct,
  teal = N.mixs(blue.water, blue.slot, 0.58),
  gold = k.sun,
  warm = k.lampLight;

function landing(c: N.C2) {
  N.paving(c, R, [0, 0, 1048, 520], N.mixs(navy, k.beamLit, 0.39), {
    cols: 7,
    rows: 11,
    round: 3,
    gloss: 0.27,
    variation: 0.23,
  });
  for (const x of [22, 35, 990]) {
    c.fillStyle = N.css(k.woodDark, 0.76);
    c.fillRect(x - 2, 0, 12, 520);
    c.fillStyle = gold;
    c.fillRect(x, 0, 6, 520);
  }
  for (const y of [24, 487]) N.strip(c, 2, y, 1046, 11, k.wood, gold);
  c.lineWidth = 5;
  for (const r of [144, 153, 171]) {
    c.strokeStyle = r === 171 ? k.windowWarm : N.css(k.warmLight, 0.82);
    c.stroke(N.ell(216, 298, r, r));
  }
  for (let i = 0; i < 36; i++) {
    const a = (i * N.TAU) / 36;
    N.stud(c, R, 216 + 162 * Math.cos(a), 298 + 162 * Math.sin(a), 4, gold);
  }
  N.gleam(c, 491, -35, 253, 655, k.metalLit, { alpha: 0.28, drift: -254 });
}
export function hardware() {
  const lever = N.bakeAt(
    54,
    178,
    27,
    36,
    (c) => {
      N.moulding(c, R, new Path2D('M0 -16 V125'), 13, { color: navy, lit: k.metalLit });
      N.enamel(c, R, [-11, -23, 22, 52], teal, { radius: 10, pins: false, rim: 3, trim: gold });
      N.stud(c, R, 0, -24, 10, k.warmLight);
      for (const y of [27, 34, 93, 98]) N.strip(c, -9, y, 18, 4, k.wood, gold);
    },
    { res: 2 }
  );
  const paint = (c: N.C2) => {
    c.fillStyle = navy;
    c.fillRect(0, 0, 756, 60);
    N.enamel(c, R, [1, 1, 754, 58], teal, { trim: gold, rim: 5, radius: 9, gloss: 0.44 });
    for (let i = 0; i < 12; i++) N.enamel(c, R, [17 + i * 61, 13, 52, 34], navy, { trim: blue.metal, rim: 2, pins: false });
  };
  const deck = N.bake(1048, 520, landing, { pad: 0, res: 0.82 });
  const base = N.bake(756, 60, paint, { res: 1.6 });
  const cushion = N.bake(756, 200, (c) => N.paving(c, R, [0, 0, 756, 200], blue.rack, { cols: 7, rows: 1, edge: 5 }));
  // One rail for each side. Rotate the long strip to fit beside the sill.
  const face = N.pack(
    {
      roof: [
        804,
        200,
        (c) => {
          c.translate(456, 621);
          const pipe = new Path2D('M-424 -438 Q-424 -558 -300 -558 H192 Q316 -558 316 -438');
          N.moulding(c, R, pipe, 29, { color: navy, lit: blue.metalLit });
          N.moulding(c, R, pipe, 9, { color: teal, lit: gold });
          N.enamel(c, R, [-417, -604, 726, 63], teal, { radius: 31, rim: 6, trim: gold });
          N.strip(c, -386, -562, 660, 7, k.warmLight, k.paper);
          for (const x of [-322, 220]) {
            N.moulding(c, R, new Path2D('M' + x + ' -561 v41'), 6, { color: navy, lit: k.metalLit });
            N.enamel(c, R, [x - 32, -536, 64, 28], k.wood, { trim: k.metalLit, radius: 13 });
            N.strip(c, x - 23, -525, 46, 11, k.windowWarm, k.paper);
            N.pool(c, x, -519, 97, 72, k.warmLight, 0.54);
          }
          for (let x = -348; x < 260; x += 21) N.stud(c, R, x, -580, 4, k.windowWarm);
        },
      ],
      base: [
        810,
        136,
        (c) => {
          c.translate(459, 19);
          N.enamel(c, R, [-451, 18, 794, 74], navy, { trim: teal, rim: 6, radius: 33 });
          for (const x of [-390, 282]) N.stud(c, R, x, 54, 22, k.warmLight);
          N.strip(c, -327, 49, 546, 12, k.wood, gold);
          for (let i = 0; i < 7; i++)
            for (const x of [-316 + i * 18, 102 + i * 22]) {
              N.stud(c, R, x, 72, 4, k.metal);
              N.strip(c, x - 4, 50, 9, 7, warm, k.paper);
            }
          N.enamel(c, R, [-182, 5, 256, 98], teal, { radius: 43, trim: gold, rim: 8 });
          {
            const path = new Path2D('M-120 74 L-65 22 L-49 39 L-36 30 L12 74 Z');
            c.fillStyle = k.paper;
            c.fill(path);
          }
          c.fillStyle = blue.hill;
          c.fill(new Path2D('M-112 72 L-83 46 L-75 62 L-57 54 L-28 72 Z'));
          c.fillStyle = gold;
          c.fill(N.ell(-11, 34, 10, 10));
        },
      ],
      side: [
        558,
        70,
        (c) => {
          c.translate(59, 35);
          c.rotate(Math.PI * 0.5);
          const pipe = new Path2D('M0 34 V-475');
          N.moulding(c, R, pipe, 29, { color: navy, lit: blue.metalLit });
          N.moulding(c, R, pipe, 9, { color: teal, lit: gold });
          for (const y of [-479, -468, -455, -132, -126, -91, -80, -75]) N.strip(c, -19, y, 38, 7, k.wood, gold);
          for (const y of [-389, -357, -325, -293, -261, -229, -197]) N.stud(c, R, 0, y, 5, gold);
          N.enamel(c, R, [-26, -68, 52, 100], teal, { radius: 19, rim: 6, trim: gold });
          N.stud(c, R, 0, -36, 10, gold);
        },
      ],
    },
    1.52
  );
  const arc = N.bakeAt(660, 173, 330, 195, (c) => {
    N.moulding(c, R, new Path2D('M-307 -46 Q-31 -58 0 -163 Q31 -58 307 -46'), 26, { color: navy, lit: k.metalLit });
    N.enamel(c, R, [-138, -180, 276, 60], teal, { radius: 26, rim: 5, trim: gold });
    N.stud(c, R, 0, -148, 27, gold);
  });
  const bearing = N.bakeAt(
    88,
    80,
    44,
    61,
    (c) => {
      N.enamel(c, R, [-36, -49, 72, 49], navy, { radius: 21, rim: 4, trim: k.warmLight });
      N.stud(c, R, 0, -17, 15, k.warmLight);
      N.enamel(c, R, [-42, -9, 84, 9], k.wood, { radius: 4, trim: gold, pins: false });
    },
    { res: 1.8 }
  );
  const shade = N.bakeAt(
    718,
    630,
    359,
    616,
    (c) => {
      N.enamel(c, R, [-353, -102, 706, 97], navy, { radius: 34, rim: 4, trim: k.metalLit });
      N.strip(c, -309, -74, 618, 13, teal, blue.metalLit);
      for (const x of [-336, 336]) {
        N.moulding(c, R, new Path2D('M' + x + ' -60 v-503'), 25, { color: teal, lit: blue.metalLit });
      }
      N.moulding(c, R, new Path2D('M-336 -551 H336'), 28, { color: navy, lit: k.metalLit });
      N.enamel(c, R, [-354, -599, 708, 55], navy, { radius: 24, trim: k.warmLight, rim: 5 });
      N.strip(c, -299, -559, 598, 7, k.windowWarm, k.paper);
      c.fillStyle = N.lgrad(c, 0, -106, 0, -429, [
        [0, N.css(blue.hill, 0.35)],
        [0.42, N.css(blue.led, 0.04)],
        [1, N.css(warm, 0.023)],
      ]);
      c.fillRect(-333, -543, 666, 436);
      c.fillStyle = N.css(k.paper, 0.11);
      for (const x of [-210, -99, 270]) {
        c.fill(new Path2D('M' + x + ' -543 h39 l-112 434 h-39Z'));
      }
    },
    { res: 0.85 }
  );
  return { lever, base, cushion, face, arc, bearing, deck, shade };
}
