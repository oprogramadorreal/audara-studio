import { smootherstep } from '../engine/util';
import type { Art, Pt } from './art';
import type { SpriteOpts } from './stage';

export const SPRITE_ROWS = 16;

/** A part of a painting that turns by itself about a point, like the curl of a tail (Art.curl, and Stage.sprite's `curl`
 * for how far). In art units from its anchor. The turn grows from nothing at the first of `across` to all of it at the
 * second, and runs out again between the two of `down`, so the paint bends as one soft form. */
export interface Curl {
  at: Pt;
  across: Pt;
  down: Pt;
}
/** Where a point of the painting is once its curl has turned by `turn` radians. */
export function curled(k: Curl, [x, y]: Pt, turn: number): Pt {
  const w = smootherstep(k.across[0], k.across[1], x) * (1 - smootherstep(k.down[0], k.down[1], y));
  if (!w || !turn) return [x, y];
  const c = Math.cos(turn * w), s = Math.sin(turn * w), dx = x - k.at[0], dy = y - k.at[1];
  return [k.at[0] + c * dx - s * dy, k.at[1] + s * dx + c * dy];
}
// The other way round, for the shader: which paint has come to this pixel? It kept its distance from the point, so only
// the angle is to be found, and three steps of Newton's method find it to a thousandth of a unit. `turned` is what a
// small step on the picture is in the paint there, for the taps toward a light.
export const CURL_GLSL = /* glsl */ `
uniform vec2 curlBox; uniform vec4 curlSpan; uniform vec4 curlRamp; uniform vec3 curlAt;
vec2 uncurl(vec2 uv, out mat2 turned) {
  vec2 d = (uv - curlBox) * curlSpan.xy + curlSpan.zw - curlAt.xy, v, grow;
  float turn = 0.0, c, s, k;
  for (int i = 0; i < 4; i++) {
    c = cos(turn); s = sin(turn);
    v = vec2(c * d.x + s * d.y, c * d.y - s * d.x);
    vec2 u = clamp((curlAt.xy + v - curlRamp.xy) * curlRamp.zw, 0.0, 1.0), on = u * u * u * (u * (u * 6.0 - 15.0) + 10.0);
    grow = curlAt.z * vec2(1.0 - on.y, -on.x) * 30.0 * u * u * (1.0 - u) * (1.0 - u) * curlRamp.zw;
    k = 1.0 - grow.x * v.y + grow.y * v.x;
    if (i < 3) turn -= (turn - curlAt.z * on.x * (1.0 - on.y)) / k;
  }
  turned = mat2(c, -s, s, c) + outerProduct(vec2(v.y, -v.x), vec2(grow.x * c - grow.y * s, grow.x * s + grow.y * c) / k);
  turned[0].y *= curlSpan.x / curlSpan.y;
  turned[1].x *= curlSpan.y / curlSpan.x;
  return curlBox + (curlAt.xy + v - curlSpan.zw) / curlSpan.xy;
}`;
export const curlUniforms = () => ({
  curlBox: { value: new Float32Array(2) }, curlSpan: { value: new Float32Array(4) }, curlRamp: { value: new Float32Array(4) }, curlAt: { value: new Float32Array(3) },
});
/** Set them for one painting. Without one nothing turns. */
export function setCurl(u: Record<string, { value: Float32Array }>, a?: Art, turn = 0) {
  const k = a?.curl;
  u.curlAt!.value[2] = k ? turn : 0;
  if (!a || !k || !turn) return;
  const w = a.w + 2 * a.pad, h = a.h + 2 * a.pad;
  u.curlAt!.value.set(k.at);
  u.curlBox!.value.set([a.u0, a.v0]);
  u.curlSpan!.value.set([w / (a.u1 - a.u0), h / (a.v1 - a.v0), -a.ax * a.w - a.pad, -a.ay * a.h - a.pad]);
  u.curlRamp!.value.set([k.across[0], k.down[0], 1 / (k.across[1] - k.across[0]), 1 / (k.down[1] - k.down[0])]);
}

/** Where a point of a Stage.sprite lands, in the space of (x,y).
 * Measure offsets from the chosen anchor, before scale and mirror.
 * Pass the same options to both calls. Use an uncropped sprite.
 * One mapping per pose can take every vertex of an outline. */
export function spriteSpace(
  art: Pick<Art, 'w' | 'h' | 'pad' | 'ax' | 'ay'>,
  x: number,
  y: number,
  opts: Pick<SpriteOpts, 'scale' | 'sx' | 'sy' | 'rot' | 'anchor' | 'bend' | 'bendFrom'> = {}
) {
  const scale = opts.scale ?? 1,
    sx = (opts.sx ?? 1) * scale,
    sy = (opts.sy ?? 1) * scale;
  const rot = opts.rot ?? 0,
    c = Math.cos(rot),
    s = Math.sin(rot);
  const place = (u: number, v: number): Pt => [x + c * u - s * v, y + s * u + c * v];
  if (!opts.bend || !sx || !sy) return { point: ([u, v]: Pt) => place(u * sx, v * sy) };

  // Match the vertex shader and the diagonal of each strip in stage-gl.
  // The interior of a triangle travels on its chord, even at the pivot.
  const { w, h, pad } = art;
  const [ax, ay] = opts.anchor ?? [art.ax, art.ay];
  const x0 = -ax * w - pad,
    y0 = -ay * h - pad,
    width = w + 2 * pad,
    height = h + 2 * pad;
  const from = opts.bendFrom ?? ay,
    sign = from >= 0.5 ? -1 : 1;
  const pivot = (from - ay) * h,
    span = Math.max(from, 1 - from) * h + pad;
  const turn = (opts.bend * Math.sign(sx * sy)) / span;
  const rows = new Float64Array(4 * (SPRITE_ROWS + 1));
  for (let r = 0; r <= SPRITE_ROWS; r++) {
    const Y = y0 + (height * r) / SPRITE_ROWS;
    const arc = Math.max(0, (Y - pivot) * sign),
      a = turn * arc;
    const sn = Math.sin(a),
      cs = Math.cos(a);
    const u = -Math.sign(sx) * sign * arc * Math.abs(sy) * (Math.abs(a) < 0.001 ? 0.5 * a : (1 - cs) / a);
    const v = sy * (arc === 0 ? Y : pivot + sign * arc * (Math.abs(a) < 0.001 ? 1 - (a * a) / 6 : sn / a));
    const tilt = Math.sign(sy) * Math.abs(sx) * sn;
    const i = r * 4;
    rows[i] = u + x0 * sx * cs;
    rows[i + 1] = v + x0 * tilt;
    rows[i + 2] = u + (x0 + width) * sx * cs;
    rows[i + 3] = v + (x0 + width) * tilt;
  }
  const point = ([X, Y]: Pt): Pt => {
    const u = (X - x0) / width,
      q = ((Y - y0) / height) * SPRITE_ROWS;
    const r = Math.max(0, Math.min(SPRITE_ROWS - 1, Math.floor(q))),
      v = q - r;
    const i = r * 4,
      j = i + (u >= v ? 2 : 4);
    const l = 1 - Math.max(u, v),
      m = Math.abs(u - v),
      n = Math.min(u, v);
    return place(l * rows[i]! + m * rows[j]! + n * rows[i + 6]!, l * rows[i + 1]! + m * rows[j + 1]! + n * rows[i + 7]!);
  };
  // Even straight edges turn as they cross the rows and diagonals.
  // Split the closing edge too. The regular grid leaves just two
  // sets of parallel lines at integer q and q-u.
  const outline = (points: readonly Pt[]) => {
    const path: Pt[] = [],
      cuts: number[] = [];
    const cross = (a: number, b: number) => {
      const hi = Math.min(SPRITE_ROWS, Math.max(a, b));
      for (let n = Math.max(-1, Math.floor(Math.min(a, b)) + 1); n < hi; n++) cuts.push((n - a) / (b - a));
    };
    let [x, y] = points[points.length - 1]!;
    let u = (x - x0) / width,
      q = ((y - y0) / height) * SPRITE_ROWS;
    for (const p of points) {
      const [X, Y] = p,
        U = (X - x0) / width,
        Q = ((Y - y0) / height) * SPRITE_ROWS;
      cuts.length = 0;
      cross(q, Q);
      cross(q - u, Q - U);
      if (cuts.length > 1) cuts.sort((a, b) => a - b);
      for (const t of cuts) path.push(point([x + (X - x) * t, y + (Y - y) * t]));
      path.push(point(p));
      x = X;
      y = Y;
      u = U;
      q = Q;
    }
    return path;
  };
  return { point, outline };
}
