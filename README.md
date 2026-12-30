# audara-studio

Make videos from code by directing an agent. Say what you want in a sentence or in pages, and bring a song,
a script or nothing at all: what you decide is followed exactly, and what you leave open the agent decides,
aiming for something worth watching. It builds the video in a live browser preview, takes your notes by time
("at 0:23 the title should land on the snare") and renders the MP4. Then tell it where the video goes, and it
makes what each place needs: a YouTube package, shorts for the feeds, the posts for Instagram, TikTok, X and
others, in more languages too.

audara-studio is a plugin for Claude Code and Codex with nine skills:

- **code-video**: music videos, lyric videos, motion graphics, explainers, title cards and loops, drawn
  with WebGL/GLSL, three.js and Canvas2D. Every frame is a function of time, so the preview matches the
  render and any moment has a link.
- **soundtrack**: turns a song or a script into audio and the timing the picture syncs to: beats, sections,
  word timings, narration and music (with ElevenLabs, asking before spending credits), effects and the mix,
  also for a video made elsewhere (filmed, or from AI video clips). It also makes timed subtitles, the
  narration translated into other languages with dubbed tracks in its own voice, and the words of a talk that
  has no script.
- **video-ideas**: for when you don't know yet what to make. It offers a few different ideas, helps you pick
  one and writes it up as a prompt or a script, without building anything until you ask.
- **devlog**: for when you build something you'll want a video about later (a game, a physics simulation, a
  fractal explorer, any prototype), about how it was made or about what it shows. As it builds, it keeps a
  development log (decisions, trade-offs, concepts, real bugs and their fixes) and keeps the moments worth
  showing runnable again at any size, so code-video can film them when the video starts: small
  while you review, and at the final size, 4K included, once you approve the render.
- **video-repo**: for when you want a project in git, finished or not started yet. It keeps what someone
  else needs to clone it and render the video again, leaves renders and files too big for GitHub out (and
  says which), keeps API keys and personal details out, and writes a README people can read. Nothing is
  pushed until you ask.
- **youtube-package**: for each finished video or editable Short. Three thumbnail options designed together with
  one publishing title, then the description (chapters for long videos), tags and timed subtitles, written into the project and
  checked against YouTube's limits. The art comes from the video itself, staged and finished for a thumbnail; one option
  borrows the layout of a video on the same subject that did unusually well. Each option is judged small, in a
  mock of YouTube's feed or at the Short's own shape, beside the title. Then it offers the package in 15 or 16 more languages (no credits),
  and, as a separate paid choice you approve once, dubbed audio tracks in the narration's own voice.
- **shorts**: for a short cut from a finished video. It finds the passage that stands on its own (or takes the
  one you name), recomposes it for 9:16 (an MP4 from elsewhere is reframed shot by shot), burns in captions
  for viewers who watch muted, one file per language, and leaves the original as it was.
- **social-package**: for posting a video or a short where you name: YouTube Shorts, Instagram, TikTok, X,
  Facebook, LinkedIn, Threads, Bluesky. Each gets its own words within that place's limits, a cover or the
  frame to use, caption files where it takes them, whether it needs an AI label, and the upload steps.
- **nutlight-style** brings [a cast of squirrels and a stage](skills/nutlight-style/assets/kit/README.md)
  to explainers. The squirrels act out ideas in luminous geometric worlds and music comes from your
  library. Ask for a video "in the Nutlight style", add "16-bit" for pixel art or ask for
  [the same drawings acting in a world with real depth](skills/nutlight-style/assets/examples/beacons.ts).
  The style applies only when you name it. [Try the examples](skills/nutlight-style/assets/examples/README.md).

## Install

You need [bun](https://bun.sh), Google Chrome and ffmpeg; [uv](https://docs.astral.sh/uv/) for the
soundtrack and the quality report.

- **Claude Code:** `/plugin marketplace add oprogramadorreal/audara-studio`, then
  `/plugin install audara-studio@audara-studio`.
- **Codex:** `codex plugin marketplace add oprogramadorreal/audara-studio`, then
  `codex plugin add audara-studio@audara-studio`.
- **Either, skills only:** `npx skills add oprogramadorreal/audara-studio`.

## Your first video

Open an empty folder and ask:

> make a 20-second video showing why the sky is blue, with music and sound effects

The agent shows a short plan, gives you a preview link and builds while you watch; redirect it whenever you
like. It ends with the video in the preview and offers to render. Give notes by time, and once you've watched
the version you want, say "approved" or "render it" for the MP4, which comes with a contact sheet, a poster
frame and a quality report (or say "render it without waiting for my review" in your first message to get it in
one go). The project's own README has the two commands to watch and render it yourself.

The agent checks its own work. For independent critics as well, add "run your critics on it" to a request:
fresh agents review the video, on a longer one a second round checks the fixes, and the render gets a review
first. It takes longer.

Bring a song and it cuts the picture to it:

> make a lyric video for the chorus of song.mp3, the lyrics are in lyrics.txt

Or leave it all open and name only a form or a style; what defines it is kept (a reel's chapters, a
psychedelic piece's colour):

> make a dynamic 15-second motion graphics video that shows what an incredible motion designer you are,
> like it's your showreel for a résumé. go all out

> make a dynamic 20-second motion graphics video that shows what an incredible motion designer you are,
> psychedelic and hypnotic. make it feel like a showreel piece. go all out.

Other ways in:

- **Not sure yet:** "give me some ideas for a short video for my bakery". You get a few directions and, once
  you pick one, a prompt; say "make it" to build it here, or paste it into another session.
- **Your script:** "make the video for script.txt, keep every word". The words stay as written; the agent
  makes the voice, music and picture, and says so when something in the script won't work.
- **Your direction:** a paragraph of it, or notes over days ("slower intro", "less blue in the chorus",
  "no 3D camera moves"). A note changes only what it names (the agent measures which moments changed), and
  your decisions are kept in the project, so they hold in later sessions.
- **Your product:** "a 15-second teaser for our app, the screens are in screens/". It shows your real
  screens as they are and asks for any the story needs that you didn't give, rather than drawing a
  lookalike. Ask for a concept or a mockup and it makes one, marked as a concept.
- **Photoreal 3D:** "a 15-second photoreal shot of a stone lantern at dusk, opening on a macro of its flame".
  It is lit like a photograph (a physical sky, sunlight and haze, a real lens), for places and things rather
  than people. Bring reference images to match (or ask for generated ones) and give it time: it compares
  its renders with them and iterates, and renders slower than a graphic piece.
- **A house style:** "a 40-second explainer in the Nutlight style about how a hash table finds a key, music
  from my tracks in music/". Squirrels act the idea out in a luminous, geometric world, with the same characters'
  design in every video; scenes flow into each other, and the score is cut from your own library (or generated,
  if you say yes to its cost). The style applies only when you name it, and anything you ask for differently
  wins over it.
- **A devlog:** "build a 3D Breakout for the browser, no engine; later I'll make a video about how it was made".
  The game gets built and shown to you, with a log of how it went and each stage worth showing kept runnable;
  when you ask for the video, code-video films those stages from that log, small while you review
  and at the final size once you approve the render.
- **Another format:** "also a vertical one for Reels". The same video is recomposed for that frame, not
  cropped, and a later fix lands in both.
- **A short:** "now I want to create a short from this video to post on Instagram and YouTube Shorts". You get
  the short (captions burned in), the posts for both places and what to do in each app; ask for it in Spanish
  too and the captions are translated, at no cost.
- **Publishing:** "make three YouTube thumbnails for this video, with the title, description and tags". You
  get them in `videos/<video>/youtube/`, with the one the agent would pick and why. A title or text you've
  decided is used as you wrote it; one you offer as a start may be improved, and the agent says what changed.
- **YouTube Shorts packages.** "Package both finished Shorts for YouTube and prepare their posts." Each Short
  with its own `video.json` and `timeline.ts` gets its own `youtube/title.txt`, three native-size PNGs,
  short description and tags. Approved work stays. The post uses the same title and recommended cover.
  Ask for just a post or just the thumbnails to get only those.
- **[Yellow Pixel](skills/youtube-package/assets/yellow-pixel/example.png)** is optional. "Make Yellow Pixel
  thumbnails for 'Você viu?' and 'E agora?'" gives you one PNG per phrase, just yellow pixel letters on
  black. "Change the second to 'Já?'" updates that one. Ask for the full package too if you want it.
- **More languages:** after a package, a short or a post, say which of the offered languages you want, and
  whether with dubbed audio. Each language's translation, subtitles and dub go in
  `videos/<video>/languages/<code>/`, its YouTube title, description and thumbnails with words in `videos/<video>/youtube/<code>/`.
  A dub is performed for the picture: the agent adapts wording and delivery to each language, checks them against
  the frames and fixes what doesn't play before you get it. How it sounds is still yours to judge.

To force the skill (for example when other video skills are installed), use `/audara-studio:code-video` in
Claude Code or `$audara-studio:code-video` in Codex.

An [ElevenLabs](https://elevenlabs.io) key in `ELEVENLABS_API_KEY` adds generated voice and music; an
[OpenAI](https://platform.openai.com) key in `OPENAI_API_KEY` adds generated images (Codex can also use its
own). The agent says what it will make and what it costs and waits for your yes, or spends within a budget
you give it. Without keys everything else works: music and effects synthesized in code, a local stand-in
voice, pictures drawn in code.

## More

- Tested prompts to copy or adapt, with what each took: [docs/prompts.md](docs/prompts.md)
- How it's designed and why: [docs/design.md](docs/design.md); how it got there: [docs/history.md](docs/history.md)
- Evals: [evals/README.md](evals/README.md)
- Credits and licenses: [NOTICE](NOTICE), [LICENSE](LICENSE) (MIT; the fonts keep their own licenses)
