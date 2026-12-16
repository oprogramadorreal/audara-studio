// Distant planes for a window, a terrace or an outdoor shot. The
// skyline and the rail each own their reflections at the water's edge.
import { clamp, lerp, mod, mulberry32, pointAtLength, smoothstep, type V2 } from '../engine/util';
import { rr, type Art } from './art';
import { css, mixs } from './color';
import { band, pool, strip, type C2 } from './finish';
import type { Rig } from './light';
import { drawSun, StarField } from './live';
import { Path } from './motion';
import { bakeAt, drawGlints, ell, lgrad, paintBushes, paintCloud, paintCloudBank, paintCrown, paintLake, paintRidge } from './props';
import { paintSpire } from './structures';
import type { Stage } from './stage';

export interface SkyOptions {
  /** World y of the far shore. */
  horizon?: number;
  /** Sun centre and radius, or false for a clear view. */
  sun?: (V2 & { r?: number }) | false;
  seed?: number;
  /** Scale of the baked textures, e.g. .7 behind glass. */
  res?: number;
}

/** A sky with the horizon tied to the camera, two ranks of clouds,
 * separate streaks of light and the sun or first stars behind them. */
export class Horizon {
  readonly sun: SkyOptions['sun'];
  readonly y: number;
  private clouds: Art[] = [];
  private stars?: StarField;
  constructor(private R: Rig, o: SkyOptions = {}) {
    const k = R.c, seed = o.seed ?? 32, day = R.night < .45;
    this.y = o.horizon ?? 320;
    this.sun = o.sun ?? (day ? { x: 1510, y: this.y - 174, r: 67 } : false);
    if (R.night > .72) this.stars = new StarField({ seed, n: 318, x: -250, w: 2420, y: -195, h: this.y + 188, bright: 5, size: [.55, 1.61] });
    const res = (o.res ?? 1) * .67;
    const air = { ...R, c: { ...k, hill: k.skyLow } };
    for (const i of [0, 1]) {
      const w = i ? 1190 : 1430, h = i ? 288 : 198;
      this.clouds.push(bakeAt(w, h, 0, h, c => {
        c.translate(0, -h);
        paintCloudBank(c, w, h, air, { seed: seed + i * 5, n: i ? 10 : 17, light: [i ? -.91 : .86, -.3],
          base: mixs(k.cloud, k.cloudLit, i ? .38 : .17), lit: mixs(k.cloudLit, k.lampLight, i ? .32 : .06) });
      }, { res }));
    }
    this.clouds.push(bakeAt(1920, 210, 0, 210, c => {
      const rnd = mulberry32(seed + 17);
      for (let i = 0; i < 17; i++) {
        c.save(); c.translate(1750 * rnd(), -207 + 125 * rnd());
        paintCloud(c, 80 + rnd() * 326, 5 + rnd() * 16, R, { streak: true, seed: i + seed });
        c.restore();
      }
    }, { res }));
  }

  draw(st: Stage, t: number) {
    const k = this.R.c, y = this.y, day = this.R.night < .45;
    const b = st.project(960, y, 12).y;
    st.sky({
      top: day ? mixs(k.towerFar, k.atmosphere, .27) : mixs(k.skyTop, k.structLit, .51),
      bottom: day ? mixs(k.skyLow, k.sunEdge, .23) : mixs(k.skyMid, k.metalLit, .56),
      yTop: b - Math.max(313, y), yBottom: b - 68,
      horizon: { y: b - 56, width: 102, color: day ? k.lampLight : k.skyLow, k: day ? .15 : .41 },
    });
    this.stars?.draw(st, t, { depth: 17, alpha: .83 });
    if (this.sun) {
      const { x, y: sy, r = 68 } = this.sun;
      drawSun(st, x, sy, r, { depth: 14, haze: 0, color: k.windowWarm, gain: .81 });
    }
    for (let i = 0; i < this.clouds.length; i++) {
      const shift = 124 * Math.sin(t * (.019 + .007 * i) + i * 2.5);
      st.sprite(this.clouds[i]!, [-270, 1020, 0][i]! + shift, y - [88, 101, 54][i]!,
        { depth: 11 - i, haze: 0, alpha: day ? .58 : i === 2 ? .36 : .85 });
    }
  }
}

/** A single faceted residential tower. Centre of its foot at (x,y).
 * A narrow sunward face, lit floors and a glazed crown under a mast. */
export function paintHighrise(c: C2, R: Rig, x: number, y: number, w: number, h: number,
  o: { seed?: number; far?: number; crown?: boolean } = {}) {
  if (!(w > 0 && h > 0)) return;
  const k = R.c, far = clamp(o.far ?? .18), rnd = mulberry32(o.seed ?? Math.round(x + 5 * h));
  const day = R.night < .45, fog = (col: string) => mixs(col, k.towerHaze, far);
  const shade = fog(k.towerSide), edge = fog(k.towerEdge), body = fog(k.tower);
  const lamp = fog(mixs(k.lampLight, k.cloudLit, .24)), glass = fog(day ? k.paper : k.slot);
  c.save(); c.translate(x, y);
  const r = w / 2, shoulder = -h + Math.min(.18 * h, w * .85), crown = o.crown ?? rnd() < .52;
  const foot = new Path2D();
  foot.moveTo(-r, 0); foot.lineTo(-r, shoulder + w * .43);
  if (crown) foot.bezierCurveTo(-r, shoulder, .1 * r, shoulder - .17 * w, .5 * r, shoulder);
  else { foot.lineTo(-.81 * r, shoulder + .15 * w); foot.lineTo(r * .47, shoulder); }
  foot.lineTo(r, shoulder + w * .27); foot.lineTo(r, 0); foot.closePath();
  c.save(); c.clip(foot);
  c.fillStyle = lgrad(c, -r, 0, r, 0, [
    [0,edge], [.04,body], [.26,shade], [.57,body], [.71,body], [.72,edge], [.75,shade], [.9,body], [1,edge],
  ]);
  c.fillRect(-r, -h, w, h);
  const pane = crown ? glass : edge;
  c.fillStyle = lgrad(c, 0, shoulder, 0, 0, [[0, pane], [.36, css(pane,.93)], [.42, css(pane,.68)], [1, css(pane,.22)]]);
  c.fillRect(.46 * r, shoulder, .41 * r, h);
  c.fillStyle = css(k.paper,.34); c.fillRect(.49 * r, shoulder, .042 * w, h);
  const n = Math.max(2, Math.floor(w / 13)), dy = Math.max(5, w * .136);
  const lit = rnd() * .38 + .43;
  for (let j = 0; j < n; j++) {
    const u = -r + (.09 + j * .58 / n) * w, palette = rnd() < .7 ? lamp : glass;
    for (let v = shoulder + w * .27; v < -3; v += dy) {
      const on = rnd() < lit;
      c.fillStyle = css(on ? palette : shade, on ? .35 + .63 * rnd() : .7);
      c.fillRect(u, v, .32 * w / n, dy * .3);
      if (j === 0) {
        c.fillStyle = css(shade,.28);
        c.fillRect(r * .51, v, r * .41, .65);
      }
    }
  }
  c.fillStyle = lgrad(c, 0, -h, 0, 0, [[0,css(edge,0)], [.61,css(edge,0)], [1,css(edge,.36)]]);
  c.fillRect(-r, -h, w, h);
  c.restore();
  c.strokeStyle = css(edge,.7); c.lineWidth = Math.max(.75, w * .012); c.stroke(foot);
  if (crown) {
    strip(c, w * .23, shoulder + w * .3, w * .112, Math.min(w * 1.6, h * .22), pane, k.paper, .76);
    c.fillStyle = shade; c.fillRect(-.12*w,-h,.023*w,h+shoulder+.05*w);
    c.fillStyle = lamp; c.fill(ell(-.1*w,-h,1.28,1.28));
  }
  c.restore();
}

/** A planted quay with an illuminated lip. Local origin at the water
 * below its centre, width w and garden height h. */
export function paintQuay(c: C2, R: Rig, w: number, h: number, seed = 2) {
  const k = R.c, rnd = mulberry32(seed), r = w / 2, d = Math.min(h * .22, w * .038);
  band(c, 0, -d * 1.5, r, d, d * .56, k.deck, k.leafMid, k.deckLit);
  c.save(); c.translate(-r * .965, -d * 1.47 - h);
  paintBushes(c, r * 1.93, h, h * .28, { base: k.leafTeal, lit: k.leafMoon, edge: k.leafWarm,
    n: Math.ceil(w / h * 3), r: [h * .19, h * .46], seed, litK: .96 });
  c.restore();
  for (let i = 0; i < w / h * 1.4; i++) {
    const tx = (rnd() - .5) * w * .84, sy = .85 + rnd() * 1.6;
    c.save(); c.translate(tx, -d * 1.5 - .31 * h); c.scale(1,sy);
    paintCrown(c, R, h * (.35 + rnd() * .16), { seed: i + seed, base: mixs(k.leafMid,k.leafTealLit,.56), lit:k.plantLit });
    c.restore();
  }
  for (let i = 0; i < w / 18; i++) {
    const a = rnd() * Math.PI, u = r * Math.cos(a), y = (.91 * Math.sin(a) - 1.82) * d;
    strip(c, u, y - .27 * d, 1 + 3 * rnd(), 1 + .26 * d, k.windowWarm, k.lampLight);
  }
  c.beginPath(); c.ellipse(0,-d * 1.47,r,d,0,0,Math.PI);
  c.lineWidth = .91 + d * .08; c.strokeStyle = k.windowWarm; c.stroke();
}

export interface VistaOptions extends SkyOptions {
  /** Opening between the two shores. */
  centre?: number;
  /** Leave out the elevated line and train. */
  rail?: boolean;
}

/** Round balconies, glass walls and a planted roof, centred at the
 * foot. Adapt the number of storeys to a balustrade or to a city block. */
export function paintTerrace(c: C2, R: Rig, radius: number, h: number,
  o: { floors?: number; seed?: number; pitch?: number } = {}) {
  const k=R.c, seed=o.seed??26, rnd=mulberry32(seed), r=radius;
  const n=Math.max(1,o.floors??3),dy=h/n, pitch=o.pitch??.118;
  for(let i=0;i<n;i++){
    const y=-h+i*dy, a=r*(i===n-1?1.1:1), ry=a*pitch;
    const warm=rnd()>.51, tint=warm?k.windowWarm:k.towerEdge;
    c.fillStyle=lgrad(c,-a,0,a,0,[[0,k.towerSide],[.41,k.tower],[.62,k.tower],[.8,tint],[1,k.towerSide]]);
    c.fillRect(-a,y,2*a,dy+1);
    for(let j=0;j<12;j++){
      const t=j*Math.PI/12, x=a*Math.cos(t), v=y+ry*Math.sin(t);
      const w=x-a*Math.cos(t+Math.PI/12);
      c.fillStyle=css(rnd()>.24?k.towerSide:k.metal,.53);
      c.fillRect(x-.95*w,v,.9*w,dy);
      if (w>2 && rnd()>.42) strip(c,x-.86*w,v+dy*.27,w*.72,dy*(.18+rnd()*.45),tint,k.paper,.92);
      c.fillStyle=css(k.paper,.47); c.fillRect(x-w,v,Math.max(.5,.024*a),dy);
    }
    const thick=Math.min(.27*dy,.23*a);
    band(c,0,y,1.09*a,ry,thick,lgrad(c,-a,0,a,0,[[0,k.towerSide],[.31,k.tower],[.73,k.deckLit],[1,k.towerEdge]]),k.leafMid,k.towerEdge);
    c.beginPath(); c.ellipse(0,y+thick,a*1.09,ry,0,0,Math.PI);
    c.strokeStyle=k.lampLight; c.lineWidth=Math.max(1,thick*.21); c.stroke();
    pool(c,a*.37,y+thick+ry,a*.76,thick*2,k.windowWarm,.36);
    if(i===0){
      c.save(); c.translate(-a,y-.67*a);
      paintBushes(c,2*a,.67*a,.21*a,{base:k.leafTeal,lit:k.plantLit,n:14,r:[a*.1,a*.31],seed});
      c.restore();
    }
  }
}

/** A receding track. Measure its length in train-lengths as well as
 * pixels. That way the cars shrink, slow down and stay coupled together
 * on the far bend. The track and the cars share the same curve. */
export class Skyrail {
  private car: Art;
  private cab: Art;
  private track: Art;
  private lengths = new Float32Array(257);
  private samples: V2[] = [{ x: 0, y: 0 }];
  private scale: (u: number) => number;
  constructor(private R: Rig, readonly route: Path, o: {
    scale?: (u: number) => number; ground?: number; res?: number; piers?: number;
  } = {}) {
    const k = R.c, L = route.len;
    this.scale = u => Math.max(.025, o.scale?.(u) ?? (.16 + .84 * u * u));
    if (L <= 0) throw new Error('Skyrail needs a path with length');
    // Over each equal interval of the picture, integrate how far along
    // the line a car has to travel to cover those pixels.
    for (let i = 1; i <= 256; i++) {
      this.lengths[i] = this.lengths[i - 1]! + L / 256 / this.scale((i - .5) / 256);
      this.samples.push({ x: L * i / 256, y: 0 });
    }
    const m = 64 * Math.max(...this.samples.map((_, i) => this.scale(i / 256)), 1);
    const xs = route.pts.map(p => p.x), ys = route.pts.map(p => p.y);
    const x0 = Math.min(...xs) - m, y0 = Math.min(...ys) - m, ground = o.ground ?? Math.max(...ys) + 100;
    const x1 = Math.max(...xs) + m, y1 = Math.max(ground, ...ys) + m;
    this.track = bakeAt(x1-x0, y1-y0, -x0, -y0, c => {
      const n = o.piers ?? 12;
      for (let i = 0; i < n; i++) {
        const u = (i + .5) / n, { x, y } = route.atU(u), s = this.scale(u);
        const w = 14 * s, b = Math.max(y, ground);
        c.fillStyle = lgrad(c, x-w, 0, x+w, 0, [[0,k.deckLit],[.33,k.deck],[.74,k.towerSide],[1,k.tower]]);
        c.fillRect(x-w, y+4*s, 2*w, b-y);
        c.fillStyle = k.towerSide;
        c.beginPath(); c.moveTo(x-2.5*w,y); c.lineTo(x+2.5*w,y);
        c.lineTo(x+w,y+38*s); c.lineTo(x-w,y+38*s); c.fill();
      }
      const path = new Path2D();
      for (const [a,b,color] of [[0,25,k.towerSide],[0,19,k.deck],[0,5,k.deckLit],[0,2.3,k.lampLight],[14,15,k.towerEdge]] as const) {
        const strip = new Path2D();
        for (let i = 0; i <= 200; i++) {
          const u = i/200, p = route.atU(u);
          if (!i) strip.moveTo(p.x,p.y + a*this.scale(u));
          else strip.lineTo(p.x,p.y + a*this.scale(u));
        }
        for (let i = 200; i >= 0; i--) {
          const u = i/200, p = route.atU(u);
          strip.lineTo(p.x,p.y + b*this.scale(u));
        }
        c.fillStyle = color; c.fill(strip);
      }
      for (let i = 0; i < route.pts.length; i++) {
        const p = route.pts[i]!;
        if (i) path.lineTo(p.x,p.y); else path.moveTo(p.x,p.y);
      }
      c.lineWidth = 1; c.strokeStyle = k.lampLight; c.stroke(path);
    }, { res: o.res ?? 1 });
    const car = (nose: boolean) => bakeAt(154, 45, 77, 41, c => {
      const p = nose ? new Path2D() : rr(-74,-33,148,33,8);
      if (nose) {
        p.moveTo(-74,-3); p.bezierCurveTo(-47,-32,-31,-33,3,-33);
        p.lineTo(71,-33); p.lineTo(74,0); p.lineTo(-74,0); p.closePath();
      }
      c.fillStyle = lgrad(c,0,-33,0,0,[[0,k.paper],[.27,k.metalLit],[.33,k.tower],[.85,k.towerSide],[1,k.deckLit]]);
      c.fill(p); c.clip(p);
      c.fillStyle = k.bezel;
      c.fill(rr(-70,-26,nose?72:134,17,6));
      c.fillStyle = k.screenGlow;
      if (nose) {
        c.beginPath(); c.moveTo(-51,-28); c.lineTo(-18,-28); c.lineTo(-35,-4); c.lineTo(-67,-4); c.fill();
      }
      for (let i = nose ? 5 : 0; i < 10; i++) strip(c,-65+i*13,-22,9,9,k.lampLight,k.paper);
      strip(c,-68,-6,136,3,k.windowWarm,k.paper);
    }, { res: 1.15 });
    this.cab = car(true); this.car = car(false);
  }

  draw(st: Stage, t: number, o: { depth?: number; speed?: number; phase?: number; cars?: number; blur?: number } = {}) {
    const depth = o.depth ?? 2.1, opts = { depth, haze: 0, blur: o.blur ?? .4 };
    st.sprite(this.track,0,0,opts);
    const length = this.lengths[256]!, n = o.cars ?? 5, size = 150;
    const lead = (o.phase ?? .94) * length - t * (o.speed ?? 176);
    const position = mod(lead + n*size, length + (n+1)*size) - n*size;
    const at = (s: number) => this.route.at(pointAtLength(this.samples, this.lengths, s).x);
    for (let i = n-1; i >= 0; i--) {
      const a = position + i*size, b = a+size;
      if (a < 0 || b > length) continue;
      const p = at(a), q = at(b);
      const alpha = smoothstep(0, 28, Math.min(a,length-b));
      const scale = Math.hypot(q.x-p.x,q.y-p.y)/size;
      st.sprite(i ? this.car : this.cab, (p.x+q.x)/2, (p.y+q.y)/2, { ...opts, alpha, scale, rot:Math.atan2(q.y-p.y,q.x-p.x) });
      if (!i) st.glow(p.x,p.y-4*scale,27*scale,this.R.c.lampLight,{depth,haze:0,alpha:.61*alpha});
    }
  }
}

/** Layered waterfront. The baked planes carry the architecture, quays
 * and ripples. Live lamps and reflections share the planes they sit on. */
export class Vista {
  readonly sky: Horizon;
  readonly rail?: Skyrail;
  private ridge: Art;
  private city: Art;
  private banks: Art;
  private centre: number;
  private streaks: V2[] = [];

  constructor(private R: Rig, o: VistaOptions = {}) {
    this.sky = new Horizon(R,o);
    const k = R.c, y = this.sky.y, seed = o.seed ?? 32, res = o.res ?? 1;
    const x = this.centre = o.centre ?? 1030, day = R.night < .45;
    const rnd = mulberry32(seed);
    this.ridge = bakeAt(2880,548,480,438-y,c=>{
      const color = day ? k.towerFar : k.tower;
      c.save(); c.translate(-480,y-298);
      const v = clamp((x+480)/2880,.34,.72);
      paintRidge(c,2880,343,R,{seed,
        knots:[[0,.7],[v-.26,.52],[v-.18,.59],[v-.091,.18],[v-.035,.49],[v,.56],[v+.043,.51],[v+.12,.66],[v+.24,.28],[1,.37]],
        base:mixs(color,k.towerHaze,.52),lit:mixs(color,k.skyLow,.32),sun:.88});
      c.translate(0,107);
      paintRidge(c,2880,239,R,{seed:seed+11,
        knots:[[0,.32],[v-.22,.21],[v-.114,.48],[v-.08,.36],[v-.02,.67],[v+.08,.45],[v+.14,.61],[v+.21,.24],[1,.38]],
        base:mixs(color,k.hill,.12),lit:mixs(color,k.towerHaze,.44),sun:.78});
      c.restore();
      for(let i=0;i<1660;i++){
        const u=rnd(), v=rnd(), hy=y-25-82*Math.abs(Math.sin(6*rnd()))*v;
        c.fillStyle=css(i%4?k.windowWarm:k.paper,.22+u*.68);
        c.fillRect(-480+2880*rnd(),hy,1+2.7*u,.9+v);
      }
    },{res:.59*res});
    this.city = bakeAt(2760,1580,420,610-y,c=>{
      const sun = this.sky.sun;
      c.save(); c.translate(-420,y-2);
      paintLake(c,2760,974,R,{seed,sun:sun ? (sun.x+420)/2760 : null,
        base:day?mixs(k.tower,k.screenGlow,.37):mixs(k.tower,k.structLit,.78),
        lit:day?k.lampLight:k.waterLit});
      c.restore();
      const block = (a:number,b:number,d:number) => {
        for(let u=a;u<b;){
          const w=(14+32*rnd())*d;
          const h=w*(1.57+4.6*rnd()**2), far=clamp(.94-d*.56);
          paintHighrise(c,R,u,y,w,h,{far,seed:seed+Math.floor(u)});
          if(rnd()<.43)this.streaks.push({x:u,y:h*.67});
          u+=w*(.64+rnd()*.67);
        }
      };
      block(-400,2310,.59);
      block(-400,x-116,1.13); block(x+105,2300,1.1);
      for(const side of [-1,1]) {
        for(let i=0;i<15;i++){
          const u=x+side*(193+i*87+41*rnd()), w=26+62*rnd();
          const h=Math.min(575,(Math.abs(u-x)/488+.51) * (84+210*rnd()));
          if(i%4===2)paintSpire(c,R,u,y,w,h,.26,{roof:'needle'});
          else paintHighrise(c,R,u,y,w,h,{seed:seed+i,far:.1+.23*rnd()});
        }
      }
      // Strips of light from the lit windows at the far shore, broken
      // by rows of increasingly long ripples toward the viewer.
      for(const p of this.streaks){
        const l=p.y, color=rnd()<.6?k.windowWarm:k.slot;
        c.fillStyle=lgrad(c,0,y,0,y+l,[[0,css(color,.55)],[.28,css(color,.3)],[1,css(color,0)]]);
        c.fillRect(p.x,y,2+5*rnd(),l);
        for(let i=0;i<36;i++){
          const v=rnd();
          c.fillStyle=css(color,(1-v)*.33*rnd());
          c.fillRect(p.x-6*rnd(),y+v*l,6+v*rnd()*18,.62+v);
        }
      }
      c.fillStyle = k.deck; c.fillRect(-420,y-6,2760,6);
      for(let i=-420;i<2340;i+=3+18*rnd())strip(c,i,y-5,2+12*rnd(),2+rnd(),k.lampLight,k.windowWarm);
      pool(c,x,y-10,812,103,k.skyLow,.19);
    },{res:res*.81});
    if(o.rail!==false){
      const route=Path.through([
        {x:-365,y:y-178},{x:x-545,y:y-53},{x:x-303,y:y-18},
        {x:x-66,y:y-54},{x:x+142,y:y-24},{x:x+370,y:y-43},
        {x:x+653,y:y-151},{x:Math.max(x+852,2240),y:y-245},
      ],false,32);
      this.rail=new Skyrail(R,route,{ground:y,res,piers:14,scale:u=>.16+2.57*(u-.31)**2});
    }
    this.banks = bakeAt(2760,1210,420,460-y,c=>{
      for(const side of [-1,1]){
        for(let i=0;i<4;i++){
          const w=(291+128*i), u=x+side*(131+94*i+w/2+rnd()*103);
          const v=y+27+i*49+31*rnd();
          c.save(); c.translate(u,v);
          const bg = day?k.tower:k.towerSide;
          pool(c,0,18,w*.73,55,bg,.76);
          for(let j=0;j<17;j++){
            const p=(rnd()-.5)*w*.87, size=7+6*rnd();
            const col=rnd()>.75?k.netCyan:k.lampLight;
            for (let l=0;l<50;l++){
              const q=l/50;
              c.fillStyle=css(col,.34*rnd()*(1-q));
              c.fillRect(p+rnd()*4,q*165,size*rnd(),1.5+6*rnd());
            }
            pool(c,p,42,11,82,col,.19);
          }
          const count=i===0?0:Math.floor(rnd()*3+1);
          for(let j=0;j<count;j++) {
            const tx=side*((j+.23+rnd()*.52)/count-.5)*w*.75, r=32+rnd()*69;
            const h=45+rnd()*i*75;
            c.save(); c.translate(tx,-14);
            paintTerrace(c,R,r,h,{floors:Math.ceil(h / (28 + r*.49)),seed:seed+side*i*11+j});
            c.restore();
          }
          paintQuay(c,R,w,27+11*i,seed+side*14+i);
          c.restore();
        }
      }
    },{res:res*.72});
  }

  draw(st: Stage,t: number,o: { blur?: number; depth?: number; train?: number } = {}) {
    const depth=o.depth??3.26,blur=o.blur??.52,k=this.R.c,y=this.sky.y;
    this.sky.draw(st,t);
    st.sprite(this.ridge,0,0,{depth:depth*1.68,blur:blur+.23,haze:.09});
    st.sprite(this.city,0,0,{depth,haze:.04,blur});
    this.rail?.draw(st,t,{depth,blur,speed:o.train});
    st.reflect(960,y+1,2640,363,{depth,alpha:.41,blur:1.46,stretch:1.3,waterTime:t});
    st.sprite(this.banks,0,0,{depth:depth*.74,haze:.05,blur:blur*.71});
    for(let i=0;i<4;i++)drawGlints(st,this.R,this.centre,y+79+i*112,288+176*i,139,t,{
      n:40,seed:79+i,depth,k:.41,streak:0,color:i%2?k.waterLit:k.lampLight,len:11+i*4});
  }
}
