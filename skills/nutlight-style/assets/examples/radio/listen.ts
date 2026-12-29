import type * as THREE from 'three';
import { Scene, type Frame } from '../../../src/engine/scene';
import * as N from '../../../src/nutlight';
import { Aerial, makeRadio, R } from './radio';
import { camera, desk } from './onair';

// The incoming scene starts 0.95 s into the outgoing scene. These times
// are local to the incoming scene. Its lamp responds at 1 on the radio clock.
const enter = 0.95,
  launch = 0.94,
  arrival = 1.96;
const split = { kind: 'compare', from: 'right', ring: { color: R.cl.lampLight, k: 1.24 } } as const;

export default class Receiver extends Scene {
  st = new N.DepthStage(this.ctx, R);
  override handlesTransition = true;
  sender = new Aerial();
  radio = makeRadio(R, N.FUR.coral, [0, 3.91]);
  card = this.st.drawing(2.2, [0, 0, 0], { size: [440, 496], origin: [220, 478], res: 2.0 });
  override init() {
    const st = this.st;
    const deck = N.bake(1280, 768, (c) => {
      N.paving(c, R, [0, 0, 1280, 768], R.c.metal, { cols: 12, rows: 8, gloss: 0.17 });
      N.pool(c, 796, 219, 83, 392, R.c.lampLight, 0.58);
    });
    const floor = st.place(deck, 14, [0, 0, 0], { facing: 'ground' });
    st.mirror(this.card, floor, { opacity: 0.32, fade: 0.62 });
    st.footprint(this.card.mesh, 2.47, 0.73);
    st.shadows([0, 0, 0], 7, { direction: [0.69, 0.43, -1], opacity: 0.55 });
    const sky = N.valley(2500, 930, N.rig('golden'), { sun: 0.721, radius: 42, horizon: 0.304, relief: 186 });
    st.place(sky, 41, [0, -1.35, -12], { facing: 'fixed', backdrop: true });
    const base = N.bake(
      1800,
      60,
      (c) => {
        N.enamel(c, R, [0, 0, 1800, 60], R.c.rack, { trim: R.c.netGold, pins: false });
        for (let i = 0; i < 36; i++) {
          N.stud(c, R, 22 + i * 50, 31, 4, R.c.netGold);
          N.strip(c, 32 + i * 50, 28, 29, 5, R.c.metal, R.c.lampLight);
        }
      },
      { anchor: [0.5, 1] }
    );
    st.place(base, 19, [0, 0, -2.88], { facing: 'fixed' });
    const petals = N.bake(1720, 242, (c) => {
      for (let i = 0; i < 11; i++) {
        c.save();
        c.translate(89 + i * 156, 228);
        N.paintWildflowers(c, R, 151, 125 + ((i * 13) % 51), { n: 7, seed: 61 + i });
        c.restore();
      }
      N.paintMeadow(c, 1720, 242, R, { body: 0.35, n: 238, flowers: 41 });
    }, { flex: { root: [0, 236], tip: [0, 50], sway: 17, leaf: 40 } });
    st.place(petals, 18.94, [0, 1.331, -3.03], { facing: 'fixed' });
    const pots = N.pack(
      {
        warm: [
          330,
          302,
          (c) => {
            c.translate(165, 296);
            N.paintPottedPlant(c, R, 1, 17);
          },
          { anchor: [0.5, 296 / 302] },
        ],
        cool: [
          340,
          302,
          (c) => {
            c.translate(170, 296);
            N.paintPottedPlant(c, R, 1, 18);
          },
          { anchor: [0.5, 296 / 302] },
        ],
        bed: [
          480,
          298,
          (c) => {
            c.translate(240, 291);
            N.paintSpray(c, R, 326, 248, { broad: true, density: 14, flowers: 2 });
          },
          { anchor: [0.5, 291 / 298] },
        ],
      },
      1.28
    );
    for (const [x, z, s, art] of [
      [3.05, -1.53, 2.04, pots.warm],
      [-2.5, -0.83, 2.12, pots.cool],
      [-1.57, 1.96, 2.15, pots.bed],
      [1.82, 1.91, 1.88, pots.warm],
    ] as const)
      st.footprint(st.place(art, s, [x, 0, z]), 0.6 * s);
  }

  // Track two live marks, one in drawing units and one in XYZ. The seam
  // moves the pictures without changing either camera.
  pass(f: Frame, tip: N.Pt) {
    const t = f.lt;
    if (!f.under || t < launch - 0.14 || t > arrival + 0.19) return;
    const old = t + enter;
    const [dx, dy] = this.sender.lamp(old);
    const a = N.focusAt(camera(old), { x: desk[0] + dx, y: desk[1] + dy, r: 12 });
    const b = this.st.focusAt(this.card.point(tip), 0.06);
    const m = N.compareAt(f.tin, split);
    a.x += m.outgoing.x;
    b.x += m.incoming.x;
    const alpha = N.window01(t, launch - 0.14, arrival + 0.19, 0.14, 0.19);
    const u = (t - launch) / (arrival - launch);
    const at = (v: number) => N.matchAt(v, a, b, { bow: -79, peak: 0.39 });
    const head = at(u);
    const color = R.c.lampLight;
    let last = head;
    for (let i = 1; i <= 12; i++) {
      const p = at(u - i * 0.009);
      const k = (13 - i) / 12;
      this.st.capsule(last.x, last.y, p.x, p.y, 0.34 * p.r * k, color, { gain: 1.26, alpha: alpha * k });
      last = p;
    }
    this.st.glow(head.x, head.y, head.r * 3.5, R.c.netGold, { gain: 0.67, alpha });
    this.st.sparkle(head.x, head.y, head.r * 2.25, color, { gain: 1.68, alpha });
    this.st.disc(head.x, head.y, head.r * 0.52, color, { gain: 1.9, alpha });
  }

  override render(f: Frame, out: THREE.WebGLRenderTarget) {
    const st = this.st,
      t = f.lt,
      k = N.smootherstep(0.11, 5.49, t);
    st.begin(out).stir(t);
    st.view([-1.75 + 3 * k, 1.74 - 0.44 * k, 5.35 - 0.73 * k], [0.36 - 0.73 * k, 1.024, 0], 32).hover(t);
    st.air(6.2, 18);
    let tip!: N.Pt;
    // Notice the light, follow it to the lamp, then look back at the sender.
    const spot = N.window01(t, 1.08, arrival + 0.5, 0.22, 0.22);
    const reply = N.window01(t, 2.58, 3.64, 0.19, 0.25);
    const look: N.Pt = [N.lerp(-0.72, 0.55, N.smootherstep(1.31, 1.79, t)) * spot - 0.6 * reply, -0.82 * spot];
    this.card.paint(st, (x, y) => {
      tip = this.radio(st, x, y, t - arrival + 1, look);
    });
    st.show();
    N.worldUnder(st, f, split);
    this.pass(f, tip);
    return st.end();
  }
  override dispose() {
    this.st.dispose();
  }
}
