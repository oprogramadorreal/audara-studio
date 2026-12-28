// The illustration kit's GPU layer (lead-owned, part of index.ts; scenes use the Stage, not this file).
// Three instanced batches and a few shader quads, all drawing premultiplied colour over a linear HDR target in
// call order (painter's algorithm):
//   SpriteBatch  textured quads from baked art (atlases): parallax-projected on the CPU, shaded on the GPU with
//                the act's rim light (an alpha test toward the light), haze, tint/gain, soft focus (mip bias),
//                silhouette mode, an optional circle clip
//   MarkBatch    procedural SDF shapes (ellipse, rounded rect / capsule, ring, glow, sparkle, triangle), flat or
//                lit (a terminator toward the act's shadow colour and a rim on the lit edge), any size, crisp at 4K
//   RibbonBatch  polylines as triangle strips: round caps, miter joins, AA or feathered (glows), dashes
//   QuadPass     one-off shaders on a quad: the sky, a planet, a filled polygon (morphable), the previous scene's
//                frame through a mask (transitions)
// Output alpha: a = coverage × (1 − add), so one batch mixes alpha-over (add 0) and pure light (add 1). A MarkBatch
// made with `lands` multiplies instead: light that lands on what is drawn already.
import * as THREE from 'three';
import { CURL_GLSL, curlUniforms, setCurl, SPRITE_ROWS } from './bend';
export { SPRITE_ROWS };
import { GLSL_COMMON } from '../engine/glsl/common';
import { W, H, rtScale } from '../engine/gl';
import type { Art } from './art';
import { SPRITE_STIR, stirUniforms } from './stir';

/** A sprite's haze as its instance carries it (one float): the haze (0..1), the share of the look's AIR_KEEPS a light
 * at the sprite's depth keeps (0..1, in hundredths), and in its sign whether the art is matte. */
export function hazePack(haze: number, keepShare: number, matte: boolean): number {
  const v = Math.min(1, Math.max(0, haze)) + 0.25 + 2 * Math.round(Math.min(1, Math.max(0, keepShare)) * 100);
  return matte ? -v : v;
}

function premultBlend(m: THREE.RawShaderMaterial) {
  m.side = THREE.DoubleSide; // quads are wound for y-down screen px: never cull them
  m.transparent = true;
  m.depthTest = false;
  m.depthWrite = false;
  m.blending = THREE.CustomBlending;
  m.blendEquation = THREE.AddEquation;
  m.blendSrc = THREE.OneFactor;
  m.blendDst = THREE.OneMinusSrcAlphaFactor;
  m.blendSrcAlpha = THREE.OneFactor;
  m.blendDstAlpha = THREE.OneMinusSrcAlphaFactor;
}

/** Logical size of a target (the frame for the engine's targets). */
export function targetSize(rt: THREE.WebGLRenderTarget | null): [number, number] {
  const s = rtScale(rt);
  return rt ? [rt.width / s, rt.height / s] : [W, H];
}

// A batch's shader places everything it draws itself. Nothing reads a matrix, so three.js works none out.
const EYE = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
EYE.matrixWorldAutoUpdate = false;
function sceneOf(geo: THREE.BufferGeometry, mat: THREE.Material) {
  const scene = new THREE.Scene(), mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false; scene.matrixWorldAutoUpdate = false;
  scene.add(mesh);
  return scene;
}

const HEAD = /* glsl */ `precision highp float;\nprecision highp int;\n`;
const CLIP_GLSL = /* glsl */ `
float clipMask(vec2 px, vec4 c) {
  if (c.z == 0.0) return 1.0;
  float d = distance(px, c.xy) - abs(c.z);
  float f = max(c.w, 0.5);
  float m = 1.0 - smoothstep(-f, f, d);
  return c.z < 0.0 ? 1.0 - m : m;
}`;

// ------------------------------------------------------------------------------------------------------------
// Instanced batch base
// ------------------------------------------------------------------------------------------------------------
abstract class InstBatch {
  data: Float32Array;
  count = 0;
  protected buf: THREE.InstancedInterleavedBuffer;
  protected geo = new THREE.InstancedBufferGeometry();
  mat: THREE.RawShaderMaterial;
  protected scene: THREE.Scene;
  /** `rows`: the quad cut into this many strips along its height (1: the plain quad), for a batch whose vertex shader
   * bends it */
  constructor(public stride: number, public capacity: number, attrs: [string, number][], vert: string, frag: string, uniforms: Record<string, THREE.IUniform>, rows = 1) {
    this.data = new Float32Array(stride * capacity);
    this.buf = new THREE.InstancedInterleavedBuffer(this.data, stride, 1);
    this.buf.setUsage(THREE.DynamicDrawUsage);
    const pos: number[] = [], idx: number[] = [];
    for (let r = 0; r <= rows; r++) { const y = -1 + (2 * r) / rows; pos.push(-1, y, 0, 1, y, 0); }
    for (let r = 0; r < rows; r++) { const a = 2 * r; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); }
    // Also index the four corners, so a run without any bends can
    // draw a single quad per sprite from the same buffers.
    if (rows > 1) idx.push(0, 1, 2 * rows + 1, 0, 2 * rows + 1, 2 * rows);
    this.geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
    this.geo.setIndex(idx);
    let off = 0;
    for (const [name, size] of attrs) { this.geo.setAttribute(name, new THREE.InterleavedBufferAttribute(this.buf, size, off)); off += size; }
    if (off !== stride) throw new Error(`stage-gl.ts: stride ${stride} != attributes ${off}`);
    this.mat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: HEAD + vert, fragmentShader: HEAD + GLSL_COMMON + frag, uniforms });
    premultBlend(this.mat);
    this.scene = sceneOf(this.geo, this.mat);
  }
  get full() { return this.count >= this.capacity; }
  /** Move a short run into a larger buffer before either is drawn.
   * A bend in the first few instances changes the whole draw range. */
  take(small: InstBatch) {
    this.data.set(small.data.subarray(0, small.count * small.stride));
    this.geo.setDrawRange(small.geo.drawRange.start, small.geo.drawRange.count);
    this.count = small.count;
    small.count = 0;
  }
  /** Index of the next instance's first float. */
  next() { return this.count++ * this.stride; }
  /** Start compiling what it draws with, and don't wait for it. */
  compile(renderer: THREE.WebGLRenderer) { renderer.compile(this.scene, EYE); }
  flush(renderer: THREE.WebGLRenderer, target: THREE.WebGLRenderTarget | null) {
    if (this.count === 0) return;
    this.buf.clearUpdateRanges();
    this.buf.addUpdateRange(0, this.count * this.stride);
    this.buf.needsUpdate = true;
    this.geo.instanceCount = this.count;
    // Marks can be drawn on a 1× palette layer, a denser character
    // sheet or the output itself. Smooth across one texel of *that* target.
    const aa = this.mat.uniforms.targetAA;
    if (aa) aa.value = 1 / rtScale(target);
    const [tw, th] = targetSize(target);
    (this.mat.uniforms.invRes!.value as THREE.Vector2).set(1 / tw, 1 / th);
    renderer.setRenderTarget(target);
    renderer.render(this.scene, EYE);
    this.count = 0;
  }
  dispose() { this.geo.dispose(); this.mat.dispose(); }
}

// ------------------------------------------------------------------------------------------------------------
// Sprites
// ------------------------------------------------------------------------------------------------------------
// iC centre (screen px) · iAx, iAy half-extent axes (screen px) · iUV crop (u0 v0 u1 v1) · iCol tint×gain, alpha ·
// iFx haze (as hazePack writes it), add, mip bias, flat · iRim rim tap offset (uv), then the bend: its curvature (rad per screen px, 0 none)
// and its pivot's x on the quad (−1..1) · iRimC rim colour×strength, then the pivot's y · iClip circle clip.
// Negative iClip.w stores the second end of a tapered shadow in iRimC.rgb instead of the rim light.
// up to two lights in the scene on this art (Stage's sources; a light is off when its iLitC.a is 0): iLit its centre
// (screen px), reach (screen px), the share of the reach the surface turns to its colour in (negative for backlight) · iLitC its colour
// (brightest channel 1), strength · iLitR its rim's tap offset (uv), the rim's strength, how far the surface turns to
// its colour; iMit, iMitC, iMitR the second light the same way
// (16 vertex attributes, WebGL2's guaranteed minimum, and 14 of its 15 varying vectors: no room for another per-sprite
// input without packing these; the bend rides in iRim's and iRimC's spare components, and only the vertex stage reads it)
// The bend (Stage.sprite's `bend`): the quad is cut into SPRITE_ROWS strips along its height, and from the pivot toward
// the far end (up from a pivot in the lower half, down from one in the upper half) the art follows a circular arc: its
// spine keeps its length and each row turns with it, so a tail, a plant or a hanging thing flexes instead of rotating
// stiffly about its root. The part on the pivot's other side stays as it is.
// A slice (Stage.sprite's `slice`) rides in the pivot's two places, which are 0 in a drawing without a bend: its sides on
// the quad, the first one the greater for all but the slice.
// Paint drawn much larger than it was baked, or softened by its mips. Mixing two texels in a straight line leaves a
// stair on every slope there, so it is read with a cubic instead (a B-spline, in four bilinear taps). `gx`, `gy`: the
// step from one pixel to the next; `box`: the crop the read stays in. The sample it is given comes back as it was
// while a texel covers no more than a pixel and a half.
export const SMOOTH_GLSL = /* glsl */ `
vec4 cubicTap(sampler2D paint, vec2 at, vec4 box, int level) {
  vec2 size = vec2(textureSize(paint, level)), p = at * size - 0.5, f = fract(p), g = 1.0 - f;
  vec2 w0 = g * g * g / 6.0, w3 = f * f * f / 6.0, a = w0 + (4.0 - 6.0 * f * f + 3.0 * f * f * f) / 6.0, b = 1.0 - a;
  vec2 lo = clamp((p - f + 0.5 - w0 / a) / size, box.xy, box.zw), hi = clamp((p - f + 1.5 + w3 / b) / size, box.xy, box.zw);
  float l = float(level);
  return a.y * (a.x * textureLod(paint, lo, l) + b.x * textureLod(paint, vec2(hi.x, lo.y), l))
    + b.y * (a.x * textureLod(paint, vec2(lo.x, hi.y), l) + b.x * textureLod(paint, hi, l));
}
vec4 smoothRead(vec4 s, sampler2D paint, vec2 at, vec4 box, vec2 gx, vec2 gy, float bias) {
  vec2 size = vec2(textureSize(paint, 0)), dx = gx * size, dy = gy * size;
  float foot = 0.5 * log2(max(max(dot(dx, dx), dot(dy, dy)), 1e-8)), level = max(0.0, foot + bias);
  float big = smoothstep(0.55, 1.15, level - foot);
  if (big <= 0.0) return s;
  int l = int(level);
  float next = fract(level);
  vec4 c = cubicTap(paint, at, box, l);
  if (next > 0.01) c = mix(c, cubicTap(paint, at, box, l + 1), next);
  return mix(s, c, big);
}`;
export const SPRITE_STRIDE = 2 + 2 + 2 + 4 + 4 + 4 + 4 + 4 + 4 + 12 + 12;
const SPRITE_VERT = /* glsl */ `
in vec3 position;
in vec2 iC; in vec2 iAx; in vec2 iAy; in vec4 iUV; in vec4 iCol; in vec4 iFx; in vec4 iRim; in vec4 iRimC; in vec4 iClip;
in vec4 iLit; in vec4 iLitC; in vec4 iLitR; in vec4 iMit; in vec4 iMitC; in vec4 iMitR;
uniform vec2 invRes;
out vec2 vUV; out vec2 vPx; out vec4 vCol; out vec4 vFx; out vec4 vRim; out vec3 vRimC; out vec4 vClip; out vec4 vBox;
out vec4 vLit; out vec4 vLitC; out vec4 vLitR; out vec4 vMit; out vec4 vMitC; out vec4 vMitR;
void main() {
  vec2 q = position.xy;
  float kap = iRim.z;
  if (iClip.z > 0.0) {
    // Restrict geometry to the clip window. One paw used to
    // shade a whole tail for every little patch of its shadow.
    vec2 halfSize = max(vec2(length(iAx),length(iAy)),vec2(1e-6));
    vec2 v = iClip.xy - iC;
    vec2 centre = vec2(dot(v,iAx), dot(v,iAy)) / halfSize;
    float r = iClip.z;
    vec2 reach = vec2(0.0);
    if (iClip.w < 0.0) {
      vec2 d = iRimC.xy - iClip.xy;
      vec2 halfSpan = vec2(dot(d,iAx),dot(d,iAy)) * 0.5 / halfSize;
      centre += halfSpan;
      reach = abs(halfSpan);
      r = max(r, iRimC.z);
    }
    r += abs(iClip.w) + 0.5;
    if (kap == 0.0) {
      q = clamp(q,(centre-r-reach)/halfSize,(centre+r+reach)/halfSize);
    } else {
      // Collapse only *whole* rows outside the window. Resizing the
      // mesh changes UVs through a bend and leaves a moving fringe.
      // Bound the shift along iAy with |sin(t)| <= |t| and
      // |t - sin(t)| <= |t|³/6. Include a pivot outside the crop.
      float maxS = halfSize.y * (1.0 + abs(iRimC.w));
      float maxX = halfSize.x * (1.0 + abs(iRim.w));
      float t = abs(kap) * maxS;
      float d = r + reach.y + t * (maxX + t * maxS / 6.0);
      const float steps = 0.5 * ${SPRITE_ROWS}.0;
      float k = steps / halfSize.y;
      q.y = clamp(q.y, floor((centre.y - d)*k)/steps, ceil((centre.y + d)*k)/steps);
    }
    q = clamp(q, -1.0, 1.0);
  }
  vec2 p = iC + iAx * q.x + iAy * q.y;
  if (kap != 0.0) {
    vec2 pv = vec2(iRim.w, iRimC.w);
    float sg = pv.y >= 0.0 ? -1.0 : 1.0, yq = (q.y - pv.y) * sg;
    if (yq > 0.0) {
      float hx = length(iAx), hy = length(iAy);
      vec2 ux = iAx / max(hx, 1e-6), uy = iAy / max(hy, 1e-6);
      float s = yq * hy, th = kap * s, X = (q.x - pv.x) * hx;
      // along the arc and across it (the series where the turn is too small to divide by)
      float along = abs(th) < 1e-3 ? s * (1.0 - th * th / 6.0) : sin(th) / kap;
      float lat = abs(th) < 1e-3 ? 0.5 * kap * s * s : (1.0 - cos(th)) / kap;
      p = iC + iAx * pv.x + iAy * pv.y + ux * (X * cos(th) - sg * lat) + uy * (X * sin(th) + sg * along);
    }
  }
  vPx = p;
  vUV = mix(iUV.xy, iUV.zw, q * 0.5 + 0.5);
  vBox = vec4(min(iUV.xy, iUV.zw), max(iUV.xy, iUV.zw));
  // (how far inside the slice's two sides this is, in px: deep inside where there is none)
  vec2 cut = kap == 0.0 && iRim.w != iRimC.w ? vec2(q.x - iRim.w, iRimC.w - q.x) * length(iAx) : vec2(1e4);
  vCol = iCol; vFx = iFx; vRim = vec4(iRim.xy, cut); vRimC = iRimC.rgb; vClip = iClip;
  vLit = iLit; vLitC = iLitC; vLitR = iLitR; vMit = iMit; vMitC = iMitC; vMitR = iMitR;
  gl_Position = vec4(p.x * invRes.x * 2.0 - 1.0, 1.0 - p.y * invRes.y * 2.0, 0.0, 1.0);
}`;
const SPRITE_FRAG = /* glsl */ `
in vec2 vUV; in vec2 vPx; in vec4 vCol; in vec4 vFx; in vec4 vRim; in vec3 vRimC; in vec4 vClip; in vec4 vBox;
in vec4 vLit; in vec4 vLitC; in vec4 vLitR; in vec4 vMit; in vec4 vMitC; in vec4 vMitR;
uniform sampler2D tex; uniform int srcMode; uniform vec3 hazeTop; uniform vec3 hazeBot; uniform float invH; uniform vec3 airK;
out vec4 fragColor;
${CLIP_GLSL}
${SPRITE_STIR}
${CURL_GLSL}
${SMOOTH_GLSL}
// Where this pixel reads the paint: its own place, or the one the wind, the water (stir.ts) or a curl (bend.ts) moved
// here. A light's tap is a step from there, turned with the paint.
vec2 UV; mat2 TURNED = mat2(1.0);
vec2 tap(vec2 toward) { return clamp(UV + TURNED * toward, vBox.xy, vBox.zw); }
// A light in the scene on this art, in this one composite (its coverage stays the art's). Close round the light (L.w of
// its reach, at full strength in the inner third: the paw on the key, not the arm) the surface turns to its colour at
// about its own value, less on pale surfaces: warm fur goes clearly teal under a cyan key (a part-way mix of opposites
// would pass through grey), a warm lamp makes warm fur richer; a weaker light draws that patch in toward its centre
// instead of thinning the mix, so a fading key never greys the paw. The edge facing it is painted in its colour, a step
// paler: a line with a soft inner side, strongest where the edge looks straight at it (the soft alpha's change toward
// it, from two blurred taps), weaker as it turns away, falling off with the cube of the reach, so it is gone about a
// head from a key.
vec3 lit(vec3 c, float a, vec4 L, vec4 LC, vec4 LR, vec2 gx, vec2 gy, float bias) {
  float k = LC.a, d = distance(vPx, L.xy), R = max(L.z, 1e-3), fall = 1.0 - smoothstep(0.0, R, d);
  vec3 lc = LC.rgb;
  const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);
  float lum = dot(c, LUMA);
  // (lit by it, c × its colour, or its colour near the surface's value (its spread halved, so the discs of an arm
  // turn one teal), whichever is brighter per channel)
  vec3 toward = min(max(c * lc * 1.6, lc * (0.25 + 0.6 * lum) * 1.6), vec3(1.15));
  float wr = abs(L.w) * R * sqrt(sat(k)), mw = 1.0 - smoothstep(0.35 * wr, max(wr, 1e-3), d);
  float Aw = sat(LR.w * mw * mix(1.0, 0.55, smoothstep(0.35, 0.8, lum)));
  // Dark markings keep their value under a broad lamp. The iris gets
  // its catchlight separately, so the rest of the pupil stays dark.
  Aw *= mix(0.025, 1.0, smoothstep(0.012, 0.18, lum));
  if (L.w < 0.0) {
    // Reflected light from the sky. Keep the dark markings in shade,
    // recovering the paper and the pale fur along with the back edge.
    float pale = smoothstep(.22,.63,lum);
    c *= vec3(1.0) + sat(LR.w * mw) * (lc * .36 + pale * vec3(.72,.86,1.39));
    // What would pass full brightness keeps its hue: orange fur goes to gold there, not to lemon.
    float over = max(1.0, max(c.r, c.g));
    c = mix(c / over, vec3(1.0, 0.86, 0.6), 0.4 * (1.0 - 1.0 / over));
  } else c = mix(c, toward, Aw);
  if (LR.z > 0.0) {
    float e1 = exp2(bias), e2 = exp2(bias + 2.5);
    float a3 = textureGrad(tex, tap(LR.xy), gx * e1, gy * e1).a;
    float b1 = textureGrad(tex, tap(LR.xy * -1.5), gx * e2, gy * e2).a;
    float b2 = textureGrad(tex, tap(LR.xy * 1.5), gx * e2, gy * e2).a;
    float facing = sat((b1 - b2) * 2.5);
    // (a crisp line as wide as the tap, and inside it a soft skirt from the blurred tap half again as far, never more
    // than half a mix and gone by the skirt's inner side; half as much on a near-black surface, which takes a glint,
    // not a wash: a nose stays a nose)
    float edge = sat((a - a3) / max(a, 1e-3)), skirt = sat((a - b2) / max(a, 1e-3));
    if (L.w < 0.0) {
      // A low sun behind the subject (07): a bright gold line, widest where the outline looks straight at the sun and
      // gone a quarter turn away, with some of its glow inside it. Ink keeps its dark: gold over the far eye on the
      // edge of a turned face made it brown glass.
      float turned = smoothstep(0.1, 0.86, facing), F = LR.z * fall * fall * k;
      float Ar = max(sat(edge * F), skirt * skirt * 0.5 * sat(F)) * turned * mix(0.05, 1.0, smoothstep(0.008, 0.11, lum));
      c = mix(c, max(c, mix(lc, vec3(1.0, 0.7, 0.27), 0.62) * 1.16), Ar);
    } else {
      float F = LR.z * fall * fall * fall * k * facing;
      float Ar = max(sat(edge * F), skirt * skirt * 0.5 * sat(F)) * mix(0.5, 1.0, smoothstep(0.02, 0.12, lum));
      // (its colour a step paler and brighter than the light's own: a lamp's edge on warm fur is pale gold, not the
      // fur's orange again. A warm surface gets there by ratio, through gold: half a cream lamp laid over deep orange
      // was pink)
      vec3 pale = (lc + (1.0 - lc) * 0.3) * 1.15, half_ = mix(c, pale, Ar), Y = vec3(0.2126, 0.7152, 0.0722);
      vec3 gold = pow(max(c, vec3(0.002)), vec3(1.0 - Ar)) * pow(pale, vec3(Ar));
      gold *= min(dot(half_, Y) / dot(gold, Y), 1.15 / max(gold.r, max(gold.g, gold.b)));
      c = mix(half_, gold, sat((c.r - c.b) / max(c.r, 0.002)));
    }
  }
  return c;
}
// Closest circle on a segment with linearly changing radius. Solve
// for the common tangent. A nested pair reduces to the larger disc.
float sleeveMask(vec2 px, vec4 a, vec3 b) {
  vec2 p = px - a.xy, v = b.xy - a.xy;
  float r = a.z, dr = b.z - r, len2 = dot(v,v), h = len2 - dr*dr;
  float t = dr > 0.0 ? 1.0 : 0.0;
  if (h > 1e-6) {
    float crossDist = abs(p.x*v.y - p.y*v.x);
    t = clamp((dot(p,v) + dr*crossDist*inversesqrt(h))/len2, 0.0, 1.0);
  }
  float d = length(p - t*v) - (r + t*dr);
  return 1.0 - smoothstep(a.w, -a.w, d);
}
void main() {
  float bias = vFx.z;
  // both taps before any branch or discard: implicit derivatives need the whole 2x2 quad (the light's taps below take
  // these gradients explicitly)
  UV = vUV;
  if (stirNow.x + stirPath.z > 0.0) UV = clamp(stir(UV), vBox.xy, vBox.zw);
  if (curlAt.z != 0.0) UV = clamp(uncurl(UV, TURNED), vBox.xy, vBox.zw);
  vec2 gx = dFdx(UV), gy = dFdy(UV);
  vec4 s = texture(tex, UV, bias);
  vec2 off = tap(vRim.xy);
  float a2 = texture(tex, off, bias).a;
  bool rimmed = vClip.w >= 0.0 && vRimC.r + vRimC.g + vRimC.b > 0.0;
  if (srcMode == 0) {
    s = smoothRead(s, tex, UV, vBox, gx, gy, bias);
    if (rimmed) a2 = smoothRead(vec4(a2), tex, off, vBox, gx, gy, bias).a;
  }
  float a = s.a;
  if (a < 0.0015) discard;
  vec3 ink = s.rgb / a;
  if (srcMode == 0 && a < 0.3) {
    // A browser dithers its gradients by one step of a byte. Where the paint is nearly clear that step is a large part
    // of its colour, and dividing by the alpha turns it into a grid of dots. Take the colour from a few texels round.
    vec4 wide = textureGrad(tex, UV, gx * 5.0, gy * 5.0);
    ink = mix(wide.rgb / max(wide.a, 0.0015), ink, smoothstep(0.1, 0.3, a));
  }
  vec3 c = srcMode == 0 ? toLinear(ink) : s.rgb;
  c *= vCol.rgb;
  if (rimmed) {
    // Nearly tangent light grazes the antialiased edge. Reject the
    // subpixel coverage differences that turn into a dotted rim in motion.
    float rim = sat((a - a2) / max(a, 1e-3)) * smoothstep(0.06, 0.36, a - a2);
    c += vRimC * rim * (1.0 - min(c, vec3(1.0)) * 0.6);
  }
  c = mix(c, vCol.rgb, vFx.w);
  if (vLitC.a > 0.0) c = lit(c, a, vLit, vLitC, vLitR, gx, gy, bias);
  if (vMitC.a > 0.0) c = lit(c, a, vMit, vMitC, vMitR, gx, gy, bias);
  // (the haze, and with it the share of it a light at this depth keeps off, and in its sign whether the art is
  // matte: hazePack above)
  float hv = abs(vFx.x), kq = floor(hv * 0.5), hz = max(0.0, hv - 2.0 * kq - 0.25);
  if (hz > 0.0) {
    // the air between the eye and a far thing (color.ts's airOf, lightIn, hazeMix: the same numbers): the air's top
    // colour high in the frame and for the first planes behind the action, the luminous haze low in it for what is
    // farther and, the farther the thing, the more of that low haze at any height; the darks lift toward it and, in a
    // dark air (airK.y), what is bright and stands well over it in some channel (a lit window, a slot, a lamp) keeps
    // most of its own light
    float v = sat(vPx.y * invH), k0 = v * v * (3.0 - 2.0 * v);
    vec3 air = mix(hazeTop, hazeBot, k0 * smoothstep(0.05, 0.3, hz) + (1.0 - k0) * airK.z * smoothstep(0.4, 0.9, hz));
    vec3 e3 = (c - air) / (air + 0.05);
    // (in baked art what is bright is a light, unless the draw says the art is matte (a negative haze): then only what
    // its gain takes over 1 is. An additive sprite is light added to what is behind it: it has to be about full
    // strength to count as a light, and a dark air only thins it)
    float from = vFx.x < 0.0 ? 1.0 : 0.2 + 0.3 * vFx.y;
    float light = smoothstep(0.25, 1.5, max(e3.r, max(e3.g, e3.b))) * smoothstep(from, from + 0.5, max(c.r, max(c.g, c.b)));
    // (a light keeps the haze off over the first planes and gives way with distance: color.ts's airKeeps, as a share
    // of airK.x)
    float hk = hz * (1.0 - airK.x * (kq * 0.01) * light);
    c = c * (1.0 - hk) + air * (hk * (1.0 - vFx.y * airK.y));
  }
  float mask = vClip.w < 0.0 ? sleeveMask(vPx, vClip, vRimC) : clipMask(vPx, vClip);
  float A = a * vCol.a * mask;
  // A slice, one pixel soft at its sides, or all but the slice. That part is as much stronger there as the slice will
  // cover of it, so the two together are exactly the whole.
  bool rest = vRim.z + vRim.w < 0.0;
  vec2 cut = min(rest ? -vRim.zw : vRim.zw, 0.5);
  float slice = sat(cut.x + cut.y);
  A *= rest ? (1.0 - slice) / max(1.0 - A * slice * (1.0 - vFx.y), 1e-4) : slice;
  fragColor = vec4(c * A, A * (1.0 - vFx.y));
}`;

export class SpriteBatch extends InstBatch {
  constructor(capacity = 2048) {
    super(SPRITE_STRIDE, capacity,
      [['iC', 2], ['iAx', 2], ['iAy', 2], ['iUV', 4], ['iCol', 4], ['iFx', 4], ['iRim', 4], ['iRimC', 4], ['iClip', 4], ['iLit', 4], ['iLitC', 4], ['iLitR', 4], ['iMit', 4], ['iMitC', 4], ['iMitR', 4]],
      SPRITE_VERT, SPRITE_FRAG,
      { tex: { value: null }, srcMode: { value: 0 }, hazeTop: { value: new THREE.Vector3() }, hazeBot: { value: new THREE.Vector3() }, invH: { value: 1 / H }, airK: { value: new THREE.Vector3() }, ...stirUniforms(), ...curlUniforms(), invRes: { value: new THREE.Vector2(1 / W, 1 / H) } },
      SPRITE_ROWS);
  }
  override next(bend = 0) {
    // Keep an atlas in one call even when just one of its drawings
    // bends. The first instance resets a pooled batch on reuse.
    if (this.count === 0) this.geo.setDrawRange(6 * SPRITE_ROWS, 6);
    if (bend) this.geo.setDrawRange(0, 6 * SPRITE_ROWS);
    return super.next();
  }
  setTexture(tex: THREE.Texture, srcMode: number) { this.mat.uniforms.tex!.value = tex; this.mat.uniforms.srcMode!.value = srcMode; }
  /** The painting of this run whose curl has turned, if any (Art.curl). */
  setCurl(a: Art | undefined, turn: number) { setCurl(this.mat.uniforms, a, turn); }
  /** Nothing in this run moves by itself. A pooled batch may have drawn a meadow last. */
  still() { this.mat.uniforms.stirNow!.value.x = 0; this.mat.uniforms.stirPath!.value.z = 0; }
  /** The air's colour at the frame's top and at its bottom (h: the frame's height); how much of the haze a light keeps
   * off (0: lights fade with the rest), how dark the air is (0 sunlit: added light takes the air's colour too … 1
   * dark: the air only thins it), and how far the farthest things' air leans to the bottom colour at any height. */
  setHaze(top: [number, number, number], bot: [number, number, number], h: number, keeps = 0, night = 0, far = 0) {
    (this.mat.uniforms.hazeTop!.value as THREE.Vector3).set(top[0], top[1], top[2]);
    (this.mat.uniforms.hazeBot!.value as THREE.Vector3).set(bot[0], bot[1], bot[2]);
    this.mat.uniforms.invH!.value = 1 / h;
    (this.mat.uniforms.airK!.value as THREE.Vector3).set(keeps, night, far);
  }
}

// ------------------------------------------------------------------------------------------------------------
// Marks (procedural shapes)
// ------------------------------------------------------------------------------------------------------------
// iC centre · iH half size (shape frame) · iR (cos, sin) of its rotation · iShape kind, param, feather, lit ·
// iCol colour×gain, alpha · iCol2 shade colour, add · iRimC rim colour×strength, rim width (px) · iClip
export const MARK_STRIDE = 2 + 2 + 2 + 4 + 4 + 4 + 4 + 4;
export const MK = { ellipse: 0, rect: 1, ring: 2, glow: 3, sparkle: 4, tri: 5, beam: 6 } as const;
const MARK_VERT = /* glsl */ `
in vec3 position;
in vec2 iC; in vec2 iH; in vec2 iR; in vec4 iShape; in vec4 iCol; in vec4 iCol2; in vec4 iRimC; in vec4 iClip;
uniform vec2 invRes; uniform vec2 L;
out vec2 vP; out vec2 vH; out vec2 vPx; out vec4 vShape; out vec4 vCol; out vec4 vCol2; out vec4 vRimC; out vec4 vClip; out vec2 vL;
void main() {
  bool soft = (iShape.x > 2.5 && iShape.x < 4.5) || iShape.x > 5.5;
  vec2 ext = soft ? iH : iH + iShape.z + 1.5;
  vec2 lp = position.xy * ext;
  vec2 p = iC + vec2(lp.x * iR.x - lp.y * iR.y, lp.x * iR.y + lp.y * iR.x);
  vP = lp; vH = iH; vPx = p; vShape = iShape; vCol = iCol; vCol2 = iCol2; vRimC = iRimC; vClip = iClip;
  vL = vec2(L.x * iR.x + L.y * iR.y, -L.x * iR.y + L.y * iR.x); // the light in the shape's frame
  gl_Position = vec4(p.x * invRes.x * 2.0 - 1.0, 1.0 - p.y * invRes.y * 2.0, 0.0, 1.0);
}`;
const MARK_FRAG = /* glsl */ `
uniform float targetAA;
in vec2 vP; in vec2 vH; in vec2 vPx; in vec4 vShape; in vec4 vCol; in vec4 vCol2; in vec4 vRimC; in vec4 vClip; in vec2 vL;
out vec4 fragColor;
${CLIP_GLSL}
float sdEllipseApprox(vec2 p, vec2 h, out vec2 n) {
  vec2 q = p / h, g = p / (h * h);
  float k0 = length(q), k1 = max(length(g), 1e-6);
  n = g / k1;
  return k0 * (k0 - 1.0) / k1;
}
float sdRound(vec2 p, vec2 h, float r, out vec2 n) {
  r = min(r, min(h.x, h.y));
  vec2 q = abs(p) - h + r;
  vec2 sg = vec2(p.x < 0.0 ? -1.0 : 1.0, p.y < 0.0 ? -1.0 : 1.0);
  if (q.x > 0.0 && q.y > 0.0) n = normalize(q) * sg;
  else n = (q.x > q.y ? vec2(1.0, 0.0) : vec2(0.0, 1.0)) * sg;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
float sdTriUp(vec2 p, vec2 h) { // isosceles, apex at -h.y (up on screen), base at +h.y
  vec2 q = vec2(h.x, 2.0 * h.y);
  p.y += h.y;
  p.x = abs(p.x);
  vec2 a = p - q * clamp(dot(p, q) / dot(q, q), 0.0, 1.0);
  vec2 b = p - q * vec2(clamp(p.x / q.x, 0.0, 1.0), 1.0);
  float s = -sign(q.y);
  vec2 d = min(vec2(dot(a, a), s * (p.x * q.y - p.y * q.x)), vec2(dot(b, b), s * (p.y - q.y)));
  return -sqrt(d.x) * sign(d.y);
}
void main() {
  float kind = vShape.x;
  float aa = targetAA;
  float A; vec3 c = vCol.rgb;
  if (kind > 2.5 && kind < 3.5) {                 // glow: a soft disc, zero at the quad's edge
    vec2 q = vP / vH; float r2 = dot(q, q);
    float k = vShape.y > 0.0 ? vShape.y : 4.0;
    float e = exp(-k);
    A = max(0.0, (exp(-k * r2) - e) / (1.0 - e));
    // As a light thins its weaker channels go first: a lamp's yellow sinks to amber, a cyan to blue.
    float top = max(max(c.r, c.g), max(c.b, 1e-4));
    c = top * pow(max(c / top, vec3(0.0)), vec3(1.0 + 0.8 * (1.0 - A)));
  } else if (kind > 3.5 && kind < 4.5) {          // sparkle: a core and four rays
    vec2 q = vP / vH; float r2 = dot(q, q);
    float w = vShape.y > 0.0 ? vShape.y : 90.0;
    float rays = exp(-q.y * q.y * w) * max(0.0, 1.0 - abs(q.x)) + exp(-q.x * q.x * w) * max(0.0, 1.0 - abs(q.y));
    A = max(exp(-r2 * 14.0), rays * 0.85) * step(r2, 1.0);
  } else if (kind > 5.5) {                         // beam: a cone of light from an apex (top, before rot) opening down
    vec2 q = vP / vH;
    float u = q.y * 0.5 + 0.5;
    float hw = mix(vShape.y, 1.0, u);
    float across = abs(q.x) / max(hw, 1e-3);
    A = (1.0 - smoothstep(0.3, 1.0, across)) * smoothstep(0.0, 0.05, u) * (1.0 - u * u) * (0.55 + 0.45 * (1.0 - across * across));
  } else {
    vec2 n = vec2(0.0, -1.0); float d;
    if (kind < 0.5) d = sdEllipseApprox(vP, vH, n);
    else if (kind < 1.5) d = sdRound(vP, vH, vShape.y, n);
    else if (kind < 2.5) { float d0 = sdEllipseApprox(vP, vH, n); d = abs(d0 + vShape.y * 0.5) - vShape.y * 0.5; }
    else { d = sdTriUp(vP, vH); n = normalize(vP + vec2(0.0, 1e-4)); }
    A = sat(0.5 - d / (aa + vShape.z));
    float lit = vShape.w;
    if (lit > 0.0) {
      vec2 q = vP / max(vH, vec2(1e-3));
      float g = dot(q, vL);
      float sh = 1.0 - smoothstep(-0.62, 0.28, g);
      c = mix(c, vCol2.rgb, sh * lit);
      float rw = vRimC.w > 0.0 ? vRimC.w : max(1.5, 0.12 * min(vH.x, vH.y));
      float band = 1.0 - smoothstep(0.0, rw, -d);
      float facing = sat(dot(n, vL) * 1.3);
      c += vRimC.rgb * band * facing * lit * (1.0 - min(c, vec3(1.0)) * 0.5);
    }
  }
  float alpha = A * vCol.a * clipMask(vPx, vClip);
  fragColor = vec4(c * alpha, alpha * (1.0 - vCol2.a));
}`;

export class MarkBatch extends InstBatch {
  /** `lands`: the marks of this batch are light that lands on what is drawn already: each multiplies what is behind it
   * by (1 + its colour × its coverage), so a lit thing there gets brighter in its own colours and the light's, a dark
   * one barely lifts and empty dark air stays empty (no veil); the target's alpha stays as it is. */
  constructor(capacity = 8192, lands = false) {
    super(MARK_STRIDE, capacity,
      [['iC', 2], ['iH', 2], ['iR', 2], ['iShape', 4], ['iCol', 4], ['iCol2', 4], ['iRimC', 4], ['iClip', 4]],
      MARK_VERT, MARK_FRAG, { targetAA: { value: 1 }, invRes: { value: new THREE.Vector2(1 / W, 1 / H) }, L: { value: new THREE.Vector2(0, -1) } });
    if (lands) {
      this.mat.blendSrc = THREE.DstColorFactor; this.mat.blendDst = THREE.OneFactor;
      this.mat.blendSrcAlpha = THREE.ZeroFactor; this.mat.blendDstAlpha = THREE.OneFactor;
    }
  }
  setLight(L: [number, number]) { (this.mat.uniforms.L!.value as THREE.Vector2).set(L[0], L[1]); }
}

// ------------------------------------------------------------------------------------------------------------
// Ribbons (polylines)
// ------------------------------------------------------------------------------------------------------------
// per vertex: pos (screen px) · across (px from the centre line, signed) · along (px from the start) · len (the
// polyline's length) · hw (half width) · feather · col (rgb×gain, alpha) · add · dash (on, off px) · clip
export const RIB_STRIDE = 2 + 1 + 1 + 1 + 1 + 1 + 4 + 1 + 2 + 4;
const RIB_VERT = /* glsl */ `
in vec2 pos; in float across; in float along; in float len; in float hw; in float feather; in vec4 col; in float add; in vec2 dash; in vec4 clip;
uniform vec2 invRes;
out float vAcross; out float vAlong; out float vLen; out float vHw; out float vFeather; out vec4 vCol; out float vAdd; out vec2 vDash; out vec4 vClip; out vec2 vPx;
void main() {
  vAcross = across; vAlong = along; vLen = len; vHw = hw; vFeather = feather; vCol = col; vAdd = add; vDash = dash; vClip = clip; vPx = pos;
  gl_Position = vec4(pos.x * invRes.x * 2.0 - 1.0, 1.0 - pos.y * invRes.y * 2.0, 0.0, 1.0);
}`;
const RIB_FRAG = /* glsl */ `
uniform float targetAA;
in float vAcross; in float vAlong; in float vLen; in float vHw; in float vFeather; in vec4 vCol; in float vAdd; in vec2 vDash; in vec4 vClip; in vec2 vPx;
out vec4 fragColor;
${CLIP_GLSL}
void main() {
  float aa = targetAA;
  float cap = max(0.0, -vAlong) + max(0.0, vAlong - vLen);
  float d = length(vec2(cap, vAcross));
  float hw = max(vHw, 0.35);
  float a;
  if (vFeather > 0.0) a = 1.0 - smoothstep(max(0.0, hw - vFeather), hw + vFeather + aa * 0.5, d);
  else a = sat(0.5 + (hw - d) / aa);
  a *= min(1.0, vHw / 0.35);
  if (vDash.x > 0.0) {
    float per = vDash.x + vDash.y, m = mod(max(vAlong, 0.0), per);
    a *= sat(0.5 + min(m, vDash.x - m) / aa);
  }
  a *= vCol.a * clipMask(vPx, vClip);
  if (a <= 0.0) discard;
  fragColor = vec4(vCol.rgb * a, a * (1.0 - vAdd));
}`;

export class RibbonBatch {
  data: Float32Array;
  idx: Uint32Array;
  nv = 0;
  ni = 0;
  private buf: THREE.InterleavedBuffer;
  private ibuf: THREE.BufferAttribute;
  private geo = new THREE.BufferGeometry();
  mat: THREE.RawShaderMaterial;
  private scene: THREE.Scene;
  constructor(public capV = 32768) {
    this.data = new Float32Array(capV * RIB_STRIDE);
    this.idx = new Uint32Array(capV * 3);
    this.buf = new THREE.InterleavedBuffer(this.data, RIB_STRIDE);
    this.buf.setUsage(THREE.DynamicDrawUsage);
    let off = 0;
    for (const [name, size] of [['pos', 2], ['across', 1], ['along', 1], ['len', 1], ['hw', 1], ['feather', 1], ['col', 4], ['add', 1], ['dash', 2], ['clip', 4]] as [string, number][]) {
      this.geo.setAttribute(name, new THREE.InterleavedBufferAttribute(this.buf, size, off));
      off += size;
    }
    this.ibuf = new THREE.BufferAttribute(this.idx, 1);
    this.ibuf.setUsage(THREE.DynamicDrawUsage);
    this.geo.setIndex(this.ibuf);
    this.mat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: HEAD + RIB_VERT, fragmentShader: HEAD + GLSL_COMMON + RIB_FRAG, uniforms: { targetAA: { value: 1 }, invRes: { value: new THREE.Vector2(1 / W, 1 / H) } } });
    premultBlend(this.mat);
    this.scene = sceneOf(this.geo, this.mat);
  }
  take(small: RibbonBatch) {
    this.data.set(small.data.subarray(0, small.nv * RIB_STRIDE));
    this.idx.set(small.idx.subarray(0, small.ni));
    this.nv = small.nv; this.ni = small.ni;
    small.nv = 0; small.ni = 0;
  }
  room(nv: number) { return this.nv + nv <= this.capV && this.ni + (nv - 2) * 3 <= this.idx.length; }
  compile(renderer: THREE.WebGLRenderer) { renderer.compile(this.scene, EYE); }
  flush(renderer: THREE.WebGLRenderer, target: THREE.WebGLRenderTarget | null) {
    if (this.ni === 0) { this.nv = 0; return; }
    this.buf.clearUpdateRanges(); this.buf.addUpdateRange(0, this.nv * RIB_STRIDE); this.buf.needsUpdate = true;
    this.ibuf.clearUpdateRanges(); this.ibuf.addUpdateRange(0, this.ni); this.ibuf.needsUpdate = true;
    this.geo.setDrawRange(0, this.ni);
    this.mat.uniforms.targetAA!.value = 1 / rtScale(target);
    const [tw, th] = targetSize(target);
    (this.mat.uniforms.invRes!.value as THREE.Vector2).set(1 / tw, 1 / th);
    renderer.setRenderTarget(target);
    renderer.render(this.scene, EYE);
    this.nv = 0; this.ni = 0;
  }
  dispose() { this.geo.dispose(); this.mat.dispose(); }
}

// ------------------------------------------------------------------------------------------------------------
// Shader quads
// ------------------------------------------------------------------------------------------------------------
const QUAD_VERT = /* glsl */ `
in vec3 position;
uniform vec2 uC; uniform vec2 uAx; uniform vec2 uAy; uniform vec2 invRes;
out vec2 vPx; out vec2 vQ;
void main() {
  vQ = position.xy;
  vec2 p = uC + uAx * position.x + uAy * position.y;
  vPx = p;
  gl_Position = vec4(p.x * invRes.x * 2.0 - 1.0, 1.0 - p.y * invRes.y * 2.0, 0.0, 1.0);
}`;
let quadGeo: THREE.BufferGeometry | null = null;
function quadGeometry() {
  if (!quadGeo) {
    quadGeo = new THREE.BufferGeometry();
    quadGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
    quadGeo.setIndex([0, 1, 2, 0, 2, 3]);
  }
  return quadGeo;
}
export class QuadPass {
  mat: THREE.RawShaderMaterial;
  private scene: THREE.Scene;
  constructor(frag: string, uniforms: Record<string, THREE.IUniform>, opaque = false) {
    this.mat = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3, vertexShader: HEAD + QUAD_VERT, fragmentShader: HEAD + GLSL_COMMON + frag,
      uniforms: { uC: { value: new THREE.Vector2() }, uAx: { value: new THREE.Vector2(1, 0) }, uAy: { value: new THREE.Vector2(0, 1) }, invRes: { value: new THREE.Vector2(1 / W, 1 / H) }, ...uniforms },
    });
    if (opaque) { this.mat.blending = THREE.NoBlending; this.mat.depthTest = false; this.mat.depthWrite = false; this.mat.side = THREE.DoubleSide; }
    else premultBlend(this.mat);
    this.scene = sceneOf(quadGeometry(), this.mat);
  }
  get u() { return this.mat.uniforms; }
  compile(renderer: THREE.WebGLRenderer) { renderer.compile(this.scene, EYE); }
  /** Place the quad: centre and half axes in screen px. */
  place(cx: number, cy: number, ax: [number, number], ay: [number, number]) {
    (this.u.uC!.value as THREE.Vector2).set(cx, cy);
    (this.u.uAx!.value as THREE.Vector2).set(ax[0], ax[1]);
    (this.u.uAy!.value as THREE.Vector2).set(ay[0], ay[1]);
  }
  render(renderer: THREE.WebGLRenderer, target: THREE.WebGLRenderTarget | null) {
    const [tw, th] = targetSize(target);
    (this.u.invRes!.value as THREE.Vector2).set(1 / tw, 1 / th);
    renderer.setRenderTarget(target);
    renderer.render(this.scene, EYE);
  }
  dispose() { this.mat.dispose(); }
}

const v3 = () => ({ value: new THREE.Vector3() });
const v2 = () => ({ value: new THREE.Vector2() });
const f1 = (x = 0) => ({ value: x });

/** The sky: a vertical gradient (top → bottom between two screen ys), a horizon glow band, a sun's glow and an
 * optional nebula (two colours of soft fbm cloud). Opaque: it also clears the target (the post dithers). Under a
 * clip (a lens drawing the world again) it blends instead, premultiplied, and keeps what the clip keeps. */
export function skyPass(opaque = true) {
  return new QuadPass(/* glsl */ `
    in vec2 vPx; in vec2 vQ;
    uniform vec3 top, bot, hor, sunCol, neb1, neb2;
    uniform float yTop, invSpan, horY, horInvW, horK, sunInvR, sunK, nebK, nebScale, nebSeed;
    uniform vec2 sun, nebOff;
    // the stage's magnifier (its centre, and 1/m: q is the sky's point shown at vPx) and its clip
    uniform vec3 mag; uniform vec4 clip;
    ${CLIP_GLSL}
    out vec4 fragColor;
    void main() {
      vec2 q = mag.xy + (vPx - mag.xy) * mag.z;
      float v = sat((q.y - yTop) * invSpan);
      vec3 c = mix(top, bot, v * v * (3.0 - 2.0 * v)); // flat at both ends: no kink where the gradient meets its clamp
      float dh = (q.y - horY) * horInvW;
      c += hor * horK * exp(-dh * dh) ;
      if (sunK > 0.0) {
        float sd = distance(q, sun) * sunInvR;
        c += sunCol * sunK * (exp(-sd * sd * 2.0) + 0.28 * exp(-sd * 0.9));
      }
      if (nebK > 0.0) {
        vec2 p = (q + nebOff) * nebScale + nebSeed;
        float n1 = fbm(p, 5), n2 = fbm(p * 1.7 + 19.3, 4);
        float m1 = smoothstep(-0.05, 0.6, n1), m2 = smoothstep(0.0, 0.7, n2) * smoothstep(-0.3, 0.4, n1);
        c += nebK * (neb1 * m1 * 0.6 + neb2 * m2 * 0.45);
      }
      fragColor = vec4(max(c, 0.0), 1.0) * clipMask(vPx, clip);
    }`, {
    top: v3(), bot: v3(), hor: v3(), sunCol: v3(), neb1: v3(), neb2: v3(),
    yTop: f1(), invSpan: f1(1 / H), horY: f1(H), horInvW: f1(0.01), horK: f1(), sunInvR: f1(0.01), sunK: f1(), nebK: f1(), nebScale: f1(0.002), nebSeed: f1(),
    sun: v2(), nebOff: v2(), mag: { value: new THREE.Vector3(0, 0, 1) }, clip: { value: new THREE.Vector4() },
  }, opaque);
}

/** A planet: a shaded sphere (soft terminator toward the night colour, latitude bands, craters), a fresnel
 * atmosphere inside the limb and a glow outside it, warm where the sun grazes it; optional rings. */
export const LOWS = 12;
/** What a globe is made of: bare ground, a world of land, sea and clouds, or a chart, the drawn map under a graticule.
 * And what it has on it. Each mix is a shader of its own, without the dearest things a planet doesn't have: a crater that
 * isn't there takes as long to compile as one that is. (More parts than these, and two views of one planet in a video
 * become two shaders.) */
export type PlanetPart = 'ROCK' | 'WORLD' | 'CHART' | 'MAP' | 'BELTS' | 'CRATERS' | 'RING' | 'FIELDS';
export function planetPass(parts: readonly PlanetPart[]) {
  return new QuadPass(/* glsl */ `
    ${parts.map((part) => '#define ' + part).join('\n')}
    in vec2 vPx; in vec2 vQ;
    // every value made from uniforms alone comes from the CPU (docs/ENGINE.md, Rules): reciprocals, the light's 2D
    // direction, the AA widths
    uniform vec2 pc; uniform float invR, r, atm, invAtm, soft, invSoft2, bandK, craterK, seed, ringIn, ringOut, ringInvTilt, ringK, alpha, rimK, glowK, invAA, invAAr;
    uniform vec3 L3, cDay, cDay2, cNight, cAtm, cWarm, cRing; uniform vec2 ringCS, Lxy;
    uniform float rimFloor, glowFloor, nightAtm; uniform vec4 clip;
    ${CLIP_GLSL}
    // the surface: continents, oceans and clouds on the sphere (in its own frame, rotM), coastal city lights on the
    // night side, a hot cluster, the sun's glint on the oceans (glintH: the half vector, from the CPU)
    uniform float landLevel, surfScale, cloudK, cloudScale, cityK, cityScale, hotK, hotR2inv, glintK, pxCell;
    uniform vec3 cLand, cLand2, cOcean, cCloud, cCloudSh, cCity, hotDir, glintH; uniform mat3 rotM;
    uniform float meridians; uniform vec3 gridInk;
    // a drawn world instead of a random one: land, dry country and ice (earth.ts)
    uniform sampler2D map;
    // close to the ground: fields (a patchwork on a fine lattice), roads on some of their borders, a river; the land
    // raised around the hot point (the launch site is on land), the town as pale specks by day. Fades from the CPU.
    uniform float fieldK, fieldScale, roadW, riverK, riverW, hotLand, speckK; uniform vec3 cField, cRoad, cSpeck;
    float ramp(float x) { x = sat(x); return x * x * (3.0 - 2.0 * x); }
    out vec4 fragColor;
    vec4 over(vec4 top, vec4 under) { return top + under * (1.0 - top.a); }
    // an edge at k, cut as finely as the pixels allow (e: their size in the units of x)
    float cut(float k, float e, float x) { return smoothstep(k - e, k + e, x); }
    // Noises are asked for in a list and answered in one loop, whose length the compiler can't see (one is always 1):
    // written out one by one, two dozen of them keep it busy for seconds.
    vec3 ask[24]; float got[24]; uniform int one;
    void answer(int n) { for (int i = 0; i < n * one; i++) got[i] = snoise(ask[i]); }
    void askFive(int i, vec3 p) { for (int k = 0; k < 5; k++) { ask[i + k] = p; p = p * 2.03 + 11.7; } }
    float five(int i) { return 0.5 * got[i] + 0.25 * got[i + 1] + 0.125 * got[i + 2] + 0.0625 * got[i + 3] + 0.03125 * got[i + 4]; }
    #ifdef WORLD
    // Weather. The clouds are laid out in belts round the globe, and each low (xyz its centre, w how far it winds the
    // air, by hemisphere) turns the air about itself, most at its middle: the belts become its arms. What drifts along
    // the belts (driftCS) then runs along those arms. The point whose cloud shades this one (b) is so near that the
    // same turn does for both.
    uniform vec4 lows[${LOWS}]; uniform float lowR[${LOWS}]; uniform vec2 driftCS;
    float wind(vec3 q, inout vec3 a, inout vec3 b) {
      float low = 0.0;
      for (int i = 0; i < ${LOWS} * one; i++) {
        vec3 s = lows[i].xyz;
        float d2 = (2.0 - 2.0 * dot(q, s)) * lowR[i], g = sat(1.0 - 0.25 * d2);
        g *= g; g *= g; // close to exp(-d2), and nothing at all past its reach
        float w = lows[i].w * g, ca = cos(w), sa = sin(w);
        a = a * ca + cross(s, a) * sa + s * dot(s, a) * (1.0 - ca);
        b = b * ca + cross(s, b) * sa + s * dot(s, b) * (1.0 - ca);
        low = max(low, (sqrt(g) - 1.9 * exp(-d2 * 22.0)) * (lowR[i] > 20.0 ? 1.7 : 0.8)); // thick round it, clear in the eye
      }
      mat2 m = mat2(driftCS.x, -driftCS.y, driftCS.y, driftCS.x);
      a.xz = m * a.xz; b.xz = m * b.xz;
      return low;
    }
    // how thick the cloud is over q, whose air the wind has brought from w
    void askCloud(int i, vec3 q, vec3 w) {
      vec3 a = vec3(w.x, w.y * 3.1, w.z) * cloudScale + 31.0 + seed;
      ask[i] = a * 0.66; ask[i + 1] = a * 1.5 + 7.0;
      // the tears are only half drawn out by the wind: wound as tight as the belts they turn into hairs
      vec3 b = mix(w, q, 0.6); b = vec3(b.x, b.y * 2.3, b.z) * cloudScale;
      ask[i + 2] = b * 3.1 + 3.0; ask[i + 3] = b * 7.1 + 13.0; ask[i + 4] = b * 16.0 + 23.0;
    }
    // (thick near the equator and in the middle latitudes, thin over the deserts between)
    float cloudAt(int i, vec3 q, float low) { return 0.52 * got[i] + 0.31 * got[i + 1] + 0.1 * cos(q.y * 9.5) - 0.03 + 0.2 * low + 0.17 * got[i + 2]; }
    #endif
    // Stereographic coordinates spread the craters across the sphere: a circular lip here foreshortens toward the limb.
    // One to a cell at most, all of it inside the cell. The wall near the light lies in shade and the one across from it
    // is lit, the lip catches the light outside and throws a little shade behind, and the big ones have a peak.
    float basin(vec2 p, float scale, float cutoff, float px) {
      vec2 uv = p * scale + seed, id = floor(uv), toss = hash22(id);
      float size = 0.09 + 0.2 * pow(toss.x, 1.7);
      vec2 v = (fract(uv) - 0.5 - (hash22(id + 7.1) - 0.5) * (0.93 - 2.6 * size)) / size;
      float d = length(v), aa = clamp(px * scale / size, 0.03, 0.4), toward = dot(v, Lxy);
      float bowl = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, d);
      float shade = smoothstep(0.94 - aa, 0.94 + aa, length(v + Lxy * (0.3 + 0.12 * toss.y))), lit = smoothstep(0.9 - aa, 0.9 + aa, length(v - Lxy * 0.2));
      float lip = (1.0 - smoothstep(1.14 - aa, 1.14 + aa, d)) * (1.0 - bowl);
      float big = step(0.2, size) * (1.0 - smoothstep(0.08, 0.16, aa)), peak = big * (1.0 - smoothstep(0.1 - aa, 0.1 + aa, length(v - 0.06 * Lxy)));
      float behind = big * (1.0 - smoothstep(0.1 - aa, 0.1 + aa, length(v + 0.09 * Lxy))) * (1.0 - peak);
      float k = bowl * (-0.13 - 0.36 * shade + 0.3 * lit * (1.0 - shade) + 0.34 * peak - 0.2 * behind) + lip * (toward > 0.0 ? 0.17 : -0.1);
      return k * step(cutoff, hash12(id + 3.7)) * (0.7 + 0.45 * toss.y) * (1.0 - smoothstep(0.26, 0.4, aa));
    }
    #ifdef RING
    vec4 ringAt(vec2 p, float front) {
      vec2 q = vec2(p.x * ringCS.x + p.y * ringCS.y, -p.x * ringCS.y + p.y * ringCS.x);
      if ((q.y > 0.0 ? 1.0 : 0.0) != front) return vec4(0.0);
      float rr = length(vec2(q.x, q.y * ringInvTilt));
      float m = ramp((rr - ringIn) * invAAr + 0.5) * (1.0 - ramp((rr - ringOut) * invAAr + 0.5));
      float bands = 0.62 + 0.3 * step(0.0, sin(rr * 37.0 + seed)) * step(-0.4, sin(rr * 13.0)) + 0.12 * sin(rr * 83.0);
      bands *= 1.0 - 0.8 * (ramp((rr - mix(ringIn, ringOut, 0.62)) * invAAr + 0.5) - ramp((rr - mix(ringIn, ringOut, 0.67)) * invAAr + 0.5));
      float a = m * ringK * bands;
      vec3 c = cRing * (0.75 + 0.5 * sat(dot(normalize(vec3(p, 0.2)), L3)));
      // the planet's shadow lies across the part behind it
      c = mix(c, cNight, 0.8 * (1.0 - front) * step(0.0, -dot(p, Lxy)) * (1.0 - smoothstep(0.9, 1.0, abs(p.x * Lxy.y - p.y * Lxy.x))));
      return vec4(c * a, a);
    }
    #endif
    void main() {
      vec2 p = (vPx - pc) * invR;
      float r2 = dot(p, p), rr = sqrt(r2);
      vec2 dir = rr > 1e-5 ? p / rr : vec2(0.0, -1.0);
      float sunSide = sat(dot(dir, Lxy) * 0.5 + 0.5); // (clamped: a hair below 0 makes pow() NaN on the anti-sun line)
      // the glow outside the limb
      float out1 = max(rr - 1.0, 0.0) * invAtm;
      float g = exp(-out1 * 2.2) * ramp((rr - 1.0) * invAA + 0.5);
      vec3 gc = mix(cAtm, cWarm, pow(sunSide, 6.0)) * (glowFloor + 1.15 * pow(sunSide, 1.6));
      vec4 glow = vec4(gc * g * glowK, 0.0);
      // the body
      float cov = sat((1.0 - rr) * invAA + 0.5);
      vec4 body = vec4(0.0);
      if (cov > 0.0) {
        vec3 n = vec3(p, sqrt(max(0.0, 1.0 - r2)));
        float lam = dot(n, L3);
        float day = ramp((lam + soft) * invSoft2);
        float lat = n.y, lon = atan(n.x, n.z);
        float bnd = bandK * (0.5 + 0.5 * sin(lat * 9.0 + 1.7 * sin(lon * 2.0 + seed) + seed * 3.0));
        vec3 dc = mix(cDay, cDay2, bnd);
        #ifdef BELTS
        {
          // A giant's belts: unequal, each with a clean edge that the next one's wind has combed into waves, finer
          // streaks along them, and one great storm.
          vec3 g = vec3(n.x, n.y, n.z), storm = normalize(vec3(0.34 * sin(seed * 5.0), 0.3 + 0.12 * sin(seed * 3.0), 0.86));
          vec2 off = vec2(dot(g - storm, vec3(1.0, 0.0, -0.4)), g.y - storm.y) / vec2(0.21, 0.11);
          float hole = 1.0 - smoothstep(0.7, 2.1, length(off));
          ask[0] = vec3(g.x * 3.2, lat * 5.0, g.z * 3.2) + seed; ask[1] = vec3(g.x * 9.0, lat * 11.0, g.z * 9.0) + seed; answer(2);
          float y = lat + 0.028 * got[0] + 0.012 * got[1] - 0.09 * hole * sign(off.y) * (1.0 - smoothstep(0.0, 2.2, abs(off.y)));
          float e = clamp(2.2 / max(invAA, 1.0), 0.004, 0.08);
          float b1 = cut(0.02, e * 6.0, sin(y * 7.3 + seed * 3.0) + 0.42 * sin(y * 17.0 + seed)), b2 = cut(0.35, e * 9.0, sin(y * 15.5 + seed * 1.7) + 0.4 * sin(y * 31.0));
          ask[0] = vec3(g.x * 2.0, y * 46.0, g.z * 2.0) + seed; answer(1);
          vec3 belts = mix(cDay, cDay2, bandK * sat(0.16 + 0.62 * b1 + 0.24 * b2 * (1.0 - b1) - 0.2 * b2 * b1));
          belts *= 1.0 + 0.05 * bandK * cut(0.3, e * 20.0, got[0]);
          float eye = length(off * vec2(1.0, 1.15)), eA = e * 8.0;
          belts = mix(belts, mix(cDay, cDay2, 1.12) * 0.98, bandK * (1.0 - cut(1.0, eA, eye)));
          belts = mix(belts, mix(cDay, cDay2, 0.45) * 1.05, bandK * (cut(0.62, eA, eye) - cut(0.78, eA, eye)));
          dc = mix(dc, belts, smoothstep(0.34, 0.5, bandK));
        }
        #endif
        dc *= 0.72 + 0.4 * sat(lam);
        vec3 nightC = cNight;
        #ifdef CRATERS
        {
          vec2 disk = p / (1.0+n.z);
          float px = 0.66 / max(1.0,invAA*(0.14+0.86*n.z)), most = smoothstep(0.0, 0.25, craterK); // (the seas come with the first of them)
          // Seas in rounded lobes with a ragged shore. The deeper tone inside them has a shape of its own that overlaps:
          // rings of one height, tone inside tone, look like camouflage.
          ask[0] = n*2.6+seed; ask[1] = ask[0]+9.0; ask[2] = ask[0]+17.0; ask[3] = n*12.0+seed; ask[4] = n*27.0+seed; answer(5);
          vec3 m = n + 0.17 * vec3(got[0], got[1], got[2]);
          float rag = 0.055*got[3] + 0.035*got[4];
          ask[0] = m*0.98+seed; ask[1] = m*2.05+seed+40.0; ask[2] = m*3.7+seed+80.0;
          // young craters, a white spot and rays thrown far over the plain: how far this point is from each, and its size
          vec2 young[3];
          for (int i = 0; i < 3 * one; i++) {
            vec3 c3 = hash33(vec3(seed+3.0, float(i)*7.3+1.7, seed*0.37)), c = normalize(vec3((c3.xy-0.5)*vec2(1.5,1.4), 0.62)), v = n - c;
            vec3 tx = normalize(cross(c, vec3(0.31,0.9,0.2))), ty = cross(c, tx);
            float d = length(v); vec2 w = vec2(dot(v,tx),dot(v,ty)) / max(d,1e-4);
            young[i] = vec2(d, 0.6 + 0.8*c3.z);
            ask[3+i] = vec3(w*2.3,seed+float(i)*5.0); ask[6+i] = vec3(w*6.1,seed+float(i)*9.0);
          }
          answer(9);
          float nA = got[0], nB = got[1], nC = got[2];
          float e = clamp(2.4*px,0.012,0.2);
          float sea = cut(0.09,e,0.56*nA+0.46*nB+rag);
          float deep = cut(0.02,e,0.3*nA-0.5*nB+0.5*nC+rag);
          float pale = cut(0.3,e,0.8*nC-0.3*nA+1.6*rag);
          vec3 low = mix(dc,cDay2,0.8);
          dc = mix(dc, mix(dc*(1.0+0.07*pale),mix(low,cDay2*0.8,0.62*deep),sea), most);
          float ray = 0.0;
          for (int i = 0; i < 3 * one; i++) {
            float d = young[i].x, size = young[i].y, reach = 0.13 + 0.62*sat(0.62*got[3+i] + 0.5*got[6+i]);
            ray = max(ray, cut(0.0,0.05,reach*size-d) * (1.0-0.75*sat(d/(reach*size+1e-3))));
            ray = max(ray, 1.3*cut(0.0,0.012+px,0.034*size-d));
          }
          dc *= 1.0 + 0.2*ray*most;
          float relief = 0.0;
          for (int i = 0; i < 5 * one; i++) {
            float f = float(i), scale = 1.7 * exp2(1.06 * f);
            relief += basin(disk + 3.1 * f, scale, 0.5 + 0.04 * f, px) * (1.0 - 0.1 * f) * (1.0 - 0.12 * f * sea);
          }
          relief *= 1.0 + 0.5 * (1.0 - sat(lam)); // (longer shadows near the night)
          float k = clamp(relief*craterK,-0.8,0.42);
          dc *= 1.0+k;
          nightC *= 1.0 + most*(0.05-sea*0.24) + k*0.42;
        }
        #endif
        float lights = 0.0, spec = 0.0;
        #ifndef ROCK
        {
          vec3 q = rotM * n;
          vec3 dq = q - hotDir;
          // Project a pixel onto the coast. A fixed height threshold
          // turned into steps on small globes, especially near the limb.
          float footprint = 1.0 / (max(invAA, 1.0) * (0.26 + 0.74 * n.z));
          float h, shore, shelf = 0.0;
          vec3 geo = vec3(0.0);
          #ifdef MAP
          askFive(0, q * 11.0 + 3.0);
          #else
          askFive(0, q * surfScale + seed);
          #endif
          #ifdef CHART
          answer(5);
          #else
          vec3 sun = rotM * L3, q2 = normalize(q + sun * 0.022), wq = q, wq2 = q2;
          float low = wind(q, wq, wq2);
          ask[5] = q * 21.0 + 5.0; ask[6] = q * surfScale * 1.7 + 7.0 + seed; ask[7] = vec3(q.x + 0.5 * q.y, q.y * 2.4, q.z) * 5.2 + seed; ask[8] = q * 5.0 + 17.0;
          ask[9] = q * 2.6 + 41.0; ask[10] = q * 13.0 + 3.0; ask[11] = ask[10] + sun * 0.3; ask[12] = q * 7.0; ask[13] = q * 11.0 + 5.0 + seed;
          askCloud(19, q2, wq2); askCloud(14, q, wq); // (the shade needs only its first three)
          answer(22);
          #endif
          #ifdef MAP
          {
            vec4 drawn = textureLod(map, vec2(atan(q.x, q.z) * 0.15915494 + 0.5, asin(clamp(q.y, -1.0, 1.0)) * 0.31830989 + 0.5), 0.0);
            geo = drawn.rgb; shelf = drawn.a;
            // The outline is drawn. Noise only gives it bays and headlands.
            h = (geo.r - 0.5) * 0.9 + 0.3 * five(0);
            shore = clamp(13.0 * footprint, 0.03, 0.3);
          }
          #else
          {
            h = five(0) + hotLand * exp(-dot(dq, dq) * hotR2inv * 0.02);
            shore = clamp(2.5 * abs(surfScale) * footprint, 0.012, 0.15);
            shelf = 0.75 * smoothstep(landLevel - 0.3, landLevel + 0.02, h);
          }
          #endif
          float land = smoothstep(landLevel - shore, landLevel + shore, h);
          #ifdef CHART
            // A graticule fixed to the rotating drawing. Foreshorten
            // longitude and filter lines as they converge at a pole.
            float stepRad = 6.28318530718 / meridians;
            float belt = length(q.xz);
            vec2 angles = vec2(atan(q.x, q.z + 1e-8), asin(clamp(q.y,-1.0,1.0)));
            vec2 gap = abs(fract(angles / stepRad + 0.5) - 0.5) * stepRad * vec2(belt,1.0);
            float aa = min(0.12, footprint);
            vec2 hair = 1.0 - smoothstep(vec2(0.001),vec2(0.009 + 1.23 * aa),gap);
            float line = max(hair.y,hair.x * smoothstep(aa,aa*4.0,stepRad*belt));
            dc = mix(cOcean,cLand,land) * (0.83 + 0.34 * sat(lam));
            dc += gridInk * line * (0.37 + 0.14 * n.z);
            nightC = dc * 0.83;
          #else
            // Brushed on: broad country in two greens that grade into each other, a few long strokes over it, and hills
            // where the ground is high. Small patches of one size all over make it a lizard's back.
            float px3 = clamp(6.0 * footprint, 0.02, 0.3), grain = 0.2 * got[5];
            float h2 = got[6] + 0.5 * grain, stroke = got[7] + grain;
            vec3 ground = mix(cLand, cLand2, 0.18 + 0.5 * smoothstep(-0.5, 0.6, h2) + 0.26 * cut(0.26, px3, stroke + 0.4 * h2));
            ground *= 1.0 - 0.1 * cut(0.42, px3, -stroke - 0.2 * h2);
            #ifdef MAP
            {
              float arid = geo.g + 0.34 * got[8] + 0.7 * grain;
              ground = mix(ground, cField, cut(0.34, px3 * 2.0, arid) * 0.5 + cut(0.58, px3, arid) * 0.36);
              ground *= 1.0 + 0.07 * cut(0.74, px3, arid + 0.2 * stroke);
              ground = mix(ground, cCloud * 0.96, cut(0.48, px3, geo.b + 0.1 * h2));
            }
            #else
            ground = mix(ground, cField, cut(landLevel + 0.33, px3, h + 0.5 * grain) * 0.5); // high inland: ochre
            #endif
            float high = smoothstep(0.1, 0.5, got[9]), hill = got[10] - got[11];
            ground *= 1.0 + high * (0.12 * cut(0.24, px3, hill) - 0.1 * cut(0.24, px3, -hill));
            #ifdef FIELDS
            {
              vec3 gf = q * fieldScale, cf = floor(gf), ff = fract(gf);
              float hv = hash13(cf + 2.3);
              vec3 fc = hv < 0.34 ? cLand : hv < 0.62 ? cLand2 : hv < 0.86 ? cField : mix(cLand, cField, 0.5);
              ground = mix(ground, fc * (0.9 + 0.2 * hash13(cf + 8.1)), fieldK * 0.8);
              vec3 e3 = min(ff, 1.0 - ff);
              float ed = min(min(e3.x, e3.y), e3.z);
              float isRoad = step(0.55, hash13(cf + 4.4));
              ground = mix(ground, cRoad, fieldK * isRoad * (1.0 - smoothstep(roadW * 0.5, roadW, ed)));
            }
            #endif
            // deep water, lighter toward the light and in broad currents, turning to turquoise over the shelf off the coasts
            vec3 sea = cOcean * (0.62 + 0.5 * smoothstep(-0.1, 0.95, lam)) * (1.0 + 0.16 * cut(0.06, px3 * 2.0, got[9] + 0.25 * got[12]) - 0.12 * cut(0.2, px3 * 2.0, -got[9] - 0.3 * got[12]));
            vec3 shoal = vec3(cAtm.r * 0.4, cAtm.g * 1.7, cAtm.b * 0.92);
            sea = mix(sea, mix(cOcean, shoal, 0.6), 0.55 * cut(0.3, 0.12, shelf + 0.1 * got[12]) + 0.35 * cut(0.62, 0.08, shelf + 0.1 * got[12]));
            vec3 surf = mix(sea, ground, land);
            #ifdef FIELDS
            {
              float rv = abs(snoise(q * 38.0 + got[13] * 0.7 + seed));
              surf = mix(surf, cOcean * 1.1, riverK * land * (1.0 - smoothstep(riverW, riverW * 1.6, rv)));
            }
            #endif
            // A thin veil with the cloud proper inside it, both cut out, and a little shade thrown on the ground.
            float cl = cloudAt(14, q, low) + 0.1 * got[17] + 0.06 * got[18], cs = cloudAt(19, q2, low);
            float edge = clamp(3.4 * abs(cloudScale) * footprint, 0.012, 0.16), bar = 0.62 - 0.42 * min(cloudK, 1.0);
            float veil = cut(bar - 0.11, edge, cl), cloud = cut(bar + 0.03, edge, cl) * sat(cloudK * 1.6);
            surf *= 1.0 - 0.3 * smoothstep(bar - 0.02, bar + 0.1, cs) * sat(cloudK * 1.6);
            float sunny = smoothstep(0.08, 0.72, lam);
            vec3 cloudC = mix(cCloudSh, cCloud, sunny * (0.72 + 0.28 * cut(bar + 0.16, edge * 2.0, cl)));
            dc = surf * (0.8 + 0.32 * sat(lam));
            dc = mix(dc, cAtm * (0.62 + 0.3 * sat(lam)), 0.04 + 0.4 * (1.0 - n.z) * (1.0 - n.z));
            dc = mix(dc, mix(cCloudSh, cCloud, 0.4 * sunny), veil * 0.42 * sat(cloudK * 1.6));
            dc = mix(dc, cloudC, cloud);
            nightC = mix(cNight * (0.8 + 0.3 * land), cNight * 1.5 + cCloudSh * 0.06, cloud * 0.6);
            spec = pow(sat(dot(n, glintH)), 70.0) * (1.0 - land) * (1.0 - cloud) * glintK;
            // cities: one candidate point per cell of a 3D lattice on the sphere, kept on land near the coast
            float coast = land * (1.0 - smoothstep(landLevel + 0.01, landLevel + 0.16, h));
            float hot = exp(-dot(q - hotDir, q - hotDir) * hotR2inv) * hotK;
            vec3 g = q * cityScale, cc = floor(g), f = fract(g);
            vec3 o = hash33(cc) * 0.6 + 0.2;
            float keep = step(hash13(cc + 5.1), coast * 0.85 + hot * 1.4);
            float d = length(f - o) * pxCell;   // px from the point (pxCell: px per cell, from the CPU)
            float b = 0.45 + 0.9 * hash13(cc + 9.7) + hot * 1.6;
            lights = keep * b * sat(1.6 - d) * (1.0 - cloud * 0.7);
            // a finer grid of fainter lights in the hot cluster: the town seen from orbit
            vec3 g2 = q * cityScale * 3.0, c2 = floor(g2), f2 = fract(g2);
            float d2 = length(f2 - (hash33(c2 + 3.3) * 0.6 + 0.2)) * pxCell * 3.0;
            float fine = step(hash13(c2 + 1.7), hot * 0.9) * (0.6 + 0.8 * hash13(c2 + 4.2)) * sat(1.3 - d2);
            lights += fine;
            dc = mix(dc, cSpeck, speckK * sat(fine + keep * hot * sat(1.6 - d)));
          #endif
        }
        #endif
        // the near side of the ring throws its shadow on the globe, a little farther from the light than itself
        #ifdef RING
        dc *= 1.0 - 0.5 * ringAt(p + Lxy * 0.075 * (0.4 + n.z), 1.0).a;
        #endif
        vec3 col = mix(nightC, dc, day);
        col += cCity * lights * cityK * (1.0 - day);
        col += cWarm * spec * day;
        // the atmosphere seen through, a band inside the limb as thick as the glow outside it
        float inside = (1.0 - rr) * invAtm;
        float fres = exp(-inside * 1.4);
        col += cAtm * fres * (nightAtm * 0.7 + 0.6 * day);
        // the lit air seen edge on: a crescent with a clean inner edge, widest toward the light
        float lune = smoothstep(0.0, 0.03 + 2.0 / invAA, length(p + Lxy * atm * 0.62) - (1.0 - atm * 0.5));
        col = mix(col, cAtm * 0.5 + cWarm * 0.42, lune * day * 0.34);
        float crescent = exp(-inside * 2.4) * (rimFloor + (1.0 - rimFloor) * smoothstep(0.1, 0.97, dot(dir, Lxy)));
        col += mix(cAtm * 0.3, cWarm, day) * crescent * rimK;
        body = vec4(col * cov, cov);
      }
      #ifdef RING
      vec4 c = over(ringAt(p, 1.0), over(body, over(glow, ringAt(p, 0.0) * (1.0 - cov))));
      #else
      vec4 c = over(body, glow);
      #endif
      fragColor = c * (alpha * clipMask(vPx, clip));
    }`, {
    clip: { value: new THREE.Vector4() },
    lows: { value: Array.from({ length: LOWS }, () => new THREE.Vector4(0, 1, 0, 0)) }, lowR: { value: new Float32Array(LOWS).fill(1e3) }, driftCS: { value: new THREE.Vector2(1, 0) }, one: { value: 1 },
    rimFloor: f1(0.03), glowFloor: f1(0.05), nightAtm: f1(0.12),
    fieldK: f1(), fieldScale: f1(300), roadW: f1(0.02), riverK: f1(), riverW: f1(0.01), hotLand: f1(), speckK: f1(), cField: v3(), cRoad: v3(), cSpeck: v3(),
    landLevel: f1(0.05), surfScale: f1(1.6), cloudK: f1(), cloudScale: f1(2.2), cityK: f1(), cityScale: f1(60), hotK: f1(), hotR2inv: f1(400), glintK: f1(), pxCell: f1(10),
    map: { value: null }, meridians: f1(), gridInk: v3(), cLand: v3(), cLand2: v3(), cOcean: v3(), cCloud: v3(), cCloudSh: v3(), cCity: v3(), hotDir: v3(), glintH: v3(), rotM: { value: new THREE.Matrix3() },
    pc: v2(), invR: f1(), r: f1(), atm: f1(0.08), invAtm: f1(12.5), soft: f1(0.12), invSoft2: f1(4), invAA: f1(1), invAAr: f1(1), Lxy: { value: new THREE.Vector2(0, -1) }, bandK: f1(0.3), craterK: f1(), seed: f1(), ringIn: f1(1.4), ringOut: f1(2.1), ringInvTilt: f1(4), ringK: f1(), alpha: f1(1), rimK: f1(1), glowK: f1(1),
    L3: v3(), cDay: v3(), cDay2: v3(), cNight: v3(), cAtm: v3(), cWarm: v3(), cRing: v3(), ringCS: { value: new THREE.Vector2(1, 0) },
  });
}

/** A filled polygon (up to MAX_POLY points, screen px) by its signed distance: AA edges, optionally lit like a mark. */
export const MAX_POLY = 64;
export function polyPass() {
  return new QuadPass(/* glsl */ `
    in vec2 vPx; in vec2 vQ;
    uniform vec2 pts[${MAX_POLY}]; uniform int n; uniform vec3 col, col2, rimC; uniform float lit, invEdge, alpha, add, rimW;
    uniform vec2 L, cen, invHalf; uniform vec4 clip;
    out vec4 fragColor;
    ${CLIP_GLSL}
    void main() {
      vec2 p = vPx;
      float d = 1e20, s = 1.0; vec2 best = vec2(0.0, -1.0);
      int j = n - 1;
      for (int i = 0; i < ${MAX_POLY}; i++) {
        if (i >= n) break;
        vec2 a = pts[i], b = pts[j];
        vec2 e = b - a, w = p - a;
        vec2 q = w - e * clamp(dot(w, e) / max(dot(e, e), 1e-9), 0.0, 1.0);
        float qq = dot(q, q);
        if (qq < d) { d = qq; best = q; }
        bool c1 = p.y >= a.y, c2 = p.y < b.y, c3 = e.x * w.y > e.y * w.x;
        if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s;
        j = i;
      }
      float sd = s * sqrt(d);
      vec2 nrm = s * best / max(sqrt(d), 1e-5); // outward
      float A = sat(0.5 - sd * invEdge); // invEdge = 1 / (AA + feather), from the CPU
      vec3 c = col;
      if (lit > 0.0) {
        vec2 qn = (p - cen) * invHalf;
        float g = dot(qn, L);
        c = mix(c, col2, (1.0 - smoothstep(-0.62, 0.28, g)) * lit);
        float band = 1.0 - smoothstep(0.0, rimW, -sd);
        c += rimC * band * sat(dot(nrm, L) * 1.3) * lit * (1.0 - min(c, vec3(1.0)) * 0.5);
      }
      A *= alpha * clipMask(vPx, clip);
      if (A <= 0.0) discard;
      fragColor = vec4(c * A, A * (1.0 - add));
    }`, {
    pts: { value: Array.from({ length: MAX_POLY }, () => new THREE.Vector2()) }, n: f1(0), col: v3(), col2: v3(), rimC: v3(), lit: f1(), invEdge: f1(1), alpha: f1(1), add: f1(), rimW: f1(3),
    L: v2(), cen: v2(), invHalf: v2(), clip: { value: new THREE.Vector4() },
  });
}

/** The previous scene's frame (f.under) through a mask: kind 0 circle (cx, cy, r, feather), 1 a straight wipe
 * (a point on the edge, the edge's normal; feather). `keep` 'outside' shows it outside the circle / ahead of the
 * edge (the new scene opens through it), 'inside' within. Full frame, premultiplied over. */
export function underPass() {
  return new QuadPass(/* glsl */ `
    in vec2 vPx; in vec2 vQ;
    uniform sampler2D under; uniform vec4 m; uniform vec2 nrm; uniform float kind, inside, invW, invHh, feather;
    out vec4 fragColor;
    void main() {
      vec4 c = texture(under, vec2(vPx.x * invW, 1.0 - vPx.y * invHh));
      float d = kind < 0.5 ? distance(vPx, m.xy) - m.z : dot(vPx - m.xy, nrm);
      float k = smoothstep(-feather, feather, d);
      if (inside > 0.5) k = 1.0 - k;
      fragColor = vec4(c.rgb * k, k);
    }`, { under: { value: null }, m: { value: new THREE.Vector4() }, nrm: v2(), kind: f1(), inside: f1(), invW: f1(1 / W), invHh: f1(1 / H), feather: f1(1) });
}

/** For Stage.begin's look at the edges. `open` takes the alpha of an emptied frame to zero and leaves its colour.
 * `read` then reads the outermost row or column of the drawn frame into one pixel for each side (left, right, top,
 * bottom): the share of it nothing covered, where that starts from the left or the top, and how many pixels in it goes. */
export function edgePasses() {
  const open = new QuadPass('out vec4 fragColor; void main() { fragColor = vec4(0.0); }', {});
  open.mat.blendSrc = THREE.ZeroFactor; open.mat.blendDst = THREE.OneFactor;
  open.mat.blendSrcAlpha = THREE.ZeroFactor; open.mat.blendDstAlpha = THREE.ZeroFactor;
  const read = new QuadPass(/* glsl */ `
    uniform sampler2D source;
    out vec4 fragColor;
    bool bare(ivec2 p) { return texelFetch(source, p, 0).a < 0.8; }
    void main() {
      ivec2 size = textureSize(source, 0), far = size - 1;
      int side = int(gl_FragCoord.x);
      bool tall = side < 2;
      ivec2 from = side == 0 || side == 2 ? ivec2(0, far.y) : side == 1 ? far : ivec2(0);
      ivec2 along = tall ? ivec2(0, -1) : ivec2(1, 0);
      ivec2 inward = side == 0 ? ivec2(1, 0) : side == 1 ? ivec2(-1, 0) : side == 2 ? ivec2(0, -1) : ivec2(0, 1);
      int n = tall ? size.y : size.x, count = 0, first = 0, deep = 0;
      for (int i = 0; i < n; i++) if (bare(from + along * i)) { if (count == 0) first = i; count++; }
      if (count > 0) for (; deep < 255; deep++) if (!bare(from + along * first + inward * deep)) break;
      fragColor = vec4(float(count) / float(n), float(first) / float(n), float(deep) / 255.0, count > 0 ? 1.0 : 0.0);
    }`, { source: { value: null } }, true);
  read.place(2, 0.5, [2, 0], [0, 0.5]);
  return { open, read, rt: new THREE.WebGLRenderTarget(4, 1, { depthBuffer: false }) };
}

/** Copy only the reflected strip from the active frame before blending it back.
 * The two half axes follow the camera, so the mirror line rolls with the floor. */
export function reflectionPasses() {
  const grab = new QuadPass(/* glsl */ `
    in vec2 vQ;
    uniform sampler2D source;
    uniform vec2 foot, across, down, size;
    uniform float arc;
    out vec4 fragColor;
    void main() {
      float d = 0.5 + 0.5 * vQ.y;
      if (arc > 0.0) d += arc * (1.0 - sqrt(max(0.0, 1.0 - vQ.x * vQ.x)));
      vec2 p = foot + across * vQ.x - down * d;
      vec2 uv = p / size;
      float edge = min(min(p.x, size.x - p.x), min(p.y, size.y - p.y));
      fragColor = vec4(texture(source, vec2(uv.x, 1.0 - uv.y)).rgb, smoothstep(0., 4., edge));
    }`, { source: { value: null }, foot: v2(), across: v2(), down: v2(), size: v2(), arc: f1() }, true);
  const glaze = new QuadPass(/* glsl */ `
    in vec2 vPx; in vec2 vQ;
    uniform sampler2D strip;
    uniform float strength, blur, arc;
    uniform vec4 water;
    ${CLIP_GLSL}
    uniform vec4 clip;
    out vec4 fragColor;
    void main() {
      float d = 0.5 + 0.5 * vQ.y;
      float cover = 1.0;
      if (arc > 0.0) {
        // The grab starts at the rim at each x. Place it back below that
        // same curve, fading a pixel at the edge during a slow camera move.
        d = d * (1.0 + arc) - arc * sqrt(max(0.0, 1.0 - vQ.x * vQ.x));
        cover = smoothstep(0.0, max(fwidth(d), 0.00001), d);
        d = clamp(d, 0.0, 1.0);
      }
      vec2 uv = vec2(0.5 + 0.5 * vQ.x, 1.0 - d);
      if (water.y > 0.0) {
        // Local coordinates follow the water when the camera moves. Close
        // to shore the same waves are tighter and the displacement dies out.
        float t = water.x;
        vec2 p = vec2(uv.x * water.y * 0.024, water.z * log(1.0+d) * 0.25);
        float a = snoise(p + vec2(0.33, 0.71)*t);
        float b = snoise(p*vec2(0.52,0.63) - vec2(0.59, 0.29)*t);
        float k = smoothstep(0.0,0.14,d) * (0.4 + d);
        uv += k * vec2((a+0.48*b)*water.w*12.0, b*0.094+a*0.05);
      }
      vec2 r = blur * d / vec2(textureSize(strip, 0));
      vec4 s = texture(strip, uv) * 0.32;
      s += (texture(strip, uv + r) + texture(strip, uv - r)
          + texture(strip, uv + vec2(r.x, -r.y)) + texture(strip, uv + vec2(-r.x, r.y))) * 0.17;
      float a = strength * cover * s.a * (1.0 - smoothstep(0.0, 1.0, d)) *
                (1.0 - smoothstep(0.68, 1.0, abs(vQ.x))) * clipMask(vPx, clip);
      fragColor = vec4(s.rgb * a, a);
    }`, { strip: { value: null }, strength: f1(), blur: f1(), arc: f1(), clip: { value: new THREE.Vector4() }, water: { value: new THREE.Vector4() } });
  return { grab, glaze };
}
