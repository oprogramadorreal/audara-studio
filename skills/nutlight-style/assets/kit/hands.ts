// What each hand of a pose is doing: its arm, the mark it has, and how it goes from that one to the next. For pin and
// indicate, which put a hand on a mark, and for whatever changes an arm that may already be on one.
import { clamp, lerp } from '../engine/util';
import type { Pt } from './art';
import type { ArmAngles, SqPose, Touch } from './squirrel';

export type Arm = 'N' | 'F';
/** One hand of a pose: its arm, and the mark it has. */
export interface Held { arm: ArmAngles; reach?: Pt | null; weight?: number; touch?: Touch }

const armOf = (p: SqPose, arm: Arm) => (arm === 'N' ? p.armN : p.armF);
export const heldBy = (p: SqPose, near: boolean): Held => near
  ? { arm: p.armN, reach: p.reachN, weight: p.reachNw, touch: p.touchN } : { arm: p.armF, reach: p.reachF, weight: p.reachFw, touch: p.touchF };

/** How far a hand has closed on a mark of its own: 0 free … 1. */
export const reachOf = (p: SqPose, arm: Arm) => clamp(arm === 'N' ? (p.reachN ? p.reachNw ?? 1 : 0) : p.reachF ? p.reachFw ?? 1 : 0);
/** Is that hand on a mark, or fitted to one it has yet to leave for? */
export const marked = (p: SqPose, arm: Arm) => !!armOf(p, arm).own || !!reachOf(p, arm);
/** Change an arm that may still be on a mark: the change is for what it does next. */
export const dress = (a: ArmAngles, to: Partial<ArmAngles>): ArmAngles => (a.own ? { ...a, own: { ...a.own, ...to } } : { ...a, ...to });
/** From the front, how far the far palm has turned over from the near one's mirror image: 0 … 1. */
export const palmOf = (a: ArmAngles) => a.palm ?? (a.across ? 1 : 0);
/** The same change for a hand's arm, for the one under its mark and, while it is between two, for its arm on each, which
 * is what he is drawn from. `free` is how much of the arm no mark holds. */
export const eachArm = ({ arm, reach, weight }: Held, change: (a: ArmAngles, free: number) => ArmAngles): ArmAngles => {
  const { own, over } = arm, on = (h: Held): Held => ({ ...h, arm: eachArm(h, change) });
  return {
    ...change(arm, reach ? 1 - clamp(weight ?? 1) : 1), ...(own && { own: change(own, 1) }),
    ...(over && { over: { was: on(over.was), now: on(over.now), k: over.k } }),
  };
};
/** One hand off its mark, the arm as the pose had it. */
export const release = (p: SqPose, arm: Arm): SqPose => arm === 'N'
  ? { ...p, armN: p.armN.own ?? p.armN, reachN: null, reachNw: undefined, touchN: undefined }
  : { ...p, armF: p.armF.own ?? p.armF, reachF: null, reachFw: undefined, touchF: undefined };
/** The same hand with its mark a little further on, and both marks of one that is between two. */
export const nudge = ({ arm, reach, ...held }: Held, by: Pt): Held => ({
  ...held, reach: reach && [reach[0] + by[0], reach[1] + by[1]],
  arm: arm.over ? { ...arm, over: { ...arm.over, was: nudge(arm.over.was, by), now: nudge(arm.over.now, by) } } : arm,
});

/** The same hand closed that much more on what it has. */
const closer = ({ arm, weight = 1, touch, ...held }: Held, by: number): Held => ({
  ...held, weight: Math.min(1, weight * by), touch: touch && { ...touch, weight: Math.min(1, touch.weight * by) },
  arm: arm.over ? { ...arm, over: { ...arm.over, was: closer(arm.over.was, by), now: closer(arm.over.now, by) } } : arm,
});

/** How much of a hand a surface keeps out (0..1). It does from the moment there is a mark on one, before the hand leaves for it. */
const walled = ({ arm: { over, clear }, touch }: Held): number => over ? lerp(walled(over.was), walled(over.now), clamp(over.k))
  : Math.max(clear?.k ?? 0, touch?.guards?.reduce((all, [, share]) => all + share, 0) ?? +!!touch?.guard);

/** A hand that had a mark in `was` gets the one it has in p, w of the way. It goes from the first to the second and never
 * by way of its rest: that has just the share the two leave it. Solve p from release(), its hand closed by both
 * (w and what the first has of the remainder). */
export function handOver(was: SqPose, p: SqPose, arm: Arm, w: number): SqPose {
  const near = arm === 'N', had = reachOf(was, arm), left = had * (1 - w), all = w + left, first = heldBy(was, near), b = heldBy(p, near);
  // (a surface counts a little before its hand has left for it, or it would be forgotten at once as another mark comes)
  const here = .25 * walled(first) * (1 - w) ** 2, there = .25 * walled(b) * (1 - had) ** 2;
  if (!(left + here)) return p;
  const k = (w + there) / (all + here + there), a = had ? closer(first, lerp(1, all / had, left / (left + here))) : first, u = a.touch, v = b.touch;
  const hand: ArmAngles = { ...b.arm, over: { was: a, now: b, k } };
  if (a.arm.curl !== undefined || b.arm.curl !== undefined) hand.curl = lerp(a.arm.curl ?? 0, b.arm.curl ?? 0, k);
  if (palmOf(a.arm) !== palmOf(b.arm)) hand.palm = lerp(palmOf(a.arm), palmOf(b.arm), k);
  // What the drawing and the other hand read.
  const touch: Touch | undefined = u || v ? {
    angle: (v ?? u)!.angle, weight: lerp(u?.weight ?? 0, v?.weight ?? 0, k),
    ...(u?.pad || v?.pad ? { pad: lerp(u?.pad ?? 0, v?.pad ?? 0, k) } : {}),
  } : undefined;
  return near ? { ...p, armN: hand, reachN: b.reach ?? a.reach, reachNw: all, touchN: touch }
    : { ...p, armF: hand, reachF: b.reach ?? a.reach, reachFw: all, touchF: touch };
}
