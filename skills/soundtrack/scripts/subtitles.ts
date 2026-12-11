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
// --out <file.vtt> writes WebVTT in place of SubRip. --own: the narration is in --lang (it is refused when its words
// read as another language and there is no translation, so a missing translation never ships as subtitles).
//
// --on: which voice the cues follow. original: each translated sentence while its original is spoken (subtitles
// over the original voice); dub: the language's dubbed voice (dub.py place). Default: the dub when one was placed
// from this narration.txt, else the original; the other voice's file needs --out. A stretch of a translation
// says which (--on), since a short can play either.
//
// Lines of the language's length (Netflix's guides: 42 characters, Japanese 13, Korean and Chinese 16; --line
// sets another), two a subtitle, at a sentence's end or a clause's, on screen 5/6 s to 7 s. --vertical: lines for
// captions burned into a 9:16 frame (shorts.ts captions: about 64 px type in a box 660 px wide), 18 characters,
// Japanese, Chinese and Korean 10.
//
// A language's folder is videos/<video>/languages/<code>/ (a project from before 0.24.0 has its translations in
// videos/<video>/youtube/<code>/: one there with a narration.txt and none in languages/ is read and written where
// it is). With no narration.txt there, the subtitles come from the video's own narration (data/words.json); with
// one (a translation, one paragraph per narration line), from it: timed on the language's dubbed voice when
// dub.py placed it from that text, else each translated sentence while its original sentence is spoken. Timed
// notes for words the picture shows (the folder's notes.tsv: time, seconds, text) fill gaps in the narration.
// Written to the folder's subtitles.<code>.srt; reports the reading speed.
//
// --from/--to: only what is heard in that stretch of the video, timed from its start (0 s at --from), as a cut of
// it plays (render.ts video --from --to); needs --out, so it never replaces the whole video's file. It says when
// an edge cuts a word or a sentence, and where that sentence starts or ends.
//
// The video's length (where subtitles stop): --duration, else its final render (out/<video>/<video>.mp4), else as
// the engine resolves it (video.json's duration, its audio segments, data/audio.json, its one audio file).

import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const argv = process.argv.slice(2);
const VALUED = new Set(['video', 'words', 'translation', 'notes', 'lang', 'line', 'on', 'from', 'to', 'out', 'duration', 'fps', 'root']);
const FLAGS = new Set(['vertical', 'own']);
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
const SUB_RULES: Record<string, SubRule> = {
  en: { line: 42, cps: 20, spaced: true }, ar: { line: 42, cps: 20, spaced: true },
  hi: { line: 42, cps: 22, spaced: true }, bn: { line: 42, cps: 22, spaced: true },
  ja: { line: 13, cps: 4, spaced: false }, ko: { line: 16, cps: 12, spaced: true }, zh: { line: 16, cps: 9, spaced: false },
};
const SUB_DEFAULT: SubRule = { line: 42, cps: 17, spaced: true };
// Captions burned into a 9:16 frame (--vertical): shorts.ts captions sets 64 px type in a box 660 px wide on
// 1080x1920 (x 120 to 780: what every short-form app leaves clear at caption height, TikTok's buttons from x 780),
// about 10 em: some 18 Latin letters, 10 full-width Japanese, Chinese or Korean characters a line. A line too
// long for the box wraps onto a third line in the burn, which shorts.ts sheet shows.
const VERTICAL_LINE: Record<string, number> = { ja: 10, zh: 10, ko: 10 };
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
const joinWords = (ts: Tok[], spaced: boolean) => spaced ? ts.map((t) => t.text).join(' ')
  : ts.reduce((s, t) => s + (s && t.space && !CJK_END.test(s) && !CJK_START.test(t.text) ? ' ' : '') + t.text, '');

function toks(words: { w: string; start: number; end: number }[], lang: string, spaced: boolean): Tok[] {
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
        clause: last ? clause : CLAUSE_END.test(p.text), space: k === 0 || p.space });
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

type WordsDoc = { lines?: { text?: string; words?: { w: string; start: number; end: number; spoken?: string }[] }[]; source?: any };

function readJson(file: string): any {
  try { return JSON.parse(readText(file)); } catch (e) { fail(`${file}: not readable JSON (${(e as Error).message})`); }
}

/** Where data/words.json's times sit in the video, as the video's mix recorded them: their shift (a voice placed
 *  later), and the stretch where the mix plays the voice block they were timed to (from its start, 0 s at the
 *  earliest, to its end: its "from" and "dur" and the mix's end cut it). Else no shift, and the whole video. */
function wordsTiming(vdir: string): { shift: number; from: number; to: number } {
  const rec = path.join(vdir, 'audio', 'mix.wav.request.json');
  const whole = { shift: 0, from: 0, to: Infinity };
  if (!existsSync(rec)) return whole;
  try {
    const res = JSON.parse(readText(rec))?.resolved ?? {};
    const td = res.timing_data?.['words.json'] ?? {};
    const m = /^voice(?:\[(\d+)\])?$/.exec(String(td.layer ?? ''));
    const row = m ? res.voice?.[+(m[1] ?? 0)] : undefined;
    const ok = row && typeof row.end === 'number';
    return { shift: +(td.shift_s ?? 0) || 0, from: ok ? Math.max(0, +row.at || 0) : 0, to: ok ? row.end : Infinity };
  } catch { return whole; }
}

function paragraphsOf(file: string): string[] {
  return readText(file).split(/\n\s*\n/).map((p) => p.split(/\s+/).filter(Boolean).join(' ')).filter(Boolean);
}

function sentencesOf<T extends { w: string }>(ws: T[]): T[][] {
  const out: T[][] = []; let cur: T[] = [];
  for (const w of ws) { cur.push(w); if (SENT_END.test(w.w) && !NOT_END.test(w.w)) { out.push(cur); cur = []; } }
  if (cur.length) out.push(cur);
  return out;
}

// (a script per language, and a few of the commonest words of the languages written in Latin letters)
const SCRIPT_OF: Record<string, RegExp> = {
  ja: /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u, zh: /\p{Script=Han}/u, ko: /\p{Script=Hangul}/u,
  ar: /\p{Script=Arabic}/u, fa: /\p{Script=Arabic}/u, ur: /\p{Script=Arabic}/u, he: /\p{Script=Hebrew}/u,
  hi: /\p{Script=Devanagari}/u, mr: /\p{Script=Devanagari}/u, bn: /\p{Script=Bengali}/u, ru: /\p{Script=Cyrillic}/u,
  uk: /\p{Script=Cyrillic}/u, bg: /\p{Script=Cyrillic}/u, el: /\p{Script=Greek}/u, th: /\p{Script=Thai}/u,
};
const COMMON: Record<string, string[]> = {
  en: ['the', 'and', 'of', 'to', 'is', 'that', 'it', 'you', 'this', 'with'],
  es: ['el', 'la', 'de', 'que', 'y', 'los', 'en', 'es', 'una', 'por'],
  pt: ['o', 'a', 'de', 'que', 'e', 'do', 'da', 'em', 'um', 'não'],
  fr: ['le', 'la', 'de', 'et', 'les', 'des', 'est', 'un', 'une', 'pas'],
  de: ['der', 'die', 'und', 'das', 'ist', 'nicht', 'ein', 'eine', 'zu', 'mit'],
  it: ['il', 'di', 'che', 'e', 'la', 'un', 'una', 'non', 'per', 'è'],
  id: ['yang', 'dan', 'di', 'ini', 'itu', 'dengan', 'untuk', 'tidak', 'ada', 'dari'],
  tr: ['bir', 've', 'bu', 'da', 'de', 'için', 'ile', 'çok', 'ne', 'gibi'],
  vi: ['và', 'là', 'của', 'có', 'những', 'không', 'một', 'các', 'được', 'này'],
};
/** The language the words read as, when that is clear: a script's language family, or the Latin-letter language
 *  whose commonest words make up far more of the text than the one asked for. undefined when it can't tell. */
function readsAs(text: string, want: string): string | undefined {
  const letters = [...text].filter((ch) => /\p{L}/u.test(ch));
  if (letters.length < 20) return undefined;
  const share = (re: RegExp) => letters.filter((ch) => re.test(ch)).length / letters.length;
  const latin = share(/\p{Script=Latin}/u);
  const wantScript = SCRIPT_OF[want];
  if (wantScript && share(wantScript) < 0.2) return latin > 0.5 ? 'a language in Latin letters' : 'another script';
  if (wantScript || latin < 0.5 || !COMMON[want]) return undefined;
  const words = text.toLowerCase().split(/[^\p{L}]+/u).filter(Boolean);
  if (words.length < 12) return undefined;
  const score = (l: string) => words.filter((w) => COMMON[l].includes(w)).length / words.length;
  const best = Object.keys(COMMON).sort((a, b) => score(b) - score(a))[0];
  return best !== want && score(best) > 0.12 && score(best) > 2.5 * score(want) ? best : undefined;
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
  const lang = code.split('-')[0].toLowerCase();
  const rule = subRule(code);
  let fps = 30;
  if (video) try { fps = +JSON.parse(readText(path.join(vdir, 'video.json'))).fps || 30; } catch {}
  if (opt('fps')) { fps = +opt('fps')!; if (!(fps > 0 && fps <= 240)) fail(`--fps ${opt('fps')}: frames a second`); }
  const gap = 2 / fps;
  const rel = (p: string) => path.relative(ROOT, p).replace(/\\/g, '/');
  const wordsFile = wordsArg ? path.resolve(ROOT, wordsArg) : path.join(vdir, 'data', 'words.json');
  if (!existsSync(wordsFile)) fail(wordsArg ? `--words ${wordsArg}: no such file` : `videos/${video}/data/words.json doesn't exist: subtitles are timed on the narration's words (eleven.py tts or align.py writes them; align.py transcribe for speech with no script)`);
  // (a words file outside a project is in its media's time already: no mix record shifts it)
  const { shift, from: plays, to: stops } = video ? wordsTiming(vdir) : { shift: 0, from: 0, to: Infinity };
  const orig: WordsDoc = readJson(wordsFile);
  const wordsLabel = video ? `videos/${video}/data/words.json` : rel(wordsFile);
  // (in video time, as spoken; words the mix doesn't play, before 0 s or outside the narration's block, aren't in
  // the video, and are left out once split into words, after a translation's sentences are matched to these)
  const full = (orig.lines ?? []).map((l) => (l.words ?? []).filter((w) => typeof w.start === 'number').map((w) => ({ w: String(w.w), start: w.start + shift, end: w.end + shift })));
  let heardFrom = plays, heardTo = stops; // (where the words are heard: the narration's block, or a dub's whole track)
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
  let words: { w: string; start: number; end: number }[] = [];
  let from = '';
  const notes: string[] = [];
  const translated = !!narration && existsSync(narration);
  if (on === 'dub' && !translated) fail(`--on dub: there is no ${video ? rel(path.join(pkg, 'narration.txt')) : 'translation'}, so no dub of it (the video's own language follows its own voice)`);
  // (a language with no translation is the video's own: one whose words read as another language is a missing
  // translation, never subtitles in English under a Spanish name)
  if (!translated && !opts.has('own')) {
    const as = readsAs(full.flat().map((w) => w.w).join(' '), lang);
    if (as) fail(`--lang ${code}: there is no ${video ? rel(path.join(pkg, 'narration.txt')) : '--translation'}, and the narration reads as ${as}, not ${code}. A translation comes first (${video ? `dub.py source writes the text to translate; it goes in ${rel(path.join(pkg, 'narration.txt'))}` : 'pass it with --translation'}); if the narration really is in ${code}, add --own`);
  }
  // (a stretch of a translation says which voice it plays over: a short in Spanish over the original voice, or over
  // the Spanish dub)
  if (translated && windowed && !on) fail(`a stretch of a translation needs --on original (captions over the original voice) or --on dub (over the ${code} dub)`);
  if (!translated) {
    words = full.flat();
    from = `${video ? 'the video\'s own narration, ' : ''}${wordsLabel}${shift ? ` (+${shift.toFixed(3)} s, as the mix places it)` : ''}`;
  } else {
    const paras = paragraphsOf(narration);
    if (paras.length !== full.length) fail(`${rel(narration)} has ${paras.length} paragraphs and the narration ${full.length} lines: one paragraph per line, in order`);
    // the dub placed from this text, when there is one (dub.py records the text it placed, since words its mix trims
    // are left out on purpose; an older placement is checked by its words)
    let dubbed: WordsDoc | undefined;
    if (placedFile && existsSync(placedFile)) {
      const doc: WordsDoc = readJson(placedFile);
      const said: string[] = Array.isArray(doc.source?.paragraphs) ? doc.source.paragraphs.map(String)
        : (doc.lines ?? []).map((l) => (l.words ?? []).map((w) => w.w).join(' '));
      if (said.length === paras.length && said.every((s, i) => s.replace(/\s+/g, '') === paras[i].replace(/\s+/g, ''))) dubbed = doc;
      else if (on === 'dub') fail(`--on dub: the dub in videos/${video}/dub/${code}/ was placed from another text than narration.txt (place it again: dub.py place)`);
      else if (on !== 'original') notes.push(`the dub in videos/${video}/dub/${code}/ was placed from another text than narration.txt: timed on the original instead (place the dub again to time them on its voice)`);
    } else if (on === 'dub') fail(`--on dub: no dub placed for ${code} yet (videos/${video}/dub/${code}/data/words-placed.json; soundtrack's dub.py place)`);
    // (the whole video's subtitles.<code>.srt follows the voice it is uploaded with: the dub once placed. The other
    // voice's subtitles are another file)
    const auto = dubbed ? 'dub' : 'original';
    if (on && on !== auto && !windowed && !opt('out')) fail(`--on ${on}: ${rel(path.join(pkg, `subtitles.${code}.srt`))} follows the ${auto === 'dub' ? 'dubbed voice' : 'original voice'}; the other voice's subtitles need --out <file>`);
    const placed = (on ?? auto) === 'dub' ? dubbed : undefined;
    if (placed) {
      words = (placed.lines ?? []).flatMap((l) => (l.words ?? []).map((w) => ({ w: String(w.w), start: w.start, end: w.end })));
      heardFrom = 0; heardTo = Infinity;
      from = `${rel(narration)}, timed on its dubbed voice (videos/${video}/dub/${code}/data/words-placed.json)`;
    } else {
      // each translated sentence shown while its original sentence is spoken (the paragraph's, when they don't match)
      let whole = 0, trimmedOut = 0;
      paras.forEach((p, i) => {
        const tw = p.split(' ').map((w) => ({ w, start: 0, end: 0 }));
        const os = sentencesOf(full[i]), ts = sentencesOf(tw);
        const pairs: [typeof tw, number, number, typeof full[number]][] = [];
        if (os.length && os.length === ts.length) ts.forEach((s, k) => pairs.push([s, os[k][0].start, os[k][os[k].length - 1].end, os[k]]));
        else if (full[i].length) { pairs.push([tw, full[i][0].start, full[i][full[i].length - 1].end, full[i]]); whole++; }
        for (const [s, a, b, ows] of pairs) {
          const n = s.reduce((x, w) => x + graphemes(w.w, lang) + 1, 0);
          let acc = 0;
          // (the sentence's time shared by length, each word up to the next, with no gap between them: wherever the
          // original is heard, so is its translation)
          for (const w of s) { w.start = a + (b - a) * acc / n; acc += graphemes(w.w, lang) + 1; w.end = a + (b - a) * acc / n; }
          // (a sentence none of whose words the video plays isn't shown, though its span may reach into what it
          // plays, through a pause; one it cuts in part, where it plays)
          if (ows.some((w) => at(w, plays, Math.min(stops, videoEnd)))) words.push(...s);
          else trimmedOut++;
        }
      });
      if (trimmedOut) notes.push(`${trimmedOut} translated sentence(s) left out: the video doesn't play their original (its mix or its end cuts the narration there)`);
      from = `${rel(narration)}, each sentence shown while its original is spoken (${wordsLabel})`;
      if (whole) notes.push(`${whole} paragraph(s) whose sentences don't match the original's one for one: shown across the original line`);
    }
  }
  // only what is heard, inside the video (and the stretch): words outside where they play and after the end go into
  // no subtitle. Cut once a timed run with no spaces (a Japanese sentence) is split into its words, so its time isn't
  // squeezed into what is left, and before they are grouped, so none joins a subtitle that starts in time; a word
  // an edge cuts is cut there. (A subtitle doesn't stay past the end either: the reading time a last line would want.)
  const all = toks(words, lang, rule.spaced);
  const lo = Math.max(heardFrom, wa), hi = Math.min(heardTo, end);
  const inside = all.filter((t) => at(t, heardFrom, Math.min(heardTo, wb)));
  const heard = all.filter((t) => at(t, lo, hi)).map((t) => ({ ...t, start: Math.max(lo, t.start), end: Math.min(hi, t.end) }));
  if (heard.length < inside.length && videoEnd < wb) notes.push(`${inside.length - heard.length} word(s) after the video's end (${clock(videoEnd)}, from ${len.from}): left out`);
  // a stretch's edges: a word or a sentence it cuts, and where that sentence starts or ends (to move the edge there)
  if (windowed) {
    const spoken = all.filter((t) => at(t, heardFrom, Math.min(heardTo, videoEnd)));
    const first = spoken.findIndex((t) => t.end > wa), last = spoken.length - 1 - [...spoken].reverse().findIndex((t) => t.start < wb);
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
  let notesFile = video ? path.join(pkg, 'notes.tsv') : opt('notes') ? path.resolve(ROOT, opt('notes')!) : '';
  if (video && opt('notes')) notesFile = path.resolve(ROOT, opt('notes')!);
  if (video && !opt('notes') && !translated && !existsSync(notesFile) && existsSync(path.join(vdir, 'youtube', `notes.${code}.tsv`))) notesFile = path.join(vdir, 'youtube', `notes.${code}.tsv`);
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
  const out = opt('out') ? path.resolve(ROOT, opt('out')!) : path.join(pkg, `subtitles.${code}.srt`);
  if (!cues.length) {
    // nothing heard and no note: no file to upload (an empty one is no subtitles at all), and none left from before
    if (existsSync(out)) rmSync(out);
    console.log(windowed ? `No subtitles: none of the narration is heard between ${wa.toFixed(2)} s and ${wb.toFixed(2)} s, and there is no note there.`
      : `No subtitles: none of the narration is heard in the video (its mix doesn't play it before the video's end), and there is no note, so there is no ${rel(out)} to upload.`);
    for (const n of notes) console.log(`  note: ${n}`);
    return;
  }
  // in the stretch's own time: 0 s at --from, as its cut plays
  const vtt = /\.vtt$/i.test(out);
  const stamp = (t: number) => vtt ? stampSrt(t).replace(',', '.') : stampSrt(t);
  const body = (vtt ? 'WEBVTT\n\n' : '') + cues.map((c, i) => `${i + 1}\n${stamp(c.start - wa)} --> ${stamp(c.end - wa)}\n${c.lines.join('\n')}\n`).join('\n');
  mkdirSync(path.dirname(out), { recursive: true });
  writeFileSync(out, body, 'utf8');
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
  // the video's own language, in a project that kept its subtitles in youtube/ before: that copy is the old one now
  const old = path.join(vdir, 'youtube', `subtitles.${code}.srt`);
  if (video && !translated && !windowed && !opt('out') && existsSync(old)) console.log(`  note: videos/${video}/youtube/subtitles.${code}.srt is an older copy from before subtitles moved to languages/${code}/: delete it, so only this one is uploaded`);
}

if (import.meta.main) main();
