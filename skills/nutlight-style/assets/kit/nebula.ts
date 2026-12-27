// Glowing gas for a sky, painted once by the GPU (part of the Nutlight kit: scenes call Stage.nebula).
import * as THREE from 'three';
import { makeRT } from '../engine/gl';
import { hash } from '../engine/util';
import type { Path } from './motion';
import { lin, mixc, type Col, type RGB } from './color';
import { QuadPass } from './stage-gl';

/** One bank of gas along a path. */
export interface NebulaBand {
  path: Path;
  /** the radius of its main mass (its wisps reach about twice as far) */
  width: number;
  /** its colour in the thin outer folds, in its body and along the lit edges, and at its hot heart */
  base: Col;
  lit: Col;
  accent: Col;
  seed?: number;
  /** 0..1 */
  alpha?: number;
}
const KNOTS = 20;
let pass: QuadPass | undefined;
const gas = () => pass ??= new QuadPass(/* glsl */ `
  in vec2 vPx; in vec2 vQ;
  uniform vec4 knot[${KNOTS}]; uniform vec3 tone[6]; uniform vec2 sun, size; uniform float seed, alpha, px, w0; uniform int one;
  out vec4 fragColor;
  // Noises are asked for in a list and answered in one loop: the compiler takes its time over every place that calls for one.
  vec2 ask[12]; float got[12];
  void answer(int n) { for (int i = 0; i < n * one; i++) got[i] = snoise(ask[i]); }
  void askFour(int i, vec2 p) { for (int k = 0; k < 4; k++) { ask[i + k] = p; p = rot2(0.6) * p * 1.97 + 11.7; } }
  float four(int i) { return 0.5 * got[i] + 0.21 * got[i + 1] + 0.088 * got[i + 2] + 0.037 * got[i + 3]; }
  // How deep inside fold k a place (x along the path, y across, both in widths) is: 0 on its edge.
  void askFold(int i, float k, vec2 at, vec2 bend) {
    float n = seed + 7.3 * k;
    ask[i] = vec2(at.x * 0.3 + n, 3.1); ask[i + 1] = vec2(at.x * 0.36 + n * 1.7, 9.4);
    askFour(i + 2, vec2(at.x * 0.55 + n * 2.1, at.y * 0.95) + 0.55 * bend);
  }
  float fold(int i, float k, vec2 at, vec2 bend, float taper) {
    float mid = 0.4 * got[i] + (mod(k, 2.0) - 0.5) * 0.5, thick = (0.7 - 0.12 * k) * (0.7 + 0.5 * got[i + 1]) * taper;
    // (torn less the farther out it is, or the outermost edge breaks up into drops)
    float torn = 0.46 * taper * (1.0 - 0.7 * smoothstep(0.5, 1.3, abs(at.y)));
    return thick - abs(at.y - mid + 0.34 * bend.y) + torn * four(i + 2);
  }
  void main() {
    vec2 p = vec2(vPx.x, size.y - vPx.y);
    // The place on the path beside this one: its direction, how far along (in widths), how far off to a side. The nearest
    // count most and the rest a little: taking the nearest alone tears the gas where a bend has two of them.
    vec2 way = vec2(0.0), at = vec2(0.0);
    float taper = 0.0, all = 0.0, best = 1e9;
    for (int i = 0; i < ${KNOTS - 1} * one; i++) {
      vec2 a = knot[i].xy, b = knot[i + 1].xy - a, q = p - a;
      float h = sat(dot(q, b) / dot(b, b)), d = length(q - b * h) / w0, w = exp(-7.0 * d) + 1e-12;
      best = min(best, d);
      all += w; way += w * b; taper += w * mix(knot[i].w, knot[i + 1].w, h);
      at += w * vec2(mix(knot[i].z, knot[i + 1].z, h), (b.x * q.y - b.y * q.x) / length(b) / w0);
    }
    taper /= all;
    float ends = smoothstep(0.02, 0.5, taper); // (it thins out toward both ends of the path)
    if (best > 2.6 || ends <= 0.0) discard;
    way = normalize(way); at /= all;
    // every fold is bent by the same slow turbulence
    vec2 g = 0.5 * p / w0 + seed, toSun = 0.05 * vec2(dot(sun, way), dot(sun, vec2(-way.y, way.x)));
    askFour(0, g); askFour(4, g + 31.0); answer(8);
    vec2 bend = vec2(four(0), four(4));
    vec4 sum = vec4(tone[0], 1.0) * sat(0.6 * exp(-at.y * at.y * 1.3) * taper * (0.8 + 0.5 * bend.x));
    for (int i = 0; i < 4 * one; i++) {
      float k = float(i);
      askFold(0, k, at, bend); askFold(6, k, at + toSun, bend); answer(12);
      float e = fold(0, k, at, bend, taper), rise = (e - fold(6, k, at + toSun, bend, taper)) / 0.05;
      // cut out clean where it faces the light, and dissolving on its other side
      float crisp = smoothstep(-0.1, 0.9, rise), a = smoothstep(0.0, mix(0.62, 3.0 * px / w0, crisp), e), brow = exp(-max(e, 0.0) * 4.2) * crisp;
      vec3 c = mix(tone[i], tone[i + 1], 0.2 + 0.8 * brow);
      a *= 0.32 + 0.6 * exp(-max(e, 0.0) * mix(0.9, 2.4, crisp));
      sum = vec4(c, 1.0) * a + sum * (1.0 - a);
    }
    fragColor = sum * (alpha * ends);
    fragColor.rgb += (hash12(gl_FragCoord.xy) - 0.5) / 255.0 * fragColor.a;
  }`, {
  knot: { value: Array.from({ length: KNOTS }, () => new THREE.Vector4()) }, tone: { value: Array.from({ length: 6 }, () => new THREE.Vector3()) },
  sun: { value: new THREE.Vector2(0, -1) }, size: { value: new THREE.Vector2() }, seed: { value: 0 }, alpha: { value: 1 }, px: { value: 1 }, w0: { value: 1 }, one: { value: 1 },
});

const encode = (x: number) => x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055;
/** A sheet of gas, and the paint that goes on it when it is first shown: its shader compiles meanwhile. (Stage.nebula) */
export function nebula(renderer: THREE.WebGLRenderer, w: number, h: number, density: number, sun: readonly [number, number, number?], bands: readonly NebulaBand[]) {
  for (const b of bands) if (!(b.width > 0 && b.path.len > 0)) throw Error('Give a bank of gas a path and a width');
  const rt = makeRT(w, h, { pxScale: density, type: THREE.UnsignedByteType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  rt.texture.anisotropy = 4;
  gas().compile(renderer);
  return { rt, paint: () => paint(renderer, rt, w, h, density, sun, bands) };
}
function paint(renderer: THREE.WebGLRenderer, rt: THREE.WebGLRenderTarget, w: number, h: number, density: number, sun: readonly [number, number, number?], bands: readonly NebulaBand[]) {
  const p = gas(), was = renderer.getRenderTarget(), color = renderer.getClearColor(new THREE.Color()), a = renderer.getClearAlpha();
  renderer.setRenderTarget(rt);
  renderer.setClearColor(0, 0);
  renderer.clear();
  for (const b of bands) {
    const u = p.u, knots = u.knot!.value as THREE.Vector4[], tones = u.tone!.value as THREE.Vector3[];
    for (let i = 0; i < KNOTS; i++) {
      const t = i / (KNOTS - 1), q = b.path.atU(t);
      knots[i]!.set(q.x + w / 2, q.y + h / 2, (t * b.path.len) / b.width, Math.sqrt(Math.max(0, Math.sin(Math.PI * t))));
    }
    const base = lin(b.base), lit = lin(b.lit), hot = lin(b.accent), deep = mixc(base, [0, 0, 0], 0.35) as RGB;
    [deep, base, mixc(base, lit, 0.55), lit, mixc(lit, hot, 0.5), hot].forEach((c, i) => tones[i]!.set(encode(c[0]!), encode(c[1]!), encode(c[2]!)));
    (u.sun!.value as THREE.Vector2).set(sun[0], sun[1]).normalize();
    (u.size!.value as THREE.Vector2).set(w, h);
    u.seed!.value = 40 * hash(b.seed ?? 1, 5); u.alpha!.value = b.alpha ?? 1; u.px!.value = 1 / density; u.w0!.value = b.width;
    p.place(w / 2, h / 2, [w / 2, 0], [0, h / 2]);
    p.render(renderer, rt);
  }
  renderer.setClearColor(color, a);
  renderer.setRenderTarget(was);
}
