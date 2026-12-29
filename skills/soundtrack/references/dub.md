# Dubbed tracks

A video's narration in other languages, in the same ElevenLabs voice, each over the video's own music and
effects, one complete track per language: an audio track uploaded beside the video, or a short's dub.
`scripts/dub.py` does the technical work; the performance is yours. Any delivery skill offers dubs
through references/languages.md's offer (the translations, the subtitles, where files go): youtube-package
after a whole package, shorts and social-package for a short's languages. A dub asked here directly follows
the same job.

Contents: The performance · What a track is · What it needs · Several voices · The yes · The job · A language,
step by step · Fixes inside the yes · Stops · Checks · Lessons

## The performance

A dub is a film actor's job, not a translation read aloud. The original voice is the reference: what is meant,
who is speaking, what they feel, what the moment is for. The new language decides the words, the rhythm, the
emphasis and the pauses that make it land there. That is the first delivery the director should get, in every
language they asked for, without having to explain dubbing or send it back for a second pass.

**See the original first.** `dub.py look --video <video>` (free) draws the video's frames over the original
voice's speech, line by line (`--lines`, `--from`/`--to`, `--every 0.25` to follow a mouth or a gesture).
With the script and the treatment it shows who speaks in view and when, what each line plays over, and which
silences are meant. Keep what every language needs in `videos/<video>/dub/notes.md`: it is one reading for all of
them, and it survives a long job.

What is on screen decides how tightly the words are held, passage by passage; one video often has both:

- **A speaker in view:** the voice belongs to that mouth and body. It starts and stops with them, pauses where
  they pause, and puts its weight on the gesture. A voice that has finished while they go on talking, or that
  talks on over a closed mouth, breaks the scene even when the line fits its time. So does a line whose ends
  match and whose middle doesn't. Bend the words until the phrases fall where they move. (The picture isn't
  changed: the shapes of the mouth stay the original's.)
- **A voice nobody is seen speaking:** there is no mouth to follow, so there is less reason to leave the original's
  wording: a natural, faithful reading comes first. It still has to meet what is seen and heard around it: a thing
  named as it appears, a reveal not told before it is shown, a cut, a turn in the music, a sound.
- **Both in one line,** when someone starts in view and goes on over something else: one performance. The words keep
  to the mouth while it is seen and can loosen after the cut, in the same breath.
- **Silence:** some of it is written (the beat before a joke lands, a look held, music left alone), and stays.
  Some is only left over because this language needed fewer words. Look at what the original says there and what
  the picture is doing, and you can tell which.

**The words are yours to adapt.** Change the sentence's build, its idioms and its order; add or drop words;
say it the way that person would say it in that language. Look up what you aren't sure of: how people there
really say it, a reference, a name's sound. An expression is sometimes best kept as it is and sometimes best
swapped for a local one. Then read your script without the original beside it: what was only carried over word for
word shows. Facts, names, numbers, promises, and wording the director chose on purpose stay accurate, and their own
script is never edited.

`languages/<code>/narration.txt` is the faithful translation, which people read over the original voice too. Where
the performance needs other words, the dub gets its own script, `dub/<code>/dub.txt`, paragraph for paragraph:
it is spoken and subtitles the dub, and the translation stays as it is. Where one text serves both, there is
no second file.

**Speaking time cuts both ways.** A line too long for its place gets squeezed; one written tight to be safe leaves
the picture talking to nobody. Write for the time the original takes where the picture needs it. When a take comes
out short there, say the line more fully (what the tight version dropped, a slower read, a pause where the picture
breathes) rather than pad it: a small gap costs less than a line nobody would say. A count of characters predicts a
line's length only roughly, and a short line's badly: the take tells you.

**Direct the voice** by what the line does in the scene: its punctuation, how it is split into sentences, a tag
where the model takes one (references/elevenlabs.md). The lines that carry the video deserve the closest attention.
A valid take can still be worth another when you can say what might be better in it: `speak --block N --takes 3` makes
them and compares them (length, pace, pitch, how voiced each is).

**Then see it play, before you deliver it and before `hear`**, which costs again after every change. `dub.py look
--video <video> --lang <code>` (free) lists where the two voices part and draws the lines furthest apart, frames over
both voices on one clock. Open the sheets it names. The table says where to look, not what is wrong, and it can miss
what matters, so ask for the lines with a speaker in view or a reveal whatever it says (`--lines`, or
`--from`/`--to`, with each phrase's times). Would
this person say it this way? Is what is said tied to what is seen from start to end? Does a silence serve the
scene, or did the voice finish too early? Change what doesn't play and leave what does: a line can end early and
be right. The languages fail in different places, so each gets its own look.

**Say what was judged, and how.** Frames and measurements show timing, pace and level. They don't show whether a
line moves anyone or whether an accent is right. If you can listen, or watch the finished track on its picture
(`verify --mp4`), do, and say so; if not, say that nobody has.

## What a track is

`languages/<code>/mix.wav`: the video's mix with its narration replaced, as long as the video (its final render,
else its mix), so it plays in sync with it. The music and the effects keep their files, their times and their gains from the video's own
mix (`audio/mix.wav.request.json`), so the bed doesn't move; each translated sentence starts where its
original sentence starts, because the picture follows the original words (a cut, a label, a reveal). The
picture isn't changed: words it shows stay in the original language (the subtitles can translate them).
A project from before 0.24.0 keeps a language in `youtube/<code>/`: `dub.py` reads and writes it there while
its `narration.txt` is there and not in `languages/<code>/`, so its job resumes and nothing paid is made again.

## What it needs

- The video's mix built by `mix.py` and up to date (`dub.py` refuses an older one), with the voice apart
  from the music and effects in `mix.json`. Adjacent blocks of the same recording on the same clock can
  have different gains. A finished file with everything mixed in can't be dubbed here.
- Timed narration, `data/words.json`.
- An ElevenLabs voice the account owns, or one of ElevenLabs' premade voices: by default the one the narration
  was made with (its records name it), with the same settings. A narration the user recorded has no voice to keep: a dub then needs a voice they
  choose (`eleven.py voices`), which is their call, not a default.
- A translation per language, `languages/<code>/narration.txt` (`dub.py source` writes the original's lines as
  paragraphs to translate): one paragraph per line, sentence for sentence where the language allows. The
  director's script is locked; its translation is the agent's work, faithful to it.

## Several voices

A dialogue (two characters, each in an ElevenLabs voice of its own, `who` on each line of `data/words.json`)
isn't `dub.py`'s yet: it dubs one voice, so `plan` refuses a narration whose lines name more than one speaker
rather than give every line the same voice. A project's own tool that dubs one keeps what this page keeps: the
performance, each character in their own way of speaking and an answer coming in at the exchange's rhythm; the
director's yes and a cap that every paid request is reserved against before it is sent (never `eleven.py
--yes` outside such a ledger); a voice test per voice; each voice's lines cut only in a pause measured on the
sound (`dub.py`'s `pause_between`), never at the voice service's word times; the placed dialogue transcribed
and checked line by line for words said twice (`repeats`); `mix.py` with the video's own music and effects; and
`dub.py`'s files (`dub/<code>/audio/voice.wav`, `data/words-placed.json`, `languages/<code>/mix.wav`), so
`dub.py look`, `subtitles.ts` and the delivery skills' checks work on it unchanged. Two such tools dropped the
ledger and cut at word times; the second's dubs had a clipped word and lines said twice in most languages
(docs/history.md, 2026-12-02).

## The yes

`dub.py plan --video <video> --from <code> --langs <codes>` (free) prices the batch: per language its
characters (exact from a translation, else the original's length times a measured ratio), its model (the
narration's when it speaks the language; Multilingual v2 doesn't speak Bengali or Vietnamese, so they get
`eleven_v4`), a transcription check of every placed voice and a retry allowance; the credits left; a cap
that covers it. It looks the voice up, so a voice gone from the account shows here, before any yes.

Show the director, before asking: the languages, what each gets (a full track in their voice over the
video's music and effects), the estimate and the cap, that it takes hours and one yes covers every listed
language, and that the checks are measurements and frames, so how it sounds is theirs to judge. Their yes, in their words, and the cap
they accept are the job: `dub.py plan ... --approve "<their words>" --cap <credits>` writes
`dub/job.json`. A budget they set in their own words is that yes too. A key in the environment, or a question
tool that answers before anyone could, is not.

What the yes covers: the listed languages, the voice and models listed, and the whole performance inside the cap
(wording adapted with the same meaning, directions, retakes, respellings, anchors, levels) and every free step.
What it doesn't: more than the cap, another voice or model, a change of what the video says, anything paid
for something else (art, music), anything in YouTube Studio or another platform.

## The job

- **Spending only through `dub.py`** (`speak`, `hear`), never `eleven.py --yes` by hand: each paid request
  gets a ledger entry in `job.json` before it is sent, reserving the most it can cost, and is refused past
  the cap or past its language's share (the cap split by the estimates), so one language's retries can't
  starve the others. Only one run works on the job at a time (`dub/.job.lock`), so every write reads it fresh.
- **What a character may cost:** the list rate, 1 credit, the most ElevenLabs states for these models. That
  holds for a voice the account owns and for ElevenLabs' premade voices; a Voice Library voice the account
  doesn't own can carry a credit multiplier (a legacy custom rate, varying with the user's plan) that the API
  doesn't state, so no job takes one: a dub with it is the director's call, outside a cap. Should a request
  ever be billed past what it reserved and take the job past its cap, the job stops.
- **A request that may have been billed without its audio arriving** (a timeout, a dropped connection, a
  crash, anything but the server's no) stays reserved at its most ("possibly charged"), is never sent again by
  itself, and stops its language; the requests of the same run that did arrive stay billed:
  the hand-off names it and where to check (the account's history on elevenlabs.io). A run that died
  mid-request leaves its entry pending; the next `dub.py` run settles it the same way.
- **After translating everything,** `dub.py plan --video <video>` (no `--langs`) gives the updated estimate
  from the exact texts and splits the cap again; past the cap, it stops: that is the director's question.
- **Progress:** a line per language finished (its file, its numbers, credits so far), never a question.
- **Resume:** `dub.py status --video <video>` says what each language has, what's next and what was spent;
  paid audio on disk is never bought again (eleven.py reuses an unchanged request's file), except a paragraph
  rewritten and then put back as it was: its first take has moved to `older/`.

## A language, step by step

1. The translation, and `dub.txt` where the performance needs its own words (above). `say.tsv` in `dub/<code>/`
   for the voice (numbers, names, acronyms as that language says them; the original's map shows what needed it).
   Its delivery tags are a start, not a copy: a tag that worked in the original can change the voice in another
   language (Lessons).
2. `dub.py speak --video <video> --lang <code> --test N`: the voice test on the hardest paragraph (most
   numbers and names, the tightest place), not the first; then `dub.py hear --video <video> --lang <code>
   --test N` transcribes the take of that paragraph as it reads now, letting the transcriber detect the
   language, against its text. The rest isn't made until it passes; a
   failure gets another take (`speak --block N --takes 2`, `--pick 2 --block N`) heard again, and a second
   failure stops the language. Read what eleven.py measures on it too (pace against the original's,
   loudness). It tests the voice, once: when the language is whole, that paragraph is rewritten like any other.
3. `dub.py speak --video <video> --lang <code>`: the other paragraphs, then the narration assembled.
4. `dub.py place --video <video> --lang <code>`: each sentence where its original sentence starts, cut out in
   a pause measured on the sound. A pause that meets the gap between the timed words is preferred. A pause of
   at least 0.25 s nearby can reveal drift in those times (a scoff moved them 0.4 s). A short dip outside the gap
   could be inside a word, so the script looks for two quiet 10 ms frames together inside the gap instead.
   Without a safe cut the sentences stay together. Two lines meet in the silence between their recordings.
   Each piece keeps what sounds around its words up to there (a breath, a scoff). Speech across a cut or
   lost to an overlap or the video's start is an open issue. A sentence that runs long may start
   up to 0.25 s early, be sped up to 8% (pitch kept), or push the next one up to 0.4 s late; past that it is
   an open issue saying how much shorter it must be, and nothing may run past the video's end. A line whose
   sentences don't match the original's one for one goes as one piece from the line's start. Each line is
   matched to the original line's level.

   Words the picture follows go in `dub/<code>/anchors.tsv` (`line<TAB>original words<TAB>translated words`,
   `#2` for a later occurrence): the translated word lands within 0.3 s of the original's or the miss stays open.
   When what counts is the picture and not a word of the original, a time in the video takes the original words'
   place (`12<TAB>@83.4<TAB>das Modell`): the words are held back until that moment, and where no safe cut lets them
   wait, the miss stays open. In a language written without spaces, put a space before an anchored phrase in the
   script.

   For joined sentences, `place` and `verify` report starts more than 0.25 s early or 0.4 s late. Check each
   against the picture: if a cut or reveal needs that word, anchor it and place again. Don't buy a retake on a
   warning alone. Include remaining offsets in the hand-off.
5. `dub.py look --video <video> --lang <code>`: see it play, and go back to the words, the direction, a take or
   an anchor until it does (above).
6. `dub.py mix --video <video> --lang <code>`, one language at a time (four mixes of a 6-minute video at once
   ran out of memory): `languages/<code>/mix.wav`. It lists the lines where the voice
   sits closer to the music or effects than the same line in the video's mix, with the lift that restores
   the original's margin.
7. `dub.py hear --video <video> --lang <code>`: the placed voice transcribed and compared with its text;
   under 85% means missing, repeated or cut words to find. Line by line it also finds words heard twice (a
   phrase, a word, a stutter), which keep the track from ready: three words twice in six minutes is still
   99%. A short line read with a tag from `say.tsv` is the usual one: make its block again without the tag.
   A clipped word reads as whole in a transcript; the cut check in step 4 is what finds it. Read the
   differences for names too, and listen where a character's name was heard otherwise: it may be the voice's
   slip, not the transcriber's spelling.
8. `bun <skill>/scripts/subtitles.ts --video <video> --lang <code> --on dub`: the dub's words, timed on its voice
   (`--on dub` refuses a placement older than its text, where the default would fall back to the original's voice).
9. After the last language: `dub.py verify --video <video>` (all of them together).

## Fixes inside the yes

- **A word sounds split:** compare the placed voice with the take around the cut in `placement.json`.
  A transcript can hear both halves as one word. Check the other languages too. With a clean take,
  check placement and anchors before buying any new audio.
- **A sentence that doesn't fit its place, or says things in the wrong order for the picture:** first tell what is
  wrong, the words, the reading or where it was placed. When it is the words, rewrite them with the same meaning, in
  `dub.txt` where they part from the faithful translation; `speak` makes that paragraph again, `place`.
- **A line the music covers** (mix's list): listen there if you can; lift it in `dub/<code>/levels.tsv`
  (`line<TAB>dB<TAB>why`, at most the lift printed), `place`, `mix`. The lists are measurements: a flag the
  original mix also had was the director's level.
- **A bad block** (heard wrong, a broken take, a flat reading): `speak --block N --takes 2` makes another take on
  a new seed, `speak --pick K --block N` keeps it (free), then `place`.
- **When to stop:** when you no longer have a reason to expect a better one. Keep the best and say in the hand-off what
  is still wrong with it. New takes and new words are refused, with nothing stopped, once they would leave less than
  the transcription of the finished track costs.

## Stops

A language stops, and the others go on, when a request may have been billed without arriving, its share of
the cap is spent, its voice test fails twice, or a fix would change what the video says. The job stops when
the cap or the account's credits run out. The hand-off says, for each stopped language, why and what going on
would need; only then is it the director's question. A higher cap the director approves (`plan --approve`
again, in their words) lifts a stop on a share or the cap; a possible charge and a failed voice test stay
stopped.

## Checks

`dub.py verify` (free) checks each track against the video (its final render's length, else the mix's, to a
frame), 48 kHz stereo, no clipped sample, the true peak under the ceiling, the music and effects as in the
video's mix (files, times, gains), the original voice absent, every placed word inside the track, that it is
made from what is there now (the translation, the respellings, the voice and its settings, the narration, the
anchors and levels, the placement, the video's words and mix: a track made before any of them changed fails),
the placement's open issues, the transcription and its words said twice. It says when the subtitles aren't the
placed voice's or `look` hasn't seen it, and flags joined sentences to check against the picture,
the loudness against the original (integrated, and 3-second stretches more than 3 LU apart) and the spread
across languages for review. These warnings alone don't hold a track back. `--mp4` muxes each
track on the final render in `out/<video>/dub/` to watch. A track with no issue can still be a poor performance.
Not checked by anything: the accent, the acting, the translation's meaning. Every hand-off says so, with what you
changed for the performance and judged against the picture: nobody has listened unless someone has.

## Lessons

From an 8-minute narrated explainer dubbed by hand into eight languages (docs/history.md, 2026-11-17):

- The picture follows the original words, so each sentence goes where its original sits; a few words a cut
  or a label follows needed their own anchor.
- That voice read fast in English and Spanish (220 words a minute, some lines near 300): slower takes fitted
  better where the place allowed. The take report's pace is the check.
- German ran about as long as the Portuguese; Japanese and Korean used about half its characters, Chinese
  a third (what the estimate's ratios come from). Characters are what is billed, not time.
- Numbers and names need a say map in every language (dates, a mission's number, an abbreviation), as the original did.
- The account was billed about half the list rate per character for its narration: the estimate stays at the
  list rate, and the ledger keeps what was billed.

From two dialogues, two voices each, dubbed into 15 languages by project tools (docs/history.md, 2026-12-02):

- Spoken, Hindi, Arabic, Japanese and Bengali ran 14 to 21% longer than the Portuguese (Japanese with fewer
  characters): placement left up to 57 lines open in one language, and about 180 were shortened and made
  again.
- A delivery tag carried to a translated line of a word or two ("Hum, pera aí..." read [realizing something,
  slowly]) was said twice in most languages, and a one-word line ("Tá bom.") in one; without the tag, once.
- A tag that makes a sound (a scoff) has no letters for the word times, so they drift after it: cut in the
  pause measured on the sound.
- A quiet tag carried to a short line changed the voice: "That changed you." read [softly, with weight] came out
  a whisper in most languages, "like another character" to the director, about half as voiced as the speaker's
  lines around it where the original was close to them; and a sigh with [quietly] before a name swallowed its
  last vowel (in English, and all three times in Bengali). Each was made again with another direction
  or none, chosen per language (one that fixed a language could turn the line into a question in another), and
  each take compared by how voiced it was and its pitch against the speaker's lines around it, which eleven.py's
  takes report measures. Listen to a short tagged line beside those lines, and to a name after a sigh.

From an 8-minute narrated explainer dubbed into 15 languages with `dub.py` (docs/history.md, 2026-12-29):

- Every track passed every check, and the voice still ended more than a second before the original in up to 20
  of the 35 lines, once by 6 s in a line of 14: the translations had been written tight, to fit. That line named
  one thing over the picture of another, then said nothing while the picture of its last words played.
- The transcriptions cost more credits than the voices. A line changed after `hear` pays for the whole track
  again; one changed after `look` doesn't.
