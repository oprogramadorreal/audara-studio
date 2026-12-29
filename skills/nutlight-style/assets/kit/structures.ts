// The structural kit (part of the Nutlight kit: scenes import from './index'): the shapes the references build their
// depth from, as Canvas2D painters (bake them once). Every one paints in the references' value ladder: a form in three
// mid values (a shadow plane, a face, a lit plane toward the light), near-black only in its recesses, pale steel trims
// (pilasters, slab edges, rails), and its lights as the detail: cyan bars and amber LEDs, each inside a small halo.
// With `far`, a structure's darks lift toward the air it stands in, its lights dim a little toward the far-tower blue
// and thin (on a tower some cabinets of every tier go quiet and the rest lose a little: farDens, and fewer of its
// lights are the bright ones: QUIET); with `mist` as well (the tower, the viaduct, the walls), its foot
// fades into the rig's pale mist. `far` is the painter's own distance, for a thing drawn without the Stage's (a far
// tower on a page, a skyline in one bake); a scene that also gives the sprite a `depth` gets both, as a far tower
// there should: the painter thins the detail, the Stage's air (color.ts, "air") lifts the darks further and takes
// the lights' edge off.
//
//   ARCHITECTURE (the references' hub, the city's far layers)
//   paintCylinder(c, R, o)     a round tower in tiers: cabinets of rack units between steel pilasters, fans, ledges with
//                              rails, a cap with masts; returns where its bays and their lights are
//   paintBalcony(c, R, o)      a curved balcony ring seen from below or above: its lip, face, underside, a lamp row
//   paintArches(c, R, o)       a viaduct: a deck carried on arches over piers (the references' bridges), lamps on the deck
//   paintArchWall(c, R, o)     a massive wall with an arch opening (the opening is cut out: what is behind shows)
//   hazeOf(R, col, k)          a colour sunk k into the rig's mist
//   farTone(R, col, far, light)   a structure's colour at a distance: darks lift toward the air, lights dim a little
//
//   THE LIT INTERIOR (the office, the site office at dusk, the workshop, the school, the prize hall)
//   paintInterior(c, R, o)     a cut-open room: a back wall holding the lamp's pool of light (pale round the lamp,
//                              sinking to deep corners), a ceiling, side walls and a floor that take the same lamp
//                              by their distance from it, an optional window on the rig's sky; returns the room's
//                              planes so props can sit on them
//   paintSlabEdge(c, R, …)     the thick cut edge of a floor or roof slab (the cross-section's frame)
//
//   THE MACHINE KIT (workshops and machines: crates, conveyors, presses, shelves, gears)
//   paintCrate(c, R, w, h, o)  a wooden crate, three-quarter
//   paintConveyor(c, R, w, o)  a conveyor belt on legs with rollers (the belt's dashes animate live: conveyorDashes)
//   paintPress(c, R, w, h, o)  a press frame (its ram is a separate part: paintPressRam)
//   paintMoldShelf(c, R, w, h, o)  shelves of molds (rounded trays with a shape cut in them)
//   paintGear(c, R, r, o)      a cog (spin it live as a sprite)
//
//   THE COMPUTING HALL (the tower's cabinets off the drum, and what hangs over the hall)
//   paintRackWall(c, R, o)     a straight wall of rack cabinets between a slab and a plinth
//   paintRack(c, R, w, h, o)   a free-standing rack, three-quarter, a strip of light down its edge
//   paintHangModule(c, R, w, h, o)   a module hung by rods, its glow under it
//   paintHallRing(c, R, o)     a ring overhead seen from below, a strip of light round its inner lip, a smaller one
//                              hung under it
import { rr, type Pt } from './art';
import { css, hex, lin, mixs, vivid } from './color';
import { woodGrain } from './timber';
import { reflectedBars, type Reflections } from './finish';
import type { Stage, DrawOpts } from './stage';
import type { Rig } from './light';
import { ell, lgrad, rgrad, GroundLine } from './props';
import { clamp, lerp, mulberry32, TAU } from '../engine/util';

type C2 = CanvasRenderingContext2D;

// ------------------------------------------------------------------------------------------------------------
// What the architecture painters share: distance, tones, the turn of a round form, a lit mark
// ------------------------------------------------------------------------------------------------------------
/** A colour sunk k (0..1) into the rig's mist, the pale air at a far thing's foot (R.c.towerHaze). */
export const hazeOf = (R: Rig, col: string, k: number) => (k > 0 ? mixs(col, R.c.towerHaze, k) : col);

/**
 * A structure's colour at `far` (0 crisp … 1 the farthest): distance lifts the darks and leaves the lights. A dark tone
 * (a face, a frame, a recess) goes toward the air a far tower stands in: a deep, saturated tone that stays under the
 * sky behind it (the rig's far-tower colour, deepened; the pale mist, R.c.towerHaze, belongs only at a far thing's
 * foot), and never all the way, so a far form keeps its planes. A light (`light`: a slot, an LED, a lamp) keeps most
 * of its brightness and leans to the far-tower blue (FAR_LIGHT of the way at the farthest: reference 05's far windows
 * are about three quarters as bright as the near ones and bluer, never grey; a scene that also gives the sprite a
 * depth gets the Stage's share on top, color.ts's airKeeps).
 */
export function farTone(R: Rig, col: string, far: number, light = false) {
  if (far <= 0) return col;
  return light ? mixs(col, R.c.towerFar, FAR_LIGHT * far) : mixs(col, mixs(R.c.towerFar, R.c.struct, 0.25), 0.82 * far);
}
/** How far a light leans to the far-tower colour at `far` 1 (farTone). */
const FAR_LIGHT = 0.26;
/** The share of a cabinet's units that are lit at `far`, from the tower's own (`dens`) and the cabinet's draw `u`
 * (0..1): with distance the lights thin and gather. Near, every cabinet has the tower's share. With `far` a growing
 * part of the cabinets (three in ten at 0.3, four in ten from 0.37 on) is quiet, a third of its units lit, and the
 * others lose a little, so a far tower's lights gather in some bays of every tier and none of its tiers goes dark
 * (reference 05's far towers: 2 to 5 % of their face lit, against 9 to 11 % near, every tier still at work), and it
 * is never a grid of dashes as dense as a screen's text nor a grid of empty frames. */
const farDens = (dens: number, far: number, u: number) => (far <= 0.05 ? dens : u < Math.min(0.4, (far - 0.05) * 1.25) ? dens * 0.33 : dens * (1 - 0.2 * far));

/** The tones a structure is built from under a rig, at `far`: three values of its body (shade, body, lit), the
 * near-black of its recesses, pale steel for its trims in three values (the lit one takes the key light's colour: pale
 * under a moon, warm under a low sun), the face the moon or the key catches, and its lights (lit and unlit: an unlit
 * lamp is never black). All derived from the rig's palette, so they follow it. */
function tonesOf(R: Rig, far = 0) {
  // (the shadow plane and the recesses fade less than the faces: a far form keeps its dark side)
  const k = R.c, D = (col: string, keep = 1) => farTone(R, col, far * keep), L = (col: string) => farTone(R, col, far, true);
  const toLit = faceLit(k.struct, k.structLit);
  const cyan = L(k.slot), amber = L(k.led), cyanDim = L(k.slotDim), amberDim = L(deepLight(k.led));
  // A drum can have thousands of lights but only four dim tones.
  const dim = (k: number) => ({ cool: mixs(cyan, cyanDim, k), warm: mixs(amber, amberDim, k) });
  const shade = mixs(k.struct, k.structDeep, 0.08), steel = mixs(mixs(k.struct, toLit, 0.55), k.paper, 0.36);
  return {
    shade: D(shade, 0.72), body: D(mixs(k.struct, toLit, 0.2)), lit: D(mixs(mixs(k.struct, toLit, 0.48), k.paper, 0.04)),
    deep: D(mixs(k.structDeep, k.rackGroove, 0.5), 0.85), fan: D(mixs(k.fan, k.structDeep, 0.35), 0.85),
    steel: D(steel), steelSh: D(mixs(shade, steel, 0.38)), steelLit: D(mixs(mixs(steel, k.paper, 0.32), R.hex.key, 0.3)),
    moon: D(mixs(steel, mixs(k.moon, R.hex.key, 0.3), 0.74)),
    cyan, amber, quiet: dim(QUIET.dim + QUIET.dimFar * far), thin: dim(QUIET.thinDim), cyanOff: D(k.slotOff), amberOff: D(k.ledOff), mist: k.towerHaze,
  };
}
/** The most a palette's structLit may stand above its struct, in lightness (CIE L*), and be taken whole (faceLit). */
const FACE_STEP = 40;
/** A colour's lightness, CIE L* (0 black … 100 white). */
const lightness = (col: string) => { const q = lin(col), y = 0.2126 * q[0] + 0.7152 * q[1] + 0.0722 * q[2]; return y > 0.008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y; };
/** The colour a structure's faces and trims turn toward in the light: the palette's structLit, held to FACE_STEP of
 * lightness above its struct. In most palettes structLit is a lit face's tone, a step above the body (22 to 35 L*),
 * and is taken as it is. Where it is the ivory of a lit edge over a near-black body (the archive hall: 74 L* above),
 * a face going half way to it is a pale grey slab, the brightest large shape beside a character: there it is taken
 * part of the way, so the body keeps the palette's dark tone and only its lit trims (steelLit, moon) go pale. */
function faceLit(struct: string, structLit: string) {
  const d = lightness(structLit) - lightness(struct);
  return d > FACE_STEP ? mixs(struct, structLit, FACE_STEP / d) : structLit;
}
/** A light's dim tone where the rig has none of its own (the amber's): the light's colour at about half its light
 * and deeper in hue (each channel's share of the strongest, raised to a power), as the rig's dim cyan is to its
 * cyan. A dim amber so stays an amber, a deep orange one (mixed toward the unlit unit's brown it is a khaki). */
function deepLight(col: string) {
  const q = lin(col), m = Math.max(1e-3, q[0], q[1], q[2]), ch = (x: number) => (x / m) ** 1.8 * m * 0.5;
  return hex([ch(q[0]), ch(q[1]), ch(q[2])]);
}
type Tones = ReturnType<typeof tonesOf>;

/** How a round form turns to the light across its width (u: 0 at the edge away from the light, 1 at the edge toward
 * it): a core shadow down the far side, a soft turn into the body, a broad lit zone peaking past the middle, easing
 * off at the lit edge. 0 shade … 0.42 body … 1 lit. */
const TURN: [number, number][] = [[0, 0], [0.13, 0], [0.3, 0.42], [0.5, 0.58], [0.64, 1], [0.8, 1], [0.93, 0.72], [1, 0.5]];
function turnAt(u: number) {
  u = clamp(u);
  for (let i = 1; i < TURN.length; i++) { const [u0, v0] = TURN[i - 1]!, [u1, v1] = TURN[i]!; if (u <= u1) return lerp(v0, v1, (u - u0) / (u1 - u0)); }
  return 0.5;
}
/** A body tone at turn v: shade → body → lit. */
const turned = (T: Tones, v: number) => (v < 0.42 ? mixs(T.shade, T.body, v / 0.42) : mixs(T.body, T.lit, (v - 0.42) / 0.58));
/** A steel tone at turn v. */
const steelAt = (T: Tones, v: number) => (v < 0.6 ? mixs(T.steelSh, T.steel, v / 0.6) : mixs(T.steel, T.steelLit, (v - 0.6) / 0.4 * 0.6));

/** A lit mark: a rounded bar in its colour inside a halo about as wide as itself, painted (a baked light gets no
 * bloom: the halo is what makes it a light and not a paint mark). */
function litMark(c: C2, x: number, y: number, w: number, h: number, col: string, a = 1, halo = 1) {
  if (!(w > 0 && h > 0)) return; // (a mark with no size: nothing to paint, and a rounded box takes no negative radius)
  const r = Math.min(h, w) * .23, g = Math.min(h, w, 4) * halo;
  // The little rectangles in the racks are the bulk of the marks. Keep the
  // rounded falloff on larger lamps and beacons with a free halo.
  if (r < 1.04 && halo <= 1) {
    const alpha = c.globalAlpha;
    c.fillStyle = col;
    if (g > .82) { c.globalAlpha = alpha * .18 * a; c.fillRect(x - g, y - g, w + 2 * g, h + 2 * g); }
    c.globalAlpha = alpha * a;
    c.fillRect(x, y, w, h);
    c.globalAlpha = alpha;
    return;
  }
  if (g > 0.4) {
    c.fillStyle = css(col, 0.1 * a); c.fill(rr(x - g, y - g, w + g * 2, h + g * 2, r + g));
    c.fillStyle = css(col, 0.22 * a); c.fill(rr(x - g * 0.4, y - g * 0.4, w + g * 0.8, h + g * 0.8, r + g * 0.4));
  }
  c.fillStyle = a === 1 ? col : css(col, a); c.fill(rr(x, y, w, h, r));
}
/** How a tower's lights share the eye: QUIET.bright of its cabinets' bars and dots are the bright ones near
 * (QUIET.brightFar of them at `far` 1), as lit as a light can be painted, inside their halo; the rest are quiet, the
 * light's colour sunk QUIET.dim of the way to its dim tone (QUIET.dimFar more of it at `far` 1) inside a third of the
 * halo. A face of racks at work so reads as a few lights and many small ones behind them, and a tower beside a
 * character does not outshine it; with distance the bright ones thin, so a far tower is the quieter of two. */
const QUIET = { bright: 0.42, brightFar: 0.16, dim: 0.48, dimFar: 0.24, thinBright: 0.5, thinDim: 0.3 } as const;
/** One of a tower's lights (litMark), bright or quiet by its draw `u` (0..1). `thin`: the strokes of a drum of many
 * narrow columns (a far skyline's thin tower), a px or two each with no halo: half of them are bright at any `far`
 * (QUIET.thinBright) and the rest sink QUIET.thinDim of the way, or so small a light would not carry at all. */
function quietMark(c: C2, T: Tones, u: number, far: number, x: number, y: number, w: number, h: number, col: string, a = 1, halo = 1, thin = false) {
  if (u < (thin ? QUIET.thinBright : lerp(QUIET.bright, QUIET.brightFar, far))) litMark(c, x, y, w, h, col, a, halo);
  else litMark(c, x, y, w, h, (thin ? T.thin : T.quiet)[col === T.amber ? 'warm' : 'cool'], a, halo * 0.34);
}
/** The band between two front half-rings of an ellipse (rx, ry), th apart: a round slab's fascia, a shadow under it. */
function ringBand(cx: number, y: number, rx: number, ry: number, th: number) {
  const p = new Path2D();
  p.moveTo(cx + rx, y); p.ellipse(cx, y, rx, ry, 0, 0, Math.PI); p.lineTo(cx - rx, y + th); p.ellipse(cx, y + th, rx, ry, 0, Math.PI, 0, true); p.closePath();
  return p;
}

type Mark = [number, number, number, number, string];
/** Adds a cabinet's lights to what its painter returns. `dyAt`: how far below where it was painted a light at x
 * shows (a drum's rows follow its ring). `off`: its unlit units (the list is there, empty, for a painter whose every
 * unit is lit). `la`: how much of their light the cabinet's lights were painted with (a foot in mist dims them): one
 * the mist has all but put out is not listed, lit or unlit, so what a scene draws over the lights it is told of
 * always lands on one that shows. A mark with no size (a cabinet too narrow for its strokes) is not listed either. */
function noteLights(data: CylData, T: Tones, marks: Mark[], dots: Mark[], dyAt: (x: number) => number = () => 0, off?: Mark[], la = 1) {
  data.tone ??= { cool: T.cyan, warm: T.amber };
  if (off) data.unlit ??= [];
  if (la < 0.3) return;
  const a = la < 1 ? { a: la } : null;
  for (const [x, y, w, h, col] of [...marks, ...dots]) if (w > 0 && h > 0) data.lights.push({ x, y: y + dyAt(x + w / 2), w, h, warm: col === T.amber, ...a });
  if (off) for (const [x, y, w, h, col] of off) if (w > 0 && h > 0) data.unlit!.push({ x, y: y + dyAt(x + w / 2), w, h, warm: col === T.amber, ...a });
}
/** What one cabinet is painted from: its box; `w0`, its width before any foreshortening (it sizes the cabinet's parts,
 * so one turned away round a drum keeps its neighbours' proportions); `lod`, how much of it is drawn (0 strokes on a
 * dark strip, 1 a framed recess with a stroke a unit, 2 unit plates with their marks); whether it is a fan housing;
 * its frame's and its unit plates' colours; the turn where it stands (0 shade … 1 lit); the share of units lit and
 * the amber share of their lights; `head`, how likely its header bar is lit (default from `dens`). */
interface Cab { x: number; y: number; w: number; h: number; w0: number; lod: number; fan: boolean; frame: string; plate: string; v: number; dens: number; warm: number; head?: number }
/** One rack cabinet: a frame a step lighter than what it stands in round a near-black recess, a cyan header bar and
 * unit plates carrying bars, dots and blocks of light; or a fan housing (a dark round well, swept blades, a pale
 * ring, a hub with a small light, louvres under it). Paints the dark parts and returns the lights (bars and dots),
 * which the caller paints last, over whatever shading it lays on the cabinet, and `off`, where the bars of its unlit
 * units would be (nothing is painted there: a scene can light them). `q`: the cabinet's own random stream. */
function paintCabinet(c: C2, T: Tones, q: () => number, s: Cab): { marks: Mark[]; dots: Mark[]; off: Mark[] } {
  const xa = s.x, yT = s.y, bw = s.w, cabH = s.h, bw0 = s.w0, lod = s.lod, isFan = s.fan, frame = s.frame, plate = s.plate, v = s.v, dens = s.dens, warm = s.warm;
  const k = bw / bw0, xc = xa + bw / 2, marks: Mark[] = [], dots: Mark[] = [], off: Mark[] = [];
  const fr = clamp(bw0 * 0.07, 1.2, 3.5), frx = Math.max(1, fr * k), iw = bw - 2 * frx, rad = Math.min(4, bw0 * 0.1) * Math.min(1, k + 0.3);
  // a light's colour: amber by `warm` for the small ones (dots, LEDs); a bar (a mark a fifth of the bay wide or
  // more) is cyan light, amber at most three times in ten (the references' racks: cyan bars, amber LEDs)
  const col = (len = 0) => (q() < (len > 0.19 ? Math.min(warm, 0.3) : warm) ? T.amber : T.cyan);
  if (lod === 0) { // very small: a dark strip and its strokes, uneven in their rows, lengths and ends (never a ruled grid)
    c.fillStyle = css(T.deep, 0.5); c.fillRect(xa, yT, bw, cabH);
    for (let y = yT + 1.5 + q() * 2.5; y < yT + cabH - 3; y += 4.5 + q() * 3.5) if (q() < dens + 0.15) {
      const len = 0.4 + 0.45 * q(), sh = q() < 0.3 ? 3 : 2;
      marks.push([xa + bw * (q() < 0.7 ? 0.12 : 0.88 - len), y, bw * len, sh, col(len)]);
    }
  } else {
    c.fillStyle = lod < 2 ? frame : lgrad(c, xa, yT, xa + bw, yT + cabH * .21,
      [[0, mixs(frame, T.steel, .23)], [.18, frame], [.91, mixs(frame, T.deep, .26)], [1, frame]]);
    c.fill(rr(xa, yT, bw, cabH, rad));
    if (lod === 2 && bw > 24 && cabH > 42) {
      const edge = xa + (v > .5 ? 0 : bw - frx);
      c.fillStyle = css(T.steelLit, .35 * v);
      c.fill(rr(edge, yT + fr * 2, frx * .63, cabH * .38, .82));
    }
    if (lod === 2 && iw > 20) {
      c.strokeStyle = css(T.deep, .77);
      c.lineWidth = 1.6;
      c.stroke(rr(xa, yT, bw, cabH, rad));
      if (isFan && iw > 37) {
        c.fillStyle = css(T.deep, .85);
        for (const x of [xa + frx, xa + bw - frx])
          for (const y of [yT + fr, yT + cabH - fr - 3]) c.fill(ell(x, y, 2.35 * k, 2.35));
      }
    }
    c.fillStyle = css(T.steelLit, 0.1 + 0.22 * v); c.fillRect(xa + rad, yT, bw - 2 * rad, 1);
    if (isFan) {
      // a fan housing: a dark round well in the plate, swept blades, a pale ring, a hub with a small light
      const Rf = Math.min((cabH - 2 * fr) / 2, (bw0 - 2 * fr) / 2) * 0.94, rx = Rf * k, yc = yT + fr + Rf + 1;
      c.fillStyle = T.fan; c.fill(ell(xc, yc, rx, Rf));
      if (lod === 2 && rx >= 5) {
        c.save(); c.translate(xc, yc); c.scale(rx, Rf);
        c.fillStyle = rgrad(c, 0, 0, 1, [[0, T.fan], [.32, frame], [.79, mixs(frame, T.steel, .19)], [1, T.fan]]);
        const ph = q() * TAU;
        for (let b = 0; b < 9; b++) {
          const a = ph + (b / 9) * TAU, pt = (rad2: number, da: number): Pt => [Math.cos(a + da) * rad2, Math.sin(a + da) * rad2];
          const p0 = pt(.24,0), p1 = pt(.88,.34), p3 = pt(.24,.46), m1 = pt(.6,.02), m2 = pt(.6,.42);
          c.beginPath(); c.moveTo(p0[0], p0[1]); c.quadraticCurveTo(m1[0], m1[1], p1[0], p1[1]); c.arc(0, 0, 0.88, a + 0.34, a + 0.72); c.quadraticCurveTo(m2[0], m2[1], p3[0], p3[1]); c.closePath(); c.fill();
        }
        c.restore();
      }
      c.strokeStyle = css(steelAt(T, v), 0.55 + 0.4 * v); c.lineWidth = clamp(Rf * 0.07, 1, 2); c.beginPath(); c.ellipse(xc, yc, rx, Rf, 0, 0, TAU); c.stroke();
      if (lod === 2 && rx > 9) {
        c.lineWidth = 1.3; c.strokeStyle = css(T.deep, .87);
        c.stroke(ell(xc, yc, rx * .66, Rf * .66));
        c.stroke(ell(xc, yc, rx * .42, Rf * .42));
        if (rx > 17) {
          c.stroke(ell(xc, yc, rx * .77, Rf * .77));
          c.stroke(ell(xc, yc, rx * .56, Rf * .56));
          c.strokeStyle = css(T.steelLit, .29);
          c.beginPath(); c.ellipse(xc, yc, rx * .955, Rf * .955, 0, -.28, 1.94); c.stroke();
        }
      }
      c.fillStyle = steelAt(T, Math.max(0.35, v)); c.fill(ell(xc, yc, rx * 0.22, Rf * 0.22));
      const hub = Math.max(1.2, Rf * 0.07); dots.push([xc - hub * k, yc - hub, hub * 2 * k, hub * 2, T.amber]);
      // under the fan, what room is left: louvres (thin dark slots)
      const ly = yc + Rf + fr, lh = yT + cabH - fr - ly;
      if (lod === 2 && lh >= 6 && iw >= 8) { const ns = Math.max(3, Math.round(iw / 6)); c.fillStyle = css(T.deep, 0.85); for (let s = 0; s < ns; s++) c.fill(rr(xa + frx + (iw * (s + 0.25)) / ns, ly, (iw * 0.5) / ns, lh, 1)); }
      // two small lamps in the housing's top corners
      if (lod === 2) { const d = clamp(bw0 * 0.045, 1.5, 2.6); if (q() < 0.6) dots.push([xa + frx + 0.5, yT + fr, d * k, d, T.amber]); if (q() < 0.4) dots.push([xa + frx + iw - 0.5 - d * k, yT + fr, d * k, d, T.cyan]); }
    } else {
      c.fillStyle = css(mixs(T.deep, plate, .4), .95);
      c.fill(rr(xa + frx, yT + fr, iw, cabH - 2 * fr, Math.max(1, rad - 1)));
      if (lod === 2 && iw > 20) {
        c.fillStyle = css(T.deep, .74);
        for (let i = 0; i < 4; i++) c.fillRect(xa + frx + iw * (.73 + i * .052), yT + fr, iw * .021, cabH - fr * 2);
      }
      // the header bar, then the unit rows
      const hh = lod === 2 ? clamp(bw0 * 0.085, 3, 6) : clamp(bw0 * 0.08, 2, 3.2), hy = yT + fr + (lod === 2 ? 2.5 : 1.5), px = xa + frx + iw * 0.1, pw = iw * 0.8;
      // A status bank on bigger cabinets. Reuse the header draw so adding
      // divisions leaves the units below unchanged.
      const head = q();
      if (head < (s.head ?? 0.4 + 0.55 * dens)) {
        if (lod === 2 && iw > 28 && head < .56) {
          const n = head < .23 ? 5 : 2, lead = n === 5 ? .38 : .07, d = pw * .46 / n;
          for (let j = 0; j < n; j++) marks.push([px + lead * pw + j * d, hy, d * .87, hh, T.cyan]);
          for (let j = 0; j < 3; j++) dots.push([px + (n === 5 ? .01 : .71) * pw + j * pw * .094, hy + hh * .18, .058 * pw, hh * .62, j && warm > 0 ? T.amber : T.cyan]);
        } else marks.push([px, hy, pw, hh, T.cyan]);
      } else { c.fillStyle = T.cyanOff; c.fill(rr(px, hy, pw, hh, hh * 0.4)); }
      const top = hy + hh + (lod === 2 ? 3 : 2.2), room2 = yT + cabH - fr - top, up0 = lod === 2 ? clamp(bw0 * .182, 6.7, 11) : clamp(bw0 * 0.165, 4.2, 7);
      const nu = Math.max(0, Math.floor((room2 + 1) / up0)), up = nu > 0 ? room2 / nu : 0;
      // (the units' margin inside the recess: a cabinet turned nearly edge-on round a drum, a few px wide, gives the
      // margin up before its strokes run out of width: they keep 1.5 px, or all the recess has)
      const mg = Math.min(Math.max(1, k * 1.5), Math.max(0, (iw - 1.5) / 2));
      for (let u = 0; u < nu; u++) {
        const yU = top + u * up, x0 = xa + frx + mg, w0 = iw - 2 * mg, at = (fx: number) => x0 + w0 * fx;
        const on = q() < dens;
        if (lod === 1) { // a single stroke, or two short ones
          const sh2 = clamp(up * 0.4, 1.7, 3), sy = yU + (up - 1 - sh2) / 2, two = q() < 0.45, len = 0.32 + 0.5 * q(), lead = q() < 0.75 ? 0.06 : 0.94 - len;
          if (!on) { off.push([at(lead), sy, w0 * len, sh2, u % 4 === 1 ? T.amber : T.cyan]); continue; }
          if (two) { marks.push([at(0.06), sy, w0 * 0.26, sh2, col(0.26)]); const l2 = 0.2 + 0.3 * q(); marks.push([at(0.42), sy, w0 * l2, sh2, col(l2)]); }
          else marks.push([at(lead), sy, w0 * len, sh2, col(len)]);
          continue;
        }
        const ph2 = up - 1.5, mh = clamp(ph2 * .46, 2, 4.6), my = yU + (ph2 - mh) / 2, dw = Math.max(1.4, mh * k);
        c.fillStyle = plate; c.fillRect(x0, yU, w0, ph2);
        if (w0 >= 22) {
          c.fillStyle = css(T.steel, .31);
          c.fillRect(x0 + 1, yU, w0 - 2, .83);
          c.fillStyle = css(T.deep, .71);
          c.fillRect(at(.81), yU, 1.3 * k, ph2);
          for (let d = 0; d < 5; d++) c.fillRect(at(.52 + d * .05), yU + .8, .018 * w0, ph2 - 1.1);
        }
        const kind = q(), stat = q() < 0.7;
        // the status light in the plate's end cell (cyan; unlit on a unit that is off)
        if (stat) { if (on) dots.push([at(0.9) - dw / 2, my, dw, mh, col()]); else { c.fillStyle = T.cyanOff; c.fill(rr(at(0.9) - dw / 2, my, dw, mh, mh * 0.4)); } }
        if (!on) { if (q() < 0.5) { c.fillStyle = T.amberOff; c.fill(rr(at(0.08), my, dw, mh, mh * 0.4)); } off.push([at(0.07 + 0.14 * (u % 2)), my, w0 * [0.42, 0.3, 0.52][u % 3]!, mh, u % 4 === 1 ? T.amber : T.cyan]); continue; }
        if (kind < 0.36) { // a long bar
          const len = 0.34 + 0.3 * q(), ax = at(q() < 0.7 ? 0.07 : 0.78 - len), hue = col(1);
          if (w0 > 32 && kind < .16) {
            for (let j = 0; j < 3; j++) marks.push([ax + w0 * len / 3 * j, my - .15 * mh, w0 * len * .284, 1.3 * mh, hue]);
          } else marks.push([ax, my, w0 * len, mh, hue]);
        } else if (kind < 0.7) { // a row of dots
          const n = 2 + Math.floor(q() * 3); for (let d = 0; d < n; d++) dots.push([at(0.08 + d * 0.15), my, dw, mh, col()]);
          if (q() < 0.4) marks.push([at(0.08 + n * 0.15 + 0.03), my, w0 * 0.16, mh, col()]);
        } else if (kind < 0.86) { // a block and a dot or two
          const bc = col(0.2), bh2 = Math.min(ph2 - 1.2, mh * 1.7); marks.push([at(0.07), yU + (ph2 - bh2) / 2, w0 * 0.24, bh2, bc]);
          for (let d = 0; d < 1 + Math.floor(q() * 2); d++) dots.push([at(0.36 + d * 0.15), my, dw, mh, col()]);
        } else { // two short bars
          marks.push([at(0.07), my, w0 * 0.24, mh, col(0.24)]); marks.push([at(0.4), my, w0 * (0.16 + 0.2 * q()), mh, col(0.24)]);
        }
      }
    }
  }
  return { marks, dots, off };
}

// ------------------------------------------------------------------------------------------------------------
// Architecture
// ------------------------------------------------------------------------------------------------------------
export interface CylOpts {
  /** The left edge, the roof, the width and the foot. */
  x: number; top: number; w: number; bottom: number;
  /** 0 crisp … 1 the farthest: the darks lift toward the air, the lights dim a little toward the far-tower blue and
   * thin (some cabinets of every tier go quiet, the rest lose a little), the detail thins */
  far?: number;
  /** the lit side: 'right' (default: the references' light from the upper right) or 'left' */
  lit?: 'left' | 'right';
  /** columns of rack bays round the drum (0 none), the amber share of their unit lights 0..1, the share of units lit 0..1 */
  slits?: number; warm?: number; density?: number;
  /** Rows between fans along the service bay (2 by default, 0 for racks only). */
  fanStep?: number;
  /** horizontal tier seams (y list) where the tower steps in by `step` px each */
  tiers?: number[]; step?: number;
  /** the cap, standing on the roof at `top`: 'dome' (a ribbed dome with a mast), 'flat' (default: a railed terrace
   * with masts) or 'none' (a plain lid) */
  cap?: 'dome' | 'flat' | 'none';
  /** how far the cap rises above `top`, masts and their lights included (px). Default, for a dome: 0.32 of the top
   * tier's width; for a terrace: its masts, about a quarter of that width. A bake paints in 0..w × 0..h, so when
   * `top` is positive the default is no more than `top`: a tower baked with little room over it gets a lower cap (a
   * dome gives up its mast, then flattens to a lid; a terrace's masts shorten) and never one cut off by its canvas.
   * At `top` ≤ 0 a dome takes its full height (the painter was given a moved origin) and a terrace gets no masts (a
   * flat roof needs no room over it, so none is assumed). Give `capH` to set it yourself. */
  capH?: number;
  /** a far tower's foot stands in mist: its lowest quarter fades into the rig's pale mist (R.c.towerHaze), by `far`,
   * and its lights dim there (a tower rising out of cloud or a valley). Default false: it meets what it stands on. */
  mist?: boolean;
  seed?: number;
}
/** Where a tower's bays are and where the lights in them are (art px, the painter's own coordinates; a light's box
 * ignores the slight slant its row has round a drum): a scene can light a bay, turn a fan live, or make a few of the
 * lights blink by drawing over them. `warm`: an amber light (else cyan). `a`: how much of its light the mist at a far
 * tower's foot leaves a bay and what is in it (`mist`; absent: all of it), for what a scene draws there to take too;
 * a bay the mist has all but put out is not listed at all. An art baked from a painter that returns this is noted by
 * the Stage as it is drawn (Stage.lit), so light that lands on it finds its bays. */
export interface CylData {
  bays: { x: number; y: number; w: number; h: number; kind: 'rack' | 'fan'; a?: number }[]; lights: { x: number; y: number; w: number; h: number; warm: boolean; a?: number }[];
  /** where the bars of the unlit units would be (nothing is painted there): what comes on when the tower wakes
   * (props.ts's drawWindowGlow lights some of them, in place) */
  unlit?: { x: number; y: number; w: number; h: number; warm: boolean; a?: number }[];
  /** the colours the painter lit its lights with (cyan and amber as they are at its `far`), so a light a scene adds
   * is one of the tower's own */
  tone?: { cool: string; warm: string };
}
/**
 * A round tower of server racks, seen front-on from a little above (references 05 and 03): drums in tiers, each
 * turning to the light in three values (a core shadow, the body, a broad lit zone), with columns of cabinets between
 * pale steel pilasters, all foreshortened round the curve and stepping along it. A cabinet is a frame a step lighter
 * than the drum round a near-black recess, with a cyan header bar and unit plates carrying bars, dots and blocks of
 * light, a few of them bright and the rest a step under (QUIET); one column a tier carries fans, one pilaster a run
 * of cyan slits, all bright. Each tier ends in a slab with a lit top
 * edge, a moonlit face on the light's side and a rail; the cap carries masts with tip lights. Far off the units thin
 * to single strokes and the bays stay as many.
 */
export function paintCylinder(c: C2, R: Rig, o: CylOpts): CylData {
  const far = clamp(o.far ?? 0), seed = o.seed ?? 7, right = (o.lit ?? 'right') === 'right', sg = right ? 1 : -1;
  const T = tonesOf(R, far), rim = mixs(T.moon, T.amber, .44);
  const cols = Math.max(0, Math.round(o.slits ?? 0)), warm = o.warm ?? 0.7, dens = o.density ?? 0.5;
  const fanStep = Math.max(0, Math.round(o.fanStep ?? 2));
  const ys = [o.top, ...(o.tiers ?? []), o.bottom].sort((a, b) => a - b), nT = ys.length - 1, step = o.step ?? o.w * 0.08;
  const H = o.bottom - o.top, cap = o.cap ?? 'flat', data: CylData = { bays: [], lights: [] };
  const lights: (() => void)[] = [], fronts: (() => void)[] = [], sil = new Path2D();
  const rnd = mulberry32(seed);
  // with `mist`, the foot of a far tower stands in mist: the lights there dim with it
  const mist = o.mist ? far : 0, mistAt = (y: number) => mist * clamp((y - (o.bottom - H * 0.24)) / (H * 0.24));
  // the cap's height above `top`, from the options alone (the same tower in any canvas): 0.32 of the top tier's width
  // for a dome, a terrace's masts; under `top` itself when that is positive (a bake's canvas ends at y = 0), and no
  // masts on a terrace whose `top` leaves it no room. The roof stays at `top`. A dome shares that height with its
  // mast (`mast`: the pole and the `tip` px its light's halo takes): the dome keeps a lid's height (0.16 of its
  // width) before the mast gets any, and is never taller than 0.32 of its width.
  const wt = o.w - (nT - 1) * step * 2, ryT = wt * 0.05, tip = 5;
  const capNat = cap === 'dome' ? wt * 0.32 : cap === 'flat' ? ryT * 0.2 + (wt < 40 ? 0 : clamp(wt * 0.24, 14, H * 0.1) + tip) : 0;
  const capH = cap === 'none' ? 0 : Math.max(0, o.capH ?? (o.top > 0 ? Math.min(capNat, o.top) : cap === 'dome' ? capNat : 0));
  let mast = cap === 'dome' ? capH - Math.min(capH, Math.max(wt * 0.16, Math.min(capH * 0.72, wt * 0.32))) : capH - ryT * 0.2;
  if (mast < 10 || wt < 40) mast = 0;
  const domeH = cap === 'dome' ? Math.min(capH - mast, wt * 0.32) : 0;

  c.save();
  c.lineCap = 'butt'; c.lineJoin = 'round';
  for (let i = nT - 1; i >= 0; i--) {
    const y0 = ys[i]!, y1 = ys[i + 1]!, inset = (nT - 1 - i) * step, x = o.x + inset, w = o.w - inset * 2;
    if (w < 8 || y1 - y0 < 4) continue;
    const cx = x + w / 2, ry = w * 0.05, last = i === nT - 1;
    const uAt = (px: number) => (right ? (px - x) / w : (x + w - px) / w), vAt = (px: number) => turnAt(uAt(px));
    const wall = (px: number) => turned(T, vAt(px));
    // the drum: its base is a front half-ring (the lowest tier's is the box's bottom), its face turns to the light
    const body = new Path2D();
    body.moveTo(x, y0); body.lineTo(x + w, y0); body.lineTo(x + w, y1);
    if (last) body.lineTo(x, y1); else body.ellipse(cx, y1, w / 2, ry, 0, 0, Math.PI);
    body.closePath(); sil.addPath(body);
    c.fillStyle = lgrad(c, right ? x : x + w, 0, right ? x + w : x, 0, TURN.map(([u, v]) => [u, turned(T, v)] as [number, string]));
    c.fill(body);

    // the slab this tier ends in, and where its cabinets go: rows between ring lines (a ring at height y is the front
    // half of an ellipse: its centre sits ry lower than its ends)
    // (the slab overhangs the drum by 3 px a side and rises a little under ry over the drum's top: with its edge
    // line, 4 px past the tower's `w` and ry above the tier's top, the room a tower's lip takes)
    const edge = clamp(w * 0.01, 1.4, 2.4), f = clamp(w * 0.06, 5, 20), over = 3, rxS = w / 2 + over, ryS = Math.max(1.5, ry - edge / 2);
    const th = 1.35, unit = cols > 0 ? (2 * th) / (cols + (cols + 1) * 0.4) : 0, pil = unit * 0.4;
    // A wide service chase beside every second column. Borrow from the gap across
    // the bay so the pitch and number of bays stay the same on every tier.
    const bias = cols >= 2 && far < .5 && unit * w > 43 ? ((seed + i) & 1 ? .62 : -.62) * pil : 0;
    const pier = (p: number) => -th + p * (unit + pil) + (p & 1 ? bias : 0);
    const xOf = (a: number) => cx + (w / 2) * Math.sin(a), bw0 = cols > 0 ? xOf(unit / 2) - xOf(-unit / 2) : 0;
    const lod = cols === 0 || bw0 < 10 ? 0 : far < 0.4 && bw0 >= 24 ? 2 : 1;
    const yA = y0 + f + clamp(w * 0.02, 3, 6), yB = last ? y1 - ry - Math.max(6, w * 0.03) : y1 - clamp(w * 0.02, 3, 6);
    // (a drum of many narrow columns, under 10 px each, still has cabinets tall enough to draw: strips with their
    // strokes, never a blank face)
    const gap = clamp(bw0 * 0.09, 2, 6), want = lod === 2 ? bw0 * 1.2 : lod === 1 ? bw0 * 1.3 : Math.max(bw0 * 1.3, 10);
    const rows = cols > 0 ? Math.max(1, Math.round((yB - yA + gap) / (want + gap))) : 0, cabH = rows > 0 ? (yB - yA - (rows - 1) * gap) / rows : 0;

    c.save(); c.clip(body);
    // pilasters between the columns: steel, a step lighter than the drum, a lit edge toward the light, a dark joint
    if (lod > 0) for (let p = 0; p <= cols; p++) {
      const a0 = pier(p), xa = xOf(a0), xb = xOf(pier(p + 1) - unit), xm = (xa + xb) / 2, v = vAt(xm);
      c.fillStyle = mixs(wall(xm), steelAt(T, v), 0.17 + 0.18 * v); c.fillRect(xa, y0, xb - xa, y1 - y0 + ry);
      const e = Math.min(1.6, (xb - xa) * 0.3);
      c.fillStyle = css(T.steelLit, 0.12 + 0.4 * v); c.fillRect(right ? xb - e : xa, y0, e, y1 - y0 + ry);
      c.fillStyle = css(T.deep, 0.4); c.fillRect(right ? xa : xb - 1, y0, 1, y1 - y0 + ry);
      if (xb - xa >= 15 && rows > 0 && cabH >= 22) {
        const span = xb - xa, hi = right ? xb : xa;
        const rib = span * .23, offset = ry * Math.cos(a0);
        c.fillStyle = css(T.deep, .37);
        c.fillRect(right ? xa + 1 : xb - 1 - rib, y0, rib, y1 - y0 + ry);
        for (let r = (p + i) & 1; r < rows; r += 2) {
          const y = yA + (cabH + gap) * r + offset + 3;
          c.fillStyle = css(T.steelLit, .065 + v * .103);
          c.fillRect(hi - sg * .097 * span, y, -sg * .201 * span, cabH - 6);
          c.fillStyle = css(T.deep, .79);
          const x = hi - sg * .158 * span;
          for (let j = 0; j < 4; j++) c.fillRect(x, y + 3 + j * 3, -sg * span * .29, 1.36);
          c.fillRect(x, y + cabH - 16, -sg * 2, 4);
          c.fillStyle = css(T.steelLit, .49);
          c.fillRect(x, y + cabH - 16, -sg * 2, 1.5);
        }
      }
    }
    // ring seams between the rows (or every 64 px on a plain drum): a dark line, a lit line under it
    const seams: number[] = [];
    if (rows > 1 && cabH >= 8) for (let r = 1; r < rows; r++) seams.push(yA + r * (cabH + gap) - gap / 2);
    else if (cols === 0 && w > 40) for (let y = y0 + 46; y < y1 - 20; y += 64) seams.push(y);
    if (far < 0.75) for (const y of seams) {
      c.strokeStyle = css(T.deep, 0.5); c.lineWidth = 1.3; c.beginPath(); c.ellipse(cx, y, w / 2, ry, 0, 0, Math.PI); c.stroke();
      c.strokeStyle = css(T.steelLit, 0.16); c.lineWidth = 1; c.beginPath(); c.ellipse(cx, y + 1.6, w / 2, ry, 0, 0.15, Math.PI - 0.15); c.stroke();
    }
    // the lowest tier's plinth: the foot below the last ring in shadow, darkest where it meets the ground
    if (last) {
      const p = new Path2D(); p.moveTo(x + w, yB + 3); p.ellipse(cx, yB + 3, w / 2, ry, 0, 0, Math.PI); p.lineTo(x, y1); p.lineTo(x + w, y1); p.closePath();
      c.fillStyle = css(T.deep, 0.34); c.fill(p);
      c.fillStyle = lgrad(c, 0, y1 - Math.max(8, w * 0.05), 0, y1, [[0, css(T.deep, 0)], [1, css(T.deep, 0.6)]]); c.fillRect(x, y1 - Math.max(8, w * 0.05), w, Math.max(8, w * 0.05));
    }

    // the cabinets, column by column: each column is drawn sheared along the ring, so its rows step round the curve
    const mech = cols >= 3 && lod > 0 ? 1 + Math.floor(rnd() * (cols - 2)) : -1, mechPh = Math.floor(rnd() * fanStep);
    const slitP = cols >= 2 && lod === 2 ? 1 + Math.floor(rnd() * (cols - 1)) : -1;
    if (cabH >= 8) for (let j = 0; j < cols; j++) {
      const ac = pier(j + 1) - unit / 2, xa = xOf(ac - unit / 2), xb = xOf(ac + unit / 2), bw = xb - xa, xc = (xa + xb) / 2;
      const dy = ry * Math.cos(ac);
      if (bw < 2.5) {
        // (a column too narrow for a cabinet, under 2.5 px: on the farthest level of detail it is a run of short
        // upright slits of light, as a far tower's window columns are, down to a column a px wide; nearer, where the
        // columns beside it are cabinets, it is the drum's bare edge)
        if (lod === 0 && bw >= 1) for (let r = 0; r < rows; r++) {
          const q = mulberry32(seed * 7919 + i * 613 + j * 97 + r * 13 + 5), yT = yA + r * (cabH + gap) + dy, la = 1 - clamp(1.6 * mistAt(yT + cabH / 2));
          const dn = farDens(dens, far, mulberry32(seed * 7919 + i * 613 + j * 97 + r * 13 + 11)()), slits: Mark[] = [], sw = Math.max(1, bw * 0.7);
          for (let y = yT + q() * 3; y < yT + cabH - 4; y += 6 + q() * 5) if (q() < dn * 0.8) slits.push([xc - sw / 2, y, sw, 3 + q() * 2.5, q() < warm ? T.amber : T.cyan]);
          noteLights(data, T, slits, [], undefined, undefined, la);
          if (slits.length) lights.push(() => { const lv = mulberry32(seed * 7919 + i * 613 + j * 97 + r * 13 + 17); for (const [mx, my, mw, mh, col] of slits) quietMark(c, T, lv(), far, mx, my, mw, mh, col, la, 0, true); });
        }
        continue;
      }
      const sh = (ry * (Math.cos(ac + unit / 2) - Math.cos(ac - unit / 2))) / bw, v = vAt(xc);
      const shear = () => c.transform(1, sh, 0, 1, 0, -sh * xc);
      const frame = mixs(wall(xc), steelAt(T, v), lod === 2 ? 0.16 : 0.12), plate = mixs(T.deep, wall(xc), 0.4);
      for (let r = 0; r < rows; r++) {
        const q = mulberry32(seed * 7919 + i * 613 + j * 97 + r * 13 + 5), yT = yA + r * (cabH + gap) + dy, la = 1 - clamp(1.6 * mistAt(yT + cabH / 2));
        const isFan = fanStep > 0 && j === mech && (r + mechPh) % fanStep === 0 && bw >= 9 && cabH >= bw0 * 0.8;
        // (a bay the mist has all but put out is not listed, as its lights are not: noteLights)
        if (la >= 0.3) data.bays.push({ x: xa, y: yT, w: bw, h: cabH, kind: isFan ? 'fan' : 'rack', ...(la < 1 ? { a: la } : null) });
        c.save(); shear();
        // (far off the lights thin and gather: farDens, by a draw of the cabinet's own)
        const dn = farDens(dens, far, mulberry32(seed * 7919 + i * 613 + j * 97 + r * 13 + 11)());
        const { marks, dots, off } = paintCabinet(c, T, q, { x: xa, y: yT, w: bw, h: cabH, w0: bw0, lod, fan: isFan, frame, plate, v, dens: dn, warm, head: (0.4 + 0.55 * dens) * (dens > 0 ? dn / dens : 1) });
        c.restore();
        noteLights(data, T, marks, dots, (x) => sh * (x - xc), off, la);
        if (marks.length || dots.length) lights.push(() => {
          c.save(); shear();
          // What is lit in a cabinet fills its recess with a little of its light.
          if (lod > 0) { const gold = marks.filter((m) => m[4] === T.amber).length * 2 > marks.length; c.fillStyle = css(gold ? T.quiet.warm : T.quiet.cool, 0.1 * la * (1 - 0.5 * far)); c.fillRect(xa + 1, yT + 1, bw - 2, cabH - 2); }
          // (most of a cabinet's lights are quiet ones and a share of them the bright ones: quietMark)
          const lv = mulberry32(seed * 7919 + i * 613 + j * 97 + r * 13 + 17);
          for (const [mx, my, mw, mh, col] of marks) quietMark(c, T, lv(), far, mx, my, mw, mh, col, la, lod === 0 ? 0 : 1, lod === 0);
          for (const [mx, my, mw, mh, col] of dots) quietMark(c, T, lv(), far, mx, my, mw, mh, col, la, 0.8);
          c.restore();
        });
      }
    }
    // a run of cyan slits down one pilaster
    if (slitP > 0 && cabH >= 8) {
      const a0 = pier(slitP), a1 = pier(slitP + 1) - unit, xa = xOf(a0), xb = xOf(a1), pw = xb - xa, sw = clamp(pw * 0.36, 1.6, 5), dh = clamp(w * 0.045, 7, 15), dy = ry * Math.cos((a0 + a1) / 2);
      if (pw >= 4.5) for (let y = yA + dy + 4; y < yB + dy - dh; y += dh * 1.55) {
        const on = rnd() < 0.72, sx = (xa + xb - sw) / 2, la = 1 - clamp(1.6 * mistAt(y));
        c.fillStyle = css(T.deep, 0.7); c.fill(rr(sx - 1, y - 1, sw + 2, dh + 2, 2));
        if (on) lights.push(() => litMark(c, sx, y, sw, dh, T.cyan, la)); else { c.fillStyle = T.cyanOff; c.fill(rr(sx, y, sw, dh, sw * 0.4)); }
      }
    }
    // the core shadow down the side away from the light, over frames and plates alike, and a little off the lit edge
    // (the lights are painted after it: a light in shadow is as bright as one in the light)
    c.fillStyle = lgrad(c, right ? x : x + w, 0, right ? x + w : x, 0, [[0, css(T.deep, 0.46)], [0.1, css(T.deep, 0.34)], [0.3, css(T.deep, 0)], [0.93, css(T.deep, 0)], [1, css(T.deep, 0.2)]]);
    c.fill(body);
    // A sliver of the key down the exposed turn and the edges of bright panels.
    if (far < .48 && lod > 0 && y1 > y0 + f) {
      const dy = (y1 - y0 - f) * .34;
      const lip = clamp(w * .008, 2, 3.6);
      c.fillStyle = lgrad(c, 0, y0 + f, 0, y1, [[0, css(rim, .86)], [.37, css(rim, .46)], [1, css(rim, .08)]]);
      c.fillRect(right ? x + w - lip : x, y0 + f, lip, y1 - y0 - f);
      const u = right ? pier(cols) - unit : pier(1);
      c.fillStyle = css(rim, .64);
      c.fillRect(xOf(u), y0 + f + ry * Math.cos(u), -sg * 1.27, Math.min(42, dy));
    }
    // the slab's shadow on the drum
    c.fillStyle = css(T.deep, 0.5); c.fill(ringBand(cx, y0 + f, w / 2, ry, Math.max(2.5, f * 0.55)));
    c.restore();

    // the slab: its fascia (steel, turning with the drum; the part the moon catches on the light's side), its top
    // face, the lit top edge
    const fascia = ringBand(cx, y0, rxS, ryS, f), topFace = ell(cx, y0, rxS, ryS);
    sil.addPath(fascia); sil.addPath(topFace);
    const gx0 = right ? cx - rxS : cx + rxS, gx1 = right ? cx + rxS : cx - rxS;
    c.fillStyle = lgrad(c, gx0, 0, gx1, 0, TURN.map(([u, v]) => [u, mixs(turned(T, v), steelAt(T, v), 0.55)] as [number, string])); c.fill(fascia);
    if (far < .58 && rxS > 47 && ryS > 4) {
      c.save(); c.clip(fascia);
      const n = Math.ceil(rxS / 11);
      for (let j = 0; j < n; j++) {
        const a = (j + .5) / n * Math.PI;
        const x = cx + rxS * Math.cos(a), y = y0 + ryS * Math.sin(a);
        c.fillStyle = css(T.deep, .49); c.fillRect(x, y, 1.4, ryS * 2);
        if (j % 3) {
          c.fillStyle = css(T.steelLit, .54);
          c.fillRect(x - 3, y + 1, 1, ryS * .86);
        }
      }
      c.restore();
    }
    if (far < 0.9) { c.fillStyle = lgrad(c, gx0, 0, gx1, 0, [[0.7, css(T.moon, 0)], [0.78, css(T.moon, i === 0 ? 0.8 : 0.5)], [0.97, css(T.moon, i === 0 ? 0.8 : 0.5)], [1, css(T.moon, 0.25)]]); c.fill(fascia); }
    c.strokeStyle = css(T.deep, 0.55); c.lineWidth = 1.2; c.beginPath(); c.ellipse(cx, y0 + f, rxS, ryS, 0, 0, Math.PI); c.stroke();
    c.fillStyle = lgrad(c, gx0, 0, gx1, 0, [[0, mixs(T.body, T.steelSh, 0.5)], [0.55, mixs(T.lit, T.steel, 0.45)], [1, mixs(T.lit, T.steel, 0.7)]]); c.fill(topFace);
    c.strokeStyle = lgrad(c, gx0, 0, gx1, 0, [[0, css(T.steelLit, 0.25)], [0.45, css(T.steelLit, 0.6)], [0.75, css(T.steelLit, 1)], [1, css(T.steelLit, 0.7)]]);
    c.lineWidth = edge; c.beginPath(); c.ellipse(cx, y0, rxS, ryS, 0, 0.04, Math.PI - 0.04); c.stroke();
    if (far < .44 && f > 7 && w > 119) {
      // Exhaust slots cut into the brightest facet.
      const px = cx + sg * rxS * .48;
      c.save();
      c.translate(px, y0 + .882 * ryS);
      c.transform(sg, -.054, 0, 1, 0, 0);
      c.fillStyle = css(T.deep, .62);
      c.fillRect(0, .21 * f, .22 * rxS, .55 * f);
      c.fillStyle = css(T.steel, .63);
      for (let j = 1; j < 6; j++) c.fillRect(j * rxS * .035, .23 * f, .014 * rxS, f * .49);
      c.restore();
      c.strokeStyle = css(rim, (i ? .58 : .93) * (1 - far));
      c.lineWidth = edge;
      c.beginPath();
      if (right) c.moveTo(cx + rxS, y0 + f);
      c.ellipse(cx, y0, rxS, ryS, 0, right ? .04 : Math.PI - 1.475, right ? 1.475 : Math.PI - .04);
      if (!right) c.lineTo(cx - rxS, y0 + f);
      c.stroke();
    }
    // a rail on the slab's edge: the far half now (the tier above hides most of it), the near half after that tier
    const hR = clamp(w * 0.04, 5, 11), railed = lod > 0 && w >= 60 && far < 0.8 && (i > 0 ? step >= 5 : cap === 'flat' && capH >= ryS + hR + 1);
    if (railed) {
      const rxR = rxS - 1.5, ryR = ryS * (rxR / rxS), np = Math.max(7, Math.round(w / 15));
      c.strokeStyle = css(T.steelSh, 0.9); c.lineWidth = 1.1; c.beginPath(); c.ellipse(cx, y0 - hR, rxR, ryR, 0, Math.PI, TAU); c.stroke();
      fronts.push(() => {
        for (let p = 0; p <= np; p++) { const a = -Math.PI / 2 + (Math.PI * p) / np, px = cx + rxR * Math.sin(a), py = y0 + ryR * Math.cos(a); c.fillStyle = css(steelAt(T, vAt(px)), 0.9); c.fillRect(px - 0.65, py - hR, 1.3, hR); }
        c.strokeStyle = lgrad(c, gx0, 0, gx1, 0, [[0, css(T.steelSh, 0.95)], [0.6, css(T.steel, 0.95)], [1, css(T.steelLit, 0.95)]]);
        c.lineWidth = 1.7; c.beginPath(); c.ellipse(cx, y0 - hR, rxR, ryR, 0, 0, Math.PI); c.stroke();
        // a few small lamps along it
        for (const a of [-0.9, -0.2, 0.55]) { const px = cx + rxR * Math.sin(a + 0.3 * (rnd() - 0.5)), py = y0 + ryR * Math.cos(a) - hR; lights.push(() => litMark(c, px - 1.1, py - 2.6, 2.2, 2.2, T.amber, 1, 1.2)); }
      });
    }
  }

  // the cap, on the top tier's slab
  { const y0 = ys[0]!, x = o.x + (nT - 1) * step, cx = x + wt / 2, ry = ryT, pole = mast - tip;
    const vAt = (px: number) => turnAt(right ? (px - x) / wt : (x + wt - px) / wt);
    const gx0 = right ? x : x + wt, gx1 = right ? x + wt : x;
    /** A mast: a thin pole with a crossbar, a light at its tip. */
    const mastAt = (mx: number, my: number, h: number) => {
      if (h < 4) return;
      const pw = clamp(wt * 0.017, 1.4, 4.5);
      c.fillStyle = steelAt(T, vAt(mx) * 0.7); c.fillRect(mx - pw / 2, my - h, pw, h);
      c.fillStyle = css(T.steelLit, 0.5); c.fillRect(mx + (right ? pw / 2 - 0.7 : -pw / 2), my - h, 0.7, h);
      if (h > 18) {
        c.fillStyle = T.shade;
        c.fillRect(mx - pw * 1.1, my - h * .29, pw * 2.2, h * .29);
        c.fillRect(mx - pw, my - h * .68, pw * 2, h * .1);
        c.fillStyle = css(rim, .73);
        c.fillRect(mx + sg * pw * .48, my - h, -sg, h * .51);
      }
      lights.push(() => litMark(c, mx - 1.4, my - h - 1.4, 2.8, 2.8, T.amber, 1, 1.3));
    };
    if (cap === 'dome' && wt >= 16 && domeH >= 3) {
      const rx = wt * 0.46, ryb = ry * 0.92, dome = new Path2D();
      dome.moveTo(cx - rx, y0); dome.ellipse(cx, y0, rx, domeH, 0, Math.PI, TAU); dome.ellipse(cx, y0, rx, ryb, 0, 0, Math.PI); dome.closePath();
      sil.addPath(dome);
      const moved = new Path2D(); moved.addPath(dome, new DOMMatrix().translate(sg * rx * 0.3, -domeH * 0.03));
      c.save(); c.clip(dome);
      // the shadow plane (a crescent that follows the dome's far edge), the body turning to the light, and a lit
      // crescent along the edge toward it (the dome less itself moved away from the light: it thins to nothing over
      // the top)
      c.fillStyle = mixs(T.shade, T.steelSh, 0.3); c.fill(dome);
      c.save(); c.clip(moved);
      c.fillStyle = lgrad(c, gx0, 0, gx1, 0, TURN.map(([u, v]) => [u, mixs(turned(T, Math.max(v, 0.3)), steelAt(T, v), 0.3)] as [number, string])); c.fill(dome);
      c.restore();
      const hi = new Path2D(); hi.addPath(dome); hi.addPath(dome, new DOMMatrix().translate(-sg * rx * 0.07, domeH * 0.02));
      c.fillStyle = css(T.moon, 0.5 * (1 - far)); c.fill(hi, 'evenodd');
      // meridian ribs, a band at its foot
      for (const s of [-0.8, -0.4, 0.4, 0.8]) {
        c.strokeStyle = css(T.deep, 0.34); c.lineWidth = 1.2; c.beginPath(); c.ellipse(cx, y0, rx * Math.abs(s), domeH, 0, s < 0 ? Math.PI : Math.PI * 1.5, s < 0 ? Math.PI * 1.5 : TAU); c.stroke();
        c.strokeStyle = css(T.steelLit, 0.18); c.lineWidth = 1; c.beginPath(); c.ellipse(cx + sg * 1.4, y0, rx * Math.abs(s), domeH, 0, s < 0 ? Math.PI : Math.PI * 1.5, s < 0 ? Math.PI * 1.5 : TAU); c.stroke();
      }
      c.strokeStyle = css(T.deep, 0.4); c.lineWidth = Math.max(2, domeH * 0.07); c.beginPath(); c.ellipse(cx, y0 - Math.max(2, domeH * 0.07), rx, ryb, 0, 0, Math.PI); c.stroke();
      c.restore();
      mastAt(cx, y0 - domeH + 1, pole);
      mastAt(cx - sg * rx * 0.5, y0 - domeH * 0.84, pole * 0.5);
      // (a dome with no room for a mast keeps its light: a small lamp on its crown, inside its outline)
      if (pole < 4 && wt >= 40) lights.push(() => litMark(c, cx - 1.3, y0 - domeH + 4, 2.6, 2.6, T.amber, 1, 1));
    } else if (cap === 'flat') {
      // a terrace: a stair housing and masts standing on the roof (the rail is the slab's)
      const bw = wt * 0.2, bh = Math.min(clamp(wt * 0.07, 4, 16), Math.max(0, capH - 2)), bx = cx - sg * wt * 0.16 - bw / 2, by = y0 - ry * 0.1;
      if (bh >= 4 && wt >= 50) {
        c.fillStyle = mixs(T.body, T.steelSh, 0.5); c.fillRect(bx, by - bh, bw, bh);
        c.fillStyle = mixs(T.lit, T.steel, 0.5); c.fillRect(right ? bx + bw * 0.62 : bx, by - bh, bw * 0.38, bh);
        c.fillStyle = css(T.steelLit, 0.8); c.fillRect(bx, by - bh, bw, 1.3);
        if (bh >= 9 && bw >= 23) {
          c.fillStyle = css(T.deep, .65);
          for (let j = 1; j < 5; j++)
            c.fillRect(bx + (right ? 0 : bw * .38) + j * bw * .12, by - bh * .7, .083 * bw, bh * .52);
        }
      }
      mastAt(cx + sg * wt * 0.2, y0 - ry * 0.2, pole);
      mastAt(cx - sg * wt * 0.28, y0 + ry * 0.1, pole * 0.62);
      mastAt(cx + sg * wt * 0.05, y0 - ry * 0.5, pole * 0.4);
    }
  }
  for (const fn of fronts) fn();
  // with `mist`, a far tower's foot fades into the mist; then its lights, over everything
  if (mist > 0.04) { c.save(); c.clip(sil); c.fillStyle = lgrad(c, 0, o.bottom - H * 0.24, 0, o.bottom, [[0, css(T.mist, 0)], [1, css(T.mist, 0.78 * mist)]]); c.fillRect(o.x - 8, o.bottom - H * 0.24, o.w + 16, H * 0.24 + 2); c.restore(); }
  for (const fn of lights) fn();
  c.restore();
  return data;
}

export interface BalconyOpts {
  cx: number; y: number; rx: number; ry: number;
  /** the face's height (px) */
  th: number;
  far?: number;
  /** seen from below (default: the underside shows, the references' rings over our heads) or from above (the top shows) */
  view?: 'below' | 'above';
  /** a lamp row along the face: n lamps (warm, each in its glow), or one warm strip of light round it ('strip') */
  lamps?: number | 'strip';
  /** only the arc from a0 to a1 (radians; 0 right, π/2 front) */
  a0?: number; a1?: number;
  /** a warm line under the lip (light from inside the floor) */
  glowUnder?: boolean;
  /** a railing on the lip (default: on the near balconies without glowUnder, whose lip is a floor's edge) */
  rail?: boolean;
}
/** A curved balcony band (the front half of a ring around a tower): a slab's fascia turning to the light round its
 * curve, a paler lip along its top and its foot, a dark underside or the walking surface, a short rail on capped
 * posts, and its lamps. */
export function paintBalcony(c: C2, R: Rig, o: BalconyOpts) {
  const far = clamp(o.far ?? 0), a0 = o.a0 ?? 0, a1 = o.a1 ?? Math.PI, below = (o.view ?? 'below') === 'below';
  const T = tonesOf(R, far), k = R.c, warm = farTone(R, mixs(k.led, k.lampLight, 0.45), far, true);
  const arc = (rx: number, ry: number, dy: number, from = a0, to = a1) => { const p: Pt[] = []; for (let i = 0; i <= 48; i++) { const a = from + (to - from) * (i / 48); p.push([o.cx + Math.cos(a) * rx, o.y + dy + Math.sin(a) * ry]); } return p; };
  const band = (a: Pt[], b: Pt[]) => { const p = new Path2D(); p.moveTo(a[0]![0], a[0]![1]); for (const q of a) p.lineTo(q[0], q[1]); for (let i = b.length - 1; i >= 0; i--) p.lineTo(b[i]![0], b[i]![1]); p.closePath(); return p; };
  const line = (pts: Pt[]) => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); };
  const top = arc(o.rx, o.ry, 0), bot = arc(o.rx, o.ry, o.th), face = band(top, bot);
  // across the ring the slab turns to the light as a round form does (the light from the right)
  const X0 = o.cx - o.rx, X1 = o.cx + o.rx, vAt = (x: number) => turnAt((x - X0) / (X1 - X0));
  const across = (f: (v: number) => string) => lgrad(c, X0, 0, X1, 0, TURN.map(([u, v]) => [u, f(v)] as [number, string]));
  const lip = clamp(o.th * 0.12, 2.5, 5), lights: (() => void)[] = [];
  c.save();
  c.lineCap = 'butt'; c.lineJoin = 'round';
  if (!below) { // the walking surface: a lighter band above the face, its inner edge in the wall's shadow
    const inner = arc(o.rx * 0.86, o.ry * 0.8, -o.ry * 0.12), surf = band(top, inner);
    c.fillStyle = across((v) => mixs(turned(T, 0.3 + 0.7 * v), steelAt(T, v), 0.4)); c.fill(surf);
    c.save(); c.clip(surf); c.strokeStyle = css(T.deep, 0.4); c.lineWidth = Math.max(3, o.ry * 0.22); line(inner); c.restore();
  } else { // the underside: dark, a little lighter toward the lit side
    const und = arc(o.rx * 0.9, o.ry * 0.7, o.th + o.ry * 0.12), soffit = band(bot, und);
    c.fillStyle = across((v) => mixs(T.deep, turned(T, v), 0.34)); c.fill(soffit);
    if (o.glowUnder) { c.save(); c.clip(soffit); c.strokeStyle = css(warm, 0.3); c.lineWidth = Math.max(4, o.ry * 0.3); line(bot); c.restore(); }
  }
  // the fascia: a step lighter than a drum, steel in it
  c.fillStyle = across((v) => mixs(turned(T, 0.15 + 0.85 * v), steelAt(T, v), 0.24)); c.fill(face);
  c.save(); c.clip(face);
  // the top lip's shadow on it, panel joints (a dark line, a lit one beside it), the paler lower lip
  c.strokeStyle = css(T.deep, 0.34); c.lineWidth = Math.max(2, o.th * 0.1); line(arc(o.rx, o.ry, lip + Math.max(2, o.th * 0.1) / 2));
  if (far < 0.75) for (let i = 1; i < 14; i++) {
    const a = a0 + (a1 - a0) * (i / 14), px = o.cx + Math.cos(a) * o.rx, py = o.y + Math.sin(a) * o.ry;
    c.fillStyle = css(T.deep, 0.5); c.fillRect(px - 0.6, py, 1.2, o.th);
    c.fillStyle = css(T.steelLit, 0.1 + 0.16 * vAt(px)); c.fillRect(px + 0.6, py, 1, o.th);
  }
  c.strokeStyle = across((v) => mixs(turned(T, v), steelAt(T, v), 0.85)); c.lineWidth = lip; line(arc(o.rx, o.ry, o.th - lip / 2));
  c.strokeStyle = css(T.deep, 0.4); c.lineWidth = 1; line(arc(o.rx, o.ry, o.th - lip - 0.5));
  c.restore();
  // a cut end (an arc that is not the whole half ring) shows the slab's section
  for (const [a, pts] of [[a0, 0], [a1, 48]] as const) {
    if (a < 0.03 || a > Math.PI - 0.03) continue;
    const ix = o.cx + Math.cos(a) * o.rx * 0.9, iy = o.y + Math.sin(a) * o.ry * 0.9, t0 = top[pts]!, b0 = bot[pts]!;
    c.fillStyle = a < Math.PI / 2 ? mixs(T.body, T.lit, 0.5) : T.shade;
    c.beginPath(); c.moveTo(t0[0], t0[1]); c.lineTo(ix, iy); c.lineTo(ix, iy + o.th); c.lineTo(b0[0], b0[1]); c.closePath(); c.fill();
  }
  // the railing (references 03, 08): capped posts and a bar, glass between them; the near balconies only
  if ((o.rail ?? !o.glowUnder) && far < 0.5 && o.th >= 10 && o.rx > 60 && (o.rx < 1000 || o.rail)) {
    const rh = Math.max(8, o.th * .68), rail = arc(o.rx, o.ry, -rh);
    const n = clamp(Math.round(((a1 - a0) * o.rx) / Math.max(30, 1.26 * o.th)), 6, 112);
    const weight = clamp(.068 * o.th, 1.6, 5.6);
    c.fillStyle = css(k.holo, far > 0.2 ? 0.03 : 0.05); c.fill(band(top, rail));
    for (let i = 0; i <= n; i++) {
      const a = a0 + (a1 - a0) * (i / n), px = o.cx + Math.cos(a) * o.rx, py = o.y + Math.sin(a) * o.ry, v = vAt(px);
      c.fillStyle = steelAt(T, v); c.fillRect(px - weight / 2, py - rh, weight, rh);
      c.fillStyle = css(T.steelLit, .25 + .55 * v); c.fillRect(px - weight, py - rh - 1.5, 2 * weight, 2);
      c.fillStyle = css(T.deep, .72); c.fillRect(px - weight, py - 3, 2 * weight, 3);
    }
    c.strokeStyle = across((v) => steelAt(T, v)); c.lineWidth = weight; line(rail);
    c.strokeStyle = css(T.steelLit, .6); c.lineWidth = 1.14; line(arc(o.rx, o.ry, -rh - weight / 2));
  }
  // the lit lip
  c.strokeStyle = lgrad(c, X0, 0, X1, 0, [[0, css(T.steel, 0.75)], [0.45, css(T.steelLit, 0.85)], [0.72, css(T.steelLit, 1)], [1, css(T.steelLit, 0.8)]]);
  c.lineWidth = Math.max(1.5, o.th * 0.12); c.lineCap = 'round'; line(top); c.lineCap = 'butt';
  // the warm line under the lip, its glow kept on the slab (a glow painted past the slab's edge would tint whatever
  // the scene puts behind it)
  if (o.glowUnder) { c.save(); c.clip(face); c.strokeStyle = css(warm, 0.2); c.lineWidth = Math.max(4, o.th * 0.3); line(bot); c.restore(); c.strokeStyle = css(warm, 0.9); c.lineWidth = Math.max(1.5, o.th * 0.07); line(bot); }
  // lamps along the face
  if (o.lamps === 'strip') {
    // one strip of warm light round the face, in its glow (kept on the face), with three short joints in it
    const rnd = mulberry32(Math.round(o.rx * 3 + o.th * 11)), sw = Math.max(2, o.th * 0.13), aa = a0 + 0.08, ab = a1 - 0.08;
    const strip = arc(o.rx, o.ry, o.th * 0.5, aa, ab);
    c.lineCap = 'round';
    c.save(); c.clip(face);
    for (const [m, a] of [[3.4, 0.05], [2.8, 0.07], [2.2, 0.09], [1.7, 0.12], [1.3, 0.16]] as const) { c.strokeStyle = css(warm, a); c.lineWidth = sw * m; line(strip); }
    c.restore();
    c.strokeStyle = warm; c.lineWidth = sw; line(strip);
    c.lineCap = 'butt';
    c.strokeStyle = mixs(warm, T.deep, 0.5); c.lineWidth = sw + 0.6;
    for (const at of [0.2 + 0.08 * rnd(), 0.47 + 0.08 * rnd(), 0.73 + 0.08 * rnd()]) { const a = aa + (ab - aa) * at, da = Math.min(0.02, 1.3 / o.rx); line(arc(o.rx, o.ry, o.th * 0.5, a - da, a + da)); }
  } else if (o.lamps) {
    // Each fixture lies along the tangent, narrowing as the cornice
    // recedes. A second small bar marks the service panels.
    for (let i = 0; i < o.lamps; i++) {
      const a = a0 + (a1 - a0) * ((i + .5) / o.lamps);
      const x = o.cx + Math.cos(a) * o.rx, y = o.y + Math.sin(a) * o.ry + o.th * .53;
      const dx = Math.sin(a) * o.rx, dy = -Math.cos(a) * o.ry;
      const len = Math.min(o.th * (i % 3 ? .93 : 1.48), Math.abs(a1 - a0) * Math.abs(dx) / o.lamps * .53);
      const h = clamp(o.th * .155, 1.8, 12);
      if (len < 1) continue;
      lights.push(() => {
        c.save(); c.clip(face); c.translate(x, y); c.rotate(Math.atan2(dy, dx));
        const g = Math.max(9, o.th * .72);
        c.save(); c.scale(1 + .53 * len / g, 1);
        c.fillStyle = rgrad(c, 0, 0, g, [[0, css(warm, .46)], [1, css(warm, 0)]]);
        c.fillRect(-g,-g,2*g,2*g); c.restore();
        c.fillStyle = css(T.deep, .76); c.fill(rr(-len/2-2, -h/2-2, len+4, h+4, h/2));
        litMark(c, -len/2, -h/2, len, h, warm);
        if (i % 3 === 1 && len > 3 * h) litMark(c, len/2 + h, -h/2, h, h, T.cyan);
        c.restore();
      });
    }
  }
  for (const fn of lights) fn();
  c.restore();
}

export interface ArchesOpts {
  x0: number; x1: number;
  /** the deck's top and the ground (or what the piers stand on) */
  y: number; base: number;
  /** number of arches, the deck's thickness */
  n: number; deck?: number;
  far?: number;
  /** lamps on the deck's face (n), each in its glow */
  lamps?: number;
  /** a rail on the deck */
  rail?: boolean;
  /** a slight arch to the deck (px of sag upward at the middle) */
  rise?: number;
  /** 'round' (default): half-round arches on stout piers, a stone viaduct. 'slim': slender piers flaring into the
   * deck over shallow openings, a light bridge (references 06, 08). */
  style?: 'round' | 'slim';
  /** a far viaduct's foot fades into the rig's pale mist, by `far` (default false) */
  mist?: boolean;
}
/** The same deck under a foot, a column or a moving light. */
export function archY(o: Pick<ArchesOpts, 'x0' | 'x1' | 'y' | 'rise'>, x: number) {
  const u = clamp((x - o.x0) / (o.x1 - o.x0));
  return o.y - (o.rise ?? 0) * Math.sin(Math.PI * u);
}

// The painted deck joins these samples with straight lines.
const deckStep = 8;

/** The exact top of the drawing, for placing a wide load at setup. */
export function archLine(o: Pick<ArchesOpts, 'x0' | 'x1' | 'y' | 'rise'>) {
  const spans = Math.ceil((o.x1 - o.x0) / deckStep);
  if (!(spans > 0 && Number.isFinite(spans))) throw Error('Give the bridge a positive span');
  return new GroundLine(Array.from({ length: spans + 1 }, (_, i): Pt => {
    const x = i === spans ? o.x1 : o.x0 + i * deckStep;
    return [x, archY(o, x)];
  }));
}

/** A viaduct: a deck on a row of arches (the references' bridges). The arch openings are left transparent; each
 * shows the pier's thickness inside it on one side, tapering to nothing at the arch's crown. */
export function paintArches(c: C2, R: Rig, o: ArchesOpts) {
  const far = clamp(o.far ?? 0), deck = o.deck ?? 22, rise = o.rise ?? 0, slim = o.style === 'slim';
  const T = tonesOf(R, far), k = R.c, warm = farTone(R, mixs(k.led, k.lampLight, 0.35), far, true);
  const yAt = (x: number) => archY(o, x);
  const span = (o.x1 - o.x0) / o.n, pier = span * (slim ? 0.12 : 0.2), pick = Math.floor(mulberry32(Math.round(o.n * 31 + span))() * 3);
  /** The opening of arch i. */
  const hole = (i: number, dx = 0) => {
    const xa = o.x0 + i * span + pier / 2 + dx, xb = o.x0 + (i + 1) * span - pier / 2 + dx, w = xb - xa, top = yAt((xa + xb) / 2 - dx) + deck + 6;
    const ar = slim ? Math.min(w * 0.3, (o.base - top) * 0.6) : w * 0.5, p = new Path2D();
    // (a slim arcade no taller than its deck has no room for an opening: it has none, and stands as a solid band)
    if (slim && o.base - top < 2) return p;
    p.moveTo(xa, o.base + 2); p.lineTo(xa, top + ar); p.ellipse((xa + xb) / 2, top + ar, w / 2, ar, 0, Math.PI, TAU); p.lineTo(xb, o.base + 2); p.closePath();
    return p;
  };
  const along = (dy: number, from = o.x0, to = o.x1) => { c.beginPath(); for (let x = from; x < to; x += deckStep) (x === from ? c.moveTo(x, yAt(x) + dy) : c.lineTo(x, yAt(x) + dy)); c.lineTo(to, yAt(to) + dy); };
  const band = new Path2D();
  band.moveTo(o.x0, yAt(o.x0)); for (let x = o.x0; x <= o.x1; x += deckStep) band.lineTo(x, yAt(x)); band.lineTo(o.x1, yAt(o.x1)); band.lineTo(o.x1, o.base); band.lineTo(o.x0, o.base); band.closePath();
  const holes = new Path2D(); for (let i = 0; i < o.n; i++) holes.addPath(hole(i));
  const solid = new Path2D(); solid.addPath(band); solid.addPath(holes);
  c.save();
  c.lineCap = 'butt';
  // the arcade: a band from the deck down to the base, lighter under the deck and sinking toward the ground
  // Clip the stonework to the piers. Erasing the openings afterwards
  // also erases a skyline already painted on this canvas.
  c.save(); c.clip(band); c.clip(solid, 'evenodd');
  c.fillStyle = lgrad(c, 0, o.y - rise, 0, o.base, [[0, mixs(T.body, T.lit, 0.3)], [0.5, T.body], [1, mixs(T.body, T.shade, 0.7)]]); c.fill(band);
  // each pier a buttress turning to the light: its far side in shadow by a soft ramp, an edge of light on the other
  for (let i = 0; i <= o.n; i++) {
    const xm = o.x0 + i * span, xa = Math.max(o.x0, xm - pier / 2), xb = Math.min(o.x1, xm + pier / 2), yT = yAt(xm) + deck;
    c.fillStyle = lgrad(c, xm - pier / 2, 0, xm + pier / 2, 0, [[0, css(T.deep, 0.5)], [0.45, css(T.deep, 0)], [0.8, css(T.steelLit, 0)], [1, css(T.steelLit, 0.16)]]);
    c.fillRect(xa, yT, xb - xa, o.base - yT);
    // a lit slot high on some piers
    if (!slim && pier >= 16 && far < 0.9 && xb - xa > pier * 0.9 && (i + pick) % 3 !== 0) {
      const sw = clamp(pier * 0.14, 2.2, 5), sh = clamp(pier * 0.5, 8, 22), sy = yT + deck * 0.9 + 8;
      c.fillStyle = css(T.deep, 0.8); c.fill(rr(xm - sw / 2 - 1.5, sy - 1.5, sw + 3, sh + 3, 2));
      c.fillStyle = farTone(R, k.slot, far, true); c.fill(rr(xm - sw / 2, sy, sw, sh, sw * 0.4));
      c.fillStyle = css(k.slot, 0.14); c.fill(rr(xm - sw * 1.6, sy - sw, sw * 3.2, sh + sw * 2, sw * 1.4));
    }
  }
  // the deck's shadow on the arcade, the ground's dark at the foot
  for (let x = o.x0; x < o.x1; x += 8) { const y = yAt(x + 4) + deck, hS = Math.max(6, deck * 0.7); c.fillStyle = lgrad(c, 0, y, 0, y + hS, [[0, css(T.deep, 0.5)], [1, css(T.deep, 0)]]); c.fillRect(x, y, 8.5, hS); }
  c.fillStyle = lgrad(c, 0, o.base - Math.min(40, (o.base - o.y) * 0.2), 0, o.base, [[0, css(T.deep, 0)], [1, css(T.deep, far > 0.3 ? 0 : 0.4)]]); c.fillRect(o.x0, o.base - 40, o.x1 - o.x0, 40);
  if (o.mist && far > 0.04) { const hM = (o.base - o.y) * 0.3; c.fillStyle = lgrad(c, 0, o.base - hM, 0, o.base, [[0, css(T.mist, 0)], [1, css(T.mist, 0.7 * far)]]); c.fillRect(o.x0, o.base - hM, o.x1 - o.x0, hM); }
  c.restore();
  // inside each opening, the pier's thickness on the right-hand side: nothing at the crown, full at the springing
  // (the opening, less itself moved left by that thickness), with a thin edge of light all round the opening
  const rv = clamp(pier * (slim ? 0.3 : 0.24), 2, 14);
  for (let i = 0; i < o.n; i++) {
    const h0 = hole(i), both = new Path2D(); both.addPath(h0); both.addPath(hole(i, -rv));
    // (the opening's path runs a little under the base, so its cut is clean: nothing is painted down there)
    c.save(); c.beginPath(); c.rect(o.x0, o.y - rise - 4, o.x1 - o.x0, o.base - (o.y - rise - 4)); c.clip();
    c.save(); c.clip(h0);
    c.fillStyle = lgrad(c, 0, o.y, 0, o.base, [[0, mixs(T.body, T.lit, 0.75)], [1, mixs(T.body, T.lit, 0.3)]]); c.fill(both, 'evenodd');
    c.restore();
    c.strokeStyle = css(T.steelLit, 0.4); c.lineWidth = 1.3; c.stroke(h0);
    c.restore();
  }
  // the deck: its face (steel in it, lighter along its top), a line of shadow under it, the lit top edge
  c.fillStyle = mixs(mixs(T.body, T.lit, 0.3), T.steel, 0.34);
  c.beginPath(); c.moveTo(o.x0, yAt(o.x0)); for (let x = o.x0; x <= o.x1; x += deckStep) c.lineTo(x, yAt(x)); c.lineTo(o.x1, yAt(o.x1)); c.lineTo(o.x1, yAt(o.x1) + deck); for (let x = o.x1; x >= o.x0; x -= deckStep) c.lineTo(x, yAt(x) + deck); c.lineTo(o.x0, yAt(o.x0) + deck); c.closePath(); c.fill();
  c.strokeStyle = css(T.steelLit, 0.14); c.lineWidth = deck * 0.4; along(deck * 0.22); c.stroke();
  c.strokeStyle = css(T.deep, 0.85); c.lineWidth = Math.min(3, deck * 0.16); along(deck - Math.min(3, deck * 0.16) / 2); c.stroke();
  c.strokeStyle = css(T.steelLit, 0.95); c.lineWidth = 2; along(1); c.stroke();
  if (o.rail) {
    c.fillStyle = css(T.steel, 0.85); for (let x = o.x0 + 10; x < o.x1; x += 26) c.fillRect(x, yAt(x) - 12, 1.6, 12);
    c.strokeStyle = css(T.steelLit, 0.75); c.lineWidth = 2; along(-12); c.stroke();
  }
  if (o.lamps) for (let i = 0; i < o.lamps; i++) {
    const x = o.x0 + (o.x1 - o.x0) * ((i + 0.5) / o.lamps), y = yAt(x) + deck * 0.4, lh = Math.max(3, deck * 0.25), g = Math.max(12, deck * 1.3);
    // the lamp's pool on the deck's face and on the arcade under it
    c.save(); c.clip(solid, 'evenodd'); c.fillStyle = rgrad(c, x, y + lh, g, [[0, css(warm, 0.3)], [1, css(warm, 0)]]); c.fillRect(x - g, y + lh - g, g * 2, g * 2); c.restore();
    litMark(c, x - 3, y, 6, lh, warm);
  }
  c.restore();
}

export interface ArchWallOpts {
  /** the wall's extent */
  x: number; y: number; w: number; h: number;
  /** the opening: its left, right, the spring line (where the arch starts) and the bottom */
  ox0: number; ox1: number; spring: number; obottom: number;
  far?: number;
  /** the reveal (the wall's thickness seen inside the opening, on the lit side) */
  reveal?: number;
  /** lit slots in the wall (default 0.5: about half its bays carry one; 0 none) */
  slots?: number;
  /** thin bars across the opening: [columns, rows] of panes, and a fan in the arch over them */
  panes?: readonly [number, number];
  /** the colour of a low light outside: it fills the wall's thickness, lies along the sill and catches the bars */
  sun?: string;
  /** a far wall's foot fades into the rig's pale mist, by `far` (default false) */
  mist?: boolean;
  seed?: number;
}
/** A massive wall with an arch opening (the opening is transparent: the sky and the far city show through): a face
 * lighter toward the light, pilasters and courses a step off it, a steel cornice, a surround to the arch, the wall's
 * thickness inside the opening as one band (widest at the jamb, nothing at the crown), a few lit slots. */
export function paintArchWall(c: C2, R: Rig, o: ArchWallOpts) {
  const far = clamp(o.far ?? 0), T = tonesOf(R, far), rnd = mulberry32(o.seed ?? 11), slots = o.slots ?? 0.5;
  const w = o.ox1 - o.ox0, r = w / 2, cx = (o.ox0 + o.ox1) / 2, rv = o.reveal ?? 18;
  const holeAt = (dx: number) => { const p = new Path2D(); p.moveTo(o.ox0 + dx, o.obottom + 2); p.lineTo(o.ox0 + dx, o.spring); p.arc(cx + dx, o.spring, r, Math.PI, TAU); p.lineTo(o.ox1 + dx, o.obottom + 2); p.closePath(); return p; };
  const hole = holeAt(0), wall = new Path2D(); wall.rect(o.x, o.y, o.w, o.h);
  const solid = new Path2D(wall); solid.addPath(hole);
  const face = mixs(T.shade, T.body, 0.7), lights: (() => void)[] = [];
  c.save();
  c.save(); c.clip(wall); c.clip(solid, 'evenodd');
  // the face: lighter toward the upper right, sinking to the ground
  c.fillStyle = lgrad(c, o.x, o.y + o.h, o.x + o.w, o.y, [[0, mixs(face, T.shade, 0.6)], [0.55, face], [1, mixs(face, T.lit, 0.42)]]); c.fillRect(o.x, o.y, o.w, o.h);
  c.fillStyle = lgrad(c, 0, o.y + o.h * 0.78, 0, o.y + o.h, [[0, css(T.deep, 0)], [1, css(T.deep, 0.42)]]); c.fillRect(o.x, o.y + o.h * 0.78, o.w, o.h * 0.22);
  // courses: a joint and the light on the course under it
  for (let y = o.y + 40; y < o.y + o.h; y += 90) { c.fillStyle = css(T.deep, 0.4); c.fillRect(o.x, y, o.w, 1.6); c.fillStyle = css(T.steelLit, 0.12); c.fillRect(o.x, y + 1.6, o.w, 1.4); }
  // pilasters: a step lighter than the face, an edge of light on their right, their shadow on the wall at their left
  for (let x = o.x + 20; x < o.x + o.w; x += 120) {
    c.fillStyle = lgrad(c, x - 9, 0, x, 0, [[0, css(T.deep, 0)], [1, css(T.deep, 0.34)]]); c.fillRect(x - 9, o.y, 9, o.h);
    c.fillStyle = css(mixs(T.body, T.steel, 0.3), 0.8); c.fillRect(x, o.y, 18, o.h);
    c.fillStyle = css(T.steelLit, 0.3); c.fillRect(x + 16.4, o.y, 1.6, o.h);
    c.fillStyle = css(T.deep, 0.26); c.fillRect(x, o.y, 4, o.h);
  }
  // the arch's surround: a band round the opening, a step lighter, in the wall's plane (the opening takes its inner half)
  const sur = Math.min(34, w * 0.2);
  c.strokeStyle = css(T.deep, 0.22); c.lineWidth = sur + 6; c.stroke(hole);
  c.strokeStyle = mixs(face, T.steel, 0.3); c.lineWidth = sur; c.stroke(hole);
  if (r > 30 && far < .54) {
    // Radial joints follow the opening and stop before the reveal.
    c.strokeStyle = css(T.deep, .59); c.lineWidth = 1.41;
    for (let i = 0; i <= 9; i++) {
      const a = Math.PI * (1 + i / 9), cs = Math.cos(a), sn = Math.sin(a);
      c.beginPath(); c.moveTo(cx + r * cs, o.spring + r * sn);
      c.lineTo(cx + (r + sur * .47) * cs, o.spring + (r + sur * .47) * sn); c.stroke();
    }
    c.strokeStyle = css(T.steelLit, .42); c.lineWidth = 1.78;
    c.beginPath(); c.arc(cx, o.spring, r + sur * .46, Math.PI, TAU); c.stroke();
  }
  // a few lights, clear of the opening and its surround: a small panel in some bays between the pilasters, a slit
  // high on some pilasters
  const clear = (px: number, py: number) => (py >= o.spring ? px < o.ox0 - sur || px > o.ox1 + sur || py > o.obottom + sur : Math.hypot(px - cx, py - o.spring) > r + sur);
  if (slots > 0 && far < 0.9) {
    for (let x = o.x + 38; x < o.x + o.w; x += 120) for (let y = o.y + 40; y + 90 <= o.y + o.h; y += 90) {
      const on = rnd() < slots * 0.45, warmS = rnd() < 0.3, sx = x + 35, sy = y + 30, sw = 32, sh = 30;
      if (!on || sx + sw > o.x + o.w - 4 || ![[sx, sy], [sx + sw, sy], [sx, sy + sh], [sx + sw, sy + sh]].every(([px, py]) => clear(px!, py!))) continue;
      c.fillStyle = mixs(face, T.steel, 0.3); c.fill(rr(sx - 3, sy - 3, sw + 6, sh + 6, 4));
      c.fillStyle = css(T.deep, 0.95); c.fill(rr(sx, sy, sw, sh, 3));
      const col = warmS ? T.amber : T.cyan;
      lights.push(() => { litMark(c, sx + 5, sy + 6, sw - 10, 4, col); litMark(c, sx + 5, sy + 15, (sw - 10) * 0.55, 3.4, col, 0.9); litMark(c, sx + sw - 9, sy + 22, 4, 3.4, T.cyan, 0.9); });
    }
    for (let x = o.x + 20; x + 18 < o.x + o.w; x += 120) {
      const on = rnd() < slots * 1.2, sy = o.y + clamp(o.h * 0.03, 6, 14) + 16, sh = 22;
      if (!on || !clear(x + 9, sy) || !clear(x + 9, sy + sh)) continue;
      c.fillStyle = css(T.deep, 0.8); c.fill(rr(x + 5.5, sy - 1.5, 7, sh + 3, 2));
      lights.push(() => litMark(c, x + 7, sy, 4, sh, T.cyan));
    }
  }
  // the cornice: a steel band along the top, its lit edge, its shadow on the wall
  { const ch = clamp(o.h * 0.03, 6, 14);
    c.fillStyle = lgrad(c, 0, o.y + ch, 0, o.y + ch * 2.4, [[0, css(T.deep, 0.45)], [1, css(T.deep, 0)]]); c.fillRect(o.x, o.y + ch, o.w, ch * 1.4);
    c.fillStyle = lgrad(c, o.x, 0, o.x + o.w, 0, [[0, mixs(T.body, T.steel, 0.5)], [1, mixs(T.steel, T.steelLit, 0.4)]]); c.fillRect(o.x, o.y, o.w, ch);
    c.fillStyle = css(T.steelLit, 0.9); c.fillRect(o.x, o.y, o.w, 1.8); }
  if (o.mist && far > 0.04) { c.fillStyle = lgrad(c, 0, o.y + o.h * 0.72, 0, o.y + o.h, [[0, css(T.mist, 0)], [1, css(T.mist, 0.7 * far)]]); c.fillRect(o.x, o.y + o.h * 0.72, o.w, o.h * 0.28); }
  c.restore();
  // the reveal: the wall's thickness inside the opening on the right, one band from the ground round to the crown
  // (the opening, less itself moved left by the thickness), lit; a thin edge of light all round the opening
  const both = new Path2D(); both.addPath(hole); both.addPath(holeAt(-rv));
  c.save(); c.clip(wall); c.save(); c.clip(hole);
  c.fillStyle = lgrad(c, 0, o.spring - r, 0, o.obottom, [[0, mixs(T.body, T.lit, 0.85)], [0.6, mixs(T.body, T.lit, 0.5)], [1, mixs(T.body, T.lit, 0.25)]]); c.fill(both, 'evenodd');
  c.strokeStyle = css(T.deep, 0.5); c.lineWidth = 1.4; c.stroke(holeAt(-rv));
  c.restore();
  c.strokeStyle = css(T.steelLit, 0.6); c.lineWidth = 1.8; c.stroke(hole);
  c.restore();
  if (o.sun) {
    const sun = o.sun, warm = mixs(sun, R.c.spark, 0.4);
    c.save(); c.clip(wall);
    // round the opening the face takes a little of it
    c.save(); c.clip(solid, 'evenodd');
    c.strokeStyle = css(warm, 0.16);
    for (const by of [34, 20, 9]) { c.lineWidth = 2 * by; c.stroke(hole); }
    c.restore();
    c.save(); c.clip(hole);
    c.fillStyle = lgrad(c, 0, o.spring - r, 0, o.obottom, [[0, mixs(T.body, warm, 0.62)], [0.45, mixs(T.body, sun, 0.82)], [1, mixs(T.body, warm, 0.7)]]); c.fill(both, 'evenodd');
    c.fillStyle = mixs(T.body, warm, 0.4); c.fillRect(o.ox0, o.obottom - rv * 0.62, w, rv);
    c.fillStyle = mixs(warm, sun, 0.7); c.fillRect(o.ox0, o.obottom - rv * 0.62, w, rv * 0.2);
    c.restore();
    c.strokeStyle = mixs(sun, R.c.paper, 0.3); c.lineWidth = 3; c.stroke(hole);
    c.restore();
  }
  if (o.panes) {
    // They stand at the far side of the wall, so its thickness covers their ends.
    const [cols, rows] = o.panes, t = Math.max(3, w * 0.017), bars = new Path2D(), foot = o.obottom - (o.sun ? rv * 0.62 : 0), ring = r * 0.42, left = o.ox0 - rv, mid = cx - rv;
    for (let i = 1; i < cols; i++) bars.rect(left + (i * w) / cols - t / 2, o.spring, t, foot - o.spring);
    for (let i = 0; i < rows; i++) bars.rect(left, o.spring + (i * (foot - o.spring)) / rows - t / 2, w, t);
    c.save(); c.clip(hole); c.clip(holeAt(-rv));
    const dark = mixs(T.deep, face, 0.42), lit = o.sun ?? T.steelLit;
    for (const [tone, dx, dy, k] of [[lit, 0, -t * 0.3, 1.5], [dark, 0, 0, 1]] as const) {
      c.save(); c.translate(dx, dy); c.fillStyle = c.strokeStyle = tone; c.fill(bars); c.lineWidth = t * k * 0.9;
      // the fan: a half ring on the spring line, and spokes from it to the arch
      c.beginPath(); c.arc(mid, o.spring, ring, Math.PI, TAU);
      for (let i = 1; i < 5; i++) { const a = Math.PI * (1 + i / 5); c.moveTo(mid + ring * Math.cos(a), o.spring + ring * Math.sin(a)); c.lineTo(mid + r * Math.cos(a), o.spring + r * Math.sin(a)); }
      c.stroke(); c.restore();
    }
    c.restore();
  }
  for (const fn of lights) fn();
  c.restore();
}

// ------------------------------------------------------------------------------------------------------------
// The lit interior
// ------------------------------------------------------------------------------------------------------------
export interface InteriorSpec {
  /** the opening (the cut face), world px */
  x0: number; x1: number; ceiling: number; floor: number;
  /** how deep the room looks: the back wall is inset by this on each side and from the ceiling and floor */
  inset?: number;
  /** For an angled cut, floor is the left end and floorRight the right.
   * floorBack moves the foot of the wall. floorRows lays that many
   * courses of staggered planks across the floor. */
  floorRight?: number; floorBack?: number; floorRows?: number;
  /** the lamp: where its light comes from (the pool on the back wall centres here), its reach. `hood`: its shade is
   * solid, as a pendant's is, so the wall above its rim stands in shadow. */
  lamp: { x: number; y: number; r: number; hood?: boolean };
  /** the posts in the back corners and the beam along the top of the wall (default true) */
  timber?: boolean;
  /** the wall's lit, mid and shadow colours (default the rig's warm wall); the corners sink to `deep` */
  lit?: string; mid?: string; shade?: string; deep?: string;
  /** the floor's colour and the ceiling's */
  floorCol?: string; ceilCol?: string;
  /** vertical boards / panels on the back wall (spacing px; 0 none), horizontal ones */
  boards?: number; courses?: number;
  /** a window in the back wall: a frame, a sill and the rig's sky in its panes (or `glass`, the colour outside) */
  window?: { x: number; y: number; w: number; h: number; glass?: string; blinds?: boolean } | null;
  seed?: number;
}
export interface InteriorPlanes { back: { x0: number; x1: number; y0: number; y1: number }; floorY: number }

/** The same plan before and after painting. On the floor, u goes
 * left to right and v from the back wall to the front edge, both 0..1.
 * Use the same point for a foot, its shadow and the end of a post. */
export function interiorPlanes(
  o: Pick<InteriorSpec, 'x0' | 'x1' | 'ceiling' | 'floor' | 'inset' | 'floorRight' | 'floorBack'>
): InteriorPlanes & { point: (u: number, v?: number) => Pt } {
  const x0 = o.x0,
    width = o.x1 - x0,
    far = Math.min(o.floor, o.floorRight ?? o.floor);
  const ins = Math.max(0, Math.min(o.inset ?? 46, width * 0.49, (far - o.ceiling) * 0.68));
  const top = o.ceiling + ins * 0.8,
    y = clamp(o.floorBack ?? far - ins * 0.55, top, far);
  const left = o.x0 + ins,
    right = o.x1 - ins,
    span = right - left;
  const a = o.floor - y,
    b = (o.floorRight ?? o.floor) - y;
  // Homogeneous weights for the four corners of the floor. Crossing
  // a plank diagonally projects to a straight line even at a steep cut.
  const k = span / ((width - ins) * b + ins * a || 1);
  const du = (a - b) * k,
    front = b * k;
  function point(u: number, v = 1): Pt {
    if (Math.min(a, b) <= 1e-6 || !(span > 0)) return [lerp(left, right, u) + v * ins * (2 * u - 1), y + lerp(a, b, u) * v];
    const w = 1 + du * u + (front - 1) * v;
    return [(left + (span + du * right) * u + (x0 * front - left) * v) / w, y + (a * front * v) / w];
  }
  return { back: { x0: left, x1: right, y0: top, y1: y }, floorY: y, point };
}
/**
 * A cut-open room in the references' language (the references' cabin): the back wall holds the lamp's pool (a pale
 * core round the lamp, the wall's own colour by the middle of its reach, the far corners sunk to a deep warm brown),
 * the ceiling's shadow lies soft along the wall's top and the corners sink a little more. The ceiling, the side walls
 * and the floor take the same lamp, each by its distance from it. Paint it in the room's bake, then the furniture on
 * top.
 */
export function paintInterior(c: C2, R: Rig, o: InteriorSpec) {
  const k = R.c, rnd = mulberry32(o.seed ?? 3), tint = mulberry32((o.seed ?? 3) + 101);
  // (reference 05: the wall in the lamp's pool a warm cream-yellow, honey orange beyond it)
  const lit = o.lit ?? mixs(k.wallLit, k.lampLight, 0.38), mid = o.mid ?? mixs(k.wall, k.wallLit, 0.3), shade = o.shade ?? k.wallShade, deep = o.deep ?? mixs(k.woodDark, k.rackGroove, 0.45);
  const plan = interiorPlanes(o);
  const { back: { x0: bx0, x1: bx1, y0: by0, y1: by1 }, point } = plan;
  const bw = bx1 - bx0, bh = by1 - by0, rightY = o.floorRight ?? o.floor;
  const lampU = clamp((o.lamp.x - bx0) / bw), quad = (pts: Pt[]) => { const p = new Path2D(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; };
  c.save();
  // Underpaint the mitres so no sky leaks between two antialiased planes.
  c.fillStyle = deep;
  c.fill(quad([[o.x0, o.ceiling], [o.x1, o.ceiling], [o.x1, rightY], [o.x0, o.floor]]));
  // the back wall: the lamp's pool (its core within a quarter of the lamp's reach, the wall's mid colour at six
  // tenths of it), sinking to the far corners
  c.fillStyle = rgrad(c, o.lamp.x, o.lamp.y, o.lamp.r, [[0, mixs(lit, k.lampLight, 0.46)], [0.1, mixs(lit, k.lampLight, 0.24)], [0.24, lit], [0.4, vivid(mixs(lit, mid, 0.52), 1.1)], [0.56, vivid(mid, 1.1)], [0.72, vivid(mixs(mid, shade, 0.7), 1.12)], [0.86, mixs(shade, deep, 0.16)], [1, mixs(shade, deep, 0.5)]]);
  c.fillRect(bx0, by0, bw, bh);
  c.save(); c.beginPath(); c.rect(bx0, by0, bw, bh); c.clip();
  {
    // Plaster laid on with a wide brush: long flat strokes a breath lighter and darker than the wall.
    const brush = mulberry32((o.seed ?? 3) + 57);
    for (const [tone, alpha] of [[k.lampLight, 0.045], [shade, 0.06]] as const) {
      const p = new Path2D();
      for (let i = 0; i < 34; i++) {
        const l = bw * (0.06 + 0.2 * brush()), x = bx0 + (bw + l) * brush() - l, y = by0 + bh * brush(), t = bh * (0.006 + 0.022 * brush()), tilt = l * 0.12 * (brush() - 0.5);
        p.moveTo(x, y); p.quadraticCurveTo(x + l * 0.3, y - t + tilt * 0.3, x + l, y + tilt); p.quadraticCurveTo(x + l * 0.7, y + t + tilt * 0.7, x + l * 0.06, y + t * 0.8); p.closePath();
      }
      c.fillStyle = css(tone, alpha); c.fill(p);
    }
  }
  // Over a lamp with a solid shade the wall is out of its light. The edge of it falls away to both sides, soft.
  if (o.lamp.hood) for (let i = 0; i < 4; i++) {
    const top = o.lamp.y - o.lamp.r * (0.02 + 0.018 * i), p = new Path2D(), a = o.lamp.r * 0.2;
    p.moveTo(bx0, by0); p.lineTo(bx1, by0);
    for (let j = 24; j >= 0; j--) { const x = lerp(bx0, bx1, j / 24); p.lineTo(x, top + 0.3 * (Math.hypot(a, x - o.lamp.x) - a)); }
    p.closePath(); c.fillStyle = css(shade, 0.13); c.fill(p);
  }
  // boards: each a touch off its neighbours, a dark seam with the light on the next board's edge
  if (o.boards && o.boards > 0) {
    let xp = bx0;
    for (let x = bx0 + o.boards * 0.5; ; x += o.boards * (0.9 + 0.2 * rnd())) {
      const xe = Math.min(x, bx1), t = tint();
      c.fillStyle = t < 0.5 ? css(shade, 0.1 * t) : css(k.lampLight, 0.07 * (t - 0.5)); c.fillRect(xp, by0, xe - xp, bh);
      c.save(); c.translate(xp, by0);
      woodGrain(c, xe - xp, bh, deep, lit, Math.round(41 * xp + (o.seed ?? 3)));
      c.restore();
      if (x >= bx1) break;
      c.fillStyle = css(deep, 0.3); c.fillRect(x - 1, by0, 2, bh);
      c.fillStyle = css(k.lampLight, 0.1); c.fillRect(x + 1, by0, 1.2, bh);
      xp = x;
    }
  }
  if (o.courses && o.courses > 0) for (let y = by0 + o.courses; y < by1; y += o.courses) { c.fillStyle = css(deep, 0.24); c.fillRect(bx0, y - 1, bw, 2); c.fillStyle = css(k.lampLight, 0.1); c.fillRect(bx0, y + 1, bw, 1.2); }
  // the timber the house stands on: a post in each corner and the beam across them, warmest where they face the lamp
  if (o.timber !== false) {
    const pw = clamp(bw * 0.024, 7, 24), bt = clamp(bh * 0.05, 9, 28), glow = (x: number, y: number) => clamp(1.1 - Math.hypot(x - o.lamp.x, y - o.lamp.y) / o.lamp.r) ** 1.3;
    const tone = (k0: number) => mixs(mixs(k.beam, deep, 0.36), k.beamLit, 0.86 * k0);
    const shadow = (x: number, y: number, w: number, hh: number, across: boolean, from: number) => { c.fillStyle = across ? lgrad(c, from > 0 ? x : x + w, 0, from > 0 ? x + w : x, 0, [[0, css(deep, 0.4)], [1, css(deep, 0)]]) : lgrad(c, 0, y, 0, y + hh, [[0, css(deep, 0.42)], [1, css(deep, 0)]]); c.fillRect(x, y, w, hh); };
    for (const left of [true, false]) {
      const x = left ? bx0 : bx1 - pw, s = left ? 1 : -1, face = left ? x + pw : x;
      shadow(left ? face : face - pw, by0, pw, bh, true, s);
      c.fillStyle = lgrad(c, 0, by0, 0, by1, [0, 0.25, 0.5, 0.75, 1].map((v): [number, string] => [v, tone(glow(face, lerp(by0, by1, v)))])); c.fillRect(x, by0, pw, bh);
      c.save(); c.translate(x, by0); woodGrain(c, pw, bh, deep, k.beamLit, (o.seed ?? 3) + (left ? 11 : 12)); c.restore();
      c.fillStyle = lgrad(c, 0, by0, 0, by1, [0, 0.25, 0.5, 0.75, 1].map((v): [number, string] => [v, css(mixs(k.beamLit, k.lampLight, 0.4), 0.9 * glow(face, lerp(by0, by1, v)))])); c.fillRect(left ? face - 2 : face, by0, 2, bh);
    }
    shadow(bx0, by0 + bt, bw, bt * 1.1, false, 1);
    c.fillStyle = lgrad(c, bx0, 0, bx1, 0, [0, 0.2, 0.4, 0.6, 0.8, 1].map((v): [number, string] => [v, tone(glow(lerp(bx0, bx1, v), by0 + bt))])); c.fillRect(bx0, by0, bw, bt);
    c.fillStyle = lgrad(c, bx0, 0, bx1, 0, [0, 0.2, 0.4, 0.6, 0.8, 1].map((v): [number, string] => [v, css(mixs(k.beamLit, k.lampLight, 0.5), glow(lerp(bx0, bx1, v), by0 + bt))])); c.fillRect(bx0, by0 + bt - 2.4, bw, 2.4);
  }
  // where the lamp reaches least: the ceiling's shadow along the top of the wall (one band, its lower edge soft),
  // the corners (each a ramp across its width, the one away from the lamp wider), the wall low by the floor
  const sb = clamp(bh * 0.05, 6, 20), soft = clamp(bh * 0.09, 14, 30), sd = mixs(shade, deep, 0.4);
  c.fillStyle = lgrad(c, 0, by0, 0, by0 + sb + soft, [[0, css(sd, 0.5)], [sb / (sb + soft), css(sd, 0.36)], [1, css(sd, 0)]]); c.fillRect(bx0, by0, bw, sb + soft);
  const cwL = bw * (0.05 + 0.09 * lampU), cwR = bw * (0.05 + 0.09 * (1 - lampU));
  c.fillStyle = lgrad(c, bx0, 0, bx0 + cwL, 0, [[0, css(sd, 0.42)], [1, css(sd, 0)]]); c.fillRect(bx0, by0, cwL, bh);
  c.fillStyle = lgrad(c, bx1 - cwR, 0, bx1, 0, [[0, css(sd, 0)], [1, css(sd, 0.42)]]); c.fillRect(bx1 - cwR, by0, cwR, bh);
  c.fillStyle = lgrad(c, 0, by1 - bh * 0.2, 0, by1, [[0, css(shade, 0)], [1, css(shade, 0.3)]]); c.fillRect(bx0, by1 - bh * 0.2, bw, bh * 0.2);
  c.restore();
  if (o.window) {
    const W = o.window, fr = 10, lampLeft = o.lamp.x < W.x + W.w / 2, wood = mixs(deep, shade, 0.35), woodLit = mixs(shade, mid, 0.6);
    // the frame's shadow on the wall, the frame (the side toward the lamp catches it)
    c.fillStyle = css(deep, 0.3); c.fill(rr(W.x - fr - (lampLeft ? -3 : 9), W.y - fr + 5, W.w + 2 * fr + 6, W.h + 2 * fr + 4, 3));
    c.fillStyle = wood; c.fillRect(W.x - fr, W.y - fr, W.w + 2 * fr, W.h + 2 * fr);
    c.fillStyle = woodLit; c.fillRect(lampLeft ? W.x - fr : W.x + W.w + fr - 3, W.y - fr, 3, W.h + 2 * fr); c.fillRect(W.x - fr, W.y + W.h + fr - 3, W.w + 2 * fr, 3);
    c.fillStyle = css(deep, 0.6); c.fillRect(W.x - fr, W.y - fr, W.w + 2 * fr, 2.5);
    // the panes: the sky outside (deeper at the top, the horizon's glow at the sill), a few stars at night
    c.save(); c.beginPath(); c.rect(W.x, W.y, W.w, W.h); c.clip();
    c.fillStyle = W.glass ? lgrad(c, 0, W.y, 0, W.y + W.h, [[0, mixs(W.glass, k.skyTop, 0.3)], [0.6, W.glass], [1, mixs(W.glass, k.skyLow, 0.35)]]) : lgrad(c, 0, W.y, 0, W.y + W.h, [[0, k.skyTop], [0.55, k.skyMid], [1, mixs(k.skyMid, k.skyLow, 0.75)]]);
    c.fillRect(W.x, W.y, W.w, W.h);
    if (R.night > 0.8 && !W.glass) for (let i = 0; i < Math.round((W.w * W.h) / 1800); i++) { const sx = W.x + rnd() * W.w, sy = W.y + rnd() * W.h * 0.7, s = 0.8 + rnd() * 0.9; c.fillStyle = css(k.paper, 0.5 + 0.4 * rnd()); c.fill(ell(sx, sy, s, s)); }
    // the room's light on the glass (a slanted sheen), the frame's shadow inside its top
    c.fillStyle = css(k.lampLight, 0.07); c.fill(quad([[W.x + W.w * 0.12, W.y + W.h], [W.x + W.w * 0.5, W.y], [W.x + W.w * 0.74, W.y], [W.x + W.w * 0.36, W.y + W.h]]));
    c.fillStyle = css(deep, 0.42); c.fillRect(W.x, W.y, W.w, 4); c.fillRect(lampLeft ? W.x + W.w - 3 : W.x, W.y, 3, W.h);
    if (W.blinds) for (let y = W.y; y < W.y + W.h * 0.42; y += 12) { c.fillStyle = css(mixs(k.paper, mid, 0.45), 0.9); c.fillRect(W.x, y, W.w, 8); c.fillStyle = css(deep, 0.3); c.fillRect(W.x, y + 8, W.w, 2); }
    c.restore();
    // the bars between the panes, the sill (a lit top, a face, its shadow on the wall)
    c.fillStyle = wood; c.fillRect(W.x + W.w / 2 - 3, W.y, 6, W.h); if (!W.blinds) c.fillRect(W.x, W.y + W.h * 0.46 - 2.5, W.w, 5);
    c.fillStyle = css(woodLit, 0.8); c.fillRect(W.x + W.w / 2 + (lampLeft ? -3 : 1.5), W.y, 1.5, W.h);
    c.fillStyle = lgrad(c, 0, W.y + W.h + fr + 9, 0, W.y + W.h + fr + 22, [[0, css(deep, 0.4)], [1, css(deep, 0)]]); c.fillRect(W.x - fr - 4, W.y + W.h + fr + 9, W.w + 2 * fr + 8, 13);
    c.fillStyle = mixs(wood, mid, 0.3); c.fillRect(W.x - fr - 7, W.y + W.h + fr, W.w + 2 * fr + 14, 9);
    c.fillStyle = mixs(lit, k.lampLight, 0.3); c.fillRect(W.x - fr - 7, W.y + W.h + fr, W.w + 2 * fr + 14, 3.5);
  }
  // the ceiling plane: dark at the cut, the lamp's light reaching its back edge above the lamp
  const ceil = o.ceilCol ?? mixs(shade, deep, 0.55), ceilQ = quad([[o.x0, o.ceiling], [o.x1, o.ceiling], [bx1, by0], [bx0, by0]]);
  c.fillStyle = lgrad(c, 0, o.ceiling, 0, by0, [[0, mixs(ceil, deep, 0.55)], [1, ceil]]); c.fill(ceilQ);
  c.save(); c.clip(ceilQ);
  c.fillStyle = rgrad(c, o.lamp.x, by0 + 4, (o.x1 - o.x0) * 0.42, [[0, css(mid, 0.4)], [1, css(mid, 0)]]); c.fillRect(o.x0, o.ceiling, o.x1 - o.x0, by0 - o.ceiling + 1);
  c.strokeStyle = css(deep, 0.5); c.lineWidth = 2; for (let i = 1; i < 8; i++) { const u = i / 8; c.beginPath(); c.moveTo(lerp(o.x0, o.x1, u), o.ceiling); c.lineTo(lerp(bx0, bx1, u), by0); c.stroke(); }
  c.restore();
  // the side walls: lit where they meet the back wall at the lamp's height, sinking toward the cut, the ceiling and
  // the floor (the one nearer the lamp lighter)
  for (const left of [true, false]) {
    const xc = left ? o.x0 : o.x1, xb = left ? bx0 : bx1, near = left ? 1 - lampU : lampU;
    const end = left ? o.floor : rightY;
    const wallQ = quad([[xc, o.ceiling], [xb, by0], [xb, by1], [xc, end]]);
    c.fillStyle = lgrad(c, xc, 0, xb, 0, [[0, mixs(shade, deep, 0.82)], [1, mixs(mixs(shade, deep, 0.5), mid, 0.12 + 0.5 * near)]]); c.fill(wallQ);
    c.save(); c.clip(wallQ);
    c.fillStyle = lgrad(c, 0, o.ceiling, 0, end, [[0, css(deep, 0.5)], [clamp((o.lamp.y - o.ceiling) / (end - o.ceiling), 0.2, 0.8), css(deep, 0)], [1, css(deep, 0.36)]]); c.fillRect(Math.min(xc, xb), o.ceiling, Math.abs(xb - xc), end - o.ceiling);
    c.restore();
  }
  // the floor: the lamp's pool spread flat on it, darker toward the cut and the sides; boards running to the back
  const fl = o.floorCol ?? k.floor, floorQ = quad([[bx0, by1], [bx1, by1], [o.x1, rightY], [o.x0, o.floor]]), fh = Math.max(o.floor, rightY) - by1;
  c.save(); c.clip(floorQ);
  c.fillStyle = mixs(fl, deep, 0.62); c.fillRect(o.x0, by1, o.x1 - o.x0, fh);
  c.save(); c.translate(o.lamp.x, by1 + fh * 0.2); c.scale(1, Math.max(0.12, (fh * 1.5) / ((o.x1 - o.x0) * 0.6)));
  c.fillStyle = rgrad(c, 0, 0, (o.x1 - o.x0) * 0.6, [[0, mixs(fl, lit, 0.34)], [0.3, mixs(fl, lit, 0.12)], [0.62, fl], [1, css(fl, 0)]]); c.fill(ell(0, 0, (o.x1 - o.x0) * 0.6, (o.x1 - o.x0) * 0.6));
  c.restore();
  const rows = clamp(Math.round(o.floorRows ?? 0), 0, 96);
  if (rows) {
    const seams = new Path2D();
    for (let j = 0; j < rows; j++) {
      const a = j / rows, b = (j + 1) / rows;
      seams.moveTo(...point(0, a)); seams.lineTo(...point(1, a));
      for (let u = 0; u < 1;) {
        const v = Math.min(1, u + (u === 0 && j % 2 ? .15 : .28) + tint() * .121);
        const A = point(u, a), B = point(v, a), C = point(v, b), D = point(u, b);
        const tile = quad([A, B, C, D]);
        c.fillStyle = css(tint() < .5 ? lit : deep, .034 + .086 * tint());
        c.fill(tile);
        if (u > 0) { seams.moveTo(...A); seams.lineTo(...D); }
        // Keep the grain in the plank even as its two ends recede
        // at different rates. The bevel follows the same joint.
        c.save(); c.clip(tile);
        const w = Math.max(.01, B[0] - A[0]);
        c.transform(0, 1, 1, (B[1] - A[1]) / w, ...A);
        woodGrain(c, Math.max(C[1] - B[1], D[1] - A[1]), w, deep, lit, Math.floor(tint() * 1e6));
        c.restore();
        u = v;
      }
    }
    c.save(); c.translate(0, 1.72);
    c.lineWidth = 1.46; c.strokeStyle = css(lit, .37); c.stroke(seams);
    c.restore();
    c.strokeStyle = css(deep, .51); c.lineWidth = 2; c.stroke(seams);
  } else {
    c.strokeStyle = css(deep, .3); c.lineWidth = 2;
    for (let i = 1; i < 10; i++) {
      const u = i / 10;
      c.beginPath(); c.moveTo(lerp(bx0, bx1, u), by1); c.lineTo(lerp(o.x0, o.x1, u), lerp(o.floor, rightY, u)); c.stroke();
    }
  }
  // the polished floor's simplified reflection (references 01, 02): the lamp's pool mirrored as a soft upright glow
  { const rx = Math.min((o.x1 - o.x0) * 0.2, o.lamp.r * 0.45);
    c.save(); c.translate(o.lamp.x, by1); c.scale(1, (fh * 1.25) / rx);
    c.fillStyle = rgrad(c, 0, 0, rx, [[0, css(k.lampLight, 0.26)], [0.5, css(lit, 0.1)], [1, css(lit, 0)]]); c.fill(ell(0, 0, rx, rx));
    c.restore(); }
  c.restore();
  // the skirting: a dark band with the light on its top edge
  c.fillStyle = css(deep, 0.55); c.fillRect(bx0, by1 - 10, bw, 10);
  c.fillStyle = css(lit, 0.25); c.fillRect(bx0, by1 - 10, bw, 1.5);
  // the corner seams (crevices)
  c.strokeStyle = css(deep, 0.85); c.lineWidth = 3;
  c.beginPath(); c.moveTo(bx0, by0); c.lineTo(bx0, by1); c.lineTo(bx1, by1); c.lineTo(bx1, by0); c.lineTo(bx0, by0); c.stroke();
  c.restore();
  return plan;
}
/** The thick cut edge of a slab (a floor or a roof in cross-section): a face lighter along its top and dark along its
 * foot, the room's light on the edge that faces it. */
export function paintSlabEdge(c: C2, R: Rig, x0: number, x1: number, y: number, th: number, o: { col?: string; litTop?: boolean; litBottom?: boolean; rightY?: number } = {}) {
  if (x0 === x1) return;
  const slope = ((o.rightY ?? y) - y) / (x1 - x0);
  c.save(); c.transform(1, slope, 0, 1, 0, -x0 * slope);
  const k = R.c, col = o.col ?? k.woodDark;
  c.fillStyle = lgrad(c, 0, y, 0, y + th, [[0, mixs(col, k.wood, 0.3)], [0.5, col], [1, mixs(col, k.rackGroove, 0.35)]]); c.fillRect(x0, y, x1 - x0, th);
  c.fillStyle = css(k.rackGroove, 0.5); c.fillRect(x0, y + th * 0.7, x1 - x0, th * 0.3);
  c.fillStyle = css(k.beamLit, 0.3); c.fillRect(x0, y, x1 - x0, 1.5);
  if (o.litTop) { c.fillStyle = lgrad(c, 0, y, 0, y + th * 0.5, [[0, css(k.lampLight, 0.22)], [1, css(k.lampLight, 0)]]); c.fillRect(x0, y, x1 - x0, th * 0.5); c.fillStyle = css(k.lampLight, 0.4); c.fillRect(x0, y, x1 - x0, 2.5); }
  if (o.litBottom) { c.fillStyle = lgrad(c, 0, y + th * 0.4, 0, y + th, [[0, css(k.warmLight, 0)], [1, css(k.warmLight, 0.28)]]); c.fillRect(x0, y + th * 0.4, x1 - x0, th * 0.6); c.fillStyle = css(k.warmLight, 0.5); c.fillRect(x0, y + th - 3, x1 - x0, 3); }
  c.restore();
}

// ------------------------------------------------------------------------------------------------------------
// The machine kit
// ------------------------------------------------------------------------------------------------------------
/** A wooden crate seen three-quarter, origin its bottom-left front corner: three values (the top the lightest; of the
 * front and the side, the one toward the rig's light the lighter), boards on every face, an edge of light where two
 * lit faces meet, a contact shadow leaning away from the light (`shadow: 0` for one that gets carried off). */
export function paintCrate(c: C2, R: Rig, w: number, h: number, o: { d?: number; col?: string; shadow?: number } = {}) {
  const k = R.c, d = o.d ?? w * 0.3, col = o.col ?? k.wood, dark = mixs(col, k.woodDark, 0.6), lit = mixs(col, k.beamLit, 0.5);
  const dx = d * 0.6, dy = d * 0.45, sideLit = R.L[0] > 0.2, lw = Math.max(1, w * 0.012);
  // the contact shadow, leaning away from the light (under a light from the right it stops 6 px left of the front
  // corner, the room a default bake leaves there: the crate's origin is that corner, and nothing else is left of it)
  const sx1 = w * 1.17 + dx * 0.3 - (sideLit ? w * 0.07 : -w * 0.03), sx0 = Math.max(-6, sx1 - w * 1.24);
  c.fillStyle = css(k.rackGroove, 0.34 * (o.shadow ?? 1)); c.fill(ell((sx0 + sx1) / 2, 1, (sx1 - sx0) / 2, Math.max(3, h * 0.05)));
  // the front: soft light across the boards, lighter toward the light
  c.fillStyle = sideLit ? lgrad(c, 0, 0, w, 0, [[0, mixs(col, dark, 0.4)], [0.5, mixs(col, dark, 0.18)], [1, col]]) : lgrad(c, 0, 0, w, 0, [[0, mixs(col, lit, 0.35)], [0.6, col], [1, mixs(col, dark, 0.25)]]); c.fillRect(0, -h, w, h);
  c.fillStyle = lgrad(c, 0, -h * 0.22, 0, 0, [[0, css(k.woodDark, 0)], [1, css(k.woodDark, 0.3)]]); c.fillRect(0, -h * 0.22, w, h * 0.22);
  // the top (the lightest) and the side
  const top = new Path2D(); top.moveTo(0, -h); top.lineTo(dx, -h - dy); top.lineTo(w + dx, -h - dy); top.lineTo(w, -h); top.closePath();
  const side = new Path2D(); side.moveTo(w, -h); side.lineTo(w + dx, -h - dy); side.lineTo(w + dx, -dy); side.lineTo(w, 0); side.closePath();
  c.fillStyle = lgrad(c, 0, -h - dy, 0, -h, [[0, mixs(lit, k.beamLit, 0.2)], [1, mixs(lit, k.beamLit, 0.5)]]); c.fill(top);
  c.fillStyle = sideLit ? lgrad(c, w, 0, w + dx, 0, [[0, mixs(col, lit, 0.7)], [1, mixs(col, lit, 0.35)]]) : lgrad(c, w, 0, w + dx, 0, [[0, dark], [1, mixs(dark, k.woodDark, 0.4)]]); c.fill(side);
  c.save(); c.clip(side); c.fillStyle = lgrad(c, 0, -h * 0.3, 0, 0, [[0, css(k.woodDark, 0)], [1, css(k.woodDark, 0.34)]]); c.fillRect(w, -h * 0.3 - dy, dx, h * 0.3 + dy); c.restore();
  // the boards: seams across the front, along the top's depth and across the side; the front's frame and its brace
  c.strokeStyle = css(k.woodDark, 0.3); c.lineWidth = 1;
  for (let i = 0; i < 5; i++) {
    c.save(); c.translate(0, -h + h * (i + 1) / 5); c.rotate(-Math.PI / 2);
    woodGrain(c, h / 5, w, k.woodDark, k.beamLit, 36 * i + 7);
    c.restore();
  }
  for (let i = 1; i < 5; i++) { const y = -h + (h * i) / 5; c.beginPath(); c.moveTo(w * 0.04, y); c.lineTo(w * 0.96, y); c.stroke(); c.beginPath(); c.moveTo(w, y); c.lineTo(w + dx, y - dy); c.stroke(); }
  c.strokeStyle = css(k.woodDark, 0.26);
  for (let i = 1; i < 5; i++) { const x = (w * i) / 5; c.beginPath(); c.moveTo(x, -h); c.lineTo(x + dx, -h - dy); c.stroke(); }
  c.strokeStyle = css(k.woodDark, 0.8); c.lineWidth = Math.max(2, w * 0.03);
  c.strokeRect(w * 0.04, -h + h * 0.04, w * 0.92, h * 0.92);
  c.beginPath(); c.moveTo(w * 0.06, -h * 0.06); c.lineTo(w * 0.94, -h * 0.94); c.stroke();
  for (let i = 1; i < 3; i++) { c.beginPath(); c.moveTo(0, -h * i / 3); c.lineTo(w, -h * i / 3); c.stroke(); }
  // the side's frame: a batten at each end
  c.save(); c.clip(side); c.strokeStyle = css(k.woodDark, sideLit ? 0.5 : 0.7); c.lineWidth = Math.max(2, dx * 0.16);
  for (const u of [0.12, 0.88]) { c.beginPath(); c.moveTo(w + dx * u, -h - dy * u); c.lineTo(w + dx * u, -dy * u); c.stroke(); }
  c.restore();
  // edges of light: the frame's top rail, the top's front edge, and the corner between the front and a lit side
  c.strokeStyle = css(lit, 0.6); c.lineWidth = lw; c.beginPath(); c.moveTo(w * 0.05, -h + h * 0.05); c.lineTo(w * 0.95, -h + h * 0.05); c.stroke();
  c.strokeStyle = css(k.beamLit, 0.75); c.lineWidth = lw * 1.3; c.beginPath(); c.moveTo(0, -h); c.lineTo(w, -h); if (sideLit) c.lineTo(w, 0); else { c.moveTo(0, -h); c.lineTo(0, -h * 0.02); } c.stroke();
  c.strokeStyle = css(k.beamLit, 0.5); c.beginPath(); c.moveTo(w, -h); c.lineTo(w + dx, -h - dy); c.stroke();
  c.fillStyle = css(k.metalLit, 0.7); for (const [nx, ny] of [[0.08, 0.08], [0.92, 0.08], [0.08, 0.92], [0.92, 0.92]] as const) c.fill(ell(w * nx, -h + h * ny, Math.max(1, w * 0.012), Math.max(1, w * 0.012)));
}
/** A conveyor belt on legs, origin its left end's top; w long: the belt's top run and its end drums, a rail with
 * roller ends along its side, legs with a lit edge and feet. The belt's moving dashes: conveyorDashes (live). */
export function paintConveyor(c: C2, R: Rig, w: number, o: { h?: number } = {}) {
  const k = R.c, h = o.h ?? 120, frame = k.metal, dark = mixs(k.metal, k.rackGroove, 0.6), lit = k.metalLit, right = R.L[0] > 0;
  // the legs (a lit edge toward the light, the belt's shadow at their top), their feet, the brace between them (on a
  // belt under 190 px the end legs' feet and the shadows under them stop at the belt's ends)
  for (const x of [w * 0.08, w * 0.5, w * 0.92]) {
    c.fillStyle = css(k.rackGroove, 0.3); c.fill(ell(x, h - 1, Math.min(15, x, w - x), 2.5));
    c.fillStyle = lgrad(c, x - 6, 0, x + 6, 0, right ? [[0, mixs(dark, k.rackGroove, 0.4)], [0.6, dark], [1, mixs(dark, frame, 0.6)]] : [[0, mixs(dark, frame, 0.6)], [0.4, dark], [1, mixs(dark, k.rackGroove, 0.4)]]); c.fillRect(x - 6, 22, 12, h - 22);
    c.fillStyle = css(lit, 0.4); c.fillRect(right ? x + 4.5 : x - 6, 26, 1.5, h - 26);
    c.fillStyle = lgrad(c, 0, 26, 0, 46, [[0, css(k.rackGroove, 0.6)], [1, css(k.rackGroove, 0)]]); c.fillRect(x - 6, 26, 12, 20);
    c.fillStyle = mixs(dark, frame, 0.4); c.fill(rr(Math.max(0, x - 10), h - 5, Math.min(w, x + 10) - Math.max(0, x - 10), 5, 1.5));
  }
  c.fillStyle = dark; c.fillRect(w * 0.08, h * 0.7, w * 0.84, 8);
  c.fillStyle = css(lit, 0.35); c.fillRect(w * 0.08, h * 0.7, w * 0.84, 1.5);
  c.fillStyle = css(k.rackGroove, 0.45); c.fillRect(w * 0.08, h * 0.7 + 6, w * 0.84, 2);
  // the belt: a loop round two end drums, its top run lighter
  const belt = mixs(k.device, k.rackGroove, 0.3);
  c.fillStyle = belt; c.fill(rr(0, 0, w, 22, 11));
  c.fillStyle = lgrad(c, 0, 0, 0, 9, [[0, mixs(belt, lit, 0.22)], [1, mixs(belt, lit, 0.06)]]); c.fill(rr(0, 0, w, 9, [11, 11, 3, 3]));
  for (const x of [11, w - 11]) {
    c.fillStyle = dark; c.fill(ell(x, 10.5, 8, 8));
    c.fillStyle = frame; c.fill(ell(x, 10.5, 5.6, 5.6));
    c.fillStyle = lit; c.fill(ell(x - 1.22, 9, 2.44, 2.44));
  }
  c.fillStyle = css(lit, 0.3); c.fillRect(11, 0, w - 22, 1);
  // the rail along its side: a lit top edge, a face, a shadow along its foot; the rollers' ends on it
  c.fillStyle = lgrad(c, 0, 14, 0, 26, [[0, mixs(frame, lit, 0.3)], [0.4, frame], [1, mixs(frame, k.rackGroove, 0.4)]]); c.fillRect(0, 14, w, 12);
  c.fillStyle = css(lit, 0.8); c.fillRect(0, 14, w, 2);
  c.fillStyle = css(k.rackGroove, 0.5); c.fillRect(0, 24, w, 2);
  for (let x = 11; x < w; x += 44) {
    c.fillStyle = dark; c.fill(ell(x, 20, 7, 7));
    c.strokeStyle = css(lit, 0.35); c.lineWidth = 1; c.beginPath(); c.arc(x, 20, 6.2, 0, TAU); c.stroke();
    c.fillStyle = css(lit, 0.6); c.fill(ell(x - 1.5, 18.5, 2.5, 2.5));
  }
}
/** The belt's dashes, moving at `speed` px/s (live draw), along a conveyor painted at (x, y) with width w: they come
 * up over one end drum and go down over the other, fading there, and never leave the belt. */
export function conveyorDashes(st: Stage, R: Rig, x: number, y: number, w: number, t: number, o: DrawOpts & { speed?: number; k?: number } = {}) {
  const sp = o.speed ?? 60, off = ((t * sp) % 40 + 40) % 40, a0 = 10, a1 = w - 10, fade = 30;
  for (let s = off - 40; s < w; s += 40) {
    const l = Math.max(s + 1, a0), r = Math.min(s + 15, a1);
    if (r - l < 1) continue;
    const m = (l + r) / 2, f = clamp(Math.min(m - a0, a1 - m) / fade), e = f * f * (3 - 2 * f);
    st.rect(x + m, y + 3, r - l, 3, R.c.metalLit, { ...o, alpha: (o.alpha ?? 1) * 0.5 * (o.k ?? 1) * e });
  }
}
/** A press frame (two round columns, a crown, a bed), origin its bottom centre; the ram: paintPressRam. */
export function paintPress(c: C2, R: Rig, w: number, h: number, o: { col?: string } = {}) {
  const k = R.c, col = o.col ?? k.metal, dark = mixs(col, k.rackGroove, 0.55), lit = k.metalLit, right = R.L[0] > 0, cw = w * 0.14;
  // (reference 06's graphite machinery: soft volume on every column, bolts, a narrow highlight where the light falls)
  c.fillStyle = css(k.rackGroove, 0.32); c.fill(ell(right ? -w * 0.03 : w * 0.03, 1, w / 2 + 16, Math.max(3, h * 0.016)));
  for (const x0 of [-w / 2, w / 2 - cw]) {
    // a column: a round bar, its highlight toward the light; the crown's shadow at its top, a collar at each end
    const hi = right ? 0.66 : 0.34;
    c.fillStyle = lgrad(c, x0, 0, x0 + cw, 0, [[0, mixs(dark, k.rackGroove, right ? 0.45 : 0.1)], [hi - 0.3, dark], [hi, mixs(col, lit, 0.3)], [Math.min(1, hi + 0.2), mixs(dark, col, 0.5)], [1, mixs(dark, k.rackGroove, right ? 0.1 : 0.45)]]); c.fillRect(x0, -h, cw, h);
    c.fillStyle = css(lit, 0.3); c.fillRect(x0 + cw * hi - cw * 0.04, -h, cw * 0.08, h);
    c.fillStyle = lgrad(c, 0, -h + 8, 0, -h + 8 + cw * 1.3, [[0, css(k.rackGroove, 0.65)], [1, css(k.rackGroove, 0)]]); c.fillRect(x0, -h + 8, cw, cw * 1.3);
    for (const y of [-h + 8, -34 - cw * 0.3]) { c.fillStyle = mixs(col, dark, 0.3); c.fill(rr(x0 - 3, y, cw + 6, cw * 0.3, 2)); c.fillStyle = css(lit, 0.5); c.fillRect(x0 - 3, y, cw + 6, 1.5); c.fillStyle = css(k.rackGroove, 0.4); c.fillRect(x0 - 3, y + cw * 0.3 - 2, cw + 6, 2); }
  }
  // the crown: a lit top, a face that turns down into shade, bolts, an edge of light at its end toward the light
  c.fillStyle = lgrad(c, 0, -h - 40, 0, -h + 8, [[0, mixs(col, lit, 0.3)], [0.4, col], [1, mixs(col, dark, 0.45)]]); c.fill(rr(-w / 2 - 10, -h - 40, w + 20, 48, 6));
  c.fillStyle = css(lit, 0.8); c.fill(rr(-w / 2 - 10, -h - 40, w + 20, 3.5, [6, 6, 0, 0]));
  c.fillStyle = css(lit, 0.3); c.fillRect(right ? w / 2 + 7 : -w / 2 - 10, -h - 35, 3, 38);
  c.fillStyle = css(k.rackGroove, 0.5); c.fill(rr(-w / 2 - 10, -h + 2, w + 20, 6, [0, 0, 6, 6]));
  for (let i = 0; i < 6; i++) { const bx = -w / 2 + (w * (i + 0.5)) / 6; c.fillStyle = css(dark, 0.9); c.fill(ell(bx, -h - 16, 4, 4)); c.fillStyle = css(lit, 0.6); c.fill(ell(bx - 1, -h - 17, 1.5, 1.5)); }
  // the bed: its top face, its front, the shadow along its foot
  c.fillStyle = lgrad(c, 0, -34, 0, 0, [[0, mixs(dark, col, 0.45)], [1, dark]]); c.fill(rr(-w / 2 - 14, -34, w + 28, 34, 4));
  c.fillStyle = mixs(col, lit, 0.22); c.fill(rr(-w / 2 - 14, -34, w + 28, 7, [4, 4, 0, 0]));
  c.fillStyle = css(lit, 0.6); c.fill(rr(-w / 2 - 14, -34, w + 28, 2, [4, 4, 0, 0]));
  c.fillStyle = css(k.rackGroove, 0.5); c.fill(rr(-w / 2 - 14, -6, w + 28, 6, [0, 0, 4, 4]));
  if (w > 86) {
    for (const side of [-1, 1]) {
      const x = side * w * .322 - w * .11;
      c.fillStyle = dark; c.fill(rr(x, -24, w * .22, 10, 2));
      c.fillStyle = css(lit, .57);
      for (let i = 0; i < 5; i++) c.fillRect(x + w * (.016 + i * .041), -22, w * .011, 6);
    }
  }
  // a lamp on the column
  const lx = w / 2 - w * 0.07, ly = -h + 30;
  c.fillStyle = css(k.led, 0.12); c.fill(ell(lx, ly, 17, 17));
  c.fillStyle = css(k.led, 0.25); c.fill(ell(lx, ly, 11, 11));
  c.fillStyle = k.led; c.fill(ell(lx, ly, 5, 5));
  c.fillStyle = css(k.paper, 0.7); c.fill(ell(lx - 1.3, ly - 1.5, 1.6, 1.6));
}
/** The press's ram (a heavy block on a rod), origin its bottom centre. The rod is cut for the press it works in:
 * `h` is that press's height (default 300), and with the block down on the bed (the ram's origin on the bed's top,
 * 34 px over the press's foot) the rod's end is just inside the crown's underside (2 px into it), so the rod never
 * leaves the crown and runs up through it as the ram rises; or give the rod's length itself (`rod`, default
 * h − 100). A collar ends the rod, so a ram drawn over its press shows a finished end on the crown. */
export function paintPressRam(c: C2, R: Rig, w: number, o: { col?: string; h?: number; rod?: number } = {}) {
  const k = R.c, col = o.col ?? k.metal, dark = mixs(col, k.rackGroove, 0.55), lit = k.metalLit, right = R.L[0] > 0;
  const rod = Math.max(0, o.rod ?? (o.h ?? 300) - 100), rw = w * 0.16, hi = right ? 0.64 : 0.36;
  // the rod: a round bar, a collar at its end and where it enters the block
  if (rod > 0) {
    c.fillStyle = lgrad(c, -rw / 2, 0, rw / 2, 0, [[0, mixs(dark, k.rackGroove, 0.3)], [hi - 0.28, mixs(col, k.rackGroove, 0.4)], [hi, mixs(col, lit, 0.4)], [Math.min(1, hi + 0.22), mixs(col, k.rackGroove, 0.3)], [1, mixs(dark, k.rackGroove, 0.3)]]); c.fillRect(-rw / 2, -60 - rod, rw, rod);
    c.fillStyle = mixs(col, dark, 0.25); c.fill(rr(-rw * 0.72, -60 - rod, rw * 1.44, Math.min(8, rod * 0.2), 2)); c.fill(rr(-rw * 0.8, -74, rw * 1.6, 12, 2));
    c.fillStyle = css(lit, 0.55); c.fillRect(-rw * 0.72, -60 - rod, rw * 1.44, 1.5); c.fillRect(-rw * 0.8, -74, rw * 1.6, 1.5);
  }
  // the block: a lit top edge, a face lighter toward the light, a dark die plate under it
  c.fillStyle = lgrad(c, -w / 2, 0, w / 2, 0, right ? [[0, mixs(col, dark, 0.4)], [0.7, col], [1, mixs(col, lit, 0.16)]] : [[0, mixs(col, lit, 0.16)], [0.3, col], [1, mixs(col, dark, 0.4)]]); c.fill(rr(-w / 2, -64, w, 64, 6));
  c.fillStyle = lgrad(c, 0, -64, 0, -12, [[0, css(lit, 0.12)], [0.4, css(lit, 0)], [1, css(k.rackGroove, 0.25)]]); c.fill(rr(-w / 2, -64, w, 52, [6, 6, 0, 0]));
  c.fillStyle = css(lit, 0.7); c.fill(rr(-w / 2, -64, w, 3, [6, 6, 0, 0]));
  c.fillStyle = css(lit, 0.3); c.fillRect(right ? w / 2 - 3 : -w / 2, -58, 3, 44);
  if (w > 50) {
    c.fillStyle = dark; c.fill(rr(-w * .244, -48, w * .488, 11, 3));
    litMark(c, -w * .19, -44.5, w * .38, 3.6, k.led, .88, .7);
  }
  for (const bx of [-w * 0.36, w * 0.36]) { c.fillStyle = css(dark, 0.9); c.fill(ell(bx, -44, 3.5, 3.5)); c.fillStyle = css(lit, 0.6); c.fill(ell(bx - 1, -45, 1.3, 1.3)); }
  c.fillStyle = mixs(dark, k.rackGroove, 0.5); c.fill(rr(-w / 2, -12, w, 12, [0, 0, 6, 6]));
  c.fillStyle = css(lit, 0.25); c.fillRect(-w / 2 + 4, -12, w - 8, 1.2);
}
/** Shelves of molds (rounded trays with a shape pressed in them), origin top-left; n rows: a back panel dark under
 * each shelf, boards with a lit edge and a shadow under them, posts at the ends, trays in three values. */
export function paintMoldShelf(c: C2, R: Rig, w: number, h: number, o: { rows?: number; seed?: number } = {}) {
  const k = R.c, rows = o.rows ?? 3, rnd = mulberry32(o.seed ?? 5), rh = h / rows, back = mixs(k.woodDark, k.rackGroove, 0.3), right = R.L[0] > 0;
  /** What a shape keeps when itself, moved by (dx, dy), is taken out of it: a crescent along one side of its own
   * outline (a rim, the wall of a hollow), whatever the shape. */
  const crescent = (p: Path2D, dx: number, dy: number, col: string) => { const both = new Path2D(); both.addPath(p); both.addPath(p, new DOMMatrix().translate(dx, dy)); c.save(); c.clip(p); c.fillStyle = col; c.fill(both, 'evenodd'); c.restore(); };
  c.fillStyle = back; c.fillRect(0, 0, w, h);
  for (let r = 0; r < rows; r++) {
    const y = r * rh;
    // the bay: dark under the shelf above, a little light low on the back panel
    c.fillStyle = lgrad(c, 0, y, 0, y + rh - 10, [[0, css(k.rackGroove, 0.6)], [0.4, css(k.rackGroove, 0.15)], [1, css(k.wood, 0.14)]]); c.fillRect(0, y, w, rh - 10);
    for (let x = 10; x < w - 60; x += 70 + rnd() * 10) {
      const mw = 56, mh = rh * 0.5, my = y + rh - 10 - mh;
      // a tray: its shadow on the shelf, a face lighter along its top, a lit rim, the shape pressed in it
      c.fillStyle = css(k.rackGroove, 0.4); c.fill(rr(x + (right ? -4 : 4), my + 3, mw, mh - 3, 8));
      const tray = rr(x, my, mw, mh, 8), face = mixs(k.metal, k.metalLit, 0.22), hollow = mixs(k.metal, k.rackGroove, 0.5);
      c.fillStyle = lgrad(c, 0, my, 0, my + mh, [[0, mixs(k.metal, k.metalLit, 0.42)], [0.35, face], [1, mixs(k.metal, k.rackGroove, 0.2)]]); c.fill(tray);
      crescent(tray, 0, 1.8, css(k.metalLit, 0.7));
      const s = Math.floor(rnd() * 3), cav = new Path2D(), cx = x + mw / 2, cy = my + mh / 2;
      if (s === 0) cav.ellipse(cx, cy, mw * 0.28, mh * 0.28, 0, 0, TAU);
      else if (s === 1) cav.roundRect(x + mw * 0.25, my + mh * 0.25, mw * 0.5, mh * 0.5, 3);
      else { cav.moveTo(cx, my + mh * 0.18); cav.lineTo(x + mw * 0.78, my + mh * 0.8); cav.lineTo(x + mw * 0.22, my + mh * 0.8); cav.closePath(); }
      // the hollow keeps its whole outline in the deep tone; its depth is drawn inside it, along its own edges: the
      // wall under the edge toward the light in shadow, the floor's far edge catching the light
      const dH = mh * (s === 2 ? 0.62 : s === 1 ? 0.5 : 0.56), sx = (right ? 1 : -1) * dH * 0.06;
      c.fillStyle = hollow; c.fill(cav);
      crescent(cav, -sx, dH * 0.14, css(k.rackGroove, 0.55));
      crescent(cav, sx, -dH * 0.18, mixs(k.metal, k.rackGroove, 0.28));
    }
    // the shelf board: a lit top edge, a face, its shadow line
    c.fillStyle = lgrad(c, 0, y + rh - 10, 0, y + rh, [[0, mixs(k.wood, k.beamLit, 0.3)], [1, mixs(k.wood, k.woodDark, 0.3)]]); c.fillRect(0, y + rh - 10, w, 10);
    c.fillStyle = css(k.beamLit, 0.7); c.fillRect(0, y + rh - 10, w, 2);
    c.fillStyle = css(k.rackGroove, 0.4); c.fillRect(0, y + rh - 2, w, 2);
  }
  // the posts at its ends (the one toward the light lit on its inner edge), the top board
  for (const x of [0, w - 7]) { c.fillStyle = mixs(k.wood, k.woodDark, 0.45); c.fillRect(x, 0, 7, h); c.fillStyle = css(k.beamLit, 0.4); c.fillRect((x === 0) === right ? x + 5.5 : x, 0, 1.5, h); }
  c.fillStyle = mixs(k.wood, k.woodDark, 0.3); c.fillRect(0, 0, w, 5); c.fillStyle = css(k.beamLit, 0.5); c.fillRect(0, 0, w, 1.5);
}
export interface Cog {
  center: Pt;
  n: number;
  /** Tip and root radii. Leave room for r on all sides of the bake. */
  r: number;
  root: number;
}

/** Mesh two illustrated gears on fixed axles. Bake each wheel once
 * with paintGear. Send the first wheel's angle to follow each frame.
 * The second turns with the correct sign, speed and tooth phase. */
export function gearPair(a: Pt, b: Pt, n = 12, m = n) {
  const dx = b[0] - a[0], dy = b[1] - a[1], distance = Math.hypot(dx, dy);
  if (!(distance > 0 && Number.isFinite(distance))) throw Error('Place the two gear centres apart');
  if (!(Number.isInteger(n) && Number.isInteger(m) && Math.min(n, m) >= 6)) throw Error('Use whole counts of six or more teeth');
  // The pitch circles touch. Keep the same tooth depth on both
  // wheels with a little room in the valley for the passing tip.
  const unit = distance / (n + m), line = Math.atan2(dy, dx);
  const cog = (center: Pt, count: number): Cog => ({ center, n: count, r: unit * (count + .75), root: unit * (count - .9) });
  return {
    first: cog(a, n), second: cog(b, m),
    // A tip sits at 3/4 pitch, a valley at 1/4. At the bearing
    // between the axles their phases always sum to a whole pitch.
    follow: (angle: number) => line + Math.PI + (line - angle) * (n / m),
  };
}

/** A cog of radius r with n teeth, origin its centre (spin it live: st.sprite(art, x, y, { rot: t * w })). Its shading
 * is in rings, the same all the way round, so it holds as the cog turns; the holes in its web show the turning. */
export function paintGear(c: C2, R: Rig, size: number | Cog, o: { n?: number; col?: string } = {}) {
  const gear = typeof size === 'number' ? undefined : size;
  const r = typeof size === 'number' ? size : size.r, root = gear?.root ?? r * .84;
  const k = R.c, n = gear?.n ?? o.n ?? 12, col = o.col ?? k.metal, dark = mixs(col, k.rackGroove, 0.45), lit = k.metalLit;
  // the teeth: flat tips, flanks that slant (a tooth a little wider at its root than the gap beside it)
  const p = new Path2D(), da = TAU / (n * 2), tipIn = da * 0.14, rootIn = da * 0.1;
  for (let i = 0; i < n * 2; i++) { const a0 = i * da, tip = i % 2 === 1, s = tip ? tipIn : rootIn; p.arc(0, 0, tip ? r : root, a0 + s, a0 + da - s); }
  p.closePath();
  c.fillStyle = rgrad(c, 0, 0, r, [[0.6, mixs(col, lit, 0.12)], [0.84, col], [1, mixs(col, lit, 0.06)]]); c.fill(p);
  if (gear) { c.save(); c.clip(p); }
  c.strokeStyle = css(k.rackGroove, 0.22); c.lineWidth = Math.max(1, r * 0.016); c.stroke(p);
  c.strokeStyle = css(lit, 0.3); c.lineWidth = Math.max(1, r * 0.018); c.beginPath(); c.arc(0, 0, Math.min(r * .8, root * .96), 0, TAU); c.stroke();
  // the recess, the web with its holes, the hub and the shaft's hole
  c.fillStyle = dark; c.fill(ell(0, 0, r * 0.62, r * 0.62));
  c.fillStyle = rgrad(c, 0, 0, r * 0.5, [[0.3, mixs(col, lit, 0.14)], [1, mixs(col, k.rackGroove, 0.12)]]); c.fill(ell(0, 0, r * 0.5, r * 0.5));
  c.strokeStyle = css(lit, 0.6); c.lineWidth = Math.max(1.5, r * 0.03); c.beginPath(); c.arc(0, 0, r * 0.5, 0, TAU); c.stroke();
  if (r > 26) {
    c.save(); c.clip(p);
    c.strokeStyle = css(lit, .38); c.lineWidth = r * .042; c.stroke(p);
    c.strokeStyle = css(lit, .58); c.lineWidth = Math.max(1, r * .017);
    c.stroke(ell(0, 0, r * .64, r * .64));
    c.restore();
  }
  const holes = n >= 10 ? 6 : 4;
  for (let i = 0; i < holes; i++) { const a = (i / holes) * TAU + 0.3, hx = Math.cos(a) * r * 0.34, hy = Math.sin(a) * r * 0.34; c.fillStyle = mixs(col, k.rackGroove, 0.65); c.fill(ell(hx, hy, r * 0.085, r * 0.085)); c.strokeStyle = css(lit, 0.25); c.lineWidth = Math.max(1, r * 0.014); c.beginPath(); c.arc(hx, hy, r * 0.085, 0, TAU); c.stroke(); }
  c.fillStyle = mixs(col, lit, 0.3); c.fill(ell(0, 0, r * 0.2, r * 0.2));
  c.strokeStyle = css(k.rackGroove, 0.5); c.lineWidth = Math.max(1, r * 0.02); c.beginPath(); c.arc(0, 0, r * 0.2, 0, TAU); c.stroke();
  c.fillStyle = mixs(col, k.rackGroove, 0.7); c.fill(ell(0, 0, r * 0.1, r * 0.1));
  if (gear) c.restore();
}

// ------------------------------------------------------------------------------------------------------------
// The computing hall: what fills it, with its lights on
// ------------------------------------------------------------------------------------------------------------
export interface RackWallOpts {
  x: number; y: number; w: number; h: number;
  /** columns of cabinets (default one about every 70 px) and rows (default: cabinets about 1.25 times as tall as wide) */
  cols?: number; rows?: number;
  far?: number;
  /** the amber share of the unit lights and the share of units lit (as on the tower; defaults 0.25 and 0.85) */
  warm?: number; density?: number;
  /** the share of bays that are a fan housing (default 0.1; 0 none) */
  fans?: number;
  /** the slab over it and the plinth under it, px tall (defaults about 5 % and 4 % of h; 0 none) */
  slab?: number; foot?: number;
  /** the side the light comes from: 'right' (default) or 'left' */
  lit?: 'left' | 'right';
  /** a far wall's foot fades into the rig's pale mist, by `far` (default false) */
  mist?: boolean;
  seed?: number;
}
/** A straight wall of rack cabinets between two slabs (the hall's walls, a row of racks down an aisle): the tower's
 * cabinets on a flat face, steel pilasters between the columns, the slab's shadow along the top, the plinth sinking
 * to the floor. Returns where its bays and their lights are. */
export function paintRackWall(c: C2, R: Rig, o: RackWallOpts): CylData {
  const far = clamp(o.far ?? 0), T = tonesOf(R, far), seed = o.seed ?? 7, right = (o.lit ?? 'right') === 'right';
  const cols = Math.max(1, Math.round(o.cols ?? o.w / 70)), warm = o.warm ?? 0.25, dens = o.density ?? 0.85, fans = o.fans ?? 0.1;
  const slab = o.slab ?? clamp(o.h * 0.05, 6, 22), foot = o.foot ?? clamp(o.h * 0.04, 5, 18);
  const pil = (o.w / cols) * 0.2, bw = (o.w - pil * (cols + 1)) / cols, gap = clamp(bw * 0.09, 2, 6);
  const yA = o.y + slab + clamp(bw * 0.1, 3, 8), yB = o.y + o.h - foot - clamp(bw * 0.08, 2, 6);
  const rows = Math.max(1, Math.round(o.rows ?? (yB - yA + gap) / (bw * 1.25 + gap))), cabH = (yB - yA - (rows - 1) * gap) / rows;
  const lod = bw < 10 ? 0 : far < 0.4 && bw >= 24 ? 2 : 1;
  // a flat face: a gentle ramp toward the light (no core shadow: it does not turn away)
  const vAt = (px: number) => { const u = clamp((px - o.x) / o.w); return 0.3 + 0.55 * (right ? u : 1 - u); };
  const data: CylData = { bays: [], lights: [] }, lights: (() => void)[] = [];
  c.save();
  c.fillStyle = lgrad(c, o.x, 0, o.x + o.w, 0, [[0, turned(T, vAt(o.x))], [1, turned(T, vAt(o.x + o.w))]]); c.fillRect(o.x, o.y, o.w, o.h);
  for (let p = 0; p <= cols; p++) {
    const xa = o.x + p * (bw + pil), v = vAt(xa + pil / 2);
    const casing = mixs(turned(T, v), steelAt(T, v), .24 + .22 * v);
    c.fillStyle = lgrad(c, xa, 0, xa + pil, 0,
      [[0, mixs(T.deep, casing, .73)], [.28, casing], [.81, mixs(casing, T.steelLit, .11)], [1, casing]]);
    c.fillRect(xa, o.y, pil, o.h);
    if (pil > 14 && far < .44) for (let j = 1; j < rows; j++) {
      const y = yA + j * (cabH + gap) - gap / 2;
      c.fillStyle = css(T.deep, .62); c.fillRect(xa, y, pil, 2);
      c.fillStyle = css(T.steelLit, .48);
      c.fill(ell(xa + pil * .5, y - 5, 1.3, 1.3));
      c.fill(ell(xa + pil * .5, y + 7, 1.3, 1.3));
    }
    c.fillStyle = css(T.steelLit, 0.12 + 0.4 * v); c.fillRect(right ? xa + pil - 1.6 : xa, o.y, 1.6, o.h);
    c.fillStyle = css(T.deep, 0.4); c.fillRect(right ? xa : xa + pil - 1, o.y, 1, o.h);
  }
  if (cabH >= 8) for (let j = 0; j < cols; j++) for (let r = 0; r < rows; r++) {
    const q = mulberry32(seed * 7919 + j * 97 + r * 13 + 5), xa = o.x + pil + j * (bw + pil), yT = yA + r * (cabH + gap), v = vAt(xa + bw / 2), face = turned(T, v);
    const fan = lod > 0 && q() < fans && cabH >= bw * 0.8;
    const { marks, dots, off } = paintCabinet(c, T, q, { x: xa, y: yT, w: bw, h: cabH, w0: bw, lod, fan, frame: mixs(face, steelAt(T, v), lod === 2 ? 0.16 : 0.12), plate: mixs(T.deep, face, 0.4), v, dens, warm });
    data.bays.push({ x: xa, y: yT, w: bw, h: cabH, kind: fan ? 'fan' : 'rack' }); noteLights(data, T, marks, dots, undefined, off);
    lights.push(() => { for (const [mx, my, mw, mh, col] of marks) litMark(c, mx, my, mw, mh, col, 1, lod === 0 ? 0 : 1); for (const [mx, my, mw, mh, col] of dots) litMark(c, mx, my, mw, mh, col, 1, 0.8); });
  }
  // the slab over it (steel, a lit edge, its shadow on the wall) and the plinth (darker toward the floor)
  if (slab > 0) {
    c.fillStyle = lgrad(c, 0, o.y + slab, 0, o.y + slab * 2.2, [[0, css(T.deep, 0.55)], [1, css(T.deep, 0)]]); c.fillRect(o.x, o.y + slab, o.w, slab * 1.2);
    c.fillStyle = lgrad(c, o.x, 0, o.x + o.w, 0, [[0, mixs(turned(T, vAt(o.x)), steelAt(T, vAt(o.x)), 0.6)], [1, mixs(turned(T, vAt(o.x + o.w)), steelAt(T, vAt(o.x + o.w)), 0.6)]]); c.fillRect(o.x, o.y, o.w, slab);
    c.fillStyle = css(T.steelLit, 0.9); c.fillRect(o.x, o.y, o.w, 1.8);
    c.fillStyle = css(T.deep, 0.5); c.fillRect(o.x, o.y + slab - 1.2, o.w, 1.2);
  }
  if (foot > 0) {
    c.fillStyle = lgrad(c, 0, o.y + o.h - foot, 0, o.y + o.h, [[0, mixs(T.body, T.steelSh, 0.5)], [1, mixs(T.shade, T.deep, 0.5)]]); c.fillRect(o.x, o.y + o.h - foot, o.w, foot);
    c.fillStyle = css(T.steelLit, 0.4); c.fillRect(o.x, o.y + o.h - foot, o.w, 1.4);
  }
  if (o.mist && far > 0.04) { c.fillStyle = lgrad(c, 0, o.y + o.h * 0.76, 0, o.y + o.h, [[0, css(T.mist, 0)], [1, css(T.mist, 0.7 * far)]]); c.fillRect(o.x, o.y + o.h * 0.76, o.w, o.h * 0.24); }
  for (const fn of lights) fn();
  c.restore();
  return data;
}
/** A free-standing rack at three-quarter, origin its bottom-left front corner (as the crate's): a front of cabinets,
 * a top, a side a step off the front (the lighter of the two when it faces the rig's light) with vent slots, a strip
 * of light down the front's edge, a contact shadow. Returns where its bays and their lights are. */
export function paintRack(c: C2, R: Rig, w: number, h: number, o: { d?: number; rows?: number; warm?: number; density?: number; strip?: 'amber' | 'cyan' | 'none'; far?: number; seed?: number } = {}): CylData {
  const far = clamp(o.far ?? 0), T = tonesOf(R, far), k = R.c, d = o.d ?? w * 0.32, dx = d * 0.6, dy = d * 0.45, sideLit = R.L[0] > 0.2;
  const m = clamp(w * 0.07, 3, 10), bw = w - 2 * m, gap = clamp(bw * 0.07, 2, 5), top0 = -h + m, rows = Math.max(1, Math.round(o.rows ?? (h - 2 * m + gap) / (bw * 1.1 + gap))), cabH = (h - 2 * m - m * 0.6 - (rows - 1) * gap) / rows;
  const lod = bw < 10 ? 0 : far < 0.4 && bw >= 24 ? 2 : 1, vF = sideLit ? 0.42 : 0.7, front = turned(T, vF), data: CylData = { bays: [], lights: [] }, lights: (() => void)[] = [];
  c.save();
  c.fillStyle = css(k.rackGroove, 0.36); c.fill(ell(w * 0.55 + dx * 0.3 - (sideLit ? w * 0.08 : -w * 0.03), 1, w * 0.64, Math.max(3, w * 0.05)));
  // the front, a touch lighter toward the light, darker at its foot
  c.fillStyle = lgrad(c, 0, 0, w, 0, sideLit ? [[0, mixs(front, T.shade, 0.5)], [1, front]] : [[0, mixs(front, T.lit, 0.3)], [1, mixs(front, T.shade, 0.3)]]); c.fillRect(0, -h, w, h);
  for (let r = 0; r < rows; r++) {
    const q = mulberry32((o.seed ?? 5) * 7919 + r * 13 + 5), yT = top0 + r * (cabH + gap);
    const { marks, dots, off } = paintCabinet(c, T, q, { x: m, y: yT, w: bw, h: cabH, w0: bw, lod, fan: false, frame: mixs(front, steelAt(T, vF), 0.2), plate: mixs(T.deep, front, 0.4), v: vF, dens: o.density ?? 0.6, warm: o.warm ?? 0.25 });
    data.bays.push({ x: m, y: yT, w: bw, h: cabH, kind: 'rack' }); noteLights(data, T, marks, dots, undefined, off);
    lights.push(() => { for (const [mx, my, mw, mh, col] of marks) litMark(c, mx, my, mw, mh, col, 1, lod === 0 ? 0 : 1); for (const [mx, my, mw, mh, col] of dots) litMark(c, mx, my, mw, mh, col, 1, 0.8); });
  }
  c.fillStyle = lgrad(c, 0, -h * 0.14, 0, 0, [[0, css(T.deep, 0)], [1, css(T.deep, 0.45)]]); c.fillRect(0, -h * 0.14, w, h * 0.14);
  // the top (the lightest) and the side, with its vent slots
  const top = new Path2D(); top.moveTo(0, -h); top.lineTo(dx, -h - dy); top.lineTo(w + dx, -h - dy); top.lineTo(w, -h); top.closePath();
  const side = new Path2D(); side.moveTo(w, -h); side.lineTo(w + dx, -h - dy); side.lineTo(w + dx, -dy); side.lineTo(w, 0); side.closePath();
  c.fillStyle = mixs(T.lit, T.steel, 0.45); c.fill(top);
  c.fillStyle = sideLit ? lgrad(c, w, 0, w + dx, 0, [[0, mixs(T.lit, T.steel, 0.3)], [1, mixs(T.lit, T.body, 0.4)]]) : lgrad(c, w, 0, w + dx, 0, [[0, T.shade], [1, mixs(T.shade, T.deep, 0.4)]]); c.fill(side);
  c.save(); c.clip(side);
  c.strokeStyle = css(T.deep, sideLit ? 0.4 : 0.6); c.lineWidth = Math.max(1.2, h * 0.008);
  for (let i = 0; i < 6; i++) { const y = -h * (0.86 - i * 0.045); c.beginPath(); c.moveTo(w + dx * 0.2, y - dy * 0.2); c.lineTo(w + dx * 0.8, y - dy * 0.8); c.stroke(); }
  c.fillStyle = lgrad(c, 0, -h * 0.2, 0, 0, [[0, css(T.deep, 0)], [1, css(T.deep, 0.45)]]); c.fillRect(w, -h * 0.2 - dy, dx, h * 0.2 + dy);
  c.restore();
  // edges of light: the top's front edge, the corner between the front and the side
  c.strokeStyle = css(T.steelLit, 0.85); c.lineWidth = Math.max(1.2, w * 0.012); c.beginPath(); c.moveTo(0, -h); c.lineTo(w, -h); c.lineTo(w + dx, -h - dy); c.stroke();
  c.strokeStyle = css(T.steelLit, sideLit ? 0.5 : 0.25); c.beginPath(); c.moveTo(w, -h); c.lineTo(w, 0); c.stroke();
  // the strip of light down the front's edge
  if ((o.strip ?? 'amber') !== 'none') { const col = (o.strip ?? 'amber') === 'amber' ? T.amber : T.cyan, sw = clamp(w * 0.018, 1.4, 3); lights.push(() => litMark(c, w - m * 0.5 - sw / 2, -h + m * 1.2, sw, h - m * 2.6, col, 0.9)); }
  for (const fn of lights) fn();
  c.restore();
  return data;
}
/** A module hung from above (the hall's hanging racks), origin its bottom-left front corner: a box with a front of
 * unit lights, a top, a side lit a good step over the front, the rods it hangs by (they rise `rods` px above its
 * top: bake that much room over it), and the glow it throws under itself. Set below for
 * a low camera. The far edge of its base then sits .45 * d below the near one. */
export function paintHangModule(c: C2, R: Rig, w: number, h: number, o: { d?: number; rods?: number; below?: boolean; glow?: boolean; light?: string; warm?: number; density?: number; far?: number; seed?: number } = {}): CylData {
  const far = clamp(o.far ?? 0), T = tonesOf(R, far), glow = farTone(R, o.light ?? R.c.slot, far, true), d = o.d ?? w * 0.3, dx = d * 0.6, dy = d * (o.below ? -.45 : .45), rods = o.rods ?? h * 0.8, sideLit = R.L[0] > -0.2;
  const m = clamp(Math.min(w, h) * 0.1, 3, 9), front = turned(T, 0.42), data: CylData = { bays: [], lights: [] }, lights: (() => void)[] = [];
  c.save();
  // the rods: the back pair first (behind the box)
  const rod = (x: number, y: number) => { c.fillStyle = steelAt(T, 0.3); c.fillRect(x - 1.2, y - rods, 2.4, rods); c.fillStyle = css(T.steelLit, 0.5); c.fillRect(x + 0.4, y - rods, 0.8, rods); };
  rod(dx + w * 0.14, -h - dy); rod(dx + w * 0.86, -h - dy);
  // the glow it throws beneath it
  if (o.glow ?? true) { c.save(); c.translate(w / 2 + dx * 0.4, 3 - Math.min(0, dy)); c.scale(1, 0.3); c.fillStyle = rgrad(c, 0, 0, w * 0.72, [[0, css(glow, 0.5)], [0.4, css(glow, 0.2)], [1, css(glow, 0)]]); c.fill(ell(0, 0, w * 0.72, w * 0.72)); c.restore(); }
  // the front, its unit lights (one cabinet across it), the under edge lit by its own glow
  c.fillStyle = lgrad(c, 0, -h, 0, 0, [[0, mixs(front, T.lit, 0.25)], [1, mixs(front, T.shade, 0.4)]]); c.fillRect(0, -h, w, h);
  { const q = mulberry32((o.seed ?? 3) * 7919 + 5), bw = w - 2 * m, cabH = h - 2 * m, lod = bw < 10 ? 0 : far < 0.4 && bw >= 24 ? 2 : 1;
    const { marks, dots, off } = paintCabinet(c, T, q, { x: m, y: -h + m, w: bw, h: cabH, w0: Math.min(bw, cabH * 1.6), lod, fan: false, frame: mixs(front, steelAt(T, 0.5), 0.22), plate: mixs(T.deep, front, 0.4), v: 0.5, dens: o.density ?? 0.75, warm: o.warm ?? 0.25 });
    data.bays.push({ x: m, y: -h + m, w: bw, h: cabH, kind: 'rack' }); noteLights(data, T, marks, dots, undefined, off);
    lights.push(() => { for (const [mx, my, mw, mh, col] of marks) litMark(c, mx, my, mw, mh, col, 1, lod === 0 ? 0 : 1); for (const [mx, my, mw, mh, col] of dots) litMark(c, mx, my, mw, mh, col, 1, 0.8); }); }
  // its base plate, lit (the light it throws down starts here), and that light climbing the front a little
  if (o.glow ?? true) { const bp = clamp(h * 0.05, 2.2, 5); c.fillStyle = lgrad(c, 0, -h * 0.26, 0, 0, [[0, css(glow, 0)], [1, css(glow, 0.26)]]); c.fillRect(0, -h * 0.26, w, h * 0.26); lights.push(() => { litMark(c, 0, -bp, w, bp, mixs(glow, R.c.paper, 0.3), 1, 1.4); c.fillStyle = css(glow, 0.75); c.beginPath(); c.moveTo(w, -bp); c.lineTo(w + dx, -bp - dy); c.lineTo(w + dx, -dy); c.lineTo(w, 0); c.closePath(); c.fill(); }); }
  // Hide the top when the viewer looks up. Rails and the light
  // underneath recede with the side of the rack.
  if (o.below && dy < 0 && w > 2.7 * m) {
    c.save();
    c.transform(1, 0, dx, -dy, 0, 0);
    c.fillStyle = lgrad(c, 0, 0, 0, 1, [[0, T.steel], [.5, T.lit], [1, T.shade]]);
    c.fillRect(0, 0, w, 1);
    c.fillStyle = T.deep;
    c.fillRect(m, .21, w - 2 * m, .59);
    c.fillStyle = o.glow === false ? T.steel : mixs(glow, R.c.paper, .37);
    c.fillRect(m * 1.35, .34, w - m * 2.7, .19);
    c.restore();
  } else {
    c.fillStyle = mixs(T.lit, T.steel, .4);
    c.beginPath(); c.moveTo(0, -h); c.lineTo(dx, -h - dy); c.lineTo(w + dx, -h - dy);
    c.lineTo(w, -h); c.closePath(); c.fill();
  }
  c.fillStyle = sideLit ? lgrad(c, 0, -h - dy, 0, 0, [[0, mixs(T.steel, T.steelLit, 0.3)], [1, mixs(T.lit, T.steel, 0.5)]]) : T.shade;
  c.beginPath(); c.moveTo(w, -h); c.lineTo(w + dx, -h - dy); c.lineTo(w + dx, -dy); c.lineTo(w, 0); c.closePath(); c.fill();
  c.strokeStyle = css(T.steelLit, 0.9); c.lineWidth = Math.max(1.2, w * 0.012); c.beginPath(); c.moveTo(0, -h); c.lineTo(w, -h); c.lineTo(w + dx, -h - dy); c.stroke();
  c.strokeStyle = css(T.deep, 0.4); c.lineWidth = 1; c.beginPath(); c.moveTo(w, -h); c.lineTo(w, 0); c.stroke();
  // the front pair of rods, each on a small foot plate
  for (const x of [w * .14, w * .86]) {
    const y = -h - Math.max(0, dy) * .25;
    rod(x + dx * .25, y);
    c.fillStyle = steelAt(T, .6); c.fillRect(x + dx * .25 - 3.5, y - 1.5, 7, 2.5);
  }
  for (const fn of lights) fn();
  c.restore();
  return data;
}
export interface HallRingOpts {
  cx: number; cy: number; rx: number; ry: number;
  /** the height of its faces and the band's width across (defaults about 10 % and 16 % of rx) */
  th?: number; band?: number;
  far?: number;
  /** the light on its inner face and along its inner edge (default the rig's cyan, R.c.slot) */
  light?: string;
  /** a smaller ring hung under it, its size as a share of this one (default 0.6; 0 none) */
  second?: number;
  /** Columns reflected in the inner wall, like paintPlatform. */
  reflections?: Reflections;
  seed?: number;
}
/** A ring overhead, seen from below (the ring over the hall): the upper arc is its near side. A pale steel under
 * face that turns to the light, the hall's light as a thin strip round its inner lip in a narrow glow, the inner wall
 * across the opening in shadow (the opening itself stays open: what is behind shows), a dark outer face over the
 * near arc with a row of small lights; and a smaller ring hung under it by rods. Its box: from cy − ry − th (the
 * outer face's top) down to the smaller ring's lowest point (about cy + ry·(0.5 + second) + th). */
export function paintHallRing(c: C2, R: Rig, o: HallRingOpts) {
  const far = clamp(o.far ?? 0), T = tonesOf(R, far), light = farTone(R, o.light ?? R.c.slot, far, true), pale = mixs(light, R.c.paper, 0.45), rnd = mulberry32(o.seed ?? 5);
  const one = (cx: number, cy: number, rx: number, ry: number, th: number, band: number) => {
    const ix = rx - band, iy = ry * (ix / rx), X0 = cx - rx, X1 = cx + rx, lights: (() => void)[] = [];
    const across = (f: (v: number) => string) => lgrad(c, X0, 0, X1, 0, TURN.map(([u, v]) => [u, f(v)] as [number, string]));
    // the lip's glow inside the opening: narrow, gone within half a band of the lip
    c.save(); c.translate(cx, cy); c.scale(1, ry / rx);
    { const r0 = Math.max(0, ix - band * 0.5); c.fillStyle = rgrad(c, 0, 0, ix, [[0, css(light, 0)], [1, css(light, 0.18)]], r0); c.fill(ell(0, 0, ix, ix)); }
    c.restore();
    // the outer face, over the near (upper) arc: dark, turning to the light, a steel edge along its top, small lights
    const outer = new Path2D(); outer.moveTo(cx - rx, cy); outer.ellipse(cx, cy, rx, ry, 0, Math.PI, TAU); outer.lineTo(cx + rx, cy - th); outer.ellipse(cx, cy - th, rx, ry, 0, TAU, Math.PI, true); outer.closePath();
    c.fillStyle = across((v) => mixs(turned(T, v * 0.7), T.deep, 0.25)); c.fill(outer);
    c.strokeStyle = across((v) => css(steelAt(T, 0.3 + 0.7 * v), 0.9)); c.lineWidth = Math.max(1.2, th * 0.07); c.beginPath(); c.ellipse(cx, cy - th, rx, ry, 0, Math.PI, TAU); c.stroke();
    if (th >= 10) {
      const n = Math.max(6, Math.round(rx / 22)), mh = clamp(th * 0.14, 1.6, 3.4);
      for (let i = 0; i < n; i++) {
        const a = Math.PI + ((i + 0.5) / n) * Math.PI, sq = Math.abs(Math.sin(a)), x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry - th * (0.35 + 0.3 * rnd()), on = rnd() < 0.62, warm = rnd() < 0.4, len = (6 + 9 * rnd()) * (rx / 300) * (0.25 + 0.75 * sq);
        if (on && sq > 0.2) lights.push(() => litMark(c, x - len / 2, y, len, mh, warm ? T.amber : T.cyan, 0.85, 0.7));
      }
    }
    // the inner wall, seen across the opening on the far side: in shadow, the lip's light on its foot; no taller than
    // a third of the opening, which stays open
    const ih = Math.min(th, iy * 0.66), inner = new Path2D(); inner.moveTo(cx + ix, cy); inner.ellipse(cx, cy, ix, iy, 0, 0, Math.PI); inner.lineTo(cx - ix, cy - ih); inner.ellipse(cx, cy - ih, ix, iy, 0, Math.PI, 0, true); inner.closePath();
    c.save(); c.beginPath(); c.ellipse(cx, cy, ix, iy, 0, 0, TAU); c.clip();
    c.fillStyle = lgrad(c, 0, cy + iy - ih, 0, cy + iy, [[0, T.shade], [0.6, mixs(T.shade, T.body, 0.6)], [1, mixs(T.body, light, 0.35)]]); c.fill(inner);
    if (o.reflections) {
      c.clip(inner);
      // Shallow foreshortening leaves a wide vertical return opposite
      // the viewer. Pick up the floor light and the strip on its lip.
      c.fillStyle = lgrad(c, 0, cy, 0, cy + iy, [
        [0, css(T.steelLit, .58)], [.71, css(T.steelLit, .76)], [1, css(pale, .84)],
      ]);
      c.fillRect(X0, cy - ih, rx * 2, ry + ih);
      reflectedBars(c, cx, cy - ih, rx, ry + ih, o.reflections, .97);
    }
    c.restore();
    // the under face: pale steel that turns to the light, the hall's light spilling in from its inner edge
    const under = new Path2D(); under.ellipse(cx, cy, rx, ry, 0, 0, TAU); under.ellipse(cx, cy, ix, iy, 0, 0, TAU);
    c.fillStyle = across((v) => mixs(mixs(steelAt(T, 0.45 + 0.55 * v), R.c.paper, 0.12), light, 0.12)); c.fill(under, 'evenodd');
    c.save(); c.clip(under, 'evenodd');
    c.save(); c.translate(cx, cy); c.scale(1, ry / rx); c.fillStyle = rgrad(c, 0, 0, rx, [[0, css(pale, 0.55)], [0.22, css(pale, 0.18)], [0.6, css(pale, 0)], [1, css(pale, 0)]], ix); c.fill(ell(0, 0, rx, rx)); c.restore();
    // the far (lower) half sits a little deeper, away from the eye
    c.fillStyle = lgrad(c, 0, cy, 0, cy + ry, [[0, css(T.shade, 0)], [1, css(T.shade, 0.3)]]); c.fillRect(X0, cy, rx * 2, ry);
    // panel joints across it
    // The inset race is interrupted by the retaining ribs, with the
    // underside catching light from the core between each pair.
    const n = Math.max(8, Math.round(rx / 26));
    const mx = lerp(ix, rx, .55), my = lerp(iy, ry, .55);
    c.strokeStyle = css(T.deep, .46); c.lineWidth = Math.max(1, band * .11);
    c.stroke(ell(cx, cy, mx, my));
    c.strokeStyle = css(pale, .92); c.lineWidth = Math.max(1, band * .047);
    for (let i = 0; i < n; i++) {
      const a = i * TAU / n + .2;
      c.beginPath(); c.ellipse(cx, cy, mx, my, 0, a + .1 * TAU / n, a + .79 * TAU / n); c.stroke();
    }
    c.strokeStyle = css(T.deep, 0.3); c.lineWidth = 1;
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU + 0.2; c.beginPath(); c.moveTo(cx + Math.cos(a) * ix, cy + Math.sin(a) * iy); c.lineTo(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry); c.stroke(); }
    c.restore();
    // its edges: a shadow line under the outer face, pale steel round the far side, the light's own line round the opening
    c.strokeStyle = css(T.deep, 0.5); c.lineWidth = Math.max(1, band * 0.05); c.beginPath(); c.ellipse(cx, cy + 0.8, rx, ry, 0, Math.PI, TAU); c.stroke();
    c.strokeStyle = across((v) => steelAt(T, 0.5 + 0.5 * v)); c.lineWidth = Math.max(1.4, band * 0.07); c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI); c.stroke();
    c.strokeStyle = css(light, 0.25); c.lineWidth = Math.max(3, band * 0.2); c.beginPath(); c.ellipse(cx, cy, ix, iy, 0, 0, TAU); c.stroke();
    c.strokeStyle = css(pale, 0.95); c.lineWidth = Math.max(1.4, band * 0.07); c.beginPath(); c.ellipse(cx, cy, ix, iy, 0, 0, TAU); c.stroke();
    for (const fn of lights) fn();
  };
  const th = o.th ?? o.rx * 0.1, band = o.band ?? o.rx * 0.16, s = o.second ?? 0.6;
  c.save();
  one(o.cx, o.cy, o.rx, o.ry, th, band);
  if (s > 0) {
    // the smaller ring hangs lower, so nearer the eye: the rods it hangs by, then the ring itself over them
    const cy2 = o.cy + o.ry * 0.5 + th;
    for (const a of [0.45, 2.69, 3.75, 5.67]) {
      const x = o.cx + Math.cos(a) * o.rx * s, y0 = o.cy + Math.sin(a) * o.ry * s, y1 = cy2 + Math.sin(a) * o.ry * s;
      c.fillStyle = css(steelAt(T, 0.45), 0.85); c.fillRect(x - 1, y0, 2, Math.max(0, y1 - y0));
    }
    one(o.cx, cy2, o.rx * s, o.ry * s, th * s, band * s);
  }
  c.restore();
}
