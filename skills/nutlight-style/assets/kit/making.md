# Making something new

Start with the part the story needs to move. For a new place, the wall can be one bake
even if it has hundreds of books. A book being pulled out needs its own drawing, a point
for the hand and a gap left in the row. Use the nearest reference for material, light and
scale. Supply your own subject. Keep a one-video palette and drawings with that video.

- **Static art.** Use `N.bake(w,h,paint,{anchor})` for a painting from the top left, with
  the anchor in fractions. `N.bakeAt(w,h,x,y,paint)` moves the origin to the anchor in drawing
  units. For several drawings use `N.pack({leaf:[w,h,paint,{origin:[w/2,h]}], ...},res)`.
  The leaf painter starts at the bottom centre, as with `bakeAt`. Its local marks move with it.
  Give `anchor:[.5,1]` alone when the painter starts at the upper left and the drawing stands
  on its bottom edge. Both forms work on a sheet or a texture of their own.
  The result holds an Art per key you can place repeatedly on either stage. Bake once after the Stage.
  For one continuous pattern use `N.bakeTiles(w,h,[columns,rows],paint)`.
  For faces meeting at a corner, the optional third argument to `pack` paints
  a [shared trim](contacts.md) at setup.
- **Materials.** Use `N.relief(c,R,path,[x,y,w,h],colour,{edge,gloss,detail})` on a closed
  Path2D inside its bounding rectangle. It puts the highlight on the side facing the key, in the light's colour or in `lit`.
  `shade` (.47) is how far the other side goes into shadow. Paper wants about .1, or it turns grey in a blue hall.
  Use `inset:true` for a recess. Paint seams, decoration or wear in `detail(c)` under the
  glaze. For a rimmed panel use `N.enamel`. For a rounded pipe use `N.moulding(c,R,path,width)`.
  `N.paving`, `N.stud`, `N.strip`, `N.pool` and `N.paintRays` work separately.
  For a free-standing light strip, leave four times its thickness around it for the glow.
  Clip the glow to the object when the housing covers it.
- **Movement.** Use `st.sprite` to move a bake, or `st.place` once and move the mesh in
  [XYZ](depth.md). Redraw only what changes shape. Keep a few fixed sizes for
  `st.redraw(w,h,x,y,res,paint,rim,inputs)`. It reuses a canvas at each slot of that size.
  Paint in coordinates from the anchor. Use the result this frame only. Leave off `inputs`
  to redraw every time. Pass a list of **all** values that change the paint, including the
  design itself, for a drawing that holds. Equal values at that slot skip painting and upload.
  Mutating a listed object hides a change. Use numbers or stable immutable values.
  For drawings used only by `st.sprite`, pass `'visible'` after `inputs` to paint on first visible
  use. This saves work as the camera moves past the cast. Capture the values the painter needs
  when you call `redraw`. The squirrel does this already.
  For a clipped radial gradient that fades inside a redraw, set the opacity of each stop
  with `N.css(colour, opacity)` and draw it at `globalAlpha = 1`. Changing `globalAlpha`
  on the gradient itself can stall the first fade even when replays look fine.
- **Parts that change together.** For a few drawings of similar width try one upload with
  `const {dial, pin} = st.redrawRows({dial:[86,48,43,24,paintDial], pin:[84,16,8,8,paintPin]}, 1)`.
  Each cell gives width, height, origin x and y, painter and optional rim. To put small parts
  side by side, give the second one a final `true` after the rim, e.g.
  `pin:[26,16,8,8,paintPin,0,true]`. The second argument to `redrawRows` is density.
  Move each returned Art independently with `st.sprite`. Keep the row sizes fixed
  across the shot. As with `redraw`, the next arguments are the inputs to skip an identical
  repaint and the optional `'visible'` mode. Seeing one part paints the whole group. Keep
  a static case or a part that usually holds on its own sheet.
- **A living curve.** A `Strand` distributes a fixed length along a changing heading, radians
  clockwise from right. The callback gets time delayed towards the tip (last argument of
  `bend`, .32 s by default) and distance along the strand from 0 to 1. Reuse the strand.
  Follow its `tip` and use `N.limbBounds(strand.knots)` for [contacts](contacts.md). For a
  furry limb with one joint try `N.paintLimb(c,fur,root,joint,end,[32,26,21])` with three
  points and the radius at each. For the ordinary squirrels the actor does this for you.

## Marks on a print

Inside a painter, use `N.paintInset(c,[20,14,116,94],map)` to reuse the map on a little sign.
Pass a static drawing from `bake`, `bakeAt` or `pack`. The art keeps its proportions. The
window crops the centre, leaving out any padding and the neighbouring cells on a sheet.
To keep the top right use `{align:[1,0]}`. To show the whole drawing use
`{fit:'contain'}` and supply a background for any spare space. These options go last.

If you have a painter already, `N.paintInset(c,box,[600,350,paint])` paints it directly,
without an extra texture. For a different origin use `[600,350,paint,{origin:[300,175]}]`.
The origin is where the painter starts. An anchor on its own only affects sprite placement.

For either source, take `const mark = N.sockets(c)` in the outer drawing. In the inset options,
use `overlay() { station = mark([34,28]) }` for a station 34 right and 28 down from the map's
origin. Check that the station lies inside the crop. A finger can follow the same mark
even when the sign tilts. See [marks inside a painting](contacts.md#marks-inside-a-painting).

## A radio that hears a call

Here is one way to give an unfamiliar character the cast's expressions. Save as
`videos/<id>/scenes/radio.ts`. A flexible antenna carries a lamp. The eyes track the same
point. The change in expression follows the signal. The case and grille never need repainting.
The aerial reports the lamp position as it bends. The two scenes in `--example radio`
use that mark to send a spark between the cameras. For another subject keep just
the pieces it needs. Use the [squirrel rig](README.md#the-squirrels-squirrelts) for the usual cast.

```ts
import * as N from '../../../src/nutlight'

export const R = N.relight('blueHour', { angle: -57, palette: { led: N.FUR.amber.tailStrand } })

export class Aerial extends N.Strand {
  constructor() { super(121, u => 7 - 3*u) }

  lamp(t: number): N.Pt {
    const rod = this.bend(t, [0, 0], (s,u) =>
      -1.34 + u*(.48 - 1.56*N.springRest(s - .93, 2, .28) + .91*N.springRest(s - 1.75)))
    return [rod.tip.x, rod.tip.y - 278]
  }
}

export function makeRadio(light = R, sun: N.FurPalette = N.FUR.amber, blinks = [.32, 2.6]) {
  const k = light.c
  const faceCoat = N.coat(sun.base, { light: sun.deep, tailStrand: sun.ear })
  const aerial = new Aerial()
  const shell = N.bakeAt(390, 298, 195, 294, c => {
    for (const sign of [-1, 1]) {
      N.enamel(c, light, [sign*92 - 32, -58, 64, 58], k.frame, { trim: sun.light, pins: false, radius: 14 })
      N.enamel(c, light, [sign*154 - 31, -201, 62, 112], sun.deep, { trim: sun.light, radius: 26 })
      for (let i = 0; i < 5; i++) {
        c.fillStyle = k.rackGroove
        c.fill(N.rr(sign*171 - 8, -172 + i*12, 16, 6, 3))
      }
    }
    N.enamel(c, light, [-30, -283, 60, 45], k.rack, { pins: false, radius: 18, trim: sun.light })
    N.enamel(c, light, [-162, -266, 324, 245], sun.base, { trim: sun.tailAmber, pins: false, radius: 85, rim: 9 })
    N.enamel(c, light, [-141, -245, 282, 188], sun.cream, {
      pins: false, radius: 67, trim: k.frame, rim: 8, detail(c) {
        for (const side of [-1,1]) N.pool(c, side*79, -112, 29, 17, sun.blush, .99)
      }
    })
    for (const side of [-1,1]) N.stud(c, light, side*148, -153, 6, sun.tailStrand)
    N.relief(c, light, N.rr(-46, -51, 92, 17, 9), [-46, -51, 92, 17], k.rackGroove, { inset: true, edge: 2 })
  }, { res: 1.7 })

  return (st: N.Stage, x: number, y: number, t: number, look?: N.Pt) => {
    const call = N.smootherstep(1, 1.12, t), reply = N.smootherstep(1.56, 1.86, t)
    const tip = aerial.lamp(t)
    const wire = st.redraw(212, 138, 106, 129, 1.6, c => {
      c.fillStyle = k.structDeep
      c.fill(aerial.shape())
      c.fillStyle = k.metalLit
      c.fill(aerial.shape(2))
    }, 0, [light, Math.max(.93, t)])
    const lamp = [x + tip[0], y + tip[1]] as const
    st.sprite(wire, x, y - 278)
    st.disc(...lamp, 18, sun.base, { lit: 1 })
    st.disc(...lamp, 12, k.led, { gain: .7 + 2*call })
    st.glow(...lamp, 67, k.led, { gain: .88*call })
    for (const start of [1.03, 1.22]) {
      const u = N.clamp((t - start) / .53)
      if (u > 0 && u < 1) st.ring(...lamp, 16 + 53*u, 3 - 2*u, k.led, { alpha: (1-u)**2, add: 1 })
    }
    st.sprite(shell, x, y)
    for (let i = -2; i <= 2; i++)
      st.disc(x+16*i, y-43, 4, k.led, { gain: .17 + 2*N.smootherstep(1.09+.09*i, 1.18+.09*i, t) })
    const alert = N.express(N.express(N.POSE.stand, 'focused'), 'surprised', call)
    const p = N.express(alert, 'eager', reply)
    const watch = N.smootherstep(1.07, 1.23, t) - reply
    const eyes = {
      lookX: N.lerp(look?.[0] ?? 0, tip[0]/80, watch),
      lookY: N.lerp(look?.[1] ?? 0, -.91, watch)
    }
    const pose = N.alive({ ...p, expr: { ...p.expr, ...eyes } }, t, 3, 1, blinks)
    const face = st.redraw(252, 184, 126, 92, 1.7, c => {
      const ink = N.faceInk(faceCoat, pose)
      c.scale(.96, .96)
      c.translate(-(ink.near[0] + ink.far[0]) / 2, -6 - ink.near[1])
      ink.eyes(c)
      ink.mouth(c)
    }, 0, [faceCoat, call, reply, eyes.lookX, eyes.lookY, pose.eye])
    st.sprite(face, x, y - 151)
    return tip
  }
}
```

Import `{ R, makeRadio }` from `'./radio'` in a scene. Use R for its light and create
`radio = makeRadio(R)` as a field **after** the Stage. On the [2D stage](README.md#a-scene)
add the following in render, between the set and foreground. Give this action four seconds.

```ts
st.contact(960, 815, 440, 77)
this.radio(st, 960, 815, f.lt)
```

For [perspective](depth.md), add a field after the DepthStage. This width makes each
drawing unit .005 world units across. The pivot sits at the feet. Include room for the
waves, even when the lamp tips all the way over.

```ts
card = this.st.drawing(2.2, [0, 0, 0], { size: [440, 496], origin: [220, 478], res: 2 })
```

In init put `this.st.footprint(this.card.mesh, 2.47, .73)` on the floor. In render, between
`st.view` and `st.show`, call the same drawing.

```ts
this.card.paint(st, (x, y) => this.radio(st, x, y, f.lt))
```

The return value of `this.radio` is the lamp position in drawing units from the pivot.
For example, `this.card.point(tip)` gives that mark in the world. To follow the same
mark in another shot without painting the radio twice, make a second `new Aerial()`
in setup and call its `lamp(t)` on the same clock. To change the case and face together
pass a second argument to `makeRadio`, e.g. `N.FUR.coral`. The third argument sets blink
times in seconds on the radio’s clock. To look at the sender between reactions, pass a
gaze such as `[-.72, -.35]` after the time in `this.radio`. Positive x looks right, positive y down.

The antenna, face and wave positions are local to the object. Change its world position
by moving `this.card.mesh`. The card contains one flat illustration. For a hand or scenery
passing **between** two parts, split them at the point of contact or draw the overlapping
parts together, in order. See [contacts](contacts.md) for both methods.
