---
name: nutlight-style
description: "The Nutlight style: a house look for animated explainers made with code-video and soundtrack, with squirrel characters acting out ideas in luminous geometric worlds, a calm camera, transitions carried through the world, and music cut from the director's own library. Use it whenever the user names the Nutlight style (\"in the Nutlight style\", \"estilo Nutlight\") for a video, ideas or a prompt for one, its music or a change to it, and in any project whose docs/STYLE.md names Nutlight. Not for videos that don't name it, even ones with squirrels or other cute animals, or for another studio's or channel's look."
---

# nutlight-style

Nutlight explainers have squirrels acting out ideas in luminous geometric worlds, a calm cinematic
camera, scenes that flow into each other, and produced music cut to the story. Follow code-video
for the picture, soundtrack for the sound and video-ideas for ideas. This skill directs their steps.
The kit keeps one identity. Each video has its own subject, script, story, settings, length and tracks.
The style brings no scenes, places or music from other videos. The director's words outrank it.
`assets/`, `scripts/` and `references/` start here. Other paths are in the project.

## What defines it
- **One illustrated world of simple geometry:** circles, rounded rectangles and arcs, crisp contours without
  outlines, volume from soft gradients, contact shadows and narrow highlights, glass with luminous edges.
- **Squirrels:** every character is the kit's squirrel (a big round head, a pear body, cream face and belly,
  an enormous curled tail), drawn by the same code in every video; each video casts its own names, furs, roles
  and gear.
- **Light with a source and depth in three planes:** warm characters against cooler or darker worlds, a
  palette for each setting, deep near-blacks, the brightest light on the action, a dark framing foreground
  and hazy far layers.
- **Ideas acted out:** a character or a thing does it, with a visible result, and the voice adds what the
  viewer still needs; words live in the world, on signs and screens.
- **Measured, living motion:** characters that breathe and blink, a camera that drifts and settles, and no
  hard cuts.
- **Music:** produced instrumental tracks, mostly from the director's library, cut to the story's turns,
  clearly audible under the voice, ending music-led.

The director named this style, so what defines it is theirs. Navy and teal worlds, glowing screens and
luminous glass are not Avoid items here (code-video's style template: a named style asks for what defines
it). The rest of that list still applies.

## At each step of code-video
- **Brief.** The treatment names the style in its Look. It picks settings for this subject: new places are
  welcome, and the reference images' own places appear only when the subject calls for them. Its Sound gives
  the music plan (references/music.md). When the director hasn't said where their music library is, ask in
  the brief's message and keep building the picture.
- **Setup.** After init, run `bun <nutlight-style>/scripts/setup.ts <project>`. It copies `assets/kit/`
  into `src/nutlight/` and `assets/references/` into `docs/style/nutlight/` without replacing edits.
  Scenes import the local kit. See `assets/examples/README.md` for short starters on both stages
  and full examples.
- **Look.** First read `docs/style/nutlight/README.md`, the author's own description of the look and the
  motion, and look at the images that guide this video's settings. Then make two or three style frames of the
  key moment, built on the kit's Stage, rigs and squirrels, each a different idea of how to stage it. Compare
  each side by side with the nearest reference before picking. Then write
  `docs/STYLE.md` as references/look.md describes. Derive new settings with `relight` from a kit palette.
  `src/look.ts` keeps the main setting's `bg`, `fg` and post.
- **Cast.** Cast each character from the kit (`CAST`, `FUR`, gear), with its own name: don't draw a squirrel
  anew on your own, which drifts from the design within a video and between videos. Copy `assets/cast-sheet.ts` into the
  video's scenes and render it with this video's cast before scene authors start. Add missing fur, gear
  or poses with the kit's tools. Check them on that sheet against 01 and 02 (references/look.md, "The cast").
- **Sound.** Use soundtrack, with references/music.md: library first; generated music only after a yes, with
  its cost.
- **Build.** Each scene brief names its reference images, `docs/style/nutlight/README.md` and
  `src/nutlight/README.md`, and the full paths of references/look.md and motion.md. Hold each scene's stills
  against its references. Use `Stage` for 2D. For real depth, `DepthStage` places the same 2D cast
  and art in XYZ with a perspective camera (see `src/nutlight/depth.md`). On either stage, check
  reach, grip, clearance and arm motion between frames with `rehearse` (`src/nutlight/contacts.md`).
- **Review.** Before the hand-off, run the checks ending look.md, motion.md and music.md. Critics only
  when asked for, as in code-video, the first look as a stranger first; then they read
  `docs/style/nutlight/README.md` with the treatment and STYLE.md. Add those checks to their prompt.
- **Direct.** A note that departs from the style wins and goes in Decisions in the director's words; the
  style's defaults never override a decision.

## When the director asks for something else
The kit keeps what defines the style the same from video to video; it never limits what a video can be. What
the director asks for, in the prompt or a note, wins over the style and the kit:
- For new settings, props or other characters the director asks for, see `src/nutlight/making.md`.
  A request for real depth keeps the characters and props illustrated. For anything the kit doesn't
  draw, code-video can also use a model, footage or generated art when the brief allows it.
  Keep the style unless the director says otherwise.
- A video in another look, in a Nutlight project: it is that video's own, its treatment saying how it departs;
  it doesn't use the kit, and this style's defaults don't apply to it.
- A change for one video stays in its files (an option, a module of its own). A change in `src/nutlight/`
  reaches every video in the project, so it waits for the director to want it everywhere, and `verify` runs
  on each video.

## Ideas, and later sessions
- **Ideas only** (video-ideas): keep "in the Nutlight style" in the prompt it writes, and offer ideas the
  style can stage, such as a mechanism as a place where characters work. Nothing gets built.
- **A later session** in a Nutlight project reads `docs/STYLE.md` and `docs/style/nutlight/` before a change.
  If either folder (or `src/nutlight/`) is missing, copy it in. A project's kit is its own copy: a newer
  skill's kit goes in only when the director asks, since it can change how finished videos look.

## Read when
- assets/kit/README.md (in a project, `src/nutlight/README.md`): the kit: a scene, rigs, the squirrels, props,
  structures, new drawings, contacts, both stages, camera and transitions.
- references/look.md: construction, light and value, palettes, depth, the cast, words in the world,
  STYLE.md for a Nutlight project, checks.
- references/motion.md: explaining by doing, acting, camera, transitions, checks.
- references/music.md: where the music comes from, choosing tracks, building and mixing a score from
  several, checks.
- references/16-bit.md: the style as 16-bit pixel art, for a video the director, its treatment or STYLE.md
  puts in 16-bit: what changes and why, each step, checks.
- assets/references/README.md (in a project, `docs/style/nutlight/README.md`): the author's own description
  of the look and the motion, and which kinds of scene each of the eight images guides. Read it before the
  style frames, and again whenever a scene's look is in doubt.
