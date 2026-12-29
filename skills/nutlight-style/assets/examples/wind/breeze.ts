import type * as THREE from 'three';
import { Scene, type Frame } from '../../../src/engine/scene';
import * as N from '../../../src/nutlight';
import { sky, hub, bridge, drift, spin, wheel, axle } from './wheel';

const root: N.Pt = [752, 879];
const o = { view: 'front' as const, scale: 1.385 };
export default class Breeze extends Scene {
  st = new N.Stage(this.ctx, sky);
  hill = new N.Hillside(sky, {
    seed: 42,
    slope: 0,
    y: root[1],
    view: { sun: 0.72, relief: 381 },
    // Move the flower heads first. The same gust reaches the wheel at its lift.
    gust: (t, x) => N.window01(t - x / 1470, 0, 1.32, 0.21, 0.89),
  });
  actor = new N.Squirrel({ ...N.CAST.golden, fur: N.FUR.coral }, { height: 795 });
  pins = N.pack({ rotor: wheel(), axle });
  stick = N.bakeAt(18, 220, 9, 184, (c) => N.enamel(c, sky, [-7, -184, 14, 220], sky.c.wood, { radius: 7 }), { res: 2 });
  hold(t: number) {
    const mark = hub(t),
      a = 0.32 + 0.03 * N.smootherstep(0.37, 1.24, t);
    const prop = new N.Attachment([mark.x, mark.y], a, o.scale, [0, -184]);
    const pleased = N.smootherstep(1.1, 1.55, t);
    const p = N.alive(
      N.express(
        { ...N.POSE.stand, turn: 0.907, ears: 0.14 * pleased, reachK: 1.36, lean: 0.05 - 0.088 * pleased },
        {
          wide: 0.45 * pleased,
          cheek: 0.18 * pleased,
          smile: 0.85 * pleased,
          open: 0.84 * N.window01(t, 1.14, 2.49, 0.31, 0.57),
        }
      ),
      t,
      91,
      1,
      [0.7]
    );
    const pose = this.actor.watch(...root, mark.x, mark.y, o, p);
    return N.grasp(this.actor, root, pose, this.stick, prop, o, { toward: [1, 0] });
  }
  // The tail settles behind the lean as the gust goes by.
  act = N.perform((t: number) => this.hold(t));
  override init() {
    if (!this.ctx.params.rehearse) return;
    // The handle passes through the curled grip. Check the rest of the shaft.
    const high = new N.Solid([-7, -184], [7, -23]),
      low = new N.Solid([-7, 23], [7, 36]);
    N.rehearse(0, 3.75, (t, check) => {
      const { pose, opts, prop } = this.act(t);
      const { parts } = check(this.actor, pose, {
        at: root,
        draw: opts,
        lock: { grip: prop.pivot },
        against: { high: high.follow(prop), low: low.follow(prop) },
      });
      const rotor = prop.part('rotor', hub(t).r / o.scale, [0, -184]);
      return N.overlaps(parts, [rotor]).flat();
    }, { stage: this.st });
  }
  override render(f: Frame, out: THREE.WebGLRenderTarget) {
    const { st, hill } = this,
      t = f.lt,
      m = hub(t);
    const { pose, opts } = this.act(t);
    st.cam = f.tout ? N.matchCam(m, bridge(t, f.tout)) : drift(t);
    st.begin(out);
    hill.back(st, t);
    // The gust is seen before it is felt: it carries petals off the slope, behind him.
    N.drawAdrift(st, sky, t, { petals: true, box: [-120, 420, 2400, 430], n: 22, size: 19, speed: 520, fall: -20, seed: 4, alpha: N.window01(t, 0.05, 2.6, 0.4, 1) });
    hill.stand(st, this.actor, root[0], pose, opts);
    st.sprite(this.pins.rotor, m.x, m.y, { rot: spin(t), scale: m.r / 400, rim: 0 });
    st.sprite(this.pins.axle, m.x, m.y, { scale: m.r / 400, rim: 0 });
    hill.front(st, t);
    return st.end();
  }
  override dispose() {
    this.st.dispose();
  }
}
