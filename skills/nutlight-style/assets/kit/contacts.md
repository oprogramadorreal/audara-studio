# Contact, carrying and clearance

Use one function of time for the action. Move the surface, solve the body and arms, then draw
the result. Test the **same function** during setup. You can scrub backwards, skip a frame and
render motion blur without replaying a simulation. The checks below run when you call them.
The kit has no general physics solver.

## A press on either stage

Here a switch starts 224 units to the right of the foot. The eyes lead the arm. The finger extends
before it lands. The switch travels 11 units and the finger goes with it, then lets go. The arm
stays aimed while the gap closes and opens. `strike` with `lock: true` uses seconds even between
frames. Its `press` stays at 1 through the hold. Use `glow` or `light` for the response.

```ts
import * as N from '../../../src/nutlight'

function clock(t: number) {
  return N.strike(t, 1.1, { lock: true, rest: .39 })
}

function press(actor: N.Squirrel, origin: N.Pt, t: number, edge: N.Edge) {
  const ready = N.window01(t, .27, 2.21, .51, .43)
  const p = N.alive({
    ...N.POSE.stand, pointN: ready, head: .17*ready, lean: .16*ready,
    armF: { ...N.POSE.stand.armF, sh: -.36, el: .8 }
  }, t, 3)
  const aim = N.offsetEdge(edge, 40 * (1 - clock(t).press))
  const pose = N.pin(actor, origin, p, aim, {}, { weight: ready })
  return actor.watch(...origin, ...edge.point, {}, pose, N.smootherstep(.08, .37, t))
}

function flat(actor: N.Squirrel, origin: N.Pt, t: number) {
  const x = origin[0] + 224 + 11 * clock(t).sink, y = origin[1] - 162
  const solid = new N.Solid([x, y - 35], [x + 55, y + 35])
  const edge = solid.surface([0, .5])
  const pose = press(actor, origin, t, edge)
  return { solid, edge, pose }
}

function spatial(actor: N.Squirrel, card: N.Cutout, button: N.Support, t: number) {
  const s = 2 / 520
  button.position.set((224 + 27.5 + 11 * clock(t).sink) * s, 127 * s, 0)
  const solid = button.solid
  const edge = solid.surface([0, .5, .5], card, 1)
  const pose = press(actor, [0, 0], t, edge)
  return { solid, edge, pose }
}
```

- On Stage use `flat(actor, [824,790], t)`. Draw the actor at those coordinates in its returned
  pose. Draw the button **once**, 55 × 70, centred on its left edge with
  `st.sprite(art, ...edge.point, { anchor: [0,.5] })` for art that size. Use a 1× amber actor
  without gear for this first pass. To change size, scale distances, offsets and drawing together.
- On [DepthStage](depth.md) make these fields after the stage and the art. Paint the faces
  to their edges. Use `N.pack` for different faces on one sheet. The origin of a support is its
  bottom centre. Here a height of 2 fits the same 520 units.
  For faces of very different colours, `N.pack(drawings, 1, { color, width: 4 })`
  paints a common trim. Pick a colour between the light and dark faces. A clean
  join and this narrow band keep a highlight from breaking up as the camera turns.
  See the organ keys in `chimes`. The width is in drawing units on each side.

  ```ts
  card = this.st.cutout(2, [0, 0, 0], { facing: 'fixed' })
  actor = this.card.actor(N.CAST.amber)
  button = this.st.support([55/260, 70/260, 77/260], [0, 0, 0], { front: this.art })
  ```

  After `st.view`, use `spatial(this.actor, this.card, this.button, t)` and
  `this.card.draw(this.st, this.actor, pose)` before `st.show()`. The solid is visible already.
  To animate a light on it, `st.decal(button, 'front', [w,h])` at setup makes a live drawing whose
  `.paint` callback starts at the face's top left. It follows the surface.
- `solid.surface` takes fractions of the solid's local bounds. Exactly one value is 0 or 1.
  The top of a rectangle on Stage has Y=0. The top in the world has Y=1 and the front Z=1.
  Use `.at(u,v,w)` for an arbitrary position. Pass the actor's facing (1 or −1) after the card
  to turn the drawing about its foot through a world mark. Omit it to check an existing heading.
  For two hands, choose coplanar marks, align once, then check both. A touch needs an approach
  **across** a face. If the actor is parallel to it, move the foot or turn the surface.
- A `pin` at full weight checks the joint against the mark, and a miss stops the frame with an error that says by how
  much. It can mean too close as well as too far. `actor.standFor(x, y, groundY, o, pose)` gives the place to stand from
  which the near paw reaches it. Or move the mark, lean in, or let the first shoulder follow with `brace:true`.
  Keep the second shoulder from moving the first grip. Use `joint:'tipF'` for the far hand.
  A plain point gives position only. An edge also aims the wrist and guards the approach.
  Use `toward:[dx,dy]` to orient a free grip. The wrist turns with the forearm on the way
  in and back. On a plane the fingers start aligning early to clear the surface.
  Both `view:'front'` and `view:'away'` use the same shoulder and two grips. Keep using the
  chosen view for the checks. From behind, the tail can cover one grip and the torso the other.
  Start clear of the surface and give `pin` the whole rise and release.
  Turn out the index with `pointN:smootherstep(.18,.88,weight)` or `pointF` as you reach.
  A broad hand gets extra room while turning. Set `clearance` in drawing units to choose
  the approach gap. It closes with the remaining weight.
  `pad:true` rests the middle fingertip on the edge, with the fingers turned inward
  in either end view. `pad:1` or `-1` picks the tangent in the actor's coordinates.
  In both views the shoulder rises as needed and the wrist slides along the surface
  while turning. The fingers and folded sleeve still need room at zero weight.
  Keep calling `pin` there while the arm rests against the surface. Another pin, a `mixPose`
  or an `indicate` that names this arm, laid over it, takes the hand from there bit by bit.
  With the finger tucked (`pointN:0`), take `armN.curl` from 0 to 1 to bring the other
  two fingers down around the mark. The middle finger stays put, even on a moving edge.
  Use `pointF` and `armF.curl` for the other paw.
  When a hand rises above the keys, keep the sleeve clear of the keyboard with
  `pin(actor, origin, pose, offsetEdge(key, height), o, {pad:true, support:key})`.
  The wrist follows the raised target. The elbow can still bend down to the keyboard.
  With a plain point the support also gives the wrist its normal. Check that the shoulder
  starts clear of this plane. A plane through the shoulder leaves no room for the sleeve.
  From the side and rear the arm can shorten in projection for a point or a forward pad.
  An explicit upper length or `wristLimit:Math.PI` keeps it rigid. A fingertip can clear
  a wall while the cheek still crosses it. Check the whole actor and use `brace:true`
  to let the body take up the motion.
  For a finite table lip, `via:[0,-40]` steers the approach instead of keeping the hand above
  the extended plane. `via:{ clear:[-90,-65], over:[20,-60] }` gives two offsets from the mark.
  In profile the hand keeps ahead of its own shoulder on the way, whatever the offsets.
  Recheck the whole arc including the elbow. See [paws on things](README.md#paws-on-things).
- For a planted hand in `'front'` or `'away'`, ease `swivel` on `pin` from 0 towards .5 to turn
  the elbow towards the viewer. Continue to 1 to show the other side of the bend.
  The projected arm shortens as it turns. A close grip or planted palm limits the
  turn to keep the wrist open. A free hand takes the same way to its mark whatever the turn. Going straight
  from one mark to the next, a change of turn can lead it along another arc, smooth and exact at both ends.
  With `grasp`, `swivel` and `otherSwivel` control the two elbows separately. Let the moving surface
  or handle guide the wrist throughout.
- An even speed along a line can still whip the elbow around. For a move that starts
  and stops at rest, prepare `handTime = N.paceReaches(jointsAt, [[a,b],[c,d]])`
  once. Give it the original joints at each time in seconds, as in the `post`
  example. Pass `'N'` or `'F'` last to measure one arm. In both rehearsal and render,
  sample the reach, turn and prop at `handTime(t)`. The clock leaves each contact
  time and the gaps between moves alone. Keep unrelated motion on `t`.

## Marks inside a painting

Measure a mark while painting it. In a bake, take `const mark = N.sockets(c)` at the
drawing's origin. Call `mark([x,y],normal)` inside a nested painter to keep an `Edge`
in the original axes. It accounts for translation, rotation, skew and mirroring.
The default point is the current origin and the default normal points up. The
callback uses the same context. Save a mark before restoring its transform.

For example, bake a tilted keyboard after the stage is made. Capture the space bar
from the actual drawing. Rows run from far to near, columns from left to right.
Both start at zero. Columns 4 through 7 in the last row are one key, reported at 4.

```ts
function keyboard(R: N.Rig) {
  let space!: N.Edge
  const art = N.bakeAt(414, 112, 191, 76, c => {
    const mark = N.sockets(c)
    c.transform(1, .07, -.9, 1.32, 0, 0)
    N.paintKeyboard(c, R, 313, {
      key(c, row, col, w, h) {
        if (row === 2 && col === 4) space = mark([-.18*w, -.46*h])
      }
    })
  })
  const at = (prop: N.Attachment) => prop.edge(space.point, space.normal)
  return { art, at }
}
```

With `const keys = keyboard(R)` and an `Attachment` called `prop`, draw
`st.sprite(keys.art, ...prop.pivot, prop.sprite())`. Use the edge from `keys.at(prop)`
for the light and the hand. Return true inside `key` to leave the spot free for a
moving key. Move its edge by `offsetEdge(edge, -travel * stroke.sink)` and use
that edge for both the moving artwork and the pin. On a solid in world space,
use the point to locate a mark on its face, then use `surface` to meet it.

## Check between keys

Here is a setup check for the spatial press above. Rehearse after building the actors and moving
parts. If they follow the camera, run the camera function in the check too. Put it under
`if (this.ctx.params?.rehearse)`, so that the timeline can turn it off for a final render.

```ts
const { actor, card, button } = this
N.rehearse(0, 2.5, (t, check) => {
  const { solid, edge, pose } = spatial(actor, card, button, t)
  check(actor, pose, {
    card, margin: 12, against: { button: solid },
    lock: { tip: clock(t).press === 1 ? edge : undefined },
  })
}, { stage: this.st })
```

- `rehearse` visits both ends and the interval at 240 Hz by default. It runs to the end and reports each kind of
  fault once, with its first and last time, so you can mend them together: the actor, the part and by how much. The same
  fault by another amount is one kind. Every actor has their own, under their `key` or name, also when two go wrong at
  once. Only an error that is thrown, like a pin out of reach, ends its sample: what your function does after it is
  checked once that is mended, and the report says so.
  The second callback argument checks one actor. Pass the same
  `draw` options as for paint. On Stage use `{ at: origin, draw: opts, against: { button: solid } }`
  with the flat solid. On a cutout the default origin is [0,0]. If one rig plays two characters,
  give each a different `key`. Skip a character while absent.
- With `{ stage: this.st }` the preview shows the picture first and checks in its idle moments. The first failure
  comes up at that stage's next frame, among the preview's errors. A render still checks before its first frame.
  `rehearse` returns the number of samples, or 0 when they were left for later. Without a stage it checks at once,
  which is what a measurement needs, since the scene is built from its answer. `hz` there sets the rate.
- `check` compares shoulder, forearm and wrist motion with the preceding sample, checks the
  requested foot plants, hands against face, and cropping on a card. To [measure the required
  crop](depth.md#size-the-live-surface), pass `measure` instead of checking the current margins.
  Hands may overlap in profile and back views, and in front view past three quarters. Set
  `layeredHands: false` to separate them there, or `true` for a deliberate overlap such as a clap. For a hand covering the mouth use the
  individual tests in [Paws on things](README.md#paws-on-things) and inspect the cover.
- After `card.walk` on a solid deck add `floor: deck.solid` to the check options. This
  compares both ground marks with the actual top, even while a foot lifts. It also tests
  the position of each planted heel. The marks are under the pose you check, wherever he has turned since the walk.
  Walk him in every sample, as in every frame. Use `ground: deck` in the walk to read that height
  on a moving or tilted support. For a loose object at world XZ, use `box.topAt(x,z)`
  for its base height and `box.onTop(point)` to check a world contact. A wide base
  needs its corners checked too. These checks use the top face of a box.
- Give `lock` only while touching. For two hands carrying a tray use
  `lock: { grip: prop.pivot, gripF: prop.point(other) }`. Use drawing points or edges, a
  surface from `solid.surface`, or a world point from `solid.at` with a card.
  A world contact checks the depth too.
- Add held art and custom gear to `extra`, e.g. `[prop.part('rim', 47, [0,-140])]`.
  Built-in `hat` and `cap` include the brim. `backpack` follows the outside pouch in profile
  and three-quarter view. The straps and the seated rear panel stay inside the torso.
  Give `against` named solids or a list. Keep names or order stable while moving them.
  Each solid tests the guides at every sample. A second test follows each joint along
  the line between samples in the obstacle's frame, catching even a thin moving barrier.
  For other drawings make one `trace = N.Solid.trace()` per obstacle before rehearsal and
  return `trace(solid, { point: tip }, plane)` each sample. Omit the plane for 2D.
  Curves, turns and the outlines between samples still need close sampling.
- `const { joints, parts } = check(actor, pose, opts)` gives both sets of guides with one solve.
  For a custom test without the automatic checks use `actor.guides(x,y,pose,draw)`.
  Compare two actors with `N.overlaps(a,b)`, or `N.overlaps(a,b,cardA,cardB)` for guides local
  to different sheets. An overlap in the picture can be clear in space.
- A paw can clear the cheek while the returning elbow covers it. Pass `clearForearms: 'N'`
  to `check` for the near arm, `'F'` for the far one, or `true` for both.
  Outside rehearsal use `N.checkHands(parts, layeredHands, clearForearms)`.
  Change the approach or the lean to leave room. Skip that check for a deliberate overlap.
- A solid tests entry into the open interior. Tangency is clear. `bounds` includes the hidden
  roots of limbs and approximates the ink. Allow for glasses, loose ends and fine tufts. For a suspect contact,
  on a test render call `solid.ink(this.ctx.renderer, card)` just after `card.draw`. This reads
  the affected pixels before hiding any behind the solid. It returns null or
  `{pixels, point, depth}` in the drawing. Allow for a texel at an antialiased edge.
  Inspect the first approach, deepest pose and release from a second angle. Pixel readback
  stalls the GPU. Remove it from ordinary playback and export.

## Stairs on either stage

Design the flight in the squirrel's drawing units (520 tall, X forward and Y down). Each
positive rise goes up. Use a negative rise to descend and zero for a flat stride. The first
foot lands alone and the last catches up. `stairs` leaves space for the toes before the first
riser and adds a flat stride after a descent so the plume clears.

```ts
// Setup. tray is a baked illustration filling a step's face.
const { marks, tops, run } = N.stairs([26,26,0,-24,-24])
const s = 2/520
const card = st.cutout(2, [0,0,0], { facing:'fixed', contact:0, steps:true })
const actor = card.actor(N.CAST.amber)
const blocks = tops.map(([x,y]) =>
  st.support([run*s,88*s,380*s], [x*s,(-y-88)*s,0], { front:tray }))
st.shadows([1,0,0], 6, { onto:blocks })

// Per sample after begin and view. The two soles cast their own patches.
const { x, y, pose, phase } = N.climb(t, .3, 2.82, marks)
card.mesh.position.set(x*s, -y*s, 0)
const p = N.alive(pose, t, 4)
card.draw(st, actor, p)
```

- Extend the first and last tops with level ground. Use profile and keep the climb in the
  plane of the steps. To go left, multiply the actor and tread X positions by −1 and pass
  `face:-1` to the drawing and checks. For another heading, turn the group around Y.
  On Stage put the centres of the tread tops at `[x0+scale*u, y0+scale*v]` for each
  `[u,v]` in `tops`, then draw at `[x0+scale*x, y0+scale*y]` with that scale.
- `phase` counts footfalls from zero to `marks.length`. Use the landing times
  `start + i*(end-start)/marks.length` to time a light or sound. The last is the catch-up.
  For a custom path give `climb` your own successive stance marks in increasing X.
- Start near 116 units between marks and 22–30 units of rise or fall. A narrow tread can
  catch a toe. A long stride can pull the other heel off its mark. In rehearsal use
  `check(actor, p, { card, against: blocks.map(b => b.solid) })` to test the requested
  footsteps and the full drawing against every block. These tests also work
  with an ordinary walk and on ramps.

## Sitting on a support

Place the actor's origin on the cushion top. Finish the pose and breathing, then use
`actor.onSeat(N.alive({...N.POSE.sit, lean}, t, 28))` before a `pin` or a `grasp`.
Keep it on for the whole lean. The hip rolls a little, the torso bends, and the paws
can follow a target while the feet stay put. This replaces the step, jump and slope
offsets. Use the ordinary seated pose for a chair painted around its hip pivot. Its base stays
level 14 units under that pivot however far it leans, and its feet rest at the same height.

In a moving vehicle, add the cushion, control and fixed-facing cutout mesh to the same
group. Move the group. Give `grasp` the lever's axle in drawing coordinates and specify
`{socket:[0,125], angle, toward:[1,0]}` for a 125-unit lever anchored at its handle.
The shaft pivots about the axle and the fingers follow the handle. Check the tilted
cushion with `against:{seat:solid.follow(cushion)}`. Include the shaft as an extra
guide and test it against the elbow, face and knees, leaving the intended grip free.

## Lift and release

Anchor the Art at its first handle. `N.grasp(actor, origin, pose, art, at, opts, options)`
returns `{pose, opts, prop}`. Draw with **both** returned pose and options even during release.
The handle stays put while fingers close around it. Set `weight` from 0 to 1 to close and reverse
to let go. Move the handle only after contact. From the front the weight goes with a long reach. Give
`sway: false` when the pose already leans to it or a tight prop has no room for a body that comes closer. Give
`other:[dx,dy]` in the prop's own drawing for a second hand, `lead` to stagger the approach and `otherVia` for a
different arc. `angle` turns clockwise in the picture. `socket` places a different point, such as the base, at
the target. Use `prop.point(offset)` to move a light with it and `prop.edge(offset, normal)` to guide another
touch. For a load in both arms, still or on a walk, [`carry`](README.md#paws-on-things) does all of this. With `grasp`
alone, something carried on a walk goes with the shoulders: add most of the way
`actor.joints(...origin, pose, opts).neck` moves, up, down and side to side, to its mark, or the chin comes down
on the paws. For a free carry, `chin:{point:[0,-68]}` can lower a prop whose top is 68 units above the handle.
Keep the base on its support while it rests there. Call `watch` before `grasp` so the chin check includes the
nod. Recheck on the final pose with `actor.faceGap(...origin, pose, prop.edge([0,-68]), opts)`. Compare it with
the requested gap times the actor scale. The `gestures` example does this on a turning tablet.

In space, bring a free `st.place` drawing and the cutout into the same plane at pickup.
`st.take(piece, card)` returns an Attachment to use as `at`. It checks alignment and supplies
angle, scale and pivot. Hide the free piece while `grasp` draws it. On release call
`st.release(piece, card, prop)` with the pose **at handoff**, even on a seek past it. Use
`facing:'fixed'` on the free piece and set visibility from time. Move it from that landing
transform. `st.contactShadow(support, [u,v], width, depth)` adds a patch on the top. Both
dimensions are shares of that face, centred from left and back. Animate its material opacity.

## Pass one object between two actors

Keep a single `Attachment` for both actors. Give each a `handle` in the drawing's axes,
relative to its anchor. `other` uses that same origin if a character needs both hands.
With a plain point target and no `socket`, the first handle goes to that point.
An Attachment positions the entire illustration. Set its height to clear both chins.
Leave the individual `chin` adjustment off or the two actors can disagree on the position.

Here the drawing has a handle on each side at ±104, with its anchor at the centre.
It stays below the faces. Call after `st.begin` for three seconds. Prepare the two
actors and art once at setup.

```ts
function pass(st: N.Stage, a: N.Squirrel, b: N.Squirrel, art: N.Art, t: number) {
  const k = N.smootherstep(0, 3, t)
  const prop = new N.Attachment([960 + 36 * k - 18, 624 - 18 * Math.sin(k * Math.PI)], .1 * k - .05)
  const take = N.smootherstep(.31, 1.17, t)
  const give = 1 - N.smootherstep(1.61, 2.52, t)
  const reach = (actor: N.Squirrel, face: 1 | -1, weight: number) => {
    const at: N.Pt = [960 - 260 * face, 760]
    const p = { ...N.POSE.stand, turn: .52, lean: .064, reachK: 1.05 }
    const q = N.grasp(actor, at, p, art, prop, { face }, {
      weight, handle: [-104 * face, 0], toward: [face, 0], via: [-9 * face, -20]
    })
    return actor.drawBehind(st, ...at, q.pose, q.opts, 'grip')
  }
  const left = reach(a, 1, give), right = reach(b, -1, take)
  st.sprite(art, ...prop.pivot, prop.sprite())
  left()
  right()
}
```

The `'grip'` pass keeps the closed hand and delays just its fingers. Keep drawing it
as the grip opens. Use the same space, depth and camera for all three drawings.
The weights overlap so one hand closes before the other opens. For rehearsal, put
the calculation through `grasp` into a function both calls use. Give each actor
`{ at, draw:q.opts, lock:weight===1 ? { grip:q.grip } : undefined }`. Add `gripF:q.gripF`
for a second locked hand. Use a local solid around the load with `.follow(prop)`
and test each handle separately, allowing the fingers around it.

## A placed drawing seen from two angles

For `sign = st.place(art, ...)`, give the sign its outline in the painter's units relative to the
art's anchor, just like `st.socket`. `st.plane` keeps the drawing's scale and follows it in space,
even as it moves in a group. Use the same outline to check for a misleading overlap in one shot.

```ts
// Once, for art with a pivot at the base of a triangular sign
const edge: N.Pt[] = [[-55,0],[0,-90],[55,0]]
const signParts = [N.outlinePart('sign',edge)]
const plane = st.plane(sign)

// Each rehearsal sample, after the camera and action
const parts = actor.bounds(0,0,pose)
const touches = N.overlaps(parts,signParts,card,plane)
const throughWall = wall.crossings(signParts,plane)
const seen = edge.map(p => card.project(st.eye,st.socket(sign,p)))
const covers = N.overlaps(parts,[N.outlinePart('sign',seen)])
```

`touches` tests the two planes in the world. `covers` tests their silhouettes from this camera
and can include a figure walking safely behind the sign. Use this second check where two
unrelated things could appear to touch. Check the visible shot too. Only project a visible
outline with area in the view. For a thick sign add a solid for its edge.

## New shapes and obstacles

- Use `new N.Solid(min,max)` for two XY or XYZ corners. For a rigid mesh, `N.Solid.of(mesh)`
  takes its local bounding box. Call `.follow(mesh)` after each move. A support's `.solid`
  does this when read. Model a desk as its top and legs so a knee can fit underneath.
  For rotating drawn props use a local rectangle and `.follow(prop)` with an Attachment.
- Use `prop.part(name,r,a,b,endRadius)` for a stroke or `N.limbBounds(knots,name,prop)` for a
  bend. For a cut-in or curved edge use `N.profile([[0,0],[40,0],[60,10,40,50],[0,50]])`.
  Give a start point, then line, quadratic or cubic segments (control points first). Fill
  `.path()` and check `N.outlinePart(name, shape.points, prop)`. One simple closed loop per
  piece. For a soft edge drawn with `N.smooth(pts,true,tension)`, save
  `N.smoothOutline(pts,tension)` at setup and use that loop instead of `shape.points`. It follows
  the bulges between the knots. The optional third argument samples each curve more finely.
  For a bending sprite pass `N.spriteSpace(art,x,y,opts)` in place of the Attachment.
  Use the same uncropped art, anchor, transform and bend options. Offsets start at the pivot.
- `wall.hits(a,b,radius)` checks a segment. `wall.limit(a,b,radius)` returns its clear fraction.
  For a [hanging cord](depth.md#between-two-moving-points), `line.hits(wall)` checks the spans
  between its moving ends, including the dip in the middle and room for its width.
  Corners with radius are conservative. For a whole path use `wall.blocks(path,radius,level)`
  (XY, or XZ at the given height). At setup `N.scatter(n,seed,x,y,w,h,{radius,avoid})`
  distributes items away from named strokes or outlines. It may return fewer when space is tight.
- For a few fixed obstacles use
  `const path = N.Solid.route([-3,-2], [2,1], [post,desk], { radius: .74, level: .74, rise: .68 })`
  once at setup. Give world boxes together with XZ endpoints or flat rectangles with XY
  endpoints. It returns an ordinary `Path`. Feed it to `card.walk` or use `path.atU(u)` for
  a moving prop. Pass only obstacles, leaving out the floor. Choose `radius` to clear
  the widest part, including anything carried. In the world this checks a ball at Y=`level`
  swept up another `rise`. Both default to zero. Allow for square corners and extra clearance
  around a tilted box. Keep the path and obstacles in the same coordinates.
- A clear route stays straight. Otherwise the path turns around visible corners.
  `bend` trims that much from each leg to round a corner where space allows (default 12%
  of the direct distance). A tight gap can force a sharp turn. An enclosed or blocked mark
  can leave no route and raises an error. For a specific side of a post or moving obstacles
  use an authored `Path.through` and check it against the set. Rehearse the body along either
  path. A long tail can reach well beyond the feet. See [the walking shot](depth.md#a-walking-shot).
- `wall.intersects(box)` checks the current pose. `wall.sweep(box, by)` checks a straight
  translation from the box's starting pose, returning 1 if clear. For two moving boxes use
  their relative displacement. Split curves and rotations into short steps. A sampled check
  alone can miss a fast pass through a thin obstacle. Reroute or retime on a hit, then test again.
