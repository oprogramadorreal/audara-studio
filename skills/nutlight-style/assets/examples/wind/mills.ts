import type * as THREE from 'three';
import { Scene, type Frame } from '../../../src/engine/scene';
import * as N from '../../../src/nutlight';
import { sky, bridge, start, spin, wheel, aim, axle } from './wheel';

const k = sky.c,
  air = N.mixs(k.haze, k.towerSide, 0.2);
// The origin is on the grass. The rotor attaches 399 units up.
function tower(): N.Illustration {
  return [
    380,
    531,
    (c) => {
      c.translate(190, 530);
      const wall = new Path2D('M-145 0 L-98 -385 L98 -385 L145 0 Z');
      const slate = N.mixs(k.roof, k.structLit, 0.34);
      N.relief(c, sky, wall, [-145, -385, 290, 385], k.wallLit, {
        edge: 7,
        lit: k.paper,
        detail: (c) => {
          c.fillStyle = N.lgrad(c, -149, 0, 156, 0, [
            [0, k.brick],
            [0.328, k.wallShade],
            [0.34, k.wall],
            [0.76, k.wallLit],
            [1, k.paper],
          ]);
          c.fillRect(-146, -400, 292, 400);
          c.fillStyle = N.css(k.woodDark, 0.5);
          c.fillRect(-146, -149, 292, 39);
          c.fillRect(-146, -371, 292, 36);
          for (const [x, y] of N.scatter(56, 31, -152, -332, 305, 319, { radius: 7 })) {
            c.fillStyle = N.css(y < -169 ? k.paper : k.wood, 0.25);
            c.fill(N.rr(x, y, 22, 8, 2));
          }
        },
      });
      N.relief(c, sky, new Path2D('M-144 -357 Q-73 -523 0 -523 Q73 -523 144 -357 Z'), [-144, -523, 288, 166], slate, {
        edge: 12,
      });
      N.enamel(c, sky, [-146, -358, 292, 17], k.roofEdge);
      for (const x of [-64, 64]) {
        N.enamel(c, sky, [x - 20, -273, 40, 78], k.towerSide, { radius: 10, trim: k.woodDark });
        N.strip(c, x - 13, -265, 23, 45, k.lampLight, k.paper, 0.93);
        c.fillStyle = k.woodDark;
        c.fillRect(x - 2, -272, 4, 66);
        c.fillRect(x - 19, -245, 38, 4);
      }
      N.enamel(c, sky, [-43, -109, 86, 110], k.woodDark, { radius: 16, trim: k.wood });
      N.stud(c, sky, 23, -46, 5, k.windowWarm);
      for (let j = -5; j <= 5; j++) N.enamel(c, sky, [j * 28 - 4, -195, 8, 59], k.woodDark);
      for (const h of [-204, -146])
        N.enamel(c, sky, [-156, h, 312, h < -160 ? 12 : 21], k.woodDark, { radius: 6, trim: k.wood });
    },
    { anchor: [0.5, 530 / 531] },
  ];
}
// A breeze crosses the field, then the gust that turned the toy. It reaches each plant and mill by its place.
const arrive = (t: number, x: number) => t - 0.14 * x;
const wind = N.breeze({ span: 15, seed: 19, gust: (t, x) => 0.62 * N.window01(arrive(t, x), 4.47, 5.94, 0.642, 0.8) });
function field() {
  type Bloom = { n: number; petal?: string; size?: number; form?: 'spire' };
  const tuft = (seed: number, base: string, bloom?: Bloom): N.Illustration => [
    364,
    188,
    (c) => {
      c.translate(182, 182);
      c.save();
      c.translate(-181, -137);
      N.paintMeadow(c, 362, 139, sky, {
        n: 39,
        base,
        lit: N.mixs(k.fieldLit, k.leafLit, 0.08),
        seed,
        body: 0.46,
        flowers: 0,
      });
      c.restore();
      if (bloom) N.paintWildflowers(c, sky, 330, 176, { seed, size: 0.52, ...bloom });
    },
    { anchor: [0.5, 182 / 188], flex: { root: [0, 182], tip: [0, 32], sway: 27, leaf: 44 } },
  ];
  return N.pack(
    {
      sails: wheel(),
      linen: wheel(true),
      house: tower(),
      axle,
      clover: tuft(322, k.meadow, { n: 5, size: 0.74 }),
      wood: tuft(223, N.mixs(k.leafTeal, k.fieldShade, 0.2)),
      grass: tuft(56, k.field),
      straw: tuft(91, N.mixs(k.field, k.meadow, 0.5)),
      marigold: tuft(564, k.meadow, { n: 6, petal: k.windowWarm, size: 0.7 }),
      leaf: tuft(28, N.mixs(k.fieldShade, k.leafTeal, 0.3)),
      poppy: tuft(44, N.mixs(k.leafTeal, k.fieldShade, 0.4), { n: 5, petal: N.FUR.coral.light, size: 0.72 }),
      lupin: tuft(71, N.mixs(k.leafTeal, k.plant, 0.6), { n: 7, petal: N.mixs(k.hill, k.skyTop, 0.5), size: 0.9, form: 'spire' }),
    },
    1.06
  );
}

export default class Mills extends Scene {
  override handlesTransition = true;
  st = new N.DepthStage(this.ctx, sky);
  valley = N.valley(3248, 1232, sky, { seed: 19, sun: 0.642, radius: 98, relief: 417, horizon: 0.524 });
  birds = new N.Flock(this.st, sky, { seed: 21 });
  sheet = field();
  mills = (
    [
      [0, 0, 1],
      [-3.88, -2.1, 0.78],
      [5, -5.3, 1.14],
      [-12.8, -8, 0.94],
      [1.35, -11, 0.84],
      [8.5, -10.31, 0.79],
    ] as const
  ).map(([x, z, s], i) => {
    const base = this.st.place(this.sheet.house, 2 * s, [x, 0, z], { facing: 'fixed' });
    const rotor = this.st.place(i ? this.sheet.linen : this.sheet.sails, 3 * s, this.st.socket(base, [0, -399]), {
      facing: 'fixed',
    });
    rotor.translateZ(0.07 * s);
    const pin = this.st.place(this.sheet.axle, (3 * s * this.sheet.axle.w) / 800, rotor.position, { facing: 'fixed' });
    pin.translateZ(0.01 * s);
    return { base, rotor, pin, rate: i ? 0.77 + 0.46 * N.hash(i) : 1 };
  });
  override init() {
    const ground = N.bake(512, 384, (c) => {
      c.fillStyle = N.lgrad(c, 0, 0, 0, 384, [
        [0, N.mixs(k.field, k.fieldShade, 0.3)],
        [0.5, k.field],
        [0.694, k.meadow],
        [0.879, k.fieldShade],
        [1, k.leafNear],
      ]);
      c.fillRect(0, 0, 512, 384);
    });
    this.st.place(ground, 64, [0, 0, -5], { facing: 'ground' }).scale.y = 36;
    const avoid = this.mills.map(({ base }) => ({ a: [base.position.x, base.position.z] as N.Pt, r: 0.93 }));
    const { clover, wood, grass, straw, marigold, leaf, poppy, lupin } = this.sheet;
    // A few big ones carry the field on to the water.
    const bunches = [...N.scatter(550, 700, -11, -13, 22, 21, { radius: 0.312, avoid }), ...N.scatter(64, 41, -17, -19, 34, 5.6, { radius: 0.66 })];
    const beds = bunches.map(([x, z], i) => {
      // Light and shade cross the field in broad bands, and flowers grow in drifts inside them.
      // One plant of each kind after another would be static at this distance.
      const u = N.hash(i), sun = N.noise2(x * 0.2 + 3, z * 0.55) + 0.34 * (u - 0.5), drift = N.noise2(x * 0.34 - 5, z * 0.52 + 9);
      const plant = sun < -0.06 ? (drift > 0.24 ? poppy : drift < -0.3 ? lupin : u < 0.6 ? wood : leaf) : drift > 0.34 ? marigold : drift < -0.36 ? clover : u < 0.55 ? grass : straw;
      return this.st.place(plant, (z < -13 ? 2.3 : 1.1) + N.hash(i, 5) ** 2 * 1.5, [x, 0, z], { castShadow: true });
    });
    // One atlas, one batch.
    this.st.batch([...beds, ...this.mills.flatMap(({ base, rotor, pin }) => [base, rotor, pin])]);
    this.st.place(this.valley, 84, [0, 2, -31], { backdrop: true, facing: 'fixed' });
    for (const { base } of this.mills) this.st.footprint(base, base.scale.x * 1.16, base.scale.x * 0.52);
    this.st.shadows([0, 0, -3], 24, { direction: [5, 5, -3], opacity: 0.44 });
  }
  // The camera and wheels can be rehearsed together at any time
  // through the match, without drawing the rest of the valley.
  action(t: number, tin: number) {
    const u = N.clamp((t - 3.75) / 4.22),
      travel = N.sweep(u, 0.46);
    const focus = tin < 1 ? bridge(t, tin) : N.matchAt(u, aim, { x: 761, y: 413, r: 202 }, { bow: -21 });
    const hero = this.mills[0]!.rotor.position;
    this.st.frameOn(hero, 1.5, focus, { yaw: 0.291 * travel, pitch: 0.096 * travel }).hover(t, N.smootherstep(4.6, 7.4, t)).air(hero, 38, air);
    // The first mill continues the toy's rotation. In the world +Y is up, so reverse the sign.
    const angle = spin(t);
    for (const [i, { rotor, rate }] of this.mills.entries()) {
      const { x, z } = rotor.position, gust = N.smootherstep(4.44, 6.24, arrive(t, x - z / 2));
      rotor.rotation.z = -(angle + 1.711 * gust) * rate - i * 2;
    }
    return focus;
  }
  override render(f: Frame, out: THREE.WebGLRenderTarget) {
    const st = this.st,
      t = f.lt + start;
    st.begin(out).stir(t, wind);
    st.sky();
    const focus = this.action(t, f.tin);
    this.birds.draw(t, [-7 + 0.34 * t, 8.6 + 0.05 * t, -29]);
    st.show();
    N.drawAdrift(st, sky, t, { screen: true, petals: true, box: [-80, 380, 2080, 560], n: 16, size: 21, speed: 360, fall: -12, seed: 6, alpha: N.window01(t, 4.4, 6.9, 0.7, 1.4) });
    N.worldUnder(st, f, { kind: 'match', focus, feather: 16 });
    return st.end();
  }
  override dispose() {
    this.st.dispose();
  }
}
