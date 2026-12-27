import type * as THREE from 'three';
import { Scene, type Frame } from '../../../src/engine/scene';
import * as N from '../../../src/nutlight';

import { first, space } from './paint';
import { mark, onMap, globe, earth, moon, cross, crossing, arrive, close, receiver } from './link';
const R = N.rig('space');
const start = 2.09,
  arrival = 4.42;
const sun = [-0.45, -0.49, 0.51] as const;
const source = (t: number) => onMap(earth, t + crossing);
export default class Orbit extends Scene {
  override handlesTransition = true;
  st = new N.Stage(this.ctx, R);
  sky = new N.StarField({
    seed: 111,
    n: 731,
    x: -600,
    y: -310,
    w: 3280,
    h: 1830,
    bright: 18,
    band: { a: { x: -240, y: 1368 }, b: { x: 2132, y: -278 }, width: 396 },
  });
  // Two banks of gas at depths of their own: they slide past each other as the camera travels.
  river = this.st.nebula(3840, 1960, [
    { ...space.river, path: N.Path.bezier({ x: -1560, y: -82 }, { x: -541, y: -688 }, { x: 315, y: 836 }, { x: 1557, y: 227 }), width: 383, seed: 116 },
  ], { light: sun });
  lane = this.st.nebula(3840, 1960, [
    { ...space.lane, path: N.Path.bezier({ x: -1860, y: 672 }, { x: -874, y: -252 }, { x: 308, y: 270 }, { x: 1757, y: -634 }), width: 191, seed: 4 },
  ], { light: sun });
  dots = new N.StarField({ seed: 46, n: 356, x: -1350, y: -569, w: 4190, h: 2150, depth: 3.8, size: [1.1, 3.1] });
  track = new N.Flight(
    N.Path.bezier(source(start), { x: 717, y: 248 }, { x: 545, y: 785 }, receiver(moon)),
    start,
    arrival,
    { launch: 0.57, brake: 0.43, from: source }
  );
  override dispose() {
    this.st.dispose();
  }
  override render(f: Frame, out: THREE.WebGLRenderTarget) {
    const st = this.st,
      t = f.lt,
      time = t + crossing;
    const focus = cross(time, f.tin);
    const base = N.camKeys(t, [
      [1.17, N.cam()],
      [1.89, N.cam(1035, 561, 1.159)],
      [3.76, N.cam(742, 472, 2.166)],
      [4.9, close],
    ]);
    const push = N.window01(t, 1.51, 4.84, 0.93, 0.738);
    st.cam =
      f.tout > 0
        ? N.matchCam(moon, arrive(f.tout))
        : f.tin < 1
          ? N.matchCam(earth, focus)
          : N.follow(base, t, (u) => this.track.point(u), {
              weight: 0.783 * push,
              lag: -0.093,
              blur: 0.232,
              anchor: { x: 1157, y: 514 },
            });
    st.begin(out);
    st.sky(space.sky);
    st.sprite(this.river, 964, 526, { depth: 4.4, haze: 0 });
    st.sprite(this.lane, 964, 526, { depth: 3.2, haze: 0 });
    this.sky.drawBand(st, { color: space.band, gain: 0.035 });
    this.sky.draw(st, time);
    this.dots.draw(st, time);
    st.planet(earth.x, earth.y, earth.r, {
      seed: 3,
      ...space.earth,
      atm: 0.082,
      glowK: 0.692,
      glowFloor: 0.16,
      rimFloor: 0.3,
      rimK: 0.75,
      light: sun,
      soft: 0.139,
      surface: {
        map: 'earth',
        ...space.surface,
        glint: 0.126,
        clouds: 0.78,
        cities: 1.93,
        hot: mark,
        spin: time * 0.32,
        drift: time * 0.06,
        tilt: 0.15,
        roll: 0.13,
      },
    });
    st.planet(moon.x, moon.y, moon.r, {
      seed: 58,
      ...space.moon,
      craters: 1.27,
      light: sun,
      bands: 0.132,
      atm: 0.054,
      glowK: 0.371,
      rimK: 0.57,
      soft: 0.039,
    });
    const radius = N.lerp((10.9 * 0.64 * earth.r) / globe.r, 13, N.smootherstep(0.779, 2.084, t));
    N.drawSignal(st, R, this.track, t, { r: radius });
    N.worldUnder(st, f, { kind: 'match', focus, postFrom: first, ring: { color: first.cl.holo, k: 1.1 }, feather: 6 });
    return st.end();
  }
}
