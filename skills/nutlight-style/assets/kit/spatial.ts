// Three-dimensional motion. Right handed, +Y up. The floor is XZ.
// Coordinates are in the set's units, including every contact point.
import { clamp, lerp, smoothKeys } from '../engine/util';
import { sweep } from './motion';
import { walkTo } from './squirrel';

export type XYZ = readonly [number, number, number];
export type View3D = { eye: XYZ; at: XYZ; fov?: number; roll?: number };

export const plus = (a: XYZ, b: XYZ): XYZ => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: XYZ, b: XYZ): XYZ => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a: XYZ, s: number): XYZ => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a: XYZ, b: XYZ) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const length = (a: XYZ) => Math.hypot(...a);
export const mix3 = (a: XYZ, b: XYZ, k: number): XYZ => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

/** A two-bone reach. The elbow lies in the plane through the shoulder,
 * the target and the pole. Clamp the hand itself when the arm falls
 * short, including targets too close to the shoulder to fold up to. */
export function reach3(shoulder: XYZ, target: XYZ, pole: XYZ, upper: number, lower: number) {
  const delta = sub(target, shoulder),
    d = length(delta);
  const forward: XYZ = d > 1e-9 ? mul(delta, 1 / d) : [0, 0, 1];
  const a = Math.max(1e-6, upper),
    b = Math.max(1e-6, lower);
  const span = clamp(d, Math.max(1e-9, Math.abs(a - b)), a + b);
  const across = (p: XYZ) => sub(p, mul(forward, dot(p, forward)));
  let bend = across(sub(pole, shoulder));
  if (length(bend) < 1e-7) bend = across(Math.abs(forward[1]) > 0.9 ? [1, 0, 0] : [0, -1, 0]);
  const along = (a * a - b * b + span * span) / (2 * span);
  const offset = Math.sqrt(Math.max(0, a * a - along * along));
  const elbow = plus(plus(shoulder, mul(forward, along)), mul(bend, offset / length(bend)));
  const hand = plus(shoulder, mul(forward, span));
  return { elbow, hand, short: length(sub(hand, target)) };
}

/** Plant the feet on a straight path in XZ. Positions include the
 * body carrying on over its stopped feet at the end of a stride.
 * Apply position and yaw to the root, then pose (optionally alive). */
export function walk3(t: number, start: number, end: number, from: XYZ, to: XYZ, scale = 1, stride = 1.4) {
  const dx = to[0] - from[0],
    dz = to[2] - from[2],
    d = Math.hypot(dx, dz);
  const step = walkTo(t, start, end, 0, d, 0.01 * scale, 100 * stride);
  const position = mix3(from, to, d > 1e-9 ? step.x / d : step.k);
  return { position, yaw: Math.atan2(dx, dz), pose: step.pose, k: step.k };
}

/** An arc about a subject. Pass an unwrapped azimuth in radians so it
 * can cross the back of the subject or continue for a complete orbit. */
export function orbit(at: XYZ, radius: number, azimuth: number, elevation = 0.16, fov = 36): View3D {
  const r = radius * Math.cos(elevation);
  return { eye: plus(at, [r * Math.sin(azimuth), radius * Math.sin(elevation), r * Math.cos(azimuth)]), at, fov };
}

/** A dolly or crane through world-space marks. Time both the lens and
 * its subject on the same keys. The lens interpolates in focal length. */
export function viewKeys(t: number, keys: [number, View3D][], o: { peak?: number } = {}): View3D {
  if (!keys.length) throw new Error('viewKeys needs at least one camera mark');
  const start = keys[0]![0],
    end = keys[keys.length - 1]![0];
  if (o.peak !== undefined && end > start) {
    t = lerp(start, end, sweep((t - start) / (end - start), o.peak));
  }
  const key = (get: (v: View3D) => number) =>
    smoothKeys(
      t,
      keys.map(([time, v]) => [time, get(v)] as [number, number]),
      'rest'
    );
  const vec = (p: 'eye' | 'at'): XYZ => [key((v) => v[p][0]), key((v) => v[p][1]), key((v) => v[p][2])];
  const radians = Math.PI / 360;
  const f = key((v) => Math.log(Math.tan(clamp(v.fov ?? 36, 1, 170) * radians)));
  return { eye: vec('eye'), at: vec('at'), fov: Math.atan(Math.exp(f)) / radians, roll: key((v) => v.roll ?? 0) };
}
