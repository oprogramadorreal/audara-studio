import type { Pt } from './art';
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
