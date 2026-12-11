#!/usr/bin/env bun
// audara-studio soundtrack: timed subtitles (SubRip) from a video's timed words, in its own language or a
// translation, for the whole video or a stretch of it (a short). Nothing to install: Bun runs it as it is.
//
// Usage (from the project folder):
//   bun <skill>/scripts/subtitles.ts --video <video> --lang <code> [--line N] [--vertical] [--on original|dub]
//       [--from <s> --to <s> --out <file.srt>] [--notes <file.tsv>] [--duration <s | m:ss>]
//   bun <skill>/scripts/subtitles.ts --words <words.json> --lang <code> --out <file.srt> [--translation <file.txt>]
//       [--notes <file.tsv>] [--from <s> --to <s>] [--fps N] [--duration <s | m:ss>]   (media outside a project:
//       its words from align.py transcribe or align.py song, in the media's own time)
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
// from this narration.txt, else the original; the other voice's file needs --out, never the language's whole-video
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
// they are heard. In the video's mix, audio/mix.wav, when the video plays it, its record
// (audio/mix.wav.request.json) was made from these words (its sha256 of data/words.json is the file's now) and the
// mix.wav played is the one it made (its outputs["mix.wav"] is that file's sha256): a word is where the mix placed
// the voice (the record's shift, inside the stretch the mix plays it). Else on the file they were timed on
// (words.json's audio, source.audio or audioSha256) when the video plays that: at their own times there. Else at
// their own times, and a note says which of those isn't so. Then onto the video's clock: video.json's audio as one
// file plays it from 0; a list of segments plays each part of that file a segment holds, at the segment's time
// ("at", from "from", for "dur"): a word partly inside one is cut to it, one in none isn't heard, and one a
// segment repeats is shown each time (segments of other files, music, are left aside). With a narration.txt (a
// translation, one paragraph per narration line), from it: timed on the language's dubbed voice when dub.py placed
// it from that text (the paragraphs it recorded, word for word), else each translated sentence shown while its
// original sentence is spoken, spread over that speech by length (Japanese, Chinese, Thai, Khmer, Lao and Burmese
// split into their words first; never over a pause of a second or more; a paragraph whose sentences don't match
// the original's one for one is spread over its whole line's speech, and said). Timed notes for words the picture
// shows (the folder's notes.tsv: time, seconds, text) fill gaps in the narration. Written to the folder's
// subtitles.<code>.srt (the video's own language, while languages/<code>/ has none and videos/<video>/youtube/
// subtitles.<code>.srt is there: that file, rewritten where it is, so the file its uploads use stays current;
// youtube.ts srt, the older command, passes --own-in-youtube, which writes it there while languages/<code>/ has
// none, even when it isn't there yet); reports the reading speed. A run with nothing heard and no note writes no
// file, and removes the one it would have written.
//
// --from/--to: only what is heard in that stretch of the video, timed from its start (0 s at --from), as a cut of
// it plays (render.ts video --from --to); needs --out, its own file, never a whole video's (a subtitles.<code>.srt
// in a languages/<code>/, youtube/ or youtube/<code>/ folder, in a project or outside one, nor one of those by
// another name, a hard link: the project's, or beside the words file): a short's goes in its folder. It says when
// an edge cuts a word or a sentence, and where that sentence starts or ends. A translated sentence shows only where
// its original is heard inside the stretch; one whose original the stretch holds but none of whose translated
// words fall inside it (spread by length, they fall outside) is left out and named; a paragraph whose sentences
// don't match the original's, which the stretch cuts, is left out and said (which of its words fall inside can't
// be told).
//
// The video's length (where subtitles stop): --duration, else its final render (out/<video>/<video>.mp4), else as
// the engine resolves it (video.json's duration, its audio segments, data/audio.json, its one audio file).

import { closeSync, existsSync, mkdirSync, openSync, readdirSync, readFileSync, readSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const argv = process.argv.slice(2);
const VALUED = new Set(['video', 'words', 'translation', 'notes', 'lang', 'line', 'on', 'from', 'to', 'out', 'duration', 'fps', 'root']);
const FLAGS = new Set(['vertical', 'own', 'own-in-youtube']);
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

/** The video's length in seconds: --duration, else its final render, else as the engine resolves it. */
function videoLengthGiven(): { seconds?: number; from: string } {
  const given = opt('duration')!;
  const s = parseClock(given);
  if (s === undefined) fail(`--duration ${given}: use seconds (265.9) or m:ss (4:26)`);
  return { seconds: s, from: '--duration' };
}
function videoLength(video: string): { seconds?: number; from: string } {
  if (opt('duration')) return videoLengthGiven();
  const probe = (file: string) => {
    try {
      const r = Bun.spawnSync([process.env.FFPROBE || 'ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]);
      const s = parseFloat(r.stdout.toString());
      return r.exitCode === 0 && s > 0 ? s : undefined;
    } catch { return undefined; } // no ffprobe
  };
  const vdir = path.join(ROOT, 'videos', video);
  const render = path.join(ROOT, 'out', video, `${video}.mp4`);
  if (existsSync(render)) { const s = probe(render); if (s) return { seconds: s, from: `out/${video}/${video}.mp4` }; }
  // as the engine resolves it (src/engine/soundtrack.ts, resolveDuration)
  const later = '(a render, once there, is read instead)';
  try {
    const vj = JSON.parse(readText(path.join(vdir, 'video.json')));
    if (typeof vj.duration === 'number' && vj.duration > 0) return { seconds: vj.duration, from: `video.json ${later}` };
    if (Array.isArray(vj.audio) && vj.audio.length) {
      const end = Math.max(...vj.audio.map((s: { at?: number; dur?: number }) => (+(s?.at ?? 0) || 0) + (+(s?.dur ?? 0) || 0)));
      if (end > 0) return { seconds: end, from: `video.json's audio segments ${later}` };
    }
    const data = path.join(vdir, 'data', 'audio.json');
    if (existsSync(data)) {
      try { const d = JSON.parse(readText(data)); if (typeof d.duration === 'number' && d.duration > 0) return { seconds: d.duration, from: `data/audio.json ${later}` }; } catch {}
    }
    if (typeof vj.audio === 'string') {
      const a = path.resolve(vdir, vj.audio);
      if (existsSync(a)) { const s = probe(a); if (s) return { seconds: s, from: `its audio, ${vj.audio} ${later}` }; }
    }
  } catch {}
  return { from: 'unknown (pass --duration)' };
}

// (paths compared as the file system does: Windows and macOS ignore a letter's case)
const CASELESS = process.platform === 'win32' || process.platform === 'darwin';
const fold = (p: string) => { const r = path.resolve(p); return CASELESS ? r.toLowerCase() : r; };
/** Whether two paths name one file: the same path, or, both there, the same file by another name (a hard link, a
 *  link to it). */
function sameFile(a: string, b: string): boolean {
  if (fold(a) === fold(b)) return true;
  try {
    const x = statSync(a, { bigint: true }), y = statSync(b, { bigint: true });
    return x.ino !== 0n && x.dev === y.dev && x.ino === y.ino;
  } catch { return false; } // (one isn't there)
}
/** Whether a path is where a whole video's subtitles go, by the file's own place, in a project or outside one (the
 *  YouTube package's youtube/ folder beside the video): <dir>/languages/<code>/subtitles.<code>.srt,
 *  <dir>/youtube/subtitles.<code>.srt or <dir>/youtube/<code>/subtitles.<code>.srt (each one a package uploads,
 *  or check reads as the video's). */
function wholeVideoFile(p: string): boolean {
  const s = fold(p).split(/[\\/]/), n = s.length;
  if (!/^subtitles\..+\.srt$/.test(s[n - 1] ?? '')) return false;
  return s[n - 2] === 'youtube' || s[n - 3] === 'languages' || s[n - 3] === 'youtube';
}
/** The whole-video subtitles there are, in those places under each folder given (the project, each of its videos,
 *  the words file's folder and the one above it): what a stretch's file may not be under another name. */
function wholeVideoFiles(bases: string[]): string[] {
  const srts = (d: string) => { try { return readdirSync(d).filter((f) => /^subtitles\..+\.srt$/i.test(f)).map((f) => path.join(d, f)); } catch { return []; } };
  const dirs = (d: string) => { try { return readdirSync(d, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => path.join(d, e.name)); } catch { return []; } };
  const out = new Set<string>();
  for (const b of new Set(bases.map((x) => path.resolve(x)))) {
    for (const f of srts(path.join(b, 'youtube'))) out.add(f);
    for (const d of [...dirs(path.join(b, 'youtube')), ...dirs(path.join(b, 'languages'))]) for (const f of srts(d)) out.add(f);
  }
  return [...out];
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
type SubRule = { line: number; cps: number; spaced: boolean };
// (Thai writes no space between words, only between phrases: its lines break between words, as Japanese and
// Chinese do; 35 a line, Netflix's Thai guide's count without tone marks and the vowels above or below, which
// graphemes leave out; the speed is the default's. Khmer, Lao and Burmese are written so too, and Netflix has no
// guide for them: Thai's rule, so their translations are split into their words before they are spread, and a
// stretch of one gets the words heard in it)
const THAI: SubRule = { line: 35, cps: 17, spaced: false };
const SUB_RULES: Record<string, SubRule> = {
  en: { line: 42, cps: 20, spaced: true }, ar: { line: 42, cps: 20, spaced: true },
  hi: { line: 42, cps: 22, spaced: true }, bn: { line: 42, cps: 22, spaced: true },
  ja: { line: 13, cps: 4, spaced: false }, ko: { line: 16, cps: 12, spaced: true }, zh: { line: 16, cps: 9, spaced: false },
  th: THAI, km: THAI, lo: THAI, my: THAI,
};
const SUB_DEFAULT: SubRule = { line: 42, cps: 17, spaced: true };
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
  return { ...r, line };
};
const graphemes = (s: string, lang: string) => [...new Intl.Segmenter(lang, { granularity: 'grapheme' }).segment(s)].length;
// (the sentence and clause ends dub.py splits on: ., !, ?, ... and their CJK, Arabic and Devanagari forms)
const SENT_END = /[.!?…。！？؟।॥]+["'”’»」』)\]]*$/;
const CLAUSE_END = /[,;:—–、，；：،]["'”’»)\]]*$/;
const NOT_END = /^(\d{1,2}\.|mr\.|mrs\.|ms\.|dr\.|st\.|sr\.|sra\.|jr\.|vs\.|e\.g\.|i\.e\.|z\.b\.|bzw\.|ca\.|nr\.|prof\.)$/i;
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

// (a word's space: whether the text had one before it; a translation's word split from a run with no spaces in it,
// a Japanese or Chinese sentence, has none)
type Timed = { w: string; start: number; end: number; space?: boolean };
function toks(words: Timed[], lang: string, spaced: boolean): Tok[] {
  const out: Tok[] = [];
  const seg = new Intl.Segmenter(lang, { granularity: 'word' });
  for (const w of words) {
    const text = String(w.w ?? '').trim();
    if (!text) continue;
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

/** Word segments with their punctuation kept on the word before (a line never starts with 、 or 。) or, for an
 *  opening bracket or quote, on the word after, each saying whether the text had a space before it: a space stays
 *  on the side it was on ("MIT (USA)", "a / b"). */
function glue(parts: string[]): { text: string; space: boolean }[] {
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

/** A note's time: seconds (12.5), m:ss or m:ss.s (0:08.5), or h:mm:ss. */
function noteTime(t: string): number | undefined {
  const m = /^(\d+):(\d{2}(?:\.\d+)?)$/.exec(t);
  return m && +m[2] < 60 ? +m[1] * 60 + +m[2] : parseClock(t);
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

/** The audio files video.json plays (its one file, or its list of segments), each with where it plays: "at" in the
 *  video, from "from" in the file, for "dur" (one file: from 0, to its end). */
type Played = { file: string; name: string; at: number; from: number; dur: number };
function playedAudio(vdir: string): { segments: boolean; files: Played[] } {
  let vj: any;
  try { vj = JSON.parse(readText(path.join(vdir, 'video.json'))); } catch { return { segments: false, files: [] }; }
  const list = typeof vj?.audio === 'string' ? [{ file: vj.audio, at: 0, from: 0 }] : Array.isArray(vj?.audio) ? vj.audio : [];
  return { segments: Array.isArray(vj?.audio), files: list.filter((s: any) => s && typeof s.file === 'string' && s.file)
    .map((s: any) => ({ file: path.resolve(vdir, s.file), name: s.file, at: Math.max(0, +s.at || 0), from: Math.max(0, +s.from || 0), dur: +s.dur > 0 ? +s.dur : Infinity })) };
}

/** A file's sha256, read in pieces (an hour's mix is some 700 MB), '' when it can't be read; once a run. */
const hashes = new Map<string, string>();
function sha256Of(file: string): string {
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

/** A stretch of the words' own time the video plays: a word at t, lo <= t < hi, is heard at t + off in the video. */
type Piece = { lo: number; hi: number; off: number };
const AS_THEY_ARE: Piece[] = [{ lo: 0, hi: Infinity, off: 0 }];
/** Words on the video's clock: each piece's, in video time; a word partly inside a piece cut to it, one in none left
 *  out, one in two (a stretch the video plays twice) there twice, in order. */
function mapWords<T extends { start: number; end: number }>(ws: T[], pieces: Piece[]): T[] {
  const out: T[] = [];
  for (const p of pieces) for (const w of ws) {
    if (w.end > p.lo && w.start < p.hi) out.push({ ...w, start: Math.max(w.start, p.lo) + p.off, end: Math.min(w.end, p.hi) + p.off });
  }
  return pieces.length > 1 ? out.sort((a, b) => a.start - b.start) : out;
}

/** Where data/words.json's words are heard in the video. Their times are where they are in the file they were timed
 *  on. (i) In the video's mix, audio/mix.wav, when the video plays it, its record (audio/mix.wav.request.json) was
 *  made from these words (the sha256 of data/words.json it keeps, under "data" or "inputs" by its path from the
 *  project, is the file's now: words retimed since, on the finished mix say, aren't the ones it placed) and the
 *  mix.wav played is the one it made (its outputs["mix.wav"], as mix.py checks it, is that file's sha256: a mix
 *  replaced at the same path has its own timing): a word at t is at t + the record's shift in the mix, heard where
 *  the mix plays the voice block they were timed to (its start, 0 s at the earliest, to its end). (ii) Else on the
 *  file they were timed on (words.json's audio or source.audio, by name, or its audioSha256), when the video plays
 *  that: at their own times there. (iii) Else at their own times, and a note says which of those isn't so. Then
 *  onto the video's clock: one file plays from 0; each segment of a list that plays that file (mix.wav, or the
 *  words' own) maps the part it holds to its time (at + t - from, from <= t < from + dur), so a trimmed segment
 *  leaves words out, and a repeated one has them twice; segments of other files, music, are left aside. (shorts.ts
 *  snap and youtube.ts check read the words by the same rule.) */
function wordsTiming(vdir: string, wordsFile: string, doc: WordsDoc): { pieces: Piece[]; how: string; note?: string } {
  const played = playedAudio(vdir);
  const plays = played.files.length ? [...new Set(played.files.map((s) => s.name))].join(', ') : 'no audio';
  const n3 = (x: number) => `${+x.toFixed(3)}`, signed = (x: number) => `${x > 0 ? '+' : ''}${n3(x)}`;
  const asThey = 'the words are taken at their own times, as they are';
  // the mix's record: the shift, and the stretch of the mix playing the voice block the words were timed to
  const recFile = path.join(vdir, 'audio', 'mix.wav.request.json');
  let rec: any;
  if (existsSync(recFile)) try { rec = JSON.parse(readText(recFile)); } catch {}
  if (!rec || typeof rec !== 'object') rec = undefined;
  const res = rec?.resolved ?? {};
  const td = res.timing_data?.['words.json'] ?? {};
  const m = /^voice(?:\[(\d+)\])?$/.exec(String(td.layer ?? ''));
  const row = m && Array.isArray(res.voice) ? res.voice[+(m[1] ?? 0)] : undefined;
  const ok = !!row && typeof row.end === 'number';
  const shift = +(td.shift_s ?? 0) || 0, bf = ok ? Math.max(0, +row.at || 0) : 0, bt = ok ? +row.end : Infinity;
  const what = `audio/mix.wav.request.json places the voice data/words.json was timed on ${signed(shift)} s${ok ? ` (heard from ${n3(bf)} to ${n3(bt)} s)` : ''}`;
  // (a record that leaves the words where they are: nothing to say when the video plays the words' own file)
  const placesNothing = Math.abs(shift) < 0.0005 && !bf && bt === Infinity;
  // (i) the mix
  const mix = path.join(vdir, 'audio', 'mix.wav');
  const mixSegs = played.files.filter((s) => sameFile(s.file, mix));
  const whys: string[] = [];
  let again = '';
  if (rec) {
    if (!mixSegs.length) whys.push(`video.json plays ${plays}, not audio/mix.wav`);
    else {
      const want = fold(wordsFile);
      const entries = [rec.data, rec.inputs].flatMap((o) => o && typeof o === 'object' ? Object.entries(o) : []);
      const recorded = entries.find(([k]) => fold(path.resolve(ROOT, k)) === want)?.[1];
      const sha = sha256Of(wordsFile), made = typeof rec.outputs?.['mix.wav'] === 'string' ? rec.outputs['mix.wav'].toLowerCase() : '';
      if (typeof recorded !== 'string' || !sha || recorded.toLowerCase() !== sha) {
        whys.push(typeof recorded === 'string' ? 'it was made from another data/words.json than this one (the words changed since: retimed on the finished mix, say)'
          : 'it doesn\'t say which data/words.json it was made from');
        again = ' (if they are still the voice file\'s own, mix again: soundtrack\'s mix.py)';
      }
      if (!made || !existsSync(mix) || made !== sha256Of(mix)) {
        whys.push(!made ? 'it doesn\'t say which audio/mix.wav it made (no outputs["mix.wav"])'
          : !existsSync(mix) ? 'audio/mix.wav, which video.json plays, isn\'t there'
          : 'audio/mix.wav isn\'t the file it made (its sha256 isn\'t the record\'s outputs["mix.wav"]: replaced since), so where it has the voice can\'t be told');
        again ||= ' (mix again, soundtrack\'s mix.py, for a record of the mix the video plays)';
      }
      if (!whys.length) {
        const pieces = mixSegs.map((s) => {
          const a = Math.max(s.from, bf), b = Math.min(s.from + s.dur, bt);
          return { lo: a - shift, hi: b - shift, off: shift + s.at - s.from };
        }).filter((p) => p.hi > p.lo);
        const how = [Math.abs(shift) >= 0.0005 ? `${shift > 0 ? '+' : ''}${shift.toFixed(3)} s, where the video's mix places them` : '',
          played.segments ? 'heard where video.json\'s segments play audio/mix.wav' : ''].filter(Boolean);
        return { pieces, how: how.length ? ` (${how.join('; ')})` : '' };
      }
    }
  }
  // (ii) the file the words were timed on, played by the video
  const base = (s: string) => { const b = path.basename(s.replace(/\\/g, '/')); return CASELESS ? b.toLowerCase() : b; };
  const named = [doc.audio, doc.source?.audio].filter((s): s is string => typeof s === 'string' && !!s);
  const names = named.map(base);
  const wsha = typeof doc.audioSha256 === 'string' ? doc.audioSha256.toLowerCase() : '';
  // (a file of a gigabyte or more isn't hashed here: found by its name only)
  const hashOk = (f: string) => { try { return statSync(f).size < 2 ** 30; } catch { return false; } };
  const found = played.files.find((s) => names.includes(base(s.name))) ?? (wsha ? played.files.find((s) => hashOk(s.file) && sha256Of(s.file) === wsha) : undefined);
  const why = whys.join(', and ');
  if (found) {
    const own = played.files.filter((s) => sameFile(s.file, found.file));
    const pieces = own.map((s) => ({ lo: s.from, hi: s.from + s.dur, off: s.at - s.from })).filter((p) => p.hi > p.lo);
    const where = played.segments ? `, heard where video.json's segments play it` : '';
    return { pieces, how: played.segments ? ` (on ${found.name}, the file they were timed on${where})` : '',
      note: rec && !placesNothing ? `${what}, but ${why}: ${asThey}, on ${found.name}, the file they were timed on${where}` : undefined };
  }
  // (iii) their own times, and why
  const ownFile = named[0] ?? (wsha ? `the file whose sha256 is ${wsha.slice(0, 12)}...` : '');
  const note = rec ? `${what}, but ${why}: ${asThey}${again}`
    : ownFile ? `data/words.json was timed on ${ownFile}, which video.json doesn't play (it plays ${plays}), and no mix record (audio/mix.wav.request.json) places it: ${asThey}`
    : played.segments ? `nothing says which file data/words.json was timed on (no audio or audioSha256 in it, and no mix record, audio/mix.wav.request.json), so where video.json's segments play its words can't be told: ${asThey}`
    : undefined;
  return { pieces: AS_THEY_ARE, how: '', note };
}

function paragraphsOf(file: string): string[] {
  return readText(file).split(/\n\s*\n/).map((p) => p.split(/\s+/).filter(Boolean).join(' ')).filter(Boolean);
}

// (the scripts written with no space between words: a run of them is split into its words before it is spread)
const UNSPACED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;
/** A translated paragraph's words, each saying whether the text had a space before it: split at its spaces, and, in a
 *  language written without them (Japanese, Chinese, Thai, Khmer, Lao, Burmese), each run in such a script split
 *  into its words too (the language's word breaks, Intl.Segmenter), its punctuation kept on the word before. Split at
 *  spaces alone, a Chinese sentence was one word, and spread over its original's speech it went whole to the longer
 *  stretch of it; so were Khmer, Lao and Burmese, while their rule said they were spaced. */
function translatedWords(p: string, code: string, spaced: boolean): Timed[] {
  const seg = new Intl.Segmenter(code, { granularity: 'word' });
  return p.split(/\s+/).filter(Boolean).flatMap((chunk) => {
    if (spaced || !UNSPACED.test(chunk)) return [{ w: chunk, start: 0, end: 0, space: true }];
    return glue([...seg.segment(chunk)].map((s) => s.segment)).map((g, k) => ({ w: g.text, start: 0, end: 0, space: k === 0 || g.space }));
  });
}
/** Words as the text has them: a space only where it had one. */
const joinTimed = (ws: Timed[]) => ws.reduce((s, w, k) => s + (k && w.space !== false ? ' ' : '') + w.w, '');

/** A translated sentence's words timed over its original's speech, shared by length (a word's characters, and its
 *  space): the original words' own times, with a pause under a second between two of them counted in (each word
 *  runs up to the next, as in speech), and a longer one left out, so no translated word is shown over a silence. A
 *  word whose share would cross such a pause stays on the side holding most of it. */
function spreadOver(tw: Timed[], ows: { start: number; end: number }[], lang: string) {
  const runs: [number, number][] = [];
  for (const w of ows) {
    const last = runs[runs.length - 1];
    if (last && w.start - last[1] < SUB_PAUSE) last[1] = Math.max(last[1], w.end);
    else runs.push([w.start, Math.max(w.start, w.end)]);
  }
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

function sentencesOf<T extends { w: string }>(ws: T[]): T[][] {
  const out: T[][] = []; let cur: T[] = [];
  for (const w of ws) { cur.push(w); if (SENT_END.test(w.w) && !NOT_END.test(w.w)) { out.push(cur); cur = []; } }
  if (cur.length) out.push(cur);
  return out;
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
  // (a subtitle file, never another: a run that removes its file when nothing is heard would remove that too)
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
  if (windowed && wholeVideoFile(path.resolve(ROOT, opt('out')!))) fail(`--out ${opt('out')}: that is where a whole video's subtitles go (a subtitles.<code>.srt in languages/<code>/, youtube/ or youtube/<code>/), and --from/--to make a stretch's, which would replace them. ${stretchOwn}`);
  const lang = code.split('-')[0].toLowerCase();
  const rule = subRule(code);
  let fps = 30;
  if (video) try { fps = +JSON.parse(readText(path.join(vdir, 'video.json'))).fps || 30; } catch {}
  if (opt('fps')) { fps = +opt('fps')!; if (!(fps > 0 && fps <= 240)) fail(`--fps ${opt('fps')}: frames a second`); }
  const gap = 2 / fps;
  const rel = (p: string) => path.relative(ROOT, p).replace(/\\/g, '/');
  const wordsFile = wordsArg ? path.resolve(ROOT, wordsArg) : path.join(vdir, 'data', 'words.json');
  if (!existsSync(wordsFile)) fail(wordsArg ? `--words ${wordsArg}: no such file` : `videos/${video}/data/words.json doesn't exist: subtitles are timed on the narration's words (eleven.py tts or align.py writes them; align.py transcribe for speech with no script)`);
  // (nor, for a stretch, a whole video's subtitles by another name: a hard link to one, written, would be it)
  if (windowed) {
    const target = path.resolve(ROOT, opt('out')!);
    const bases = [ROOT, path.dirname(wordsFile), path.dirname(path.dirname(wordsFile))];
    try { for (const e of readdirSync(path.join(ROOT, 'videos'), { withFileTypes: true })) if (e.isDirectory()) bases.push(path.join(ROOT, 'videos', e.name)); } catch {}
    const twin = wholeVideoFiles(bases).find((f) => sameFile(f, target));
    if (twin) fail(`--out ${opt('out')}: that is ${rel(twin)}${fold(twin) === fold(target) ? '' : ', the same file by another name (a hard link)'}, a whole video's subtitles, and --from/--to make a stretch's, which would replace them. ${stretchOwn}`);
  }
  const orig: WordsDoc = readJson(wordsFile);
  // (a words file outside a project is in its media's time already: no mix record or segment moves it)
  const timing = video ? wordsTiming(vdir, wordsFile, orig) : { pieces: AS_THEY_ARE, how: '', note: undefined };
  const wordsLabel = video ? `videos/${video}/data/words.json` : rel(wordsFile);
  // (in their own time, as spoken; put on the video's clock where it plays them (timing.pieces) once split into
  // words, after a translation's sentences are matched to these: words it doesn't play, before 0 s, outside the
  // narration's block or a segment, aren't in the video, and are left out)
  const full = (orig.lines ?? []).map((l) => (l.words ?? []).filter((w) => typeof w.start === 'number').map((w) => ({ w: String(w.w), start: w.start, end: w.end })));
  let pieces = timing.pieces; // (where the words are heard: the video's mix or their own file, or a dub's whole track)
  const len = video ? videoLength(video) : opt('duration') ? videoLengthGiven() : { seconds: undefined, from: 'unknown' };
  const videoEnd = len.seconds ?? Infinity;
  const end = Math.min(videoEnd, wb); // (where subtitles stop: the video's end, or the stretch's)
  // (a word heard between a and b; a window that ends before it starts, a voice block placed after the video's end,
  // holds no word at all)
  const at = (t: { start: number; end: number }, a: number, b: number) => b > a && t.end > a && t.start < b;
  const { dir: pkg, legacy } = video ? langDir(vdir, code) : { dir: '', legacy: false };
  const narration = video ? path.join(pkg, 'narration.txt') : opt('translation') ? path.resolve(ROOT, opt('translation')!) : '';
  if (narration && opt('translation') && !existsSync(narration)) fail(`--translation ${opt('translation')}: no such file`);
  const placedFile = video ? path.join(vdir, 'dub', code, 'data', 'words-placed.json') : '';
  let words: Timed[] = [];
  let from = '';
  const notes: string[] = timing.note ? [timing.note] : [];
  const cutUnmatched: number[] = []; // (translated paragraphs a stretch cuts and can't show: see below)
  const unplaced: string[] = []; // (translated sentences a stretch holds some of the original of, and none of: below)
  const translated = !!narration && existsSync(narration);
  if (on === 'dub' && !translated) fail(`--on dub: there is no ${video ? rel(path.join(pkg, 'narration.txt')) : 'translation'}, so no dub of it (the video's own language follows its own voice)`);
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
  if (!translated) {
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
    if (placedFile && existsSync(placedFile)) {
      const doc: WordsDoc = readJson(placedFile);
      const recorded = Array.isArray(doc.source?.paragraphs);
      const said: string[] = recorded ? doc.source.paragraphs.map((p: unknown) => String(p).split(/\s+/).filter(Boolean).join(' '))
        : (doc.lines ?? []).map((l) => (l.words ?? []).map((w) => w.w).join(' '));
      const same = (s: string, p: string) => recorded ? s === p : s.replace(/\s+/g, '') === p.replace(/\s+/g, '');
      if (said.length === paras.length && said.every((s, i) => same(s, paras[i]))) dubbed = doc;
      else if (on === 'dub') fail(`--on dub: the dub in videos/${video}/dub/${code}/ was placed from another text than narration.txt (place it again: dub.py place)`);
      else if (on !== 'original') notes.push(`the dub in videos/${video}/dub/${code}/ was placed from another text than narration.txt: timed on the original instead (place the dub again to time them on its voice)`);
    } else if (on === 'dub') fail(`--on dub: no dub placed for ${code} yet (videos/${video}/dub/${code}/data/words-placed.json; soundtrack's dub.py place)`);
    // (the whole video's subtitles.<code>.srt follows the voice it is uploaded with: the dub once placed. The other
    // voice's subtitles are another file)
    const auto = dubbed ? 'dub' : 'original';
    if (on && on !== auto && !windowed && !opt('out')) fail(`--on ${on}: ${rel(path.join(pkg, `subtitles.${code}.srt`))} follows the ${auto === 'dub' ? 'dubbed voice' : 'original voice'}; the other voice's subtitles need --out <file>`);
    // (nor --out naming that file, in either of the language's places: the other voice's would replace it)
    if (on && on !== auto && video && opt('out')) {
      const target = path.resolve(ROOT, opt('out')!);
      const whole = [pkg, path.join(vdir, 'languages', code), path.join(vdir, 'youtube', code)].map((d) => path.join(d, `subtitles.${code}.srt`)).find((f) => sameFile(f, target));
      if (whole) fail(`--on ${on} --out ${opt('out')}: that would replace ${rel(whole)}, the whole video's ${code} subtitles, which follow the ${auto === 'dub' ? `dubbed voice (the dub placed from ${rel(narration)})` : 'original voice'}. The ${on === 'original' ? 'original' : 'dubbed'} voice's go to a file of their own`);
    }
    const placed = (on ?? auto) === 'dub' ? dubbed : undefined;
    if (placed) {
      words = (placed.lines ?? []).flatMap((l) => (l.words ?? []).map((w) => ({ w: String(w.w), start: w.start, end: w.end })));
      pieces = AS_THEY_ARE; // (placed in video time)
      from = `${rel(narration)}, timed on its dubbed voice (videos/${video}/dub/${code}/data/words-placed.json)`;
    } else {
      // each translated sentence shown while its original sentence is spoken (the paragraph's, when they don't match)
      let whole = 0, trimmedOut = 0;
      paras.forEach((p, i) => {
        const tw = translatedWords(p, code, rule.spaced);
        const os = sentencesOf(full[i]), ts = sentencesOf(tw);
        const pairs: [typeof tw, typeof full[number], boolean][] = [];
        if (os.length && os.length === ts.length) ts.forEach((s, k) => pairs.push([s, os[k], true]));
        else if (full[i].length) pairs.push([tw, full[i], false]);
        for (const [s, ows, matched] of pairs) {
          spreadOver(s, ows, lang);
          // (both on the video's clock, where it plays them: a sentence none of whose words the video plays isn't
          // shown, though its span may reach into what it plays, through a pause; one it cuts in part, where it plays)
          const heardO = mapWords(ows, pieces), heardT = mapWords(s, pieces);
          if (!heardO.some((w) => at(w, 0, videoEnd))) { trimmedOut++; continue; }
          if (windowed) {
            const lo = wa, hi = Math.min(videoEnd, wb);
            // (in a stretch, only where its original is heard inside it: not over a pause the stretch holds)
            if (!heardO.some((w) => at(w, lo, hi))) continue;
            // (a paragraph timed as a whole, which the stretch cuts: which of its words fall inside can't be told)
            if (!matched && heardO.some((w) => at(w, 0, videoEnd) && !at(w, wa, wb))) { cutUnmatched.push(i + 1); continue; }
            // (its original heard inside, but none of its translated words: spread by length, they fall outside, so
            // which of them are heard there can't be told. Named, never dropped without a word)
            if (!heardT.some((w) => at(w, lo, hi))) { unplaced.push(`"${joinTimed(s)}" (paragraph ${i + 1})`); continue; }
          }
          if (!matched) whole++;
          words.push(...s);
        }
      });
      if (trimmedOut) notes.push(`${trimmedOut} translated sentence(s) left out: the video doesn't play their original (its mix, its segments or its end cut the narration there)`);
      from = `${rel(narration)}, each sentence shown while its original is spoken (${wordsLabel})`;
      if (whole) notes.push(`${whole} paragraph(s) whose sentences don't match the original's one for one: each spread over its original line's speech by length (never over a pause of a second or more), so a word may show a little before or after its moment; a sentence for each of the original's times them exactly`);
      if (cutUnmatched.length) notes.push(`paragraph ${cutUnmatched.join(', ')} of ${rel(narration)} left out: the stretch cuts ${cutUnmatched.length > 1 ? 'them' : 'it'}, and ${cutUnmatched.length > 1 ? 'their' : 'its'} sentences don't match the original's one for one, so which of ${cutUnmatched.length > 1 ? 'their' : 'its'} words are heard between ${wa.toFixed(2)} s and ${Number.isFinite(wb) ? `${wb.toFixed(2)} s` : 'the end'} can't be told. Split ${cutUnmatched.length > 1 ? 'each' : 'it'} into the original's sentences, one for one, and run this again`);
      if (unplaced.length) notes.push(`${unplaced.join(', ')} of ${rel(narration)} left out: the stretch holds part of ${unplaced.length > 1 ? 'their originals\'' : 'its original\'s'} speech, but none of ${unplaced.length > 1 ? 'their' : 'its'} translated words, spread over that speech by length, fall between ${wa.toFixed(2)} s and ${Number.isFinite(wb) ? `${wb.toFixed(2)} s` : 'the end'}, so which of them are heard there can't be told. Move an edge to hold more of ${unplaced.length > 1 ? 'each' : 'it'}, or leave ${unplaced.length > 1 ? 'them' : 'it'} out`);
    }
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
    // (the first word ending after --from, the last starting before --to: none at all when the stretch is over
    // before the narration starts, or starts after it ends)
    const first = spoken.findIndex((t) => t.end > wa), back = [...spoken].reverse().findIndex((t) => t.start < wb);
    const last = back < 0 ? -1 : spoken.length - 1 - back;
    const s2 = (t: number) => `${t.toFixed(2)} s`;
    if (first >= 0 && first <= last) {
      const f = spoken[first];
      if (f.start < wa) notes.push(`--from ${s2(wa)} cuts the word "${f.text}" (${s2(f.start)} to ${s2(f.end)})`);
      if (first > 0 && !spoken[first - 1].sent) {
        let k = first - 1;
        while (k > 0 && !spoken[k - 1].sent) k--;
        notes.push(`--from ${s2(wa)} starts inside a sentence: it starts at ${s2(spoken[k].start)} ("${joinWords(spoken.slice(k, Math.min(k + 5, first + 1)), rule.spaced)}...")`);
      }
      const l = spoken[last];
      if (l.end > wb) notes.push(`--to ${s2(wb)} cuts the word "${l.text}" (${s2(l.start)} to ${s2(l.end)})`);
      if (!l.sent && last < spoken.length - 1) {
        let k = last;
        while (k < spoken.length - 1 && !spoken[k].sent) k++;
        notes.push(`--to ${s2(wb)} ends inside a sentence: it ends at ${s2(spoken[k].end)} ("...${joinWords(spoken.slice(Math.max(last, k - 4), k + 1), rule.spaced)}")`);
      }
    } else if (!cutUnmatched.length && !unplaced.length) notes.push(`nothing of the narration is heard between ${s2(wa)} and ${s2(wb)}`);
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
  let notesFile = video ? path.join(pkg, 'notes.tsv') : opt('notes') ? path.resolve(ROOT, opt('notes')!) : '';
  if (video && opt('notes')) notesFile = path.resolve(ROOT, opt('notes')!);
  if (video && !opt('notes') && !translated && !existsSync(notesFile) && existsSync(path.join(vdir, 'youtube', `notes.${code}.tsv`))) notesFile = path.join(vdir, 'youtube', `notes.${code}.tsv`);
  // (notes left in the older youtube/<code>/ while languages/<code>/ has none: read there, and said, when they were
  // written for the text used: the same translation there, or, for the video's own language, no translation there.
  // Notes for another translation stay out, and that is said too)
  const olderDir = video ? path.join(vdir, 'youtube', code) : '';
  const olderNotes = video ? path.join(olderDir, 'notes.tsv') : '', olderText = video ? path.join(olderDir, 'narration.txt') : '';
  if (video && !opt('notes') && !legacy && !existsSync(notesFile) && existsSync(olderNotes)) {
    const sameText = translated && existsSync(olderText) && paragraphsOf(olderText).join('\n') === paragraphsOf(narration).join('\n');
    if (sameText || (!translated && !existsSync(olderText))) {
      notesFile = olderNotes;
      notes.push(`${rel(pkg)}/ has no notes.tsv: read the older ${rel(olderNotes)} (move it to ${rel(pkg)}/, so the language's notes are in one place)`);
    } else notes.push(`${rel(olderNotes)} not read: ${existsSync(olderText) ? `it was written for another translation (${rel(olderText)} isn't the text of ${rel(narration)})` : `nothing in ${rel(olderDir)}/ says which translation it was written for (it has no narration.txt)`}; move it to ${rel(pkg)}/ if its notes still apply`);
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
      const lines = breakLines(toks(text.split(/\s+/).map((w) => ({ w, start: s, end: e })), lang, rule.spaced), lang, rule) ?? [text];
      if (s >= end || Math.min(e, end) - s < 1) { notes.push(`note at ${clock(a)} dropped: under a second free of narration before the ${windowed ? 'stretch\'s' : 'video\'s'} end`); continue; }
      cues.push({ start: s, end: Math.min(e, end), lines, toks: [], note: true });
      cues.sort((x, y) => x.start - y.start);
      placedNotes++;
    }
    cues.sort((x, y) => x.start - y.start);
  }
  let out = opt('out') ? path.resolve(ROOT, opt('out')!) : path.join(pkg, `subtitles.${code}.srt`);
  // the video's own language, with youtube/subtitles.<code>.srt there (youtube.ts srt writes them there, and any
  // project from before 0.24.0 kept them there) and none in languages/<code>/: that file is rewritten where it is, so
  // what its uploads pick up never goes stale. youtube.ts srt, the older command, keeps it there (--own-in-youtube)
  // even when it isn't there yet, or a run before removed it
  const olderOwn = video ? path.join(vdir, 'youtube', `subtitles.${code}.srt`) : '';
  const olderHad = !!video && existsSync(olderOwn);
  const inPlace = !!video && !opt('out') && !translated && !existsSync(out) && (olderHad || opts.has('own-in-youtube'));
  if (inPlace) out = olderOwn;
  // (true of a new project and an old one alike: nothing here says how old the file is)
  const sayOlder = () => {
    if (inPlace && olderHad) console.log(`  (${rel(olderOwn)} holds the video's own subtitles while ${rel(pkg)}/ has none, so it is ${cues.length ? 'rewritten' : 'removed'} there, in place, and what its uploads use stays current; to keep them in ${rel(pkg)}/ instead, move the file there)`);
    else if (inPlace && cues.length) console.log(`  (youtube.ts srt writes the video's own subtitles where it always has, ${rel(olderOwn)}, while ${rel(pkg)}/ has none; subtitles.ts, run directly, rewrites that file in place while it is there)`);
    else if (video && !translated && !opt('out') && existsSync(olderOwn)) console.log(`  note: ${rel(olderOwn)} is an older copy: the video's own subtitles are written to ${rel(out)} once that is there; delete the other, so only ${rel(out)} is uploaded`);
  };
  // never a file this run reads (its words, its translation, its notes, the dub's placed words, the mix's record...),
  // by its path or as the same file by another name: written over, or removed when nothing is heard, it would be lost
  const reads: [string, string][] = [[wordsFile, 'the timed words'], [narration, 'the translation'], [notesFile, 'the notes'],
    ...(video ? [[path.join(vdir, 'video.json'), 'video.json'], [placedFile, 'the dub\'s placed words'], [path.join(vdir, 'audio', 'mix.wav.request.json'), 'the mix\'s record'],
      [path.join(vdir, 'data', 'audio.json'), 'data/audio.json'], [path.join(vdir, 'dub', 'job.json'), 'the dub\'s job'], [path.join(ROOT, 'out', video, `${video}.mp4`), 'the final render'],
      [path.join(vdir, 'youtube', `notes.${code}.tsv`), 'the older notes'], [olderNotes, 'the older notes'], [olderText, 'the older translation'],
      ...playedAudio(vdir).files.map((s) => [s.file, 'the audio video.json plays'] as [string, string])] as [string, string][] : [])];
  const clash = reads.find(([f]) => f && sameFile(f, out));
  if (clash) fail(`${opt('out') ? `--out ${opt('out')}` : rel(out)}: that is ${clash[1]} (${rel(clash[0])}${fold(clash[0]) === fold(out) ? '' : ', the same file by another name'}), which this run reads; ${opt('out') ? 'subtitles go to a file of their own' : 'pass --out <file.srt> for the subtitles'}`);
  if (!cues.length) {
    // nothing heard and no note: no file to upload (an empty one is no subtitles at all), and none left from before
    const had = existsSync(out);
    if (had) rmSync(out);
    console.log(windowed ? `No subtitles between ${wa.toFixed(2)} s and ${Number.isFinite(wb) ? `${wb.toFixed(2)} s` : 'the end'}: ${cutUnmatched.length || unplaced.length ? 'what is heard there can\'t be shown (the note below says why)' : 'none of the narration is heard there'}, and there is no note there${had ? ` (${rel(out)}, from before, removed)` : ''}.`
      : `No subtitles: none of the narration is heard in the video (no word of it before the video's end), and there is no note, so there is no ${rel(out)} to upload${had ? ' (the one from before was removed)' : ''}.`);
    for (const n of notes) console.log(`  note: ${n}`);
    sayOlder();
    return;
  }
  // in the stretch's own time: 0 s at --from, as its cut plays
  const vtt = /\.vtt$/i.test(out);
  const stamp = (t: number) => vtt ? stampSrt(t).replace(',', '.') : stampSrt(t);
  // (WebVTT reads < as a tag's start and & as an entity's: the text's own are written as entities)
  const text = (l: string) => vtt ? l.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') : l;
  const body = (vtt ? 'WEBVTT\n\n' : '') + cues.map((c, i) => `${i + 1}\n${stamp(c.start - wa)} --> ${stamp(c.end - wa)}\n${c.lines.map(text).join('\n')}\n`).join('\n');
  mkdirSync(path.dirname(out), { recursive: true });
  writeNew(out, body);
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
  if (video && !legacy && translated && existsSync(older)) {
    const same = paragraphsOf(older).join('\n') === paragraphsOf(narration).join('\n');
    console.log(`  note: videos/${video}/youtube/${code}/narration.txt is an older copy (${same ? 'the same text' : 'a different text'}); ${rel(narration)} is the one used`);
  }
  // the video's own language, in a project that kept its subtitles in youtube/ before: rewritten there while it is
  // the only one, an older copy to delete once languages/<code>/ has its own
  sayOlder();
}

if (import.meta.main) main();
