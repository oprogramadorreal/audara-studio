// What moves in a setting by itself: grass, crowns and boughs in the wind, the sun's path on the water.
// A painting says how it gives (`flex`, when it is baked). Stage.stir and DepthStage.stir say what time it is and which
// wind blows, and the shader moves the paint. Everything reads one wind, a plain function of time and place, so a flag,
// a mill or a tail can answer the gust that crosses the meadow.
import * as THREE from 'three';
import { clamp, lerp, smoothstep } from '../engine/util';
import { drift1 } from './motion';
import type { Art, Pt } from './art';

/** The push of the wind, −1..1: at a time (s) and a place across the setting (px on a Stage; x − z/2 on a DepthStage). */
export type Wind = (t: number, x: number) => number;
export interface BreezeOptions {
  /** 0 still air … 1 a fresh wind (default 0.6). */
  strength?: number;
  /** Which way it blows: 1 to the right (default), −1 to the left. */
  toward?: 1 | -1;
  /** Width of the view in the setting's own units: 1920 on a Stage (default), what the shot frames on a DepthStage.
   * Waves in the grass are about half of it apart. */
  span?: number;
  seed?: number;
  /** A gust of your own, −1..1 in time and place. It comes on top of the breeze. */
  gust?: Wind;
}
/** A breeze: gusts that cross the setting one after another and swing what they pass, never on a regular beat. */
export function breeze({ strength = 0.6, toward = 1, span = 1920, seed = 7, gust }: BreezeOptions = {}): Wind {
  if (!(span > 0 && strength >= 0 && Number.isFinite(span + strength))) throw Error('Give the breeze a positive span and strength');
  const a = 6.283 * ((seed * 0.618) % 1), b = 6.283 * ((seed * 0.367) % 1);
  // (asked for a whole row of places at one time: what is the same for all of them is worked out once)
  let at = NaN, slow = 0;
  return (t, x) => {
    if (t !== at) { at = t; slow = 0.9 * drift1(t / 4.7, seed + 5); }
    const u = (x * toward) / span;
    const swell = smoothstep(-0.55, 0.85, drift1(t / 3.4 - u / 1.7, seed));
    const roll = 0.64 * Math.sin(2.1 * t - 10.4 * u + a + slow) + 0.36 * Math.sin(3.6 * t - 19.7 * u + b);
    const push = 0.7 * strength * (0.5 * lerp(0.2, 1, swell) + lerp(0.36, 1, swell) * roll);
    return clamp(toward * push + (gust ? gust(t, x) : 0), -1, 1);
  };
}

/** How a painting gives in the wind. In art units from the painter's origin. */
export interface Flex {
  /** The line that stays put and the one that travels most: for grass [0, its roots] and [0, the tops]. For a bough, the
   * trunk and the far twigs. The paint moves across that direction. */
  root: Pt; tip: Pt;
  /** How far the tips travel in a full gust. Default 0.07 of the way from root to tip: a shrub or a crown. Up to twice
   * that for single stems and tall grass, a hundredth for a bough or a pine. */
  sway?: number;
  /** The leaves' own small movement, as a share of `sway` (default 0.12), and their size (default 60). */
  flutter?: number; leaf?: number;
}
const swayOf = (f: Flex) => f.sway ?? 0.07 * Math.hypot(f.tip[0] - f.root[0], f.tip[1] - f.root[1]);
/** Room beside a painting for what the wind moves out of its rectangle. */
export const flexPad = (f: Flex | undefined) => (f ? Math.ceil(Math.abs(swayOf(f)) * (1.1 + (f.flutter ?? 0.12))) + 2 : 0);

// The tips answer a gust this much later than the stems (s).
const LAG = 0.16;
/** The wind at evenly spaced places from `from` to `to`: now, and a moment ago for the tips. */
function sample(out: Float32Array, wind: Wind, t: number, from: number, to: number) {
  const n = out.length / 2 - 1;
  for (const [k, at] of [[0, t], [1, t - LAG]] as const) for (let i = 0; i <= n; i++) out[2 * i + k] = wind(at, lerp(from, to, i / n));
}

/** The sun's path on the water: a painter returns it as `data.path`, in art units from its origin. */
export interface SunPath {
  /** Where it starts on the horizon, half its width there and how far it reaches toward us. */
  x: number; y: number; r: number; h: number;
}

// `p`: the wind on this blade, now and a moment ago. `h`: 0 at the root … 1 at the tip. `leaf`: the place on the leaves'
// own small waves (radians). Returns how far the paint has moved, as a share of the tips' travel.
// glitter: rows of light slide past one another and open and close. They get taller toward us, like the painted ones, and
// the movement fades out beside the path, so the islands next to it stay still. `q`: across in half widths, 0..1 down.
const MOVES = /* glsl */ `
float stirred(vec2 p, float h, vec2 leaf, float flutter, float time) {
  h = clamp(h, 0.0, 1.0);
  float blow = mix(p.x, p.y, h);
  float flick = 0.6 * sin(leaf.x + 0.7 * sin(leaf.y * 0.8) - time * 5.3) + 0.4 * sin(leaf.y * 1.7 - leaf.x * 0.6 + time * 7.1);
  return blow * h * sqrt(h) + flutter * flick * h * (0.3 + 0.7 * abs(blow));
}
vec2 glitter(vec2 q, float time) {
  if (q.y <= 0.0 || q.y >= 1.0) return vec2(0.0);
  float x = abs(q.x), wide = 0.75 + 0.3 * q.y;
  float on = (1.0 - smoothstep(wide, wide * 1.6, x)) * smoothstep(0.0, 0.03, q.y) * (1.0 - smoothstep(0.86, 1.0, q.y));
  float row = 66.0 * pow(q.y, 0.62);
  float slide = 0.5 * sin(row * 1.9 + time * 1.7) + 0.32 * sin(row * 3.3 - time * 2.6 + 1.3) + 0.3 * sin(row * 0.71 + q.x * 0.8 + time * 1.1);
  float open = sin(row * 1.3 - q.x * 1.1 + time * 2.3) * 0.6 + sin(row * 2.7 + q.x * 0.7 - time * 3.1) * 0.4;
  return on * vec2(slide * (0.05 + 0.15 * q.y), open * (0.0014 + 0.005 * q.y));
}`;

// ---- one drawing, laid out in its padded region: 0..1 across and down ------------------------------------------------
interface Give { root: Pt; ramp: Pt; shift: Pt; leaf: Pt; flutter: number }
interface Moves { give: Give | null; path: readonly [number, number, number, number] | null }
const known = new WeakMap<Art, Moves>();
/** What the shader needs to move this painting. null for one that stays still. */
export function movesOf(a: Art): Moves | null {
  let m = known.get(a);
  if (!m) {
    const { pad, flex: f } = a, W = a.w + 2 * pad, H = a.h + 2 * pad, ox = a.ox ?? 0, oy = a.oy ?? 0;
    let give: Give | null = null;
    if (f) {
      const dx = f.tip[0] - f.root[0], dy = f.tip[1] - f.root[1], l2 = dx * dx + dy * dy, sway = swayOf(f);
      if (!(l2 > 0 && Number.isFinite(l2 + sway))) throw Error('Put the tips of a flex away from its root');
      // Up from the ground, "across" points right: the way the wind pushes.
      const l = Math.sqrt(l2), leaf = 6.283 / Math.max(4, f.leaf ?? 60);
      give = {
        root: [(f.root[0] + ox + pad) / W, (f.root[1] + oy + pad) / H], ramp: [(dx * W) / l2, (dy * H) / l2],
        shift: [(-dy / l) * (sway / W), (dx / l) * (sway / H)], leaf: [leaf * W, leaf * H], flutter: f.flutter ?? 0.12,
      };
    }
    const p = a.data?.path as SunPath | undefined;
    m = { give, path: p && p.r > 0 && p.h > 0 ? [(p.x + ox + pad) / W, (p.y + oy + pad) / H, p.r / W, p.h / H] : null };
    known.set(a, m);
  }
  return m.give || m.path ? m : null;
}

// ---- on a Stage: one stirred drawing is one batch, so uniforms carry its movement -------------------------------------
const GUSTS = 32;
export const SPRITE_STIR = /* glsl */ `
uniform vec2 push[${GUSTS + 1}];
uniform vec4 stirBox; uniform vec4 stirRoot; uniform vec4 stirMove; uniform vec4 stirPath; uniform vec3 stirNow;
${MOVES}
vec2 stir(vec2 uv) {
  // Exactly as given: a trip through the box of whatever this batch
  // moved last would round it another way after a seek.
  if (stirNow.x == 0.0 && stirPath.z == 0.0) return uv;
  vec2 r = (uv - stirBox.xy) / stirBox.zw;
  if (stirNow.x > 0.0) {
    float s = clamp(r.x, 0.0, 1.0) * ${GUSTS}.0;
    int i = int(min(floor(s), ${GUSTS - 1}.0));
    r -= stirMove.xy * stirred(mix(push[i], push[i + 1], s - float(i)), dot(r - stirRoot.xy, stirRoot.zw), r * stirMove.zw, stirNow.y, stirNow.z);
  }
  if (stirPath.z > 0.0) r += glitter((r - stirPath.xy) / stirPath.zw, stirNow.z) * stirPath.zw;
  return stirBox.xy + r * stirBox.zw;
}`;
export const stirUniforms = () => ({
  push: { value: new Float32Array(2 * (GUSTS + 1)) },
  stirBox: { value: new THREE.Vector4(0, 0, 1, 1) }, stirRoot: { value: new THREE.Vector4() }, stirMove: { value: new THREE.Vector4() },
  stirPath: { value: new THREE.Vector4() }, stirNow: { value: new THREE.Vector3() },
});
/** Set them for one drawing whose padded region runs from `from` to `to` across the setting. mx, my: −1 for a mirrored side. */
export function setStir(u: Record<string, THREE.IUniform>, a: Art, m: Moves, wind: Wind, t: number, from: number, to: number, mx: number, my: number) {
  const g = m.give, p = m.path;
  if (g) {
    sample(u.push!.value as Float32Array, wind, t, from, to);
    u.stirRoot!.value.set(g.root[0], g.root[1], g.ramp[0], g.ramp[1]);
    u.stirMove!.value.set(g.shift[0] * mx, g.shift[1] * my, g.leaf[0], g.leaf[1]);
  }
  if (p) u.stirPath!.value.set(p[0], p[1], p[2], p[3]);
  else u.stirPath!.value.set(0, 0, 0, 0);
  u.stirBox!.value.set(a.u0, a.v0, a.u1 - a.u0, a.v1 - a.v0);
  u.stirNow!.value.set(g ? 1 : 0, g?.flutter ?? 0, t);
}

// ---- on a DepthStage: many drawings share a material, so the mesh carries its movement and one strip the wind ---------
const FIELD = 256, REACH = 96;
/** The wind over the ground of one DepthStage, and the time. Shared by all of its paper. */
export class Field {
  private data = new Float32Array(2 * FIELD);
  private strip?: THREE.DataTexture;
  readonly uniforms = { windStrip: { value: null as THREE.DataTexture | null }, windAt: { value: new THREE.Vector4(0, 0, 0, 0) } };
  set(t: number, wind: Wind, middle: number) {
    if (!this.strip) {
      this.strip = this.uniforms.windStrip.value = new THREE.DataTexture(this.data, FIELD, 1, THREE.RGFormat, THREE.FloatType);
    }
    // Keep the samples on the same places as the camera moves.
    const step = REACH / (FIELD - 1), from = Math.round((middle - REACH / 2) / step) * step;
    sample(this.data, wind, t, from, from + REACH);
    this.strip.needsUpdate = true;
    this.uniforms.windAt.value.set(from, 1 / step, t, 1);
  }
  still() { this.uniforms.windAt.value.w = 0; }
  dispose() { this.strip?.dispose(); }
}
/** Give a mesh the movement of its painting. Meshes with none need no attributes: theirs read as zero. */
export function stirMesh(g: THREE.BufferGeometry, a: Art) {
  const uv = g.getAttribute('uv'), n = uv.count, m = movesOf(a), du = a.u1 - a.u0, dv = a.v1 - a.v0;
  const blade = new Float32Array(4 * n), move = new Float32Array(4 * n), path = new Float32Array(4 * n), room = new Float32Array(4 * n);
  if (m)
    for (let i = 0; i < n; i++) {
      const x = (uv.getX(i) - a.u0) / du, y = (uv.getY(i) - a.v0) / dv, { give: s, path: p } = m, j = 4 * i;
      if (s) {
        blade[j] = (x - s.root[0]) * s.ramp[0] + (y - s.root[1]) * s.ramp[1];
        blade[j + 1] = x * s.leaf[0]; blade[j + 2] = y * s.leaf[1]; blade[j + 3] = s.flutter;
        move[j] = s.shift[0] * du; move[j + 1] = s.shift[1] * dv;
      }
      if (p) { path[j] = (x - p[0]) / p[2]; path[j + 1] = (y - p[1]) / p[3]; path[j + 2] = p[2] * du; path[j + 3] = p[3] * dv; }
    }
  // Moved paint is read from its own region, never from the drawing beside it in an atlas.
  if (m && !a.drift) for (let i = 0; i < n; i++) room.set([a.u0, a.v0, a.u1, a.v1], 4 * i);
  // A repeating sheet passes by reading further along (Art.drift).
  if (a.drift) for (let i = 0; i < n; i++) move[4 * i + 2] = (a.drift / a.w) * du;
  g.setAttribute('stirBlade', new THREE.BufferAttribute(blade, 4));
  g.setAttribute('stirMove', new THREE.BufferAttribute(move, 4));
  g.setAttribute('stirPath', new THREE.BufferAttribute(path, 4));
  g.setAttribute('stirRoom', new THREE.BufferAttribute(room, 4));
}
export const PAPER_STIR = {
  vertexHead: /* glsl */ `
attribute vec4 stirBlade; attribute vec4 stirMove; attribute vec4 stirPath; attribute vec4 stirRoom;
varying vec4 vStirBlade; varying vec3 vStirMove; varying vec4 vStirPath; varying vec4 vStirRoom; varying float vStirPlace;
`,
  vertex: /* glsl */ `
  {
    vec4 spot = vec4(transformed, 1.0); vec4 along = vec4(1.0, 0.0, 0.0, 0.0);
    #ifdef USE_BATCHING
      spot = batchingMatrix * spot; along = batchingMatrix * along;
    #endif
    #ifdef USE_INSTANCING
      spot = instanceMatrix * spot; along = instanceMatrix * along;
    #endif
    spot = modelMatrix * spot; along = modelMatrix * along;
    vStirPlace = spot.x - 0.5 * spot.z;
    vStirBlade = stirBlade; vStirPath = stirPath; vStirRoom = stirRoom;
    // A mirrored drawing still leans the way the wind blows.
    vStirMove = vec3(along.x < 0.0 ? -stirMove.xy : stirMove.xy, stirMove.z);
  }
`,
  fragmentHead: /* glsl */ `
uniform sampler2D windStrip; uniform vec4 windAt;
varying vec4 vStirBlade; varying vec3 vStirMove; varying vec4 vStirPath; varying vec4 vStirRoom; varying float vStirPlace;
${MOVES}
vec2 stir(vec2 uv) {
  if (windAt.w == 0.0) return uv;
  if (vStirMove.x != 0.0 || vStirMove.y != 0.0) {
    float s = clamp((vStirPlace - windAt.x) * windAt.y, 0.0, ${FIELD - 1}.0);
    int i = int(min(floor(s), ${FIELD - 2}.0));
    vec2 p = mix(texelFetch(windStrip, ivec2(i, 0), 0).xy, texelFetch(windStrip, ivec2(i + 1, 0), 0).xy, s - float(i));
    uv -= vStirMove.xy * stirred(p, vStirBlade.x, vStirBlade.yz, vStirBlade.w, windAt.z);
  }
  if (vStirPath.z > 0.0) uv += glitter(vStirPath.xy, windAt.z) * vStirPath.zw;
  uv.x -= fract(vStirMove.z * windAt.z);
  // (meshes without the attribute read 0, 0, 0, 1)
  return vStirRoom.z > 0.0 ? clamp(uv, vStirRoom.xy, vStirRoom.zw) : uv;
}
`,
};
