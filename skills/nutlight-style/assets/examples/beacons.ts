// A ten-second code-only history scene. Copy into videos/<id>/scenes/.
// Set the timeline entry’s params to {rehearse:true} to check every 1/240 s.
import type * as THREE from 'three';
import { Scene, type Frame } from '../../../src/engine/scene';
import * as N from '../../../src/nutlight';

// A setting can use any of the kit's rigs. The torch, parapet and
// towers are new art, built with the same materials as the landscape.
const R = N.rig('golden'),
  k = R.c,
  s = 2.23 / 520;
const top = N.mixs(k.wallLit, k.paper, 0.3),
  mask = N.mixs(k.brick, k.wallShade, 0.38);

function column(c: N.C2) {
  c.fillStyle = N.lgrad(c, -76, 0, 76, 0, [
    [0, k.towerSide],
    [0.28, k.metal],
    [0.46, k.brick],
    [0.69, k.deckLit],
    [1, k.windowWarm],
  ]);
  c.fillRect(-72, -1130, 144, 1080);
  for (let i = -3; i <= 3; i++) {
    const x = i * 19,
      u = (i + 3) / 7;
    N.relief(c, R, N.rr(x - 7, -1072, 14, 917, 7), [x - 7, -1072, 14, 917], N.mixs(k.towerSide, k.metalLit, u), {
      inset: true,
      edge: 2.8,
      shade: 0.29,
    });
  }
  for (const [w, y, h] of [
    [178, -137, 28],
    [156, -110, 42],
    [192, -75, 34],
    [219, -47, 47],
    [184, -1118, 68],
  ] as const) {
    N.band(
      c,
      0,
      y,
      w / 2,
      12,
      h,
      N.lgrad(c, -w / 2, 0, w / 2, 0, [
        [0, k.tower],
        [0.27, k.deck],
        [0.7, k.deckLit],
        [1, k.lampLight],
      ]),
      top,
      k.metalLit,
      false,
      y === -110 ? 89 : y === -75 ? 78 : y === -47 ? 96 : 72
    );
    N.band(c, 0, y + h * 0.29, w / 2 + 1, 11, 7, N.metal(c, R, -w / 2, w / 2, true), mask, k.windowWarm, false, w / 2);
  }
  for (let i = 0; i < 8; i++) {
    c.fillStyle = k.metalLit;
    c.fill(N.ell(-64 + i * 18, -104 + Math.sin(i * 0.46) * 9, 3.1, 3.6));
  }
}

function lantern(c: N.C2) {
  N.relief(c, R, N.rr(-10, -131, 20, 205, 8), [-10, -131, 20, 205], k.wood, { gloss: 0.4, edge: 4 });
  for (const y of [-55, 41, 62]) N.band(c, 0, y, 14, 3, 8, N.metal(c, R, -14, 14, true), k.windowWarm, k.wood, false, 10);
  const cup = new Path2D('M-45 -139Q-29 -76 0 -75 Q29 -76 45 -139Z');
  N.relief(c, R, cup, [-45, -139, 90, 65], mask, { edge: 7, gloss: 0.77 });
  for (const y of [-137, -113, -93, -79]) {
    const r = 13 + (-y - 75) * 0.54;
    N.band(c, 0, y, r, 5, 10, N.metal(c, R, -r, r, true), k.brick, k.windowWarm, false, r);
  }
  N.band(c, 0, -149, 47, 5, 14, N.metal(c, R, -47, 47, true), k.lampLight, k.sun);
}

const wick: N.Pt = [-101, -444];
// Where the hand closes on the torch.
const anchor: N.Pt = [-7, -179];
const cord = N.Path.bezier({ x: wick[0], y: wick[1] }, { x: -19, y: -449 }, { x: 42, y: -390 }, { x: -8, y: -335 });
function kindling(c: N.C2) {
  const rnd = N.mulberry32(91);
  for (let i = -5; i <= 5; i++) {
    const x = i * 18;
    c.save();
    c.translate(x, -319 + 4 * Math.sin(i));
    c.rotate((rnd() - 0.5) * 0.43);
    const h = 25 + 31 * rnd();
    N.relief(c, R, N.rr(-12, -h, 25, h + 5, 6), [-12, -h, 25, h + 5], i % 2 ? k.wood : k.path, { shade: 0.48, edge: 4 });
    c.fillStyle = k.woodDark;
    c.fill(N.ell(0, -h + 2, 9, 5));
    c.restore();
  }
  const rope = new Path2D();
  rope.moveTo(...wick);
  for (const p of cord.pts) rope.lineTo(p.x, p.y);
  c.lineCap = 'round';
  c.strokeStyle = k.woodDark;
  c.lineWidth = 15;
  c.stroke(rope);
  c.strokeStyle = k.leafWarm;
  c.lineWidth = 9;
  c.stroke(rope);
  c.setLineDash([3, 6]);
  c.lineDashOffset = 1;
  c.strokeStyle = k.wood;
  c.stroke(rope);
  c.setLineDash([]);
  c.fillStyle = k.woodDark;
  c.fill(N.ell(...wick, 8, 7));
}

function pedestal(c: N.C2) {
  for (let j = 0; j < 5; j++) {
    const y = -48 * (j + 1),
      r = 82 - (j % 4) * 8;
    N.band(
      c,
      0,
      y,
      r,
      12,
      54,
      N.lgrad(c, -r, 0, r, 0, [
        [0, k.tower],
        [0.25, k.metal],
        [0.4, k.brick],
        [0.86, k.deckLit],
        [1, k.windowWarm],
      ]),
      k.path,
      top
    );
    N.band(c, 0, y + 4, r + 2, 12, 8, N.metal(c, R, -r, r, true), k.woodDark, k.sun, false, r);
    for (let i = -2; i <= 2; i++) {
      c.save();
      c.translate(24 * i, y + 37 - i * i * 0.9);
      c.rotate(0.785);
      N.relief(c, R, N.rr(-7, -7, 14, 14, 2), [-7, -7, 14, 14], k.windowWarm, { edge: 3, gloss: 0.71 });
      c.restore();
    }
  }
  N.relief(c, R, new Path2D('M-148 -316 Q-108 -202 0 -204 Q109 -204 148 -316Z'), [-148, -316, 296, 115], k.tower, {
    edge: 14,
    gloss: 0.73,
  });
  for (let i = -4; i <= 4; i++) {
    c.save();
    c.translate(i * 26, -229 - 2 * i * i);
    c.rotate(-i * 0.21);
    N.paintLeaf(c, 0, 0, 51, 18, 0, k.wallLit, { lit: k.lampLight, rib: k.woodDark });
    c.restore();
  }
  N.band(c, 0, -320, 155, 19, 27, N.metal(c, R, -155, 155, true), k.rackGroove, k.windowWarm);
}

function beacon(c: N.C2, i: number) {
  const rnd = N.mulberry32(299 + i);
  const r = 94 + i * 8,
    h = 392;
  const side = N.lgrad(c, -r, 0, r, 0, [
    [0, k.leafMid],
    [0.24, k.tower],
    [0.57, k.deck],
    [0.85, k.leafMoon],
    [1, k.metalLit],
  ]);
  const drum = new Path2D();
  drum.moveTo(-r, 0);
  drum.lineTo(-r + 24, -h);
  drum.lineTo(r - 24, -h);
  drum.lineTo(r, 0);
  drum.closePath();
  c.save();
  c.fillStyle = side;
  c.fill(drum);
  c.clip(drum);
  for (let row = 0; row < 14; row++)
    for (let j = -3; j <= 3; j++) {
      const x = (j + (row % 2) * 0.5) * 40,
        y = -28 * (row + 1) - 4 * j * j;
      c.fillStyle = N.css(rnd() < 0.52 ? k.rackGroove : k.metalLit, rnd() * 0.162);
      c.fill(N.rr(x - 19, y + 1, 38, 26, 2));
      c.fillStyle = N.css(k.leafNear, 0.13);
      c.fillRect(x - 20, y, 40, 2);
    }
  c.restore();
  const courses = i === 0 ? [40, 160, 283] : i === 1 ? [49, 256] : [39, 142, 253, 348];
  for (const a of courses) {
    const w = r - (24 * a) / h;
    N.band(c, 0, -a, w + 6, 7, 17, side, k.towerSide, k.kerbTop, false, w);
    for (const j of [-1, 0, 1]) {
      const x = j * w * 0.52,
        y = -a - 51 + j * j * 3;
      N.relief(c, R, N.rr(x - 10, y, 21, 49, 10), [x - 10, y, 21, 49], k.rackGroove, { inset: true, edge: 4 });
      if (rnd() < 0.44) N.strip(c, x - 4, y + 8, 7, 37, k.windowWarm, k.sun, 0.72);
    }
  }
  if (i !== 1)
    for (let j = -2; j <= 2; j++) {
      c.fillStyle = N.mixs(k.tower, k.metalLit, (j + 2) * 0.2);
      c.fill(N.rr(j * 39 - 11, -423, 23, 47, 4));
    }
  for (const [rad, y] of [
    [r + 14, -386],
    [r - 1, -406],
    [r - 4, -482],
  ] as const) {
    N.band(c, 0, y, rad, 10, 22, N.metal(c, R, -rad, rad, true), k.tower, k.windowWarm);
  }
  for (let j = -2; j <= 2; j++) {
    c.fillStyle = N.mixs(k.tower, k.metalLit, (j + 2) * 0.21);
    c.fillRect(j * 32 - 8, -468, 16, 66);
    c.fillStyle = N.css(k.lampLight, 0.8);
    c.fillRect(j * 32 + 5, -468, 3, 66);
  }
  N.band(c, 0, -506, r - 28, 9, 27, side, k.towerSide, k.metalLit);
  N.band(c, 0, -531, r - 10, 13, 22, N.metal(c, R, -r, r, true), k.towerSide, k.metalLit);
  if (i !== 0) {
    c.save();
    c.translate(-4, -370);
    c.rotate(0.19 * i);
    const flag = new Path2D('M0 0H42V121L21 105L0 121Z');
    N.relief(c, R, flag, [0, 0, 42, 121], i === 2 ? k.skyMid : k.wood, { edge: 4 });
    c.fillStyle = k.lampLight;
    c.fill(N.ell(21, 51, 11, 12));
    c.restore();
  }
  for (let j = -3; j <= 3; j++) {
    c.save();
    c.translate(j * 48, 16 - rnd() * 17);
    const wide = 94 + rnd() * 62;
    N.paintBoulder(c, R, wide, wide * (0.44 + 0.2 * rnd()), { seed: 71 + i * 7 + j, base: N.mixs(k.towerSide, k.leafNear, 0.4), lit: N.mixs(k.towerSide, k.hillLit, 0.6) });
    if (j % 2) N.paintSpray(c, R, 108, 68, { seed: 43 + j, base: N.mixs(k.leafTeal, k.plant, 0.4), lit: k.plantLit, density: 12 });
    c.restore();
  }
}

export default class Signal extends Scene {
  st = new N.DepthStage(this.ctx, R);
  messenger = this.st.cutout(s * 520, [-1, 0, -5], { steps: true, size: [932, 631], origin: [464, 573], res: 1.11 });
  watch = this.st.cutout(1.84, [1.49, 0, -0.31], { size: [786, 632], origin: [295, 577], res: 0.94 });
  fire = this.st.cutout(s * 520, [0, 0, 0.004], {
    facing: 'fixed',
    occlude: false,
    size: [526, 619],
    origin: [263, 610],
    castShadow: false,
    contact: 0,
    res: 0.89,
    order: 2,
  });
  birds = new N.Flock(this.st, R, { seed: 9 });
  keeper = this.watch.actor(N.CAST.coral);
  amber = this.messenger.actor(N.CAST.amber);
  lamp = N.bakeAt(120, 259, 60, 166, lantern);
  ember!: THREE.Vector3;
  base = new N.Solid([-0.289, 0, -0.14], [0.289, 0.907, 0.14]);
  lip = new N.Solid([-0.519, 0.945, -0.09], [0.519, 1.16, 0.09]);
  road = N.Path.through([
    { x: -0.83, y: -5.15 },
    { x: -1.48, y: -3.42 },
    { x: -1.66, y: -1.73 },
    { x: -1.75, y: 0 },
  ]);
  signals: N.Cutout[] = [];
  flame = new N.Flame(k.windowWarm, k.lampLight, k.sunEdge);
  constructor(ctx: ConstructorParameters<typeof N.Stage>[0]) {
    super(ctx);
    const st = this.st;
    // Paint the far shore once, then arrange the paving, colonnade
    // and vegetation at their real distances in front of it.
    const distant = N.valley(3584, 1536, R, {
      horizon: 826 / 1536,
      sun: 2276 / 3584,
      radius: 91,
      islands: 10,
      relief: 448,
      seed: 49,
      res: 0.634,
    });
    // Its horizon is 58 units below the centre. Bring that to the eye.
    const sky = st.place(distant, 74, [0, 1.33 + (58 * 74) / 3584, -32], { facing: 'fixed', backdrop: true });
    const floor = N.bake(
      1820,
      1200,
      (c) => {
        N.paving(c, R, [0, 0, 1820, 1200], N.mixs(k.metal, k.kerbTop, 0.32), {
          cols: 12,
          rows: 13,
          seed: 16,
          variation: 0.32,
          gloss: 0.22,
        });
        N.pool(c, 1151, 0, 941, 1038, k.sun, 0.62);
        c.strokeStyle = N.css(k.rackGroove, 0.72);
        c.lineWidth = 36;
        c.stroke(N.ell(910, 600, 287, 287));
        for (const r of [208, 256, 271, 302, 321]) {
          c.strokeStyle = k.kerbTop;
          c.lineWidth = 4;
          c.stroke(N.ell(910, 600, r, r));
        }
        for (let i = 0; i < 96; i++) {
          c.save();
          c.translate(910, 600);
          c.rotate((i * N.TAU) / 96);
          c.translate(0, -287);
          c.rotate(0.785);
          c.fillStyle = i % 2 ? k.metal : k.windowWarm;
          c.fillRect(-7, -7, 14, 14);
          c.restore();
        }
      },
      { res: 0.81 }
    );
    const paving = st.place(floor, 18.2, [0, 0, 0], { facing: 'ground', soft: true });
    st.shadows([0, 0, -1], 10, { direction: [4, 4, -2.7], opacity: 0.38 });
    const col = N.bakeAt(240, 1160, 120, 1146, column);
    for (const side of [-1, 1])
      for (const z of [-5.3, -2.66, 0.18, 2.84]) {
        const x = side < 0 ? -4.21 : 5.94;
        const post = st.place(col, 1.18, [x, 0, z]);
        post.scale.y *= 1.28;
        st.footprint(post, 1.43);
        if (new N.Solid([x - 0.48, 0, z - 0.48], [x + 0.48, 8, z + 0.48]).blocks(this.road, 0.68))
          throw Error('Route passes through colonnade');
      }
    const leaves = N.bakeAt(
      814,
      434,
      407,
      429,
      (c) =>
        N.paintSpray(c, R, 640, 418, { seed: 136, flowers: 6, base: N.mixs(k.leafTeal, k.plant, 0.5), lit: k.plantLit }),
      { res: 0.86, flex: { root: [0, 0], tip: [0, -400] } }
    );
    const small = N.bakeAt(
      584,
      286,
      292,
      279,
      (c) =>
        N.paintSpray(c, R, 453, 255, { seed: 7, base: N.mixs(k.leafTeal, k.plant, 0.62), lit: k.fieldLit, flowers: 2 }),
      { res: 0.81, flex: { root: [0, 0], tip: [0, -245] } }
    );
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const p = st.place(
          i % 2 ? leaves : small,
          2.54 + 0.51 * Math.sin(i * 5),
          [side * (3.89 + 0.28 * i), 0, -4.93 + i * 2.12],
          { castShadow: false }
        );
        st.footprint(p, 1.5);
      }
      st.place(leaves, 2.66, [3.24 * side, -0.21, 2.44], { castShadow: false });
      st.place(small, 2.01, [2.47 * side, -0.28, 3.12], { castShadow: false });
    }
    const altar = N.bakeAt(362, 519, 181, 502, (c) => {
      c.translate(0, -18);
      pedestal(c);
      kindling(c);
    });
    const stone = st.place(altar, 362 * s * 0.78, [0, 0, 0], { facing: 'fixed', castShadow: true, soft: true, order: -2 });
    this.ember = st.socket(stone, [wick[0], wick[1] - 18]);
    st.footprint(stone, 1.24, 0.817);
    const rail = N.bakeTiles(
      583,
      122,
      7,
      (c) => {
        c.translate(291.5, 113);
        c.fillStyle = N.lgrad(c, 0, -99, 0, 3, [
          [0, k.path],
          [0.35, k.metal],
          [1, k.deck],
        ]);
        c.fillRect(-292, -84, 584, 84);
        for (let i = -2; i <= 2; i++) {
          const x = i * 106;
          N.relief(c, R, N.rr(x - 46, -72, 92, 52, 5), [x - 46, -72, 92, 52], k.kerb, { inset: true, edge: 6 });
          for (let j = -2; j <= 2; j++) {
            c.save();
            c.translate(x + 15 * j, -47);
            c.rotate(Math.PI / 4);
            c.fillStyle = Math.abs(j) === 2 ? k.brick : k.metalLit;
            c.fillRect(-4, -4, 8, 8);
            c.restore();
          }
        }
        c.fillStyle = k.towerSide;
        c.fillRect(-292, -93, 584, 13);
        c.fillStyle = k.kerbTop;
        c.fillRect(-292, -93, 584, 6);
        c.fillStyle = k.deck;
        c.fillRect(-292, -13, 584, 11);
        c.fillStyle = k.wallLit;
        c.fillRect(-292, -14, 584, 3);
        N.band(c, -257, -100, 26, 5, 96, N.metal(c, R, -27, 26, true), top, k.warmLight);
      },
      { res: 0.8, anchor: [0.5, 113 / 122] }
    );
    st.place(rail, 7 * 3.4, [0, 0, -5.95], { facing: 'fixed', order: -6 });
    const towers = [0, 1, 2].map((which) => N.bakeAt(481, 635, 240, 609, (c) => beacon(c, which), { res: 0.7 }));
    const islands = [75, 91, 22].map((seed) =>
      N.bakeAt(670, 324, 335, 210, (c) => N.paintIsland(c, 630, 171, R, { seed, reflection: 0.43 }), { res: 0.74 })
    );
    for (const [x, z, h, i] of [
      [-4.94, -10.83, 3.41, 0],
      [-2.82, -14.32, 3.14, 1],
      [1.18, -14.43, 3.82, 2],
      [5.26, -19.74, 3.78, 0],
      [10.21, -22.52, 4.68, 1],
    ] as const) {
      const magnification = h / 526;
      st.place(islands[i]!, i === 2 ? 6.42 : 5.1, [x, -0.74, z], { backdrop: true });
      const t = st.place(towers[i]!, magnification * 481, [x, -0.463, z + 0.06], { backdrop: true });
      const mark = st.socket(t, [0, -530]);
      this.signals.push(
        st.cutout(520 * magnification, [mark.x, mark.y, mark.z + 0.005], {
          castShadow: false,
          contact: 0,
          occlude: false,
          order: -28,
          size: [472, 489],
          origin: [236, 296],
          res: 0.416,
        })
      );
    }
    if (ctx.params.rehearse) {
      N.rehearse(0, 10, (t, check) => {
        this.check(t, check);
        // Both drawings extend past the join, even in the widest frame.
        const y = 0.75 * ctx.H;
        if (st.coverScale(sky, [0, 0, ctx.W, y]) > 1) throw Error('Edge of panorama');
        if (st.coverScale(paving, [0, y, ctx.W, ctx.H - y]) > 1) throw Error('Edge of terrace');
      }, { stage: st });
    }
  }

  // Tails and ears trail behind. The shot is read for t last, so the camera and the cards end where they are at t.
  acts = N.perform((t: number) => this.action(t));
  // Solve the shot independently of painting it. Seeking to the middle
  // of the ignition gives the same grip as playing from the entrance.
  action(t: number) {
    const st = this.st,
      open = N.smootherstep(0, 4.25, t),
      take = N.smootherstep(3.72, 4.87, t) * (1 - N.smootherstep(5.32, 6.38, t)),
      rise = N.smootherstep(5.236, 5.88, t),
      wide = N.smootherstep(5.41, 9.7, t);
    st.view(
      [
        -4.05 + 3.877 * open + 1.21 * wide,
        1.62 + 0.36 * open + 1.54 * wide,
        4.06 + 2.32 * open + 1.92 * wide - 0.34 * N.smootherstep(3.54, 5.59, t),
      ],
      [-1.084 + 0.911 * open + 0.87 * wide, 1.053 + 0.055 * open + 0.81 * wide, -4.48 + 4.48 * open - 1.22 * wide],
      31.21 + 2.79 * open + 4.12 * wide
    ).hover(t);
    const card = this.messenger;
    // Lock the actor's plane to the torch and the wick for the touch.
    if (open === 1) card.mesh.rotation.y = 0;
    const walk = card.walk(this.amber, this.road, st.eye, t, 0.1, 3.78, { view: 'front' });
    const look = N.smootherstep(2.31, 4.071, t);
    const scan = N.smootherstep(5.95, 8.77, t);
    const attention = N.smootherstep(0.8, 2.16, t),
      reply = N.smootherstep(5.7, 6.4, t);
    const p = N.alive(
      N.express(
        {
          ...walk,
          turn: 0.19 + 0.72 * look - 0.58 * reply + 0.53 * scan,
          head: walk.head + 0.176 * take - 0.26 * rise + 0.07 * reply,
          reachK: 1.33 - 0.14 * take,
          lean: walk.lean + 0.08 * take,
          tail: walk.tail - 0.088 * take,
        },
        {
          lookX: 0.51 + 0.25 * attention - 1.24 * reply + 1.25 * scan,
          lookY: 0.42 + 0.24 * take - 1.26 * reply,
          smile: 0.32 + 0.38 * rise,
          wide: 0.18 * reply,
          converge: 0.17 + 0.15 * take,
        }
      ),
      t,
      72
    );
    // Leave room for the cheek as the messenger turns toward the light.
    const carry = 0.067 * Math.sin(t * 6.282) * (walk.gait ?? 0);
    const away = N.smootherstep(2.31, 3.32, t);
    const tilt = 0.055 + carry + 0.17 * away * (1 - take) ** 2 + 0.62 * take;
    const lift = new N.Attachment([185 + 12 * away, -156 - 8 * Math.sin(t * 6.28) * (1 - open)], tilt, 0.84);
    // Aim the point in the flame. The torch and the hand follow the
    // same handle, including on the way back to the carrying position.
    // The fingers point across the shaft in its own coordinates.
    const [x0, y0] = lift.point(anchor);
    const dest = open === 1 ? card.local(this.ember) : card.project(st.eye, this.ember);
    const target: N.Pt = [
      N.lerp(x0, dest[0]!, take) - 48 * take * (1 - take),
      N.lerp(y0, dest[1]!, take) - 189 * take * (1 - take),
    ];
    const {
      pose: hit,
      opts: o,
      prop,
    } = N.grasp(
      this.amber,
      [0, 0],
      p,
      this.lamp,
      target,
      { view: 'front' },
      // The brazier's lip leaves little room to lean in.
      { socket: anchor, angle: tilt, scale: 0.84, toward: [1, 0], sway: 0.2 }
    );
    const [fx, fy] = prop.point([0, -150]);
    const cheer = N.smootherstep(5.24, 5.61, t) * (1 - N.smootherstep(5.74, 6.125, t));
    const indicate = N.smootherstep(5.88, 6.54, t) * (1 - N.smootherstep(7.89, 8.77, t));
    const gaze = N.smootherstep(3.42, 4.03, t);
    // The keeper studies the mark, then uncrosses both arms
    // as the wick catches. Fold arms in the drawing, before projection.
    const doubt = 1 - N.smootherstep(3.46, 4.42, t);
    const lean = N.smootherstep(3.78, 4.85, t) - N.smootherstep(5.19, 5.74, t);
    let q = N.alive(
      N.express(
        {
          ...N.POSE.stand,
          turn: 0.64 + 0.33 * gaze - 0.26 * reply - 0.62 * scan,
          head: -0.053 + 0.22 * gaze - 0.46 * rise + 0.143 * scan - 0.16 * doubt,
          lean: -0.13 * doubt + 0.142 * lean,
          foldArms: N.clamp((5.71 - t) / 0.994),
          tail: 0.08 * cheer,
          ears: 0.26 * cheer - 0.19 * doubt,
          sy: 1 + 0.04 * cheer,
        },
        {
          smile: 0.38 + 0.44 * rise - 0.32 * doubt,
          lidU: 0.27 * doubt,
          asym: 0.691 * doubt,
          slant: -0.115 * doubt,
          flat: 0.58 * doubt,
          wide: cheer,
          open: 0.54 * cheer + 0.15 * reply,
          lookX: 0.7 + 0.19 * reply - 1.51 * scan,
          lookY: -0.47 + 0.83 * gaze - 1.1 * rise,
        }
      ),
      t,
      3
    );
    const source = this.watch.project(st.eye, card.point([fx, fy]));
    q = this.keeper.watch(0, 0, ...source, { view: 'front', face: -1 }, q, 0.73 * (1 - rise));
    q = this.keeper.indicate(0, 0, -680, -827, { view: 'front', face: -1 }, q, indicate);
    return { q, o, hit, card, prop, tilt, fx, fy, take, rise };
  }
  // Check named collisions, leaving the shaft between the fingers.
  // This runs in rehearsal only. Watch the rendered motion too.
  check(t: number, check: N.CheckActor) {
    const { q, o, hit, card, prop, tilt, take } = this.acts(t);
    const { parts } = check(this.amber, hit, {
      card,
      draw: o,
      against: { base: this.base, lip: this.lip },
      lock: { grip: prop.pivot },
      extra: [
        prop.part('wood', 14, [0, -80], [0, 63]),
        prop.part('cup', 32, [0, -110], [0, -111]),
        prop.part('rim', 47, [0, -140]),
      ],
    });
    const { parts: partner } = check(this.keeper, q, {
      card: this.watch,
      draw: { view: 'front', face: -1 },
      against: { lip: this.lip },
    });
    if (N.overlaps(parts, partner, card, this.watch).length) throw Error('Keeper too close');
    const self = N.overlaps(
      parts.filter((p) => ['wood', 'cup', 'rim'].includes(p.name)),
      parts.filter((p) => ['head', 'muzzle', 'earN', 'earF', 'armN'].includes(p.name))
    );
    if (self.length) throw Error('Lamp meets ' + self.join(','));
    const end = prop.part('pommel', 14, [0, 63]);
    if (
      N.overlaps(
        [end],
        parts.filter((p) => p.name === 'forearmN')
      ).length
    )
      throw Error('Handle crosses sleeve');
    if (take === 1 && card.point(prop.point(anchor)).distanceTo(this.ember) > 1e-6) throw Error('Off wick');
    if (take > 0.9) {
      const q = card.local(this.ember),
        hx = q[0] - prop.pivot[0],
        hy = q[1] - prop.pivot[1];
      if (-hx * Math.sin(tilt) + hy * Math.cos(tilt) > -154 * 0.84) throw Error('Touching metal');
    }
  }
  override render(f: Frame, out: THREE.WebGLRenderTarget) {
    const st = this.st,
      t = f.lt;
    st.begin(out).stir(t);
    const { q, card, fx, fy, o, hit, take, rise } = this.acts(t);
    st.clear(k.skyMid);
    card.paint(st, (x, y) => {
      this.amber.draw(st, x, y, hit, {
        ...o,
        light: { contact: 0 },
        sources: [{ x: x + fx, y: y + fy, color: k.sun, r: 250, k: 0.89 }],
      });
      this.flame.draw(st, x + fx, y + fy, 76, t, { wind: 0.214 * Math.sin(t * 2.8) + 0.24 * take, gain: 0.91 });
    });
    this.watch.draw(st, this.keeper, q, {
      view: 'front',
      face: -1,
      sources: [{ x: -289, y: -286, color: k.sun, r: 365, k: rise }],
    });
    // The spark travels along the painted cord.
    this.fire.paint(st, (x, y) => {
      if (t > 4.87) {
        const trail = N.smootherstep(4.87, 5.44, t);
        const { x: dx, y: dy } = cord.atU(trail);
        this.flame.draw(st, x + dx * 0.78, y + (dy - 18) * 0.78, 54 * Math.sin(Math.PI * trail), t, {
          seed: 28,
          wind: 0.33,
          gain: 0.84,
        });
        for (const i of [-1, 1]) this.flame.draw(st, x + i * 43, y - 277, 77 * rise, t, { seed: i + 4, gain: 0.7 });
        this.flame.draw(st, x, y - 274, 124 * rise, t, { seed: 31, gain: 0.8 });
        st.glow(x, y - 322, 249, k.sunGlow, { alpha: 0.29 * rise });
        st.glow(x, y - 220, 84, k.sun, { alpha: 0.11 * rise });
      }
    });
    for (const [i, obj] of this.signals.entries()) {
      const a = N.smootherstep(5.84 + i * 0.606, 6.31 + i * 0.606, t);
      obj.mesh.visible = a > 0;
      if (a > 0) obj.paint(st, (x, y) => this.flame.draw(st, x, y, 139 * a, t, { seed: i + 11, wind: 0.29 }));
    }
    this.birds.draw(t, [-3 + 0.75 * t, 6.9 + 0.05 * t, -31]);
    st.show();
    return st.end();
  }
  override dispose() {
    this.st.dispose();
  }
}
