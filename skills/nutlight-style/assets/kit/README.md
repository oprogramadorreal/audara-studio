# The Nutlight kit

A project copies this folder into `src/nutlight/`. Import from it in a code-video `Scene`.
Give each video its own setting and action. The references in `docs/style/nutlight/` guide how
to draw them. Derive every frame from time so the player can seek to any moment.

- **Layered 2D.** Start with [a scene](#a-scene) below. Stage draws in a 1920 × 1080 picture.
- **Real depth.** [Place those drawings in XYZ](depth.md) with DepthStage. The walking scene
  there includes a camera move, planted steps, foreground occlusion, shadow and reflection.
  [Join two moving points](depth.md#between-two-moving-points) with a painted cable or strap.
- **New subjects.** [Build your own scenery, props and characters](making.md) with the kit's
  materials, faces and live curves. See [props and structures](#props-and-structures-propsts-structurests-instrumentsts)
  for backgrounds, interiors, lighting, plants and displays.
- **Acting.** Use [the same cast](#the-squirrels-squirrelts) on either stage. Write an act as a
  function of time and draw it through [`perform`](#follow-through), so the tail and ears come along.
  See [paws on things](#paws-on-things) for arm poses. For a moving press, carrying, or checking
  the space around a character between frames use [contacts](contacts.md).
- **A setting that lives.** `st.begin(out).stir(t)` moves the grass, crowns, water and clouds. See
  [wind, water and clouds](#wind-water-and-clouds-stirts).
- **Moving between shots.** See [camera and transitions](#camera-and-transitions-camerats-motionts)
  for timing, paths and matching an object across two sets.

## Ready-made

Look here before painting a place or a move. These already have the references' depth, light and motion, and a set
painted from scratch looks thin beside them. Put your own hand into the thing the story is about.

There are pictures of all of it, each thing under the name you call it by. Open the ones your scene needs:
[the cast](sheet-cast.jpg), [poses, moves and looks](sheet-acting.jpg), [props](sheet-props.jpg),
[rooms, halls and machines](sheet-halls.jpg), [out of doors](sheet-outside.jpg), [the gallery's rooms](sheet-gallery.jpg)
and [whole places](sheet-places.jpg), one from each example.

| For | Use | Rigs |
|---|---|---|
| A hillside over a lake (07) | [`Hillside`](#individual-parts). The view alone is `valley`, with strips of `paintMeadow` in front | `golden`, or any outdoor one |
| A city on the water with its trains and ferries (08) | [`Vista`](#building-sets-from-drawings). Towers alone `paintSkyline`, a balcony over it `paintTerrace`, a line of your own `Skyrail` | `blueHour`, `city`, `morning` |
| A computing hall, a lab, offices, a wall of books (03, 06) | [`Gallery`](#building-sets-from-drawings). Behind things that hang, `paintDepths` | `hub`, `prize`, `atrium` |
| A home or a workroom, cut open (05) | `paintInterior`, `paintWorktop`, [shelves with what people keep on them](#furnishing-a-room-roomts), the lamps and chairs | `city`, `cabin`, `office` |
| A library in real depth | [The walking shot](depth.md#a-walking-shot) | `cabin` |
| A temple, a square, a tower with a fire on it | [Old stone](#old-stone-stonets): columns, flags, a star in the floor, balustrades, towers | `golden`, `dusk`, any |
| A Moon base or open ground (04) | `paintScree`, `paintPod`, `paintDome`, `paintArray`, a [`Rover`](#individual-parts) that drives, `paintRange` with `bare` | `moonbase` |
| Deep space | `st.nebula`, `st.planet`, `StarField` | `space`, `moonbase` |
| Life in the air | [Birds, leaves and petals](#what-is-aloft-alofts) | any outdoor one |
| The thing explained | `Exhibit` (layers that open), `Diorama` (a model on a stand), `Panel` and `paintReadout` (diagrams), `drawProjection` (an image in light) | any |
| Something that travels | `Flight` with `drawSignal`, `drawTube` (a conduit and its packets), `Skyrail` | any |
| Someone carrying something | [`carry`](#paws-on-things) | any |

The skill's `assets/examples/` holds eleven whole videos built from these.

What goes wrong most often in a new scene:

- **A layer stops inside the frame.** Carry each one past all four edges for the whole camera move. A gap shows the
  rig's sky colour, and the console names the side.
- **The painter's origin.** `bakeFit(paint)` finds the box around whatever you paint and keeps your origin as the
  anchor, so use it for props. It looks 2048 units each way from there. `bakeAt(w, h, x, y, paint)` puts the origin at
  (x, y) in a box of that size and `bake(w, h, paint)` at its top left. What falls outside those two is cut. The console
  says so when nothing is left.
- **Haze twice.** `depth` puts a thing in the air. A picture that painted its own (`valley`) takes no more.
- **Colours typed by hand.** Painters that take `R` find their own. The ones that take `base` and `lit` instead
  (`paintBushes`, `paintPines`, `paintLeaf`) want a pair from `R.c`, e.g. `leafMid` and `plantLit`.
  `light: [x, y]` points to where the light comes from. Up is negative.
- **Feet that slide.** `walkTo` crosses the frame. Toward us or away, use DepthStage and
  [`card.walk`](depth.md#acting-and-contact).
- **A face alone.** Say it with the body too, and let `perform` bring the tail and ears along.

## A scene

For a first 2D render put this in `videos/<id>/scenes/stack.ts` and give it 4 seconds in the timeline.
One number opens the stack, lifts the mark the squirrel follows and powers the light on its fur.
To try a new subject, give the exhibit [your own layers](#building-sets-from-drawings) and
change the hall's bays or replace it with another set. Keep the mark on a moving part.
For **touch** use [a surface](contacts.md), since a point toward something can stop short.

This one runs silently on scene time `f.lt`. For a narrated shot use the actual lines, e.g.
`this.ctx.words.get(phrase).start - f.start` in scene time. Use `handlesTransition` when drawing
the previous scene yourself with `worldUnder`.

```ts
import type * as THREE from 'three';
import { Scene, type Frame } from '../../../src/engine/scene';
import * as N from '../../../src/nutlight';

const R = N.rig('hub'), at: N.Pt = [294, 417], foot: N.Pt = [990, 941];
const stance: N.SqDrawOpts = { view: 'front', face: -1, scale: 1.62 };
const opening = (t: number) => N.smootherstep(1.1, 1.95, t);
export default class Stack extends Scene {
  override handlesTransition = true;
  st = new N.Stage(this.ctx, R);              // first, so it owns the art below
  // (blue behind the processor and behind the squirrel, and a lit office between the two)
  hall = new N.Gallery(R, { wall: 'racks', pitch: 470, cx: 968, seed: 21, clear: [[0, 500], [760, 1650]] });
  tower = new N.Exhibit(R, { kind: 'stack', brass: true, span: 1.08, light: R.c.windowWarm, glass: R.c.holo });
  pip = new N.Squirrel(N.CAST.amber);
  dais = N.bakeAt(1740, 300, 870, 108, c =>
    N.paintPlatform(c, R, 850, 93, 81, { ring: .79, band: .04, base: R.c.metalLit, polish: 1 }));
  desk = N.bakeFit(c => {
    N.paintWorktop(c, R, 690, { cabinet: 250 });
    c.translate(53, -6); N.paintNotebook(c, R, 492, { diagram: 'orbit', slant: .41 });
  });
  edge = N.bakeFit(c => {
    N.paintWorktop(c, R, 624, { shift: 46 });
    N.paintNotebook(c, R, 465, { back: true, slant: -.31 });
    c.translate(56, 57); N.paintBooks(c, R, 234);
  });
  // The act as a function of time. The tail and the ears follow it through.
  act = N.perform((t: number) => {
    const look = N.window01(t, .27, 3.37, .44, .57), point = N.window01(t, .65, 3, .53, .51);
    const mark = this.tower.point(1, ...at, 1, opening(t));
    const turn = { ...N.POSE.stand, turn: look, head: -.12 * look };
    const p = N.alive(N.express(turn, 'eager', opening(t) * look), t, 3, 1, [.57, 3.13]);
    return this.pip.indicate(...foot, ...mark, stance, this.pip.watch(...foot, ...mark, stance, p, look), point, { stretch: 1.32 });
  });

  override dispose() { this.st.dispose(); }
  override render(f: Frame, out: THREE.WebGLRenderTarget) {
    const st = this.st, t = f.lt;
    const [x, y] = foot, open = opening(t);
    st.cam = N.camKeys(t, [[0, N.cam()], [1.8, N.cam(838, 536, 1.13)], [4, N.cam(946, 543, 1.05)]]);
    st.begin(out);
    this.hall.draw(st, t);
    st.glow(1610, 431, 730, R.c.holo, { alpha: .15, lands: .6 });
    const light = this.tower.draw(st, ...at, t, { spread: open, power: .53 + .47 * open });
    st.glow(at[0], at[1] - 262, 387, R.c.warmLight, { alpha: .08 + .13 * open });
    st.sprite(this.dais, 998, y + 10);
    st.glow(774, y, 743, R.c.windowWarm, { ry: 149, alpha: .42 });
    this.pip.draw(st, x, y, this.act(t), { ...stance, sources: [light] });
    st.reflect(x, y, 799, 83, { blur: 2, alpha: .54 });
    st.sprite(this.desk, 116, 964, { depth: .8, blur: 1.1 });
    st.sprite(this.edge, 1814, 972, { depth: .77, blur: .9 });
    N.worldUnder(st, f, { kind: 'iris', x, y: 408, from: 40 }); // last, if there is an overlap
    return st.end({ exposure: 1.1 });
  }
}
```

## Light and colour (`light.ts`, `palette.ts`)

- `rig(k)`: a location's light. Keys: `cabin` (a warm interior at night), `city` (a night city), `hub`
  (a computing hall), `office`, `space`, `moonbase`, `morning`, `dusk`, `ember` (a city at sunset, kept dark),
  `golden` (golden hour), `blueHour` (the city by the lake), `afterglow`, `prize` (a golden hall),
  `atrium` (a vaulted archive). A rig is the Stage's
  Look plus `R.c` (hex), `R.cl` (linear), `R.fur`, `R.gear`. Scenes never type a colour.
- `mixRig(a, b, k)`: between two lights (night falling, morning arriving); bake with a pure rig.
- `GLOW3`: gains by role (matte, screen, code, slot, led, window, lamp, conduit, packet, node, link, core, spark,
  star, moon, sun): matte things stay under the bloom and crisp; the brightest light belongs to the action.
- Distance: a draw's `depth` above 1 puts it in the rig's air (`hazeAt(look, depth)` is the share it takes; `haze`
  sets it by hand). In a dark air what is far sinks into the night and its lights stay lights, dimmer and bluer with
  each plane behind (`AIR_KEEPS`, `airKeeps(depth)` in `color.ts`), so a far tower is a dark shape with lit windows
  and never a pale slab that competes with the action. In a sunlit air (by day, the golden hour) nothing shines
  through the haze, so depth alone hazes a thing by `HAZE_FAR_SUN` at most (0.78, against `HAZE_FAR` 0.92 at night):
  a far tower keeps a lit side and its rows of windows. A pale thing that gives off no light (paper, a plate, a far
  character) says `matte: true` on its sprite, or `st.withMatte(() => …)` round several, and fades as a surface; the
  squirrels draw matte. A painting with its own sky and air has no use for a second haze: its painter returns
  `{ haze: 0 }` among its data, as the valleys do, and `depth` then only moves it. Added light (`glow`, `beam`,
  `rect` with `add`) takes `lands` (0..1): how much of it lies on what is behind it instead of hanging in the air in
  front (a wash on a far wall: `lands: 1`). Lights in a row that reach into each other, like the lamps of a road, go
  inside `st.withOneGlow(() => …)`: they land on what is behind them all, and draw as one.
- Where paint meets light mix it with `litBy(base, light, k)`. The surface brightens in its own hue, then goes over to
  the light's: a navy panel under a lamp turns bronze and then gold. A straight mix of the two is grey half way.
  `pool`, `halo` (light round a flat lamp), `strip` and `paintRays` fade a lamp's light the same way. For a colour that
  has gone dull in a mix, `vivid(colour, 1.3)` gives it back without changing how light it is.
- `furIn(R, fur)` and `charLight` set the cast's light. The pale edge follows a low, warm sunset.
  Indoors it falls away from the key. `CHAR_LIGHT.rimFur` is the share of the fur's own pale tone.
- A light in the scene (`Source`, stage.ts): `{ x, y, color, r, k }`, a world point, a rig colour, its reach and
  strength, passed as `sources: [...]` to `st.sprite` or `sq.draw`, and lit in the draw's own composite (its coverage,
  haze and clip stay the draw's). The two that show most on a part both light it, pixel by pixel, in the sources' own
  order (on a tie the earlier source; a third that overtakes one takes its place at once): close round each
  (`near` of the reach, about a paw's length by default on a squirrel) the surface turns to its colour at about
  its own value, the patch drawing in as the light weakens; the edge facing it is painted in it, strongest where the
  edge looks straight at it and gone with the cube of the reach (none on a part the source sits inside), on warm fur
  by way of gold; the catchlight moves with the iris and disappears under the lid. A local light leaves the ears, tail and fur on
  the limbs free of a rim. A window or low sun can reach the ears and tail from behind. Give that
  source `backlight: true` and a broad `near` such as `0.8`. The lit side of the fur brightens and
  the pale markings and the eyes keep their colour. A lamp behind someone at night (05) takes it too. `backRim` on a sprite
  sets its response at the edge. The dark suit catches a little on its sleeve and thigh. A narrow `width` (3 px
  at scale 1) keeps that edge thin. A strong source takes over from the counter light. `SOURCE` holds the
  defaults for `wash`, `near`, `rim` and `width`. `wash` is how far what is close to the light takes its colour, all
  the way unless you say less. The lights fall on what he holds too, so a white page by a lamp goes gold: `wash: .1`
  keeps it white and still lights its edge. Silhouettes and `light: false` skip the effect. For a lamp
  changing from cyan to gold, fade two sources at the same point. Mixing the colours of a single source turned
  the fur grey partway through the change. For a draw in screen px, the source is in screen px too. If three
  lights trade strength, a face can switch colour in one frame. For nearby lights that make one reflection, pass
  e.g. `sources: [key, lightBank(screen, lamp)]` throughout the shot. The bank averages position, reach and
  linear colour by strength and caps their summed strength at 1. Give it lights at the same depth. The first
  sets the depth, rim and wash. Keep the key being pressed separate so its light stays on it.
- For a new setting, put a rig with this video's colours in a module of its own. Use
  `relight('cabin', { angle: -64, palette: { lampLight: warm }, post: { bloom: .55 } })`.
  Pick the nearest rig. Give only the changes. The angle is in degrees clockwise from right.
  Use the reference guiding the shot to sample new colours. At night each plane of leaves is a
  step lighter and bluer than the one in front (`leafNear`, `leafMid`, `leafFar`). `leafMoon` is
  the moonlit side of the two behind. `towerFar` is the colour far faces lean to, `towerHaze`
  the mist at a far thing's foot.

## The squirrels (`squirrel.ts`)

For a different creature, sign or machine with a face, `faceInk(fur, pose, view)` gives
the same acting without the body. Paint the features in a live drawing. The neck is
at (0,0), eyes around y = −94. Use `ink.near`, `ink.far` and `ink.lips` to re-anchor
them on the new design. `ink.eyes(c, true)` includes spectacles. `ink.outline` and
`ink.nose` are optional paths. For a full face, draw your own ears, hood or other silhouette
behind `ink.head(c, { forelock: false, creamCheeks: 1, glasses: true })`. The options can all
be left out. The ordinary squirrel uses the same painter.

```ts
const ink = faceInk(FUR.tan, alive(express(POSE.stand, 'eager'), t, 11))
c.save()
c.translate(-(ink.near[0] + ink.far[0]) * .5, -ink.near[1])
ink.eyes(c)
c.restore()
c.save()
c.translate(-ink.lips[0], 54 - ink.lips[1])
ink.mouth(c)
c.restore()
```

- `CAST`: starting points, one per fur (`amber`, `coral`, `tan`, `chestnut`, `grey`, `golden`). A character is
  `new Squirrel({ ...CAST.coral, name: 'Rue', gear: { glasses: true } }, { height: 580 })`.
  Give `height` in logical pixels at the largest standing size in the shot, including zoom.
  The sheet fits the costume. Reuse the actor as many times as needed. The cast fields include `fur` (`FUR.*`), `slim`,
  `head` (a young one's bigger head), `stanceTurn` (0–1), `tuft` (a long lock on the crown, where everyone else has a
  short one), `creamCheeks` (.06 by default, golden cheeks as in 01. At 1 the muzzle's cream runs back past the eye as
  in 03 and 04), `plume` (tail size, 1 for an adult),
  `darkTip` (`'roll'` for the two broad bands in 02, `true` for the shaded curl in 08,
  `'coil'` for the round roll in 03 and 04), `gear`: `hat` (a yellow hard hat), `cap` (a plain red one), `glasses`
  (round, dark), `vest` (yellow, high-visibility), `backpack` (teal) and `suit` (navy with cyan lines and a small
  planet on the chest). Use `coat(baseColour, overrides, FUR.tan)` for a new fur with a related palette.
  Keep the design. A fur's tail tones are steps of its own
  base, a step under the body (`palette.ts` says the ladder), and `furTones(f)` and `furMass(…)` shade a new fur art
  by the recipe every part of the squirrel uses (flat fills told apart by a few crisp planes).
- The head, torso, limbs and tail share one light. The plume sits behind the figure except when
  we see the walk from behind. `TORSO` in `squirrel.ts` is how tall the body is drawn from the line of the feet
  (1.12; 1 is the shorter body). Take the head, the eye, the nose and the paws from `sq.joints(…)`, not from
  measured numbers: they move with it.
- `sq.draw(st, x, y, pose, { scale, face: 1 | -1, view: 'side' | 'back' | 'front' | 'away', depth, tint, rimColor,
  silhouette, hold, holdRot, holdScale, holdAnchor, light, sources })`: (x, y) is the ground point under the hip, or the seat.
  A seated pose in profile keeps a level base 14 units under that point as it leans, its feet beside it.
  On a real [seat surface](contacts.md#sitting-on-a-support), call `actor.onSeat(pose)` after breathing.
  Use `view: 'back'` for a seated knee that stays level as the character leans over a desk.
  Use `view: 'away'` to stand or walk away from us. `turn: 0` shows the nape. As `turn` approaches 1
  the head looks over one shoulder in profile. `face: -1` puts that look to the left. A hand or
  prop carried across the chest goes out of sight. Move the grip to one side to keep it visible.
  `noLegs: true` hides the legs behind a counter.
  Standing and walking shadows follow the separate soles as the body rises. In a `Cutout` they're on the world floor.
  With `view: 'front'`, `turn: 0` faces us (01), `1` turns three quarters (02) and `2` is profile, his whole
  body turned (see `turnTo` below). Up to 1 the shoulders and chest follow the head over planted feet. With
  `'side'` and `'back'` only his head turns: 0 for profile, 1 for three quarters, 2 facing us. He is the same
  squirrel all the way round, so a turn can stop where the story needs it.
  Hold a side view at .4 or less, or at .7 or more: from about .5 to .65 the far eye is a dark sliver on the edge of
  the face. `expr.lookX` and `lookY` aim the eyes.
  `expr.converge` (0–1) brings them in toward a small object close to the nose.
  `yaw` adds a head turn in radians, positive toward profile, negative toward us (toward the
  far side of the scene in `'away'`). It stops at either end of that turn. It moves the eyes, nose, ears, glasses, hat and joint
  guides together without moving a hand on a prop. `head` tilts in the picture. `nod` (−0.21 to
  +0.21 radians) turns the face up or down over the cheeks. Its effect fades toward profile.
  `watch` moves the eyes first, then turns and tips the head a little after them. It keeps a `yaw` the pose
  gives, however many looks follow, and leaves the whole head to a pose that gives its `nod`: use `nod: 0` for an
  eyes-only glance. To nod during a look, add the nod to the pose `watch` returns. From the front `tilt` puts the
  weight over one foot and `headTilt` tips the head to a side (.1 shows, .2 is a question). Both are radians, positive
  to the drawing's right before `face` mirrors it. To look down at a partner without turning the body back, and let
  both resting forearms drop toward the belly, use the same pose with either a Stage or a card in space.

  ```ts
  const p = POSE.stand
  const listening = {
    ...p, turn: 1, yaw: .09, head: .4, lean: .17,
    armN: { ...p.armN, relax: 1 }, armF: { ...p.armF, relax: .85 },
  }
  const o = { view: 'front' as const, scale: 1.1 }
  const next = alive(poseKeys(t, [[0, p], [1.4, listening]], .73), t, 17)
  const pose = actor.watch(x, y, other.eye[0], other.eye[1], o, next)
  ```

  With the feet already turned towards a partner (07), cast the actor with
  `{ ...CAST.amber, stanceTurn: 1 }`. That sets a narrower, forward stance in front view
  on both stages, including slopes and `Cutout.walk`. It stays fixed as the head and
  shoulders turn. The usual stance (0) leaves both feet apart as in 01.
  Here `other` is the other actor's `joints(…)` at this time. For an exchange of glances
  solve both bodies first. `watch` aims the irises in the turned, tilted face. For a moving
  target in space project its position into the actor's own drawing first.
- `POSE`: `stand sit sitType point tap cheer shrug lookUp hold startled`; `walk(phase)`, `walkTo(…)`,
  `hop(p, t, t0)`, `typing(p, t, k)`. `phase` counts strides of two steps: 1 for each 140 units × scale of ground. Each pose has its own line (a lean, a stretch or a squash, the head, the ears,
  the tail). A lean bends the spine: the rump stays over the feet and the shoulders lead. A standing pose's feet
  stay on the ground: its `lift`, `lean` and `sy` move the body over them; a `stepN` / `stepF` lifts a foot, and
  `dy` carries the whole figure.
- `walkTo(t, t0, t1, x0, x1, scale, stride, gait)` → `{ x, face, k, pose }`: draw the character at its `x` in its `pose` (exactly
  `POSE.stand` at both ends, so the pose before and after it is `POSE.stand` too). A foot stays where it landed while
  the body passes over it (the pose's `plantN` / `plantF`), the walk gets going, keeps a pace and slows into its last
  step. What follows the walker (a camera, a thing it carries) follows the returned `x` or `k`, not an ease of its
  own. A walk takes at most four steps a second, longer ones when it has less time, and with its pace it becomes a
  run (from about 200 units a second, a full run at 480: leaning in, riding higher, its tail with it and the plume
  bent back, off the ground between steps), so the time given is also the choice of gait. On arrival the body carries on a little over its stopped feet and settles back: `x` passes
  `x1` by up to 12 units × scale in the last 0.4 s and is `x1` from `t1`, so a thing that stops at the mark uses
  `x1`. Head-on the hips roll over the standing foot. In the side view, `sq.joints(…)` gives `heelN` and `heelF`
  for the feet as they land and roll. Stride defaults to 140. For at least one foot down at speed choose
  `'walk'` as gait. For [stairs](contacts.md#stairs-on-either-stage) lay out the rises with `stairs` and drive
  the two feet and their contact shadows with `climb`. Use `sq.checkFeet` to catch a stride beyond the legs'
  reach. For a slope take the level pose to `sq.onSlope(pose,slope,{view,face})` before drawing at the floor
  height. Slope is the change in y for each unit right. `Hillside.stand` does this itself. Use `card.walk` in
  [perspective](depth.md#acting-and-contact).
- `turnTo(p, t, t0, to, dur)` turns him on the spot in front view: his eyes, then his head with a blink, his body
  over two short steps and his tail last. `to` is 2, profile, unless you give another (0 faces us), `dur` .8 s. A
  walk or a climb is posed for the side view. `fromSide(pose)` hands it to the front view at turn 2, where he looks
  exactly the same, so he can turn, walk off and turn back to us without a cut:

  ```ts
  const { x, face, pose } = walkTo(t, 1.3, 3.1, 500, 1200)
  const off = turnTo({ ...fromSide(pose), turn: 0 }, t, .5)
  const p = alive(turnTo(off, t, 3.1, 0), t, 5) // he turns back once he has arrived
  actor.draw(st, x, y, p, { view: 'front', face })
  ```

  Seen from the front `armN` is on the side he turns to, so it is the far arm in profile (a walk's near arm is
  `armF`), and a prop in one paw goes to the far side with it. Turn him before you call `pin`, `grasp` or `carry`:
  a fingertip and a grip stay on their marks all the way round, and a load in both arms goes round with him to where the
  side view carries it. Only a palm lying flat on a desk has to come off for the turn.
- `hop` starts its crouch about 0.3 s before `t0` and is home about 0.6 s after landing: leave it that room on
  either side of the beat. The top is at half its `dur`, at `height`. Height also scales the crouch. The default
  is 40 rig units. In a small hop, check that the crouch is visible at the size the character plays.
- `alive(p, t, seed)`: a breath that starts in the chest, a slow shift of the weight, blinks (about 0.28 s, lids that
  close and open), the tail's sway with its plume a beat behind its root and the curl after that, ear twitches
  and, where the pose doesn't direct the eyes (no `lookX` or `lookY` in its expression), a glance now and then
  (`glance(t, seed)`). A look that comes in fades it out. `expr: { wander: 0 }` keeps the eyes from straying without
  giving them a direction. To keep a blink clear of a cut, give the times the eyes should be shut, in the same
  seconds as `t`. `alive(p, t, seed, 1, [.7, 4.1])` replaces the automatic blinks. `[]` leaves only the pose's
  own. A nearby blink on a turn still takes precedence. The fourth argument scales idle motion (0 leaves the
  whole pose alone). `aimed`, then `hop`, then `alive` give the body its movement over planted feet. Solve
  `pin`, `grasp`, `indicate` and `watch` on that result, so even a breath at full reach leaves the grip and gaze
  on their marks.
- `tailLift` raises the root from the seat toward the hip (0–52 units). The floor, silhouette and
  contact guides use the same position, including on slopes. A pose's `tailBend` (rad) turns the plume further
  than the root along a soft arc and `tailTip` turns the curl about the crown after it. `alive`, `walk`, `hop`
  and `poseKeys` set both (the tail trails a step, a jump and a change of pose, and settles after them); add to
  them for a gust or a flick.
- `withPose(p, {...})`, `mixPose(a, b, k)`, `poseKeys(t, [[t, pose], …], blend)`: a pose change starts and ends at
  rest. `headTurn(k, to, from, dwell)` eases through the middle of a continuous turn. The eyes, muzzle,
  ears and hat move together at the time of each shutter sample. Both local and absolute times work.
  Older calls that pass a frame centre still work, and `heldTurn` returns the angle unchanged.
  A paw moves into and out of a reach along the way,
  the arm turning and bending as an arm does. Two targets can flip an arm mid-blend, since a blend has to cut its
  angles somewhere: one inside the body (behind and below the shoulder, in profile or from behind) and one over the
  head on the far side (from the front). Neither is a place a paw goes. In `poseKeys` a change arrives part by part
  (`ACT`): the gaze first, then the head, the body, and the paws on the key's time (the far paw a moment before the
  near one), nothing starting before the previous key's time; before a big change of the body the lean gives a
  little against the move; the head's tilt settles just past the key and the lean stops on its mark; the tail and
  the ears trail the body and swing past it before settling, the plume after the root. The turn, the reaches, the
  lift and the mouth stay monotone. `poseKeys(t, keys, blend, { plain: true })` moves every part together, as before
  0.19.0. A head turn in `poseKeys` blinks on the way (a look over and back blinks each way) and tells `alive` so
  through the pose's `blinkIn` / `blinkAlso`, so the two never blink side by side; a scene that leaves `poseKeys` for
  another pose within a second of a turn passes both fields on (`withPose(next, { blinkIn: k.blinkIn, blinkAlso:
  k.blinkAlso })`).
- `express(p, name, k)`, `exprKeys(t, [[t, name], …])`, `EXPR`: `neutral smile delighted eager surprised worried focused
  skeptical thinking sad determined tired strained`. Most moments need 0.4-0.8 of one, held, changing on a beat of the
  story. Each reads from the front, in three quarters and in profile. The body carries it across a wide shot: for `sad`
  or `tired` the head and the tail a little low and `sy` near .97, for `strained` a lean against the load.
  `aimed(p, k)` narrows the eyes a little on top of the expression a pose has and draws the body back over feet that
  stay where they stand (strike's `aim`): call it before `hop` and `alive`.
- Background characters: `silhouette: { color, rim, tailRim, k }`. For a crowd too small to act see `paintFolk`.

### Follow-through

Give `perform` an act as a function of time and draw what it returns for each frame. The tail comes along
behind the body, its root first, then the plume and the curl, and the ears come behind the head. A start drags
them. A stop lets them run on and settle.

```ts
// a field of the scene
act = N.perform((t: number) => {
  const p = N.alive(N.poseKeys(t, keys), t, 3)
  return pip.indicate(x, y, ...mark(t), o, pip.watch(x, y, ...mark(t), o, p, look(t)), point(t))
})
// in render
pip.draw(st, x, y, this.act(t), o)
```

- It reads the last second and a half of the act, so a seek gives the same frame. Only the tail and the
  ears change. Every paw and foot stays where the act put it.
- Make it once. It remembers where the act was, so a frame asks for the act about once, however far back it looks.
  Take all the pose depends on from the `t` the act receives: the mark, the weights, the walker's own `x`.
  With a value from outside the tail can't answer it, and a seek could bring back another frame.
- Two actors who look at each other share one act, `(t) => ({ ride: driver(t), hail: scout(t) })`, and so do all who
  depend on a camera or a card that the act moves. The console says `[act]` when one reads what another has moved.
- An act can return everything a frame needs, such as `{ near, small, signal }`, a list or what `grasp` returns. Each
  pose in it gets its follow-through and the rest comes back as it is at `t`. The act is asked for `t` last, so
  it may also move a card or a lever.
- A second argument scales the follow-through and 0 leaves the pose alone. Rehearse the same act you draw.
- Anything else that hangs or trails takes `drag(t, at, { freq, damping, lag })`, where it has got to behind the
  smooth track `at`. `rot: k * (N.drag(t, at) - at(t))` swings a lamp, a strap or an antenna.

### Paws on things

- The same continuous contour runs from shoulder to wrist in every view. `armN` and `armF`
  animate in radians. `sh` swings the upper arm from hanging down, `el` bends at the elbow.
  In `'front'` and `'away'`, `ab` opens the upper arm away from the ribs and `rot` turns the bend around it.
  Without `rot` the resting forearm can lower with `relax` (0–1). For a target on the other side
  of the chest use `across: true` from the start of the reach. `upper` foreshortens the upper
  arm toward the viewer (0.45–1). `slide: [dx,dy]` moves the shoulder on the chest.
- Use `poseKeys` for a whole performance or `mixPose` for a single eased blend. In front view
  they turn the arm between its drawn poses, keeping the forearm visible when it swings
  towards the viewer. A rising arm opens at the elbow after the shoulder moves. Breathing
  and follow-through stop at a straight elbow. Keep the arm fields when adding an offset,
  e.g. `armN: { ...p.armN, sh: p.armN.sh + .08 }`, so the offset travels with the swing.
- For a moving cast check, run setup with `--example gestures` in a scratch project.
  The six panels share the same poses between rehearsal and rendering. Try a costume on
  the crossing wrists, a moving reach or a full extension before using it in a shot.
- To cross both arms set `{ ...N.POSE.stand, foldArms: 1 }` in front view. The near paw rests
  on the opposite sleeve. The other hand tucks behind the elbow. At `0` both arms are free.
  Animate `foldArms` with `poseKeys`, or pass linear progress, e.g. `N.clamp((t - 1) / .92)`.
  The elbows open first and the wrists pass at different heights. Give the arms time to
  uncross before a grab. A reach or pin takes priority. This works on a cutout too.
- `N.wavePaw(p,t,start)` raises one free paw, waves twice and settles back into `p`.
  The body rises and leans off the arm, the head tips toward the paw, the elbow leads the wrist and the
  fingers follow. Pass `'N'` or `'F'` then a count for a different greeting. The arm away from the tail has
  more room. Allow .62 s to raise the paw, .54 s per wave and .68 s to lower it. A reach,
  a touch or folded arms take priority. To wave while carrying, pick the free hand.
  For your own gesture set `armN.flex` or `armF.flex` in radians to turn a free
  paw up as it opens out to its side. `curl` bends the fingers independently.
- For a free swing, prepare `open = actor.gesture('F', POSE.stand.armF, POSE.cheer.armF)`
  **once** on the scene. At time t use `{ ...pose, armF: open(smootherstep(1,1.72,t)) }`.
  It spaces the turn by the motion of the arm you see, even when the forearm comes towards you.
  Pass the view (default `'front'`) and starting pose last for a different stance.
  `lerpArm(a,b,u)` mixes the control angles directly. To time a custom move, prepare
  `paceGesture(u => jointsForPose(u), 'both')` and use its result to map progress from 0 to 1.
  Keep a moving target and the hand that touches it on that same clock.
- `actor.indicate(x, y, wx, wy, o, pose, amount)` points toward a moving mark with the whole body. The weight
  goes toward it ahead of the hand and comes home after it. In front view the arm lowers as the mark comes
  close. The other takes over on its side. It leaves a held prop or pinned paw in place. An `across` pose keeps
  the crossing arm. Pass `{arm:'F'}` or `{arm:'N'}` last to pick one hand explicitly and keep it on that side of
  the shoulder. `amount` takes the gesture out and back, including the opening finger. `maxDrop` and `maxRise`
  bound the angle. With `across`, a resting paw makes room before the other crosses the chest. An explicit
  `relax` (even 0), a posed rotation or a pinned paw keeps your placement. To touch the mark use `pin`. At setup
  use [rehearse](contacts.md#check-between-keys) with
  `(t, check) => check(actor, pose(t), { at:[x,y], draw:o, against:{ table } })`. Add `card` for XYZ, `lock` for
  a grip or a fingertip on a surface, and `extra` for props, and end with `{ stage: this.st }` so that the preview shows the picture before it checks.
  Use `clearForearms: true` to check both sleeves against the face. If the hand moves smoothly but the elbow whips around, try [paceReaches](contacts.md) on the
  whole move. For individual tests, `checkArms(joints, previous)` flags a sudden change, folded wrist or fully
  closed elbow. `checkHands(actor.bounds(x,y,pose,o))` flags a hand crossing another, the head or its brim. Skip
  deliberate contact like a clap. The painter also works on a new character through `paintLimb` in `squirrel.ts`
  and `limbKnots` and `limbShape` in `limb.ts`.

- `actor.bounds(x, y, pose, o)` follows the rendered curve of both sleeves by default.
  It includes hidden portions. Cheeks and muzzle follow the turn, the tail follows the bend
  and the legs follow the rolling heel. The body uses the same curves as the painting, including
  its change of shape in a stride. The built-in `hat`, `cap` and projecting `backpack` use their
  own guides. Inspect a reported frame and add bounds for other gear and props as in [contacts](contacts.md). Pass `{ ...o, sleeves: false }` for a quick two-line estimate of each arm.
  For a custom limb use `limbBounds(knots, 'arm')` with the knots passed to `limbShape`. For a
  moving attachment try `limbBounds(cord.knots, 'cord', prop)`. A named stroke
  `{ name, a, b, r, endRadius }` tapers from the first radius to the second. Omit `endRadius`
  for even width. The round ends extend past a and b. For a shaft ending flush at the grip,
  a rectangle such as `new Solid([-7,-160], [7,-23])` can `follow(prop)` on each sample.

- In a bake, `const mark = sockets(c)` lets you keep an edge from inside any painter.
  Use it even under a mirror or skew. See the [keyboard example](contacts.md#marks-inside-a-painting).
- `pin(actor, origin, pose, mark, o, {weight})` puts a fingertip on a mark. Pass a
  `Solid.surface` or an `Attachment.edge` to guard the approach. Add `pad:true` to curl the
  fingers down on the surface. `armN.curl` or `armF.curl` rolls the fingers from an arch (03)
  to a closed grip on the rim (06) while the middle fingertip stays planted.
  In profile the torso follows the first pad,
  keeping the heels still. In profile and from behind, reaching forward over
  a desk brings the elbow toward the viewer so the sleeve can clear the lip.
  For a raised mark above the desk pass `support: deskEdge` with the pad.
  From the front, the shoulder rolls back for a close mark and a long reach takes the weight with it
  (`sway: false` keeps the hips where the pose has them, on `grasp` too).
  Pin the other hand with `joint:'tipF'` on the resulting pose. The body stays with
  the hand that closed first. A second mark for the same hand, as in pointing at a button and then
  pressing it, takes it straight across. Leave the first on until the second has arrived. Set `brace:false` to keep the torso where you put
  it and `armN.upper` or `armF.upper` to specify the foreshortening yourself.
  A target high behind a shoulder can still force a fold. Check the arms and
  move the target or the seat if needed.
- `carry(actor, origin, pose, art, o, {weight, rest})` puts a load in both arms, from a mug to a crate, standing, walking
  or running, in any view. It finds where to hold it, moves it with the shoulders and keeps it off the face. From the
  front the arms stay behind it: the paws swing out clear of its sides and close round its edges, so what is drawn on it
  can be read. Draw with the returned `pose` and `opts`, which draw the
  load as well. To pick it up or set it down give `rest`, its place on
  the table: close the paws with `weight` while `k` is 1, then bring `k` to 0. Reverse both to put it back.

  ```ts
  const crate = N.bakeFit(c => N.paintCrate(c, R, 140, 90, { shadow: 0 }))       // a field. Its origin is a lower corner
  // in the act
  const go = N.walkTo(t, 1.7, 4.6, 560, 1370, 1, 140, 'walk')
  const early = t < 3, k = early ? 1 - N.smootherstep(1, 1.6, t) : N.smootherstep(4.8, 5.5, t)
  const held = N.carry(pip, [go.x, 900], N.alive(go.pose, t, 4), crate, { face: go.face }, {
    weight: N.window01(t, .35, 6.2, .6, .5), rest: { at: [early ? 600 : 1410, 820], k }
  })
  ```

  At rest the top of the drawing belongs about 200 × scale above the feet, just under the chin (`900 - 200 + crate.oy`
  above), or 230 seen from the front or from behind, where the body doesn't bend to it. What it stands on is never higher
  than 135 × scale, below where the arms carry it, so that a low load like a book still comes up off its table. One carried
  tipped stands lower by half its width × the angle. The console says when a load would go into the face or sink through
  what it stands on. In profile its middle belongs 100 to 140 × scale ahead, in the `'back'` view 80 to 100, and from the
  front or `'away'` within 40 of the actor's own line, on the side they turn to. A place out of reach reports the miss.
  `grips: [[-60,40], [60,40]]` names two points of the art to hold it by, `shift` moves the hold forward and down,
  `angle` tips it, up to .3 either way or .2 for one that comes off a table. A paw more than 44 × scale in from the edge
  brings its whole arm over the front.

  To catch what flies in, aim its flight at the place he will hold it and let `rest` follow it there. Bring it in from
  the side at the height of his chest: from the front a load is drawn below the head.

  ```ts
  // fields: where he'll hold it, and the way there
  const O: N.Pt = [960, 1010], o = { view: 'front' as const, scale: 1.5 }, land = 1.7
  const to = N.carry(pip, O, N.POSE.stand, page, o).prop.pivot
  const trip = new N.Flight(N.Path.bezier({ x: 120, y: 60 }, { x: 330, y: 560 }, { x: 600, y: 820 }, { x: to[0], y: to[1] }), .6, land, { launch: .2, brake: .35 })
  // in the act
  const at = trip.point(t), pose = N.alive(N.POSE.stand, t, 7)
  const held = N.carry(pip, O, pip.watch(...O, at.x, at.y, o, pose, 1), page, o, {
    weight: N.smootherstep(land - .5, land + .2, t),
    rest: { at: [at.x, at.y], angle: -.5 * (1 - N.smootherstep(.7, land, t)), k: 1 - N.smootherstep(land, land + .4, t) },
  })
  ```
- `grasp(actor, origin, pose, art, at, o, {angle, other})` seats a drawing in a hand.
  The art's pivot is the first handle unless you give `handle`. Both `handle` and `other`
  (a second handle) are offsets from the pivot in the art.
  Use the returned `pose` and `opts` together, even at release. The same `prop.point(offset)`
  now locates a light or a tip as the prop rotates. For a free carry, pass
  `chin:{point:[0,-68]}` if the top of the prop is 68 art units above the handle. It moves the
  prop and both grips together to clear the jaw. A sloping edge also takes a local outward
  `normal`. The default `gap` is four actor units. For a fixed prop, check
  `actor.faceGap(x, y, pose, prop.edge(point, normal), opts)` during rehearsal instead. It measures
  clearance from the extended line in stage units, including the nose and cheek tips.
  A negative value flags a possible overlap. Check ears, forelock and accessories separately.
- `sq.reach(x, y, wx, wy, o, 'N' | 'F', pose)` targets the **middle** of the paw. Put its `pt` in
  `reachN` or `reachF`. If it misses (too far or too close to the shoulder), move the character
  (`sq.standFor(wx, wy, groundY, o, pose)` for the near paw). `sq.pointAt(…)` returns a raw target for one pose.
  Use `indicate` when a mark travels past the shoulder.
- For a flat press give `pin` a surface and `pad:true`. Couple the moving top to
  `strike(t, t0, {lock:true}).sink` and get its surface after placing it at each sample. For an
  index finger on the near paw (`POSE.tap`), use `sq.reachTip(x, y, wx, wy, o, pose)`. Check its
  `ok` before putting `pt` in `reachN`. Its `short` measures how far `joints().tip` misses at full reach.
  Check the drawn edge at contact, since the middle of the paw can hit its mark with half the paw inside the key.
  For the other paw (reaching across the chest in 08), use `pointF: 1`, `pointN: 0`,
  `sq.reachTip(x, y, wx, wy, o, pose, 'F')`, `reachF` and `joints(…).tipF`. Both fingers uncurl from 0 to 1.
- For a keyboard (03), `typing(pose, t, k)` lifts each paw off the keys and curls its fingers
  back down on contact. Give the arms separate resting targets in `reachN` and `reachF`.
  `k` fades the whole gesture from 0 to 1, including each arm's `curl`.
- A table or a panel can cover the body while the hands come over it. Draw the actors first, draw the
  shared prop once, then call each returned function in the same frame with the camera unchanged.

  ```ts
  const point = sq.drawBehind(st, x, y, pose, o, 'elbow', 'F')
  st.sprite(table, cx, cy)
  point()
  ```

  `'elbow'` brings the forearm and paw forward. `'wrist'` brings just the paw, for fingers around the
  edge of glass. Omit the last argument for both arms. The scene draws the prop in place of `hold`.
  For [two actors sharing an object](contacts.md#pass-one-object-between-two-actors), use `'grip'`
  after `grasp`. It keeps the fingers closed around the handles while you draw the object once.
  On transparent glass, check both wrists. Bring forward only the hand whose wrist clears the glass
  or the change of colour from forearm to paw can look like a gap. A suit's hand brings the end of its sleeve along, so
  that it isn't left cut off at the wrist.
  The kit's toolbox has its anchor on the handle, so `hold: sq.toolbox` seats it in the paw.
- At a hard surface keep `reachNw: 1` through the last part of the approach, contact and lift. Move the
  target itself. For a button pressed to the right, aim at `buttonLeft - gap`, where `buttonLeft` follows
  the button down and back, and `gap` closes to zero at contact and opens again at release. Blending the
  arm angles here let a finger go through the button a frame early.
- `sq.joints(x, y, pose, o)` gives world points for that frame, including both shoulders, elbows, wrists
  and paws (`shoulderF`, `elbowN`, etc.). `grip` and `gripF` move with the palms even on a
  free wrist. A plain `hold` follows `grip`. For a hand-off with `grasp`, use `prop` for the
  handle's pose and the matching grip for the moving fingers until they close.
  Between two objects blend the targets (`mixPose`). Switching to whichever has the larger weight can
  turn a wrist halfway round in a frame. If the path crosses the shoulder or furniture, add a pose clear of it.
- `reachK` stretches the near arm alone. `reachKF` sets the far arm (default 1). When updating an older kit,
  set both where a custom pose counted on one value stretching both. Typing and cheering already set both.

## Props and structures (`props.ts`, `structures.ts`, `instruments.ts`)

### Building sets from drawings

Make each of these once after the stage. Call `draw` during render. Use them whole or put
a piece of the same painting on a prop, in a window or on a [3D stage](depth.md).

- `paintInset(c,[x,y,w,h],source)` fits art inside another drawing. Use it once at setup for
  a print, a page or a destination on a sign. A source can be a static Art, including one
  cell of a sheet, or `[width,height,paint,options]` as in `pack`. The latter runs the painter
  directly at the new size. See [marks on a print](making.md#marks-on-a-print) for cropping,
  alignment and aiming at part of it.
- `new Vista(R,{horizon,centre,waterHeight,seed,res})` makes a waterfront city with trains, and ferries that
  pass between its islands. Set `district: 'spires'` or `'harbour'` and keep the seed and layout to light the same
  streets and track by day and by night. When the rig's `night` passes .45 the lamps go on, searchlights
  sweep the sky and an aircraft crosses it. Use `draw(st,t,{depth,blur,train})` where train is speed.
  It is the largest set here: beside other full-size pictures give it `res: .83` or so.
  For birds or other traffic between the hills and buildings, add a draw option such as
  `flight: depth => st.sprite(kite, 405 + 86*t, 120, { depth })`.
  For a custom railway set `rail:false`
  and use `new Skyrail(R,route,{scale,ground,piers})`. Give a smooth left-to-right Path and
  optionally a scale by fraction of the route, then `draw(st,t,{speed,cars,phase})`.
  The track and axles share the path. Cars leave room for the next roof in a dip. `piers` is
  a count, or positions like `[{u:.15,base:670},{u:.8,base:702}]` on a sloping bank,
  with `u` the path fraction and `base` the foot's y. For all the piers on a curved bank
  give `ground` a function of x. For instance `ground: x => archY(deck,x)` fits each
  foot to the top of `paintArches(c,R,deck)` at setup. Draw both at the same depth.
  For a wide structure on an arch, use `const ground = archLine(deck)` once. In the bake
  after the bridge, set `const top = ground.footing(c,x,w,R.c.structDeep,5)` and stand the
  walls on that level. The footing follows the line segments that draw the deck.
  An explicit `base` still gives that pier a level footing. `rail.carAt(t,options,i)` gives car
  `i`'s bottom centre (`x,y`), pose (`rot,sx,sy`) and `alpha`, or null off the line.
  For tracking give it the same time and options as `draw`. The cab is 0.
  For a bridge carrying a signal or a different kind of traffic, prepare
  `deck = bakeTrack(R,route,{scale,ground,piers})`. This skips the train drawings and
  carriage spacing. Draw `st.sprite(deck,0,0,{depth})` and put the load on that same
  path and depth. For moving lights use
  `drawTube(st,R,route,t,{depth,segments:'rail',packets:{n:6,speed:140}})`.
  For the sky alone use
  `new Horizon(R,{horizon,sun,seed,res})` and `draw(st,t)`. Give the shore's y in drawing
  units here. The sun is `{x,y,r}` or `false`.
- `paintTerrace(c,R,radius,h,{floors,seed,eye,pitch})` is a stack of round balconies with lit rooms behind glass and
  gardens on their roofs, centred at the foot. Beside the camera give `eye`, how high above its foot the viewer's eye
  is: the floors above that show their ceilings and those below their decks. Without it we look down on all of them,
  as on a block of the city. `paintQuay(c,R,w,h)` is a planted stone landing, and `paintPromenade(c,R,path,size)`
  puts trees, lamps and people along a path.
- To bake a drawing and its reflection on water in one call use `paintWaterline(c,w,h,draw)`.
  Draw from the centre of its foot in a box of width `w`, from `-h` to 0. Leave another
  `h * stretch` below for the reflection. The last options set `alpha`, `stretch` (default .79),
  `ripple` and `seed`. For a rounded edge set `inset` to the distance up from the front to
  the mirror line, e.g. `quayInset(width,height)` for `paintQuay`. For live action use `st.reflect`.
- `new Gallery(R,{wall,stairs,cx,floor,horizon,pitch,bays,res})` makes a curved interior.
  Two small squirrels walk its first gallery. `folk` sets how many. Give `clear` the stretches of wall behind whatever
  has to read, each from x to x: a machine, a board, an actor with ears and tail. They stay blue, with no lit room and
  nobody passing. Gold on an amber wall is lost, and `cx` slides a lit room out from behind it.
  For a fixed focus add `defocus: 2` at setup. It softens the far wall by two drawing units
  and the floor by about one, once. The same option on `bake` or `bakeAt` works on custom art.
  Use `draw(st,t,{depth,blur,lights})`. The optional `blur` adds mip bias during playback.
  Choose `racks`, `offices`, `lab`, `shelves` for walls of books, `window` for a glass
  wall or `open` for pillars. Each floor runs rooms of two to four bays with open bays (`view`) between them.
  Those show the deep hall behind, with its lifts running, and the warm rooms keep to the sides so the middle
  stays blue behind whoever stands there. Stairs go on the right (1), left (−1) or neither (false).
  For another use of the building pass `bay(c,row,col,seed,point)`. Draw into 300 × 320 from
  top left and return true, or return a stock kind. Row 0 starts at the floor, column 0 at cx.
  To put a live actor behind one pane, keep `point(150)` (floor at its centre) or
  `point(150,234)` (a specific mark) and return `'window'` for that bay. Draw the view,
  then the actor at that point with the wall's depth, then the gallery. The glass and
  railing cover the actor as the camera moves. A more distant skyline moves separately.
  On the open wall, set `opening:[left,right]` in stage units. The wings count from the
  window outwards (−1, −2… on the left, 1, 2… on the right). A custom bay clears the desks.
  Set `workstations` to show or hide them. `display(c,w,h,side)` fills the two glass cases
  from bottom centre (side −1 or 1), `false` removes them. `furnish(c)` starts on the floor
  at cx, in front of the rails. `floorDepth` trims the baked floor below the wall.
  Count camera travel when reducing it from 650.
  `hall.at(col,row,u,v)` finds a place on the wall later, in the same 300 × 320 of a bay (without `v`, the floor under
  it): a book that lights up, the shelf something flies to. What you draw there takes the wall's `depth: hall.depth`.
  `paintDepths(c,R,{from,to,top,foot})` paints that deep hall by itself, behind anything that hangs in one.
  `paintFolk(c,R,x,y,size,{pose,fur,face,far})` puts a small squirrel in a lit window or on a far balcony. It is
  too small to act. For anyone who moves use a real `Squirrel`.
  The gallery's staircase and floor are there alone too: `paintStairs(c,R,top,foot,steps,width)` and
  `paintFloor(c,R,y,{cx,horizon})`.
- `new Diorama(R,{rx,ry,thickness,headroom,ground,place})` makes an illustrated model on a
  round stand. Use `draw(st,x,y,{scale})`. Supply `ground(c,model)` for the floor and
  `place(c,model)` to populate it, back to front. `model.local([u,v,h])` locates a site on
  the disc (u right, v towards us, u² + v² ≤ 1) at height h in drawing units. Save a local
  point with `model.marks.set(name,point)`. Follow it with `model.point(x,y,name,scale)`.
  For a hand on the far rim use `model.rim(x,y,u,false,scale)`, true on the near rim.
- `new Exhibit(R,{layers,brass,glass,light,cutaway})` suspends drawings between two collars, y from
  −308 to 221. Give each layer its `art` and `y`, optionally `x`, `scale` and extra vertical
  `travel`. Or try `kind` of `processor`, `cubes` or `stack`. `draw(st,x,y,t,{power,scale,spread})`
  returns a Source. `point(i,x,y,scale,spread)` follows layer i through the move.
  Use `glass:true` for a closed sleeve or `cutaway:true` for two curved readouts with an
  opening between them. To choose their contents try `cutaway:[{diagram:'orbit'},
  {diagram:'bars',values:[.1,.4,.8]}]`. Set `glass` to a colour for a different tint.
  `span` widens the housing and glass together. It defaults to 1.76 with readouts, 1 otherwise.
- `new Panel(R,w,h,{diagram,slant,tilt,frost})` puts a diagram on angled glass. For your own
  content pass `draw(c)` in the options, from top left. `panel.draw(st,x,y,t)` centres the
  glass. `panel.point(x,y,u,v)` finds a position on it in shares from left and top.
  For a panel on a desk try `panel.draw(st,x,y,t,{gain:1.4,spill:.45,power:on})`.
  Gain brightens the print. Power varies the indicator lights and the optional spill along
  the bottom edge, including on custom glass. The same strokes follow the slant and tilt.
  Use `panel.edge(x,y,.41)` as the mark in `pin` with `pad:true` to rest fingers on
  the sloping top. For another rim, add `'left'`, `'right'` or `'bottom'` after the fraction.
  Keep the fingers clear of rounded corners.

### Wind, water and clouds (`stir.ts`)

`st.begin(out).stir(t)` sets the setting moving on either stage. What was baked with `flex` bends to a breeze
whose gusts cross the set one after another, layered clouds drift and the sun's path glitters on the water.
Call it every frame. Two shots of one place keep one clock. `stir(null)` stops everything and `still: true`
keeps one sprite out of it.

- `bakeAt(w,h,x,y,paint,{flex:{root:[0,0],tip:[0,-h]}})` makes a painting that gives in the wind. From the
  painter's origin, name the place that stays put and the one that travels most: for grass its roots and its
  tops, for a bough the trunk and the far twigs. `sway` is how far the tips go in a full gust, by default .07 of
  the way from root to tip, which suits a shrub or a crown. Single stems and tall grass take up to twice that,
  a bough or a pine a hundredth. `flutter` and `leaf` are the leaves' own small movement and their size.
- For a wind of your own keep `const wind = breeze({strength:.6, toward:1, seed:7, gust})` and pass it to
  `stir(t, wind)`. What isn't paint reads the same wind, e.g. `rot: .2 * wind(t, x)` for a flag or `tailBend`
  for a tail in the gust. `span` is how wide the view is in the set's own units (1920 on a Stage, 12 on a
  DepthStage, where a point's place is `x - z/2`). `gust(t, x)` from −1 to 1 comes on top.
- `valley(w,h,R,{...options,res,drift:11})` is `paintValley` in layers, so the clouds pass the sun, the high
  ones slower. Use it like one painting anchored at its centre. `place` and `panorama` take it too.
  For a picture of your own `layered(w,h,[back,front],data)` joins bakes that share the top left corner, and
  `bakeTiles(w,h,1,paint,{drift:8})` is a sheet that passes by itself, 8 units a second.
- The lakes mirror their sky: the low sky's colour along the horizon, the high sky's further in, and near us the
  water's own. `sky` (0–1) on `paintLake`, `valley` or `paintValley` is how much of it lies there. Try .3 for a deep
  blue lake in a warm picture.
- `paintLake` returns where the sun's path lies. Return that from your painter and the water glitters. For
  water of your own return `{path:{x,y,r,h}}`: where the path starts, half its width there and how far it
  reaches toward us.
- On a Stage each stirred drawing is a draw of its own. Bake a meadow as a few wide strips.
- To pose one plant yourself, `st.sprite(art, x, y, { bend: sway(t, 0.05, 3.7, seed), bendFrom: 0.74 })` flexes the
  art from its anchor (or from `bendFrom`, the rim of a pot) instead of turning it as a board. Give
  neighbours different periods and seeds.

### What is aloft (`aloft.ts`)

A view over open land has something crossing it. These bake nothing and cost a few strokes each.

- `drawFlock(st,R,x,y,t,{n,size,toward})` is a line of birds behind its leader at (x, y). They beat their wings, then
  glide. Move x and y with time, e.g. `drawFlock(st, R, 300 + 46*t, 260 - 3*t, t, { size: 26, depth: 4 })`. Keep them
  small and few, away from the action.
- On a DepthStage, make `flock = new N.Flock(this.st, R, { n: 7, toward: -1 })` beside the set and call
  `flock.draw(t, [x,y,z])` each frame before `st.show()`. A post or a head in front then covers them.
- `drawAdrift(st,R,t,{box,n,size,speed,fall,petals})` carries leaves, or `petals`, across a box of the view. They turn
  edge on and flat again, the near ones larger and faster. Give `speed` the wind's direction and draw some behind the
  actor and some in front.

### Individual parts

[Paint the art once](making.md) in a field or init. Live draws run every frame on the Stage.
- For a hillside like 07, make `const hill = new N.Hillside(R)` once. Draw each frame in this order with `hill.back(st,t)`, `hill.stand(st,actor,x,pose,{ scale, face, view })` per
  actor, then `hill.front(st,t)`. `hill.floor(x)` is the ground y. The golden rig picks up the sun
  drawn over the lake. Set `view: false` for your own view behind the bank, `forest: false` for
  a clear horizon or `tree: 'right'` to change sides. The slope and seed are independent.
  A light wind is always there (`breeze`, 0 still to 1 fresh). `back` sets the stage's wind and
  `hill.wind(t,x)` gives the same one to a kite or a scarf. To cue a gust through it, add
  `gust: (t,x) => N.window01(t - x / 1470, 0, 1.32, .21, .89)` to the options.
  Here the wind travels right at 1470 units a second. Return −1 to 1 at each x.
  The stems share a sheet with the rocks and leaves. `flowers: 0` leaves just the grass and foliage.
  Six birds cross the water toward the sun. `birds` sets how many.
- `paintValley(c,w,h,R,{sun,horizon,radius,relief,islands,seed})` is the view across the lake (07) in one bake, for a
  window too. Use [`valley`](#wind-water-and-clouds-stirts) to have its clouds drift.
  `sun` and `horizon` are fractions of the width and height. `radius` and `relief` (height
  of the peaks) are in drawing units. `sun: null` leaves the lake in shade.
  The return value gives the disc centre, radius and horizon in pixels.
  For individual parts, `paintRange(c,w,h,R,{sun,seed,peaks,bare})` is the bare rock far off: mountains in a box,
  highest far from the `sun` (0–1 across) and lowest beside it. `peaks: [[.3,.98],[.42,.5]]` places summits of your own,
  across and up. `bare: true` is for a moon: hard light, deep shade and no air at the foot. Put wooded hills or water
  in front. `paintRidge` takes ridge points (`knots`) in shares of the rectangle.
  Use `rugged` (0–1) for harder planes on a rocky or icy slope. `forest` sets the height
  of the tallest trees in drawing units. With both, cliffs open under the trees, and from `rugged: .5` up the
  hill is a cliff itself (05): a wall of blocks stepping down, with trees only on its shelves.
  Keep the `seed` and knots to light the same skyline from a different `sun` (fraction across).
  To light a cabin on a cliff, add a `crest(c, ground)` callback to `paintRidge`. It runs
  before the trees. In drawing units, `ground.y(x)` follows the actual broken edge.
  `ground.y(x, w)` gives the highest point under a level base of width w centred at x.
  For a flat floor over a hollow, `const y = ground.footing(c, x, w, R.c.structDeep, 3)`
  fills the gap with a three-unit lip and returns the floor height. Draw the cabin with
  its bottom at y. For your own hill or shelf use `new GroundLine([[0,152],[80,128],[215,141]])`.
  Give points from left to right. Keep the entire base inside the line.
  `paintLake` lights a path on the water under `sun` (null hides it). `path` is half its width at the horizon.
  `paintIsland` includes its reflection.
  Place the high shore with `crest:1` (right) or `-1` (left). Changing `light` keeps the same island.
  `paintCrown` puts the base of a clump of leaves at the origin. `paintRock(c,R,w,h,{seed,base,lit,light,round})`
  stands on it, two or three blocks leaning together when it is wide. `paintBoulder` takes the same options but `round`:
  one low dome worn smooth, for a meadow or a shore. Keep it wider than tall. `paintDaisy` and `paintPetal`
  work separately, so a petal missing from the flower can move with the wind.
  `paintWildflowers(c,R,w,h,{n,seed,petal,heart,shade})` and `paintSpray` grow
  from the bottom centre. `form: 'spire'` grows tall spikes like lupins, which break the level of a meadow. Try `broad: true` for large leaves and `tip: .8` for rounder ends.
  The clump fits the width and
  height even for a tall planter. For a single leaf, `paintLeaf` accepts `fit: [left, top, w, h]`
  to keep the whole curve in a box around its stalk. `paintBough` fills a top corner.
- For a trailing pot, ivy around an opening or a shoot behind a railing, give the vine a path
  from root to bud. Bake it with its support. Leave 1.2 times `size` around the path for leaves.
  The same `seed` keeps the leaves in place as the light changes. `size` sets leaf length.
  `pairs` overrides the count along the stem. A `tip` of 0 is pointed, 1 rounded.

  ```ts
  const stem = N.Path.through([{x:34,y:41}, {x:102,y:73}, {x:91,y:211}]);
  N.paintVine(c, R, stem, {size:22, seed:12, edge:R.c.leafLit, light:[1,-.4]});
  ```
  In `paintCloud` and `paintCloudBank`, `edge` from 0 to 1 narrows the light on the billows to a sliver. Below 0 it
  covers the heap, and at −1 only the foot is in shade: a cloud that faces the last light.
- `paintBushes(c,w,h,top,{base,lit,r,seed})` fills a bank from the ground up to an uneven line near `top`. Heads of
  the default size are the middle distance: a hedge, the planting under a deck. `r` is the largest radius, or
  `[from,to]`. With `r` reaching 100 or more they are the plants near the camera, broad leaves that arch over with sprigs standing out of them, and
  `blades` (0–1) turns a share of them into long narrow ones. At night the near ones take `base: leafNear,
  lit: leafTealLit`. A cool `base` under a warm `lit` is a lamp on a hedge. Hold `seed` while `light` and
  `litK` change and every leaf keeps its place.
- Nature: `paintPines` (loose groups of spruces growing out of low leaves, `ground: 0` to stand them on the
  edge), `paintLeaf` (`bow` curves it, `tip` rounds its point, `edge` a lit edge; a vein with `rib`),
  `paintPottedPlant`, `paintSmallPlant` (for ivy use `paintSmallPlant(c,R,1,5,{count:3,length:190})` with length
  from the rim before scale), `paintCloudBank` (a bank standing behind a horizon), `paintCloud` (a cloud afloat:
  a high head off the middle, its shoulders, billows running out along a flat base that sinks into the sky;
  `streak`: one of the thin level clouds near a low sun), `paintMeadow` (`paintMeadow(c,w,h,R)`, a strip of long grass in clumps with
  small daisies, for any outdoor rig, `wind` 1 right or −1 left independently of `light`, `body` sets the height of its solid part),
  `paintWipeTree` (a foreground tree that can carry a wipe), `drawMoonR3`, `drawGlints` (strokes of light coming
  and going on water; with a `color`, the upright streaks a polished floor mirrors of the lights above it:
  `streak: 0` for water in a colour of its own).
- For the halls in 01–04, 06 and 08, `paintPlatform(c,R,rx,ry,th)` centres the elliptical top on the
  origin. Pass `{reflections:[[.25,.08,R.c.windowWarm]]}` to pick up a nearby window on
  its top and side. The same `reflections` fit a `paintHallRing` seen from below. Each entry
  gives x (−1 left to 1 right), half width in those units and colour. For custom metal clip to
  its shape, then `reflectedBars(c,centreX,top,radius,height,reflections,polish)` with polish
  from 0 to 1. Use `st.reflect` for a moving subject.
  `paintGlass(c,R,w,h,draw)` puts the origin at the upper left for the readout. `light` colours its edge and its sheen,
  `tint` the pane, `frost` (0–1) covers what is behind it, for text that has to read, and `radius` rounds the corners.
  `paintConsole`
  takes a draw function for its sloping screen (`{ draw }`, 490 × 275). `paintGripper` takes elbow and
  wrist points from its mounting. `paintDome` sits on its baseline, broad bands with tall lit glass between them and a garden behind it, and
  takes `inside(c)` for the middle bay. In that callback the dome is 2 units wide and 1.12 high, with the origin under
  its centre.
- `paintVitrine(c,R,w,h,inside,{light,brass})` puts a round case on the floor at (0,0).
  Paint from bottom centre inside `inside(c,width,height)`. For a moving exhibit, pass
  `undefined` there and bake twice, with `part:'back'` and `part:'glass'`. Place the subject
  between the two draws. Add `posts:false` to the glass to leave the view clear.
  `const {width,height,base,arc} = N.vitrineSpace(w,h)` gives the space inside, from
  (x,y−base) up by height. Keep the wings or tips inside that width on every frame.
  Finish with `st.reflect(x,y,w,110,{arc})` on a polished floor.
- `paintTelemetry(c,R,w,h,{levels,draw})` fills a wide display with rails and gauges. The drawing
  in the middle takes a square from −1 to 1 on each axis. `paintReadout(c,R,w,h,{diagram,values})`
  draws one of `bars`, `pie`, `ring`, `network`, `wire`, `warning`, `orbit`, `code`.
  Add `companion:'bars'` or another diagram for two instruments on one panel. A main
  `code` or `bars` display or `focus:true` uses the whole panel. For a live prop on a desk,
  `paintWorktop(c,R,w,{depth,shift,wash,surface,polish})` takes light on the top and a drawing in its plane,
  centred at (0,0). `polish` from 0 to 1 adds inlays and reflections of the trim.
  `worktopPoint(w,u,v,options)` places upright props on that surface. (0,0) is the back left.
- `drawProjection(st,R,x,y,r,t,{open,draw,orbits})` lifts an image from a lamp at (x,y). In `draw(x,y,r,layer)`
  pass the layer options to your own drawing. `projectionAt(R,x,y,r,options)` gives the light for actors.
  Each `new Orbit({radius:1.5,tilt:.4,roll:-.1,rate:.6,marks:2})` draws around the projected subject.
  Keep it on the scene. At the centre (cx,cy) and current radius r, `orbit.at(cx,cy,r,t,i)` gives a mark
  to follow, such as one end of a `Flight`. Around a different subject, call `orbit.draw(st,R,cx,cy,r,t,'far')`,
  draw the subject, then draw the `'near'` half. These orbits are illustrations on the 2D stage.
- In a window or on the open ground, `paintScree(c,R,w,h,{rock,base,lit,seed})`
  scatters receding stones across a plane. Start at the upper left. Use
  `clear(x,y,width)` to leave a road open and `stone(c,w,h,seed)` to replace
  each stone with another drawing centred at the foot. `paintStone(c,R,w,h,{seed,ground})` is one of them.
  `paintPod(c,R,w,h,{ribs,end})` and `paintArray(c,R,w,h,{slant,draw})` stand
  at bottom centre. `end(c)` draws into a circular cap of radius 1, `draw(c)`
  into the tilted glass from (0,0) to (w,h). So that no two hulls of a base are alike, give one a
  `tower`, another a half-round `fan` window, or `glow: true` for the lit glass tunnel that joins them. A `seed` changes
  its doors and machinery.
  `paintOpening(c,R,w,h,{outline:d=>path})` follows a custom shape at each
  inset distance `d`, in the same coordinates as the wall. Paint the view
  first, or supply `inside(c)` to clip and draw it inside the opening. Set
  `lamp:0` if you are placing the strip lights yourself.
- A jeep for open ground: `rover = new N.Rover(R, road, {scale, face, base, stripe, driver, load})` on a Path that
  runs left to right. It sets down its own prints. Draw it with `rover.draw(st, rover.ride(place, t))`, where
  `place(t)` is how far along the road it has got. Decrease that to drive left, which is how it faces unless `face`
  is 1. The wheels, the dip as it brakes, the aerial and the dust all come from `place`. `ride(…).beacon` is the lamp on its roof and
  `ride(…).frame` places anything fixed to the body. `paintRover` is one that stands still.
- `paintChip(c,R,size,{yaw,pitch,core})` turns a board by `yaw` radians. Use negative `pitch` to see the
  underside, positive for the top and `core: true` for the block between them. To spin suspended glass
  cubes live, use `drawCube(st,R,x,y,size,angle)`.
- Technology: `codePage` + `drawCode` (illuminated code that types), `paintMonitor` (an idle screen's strips and
  its light on the stand and the surface: `chrome: 0` for a plain glass a scene draws on, `glow: 0` for a screen that
  is off, `side` a panel down its right), `paintKeyboard`, `paintRouter`, `drawTube` and `drawPacket` (glowing
  conduits and their data; a pulse sent along one says which way it runs with `pulseDir`, 1 toward the path's end or
  -1 toward its start, and leaves a wake behind it), `pathThrough`.
  `paintKeyboard(c,R,w,{key})` calls `key(c,row,column,w,h)` at each key top's centre.
  Return true for a key you draw separately.
  For the data road of 05 use `drawTube(st,R,path,t,{width:15,segments:true,packets:{n:11,speed:84}})`: fine
  streams, most of them warm, flowing round a core that never breaks, with bright plates riding above. The
  light runs at the packets' speed. Give `scale(u)` the function its deck has in `bakeTrack` to narrow it with
  distance. `s0` and `s1` draw one stretch, so a road can pass behind a house and in front of its post.
  For small lit cars on two rails use
  `drawTube(st,R,path,t,{width:16,segments:'rail',ring:84,packets:{n:12,speed:211}})`.
  On a left-to-right path the cars ride above the edge. Negative speed runs them back.
  `packets.size` sets their size before variation. The kit scales crowded cars down.
  Use `convoy:3` to run groups of three.
- Light: `drawShaft(st, R, x, y, pool, { color, k, shaft, tint })`, a shaft from (x, y) onto a pool that turns the
  surface toward the light's colour, its hue against the room (`shaft: 0`: the pool alone).
- Interiors: `paintDeskLamp` (it warms the edge of what it stands on by itself; `pool: 0` on a surface seen from
  above), `paintPendant` (`crown`: the deep bell of reference 05, with that much more room baked above),
  `drawLampLight` (the bulb, a halo out of the shade's mouth along `dir`, a faint cone, a pool; `wall`: a patch of
  the wall right behind it), `drawMotes` (dust in the light: draw it before an actor, whose face it would speckle), `paintMug`, `drawSteam` (wisps over a cup), `paintReadingChair`,
  `paintChairBack` (`reach: 40` draws the seat out under the feet of someone in profile), `paintHighChair`,
  `paintLowChair` and `paintArmchair`.
  The last two split into `'seat'` and `'back'`. Draw the sitter between them. For a low
  armrest in front of the knee use `paintArmchair(c,R,s,'back',true)`. Check that
  it clears the moving sleeve. For light in the distance, use
  `drawWindowGlow` (the light stays on the box, no veil in the air; over a tower of racks in a dark air it wakes the
  tower's own bays, brighter and more of them as `k` rises). Return the bay data from the painter, then draw the glow
  at the sprite's `depth` before the next wall. It shares the tower's `haze` unless you set one. `panes` lights a grid
  of your own.
  A lamp's light is read on what it lands on: draw `drawLampLight` after the things that stand behind the lamp, and
  pass the lamp as a `Source` to the sprites near it.
- Structures: `paintCylinder` (a tower of racks: cabinets, fans, a terrace with masts on a `flat` cap, so leave
  room above `top`. `x` is its left edge. `slits` sets the columns per tier. Three on a wide drum leave room for
  the status banks, vents and fan grilles. `fanStep` sets the rows per fan, 0 leaves just the racks),
  `paintRackWall`, `paintRack`, `paintHangModule` (a suspended module, `{below:true}` shows its underside) and
  `paintHallRing` (the ring over a hall of machines, seen from below); the three rack painters and
  `paintCylinder` return `CylData` (where their bays and lights are, each with `a` where mist dims it), which
  `drawWindowGlow` reads from the baked art. `far` on a tower tones it for its distance (`farTone`: faces toward
  `towerFar`, lights dimmer and never out). A few of a tower's lights are the bright ones and the rest sit a
  step under them, fewer bright ones with `far`, so a tower beside the action does not outshine it; `mist` lays
  the air at a far thing's foot. `paintBalcony`, `paintArches` (`style`), `paintArchWall` (`slots`. `panes: [3,2]` puts
  bars across its opening, and `sun` is the colour of a low light outside, which fills the wall's thickness), `hazeOf`;
  `paintInterior` (a lit cut-open room: `timber` for the posts and the beam of its back wall, `lamp.hood` for a solid
  shade that leaves the wall above it dark) and `paintSlabEdge`; machines: `paintCrate`, `paintConveyor` +
  `conveyorDashes`, `paintPress` + `paintPressRam`, `paintMoldShelf`, `paintGear`. For two meshing wheels use
  `const pair = gearPair([x,y],[u,v],16,21)`. Bake each once with `paintGear(c,R,pair.first)` or `pair.second`,
  allowing `.r` on all sides. Place each at its `.center`. Give the first sprite angle `a`, the second
  `pair.follow(a)`.
- A city is `paintSkyline(c,R,{from,to,y,height,centre,gap,ranks})`: towers in small groups with sky between them,
  low where the view opens at `centre` and tall at the sides. `ranks` goes from 1, a hint of a city behind a hill,
  to 4, which adds close towers that can run out of the top and frame the picture. One `seed` is one city by day and
  by night. By day its towers are blue glass and pale stone, and the towers of `paintTower` take the same coats.
  `glow` (0–1) is the light of its streets, standing between the towers. `behind()` paints once the towers stand, before
  the houses and gardens along the front: the glow of a town goes there. It returns what is lit, for
  `paintShine(c,y,shines)` to lay on the water at its foot.
  `paintTower(c,R,x,y,w,h,{kind,far,sun,bay,model})` is one building centred at its foot. Its `kind` is the outline:
  `slab`, `setback`, `peak`, `round`, `arch`, `blade`, `lantern`, `twin` or a low `block`. `far` from 0 to 1 sinks it in the air,
  `sun` is the side its light comes from and `bay` a tall lit window up that side. With `model: 1` it is the
  glass building of a lit model on a table. `paintHighrise(c,R,x,y,w,h,{crown,lantern,uplight})` is a brighter one,
  glass from its foot to its crown. Stand one or two among the dark ones.
- For an angled cutaway, give `paintInterior(c,R,room)` a `floor` at the left edge, `floorRight` at the
  right and `floorBack` at the rear wall. Add `floorRows:5` for staggered planks. Its returned `point(u,v)`
  places a foot or a shadow across the floor (u from left to right, v from wall to cut, both 0–1).
  Get the same placement before painting with `interiorPlanes(room).point(u,v)`. Finish with
  `paintSlabEdge(c,R,room.x0,room.x1,room.floor,26,{rightY:room.floorRight,litTop:true})`.
  This is a drawing. Use DepthStage for a moving viewpoint in space.
- Posts, frames and rafters share `paintBeam(c,R,a,b,width,{pins:true})`. The ends stop at `a` and `b`.
  Starting at the left eave, try `const roof = {peak:.4, drop:30, back:[-90,-32] as Pt}`. Clip with
  `c.clip(gable(420,140,roof).cut(240))`, paint the room up to the peak, then restore the context
  and draw `paintGable(c,R,420,140,roof)`. Save the context before clipping. For a canopy omit the wall
  and use `truss:false` for an open front. `sky` sets the light on the tiles separately from the lamp inside.
  Each row overlaps the one below it. Its lit edge stays visible on the gable even with `back:[0,0]`.
- Live things (`live.ts`): `StarField` (every star twinkles, a few sparkle; fine dust between them), `Counter` (a rolling counter),
  `drawSun`, `drawMoon`, `flare`, `fadeIn`, `corner` (a safe-area corner for a small overlay).
  `new Flame(hot, core, edge)` is a fire for a torch, a candle or a beacon: `draw(st,x,y,height,t,{wind,sparks,seed})`.
  `drawCable(st, cablePath(a,b,sag), {pulse})` hangs a wire and sends a light along it. `drawTraffic(st,path,t,{n,speed})`
  puts small lights on a road both ways. `drawPlume(st,points)` is what something leaves behind it as it flies.
- Helpers: `bakeFit`, `bakeAt`, `ell`, `lgrad`, `rgrad`, `smooth`, `rr`, `polyPath`, `label`.
  `bakeFit(paint,{res,flex,defocus})` finds the box of a prop or a group of props drawn from one origin, and that origin is
  its anchor. `bakeAt(w,h,x,y,paint)` is for a picture with a size of its own, such as a wall. Whatever leaves that box is cut.

### Furnishing a room (`room.ts`)

A shelf looks lived with when its books differ in height, lean, and make room for something kept there.

- `paintCabinet(c,R,[x,y,w,h],{rows,cols,lamp,fill,label})` is the bookcase, or a bank of drawers: without `fill`, or where
  it returns `false`, a drawer closes the cell. `label: (row, col) => 'A – C'` writes on its plate. A `lamp` colour hangs
  a slim light under every board. `fill(c,{w,h,row,col})` starts at the middle of a shelf's edge:

  ```ts
  const shelves = N.bake(720, 540, c => N.paintCabinet(c, R, [0, 0, 720, 540], {
    rows: 4, cols: 3, lamp: R.c.lampLight, fill(g, { w, h, row, col }) {
      g.translate(-w/2, 0)
      N.paintBookRow(g, R, w, .93*h, 10*row + col)
    }
  }))
  ```

- `paintBookRow(c,R,w,h,seed)` starts at the left end of a shelf: volumes in sets, a few odd ones, one leaning, a pile
  lying flat, and where there is room something kept among them. `keep: false` leaves only the books.
  `paintBooks(c,R,w,{n})` is a stack for a table or the foreground, of three unless `n` says otherwise. It returns the
  height of the top cover, for what lies on it.
- `paintPage(c,R,w,h,{heading,picture,lines})` is a sheet of paper round its middle, to hold, to send or to pin up.
  `picture(c,w,h)` draws in a box of its own above the text. `paintOpenBook(c,R,w)` stands on the foot of its spine with
  its covers to us, a book someone else is reading. With `pages: true` it is open to us, or `pages(c,w,h,side)` draws on
  each page. Both go straight into `carry`. `paintAcorn(c,R,r)` is one acorn, about 2 × r tall.
- `paintKeepsake(c,R,kind,h,seed)` is one thing on a shelf, a desk or a sill: `lamp`, `globe`, `acorns`, `clock`,
  `picture`, `sand`, `plant` or `vase`. The lamp lights what is round it, so paint it after its neighbours.
- `paintPicture(c,R,[x,y,w,h],{print})` hangs a framed print on a wall: `peaks` (the moon over mountains, as in 05),
  `planet`, `leaf`, `sea` or `acorn`. Give each its own, or a `seed`: pictures with seeds in a row all differ.
- `paintLadder(c,R,h)` leans on a high shelf. `paintRug(c,R,r)` is a round woven rug seen from above. For a room seen
  from the side press it flat with `flat: .3`.
- `paintWindowLight(c,R,[x,y,w,h],{panes,arch,drift})` is the sun or the moon through a window onto the floor, in a
  picture of the floor from above. Its top edge lies at the wall and `drift` leans it as the sun stands. It is gold by
  the wall and turns rose and violet as it goes, where a plain warm light would leave a brown stain on a blue floor.

### Old stone (`stone.ts`)

For a temple, a square, a lookout or a harbour light. Each stone is a little different, and what faces the light is
warm while the rest goes to the shade's violet.

- `paintColumn(c,R,h,{r,eye,ivy,seed})` is fluted, on a moulded base. `eye` is the height of the viewer's eye above its
  foot, so the rings bend up above it and down below. `ivy` (0–1) climbs it.
- `paintFlags(c,R,[x,y,w,h],{size,sun,moss})` is the floor seen from above and `paintInlay(c,R,r,{points,colors})` a star
  set into it. Paint the inlay in the same bake and lay it with `facing: 'ground'`. `sun: [dx,dy]` is where the light
  comes from on that floor, which is what makes the edges of the flags catch it on the right side.
- `paintBalustrade(c,R,w,h,{n})` shows what is behind it between the balusters. Half a post stands at each end, so
  `bakeTiles` joins one length to the next.
- `paintBrazier(c,R,h,r)` is a bowl for a [`Flame`](#individual-parts), its rim h above the foot. `paintStoneTower(c,R,r,h,{tiers,far,lit,ivy})`
  carries one too, in a bronze dish at (0, −h).
- For metal of your own, `metal(c,R,left,right,brass)` returns a gradient across a turned piece: one broad light, a dark
  line at the horizon and what the floor throws back. `stoneIn(R, colour)` returns one stone's tones in this light: `lit`,
  `base`, `shade`, `deep` for the joints and `glow` for the edge that catches it.

## Camera and transitions (`camera.ts`, `motion.ts`)

- `cam(x, y, zoom, rot, back)`, `camKeys`, `camLerp`, `shotMove`, `frameRect`, `zoomThrough`. Give the video's
  places one world and name its framings as cams in a module of your own, so two scenes that meet on the same
  framing agree by construction.
- A camera that rests longer than a beat turns the picture into a still. `st.cam = N.hover(cam, t)` floats it, up
  to 18 px at depth 1 and slower than 9 px a second, so the layers keep parting. The third argument fades it, 0
  where a join needs the exact frame. Leave it off for a hold that should be exact. On a DepthStage call
  [`st.hover(t)`](depth.md#space-orientation-and-time) after setting the view.
- After setting `st.cam`, try `st.spriteMargins(back, x, y, o)` in `rehearse` before a move.
  Give the backdrop and placement from `st.sprite`. A negative `top`, `left`, `right` or `bottom`
  tells how many drawing units that edge lacks. Extend the painting or tighten the framing once
  for the whole shot. Leave some room for filtering. This checks a flat rectangle including
  crop, scale, anchor, tilt, mirroring and magnification. Allow separately for holes and masks.
  To cover just a window, add `[x,y,w,h]` in screen units as the last argument. In a perspective
  view check a spatial backdrop with `st.coverScale` instead.
- `worldUnder(st, f, o)`, LAST in `render()`: the previous scene over this one through a mask, by `f.tin`:
  `{ kind: 'iris', x, y, from, to }` · `{ kind: 'rect', rect, to, radius }` · `{ kind: 'wipe', angle }` ·
  `{ kind: 'through', rect }` (a matched zoom-through: draw this scene under `throughAt(tin, rect).mag` with
  `st.withMagnify`) · `{ kind: 'fade' }`; plus `zoom: { x, y, to, tx, ty }` (the old frame pushes into a point that
  travels to where the same thing stands now).
- `camProject(cam, x, y, d)`, `camRect(cam, rect, d)`: an object's place under another scene's camera. Every opening
  comes from the thing it opens through, never typed pixels. `handoff(base, u, side, { dx })`: the same move in both
  scenes across a wipe; `wipeEdge(tin, angle)`, `openK(tin)`, `exitK(f)`.
- Motion helpers: `Path`, `glide`, `pop`, `spring`, `stagger`, `bob`, `sway`, `trail`, `ballistic`, `shake`,
  `resample`, `morph`. What arrives starts from rest and settles: `pop` and `spring` leave with no speed, pass their
  mark once and come back (`pop(t, t0, { over: 0.06, squash: 0.05 })` is a calm one, for a thing that arrives without a
  show), `stagger`'s gaps shorten gently toward the last entrance, `bob`, `sway` and `shake` wander without repeating
  or stalling. For a move of your own: `lead(u)` (four fifths of the way by half time, then a long arrival: a thing
  that leads; what answers it takes the even ease), `springRest(t)` (a spring let go at rest), `drift1(x, seed)` (a
  wander of about -1..1 that never stalls), `softLimit(x, m)` (a limit without a corner).
- `strike(t, t0)`, one contact's clock: `aim` (taking aim before it: `aimed(pose, aim)` narrows
  the squirrel's eyes and draws it back), `press` (the paw in, resting, lifting slowly), `sink` (how far what was touched is pressed
  in: move a key or a button by it times its depth, so it goes down under the paw and comes back up just behind it),
  `light` (none before t0, full from t0, half gone every 0.3 s: a Source's `k`) and `glow` (the afterglow of what was
  touched); the contact lands on the first output frame at or after t0 (the approach ending, the paw resting and the
  light full all through that frame), at any frame rate.
  For a physical press, use `strike(t,t0,{lock:true})`. It works in seconds through every
  subframe and keeps the paw seated on the moving key. See [pressing a switch](contacts.md#a-press-on-either-stage).

### Passing movement between shots

- To fit an existing move to new words or beats, prepare a clock once.
  Each pair gives a time in the scene and the corresponding second of the action.
  For example, `const act = N.retime([[0,0],[2.81,2.48],[4.92,2.48],[9.1,6.5]])`
  gives a 6.5 s handoff a 2.11 s hold. Use the words’ starts minus the scene start
  in the first column for a narrated scene. Keep this column increasing.
  Use `const t = act(now)` for the object and both reaches. Pass scene time `f.lt` as
  `now` in render and the sampled time in rehearsal.
  The action eases to exactly 2.48, stays there and continues smoothly. A test like
  `t >= 2.48` can light a lamp without flickering. Use scene time for the breathing,
  blinks and the spread of that light during the hold. Solve the grips **after** the breath.
  Keep timeline overlaps on their shared clock. If a match moves with the action,
  give both sides the same retimed mark. The clock rests at its ends and holds
  outside them. Pass `'free'` last for motion already underway at the first and
  last marks. Check [arm speed and contacts](contacts.md) again after retiming.
- `sweep(u, peak)` takes a move from rest to rest. Set the fraction of its
  duration where it moves fastest. To concentrate more of the travel there,
  use `sweep(u, peak, accent)`. From 0 to 1 the peak speed rises from three
  to four times mean speed. The ends stay at rest. The same clock can
  drive a camera and the object it follows.
- `wave(t, hit, origin, point, {speed})`
  gives each object its own `at`, `age`, `rise` and fading `flash` from one
  event. Positions here are `{x,y}`, time is in seconds.
- For a pan during a zoom, build a `cameraTrack` once. The motion of the centre across
  the chosen plane (`depth`, default 1) accounts for how large the plane is on screen.
  A shot can be fixed or follow a moving subject. During the change both shots are sampled
  at the current time. Give non-overlapping intervals in seconds. Use `camKeys` for one
  move through waypoints.

  ```ts
  const shots = N.cameraTrack(N.cam(1550, 630, 2), [
    { start: 1.3, end: 2.6, to: N.cam(610, 630, 1.5), launch: .22, brake: .58 },
    { start: 4.2, end: 5.4, depth: 1.6, to: t => N.cam(1110 - 8*(t-5), 176, 2.6) }
  ])
  // In render, before begin
  st.cam = shots(t)
  ```

  For a straight move in any space, including the eye or target on DepthStage,
  `const roll = N.travel(1.3,2.6,{launch:.22,brake:.58})` gives the same timing as a
  `Flight`. Use `roll(t)` from 0 to 1 to interpolate all three coordinates.
- Bake a band of mist or suspended flecks along any path with
  `paintMist(c, R, path, width, {base, lit, accent, dust:970, seed:4})`.
  Width is a radius. Leave space on either side for the fading edges.
- For a sky in space, `st.nebula(w, h, [{path, width, base, lit, accent, seed}], {light})` paints banks of glowing gas
  in folds, cut out clean where they face the light and dissolving on the other side. It returns an Art for `st.sprite`
  with the paths and the anchor from its middle. The GPU paints it in the time of a frame, so make it as large as the
  camera travels, and give each bank a sheet and a `depth` of its own: they slide past each other. Vivid colours hold
  up there: a deep `base`, a strong `lit`, and a pale `accent` for the hottest edges.
- `st.planet(x,y,r,{craters:1,day,day2,night})` uses `day2` for the lowlands. Craters face the light, thin out at a
  distance and give way to `surface` when drawing a map. `bands` from .5 up makes a gas giant, with belts and a storm.
  `surface: {clouds:.8, cities:1, drift:.02*t}` is a living world, whose storms turn as `drift` grows.
  `surface: {map:'earth', spin:-.35, tilt:.7}` draws the real continents, here with the North Atlantic in the middle.
  A world with a surface has blue air in every setting. `atmosphere` changes it.
- `path.roll(distance, radius)` rolls a wheel or a ball on a smooth track
  from left to right. Use the returned `x,y` for the axle, `rot` for the
  spin and `contact.x,contact.y` for its shadow. The distance is measured
  along the ground, so you can ease it or reverse it without sliding.
  For a track drawn right to left pass `-1` last. `paintWheel(c,R,radius)`
  paints around the axle. Replace the hub with `{hub:c=>…}` (unit circle).
  Before animation check `const {radius,s} = path.tightestTurn()`. If the radius is
  close to the wheel radius or the track width plus a car, open the curve near
  `path.at(s)`. It checks local bends in the sampled path. Check distant sections for
  crossings separately. Pass 1 or −1 to test just the side used for `roll`.
  For a rigid body spanning a bend use `path.chassis(s0,s1,{height:33,clearance:4})`.
  Give increasing arc lengths. Put the centre of its bottom edge at the returned `x,y`
  with `rot` and `width`. `clearance` is the smallest gap under that span. Give the
  full height to fit adjacent bodies through a dip. A bend that doubles back within
  one span needs shorter cars or a wider turn. Attach the axles with `roll`.
- Build a `Flight` on a `Path` once. Use `flight.point(t)` for eyes, light and
  aim, `at(t)` for heading and speed, `wake(t, seconds)` for a tapered trail.
  Supply `from` and `to` functions for moving hands or sockets. They keep the
  object attached outside the trip and carry the motion into and out of the arc.
  They can be sampled on either side of a time, including during a seek.
  `launch` and `brake` are acceleration and braking times, both in seconds.
  A zero brake brings the object to the mark at speed.

  ```ts
  const trip = new N.Flight(
    N.Path.bezier(send(1), {x:650, y:117}, {x:1210, y:230}, catchAt(3)),
    1, 3, { from:send, to:catchAt, launch:.24, brake:.48 }
  )
  // In render, set the camera before begin. Aim ahead with a negative lag.
  st.cam = N.follow(base, t, u => trip.point(u), { lag:-.06, weight:pan })
  // After drawing the set, draw a visible signal, or place your own art at trip.point(t).
  N.drawSignal(st, R, trip, t, { r:12, trail:.32 })
  ```

  A signal comes up over the .28 s before it leaves and stays on its mark once it has landed, until `alpha` takes it
  away. With a `from` it is there from the start, in the hand. `r` is its size (10), `color` its light, `trail` the
  seconds of its way that glow behind it (.27) and `pulse` the ring as it lands (1, or 0 for none).
  `trip.point(t)` is an `{x, y}`. A joint or a point of a prop is an `[x, y]`.

- For a subject shared by two live scenes, give each its own world mark
  `{x,y,r}`. Use a centre and one length, such as the radius of a globe.
  In a common module, project those marks with their opening and closing
  cameras. During the timeline overlap both scenes compute the same
  screen position and radius. The incoming one sets `handlesTransition = true`.

  ```ts
  const track = (u:number) => N.matchAt(u,
    N.focusAt(outCam, small), N.focusAt(inCam, large), {bow:-63, peak:.4})
  // In the first render, during the exit
  st.cam = N.matchCam(small, track(f.tout))
  // In the second, during entry
  const focus = track(f.tin)
  st.cam = N.matchCam(large, focus)
  // After drawing that scene and before st.end()
  N.worldUnder(st, f, {kind:'match', focus, postFrom:oldRig})
  ```

  The new world opens inside the shared object first. Add `closing:true` for
  the return trip, which reveals the surroundings first. Both cameras render
  directly at their new scale. `bow` is the sideways deviation at halfway in
  pixels. For a mark at a Stage depth other than 1, give it to `focusAt` as the
  third argument and to `matchCam` as `{depth}`. Keep any camera `rot` and
  `back` there too. Both scenes can use the same absolute clock `f.t` for the
  motion of the object itself.
  With a mark in [world space](depth.md#space-orientation-and-time), use
  `st.frameOn(at, radius, focus, {yaw,pitch,fov})` in place of `matchCam` on that side.
- For a pan between rooms, share `const pass = N.passBehind({angle:-.05})` across
  the overlap. Set `st.cam = pass.camera(base, f.tout, 'out')` in the first shot
  and `st.cam = pass.camera(base, f.tin, 'in')` in the next. Each base is that
  shot’s own framing. The second scene handles the transition. After drawing
  the room call `pass.draw(st, f, pillar)` just before `st.end()`. Give it tall
  art with a solid strip down the centre from end to end, such as a trunk or
  doorpost. It scales and turns the art to cover the seam. The angle in radians
  is the direction the post travels (0 right, π left). To change the background
  travel give `pan` in screen pixels at depth 1, or use 0 for locked shots.
  `blur` is the post’s mip bias, `postFrom` the old look. For a custom edge
  use `worldUnder` with a wipe and `wipeEdge` with the same angle, span and margin.
- For a comparison, overlap two entries for the whole time they share the
  screen. In the second, use `worldUnder` with `{kind:'compare',from:'right',
  hold:[.2,.77],share:.5,outFocus:750,inFocus:1150}`. Focus positions are
  screen pixels along the moving axis. The pictures keep playing side by
  side. `compareAt(f.tin, options)` also gives the offsets and edge for
  placing a divider, tag or moving object over the pair. The arriving
  panel moves with the edge, then the departing panel does the same.
  This keeps the divider off the subject in the travelling panel once
  it clears the screen edge. Centre the action inside the panel at rest.
  The moves peak at 14% of the entrance and 44% of the exit. Both
  use `accent:1`. For less speed at each peak turn `accent` down toward 0.

## The Stage (`stage.ts`, `stage-gl.ts`, `art.ts`, `color.ts`)

`st.cam = cam(…)` · `begin(out)` · `stir(t, wind)` · `sky` · `sprite(art, x, y, { depth, scale, sx, sy, rot, anchor, tint, gain, rim,
rimColor, add, blur, flat, crop, slice, bend, bendFrom, curl, still, screen, clip, shadowPath, haze, matte, sources, sourceRim, backRim })` · `disc` · `rect` · `capsule` · `ring` · `tri` · `glow` ·
`sparkle` · `beam` · `puffs` · `contact` · `line(pts, w, col, { feather, add, dash, closed })` (points may carry `d`,
their own depth) · `poly` · `planet` · `project` · `unproject` · `withClip` · `withMagnify` · `withMatte` ·
`withOneGlow` · `flush` ·
`end()` (the rig's post). `disc`, `rect`, `tri` and `glow` are centred on the point you give. Depth: 1 the subject, above 1 farther (parallax, the air: "Distance", above), below 1 the
foreground. `bake(w, h, paint,
{ res, anchor, rim, flex })` and `Atlas` paint once, before `render()`. Paint drawn larger than it was baked is read
smoothly, so a push in goes soft and never blocky. For crisp edges there bake at a higher `res`.
To pass something in front of one part of a picture and behind the next, like an arm round a post, draw the picture with
`slice: { from, to, rest: true }`, then the arm, then the picture with `slice: { from, to }`. The two are upright cuts in
the picture's own units from its anchor, and make the whole of it at any opacity. Cut a picture baked in one piece, without
a `bend`. In one made of layers, like `valley`, each would show the one under it along the cut, so the stage refuses it.

For one continuous surface such as a frieze, a tiled floor or a long fence,
`bakeTiles(w, h, count, paint, { res, anchor, rim })` paints one tile. Give a column count
or `[columns, rows]`. Paint up to both edges and match their colours. There is no padding.
It repeats on the GPU in one draw. The size and anchor cover the whole run, the rim defaults
to zero and painter marks such as sockets belong to the top left tile. Add whole tile widths
and heights to locate copies. If the pieces need to move separately, place them individually.

`st.begin(out)` clears the target to the rig's `skyTop`. Extend a backdrop past the frame throughout the shot, a blurred
one by a few pixels more. Where it falls short the sky colour shows, and the Stage says so once in the console: which
side, how much of it and where the camera was. For a flat backdrop follow with `st.clear(colour)` or `st.sky(…)`. To
draw over what the target already holds, such as a backdrop from a pass of your own, use `st.begin(out, R, true)`.

For the moving shadow of a sleeve or cable, draw the receiver again with a darker `tint` and
`shadowPath: [a,b,c]`. Give each point a centre and radius `{ x, y, r }` in screen pixels. The cast
follows the tangents between discs, retaining the receiver's texture, bends and light. It replaces
the rim and circle clip for this draw. Use opaque art where the links meet. The squirrels already
do this on their fur and clothes.

For a polished floor, call `st.reflect(x, y, w, h, { alpha: .45, blur: 2, stretch: .85 })` after the subject
and before nearer objects. It reflects the finished pixels above the line at the feet, including the set.
The rectangle is centred on x and extends down from y by h. The reflection fades toward its lower edge.
For a round foot set w to its diameter, y to its front and `arc` to the rise at the sides.
For a receding counter give its `slope` in y per unit right. Keep the same slope when placing the
props and counter. Pass `waterTime:t` for a rippling reflection. Use `st.mirror` in [perspective](depth.md#light-and-overlaps).

The order of the calls is what covers what: `depth` scales, shifts and hazes a draw but never sorts it. A
character passing behind something is drawn before all of it (its stand, its clothes, what it holds), and one
passing in front, after all of it, unless the staging plainly puts it between two parts (an arm reaching
through). Its feet still need something to stand on: drawn before a counter, a squirrel loses its feet to it.

## 16-bit (`pixel.ts`)

When the director asks for the style in 16-bit (the skill's `references/16-bit.md` has the craft and the checks), a
scene draws with the kit as above, inside `P.layer`s, and each layer becomes pixel art on a grid, the way that
hardware composed a frame. `hd: true` renders the same file in the kit's own look, to compare.
Give this hop 4 seconds and set `shutter: 0` in the video's configuration for the grid.
Setup gives this entry `maxSamples: 4`. Its adaptive render would otherwise repeat the
same instant to check for motion. Remove that cap when opening the shutter or overlapping
with a shot that needs more samples.
The spark travels each frame. The turn and jump use held drawings. Keep the shade on the ground
when lifting the sprite. In the HD view, which skips shade layers, paint the contact on the path.

```ts
import type * as THREE from 'three';
import { Scene, type Frame } from '../../../src/engine/scene';
import * as N from '../../../src/nutlight';

const R = N.rig('golden'), k = R.c;
const body = { light: { contact: 0 } };   // the shadow has its own layer, even in flight
export default class Pixel16 extends Scene {
  st = new N.Stage(this.ctx, R);
  P = new N.PixelStage(this.ctx, this.st, { px: 5, hd: !!this.ctx.params.hd });
  pip = new N.Squirrel(N.CAST.amber, { height: 528 });
  lake = N.bakeAt(2200, 1080, 0, 0, c => N.paintValley(c, 2200, 1080, R, { sun: .78 }), { res: .5 });
  path = N.bakeAt(2480, 380, 0, 0, c => N.paintScree(c, R, 2480, 380, {
    base: k.leafNear, lit: k.field, clear: (x, y) => Math.abs(x - 1030) < 350 && y < 220,
    stone: (ctx, w, h, seed) => N.paintSpray(ctx, R, 2*w, h, { seed, flowers: 1 })
  }), { res: .5 });
  flowers = N.bakeAt(2890, 355, 0, 0, c => {
    for (let x = 0; x < 3000; x += 140) {
      c.save(); c.translate(x, 335);
      N.paintSpray(c, R, 372, 146 + 118*N.hash(2, x), {
        base: k.leafTeal, lit: k.plantLit, seed: x, flowers: 3
      });
      c.restore();
    }
  }, { res: .5 });
  pal!: Record<'lake' | 'path' | 'flowers' | 'pip', N.Palette>;

  override init() {
    const { st, P } = this, views = (d: number) => P.views(960, 1440, d);
    this.pal = {
      lake: P.extract(() => st.sprite(this.lake, 0, 0), 21, { views: views(5) }),
      path: P.extract(() => st.sprite(this.path, 0, 746), 10, { views: views(1) }),
      flowers: P.extract(() => st.sprite(this.flowers, 0, 820), 8, { views: views(.55) }),
      pip: P.extract(() => this.pip.draw(st, 960, 800, N.POSE.stand, body), 15),
    };
  }
  override render(f: Frame, out: THREE.WebGLRenderTarget) {
    const { st, P, pal } = this, t = N.frameTime(f.lt);
    const x = 1120, y = 855;
    const up = (s: number) => N.window01(s, .92, 3.26, .67, .96);
    const lightX = (s: number) => P.snap(1520 - 175*N.window01(s, .05, 3.7, 1, 1.4));
    const lightY = (s: number) => P.snap(510 + 37*Math.sin(s * 5) - 225*up(s));
    const u = lightX(t), v = lightY(t);
    const tilt = up(P.drawing(t));
    const head = N.express({ ...N.POSE.stand, head: -.34 * tilt }, 'eager', tilt);
    const hop = P.hop(P.idle(head, t, 1), t, 1.5, 146, .6);
    // Aim once per drawing while the sprite and light move every frame.
    const pose = this.pip.watch(x, P.snap(y - hop.drawLift),
      lightX(hop.drawTime), lightY(hop.drawTime), body, hop.pose);
    const width = P.snap(180 - 53 * hop.air);
    P.begin(out, N.cam(960 + 480 * N.smootherstep(0, 4, t), 540));
    P.layer({ depth: 5, palette: pal.lake }, () => st.sprite(this.lake, 0, 0));
    P.layer({ palette: pal.path }, () => {
      st.sprite(this.path, 0, 746);
      if (P.hd) st.contact(x - 43, y, width * 2, 69, { alpha: .88 });
    });
    P.layer({ kind: 'shade', alpha: .5 }, () => st.disc(x - 45, y, width, k.ink, { ry: 26 }));
    P.layer({ kind: 'light', levels: 3, gain: .54 }, () => st.glow(u, v, 94, k.lampLight, { gain: .55 }));
    P.layer({ kind: 'raw' }, () => P.icon(
      ['...a...', '..awa..', 'aawwwaa', '..awa..', '...a...'], { a: k.warmLight, w: k.paper }, u - 15, v - 10));
    P.layer({ kind: 'sprites', palette: pal.pip, outline: k.frame, selout: .3, bias: -.25 },
      () => this.pip.draw(st, x, P.snap(y - hop.lift), pose, body));
    P.layer({ depth: .55, palette: pal.flowers }, () => st.sprite(this.flowers, 0, 820));
    return P.end({ mosaic: Math.max(1, 5 - 20*t) });
  }
  override dispose() { this.st.dispose(); this.P.dispose(); }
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
  blinks of two, alive() under `hd`). `P.hop(pose, t, t0, height, dur)` gives the held `pose`,
  the current `lift` for `P.snap(y - lift)` and `air` for its shadow. Aim the eyes or a gesture
  from `y - drawLift` at the mark's position at `drawTime`, the middle of that drawing.
  In HD, `drawTime` is `t` and the pose includes the whole lift.
  `P.cell(x, y, w, h, col)` and `P.icon(rows, colours, x, y, { clipX, map })` set things on the grid by hand.
- `P.end({ mosaic, bright, iris })`: the hardware's transitions. `P.solo = n` shows the nth layer alone (a check);
  `P.camAt(depth)` is a layer's camera.
- Put `PixelStage` immediately after `Stage`, before any art. The layers and their bakes stay at 1×
  for a stable palette. One 1920×1080 half-float surface shared by all these scenes takes about
  16 MiB even in a 4K render. The final blocks follow the output size. `hd: true` uses the regular
  full-resolution path. `cast-sheet-16bit.ts`, in the skill's `assets/`, is the cast sheet
  through the PixelStage (`params: { px }`, 5 by default).
  The cast sizes its smile, lids and glints to the blocks. For a face on a new character,
  pass the size of one block in the face's own units, e.g. `N.faceInk(fur, pose, 'front',
  P.hd ? 0 : P.px / scale)`. Include the head scale in `scale`.
- A draw with `sources` inside a layer is lit before the layer turns it into pixels, so its lit colours go through
  the layer's palette like any other: a palette extracted from an unlit draw may lack them.

## Budget and rules

Allow about 12 megatexels per scene at 1× (the Stage warns) and 10 ms a frame in the live preview.
Reloading a scene is mostly paint. A full-size picture takes 20 to 100 ms, so bake a repeated thing once and place it
many times, and put the detail where the eye goes. The Stage starts its shaders while the rest of the set is being
painted, another reason to make it the scene's first field.
At 2× each dimension doubles. Export releases the oldest stages' textures past 40 megatexels at
1×, keeping at least the last two for transitions. Both budgets scale with pixel count.
Use `pack` to share sheets between props and reuse an actor for repeated figures. Budget
[the live surfaces](depth.md#size-the-live-surface) and the busiest transition too.
Bake the set once. The rig uses `Stage.redraw` internally for small shapes that change with the pose.
Their canvases are reused and count toward the budget. Put `this.st.dispose()` in the scene's
`dispose()`. The preview keeps drawing the old scene while its replacement loads. If you
`await` in `init()`, give the next bakes to the right stage with a synchronous call such as
`this.actor = this.st.build(() => new N.Squirrel(N.CAST.amber))`. Fields after the Stage,
synchronous setup and the drawing between `begin` and `end` already have that owner.
Wrap an offscreen `begin` … `end` in `init()` in `this.st.build(() => { … })` too.
That keeps it separate from the first frame of playback. `PixelStage.extract` already does this.
For a close-up, spend the extra resolution on export. For example, try
`new Squirrel(CAST.amber, { res: this.ctx.export ? 1.9 : 1 })` and check the shot with `render.ts perf`.
Take times from the words and beat grid. Keep frames independent of one another and of `Math.random`,
`Date` and `performance.now`. `cast-sheet.ts`, in the skill's `assets/`, is a scene that renders the cast in its views and poses: copy it
into a video's `scenes/` to check a new character against references 01 and 02. `kit-sheet.ts` beside it is the scene
behind the [pictures above](#ready-made), for seeing them in this video's own light.
