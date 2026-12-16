// Put the existing 2D drawings in a three.js set. They stay flat.
// The set, lens, motion through space and lights belong to the scene.
import * as THREE from 'three';
import { makeRT, SCALE } from '../engine/gl';
import type { Pt } from './art';
import { cam, type Path } from './motion';
import { POSE, walkTo, type Squirrel, type SqDrawOpts, type SqPose } from './squirrel';
import type { Stage } from './stage';

export interface CutoutOptions {
  /** Drawing area in rig units. Leave room for the whole action. */
  size?: Pt;
  /** The foot or other pivot, from the top left of the drawing. */
  origin?: Pt;
  /** Texture pixels per drawing unit at 1x. E.g. .5 for a small figure. */
  res?: number;
  /** A fixed layer for neighbours that stay in the same order. */
  order?: number;
  castShadow?: boolean;
}
type Dressing = Omit<SqDrawOpts, 'scale' | 'depth' | 'screen' | 'clip'>;

export class Cutout {
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  readonly image: THREE.WebGLRenderTarget;
  private x: number;
  private y: number;
  private lens = cam();
  private v = new THREE.Vector3();
  private u = new THREE.Vector3();
  private inv = new THREE.Matrix4();
  private step = new THREE.Vector3();

  /** height is the standing squirrel's height in world units. The
   * default rectangle includes the tail on either side and a hop. */
  constructor(height: number, o: CutoutOptions = {}) {
    const [w, h] = o.size ?? [1080, 768];
    [this.x, this.y] = o.origin ?? [w / 2, h - 65];
    this.image = makeRT(w, h, { depthBuffer: false, pxScale: SCALE * (o.res ?? 1) });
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
      fog: false,
      alphaTest: 0.01,
    });
    material.forceSinglePass = true;
    // Stage lights can have zero alpha and positive RGB. Keep these
    // additive pixels visible, but let the ordinary alpha test omit
    // them in the shadow pass.
    material.onBeforeCompile = s => {
      s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>',
        'if (diffuseColor.a < alphaTest && max(max(diffuseColor.r, diffuseColor.g), diffuseColor.b) < .0001) discard;');
    };
    const plane = new THREE.PlaneGeometry(w, h).translate(w / 2 - this.x, this.y - h / 2, 0);
    this.mesh = new THREE.Mesh(plane, material);
    this.mesh.scale.setScalar(height / 520);
    this.mesh.castShadow = o.castShadow ?? true;
    this.mesh.renderOrder = o.order ?? 0;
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

  /** A level ground route. Path x/y are world X/Z. Use the same view
   * and face when drawing. A planted step stays at one path distance,
   * even during a dolly. Project each sole back onto the illustration.
   * The card is a direct child of the world. across is the unit XZ
   * direction of picture-right at the stance, fixed through the shot. */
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
    }: { view?: 'side' | 'front'; face?: 1 | -1; ground?: number; across?: Pt; stride?: number } = {}
  ) {
    const scale = this.mesh.scale.x;
    const { pose, x } = walkTo(t, start, end, 0, path.len, scale, stride);
    const here = path.at(x);
    this.mesh.position.set(here.x, ground, here.y);
    const rest = actor.joints(0, 0, POSE.stand, { view, face });
    const front = view === 'front';
    const foot = (heel: Pt, plant: Pt | null | undefined, lift: number): Pt => {
      const at = path.at(x + (plant?.[0] ?? 0) * scale);
      this.step.set(
        at.x + heel[0] * scale * across[0],
        ground + scale * (front ? lift : -(plant?.[1] ?? 0)),
        at.y + heel[0] * scale * across[1]
      );
      const [u, v] = this.project(camera, this.step);
      return front ? [face * u, v] : [face * (u - heel[0]), v];
    };
    const n = foot(rest.heelN, pose.plantN, pose.stepN),
      f = foot(rest.heelF, pose.plantF, pose.stepF);
    return front ? { ...pose, frontSoles: [n, f] as [Pt, Pt] } : { ...pose, plantN: n, plantF: f };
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

  dispose(releaseImage = true) {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    if (releaseImage) this.image.dispose();
  }
}
