// Paint shared by the halls, instruments and outdoor structures.
// All geometry lives in the caller's coordinate system, including the light.
import { css, mixs } from './color';
import { ell, lgrad, rgrad } from './props';
import { rr } from './art';
import type { Rig } from './light';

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
