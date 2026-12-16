import type { Pt } from './art';
import { smoothstep, TAU } from '../engine/util';
import type { Joints } from './squirrel';

const direction = (a: Pt, b: Pt) => Math.atan2(b[1] - a[1], b[0] - a[0]);
const difference = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const length = (a: Pt, b: Pt) => Math.hypot(b[1] - a[1], b[0] - a[0]);

/** Any rig in drawing units. Angles in radians, clockwise on the page.
 * The elbow and wrist read zero along a straight arm. */
export function measureArm(root: Pt, joint: Pt, hand: Pt, tip: Pt) {
  const shoulder = direction(root, joint),
    forearm = direction(joint, hand),
    paw = direction(hand, tip);
  return {
    shoulder,
    forearm,
    paw,
    upper: length(root, joint),
    fore: length(joint, hand),
    palm: length(hand, tip),
    elbow: difference(shoulder, forearm),
    wrist: difference(forearm, paw),
  };
}

export function armOf(j: Joints, side: 'N' | 'F' = 'N') {
  return side === 'N'
    ? measureArm(j.shoulderN, j.elbowN, j.wristN, j.tip)
    : measureArm(j.shoulderF, j.elbowF, j.wristF, j.tipF);
}

/** Flag a collapse, hand bent back, or a sudden swing between samples.
 * These are prompts to inspect the pose. Projection, a fast smear or a
 * deliberate fold can look right even when the 2D angles are extreme.
 * Pass consecutive samples from rehearse, never the last player frame. */
export function checkArms(
  j: Joints,
  previous?: Joints,
  limits: {
    wrist?: number;
    elbow?: number;
    step?: number;
  } = {}
) {
  const issues: string[] = [];
  for (const id of ['N', 'F'] as const) {
    const a = armOf(j, id);
    if (!(Math.min(a.upper, a.fore, a.palm) > 1e-5)) issues.push('arm' + id + ' collapsed');
    if (Math.abs(a.wrist) > (limits.wrist ?? 1.62)) issues.push('wrist' + id + ' folded back');
    if (Math.abs(a.elbow) > (limits.elbow ?? 2.93)) issues.push('elbow' + id + ' fully folded');
    if (previous) {
      const b = armOf(previous, id);
      for (const part of ['shoulder', 'forearm', 'paw'] as const)
        if (Math.abs(difference(b[part], a[part])) > (limits.step ?? 0.38)) issues.push(part + id + ' jumped');
    }
  }
  return issues;
}

/** A tapered stroke with a rounded joint. The sample parameters are
 * fixed so a fold can travel continuously through a moving arm. */
export interface Knot {
  x: number;
  y: number;
  r: number;
}
export function limbKnots(S: Pt, E: Pt, W: Pt, r0: number, r1: number, r2: number): Knot[] {
  if (!(r0 > 0 && r1 > 0 && r2 > 0 && Number.isFinite(r0 + r1 + r2))) throw Error('Use positive radii for the limb');
  const dx = E[0] - S[0],
    dy = E[1] - S[1],
    ux = W[0] - E[0],
    uy = W[1] - E[1];
  const a = Math.max(0.0001, Math.hypot(dx, dy)),
    b = Math.max(0.0001, Math.hypot(ux, uy));
  const cos = Math.max(-0.04, Math.min(1, (dx * ux + dy * uy) / (a * b)));
  const run = Math.min(0.66 * a, 0.68 * b, 1.65 * r1 * Math.sqrt((1 - cos) / (1 + cos)));
  const peak = (0.86 * a) / (a + b);
  const knots: Knot[] = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24,
      d = (a + b) * t - a;
    // A quadratic fillet between the two tangents. On a straight
    // arm run vanishes and these reduce to the two linear pieces.
    const middle = Math.abs(d) < run;
    const u = middle ? (d + run) / (2 * run) : 0;
    const left = (middle ? run * (1 - u) ** 2 : Math.max(0, -d)) / a;
    const right = (middle ? run * u * u : Math.max(0, d)) / b;
    const r = t < peak ? r0 + (r1 - r0) * smoothstep(0, peak, t) : r1 + (r2 - r1) * smoothstep(peak, 1, t);
    knots.push({ x: E[0] - dx * left + ux * right, y: E[1] - dy * left + uy * right, r });
  }
  return knots;
}

/** One non-zero winding. A tight fold adds to the existing silhouette.
 * A range on either side of a prop uses the same tangents as the whole. */
export function limbShape(knots: readonly Knot[], start = 0, end = knots.length - 1, inset = 0) {
  const path = new Path2D();
  let x = 0,
    y = 0,
    r = 0;
  for (let i = start; i <= end; i++) {
    const p = knots[i]!;
    const u = p.x,
      v = p.y,
      w = Math.max(1e-4, p.r - inset);
    const dx = u - x,
      dy = v - y,
      d = Math.hypot(dx, dy);
    if (i === start || d <= Math.abs(w - r)) {
      if (i === start || w > r) {
        path.moveTo(u + w, v);
        path.arc(u, v, w, 0, TAU);
        path.closePath();
      }
    } else {
      const angle = Math.atan2(dy, dx),
        arc = Math.acos((r - w) / d);
      const lo = angle - arc,
        hi = angle + arc;
      path.moveTo(x + r * Math.cos(lo), y + r * Math.sin(lo));
      path.arc(u, v, w, lo, hi);
      path.arc(x, y, r, hi, lo + TAU);
      path.closePath();
    }
    x = u;
    y = v;
    r = w;
  }
  return path;
}
