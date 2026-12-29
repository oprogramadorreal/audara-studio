// What furnishes a room (05): books in sets and piles, what people keep among them, a ladder for the high shelves, a
// woven rug, and the light a window lays on the floor. Colours come from the rig, so a room keeps its things by day.
import { lerp, mulberry32, TAU } from '../engine/util';
import { polyPath, rr, smooth, type Pt } from './art';
import { css, mixs, vivid } from './color';
import { pool, relief, stud, type C2 } from './finish';
import type { Rig } from './light';
import { ell, lgrad, paintLeaf, paintSmallPlant, rgrad } from './props';

export type Keepsake = 'lamp' | 'globe' | 'acorns' | 'clock' | 'picture' | 'sand' | 'plant' | 'vase';
/** How far each reaches to a side, as a share of its height. */
const HALF: Record<Keepsake, number> = { lamp: 0.41, globe: 0.4, acorns: 0.34, clock: 0.4, picture: 0.42, sand: 0.28, plant: 0.42, vase: 0.3 };
const KEEPSAKES = Object.keys(HALF) as Keepsake[];

/** An acorn about 2r tall, round its middle. */
export function paintAcorn(c: C2, R: Rig, r: number, turn = 0) {
  const k = R.c, nut = mixs(k.wallLit, k.rug, 0.4), cap = mixs(k.woodDark, k.wood, 0.45), dark = mixs(k.woodDark, k.rackGroove, 0.4);
  const cup = new Path2D('M-.92 -.12 C-.94 -.86 -.4 -1 0 -1 C.4 -1 .94 -.86 .92 -.12 Q0 .16 -.92 -.12 Z');
  c.save();
  c.rotate(turn);
  c.scale(r, r);
  c.fillStyle = lgrad(c, -0.8, 0, 0.8, 0, [[0, mixs(nut, k.lampLight, 0.5)], [0.5, nut], [1, mixs(nut, k.woodDark, 0.55)]]);
  c.fill(new Path2D('M-.74 -.2 C-.74 .5 -.3 .84 0 1.06 C.3 .84 .74 .5 .74 -.2 Z'));
  if (r > 16) {
    // (close up: a streak of light down the nut, and the shade of its cup on it)
    c.fillStyle = css(k.warmLight, 0.5);
    c.fill(new Path2D('M-.55 -.02 C-.56 .3 -.42 .52 -.24 .7 C-.36 .44 -.38 .2 -.36 0 Z'));
    c.fillStyle = css(dark, 0.42);
    c.fill(new Path2D('M-.74 -.2 L-.73 .02 Q0 .3 .73 .02 L.74 -.2 Z'));
  }
  c.fillStyle = cap;
  c.fill(new Path2D('M-.1 -.94 L-.02 -1.36 L.17 -1.33 L.12 -.94 Z'));
  c.fill(cup);
  if (r > 16) {
    // Its scales, in rows that bend with the cup.
    c.save();
    c.clip(cup);
    c.strokeStyle = css(dark, 0.72);
    c.lineWidth = 0.055;
    const rows = new Path2D();
    for (let i = -7; i < 8; i++) {
      rows.moveTo(i * 0.27, -1.1);
      rows.quadraticCurveTo(i * 0.27 + 0.22, -0.5, i * 0.27 - 0.1, 0.2);
      rows.moveTo(i * 0.27, -1.1);
      rows.quadraticCurveTo(i * 0.27 - 0.22, -0.5, i * 0.27 + 0.1, 0.2);
    }
    c.stroke(rows);
    c.fillStyle = lgrad(c, -0.9, 0, 0.9, 0, [[0, css(k.warmLight, 0.24)], [0.4, css(k.warmLight, 0)], [0.62, css(dark, 0)], [1, css(dark, 0.62)]]);
    c.fillRect(-1, -1.1, 2, 1.4);
    c.restore();
  }
  c.fillStyle = css(k.warmLight, 0.5);
  c.fill(new Path2D('M-.74 -.34 C-.7 -.76 -.36 -.88 -.06 -.9 C-.4 -.74 -.54 -.6 -.58 -.3 Z'));
  c.restore();
}

/** Paper keeps its white in a blue hall and by lamplight. */
const paperOf = (R: Rig) => mixs(R.c.paper, R.c.lampLight, 0.3);
/** Lines of text as bars, `n` of them down a column, the last one short. */
function lines(c: C2, x: number, y: number, w: number, n: number, step: number, ink: string, rnd: () => number) {
  const bars = new Path2D();
  for (let i = 0; i < n; i++) bars.addPath(rr(x, y + i * step, w * (i === n - 1 ? 0.42 + 0.3 * rnd() : 0.86 + 0.14 * rnd()), 0.46 * step, 0.23 * step));
  c.fillStyle = ink;
  c.fill(bars);
}
/** A sheet of paper round its middle, to hold, to send or to pin up: a heading, a `picture` if it has one (drawn from
 * the top left of its own box) and lines of text as bars. `lines: 0` leaves the rest of the sheet blank. */
export function paintPage(c: C2, R: Rig, w: number, h: number, o: {
  heading?: string | false; picture?: (c: C2, w: number, h: number) => void; lines?: number; paper?: string; seed?: number;
} = {}) {
  if (!(w > 0 && h > 0)) return;
  const k = R.c, paper = o.paper ?? paperOf(R), rnd = mulberry32(o.seed ?? 4), u = Math.min(w, h) / 200, m = 16 * u, wide = w - 2 * m;
  let y = -h / 2 + 15 * u;
  c.save();
  relief(c, R, rr(-w / 2, -h / 2, w, h, 11 * u), [-w / 2, -h / 2, w, h], paper, { edge: 4 * u, shade: 0.1, lit: k.paper });
  if (o.heading !== false) {
    c.fillStyle = o.heading ?? mixs(k.holo, k.structLit, 0.3);
    c.fill(rr(-w / 2 + m, y, 0.4 * wide, 10 * u, 5 * u));
    y += 21 * u;
  }
  if (o.picture) {
    const tall = Math.min(0.62 * wide, 0.5 * h);
    c.save();
    c.translate(-w / 2 + m, y);
    c.clip(rr(0, 0, wide, tall, 7 * u));
    o.picture(c, wide, tall);
    c.restore();
    y += tall + 13 * u;
  }
  lines(c, -w / 2 + m, y, wide, o.lines ?? Math.max(1, Math.floor((h / 2 - m - y) / (16 * u))), 16 * u, css(k.woodDark, 0.5), rnd);
  c.restore();
}
/** An open book standing on the foot of its spine, `w` across. From behind it is someone's book: the covers are to us
 * and the tops of the pages show over them. With `pages` it is ours: two pages, each with lines or what `pages` draws
 * on it from its top left. */
export function paintOpenBook(c: C2, R: Rig, w: number, o: {
  cover?: string; pages?: true | ((c: C2, w: number, h: number, side: -1 | 1) => void); seed?: number;
} = {}) {
  if (!(w > 0)) return;
  const k = R.c, cover = o.cover ?? mixs(k.book1, k.wood, 0.1), gold = mixs(k.led, k.warmLight, 0.37), paper = paperOf(R), rnd = mulberry32(o.seed ?? 6);
  c.save();
  c.scale(w / 210, w / 210);
  if (o.pages) {
    for (const s of [-1, 1] as const)
      relief(c, R, new Path2D(`M0 -128 L${s * 101} -136 Q${s * 105} -136 ${s * 105} -131 L${s * 105} -9 Q${s * 105} -4 ${s * 100} -4 L0 2 Z`), [s < 0 ? -105 : 0, -136, 105, 138], cover, { edge: 3 });
    for (const s of [-1, 1] as const) {
      // The block of pages, a few edges of it showing, and the leaf on top.
      for (const [i, tone] of [0.3, 0.16, 0].entries()) {
        const x = s * (99 - 2.2 * i), d = 2.4 * i;
        c.fillStyle = mixs(paper, k.wood, tone);
        c.fill(new Path2D(`M0 ${-122 - d} C${s * 26} ${-137 - d} ${s * 64} ${-136 - d} ${x} ${-129 - d} L${x} ${-11 - d} C${s * 64} ${-18 - d} ${s * 26} ${-19 - d} 0 ${-4 - d} Z`));
      }
      const leaf = new Path2D(`M0 -126.8 C${s * 26} -141.8 ${s * 64} -140.8 ${s * 94.6} -133.8 L${s * 94.6} -15.8 C${s * 64} -22.8 ${s * 26} -23.8 0 -8.8 Z`);
      c.save();
      c.clip(leaf);
      c.save();
      c.translate(s < 0 ? -84 : 12, -124);
      if (typeof o.pages === 'function') o.pages(c, 72, 92, s);
      else lines(c, 0, 2, 72, 8, 11.6, css(k.woodDark, 0.5), rnd);
      c.restore();
      c.fillStyle = lgrad(c, 0, 0, s * 95, 0, [[0, css(k.woodDark, 0.5)], [0.1, css(k.woodDark, 0.2)], [0.3, css(k.woodDark, 0)], [0.8, css(k.paper, 0)], [1, css(k.paper, 0.4)]]);
      c.fillRect(-100, -145, 200, 145);
      c.restore();
    }
  } else {
    for (const s of [-1, 1] as const) {
      c.fillStyle = mixs(paper, k.wood, s < 0 ? 0.2 : 0.06);
      c.fill(new Path2D(`M0 -122 Q${s * 40} -142 ${s * 92} -132 L${s * 94} -120 L0 -112 Z`));
      c.strokeStyle = css(k.woodDark, 0.3);
      c.lineWidth = 1.3;
      for (const d of [4, 8]) c.stroke(new Path2D(`M0 ${-122 + d} Q${s * 40} ${-141 + d} ${s * 92} ${-131 + d}`));
      relief(c, R, new Path2D(`M0 -116 L${s * 100} -126 Q${s * 105} -126 ${s * 105} -120 L${s * 103} -6 Q${s * 102} 0 ${s * 96} 0 L0 6 Z`), [s < 0 ? -105 : 0, -126, 105, 132], s < 0 ? mixs(cover, k.wood, 0.25) : cover, { edge: 4, gloss: 0.25 });
      c.strokeStyle = css(gold, 0.8);
      c.lineWidth = 2;
      c.stroke(new Path2D(`M${s * 14} -108 L${s * 93} -115 L${s * 91} -12 L${s * 14} -6 Z`));
      c.fillStyle = css(gold, 0.85);
      c.fill(ell(s * 53, -60, 10, 10));
    }
    relief(c, R, rr(-8, -120, 16, 128, 5), [-8, -120, 16, 128], mixs(cover, k.woodDark, 0.3), { edge: 3 });
  }
  c.restore();
}

type Box = readonly [x: number, y: number, w: number, h: number];
const PRINTS = ['peaks', 'planet', 'leaf', 'sea', 'acorn'] as const;
/** What a picture shows: the moon over the mountains, a planet with its ring, a sprig, a low sun on the water, an acorn. */
export type Print = (typeof PRINTS)[number];

/** A print filling a box, in flat shapes and a few inks. */
function print(c: C2, R: Rig, [x, y, w, h]: Box, what: Print) {
  const k = R.c, s = Math.min(w, h) / 100, a = w / 2 / s, b = h / 2 / s;
  const night = mixs(k.rackGroove, k.book2, 0.3), blue = vivid(mixs(k.book2, k.holo, 0.24), 1.3), pale = mixs(k.lampLight, k.paper, 0.45);
  const field = (top: string, foot: string) => {
    c.fillStyle = lgrad(c, 0, -b, 0, b, [[0, top], [1, foot]]);
    c.fillRect(-a, -b, 2 * a, 2 * b);
  };
  const dots = (list: readonly (readonly [number, number, number])[]) => {
    const p = new Path2D();
    for (const [u, v, r] of list) p.addPath(ell(u * a, v * b, r, r));
    c.fillStyle = css(pale, 0.8);
    c.fill(p);
  };
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  c.translate(x + w / 2, y + h / 2);
  c.scale(s, s);
  if (what === 'peaks') {
    field(night, mixs(blue, k.holo, 0.3));
    dots([[-0.7, -0.78, 1.4], [-0.3, -0.52, 1], [0.76, -0.86, 1.1], [0.02, -0.88, 1.2], [-0.84, -0.3, 0.9]]);
    c.fillStyle = css(pale, 0.16);
    c.fill(ell(0.34 * a, -0.44 * b, 20, 20));
    c.fillStyle = pale;
    c.fill(ell(0.34 * a, -0.44 * b, 11.5, 11.5));
    // each mountain a dark face and, toward the moon, a lit one
    for (const [at, top, half, near] of [[0.66, -0.04, 0.62, 0], [-0.52, -0.2, 0.78, 0], [0.12, 0.24, 0.7, 1]] as const) {
      const shade = near ? mixs(night, blue, 0.18) : mixs(night, blue, 0.6), px = at * a, py = top * b;
      c.fillStyle = shade;
      c.fill(polyPath([[px - half * a, b], [px, py], [px + half * a, b]]));
      c.fillStyle = near ? mixs(shade, k.holo, 0.26) : mixs(shade, mixs(k.holo, k.paper, 0.5), 0.42);
      c.fill(polyPath([[px, py], [px + half * a, b], [px + 0.22 * half * a, b], [px + 0.08 * half * a, py + 0.42 * (b - py)], [px - 0.07 * half * a, py + 0.26 * (b - py)]]));
    }
  } else if (what === 'planet') {
    field(mixs(night, k.holo, 0.07), mixs(night, k.book1, 0.3));
    dots([[-0.74, -0.7, 1.5], [0.52, -0.82, 1.1], [0.84, -0.22, 1.5], [-0.86, 0.36, 1], [-0.34, 0.8, 1.3], [0.62, 0.72, 1], [-0.1, -0.9, 0.9]]);
    const ring = (from: number) => {
      c.save();
      c.rotate(-0.36);
      c.beginPath();
      c.ellipse(0, 0, 45, 12, 0, from, from + Math.PI);
      c.lineWidth = 5.5;
      c.strokeStyle = pale;
      c.stroke();
      c.restore();
    };
    ring(Math.PI);
    const ball = ell(0, 0, 26, 26), ink = mixs(k.rug, k.lampLight, 0.34);
    c.fillStyle = ink;
    c.fill(ball);
    c.save();
    c.clip(ball);
    c.rotate(-0.36);
    c.fillStyle = mixs(ink, k.lampLight, 0.5);
    c.fillRect(-30, -17, 60, 7);
    c.fillRect(-30, 9, 60, 4);
    c.fillStyle = css(mixs(k.rug, k.woodDark, 0.5), 0.55);
    c.fill(new Path2D('M-30 -30 H30 V30 H-30 Z M7 -34 A29 29 0 1 0 7 24 A29 29 0 1 0 7 -34 Z'), 'evenodd');
    c.restore();
    ring(0);
  } else if (what === 'leaf') {
    field(mixs(k.paper, k.lampLight, 0.3), mixs(k.paper, k.wallLit, 0.4));
    const stem = (t: number): Pt => [6 * Math.sin(2.4 * t) - 2, lerp(0.76, -0.62, t) * b], green = vivid(mixs(k.plant, k.plantLit, 0.3), 1.4), line = new Path2D(), leaves = new Path2D(), half = new Path2D();
    for (let i = 0; i < 13; i++) line.lineTo(...stem(i / 12));
    c.lineWidth = 2;
    c.lineCap = 'round';
    c.strokeStyle = green;
    c.stroke(line);
    for (let i = 0; i < 9; i++) {
      const [u, v] = stem(0.18 + i * 0.1025), side = i === 8 ? 0 : i % 2 ? 1 : -1, long = 25 - 1.5 * i;
      const m = new DOMMatrix().translateSelf(u, v).rotateSelf(side * (62 - 3.4 * i)).scaleSelf(long / 10, long / 10);
      leaves.addPath(new Path2D('M0 0 C-4.6 -2.6 -4 -7.4 0 -11 C4 -7.4 4.6 -2.6 0 0 Z'), m);
      half.addPath(new Path2D('M0 0 C4.6 -2.6 4 -7.4 0 -11 Z'), m);
    }
    c.fillStyle = green;
    c.fill(leaves);
    c.fillStyle = vivid(mixs(k.plantLit, k.lampLight, 0.22), 1.3);
    c.fill(half);
  } else if (what === 'sea') {
    const sky = mixs(k.brainShade, k.rug, 0.4), sea = vivid(mixs(night, k.leafTealLit, 0.75), 1.3), line = 0.18 * b;
    field(mixs(sky, k.brainDeep, 0.6), mixs(sky, k.lampLight, 0.85));
    c.fillStyle = pale;
    c.fill(ell(0, line - 7, 24, 24));
    c.fillStyle = sea;
    c.fillRect(-a, line, 2 * a, b);
    c.fillStyle = mixs(pale, sky, 0.3);
    for (const [v, r] of [[0.1, 21], [0.26, 14], [0.44, 17], [0.64, 9], [0.86, 12]] as const) c.fill(rr(-r + 3 * Math.sin(40 * v), line + v * (b - line), 2 * r, 2.6, 1.3));
    c.fillStyle = mixs(sea, night, 0.6);
    c.fill(new Path2D(`M${-a} ${line} L${-0.86 * a} ${line - 9} L${-0.62 * a} ${line - 4} L${-0.44 * a} ${line} Z`));
    // (a small boat on its way home)
    c.fill(new Path2D(`M${0.56 * a} ${line + 1} h15 l-3.4 4.6 h-8.6 Z M${0.56 * a + 6.6} ${line} v-15 l8 13 Z`));
  } else {
    field(vivid(mixs(k.leafTealLit, k.holo, 0.1), 1.3), vivid(mixs(k.leafTealLit, night, 0.35), 1.3));
    c.translate(0, 2);
    paintAcorn(c, R, 33, 0.3);
  }
  c.restore();
}

/** A framed picture on a wall: a wooden moulding, a paper mount and a print, in the box of its frame. `seed` picks
 * what it shows, and pictures with seeds in a row all differ. */
export function paintPicture(c: C2, R: Rig, [x, y, w, h]: Box, o: { print?: Print; seed?: number; wood?: string } = {}) {
  if (!(w > 0 && h > 0)) return;
  const k = R.c, m = Math.min(w, h), f = 0.03 * m + Math.min(5, 0.05 * m), g = f + 0.12 * m, frame = rr(x, y, w, h, 0.02 * m);
  c.save();
  c.translate(-R.L[0] * 0.05 * m, -R.L[1] * 0.05 * m);
  c.fillStyle = css(mixs(k.woodDark, R.hex.shadow, 0.5), 0.3);
  c.fill(frame);
  c.restore();
  relief(c, R, frame, [x, y, w, h], o.wood ?? k.woodDark, { edge: 0.4 * f });
  c.fillStyle = mixs(k.paper, k.wallLit, 0.16);
  c.fillRect(x + f, y + f, w - 2 * f, h - 2 * f);
  // (the moulding's shadow on the mount, on the side the light comes from)
  c.fillStyle = css(k.woodDark, 0.34);
  c.fillRect(x + f, y + f, w - 2 * f, 0.022 * m);
  c.fillRect(R.L[0] < 0 ? x + f : x + w - f - 0.022 * m, y + f, 0.022 * m, h - 2 * f);
  print(c, R, [x + g, y + g, w - 2 * g, h - 2 * g], o.print ?? PRINTS[Math.abs(Math.round(o.seed ?? 0)) % PRINTS.length]!);
}

/** Something kept on a shelf, a desk or a sill: h tall, standing on the origin. The lamp lights what is round it, so
 * paint it after its neighbours. The seed picks a plant's leaves or what a picture shows. */
export function paintKeepsake(c: C2, R: Rig, kind: Keepsake, h: number, seed = 1) {
  if (!(h > 0)) return;
  const k = R.c, side = R.L[0] >= 0 ? 1 : -1;
  const brass = mixs(k.led, k.wood, 0.3), gold = mixs(k.warmLight, k.lampLight, 0.6), bronze = mixs(brass, k.woodDark, 0.6);
  const turned = (r: number) => lgrad(c, -r * side, 0, r * side, 0, [[0, bronze], [0.45, brass], [0.74, gold], [0.8, brass], [1, bronze]]);
  c.save();
  c.scale(h / 100, h / 100);
  if (kind !== 'lamp') pool(c, 0, 1, 46 * (HALF[kind] / 0.36), 6, k.rackGroove, 0.62);
  if (kind === 'lamp') {
    pool(c, 0, -54, 140, 118, k.warmLight, 0.62);
    c.fillStyle = turned(22);
    c.fill(rr(-22, -8, 44, 8, 3));
    c.fill(rr(-13, -16, 26, 10, 3));
    const globe = ell(0, -56, 41, 41);
    c.fillStyle = rgrad(c, 0, -58, 43, [[0, mixs(k.lampLight, k.paper, 0.8)], [0.5, k.lampLight], [0.84, mixs(k.lampLight, k.warmLight, 0.6)], [1, mixs(k.warmLight, k.rug, 0.3)]]);
    c.fill(globe);
    // Paper over thin hoops.
    c.strokeStyle = css(mixs(k.warmLight, k.rug, 0.35), 0.62);
    c.lineWidth = 2;
    c.beginPath();
    for (const r of [14, 31]) {
      c.moveTo(r, -56);
      c.ellipse(0, -56, r, 41, 0, 0, TAU);
    }
    c.moveTo(-41, -56);
    c.lineTo(41, -56);
    c.stroke();
    c.fillStyle = turned(12);
    c.fill(rr(-12, -100, 24, 6, 2.4));
  } else if (kind === 'globe') {
    const sea = mixs(k.book2, k.holo, 0.38), land = mixs(k.plantLit, k.lampLight, 0.22);
    c.fillStyle = turned(26);
    c.fill(rr(-26, -6, 52, 6, 2.6));
    c.fill(rr(-5, -20, 10, 15, 2));
    c.translate(0, -58);
    c.rotate(0.38 * side);
    c.strokeStyle = brass;
    c.lineWidth = 4.4;
    c.beginPath();
    c.arc(0, 0, 38, 0.5 * Math.PI, 1.5 * Math.PI, side < 0);
    c.stroke();
    const ball = ell(0, 0, 33, 33);
    c.fillStyle = rgrad(c, 12 * side, -13, 50, [[0, mixs(sea, k.paper, 0.45)], [0.42, sea], [1, mixs(sea, k.rackGroove, 0.66)]]);
    c.fill(ball);
    c.save();
    c.clip(ball);
    c.fillStyle = land;
    for (const p of [
      [[-22, -20], [-7, -27], [6, -21], [1, -11], [-6, -8], [-9, 2], [-17, -3], [-21, -10]],
      [[-9, 6], [2, 4], [8, 12], [2, 24], [-4, 27], [-9, 16]],
      [[17, -19], [31, -14], [33, 4], [25, 13], [18, 5], [19, -5], [12, -10]],
    ] as Pt[][]) c.fill(smooth(p, true, 0.3));
    c.strokeStyle = css(k.paper, 0.2);
    c.lineWidth = 1;
    c.stroke(new Path2D('M-33 0 Q0 7 33 0 M-29 -16 Q0 -10 29 -16 M-29 16 Q0 23 29 16'));
    c.fillStyle = css(k.rackGroove, 0.34);
    c.fill(new Path2D(side > 0 ? 'M-34 -34 L-8 -34 Q-28 0 -4 34 L-34 34 Z' : 'M34 -34 L8 -34 Q28 0 4 34 L34 34 Z'));
    c.restore();
    for (const y of [-39, 39]) stud(c, R, 0, y, 4, gold);
  } else if (kind === 'acorns') {
    const jar = rr(-31, -82, 62, 82, [18, 18, 9, 9]), rnd = mulberry32(seed + 5);
    c.fillStyle = css(k.paper, 0.13);
    c.fill(jar);
    c.save();
    c.clip(jar);
    for (const [x, y] of [[-19, -45], [2, -48], [20, -43], [-10, -33], [11, -31], [-21, -20], [22, -19], [1, -18], [-11, -7], [12, -6]] as const) {
      c.save();
      c.translate(x, y);
      paintAcorn(c, R, 11.4, (rnd() - 0.5) * 2.6);
      c.restore();
    }
    c.fillStyle = lgrad(c, -31, 0, 31, 0, [[0, css(k.rackGroove, 0.4)], [0.2, css(k.rackGroove, 0)], [0.8, css(k.rackGroove, 0)], [1, css(k.rackGroove, 0.34)]]);
    c.fillRect(-31, -82, 62, 82);
    c.restore();
    c.fillStyle = css(k.paper, 0.6);
    c.fill(rr(-24, -70, 5, 52, 2.5));
    c.fillStyle = css(k.paper, 0.28);
    c.fill(rr(18, -68, 3, 40, 1.5));
    c.strokeStyle = css(k.paper, 0.4);
    c.lineWidth = 1.7;
    c.stroke(jar);
    c.fillStyle = turned(27);
    c.fill(rr(-27, -92, 54, 12, 3.4));
    c.fill(rr(-6, -100, 12, 9, 4));
  } else if (kind === 'clock') {
    c.fillStyle = bronze;
    c.fill(polyPath([[-27, -16], [-19, -12], [-29, 0], [-34, 0]]));
    c.fill(polyPath([[27, -16], [19, -12], [29, 0], [34, 0]]));
    for (const s of [-1, 1]) {
      c.save();
      c.translate(20 * s, -84);
      c.rotate(0.5 * s);
      c.fillStyle = turned(14);
      c.fill(new Path2D('M-14 0 A14 13 0 0 1 14 0 Z'));
      c.restore();
    }
    c.fillStyle = turned(39);
    c.fill(ell(0, -47, 39, 39));
    c.fillStyle = mixs(k.woodDark, k.rackGroove, 0.4);
    c.fill(ell(0, -47, 32.6, 32.6));
    c.fillStyle = lgrad(c, 0, -78, 0, -16, [[0, k.paper], [1, mixs(k.paper, k.wallLit, 0.4)]]);
    c.fill(ell(0, -47, 30.6, 30.6));
    c.strokeStyle = k.ink;
    c.lineCap = 'round';
    c.lineWidth = 2;
    c.beginPath();
    for (let i = 0; i < 12; i++) {
      const a = (TAU * i) / 12, r = i % 3 ? 26 : 23;
      c.moveTo(r * Math.cos(a), -47 + r * Math.sin(a));
      c.lineTo(28 * Math.cos(a), -47 + 28 * Math.sin(a));
    }
    c.stroke();
    c.lineWidth = 3.4;
    c.stroke(new Path2D('M0 -47 L-10 -59 M0 -47 L15 -61'));
    stud(c, R, 0, -47, 3.4, gold);
  } else if (kind === 'picture') {
    relief(c, R, rr(-41, -100, 82, 100, 3), [-41, -100, 82, 100], mixs(k.wood, brass, 0.35), { edge: 4, gloss: 0.3 });
    c.fillStyle = mixs(k.paper, k.wall, 0.16);
    c.fillRect(-32, -91, 64, 82);
    print(c, R, [-24, -82, 48, 64], PRINTS[Math.abs(Math.round(seed)) % PRINTS.length]!);
  } else if (kind === 'sand') {
    const glass = new Path2D('M-19 -91 L19 -91 C19 -66 4 -62 3 -50 C4 -38 19 -34 19 -9 L-19 -9 C-19 -34 -4 -38 -3 -50 C-4 -62 -19 -66 -19 -91 Z');
    c.fillStyle = css(k.paper, 0.2);
    c.fill(glass);
    c.save();
    c.clip(glass);
    c.fillStyle = gold;
    c.fill(new Path2D('M-20 -73 Q0 -69 20 -73 L4 -52 L.9 -48 L.9 -26 Q12 -23 19 -9 L-19 -9 Q-12 -23 -.9 -26 L-.9 -48 L-4 -52 Z'));
    c.restore();
    c.fillStyle = css(k.paper, 0.6);
    c.fill(new Path2D('M-15 -88 L-11 -88 C-11 -72 -7 -66 -5 -61 C-11 -66 -15 -74 -15 -88 Z M-15 -13 C-15 -26 -11 -32 -7 -36 C-10 -28 -11 -22 -11 -13 Z'));
    for (const x of [-22, 22]) {
      c.fillStyle = mixs(k.wood, k.wallLit, x * side > 0 ? 0.4 : 0.1);
      c.fill(rr(x - 2.6, -92, 5.2, 84, 2));
    }
    for (const y of [-100, -9]) relief(c, R, rr(-27, y, 54, 9, 3), [-27, y, 54, 9], mixs(k.wood, k.wall, 0.4), { edge: 2 });
  } else if (kind === 'plant') paintSmallPlant(c, R, 1.42, seed + 2);
  else {
    const glaze = seed % 2 ? mixs(k.book2, k.holo, 0.34) : mixs(k.wall, k.rug, 0.4), jug = new Path2D('M-9 -58 L9 -58 C8 -48 24 -42 24 -24 C24 -8 14 0 12 0 L-12 0 C-14 0 -24 -8 -24 -24 C-24 -42 -8 -48 -9 -58 Z');
    for (const [x, turn, long, tone] of [[-2, -0.5, 34, k.plant], [2, 0.46, 37, k.plant], [0, -0.05, 42, k.plantLit]] as const) {
      c.save();
      c.translate(x, -56);
      c.rotate(turn);
      c.strokeStyle = mixs(k.plant, k.plantLit, 0.4);
      c.lineWidth = 1.5;
      c.stroke(new Path2D(`M0 4 Q${5 * turn} ${-long / 2} 0 ${-long}`));
      for (let i = 0; i < 5; i++) paintLeaf(c, 0, -9 - i * 5.6, 12 - i, 3.6, (i % 2 ? -1 : 1) * 0.9, tone, { lit: k.leafWarm });
      paintLeaf(c, 0, -long + 3, 11, 3.4, 0, tone, { lit: k.leafWarm });
      c.restore();
    }
    relief(c, R, jug, [-24, -58, 48, 58], glaze, { edge: 3.4, gloss: 0.5 });
    c.save();
    c.clip(jug);
    c.fillStyle = css(k.paper, 0.6);
    c.fillRect(-26, -33, 52, 2.6);
    c.fillRect(-26, -16, 52, 2.6);
    c.restore();
  }
  c.restore();
}

/** Cloth-bound volumes in a stack (01, 03, 04), three unless `n` says otherwise. Origin under the bottom one; gives the
 * height of the top cover. Keep 0.65w clear either side for the stepped covers and the shadow. */
export function paintBooks(c: C2, R: Rig, w = 120, o: { n?: number; seed?: number } = {}) {
  const n = Math.max(0, Math.round(o.n ?? 3));
  if (!(w > 0 && n)) return 0;
  const k = R.c, gold = mixs(k.led, k.warmLight, .37);
  c.save(); c.scale(w / 120, w / 120);
  pool(c, 2, 1, 80, 7, k.rackGroove, 0.8);
  const volume = (x: number, y: number, width: number, h: number, dx: number, ink: string) => {
    const u = x - width / 2, v = x + width / 2;
    const shadow = mixs(ink, k.rackGroove, .61), lit = mixs(ink, k.metalLit, .43);
    const cream = mixs(k.paper, k.wood, .24);
    c.fillStyle = css(k.structDeep, .63);
    c.fill(rr(u + 1, y - 3.5, width, 5, 2));
    c.fillStyle = ink;
    c.fill(rr(u, y - h, width, h, [1.2, 4.6, 4.6, 1.6]));
    c.fillStyle = lgrad(c, u, 0, v, 0, [[0, lit], [.55, ink], [1, shadow]]);
    c.fill(polyPath([[u, y - h], [u + dx, y - h - 7], [v + dx - 3, y - h - 7], [v - 3, y - h]]));
    // The page block sits just inside the cover and curves into the spine.
    c.fillStyle = lgrad(c, 0, y - h, 0, y,
      [[0, shadow], [.32, mixs(cream, shadow, .4)], [.59, cream], [1, mixs(cream, shadow, .45)]]);
    c.fill(rr(u + 1.5, y - h + 2.4, width - 23, h - 4.7, [0, 3.2, 3.2, 0]));
    c.fillStyle = css(shadow, .52);
    for (let i = 0; i < 3; i++) c.fillRect(u + 2, y - 4 - i * (h - 7) * .4, (width - 37) * (.7 + i * .08), .55);
    c.fillStyle = lgrad(c, v - 22, 0, v, 0, [[0, shadow], [.19, ink], [.76, lit], [1, shadow]]);
    c.fill(rr(v - 21, y - h, 21, h, [1.7, 4.5, 4.5, 1.7]));
    c.fillStyle = gold; c.fillRect(v - 15, y - h + 1, 1.38, h - 2);
    c.fillRect(v - 11, y - h + 1, .69, h - 2);
    c.fillStyle = css(lit, .79); c.fillRect(u, y - h, width - 21, 1.2);
  };
  const inks = [mixs(k.wood, k.led, .31), k.struct, k.chair, k.book1, mixs(k.book2, k.holo, .2), k.book3, k.book4];
  const rnd = mulberry32(o.seed ?? 1), at = (i: number) => i < 3 ? [[0, 120, 18, 5], [6, 108, 13, -5], [-5, 114, 17, 8]][i]! : [14 * (rnd() - .5), 92 + 28 * rnd(), 12 + 8 * rnd(), 16 * (rnd() - .5)];
  let y = 0;
  for (let i = 0; i < n; i++) {
    const [x, width, high, dx] = at(i) as [number, number, number, number];
    volume(x, y, width, high, dx, inks[i % inks.length]!);
    if (i === Math.min(2, n - 1)) {
      c.fillStyle = mixs(k.code3, k.led, .38);
      c.fill(polyPath([[x - 36, y - 6], [x - 28, y - 6], [x - 29, y + 12], [x - 33, y + 7], [x - 37, y + 12]]));
    }
    y -= high;
  }
  c.restore();
  return (-y * w) / 120;
}

/** A shelf of books as someone keeps it: volumes in sets, a few odd ones, one leaning, a pile lying flat, and where
 * there is room something kept among them. Left end of the shelf at the origin. `keep: false` leaves only the books.
 * Shelves whose seeds follow on from each other keep different things. */
export function paintBookRow(c: C2, R: Rig, w: number, h: number, seed = 1, o: { keep?: boolean } = {}) {
  if (!(w > 0 && h > 0 && Number.isFinite(w / h))) return;
  const k = R.c, rnd = mulberry32(seed), end = w / h, keep = o.keep ?? true;
  const inks = [k.book1, mixs(k.book2, k.holo, 0.1), k.book3, k.book4, mixs(k.wall, k.rug, 0.3), mixs(k.rack, k.metalLit, 0.12), mixs(k.paper, k.wallLit, 0.4), mixs(k.book2, k.holo, 0.34), mixs(k.book1, k.rug, 0.24), k.wallLit];
  // One path for each tone: a wall of shelves holds hundreds of these.
  const cloth = new Map<string, Path2D>(), page = new Path2D(), shade = new Path2D(), joint = new Path2D(), lip = new Path2D(), gold = new Path2D(), label = new Path2D();
  const of = (ink: string) => cloth.get(ink) ?? cloth.set(ink, new Path2D()).get(ink)!;
  let hue = Math.floor(rnd() * inks.length);
  const next = () => inks[(hue = (hue + 1 + Math.floor(rnd() * (inks.length - 2))) % inks.length)]!;
  // u runs across a spine and v up it.
  const patch = (p: Path2D, x: number, lean: number, u0: number, u1: number, v0: number, v1: number) => {
    p.moveTo(x + u0 + lean * v0, -v0);
    p.lineTo(x + u1 + lean * v0, -v0);
    p.lineTo(x + u1 + lean * v1, -v1);
    p.lineTo(x + u0 + lean * v1, -v1);
    p.closePath();
  };
  const spine = (x: number, b: number, v: number, ink: string, style: number, lean = 0) => {
    const at = (p: Path2D, u0: number, u1: number, v0: number, v1: number) => patch(p, x, lean, u0 * b, u1 * b, v0, v1);
    at(of(ink), 0, 1, 0, v);
    at(shade, 0, 0.17, 0, v);
    at(shade, 0.8, 1, 0, v);
    at(joint, 0.94, 1.02, 0, v - 0.012);
    at(lip, 0.26, 0.4, 0.02, v - 0.03);
    at(lip, 0, 1, v - 0.02, v);
    if (style === 0) {
      for (const y of [0.075, 0.1, v - 0.115, v - 0.09]) at(gold, 0, 1, y, y + 0.011);
      at(label, 0.12, 0.88, v * 0.6, v * 0.78);
      for (const y of [0.71, 0.66]) at(gold, 0.26, 0.74, v * y, v * y + 0.012);
    } else if (style === 1)
      for (const y of [0.14, 0.34, 0.54, 0.76]) {
        at(shade, 0, 1, v * y - 0.014, v * y);
        at(lip, 0, 1, v * y, v * y + 0.012);
        if (y === 0.54) at(gold, 0.24, 0.76, v * 0.62, v * 0.62 + 0.013), at(gold, 0.32, 0.68, v * 0.67, v * 0.67 + 0.01);
      }
    else if (style === 2) {
      at(gold, 0, 1, v - 0.2, v - 0.145);
      at(gold, 0.36, 0.64, v * 0.5, v * 0.5 + b * 0.28);
      at(gold, 0, 1, 0.07, 0.082);
    } else if (style === 3) {
      at(gold, 0.45, 0.6, v * 0.3, v * 0.76);
      at(label, 0, 1, 0.05, 0.12);
    } else at(gold, 0.14, 0.86, v * 0.82, v * 0.82 + 0.012);
  };
  const things: [Keepsake, number, number, number][] = [];
  let kept = 3 * Math.abs(Math.round(seed));
  const thing = (x: number, room: number, foot: number, tall: number) => {
    const kind = KEEPSAKES[kept++ % KEEPSAKES.length]!, size = Math.min(tall, room / (2 * HALF[kind]));
    things.push([kind, x + HALF[kind] * size, foot, size]);
    return 2 * HALF[kind] * size;
  };
  const pile = (x: number, wide: number, n: number) => {
    let foot = 0;
    for (let i = 0; i < n; i++) {
      const b = wide * (0.78 + 0.22 * rnd()), v = 0.085 + 0.045 * rnd(), u = x + (wide - b) * rnd(), top = -foot - v, cover = of(next());
      if (rnd() < 0.5) {
        cover.rect(u, top, b, v);
        for (const s of [0.09, 0.13, 0.84, 0.88]) gold.rect(u + s * b, top, 0.013, v);
      } else {
        // The pages toward us: two boards, and the spine at one end.
        const left = rnd() < 0.5;
        cover.rect(u, top, b, 0.018);
        cover.rect(u, top + v - 0.018, b, 0.018);
        cover.rect(left ? u : u + b - 0.06, top, 0.06, v);
        page.rect(left ? u + 0.05 : u + 0.012, top + 0.018, b - 0.062, v - 0.036);
        shade.rect(left ? u + 0.06 : u + 0.012, top + v * 0.46, b - 0.08, 0.007);
      }
      lip.rect(u, top, b, 0.01);
      shade.rect(u, top + v - 0.022, b, 0.022);
      foot += v + 0.003;
    }
    return foot;
  };
  let x = 0.02, plain = 0;
  while (end - x > 0.12) {
    const room = end - x, roll = rnd();
    if (keep && room > 0.6 && plain > 0 && roll < 0.3 + 0.24 * plain) {
      plain = 0;
      if (roll < 0.22) {
        const wide = Math.min(room - 0.04, 0.62 + 0.14 * rnd()), n = 2 + Math.floor(3 * rnd()), foot = pile(x + 0.03, wide, n);
        if (rnd() < 0.7) thing(x + 0.03 + wide * (0.12 + 0.2 * rnd()), wide * 0.7, foot, (0.94 - foot) * 0.86);
        x += wide + 0.07;
      } else x += thing(x + 0.05, room - 0.1, 0, 0.68 + 0.24 * rnd()) + 0.11;
      continue;
    }
    plain++;
    // A set shares its cloth, its height and its bands. The rest are whatever was at hand.
    const set = rnd() < 0.62, style = Math.floor(5 * rnd()), ink = next(), v = 0.7 + 0.24 * rnd(), b = 0.085 + 0.05 * rnd();
    const n = Math.min(set ? 3 + Math.floor(4 * rnd()) : 1 + Math.floor(3 * rnd()), Math.max(1, Math.floor((room - 0.02) / b)));
    for (let i = 0; i < n && end - x > 0.09; i++) {
      const wide = Math.min(set ? b : 0.075 + 0.09 * rnd(), end - x);
      spine(x, wide, set ? v : 0.62 + 0.33 * rnd(), set ? ink : next(), set ? style : Math.floor(5 * rnd()));
      x += wide + 0.003;
    }
    // Now and then one rests against the last of them.
    if (rnd() < 0.36 && end - x > 0.36) {
      const wide = 0.08 + 0.05 * rnd(), high = 0.66 + 0.1 * rnd(), lean = 0.26;
      spine(x + lean * high + 0.004, wide, high, next(), Math.floor(5 * rnd()), -lean);
      x += lean * high + wide + 0.02;
    }
  }
  c.save();
  c.scale(h, h);
  for (const [ink, p] of cloth) {
    c.fillStyle = lgrad(c, 0, -0.95, 0, 0, [[0, mixs(ink, k.warmLight, 0.16)], [0.4, ink], [1, mixs(ink, k.rackGroove, 0.3)]]);
    c.fill(p);
  }
  c.fillStyle = mixs(k.paper, k.wood, 0.2);
  c.fill(page);
  c.fillStyle = css(k.rackGroove, 0.3);
  c.fill(shade);
  c.fillStyle = css(k.rackGroove, 0.52);
  c.fill(joint);
  c.fill(label);
  c.fillStyle = css(k.lampLight, 0.24);
  c.fill(lip);
  c.fillStyle = css(k.windowWarm, 0.86);
  c.fill(gold);
  c.restore();
  for (const [kind, at, foot, size] of things.sort((a, b) => Number(a[0] === 'lamp') - Number(b[0] === 'lamp'))) {
    c.save();
    c.translate(at * h, -foot * h);
    paintKeepsake(c, R, kind, size * h, seed);
    c.restore();
  }
}

/** A library ladder: two rails, its rungs, brass shoes and the hooks at the top. Its foot stands on the origin. */
export function paintLadder(c: C2, R: Rig, h: number, o: { width?: number; rungs?: number; wood?: string } = {}) {
  const w = o.width ?? h * 0.19, wood = o.wood ?? mixs(R.c.wood, R.c.wall, 0.4), t = w * 0.12, k = R.c;
  if (!(h > 0 && w > 0)) return;
  const rungs = Math.max(1, Math.round(o.rungs ?? h / (w * 0.62))), at = (v: number) => w * (0.5 - 0.07 * v);
  c.save();
  for (let i = 0; i < rungs; i++) {
    const v = (i + 0.7) / (rungs + 0.4), x = at(v), y = -h * v;
    c.fillStyle = css(k.rackGroove, 0.5);
    c.fillRect(-x, y + t * 0.5, 2 * x, t * 0.5);
    relief(c, R, rr(-x, y - t * 0.36, 2 * x, t * 0.8, t * 0.26), [-x, y - t * 0.36, 2 * x, t * 0.8], mixs(wood, k.warmLight, 0.14), { edge: t * 0.16 });
  }
  for (const s of [-1, 1]) {
    const a = s * at(0), b = s * at(1), rail = polyPath([[a - t * 0.5, 0], [a + t * 0.5, 0], [b + t * 0.42, -h], [b - t * 0.42, -h]]);
    relief(c, R, rail, [Math.min(a, b) - t, -h, Math.abs(a - b) + 2 * t, h], wood, { edge: t * 0.24, gloss: 0.2 });
    for (const [x, y] of [[a, -t * 0.9], [b, -h + t]] as const) {
      c.fillStyle = mixs(k.led, k.wood, 0.3);
      c.fill(rr(x - t * 0.62, y - t * 0.6, t * 1.24, t * 1.5, t * 0.2));
      stud(c, R, x, y + t * 0.1, t * 0.26, k.lampLight);
    }
  }
  c.restore();
}

/** A round woven rug: rings of wool, a pointed border and a fringe. Seen from above for a floor in depth, or pressed
 * flat (`flat`, its height over its width) under furniture seen from the side. */
export function paintRug(c: C2, R: Rig, r: number, o: { flat?: number; colors?: readonly [string, string, string] } = {}) {
  const k = R.c, flat = o.flat ?? 1, [body, dark, light] = o.colors ?? [k.rug, mixs(k.rugInner, k.rug, 0.3), mixs(k.lampLight, k.rug, 0.3)];
  if (!(r > 0 && flat > 0)) return;
  c.save();
  pool(c, 0, r * 0.03 + 2, r * 1.13, r * flat * 1.13 + 3, k.rackGroove, 0.66);
  c.scale(r, r * flat);
  const fringe = new Path2D();
  for (let i = 0; i < 132; i++) {
    const a = (TAU * i) / 132, u = Math.cos(a), v = Math.sin(a);
    fringe.moveTo(0.95 * u, 0.95 * v);
    fringe.lineTo(1.03 * Math.cos(a + 0.008), 1.03 * Math.sin(a + 0.008));
  }
  c.strokeStyle = light;
  c.lineWidth = 0.014;
  c.stroke(fringe);
  const disc = (q: number, tone: string) => { c.fillStyle = tone; c.fill(ell(0, 0, q, q)); };
  for (const [q, tone] of [[0.97, dark], [0.94, body], [0.8, light], [0.785, dark], [0.6, light], [0.585, body], [0.42, mixs(body, dark, 0.5)], [0.4, mixs(body, light, 0.42)], [0.2, dark], [0.185, body]] as const) disc(q, tone);
  const points = new Path2D();
  for (let i = 0; i < 28; i++) {
    const a = (TAU * i) / 28, d = TAU / 56;
    points.moveTo(0.62 * Math.cos(a - d), 0.62 * Math.sin(a - d));
    points.lineTo(0.755 * Math.cos(a), 0.755 * Math.sin(a));
    points.lineTo(0.62 * Math.cos(a + d), 0.62 * Math.sin(a + d));
  }
  c.fillStyle = body;
  c.fill(points);
  // The weave runs round it.
  const weave = new Path2D();
  for (let q = 0.05; q < 0.96; q += 0.03) {
    weave.moveTo(q, 0);
    weave.ellipse(0, 0, q, q, 0, 0, TAU);
  }
  c.strokeStyle = css(dark, 0.26);
  c.lineWidth = 0.006;
  c.stroke(weave);
  c.restore();
}

/** The light a window lays on a floor, in a picture of the floor from above. The box is where it falls, its top edge
 * at the wall. The bars leave their shadows. It is sharp by the wall and softer toward the far end, where an arch
 * lays its round top. `drift` leans it to a side, as the sun stands. It reddens as it goes, so it stays a light on a
 * blue floor and never a brown stain. */
export function paintWindowLight(
  c: C2,
  R: Rig,
  [x, y, w, h]: readonly [number, number, number, number],
  o: { panes?: readonly [number, number]; arch?: boolean; drift?: number; color?: string; alpha?: number } = {}
) {
  const { panes: [cols, rows] = [3, 3], arch = true, drift = 0, color = mixs(R.c.warmLight, R.c.lampLight, 0.5), alpha = 0.9 } = o;
  if (!(w > 0 && h > 0 && cols > 0 && rows > 0)) return;
  const gold = mixs(color, R.c.spark, 0.62), rose = mixs(gold, '#C03A78', 0.7), dusk = mixs(rose, R.c.skyMid, 0.62), round = arch ? Math.min(0.45, (0.5 * w) / h) : 0, layers = 5;
  c.save();
  c.transform(w, 0, drift, h, x + w / 2, y);
  if (arch) {
    const shape = new Path2D();
    shape.rect(-0.6, -0.02, 1.2, 1.02 - round);
    shape.ellipse(0, 1 - round, 0.53, round * 1.05, 0, 0, Math.PI);
    c.clip(shape);
  }
  c.fillStyle = lgrad(c, 0, 0, 0, 1, [[0, css(color, alpha)], [0.3, css(gold, alpha * 0.94)], [0.62, css(rose, alpha * 0.76)], [0.86, css(dusk, alpha * 0.6)], [1, css(dusk, alpha * 0.3)]]);
  const strength = c.globalAlpha;
  for (let i = 0; i < layers; i++) {
    // Each sheet a little wider than the last: their edges part with distance.
    const q = (i + 0.5) / layers - 0.5, p = new Path2D();
    for (let a = 0; a < cols; a++)
      for (let b = 0; b < rows; b++) {
        const u0 = a / cols - 0.5, u1 = (a + 1) / cols - 0.5, v0 = b / rows, v1 = (b + 1) / rows, bar = 0.018, d0 = q * 0.07 * (0.15 + v0), d1 = q * 0.07 * (0.15 + v1), e = ((q * 0.05 * w) / h) * (0.15 + v1);
        p.moveTo(u0 + bar - d0, v0 + (b ? 0.012 : 0) - e);
        p.lineTo(u1 - bar + d0, v0 + (b ? 0.012 : 0) - e);
        p.lineTo(u1 - bar + d1, v1 - 0.012 + e);
        p.lineTo(u0 + bar - d1, v1 - 0.012 + e);
        p.closePath();
      }
    c.globalAlpha = strength / (layers - i * 0.55);
    c.fill(p);
  }
  c.restore();
}
