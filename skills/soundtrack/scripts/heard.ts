#!/usr/bin/env bun
// audara-studio soundtrack: where a video's narration is heard, one rule for every script that reads it
// (soundtrack's subtitles.ts, youtube-package's youtube.ts check, shorts' shorts.ts snap). A module, not a command:
// they load it from here, beside them in the plugin. Nothing to install: Bun runs it as it is.
//
// data/words.json's times are where each word is in the file it was timed on. The video's audio (video.json) is one
// file played from 0, or a list of segments (each "at" in the video, from "from" in its file, for "dur"). Which file
// played holds the words is told by what each holds, never by its name or path. First, the recording they were timed
// on, the take, is known by its sha256: the one they keep (audioSha256); else, while the mix's record holds (below),
// the input it kept at the path they name (audio, source.audio, from the video's folder: the path exactly as it kept
// it; else the same path below the video's folder, the video given another way; else a path that names the same entry,
// sameEntry), whatever is at that path now (renamed, recorded again, gone); else what the file at that path holds now
// (audio's, when they give it). Naming a file none of those gives a sha256 for (not there, or not read), or one the
// record kept two of, which files played hold the words can't be told: nothing is placed (where files are played and a
// word could be heard), and the message asks for that file back or its audioSha256. Words that name no file and keep no
// sha256 are no take's: no file played is theirs. Then a file played that is there and read is the take (their sha256),
// the mix (its record holding, the record's outputs["mix.wav"]), or neither, whatever its name (a copy, a hard link, a
// name in another case or form). A file played that isn't there, or couldn't be read (locked, say), may hold anything,
// the take or the mix among them: nothing is placed where the part the video plays (from its from, to its end or the
// video's) could hold a word heard before the video's end. As the take, that part overlaps the stretch from their first
// spoken word to their last; as the mix, the stretch its record places them in, or any part while a record there
// doesn't hold (both by mapWords' own test of a word in a part); or, holding none, that part could join a part that
// holds one, as coalesce joins parts on clocks within half a sample (below), moving their words or bridging two parts,
// a word heard once or twice; or, as either, it would be the one file placing them (none does now, the words at their
// own times; or none played is theirs, the mix taking them as mix.py does, below). Else it can add no word, nor move
// one: left aside, and said (`settled` false, `unresolved` naming it, for a caller to say; no caller weighs it again).
// Weighed as each thing it could hold, every way, the rule run again each time, was a second model of the disk: a
// spelling, a lock, a link, a record that held only once its mix was back, each made it miss a word. data/words.json is
// read whole first: a word whose text isn't a string (null, a number), or whose time isn't a number of seconds (a
// string, null, NaN, or none where other words have one), makes it unreadable, its line named; a mix's record there
// that can't be read (locked, say) or isn't JSON stops the run too, never taken for none; a blank word (a timed space,
// "" or a line break) says nothing, heard nowhere (spoken). Where nothing is placed, `ambiguous` says why
// (subtitles.ts, youtube.ts check and shorts.ts snap won't guess). Then each segment is taken on its own:
//   the mix, audio/mix.wav, when its record (audio/mix.wav.request.json) was made from these words (one of the
//     sha256s it kept, under "data" or "inputs", is data/words.json's now) and the file played is the one it made
//     (its outputs["mix.wav"] is that file's sha256), and only with something saying the words are in it:
//     - the mix played the file they were timed on: each voice block and the music whose file's sha256 (the
//       record's "inputs") is the words' audioSha256, else the layer the record names (timing_data): a word at t is
//       at t + at - from in the mix, heard only while that block plays its file (from at to its end), each block
//       on its own (one recording used twice is heard twice; a song trimmed leaves out the lyrics it cut). Each
//       block where mix.py placed it, to a sample: its at_samples, from_samples and end_samples at sample_rate;
//       a record from before them, its plan's times to a sample at 48 kHz, as mix.py read them, while they agree
//       with the row's seconds (rounded to a millisecond, two blocks that carry on one another would part);
//     - the file they were timed on is the mix itself: at their own times in it;
//     - the record names no layer for them (as mix.py takes them: video time, moved by its shift_s) and no file
//       played is theirs (one not read that could be stops the run, above): a mix that read the words but never
//       played their file holds none of them when the video plays that file itself.
//     A record not made from these words, or not of the mix.wav played, maps nothing, and a note says which; one
//     that holds with none of those three maps nothing either, and a note says where the words are heard instead;
//   the file the words were timed on (the mix too, when its record doesn't hold): at its own times;
//   any other file (music): left aside.
// None of them played: the words at their own times, and a note says why. Each segment kept maps the part of its
// file it holds, its edges to the microsecond as render.ts cuts them (a word starting where a segment ends isn't in
// it): a word partly inside is cut to it, one in none is left out, one a segment repeats is there each time, and
// segments that carry on one another (the same clock, edge to edge, a mix split in two, a raw take then the mix
// that places it; both to half a sample at the mixer's 48 kHz, 10.4 microseconds, in whole microseconds, since
// render.ts rounds each segment's at and from on its own and the mix places a take to a sample) are one. Nothing
// past the video's end is heard. The video's length: video.json's duration, else where its last segment ends (each
// at + dur as video.json gives them, not to the microsecond: the engine's segmentsEnd), else data/audio.json's
// duration, else its one audio file's length, as the engine resolves it (src/engine/soundtrack.ts: videoLength). Its
// end before it is rendered: where render.ts will end it, in whole frames, round(length x fps) of them at
// video.json's fps (renderedLength: 4.015 s at 30 fps is 120 frames, so it ends at 4.000 s; a segment at 0 for
// 49/48 s at 24 fps is 24.5 frames, so 25).
//
// A translation (a narration.txt, one paragraph per line) over those words, for subtitles.ts and youtube.ts check:
// each translated sentence paired with the original's, one for one when a paragraph has as many sentences as its
// line, else the paragraph with the whole line (sentencePairs); and where the video plays each original sentence
// (playsOf), its placements grouped into plays, one a time the sentence is heard: a placement whose stretch of the
// words' own time starts where a play's placements end, or after, carries it on (a pause cut out, silence put in),
// and joins it; one that overlaps them is a replay, and one before them a jump back (the halves of "Red car." played
// "car." then "Red" are no "Red car."), and each starts or joins another play. A play missing some of the
// sentence's words (none of a word played: cut from inside, by the video's end, or by a stretch's edge) plays it in
// part, and a translation of the whole sentence may not say what is heard ("Do not enter." with "not" cut reads "Do
// enter."); heardOf says what is ("Do ... enter.").
//
// API: wordsTiming(vdir, doc, end?, videoEnd?) -> { pieces, mapped, shift, shifts, how, notes, ambiguous?, settled,
// unresolved? }; wordsFlaw(doc), why data/words.json can't be read as timed words; mapWords(words, pieces); spoken(w),
// a word whose text is a string, not blank; videoLength(vdir, vj?) -> {
// seconds?, from }; renderedLength(vdir, vj?, fps?) -> { seconds?, frames?, fps?, length?, from }; playedAudio(vdir,
// vj?, end?); sameEntry(p, q); sha256Of(file); paragraphsOf(text); sentencePairs(paras, lines, code, spaced?) -> [{ tw,
// ows, matched, para }]; playsOf(ows, pieces, from, to) -> [{ placed, missing }]; heardOf(ows, missing); and the
// sentence rule they share with subtitles.ts (SENT_END, NOT_END, sentencesOf, glue, translatedWords, joinTimed,
// spacedLanguage, heardIn); and what subtitles.ts reads for a language: placementFlaw(doc), placedFromText(doc, paras),
// noteTime(t), notesFileOf(vdir, code) -> { file, older?, skipped? }. See each one's comment.

import { type BigIntStats, closeSync, existsSync, lstatSync, openSync, readdirSync, readFileSync, readSync, realpathSync, statSync } from 'node:fs';
import path from 'node:path';

/** A microsecond: the renderer's precision (render.ts writes every trim to six decimals), and the tolerance two
 *  times are compared with. */
export const EPS = 1e-6;
/** Whether something timed (a word: its start and end) is heard between a and b: inside by a microsecond or more, as
 *  snap compares times (EPS), so a word starting within a microsecond of b, or ending within one of a, is outside; a
 *  window that ends before it starts holds nothing. subtitles.ts's rule for a word in the video or a stretch, and
 *  youtube.ts check's for a dub's word in the video. */
export const heardIn = (t: { start: number; end: number }, a: number, b: number) => b > a && t.end > a + EPS && t.start < b - EPS;
/** Whether a timed word says anything: its text is a string, and, trimmed, isn't blank. A timed space, "" or a line
 *  break is no speech: never a subtitle, nor a word a translated sentence is paired with or shown over (subtitles.ts
 *  and youtube.ts check drop it first, each line kept in its place: a " " line took "Falso." over another's time),
 *  nor narration heard, for subtitles.ts's rule that keeps a file's spoken cues or for youtube.ts check (a timed " "
 *  counted as heard let a note replace "Late."). A text that isn't a string makes the file unreadable: wordsFlaw. */
export const spoken = (w: { w?: unknown }) => typeof w?.w === 'string' && w.w.trim() !== '';
const r6 = (x: number) => (Number.isFinite(x) ? Math.round(x * 1e6) / 1e6 : x);

function readText(file: string): string { return readFileSync(file, 'utf8').replace(/^﻿/, '').replace(/\r\n?/g, '\n'); }
/** videos/<video>/video.json, parsed; undefined when it can't be read. */
export function readVideo(vdir: string): any {
  try { return JSON.parse(readText(path.join(vdir, 'video.json'))); } catch { return undefined; }
}

/** Whether two paths name one entry, so one take: true, false, or undefined when that can't be told. The same path
 *  (its . and .. aside) is one. Else their folders first: one folder by what it is (device and number, both there),
 *  or, one not there, compared so a folder up; two folders, two. In one folder, both names there: the entry each
 *  opens (as listed; a name in another case or an 8.3 name, the entry it opens), never by what the entry holds (a
 *  file's two names, a hard link, are two entries) nor by how the names read alone (where a folder minds case,
 *  audio/Mix.wav and audio/mix.wav are two takes, and NTFS keeps k.wav and K.wav, the Kelvin sign, apart, though
 *  JavaScript lowercases both alike). One there and the other not: two (the folder's own look-up told them apart).
 *  Neither there: the same name is one, names unlike in more than a letter's case two; else as the folder compares
 *  names, found by asking it (a name listed there with a letter, its case swapped, opens that entry: it ignores case;
 *  opens nothing: it minds case). Ignoring case, one when the names are alike every way a folder may fold them (each
 *  letter to its one capital, as NTFS does, and Unicode's lower case), else can't be told; minding it, two; a folder
 *  that can't be asked (not there, unread, no name with a letter), can't be told. */
export function sameEntry(p: string, q: string): boolean | undefined { return entryRule()(p, q); }
/** sameEntry, reading each folder and entry once for as long as it is kept (one run's look at a video: wordsTiming,
 *  which changes nothing on the way). */
export function entryRule(): (p: string, q: string) => boolean | undefined {
  const lists = new Map<string, string[] | null>(), rules = new Map<string, boolean | undefined>();
  const lstats = new Map<string, BigIntStats | undefined>(), folders = new Map<string, string | undefined>(), memo = new Map<string, boolean | undefined>();
  const at = (p: string) => {
    if (!lstats.has(p)) { let s: BigIntStats | undefined; try { s = lstatSync(p, { bigint: true }); } catch {} lstats.set(p, s); }
    return lstats.get(p);
  };
  const one = (x?: BigIntStats, y?: BigIntStats) => !!x && !!y && x.ino !== 0n && x.dev === y.dev && x.ino === y.ino;
  const folder = (d: string) => {
    if (!folders.has(d)) { let id: string | undefined; try { const s = statSync(d, { bigint: true }); if (s.isDirectory() && s.ino !== 0n) id = `${s.dev}:${s.ino}`; } catch {} folders.set(d, id); }
    return folders.get(d);
  };
  const listOf = (d: string) => { if (!lists.has(d)) { let l: string[] | null = null; try { l = readdirSync(d); } catch {} lists.set(d, l); } return lists.get(d)!; };
  // (a name as Windows opens it, trailing dots and spaces dropped; and folded the two ways a folder may fold it)
  const bare = (n: string) => (process.platform === 'win32' ? n.replace(/[. ]+$/, '') : n);
  const capital = (n: string) => [...bare(n)].map((c) => { const u = c.toUpperCase(); return [...u].length === 1 ? u : c; }).join('');
  const lower = (n: string) => bare(n).normalize('NFC').toLowerCase();
  // (which listed entry a name there opens: undefined when that can't be told)
  const entryIn = (d: string, n: string): string | undefined => {
    const l = listOf(d), me = at(path.join(d, n));
    if (!l || !me) return undefined;
    if (l.includes(n)) return n;
    const by = l.filter((x) => (lower(x) === lower(n) || capital(x) === capital(n)) && one(at(path.join(d, x)), me));
    if (by.length) return by.length === 1 ? by[0] : undefined;
    if (me.isSymbolicLink()) return undefined;
    try { const r = path.basename(realpathSync.native(path.join(d, n))); return l.includes(r) ? r : undefined; } catch { return undefined; }
  };
  // (whether a folder ignores a letter's case, asked once: undefined when it can't be)
  const caseless = (d: string): boolean | undefined => {
    const k = folder(d) ?? `?${d}`;
    if (!rules.has(k)) {
      let r: boolean | undefined;
      const l = listOf(d) ?? [];
      for (const x of l) {
        const swapped = x.replace(/[a-z]/gi, (c) => (c === c.toLowerCase() ? c.toUpperCase() : c.toLowerCase()));
        if (swapped === x) continue;
        if (l.includes(swapped)) { r = false; break; }
        const a = at(path.join(d, x)), b = at(path.join(d, swapped));
        if (!a) continue;
        r = !b ? false : one(a, b) ? true : undefined;
        break;
      }
      rules.set(k, r);
    }
    return rules.get(k);
  };
  const same = (p: string, q: string): boolean | undefined => {
    const P = path.resolve(p), Q = path.resolve(q);
    if (P === Q) return true;
    const key = P < Q ? `${P}\0${Q}` : `${Q}\0${P}`;
    if (!memo.has(key)) memo.set(key, compare(P, Q));
    return memo.get(key);
  };
  const compare = (P: string, Q: string): boolean | undefined => {
    const dp = path.dirname(P), dq = path.dirname(Q), np = path.basename(P), nq = path.basename(Q);
    if (dp === P || dq === Q) return undefined; // (two roots)
    const fp = folder(dp), fq = folder(dq), folders = fp && fq ? fp === fq : same(dp, dq);
    const x = at(P), y = at(Q), alike = bare(np) === bare(nq) ? 1 : lower(np) === lower(nq) || capital(np) === capital(nq) ? 0 : -1;
    if (x && y) {
      if (folders !== true) return folders;
      const a = entryIn(dp, np), b = entryIn(dq, nq);
      return a === undefined || b === undefined ? undefined : a === b;
    }
    if (folders === false) return false;
    if (folders === undefined) return alike < 0 ? false : undefined;
    if (x || y) return false;
    if (alike) return alike > 0;
    const d = fp ? dp : fq ? dq : undefined, rule = d === undefined ? undefined : caseless(d);
    return rule === false ? false : rule && lower(np) === lower(nq) && capital(np) === capital(nq) ? true : undefined;
  };
  return same;
}
/** A file's sha256, read in pieces (an hour's mix is some 700 MB), '' when it can't be read (locked, say: told
 *  neither way, and read again when asked again); once a run for each path as written. */
const hashes = new Map<string, string>();
export function sha256Of(file: string): string {
  const key = path.resolve(file);
  if (!hashes.has(key)) {
    let h = '';
    try {
      const hasher = new Bun.CryptoHasher('sha256'), buf = Buffer.alloc(1 << 22), fd = openSync(file, 'r');
      try { for (let n; (n = readSync(fd, buf, 0, buf.length, null)) > 0;) hasher.update(buf.subarray(0, n)); } finally { closeSync(fd); }
      h = hasher.digest('hex');
    } catch {}
    if (!h) return '';
    hashes.set(key, h);
  }
  return hashes.get(key)!;
}

/** A stretch of the video's sound: `file` (absolute; `name` as video.json gives it) played from `from` s into it, at
 *  `at` s in the video, for `dur` s, each to the microsecond. */
export type Seg = { file: string; name: string; at: number; from: number; dur: number };
/** The audio video.json plays: its one file, from 0 at 0 to `end` (the video's end; Infinity when not known), or
 *  its list of segments (`list`), in the order it gives them. */
export function playedAudio(vdir: string, vj: any = readVideo(vdir), end = Infinity): { list: boolean; segs: Seg[] } {
  if (typeof vj?.audio === 'string' && vj.audio) return { list: false, segs: [{ file: path.resolve(vdir, vj.audio), name: vj.audio, at: 0, from: 0, dur: end }] };
  if (!Array.isArray(vj?.audio)) return { list: false, segs: [] };
  return { list: true, segs: vj.audio.filter((s: any) => s && typeof s.file === 'string' && s.file).map((s: any) => ({
    file: path.resolve(vdir, s.file), name: s.file, at: r6(Math.max(0, +s.at || 0)), from: r6(Math.max(0, +s.from || 0)), dur: +s.dur > 0 ? r6(+s.dur) : Infinity })) };
}

/** The video's length as the engine resolves it (src/engine/soundtrack.ts, resolveDuration): video.json's duration,
 *  else where its last segment ends, else data/audio.json's duration, else its one audio file's own length (ffprobe,
 *  or FFPROBE). `from` says which; no seconds when nothing says. (A final render, which a script may read first, is
 *  the caller's.) `vj`: video.json, read from `vdir` when not given. */
export function videoLength(vdir: string, vj: any = readVideo(vdir)): { seconds?: number; from: string } {
  if (!vj || typeof vj !== 'object') return { from: 'unknown' };
  if (typeof vj.duration === 'number' && vj.duration > 0) return { seconds: vj.duration, from: 'video.json' };
  const played = playedAudio(vdir, vj);
  if (played.list) {
    // (where the last segment ends as the engine has it, segmentsEnd: each "at" + "dur" as video.json gives them,
    // never to the microsecond first: one at 0 for 49/48 s at 24 fps is 24.5 frames, which the render rounds to
    // 25, and 1.020833 s to 24)
    const end = (vj.audio as any[]).filter((s) => s && typeof s.file === 'string' && s.file && +s.dur > 0 && Number.isFinite(+s.dur))
      .reduce((m: number, s: any) => Math.max(m, Math.max(0, +s.at || 0) + +s.dur), 0);
    if (end > 0) return { seconds: end, from: 'video.json\'s audio segments' };
  }
  try {
    const d = JSON.parse(readText(path.join(vdir, 'data', 'audio.json')));
    if (typeof d?.duration === 'number' && d.duration > 0) return { seconds: d.duration, from: 'data/audio.json' };
  } catch {}
  if (!played.list && played.segs.length && existsSync(played.segs[0].file)) {
    try {
      const r = Bun.spawnSync([process.env.FFPROBE || 'ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', played.segs[0].file]);
      const s = parseFloat(r.stdout.toString());
      if (r.exitCode === 0 && s > 0) return { seconds: s, from: `its audio, ${played.segs[0].name}` };
    } catch {} // (no ffprobe)
  }
  return { from: 'unknown' };
}

/** Where a render of the video will end, when nothing is rendered yet: render.ts makes frames 0 to round(length x
 *  fps) - 1 (video(): n1 = Math.round(to * fps)), so the video ends at frames / fps, not at its length: 4.015 s at
 *  30 fps is 120 frames, ending at 4.000 s (a word at 4.005 s is never heard), and so is 3.987 s (one at 3.990 s
 *  is). The length is videoLength's; `fps`, video.json's (60 when it gives none, as the engine takes it), or the
 *  rate a render is asked for (render.ts --fps). `length`: the length it was counted from. A length given on purpose
 *  (--duration) and a render already made (its measured length) are the caller's, as they are. */
export function renderedLength(vdir: string, vj: any = readVideo(vdir), fps?: number): { seconds?: number; frames?: number; fps?: number; length?: number; from: string } {
  const len = videoLength(vdir, vj);
  if (len.seconds === undefined) return { from: len.from };
  const rate = fps !== undefined && fps > 0 ? fps : typeof vj?.fps === 'number' && vj.fps > 0 ? vj.fps : 60;
  const frames = Math.round(len.seconds * rate);
  return { seconds: frames / rate, frames, fps: rate, length: len.seconds, from: `${len.from}, ${+len.seconds.toFixed(6)} s: ${frames} frame${frames === 1 ? '' : 's'} at ${+rate.toFixed(3)} fps, as the render makes it` };
}

/** A stretch of the words' own time the video plays: a word at t, lo <= t < hi, is heard at t + off in the video. */
export type Piece = { lo: number; hi: number; off: number };
/** The words at their own times, from 0. */
export const AS_THEY_ARE: Piece[] = [{ lo: 0, hi: Infinity, off: 0 }];

/** Whether a piece of the words' own time, lo to hi, places a word (its start and end): inside by more than a
 *  microsecond. mapWords' test, and the one wordsTiming asks of what a file not read could hold, so a word that
 *  spans a microsecond or none counts there as it does here (a test of its own left one out, and a cue with it). */
const inPiece = (w: { start: number; end: number }, lo: number, hi: number) => w.end > lo + EPS && w.start < hi - EPS;
/** Words on the video's clock: each piece's, a word partly inside a piece cut to it, one in none left out, one in two
 *  (a stretch the video plays twice) there twice, in order of their start when more than one piece places them. A
 *  word inside by less than a microsecond isn't in it (inPiece). */
export function mapWords<T extends { start: number; end: number }>(words: T[], pieces: Piece[]): T[] {
  const out: T[] = [];
  for (const p of pieces) for (const w of words) {
    if (inPiece(w, p.lo, p.hi)) out.push({ ...w, start: Math.max(w.start, p.lo) + p.off, end: Math.min(w.end, p.hi) + p.off });
  }
  return pieces.length > 1 ? out.sort((a, b) => a.start - b.start) : out;
}

// A translation's sentences over the original's (the rule above): one copy, here, so subtitles.ts, which shows them,
// and youtube.ts check, which warns where the video plays one only in part, pair them alike.

/** A timed word: its text, its time, and whether the text had a space before it (a translation's word split from a
 *  run with no spaces in it, a Japanese or Chinese sentence, has none). */
export type Timed = { w: string; start: number; end: number; space?: boolean };
/** A sentence's end, as dub.py splits: ., !, ?, ... and their CJK, Arabic and Devanagari forms, a closing quote or
 *  bracket after it. */
export const SENT_END = /[.!?…。！？؟।॥]+["'”’»」』)\]]*$/;
/** A word ending in a full stop that ends no sentence: "3.", "Dr.", "e.g.". */
export const NOT_END = /^(\d{1,2}\.|mr\.|mrs\.|ms\.|dr\.|st\.|sr\.|sra\.|jr\.|vs\.|e\.g\.|i\.e\.|z\.b\.|bzw\.|ca\.|nr\.|prof\.)$/i;
/** Words in sentences, each ending at a word SENT_END ends (NOT_END's aside); words after the last end, one more. */
export function sentencesOf<T extends { w: string }>(ws: T[]): T[][] {
  const out: T[][] = []; let cur: T[] = [];
  for (const w of ws) { cur.push(w); if (SENT_END.test(w.w) && !NOT_END.test(w.w)) { out.push(cur); cur = []; } }
  if (cur.length) out.push(cur);
  return out;
}
/** Whether a language is written with spaces between its words: all but Japanese, Chinese, Thai, Khmer, Lao and
 *  Burmese (subtitles.ts breaks their lines between words, and splits their translations into words). */
export function spacedLanguage(code: string): boolean {
  return !['ja', 'zh', 'th', 'km', 'lo', 'my'].includes(code.split('-')[0].toLowerCase());
}
/** Word segments with their punctuation kept on the word before (a line never starts with 、 or 。) or, for an
 *  opening bracket or quote, on the word after, each saying whether the text had a space before it: a space stays
 *  on the side it was on ("MIT (USA)", "a / b"). */
export function glue(parts: string[]): { text: string; space: boolean }[] {
  const out: { text: string; space: boolean }[] = [];
  let space = false, open = '', openSpace = false;
  for (const p of parts) {
    const t = p.trim();
    if (!t) { space = true; continue; }
    const punct = /^[\p{P}\s]+$/u.test(p);
    if (punct && /^[\p{Ps}\p{Pi}]/u.test(t)) { if (!open) openSpace = space; open += t; space = false; continue; }
    if (open && space) { out.push({ text: open, space: openSpace }); open = ''; }  // (« Bonjour »: its space kept)
    if (punct && out.length && !space && !open) { out[out.length - 1].text += t; continue; }
    out.push({ text: open + t, space: open ? openSpace : space });
    open = '';
    space = false;
  }
  if (open) out.push({ text: open, space: openSpace });
  return out;
}
// (the scripts written with no space between words: a run of them is split into its words before it is spread)
const UNSPACED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;
/** A translated paragraph's words, untimed, each saying whether the text had a space before it: split at its spaces,
 *  and, in a language written without them (spaced false: Japanese, Chinese, Thai, Khmer, Lao, Burmese), each run in
 *  such a script split into its words too (the language's word breaks, Intl.Segmenter), its punctuation kept on the
 *  word before. Split at spaces alone, a Chinese sentence was one word, and spread over its original's speech it went
 *  whole to the longer stretch of it; so were Khmer, Lao and Burmese, while their rule said they were spaced. */
export function translatedWords(p: string, code: string, spaced = spacedLanguage(code)): Timed[] {
  const seg = new Intl.Segmenter(code, { granularity: 'word' });
  return p.split(/\s+/).filter(Boolean).flatMap((chunk) => {
    if (spaced || !UNSPACED.test(chunk)) return [{ w: chunk, start: 0, end: 0, space: true }];
    return glue([...seg.segment(chunk)].map((s) => s.segment)).map((g, k) => ({ w: g.text, start: 0, end: 0, space: k === 0 || g.space }));
  });
}
/** Words as the text has them: a space only where it had one. */
export const joinTimed = (ws: Timed[]) => ws.reduce((s, w, k) => s + (k && w.space !== false ? ' ' : '') + w.w, '');
/** A narration.txt's paragraphs (blank lines between them), each with its runs of spaces and line breaks as one. */
export function paragraphsOf(text: string): string[] {
  return text.replace(/^﻿/, '').replace(/\r\n?/g, '\n').split(/\n\s*\n/).map((p) => p.split(/\s+/).filter(Boolean).join(' ')).filter(Boolean);
}

/** Why a dub's placement (its words-placed.json, parsed) can't be read as one: a list of lines, each a list of timed
 *  words (w, start, end, ending no earlier than it starts: one ending before, 1.2 to 0.5 s, was shown from 1.167 s),
 *  and the text it was placed from, when it records it ("source", an object, not a list), a list of paragraphs.
 *  undefined: it can. */
export function placementFlaw(doc: any): string | undefined {
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) return 'it isn\'t an object';
  if (!Array.isArray(doc.lines)) return 'its "lines" isn\'t a list';
  for (const [i, l] of doc.lines.entries()) {
    if (!l || typeof l !== 'object' || !Array.isArray(l.words)) return `line ${i + 1} has no list of words`;
    for (const [j, w] of l.words.entries()) {
      if (!w || typeof w !== 'object' || typeof w.w !== 'string' || !Number.isFinite(w.start) || !Number.isFinite(w.end)) return `line ${i + 1}, word ${j + 1} isn't a timed word (w, start, end)`;
      if (w.end < w.start) return `line ${i + 1}, word ${j + 1} ("${w.w}") ends before it starts (${w.start} to ${w.end} s)`;
    }
  }
  if (doc.source !== undefined && (!doc.source || typeof doc.source !== 'object' || Array.isArray(doc.source))) return 'its "source" isn\'t an object';
  const p = doc.source?.paragraphs;
  if (p !== undefined && !(Array.isArray(p) && p.every((x: unknown) => typeof x === 'string'))) return 'its "source.paragraphs" isn\'t a list of texts';
  return undefined;
}

/** Whether a dub dub.py placed (its words-placed.json, parsed) was placed from `paras`, a translation's paragraphs
 *  (its narration.txt): the text it records, word for word (a run of spaces as one, so "now here" is never
 *  "nowhere"); an older placement by its words, spaces aside (they needn't split where the text's spaces are: a
 *  Japanese sentence timed whole, or in pieces). Only then are the translation's subtitles timed on that dub
 *  (subtitles.ts), and so only then are they that voice's (youtube.ts check). undefined: a placement that can't be
 *  read as one (placementFlaw), never taken for one from another text: which it is can't be told. */
export function placedFromText(doc: any, paras: string[]): boolean | undefined {
  if (placementFlaw(doc)) return undefined;
  const recorded = Array.isArray(doc.source?.paragraphs);
  const said: string[] = recorded ? doc.source.paragraphs.map((p: string) => p.split(/\s+/).filter(Boolean).join(' '))
    : doc.lines.map((l: any) => l.words.map((w: any) => w.w).join(' '));
  const same = (s: string, p: string) => (recorded ? s === p : s.replace(/\s+/g, '') === p.replace(/\s+/g, ''));
  return said.length === paras.length && said.every((s, i) => same(s, paras[i]));
}

/** A note's time in a notes.tsv: seconds (12.5), m:ss with or without a fraction (1:02.5), or h:mm:ss; undefined for
 *  anything else ("0:99" included). */
export function noteTime(t: string): number | undefined {
  const m = /^(\d+):(\d{2}(?:\.\d+)?)$/.exec(t);
  if (m && +m[2] < 60) return +m[1] * 60 + +m[2];
  const c = /^(?:(\d+):)?(\d{1,2}):(\d{2})$/.exec(t.trim());
  if (c) return +c[3] > 59 || (c[1] !== undefined && +c[2] > 59) ? undefined : (c[1] ? +c[1] * 3600 : 0) + +c[2] * 60 + +c[3];
  return /^\d+(\.\d+)?$/.test(t.trim()) ? +t : undefined;
}

/** The notes.tsv a whole video's run of subtitles.ts reads for language `code` (no --notes), as it picks one: its
 *  folder's (languages/<code>/, or an older project's youtube/<code>/ holding its translation); for the video's own
 *  language with none there, an older project's youtube/notes.<code>.tsv; else the older youtube/<code>/notes.tsv,
 *  when written for the text used (the same translation there; for the video's own language, no translation there):
 *  `older`, that file, read. One there not read: `skipped`. `file` is where they are looked for, there or not. */
export function notesFileOf(vdir: string, code: string): { file: string; older?: string; skipped?: string } {
  const neutral = path.join(vdir, 'languages', code), old = path.join(vdir, 'youtube', code);
  const legacy = !existsSync(path.join(neutral, 'narration.txt')) && existsSync(path.join(old, 'narration.txt'));
  const pkg = legacy ? old : neutral, narration = path.join(pkg, 'narration.txt'), translated = existsSync(narration);
  let file = path.join(pkg, 'notes.tsv');
  const own = path.join(vdir, 'youtube', `notes.${code}.tsv`);
  if (!translated && !existsSync(file) && existsSync(own)) file = own;
  const olderNotes = path.join(old, 'notes.tsv'), olderText = path.join(old, 'narration.txt');
  if (legacy || existsSync(file) || !existsSync(olderNotes)) return { file };
  const sameText = translated && existsSync(olderText) && paragraphsOf(readText(olderText)).join('\n') === paragraphsOf(readText(narration)).join('\n');
  return sameText || (!translated && !existsSync(olderText)) ? { file: olderNotes, older: olderNotes } : { file, skipped: olderNotes };
}

/** A translated sentence (`tw`, untimed) and the original's words it is shown over (`ows`): its sentence when the
 *  paragraph has as many as its line (`matched`), else the paragraph and the whole line. `para`: from 1. */
export type Pair = { tw: Timed[]; ows: Timed[]; matched: boolean; para: number };
/** Each paragraph's sentences paired with its line's (`lines`: the original's timed words, a line each). */
export function sentencePairs(paras: string[], lines: Timed[][], code: string, spaced = spacedLanguage(code)): Pair[] {
  const out: Pair[] = [];
  paras.forEach((p, i) => {
    const line = lines[i] ?? [], tw = translatedWords(p, code, spaced);
    const os = sentencesOf(line), ts = sentencesOf(tw);
    if (os.length && os.length === ts.length) ts.forEach((s, k) => out.push({ tw: s, ows: os[k], matched: true, para: i + 1 }));
    else if (line.length) out.push({ tw, ows: line, matched: false, para: i + 1 });
  });
  return out;
}
/** A placement of an original sentence: the piece that plays it, the part of it that is heard (`lo` to `hi`, in the
 *  words' own time) and its words heard there, each cut to it, with its place in the sentence (`i`). */
export type Placed = { pc: Piece; lo: number; hi: number; words: (Timed & { i: number })[] };
/** One time the video plays a sentence: its placements, in the order the video plays them, and the sentence's words
 *  none of them plays (`missing`, by place; none: it plays them all). */
export type Play = { placed: Placed[]; missing: number[] };
/** Where the video plays an original sentence (`ows`), between `from` and `to` on its clock (the whole video: 0 and
 *  its end; a stretch: its edges, the end at the video's): each piece holding a word of it there by a microsecond or
 *  more, its words cut to the piece and to there, grouped into plays (the rule above). In the order the video plays
 *  them; none when it plays none of it there. */
export function playsOf(ows: Timed[], pieces: Piece[], from: number, to: number): Play[] {
  if (!(to > from)) return [];
  const ix = ows.map((w, i) => ({ ...w, i }));
  const placed: Placed[] = [];
  for (const pc of [...pieces].sort((x, y) => x.lo + x.off - (y.lo + y.off))) {
    // (in the piece, and inside from-to on the video's clock, as subtitles.ts compares times: by a microsecond)
    const lo = Math.max(pc.lo, from - pc.off), hi = Math.min(pc.hi, to - pc.off);
    const words = mapWords(ix, [{ lo: pc.lo, hi: pc.hi, off: 0 }])
      .filter((w) => w.end + pc.off > from + EPS && w.start + pc.off < to - EPS)
      .map((w) => ({ ...w, start: Math.max(w.start, lo), end: Math.min(w.end, hi) }));
    if (words.length) placed.push({ pc, lo, hi, words });
  }
  // (a placement's stretch of the sentence: from its first word heard to its last. It joins the latest play it
  // carries forward, starting where that play's placements end or after, to a microsecond, else starts one: one
  // overlapping them by a microsecond or more is a replay, and one before them a jump back, "car." then "Red" no
  // "Red car.")
  const span = (p: Placed) => [Math.min(...p.words.map((w) => w.start)), Math.max(...p.words.map((w) => w.end))];
  const reach = (q: Placed[]) => Math.max(...q.map((x) => span(x)[1]));
  const plays: Placed[][] = [];
  for (const p of placed) {
    const home = plays.findLast((q) => span(p)[0] >= reach(q) - EPS);
    if (home) home.push(p); else plays.push([p]);
  }
  return plays.map((q) => {
    const got = new Set(q.flatMap((x) => x.words.map((w) => w.i)));
    return { placed: q, missing: ows.map((_, i) => i).filter((i) => !got.has(i)) };
  });
}
// (a space between two words, but none between two of a script written without them, nor before its marks)
const TIGHT = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}　-〿＀-￯]/u;
/** What is heard of a sentence (`ows`) played without the words at `missing`: its words, each run of the missing
 *  ones "..." ("Do ... enter."). */
export function heardOf(ows: { w: string }[], missing: number[]): string {
  const parts: string[] = [];
  ows.forEach((w, i) => { if (!missing.includes(i)) parts.push(w.w); else if (parts[parts.length - 1] !== '...') parts.push('...'); });
  return parts.reduce((s, w) => s + (s && !(TIGHT.test(s.slice(-1)) && TIGHT.test(w[0])) ? ' ' : '') + w, '');
}

/** A time in whole microseconds, the renderer's grid: times are compared so, never as seconds in floating point
 *  (0.266667 - 0.266666 comes out a little over or under 1e-6 by chance). */
const us = (x: number) => Math.round(x * 1e6);
/** The mixer's sample rate (mix.py's SR): it places each block to a sample at it, and an older record's plan times
 *  are placed so too. */
const MIX_SR = 48000;
/** Half a sample at the mixer's rate, 10.4 microseconds: how near two pieces' clocks and edges are to be one. Each
 *  time on the way is rounded on its own (render.ts each segment's at and from to a microsecond, a row's place in
 *  samples to one), so a take played raw and then inside its mix, both 3,200 samples later in the video, came out
 *  at 66,666 and 66,668 microseconds, and a word across the seam was heard twice; a block placed a sample apart,
 *  20.8, is another placement. */
const SAME_US = 1e6 * 0.5 / MIX_SR;
/** Pieces that carry on one another as one: the same clock (offs within half a sample at 48 kHz, in whole
 *  microseconds: render.ts rounds each segment's at and from to one, so one file played at 8/30 s from 0, then at
 *  40/30 s from 32/30 s, has offs of 0.266667 and 0.266666, and a take played raw, then the mix that placed it to a
 *  sample, three roundings apart) and windows that touch or overlap, to as much (one mix split at 2.5 s into two
 *  segments), taken in order of where they start in the words' own time and joined from the first one's start to
 *  the furthest end, so a word across the seam is heard once; a stretch played again has another off, and one past
 *  a gap another window, and each stays its own. In the order the video plays them. */
function coalesce(ps: Piece[]): Piece[] {
  const out: Piece[] = [];
  for (const p of [...ps].sort((x, y) => x.lo - y.lo || x.hi - y.hi)) {
    const on = out.findLast((q) => Math.abs(us(q.off) - us(p.off)) <= SAME_US && us(p.lo) - us(q.hi) <= SAME_US);
    if (on) { on.lo = Math.min(on.lo, p.lo); on.hi = Math.max(on.hi, p.hi); }
    else out.push({ ...p });
  }
  return out.sort((x, y) => x.lo + x.off - (y.lo + y.off));
}

/** Python's round(), as mix.py places a time in samples: to the nearest whole number, a half to the even one. */
function pyRound(x: number): number {
  const f = Math.floor(x), d = x - f;
  return d > 0.5 ? f + 1 : d < 0.5 ? f : f % 2 === 0 ? f : f + 1;
}
/** A time as mix.py reads one from a plan: seconds, or m:ss; undefined for anything else. */
function secs(v: any): number | undefined {
  if (typeof v === 'number') return Number.isFinite(v) ? Math.max(0, v) : undefined;
  const t = typeof v === 'string' ? /^\s*(?:(\d+):)?(\d+(?:\.\d*)?)\s*$/.exec(v) : null;
  return t ? +(t[1] ?? 0) * 60 + +t[2] : undefined;
}
/** Where a row of the mix's record (a voice block, the music; `planned`, its item in the record's `plan`) plays its
 *  file: from `at` to `end` in the mix, a word at t in the file heard at t + shift (undefined: where in its file it
 *  starts isn't known). By its samples when the row has them; else by its plan's times, each to a sample at
 *  48 kHz as mix.py reads them, while they agree with the row's seconds (to their millisecond); else by those. */
function rowPlays(r: any, planned: any, plan: any): { at: number; end: number; shift?: number } {
  const sr = r.sample_rate;
  if (typeof sr === 'number' && sr > 0 && [r.at_samples, r.from_samples, r.end_samples].every((v) => Number.isInteger(v)))
    return { at: r6(Math.max(0, r.at_samples) / sr), end: r6(r.end_samples / sr), shift: r6((r.at_samples - r.from_samples) / sr) };
  const at = r6(Math.max(0, r.at)), end = typeof r.end === 'number' ? r6(r.end) : Infinity;
  const rowFrom = typeof r.from === 'number' ? r.from : undefined;
  const near = (a: number | undefined, b: number) => a !== undefined && Math.abs(a - b) <= 0.0005 + EPS;
  if (plan) {
    const o = planned && typeof planned === 'object' ? planned : {};
    const pAt = o.at != null ? secs(o.at) : 0, pFrom = o.from != null ? secs(o.from) : 0;
    if (near(pAt, r.at) && pFrom !== undefined && (rowFrom === undefined || near(pFrom, rowFrom))) {
      const toS = (t: number) => pyRound(t * MIX_SR), aS = toS(pAt!), fS = toS(pFrom);
      // (its end: where its "dur" or the mix's own ends, in samples, when that is the row's end to its millisecond;
      // else the row's, cut short by its file's end, which the record doesn't keep)
      const dur = o.dur != null ? secs(o.dur) : undefined, mixDur = plan.duration != null ? secs(plan.duration) : undefined;
      const eS = [dur !== undefined ? aS + toS(dur) : NaN, mixDur !== undefined ? toS(mixDur) : NaN].find((e) => Number.isFinite(e) && near(e / MIX_SR, end));
      return { at: r6(aS / MIX_SR), end: eS !== undefined ? r6(eS / MIX_SR) : end, shift: r6((aS - fS) / MIX_SR) };
    }
  }
  return { at, end, shift: rowFrom !== undefined ? r6(at - rowFrom) : undefined };
}

/** Where a video's words are heard (the rule above). */
export type Timing = {
  /** On the words' own clock (mapWords puts words through them); AS_THEY_ARE, cut at the end, when no segment maps;
   *  none when `ambiguous` is set. */
  pieces: Piece[];
  /** The segments that map words: the mix's (kind 'mix', shifted) and the words' own file's ('own'). Empty: the
   *  words are at their own times. */
  mapped: (Seg & { kind: 'mix' | 'own' })[];
  /** The mix record's shift_s (where it places the first block of their file), when a mix segment maps; else 0. */
  shift: number;
  /** Each shift the mix's placements of their file apply (at - from of each block or the music that plays it; the
   *  record's shift_s for a layer it names without a row), each once, in the order the mix plays them, when a mix
   *  segment maps; else []. More than one: one recording placed twice at different times. */
  shifts: number[];
  /** For a report, after the words file's name: '' or ' (+2.000 s, where the video's mix places them; ...)'. */
  how: string;
  /** What a reader should know: a record that doesn't hold, a file of the same name that isn't the words', one at
   *  the path they name that isn't what the mix's record kept there, a file played that wasn't read and could hold
   *  none of them, the words at their own times and why. */
  notes: string[];
  /** Set when where the words are heard can't be told (data/words.json not read, or a word in it with no text; the
   *  recording they were timed on not known; a file played, not there or not read, that could hold some of them):
   *  pieces and mapped are then empty, nothing is placed, and this says why and what to do (a caller refuses with
   *  it). */
  ambiguous?: string;
  /** Whether every file played was read. Not settled, the words are still placed (no file left unread could hold one
   *  of them, nor move one), and `unresolved` names those files: information, for a caller to say. */
  settled: boolean;
  unresolved?: string;
};

/** Why data/words.json (`doc`, parsed) can't be read as timed words: a word that isn't an object, or whose text ("w")
 *  isn't a string (null, a number: a null was shown as "null" and counted as heard, where snap left it out); or a
 *  time ("start", "end") that isn't a finite number (a string "0.8", null, NaN, Infinity), or is missing where
 *  another word has one (a string end was left out of the timing and still shown, and a word was lost). Words with
 *  no time at all, none of them timed, are no flaw: they are heard nowhere. undefined: it can. A line, or its
 *  words, that isn't a list holds no words. */
export function wordsFlaw(doc: any): string | undefined {
  const lines: any[] = Array.isArray(doc?.lines) ? doc.lines : [];
  const each = lines.flatMap((l, i) => (Array.isArray(l?.words) ? (l.words as any[]) : []).map((w, j) => ({ w, at: `line ${i + 1}, word ${j + 1}` })));
  const timed = each.some(({ w }) => w && typeof w === 'object' && ('start' in w || 'end' in w));
  const said = (v: unknown) => (typeof v === 'number' ? String(v) : JSON.stringify(v) ?? String(v));
  for (const { w, at } of each) {
    if (!w || typeof w !== 'object' || Array.isArray(w)) return `${at} isn't a word (${JSON.stringify(w)})`;
    if (typeof w.w !== 'string') return `${at} has no text: its "w" is ${w.w === undefined ? 'missing' : JSON.stringify(w.w)}, not a string`;
    for (const k of ['start', 'end']) {
      if (k in w ? typeof w[k] !== 'number' || !Number.isFinite(w[k]) : timed) return `${at} has no time: its "${k}" is ${k in w ? `${said(w[k])}, not a number of seconds` : 'missing, where other words have one'}`;
    }
  }
  return undefined;
}

/** Where data/words.json's words (`doc`, that file parsed) are heard in the video in `vdir` (<project>/videos/<video>;
 *  the mix's record names files by their path from the project). `end`: the video's end, where pieces are cut
 *  (Infinity: not cut, for a caller that cuts at the end itself); `videoEnd`, that end for such a caller: a file not
 *  read counts for what it could hold before it. */
export function wordsTiming(vdir: string, doc: any, end = Infinity, videoEnd = end): Timing {
  const refuse = (why: string, notes: string[] = []): Timing => ({ pieces: [], mapped: [], shift: 0, shifts: [], how: '', notes, ambiguous: why, settled: false, unresolved: why });
  const flaw = wordsFlaw(doc);
  if (flaw) return refuse(`data/words.json can't be read as timed words: ${flaw}. Give it its ${/has no time/.test(flaw) ? 'time, in seconds' : 'text'}, or take it out, then run again`);
  const root = path.resolve(vdir, '..', '..'), wordsFile = path.join(vdir, 'data', 'words.json');
  const played = playedAudio(vdir, readVideo(vdir), end);
  const plays = played.segs.length ? [...new Set(played.segs.map((s) => s.name))].join(', ') : 'no audio';
  const n3 = (x: number) => `${+x.toFixed(3)}`, signed = (x: number) => `${x > 0 ? '+' : ''}${n3(x)}`;
  const asThey = 'the words are taken at their own times, as they are';
  const short = (h: string) => `${h.slice(0, 12)}...`;
  const names = (ss: Seg[]) => [...new Set(ss.map((s) => s.name))].join(', ');
  const cantAsk = 'the names differ only in a letter\'s case, or as a folder may fold them, and how that folder compares names can\'t be asked here (not there, or no name in it with a letter)';
  // (the words that can be heard: timed, their text not blank; each with its place among them, in their own time)
  const ws = (Array.isArray(doc?.lines) ? doc.lines : []).flatMap((l: any) => (Array.isArray(l?.words) ? l.words : []))
    .filter((w: any) => typeof w?.start === 'number' && typeof w?.end === 'number' && spoken(w)).map((w: any, i: number) => ({ i, start: w.start as number, end: w.end as number }));
  // what is at a path, each path read once: a file's number (device and inode; '' where the disk gives none), none for
  // what isn't there or isn't a file (a folder); and what a file holds, its sha256, '' when it isn't there or couldn't
  // be read (locked, say). Two paths play one file when they are one path, or both are there with one number (a hard
  // link, a name in another case or form, a link to it); else as sameEntry tells it. Paths only say what a note says,
  // and which input the mix's record kept at the path the words name: what a file is comes from what it holds
  const same = entryRule();
  const infos = new Map<string, { id: string } | null>();
  const info = (f: string) => {
    const k = path.resolve(f);
    if (!infos.has(k)) {
      let i: { id: string } | null = null;
      try { const s = statSync(k, { bigint: true }); if (s.isFile()) i = { id: s.ino !== 0n ? `${s.dev}:${s.ino}` : '' }; } catch {}
      infos.set(k, i);
    }
    return infos.get(k) ?? undefined;
  };
  const shaOf = (f: string) => (info(f) ? sha256Of(f) : '');
  const oneFile = (a: string, b: string): boolean | undefined => {
    const A = path.resolve(a), B = path.resolve(b);
    if (A === B) return true;
    const x = info(A), y = info(B);
    return x?.id && y?.id ? x.id === y.id : same(A, B);
  };
  // the mix's record: where the mix plays the file the words were timed on (each voice block and the music: its
  // stretch of the mix, and the shift at - from), and its shift_s. It holds when it was made from these words (one of
  // the sha256s mix.py kept, of each file it read by its path from the project: the timing data under "data", the
  // audio under "inputs"; is data/words.json's now, whatever path it was read by: a path that is, or may be,
  // data/words.json says only which way to tell it isn't) and says which mix.wav it made (outputs["mix.wav"]). Asked
  // whatever the video plays: the take it kept (below) is theirs by that alone. data/words.json not read: whether it
  // holds can't be told. A record there that can't be read (locked, say), or isn't one (not a JSON object), is never
  // taken for none: where it places the words can't be told, so nothing is placed (where files are played and a
  // word could be heard). Taken for none, a locked record turned "Hello. Hello." into "Hello."
  const recFile = path.join(vdir, 'audio', 'mix.wav.request.json');
  let rec: any;
  if (existsSync(recFile)) {
    let text = '', why = '';
    try { text = readText(recFile); } catch (e) { why = `couldn't be read (${(e as { code?: string }).code ?? (e as Error).message})`; }
    if (!why) try { rec = JSON.parse(text); } catch { why = 'isn\'t JSON'; }
    if (!why && (!rec || typeof rec !== 'object' || Array.isArray(rec))) why = 'isn\'t a record mix.py writes (not a JSON object)';
    if (why && played.segs.length && ws.length) return refuse(`audio/mix.wav.request.json, the mix's record, ${why}, so where the mix places data/words.json's words can't be told, and none is placed. ${/^couldn't/.test(why) ? 'Close what holds it' : 'Mix again (soundtrack\'s mix.py), or move the file aside if the video plays no mix'}, then run again`);
    if (why) rec = undefined;
  }
  const mix = path.join(vdir, 'audio', 'mix.wav');
  const made = typeof rec?.outputs?.['mix.wav'] === 'string' ? rec.outputs['mix.wav'].trim().toLowerCase() : '';
  let wordsOk = false, otherWords = '';
  if (rec) {
    const recorded = [rec.data, rec.inputs].flatMap((o) => (o && typeof o === 'object' ? Object.entries(o) : [])).filter((e): e is [string, string] => typeof e[1] === 'string');
    const sha = sha256Of(wordsFile);
    if (!sha) return refuse('data/words.json couldn\'t be read (locked, say) to tell whether audio/mix.wav.request.json was made from it, so where its words are heard can\'t be told, and none is placed. Close what holds it, then run again');
    wordsOk = recorded.some(([, h]) => h.trim().toLowerCase() === sha);
    if (!wordsOk) otherWords = recorded.some(([k]) => same(path.resolve(root, k), wordsFile) !== false) ? 'it was made from another data/words.json than this one (the words changed since: retimed on the finished mix, say)'
      : 'it doesn\'t say which data/words.json it was made from';
  }
  const recordOk = !!rec && !!made && wordsOk;

  // the recording the words were timed on (the take), by its sha256: the one they keep (audioSha256); else, for a path
  // they name (audio, source.audio, from the video's folder), the input the mix's record kept at that path, while the
  // record holds (made from these words, so they named that path when it was mixed): its sha256 then, whatever is there
  // now (renamed, recorded again, gone); else what the file at the path they name holds now: audio's, when they give
  // one (source.audio's stood in while audio's was away, and put back, audio's was theirs again). As a digest, it finds
  // where the mix plays that file even when the video plays it only inside the mix, and a raw segment of it by what
  // that file holds too
  const named = [doc?.audio, doc?.source?.audio].filter((s): s is string => typeof s === 'string' && !!s);
  const namedPaths = named.map((n) => path.resolve(vdir, n));
  const inputs: [string, string][] = rec?.inputs && typeof rec.inputs === 'object' ? Object.entries(rec.inputs)
    .filter(([, h]) => typeof h === 'string').map(([k, h]) => [k, (h as string).trim().toLowerCase()]) : [];
  const docSha = typeof doc?.audioSha256 === 'string' ? doc.audioSha256.trim().toLowerCase() : '';
  // (the record's input at a path the words name, across every path given in turn: the path exactly as it kept it;
  // else, the video given another way (V for v, one folder: sameEntry), the same path below it, exactly; else one
  // sameEntry takes for it. Two inputs so with two sha256s, which can't be told (unsure); and so with one sameEntry
  // can't tell is it or not (untold), unless the file at that path now holds one of them, by its sha256: that
  // recording. Never by what a file is now alone: B renamed since, or replaced by a hard link to A, both mixed, is
  // still B's input, by B's sha256; and B.wav, played, a file of its own beside the b.wav mixed (a folder that minds
  // case), is none of the record's)
  const oneTake = (ks: [string, string][]) => new Set(ks.map(([, h]) => h)).size === 1;
  const videoOf = (abs: string) => { const r = path.relative(root, abs).split(/[\\/]/); return r[0] === 'videos' && r.length > 2 ? { v: path.join(root, 'videos', r[1]), below: r.slice(2).join('/') } : undefined; };
  const keptAt = (ps: string[]): { at?: [string, string]; unsure?: [string, string][]; untold?: boolean } => {
    for (const p of ps) {
      const pv = videoOf(p), exact = inputs.filter(([k]) => path.resolve(root, k) === p);
      const firm = exact.length || !pv ? exact : inputs.filter(([k]) => { const kv = videoOf(path.resolve(root, k)); return !!kv && kv.below === pv.below && same(kv.v, pv.v) === true; });
      if (firm.length) return oneTake(firm) ? { at: firm[0] } : { unsure: firm };
      const yes = inputs.filter(([k]) => same(path.resolve(root, k), p) === true), maybe = inputs.filter(([k]) => same(path.resolve(root, k), p) === undefined);
      if (!yes.length && !maybe.length) continue;
      if (!maybe.length) return oneTake(yes) ? { at: yes[0] } : { unsure: yes };
      const now = shaOf(p), held = [...yes, ...maybe].filter(([, h]) => now && h === now);
      return held.length ? { at: held[0] } : { unsure: [...yes, ...maybe], untold: true };
    }
    return {};
  };
  // (an input at a path the words name)
  const atNamed = (k: string) => namedPaths.some((p) => same(path.resolve(root, k), p) === true);
  const kept = docSha || !recordOk ? {} : keptAt(namedPaths);
  const keptSha = kept.at?.[1] ?? '';
  const pathSha = docSha || keptSha || kept.unsure || !namedPaths.length ? '' : shaOf(namedPaths[0]);
  const wsha = docSha || keptSha || pathSha;
  // (naming a file whose sha256 none of those gives: which files played carry the words can't be told, so nothing is
  // placed, wherever they would be: a file played that isn't theirs by its name may be a copy of it, and one by
  // its name not; Take.wav for take.wav, a locked file, a linked folder, source.audio standing in, each changed
  // the words heard once that file was back. With nothing played, or no word to hear, none is needed)
  if (played.segs.length && ws.length && !wsha && (named.length || kept.unsure)) {
    if (kept.unsure) {
      const unsure = kept.unsure, shas = new Set(unsure.map(([, h]) => h)).size;
      return refuse(`audio/mix.wav.request.json kept ${unsure.map(([k]) => k).join(', ')} (${shas} sha256${shas > 1 ? 's' : ''}), and ${kept.untold
        ? `whether the path data/words.json gives the file it was timed on (${named.join(', ')}) names ${unsure.length > 1 ? 'one of them, and which,' : 'it'} can't be told: ${cantAsk}`
        : `the path data/words.json gives the file it was timed on (${named.join(', ')}) may name each, and nothing tells which (an audioSha256, or that path spelled exactly as one of them is)`}: which one its words were timed on can't be told, so where they are heard can't either, and none is placed. Say which in data/words.json: its sha256 ("audioSha256"), or its path spelled exactly as the record keeps it`);
    }
    const there = !!info(namedPaths[0]);
    return refuse(`the recording the words were timed on (${named[0]}) ${there ? 'couldn\'t be read (locked, say)' : 'isn\'t there'} and no sha256 says what it was: ${there ? 'close what holds it' : 'restore it'}, or give its audioSha256 in data/words.json`);
  }
  const res = rec?.resolved && typeof rec.resolved === 'object' ? rec.resolved : {};
  const td = res.timing_data?.['words.json'] ?? {};
  const layer = typeof td.layer === 'string' ? td.layer : '';
  const shift = r6(+(td.shift_s ?? 0) || 0);
  // (where each row plays its file, as the mixer placed it: in samples (at_samples, from_samples, end_samples at
  // sample_rate), as mix.py records them since this rule; an older record's from its plan, block by block in order,
  // each time to a sample at the mixer's 48 kHz as mix.py reads it, while the plan agrees with the row's seconds;
  // else the row's seconds. Seconds rounded to a millisecond won't do: one file in two blocks that carry on one
  // another, at 10/30 s from 0 and at 20/30 s from 10/30 s, is 16,000 samples later in both, though the rounded
  // fields say 0.333 and 0.334 s, and a word across the seam was heard twice. A from not known: undefined)
  const plan = rec?.plan && typeof rec.plan === 'object' ? rec.plan : undefined;
  const items = (v: any) => (v == null ? [] : Array.isArray(v) ? v : [v]);
  const voiceRows: any[] = Array.isArray(res.voice) ? res.voice : [];
  const rows = [...voiceRows.map((r, i) => ({ r, voice: true, planned: items(plan?.voice)[i] })),
    ...(res.music && typeof res.music === 'object' ? [{ r: res.music, voice: false, planned: plan?.music }] : [])]
    .filter((x) => x.r && typeof x.r === 'object' && typeof x.r.at === 'number');
  const lm = /^voice(?:\[(\d+)\])?$/.exec(layer);
  const layerRow = lm ? voiceRows[+(lm[1] ?? 0)] : layer === 'music' ? res.music : undefined;
  /** Where the mix plays their file: from `lo` to `hi` in the mix, a word at t heard at t + shift. */
  type Place = { shift: number; lo: number; hi: number; voice: boolean; row: boolean };
  const place = (x: (typeof rows)[number]): Place => {
    const p = rowPlays(x.r, x.planned, plan);
    // (a block whose from isn't known: the record's shift_s when it is the layer the record names, else from 0)
    return { shift: p.shift !== undefined ? p.shift : x.r === layerRow ? shift : p.at, lo: p.at, hi: p.end, voice: x.voice, row: p.end < Infinity };
  };
  // every block of their file, by its sha256 in the record's inputs (as mix.py matched it), else the layer the record
  // names (mix.py's first match), else, a layer named without its row, the record's shift_s over the whole mix
  const digest = (f: unknown) => (typeof f === 'string' && typeof rec?.inputs?.[f] === 'string' ? rec.inputs[f].trim().toLowerCase() : '');
  const ofTheirs = wsha ? rows.filter((x) => digest(x.r.file) === wsha) : [];
  const layerHit = rows.find((x) => x.r === layerRow);
  const places: Place[] = (ofTheirs.length ? ofTheirs.map(place) : layerHit ? [place(layerHit)]
    : layer ? [{ shift, lo: 0, hi: Infinity, voice: layer !== 'music', row: false }] : []).sort((a, b) => a.lo - b.lo);
  const kind = places.length && places.every((p) => !p.voice) ? 'music' : places.some((p) => !p.voice) ? 'voice and music' : 'voice';
  const what = `audio/mix.wav.request.json places the ${kind} data/words.json was timed on ${places.length
    ? places.map((p) => `${signed(p.shift)} s${p.row ? ` (heard from ${n3(p.lo)} to ${n3(p.hi)} s)` : ''}`).join(' and ') : `${signed(shift)} s`}`;
  // (a record that leaves the words where they are: nothing to say when the video plays the words' own file)
  const placesNothing = (places.length ? places : [{ shift, lo: 0, hi: Infinity }]).every((p) => Math.abs(p.shift) < 0.0005 && !p.lo && p.hi === Infinity);

  // each segment by what its file holds, whatever its name or path: the take (their sha256), the mix its record made
  // while that record holds (its outputs["mix.wav"]; the take too, when they were timed on the mix), or neither, left
  // aside; or not known (not there, or not read), weighed below
  const looks = played.segs.map((s) => ({ s, h: shaOf(s.file) }));
  const mixSegs = looks.filter((l) => l.h && recordOk && l.h === made).map((l) => l.s);
  const takeSegs = looks.filter((l) => l.h && wsha && l.h === wsha).map((l) => l.s);
  const unread = looks.filter((l) => !l.h).map((l) => l.s);
  const mixOk = mixSegs.length > 0;
  // (why the record places nothing: said with the words at their own times)
  const whys: string[] = [];
  let again = '';
  if (rec) {
    const maybe = unread.filter((s) => oneFile(s.file, mix) !== false), atMix = played.segs.filter((s) => !unread.includes(s) && oneFile(s.file, mix) === true);
    const anyMix = !!made && looks.some((l) => l.h === made);
    if (!anyMix && !maybe.length && !atMix.length) whys.push(`video.json plays ${plays}, not audio/mix.wav`);
    else {
      if (!wordsOk) { whys.push(otherWords); again = ' (if they are still the voice file\'s own, mix again: soundtrack\'s mix.py)'; }
      if (!made || !anyMix) {
        whys.push(!made ? 'it doesn\'t say which audio/mix.wav it made (no outputs["mix.wav"])'
          : maybe.length ? `whether ${names(maybe)}, which video.json plays, ${new Set(maybe.map((s) => s.name)).size > 1 ? 'are' : 'is'} the audio/mix.wav it made can't be told (${maybe.every((s) => info(s.file)) ? 'there, but not read: locked, say' : 'not there'})`
          : 'audio/mix.wav isn\'t the file it made (its sha256 isn\'t the record\'s outputs["mix.wav"]: replaced since), so where it has the voice can\'t be told');
        again ||= maybe.length ? ' (put the file back where video.json plays it, or mix again: soundtrack\'s mix.py)' : ' (mix again, soundtrack\'s mix.py, for a record of the mix the video plays)';
      }
    }
  }

  const notes: string[] = [];
  // (the record's input at a path the words name, with another sha256 than their audioSha256: the mix played another
  // recording there, none of whose placements are theirs. With no audioSha256, that input is theirs: above)
  if (mixOk && docSha) for (const [k, h] of inputs) if (h !== docSha && atNamed(k))
    notes.push(`audio/mix.wav.request.json has ${k}, the file data/words.json names (${named.join(', ')}), with another sha256 (${short(h)}) than the one its words were timed on (audioSha256 ${short(docSha)}): another recording there when it was mixed, so where the mix placed it isn't theirs (if they are the same words, mix again: soundtrack's mix.py)`);
  // (a file played that is neither, at a path the words name or with the name they give: another recording, said;
  // each file once, by its number where it has one)
  const base = (s: string) => path.basename(s.replace(/\\/g, '/'));
  const byPath = (s: Seg) => namedPaths.some((p) => oneFile(p, s.file) === true);
  const byName = (s: Seg) => named.some((n) => base(s.name) === base(n) || oneFile(path.join(path.dirname(s.file), base(n)), s.file) === true);
  const seen = new Set<string>();
  for (const { s, h } of looks) {
    const k = info(s.file)?.id || s.file;
    if (!h || seen.has(k)) continue;
    seen.add(k);
    if (h === wsha || (mixOk && h === made)) continue;
    if (docSha && (byPath(s) || byName(s))) notes.push(`${s.name} has the name data/words.json gives the file it was timed on (${named.join(', ')}), but not its sha256 (audioSha256 ${short(docSha)}): another recording, left aside`);
    // (at the path the words name, played raw, not what the mix's record kept there: recorded again or replaced since)
    else if (keptSha && byPath(s)) notes.push(`${s.name}, the file data/words.json names, isn't the one its words were timed on: its sha256 (${short(h)}) isn't the one audio/mix.wav.request.json kept for that path when the mix was made from these words (${short(keptSha)}), so it was recorded again or replaced since: another recording, left aside (the mix still plays the take they were timed on; for this one, time its words again, soundtrack's align.py, and mix again)`);
  }

  // where the words are heard: the mix its record holds read through that record; the take, the mix too when its
  // record doesn't hold, at their own times. The mix holds the words only when something says so: it played their
  // file (the blocks above); they were timed on it (the take is the mix); or, its record naming no layer for them, as
  // mix.py takes them (video time, moved by its shift_s) while no file played is theirs. A mix that read
  // data/words.json and never played their file holds none of them when the video plays that file itself. Each
  // segment the part of its file it holds, as render.ts trims it (to the microsecond), cut at the video's end; a mix
  // segment, each block of their file inside it, at that block's shift
  const onTake: Place[] = [{ shift: 0, lo: 0, hi: Infinity, voice: true, row: false }];
  const mixPlacesFor = (theirsPlayed: boolean): Place[] => (places.length ? places : wsha && wsha === made ? onTake
    : !theirsPlayed ? [{ shift, lo: 0, hi: Infinity, voice: true, row: false }] : []);
  const mixPlaces = mixOk ? mixPlacesFor(takeSegs.length > 0) : [];
  const ownSegs = takeSegs.filter((s) => !(mixOk && mixSegs.includes(s)));
  const mixOn = mixPlaces.length ? mixSegs : [];
  const cut = (ps: Piece[]) => coalesce(ps.map((p) => ({ ...p, hi: Math.min(p.hi, r6(end - p.off)) })).filter((p) => p.hi > p.lo + EPS));
  // (a segment's pieces: as the take, the part of its file it plays; as the mix, each block of their file in it)
  const asTakeOf = (s: Seg): Piece[] => [{ lo: s.from, hi: r6(s.from + s.dur), off: r6(s.at - s.from) }];
  const asMixOf = (s: Seg, ps: Place[]): Piece[] => ps.map((p) => {
    const a = Math.max(s.from, p.lo), b = Math.min(r6(s.from + s.dur), p.hi);
    return { lo: r6(a - p.shift), hi: r6(b - p.shift), off: r6(p.shift + s.at - s.from) };
  });
  const raw = [...mixOn.flatMap((s) => asMixOf(s, mixPlaces).map((p) => ({ p, s }))), ...ownSegs.flatMap((s) => asTakeOf(s).map((p) => ({ p, s })))];
  const mapped = [...mixOn.map((s) => ({ ...s, kind: 'mix' as const })), ...ownSegs.map((s) => ({ ...s, kind: 'own' as const }))];
  const pieces = mapped.length ? cut(raw.map((x) => x.p)) : cut(AS_THEY_ARE);

  // a file played that isn't there, or couldn't be read, may hold anything: the take, or the mix among them. It stops
  // the run, nothing placed, where the part the video plays (from its from, to its end or the video's) could hold a
  // word heard before the video's end (by mapWords' own test, inPiece): as the take, that part overlaps the stretch
  // from their first spoken word to their last; as the mix (a record there), the stretch its record places them in,
  // or any part while the record doesn't hold. Or where that part, holding none, could join a part that holds one
  // (below). Or, as either, where it would be the one file placing them, so the words heard now at their own times
  // (no file places them), or where the mix takes them as mix.py does (no file played theirs), would be heard only
  // where it plays. Else it can add no word, nor move one: left aside, and said. Each file was once weighed as each
  // thing it could hold, every way, the rule run again on each: a second model of the disk, and a spelling, a lock, a
  // link, a mix's record holding only once its mix was back, each made it miss one
  const unresolved: string[] = [];
  if (unread.length && ws.length) {
    const before = (ps: Piece[]) => ps.map((p) => ({ ...p, hi: Math.min(p.hi, r6(videoEnd - p.off)) })).filter((p) => p.hi > p.lo + EPS);
    const heardNow = mapWords(ws, before(pieces)).length > 0;
    const span = { start: Math.min(...ws.map((w: { start: number }) => w.start)), end: Math.max(...ws.map((w: { end: number }) => w.end)) };
    const nothing = !mapped.length, fallback = mixOk && !places.length && !(wsha && wsha === made) && !takeSegs.length;
    const ifMix = recordOk ? mixPlacesFor(takeSegs.length > 0) : [];
    // (joins: coalesce takes pieces on clocks within half a sample (SAME_US) whose stretches of the words' own time
    // touch or overlap, to as much, as one, on the first one's clock, to the furthest end. A part that holds no word
    // can still join parts that do, moving their words to its clock, or bridge two that stay apart without it, a
    // word across them heard once, not twice: a copy of the take at 8 microseconds, between parts at 0 and 16, moved
    // aside, made one "Late." two. So a file not read stops the run too where a part it could play is in one run with
    // a part that holds a word: parts linked two by two, their clocks within twice that, their stretches of the
    // video touching or overlapping to three times it, as any part coalesce joins to another is to one already in
    // it; every file not read, in each part it could play, at once; a word held by a part widened by twice that, as
    // far as a joined part reaches past its own)
    const W = (2 * SAME_US) / 1e6;
    const could = (s: Seg) => [...(wsha ? asTakeOf(s).map((p) => ({ p, as: 'take' })) : []), ...asMixOf(s, ifMix).map((p) => ({ p, as: 'mix' }))];
    const atEnd = (p: Piece) => ({ ...p, hi: Math.min(p.hi, r6(end - p.off)) });
    const nodes = [...raw.map((x) => ({ p: atEnd(x.p), s: x.s, read: true, as: '' })), ...unread.flatMap((s) => could(s).map((x) => ({ p: atEnd(x.p), s, read: false, as: x.as })))]
      .filter((n) => n.p.hi > n.p.lo + EPS).map((n) => {
        const till = Math.min(n.p.hi, r6(videoEnd - n.p.off)) + W;
        return { ...n, off: us(n.p.off), a: us(n.p.lo) + us(n.p.off), b: us(n.p.hi) + us(n.p.off), holds: till > n.p.lo - W && ws.some((w) => inPiece(w, n.p.lo - W, till)) };
      });
    const runOf = nodes.map((_, i) => i), find = (i: number): number => (runOf[i] === i ? i : (runOf[i] = find(runOf[i])));
    for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
      const x = nodes[i], y = nodes[j];
      if (Math.abs(x.off - y.off) <= 2 * SAME_US && Math.max(x.a - y.b, y.a - x.b) <= 3 * SAME_US) runOf[find(i)] = find(j);
    }
    const joins = (s: Seg) => {
      for (const [i, n] of nodes.entries()) {
        if (n.read || n.s !== s) continue;
        const by = nodes.filter((m, j) => m !== n && m.holds && find(j) === find(i)), read = by.find((m) => m.read);
        if (by.length) return { as: n.as, to: read ? `carries on, to within half a sample, the part of ${read.s.name} that holds some of their words` : 'carries on, to within half a sample, a part of another file not read that could hold some of their words' };
        if (n.holds) return { as: n.as, to: 'comes to within a sample of some of their words' };
      }
      return undefined;
    };
    // (each file weighed, those whose part could hold a word named first, then one that could join one that does,
    // before one that would only place them)
    const weighed = unread.map((s) => {
      const there = !!info(s.file), a = s.from, b = r6(s.from + Math.min(s.dur, videoEnd - s.at));
      const asTake = !!wsha && before(asTakeOf(s)).some((p) => inPiece(span, p.lo, p.hi));
      const asMix = !!rec && (recordOk ? before(asMixOf(s, ifMix)).some((p) => inPiece(span, p.lo, p.hi)) : b > a + EPS);
      const alone = heardNow && ((!!wsha && (nothing || fallback)) || (recordOk && nothing && ifMix.length > 0));
      return { s, there, a, b, asTake, asMix, join: joins(s), alone, state: there ? 'couldn\'t be read (locked, say)' : 'isn\'t there' };
    });
    const stop = weighed.find((x) => x.asTake || x.asMix) ?? weighed.find((x) => x.join) ?? weighed.find((x) => x.alone);
    if (stop) {
      const { s, there, a, b, asTake, asMix, join, state } = stop;
      const part = `the part the video plays (${n3(a)} to ${Number.isFinite(b) ? `${n3(b)} s` : 'its end'})`;
      const why = asTake ? `as the recording they were timed on, ${part} holds some of its words`
        : asMix && recordOk ? `as the mix audio/mix.wav.request.json made, ${part} holds some of the words it places there`
        : asMix ? `audio/mix.wav.request.json ${!wordsOk ? 'was made from other words than these' : 'doesn\'t say which mix it made'}, so as a mix of it, any part could hold them`
        : join ? `as ${join.as === 'take' ? 'the recording they were timed on' : 'the mix audio/mix.wav.request.json made'}, ${part} ${join.to}, so where they are heard, or how often, would change with it`
        : `as the recording they were timed on${recordOk ? ', or the mix' : ''}, it would be the file that places them, heard then only where it plays, not ${nothing ? 'at their own times' : 'where the mix takes them as mix.py does'}`;
      return refuse(`${s.name}, which video.json plays${played.list ? ` at ${n3(s.at)} s` : ''}, ${state}, so what it holds can't be told: ${why}. ${there ? 'Close what holds it' : 'Restore it'}${played.list ? ', or, if it plays no speech, drop that segment from video.json' : ''}, then run again`, notes);
    }
  }
  for (const s of unread) {
    const aside = `${s.name}, which video.json plays, ${info(s.file) ? 'couldn\'t be read (locked, say)' : 'isn\'t there'}, but no part of it the video plays could hold one of data/words.json's words`;
    if (!unresolved.includes(aside)) unresolved.push(aside);
  }
  for (const u of unresolved) notes.push(`${u}: left aside`);
  const ownNames = names(ownSegs), own = [...new Set(ownSegs.map((s) => s.name))];
  if (mixOk && !mixPlaces.length) notes.push(`audio/mix.wav holds none of data/words.json's words: its record (audio/mix.wav.request.json) places no voice or music from the file they were timed on, and video.json plays that file, ${ownNames}, itself: they are heard there`);
  const mixMaps = mixPlaces.length > 0;
  // (settled: every file played read; else which wasn't, for a caller that finds no words heard to say)
  const left = unresolved.length ? { settled: false, unresolved: unresolved.join('; and ') } : { settled: true };

  const shifts = [...new Set(mixPlaces.map((p) => p.shift))];
  const why = whys.join(', and ');
  if (mapped.length) {
    const where = played.list ? `, heard where video.json's segments play ${own.length > 1 ? 'them' : 'it'}` : '';
    // (a record that would have moved them, left aside, is said)
    if (ownSegs.length && rec && !mixOk && !placesNothing) notes.push(`${what}, but ${why}: ${asThey}, on ${ownNames}, the file${own.length > 1 ? 's' : ''} they were timed on${where}`);
    const parts: string[] = [];
    if (mixMaps) {
      const said = [shifts.some((x) => Math.abs(x) >= 0.0005) ? `${shifts.map((x) => `${x > 0 ? '+' : ''}${x.toFixed(3)}`).join(' and ')} s, where the video's mix places them` : '',
        played.list ? 'heard where video.json\'s segments play audio/mix.wav' : ''].filter(Boolean).join('; ');
      if (said) parts.push(said);
    }
    if (ownSegs.length && played.list) parts.push(`on ${ownNames}, the file${own.length > 1 ? 's' : ''} they were timed on${where}`);
    return { pieces, mapped, shift: mixMaps ? (layer ? shift : mixPlaces[0].shift) : 0, shifts, how: parts.length ? ` (${parts.join('; and ')})` : '', notes, ...left };
  }
  // their own times, and why
  const ownFile = named[0] ?? (wsha ? `the file whose sha256 is ${wsha.slice(0, 12)}...` : '');
  const note = rec ? `${what}, but ${why}: ${asThey}${again}`
    : ownFile ? `data/words.json was timed on ${ownFile}, ${notes.length ? 'which no file video.json plays can be told to be (above)' : `which video.json doesn't play (it plays ${plays})`}, and no mix record (audio/mix.wav.request.json) places it: ${asThey}`
    : played.list ? `nothing says which file data/words.json was timed on (no audio or audioSha256 in it, and no mix record, audio/mix.wav.request.json), so where video.json's segments play its words can't be told: ${asThey}`
    : '';
  if (note) notes.push(note);
  return { pieces, mapped: [], shift: 0, shifts: [], how: '', notes, ...left };
}

if (import.meta.main) {
  const lines = readFileSync(import.meta.path, 'utf8').split(/\r?\n/).slice(1);
  const stop = lines.findIndex((l) => !l.startsWith('//'));
  console.log(lines.slice(0, stop < 0 ? lines.length : stop).map((l) => l.slice(3)).join('\n'));
}
