# Video project

Videos made in code with [audara-studio](https://github.com/oprogramadorreal/audara-studio). Each one is a
folder in `videos/`, with its plan in `TREATMENT.md`. You need [bun](https://bun.sh), Google Chrome and
ffmpeg.

## Watch it

    bun run render preview

prints a link to open in your browser. Click the picture or press Space to play, and ← → to move by a
second. The preview keeps running in the background and shows every change as it's saved;
`bun run render preview --stop` stops it.

## Render it

    bun run render video

writes `out/<video>/<video>.mp4`, with motion blur, in a few minutes for a short video and hours for a
long one: add `--jobs 3` to render it in pieces on three browsers at once (2 on a laptop), and if it
stops, run the same command with `--resume`. It renders at the size and frame
rate the video was made at (set in `videos/<video>/video.json`), and its first line says what it will
write, such as `1920x1080 at 60 fps, 20 s`: if that isn't what you want, stop it with Ctrl+C. Add
`--scale 2` for twice the size (4K from 1080p: every frame drawn again, while images and footage show the
pixels their files have), or `--draft` for a quick look without motion blur. A video that shows a shot
drawn by a program at its draft (a Blender shot whose `shots/<shot>/shot.json` has a `"draft"`) renders once
that shot's final is made: `bun scripts/shot.ts make --final <shot>` (with the render's `--scale`, if it has
one), which can take hours (the render names the shots). Footage of something built that was filmed small for review
stops it the same way, until it is filmed again with the project's capture command at the size the render says.

With several videos, add `--video <name>` (its folder in `videos/`) to either command. A video made in a
second format too, a vertical version say, takes `--size 1080x1920` on either command; its render goes to
`out/<video>/1080x1920/`, and the preview's menu at the bottom of the page switches between the formats.
