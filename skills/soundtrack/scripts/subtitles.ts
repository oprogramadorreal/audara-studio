#!/usr/bin/env bun
// audara-studio soundtrack: timed subtitles (SubRip) from a video's timed words, in its own language or a
// translation, for the whole video or a stretch of it (a short). Nothing to install: Bun runs it as it is.
//
// Usage (from the project folder):
//   bun <skill>/scripts/subtitles.ts --video <video> --lang <code> [--line N] [--vertical] [--on original|dub]
//       [--from <s> --to <s> --out <file.srt>] [--notes <file.tsv>] [--duration <s | m:ss>] [--as-heard] [--print]
//   bun <skill>/scripts/subtitles.ts --words <words.json> --lang <code> --out <file.srt> [--translation <file.txt>]
//       [--notes <file.tsv>] [--from <s> --to <s>] [--fps N] [--duration <s | m:ss>] [--as-heard] [--print]   (media
//       outside a project: its words from align.py transcribe or align.py song, in the media's own time)
//
// --print: nothing is written, made or removed anywhere (no file, no folder, no older copy); what the run would write
// goes to stdout, byte for byte (SubRip, or WebVTT for a .vtt --out): exit 0 with it; 4 with it, where a run keeps a
// file that holds anything else (the rule below: it writes them only where there is no file, or one holding them
// already); 3 with nothing to write (no subtitle); 2 where a run would stop for anything else (where the words are
// heard can't be told, a file that can't be read...), said on stderr. It changes nothing, so that rule isn't asked
// of a file there, nor whether the file is plainly this video's own, nor what it is (it writes nowhere): youtube.ts
// check compares a language's subtitles with it, and says itself whose a file is.
//
// --out <file.vtt> writes WebVTT in place of SubRip (&, < and > in the text written as &amp;, &lt; and &gt;). --out
// ends in .srt or .vtt and is never a file the run reads (its words, translation, notes, the dub's placed words, the
// mix's record...: by its path, or the same file by another name, a hard link). Every file is written as a new file
// beside it, then renamed over it: another name of the old file (a hard link) keeps its bytes.
// With no translation, the subtitles are the narration itself, so --lang has to be its language: a language the
// words file declares (source.language, from align.py transcribe; provenance.lang, from align.py song) or the dub's
// job states (dub/job.json "from") that isn't --lang is refused, and so are words that read as another language
// (Portuguese asked for as es, say), so a missing translation never ships as subtitles. --own: the narration is in
// --lang all the same.
//
// --on: which voice the cues follow. original: each translated sentence while its original is spoken (subtitles
// over the original voice); dub: the language's dubbed voice (dub.py place). Default: the dub when one was placed
// from this narration.txt (or its own dub.txt), else the original; the other voice's file needs --out, never the language's whole-video
// subtitles.<code>.srt (it would replace them). A stretch of a translation says which (--on), since a short can
// play either.
//
// Lines of the language's length (Netflix's guides: 42 characters, Japanese 13, Korean and Chinese 16; --line
// sets another), two a subtitle, at a sentence's end or a clause's, on screen 5/6 s to 7 s; Japanese, Chinese,
// Thai, Khmer, Lao and Burmese, written without spaces between words, break between their words (Khmer, Lao and
// Burmese have no Netflix guide: Thai's lines). --vertical: lines for captions burned into a 9:16 frame
// (shorts.ts captions: about 64 px type in a box 660 px wide), 18 characters, Japanese, Chinese and Korean 10,
// Thai, Khmer, Lao and Burmese 16.
//
// A language's folder is videos/<video>/languages/<code>/ (a project from before 0.24.0 has its translations in
// videos/<video>/youtube/<code>/: one there with a narration.txt and none in languages/ is read and written where
// it is; while languages/<code>/ has no notes.tsv, youtube/<code>/'s is read when written for the text used: the
// same narration.txt there, or, for the video's own language, none; else it is left out, and said). With no
// narration.txt there, the subtitles come from the video's own narration, data/words.json, its words taken where
// they are heard (heard.ts, beside this script: youtube.ts check and shorts.ts snap take them so too), each file
// video.json plays on its own. The video's mix, audio/mix.wav, when its record (audio/mix.wav.request.json) was made
// from these words (its sha256 of data/words.json is the file's now) and the mix.wav played is the one it made (its
// outputs["mix.wav"] is that file's sha256): a word is where the mix placed the file it was timed on, in each voice
// block and the music that plays that file (by its sha256, as the record has it; else the layer it names), each at
// its own place and only inside the stretch it plays (a recording used twice is heard twice, a song's cut lyrics
// not at all); words timed on the mix itself at their own times in it; a mix that never played their file holds
// none of them when video.json plays that file itself. The file they were timed on is known by its sha256 (their
// audioSha256; with none, the one the mix's record kept for the path they name while it holds, whatever is there
// now, renamed or recorded again; else the file at that path now, audio's), and each file played that is there is
// told by what it holds, never by its name: the file they were timed on (at their own times there), the mix, or
// neither (music: left aside). Refused (exit 2), nothing guessed or written: the file they name with no sha256 to
// tell it by (not there, or not read), or a file played, not there or not read, whose part the video plays could
// hold a word, as that file or the mix (heard.ts; one that could hold none is left aside, and said); the message
// says what to put back or add. Words with no time to place aren't refused: notes alone are written. A word whose
// text isn't a string (null, a number) makes data/words.json unreadable, its line named (exit 2); a blank one says
// nothing, and is dropped before a translation is paired with the lines. None of those files played: at their own
// times, and a note says why. Then onto the video's clock: video.json's audio as one file plays it from 0; a list of
// segments plays each part of a file a segment holds, at the segment's time ("at", from "from", for "dur"), to the
// microsecond as the render cuts it: a word partly inside one is cut to it, one in none isn't heard, one a segment
// repeats is shown each time, and segments that carry on one another (the same clock, edge to edge, each to half a
// sample at 48 kHz) are one. With
// a narration.txt (a translation, one paragraph per narration line), from it: timed on the language's dubbed voice
// when dub.py placed it from that text, or from the dub's own script (dub/<code>/dub.txt, where the performance
// departs from the translation: then the dubbed voice's subtitles say the script and the original voice's the
// translation) (the paragraphs it recorded, word for word; a placement that can't be read as
// one stops the run, exit 2, nothing written: which voice it follows can't be told), else each translated sentence
// shown while its original sentence is spoken (heard.ts pairs them; a paragraph whose sentences don't match the
// original's one for one is taken with its whole line, and said), once each time the video plays it: its places
// grouped into plays (one replaying a stretch another place played is another play; one carrying it on, a pause cut
// out or silence put in, the same play), where a play holds some of its words (never over a pause played alone),
// its words spread by length over the speech the play holds (Japanese, Chinese, Thai, Khmer, Lao and Burmese split
// into their words first; never over a pause of a second or more), each shown in the place holding most of its
// share ("Good" and "morning." played apart: "Hola!" once). A sentence the video plays only part of (some of its
// words not at all: cut from inside, by the video's end or a stretch's edge; cutting or adding pauses is fine)
// stops the run: a translation of the whole sentence may not say what is heard ("Do not enter." with "not" cut reads
// "Do enter.", and "No entres." would still show), so nothing is written, a file from before is kept, and it exits
// 2, naming each such sentence, what is heard of it ("Do ... enter.") and the ways on: play the whole sentence, move
// a stretch's edge, or translate the line as heard and run again with --as-heard (the translation already says what
// the video plays of each sentence it plays in part: spread over the words heard). Timed notes for words the picture
// shows (the folder's notes.tsv: time, seconds, text) fill gaps in the narration. Every subtitle, as written to the
// millisecond, ends after it starts and starts no earlier than the one before ends: one overlapping the one before
// has that one end where it starts; one left with no time (heard too near the end, after the one before) joins the
// one before when both fit two lines, and is said; else nothing is written, a file from before is kept, and it
// exits 2 (no words heard are dropped). Written to the folder's
// subtitles.<code>.srt (the video's own language, while languages/<code>/ has none and videos/<video>/youtube/
// subtitles.<code>.srt is there: that file, rewritten where it is, so the file its uploads use stays current;
// youtube.ts srt, the older command, passes --own-in-youtube, which writes it there while languages/<code>/ has
// none, even when it isn't there yet); reports the reading speed. A run with nothing heard and no note writes and
// removes nothing: a whole video's stops (exit 2) and names the subtitle files its upload would read, the director's
// to delete if the video has no speech now (where the narration is heard was read wrong, review after review, and
// each time such a run removed both uploads); a stretch's, or one for words given by path, with its file there from
// before, stops too (exit 2), naming it, to delete if the stretch has no speech (a reading wrongly settled once
// deleted a short's captions), and with none there says so (exit 0). Nor does a whole video's run that hears none of
// the original narration (a word is speech when its text isn't blank: none timed, or only a timed space, is none
// heard), or that would write no spoken subtitle (its notes alone: a dub moved past the end, say), change a file there
// unless what it would write is what the file holds, byte for byte (a line's end CRLF or LF alike), whatever would
// replace it: notes, a placed dub, or both. It stops so too, naming that file (by what each cue said, a note stood for
// any number of spoken cues, "Nowhere." for "Now here."; a dub placed before replaced "Antes."; a timed space counted
// as speech, or a dub no longer heard, let a note replace them). A folder, or anything but a file, where the subtitles
// go is never written over nor called one to delete: the run stops, naming it. A run writes or replaces a file only on
// proof that it is plainly this video's own: no other video reaches it (videos/<name>/ with a video.json, and this
// folder's languages/ and youtube/: by the path given, or where the file really is, in that folder or anywhere a link
// there leads, at any depth, and on through the links found there, each followed to the end, to a place there or not);
// no link or junction at it, to a place there or not; there from before, no part of its path a link, from the project
// folder down; and no link met in any of that leading to it or a folder it is in. A folder or an entry there that can't
// be read is no proof, nor is a walk past 200,000 entries. Else the run stops (exit 2), nothing changed, the video, the
// link or what couldn't be read named; and a run never says it is done while a file it knows is stale stays the one
// uploaded. --words writes nothing in a project video's folder, or anywhere one reaches (its subtitles, and a short's,
// are made with --video, which checks the older copy, the placed dub and the voice); words given by a path in one
// video's folder that are really in another's are refused: whose they are can't be told.
//
// --from/--to: only what is heard in that stretch of the video, timed from its start (0 s at --from), as a cut of
// it plays (render.ts video --from --to); needs --out, its own file, never in a folder of a whole video's subtitles
// (languages/<code>/, youtube/ or youtube/<code>/, in a project or outside one, by where it really is: through a
// linked folder too), nor a subtitles.<code>.srt in one of those by another name, a hard link; never named
// subtitles.<code>.srt, nor in a folder holding one, wherever it is: a short's goes in its folder. A word is in
// it by a microsecond or more, as snap and heard.ts compare times: one starting within a microsecond of --to, or
// ending within one of --from, is outside. It says when an edge cuts a word or a sentence, and where that sentence
// starts or ends. A translated sentence shows only where its original is heard inside the stretch, spread over the
// words heard there; one the stretch cuts (a word of it outside) is played in part: the run stops (above), and says
// where all of it runs, unless --as-heard.
//
// The video's length (where subtitles stop): --duration, else its final render (out/<video>/<video>.mp4), else where
// the render will end it: the length as the engine resolves it (video.json's duration, its audio segments,
// data/audio.json, its one audio file) in the whole frames the render makes of it, round(length x fps) at
// video.json's fps (4.015 s at 30 fps is 120 frames: it ends at 4.000 s, and a word at 4.005 s is never heard).

import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, readlinkSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const argv = process.argv.slice(2);
const VALUED = new Set(['video', 'words', 'translation', 'notes', 'lang', 'line', 'on', 'from', 'to', 'out', 'duration', 'fps', 'root']);
const FLAGS = new Set(['vertical', 'own', 'own-in-youtube', 'as-heard', 'print']);
const opts = new Map<string, string>();
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (!a.startsWith('--')) fail(`${a}: options only (see --help)`);
  const k = a.slice(2);
  if (k === 'help' || k === 'h') opts.set('help', '1');
  else if (FLAGS.has(k)) opts.set(k, '1');
  else if (VALUED.has(k)) {
    const v = argv[i + 1];
    if (v === undefined || v.startsWith('--')) fail(`--${k} needs a value`);
    opts.set(k, v); i++;
  } else fail(`unknown option --${k} (see: bun <skill>/scripts/subtitles.ts --help)`);
}
const opt = (k: string, d?: string) => opts.get(k) ?? d;

function fail(msg: string): never { console.error(`subtitles: ${msg}`); process.exit(2); }
if (opts.has('help')) {
  const lines = readFileSync(import.meta.path, 'utf8').split(/\r?\n/).slice(1);
  const end = lines.findIndex((l) => !l.startsWith('//'));
  console.log(lines.slice(0, end < 0 ? lines.length : end).map((l) => l.slice(3)).join('\n'));
  process.exit(0);
}

// where the narration is heard, and where the video ends as the render will make it: heard.ts, beside this script,
// the rule youtube.ts check and shorts.ts snap read too (loaded here, so a copy without it says so, as they do)
const HEARD_TS = path.join(import.meta.dir, 'heard.ts');
if (!existsSync(HEARD_TS)) fail(`where a video's narration is heard and how long the video is are read by scripts/heard.ts, beside this script, which isn't at ${HEARD_TS}: install the whole soundtrack skill (the audara-studio plugin), its scripts side by side`);
const { AS_THEY_ARE, EPS, mapWords, playedAudio, renderedLength, wordsTiming, SENT_END, NOT_END, glue, joinTimed, paragraphsOf: paragraphsIn,
  sentencePairs, playsOf, heardOf, spacedLanguage, placedFromText, placementFlaw, noteTime, notesFileOf, heardIn, spoken, wordsFlaw }: typeof import('./heard.ts') = await import(HEARD_TS);
type Timed = import('./heard.ts').Timed;
type Pair = import('./heard.ts').Pair;
type Play = import('./heard.ts').Play;
type Placed = import('./heard.ts').Placed;

const ROOT = path.resolve(opt('root', '.')!);

function readText(file: string): string { return readFileSync(file, 'utf8').replace(/^﻿/, '').replace(/\r\n?/g, '\n'); }
function clock(sec: number): string {
  const s = Math.round(sec), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}` : `${m}:${String(r).padStart(2, '0')}`;
}
/** Seconds from "m:ss", "h:mm:ss" or a plain number; undefined for anything else, "0:99" included. */
function parseClock(s: string): number | undefined {
  const m = /^(?:(\d+):)?(\d{1,2}):(\d{2})$/.exec(s.trim());
  if (m) {
    if (+m[3] > 59 || (m[1] !== undefined && +m[2] > 59)) return undefined;
    return (m[1] ? +m[1] * 3600 : 0) + +m[2] * 60 + +m[3];
  }
  return /^\d+(\.\d+)?$/.test(s.trim()) ? +s : undefined;
}

/** The video's length in seconds: --duration, else its final render, else where the render will end it. */
function videoLengthGiven(): { seconds?: number; from: string } {
  const given = opt('duration')!;
  const s = parseClock(given);
  if (s === undefined) fail(`--duration ${given}: use seconds (265.9) or m:ss (4:26)`);
  return { seconds: s, from: '--duration' };
}
function videoLength(video: string): { seconds?: number; from: string } {
  if (opt('duration')) return videoLengthGiven();
  const render = path.join(ROOT, 'out', video, `${video}.mp4`);
  if (existsSync(render)) {
    try {
      const r = Bun.spawnSync([process.env.FFPROBE || 'ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', render]);
      const s = parseFloat(r.stdout.toString());
      if (r.exitCode === 0 && s > 0) return { seconds: s, from: `out/${video}/${video}.mp4` };
    } catch {} // no ffprobe
  }
  // where the render will end it (heard.ts: the length as the engine resolves it, video.json's duration, its last
  // segment's end, data/audio.json, its one file, in the whole frames render.ts makes of it at video.json's fps)
  const e = renderedLength(path.join(ROOT, 'videos', video));
  return e.seconds ? { seconds: e.seconds, from: `${e.from} (a render, once there, is read instead)` } : { from: 'unknown (pass --duration)' };
}

// (Windows and macOS ignore a letter's case. fold only says whether two paths read alike, in a message; whether
// they are one place is told by where each is, its folder by what it is and its entry there by name: samePlaceAs,
// below)
const CASELESS = process.platform === 'win32' || process.platform === 'darwin';
const fold = (p: string) => { const r = path.resolve(p); return CASELESS ? r.toLowerCase() : r; };
/** Where a path really is, there or not yet: the deepest of its folders that is there taken to where it is (a link or
 *  junction to a folder, an 8.3 name), the parts not there yet after it as given; a link to a folder not there yet
 *  taken to where it leads (writing there makes that folder, and the link then leads to it). Its own last part isn't
 *  followed: a file there by another name (a hard link, a link to a file) is a name of its own, removed or written
 *  alone. */
function placeOf(p: string, hops = 0): string {
  const r = path.resolve(p), rest = [path.basename(r)];
  for (let dir = path.dirname(r); ; ) {
    try { return path.join(realpathSync.native(dir), ...rest); } catch {}
    if (hops < 32) try { return placeOf(path.join(path.resolve(path.dirname(dir), readlinkSync(dir)), ...rest), hops + 1); } catch {}
    const up = path.dirname(dir);
    if (up === dir) return r;
    rest.unshift(path.basename(dir));
    dir = up;
  }
}
/** Whether two paths are one file to keep apart: one place (samePlaceAs), or, both there, one file by two names (a
 *  hard link, or a link to the file: idOf, where each really is). What keeps a destination off a file the run reads,
 *  or the other voice's subtitles off the whole video's, asks this, and refuses: so where that can't be told, they
 *  are one (a stretch's is kept out of their folders whole: wholeVideoFolders). */
const oneFile = (a: string, b: string) => {
  if (samePlaceAs(a, b) !== false) return true;
  try { const x = idOf(a); return !!x && x === idOf(b); } catch { return true; }
};
/** Whether a path is where a whole video's subtitles go, by the file's own place, in a project or outside one (the
 *  YouTube package's youtube/ folder beside the video): <dir>/languages/<code>/subtitles.<code>.srt,
 *  <dir>/youtube/subtitles.<code>.srt or <dir>/youtube/<code>/subtitles.<code>.srt (each one a package uploads,
 *  or check reads as the video's). Its names read as the file system may read them (foldName), so one that only
 *  reads like those counts too, and a stretch is kept off it. */
function wholeVideoFile(p: string): boolean {
  const s = path.resolve(p).split(/[\\/]/).map(foldName), n = s.length;
  if (!/^subtitles\..+\.srt$/.test(s[n - 1] ?? '')) return false;
  return s[n - 2] === 'youtube' || s[n - 3] === 'languages' || s[n - 3] === 'youtube';
}
/** Where a folder really is, there or not yet: placeOf, the folder's own last part followed too. */
const folderPlace = (d: string) => path.dirname(placeOf(path.join(d, 'x')));
/** Whether a folder's entry is a folder: a link or junction to one too, followed (a Dirent of a junction isn't a
 *  directory), and a link to one not there yet. */
function isFolder(p: string): boolean {
  try { return statSync(p).isDirectory(); } catch { try { return lstatSync(p).isSymbolicLink(); } catch { return false; } }
}
/** The folders a whole video's subtitles go in, under each folder given (the project, each of its videos, the words
 *  file's folder and the one above it), there or not: youtube/, and languages/<code>/ and youtube/<code>/ for the codes
 *  given and every language there (a folder in languages/ or youtube/, linked or not, or a subtitles.<code>.srt in
 *  youtube/). What each holds a package uploads, or check reads as the video's. */
function wholeVideoFolders(bases: string[], codes: string[]): string[] {
  const names = (d: string) => { try { return readdirSync(d); } catch { return []; } };
  const out = new Set<string>();
  for (const b of new Set(bases.map((x) => path.resolve(x)))) {
    const yt = path.join(b, 'youtube'), langs = path.join(b, 'languages');
    const found = [...names(langs).filter((c) => isFolder(path.join(langs, c))), ...names(yt).filter((c) => isFolder(path.join(yt, c))),
      ...names(yt).map((f) => /^subtitles\.(.+)\.srt$/i.exec(f)?.[1] ?? '').filter(Boolean)];
    out.add(yt);
    for (const c of new Set([...codes, ...found])) { out.add(path.join(langs, c)); out.add(path.join(yt, c)); }
  }
  return [...out];
}
/** The folders whose subtitles are each a video's own: the project's videos (videos/<name>/ with a video.json, a
 *  linked one too) and the folder itself (outside a project, a package sits beside the media there). */
function videoFolders(root: string): string[] {
  const vs = path.join(root, 'videos');
  let names: string[] = [];
  try { names = readdirSync(vs); } catch {}
  return [root, ...names.map((n) => path.join(vs, n)).filter((d) => existsSync(path.join(d, 'video.json')))];
}
/** A folder or an entry that couldn't be read while proving a file is a video's own, or a walk past its bound: no
 *  proof, so nothing is replaced, removed or called one to delete. Where (past the bound, what led there), and the
 *  error. */
class Unread extends Error {
  constructor(readonly at: string, why: unknown, readonly bound = false) { super(String((why as Error)?.message ?? why).replace(/, \w+ '[^']*'$/, '')); }
}
/** Whether an error says a path isn't there (nor can be: a file where a folder would be), the one error read as
 *  absence, and only where a thing may be missing by design. */
const absent = (e: unknown) => ['ENOENT', 'ENOTDIR'].includes((e as { code?: string })?.code ?? '');
/** What a place there is, to tell two apart: its device and file number, so one folder by two names (a link's, an 8.3
 *  name, another case) is one, and two whose names only fold alike (k and the Kelvin sign K are two folders on
 *  Windows, one name to toLowerCase) are two. Where the file system gives no number, its exact path, so two are kept
 *  apart unless spelled alike. Where a link leads (stat), or, for its entry, the link itself (lstat). undefined when
 *  it isn't there; what can't be read throws Unread. Asked once a path, a run. Names compared as text, folded or not,
 *  prove no two folders one. (A file's two names in one folder are told by name, entryOf: a hard link's are two.) */
const IDS = new Map<string, string | null>();
function idOf(p: string, entry = false): string | undefined {
  const k = `${entry ? 'l' : 's'}${p}`;
  if (!IDS.has(k)) {
    try {
      const st = entry ? lstatSync(p, { bigint: true }) : statSync(p, { bigint: true });
      IDS.set(k, st.ino ? `${st.dev}:${st.ino}` : `=${p}`);
    } catch (e) { if (!absent(e)) throw new Unread(p, e); IDS.set(k, null); }
  }
  return IDS.get(k) ?? undefined;
}
/** The place there nearest to a path (the path, or the deepest folder above it that is there), its idOf, and the
 *  names below it, not there yet. */
function nearest(p: string): { at: string; id: string; names: string[] } {
  let at = path.resolve(p), id = idOf(at);
  const names: string[] = [];
  while (!id && path.dirname(at) !== at) { names.unshift(path.basename(at)); at = path.dirname(at); id = idOf(at); }
  return { at, id: id ?? '?', names };
}
/** A name not there yet as a file system that ignores case may take it: composed, then in lower, upper and lower
 *  case again (the Kelvin sign as k, dotless i as i, ß as ss), and on Windows without the dots and spaces it drops
 *  from a name's end. Wider than any file system's own, so a name it may take for another counts as that one; and so
 *  on every system, since whether a folder minds case can't be told from the system (a Mac's volume, a Windows
 *  folder, may or may not). For names, never to tell two paths there apart: idOf does that. */
const foldName = (n: string) => {
  const f = n.normalize('NFC').toLowerCase().toUpperCase().toLowerCase();
  return process.platform === 'win32' ? f.replace(/[. ]+$/, '') : f;
};
/** A folder's names, read once a run by what the folder is (idOf): asked of a folder again (another name in it, one
 *  more link to it), the same list, never read again (a run writes only once it has asked). What can't be read
 *  throws Unread. */
const LISTS = new Map<string, Set<string>>();
function listOf(dir: string): Set<string> {
  const id = idOf(dir) ?? `=${dir}`;
  let l = LISTS.get(id);
  if (!l) { try { l = new Set(readdirSync(dir)); } catch (e) { throw new Unread(dir, e); } LISTS.set(id, l); }
  return l;
}
/** Which entry of a folder there a name is, told by name: the name, listed; else the one listed in another case
 *  that the name opens (both one entry, by idOf: a folder that ignores case); else, for another name the file system
 *  gives an entry (an 8.3 name), the entry it opens by that name. null when the folder has no entry by that name;
 *  undefined when it has, but which can't be told (a link by another name). Never by what the entry holds alone: a
 *  file's two names (a hard link) are two entries. What can't be read throws Unread. */
function entryOf(dir: string, n: string): string | null | undefined {
  const p = path.join(dir, n);
  let link: boolean;
  try { link = lstatSync(p).isSymbolicLink(); } catch (e) { if (absent(e)) return null; throw new Unread(p, e); }
  const listed = listOf(dir);
  if (listed.has(n)) return n;
  const me = idOf(p, true), cased = [...listed].filter((x) => x.toLowerCase() === n.toLowerCase() && idOf(path.join(dir, x), true) === me);
  if (cased.length === 1) return cased[0];
  if (link || cased.length) return undefined;
  let r: string;
  try { r = path.basename(realpathSync.native(p)); } catch (e) { throw new Unread(p, e); }
  return listed.has(r) ? r : undefined;
}
/** Where a place is, as a key: its nearest place there by idOf, and the names below that as written; or, loose, those
 *  names by foldName (a name not there yet that may become another's is counted the same, so the run refuses rather
 *  than guess). */
const nameKey = (names: string[], loose: boolean) => names.map((n) => (loose ? foldName(n) : n)).join('/');
const keyOf = (p: string, loose = false) => { const n = nearest(p); return `${n.id}|${nameKey(n.names, loose)}`; };
/** The keys a place is found by among others (keyOf): its own, then one for each folder it is in, each with that
 *  folder's path (a prefix of the place's own, as written). A place is in another when one of these is the other's
 *  key: a look-up a folder deep, never a comparison with every other place. */
function keysAbove(p: string, loose = false): [string, string][] {
  const { at, id, names } = nearest(p), out: [string, string][] = [];
  for (let j = names.length; j >= 0; j--) out.push([`${id}|${nameKey(names.slice(0, j), loose)}`, path.join(at, ...names.slice(0, j))]);
  for (let d = at, up = path.dirname(d); up !== d; d = up, up = path.dirname(d)) { const u = idOf(up); if (u) out.push([`${u}|`, up]); }
  return out;
}
/** Whether two paths are one place, where writing or removing either acts on the other: their folders, every link on
 *  them followed (realPlace), told by what they are (keyOf), and their own last names, not followed, told by name (a
 *  file there by another name, a hard link or a link to the file, is a name of its own). In a folder there, by each
 *  name's entry (entryOf): one entry is one place, two are two, and a name not there is another than one that is,
 *  since the file system's own look-up missed it. Names not there yet, below one folder: one when alike, two when
 *  they read differently. true, false, or undefined when it can't be told: names not there yet that differ but that
 *  the file system may take as one (foldName: a letter in another case, which a folder may or may not mind, the long
 *  s for s, the Kelvin sign for K), an entry whose name can't be told, or a place that can't be read. Each place
 *  that asks says which way an untold answer goes, and none takes it for one place to write or remove as its own. */
function samePlaceAs(a: string, b: string): boolean | undefined {
  try {
    const ra = path.resolve(a), rb = path.resolve(b);
    const da = nearest(realPlace(path.dirname(ra))), db = nearest(realPlace(path.dirname(rb)));
    const na = [...da.names, path.basename(ra)], nb = [...db.names, path.basename(rb)];
    if (da.id !== db.id || na.length !== nb.length) return false;
    if (na.every((n, i) => n === nb[i])) return true;
    // (two names in one folder there: each its entry, by name; none there, they are told as names not there yet)
    const ea = da.names.length ? null : entryOf(da.at, na[0]), eb = da.names.length ? null : entryOf(da.at, nb[0]);
    if (ea === undefined || eb === undefined) return undefined;
    if (ea !== null || eb !== null) return ea === eb;
    return nameKey(na, true) === nameKey(nb, true) ? undefined : false;
  } catch (e) {
    if (e instanceof Unread) return undefined;
    throw e;
  }
}
/** The most entries the walk reads, every video's reach together: past it, no proof. */
const WALK_BOUND = 200_000;
type Member = { real: string; via: string; start: boolean };
type Reach = { owner: string; id: string; members: Member[]; strict: Map<string, Member>; loose: Map<string, Member> };
type Link = { link: string; to: string; entry: string };
type Survey = { reaches: Reach[]; links: Map<string, Link[]> };
const SURVEYS = new Map<string, Survey | Unread>();
/** What each video can reach: its folder (videos/<name>/ with a video.json, a linked one too, two names for one
 *  folder one video), where it really is, and every place a link or junction in it leads to, followed to the end
 *  (realPlace), and every place a link there leads to in turn, until none is new: a link to a folder outside, and a
 *  link there back into another video's folder, make both of them this video's reach. And the folder's own package
 *  (its languages/ and youtube/), likewise. Each place by the path the video reaches it by, and found by where it
 *  is (keyOf, loose). With every link met (in a reach, or an entry of videos/), by its entry (the folder it is in and
 *  its name there), and where it leads (by keyOf, loose). Nothing a reader can get to by a link is skipped: a place
 *  in one already in the reach isn't added again (keysAbove: a look-up for each folder it is in, not a comparison
 *  with each place), and a folder already read isn't read again, each told by what it is (idOf), never by its name,
 *  so a loop of links ends and two folders named alike are both read. Read once a run: about 0.1 s for 2,000
 *  folders and 20,000 files, and 0.2 ms more a link.
 *  A folder or an entry that can't be read throws Unread (only videos/, languages/ and youtube/ may be missing, a
 *  folder's video.json, which makes it no video, and a place a link leads to, not there yet), and so does a walk
 *  past WALK_BOUND entries, with the link (or the folder) that led there. */
function survey(root: string): Survey {
  const key = path.resolve(root);
  if (!SURVEYS.has(key)) {
    try { SURVEYS.set(key, surveyOf(key)); } catch (e) { if (!(e instanceof Unread)) throw e; SURVEYS.set(key, e); }
  }
  const s = SURVEYS.get(key)!;
  if (s instanceof Unread) throw s;
  return s;
}
function surveyOf(root: string): Survey {
  const reaches: Reach[] = [], links: Survey['links'] = new Map(), met = new Set<string>();
  const listed = new Map<string, { name: string; link: boolean; dir: boolean }[]>();
  let read = 0;
  const top = (p: string) => { try { return lstatSync(p); } catch (e) { if (absent(e)) return undefined; throw new Unread(p, e); } };
  // (a link met, told by its entry: the folder it is in, by what that is, and its name there as listed; never by what
  // the link itself is, since one link by two names in two folders, a hard link's, leads where each folder takes it.
  // And where it leads, followed to the end, kept with the others that lead there)
  const meet = (l: string, named = path.basename(l)) => {
    const to = realPlace(l), up = path.dirname(l), entry = `${idOf(up) ?? `=${up}`}|${named}`;
    if (!met.has(entry)) {
      met.add(entry);
      const k = keyOf(to, true), x = { link: l, to, entry }, there = links.get(k);
      if (there) there.push(x); else links.set(k, [x]);
    }
    return to;
  };
  // (a folder's entries, read once by whichever path reaches it, each counted once toward the bound)
  const list = (spelled: string, id: string, from: string) => {
    let l = listed.get(id);
    if (l) return l;
    let entries: import('node:fs').Dirent[];
    try { entries = readdirSync(spelled, { withFileTypes: true }); } catch (e) { throw new Unread(spelled, e); }
    read += entries.length;
    if (read > WALK_BOUND) throw new Unread(from, `the walk passed ${WALK_BOUND.toLocaleString('en')} entries, its bound`, true);
    l = entries.map((e) => {
      let link = e.isSymbolicLink(), dir = e.isDirectory();
      // (a type the folder's listing doesn't give: asked of the entry itself)
      if (!link && !dir && !e.isFile()) try { const st = lstatSync(path.join(spelled, e.name)); link = st.isSymbolicLink(); dir = st.isDirectory(); } catch (er) { throw new Unread(path.join(spelled, e.name), er); }
      return { name: e.name, link, dir };
    });
    listed.set(id, l);
    return l;
  };
  // (one video's reach, from its folder or folders: each place by the path the video reaches it by; walked without
  // following a link, each link's place added, unless it is in one added already, and walked in turn. A start that
  // is a link is met by its name as listed: met already, an entry of videos/; else asked of its folder, entryOf)
  const reach = (owner: string, starts: string[], met = false) => {
    if (!met) for (const s of starts) if (top(s)?.isSymbolicLink()) meet(s, entryOf(path.dirname(s), path.basename(s)) ?? path.basename(s));
    const id = keyOf(realPlace(owner));
    if (reaches.some((r) => r.id === id)) return;
    const r: Reach = { owner, id, members: [], strict: new Map(), loose: new Map() }, walked = new Set<string>();
    const queue: { via: string; real: string; from: string }[] = [];
    const add = (via: string, real: string, from: string, start: boolean) => {
      if (keysAbove(real).some(([k]) => r.strict.has(k))) return;
      const m = { real, via, start }, loose = keyOf(real, true);
      r.members.push(m);
      r.strict.set(keyOf(real), m);
      if (!r.loose.has(loose)) r.loose.set(loose, m);
      queue.push({ via, real, from });
    };
    const walk = (spelled: string, real: string, from: string) => {
      const id = idOf(real);
      if (!id) throw new Unread(spelled, 'it was gone when read');
      if (walked.has(id)) return;
      walked.add(id);
      for (const e of list(spelled, id, from)) {
        const c = path.join(spelled, e.name);
        if (e.link) add(c, meet(c), c, false);
        else if (e.dir) walk(c, path.join(real, e.name), from);
      }
    };
    for (const s of starts) add(s, realPlace(s), s, true);
    for (let i = 0; i < queue.length; i++) {
      const m = queue[i];
      let dir = false;
      try { dir = statSync(m.via).isDirectory(); } catch (e) { if (!absent(e)) throw new Unread(m.via, e); }
      if (dir) walk(m.via, m.real, m.from);
    }
    reaches.push(r);
  };
  reach(root, [path.join(root, 'languages'), path.join(root, 'youtube')]);
  const vs = path.join(root, 'videos');
  let names: string[] = [];
  if (top(vs)) try { names = readdirSync(vs); } catch (e) { if (!absent(e)) throw new Unread(vs, e); }
  for (const n of names) {
    const v = path.join(vs, n);
    if (top(v)?.isSymbolicLink()) meet(v);
    try { statSync(path.join(v, 'video.json')); } catch (e) { if (absent(e)) continue; throw new Unread(path.join(v, 'video.json'), e); }
    reach(v, [v], true);
  }
  return { reaches, links };
}
/** Where a path really is, there or not yet, every link on it followed to the end: the path itself, a link at its end
 *  too; or, not there, its deepest part there with the rest as given. A link to a place not there is followed by the
 *  path it names (a relative one from where the link really is), and so is that one, until a path that is no link: a
 *  place there, or a name not there in a folder that is. What can't be read throws Unread, and so do more than 40
 *  links one after another. */
function realPlace(p: string, hops = 0): string {
  const r = path.resolve(p);
  let isLink: boolean;
  try { isLink = lstatSync(r).isSymbolicLink(); } catch (e) {
    if (!absent(e)) throw new Unread(r, e);
    const up = path.dirname(r);
    return up === r ? r : path.join(realPlace(up, hops), path.basename(r));
  }
  try { return realpathSync.native(r); } catch (e) { if (!isLink || !absent(e)) throw new Unread(r, e); }
  if (hops >= 40) throw new Unread(r, 'more than 40 links one after another');
  let named: string;
  try { named = readlinkSync(r); } catch (e) { throw new Unread(r, e); }
  return realPlace(path.resolve(realPlace(path.dirname(r), hops), named), hops + 1);
}
/** The other video a file is (c): of the reaches but the run's own (told by keyOf), one with a place where the file
 *  really is, or a folder it is in (keysAbove, loose: a link there to a folder outside, and one in that back into this
 *  video's, make that folder the other video's too). The video whose own folder holds it first, then one a link takes
 *  there. With the folder it is in by that video's path (and its name there, when the place is the file itself), and,
 *  reached by a link, that link, by the video's path, and where it leads: the file itself, or a folder it is in. A run
 *  or a check for another never writes, rewrites or removes it, or calls it one to delete. undefined when it is
 *  none's. */
function claimedBy(real: string, above: [string, string][], reaches: Reach[], own: string[]): NotOwn | undefined {
  const mine = new Set(own.map((d) => keyOf(realPlace(d)))), others = reaches.filter((r) => !mine.has(r.id));
  for (const starts of [true, false]) for (const r of others) for (const [k, at] of above) {
    const m = r.loose.get(k);
    if (!m || (starts && !m.start)) continue;
    const file = at === real, folder = file ? path.dirname(m.via) : path.join(m.via, path.dirname(real).slice(at.length));
    const claim = { video: r.owner, folder, ...(file ? { name: path.basename(m.via) } : {}) };
    return m.start ? { claim } : { claim, link: m.via, to: m.real, file };
  }
  return undefined;
}
/** Where a link leads: where it really is, or, its target not there, the path it names. */
function linkTarget(l: string): string {
  try { return realpathSync.native(l); } catch { try { return path.resolve(path.dirname(l), readlinkSync(l)); } catch { return ''; } }
}
/** The first part of a path that is a link or a junction, a folder's or the file's own, from the project folder down
 *  (or, for a path outside it, from where the two part: the parts both have, as written, the drive's letter in
 *  either case; a part written otherwise is checked too), and where it leads; undefined when none is. A part that
 *  can't be read throws Unread. */
function linkOn(p: string, root: string): { link: string; to: string } | undefined {
  const ps = path.resolve(p).split(path.sep), rs = path.resolve(root).split(path.sep);
  let i = 0;
  while (i < ps.length && i < rs.length && (ps[i] === rs[i] || (i === 0 && ps[i].toLowerCase() === rs[i].toLowerCase()))) i++;
  for (let j = Math.max(i, 1); j < ps.length; j++) {
    const at = ps.slice(0, j + 1).join(path.sep);
    let isLink: boolean;
    try { isLink = lstatSync(at).isSymbolicLink(); } catch (e) { if (absent(e)) return undefined; throw new Unread(at, e); }
    if (isLink) return { link: at, to: linkTarget(at) };
  }
  return undefined;
}
type NotOwn = { claim?: { video: string; folder: string; name?: string }; link?: string; to?: string; file?: boolean; onPath?: boolean; entry?: boolean; unread?: { at: string; why: string; bound: boolean } };
/** Why a file, there or not yet, isn't plainly a video's own, the only kind a run writes, replaces or removes and check
 *  calls one to delete; undefined when it is. Proof that it is, rather than every way a link could reach it found
 *  (each round of review found one more): its entry is no link (a link there, to a place there or not, would have
 *  the run write where it leads); (c) no other video reaches where it really is (claimedBy: each video's reach,
 *  every place its links lead to, and theirs, in survey); (a) there, no part of its path is a link (linkOn); (b) no
 *  link met leads to it or to a folder it is in, each followed to the end, but for one on the path given (told by
 *  its entry), how a new file there is reached (there from before, (a) refuses it). Anything read for that failing,
 *  or a walk past its bound, is no proof either (unread: where, and the error). */
function notPlainlyOwn(file: string, root: string, own: string[]): NotOwn | undefined {
  try {
    const f = path.resolve(file), { reaches, links } = survey(root);
    let there = false;
    try { if (lstatSync(f).isSymbolicLink()) return { link: f, to: linkTarget(f), entry: true }; there = true; } catch (e) { if (!absent(e)) throw new Unread(f, e); }
    const real = path.resolve(realPlace(f)), above = keysAbove(real, true);
    const claim = claimedBy(real, above, reaches, own);
    if (claim) return claim;
    const on = there ? linkOn(f, root) : undefined;
    if (on) return { ...on, onPath: true };
    // (each link on the path given, by its entry as the survey tells one: the folder it is in, and its name there)
    const onPath = new Set<string>();
    for (let d = path.dirname(f), up = path.dirname(d); up !== d; d = up, up = path.dirname(d)) {
      let link = false;
      try { link = lstatSync(d).isSymbolicLink(); } catch (e) { if (!absent(e)) throw new Unread(d, e); }
      const id = link ? idOf(up) : undefined, name = id ? entryOf(up, path.basename(d)) : undefined;
      if (name) onPath.add(`${id}|${name}`);
    }
    for (const [k, at] of above) {
      const l = links.get(k)?.find((x) => !onPath.has(x.entry));
      if (l) return { link: l.link, to: l.to, file: at === real };
    }
    return undefined;
  } catch (e) {
    if (e instanceof Unread) return { unread: { at: e.at, why: e.message, bound: e.bound } };
    throw e;
  }
}
/** A link that has a file read elsewhere, said in a refusal or in check's reason to leave one: the link, by the path
 *  it is reached by, and what it leads to, this file itself or a folder it is in; and, a link another video reaches
 *  it by, whose. rel names a path for the reader. */
export function linkSaid(w: NotOwn, rel: (p: string) => string): string {
  const who = w.claim ? rel(w.claim.video) : '';
  return `${rel(w.link!)} is a link to ${w.file ? rel(w.to!) : `${rel(w.to!) || '.'}, a folder it is in`}, so it is read there too${w.claim ? `, as ${who && who !== '.' ? who : 'this folder'}'s` : ''}`;
}
/** The whole-video subtitles there are in those folders: what a stretch's file may not be by another name. */
function wholeVideoFiles(folders: string[]): string[] {
  return folders.flatMap((d) => { try { return readdirSync(d).filter((f) => /^subtitles\..+\.srt$/i.test(f)).map((f) => path.join(d, f)); } catch { return []; } });
}
/** A file written whole or not at all, as a new file beside it renamed over it: another name of the old file (a
 *  hard link) keeps its bytes, never the new ones. */
function writeNew(file: string, body: string) {
  const tmp = path.join(path.dirname(file), `.${path.basename(file)}.${process.pid}.tmp`);
  try {
    rmSync(tmp, { force: true });
    writeFileSync(tmp, body, { encoding: 'utf8', flag: 'wx' });
    renameSync(tmp, file);
  } catch (e) {
    try { rmSync(tmp, { force: true }); } catch {}
    fail(`${path.relative(ROOT, file).replace(/\\/g, '/')}: not written (${(e as Error).message})`);
  }
}

/** A language's folder: languages/<code>/, or a project's older youtube/<code>/ when that holds its translation and
 *  languages/<code>/ doesn't (read and written where it is: nothing paid is moved). */
export function langDir(vdir: string, code: string): { dir: string; legacy: boolean } {
  const neutral = path.join(vdir, 'languages', code), old = path.join(vdir, 'youtube', code);
  if (!existsSync(path.join(neutral, 'narration.txt')) && existsSync(path.join(old, 'narration.txt'))) return { dir: old, legacy: true };
  return { dir: neutral, legacy: false };
}

// Subtitle lines and reading speeds, adult programs, from Netflix's timed-text style guides (partnerhelp.netflixstudios
// .com, read 2026-11-17; references/languages.md has the links): 42 characters a line for most languages, Japanese 13
// full-width, Korean and Chinese 16; 17 characters a second for most, English and Arabic 20, Hindi and Bengali 22,
// Korean 12, Chinese 9, Japanese 4. On screen 5/6 s to 7 s, two frames apart. The speeds are reported, not enforced:
// these subtitles carry the narration word for word.
// (spaced: whether the language puts a space between words, heard.ts's spacedLanguage, which pairs a translation's
// sentences with the original's for youtube.ts check too)
type SubRule = { line: number; cps: number; spaced: boolean };
// (Thai writes no space between words, only between phrases: its lines break between words, as Japanese and
// Chinese do; 35 a line, Netflix's Thai guide's count without tone marks and the vowels above or below, which
// graphemes leave out; the speed is the default's. Khmer, Lao and Burmese are written so too, and Netflix has no
// guide for them: Thai's rule, so their translations are split into their words before they are spread, and a
// stretch of one gets the words heard in it)
const THAI = { line: 35, cps: 17 };
const SUB_RULES: Record<string, { line: number; cps: number }> = {
  en: { line: 42, cps: 20 }, ar: { line: 42, cps: 20 }, hi: { line: 42, cps: 22 }, bn: { line: 42, cps: 22 },
  ja: { line: 13, cps: 4 }, ko: { line: 16, cps: 12 }, zh: { line: 16, cps: 9 },
  th: THAI, km: THAI, lo: THAI, my: THAI,
};
const SUB_DEFAULT = { line: 42, cps: 17 };
// Captions burned into a 9:16 frame (--vertical): shorts.ts captions sets 64 px type in a box 660 px wide on
// 1080x1920 (x 120 to 780: what every short-form app leaves clear at caption height, TikTok's buttons from x 780),
// about 10 em: some 18 Latin letters, 10 full-width Japanese, Chinese or Korean characters a line. Thai: 16 (a
// 32-character Thai phrase measured 922 px at 64 px in a review, about 29 px a character: 16 is some 460 px, room
// for a wider face); Khmer, Lao and Burmese take Thai's. A line too long for the box wraps onto a third line in
// the burn, which shorts.ts sheet shows.
const VERTICAL_LINE: Record<string, number> = { ja: 10, zh: 10, ko: 10, th: 16, km: 16, lo: 16, my: 16 };
const VERTICAL_DEFAULT = 18;
const SUB_MIN = 5 / 6, SUB_MAX = 7, SUB_LINGER = 0.25, SUB_PAUSE = 1.0;
const subRule = (code: string): SubRule => {
  const base = code.split('-')[0].toLowerCase();
  const r = SUB_RULES[base] ?? SUB_DEFAULT;
  const line = opt('line') ? +opt('line')! : opts.has('vertical') ? (VERTICAL_LINE[base] ?? VERTICAL_DEFAULT) : r.line;
  if (!(line >= 8 && line <= 80)) fail(`--line ${opt('line')}: characters a line, 8 to 80`);
  return { ...r, line, spaced: spacedLanguage(code) };
};
const graphemes = (s: string, lang: string) => [...new Intl.Segmenter(lang, { granularity: 'grapheme' }).segment(s)].length;
// (the clause ends dub.py splits on, beside its sentence ends, heard.ts's SENT_END: , ; : and dashes, and their CJK and
// Arabic forms)
const CLAUSE_END = /[,;:—–、，；：،]["'”’»)\]]*$/;
type Tok = { text: string; start: number; end: number; sent: boolean; clause: boolean; space?: boolean };
// (a Japanese line or subtitle doesn't open on a particle or an ending: は, を, から, ます)
const noStart = (t: Tok, lang: string) => lang === 'ja' && /^(は|が|を|に|で|と|も|へ|の|から|まで|より|って|ます|です|た|て)/.test(t.text);
type Cue = { start: number; end: number; lines: string[]; toks: Tok[]; note?: boolean };
// (a language written without spaces keeps a space the text has between two words in another script: "Claude Code"
// and "C++ Builder", not "ClaudeCode", which two Chinese and Japanese packages had to fix by hand; a space beside its
// own characters or marks, as after a sentence's last mark for the dub's timing, is left out)
// (fullwidth punctuation is theirs; fullwidth letters and digits, as in ＮＨＫ ＢＳ, are another script's, and Korean
// keeps its spaces: 오징어 게임)
const CJK = '(?:[\\p{Script=Han}\\p{Script=Hiragana}\\p{Script=Katakana}\\u3000-\\u303f]|(?![\\uff10-\\uff19\\uff21-\\uff3a\\uff41-\\uff5a])[\\uff00-\\uffef])';
const CJK_END = new RegExp(`${CJK}$`, 'u'), CJK_START = new RegExp(`^${CJK}`, 'u');
// (Thai, Lao, Khmer and Burmese put a space only between phrases: a word whose text says nothing of its space,
// as a narration's or a dub's timed words, gets none beside another word of those scripts; a translation's words
// carry the spaces of its text)
const SEA = '[\\p{Script=Thai}\\p{Script=Lao}\\p{Script=Khmer}\\p{Script=Myanmar}]';
const SEA_END = new RegExp(`${SEA}$`, 'u'), SEA_START = new RegExp(`^${SEA}`, 'u');
const joinWords = (ts: Tok[], spaced: boolean) => spaced ? ts.map((t) => t.text).join(' ')
  : ts.reduce((s, t) => s + (s && t.space !== false && !CJK_END.test(s) && !CJK_START.test(t.text)
    && !(t.space === undefined && SEA_END.test(s) && SEA_START.test(t.text)) ? ' ' : '') + t.text, '');

function toks(words: Timed[], lang: string, spaced: boolean): Tok[] {
  const out: Tok[] = [];
  const seg = new Intl.Segmenter(lang, { granularity: 'word' });
  for (const w of words) {
    // (a word whose text is blank says nothing: heard.ts's spoken)
    if (!spoken(w)) continue;
    const text = String(w.w).trim();
    const sent = SENT_END.test(text) && !NOT_END.test(text), clause = CLAUSE_END.test(text);
    // a word with no spaces in it for a whole phrase (Japanese, Chinese): cut at its words, the time shared by length
    const parts = !spaced && graphemes(text, lang) > 4 ? glue([...seg.segment(text)].map((s) => s.segment))
      : [{ text, space: false }];
    const total = parts.reduce((n, p) => n + graphemes(p.text, lang), 0) || 1;
    let acc = 0;
    parts.forEach((p, k) => {
      const a = w.start + (w.end - w.start) * acc / total;
      acc += graphemes(p.text, lang);
      const b = w.start + (w.end - w.start) * acc / total;
      const last = k === parts.length - 1;
      out.push({ text: p.text, start: a, end: b, sent: last ? sent : SENT_END.test(p.text),
        clause: last ? clause : CLAUSE_END.test(p.text), space: k === 0 ? w.space : p.space });
    });
  }
  return out;
}

/** The best two lines for a cue (or one), within `line` graphemes each: a break after punctuation when there is one,
 *  the lines as even as can be, the bottom one the longer. null when the words don't fit in two. */
function breakLines(ts: Tok[], lang: string, rule: SubRule): string[] | null {
  const join = (a: Tok[]) => joinWords(a, rule.spaced);
  const whole = join(ts);
  if (graphemes(whole, lang) <= rule.line) return [whole];
  let best: { cost: number; lines: string[] } | null = null;
  for (let k = 1; k < ts.length; k++) {
    const a = join(ts.slice(0, k)), b = join(ts.slice(k));
    const la = graphemes(a, lang), lb = graphemes(b, lang);
    if (la > rule.line || lb > rule.line) continue;
    // (a break after punctuation is best; in Japanese, after a particle: a line doesn't start with は, を or から)
    const after = ts[k - 1].clause || ts[k - 1].sent ? rule.line / 3
      : lang === 'ja' && /(は|が|を|に|で|と|も|へ|から|まで|より|って)$/.test(ts[k - 1].text) ? rule.line / 4 : 0;
    const before = noStart(ts[k], lang) ? rule.line / 2 : 0;
    const cost = Math.abs(la - lb) + (la > lb ? 2 : 0) - after + before;
    if (!best || cost < best.cost) best = { cost, lines: [a, b] };
  }
  return best?.lines ?? null;
}

function buildCues(all: Tok[], lang: string, rule: SubRule, gap: number): { cues: Cue[]; long: string[] } {
  const cues: Cue[] = [];
  const long: string[] = [];
  let cur: Tok[] = [];
  const close = (n = cur.length) => {
    const part = cur.slice(0, n);
    cur = cur.slice(n);
    if (!part.length) return;
    let lines = breakLines(part, lang, rule);
    if (!lines) { // one word longer than two lines: kept whole, reported
      lines = [joinWords(part, rule.spaced)];
      long.push(lines[0]);
    }
    cues.push({ start: part[0].start, end: part[part.length - 1].end, lines, toks: part });
  };
  for (const t of all) {
    if (cur.length && t.start - cur[cur.length - 1].end > SUB_PAUSE) close();
    // too long with the next word: end the cue at its last clause when that leaves it at least a third full, else
    // where it overflows, and again until what is left fits with the word (a part of a cue that fit always fits)
    while (cur.length && (!breakLines([...cur, t], lang, rule) || t.end - cur[0].start > SUB_MAX)) {
      let k = -1;
      for (let i = cur.length - 1; i >= 1; i--) if (cur[i - 1].clause) { k = i; break; }
      const used = k > 0 ? graphemes(joinWords(cur.slice(0, k), rule.spaced), lang) : 0;
      let at = k > 0 && used >= rule.line * 2 / 3 ? k : cur.length;
      // the next subtitle would open on a particle: end this one a word earlier
      while (at > 1 && noStart(at < cur.length ? cur[at] : t, lang)) at--;
      close(at);
    }
    cur.push(t);
    if (t.sent) close();
  }
  close();
  // a cue too short to read joins its neighbour when the two fit and nearly touch
  for (let i = 0; i < cues.length; i++) {
    const c = cues[i];
    if (c.end - c.start >= SUB_MIN) continue;
    for (const j of [i + 1, i - 1]) {
      const d = cues[j];
      if (!d || Math.abs((j > i ? d.start - c.end : c.start - d.end)) > 0.5) continue;
      const ts = j > i ? [...c.toks, ...d.toks] : [...d.toks, ...c.toks];
      const lines = breakLines(ts, lang, rule);
      if (!lines || ts[ts.length - 1].end - ts[0].start > SUB_MAX) continue;
      const merged = { start: ts[0].start, end: ts[ts.length - 1].end, lines, toks: ts };
      cues.splice(Math.min(i, j), 2, merged);
      i = Math.min(i, j) - 1;
      break;
    }
  }
  // timing: shown from the first word, a little past the last, long enough to read where the next leaves room,
  // at least 5/6 s where it can be, two frames before the next
  for (let i = 0; i < cues.length; i++) {
    const c = cues[i], next = cues[i + 1], prev = cues[i - 1];
    const room = next ? next.start - gap : Infinity;
    const n = graphemes(c.lines.join(''), lang);
    const want = Math.max(c.end + SUB_LINGER, c.start + Math.max(SUB_MIN, n / rule.cps));
    c.end = Math.min(want, c.end + 1.5, room, c.start + SUB_MAX);
    if (c.end - c.start < SUB_MIN && prev) c.start = Math.max(prev.end + gap, Math.min(c.start, c.end - SUB_MIN));
    c.end = Math.max(c.end, c.start + 0.2);
  }
  return { cues, long };
}

function stampSrt(t: number): string {
  const ms = Math.max(0, Math.round(t * 1000));
  const h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`;
}

type WordsDoc = { lines?: { text?: string; words?: { w: string; start: number; end: number; spoken?: string }[] }[]; source?: any; provenance?: any; audio?: unknown; audioSha256?: unknown };

function readJson(file: string): any {
  try { return JSON.parse(readText(file)); } catch (e) { fail(`${file}: not readable JSON (${(e as Error).message})`); }
}

/** A narration.txt's paragraphs (heard.ts's rule: blank lines between them, a run of spaces as one). */
const paragraphsOf = (file: string) => paragraphsIn(readText(file));

/** An original's speech: its words' own times, with a pause under a second between two of them counted in (each
 *  word runs up to the next, as in speech), and a longer one left out. */
function runsOf(ows: { start: number; end: number }[]): [number, number][] {
  const runs: [number, number][] = [];
  for (const w of ows) {
    const last = runs[runs.length - 1];
    if (last && w.start - last[1] < SUB_PAUSE) last[1] = Math.max(last[1], w.end);
    else runs.push([w.start, Math.max(w.start, w.end)]);
  }
  return runs;
}
/** A translated sentence's words timed over its original's speech (runsOf, or the parts of it a video plays),
 *  shared by length (a word's characters, and its space), so no translated word is shown over a silence. A word
 *  whose share would cross a pause between two runs stays on the side holding most of it. */
function spreadOver(tw: Timed[], runs: [number, number][], lang: string) {
  if (!runs.length) return;
  const total = runs.reduce((n, [a, b]) => n + (b - a), 0);
  // (a place along the speech, 0 to total: its run and its time in the video)
  const place = (p: number) => {
    for (let k = 0; k < runs.length; k++) {
      const [a, b] = runs[k];
      if (p <= b - a || k === runs.length - 1) return { k, t: Math.min(b, a + Math.max(0, p)) };
      p -= b - a;
    }
    return { k: 0, t: runs[0][0] };
  };
  const weight = (w: Timed) => graphemes(w.w, lang) + (w.space === false ? 0 : 1);
  const n = tw.reduce((x, w) => x + weight(w), 0);
  let acc = 0;
  for (const w of tw) {
    const p0 = total * acc / n;
    acc += weight(w);
    const p1 = total * acc / n;
    const s = place(p0 + 1e-9), e = place(p1), m = place((p0 + p1) / 2);
    if (s.k === e.k) { w.start = s.t; w.end = e.t; continue; }
    const [a, b] = runs[m.k];
    w.start = Math.max(a, m.k === s.k ? s.t : a); w.end = Math.min(b, m.k === e.k ? e.t : b);
  }
}

// (a script per language, and, for the languages written in Latin letters, common words each has and none of the
// others uses much: a word two of them share, as Spanish and Portuguese share de, que, para and como, or Italian
// and Spanish una and con, tells them apart no better than chance, so it is in neither list)
const SCRIPT_OF: Record<string, RegExp> = {
  ja: /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u, zh: /\p{Script=Han}/u, ko: /\p{Script=Hangul}/u,
  ar: /\p{Script=Arabic}/u, fa: /\p{Script=Arabic}/u, ur: /\p{Script=Arabic}/u, he: /\p{Script=Hebrew}/u,
  hi: /\p{Script=Devanagari}/u, mr: /\p{Script=Devanagari}/u, bn: /\p{Script=Bengali}/u, ru: /\p{Script=Cyrillic}/u,
  uk: /\p{Script=Cyrillic}/u, bg: /\p{Script=Cyrillic}/u, el: /\p{Script=Greek}/u, th: /\p{Script=Thai}/u,
  km: /\p{Script=Khmer}/u, lo: /\p{Script=Lao}/u, my: /\p{Script=Myanmar}/u,
};
const SCRIPT_NAMES: [RegExp, string][] = [
  [/[\p{Script=Hiragana}\p{Script=Katakana}]/u, 'ja'], [/\p{Script=Hangul}/u, 'ko'], [/\p{Script=Han}/u, 'zh'],
  [/\p{Script=Cyrillic}/u, 'a language in Cyrillic letters'], [/\p{Script=Arabic}/u, 'a language in Arabic letters'],
  [/\p{Script=Devanagari}/u, 'a language in Devanagari'], [/\p{Script=Bengali}/u, 'bn'], [/\p{Script=Thai}/u, 'th'],
  [/\p{Script=Greek}/u, 'el'], [/\p{Script=Hebrew}/u, 'he'], [/\p{Script=Khmer}/u, 'km'], [/\p{Script=Lao}/u, 'lo'],
  [/\p{Script=Myanmar}/u, 'my'],
];
const WORDS: Record<string, string> = {
  en: 'the and of to is that it you this with for are have not but what they we she his from by at which there can would all their has been were if when about into than then these those our your its how why who more just like only because out up be one',
  es: 'el los las y es pero muy también hay yo sus cuando donde fue tiene tienen nuestro nuestra eso esto ella ellos qué cómo sí ya hasta sin mismo están hoy aquí alguien hecho puede pueden hace ese esa esos esas mucho muchos muchas después entonces ahora siempre otra otro había habían hemos',
  pt: 'do da dos em na nas uma é não com mas ao isso esse essa isto pelo pela também muito são foi tem eu ele ela eles você seu já só ainda então aqui até sem outro outra mesmo nosso nossa hoje alguém vem vêm pra pode faz nós há depois agora os numa num',
  fr: 'les des est et une pas dans du au aux ce cette sur avec pour plus nous vous ils elle sont été être fait comme tout très aussi où ces leur ont avait était peut je sous quand donc alors depuis jusqu',
  de: 'der die und ist nicht ein eine zu mit den dem von sich auf für im auch sie er wir ich wird werden sind wie aber oder wenn noch nur bei aus nach hat haben kann dass diese dieser einen einem einer über kein gibt sehr zum zur vom bis wo nie',
  it: 'che è non per gli della nel anche più molto dei delle alla ci sono questo questa loro dove essere stato hanno ancora tutto tutti perché fino nella sul dal dalla degli come ma mai sotto',
  id: 'yang dan ini itu dengan untuk tidak ada dari dalam akan pada juga saya kita kami mereka bisa sudah atau karena oleh seperti lebih harus adalah ke telah banyak bahwa apa kalau hanya sangat bagi sebagai tetapi sampai',
  tr: 'bir ve bu için ile çok daha olarak var ama kadar sonra olan ben sen biz onlar şey değil göre bunu bunun şu nasıl neden olduğu oldu ise veya hem hiç gibi',
  vi: 'và là của có những không một các được này cho trong với người đã để khi thì đến như cũng ra nhiều từ lại rất sẽ nhưng chúng tôi mà đó vào về nó bằng nơi',
};
const COMMON: Record<string, Set<string>> = (() => {
  const n = new Map<string, number>();
  for (const l of Object.keys(WORDS)) for (const w of new Set(WORDS[l].split(' '))) n.set(w, (n.get(w) ?? 0) + 1);
  return Object.fromEntries(Object.keys(WORDS).map((l) => [l, new Set(WORDS[l].split(' ').filter((w) => n.get(w) === 1))]));
})();
/** The language the words read as, when that is clear: another script than the one asked for (or kana in what is
 *  asked for as Chinese), or the Latin-letter language whose own common words make up a clear share of the text
 *  (6% or more) and four times the share of the one asked for. undefined when it can't tell, or for a language
 *  with no word list here. */
export function readsAs(text: string, want: string): string | undefined {
  const letters = [...text].filter((ch) => /\p{L}/u.test(ch));
  if (letters.length < 20) return undefined;
  const share = (re: RegExp) => letters.filter((ch) => re.test(ch)).length / letters.length;
  const latin = share(/\p{Script=Latin}/u);
  const named = () => SCRIPT_NAMES.map(([re, name]) => [share(re), name] as const).sort((a, b) => b[0] - a[0])[0];
  const wantScript = SCRIPT_OF[want];
  if (wantScript && share(wantScript) < 0.2) return latin > 0.5 ? 'a language in Latin letters' : named()[0] > 0.2 ? named()[1] : 'another script';
  if (want === 'zh' && share(/[\p{Script=Hiragana}\p{Script=Katakana}]/u) > 0.05) return 'ja';
  if (wantScript || !COMMON[want]) return undefined;
  if (latin < 0.2) return named()[0] > 0.2 ? named()[1] : 'another script';
  if (latin < 0.5) return undefined;
  const words = text.toLowerCase().split(/[^\p{L}]+/u).filter(Boolean);
  if (words.length < 12) return undefined;
  const score = (l: string) => words.filter((w) => COMMON[l].has(w)).length / words.length;
  const best = Object.keys(COMMON).sort((a, b) => score(b) - score(a))[0];
  return best !== want && score(best) >= 0.06 && score(best) >= 4 * score(want) ? best : undefined;
}

/** The narration's language where something says it: the words file's source.language (align.py transcribe writes
 *  it, heard or given), else its provenance.lang (align.py song, which a corrected transcript goes through, writes
 *  it so), else the dub's approved job (dub/job.json "from", the video's language as the director gave it).
 *  undefined when nothing does (eleven.py's words don't say). */
function declaredLanguage(doc: WordsDoc, label: string, vdir: string): { code: string; from: string } | undefined {
  const ok = (c: unknown): c is string => typeof c === 'string' && /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$/i.test(c.trim());
  if (ok(doc.source?.language)) return { code: doc.source.language.trim(), from: `${label}'s source.language` };
  if (ok(doc.provenance?.lang)) return { code: doc.provenance.lang.trim(), from: `${label}'s provenance.lang` };
  if (!vdir) return undefined;
  const job = path.join(vdir, 'dub', 'job.json');
  try { const from = JSON.parse(readText(job))?.from; if (ok(from)) return { code: from.trim(), from: `${path.relative(ROOT, job).replace(/\\/g, '/')}'s "from"` }; } catch {}
  return undefined;
}

function main() {
  const video = opt('video'), code = opt('lang'), wordsArg = opt('words');
  if ((!video && !wordsArg) || !code) fail('needs --video <video> --lang <code> (the video\'s own language from data/words.json, or a translation in videos/<video>/languages/<code>/narration.txt), or --words <words.json> --lang <code> --out <file.srt> for media outside a project');
  if (video && wordsArg) fail('--video or --words, not both');
  if (!/^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$/.test(code)) fail(`--lang ${code}: a language code such as pt-BR, es, ja or zh-Hans`);
  const on = opt('on');
  if (on !== undefined && on !== 'original' && on !== 'dub') fail(`--on ${on}: original (the cues follow the original voice) or dub (the language's dubbed voice)`);
  if (wordsArg && on === 'dub') fail('--on dub needs --video: a dub is placed in a project (dub.py)');
  if (video && opt('translation')) fail('--translation goes with --words; in a project the translation is videos/<video>/languages/<code>/narration.txt');
  if (wordsArg && !opt('out')) fail('--words needs --out <file.srt>: there is no project folder to put it in');
  // (a subtitle file, never another: a run writes over it)
  if (opt('out') && !/\.(srt|vtt)$/i.test(opt('out')!)) fail(`--out ${opt('out')}: a subtitle file's name ends in .srt (SubRip) or .vtt (WebVTT)`);
  const vdir = video ? path.join(ROOT, 'videos', video) : '';
  if (video && !existsSync(path.join(vdir, 'video.json'))) fail(`--video ${video}: no videos/${video}/video.json in ${ROOT}`);
  // a stretch of the video (a short): its own time, its own file
  const wFrom = opt('from') !== undefined ? parseClock(opt('from')!) : undefined;
  const wTo = opt('to') !== undefined ? parseClock(opt('to')!) : undefined;
  if (opt('from') !== undefined && wFrom === undefined) fail(`--from ${opt('from')}: seconds (12.5) or m:ss`);
  if (opt('to') !== undefined && wTo === undefined) fail(`--to ${opt('to')}: seconds (42) or m:ss`);
  const windowed = wFrom !== undefined || wTo !== undefined;
  const wa = wFrom ?? 0, wb = wTo ?? Infinity;
  if (windowed && !(wb > wa)) fail(`--from ${opt('from')} --to ${opt('to')}: the stretch ends before it starts`);
  if (windowed && !opt('out')) fail('a stretch\'s subtitles need --out <file.srt> (its own file: the whole video\'s stays as it is)');
  const stretchOwn = 'A stretch goes to its own file, in the short\'s folder, say: videos/<video>/shorts/<name>/<version>.srt';
  // (by the path given, or by where it really goes, there or not yet: out/ a junction to languages/en/ made
  // out/subtitles.en.srt that file, and a stretch with nothing heard removed the video's older youtube/ copy)
  if (windowed) {
    const given = path.resolve(ROOT, opt('out')!), real = placeOf(given);
    if (wholeVideoFile(given) || wholeVideoFile(real)) fail(`--out ${opt('out')}: that is where a whole video's subtitles go (a subtitles.<code>.srt in languages/<code>/, youtube/ or youtube/<code>/${fold(real) === fold(given) ? '' : `; through a linked folder, it is ${path.relative(ROOT, real).replace(/\\/g, '/')}`}), and --from/--to make a stretch's, which would replace them. ${stretchOwn}`);
  }
  const lang = code.split('-')[0].toLowerCase();
  const rule = subRule(code);
  let fps = 30;
  if (video) try { fps = +JSON.parse(readText(path.join(vdir, 'video.json'))).fps || 30; } catch {}
  if (opt('fps')) { fps = +opt('fps')!; if (!(fps > 0 && fps <= 240)) fail(`--fps ${opt('fps')}: frames a second`); }
  const gap = 2 / fps;
  const rel = (p: string) => path.relative(ROOT, p).replace(/\\/g, '/');
  const wordsFile = wordsArg ? path.resolve(ROOT, wordsArg) : path.join(vdir, 'data', 'words.json');
  if (!existsSync(wordsFile)) fail(wordsArg ? `--words ${wordsArg}: no such file` : `videos/${video}/data/words.json doesn't exist: subtitles are timed on the narration's words (eleven.py tts or align.py writes them; align.py transcribe for speech with no script)`);
  // (words given by path in one video's folder that are really in another's, through a link (videos/v/alt a junction
  // to videos/w/alt): whose they are can't be told, refused. Words given by path make no video's files the run's
  // own, wherever they are: --words writes nothing in a project video's folder (below))
  // (each folder told by what it is: the path's own folders, links unfollowed, and those the file really is in)
  if (wordsArg) {
    let spelled: string | undefined, there: string | undefined, two = false;
    try {
      const given = new Set<string>(), ws = videoFolders(ROOT).slice(1);
      for (let d = path.dirname(wordsFile); ; d = path.dirname(d)) { const e = idOf(d, true); if (e) given.add(e); if (path.dirname(d) === d) break; }
      const above = new Set(keysAbove(realPlace(wordsFile)).map(([k]) => k));
      spelled = ws.find((d) => given.has(idOf(d, true) ?? ''));
      there = ws.find((d) => above.has(keyOf(realPlace(d))));
      two = !!spelled && !!there && keyOf(realPlace(spelled)) !== keyOf(realPlace(there));
    } catch (e) {
      if (!(e instanceof Unread)) throw e;
      fail(`--words ${wordsArg}: ${rel(e.at) || '.'} couldn't be read (${e.message}), so whose subtitles these are can't be told. Nothing was written: make that readable, then run again`);
    }
    if (two && spelled && there) {
      let l: { link: string; to: string } | undefined;
      try { l = linkOn(wordsFile, ROOT); } catch {}
      fail(`--words ${wordsArg}: that path is in ${rel(spelled)}/ and the file is in ${rel(there)}/ (${l ? `${rel(l.link)} is a link to ${rel(l.to) || '.'}` : 'through a link'}): two videos, so whose subtitles these are can't be told. Nothing was written: give the words by the path where they really are, or undo that link`);
    }
  }
  // the folders whole videos' subtitles go in, there or not: the project's, each video's (a linked one too), and
  // the words file's folder and the one above it, both as the path spells them and where they really are (data/ a
  // junction to media/v/data/: the video's languages/ is in media/v/), for this language and every one there
  const subtitleBases = () => {
    const vs = path.join(ROOT, 'videos'), words = path.dirname(wordsFile), real = folderPlace(words);
    const videos = (() => { try { return readdirSync(vs).map((n) => path.join(vs, n)).filter((d) => isFolder(d)); } catch { return []; } })();
    return [ROOT, words, path.dirname(words), real, path.dirname(real), ...videos];
  };
  // (nor, for a stretch, a file in one of those, by where it really is: languages/en/ a junction to shared/ made
  // shared/subtitles.en.srt the video's subtitles, and a stretch with nothing heard there removed them; nor in any
  // language's folder, one not there yet too, in languages/ or youtube/ where they really are; nor a whole video's
  // subtitles by another name: a hard link to one, written, would be it)
  if (windowed) {
    const target = path.resolve(ROOT, opt('out')!), at = path.dirname(placeOf(target));
    const bases = subtitleBases(), folders = wholeVideoFolders(bases, [code]);
    // (one folder, told by what each is; where that can't be told, one: the stretch is refused)
    const oneFolder = (a: string, b: string) => samePlaceAs(path.join(a, 'x'), path.join(b, 'x')) !== false;
    const home = folders.find((d) => oneFolder(d, at)) ?? bases.flatMap((b) => [path.join(b, 'languages'), path.join(b, 'youtube')])
      .filter((d) => oneFolder(d, path.dirname(at))).map((d) => path.join(d, path.basename(at)))[0];
    if (home) fail(`--out ${opt('out')}: that is in ${rel(home)}/${fold(home) === fold(path.dirname(target)) ? '' : ` (${rel(path.dirname(target)) || '.'}/ is that folder, linked)`}, where a whole video's subtitles go, and --from/--to make a stretch's, which would replace them or pass for them. ${stretchOwn}`);
    const twin = wholeVideoFiles(folders).find((f) => oneFile(f, target));
    if (twin) fail(`--out ${opt('out')}: that is ${rel(twin)}, the same file by another name (a hard link), a whole video's subtitles, and --from/--to make a stretch's, which would replace them. ${stretchOwn}`);
    // (and, whatever folder it is in, never named as a whole video's subtitles are, nor in a folder holding a file so
    // named, where it really is: two rules that need none of those folders found. A stretch's file is <version>.srt
    // in its short's folder)
    if (/^subtitles\..+\.srt$/i.test(path.basename(target))) fail(`--out ${opt('out')}: subtitles.<code>.srt is the name of a whole video's subtitles, what a package uploads, and --from/--to make a stretch's, which would pass for them or replace them. ${stretchOwn}`);
    const named = (() => { try { return readdirSync(at).find((f) => /^subtitles\..+\.srt$/i.test(f)); } catch { return undefined; } })();
    if (named) fail(`--out ${opt('out')}: its folder${fold(at) === fold(path.dirname(target)) ? '' : ` (${rel(at) || '.'}/, where it really is)`} holds ${named}, a whole video's subtitles by their name, so it is taken for one of their folders, and --from/--to make a stretch's, which would pass for them. ${stretchOwn}`);
  }
  const orig: WordsDoc = readJson(wordsFile);
  const len = video ? videoLength(video) : opt('duration') ? videoLengthGiven() : { seconds: undefined, from: 'unknown' };
  const videoEnd = len.seconds ?? Infinity;
  // (a words file outside a project is in its media's time already: no mix record or segment moves it)
  // (heard.ts: the mix where its record holds, the file they were timed on, each segment on its own; not cut at the
  // video's end there, since a word past it is cut below, and counted. What it can't tell is weighed only up to that
  // end, as snap and youtube.ts check weigh it: a difference after the last frame is none)
  const timing = video ? wordsTiming(vdir, orig, Infinity, videoEnd) : { pieces: AS_THEY_ARE, how: '', notes: [] as string[] };
  const wordsLabel = video ? `videos/${video}/data/words.json` : rel(wordsFile);
  // (a word whose text isn't a string, null or a number, or whose time isn't a number of seconds, makes the file
  // unreadable, its line named: heard.ts's wordsFlaw. A null was shown as "null", and counted as heard; an end "0.8"
  // was shown, and left out of where the words are heard)
  const flaw = wordsFlaw(orig);
  if (flaw) fail(`${wordsLabel} can't be read as timed words: ${flaw}. Give it its ${/has no time/.test(flaw) ? 'time, in seconds' : 'text'}, or take it out, then run again`);
  // (in their own time, as spoken; put on the video's clock where it plays them (timing.pieces) once split into
  // words, after a translation's sentences are matched to these: words it doesn't play, before 0 s, outside the
  // narration's block or a segment, aren't in the video, and are left out. A blank word (a timed space, "" or a line
  // break: heard.ts's spoken) says nothing, and is dropped first, each line kept in its place: a " " line, paired
  // with "Falso.", showed it over another file's second)
  const full = (orig.lines ?? []).map((l) => (l.words ?? []).filter((w) => typeof w.start === 'number' && spoken(w)).map((w) => ({ w: w.w, start: w.start, end: w.end })));
  let pieces = timing.pieces; // (where the words are heard: the video's mix or their own file, or a dub's whole track)
  // (whether any of the original narration is heard in the video, whatever voice the subtitles follow: a whole video's
  // run that hears none changes no file there but to the same bytes, below. None timed, only blank words, or where
  // they are heard can't be told (no piece), is none heard)
  const said = full.some((l) => l.length > 0);
  const origHeard = !!video && mapWords(full.flat(), timing.pieces).some((t) => heardIn(t, 0, videoEnd));
  const end = Math.min(videoEnd, wb); // (where subtitles stop: the video's end, or the stretch's)
  // (a word heard between a and b; a window that ends before it starts, a voice block placed after the video's end,
  // holds no word at all. Inside by a microsecond or more, as heard.ts and snap compare times (EPS, the render's
  // precision): a word starting within a microsecond of a stretch's end is outside it, as is one ending within a
  // microsecond of its start, so --to 1.366667 for a sentence that starts at 41/30 s leaves it out: heard.ts's
  // heardIn, the rule youtube.ts check asks of a dub's words too)
  const at = heardIn;
  const { dir: pkg, legacy } = video ? langDir(vdir, code) : { dir: '', legacy: false };
  const narration = video ? path.join(pkg, 'narration.txt') : opt('translation') ? path.resolve(ROOT, opt('translation')!) : '';
  if (narration && opt('translation') && !existsSync(narration)) fail(`--translation ${opt('translation')}: no such file`);
  const placedFile = video ? path.join(vdir, 'dub', code, 'data', 'words-placed.json') : '';
  // (what the dub says: the translation, or a script of its own where the performance departs from it (dub.py), which
  // the dubbed voice's subtitles follow while the original voice's keep the translation)
  const ownScript = video ? path.join(vdir, 'dub', code, 'dub.txt') : '';
  const dubScript = ownScript && existsSync(ownScript) ? ownScript : narration;
  let words: Timed[] = [];
  let from = '';
  const notes: string[] = [...timing.notes];
  // (translated sentences the video plays only part of, each time it does: the run stops for them, below)
  const inPart: (Pair & { play: Play })[] = [];
  const asHeard = opts.has('as-heard');
  const translated = !!narration && existsSync(narration);
  if (on === 'dub' && !translated) fail(`--on dub: there is no ${video ? rel(path.join(pkg, 'narration.txt')) : 'translation'}, so no dub of it (the video's own language follows its own voice)`);
  if (asHeard && !translated) fail(`--as-heard goes with a translation (${video ? rel(path.join(pkg, 'narration.txt')) : '--translation'}): the video's own language is shown as it is heard already`);
  // (a language with no translation is the video's own: one the narration is declared not to be in, or whose words
  // read as another language, is a missing translation, never subtitles in English under a Spanish name)
  if (!translated && !opts.has('own')) {
    const first = `--lang ${code}: there is no ${video ? rel(path.join(pkg, 'narration.txt')) : '--translation'}`;
    const then = `A translation comes first (${video ? `dub.py source writes the text to translate; it goes in ${rel(path.join(pkg, 'narration.txt'))}` : 'pass it with --translation'}); if the narration really is in ${code}, add --own`;
    const declared = declaredLanguage(orig, wordsLabel, vdir);
    if (declared && declared.code.split('-')[0].toLowerCase() !== lang) fail(`${first}, and the narration is in ${declared.code} (${declared.from}), not ${code}. ${then}`);
    const as = declared ? undefined : readsAs(full.flat().map((w) => w.w).join(' '), lang);
    if (as) fail(`${first}, and the narration reads as ${as}, not ${code}. ${then}`);
  }
  // (a stretch of a translation says which voice it plays over: a short in Spanish over the original voice, or over
  // the Spanish dub)
  if (translated && windowed && !on) fail(`a stretch of a translation needs --on original (captions over the original voice) or --on dub (over the ${code} dub)`);
  // (where the narration's words are heard can't be told (heard.ts's ambiguous: the file they name with no sha256
  // to tell it by, a file played not read that could hold one): it isn't guessed, and nothing is written. Words with
  // no time to place need none of it (notes alone are written, as youtube.ts check asks), nor does a dub placed in
  // video time. `onDub`: timed on the dub's voice)
  let onDub = false;
  const told = () => {
    const why = (timing as { ambiguous?: string }).ambiguous;
    if (why && said) fail(`where ${wordsLabel}'s words are heard can't be told, so no subtitles were written: ${why}`);
  };
  if (!translated) {
    told();
    words = full.flat();
    from = `${video ? 'the video\'s own narration, ' : ''}${wordsLabel}${timing.how}`;
  } else {
    const paras = paragraphsOf(narration);
    if (paras.length !== full.length) fail(`${rel(narration)} has ${paras.length} paragraphs and the narration ${full.length} lines: one paragraph per line, in order`);
    // the dub placed from this text, when there is one (dub.py records the text it placed, since words its mix trims
    // are left out on purpose: compared word for word, a run of spaces as one, so "now here" is never "nowhere"; an
    // older placement is checked by its words, spaces aside, since its words needn't split where the text's spaces
    // are: a Japanese sentence timed whole, or in pieces)
    let dubbed: WordsDoc | undefined;
    // (the whole video's file for the language, in either of its places, that an --out names: never the other voice's)
    const wholeOut = () => {
      const target = path.resolve(ROOT, opt('out')!);
      return [pkg, path.join(vdir, 'languages', code), path.join(vdir, 'youtube', code)].map((d) => path.join(d, `subtitles.${code}.srt`)).find((f) => oneFile(f, target));
    };
    // (the original voice's subtitles in a file of their own, not the whole video's: the dub's placement isn't read,
    // so one that can't be read, "{" say, stops nothing)
    const ownVoice = !!video && on === 'original' && !!opt('out') && !wholeOut();
    if (placedFile && existsSync(placedFile) && !ownVoice) {
      const doc: WordsDoc = readJson(placedFile);
      // (heard.ts's placedFromText. A placement that can't be read as one is no proof the translation changed: which
      // voice the subtitles follow can't be told, and nothing is written)
      const from = placedFromText(doc, dubScript === narration ? paras : paragraphsOf(dubScript));
      if (from === undefined) fail(`the dub placed for ${code}, videos/${video}/dub/${code}/data/words-placed.json, can't be read as a placement (${placementFlaw(doc)}), so whether ${rel(narration)}'s subtitles follow its voice can't be told; nothing was written or removed. Place the dub again (soundtrack's dub.py place), then run again`);
      if (from) dubbed = doc;
      else if (on === 'dub') fail(`--on dub: the dub in videos/${video}/dub/${code}/ was placed from another text than ${path.basename(dubScript)} (place it again: dub.py place)`);
      else if (on !== 'original') notes.push(`the dub in videos/${video}/dub/${code}/ was placed from another text than ${path.basename(dubScript)}: timed on the original instead (place the dub again to time them on its voice)`);
    } else if (on === 'dub') fail(`--on dub: no dub placed for ${code} yet (videos/${video}/dub/${code}/data/words-placed.json; soundtrack's dub.py place)`);
    // (the whole video's subtitles.<code>.srt follows the voice it is uploaded with: the dub once placed. The other
    // voice's subtitles are another file)
    const auto = dubbed ? 'dub' : 'original';
    if (on && on !== auto && !windowed && !opt('out')) fail(`--on ${on}: ${rel(path.join(pkg, `subtitles.${code}.srt`))} follows the ${auto === 'dub' ? 'dubbed voice' : 'original voice'}; the other voice's subtitles need --out <file>`);
    // (nor --out naming that file, in either of the language's places: the other voice's would replace it)
    if (on && on !== auto && video && opt('out')) {
      const whole = wholeOut();
      if (whole) fail(`--on ${on} --out ${opt('out')}: that would replace ${rel(whole)}, the whole video's ${code} subtitles, which follow the ${auto === 'dub' ? `dubbed voice (the dub placed from ${rel(narration)})` : 'original voice'}. The ${on === 'original' ? 'original' : 'dubbed'} voice's go to a file of their own`);
    }
    const placed = (on ?? auto) === 'dub' ? dubbed : undefined;
    if (placed) {
      onDub = true;
      words = (placed.lines ?? []).flatMap((l) => (l.words ?? []).map((w) => ({ w: String(w.w), start: w.start, end: w.end })));
      pieces = AS_THEY_ARE; // (placed in video time)
      from = `${rel(dubScript)}, timed on its dubbed voice (videos/${video}/dub/${code}/data/words-placed.json)`;
    } else {
      told();
      // each translated sentence shown while its original sentence is spoken (the paragraph's, when they don't match:
      // heard.ts's sentencePairs), once each time the video plays it (heard.ts's playsOf: its placements grouped into
      // plays, a replay or a jump back one of its own, a sentence split by a pause cut out or silence put in one, its
      // pieces in their order), where a play holds some of its words before the video's end (and inside the stretch),
      // never over a pause alone (a pause played alone had "Hola mundo." over silence). A jump back plays it in part
      // twice ("car." then "Red" had "rojo. Coche" shown for "Coche rojo."). Its words are spread by length over the
      // speech the play holds (each placement's, cut at the video's end and the stretch's edges), each shown in the
      // placement holding most of its share, so a sentence split by silence put in says "Hola!" once, not "Hola!
      // Hola!". A play missing some of the sentence's words (cut from inside, by the video's end or by a stretch's
      // edge) plays it in part, and the translation of the whole sentence may not say what is heard ("Do not enter."
      // with "not" cut reads "Do enter.", and "No entres." was shown): the run stops for it, below, unless --as-heard
      // says the translation is of what the video plays (then spread over the words heard, "Hola!" over "Good")
      const placedT: Timed[] = [];
      let whole = 0, trimmedOut = 0;
      const lo = wa, hi = Math.min(videoEnd, wb);
      for (const pair of sentencePairs(paras, full, code, rule.spaced)) {
        const { tw, ows, matched } = pair;
        // (one the video plays none of before its end: left out, and counted)
        if (!playsOf(ows, pieces, 0, videoEnd).length) { trimmedOut++; continue; }
        let shown = false;
        for (const play of playsOf(ows, pieces, lo, hi)) {
          if (play.missing.length && !asHeard) { inPart.push({ ...pair, play }); continue; }
          // (the speech the play holds: each placement's, a pause under a second inside it counted in, as runsOf has
          // it; a pause cut out between two placements isn't)
          const runs: [number, number][] = [];
          for (const r of play.placed.flatMap((x) => runsOf(x.words)).sort((a, b) => a[0] - b[0])) {
            const last = runs[runs.length - 1];
            if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
            else runs.push([r[0], r[1]]);
          }
          const t = tw.map((w) => ({ ...w }));
          spreadOver(t, runs, lang);
          for (const w of t) {
            // (the placement holding most of its share, the first the video plays when two hold as much; there, on the
            // video's clock)
            const held = (x: Placed) => Math.min(w.end, x.hi) - Math.max(w.start, x.lo);
            const x = play.placed.reduce((b, y) => (held(y) > held(b) + EPS ? y : b));
            const a = Math.min(Math.max(w.start, x.lo), x.hi);
            placedT.push({ ...w, start: a + x.pc.off, end: Math.max(a, Math.min(w.end, x.hi)) + x.pc.off });
          }
          shown = true;
        }
        if (shown && !matched) whole++;
      }
      words = placedT.sort((a, b) => a.start - b.start);
      pieces = AS_THEY_ARE; // (on the video's clock now, play by play)
      if (trimmedOut) notes.push(`${trimmedOut} translated sentence(s) left out: the video doesn't play their original (its mix, its segments or its end cut the narration there)`);
      from = `${rel(narration)}, each sentence shown while its original is spoken (${wordsLabel})${asHeard ? '; --as-heard: where the video plays one in part, the translation is of what it plays, spread over the words heard' : ''}`;
      if (whole) notes.push(`${whole} paragraph(s) whose sentences don't match the original's one for one: each spread over its original line's speech by length (never over a pause of a second or more), so a word may show a little before or after its moment; a sentence for each of the original's times them exactly`);
    }
  }
  // a translated sentence the video plays only part of (some of its words not at all), and no --as-heard: nothing
  // written, a file from before kept as it was, exit 2, each named with what is heard of it, and the ways on
  if (inPart.length) {
    const target = opt('out') ? path.resolve(ROOT, opt('out')!) : path.join(pkg, `subtitles.${code}.srt`);
    const had = existsSync(target), s2 = (t: number) => `${t.toFixed(2)} s`;
    // (counted as sentences, each played in part once or more: one played back to front is one, in two places)
    const n = new Set(inPart.map((x) => `${x.para}\n${joinTimed(x.tw)}`)).size, many = n > 1;
    const places = inPart.length > n ? ` (in ${inPart.length} places)` : '';
    console.error(`subtitles: no subtitles written: the video plays only part of ${many ? `${n} sentences` : 'a sentence'}${places} whose translation would be shown over ${many ? 'them' : 'it'}, and a translation of a whole sentence may not say what is heard of it ("Do not enter." with "not" cut out reads "Do enter.", and "No entres." would still show)${had ? `; ${rel(target)}, from before, is kept as it was` : ''}.`);
    for (const { tw, ows, matched, para, play } of inPart) {
      const t0 = Math.min(...play.placed.flatMap((x) => x.words.map((w) => w.start + x.pc.off)));
      // (in a stretch, where all of it runs in the video, when the placements that play it hold it all: an edge to move)
      const all = windowed ? playsOf(ows, play.placed.map((x) => x.pc), 0, videoEnd) : [];
      const runs = all.length === 1 && !all[0].missing.length ? all[0].placed.flatMap((x) => x.words.map((w) => [w.start + x.pc.off, w.end + x.pc.off])) : [];
      const where = runs.length ? `; all of it runs from ${s2(Math.min(...runs.map((r) => r[0])))} to ${s2(Math.max(...runs.map((r) => r[1])))} in the video` : '';
      console.error(`  "${joinTimed(tw)}" (paragraph ${para}${matched ? '' : ', taken whole: its sentences don\'t match the original\'s one for one'}) at ${s2(t0)}: the video plays "${heardOf(ows, play.missing)}" of "${heardOf(ows, [])}"${where}`);
    }
    console.error(`  Ways on: play the whole sentence (cutting the pauses inside it, or adding some, is fine)${windowed ? '; move the stretch\'s edges to hold all of it' : ''}; or translate the line as heard, put that in ${rel(narration)}, and run this again with --as-heard (the translation then says what the video plays of each sentence it plays in part).${inPart.some((x) => !x.matched) ? ' A paragraph whose sentences don\'t match the original\'s one for one is taken whole: split it into the original\'s sentences, one for one, so only the ones played in part need this.' : ''}`);
    for (const n of notes) console.error(`  note: ${n}`);
    process.exit(2);
  }
  // only what is heard, inside the video (and the stretch): words outside where they play and after the end go into
  // no subtitle. Put on the video's clock and cut once a timed run with no spaces (a Japanese sentence) is split into
  // its words, so its time isn't squeezed into what is left, and before they are grouped, so none joins a subtitle
  // that starts in time; a word an edge cuts is cut there. (A subtitle doesn't stay past the end either: the reading
  // time a last line would want.)
  const all = mapWords(toks(words, lang, rule.spaced), pieces);
  const lo = wa, hi = end;
  const inside = all.filter((t) => at(t, 0, wb));
  const heard = all.filter((t) => at(t, lo, hi)).map((t) => ({ ...t, start: Math.max(lo, t.start), end: Math.min(hi, t.end) }));
  if (heard.length < inside.length && videoEnd < wb) notes.push(`${inside.length - heard.length} word(s) after the video's end (${clock(videoEnd)}, from ${len.from}): left out`);
  // a stretch's edges: a word or a sentence it cuts, and where that sentence starts or ends (to move the edge there)
  if (windowed) {
    const spoken = all.filter((t) => at(t, 0, videoEnd));
    // (the first word ending after --from, the last starting before --to, each by a microsecond or more, as at()
    // has them: none at all when the stretch is over before the narration starts, or starts after it ends; an edge
    // within a microsecond of a word's start or end cuts nothing)
    const first = spoken.findIndex((t) => t.end > wa + EPS), back = [...spoken].reverse().findIndex((t) => t.start < wb - EPS);
    const last = back < 0 ? -1 : spoken.length - 1 - back;
    const s2 = (t: number) => `${t.toFixed(2)} s`;
    if (first >= 0 && first <= last) {
      const f = spoken[first];
      if (f.start < wa - EPS) notes.push(`--from ${s2(wa)} cuts the word "${f.text}" (${s2(f.start)} to ${s2(f.end)})`);
      if (first > 0 && !spoken[first - 1].sent) {
        let k = first - 1;
        while (k > 0 && !spoken[k - 1].sent) k--;
        notes.push(`--from ${s2(wa)} starts inside a sentence: it starts at ${s2(spoken[k].start)} ("${joinWords(spoken.slice(k, Math.min(k + 5, first + 1)), rule.spaced)}...")`);
      }
      const l = spoken[last];
      if (l.end > wb + EPS) notes.push(`--to ${s2(wb)} cuts the word "${l.text}" (${s2(l.start)} to ${s2(l.end)})`);
      if (!l.sent && last < spoken.length - 1) {
        let k = last;
        while (k < spoken.length - 1 && !spoken[k].sent) k++;
        notes.push(`--to ${s2(wb)} ends inside a sentence: it ends at ${s2(spoken[k].end)} ("...${joinWords(spoken.slice(Math.max(last, k - 4), k + 1), rule.spaced)}")`);
      }
    } else notes.push(`nothing of the narration is heard between ${s2(wa)} and ${s2(wb)}`);
  }
  const built = buildCues(heard, lang, rule, gap);
  const long = built.long;
  const cues = built.cues;
  // a subtitle near the end ends with it, and starts earlier when that leaves it too short to read
  cues.forEach((c, i) => {
    c.end = Math.min(c.end, end);
    if (c.end - c.start < SUB_MIN) c.start = Math.max(i ? cues[i - 1].end + gap : wa, Math.min(c.start, c.end - SUB_MIN));
  });
  // timed notes for words the picture shows (the language folder's notes.tsv: time, seconds, text), where no subtitle
  // is (the video's own language: its folder's notes.tsv, or an older project's youtube/notes.<code>.tsv)
  // (notes left in the older youtube/<code>/ while languages/<code>/ has none: read there, and said, when they were
  // written for the text used: the same translation there, or, for the video's own language, no translation there.
  // Notes for another translation stay out, and that is said too. Which file: heard.ts's notesFileOf, the rule
  // youtube.ts check asks too)
  const olderDir = video ? path.join(vdir, 'youtube', code) : '';
  const olderNotes = video ? path.join(olderDir, 'notes.tsv') : '', olderText = video ? path.join(olderDir, 'narration.txt') : '';
  const picked = video && !opt('notes') ? notesFileOf(vdir, code) : undefined;
  const notesFile = opt('notes') ? path.resolve(ROOT, opt('notes')!) : picked?.file ?? '';
  if (picked?.older) notes.push(`${rel(pkg)}/ has no notes.tsv: read the older ${rel(olderNotes)} (move it to ${rel(pkg)}/, so the language's notes are in one place)`);
  else if (picked?.skipped) {
    notes.push(`${rel(olderNotes)} not read: ${existsSync(olderText) ? `it was written for another translation (${rel(olderText)} isn't the text of ${rel(narration)})` : `nothing in ${rel(olderDir)}/ says which translation it was written for (it has no narration.txt)`}; move it to ${rel(pkg)}/ if its notes still apply`);
  }
  if (opt('notes') && !existsSync(notesFile)) fail(`--notes ${opt('notes')}: no such file`);
  let placedNotes = 0;
  if (notesFile && existsSync(notesFile)) {
    for (const [k, raw] of readText(notesFile).split('\n').entries()) {
      if (!raw.trim() || raw.trim().startsWith('#')) continue;
      const [t, d, ...txt] = raw.split('\t');
      const a = noteTime(t?.trim() ?? ''), nlen = +(d ?? '');
      if (a === undefined || !(nlen > 0) || !txt.join('\t').trim()) fail(`${path.basename(notesFile)} line ${k + 1}: time<TAB>seconds<TAB>text`);
      if (a + nlen <= wa || a >= wb) continue; // (outside the stretch)
      // (what is already there, narration and the notes placed so far, in order)
      const prev = [...cues].reverse().find((c) => c.start <= a), next = cues.find((c) => c.start > a);
      const s = Math.max(a, wa, prev ? prev.end + gap : 0), e = Math.min(a + nlen, next ? next.start - gap : Infinity);
      if (e - s < 1) { notes.push(`note at ${clock(a)} dropped: under a second free of narration there`); continue; }
      const text = txt.join(' ').trim();
      // (its words carry the spaces of its text, as a translation's do: "สวัสดี ครับ" keeps its space in Thai)
      const lines = breakLines(toks(text.split(/\s+/).map((w) => ({ w, start: s, end: e, space: true })), lang, rule.spaced), lang, rule) ?? [text];
      if (s >= end || Math.min(e, end) - s < 1) { notes.push(`note at ${clock(a)} dropped: under a second free of narration before the ${windowed ? 'stretch\'s' : 'video\'s'} end`); continue; }
      cues.push({ start: s, end: Math.min(e, end), lines, toks: [], note: true });
      cues.sort((x, y) => x.start - y.start);
      placedNotes++;
    }
    cues.sort((x, y) => x.start - y.start);
  }
  let out = opt('out') ? path.resolve(ROOT, opt('out')!) : path.join(pkg, `subtitles.${code}.srt`);
  // (whose a file is: a video's run owns its own folder, and nothing another video reaches (claimedBy); words given by
  // path own no project video's files at all, only this folder's package, where one goes beside media outside a
  // project)
  const own = video ? [vdir] : [ROOT];
  // (a file is written, replaced or removed only when it is plainly this video's own: notPlainlyOwn, named when it isn't)
  const notOwn = (f: string) => notPlainlyOwn(f, ROOT, own);
  // (whether a name is taken: a file, or a link, to a place there or not)
  const taken = (f: string) => { try { lstatSync(f); return true; } catch (e) { return !absent(e); } };
  // (why a file there can't be read, held open say: never called one to delete, unread. '': it can)
  const unreadable = (f: string) => { try { readFileSync(f); return ''; } catch (e) { return `couldn't be read (${(e as { code?: string }).code ?? (e as Error).message})`; } };
  // (named as that video has it, and how it is reached: one folder by two paths, or more. A file another video
  // reaches by a link of its own is said by that link instead: linkSaid)
  const theirs = (f: string, c: { video: string; folder: string; name?: string }) => {
    const ways = [...new Map([path.dirname(path.resolve(f)), c.folder, path.dirname(placeOf(f))].map((d) => [fold(d), d] as [string, string])).values()].map((d) => `${rel(d) || '.'}/`);
    const subs = /^(youtube([\\/][^\\/]+)?|languages[\\/][^\\/]+)$/.test(path.relative(c.video, c.folder));
    return `${rel(c.video) || 'this folder'}'s too: ${rel(path.join(c.folder, c.name ?? path.basename(f)))}, ${subs ? 'where its subtitles are read from' : 'in its folder'}${ways.length > 1 ? ` (${ways.slice(0, -1).join(', ')} and ${ways[ways.length - 1]} are one folder, through a link)` : ''}`;
  };
  // (what keeps a file from being plainly this video's: a link at it, on its path or leading to it, and where it
  // leads, and whose, another video's (linkSaid); or a folder or entry that couldn't be read, or a walk past its
  // bound. And what to do about it)
  const unreadSaid = (u: NonNullable<NotOwn['unread']>) => u.bound ? `past ${rel(u.at) || '.'}, ${u.why}, and a link beyond could lead to it` : `${rel(u.at) || '.'} couldn't be read (${u.why}), and a link there could lead to it`;
  const linked = (f: string, w: NotOwn) => w.unread ? `whether it is can't be told: ${unreadSaid(w.unread)}`
    : w.entry ? `it is itself a link, to ${rel(w.to!) || '.'}${existsSync(f) ? '' : ' (not there)'}, so the run would write where that leads`
    : w.onPath ? `its path goes through ${rel(w.link!)}, a link to ${rel(w.to!) || '.'}`
    : linkSaid(w, rel);
  const undo = (w: NotOwn) => w.unread ? (w.unread.bound ? 'undo that link, or keep fewer entries behind it' : 'make that readable') : w.entry ? 'remove that link' : 'undo that link';
  // the video's own language, with youtube/subtitles.<code>.srt there (youtube.ts srt writes them there, and any
  // project from before 0.24.0 kept them there) and none in languages/<code>/: that file is rewritten where it is, so
  // what its uploads pick up never goes stale. youtube.ts srt, the older command, keeps it there (--own-in-youtube)
  // even when it isn't there yet, or a run before removed it
  const olderOwn = video ? path.join(vdir, 'youtube', `subtitles.${code}.srt`) : '';
  // (that file is the video's own older copy, the run's to write, rewrite or call one to delete, only while
  // it is plainly the video's own (notPlainlyOwn: no other video reaches it, no link at it, on its path or leading to
  // it or a folder it is in from anywhere a video reaches, even one of this video's: languages/es/ or youtube/en/ a
  // junction to youtube/), there or not yet, and isn't the language's own file by another path)
  let olderWhy: NotOwn | undefined | null = null;
  const olderOf = () => olderWhy === null ? (olderWhy = video ? notOwn(olderOwn) : undefined) : olderWhy;
  // (apart from the language's file unless plainly one place with it: where that can't be told, apart, so the older
  // copy is still dealt with or named)
  const olderApart = () => !!video && !translated && ![path.join(vdir, 'languages', code), path.join(vdir, 'youtube', code)].some((d) => samePlaceAs(path.join(d, `subtitles.${code}.srt`), olderOwn) === true) && !olderOf();
  // (why the older copy stays: another video's, a link, or a folder that couldn't be read)
  const olderStays = (w: NotOwn) => w.claim && !w.link ? `it is ${theirs(olderOwn, w.claim)}` : linked(olderOwn, w);
  const olderHad = !!video && existsSync(olderOwn);
  const inPlace = !!video && !opt('out') && !translated && !taken(out) && (olderHad || opts.has('own-in-youtube')) && olderApart();
  if (inPlace) out = olderOwn;
  // (the whole video's subtitles written to the language's own file, languages/<code>/subtitles.<code>.srt, by default
  // or by an --out spelling that path exactly: its . and .. aside (and on Windows the drive's letter, which names no
  // folder), every letter as it is. Only then is the older copy this run's to call one to delete: proof by
  // the path given, never by what a name there is (Backup.srt, a hard link's other name, took the older copy with
  // it), nor by how a folder takes a letter's case (Subtitles.en.srt, a file of its own where a folder minds case,
  // took it too). Any other --out is a file of its own, a hard link to that file too, and a stretch is never that
  // file. But an --out that is that file by another path (a linked folder, an 8.3 name), or may be (where that can't
  // be told), or only reads like it (a letter in another case, or one that looks alike: the long s for s, the Kelvin
  // sign for K), would write or remove the video's own file while the older copy stayed the one uploaded, or a file of
  // its own while the run took it for that one: refused, before anything changes (below, once a file another video
  // reaches is refused, named as that))
  const spelled = (p: string) => { const r = path.resolve(p); return process.platform === 'win32' ? r.replace(/^[a-z]:/, (d) => d.toUpperCase()) : r; };
  const ownFile = path.join(pkg, `subtitles.${code}.srt`);
  const toOwn = !!video && !windowed && spelled(out) === spelled(ownFile);
  // (true of a new project and an old one alike: nothing here says how old the file is)
  const sayOlder = () => {
    if (inPlace && olderHad) console.log(`  (${rel(olderOwn)} holds the video's own subtitles while ${rel(pkg)}/ has none, so it is rewritten there, in place, and what its uploads use stays current; to keep them in ${rel(pkg)}/ instead, move the file there)`);
    else if (inPlace && cues.length) console.log(`  (youtube.ts srt writes the video's own subtitles where it always has, ${rel(olderOwn)}, while ${rel(pkg)}/ has none; subtitles.ts, run directly, rewrites that file in place while it is there)`);
    else if (toOwn && existsSync(olderOwn) && olderApart()) {
      // (named one to delete only when it is a subtitle file this run could read: a folder there, by that name, isn't)
      const not = (() => { try { const st = statSync(olderOwn); if (!st.isFile()) return st.isDirectory() ? 'is a folder' : 'isn\'t a file'; readFileSync(olderOwn); return ''; } catch (e) { return `couldn't be read (${(e as { code?: string }).code ?? (e as Error).message})`; } })();
      console.log(not ? `  note: ${rel(olderOwn)}, where an older copy would be, ${not}, not a subtitle file: left as it is, and no file to delete; ${rel(out)} is this video's, the one its package uploads`
        : `  note: ${rel(olderOwn)} is an older copy: the video's own subtitles are written to ${rel(out)} once that is there; delete the other, so only ${rel(out)} is uploaded`);
    }
    else if (toOwn && cues.length && existsSync(olderOwn) && olderOf()) console.log(`  note: ${rel(olderOwn)} was left as it is: ${olderStays(olderOf()!)}; ${rel(out)} is this video's, the one its package uploads`);
  };
  // never a file this run reads (its words, its translation, its notes, the dub's placed words, the mix's record...),
  // by its path or as the same file by another name: written over, it would be lost
  const reads: [string, string][] = [[wordsFile, 'the timed words'], [narration, 'the translation'], [ownScript, 'the dub\'s script'], [notesFile, 'the notes'],
    ...(video ? [[path.join(vdir, 'video.json'), 'video.json'], [placedFile, 'the dub\'s placed words'], [path.join(vdir, 'audio', 'mix.wav.request.json'), 'the mix\'s record'],
      [path.join(vdir, 'data', 'audio.json'), 'data/audio.json'], [path.join(vdir, 'dub', 'job.json'), 'the dub\'s job'], [path.join(ROOT, 'out', video, `${video}.mp4`), 'the final render'],
      [path.join(vdir, 'youtube', `notes.${code}.tsv`), 'the older notes'], [olderNotes, 'the older notes'], [olderText, 'the older translation'],
      ...playedAudio(vdir).segs.map((s) => [s.file, 'the audio video.json plays'] as [string, string])] as [string, string][] : [])];
  const clash = reads.find(([f]) => f && oneFile(f, out));
  if (clash) fail(`${opt('out') ? `--out ${opt('out')}` : rel(out)}: that is ${clash[1]} (${rel(clash[0])}${fold(clash[0]) === fold(out) ? '' : samePlaceAs(clash[0], out) !== false ? ', through a linked folder' : ', the same file by another name'}), which this run reads; ${opt('out') ? 'subtitles go to a file of their own' : 'pass --out <file.srt> for the subtitles'}`);
  // nor a file another video reaches (claimedBy: its folder, and anywhere its links lead, on through the links there),
  // written (or, as runs did when nothing was heard, removed): refused before anything changes (videos/v/languages/en/
  // a junction to videos/w/youtube/ had w's file replaced by v's; videos/w/languages/ one to shared/, and shared/en/
  // one to videos/v/youtube/, had a run for v remove the file w uploads). Words given by path write nothing in any
  // project video's folder: its subtitles, under languages/ or youtube/, or a short's, are made with --video, which
  // checks what the project holds (the older copy, the placed dub, the voice). And a file is written, replaced or
  // removed only when it is plainly this video's own (notPlainlyOwn), there or not yet: a link at it (to a place there
  // or not), on its path, or anywhere a video reaches leading to it or a folder it is in, a dangling file link in
  // another video's youtube/ too, and it is refused, the link named; a folder there that couldn't be read, or a walk
  // past its bound, too, since a link in it could lead there. --print writes nowhere, so whose the file is doesn't
  // matter to it: what it would hold is the same (youtube.ts check says whose it is)
  const outWhy = opts.has('print') ? undefined : notOwn(out);
  const outLabel = opt('out') ? `--out ${opt('out')}` : rel(out);
  if (outWhy?.claim && outWhy.link && !video) fail(`${outLabel}: ${linked(out, outWhy)}, and --words never writes or removes a project video's files. Nothing was changed: undo that link, or give --out a file no project video reaches, then run again`);
  if (outWhy?.claim && !video) {
    const c = outWhy.claim, subs = /^(youtube([\\/][^\\/]+)?|languages[\\/][^\\/]+)$/.test(path.relative(c.video, c.folder));
    fail(`${outLabel}: that is in ${rel(c.video)}/, a project video's folder (${subs ? 'its subtitles' : 'a file of its'}: ${rel(path.join(c.folder, c.name ?? path.basename(out)))}), and --words never writes or removes a project video's files. Nothing was changed: run it with --video ${path.basename(c.video)} in place of --words${opt('translation') ? ' and --translation' : ''}, which checks what the project holds (the older copy, the placed dub, the voice)`);
  }
  if (outWhy?.claim && !outWhy.link) fail(`${outLabel}: that is ${theirs(out, outWhy.claim)}, and a run for videos/${video} never writes or removes another video's subtitles. Nothing was changed: ${opt('out') ? 'subtitles go to a file of this video\'s' : 'unlink that folder, so each video\'s subtitles are its own'}, then run again`);
  // (a folder, or anything but a file, where the subtitles go: never written over, nor called one to delete, on any
  // branch (a stretch's, words given by path, a whole video's): a folder clip.srt holding Keep.txt was called captions
  // from before, to delete. --print writes nowhere, so what is there is no matter to it)
  const outKind = (() => { try { const st = lstatSync(out); return st.isFile() || st.isSymbolicLink() ? '' : st.isDirectory() ? 'a folder' : 'not a file (a device or a pipe, say)'; } catch { return ''; } })();
  if (outKind && !opts.has('print')) fail(`${opt('out') ? `--out ${opt('out')}: ` : ''}${rel(out)} is ${outKind}, not a subtitle file: nothing written; choose another --out or move it, then run again`);
  if (outWhy) fail(`${outLabel}: ${taken(out) ? `${rel(out)} is there from before, and a run replaces or removes a file` : `${rel(out)} isn't there yet, and a run writes a file`} only when it is plainly this video's own; but ${linked(out, outWhy)}. Nothing was changed: ${undo(outWhy)}${opt('out') && !outWhy.unread ? ', or give --out a file of this video\'s' : ''}, then run again`);
  // (an --out that is the video's own file by another path, may be, or only reads like it: toOwn, above)
  if (!!video && !windowed && opt('out') && !toOwn) {
    // (alike: as given, or where each really is, read the same (foldName) but not spelled the same)
    const looks = (p: string) => p.split(/[\\/]/).map(foldName).join('/');
    const alike = [[out, ownFile], [placeOf(out), placeOf(ownFile)]].some(([p, q]) => looks(spelled(p)) === looks(spelled(q)) && spelled(p) !== spelled(q));
    const one = alike ? undefined : samePlaceAs(out, ownFile), mine = `${rel(ownFile)}, the video's own subtitles`;
    if (alike || one !== false) fail(`--out ${opt('out')}: ${alike ? `that reads like ${mine}, but isn't spelled as it is: a letter in its path is in another case, or only looks like the other's (the long s for s, the Kelvin sign for K, say), so which is meant can't be told` : one ? `that is ${mine}, by another path (a linked folder, or an 8.3 name, say)` : `whether that is ${mine} can't be told`}. Nothing was changed: give --out exactly as ${rel(ownFile)} is spelled, or leave --out out for the video's own subtitles, or give a file whose name is its own, then run again`);
  }
  // (and the older copy, which this run rewrites or calls one to delete: no proof of whose it is, a folder
  // that couldn't be read, and the run stops)
  const olderUnread = toOwn && !translated && !opts.has('print') ? olderOf()?.unread : undefined;
  if (olderUnread) fail(`${rel(olderOwn)}, the video's older copy of its subtitles: whether it is plainly this video's own can't be told: ${unreadSaid(olderUnread)}. Nothing was changed: ${undo({ unread: olderUnread })}, then run again`);
  // every subtitle a time of its own, as written (whole milliseconds, from --from): ending after it starts, starting no
  // earlier than the one before ends. Spacing, the video's or the stretch's end and rounding can leave one without (a
  // clipped translation wrote 00:00:00,217 --> 00:00:00,150, and a burn dropped it without a word): one starting
  // before the one before ends has that one end there; one left with no time joins the one before when both are
  // narration and fit two lines together (its words kept, shown in the time they are heard). Else nothing is written,
  // a file from before is kept, exit 2: never dropped, since its words are heard, and never a third line, which a
  // 9:16 burn wraps out of its box
  {
    const ms = (t: number) => Math.max(0, Math.round((t - wa) * 1000));
    const kept: Cue[] = [], lost: { c: Cue; prev?: Cue }[] = [];
    let joined = 0;
    for (const c of cues) {
      const prev = kept[kept.length - 1];
      if (prev && ms(c.start) < ms(prev.end) && ms(c.start) > ms(prev.start)) prev.end = c.start;
      if (ms(c.end) > ms(c.start) && (!prev || ms(c.start) >= ms(prev.end))) { kept.push(c); continue; }
      const ts = prev && !prev.note && !c.note ? [...prev.toks, ...c.toks] : [];
      const lines = ts.length ? breakLines(ts, lang, rule) : null;
      if (prev && lines) { prev.lines = lines; prev.toks = ts; prev.end = Math.max(prev.end, c.end); joined++; continue; }
      lost.push({ c, prev });
    }
    if (lost.length) {
      const had = existsSync(out), s2 = (t: number) => `${t.toFixed(2)} s`;
      console.error(`subtitles: no subtitles written: ${lost.length > 1 ? `${lost.length} subtitles` : 'a subtitle'} would have no time on screen before the ${windowed ? 'stretch\'s' : 'video\'s'} end (${s2(end)}), or after the one before${had ? `; ${rel(out)}, from before, is kept as it was` : ''}.`);
      for (const { c, prev } of lost) console.error(`  "${c.lines.join(' ')}" (heard from ${s2(c.toks[0]?.start ?? c.start)})${prev ? `: it doesn't fit in two lines with the one before, "${prev.lines.join(' ')}"` : ''}`);
      console.error(`  Ways on: ${windowed ? 'end the stretch later (--to), so its words have time to be read' : 'a longer video'}${translated ? ', or a shorter translation of what is heard there' : ''}.`);
      for (const n of notes) console.error(`  note: ${n}`);
      process.exit(2);
    }
    if (joined) notes.push(`${joined} subtitle(s) with no time of their own (heard too near the ${windowed ? 'stretch\'s' : 'video\'s'} end, or the one before) joined the one before`);
    cues.splice(0, cues.length, ...kept);
  }
  // what a run writes: in the stretch's own time, 0 s at --from, as its cut plays
  const vtt = /\.vtt$/i.test(out);
  const stamp = (t: number) => vtt ? stampSrt(t).replace(',', '.') : stampSrt(t);
  // (WebVTT reads < as a tag's start and & as an entity's: the text's own are written as entities)
  const text = (l: string) => vtt ? l.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') : l;
  const body = cues.length ? (vtt ? 'WEBVTT\n\n' : '') + cues.map((c, i) => `${i + 1}\n${stamp(c.start - wa)} --> ${stamp(c.end - wa)}\n${c.lines.map(text).join('\n')}\n`).join('\n') : '';
  // (the rule below, `guarded`: a whole video's run that hears none of the original narration, or would write no
  // spoken subtitle, only notes or nothing (the dub it follows past the end, say: a note replaced "Tarde." while the
  // original was heard), changes no file there but to the same bytes)
  const spokenCue = cues.some((c) => !c.note);
  const guarded = !!video && !windowed && (!origHeard || !spokenCue);
  // --print: those bytes on stdout, nothing written, made or removed (exit 0; 4 where `guarded`, so a run writes them
  // only where there is no file or one holding them; 3: nothing to write; 2: the run stops for anything else, above).
  // It changes nothing, so that rule isn't asked of a file there: youtube.ts check compares the file with these bytes
  if (opts.has('print')) {
    if (!cues.length) {
      console.error(`subtitles: nothing to print: ${windowed ? `nothing of the narration is heard between ${wa.toFixed(2)} s and ${Number.isFinite(wb) ? `${wb.toFixed(2)} s` : 'the end'}` : 'none of the narration is heard in the video'}, and there is no note${windowed ? ' there' : ''}.`);
      for (const n of notes) console.error(`  note: ${n}`);
      process.exitCode = 3;
      return;
    }
    process.stdout.write(body);
    if (guarded) process.exitCode = 4;
    return;
  }
  // (guarded, above: a whole video's run that hears none of the original narration, none timed or only blank words
  // included, or writes no spoken subtitle, changes no file there but to the same bytes, a line's end CRLF or LF alike,
  // whatever would replace it: notes, a placed dub, or both. Judged by what each cue said, a note stood for any number
  // of spoken cues, at any time ("Go." at 2.5 s for "Go." at 0.2 s too), "Nowhere." for "Now here.", a time line that
  // was none for one; a dub placed before replaced "Antes." with "Tarde."; an empty transcript let notes through; and,
  // asked only whether the original was heard, a timed space counted as speech, or the original heard while the dub
  // it follows wasn't, let a note replace the spoken cues. Else stopped, as when nothing is heard at all (below), the
  // file named, to delete if the video has no speech now. The same bytes: left as they are)
  const lf = (b: Buffer) => b.toString('latin1').replace(/\r\n/g, '\n');
  let held = '', unchanged = false;
  if (guarded && cues.length && taken(out)) {
    try {
      unchanged = lf(readFileSync(out)) === lf(Buffer.from(body, 'utf8'));
      if (!unchanged) held = 'holds other subtitles than these (spoken ones from before, say)';
    } catch (e) { held = `couldn't be read (${(e as { code?: string }).code ?? (e as Error).message}) to tell whether it holds these`; }
  }
  if (!cues.length || held) {
    // nothing heard and no note: nothing to write (an empty file is no subtitles at all); or, none of the narration
    // heard, other subtitles than these over a file that holds them (above). No run removes a file for it: in review
    // after review, where the narration is heard was read wrong some new way (a hard link, a file moved or locked, a
    // name in another case), and each time a run that heard nothing removed the video's uploads, languages/<code>/'s
    // file and the older youtube/ copy, and once, a reading wrongly settled, a short's captions. So a whole-video run
    // (--video, no stretch) stops, exit 2, says why none is heard (the notes), and names each subtitle file the
    // video's upload would read (with something to write, the one it would change), left as it is: if the video has
    // no speech now, those plainly its own are the director's to delete. A stretch's own file (--from/--to: a short's
    // captions), and one for words given by path, there from before, is named so too (below)
    if (video && !windowed) {
      // (the files, as this run took where it writes: its own --out, that file alone; else the language's file in
      // languages/<code>/, or the older youtube/ copy it rewrites in place while that has none, and the video's own
      // language's older copy beside it, unless one place with it. Each is one to delete only as the run's own
      // destination is one to write: plainly this video's (notPlainlyOwn), and no file this run reads; else it is
      // named with whose it is, or the link, and left. And only a file it could read: one held open is named as
      // that, to leave until it can be read (a locked file was called one to delete, unread)
      const asOwn = !opt('out') || toOwn;
      const listed = (asOwn ? [[ownFile, 'the one its upload reads'], ...(!translated && samePlaceAs(ownFile, olderOwn) !== true
        ? [[olderOwn, existsSync(ownFile) ? 'an older copy' : `the one its upload reads while ${rel(pkg)}/ has none`]] : [])]
        : [[out, 'the file --out names']]).filter(([f]) => { try { return statSync(f).isFile(); } catch { return false; } }) as [string, string][];
      const leaveWhy = (f: string) => {
        const w = notOwn(f), locked = unreadable(f);
        if (w) return w.claim && !w.link ? `it is ${theirs(f, w.claim)}, not this video's to delete`
          : w.unread ? `whether it is this video's alone can't be told: ${unreadSaid(w.unread)} (${undo(w)}, then run again)` : `${linked(f, w)} (${undo(w)}, so it is this video's alone)`;
        const r = reads.find(([x]) => x && oneFile(x, f));
        return r ? `it is ${r[1]} (${rel(r[0])}), which this run reads` : locked ? `${locked}: leave it until it can be, then run again` : '';
      };
      // (something to write over a file holding other subtitles: that file alone, the one this run would change)
      const each = listed.filter(([f]) => !held || oneFile(f, out)).map(([f, what]) => ({ f, what, leave: leaveWhy(f) })), mine = each.filter((x) => !x.leave);
      const why = notes.length ? 'what follows says why its words aren\'t heard where it plays them' : `see where video.json plays them against ${wordsLabel}'s times`;
      const and = (xs: typeof each) => xs.map((x) => rel(x.f)).join(' and ');
      const amb = (timing as { ambiguous?: string }).ambiguous && said;
      const src = [cues.some((c) => c.note) && 'its notes', cues.some((c) => !c.note) && (onDub ? 'the dub\'s words' : 'its words')].filter(Boolean).join(' and ');
      // (the original heard, the voice the subtitles follow not: the dub's words, all past the end, say)
      const byEnd = Number.isFinite(videoEnd) ? ` before its end (${clock(videoEnd)}, from ${len.from})` : '';
      const none = amb ? `where the narration (${wordsLabel}) is heard can't be told (below)` : !origHeard ? `none of the narration (${wordsLabel}) is heard in the video${byEnd}`
        : `none of ${onDub ? `the dub's words (videos/${video}/dub/${code}/data/words-placed.json)` : 'the words its subtitles follow'} is heard in the video${byEnd}, though the narration (${wordsLabel}) is`;
      console.error(`subtitles: no subtitles written: ${none}, ${held ? `and only ${src} would be written, over ${rel(out)}, which ${held}.` : 'and there is no note.'}`);
      if (!each.length) console.error('  There is no subtitle file for it from before either.');
      else console.error(`  Nothing was ${held ? 'changed' : 'removed'}: ${each.map((x) => `${rel(x.f)} (${x.what})`).join(' and ')} ${each.length > 1 ? 'are' : 'is'} still there. ${mine.length
        ? `If the video has no speech now, delete ${mine.length === each.length ? (mine.length > 1 ? 'them' : 'it') : and(mine)} yourself${held ? `, then run this again (${src} are written then)` : ''}; if it has, ${why}.` : `If the video has speech, ${why}.`}`);
      for (const x of each) if (x.leave) console.error(/^couldn't/.test(x.leave) ? `  ${rel(x.f)} ${x.leave}.` : `  Leave ${rel(x.f)} as it is: ${x.leave}.`);
      for (const n of notes) console.error(`  note: ${n}`);
      process.exit(2);
    }
    // (its file there from before: kept, named, the director's to delete if there is no speech there. Removed once
    // where heard.ts said everything was told, a moved take with its digest given read as no speech, and a short's
    // captions went with it. One that can't be read, to leave until it can)
    const where = windowed ? `between ${wa.toFixed(2)} s and ${Number.isFinite(wb) ? `${wb.toFixed(2)} s` : 'the end'}` : '';
    if (taken(out)) {
      const locked = unreadable(out);
      console.error(`subtitles: no subtitles written: ${windowed ? `nothing is heard in this stretch (${where}), and there is no note there` : 'none of the narration is heard (no word of it before the end), and there is no note'}; ${rel(out)} ${locked ? `is there from before, and nothing was removed, but it ${locked}: leave it until it can be, then run again` : `holds ${windowed ? 'captions' : 'subtitles'} from before, and nothing was removed: delete it yourself if ${windowed ? 'this stretch has' : 'there is'} no speech, then run again`}.`);
      for (const n of notes) console.error(`  note: ${n}`);
      process.exit(2);
    }
    console.log(windowed ? `No subtitles ${where}: none of the narration is heard there, and there is no note there.`
      : `No subtitles: none of the narration is heard (no word of it before the end), and there is no note, so there is no ${rel(out)}.`);
    for (const n of notes) console.log(`  note: ${n}`);
    sayOlder();
    return;
  }
  // (the same bytes as the file there, none of the narration heard: left as they are, above)
  if (unchanged) notes.push(`${rel(out)} holds these subtitles already: left as it is`);
  else {
    mkdirSync(path.dirname(out), { recursive: true });
    writeNew(out, body);
  }
  // the report: what was read, and how fast it reads
  const speeds = cues.filter((c) => !c.note).map((c) => ({ c, cps: graphemes(c.lines.join(''), lang) / Math.max(0.1, c.end - c.start) }));
  const sorted = speeds.map((x) => x.cps).sort((a, b) => a - b);
  const median = sorted.length ? sorted[Math.floor(sorted.length / 2)] : 0;
  const fast = speeds.filter((x) => x.cps > rule.cps).sort((a, b) => b.cps - a.cps);
  const span = `${clock(cues[0].start - wa)} to ${clock(cues[cues.length - 1].end - wa)}`;
  console.log(`${rel(out)}: ${cues.length} subtitles${placedNotes ? ` (${placedNotes} of them notes for words on screen)` : ''}, ${span}${windowed ? ` of the stretch ${wa.toFixed(2)}-${Number.isFinite(wb) ? wb.toFixed(2) : 'end'} s (its own time)` : ''}; from ${from}.`);
  console.log(`  lines of ${rule.line} characters at most, two a subtitle${opt('line') ? ' (--line)' : opts.has('vertical') ? ' (--vertical: captions burned into a 9:16 frame)' : ''}; plain UTF-8 ${vtt ? 'WebVTT' : 'SubRip'}.`);
  console.log(`  reading speed: ${median.toFixed(1)} characters a second on median; ${fast.length} over ${rule.cps} (the ${lang} guide's adult speed)${fast.length ? `, the fastest ${fast[0].cps.toFixed(1)} at ${clock(fast[0].c.start - wa)}` : ''}. They carry the narration word for word, so a fast voice reads fast.`);
  if (long.length) console.log(`  ${long.length} subtitle(s) with a word too long for two lines, kept whole: ${long.slice(0, 3).join(' | ')}`);
  for (const n of notes) console.log(`  note: ${n}`);
  if (legacy) console.log(`  (${rel(pkg)}/ is this project's older place for a language, read and written where it is; new languages go in videos/${video}/languages/<code>/)`);
  // a translation in both places (one made again by hand in languages/): languages/ is the one used
  const older = video ? path.join(vdir, 'youtube', code, 'narration.txt') : '';
  // (read only to say this: one that can't be read, held open say, is said, never a stop after the file is written)
  if (video && !legacy && translated && existsSync(older)) {
    let same: boolean | string;
    try { same = paragraphsOf(older).join('\n') === paragraphsOf(narration).join('\n'); } catch (e) { same = (e as { code?: string }).code ?? (e as Error).message; }
    console.log(`  note: videos/${video}/youtube/${code}/narration.txt is an older copy (${typeof same === 'string' ? `it couldn't be read (${same}), so whether it is the same text wasn't told` : same ? 'the same text' : 'a different text'}); ${rel(narration)} is the one used`);
  }
  // the video's own language, in a project that kept its subtitles in youtube/ before: rewritten there while it is
  // the only one, an older copy to delete once languages/<code>/ has its own
  sayOlder();
}

// (a file that couldn't be read, held open say, or anything else not foreseen, stops the run: said, exit 2, never a
// stack trace, so --print's caller, youtube.ts check, can say why for that language)
if (import.meta.main) {
  try { main(); } catch (e) {
    const x = e as { code?: string; path?: string; message?: string };
    fail(x.code && x.path ? `${path.relative(ROOT, x.path).replace(/\\/g, '/')} couldn't be read (${x.code}): close what holds it, then run again` : `stopped: ${x.message ?? String(e)}`);
  }
}
