import * as N from '../../../src/nutlight';
import { R, k, ink, dark, gold, brass, red, plum, coral, ruby, mint, water, stamp, medallion, capsule } from './paint';

// Draw around the centre. The bake sets its origin at the first grip.
export function paintTube(c: N.C2) {
  const body = N.rr(-64, -23, 128, 46, 15);
  c.fillStyle = N.lgrad(c, 0, -23, 0, 23, [
    [0, k.paper],
    [0.08, k.lampLight],
    [0.28, capsule.lit],
    [0.64, capsule.shell],
    [0.89, capsule.shade],
    [1, ruby],
  ]);
  c.fill(body);
  c.save();
  c.clip(body);
  for (const i of [-2, -1, 0, 1, 2]) {
    c.fillStyle = N.css(k.paper, 0.34);
    c.fill(new Path2D('M' + i * 23 + ' -26l10 0l-22 43h-10Z'));
  }
  c.strokeStyle = N.css(k.paper, 0.81);
  c.lineWidth = 2.1;
  c.stroke(N.rr(-53, -20, 106, 4, 3));
  c.restore();
  const cap = N.lgrad(c, 0, -27, 0, 27, [
    [0, brass],
    [0.12, k.paper],
    [0.18, gold],
    [0.32, ruby],
    [0.35, gold],
    [0.42, brass],
    [0.76, ruby],
    [0.83, k.woodDark],
    [0.94, brass],
    [1, plum],
  ]);
  for (const d of [-1, 1]) {
    c.save();
    c.scale(d, 1);
    c.fillStyle = k.woodDark;
    c.fill(N.rr(44, -23, 21, 47, 8));
    c.fillStyle = cap;
    c.fill(N.rr(53, -26, 13, 52, 6));
    c.fillStyle = dark;
    c.fill(N.rr(32, -27, 23, 54, 6));
    c.fillStyle = N.lgrad(c, 0, -26, 0, 26, [
      [0, k.beamLit],
      [0.2, mint],
      [0.27, water],
      [0.52, k.wall],
      [0.89, dark],
      [1, k.beamLit],
    ]);
    c.fill(N.rr(35, -26, 18, 52, 4));
    c.fillStyle = cap;
    c.fill(N.rr(32, -27, 4, 54, 2));
    c.fill(N.rr(51, -27, 4, 54, 2));
    c.restore();
  }
  c.fillStyle = plum;
  c.fill(N.ell(0, 1, 18, 18));
  c.fillStyle = brass;
  c.fill(N.ell(0, 0, 18, 18));
  c.fillStyle = dark;
  c.fill(N.ell(0, 0, 15.8, 15.8));
  stamp(c, 0, 0, 24, k.paper, plum);
}

type Size = { A: number; B: number; U: number; V: number; dock: number; seat: number; s: number };
export function setup(st: N.DepthStage, { A, B, U, V, dock, seat, s }: Size) {
  const skin = (w: number, h: number, color: string, mark?: (c: N.C2) => void): N.Illustration => [
    w,
    h,
    (c) => {
      c.fillStyle = N.lgrad(c, 0, 0, 0, h, [
        [0, k.woodDark],
        [0.058, color],
        [0.92, N.mixs(color, ink, 0.52)],
        [1, ink],
      ]);
      c.fillRect(-5, -5, w + 10, h + 10);
      mark?.(c);
    },
  ];
  const { front, side, rail, pillar, top, lip, end, steel, rim } = N.pack(
    {
      pillar: skin(204, 262, dark, (c) => {
        N.enamel(c, R, [0, 0, 204, 262], k.wall, {
          rim: 11,
          trim: brass,
          detail: (g) => {
            for (let i = -2; i <= 2; i++) {
              const x = 102 + i * 29;
              g.fillStyle = dark;
              g.fill(N.rr(x - 8, 28, 16, 192, 8));
              g.fillStyle = k.beamLit;
              g.fill(N.rr(x + 3, 29, 4, 190, 3));
            }
            N.strip(g, 38, 225, 128, 6, k.slot, mint);
            medallion(g, 102, 104, 38);
          },
        });
      }),
      front: skin(356, 248, red, (c) => {
        N.enamel(c, R, [5, 4, 346, 241], ruby, {
          trim: brass,
          gloss: 0.2,
          rim: 10,
          detail: (c) => {
            c.strokeStyle = N.css(gold, 0.38);
            c.lineWidth = 3;
            c.stroke(N.rr(26, 25, 304, 198, 14));
            for (let i = -3; i <= 3; i++) {
              const x = 178 + i * 23;
              c.fillStyle = k.woodDark;
              c.fill(N.rr(x - 6, 188, 12, 17, 5));
              c.fillStyle = ruby;
              c.fill(N.rr(x - 4, 193, 8, 10, 4));
            }
            medallion(c, 178, 109, 68);
          },
        });
        N.strip(c, 69, 9, 218, 4, brass, k.paper, 0.76);
      }),
      side: skin(196, 248, plum, (c) => {
        N.enamel(c, R, [2, 5, 192, 238], ruby, {
          rim: 9,
          detail: (g) => {
            for (let i = 0; i < 7; i++) {
              const y = 54 + 21 * i;
              g.fillStyle = ink;
              g.fill(N.rr(36, y, 124, 11, 6));
              g.fillStyle = red;
              g.fill(N.rr(34, y - 2, 124, 5, 2));
            }
          },
        });
      }),
      rail: skin(26, 248, brass, (c) => {
        c.fillStyle = N.metal(c, R, 0, 26, true);
        c.fillRect(-2, 0, 30, 248);
      }),
      top: skin(362, 238, plum, (c) => {
        N.enamel(c, R, [1, 1, 360, 236], red, {
          rim: 14,
          trim: brass,
          gloss: 0.43,
          detail: (g) => {
            for (let i = 0; i < 3; i++) {
              const r = 87 - i * 10;
              g.lineWidth = i === 2 ? 5 : 2;
              g.strokeStyle = gold;
              g.stroke(N.ell(181, 119, r, r));
            }
            g.fillStyle = coral;
            g.fill(N.ell(181, 119, 63, 63));
            g.fillStyle = k.paper;
            g.fill(new Path2D('M146 103L181 126L216 103L216 116L181 139L146 116Z'));
          },
        });
      }),
      steel: skin(192, 192, dark, (c) => {
        N.enamel(c, R, [0, 0, 192, 192], k.wall, {
          rim: 14,
          detail: (g) => {
            N.relief(g, R, N.rr(18, 52, 156, 88, 13), [18, 52, 156, 88], dark, { inset: true });
            N.strip(g, 34, 92, 124, 7, k.slot, k.moon);
          },
        });
      }),
      lip: skin(362, 62, k.woodDark, (c) => {
        c.fillStyle = N.lgrad(c, 0, 0, 0, 62, [
          [0, gold],
          [0.13, brass],
          [0.34, k.metal],
          [0.38, plum],
          [0.57, ink],
          [0.73, red],
          [0.8, ruby],
          [1, plum],
        ]);
        c.fillRect(-3, -3, 368, 68);
        for (let x of [21, 341]) {
          c.fillStyle = N.metal(c, R, x - 17, x + 17, true);
          c.fillRect(x - 17, 0, 34, 62);
          N.stud(c, R, x, 31, 7);
        }
        N.strip(c, 69, 29, 224, 6, k.slot, k.paper, 0.75);
      }),
      end: skin(157, 26, k.metal, (c) => N.enamel(c, R, [2, 0, 153, 26], plum, { radius: 6 })),
      rim: skin(176, 16, k.metal, (c) => N.strip(c, 0, 1, 176, 4, gold, k.paper, 0.84)),
    },
    1.11
  );
  const x = B + dock * s,
    y = seat - 7,
    z = V;
  const tray = st.support([102 * s, s * seat, 97 * s], [A + dock * s, 0, U], { front: pillar, top: steel });
  const platform = st.support([141 * s, 12 * s, 90 * s], [x, (seat - 12) * s, z], { front: end, top: steel });
  const lid = st.support([181 * s, 31 * s, 119 * s], [x, y * s, z], { front: lip, side: lip, top });
  const walls = [
    st.support([152 * s, 14 * s, 98 * s], [x, 0, z], { front: end, top: steel }),
    ...[-1, 1].flatMap((d) => [
      st.support([178 * s, y * s, 10 * s], [x, 0, z + d * 54 * s], {
        front: d > 0 ? front : side,
        side: rail,
        top: rim,
        back: side,
      }),
      st.support([13 * s, y * s, 98 * s], [x + d * 82.5 * s, 0, z], { front: rail, side, top: rim }),
    ]),
    st.support([171 * s, y * s, 121 * s], [x, 0, z - 119.5 * s], { front: pillar, side: pillar, top: steel }),
  ];
  st.footprint(tray, 0.86);
  st.footprint(walls[0]!, 1.15, 1.12);
  return { tray, platform, walls, lid };
}
