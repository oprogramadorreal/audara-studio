# The Nutlight kit

The code that draws the Nutlight style: the squirrels, the light, a layered 2D stage with a camera, props,
structures and the transitions. A project copies this folder into `src/nutlight/`, and every video's scenes
import from it, so the cast and the look stay the same from video to video. Extend it where a video needs
something new, keeping what is here as it is drawn. The style's references are in `docs/style/nutlight/`.

It runs on code-video's engine: scenes are the engine's `Scene`s and everything is a pure function of `t`.

## A scene

```ts
import type * as THREE from 'three';
import { Scene, type Frame } from '../../../src/engine/scene';
import { Stage, rig, Squirrel, CAST, POSE, alive, typing, camKeys, cam, worldUnder, paintPottedPlant, bakeAt } from '../../../src/nutlight';

const R = rig('cabin');                           // the location's light: R.c.* colours, R.fur, R.gear
export default class Desk extends Scene {
  override handlesTransition = true;              // when it composites the previous scene (worldUnder)
  st = new Stage(this.ctx, R);                    // FIRST field: what is baked from here on is this stage's
  pip = new Squirrel({ ...CAST.amber, name: 'Pip', gear: { cap: true } });
  plant = bakeAt(270, 260, 100, 250, (c) => paintPottedPlant(c, R, 1.2));   // painted once, its origin (the pot's foot) at 100, 250
  override dispose() { this.st.dispose(); }
  override render(f: Frame, out: THREE.WebGLRenderTarget) {
    const st = this.st, t = f.t, t0 = this.ctx.words.get('drawer').start;   // times from the words
    st.cam = camKeys(t, [[f.start, cam(960, 540, 1)], [t0, cam(960, 540, 1)], [t0 + 1.6, cam(900, 600, 1.4)]]);
    st.begin(out);
    st.sky({ top: R.c.skyTop, bottom: R.c.skyLow });                            // far to near
    st.sprite(this.plant, 1500, 980, { depth: 0.8 });                          // foreground: < 1
    this.pip.draw(st, 960, 900, alive(typing(POSE.sitType, t), t, 1), { scale: 0.6, view: 'back' });
    worldUnder(st, f, { kind: 'iris', x: 1500, y: 300, from: 40 });             // LAST: the previous scene through a mask
    return st.end();                                                          // the rig's post
  }
}
```

## Light and colour (`light.ts`, `palette.ts`)

- `rig(k)`: a location's light. Keys: `cabin` (a warm interior at night), `city` (a night city), `hub`
  (a computing hall), `office`, `space`, `moonbase`, `morning`, `dusk`, `ember` (a city at sunset, kept dark),
  `golden` (golden hour), `afterglow`, `prize` (a golden hall), `atrium` (a vaulted archive). A rig is the Stage's
  Look plus `R.c` (hex), `R.cl` (linear), `R.fur`, `R.gear`. Scenes never type a colour.
- `mixRig(a, b, k)`: between two lights (night falling, morning arriving); bake with a pure rig.
- `GLOW3`: gains by role (matte, screen, code, slot, led, window, lamp, conduit, packet, node, link, core, spark,
  star, moon, sun): matte things stay under the bloom and crisp; the brightest light belongs to the action.
- `furIn(R, fur)`: a fur under a rig's light; `charLight` is how a character takes it (the squirrels do it
  themselves); `tintK`, `lerp3`.
- A light in the scene (`Source`, stage.ts): `{ x, y, color, r, k }`, a world point, a rig colour, its reach and
  strength, passed as `sources: [...]` to `st.sprite` or `sq.draw`, and lit in the draw's own composite (its coverage,
  haze and clip stay the draw's). The two that show most on a part both light it, pixel by pixel, in the sources' own
  order (on a tie the earlier source; a third that overtakes one takes its place at once): close round each
  (`near` of the reach; on a squirrel, never more than about a paw's length) the surface turns to its colour at about
  its own value, the patch drawing in as the light weakens; the edge facing it is painted in it, strongest where the
  edge looks straight at it and gone with the cube of the reach (none on a part the source sits inside); the
  squirrel's eyes catch a small glint of each while it is on. The squirrel's limbs, ears and tail take no rim from it,
  and its counter rim gives way where a source is strong. `SOURCE` holds the defaults (`wash`, `near`, `rim`,
  `width`); none on a silhouette or with `light: false`, a flat fill or a pure light (`add`) taking them in proportion.
  For a draw in screen px, the source is in screen px too.
- A new setting: a palette in `palette.ts` spread from the nearest (`{ ...NIGHT, … }`) and an entry in `LIGHTS`,
  sampled from the reference that guides it.

## The squirrels (`squirrel.ts`)

- `CAST`: starting points, one per fur (`amber`, `coral`, `tan`, `chestnut`, `grey`, `golden`). A character is
  `new Squirrel({ ...CAST.coral, name: 'Rue', gear: { glasses: true } })`. Fields: `fur` (`FUR.*`), `slim`,
  `head` (a young one's bigger head), `tuft` (a crown tuft), `gear` (`hat`, `vest`, `glasses`, `backpack`,
  `suit`, `cap`). Add a fur to `FUR` for a new character; keep the design.
- `sq.draw(st, x, y, pose, { scale, face: 1 | -1, view: 'side' | 'back' | 'front', depth, tint, rimColor,
  silhouette, hold, holdRot, holdScale, holdAnchor, light, sources })`: (x, y) is the ground point under the hip, or the seat.
  `view: 'front'` is the whole body toward us (reference 01); a pose's `turn` turns the head (0 to 0.46 profile,
  0.54 to 1.5 three-quarter, as reference 02; 2 full front).
- `POSE`: `stand sit sitType point tap cheer shrug lookUp hold startled`; `walk(phase)`, `walkTo(…)`,
  `hop(p, t, t0)`, `typing(p, t, k)`.
- `alive(p, t, seed)`: breathing, blinks, the tail's sway with its plume a beat behind its root, ear twitches and,
  where the pose doesn't direct the eyes (no `lookX` or `lookY` in its expression), a glance now and then
  (`glance(t, seed)`). Always: nothing on screen is frozen.
- The tail flexes: a pose's `tailBend` (rad) turns the plume further than the root along a soft arc. `alive`,
  `walk`, `hop` and `poseKeys` set it (the tail trails a step, a jump and a change of pose, and settles after
  them); add to it for a gust or a flick. 0 gives the tail that turns only about its root, as before 0.20.0.
- `withPose(p, {...})`, `mixPose(a, b, k)`, `poseKeys(t, [[t, pose], …], blend)`: a pose change starts and ends at
  rest; `headTurn()` passes the head through its 62° in-between; a paw moves into and out of a reach along the way,
  the arm turning and bending as an arm does. Two targets can flip an arm mid-blend, since a blend has to cut its
  angles somewhere: one inside the body (behind and below the shoulder, in profile or from behind) and one over the
  head on the far side (from the front). Neither is a place a paw goes. In `poseKeys` a change arrives part by part
  (`ACT`): the gaze first, then the head, the body, and the paws on the key's time, nothing starting before the
  previous key's time; the lean gives a little against the move, and the lean and the head's tilt settle just past
  it; the tail and the ears trail the body and swing past it before settling, the plume after the root. The turn, the reaches, the lift, the
  eyes and the mouth stay monotone. `poseKeys(t, keys, blend, { plain: true })` moves every part together, as before
  0.19.0.
- `express(p, name, k)`, `exprKeys(t, [[t, name], …])`, `EXPR`: `neutral smile delighted surprised worried focused
  skeptical thinking sad determined`. Most moments need 0.4-0.8 of one, held, changing on a beat of the story.
  `aimed(p, k)` narrows the eyes a little on top of the expression a pose has (strike's `aim`).
- Cause and effect: `sq.reach(x, y, wx, wy, o, 'N' | 'F', pose)` puts a paw on a target or says by how much it
  misses (too far, or too close to the shoulder); `sq.standFor(wx, wy, groundY, o, pose)` places the character so the paw arrives; `sq.pointAt(…)` aims an
  arm at something out of reach; `sq.joints(…)` gives the head, eye, nose, paws, tail top; `hold` carries a prop.
- Background characters: `silhouette: { color, rim, tailRim, k }`.

## Props and structures (`props.ts`, `structures.ts`)

Painters run once (in a field or `init()`, through `bake` or an `Atlas`); live draws run every frame on the Stage.
- Nature: `paintBushes`, `paintPines`, `paintLeaf`, `paintPottedPlant`, `paintSmallPlant`, `paintCloudBank` (a
  bank standing behind a horizon), `paintCloud` (a cloud afloat: a lit crown, a flat base thinning into the air),
  `paintMeadow` (a strip of long grass with small flowers), `paintWipeTree` (a foreground tree that can carry a
  wipe), `drawMoonR3`, `drawGlints` (strokes of light coming and going on water or a polished floor).
- Anything that grows or hangs can stir: `st.sprite(art, x, y, { bend: sway(t, 0.05, 3.7, seed), bendFrom: 0.74 })`
  flexes the art from its anchor (or from `bendFrom`, the rim of a pot) instead of turning it as a board. Give
  neighbours different periods and seeds.
- Technology: `codePage` + `drawCode` (illuminated code that types), `paintMonitor`, `paintKeyboard`,
  `paintRouter`, `drawTube` and `drawPacket` (glowing conduits and their data), `pathThrough`.
- Light: `drawShaft(st, R, x, y, pool, { color, k, shaft, tint })`, a shaft from (x, y) onto a pool that turns the
  surface toward the light's colour, its hue against the room (`shaft: 0`: the pool alone).
- Interiors: `paintDeskLamp`, `paintPendant`, `drawLampLight` (bulb, cone, pool), `drawMotes`, `paintMug`,
  `drawSteam` (wisps over a cup),
  `paintChairBack`, `paintHighChair`, `paintLowChair` (a seated worker whose action reads), `paintArmchair`,
  `drawWindowGlow`.
- Structures: `paintCylinder`, `paintBalcony`, `paintArches`, `paintArchWall`, `paintSpire`, `hazeOf`;
  `paintInterior` (a lit cut-open room) and `paintSlabEdge`; machines: `paintCrate`, `paintConveyor` +
  `conveyorDashes`, `paintPress` + `paintPressRam`, `paintMoldShelf`, `paintGear`.
- Live things (`live.ts`): `StarField`, `Counter` (a rolling counter), `drawSun`, `drawMoon`, `flare`, `fadeIn`,
  `corner` (a safe-area corner for a small overlay).
- Helpers: `bakeAt`, `ell`, `lgrad`, `rgrad`, `smooth`, `rr`, `polyPath`, `label`.

## Camera and transitions (`camera.ts`, `motion.ts`)

- `cam(x, y, zoom, rot, back)`, `camKeys`, `camLerp`, `shotMove`, `frameRect`, `zoomThrough`. Give the video's
  places one world and name its framings as cams in a module of your own, so two scenes that meet on the same
  framing agree by construction.
- `worldUnder(st, f, o)`, LAST in `render()`: the previous scene over this one through a mask, by `f.tin`:
  `{ kind: 'iris', x, y, from, to }` · `{ kind: 'rect', rect, to, radius }` · `{ kind: 'wipe', angle }` ·
  `{ kind: 'through', rect }` (a matched zoom-through: draw this scene under `throughAt(tin, rect).mag` with
  `st.withMagnify`) · `{ kind: 'fade' }`; plus `zoom: { x, y, to, tx, ty }` (the old frame pushes into a point that
  travels to where the same thing stands now).
- `camProject(cam, x, y, d)`, `camRect(cam, rect, d)`: an object's place under another scene's camera. Every opening
  comes from the thing it opens through, never typed pixels. `handoff(base, u, side, { dx })`: the same move in both
  scenes across a wipe; `wipeEdge(tin, angle)`, `openK(tin)`, `exitK(f)`.
- Motion helpers: `Path`, `glide`, `pop`, `spring`, `stagger`, `bob`, `sway`, `trail`, `ballistic`, `shake`,
  `resample`, `morph`; `strike(t, t0)`, one contact's clock: `aim` (taking aim before it: `aimed(pose, aim)` narrows
  the squirrel's eyes), `press` (the paw in, resting, lifting slowly), `light` (none before t0, full from t0, half gone
  every 0.3 s: a Source's `k`) and `glow` (the afterglow of what was touched); the contact lands on the first output
  frame at or after t0 (the approach ending, the paw resting and the light full all through that frame), at any frame
  rate.

## The Stage (`stage.ts`, `stage-gl.ts`, `art.ts`, `color.ts`)

`st.cam = cam(…)` · `begin(out)` · `sky` · `sprite(art, x, y, { depth, scale, sx, sy, rot, anchor, tint, gain, rim,
rimColor, add, blur, flat, crop, bend, bendFrom, screen, clip, sources, sourceRim })` · `disc` · `rect` · `capsule` · `ring` · `tri` · `glow` ·
`sparkle` · `beam` · `puffs` · `contact` · `line(pts, w, col, { feather, add, dash, closed })` (points may carry `d`,
their own depth) · `poly` · `planet` · `project` · `unproject` · `withClip` · `withMagnify` · `flush` · `end()` (the
rig's post). Depth: 1 the subject, above 1 farther (parallax, haze), below 1 the foreground. `bake(w, h, paint,
{ res, anchor, rim })` and `Atlas` paint once, never in `render()`.

The order of the calls is what covers what: `depth` scales, shifts and hazes a draw but never sorts it. A
character passing behind something is drawn before all of it (its stand, its clothes, what it holds), and one
passing in front, after all of it, unless the staging plainly puts it between two parts (an arm reaching
through). Its feet still need something to stand on: drawn before a counter, a squirrel loses its feet to it.

## 16-bit (`pixel.ts`)

When the director asks for the style in 16-bit (the skill's `references/16-bit.md` has the craft and the checks), a
scene draws with the kit as above, inside `P.layer`s, and each layer becomes pixel art on a grid, the way that
hardware composed a frame. `hd: true` renders the same file in the kit's own look, to compare.

```ts
import type * as THREE from 'three';
import { Scene, type Frame } from '../../../src/engine/scene';
import { Stage, rig, Squirrel, CAST, POSE, express, cam, bake, paintCloudBank, paintPines, PixelStage, frameTime, type Palette } from '../../../src/nutlight';

const R = rig('city');
export default class Pixel16 extends Scene {
  st = new Stage(this.ctx, R);                                // FIRST field, as always
  P = new PixelStage(this.ctx, this.st, { px: 5, hd: !!this.ctx.params.hd });   // a 384×216 grid; hd: the kit's own look
  // painted once, at half resolution: the grid sees a fifth
  clouds = bake(2400, 500, (c) => paintCloudBank(c, 2400, 500, R), { res: 0.5, anchor: [0, 0] });
  pines = bake(2600, 320, (c) => paintPines(c, 2600, 320, { base: R.c.plant, lit: R.c.plantLit }), { res: 0.5, anchor: [0, 0] });
  pip = new Squirrel({ ...CAST.amber, name: 'Pip' });
  pal!: Record<'clouds' | 'pines' | 'pip', Palette>;
  override dispose() { this.st.dispose(); this.P.dispose(); }
  override async init() {                                     // palettes once, from what the pan will show
    const st = this.st, P = this.P, v = (d: number) => P.views(960, 1440, d);
    this.pal = {
      clouds: P.extract(() => st.sprite(this.clouds, 0, 120), 6, { views: v(5) }),
      pines: P.extract(() => st.sprite(this.pines, 0, 800), 6, { views: v(0.55) }),
      pip: P.extract(() => this.pip.draw(st, 960, 800, POSE.stand, { view: 'front' }), 15),   // its model sheet
    };
  }
  override render(f: Frame, out: THREE.WebGLRenderTarget) {
    const st = this.st, P = this.P, t = frameTime(f.t);
    P.begin(out, cam(960 + 480 * Math.min(1, f.lt / 4), 540, 1));          // a pan; each layer's camera is snapped
    P.layer({ kind: 'sky', depth: Infinity, dither: 0.5 }, () => st.sky({ top: R.c.space, bottom: R.c.skyLow }));
    P.layer({ depth: 5, palette: this.pal.clouds }, () => st.sprite(this.clouds, 0, 120));     // 1/5 the pan's speed
    P.layer({ kind: 'light', levels: 4, dither: 0.5 }, () => st.glow(1150, 700, 160, R.c.warmLight, { gain: 0.3 }));
    P.layer({ kind: 'raw' }, () => P.cell(1240, 640, 1, 1, Math.floor(t * 2) % 2 ? R.c.led : R.c.ledOff));   // set on the grid
    P.layer({ kind: 'sprites', palette: this.pal.pip, outline: R.c.frame, selout: 0.3, bias: -0.25 },
      () => this.pip.draw(st, P.snap(1150), P.snap(820), P.idle(express(POSE.stand, 'smile', 0.5), t, 1), { scale: 0.6 }));
    P.layer({ depth: 0.55, palette: this.pal.pines }, () => st.sprite(this.pines, 0, 800));   // the foreground, fastest
    return P.end({ mosaic: f.lt < 0.3 ? 4 : 1 });
  }
}
```

- `P.layer(o, draw)`: `kind` is `tiles` (a background plane, the default), `sprites` (a character: its own palette and
  outline), `sky` (a 15-bit gradient), `raw` (already pixel art: icons, cells), `light` (added: `levels`, `gain`,
  `holes` it leaves alone, up to 4) or `shade` (a translucent shadow, `color`, `alpha`). `depth` is the parallax
  (`Infinity` fixed); `dither` and `ditherSize` where a gradient crosses two colours; `bias` which small details
  survive (above 0 bright ones, below 0 dark ones such as a mouth); `cover`; `clean` (stray pixels; 0 keeps all);
  `haze`; `tone: false` (sky, raw: colours exactly as named, not through the kit's tone shoulder). Inside `draw`, the Stage draws at depth 1 under the layer's camera: the layer's `depth` does the parallax.
- `P.extract(draw, n, { views, pins, gamma, cover })` → a `Palette`, in `init()` only; `paletteOf(colours)` names one;
  `joinPalettes` puts two characters in one layer.
- Drawn frames: `P.drawing(t)` (the time a drawing shows), `P.idle(pose, t, seed)` (a loop of three drawings and
  blinks of two; alive() under `hd`), `P.hop(pose, t, t0, height, dur)` (→ `{ pose, lift, air }`: draw at
  `P.snap(y - lift)`), `P.snap(v)`; `P.cell(x, y, w, h, col)` and `P.icon(rows, colours, x, y, { clipX, map })` set
  things on the grid by hand.
- `P.end({ mosaic, bright, iris })`: the hardware's transitions. `P.solo = n` shows the nth layer alone (a check);
  `P.camAt(depth)` is a layer's camera.
- About 15 to 20 layers made the test's frames; each is a full-size draw and one pass, into one full-size target
  that every PixelStage on the renderer shares. `cast-sheet-16bit.ts`, in the skill's `assets/`, is the cast sheet
  through the PixelStage (`params: { px }`, 5 by default).
- A draw with `sources` inside a layer is lit before the layer turns it into pixels, so its lit colours go through
  the layer's palette like any other: a palette extracted from an unlit draw may lack them.

## Budget and rules

About 12 megatexels baked per scene (the Stage warns), about 10 ms a frame in the live preview, no Canvas2D in
`render()`, times from the words and the beat grid, no `Math.random`, `Date` or `performance.now`, no state between
frames. `cast-sheet.ts`, in the skill's `assets/`, is a scene that renders the cast in its views and poses: copy it
into a video's `scenes/` to check a new character against references 01 and 02.
