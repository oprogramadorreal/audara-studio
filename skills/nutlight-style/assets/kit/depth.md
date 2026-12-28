# Illustrated art in a 3D world

For a conventional 2D composition use [Stage](README.md). For an actual camera travelling among
drawings, use `DepthStage`. It extends Stage. Keep using the painters, poses and transitions.
Keep the character flat, including hands and gear. Put it in the set with its foot on the floor.
Only a surface the action needs to turn around or rest on needs solid geometry.

## A walking shot

This is a whole scene. Copy it into `videos/<id>/scenes/library.ts` and give it 6.5 s in the timeline.
The same moves work in another setting. Change the light, route, wall opening, shelf contents and
the thing in front of the lens. For a first test in a new place, start with a floor, the actor and
one foreground object. Leave out the mirror on a dull surface. The plant comes between
us and the reader. Its box also tells [the path](contacts.md#new-shapes-and-obstacles)
where to turn so the tail clears the leaves.

```ts
import type * as THREE from 'three'
import { Scene, type Frame } from '../../../src/engine/scene'
import * as N from '../../../src/nutlight'

const R = N.rig('cabin')
export default class Library extends Scene {
  st = new N.DepthStage(this.ctx, R)
  card = this.st.cutout(2, [0, 0, 0], {
    steps: true, size: [736, 656], origin: [472, 604], res: 1.5
  })
  reader = this.card.actor({ ...N.CAST.amber, gear: { backpack: true } })
  // Include the outer leaves and leave room for the tail.
  leaves = new N.Solid([-1.89, 0, .34], [.27, 1.91, .74])
  path = N.Solid.route([-2.37, -1.7], [2.42, .94], [this.leaves], { radius: 1.16, bend: 1.11 })
  lake = N.valley(1320, 720, N.rig('golden'), { sun: .55, radius: 48 })
  window = this.st.place(this.lake, 17, [0, 1.9, -10], { facing: 'fixed', backdrop: true })
  sun = this.st.socket(this.window, [this.lake.data.x - 660, this.lake.data.y - 360])

  override init() {
    const st = this.st
    const tile = N.bake(1024, 1024, c => {
      N.paving(c, R, [0, 0, 1024, 1024], R.c.rack, { cols: 16, rows: 21 })
      N.paintWindowLight(c, R, [413, 258, 200, 440], { drift: -96 })
    })
    const floor = st.place(tile, 20, [0, 0, 0], { facing: 'ground' })
    const arch = N.bake(1440, 600, c => N.paintArchWall(c, R, {
      x: 0, y: 0, w: 1440, h: 600, ox0: 562, ox1: 878, spring: 354, obottom: 567,
      panes: [3, 2], sun: R.c.warmLight, slots: 0
    }), { anchor: [.5, 1] })
    st.place(arch, 18, [0, 0, -5], { facing: 'fixed' })
    for (const x of [-5.65, 5.65]) {
      const shelf = N.bake(1080, 700, c => N.paintCabinet(c, R, [0, 0, 1080, 700], {
        rows: 5, cols: 4, lamp: R.c.lampLight, fill(g, { w, h, row, col }) {
          g.translate(-w / 2, 0)
          N.paintBookRow(g, R, w, .93 * h, 10 * row + col + (x > 0 ? 55 : 0))
        }
      }), { anchor: [.5, 1], res: .82 })
      st.place(shelf, 6.6, [x, 0, -4.3], { facing: 'fixed' })
    }
    const rays = N.bake(820, 534, c =>
      N.paintRays(c, R, [521, 47], [216, 518], 256, { endWidth: 523, dust: 99, alpha: .4, color: R.c.warmLight }))
    st.place(rays, 7.1, [-.27, 2.4, -3.1], { soft: true, facing: 'fixed' })
    const plant = N.bakeAt(320, 286, 160, 279, c => N.paintPottedPlant(c, R))
    for (const at of [[-3.1, 0, -2.9], this.leaves.at(.5, 0, .5)] as const)
      st.footprint(st.place(plant, 2.16, at, { facing: 'fixed' }), 1.14)
    // The reading corner.
    const rug = N.bake(640, 640, c => {
      c.translate(320, 320)
      N.paintRug(c, R, 270, { colors: [R.c.book2, R.c.rack, R.c.warmLight] })
    })
    st.place(rug, 4.4, [4.3, .001, -2.2], { facing: 'ground', order: -18, soft: true })
    const chair = N.bakeAt(320, 240, 160, 224, c => N.paintReadingChair(c, R))
    st.footprint(st.place(chair, 2.5, [4.5, 0, -2.5], { facing: 'fixed' }), 2.3)
    const ladder = N.bakeAt(220, 720, 110, 710, c => N.paintLadder(c, R, 690))
    st.place(ladder, 1.32, [2.72, 0, -3.95], { facing: 'fixed' }).rotation.z = -.05
    const lamp = N.bakeAt(420, 560, 210, 330, c => {
      c.fillStyle = R.c.lampShade
      c.fillRect(-2, -330, 4, 334)
      N.paintKeepsake(c, R, 'lamp', 130)
    })
    for (const at of [[-4.4, 2.75, -2.6], [4.9, 2.62, -2.1]] as const) st.place(lamp, 2.1, at, { soft: true })
    st.shadows([0, 0, 0], 12, { direction: [.34, .86, -.74] })
    st.mirror(this.card, floor, { opacity: .21, fade: .91 })
  }

  override render(f: Frame, out: THREE.WebGLRenderTarget) {
    const { st, card, reader } = this, t = f.lt
    const k = N.smootherstep(0, 5.8, t)
    st.begin(out).stir(t)
    st.arc(
      { from: [-.5, 1.74, 5.52], at: [-1.59, 1.04, -1] },
      { from: [2.35, 1.14, 5.89], at: [2.11, 1.04, 0], fov: 33 }, k).hover(t)
    st.air(10, 26)
    const pose = card.walk(reader, this.path, st.eye, t, .29, 5.31, { gait: 'walk' })
    const [x, y] = card.project(st.eye, this.sun)
    const turn = N.smootherstep(3.21, 5.12, t)
    const p = N.alive({ ...pose, turn, head: pose.head - .079*turn,
      expr: { lookY: -.44 * N.smootherstep(4.42, 5.09, t) }
    }, t, 31, 1, [1.28, 4.83])
    card.draw(st, reader, p, { sources: [{ x, y, r: 1230, color: R.c.lampLight, backlight: true, rim: 2.4 }] })
    st.show()
    const { x: u, y: v } = st.focusAt([-.4, 1.7, -2.6])
    N.drawMotes(st, R, u, v, 760, 620, t, { screen: true, n: 24 })
    return st.end()
  }

  override dispose() { this.st.dispose() }
}
```

## Space, orientation and time

- Use one world scale. Here the reader is about 2 units tall. Y is up. On the floor X runs right
  and positive Z comes closer to a camera on the +Z side. A position can be an XYZ tuple or a
  `THREE.Vector3`. A drawing uses its own coordinates, X right, Y **down**. Its anchor lands at
  the world position you give. Use `anchor: [.5, 1]` for the bottom centre, or `bakeAt` with a pivot.
- `st.place(art, width, at, options)` maps the content width to world units, excluding padding.
  The result is a mesh. Set its position and rotation from time. Its initial scale is the width.
  A picture in layers (`valley`, `layered`) goes in like one painting and comes back as one mesh to move or hide.
  Place copies of the same Art to share texture, geometry and material. Change a transform on the
  mesh. A change on a shared material affects every copy. For a single light in a row, set
  `ownPaint: true` on that one at setup. Animate its `material.color` and `material.opacity`
  independently. Its reflection follows along. The stage releases the extra material at disposal.
- Set `facing` at setup. The default `upright` follows camera yaw, keeping the feet down.
  `camera` follows pitch too for clouds, sparks and floating art. `ground` lays the illustration on XZ
  with the top towards −Z. Give a `normal` for a ramp. `fixed` leaves the orientation to you.
  Keep fixed drawings facing into the shot through the whole move. A single sheet has no thickness
  at a grazing angle. Change the view drawn on a character before a turn would show the sheet edge.
- On a wide pan, `st.panorama(art, 150, { level:.42, yaw:0 })` wraps one distant painting
  around the camera. The second argument is the horizontal span in **degrees**. Set `level`
  to the fraction down the painting at eye height, e.g. the `horizon` used in `paintValley`.
  The centre faces a camera at this `yaw` in radians. The horizon stays level through a turn.
  Camera position has no effect on this far distance. Use ordinary placed art for everything
  near enough to show parallax. Keep the sky on the stage root. For a full 360° make the ends
  match and bake on its own with `pad:0` (a picture in layers wraps less than all the way round). A packed strip
  uses a slight inset at the join. Check `st.coverScale(sky)` on the camera move. A value over 1 calls for a
  wider span or a taller painting. Looking straight up or down leaves a cylinder's open ends visible.
- To check a **flat** sky or window for exposed edges, call `st.coverScale(back)` after each camera pose in
  rehearsal. Pass the mesh from `place` or the card from `drawing`. A value over 1 means the frame
  reaches past the painting. Multiply its width at setup by the highest value in the shot plus a
  small margin. Keep that size fixed through the move. Infinity means a corner misses the plane
  or the anchor leaves no room on that side. Move or turn the art. For a window pass
  `[x, y, w, h]` in logical screen pixels as a second argument. This checks the rectangle to the
  edge of the drawing, excluding padding. Check transparent areas and sight lines in the render.
- For a branch painted to the top and left edges of its canvas, test
  `st.exposedEdges(branch, 'top', 'left')` after aiming the camera. This returns the names of
  any requested drawing edges in frame, even if both ends are outside. Omit the names to test
  all four. The names follow the drawing when mirrored or rotated. Like `coverScale` this tests
  the rectangle, ignoring transparent pixels and anything in front of it.
- `st.world` is a Three scene. To put a group on a deck, add a `THREE.Group` to it and parent the
  meshes (including `card.mesh`) to the group. Place them in deck coordinates. Keep the parent's
  scale uniform. For a multi-part illustration like a window, put the parallel pieces under
  one group at the window. Their translucent edges sort at that pivot even in a pan. Put
  unrelated assemblies under separate groups. Each sample, including after a seek, set the group's transform,
  call `st.view(from, target, verticalDegrees)`, then set any aiming poses. `st.eye` is a perspective
  camera with depth range .03–300. Animate the camera in XYZ for parallax.
- `st.begin(out).stir(t)` moves the setting as it does on a Stage: placed art baked with `flex` bends to the wind,
  the clouds of a `valley` drift and the water glitters. See [the wind](README.md#wind-water-and-clouds-stirts).
  A gust crosses the ground at a slant, so a flag or a mill at (x, y, z) reads your `breeze()` at `x - z/2`.
  Give the breeze the span of ground in the shot (12 by default).
- `st.hover(t)` after `view`, `arc` or `frameOn` floats a camera that rests. The eye circles what it looks at by
  one degree, slowly, so the subject stays put and the world in front of it and behind it slides. For a shot that
  looks past its subject pass `{ about: subject }` third. The second argument fades it, 0 where a join needs the
  exact frame. The setting has to reach a little past the frame, so check `coverScale` with it on.
- To move from one view to another around a subject, use `st.arc(a, b, u)` in place of `view`.
  Each view has `{ from, at, fov }` in world coordinates, e.g.
  `st.arc({ from: [-3,2,6], at: courier }, { from: [4,2,2], at: lid, fov: 24 }, N.smootherstep(3,5,t))`.
  `courier` and `lid` can be moving points. Give a triple or a THREE.Vector3 for each position.
  The aim travels between marks. Even progress from 0 to 1 changes distance and apparent size
  by even ratios. Default vertical angle of view is 34°. The short turn keeps the eye away
  from the mark. Check the path for other obstacles and leave room for the close-up.
  For an overhead shot use `view` directly. For a turn of 180° or more give an intermediate
  view so the intended direction stays clear. See the second camera in Post.
- For a match across shots, use `st.frameOn(mark, worldRadius, { x, y, r }, { yaw, pitch, fov })`
  in place of `view`. The screen centre and radius are in logical pixels. The radius measures a disc
  parallel to the screen. Positive yaw orbits toward +X and pitch rises (radians). FOV is in degrees.
  `st.focusAt(mark, worldRadius)` measures the result. See [passing movement between shots](README.md#passing-movement-between-shots).
- `st.begin(out)` clears to sky. Paint any flat background before `st.show()`. Call `show` once,
  then add screen art and any `worldUnder` transition before `st.end()`. Keep the usual single post
  pass. The stage owns its drawings, meshes and targets. Call `st.dispose()` in the scene's dispose.
  Release any extra resources you made yourself.

## Acting and contact

- `st.cutout(height, at, options)` makes a live surface. Height is the world size of 520 drawing
  units. `card.actor(spec)` sizes the ordinary squirrel rig for that surface.
  `card.draw(st, actor, pose, opts)` places the foot at the pivot. Options such as `face`, `view`,
  `hold` and `sources` work in the same drawing, with light positions relative to that foot.
- Call `card.walk` **after** the camera. It moves the card and returns the pose. The route's x/y are
  parent X/Z. Pass the same options to walk, draw and the contact checks. Use `view: 'side'` to
  cross the frame, `'front'` to come towards the lens and `'away'` to walk into the picture.
  For instance, from a camera on +Z, set `const route = N.Path.line({x:0,y:1}, {x:0,y:-3})` once.
  Give `const o = { view:'away', face:1 } as const` to both `card.walk(actor,route,st.eye,t,0,4,o)`
  and `card.draw(st,actor,pose,o)`. To wave back to our right, use
  `N.wavePaw({...pose, turn:N.smootherstep(1,1.8,t)},t,1.55)` as the drawing pose.
  Mirror with `face:-1`. A backlight on the bare arm follows the bend and fades out
  before reaching the wrist. The view describes the drawing. To turn him to us at the
  end of a walk in profile, or to set off from facing us, walk with `view: 'side'` and draw in front view
  ([`fromSide` and `turnTo`](README.md#the-squirrels-squirrelts)):
  `card.draw(st, actor, N.turnTo(N.fromSide(pose), t, end, 0), {view:'front', face})`. His feet, their depth on the
  floor and their shadows follow. For any other change of view, cut or let an obstacle cover it. A reversed clock
  alone makes the character walk backwards.
  For a new heading set `across` to a unit XZ vector for picture-right on the floor. Use
  `ground: (x,z) => ...` for a ramp matching the painted ground. For a solid deck, pass
  `ground: deck` where `deck` comes from [st.support](contacts.md). The support stands on
  its **bottom** centre. A thickness of .45 needs a base at Y = −.45 for a level top at zero.
  Move it first. The walk reads the top under the body, heels and profile toes each sample,
  even with different moving parents. It reports a mark beyond the edge or a top facing down.
  A box from `N.Solid.of(mesh)` works too. Call `box.follow(mesh)` after moving the mesh.
  Use `gait: 'walk'` to keep a foot down at faster speeds. `steps: true` adds a soft patch at
  each plant. The soles stay on their marks through a dolly. Inspect `card.soles` for each
  world mark (`ground`), foot (`at`) and lift in art units. Once he turns they are right after `card.draw`.
- For [steps at different heights](contacts.md#stairs-on-either-stage) use a fixed card with
  `climb`. Keep the illustrated profile and put each sole on its own surface.
- `st.socket(mesh, [dx,dy])` converts an offset in drawing units from the anchor to a world point.
  Recompute after moving the mesh. `card.project(st.eye, worldPoint)` finds where to look or place
  a light. For touch use `card.align(worldPoint, face)` and `card.local(worldPoint)`. The latter
  checks the point really is on the sheet. `card.point([x,y])` makes the return trip.
  For a solid, a grip, or testing the arm through a move see [contacts](contacts.md).
- For a new moving character, instrument or effect use `st.drawing(width, at, { size: [w,h] })`
  and `drawing.paint(st, (x,y) => { ... })` every sample. Draw with Stage in those local pixels,
  using the supplied pivot (centre by default). A live backdrop takes `backdrop: true`.
  Reserve the live surface for the parts that move. Bake the rest once. Paint it before `st.show()` and what
  stands in front covers it. Screen art drawn after `show` lies over everything. Birds that pass behind a mast
  are done this way, in [`Flock`](README.md#what-is-aloft-alofts).

## Light and overlaps

- `st.air(from, span, colour)` starts haze at a distance along the view or at a world point and
  reaches the haze colour over the next span. Call after setting the lens. `backdrop: true` puts far
  art behind the floor, already lit. Set `facing:'fixed'` on a placed panorama. A live backdrop
  from `drawing` already faces that way. `soft: true` is for mist and shafts that show other art through
  them. Neither casts a shadow by default.
- To light a card from the panorama, set up `sun = this.st.sunlight(this.sky)` after setting
  the sky's yaw. A bake that returns `paintValley`'s result supplies the sun's centre.
  For any other painting give `{ at: [x,y], color: R.c.windowWarm }` in art units from
  the top left. Use `{ direction: sun.direction }` in the shadow options for the same
  angle. After `view` and moving the actor use `card.draw(st, actor, pose, { ...opts, ...sun.on(card) })`.
  The light follows the visible edge of the drawing and fades when the source comes round in
  front. `sun.on(card, .6)` softens it. This sets the tint, rim strength and sources. To add a
  local lamp, include it in the list with `...(sun.on(card).sources ?? [])`.
- For a moving light make `brake = this.st.lamp(R.c.lampLight, 1.2)` once. Its reach
  is in world units. In setup `this.brake.spill(this.seat)` puts a pool on the top of a
  support. For a wall use e.g. `this.brake.spill(this.wall, 'front', { radius: .6, strength: .4 })`.
  Each chosen face costs two triangles and no texture. Draw the bulb as usual.
  After moving the bulb, seat and card, call `this.brake.at(bulb, power)` with a placed
  mesh, a world point or XYZ, and power from 0 to 1. Include `this.brake.on(card)` in
  that drawing's `sources`. The reach across the drawing shrinks with the actual distance
  to its plane. The pool follows the surface to its edges. Light only the surfaces in
  sight of the lamp. For a closing door or other blockage, animate the power yourself.
- A standing cutout gets a contact patch by default (`contact` sets its width, 0 turns it off).
  Add `st.footprint(mesh, width, depth?, normal?)` at a standing object's base. The patch
  uses the parent's units and follows its tilt. A supplied unit normal is in world coordinates.
  On a narrow moving seat use `contact:0` and `st.contactShadow(seat, [.5,.5], .64, .71)`
  to keep the patch inside the seat. Use
  `st.shadows(centre, span, { direction, normal, opacity, res })` once to catch the silhouettes on
  one floor. To catch the cast on particular solids instead, pass `onto: [table, step, wall]`
  in those options. The shadow turns and moves with the painted faces. Each support shares
  its geometry and costs one extra draw. Leave out small, unlit or distant surfaces.
  Direction points **toward** the light. Keep the window over the action. On a polished
  rectangular floor `st.mirror(subject, floor, { opacity, tint, fade, blur })` reflects a chosen card,
  placed illustration or support. Fade is height above the plane. It reuses the texture.
  For water use `st.mirror(flag, lake, { ripple: .07, wavelength: .47, fade: 1.55 })` on a
  cutout or placed illustration and pass seconds to `st.show(f.lt)`. Give the moving parts the
  same lake and wavelength (crest spacing in world units). Shift grows from zero at the
  waterline to a fraction of the image height. Leave at least that much clear space beside
  the ink in the original drawing. For a support, use a still reflection.
- Paint that lies on the ground, such as a rug, a pool of light or a chalk mark, goes in just over the floor and under
  the shadows: `{ facing: 'ground', order: -18, soft: true }` with its y at .001.
- Let depth handle crossings. The solid ink of a live character hides what is behind it, leaving
  holes, fine edges and glows. Use `occlude: false` for a live veil. Give different `order` values
  only for neighbours whose order stays fixed. Include both sides of a window, as in
  `post` (visitor, frame, glass, columns). A row of overlapping or padded drawings can sparkle in a pan.
  For a continuous painted rail, `N.bakeTiles(580, 120, 7, paintRail, { anchor: [.5, 1] })`
  repeats one design seven times on one surface. Match the paint at x = 0 and 580.
  Give `place` the full width, e.g. `7 * 3.4`. For paving, pass `[columns, rows]` in place of
  the count. Leave space in the drawing for soft edges on sides that don't repeat.
  Give two translucent washes (`soft: true`) on the same pane the same group, plane and
  `order`. Create the one you want on top last. With separate panes keep a real gap so
  the nearer wash comes last. For opaque drawings, combine the paint or leave space.
  Two solid surfaces that coincide can flicker where they compete for the same depth.
  Drawings placed one by one at different angles, like a ladder leaning on shelves, are compared
  where they overlap in the picture. For a hand that wraps a prop, draw the layers in
  one card. Depth order alone can't check an elbow against a table.
- The edges of a `support` come out smooth, and so does the line where a painted floor or the top of
  a support cuts off what stands on it. A mesh of your own in `st.world` keeps hard edges. They show
  as stairs in the preview and in a still, and a final render averages more pictures to smooth them.
- Batch many solid copies once with `st.batch(pieces, [visitor])`. Use one texture (`N.pack` for
  several designs), matching shadow settings and order. Keep moving the individual meshes.
  List each separate card or mesh that crosses the group so the edges blend in the right order.
  Each visitor costs one extra batch. Keep glass separate.
  For a long tracking shot, keep marks and camera in the same world coordinates. The stage
  makes the copies relative to the camera before sending their transforms to the GPU.
- For repeated steps, shelves or buttons use `st.batch(blocks)` on the `Support` objects at setup.
  Use the same face art on all blocks. Keep the scale positive and the draw order, material and
  casting settings the same. No visitor list is needed. Move, turn and hide each support as usual.
  `solid`, attached drawings and the subset named in `shadows(..., { onto })` follow.
  Group neighbours together. If a group is in view, the GPU gets all its visible members,
  including those outside the crop. For a long street make one group per block.

## Between two moving points

For a cable, strap or stream of light, paint a strip from left to right. A flat sheet
between posts gets very thin when you look along it. With `st.cord` the centre follows
the two ends and the width faces the eye all along the curve. To run a lead between
two instruments, keep the return value from setup.

```ts
const lead = N.bake(360, 20, c => {
  N.moulding(c, R, new Path2D('M-10 10 H370'), 13, { color: R.c.woodDark, shadow: 0 })
})
const line = st.cord(lead, .08, [-1, 1, 0], [1, 1, -3], { sag: .3 })
```

- The left and right edges land at `line.from` and `line.to`. These are copies. For moving
  ends use `st.socket(first, [13, 28], line.from)` and `st.socket(second, [-40, 19], line.to)`
  after the camera and both instruments move. Centre the paint vertically. Here .08 is
  the full 20-unit height in the scene. Leave a little room above and below the ink.
  Darken the ends where they meet a recessed fitting. Keep the attachment on the exposed
  side of its surface so the width clears it. Check a view looking along the lead.
- The middle hangs .3 below the straight line. Change `line.bow` for a moving bend, e.g.
  `line.bow.set(.06 * Math.sin(t), -.3, 0)`. For a spark travelling along it, use
  `line.at(u, spark.position)` with the fraction across the drawing. Keep the marks
  in world space, or in the coordinates of `line.mesh` if it moves with a group.
  Use uniform scale. Give the curve room to turn. A tight fold or a view directly
  down a straight lead can hide part of the stroke. Coincident ends hide it altogether.
- `line.hits(shelf.solid)` checks every span with half the full width as clearance.
  Use it in rehearsal. The check can catch a dip the endpoints miss and can report
  a close pass where the actual ink clears. Inspect both contact and depth order.
- The strip uses one draw and 32 segments by default. Use fewer for a straight line
  or more for a close bend (`segments: 48`). Copies share the paint. Use `soft: true`
  for light, `castShadow: false` to omit the shadow. Use `line.mesh.visible` to hide it.
  For a line in a single 2D drawing use `moulding` directly along its path.

## Size the live surface

Start with the default 1080 × 768 drawing and the foot at [540,703]. To measure a whole
action in [rehearsal](contacts.md#check-between-keys), here without a `stage`, make `const measure = new N.DrawingBounds()`
for each card before the loop. Pass it to `check(actor, pose, { card, draw: opts, measure })`
after the camera and action. Include held art and gear in `extra`. For custom drawings call
`measure.add(parts)` on the same guides you'd give to `card.clipped`.

After the loop, `measure.fit({ margin: 20, res: 1.5 })` gives `{ size, origin, res }` for
`st.cutout`. Allow for highlights and antennae. Keep the result in setup. Rehearse again
with `margin: 16` in place of `measure` to check the crop. Remeasure after changing sides,
adding a prop or jumping. The example above spans about −420 to 203 across and −561 to
8 down, so the extra space is on the tail side.

Choose `res` in texture pixels per drawing unit at **preview** scale. For a 750 px tall close-up,
750 / 520 is about 1.45. Smaller figures need less. The engine applies output scale again.
At 4K each dimension doubles. A live sheet uses eight bytes per texel, plus the rig's own art.
Check both the biggest pose and a transition with both sets alive. Rehearsal and pixel readback
belong outside the frame loop.
