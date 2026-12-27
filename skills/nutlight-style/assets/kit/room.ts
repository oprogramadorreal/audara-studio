// What furnishes a room (05): books in sets and piles, what people keep among them, a ladder for the high shelves, a
// woven rug, and the light a window lays on the floor. Colours come from the rig, so a room keeps its things by day.
import { mulberry32, TAU } from '../engine/util';
import { polyPath, rr, smooth, type Pt } from './art';
import { css, mixs } from './color';
import { pool, relief, stud, type C2 } from './finish';
import type { Rig } from './light';
import { ell, lgrad, paintLeaf, paintSmallPlant, rgrad } from './props';

export type Keepsake = 'lamp' | 'globe' | 'acorns' | 'clock' | 'picture' | 'sand' | 'plant' | 'vase';
/** How far each reaches to a side, as a share of its height. */
const HALF: Record<Keepsake, number> = { lamp: 0.41, globe: 0.4, acorns: 0.34, clock: 0.4, picture: 0.42, sand: 0.28, plant: 0.42, vase: 0.3 };
const KEEPSAKES = Object.keys(HALF) as Keepsake[];

function acorn(c: C2, R: Rig, x: number, y: number, r: number, turn: number) {
  const k = R.c, nut = mixs(k.wallLit, k.rug, 0.4);
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.scale(r, r);
  c.fillStyle = lgrad(c, -0.8, 0, 0.8, 0, [[0, mixs(nut, k.lampLight, 0.5)], [0.5, nut], [1, mixs(nut, k.woodDark, 0.55)]]);
  c.fill(new Path2D('M-.74 -.2 C-.74 .5 -.3 .84 0 1.06 C.3 .84 .74 .5 .74 -.2 Z'));
  c.fillStyle = mixs(k.woodDark, k.wood, 0.45);
  c.fill(new Path2D('M-.92 -.12 C-.94 -.86 -.4 -1 0 -1 C.4 -1 .94 -.86 .92 -.12 Q0 .16 -.92 -.12 Z M-.1 -.94 L-.02 -1.36 L.17 -1.33 L.12 -.94 Z'));
  c.fillStyle = css(k.warmLight, 0.5);
  c.fill(new Path2D('M-.74 -.34 C-.7 -.76 -.36 -.88 -.06 -.9 C-.4 -.74 -.54 -.6 -.58 -.3 Z'));
  c.restore();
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
    for (const [x, y] of [[-19, -45], [2, -48], [20, -43], [-10, -33], [11, -31], [-21, -20], [22, -19], [1, -18], [-11, -7], [12, -6]] as const)
      acorn(c, R, x, y, 11.4, (rnd() - 0.5) * 2.6);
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
    c.beginPath();
    c.rect(-24, -82, 48, 64);
    c.clip();
    if (seed % 3 === 1) {
      c.fillStyle = mixs(k.book4, k.leafTeal, 0.3);
      c.fillRect(-24, -82, 48, 64);
      acorn(c, R, 0, -49, 19, 0.3);
    } else {
      const day = seed % 3 === 2, air = day ? k.warmLight : mixs(k.book2, k.holo, 0.16);
      c.fillStyle = lgrad(c, 0, -82, 0, -18, [[0, day ? mixs(air, k.rug, 0.7) : mixs(air, k.rackGroove, 0.3)], [1, mixs(air, k.lampLight, day ? 0.5 : 0.18)]]);
      c.fillRect(-24, -82, 48, 64);
      c.fillStyle = k.lampLight;
      c.fill(ell(8, day ? -46 : -64, day ? 11 : 7, day ? 11 : 7));
      c.fillStyle = mixs(day ? k.book1 : k.book2, air, 0.3);
      c.fill(polyPath([[-26, -34], [-9, -58], [4, -40], [12, -49], [26, -32], [26, -18], [-26, -18]]));
      c.fillStyle = mixs(day ? k.woodDark : k.rackGroove, air, 0.14);
      c.fill(polyPath([[-26, -26], [-12, -37], [7, -25], [19, -33], [26, -28], [26, -18], [-26, -18]]));
    }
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

/** Three cloth-bound volumes (01, 03, 04). Origin under the middle one.
 * Keep 0.65w clear either side for the stepped covers and the shadow. */
export function paintBooks(c: C2, R: Rig, w = 120) {
  if (!(w > 0)) return;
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
  volume(0, 0, 120, 18, 5, mixs(k.wood, k.led, .31));
  volume(6, -18, 108, 13, -5, k.struct);
  volume(-5, -31, 114, 17, 8, k.chair);
  c.fillStyle = mixs(k.code3, k.led, .38);
  c.fill(polyPath([[-41,-37], [-33,-37], [-34,-19], [-38,-24], [-42,-19]]));
  c.restore();
}

/** A shelf of books as someone keeps it: volumes in sets, a few odd ones, one leaning, a pile lying flat, and where
 * there is room something kept among them. Left end of the shelf at the origin. `keep: false` leaves only the books. */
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
  let kept = Math.floor(rnd() * KEEPSAKES.length);
  const thing = (x: number, room: number, foot: number, tall: number) => {
    const kind = KEEPSAKES[(kept = (kept + 3 + Math.floor(3 * rnd())) % KEEPSAKES.length)]!, size = Math.min(tall, room / (2 * HALF[kind]));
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
    paintKeepsake(c, R, kind, size * h, seed + Math.round(at * 7));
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
