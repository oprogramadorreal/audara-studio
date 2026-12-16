// Optional perspective stage. Ordinary three.js objects share a depth
// buffer with the rig's own meshes. Shading stays in linear HDR until
// the same final post pass as the illustrated stage.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { W, H, PW, PH, SCALE, SS_TAP } from '../engine/gl';
import type { SceneCtx } from '../engine/scene';
import type { Art } from './art';
import { lin, mixs, type Col } from './color';
import type { Rig } from './light';
import { orbit, type View3D, type XYZ } from './spatial';
import type { Stage } from './stage';

export interface Finish3D {
  /** Midtone, on the lit side of the turn. */
  color: Col;
  shade?: Col;
  light?: Col;
  /** Specular reflection. 0 is diffuse, 1 polished. */
  gloss?: number;
  /** Strength of the fine edge facing the light. */
  rim?: number;
  /** Light emitted by this material in multiples of its base colour. */
  glow?: number;
  opacity?: number;
  /** Add the reflection of the environment around curved metal. */
  metal?: number;
  /** Set for windows. Reflected light is stronger at grazing angles. */
  glass?: boolean;
}
export type Paint3D = Col | Finish3D | THREE.Material;

export interface WorldOptions {
  /** World-space extent of the region that casts shadows. */
  shadow?: false | { centre?: XYZ; size?: number; resolution?: number };
  /** Distances to the start and end of the set's atmosphere. */
  air?: readonly [number, number] | false;
  near?: number;
  far?: number;
}
const VERTEX = /* glsl */ `
  varying vec3 vN, vP;
  varying float vDepth;
  varying vec2 vUv;
  varying vec3 vTint;
  void main() {
    vec4 p = vec4(position,1.);
    vec3 n = normal;
    #ifdef USE_INSTANCING
      p = instanceMatrix*p;
      mat3 I = mat3(instanceMatrix);
      n = I*(n / max(vec3(dot(I[0],I[0]), dot(I[1],I[1]), dot(I[2],I[2])),vec3(0.000001)));
    #endif
    vTint = vec3(1.);
    #ifdef USE_INSTANCING_COLOR
      vTint *= instanceColor;
    #endif
    #ifdef USE_COLOR
      vTint *= color;
    #endif
    vP = (modelMatrix*p).xyz;
    vN = normalize(vec3(vec4(normalMatrix*n,0.)*viewMatrix));
    vUv = uv;
    vec4 pos = viewMatrix*vec4(vP,1.);
    vDepth = -pos.z;
    gl_Position = projectionMatrix*pos;
  }
`;

const FRAGMENT = /* glsl */ `
  varying vec3 vN, vP;
  varying float vDepth;
  varying vec2 vUv;
  uniform vec3 key, keyColor, rimColor, low, mid, high, haze, fill;
  uniform vec4 finish, lampPos[2];
  uniform vec3 lampColor[2];
  uniform float alpha, glass;
  uniform vec2 air;
  #ifdef CAST
    uniform mat4 lightMatrix;
    uniform highp sampler2DShadow depthMap;
    uniform vec2 texel;
    float sunlight(vec3 normal) {
      vec3 p = (lightMatrix * vec4(vP+normal*texel.y,1.)).xyz*.5+.5;
      vec3 edge = min(p,1.-p);
      float side = min(edge.x,min(edge.y,edge.z));
      if(side<=0.) return 1.;
      p.z -= .54*texel.x;
      vec3 d = vec3(texel.x*.93,0.,0.);
      float light = texture(depthMap,p)*.2;
      light += .2*(texture(depthMap,p+d) + texture(depthMap,p-d));
      light += .2*(texture(depthMap,p+d.yxz) + texture(depthMap,p-d.yxz));
      return mix(1., light, smoothstep(0.,.045,side));
    }
  #endif
  varying vec3 vTint;
  #ifdef PICTURE
    uniform sampler2D art;
    uniform vec4 region;
  #endif
  void main() {
    vec3 n = normalize(vN) * (gl_FrontFacing ? 1. : -1.);
    vec3 v = normalize(cameraPosition-vP);
    float facing = max(0.,dot(n,v));
    float edge = 1.-facing;
    float ndl = dot(n,key);
    float visible = 1.;
    #ifdef CAST
      if(ndl>.0) visible = mix(1., sunlight(n),smoothstep(0.,.32,ndl));
    #endif
    // Soft drift underneath two broad planes. Tint the cast shadow by
    // the fill, leaving the midtone its local colour, especially on fur.
    float lit = (.43 + .28*ndl + .32*smoothstep(-.19,-.06,ndl)) * (.23+.77*visible);
    vec3 c = mix(low,mid,clamp(lit,0.,1.));
    c = mix(c,high,smoothstep(.58,.735,ndl)*(.35+.32*ndl)*visible);
    c *= mix(vec3(1.),keyColor,.115*visible*max(0.,ndl));
    c += low*fill*max(0.,-ndl)*.28;
    float coverage = alpha;
    #ifdef PICTURE
      vec4 a = texture(art,mix(region.xy,region.zw,vec2(vUv.x,1.-vUv.y)));
      if(a.a < .004) discard;
      coverage *= a.a;
      vec3 rgb = clamp(a.rgb/a.a,0.,1.);
      vec3 ink = mix(rgb/12.92,pow((rgb+.055)/1.055,vec3(2.4)),step(vec3(.04045),rgb));
      c = mix(c,vec3(1.),min(1.,finish.z))*ink*max(1.,finish.z);
    #else
      c = mix(c,mid*finish.z,min(1.,finish.z));
    #endif
    c *= vTint;
    if(finish.w>.001){
      vec3 r = reflect(-v,n);
      float stripe = smoothstep(.85,.94,cos(7.*r.x + 2.*r.z + r.y));
      float horizon = smoothstep(.42,.5,r.y)-smoothstep(.52,.56,r.y);
      c = mix(c, c*(.31+.95*abs(r.y)) + high*(.46*stripe+.7*horizon),finish.w);
    }
    float rim = smoothstep(.58,.95,edge)*max(.0,.24+ndl);
    c += (rimColor*.53+high*.46)*rim*finish.y;
    float shine = max(0.,dot(normalize(v+key),n));
    c += keyColor*finish.x*visible*(.23*pow(shine,14.)+.81*pow(shine,69.));
    for(int i=0;i<2;++i) {
      if(lampPos[i].w>0.){
        vec3 L = lampPos[i].xyz-vP;
        float falloff = max(0.,1.-dot(L,L)*lampPos[i].w);
        float nl = dot(n,L*inversesqrt(max(dot(L,L),.000001)));
        c += lampColor[i]*falloff*falloff*max(0.,nl+.12)*(.13+c*.47+edge*edge*.64);
      }
    }
    if(glass>.5) coverage = mix(coverage,.94,edge*edge*edge);
    float mist = smoothstep(air.x,air.y,vDepth);
    c = mix(c,haze, mist*(.93 - .28*min(1.,finish.z)));
    gl_FragColor = vec4(c,coverage);
  }
`;

const vec = (p: XYZ) => new THREE.Vector3(...p);
const rgb = (c: Col) => new THREE.Vector3(...lin(c));
const material = (p: Paint3D): p is THREE.Material => !!(p as THREE.Material).isMaterial;
const spec = (p: Col | Finish3D): Finish3D => (typeof p === 'string' || Array.isArray(p) ? { color: p } : p);
const TAPS = [
  [0.125, -0.375],
  [0.375, 0.125],
  [-0.125, 0.375],
  [-0.375, -0.125],
] as const;

/** A set with a true perspective camera. One unit can be whatever the
 * scene chooses. The default rig stands about five units tall. Create
 * once per scene, animate transforms, draw between Stage.begin and end. */
export class World3D {
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  private geometries = new Map<string, THREE.BufferGeometry>();
  private owned = new Set<{ dispose(): void }>();
  private finishes = new Map<string, THREE.ShaderMaterial>();
  private paints = new Map<string, THREE.ShaderMaterial>();
  private lights = [new THREE.Vector4(), new THREE.Vector4()] as const;
  private colors = [new THREE.Vector3(), new THREE.Vector3()] as const;
  private uniforms: Record<string, THREE.IUniform>;
  private shadow?: {
    camera: THREE.OrthographicCamera;
    centre: THREE.Vector3;
    size: number;
    target: THREE.WebGLRenderTarget;
    material: THREE.MeshDepthMaterial;
  };
  private key = new THREE.Vector3();
  private lightMatrix = new THREE.Matrix4();

  constructor(
    private ctx: SceneCtx,
    readonly R: Rig,
    o: WorldOptions = {}
  ) {
    this.camera = new THREE.PerspectiveCamera(36, W / H, o.near ?? 0.08, o.far ?? 450);
    this.view(orbit([0, 2.4, 0], 12, 0.33));
    const k = R.c;
    this.lights.forEach((p) => (p.w = 0));
    this.uniforms = {
      lampPos: { value: this.lights },
      lampColor: { value: this.colors },
      key: { value: this.key },
      keyColor: { value: rgb(R.keyc) },
      rimColor: { value: rgb(R.rim) },
      fill: { value: rgb(R.fill) },
      haze: { value: rgb(k.towerHaze) },
      air: { value: new THREE.Vector2(...(o.air || (o.air === false ? ([1e8, 1e9] as const) : ([21, 66] as const)))) },
    };
    if (o.shadow !== false) {
      const { centre = [0, 2, 0], size = 18, resolution = Math.min(2048, 1024 * SCALE) } = o.shadow ?? {};
      const radius = size / 2;
      const camera = new THREE.OrthographicCamera(-radius, radius, radius, -radius, 0.01, 2 * size);
      camera.layers.set(1);
      const depthTexture = new THREE.DepthTexture(resolution, resolution, THREE.UnsignedIntType);
      depthTexture.compareFunction = THREE.LessEqualCompare;
      depthTexture.minFilter = depthTexture.magFilter = THREE.LinearFilter;
      const target = new THREE.WebGLRenderTarget(resolution, resolution, { depthTexture });
      const depth = new THREE.MeshDepthMaterial({ colorWrite: false });
      this.shadow = { camera, centre: vec(centre), size, target, material: depth };
      this.uniforms.lightMatrix = { value: this.lightMatrix };
      this.uniforms.depthMap = { value: depthTexture };
      this.uniforms.texel = { value: new THREE.Vector2(1 / resolution, (1.4 * size) / resolution) };
    }
  }

  view(v: View3D) {
    const c = this.camera;
    c.position.set(...v.eye);
    c.lookAt(...v.at);
    if (v.roll) c.rotateZ(v.roll);
    c.fov = v.fov ?? 36;
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
    return this;
  }

  /** Screen anchor for a callout, camera match or transition. */
  screen(p: XYZ) {
    const v = vec(p).applyMatrix4(this.camera.matrixWorldInverse),
      depth = -v.z;
    v.applyMatrix4(this.camera.projectionMatrix);
    return {
      x: ((v.x + 1) * W) / 2,
      y: ((1 - v.y) * H) / 2,
      depth,
      visible: depth > 0 && Math.max(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z)) <= 1,
    };
  }

  /** Up to two moving lamps in addition to the rig's key and fill. */
  lamp(id: 0 | 1, p: XYZ, color: Col, radius: number, strength = 1) {
    this.lights[id].set(...p, radius > 0 ? 1 / (radius * radius) : 0);
    this.colors[id].set(...lin(color)).multiplyScalar(strength);
  }

  /** Shared finishes are immutable. For animation use a dedicated
   * material (finish.clone() would clone the light uniforms as well). */
  finish(paint: Col | Finish3D, o: { unique?: boolean; colors?: boolean; art?: Art; opaque?: boolean } = {}) {
    const p = spec(paint),
      base = p.color,
      k = this.R.c;
    const id = o.unique || o.art ? '' : JSON.stringify([p, !!o.colors]);
    const old = id && this.finishes.get(id);
    if (old) return old;
    const opacity = p.opacity ?? (p.glass ? 0.23 : 1);
    const transparent = opacity < 1 || (!!o.art && !o.opaque);
    const a = o.art;
    const uniforms = {
      ...this.uniforms,
      low: { value: rgb(p.shade ?? mixs(base, k.towerSide, 0.44)) },
      mid: { value: rgb(base) },
      high: { value: rgb(p.light ?? mixs(base, k.paper, 0.28)) },
      finish: { value: new THREE.Vector4(p.gloss ?? 0.05, p.rim ?? 0.57, p.glow ?? 0, p.metal ?? 0) },
      alpha: { value: opacity },
      glass: { value: p.glass ? 1 : 0 },
      ...(a ? { art: { value: a.tex }, region: { value: new THREE.Vector4(a.u0, a.v0, a.u1, a.v1) } } : {}),
    };
    const m = new THREE.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      uniforms,
      defines: { ...(this.shadow ? { CAST: 1 } : {}), ...(a ? { PICTURE: 1 } : {}) },
      transparent,
      depthWrite: !transparent,
      side: a && !o.opaque ? THREE.DoubleSide : THREE.FrontSide,
      vertexColors: !!o.colors,
    });
    this.owned.add(m);
    if (id) this.finishes.set(id, m);
    return m;
  }

  /** Give the set responsibility for a resource made outside it. */
  own<T extends { dispose(): void }>(item: T): T {
    this.owned.add(item);
    return item;
  }

  /** Bake and upload a painted finish just once, including on a crowd
   * of characters in the same set. Include resolution in its key. */
  painted(id: string, make: () => THREE.ShaderMaterial) {
    let m = this.paints.get(id);
    if (!m) {
      m = this.own(make());
      this.paints.set(id, m);
    }
    return m;
  }

  /** Ambient occlusion on a flat support under a foot or prop, in
   * addition to the moving shadow. The support is horizontal here. */
  contact(at: XYZ, rx: number, rz: number, parent: THREE.Object3D = this.scene, strength = 0.5) {
    const g = this.geometry('plane', () => new THREE.PlaneGeometry());
    const m = this.painted(
      'contact/' + strength,
      () =>
        new THREE.ShaderMaterial({
          vertexShader: VERTEX,
          fragmentShader: `
        varying vec2 vUv;
        uniform vec3 ink;
        uniform float strength;
        void main(){
          vec2 uv=vUv*2.-1.;
          float t=max(0.,1.-dot(uv,uv));
          gl_FragColor=vec4(ink,strength*t*t);
        }`,
          uniforms: { ink: { value: rgb(this.R.shadow) }, strength: { value: strength } },
          transparent: true,
          depthWrite: false,
        })
    );
    const plane = this.mesh(g, m, at, parent);
    plane.rotation.x = -Math.PI / 2;
    plane.scale.set(2 * rx, 2 * rz, 1);
    plane.renderOrder = -1;
    return plane;
  }

  /** Use a cache key only for a shape whose vertices stay fixed. */
  geometry(key: string, make: () => THREE.BufferGeometry) {
    let g = this.geometries.get(key);
    if (!g) {
      g = make();
      this.geometries.set(key, g);
      this.owned.add(g);
    }
    return g;
  }

  group(parent: THREE.Object3D = this.scene, at: XYZ = [0, 0, 0]) {
    const root = new THREE.Group();
    root.position.set(...at);
    parent.add(root);
    return root;
  }

  /** The set owns geometry passed to mesh() and all the materials it
   * makes. A material or object added by the caller stays theirs. */
  mesh(g: THREE.BufferGeometry, paint: Paint3D, at: XYZ = [0, 0, 0], parent: THREE.Object3D = this.scene) {
    const m = material(paint) ? paint : this.finish(paint);
    this.owned.add(g);
    const item = new THREE.Mesh(g, m);
    item.position.set(...at);
    if (!m.transparent) item.layers.enable(1);
    parent.add(item);
    return item;
  }

  box(at: XYZ, size: XYZ, paint: Paint3D, radius = 0, parent: THREE.Object3D = this.scene) {
    if (radius > 0) {
      const g = this.geometry('rounded/' + size + '/' + radius, () => new RoundedBoxGeometry(...size, 2, radius));
      return this.mesh(g, paint, at, parent);
    }
    const box = this.mesh(
      this.geometry('box', () => new THREE.BoxGeometry()),
      paint,
      at,
      parent
    );
    box.scale.set(...size);
    return box;
  }

  ball(at: XYZ, radii: XYZ | number, paint: Paint3D, parent: THREE.Object3D = this.scene, segments = 32) {
    const g = this.geometry('ball/' + segments, () => new THREE.SphereGeometry(1, segments, Math.ceil(segments * 0.68)));
    const item = this.mesh(g, paint, at, parent);
    if (typeof radii === 'number') item.scale.setScalar(radii);
    else item.scale.set(...radii);
    return item;
  }

  cylinder(at: XYZ, radius: number, height: number, paint: Paint3D, parent: THREE.Object3D = this.scene, segments = 48) {
    const g = this.geometry('cylinder/' + segments, () => new THREE.CylinderGeometry(1, 1, 1, segments));
    const item = this.mesh(g, paint, at, parent);
    item.scale.set(radius, height, radius);
    return item;
  }

  hoop(at: XYZ, radius: number, tube: number, paint: Paint3D, parent: THREE.Object3D = this.scene) {
    const g = this.geometry('hoop/' + radius + '/' + tube, () => new THREE.TorusGeometry(radius, tube, 10, 96));
    const item = this.mesh(g, paint, at, parent);
    item.rotation.x = Math.PI / 2;
    return item;
  }

  /** A solid of revolution about Y. Follow the outside of the object
   * from base to lip with [radius, height] pairs, then the inside back
   * down. Bring an end to radius zero for a closed face. */
  lathe(
    at: XYZ,
    profile: readonly (readonly [number, number])[],
    paint: Paint3D,
    parent: THREE.Object3D = this.scene,
    segments = 48
  ) {
    const g = this.geometry(
      'lathe/' + segments + '/' + profile,
      () =>
        new THREE.LatheGeometry(
          profile.map((p) => new THREE.Vector2(...p)),
          segments
        )
    );
    return this.mesh(g, paint, at, parent);
  }

  tube(pts: XYZ[], radius: number, paint: Paint3D, parent: THREE.Object3D = this.scene, closed = false) {
    const route = new THREE.CatmullRomCurve3(pts.map(vec), closed);
    return this.mesh(
      new THREE.TubeGeometry(route, Math.max(12, pts.length * 7), radius, 10, closed),
      paint,
      [0, 0, 0],
      parent
    );
  }

  /** Put baked art in the world as a sign or screen. Use its logical
   * dimensions for the aspect ratio, excluding the transparent margin. */
  card(art: Art, at: XYZ, width: number, parent: THREE.Object3D = this.scene, glow = 1) {
    const plane = this.geometry('plane', () => new THREE.PlaneGeometry());
    const ink = this.finish({ color: [1, 1, 1], glow, gloss: 0, rim: 0 }, { art });
    const item = this.mesh(plane, ink, at, parent);
    item.scale.set(width * (1 + (2 * art.pad) / art.w), (width * (art.h + 2 * art.pad)) / art.w, 1);
    return item;
  }

  /** Wrap a painted texture around a UV-mapped solid. The padded border
   * belongs to a sprite, so keep these UVs half a texel inside the art. */
  skin(art: Art, o: Partial<Finish3D> = {}) {
    const m = this.finish(
      { color: [1, 1, 1], light: [1.09, 1.12, 1.05], shade: [0.63, 0.5, 0.47], rim: 0.27, gloss: 0.015, ...o },
      { art, opaque: true }
    );
    const image = art.tex.image as { width: number; height: number };
    const du = ((art.u1 - art.u0) * art.pad) / (art.w + 2 * art.pad) + 0.5 / image.width;
    const dv = ((art.v1 - art.v0) * art.pad) / (art.h + 2 * art.pad) + 0.5 / image.height;
    m.uniforms.region!.value.set(art.u0 + du, art.v0 + dv, art.u1 - du, art.v1 - dv);
    return m;
  }

  /** Replace one prototype with many copies in one draw. The callback
   * gets a fresh transform starting from the prototype's own each time.
   * Animate later with setMatrixAt and instanceMatrix.needsUpdate. */
  repeat(template: THREE.Mesh, count: number, place: (item: THREE.Object3D, i: number) => void) {
    const parent = template.parent ?? this.scene;
    const copies = new THREE.InstancedMesh(template.geometry, template.material, count);
    copies.layers.mask = template.layers.mask;
    const item = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      item.position.copy(template.position);
      item.quaternion.copy(template.quaternion);
      item.scale.copy(template.scale);
      place(item, i);
      item.updateMatrix();
      copies.setMatrixAt(i, item.matrix);
    }
    template.removeFromParent();
    parent.add(copies);
    this.owned.add(copies);
    return copies;
  }

  /** Cast from the rig's key into a dedicated map. No shared shader
   * changes and no switches on the engine's renderer. */
  private cast(r: THREE.WebGLRenderer) {
    if (!this.shadow) return;
    const { camera, centre, size, target, material } = this.shadow;
    camera.position.copy(centre).addScaledVector(this.key, size);
    camera.lookAt(centre);
    camera.updateMatrixWorld();
    this.lightMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    r.setRenderTarget(target);
    r.clearDepth();
    const old = this.scene.overrideMaterial;
    this.scene.overrideMaterial = material;
    try {
      r.render(this.scene, camera);
    } finally {
      this.scene.overrideMaterial = old;
    }
  }

  /** Draw over the Stage's sky, then resume ordinary Stage calls. The
   * four subpixel positions are the engine's own sampling cycle. */
  draw(st: Stage) {
    const r = this.ctx.renderer,
      c = this.camera,
      l = st.look;
    if (!st.out?.depthBuffer) throw new Error('World3D needs a Stage target with a depth buffer');
    st.flush();
    this.key.set(l.L3[0], -l.L3[1], l.L3[2]).normalize();
    this.uniforms.keyColor!.value.set(...l.keyc);
    this.uniforms.rimColor!.value.set(...l.rim);
    this.uniforms.fill!.value.set(...l.fill);
    const tap = TAPS[SS_TAP.value],
      proj = c.projectionMatrix.elements;
    const dx = proj[8]!,
      dy = proj[9]!;
    try {
      this.cast(r);
      r.setRenderTarget(st.out);
      r.clearDepth();
      if (tap) {
        proj[8] = dx + (2 * tap[0]) / PW;
        proj[9] = dy + (2 * tap[1]) / PH;
      }
      r.render(this.scene, c);
    } finally {
      proj[8] = dx;
      proj[9] = dy;
      r.setRenderTarget(st.out);
    }
  }

  dispose() {
    this.scene.clear();
    this.shadow?.target.dispose();
    this.shadow?.material.dispose();
    for (const item of this.owned) item.dispose();
    this.owned.clear();
    this.geometries.clear();
    this.finishes.clear();
    this.paints.clear();
  }
}
