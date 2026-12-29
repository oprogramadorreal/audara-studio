// The illustration kit's motion (part of the Nutlight kit: scenes import from './index'). Every helper is a pure
// function of time: no state, no dt. Times come from the words (ctx.words), durations are craft.
import { W, H } from '../engine/gl';
import { VIDEO } from '../video';
import { clamp, ease, frameTime, hash, lerp, polylineLengths, pointAtLength, smootherstep, smoothstep, smoothKeys, TAU, type V2 } from '../engine/util';

// ------------------------------------------------------------------------------------------------------------
// The kit's own curves (the squirrel's pose code reads them too)
// ------------------------------------------------------------------------------------------------------------
/**
 * Progress 0..1 of a move that LEADS or acts, at u (0..1 of its time): fast out and slow in. It starts from rest, is
 * quickest about a third of the way through its time, has done four fifths of the way by half time and takes the
 * rest of it to arrive, at rest. (A move that answers or accompanies another is the even ease: glide, smootherstep.)
 * `bias` 1 is that even ease; more front-loads it further.
 */
export const lead = (u: number, bias = 1.6) => smootherstep(0, 1, 1 - Math.pow(1 - clamp(u), bias));

/** A move from rest to rest. At the peak, the fraction of distance
 * covered equals the fraction of time elapsed. The two halves meet
 * with the same velocity (3 to 4 times mean speed) and zero acceleration. */
export function sweep(u: number, peak = .32, accent = 0): number {
  if (u <= 0 || u >= 1) return clamp(u);
  const p = clamp(peak,.02,.98), k = clamp(accent);
  const ramp = (z: number) => {
    const plain = z ** 5 * (3 - 2 * z);
    if (!k) return plain;
    // A short burst over a longer glide. Both curves are monotone
    // and flat at rest, with zero second derivative at both ends.
    const glide = z ** 3 * (2 - z);
    const burst = z ** 11 * (6 - 5 * z);
    return plain + k * (.5 * (glide + burst) - plain);
  };
  return u < p ? p * ramp(u / p) : 1 - (1-p) * ramp((1-u) / (1-p));
}

export interface Comparison {
  /** Side where the incoming shot enters. */
  from?: 'left' | 'right' | 'top' | 'bottom';
  /** Fractions of the overlap at which the two shots settle and move on. */
  hold?: readonly [number, number];
  /** Share of the screen for the incoming shot during the hold. */
  share?: number;
  /** Concentrate the travel near the peak. 1 by default, 0 for a plain sweep. */
  accent?: number;
  /** Points to centre in each panel, along the moving axis in screen px. */
  outFocus?: number; inFocus?: number;
}

/** Crop two live shots around their subjects. Only translate each picture
 * as far as its own edge permits. No squeezing, duplicated borders or
 * dependence on the previous sample. Offsets also place a prop drawn
 * over the join. */
export function compareAt(u: number, o: Comparison = {}) {
  const side = o.from ?? 'right', vertical = side === 'top' || side === 'bottom';
  const sign = side === 'left' || side === 'top' ? -1 : 1;
  const size = vertical ? H : W, share = clamp(o.share ?? .5,.05,.95);
  const [a,b] = o.hold ?? [.2,.77], start = clamp(a,.01,.98), end = clamp(b,start,.99);
  const accent = o.accent ?? 1;
  const k = share * sweep(u / start,.14,accent) + (1-share) * sweep((u-end) / (1-end),.44,accent);
  const focus = (v = size/2) => sign * (v / size - .5);
  // Bring the new panel in as one piece, then carry the old one
  // away. Only the expanding or contracting view needs to reframe.
  // A face within the travelling panel stays clear of the divider.
  const before = -sign * size * (Math.min(k,share) * clamp(.5 + focus(o.outFocus)/share) + Math.max(0,k-share));
  const after = sign * size * (Math.min(1-k,1-share) * clamp(.5 - focus(o.inFocus)/(1-share)) + Math.max(0,share-k));
  const offset = (n: number) => vertical ? {x:0,y:n} : {x:n,y:0};
  const at = size * (.5 + sign * (.5 - k));
  return { k, edge: at, vertical, sign, outgoing: offset(before), incoming: offset(after) };
}
/**
 * A damped spring's answer to a step at t = 0, 0 → 1, released AT REST: no speed on its first instant, so what it
 * drives starts without a jolt. Its first swing passes 1 by e^(−πζ/√(1−ζ²)) (16 % at damping 0.5, 9 % at 0.6), the
 * second is that share of the first: from about 0.5 up it reads as one soft rebound.
 */
export function springRest(t: number, freq = 2, damping = 0.5): number {
  // (a spring with no frequency never leaves: 0, not the 0/0 of its formula)
  if (t <= 0 || !(freq > 0)) return 0;
  const z = clamp(damping, 0.02, 0.98), w = TAU * freq, wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t));
}
/** that spring's speed (per second) */
const springRestV = (t: number, freq: number, damping: number) => {
  if (t <= 0 || !(freq > 0)) return 0;
  const z = clamp(damping, 0.02, 0.98), w = TAU * freq, wd = w * Math.sqrt(1 - z * z);
  return ((w * w) / wd) * Math.exp(-z * w * t) * Math.sin(wd * t);
};
/** How far apart, and how many, the looks back along a track are (s). */
const LOOK = 1 / 12, LOOKS = 17;
const pulls = new Map<string, Float64Array>();
/** The share each look back has in where a spring is now. They add up to one. */
export function springPull(freq: number, damping: number, lag = 0): Float64Array {
  const key = freq + '/' + damping + '/' + lag;
  let w = pulls.get(key);
  if (!w) {
    w = new Float64Array(LOOKS);
    let last = 0;
    for (let i = 0; i < LOOKS; i++) {
      const s = i === LOOKS - 1 ? 1 : springRest((i + .5) * LOOK - lag, freq, damping);
      w[i] = s - last;
      last = s;
    }
    pulls.set(key, w);
  }
  return w;
}
/** Looks are kept by their time in 48,000ths of a second, which has a whole number for the frames of any usual rate. */
const TICKS = 48000;
/**
 * The last second and a half of the track `at`, newest first and without the present, for springPull():
 * `lookBack(at)(t)`. A look is five frames of sixty before the next, so all but the newest were already made for an
 * earlier frame. It keeps them: `at` has to be a function of its time and nothing else. With `same`, one it kept is
 * asked for again every few frames, and the console says when the answer has changed. Whoever works out the present
 * anyway may `keep` it: five frames on, that is the newest look, and nothing is asked for twice.
 */
export function lookBack<T>(at: (time: number) => T, same?: (a: T, b: T) => boolean) {
  const seen = new Map<number, T>(), step = LOOK * TICKS;
  let asked = 0;
  const looks = (t: number) => {
    const now = Math.round(t * TICKS), past: T[] = [];
    if (same && ++asked % 7 === 0) {
      const tick = now - (2 + asked % (LOOKS - 2)) * step, kept = seen.get(tick);
      if (kept !== undefined && !same(kept, at(tick / TICKS))) {
        same = undefined;
        console.warn(`[act] an act given to perform() moved in two ways at ${(tick / TICKS).toFixed(2)} s: it reads something it doesn't set itself, like a camera or a card that another act moves. A seek could draw another frame. Put both in one act`);
      }
    }
    for (let i = 1; i < LOOKS; i++) {
      const tick = now - i * step;
      let q = seen.get(tick);
      if (q === undefined) seen.set(tick, (q = at(tick / TICKS)));
      past.push(q);
    }
    if (seen.size > 4096) for (const tick of seen.keys()) if (tick > now || tick < now - LOOKS * step) seen.delete(tick);
    return past;
  };
  looks.keep = (t: number, now: T) => {
    // (a time between two ticks is not the one a look would ask for)
    const tick = Math.round(t * TICKS);
    if (Math.abs(t * TICKS - tick) < 1e-6) seen.set(tick, now);
  };
  return looks;
}
/**
 * Where something loose has got to behind the thing that moves it: a damped spring pulled along by the smooth track
 * `at` (a position or an angle over time). It leaves late, runs on past a stop and settles, and the way back is not the
 * way out played backwards. It only reads the track's recent past, so it is still a function of time, and a hold is
 * exact. For a hanging lamp, a ribbon, a strap, an antenna or a branch: `angle = amount * (drag(t, at) - at(t))`.
 */
export function drag(t: number, at: (time: number) => number, o: { freq?: number; damping?: number; lag?: number } = {}): number {
  const w = springPull(o.freq ?? 1.6, o.damping ?? .45, o.lag ?? 0);
  let y = 0;
  for (let i = 0; i < w.length; i++) y += w[i]! * at(t - i * LOOK);
  return y;
}
/** one layer of gradient noise: 0 on every whole x, sloping through it either way, so it never pauses there */
const grad1 = (x: number, seed: number) => {
  const i = Math.floor(x), f = x - i, u = f * f * f * (f * (f * 6 - 15) + 10);
  return lerp((hash(i, seed) * 2 - 1) * f, (hash(i + 1, seed) * 2 - 1) * (f - 1), u);
};
/**
 * A slow wander, about −1..1, for drift that must never stall on a schedule: two layers of gradient noise at
 * unrelated rates (value noise comes to rest on every whole x; this passes through at a slope). About one swing
 * each way per unit of x.
 */
export const drift1 = (x: number, seed = 0) => softLimit(2.4 * grad1(x + 7.31 * hash(seed, 41), seed) + 1.2 * grad1(x * 1.937 + 3.7, seed + 17), 1, 0.6);
/** A limit without a corner: x as it is up to `knee` of the limit m, then bending to approach m and never pass it. */
export function softLimit(x: number, m: number, knee = 0.5) {
  const a = Math.abs(x), k = m * knee;
  return a <= k || m <= k ? clamp(x, -m, m) : Math.sign(x) * (k + (m - k) * (1 - Math.exp(-(a - k) / (m - k))));
}

// ------------------------------------------------------------------------------------------------------------
// Arrivals and secondary motion
// ------------------------------------------------------------------------------------------------------------
/** Eased progress 0..1 of t through [a, b] that starts and ends at rest (the default for anything mid-shot). */
export const glide = (t: number, a: number, b: number) => smootherstep(a, b, t);

export interface Pop { s: number; sx: number; sy: number; a: number; v: number }
/**
 * A "pop" arrival caused by something the viewer hears or sees (a word, a hit): scale 0 → 1 with an overshoot
 * (a damped spring released at rest: no size on its first instant, a quarter of it three frames in, `over` past 1 at
 * 40 % of `dur`, one swing back), stretched along y while it rises fast and squashed as it overshoots (volume kept),
 * alpha eased up over the first 30 % of `dur`. Before t0: s = 0. Use sx, sy as the sprite's scale; `v` is the
 * spring's speed. `over` (0.12: it passes its size once, by 12%) and `squash` (0.18) say how lively it is; a calm pop,
 * for a thing that arrives without a show, is `{ over: 0.06, squash: 0.05 }`.
 */
export function pop(t: number, t0: number, o: { dur?: number; over?: number; squash?: number } = {}): Pop {
  const dur = o.dur ?? 0.55, u = t - t0;
  if (u <= 0) return { s: 0, sx: 0, sy: 0, a: 0, v: 0 };
  // damping from the overshoot asked for; the first peak at 40 % of dur
  const lo = Math.log(clamp(o.over ?? 0.12, 0.005, 0.6)), damping = -lo / Math.sqrt(Math.PI * Math.PI + lo * lo);
  const freq = Math.PI / (0.4 * dur * Math.sqrt(1 - damping * damping)) / TAU;
  const s = springRest(u, freq, damping), v = springRestV(u, freq, damping) * dur;
  // (the stretch has a soft limit, 0.3: a fast pop comes up to it without a flat top)
  const st = softLimit(v * (o.squash ?? 0.18) * 0.35, 0.3, 0.6);
  return { s, sx: s * (1 - st * 0.5), sy: s * (1 + st), a: smootherstep(0, dur * 0.3, u), v };
}
/** A damped spring from a to b, released at t0 at rest (it starts without a jolt, overshoots and settles; a before
 * t0). At the default `damping` it passes b by a quarter and comes back under it once, by 6%; more damping is calmer
 * (0.65: one soft swing of 7%). */
export const spring = (t: number, t0: number, a = 0, b = 1, freq = 2, damping = 0.4) => lerp(a, b, springRest(t - t0, freq, damping));
/** the default spacing of stagger: the gaps shorten gently toward the last (the last about half the first), never
 * bunching the final entrances into one */
const gatherEase = (x: number) => 0.5 * x + 0.5 * ease.outQuad(x);
/** Start time of item i of n when their entrances spread over `span` seconds from t0 (eased spacing). */
export function stagger(i: number, n: number, t0: number, span: number, e: (x: number) => number = gatherEase) {
  return t0 + span * (n > 1 ? e(i / (n - 1)) : 0);
}
/** A gentle float (px, within ±amp): two swells of unrelated periods and a seeded wander, for things that hover or
 * breathe; it never repeats exactly and never rests on a schedule. `period` is the main swell's. */
export function bob(t: number, amp = 6, period = 3.2, seed = 0) {
  const a = (TAU * t) / period + seed * 2.39;
  return amp * (0.62 * Math.sin(a) + 0.2 * Math.sin(a * 0.618 + seed * 4.1 + 2.1) + 0.15 * drift1((t / period) * 1.7, seed + 11));
}
/** A slow sway (radians, within ±amp), layered like bob and out of step with it for the same seed. */
export function sway(t: number, amp = 0.03, period = 4.1, seed = 0) {
  const a = (TAU * t) / period + seed * 1.71 + 1.3;
  return amp * (0.6 * Math.sin(a) + 0.22 * Math.sin(a * 0.618 + seed * 2.9 + 0.7) + 0.15 * drift1((t / period) * 1.3, seed + 23));
}
/** A touch's clock: the envelopes of one contact at t0 (a paw on a key, a tap on glass, a press of a button). */
export interface Strike {
  /** the look before it, 0..1: the actor taking aim, from `aim` s before contact, held into the paw's travel and let
   * go through it, gone as the paw lands (the squirrel's `aimed(pose, aim)` narrows its eyes by it) */
  aim: number;
  /** the paw's travel, 0 away … 1 on the target: in over `travel` s, still coming at about its mean speed when the contact stops it (1 on
   * its frame); it gives a hair as the push eases, rests `rest` s, then lifts over `lift` s, slowly at first */
  press: number;
  /** the light the touch makes, 0..1: none before the contact, full on its frame (the first at or after t0), half gone
   * every `half` s (a Source's k, a glow's gain) */
  light: number;
  /** the afterglow of what was touched, 0..1: full at t0 like the light, settling to `stay` and holding there */
  glow: number;
  /** how far what was touched is pressed in, 0..1 (a key, a button, a drawer front: sink it by this times its depth,
   * 2-3 px for a key, and move the paw's target with it): none before the contact, in over the 0.13 s after it, held
   * while the paw rests, and back out four frames behind the lifting paw, slowly at first; it never bounces */
  sink: number;
}
/**
 * One contact at t0, as one clock: the actor aims, the paw travels in while the aim is still on its face and lands on
 * t0 with speed (the thing stops it: a contact, not a parking), the light the touch makes is full on that frame and
 * fades, the paw gives a hair, rests and lifts late and softly (a release, not a recoil), and what was touched goes in
 * under it, comes back behind it and keeps an afterglow. With lock,
 * use exact seconds even between frames. The paw stays seated for
 * the whole rest. Push the key by sink × its travel, then lift from
 * that moving surface by (1 - press) × the gap at rest.
 */
export function strike(t: number, t0: number, o: { travel?: number; rest?: number; lift?: number; half?: number; stay?: number; aim?: number; lock?: boolean } = {}): Strike {
  const travel = Math.max(0, o.travel ?? 0.4), rest = Math.max(0, o.rest ?? 0.25), lift = Math.max(0, o.lift ?? 0.5);
  const half = Math.max(0, o.half ?? 0.3), stay = clamp(o.stay ?? 0.3), aimLead = Math.max(0, o.aim ?? 0.7);
  // the contact lands on one output frame, the first at or after t0, for every motion-blur sample of that frame
  // (frameTime is a frame's own time): the approach ends on it, the paw rests from it, the light and the afterglow are
  // full all through it and decay from there, so it shows at any frame rate however the frames fall
  const fps = VIDEO.fps, f0 = o.lock ? t0 : Math.ceil(t0 * fps - 1e-6) / fps;
  const uf = (o.lock ? t : frameTime(t)) - f0, ul = Math.max(0, t - f0);
  const on = o.lock ? uf >= 0 : uf > -1e-9, first = on && uf < 1e-9;
  // the aim: up over its first 0.15 s (or 3/8 of a shorter lead), still full as the paw sets off, let go through most
  // of the travel (or its last 0.12 s when the travel is shorter) and gone on the contact
  const up = Math.min(0.15, 0.375 * aimLead), down = Math.min(aimLead - up, Math.max(0.12, 0.8 * travel));
  const aim = aimLead <= 0 || on ? 0 : smootherstep(-aimLead, -aimLead + up, t - f0) * (down > 1e-6 ? 1 - smootherstep(-down, 0, t - f0) : 1);
  // the approach starts from rest, is quickest two thirds of the way and has only begun to slow when the thing stops
  // it: on the frame before contact the paw is still coming at about its mean speed (an even ease cut short at 72%)
  const ua = travel > 0 ? clamp((t - (f0 - travel)) / travel) : 0, approach = smootherstep(0, 1, 0.72 * ua) / smootherstep(0, 1, 0.72);
  // on the thing: two frames hard on it, then the push eases (it gives STRIKE_GIVE of the way back and stays there:
  // weight resting, not parked), and the lift starts slowly, is quickest about two thirds through and ends at rest
  // (with no rest the give has no time to ease in: all of it from two frames on, never the 0/0 of a window without width)
  const gw = Math.min(0.16, 0.6 * rest), give = STRIKE_GIVE * (gw > 1e-6 ? smootherstep(2 / fps, 2 / fps + gw, ul) : ul >= 2 / fps ? 1 : 0);
  const press = !on ? approach : first ? 1 : (o.lock ? 1 : 1 - give) * (ul <= rest ? 1 : lift > 0 ? lead(1 - (ul - rest) / lift, 1.5) : 0);
  const flash = !on ? 0 : first ? 1 : half > 0 ? Math.pow(0.5, ul / half) : 0;
  // what was touched goes in after the paw has met it (0.13 s, fast at first) and comes back behind the lifting paw
  const lag = o.lock ? 4 / 60 : 4 / fps;
  const sink = !on ? 0 : (1 - Math.pow(1 - clamp(ul / 0.13), 2.5)) * (lift > 0 ? lead(1 - (ul - rest - lag) / lift, 1.7) : ul <= rest ? 1 : 0);
  return { aim, press, light: flash, glow: on ? stay + (1 - stay) * flash : 0, sink };
}
/** how much of its travel a pressing paw gives back once it is on the thing (strike) */
const STRIKE_GIVE = 0.045;
/** Follow-through: the value of `f` a little earlier (a lag of `lag` s), for parts that trail the body. */
export const trail = (f: (t: number) => number, t: number, lag = 0.08) => f(t - lag);
/** Projectile motion from p0 with velocity v0 (px/s), gravity g (px/s², +y down), from t0; holds p0 before. */
export function ballistic(t: number, t0: number, p0: V2, v0: V2, g = 1800): V2 {
  const u = Math.max(0, t - t0);
  return { x: p0.x + v0.x * u, y: p0.y + v0.y * u + 0.5 * g * u * u };
}
/** A smooth camera shake (px, about ±amp; scale `amp` by your own envelope to fade it in and out): noise, not a
 * per-frame jitter, the two axes at rates a little apart so they never pause together. */
export function shake(t: number, amp: number, freq = 9, seed = 0): [number, number] {
  // (drift1 turns about 3.6 times as often per unit as the value noise `freq` was first set by, and swings less: slowed
  // and scaled, a shake keeps the pace and the size it had at the same freq, about 6 turns a second at 9, and stays
  // within ±amp)
  const axis = (x: number, sd: number) => amp * softLimit(1.8 * drift1(x, sd), 1, 0.38);
  return [axis(t * freq * 0.28, seed + 1), axis(t * freq * 0.32 + 31.7, seed + 7)];
}

// ------------------------------------------------------------------------------------------------------------
// Paths
// ------------------------------------------------------------------------------------------------------------
/** A path: points with arc length, for motion along it (where) and draw-on (how much), set apart from timing (when). */
export class Path {
  readonly L: Float32Array;
  constructor(readonly pts: V2[]) { this.L = polylineLengths(pts); }
  get len() { return this.L[this.L.length - 1] ?? 0; }
  /** Point and tangent angle at arc length s (clamped). */
  at(s: number) { return pointAtLength(this.pts, this.L, s); }
  /** …at a fraction u of the length. */
  atU(u: number) { return this.at(clamp(u) * this.len); }
  /** Inspect a sampled curve once during layout. Conservative inside
   * radius before an offset path doubles back. Stay below it with
   * the outside edge of a rail or a tyre. Give the same side as roll
   * to check just that side. Doesn't check remote crossings. */
  tightestTurn(side?: 1 | -1) {
    let x = 0, y = 0, length = 0, radius = Infinity, s = 0;
    for (let i = 1; i < this.pts.length; i++) {
      const a = this.pts[i - 1]!, b = this.pts[i]!;
      const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy);
      if (!l) continue;
      const u = dx / l, v = dy / l, dot = x*u + y*v, cross = x*v - y*u;
      const back = dot < 0 && Math.abs(cross) < 1e-12;
      if (length && (!side || cross * side < 0 || back)) {
        // A mitre uses up r * tan(turn / 2) at each end. Allow at
        // most half of either adjacent segment at this corner.
        const r = back ? 0 : .5 * Math.min(length, l) * (1 + dot) / Math.abs(cross);
        if (r < radius) { radius = r; s = this.L[i - 1]!; }
      }
      x = u; y = v; length = l;
    }
    return {radius, s};
  }
  /** Room for a rigid body above a track from s0 to s1 (arc lengths).
   * Put its bottom centre at x,y. 'rise' includes the highest point
   * of the ground above the chord plus clearance. With a body height
   * leave room at both ends for the next car turning in. Use a smooth
   * path that doesn't turn back within a span. */
  chassis(s0: number, s1: number, o: { clearance?: number; height?: number; side?: 1 | -1 } = {}) {
    s0 = clamp(s0, 0, this.len);
    s1 = clamp(s1, 0, this.len);
    const a = this.at(s0), b = this.at(s1);
    const dx = b.x - a.x, dy = b.y - a.y, length = Math.hypot(dx, dy);
    if (!(s1 > s0 && length > 0)) throw Error('Give the chassis two distinct points in track order');
    const ux = dx / length, uy = dy / length, side = o.side ?? 1;
    const nx = uy * side, ny = -ux * side;
    // On a linear segment the maximum is at one of its ends.
    let lo = 0, hi = this.L.length - 1;
    while (hi - lo > 1) {
      const mid = (hi + lo) >> 1;
      if (this.L[mid]! <= s0) lo = mid;
      else hi = mid;
    }
    let crest = 0;
    for (let i = hi; this.L[i]! < s1; i++) {
      const p = this.pts[i]!;
      crest = Math.max(crest, nx * (p.x - a.x) + ny * (p.y - a.y));
    }
    const rise = crest + Math.max(0, o.clearance ?? 0), height = Math.max(0, o.height ?? 0);
    // Adjacent cars use the same normal at their join. Move each end
    // back just far enough for its top corner to clear that line.
    const inset = (s: number, sign: number) => {
      const h = Math.min(7, this.len / 10);
      const p = this.at(s - h), q = this.at(s + h);
      const x = q.x - p.x, y = q.y - p.y, run = x * ux + y * uy;
      if (!(run > 0)) throw Error('Use a shorter chassis or ease the bend near ' + s);
      return Math.max(0, sign * (x * nx + y * ny) / run) * (rise + height);
    };
    const left = height ? inset(s0, -1) : 0, right = height ? inset(s1, 1) : 0;
    const width = length - left - right;
    if (!(width > 0)) throw Error('The chassis is too tall for this bend near ' + s0);
    const along = left + .5 * width;
    return {
      x: a.x + ux * along + nx * rise, y: a.y + uy * along + ny * rise,
      width, rise, rot: Math.atan2(dy, dx),
    };
  }
  /** A rolling wheel, ball or drum. s is distance along the contact
   * path. Draw its centre at x,y with rotation rot. The ground goes
   * left to right by default. Decrease s to roll back, or give side
   * -1 for a path drawn the other way. Use a smooth track with bends
   * wider than the radius so the wheel clears the ground. */
  roll(s: number, radius: number, side: 1 | -1 = 1) {
    if (!(radius > 0 && this.len > 0)) throw Error('Rolling needs a positive radius and a track');
    s = clamp(s, 0, this.len);
    const contact = this.at(s), h = Math.min(radius * .19, this.len / 8);
    const a = this.at(s-h), b = this.at(s+h);
    const tangent = Math.atan2(b.y-a.y, b.x-a.x);
    // Travelling around a bend also turns the line from the axle
    // to the point of contact. Leave that turn out and the tread slips.
    return {
      x: contact.x + side * radius * Math.sin(tangent),
      y: contact.y - side * radius * Math.cos(tangent),
      rot: tangent + side * s / radius,
      contact, tangent,
    };
  }
  /** The points between arc lengths s0 and s1 (for a partly drawn line). */
  slice(s0: number, s1: number): V2[] {
    s0 = clamp(s0, 0, this.len); s1 = clamp(s1, 0, this.len);
    if (s1 <= s0) return [];
    const out: V2[] = [this.at(s0)];
    for (let i = 0; i < this.pts.length; i++) if (this.L[i]! > s0 && this.L[i]! < s1) out.push(this.pts[i]!);
    out.push(this.at(s1));
    return out;
  }
  /** A straight segment. */
  static line(a: V2, b: V2, n = 2) { return new Path(Array.from({ length: n }, (_, i) => ({ x: lerp(a.x, b.x, i / (n - 1)), y: lerp(a.y, b.y, i / (n - 1)) }))); }
  /** A cubic Bézier. */
  static bezier(p0: V2, c0: V2, c1: V2, p1: V2, n = 64) {
    const pts: V2[] = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n, v = 1 - u;
      pts.push({ x: v * v * v * p0.x + 3 * v * v * u * c0.x + 3 * v * u * u * c1.x + u * u * u * p1.x, y: v * v * v * p0.y + 3 * v * v * u * c0.y + 3 * v * u * u * c1.y + u * u * u * p1.y });
    }
    return new Path(pts);
  }
  /** A circular or elliptical arc (radians, y down: positive angles turn clockwise on screen). */
  static arc(cx: number, cy: number, rx: number, a0: number, a1: number, n = 96, ry = rx) {
    return new Path(Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return { x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry }; }));
  }
  /** A smooth curve through points (Catmull-Rom), `per` samples per span. */
  static through(points: V2[], closed = false, per = 24, tension = 0.5) {
    const n = points.length, P = (i: number) => (closed ? points[((i % n) + n) % n]! : points[clamp(i, 0, n - 1)]!);
    const out: V2[] = [];
    const spans = closed ? n : n - 1;
    for (let s = 0; s < spans; s++) {
      const p0 = P(s - 1), p1 = P(s), p2 = P(s + 1), p3 = P(s + 2), k = tension;
      for (let j = 0; j < per; j++) {
        const u = j / per, u2 = u * u, u3 = u2 * u;
        const m1x = (p2.x - p0.x) * k, m1y = (p2.y - p0.y) * k, m2x = (p3.x - p1.x) * k, m2y = (p3.y - p1.y) * k;
        out.push({
          x: (2 * u3 - 3 * u2 + 1) * p1.x + (u3 - 2 * u2 + u) * m1x + (-2 * u3 + 3 * u2) * p2.x + (u3 - u2) * m2x,
          y: (2 * u3 - 3 * u2 + 1) * p1.y + (u3 - 2 * u2 + u) * m1y + (-2 * u3 + 3 * u2) * p2.y + (u3 - u2) * m2y,
        });
      }
    }
    out.push(closed ? { ...points[0]! } : { ...points[n - 1]! });
    return new Path(out);
  }
}
/** Points spaced evenly by arc length (n of them; a closed shape doesn't repeat its first point). */
export function resample(pts: V2[], n: number, closed = true): V2[] {
  const ring = closed ? [...pts, pts[0]!] : pts;
  const L = polylineLengths(ring), len = L[L.length - 1]!;
  return Array.from({ length: n }, (_, i) => { const p = pointAtLength(ring, L, (len * i) / (closed ? n : n - 1)); return { x: p.x, y: p.y }; });
}
/** Morph between two closed shapes (any point counts): both resampled to n, aligned to the start that twists
 * least, then mixed. Draw the result with st.poly(). */
export function morph(a: V2[], b: V2[], k: number, n = 48): V2[] {
  const A = resample(a, n), B = resample(b, n);
  let best = 0, bestD = Infinity;
  for (let o = 0; o < n; o++) {
    let d = 0;
    for (let i = 0; i < n; i += 4) { const p = A[i]!, q = B[(i + o) % n]!; d += (p.x - q.x) ** 2 + (p.y - q.y) ** 2; }
    if (d < bestD) { bestD = d; best = o; }
  }
  return A.map((p, i) => { const q = B[(i + best) % n]!; return { x: lerp(p.x, q.x, k), y: lerp(p.y, q.y, k) }; });
}

// ------------------------------------------------------------------------------------------------------------
// The camera, and the moves that connect scenes
// ------------------------------------------------------------------------------------------------------------
/**
 * A 2D camera: the world point at the frame's centre, zoom (screen px per world px on the focal plane), roll,
 * and an optional dolly `back` (in focal-plane distances): pulled back by B, a layer at depth d shrinks by
 * d / (d + B), so near things fall away fast and the horizon slowly (a rise above a town). `zoom` alone is a push
 * that scales a layer by zoom^(1/depth).
 */
export interface Cam { x: number; y: number; zoom: number; rot: number; back?: number }
export const cam = (x = W / 2, y = H / 2, zoom = 1, rot = 0, back = 0): Cam => ({ x, y, zoom, rot, back });
/** Between two cameras (zoom in log space, so a zoom feels even; the dolly in log(1 + back)). */
export function camLerp(a: Cam, b: Cam, k: number): Cam {
  const B = Math.exp(lerp(Math.log(1 + (a.back ?? 0)), Math.log(1 + (b.back ?? 0)), k)) - 1;
  return { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), zoom: Math.exp(lerp(Math.log(a.zoom), Math.log(b.zoom), k)), rot: lerp(a.rot, b.rot, k), back: B };
}
/** A camera move through keys without stopping at each (monotone cubic per component, zoom in log space). */
export function camKeys(t: number, ks: [number, Cam][], ends: 'rest' | 'free' = 'rest'): Cam {
  const comp = (f: (c: Cam) => number) => smoothKeys(t, ks.map(([tt, c]) => [tt, f(c)] as [number, number]), ends);
  return { x: comp((c) => c.x), y: comp((c) => c.y), zoom: Math.exp(comp((c) => Math.log(c.zoom))), rot: comp((c) => c.rot), back: Math.exp(comp((c) => Math.log(1 + (c.back ?? 0)))) - 1 };
}
/** Where a resting camera floats: three slow swings of unrelated lengths (14, 18 and 23 s), −1..1 each. */
export const floating = (t: number, seed = 0) => ({
  x: Math.sin((TAU * t) / 14 + 1.9 * seed), y: Math.sin((TAU * t) / 18 + 2.3 * seed + 1.1), z: Math.sin((TAU * t) / 23 + 3.1 * seed + 0.4),
});
/** A camera that rests longer than a beat turns the picture into a still. This keeps the layers parting: a slow slide of
 * up to 18 px at depth 1, under 9 px a second. `st.cam = N.hover(camera(t), t)`. `k` fades it: 0 where a join needs the
 * exact frame. On a DepthStage use st.hover. */
export function hover(c: Cam, t: number, k = 1, seed = 0): Cam {
  const f = floating(t, seed);
  return { ...c, x: c.x + (18 * k * f.x) / c.zoom, y: c.y + (7 * k * f.y) / c.zoom, zoom: c.zoom * (1 + 0.008 * k * f.z) };
}
/** The camera that frames a world rect (x, y, w, h: top-left and size) lying at `depth`, with a margin. */
export function frameRect(x: number, y: number, w: number, h: number, o: { depth?: number; pad?: number; rot?: number } = {}): Cam {
  const d = o.depth ?? 1, s = Math.min(W / w, H / h) * (1 - (o.pad ?? 0.08));
  const cx = x + w / 2, cy = y + h / 2;
  return { x: W / 2 + (cx - W / 2) * d, y: H / 2 + (cy - H / 2) * d, zoom: Math.pow(s, d), rot: o.rot ?? 0 };
}
/**
 * Zoom-through: from camera `from`, push into a world rect at `depth` until it covers the frame `fill` times
 * over (fill 1 frames it, 3 flies through it). Position settles early, zoom accelerates into the object: the
 * next scene starts inside it (match its first camera to the object's last pose). k: 0..1 progress.
 */
export function zoomThrough(k: number, from: Cam, rect: { x: number; y: number; w: number; h: number; depth?: number }, fill = 3): Cam {
  const d = rect.depth ?? 1, to = frameRect(rect.x, rect.y, rect.w, rect.h, { depth: d, pad: 0 });
  to.zoom *= Math.pow(fill, d);
  const kp = smootherstep(0, 0.75, k), kz = ease.inOutCubic(k) * 0.35 + ease.inCubic(k) * 0.65;
  const pos = camLerp(from, to, kp), z = camLerp(from, to, kz);
  return { x: pos.x, y: pos.y, zoom: z.zoom, rot: pos.rot };
}

interface Pace {
  launch?: number;
  brake?: number;
}

// Integrate a smoothstep velocity. Work back from the end for
// braking so even long trips land on the original coordinate.
function run(start: number, end: number, length: number, o: Pace) {
  const dur = Math.max(0, end - start);
  const a = Math.max(0, o.launch ?? dur * 0.18),
    b = Math.max(0, o.brake ?? dur * 0.26);
  const k = a + b > dur ? dur / (a + b) : 1;
  const up = a * k,
    down = b * k;
  const cruise = dur > 0 ? length / (dur - (up + down) / 2) : 0;
  const ramp = (x: number, d: number) => x * (x / d) ** 2 * (1 - (0.5 * x) / d);
  const distance = (t: number) => {
    if (t < start) return 0;
    if (t >= end) return length;
    const a = t - start,
      b = end - t;
    if (a < up) return cruise * ramp(a, up);
    if (b < down) return length - cruise * ramp(b, down);
    return cruise * (a - up / 2);
  };
  return { up, down, cruise, distance };
}

/** One clock for a straight move on either stage. Seconds to reach
 * cruising speed and to brake, scaled together to fit the trip.
 * Build once and sample at any time for the fraction travelled. */
export function travel(start: number, end: number, o: Pace = {}) {
  if (!(end > start) || !Number.isFinite(end - start)) throw Error('Give the move positive duration');
  if (!Number.isFinite(o.launch ?? 0) || !Number.isFinite(o.brake ?? 0))
    throw Error('Use finite acceleration and braking times');
  return run(start, end, 1, o).distance;
}

/** Fit an action in seconds to words, beats or a new shot length.
 * Each pair is [scene time, time in the original action]. Repeating an
 * action time makes a hold. Keep ambient movement on scene time.
 * Compile once. Sampling out of order works without allocating. */
export function retime(marks: readonly (readonly [number, number])[], ends: 'rest' | 'free' = 'rest') {
  const n = marks.length;
  if (n < 2) throw Error('Give at least two timing marks');
  const xs = new Float64Array(n), ys = new Float64Array(n), speed = new Float64Array(n);
  let last = 0;
  for (let i = 0; i < n; i++) {
    const [x, y] = marks[i]!;
    if (!Number.isFinite(x) || !Number.isFinite(y)) throw Error('Use finite timing marks');
    xs[i] = x;
    ys[i] = y;
    if (!i) continue;
    const h = x - xs[i - 1]!, d = y - ys[i - 1]!;
    const v = d / h;
    if (!(h > 0 && d >= 0 && Number.isFinite(h + d) && Number.isFinite(v)))
      throw Error('Increase scene time at each mark and keep action time moving forward or holding');
    // Use a harmonic mean where the two rates meet. The first two
    // control points on a quintic move 1/5 and 2/5 of the tangent.
    // Limit each to half the segment so the controls stay ordered.
    if (i > 1 && last && v) {
      const low = Math.min(last, v);
      speed[i - 1] = low * Math.min(1.25, 2 / (1 + low / Math.max(last, v)));
    }
    if (ends === 'free' && i === 1) speed[0] = v;
    last = v;
  }
  if (ends === 'free') speed[n - 1] = last;
  return (t: number) => {
    if (t <= xs[0]!) return ys[0]!;
    if (t >= xs[n - 1]!) return ys[n - 1]!;
    let i = 0, j = n - 1;
    while (j - i > 1) {
      const k = (i + j) >> 1;
      if (t < xs[k]!) j = k;
      else i = k;
    }
    const a = ys[i]!, b = ys[j]!;
    if (a === b || t === xs[i]!) return a;
    // Match time and speed with zero acceleration at both ends,
    // including when one end is a stop on a fingertip contact.
    const h = xs[j]! - xs[i]!, u = (t - xs[i]!) / h, v = 1 - u;
    const lift = speed[i]! * v * v * (1 + 3 * u) - speed[j]! * u * u * (1 + 3 * v);
    // Evaluate the small side of the curve near a hold. An exact
    // comparison with a mark can open or close the fingers.
    const base = u < .5 ? lerp(a, b, smootherstep(0, 1, u)) : lerp(b, a, smootherstep(0, 1, v));
    return clamp(base + h * u * v * lift, a, b);
  };
}

type Framing = Cam | ((t: number) => Cam);

/** A series of reframings on Stage. A shot can keep moving through
 * the handoff, for instance following an actor who is walking.
 * Times and ramps in seconds. The pan cruises at a constant screen
 * speed on the chosen plane even while the lens and dolly move. */
export function cameraTrack(
  first: Framing,
  moves: readonly (Pace & {
    start: number;
    end: number;
    to: Framing;
    depth?: number;
  })[]
) {
  const sample = (f: Framing, t: number) => {
    const c = typeof f === 'function' ? f(t) : f;
    if (!(c.zoom > 0 && (c.back ?? 0) > -1 && Number.isFinite(c.x + c.y + c.zoom + c.rot + (c.back ?? 0))))
      throw Error('Give the camera a valid framing with positive zoom');
    return c;
  };
  const steps = moves.map(({ start, end, to, depth = 1, launch, brake }, i) => {
    if (i && start < moves[i - 1]!.end) throw Error('Camera moves overlap');
    if (!(depth >= 0.02 && Number.isFinite(depth))) throw Error('Give the camera a finite plane in front of it');
    const span = end - start;
    const at = travel(start, end, { launch: launch ?? 0.24 * span, brake: brake ?? 0.41 * span });
    return { start, end, to, depth, at };
  });
  return (t: number): Cam => {
    let from = first;
    for (const step of steps) {
      if (t <= step.start) break;
      if (t >= step.end) {
        from = step.to;
        continue;
      }
      const a = sample(from, t),
        b = sample(step.to, t),
        d = step.depth;
      const start = 1 + (a.back ?? 0),
        end = 1 + (b.back ?? 0);
      if (Math.min(start, end) <= 1 - d) throw Error('Keep the subject plane in front of the camera');
      const u = step.at(t),
        view = camLerp(a, b, u);
      // Translate less while zoomed in. The scale at depth d is
      // zoom^(1/d) * d/(d+back). Integrate its reciprocal as zoom
      // and (1+back) change in log space, then normalise to the trip.
      const q = Math.log(a.zoom / b.zoom) / d,
        r = q + Math.log(end / start);
      const k = ((d - 1) * integral(q, u) + start * integral(r, u)) / ((d - 1) * integral(q, 1) + start * integral(r, 1));
      if (!Number.isFinite(k)) throw Error('Excessive zoom for this plane');
      view.x = lerp(a.x, b.x, k);
      view.y = lerp(a.y, b.y, k);
      return view;
    }
    return { ...sample(from, t) };
  };
}
const integral = (q: number, v: number) => (q === 0 ? v : Math.expm1(q * v) / q);

/** A trip at constant cruising speed with separately timed acceleration
 * and braking, both in seconds. A brake of zero carries speed to a hit.
 * Each part can sample the same trip at its own time, even during a seek. */
export class Flight {
  private readonly up: number;
  private readonly down: number;
  private readonly look: number;
  readonly cruise: number;
  /** Moving sockets in the path's coordinates. The flight follows
   * each outside the trip and inherits its motion at the join. */
  readonly from?: (time: number) => V2;
  readonly to?: (time: number) => V2;

  constructor(
    readonly path: Path,
    readonly start: number,
    readonly end: number,
    o: { launch?: number; brake?: number; sight?: number; from?: (time: number) => V2; to?: (time: number) => V2 } = {}
  ) {
    this.from = o.from;
    this.to = o.to;
    if (!path.pts.length && (this.from || this.to)) throw Error('A moving socket needs a path');
    const timing = run(start, end, path.len, o);
    this.up = timing.up;
    this.down = timing.down;
    this.cruise = timing.cruise;
    this.distance = timing.distance;
    this.look = Math.max(0.01, o.sight ?? Math.min(26, path.len * 0.05));
  }

  private readonly distance: (time: number) => number;

  // At release and capture the drawing can already be moving.
  // Follow the socket through the acceleration, removing its
  // displacement smoothly before the constant-speed stretch.
  private offset(t: number): V2 | undefined {
    if (this.from && t < this.start + this.up) {
      const k = t <= this.start ? 1 : 1 - smootherstep(0, this.up, t - this.start);
      const a = this.from(t),
        b = this.path.pts[0]!;
      return { x: (a.x - b.x) * k, y: (a.y - b.y) * k };
    }
    if (this.to && t > this.end - this.down) {
      const k = t >= this.end ? 1 : 1 - smootherstep(0, this.down, this.end - t);
      const a = this.to(t),
        b = this.path.pts[this.path.pts.length - 1]!;
      return { x: (a.x - b.x) * k, y: (a.y - b.y) * k };
    }
    return;
  }

  /** A position alone, for a mark or a camera target. */
  point(t: number) {
    const p = this.path.at(this.distance(t));
    const d = this.offset(t);
    return { x: p.x + (d?.x ?? 0), y: p.y + (d?.y ?? 0) };
  }

  /** Position, heading over a short stretch of track, speed in px/s and
   * fraction travelled. Angle turns smoothly past the polyline's vertices. */
  at(t: number) {
    const s = this.distance(t),
      p = this.path.at(s);
    const a = this.path.at(s - this.look),
      b = this.path.at(s + this.look);
    let angle = a.x === b.x && a.y === b.y ? p.angle : Math.atan2(b.y - a.y, b.x - a.x);
    let speed =
      t < this.start || t >= this.end
        ? 0
        : this.cruise *
          (this.up ? smoothstep(0, this.up, t - this.start) : 1) *
          (this.down ? smoothstep(0, this.down, this.end - t) : 1);
    const offset = this.offset(t);
    if (offset) {
      p.x += offset.x;
      p.y += offset.y;
      // Only the socket velocity needs two more samples. The path
      // still uses its smooth tangent and analytic speed.
      const h = 0.00025;
      const a = this.offset(t - h),
        b = this.offset(t + h);
      const vx = speed * Math.cos(angle) + ((b?.x ?? 0) - (a?.x ?? 0)) / (2 * h);
      const vy = speed * Math.sin(angle) + ((b?.y ?? 0) - (a?.y ?? 0)) / (2 * h);
      speed = Math.hypot(vx, vy);
      if (speed > 1e-5) angle = Math.atan2(vy, vx);
    }
    return { x: p.x, y: p.y, angle, speed, u: this.path.len ? s / this.path.len : 0 };
  }

  /** A tapered line through the actual past positions, tail to head. It
   * grows on departure and drains into the destination after the stop. */
  wake(t: number, seconds = 0.24, samples = 32) {
    const points: { x: number; y: number; w: number; a: number }[] = [];
    const a = Math.max(this.start, t - seconds),
      b = this.to ? t : Math.min(this.end, t);
    if (t >= this.end + seconds || b <= a || !this.path.len) return points;
    const n = Math.max(2, Math.ceil(samples));
    const drain = this.to ? 1 - smootherstep(this.end, this.end + seconds, t) : 1;
    for (let i = 0; i <= n; i++) {
      const time = lerp(a, b, i / n),
        k = clamp(1 - (t - time) / seconds) * drain;
      const p = this.path.at(this.distance(time)),
        d = this.offset(time);
      points.push({ x: p.x + (d?.x ?? 0), y: p.y + (d?.y ?? 0), w: k, a: k * k });
    }
    return points;
  }
}

/** Follow a moving point with a camera. Five weighted samples round
 * corners and let the camera continue after the point has stopped.
 * Negative lag leads the subject. With blur and lag at zero this places
 * the point exactly at anchor, even on a rolled dolly at another depth. */
export function follow(base: Cam, t: number, target: (time: number) => V2,
  o: { anchor?: V2; depth?: number; lag?: number; blur?: number; weight?: number } = {}): Cam {
  const d = Math.max(.02, o.depth ?? 1), w = clamp(o.weight ?? 1);
  if (!w || d === Infinity) return base;
  const centre = t - (o.lag ?? .065), step = Math.max(0, o.blur ?? .16) / 2;
  const p = target(centre);
  let x = p.x, y = p.y;
  if (step) {
    for (const i of [-2, -1, 1, 2]) {
      const q = target(centre + i * step), a = Math.abs(i) === 1 ? .25 : .0625;
      x += (q.x - p.x) * a;
      y += (q.y - p.y) * a;
    }
  }
  const cx = W / 2, cy = H / 2, rx = (o.anchor?.x ?? cx) - cx, ry = (o.anchor?.y ?? cy) - cy;
  const r = Math.cos(base.rot), s = Math.sin(base.rot);
  const scale = Math.pow(base.zoom, 1 / d) * d / Math.max(1e-3, d + (base.back ?? 0));
  return {
    ...base,
    x: lerp(base.x, cx + d * (x - cx - (rx * r + ry * s) / scale), w),
    y: lerp(base.y, cy + d * (y - cy - (ry * r - rx * s) / scale), w),
  };
}

/** A cue that travels across a drawing. Without an angle it radiates
 * from the origin. With one (radians) a straight front passes the origin
 * at t0, so points behind it answer earlier. age drives any local action,
 * rise stays on, flash fades, and the crest follows the same clock. */
export function wave(t: number, t0: number, origin: V2, point: V2,
  o: { speed?: number; angle?: number; attack?: number; decay?: number } = {}) {
  const x = point.x - origin.x, y = point.y - origin.y, speed = Math.max(.001, o.speed ?? 1200);
  const d = o.angle === undefined ? Math.hypot(x, y) : x * Math.cos(o.angle) + y * Math.sin(o.angle);
  const at = t0 + d / speed, age = t - at, attack = Math.max(.001, o.attack ?? .12);
  const rise = smootherstep(0, attack, age);
  const flash = rise * (1 - smootherstep(attack, attack + Math.max(.001, o.decay ?? .48), age));
  return { at, age, rise, flash, crest: (t - t0 - attack) * speed };
}
