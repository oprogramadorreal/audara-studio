// A 2D workbench. The same camera and marks guide the travelling spark in listen.ts.
import type * as THREE from 'three';
import { Scene, type Frame } from '../../../src/engine/scene';
import * as N from '../../../src/nutlight';
import { makeRadio, R } from './radio';

export const desk: N.Pt = [986, 797];
export const camera = (t: number) =>
  N.hover(N.cam(888 + 98 * N.smootherstep(0.24, 2.02, t), 580, 1.45 + 0.38 * N.smootherstep(0.23, 2.57, t)), t);

export default class OnAir extends Scene {
  st = new N.Stage(this.ctx, R);
  radio = makeRadio(R, N.FUR.amber, [0.32, 3.41]);
  city = new N.Vista(R, { horizon: 568, rail: true, seed: 82 });
  booth = N.bake(1920, 1080, (c) =>
    N.paintArchWall(c, R, {
      x: 0,
      y: 0,
      w: 1920,
      h: 1080,
      ox0: 484,
      ox1: 1496,
      spring: 594,
      obottom: 781,
    })
  );
  top = N.bakeAt(1920, 486, 960, 178, (c) => {
    N.paintWorktop(c, R, 1660, {
      depth: 147,
      base: R.c.wall,
      shift: 96,
      cabinet: 94,
      accent: R.c.netGold,
      polish: 0.78,
      surface(g, w, h) {
        N.paving(g, R, [-w / 2, -h / 2, w, h], R.c.metal, { cols: 12, rows: 3, gloss: 0.16 });
      },
    });
  });
  lamp = N.bakeAt(510, 528, 301, 499, (c) => N.paintDeskLamp(c, R, 2.42));
  fern = N.bakeAt(322, 300, 161, 289, (c) => N.paintPottedPlant(c, R));
  log = N.bakeAt(470, 250, 235, 172, (c) => N.paintNotebook(c, R, 312, { diagram: 'orbit' }));

  override render(f: Frame, out: THREE.WebGLRenderTarget) {
    const st = this.st,
      t = f.lt;
    st.cam = camera(t);
    st.begin(out);
    this.city.draw(st, t, { blur: 1.59 });
    st.sprite(this.booth, 960, 540, { depth: 1.38 });
    st.sprite(this.top, 960, 807);
    st.sprite(this.fern, 415, 741, { scale: 1.59, bend: N.sway(t, 0.033, 2.1, 76), bendFrom: 0.72 });
    st.sprite(this.lamp, 1443, 741);
    st.contact(...desk, 482, 93, { alpha: 0.8 });
    for (const s of [-1, 1]) st.contact(desk[0] + s * 92, desk[1], 118, 22, { alpha: 0.95 });
    // Look across before the light leaves. Stay with the reply.
    const look = N.window01(t, 1.7, 4.66, 0.21, 0.25);
    const up = 1 - N.smootherstep(2.8, 3.33, t);
    this.radio(st, ...desk, t, [0.78 * look, -0.65 * look * up]);
    st.reflect(...desk, 556, 126, { alpha: 0.32 });
    st.sprite(this.log, 573, 862);
    st.sprite(this.fern, 1606, 1102, { sx: -1.52, sy: 1.52, depth: 0.87, bend: N.sway(t, 0.061, 2, 3), bendFrom: 0.72 });
    return st.end();
  }
  override dispose() {
    this.st.dispose();
  }
}
