# Working Nutlight scenes

The examples are ordinary code-video scenes. They have no generator, downloaded art, sound or video dependency.
Use them for the moving parts you need. Give each new story its own setting, action, characters and timing.

## Try one in a scratch project

From the folder that contains both skills, with a fresh path in place of `study`, run

```sh
bun code-video/scripts/init.ts study
bun nutlight-style/scripts/setup.ts study --example beacons
bun nutlight-style/scripts/setup.ts study --example relay
cd study
bun run check
bun scripts/render.ts verify --video nutlight-beacons
bun scripts/render.ts verify --video nutlight-relay
bun run dev
```

Choose the video in the player. The scratch project keeps the template’s default `src/look.ts`, so
`verify` may flag its palette. These scenes take their own colour and lighting from the kit. For a real project,
set `src/look.ts` and `docs/STYLE.md` to match its main setting as described in the skill. To export the history scene at 3840×2160, 60 fps, run
`bun scripts/render.ts video --video nutlight-beacons --scale 2 --samples 4 --noaudio --out out/beacons.mp4`.
The frame rate is in the video's `video.json`. Leave out `--scale 2` for 1080p.

For your own project, run setup **without** `--example`. It copies `assets/kit/` to `src/nutlight/`
and `assets/references/` to `docs/style/nutlight/`. You can also copy those folders by hand.
Setup adds no video unless asked. It leaves a different local copy or a pre-existing example video alone.
An example's `.ts` files go together under `videos/<id>/scenes/`.

## Find the part to reuse

- **beacons.ts** runs for 10 seconds. A messenger crosses a terrace and hands off a light.
  The route runs in X/Z. The people, flame and buildings are ordinary drawings.
  See how the camera moves, a column hides the crossing, a world mark guides the arm and
  the distant towers answer in order.
- **relay/plans.ts** runs at 0–7 s. Three actors look at the same signal. Two hands grip a tablet,
  two rest on the table edge and an arm reaches across a chest. The city is one possible content
  for a `Diorama`. Its `ground` and `place` painters can build a different model.
- **relay/link.ts** carries a focus and a moving point between sets. **orbit.ts** runs at 5.89–12 s.
  The point stays on a turning globe until launch. A second projection catches it on the way back.
  Copy the overlap times as a pair with the camera functions if testing that transition.
- **relay/station.ts** runs at 10.79–19.6 s. Follow the pad and the fingertip through a press.
  **camp.ts** separates the near rocks and **rover.ts** places each axle from travelled distance.
  The payload could also be a letter passing between towns or a note travelling between instruments.

The example timelines turn on `params.rehearse` where there are contact checks. This runs the
same action function at 240 Hz once in scene setup, including between adjacent video frames.
Keep it on while changing the action. For repeated previews and final renders after the checks,
remove the `true` argument from those entries to skip that setup work.
