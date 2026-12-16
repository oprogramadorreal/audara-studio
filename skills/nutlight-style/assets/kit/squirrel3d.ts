// The cast in a volume. +Z is forward, +Y is up. The eye and mouth
// markings follow curved surfaces on the head. No part faces the lens.
import * as THREE from 'three';
import { clamp, lerp, smootherstep } from '../engine/util';
import { bake } from './art';
import { css, lin, mixs } from './color';
import { Loft, Stroke3D, Ribbon3D, type Rail3D } from './forms';
import { lgrad } from './props';
import { POSE, type SquirrelSpec, type SqPose } from './squirrel';
import { mix3, reach3, type XYZ } from './spatial';
import { GEAR as G, type FurPalette } from './palette';
import type { World3D, Finish3D } from './world';

const Z = new THREE.Vector3(0, 0, 1);
const pt = (p: XYZ) => new THREE.Vector3(...p);
const coords = (p: THREE.Vector3): XYZ => [p.x, p.y, p.z];

function coat(f: FurPalette, face: boolean, res: number, gear?: SquirrelSpec['gear']) {
  return bake(
    900,
    480,
    (c) => {
      c.translate(450, 0);
      c.fillStyle = lgrad(c, 0, 0, 0, 480, [
        [0, f.light],
        [0.34, f.base],
        [0.74, mixs(f.base, f.shade, 0.27)],
        [1, f.shade],
      ]);
      c.fillRect(-450, 0, 900, 480);
      for (const sign of [-1, 1]) {
        c.save();
        c.scale(sign, 1);
        if (face) {
          // The pale eyelid beds meet the cheek in one sweep.
          c.fillStyle = lgrad(c, 0, 67, 0, 452, [
            [0, mixs(f.cream, f.light, 0.47)],
            [0.41, f.cream],
            [1, f.creamShade],
          ]);
          c.beginPath();
          c.moveTo(0, 296);
          c.bezierCurveTo(51, 290, 7, 100, 85, 93);
          c.bezierCurveTo(165, 83, 119, 257, 192, 265);
          c.quadraticCurveTo(227, 266, 246, 288);
          c.bezierCurveTo(220, 279, 219, 287, 195, 301);
          c.bezierCurveTo(220, 310, 225, 326, 227, 349);
          c.bezierCurveTo(208, 330, 194, 338, 177, 387);
          c.lineTo(104, 465);
          c.lineTo(-1, 482);
          c.lineTo(-2, 295);
          c.fill();
          c.fillStyle = lgrad(c, 35, 309, 220, 386, [
            [0, f.light],
            [0.64, mixs(f.light, f.base, 0.35)],
            [1, f.shade],
          ]);
          c.beginPath();
          c.moveTo(49, 322);
          c.bezierCurveTo(98, 324, 152, 250, 199, 295);
          c.bezierCurveTo(248, 341, 176, 385, 101, 419);
          c.lineTo(70, 389);
          c.closePath();
          c.fill();
          c.fillStyle = css(f.light, 0.84);
          c.beginPath();
          c.moveTo(15, 61);
          c.quadraticCurveTo(46, 25, 100, 21);
          c.quadraticCurveTo(69, 37, 55, 72);
          c.lineTo(48, 52);
          c.quadraticCurveTo(33, 65, 21, 89);
          c.fill();
        } else {
          c.fillStyle = lgrad(c, 0, 40, 0, 466, [
            [0, f.creamShade],
            [0.31, f.cream],
            [1, mixs(f.cream, f.creamShade, 0.58)],
          ]);
          c.beginPath();
          c.moveTo(-1, 0);
          c.lineTo(104, 0);
          c.bezierCurveTo(84, 90, 119, 117, 136, 195);
          c.bezierCurveTo(166, 300, 122, 407, 102, 480);
          c.lineTo(-1, 480);
          c.fill();
          c.fillStyle = css(f.glint, 0.19);
          c.beginPath();
          c.moveTo(-1, 57);
          c.bezierCurveTo(172, 41, 157, 362, -1, 370);
          c.fill();
          c.fillStyle = css(f.creamShade, 0.59);
          c.beginPath();
          c.moveTo(-1, 120);
          c.quadraticCurveTo(54, 94, 92, 91);
          c.lineTo(102, 0);
          c.lineTo(-1, 0);
          c.fill();
          if (gear?.suit || gear?.vest) {
            const suit = gear.suit,
              edge = suit ? G.suitTrim : G.stripe;
            c.fillStyle = lgrad(
              c,
              0,
              0,
              199,
              352,
              suit
                ? [
                    [0, G.suit],
                    [0.44, G.suitLit],
                    [1, G.suit],
                  ]
                : [
                    [0, G.vestShade],
                    [0.23, G.vest],
                    [0.75, G.vest],
                    [1, G.vestShade],
                  ]
            );
            const start = suit ? -2 : 44,
              end = suit ? 486 : 304;
            c.beginPath();
            c.moveTo(start, 0);
            c.lineTo(452, 0);
            c.lineTo(452, end);
            c.lineTo(start, end);
            c.quadraticCurveTo(start + 5, 220, start, 171);
            c.quadraticCurveTo(start + (suit ? 22 : 57), 62, start, 0);
            c.fill();
            c.save();
            c.clip();
            c.fillStyle = edge;
            c.fillRect(0, end - 63, 452, suit ? 6 : 26);
            c.fillRect(0, 111, 452, suit ? 7 : 22);
            if (!suit) c.fillRect(88, 0, 19, 221);
            c.restore();
            if (suit) {
              c.fillStyle = edge;
              c.beginPath();
              c.moveTo(-1, 167);
              c.lineTo(7, 153);
              c.lineTo(7, 381);
              c.lineTo(-1, 404);
              c.fill();
              c.fillStyle = G.suitLit;
              c.beginPath();
              c.moveTo(23, 237);
              c.lineTo(74, 242);
              c.lineTo(79, 303);
              c.lineTo(25, 292);
              c.fill();
              c.fillStyle = edge;
              c.fillRect(31, 249, 36, 5);
            }
          }
          if (gear?.backpack) {
            c.lineWidth = 27;
            c.strokeStyle = G.strap;
            c.beginPath();
            c.moveTo(151, -4);
            c.bezierCurveTo(35, 138, 105, 224, 232, 315);
            c.stroke();
            c.lineWidth = 4;
            c.strokeStyle = G.backpackLit;
            c.stroke();
          }
        }
        c.restore();
      }
    },
    { pad: 0, res }
  );
}

function plume(f: FurPalette, res: number) {
  return bake(
    504,
    802,
    (c) => {
      c.fillStyle = lgrad(c, 0, 0, 0, 802, [
        [0, f.tailDeep ?? f.deep],
        [0.16, f.tailCore],
        [0.42, f.tailOrange],
        [0.71, f.shade],
        [1, f.deep],
      ]);
      c.fillRect(0, 0, 504, 802);
      // The outside of the curve is at u=.25. Run the band over
      // the seam so the crest has the same colours on both flanks.
      for (const offset of [126, 630])
        for (const sign of [-1, 1]) {
          c.save();
          c.translate(offset, 0);
          c.scale(sign, 1);
          const base = [f.tailCore, f.tailOrange, f.tailAmber, f.tailOuter];
          for (let i = 0; i < 4; i++) {
            const x = [208, 172, 114, 61][i]!;
            c.fillStyle = lgrad(c, 0, 0, 0, 802, [
              [0, f.tailCore],
              [0.19, base[i]!],
              [0.46, base[i]!],
              [0.91, base[Math.max(0, i - 1)]!],
              [1, f.tailCore],
            ]);
            c.beginPath();
            c.moveTo(-1, 0);
            c.lineTo(x, 0);
            c.bezierCurveTo(x - 31, 141, x + 34, 189, x + 7, 314);
            c.lineTo(x + 25, 280);
            c.bezierCurveTo(x + 23, 420, x - 38, 528, x - 11, 626);
            c.lineTo(x - 28, 582);
            c.quadraticCurveTo(x - 19, 715, x + 22, 806);
            c.lineTo(-1, 806);
            c.closePath();
            c.fill();
          }
          c.fillStyle = css(f.tailStrand, 0.69);
          c.beginPath();
          c.moveTo(22, 449);
          c.quadraticCurveTo(59, 367, 71, 301);
          c.lineTo(42, 329);
          c.quadraticCurveTo(53, 298, 78, 266);
          c.bezierCurveTo(38, 271, 10, 332, 22, 449);
          c.fill();
          c.restore();
        }
    },
    { pad: 0, res }
  );
}

// A facial patch has real curvature. The iris and the lash never leave
// the eye as it turns. A moving lid clips both glints and the pupil.
const FACE_VERTEX = /* glsl */ `
  varying vec2 q;
  void main(){
    q=uv*2.-1.;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`;
const EYE = /* glsl */ `
  varying vec2 q;
  uniform vec3 ink, iris, ringColor, white, shade;
  uniform vec4 state;
  uniform vec4 lids,extras;
  float disk(vec2 p,float radius,float aa) {return 1.-smoothstep(radius-aa,radius+aa,length(p));}
  void main() {
    float aa=min(.07,max(.002,fwidth(q.x)*.58));
    vec2 p=q*1.19;
    float x=p.x, side=state.w;
    float h=sqrt(max(.0,1.-x*x));
    float mid=-.26+.22*h;
    float top=mix(mid,h*(1.-lids.x)-.05-lids.z*side*x,state.z);
    float bottom=mix(mid,-h*(.87-lids.y)-.055,state.z);
    float stroke=.131*(.29+.71*h);
    float sd=max(abs(x)-1.,max(p.y-top-stroke,min(top-.037,bottom+.105*extras.y)-p.y));
    if(sd>aa) discard;
    vec3 c=mix(white,shade,.68*smoothstep(.05,.91,p.y));
    vec2 pupil=p-vec2(state.x-(.166+.235*extras.x)*side,state.y-.077);
    float r=length(pupil*vec2(1.07,1.));
    c=mix(c,mix(ringColor,iris,smoothstep(-.87,.11,pupil.y)),1.-smoothstep(.818-aa,.818+aa,r));
    c=mix(c,ink,1.-smoothstep(.692-aa,.692+aa,length((pupil-vec2(0.,.073))*vec2(1.022,1.))));
    c=mix(c,vec3(1.14),disk(pupil-vec2(-.301,.405),.144,aa));
    c=mix(c,vec3(1.),.82*disk(pupil-vec2(.309,.254),.039,aa));
    c=mix(c,ink,smoothstep(top-.05-aa,top-.05+aa,p.y));
    gl_FragColor=vec4(c,1.);
  }
`;
const MOUTH = /* glsl */ `
  varying vec2 q;
  uniform vec3 ink, red, tongue;
  uniform vec4 extras;
  uniform vec4 state;
  void main() {
    vec2 p=vec2(q.x,-q.y*.91);
    float aa=min(.048,max(.002,fwidth(p.y)*.61));
    float smile=state.x,open=state.y,roundness=state.z,flatness=state.w;
    p.x-=extras.x*.216;
    float w=mix(.63+.216*smile,.38,roundness);
    float x=abs(p.x)/w;
    float line=(1.-flatness)*(.56*x*(1.-x)-.122*x*(1.+smile));
    line+=.164*extras.y*sin(4.*p.x/w+1.9)-.24*min(0.,smile)*x*x;
    float h=sqrt(max(0.,1.-x*x));
    float top=mix(mix(line,-.016-.226*x*x,open),-.44*h,roundness);
    float bottom=mix(top+open*.705*h*h,.51*h,roundness);
    float a=max(x-1.,max(top-p.y,p.y-bottom));
    float bridge=max(abs(p.x+extras.x*.216)-.026,abs(p.y+.245)-.245);
    bridge+=.056*smoothstep(.0,.51,max(max(roundness,flatness),extras.y));
    if(min(a-.038,bridge)>aa)discard;
    vec3 c=mix(ink,red,1.-smoothstep(-.021,.023,a));
    float y=mix(.04,.712,open);
    float dist=length((p-vec2(.0,y))*vec2(.88,1.4));
    c=mix(c,tongue,(1.-smoothstep(.36-aa,.36+aa,dist))*(1.-smoothstep(-.037,.005,a))*open);
    if(bridge<.0&&p.y<top)c=ink;
    gl_FragColor=vec4(c,1.);
  }
`;

function patch(
  w: World3D,
  parent: THREE.Object3D,
  at: XYZ,
  width: number,
  height: number,
  bend: number,
  frag: string,
  f: FurPalette,
  side = 0
) {
  const geometry = w.geometry('patch/' + [width, height, bend], () => {
    const g = new THREE.PlaneGeometry(width, height, 24, 20);
    const v = g.getAttribute('position');
    for (let i = 0; i < v.count; i++) {
      const x = v.getX(i),
        y = v.getY(i);
      // Conform the smile to the muzzle. A flat patch cuts into the
      // cheek when the mouth widens and floats off it in profile.
      const z = side
        ? -bend * (x * x + 0.61 * y * y)
        : 0.363 * (Math.sqrt(Math.max(0.001, 1 - (x / 0.746) ** 2 - ((y + 0.028) / 0.412) ** 2)) - 1);
      v.setZ(i, z);
    }
    return g;
  });
  const state = new THREE.Vector4(0, 0, 1, side),
    lids = new THREE.Vector4();
  const color = (s: string) => ({ value: new THREE.Vector3(...lin(s)) });
  const material = new THREE.ShaderMaterial({
    vertexShader: FACE_VERTEX,
    fragmentShader: frag,
    uniforms: {
      ink: color(f.eye),
      iris: color(f.iris),
      ringColor: color(f.irisRing),
      white: color(f.sclera),
      shade: color(f.scleraShade),
      tongue: color(f.blush),
      red: color(f.mouthIn),
      state: { value: state },
      lids: { value: lids },
      extras: { value: new THREE.Vector4() },
    },
  });
  const mesh = w.mesh(geometry, w.own(material), at, parent);
  mesh.layers.disable(1);
  return { mesh, state, lids, extras: material.uniforms.extras!.value as THREE.Vector4 };
}

export interface Acting3D {
  /** A point in the set. Both eyes and the head follow it. */
  watch?: XYZ;
  attention?: number;
  yaw?: number;
  roll?: number;
  /** World-space paw centres, replacing the default pose's reaches.
   * N is the actor's right (on our left as we face it). */
  pawN?: XYZ;
  pawF?: XYZ;
  /** For contact, aim all the way to the fingertip instead. */
  tipN?: XYZ;
  tipF?: XYZ;
  weightN?: number;
  weightF?: number;
}

// The two edges tighten at different rates. Pairing them explicitly
// keeps the crest round all the way down to the return of the curl.
const plumeProfile = [
  [0.31, 0.43, 0.45, 0.69, 0.08],
  [0.97, 0.12, 0.85, 1.09, 0.52],
  [1.72, 0.11, 1.0, 1.6, 0.746],
  [2.325, 0.43, 1.109, 2.319, 0.861],
  [2.624, 1.064, 1.179, 3.219, 0.913],
  [2.656, 1.752, 1.578, 4.179, 1.037],
  [2.665, 2.169, 2.387, 4.666, 1.144],
  [2.734, 2.617, 3.282, 4.701, 1.109],
  [2.958, 2.893, 4.098, 4.15, 0.964],
  [3.304, 2.992, 4.428, 3.299, 0.827],
  [3.553, 2.772, 4.296, 2.568, 0.636],
  [3.557, 2.538, 3.917, 2.186, 0.486],
  [3.365, 2.372, 3.584, 2.095, 0.335],
  [3.138, 2.383, 3.246, 2.176, 0.213],
  [3.006, 2.436, 3.006, 2.436, 0],
] as const;

function curlPlume(turn: number, bend: number, curl: number): Rail3D[] {
  return plumeProfile.map(([z1, y1, z2, y2, r], i) => {
    const k = i / (plumeProfile.length - 1),
      a = (turn + bend * k) * 0.74;
    const angle = a < 0 ? 0.338 * Math.tanh(a / 0.338) : a;
    const co = Math.cos(angle),
      si = Math.sin(angle);
    const point = (z: number, y: number): XYZ => [
      0,
      y + Math.min(1, Math.max(0, y - 0.083)) * ((co - 1) * (y - 0.56) + si * z + 0.34 * (curl - 1) * (y - 0.56)),
      (-z * co + (y - 0.49) * si) / Math.sqrt(Math.max(0.41, curl)),
    ];
    return [point(z1, y1), point(z2, y2), r];
  });
}

function accessories(w: World3D, root: THREE.Group, head: THREE.Group, gear: SquirrelSpec['gear']) {
  if (!gear) return;
  if (gear.hat || gear.cap) {
    const hard = gear.hat;
    const paint: Finish3D = hard
      ? { color: G.hardhat, light: G.stripe, shade: G.hardhatShade, gloss: 0.32 }
      : { color: G.toolbox, light: G.toolboxLit, shade: G.vestShade, gloss: 0.025 };
    const crown = w.group(head, [0, 0.719, 0.231]);
    w.ball([0, 0.025, 0], [0.925, 0.484, 0.798], paint, crown);
    w.ball([0, -0.03, hard ? 0.153 : 0.514], [hard ? 1.056 : 0.868, 0.072, hard ? 0.986 : 0.78], paint, crown);
    if (hard) {
      for (const s of [-1, 0, 1])
        w.ball([0.318 * s, 0.18, 0.07], [0.097, 0.376 - 0.043 * s * s, 0.697 - 0.036 * s * s], paint, crown, 20);
    } else {
      w.ball([0, 0.49, 0], [0.093, 0.066, 0.086], G.toolbox, crown, 16);
      w.tube(
        [
          [0, 0.5, 0],
          [0, 0.44, 0.399],
          [0, 0.29, 0.671],
          [0, 0.02, 0.798],
        ],
        0.012,
        G.toolbox,
        crown
      );
    }
  }
  if (gear.glasses) {
    w.tube(
      [
        [-0.2, 0.036, 1.12],
        [0, 0.064, 1.158],
        [0.2, 0.036, 1.12],
      ],
      0.032,
      G.glasses,
      head
    );
    for (const s of [-1, 1]) {
      const frame = w.group(head, [0.579 * s, 0.031, 1.016]);
      frame.rotation.y = s * 0.39;
      w.hoop([0, 0, 0], 0.44, 0.039, G.glasses, frame).rotation.x = 0;
      w.ball([0, 0, 0.026], [0.438, 0.438, 0.035], { color: G.lens, glass: true, gloss: 0.15, opacity: 0.056 }, frame);
      w.tube(
        [
          [s * 0.433, 0.087, 0],
          [s * 0.522, 0.112, -0.271],
          [s * 0.615, 0.196, -0.574],
          [s * 0.75, 0.188, -0.89],
        ],
        0.031,
        G.glasses,
        frame
      );
    }
  }
  if (gear.backpack) {
    const pack = w.group(root, [0, 1.69, -0.912]);
    w.box([0, 0, 0], [1.39, 1.368, 0.651], { color: G.backpack, light: G.backpackLit, shade: G.strap }, 0.198, pack);
    w.box([0, -0.245, -0.29], [1.12, 0.603, 0.396], G.backpackLit, 0.135, pack);
    w.box([0, 0.003, -0.486], [1.07, 0.079, 0.03], G.strap, 0.012, pack);
    w.box([0.259, -0.062, -0.518], [0.078, 0.188, 0.017], G.hardhat, 0.007, pack);
    w.tube(
      [
        [-0.211, 0.668, 0],
        [-0.162, 0.857, 0],
        [0.162, 0.857, 0],
        [0.211, 0.668, 0],
      ],
      0.048,
      G.strap,
      pack
    );
  }
}

function limb(w: World3D, root: THREE.Group, head: THREE.Group, side: number, f: FurPalette, fur: Finish3D, suit: boolean) {
  const ear = w.group(head, [side * 0.67, 0.62, -0.22]);
  const outline = new Loft(
    [
      [-0.21, 0.023, 0.04],
      [0.03, 0.29, 0.16],
      [0.38, 0.352, 0.183],
      [0.69, 0.216, 0.123],
      [0.89, 0.115, 0.087],
      [1.065, 0.002, 0.01, 0.02, 0.075 * side],
    ],
    24
  );
  w.mesh(outline, fur, [0, 0, 0], ear);
  const inner = new Loft(
    [
      [-0.014, 0.01, 0.01],
      [0.14, 0.166, 0.078],
      [0.4, 0.2, 0.109],
      [0.73, 0.103, 0.052],
      [0.93, 0.001, 0.006, 0.012, 0.056 * side],
    ],
    24
  );
  w.mesh(inner, { color: f.ear, shade: f.earFold, light: f.inner }, [0, 0, 0.1], ear);
  w.ball([-side * 0.066, 0.2, 0.188], [0.119, 0.237, 0.038], f.earFold, ear, 16).rotation.z = 0.19 * side;
  const brow = w.group(head, [side * 0.541, 0.56, 0.696]);
  w.mesh(
    new Stroke3D([
      [-0.26, -0.06, -0.025, 0.003],
      [-0.13, 0.028, 0, 0.035],
      [0, 0.049, 0.015, 0.047],
      [0.138, 0.026, 0, 0.035],
      [0.26, -0.06, -0.025, 0.002],
    ]),
    { color: f.ear, light: f.base, shade: f.earFold },
    [0, 0, 0],
    brow
  );
  const eye = patch(w, head, [side * 0.581, 0.018, 0.869], 0.747, 0.726, 0.52, EYE, f, side);
  eye.mesh.rotation.y = side * 0.496;
  const leg = w.group(root);
  const under = w.contact([0, 0.011, 0.32], 0.64, 0.829, root, 0.74);
  const cloth: Finish3D = { color: G.suitLit, shade: G.suit, light: mixs(G.suitLit, G.suitTrim, 0.17), rim: 0.25 };
  const thigh = w.ball([0, 0.573, 0], [0.561, 0.74, 0.675], suit ? cloth : fur, leg);
  const foot = w.group(leg);
  w.ball([0, 0.136, 0.19], [0.366, 0.164, 0.475], { ...fur, shade: f.deep }, foot, 24);
  for (let j = -1; j <= 1; j++)
    w.ball([j * 0.193, 0.09, 0.511 - 0.043 * j * j], [0.153, 0.156, 0.24], { ...fur, shade: f.deep }, foot, 22);
  const arm = new Stroke3D(
    [
      [0, 0, 0, 0],
      [0, 0.61, 0.2, 0.26],
      [0.1, 1, 0.8, 0.1],
      [0.14, 1, 0.85, 0.01],
    ],
    { sides: 18, axis: [1, 0, 0] }
  );
  w.mesh(arm, suit ? cloth : { ...fur, shade: f.ear, light: mixs(f.light, f.base, 0.42) }, [0, 0, 0], root);
  const palm = w.group(root);
  w.ball([0, 0, 0], [0.219, 0.176, 0.203], { ...fur, shade: f.deep }, palm, 20);
  const digits = [];
  for (let j = -1; j <= 1; j++)
    digits.push(w.ball([j * 0.112, -0.03, 0.135], [0.077, 0.111, 0.155], { ...fur, shade: f.deep }, palm, 18));
  const thumb = w.ball([-0.155 * side, 0.098, 0.015], [0.097, 0.114, 0.127], fur, palm, 16);
  const tip = w.group(palm);
  return {
    side,
    ear,
    brow,
    eye,
    thigh,
    leg,
    foot,
    under,
    arm,
    palm,
    digits,
    thumb,
    tip,
    short: 0,
    shoulder: new THREE.Vector3(),
    elbow: new THREE.Vector3(),
  };
}

/** A three-dimensional member of the same cast, about 5.3 units tall.
 * Pose in the scene after positioning the root, before World3D.draw. */
export class Squirrel3D {
  readonly root: THREE.Group;
  readonly head: THREE.Group;
  readonly torso: THREE.Group;
  readonly tail: THREE.Group;
  readonly near: ReturnType<typeof limb>;
  readonly far: ReturnType<typeof limb>;
  private mouth: ReturnType<typeof patch>;
  private shade: THREE.Mesh;
  private tailShape: Ribbon3D;
  private tailPose: [number, number, number] = [0, 0, 1];
  private tailSide: number;
  private tailYaw: number;

  constructor(
    w: World3D,
    readonly spec: SquirrelSpec,
    o: { tailSide?: -1 | 1; tailYaw?: number; res?: number } = {}
  ) {
    const f = spec.fur,
      res = o.res ?? 0.86;
    const fur: Finish3D = { color: f.base, light: f.light, shade: f.shade, rim: 0.34, gloss: 0.013 };
    const root = (this.root = w.group()),
      body = (this.torso = w.group(root)),
      head = (this.head = w.group(body));
    const shared = JSON.stringify([f, res]);
    this.shade = w.contact([0, 0.009, 0], 2.26, 1.43, root, 0.64);
    const skull = w.geometry(
      'skull',
      () =>
        new Loft(
          [
            [-1.05, 0.01, 0.02, 0.17],
            [-0.96, 0.56, 0.55, 0.16],
            [-0.81, 1, 0.79, 0.083],
            [-0.62, 1.207, 0.888, 0.063],
            [-0.405, 1.247, 0.932],
            [-0.23, 1.146, 0.944],
            [0.025, 1.106, 0.94],
            [0.35, 1.037, 0.894],
            [0.605, 0.899, 0.763],
            [0.82, 0.68, 0.598],
            [0.94, 0.428, 0.39],
            [1, 0.002, 0.002],
          ],
          56
        )
    );
    w.mesh(
      skull,
      w.painted('face/' + shared, () => w.skin(coat(f, true, res))),
      [0, 0, 0],
      head
    );
    const cheek: Finish3D = {
      color: f.cream,
      shade: f.creamShade,
      light: mixs(f.cream, f.glint, 0.2),
      rim: 0.37,
      gloss: 0,
    };
    w.ball([0, -0.543, 0.853], [0.746, 0.412, 0.363], cheek, head, 44);
    const nose = new Loft(
      [
        [-0.111, 0.021, 0.023],
        [-0.046, 0.115, 0.083],
        [0.026, 0.167, 0.106],
        [0.073, 0.135, 0.087],
        [0.103, 0.01, 0.002],
      ],
      22
    );
    w.mesh(nose, { color: f.nose, light: f.iris, shade: f.eye, rim: 0, gloss: 0.21 }, [0, -0.273, 1.211], head);
    w.ball([-0.033, -0.228, 1.304], [0.039, 0.014, 0.012], f.glint, head, 14);
    this.mouth = patch(w, head, [0, -0.515, 1.225], 0.885, 0.683, 0.47, MOUTH, f);
    const locks = spec.gear?.hat || spec.gear?.cap ? 0 : spec.tuft ? 3 : 2;
    for (let j = 0; j < locks; j++) {
      const s = spec.tuft ? 1.22 : 1;
      w.mesh(
        new Stroke3D(
          [
            [0, 0, 0, 0.01],
            [0, 0.116, 0.03, 0.142 * s],
            [0.119, 0.24, 0.032, 0.103 * s],
            [0.273, 0.346, 0.017, 0.002],
          ],
          { sides: 15, axis: [0, 0, 1], flatten: 0.56 }
        ),
        fur,
        [(j - 0.64) * 0.115, 0.827, 0.567 - j * 0.061],
        head
      ).rotation.x = -0.63 - j * 0.17;
    }
    const chest = new Loft([
      [0.05, 0.015, 0.02],
      [0.12, 0.61, 0.582],
      [0.44, 0.955, 0.901],
      [0.87, 1.053, 1.035],
      [1.26, 1.013, 0.939],
      [1.73, 0.875, 0.795],
      [2.2, 0.754, 0.68],
      [2.52, 0.557, 0.53],
      [2.89, 0.41, 0.477],
      [3, 0.031, 0.044],
    ]);
    w.mesh(
      chest,
      w.painted('body/' + shared + JSON.stringify(spec.gear), () => w.skin(coat(f, false, res, spec.gear))),
      [0, 0, 0],
      body
    ).scale.x = spec.slim ?? 1;
    accessories(w, body, head, spec.gear);
    this.near = limb(w, root, head, -1, f, fur, !!spec.gear?.suit);
    this.far = limb(w, root, head, 1, f, fur, !!spec.gear?.suit);
    this.tail = w.group(root);
    this.tailSide = o.tailSide ?? 1;
    this.tailYaw = o.tailYaw ?? 0.874;
    this.tailShape = new Ribbon3D(curlPlume(0, 0, 1), [1, 0, 0], 40, 6);
    w.mesh(
      this.tailShape,
      w.painted('plume/' + shared, () => w.skin(plume(f, res), { rim: 0.32, shade: [0.67, 0.43, 0.41] })),
      [0, 0, 0],
      this.tail
    );
    this.pose(POSE.stand);
  }

  /** Joint and attachment positions in the set, including all the
   * transforms on the character's parents. */
  point(node: THREE.Object3D, offset: XYZ = [0, 0, 0]): XYZ {
    return coords(node.localToWorld(pt(offset)));
  }

  pose(p: SqPose, action: Acting3D = {}) {
    const { root, head, torso } = this;
    const e = p.expr ?? {},
      gaze = clamp(action.attention ?? 1),
      scale = 1.046 * (this.spec.head ?? 1);
    const local = (v: XYZ) => coords(root.worldToLocal(pt(v)));
    const body = (v: XYZ) => coords(pt(v).applyMatrix4(torso.matrix));
    const lift = Math.max(-0.04, (p.lift - 16) * 0.01),
      up = -p.dy * 0.01;
    torso.position.set(0, up + lift, p.dx * 0.01);
    torso.rotation.x = p.lean;
    torso.scale.y = p.sy * (1 - 0.05 * (1 - smootherstep(0, 16, p.lift)));
    torso.updateMatrix();
    head.position.set(0, 3.521, 0.022);
    head.scale.set(scale, scale / torso.scale.y, scale);
    let yaw = action.yaw ?? p.turn * 0.43,
      pitch = p.head * 0.73,
      dx = e.lookX ?? 0,
      dy = e.lookY ?? 0;
    const watch = action.watch;
    if (watch) {
      const d = pt(local(watch)).sub(pt(body([0, 3.578, 0.025])));
      const pan = Math.atan2(d.x, d.z),
        tilt = Math.atan2(-d.y, Math.hypot(d.x, d.z)) - p.lean;
      // Release a target that goes behind the body instead of flipping
      // the head across its full range as the azimuth crosses pi.
      const k = gaze * smootherstep(0, 0.25, d.length()) * (1 - smootherstep(2.01, Math.PI, Math.abs(pan)));
      yaw = lerp(yaw, clamp(0.76 * pan, -1.1, 1.1), k);
      pitch = lerp(pitch, clamp(0.69 * tilt, -0.48, 0.47), k);
      dx = lerp(dx, clamp(2 * (pan - yaw), -1, 1), k);
      dy = lerp(dy, clamp(2.7 * (tilt - pitch), -1, 1), k);
    }
    head.rotation.set(pitch, yaw, action.roll ?? 0, 'YXZ');
    this.mouth.state.set(e.smile ?? 0, clamp(Math.max(e.open ?? 0, p.mouth)), e.round ?? 0, e.flat ?? 0);
    this.mouth.extras.set(e.asym ?? 0, e.wavy ?? 0, 0, 0);
    const shadow = 1 - smootherstep(0.04, 2.3, up + lift);
    this.shade.scale.set(4.52 * shadow, 2.86 * shadow, 1);
    this.shade.visible = shadow > 0;
    this.tail.position.set(0, up + lift, p.dx * 0.01);
    this.tail.rotation.set(0, -this.tailSide * this.tailYaw, 0);
    const bend = p.tailBend ?? 0;
    if (p.tail !== this.tailPose[0] || bend !== this.tailPose[1] || p.tailCurl !== this.tailPose[2]) {
      this.tailPose = [p.tail, bend, p.tailCurl];
      this.tailShape.shape(curlPlume(...this.tailPose));
    }
    for (const arm of [this.near, this.far]) {
      const { eye, side } = arm,
        isN = side < 0;
      const ears = p.ears + (e.ears ?? 0);
      arm.ear.rotation.set(
        -0.09 + ears * 0.13,
        side * 0.31,
        -side * (0.095 - 0.082 * ears + 0.43 * (e.droop ?? 0)) + (isN ? p.earTwitch * 0.28 : 0)
      );
      arm.brow.rotation.set(-0.31, 0.527 * side, -side * 0.48 * (e.slant ?? 0));
      arm.brow.position.y = 0.538 + (e.asym ?? 0) * side * 0.088 + 0.038 * (e.wide ?? 0);
      eye.state.set(dx * 0.366, -dy * 0.35, clamp(p.eye, 0, 1.04), side);
      eye.lids.set((e.lidU ?? 0) + (e.asym ?? 0) * side * 0.098, (e.lidL ?? 0) * 0.83, (e.slant ?? 0) * 0.225, 0);
      eye.extras.set(e.converge ?? 0, e.cheek ?? 0, 0, 0);
      eye.mesh.scale.y = 1 + 0.086 * (e.wide ?? 0);
      const plant = isN ? p.plantN : p.plantF;
      const step = isN ? p.stepN : p.stepF;
      arm.leg.position.set(
        side * 0.779,
        Math.max(0, plant ? -plant[1] * 0.01 : step * 0.01),
        0.042 + (plant?.[0] ?? 0) * 0.01 + 0.348 * (1 - smootherstep(0, 16, p.lift))
      );
      arm.foot.rotation.x = isN ? p.footN : p.footF;
      // The heel leads a step. Raise it enough for the toes to skim
      // the floor when the foot pitches forward.
      arm.leg.position.y = Math.max(arm.leg.position.y, 0.7 * Math.sin(arm.foot.rotation.x));
      const contact = 1 - smootherstep(0.016, 0.46, arm.leg.position.y);
      arm.under.position.set(arm.leg.position.x, 0.011, arm.leg.position.z + 0.32);
      arm.under.scale.set(1.28 * contact, 1.66 * contact, 1);
      arm.under.visible = contact > 0;
      arm.thigh.position.set(
        0.051 * side,
        0.76 + 0.109 * (p.gait ?? 0) + (lift + up - arm.leg.position.y) * 0.5,
        0.008 - arm.leg.position.z * 0.52
      );
      arm.thigh.rotation.x = 0.09 - (plant?.[0] ?? 0) * 0.005;
      arm.thigh.scale.y = 0.74 - 0.036 * (p.gait ?? 0) + Math.max(-0.18, (lift + up - arm.leg.position.y) * 0.5);
      const a = isN ? p.armN : p.armF,
        point = clamp(isN ? p.pointN : (p.pointF ?? 0));
      const k = isN ? p.reachK : (p.reachKF ?? 1),
        s = body([side * 0.622, 2.269, 0.181]);
      const liftArm = smootherstep(-0.64, 1.69, a.sh);
      const idle = a.rot === undefined ? 1 : (a.idle ?? 0);
      const spread = (a.ab ?? (a.rot === undefined ? 0.1 : 0.16)) - 0.1 * idle + (a.rot ?? 0) * 0.16 * (1 - idle);
      const fore = a.sh + a.el,
        swing = (p.gait ?? 0) * 0.56;
      const upArm = smootherstep(1.78, 2.66, fore) * (0.22 + 0.78 * smootherstep(0.09, 0.34, spread));
      // On the backswing the wrist passes around the belly. Keep
      // that path outside the pear shape even under a forward lean.
      const around = 1 - smootherstep(-0.58, 0.59, a.sh);
      const rest = body([
        side *
          (swing * (0.83 + 0.91 * around) +
            0.319 +
            spread * (1.91 - 0.53 * point) +
            0.37 * smootherstep(0.07, 0.17, spread) * smootherstep(2.34, 2.66, fore) +
            upArm * (0.112 + 0.365 * spread)),
        1.53 + liftArm * (0.73 + 0.37 * point) + upArm * 1.08 - 0.19 * swing,
        1.061 + liftArm * (0.532 + 0.356 * point) - 1.04 * spread * upArm + swing * (1.42 * Math.sin(a.sh) - 0.26),
      ]);
      const tip = isN ? action.tipN : action.tipF,
        paw = isN ? action.pawN : action.pawF;
      const dest = tip ?? paw,
        weight = clamp((isN ? action.weightN : action.weightF) ?? 1);
      const aim = dest ? mix3(rest, local(dest), weight) : rest;
      const ext = tip ? weight * (0.293 + 0.263 * point) : 0;
      const reach = reach3(s, aim, [1.61 * side, 1.02, 0.18], 0.715 * k, 0.76 * k + ext);
      const axis = pt(reach.hand).sub(pt(reach.elbow)).normalize();
      const hand = coords(pt(reach.hand).addScaledVector(axis, -ext)),
        elbow = reach.elbow;
      arm.palm.position.set(...hand);
      arm.palm.quaternion.setFromUnitVectors(Z, axis);
      arm.shoulder.set(...s);
      arm.elbow.set(...elbow);
      arm.short = reach.short;
      const d = arm.digits[1]!;
      d.scale.z = 0.158 + 0.129 * point;
      d.position.z = 0.135 + 0.134 * point;
      for (const digit of arm.digits) digit.rotation.x = 0.59 * (a.curl ?? 0) * (1 - point) * (tip ? 1 - weight : 1);
      d.position.y = 0;
      arm.tip.position.set(0, d.position.y, d.position.z + d.scale.z);
      const r = 0.251 * Math.pow(k, 0.28),
        u = mix3(s, elbow, 0.36),
        v = mix3(elbow, hand, 0.55);
      arm.arm.shape([
        [...s, 0.12],
        [...u, r],
        [...elbow, r * 1.16],
        [...v, r * 0.86],
        [...hand, 0.136],
      ]);
    }
    return this;
  }
}
