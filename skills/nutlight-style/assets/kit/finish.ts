// Paint shared by the halls, instruments and outdoor structures.
// All geometry lives in the caller's coordinate system, including the light.
import { css, mixs } from './color';
import { ell, lgrad, rgrad } from './props';
import { rr } from './art';
import type { Rig } from './light';
import type { Path } from './motion';
import { fbm1, mulberry32 } from '../engine/util';

export type C2 = CanvasRenderingContext2D;
type Fill = string | CanvasGradient;

/** Pool of light or shadow with a soft edge. */
export function pool(c: C2, x: number, y: number, rx: number, ry: number, color: string, a: number) {
  if (!(rx > 0 && ry > 0 && a > 0)) return;
  c.save(); c.translate(x, y); c.scale(rx, ry);
  c.fillStyle = rgrad(c, 0, 0, 1, [[0,css(color,a)], [.36,css(color,.57*a)], [1,css(color,0)]]);
  c.fillRect(-1, -1, 2, 2); c.restore();
}

/** A strip light sunk into a surface, in the surface's own perspective. */
export function strip(c: C2, x: number, y: number, w: number, h: number, color: string, shine: string, a = 1) {
  if (!(w > 0 && h > 0 && a > 0)) return;
  c.save(); c.globalAlpha *= a;
  const path = rr(x, y, w, h, Math.min(w,h) * .38);
  const r = Math.min(w,h) * 3;
  pool(c, x + w/2, y + h/2, .82*w + r, .82*h + r, color, .49);
  c.fillStyle = color; c.fill(path);
  c.fillStyle = css(shine, .52); c.fill(rr(x + .05*w, y + .09*h, .9*w, .52*h, Math.min(w,h)*.23));
  c.restore();
}

/** Brush and reflections around a turned piece. The near-white strips sit
 * beside dark reflections, so even a small lit collar has a metallic edge. */
export function metal(c: C2, R: Rig, left: number, right: number, brass = false) {
  const k = R.c, d = brass ? mixs(k.rackGroove,k.woodDark,.32) : k.structDeep;
  const body = brass ? mixs(k.metal,k.windowWarm,.24) : k.metal;
  const edge = brass ? k.windowWarm : k.metalLit, light = mixs(edge,k.paper,.64);
  const lamp = mixs(k.windowWarm,k.paper,.32);
  return lgrad(c,left,0,right,0,[
    [0,light],[.012,edge],[.018,body],[.056,d],[.088,body],[.095,edge],[.123,edge],[.124,body],
    [.25,d],[.259,body],[.278,light],[.289,edge],[.294,body],[.38,d],[.53,body],[.535,d],
    [.646,body],[.716,edge],[.718,lamp],[.741,light],[.753,body],[.83,body],[.843,d],
    [.966,body],[.975,edge],[.986,lamp],[1,d],
  ]);
}

/** Circular down-light, cylinder collar or elliptical bearing. */
export function band(c: C2, x: number, y: number, rx: number, ry: number, h: number,
    side: Fill, face: Fill, edge: Fill, underside = false) {
  const p = new Path2D(), a = underside ? -1 : 1;
  c.save(); c.translate(x, y); c.scale(1,a);
  p.ellipse(0, 0, rx, ry, 0, 0, Math.PI);
  p.lineTo(-rx,h); p.ellipse(0,h,rx,ry,0,Math.PI,0,true); p.closePath();
  c.fillStyle = side; c.fill(p);
  c.fillStyle = face; c.fill(ell(0,0,rx,ry));
  c.strokeStyle = edge; c.lineWidth = Math.max(1, rx * .008); c.stroke(ell(0,0,rx,ry));
  c.restore();
}

type Box = readonly [number, number, number, number];
export interface ReliefOptions {
  /** Width of the edge turned to the light, in drawing units. */
  edge?:number;
  /** How deeply the far side falls into the local shadow. */
  shade?:number;
  /** Cut into a surface, e.g. the well a button sits in. */
  inset?:boolean;
  /** A band of reflected light on a polished surface. */
  gloss?:number;
  /** Optional colour for the facet towards the key. */
  lit?:string;
  /** Extra drawing clipped to this silhouette, under the bevel. */
  detail?:(c:C2)=>void;
}

/** Shade any closed silhouette in its location's light. Use a few paths
 * from the large masses down to the details. The lit and dark crescents
 * are made by moving the original path, so they also fit curved edges. */
export function relief(c:C2,R:Rig,path:Path2D,[x,y,w,h]:Box,color:string,o:ReliefOptions={}) {
  const {edge=Math.min(w,h)*.058,shade=.47,gloss=0,inset=false}=o;
  const [lx,ly]=R.L;
  const lit=o.lit??mixs(color,R.hex.key,.46), dark=mixs(color,R.hex.shadow,shade);
  const cx=x+w*.5,cy=y+h*.5, r=(Math.abs(lx)*w+Math.abs(ly)*h)*.5;
  const dx=lx*r,dy=ly*r;
  c.save();
  c.fillStyle=lgrad(c,cx+dx,cy+dy,cx-dx,cy-dy,[[0,lit],[.34,mixs(color,lit,.23)],[.54,color],[1,dark]]);
  c.fill(path);c.clip(path);
  if(o.detail){c.save();o.detail(c);c.restore()}
  if(gloss>0){
    const sheen=mixs(lit,R.c.paper,.69);
    c.fillStyle=lgrad(c,x,y,x+w,y+h*.54,[[0,css(sheen,0)],[.22,css(sheen,.32*gloss)],
      [.221,css(sheen,.65*gloss)],[.263,css(sheen,.3*gloss)],[.264,css(sheen,0)],
      [.61,css(sheen,0)],[.611,css(sheen,.38*gloss)],[.78,css(sheen,0)]]);
    c.fillRect(x,y,w,h);
  }
  if(edge>0){
    // A translated silhouette removed from the enclosing rectangle.
    const lip=(by:number,fill:string)=>{
      const cut=new Path2D();
      cut.rect(x-1,y-1,w+2,h+2);
      cut.addPath(path,{e:-by*lx,f:-by*ly});
      c.fillStyle=fill;c.fill(cut,'evenodd');
    };
    const s=inset?-1:1;
    lip(-s*edge*1.78,css(mixs(dark,R.c.ink,.36),.49));
    lip(s*edge,css(lit,.82));
    lip(s*edge*.26,css(mixs(lit,R.c.paper,.72),.83));
  }
  c.restore();
}

/** Staggered courses of tile, stone, panels or boards. A front-facing
 * wall, a ground painting in perspective, or the inside of a relief.
 * Seed the variation once in the painter, never in the frame loop. */
export function paving(c:C2,R:Rig,[x,y,w,h]:Box,color:string,o:{
  cols?:number;rows?:number;gap?:number;stagger?:number;variation?:number;
  seed?:number;gloss?:number;edge?:number;round?:number;
}={}){
  const {cols=12,rows=8,stagger=.5,variation=.18,seed=29}=o;
  const dx=w/cols,dy=h/rows,g=o.gap??Math.min(dx,dy)*.02;
  const rnd=mulberry32(seed);
  c.save();
  c.beginPath();c.rect(x,y,w,h);c.clip();
  c.fillStyle=mixs(color,R.hex.shadow,.65);c.fillRect(x,y,w,h);
  for(let i=0;i<rows;i++)for(let j=-1;j<cols;j++){
    const value=rnd()-.49;
    const tone=mixs(color,value>0?R.hex.key:R.hex.shadow,Math.abs(value)*2*variation);
    const rect:Box=[x+dx*(j+(i%2)*stagger)+g*.5,y+i*dy+g*.5,dx-g,dy-g];
    const tile=rr(...rect,o.round??g);
    relief(c,R,tile,rect,tone,{shade:.18,gloss:o.gloss,edge:o.edge??Math.min(dx,dy)*.035});
  }
  c.restore();
}

/** A reflected strip of light on glass or polish. Set the origin where
 * the surface begins. The bright stripe and its near and far bands fade
 * together. Clip to a window, a puddle or a floor before painting.
 * Use Stage.reflect instead for a moving subject. */
export function gleam(
  c: C2,
  x: number,
  y: number,
  w: number,
  h: number,
  light: string,
  o: { alpha?: number; drift?: number; seed?: number } = {}
) {
  const a = o.alpha ?? 0.72;
  if (!(w > 0 && h > 0 && a > 0)) return;
  const rnd = mulberry32(o.seed ?? 17);
  c.save();
  c.translate(x, y);
  c.transform(w, 0, o.drift ?? 0, h, 0, 0);
  c.globalAlpha *= Math.min(1, a);
  pool(c, 0, 0.146, 1.68, 0.973, light, 0.51);
  const stripe = (u: number, b: number, k: number, end: number) => {
    c.fillStyle = lgrad(c, 0, 0, 0, end, [
      [0, css(light, k)],
      [0.34, css(light, 0.86 * k)],
      [0.73, css(light, 0.32 * k)],
      [1, css(light, 0)],
    ]);
    c.fillRect(u, 0, b, end);
  };
  stripe(-0.5, 1, 0.37, 1);
  const core = 0.18 + 0.29 * rnd(),
    shift = (rnd() - 0.5) * 0.41;
  stripe(shift - core * 0.5, core, 0.89, 0.83);
  stripe(shift + core * 0.59, 0.053, 0.76, 0.66);
  for (const side of [-1, 1]) {
    stripe(side * (0.55 + 0.08 * rnd()), 0.058, 0.36, 0.93);
    stripe(side * (0.69 + 0.26 * rnd()), 0.13, 0.36, 0.8);
    stripe(side * (1.22 + 0.271 * rnd()), 0.028, 0.54, 0.75);
  }
  c.restore();
}

/** A painted bank following any path, for distance haze, steam,
 * suspended sediment or a band of stars. Bake once in a soft layer.
 * Width is the radius of the main mass. Leave another width free
 * at its edges. Dust is the number of small flecks near the light. */
export function paintMist(
  c: C2,
  R: Rig,
  path: Path,
  width: number,
  o: {
    base?: string;
    lit?: string;
    accent?: string;
    seed?: number;
    dust?: number;
    alpha?: number;
  } = {}
) {
  if (!(width > 0 && path.len > 0)) return;
  const { base = R.c.cloud, lit = R.c.cloudLit, accent = R.c.paper, seed = 19, dust = 0, alpha = 1 } = o;
  const rng = mulberry32(seed);
  const rate = Math.min(36, Math.max(2, path.len / width));
  c.save();
  c.globalAlpha *= alpha;
  // Broad changes of value first. A narrower broken edge, displaced
  // along the normal, leaves a darker lane between two lit banks.
  for (let layer = 0; layer < 4; layer++) {
    const count = Math.ceil(rate * (4 + layer * 7));
    for (let i = 0; i < count; i++) {
      const u = (i + 0.6 * rng()) / count;
      const p = path.atU(u),
        v = u * rate;
      const amount = Math.sin(Math.PI * u);
      const r = (width * (0.38 + 0.93 * rng()) * (0.28 + amount * 0.72)) / Math.pow(1.964, layer);
      const q = fbm1(v * 0.64, 3, seed + 68);
      const lane = fbm1(v * 1.264, 4, seed + 57);
      const b = width * (0.42 * lane + (layer === 1 ? 0.22 : layer === 2 ? -0.196 : 0) + 0.21 * (rng() - 0.5));
      const fill =
        layer === 0 ? base : layer === 1 ? mixs(base, lit, 0.47 + 0.43 * q) : layer === 2 ? lit : mixs(lit, accent, 0.57);
      c.save();
      c.translate(p.x, p.y);
      c.rotate(p.angle);
      const power = amount * (0.64 + 0.48 * q);
      pool(c, 0, b, r * 1.27, r * (0.47 + 0.41 * rng()), fill, power * (layer === 0 ? 0.48 : layer === 1 ? 0.36 : 0.215));
      if (layer > 0) {
        for (let j = 0; j < 7; j++) {
          const f = r * (0.22 + 0.42 * rng());
          pool(c, (rng() - 0.5) * r * 1.11, b + (rng() - 0.5) * r * 0.71, f, f * 0.57, fill, power * 0.103);
        }
      }
      c.restore();
    }
  }
  for (let i = 0; i < dust; i++) {
    const u = rng(),
      p = path.atU(u);
    const off = width * (rng() + rng() + rng() - 1.5) * 0.549;
    const r = width * (0.00124 + 0.00442 * rng() ** 3);
    c.fillStyle = css(i % 3 ? accent : lit, (0.11 + 0.66 * rng()) * Math.sin(Math.PI * u));
    c.fill(ell(p.x - off * Math.sin(p.angle), p.y + off * Math.cos(p.angle), r, r));
  }
  c.restore();
}
