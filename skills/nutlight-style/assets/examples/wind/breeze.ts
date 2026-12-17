import type * as THREE from 'three';
import { Scene, type Frame } from '../../../src/engine/scene';
import * as N from '../../../src/nutlight';
import { sky, hub, bridge, drift, spin, wheel, axle } from './wheel';

const root: N.Pt = [779, 879];
const o = { view: 'front' as const, scale: 1.385 };
export default class Breeze extends Scene {
  st = new N.Stage(this.ctx, sky);
  hill = new N.Hillside(sky, { seed: 42, slope: 0, y: root[1], view: { sun: 0.72, relief: 381 } });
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
  override init() {
    if (!this.ctx.params.rehearse) return;
    // The handle passes through the curled grip. Check the rest of the shaft.
    const high = new N.Solid([-7, -184], [7, -23]),
      low = new N.Solid([-7, 23], [7, 36]);
    let previous: N.Joints | undefined;
    N.rehearse(0, 3.75, (t) => {
      const { pose, opts, prop } = this.hold(t);
      const parts = this.actor.bounds(...root, pose, opts),
        j = this.actor.joints(...root, pose, opts);
      if (Math.hypot(j.grip[0] - prop.pivot[0], j.grip[1] - prop.pivot[1]) > 1e-4) throw Error('Lost grip');
      const rotor = prop.part('rotor', hub(t).r / o.scale, [0, -184]);
      const hits = [
        ...N.checkHands(parts),
        ...N.checkArms(j, previous),
        ...high.follow(prop).crossings(parts),
        ...low.follow(prop).crossings(parts),
        ...N.overlaps(parts, [rotor]).flat(),
      ];
      previous = j;
      return hits;
    });
  }
  override render(f: Frame, out: THREE.WebGLRenderTarget) {
    const { st, hill } = this,
      t = f.lt,
      m = hub(t);
    const { pose, opts } = this.hold(t);
    st.cam = f.tout ? N.matchCam(m, bridge(t, f.tout)) : drift(t);
    st.begin(out);
    hill.back(st, t);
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
