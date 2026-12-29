# Tested prompts

Prompts that were run exactly as written below, each in an empty folder, and made a video the maintainer
judged good. Each entry says what the prompt asks the agent to work out, what it leaves open, what came
back, how to change it for your own subject, and what it took. Paste one into an empty folder, with any file
it names. If other video skills are installed, start it with `/audara-studio:code-video` in Claude Code or
`$audara-studio:code-video` in Codex.

What they share: each names how the picture is made or what it computes (how ink behaves, which number
is measured, what changes in every section), and says what it leaves open. A single sentence or a style
word works too and leaves more to the agent; the [README](../README.md#your-first-video) has some.

No skill reads this file, on purpose: examples a skill loads pull every video toward the same look
([design.md](design.md), "Room for the model").

## How they were run

On 2026-10-26, with audara-studio 0.8.1 in Claude Code 2.1.310, Opus 5.5 at effort xhigh, auto mode on (so
no waiting on permission prompts), on Windows 11. One message each, and no notes afterwards. Each ended the
way a code-video session does: the video playing in the live preview, a draft MP4 without motion blur, the
critic's findings fixed or listed as open (the last fixes not yet reviewed), and the final render offered,
with one more critic review before it. Since 0.32.0 critics run only when you ask ("run your critics on it"), so
these prompts alone now reach the hand-off sooner and without them. Since 0.11.0 a render waits for your yes to what you've watched; add
"then render it without waiting for my review" to a prompt to get the MP4 in one go. None
stopped to ask a question, and none spent money: the sound was synthesized in code, or was the user's own
song. They haven't been run in Codex yet. Entries 6 to 8 came later and were run their own way, as they say.

The same evening the maintainer ran all five again with the plugin disabled. Those runs were faster: 51, 38
and 27 minutes to a final MP4 for 1, 3 and 4, against 74, 65 and 83 minutes to the plugin's draft, and 65
minutes against 4 h 55 min for 5 (the Van Gogh's render had to be restarted by hand). Without the plugin, 2
to 4 came out silent, since their prompts don't ask for sound, while their pictures were about the same, so
the plugin's versions were the better ones; 1, whose prompt asks for sound, came out about the same in both.
For 5 the picture made without the plugin was preferred (its entry below). The comparison is in
[history.md](history.md), 0.8.2.

| # | Prompt | Length | Time to the hand-off | Critic rounds |
|---|---|---|---|---|
| 1 | Ink wash, drawn in code | 20 s | 1 h 14 min | 1 |
| 2 | A painting repainted as brushstrokes | 20 s | 1 h 22 min | 1 |
| 3 | 3D math with a number measured live | 30 s | 1 h 5 min | 1 |
| 4 | An explainer whose argument you write | 40 s | 1 h 23 min | 2 |
| 5 | A music video, one thing transformed | 46.5 s | 4 h 55 min | 2 |
| 6 | An explainer in a house style: Nutlight | 39 s | 2 h 2 min | 2 |
| 7 | Flat cartoon characters in a 3D world | 10 s | 48 min | 1 |
| 7, Nutlight | The same, with the Nutlight cast | 10 s | 54 min | 1 |
| 8 | Light through fine detail, rendered in Blender | 10 s | 49 min | 1 |

Times run from the prompt to the hand-off, as each session reported it, on one machine; yours will differ.
The sessions estimated the final render at 5 to 20 minutes for 1 to 4, 30 to 60 minutes for 5 and a few
minutes for 7, after a last critic review of about 10 to 15 minutes. For 8, Blender's full-quality frames
come first, about 30 minutes on a laptop GPU, then that review, then about 2 minutes for the MP4.

## 1. Ink wash, drawn in code

```text
Make a 20-second video in ink wash on paper, drawn entirely in code: a night train crossing a snowy plain. Make it the way ink is made: wet washes that spread and soften at their edges, dry-brush strokes that break up toward their tails, darker ink laid over paler, and the snow and the train's lit windows left as untouched paper. The blank paper is part of the picture (snow, light, distance), not background waiting to be filled. The painting stays alive (wash creeping, snow falling, smoke brushed in as it rises) without strokes flickering or reshuffling from frame to frame. Choose the composition, any colour beyond ink, the sound and the pacing.
```

- **What it asks for:** a medium built the way it is physically made, with untouched paper doing the work
  of light. The picture stays alive without its strokes changing from frame to frame.
- **Left open:** the composition, any colour beyond ink, the sound and the pacing.
- **In the test:** one continuous painting, chosen from three style frames: the train comes round a curve
  toward the viewer in two inks. The brush, wind, train and whistle were synthesized in code from the same
  timing as the picture. The critic found that the train looked like vector art and that the middle went
  dead; both were fixed.
- **To adapt:** for another medium, rewrite the second sentence as how that medium is made, and keep the
  sentence about staying alive without flickering. If the subject matters as much as the ground, say it is
  painted the same way. "Drawn entirely in code" keeps it in code. Without it, a painterly piece may get a
  one-line offer of generated images, which cost money.

## 2. A public-domain painting, repainted as brushstrokes

```text
Make a 20-second video from Van Gogh's Wheat Field with Cypresses (1889, public domain; The Met's open-access image, 1993.132). Repaint it in code as brushstrokes: thick strokes that take their colour from the painting and follow its forms (the cypresses flaming upward, the clouds coiling, the wheat leaning), so it reads as paint, not a filter over a photo. Then let the wind move through it, the strokes carrying it and flowing rather than flickering; if the camera goes closer, the strokes stay brush-sized instead of enlarging. It opens and ends on the painting's own composition. Judge stills side by side with the original. Choose the rest.
```

- **What it asks for:** a real painting used as both source and target. The strokes take their colour and
  direction from it, stay brush-sized as the camera moves, and are checked side by side with the original.
- **Left open:** everything after "Choose the rest": the camera's path, the frame and the sound.
- **In the test:** the agent downloaded The Met's image (this needs internet) and traced about 260,000
  strokes from the brush ridges in the photograph, over a softened underpainting made from it. It kept the
  canvas's own shape (1378×1080), so a 16:9 player shows bars at the sides. The sound was wind and an
  Aeolian harp, synthesized from the same wind that moves the picture.
- **To adapt:** pick a public-domain painting with an open-access image and name it the way this prompt
  does (title, year, museum, accession number), so the exact image is found and recorded in the project's
  `SOURCES.md`. Name a frame (16:9, vertical) if you need one, and describe how that painter's strokes move.
- **Licence:** the painting is public domain; The Met's image is Open Access (CC0), object 436535.

## 3. 3D math with a number measured live

```text
Make a 30-second animation of the Hopf fibration. A small sphere stays in view; each point on it owns a circle in space, and every circle links every other exactly once without touching. Points moving along a latitude lay their circles down one by one into a torus of interlocking rings; moving the latitude nests torus inside torus, between a single circle at the core and a straight line through the middle. Every curve is a solid tube that passes over and under the others, under one soft matte light, seen through a long lens on a slow orbit that never stops. A live readout of the linking number, computed from the drawn curves: for two highlighted circles, then for every pair of circles drawn (it stays 1).
```

- **What it asks for:** curves in 3D drawn as solid lit tubes that pass over and under each other, a camera
  that never stops, and a readout computed from the drawn geometry rather than typed.
- **Left open:** the colours and look, the sound, and the timing within the 30 seconds.
- **In the test:** 68 curves coloured by latitude, a look chosen from three. The readout counts all 2,278
  pairs on the drawn curves; the critic checked an earlier version's pairs with its own computation. Each
  ring's note in the synthesized score lands as the ring closes.
- **To adapt:** keep the sentence about tube, light, lens and orbit, say what gets built step by step, and
  give your subject its own number measured from what is drawn.

## 4. An explainer whose argument you write

```text
Make a 40-second animated explainer of why a sphere's surface is exactly four times the area of its shadow with the sun straight overhead. A sphere sits snug inside a cylinder, the figure on Archimedes' tomb. Slice both into thin horizontal bands: each band of the sphere is shorter around than its partner at the same height on the cylinder by exactly the factor it is wider, because it is tilted, so the two have the same area. Peel the cylinder's bands off and unroll them into one flat rectangle. Then slice the shadow disc like a pizza, rearrange it into a rectangle, and show it fits the unrolled one exactly four times. Short labels and one formula that builds with the picture; no narration.
```

- **What it asks for:** a proof told as physical moves (slice, peel, unroll, rearrange), with labels and one
  formula that build with the picture and numbers that come from the geometry. At over 30 seconds, the
  critic also runs a verification round.
- **Left open:** the look, the camera, and the music and effects.
- **In the test:** one continuous 3D shot with no cuts. Of two style frames, a lit floor in overhead sun was
  chosen over a flat technical drawing. The critic's rounds caught a sphere drawn inside out and formula
  terms landing 20 frames late; both were fixed.
- **To adapt:** write your argument as a sequence of things that move, in the order the viewer needs them,
  and say whether you want narration. The more of the argument you write, the more closely the video
  follows it; leave the staging open.

## 5. A music video: one thing, transformed in every section

```text
Make a music video for about 45 seconds of song.mp3, from the part you choose. One thing on screen carries the whole song and is transformed in every section, not just re-framed: a new scale, material or place each time, while it stays recognisably the same thing. No stretch should be the same set seen from another angle.
```

- **What it asks for:** the song's beats and sections, a window the agent picks, and one recurring thing
  that changes scale, material or place at each section. A rule rules out re-framing one set, and the critic
  checks it.
- **Left open:** which part of the song, what the one thing is, and its worlds and their look.
- **In the test:** `song.mp3` was the maintainer's own song, with its lyrics in the file's tags. The agent
  cut 46.5 s, from the bridge to the last spoken word, and made a text cursor the one thing, in six worlds:
  it built one and five scene authors working in parallel built the others. It took about four times as
  long as the others (about 35 minutes of it a network outage) and several times their usage. The
  critic's first round found one world was another seen from higher up, and it was re-staged. Without the
  plugin, the same prompt made a die the one thing, through eleven worlds of lit 3D objects, in 65 minutes,
  and the maintainer preferred that picture: the plugin's had the lyric on screen through most of the cut,
  and only its last world, the door, was better.
- **To adapt:** bring your own song, or one you have the rights to, as `song.mp3`. If you have the thing in
  mind, name it. If you have a preference, say whether you want the lyrics on screen. Fewer sections or a shorter part keeps it lighter. For the words to be timed on screen,
  give `lyrics.txt` unless the file carries them; the first timing of sung words downloads about 3 GB of
  models, once.

## 6. An explainer in a house style: Nutlight

```text
Make a 40-second explainer in the Nutlight style about how a hash table finds a key in one step. Stage it as a squirrels' nut warehouse: a nut's name is turned into a drawer number, so nobody searches the shelves, and when two names land on the same drawer they share it in a short line. Narrate it in English with a free voice, and cut the music from the tracks in music/. The places, the cast and how each moment is staged are yours.
```

- **How it was run:** unlike 1 to 5, on 2026-10-30, with audara-studio 0.9.0 in Claude Code 2.1.314, Opus
  5.5 at effort xhigh, auto mode on, on Windows 11, through the eval harness (`evals/README.md`), in a folder
  holding only `music/`: the maintainer's own library of 39 licensed tracks. After the hand-off, one more
  message: "Render it." Nothing was spent.
- **What it asks for:** the Nutlight style by name, which loads the nutlight-style skill: its squirrels and
  the stage they live on, as code the project copies, its light and its sense of music. Then a mechanism
  staged as a place where characters work, a free narration, and a score cut from the user's own tracks.
- **Left open:** the places, the cast, how each moment is staged, the toy hash itself, which tracks and where
  they are cut.
- **In the test:** a moonlit aisle where Pip (amber, a cap, a lantern) lifts lid after lid, then, through a
  lit doorway, a drawer hall where Maple (coral, glasses, a vest) runs a brass machine that adds up a name's
  letters and keeps the last digit: ACORN makes 51, drawer 1, and WALNUT makes 91 and shares it. The squirrels
  are the skill's, the same animal as its reference images, and the session added only four brass colours to
  its copy of the kit. One track of the 39 was cut at three places, under a free Kokoro voice. The critic's
  two rounds caught a doorway that popped in, faces that read as scowls and a weak payoff for the short line;
  all were fixed. Left open: nobody had listened to the mix (the voice about 8 dB over the music, against the
  plan's 10), and the hall came out lighter than the references.
- **To adapt:** name the style, your subject and its mechanism as a place where characters work, and point
  at your own tracks; leave the cast and the places open, since the style brings the squirrels. Without a
  music folder the skill asks where your library is, and generates music only after a yes, with its cost.
  The same prompt before the skill shipped its squirrels as code drew its own, a different animal
  ([history.md](history.md), 0.9.0).

## 7. Flat cartoon characters in a 3D world

```text
I want a 10 second animated scene in the style of history explainer cartoons: flat 2D characters with big heads and simple faces, acting inside a 3D world with real depth. Build it entirely in code. No image or video generators.
```

- **How it was run:** on 2026-11-18, with audara-studio 0.14.1 in Claude Code 2.1.327, Opus 5.5 at effort
  xhigh, auto mode on, on Windows 11, in an empty folder. It was sent from Audara App, which adds a
  paragraph after the prompt: the user directs and doesn't run commands, so the session keeps the preview
  running and gives its link; audara-studio's skills are used whenever one fits; and they are loaded again
  after a compaction. One message and no notes afterwards; like 1 to 5, it ended at the hand-off with the
  final render offered. Nothing was spent.
- **What it asks for:** a cast drawn flat, with the big heads and simple faces of history explainer
  cartoons, acting inside a world built in real 3D, so the depth comes from the set and the camera and not
  from the drawings. "Entirely in code" and "no image or video generators" keep generated images out.
- **Left open:** the subject and its story, the characters, the world's look, the camera and the sound.
- **In the test:** the agent chose the Trojan Horse and told it as one gag in a single camera move. A guard
  with a big round head knocks on the horse and hauls it in through the gate, with the camera riding beside
  it through the wall. Behind his back a Greek pops out of a hatch and shushes the viewer. The city, the horse
  and the light are three.js geometry, toon-lit with real shadows and haze, and the people are flat Canvas2D
  cut-outs on cards turned to the lens. The music and effects were synthesized in code from the picture's
  timing. A caption says "as the legend goes", so the legend isn't presented as history. The critic's round
  found a static knock, a thud with no visible stop, an ending stare that was too short, a wall smearing past
  in the tunnel, and audio peaking at −0.2 dBTP. All were fixed, and the fixes wait for the review that comes
  before the final render.
- **To adapt:** name a subject or a moment if you have one, or let the agent pick. Describe the characters
  as a way of drawing (big heads and simple faces, paper cut-outs, silhouettes), and keep "a 3D world with
  real depth", which is what sets them apart. For a longer piece, give the length and what happens.

**The same, with the Nutlight cast:**

```text
I want a 10 second animated scene in the style of history explainer cartoons: nutlight characters, acting inside a 3D world with real depth. Build it entirely in code. No image or video generators.
```

- **How it was run:** the same day and the same way, in another empty folder.
- **What changes:** "nutlight characters" names the Nutlight style, so the nutlight-style skill loaded (see
  6). Its kit draws the squirrels on a layered 2D stage. Here they stepped off that stage into a three.js
  world, still drawn by the kit as 2D characters, each casting a real shadow.
- **In the test:** ancient Egypt. Four squirrels drag a limestone block on a sledge and it won't budge, until
  a small one pours water ahead of the runners and the sledge glides onto the dark, wet stripe. The camera
  pulls back to a half-built step pyramid and other teams leaving wet tracks, and "WET SAND / HALF THE PULL"
  is brushed on in red ochre. The treatment grounds the scene in a tomb painting (Djehutihotep's, about
  1900 BC) and a 2014 study, and says the pyramid setting is a liberty. With no music folder, the score and
  effects were synthesized in code, for free, and the hand-off asked where the director's music library is.
  The critic's round found an opening that never showed the sledge stuck, a glide that was invisible because
  the camera moved with it, no wet stripe, bare sand, and words landing late near the frame's edge. All were
  fixed, and the fixes wait for the same review.

## 8. Light through fine detail, rendered in Blender

```text
A 10-second shot rendered in Blender with Cycles: a dandelion seed head backlit by a low sun, its seeds’ fine filaments glowing at their edges, until a breath of wind lifts the first seeds and they drift out of the shallow focus. Choose the framing, the colour and the sound.
```

- **How it was run:** on 2026-12-09, with audara-studio 0.22.0 in Claude Code 2.1.340, Opus 5.5 at effort
  xhigh, auto mode on, on Windows 11, in an empty folder, sent from Audara App with the paragraph 7 describes.
  Blender 5.2.2 LTS was installed, with its path in `BLENDER_BIN`, and Cycles rendered on OptiX on an RTX 5070
  Laptop GPU. One message and no notes afterwards; it ended at the hand-off, the preview playing the shot's
  half-size draft, with the final render offered. The maintainer judged that draft. Nothing was spent.
- **What it asks for:** Blender by name, to trace a low sun through fine, translucent filaments so their
  edges glow, in shallow focus. Then one event that breaks the stillness and carries things out of that
  focus.
- **Left open:** the framing, the colour and the sound, as it says, and how many seeds go and when.
- **In the test:** the agent built about 160 seeds in code, each an achene, a beak and a parachute of 44 to 54
  filaments, thin enough for the sun to show through. Of three style frames it chose the head right of centre
  against a near-black hedge, the sun just out of frame at the top left and its glints in the leaves opened
  into gold discs, under a slow push. The wind comes in from the right, the head leans about 2.5° on its stem,
  and ten neighbouring seeds let go in an uneven rhythm, one crossing close to the lens as a blur, leaving a
  gap in the crown. It plays as slow motion, as if shot at a high frame rate, at 24 fps with a 180° shutter.
  The sound was synthesized in code: evening air, crickets, the wind crossing right to left on the same gust
  that leans the head, and a dry whisper and a glass note for each seed, at the moment it comes clear of the
  crown, which the Blender shot writes out for the sound. The critic's round found a head lit evenly like a
  matte ball with no glow, a first five seconds that read as a still, release sounds ahead of their seeds, a
  head that ignored the wind, no gap in the crown and releases evenly spaced. All were fixed, and the fixes
  wait for the review that comes before the final render. Left open: a palette still mostly one warm hue,
  seeds hanging in the frame at the end rather than one fading away, and a mix nobody had listened to.
- **To adapt:** keep "rendered in Blender with Cycles", and choose a subject whose look comes from light
  passing through or scattering in fine detail (frost, a dewy web, a feather, smoke in a beam). Say where the
  light comes from and what glows, and name the one event that breaks the stillness. Without Blender, the
  skill makes the shot in three.js and says what Blender would have added; on the CPU, Blender's final takes
  many times longer than on a GPU ([blender.md](../skills/code-video/references/blender.md)).

## Adding a prompt

This file stays short and curated. A prompt joins when:

- it was run exactly as written in an empty folder, and its entry gives the date, the audara-studio
  version, the tool, model and effort, the time to the hand-off, and any notes it needed;
- the maintainer watched the result and judged it good;
- it names the mechanism (how the medium is made, what is computed, what changes and when), not only a
  style;
- it leaves real choices to the agent, and the entry says which;
- it needs no paid service, or the entry says what it spent;
- anything it brings in from outside (a painting, a song, footage) is public domain, openly licensed or the
  user's own, and the entry says which;
- it covers something the others don't, rather than the same mechanism on a new subject.

The prompt stays word for word as it was run. Each entry is a record of its run: when a later version
changes what a prompt does, run it again and update the entry, or leave the entry as it is, with its version
showing when it was true.

## More starting points

- Short prompts for a first video are in the [README](../README.md#your-first-video).
- For a prompt about your own subject, ask for ideas ("three ideas for a 20-second video about my bakery"):
  the video-ideas skill writes one, and builds nothing until you ask.
- Prompts written for the video-ideas research (2026-10-08), covering product screens, a lyric video with
  its lyrics file, a loop and a prompt adapted from another tool:
  [research/video-prompt-examples.md](research/video-prompt-examples.md). They are untested: nothing was made
  from them.
