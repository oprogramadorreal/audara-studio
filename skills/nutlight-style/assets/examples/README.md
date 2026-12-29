# Working Nutlight scenes

The examples are ordinary code-video scenes. They have no generator, downloaded art, sound or video dependency.
Use them for the moving parts you need. Give each new story its own setting, action, characters and timing.
[A still from each](../kit/sheet-places.jpg) shows which is which.

## Start small

Each of these scenes fits in one file. Setup installs the scene, timeline and video
settings together. Start here to test a new subject or move.

| Use after the project path | Source | What to change |
|---|---|---|
| `--example gestures` | [Acting sheet](gestures.ts), 6 s | Try six arm movements with a new cast or costume. |
| `--example stack` | [Layered 2D](../kit/README.md#a-scene), 4 s | Replace the exhibit and keep the paw and gaze on a moving mark. |
| `--example library` | [Illustrations in real depth](../kit/depth.md#a-walking-shot), 6.5 s | Change the route, foreground obstacle and camera. |
| `--example pixel16` | [16-bit](../kit/README.md#16-bit-pixelts), 4 s | Move the jump, change the palette or replace the spark. The shutter is closed to keep the grid sharp. The timeline caps adaptive sampling at four. |

## Try one in a scratch project

From the folder that contains both skills, choose the setup and verify lines for the
examples you need. Use a fresh path in place of `study`.

```sh
bun code-video/scripts/init.ts study
bun nutlight-style/scripts/setup.ts study --example stack
bun nutlight-style/scripts/setup.ts study --example library
bun nutlight-style/scripts/setup.ts study --example pixel16
bun nutlight-style/scripts/setup.ts study --example gestures
bun nutlight-style/scripts/setup.ts study --example beacons
bun nutlight-style/scripts/setup.ts study --example relay
bun nutlight-style/scripts/setup.ts study --example post
bun nutlight-style/scripts/setup.ts study --example wind
bun nutlight-style/scripts/setup.ts study --example radio
bun nutlight-style/scripts/setup.ts study --example chimes
bun nutlight-style/scripts/setup.ts study --example tram
cd study
bun run check
bun scripts/render.ts verify --video nutlight-stack
bun scripts/render.ts verify --video nutlight-library
bun scripts/render.ts verify --video nutlight-pixel16
bun scripts/render.ts verify --video nutlight-gestures
bun scripts/render.ts verify --video nutlight-beacons
bun scripts/render.ts verify --video nutlight-relay
bun scripts/render.ts verify --video nutlight-post
bun scripts/render.ts verify --video nutlight-wind
bun scripts/render.ts verify --video nutlight-radio
bun scripts/render.ts verify --video nutlight-chimes
bun scripts/render.ts verify --video nutlight-tram
bun run dev
```

Choose the video in the player. The scratch project keeps the template’s default `src/look.ts`, so
`verify` may flag its palette. These scenes take their own colour and lighting from the kit. For a real project,
set `src/look.ts` and `docs/STYLE.md` to match its main setting as described in the skill. To export the history scene at 3840×2160, 60 fps, run
`bun scripts/render.ts video --video nutlight-beacons --scale 2 --noaudio --out out/beacons.mp4`.
The frame rate is in the video's `video.json`. Leave out `--scale 2` for 1080p.
For a quick comparison add `--samples 4`. Leave sampling adaptive for the master so
fast turns and thin moving edges can take more samples where they need them.

For your own project, run setup **without** `--example`. It copies `assets/kit/` to `src/nutlight/`
and `assets/references/` to `docs/style/nutlight/`. You can also copy those folders by hand.
Setup adds no video unless asked. It leaves a different local copy or a pre-existing example video alone.
An example's `.ts` files go together under `videos/<id>/scenes/`.

## Find the part to reuse

- **gestures.ts** runs six acting tests for six seconds, one in each room of a house cut open at night.
  Change a cast member or its gear, then preview the whole sheet. Each room puts the feet at `[0,0]` in its
  own camera. `rooms` paints the library, the arched window, the brass orrery, the racks, the window over the
  Earth and the ready room.
  The top row takes the elbow through a deep bend and extension, waves on both sides
  and points toward a moving light. The lower row presses a moving switch, tilts a tablet
  with both paws and folds the arms. The pose functions run in rehearsal too. Check the
  visible edge of each sleeve as the forearm turns, especially under the chin and around
  the tablet. Keep the gripping hands on opposite ends as you change the angle.
  `N.perform` wraps all six, so each tail and pair of ears comes along behind its own act.

- **radio/onair.ts** and **radio/listen.ts** share the character from
  [the new drawing guide](../kit/making.md). Setup takes the painter straight
  from that page. The two radios have different colours and clocks. A light jumps
  from the workbench radio to the one on the terrace. The moving tip of the first
  antenna is a mark on a 2D stage. `card.point` puts the other tip in the world.
  Project both through their own cameras, then use the offsets from `compareAt`
  to carry a drawing across a moving split. Change the character or either set
  and keep the marks.

- **wind/breeze.ts** opens on a hillside. A gust bends the flowers and reaches the wheel as
  the character lifts it. A paw holds the handle and a blink lands on the lift.
  **wheel.ts** supplies a single drawing and rotation for two shots. **mills.ts** runs from
  2.61 to 8 s. As the camera moves in, the same pinwheel becomes the sails of a distant mill.
  Both shots agree on its centre and radius throughout the overlap, even during the hand motion.
  The camera pulls back and turns. One gust ripples through 614 clumps of flowers and grass
  and turns each mill as it gets there. See `st.stir` for a wind of your own, `st.batch` to animate
  many drawings together and `st.socket` to put one on another.
- **chimes.ts** runs for 8 seconds. A squirrel climbs a staircase made of organ keys.
  Each planted foot starts a light and a flying note. At the top it turns round to us, the whole
  body in one piece, and waves (`fromSide`, `turnTo`). The camera moves around the stairs,
  catching the low sun in the panorama. See how to paint one trim across the top and
  sides in `N.pack`, group moving supports and tell
  a physical crossing from a misleading overlap in the picture. For the descent change
  `params: { rehearse }` to `params: { rehearse, down: true }` in the video's timeline.
- **tram/tram.ts** runs for 8 seconds. The camera catches up with a cable car. Its driver
  leans back on the brake, stops and exchanges a look with a friend. `wavePaw` raises
  a hand as the car settles. See `onSeat` and
  `grasp` to anchor a seated performance, a moving lamp on the floor, and the rehearsal
  of both ends of a lever as the whole car swings. **car.ts** builds the fittings from
  painted parts. **hillside.ts** places the branches and checks in `tram.ts` catch open
  edges of the drawings as the camera passes.
- **beacons.ts** runs for 10 seconds. A messenger crosses a terrace and hands off a light.
  The route runs in X/Z. The people, flame and buildings are ordinary drawings. The square is made of the kit's
  [old stone](../kit/README.md#old-stone-stonets): flags with a star set into them, columns, a balustrade, fire
  bowls and the towers across the water.
  Follow the camera past the column. A world mark guides the torch hand. A second
  character uncrosses both arms with `foldArms` as the light takes, then points to the
  distant towers as they answer in order.
- **relay/plans.ts** runs at 0–7 s. Three actors look at the same signal. Two hands grip a tablet,
  two rest on the table edge and an arm reaches across a chest. The city is one possible content
  for a `Diorama`. Its `ground` and `place` painters can build a different model.
- **relay/link.ts** carries a focus and a moving point between sets. **orbit.ts** runs at 5.89–12 s.
  The point stays on a turning globe until launch. A second projection catches it on the way back.
  Copy the overlap times as a pair with the camera functions if testing that transition.
- **relay/station.ts** runs at 10.79–19.6 s. Follow the pad and the fingertip through a press.
  **camp.ts** builds the base and separates the near rocks. **rover.ts** drives the kit's `Rover` along its road.
  `paint.ts` names the lights and materials for the three shots.
  The payload could also be a letter passing between towns or a note travelling between instruments.
- **post/mail.ts** runs for 12 s. Follow the tube from its stand into both hands and back onto
  a moving platform. The lid slides, a paw presses it and a light travels through the set.
  `paceReaches` times the approach and return from both elbows and wrists. `clearForearms`
  checks the face on the way through. The letter, lid and lift have their own clocks.
  `depot.ts` puts illustrated faces on solid supports. `signal.ts` attaches moving lights to them.
  `guest.ts` draws a new character, animates its tentacles and passes a letter between its hands.
  In `reef.ts` a school of fish shares one draw call. `pier.ts` puts reflections and shadows on the
  floor. See `paint.ts` for colours and `counter.ts` for the stocked shelves and desk lamps.

The example timelines turn on `params.rehearse` where there are contact checks. This runs the
same action function at 240 Hz once, including between adjacent video frames. The preview shows the
picture first and checks in its idle moments. A render checks before its first frame. Keep it on while
changing the action. For repeated renders after the checks, remove the `true` argument from those entries
to skip that work.

For a second camera on the delivery, change `params: { rehearse }` to
`params: { rehearse, close: true }` in the Post timeline. Run verify again.
`st.arc` takes the camera into the close-up, follows both hands as they release
the tube, circles the paw during the press and pulls out to find the reply.
Compare 6–9.6 s with the original angle.
