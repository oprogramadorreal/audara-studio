// The same mark in two scenes. Each can be opened or rendered on
// its own. Both get the local overlap fraction from the timeline.
import * as N from '../../../src/nutlight';

export const first = N.relight('blueHour', { post: { exposure: 1.039 } });
export const lamp: [number, number, number] = [1077, 787, 68],
  hit = 3.97;
const light = N.projectionAt(first, ...lamp);
export const globe = { x: light.x, y: light.y, r: lamp[2] };
export const earth = { x: 1335, y: 575, r: 413 },
  moon = { x: 291, y: 327, r: 167 };
export const mark = N.surfacePoint(0.55, -0.21, 0.32 * hit, 0.15, 0.13);
export const crossing = 5.89;
export const receiver = (ball: N.Focus) => ({ x: ball.x + 0.764 * ball.r, y: ball.y - 0.341 * ball.r });
export const reading = { x: 1177, y: 694, r: 109 };
export const close = N.cam(moon.x, moon.y, 1.912);
export function arrive(u: number) {
  return N.matchAt(u, N.focusAt(close, moon), reading, { bow: 48, peak: 0.456 });
}

export function onMap(ball: N.Focus, t: number) {
  const p = N.surfaceView(mark, t * 0.32, 0.15, 0.13);
  return { x: ball.x + ball.r * p.x, y: ball.y + ball.r * p.y };
}
export function balcony(t: number) {
  return N.camKeys(t, [
    [0, N.cam(831, 513, 1.21)],
    [1.81, N.cam(947, 538, 1.023)],
    [3.63, N.cam(970, 539, 1.011)],
    [5.07, N.cam(1047, 612, 1.508)],
    [6.33, N.cam(1077, 683.64, 1.816)],
    [7, N.cam(1077, 683.64, 1.864)],
  ]);
}
export function cross(t: number, u: number) {
  return N.matchAt(u, N.focusAt(balcony(t), globe), earth, { bow: -67, peak: 0.403 });
}
