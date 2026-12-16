// Glass readouts for consoles, panels in the air and instruments on a desk.
// The display and its live marks share a layout, including a sloping panel.
import { clamp, hash, TAU } from '../engine/util';
import { polyPath, rr, type Art, type Pt } from './art';
import { css, mixs } from './color';
import { pool, type C2 } from './finish';
import { paintGlass } from './instruments';
import { bakeAt, ell } from './props';
import type { Rig } from './light';
import type { Stage, DrawOpts } from './stage';

export type Diagram = 'orbit' | 'network' | 'wire' | 'warning' | 'code';
export interface ReadoutOptions {
  diagram?: Diagram;
  light?: string;
  /** Samples in the small bar chart, from 0 to 1. */
  values?: readonly number[];
  seed?: number;
}

function layout(w: number, h: number) {
  const tall = h > w;
  const r = Math.min(w,h)*.306;
  return { x:tall ? w*.5 : w*.291, y:tall ? .265*h : .48*h, r, tall };
}

/** 0..w, 0..h. A plain display for a console's draw callback or glass. */
export function paintReadout(c: C2, R: Rig, w: number, h: number, o: ReadoutOptions = {}) {
  if (!(w>0 && h>0)) return;
  const k = R.c, col = o.light ?? k.holo, hot = mixs(col,k.paper,.72);
  const alt = R.night > .5 ? k.windowWarm : k.slot;
  const {x,y,r,tall} = layout(w,h), seed = o.seed ?? 41, diagram = o.diagram ?? 'orbit';
  const line = (a: Pt,b: Pt,width: number,color: string) => {
    c.strokeStyle = color; c.lineWidth = width;
    c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke();
  };
  const dot = (p: Pt,d: number,color: string) => { c.fillStyle = color; c.fill(ell(...p,d,d)); };
  c.save(); c.clip(rr(0,0,w,h,0)); c.lineJoin = 'round';
  // A frame broken at its corners and three telltales on the upper rail.
  const margin = Math.min(w,h)*.062;
  c.fillStyle = css(col,.58); c.fillRect(margin,margin,w*.31,1.6);
  c.fillStyle = css(hot,.44); c.fillRect(margin+ w*.32,margin,w*.11,1.6);
  for (let i=0;i<3;i++) dot([w-margin-r*i*.122,margin],r*.028,i===0 ? alt : col);
  for (const [u,v] of [[margin,h-margin],[w-margin,h-margin]] as Pt[]) {
    line([u,v],[u,v-r*.14],2,col); line([u,v],[u+Math.sign(w/2-u)*r*.14,v],2,col);
  }
  if (diagram === 'code') {
    const dx = w/42, dy = h/17;
    for (let i=0; i<13; i++) {
      const yy = dy*(i+2);
      c.fillStyle = css(col,.36); c.fillRect(3*dx,yy,dx*.78,.38*dy);
      if (i===6 || i===10) continue;
      let u = 5+(i%5<2?0:2);
      for (let j=0; j<2+hash(seed,i)*3; j++) {
        const n = Math.min(38-u,1+Math.floor(hash(i+seed,j)*11));
        if (n<=0) break;
        c.fillStyle = [col,css(col,.54),alt,hot][(i+j*3)%4]!;
        c.fill(rr(u*dx,yy,n*dx,.46*dy,.09*dy)); u+=n+.66;
      }
    }
    c.restore(); return;
  }
  c.save(); c.translate(x,y); c.scale(r,r);
  const polar = (a: number, d: number): Pt => [Math.cos(a)*d,Math.sin(a)*d];
  const arc = (d: number, a: number, b: number, width: number, color: string) => {
    c.strokeStyle = color; c.lineWidth = width;
    c.beginPath(); c.arc(0,0,d,a,b); c.stroke();
  };
  if (diagram === 'orbit') {
    for (const d of [.35,.68,.97]) arc(d,0,TAU,.012,css(col,.73));
    for (let i=0; i<64; i++) line(polar(i*TAU/64,1.04),polar(i*TAU/64,i%4 ? 1.065 : 1.12),.014,col);
    arc(.68,1.8,5.87,.1,col); arc(.68,-.33,1.59,.1,alt);
    dot([0,0],.27,css(col,.46)); dot([0,0],.108,hot);
    for (let i=0; i<7; i++) {
      const p = polar(.23+i*TAU/7,.97);
      line([0,0],p,.012,css(col,.63)); dot(p,i%2 ? .052 : .077,i%3 ? hot : alt);
    }
  } else if (diagram === 'network') {
    const pts: Pt[] = [[.06,.04],[-.93,-.48],[-.18,-.85],[.91,-.6],[1.05,.18],[.21,.88],[-.81,.61]];
    for (let i=1;i<pts.length;i++) {
      line(pts[i]!,pts[i%6+1]!,.016,css(hot,.83)); line(pts[i]!,pts[0]!,.019,col);
    }
    pts.forEach((p,i)=>{
      dot(p,i ? .115 : .16,i%3 ? col : alt);
      dot([p[0]-.023,p[1]-.04],.046,hot);
    });
  } else if (diagram === 'warning') {
    const alert = mixs(k.warn,k.led,.63);
    pool(c,0,.08,1.63,1.4,alert,.47);
    const p = polyPath([[0,-1.02],[.98,.77],[-.98,.77]]);
    for (const [color,size] of [[css(alert,.43),.23],[alert,.108],[k.lampLight,.05]] as const) {
      c.lineWidth = size; c.strokeStyle = color; c.stroke(p);
    }
    c.lineCap = 'round'; line([0,-.4],[0,.13],.14,k.lampLight);
    dot([0,.46],.09,k.lampLight);
  } else {
    // A wireframe cube with an inner cell.
    for (const size of [1,.47]) {
      const p = (i:number,j:number,l:number): Pt => [size*(i-j)*.48,size*((i+j)*.25+l*.56)];
      for (const i of [-1,1]) for (const j of [-1,1]) {
        line(p(i,j,-1),p(i,j,1),.021,hot); line(p(-1,i,j),p(1,i,j),.017,col);
        line(p(i,-1,j),p(i,1,j),.017,hot);
      }
    }
  }
  c.restore();
  const left = w*(tall?.11:.56), top = h*(tall?.51:.18);
  const cw = w*(tall?.76:.36), ch = h*(tall?.21:.31);
  const bars = o.values ?? [.58,.38,.79,.46,.94,.78];
  const dx = cw/Math.max(1,bars.length);
  for (let j=0;j<4;j++) {
    c.fillStyle = css(col,.26); c.fillRect(left,top+j*ch/3,cw,1.3);
  }
  bars.forEach((v,i)=>{
    const d = clamp(v)*ch;
    c.fillStyle = i%4===0 ? alt : i%3 ? col : hot;
    c.fillRect(left+i*dx,top+ch-d,dx*.62,d);
  });
  for (let i=0;i<4;i++) {
    const yy = top+ch+h*(tall?.047:.087)*(1+i);
    c.fillStyle = i===2 ? alt : col; c.fillRect(left,yy,cw*.077,r*.069);
    c.fillStyle = css(i%3 ? col : hot,.7);
    c.fillRect(left+cw*.12,yy,cw*(.4+.43*hash(seed,i)),r*.055);
  }
  c.restore();
}

export interface PanelOptions extends ReadoutOptions {
  slant?: number; tilt?: number; res?: number;
  /** Paint a custom display in place of the diagram. */
  draw?: (c:C2) => void;
}

/** Centre the glass at (x,y). Slant and tilt are slopes. point maps
 * fractions of the glass to stage coordinates before the camera. */
export class Panel {
  private art: Art;
  private col: string;
  constructor(R: Rig, readonly w: number, readonly h: number, private o: PanelOptions = {}) {
    const dx = Math.abs(o.slant ?? 0)*h, dy = Math.abs(o.tilt ?? 0)*w;
    this.col = o.light ?? R.c.holo;
    this.art = bakeAt(w+dx+30,h+dy+30,(w+dx)/2+15,(h+dy)/2+15,c=>{
      c.transform(1,o.tilt ?? 0,o.slant ?? 0,1,0,0); c.translate(-w/2,-h/2);
      paintGlass(c,R,w,h,o.draw ?? (ctx=>paintReadout(ctx,R,w,h,o)),{light:this.col});
    },{res:o.res ?? 1.2});
  }
  point(x: number, y: number, u: number, v: number): Pt {
    const a = (u-.5)*this.w, b = (v-.5)*this.h;
    return [x+a+(this.o.slant ?? 0)*b,y+b+(this.o.tilt ?? 0)*a];
  }
  draw(st: Stage, x: number, y: number, t: number, o: DrawOpts & { power?: number } = {}) {
    st.sprite(this.art,x,y,o);
    const a = (o.alpha ?? 1)*clamp(o.power ?? 1);
    if (!a || this.o.draw) return;
    const p = (u:number,v:number) => this.point(x,y,u,v);
    if (!this.o.diagram || this.o.diagram === 'orbit') {
      const {x:u,y:v,r} = layout(this.w,this.h), angle = t*1.31;
      const lamp = p((u+r*.68*Math.cos(angle))/this.w,(v+r*.68*Math.sin(angle))/this.h);
      st.glow(...lamp,r*.36,this.col,{...o,alpha:a*.89});
      st.disc(...lamp,r*.068,this.col,{...o,add:.82,gain:2.4,alpha:a});
    }
    st.glow(...p(.05,.94),this.h*.4,this.col,{...o,alpha:a*.27});
    if (this.o.diagram === 'warning') {
      const q = layout(this.w,this.h);
      st.glow(...p(q.x/this.w,q.y/this.h),q.r*1.7,this.col,{...o,alpha:a*(.19+.14*Math.sin(5*t))});
    }
  }
}

/** A live tabletop projection. Origin at the lamp. Raise a map,
 * an Art, or a custom drawing on the beam. Return the light at the
 * centre for the eyes and for nearby surfaces. */
export function drawProjection(
  st: Stage,
  R: Rig,
  x: number,
  y: number,
  r: number,
  t: number,
  o: DrawOpts & {
    /** 0 off, 1 fully extended. Height is from the lamp to the centre. */
    open?: number;
    height?: number;
    spin?: number;
    light?: string;
    seed?: number;
    draw?: (x: number, y: number, r: number, layer: DrawOpts) => void;
  } = {}
) {
  const { depth, haze, screen, clip } = o,
    k = R.c,
    a = o.alpha ?? 1;
  const u = clamp(o.open ?? 1),
    color = o.light ?? k.holo;
  const h = (o.height ?? r * 1.52) * u,
    cy = y - h;
  const source = { x, y: cy, r: 4.32 * r, color, k: u * a, depth };
  if (!(r > 0 && u > 0 && a > 0)) return source;
  const layer = { depth, haze, screen, clip, alpha: a };
  const light = { ...layer, add: 0.82, gain: 1.64 };
  const power = Math.min(1, u * 4) * a;
  const width = Math.max(1, r * 0.018);
  // Three low rings and a pulse travelling away from the lamp.
  st.glow(x, y, 1.32 * r, color, { ...layer, ry: r * 0.46, alpha: power * 0.78 });
  for (const q of [0.33, 0.62, 1.13]) st.ring(x, y, r * q, width, color, { ...light, ry: r * q * 0.196, alpha: power });
  const cycle = t * 0.8 - Math.floor(t * 0.8);
  st.ring(x, y, r * (0.17 + cycle), width * 1.9, k.paper, {
    ...light,
    ry: r * (0.17 + cycle) * 0.196,
    alpha: Math.sin(Math.PI * cycle) ** 2 * power * 0.67,
  });
  const radius = r * u;
  const stem = { ...light, alpha: power * 0.62 };
  st.rect(x, cy + h * 0.5, width, h, k.paper, stem);
  st.glow(x, cy + h * 0.5, r * 0.54, color, { ...layer, ry: h, alpha: power * 0.34 });
  for (let i = 0; i < 19; i++) {
    const q = i * 4.311,
      v = t * (0.48 + 0.32 * Math.sin(q)) + i * 0.17;
    const p = v - Math.floor(v),
      size = Math.sin(p * Math.PI);
    const shift = Math.cos(q + t * 0.75) * (0.32 + p * 0.97) * radius;
    st.rect(x + shift, y - h * p, width * 0.84, Math.max(1, 0.09 * radius * size), i % 5 ? color : k.windowWarm, {
      ...light,
      alpha: power * size * 0.73,
    });
  }
  st.glow(x, cy, 2.1 * radius, color, { ...layer, alpha: power * 0.31 });
  if (o.draw) o.draw(x, cy, radius, layer);
  else
    st.planet(x, cy, radius, {
      ...layer,
      atm: 0.146,
      rimFloor: 0.87,
      glowFloor: 0.51,
      rimK: 1.26,
      glowK: 0.74,
      warm: k.paper,
      atmosphere: color,
      surface: {
        ocean: mixs(k.hubBg, color, 0.19),
        land: color,
        grid: k.paper,
        spin: o.spin ?? t * 0.32,
        tilt: 0.15,
        roll: 0.13,
        meridians: 18,
        level: 0.064,
      },
      light: [-0.45, -0.49, 0.51],
      seed: o.seed ?? 3,
    });
  return source;
}
