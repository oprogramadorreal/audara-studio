// Paint shared by the halls, instruments and outdoor structures.
// All geometry lives in the caller's coordinate system, including the light.
import { css, ebb, litBy, mixs } from './color';
import { sheetOver } from './nature';
import { ell, lgrad, rgrad } from './props';
import { rr, smooth, type Pt } from './art';
import type { Rig } from './light';
import type { Path } from './motion';
import { clamp, fbm1, mulberry32 } from '../engine/util';

export type C2 = CanvasRenderingContext2D;
type Fill = string | CanvasGradient;

/** Positions from -1 at the left edge to +1 at the right. Half
 * widths use the same scale. */
export type Reflections = readonly (readonly [position: number, radius: number, color: string])[];

/** Narrow columns of light with a softer falloff beside the core.
 * Clip to a surface first. Use Stage.reflect for moving subjects. */
export function reflectedBars(
  c: C2, cx: number, y: number, radius: number, h: number, bars: Reflections, polish = .69,
) {
  if (!(radius > 0 && h > 0 && polish > 0)) return;
  const a = Math.min(1, polish);
  c.save();
  for (const [x, w, col] of bars) {
    if (!(w > 0)) continue;
    const left = cx + (x - w) * radius, right = cx + (x + w) * radius;
    c.fillStyle = lgrad(c, left, 0, right, 0, [
      [0, css(col, 0)], [.31, css(col, .23 * a)], [.41, css(col, .54 * a)],
      [.54, css(col, .86 * a)], [.58, css(col, .51 * a)], [1, css(col, 0)],
    ]);
    c.fillRect(left, y, right - left, h);
  }
  c.restore();
}

/** Pool of light or shadow with a soft edge. A lamp's yellow sinks through amber and bronze as it thins, a cyan to blue. */
export function pool(c: C2, x: number, y: number, rx: number, ry: number, color: string, a: number) {
  if (!(rx > 0 && ry > 0 && a > 0)) return;
  const far = ebb(color);
  c.save(); c.translate(x, y); c.scale(rx, ry);
  c.fillStyle = rgrad(c, 0, 0, 1, [[0,css(color,a)], [.36,css(mixs(color,far,.5),.57*a)], [.7,css(far,.17*a)], [1,css(far,0)]]);
  c.fillRect(-1, -1, 2, 2); c.restore();
}

/** Light round a flat lamp: full across the box (x, y, w, h), then falling away over `r`, as far past an end as past a
 * side and round each corner. A pool stretched over a long bar lights its middle and leaves the ends dark. */
export function halo(c: C2, x: number, y: number, w: number, h: number, r: number, color: string, a: number) {
  if (!(w > 0 && h > 0 && r > 0 && a > 0)) return;
  // Bright against the lamp, then a long dim skirt: three bells of light over each other. All of them depend on nothing but
  // how far a point is from the lamp, so one falloff holds all three, and a small sheet of it stretches to any size.
  const bell = (u: number) => Math.max(0, (Math.exp(-4.2 * u * u) - 0.015) / 0.985), far = ebb(color), near = mixs(color, far, 0.4);
  const stops = [0, 0.05, 0.1, 0.15, 0.2, 0.28, 0.36, 0.45, 0.54, 0.66, 0.8, 1].map((u): [number, string] => {
    let tone = far, k = 0.22 * a * bell(u);
    for (const [q, col, by] of [[0.54, near, 0.3], [0.28, color, 0.5]] as const) {
      const over = by * a * bell(u / q), sum = over + k * (1 - over);
      if (sum > 0) tone = mixs(tone, col, over / sum);
      k = sum;
    }
    return [u, css(tone, k)];
  });
  // Its corners are quarters of a disc and its sides are bands, cut on whole pixels so they meet without a seam.
  const cut = (long: number) => { const q = Math.min(24 / r, 1000 / (long + 2 * r)), edge = Math.max(2, Math.round(r * q)); return [edge, Math.max(1, Math.round(long * q))] as const; };
  const [ex, mx] = cut(w), [ey, my] = cut(h), W = 2 * ex + mx, H = 2 * ey + my;
  // Setting a sheet down copies all of it, so a small lamp has a small one.
  const wide = W > 126 ? 1024 : 128, high = H > 126 ? 1024 : 128;
  const g = (glowSheets[(wide >> 10) + 2 * (high >> 10)] ??= Object.assign(document.createElement('canvas'), { width: wide, height: high }).getContext('2d', { willReadFrequently: true })!);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, W + 2, H + 2);
  g.fillStyle = stops[0]![1];
  g.fillRect(ex, ey, mx, my);
  g.fillStyle = rgrad(g, 0, 0, 1, stops);
  for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) { g.setTransform(u * ex, 0, 0, v * ey, u < 0 ? ex : ex + mx, v < 0 ? ey : ey + my); g.fillRect(0, 0, 1, 1); }
  g.fillStyle = lgrad(g, 0, 0, 1, 0, stops);
  g.setTransform(-ex, 0, 0, my, ex, ey); g.fillRect(0, 0, 1, 1);
  g.setTransform(ex, 0, 0, my, ex + mx, ey); g.fillRect(0, 0, 1, 1);
  g.setTransform(0, -ey, mx, 0, ex, ey); g.fillRect(0, 0, 1, 1);
  g.setTransform(0, ey, mx, 0, ex, ey + my); g.fillRect(0, 0, 1, 1);
  c.drawImage(g.canvas, 0, 0, W, H, x - r, y - r, w + 2 * r, h + 2 * r);
}
const glowSheets: (C2 | undefined)[] = [];

/** A strip light sunk into a surface, in the surface's own perspective. */
export function strip(c: C2, x: number, y: number, w: number, h: number, color: string, shine: string, a = 1) {
  if (!(w > 0 && h > 0 && a > 0)) return;
  c.save(); c.globalAlpha *= a;
  const t = Math.min(w, h), tall = h > w;
  // The glow starts from the middle of each rounded corner, so it comes round it too. (A wide panel glows no further
  // than a lamp half its width.)
  const q = t * .38;
  halo(c, x + q, y + q, w - 2 * q, h - 2 * q, q + 3.32 * (t < 12 ? t : Math.sqrt(12 * t)), color, 1);
  c.fillStyle = color; c.fill(rr(x, y, w, h, q));
  // The hot core runs the length of the tube, whichever way it lies.
  c.fillStyle = css(shine, .52);
  c.fill(tall ? rr(x + .24*w, y + .05*h, .52*w, .9*h, t*.23) : rr(x + .05*w, y + .09*h, .9*w, .52*h, t*.23));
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

/** Circular down-light, cylinder collar or elliptical bearing.
 * If a shaft passes through the face, paint it first and supply
 * its radius. The near rim wraps around it, with the far rim behind. */
export function band(c: C2, x: number, y: number, rx: number, ry: number, h: number,
    side: Fill, face: Fill, edge: Fill, underside = false, shaft = 0) {
  const p = new Path2D(), a = underside ? -1 : 1;
  c.save(); c.translate(x, y); c.scale(1,a);
  p.ellipse(0, 0, rx, ry, 0, 0, Math.PI);
  p.lineTo(-rx,h); p.ellipse(0,h,rx,ry,0,Math.PI,0,true); p.closePath();
  c.fillStyle = side; c.fill(p);
  const ring = ell(0,0,rx,ry);
  c.strokeStyle = edge; c.lineWidth = Math.max(1, rx * .008);
  if (shaft >= rx) {
    const rim = new Path2D();
    rim.ellipse(0, 0, rx, ry, 0, 0, Math.PI);
    c.stroke(rim);
  } else {
    if (shaft > 0) {
      const mask = new Path2D(), pad = c.lineWidth + 1;
      mask.rect(-rx - pad, -ry - pad, 2 * (rx + pad), 2 * (ry + pad));
      mask.moveTo(shaft, -ry - pad);
      mask.ellipse(0, 0, shaft, ry * (shaft / rx), 0, 0, Math.PI);
      mask.lineTo(-shaft, -ry - pad);
      mask.closePath();
      c.clip(mask, 'evenodd');
    }
    c.fillStyle = face; c.fill(ring);
    c.stroke(ring);
  }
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
  const lit=o.lit??litBy(color,R.hex.key,.46), dark=mixs(color,R.hex.shadow,shade);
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
  seed?:number;gloss?:number;edge?:number;round?:number; light?:string;
}={}){
  const {cols=12,rows=8,stagger=.5,variation=.18,seed=29}=o;
  if (!(cols>0 && rows>0 && w>0 && h>0 && Number.isFinite(cols+rows))) return;
  const dx=w/cols,dy=h/rows,g=Math.max(0,Math.min(o.gap??Math.min(dx,dy)*.02, .95*Math.min(dx,dy)));
  const light=o.light??R.hex.key;
  const rnd=mulberry32(seed);
  c.save();
  c.beginPath();c.rect(x,y,w,h);c.clip();
  c.fillStyle=mixs(color,R.hex.shadow,.65);c.fillRect(x,y,w,h);
  for(let i=0;i<rows;i++)for(let j=-1;j<cols;j++){
    const value=rnd()-.49;
    const tone=(value>0?litBy:mixs)(color,value>0?light:R.hex.shadow,Math.abs(value)*2*variation);
    const rect:Box=[x+dx*(j+(i%2)*stagger)+g*.5,y+i*dy+g*.5,dx-g,dy-g];
    const tile=rr(...rect,o.round??g);
    relief(c,R,tile,rect,tone,{shade:.18,lit:litBy(tone,light,.46),gloss:o.gloss,edge:o.edge??Math.min(dx,dy)*.035});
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

/** A painted bank of light or dust along any path: a nebula, distance haze, steam, sediment. It gathers in a few masses
 * of unequal length. Each is heaped up like cloud on one side, its heads cut out clean and sinking into its own colour
 * behind them, and trails off in a long slow line on the other. The brighter tones are smaller heaps inside. Bake it
 * once in a soft layer. Width is the radius of the main mass. Leave another width free at its edges. `dust` is the
 * number of small flecks near its light, `lean` the side that billows (1 or −1, across the path; default the upper). */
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
    lean?: 1 | -1;
  } = {}
) {
  if (!(width > 0 && path.len > 0)) return;
  const { base = R.c.cloud, lit = R.c.cloudLit, accent = R.c.paper, seed = 19, dust = 0, alpha = 1 } = o;
  const lean = o.lean ?? (path.atU(1).x < path.atU(0).x ? 1 : -1);
  const rng = mulberry32(seed);
  const at = (u: number, d: number): Pt => {
    const p = path.atU(u);
    return [p.x - d * Math.sin(p.angle), p.y + d * Math.cos(p.angle)];
  };
  const span = path.len / width;
  c.save();
  c.globalAlpha *= alpha;
  // The air around it, before any edge.
  const halo = Math.min(60, Math.ceil(span * 5));
  for (let i = 0; i < halo; i++) {
    const u = (i + rng()) / halo,
      [x, y] = at(u, width * 0.5 * (rng() - 0.5)),
      r = width * (0.9 + 0.8 * rng());
    pool(c, x, y, r * 1.3, r, base, 0.13 * Math.sin(Math.PI * u) ** 0.6);
  }
  const line = (u: number) => width * 0.42 * fbm1(u * span * 0.5, 3, seed + 57) * lean;
  // One long bank, and on it the masses where it thickens.
  const masses: [from: number, long: number, size: number][] = [[0, span, 0.74]];
  for (let v = 0.2 * rng(); v < span - 0.5; ) {
    const long = Math.min(span - v, 1.2 + 2.4 * rng());
    masses.push([v, long, 0.62 + 0.5 * rng()]);
    v += long * (0.62 + 0.34 * rng());
  }
  const pts = Array.from({ length: 25 }, (_, i) => path.atU(i / 24)), pad = width * 2.2;
  const x0 = Math.min(...pts.map((p) => p.x)) - pad, y0 = Math.min(...pts.map((p) => p.y)) - pad;
  const bw = Math.max(...pts.map((p) => p.x)) + pad - x0, bh = Math.max(...pts.map((p) => p.y)) + pad - y0;
  const tones = [base, mixs(base, lit, 0.4), mixs(base, lit, 0.8), mixs(lit, accent, 0.24), mixs(lit, accent, 0.62)];
  tones.forEach((tone, n) => {
    c.save();
    c.globalAlpha *= [0.4, 0.5, 0.5, 0.42, 0.4][n]!;
    sheetOver(c, x0, y0, bw, bh, (g) => {
      for (const [from, long, size] of n ? masses.slice(1) : masses) {
        const wide = width * size * [0.86, 0.66, 0.43, 0.24, 0.11][n]!, trim = long * [0, 0.05, 0.13, 0.22, 0.3][n]! * (0.6 + 0.8 * rng());
        const a = from + trim * rng() * 1.6, len = long - trim * 1.7;
        if (len < 0.3) continue;
        const swell = (v: number) => Math.sin(Math.PI * clamp((v - a) / len)) ** 0.7;
        const heads: { x: number; y: number; r: number; in: Pt }[] = [], crest: Pt[] = [], tail: Pt[] = [];
        for (let v = a; v < a + len; ) {
          const u = v / span, k = wide * swell(v), up = 0.2 + 0.42 * rng();
          // never so big that its underside shows below the long edge
          const r = Math.min(Math.max(k * (0.24 + 0.2 * n * rng() + 0.62 * rng() ** 2.4), width * 0.035 * swell(v)), k * (up + 0.36)) + 0.5, d = line(u) + lean * k * up, [x, y] = at(u, d);
          heads.push({ x, y, r, in: at(u, d - lean * r * 0.5) });
          crest.push([x, y]);
          v += (r / width) * (0.7 + 1.05 * rng() ** 1.5) + 0.02;
        }
        for (let i = 0; i <= 16; i++) {
          const v = a + (len * i) / 16, u = v / span;
          tail.push(at(u, line(u) - lean * wide * swell(v) * (0.34 + 0.5 * fbm1(v * 0.7, 2, seed + 13 * n + 5))));
        }
        g.fillStyle = tone;
        g.fill(smooth([...crest, ...tail.reverse()], true, 0.5));
        for (const p of heads) g.fill(ell(p.x, p.y, p.r, p.r));
        // Behind its bright brow each head sinks back into the mass.
        g.save();
        g.globalCompositeOperation = 'source-atop';
        const deep = n ? mixs(tone, tones[n - 1]!, 0.8) : mixs(tone, R.hex.shadow, 0.3);
        for (const p of heads) {
          g.fillStyle = rgrad(g, ...p.in, p.r * 1.4, [[0, css(deep, 0.62)], [0.5, css(deep, 0.42)], [1, css(deep, 0)]]);
          g.fill(ell(p.x, p.y, p.r, p.r));
        }
        g.restore();
      }
    });
    c.restore();
  });
  for (let i = 0; i < dust; i++) {
    const u = rng(),
      off = width * ((rng() + rng() + rng() - 1.5) * 0.62 + 0.1 * lean),
      [x, y] = at(u, off);
    // Flecks gather into swarms rather than an even sprinkle.
    if (fbm1(u * span * 1.7, 3, seed + 91) + 0.3 * rng() < 0.5) continue;
    const r = width * (0.0012 + 0.0042 * rng() ** 4);
    c.fillStyle = css(i % 3 ? accent : lit, (0.16 + 0.7 * rng()) * Math.sin(Math.PI * u));
    c.fill(ell(x, y, r, r));
  }
  c.restore();
}

/** A stud, indicator or nail head. Its key and drop shadow use
 * the same light as the surface supporting it. */
export function stud(c: C2, R: Rig, x: number, y: number, r: number, col = R.c.metalLit) {
  const [u, v] = R.L,
    dark = mixs(col, R.hex.shadow, 0.81),
    shine = mixs(col, R.c.paper, 0.82);
  c.fillStyle = css(R.hex.shadow, 0.61);
  c.fill(ell(x - u * r * 0.22, y - v * r * 0.22, r * 1.23, r * 1.23));
  c.fillStyle = lgrad(c, x + u * r, y + v * r, x - u * r, y - v * r, [
    [0, shine],
    [0.42, col],
    [0.83, dark],
    [1, col],
  ]);
  c.fill(ell(x, y, r, r));
  if (r >= 2) {
    c.fillStyle = shine;
    c.fill(ell(x + u * r * 0.42, y + v * r * 0.42, 0.34 * r, 0.15 * r, Math.atan2(-u, v)));
  }
}

/** Roll a painted edge around a profile or along any open curve.
 * For a cable, moulding, wire handle or tube, paint once. A Path
 * can also guide a moving detail or a hand on the same line. */
export function moulding(
  c: C2,
  R: Rig,
  shape: Path | Path2D,
  width: number,
  o: {
    color?: string;
    lit?: string;
    dark?: string;
    gloss?: number;
    shadow?: number;
    /** Wrapped joints at fractions of the way along a Path. */
    collars?: readonly number[];
  } = {}
) {
  if (!(width > 0)) return;
  const [x, y] = R.L;
  const color = o.color ?? R.c.metal,
    shine = o.lit ?? litBy(color, R.hex.key, 0.76),
    dark = o.dark ?? mixs(color, R.hex.shadow, 0.68);
  const ink = mixs(shine, R.c.paper, 0.75),
    gloss = o.gloss ?? 1;
  const p = 'pts' in shape ? new Path2D() : shape;
  if ('pts' in shape) {
    if (!(shape.len > 0)) return;
    for (let i = 0; i < shape.pts.length; i++) {
      const a = shape.pts[i]!;
      if (i === 0) p.moveTo(a.x, a.y);
      else p.lineTo(a.x, a.y);
    }
  }
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const stroke = (w: number, offset: number, paint: string) => {
    c.save();
    c.translate(x * offset * width, y * offset * width);
    c.strokeStyle = paint;
    c.lineWidth = w * width;
    c.stroke(p);
    c.restore();
  };
  const shadow = o.shadow ?? 0.52;
  if (shadow > 0) stroke(1.15, -0.13, css(R.hex.shadow, shadow));
  stroke(1, 0, dark);
  stroke(0.916, 0.036, shine);
  stroke(0.79, -0.003, color);
  stroke(0.53, -0.103, mixs(color, dark, 0.49));
  stroke(0.43, -0.002, color);
  stroke(0.21, 0.106, mixs(color, shine, 0.46));
  if (gloss > 0) {
    stroke(0.098, 0.25, css(shine, gloss));
    stroke(0.038, 0.29, css(ink, gloss));
    stroke(0.051, -0.333, css(shine, 0.54 * gloss));
  }
  if (o.collars && 'pts' in shape)
    for (const t of o.collars) {
      const a = shape.atU(t),
        b = shape.atU(t - 0.002),
        d = shape.atU(t + 0.002);
      c.save();
      c.translate(a.x, a.y);
      c.rotate(Math.atan2(d.y - b.y, d.x - b.x));
      c.scale(width, width);
      c.fillStyle = dark;
      c.fill(rr(-0.241, -0.55, 0.482, 1.12, 0.06));
      c.fillStyle = lgrad(c, 0, -0.55, 0, 0.55, [
        [0, shine],
        [0.06, dark],
        [0.18, color],
        [0.24, ink],
        [0.28, shine],
        [0.4, color],
        [0.79, dark],
        [0.94, shine],
        [1, dark],
      ]);
      c.fill(rr(-0.208, -0.57, 0.416, 1.14, 0.042));
      c.fillStyle = css(ink, 0.7);
      c.fillRect(-0.187, -0.53, 0.035, 1.06);
      c.fillStyle = css(dark, 0.66);
      c.fillRect(0.117, -0.56, 0.045, 1.12);
      c.restore();
    }
  c.restore();
}

/** Enamel on a solid face or clipped to a freestanding badge.
 * The callback draws in the original coordinates, below the glaze. */
export function enamel(
  c: C2,
  R: Rig,
  [x, y, w, h]: Box,
  color: string,
  o: {
    radius?: number;
    rim?: number;
    trim?: string;
    pins?: boolean;
    gloss?: number;
    detail?: (c: C2) => void;
  } = {}
) {
  const u = Math.min(w, h),
    r = o.radius ?? u * 0.114,
    e = Math.min(u * 0.23, o.rim ?? u * 0.063);
  if (!(u > 0 && e >= 0)) return;
  const inset = (d: number) => rr(x + d, y + d, w - 2 * d, h - 2 * d, Math.max(0, r - d * 0.74));
  const trim = o.trim ?? R.c.metal;
  const dark = mixs(color, R.hex.shadow, 0.76);
  c.save();
  relief(c, R, inset(0), [x, y, w, h], trim, { edge: e * 0.53, gloss: 0.87 });
  if (e > 0) {
    c.strokeStyle = dark;
    c.lineWidth = e * 0.29;
    c.stroke(inset(e * 0.84));
    c.strokeStyle = mixs(trim, R.c.paper, 0.4);
    c.lineWidth = e * 0.136;
    c.stroke(inset(0.59 * e));
  }
  relief(c, R, inset(e), [x + e, y + e, w - 2 * e, h - 2 * e], color, {
    inset: true,
    edge: e * 0.47,
    gloss: o.gloss ?? 0.22,
    detail: o.detail,
  });
  if (o.pins !== false) {
    const d = Math.min(0.36 * u, Math.max(2.42 * e, r * 0.718));
    for (const a of [x + d, x + w - d]) for (const b of [y + d, y + h - d]) stud(c, R, a, b, u * 0.025, trim);
  }
  c.restore();
}

/** A fan of light through a window, canopy, haze or water surface: a few broad shafts of unequal width, each with a narrow
 * blade beside it, that start clear of the opening, crisp there and softer the farther they reach. From and to are centres. The two widths set the beam's
 * spread. Paint in the appropriate layer so solids can pass in front. */
export function paintRays(
  c: C2,
  R: Rig,
  from: readonly [number, number],
  to: readonly [number, number],
  width: number,
  o: { endWidth?: number; color?: string; seed?: number; shafts?: number; dust?: number; alpha?: number } = {}
) {
  const { color = mixs(R.c.paper, R.c.lampLight, 0.5), seed = 31, shafts = 5, dust = 0, alpha = 0.64, endWidth = width * 1.93 } = o;
  const len = Math.hypot(to[0] - from[0], to[1] - from[1]);
  if (!(len > 0 && width > 0 && endWidth >= 0)) return;
  const rng = mulberry32(seed),
    v = Math.atan2(to[1] - from[1], to[0] - from[0]),
    far = ebb(color);
  c.save();
  c.translate(...from);
  c.rotate(v - Math.PI / 2);
  c.globalAlpha *= alpha;
  c.fillStyle = lgrad(c, 0, 0, 0, len, [
    [0, css(color, 0)],
    [0.05, css(color, 0.82)],
    [0.4, css(mixs(color, far, 0.35), 0.48)],
    [0.72, css(mixs(color, far, 0.7), 0.17)],
    [1, css(far, 0)],
  ]);
  const strength = c.globalAlpha,
    steps = 5;
  const beam = (u: number, span: number, k: number) => {
    // Nested sheets. Their edges part company with distance, and that is the softness.
    for (let i = 0; i < steps; i++) {
      const q = (i + 0.5) / steps - 0.5,
        near = span * 0.05 * q,
        off = span * 0.34 * q,
        a = u - 0.5,
        b = a + span;
      const p = new Path2D();
      p.moveTo((a - near) * width, 0);
      p.lineTo((b + near) * width, 0);
      p.lineTo((b + off) * endWidth, len);
      p.lineTo((a - off) * endWidth, len);
      p.closePath();
      c.globalAlpha = (strength * k) / steps;
      c.fill(p);
    }
  };
  beam(0, 1, 0.16);
  for (let i = 0; i < shafts; i++) {
    const b = (0.3 + 0.85 * rng() ** 1.4) / shafts, u = ((i + rng() * 0.6) / shafts) * (1 - b), k = 0.45 + 0.55 * rng();
    beam(u, b, k);
    // Something in the opening splits it: a narrow bright blade beside each broad shaft.
    beam(u + b * 1.18, b * (0.08 + 0.12 * rng()), k * 0.85);
  }
  c.fillStyle = color;
  for (let i = 0; i < dust; i++) {
    const u = rng(),
      x = (rng() - 0.5) * (width + u * (endWidth - width));
    c.globalAlpha = strength * (0.2 + 0.8 * rng()) * (1 - u * u);
    const r = len * (0.00056 + rng() ** 3 * 0.0024);
    c.fill(ell(x, len * u, r, r));
  }
  c.restore();
}

/** Recessed shelves. Paint each compartment from the centre of its
 * bottom edge, upward (-Y), or leave it closed. The rails, contact
 * edge and falloff from the shelf above go over the contents. */
export function paintCabinet(
  c: C2,
  R: Rig,
  [x, y, w, h]: Box,
  o: {
    rows?: number;
    cols?: number;
    seed?: number;
    frame?: string;
    back?: string;
    lip?: string;
    fill?: (c: C2, cell: { row: number; col: number; w: number; h: number; random: () => number }) => void;
  } = {}
) {
  const { rows = 4, cols = 3, frame = R.c.wood, back = R.c.woodDark, lip = R.c.metalLit, seed = 281 } = o;
  if (!(Number.isInteger(rows) && Number.isInteger(cols) && Math.min(rows, cols, w, h) > 0))
    throw Error('Give positive cabinet dimensions and whole rows and columns');
  const unit = Math.min(w / cols, h / rows),
    rail = 0.113 * unit;
  const dw = (w - 1.5 * rail) / cols,
    dh = (h - 1.5 * rail) / rows,
    cw = dw - rail,
    ch = dh - rail;
  const dark = mixs(back, R.hex.shadow, 0.64);
  c.save();
  relief(c, R, rr(x, y, w, h, 0.72 * rail), [x, y, w, h], frame, { edge: rail * 0.63, gloss: 0.28 });
  for (let j = 0; j < rows; j++) {
    const base = y + (j + 1) * dh + 0.25 * rail;
    for (let i = 0; i < cols; i++) {
      const random = mulberry32((seed + 17 * i + 3037 * j) | 0);
      c.save();
      c.translate(x + (i + 0.5) * dw + 0.75 * rail, base);
      const x0 = -cw / 2,
        y0 = -ch;
      const opening = rr(x0, y0, cw, ch, 0.41 * rail);
      relief(c, R, opening, [x0, y0, cw, ch], back, { inset: true, edge: 0.69 * rail, gloss: 0.12 });
      c.clip(opening);
      if (o.fill) {
        c.save();
        o.fill(c, { row: j, col: i, w: cw, h: ch, random });
        c.restore();
      } else {
        const face = random() < 0.25 ? mixs(frame, back, 0.41) : frame;
        enamel(c, R, [x0 + rail * 0.16, y0 + rail * 0.18, cw - 0.32 * rail, ch - 0.29 * rail], face, {
          trim: back,
          rim: rail * 0.42,
          pins: false,
        });
        enamel(c, R, [x0 * 0.46, y0 * 0.774, cw * 0.46, ch * 0.326], R.c.paper, {
          trim: lip,
          pins: false,
          radius: rail * 0.24,
          rim: 0.33 * rail,
        });
        relief(
          c,
          R,
          rr(x0 * 0.27, y0 * 0.316, cw * 0.27, 0.79 * rail, 0.3 * rail),
          [x0 * 0.27, y0 * 0.316, cw * 0.27, 0.79 * rail],
          lip,
          { gloss: 0.56 }
        );
      }
      c.fillStyle = lgrad(c, 0, y0, 0, 0, [
        [0, css(dark, 0.79)],
        [0.23, css(dark, 0.15)],
        [0.64, css(dark, 0)],
        [0.934, css(dark, 0.082)],
        [1, css(dark, 0.65)],
      ]);
      c.fillRect(x0, y0, cw, ch);
      c.restore();
    }
    const t = base + rail * 0.016;
    relief(
      c,
      R,
      rr(x + 0.42 * rail, t, w - 0.84 * rail, 0.83 * rail, 0.17 * rail),
      [x + 0.42 * rail, t, w - 0.84 * rail, 0.83 * rail],
      frame,
      { edge: 0.22 * rail, gloss: 0.17 }
    );
    strip(c, x + 0.72 * rail, t + 0.1 * rail, w - 1.44 * rail, 0.134 * rail, lip, R.c.paper, 0.62);
  }
  for (const u of [x + rail * 0.61, x + w - rail * 0.61])
    for (const v of [y + 0.57 * rail, y + h - 0.64 * rail]) stud(c, R, u, v, rail * 0.246, lip);
  c.restore();
}
