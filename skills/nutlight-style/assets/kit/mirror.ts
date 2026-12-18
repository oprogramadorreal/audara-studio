// A planar reflection of one illustration. Reuse its texture and
// the plate receiving it. No second camera, scene pass or readback.
import * as THREE from 'three';
import { Cutout, plantDepth, inkFog } from './cutout';
import type { Support } from './depth';
import type { Art } from './art';

type Piece = THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
export interface MirrorOptions {
  /** Fade out at this height above the plane, in world units. */
  fade?: number;
  opacity?: number;
  tint?: string;
  /** Softness in drawing units on a live card. Zero uses one tap. */
  blur?: number;
  /** Sideways shift as a fraction of reflected height. Zero for glass.
   * Use stage.show(seconds) for motion. For cutouts and placed drawings. */
  ripple?: number;
  /** Crest spacing in world units on the receiving surface. */
  wavelength?: number;
}

const vertex = `
#include <fog_pars_vertex>
uniform mat4 floorUV;
uniform vec4 surface;
varying vec2 coord;
varying float height;
varying vec3 onFloor;
#ifdef WALK
  #define MIRROR
  vec2 paper;
  ${plantDepth}
#endif
void main() {
 vec4 p = modelMatrix * vec4(position,1.);
 coord = uv;
 float h = -dot(p,surface);
 float eye = dot(vec4(cameraPosition,1.),surface);
 float lift = h;
 #ifdef WALK
  // On the ray from the eye to a vertex on paper, a planted foot
  // can lie closer to the eye or further away. Reflect the actual
  // point on that ray. A planted toe then meets its own image.
  paper=position.xy;
  eyeScale=(2.*eye/projectionMatrix[3][2])/length(modelMatrix[1].xyz);
  float dz = eye * stepZ() * (2./projectionMatrix[3][2]);
  lift += dz;
  p.xyz -= 2.*dz*surface.xyz;
 #endif
 height=lift;
 vec4 clip = projectionMatrix * viewMatrix * p;
 // Keep the reflected UVs but test for occluders at the floor.
 // For a perspective lens depth is A + B/w. The intersection lies
 // eye/(eye+below) of the way along the ray to the reflection.
 float below=2.*lift-h;
 float bias=.00012;
 clip.z+=projectionMatrix[3][2]*(below+bias)/max(eye-bias,.00001);
 vec4 f=floorUV*(eye*p+below*vec4(cameraPosition,1.));
 onFloor=f.xyw;
 #ifdef USE_FOG
  vFogDepth = clip.w;
 #endif
 gl_Position=clip;
}`;

const fragment = `
#include <fog_pars_fragment>
uniform sampler2D image;
uniform vec4 bounds;
uniform vec3 tint;
uniform vec3 color;
uniform float opacity;
uniform float fade;
uniform vec2 spread;
#ifdef RIPPLE
 uniform vec4 tide;
 uniform vec4 tile;
#endif
varying float height;
varying vec2 coord;
varying vec3 onFloor;
void main() {
 vec2 at = onFloor.xy / onFloor.z;
 vec2 readAt = coord;
 #ifdef RIPPLE
  // Water phase belongs to the floor, including under separate pieces
  // of one picture. Fade each frequency before its wavelength falls
  // below a pair of pixels. Take derivatives before any discard.
  vec2 q=at*tide.xy;
  float a=q.y+.09*q.x+1.35*sin(.28*q.x+.33*q.y+.7*tide.w)+1.62*tide.w;
  float b=2.43*q.y-.36*q.x-2.38*tide.w;
  float swell=sin(a)*(1.-smoothstep(1.35,3.14,fwidth(a)));
  float chop=sin(b)*(1.-smoothstep(1.35,3.14,fwidth(b)));
  // Convert the local height to screen pixels and then to the
  // drawing's UV. Zero movement right along the contact line.
  vec2 dx=dFdx(coord), dy=dFdy(coord);
  float rise=length(vec2(dFdx(height),dFdy(height)));
  float amount=tide.z*height*smoothstep(0.,.055*fade,height);
  if(rise>.00001) readAt+=amount/rise*(dx*(.69*swell+.31*chop)+dy*(.17*swell-.12*chop));
  if(any(lessThan(readAt,tile.xy)) || any(greaterThan(readAt,tile.zw))) discard;
 #endif
 if (height<0. || height>fade || onFloor.z<=0. ||
     any(lessThan(at,bounds.xy)) || any(greaterThan(at,bounds.zw))) discard;
 float t=height/fade;
 #ifdef RIPPLE
  vec4 c=textureGrad(image,readAt,dx,dy);
 #else
  vec4 c=texture2D(image,readAt);
 #endif
 #ifdef SOFT
  vec2 d = spread * (.27+.73*t);
  c = c*.36+.16*(texture2D(image,readAt+d)+texture2D(image,readAt-d)
           +texture2D(image,readAt+vec2(d.x,-d.y))+texture2D(image,readAt-vec2(d.x,-d.y)));
 #endif
 #ifdef BAKED
  c.rgb=sRGBTransferEOTF(vec4(c.rgb/max(c.a,.001),1.)).rgb*c.a;
 #endif
 gl_FragColor=vec4(c.rgb*tint*color,c.a)*(opacity*(1.-smoothstep(0.,1.,t)));
 ${inkFog}
}`;

function visible(obj: THREE.Object3D, world: THREE.Scene) {
  for (let p: THREE.Object3D | null = obj; p && p.visible; p = p.parent) if (p === world) return true;
  return false;
}

type Ink = THREE.ShaderMaterial;
type Sheet = THREE.PlaneGeometry | THREE.BoxGeometry;

export class Mirror {
  readonly mesh: THREE.Mesh<Sheet, Ink | Ink[]>;
  readonly source: Piece | Support;
  private inverse = new THREE.Matrix4();
  private surface = new THREE.Vector4();
  private tide?: THREE.Vector4;
  private readonly frequency: number;
  private grid?: THREE.PlaneGeometry;
  opacity: number;
  private eyeAt = new THREE.Vector3();
  private card?: Cutout;
  private inks = new Map<THREE.MeshBasicMaterial, Ink>();

  constructor(
    source: Cutout | Piece | Support,
    readonly floor: Piece,
    art: Art,
    baked: WeakSet<THREE.Material>,
    { fade = 1.1, opacity = 0.38, tint = '#ffffff', blur = 0, ripple = 0, wavelength = 0.68 }: MirrorOptions = {}
  ) {
    if (!(fade > 0)) throw Error('Give a positive reflection height');
    const card = (this.card = source instanceof Cutout ? source : undefined);
    const obj = (this.source = source instanceof Cutout ? source.mesh : source);
    if (obj === floor) throw Error('Reflect an illustration onto a separate surface');
    const { ax, ay, w, h } = art;
    const bounds = new THREE.Vector4(-ax, ((ay - 1) * h) / w, 1 - ax, (ay * h) / w);
    const spread = new THREE.Vector2();
    const g = obj.geometry;
    if (!Number.isFinite(ripple) || ripple < 0 || !(wavelength > 0) || !Number.isFinite(wavelength))
      throw Error('Give a nonnegative ripple and a positive wavelength');
    this.frequency = (2 * Math.PI) / wavelength;
    let tile: THREE.Vector4 | undefined;
    if (ripple) {
      if (g.type !== 'PlaneGeometry') throw Error('Ripple a cutout or placed illustration');
      this.tide = new THREE.Vector4(0, 0, ripple, 0);
      const uv = g.getAttribute('uv');
      tile = new THREE.Vector4(Infinity, Infinity, -Infinity, -Infinity);
      for (let i = 0; i < uv.count; i++) {
        const u = uv.getX(i),
          v = uv.getY(i);
        tile.set(Math.min(tile.x, u), Math.min(tile.y, v), Math.max(tile.z, u), Math.max(tile.w, v));
      }
    }
    if (card && blur > 0) {
      const { width, height } = card.mesh.geometry.parameters;
      spread.set((0.58 * blur) / width, blur / height);
    }
    const paint = (m: THREE.MeshBasicMaterial) => {
      let ink = this.inks.get(m);
      if (ink) return ink;
      if (!m.map) throw Error('Use a drawing with a texture');
      ink = new THREE.ShaderMaterial({
        fog: m.fog,
        uniforms: {
          ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
          image: { value: m.map },
          color: { value: m.color },
          surface: { value: this.surface },
          floorUV: { value: this.inverse },
          opacity: { value: 1 },
          fade: { value: fade },
          tint: { value: new THREE.Color(tint) },
          spread: { value: spread },
          bounds: { value: bounds },
          ...(ripple ? { tide: { value: this.tide }, tile: { value: tile } } : {}),
          ...card?.footUniforms(),
        },
        defines: {
          ...(ripple ? { RIPPLE: 1 } : {}),
          ...(card ? { WALK: 1 } : {}),
          ...(baked.has(m) ? { BAKED: 1 } : {}),
          ...(blur > 0 && card ? { SOFT: 1 } : {}),
        },
        vertexShader: vertex,
        fragmentShader: fragment,
        transparent: true,
        depthWrite: false,
        side: m.side,
        premultipliedAlpha: true,
        toneMapped: false,
      });
      ink.forceSinglePass = true;
      this.inks.set(m, ink);
      return ink;
    };
    this.opacity = opacity;
    this.mesh = new THREE.Mesh<Sheet, Ink | Ink[]>(
      g,
      Array.isArray(obj.material) ? obj.material.map(paint) : paint(obj.material)
    );
    this.mesh.matrixAutoUpdate = false;
    this.mesh.renderOrder = floor.renderOrder + 1;
  }

  private steps(g: THREE.PlaneGeometry) {
    // Only a walking card needs extra vertices. Cover the area
    // near the ankles finely and use a single row above that.
    if (this.grid) return this.grid;
    if (!g.boundingBox) g.computeBoundingBox();
    const { min, max } = g.boundingBox!;
    const w = max.x - min.x,
      h = max.y - min.y;
    const high = THREE.MathUtils.clamp(210, min.y, max.y);
    const lower = high - min.y;
    const cells = Math.max(1, Math.ceil(lower / 15));
    const rows = cells + (high < max.y ? 1 : 0);
    const grid = new THREE.PlaneGeometry(w, h, Math.max(1, Math.ceil(w / 16)), rows);
    const p = grid.getAttribute('position'),
      uv = grid.getAttribute('uv');
    for (let i = 0; i < p.count; i++) {
      const v = uv.getY(i);
      const y = v === 1 ? max.y : min.y + (lower * v * rows) / cells;
      p.setXY(i, min.x + w * uv.getX(i), y);
      uv.setY(i, (y - min.y) / h);
    }
    return (this.grid = grid);
  }
  update(world: THREE.Scene, eye: THREE.Camera, time = 0) {
    const m = this.mesh;
    m.visible = this.opacity > 0 && visible(this.source, world) && visible(this.floor, world);
    if (!m.visible) return;
    this.source.updateWorldMatrix(true, false);
    this.floor.updateWorldMatrix(true, false);
    this.inverse.copy(this.floor.matrixWorld).invert();
    if (this.tide) {
      const f = this.floor.matrixWorld.elements;
      this.tide.x = this.frequency * Math.hypot(f[0], f[1], f[2]);
      this.tide.y = this.frequency * Math.hypot(f[4], f[5], f[6]);
      this.tide.w = time;
    }
    // The inverse row gives the signed distance even on a ramp
    // under a scaled parent. Local +Z faces up on the floor.
    const a = this.inverse.elements;
    const n = this.surface.set(a[2], a[6], a[10], a[14]).divideScalar(Math.hypot(a[2], a[6], a[10]));
    const p = eye.getWorldPosition(this.eyeAt);
    m.visible = n.x * p.x + n.y * p.y + n.z * p.z + n.w > 0.00025;
    if (!m.visible) return;
    const walking = this.card && Number.isFinite(this.card.soles[0].lift);
    m.geometry = walking ? this.steps(this.card!.mesh.geometry) : this.source.geometry;
    m.frustumCulled = !walking;
    // Reflect the actual transform. Three can now cull, sort and
    // reverse winding on the support's faces in the usual way.
    const b = m.matrix.copy(this.source.matrixWorld).elements;
    for (let i = 0; i < 16; i += 4) {
      const d = 2 * (n.x * b[i]! + n.y * b[i + 1]! + n.z * b[i + 2]! + n.w * b[i + 3]!);
      b[i] = b[i]! - d * n.x;
      b[i + 1] = b[i + 1]! - d * n.y;
      b[i + 2] = b[i + 2]! - d * n.z;
    }
    m.matrixWorldNeedsUpdate = true;
    for (const [src, ink] of this.inks) {
      ink.visible = src.visible;
      ink.uniforms.opacity!.value = this.opacity * src.opacity * this.floor.material.opacity;
    }
  }
  dispose() {
    this.mesh.removeFromParent();
    for (const ink of this.inks.values()) ink.dispose();
    this.inks.clear();
    this.grid?.dispose();
  }
}
