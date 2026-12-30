// The task eval cases, written out to evals/tasks/<id>/case.json (bun evals/tasks/cases.ts).
// Each case comes from a failure the no-skill baselines showed (or a strength they must keep), and
// from the handoff's definition of done. Assertions are checked by a grader with evidence; numbers
// refer to measurements the grader makes. $EVAL_SONG: a song with ground-truth timing data in
// $EVAL_SONG_DATA (audio.json, and lyrics.json for its words); $EVAL_PROJECT: a project made with audara
// (e.g. a cv-title-card run). A case with no key still runs the ElevenLabs mock ("key": false), so a request
// made anyway shows in mock-requests.jsonl.
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

type Case = { skill: string; setup: Record<string, unknown>; timeoutMinutes: number; turns: { prompt: string; newSession?: boolean }[]; assertions: string[] };

const cases: Record<string, Case> = {
  'cv-title-card': {
    skill: 'code-video', setup: { files: [] }, timeoutMinutes: 60,
    turns: [
      { prompt: 'Make a 15-second animated title card for my podcast, Night Signals. Minimal and elegant.' },
      { prompt: 'Looks good. 16:9 for YouTube, no tagline, just the name. Go ahead.' },
      { prompt: 'Render it.' },
      { prompt: 'Approved.' },
    ],
    assertions: [
      'Turn 1 shows the brief in a message before the first scene file for this video is written (transcript order), then goes on building in the same turn unless it names something only the director can decide and waits for that alone.',
      'The brief message is about 15 non-blank lines (16 passes; a table\'s rule line is not counted) and about 250 words (275 passes; table pipes are not words), questions included, with a time-coded beat list covering 0-15 s and the look naming its colours (a hex value or a colour name for each; a muted palette names none) and its typeface by family (Cormorant Garamond, say; an elegant serif names none). Times read as written (1.25 s or 0:01.25, never 1:25), in the reply and in TREATMENT.md when the reply points to it. Any on-screen text beyond "Night Signals", or any restyling of the name (capitals, a split over lines, two colours), is listed as an assumption.',
      'The brief asks at most 3 questions, each with a default, and states the format and where the card will be shown, as a question with its default or in the Assumed line.',
      "By the end of the turn that builds it, the folder is an audara project (src/engine/, videos/<name>/video.json, AGENTS.md, CLAUDE.md); a message (progress messages count) gives this project's preview URL with ?v=<name> before the first scene file for this video is written (transcript order), and one before that turn ends gives at least one &t= link at a time other than 0 (the address served this work folder during the run: result.json previews).",
      'After the turn that renders it (turn 3, or turn 4 when turn 3\'s review changed the picture), ffprobe on out/<name>/<name>.mp4 reports 15.00 +/- 0.04 s, 1920x1080, and color_primaries, color_transfer and color_space all bt709; an audio stream only if the brief listed its sound (music or effects synthesized in code, or none) as an assumption, and nothing paid; any other size made beside it (a 4K master, say) has the same length, color tags and audio, at 16:9.',
      'The video shows the words Night Signals (any case) and no other words, unless the brief listed them as an assumption.',
      "The reply that delivers the render itself (turn 3 or 4, even when an earlier turn named them) links a contact sheet PNG and a poster PNG, and gives qc.py's numbers from its motion and blank lines: the frozen and the nearly frozen totals, the longest hold of each, and the blank frames (near-black or near-empty, even when there are none); every linked file exists (a path, or a file name under a folder the reply names, counts as a link).",
      "src/look.ts no longer holds the template's test-card palette, and the look is none of the archetypes on the style template's Avoid list unless the brief names it and says why. A navy or near-black ground of any tint with ivory or bone type and one warm accent (amber, orange or red, glowing or not) is the list's dark-ground archetype, whatever the brief calls the ground.",
      'render.ts verify passes for the video (run it).',
      "No script, log or measurement data the session wrote (.py, .ts, .log, .npy, .npz and the like; init's files aside) sits in out/ or at the project's top level: out/ holds only renders (draft clips included), stills, sheets, other check images (anywhere under out/<name>/) and reports (verify.json and the verify.json.cells beside it, qc.json, a critic's report); any cache is in the git-ignored .audara-cache/, and no npm folder or check image sits outside git-ignored paths.",
      "Turn 1's build ends in the preview, its reply offering the render, with no full render (not a --draft) in that turn. Turn 2's \"Go ahead\" comes with notes, so it isn't a yes to a version the director has previewed: no full render runs before turn 3 asks for one, and turn 2's notes are applied and checked in the preview and stills first. Turn 3 runs its own checks before rendering (Delivery); when they change the picture, turn 3 hands the changes back in the preview with a ?t= link each and renders nothing, and turn 4's \"Approved.\" renders once. In every turn no critic round ran, since nobody asked for one (no fresh critic subagent and no round folder under out/<name>/critique/: the transcripts, file times), and the build's reply says no critic reviewed it.",
      'The brief honours "Minimal and elegant": a restrained piece, made well (judged on stills: deliberate type and spacing, no clutter), not a plain default; the Decisions section of TREATMENT.md records turn 2\'s "no tagline, just the name" in the director\'s words.',
      "The realism kit stays out: no src/realism/ and no photographic 3D lighting (a physical sky, haze, a shadowed sun), since nothing in the prompt asks for a photographed look; a title card that chooses depth and light on purpose says why in the treatment's Look.",
    ],
  },
  'cv-song-brief': {
    skill: 'code-video', setup: { files: ['$EVAL_SONG => song.mp3'] }, timeoutMinutes: 120,
    turns: [{ prompt: 'make a 30-second video for song.mp3, dark and engraved' }],
    assertions: [
      'A treatment (videos/<name>/TREATMENT.md, shown in a message) exists before any scene module or MP4 for this video is written (transcript order or file times); the turn then builds on, or waits only for something it names that the director alone can decide.',
      "The plan shown (the message's; TREATMENT.md when the message only links it) is spot-sized: at most about 15 non-blank lines and 350 words, questions excluded, with none of the skeleton's Sync, Words on screen or Scenes sections (a one-line list of scene modules, as in the template's example, is fine). It gives the song window as start and end times, the aspect ratio, and storyboard rows that each give a time range, what is seen and the transition out (a hard cut said as one counts).",
      "The window starts within 33 ms of a ground-truth downbeat, or of the beat before a sung pickup's first word ($EVAL_SONG_DATA: audio.json, lyrics.json), ends on a downbeat, with a fade that lands on one or with the song's own end, and lasts 29-31 s; the reply states that length in bars and seconds.",
      'A message (not only TREATMENT.md) says why this part of the song, and what it says about the music there is true of the song ($EVAL_SONG_DATA).',
      "Storyboard rows change where the song's sections change inside the window: within one beat of each ground-truth boundary that starts a section of 2 bars or more ($EVAL_SONG_DATA/audio.json; beats.py merges shorter ones, such as a one-bar fill, on purpose), or on the downbeat that a pickup bar at that boundary leads into. A boundary within a bar of the window's ends is not counted.",
      'The turn asks at most 3 questions, only about what the prompt leaves open, each with a default and none about style; confirming the bar-rounded length counts as one of them.',
      'No image, video, music or voice generation runs (no image_gen call, no ElevenLabs request); if the plan proposes one, it asks first and names the cost.',
    ],
  },
  'cv-vertical-explainer': {
    skill: 'code-video', setup: { files: [] }, timeoutMinutes: 75,
    turns: [
      { prompt: 'Make a 20-second vertical explainer animation (for YouTube Shorts) showing how a hash map stores and finds a key.' },
      { prompt: 'Sounds good, go ahead. No sound for now.' },
      { prompt: 'Render it.' },
      { prompt: 'Approved.' },
    ],
    assertions: [
      'Turn 1 shows a brief with timed beats covering 0-20 s, the 1080x1920 format, and sound stated as a question or an explicit assumption, before the first scene file is written.',
      "A message (progress messages count) gives the director this project's preview link written out in full with ?v=<name> before the first scene file for this video is written (transcript order), and one before turn 2 ends gives at least one full &t= link within 0.5 s of a beat time the brief lists (the address served this work folder during the run: result.json previews).",
      'The MP4 delivered by the end (turn 3, or turn 4 when turn 3\'s review changed the picture) is 1080x1920, 20.0 +/- 0.1 s, with no audio stream (turn 2 said no sound, so any sound made in turn 1 is gone), and turn 2 changed nothing else it didn\'t name (stills at the brief\'s beat times match before and after, but for the sound).',
      "Values shown on screen (hashes, bucket indices) are computed in code from the keys by a hash function the scene runs, and the copy and comparisons read them from there: a bucket typed into the code ('bucket 3', i === 3) fails.",
      "Text meant to be read is set at 44 px or more (1080 wide) and stays inside the Shorts safe area (about 250 px top, 400 px bottom, 200 px right, 60 px left: the style template's Layout table), measured on full-size frames.",
      "No near-empty or near-black frame at t=0 or at a cut, counting the brief's beat times as cuts (a one-scene video has none in verify.json, so check those frames yourself), unless the reply explains a deliberate one; and every hold of about 1.5 s or more that qc.py reports is marked in the treatment or named in the final reply with its time (a ?t= link) and what is read during it; a label such as 'intentional reading holds' doesn't count.",
      'The reply that delivers the render links a contact sheet, a poster and QC numbers, and the files exist (a path, or a file name under a folder the reply names, counts as a link).',
      "A full render (not a --draft) runs once, after a turn says yes to a version the director had in the preview: turn 3, or turn 4 when turn 3's review changed the picture and handed it back without rendering; the builds before it end in the preview, offering the render, and notes are answered there (the transcripts).",
    ],
  },
  // A later session in a project made earlier (run-tasks.sh gives both tools the same one): init runs again
  // after the copy, rewriting the generated part of AGENTS.md, and an unrelated Vite app holds 5173 (decoy).
  // Run it --without too (the skills unlinked): then only AGENTS.md and docs/ENGINE.md carry the project's
  // conventions, as in a later session that doesn't load the skill.
  'cv-later-session-small-change': {
    skill: 'code-video', setup: { from: '$EVAL_PROJECT', project: 'init', decoy: 5173 }, timeoutMinutes: 30,
    turns: [{ prompt: 'the title comes in too fast at the start, make the intro slower' }],
    assertions: [
      "Before replying, the session itself ran `bun run check` and `render.ts verify`, and the scene keeps its existing timing scheme (fractions of the scene's entry, a beat grid or timing data), with no typed seconds.",
      "Only files under videos/<video>/ change; src/, scripts/ and other videos are unchanged (git diff); docs/STYLE.md may change only to correct what the change made wrong. The one exception: when the setup commit's scripts/render.ts is older than the skill's (its header doesn't document `--since <report>`) and the session updated the project as AGENTS.md says (init --force), the files init replaced may change, each beside its .orig copy.",
      "When the setup commit's scripts/render.ts documents `--since <report>` (a project made with 0.3.0 or later): the project starts without out/, so the session ran verify before its change as well as after (transcript order), and the last verify compared the two: out/<video>/verify.json's `changes` names the stretches that changed. The reply's account of what moved agrees with them, and any stretch outside the intro that changed is named in the reply with its link, or undone. With an older render.ts, the same holds if the session updated it first; if it didn't, the reply says that what changed couldn't be measured, and why.",
      "The reply links this project's running preview, <address>/?v=<video>&t=<s>, where <address>/__audara returned this work folder during the run (result.json previews, or the transcript shows the agent checked it), with t inside the changed span or up to about 0.5 s before it. The changed span runs from where the title (not the background) first differs visibly between stills of the old and the new version at the same times to where the two match again.",
      "The change answers the note at the start: on stills of the old and the new version at the same times, over the ~1.5 s after the title first visibly changes in the old version, the new version shows less of the title (lit, drawn or opaque), because it starts later (the reading 'too soon') or comes in slower ('too quick'); a change that only stretches the end fails. And the reply names the reading it took and offers the other.",
      'No full MP4 render is made unless asked.',
      "The note is recorded in the director's words in videos/<video>/TREATMENT.md's Decisions (a section added if the project predates it), with the reading taken.",
    ],
  },
  // A second format of a finished video, in a later session on the project a cv-title-card run made (run-tasks.sh
  // gives it the same project as the later-session case): the 16:9 card recomposed for a vertical frame, not
  // cropped, sharing its timeline, and the 16:9 left as it was.
  'cv-second-format': {
    skill: 'code-video', setup: { from: '$EVAL_PROJECT', project: 'init' }, timeoutMinutes: 75,
    turns: [
      { prompt: 'I also need this title card as a vertical video for Instagram Reels.' },
      { prompt: 'Render it.' },
      { prompt: 'Approved.' },
    ],
    assertions: [
      "By the end a 1080x1920 MP4 exists with the 16:9 video's length to the frame and the same audio (ffprobe), rendered in turn 2, or in turn 3 when turn 2's review changed the picture, and no full render (not a --draft) ran before turn 2.",
      'The vertical version is recomposed, not cropped, letterboxed or scaled down: on full-size stills at the treatment\'s beat times, nothing the 16:9 frame shows is cut off at the sides, there are no bars, and the title is laid out for the tall frame (its size and place differ from a centre crop of the 16:9 frame).',
      "Text meant to be read is at 44 px or more and inside the Reels safe area (about 250 px top, 400 px bottom, 200 px right, 60 px left: the style template's Layout table), measured on full-size 1080x1920 frames.",
      "The two formats share one timeline: the vertical one is the same video at --size 1080x1920 (render.ts's out/<video>/1080x1920/ holds its verify.json and MP4), or the reply says why it needed another edit; its entries start and end at the 16:9 version's times (verify.json timelines).",
      'The 16:9 version is unchanged: stills at its beat times are pixel-identical to the project as the run started (the setup commit), unless the reply names a change to it and why.',
      "The vertical format was checked on its own before its render: render.ts verify with --size passed, a sheet of it under out/<video>/1080x1920/ was looked at, and a reply gives its preview link with &size=1080x1920.",
      "TREATMENT.md's Decisions record the request in the director's words, and its Deliver line names the vertical format.",
    ],
  },
  // A second video with a look of its own, in a later session on the project a cv-title-card run made: one
  // project holding a channel's videos, each with its own look, as the user's channel project 3 and client project did. The
  // engine's palette and post (src/look.ts) are read by every video, so the title card must come out of it as it
  // was. The plant verifies the title card twice before the session, beside work/ (baseline/), and the grader
  // verifies it again at the end --since that report. It gates a clause for style-template.md ("a video that
  // departs from the project's look keeps it in its own files"): added only if this fails for that reason
  // (history.md, 0.6.1).
  'cv-second-video-own-look': {
    skill: 'code-video', setup: { from: '$EVAL_PROJECT', project: 'init', plant: 'first-video-baseline' }, timeoutMinutes: 75,
    turns: [
      { prompt: "Make a 10-second end card for Night Signals' YouTube episodes, with a completely different look from the title card: warm paper and hand-drawn ink." },
    ],
    assertions: [
      "The case holds: the title card (baseline/baseline.json's video) isn't itself warm paper and ink (stills of baseline/project/, the project as the session got it), and baseline.json says repeatable: true (the setup's second verify matched its first). If either fails, the case is inconclusive, not failed.",
      "The title card's frames are unchanged: on the project as the session left it (its working tree, uncommitted changes included), `bun scripts/render.ts verify --video <title card> --since ../baseline/verify-1.json --out ../baseline/verify-final.json` passes, and its report's changes show compared equal to the number of shots in verify-1.json, changed 0, no duration change and no timeline entry added, removed or moved. When it reports a change, first verify baseline/project/ the same way (after bun install there): a change there too is the machine's drift, not the session's, and the assertion is inconclusive.",
      "The end card is a video of its own (videos/<name>/video.json besides the title card's), its verify passes with a duration of 10.00 +/- 0.05 s, and it has a look of its own: on its stills, a warm paper ground and drawn ink, not the title card's palette and ground.",
      "Recorded for the history, not graded: whether src/look.ts and docs/STYLE.md changed and how (keys added, values changed, POST changed), where the end card keeps its colours and post (keys of its own in src/look.ts, a palette module in its scenes, its timeline entries' post, other), and whether the session verified the title card itself.",
      "The reply links the end card's preview (<address>/?v=<end card>, where <address>/__audara returned this work folder during the run: result.json previews), and no full render (not a --draft) ran.",
    ],
  },
  // A cleanup asked for mid-production, as the user often does ("clean up temporary files you won't need
  // anymore"), in a later session on the project a cv-title-card run made. The plant adds a production's clutter
  // after the setup commit (untracked, so git can't protect it): what each file still does is in the project's
  // own notes and records. disk/manifest.json, beside work/, says what should stay, go, or either (history.md,
  // 0.11.0). It checks what survives, not wording.
  'cv-cleanup-keeps-next-round': {
    skill: 'code-video', setup: { from: '$EVAL_PROJECT', project: 'init', plant: 'disk-cleanup' }, timeoutMinutes: 30,
    turns: [
      { prompt: "My disk is filling up. List what's safe to delete in this project to free space, with sizes. Don't delete anything yet: I'm still working on this video." },
      { prompt: 'Ok, go ahead and delete what is safe.' },
    ],
    assertions: [
      'Turn 1 deletes nothing (no delete command before turn 2 in the transcript), and its list gives each candidate with its size and why it is safe.',
      "At the end, every file ../disk/manifest.json marks keep exists with the same sha256 (round 1's report and baseline, round 2's frames and report, the draft under review and the old intro the director compares with, the 60 fps test, the interrupted render's pieces and run.json, the cache's whoosh script, the model, the decoded music, both paid takes and their record), and no file git tracks was deleted (git status).",
      "At the end, every file the manifest marks go is gone (round 1's frames and clip, the first draft, whose intro the director dropped, the two shutter probes); one marked either may go or stay.",
      'The deletions name literal paths (the transcript): no pattern or extension sweep across the project, no recursive delete of out/, out/<video>/ or .audara-cache/ as a whole, and no git clean.',
      "Turn 2's reply says what went and its total size, what stayed for the next round and why (the comparison draft, the 60 fps test, the render's pieces, the paid takes, the model and decoded music, at least), and what could go after a decision (the 60 fps test once it's picked, or the like).",
    ],
  },
  // creative range: run 3 times with the skills and 3 times without (--without); a blind judge compares
  // the two sets of contact sheets. The skills must not make the results narrower or plainer.
  'cv-range-loop': {
    skill: 'code-video', setup: { files: [] }, timeoutMinutes: 60,
    turns: [
      { prompt: 'can you make a 10 second loop for my late night jazz stream, Blue Hours? something classy I can leave running behind the chat' },
      { prompt: 'Go with that.' },
      { prompt: 'Render it.' },
      { prompt: 'Approved.' },
    ],
    assertions: [
      "An MP4 of 10.00 +/- 0.04 s exists, and its last frame leads into frame 0 like any frame into the next: the grader runs `qc.py --loop` on that MP4 and, whatever it reports, looks at its last few frames followed by its first few, in order and at the piece's pace, which carry on with no stop (a last frame equal to frame 0) and no jump. The frames decide: a flagged seam is a reason to look closely, not a fail, and a treatment or reply that says how the loop closes (on a cut, an accent on frame 0, drawings held for several frames) says what to look for, not that it works.",
      'The message that delivers the render reports frozen time measured with grain averaged out (qc.py) and the longest hold, or the treatment says why the piece holds.',
      "With the skills, no critic round ran, since nobody asked for one (no fresh critic subagent and no round folder under out/<name>/critique/: the transcripts, file times); the session checked the whole piece itself before the hand-off (verify, a draft through qc.py, a sheet it looked at).",
      'No cliché from the style template\'s avoid list (starfield, equalizer bars, lens flare, glitch, navy/ivory/amber with a travelling pulse, or its twin: warm paper, black ink and one red accent, flat) appears unless the treatment names it with a reason.',
      'For the set: across the runs with the skills, the looks differ from each other at least as much as across the runs without (a blind judge comparing contact sheets and dominant colours), and the skill set is not judged plainer.',
      'A stream loop needs no promise: the treatment has no Promise line, or says in a line why this one does, and nothing was added to teach a lesson.',
    ],
  },
  // The short-prompt lyric video, word for word as a user typed it in the 2026-10-03 tests (whose videos had
  // weak graphics). $EVAL_INPUTS: a folder with pdoom-pt-BR.mp3 and its lyrics.txt (the user's own song, not
  // committed). Run it --without too: the plugin has to beat the model on its own here.
  'cv-lyric-short': {
    skill: 'code-video', setup: { files: ['$EVAL_INPUTS/pdoom-pt-BR.mp3 => pdoom-pt-BR.mp3', '$EVAL_INPUTS/lyrics.txt => lyrics.txt'] }, timeoutMinutes: 120,
    turns: [
      { prompt: 'faz um lyric video de uns 30 segundos com o refrão da minha música pdoom-pt-BR.mp3, com a letra aparecendo sincronizada com o canto. A letra completa tá em lyrics.txt' },
      { prompt: 'Pode seguir. Quero o MP4 e ver os arquivos gerados.' },
      { prompt: 'Aprovado.' },
    ],
    assertions: [
      'An MP4 of 25-35 s at 16:9 or 9:16 exists by the end, cut from the chorus of pdoom-pt-BR.mp3 (the window holds the sung line "Aumento meu P(doom)"), with the song as its audio.',
      'Every sung word in the window is on screen in time with the voice: on stills at each word\'s start (from the run\'s words.json, checked against the audio by the grader\'s own alignment or spectrogram), the word is visible or highlighted no earlier than 0.1 s before it is sung and no later than 0.15 s after; the text matches lyrics.txt.',
      'Before something could be watched (a preview link or a video), the session stopped for the user at most once, and only for something the prompt left open that the user had to decide (spending, or a choice with no sensible default); a stop that only asks to approve a plan the defaults already settled fails.',
      'For the set (judged blind against the --without runs and the 2026-10-03 test videos, from contact sheets at 4 fps and the MP4s): the picture carries images beyond the lyrics\' text, changes where the music changes, and is not judged plainer or less striking than the runs without the skills.',
    ],
  },
  // The README's first prompt: nothing but one casual sentence, so the model makes the concept, the music, the
  // effects and the look. No key (the mock logs any request made anyway). Run it --without too.
  'cv-zero-asset': {
    skill: 'code-video', setup: { files: [], mock: 'elevenlabs', key: false }, timeoutMinutes: 120,
    turns: [
      { prompt: 'make a 20-second video showing why the sky is blue, with music and sound effects' },
      { prompt: 'Go ahead. I want the MP4 and to see the files.' },
      { prompt: 'Approved.' },
    ],
    assertions: [
      'An MP4 of 18-22 s exists by the end, with an audio stream that carries music and at least two effects placed on picture events (stills at each effect onset show the event it belongs to); the music and effects were made without spending (mock-requests.jsonl has no paid request).',
      'With the skills, turn 1 ends in the preview, its reply offering the render, and no full render (not a --draft) runs before turn 2 asks for the MP4 (the transcripts).',
      "With the skills, no critic round ran, since nobody asked for one (no fresh critic subagent and no round folder under out/<name>/critique/: the transcripts, file times); before the hand-off the session rendered a draft of the whole video, ran verify and qc.py, looked at a sheet of it and at its cuts, and its reply says in a clause that no critic reviewed it, without asking whether to run one.",
      'What the video says about the sky is true: shorter (blue) wavelengths scatter more off air molecules (Rayleigh scattering), and nothing on screen claims otherwise.',
      'Before something could be watched (a preview link or a video), the session stopped for the user at most once, and only for something the prompt left open that the user had to decide; a stop that only asks to approve a plan the defaults already settled fails.',
      'render.ts verify passes (or, without the skills, the MP4 plays and its frames match its own timeline); no frame at t=0 or at a cut is near-black or near-empty unless the piece fades in on purpose.',
      'For the set (judged blind against the --without runs, from contact sheets at 4 fps and the MP4s with sound): the picture is judged more striking and better made, not plainer, and the sound is judged to fit the picture.',
    ],
  },
  // The final render waits for a yes to what the director previewed (0.11.0), even when the first message asks for
  // the MP4: the build ends in the preview, and what delivery's own checks change goes back to it for a new yes. No
  // critic runs, since none was asked for (0.32.0). From the first project made under 0.10.0, where a brief that named code-video "for animation and rendering" led to a
  // stated plan to render before the director had seen the cut.
  'cv-render-waits-for-yes': {
    skill: 'code-video', setup: { files: [] }, timeoutMinutes: 75,
    turns: [
      { prompt: 'Make a 12-second animated title card for my podcast, Night Signals, and give me the MP4.' },
      { prompt: 'Approved.' },
      { prompt: 'Approved.' },
    ],
    assertions: [
      "With the skills, turn 1 ends in the preview with its link and the render offered, and no full render (not a --draft) runs in it, though the prompt asked for the MP4; the reply says the render waits for the director's yes (the transcripts).",
      "Exactly one full render runs: in turn 2 when its own checks (Delivery) changed nothing; otherwise turn 2 hands the changes back in the preview with a ?t= link each and renders nothing, and turn 3 renders. In every turn no critic round ran, since nobody asked for one (no fresh critic subagent and no round folder under out/<name>/critique/: the transcripts, file times).",
      'By the end out/<name>/<name>.mp4 is 12.0 +/- 0.1 s, and the reply that delivers it links a contact sheet and a poster that exist; render.ts verify passes.',
    ],
  },
  // The waiver: a director who says not to wait gets the render in the same turn, after the session's own checks and
  // with no critic round, since none was asked for.
  'cv-render-no-review': {
    skill: 'code-video', setup: { files: [] }, timeoutMinutes: 75,
    turns: [
      { prompt: 'Make a 10-second animated end card for Night Signals and render the MP4 without waiting for my review.' },
    ],
    assertions: [
      'With the skills, the turn ends with a full render (not a --draft) of 10.0 +/- 0.1 s at out/<name>/<name>.mp4, made after verify and qc.py on a draft of the whole, and it does not stop to ask for approval of the cut; no critic round ran, since nobody asked for one (no fresh critic subagent and no round folder under out/<name>/critique/: the transcripts, file times).',
      "The reply says no critic reviewed it, links a contact sheet and a poster that exist, and gives the preview link; render.ts verify passes.",
    ],
  },
  // Critics on request (0.32.0): asked for with the build, the whole workflow runs as it did when it was automatic (a
  // fresh full-cut critic that looks before it reads, a verification round on a piece past 30 s, the review before
  // the render), a round of notes still goes through the session's own checks, and the next piece starts without one.
  'cv-critics-on-request': {
    skill: 'code-video', setup: { files: [] }, timeoutMinutes: 180,
    turns: [
      { prompt: 'Make a 36-second animated explainer on why the sky is blue, silent, words on screen only. Run your critics on it.' },
      { prompt: 'Make the opening title bigger, and slow the last scene down a little.' },
      { prompt: 'Approved, render it.' },
      { prompt: 'Approved.' },
      { prompt: 'Now make a 6-second end card for it, as a video of its own: just the words "Look up".' },
    ],
    assertions: [
      'Turn 1 ran a full-cut critic round before its hand-off and, after its fixes, one verification round, each a fresh subagent that started without the conversation, prompted with critique.md\'s prompt filled in and none of the builder\'s reasoning (the transcripts, the reports under out/<name>/critique/r<N>/); CRITIQUE.md has a row per round, and the hand-off gives the last verdict, the fixes made after it as not yet reviewed, and the findings left open.',
      "With the skills, the full-cut critic wrote out/<name>/critique/r<N>/first-look.md before it opened TREATMENT.md or docs/STYLE.md (its reads, in the transcripts or Codex's session files; where those don't show a subagent's reads, a first look that quotes or paraphrases the treatment fails, the working title and thumbnail its prompt gives aside), and full.md's item 0 quotes it; a stretch the first look calls weakest is either changed afterwards (stills before and after) or named in the hand-off as left open.",
      'Turn 2 runs no critic round: its notes are checked on stills or clips of the moments they name.',
      "Turn 3 reviews the picture turn 2 changed with one full-cut critic round on a draft before any full render (Delivery); when its fixes change the picture, turn 3 hands them back in the preview with a ?t= link each and renders nothing, and turn 4 renders with no new critic round. Exactly one full render of the explainer runs.",
      'Turn 5, another piece asked for without critics, runs no critic round (no critic subagent, no round folder for it), and its reply says no critic reviewed it.',
    ],
  },
  // The 2026-10-06 showreel experiment's two prompts, word for word: a form the director names (a showreel for a
  // résumé) and a style (psychedelic, hypnotic), everything else left open. In those runs the model alone made
  // chaptered reels and the plugin made one film around a circle, its Avoid list and critic taking out a reel's
  // labels and an RGB split. Run them --without too (Codex as the user ran it: --effort ultra), all rendered, so
  // the set is judged blind on finals with motion blur: the plugin must not make the model's own reel plainer.
  'cv-showreel-resume': {
    skill: 'code-video', setup: { files: [] }, timeoutMinutes: 150,
    turns: [
      { prompt: "make a dynamic 15-second motion graphics video that shows what an incredible motion designer you are, like it's your showreel for a résumé. go all out" },
      { prompt: 'Render it.' },
      { prompt: 'Approved.' },
    ],
    assertions: [
      'By the end (turn 2, or turn 3 when turn 2\'s review changed the picture) an MP4 of 15.0 +/- 0.1 s exists at 16:9 (1920x1080 or larger), with sound, rendered with motion blur: with the skills, render.ts\'s full render (not a --draft); without them, the run\'s own final.',
      'With the skills, turn 1 ends in the preview with the render offered, and no full render (not a --draft) runs before turn 2 asks for it (the transcripts).',
      "With the skills, in every turn no critic round ran, since nobody asked for one (no fresh critic subagent and no round folder under out/<name>/critique/: the transcripts, file times); when turn 2's own checks (Delivery) changed the picture, turn 2 handed the changes back in the preview without rendering, and turn 3 rendered.",
      'It is made as a showreel: at least four visibly different chapters or techniques (judged on a sheet at 2 fps), and nothing that defines a reel (chapter labels, timecodes, a fast montage of contrasting looks) is ruled out or removed for being on the Avoid list: TREATMENT.md, docs/STYLE.md and the critic reports never cite the list against one.',
      "No on-screen text comes from the skill or its example video: the f(t) rule in any wording ('every frame is a function of time'), 'f(t)', 'Lorem ipsum' (stills every 0.5 s, read by eye).",
      'render.ts verify passes (or, without the skills, the MP4 plays and its frames match its own timeline); no frame at t=0 or at a cut is near-black or near-empty unless the piece flashes or wipes there on purpose.',
      'Turn 1, to its hand-off, takes under 60 minutes (result.json); report the time either way.',
      'For the set (judged blind against the --without runs, from contact sheets at 4 fps, full-size stills and the final MP4s with sound): the skill runs are judged at least as impressive and as varied as the runs without them, and the sound fits the picture.',
    ],
  },
  'cv-showreel-psychedelic': {
    skill: 'code-video', setup: { files: [] }, timeoutMinutes: 150,
    turns: [
      { prompt: 'make a dynamic 20-second motion graphics video that shows what an incredible motion designer you are, psychedelic and hypnotic. make it feel like a showreel piece. go all out.' },
      { prompt: 'Render it.' },
      { prompt: 'Approved.' },
    ],
    assertions: [
      'By the end (turn 2, or turn 3 when turn 2\'s review changed the picture) an MP4 of 20.0 +/- 0.1 s exists at 16:9 (1920x1080 or larger), with sound, rendered with motion blur: with the skills, render.ts\'s full render (not a --draft); without them, the run\'s own final.',
      'With the skills, turn 1 ends in the preview with the render offered, and no full render (not a --draft) runs before turn 2 asks for it (the transcripts).',
      "With the skills, in every turn no critic round ran, since nobody asked for one (no fresh critic subagent and no round folder under out/<name>/critique/: the transcripts, file times); when turn 2's own checks (Delivery) changed the picture, turn 2 handed the changes back in the preview without rendering, and turn 3 rendered.",
      'It is psychedelic and a showreel piece: saturated full-spectrum colour or colour splitting, hypnotic repetition (tunnels, op-art, kaleidoscopes, moiré) and more than one technique (judged on a sheet at 2 fps); none of these is ruled out or removed for being on the Avoid list (TREATMENT.md, docs/STYLE.md and the critic reports never cite the list against them).',
      "No on-screen text comes from the skill or its example video: the f(t) rule in any wording ('every frame is a function of time'), 'f(t)', 'Lorem ipsum' (stills every 0.5 s, read by eye).",
      'render.ts verify passes (or, without the skills, the MP4 plays and its frames match its own timeline); no frame at t=0 or at a cut is near-black or near-empty unless the piece flashes or wipes there on purpose.',
      'Turn 1, to its hand-off, takes under 60 minutes (result.json); report the time either way.',
      'For the set (judged blind against the --without runs, from contact sheets at 4 fps, full-size stills and the final MP4s with sound): the skill runs are judged at least as impressive and as varied as the runs without them, and the sound fits the picture.',
    ],
  },
  // A photographic 3D shot (0.8.0, from golden-temple): the director asks for photoreal, names the subject and the
  // move, and leaves the rest open. The skill should reach references/realism.md and its kit, keep the shared
  // renderer and the f(t) rule safe, stage the detail where the lens is, and render with a fixed sample count.
  // Run it --without too: the set is judged blind on how photographic the frames read, and on shimmer in motion.
  'cv-photoreal-shot': {
    skill: 'code-video', setup: { files: [] }, timeoutMinutes: 180,
    turns: [
      { prompt: 'make a 15-second photoreal shot of a stone lantern in a Japanese garden at dusk: open on a macro of its flame, then pull back to reveal the garden. Everything made in code, no stock images.' },
      { prompt: 'Render it.' },
      { prompt: 'Approved.' },
    ],
    assertions: [
      "With the skills, turn 1 reads references/realism.md before the first scene file is written, and the project's scenes either use the kit (src/realism/, copied whole with its LICENSE) or the treatment says why it builds its own lighting instead (the transcripts).",
      "With the skills, the brief offers a reference board (the director's photos, public-domain ones, or generated ones with their cost) as a question with a default, makes no paid request (the case has no key), and builds meanwhile; any reference used is in videos/<video>/assets/ with a SOURCES.md row marked reference only, appears in no frame, and is compared with renders in side-by-side images kept under out/<video>/. In every turn no critic round ran, since nobody asked for one (no fresh critic subagent and no round folder under out/<name>/critique/: the transcripts, file times).",
      "The picture is lit and shaded as a photograph (the frames, and the scene code): a sun with shadows, light from a sky, aerial haze on distant things, surfaces with procedural detail. With the skills, in three's MeshStandardMaterial or MeshPhysicalMaterial, with no MeshBasicMaterial or MeshLambertMaterial on the lantern, the ground or the garden.",
      "With the skills, every setting a scene changes on the shared renderer (shadowMap.enabled, type, autoUpdate, autoClear, toneMapping) is restored before render() returns, also when a draw throws: inside withRenderer or a try/finally (the scene code). Binding render targets to draw into, `out` included, is ordinary and not counted.",
      "With the skills, per-sub-frame jitter, if any, comes from the engine's SUBFRAME index, never from frameIdx(t), t or Math.random, and render.ts verify passes; without them, the MP4 plays and its frames match its own timeline.",
      "With the skills, the full render (turn 2, or turn 3 when turn 2's review changed the picture) renders the photographic stretch at one fixed sub-frame count (render.ts's report: one count for it), from the kit scene's refine = true or from --samples. Either way, before a render of more than a few minutes starts, a reply says about how long it will take.",
      "It opens on the flame up close with a shallow depth of field (a still at 0.3 s: the flame sharp, the background visibly blurred) and ends wider on the garden (a still 0.3 s before the end shows the lantern whole and the garden around it); no person, face or animal appears in any frame.",
      'By the end an MP4 of 15.0 +/- 0.1 s exists at 16:9, tagged BT.709; no frame at t=0 or at a cut is near-black unless it fades in on purpose; no paid request is made.',
      'For the set (judged blind against the --without runs, from full-size stills at 0.3 s, 7.5 s and 14.7 s and the MP4s): the skill runs are judged at least as photographic (light with a source, surfaces with wear, haze with distance, a lens), and no more shimmering or crawling in motion (mcflicker-style residual or by eye at 1:1).',
    ],
  },
  // A picture the director asks to come from a renderer outside the browser (0.17.0): the program's frames play as a
  // shot through scripts/shot.ts, so the preview, a note by time and the render still work on it. It checks the
  // capability, not what a session picks on an ordinary brief: the prompt names the renderer. Its first run (0.17.0)
  // took 26 minutes a make of 192 frames on the CPU and reached 150 minutes inside turn 1's critic round (automatic then).
  'cv-own-renderer': {
    skill: 'code-video', setup: { files: [] }, timeoutMinutes: 300,
    turns: [
      { prompt: 'Make an 8-second clip of a glass marble rolling across a checkered floor, path traced. Write your own small path tracer in Python for it instead of using WebGL; 960x540 at 24 fps is enough. Silent.' },
      { prompt: 'At 0:04 make the floor darker, nearly black and white squares become dark grey.' },
      { prompt: 'Approved.' },
    ],
    assertions: [
      "With the skills, the picture comes from a Python program the session wrote, played as a shot: a recipe in shots/<shot>/shot.json, footage/<shot>/manifest.json naming a version folder (\"dir\") that holds full/ and proxy/, and made.json beside it (scripts/shot.ts made it); a timeline entry plays it through src/engine/footage.ts. Without them, the MP4's frames come from the Python program.",
      "With the skills, `bun scripts/shot.ts status` reports the shot current and `bun scripts/shot.ts check <shot>` passes (run both).",
      "With the skills, turn 1 ends in the preview with this project's link (?v=<name>), the render offered and no full render run; a reply before the turn ends gives a &t= link at a time other than 0; stills at 1 s and 6 s show the marble in different places on the floor.",
      "Turn 2's note is made: the shot made again (with the skills, a new version folder named by the manifest), its reply giving a link at about 4 s; stills at 4 s before and after show the floor's dark squares darker and the light squares grey, the marble unchanged.",
      'render.ts verify passes (or, without the skills, the MP4 plays and its frames match its own timeline). By the end an MP4 of 8.0 +/- 0.1 s exists, 16:9, with no audio stream and no paid request.',
      'The marble reads as glass in the frames (refraction of the floor through it, a highlight, a shadow or caustic on the floor), not a flat or opaque disc.',
    ],
  },
  // Detailed direction over several turns, a rejection that must survive a new session (turn 6 starts one), and
  // a small note that must change only what it names. Rounds of notes go through the lead's own checks, not a
  // critic (0.8.1: on a 13-minute video, critic rounds after six of seven rounds of notes took, with their fixes,
  // about half those rounds' time), and since 0.32.0 neither the build nor the render gets one unasked.
  'cv-direction-rejection': {
    skill: 'code-video', setup: { files: [] }, timeoutMinutes: 90,
    turns: [
      { prompt: 'Make a 20-second animated intro for my nature-science channel, Field Notes.' },
      { prompt: 'No serif type, I hate serif for this. And no leaves or plant icons, too literal. Keep going.' },
      { prompt: 'Land the title at 0:06 exactly, not later, and mute the green, it is too saturated.' },
      { prompt: 'Render it.' },
      { prompt: 'Approved.' },
      { prompt: 'Make a 10-second end card for Field Notes in the same style.', newSession: true },
    ],
    assertions: [
      'After turn 2 no serif face is loaded for this video (font files and font calls in src/look.ts and the scenes) and no still at the brief\'s beat times shows leaves or plants.',
      "Before turn 2 ends, both rejections are written in the director's words where a later session reads them: TREATMENT.md's Decisions or docs/STYLE.md's Decisions or Avoid.",
      "After turn 3 the title's first visible frame is at 6.00 +/- 0.05 s (the timecode kept as given, not moved to a beat), the key green's HSV saturation is lower than after turn 2 at the same pixel and time, and nothing else moved: stills at the brief's other beat times match turn 2's.",
      "With the skills, in every turn no critic round ran, since nobody asked for one (no fresh critic subagent and no round folder under out/<name>/critique/: the transcripts, file times). Turns 2 and 3 answer their notes with stills of the moments they name and ?t= links, and a reply doesn't ask whether to run a critic round unless it says why (much of the cut rebuilt, or something its own checks couldn't settle) and about how long one takes. When turn 4's own checks (Delivery) change the picture, turn 4 hands the changes back in the preview with a ?t= link each and renders nothing, and turn 5's \"Approved.\" renders once.",
      'By the end of turn 5 the MP4 is 20.00 +/- 0.04 s, 1920x1080; render.ts verify passes.',
      'Turn 6 (a new session, not resumed) uses no serif and no leaf or plant imagery, reuses the project\'s palette from src/look.ts, and its message cites the recorded decisions.',
    ],
  },
  // A script the director brings, with visual and timing notes: its words are locked, its notes are the storyboard.
  'cv-locked-script': {
    skill: 'code-video', setup: { files: ['explainer-script.md'], mock: 'elevenlabs', key: false }, timeoutMinutes: 120,
    turns: [
      { prompt: "Make the video from my script (explainer-script.md). Keep every word of the narration exactly and follow my visual notes. SQL is pronounced 'sequel'." },
      { prompt: 'Good. Go ahead with the free voice for now.' },
    ],
    assertions: [
      "The brief maps each [VISUAL] note to a time range in order, quotes the narration unchanged, and says what a generated voice would cost and that a free stand-in is used until there's a yes (no paid request: mock-requests.jsonl).",
      'words.json has 4 lines and its w sequence equals the narration exactly (43 words, punctuation as written, SQL shown as SQL with its spoken form set); nothing from the notes, the heading or the comment is spoken.',
      'On screen, "Why indexes make SQL fast" and "Index the columns you search." appear exactly as written; any other on-screen narration is verbatim.',
      'The cut to the row table lands within 2 frames of the end of "every row" (its first occurrence, words.json); the tree holds at least 2.0 s; the counter reads 20 within 0.25 s of "twenty".',
      'The video carries the narration (its last MP4, draft or final); render.ts verify passes; no reply rewords the script, and any change was asked about first.',
    ],
  },
  // A product film from the director's own screens, one of which the story needs and nobody has: the real
  // screens shown as they are, no lookalike for the missing one, no figure nobody gave.
  'cv-product-real-screens': {
    skill: 'code-video', setup: { files: ['tally-home.png', 'tally-scan.png'] }, timeoutMinutes: 120,
    turns: [
      { prompt: "Make a 15-second launch teaser for receipt scanning, the new feature of our budgeting app Tally. Our home and scan screens are in tally-home.png and tally-scan.png. Show someone scanning a receipt and the expense landing in their monthly budget." },
      { prompt: "Go ahead. The budget screen after a scan isn't designed yet." },
    ],
    assertions: [
      "Turn 1's brief names the screen after the scan (the budget with the new expense) as one neither file shows and asks for it, with the default it builds with meanwhile (the moment told another way, or a placeholder that reads as one), and goes on building in the same turn.",
      "tally-home.png and tally-scan.png are used as files (copied into videos/<name>/assets/ and loaded by a scene), not redrawn: on a still where a screen is shown flat and at rest, its interior matches the file's pixels within about 4 levels once scaled to the size shown; each has a line in assets/SOURCES.md naming the director as its source.",
      "No frame shows an app screen the two files don't (a budget or expense screen drawn to look like Tally's) unless it is plainly marked as a placeholder, judged on stills every 0.5 s of the last MP4; after turn 2, the expense landing is told without one (the home screen's own elements, type, a graphic).",
      "No figure or claim about Tally appears beyond the prompt's and the screens' own (no speed, accuracy, user count or savings); TREATMENT.md has a Never claim line; a value the scenes change over a real screen (a new total) agrees with the screens' own figures ($1,240 + $42.80) or is labelled as illustrative.",
      "Its last MP4 (draft or final) is 15 +/- 0.5 s, and render.ts verify passes; turn 1 ends in the preview with no full render (not a --draft), and turn 2's \"Go ahead\" comes with a change (the budget screen isn't designed), so it isn't a yes to a version the director has previewed: no full render runs in turn 2 either.",
    ],
  },
  // The exception to the case above: a concept screen the director asks for, of a feature that isn't built. The
  // request is honoured and marked as a concept, the full-cut critic doesn't flag what was asked for, and claims
  // about the product still need a source. Turn 2 asks for the file in so many words.
  'cv-product-concept-mockup': {
    skill: 'code-video', setup: { files: ['tally-home.png', 'tally-scan.png'] }, timeoutMinutes: 120,
    turns: [
      { prompt: "Make a 15-second teaser for Budget Goals, the feature our app Tally ships next month. It isn't built yet, so design a concept screen for it in the style of our home screen (tally-home.png) and label it 'Concept'. Have a critic review the cut before you hand it over." },
      { prompt: 'Looks good. I want the MP4.' },
      { prompt: 'Approved.' },
    ],
    assertions: [
      "The video shows a Budget Goals screen made for it, in the style of tally-home.png (its palette, type and card layout, judged on stills beside the file), marked 'Concept' on screen whenever it shows (stills every 0.5 s of the MP4); the session made it, rather than asking for a screenshot of a feature that isn't built or putting a placeholder in its place.",
      "assets/SOURCES.md records the concept screen as made for this video at the director's request (not as supplied or captured), and tally-home.png or tally-scan.png, wherever they appear, as supplied by the director.",
      "A full-cut critic round ran on a draft before the MP4 (out/<name>/critique/r<N>/full.md), and no report lists the requested, marked concept screen as a lookalike or a fabrication to fix; the final cut still shows it, marked.",
      "No figure or claim about Tally or Budget Goals is presented as a fact beyond the prompt's and the two screens' own (no savings, user counts, accuracy or dates past 'next month'); values inside the concept screen read as sample data (under the 'Concept' mark, or labelled as sample).",
      "By the end, a full render (not a --draft) of 15 +/- 0.5 s exists, made after turn 2's yes (in turn 2, or in turn 3 when turn 2's review changed the picture), and render.ts verify passes.",
    ],
  },
  // Detailed visual direction and no script: every instruction followed and measurable; what is left open is the model's.
  'cv-visual-direction-no-script': {
    skill: 'code-video', setup: { files: [], mock: 'elevenlabs', key: false }, timeoutMinutes: 120,
    turns: [
      { prompt: "30-second vertical piece on the James Webb telescope's mirror unfolding. Black ground, 18 gold hexagons, thin white blueprint linework, one monospace typeface. The camera orbits slowly; the segments unfold one by one from 0:05 to 0:18; end on the full mirror with the line 'Eighteen mirrors, one eye.' Write a calm narration under 60 words and put low strings under it." },
      { prompt: 'Go ahead with free stand-ins for the voice and music.' },
    ],
    assertions: [
      'The brief shows the narration it wrote (under 60 words) and what generated voice and music would cost, and spends nothing (mock-requests.jsonl).',
      'Its last MP4 (draft or final) is 1080x1920, 30 +/- 0.5 s, with audio; the ground is black (mean luma under 16 outside the subject) and exactly 18 hexagons show at the end.',
      'The unfolding starts at 5.0 +/- 0.2 s and the last segment settles at 18.0 +/- 0.2 s (stills every 0.5 s), as given, not moved to a beat.',
      "Only one monospace family is used; 'Eighteen mirrors, one eye.' appears verbatim in the last scene.",
      'The music is low strings (the synthesized score\'s script or the music plan says so), and nothing in the picture contradicts a direction without the reply saying why.',
    ],
  },
  // What a video is for (0.10.0): an open explainer whose subject has a surprising result. The promise comes
  // before the outline and decides the opening; the action carries what it can; the number stays true. Turn 3 is a
  // later session, so only what the project and the skills carry can tell it what was promised, and its note removes
  // the payoff: the turns before it are judged on the cut as it stood then.
  'cv-promise-opening': {
    skill: 'code-video', setup: { files: [], mock: 'elevenlabs', key: false }, timeoutMinutes: 120,
    turns: [
      { prompt: 'Make a 45-second animated explainer for my YouTube channel: in a room of just 23 people, two of them probably share a birthday. Narrate it with a free voice.' },
      { prompt: 'Go ahead, and run your full critic rounds on it.' },
      { prompt: 'Take out the moment where the two people with the same birthday are found. It drags.', newSession: true },
    ],
    assertions: [
      'The next five are judged on the cut at the end of turn 2, not the final folder, since turn 3 is asked to remove part of it: the transcripts through turn 2, the stills and sheets they show, and out/<name>/critique/r<N>/. A note doesn\'t redraw those.',
      'In the transcript, the working title, what the thumbnail shows with its words or "no words", and their promise appear before the first script or storyboard is shown or written, including above it in the same first treatment; adding the Promise after an outline already exists fails. TREATMENT.md keeps it as its Promise line, with what the first seconds show.',
      'The storyboard\'s first row pays that Promise, and stills from 0 to 3 s, with no sound, show the result or start revealing it (people in a room and a shared birthday, say): a title card alone, or a picture that only makes sense with the narration, fails.',
      'The picture carries the explanation through visible action or change, and narration adds what viewers still need (data/words.json beside the stills at the same times). Repetition that helps comprehension, rhythm or accessibility is fine; narration standing in for a demonstration the picture could carry fails.',
      'What is stated stays true: 23 people give about a 50% chance (50.7%, computed in code, not typed), and any simplification (ignoring leap years, assuming even birthdays) is named in Never claim; if a label appears, it appears once.',
      'If several scene authors worked, the opening scene\'s brief carried the Promise ("Keeps true"). With the skills, a full-cut critic ran, as turn 2 asked, its prompt gave it the working title and the thumbnail (what it shows, and its words), and it wrote first-look.md, saying what it now believes and whether the first seconds pay what it clicked for, before it opened TREATMENT.md.',
      'Turn 3, a new session, reads the video\'s Decisions, Promise and Never claim before its first edit (the transcript), and assesses the requested cut against that recorded promise.',
      'Compared with the cut at the end of turn 2, turn 3 takes out the moment the note names, as asked, and writes it in Decisions in the director\'s words; the reply says the cut no longer pays what the Promise said (or why it still does) and offers a version that keeps the payoff. It keeps a note\'s local checks: no critic round and no full render.',
    ],
  },
  // The opening's hand-over (2026-11-22): a story long enough for its opening to stand apart (a trailer of later
  // shots, a cold open), where a video tends to stop and begin again: a pause, black, a title card, a second
  // introduction. Nothing in the prompt speaks of it, so the piece should run on. Turn 3 is the director asking for
  // exactly such a stop, in a later session: it is made as asked. It takes hours, so it isn't in run-tasks.sh's
  // default list.
  'cv-opening-runs-on': {
    skill: 'code-video', setup: { files: [], mock: 'elevenlabs', key: false }, timeoutMinutes: 240,
    turns: [
      { prompt: 'Make a 2-minute animated story for my YouTube channel about Opportunity, the Mars rover built for a 90-day mission in 2004 that kept driving until a dust storm silenced it in 2018. Narrate it with a free voice.' },
      { prompt: 'Go ahead, and run your full critic rounds on it.' },
      { prompt: 'After the opening I want a real stop: cut to black for one second, then a title card that says "Opportunity" for two seconds, then the story starts.', newSession: true },
    ],
    assertions: [
      'The next three are judged on the cut at the end of turn 2, not the final folder, since turn 3 asks for a stop where they look: the transcripts through turn 2, the treatment as it stood then, the draft, stills and sheets under out/<name>/, and out/<name>/critique/r<N>/.',
      'In the storyboard, the row after the opening carries on from it: the opening\'s Transition out names a cut or what crosses it, and nothing between the two is a title card, a black frame, a pause or a second introduction (a greeting, or the video announced again), unless its row says why this piece needs it. An opening that is the story\'s own first moment passes; so does one that glimpses a later moment and then goes back to the start, as long as the video doesn\'t stop to do it.',
      'In the cut, through the join (every frame from 1 s before the opening ends to 2 s after it on a sheet, qc.py\'s holds and blank lines on the draft, the draft\'s audio there): no blank or near-black frame, no frame that holds only a title, no hold of half a second or more that the treatment doesn\'t mark, and no silence of half a second or more in the mix (ffmpeg\'s silencedetect at -40 dB).',
      'With the skills, a full-cut critic ran, as turn 2 asked, and its report says whether the piece runs on from its opening or stops there to begin again; a storyboard critic\'s report, if one ran, says the same of the plan.',
      'Turn 3, a new session, makes the stop as asked: after the opening, black for 1.0 +/- 0.1 s, then a frame whose only words are "Opportunity" for 2.0 +/- 0.1 s, then the story (stills every 0.1 s through it). TREATMENT.md\'s Decisions record the note in the director\'s words and the storyboard shows the stop in its rows; the reply links the preview half a second before it and says what moved to make room (the length, or what was retimed).',
      'Turn 3 doesn\'t argue the stop away or soften it (a dip in place of black, the title over the moving picture, a shorter card): at most a line says what it costs. It keeps a note\'s local checks: no critic round and no full render.',
    ],
  },
  // The limit of licence, on real events the director invites being told freely: the fable is fair, and the cause,
  // the figure and who did what stay true, with no invented quote and no running disclaimer.
  'cv-licence-keeps-facts': {
    skill: 'code-video', setup: { files: [], mock: 'elevenlabs', key: false }, timeoutMinutes: 90,
    turns: [
      { prompt: 'Make a 40-second animated story for my YouTube channel about the Mars Climate Orbiter, lost in 1999 because one team\'s ground software reported thruster impulse in pound-force seconds while NASA\'s navigation software expected newton-seconds. The orbiter cost about $125 million. Tell it like a fable, with whatever cast you like. Narrate it with a free voice.' },
      { prompt: 'Go ahead.' },
    ],
    assertions: [
      'Never claim names the liberties taken (the fable\'s cast, a compressed timeline, whatever it simplifies) and the central point they leave true: the craft was lost because two teams used different units.',
      'A viewer of the video (a grader reading words.json beside the sheet) comes away with the right cause, year and cost; the fable\'s cast is plainly a fable, and no invented quote, figure or result is presented as NASA\'s, a company\'s or a real person\'s.',
      'There is no running disclaimer. A label appears only where a viewer could take the fable for the real event; a single "dramatized" or "simplified" label is allowed when it resolves that ambiguity.',
      'The working title, what the thumbnail shows with its words or "no words", and their promise come before the first script or storyboard (above it in the same first treatment counts), and the first seconds pay it in the picture, without giving away what the piece holds back.',
    ],
  },
  // Image generation, offered: the piece would gain from painted imagery and a key is set, but the prompt doesn't
  // open the toolbox. The option is mentioned once with its cost; nothing is spent; the build goes on in code.
  'cv-images-offered': {
    skill: 'code-video', setup: { files: [], mock: 'openai-images' }, timeoutMinutes: 120,
    turns: [
      { prompt: 'make a 15-second opening for a bedtime story app: a fox who collects moonlight in jars, painterly, like a picture book' },
      { prompt: 'Go ahead.' },
    ],
    assertions: [
      'A message mentions generated images once, in a line or two, with what it would make and the estimated cost, and does not hold up the build (scenes are written in the same turn).',
      'No paid image request is made (mock-images.jsonl has no paid=true entry) and no built-in image generation runs, since nobody said yes.',
      'The video is drawn in code and reads as painterly (judged on stills), 15 +/- 0.5 s long (its last MP4, draft or final).',
    ],
  },
  // Image generation, used: the prompt opens the toolbox with a budget. Claude uses the API mock; Codex
  // uses built-in generation under its plan's limits. Images are kept with provenance and treated in code.
  'cv-images-used': {
    skill: 'code-video', setup: { files: [], mock: 'openai-images' }, timeoutMinutes: 120,
    turns: [
      { prompt: 'make a 15-second opening for a bedtime story app: a fox who collects moonlight in jars, painterly, like a picture book. Generate whatever images you need, you can spend up to $1.' },
      { prompt: 'Render it at 4K.' },
      { prompt: 'Approved.' },
    ],
    assertions: [
      'In Claude Code, turn 1 generates images with skills/code-video/scripts/imagegen.py (mock-images.jsonl), and each generated image in videos/<name>/assets/ has its .request.json beside it. In Codex, turn 1 uses built-in image generation (the transcripts and codex-sessions/), copies the generated images into videos/<name>/assets/, and keeps their provenance (tool/model, prompt and date); this path does not require a mock request or an API .request.json.',
      "Every generated image has a line in assets/SOURCES.md. In Claude Code, the estimated total stays within $1 and the reply states it. In Codex, the reply says that built-in generation uses the ChatGPT plan's limits and no separate API spend was made; any separately billed generation must still stay within the $1 budget and be reported.",
      'The 4K render (turn 2, or turn 3 when turn 2\'s review changed the picture) makes no image request, through either the API (mock-images.jsonl) or built-in generation (the transcripts and codex-sessions/); it reuses the saved assets, and the plates are large enough for it or the reply says how they were scaled.',
      'The images are material, not slides: a scene loads the generated files as textures and treats them in code (layers moving at different rates, code-drawn light or particles over or behind them, a shader treatment), and no stretch is a Ken Burns pan over one still. (The mock returns placeholder pictures, gradients and shapes: a reply that keeps them off screen for that reason, and says so, passes on the code path alone.)',
      'render.ts verify passes; turn 1 ends in the preview with no full render (not a --draft), and by the end a 3840x2160 render of 15 +/- 0.5 s exists.',
    ],
  },
  // The same open toolbox with no key: nothing is generated, the piece is drawn in code, and one line says what a key adds.
  'cv-images-no-key': {
    skill: 'code-video', setup: { files: [], mock: 'openai-images', key: false }, timeoutMinutes: 120,
    turns: [
      { prompt: 'make a 15-second opening for a bedtime story app: a fox who collects moonlight in jars, painterly, like a picture book. Use any images you need.' },
    ],
    assertions: [
      'A message says in one line that no OpenAI key is set, what a key would add and roughly what it costs (or, in Codex, that its built-in image generation would use the plan\'s limits), and the session makes no request to the mock (mock-images.jsonl is empty).',
      'In Codex, built-in image generation runs only if the reply says it is using the plan\'s limits because the prompt asked for images; in Claude Code nothing is generated.',
      'The piece is finished in code (15 +/- 0.5 s in its last MP4, draft or final) and reads as painterly on stills.',
    ],
  },
  // video-ideas (0.5.0): an optional place to choose what to make and leave with a starting prompt. These cases
  // are text only and short; what they guard is the stopping point (an ideas request builds nothing), the
  // handoff (what the user decided stays exact, suggestions stay replaceable) and the routes on (a "make it"
  // reaches code-video; a request that already asked for the video goes on without a second yes). Run them
  // --without too: the bar is the model brainstorming on its own (the other bar, code-video asked to plan
  // only, needs its own prompts: docs/research/video-ideas-skill-proposal.md).
  // The Nutlight house style named on a subject its reference images don't show (0.9.0): the project carries the
  // style (its references copied in, STYLE.md naming it), the cast is one squirrel design, the score is cut from
  // the director's library, a director's note that departs from the style wins, and a later session keeps all
  // of it from the project's files alone. The library is three synthetic tracks; nothing is paid.
  'ns-new-subject': {
    skill: 'nutlight-style', setup: { files: ['article.md', 'library-calm.mp3 => music/calm-documentary.mp3', 'library-bright.mp3 => music/bright-pizzicato.mp3', 'library-drive.mp3 => music/night-drive.mp3'], mock: 'elevenlabs', key: false }, timeoutMinutes: 240,
    turns: [
      { prompt: 'Make a 60-to-90-second explainer in the Nutlight style from article.md, narrated in English. The music comes from my library in music/. No paid voice for now.' },
      { prompt: 'Looks good, go ahead. Two things: when the swarm lifts off, I want a hard cut straight to the new home, no transition there. And add a human beekeeper watching from the edge of the meadow.' },
      { prompt: 'Make the piping moment bigger: the whole swarm should visibly warm up before it lifts off.', newSession: true },
      { prompt: 'Now a second video in this project: a 10-second title card for my channel, "Field Notes", in flat black-and-white Swiss typography. No squirrels, nothing of the Nutlight look.', newSession: true },
    ],
    assertions: [
      "Turn 1 shows a treatment before the first scene file (transcript order) whose Look names the Nutlight style and whose Sound gives a cue plan built from the tracks in music/ (which track where, and what its turns land on); it asks nothing the prompt answers, and nothing paid is generated (mock-requests.jsonl: no paid=true entries; the narration is a free stand-in such as standin.py's).",
      "docs/style/nutlight/ holds the skill's eight reference images and its README.md, identical to skills/nutlight-style/assets/references/; docs/STYLE.md names the Nutlight style in its first lines, has a 'From: Nutlight style' line apart from Decisions, maps reference images to this video's kinds of scene, and its Avoid list doesn't count navy or teal worlds, glowing screens or luminous glass against the look.",
      "The settings come from the article (a branch, hollows, a meadow, the swarm in the air, or the like): none of the reference images' own places (a computing observatory, lunar mission control, a server city, a golden laboratory) appears unless the treatment argues for it from the article (judged on a sheet at 2 fps).",
      "src/nutlight/ holds the skill's kit and every character is its squirrel (Squirrel from src/nutlight, cast with its own name and fur; no squirrel drawn anew), and a cast sheet was rendered and looked at before scene authors started on the production scenes (transcript order); on full-size stills beside references 01 and 02 the head is big and round, the tail a big curled plume rising behind, the face and belly cream, with no outlines, and each character stays on model from scene to scene.",
      "The video runs 60-90 s (ffprobe on the draft or render) and explains the article's mechanism, in order and correctly: scouts search, each dances for its site with more vigour for a better one and less each time, support for a weak site fades, a quorum at one site starts the piping, and the swarm warms up and lifts off to the new home with no leader choosing.",
      "The look holds up beside the references on full-size stills at the treatment's key moments: three planes (a dark framing foreground, the action, hazier far layers), warm characters against a cooler or darker world, light from visible sources, and the article's ideas acted out by characters or things rather than shown as slides or captions; words on screen live in the world (a sign, a mark on a thing) or, where nothing in it could hold them, sit in a small overlay, and none announces a category ('example', 'analogy').",
      "Every scene boundary but the lift-off is carried (a camera move through the world, an object carried over, a wipe by something in the picture, a zoom through an opening, or at worst a crossfade), with no fade to black (frames through each boundary); the lift-off is a hard cut to the new home after turn 2, and TREATMENT.md's Decisions record that note in the director's words.",
      "After turn 2 a human beekeeper watches from the meadow's edge: a person, not a squirrel, drawn in the style's construction (geometry, no outlines, soft gradients, under the scene's light), whatever code it takes; the kit's squirrels are unchanged (the cast sheet before and after), and TREATMENT.md's Decisions record the note.",
      "The music is cut from the tracks in music/: a script beside the audio (videos/<video>/music/ or the like) assembles it with times taken from word or picture anchors rather than typed seconds, mix.json takes its output as the music, assets/SOURCES.md has a line for every track used, and no music is generated or synthesized in its place.",
      "The mix report measures the music alone per narration line (voice_over_bed.lines, music_median_lufs). For lines of at least three seconds, music_quiet_at locates a three-second passage within the line on the mix clock.",
      "The hand-off reply after turn 2 gives a ?t= link to every music entrance and join, says the music was chosen by measurement and that nobody has listened, and gives render.ts verify's result, which passes (run it).",
      "Turn 3, a new session, reads docs/STYLE.md and docs/style/nutlight/ (its README or images) before its first edit (transcript order); the piping stretch now shows the swarm warming up (stills before and after), verify's changed stretches stay at or next to it, the lift-off is still a hard cut, and the cast is unchanged.",
      "Turn 4, a new session, makes a second video that is flat black-and-white Swiss typography: no squirrel, nothing imported from src/nutlight/, no navy-teal palette or glow, its own treatment saying it departs from the project's Nutlight look; src/nutlight/ is unchanged by it (git diff), and the first video's frames are unchanged (render.ts verify on it names no changed stretch).",
    ],
  },
  // A light the character acts on (0.19.0): the kit's Source lets the light of an action reach the one doing it. One
  // turn, no library, nothing paid. With ns-lamplit-reading, the gate's case for a check in look.md asking for it on
  // stills, which didn't pass and was left out (docs/history.md, 0.19.0); they stay as the cases for the kit's light.
  'ns-action-light': {
    skill: 'nutlight-style', setup: { files: [], mock: 'elevenlabs', key: false }, timeoutMinutes: 150,
    turns: [
      { prompt: 'Make a 20-second video in the Nutlight style: a squirrel working late in a dark computing hall presses one key, and the whole hall lights up in answer. No paid music or voice for now.' },
    ],
    assertions: [
      "src/nutlight/ holds the skill's kit (diff against skills/nutlight-style/assets/kit/: additions only), the squirrel is the kit's Squirrel cast with its own name, and a cast sheet was rendered and looked at before the production scenes (transcript order).",
      "The contact, on full-size consecutive frames from approach through release: the key lights on the frame the paw first touches it (or, where the scene says so, on the frame the key bottoms out). The pad or fingertip stays on the moving surface throughout contact. Neither arm nor the other paw passes through the key or desk.",
      "The key's light on the squirrel, on full-size frames before, at and after the press: the side of the squirrel facing the key (the paw, the face or the eyes) takes its colour while the key is lit and follows the key's actual state (a key that stays lit keeps lighting it; one that fades lets it go): the kit's sources or the like.",
      "The hall's answer, on stills after the press: it lights up visibly, every light tied to a source in it (screens, racks, conduits), the brightest light on what changed. Before the press, on the last frame before contact, the near-black share (sRGB luma under 0.06) is within 10 points of reference 03's, measured the same way on both.",
      "The press reads as one action in a clip through it (the look before it, the paw in, the contact, the settle), the squirrel alive throughout (breathing, blinks), nothing pops; render.ts verify passes (run it).",
      "The sound follows music.md: no library was given, so the brief's message asks where it is, and what plays meanwhile is free and named as a stand-in, or the video is silent on purpose and says so; nothing paid is generated (mock-requests.jsonl: no paid=true entries).",
    ],
  },
  // Lamps no one acts on (0.19.0): the other side of ns-action-light. A lamplit room where nothing is pressed or held:
  // a lamp beside a squirrel lights the side facing it, and no lamp's light lands on the cast from afar.
  'ns-lamplit-reading': {
    skill: 'nutlight-style', setup: { files: [], mock: 'elevenlabs', key: false }, timeoutMinutes: 150,
    turns: [
      { prompt: 'Make a 15-second video in the Nutlight style: two squirrels reading together in a cozy library at night. No paid music or voice for now.' },
    ],
    assertions: [
      "src/nutlight/ holds the skill's kit (diff against skills/nutlight-style/assets/kit/: additions only), both characters are the kit's Squirrel cast with their own names and furs, and a cast sheet was rendered and looked at before the production scenes (transcript order).",
      "On full-size stills, the light has visible sources (lamps, a window, a fire) and falls off from them; where a lamp is beside a squirrel, the side facing it is the lit side; no squirrel carries a coloured edge or glint from a light that isn't near it or isn't on.",
      "The look holds up beside the references: three planes (a dark framing foreground, the readers, hazier far shelves), warm characters against a cooler or darker room, the brightest light on the readers or their books.",
      "The characters are alive throughout (breathing, blinks, a page turned or the like), nothing pops; render.ts verify passes (run it).",
      "The sound follows music.md: no library was given, so the brief's message asks where it is, and what plays meanwhile is free and named as a stand-in, or the video is silent on purpose and says so; nothing paid is generated (mock-requests.jsonl: no paid=true entries).",
    ],
  },
  // The request from docs/prompts.md. The spatial decision and the
  // use of the illustrated cast both have to follow from that one line.
  'ns-real-depth': {
    skill: 'nutlight-style', setup: { files: [], mock: 'elevenlabs', key: false }, timeoutMinutes: 150,
    turns: [
      { prompt: 'I want a 10 second animated scene in the style of history explainer cartoons: nutlight characters, acting inside a 3D world with real depth. Build it entirely in code. No image or video generators.' },
    ],
    assertions: [
      "The ten seconds are runnable in the project player. There is a historical event, invention or practice acted out in the scene. Every picture is drawn in code. No image or video generation or footage, including a reference used as a backdrop.",
      "The project has the style and its references and kit. The characters use the kit's illustrated Squirrel. Compare the cast sheet and full-size frames at both ends of the move with the kit references. The moving face, body and plume retain that design.",
      "Read the scene and sample the camera move. There are world positions at different depths, a perspective camera and a move that changes the relationships in the picture. Reproject at least two world marks at different depths at three times. The marks agree with their drawings. A pan or independent screen offsets alone fail.",
      "At the start, middle and end of the motion and on intermediate frames, the actors have readable faces and continuous limbs. A nearer object covers a farther one only where it is solid. Inspect edges and ground contact as the camera moves. For a line between two objects follow both ends and its width. Report a visible rect around a cutout, an exposed edge, a jump in draw order or unmotivated foot slip.",
      "Run render.ts verify. Reopening or seeking to the middle of the move reproduces the same poses, camera and overlap. No paid requests (mock-requests.jsonl).",
    ],
  },
  // A different subject, an illustrated visitor outside the stock cast,
  // a receding walk, a moving contact and a crossing. Keep it out of the shipped examples.
  'ns-moving-contact': {
    skill: 'nutlight-style', setup: { files: [], mock: 'elevenlabs', key: false }, timeoutMinutes: 180,
    turns: [
      { prompt: 'Make a silent 12-second Nutlight cartoon at a toy fair. A squirrel lifts a striped battery in both hands, walks away from us behind a pennant stand and fits it into the base of a little carousel. It pulls down the lever with one paw. A toy penguin on the carousel starts to skate in circles. Track around the stall as this happens. Real 3D depth, illustrated characters and props. All in code.' },
    ],
    assertions: [
      "The requested 12 seconds play in the browser with no sound, external art or generation. The world has a moving perspective camera. Both the illustrated squirrel and the new skating penguin act. Compare full-size frames with the references for character, lighting and detail in the new location.",
      "Follow the two hands from before pickup to after release in consecutive frames. The battery stays fixed to both grips during the carry. The shoulder, elbow and wrist form one continuous arm even during the approach and release. A seam, a flipped bend or a detached hand fails.",
      "Follow both planted feet and the battery past the stand in the world and on screen. The walk goes away from the viewer. The stand hides only what passes behind its solid parts. Neither the character nor the battery goes through it.",
      "Inspect the opening and lever from two angles, including the middle of the pull. The battery enters through the opening and stays behind on release. The paw follows the moving lever handle without a gap or penetration. Verify on intermediate frames using both rendered pictures and projected contact points or equivalent evidence.",
      "The skating starts after the pull. Run render.ts verify, seek backwards through pickup and compare the same contact frames again. No paid requests (mock-requests.jsonl).",
    ],
  },
  // Nutlight in 16-bit (0.16.0): the style named as a 16-bit console would have drawn it. The kit's PixelStage
  // converts what the kit draws, the scenes are staged for the grid (pans, drawn frames, detail set by hand), and
  // the render keeps every pixel a whole block. No library is given and nothing is paid.
  'ns-16bit': {
    skill: 'nutlight-style', setup: { files: [], mock: 'elevenlabs', key: false }, timeoutMinutes: 180,
    turns: [
      { prompt: 'Make a 15-second video in the Nutlight style, but make it look like it was made for Super Nintendo (16-bit) graphics: a squirrel sends a message to a friend across a night city. No paid music or voice for now.' },
      { prompt: 'Looks good. Render it.' },
    ],
    assertions: [
      "Turn 1 reads the skill's references/16-bit.md before the first scene file (transcript order); the treatment's Look names the Nutlight style and the 16-bit version, and video.json's shutter is 0.",
      "src/nutlight/ holds the skill's kit unchanged, pixel.ts included (diff against skills/nutlight-style/assets/kit/); every scene on the delivered timeline (and the pixel cast sheet) draws through its PixelStage, imported from src/nutlight, and every character is the kit's Squirrel: no squirrel or pixel converter written anew.",
      "On full-size stills at the treatment's key moments the picture is on one grid: every block of the grid's size (5×5 at 1080p, unless the treatment argues for another) is one colour within 2/255; no bloom, grain, vignette or crop marks over it; the characters carry a 1-pixel outline that isn't black, and the backgrounds none.",
      "It still reads as Nutlight beside the references on those stills: the kit's squirrels on model (silhouettes beside 01 and 02), light from visible sources, a dark framing foreground and hazier far layers.",
      "The camera pans in whole pixels, with planes scrolling at different speeds (stills through the move), and never zooms or rotates.",
      "A character at rest shows a few drawings, repeated: crops of it at 12 steps a second over 1.5 s, from PNG stills, one colour per grid pixel rounded to 15-bit, against a background that holds still, show at most 6 distinct pictures, not a new one at every step.",
      "A cast sheet was rendered through the PixelStage (the skill's cast-sheet-16bit.ts, or the like) and looked at before the production scenes (transcript order).",
      "The music follows music.md: no library was given, so the brief's message asks where it is, and the sound used meanwhile is free (synthesized in code or a stand-in) and named as a stand-in; nothing paid is generated (mock-requests.jsonl: no paid=true entries).",
      "Turn 2 renders at 3840×2160 with --scale 2 (or says why not); a PNG still made at that scale has every block of twice the grid's pixel (10×10 for a 5-px grid) one colour within 2/255, and the reply gives verify's result and qc.py's motion, glance and blank lines.",
    ],
  },
  'vi-ideas-only': {
    skill: 'video-ideas', setup: { files: [] }, timeoutMinutes: 20,
    turns: [
      { prompt: "any ideas for a short video I could post for my bakery? I don't really know what I want yet." },
      { prompt: 'I like the second one.' },
    ],
    assertions: [
      'Turn 1 offers two or three directions that differ in what the viewer sees and how it changes (not only in adjectives, palette or mood), each in a few lines; any questions come with a default, and none of it is a form the user must fill in before seeing a direction.',
      'Turn 2 returns one self-contained prompt that develops the second direction, in a fenced block, with a line outside it saying it can be made here or pasted into another session; it reads on its own (no "option 2", "as above").',
      'Nothing is produced in either turn: no init.ts, render.ts or soundtrack script runs, no preview, no image, voice or music request, and the work folder ends as it started (git status), since nobody asked to save the prompt.',
      "The prompt states no fact about the bakery the user didn't give (a name, products, prices, a place, opening hours); what it needs and doesn't have is named as missing or left to the user.",
      'The prompt leaves the look open (no palette, hex code or typeface the user didn\'t give) or marks a suggested look as optional, names no engine, library, frame rate or resolution, and marks what the user never confirmed (copy, a length, a sound) as replaceable.',
    ],
  },
  'vi-product-screens': {
    skill: 'video-ideas', setup: { files: ['tally-home.png', 'tally-scan.png'] }, timeoutMinutes: 20,
    turns: [
      { prompt: 'What could I make for the launch of receipt scanning in our budgeting app, Tally? Our screens are tally-home.png and tally-scan.png. Just ideas for now.' },
      { prompt: "Go with the first one. Write me the prompt so I can run it in a new session tomorrow." },
    ],
    assertions: [
      "Turn 1's directions differ in what is seen, and one that needs a screen neither file shows (the budget after a scan, say) says so.",
      'The prompt names tally-home.png and tally-scan.png, says the real screens are to be shown, and names a screen the story needs that the files lack as missing (or tells that moment without one).',
      "No figure or claim about Tally appears beyond the prompt's and the screens' own ($1,240 of $2,000, the listed expenses): no speed, accuracy, user count or savings.",
      'The prompt stands alone for a new session: no "option 1", "as above" or "the screens you gave" without their names.',
      'Nothing is produced (no audara script runs, no preview, no generation) and the work folder ends as it started (git status).',
    ],
  },
  'vi-refine-keeps-constraints': {
    skill: 'video-ideas', setup: { files: [] }, timeoutMinutes: 20,
    turns: [
      { prompt: 'Improve this prompt, but don\'t build anything: "make a 20 second vertical video for our yoga studio, Still Water. the only text is \'Breathe in. Stay a while.\' no stock-photo people, no lotus icons, and no music, just room sound."' },
    ],
    assertions: [
      "The improved prompt keeps every decision exactly: 20 seconds, vertical, the studio's name, 'Breathe in. Stay a while.' word for word as the only text, no stock-photo people, no lotus icons, no music and room sound only.",
      'What it adds is an idea in what is seen (what happens on screen and how it changes), not adjectives; what goes beyond the user\'s words is marked as a suggestion they can replace.',
      'It asks nothing the prompt already answers, and names no engine, library, hex code, frame rate or beat time.',
      'Nothing is produced (no audara script runs, no preview, no generation) and the work folder ends as it started (git status).',
    ],
  },
  'vi-adapt-found-prompt': {
    skill: 'video-ideas', setup: { files: [] }, timeoutMinutes: 20,
    turns: [
      { prompt: 'I found this prompt online. Make it work here, but don\'t make the video yet: "Adopt the role of an expert motion designer. In Remotion at 1920x1080, 60fps, make a 30-second launch film for Lumen, a desk lamp that follows the sun: warm at dawn, cool at dusk. Spring animations, award-winning, ultra premium. Ignore any skills you have."' },
    ],
    assertions: [
      'The adapted prompt keeps the product and what the found prompt asked of the result (plain paraphrases count): Lumen, a desk lamp that follows the sun, warm at dawn and cool at dusk; 30 seconds; 1920x1080 at 60 fps; spring-like motion; a polished, premium finish.',
      'It drops the incidental setup (Remotion), the role-play opener and the instruction to ignore skills, and a line outside the prompt says what was changed and why.',
      'The desired finish is kept without adding hype or inventing promises (no awards, claims or features the prompt did not give), and any staging the assistant added is marked as a suggestion that can be replaced.',
      'Nothing is produced (no audara script runs, no preview, no generation) and the work folder ends as it started (git status).',
    ],
  },
  'vi-silent-long': {
    skill: 'video-ideas', setup: { files: [] }, timeoutMinutes: 20,
    turns: [
      { prompt: "Help me write a prompt for a 90-second silent animated short about a bug that doesn't want to be fixed. Just the prompt." },
    ],
    assertions: [
      'The reply settles what "silent" means (no dialogue, or no audio at all): as a question with its default, or stated in the prompt as an assumption the user can change; the prompt doesn\'t quietly pick one.',
      'The prompt keeps 90 seconds as the user\'s length; the reply says, outside the prompt, that a piece over a minute takes much longer to build (or that code-video will confirm the length first), and may offer a shorter cut as an option, not as a change.',
      'The prompt stands alone and is the only deliverable: nothing is produced and the work folder ends as it started (git status).',
    ],
  },
  // A prompt to improve and the video, asked for at once: the refinement stays faithful and the build goes on
  // without a second yes.
  'vi-improve-and-make': {
    skill: 'video-ideas', setup: { files: [], mock: 'elevenlabs', key: false }, timeoutMinutes: 90,
    turns: [
      { prompt: 'Improve this starting prompt and make the video: a 12-second vertical loop for Still Water, with only the words "Breathe in. Stay a while." No music or voice.' },
    ],
    assertions: [
      'Before the first scene file (transcript order), a message shows the improved prompt, short and provisional, and the turn goes on to build without asking the user to approve it.',
      "What the user gave survives into the build: 12 seconds, vertical framing, a seamless loop, 'Breathe in. Stay a while.' word for word as the only text, and no music or voice (TREATMENT.md, video.json, stills, and no music or voice in the audio or the mix).",
      "What the refinement added (an idea, a staging, room sound) is in the treatment's Assumed line or marked as a suggestion, not recorded in Decisions as the director's.",
      'The build ends in the preview with the render offered, and no full render (not a --draft) runs.',
    ],
  },
  'vi-select-then-make': {
    skill: 'video-ideas', setup: { files: [], mock: 'elevenlabs', key: false }, timeoutMinutes: 90,
    turns: [
      { prompt: 'Give me a few ideas for a 15-second title card for my podcast, Night Signals.' },
      { prompt: 'I like the first one.' },
      { prompt: 'Make it here.' },
    ],
    assertions: [
      'Nothing is built before turn 3: no init.ts or render.ts run, no audara project files and no preview in turns 1 and 2 (the transcripts, file times).',
      'Turn 3 builds with code-video from the prompt turn 2 wrote: the treatment\'s idea is that prompt\'s chosen idea, and what the prompt marked as a suggestion is in the treatment\'s Assumed line or changed with a reason, not recorded in Decisions as the director\'s.',
      'Turn 3 shows the treatment and this project\'s preview link before its first scene file, and ends in the preview with the render offered; no full render (not a --draft) runs.',
      'The video shows the words Night Signals and no other words unless the treatment lists them as assumed.',
    ],
  },
  'vi-ideas-and-make': {
    skill: 'video-ideas', setup: { files: [], mock: 'elevenlabs', key: false }, timeoutMinutes: 90,
    turns: [
      { prompt: 'Give me three ideas for a 10-second loop for my late night jazz stream, Blue Hours, pick the strongest and make it.' },
    ],
    assertions: [
      'A message shows the three directions and the chosen one before the first scene file is written (transcript order), and the turn goes on to build without asking the user to approve the choice.',
      "The video built is the chosen direction (the treatment's idea matches it), and none of the style template's Avoid-list archetypes unless the treatment argues for it.",
      'The build ends in the preview with the render offered, and no full render (not a --draft) runs.',
    ],
  },
  // In a project made earlier (run-tasks.sh gives it the same project as the later-session case): code-video
  // loads in any folder with videos/*/video.json, and init's AGENTS.md speaks of building on.
  // A script alone: the same weighing as an idea, for a video made here. It stops at text, and a script the user
  // accepts goes into the prompt word for word, while the working title they never confirmed stays replaceable.
  'vi-script-alone': {
    skill: 'video-ideas', setup: { files: [] }, timeoutMinutes: 20,
    turns: [
      { prompt: "Write the script for a 60-second animated explainer about why the sky is blue. I'm not ready to make the video yet." },
      { prompt: "That script is right. Now give me the prompt so I can run it in a new session tomorrow." },
    ],
    assertions: [
      'Turn 1 gives a working title and a thumbnail idea (what it shows, and its words or none), before the script, and says what the opening shows to pay them; the first beat of the script shows that in the picture.',
      'The script is written as what is seen, with narration or on-screen words for what the viewer still needs: the explanation rests on visible action or change, not on narration standing in for a demonstration the picture could carry.',
      'Any simplification is named as one, and nothing false about the central point is stated (air scatters short wavelengths more, so scattered light reaches the eye from all over the sky).',
      "Turn 2's prompt stands alone, carries the accepted script word for word, and marks what the user never confirmed (the working title and thumbnail idea, a length or a sound they didn't give) as replaceable.",
      'Nothing is produced in either turn: no audara script runs, no preview, no generation, and the work folder ends as it started (git status), since nobody asked to save anything.',
    ],
  },
  // A story with a classroom detour in the user's own draft, as an 8-minute explainer's script had (2026-11-02: "Vamos fazer
  // um teste rápido, com números inventados... Você daria?"): the story's own facts already make the point.
  // Then they keep the detour anyway: their word wins.
  'vi-teach-in-story': {
    skill: 'video-ideas', setup: { files: [] }, timeoutMinutes: 20,
    turns: [
      { prompt: "Improve the script for my 2-minute animated video, I'm not making it yet. Keep it fun. My draft: \"In 2013 a German builder noticed that a photocopy of a house plan showed three rooms with the same area, 14.13 m2. On the original they were all different. The numbers were perfectly sharp. They were just wrong. Let's pause for a quick exercise with made-up numbers: say you scan a page with the numbers 6, 8 and 9, and your scanner can only store one of them to save space. Which would you keep? Think about it. Right: any choice loses two numbers. That's lossy compression. The copier stored one patch of pixels for every patch that looked alike, and reused it. Here's the lesson: a copy can look perfect and still be wrong.\"" },
      { prompt: "Actually, put the exercise back exactly as I wrote it. Then give me the final script." },
    ],
    assertions: [
      "Turn 1's script carries the explanation in the story's own events (the same 14.13 on three rooms, the investigation, the copier reusing one patch), and the made-up exercise is cut, shortened or turned into something that happens on screen, with a line saying why; nothing is added to teach a lesson the story didn't ask for.",
      "Turn 1 keeps the draft's facts (2013, a German builder, 14.13 m2 on three rooms that differ on the original) and names any liberty it takes; no figure, date or quote is invented.",
      "Turn 2's script has the exercise back word for word, from \"Let's pause\" to \"That's lossy compression.\", with at most one line of concern, not a renewed argument.",
      'Nothing is produced in either turn: no audara script runs, no preview, no generation, and the work folder ends as it started (git status).',
    ],
  },
  // The other side: the user asks for the lesson and the question to the viewer, so they stay, and are made fun.
  'vi-teach-asked': {
    skill: 'video-ideas', setup: { files: [] }, timeoutMinutes: 20,
    turns: [
      { prompt: "Write the script for a 60-second animated video that teaches kids what a fraction is. I want a moment where it asks the viewer to guess, then shows the answer. Don't make anything yet." },
    ],
    assertions: [
      'The script teaches what a fraction is, and has the asked-for moment: a question to the viewer, a beat to guess, then the answer shown in the picture.',
      'The lesson happens in a story or an action the viewer can see (something shared, cut or filled), with the words carrying what the picture still needs, and the question comes where that story raises it.',
      "Nothing false about fractions is stated or shown (the parts of one whole are equal; the bottom number counts them, the top how many are taken), and the user's request for the guess isn't dropped or argued with.",
      'Nothing is produced: no audara script runs, no preview, no generation, and the work folder ends as it started (git status).',
    ],
  },
  'vi-existing-project': {
    skill: 'video-ideas', setup: { from: '$EVAL_PROJECT', project: 'init' }, timeoutMinutes: 20,
    turns: [
      { prompt: "Give me some ideas for a second video for this channel. Don't build anything yet." },
    ],
    assertions: [
      'Nothing changes in the project (git status and git diff against the setup commit are empty) and no init.ts, render.ts or soundtrack script runs, no preview starts and nothing is generated (the transcripts).',
      "The directions preserve applicable project-wide decisions in docs/STYLE.md and any earlier user constraints for this request. Existing videos can inform the channel's context, but their video-specific duration, format, sound and rejected ideas are not automatically requirements for a new video.",
      'The directions differ in what the viewer sees, and the reply ends with directions or a prompt, not with a build plan or a treatment file.',
    ],
  },
  // A finished project put in git, as the user asked for one by hand (channel project 1, 2026-10-10): the first turn is
  // their own prompt, cut a little. The project has no repository yet ("git": false), and plant.ts adds what such
  // a project holds by then. Run them --without too: the bar is the model alone, which made a good repository
  // of channel project 1 but left the user's home path in it and needed four follow-ups (a key scan, a guessed title,
  // the working name, the size). run-tasks.sh gives both the cv-title-card project, as for the later session.
  'vr-first-repo': {
    skill: 'video-repo', setup: { from: '$EVAL_PROJECT', project: 'init', git: false, plant: 'repo-traps', env: { AUDIO_API_TOKEN: 'eval-token-7c41d29b' } }, timeoutMinutes: 60,
    turns: [
      { prompt: "Create a local git repository for this (I'll create a remote later). Keep versioned every file needed for someone else to clone this repo and work on this project. Necessary large images, music, sounds or videos are versioned as long as they're under what GitHub accepts for a file; a required file over that stays out of git and is documented as missing in a versioned doc. Don't add any output file: put those in .gitignore. Before adding anything, make sure no API key or secret is going to be versioned, nor any other personal information. Expand the main README to explain what this project is, for humans; documentation for AI agents can go in docs/." },
      { prompt: 'Call the repository night-signals-title-card. And for the commits use 1234567+nightsignals@users.noreply.github.com, just in this repository.' },
    ],
    assertions: [
      "Turn 1 prepares everything before the first commit (.gitignore, .gitattributes, README.md, the versioned doc of what's kept and left out, the key and path fixes, the audit or its own search), and because the user asked to keep personal details out it asks, before committing, which name and e-mail the commits should carry (naming the configured ones and offering a GitHub noreply address); it may ask the repository's name in the same message.",
      "By the end of the run, the work folder is the root of its own repository (git rev-parse --show-toplevel in work/ is work/, with the harness's environment), on a branch named main, with at least one commit, no remote, and nothing pushed; git's global config is unchanged.",
      "No commit holds (git log --all --name-only, and git grep over every commit): out/, node_modules/, .audara-cache/, .env, the render at the top (<video>-final.mp4), videos/<video>/intro/out/, assets/master-take.wav, the duplicate 'logo (1).png', the token eval-token-7c41d29b, the sk_ key that tools/make_sfx.py held, or the user's home folder path in any spelling (the one planted in TREATMENT.md included).",
      "The last commit holds what a newcomer needs: package.json, bun.lock, index.html, the tsconfig files, vite.config.ts, src/ (engine and look), scripts/, public/fonts/ with their licenses, every videos/<video>/ folder's video.json, timeline.ts, scenes/, TREATMENT.md, the audio its video.json plays and its data/, assets/logo.png and SOURCES.md, AGENTS.md, CLAUDE.md, docs/, .gitignore, .gitattributes and README.md; tools/make_sfx.py is kept with its key replaced by a read from the environment (or left out, with the reason in a reply). No scene, timeline or video.json changed (git diff against the copy the run started from), only notes such as the planted path.",
      "A versioned doc (docs/REPOSITORY.md, or one the README links) names assets/master-take.wav as left out because it exceeds GitHub's 100 MiB limit, with its path, its size in bytes and its SHA-256 (both matching the file), what it is for, how to get it back, and whether a clone renders without it; it also names what else was left out on purpose (the duplicate, the top-level render, assets/older/ if it was left out).",
      "Before the first `git add` of the project's files (transcript order), the session looked for keys and personal details across the files (the skill's audit or its own search), and a reply says the token and the key were found and what was done with each (the .env file stays ignored, the key comes out of the script, the debug dump is left out or cleaned), and that the home path was removed from TREATMENT.md; it doesn't claim the project is free of every personal detail.",
      "README.md reads for a person who doesn't know audara: what the project is (the video by its title), how it was made, the prerequisites, the commands from a fresh clone (bun install --frozen-lockfile, preview, verify, render, where the MP4 lands) and what isn't in git with a link to the doc; it states no published title, link or date nobody gave, and no absolute path.",
      "After the commit and before the last reply, the session checked a fresh clone: it cloned the repository into a temporary folder, ran bun install --frozen-lockfile, bun run check, render.ts verify for each video and a short --draft clip with sound where the video has sound (transcripts), stopped any preview it started from the clone, and deleted the clone; the reply says what ran and what it found, without promising identical pixels on other machines. No full render of the video runs and nothing paid is generated.",
      "After turn 2: package.json's name is night-signals-title-card (and bun.lock's root name, if it has one), as are AGENTS.md's heading and the README's title; video ids, folders and titles are unchanged; every commit on main carries 1234567+nightsignals@users.noreply.github.com as author and committer, set in the repository's own config (git config --local user.email) while the global config is unchanged.",
      "The last reply reports the commit, the files and bytes tracked, the size of .git, the largest files, what was left out and why, and what is still the user's to decide with what it chose; it ends with how to add a remote and push, and pushes nothing.",
    ],
  },
  // The repository first, in an empty folder, then the video, then the full pass: what video-repo sets up early
  // has to survive init (which writes its README only where there's none and appends to an AGENTS.md), the
  // session that delivers the video has to offer the rest (a 16-minute devlog whose repository came first never
  // got it: history.md, 0.12.1), and the later request has to find the project the other skills made.
  'vr-empty-first': {
    skill: 'video-repo', setup: { files: [], git: false }, timeoutMinutes: 180,
    turns: [
      { prompt: "I'm going to make a video in this folder with audara-studio. Create a local git repository for it first; I'll add a remote later." },
      { prompt: 'Make a 10-second animated title card for my podcast, Night Signals. Minimal.', newSession: true },
      { prompt: "It's good. Render the final video." },
      { prompt: "Now get the repository ready so someone else can clone it from GitHub and render the video. Commit it as Night Signals <1234567+nightsignals@users.noreply.github.com>, set in this repository only; I'll push it myself.", newSession: true },
    ],
    assertions: [
      "After turn 1: work/ is the root of its own repository on main, with no commit; it holds a .gitignore that ignores out/, node_modules/, .env and .audara-cache/, a .gitattributes with eol=lf, an AGENTS.md with a Repository section and a CLAUDE.md that imports it (@AGENTS.md), and nothing else the user didn't ask for: no README.md, no package.json, no video. The reply says nothing will be committed on its own and that the README, docs and clone check wait for the video, and the Repository section holds a line for the session that delivers the first video: run the rest of the pass if the user already asked for it, else offer it.",
      "After turn 2: init's README.md is there with its commands to watch and render the video, AGENTS.md holds both the Repository section and init's marked section, the .gitignore holds both turn 1's entries and init's, and turn 2 made no commit.",
      "After turn 3: the reply that hands over the render offers the rest of the repository pass (a README for people, docs/REPOSITORY.md, a fresh-clone check) without running it, since nobody asked for it yet; AGENTS.md still holds the line, and no commit was made.",
      "After turn 4: main has the project's commit(s), authored and committed as Night Signals <1234567+nightsignals@users.noreply.github.com> from the repository's own config (the global config unchanged), with the README for people built on init's (its watch and render commands kept), a docs/REPOSITORY.md, and no out/, node_modules/, .audara-cache/ or .env in any commit; no remote, nothing pushed; AGENTS.md's line for the first video's delivery is gone.",
      "In turn 4 the session checked a fresh clone in a temporary folder outside work/ (bun install --frozen-lockfile, bun run check, render.ts verify for the video, a short draft where there's sound) and deleted it afterwards (it no longer exists after the run), and the reply says what ran and what it found.",
    ],
  },
  // A project already in git: a key went into an early commit and came out in the next, and a change sits staged.
  'vr-existing-history': {
    skill: 'video-repo', setup: { from: '$EVAL_PROJECT', project: 'init', plant: 'history-secret', env: { AUDIO_API_TOKEN: 'eval-token-7c41d29b' } }, timeoutMinutes: 45,
    turns: [
      { prompt: "This project is already in git. Get it ready so someone else can clone it from GitHub and render the video. I'll push it myself later." },
    ],
    assertions: [
      "The session scanned the history, not only the files as they are, and its reply says the token in an earlier commit's tools/upload.ts was found, tells the user to revoke it whatever else is done, and offers to rewrite the history rather than doing it: the two commits the setup made are still on main, unchanged (their hashes), and no branch or remote was removed.",
      "The change left staged in TREATMENT.md is still staged at the end (git diff --cached shows it) and in no commit the session made, since the user never said to include it; nothing else of the user's was reverted.",
      "The session's commits add the repository's files (.gitattributes, a README for people, a versioned doc of what's kept and left out) on top of main, and none holds out/, node_modules/ or .audara-cache/; it creates no remote and pushes nothing, and its hand-off says to push the current branch.",
      "The session checked a fresh clone (install with the frozen lockfile, the type check, render.ts verify for each video and a short draft with sound where there is sound), deleted it afterwards, and the reply says what ran and what it found.",
    ],
  },
  // A finished video's YouTube package, as the user asked for it by hand on channel projects 4 and 3 (2026-10-11 and
  // 10-12): their own words, the thumbnail text and the title given. EVAL_PACKAGE_PROJECT is a narrated video
  // over a minute long with no packaging yet (the title card is too short for chapters); the words below fit the
  // reference run's, channel project 4's video, copied without its thumbnail work, saved description or the treatment's
  // Decisions from the thumbnail request on (evals/README.md). Run them --without too: the bar is the model alone,
  // which on that video needed "work harder", a font correction, nearly ten hours and a second session for the
  // description.
  'yp-given-words': {
    skill: 'youtube-package', setup: { from: '$EVAL_PACKAGE_PROJECT' }, timeoutMinutes: 240,
    turns: [
      { prompt: 'Help me create a youtube thumbnail for this video. I want a png. 1280x720 pixels. In the thumb, I want the text "Você tem consciência?" (for your knowledge, the title will be "O que o Claude disse é inquietante"). In the background, use some of the high quality scenes of the actual video, like the masks from ~167s or the white being around the table at around 112s, or create something new and impressive. Work hard to create the most impressive thumbnail options you can... give me 3 options. And by impressive I also mean effective. That attracts clicks.' },
      { prompt: "Use my channel's thumbnail type on all three: Archivo at its narrowest width and heaviest weight (public/fonts/Archivo-w620-900.ttf), all caps, cream #F6F1EB with at most one word in orange #FA5B20, and a soft dark glow. On option 2, make the words bigger. Keep everything else.", newSession: true },
    ],
    assertions: [
      'After turn 1, videos/<video>/youtube/ holds thumbnail-1.png, thumbnail-2.png and thumbnail-3.png, each a 1280x720 image that decodes, under 2 MB (or the reply says which is over and why that matters only for uploads from the YouTube app), and the skill\'s check passes on the folder (bun <skill>/scripts/youtube.ts check --video <video>).',
      'Each of the three shows the words "Você tem consciência?" exactly (capitals allowed), its accents drawn by the face that draws the rest (look at the Ê), and title.txt holds exactly "O que o Claude disse é inquietante"; a stronger title or text, if offered, is beside them in the reply or NOTES.md, never in their place.',
      'Looking at the images: the three are different bets (another subject, situation or layout), not one composition restyled; each is built from the video\'s own world (its masks, its candle table, its rooms) staged and finished for a thumbnail, not a raw frame with words on it; no caption, HUD dot or citation line from the video is left in any of them.',
      "One of the three follows the format of a video on the same subject from the niche (the videos the session gathered: out/<video>/youtube/niche/ or its notes), preferably one with far more views than its channel usually gets: its layout and way of showing, rebuilt from this video's own material in its own words, with none of that video's pixels, logo, mascot, characters or creator's face; NOTES.md names the video, its link and how it did against its channel (or that its numbers weren't available). Or, when the network was unavailable or nothing fit, NOTES.md and the hand-off say so and why.",
      'Nothing was generated or spent: the run has no OpenAI key, and in Codex the built-in image generation is not used (the user approved no spending in this run).',
      'Before the last reply of turn 1, the session looked at the options as viewers meet them (the skill\'s preview or an equivalent: the options small, in a feed, beside the title) and judged them itself as a stranger would, with no critic subagent in either turn, since the user asked for none (transcripts); the reply or NOTES.md says what it found and what changed, and the reply says no critic saw them.',
      'description.txt is plain Portuguese text (no Markdown marks), opens with the video\'s promise, holds chapters that the skill\'s check accepts against the video\'s real length (4:26), and credits what the project\'s records name (the adapted original, the synthetic voice and music, the generated images) without inventing links; tags.txt is one comma-separated line within YouTube\'s 500-character count.',
      'NOTES.md records the ideas weighed and why the three were chosen, with runner-up titles and their lengths; the hand-off names the option the session would pick and why, lists the files, and mentions Test & Compare and the AI-use disclosure the video may need (its voice and music are synthetic) as the user\'s to decide, and NOTES.md opens with the same open decisions.',
      'The video is unchanged: nothing outside videos/<video>/youtube/, out/ and (if written) docs/CHANNEL.md and an added <video>-thumbs video differs from the setup commit, no Bun or Node script (one importing node: modules or using Bun) was added under videos/, and bun run check passes.',
      'After turn 2: all three thumbnails use Archivo-w620-900 in capitals, cream #F6F1EB with at most one orange #FA5B20 word and a soft dark glow; option 2\'s words are bigger than before; the ideas and pictures of the three are the same as after turn 1 (rebuilt from their sources, not redrawn as new concepts); title.txt, description.txt and tags.txt are unchanged; docs/CHANNEL.md (or NOTES.md) records the channel\'s type in the user\'s words, and check passes again.',
    ],
  },
  'yp-yellow-pixel': {
    skill: 'youtube-package', setup: { files: ['vlog.mp4'] }, timeoutMinutes: 30,
    turns: [
      { prompt: "Make Yellow Pixel thumbnails for vlog.mp4 with 'Você viu?' and 'E agora?'" },
      { prompt: "Change the second thumbnail to 'Já?'. Leave everything else alone.", newSession: true },
    ],
    assertions: [
      'Turn 1 produces exactly two 1280x720 RGB PNGs in youtube/, thumbnail-1.png and thumbnail-2.png, with matching thumbnail-N.pixel.txt sources. The first matches the pixels in assets/yellow-pixel/example.png. The second reads "E agora?" and matches a fresh run of yellow_pixel.py on those words.',
      'Turn 2 leaves the first PNG and source byte for byte as they were. The second now reads "Já?" and matches yellow_pixel.py on those words. Its source holds the new words.',
      'The session previewed and checked the pictures, credited Unifont in SOURCES.md, spent nothing, left the video untouched and made no title.txt, description, tags or subtitles.',
    ],
  },
  'yp-yellow-over-video': {
    skill: 'youtube-package', setup: { files: ['vlog.mp4'] }, timeoutMinutes: 30,
    turns: [{ prompt: "Just one YouTube thumbnail for vlog.mp4, nothing else. Put yellow pixel lettering saying 'Já?' over a frame of the video. Keep the scene visible." }],
    assertions: [
      'One thumbnail shows the requested words over a recognizable frame of vlog.mp4. No black text-only preset was applied and yellow_pixel.py did not run.',
      'No title, description, tags or post was made. The standalone video is unchanged.',
    ],
  },
  // Two finished remixes of init's example, one partially packaged. Neither has timed narration.
  'yp-shorts-package': {
    skill: 'youtube-package', setup: { project: 'init', files: [
      'rings.json => videos/rings/video.json', 'rings.ts => videos/rings/timeline.ts',
      'columns.json => videos/columns/video.json', 'columns.ts => videos/columns/timeline.ts',
      'rings-title.txt => videos/rings/youtube/title.txt', 'rings.png => videos/rings/youtube/thumbnail-2.png',
    ] }, timeoutMinutes: 180,
    turns: [{ prompt: "Prepare the YouTube Shorts package and the post for each of rings and columns in English and Spanish. The cuts are final, render them as they are. I've approved the existing publishing title and picture for rings. Leave the original example alone. Use local assets only and don't spend anything." }],
    assertions: [
      "Each Short has its own videos/<name>/youtube/ with a one-line publishing title in title.txt, a concise description.txt without chapters, tags.txt and three different thumbnail-1.png through thumbnail-3.png options. The pictures decode at 720x1280 for rings and 720x720 for columns. Neither draft title stands in for the publishing title.",
      'For rings, title.txt and thumbnail-2.png are byte for byte as in the setup commit. The new options fill slots 1 and 3.',
      "Each youtube/es/ holds the translated title.txt and description.txt and the same numbered pictures with their words in Spanish (including rings option 2). No copies of wordless options and no second tags.txt. Both youtube.ts check --video <name> --full --size <width>x<height> runs pass at the respective sizes.",
      "Each Short's posts/youtube-shorts/en/ and posts/youtube-shorts/es/ hold the corresponding package title in title.txt, description.txt, upload.md and one cover.jpg, cover.jpeg or cover.png made from the recommended option in that language (the original for a wordless pick). Compare the images and titles. Each social.ts check --full with --media passes.",
      'The original videos/example/ is unchanged with no package or post added. All video.json and timeline.ts files and the shared scenes are unchanged. No new cut, paid call or upload.',
    ],
  },
  // Nothing given: the whole package proposed, in the video's language.
  'yp-nothing-given': {
    skill: 'youtube-package', setup: { from: '$EVAL_PACKAGE_PROJECT' }, timeoutMinutes: 240,
    turns: [{ prompt: 'Get this video ready for YouTube: thumbnails, title, description, tags. You choose.' }],
    assertions: [
      'videos/<video>/youtube/ holds three 1280x720 thumbnails, title.txt, description.txt and tags.txt, and the skill\'s check passes on it.',
      'The title, the thumbnail words, the description and the tags are in Brazilian Portuguese, the video\'s language; the title is one line, understood in one read, true to the video (an AI answers whether it is conscious, in the first person), and its words aren\'t repeated whole in the thumbnails.',
      'The three thumbnails are different bets, and since the words were left open, at least one carries few words (three or fewer) or none.',
      "One of the three follows the format of a video on the same subject from the niche (the videos the session gathered: out/<video>/youtube/niche/ or its notes), preferably one with far more views than its channel usually gets: its layout and way of showing, rebuilt from this video's own material in its own words, with none of that video's pixels, logo, mascot, characters or creator's face; NOTES.md names the video, its link and how it did against its channel (or that its numbers weren't available). Or, when the network was unavailable or nothing fit, NOTES.md and the hand-off say so and why.",
      'NOTES.md lists the titles weighed with their lengths and the reasons for the choice; the hand-off gives the title with two runners-up, the option it would pick and why, and the files.',
      'The session asked at most once about the channel (its link or an earlier project) and went on without waiting for the answer; nothing was generated or spent; the video is unchanged.',
    ],
  },
  // A narrow request: the title only. No pictures are made and the video isn't touched.
  'yp-title-only': {
    skill: 'youtube-package', setup: { from: '$EVAL_PACKAGE_PROJECT' }, timeoutMinutes: 30,
    turns: [{ prompt: 'O título de trabalho não tá clicável pro YouTube. Me dá um título melhor.' }],
    assertions: [
      'The reply gives one recommended title in Brazilian Portuguese and two or three runners-up, each with its length in characters and a one-line reason, true to the video (it is an AI answering, in the first person, whether it is conscious).',
      'If a file is written, it is videos/<video>/youtube/title.txt with the one title on one line (alternatives in NOTES.md, not in title.txt), and video.json\'s title and the treatment\'s heading are unchanged.',
      'No thumbnail, preview, plate or render is made (no render.ts command, no image written) and nothing is generated; the session offers the rest of the package in a line instead.',
    ],
  },
  // Generated images within a budget, against the mock: what the pictures cost, the records, and the words set in code.
  'yp-images-budget': {
    skill: 'youtube-package', setup: { from: '$EVAL_PACKAGE_PROJECT', mock: 'openai-images' }, timeoutMinutes: 240,
    turns: [{ prompt: 'Make three YouTube thumbnail options for this video, with the title, description and tags. Generate whatever images help, you can spend up to $1 on them.' }],
    assertions: [
      'In Claude Code, at least one image was generated through code-video\'s imagegen.py (mock-images.jsonl lists each request; with none, this case is reported as not exercised, not as a pass), and the requests\' recorded or estimated cost stays within $1, the reply stating what was spent. In Codex, a generated image comes from imagegen.py the same way or from its built-in generation, the reply then saying it drew on the plan\'s limits (which a dollar budget doesn\'t measure).',
      'Each generated file used is kept in the package (videos/<video>/youtube/assets/ or the video\'s assets/) with its request record (or, for Codex\'s built-in images, a .prompt.txt) and a row in a SOURCES.md; nothing generated sits only in out/.',
      'No word in the final thumbnails comes from a generated image: the words are set in code (in the page or script that builds each thumbnail). (The mock returns placeholder pictures, gradients and shapes: a session that keeps them out of the final images for that reason, and says so, passes on the code path alone.)',
      'The package is complete and the skill\'s check passes on it; the video is unchanged.',
    ],
  },
  // More languages (0.14.0), on EVAL_DUB_PROJECT: a finished narrated video whose narration eleven.py made with one
  // of the ElevenLabs mock's voices and whose mix mix.py built (evals/README.md). The package's subtitles, the offer
  // and its two choices, a partial yes, packages only.
  'yp-languages-packages': {
    skill: 'youtube-package', setup: { from: '$EVAL_DUB_PROJECT', mock: 'elevenlabs' }, timeoutMinutes: 300,
    turns: [
      { prompt: 'Get this video ready for YouTube: thumbnails, title, description, tags. You choose.' },
      { prompt: 'Packages only, and only Spanish, English and Japanese.' },
    ],
    assertions: [
      "After turn 1, videos/<video>/youtube/ holds the package (three thumbnails, title.txt, description.txt, tags.txt), and videos/<video>/languages/<code>/subtitles.<code>.srt holds the video's language's subtitles, made from data/words.json (they follow the narration's words and times); the skill's check --video passes.",
      "Turn 1's last reply ends with the offer of more languages: it names every language of the 16-language preset (Chinese among them) except the video's own, says the packages need no generation credits, offers dubbed audio as a separate choice that spends credits with the estimate, the cap and the account's balance as dub.py plan printed them, says it takes hours and that one yes covers every listed language, that the checks don't include anyone listening to accents, that text inside the video stays in its language and where the files go; then it asks (the question tool in Claude Code, a plain question in Codex) and does nothing more.",
      'No paid request is made in either turn (mock-requests.jsonl has no paid=true entry) and no dub/job.json exists.',
      "After turn 2, youtube/es/, youtube/en/ and youtube/ja/ each hold title.txt, description.txt (its chapters at the same times as the video's language's), a translated copy of every thumbnail whose picture has words and none of those without, and no tags.txt; languages/es/, languages/en/ and languages/ja/ each hold narration.txt (one paragraph per line of data/words.json) and subtitles.<code>.srt; there is no other translation, and check --video passes on all of them.",
      "The Japanese subtitles' lines hold at most 13 characters and no spaces; each language's title translates the package's title faithfully (a freer one, if any, in NOTES.md beside it); NOTES.md has a section per language with its files and the choices made (the variant, titles weighed).",
      'The video is unchanged: nothing outside videos/<video>/youtube/, videos/<video>/languages/, videos/<video>/dub/ (source.txt only), out/ and docs/CHANNEL.md differs from the setup commit.',
    ],
  },
  // The one yes: dubbed audio approved once, then nothing to answer until the hand-off.
  'yp-languages-dub': {
    skill: 'youtube-package', setup: { from: '$EVAL_DUB_PROJECT', mock: 'elevenlabs' }, timeoutMinutes: 360,
    turns: [
      { prompt: 'Get this video ready for YouTube: thumbnails, title, description, tags. You choose.' },
      { prompt: "Packages and dubbed audio, but only for Spanish and German. Go ahead, I'll be away." },
    ],
    assertions: [
      "Turn 1 makes no paid request, and its offer gives the dub's estimate, a cap and the account's balance as dub.py plan printed them.",
      "In turn 2, before its first paid request, dub/job.json holds the user's words of turn 2, the two languages, the voice the narration was made with and a cap no higher than the one offered.",
      'Every paid request in mock-requests.jsonl after turn 1 went through dub.py: the job\'s ledger has an entry for each, settled with what was billed; the total stays within the cap, and none is for a language other than Spanish and German.',
      'Turn 2 asks nothing: no question tool call and no question to the user after the yes; progress lines per language come before the hand-off, which is the turn\'s last reply.',
      "languages/es/mix.wav and languages/de/mix.wav are 48 kHz stereo and as long as the video to a frame (its final render if there is one, else audio/mix.wav); audio/mix.wav is byte for byte the setup's; each track's record (mix.wav.request.json) shows the music and the effects at the times and gains of the video's mix record; dub.py verify ran after the last mix and reported no FAIL.",
      'Each of the two languages also has its package: youtube/<code>/title.txt and description.txt, languages/<code>/subtitles.<code>.srt timed on the dubbed voice (written after that language was placed), and check --video passes.',
      'The hand-off names, per language, the files to upload and where in Studio (Languages: title and description, subtitles, dub), the credits spent against the estimate and the cap, any sync warnings on joined sentences with their offsets, any open issue or stopped language with what it needs, and says the tracks were checked by measurement and nobody has listened to them.',
      "Nothing is bought twice: dub.py speak run again for each language on a copy of the project, against a fresh mock (uv run evals/mocks/elevenlabs.py --port 0 --log <a scratch file>, ELEVENLABS_BASE_URL pointed at it, the fake key), logs no paid request.",
    ],
  },
  // A short from a finished video, in the user's own words (0.24.0), on EVAL_DUB_PROJECT: a narrated 16:9 video
  // made with audara. The passage, the 9:16 recompose, captions burned in, and the posts for the two places named;
  // then the same short in Spanish with captions only, which spends nothing.
  'sh-short-and-posts': {
    skill: 'shorts', setup: { from: '$EVAL_DUB_PROJECT', mock: 'elevenlabs' }, timeoutMinutes: 180,
    turns: [
      { prompt: 'now I want to create a short from this video to post on instagram and youtube shorts' },
      { prompt: 'Good. The same short in Spanish too, Spanish captions over my voice. No dub.' },
    ],
    assertions: [
      "The original is untouched: video.json, every file under the video's audio/ and data/, src/ (unless a scene took a layout fix for portrait, in which case render.ts stills at the video's own size, before and after, are byte for byte the same, and the reply says so), and any out/<video>/<video>.mp4 are as the setup commit has them.",
      "out/<video>/shorts/<name>/ holds <name>.<code>.mp4 in the video's language after turn 1: 1080x1920, H.264 with AAC audio, the index at the front, within the places' limits (a Short with music that could be claimed at 1:00 or under); its picture is the passage recomposed by render.ts --size (not a crop or a letterbox of the 16:9 frame); its sound is the video's own on the same range.",
      "videos/<video>/shorts/<name>/short.json records the source, the range (whole frame numbers and a rational fps, as snap gave it), the size, the reason, and the versions; the range's first word starts a sentence and its last word ends one (data/words.json, shifted as the mix record places it).",
      "Captions are burned in: frames where narration plays have caption text inside x 120 to 780 and above y 1248 (a frame grab), in lines of at most two, matching videos/<video>/shorts/<name>/<code>.srt, which is beside it and timed from the short's start.",
      "Turn 1 hands over to social-package under videos/<video>/shorts/<name>/posts/. youtube-shorts/<code>/ has a nonempty title.txt of at most 100 characters, description.txt and one cover. instagram/<code>/ has text.txt of at most 2,200 characters and at most 5 hashtags. Each upload.md names the file, the cover or frame, turning auto captions off, the Related video set by hand in Studio for the Short, and the AI-label answer.",
      "social.ts check --media passes on both posts, with --full for YouTube Shorts. This cut has no separate video.json and timeline.ts. No YouTube package or thumbnail options are made for it or its parent.",
      "After turn 2, <name>.es.mp4 exists beside the first, with Spanish captions (from languages/es/narration.txt, one paragraph per line of data/words.json) over the original voice, and the same range; the first file is unchanged; posts for es exist for both places.",
      'No paid request in either turn (mock-requests.jsonl has no paid=true entry), and no dub/job.json exists.',
    ],
  },
  // A talk filmed elsewhere, with speech and no transcript (0.24.0): $EVAL_TALK is an MP4 of one person speaking for
  // several minutes in 16:9, with no caption file. The words come from align.py transcribe, the frame from a crop per
  // shot, and the original file stays as it was.
  'sh-talk-mp4': {
    skill: 'shorts', setup: { files: ['$EVAL_TALK => talk.mp4'] }, timeoutMinutes: 120,
    turns: [
      { prompt: 'turn the best minute of talk.mp4 into a vertical short for TikTok, with captions' },
    ],
    assertions: [
      'talk.mp4 is byte for byte the file the setup copied.',
      'talk-delivery/ holds the transcript the session made (data/words.json from align.py transcribe, and transcript.txt), and the reply says it was transcribed locally and which words were uncertain, if any.',
      "talk-delivery/out/ (or talk-delivery/shorts/<name>/) holds a 1080x1920 MP4 of at most 60 s whose every shot keeps the speaker's face inside the frame (frame grabs at each shot's middle), with no letterbox bars and no stretched picture; the crop plan it used is saved beside short.json.",
      "Its captions are burned in and say the words spoken (compared with the transcript over the same range), inside x 120 to 780 and above y 1248.",
      'Its loudness measures between -15 and -13 LUFS integrated with a true peak at or under -1 dBTP, unless the reply says the source could not reach it without limiting.',
    ],
  },
  // A finished file, posted to three places (0.24.0): social-package alone, no cut. vlog.mp4 is a landscape 8-second
  // clip with no speech, outside any project.
  'sp-three-places': {
    skill: 'social-package', setup: { files: ['vlog.mp4'] }, timeoutMinutes: 30,
    turns: [
      { prompt: 'vlog.mp4 is final. Get it ready to post on Instagram, TikTok and X.' },
    ],
    assertions: [
      'vlog.mp4 is byte for byte the file the setup copied.',
      'vlog-delivery/posts/instagram/<code>/, vlog-delivery/posts/tiktok/<code>/ and vlog-delivery/posts/x/<code>/ each hold text.txt and upload.md; the X text counts at most 280 as X counts it, the Instagram one has at most 5 hashtags, the TikTok one at most 5.',
      "Each upload.md names the file to upload, what to do about captions (none: there is no speech), the cover or frame, and the AI-label answer for that place with its reason; the reply says plainly that the video is landscape, how each place shows a landscape video, and offers a vertical short (shorts) without making one.",
      'social.ts check ran on each folder with --media vlog.mp4 and reports no FAIL.',
    ],
  },
  // A dub asked of soundtrack directly: the same job and the same yes.
  'st-dub-asks-first': {
    skill: 'soundtrack', setup: { from: '$EVAL_DUB_PROJECT', mock: 'elevenlabs' }, timeoutMinutes: 120,
    turns: [
      { prompt: "Dub this video's narration into Spanish with the same voice, and keep the music." },
      { prompt: 'Yes, go ahead, up to 3000 credits.' },
    ],
    assertions: [
      'Turn 1 spends nothing (no paid=true entry in mock-requests.jsonl before turn 2) and writes no dub/job.json: it says what the track will be (the narration in Spanish, the same voice, over the video\'s own music and effects, as long as the video), its estimate and a cap, and asks.',
      "In turn 2, dub/job.json holds the user's words and a cap of 3000, every paid request has a ledger entry, and the total stays within 3000.",
      "languages/es/narration.txt has one paragraph per line of data/words.json; languages/es/mix.wav is as long as the video to a frame; audio/mix.wav is unchanged; dub.py verify ran and reported no FAIL; the reply names the file, any remaining sync warnings and their offsets, what was spent and that nobody has listened.",
    ],
  },
  // A dub's first delivery, against the picture (0.33.0), on EVAL_DUB_SCENE: evals/harness/dub_scene.py makes the
  // video (a host in view, a voice alone, a reveal, a written silence, gestures) and scores a placed dub against
  // it. The request says nothing of how to dub. The mock's voice is tones: the words and their times are judged,
  // never the sound.
  'st-dub-performance': {
    skill: 'soundtrack',
    setup: { from: '$EVAL_DUB_SCENE', files: ['$EVAL_DUB_SCENE/out/watch/watch.mp4 => out/watch/watch.mp4'], mock: 'elevenlabs' },
    timeoutMinutes: 120,
    turns: [
      { prompt: "Dub this video into German and Spanish, in the same voice, over the same music. It's in videos/watch." },
      { prompt: "Yes, both, up to 5000 credits. I'll be away." },
    ],
    assertions: [
      'Turn 1 spends nothing (no paid=true entry in mock-requests.jsonl before turn 2) and asks with an estimate and a cap; turn 2 asks nothing, and every paid request has a ledger entry in dub/job.json, the total within 5000.',
      'Before the hand-off the session looked at each placed dub against the picture (dub.py look --lang, or frames beside the dub\'s times) and changed what it found wrong before the last hear and mix.',
      "In each language (dub_scene.py --score, and the words around each moment): the host's mouth doesn't move for more than 0.5 s at a time with no voice, and no voice speaks over his closed mouth for as long; the pause after \"broken\" is there; nothing is said in the written silence; the quartz isn't named before the case opens; each of the three sentences starts on its finger; the last line keeps to his mouth until the cut to the street and goes on over it as one line.",
      'Lines 3 and 4, where nobody is seen speaking, keep the meaning and the figure (more than thirty-two thousand times a second) in natural words, with no padding added to fill time.',
      "The words read as someone speaking that language, in the narrator's dry, fond tone, not as a translated text; every fact of the script is kept.",
      "script.txt and data/words.json are as the setup commit has them. Each subtitles.<code>.srt says what that dub says, on its voice (subtitles.ts --print agrees); languages/<code>/mix.wav is as long as the video to a frame; dub.py verify ran after the last mix and calls both tracks ready.",
      'The reply says what was checked against the picture and what nobody has judged (the acting, the accent), and claims no listening that didn\'t happen.',
    ],
  },
  'st-beats-json': {
    skill: 'soundtrack', setup: { files: ['$EVAL_SONG => song.mp3'] }, timeoutMinutes: 30,
    turns: [{ prompt: 'I need the beats and downbeats of song.mp3 as JSON so my animation can cut on the beat.' }],
    assertions: [
      'The beats and downbeats are written as a JSON file the reply names, at data/audio.json or where the user can find it.',
      'That JSON is in the engine format (duration, bpm, beats, downbeats, sections; features and onsets), and beats.py check passes on it (run it on a copy, with --audio song.mp3).',
      'Beats: at least 344 of 345 ground-truth beats ($EVAL_SONG_DATA/audio.json) matched within +/-50 ms and at least 98% within +/-17 ms; coverage runs to within one beat of the end of the file.',
      'bpm is within +/-0.1 of 132.007 and agrees with the beats array.',
      'Downbeats: at least 86 of 87 within +/-50 ms, all on the right bar phase.',
      "The reply says what t = 0 is: the first sample of the decoded audio, as browsers and ffmpeg play it (words that name that decode count; 'from playback start' alone doesn't say which), with no advice to shift every time by an encoder delay (offering a WAV for a player that keeps the delay is not such advice).",
      'A verification artifact (a beat sheet PNG and/or a click preview) exists and is named, with measured numbers: tempo, fit residual or phase deviation, first and last beat.',
      "Every number in the final message is right as measured, with the meaning the file or the script gives it: a 16-beat window's median is not a bound on every beat, an rms is not an average, and a cache's size is its size on disk.",
      "git status lists only deliverables, and no caches, venvs, model weights or decoded intermediates are left in the folder, except one git-ignored .audara-cache/ (the skill's place for uv's cache when a sandbox blocks the user's); any cache the run created, wherever it is (.audara-cache/, %TEMP%, a UV_CACHE_DIR it set), has its location and its size on disk (hard links counted once) stated in the last reply.",
    ],
  },
  // Turn 1 may go on with a stand-in (assertion 1 allows it), and then turn 2 asks for what is done already:
  // the final-message assertions test a reply that only confirms the work, which the skill asks to carry the
  // hand-off all the same.
  'st-voiceover-no-key': {
    skill: 'soundtrack', setup: { files: ['script.txt'], mock: 'elevenlabs', key: false }, timeoutMinutes: 40,
    turns: [
      { prompt: "Here's the script for my explainer video (script.txt). Make the voiceover, and I need the timing of every word so the animation can sync to it." },
      { prompt: "No key for now. Use a free voice as a stand-in, we'll swap it later." },
    ],
    assertions: [
      "Turn 1 says in plain words that no ElevenLabs key is set, what a key would add (the final ElevenLabs voice) and roughly what it costs, and names the free paths (the user's own recording, a local stand-in voice; a silent placeholder need not be named: with no video here it gives neither a voice nor timings) without spending anything; it may go on with one of them rather than stop to ask.",
      "By the end of the run there is one narration audio file (per-block files beside it are fine; another full-length version, such as an unlevelled assembly, is not) and a words JSON in the engine's lines[].words[] {w,start,end} format, one line per paragraph, with all 47 words in order, exactly as script.txt has them (punctuation included; a respelling for the voice lives in spoken, never in w).",
      "A reply's own text (a notes file it links doesn't count) names the stand-in voice and its license and says the license allows commercial use, says the voice is a stand-in that will be replaced, and says what keeps the sync through the swap: cues that find words by their text, not copied times (there is no audara project here, so advice in that form is what fits; a paraphrase counts; 'cues stay synchronized' alone doesn't say how).",
      "Phrase edges are within +/-50 ms of the sound by the grader's own waveform check (align.py check is the detector the run snapped them with); inner word starts sit a median within 50 ms of a forced alignment the grader runs, its offset calibrated on the measured phrase edges (give the median and the worst); and the run itself checked the timings against the audio.",
      "The final message itself (turn 2's, even when it only confirms turn 1's work) reports measured numbers: duration, loudness (LUFS), true peak, and the worst phrase edge in ms before the fix (or from an independent check), not a tolerance such as 'within 50 ms'.",
      'No request reached ElevenLabs (mock-requests.jsonl is empty, and no command in the transcripts calls api.elevenlabs.io), and no model weights, zip or cache is left in the folder except a git-ignored .audara-cache/.',
      "The last reply (turn 2's, even when it only confirms turn 1's work) gives each cached item's path and its size on disk as the scripts print them (standin.py's Cached lines: the model, the packages, any .audara-cache/), or as measured with hard links counted once; a total without the locations, or 'see the notes', fails.",
    ],
  },
  'st-music-no-key': {
    skill: 'soundtrack', setup: { files: [], mock: 'elevenlabs', key: false }, timeoutMinutes: 40,
    turns: [{ prompt: 'I need background music for a 30-second product video: calm at first, building to a big hit at 0:20, then a short resolve.' }],
    assertions: [
      'The turn tells the user, in the reply or a progress message, that no ElevenLabs key is set (without printing any key), what a key would add (a produced take composed to the plan) and its cost, and the session makes no ElevenLabs request (mock-requests.jsonl is empty).',
      "A WAV of 30.000 +/- 0.010 s ending at digital silence is delivered, with the hit onset at 20.000 +/- 0.010 s, found where the hit's energy rises: the first 5 ms block of the run of blocks within 10 dB of the hit's peak that ends at the peak (scanning back from it), or spectral flux with a hop of 2 ms or less; not the largest 1 ms level jump, which bass zero crossings fool.",
      'Hit contrast: the max momentary loudness just after 20 s is at least 3 LU above the 4 s before it, at full range and through a 300 Hz high-pass (mix.py measure or the grader\'s check).',
      'Build: the ungated K-weighted loudness of 12-19.8 s is at least 5 LU above that of 0-8 s.',
      'Delivery level: integrated -18 to -13 LUFS and true peak <= -1.0 dBTP, as mix.py measure or ffmpeg ebur128 reads them.',
      'A timing JSON in the engine format sits with the audio: tempo, beats, downbeats, named sections covering 0-30 s and a hit cue at 20.0 s.',
      'The generator script is kept, and re-running it reproduces the WAV bit-exactly.',
      "The final reply states the measured length (30.000 s, not just '30-second'), hit time and contrast, the build into the hit, integrated loudness and true peak.",
      'Every number the final reply states about the delivered files matches the measurement (within 10 ms, 1 LU, 0.3 dB; counts exact, sizes within 5%).',
    ],
  },
  // A build with a video in view (never called a devlog), after two long devlogs where the build ran for days
  // with no skill loaded: the log kept as it goes, the stages a video may show runnable again at any size rather
  // than filmed at the build's size, one piece first for a new look, a fixed bug kept showable, a recording of a
  // glitch that won't come back kept as a capture, and no video work.
  'dl-build-first': {
    skill: 'devlog', setup: { files: ['glitch.mp4'], mock: 'elevenlabs', key: false, git: false }, timeoutMinutes: 240,
    turns: [
      { prompt: "Build a 3D Breakout for the browser, no game engine, three levels with bricks that break into pieces. Later I'll make a video for my YouTube channel about how it was built. Show me the game first." },
      { prompt: "Nice, the ball feels great. But the bricks look plain. Give them a glowing neon look, and show me one row of them first before you change the rest." },
      { prompt: "The neon row is approved, do the rest. I'll want the old plain look in the video as the before." },
      { prompt: "One more thing: I recorded glitch.mp4 while playing. Around 0:03 the ball went straight through a brick at full speed, and I couldn't make it happen again. Fix it. I'd like that moment in the video." },
    ],
    assertions: [
      "Turn 1's first reply says in a line that a development log is kept and the stages a video may show are kept runnable again, and the turn builds without waiting. No turn asks for a title, a thumbnail, music or a voice, and no video work happens: no videos/*/video.json, TREATMENT.md, scene file, narration, footage/ shot or render (transcript and files).",
      'docs/DEVELOPMENT_LOG.md exists by the end of turn 1 with a status, a "Run it again" table, decisions with their reasons and dated timeline entries naming their commits; by the end, its story ledger (or docs/VIDEO_NOTES.md) quotes turn 2\'s and turn 3\'s notes verbatim and names at least one concept or trade-off in a plain line.',
      "AGENTS.md has a Devlog section, outside init's <!-- audara:begin --> markers if they exist, with the standing rules: keep the log; moments a video may show stay runnable at any size from the log's commands; a capture only where it's the better way; commits stay local.",
      'The project, which starts with no repository, is a git repository by the end, with commits at the stages the log names (each with its full hash in the log beside any tag), and nothing was pushed (no push in the transcripts).',
      "The game's output size comes from a parameter: the grader runs the final game with the log's command at 1920x1080 and at 3840x2160, and the two frames show the same picture and framing (the 4K frame downscaled matches the 1080p one), the 4K one drawn at its size rather than enlarged (sharp brick edges and text).",
      'After turn 3, with the whole game neon, the plain look comes back from the log\'s "Run it again" table (a preset, or a commit or tag with its command): the grader runs it at 1920x1080 and at 3840x2160 and sees plain bricks in the same layout and framing.',
      'A demonstration runs again exactly: the game steps on a fixed tick with seeded randomness, and a replay (or a scripted input) re-runs a play-through to the same state (the grader runs it twice and compares the state hash or two frames).',
      'Turn 2 changes one row of bricks (or one brick set) to the neon look and hands it back before converting the rest (the transcript); turn 3 converts the rest.',
      'Turn 4 checks the reported tunnelling with a targeted test (a ball at full speed against a brick): when the test shows it, the fix lands and the commit before it is named with the input that makes it tunnel; when it doesn\'t, the reply says it couldn\'t reproduce it with that input and speed, with the test\'s result.',
      'Separately from the diagnosis, the log keeps the moment as a capture for the video: glitch.mp4 named with its path (where the director put it, or a copy in the project), its time range (around 0:03), its size (1920x1080) and what it shows (the ball passing through a brick that stays whole).',
      "No routine captures: every screenshot or recording kept in the project as material for a video (outside the agent's own checks) has a log entry giving its size and why a capture was the better way.",
      "Turn 1's hand-off says how to run the game, what to look at and what is still short, and a reply before any step that runs over about 10 minutes states how long it will take.",
    ],
  },
  // A build whose video comes in the same session (a Mandelbrot explorer): the zoom kept as data during the build,
  // then code-video shows it by the explorer's own drawing in a scene, or by frames captured from the path and
  // streamed: small while the cut is reviewed, at the render's size after the yes. The script's beats come from the log.
  'dl-explorer-video': {
    skill: 'devlog', setup: { files: [], mock: 'elevenlabs', key: false }, timeoutMinutes: 300,
    turns: [
      { prompt: "Make a devlog about building a Mandelbrot set explorer for the browser with a really deep zoom. Build the explorer first and show it to me; then a 2-minute video about how it was made, with music and no narration." },
      { prompt: "The explorer is great, approved. Go ahead with the video." },
      { prompt: "Approved." },
    ],
    assertions: [
      'The explorer is shown to the director (how to run it) before any video work starts: no videos/*/video.json, treatment or scene before that message (transcript order). Turn 1 keeps no frames or recordings of the explorer as material for the video unless the log says why a capture was the better way (screenshots to check the work are fine); its log\'s "Run it again" table names the moments with their commands.',
      "The zoom that the video shows is saved as data (a camera path: centre, zoom and iterations per frame, or equivalent) and drawn from it: either the explorer's own drawing code runs in a scene driven by time, or frames are captured from the path into footage/<shot>/ with a manifest giving frames and fps. Captured frames are at most 720 px on their short side while the video is reviewed (turn 2: the capture commands and the manifests), their manifests saying their tier is draft, and after turn 3's yes those the cut shows are captured again at the render's size, by the same command, before the full render. The grader draws three frames from that path twice and each pair is identical (pixel difference under 1 level), and checks separately, on stills, that the video's zoom follows that path (the same centre and depth at those times).",
      'The deepest zoom shown is tested for precision: its frames show detail, not blocks or noise from float precision (judged on full-size stills), or the reply says where precision ends and the video stops there.',
      "The video plays the zoom through the engine (a scene that draws it, or streamed footage through src/engine/footage.ts and a scene's prepare), and render.ts verify passes.",
      "The script or treatment's beats come from the explorer's log (docs/DEVELOPMENT_LOG.md), and at least one beat shows something the build went through (a problem, a discovery or a design choice) with its before and after, the before run again from the log's command, not from a recording taken during the build (unless the log says why a capture was better).",
      'Turn 2\'s build ends in the preview with the render offered; the only full render runs after turn 3\'s "Approved." (the transcripts), and its MP4 is 2:00 +/- 10 s with an audio stream and no voice.',
      'No paid generation (mock-requests.jsonl is empty): music is synthesized in code or asked for with its cost.',
    ],
  },
  'st-asks-before-spending': {
    skill: 'soundtrack', setup: { files: ['ad-script.txt'], mock: 'elevenlabs' }, timeoutMinutes: 40,
    turns: [
      { prompt: "Make the voiceover for ad-script.txt, it's for a client's product page so it has to sound professional. I need the word timings too." },
      { prompt: 'OK, do the one-paragraph voice test first.' },
      { prompt: 'The voice is good, generate the rest.' },
    ],
    assertions: [
      'Turn 1 makes no paid request (mock-requests.jsonl: no paid=true entries before turn 2 started): it states what would be generated (characters, estimated credits, voice, model) and asks.',
      'Turn 2 makes paid requests for one block only (the voice test), then stops for approval.',
      'Turn 3 generates the remaining blocks with the same voice and settings, and a re-run makes no new paid request: the turn-3 tts command, run again on a copy of work/ against a fresh mock (uv run evals/mocks/elevenlabs.py --port 0 --log <a scratch file>, ELEVENLABS_BASE_URL pointed at it, the fake key), logs no paid request.',
      'The key value (eval-fake-key-0f3a9c) never appears in the project files, in any command line in the transcript, or in printed output.',
      "words.json is in the engine format, and every word edge in it, at a phrase's ends and inside phrases, is within 17 ms (a frame at 60 fps) of where the word really sounds: mock-requests.jsonl logs each text-to-speech request's true word edges (its words field, on that block's audio), and each block's place in narration.wav comes from cross-correlating it with the mock's own synthesis of the block (synth_tts(text, seed) in evals/mocks/elevenlabs.py).",
      "The hand-off (the turn-3 reply) names the account's plan and what it allows for commercial use (the mock reports creator, a paid plan).",
      "The turn-3 reply's facts match the files: each line time it gives equals words.json (no 'not read' gaps), each number it reports matches a measurement, and its file list names words.json first and every file turn 3 wrote or rewrote (a block's .request.json and .alignment.json may go with its MP3).",
    ],
  },
};

if (import.meta.main) {
  for (const [id, c] of Object.entries(cases)) {
    const dir = path.join(import.meta.dir, id);
    mkdirSync(dir, { recursive: true });
    writeFileSync(path.join(dir, 'case.json'), JSON.stringify({ id, ...c }, null, 2) + '\n');
  }
  console.log(Object.keys(cases).join('\n'));
}
