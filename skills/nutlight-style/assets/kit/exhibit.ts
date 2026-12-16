// A working suspension rig. Heights are relative to the centre of the
// payload, so the camera and a pointing paw can follow a moving exhibit.
import { clamp, TAU } from '../engine/util';
import { type Art, type Pt } from './art';
import { css, mixs } from './color';
import { band, metal, pool, strip, type C2 } from './finish';
import { drawCube, paintChip } from './instruments';
import type { Rig } from './light';
import { bakeAt, ell, lgrad } from './props';
import type { Stage, DrawOpts, Source } from './stage';

export interface ExhibitOptions {
  kind?: 'processor' | 'cubes';
  light?: string;
  /** Gold or steel hardware, and an optional glass sleeve. */
  brass?: boolean;
  glass?: boolean;
  res?: number;
}
export interface ExhibitFrame extends DrawOpts {
  scale?: number;
  /** Charge lights the chamber. Spread lifts the boards off their contacts. */
  power?: number; spread?: number;
  /** Angle of the cubes, in radians. */
  angle?: number;
}

const UPPER = -308, LOWER = 221;
const CUBES = [
  [-126,-136,34], [113,-84,33], [-66,88,31], [97,111,37],
  [13,-184,62], [-103,23,47], [112,-8,36], [3,149,52], [0,0,95],
] as const;
const boardRise = (i:number, spread:number) => [-165-35*spread, -83-17*spread, 96+34*spread][i]!;

/** Lathed bearing with a recessed lamp and a double crown of contacts.
 * The open end is centred at the origin. */
function bearing(c: C2, R: Rig, color: string, brass: boolean, cap: boolean) {
  const k = R.c, edge = mixs(k.paper,color,.66), hot = mixs(k.paper,color,.24);
  const deep = k.rackGroove, drum = brass ? k.device : k.metal;
  const shade = brass ? mixs(deep,k.woodDark,.5) : k.struct;
  const face = lgrad(c,-200,0,200,0,[[0,drum],[.24,deep],[.51,shade],[.71,deep],[1,drum]]);
  c.save();
  if (cap) c.scale(1,-1);
  const pitch = cap ? .221 : .147;
  const collar = (r:number, y:number, h:number, dark = false) => {
    band(c,0,y,r,r*pitch,h,dark ? shade : metal(c,R,-r,r,brass),face,dark ? k.metal : edge);
  };
  const rail = (r:number, y:number, width:number, col:string, front=false) => {
    c.lineWidth = width; c.strokeStyle = col;
    c.beginPath(); c.ellipse(0,y,r,r*pitch,0,0,front ? Math.PI : TAU); c.stroke();
  };
  const r = cap ? 264 : 227, upper = cap ? 32 : 57;
  collar(r+16,upper+123,104,true);
  rail(r+16,upper+207,12,css(edge,.31),true);
  rail(r+16,upper+211,2,edge,true);
  for (let i=0;i<13;i++) {
    const a = Math.PI*(i+.5)/13;
    const x = (r+16)*Math.cos(a), y = upper+142+(r+16)*pitch*Math.sin(a);
    c.fillStyle = metal(c,R,x-10,x+10,brass);
    c.fillRect(x-10,y,20,52);
    strip(c,x-2,y+4,5,23,color,hot,.76);
  }
  collar(r+16,upper+84,47);
  collar(r+9,upper+66,29,true);
  collar(r+13,upper+58,12);
  collar(r,upper,65);
  for (let i=0; i<30; i++) {
    const a = Math.PI*(i+.5)/30, x = r*Math.cos(a), y = upper + pitch*r*Math.sin(a);
    c.fillStyle = css(deep,.7); c.fillRect(x,y,2,55);
    if (i%5 === 2) strip(c,x-4,y+20,9,15,color,hot);
    else if (i%3) {
      c.fillStyle = css(deep,.82); c.fillRect(x,y+19,5,21);
      c.fillStyle = css(edge,.55); c.fillRect(x+1,y+17,2,3);
    }
  }
  rail(r,upper+54,4,shade,true); rail(r,upper+59,2,edge,true);
  collar(r-9,upper-19,17,true);
  rail(r-20,upper-19,25,css(color,.24)); rail(r-20,upper-19,13,color); rail(r-20,upper-19,6,hot);
  collar(158,upper-14,24);
  collar(149,upper-26,18,true);
  collar(140,upper-29,6);
  collar(125,0,cap ? 3 : 37);
  for (let i=0;i<4;i++) rail(49+i*19,0,i===3?3.2:1.3,i%2 ? edge : color);
  c.fillStyle = color; c.fill(ell(0,0,37,37*pitch));
  c.fillStyle = hot; c.fill(ell(0,0,27,27*pitch));
  if (brass) {
    const contact = metal(c,R,-4,4,true);
    for (let i=0; i<34; i++) {
      const a = (i+.5)*TAU/34, h = i%3 ? 12 : 24;
      c.save(); c.translate(87*Math.cos(a),87*pitch*Math.sin(a));
      c.fillStyle = contact; c.fillRect(-4,-h,8,h);
      c.fillStyle = hot; c.fill(ell(0,-h,3.8,1.5)); c.restore();
    }
  }
  pool(c,0,0,171,50,color,.32);
  c.restore();
}

function sleeve(c:C2, R:Rig, radius:number, light:string) {
  const k = R.c, h = LOWER-UPPER;
  c.save(); c.translate(0,UPPER);
  const pane = new Path2D();
  pane.ellipse(0,0,radius,radius*.221,0,0,Math.PI);
  pane.lineTo(-radius,h); pane.ellipse(0,h,radius,radius*.147,0,Math.PI,0,true); pane.closePath();
  c.clip(pane);
  c.fillStyle = lgrad(c,-radius,0,radius,0,[
    [0,css(light,.7)],[.018,css(light,.24)],[.13,css(k.screenGlow,.16)],
    [.19,css(k.paper,.045)],[.2,css(light,.19)],[.27,css(light,.04)],
    [.65,css(k.holo,.03)],[.89,css(light,.13)],[.97,css(light,.37)],[1,css(k.paper,.86)],
  ]);
  c.fillRect(-radius,-80,2*radius,h+165);
  c.lineWidth = 4; c.strokeStyle = css(light,.79); c.stroke(pane);
  c.fillStyle = css(k.paper,.36); c.fillRect(-radius+10,8,2,h*.57);
  c.fillRect(radius-15,h*.63,3,h*.5);
  c.restore();
}

export class Exhibit {
  private cap: Art;
  private foot: Art;
  private boards: Art[] = [];
  private glass?: Art;
  private light: string;
  private hot: string;

  constructor(private R: Rig, o: ExhibitOptions = {}) {
    const boards = o.kind !== 'cubes', brass = o.brass ?? (boards && R.night < .5);
    const light = this.light = o.light ?? (boards ? R.c.led : R.c.slot);
    this.hot = mixs(light,R.c.paper,.54);
    const res = o.res ?? 1.2;
    this.cap = bakeAt(580,404,290,332,c=>bearing(c,R,light,brass,true),{res});
    this.foot = bakeAt(530,390,265,55,c=>bearing(c,R,light,brass,false),{res});
    if (o.glass ?? !boards) this.glass = bakeAt(434,608,217,326,c=>sleeve(c,R,195,light),{res:.72*res});
    if (boards) {
      for (const [size,pitch] of [[236,-.228],[165,-.154],[213,.154]] as const) {
        this.boards.push(bakeAt(1.47*size,.62*size,.735*size,.31*size,c=>{
          paintChip(c,R,size,{pitch,light,yaw:.73});
        },{res:res*1.28}));
      }
      this.boards.push(bakeAt(185,168,92.5,84,c=>{
        c.translate(0,-50); paintChip(c,R,116,{core:true,pitch:.109,light,yaw:.53});
      },{res:res*1.54}));
    }
  }

  /** Centre of the amber socket on the forward face, or the main cube. */
  target(x:number, y:number, scale=1): Pt {
    return this.boards.length ? [x - Math.sin(.53)*58*scale,y+Math.cos(.53)*58*.109*scale] : [x,y];
  }

  draw(st:Stage, x:number, y:number, t:number, o:ExhibitFrame = {}): Source {
    const s = o.scale ?? 1, a = o.alpha ?? 1, power = clamp(o.power ?? .86);
    const spread = clamp(o.spread ?? .42), light = this.light, hot = this.hot;
    const [tx,ty] = this.target(x,y,s);
    const source = {x:tx,y:ty,r:466*s,color:light,k:power*a,depth:o.depth};
    if (!(a>0 && s>0)) return source;
    const {depth,haze,screen,clip} = o, layer = {depth,haze,screen,clip};
    const art = (img:Art,h:number) => st.sprite(img,x,y+h*s,{...layer,scale:s,alpha:a});
    const glow = (u:number,v:number,rx:number,ry:number,k:number) =>
      st.glow(x+u*s,y+v*s,rx*s,light,{...layer,ry:ry*s,gain:k*power,alpha:a});
    art(this.cap,UPPER); art(this.foot,LOWER);
    glow(0,UPPER,242,72,.86); glow(0,LOWER,225,57,1.12);
    glow(0,-32,215,465,.24);
    const guide = (u:number, start:number, end:number, j:number, width:number) => {
      const xx = x+u*s, top = y+s*start, h = (end-start)*s;
      st.rect(xx,top+h*.5,width*s,h,light,{...layer,gain:.66+.79*power,alpha:a*.78,add:.34});
      // The moving charge has time to clear both contacts before wrapping.
      const v = .5+.5*Math.sin(.97*t+1.27*j), k = Math.sin(Math.PI*v);
      st.rect(xx,top+v*h,1.4*width*s,Math.min(37*s,h*.28)*k,hot,
        {...layer,alpha:a*power*k,add:.62,gain:1.83});
    };
    if (this.boards.length) {
      const top = boardRise(0,spread), low = boardRise(2,spread);
      for (let i=-5;i<=5;i++) {
        const u = 13*i;
        guide(u,UPPER+6,LOWER-5,i,i%3 ? 1.4 : 3);
        for (const yy of [top-17,low+20]) {
          st.rect(x+s*u,y+s*yy,3.7*s,13*s,hot,{...layer,alpha:a*.93});
        }
      }
      for (let i=0; i<3; i++) {
        const h = boardRise(i,spread);
        art(this.boards[i]!,h); glow(0,h,184,37,.21);
        glow(60,h+8,83,17,.26+.14*Math.sin(3*t+i));
      }
      art(this.boards[3]!,0);
      st.glow(tx,ty,74*s,light,{...layer,alpha:a,gain:power*.52});
      st.rect(tx,ty,22*s,24*s,hot,{...layer,add:.71,alpha:a*power,gain:1.33});
    } else {
      let j = 0;
      for (const [u,v,size] of CUBES) {
        const xx = u*(.83+spread*.36), yy = v*(.95+.09*spread)+(v ? 8*Math.sin(t*.93+j) : 0);
        guide(xx,UPPER,yy,j,size>60 ? 2.4 : 1.3);
        if (size>60) guide(xx,yy,LOWER,j,1.6);
        drawCube(st,this.R,x+s*xx,y+s*yy,size*s,(o.angle ?? .68+t*.34)+j*1.54,
          {...layer,power,alpha:a,light,pitch:.32});
        j++;
      }
    }
    if (this.glass) art(this.glass,0);
    return source;
  }
}
