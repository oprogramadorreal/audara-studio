// Round machinery and transparent instruments. Painters use a local origin
// at the centre of the working surface. Live geometry stays in stage units.
import { polyPath, rr, type Pt } from './art';
import { pool, reflectedBars, type Reflections } from './finish';
import { css, mixs } from './color';
import type { Rig } from './light';
import { ell, lgrad, rgrad } from './props';
import type { Stage, DrawOpts } from './stage';
import { clamp, hash, lerp, smootherstep, TAU } from '../engine/util';

type C2 = CanvasRenderingContext2D;

/** Machined drum seen from above (01, 02, 04, 08). The top runs from -ry to
 * ry, with the skirt another th below. Leave room for the aura around it. */
export function paintPlatform(c: C2, R: Rig, rx: number, ry: number, th: number, o: {
  light?: string; base?: string; ticks?: number; ring?: number;
  /** Width of the luminous inset as a fraction of the radius. */
  band?: number;
  /** Reflected bars from the surrounding architecture. Horizontal
   * position (-1 to 1), half width, colour. */
  reflections?: Reflections;
  polish?: number;
  /** Amount of the surroundings reflected by the side, from 0 to 1. */
  chrome?: number;
} = {}) {
  if (!(rx > 0 && ry > 0 && th >= 0)) return;
  const k = R.c, light = o.light ?? k.slot, dark = k.structDeep, base = o.base ?? k.metal;
  const polish = clamp(o.polish ?? .69);
  const glint = mixs(k.paper, light, .5), rim = o.ring ?? .89;
  const chrome = lgrad(c, -rx, 0, rx, 0, [[0, k.metalLit], [.035, dark], [.09, base], [.145, k.structLit],
    [.16, k.metalLit], [.18, base], [.33, dark], [.6, k.rack], [.72, base], [.76, k.metalLit],
    [.79, k.structLit], [.84, base], [.96, dark], [1, k.metalLit]]);
  c.save();
  const skirt = new Path2D();
  skirt.ellipse(0, 0, rx, ry, 0, 0, Math.PI);
  skirt.lineTo(-rx, th);
  skirt.ellipse(0, th, rx, ry, 0, Math.PI, 0, true); skirt.closePath();
  c.fillStyle = chrome; c.fill(skirt);
  c.save(); c.clip(skirt);
  for (let i = 1; i < 18; i++) {
    const a = i * Math.PI / 18, x = rx * Math.cos(a), y = ry * Math.sin(a);
    c.fillStyle = css(dark, .7); c.fillRect(x, y, 2, th);
    c.fillStyle = css(k.metalLit, .36); c.fillRect(x + 2, y, 1, th);
  }
  for (const [dy, col, width] of [[.08, dark, .12], [.18, glint, .02], [.82, dark, .09], [.9, light, .035]] as const) {
    c.strokeStyle = col; c.lineWidth = Math.max(1, th * width);
    c.beginPath(); c.ellipse(0, dy * th, rx, ry, 0, 0, Math.PI); c.stroke();
  }
  if (o.chrome !== undefined) {
    c.globalAlpha *= 1 - clamp(o.chrome);
    c.fillStyle = lgrad(c, -rx, 0, rx, 0, [
      [0,base], [.11,dark], [.58,k.tower], [.8,k.struct], [.95,base], [1,k.towerSide],
    ]);
    c.fillRect(-rx,0,2*rx,ry+th);
  }
  c.restore();
  if (o.reflections) {
    c.save(); c.clip(skirt);
    reflectedBars(c, 0, 0, rx, ry + th, o.reflections, polish * clamp(o.chrome ?? 1));
    c.restore();
  }
  const face = ell(0, 0, rx, ry);
  c.fillStyle = lgrad(c, 0, -ry, 0, ry, [[0, base], [.36, k.struct], [.67, dark], [1, base]]);
  c.fill(face); c.save(); c.clip(face);
  // Narrow bands are reflected columns, with softer light beside each one.
  const columns = o.reflections ?? [
    [-.94,.074,k.paper],[-.84,.042,light],[-.72,.08,k.metalLit],[-.64,.04,k.windowWarm],
    [-.52,.022,light],[-.38,.115,k.structLit],[-.276,.028,k.metalLit],[.13,.26,k.structLit],
    [.43,.065,k.slot],[.581,.024,k.paper],[.683,.081,k.windowWarm],[.781,.05,k.metalLit],[.94,.034,k.paper],
  ] as const;
  reflectedBars(c, 0, -ry, rx, 2 * ry, columns, polish);
  // The lamp is a ring on the surface, foreshortened with it. A line
  // of constant screen width made the sides disappear into the deck.
  const inset = clamp(o.band ?? .038,0,.22);
  if (inset > 0 && rim > 0) {
    c.save(); c.scale(rx, ry);
    const from = Math.max(0, rim - 2.3 * inset), to = rim + 2.3 * inset;
    const falloff = c.createRadialGradient(0, 0, from, 0, 0, to);
    for (const [distance, alpha] of [[-2.3,0],[-1.36,.11],[-.64,.35],[0,.67],[.64,.35],[1.36,.11],[2.3,0]] as const) {
      falloff.addColorStop(clamp((rim + distance * inset - from) / (to - from)), css(light,alpha));
    }
    c.fillStyle = falloff;
    c.fill(ell(0, 0, to, to));
    c.strokeStyle = light;
    c.lineWidth = inset;
    c.stroke(ell(0, 0, rim, rim));
    c.restore();
    // Sharper glints on the lip across from the key.
    c.lineWidth = Math.max(1, inset * ry * .34);
    c.strokeStyle = css(glint,.88); c.stroke(ell(0,0,rx*rim,ry*rim));
  }
  const count = o.ticks ?? 48;
  for (let i = 0; i < count; i++) {
    const a = i * TAU / count, x = Math.cos(a) * rx, y = Math.sin(a) * ry;
    c.strokeStyle = css(k.metalLit, .68); c.lineWidth = i % 4 ? 1 : 3;
    c.beginPath(); c.moveTo(x * .978, y * .978); c.lineTo(x * .947, y * .947); c.stroke();
  }
  c.restore();
  c.strokeStyle = chrome; c.lineWidth = Math.max(1.3, rx * .009); c.stroke(face);
  c.strokeStyle = css(glint, .78); c.lineWidth = 1.3; c.stroke(face);
  c.restore();
}

/** A glass panel in 0..w, 0..h. Supply the instrument drawing in local
 * coordinates. The reflection crosses both glass and readout. */
export function paintGlass(c: C2, R: Rig, w: number, h: number, draw: (c: C2) => void,
    o: { light?: string; tint?: string; radius?: number; frost?: number } = {}) {
  const k = R.c, col = o.light ?? k.holo, border = rr(0, 0, w, h, o.radius ?? .08 * Math.min(w, h));
  c.save();
  c.fillStyle = lgrad(c, 0, 0, w, h, [[0, css(col,.38)], [.52, css(o.tint ?? k.screen,.53)], [1, css(col,.29)]]);
  c.fill(border);
  c.save(); c.clip(border);
  if (o.frost) {
    c.fillStyle = css(o.tint ?? k.screen, o.frost);
    c.fillRect(0, 0, w, h);
  }
  c.fillStyle = rgrad(c, .75 * w, h, w * .7, [[0, css(col,.22)], [1, css(col,0)]]); c.fillRect(0, 0, w, h);
  c.save(); draw(c); c.restore();
  c.fillStyle = css(k.paper,.09); c.fill(polyPath([[w * .24,0],[w * .5,0],[w * .2,h],[-.06 * w,h]]));
  c.restore();
  for (const [width, alpha] of [[12,.09],[5,.18],[2,.9]] as const) {
    c.lineWidth = width; c.strokeStyle = css(col,alpha); c.stroke(border);
  }
  c.lineWidth = 1.2; c.strokeStyle = css(k.paper,.72);
  c.beginPath(); c.moveTo(w * .04,0); c.lineTo(w * .37,0); c.moveTo(w * .81,h); c.lineTo(w * .97,h); c.stroke();
  c.restore();
}

/** Sloping desktop console (01, 02, 04). Centre the screen at the origin.
 * The default display is an orbital instrument. A custom display paints
 * inside a 490 by 275 window with its origin at the glass's upper left. */
export function paintConsole(c: C2, R: Rig, w: number, o: {
  slant?: number; tilt?: number; draw?: (c: C2) => void;
} = {}) {
  if (!(w > 0)) return;
  const k = R.c, light = k.slot;
  c.save(); c.scale(w / 582, w / 582);
  c.transform(1, o.tilt ?? .076, o.slant ?? .32, 1, 0, 0);
  c.translate(-245, -137.5);
  c.fillStyle = lgrad(c, 0, 0, 533, 0, [[0,k.metal], [.43,k.device], [.93,k.structDeep], [1,k.metalLit]]);
  c.fill(rr(-15, -34, 548, 378, 33));
  c.fillStyle = k.device; c.fill(rr(-26, -34, 548, 361, 33));
  c.fillStyle = k.structDeep; c.fill(rr(-15, -22, 522, 322, 23));
  paintGlass(c, R, 490, 275, g => {
    g.fillStyle = lgrad(g, 0, 0, 0, 275, [[0,mixs(k.screen,k.holo,.15)], [1,k.screen]]);
    g.fillRect(0, 0, 490, 275);
    if (o.draw) { o.draw(g); return; }
    const cx = 142, cy = 140;
    g.lineWidth = 1.6;
    for (let i = 0; i < 3; i++) {
      g.strokeStyle = css(k.holo, .45 + .23 * (i % 2));
      g.stroke(ell(cx, cy, 61 + i * 26, 61 + i * 26));
    }
    g.strokeStyle = css(light,.26); g.lineWidth = 29; g.lineCap = 'round';
    g.beginPath(); g.arc(cx, cy, 93, .458, 5.81); g.stroke();
    g.strokeStyle = light; g.lineWidth = 21; g.stroke();
    g.lineCap = 'butt'; g.lineWidth = 5; g.strokeStyle = css(k.paper,.87);
    g.beginPath(); g.arc(cx,cy,98,3.98,5.73); g.stroke();
    g.fillStyle = k.led; g.fill(ell(cx, cy, 9, 9));
    for (let i = 0; i < 16; i++) {
      const a = i * TAU / 16, r = i % 7 ? 3 : 11;
      g.fillStyle = i % 7 ? light : k.led;
      g.fill(ell(cx + 86 * Math.cos(a), cy + 86 * Math.sin(a), r, r));
    }
    [23, 68, 51, 89, 74, 119, 84].forEach((h, i) => {
      const x = 282 + i * 24;
      g.fillStyle = i % 5 ? k.structLit : k.led;
      g.fill(rr(x, 237 - h, 15, h, 2));
      g.fillStyle = i % 5 ? light : k.led;
      g.fillRect(x, 237 - h, 15, 5);
    });
    [78, 156, 121, 48].forEach((dx, i) => {
      g.fillStyle = i ? k.holo : k.led; g.fill(rr(282, 39 + i * 15, dx, 5, 2));
    });
  });
  c.fillStyle = k.metal; c.fill(rr(-34, 303, 582, 26, 9));
  c.fillStyle = light; c.fillRect(-20, 307, 495, 4);
  c.fillStyle = k.led; c.fill(rr(470, 286, 19, 4, 2));
  c.restore();
}

/** A glazed dome on a circular sill (04, 08). Origin at the foot. The
 * panes narrow around the sides, with the reflection crossing several panes. */
export function paintDome(c: C2, R: Rig, w: number, h: number, o: {
  light?: string; frame?: string; seed?: number;
  /** Paint a door, silhouette or display under the long ribs. Origin
   * at the foot, with the dome measuring two units by 1.12. */
  inside?: (c:C2)=>void;
} = {}) {
  if (!(w > 0 && h > 0)) return;
  const k = R.c, hot = o.light ?? k.windowWarm, steel = o.frame ?? k.metalLit, dark = k.structDeep;
  const side = mixs(steel, dark, .57), line = mixs(side, dark, .34);
  const pane = (i: number, j: number): Pt => {
    const a = Math.PI * i / 10, b = Math.PI * j / 10;
    return [-Math.cos(b) * Math.cos(a), -.12 - Math.sin(b) + .092 * Math.sin(a) * Math.cos(b)];
  };
  c.save(); c.scale(w / 2, h / 1.12);
  const shell = ell(0, -.12, 1, 1);
  c.fillStyle = dark; c.fill(ell(0, -.115, 1, .115));
  c.save(); c.clip(shell); c.beginPath(); c.rect(-1, -1.12, 2, 1.05); c.clip();
  c.fillStyle = lgrad(c, -.8, -.48, .96, -.65, [[0,line], [.36,side], [.7,steel], [1,side]]);
  c.fillRect(-1, -1.12, 2, 1.1);
  c.lineJoin = 'round';
  for (let i = 0; i < 10; i++) for (let j = 0; j < 5; j++) {
    const a = pane(i,j), b = pane(i+1,j), d = pane(i,j+1), e = pane(i+1,j+1);
    const panel = polyPath([a,b,e,d]), u = (a[0] + e[0]) / 2;
    const lit = i >= 3 && i <= 6 || (j === 1 || j === 2) && i !== 2 && i !== 7;
    const t = hash(o.seed ?? 7,i,j);
    c.fillStyle = lit ? mixs(hot,k.lampLight,.14 + .62*t)
      : mixs(side, steel, clamp(.28 + .31*u + .19*t + .048*j));
    c.fill(panel);
    if (lit) {
      const left = (i+j)%2;
      c.fillStyle = css(hot, .34); c.fill(polyPath(left ? [a,d,b] : [a,e,b]));
      c.beginPath(); c.moveTo(...(left ? d : a)); c.lineTo(...(left ? b : e));
      c.strokeStyle = css(line,.58); c.lineWidth = .009; c.stroke();
    }
    c.strokeStyle = css(line,.76); c.lineWidth = .018; c.stroke(panel);
  }
  c.fillStyle = rgrad(c, -.19, -.37, .66, [[0, css(k.lampLight,.74)], [1, css(hot,0)]]);
  c.fillRect(-1,-1.12,2,1.1);
  if (o.inside) { c.save(); o.inside(c); c.restore(); }
  // The long ribs catch the sun only along one edge. Paint over
  // the mullions in the same projection as the glass.
  for (const i of [1,3,7,9]) {
    const rib = new Path2D();
    rib.moveTo(...pane(i,0));
    for (let j=1;j<=5;j++) rib.lineTo(...pane(i,j));
    c.lineWidth=.064; c.strokeStyle=line; c.stroke(rib);
    c.lineWidth=.053; c.strokeStyle=i<5?side:steel; c.stroke(rib);
    c.translate(.013,0); c.lineWidth=.018; c.strokeStyle=i<5?steel:k.paper; c.stroke(rib); c.translate(-.013,0);
    for(const j of [1,3]){
      const [x,y]=pane(i,j);
      c.fillStyle=line; c.fillRect(x-.039,y-.018,.078,.036);
      c.fillStyle=hot; c.fillRect(x-.018,y-.016,.057,.018);
    }
  }
  c.lineWidth = .037; c.strokeStyle = steel; c.stroke(shell);
  c.fillStyle = css(k.paper,.36);
  c.fill(polyPath([[.42,-1.07],[.57,-1],[.32,-.41],[.27,-.65]]));
  c.restore();
  const sill = new Path2D();
  sill.ellipse(0,-.144,1,.078,0,Math.PI,0,true);
  sill.lineTo(1,-.08); sill.ellipse(0,-.08,1,.078,0,0,Math.PI); sill.closePath();
  c.fillStyle = lgrad(c, -1,0,1,0,[[0,line],[.44,side],[.8,steel],[1,dark]]); c.fill(sill);
  for (let i = 0; i < 13; i++) {
    const q = (i+.5)*Math.PI/13;
    const x = .982*Math.cos(q), y = -.136+.078*Math.sin(q);
    c.fillStyle = i%3 ? dark : side; c.fillRect(x-.053, y, .097,.05);
    c.fillStyle = i%3 ? hot : steel; c.fillRect(x-.044, y+.01, .061,.026);
  }
  c.fillStyle = side; c.fill(ell(0,-1.094,.193,.027));
  c.fillStyle = steel; c.fill(ell(0,-1.105,.174,.015));
  c.restore();
}

/** An articulated bench arm (06), base at the origin. Joints are positions
 * in the same space. The fingers part about the vertical through the wrist. */
export function paintGripper(c: C2, R: Rig, elbow: Pt, wrist: Pt, open = 1, width = 45) {
  if (!(width > 0)) return;
  const k = R.c, ivory = mixs(k.paper, k.deckLit, .61), seam = mixs(k.metalLit, k.device, .55);
  const link = (from: Pt, to: Pt, w: number, col: string) => {
    const x = to[0] - from[0], y = to[1] - from[1], length = Math.hypot(x, y) / w;
    if (!length) return;
    c.save(); c.translate(...from); c.rotate(Math.atan2(y, x)); c.scale(w, w);
    c.fillStyle = seam;
    c.fill(rr(0, -.53, length, 1.06, .16));
    c.fillStyle = lgrad(c, 0, -.5, 0, .5, [[0, seam], [.14, col], [.75, col], [1, mixs(col, k.metal, .47)]]);
    c.fill(rr(0, -.5, length, 1, .19));
    c.fillStyle = css(k.metal, .53);
    c.fillRect(.52, .24, Math.max(0, length - 1.1), .044);
    c.fillStyle = k.metal;
    c.fillRect(.27 * length, -.39, .067, .77);
    c.restore();
  };
  const hub = (pos: Pt, r: number, fx: number) => {
    c.save(); c.translate(...pos); c.scale(r, r);
    c.fillStyle = lgrad(c, 0, -1, 0, 1, [[0, ivory], [.52, k.metalLit], [1, k.device]]);
    c.fill(rr(-1.09, -.94, 2.14, 1.94, .89));
    for (const [rad, color] of [[1, seam], [.91, ivory], [.8, k.metal], [.66, k.led], [.58, k.device], [.32, seam]] as const) {
      c.fillStyle = color; c.fill(ell(.11 * fx, 0, rad * .91, rad));
    }
    c.restore();
  };
  c.save(); c.lineJoin = 'round';
  const foot: Pt = [0, 0], w = width;
  link(foot, elbow, w, ivory);
  link(elbow, wrist, w * .79, ivory);
  hub(foot, .71 * w, -1); hub(elbow, .69 * w, 1);
  c.save(); c.translate(...wrist);
  link([0, 0], [0, .89 * w], w * .47, k.metalLit);
  for (const sign of [-1, 1]) {
    const x = sign * w, s = .25 + clamp(open) * .56;
    const knuckle: Pt = [x * s, 1.36 * w], end: Pt = [x * (s - .18), 1.86 * w];
    link([x * .13, .68 * w], knuckle, w * .28, k.metalLit);
    link(knuckle, end, w * .21, k.device);
    hub(knuckle, w * .164, sign);
  }
  hub(foot, w * .43, 1);
  c.restore(); c.restore();
}

/** Processor centred at its working face (01, 06). Yaw is the rotation
 * in radians. Pitch foreshortens depth, negative to see the underside.
 * Use a stack of boards around one tall, socketed core. */
export function paintChip(c: C2, R: Rig, size: number,
    o: { yaw?: number; pitch?: number; light?: string; core?: boolean; brass?: boolean } = {}) {
  if (!(size > 0)) return;
  const k = R.c, light = o.light ?? k.led, glint = mixs(k.paper, light, .27);
  const a = o.yaw ?? .61, cs = Math.cos(a), sn = Math.sin(a), pitch = o.pitch ?? .31;
  const p = (x: number, z: number, y = 0): Pt =>
    [(cs * x - sn * z) * size, ((sn * x + cs * z) * Math.abs(pitch) + y) * size];
  const edge = (i: number, u: number, r: number): Pt =>
    i % 2 ? [u, i === 1 ? r : -r] : [i ? r : -r, u];
  c.save();
  if (pitch < 0) c.scale(1, -1);
  const slab = (r: number, y: number, depth: number, col: string, core = false) => {
    const v: Pt[] = [[-r, -r], [r, -r], [r, r], [-r, r]];
    for (let i = 0; i < 4; i++) {
      const b = p(...v[i]!, y), e = p(...v[(i + 1) % 4]!, y);
      if (b[0] <= e[0]) continue;
      // Lay out the frame, pins and socket on a unit square and project
      // them together. There is no change of drawing at a quarter turn.
      c.save();
      c.transform(b[0] - e[0], b[1] - e[1], 0, size * depth, e[0], e[1]);
      const front = i % 2 ? k.device : k.rack, edge = mixs(k.metal, light, .48);
      c.fillStyle = lgrad(c, 0, 0, 1, 0, [[0, edge], [.028, front], [.66, mixs(front, k.metalLit, .19)],
        [.88, front], [.973, k.rackGroove], [1, edge]]);
      c.fillRect(0, 0, 1, 1);
      c.fillStyle = edge; c.fillRect(0, .94, 1, .06);
      c.fillStyle = glint; c.fillRect(0,0,1,core ? .012 : .082);
      c.fillStyle = css(light,.34); c.fillRect(.97,0,.019,1);
      c.fillStyle = css(k.metalLit,.36); c.fillRect(.034,0,.029,1);
      if (core) {
        const inlay = (s: number, fill: string) => {
          c.fillStyle = fill; c.fillRect((1 - s) * .5, (1 - s) * .5, s, s);
        };
        inlay(.74, edge); inlay(.727, k.rackGroove); inlay(.694,front);
        if (i % 2) {
          c.fillStyle = k.rackGroove; c.fillRect(.21,.19,.58,.62);
          for (let j=0;j<5;j++) {
            c.fillStyle = k.metal; c.fillRect(.23+j*.114,.21,.086,.58);
            c.fillStyle = css(light,.35); c.fillRect(.24+j*.114,.22,.014,.56);
            for (let l=0;l<9;l++) {
              c.fillStyle = l%5?front:edge;
              c.fillRect(.24+j*.114,.244+.058*l,.053,.035);
            }
          }
        } else {
          for (let j=0;j<4;j++) {
            c.fillStyle = css(k.metalLit,.62); c.fillRect(.17,.21+j*.16,.66,.008);
            c.fillStyle = j%2 ? light : k.metalLit;
            c.fillRect(.206+j*.18,.151,.048,.029);
          }
          inlay(.49, edge); inlay(.456, k.rackGroove); inlay(.342, k.metalLit); inlay(.313, front);
          inlay(.267, light); inlay(.219, glint);
          c.fillStyle = rgrad(c, .5, .5, .37, [[0, css(glint, .36)], [1, css(light, 0)]]);
          c.fillRect(.1, .1, .8, .8);
        }
        for (const x of [.084,.918]) for (const y of [.082,.914]) {
          c.fillStyle = k.rackGroove; c.fill(ell(x,y,.063,.063));
          c.fillStyle = edge; c.fill(ell(x,y,.043,.046));
          c.fillStyle = glint; c.fill(ell(x-.01,y-.016,.027,.015));
          c.fillStyle = front; c.fillRect(x-.023,y,.046,.014);
        }
        for (let j = 0; j < 8; j++) {
          const u = .16 + (j+.5)*.66/8;
          c.fillStyle = j % 3 ? light : glint;
          c.fillRect(u, .07, .024, .024); c.fillRect(u, .9, .024, .024);
          c.fillRect(.073, u, .024, .024); c.fillRect(.9, u, .024, .024);
        }
      } else if (depth > .05) {
        // A plain thick side. Its edges catch the light, a groove runs along it and a few contacts sit in the groove.
        const bright = i % 2 === 1;
        c.fillStyle = lgrad(c, 0, 0, 1, 0, bright
          ? [[0, mixs(front, light, .62)], [.09, mixs(front, light, .2)], [.34, mixs(front, k.metalLit, .2)], [.38, front], [.8, front], [1, mixs(front, light, .34)]]
          : [[0, mixs(front, k.rackGroove, .5)], [.52, front], [.56, mixs(front, k.metalLit, .13)], [.9, mixs(front, k.metalLit, .13)], [1, mixs(front, light, .5)]]);
        c.fillRect(0, 0, 1, 1);
        c.fillStyle = css(k.ink, .5); c.fillRect(.06, .4, .88, .2);
        c.fillStyle = css(k.metalLit, .3); c.fillRect(.06, .59, .88, .05);
        for (const [u, n] of [[.13, 3], [.47, 2], [.76, 4]] as const) for (let j = 0; j < n; j++) {
          c.fillStyle = j ? css(light, .86) : glint;
          c.fillRect(u + j * .031, .43, j ? .015 : .021, .14);
        }
        c.fillStyle = light; c.fillRect(0, .9, 1, .1);
        c.fillStyle = glint; c.fillRect(0, 0, 1, .1);
        c.fillStyle = css(light, .34); c.fillRect(0, .1, 1, .12);
      } else {
        c.fillStyle = css(k.ink, .4); c.fillRect(.05, .3, .9, .4);
        c.fillStyle = light; c.fillRect(0, 0, 1, .16);
      }
      c.restore();
    }
    const q = polyPath(v.map(v => p(...v, y)));
    c.fillStyle = col; c.fill(q);
    c.strokeStyle = light; c.lineWidth = Math.max(.7, size * .006); c.stroke(q);
  };
  const depth = o.core ? .866 : o.brass ? .087 : .067;
  c.lineJoin = 'round';
  // Gold pins stand on the hidden face, tall over the middle and thinning out before the corners.
  const pinShade = mixs(light, k.rackGroove, .5), pin = size * .0135;
  const pins: [x: number, y: number, h: number, bright: boolean][] = [];
  for (let j = 0; j < 4; j++) for (const [r, n] of [[.47, 21], [.37, 15]] as const) for (let i = 0; i < n; i++) {
    const q = edge(j, ((i + .5) / n - .5) * 2 * r * .96, r), [x, y] = p(...q, depth);
    const g = hash(i + 37 * j, n), tall = Math.exp(-((x / size / .3) ** 2));
    if (g < .2 + .5 * (1 - tall)) continue;
    pins.push([x, y, size * (.018 + .062 * tall * (.55 + .45 * hash(n + j, i))), i % 3 === 0]);
  }
  for (const [x, y, high, bright] of o.core ? [] : pins.sort((a, b) => b[1] - a[1])) {
    c.fillStyle = lgrad(c, x - pin / 2, 0, x + pin / 2, 0, [[0, pinShade], [.4, light], [.62, bright ? glint : light], [1, pinShade]]);
    c.fill(rr(x - pin / 2, y - high * .4, pin, high * 1.4, pin * .4));
  }
  slab(.5, 0, depth, k.metal, o.core);
  c.lineWidth = size * .004;
  c.strokeStyle = o.brass ? css(pitch > 0 ? k.slot : mixs(k.slot, light, .63), pitch > 0 ? .68 : .41) : css(light, .78);
  for (let j = 0; j < 4; j++) for (let i = -7; i <= 7; i++) {
    const track = (v: number, u: number) => p(...edge(j, v, u));
    c.beginPath(); c.moveTo(...track(i * .025, .18)); c.lineTo(...track(i * .025, .28));
    c.lineTo(...track(i * .057, .39)); c.lineTo(...track(i * .057, .47)); c.stroke();
    c.fillStyle = glint;
    c.fill(ell(...track(i * .057, .469), size * .008, size * .005));
  }
  // Ceramic packages and solder pads on the same projected face as
  // the traces. Their foreshortening follows even an upside-down board.
  for (let j=0; j<4; j++) for (let i=0; i<7; i++) {
    const u = (i-3)*.105;
    const cell = (a:number,b:number,w:number,h:number,color:string) => {
      c.fillStyle = color;
      c.fill(polyPath([p(...edge(j,a,b)),p(...edge(j,a+w,b)),p(...edge(j,a+w,b+h)),p(...edge(j,a,b+h))]));
    };
    if (i%3) {
      cell(u-.04,.312,.078,.044,k.rackGroove);
      cell(u-.04,.347,.078,.009,light);
    }
    cell(u-.033,.414,.028,.026,glint);
  }
  // The socket glows, and the traces near it with it.
  if (!o.core) {
    c.save();
    c.clip(polyPath([p(-.5, -.5), p(.5, -.5), p(.5, .5), p(-.5, .5)]));
    pool(c, 0, 0, size * .56, size * .56 * Math.max(.16, Math.abs(pitch)), light, .5);
    c.restore();
  }
  slab(.216, -.045, .045, k.device);
  slab(.15, -.06, .015, o.brass ? mixs(k.module, k.slot, .52) : mixs(light, k.paper, .44));
  c.restore();
}

/** Turning, translucent cube. Draw the three visible facets, then the silhouette
 * and shared edges once so the light stays even as a face turns edge on. */
export function drawCube(st: Stage, R: Rig, x: number, y: number, size: number, angle: number,
    o: DrawOpts & { light?: string; power?: number; pitch?: number } = {}) {
  if (!(size > 0)) return;
  const power = clamp(o.power ?? 1), col = o.light ?? R.c.holo;
  const a = Math.cos(angle), b = Math.sin(angle), pitch = clamp(o.pitch ?? .38, .01, .95);
  const dy = Math.sqrt(1 - pitch * pitch) * size;
  const top: Pt[] = [[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j]) =>
    [x + size * .5 * (i! * a - j! * b), y + size * .5 * pitch * (i! * b + j! * a) - dy / 2]);
  const bottom: Pt[] = top.map(([x,y]) => [x,y + dy]);
  const alpha = o.alpha ?? 1, edge = mixs(col,R.c.paper,.58);
  st.glow(x,y,size * 1.68,col,{ ...o, gain: power * .38 });
  const width = Math.max(1.2, size * .016);
  const line = (p: Pt, q: Pt, weight = 1) => st.line([p,q], width, edge,
    { ...o, alpha: alpha * weight, gain: 1 + power * 1.35, add: .42 });
  // A side almost edge on still has a full stroke at its edge.
  // Fade it as the two verticals meet, leaving the front edge once.
  const coverage = (w: number) => smootherstep(0, 1.6 * width, w);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, u = top[i]!, v = top[j]!;
    if (u[0] <= v[0]) continue;
    // The projected slope is the face normal's horizontal component.
    // Turn a side into shade without switching colours at a corner.
    const toward = .5 + .5 * Math.sign(R.L[0]) * (v[1] - u[1]) / (size * pitch);
    const side = mixs(col, R.c.rackGroove, .41 * (1 - toward));
    const weight = coverage(u[0] - v[0]);
    st.poly([u,v,bottom[j]!,bottom[i]!],side,{ ...o, alpha: alpha * weight * lerp(.28,.83,power), add: .17 });
    line(bottom[i]!,bottom[j]!,weight);
  }
  st.poly(top,mixs(col, R.c.paper, .13),{ ...o, alpha: alpha * lerp(.34,.87,power), add: .23 });
  for (let i = 0; i < 4; i++) {
    const u = top[i]!, v = top[(i + 1) % 4]!;
    line(u,v);
    const w = Math.max(u[0] - v[0], top[(i + 3) % 4]![0] - u[0]);
    if (w > 0) line(u,bottom[i]!,coverage(w));
  }
  st.glow(x,y,size * .74,col,{ ...o, gain: power * .24 });
}
