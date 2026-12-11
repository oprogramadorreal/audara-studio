#!/usr/bin/env bun
// audara-studio soundtrack: where a video's narration is heard, one rule for every script that reads it
// (soundtrack's subtitles.ts, youtube-package's youtube.ts check, shorts' shorts.ts snap). A module, not a command:
// they load it from here, beside them in the plugin. Nothing to install: Bun runs it as it is.
//
// data/words.json's times are where each word is in the file it was timed on. The video's audio (video.json) is one
// file played from 0, or a list of segments (each "at" in the video, from "from" in its file, for "dur"); each
// segment is taken on its own:
//   the mix, audio/mix.wav, when its record (audio/mix.wav.request.json) was made from these words (its sha256 of
//     data/words.json, under "data" or "inputs", is the file's now) and the mix.wav played is the one it made (its
//     outputs["mix.wav"] is that file's sha256): a word at t is at t + the record's shift_s in it, heard only while
//     the mix plays the voice block it was timed to (the voice row's at to end). A record that fails one of those
//     maps nothing, and a note says which;
//   the file the words were timed on: by its sha256 when the words keep one (audioSha256) and the file is under a
//     gigabyte (a file of the same name with another sha256 isn't, and a note says so); else a path the words name
//     (audio, source.audio, from the video's folder) that is that file; else its name, when only one file played has
//     it (two or more: which can't be told, a note, none taken by name). At its own times;
//   any other file (music): left aside.
// None of them played: the words at their own times, and a note says why. Each segment kept maps the part of its
// file it holds, its edges to the microsecond as render.ts cuts them (a word starting where a segment ends isn't in
// it): a word partly inside is cut to it, one in none is left out, one a segment repeats is there each time, and
// segments that carry on one another (the same clock, edge to edge, a mix split in two) are one. Nothing past the
// video's end is heard. The video's end: video.json's duration, else where its last segment ends, else
// data/audio.json's duration, else its one audio file's length, as the engine resolves it (src/engine/soundtrack.ts).
//
// API: wordsTiming(vdir, doc, end?) -> { pieces, mapped, shift, how, notes }; mapWords(words, pieces);
// videoLength(vdir, vj?); playedAudio(vdir, vj?, end?); sameFile(a, b); sha256Of(file). See each one's comment.

import { closeSync, existsSync, openSync, readFileSync, readSync, statSync } from 'node:fs';
import path from 'node:path';

/** A microsecond: the renderer's precision (render.ts writes every trim to six decimals), and the tolerance two
 *  times are compared with. */
export const EPS = 1e-6;
const r6 = (x: number) => (Number.isFinite(x) ? Math.round(x * 1e6) / 1e6 : x);

function readText(file: string): string { return readFileSync(file, 'utf8').replace(/^﻿/, '').replace(/\r\n?/g, '\n'); }
/** videos/<video>/video.json, parsed; undefined when it can't be read. */
export function readVideo(vdir: string): any {
  try { return JSON.parse(readText(path.join(vdir, 'video.json'))); } catch { return undefined; }
}

// (paths compared as the file system does: Windows and macOS ignore a letter's case)
const CASELESS = process.platform === 'win32' || process.platform === 'darwin';
const fold = (p: string) => { const r = path.resolve(p); return CASELESS ? r.toLowerCase() : r; };
/** Whether two paths name one file: the same path, or, both there, the same file by another name (a hard link, a
 *  link to it). */
export function sameFile(a: string, b: string): boolean {
  if (fold(a) === fold(b)) return true;
  try {
    const x = statSync(a, { bigint: true }), y = statSync(b, { bigint: true });
    return x.ino !== 0n && x.dev === y.dev && x.ino === y.ino;
  } catch { return false; } // (one isn't there)
}
/** A file's sha256, read in pieces (an hour's mix is some 700 MB), '' when it can't be read; once a run. */
const hashes = new Map<string, string>();
export function sha256Of(file: string): string {
  const key = fold(file);
  if (!hashes.has(key)) {
    let h = '';
    try {
      const hasher = new Bun.CryptoHasher('sha256'), buf = Buffer.alloc(1 << 22), fd = openSync(file, 'r');
      try { for (let n; (n = readSync(fd, buf, 0, buf.length, null)) > 0;) hasher.update(buf.subarray(0, n)); } finally { closeSync(fd); }
      h = hasher.digest('hex');
    } catch {}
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
    const ends = played.segs.map((s) => s.at + s.dur).filter(Number.isFinite);
    if (ends.length && Math.max(...ends) > 0) return { seconds: r6(Math.max(...ends)), from: 'video.json\'s audio segments' };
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

/** A stretch of the words' own time the video plays: a word at t, lo <= t < hi, is heard at t + off in the video. */
export type Piece = { lo: number; hi: number; off: number };
/** The words at their own times, from 0. */
export const AS_THEY_ARE: Piece[] = [{ lo: 0, hi: Infinity, off: 0 }];

/** Words on the video's clock: each piece's, a word partly inside a piece cut to it, one in none left out, one in two
 *  (a stretch the video plays twice) there twice, in order of their start when more than one piece places them. A
 *  word inside by less than a microsecond isn't in it. */
export function mapWords<T extends { start: number; end: number }>(words: T[], pieces: Piece[]): T[] {
  const out: T[] = [];
  for (const p of pieces) for (const w of words) {
    if (w.end > p.lo + EPS && w.start < p.hi - EPS) out.push({ ...w, start: Math.max(w.start, p.lo) + p.off, end: Math.min(w.end, p.hi) + p.off });
  }
  return pieces.length > 1 ? out.sort((a, b) => a.start - b.start) : out;
}

/** Pieces that carry on one another as one: the same clock (the same off, to a microsecond) and windows that touch
 *  or overlap (one mix split at 2.5 s into two segments), so a word across the seam is heard once; a stretch played
 *  again has another off and stays its own. In the order the video plays them. */
function coalesce(ps: Piece[]): Piece[] {
  const out: Piece[] = [];
  for (const p of [...ps].sort((x, y) => x.off - y.off || x.lo - y.lo)) {
    const last = out[out.length - 1];
    if (last && Math.abs(last.off - p.off) <= EPS && p.lo <= last.hi + EPS) last.hi = Math.max(last.hi, p.hi);
    else out.push({ ...p });
  }
  return out.sort((x, y) => x.lo + x.off - (y.lo + y.off));
}

/** Where a video's words are heard (the rule above). */
export type Timing = {
  /** On the words' own clock (mapWords puts words through them); AS_THEY_ARE, cut at the end, when no segment maps. */
  pieces: Piece[];
  /** The segments that map words: the mix's (kind 'mix', shifted) and the words' own file's ('own'). Empty: the
   *  words are at their own times. */
  mapped: (Seg & { kind: 'mix' | 'own' })[];
  /** The mix record's shift_s, when a mix segment maps; else 0. */
  shift: number;
  /** For a report, after the words file's name: '' or ' (+2.000 s, where the video's mix places them; ...)'. */
  how: string;
  /** What a reader should know: a record that doesn't hold, a file of the same name that isn't the words', a name
   *  two files share, the words at their own times and why. */
  notes: string[];
};

/** Where data/words.json's words (`doc`, that file parsed) are heard in the video in `vdir` (<project>/videos/<video>;
 *  the mix's record names files by their path from the project). `end`: the video's end, where pieces are cut
 *  (Infinity: not cut, for a caller that cuts at the end itself). */
export function wordsTiming(vdir: string, doc: any, end = Infinity): Timing {
  const root = path.resolve(vdir, '..', '..'), wordsFile = path.join(vdir, 'data', 'words.json');
  const played = playedAudio(vdir, readVideo(vdir), end);
  const plays = played.segs.length ? [...new Set(played.segs.map((s) => s.name))].join(', ') : 'no audio';
  const n3 = (x: number) => `${+x.toFixed(3)}`, signed = (x: number) => `${x > 0 ? '+' : ''}${n3(x)}`;
  const asThey = 'the words are taken at their own times, as they are';
  // the mix's record: the shift, and the stretch of the mix playing the voice block the words were timed to
  const recFile = path.join(vdir, 'audio', 'mix.wav.request.json');
  let rec: any;
  if (existsSync(recFile)) try { rec = JSON.parse(readText(recFile)); } catch {}
  if (!rec || typeof rec !== 'object' || Array.isArray(rec)) rec = undefined;
  const res = rec?.resolved ?? {};
  const td = res.timing_data?.['words.json'] ?? {};
  const m = /^voice(?:\[(\d+)\])?$/.exec(String(td.layer ?? ''));
  const row = m && Array.isArray(res.voice) ? res.voice[+(m[1] ?? 0)] : undefined;
  const ok = !!row && typeof row.end === 'number';
  const shift = r6(+(td.shift_s ?? 0) || 0), bf = ok ? r6(Math.max(0, +row.at || 0)) : 0, bt = ok ? r6(+row.end) : Infinity;
  const what = `audio/mix.wav.request.json places the voice data/words.json was timed on ${signed(shift)} s${ok ? ` (heard from ${n3(bf)} to ${n3(bt)} s)` : ''}`;
  // (a record that leaves the words where they are: nothing to say when the video plays the words' own file)
  const placesNothing = Math.abs(shift) < 0.0005 && !bf && bt === Infinity;

  // the mix: made from these words, and the mix.wav it made
  const mix = path.join(vdir, 'audio', 'mix.wav');
  const mixSegs = played.segs.filter((s) => sameFile(s.file, mix));
  const whys: string[] = [];
  let again = '';
  if (rec) {
    if (!mixSegs.length) whys.push(`video.json plays ${plays}, not audio/mix.wav`);
    else {
      // (mix.py records each file it read by its path from the project, with its sha256: the timing data under
      // "data", the audio under "inputs"; and what it wrote under "outputs")
      const recorded = [rec.data, rec.inputs].flatMap((o) => o && typeof o === 'object' ? Object.entries(o) : [])
        .filter(([k, h]) => typeof h === 'string' && sameFile(path.resolve(root, k), wordsFile)).map(([, h]) => (h as string).toLowerCase());
      const sha = sha256Of(wordsFile), made = typeof rec.outputs?.['mix.wav'] === 'string' ? rec.outputs['mix.wav'].toLowerCase() : '';
      if (!sha || !recorded.includes(sha)) {
        whys.push(recorded.length ? 'it was made from another data/words.json than this one (the words changed since: retimed on the finished mix, say)'
          : 'it doesn\'t say which data/words.json it was made from');
        again = ' (if they are still the voice file\'s own, mix again: soundtrack\'s mix.py)';
      }
      if (!made || !existsSync(mix) || made !== sha256Of(mix)) {
        whys.push(!made ? 'it doesn\'t say which audio/mix.wav it made (no outputs["mix.wav"])'
          : !existsSync(mix) ? 'audio/mix.wav, which video.json plays, isn\'t there'
          : 'audio/mix.wav isn\'t the file it made (its sha256 isn\'t the record\'s outputs["mix.wav"]: replaced since), so where it has the voice can\'t be told');
        again ||= ' (mix again, soundtrack\'s mix.py, for a record of the mix the video plays)';
      }
    }
  }
  const mixOk = !!rec && mixSegs.length > 0 && !whys.length;

  // the file the words were timed on, among the other files played (each once, by what it is): its sha256, else a
  // path the words name, else a name only one of them has
  const named = [doc?.audio, doc?.source?.audio].filter((s): s is string => typeof s === 'string' && !!s);
  const base = (s: string) => { const b = path.basename(s.replace(/\\/g, '/')); return CASELESS ? b.toLowerCase() : b; };
  const names = new Set(named.map(base));
  const wsha = typeof doc?.audioSha256 === 'string' ? doc.audioSha256.trim().toLowerCase() : '';
  // (a file of a gigabyte or more isn't hashed here: found by a path or its name only)
  const hashable = (f: string) => { try { return statSync(f).size < 2 ** 30; } catch { return false; } };
  const files: { file: string; name: string }[] = [];
  for (const s of played.segs) if (!(mixOk && mixSegs.includes(s)) && !files.some((f) => sameFile(f.file, s.file))) files.push({ file: s.file, name: s.name });
  const byPath = (f: { file: string }) => named.some((n) => sameFile(path.resolve(vdir, n), f.file));
  const byName = (f: { name: string }) => names.has(base(f.name));
  const notes: string[] = [];
  let own: typeof files = [];
  const open: typeof files = []; // (not told by a sha256)
  for (const f of files) {
    if (!(wsha && hashable(f.file))) { open.push(f); continue; }
    if (sha256Of(f.file) === wsha) own.push(f);
    else if (byPath(f) || byName(f)) notes.push(`${f.name} has the name data/words.json gives the file it was timed on (${named.join(', ')}), but not its sha256 (audioSha256 ${wsha.slice(0, 12)}...): another recording, left aside`);
  }
  if (!own.length) own = open.filter(byPath);
  if (!own.length) {
    const same = open.filter(byName);
    if (same.length === 1) own = same;
    else if (same.length > 1) notes.push(`${same.length} files video.json plays have the name data/words.json gives the file it was timed on (${same.map((f) => f.name).join(', ')}), and nothing in it tells which (an audioSha256, or a path naming one): none is taken for it`);
  }
  const ownSegs = played.segs.filter((s) => own.some((f) => sameFile(f.file, s.file)));

  // onto the video's clock: each segment the part of its file it holds, as render.ts trims it (to the microsecond),
  // cut at the video's end
  const raw: Piece[] = [];
  if (mixOk) for (const s of mixSegs) {
    const a = Math.max(s.from, bf), b = Math.min(r6(s.from + s.dur), bt);
    raw.push({ lo: r6(a - shift), hi: r6(b - shift), off: r6(shift + s.at - s.from) });
  }
  for (const s of ownSegs) raw.push({ lo: s.from, hi: r6(s.from + s.dur), off: r6(s.at - s.from) });
  const cut = (ps: Piece[]) => coalesce(ps.map((p) => ({ ...p, hi: Math.min(p.hi, r6(end - p.off)) })).filter((p) => p.hi > p.lo + EPS));
  const mapped = [...(mixOk ? mixSegs.map((s) => ({ ...s, kind: 'mix' as const })) : []), ...ownSegs.map((s) => ({ ...s, kind: 'own' as const }))];
  const why = whys.join(', and ');
  if (mapped.length) {
    const ownNames = own.map((f) => f.name).join(', '), where = played.list ? `, heard where video.json's segments play ${own.length > 1 ? 'them' : 'it'}` : '';
    // (a record that would have moved them, left aside, is said)
    if (ownSegs.length && rec && !mixOk && !placesNothing) notes.push(`${what}, but ${why}: ${asThey}, on ${ownNames}, the file${own.length > 1 ? 's' : ''} they were timed on${where}`);
    const parts: string[] = [];
    if (mixOk) {
      const said = [Math.abs(shift) >= 0.0005 ? `${shift > 0 ? '+' : ''}${shift.toFixed(3)} s, where the video's mix places them` : '',
        played.list ? 'heard where video.json\'s segments play audio/mix.wav' : ''].filter(Boolean).join('; ');
      if (said) parts.push(said);
    }
    if (ownSegs.length && played.list) parts.push(`on ${ownNames}, the file${own.length > 1 ? 's' : ''} they were timed on${where}`);
    return { pieces: cut(raw), mapped, shift: mixOk ? shift : 0, how: parts.length ? ` (${parts.join('; and ')})` : '', notes };
  }
  // their own times, and why
  const ownFile = named[0] ?? (wsha ? `the file whose sha256 is ${wsha.slice(0, 12)}...` : '');
  const note = rec ? `${what}, but ${why}: ${asThey}${again}`
    : ownFile ? `data/words.json was timed on ${ownFile}, ${notes.length ? 'which no file video.json plays can be told to be (above)' : `which video.json doesn't play (it plays ${plays})`}, and no mix record (audio/mix.wav.request.json) places it: ${asThey}`
    : played.list ? `nothing says which file data/words.json was timed on (no audio or audioSha256 in it, and no mix record, audio/mix.wav.request.json), so where video.json's segments play its words can't be told: ${asThey}`
    : '';
  if (note) notes.push(note);
  return { pieces: cut(AS_THEY_ARE), mapped: [], shift: 0, how: '', notes };
}

if (import.meta.main) {
  const lines = readFileSync(import.meta.path, 'utf8').split(/\r?\n/).slice(1);
  const stop = lines.findIndex((l) => !l.startsWith('//'));
  console.log(lines.slice(0, stop < 0 ? lines.length : stop).map((l) => l.slice(3)).join('\n'));
}
