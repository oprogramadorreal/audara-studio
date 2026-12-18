import * as N from '../../../src/nutlight';
import { R, k, gold, brass, dark, ink, plum, red, stamp } from './paint';

function drawers(c: N.C2) {
  c.fillStyle = ink;
  c.fillRect(-237, -562, 474, 562);
  N.paintCabinet(c, R, [-234, -562, 468, 562], {
    rows: 6,
    cols: 3,
    frame: k.beam,
    back: dark,
    lip: brass,
    fill(g, { row, col, w, h, random }) {
      if (row !== col && random() < 0.58) {
        // Open bay. Vary the number of envelopes inside each slot.
        const n = 2 + Math.floor(random() * 6);
        for (let i = 0; i < n; i++) {
          const x = (random() - 0.5) * w * 0.13,
            y = -h * 0.41 + i * h * 0.08;
          const paper = [k.paper, k.windowWarm, k.metalLit][i % 3]!;
          g.save();
          g.translate(x, y);
          g.rotate((random() - 0.5) * 0.29);
          stamp(g, 0, 0, w * 0.77, paper, k.woodDark);
          g.restore();
        }
        return;
      }
      const body = random() < 0.43 ? plum : k.wall;
      N.enamel(g, R, [-w / 2 + 1, -h + 2, w - 2, h - 2], body, { rim: 3, trim: ink, pins: false });
      N.enamel(g, R, [-25, -53, 50, 22], k.paper, { trim: brass, rim: 4, pins: false, radius: 3 });
      N.strip(g, -15, -19, 30, 6, brass, gold, 0.84);
    },
  });
  c.fillStyle = N.css(ink, 0.257);
  c.fillRect(-237, -562, 474, 562);
}
function ledger(c: N.C2) {
  N.paintBooks(c, R, 151);
  c.save();
  c.translate(0, 14);
  for (let i = 0; i < 7; i++) {
    const gap = i * 7;
    c.fillStyle = i % 2 ? k.paper : brass;
    c.fill(N.rr(-72 + i, -86 - gap, 131, 8, 3));
    c.fillStyle = N.css(plum, 0.41);
    c.fillRect(-71 + i, -84 - gap, 130, 2);
  }
  N.relief(c, R, N.rr(-70, -138, 131, 14, 3), [-70, -138, 131, 14], dark, { gloss: 0.43 });
  N.strip(c, -67, -139, 121, 3, brass, k.paper);
  N.relief(c, R, N.rr(-26, -142, 18, 64, 4), [-26, -142, 18, 64], red, { gloss: 0.29 });
  N.stud(c, R, -17, -102, 5, gold);
  c.restore();
}

// The furniture and everything standing on it share one top surface.
// Paint the stock once, reuse it in different groupings and scales.
export function desks(st: N.DepthStage) {
  const wood = (c: N.C2) => {
    c.fillStyle = dark;
    c.fillRect(-2, -2, 242, 148);
    N.enamel(c, R, [0, 0, 238, 142], ink, { trim: k.beam, rim: 3, gloss: 0.16, pins: false });
    N.strip(c, 9, 131, 220, 3, k.slot, k.paper, 0.71);
  };
  const { cubby, side, front, top, lit } = N.pack(
    {
      cubby: [
        474,
        562,
        (c) => {
          c.translate(237, 562);
          drawers(c);
        },
      ],
      side: [
        176,
        416,
        (c) => {
          c.fillStyle = dark;
          c.fillRect(-1, -1, 179, 418);
          N.enamel(c, R, [0, 0, 176, 416], k.wall, { rim: 13, pins: true, trim: ink });
        },
      ],
      front: [
        734,
        164,
        (c) => {
          c.fillStyle = ink;
          c.fillRect(-1, -1, 736, 166);
          N.strip(c, 0, 6, 734, 7, brass, gold, 0.81);
          for (let j = 0; j < 3; j++)
            N.enamel(c, R, [j * 240 + 8, 26, 237, 123], dark, { trim: k.wall, pins: false, gloss: 0.16 });
        },
      ],
      top: [238, 142, wood],
      lit: [
        238,
        142,
        (c) => {
          wood(c);
          // A lamp points toward the book. The pool belongs on the wood.
          N.pool(c, 74, 71, 57, 63, brass, 0.62);
          N.pool(c, 76, 72, 26, 42, k.lampLight, 0.67);
          N.gleam(c, 78, 69, 6, 68, k.lampLight, { alpha: 0.72, drift: -5 });
        },
      ],
    },
    0.82
  );
  const plant = N.bakeAt(351, 272, 176, 256, (c) => N.paintPottedPlant(c, R, 1.069, 19), { res: 1.63, defocus: 0.87 });
  const book = N.bakeAt(227, 193, 114, 174, ledger, { res: 1.697, defocus: 0.72 });
  const bulb = N.bakeAt(
    296,
    250,
    168,
    224,
    (c) => {
      const [u, v] = N.paintDeskLamp(c, R, 1.062, { pool: 0 });
      N.paintRays(c, R, [u, v], [u - 65, -2], 61, { endWidth: 116, color: gold, alpha: 0.286, shafts: 5, dust: 14 });
      N.pool(c, u, v, 73, 53, gold, 0.693);
      N.pool(c, u, v, 28, 24, k.lampLight, 0.61);
    },
    { res: 1.216, defocus: 0.64 }
  );

  const set = (stock: N.Art, w: number, base: N.Support, u: number, v: number) => {
    st.place(stock, w, base.solid.at(u, 1, v), { facing: 'fixed' });
    const size = Math.min(((stock === bulb ? 0.38 : 0.72) * w) / base.scale.x, u * 2, (1 - u) * 2);
    st.contactShadow(base, [u, v], size, Math.min(0.4, (w * 0.29) / base.scale.z));
  };
  const banks: N.Support[] = [];
  for (const x of [1.579, 7.18]) {
    const bank = st.support(x > 5 ? [1.638, 1.966, 0.66] : [1.34, 1.313, 0.66], [x, 0, -4.492], {
      front: cubby,
      side,
      top,
    });
    banks.push(bank);
    st.footprint(bank, 2.277, 1.182);
    if (x > 5) {
      set(plant, 1.205, bank, 0.724, 0.347);
      set(bulb, 1.16, bank, 0.317, 0.519);
    } else set(book, 0.769, bank, 0.74, 0.43);
  }
  const a = st.support([2.812, 0.423, 0.866], [-5.28, 0, -1.052], { front, side, top });
  set(plant, 1.492, a, 0.719, 0.516);
  set(book, 0.611, a, 0.873, 0.758);
  const b = st.support([2.323, 0.576, 0.796], [4.286, 0, 2.651], { front, side, top: lit });
  set(book, 0.59, b, 0.194, 0.414);
  set(bulb, 0.878, b, 0.43, 0.479);
  set(plant, 1.316, b, 0.768, 0.512);
  const corner = st.place(plant, 1.934, [-1.038, 0, 2.805], { facing: 'fixed' });
  st.footprint(corner, 1.07, 0.697);
  return [a, b, ...banks];
}
