// Put the existing 2D drawings in a three.js set. They stay flat.
// The set, lens, motion through space and lights belong to the scene.
import * as THREE from 'three';
import { makeRT, SCALE } from '../engine/gl';
import { lerp } from '../engine/util';
import type { Pt } from './art';
import { cam, type Path } from './motion';
import { endOn, walkTo, type BodyPart, Squirrel, type SquirrelSpec, type SqDrawOpts, type SqPose } from './squirrel';
import type { Stage } from './stage';
import type { Solid } from './contact';

/** Combine guides from a whole performance. The rectangle stays
 * fixed through a turn or a jump. Store four numbers, not a pose
 * per sample. Also works with hand-made drawings and attachments. */
export class DrawingBounds {
  private left = Infinity;
  private top = Infinity;
  private right = -Infinity;
  private bottom = -Infinity;

  private include([x, y]: Pt, r: number) {
    this.left = Math.min(this.left, x - r);
    this.top = Math.min(this.top, y - r);
    this.right = Math.max(this.right, x + r);
    this.bottom = Math.max(this.bottom, y + r);
  }

  add(parts: readonly BodyPart[]) {
    for (const { a, b, r, endRadius, outline } of parts) {
      if (outline) for (const point of outline) this.include(point, 0);
      else {
        this.include(a, r);
        if (b) this.include(b, endRadius ?? r);
      }
    }
    return this;
  }

  /** Pass directly to cutout or save these three options for setup.
   * Round outwards in preview texels, even at fractional resolution. */
  fit({ margin = 20, res = 1 } = {}) {
    if (!Number.isFinite(this.left + this.top + this.right + this.bottom))
      throw Error('Measure at least one drawing with finite bounds');
    if (!(margin >= 0 && res > 0 && Number.isFinite(margin + res)))
      throw Error('Use a non-negative margin and positive resolution');
    const origin: Pt = [Math.ceil(margin - this.left), Math.ceil(margin - this.top)];
    const span = (n: number) => Math.ceil(Math.max(1, Math.ceil(n * res)) / res);
    const size: Pt = [span(this.right + margin + origin[0]), span(this.bottom + margin + origin[1])];
    return { size, origin, res };
  }
}

export interface CutoutOptions {
  /** Drawing area in rig units. Leave room for the whole action. */
  size?: Pt;
  /** The foot or other pivot, from the top left of the drawing. */
  origin?: Pt;
  /** Texture pixels per drawing unit at 1x. E.g. .5 for a small figure. */
  res?: number;
  /** A fixed layer for neighbours that stay in the same order. */
  order?: number;
  /** Occlude other artwork with solid ink. Use false for lights, veils
   * and distant decorations that never cross another moving drawing. */
  occlude?: boolean;
  castShadow?: boolean;
  /** Participate in the world's distance haze. Automatic on DepthStage. */
  fog?: boolean;
}
type Dressing = Omit<SqDrawOpts, 'scale' | 'depth' | 'screen' | 'clip'>;

const soleMark = () => ({
  ground: new THREE.Vector3(),
  normal: new THREE.Vector3(0, 1, 0),
  at: new THREE.Vector3(),
  lift: Infinity,
  /** On a stair: how far its shadow lies ahead of the heel. */
  inset: undefined as number | undefined,
});

// The colour pass, opaque prepass and floor reflection share one
// surface under a planted foot. All distances are measured on paper.
export const plantDepth = `
uniform vec4 plantN, plantF;
uniform vec3 toeZ;
#ifdef MIRROR
  uniform float plantBias;
#endif
#ifdef MIRROR
  float eyeScale;
  // Reflecting the shifted surface doubles its slope. Spread a big
  // change over enough rows that adjacent triangles cannot fold
  // back over one another and double the brightness of a thin edge.
  float taper(vec4 mark, float depth) {
    vec2 d = paper - mark.xy;
    float span = max(98.,3.9*abs(depth*eyeScale));
    return 1.-smoothstep(30.,30.+span,abs(d.y+d.x*mark.w));
  }
  float coverage(vec4 mark,float depth) {
    return 1. - smoothstep(toeZ.z == 0. ? 46. : 66.,102.,abs(paper.x-mark.x));
  }
#else
  float coverage(vec4 mark, float depth) {
    vec2 d = paper - mark.xy;
    float dy = d.y + d.x * mark.w + 16.;
    float sole = depth < 0. ? 1. : clamp(1. + min(0.,dy - .25) * 1.38,0.,1.);
    return sole * (1. - smoothstep(66.,98.,abs(d.x))) * (1. - smoothstep(30.,106.,abs(d.y)));
  }
#endif
float stepZ() {
  vec2 along = (vec2(paper.x) - vec2(plantN.x,plantF.x)) * toeZ.z;
  vec2 dz = toeZ.xy * clamp(along,-9.,66.) * toeZ.z;
  float n = plantN.z + dz.x, f = plantF.z + dz.y;
  #ifdef MIRROR
    n += plantBias; f += plantBias;
  #endif
  float a = coverage(plantN, n), b = coverage(plantF, f);
  // Blend the nearer patch over the farther where the shins cross.
  bool nearN = n < f;
  #ifdef MIRROR
    n *= taper(plantN,n);
    f *= taper(plantF,f);
  #endif
  return nearN ? mix(b * f, n, a) : mix(a * n, f, b);
}
`;

// Colour and the depth prepass sample one illustration. Where a planted
// step lies off the card, give the ink under the ankle the plant's
// depth. A plain rectangle can be hidden by its own supporting floor.
// Keep xy and perspective-correct UVs exactly as drawn.
function onFoot(m: THREE.MeshBasicMaterial, near: THREE.Vector4, far: THREE.Vector4, gradients: THREE.Vector3) {
  const before = m.onBeforeCompile,
    key = m.customProgramCacheKey();
  m.customProgramCacheKey = () => key + '-foot';
  m.onBeforeCompile = (s, r) => {
    before.call(m, s, r);
    s.uniforms.plantN = { value: near };
    s.uniforms.plantF = { value: far };
    s.uniforms.toeZ = { value: gradients };
    s.vertexShader =
      'varying vec2 paper;\n' +
      s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\npaper = position.xy;');
    s.fragmentShader =
      `
      varying vec2 paper;
      ${plantDepth}
    ` +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        '#include <opaque_fragment>\ngl_FragDepth = gl_FragCoord.z + gl_FragCoord.w * stepZ();'
      );
  };
  m.needsUpdate = true;
}

// These textures already contain colour multiplied by coverage.
// Give them only their share of the air. Otherwise an antialiased
// edge doubles the haze and an additive glow becomes a solid blob.
export const inkFog = THREE.ShaderChunk.fog_fragment.replace('fogColor,', 'fogColor * gl_FragColor.a,');

export class Cutout {
  private depthN = new THREE.Vector4();
  private depthF = new THREE.Vector4();
  private toeZ = new THREE.Vector3();
  private walking = false;
  private plantBias = { value: 0 };
  private bias = 0;
  /** This sample's walk: the view it was asked in, where each foothold in profile meets the floor (N, F), a floor that
   * bends (its height and, in `up`, its slope), and its lens in card space with its depth scale. */
  private walked?: 'side' | 'front' | 'away';
  private floors: Pt = [0, 0];
  private bends?: (x: number, z: number, up: THREE.Vector3) => number;
  private lensAt = new THREE.Vector4();

  /** Shader inputs borrowed by a floor reflection. */
  footUniforms() {
    return {
      plantBias: this.plantBias,
      plantN: { value: this.depthN },
      plantF: { value: this.depthF },
      toeZ: { value: this.toeZ },
    };
  }

  /** Forget the last step before reusing the card for other drawings.
   * DepthStage.begin does this for every sample, including seeks. */
  rest() {
    this.up.set(0, 1, 0);
    this.depthN.z = this.depthF.z = 0;
    this.toeZ.set(0, 0, 0);
    this.walked = undefined;
    this.plantBias.value = this.bias = 0;
    for (const sole of this.soles) {
      sole.lift = Infinity;
      sole.inset = undefined;
    }
  }

  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  readonly image: THREE.WebGLRenderTarget;
  private x: number;
  private y: number;
  private res: number;
  private w: number;
  private h: number;
  private depthInk?: THREE.MeshBasicMaterial;
  private inspection?: Uint16Array;
  private lens = cam();
  private v = new THREE.Vector3();
  private u = new THREE.Vector3();
  private inv = new THREE.Matrix4();
  private turned = new THREE.Matrix4();
  private normals = new THREE.Matrix3();
  /** Up from the support under the body, in world space. */
  readonly up = new THREE.Vector3(0, 1, 0);
  private step = new THREE.Vector3();
  /** After walk() or drawing a climb, ground is the support and at the sole above it,
   * in world space. Use at for an obstacle check. lift is in drawing
   * units. Stable objects, overwritten at every sample. */
  readonly soles = [soleMark(), soleMark()] as const;

  /** height is the standing squirrel's height in world units. The
   * default rectangle includes the tail on either side and a hop. */
  constructor(height: number, o: CutoutOptions = {}) {
    const [w, h] = o.size ?? [1080, 768];
    this.res = o.res ?? 1;
    [this.x, this.y] = o.origin ?? [w / 2, h - 65];
    if (!(height > 0 && w > 0 && h > 0 && (o.res ?? 1) > 0))
      throw Error('A cutout needs positive dimensions and resolution');
    const pixels = SCALE * this.res;
    this.image = makeRT(w, h, { depthBuffer: false, pxScale: pixels });
    // makeRT rounds to whole texels. Use the same logical size as
    // Stage.target, so the drawing's pivot stays exactly on the mesh.
    this.w = this.image.width / pixels;
    this.h = this.image.height / pixels;
    // The Stage has already shaded and premultiplied the drawing in
    // linear HDR. Preserve it through the engine's single post pass.
    const material = new THREE.MeshBasicMaterial({
      map: this.image.texture,
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      toneMapped: false,
      fog: o.fog ?? false,
      alphaTest: 0.01,
    });
    material.forceSinglePass = true;
    // Stage lights can have zero alpha and positive RGB. Keep these
    // additive pixels visible, but let the ordinary alpha test omit
    // them in the shadow pass.
    material.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader
        .replace('#include <fog_fragment>', inkFog)
        .replace(
          '#include <alphatest_fragment>',
          'if (diffuseColor.a < alphaTest && max(max(diffuseColor.r, diffuseColor.g), diffuseColor.b) < .0001) discard;'
        );
    };
    const plane = new THREE.PlaneGeometry(this.w, this.h).translate(this.w / 2 - this.x, this.y - this.h / 2, 0);
    this.mesh = new THREE.Mesh(plane, material);
    this.mesh.scale.setScalar(height / 520);
    this.mesh.castShadow = o.castShadow ?? true;
    this.mesh.renderOrder = o.order ?? 0;
    // A transparent queue sorts whole rectangles. Two turning drawings
    // can switch sides halfway across their pictures. Stamp solid ink
    // into the opaque pass first, sharing geometry and texture. The
    // colour pass still blends subpixel edges, holes and additive light.
    if (o.occlude !== false) {
      this.depthInk = new THREE.MeshBasicMaterial({
        map: this.image.texture,
        side: THREE.DoubleSide,
        alphaTest: 0.998,
        colorWrite: false,
        toneMapped: false,
        fog: false,
      });
      this.mesh.add(new THREE.Mesh(plane, this.depthInk));
    }
  }

  /** Cast once at setup. Size the artwork for its live surface.
   * Share one actor if several figures have the same design and size. */
  actor(spec: SquirrelSpec) {
    return new Squirrel(spec, { height: 520 * this.res });
  }

  /** Optional. Follow the camera's yaw only. A tilted camera cannot
   * tip the feet into the floor. Choose face and view in the pose. */
  upright(camera: THREE.Camera) {
    const d = camera.getWorldDirection(this.v).negate();
    const parent = this.mesh.parent;
    if (parent) {
      parent.updateWorldMatrix(true, false);
      d.transformDirection(this.inv.copy(parent.matrixWorld).invert());
    }
    this.mesh.rotation.y = d.x * d.x + d.z * d.z < 1e-12 ? 0 : Math.atan2(d.x, d.z);
    return this;
  }

  /** For a real touch, turn the drawing around its foot so it contains
   * the target. Its +X (or -X for face -1) runs toward that point.
   * Works in a parent transform too. Keep the lens clear of edge-on. */
  align(target: THREE.Vector3, face: 1 | -1 = 1) {
    const { mesh, v } = this;
    v.copy(target);
    mesh.parent?.worldToLocal(v);
    v.sub(mesh.position);
    if (v.x * v.x + v.z * v.z < 1e-12) throw Error('Choose a point away from the foot to set the heading');
    mesh.rotation.set(0, Math.atan2(-face * v.z, face * v.x), 0);
    return this;
  }

  /** Exact world contact only. A point that just lines up on screen
   * can miss the surface or penetrate it when seen from another view. */
  local(target: THREE.Vector3, tolerance = 0.01): Pt {
    const v = this.mesh.worldToLocal(this.v.copy(target));
    if (Math.abs(v.z) > tolerance) throw Error('Target off the drawing plane. Move the foot or align the cutout first.');
    return [v.x, -v.y];
  }

  /** Ray through a world target, expressed on the drawing relative to
   * the foot. Use with actor.reachTip(0,0,...xy,opts,pose) in a tap.
   * This matches the picture. Check physical clearance separately. */
  project(camera: THREE.PerspectiveCamera | THREE.OrthographicCamera, target: THREE.Vector3): Pt {
    const { mesh, v, u } = this;
    mesh.updateWorldMatrix(true, false);
    const inv = this.inv.copy(mesh.matrixWorld).invert();
    v.copy(target).applyMatrix4(inv);
    if ('isPerspectiveCamera' in camera) {
      camera.getWorldPosition(u).applyMatrix4(inv).sub(v);
    } else camera.getWorldDirection(u).transformDirection(inv);
    if (Math.abs(u.z) < 1e-9) throw new Error('The viewing ray is parallel to the cutout');
    v.addScaledVector(u, -v.z / u.z);
    return [v.x, -v.y];
  }

  /** The other direction, e.g. a world-space line from joints(0,0,...).grip. */
  point([x, y]: Pt, out = new THREE.Vector3()) {
    return this.mesh.localToWorld(out.set(x, -y, 0));
  }

  /** Check for a limb or carried prop leaving its texture. Pass local
   * drawing guides (actor.bounds at [0,0]). Include the full action. */
  clipped(parts: readonly BodyPart[], margin = 0) {
    const reports: string[] = [];
    const outside = ([x, y]: Pt, pad: number) =>
      x + this.x < pad || y + this.y < pad || x + this.x > this.w - pad || y + this.y > this.h - pad;
    for (const { name, a, b = a, r, endRadius = r, outline } of parts) {
      const cropped = outline
        ? outline.some((p) => outside(p, margin))
        : outside(a, margin + r) || outside(b, margin + endRadius);
      if (cropped && !reports.includes(name)) reports.push(name);
    }
    return reports;
  }

  /** A ground route. Path x/y are parent X/Z. Use the same view
   * and face when drawing. A planted step stays at one path distance,
   * even during a dolly. Project each sole back onto the illustration.
   * across is the unit XZ direction of picture-right at the stance.
   * Give a support, a solid, a height or a height function. Route and
   * ground can ride in moving parents. The marks are in world space. */
  walk(
    actor: Squirrel,
    path: Path,
    camera: THREE.PerspectiveCamera,
    t: number,
    start: number,
    end: number,
    {
      view = 'side',
      face = 1,
      ground = 0,
      across = [1, 0],
      stride = 140,
      gait = 'auto',
    }: {
      view?: 'side' | 'front' | 'away';
      face?: 1 | -1;
      ground?: number | ((x: number, z: number) => number) | Solid | { readonly solid: Solid };
      across?: Pt;
      stride?: number;
      /** Keep one foot down even at a pace that would normally turn into a run. */
      gait?: 'auto' | 'walk';
    } = {}
  ) {
    if (!this.walking) {
      onFoot(this.mesh.material, this.depthN, this.depthF, this.toeZ);
      if (this.depthInk) onFoot(this.depthInk, this.depthN, this.depthF, this.toeZ);
      this.walking = true;
    }
    const scale = this.mesh.scale.x;
    const { pose, x } = walkTo(t, start, end, 0, path.len, scale, stride, gait);
    const here = path.at(x);
    // Follow the actual top of a deck. The actor may stand in a
    // different moving group. Read the transform once per sample.
    const parent = this.mesh.parent;
    const deck = typeof ground === 'object' && 'solid' in ground ? ground.solid : ground;
    if (typeof deck === 'object') parent?.updateWorldMatrix(true, false);
    const e = 8 * scale;
    const floor = (x: number, z: number, up?: THREE.Vector3) => {
      if (typeof deck === 'object') return deck.topAt(x, z, parent?.matrixWorld, up);
      if (typeof deck === 'number') {
        up?.set(0, 1, 0);
        return deck;
      }
      // A painted, curved ramp can change grade under each foot.
      up?.set((deck(x - e, z) - deck(x + e, z)) / (2 * e), 1, (deck(x, z - e) - deck(x, z + e)) / (2 * e)).normalize();
      return deck(x, z);
    };
    const up = this.up;
    this.mesh.position.set(here.x, floor(here.x, here.y, up), here.y);
    this.mesh.updateWorldMatrix(true, false);
    if (parent) this.normals.getNormalMatrix(parent.matrixWorld);
    const yaw = this.mesh.rotation.y;
    const grade = (face * (up.x * Math.cos(yaw) - up.z * Math.sin(yaw))) / up.y;
    if (parent) up.applyNormalMatrix(this.normals);
    // A quarter drawing unit of clearance for the filtered edge at
    // the sole. Account for the grazing angle of a low tracking lens.
    const world = this.mesh.matrixWorld,
      eye = camera.getWorldPosition(this.v);
    const height = -this.u.setFromMatrixPosition(world).sub(eye).dot(up);
    const factor = 0.5 * camera.projectionMatrix.elements[14];
    const bias = (-0.25 * factor * this.u.setFromMatrixColumn(world, 1).length()) / Math.max(0.16, height);
    this.plantBias.value = this.bias = bias;
    // One pair of transforms for both feet and both toes.
    eye.applyMatrix4(this.inv.copy(world).invert());
    this.inv.copy(this.mesh.matrix).invert();
    const rest = actor.stance(view);
    const front = endOn(view);
    this.toeZ.z = front ? 0 : face;
    this.lensAt.set(eye.x, eye.y, eye.z, factor);
    this.walked = view;
    this.bends = typeof deck === 'function' ? floor : undefined;
    let { footN, footF } = pose;
    // In perspective, depth is A + B/w. Along the projecting ray
    // w(step)/w(paper) = (eye.z - step.z) / eye.z in card space.
    // The difference varies linearly along the sole, even on a dolly.
    const markOnCard = (x: number, y: number, z: number) => {
      const p = this.step.set(x, y, z).applyMatrix4(this.inv);
      if (Math.abs(eye.z - p.z) < 1e-9) throw Error('Viewing ray parallel to the walking card');
      const k = p.z / (eye.z - p.z);
      return { u: p.x + (p.x - eye.x) * k, v: -p.y - (p.y - eye.y) * k, depth: k * factor };
    };
    const foot = (i: 0 | 1, plant: Pt | null | undefined, lift: number): Pt => {
      const at = path.at(x + (plant?.[0] ?? 0) * scale);
      const heel = face * rest[i];
      const u0 = at.x + heel * scale * across[0],
        z0 = at.y + heel * scale * across[1];
      const mark = this.soles[i];
      const y = floor(u0, z0, mark.normal);
      mark.ground.set(u0, y, z0);
      if (parent) mark.normal.applyNormalMatrix(this.normals);
      mark.lift = front ? lift : -(plant?.[1] ?? 0);
      if (parent) mark.ground.applyMatrix4(parent.matrixWorld);
      mark.at.set(u0, y + scale * mark.lift, z0);
      if (parent) mark.at.applyMatrix4(parent.matrixWorld);
      const { u, v, depth } = markOnCard(u0, y + scale * mark.lift, z0);
      this.floors[i] = front ? 0 : v + mark.lift;
      const d = i ? this.depthF : this.depthN;
      d.set(u, 16 - v, depth - bias, grade * face);
      this.toeZ.setComponent(i, 0);
      if (front) return [face * u, v];
      // In profile the toe recedes or approaches with the heading.
      const tx = u0 + face * 54 * scale * across[0],
        tz = z0 + face * 54 * scale * across[1];
      const toe = markOnCard(tx, floor(tx, tz) + scale * mark.lift, tz);
      const width = Math.max(16, face * (toe.u - u));
      const tilt = Math.max(-0.48, Math.min(0.48, Math.atan2(toe.v - v, width)));
      this.toeZ.setComponent(i, (face * (toe.depth - depth)) / width);
      d.w = face * Math.tan(tilt);
      if (i) footF += tilt;
      else footN += tilt;
      return [face * (u - heel), v];
    };
    const n = foot(0, pose.plantN, pose.stepN),
      f = foot(1, pose.plantF, pose.stepF);
    return front
      ? { ...pose, grade, frontSoles: [n, f] as [Pt, Pt] }
      : { ...pose, grade, plantN: n, plantF: f, footN, footF };
  }

  /** Draw any flat character or prop. The callback receives the pivot
   * in the drawing. The texture stays on the GPU between frames. */
  paint(st: Stage, draw: (x: number, y: number) => void) {
    const out = st.out,
      n = st.lit.length;
    if (!out) throw new Error('Call Stage.begin before painting a cutout');
    st.target(this.image);
    try {
      st.withCam(this.lens, () => st.withClip(null, () => draw(this.x, this.y)));
    } finally {
      st.target(out, true);
      st.lit.length = n;
    }
  }

  /** Draw a member of the ordinary cast. Give lights in drawing units
   * from the foot. The set supplies the shadow on the ground. */
  draw(st: Stage, actor: Squirrel, pose: SqPose, o: Dressing = {}) {
    this.follow(actor, pose, o);
    this.paint(st, (x, y) =>
      actor.draw(st, x, y, pose, {
        ...o,
        screen: true,
        scale: 1,
        light: o.light === false ? false : { ...o.light, contact: 0 },
        sources: o.sources?.map((s) => ({ ...s, x: x + s.x, y: y + s.y })),
      })
    );
  }

  /** Bring `soles` under the feet of this pose. draw does it, and so does a rehearsal. A walk leaves them where the view
   * it was asked in has them. When he then turns, each foot takes the place on that floor where it is drawn. On a stair
   * they lie on the treads, in the plane of the card. */
  follow(actor: Squirrel, pose: SqPose, o: Dressing = {}) {
    const { walked } = this, turned = o.view === 'front' && (walked === 'side' ? pose.turn < 2 : walked === 'front' && pose.turn > 0);
    if (!pose.treads && !turned) return;
    const { mesh, toeZ, lensAt: { x: ex, y: ey, z: ez, w: factor }, bends } = this, face = o.face ?? 1;
    mesh.updateWorldMatrix(true, false);
    const world = mesh.matrixWorld, n = this.u, at = this.step, up = this.v, back = this.inv.copy(mesh.matrix).invert();
    // How far past the card its ray meets the floor, for a point so far above it. The floor passes through the pivot. One
    // that bends is flat enough around a point near where they meet. `up` is left as its normal there, in world space.
    const along = (x: number, y: number, lift: number) => {
      let c = 0, t = 0;
      n.copy(up.copy(this.up)).transformDirection(this.turned.copy(world).transpose());
      for (let i = bends ? 4 : 0; ; i--) {
        const q = n.x * x - n.y * y;
        t = (q - n.y * lift - c) / (n.x * ex + n.y * ey + n.z * ez - q);
        if (!i) break;
        at.set((1 + t) * x - t * ex, 0, -t * ez).applyMatrix4(mesh.matrix);
        at.y = bends!(at.x, at.z, up);
        c = n.copy(up).transformDirection(this.turned.copy(mesh.matrix).transpose()).dot(at.applyMatrix4(back));
      }
      if (bends && mesh.parent) up.applyNormalMatrix(this.normals.getNormalMatrix(mesh.parent.matrixWorld));
      return t;
    };
    const depth = (t: number) => (-t / (1 + t)) * factor;
    // (between its two drawings a foot can reach a unit or two under the line from heel to toe: it gets that much more
    // room there, and the floor's reflection takes back the same)
    const { soles, side } = actor.footing(pose, o), between = pose.treads ? 0 : 4 * side * (1 - side);
    const room = this.plantBias.value = this.bias * (1 + 7 * between);
    if (!pose.treads) toeZ.z = side && face;
    for (const i of [0, 1] as const) {
      const mark = this.soles[i], plant = i ? pose.plantF : pose.plantN, [x, y, slope] = soles[i]!;
      if (pose.treads) {
        if (!plant) continue;
        mark.lift = pose.treads[i]! - y;
        mark.at.set(x, -y, 0).applyMatrix4(world);
        mark.ground.set(x, -pose.treads[i]!, 0).applyMatrix4(world);
        mark.normal.set(0, 1, 0).applyNormalMatrix(this.normals.getNormalMatrix(world));
        mark.inset = 25 * face * side;
        continue;
      }
      // (facing us a foot is as high as its step, in profile where the walk put it. The two name the feet the other way
      // round)
      const step = i ? pose.stepF : pose.stepN;
      const lift = lerp(step, plant ? this.floors[walked === 'side' ? 1 - i : i]! - plant[1] : step, side);
      const t = along(x, y, lift), z = depth(t);
      (i ? this.depthF : this.depthN).set(x, 16 - 2 * between - y, z - room, slope);
      mark.lift = lift;
      mark.normal.copy(up);
      toeZ.setComponent(i, (depth(along(x + 54 * face, y + 54 * face * slope, lift)) - z) / (54 * face));
      mark.at.set((1 + t) * x - t * ex, -(1 + t) * y - t * ey, -t * ez);
      mark.ground.copy(mark.at).y -= lift;
      mark.ground.applyMatrix4(world);
      mark.at.applyMatrix4(world);
    }
  }

  /** Test only. Visit solid ink in a local rectangle after draw().
   * A single GPU readback, cropped to the region being inspected.
   * Leave this out of ordinary preview and export. */
  inspect(renderer: THREE.WebGLRenderer, min: Pt, max: Pt, visit: (x: number, y: number) => void, alpha = 0.72) {
    if (!(alpha > 0 && alpha <= 1)) throw Error('Inspect ink at a positive alpha up to 1');
    const rt = this.image,
      s = SCALE * this.res;
    const left = Math.max(0, Math.floor((min[0] + this.x) * s));
    const top = Math.max(0, Math.floor((min[1] + this.y) * s));
    const w = Math.min(rt.width, Math.ceil((max[0] + this.x) * s)) - left;
    const h = Math.min(rt.height, Math.ceil((max[1] + this.y) * s)) - top;
    if (!(w > 0 && h > 0)) return;
    const n = w * h * 4;
    if (!this.inspection || this.inspection.length < n) this.inspection = new Uint16Array(Math.ceil(n / 4096) * 4096);
    const buf = this.inspection;
    renderer.readRenderTargetPixels(rt, left, rt.height - top - h, w, h, buf);
    // For nonnegative half floats the bits have the same order as
    // their values. Read from the lower left, then return drawing Y.
    const cutoff = THREE.DataUtils.toHalfFloat(alpha);
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++)
        if (buf[4 * (i + j * w) + 3]! >= cutoff) visit((left + i + 0.5) / s - this.x, (top + h - j - 0.5) / s - this.y);
  }

  dispose(releaseImage = true) {
    this.inspection = undefined;
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.depthInk?.dispose();
    if (releaseImage) this.image.dispose();
  }
}
