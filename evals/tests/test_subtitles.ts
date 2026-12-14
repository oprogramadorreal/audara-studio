#!/usr/bin/env bun
// Offline tests of soundtrack's scripts/subtitles.ts (subtitles from a narration's timed words, in its language and
// translations, for a whole video or a stretch of it), with youtube-package's check reading what it writes, and the
// layout from before 0.24.0 (a language in youtube/<code>/) read in place. No network, no paid call; check starts a
// local Chrome only for thumbnails (none here). Run: bun evals/tests/test_subtitles.ts
import { chmodSync, copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync, existsSync, linkSync, lstatSync, symlinkSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const REPO = path.resolve(import.meta.dir, '..', '..');
const SUBS = path.join(REPO, 'skills', 'soundtrack', 'scripts', 'subtitles.ts');
const SCRIPT = path.join(REPO, 'skills', 'youtube-package', 'scripts', 'youtube.ts');
const root = mkdtempSync(path.join(os.tmpdir(), 'audara-subs-test-'));
let passed = 0, failed = 0;
let r: { code: number | null; out: string };

function expect(name: string, ok: boolean, detail = '') {
  if (ok) { passed++; console.log(`ok    ${name}`); }
  else { failed++; console.log(`FAIL  ${name}${detail ? `\n      ${detail.split('\n').join('\n      ')}` : ''}`); }
}
/** srt runs soundtrack's subtitles.ts; anything else, youtube.ts (check). */
const pick = (args: string[]) => args[0] === 'srt' ? [SUBS, ...args.slice(1)] : [SCRIPT, ...args];
const sha256 = (f: string) => new Bun.CryptoHasher('sha256').update(readFileSync(f)).digest('hex');
/** A video that plays its mix (video.json's audio: audio/mix.wav, or `audio` given), with the mix's record as mix.py
 *  writes it: made from data/words.json as it is now (its sha256 under "data", by its path from the project), the
 *  mix.wav it made (its sha256 under outputs["mix.wav"]: a stand-in file here), and `resolved` (the words' shift and
 *  the voice rows). Where the mix places the words counts only so. */
function playsMix(vdir: string, resolved: object, words = sha256(path.join(vdir, 'data', 'words.json')), audio: unknown = 'audio/mix.wav') {
  const vj = JSON.parse(readFileSync(path.join(vdir, 'video.json'), 'utf8'));
  writeFileSync(path.join(vdir, 'video.json'), JSON.stringify({ ...vj, audio }));
  mkdirSync(path.join(vdir, 'audio'), { recursive: true });
  writeFileSync(path.join(vdir, 'audio', 'mix.wav'), `a stand-in for ${path.basename(vdir)}'s mix, ${JSON.stringify(resolved)}`);
  writeFileSync(path.join(vdir, 'audio', 'mix.wav.request.json'), JSON.stringify({ data: { [`videos/${path.basename(vdir)}/data/words.json`]: words }, resolved,
    outputs: { 'mix.wav': sha256(path.join(vdir, 'audio', 'mix.wav')), 'music-only.wav': '0'.repeat(64) } }));
}

try {
  // srt: subtitles from the narration's timed words, the video's own and translations' (no dub: each translated
  // sentence shown while its original sentence is spoken)
  const sub = path.join(root, 'subs'), sv = path.join(sub, 'videos', 'v');
  mkdirSync(path.join(sv, 'data'), { recursive: true });
  writeFileSync(path.join(sv, 'video.json'), JSON.stringify({ fps: 30, duration: 20, audio: null }));
  const timed = (text: string, t0: number, dur: number) => text.split(' ').map((w, i, a) => ({ w, start: +(t0 + dur * i / a.length).toFixed(3), end: +(t0 + dur * (i + 0.9) / a.length).toFixed(3) }));
  const S = ['Our journey begins here, a hundred kilometers above the surface of the Earth.', 'This is the edge of space.',
    'The colors come from real satellite photos taken by many satellites over many years.', 'The clouds are real too.'];
  writeFileSync(path.join(sv, 'data', 'words.json'), JSON.stringify({ lines: [
    { text: `${S[0]} ${S[1]}`, words: [...timed(S[0], 1, 4.5), ...timed(S[1], 6, 2)] },
    { text: `${S[2]} ${S[3]}`, words: [...timed(S[2], 9, 5), ...timed(S[3], 15, 1.8)] }] }));
  const tr: Record<string, string> = {
    ja: '私たちの旅はここから始まります、地表から百キロメートル上空です。 ここが宇宙の境目です。\n\n地表の色は長年たくさんの衛星が撮った本物の衛星写真から来ています。 雲も本物です。',
    ko: '우리의 여행은 여기, 지표면에서 백 킬로미터 위에서 시작됩니다. 여기가 우주의 경계입니다.\n\n색은 오랜 세월 많은 위성이 찍은 진짜 위성 사진에서 왔습니다. 구름도 진짜입니다.',
    ar: 'تبدأ رحلتنا من هنا، على ارتفاع مئة كيلومتر فوق سطح الأرض. هذه هي حافة الفضاء.\n\nالألوان مأخوذة من صور حقيقية التقطتها أقمار صناعية كثيرة على مدى سنوات طويلة. والغيوم حقيقية أيضًا.',
    hi: 'हमारी यात्रा यहीं से शुरू होती है, पृथ्वी की सतह से सौ किलोमीटर ऊपर। यह अंतरिक्ष का किनारा है।\n\nरंग कई सालों में कई उपग्रहों की ली गई असली सैटेलाइट तस्वीरों से आते हैं। बादल भी असली हैं।',
  };
  tr['zh-Hans'] = '我们的旅程用 Claude Code 和 C++ Builder 从这里开始，在 ＮＨＫ ＢＳ 和 오징어 게임 上空一百公里。 这里是太空的边缘。\n\n颜色来自许多卫星多年拍摄的真实卫星照片。 云也是真的。';
  for (const [code, text] of Object.entries(tr)) {
    mkdirSync(path.join(sv, 'languages', code), { recursive: true }); mkdirSync(path.join(sv, 'youtube', code), { recursive: true });
    writeFileSync(path.join(sv, 'languages', code, 'narration.txt'), text + '\n');
  }
  mkdirSync(path.join(sv, 'languages', 'en'), { recursive: true });
  writeFileSync(path.join(sv, 'languages', 'en', 'notes.tsv'), '0:18\t1.5\t[100 km]\n');
  const inSub = (args: string[]) => { const p = Bun.spawnSync(['bun', ...pick(args)], { cwd: sub, stdout: 'pipe', stderr: 'pipe' }); return { code: p.exitCode, out: p.stdout.toString() + p.stderr.toString() }; };
  const cues = (file: string) => readFileSync(file, 'utf8').trim().split(/\n\n+/).map((b) => { const l = b.split('\n'); return { at: l[1].slice(0, 12), lines: l.slice(2) }; });
  const g = (s: string, lang: string) => [...new Intl.Segmenter(lang, { granularity: 'grapheme' }).segment(s)].length;
  r = inSub(['srt', '--video', 'v', '--lang', 'en']);
  let c = r.code === 0 ? cues(path.join(sv, 'languages', 'en', 'subtitles.en.srt')) : [];
  expect('srt: the video\'s own narration, lines of 42 at most, two a subtitle, from its first word', r.code === 0 && c.length >= 4
    && c.every((x) => x.lines.length <= 2 && x.lines.every((l) => l.length <= 42)) && c[0].at === '00:00:01,000', r.out + JSON.stringify(c));
  expect('srt: a timed note for words on screen, where nobody speaks', c.some((x) => x.at === '00:00:18,000' && x.lines.join(' ') === '[100 km]'), JSON.stringify(c));
  r = inSub(['srt', '--video', 'v', '--lang', 'ja']);
  c = r.code === 0 ? cues(path.join(sv, 'languages', 'ja', 'subtitles.ja.srt')) : [];
  expect('srt: Japanese in lines of 13, no spaces, no line opening on a particle', r.code === 0 && c.length >= 3
    && c.every((x) => x.lines.every((l) => g(l, 'ja') <= 13 && !/\s/.test(l) && !/^(は|が|を|に|で|と|も|へ|の|から)/.test(l))), r.out + JSON.stringify(c));
  expect('srt: reports a reading speed over the language\'s guide', /over 4 \(the ja guide's adult speed\)/.test(r.out), r.out);
  r = inSub(['srt', '--video', 'v', '--lang', 'zh-Hans']);
  c = r.code === 0 ? cues(path.join(sv, 'languages', 'zh-Hans', 'subtitles.zh-Hans.srt')) : [];
  expect('srt: Chinese in lines of 16, a space the text has kept only between words in another script ("Claude Code", "C++ Builder")', r.code === 0
    && c.every((x) => x.lines.every((l) => g(l, 'zh') <= 16 && !/ClaudeCode|C\+\+Builder/.test(l) && !/[\u3000-\u303f\p{Script=Han}] | [\u3000-\u303f\p{Script=Han}]/u.test(l)))
    && c.some((x) => /Claude\s+Code/.test(x.lines.join(' '))) && c.some((x) => /C\+\+\s+Builder/.test(x.lines.join(' '))), r.out + JSON.stringify(c));
  expect('srt: fullwidth Latin letters and Korean keep the space the text has ("ＮＨＫ ＢＳ", "오징어 게임")',
    c.some((x) => /ＮＨＫ ＢＳ/.test(x.lines.join(''))) && c.some((x) => /오징어[ \n]게임/.test(x.lines.join('\n'))), JSON.stringify(c));
  // a Japanese narration whose one timed entry holds a space between words in Latin letters (codex's review)
  const jv = path.join(sub, 'videos', 'jv');
  mkdirSync(path.join(jv, 'data'), { recursive: true });
  writeFileSync(path.join(jv, 'video.json'), JSON.stringify({ fps: 30, duration: 15, audio: null }));
  writeFileSync(path.join(jv, 'data', 'words.json'), JSON.stringify({ lines: [{ text: '私はAI Codeです。',
    words: [{ w: '私はAI Codeです。', start: 1, end: 4 }] }, { text: 'MIT (USA)。', words: [{ w: 'MIT (USA)。', start: 5, end: 6.5 }] },
    { text: 'a / bです。', words: [{ w: 'a / bです。', start: 8, end: 9.5 }] },
    { text: '« Bonjour »。', words: [{ w: '« Bonjour »。', start: 11, end: 12.5 }] }] }));
  r = inSub(['srt', '--video', 'jv', '--lang', 'ja']);
  c = r.code === 0 ? cues(path.join(jv, 'languages', 'ja', 'subtitles.ja.srt')) : [];
  expect('srt: a space inside one timed Japanese entry is kept between words in Latin letters', c.some((x) => x.lines.some((l) => l.includes('AI Code'))) && c.some((x) => x.lines.some((l) => l.includes('MIT (USA)')))
    && c.some((x) => x.lines.some((l) => l.includes('a / b'))) && c.some((x) => x.lines.some((l) => l.includes('« Bonjour »'))), r.out + JSON.stringify(c));
  r = inSub(['srt', '--video', 'v', '--lang', 'ko']);
  c = r.code === 0 ? cues(path.join(sv, 'languages', 'ko', 'subtitles.ko.srt')) : [];
  expect('srt: Korean in lines of 16, its spaces kept', r.code === 0 && c.every((x) => x.lines.every((l) => g(l, 'ko') <= 16)) && c.some((x) => x.lines.some((l) => / /.test(l))), r.out + JSON.stringify(c));
  r = inSub(['srt', '--video', 'v', '--lang', 'ar']);
  c = r.code === 0 ? cues(path.join(sv, 'languages', 'ar', 'subtitles.ar.srt')) : [];
  expect('srt: a translated sentence shows while its original is spoken (Arabic, the second at 0:06)', r.code === 0 && c.some((x) => x.at === '00:00:06,000' && /حافة الفضاء/.test(x.lines.join(' '))), r.out + JSON.stringify(c));
  r = inSub(['srt', '--video', 'v', '--lang', 'hi']);
  c = r.code === 0 ? cues(path.join(sv, 'languages', 'hi', 'subtitles.hi.srt')) : [];
  expect('srt: Hindi lines measured in graphemes (42 at most) and cut at the danda', r.code === 0 && c.every((x) => x.lines.every((l) => g(l, 'hi') <= 42)) && c.some((x) => /।$/.test(x.lines[x.lines.length - 1])), r.out + JSON.stringify(c));
  mkdirSync(path.join(sv, 'languages', 'xx'), { recursive: true }); mkdirSync(path.join(sv, 'youtube', 'xx'), { recursive: true });
  writeFileSync(path.join(sv, 'languages', 'xx', 'narration.txt'), 'One paragraph only.\n');
  r = inSub(['srt', '--video', 'v', '--lang', 'xx']);
  expect('srt: a translation whose paragraphs don\'t match the narration\'s lines is refused', r.code === 2 && /one paragraph per line/.test(r.out), r.out);
  rmSync(path.join(sv, 'youtube', 'xx'), { recursive: true }); rmSync(path.join(sv, 'languages', 'xx'), { recursive: true });
  {
    // a subtitle ended at its clause: what is left, with the next word, is split again until it fits (codex's
    // sixth review: "alle Rechtsschutzversicherungsgesellschaften und" was kept as one 48-character line)
    const dp = path.join(root, 'subs-de'), dv = path.join(dp, 'videos', 'v');
    mkdirSync(path.join(dv, 'data'), { recursive: true });
    const text = 'Bei den heutigen Themen sind, alle Rechtsschutzversicherungsgesellschaften und Betriebshaftpflichtversicherungen.';
    writeFileSync(path.join(dv, 'video.json'), JSON.stringify({ fps: 30, duration: 20, audio: null }));
    writeFileSync(path.join(dv, 'data', 'words.json'), JSON.stringify({ lines: [{ text, words: text.split(' ').map((w, i) => ({ w, start: 1 + i * 0.6, end: 1.5 + i * 0.6 })) }] }));
    const p = Bun.spawnSync(['bun', SUBS, '--video', 'v', '--lang', 'de'], { cwd: dp, stdout: 'pipe', stderr: 'pipe' });
    const out = p.stdout.toString() + p.stderr.toString();
    const dc = p.exitCode === 0 ? cues(path.join(dv, 'languages', 'de', 'subtitles.de.srt')) : [];
    expect('srt: what is left of a subtitle ended at its clause is split again until it fits (German, 42 at most)',
      p.exitCode === 0 && dc.length > 0 && dc.every((x) => x.lines.length <= 2 && x.lines.every((l) => g(l, 'de') <= 42)) && !/too long for two lines/.test(out), out + JSON.stringify(dc));
  }
  {
    // a word after the video's end joins no subtitle, in the video's language or a translation (codex's seventh
    // review: "Omit." at 5.1 s in a 5-second video was shown with "Keep." until 5.0)
    const kp = path.join(root, 'subs-end'), kv = path.join(kp, 'videos', 'v');
    mkdirSync(path.join(kv, 'data'), { recursive: true });
    mkdirSync(path.join(kv, 'languages', 'es'), { recursive: true }); mkdirSync(path.join(kv, 'youtube', 'es'), { recursive: true });
    writeFileSync(path.join(kv, 'video.json'), JSON.stringify({ fps: 30, duration: 5, audio: null }));
    writeFileSync(path.join(kv, 'data', 'words.json'), JSON.stringify({ lines: [{ text: 'Keep. Omit.', words: [
      { w: 'Keep.', start: 4.5, end: 4.8 }, { w: 'Omit.', start: 5.1, end: 5.4 }] }] }));
    writeFileSync(path.join(kv, 'languages', 'es', 'narration.txt'), 'Guardar. Omitir.\n');
    const run = (code: string) => { const p = Bun.spawnSync(['bun', SUBS, '--video', 'v', '--lang', code], { cwd: kp, stdout: 'pipe', stderr: 'pipe' }); return p.stdout.toString() + p.stderr.toString(); };
    const o1 = run('en'), o2 = run('es');
    const s1 = readFileSync(path.join(kv, 'languages', 'en', 'subtitles.en.srt'), 'utf8'), s2 = readFileSync(path.join(kv, 'languages', 'es', 'subtitles.es.srt'), 'utf8');
    expect('srt: a word after the video\'s end joins no subtitle, in its language and a translation',
      /Keep\./.test(s1) && !/Omit/.test(s1) && /Guardar\./.test(s2) && !/Omitir/.test(s2) && /1 word\(s\) after the video's end/.test(o1 + o2), o1 + s1 + o2 + s2);
    // a Japanese sentence timed whole (as eleven.py writes one) across the end: its words after the end are left out,
    // not squeezed into the time before it (codex's eighth review)
    const jv = path.join(kp, 'videos', 'j');
    mkdirSync(path.join(jv, 'data'), { recursive: true });
    writeFileSync(path.join(jv, 'video.json'), JSON.stringify({ fps: 30, duration: 5, audio: null }));
    const ja = '私たちの旅はここから始まります、地表から百キロメートル上空です。';
    writeFileSync(path.join(jv, 'data', 'words.json'), JSON.stringify({ lines: [{ text: ja, words: [{ w: ja, start: 4, end: 9.8125 }] }] }));
    const jp = Bun.spawnSync(['bun', SUBS, '--video', 'j', '--lang', 'ja'], { cwd: kp, stdout: 'pipe', stderr: 'pipe' });
    const sj = jp.exitCode === 0 ? readFileSync(path.join(jv, 'languages', 'ja', 'subtitles.ja.srt'), 'utf8') : '';
    expect('srt: a Japanese sentence timed whole across the end shows only what is spoken before it',
      /私たちの旅は/.test(sj) && !/ここ|始まります|上空/.test(sj), jp.stdout.toString() + jp.stderr.toString() + sj);
    // a voice block placed after the video's end (at 5.1 s in a 5-second video, "from": 0.5): nothing of it is heard,
    // not even a word that crosses its start, in the video's language or a translation (codex's ninth review)
    const lv = path.join(kp, 'videos', 'late');
    mkdirSync(path.join(lv, 'data'), { recursive: true });
    mkdirSync(path.join(lv, 'audio'), { recursive: true });
    mkdirSync(path.join(lv, 'languages', 'es'), { recursive: true }); mkdirSync(path.join(lv, 'youtube', 'es'), { recursive: true });
    writeFileSync(path.join(lv, 'video.json'), JSON.stringify({ fps: 30, duration: 5, audio: null }));
    writeFileSync(path.join(lv, 'data', 'words.json'), JSON.stringify({ lines: [{ text: 'Hello.', words: [{ w: 'Hello.', start: 0, end: 1 }] }] }));
    playsMix(lv, { duration: 10, voice: [{ file: 'videos/late/audio/narration.wav', at: 5.1, end: 7.1 }], timing_data: { 'words.json': { layer: 'voice', shift_s: 4.6 } } });
    writeFileSync(path.join(lv, 'languages', 'es', 'narration.txt'), 'Hola.\n');
    // (an empty file left from before stays, named: a run that hears nothing removes nothing, exit 2, and says to
    // delete it if the video has no speech now; check calls it stale)
    writeFileSync(path.join(lv, 'languages', 'es', 'subtitles.es.srt'), '');
    const late = (args: string[]) => { const p = Bun.spawnSync(['bun', ...pick(args)], { cwd: kp, stdout: 'pipe', stderr: 'pipe' }); return { code: p.exitCode, out: p.stdout.toString() + p.stderr.toString() }; };
    const l1 = late(['srt', '--video', 'late', '--lang', 'en']), l2 = late(['srt', '--video', 'late', '--lang', 'es']);
    expect('srt: a voice block after the video\'s end has no subtitle, not even a word crossing its start: nothing written, exit 2, the empty file from before kept and named',
      l1.code === 2 && l2.code === 2 && /no subtitles written: none of the narration \(videos\/late\/data\/words\.json\) is heard in the video/.test(l1.out + l2.out)
      && /There is no subtitle file for it from before either/.test(l1.out) && /Nothing was removed: videos\/late\/languages\/es\/subtitles\.es\.srt \(the one its upload reads\) is still there\. If the video has no speech now, delete it yourself/.test(l2.out)
      && !existsSync(path.join(lv, 'languages', 'en', 'subtitles.en.srt')) && readFileSync(path.join(lv, 'languages', 'es', 'subtitles.es.srt'), 'utf8') === '', l1.out + l2.out);
    // and its language's package is whole without them (codex's tenth review: check --full asked for them either way),
    // once that file is deleted: there, check calls it stale
    writeFileSync(path.join(lv, 'youtube', 'es', 'title.txt'), 'Un vídeo\n');
    writeFileSync(path.join(lv, 'youtube', 'es', 'description.txt'), 'Una breve introducción.\n');
    const l4 = late(['check', path.join('videos', 'late', 'youtube', 'es'), '--full']);
    rmSync(path.join(lv, 'languages', 'es', 'subtitles.es.srt'));
    const l3 = late(['check', path.join('videos', 'late', 'youtube', 'es'), '--full']);
    expect('check --full: a language\'s folder for a video whose narration is never heard needs no subtitles; one left there is stale, a FAIL',
      l3.code === 0 && /no timed narration heard in the video, so no subtitles/.test(l3.out)
      && l4.code !== 0 && /FAIL +languages\/es\/subtitles\.es\.srt +stale: subtitles\.ts writes no subtitles for es now/.test(l4.out) && !/no timed narration heard in the video, so no subtitles/.test(l4.out), l4.out + l3.out);
    // where the original is heard, so is its translation, even in a sliver of it: the last tenth of a sentence (a block
    // "from": 0.9 "dur": 0.1), or the moment between two translated words (codex's eleventh review: no Spanish file,
    // and check --full failed)
    for (const [name, text, es, row, shift] of [['tail', 'Hello.', 'Hola.', { at: 0, end: 0.1 }, -0.9],
      ['gap', 'Goodbye.', 'Hasta luego.', { at: 0, end: 0.02 }, -0.43]] as const) {
      const gv = path.join(kp, 'videos', name);
      mkdirSync(path.join(gv, 'data'), { recursive: true });
      mkdirSync(path.join(gv, 'audio'), { recursive: true });
      mkdirSync(path.join(gv, 'languages', 'es'), { recursive: true }); mkdirSync(path.join(gv, 'youtube', 'es'), { recursive: true });
      writeFileSync(path.join(gv, 'video.json'), JSON.stringify({ fps: 30, duration: 5, audio: null }));
      writeFileSync(path.join(gv, 'data', 'words.json'), JSON.stringify({ lines: [{ text, words: [{ w: text, start: 0, end: 1 }] }] }));
      playsMix(gv, { duration: 5, voice: [{ file: `videos/${name}/audio/narration.wav`, ...row }], timing_data: { 'words.json': { layer: 'voice', shift_s: shift } } });
      writeFileSync(path.join(gv, 'languages', 'es', 'narration.txt'), es + '\n');
      writeFileSync(path.join(gv, 'youtube', 'es', 'title.txt'), 'Un vídeo\n');
      writeFileSync(path.join(gv, 'youtube', 'es', 'description.txt'), 'Una breve introducción.\n');
      const g1 = late(['srt', '--video', name, '--lang', 'es']);
      const f = path.join(gv, 'languages', 'es', 'subtitles.es.srt');
      const body = existsSync(f) ? readFileSync(f, 'utf8') : '';
      const g2 = late(['check', path.join('videos', name, 'youtube', 'es'), '--full']);
      expect(`srt: a translation is shown wherever its original is heard (${name === 'tail' ? 'the last tenth of a sentence' : 'between two translated words'}), and its package passes check --full`,
        g1.code === 0 && body.length > 0 && g2.code === 0, g1.out + body + g2.out);
    }
    // and not where only a pause inside its original is: a block playing 0.3-0.5 s of "Hello" (0-0.2) "world." (0.8-1.0)
    // plays no word of it (codex's twelfth review: "Hola mundo." was shown)
    const pv = path.join(kp, 'videos', 'pause');
    mkdirSync(path.join(pv, 'data'), { recursive: true });
    mkdirSync(path.join(pv, 'audio'), { recursive: true });
    mkdirSync(path.join(pv, 'languages', 'es'), { recursive: true }); mkdirSync(path.join(pv, 'youtube', 'es'), { recursive: true });
    writeFileSync(path.join(pv, 'video.json'), JSON.stringify({ fps: 30, duration: 5, audio: null }));
    writeFileSync(path.join(pv, 'data', 'words.json'), JSON.stringify({ lines: [{ text: 'Hello world.', words: [{ w: 'Hello', start: 0, end: 0.2 }, { w: 'world.', start: 0.8, end: 1 }] }] }));
    playsMix(pv, { duration: 5, voice: [{ file: 'videos/pause/audio/narration.wav', at: 0, end: 0.2 }], timing_data: { 'words.json': { layer: 'voice', shift_s: -0.3 } } });
    writeFileSync(path.join(pv, 'languages', 'es', 'narration.txt'), 'Hola mundo.\n');
    writeFileSync(path.join(pv, 'youtube', 'es', 'title.txt'), 'Un vídeo\n');
    writeFileSync(path.join(pv, 'youtube', 'es', 'description.txt'), 'Una breve introducción.\n');
    const q1 = late(['srt', '--video', 'pause', '--lang', 'es']);
    const q2 = late(['check', path.join('videos', 'pause', 'youtube', 'es'), '--full']);
    expect('srt: a translation isn\'t shown where only a pause inside its original is heard (nothing written, exit 2), and its package passes check --full',
      q1.code === 2 && /There is no subtitle file for it from before either/.test(q1.out) && !existsSync(path.join(pv, 'languages', 'es', 'subtitles.es.srt')) && q2.code === 0, q1.out + q2.out);
  }

  // check: a language's folder, its subtitles and its dubbed track
  const wav = (seconds: number) => {
    const n = Math.round(seconds * 48000) * 4, b = Buffer.alloc(44 + n);
    b.write('RIFF', 0); b.writeUInt32LE(36 + n, 4); b.write('WAVE', 8); b.write('fmt ', 12); b.writeUInt32LE(16, 16);
    b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(48000, 24); b.writeUInt32LE(192000, 28);
    b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n, 40); return b;
  };
  const ar = path.join(sv, 'youtube', 'ar'), arl = path.join(sv, 'languages', 'ar');
  writeFileSync(path.join(ar, 'title.txt'), 'رحلة إلى حافة الفضاء\n');
  writeFileSync(path.join(ar, 'description.txt'), 'وصف قصير.\n');
  writeFileSync(path.join(ar, 'tags.txt'), 'فضاء\n');
  writeFileSync(path.join(arl, 'mix.wav'), wav(12));
  writeFileSync(path.join(arl, 'subtitles.bad.srt'), '1\n00:00:05,000 --> 00:00:04,000\nبعد\n\n2\nno time here\nنص\n');
  r = inSub(['check', '--video', 'v']);
  // (the package's languages are its youtube/<code>/ folders: Japanese, translated in languages/ja/ with no YouTube
  // text, is named, not checked as one; codex's review: a language made for another place failed the package)
  expect('check --video: each of the package\'s language folders after the package; a translation with no youtube/<code>/ only named',
    r.code === 1 && /videos\/v\/youtube\/ar\/ \(and videos\/v\/languages\/ar\/\)/.test(r.out) && /note\s+languages\/ja\/\s+[^\n]*ja isn't in this YouTube package/.test(r.out)
    && !/videos\/v\/youtube\/ja\/ \(and/.test(r.out), r.out);
  expect('check: a dubbed track not as long as the video fails', /FAIL\s+mix\.wav\s+0:12 \(12\.000 s\)[^\n]*the video lasts 20\.000 s/.test(r.out), r.out);
  expect('check: a SubRip file with a cue that ends before it starts, and a block with no time, fails', /FAIL\s+subtitles\.bad\.srt\s+block 1: ends before it starts; block 2/.test(r.out), r.out);
  expect('check: a language\'s folder has no tags of its own (one list a video)', /note\s+tags\.txt\s+YouTube keeps one tag list per video/.test(r.out), r.out);
  writeFileSync(path.join(arl, 'mix.wav'), wav(20));
  rmSync(path.join(arl, 'subtitles.bad.srt'));
  r = inSub(['check', path.join('videos', 'v', 'youtube', 'ar'), '--full']);
  expect('check: a language\'s folder in full: title, description, subtitles, and its track the video\'s length', r.code === 0 && /ok\s+mix\.wav[^\n]*the video's length to a frame/.test(r.out) && /ok\s+subtitles\.ar\.srt/.test(r.out) && /ok\s+package\s+ar: the title, the description and the subtitles, the dubbed track/.test(r.out), r.out);
  writeFileSync(path.join(sv, 'youtube', 'title.txt'), 'A trip to the edge of space\n');
  writeFileSync(path.join(sv, 'youtube', 'description.txt'), 'A short description.\n');
  writeFileSync(path.join(sv, 'youtube', 'tags.txt'), 'space\n');
  rmSync(path.join(sv, 'languages', 'en', 'subtitles.en.srt'));
  r = inSub(['check', path.join('videos', 'v', 'youtube'), '--full']);
  expect('check --full: a package whose video has timed narration needs its subtitles', r.code === 1 && /FAIL\s+package\s+no subtitles\.<code>\.srt/.test(r.out), r.out);

  // srt and check at the edges (codex's review): speech near the end, notes beside narration, no narration at all,
  // and SubRip files that aren't
  const ev = path.join(sub, 'videos', 'e');
  mkdirSync(path.join(ev, 'data'), { recursive: true });
  mkdirSync(path.join(ev, 'languages', 'ja'), { recursive: true }); mkdirSync(path.join(ev, 'youtube', 'ja'), { recursive: true });
  writeFileSync(path.join(ev, 'video.json'), JSON.stringify({ fps: 30, duration: 10, audio: null }));
  // ("Bye." far enough from the line before not to join it: codex's reproduction, which 0.14.0's first fix dropped)
  const E1 = 'The planet turns.', E2 = 'Hello.', E3 = 'Bye.';
  writeFileSync(path.join(ev, 'data', 'words.json'), JSON.stringify({ lines: [
    { text: E1, words: timed(E1, 1, 1.5) }, { text: E2, words: timed(E2, 6, 1) }, { text: E3, words: timed(E3, 9.7, 0.2) }] }));
  writeFileSync(path.join(ev, 'languages', 'ja', 'narration.txt'), '惑星は回ります。\n\nそして街の上に夜が来て、すべての明かりが一つずつ灯っていきます。\n\nまたね。\n');
  mkdirSync(path.join(ev, 'languages', 'en'), { recursive: true });
  writeFileSync(path.join(ev, 'languages', 'en', 'notes.tsv'), '0:00\t2\t[day]\n0:08.5\t3\t[night]\n0:03\t2\t[noon]\n');
  r = inSub(['srt', '--video', 'e', '--lang', 'ja']);
  const endOf = (stamp: string) => { const m = /(\d\d):(\d\d):(\d\d),(\d\d\d)$/.exec(stamp)!; return +m[1] * 3600 + +m[2] * 60 + +m[3] + +m[4] / 1000; };
  const ends = (file: string) => readFileSync(file, 'utf8').trim().split(/\n\n+/).map((b) => b.split('\n')[1].split(' --> ')).map(([a, z]) => [endOf(a), endOf(z)]);
  let span = r.code === 0 ? ends(path.join(ev, 'languages', 'ja', 'subtitles.ja.srt')) : [];
  expect('srt: a subtitle near the video\'s end stays inside it', r.code === 0 && span.length > 0 && span.every(([, z]) => z <= 10), r.out + JSON.stringify(span));
  r = inSub(['srt', '--video', 'e', '--lang', 'en']);
  span = r.code === 0 ? ends(path.join(ev, 'languages', 'en', 'subtitles.en.srt')) : [];
  expect('srt: a word spoken just before the video\'s end keeps its subtitle, ending with the video', r.code === 0 && /Bye\./.test(readFileSync(path.join(ev, 'languages', 'en', 'subtitles.en.srt'), 'utf8')) && span[span.length - 1][1] === 10, r.out + JSON.stringify(span));
  expect('srt: notes placed one by one never overlap the narration or each other, and none runs past the end',
    r.code === 0 && span.every(([a, z], i) => z <= 10 && (i === 0 || a >= span[i - 1][1])) && /\[noon\]/.test(readFileSync(path.join(ev, 'languages', 'en', 'subtitles.en.srt'), 'utf8')), r.out + JSON.stringify(span));
  const nv = path.join(sub, 'videos', 'n');
  mkdirSync(path.join(nv, 'languages', 'es'), { recursive: true }); mkdirSync(path.join(nv, 'youtube', 'es'), { recursive: true });
  writeFileSync(path.join(nv, 'video.json'), JSON.stringify({ fps: 30, duration: 60, audio: null }));
  writeFileSync(path.join(nv, 'youtube', 'es', 'title.txt'), 'Un título\n');
  writeFileSync(path.join(nv, 'youtube', 'es', 'description.txt'), 'Una descripción.\n');
  r = inSub(['check', path.join('videos', 'n', 'youtube', 'es'), '--full']);
  expect('check --full: a language\'s folder for a video with no timed narration needs no subtitles', r.code === 0 && /no timed narration heard in the video, so no subtitles/.test(r.out), r.out);
  writeFileSync(path.join(nv, 'languages', 'es', 'subtitles.es.srt'), '\n');
  writeFileSync(path.join(nv, 'languages', 'es', 'subtitles.xx.srt'), '1\n00:00:99,000 --> 00:01:02,000\nnope\n');
  r = inSub(['check', path.join('videos', 'n', 'youtube', 'es')]);
  expect('check: an empty SubRip file fails, and so does a time with 99 seconds', r.code === 1 && /FAIL\s+subtitles\.es\.srt\s+no subtitles in it/.test(r.out) && /FAIL\s+subtitles\.xx\.srt\s+block 1: a time that isn't one/.test(r.out), r.out);

  // srt: a narration its mix trims at the start (placed 5 s earlier than it begins) has no subtitle before 0 s
  const tv = path.join(sub, 'videos', 't');
  mkdirSync(path.join(tv, 'data'), { recursive: true });
  mkdirSync(path.join(tv, 'audio'), { recursive: true });
  writeFileSync(path.join(tv, 'video.json'), JSON.stringify({ fps: 30, duration: 10, audio: null }));
  writeFileSync(path.join(tv, 'data', 'words.json'), JSON.stringify({ lines: [
    { text: 'Cut opening.', words: [{ w: 'Cut', start: 1, end: 1.4 }, { w: 'opening.', start: 1.5, end: 2 }] },
    { text: 'Kept ending.', words: [{ w: 'Kept', start: 6, end: 6.4 }, { w: 'ending.', start: 6.5, end: 7 }] }] }));
  playsMix(tv, { timing_data: { 'words.json': { shift_s: -5 } } });
  r = inSub(['srt', '--video', 't', '--lang', 'en']);
  const tsrt = r.code === 0 ? readFileSync(path.join(tv, 'languages', 'en', 'subtitles.en.srt'), 'utf8') : '';
  mkdirSync(path.join(tv, 'youtube'), { recursive: true }); // (the package's folder: subtitles go to languages/ now)
  const tchk = inSub(['check', path.join('videos', 't', 'youtube')]);
  expect('srt: narration trimmed before 0 s gets no subtitle (codex\'s review), and check passes', r.code === 0 && !/Cut opening/.test(tsrt)
    && /00:00:01,000 --> [^\n]*\nKept ending\./.test(tsrt) && tchk.code === 0, r.out + tsrt + tchk.out);

  // ...and a translation of a line whose first sentence the mix trims leaves that sentence out too (codex's review)
  writeFileSync(path.join(tv, 'data', 'words.json'), JSON.stringify({ lines: [{ text: 'Cut opening. Kept ending.', words: [
    { w: 'Cut', start: 1, end: 1.4 }, { w: 'opening.', start: 1.5, end: 2 }, { w: 'Kept', start: 6, end: 6.4 }, { w: 'ending.', start: 6.5, end: 7 }] }] }));
  playsMix(tv, { timing_data: { 'words.json': { shift_s: -5 } } }); // (mixed again from these words)
  mkdirSync(path.join(tv, 'languages', 'es'), { recursive: true }); mkdirSync(path.join(tv, 'youtube', 'es'), { recursive: true });
  writeFileSync(path.join(tv, 'languages', 'es', 'narration.txt'), 'Inicio cortado. Final conservado.\n');
  r = inSub(['srt', '--video', 't', '--lang', 'es']);
  const tes = r.code === 0 ? readFileSync(path.join(tv, 'languages', 'es', 'subtitles.es.srt'), 'utf8') : '';
  expect('srt: a translated sentence whose original the mix trims is left out', r.code === 0 && /Final conservado\./.test(tes) && !/Inicio cortado/.test(tes), r.out + tes);

  // a stretch of the video (a short): its own clock, its own file, and what its edges cut
  r = inSub(['srt', '--video', 'v', '--lang', 'en', '--from', '5.9', '--to', '14.2', '--out', 'out/a/en.srt']);
  let w = r.code === 0 ? readFileSync(path.join(sub, 'out', 'a', 'en.srt'), 'utf8') : '';
  expect('srt --from/--to: only what is heard in the stretch, timed from its start (0 s at --from)',
    r.code === 0 && /^1\n00:00:00,100 --> /.test(w) && /This is the edge of space\./.test(w) && /years\./.test(w) && !/Our journey|clouds|100 km/.test(w)
    && !/cuts the word|inside a sentence/.test(r.out), r.out + w);
  r = inSub(['srt', '--video', 'v', '--lang', 'en', '--from', '2', '--to', '7', '--out', 'out/b/en.srt']);
  expect('srt --from/--to: says which word and sentence each edge cuts, and where that sentence starts or ends',
    r.code === 0 && /--from 2\.00 s cuts the word "begins"/.test(r.out) && /--from 2\.00 s starts inside a sentence: it starts at 1\.00 s/.test(r.out)
    && /--to 7\.00 s ends inside a sentence: it ends at 7\.97 s/.test(r.out), r.out);
  r = inSub(['srt', '--video', 'v', '--lang', 'en', '--from', '2', '--to', '7']);
  expect('srt --from/--to: needs --out, so the whole video\'s subtitles stay as they are', r.code === 2 && /need --out/.test(r.out), r.out);
  // lines for captions burned into a 9:16 frame
  r = inSub(['srt', '--video', 'v', '--lang', 'en', '--vertical', '--out', 'out/vert/en.srt']);
  c = r.code === 0 ? cues(path.join(sub, 'out', 'vert', 'en.srt')) : [];
  const r2 = inSub(['srt', '--video', 'v', '--lang', 'ja', '--vertical', '--out', 'out/vert/ja.srt']);
  const cj = r2.code === 0 ? cues(path.join(sub, 'out', 'vert', 'ja.srt')) : [];
  expect('srt --vertical: lines of 18 characters (Japanese 10), two a subtitle',
    c.length > 0 && c.every((x) => x.lines.length <= 2 && x.lines.every((l) => g(l, 'en') <= 18)) && cj.length > 0 && cj.every((x) => x.lines.every((l) => g(l, 'ja') <= 10)), r.out + r2.out + JSON.stringify(c) + JSON.stringify(cj));
  // media outside a project: its words and a translation given as files
  r = inSub(['srt', '--words', 'videos/v/data/words.json', '--lang', 'en', '--out', 'out/w/en.srt']);
  w = r.code === 0 ? readFileSync(path.join(sub, 'out', 'w', 'en.srt'), 'utf8') : '';
  expect('srt --words: subtitles from a words file outside a project, in its own time', r.code === 0 && /^1\n00:00:01,000 --> /.test(w) && /Our journey/.test(w) && !/100 km/.test(w), r.out + w);
  r = inSub(['srt', '--words', 'videos/v/data/words.json', '--translation', 'videos/v/languages/ar/narration.txt', '--lang', 'ar', '--out', 'out/w/ar.srt']);
  w = r.code === 0 ? readFileSync(path.join(sub, 'out', 'w', 'ar.srt'), 'utf8') : '';
  expect('srt --words --translation: a translation shown while its original sentence is spoken', r.code === 0 && /حافة الفضاء/.test(w), r.out + w);
  r = inSub(['srt', '--words', 'videos/v/data/words.json', '--lang', 'en']);
  expect('srt --words: needs --out (there is no project folder)', r.code === 2 && /--words needs --out/.test(r.out), r.out);
  // which voice the cues follow: a dub placed from this translation by default, the original with --on original
  r = inSub(['srt', '--video', 'v', '--lang', 'ja', '--on', 'dub', '--out', 'out/d/ja.srt']);
  expect('srt --on dub: refused when no dub was placed', r.code === 2 && /no dub placed for ja/.test(r.out), r.out);
  const es = ['Nuestro viaje empieza aquí, a cien kilómetros sobre la Tierra. Este es el borde del espacio.', 'Los colores vienen de fotos reales. Las nubes también son reales.'];
  mkdirSync(path.join(sv, 'languages', 'es'), { recursive: true });
  writeFileSync(path.join(sv, 'languages', 'es', 'narration.txt'), es.join('\n\n') + '\n');
  mkdirSync(path.join(sv, 'dub', 'es', 'data'), { recursive: true });
  writeFileSync(path.join(sv, 'dub', 'es', 'data', 'words-placed.json'), JSON.stringify({ source: { paragraphs: es },
    lines: [{ words: timed(es[0], 2, 6) }, { words: timed(es[1], 10, 6) }] }));
  r = inSub(['srt', '--video', 'v', '--lang', 'es', '--out', 'out/d/es.srt']);
  const rOrig = inSub(['srt', '--video', 'v', '--lang', 'es', '--on', 'original', '--out', 'out/d/es-original.srt']);
  const dDub = r.code === 0 ? readFileSync(path.join(sub, 'out', 'd', 'es.srt'), 'utf8') : '', dOrig = rOrig.code === 0 ? readFileSync(path.join(sub, 'out', 'd', 'es-original.srt'), 'utf8') : '';
  expect('srt: a translation follows its placed dub by default, and its original voice with --on original',
    /^1\n00:00:02,000 --> /.test(dDub) && /timed on its dubbed voice/.test(r.out) && /^1\n00:00:01,000 --> /.test(dOrig) && /while its original is spoken/.test(rOrig.out), r.out + dDub + rOrig.out + dOrig);
  r = inSub(['srt', '--video', 'v', '--lang', 'es', '--on', 'original']);
  expect('srt --on original over a placed dub needs --out (the whole video\'s file follows the dub)', r.code === 2 && /follows the dubbed voice; the other voice's subtitles need --out/.test(r.out), r.out);
  r = inSub(['srt', '--video', 'v', '--lang', 'es', '--from', '5.9', '--to', '14.2', '--out', 'out/d/es-short.srt']);
  expect('srt: a stretch of a translation says which voice it plays over', r.code === 2 && /needs --on original .* or --on dub/.test(r.out), r.out);
  // a language with no translation, where the narration reads as another: refused, never shipped under its name
  r = inSub(['srt', '--video', 'v', '--lang', 'fr']);
  const rj = inSub(['srt', '--video', 'v', '--lang', 'ru']);
  expect('srt: a missing translation is refused when the narration reads as another language (French asked, English words; Russian asked, Latin letters)',
    r.code === 2 && /reads as en, not fr/.test(r.out) && !existsSync(path.join(sv, 'languages', 'fr', 'subtitles.fr.srt')) && rj.code === 2 && /reads as a language in Latin letters, not ru/.test(rj.out), r.out + rj.out);
  r = inSub(['srt', '--video', 'v', '--lang', 'en-GB', '--own', '--out', 'out/own/en-GB.srt']);
  expect('srt --own: the narration taken to be in --lang', r.code === 0 && existsSync(path.join(sub, 'out', 'own', 'en-GB.srt')), r.out);
  // WebVTT, by the file's extension
  r = inSub(['srt', '--video', 'v', '--lang', 'en', '--from', '5.9', '--to', '14.2', '--out', 'out/a/en.vtt']);
  w = r.code === 0 ? readFileSync(path.join(sub, 'out', 'a', 'en.vtt'), 'utf8') : '';
  expect('srt --out <file.vtt>: WebVTT, its times with a full stop', /^WEBVTT\n\n1\n00:00:00\.100 --> 00:00:0\d\.\d{3}\n/.test(w), r.out + w);
  // a project from before 0.24.0 beside the new layout
  writeFileSync(path.join(sv, 'youtube', 'ja', 'narration.txt'), tr.ja + '\n');
  r = inSub(['srt', '--video', 'v', '--lang', 'ja']);
  expect('srt: a translation in both places uses languages/<code>/ and calls youtube/<code>/\'s the older copy',
    r.code === 0 && /youtube\/ja\/narration\.txt is an older copy \(the same text\); videos\/v\/languages\/ja\/narration\.txt is the one used/.test(r.out), r.out);
  // the video's own subtitles a project kept in youtube/ before 0.24.0, with none in languages/en/: rewritten where
  // they are, so the file its uploads use doesn't go stale (codex's review: the new words went only to languages/)
  writeFileSync(path.join(sv, 'youtube', 'subtitles.en.srt'), '1\n00:00:01,000 --> 00:00:02,000\nOld.\n');
  r = inSub(['srt', '--video', 'v', '--lang', 'en']);
  const kept = readFileSync(path.join(sv, 'youtube', 'subtitles.en.srt'), 'utf8');
  expect('srt: the video\'s own subtitles in an older project\'s youtube/subtitles.<code>.srt are rewritten there while languages/<code>/ has none',
    r.code === 0 && /Our journey/.test(kept) && !/Old\./.test(kept) && !existsSync(path.join(sv, 'languages', 'en', 'subtitles.en.srt'))
    && /youtube\/subtitles\.en\.srt holds the video's own subtitles while videos\/v\/languages\/en\/ has none, so it is rewritten there, in place/.test(r.out) && !/0\.24\.0/.test(r.out), r.out + kept);
  // once languages/en/ has its own, that one is written, and youtube/'s is the older copy
  writeFileSync(path.join(sv, 'languages', 'en', 'subtitles.en.srt'), '1\n00:00:01,000 --> 00:00:02,000\nNew.\n');
  r = inSub(['srt', '--video', 'v', '--lang', 'en']);
  const ck = inSub(['check', '--video', 'v']);
  expect('srt and check: once languages/<code>/ has the video\'s own subtitles, youtube/\'s are named the older copy, to delete',
    r.code === 0 && /youtube\/subtitles\.en\.srt is an older copy/.test(r.out) && /Our journey/.test(readFileSync(path.join(sv, 'languages', 'en', 'subtitles.en.srt'), 'utf8'))
    && /warn\s+subtitles\.en\.srt\s+two copies/.test(ck.out), r.out + ck.out);

  // the fixes after the platform review (codex's and claude's), each in its own project
  const runIn = (dir: string, args: string[]) => { const p = Bun.spawnSync(['bun', SUBS, ...args], { cwd: dir, stdout: 'pipe', stderr: 'pipe' }); return { code: p.exitCode, out: p.stdout.toString() + p.stderr.toString() }; };
  const project = (name: string, duration: number, files: Record<string, string>) => {
    const dir = path.join(root, name);
    for (const [f, body] of Object.entries({ 'videos/v/video.json': JSON.stringify({ fps: 30, duration, audio: null }), ...files })) {
      mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
      writeFileSync(path.join(dir, f), body);
    }
    return dir;
  };
  const wordsOf = (...said: [string, number, number][]) => JSON.stringify({ lines: said.map(([text, t0, dur]) => ({ text, words: timed(text, t0, dur) })) });
  {
    // a stretch over before the narration starts (a short from a cold open) threw a TypeError; it has no subtitles,
    // and says so, and still takes a note for words on screen there. A file left from before is kept, named, to
    // delete if the stretch has no speech (codex's thirty-second review: no run that hears nothing removes a file, a
    // stretch's included; it was removed); deleted, the run says there are none (exit 0)
    const xp = project('fix-early', 12, { 'videos/v/data/words.json': wordsOf(['It starts late.', 5, 1.5]), 'out/early.srt': '1\n00:00:00,000 --> 00:00:01,000\nStale.\n' });
    const e1 = runIn(xp, ['--video', 'v', '--lang', 'en', '--from', '0', '--to', '2', '--out', 'out/early.srt']), e1kept = existsSync(path.join(xp, 'out', 'early.srt'));
    rmSync(path.join(xp, 'out', 'early.srt'), { force: true });
    const e1b = runIn(xp, ['--video', 'v', '--lang', 'en', '--from', '0', '--to', '2', '--out', 'out/early.srt']);
    expect('srt --from/--to: a stretch over before the first word has no subtitles and says so (it threw); a file from before is kept and named, to delete, nothing removed (exit 2); deleted, none (exit 0)',
      e1.code === 2 && e1kept && /nothing is heard in this stretch \(between 0\.00 s and 2\.00 s\), and there is no note there; out\/early\.srt holds captions from before, and nothing was removed: delete it yourself if this stretch has no speech, then run again/.test(e1.out)
      && e1b.code === 0 && /No subtitles between 0\.00 s and 2\.00 s: none of the narration is heard there/.test(e1b.out) && !existsSync(path.join(xp, 'out', 'early.srt')), e1.out + e1b.out);
    mkdirSync(path.join(xp, 'videos', 'v', 'languages', 'en'), { recursive: true });
    writeFileSync(path.join(xp, 'videos', 'v', 'languages', 'en', 'notes.tsv'), '0:00.5\t1.2\t[Title]\n');
    const e2 = runIn(xp, ['--video', 'v', '--lang', 'en', '--from', '0', '--to', '2', '--out', 'out/early.srt']);
    const early = existsSync(path.join(xp, 'out', 'early.srt')) ? readFileSync(path.join(xp, 'out', 'early.srt'), 'utf8') : '';
    expect('srt --from/--to: a note inside a stretch with no narration is still placed', e2.code === 0 && /^1\n00:00:00,500 --> 00:00:01,700\n\[Title\]\n/.test(early), e2.out + early);
  }
  {
    // nothing heard, the video's own subtitles in languages/en/ and an older copy in youtube/: both stay, named, exit 2
    // (codex's twelfth review: only languages/'s went, and check then took youtube/'s, from before, as the one to
    // upload; then both went, until a run that heard nothing for a wrong reason removed both uploads, review after
    // review: a whole-video run removes nothing now). check calls the one the upload reads stale; deleted, as the run
    // says to if the video has no speech now, check names neither
    const bp = project('fix-both-gone', 5, { 'videos/v/data/words.json': wordsOf(['Too late.', 6, 1]),
      'videos/v/languages/en/subtitles.en.srt': '1\n00:00:01,000 --> 00:00:02,000\nNew.\n', 'videos/v/youtube/subtitles.en.srt': '1\n00:00:01,000 --> 00:00:02,000\nOld.\n' });
    const now = path.join(bp, 'videos', 'v', 'languages', 'en', 'subtitles.en.srt'), before = path.join(bp, 'videos', 'v', 'youtube', 'subtitles.en.srt');
    // (a file of its own, --out: neither is touched)
    const b0 = runIn(bp, ['--video', 'v', '--lang', 'en', '--out', 'out/own.srt']);
    const kept = existsSync(now) && existsSync(before);
    const b1 = runIn(bp, ['--video', 'v', '--lang', 'en']);
    const checked = () => { const c = Bun.spawnSync(['bun', SCRIPT, 'check', '--video', 'v'], { cwd: bp, stdout: 'pipe', stderr: 'pipe' }); return c.stdout.toString() + c.stderr.toString(); };
    const cko = checked(), bothKept = existsSync(now) && existsSync(before);
    const both = () => { writeFileSync(now, '1\n00:00:01,000 --> 00:00:02,000\nNew.\n'); writeFileSync(before, '1\n00:00:01,000 --> 00:00:02,000\nOld.\n'); };
    rmSync(now); rmSync(before);
    const gone = checked();
    both();
    const bothNamed = /no subtitles written: none of the narration \(videos\/v\/data\/words\.json\) is heard in the video before its end[^\n]*\n  Nothing was removed: videos\/v\/languages\/en\/subtitles\.en\.srt \(the one its upload reads\) and videos\/v\/youtube\/subtitles\.en\.srt \(an older copy\) are still there\. If the video has no speech now, delete them yourself/;
    expect('srt: nothing heard removes nothing, exit 2: the video\'s own subtitles in languages/<code>/ and the older youtube/ copy both stay, named, to delete if the video has no speech now; check calls the first stale, and once both are deleted names neither',
      b0.code === 2 && /There is no subtitle file for it from before either/.test(b0.out) && kept && b1.code === 2 && bothKept && bothNamed.test(b1.out)
      && /warn +languages\/en\/subtitles\.en\.srt +stale: subtitles\.ts writes no subtitles for en now/.test(cko) && !/subtitles\.en\.srt/.test(gone), b0.out + b1.out + cko + gone);
    // codex's thirteenth review: an --out naming that file (its command, and the path spelled another way) is that
    // file, so the run is the one without --out: both stay, both named. A hard link to it as --out is a file of its
    // own: that name alone is named, both copies stay
    const named = ['videos/v/languages/en/subtitles.en.srt', path.join(bp, 'videos', 'v', 'youtube', '..', 'languages', 'en', 'subtitles.en.srt')].map((o) => {
      both();
      const x = runIn(bp, ['--video', 'v', '--lang', 'en', '--out', o]);
      return { ...x, kept: existsSync(now) && existsSync(before) };
    });
    expect('srt: nothing heard, with --out naming the language\'s own file (as given, or spelled another way), removes nothing and names it and the older youtube/ copy, as without --out',
      named.every((x) => x.code === 2 && x.kept && bothNamed.test(x.out)), named.map((x) => x.out).join('\n'));
    both();
    const linked = path.join(bp, 'out', 'linked.srt');
    mkdirSync(path.dirname(linked), { recursive: true });
    linkSync(now, linked);
    const hl = runIn(bp, ['--video', 'v', '--lang', 'en', '--out', 'out/linked.srt']);
    expect('srt: nothing heard, with --out a hard link to the language\'s own file: nothing removed, that name alone named, both copies stay',
      hl.code === 2 && existsSync(linked) && /New\./.test(readFileSync(now, 'utf8')) && /Old\./.test(readFileSync(before, 'utf8'))
      && /Nothing was removed: out\/linked\.srt \(the file --out names\) is still there\./.test(hl.out) && !/older copy/.test(hl.out), hl.out);
    rmSync(linked);
    // codex's twenty-fourth review: a hard link beside it in languages/en/, as --out with a letter in another case
    // (Backup.srt for backup.srt), was taken for the language's own file: the two names were one file, and the folder
    // didn't list "Backup.srt", so they were called one entry. Nothing heard, the run removed the older youtube/ copy;
    // heard, it called that copy one to delete. Which file an --out is, is told by its path now, never by what a name
    // there is: nothing heard, nothing is removed, that name alone named; heard, it alone is written; both copies stay,
    // neither named. (Codex's twenty-fifth: a folder that minds case, a case-sensitive Mac volume or a Windows folder
    // set so, holds Backup.srt apart from backup.srt: asked of the folder here, and there the run writes Backup.srt
    // alone, backup.srt kept)
    const words = path.join(bp, 'videos', 'v', 'data', 'words.json'), backup = path.join(path.dirname(now), 'backup.srt');
    const Backup = path.join(path.dirname(now), 'Backup.srt'), read = (f: string) => existsSync(f) ? readFileSync(f, 'utf8') : null;
    const bk = (w: string) => {
      both();
      writeFileSync(words, w);
      for (const f of [backup, Backup]) rmSync(f, { force: true });
      linkSync(now, backup);
      const aliased = existsSync(Backup);
      const x = runIn(bp, ['--video', 'v', '--lang', 'en', '--out', 'videos/v/languages/en/Backup.srt']);
      const [n, b, lower, upper] = [now, before, backup, Backup].map(read);
      return { ...x, aliased, kept: /New\./.test(n ?? '') && /Old\./.test(b ?? ''), lower, upper };
    };
    const bk0 = bk(wordsOf(['Too late.', 6, 1])), bk1 = bk(wordsOf(['Hello there.', 1, 1]));
    writeFileSync(words, wordsOf(['Too late.', 6, 1]));
    for (const f of [backup, Backup]) rmSync(f, { force: true });
    expect('srt: --out a hard link beside the language\'s own file, a letter in another case (Backup.srt for backup.srt), is a file of its own: nothing heard, nothing removed (exit 2), that name alone named; heard, it is written; both copies stay, neither named (where the folder minds case, Backup.srt alone, backup.srt kept)',
      bk0.code === 2 && bk1.code === 0 && [bk0, bk1].every((x) => x.kept && !/older copy|delete the other/.test(x.out))
      && (bk0.aliased ? /New\./.test(bk0.lower ?? '') && /Nothing was removed: videos\/v\/languages\/en\/Backup\.srt \(the file --out names\) is still there/.test(bk0.out)
        : /New\./.test(bk0.lower ?? '') && bk0.upper === null && /There is no subtitle file for it from before either/.test(bk0.out))
      && (bk1.aliased ? /Hello there\./.test(bk1.lower ?? '') : /New\./.test(bk1.lower ?? '') && /Hello there\./.test(bk1.upper ?? '')), bk0.out + bk1.out);
    // codex's twenty-fifth review: --out the language's own file with a letter in another case was taken for that
    // file, as Windows and macOS read case; but a folder may mind case (a case-sensitive Mac volume, a Windows folder
    // set so), and there videos/v/languages/en/Subtitles.en.srt is a file of its own: nothing heard, the run removed it
    // and the older youtube/ copy; heard, it called that copy one to delete. An --out is the video's own file only as
    // that is spelled now, every letter as it is, and one spelled otherwise only in case, a file there or not, a folder
    // too, is refused on either kind of folder, nothing changed
    const Own = path.join(path.dirname(now), 'Subtitles.en.srt'), EN = path.join(bp, 'videos', 'v', 'languages', 'EN');
    both();
    const apart = !existsSync(Own);
    const cs = (w: string, o: string) => {
      both();
      if (apart) writeFileSync(Own, '1\n00:00:01,000 --> 00:00:02,000\nOther.\n');
      writeFileSync(words, w);
      const x = runIn(bp, ['--video', 'v', '--lang', 'en', '--out', o]);
      return { ...x, kept: /New\./.test(read(now) ?? '') && /Old\./.test(read(before) ?? '') && (!apart || /Other\./.test(read(Own) ?? '') && !existsSync(EN)) };
    };
    const cases = [cs(wordsOf(['Too late.', 6, 1]), 'videos/v/languages/en/Subtitles.en.srt'), cs(wordsOf(['Hello there.', 1, 1]), 'videos/v/languages/en/Subtitles.en.srt'),
      cs(wordsOf(['Too late.', 6, 1]), 'videos/v/languages/EN/subtitles.en.srt'), cs(wordsOf(['Hello there.', 1, 1]), 'videos/v/languages/EN/subtitles.en.srt')];
    if (apart) for (const f of [Own, EN]) rmSync(f, { recursive: true, force: true }); // (where a run wrote there, the next starts clean)
    writeFileSync(words, wordsOf(['Too late.', 6, 1]));
    both();
    expect('srt: --out the language\'s own file spelled otherwise only in case (Subtitles.en.srt, languages/EN/), heard or not, is refused, a file there by that name or not: every file stays as it was',
      cases.every((x) => x.code === 2 && x.kept && /that reads like videos\/v\/languages\/en\/subtitles\.en\.srt, the video's own subtitles, but isn't spelled as it is: a letter in its path is in another case[^\n]*Nothing was changed: give --out exactly as videos\/v\/languages\/en\/subtitles\.en\.srt is spelled, or leave --out out/.test(x.out)),
      cases.map((x) => x.out).join('\n'));
    // codex's fifteenth review: only the older youtube/ copy there, and --out naming the language's own file: the older
    // copy, the one the upload reads then, is named as without --out (it stayed unnamed, and check took it as the one
    // to upload; then it went, as without --out; now nothing heard removes nothing), and check calls it stale. A file
    // of its own as --out leaves it unnamed
    rmSync(now);
    const leg = (o: string) => { writeFileSync(before, '1\n00:00:01,000 --> 00:00:02,000\nOld.\n'); const x = runIn(bp, ['--video', 'v', '--lang', 'en', '--out', o]); return { ...x, left: existsSync(before) }; };
    const lo = leg('out/own.srt'), ln = leg('videos/v/languages/en/subtitles.en.srt');
    const lco = checked();
    expect('srt: nothing heard, only the older youtube/ copy, and --out naming the language\'s own file: the older copy stays, named as the one the upload reads, exit 2; check calls it stale. Another --out leaves it unnamed',
      lo.code === 2 && lo.left && !/youtube\/subtitles/.test(lo.out) && ln.code === 2 && ln.left && !existsSync(now) && /warn +youtube\/subtitles\.en\.srt +stale: subtitles\.ts writes no subtitles for en now/.test(lco)
      && /Nothing was removed: videos\/v\/youtube\/subtitles\.en\.srt \(the one its upload reads while videos\/v\/languages\/en\/ has none\) is still there\. If the video has no speech now, delete it yourself/.test(ln.out),
      lo.out + ln.out + lco);
  }
  {
    // codex's sixteenth review: a destination through a linked folder, there or not yet (junctions on Windows, which
    // need no administrator; folder links elsewhere). (1) out/ a junction to the empty languages/en/: a stretch with
    // nothing heard, --out out/subtitles.en.srt, removed the video's only subtitles, youtube/subtitles.en.srt. It is
    // the whole video's file there, so the stretch is refused, and the file stays
    const old = '1\n00:00:01,000 --> 00:00:02,000\nHello there.\n';
    const sp = project('fix-stretch-link', 5, { 'videos/v/data/words.json': wordsOf(['Hello there.', 1, 1]), 'videos/v/youtube/subtitles.en.srt': old });
    mkdirSync(path.join(sp, 'videos', 'v', 'languages', 'en'), { recursive: true });
    symlinkSync(path.join(sp, 'videos', 'v', 'languages', 'en'), path.join(sp, 'out'), 'junction');
    const s1 = runIn(sp, ['--video', 'v', '--lang', 'en', '--from', '3', '--to', '4', '--out', 'out/subtitles.en.srt']);
    expect('srt --from/--to: --out through a linked folder to where the whole video\'s subtitles go, there or not, is refused, and the older youtube/ copy stays',
      s1.code === 2 && /--out out\/subtitles\.en\.srt: that is where a whole video's subtitles go \([^)]*; through a linked folder, it is videos\/v\/languages\/en\/subtitles\.en\.srt\)/.test(s1.out)
      && readFileSync(path.join(sp, 'videos', 'v', 'youtube', 'subtitles.en.srt'), 'utf8') === old && !existsSync(path.join(sp, 'videos', 'v', 'languages', 'en', 'subtitles.en.srt')), s1.out);
    // (2) only the older youtube/ copy, no languages/ folder, out/ a junction to videos/v: nothing heard, --out
    // out/languages/en/subtitles.en.srt reaches the language's own file, its folder not there yet. Left, the older
    // copy was taken as the one to upload; taken for that file, it went. Codex's twenty-fourth review: an --out was
    // taken for that file on less than its path (a hard link's other name, a name not there that may be one), and
    // took the only upload with it. It is that file only as that is spelled now, and one that is it by another
    // path is refused, nothing changed
    const mp = project('fix-missing-parent', 5, { 'videos/v/data/words.json': wordsOf(['Too late.', 6, 1]), 'videos/v/youtube/subtitles.en.srt': old });
    symlinkSync(path.join(mp, 'videos', 'v'), path.join(mp, 'out'), 'junction');
    const m1 = runIn(mp, ['--video', 'v', '--lang', 'en', '--out', 'out/languages/en/subtitles.en.srt']);
    const mc = Bun.spawnSync(['bun', SCRIPT, 'check', '--video', 'v'], { cwd: mp, stdout: 'pipe', stderr: 'pipe' });
    const mco = mc.stdout.toString() + mc.stderr.toString();
    expect('srt: nothing heard, --out through a linked folder to the language\'s own file whose folder isn\'t there yet: refused, the older youtube/ copy stays, nothing written',
      m1.code === 2 && existsSync(path.join(mp, 'videos', 'v', 'youtube', 'subtitles.en.srt')) && readFileSync(path.join(mp, 'videos', 'v', 'youtube', 'subtitles.en.srt'), 'utf8') === old && !existsSync(path.join(mp, 'videos', 'v', 'languages'))
      && /--out out\/languages\/en\/subtitles\.en\.srt: that is videos\/v\/languages\/en\/subtitles\.en\.srt, the video's own subtitles, by another path \(a linked folder, or an 8\.3 name, say\)\. Nothing was changed: give --out exactly as videos\/v\/languages\/en\/subtitles\.en\.srt is spelled/.test(m1.out),
      m1.out + mco);
  }
  {
    // codex's seventeenth review: the language's folder itself linked, videos/v/languages/en/ a junction to shared/ (a
    // 5 s video, its one word at 1-2 s). The whole video's subtitles went through it to shared/subtitles.en.srt; a
    // stretch with nothing heard, --out shared/subtitles.en.srt, removed them, and one with its word heard replaced
    // them (the folder was passed over: a junction's entry is no directory). Refused now by where the file really
    // goes: any file in a folder of a whole video's subtitles, linked or not, there or not
    const one = wordsOf(['Hello.', 1, 1]), linked = /\(shared\/ is that folder, linked\), where a whole video's subtitles go/;
    const jp = project('fix-linked-language', 5, { 'videos/v/data/words.json': one });
    mkdirSync(path.join(jp, 'shared'), { recursive: true });
    mkdirSync(path.join(jp, 'videos', 'v', 'languages'), { recursive: true });
    symlinkSync(path.join(jp, 'shared'), path.join(jp, 'videos', 'v', 'languages', 'en'), 'junction');
    const j0 = runIn(jp, ['--video', 'v', '--lang', 'en']);
    const whole = path.join(jp, 'shared', 'subtitles.en.srt'), body = existsSync(whole) ? readFileSync(whole, 'utf8') : '';
    const stretch = (out: string, from = '0.5', to = '2.5') => runIn(jp, ['--video', 'v', '--lang', 'en', '--from', from, '--to', to, '--out', out]);
    const [j1, j2, j3, j4, j5] = [stretch('shared/subtitles.en.srt', '3', '5'), stretch('shared/subtitles.en.srt'), stretch('shared/clip.srt'),
      stretch('videos/v/languages/en/clip.srt'), stretch('videos/v/shorts/s/en.srt')];
    expect('srt --from/--to: languages/en/ a junction to shared/: a stretch into shared/ (the whole video\'s file, heard or not, or another) or languages/en/ is refused, the whole video\'s file kept; a short\'s folder takes it',
      j0.code === 0 && /Hello\./.test(body) && [j1, j2, j3].every((x) => x.code === 2 && /--out shared\/[a-z.]+: that is in videos\/v\/languages\/en\/ /.test(x.out) && linked.test(x.out))
      && j4.code === 2 && /that is in videos\/v\/languages\/en\/, where a whole video's subtitles go/.test(j4.out)
      && readFileSync(whole, 'utf8') === body && readdirSync(path.join(jp, 'shared')).join() === 'subtitles.en.srt'
      && j5.code === 0 && /Hello\./.test(readFileSync(path.join(jp, 'videos', 'v', 'shorts', 's', 'en.srt'), 'utf8')), [j0, j1, j2, j3, j4, j5].map((x) => x.out).join('\n'));
    // (a translation's folder linked the same way, its stretch over the original voice: --on original)
    const tp = project('fix-linked-translation', 5, { 'videos/v/data/words.json': one, 'shared-es/narration.txt': 'Hola.\n' });
    mkdirSync(path.join(tp, 'videos', 'v', 'languages'), { recursive: true });
    symlinkSync(path.join(tp, 'shared-es'), path.join(tp, 'videos', 'v', 'languages', 'es'), 'junction');
    const t0 = runIn(tp, ['--video', 'v', '--lang', 'es']);
    const tw = path.join(tp, 'shared-es', 'subtitles.es.srt'), tb = existsSync(tw) ? readFileSync(tw, 'utf8') : '';
    const t1 = runIn(tp, ['--video', 'v', '--lang', 'es', '--on', 'original', '--from', '0.5', '--to', '2.5', '--out', 'shared-es/subtitles.es.srt']);
    expect('srt --from/--to --on original: languages/es/ a junction to shared-es/: the stretch to shared-es/subtitles.es.srt is refused, the whole video\'s Spanish kept',
      t0.code === 0 && /Hola\./.test(tb) && t1.code === 2 && /that is in videos\/v\/languages\/es\/ \(shared-es\/ is that folder, linked\)/.test(t1.out) && readFileSync(tw, 'utf8') === tb,
      t0.out + t1.out + tb);
    // (youtube/ a junction to a folder outside the project, where the video's own subtitles go while languages/en/
    // has none: a stretch there by the outside path, the file not there yet, is refused, as when it is there. The
    // whole video's run with nothing heard removed that older copy, the one that would be uploaded; since codex's
    // twentieth review a file is removed only when it is plainly the video's own, no link on its path: refused, the
    // link named, the file kept. Now a run that hears nothing removes nothing: exit 2, the file named with that link,
    // to leave as it is, never one to delete)
    const yp = project('fix-linked-youtube', 5, { 'videos/v/data/words.json': one }), ext = path.join(root, 'fix-linked-youtube-ext');
    mkdirSync(ext, { recursive: true });
    symlinkSync(ext, path.join(yp, 'videos', 'v', 'youtube'), 'junction');
    const y1 = runIn(yp, ['--video', 'v', '--lang', 'en', '--from', '0.5', '--to', '2.5', '--out', path.join(ext, 'subtitles.en.srt')]);
    const y1had = existsSync(path.join(ext, 'subtitles.en.srt'));
    const old = '1\n00:00:01,000 --> 00:00:02,000\nOld.\n';
    writeFileSync(path.join(ext, 'subtitles.en.srt'), old);
    const y2 = runIn(yp, ['--video', 'v', '--lang', 'en', '--from', '0.5', '--to', '2.5', '--out', path.join(ext, 'subtitles.en.srt')]);
    writeFileSync(path.join(yp, 'videos', 'v', 'data', 'words.json'), wordsOf(['Too late.', 6, 1]));
    const y3 = runIn(yp, ['--video', 'v', '--lang', 'en']);
    expect('srt: youtube/ a junction to a folder outside the project: a stretch to its subtitles.en.srt by that path, there or not, is refused; nothing heard, the whole video\'s run removes nothing (exit 2), the file named with the link',
      y1.code === 2 && /that is in videos\/v\/youtube\/ \(\.\.\/fix-linked-youtube-ext\/ is that folder, linked\)/.test(y1.out) && !y1had
      && y2.code === 2 && /a stretch goes to its own file/i.test(y2.out) && y3.code === 2 && readFileSync(path.join(ext, 'subtitles.en.srt'), 'utf8') === old
      && /Nothing was removed: videos\/v\/youtube\/subtitles\.en\.srt \(the one its upload reads while videos\/v\/languages\/en\/ has none\) is still there\. If the video has speech, [^\n]*\n  Leave videos\/v\/youtube\/subtitles\.en\.srt as it is: its path goes through videos\/v\/youtube, a link to \.\.\/fix-linked-youtube-ext \(undo that link, so it is this video's alone\)/.test(y3.out) && !/yourself/.test(y3.out),
      [y1, y2, y3].map((x) => x.out).join('\n'));
    // (languages/en/ a junction to youtube/, so the older copy and the language's own file are one: a run writes it,
    // and never calls it an older copy to delete)
    const lp = project('fix-linked-loop', 5, { 'videos/v/data/words.json': one });
    mkdirSync(path.join(lp, 'videos', 'v', 'youtube'), { recursive: true }); mkdirSync(path.join(lp, 'videos', 'v', 'languages'), { recursive: true });
    symlinkSync(path.join(lp, 'videos', 'v', 'youtube'), path.join(lp, 'videos', 'v', 'languages', 'en'), 'junction');
    const l1 = runIn(lp, ['--video', 'v', '--lang', 'en']);
    expect('srt: languages/en/ a junction to youtube/: the one file is written and never called an older copy to delete',
      l1.code === 0 && /Hello\./.test(readFileSync(path.join(lp, 'videos', 'v', 'youtube', 'subtitles.en.srt'), 'utf8')) && !/older copy|delete/.test(l1.out), l1.out);
    // (a junction to a folder not there yet, moved or never made: a stretch to where it leads is refused, since writing
    // there makes the folder and the file then the video's; youtube.ts check passes the junction over, not a stop)
    const gp = project('fix-linked-gone', 5, { 'videos/v/data/words.json': one, 'videos/v/youtube/title.txt': 'A title' });
    mkdirSync(path.join(gp, 'videos', 'v', 'languages'), { recursive: true });
    symlinkSync(path.join(gp, 'gone'), path.join(gp, 'videos', 'v', 'languages', 'en'), 'junction');
    const gc = Bun.spawnSync(['bun', SCRIPT, 'check', '--video', 'v'], { cwd: gp, stdout: 'pipe', stderr: 'pipe' });
    const g1 = runIn(gp, ['--video', 'v', '--lang', 'en', '--from', '0.5', '--to', '2.5', '--out', 'gone/subtitles.en.srt']);
    expect('srt --from/--to: languages/en/ a junction to a folder not there: the stretch to where it leads is refused, nothing made; check passes the junction over',
      g1.code === 2 && /that is in videos\/v\/languages\/en\/ \(gone\/ is that folder, linked\)/.test(g1.out) && !existsSync(path.join(gp, 'gone'))
      && gc.exitCode === 0 && !/ENOENT/.test(gc.stdout.toString() + gc.stderr.toString()), g1.out + gc.stdout.toString() + gc.stderr.toString());
    // (languages/ itself a junction to a folder outside the project: a stretch into a language's folder not there yet,
    // by the outside path, is refused as it is written under languages/)
    const pp = project('fix-linked-languages', 5, { 'videos/v/data/words.json': one }), extl = path.join(root, 'fix-linked-languages-ext');
    mkdirSync(extl, { recursive: true });
    symlinkSync(extl, path.join(pp, 'videos', 'v', 'languages'), 'junction');
    const p1 = runIn(pp, ['--video', 'v', '--lang', 'en', '--from', '0.5', '--to', '2.5', '--out', path.join(extl, 'fr', 'subtitles.fr.srt')]);
    expect('srt --from/--to: languages/ a junction to a folder outside: a stretch into a language\'s folder not there yet, by the outside path, is refused, nothing made',
      p1.code === 2 && /that is in videos\/v\/languages\/fr\/ \(\.\.\/fix-linked-languages-ext\/fr\/ is that folder, linked\)/.test(p1.out) && !existsSync(path.join(extl, 'fr')), p1.out);
  }
  {
    // codex's eighteenth review (1): the words folder reached through a link. data/ a junction to media/v/data/,
    // media/v/languages/en/ a junction to shared/, holding the only SRT: --words data/words.json, a stretch with
    // nothing heard to shared/subtitles.en.srt, removed it (the folders were looked for beside data/, as spelled), and
    // one with its word heard replaced it. The words folder counts where it really is too; and two rules need no
    // folder found: a stretch is never named subtitles.<code>.srt, nor goes in a folder holding one
    const one = wordsOf(['Hello.', 1, 1]), whole = '1\n00:00:01,000 --> 00:00:02,000\nHello.\n';
    const ap = path.join(root, 'fix-words-link');
    for (const d of ['media/v/data', 'media/v/languages', 'shared']) mkdirSync(path.join(ap, d), { recursive: true });
    writeFileSync(path.join(ap, 'media', 'v', 'data', 'words.json'), one);
    symlinkSync(path.join(ap, 'media', 'v', 'data'), path.join(ap, 'data'), 'junction');
    symlinkSync(path.join(ap, 'shared'), path.join(ap, 'media', 'v', 'languages', 'en'), 'junction');
    const via = (out: string, from = '0.5', to = '2.5') => runIn(ap, ['--words', 'data/words.json', '--lang', 'en', '--from', from, '--to', to, '--out', out]);
    const a1 = via('shared/clip.srt');
    writeFileSync(path.join(ap, 'shared', 'subtitles.en.srt'), whole);
    const [a2, a3] = [via('shared/subtitles.en.srt', '3', '4'), via('shared/subtitles.en.srt')];
    expect('srt --from/--to: --words through a linked folder: the language folders beside where it really is count, and the whole video\'s file there is kept',
      a1.code === 2 && /--out shared\/clip\.srt: that is in media\/v\/languages\/en\/ \(shared\/ is that folder, linked\)/.test(a1.out) && !existsSync(path.join(ap, 'shared', 'clip.srt'))
      && [a2, a3].every((x) => x.code === 2) && readFileSync(path.join(ap, 'shared', 'subtitles.en.srt'), 'utf8') === whole, [a1, a2, a3].map((x) => x.out).join('\n'));
    // (the name, wherever: out/ is no folder of a whole video's, and a stretch there named as theirs is refused, any
    // case; a folder holding a subtitles.<code>.srt takes no stretch, whatever its name)
    const np = project('fix-stretch-name', 5, { 'videos/v/data/words.json': one, 'upload/subtitles.en.srt': whole });
    const stretchTo = (out: string) => runIn(np, ['--video', 'v', '--lang', 'en', '--from', '0.5', '--to', '2.5', '--out', out]);
    const [n1, n2, n3, n4] = [stretchTo('out/subtitles.en.srt'), stretchTo('out/Subtitles.EN.srt'), stretchTo('upload/clip.srt'), stretchTo('videos/v/shorts/s/en.srt')];
    expect('srt --from/--to: never named subtitles.<code>.srt, in any folder or case, nor in a folder holding one; a short\'s folder takes it',
      [n1, n2].every((x) => x.code === 2 && /subtitles\.<code>\.srt is the name of a whole video's subtitles/.test(x.out)) && !existsSync(path.join(np, 'out'))
      && n3.code === 2 && /--out upload\/clip\.srt: its folder holds subtitles\.en\.srt, a whole video's subtitles by their name/.test(n3.out) && !existsSync(path.join(np, 'upload', 'clip.srt'))
      && readFileSync(path.join(np, 'upload', 'subtitles.en.srt'), 'utf8') === whole && n4.code === 0, [n1, n2, n3, n4].map((x) => x.out).join('\n'));
  }
  {
    // codex's eighteenth review (2): a 5 s video, its one word at 6-7 s, an older youtube/subtitles.en.srt with a
    // cue at 1-2 s, none in languages/en/, and languages/es/ a junction to youtube/. The run said there was nothing to
    // upload and left that file, which check took as the video's (the linked Spanish folder turned the cleanup off).
    // It was removed in place then; since codex's twentieth review a file is removed only when it is plainly the
    // video's own, and a link leading to a folder it is in, even the same video's, says it isn't: refused, the link
    // named, nothing changed (never a success with the stale file still the upload). Now no run that hears nothing
    // removes anything: exit 2, the file named with the link, to leave as it is (never under "delete it yourself")
    const late = wordsOf(['Too late.', 6, 1]), stale = '1\n00:00:01,000 --> 00:00:02,000\nStale.\n';
    const sp = project('fix-stale-linked-es', 5, { 'videos/v/data/words.json': late, 'videos/v/youtube/subtitles.en.srt': stale, 'videos/v/youtube/title.txt': 'A title' });
    mkdirSync(path.join(sp, 'videos', 'v', 'languages'), { recursive: true });
    symlinkSync(path.join(sp, 'videos', 'v', 'youtube'), path.join(sp, 'videos', 'v', 'languages', 'es'), 'junction');
    const s1 = runIn(sp, ['--video', 'v', '--lang', 'en']);
    expect('srt: nothing heard, the older youtube/ copy with a linked Spanish folder leading to its folder: exit 2, the file kept, named with the link',
      s1.code === 2 && readFileSync(path.join(sp, 'videos', 'v', 'youtube', 'subtitles.en.srt'), 'utf8') === stale
      && /Nothing was removed: videos\/v\/youtube\/subtitles\.en\.srt \(the one its upload reads while videos\/v\/languages\/en\/ has none\) is still there\. If the video has speech, [^\n]*\n  Leave videos\/v\/youtube\/subtitles\.en\.srt as it is: videos\/v\/languages\/es is a link to videos\/v\/youtube, a folder it is in, so it is read there too \(undo that link, so it is this video's alone\)/.test(s1.out)
      && !/yourself/.test(s1.out), s1.out);
    // (where it really is another video's file, videos/v/youtube/ a junction to videos/w/youtube/: not this run's to
    // remove, and left it would be uploaded as v's: exit 2, nothing changed, the file named as w's too, not v's to
    // delete. A run with its words heard writes languages/en/, which counts, and leaves w's file as it was)
    const xp = project('fix-stale-other-video', 5, { 'videos/v/data/words.json': late, 'videos/w/video.json': JSON.stringify({ fps: 30, duration: 5, audio: null }),
      'videos/w/youtube/subtitles.en.srt': stale });
    symlinkSync(path.join(xp, 'videos', 'w', 'youtube'), path.join(xp, 'videos', 'v', 'youtube'), 'junction');
    const x1 = runIn(xp, ['--video', 'v', '--lang', 'en']);
    writeFileSync(path.join(xp, 'videos', 'v', 'data', 'words.json'), wordsOf(['Hello.', 1, 1]));
    const x2 = runIn(xp, ['--video', 'v', '--lang', 'en']);
    expect('srt: nothing heard, the older youtube/ copy really another video\'s file: exit 2, nothing changed, both named, not this video\'s to delete; heard, languages/en/ is written and that file kept',
      x1.code === 2 && /videos\/v\/youtube\/subtitles\.en\.srt \(the one its upload reads while videos\/v\/languages\/en\/ has none\) is still there\. If the video has speech, [^\n]*\n  Leave videos\/v\/youtube\/subtitles\.en\.srt as it is: it is videos\/w's too: videos\/w\/youtube\/subtitles\.en\.srt, where its subtitles are read from \(videos\/v\/youtube\/ and videos\/w\/youtube\/ are one folder, through a link\), not this video's to delete/.test(x1.out)
      && !/yourself/.test(x1.out)
      && x2.code === 0 && existsSync(path.join(xp, 'videos', 'v', 'languages', 'en', 'subtitles.en.srt')) && readFileSync(path.join(xp, 'videos', 'w', 'youtube', 'subtitles.en.srt'), 'utf8') === stale
      && !/older copy/.test(x2.out), x1.out + x2.out);
  }
  {
    // codex's nineteenth review: one rule for every write and removal, claimedBy. A file another video's subtitles are
    // read from (its languages/<any>/, youtube/ or youtube/<any>/, where it really is, whatever the file's name or
    // code) is never written, rewritten or removed by a run for another. (1) videos/v/youtube/ a junction to
    // videos/w/languages/en-US/, holding w's only SRT, subtitles.en.srt: v's run with nothing heard removed it (only
    // w's en names were looked for)
    const late = wordsOf(['Too late.', 6, 1]), heard = wordsOf(['Hello.', 1, 1]), theirs = '1\n00:00:01,000 --> 00:00:02,000\nW speaks.\n';
    const wjson = JSON.stringify({ fps: 30, duration: 5, audio: null });
    const rp = project('fix-claimed-regional', 5, { 'videos/v/data/words.json': late, 'videos/w/video.json': wjson, 'videos/w/youtube/title.txt': 'W',
      'videos/w/languages/en-US/subtitles.en.srt': theirs });
    const rw = path.join(rp, 'videos', 'w', 'languages', 'en-US', 'subtitles.en.srt');
    symlinkSync(path.dirname(rw), path.join(rp, 'videos', 'v', 'youtube'), 'junction');
    const r1 = runIn(rp, ['--video', 'v', '--lang', 'en']), r1kept = existsSync(rw) && readFileSync(rw, 'utf8') === theirs;
    writeFileSync(path.join(rp, 'videos', 'v', 'data', 'words.json'), heard);
    const r2 = runIn(rp, ['--video', 'v', '--lang', 'en']);
    expect('srt: the older youtube/ copy is another video\'s file in a regional folder (languages/en-US/): nothing heard, exit 2, kept, w and the link named, not this video\'s to delete; heard, languages/en/ is written and w\'s file left, said',
      r1.code === 2 && r1kept && /it is videos\/w's too: videos\/w\/languages\/en-US\/subtitles\.en\.srt, where its subtitles are read from \(videos\/v\/youtube\/ and videos\/w\/languages\/en-US\/ are one folder, through a link\), not this video's to delete/.test(r1.out)
      && r2.code === 0 && /Hello\./.test(readFileSync(path.join(rp, 'videos', 'v', 'languages', 'en', 'subtitles.en.srt'), 'utf8')) && readFileSync(rw, 'utf8') === theirs
      && /note: videos\/v\/youtube\/subtitles\.en\.srt was left as it is: it is videos\/w's too/.test(r2.out) && !/delete/.test(r2.out), r1.out + r2.out);
    // (2) both videos/v/youtube/ and videos/v/languages/en/ junctions to videos/w/youtube/: the destination itself is
    // w's file, which a run with nothing heard removed and one with a word heard replaced with v's text. And an --out
    // naming w's file by its own path is refused as well
    const dp = project('fix-claimed-destination', 5, { 'videos/v/data/words.json': late, 'videos/w/video.json': wjson, 'videos/w/youtube/subtitles.en.srt': theirs });
    const dw = path.join(dp, 'videos', 'w', 'youtube', 'subtitles.en.srt');
    mkdirSync(path.join(dp, 'videos', 'v', 'languages'), { recursive: true });
    for (const l of ['youtube', path.join('languages', 'en')]) symlinkSync(path.dirname(dw), path.join(dp, 'videos', 'v', l), 'junction');
    const d1 = runIn(dp, ['--video', 'v', '--lang', 'en']), d1kept = existsSync(dw) && readFileSync(dw, 'utf8') === theirs;
    writeFileSync(path.join(dp, 'videos', 'v', 'data', 'words.json'), heard);
    const d2 = runIn(dp, ['--video', 'v', '--lang', 'en']), d2kept = existsSync(dw) && readFileSync(dw, 'utf8') === theirs;
    const d3 = runIn(dp, ['--video', 'v', '--lang', 'en', '--out', 'videos/w/youtube/subtitles.en.srt']);
    // (and words outside the videos, media beside them: never into a video's folder, --words writing none of a
    // project video's files (--video makes those); their own package, youtube/ in the folder they run from, takes them)
    mkdirSync(path.join(dp, 'media', 'data'), { recursive: true });
    writeFileSync(path.join(dp, 'media', 'data', 'words.json'), heard);
    const d4 = runIn(dp, ['--words', 'media/data/words.json', '--lang', 'en', '--out', 'videos/w/youtube/subtitles.en.srt']);
    const d5 = runIn(dp, ['--words', 'media/data/words.json', '--lang', 'en', '--out', 'youtube/subtitles.en.srt']);
    expect('srt: the destination is another video\'s file (languages/en/ and youtube/ linked to w\'s youtube/): refused with or without words heard, by w\'s own path, and for words outside it; w\'s file kept',
      [d1, d2, d3].every((x) => x.code === 2 && /never writes or removes another video's subtitles\. Nothing was changed/.test(x.out)) && d1kept && d2kept && readFileSync(dw, 'utf8') === theirs
      && d4.code === 2 && /--out videos\/w\/youtube\/subtitles\.en\.srt: that is in videos\/w\/, a project video's folder \(its subtitles: videos\/w\/youtube\/subtitles\.en\.srt\), and --words never writes or removes a project video's files\. Nothing was changed: run it with --video w in place of --words/.test(d4.out)
      && /videos\/v\/languages\/en\/subtitles\.en\.srt: that is videos\/w's too: videos\/w\/youtube\/subtitles\.en\.srt, where its subtitles are read from \(videos\/v\/languages\/en\/ and videos\/w\/youtube\/ are one folder, through a link\)/.test(d1.out)
      && /--out videos\/w\/youtube\/subtitles\.en\.srt: that is videos\/w's too: videos\/w\/youtube\/subtitles\.en\.srt, where its subtitles are read from, and/.test(d3.out)
      && d5.code === 0 && /Hello\./.test(readFileSync(path.join(dp, 'youtube', 'subtitles.en.srt'), 'utf8')),
      [d1, d2, d3, d4, d5].map((x) => x.out).join('\n'));
    // (3) the other way: videos/w/youtube/ a junction to videos/v/languages/en/, so w uploads v's file as its own. v's
    // run with a word heard rewrote it, and w's subtitles with it: refused, w's link and w named (the file is in v's
    // folder, and w reaches it through its link: what w reaches is w's)
    const ip = project('fix-claimed-incoming', 5, { 'videos/v/data/words.json': heard, 'videos/v/languages/en/subtitles.en.srt': theirs, 'videos/w/video.json': wjson });
    const iw = path.join(ip, 'videos', 'v', 'languages', 'en', 'subtitles.en.srt');
    symlinkSync(path.dirname(iw), path.join(ip, 'videos', 'w', 'youtube'), 'junction');
    const i1 = runIn(ip, ['--video', 'v', '--lang', 'en']);
    expect('srt: another video\'s youtube/ linked to this video\'s languages/en/: the file w uploads is not rewritten, w and the link named',
      i1.code === 2 && readFileSync(iw, 'utf8') === theirs
      && /is there from before[^\n]*but videos\/w\/youtube is a link to videos\/v\/languages\/en, a folder it is in, so it is read there too, as videos\/w's\. Nothing was changed: undo that link/.test(i1.out), i1.out);
  }
  {
    // codex's twentieth review: one more spelling of a link reached a file each round, so a run now replaces or
    // removes a file there from before only on proof that it is plainly this video's own: no link or junction on its
    // path, none among the videos' subtitle places (videos/<name>, their languages/ and youtube/, the entries and files
    // in those) leading to it or a folder it is in, and no other video's subtitles read from where it is. (1) words
    // through a link: videos/v/alt a junction to videos/w/alt, videos/w/youtube one to videos/v/youtube, which holds
    // the only SRT. --words videos/v/alt/words.json, nothing heard, removed it: the path counted v the run's own and
    // where the file really is counted w. Words in two videos' folders are refused (whose they are can't be told), and
    // the file is kept by either spelling
    const late = wordsOf(['Too late.', 6, 1]), heard = wordsOf(['Hello.', 1, 1]), shared = '1\n00:00:01,000 --> 00:00:02,000\nShared.\n';
    const wjson = JSON.stringify({ fps: 30, duration: 5, audio: null });
    const ap = project('fix-own-words-alias', 5, { 'videos/w/video.json': wjson, 'videos/w/alt/words.json': heard, 'videos/v/youtube/subtitles.en.srt': shared });
    const af = path.join(ap, 'videos', 'v', 'youtube', 'subtitles.en.srt');
    symlinkSync(path.join(ap, 'videos', 'w', 'alt'), path.join(ap, 'videos', 'v', 'alt'), 'junction');
    symlinkSync(path.join(ap, 'videos', 'v', 'youtube'), path.join(ap, 'videos', 'w', 'youtube'), 'junction');
    const aw = (words: string, extra: string[]) => runIn(ap, ['--words', words, '--lang', 'en', ...extra, '--out', 'videos/v/youtube/subtitles.en.srt']);
    const [a1, a2, a3] = [aw('videos/w/alt/words.json', ['--duration', '0.5']), aw('videos/v/alt/words.json', ['--duration', '0.5']), aw('videos/v/alt/words.json', [])];
    // (and videos/w/alt a junction to words outside the project: through w's folder they made w's files the run's
    // own, and a run with its word heard replaced w's only SRT, which the words' own path was refused)
    const op = project('fix-own-words-outside', 5, { 'videos/w/video.json': wjson, 'videos/w/youtube/subtitles.en.srt': shared }), ext = path.join(root, 'fix-own-words-outside-ext');
    mkdirSync(ext, { recursive: true });
    writeFileSync(path.join(ext, 'words.json'), heard);
    symlinkSync(ext, path.join(op, 'videos', 'w', 'alt'), 'junction');
    const o1 = runIn(op, ['--words', 'videos/w/alt/words.json', '--lang', 'en', '--out', 'videos/w/youtube/subtitles.en.srt']);
    expect('srt --words: words in two videos\' folders through a link are refused; the SRT another video reads through its link is kept by either spelling; words through one video\'s folder that are really outside make none of its files the run\'s',
      a1.code === 2 && a2.code === 2 && a3.code === 2 && readFileSync(af, 'utf8') === shared
      && /--words videos\/v\/alt\/words\.json: that path is in videos\/v\/ and the file is in videos\/w\/ \(videos\/v\/alt is a link to videos\/w\/alt\): two videos, so whose subtitles these are can't be told\. Nothing was written/.test(a2.out)
      && o1.code === 2 && readFileSync(path.join(op, 'videos', 'w', 'youtube', 'subtitles.en.srt'), 'utf8') === shared && /that is in videos\/w\/, a project video's folder[^\n]*run it with --video w in place of --words/.test(o1.out),
      [a1, a2, a3, o1].map((x) => x.out).join('\n'));
    // (2) another video's link to a folder above the file (here videos/w/languages/xx/ a junction to videos/v/, and
    // videos/v2 a junction to videos/v, the same video by another name): no other video's subtitle folder is where the
    // file is, so it wasn't counted theirs, and a run with nothing heard removed it. (What w reaches through its link
    // is w's now: the run is refused before it writes, the link and w named.) A file link in w's youtube/ to it
    // (codex's case: videos/w/youtube/subtitles.en.srt a file symlink to v's) is the same rule: run where links to
    // files can be made (Windows makes them only in developer mode)
    const above = (name: string, link: (p: string) => boolean | void) => {
      const p = project(name, 5, { 'videos/v/data/words.json': late, 'videos/v/youtube/subtitles.en.srt': shared, 'videos/w/video.json': wjson });
      if (link(p) === false) return undefined;
      const x = runIn(p, ['--video', 'v', '--lang', 'en']), f = path.join(p, 'videos', 'v', 'youtube', 'subtitles.en.srt');
      return { ...x, kept: existsSync(f) && readFileSync(f, 'utf8') === shared };
    };
    const b1 = above('fix-own-link-above', (p) => { mkdirSync(path.join(p, 'videos', 'w', 'languages'), { recursive: true }); symlinkSync(path.join(p, 'videos', 'v'), path.join(p, 'videos', 'w', 'languages', 'xx'), 'junction'); })!;
    const b2 = above('fix-own-video-alias', (p) => symlinkSync(path.join(p, 'videos', 'v'), path.join(p, 'videos', 'v2'), 'junction'))!;
    expect('srt: nothing heard, a link elsewhere among the videos leading to a folder the older copy is in: refused, the link named, the file kept',
      b1.code === 2 && b1.kept && /but videos\/w\/languages\/xx is a link to videos\/v, a folder it is in, so it is read there too, as videos\/w's\. Nothing was changed: undo that link/.test(b1.out)
      && b2.code === 2 && b2.kept && /but videos\/v2 is a link to videos\/v, a folder it is in/.test(b2.out), b1.out + b2.out);
    const b3 = above('fix-own-file-link', (p) => {
      mkdirSync(path.join(p, 'videos', 'w', 'youtube'), { recursive: true });
      try { symlinkSync(path.join(p, 'videos', 'v', 'youtube', 'subtitles.en.srt'), path.join(p, 'videos', 'w', 'youtube', 'subtitles.en.srt'), 'file'); }
      catch (e) { if ((e as { code?: string }).code === 'EPERM') return false; throw e; }
    });
    if (b3) expect('srt: nothing heard, another video\'s youtube/subtitles.en.srt a file link to the older copy: refused, the link named, the file kept',
      b3.code === 2 && b3.kept &&/but videos\/w\/youtube\/subtitles\.en\.srt is a link to videos\/v\/youtube\/subtitles\.en\.srt, so it is read there too/.test(b3.out), b3.out);
    else console.log('skip  srt: another video\'s file link to the older copy (this system makes no links to files: on Windows, developer mode)');
    // (3) the same video's own alias: youtube/en/ a junction to youtube/, the older copy the only one. A run with
    // nothing heard said there was nothing to upload, and the stale file stayed the upload. It is no plain file of the
    // video's to remove: exit 2, the file named with the link. With its word heard, languages/en/ is written, and the
    // older copy left
    const yp = project('fix-own-alias-youtube-en', 5, { 'videos/v/data/words.json': late, 'videos/v/youtube/subtitles.en.srt': shared });
    symlinkSync(path.join(yp, 'videos', 'v', 'youtube'), path.join(yp, 'videos', 'v', 'youtube', 'en'), 'junction');
    const y1 = runIn(yp, ['--video', 'v', '--lang', 'en']), y1kept = readFileSync(path.join(yp, 'videos', 'v', 'youtube', 'subtitles.en.srt'), 'utf8') === shared;
    writeFileSync(path.join(yp, 'videos', 'v', 'data', 'words.json'), heard);
    const y2 = runIn(yp, ['--video', 'v', '--lang', 'en']);
    expect('srt: youtube/en/ a junction to youtube/ in the same video: nothing heard, exit 2, the file named with the link, never a success with the stale file the upload; heard, languages/en/ written and the older copy left, said',
      y1.code === 2 && y1kept && /\n  Leave videos\/v\/youtube\/subtitles\.en\.srt as it is: videos\/v\/youtube\/en is a link to videos\/v\/youtube, a folder it is in, so it is read there too \(undo that link, so it is this video's alone\)/.test(y1.out) && !/yourself/.test(y1.out)
      && y2.code === 0 && /Hello\./.test(readFileSync(path.join(yp, 'videos', 'v', 'languages', 'en', 'subtitles.en.srt'), 'utf8')) && readFileSync(path.join(yp, 'videos', 'v', 'youtube', 'subtitles.en.srt'), 'utf8') === shared
      && /note: videos\/v\/youtube\/subtitles\.en\.srt was left as it is: videos\/v\/youtube\/en is a link to videos\/v\/youtube, a folder it is in/.test(y2.out), y1.out + y2.out);
  }
  {
    // codex's twenty-first review: the proof walked only the videos' subtitle places, and took a folder it couldn't
    // read for an empty one. It now walks every entry under each video, at any depth; a folder or an entry it can't
    // read is no proof, and the run stops; a link at the destination is refused; and --words writes nothing in a
    // project video's folder. (1) a short's folder linked between videos: videos/w/shorts/teaser a junction to
    // videos/v/shorts/teaser, which holds the only SRT. A stretch with nothing heard removed it, and one with its word
    // heard replaced it, through both paths
    const heard = wordsOf(['Hello.', 1, 1]), late = wordsOf(['Too late.', 6, 1]), orig = '1\n00:00:01,000 --> 00:00:02,000\nOriginal.\n';
    const recent = '1\n00:00:01,000 --> 00:00:02,000\nRecent.\n', wjson = JSON.stringify({ fps: 30, duration: 5, audio: null });
    const sp = project('fix-walk-shorts', 5, { 'videos/v/data/words.json': heard, 'videos/v/shorts/teaser/en.srt': orig, 'videos/w/video.json': wjson });
    const sf = path.join(sp, 'videos', 'v', 'shorts', 'teaser', 'en.srt');
    mkdirSync(path.join(sp, 'videos', 'w', 'shorts'), { recursive: true });
    symlinkSync(path.dirname(sf), path.join(sp, 'videos', 'w', 'shorts', 'teaser'), 'junction');
    const stretch = (from: string, to: string) => runIn(sp, ['--video', 'v', '--lang', 'en', '--from', from, '--to', to, '--vertical', '--out', 'videos/v/shorts/teaser/en.srt']);
    const s1 = stretch('3', '5'), s1kept = existsSync(sf) && readFileSync(sf, 'utf8') === orig;
    const s2 = stretch('0', '3'), s2kept = existsSync(sf) && readFileSync(sf, 'utf8') === orig;
    expect('srt --from/--to: another video\'s shorts/teaser/ a junction to this video\'s: the only SRT both read is neither removed (nothing heard) nor replaced (heard), w\'s link named',
      [s1, s2].every((x) => x.code === 2 && /but videos\/w\/shorts\/teaser is a link to videos\/v\/shorts\/teaser, a folder it is in, so it is read there too, as videos\/w's\. Nothing was changed: undo that link/.test(x.out)) && s1kept && s2kept,
      s1.out + s2.out);
    // (2) a folder the proof can't read: videos/w/languages/en a junction to videos/v/youtube/, which holds the only
    // SRT, and videos/w/languages/ unreadable. Taken for empty, the link was missed, and a run with nothing heard
    // removed the file through both paths. Now no proof: refused, the folder and the error named. (A folder made
    // unreadable to this user: its listing denied on Windows, mode 000 elsewhere; where that doesn't stop this user,
    // root, skipped)
    const readable = (d: string) => { if (process.platform === 'win32') Bun.spawnSync(['icacls', d, '/remove:d', process.env.USERNAME ?? '']); else chmodSync(d, 0o755); };
    const unreadable = (d: string) => {
      if (process.platform === 'win32') Bun.spawnSync(['icacls', d, '/deny', `${process.env.USERNAME}:(RD)`]);
      else chmodSync(d, 0);
      try { readdirSync(d); readable(d); return false; } catch { return true; }
    };
    const up = project('fix-walk-unread', 5, { 'videos/v/data/words.json': late, 'videos/v/youtube/subtitles.en.srt': orig, 'videos/w/video.json': wjson });
    const uf = path.join(up, 'videos', 'v', 'youtube', 'subtitles.en.srt'), ul = path.join(up, 'videos', 'w', 'languages');
    mkdirSync(ul, { recursive: true });
    symlinkSync(path.dirname(uf), path.join(ul, 'en'), 'junction');
    if (unreadable(ul)) {
      let u1 = { code: -1 as number | null, out: '' };
      try { u1 = runIn(up, ['--video', 'v', '--lang', 'en']); } finally { readable(ul); }
      expect('srt: a folder under the videos that can\'t be read (videos/w/languages/, holding a junction to the older copy\'s folder): nothing heard, refused, the folder and the error named, the file kept',
        u1.code === 2 && existsSync(uf) && readFileSync(uf, 'utf8') === orig
        && /whether it is can't be told: videos\/w\/languages couldn't be read \(E[A-Z]+: [^)]*\), and a link there could lead to it\. Nothing was changed: make that readable/.test(u1.out), u1.out);
    } else console.log('skip  srt: a folder the proof can\'t read (this user reads every folder: root)');
    // (3) words given by path write nothing in a project video's folder: the video's own words in a folder of their
    // own (data/export/words.json) took its files for the run's. With nothing heard it removed languages/en/'s
    // subtitles, which left the older youtube/ copy the upload; with a translation it rewrote the language's subtitles
    // over the original voice, where a dub placed for it is what is uploaded; through another video's link to
    // languages/en/ it removed the file that video reads; and a stretch went to a short's folder with none of the
    // project's checks. Refused, --video named
    const np = project('fix-words-project', 5, {
      'videos/v/data/words.json': late, 'videos/v/data/export/words.json': late, 'videos/w/video.json': wjson,
      'videos/v/languages/en/subtitles.en.srt': recent, 'videos/v/languages/en/en.srt': orig, 'videos/v/youtube/subtitles.en.srt': orig,
      'videos/v/languages/es/narration.txt': 'Demasiado tarde.\n', 'videos/v/languages/es/subtitles.es.srt': recent });
    mkdirSync(path.join(np, 'videos', 'w', 'shorts'), { recursive: true });
    symlinkSync(path.join(np, 'videos', 'v', 'languages', 'en'), path.join(np, 'videos', 'w', 'shorts', 'teaser'), 'junction');
    const nw = (lang: string, out: string, extra: string[] = []) => runIn(np, ['--words', 'videos/v/data/export/words.json', '--duration', '5', '--lang', lang, ...extra, '--out', out]);
    const n1 = nw('en', 'videos/v/languages/en/subtitles.en.srt');
    const n2 = nw('es', 'videos/v/languages/es/subtitles.es.srt', ['--translation', 'videos/v/languages/es/narration.txt', '--on', 'original']);
    const n3 = nw('en', 'videos/v/languages/en/en.srt');
    const n4 = nw('en', 'videos/v/shorts/s/en.srt', ['--from', '0', '--to', '3']);
    const nFiles = [['languages/en/subtitles.en.srt', recent], ['languages/en/en.srt', orig], ['youtube/subtitles.en.srt', orig], ['languages/es/subtitles.es.srt', recent]]
      .every(([f, body]) => existsSync(path.join(np, 'videos', 'v', f)) && readFileSync(path.join(np, 'videos', 'v', f), 'utf8') === body);
    const nSaid = (out: string, what: string) => new RegExp(`--out ${out.replace(/[./]/g, '\\$&')}: that is in videos/v/, a project video's folder \\(${what}: ${out.replace(/[./]/g, '\\$&')}\\), and --words never writes or removes a project video's files\\. Nothing was changed: run it with --video v in place of --words`);
    expect('srt --words: a project video\'s files are never written or removed by words given by path (its subtitles, a translation\'s, one another video reads through a link, a short\'s): refused, --video named, every file kept',
      [n1, n2, n3, n4].every((x) => x.code === 2) && nFiles && !existsSync(path.join(np, 'videos', 'v', 'shorts', 's', 'en.srt'))
      && nSaid('videos/v/languages/en/subtitles.en.srt', 'its subtitles').test(n1.out) && nSaid('videos/v/languages/es/subtitles.es.srt', 'its subtitles').test(n2.out) && /in place of --words and --translation/.test(n2.out)
      && nSaid('videos/v/languages/en/en.srt', 'its subtitles').test(n3.out) && nSaid('videos/v/shorts/s/en.srt', 'a file of its').test(n4.out),
      [n1, n2, n3, n4].map((x) => x.out).join('\n'));
    // (4) the destination itself a link: languages/en/subtitles.en.srt a junction to a place not there. Taken for no
    // file at all, the run wrote through it, or failed on it. A link there, to a place there or not, is refused
    const ep = project('fix-dest-link', 5, { 'videos/v/data/words.json': heard });
    const el = path.join(ep, 'videos', 'v', 'languages', 'en', 'subtitles.en.srt');
    mkdirSync(path.dirname(el), { recursive: true });
    symlinkSync(path.join(ep, 'elsewhere'), el, 'junction');
    const e1 = runIn(ep, ['--video', 'v', '--lang', 'en']);
    let eLink = false;
    try { eLink = lstatSync(el).isSymbolicLink(); } catch {}
    expect('srt: the destination itself a link (a junction to a place not there): refused, the link named, nothing written through it',
      e1.code === 2 && eLink && !existsSync(path.join(ep, 'elsewhere'))
      && /videos\/v\/languages\/en\/subtitles\.en\.srt is there from before[^\n]*but it is itself a link, to elsewhere \(not there\), so the run would write where that leads\. Nothing was changed: remove that link/.test(e1.out), e1.out);
    // (5) a link elsewhere to a destination not made yet: videos/w/youtube/subtitles.en.srt a file link to
    // videos/v/languages/en/subtitles.en.srt. The run made it, and w uploaded v's subtitles as its own. Refused, the link
    // named (run where links to files can be made)
    const fp = project('fix-dest-dangling', 5, { 'videos/v/data/words.json': heard, 'videos/w/video.json': wjson });
    mkdirSync(path.join(fp, 'videos', 'w', 'youtube'), { recursive: true });
    let fileLinks = true;
    try { symlinkSync(path.join(fp, 'videos', 'v', 'languages', 'en', 'subtitles.en.srt'), path.join(fp, 'videos', 'w', 'youtube', 'subtitles.en.srt'), 'file'); }
    catch (e) { if ((e as { code?: string }).code !== 'EPERM') throw e; fileLinks = false; }
    if (fileLinks) {
      const f1 = runIn(fp, ['--video', 'v', '--lang', 'en']);
      expect('srt: another video\'s file link to this video\'s subtitles not made yet: refused, the link named, nothing written',
        f1.code === 2 && !existsSync(path.join(fp, 'videos', 'v', 'languages', 'en', 'subtitles.en.srt'))
        && /isn't there yet[^\n]*but videos\/w\/youtube\/subtitles\.en\.srt is a link to videos\/v\/languages\/en\/subtitles\.en\.srt, so it is read there too/.test(f1.out), f1.out);
    } else console.log('skip  srt: a file link elsewhere to a destination not made yet (this system makes no links to files: on Windows, developer mode)');
    // codex's twenty-second review: chains of links that leave a video and come back. The walk took where a link led
    // and stopped there, so a link in that place went unseen: videos/w/languages/ a junction to shared/, and shared/en/
    // one to videos/v/youtube/, and a run for v with nothing heard removed both files, w's only upload with them;
    // shared/en/ to videos/v/languages/en/ had v's text replace w's; to outside/english/, words given by path removed
    // the file w uploads; and videos/w/languages/en/ a junction to elsewhere/alias, itself one to a v folder not made
    // yet, had a run for v write w's upload. Now a video's reach is every place its links lead to, and on through the
    // links there, each followed to the end: what w reaches is w's. And a loop of links ends, and a folder there that
    // can't be read is no proof
    const chain = (name: string, files: Record<string, string>, links: [string, string][]) => {
      const p = project(name, 5, { 'videos/w/video.json': wjson, ...files });
      mkdirSync(path.join(p, 'videos', 'w', 'youtube'), { recursive: true });
      for (const [l, to] of links) { mkdirSync(path.dirname(path.join(p, l)), { recursive: true }); symlinkSync(path.join(p, to), path.join(p, l), 'junction'); }
      return p;
    };
    const has = (p: string, f: string, body: string) => existsSync(path.join(p, f)) && readFileSync(path.join(p, f), 'utf8') === body;
    const cb = chain('fix-chain-back', { 'videos/v/data/words.json': late, 'videos/v/languages/en/subtitles.en.srt': recent, 'videos/v/youtube/subtitles.en.srt': orig },
      [['videos/w/languages', 'shared'], ['shared/en', 'videos/v/youtube']]);
    const cb1 = runIn(cb, ['--video', 'v', '--lang', 'en']);
    const cr = chain('fix-chain-replace', { 'videos/v/data/words.json': heard, 'videos/v/languages/en/subtitles.en.srt': recent },
      [['videos/w/languages', 'shared'], ['shared/en', 'videos/v/languages/en']]);
    const cr1 = runIn(cr, ['--video', 'v', '--lang', 'en']);
    const co = chain('fix-chain-outside', { 'media/data/words.json': late, 'outside/english/subtitles.en.srt': orig },
      [['videos/w/languages', 'shared'], ['shared/en', 'outside/english']]);
    const co1 = runIn(co, ['--words', 'media/data/words.json', '--duration', '5', '--lang', 'en', '--out', 'outside/english/subtitles.en.srt']);
    const cd = chain('fix-chain-dangling', { 'videos/v/data/words.json': heard }, [['elsewhere/alias', 'videos/v/languages/en'], ['videos/w/languages/en', 'elsewhere/alias']]);
    const cd1 = runIn(cd, ['--video', 'v', '--lang', 'en']);
    expect('srt: a chain of links out of another video and back (w\'s languages/ to shared/, shared/en/ to this video\'s youtube/ or languages/en/, or outside, or to a folder not made yet): nothing removed, replaced or written, w named',
      cb1.code === 2 && has(cb, 'videos/v/languages/en/subtitles.en.srt', recent) && has(cb, 'videos/v/youtube/subtitles.en.srt', orig)
      && /videos\/v\/youtube\/subtitles\.en\.srt \(an older copy\) are still there\. If the video has no speech now, delete videos\/v\/languages\/en\/subtitles\.en\.srt yourself;[^\n]*\n  Leave videos\/v\/youtube\/subtitles\.en\.srt as it is: videos\/w\/languages\/en is a link to videos\/v\/youtube, a folder it is in, so it is read there too, as videos\/w's \(undo that link, so it is this video's alone\)/.test(cb1.out)
      && cr1.code === 2 && has(cr, 'videos/v/languages/en/subtitles.en.srt', recent)
      && /videos\/v\/languages\/en\/subtitles\.en\.srt is there from before[^\n]*but videos\/w\/languages\/en is a link to videos\/v\/languages\/en, a folder it is in, so it is read there too, as videos\/w's\. Nothing was changed: undo that link/.test(cr1.out)
      && co1.code === 2 && has(co, 'outside/english/subtitles.en.srt', orig)
      && /--out outside\/english\/subtitles\.en\.srt: videos\/w\/languages\/en is a link to outside\/english, a folder it is in, so it is read there too, as videos\/w's, and --words never writes or removes a project video's files\. Nothing was changed: undo that link/.test(co1.out)
      && cd1.code === 2 && !existsSync(path.join(cd, 'videos', 'v', 'languages', 'en', 'subtitles.en.srt'))
      && /videos\/v\/languages\/en\/subtitles\.en\.srt isn't there yet[^\n]*but videos\/w\/languages\/en is a link to videos\/v\/languages\/en, a folder it is in, so it is read there too, as videos\/w's\. Nothing was changed: undo that link/.test(cd1.out),
      [cb1, cr1, co1, cd1].map((x) => x.out).join('\n'));
    // (three links on, and a loop: videos/w/languages/ to ring/a/, ring/a/next/ to ring/b/, ring/b/next/ back to
    // ring/a/, and ring/b/en/ to this video's youtube/)
    const cl = chain('fix-chain-ring', { 'videos/v/data/words.json': late, 'videos/v/youtube/subtitles.en.srt': orig },
      [['videos/w/languages', 'ring/a'], ['ring/a/next', 'ring/b'], ['ring/b/next', 'ring/a'], ['ring/b/en', 'videos/v/youtube']]);
    const cl1 = runIn(cl, ['--video', 'v', '--lang', 'en']);
    expect('srt: three links on from another video, through a loop of links, to the older copy\'s folder: the walk ends, nothing heard, exit 2, w\'s link named, the file kept',
      cl1.code === 2 && has(cl, 'videos/v/youtube/subtitles.en.srt', orig)
      && /\n  Leave videos\/v\/youtube\/subtitles\.en\.srt as it is: videos\/w\/languages\/next\/en is a link to videos\/v\/youtube, a folder it is in, so it is read there too, as videos\/w's \(undo that link, so it is this video's alone\)/.test(cl1.out) && !/yourself/.test(cl1.out), cl1.out);
    // (a folder that can't be read in a place a link leads to: videos/w/languages/ to shared/, and shared/locked/,
    // unreadable, holding a junction to the older copy's folder)
    const cu = chain('fix-chain-unread', { 'videos/v/data/words.json': late, 'videos/v/youtube/subtitles.en.srt': orig },
      [['videos/w/languages', 'shared'], ['shared/locked/en', 'videos/v/youtube']]);
    const cuLocked = path.join(cu, 'shared', 'locked');
    if (unreadable(cuLocked)) {
      let cu1 = { code: -1 as number | null, out: '' };
      try { cu1 = runIn(cu, ['--video', 'v', '--lang', 'en']); } finally { readable(cuLocked); }
      expect('srt: a folder that can\'t be read where another video\'s link leads: nothing heard, refused, the folder by that video\'s path and the error named, the file kept',
        cu1.code === 2 && has(cu, 'videos/v/youtube/subtitles.en.srt', orig)
        && /whether it is can't be told: videos\/w\/languages\/locked couldn't be read \(E[A-Z]+: [^)]*\), and a link there could lead to it\. Nothing was changed: make that readable/.test(cu1.out), cu1.out);
    } else console.log('skip  srt: a folder the proof can\'t read where a link leads (this user reads every folder: root)');
    // codex's twenty-third review: folders told apart by their folded names. videos/w/shorts/teaser/k/ (empty) and
    // videos/w/shorts/teaser/K/ (the Kelvin sign, U+212A), two folders on Windows, are one name to toLowerCase: the
    // walk read k and took K for it, so K/captions, a junction to this video's short, went unseen, and a stretch with
    // nothing heard removed the only SRT both read. And the same junction to youtube/: a run with nothing heard removed
    // both copies. Now a folder is told by what it is (device and file number), never by its name. (Where this file
    // system makes the two one folder, skipped)
    const kelvin = (name: string, to: string, files: Record<string, string>) => {
      const p = project(name, 5, { 'videos/w/video.json': wjson, ...files }), t = path.join(p, 'videos', 'w', 'shorts', 'teaser');
      mkdirSync(path.join(t, 'k'), { recursive: true });
      mkdirSync(path.join(t, '\u212A'), { recursive: true });
      if (readdirSync(t).length !== 2) return undefined;
      symlinkSync(path.join(p, to), path.join(t, '\u212A', 'captions'), 'junction');
      return p;
    };
    const kp = kelvin('fix-kelvin-short', 'videos/v/shorts/teaser', { 'videos/v/data/words.json': heard, 'videos/v/shorts/teaser/en.srt': orig });
    const ky = kelvin('fix-kelvin-youtube', 'videos/v/youtube', { 'videos/v/data/words.json': late, 'videos/v/languages/en/subtitles.en.srt': recent, 'videos/v/youtube/subtitles.en.srt': orig });
    if (kp && ky) {
      const k1 = runIn(kp, ['--video', 'v', '--lang', 'en', '--from', '3', '--to', '5', '--vertical', '--out', 'videos/v/shorts/teaser/en.srt']);
      const k2 = runIn(ky, ['--video', 'v', '--lang', 'en']);
      const kLink = (to: string) => new RegExp(`(but|as it is:) videos/w/shorts/teaser/\u212A/captions is a link to ${to.replace(/[./]/g, '\\$&')}, a folder it is in, so it is read there too, as videos/w's`);
      expect('srt: two folders whose names fold alike (k and the Kelvin sign) are both read: a junction in the second to this video\'s short, or to youtube/, is seen, and nothing heard removes nothing, the link named',
        k1.code === 2 && has(kp, 'videos/v/shorts/teaser/en.srt', orig) && kLink('videos/v/shorts/teaser').test(k1.out)
        && k2.code === 2 && has(ky, 'videos/v/youtube/subtitles.en.srt', orig) && has(ky, 'videos/v/languages/en/subtitles.en.srt', recent) && kLink('videos/v/youtube').test(k2.out)
        && /delete videos\/v\/languages\/en\/subtitles\.en\.srt yourself/.test(k2.out),
        k1.out + k2.out);
    } else console.log('skip  srt: two folders whose names fold alike (this file system makes k and the Kelvin sign one folder)');
    // and outside that walk: whether the run writes the video's own file was asked of the paths' folded names. An
    // --out in videos/v/languages/sK/ (the Kelvin sign), a folder of its own beside languages/sk/, was taken for the
    // video's own file: with nothing heard the run removed the older youtube/ copy and said it was done, and the file
    // from before in languages/sk/, the one uploaded, stayed with words never heard; heard, it wrote the other folder
    // and called the older copy one to delete. Told by what each folder is now, and an --out that only reads like
    // that file is refused, nothing changed. (Where this file system makes the two one folder, skipped)
    const kOut = (name: string, words: string, current: boolean) => {
      const p = project(name, 5, { 'videos/v/data/words.json': words, 'videos/v/youtube/subtitles.sk.srt': orig, ...(current ? { 'videos/v/languages/sk/subtitles.sk.srt': recent } : {}) });
      const l = path.join(p, 'videos', 'v', 'languages');
      mkdirSync(path.join(l, 'sk'), { recursive: true });
      mkdirSync(path.join(l, 's\u212A'), { recursive: true });
      if (readdirSync(l).length !== 2) return undefined;
      const r = runIn(p, ['--video', 'v', '--lang', 'sk', '--out', 'videos/v/languages/s\u212A/subtitles.sk.srt']);
      return { ...r, kept: has(p, 'videos/v/youtube/subtitles.sk.srt', orig) && (!current || has(p, 'videos/v/languages/sk/subtitles.sk.srt', recent)) && readdirSync(path.join(l, 's\u212A')).length === 0 };
    };
    const ko = [kOut('fix-kelvin-out-heard', heard, true), kOut('fix-kelvin-out-none', late, true), kOut('fix-kelvin-out-fresh', late, false)];
    if (ko.every(Boolean)) expect('srt: an --out in a folder beside the language\'s whose name only reads like it (the Kelvin sign) is no run for the video\'s own file: refused, heard or not, nothing removed or written',
      ko.every((x) => x!.code === 2 && x!.kept && /--out videos\/v\/languages\/s\u212A\/subtitles\.sk\.srt: that reads like videos\/v\/languages\/sk\/subtitles\.sk\.srt, the video's own subtitles, but isn't spelled as it is[^\n]*Nothing was changed/.test(x!.out)),
      ko.map((x) => x!.out).join('\n'));
    else console.log('skip  srt: an --out whose folder only reads like the language\'s (this file system makes k and the Kelvin sign one folder)');
    // codex's twenty-fourth review: with the folders not there, a name that only reads like the language's own file
    // was taken for it (it may become that file, so it counted as one): --out videos/v/languages/en/ſubtitles.en.srt
    // (the long s), nothing heard, removed the only upload, youtube/subtitles.en.srt, and heard, wrote the other name
    // and called the upload one to delete; so did languages/ıs/ (dotless i), and languages/sK/ (the Kelvin sign) with
    // both folders missing. An --out is the video's own file only as that is spelled now, and one that only reads like
    // it is refused, its folders there or not: nothing written or removed
    const lookAlike = ([['en', 'videos/v/languages/en/\u017Fubtitles.en.srt'], ['is', 'videos/v/languages/\u0131s/subtitles.is.srt'], ['sk', 'videos/v/languages/s\u212A/subtitles.sk.srt']] as const)
      .flatMap(([c, o], i) => [heard, late].map((w, j) => {
        const p = project(`fix-look-alike-${i}-${j}`, 5, { 'videos/v/data/words.json': w, [`videos/v/youtube/subtitles.${c}.srt`]: orig });
        return { ...runIn(p, ['--video', 'v', '--lang', c, '--out', o]), c, kept: has(p, `videos/v/youtube/subtitles.${c}.srt`, orig) && !existsSync(path.join(p, 'videos', 'v', 'languages')) };
      }));
    expect('srt: an --out that only reads like the language\'s own file, its folders not there (the long s, dotless i, the Kelvin sign), is refused, heard or not: the only upload stays, nothing written',
      lookAlike.every((x) => x.code === 2 && x.kept && new RegExp(`that reads like videos/v/languages/${x.c}/subtitles\\.${x.c}\\.srt, the video's own subtitles, but isn't spelled as it is[^\\n]*Nothing was changed`).test(x.out)),
      lookAlike.map((x) => x.out).join('\n'));
    // (and the language's own file by its 8.3 name, another name the file system gives it: that file by another path,
    // refused as a linked folder is, never a file of its own that would take the video's own subtitles with it. Where
    // this volume makes no 8.3 names, skipped)
    const sn = project('fix-short-name', 5, { 'videos/v/data/words.json': late, 'videos/v/languages/en/subtitles.en.srt': recent, 'videos/v/youtube/subtitles.en.srt': orig });
    if (existsSync(path.join(sn, 'videos', 'v', 'languages', 'en', 'SUBTIT~1.SRT'))) {
      const s1 = runIn(sn, ['--video', 'v', '--lang', 'en', '--out', 'videos/v/languages/en/SUBTIT~1.SRT']);
      expect('srt: --out the language\'s own file by its 8.3 name is that file by another path: refused, both copies stay',
        s1.code === 2 && has(sn, 'videos/v/languages/en/subtitles.en.srt', recent) && has(sn, 'videos/v/youtube/subtitles.en.srt', orig)
        && /--out videos\/v\/languages\/en\/SUBTIT~1\.SRT: that is videos\/v\/languages\/en\/subtitles\.en\.srt, the video's own subtitles, by another path/.test(s1.out), s1.out);
    } else console.log('skip  srt: an 8.3 name for the language\'s own file (this volume makes none)');
    // and two names of one link in two folders (a hard link to a link), its text relative, lead where each folder
    // takes them: videos/v/a/b/alias.srt to a/youtube/'s file, videos/v/z/alias.srt to the older copy. Told apart by
    // the link's own file number, the second was never met, and nothing heard removed the older copy it leads to.
    // Each link is told by its folder and its name there now. (Where no link to a file, or no hard link to one, can be
    // made, skipped: on Windows, through an adapter that reports placeholders as links, it failed before and passes)
    const hp = project('fix-hard-linked-link', 5, { 'videos/v/data/words.json': late, 'videos/v/languages/en/subtitles.en.srt': recent,
      'videos/v/youtube/subtitles.en.srt': orig, 'videos/v/a/youtube/subtitles.en.srt': '1\n00:00:01,000 --> 00:00:02,000\nThird.\n' });
    const [ha, hz] = ['a/b', 'z'].map((d) => path.join(hp, 'videos', 'v', d, 'alias.srt'));
    let twins = false;
    try {
      for (const f of [ha, hz]) mkdirSync(path.dirname(f), { recursive: true });
      symlinkSync(path.join('..', 'youtube', 'subtitles.en.srt'), ha, 'file');
      linkSync(ha, hz);
      twins = lstatSync(hz).isSymbolicLink() && lstatSync(ha).ino === lstatSync(hz).ino && readFileSync(hz, 'utf8') === orig;
    } catch {}
    if (twins) {
      const h1 = runIn(hp, ['--video', 'v', '--lang', 'en']);
      expect('srt: nothing heard, a link\'s second name in another folder leading to the older copy (a hard link to a relative link) is seen: refused, both copies stay, that name said',
        h1.code === 2 && has(hp, 'videos/v/youtube/subtitles.en.srt', orig) && has(hp, 'videos/v/languages/en/subtitles.en.srt', recent)
        && /but videos\/v\/z\/alias\.srt is a link to videos\/v\/youtube\/subtitles\.en\.srt, so it is read there too/.test(h1.out), h1.out);
    } else console.log('skip  srt: two names of one link in two folders (this system makes no link to a file, or no hard link to one: on Windows, developer mode)');
    // (a link to the file itself, said as one: its own path and the file's, never "one folder" nor a folder to unlink.
    // A file link can't be made on Windows without developer mode, so the wording is asked of linkSaid directly)
    const { linkSaid } = await import(SUBS);
    const lp = (p: string) => path.join(root, 'p', p), lrel = (p: string) => path.relative(path.join(root, 'p'), p).replace(/\\/g, '/');
    const say = (w: object) => typeof linkSaid === 'function' ? linkSaid(w, lrel) : 'no linkSaid';
    const saidFile = say({ claim: { video: lp('videos/w'), folder: lp('videos/w/youtube'), name: 'subtitles.en.srt' }, link: lp('videos/w/youtube/subtitles.en.srt'), to: lp('outside/actual.srt'), file: true });
    const saidFolder = say({ claim: { video: lp('videos/w'), folder: lp('videos/w/languages/en') }, link: lp('videos/w/languages/en'), to: lp('videos/v/youtube'), file: false });
    const saidPlain = say({ link: lp('videos/v2'), to: lp('videos/v'), file: false });
    expect('srt: a link that has a file read elsewhere is said by its own path: to this file itself, or to a folder it is in, and whose it is',
      saidFile === 'videos/w/youtube/subtitles.en.srt is a link to outside/actual.srt, so it is read there too, as videos/w\'s'
      && saidFolder === 'videos/w/languages/en is a link to videos/v/youtube, a folder it is in, so it is read there too, as videos/w\'s'
      && saidPlain === 'videos/v2 is a link to videos/v, a folder it is in, so it is read there too', [saidFile, saidFolder, saidPlain].join('\n'));
  }
  {
    // a translated excerpt over the original voice showed words across a silence: two sentences 0-1 s and 10-11 s
    // translated as one, a stretch 3-7 s held "primero y lo" (codex's review)
    const sp = project('fix-silence', 15, {
      'videos/v/data/words.json': JSON.stringify({ lines: [{ text: 'This comes first. And this comes later.', words: [...timed('This comes first.', 0, 1), ...timed('And this comes later.', 10, 1)] }] }),
      'videos/v/languages/es/narration.txt': 'Esto viene primero y lo otro viene después.\n' });
    const s1 = runIn(sp, ['--video', 'v', '--lang', 'es', '--on', 'original', '--from', '3', '--to', '7', '--out', 'out/silence.srt']);
    expect('srt --on original: a stretch of the original\'s silence shows none of its translation',
      s1.code === 0 && !existsSync(path.join(sp, 'out', 'silence.srt')) && /No subtitles between 3\.00 s and 7\.00 s/.test(s1.out), s1.out);
    const s2 = runIn(sp, ['--video', 'v', '--lang', 'es']);
    const whole = path.join(sp, 'videos', 'v', 'languages', 'es', 'subtitles.es.srt');
    const span2 = s2.code === 0 ? ends(whole) : [];
    expect('srt: a paragraph whose sentences don\'t match the original\'s is spread over its speech, never over a pause of a second or more, and said',
      s2.code === 0 && span2.length >= 2 && span2.every(([a, z]) => z <= 3 || a >= 9) && cues(whole).flatMap((x) => x.lines).join(' ') === 'Esto viene primero y lo otro viene después.'
      && /spread over its original line's speech by length/.test(s2.out), s2.out + JSON.stringify(span2));
    const s3 = runIn(sp, ['--video', 'v', '--lang', 'es', '--on', 'original', '--from', '0.5', '--to', '10.5', '--out', 'out/cut.srt']);
    // (codex's twelfth review, 7: the stretch plays it in part, so the run stops, nothing written, the paragraph named
    // with what is heard of it, and how to split it)
    expect('srt --on original: a stretch that cuts such a paragraph stops the run (exit 2, nothing written), names it taken whole with what is heard of it and where all of it runs, and says to split it',
      s3.code === 2 && !existsSync(path.join(sp, 'out', 'cut.srt'))
      && /"Esto viene primero y lo otro viene después\." \(paragraph 1, taken whole: its sentences don't match the original's one for one\) at 0\.50 s: the video plays "\.\.\. comes first\. And this \.\.\." of "This comes first\. And this comes later\."; all of it runs from 0\.00 s to 10\.97 s in the video/.test(s3.out)
      && /split it into the original's sentences, one for one/.test(s3.out), s3.out);
    // a sentence that matches, whose original pauses under a second: a stretch inside the pause shows nothing of it
    const pp = project('fix-pause', 5, {
      'videos/v/data/words.json': JSON.stringify({ lines: [{ text: 'Hello there.', words: [{ w: 'Hello', start: 0, end: 0.3 }, { w: 'there.', start: 0.9, end: 1.2 }] }] }),
      'videos/v/languages/es/narration.txt': 'Hola a todos.\n' });
    const s4 = runIn(pp, ['--video', 'v', '--lang', 'es', '--on', 'original', '--from', '0.4', '--to', '0.8', '--out', 'out/pause.srt']);
    expect('srt --on original: a translated sentence shows only where its original is heard inside the stretch',
      s4.code === 0 && !existsSync(path.join(pp, 'out', 'pause.srt')), s4.out);
  }
  {
    // a missing translation under another language's name: the words file's declared language (align.py transcribe)
    // and the dub's job are read; a short English text asked for as French was written as subtitles.fr.srt
    const dp = project('fix-declared', 10, {
      'videos/v/data/words.json': JSON.stringify({ source: { kind: 'transcript', language: 'en' }, lines: [{ text: 'Our garden blooms.', words: timed('Our garden blooms.', 1, 2) }] }),
      'videos/j/video.json': JSON.stringify({ fps: 30, duration: 10, audio: null }),
      'videos/j/data/words.json': wordsOf(['Our garden blooms.', 1, 2]), 'videos/j/dub/job.json': JSON.stringify({ from: 'en', languages: {} }) });
    const d1 = runIn(dp, ['--video', 'v', '--lang', 'fr']), noFr = !existsSync(path.join(dp, 'videos', 'v', 'languages', 'fr', 'subtitles.fr.srt'));
    const d2 = runIn(dp, ['--video', 'v', '--lang', 'fr', '--own']), d3 = runIn(dp, ['--video', 'v', '--lang', 'en']);
    const d4 = runIn(dp, ['--video', 'j', '--lang', 'fr']), d5 = runIn(dp, ['--words', 'videos/v/data/words.json', '--lang', 'fr', '--out', 'out/fr.srt']);
    expect('srt: a language the narration is declared not to be in (source.language, the dub\'s job) is refused without a translation; --own overrides',
      d1.code === 2 && /the narration is in en \(videos\/v\/data\/words\.json's source\.language\), not fr/.test(d1.out) && noFr
      && d2.code === 0 && d3.code === 0 && d4.code === 2 && /the narration is in en \(videos\/j\/dub\/job\.json's "from"\)/.test(d4.out)
      && d5.code === 2 && /the narration is in en/.test(d5.out), [d1, d2, d3, d4, d5].map((x) => x.out).join('\n'));
  }
  {
    // a narration in each of the 16 preset languages, asked for as itself, is never refused; Portuguese asked for as
    // Spanish is (claude's review: common Portuguese passed as es), and Spanish asked for as Portuguese
    const OWN: Record<string, string> = {
      es: 'Cuando miramos el mar desde la orilla, parece que no tiene fin. Pero bajo las olas hay montañas, valles y ríos de agua fría que se mueven muy despacio.',
      en: 'When we look at the sea from the shore, it seems to have no end. But under the waves there are mountains, valleys and rivers of cold water that move very slowly.',
      pt: 'Quando a gente olha para o mar da praia, parece que ele não tem fim. Mas debaixo das ondas existem montanhas, vales e rios de água fria que se movem muito devagar.',
      hi: 'जब हम किनारे से समुद्र को देखते हैं, तो लगता है कि इसका कोई अंत नहीं है। लेकिन लहरों के नीचे पहाड़, घाटियाँ और ठंडे पानी की नदियाँ हैं जो बहुत धीरे-धीरे चलती हैं।',
      ar: 'عندما ننظر إلى البحر من الشاطئ، يبدو وكأنه بلا نهاية. لكن تحت الأمواج توجد جبال ووديان وأنهار من الماء البارد تتحرك ببطء شديد.',
      fr: "Quand on regarde la mer depuis le rivage, elle semble ne pas avoir de fin. Mais sous les vagues, il y a des montagnes, des vallées et des rivières d'eau froide qui se déplacent très lentement.",
      de: 'Wenn wir vom Ufer aus auf das Meer schauen, scheint es kein Ende zu haben. Aber unter den Wellen gibt es Berge, Täler und Flüsse aus kaltem Wasser, die sich sehr langsam bewegen.',
      ru: 'Когда мы смотрим на море с берега, кажется, что у него нет конца. Но под волнами есть горы, долины и реки холодной воды, которые движутся очень медленно.',
      ja: '岸から海を眺めると、終わりがないように見えます。 でも波の下には、山や谷、そしてとてもゆっくり動く冷たい水の川があります。',
      id: 'Ketika kita melihat laut dari pantai, laut itu seperti tidak ada ujungnya. Tetapi di bawah ombak ada gunung, lembah, dan sungai air dingin yang bergerak sangat lambat.',
      bn: 'যখন আমরা তীর থেকে সমুদ্রের দিকে তাকাই, মনে হয় এর কোনো শেষ নেই। কিন্তু ঢেউয়ের নিচে আছে পাহাড়, উপত্যকা আর ঠান্ডা জলের নদী, যা খুব ধীরে চলে।',
      tr: 'Kıyıdan denize baktığımızda, sanki hiç sonu yokmuş gibi görünür. Ama dalgaların altında dağlar, vadiler ve çok yavaş hareket eden soğuk su nehirleri vardır.',
      it: 'Quando guardiamo il mare dalla riva, sembra che non abbia fine. Ma sotto le onde ci sono montagne, valli e fiumi di acqua fredda che si muovono molto lentamente.',
      ko: '해안에서 바다를 바라보면 끝이 없는 것처럼 보입니다. 하지만 파도 아래에는 산과 계곡, 그리고 아주 천천히 움직이는 차가운 물의 강이 있습니다.',
      vi: 'Khi chúng ta nhìn biển từ bờ, nó dường như không có điểm kết thúc. Nhưng dưới những con sóng là những ngọn núi, thung lũng và dòng sông nước lạnh chuyển động rất chậm.',
      zh: '当我们从岸边望向大海时，它似乎没有尽头。 但在海浪之下，有山脉、山谷和缓慢流动的冷水河流。',
    };
    // (more of the two, as narrations say things: the ones the review saw pass, with few of the words they share)
    const PT = [OWN.pt, 'Nossa viagem começa aqui, a cem quilômetros acima da Terra. Esta é a borda do espaço. As cores vêm de fotos reais tiradas por muitos satélites ao longo de anos.',
      'A primeira vez que alguém viu uma célula foi com um microscópio feito à mão. Hoje sabemos que cada uma guarda milhões de peças que trabalham juntas para mantê-la viva.',
      'Se você já se perguntou por que o céu é azul, a resposta está na luz que vem do sol e se espalha pelo ar. Por isso, ao meio-dia, a cor parece mais forte do que no fim da tarde.',
      'Imagine uma cidade construída sobre um lago. Para chegar a cada casa era preciso atravessar pontes de madeira, e para comer bastava pescar pela janela.',
      'O Claude Code é uma ferramenta que roda no terminal. Você escreve o que quer, e ele lê o projeto, edita os arquivos e roda os testes.'];
    const ES = [OWN.es, 'Nuestro viaje empieza aquí, a cien kilómetros sobre la Tierra. Este es el borde del espacio. Los colores vienen de fotos reales tomadas por muchos satélites durante años.',
      'La primera vez que alguien vio una célula fue con un microscopio hecho a mano. Hoy sabemos que cada una guarda millones de piezas que trabajan juntas para mantenerla viva.',
      'Imagina una ciudad construida sobre un lago. Para llegar a cada casa había que cruzar puentes de madera, y para comer bastaba con pescar desde la ventana.',
      'Claude Code es una herramienta que funciona en la terminal. Tú escribes lo que quieres, y él lee el proyecto, edita los archivos y ejecuta las pruebas.'];
    const lp = path.join(root, 'fix-langs');
    mkdirSync(lp, { recursive: true });
    const asked = (text: string, code: string, name: string) => {
      writeFileSync(path.join(lp, `${name}.json`), wordsOf([text, 1, 8]));
      return runIn(lp, ['--words', `${name}.json`, '--lang', code, '--out', `out/${name}.${code}.srt`]);
    };
    const refusedOwn = Object.entries(OWN).map(([code, text]) => [code, asked(text, code, code)] as const).filter(([, x]) => x.code !== 0);
    expect('srt: a narration in each of the 16 preset languages, asked for in its own, is never refused', Object.keys(OWN).length === 16 && !refusedOwn.length,
      refusedOwn.map(([c, x]) => `${c}: ${x.out}`).join('\n'));
    const ptAsEs = PT.map((t, i) => asked(t, 'es', `pt${i}`)).filter((x) => !(x.code === 2 && /reads as pt, not es/.test(x.out)));
    const esAsPt = ES.map((t, i) => asked(t, 'pt', `es${i}`)).filter((x) => !(x.code === 2 && /reads as es, not pt/.test(x.out)));
    const esAsEs = ES.map((t, i) => asked(t, 'es', `es${i}`)).filter((x) => x.code !== 0);
    expect('srt: Portuguese asked for as Spanish is refused, and Spanish as Portuguese; Spanish as itself passes',
      !ptAsEs.length && !esAsPt.length && !esAsEs.length, [...ptAsEs, ...esAsPt, ...esAsEs].map((x) => x.out).join('\n'));
    // (in-process, every Latin-letter text asked for as each other Latin-letter language of the preset: read as its own)
    const { readsAs } = await import(SUBS);
    const LATIN = ['es', 'en', 'pt', 'fr', 'de', 'id', 'tr', 'it', 'vi'];
    const wrong: string[] = [];
    for (const [l, ts] of [...LATIN.map((l) => [l, [OWN[l]]] as const), ['pt', PT] as const, ['es', ES] as const])
      for (const t of ts) for (const w of LATIN) { const as = readsAs(t, w); if (w === l ? as !== undefined : as !== l) wrong.push(`${l} asked as ${w}: ${as}`); }
    // (and a narration in another script asked for as a Latin-letter language, or Japanese asked for as Chinese)
    for (const [l, w, want] of [['ru', 'es', 'a language in Cyrillic letters'], ['ja', 'zh', 'ja'], ['zh', 'en', 'zh'], ['ko', 'pt', 'ko']] as const)
      if (readsAs(OWN[l], w) !== want) wrong.push(`${l} asked as ${w}: ${readsAs(OWN[l], w)}`);
    expect('srt: each Latin-letter preset language read as itself and not as another; another script named', !wrong.length, wrong.join('\n'));
  }
  {
    // WebVTT reads < as a tag and & as an entity: the text's own are escaped (claude's review: "<3" and "[for i < n]")
    const vp = project('fix-vtt', 10, { 'videos/v/data/words.json': wordsOf(['R&D teams test if x <3 works.', 1, 3]), 'videos/v/languages/en/notes.tsv': '0:06\t2\t[for i < n]\n' });
    const v1 = runIn(vp, ['--video', 'v', '--lang', 'en', '--out', 'out/en.vtt']), v2 = runIn(vp, ['--video', 'v', '--lang', 'en', '--out', 'out/en.srt']);
    const vtt = v1.code === 0 ? readFileSync(path.join(vp, 'out', 'en.vtt'), 'utf8') : '', srt = v2.code === 0 ? readFileSync(path.join(vp, 'out', 'en.srt'), 'utf8') : '';
    const text = vtt.split('\n').filter((l) => l && l !== 'WEBVTT' && !/^\d+$/.test(l) && !/-->/.test(l));
    expect('srt --out <file.vtt>: &, < and > in the text written as &amp;, &lt; and &gt; (SubRip as written)',
      /R&amp;D/.test(vtt) && /x &lt;3/.test(vtt) && /\[for i &lt; n\]/.test(vtt) && text.every((l) => !/[<>]|&(?!amp;|lt;|gt;)/.test(l)) && /R&D/.test(srt) && /x <3/.test(srt), v1.out + vtt + srt);
  }
  {
    // Thai writes no space between words: its lines break between them, and --vertical's are short enough for the
    // box (claude's review: a 32-character phrase stayed on one line, some 922 px wide)
    const tp = path.join(root, 'fix-thai');
    mkdirSync(tp, { recursive: true });
    const th = 'แล้วนักเรียนคนหนึ่งก็พบคำตอบในบ่ายวันเดียว ทุกคนในห้องจึงยิ้มออกมาพร้อมกัน';
    writeFileSync(path.join(tp, 'th.json'), wordsOf([th, 1, 6]));
    const t1 = runIn(tp, ['--words', 'th.json', '--lang', 'th', '--vertical', '--out', 'out/th.srt']);
    const tc = t1.code === 0 ? cues(path.join(tp, 'out', 'th.srt')) : [];
    expect('srt --vertical: Thai lines break between its words, 16 at most, and keep every word',
      tc.length > 0 && tc.every((x) => x.lines.length <= 2 && x.lines.every((l) => g(l, 'th') <= 16)) && tc.flatMap((x) => x.lines).join('').replace(/\s/g, '') === th.replace(/\s/g, ''), t1.out + JSON.stringify(tc));
    // (Netflix's Thai guide: 35 a line, without tone marks and the vowels above or below, which graphemes leave out)
    // (timed word by word, as an aligner or a dub's placement gives them, with nothing about spaces: Thai puts none
    // between words, so the subtitles have none)
    const long = 'แล้วนักเรียนคนหนึ่งก็พบคำตอบในบ่ายวันเดียวและทุกคนในห้องจึงยิ้มออกมาพร้อมกันอย่างมีความสุข';
    const pieces = [...new Intl.Segmenter('th', { granularity: 'word' }).segment(long)].map((x) => x.segment);
    writeFileSync(path.join(tp, 'th-long.json'), JSON.stringify({ lines: [{ text: long, start: 1, end: 7,
      words: pieces.map((w, i) => ({ w, start: 1 + 6 * i / pieces.length, end: 1 + 6 * (i + 0.9) / pieces.length })) }] }));
    const t2 = runIn(tp, ['--words', 'th-long.json', '--lang', 'th', '--out', 'out/th-wide.srt']);
    const wc = t2.code === 0 ? cues(path.join(tp, 'out', 'th-wide.srt')) : [];
    const longest = Math.max(0, ...wc.flatMap((x) => x.lines.map((l) => g(l, 'th'))));
    expect('srt: Thai lines of 35 graphemes at most (Netflix\'s Thai guide), not 42', wc.length > 0 && longest <= 35 && longest > 16, t2.out + JSON.stringify(wc));
    expect('srt: Thai words timed one by one are joined with no space between them, every word kept',
      wc.length > 0 && wc.every((x) => x.lines.every((l) => !/\s/.test(l))) && wc.flatMap((x) => x.lines).join('') === long, JSON.stringify(wc));
    // (a phrase of 39 graphemes: one line at 42, two at 35)
    const mid = 'แล้วนักเรียนคนหนึ่งก็พบคำตอบในบ่ายวันเดียวและทุกคน';
    const mp = [...new Intl.Segmenter('th', { granularity: 'word' }).segment(mid)].map((x) => x.segment);
    writeFileSync(path.join(tp, 'th-mid.json'), JSON.stringify({ lines: [{ text: mid, start: 1, end: 4,
      words: mp.map((w, i) => ({ w, start: 1 + 3 * i / mp.length, end: 1 + 3 * (i + 0.9) / mp.length })) }] }));
    const t3 = runIn(tp, ['--words', 'th-mid.json', '--lang', 'th', '--out', 'out/th-mid.srt']);
    const mc = t3.code === 0 ? cues(path.join(tp, 'out', 'th-mid.srt')) : [];
    expect('srt: a 39-grapheme Thai phrase takes two lines of at most 35', g(mid, 'th') > 35 && mc.length === 1 && mc[0]!.lines.length === 2 && mc[0]!.lines.every((l) => g(l, 'th') <= 35), JSON.stringify(mc));
    // (an English narration asked for as Khmer, Lao or Burmese with no translation is refused, as for Thai)
    writeFileSync(path.join(tp, 'en.json'), wordsOf(['The snow melts away before the morning comes to the valley.', 1, 5]));
    for (const code of ['km', 'lo', 'my']) {
      const r = runIn(tp, ['--words', 'en.json', '--lang', code, '--out', `out/${code}.srt`]);
      expect(`srt: English words asked for as ${code} with no translation are refused`, r.code === 2 && !existsSync(path.join(tp, 'out', `${code}.srt`)), r.out);
    }
  }
  {
    // a translation made again in languages/es/ while its notes stayed in the older youtube/es/: read there, and
    // said (claude's review: the on-screen note's subtitle went without a word)
    const nt = 'Hello there. Count down now.';
    const np = project('fix-notes', 12, { 'videos/v/data/words.json': wordsOf([nt, 1, 3]), 'videos/v/youtube/es/narration.txt': 'Hola a todos. Cuenta atrás ahora.\n',
      'videos/v/youtube/es/notes.tsv': '0:07\t2\t[Cuenta: 3, 2, 1]\n', 'videos/v/languages/es/narration.txt': 'Hola a todos. Cuenta atrás ahora.\n' });
    const n1 = runIn(np, ['--video', 'v', '--lang', 'es']);
    const ns = n1.code === 0 ? readFileSync(path.join(np, 'videos', 'v', 'languages', 'es', 'subtitles.es.srt'), 'utf8') : '';
    expect('srt: languages/<code>/ with no notes.tsv reads the older youtube/<code>/notes.tsv, and says so',
      /\[Cuenta: 3, 2, 1\]/.test(ns) && /videos\/v\/languages\/es\/ has no notes\.tsv: read the older videos\/v\/youtube\/es\/notes\.tsv/.test(n1.out), n1.out + ns);
    // codex's review of 67f81dd (6): notes written for another translation (youtube/es/narration.txt a different
    // text) went into the new one's subtitles; left out now, and said. Notes in a youtube/es/ with no narration.txt
    // are left out too for a translation, and read for the video's own language
    const op = project('fix-notes-other', 12, { 'videos/v/data/words.json': wordsOf([nt, 1, 3]), 'videos/v/youtube/es/narration.txt': 'Hola. Cuenta ahora.\n',
      'videos/v/youtube/es/notes.tsv': '0:07\t2\t[Cuenta: 3, 2, 1]\n', 'videos/v/languages/es/narration.txt': 'Buenas a todos. Contamos ya.\n',
      'videos/v/youtube/en/notes.tsv': '0:07\t2\t[Count: 3, 2, 1]\n' });
    const o1 = runIn(op, ['--video', 'v', '--lang', 'es']);
    const os1 = o1.code === 0 ? readFileSync(path.join(op, 'videos', 'v', 'languages', 'es', 'subtitles.es.srt'), 'utf8') : '';
    rmSync(path.join(op, 'videos', 'v', 'youtube', 'es', 'narration.txt'));
    const o2 = runIn(op, ['--video', 'v', '--lang', 'es']);
    const os2 = o2.code === 0 ? readFileSync(path.join(op, 'videos', 'v', 'languages', 'es', 'subtitles.es.srt'), 'utf8') : '';
    const o3 = runIn(op, ['--video', 'v', '--lang', 'en']);
    const os3 = o3.code === 0 ? readFileSync(path.join(op, 'videos', 'v', 'languages', 'en', 'subtitles.en.srt'), 'utf8') : '';
    expect('srt: older youtube/<code>/notes.tsv written for another translation (or none named) is left out, and said; the video\'s own language still reads it',
      /Buenas a todos/.test(os1) && !/Cuenta: 3/.test(os1) && /youtube\/es\/notes\.tsv not read: it was written for another translation/.test(o1.out)
      && /Buenas a todos/.test(os2) && !/Cuenta: 3/.test(os2) && /youtube\/es\/notes\.tsv not read: nothing in videos\/v\/youtube\/es\/ says which translation/.test(o2.out)
      && /\[Count: 3, 2, 1\]/.test(os3) && /read the older videos\/v\/youtube\/en\/notes\.tsv/.test(o3.out), [o1.out, os1, o2.out, os2, o3.out, os3].join('\n'));
  }
  {
    // codex's review of 67f81dd (2): subtitles.ts could remove or replace what it reads. A silent stretch with --out
    // naming the words file removed it; a stretch with --out naming the video's whole-video file replaced it
    const said = 'It starts late. And then it goes on.';
    const fp = project('fix-outs', 20, { 'videos/v/data/words.json': wordsOf([said, 5, 4]), 'words.json': wordsOf([said, 5, 4]),
      'videos/v/languages/en/subtitles.en.srt': '1\n00:00:05,000 --> 00:00:09,000\nWhole.\n', 'videos/v/youtube/subtitles.en.srt': '1\n00:00:05,000 --> 00:00:09,000\nWhole.\n',
      'videos/w/video.json': JSON.stringify({ fps: 30, duration: 20, audio: null }), 'videos/w/languages/en/subtitles.en.srt': '1\n00:00:05,000 --> 00:00:09,000\nWhole.\n',
      'notes.srt': '0:01\t2\t[Title]\n' });
    const wordsBody = readFileSync(path.join(fp, 'words.json'), 'utf8');
    const f1 = runIn(fp, ['--words', 'words.json', '--lang', 'en', '--from', '2', '--to', '4', '--out', 'words.json']);
    const f2 = runIn(fp, ['--words', 'words.json', '--lang', 'en', '--out', 'out/x.txt']);
    expect('srt: --out names a .srt or .vtt file (a silent stretch with --out words.json removed the words)',
      f1.code === 2 && f2.code === 2 && /ends in \.srt \(SubRip\) or \.vtt/.test(f1.out + f2.out) && readFileSync(path.join(fp, 'words.json'), 'utf8') === wordsBody && !existsSync(path.join(fp, 'out', 'x.txt')), f1.out + f2.out);
    // (the same file by another name: a hard link, and another case where the folder takes it as one, as Windows and
    // macOS do unless a folder is set to mind case: asked of the folder)
    writeFileSync(path.join(fp, 'words.json'), wordsBody); // (back, where a run removed it)
    linkSync(path.join(fp, 'words.json'), path.join(fp, 'linked.srt'));
    const f3 = runIn(fp, ['--words', 'words.json', '--lang', 'en', '--out', 'linked.srt']);
    const f4 = runIn(fp, ['--words', 'words.json', '--lang', 'en', '--from', '2', '--to', '4', '--out', 'linked.srt']);
    const f5 = runIn(fp, ['--words', 'words.json', '--lang', 'en', '--notes', 'notes.srt', '--out', existsSync(path.join(fp, 'NOTES.srt')) ? 'NOTES.srt' : 'notes.srt']);
    expect('srt: --out is never a file the run reads, by its path or as the same file by another name (a hard link, another case)',
      f3.code === 2 && /that is the timed words \(words\.json, the same file by another name\), which this run reads/.test(f3.out) && f4.code === 2 && existsSync(path.join(fp, 'linked.srt'))
      && readFileSync(path.join(fp, 'words.json'), 'utf8') === wordsBody && f5.code === 2 && /that is the notes/.test(f5.out) && readFileSync(path.join(fp, 'notes.srt'), 'utf8') === '0:01\t2\t[Title]\n', [f3, f4, f5].map((x) => x.out).join('\n'));
    const whole = ['videos/v/languages/en/subtitles.en.srt', 'videos/v/youtube/subtitles.en.srt', 'videos/w/languages/en/subtitles.en.srt'];
    const f6 = whole.map((o) => runIn(fp, ['--video', 'v', '--lang', 'en', '--from', '4', '--to', '8', '--out', o]));
    expect('srt --from/--to: --out may not name a whole video\'s subtitles, of this video or any other (a stretch replaced them)',
      f6.every((x) => x.code === 2 && /a stretch goes to its own file/i.test(x.out)) && whole.every((o) => /Whole\./.test(readFileSync(path.join(fp, o), 'utf8'))), f6.map((x) => x.out).join('\n'));
    // a translation whose dub is placed: its whole-video file follows the dub, so --on original may not write it
    const es = ['Empieza tarde. Y luego sigue.'];
    mkdirSync(path.join(fp, 'videos', 'v', 'dub', 'es', 'data'), { recursive: true });
    for (const d of ['youtube', 'languages']) mkdirSync(path.join(fp, 'videos', 'v', d, 'es'), { recursive: true });
    writeFileSync(path.join(fp, 'videos', 'v', 'languages', 'es', 'narration.txt'), es[0] + '\n');
    writeFileSync(path.join(fp, 'videos', 'v', 'dub', 'es', 'data', 'words-placed.json'), JSON.stringify({ source: { paragraphs: es }, lines: [{ words: timed(es[0], 5, 4) }] }));
    const dubbed = runIn(fp, ['--video', 'v', '--lang', 'es']);
    const esFile = path.join(fp, 'videos', 'v', 'languages', 'es', 'subtitles.es.srt'), esBody = existsSync(esFile) ? readFileSync(esFile, 'utf8') : '';
    const f7 = ['videos/v/languages/es/subtitles.es.srt', 'videos/v/youtube/es/subtitles.es.srt'].map((o) => runIn(fp, ['--video', 'v', '--lang', 'es', '--on', 'original', '--out', o]));
    const f8 = runIn(fp, ['--video', 'v', '--lang', 'es', '--on', 'original', '--out', 'out/es-original.srt']);
    expect('srt --on original over a placed dub: --out may not name the language\'s whole-video file, and says which file it would have replaced',
      dubbed.code === 0 && /timed on its dubbed voice/.test(dubbed.out) && f7[0].code === 2 && /would replace videos\/v\/languages\/es\/subtitles\.es\.srt, the whole video's es subtitles, which follow the dubbed voice/.test(f7[0].out)
      && f7[1].code === 2 && /would replace videos\/v\/youtube\/es\/subtitles\.es\.srt/.test(f7[1].out) && readFileSync(esFile, 'utf8') === esBody && !existsSync(path.join(fp, 'videos', 'v', 'youtube', 'es', 'subtitles.es.srt'))
      && f8.code === 0 && existsSync(path.join(fp, 'out', 'es-original.srt')), [dubbed, ...f7, f8].map((x) => x.out).join('\n'));
  }
  {
    // codex's review of 67f81dd (8), and its fourth review of 0d503d1 (1): a segment of video.json playing the file the
    // words were timed on (by its path, there, or its audioSha256) from another time than its own puts them where it
    // plays them (at + t - from), and a segment of another file (intro.wav) is left aside
    const take = Buffer.from('a stand-in for a recorded take');
    const sha = new Bun.CryptoHasher('sha256').update(take).digest('hex');
    const sp = project('fix-segments', 20, {
      'videos/v/data/words.json': JSON.stringify({ audio: 'audio/narration.wav', lines: [{ text: 'Hello there.', words: timed('Hello there.', 1, 1) }] }),
      'videos/v/audio/narration.wav': 'a stand-in for v\'s narration', 'videos/v/audio/intro.wav': 'a stand-in for v\'s intro',
      'videos/s/video.json': JSON.stringify({ fps: 30, audio: [{ file: 'audio/take.wav', at: 2, from: 0.5, dur: 10 }] }),
      'videos/s/data/words.json': JSON.stringify({ audioSha256: sha, lines: [{ text: 'Hello there.', words: timed('Hello there.', 1, 1) }] }),
      'videos/z/video.json': JSON.stringify({ fps: 30, audio: [{ file: 'audio/narration.wav', at: 0, dur: 10 }] }),
      'videos/z/audio/narration.wav': 'a stand-in for z\'s narration',
      'videos/z/data/words.json': JSON.stringify({ audio: 'audio/narration.wav', lines: [{ text: 'Hello there.', words: timed('Hello there.', 1, 1) }] }) });
    writeFileSync(path.join(sp, 'videos', 'v', 'video.json'), JSON.stringify({ fps: 30, audio: [{ file: 'audio/intro.wav', at: 0, dur: 3 }, { file: 'audio/narration.wav', at: 3, from: 0, dur: 10 }] }));
    mkdirSync(path.join(sp, 'videos', 's', 'audio'), { recursive: true });
    writeFileSync(path.join(sp, 'videos', 's', 'audio', 'take.wav'), take);
    const g1 = runIn(sp, ['--video', 'v', '--lang', 'en']), g2 = runIn(sp, ['--video', 'v', '--lang', 'en', '--from', '0.5', '--to', '6', '--out', 'out/v.srt']);
    const g3 = runIn(sp, ['--video', 's', '--lang', 'en']), g4 = runIn(sp, ['--video', 'z', '--lang', 'en']);
    const first = (v: string, f = path.join(sp, 'videos', v, 'languages', 'en', 'subtitles.en.srt')) => existsSync(f) ? /^1\n(\S+) -->/.exec(readFileSync(f, 'utf8'))?.[1] : undefined;
    const vs = first('v'), v2 = first('', path.join(sp, 'out', 'v.srt'));
    const how = (f: string) => new RegExp(`videos/\\w/data/words\\.json \\(on ${f}, the file they were timed on, heard where video\\.json's segments play it\\)`);
    expect('srt: a segment of video.json playing the words\' file from another time (by its path, there, or its audioSha256) puts them where it plays them, another file\'s left aside',
      g1.code === 0 && vs === '00:00:04,000' && how('audio/narration\\.wav').test(g1.out) && g2.code === 0 && v2 === '00:00:03,500'
      && g3.code === 0 && first('s') === '00:00:02,500' && how('audio/take\\.wav').test(g3.out) && g4.code === 0 && first('z') === '00:00:01,000'
      && ![g1, g2, g3, g4].some((x) => /not moved|note:/.test(x.out)), [g1.out, vs, g2.out, v2, g3.out, g4.out].join('\n'));
  }
  {
    // codex's review of 1dacef3 (1): with cuts/en.srt hard-linked to languages/en/subtitles.en.srt, a stretch written
    // to cuts/en.srt left both holding only the stretch's cue (the file was written in place). Refused now; and every
    // file is written as a new file renamed over the old, so another name of the old file keeps its bytes
    const hp = project('fix-hardlink', 12, { 'videos/v/data/words.json': wordsOf(['It starts here.', 1, 2], ['And then it ends.', 7.5, 1.5]),
      'videos/w/video.json': JSON.stringify({ fps: 30, duration: 12, audio: null }), 'videos/w/languages/en/subtitles.en.srt': '1\n00:00:01,000 --> 00:00:02,000\nOther.\n' });
    const h0 = runIn(hp, ['--video', 'v', '--lang', 'en']);
    const whole = path.join(hp, 'videos', 'v', 'languages', 'en', 'subtitles.en.srt'), wholeBody = existsSync(whole) ? readFileSync(whole, 'utf8') : '';
    mkdirSync(path.join(hp, 'cuts'), { recursive: true });
    linkSync(whole, path.join(hp, 'cuts', 'en.srt'));
    const h1 = runIn(hp, ['--video', 'v', '--lang', 'en', '--from', '7', '--to', '9', '--out', 'cuts/en.srt']);
    expect('srt --from/--to: --out hard-linked to a whole video\'s subtitles is refused, and the whole video\'s file keeps both cues',
      h0.code === 0 && (wholeBody.match(/-->/g) ?? []).length === 2 && h1.code === 2 && /that is videos\/v\/languages\/en\/subtitles\.en\.srt, the same file by another name \(a hard link\), a whole video's subtitles/.test(h1.out)
      && readFileSync(whole, 'utf8') === wholeBody && readFileSync(path.join(hp, 'cuts', 'en.srt'), 'utf8') === wholeBody, h0.out + h1.out + wholeBody);
    const other = path.join(hp, 'videos', 'w', 'languages', 'en', 'subtitles.en.srt'), otherBody = readFileSync(other, 'utf8');
    linkSync(other, path.join(hp, 'cuts', 'w.srt'));
    const h2 = runIn(hp, ['--video', 'v', '--lang', 'en', '--out', 'cuts/w.srt']);
    expect('srt: a file is written as a new one renamed over the old: another name of the old file (a hard link) keeps its bytes',
      h2.code === 0 && readFileSync(other, 'utf8') === otherBody && readFileSync(path.join(hp, 'cuts', 'w.srt'), 'utf8') === wholeBody
      && !readdirSync(path.join(hp, 'cuts')).some((f) => /\.tmp$/.test(f)), h2.out + readFileSync(other, 'utf8'));
  }
  {
    // claude's review of 1dacef3: outside a project the YouTube package keeps the whole video's subtitles in a
    // youtube/ folder beside the video, and a stretch replaced youtube/subtitles.en.srt (it matched videos/<video>/ only)
    const op = path.join(root, 'fix-outside');
    const two = '1\n00:00:01,000 --> 00:00:03,000\nIt starts here.\n\n2\n00:00:07,500 --> 00:00:09,000\nAnd then it ends.\n';
    for (const f of ['youtube/subtitles.en.srt', 'youtube/en/subtitles.en.srt', 'languages/en/subtitles.en.srt']) { mkdirSync(path.dirname(path.join(op, f)), { recursive: true }); writeFileSync(path.join(op, f), two); }
    writeFileSync(path.join(op, 'words.json'), wordsOf(['It starts here.', 1, 2], ['And then it ends.', 7.5, 1.5]));
    const o1 = ['youtube/subtitles.en.srt', 'youtube/en/subtitles.en.srt', 'languages/en/subtitles.en.srt'].map((o) => runIn(op, ['--words', 'words.json', '--lang', 'en', '--from', '6.5', '--to', '10', '--vertical', '--out', o]));
    mkdirSync(path.join(op, 'shorts'), { recursive: true });
    linkSync(path.join(op, 'youtube', 'subtitles.en.srt'), path.join(op, 'shorts', 'linked.srt'));
    const o2 = runIn(op, ['--words', 'words.json', '--lang', 'en', '--from', '6.5', '--to', '10', '--vertical', '--out', 'shorts/linked.srt']);
    const o3 = runIn(op, ['--words', 'words.json', '--lang', 'en', '--from', '6.5', '--to', '10', '--vertical', '--out', 'shorts/en.srt']);
    expect('srt --from/--to outside a project: --out may not name the whole video\'s subtitles (youtube/, youtube/<code>/, languages/<code>/), nor one by another name',
      o1.every((x) => x.code === 2 && /a stretch goes to its own file/i.test(x.out)) && o2.code === 2 && /a hard link/.test(o2.out)
      && ['youtube/subtitles.en.srt', 'youtube/en/subtitles.en.srt', 'languages/en/subtitles.en.srt'].every((f) => readFileSync(path.join(op, f), 'utf8') === two)
      && o3.code === 0 && /And then it ends/.test(readFileSync(path.join(op, 'shorts', 'en.srt'), 'utf8')), [...o1, o2, o3].map((x) => x.out).join('\n'));
  }
  {
    // codex's review of 1dacef3 (2): the words' clock. data/words.json's times are where the words are in the voice
    // file they were timed on; the mix's placement (its record's shift) is added only when the video plays that mix
    // and the mix was made from these words. A stale +4 s record moved a video that plays narration.wav directly to
    // 4.2 s, and words retimed on the finished mix were shifted twice. (shorts' test_shorts.ts runs the same three.)
    // codex's fourth review of 0d503d1 (1, 2): and the mix played is the one the record made (its outputs["mix.wav"]),
    // and a segment list maps the mix onto the video's clock: a word at 0.2 s in the voice, 2.2 s in a fresh +2 s mix,
    // played by a segment { from: 0, at: 5, dur: 6 }, is heard at 7.2 s, not 2.2 s
    const cp = path.join(root, 'fix-clock');
    type Clock = { duration?: number; shift?: number; row?: { at: number; end: number }; words?: object[]; replace?: boolean; args?: string[]; es?: string };
    const hello = [{ w: 'Hello', start: 0.2, end: 0.5 }, { w: 'there.', start: 0.6, end: 0.9 }];
    const clockVideo = (name: string, audio: unknown, recorded: (sha: string) => string, o: Clock = {}) => {
      const vd = path.join(cp, 'videos', name), shift = o.shift ?? 4;
      mkdirSync(path.join(vd, 'data'), { recursive: true }); mkdirSync(path.join(vd, 'audio'), { recursive: true });
      writeFileSync(path.join(vd, 'video.json'), JSON.stringify({ fps: 30, duration: o.duration ?? 10, audio }));
      // (each file it plays there: one played that isn't there may hold the mix, and where the words are heard then
      // can't be told)
      for (const f of [audio].flat().map((a: any) => typeof a === 'string' ? a : a.file)) if (f !== 'audio/mix.wav') writeFileSync(path.join(vd, f), `a stand-in for ${name}'s ${f}`);
      // (the take, written, its sha256 in the words: played or not, what it held is known)
      const ws = o.words ?? hello, voice = `a stand-in for ${name}'s audio/narration.wav`;
      writeFileSync(path.join(vd, 'audio', 'narration.wav'), voice);
      writeFileSync(path.join(vd, 'data', 'words.json'), JSON.stringify({ audio: 'narration.wav', audioSha256: new Bun.CryptoHasher('sha256').update(voice).digest('hex'),
        lines: [{ text: ws.map((w: any) => w.w).join(' '), words: ws }] }));
      // (the mix as mix.py leaves it: the file, and its record with that file's sha256)
      writeFileSync(path.join(vd, 'audio', 'mix.wav'), `a stand-in for ${name}'s mix`);
      writeFileSync(path.join(vd, 'audio', 'mix.wav.request.json'), JSON.stringify({ data: { [`videos/${name}/data/words.json`]: recorded(sha256(path.join(vd, 'data', 'words.json'))) },
        resolved: { duration: 20, voice: [{ file: `videos/${name}/audio/narration.wav`, ...(o.row ?? { at: shift, end: shift + 5 }) }], timing_data: { 'words.json': { layer: 'voice', shift_s: shift } } },
        outputs: { 'mix.wav': sha256(path.join(vd, 'audio', 'mix.wav')), 'music-only.wav': '0'.repeat(64) } }));
      // (another mix.wav put at the same path since: the record's placement isn't its)
      if (o.replace) writeFileSync(path.join(vd, 'audio', 'mix.wav'), `another mix, made by hand, for ${name}`);
      if (o.es) { mkdirSync(path.join(vd, 'languages', 'es'), { recursive: true }); writeFileSync(path.join(vd, 'languages', 'es', 'narration.txt'), o.es + '\n'); }
      const p = runIn(cp, ['--video', name, '--lang', o.es ? 'es' : 'en', ...(o.args ?? [])]);
      const f = o.args?.includes('--out') ? path.join(cp, o.args[o.args.indexOf('--out') + 1]) : path.join(vd, 'languages', o.es ? 'es' : 'en', `subtitles.${o.es ? 'es' : 'en'}.srt`);
      const body = existsSync(f) ? readFileSync(f, 'utf8') : '';
      return { ...p, body, first: /^1\n(\S+) -->/.exec(body)?.[1], starts: [...body.matchAll(/^(\S+) --> /gm)].map((m) => m[1]) };
    };
    const direct = clockVideo('direct', 'audio/narration.wav', (s) => s);
    const mixed = clockVideo('mixed', 'audio/mix.wav', (s) => s), segs = clockVideo('segs', [{ file: 'audio/mix.wav', at: 0, dur: 10 }], (s) => s);
    const retimed = clockVideo('retimed', 'audio/mix.wav', () => 'f'.repeat(64));
    expect('srt: a video playing narration.wav directly, with an old +4 s mix record, has its words at their own times, and says why',
      direct.code === 0 && direct.first === '00:00:00,200' && /places the voice data\/words\.json was timed on \+4 s[^\n]*but video\.json plays audio\/narration\.wav, not audio\/mix\.wav: the words are taken at their own times/.test(direct.out), direct.out);
    expect('srt: a video playing its mix (audio/mix.wav, or a segment of it), made from these words, has them where the mix places them',
      mixed.code === 0 && mixed.first === '00:00:04,200' && /\+4\.000 s, where the video's mix places them/.test(mixed.out) && segs.code === 0 && segs.first === '00:00:04,200', mixed.out + segs.out);
    expect('srt: words changed since the mix (retimed on it) are taken at their own times, never shifted twice, and said',
      retimed.code === 0 && retimed.first === '00:00:00,200' && /but it was made from another data\/words\.json than this one[^\n]*the words are taken at their own times/.test(retimed.out)
      && ![direct, mixed, retimed].some((x) => /as the scenes read it/.test(x.out)), retimed.out);
    // (a segment of music before it is left aside; the 7-8 s stretch has the word)
    const later = [{ file: 'audio/music.wav', at: 0, dur: 5 }, { file: 'audio/mix.wav', from: 0, at: 5, dur: 6 }];
    const placed = clockVideo('placed', later, (s) => s, { shift: 2, duration: 12 });
    const cut = clockVideo('placed', later, (s) => s, { shift: 2, duration: 12, args: ['--from', '7', '--to', '8', '--out', 'out/placed-7-8.srt'] });
    expect('srt: a segment of video.json playing the mix (from 0 at 5 s) has a word 0.2 s into the voice, 2.2 s into the +2 s mix, at 7.2 s; a 7-8 s stretch has its subtitle',
      placed.code === 0 && placed.first === '00:00:07,200' && /\+2\.000 s, where the video's mix places them; heard where video\.json's segments play audio\/mix\.wav/.test(placed.out)
      && cut.code === 0 && /^00:00:00,[0-2]/.test(cut.first ?? '') && /Hello there\./.test(cut.body), placed.out + placed.body + cut.out + cut.body);
    // (a segment from 3 s of the mix, 1 s of the voice: a word before it isn't heard, one it cuts is cut there)
    const trimmed = clockVideo('trimmed', [{ file: 'audio/mix.wav', from: 3, at: 5, dur: 6 }], (s) => s,
      { shift: 2, duration: 12, words: [{ w: 'Gone', start: 0.2, end: 0.6 }, { w: 'half', start: 0.9, end: 1.1 }, { w: 'kept.', start: 1.2, end: 1.6 }] });
    expect('srt: a segment that starts later in the mix leaves out the words before it, and cuts the one it starts in',
      trimmed.code === 0 && trimmed.first === '00:00:05,000' && /half kept\./.test(trimmed.body) && !/Gone/.test(trimmed.body), trimmed.out + trimmed.body);
    // (the same stretch of the mix played twice: its words shown twice, in the language's translation too)
    const twice = [{ file: 'audio/mix.wav', from: 2, at: 0, dur: 2 }, { file: 'audio/mix.wav', from: 2, at: 6, dur: 2 }];
    const repeated = clockVideo('repeated', twice, (s) => s, { shift: 2 });
    const repeatedEs = clockVideo('repeated', twice, (s) => s, { shift: 2, es: 'Hola, ¿qué tal?' });
    expect('srt: a stretch of the mix the video plays twice has its words twice, each its own subtitle (a translation\'s too)',
      repeated.code === 0 && repeated.starts.join(' ') === '00:00:00,200 00:00:06,200' && (repeated.body.match(/Hello there\./g) ?? []).length === 2
      && repeatedEs.code === 0 && repeatedEs.starts.length === 2 && repeatedEs.starts[1] >= '00:00:06,000' && (repeatedEs.body.match(/Hola/g) ?? []).length === 2, repeated.out + repeated.body + repeatedEs.out + repeatedEs.body);
    // codex's fourth review (2): another mix.wav at the same path (the sound moved from 2.2 s to 0.2 s): no shift, said
    const replaced = clockVideo('replaced', 'audio/mix.wav', (s) => s, { shift: 2, replace: true });
    expect('srt: a mix.wav replaced since its record (not the sha256 it records) has the words at their own times, and says why',
      replaced.code === 0 && replaced.first === '00:00:00,200' && /places the voice data\/words\.json was timed on \+2 s[^\n]*but audio\/mix\.wav isn't the file it made \(its sha256 isn't the record's outputs\["mix\.wav"\]: replaced since\)[^\n]*the words are taken at their own times/.test(replaced.out),
      replaced.out + replaced.body);
  }
  {
    // codex's review of 1dacef3 (3): align.py song (the step a corrected transcript goes through) records the language
    // as provenance.lang, not source.language: French asked for English words without a translation wrote "tone."
    const song = { lines: [{ i: 0, text: 'The tone rings.', start: 1, end: 2.2, words: [{ w: 'The', start: 1, end: 1.2, conf: 0.91 }, { w: 'tone', start: 1.3, end: 1.6, conf: 0.88 },
      { w: 'rings.', start: 1.7, end: 2.2, conf: 0.9 }] }], audio: 'speech.wav', audioSha256: 'a'.repeat(64), notes: 'Made by align.py song.',
      provenance: { tool: 'align.py song', lyrics: 'transcript.txt', lang: 'en', acoustic: { model: 'stand-in', license: 'n/a' }, separation: null, whisper: null, say: null, corrections: 1, origin: 'first sample' } };
    const sp = project('fix-song', 10, { 'videos/v/data/words.json': JSON.stringify(song), 'song.json': JSON.stringify(song) });
    const s1 = runIn(sp, ['--video', 'v', '--lang', 'fr']), s2 = runIn(sp, ['--words', 'song.json', '--lang', 'fr', '--out', 'out/fr.srt']);
    const noFr = !existsSync(path.join(sp, 'videos', 'v', 'languages', 'fr', 'subtitles.fr.srt'));
    const s3 = runIn(sp, ['--video', 'v', '--lang', 'en']), s4 = runIn(sp, ['--video', 'v', '--lang', 'fr', '--own']);
    expect('srt: words from align.py song declare their language (provenance.lang): French asked for without a translation is refused; --own overrides',
      s1.code === 2 && /the narration is in en \(videos\/v\/data\/words\.json's provenance\.lang\), not fr/.test(s1.out) && noFr
      && s2.code === 2 && /provenance\.lang/.test(s2.out) && !existsSync(path.join(sp, 'out', 'fr.srt')) && s3.code === 0 && s4.code === 0, [s1, s2, s3, s4].map((x) => x.out).join('\n'));
  }
  {
    // codex's review of 1dacef3 (4): the dub's text compared with every space taken out: "It is now here." passed as
    // the placed "It is nowhere.", and the subtitles said the old sentence. Compared word for word now
    const fp = project('fix-fresh', 10, { 'videos/v/data/words.json': wordsOf(['It is nowhere.', 1, 2]), 'videos/v/languages/es/narration.txt': 'It is now here.\n',
      'videos/v/dub/es/data/words-placed.json': JSON.stringify({ source: { paragraphs: ['It is nowhere.'] }, lines: [{ words: timed('It is nowhere.', 2, 2) }] }) });
    const f1 = runIn(fp, ['--video', 'v', '--lang', 'es', '--on', 'dub', '--out', 'out/dub.srt']);
    const f2 = runIn(fp, ['--video', 'v', '--lang', 'es']);
    const f2body = existsSync(path.join(fp, 'videos', 'v', 'languages', 'es', 'subtitles.es.srt')) ? readFileSync(path.join(fp, 'videos', 'v', 'languages', 'es', 'subtitles.es.srt'), 'utf8') : '';
    expect('srt --on dub: a dub placed from "It is nowhere." isn\'t current for "It is now here." (spaces are word breaks)',
      f1.code === 2 && /placed from another text than narration\.txt/.test(f1.out) && !existsSync(path.join(fp, 'out', 'dub.srt'))
      && f2.code === 0 && /It is now here\./.test(f2body) && !/nowhere/.test(f2body) && /placed from another text than narration\.txt: timed on the original instead/.test(f2.out), f1.out + f2.out + f2body);
    // (a run of spaces, a line break, is one space: the same text, in narration.txt or in the paragraphs recorded)
    writeFileSync(path.join(fp, 'videos', 'v', 'languages', 'es', 'narration.txt'), 'It  is\nnowhere.\n');
    writeFileSync(path.join(fp, 'videos', 'v', 'dub', 'es', 'data', 'words-placed.json'), JSON.stringify({ source: { paragraphs: [' It is   nowhere. '] }, lines: [{ words: timed('It is nowhere.', 2, 2) }] }));
    const f3 = runIn(fp, ['--video', 'v', '--lang', 'es', '--on', 'dub', '--out', 'out/dub.srt']);
    expect('srt --on dub: the recorded paragraphs match with a run of spaces as one', f3.code === 0 && /timed on its dubbed voice/.test(f3.out), f3.out);
  }
  {
    // ...and an older placement, with no paragraphs recorded, is still checked by its words, spaces aside (a Japanese
    // sentence timed whole matches its text with a space after the sentence's mark)
    const lp = project('fix-fresh-legacy', 10, { 'videos/v/data/words.json': wordsOf(['It is nowhere. Snow melts.', 1, 3]), 'videos/v/languages/es/narration.txt': 'It is nowhere. Snow melts.\n',
      'videos/v/dub/es/data/words-placed.json': JSON.stringify({ lines: [{ words: timed('It is nowhere. Snow melts.', 2, 3) }] }),
      'videos/j/video.json': JSON.stringify({ fps: 30, duration: 10, audio: null }), 'videos/j/data/words.json': wordsOf(['It snows. It melts.', 1, 3]),
      'videos/j/languages/ja/narration.txt': '雪が降る。 雪が溶ける。\n', 'videos/j/dub/ja/data/words-placed.json': JSON.stringify({ lines: [{ words: [{ w: '雪が降る。雪が溶ける。', start: 2, end: 5 }] }] }) });
    const l1 = runIn(lp, ['--video', 'v', '--lang', 'es', '--on', 'dub', '--out', 'out/es.srt']), l2 = runIn(lp, ['--video', 'j', '--lang', 'ja', '--on', 'dub', '--out', 'out/ja.srt']);
    expect('srt --on dub: an older placement (no paragraphs recorded) is checked by its words, spaces aside',
      l1.code === 0 && /timed on its dubbed voice/.test(l1.out) && l2.code === 0 && /timed on its dubbed voice/.test(l2.out), l1.out + l2.out);
  }
  {
    // codex's review of 1dacef3 (5): "The snow" at 0-1 s, "melts away." at 5-7 s, in Chinese "积雪慢慢融化了。": the
    // translation was split at its spaces (none), so the whole sentence went to the longer speech after the pause.
    // Split into its words first, and Japanese too. A stretch over "The snow" alone plays the sentence in part
    // (codex's twelfth review, 7): the run stops and says where all of it runs; --as-heard (the translation says what
    // is heard) shows every translated word there
    const said = JSON.stringify({ lines: [{ text: 'The snow melts away.', words: [...timed('The snow', 0, 1), ...timed('melts away.', 5, 2)] }] });
    const up = project('fix-unspaced', 10, { 'videos/v/data/words.json': said, 'videos/v/languages/zh/narration.txt': '积雪慢慢融化了。\n', 'videos/v/languages/ja/narration.txt': '雪がゆっくり溶けていく。\n' });
    const stretchOf = (dir: string, c: string, extra: string[] = []) => {
      const x = runIn(dir, ['--video', 'v', '--lang', c, '--on', 'original', '--from', '0', '--to', '1', '--out', `out/${c}.srt`, ...extra]);
      return { ...x, cs: existsSync(path.join(dir, 'out', `${c}.srt`)) ? cues(path.join(dir, 'out', `${c}.srt`)) : [] };
    };
    const u0 = stretchOf(up, 'zh'), u1 = stretchOf(up, 'zh', ['--as-heard']), u2 = stretchOf(up, 'ja', ['--as-heard']);
    expect('srt --on original: a stretch over part of a sentence stops a Chinese translation (exit 2, nothing written, "The snow ..." heard, all of it 0-6.90 s); --as-heard shows every translated word there, Chinese and Japanese, no spaces',
      u0.code === 2 && !u0.cs.length && /"积雪慢慢融化了。" \(paragraph 1\) at 0\.00 s: the video plays "The snow \.\.\." of "The snow melts away\."; all of it runs from 0\.00 s to 6\.90 s in the video/.test(u0.out)
      && u1.code === 0 && u1.cs.length === 1 && u1.cs[0].lines.join('') === '积雪慢慢融化了。' && u2.code === 0 && u2.cs.length === 1 && u2.cs[0].lines.join('') === '雪がゆっくり溶けていく。',
      u0.out + u1.out + u2.out + JSON.stringify([u1.cs, u2.cs]));
    // codex's fourth review of 0d503d1 (3): Khmer, Lao and Burmese, written without spaces between words too, were
    // taken as spaced (one word a sentence), so the whole sentence went to the speech after the pause. Split as Thai
    // is now: the whole video's shows its first words over "The snow" and its last over "melts away."
    const sea: Record<string, [string, RegExp, RegExp]> = {
      km: ['ព្រិលកំពុងរលាយបាត់បន្តិចម្តងៗ។', /^ព្រិល/, /ម្តង/], lo: ['ຫິມະກຳລັງລະລາຍໄປເທື່ອລະໜ້ອຍ.', /^ຫິມະ/, /ໜ້ອຍ/],
      my: ['နှင်းတွေဖြည်းဖြည်းချင်းအရည်ပျော်သွားတယ်။', /^နှင်း/, /တယ်/] };
    const sp = project('fix-unspaced-sea', 10, { 'videos/v/data/words.json': said, ...Object.fromEntries(Object.entries(sea).map(([c, [t]]) => [`videos/v/languages/${c}/narration.txt`, t + '\n'])) });
    const early = Object.entries(sea).map(([c, [, head, tail]]) => {
      const x = runIn(sp, ['--video', 'v', '--lang', c]);
      const file = path.join(sp, 'videos', 'v', 'languages', c, `subtitles.${c}.srt`);
      const cs = existsSync(file) ? cues(file) : [], at = existsSync(file) ? ends(file) : [];
      return { c, ok: x.code === 0 && cs.length >= 2 && at[0][0] < 1 && head.test(cs[0].lines.join('')) && !tail.test(cs[0].lines.join(''))
        && at[at.length - 1][0] >= 5 && tail.test(cs[cs.length - 1].lines.join('')) && cs.every((q) => q.lines.every((l) => !/\s/.test(l))), out: x.out + JSON.stringify(cs) };
    });
    expect('srt: a Khmer, Lao or Burmese translation, split into its words as Thai is, shows over its original\'s speech before a pause and after it',
      early.every((x) => x.ok), early.filter((x) => !x.ok).map((x) => `${x.c}: ${x.out}`).join('\n'));
    // (the whole video's: the sentence over both stretches of its speech, not only the one after the pause)
    const u3 = runIn(up, ['--video', 'v', '--lang', 'zh']);
    const zw = u3.code === 0 ? ends(path.join(up, 'videos', 'v', 'languages', 'zh', 'subtitles.zh.srt')) : [];
    expect('srt: a Chinese translation shows over its original\'s speech before a pause and after it', zw.length >= 2 && zw[0][0] < 1 && zw[zw.length - 1][0] >= 5, u3.out + JSON.stringify(zw));
    // "So," alone in the stretch (its translated words, spread over the whole sentence, once all fell outside it, and
    // it was named): the run stops for it; --as-heard shows all of it there
    const np = project('fix-unplaced', 10, { 'videos/v/data/words.json': JSON.stringify({ lines: [{ text: 'So, the snow melts away.', words: [...timed('So,', 0, 0.2), ...timed('the snow melts away.', 2, 4)] }] }),
      'videos/v/languages/zh/narration.txt': '所以积雪慢慢融化了。\n' });
    const u4 = stretchOf(np, 'zh'), u5 = stretchOf(np, 'zh', ['--as-heard']);
    expect('srt --on original: a stretch holding only the start of a sentence stops a translation ("So, ..." heard, exit 2, nothing written); --as-heard shows all of it there',
      u4.code === 2 && !u4.cs.length && /the video plays "So, \.\.\." of "So, the snow melts away\."/.test(u4.out) && !/nothing of the narration is heard/.test(u4.out)
      && u5.code === 0 && u5.cs.length === 1 && u5.cs[0].lines.join('') === '所以积雪慢慢融化了。', u4.out + u5.out + JSON.stringify(u5.cs));
  }
  {
    // codex's fifth review of f2c6ec0 (1-4): where the words are heard, now soundtrack's heard.ts (shorts.ts snap and
    // youtube.ts check read it too). Each video: its files (relative to its folder), its words, and, with `shift`,
    // its mix as mix.py leaves it (made from these words, the mix.wav it made, the voice at `row`)
    const fp = path.join(root, 'fix-heard');
    type Fifth = { audio: unknown; words: object; shift?: number; row?: { at: number; end: number }; files?: Record<string, string | Buffer>; duration?: number | null;
      tr?: [string, string]; args?: string[] };
    const heardVideo = (name: string, o: Fifth) => {
      const vd = path.join(fp, 'videos', name);
      for (const [f, body] of Object.entries(o.files ?? {})) { mkdirSync(path.dirname(path.join(vd, f)), { recursive: true }); writeFileSync(path.join(vd, f), body); }
      mkdirSync(path.join(vd, 'data'), { recursive: true });
      writeFileSync(path.join(vd, 'video.json'), JSON.stringify({ fps: 30, ...(o.duration === null ? {} : { duration: o.duration ?? 12 }), audio: o.audio }));
      writeFileSync(path.join(vd, 'data', 'words.json'), JSON.stringify(o.words));
      if (o.shift !== undefined) {
        mkdirSync(path.join(vd, 'audio'), { recursive: true });
        writeFileSync(path.join(vd, 'audio', 'mix.wav'), `a stand-in for ${name}'s mix`);
        writeFileSync(path.join(vd, 'audio', 'mix.wav.request.json'), JSON.stringify({ data: { [`videos/${name}/data/words.json`]: sha256(path.join(vd, 'data', 'words.json')) },
          resolved: { voice: [{ file: `videos/${name}/audio/narration.wav`, ...(o.row ?? { at: o.shift, end: o.shift + 5 }) }], timing_data: { 'words.json': { layer: 'voice', shift_s: o.shift } } },
          outputs: { 'mix.wav': sha256(path.join(vd, 'audio', 'mix.wav')) } }));
      }
      const code = o.tr?.[0] ?? 'en';
      if (o.tr) { mkdirSync(path.join(vd, 'languages', code), { recursive: true }); writeFileSync(path.join(vd, 'languages', code, 'narration.txt'), o.tr[1] + '\n'); }
      const p = runIn(fp, ['--video', name, '--lang', code, ...(o.args ?? [])]);
      const f = o.args?.includes('--out') ? path.join(fp, o.args[o.args.indexOf('--out') + 1]) : path.join(vd, 'languages', code, `subtitles.${code}.srt`);
      const body = existsSync(f) ? readFileSync(f, 'utf8') : '';
      return { ...p, body, starts: [...body.matchAll(/^(\S+) --> /gm)].map((m) => m[1]) };
    };
    const one = (w: string, start: number, end: number) => ({ lines: [{ text: w, words: [{ w, start, end }] }] });
    // (1) one mix split at 2.5 s into two segments that carry on one another: "Hello." (2.2-2.8 s in the mix) once,
    // and its translation once
    const split = [{ file: 'audio/mix.wav', at: 0, from: 0, dur: 2.5 }, { file: 'audio/mix.wav', at: 2.5, from: 2.5, dur: 5 }];
    const s1 = heardVideo('split', { audio: split, words: one('Hello.', 0.2, 0.8), shift: 2 });
    const s2 = heardVideo('split', { audio: split, words: one('Hello.', 0.2, 0.8), shift: 2, tr: ['fr', 'Bonjour.'] });
    expect('srt: one mix split into two segments that carry on one another has a word across the seam once ("Hello.", and "Bonjour."), not twice',
      s1.code === 0 && s1.starts.join(' ') === '00:00:02,200' && (s1.body.match(/Hello\./g) ?? []).length === 1
      && s2.code === 0 && s2.starts.length === 1 && (s2.body.match(/Bonjour\./g) ?? []).length === 1, s1.out + s1.body + s2.out + s2.body);
    // ...and a segment's edges to the microsecond, as the render cuts them: from 0.1 s for 0.2 s ends at 0.300 s, so a
    // word starting there isn't heard (0.1 + 0.2 is 0.30000000000000004 in floating point)
    const edgeVoice = 'a stand-in for the edge narration';
    const edge = heardVideo('edge', { audio: [{ file: 'audio/narration.wav', at: 0, from: 0.1, dur: 0.2 }], files: { 'audio/narration.wav': edgeVoice },
      words: { audio: 'narration.wav', audioSha256: new Bun.CryptoHasher('sha256').update(edgeVoice).digest('hex'), lines: [{ text: 'Kept. Edge.', words: [{ w: 'Kept.', start: 0.15, end: 0.25 }, { w: 'Edge.', start: 0.3, end: 0.5 }] }] } });
    expect('srt: a segment from 0.1 s for 0.2 s ends at 0.300 s: a word starting there isn\'t heard',
      edge.code === 0 && /Kept\./.test(edge.body) && !/Edge/.test(edge.body), edge.out + edge.body);
    // (2) music/take.wav first, audio/take.wav at 3 s, the words naming take.wav with the second's sha256: on the
    // second, at 3.2 s, the first named and left aside; with the first trimmed past 0.2 s too
    const take = Buffer.from('a stand-in for the recorded take'), music = Buffer.from('a stand-in for the music');
    const takeSha = new Bun.CryptoHasher('sha256').update(take).digest('hex');
    const takeFiles = { 'music/take.wav': music, 'audio/take.wav': take };
    const both = (first: object) => [{ file: 'music/take.wav', at: 0, dur: 3, ...first }, { file: 'audio/take.wav', at: 3, dur: 5 }];
    const t1 = heardVideo('take', { audio: both({}), files: takeFiles, words: { audio: 'take.wav', audioSha256: takeSha, ...one('Hello.', 0.2, 0.8) } });
    const t2 = heardVideo('take-trim', { audio: both({ from: 0.5, dur: 2.5 }), files: takeFiles, words: { audio: 'take.wav', audioSha256: takeSha, ...one('Hello.', 0.2, 0.8) } });
    expect('srt: the file with the words\' sha256 is theirs, not another of the same name played first (music/take.wav, left aside and said)',
      t1.code === 0 && t1.starts.join(' ') === '00:00:03,200' && /music\/take\.wav has the name data\/words\.json gives the file it was timed on \(take\.wav\), but not its sha256/.test(t1.out)
      && t2.code === 0 && t2.starts.join(' ') === '00:00:03,200', t1.out + t1.body + t2.out + t2.body);
    // ...with no sha256: a path the words name (source.audio), there, tells which; a name two files share, with no
    // file there (videos/take-name/take.wav), tells nothing, so (codex's eighth review, 3) nothing is guessed: refused,
    // exit 2, no file (it once gave 0.2 s, their own times, over music/take.wav; then named both files)
    const t3 = heardVideo('take-path', { audio: both({}), files: takeFiles, words: { source: { audio: 'audio/take.wav' }, ...one('Hello.', 0.2, 0.8) } });
    const t4 = heardVideo('take-name', { audio: both({}), files: takeFiles, words: { audio: 'take.wav', ...one('Hello.', 0.2, 0.8) } });
    expect('srt: a path the words name finds their file among two of one name; the name alone, no file there, is refused: its audioSha256 asked for, no subtitles',
      t3.code === 0 && t3.starts.join(' ') === '00:00:03,200' && !/note:/.test(t3.out)
      && t4.code === 2 && !t4.body && /^subtitles: [^\n]*can't be told, so no subtitles were written: the recording the words were timed on \(take\.wav\) isn't there and no sha256 says what it was: restore it, or give its audioSha256/m.test(t4.out),
      t3.out + t3.body + t4.out + t4.body);
    // (3) the mix's first 2 s (where the +2 s mix has no voice yet), then the raw voice from its start at 2 s: the word
    // at 0.2 s in the voice is heard at 2.2 s, a mix segment hiding nothing another segment plays
    const raw = heardVideo('raw', { audio: [{ file: 'audio/mix.wav', at: 0, from: 0, dur: 2 }, { file: 'audio/narration.wav', at: 2, from: 0, dur: 5 }], shift: 2, files: { 'audio/narration.wav': 'the raw voice' },
      words: { audio: 'narration.wav', audioSha256: new Bun.CryptoHasher('sha256').update('the raw voice').digest('hex'), lines: [{ text: 'Hello there.', words: [{ w: 'Hello', start: 0.2, end: 0.5 }, { w: 'there.', start: 0.6, end: 0.9 }] }] } });
    expect('srt: a segment of the mix and one of the raw voice are each taken on its own: the voice\'s word at 0.2 s is heard at 2.2 s',
      raw.code === 0 && raw.starts.join(' ') === '00:00:02,200' && /Hello there\./.test(raw.body), raw.out + raw.body);
    // (4) no duration in video.json: the video ends where its last segment does (11 s), so the +2 s mix played from 5 s
    // has its word at 7.2 s, and a 7-8 s stretch has it
    const later = [{ file: 'audio/music.wav', at: 0, dur: 5 }, { file: 'audio/mix.wav', from: 0, at: 5, dur: 6 }];
    const n1 = heardVideo('nodur', { audio: later, duration: null, shift: 2, files: { 'audio/music.wav': 'the music' }, words: one('Hello.', 0.2, 0.8) });
    const n2 = heardVideo('nodur', { audio: later, duration: null, shift: 2, files: { 'audio/music.wav': 'the music' }, words: one('Hello.', 0.2, 0.8), args: ['--from', '7', '--to', '8', '--out', 'out/nodur.srt'] });
    expect('srt: with no duration in video.json, the video ends where its last segment does: the mix\'s word at 7.2 s, and in a 7-8 s stretch',
      n1.code === 0 && n1.starts.join(' ') === '00:00:07,200' && n2.code === 0 && /^00:00:00,[0-2]/.test(n2.starts[0] ?? '') && /Hello\./.test(n2.body), n1.out + n1.body + n2.out + n2.body);
    // codex's fifth review (12): a Thai note keeps the space its text has ("สวัสดี ครับ"), as a translation's words do;
    // a Japanese one still has none between its own characters
    const np = project('fix-notes-space', 12, { 'videos/v/data/words.json': wordsOf(['Hello there.', 5, 1]),
      'videos/v/languages/th/narration.txt': 'สวัสดีครับ\n', 'videos/v/languages/th/notes.tsv': '0:01\t2\tสวัสดี ครับ\n',
      'videos/v/languages/ja/narration.txt': 'こんにちは。\n', 'videos/v/languages/ja/notes.tsv': '0:01\t2\t雪 が降る\n' });
    const th = runIn(np, ['--video', 'v', '--lang', 'th']), ja = runIn(np, ['--video', 'v', '--lang', 'ja']);
    const thBody = th.code === 0 ? readFileSync(path.join(np, 'videos', 'v', 'languages', 'th', 'subtitles.th.srt'), 'utf8') : '';
    const jaBody = ja.code === 0 ? readFileSync(path.join(np, 'videos', 'v', 'languages', 'ja', 'subtitles.ja.srt'), 'utf8') : '';
    expect('srt: a note keeps the spaces its text has, as a translation does (Thai "สวัสดี ครับ"); Japanese none between its own characters',
      /00:00:01,000 --> [^\n]*\nสวัสดี ครับ\n/.test(thBody) && /00:00:01,000 --> [^\n]*\n雪が降る\n/.test(jaBody), th.out + thBody + ja.out + jaBody);
  }
  {
    // codex's sixth review of a998689: a recording whose words sound at 0.2-0.8 s ("First.") and 3.2-3.8 s
    // ("Second."), and mixes of it as mix.py records them: its inputs by their path from the project with their
    // sha256, the plan, each voice block's at, from and end, the music's
    const sp6 = path.join(root, 'fix-sixth');
    const take = Buffer.from('a stand-in for the recorded take'), music = Buffer.from('a stand-in for the music');
    const takeSha = new Bun.CryptoHasher('sha256').update(take).digest('hex'), musicSha = new Bun.CryptoHasher('sha256').update(music).digest('hex');
    const takeDoc = { audio: 'take.wav', audioSha256: takeSha, lines: [{ text: 'First.', words: [{ w: 'First.', start: 0.2, end: 0.8 }] }, { text: 'Second.', words: [{ w: 'Second.', start: 3.2, end: 3.8 }] }] };
    /** videos/<name>/ playing `audio`, its mix's record `rec` (given videos/<name>/audio, the path its files are
     *  recorded by), and its subtitles: their cues as "text@start". */
    const sixth = (name: string, audio: unknown, duration: number, rec: (a: string) => object) => {
      const vd = path.join(sp6, 'videos', name);
      mkdirSync(path.join(vd, 'data'), { recursive: true }); mkdirSync(path.join(vd, 'audio'), { recursive: true });
      writeFileSync(path.join(vd, 'audio', 'take.wav'), take); writeFileSync(path.join(vd, 'audio', 'music.wav'), music);
      writeFileSync(path.join(vd, 'video.json'), JSON.stringify({ fps: 30, duration, audio }));
      writeFileSync(path.join(vd, 'data', 'words.json'), JSON.stringify(takeDoc));
      writeFileSync(path.join(vd, 'audio', 'mix.wav'), `a stand-in for ${name}'s mix`);
      writeFileSync(path.join(vd, 'audio', 'mix.wav.request.json'), JSON.stringify({ data: { [`videos/${name}/data/words.json`]: sha256(path.join(vd, 'data', 'words.json')) },
        outputs: { 'mix.wav': sha256(path.join(vd, 'audio', 'mix.wav')), 'music-only.wav': '0'.repeat(64) }, ...rec(`videos/${name}/audio`) }));
      const p = runIn(sp6, ['--video', name, '--lang', 'en']);
      const f = path.join(vd, 'languages', 'en', 'subtitles.en.srt'), body = existsSync(f) ? readFileSync(f, 'utf8') : '';
      return { ...p, body, cues: [...body.matchAll(/^(\S+) --> \S+\n(.+)$/gm)].map((m) => `${m[2]}@${m[1]}`).join(' ') };
    };
    // (1) the recording used twice, a second at 0 from 0 and a second at 4 from 3 (mix.py's first match, voice[0], is
    // the record's layer): both cues; the mix's 4-5 s played alone at 0 s has "Second." at 0.2 s; and a record from
    // before voice rows kept "from" takes each block's from from its plan
    const twice = (from: boolean) => (a: string) => ({ inputs: { [`${a}/take.wav`]: takeSha },
      plan: { voice: [{ file: 'audio/take.wav', at: 0, dur: 1 }, { file: 'audio/take.wav', at: 4, from: 3, dur: 1 }] },
      resolved: { duration: 5, voice: [{ file: `${a}/take.wav`, at: 0, ...(from ? { from: 0 } : {}), end: 1, gain_db: 0 }, { file: `${a}/take.wav`, at: 4, ...(from ? { from: 3 } : {}), end: 5, gain_db: 0 }],
        music: null, timing_data: { 'words.json': { layer: 'voice[0]', shift_s: 0 } } } });
    const w1 = sixth('twice', 'audio/mix.wav', 6, twice(true)), w2 = sixth('twice-old', 'audio/mix.wav', 6, twice(false));
    const w3 = sixth('twice-4-5', [{ file: 'audio/mix.wav', at: 0, from: 4, dur: 1 }], 2, twice(true));
    expect('srt: one recording in two voice blocks of the mix has both cues ("First." at 0.2 s, "Second." at 4.2 s), from an older record too; the second block\'s stretch alone at 0 s, "Second." at 0.2 s',
      w1.code === 0 && w1.cues === 'First.@00:00:00,200 Second.@00:00:04,200' && w2.code === 0 && w2.cues === w1.cues && w3.code === 0 && w3.cues === 'Second.@00:00:00,200',
      [w1, w2, w3].map((x) => x.out + x.body).join('\n'));
    // (2) the recording as music, trimmed (at 4 from 3 for 1 s): only "Second." at 4.2 s, not the lyric the trim cut
    const w4 = sixth('song', 'audio/mix.wav', 6, (a) => ({ inputs: { [`${a}/take.wav`]: takeSha }, plan: { music: { file: 'audio/take.wav', at: 4, from: 3, dur: 1 } },
      resolved: { duration: 5, voice: [], music: { file: `${a}/take.wav`, at: 4, from: 3, end: 5 }, timing_data: { 'words.json': { layer: 'music', shift_s: 1 } } } }));
    expect('srt: a song the mix trims has no cue for the lyric it cut: "Second." at 4.2 s alone', w4.code === 0 && w4.cues === 'Second.@00:00:04,200', w4.out + w4.body);
    // (3) a music-only mix (its record read data/words.json: layer null) for 2 s, then the recording itself at 3 s:
    // its cues there (3.2 s, 6.2 s), none over the music
    const w5 = sixth('music-only', [{ file: 'audio/mix.wav', at: 0, from: 0, dur: 2 }, { file: 'audio/take.wav', at: 3 }], 8, (a) => ({ inputs: { [`${a}/music.wav`]: musicSha },
      plan: { music: { file: 'audio/music.wav' } }, resolved: { duration: 5, voice: [], music: { file: `${a}/music.wav`, at: 0, from: 0, end: 5 }, timing_data: { 'words.json': { layer: null, shift_s: 0 } } } }));
    expect('srt: a mix that never played the recording adds no cue when the video plays the recording itself (3.2 s and 6.2 s only), and says so',
      w5.code === 0 && w5.cues === 'First.@00:00:03,200 Second.@00:00:06,200' && /audio\/mix\.wav holds none of data\/words\.json's words/.test(w5.out), w5.out + w5.body);
    // (codex's sixth review, 10) heard.ts is read from beside subtitles.ts: a copy without it says so, exit 2, as
    // youtube.ts check and shorts.ts snap do; --help needs nothing
    const lone = path.join(root, 'lone-subs', 'skills', 'soundtrack', 'scripts');
    mkdirSync(lone, { recursive: true });
    copyFileSync(SUBS, path.join(lone, 'subtitles.ts'));
    const l1 = Bun.spawnSync(['bun', path.join(lone, 'subtitles.ts'), '--video', 'twice', '--lang', 'en'], { cwd: sp6, stdout: 'pipe', stderr: 'pipe' });
    const l2 = Bun.spawnSync(['bun', path.join(lone, 'subtitles.ts'), '--help'], { cwd: sp6, stdout: 'pipe', stderr: 'pipe' });
    const lo = l1.stdout.toString() + l1.stderr.toString();
    // codex's seventh review of ec9d1e6 (4): the recording placed at 10/30 s from 0 for 10/30 s, then at 20/30 s from
    // 10/30 s (16,000 samples later each at 48 kHz; the record's seconds round to 0.333 and 0.334 s): "First."
    // across the seam once, at 0.533 s, by the rows' samples, and by the plan's times for a record from before them
    const seam = (samples: boolean) => (a: string) => ({ inputs: { [`${a}/take.wav`]: takeSha },
      plan: { voice: [{ file: 'audio/take.wav', at: 10 / 30, from: 0, dur: 10 / 30 }, { file: 'audio/take.wav', at: 20 / 30, from: 10 / 30, dur: 1 }], duration: 3 },
      resolved: { duration: 3, voice: [{ file: `${a}/take.wav`, at: 0.333, from: 0, end: 0.667, gain_db: 0, ...(samples ? { at_samples: 16000, from_samples: 0, end_samples: 32000, sample_rate: 48000 } : {}) },
        { file: `${a}/take.wav`, at: 0.667, from: 0.333, end: 1.667, gain_db: 0, ...(samples ? { at_samples: 32000, from_samples: 16000, end_samples: 80000, sample_rate: 48000 } : {}) }],
        music: null, timing_data: { 'words.json': { layer: 'voice[0]', shift_s: 0.3333 } } } });
    const w6 = sixth('seam', 'audio/mix.wav', 3, seam(true)), w7 = sixth('seam-old', 'audio/mix.wav', 3, seam(false));
    expect('srt: one recording in two blocks that carry on one another (10/30 s from 0, then 20/30 s from 10/30 s) has the word across the seam once, by samples or by the plan',
      w6.code === 0 && w6.cues === 'First.@00:00:00,533' && w7.code === 0 && w7.cues === w6.cues, w6.out + w6.body + w7.out + w7.body);
    // (5) a music-only audio/mix.wav at 0-2 s and other/mix.wav at 3-5 s, the words naming other/mix.wav (no
    // audioSha256), a fresh record naming no layer: the words are other/mix.wav's, so the mix holds none (3.2 s only)
    const sp7 = path.join(root, 'fix-seventh'), ov = path.join(sp7, 'videos', 'om');
    mkdirSync(path.join(ov, 'data'), { recursive: true }); mkdirSync(path.join(ov, 'audio'), { recursive: true }); mkdirSync(path.join(ov, 'other'), { recursive: true });
    writeFileSync(path.join(ov, 'video.json'), JSON.stringify({ fps: 30, duration: 6, audio: [{ file: 'audio/mix.wav', at: 0, from: 0, dur: 2 }, { file: 'other/mix.wav', at: 3, from: 0, dur: 2 }] }));
    writeFileSync(path.join(ov, 'data', 'words.json'), JSON.stringify({ audio: 'other/mix.wav', lines: [{ text: 'Hello.', words: [{ w: 'Hello.', start: 0.2, end: 0.8 }] }] }));
    writeFileSync(path.join(ov, 'audio', 'music.wav'), music); writeFileSync(path.join(ov, 'other', 'mix.wav'), 'another mix, its words');
    writeFileSync(path.join(ov, 'audio', 'mix.wav'), 'a music-only mix');
    writeFileSync(path.join(ov, 'audio', 'mix.wav.request.json'), JSON.stringify({ data: { 'videos/om/data/words.json': sha256(path.join(ov, 'data', 'words.json')) },
      inputs: { 'videos/om/audio/music.wav': musicSha }, plan: { music: { file: 'audio/music.wav' } },
      resolved: { duration: 5, voice: [], music: { file: 'videos/om/audio/music.wav', at: 0, from: 0, end: 5 }, timing_data: { 'words.json': { layer: null, shift_s: 0 } } },
      outputs: { 'mix.wav': sha256(path.join(ov, 'audio', 'mix.wav')), 'music-only.wav': '0'.repeat(64) } }));
    const w8 = runIn(sp7, ['--video', 'om', '--lang', 'en']);
    const w8f = path.join(ov, 'languages', 'en', 'subtitles.en.srt'), w8b = existsSync(w8f) ? readFileSync(w8f, 'utf8') : '';
    expect('srt: words naming other/mix.wav are that file\'s, not the mix of the same name played first: a cue at 3.2 s only',
      w8.code === 0 && [...w8b.matchAll(/^(\S+) --> /gm)].map((m) => m[1]).join(' ') === '00:00:03,200' && /audio\/mix\.wav holds none/.test(w8.out), w8.out + w8b);
    // (6) where the video ends before it is rendered, as the render will end it (round(length x fps) frames): 4.015 s
    // at 30 fps is 120 frames, ending at 4.000 s, so a word at 4.005 s is never heard (no cue); 3.987 s is 120 frames
    // too, so one at 3.990 s is (its cue); --duration stays as given
    const fr = (name: string, duration: number, start: number) => {
      const fd = path.join(sp7, 'videos', name);
      mkdirSync(path.join(fd, 'data'), { recursive: true });
      writeFileSync(path.join(fd, 'video.json'), JSON.stringify({ fps: 30, duration, audio: null }));
      writeFileSync(path.join(fd, 'data', 'words.json'), JSON.stringify({ lines: [{ text: 'End.', words: [{ w: 'End.', start, end: start + 0.3 }] }] }));
      const p = runIn(sp7, ['--video', name, '--lang', 'en']);
      const f = path.join(fd, 'languages', 'en', 'subtitles.en.srt');
      return { ...p, body: existsSync(f) ? readFileSync(f, 'utf8') : '' };
    };
    const f1 = fr('frames-late', 4.015, 4.005), f2 = fr('frames-early', 3.987, 3.99);
    const f3 = runIn(sp7, ['--video', 'frames-late', '--lang', 'en', '--duration', '4.015']);
    const f3b = existsSync(path.join(sp7, 'videos', 'frames-late', 'languages', 'en', 'subtitles.en.srt')) ? readFileSync(path.join(sp7, 'videos', 'frames-late', 'languages', 'en', 'subtitles.en.srt'), 'utf8') : '';
    expect('srt: the video ends where its render will (4.015 s at 30 fps: 4.000 s): no cue for a word at 4.005 s; one at 3.990 s of a 3.987 s video has its cue; --duration stays as given',
      f1.code === 2 && !f1.body && /no subtitles written: none of the narration \(videos\/frames-late\/data\/words\.json\) is heard in the video before its end \(0:04/.test(f1.out) && f2.code === 0 && /End\./.test(f2.body) && /--> 00:00:04,000/.test(f2.body)
      && f3.code === 0 && /End\./.test(f3b), f1.out + f1.body + f2.out + f2.body + f3.out + f3b);
    expect('srt: without heard.ts beside it, subtitles.ts says where it looked and exits 2 (--help still prints)',
      l1.exitCode === 2 && /^subtitles: [^\n]*scripts\/heard\.ts, beside this script, which isn't at [^\n]*lone-subs[\\/]skills[\\/]soundtrack[\\/]scripts[\\/]heard\.ts/m.test(lo)
      && l2.exitCode === 0 && /^audara-studio soundtrack: timed subtitles/.test(l2.stdout.toString()), lo + l2.stdout.toString() + l2.stderr.toString());

    // codex's eighth review of 6436061 (3): a fresh music-only mix (layer null) played from 0 at 1 s for 1.5 s, then
    // other/mix.wav at 3 s; the words name a bare "mix.wav" ("Hello." at 0.2 s, other/mix.wav's), no file there, with
    // no sha256. Which file can't be told: refused (exit 2), asking for it or its audioSha256; no cue at 1.2 s, no
    // file; with a translation too, and youtube.ts check --full fails for it, as the reason it can't judge the
    // subtitles
    const sp8 = path.join(root, 'fix-eighth'), av = path.join(sp8, 'videos', 'am');
    mkdirSync(path.join(av, 'data'), { recursive: true }); mkdirSync(path.join(av, 'audio'), { recursive: true }); mkdirSync(path.join(av, 'other'), { recursive: true });
    mkdirSync(path.join(av, 'languages', 'es'), { recursive: true });
    writeFileSync(path.join(av, 'video.json'), JSON.stringify({ fps: 30, duration: 6, audio: [{ file: 'audio/mix.wav', at: 1, from: 0, dur: 1.5 }, { file: 'other/mix.wav', at: 3, from: 0, dur: 2 }] }));
    writeFileSync(path.join(av, 'data', 'words.json'), JSON.stringify({ audio: 'mix.wav', lines: [{ text: 'Hello.', words: [{ w: 'Hello.', start: 0.2, end: 0.8 }] }] }));
    writeFileSync(path.join(av, 'languages', 'es', 'narration.txt'), 'Hola.\n');
    writeFileSync(path.join(av, 'audio', 'music.wav'), music); writeFileSync(path.join(av, 'other', 'mix.wav'), 'another mix, its words');
    writeFileSync(path.join(av, 'audio', 'mix.wav'), 'a music-only mix, silent until 2.5 s');
    writeFileSync(path.join(av, 'audio', 'mix.wav.request.json'), JSON.stringify({ data: { 'videos/am/data/words.json': sha256(path.join(av, 'data', 'words.json')) },
      inputs: { 'videos/am/audio/music.wav': musicSha }, plan: { music: { file: 'audio/music.wav' } },
      resolved: { duration: 5, voice: [], music: { file: 'videos/am/audio/music.wav', at: 0, from: 0, end: 5 }, timing_data: { 'words.json': { layer: null, shift_s: 0 } } },
      outputs: { 'mix.wav': sha256(path.join(av, 'audio', 'mix.wav')), 'music-only.wav': '0'.repeat(64) } }));
    const a1 = runIn(sp8, ['--video', 'am', '--lang', 'en']), a2 = runIn(sp8, ['--video', 'am', '--lang', 'es']);
    const refused = (x: { code: number | null; out: string }) => x.code === 2
      && /^subtitles: where videos\/am\/data\/words\.json's words are heard can't be told, so no subtitles were written: the recording the words were timed on \(mix\.wav\) isn't there and no sha256 says what it was: restore it, or give its audioSha256/m.test(x.out);
    expect('srt: words naming "mix.wav", a name two files played share, no file there, are refused (exit 2), it or its audioSha256 asked for; no subtitles written, no cue at 1.2 s',
      refused(a1) && refused(a2) && !existsSync(path.join(av, 'languages', 'en', 'subtitles.en.srt')) && !existsSync(path.join(av, 'languages', 'es', 'subtitles.es.srt')), a1.out + a2.out);
    mkdirSync(path.join(av, 'youtube'), { recursive: true });
    for (const [f, b] of Object.entries({ 'title.txt': 'A mix\n', 'description.txt': 'About a mix.\n', 'tags.txt': 'mix\n' })) writeFileSync(path.join(av, 'youtube', f), b);
    const ck = (args: string[]) => { const p = Bun.spawnSync(['bun', SCRIPT, 'check', '--video', 'am', ...args], { cwd: sp8, stdout: 'pipe', stderr: 'pipe', env: { ...process.env, CHROME_PATH: path.join(root, 'no-chrome.exe') } }); return { code: p.exitCode, out: p.stdout.toString() + p.stderr.toString() }; };
    const c1 = ck(['--full']), c2 = ck([]);
    const unsure = /\s+subtitles\s+where the narration \(videos\/am\/data\/words\.json\) is heard can't be told, so the subtitles can't be judged[^\n]*the recording the words were timed on \(mix\.wav\) isn't there/;
    expect('check: where the narration is heard can\'t be told (a name two files share): --full fails for it, the reason the subtitles can\'t be judged; a warning without --full',
      c1.code !== 0 && new RegExp(`FAIL${unsure.source}`).test(c1.out) && !/no subtitles\.<code>\.srt|no subtitles\.en\.srt/.test(c1.out)
      && new RegExp(`warn${unsure.source}`).test(c2.out), c1.out + c2.out);
    // codex's ninth review of 8f7dec2 (8): the same two files named mix.wav, words naming the bare name but with no
    // line ("lines": []) and a timed note (--notes, at 0.3 s for 1 s): no words to place, so nothing to refuse: the
    // note is written at 0.300-1.300 (it once exited 2)
    const nv = path.join(sp8, 'videos', 'an');
    mkdirSync(path.join(nv, 'data'), { recursive: true }); mkdirSync(path.join(nv, 'audio'), { recursive: true }); mkdirSync(path.join(nv, 'other'), { recursive: true });
    writeFileSync(path.join(nv, 'video.json'), JSON.stringify({ fps: 30, duration: 6, audio: [{ file: 'audio/mix.wav', at: 1, from: 0, dur: 1.5 }, { file: 'other/mix.wav', at: 3, from: 0, dur: 2 }] }));
    writeFileSync(path.join(nv, 'data', 'words.json'), JSON.stringify({ audio: 'mix.wav', lines: [] }));
    writeFileSync(path.join(nv, 'audio', 'mix.wav'), 'a mix'); writeFileSync(path.join(nv, 'other', 'mix.wav'), 'another mix');
    writeFileSync(path.join(sp8, 'an-notes.tsv'), '0:00.3\t1\t[On screen]\n');
    const n8 = runIn(sp8, ['--video', 'an', '--lang', 'en', '--notes', 'an-notes.tsv']);
    const n8f = path.join(nv, 'languages', 'en', 'subtitles.en.srt'), n8b = existsSync(n8f) ? readFileSync(n8f, 'utf8') : '';
    expect('srt: no words to place, a name two played files share: not refused, the timed note written at 0.300-1.300',
      n8.code === 0 && /^00:00:00,300 --> 00:00:01,300\n\[On screen\]$/m.test(n8b), n8.out + n8b);
    // codex's eighth review (4): no duration, one segment at 0 for 49/48 s at 24 fps: 24.5 frames, the render's 25
    // (1.042 s), so "Late." at 1.005 s, inside the segment (it ends at 1.020833 s), has its cue, to the video's end
    // (held 5/6 s, it starts before the word: a cue's shortest)
    const lv = path.join(sp8, 'videos', 'late');
    mkdirSync(path.join(lv, 'data'), { recursive: true }); mkdirSync(path.join(lv, 'audio'), { recursive: true });
    writeFileSync(path.join(lv, 'video.json'), JSON.stringify({ fps: 24, audio: [{ file: 'audio/narration.wav', at: 0, from: 0, dur: 49 / 48 }] }));
    writeFileSync(path.join(lv, 'audio', 'narration.wav'), 'a stand-in narration');
    writeFileSync(path.join(lv, 'data', 'words.json'), JSON.stringify({ audio: 'audio/narration.wav', lines: [{ text: 'Late.', words: [{ w: 'Late.', start: 1.005, end: 1.02 }] }] }));
    const l8 = runIn(sp8, ['--video', 'late', '--lang', 'en']);
    const l8f = path.join(lv, 'languages', 'en', 'subtitles.en.srt'), l8b = existsSync(l8f) ? readFileSync(l8f, 'utf8') : '';
    expect('srt: a segment at 0 for 49/48 s at 24 fps (no duration) ends the video at 25 frames, as the render does: "Late." at 1.005 s has its cue',
      l8.code === 0 && /^00:00:00,\d{3} --> 00:00:01,042\nLate\.$/m.test(l8b), l8.out + l8b);
  }
  {
    // codex's tenth review of 422f58d (1): one narration played in two segments that carry on one another, their
    // times evaluated before writing JSON: at 8/30 s from 0 for 32/30 s, then at 40/30 s from 32/30 s for 1 s
    // ("Hello." at 0.2-0.8 s: its cue at 0.467 s, as the file played whole has it; no file was written), and at 1/30 s
    // from 0 for 31/30 s, then at 32/30 s from 31/30 s (a word across the seam, 0.8-1.2 s: one cue; it was "Hello.
    // Hello."). youtube.ts check --full on the language's folder asks for the subtitles before they are written (it
    // passed without them) and passes after
    const sp10 = path.join(root, 'fix-tenth');
    const ck10 = (name: string) => { const p = Bun.spawnSync(['bun', SCRIPT, 'check', path.join('videos', name, 'youtube', 'en'), '--full'], { cwd: sp10, stdout: 'pipe', stderr: 'pipe', env: { ...process.env, CHROME_PATH: path.join(root, 'no-chrome.exe') } }); return { code: p.exitCode, out: p.stdout.toString() + p.stderr.toString() }; };
    const tenth = (name: string, segs: number[][], w: [number, number]) => {
      const vd = path.join(sp10, 'videos', name);
      for (const d of ['data', 'audio', path.join('youtube', 'en')]) mkdirSync(path.join(vd, d), { recursive: true });
      writeFileSync(path.join(vd, 'video.json'), JSON.stringify({ fps: 30, duration: 3, audio: segs.map(([at, from, dur]) => ({ file: 'audio/narration.wav', at, from, dur })) }));
      writeFileSync(path.join(vd, 'audio', 'narration.wav'), 'a stand-in narration');
      writeFileSync(path.join(vd, 'data', 'words.json'), JSON.stringify({ audio: 'audio/narration.wav', lines: [{ text: 'Hello.', words: [{ w: 'Hello.', start: w[0], end: w[1] }] }] }));
      writeFileSync(path.join(vd, 'youtube', 'en', 'title.txt'), 'A video\n');
      writeFileSync(path.join(vd, 'youtube', 'en', 'description.txt'), 'A short description.\n');
      const before = ck10(name), made = runIn(sp10, ['--video', name, '--lang', 'en']), after = ck10(name);
      const f = path.join(vd, 'languages', 'en', 'subtitles.en.srt'), body = existsSync(f) ? readFileSync(f, 'utf8') : '';
      return { before, made, after, body, cues: [...body.matchAll(/^(\S+) --> (\S+)\n(.+)$/gm)].map((m) => `${m[3]}@${m[1]}-${m[2]}`).join(' '), all: [before.out, made.out, body, after.out].join('\n') };
    };
    const asks = (x: { code: number | null; out: string }) => x.code !== 0 && /FAIL\s+package\s+languages\/en\/subtitles\.en\.srt is missing/.test(x.out);
    const passes = (x: { code: number | null; out: string }) => x.code === 0 && /ok\s+package\s+en: the title, the description and the subtitles/.test(x.out);
    const v1 = tenth('thirds', [[8 / 30, 0, 32 / 30], [40 / 30, 32 / 30, 1]], [0.2, 0.8]);
    const v2 = tenth('seam', [[1 / 30, 0, 31 / 30], [32 / 30, 31 / 30, 1]], [0.8, 1.2]);
    expect('srt: one narration split into two segments on one clock (offsets a microsecond apart as the render rounds them) has one cue, "Hello." at 0.467 s; check --full asks for it first, passes after',
      v1.made.code === 0 && /^Hello\.@00:00:00,467-/.test(v1.cues) && v1.cues.split(' ').length === 1 && asks(v1.before) && passes(v1.after), v1.all);
    expect('srt: a word across the seam of such a split (0.8-1.2 s, the segments\' offsets just over a microsecond apart in floating point) is one cue, not "Hello. Hello."; check --full asks for it first, passes after',
      v2.made.code === 0 && /^Hello\.@00:00:00,833-\S+$/.test(v2.cues) && (v2.body.match(/Hello\./g) ?? []).length === 1 && asks(v2.before) && passes(v2.after), v2.all);
    // codex's tenth review (10): take A mixed at 0 s and take B at 1 s, the words naming audio/b.wav with no
    // audioSha256 ("Hello.", 0.2-0.8 s), raw B replaced since by a hard link to A, the mix unchanged: the cue stays at
    // 1.200 s, where the record's input at that path, B, is placed (it moved to 0.200 s, A's)
    const lv = path.join(sp10, 'videos', 'link');
    mkdirSync(path.join(lv, 'data'), { recursive: true }); mkdirSync(path.join(lv, 'audio'), { recursive: true });
    writeFileSync(path.join(lv, 'video.json'), JSON.stringify({ fps: 30, duration: 4, audio: 'audio/mix.wav' }));
    writeFileSync(path.join(lv, 'data', 'words.json'), JSON.stringify({ audio: 'audio/b.wav', lines: [{ text: 'Hello.', words: [{ w: 'Hello.', start: 0.2, end: 0.8 }] }] }));
    writeFileSync(path.join(lv, 'audio', 'a.wav'), 'a stand-in for take A'); writeFileSync(path.join(lv, 'audio', 'b.wav'), 'a stand-in for take B');
    writeFileSync(path.join(lv, 'audio', 'mix.wav'), 'a stand-in for the mix of A and B');
    writeFileSync(path.join(lv, 'audio', 'mix.wav.request.json'), JSON.stringify({ data: { 'videos/link/data/words.json': sha256(path.join(lv, 'data', 'words.json')) },
      inputs: { 'videos/link/audio/a.wav': sha256(path.join(lv, 'audio', 'a.wav')), 'videos/link/audio/b.wav': sha256(path.join(lv, 'audio', 'b.wav')) },
      plan: { voice: [{ file: 'audio/a.wav', at: 0, dur: 1 }, { file: 'audio/b.wav', at: 1 }], duration: 3 },
      resolved: { duration: 3, voice: [
        { file: 'videos/link/audio/a.wav', at: 0, from: 0, end: 1, gain_db: 0, at_samples: 0, from_samples: 0, end_samples: 48000, sample_rate: 48000 },
        { file: 'videos/link/audio/b.wav', at: 1, from: 0, end: 3, gain_db: 0, at_samples: 48000, from_samples: 0, end_samples: 144000, sample_rate: 48000 }],
        music: null, timing_data: { 'words.json': { layer: null, shift_s: 0 } } },
      outputs: { 'mix.wav': sha256(path.join(lv, 'audio', 'mix.wav')), 'music-only.wav': '0'.repeat(64) } }));
    rmSync(path.join(lv, 'audio', 'b.wav'));
    linkSync(path.join(lv, 'audio', 'a.wav'), path.join(lv, 'audio', 'b.wav'));
    const k10 = runIn(sp10, ['--video', 'link', '--lang', 'en']);
    const k10f = path.join(lv, 'languages', 'en', 'subtitles.en.srt'), k10b = existsSync(k10f) ? readFileSync(k10f, 'utf8') : '';
    expect('srt: words naming take B, replaced since by a hard link to take A (the mix unchanged): the cue stays at 1.200 s, B\'s in the mix, not A\'s 0.200 s',
      k10.code === 0 && [...k10b.matchAll(/^(\S+) --> /gm)].map((m) => m[1]).join(' ') === '00:00:01,200', k10.out + k10b);
  }
  {
    // codex's eleventh review of df6fe8c (1): a stretch's edges to a microsecond, as snap and heard.ts compare times.
    // "First." at 0.15-1.05 s, "Second." at 41/30-2 s, at 30 fps: --to 41/30 s as snap writes it, or 1.366667 (a
    // third of a microsecond past "Second."'s start), holds "First." alone ("First. Second." was over the first
    // sentence); --from 1.0499996 (within a microsecond of "First."'s end) holds "Second." alone, and cuts no word
    const ep = path.join(root, 'fix-eleventh-edges');
    mkdirSync(path.join(ep, 'out'), { recursive: true });
    writeFileSync(path.join(ep, 'words.json'), JSON.stringify({ lines: [{ text: 'First. Second.', words: [{ w: 'First.', start: 0.15, end: 1.05 }, { w: 'Second.', start: 41 / 30, end: 2 }] }] }));
    const edge = (from: string, to: string, out: string) => {
      const x = runIn(ep, ['--words', 'words.json', '--lang', 'en', '--vertical', '--fps', '30', '--from', from, '--to', to, '--out', `out/${out}.srt`]);
      const f = path.join(ep, 'out', `${out}.srt`), body = existsSync(f) ? readFileSync(f, 'utf8') : '';
      return { ...x, text: [...body.matchAll(/^\d\d:\S+ --> \S+\n([\s\S]*?)(?:\n\n|\n?$)/gm)].map((m) => m[1].replace(/\n/g, ' ')).join(' | '), body };
    };
    const e1 = edge('0', String(41 / 30), 'exact'), e2 = edge('0', '1.366667', 'micro'), e3 = edge('1.0499996', '2', 'from');
    expect('srt --from/--to: a word starting within a microsecond of --to is outside the stretch (--to 1.3666666666666667 and 1.366667 hold "First." alone, and say no word is cut)',
      e1.code === 0 && e1.text === 'First.' && e2.code === 0 && e2.text === 'First.' && !/cuts the word/.test(e1.out + e2.out), e1.out + e1.body + e2.out + e2.body);
    expect('srt --from/--to: a word ending within a microsecond of --from is outside the stretch ("Second." alone, no word cut)',
      e3.code === 0 && e3.text === 'Second.' && !/cuts the word/.test(e3.out), e3.out + e3.body);
  }
  {
    // codex's eleventh review (2): a translation shown placement by placement, only where that placement plays its
    // original's words, spread over the parts of them the video plays. One take named in data/words.json, played by
    // video.json's segments; youtube.ts check --full on the language's folder agrees with what subtitles.ts writes
    const tp = path.join(root, 'fix-eleventh-placed');
    const ck11 = (name: string) => { const p = Bun.spawnSync(['bun', SCRIPT, 'check', path.join('videos', name, 'youtube', 'es'), '--full'], { cwd: tp, stdout: 'pipe', stderr: 'pipe', env: { ...process.env, CHROME_PATH: path.join(root, 'no-chrome.exe') } }); return { code: p.exitCode, out: p.stdout.toString() + p.stderr.toString() }; };
    const placedVideo = (name: string, duration: number, segs: number[][], said: [string, number, number][], es: string, before?: string) => {
      const vd = path.join(tp, 'videos', name);
      for (const d of ['data', 'audio', path.join('youtube', 'es'), path.join('languages', 'es')]) mkdirSync(path.join(vd, d), { recursive: true });
      writeFileSync(path.join(vd, 'video.json'), JSON.stringify({ fps: 30, duration, audio: segs.map(([at, from, dur]) => ({ file: 'audio/take.wav', at, from, dur })) }));
      writeFileSync(path.join(vd, 'audio', 'take.wav'), `a stand-in take for ${name}`);
      writeFileSync(path.join(vd, 'data', 'words.json'), JSON.stringify({ audio: 'audio/take.wav', lines: [{ text: said.map((w) => w[0]).join(' '), words: said.map(([w, start, end]) => ({ w, start, end })) }] }));
      writeFileSync(path.join(vd, 'languages', 'es', 'narration.txt'), es + '\n');
      writeFileSync(path.join(vd, 'youtube', 'es', 'title.txt'), 'Un vídeo\n');
      writeFileSync(path.join(vd, 'youtube', 'es', 'description.txt'), 'Una breve introducción.\n');
      if (before !== undefined) writeFileSync(path.join(vd, 'languages', 'es', 'subtitles.es.srt'), before);
      return vd;
    };
    const cuesOf = (f: string) => existsSync(f) ? [...readFileSync(f, 'utf8').matchAll(/^(\S+) --> (\S+)\n([\s\S]*?)(?:\n\n|\n?$)/gm)].map((m) => `${m[3].replace(/\n/g, ' ')}@${m[1]}`).join(' | ') : '';
    const okPackage = (x: { code: number | null; out: string }) => x.code === 0 && /ok\s+package\s+es: the title, the description and the subtitles/.test(x.out);
    // (a sentence the video plays only part of stops the run, codex's twelfth review, 7: the fixtures below play part
    // of theirs, so they pass --as-heard, the translation saying what is heard, and a run without it stops)
    const inPartOf = (x: { code: number | null; out: string }, es: string, heard: string, at: string) => x.code === 2
      && new RegExp(`^  "${es.replace(/[.!?]/g, '\\$&')}" \\(paragraph 1\\) at ${at.replace('.', '\\.')} s: the video plays "${heard.replace(/[.]/g, '\\.')}"`, 'm').test(x.out);
    const warned = (x: { out: string }, es: string, heard: string) => new RegExp(`warn\\s+subtitles\\.es\\.srt\\s+"${es.replace(/[.!?]/g, '\\$&')}" \\(paragraph 1\\) at [\\d.]+ s: the video plays "${heard.replace(/[.]/g, '\\.')}" of [^\\n]*: check the subtitles say what is heard`).test(x.out);
    // "Hello" 0-0.2 s, "world." 0.8-1 s, in Spanish "Hola mundo.": 0.3-0.5 s of the take (the pause alone) at 0, and
    // 0-0.2 s of it ("Hello") at 2 s. The Spanish once, at 2 s, as the English; nothing over the silence at 0 s (it
    // had "Hola mundo." at 0-0.833 s). "world." is never played: without --as-heard the run stops
    const hv = placedVideo('pause-then-word', 3, [[0, 0.3, 0.2], [2, 0, 0.2]], [['Hello', 0, 0.2], ['world.', 0.8, 1]], 'Hola mundo.');
    const h0 = ck11('pause-then-word'), hx = runIn(tp, ['--video', 'pause-then-word', '--lang', 'es']), h1 = runIn(tp, ['--video', 'pause-then-word', '--lang', 'es', '--as-heard']);
    const h2 = runIn(tp, ['--video', 'pause-then-word', '--lang', 'en']), h3 = ck11('pause-then-word');
    const hes = cuesOf(path.join(hv, 'languages', 'es', 'subtitles.es.srt')), hen = cuesOf(path.join(hv, 'languages', 'en', 'subtitles.en.srt'));
    expect('srt --as-heard: a translated sentence shows only where a placement plays its original\'s words: "Hola mundo." once, at 2 s with "Hello", nothing over the pause played at 0 s; check --full asks for it first, passes after with a warning naming it',
      inPartOf(hx, 'Hola mundo.', 'Hello ...', '2.00') && h1.code === 0 && hes === 'Hola mundo.@00:00:02,000' && h2.code === 0 && hen === 'Hello@00:00:02,000'
      && h0.code !== 0 && /subtitles\.es\.srt is missing/.test(h0.out) && okPackage(h3) && warned(h3, 'Hola mundo.', 'Hello ...'),
      [h0.out, hx.out, h1.out, hes, h2.out, hen, h3.out].join('\n'));
    // "Good" 0-0.2 s, "morning." 2-3 s, in Spanish "Hola!": only the first 0.5 s of the take plays, in a 3-second
    // video. Without --as-heard the run stops (exit 2), naming it ("Good ..."), the file from before kept; with it,
    // "Hola!" over the audible "Good" (it once said no narration was heard, removed the SRT from before, and check
    // --full failed), the stretch 0-3 s too; check --full passes, warning it is played in part
    const before = '1\n00:00:00,000 --> 00:00:01,000\nAntes\n';
    const gv = placedVideo('first-word', 3, [[0, 0, 0.5]], [['Good', 0, 0.2], ['morning.', 2, 3]], 'Hola!', before);
    const gx = runIn(tp, ['--video', 'first-word', '--lang', 'es']), gxBody = readFileSync(path.join(gv, 'languages', 'es', 'subtitles.es.srt'), 'utf8');
    const gy = runIn(tp, ['--video', 'first-word', '--lang', 'es', '--on', 'original', '--from', '0', '--to', '3', '--out', 'out/first-word.srt']);
    const g1 = runIn(tp, ['--video', 'first-word', '--lang', 'es', '--as-heard']), g2 = ck11('first-word');
    const g3 = runIn(tp, ['--video', 'first-word', '--lang', 'es', '--on', 'original', '--from', '0', '--to', '3', '--out', 'out/first-word.srt', '--as-heard']);
    expect('srt: a translated sentence whose original the video plays only the start of stops the run (exit 2, "Good ..." named, the file from before kept), the stretch 0-3 s too; --as-heard spreads it over what is heard ("Hola!" at 0 s), and check --full passes with a warning',
      inPartOf(gx, 'Hola!', 'Good ...', '0.00') && gxBody === before && /subtitles\.es\.srt, from before, is kept as it was/.test(gx.out) && /run this again with --as-heard/.test(gx.out)
      && inPartOf(gy, 'Hola!', 'Good ...', '0.00') && /move the stretch's edges/.test(gy.out)
      && g1.code === 0 && cuesOf(path.join(gv, 'languages', 'es', 'subtitles.es.srt')) === 'Hola!@00:00:00,000' && okPackage(g2) && warned(g2, 'Hola!', 'Good ...') && !/FAIL/.test(g2.out)
      && g3.code === 0 && cuesOf(path.join(tp, 'out', 'first-word.srt')) === 'Hola!@00:00:00,000', [gx.out, gy.out, g1.out, g2.out, g3.out].join('\n'));
    // the whole take at 0, and its first 0.5 s again at 4 s: two plays, the second of "Good" alone. Without --as-heard
    // the run stops for the second (it was named and left without a word, "Hola!" at 2 s alone); with it, "Hola!"
    // each time, at 2 s (spread over the speech, it falls on "morning.") and at 4 s. A stretch over that replay alone
    // (4-4.5 s) stops too, keeping its file from before; with --as-heard, "Hola!" there
    const rv = placedVideo('replayed', 6, [[0, 0, 3], [4, 0, 0.5]], [['Good', 0, 0.2], ['morning.', 2, 3]], 'Hola!');
    const rx = runIn(tp, ['--video', 'replayed', '--lang', 'es']), r1 = runIn(tp, ['--video', 'replayed', '--lang', 'es', '--as-heard']);
    mkdirSync(path.join(tp, 'out'), { recursive: true });
    writeFileSync(path.join(tp, 'out', 'replayed.srt'), before);
    const r2 = runIn(tp, ['--video', 'replayed', '--lang', 'es', '--on', 'original', '--from', '4', '--to', '4.5', '--out', 'out/replayed.srt']);
    const r2Body = readFileSync(path.join(tp, 'out', 'replayed.srt'), 'utf8');
    const r3 = runIn(tp, ['--video', 'replayed', '--lang', 'es', '--on', 'original', '--from', '4', '--to', '4.5', '--out', 'out/replayed.srt', '--as-heard']);
    expect('srt: a replay of part of a sentence stops the run ("Good ..." at 4 s), a stretch over it alone too, keeping its file; --as-heard shows "Hola!" each time it is played (2 s and 4 s), and in the stretch',
      inPartOf(rx, 'Hola!', 'Good ...', '4.00') && !/at 2\.00 s/.test(rx.out) && r1.code === 0 && cuesOf(path.join(rv, 'languages', 'es', 'subtitles.es.srt')) === 'Hola!@00:00:02,000 | Hola!@00:00:04,000'
      && inPartOf(r2, 'Hola!', 'Good ...', '4.00') && r2Body === before && /out\/replayed\.srt, from before, is kept as it was/.test(r2.out)
      && r3.code === 0 && cuesOf(path.join(tp, 'out', 'replayed.srt')) === 'Hola!@00:00:00,000', [rx.out, r1.out, r2.out, r3.out].join('\n'));
    // a pause cut out of a sentence (two segments on two clocks, "Hello" 0-0.4 s, then "my dear friend." from 1.3 s):
    // its Spanish once, spread over the two parts the video plays, none of it lost to the pause it doesn't ("querido"
    // fell there)
    const cv = placedVideo('pause-cut', 3, [[0, 0, 0.5], [0.5, 1.3, 0.5]], [['Hello', 0, 0.4], ['my', 1.3, 1.4], ['dear', 1.4, 1.55], ['friend.', 1.55, 1.7]], 'Hola mi querido amigo.');
    const c1 = runIn(tp, ['--video', 'pause-cut', '--lang', 'es']);
    const cbody = existsSync(path.join(cv, 'languages', 'es', 'subtitles.es.srt')) ? readFileSync(path.join(cv, 'languages', 'es', 'subtitles.es.srt'), 'utf8') : '';
    expect('srt: a sentence with a pause cut out shows its translation once, every word of it, across both parts ("Hola mi querido amigo.")',
      c1.code === 0 && ['Hola', 'mi', 'querido', 'amigo\\.'].every((w) => (cbody.match(new RegExp(`(^|\\s)${w}(?=\\s|$)`, 'gm')) ?? []).length === 1) && /^00:00:00,000 --> /m.test(cbody), c1.out + cbody);

    // codex's twelfth review (7): "Do not enter." (0-0.3, 0.5-0.8 and 1-1.5 s), in Spanish "No entres.", its first and
    // third words played back to back. English says "Do enter."; Spanish wrote "No entres." (exit 0), and check --full
    // passed. Now the run stops: exit 2, nothing written, the file from before kept, "Do ... enter." named; check
    // --full on that file from before warns, naming it, and fails nothing. Cutting only the pauses (every word heard)
    // still shows "No entres.", with no warning
    const dv = placedVideo('do-enter', 2, [[0, 0, 0.3], [0.3, 1, 0.5]], [['Do', 0, 0.3], ['not', 0.5, 0.8], ['enter.', 1, 1.5]], 'No entres.', before);
    const d1 = runIn(tp, ['--video', 'do-enter', '--lang', 'es']), d2 = runIn(tp, ['--video', 'do-enter', '--lang', 'en']), d3 = ck11('do-enter');
    expect('srt: a sentence played with a word cut out ("Do ... enter.") stops its translation: exit 2, "No entres." named with what is heard, the file from before kept; English says "Do enter."; check --full warns, never fails',
      inPartOf(d1, 'No entres.', 'Do ... enter.', '0.00') && /of "Do not enter\."/.test(d1.out) && readFileSync(path.join(dv, 'languages', 'es', 'subtitles.es.srt'), 'utf8') === before
      && d2.code === 0 && cuesOf(path.join(dv, 'languages', 'en', 'subtitles.en.srt')) === 'Do enter.@00:00:00,000'
      && d3.code === 0 && warned(d3, 'No entres.', 'Do ... enter.') && !/FAIL/.test(d3.out), [d1.out, d2.out, d3.out].join('\n'));
    const pv = placedVideo('do-not-enter', 2, [[0, 0, 0.3], [0.3, 0.5, 0.3], [0.6, 1, 0.5]], [['Do', 0, 0.3], ['not', 0.5, 0.8], ['enter.', 1, 1.5]], 'No entres.');
    const p1 = runIn(tp, ['--video', 'do-not-enter', '--lang', 'es']), p2 = ck11('do-not-enter');
    expect('srt: the same sentence with only its pauses cut (every word heard) shows "No entres." once, and check --full passes with no warning',
      p1.code === 0 && cuesOf(path.join(pv, 'languages', 'es', 'subtitles.es.srt')) === 'No entres.@00:00:00,000' && okPackage(p2) && !/warn\s+subtitles/.test(p2.out), p1.out + p2.out);
    // codex's twelfth review (8): "Good" 0-0.5 s, "morning." 0.5-1 s, in Spanish "Hola!", played as two placements at
    // 0 and 0.7 s (silence put in): Spanish said "Hola! Hola!". Once now, as with the second at 0.5 s; a genuine replay
    // (the whole take at 0 and 2 s) twice, and a replay split in two (each half again, at 2 and 2.7 s) twice
    const goodMorning: [string, number, number][] = [['Good', 0, 0.5], ['morning.', 0.5, 1]];
    const hola = (name: string, segs: number[][]) => { const vd = placedVideo(name, 4, segs, goodMorning, 'Hola!'); const x = runIn(tp, ['--video', name, '--lang', 'es']); return { ...x, got: cuesOf(path.join(vd, 'languages', 'es', 'subtitles.es.srt')) }; };
    const o1 = hola('hola-apart', [[0, 0, 0.5], [0.7, 0.5, 0.5]]), o2 = hola('hola-touching', [[0, 0, 0.5], [0.5, 0.5, 0.5]]);
    const o3 = hola('hola-replay', [[0, 0, 1], [2, 0, 1]]), o4 = hola('hola-replay-split', [[0, 0, 0.5], [0.7, 0.5, 0.5], [2, 0, 0.5], [2.7, 0.5, 0.5]]);
    expect('srt: a sentence split by silence put in shows its translation once ("Hola!", not "Hola! Hola!"), as when its halves touch; a replay twice, split in two or not',
      o1.code === 0 && o1.got === 'Hola!@00:00:00,000' && o2.code === 0 && o2.got === 'Hola!@00:00:00,000'
      && o3.code === 0 && o3.got === 'Hola!@00:00:00,000 | Hola!@00:00:02,000' && o4.code === 0 && o4.got === 'Hola!@00:00:00,000 | Hola!@00:00:02,000',
      [o1, o2, o3, o4].map((x) => `${x.got}\n${x.out}`).join('\n'));
    // a review: "Red car." (0-0.5 and 0.5-1 s) played back to front, "car." at 0 s and "Red" at 1 s, counted as the
    // whole sentence, and Spanish showed "rojo. Coche" for "Coche rojo.", no word missing. Now each half is a play of
    // its own, in part: the run stops (exit 2, the file from before kept), naming both; English shows what is heard,
    // "car. Red"; check --full warns, never fails
    const bv = placedVideo('backwards', 3, [[0, 0.5, 0.5], [1, 0, 0.5]], [['Red', 0, 0.5], ['car.', 0.5, 1]], 'Coche rojo.', before);
    const b1 = runIn(tp, ['--video', 'backwards', '--lang', 'es']), b2 = runIn(tp, ['--video', 'backwards', '--lang', 'en']), b3 = ck11('backwards');
    expect('srt: a sentence whose halves are played back to front ("car." then "Red") stops its translation: exit 2, one sentence in 2 places, both halves named, the file from before kept, never "rojo. Coche"; check --full warns, never fails',
      inPartOf(b1, 'Coche rojo.', '... car.', '0.00') && inPartOf(b1, 'Coche rojo.', 'Red ...', '1.00') && /part of a sentence \(in 2 places\)/.test(b1.out) && readFileSync(path.join(bv, 'languages', 'es', 'subtitles.es.srt'), 'utf8') === before
      && b2.code === 0 && cuesOf(path.join(bv, 'languages', 'en', 'subtitles.en.srt')) === 'car. Red@00:00:00,000'
      && b3.code === 0 && warned(b3, 'Coche rojo.', '... car.') && !/FAIL/.test(b3.out), [b1.out, b2.out, b3.out].join('\n'));
  }
  {
    // codex's twelfth review (9): every cue a positive, ordered interval as written. "We have prepared a surprise for
    // all our friends." ("We" 0-0.15 s, "have" from 0.16 s, the rest to 3 s), in Spanish "Hemos preparado una
    // sorpresa para todos nuestros amigos.", --duration 0.15 --vertical: cue two read 00:00:00,217 --> 00:00:00,150,
    // exit 0. It plays the sentence in part, so the run stops; with --as-heard, two cues in 0.15 s, and the second
    // doesn't fit two lines with the first: nothing written, the file from before kept, exit 2. In the original
    // language: a cue rounded to nothing at the end (0.4 ms of "Next.") joins the one before (it was 00:00:07,000 -->
    // 00:00:07,000), and two sentences in the last 0.1 s of a vertical stretch that don't fit two lines stop the run
    const cp = path.join(root, 'fix-twelfth-cues');
    mkdirSync(path.join(cp, 'out'), { recursive: true });
    const before = '1\n00:00:00,000 --> 00:00:01,000\nAntes\n';
    const ws = ['We', 'have', 'prepared', 'a', 'surprise', 'for', 'all', 'our', 'friends.'];
    writeFileSync(path.join(cp, 'words.json'), JSON.stringify({ lines: [{ text: ws.join(' '), words: ws.map((w, i) => ({ w, start: i ? 0.16 + (i - 1) * 0.355 : 0, end: i ? 0.16 + i * 0.355 - 0.005 : 0.15 })) }] }));
    writeFileSync(path.join(cp, 'es.txt'), 'Hemos preparado una sorpresa para todos nuestros amigos.\n');
    writeFileSync(path.join(cp, 'out', 'es.srt'), before);
    const run9 = (extra: string[]) => runIn(cp, ['--words', 'words.json', '--lang', 'es', '--translation', 'es.txt', '--duration', '0.15', '--vertical', '--out', 'out/es.srt', ...extra]);
    const k1 = run9([]), k2 = run9(['--as-heard']);
    const kept = readFileSync(path.join(cp, 'out', 'es.srt'), 'utf8') === before;
    expect('srt: a clipped translation never writes a cue ending before it starts: played in part, it stops; --as-heard, its second cue has no time and doesn\'t fit with the first: exit 2, the file from before kept',
      k1.code === 2 && /the video plays "We \.\.\." of "We have prepared a surprise for all our friends\."/.test(k1.out)
      && k2.code === 2 && /a subtitle would have no time on screen before the video's end \(0\.15 s\)/.test(k2.out) && /"todos nuestros amigos\." \(heard from [\d.]+ s\): it doesn't fit in two lines with the one before/.test(k2.out)
      && /out\/es\.srt, from before, is kept as it was/.test(k2.out) && kept, k1.out + k2.out);
    const slow = 'Seven seconds of slow words here.';
    writeFileSync(path.join(cp, 'slow.json'), JSON.stringify({ lines: [{ text: `${slow} Next.`, words: [...timed(slow, 0, 6.99), { w: 'Next.', start: 7, end: 7.5 }] }] }));
    const k3 = runIn(cp, ['--words', 'slow.json', '--lang', 'en', '--duration', '7.0004', '--out', 'out/slow.srt']);
    const slowBody = existsSync(path.join(cp, 'out', 'slow.srt')) ? readFileSync(path.join(cp, 'out', 'slow.srt'), 'utf8') : '';
    expect('srt: a cue rounded to no time at the video\'s end (0.4 ms of "Next.") joins the one before, every cue ending after it starts, and says so',
      k3.code === 0 && slowBody === `1\n00:00:00,000 --> 00:00:07,000\n${slow} Next.\n` && /1 subtitle\(s\) with no time of their own[^\n]*joined the one before/.test(k3.out), k3.out + slowBody);
    writeFileSync(path.join(cp, 'crammed.json'), JSON.stringify({ lines: [{ text: 'Everything starts right now. And then the rest follows.', words: [...timed('Everything starts right now.', 10, 0.05), ...timed('And then the rest follows.', 10.06, 0.03)] }] }));
    writeFileSync(path.join(cp, 'out', 'crammed.srt'), before);
    const k4 = runIn(cp, ['--words', 'crammed.json', '--lang', 'en', '--vertical', '--from', '10', '--to', '10.1', '--out', 'out/crammed.srt']);
    expect('srt: two sentences in the last 0.1 s of a vertical stretch, too long for two lines together, stop the run: exit 2, the file from before kept, end the stretch later',
      k4.code === 2 && /no time on screen before the stretch's end \(10\.10 s\)/.test(k4.out) && /end the stretch later \(--to\)/.test(k4.out)
      && readFileSync(path.join(cp, 'out', 'crammed.srt'), 'utf8') === before, k4.out);
  }
  {
    // codex's eleventh review (10): a take placed in the mix at 6003 samples (48 kHz), played raw at 6400 from 3200
    // for 42005, then the mix at 48405 from 51208: 3200 samples later in the video both ways, though the offsets come
    // out at 66,666 and 66,668 microseconds as each time is rounded. "Hello." at 0.8-1.2 s, across the seam: once
    const S = 48000, mp = path.join(root, 'fix-eleventh-samples'), mv = path.join(mp, 'videos', 'v');
    mkdirSync(path.join(mv, 'data'), { recursive: true }); mkdirSync(path.join(mv, 'audio'), { recursive: true });
    writeFileSync(path.join(mv, 'video.json'), JSON.stringify({ fps: 30, duration: 3, audio: [{ file: 'audio/take.wav', at: 6400 / S, from: 3200 / S, dur: 42005 / S }, { file: 'audio/mix.wav', at: 48405 / S, from: 51208 / S, dur: 1 }] }));
    writeFileSync(path.join(mv, 'data', 'words.json'), JSON.stringify({ audio: 'audio/take.wav', lines: [{ text: 'Hello.', words: [{ w: 'Hello.', start: 0.8, end: 1.2 }] }] }));
    writeFileSync(path.join(mv, 'audio', 'take.wav'), 'a stand-in take'); writeFileSync(path.join(mv, 'audio', 'mix.wav'), 'a stand-in mix of the take');
    writeFileSync(path.join(mv, 'audio', 'mix.wav.request.json'), JSON.stringify({ data: { 'videos/v/data/words.json': sha256(path.join(mv, 'data', 'words.json')) },
      inputs: { 'videos/v/audio/take.wav': sha256(path.join(mv, 'audio', 'take.wav')) }, outputs: { 'mix.wav': sha256(path.join(mv, 'audio', 'mix.wav')) },
      resolved: { duration: 3, voice: [{ file: 'videos/v/audio/take.wav', at: 6003 / S, from: 0, end: (6003 + 2 * S) / S, at_samples: 6003, from_samples: 0, end_samples: 6003 + 2 * S, sample_rate: S }], music: null, timing_data: { 'words.json': { layer: null, shift_s: 0 } } } }));
    const m1 = runIn(mp, ['--video', 'v', '--lang', 'en']);
    const mbody = existsSync(path.join(mv, 'languages', 'en', 'subtitles.en.srt')) ? readFileSync(path.join(mv, 'languages', 'en', 'subtitles.en.srt'), 'utf8') : '';
    expect('srt: a take played raw, then inside the mix that placed it to a sample (both 3200 samples later), says a word across the seam once, not "Hello. Hello."',
      m1.code === 0 && (mbody.match(/Hello\./g) ?? []).length === 1 && /^00:00:00,867 --> /m.test(mbody), m1.out + mbody);
  }
  {
    // codex's thirtieth review (3, 7): which files a whole video's run that hears nothing names, and what it says of
    // each. Video v, 2 s, its one word at 3 s (never heard); w, its word at 0.2 s. (1) videos/v/languages/en/ a
    // junction to w's: the default run is refused, w named; --out videos/v/youtube/subtitles.en.srt, v's own file,
    // names that file alone, to delete if the video has no speech now (it named w's file through the link too, the
    // one its upload reads, under "delete them yourself"). (v's youtube/ a junction to w's, holding the only SRT, is
    // "fix-stale-other-video" above: w's file left, never under a delete)
    const has = (p: string, f: string, body: string) => existsSync(path.join(p, f)) && readFileSync(path.join(p, f), 'utf8') === body;
    const words = (at: number) => JSON.stringify({ language: 'en', source: { language: 'en' }, lines: [{ text: 'Late.', words: [{ w: 'Late.', start: at, end: at + 0.8 }] }] });
    const cue = '1\n00:00:00,200 --> 00:00:01,200\nLate.\n', old = '1\n00:00:00,200 --> 00:00:01,200\nAntes.\n';
    const ap = project('r30-linked-language', 2, { 'videos/v/data/words.json': words(3), 'videos/v/youtube/title.txt': 'V',
      'videos/w/video.json': JSON.stringify({ fps: 30, duration: 2, audio: null }), 'videos/w/data/words.json': words(0.2), 'videos/w/youtube/title.txt': 'W',
      'videos/w/languages/en/subtitles.en.srt': cue });
    mkdirSync(path.join(ap, 'videos', 'v', 'languages'), { recursive: true });
    symlinkSync(path.join(ap, 'videos', 'w', 'languages', 'en'), path.join(ap, 'videos', 'v', 'languages', 'en'), 'junction');
    const a1 = runIn(ap, ['--video', 'v', '--lang', 'en']);
    writeFileSync(path.join(ap, 'videos', 'v', 'youtube', 'subtitles.en.srt'), cue);
    const a2 = runIn(ap, ['--video', 'v', '--lang', 'en', '--out', 'videos/v/youtube/subtitles.en.srt']);
    expect('srt: nothing heard, languages/en/ a junction to another video\'s: the default run is refused, w named; --out the older youtube/ copy names that file alone, to delete, never w\'s through the link',
      a1.code === 2 && /videos\/w/.test(a1.out) && a2.code === 2 && has(ap, 'videos/w/languages/en/subtitles.en.srt', cue) && has(ap, 'videos/v/youtube/subtitles.en.srt', cue)
      && /Nothing was removed: videos\/v\/youtube\/subtitles\.en\.srt \(the file --out names\) is still there\. If the video has no speech now, delete it yourself/.test(a2.out)
      && !/languages\/en\/subtitles\.en\.srt/.test(a2.out), a1.out + a2.out);
    // (2) the Spanish translation, --out videos/v/youtube/subtitles.es.srt, there from before: the run said there was
    // no subtitle file for it (the --out file was taken for the older copy, which a translation has none of); with
    // languages/es/'s file there too, it named that one alone. An --out of its own names that file, and only that
    const ep = project('r30-out-es', 2, { 'videos/v/data/words.json': words(3), 'videos/v/languages/es/narration.txt': 'Tarde.\n', 'videos/v/youtube/subtitles.es.srt': old });
    const e1 = runIn(ep, ['--video', 'v', '--lang', 'es', '--out', 'videos/v/youtube/subtitles.es.srt']);
    writeFileSync(path.join(ep, 'videos', 'v', 'languages', 'es', 'subtitles.es.srt'), old);
    const e2 = runIn(ep, ['--video', 'v', '--lang', 'es', '--out', 'videos/v/youtube/subtitles.es.srt']);
    const outOnly = (x: { code: number | null; out: string }) => x.code === 2 && !/There is no subtitle file/.test(x.out) && !/languages\/es\/subtitles\.es\.srt/.test(x.out)
      && /Nothing was removed: videos\/v\/youtube\/subtitles\.es\.srt \(the file --out names\) is still there\. If the video has no speech now, delete it yourself/.test(x.out);
    expect('srt: nothing heard, a translation\'s --out to youtube/subtitles.es.srt names that file, there from before, alone (never "no subtitle file", nor languages/es/\'s in its place); both kept',
      outOnly(e1) && outOnly(e2) && has(ep, 'videos/v/youtube/subtitles.es.srt', old) && has(ep, 'videos/v/languages/es/subtitles.es.srt', old), e1.out + e2.out);
    // (3) where a folder minds case: youtube/Subtitles.en.srt, youtube/subtitles.en.srt and languages/en/'s, three
    // files, and --out videos/v/youtube/Subtitles.en.srt: that file alone is named (the other two were, the older copy
    // by a name read alike, and not the --out file)
    const cr = path.join(root, 'r30-cased');
    mkdirSync(cr, { recursive: true });
    if (process.platform === 'win32') Bun.spawnSync(['fsutil.exe', 'file', 'setCaseSensitiveInfo', cr, 'enable'], { stdout: 'pipe', stderr: 'pipe' });
    const cp = project(path.join('r30-cased', 'p'), 2, { 'videos/v/data/words.json': words(3), 'videos/v/languages/en/subtitles.en.srt': cue, 'videos/v/youtube/subtitles.en.srt': cue, 'videos/v/youtube/Subtitles.en.srt': old });
    if (has(cp, 'videos/v/youtube/subtitles.en.srt', cue) && has(cp, 'videos/v/youtube/Subtitles.en.srt', old)) {
      const c1 = runIn(cp, ['--video', 'v', '--lang', 'en', '--out', 'videos/v/youtube/Subtitles.en.srt']);
      expect('srt: nothing heard, where a folder minds case, --out youtube/Subtitles.en.srt beside youtube/subtitles.en.srt names that file alone; all three kept',
        c1.code === 2 && /Nothing was removed: videos\/v\/youtube\/Subtitles\.en\.srt \(the file --out names\) is still there\. If the video has no speech now, delete it yourself/.test(c1.out)
        && !/subtitles\.en\.srt \(|languages\/en\/subtitles/.test(c1.out) && has(cp, 'videos/v/youtube/subtitles.en.srt', cue) && has(cp, 'videos/v/youtube/Subtitles.en.srt', old)
        && has(cp, 'videos/v/languages/en/subtitles.en.srt', cue), c1.out);
    } else console.log('skip  srt: --out by a name another file has in another case (no folder here can be made to mind case)');
  }
  {
    // codex's thirty-first review (1): none of the narration heard (a 2 s video, its words at 3 s), a note at 0.2 s,
    // and languages/en/subtitles.en.srt holding "Hello." from before. The note alone replaced it, exit 0; a whole
    // video's run with only notes to write never rewrites a file holding other subtitles now: exit 2, the file kept
    // and named, to delete if the video has no speech now, then run again. Deleted, the note is written; run again
    // over a file holding only that note, it is written again
    const has = (p: string, f: string, body: string) => existsSync(path.join(p, f)) && readFileSync(path.join(p, f), 'utf8') === body;
    const hello = '1\n00:00:01,000 --> 00:00:02,000\nHello.\n', en = 'videos/v/languages/en/subtitles.en.srt';
    const gp = project('r31-notes-over-speech', 2, { 'videos/v/data/words.json': wordsOf(['Too late.', 3, 1]), 'videos/v/languages/en/notes.tsv': '0.2\t1\tMap label\n', [en]: hello });
    const g1 = runIn(gp, ['--video', 'v', '--lang', 'en']), g1kept = has(gp, en, hello);
    rmSync(path.join(gp, en));
    const g2 = runIn(gp, ['--video', 'v', '--lang', 'en']), g2body = existsSync(path.join(gp, en)) ? readFileSync(path.join(gp, en), 'utf8') : '';
    const g3 = runIn(gp, ['--video', 'v', '--lang', 'en']);
    expect('srt: none of the narration heard, only a note to write over a file holding "Hello.": nothing written (exit 2), the file kept and named, to delete, then run again; deleted, the note is written, and again over itself',
      g1.code === 2 && g1kept && /none of the narration \(videos\/v\/data\/words\.json\) is heard in the video[^\n]*, and only its notes would be written, over videos\/v\/languages\/en\/subtitles\.en\.srt, which holds other subtitles than these \(spoken ones from before, say\)\./.test(g1.out)
      && /\n  Nothing was changed: videos\/v\/languages\/en\/subtitles\.en\.srt \(the one its upload reads\) is still there\. If the video has no speech now, delete it yourself, then run this again \(its notes are written then\)/.test(g1.out)
      && g2.code === 0 && /Map label/.test(g2body) && !/Hello/.test(g2body) && g3.code === 0 && has(gp, en, g2body), [g1, g2, g3].map((x) => x.out).join('\n'));
    // (2) a dub's placement that can't be read as one (a word null, lines not a list, null) is no proof the
    // translation changed: it was taken for a placement from another text, and the Spanish file, timed on the dub
    // ("Tarde." at 1 s), was rewritten on the original's timing (0.2 s), exit 0. Now nothing is written (exit 2), the
    // placement named. One placed from another text still falls back to the original's timing, said
    const dp = project('r31-damaged-placement', 2, { 'videos/v/data/words.json': JSON.stringify({ language: 'en', source: { language: 'en' }, lines: [{ text: 'Late.', words: [{ w: 'Late.', start: 0.2, end: 0.7 }] }] }),
      'videos/v/languages/es/narration.txt': 'Tarde.\n', 'videos/v/dub/es/data/words-placed.json': JSON.stringify({ lines: [{ text: 'Tarde.', words: [{ w: 'Tarde.', start: 1, end: 1.7 }] }] }) });
    const placed = path.join(dp, 'videos', 'v', 'dub', 'es', 'data', 'words-placed.json'), es = path.join(dp, 'videos', 'v', 'languages', 'es', 'subtitles.es.srt');
    const d0 = runIn(dp, ['--video', 'v', '--lang', 'es']), d0body = existsSync(es) ? readFileSync(es, 'utf8') : '';
    const damaged = ['{"lines":[{"words":[null]}]}', '{"lines":{}}', 'null'].map((body) => { writeFileSync(placed, body); return { body, ...runIn(dp, ['--video', 'v', '--lang', 'es']), kept: readFileSync(es, 'utf8') === d0body }; });
    writeFileSync(placed, JSON.stringify({ lines: [{ text: 'Antes.', words: [{ w: 'Antes.', start: 1, end: 1.7 }] }] }));
    const d4 = runIn(dp, ['--video', 'v', '--lang', 'es']), d4body = readFileSync(es, 'utf8');
    expect('srt: a dub placement that can\'t be read as one (a word null, lines not a list, null) writes nothing (exit 2), the dub\'s file kept, the placement named; one from another text still falls back to the original\'s timing',
      d0.code === 0 && /^1\n00:00:01,000 --> [^\n]*\nTarde\./.test(d0body)
      && damaged.every((x) => x.code === 2 && x.kept && /the dub placed for es, videos\/v\/dub\/es\/data\/words-placed\.json, can't be read as a placement \([^)]+\)[^\n]*nothing was written or removed/.test(x.out))
      && d4.code === 0 && /placed from another text than narration\.txt: timed on the original instead/.test(d4.out) && /^1\n00:00:00,200 --> [^\n]*\nTarde\./.test(d4body),
      [d0, ...damaged, d4].map((x) => x.out).join('\n') + d0body + d4body);
  }
  {
    // codex's thirty-second review. (A) a whole video's run that hears none of the original narration changes no file
    // there but to the same bytes, whatever would replace it. Each project's English word is past its end, or gone
    const keep = (p: string, f: string) => existsSync(path.join(p, f)) ? readFileSync(path.join(p, f), 'utf8') : '(gone)';
    const said = (text: string, t: number) => JSON.stringify({ language: 'en', source: { language: 'en' }, lines: [{ text, words: [{ w: text, start: t, end: t + 0.7 }] }] });
    const ES = 'videos/v/languages/es/subtitles.es.srt', EN = 'videos/v/languages/en/subtitles.en.srt', antes = '1\n00:00:00,200 --> 00:00:01,200\nAntes.\n';
    const placement = (w: string, start: number, end: number) => JSON.stringify({ lines: [{ text: w, words: [{ w, start, end }] }] });
    // (1) the Spanish dub placed ("Tarde." at 0.4-1.5 s) over "Antes.", the English word at 3 s in a 2 s video: the
    // dub's cues aren't notes, so nothing guarded them, and "Antes." was replaced, exit 0. Kept now, exit 2, named;
    // deleted, the dub's words are written; again, the same bytes, left as they are
    const ap = project('r32-dub-over-speech', 2, { 'videos/v/data/words.json': said('Late.', 3), 'videos/v/languages/es/narration.txt': 'Tarde.\n', [ES]: antes,
      'videos/v/dub/es/data/words-placed.json': placement('Tarde.', 0.4, 1.5) });
    const a1 = runIn(ap, ['--video', 'v', '--lang', 'es']), a1kept = keep(ap, ES) === antes;
    rmSync(path.join(ap, ES));
    const a2 = runIn(ap, ['--video', 'v', '--lang', 'es']), a2body = keep(ap, ES);
    const a3 = runIn(ap, ['--video', 'v', '--lang', 'es']);
    expect('srt: none of the original narration heard, a placed dub over a file holding other subtitles ("Antes."): nothing changed (exit 2), the file named; deleted, the dub\'s words written; again, the same bytes, left as they are',
      a1.code === 2 && a1kept && /none of the narration \(videos\/v\/data\/words\.json\) is heard in the video[^\n]*, and only the dub's words would be written, over videos\/v\/languages\/es\/subtitles\.es\.srt, which holds other subtitles than these/.test(a1.out)
      && a2.code === 0 && /^1\n00:00:00,400 --> [^\n]*\nTarde\.\n$/.test(a2body) && a3.code === 0 && keep(ap, ES) === a2body && /holds these subtitles already: left as it is/.test(a3.out),
      [a1, a2, a3].map((x) => x.out).join('\n') + a2body);
    // (2) "Go." at 0.2 s and a note "Go." at 2.5 s in a 4 s video: two cues. The word moved to 6 s, the note alone,
    // "Go." at 2.5 s, replaced both (one note's text stood for every cue saying it). (3) "Now here." at 0.2 s, a note
    // "Nowhere." there: "Now here.". Moved, the note replaced it (spaces aside, the same text). (4) "Different.", a
    // note "Start" there: with no word timed now (no line, or a line with no word), the note replaced it. Each kept now
    const cases = [['r32-go-twice', 'Go.', '2.5\t1\tGo.\n'], ['r32-now-here', 'Now here.', '0.2\t1\tNowhere.\n'], ['r32-empty-words', 'Different.', '0.2\t1\tStart\n']].map(([name, text, note]) => {
      const p = project(name, 4, { 'videos/v/data/words.json': said(text, 0.2), 'videos/v/languages/en/notes.tsv': note });
      const first = runIn(p, ['--video', 'v', '--lang', 'en']), body = keep(p, EN);
      const after = (name === 'r32-empty-words' ? [JSON.stringify({ language: 'en', source: { language: 'en' }, lines: [] }), JSON.stringify({ language: 'en', source: { language: 'en' }, lines: [{ text, words: [] }] })] : [said(text, 6)])
        .map((words) => { writeFileSync(path.join(p, 'videos', 'v', 'data', 'words.json'), words); return { ...runIn(p, ['--video', 'v', '--lang', 'en']), kept: keep(p, EN) === body }; });
      return { name, first, body, after };
    });
    expect('srt: none of the narration heard (moved past the end, or no word timed), notes alone over a file holding speech ("Go." twice, "Now here.", "Different."): nothing changed (exit 2), the file named',
      cases.every((c) => c.first.code === 0 && c.body.includes(cases.indexOf(c) === 1 ? 'Now here.' : cases.indexOf(c) === 2 ? 'Different.' : 'Go.') && c.after.every((x) => x.code === 2 && x.kept
        && /and only its notes would be written, over videos\/v\/languages\/en\/subtitles\.en\.srt, which holds other subtitles than these/.test(x.out)))
      && (cases[0].body.match(/Go\./g) ?? []).length === 2, JSON.stringify(cases.map((c) => ({ name: c.name, first: c.first.code, body: c.body, after: c.after.map((x) => [x.code, x.kept, x.out.slice(0, 400)]) }))));
    // (E) a placement whose word ends before it starts (1.2 to 0.5 s: shown from 1.167 s over "Keep."), or whose
    // "source" is a list (a fallback to the original's timing, exit 0): can't be read as one, so nothing is written
    const ep = project('r32-placement-shapes', 2, { 'videos/v/data/words.json': said('Late.', 0.2), 'videos/v/languages/es/narration.txt': 'Tarde.\n', [ES]: '1\n00:00:00,200 --> 00:00:01,000\nKeep.\n' });
    const ePlaced = path.join(ep, 'videos', 'v', 'dub', 'es', 'data', 'words-placed.json');
    mkdirSync(path.dirname(ePlaced), { recursive: true });
    const shapes = [['{"source":{"paragraphs":["Tarde."]},"lines":[{"words":[{"w":"Tarde.","start":1.2,"end":0.5}]}]}', /line 1, word 1 \("Tarde\."\) ends before it starts \(1\.2 to 0\.5 s\)/],
      ['{"source":[],"lines":[{"words":[{"w":"Antes.","start":1,"end":1.5}]}]}', /its "source" isn't an object/]].map(([body, why]) => {
      writeFileSync(ePlaced, body as string);
      return { ...runIn(ep, ['--video', 'v', '--lang', 'es']), kept: /Keep\./.test(keep(ep, ES)), why: why as RegExp };
    });
    expect('srt: a placement whose word ends before it starts, or whose "source" is a list, can\'t be read as one: nothing written (exit 2), the file kept',
      shapes.every((x) => x.code === 2 && x.kept && /can't be read as a placement/.test(x.out) && x.why.test(x.out)), shapes.map((x) => x.out).join('\n'));
    // (H) the original voice's subtitles in a file of their own (--on original --out separate.srt) never read the dub's
    // placement: "{" stopped them (exit 2), while a placement with a null word didn't. The whole video's still stop
    writeFileSync(ePlaced, '{');
    const h1 = runIn(ep, ['--video', 'v', '--lang', 'es', '--on', 'original', '--out', 'separate.srt']), h2 = runIn(ep, ['--video', 'v', '--lang', 'es']);
    expect('srt: --on original with a file of its own never reads the dub\'s placement ("{" written there): its subtitles, on the original\'s timing (exit 0); the whole video\'s stop',
      h1.code === 0 && /^1\n00:00:00,200 --> [^\n]*\nTarde\./.test(keep(ep, 'separate.srt')) && h2.code === 2 && /Keep\./.test(keep(ep, ES)), h1.out + h2.out);
    // (P3) notes alone, none of the narration heard, written to a WebVTT file of its own (--out now.vtt): written; run
    // again, the same bytes, left as they are (it stopped: the file was read as SubRip, and called unreadable)
    const vp = project('r32-vtt-again', 2, { 'videos/v/data/words.json': said('Late.', 3), 'videos/v/languages/es/narration.txt': 'Tarde.\n', 'videos/v/languages/es/notes.tsv': '0.2\t1\tMap & <label>\n' });
    const v1 = runIn(vp, ['--video', 'v', '--lang', 'es', '--out', 'now.vtt']), v1body = keep(vp, 'now.vtt');
    const v2 = runIn(vp, ['--video', 'v', '--lang', 'es', '--out', 'now.vtt']);
    expect('srt: notes alone in a WebVTT file, written again: the same bytes, left as they are (exit 0; it stopped, the file read as SubRip)',
      v1.code === 0 && /^WEBVTT\n\n1\n[^\n]*\nMap &amp; &lt;label&gt;\n$/.test(v1body) && v2.code === 0 && keep(vp, 'now.vtt') === v1body && /left as it is/.test(v2.out), v1.out + v2.out + v1body);
    // (B) no run that hears nothing removes a file: words given by path (--words), none before the end, over a file
    // from before: kept, named, exit 2 (it was removed); a stretch's: the fix-early case above
    const wp = path.join(root, 'r32-words-nothing');
    mkdirSync(wp, { recursive: true });
    writeFileSync(path.join(wp, 'w.json'), said('Late.', 5));
    writeFileSync(path.join(wp, 'x.srt'), antes);
    const w1 = runIn(wp, ['--words', 'w.json', '--lang', 'en', '--out', 'x.srt', '--duration', '2']);
    expect('srt: --words with nothing heard and no note keeps its file from before: named, nothing removed (exit 2)',
      w1.code === 2 && keep(wp, 'x.srt') === antes && /none of the narration is heard \(no word of it before the end\), and there is no note; x\.srt holds subtitles from before, and nothing was removed: delete it yourself if there is no speech, then run again/.test(w1.out), w1.out);
    // (C) --print: what a run would write on stdout, byte for byte; nothing written, made or removed anywhere (the
    // tree before and after, every file's bytes and time, every folder's time): the video's own subtitles where the
    // run writes them (the older youtube/ copy, rewritten in place while languages/en/ has none), a WebVTT file in a
    // folder not made yet, a stretch, a dub over other subtitles while none of the original is heard (the run stops
    // there: --print changes nothing, so prints them), nothing to write (exit 3), a placement it can't read (exit 2)
    const printOf = (dir: string, args: string[]) => { const x = Bun.spawnSync(['bun', SUBS, ...args, '--print'], { cwd: dir, stdout: 'pipe', stderr: 'pipe' }); return { code: x.exitCode, out: x.stdout.toString(), err: x.stderr.toString() }; };
    const tree = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => {
      const f = path.join(d, e.name), st = lstatSync(f);
      return e.isDirectory() ? [`${f}/ ${st.mtimeMs}`, ...tree(f)] : [`${f} ${st.size} ${st.mtimeMs} ${sha256(f)}`];
    }).sort();
    const pp = project('r32-print', 2, { 'videos/v/data/words.json': said('Hello.', 0.2), 'videos/v/youtube/subtitles.en.srt': antes,
      'videos/v/languages/es/narration.txt': 'Hola.\n', 'videos/v/dub/es/data/words-placed.json': '{"lines":{}}' });
    const gp2 = project('r32-print-guard', 2, { 'videos/v/data/words.json': said('Late.', 3), 'videos/v/languages/es/narration.txt': 'Tarde.\n', [ES]: antes,
      'videos/v/dub/es/data/words-placed.json': placement('Tarde.', 0.4, 1.5) });
    const np = project('r32-print-none', 2, { 'videos/v/data/words.json': said('Late.', 3), [EN]: antes });
    const before = [pp, gp2, np].flatMap(tree);
    const pr = { own: printOf(pp, ['--video', 'v', '--lang', 'en']), vtt: printOf(pp, ['--video', 'v', '--lang', 'en', '--out', 'new/dir/x.vtt']),
      stretch: printOf(pp, ['--video', 'v', '--lang', 'en', '--from', '0.1', '--to', '1', '--out', 'videos/v/shorts/s/en.srt']), broken: printOf(pp, ['--video', 'v', '--lang', 'es']),
      guard: printOf(gp2, ['--video', 'v', '--lang', 'es']), none: printOf(np, ['--video', 'v', '--lang', 'en']) };
    const after = [pp, gp2, np].flatMap(tree), same = before.join('\n') === after.join('\n');
    const real = runIn(pp, ['--video', 'v', '--lang', 'en']), written = keep(pp, 'videos/v/youtube/subtitles.en.srt');
    const guarded = runIn(gp2, ['--video', 'v', '--lang', 'es']);
    expect('srt --print: on stdout what a run writes, byte for byte (SubRip, WebVTT, a stretch\'s; a dub the run keeps out, exit 4); nothing written, made or removed anywhere; 3 with nothing to write, 2 where a run stops, said on stderr',
      same && !existsSync(path.join(pp, 'new')) && !existsSync(path.join(pp, 'videos', 'v', 'shorts')) && !existsSync(path.join(pp, 'videos', 'v', 'languages', 'en'))
      && pr.own.code === 0 && pr.own.err === '' && real.code === 0 && written === pr.own.out && /Hello\./.test(written)
      && pr.vtt.code === 0 && /^WEBVTT\n\n1\n00:00:00\.200 --> /.test(pr.vtt.out) && pr.stretch.code === 0 && /^1\n00:00:00,0\d\d --> [^\n]*\nHello\.\n$/.test(pr.stretch.out)
      && pr.guard.code === 4 && /^1\n00:00:00,400 --> [^\n]*\nTarde\.\n$/.test(pr.guard.out) && guarded.code === 2 && keep(gp2, ES) === antes
      && pr.none.code === 3 && pr.none.out === '' && /nothing to print: none of the narration is heard in the video, and there is no note/.test(pr.none.err)
      && pr.broken.code === 2 && pr.broken.out === '' && /can't be read as a placement/.test(pr.broken.err),
      `${same ? '' : `tree changed:\n${after.filter((x) => !before.includes(x)).join('\n')}\n--\n${before.filter((x) => !after.includes(x)).join('\n')}\n`}${JSON.stringify(pr)}\n${real.out}`);
  }
  {
    // codex's thirty-third review
    const keep = (p: string, f: string) => existsSync(path.join(p, f)) ? readFileSync(path.join(p, f), 'utf8') : '(gone)';
    const spokenAt = (...ws: [string, number, number][]) => JSON.stringify({ language: 'en', source: { language: 'en' }, lines: [{ text: ws.map(([w]) => w).join(' ').trim() || 'Late.', words: ws.map(([w, start, end]) => ({ w, start, end })) }] });
    const printOf = (dir: string, args: string[]) => { const x = Bun.spawnSync(['bun', SUBS, ...args, '--print'], { cwd: dir, stdout: 'pipe', stderr: 'pipe' }); return { code: x.exitCode, out: x.stdout.toString(), err: x.stderr.toString() }; };
    const ES = 'videos/v/languages/es/subtitles.es.srt', EN = 'videos/v/languages/en/subtitles.en.srt';
    const placement = (w: string, start: number, end: number) => JSON.stringify({ lines: [{ text: w, words: [{ w, start, end }] }] });
    // (1) the original heard ("Late." at 0.2 s in a 5 s video), the Spanish dub placed ("Tarde." at 3 s), a note
    // "Mapa": both written. The dub moved past the end (6 s): only the note would be written, and the original heard,
    // nothing kept the file ("Tarde." replaced, exit 0). Kept now, exit 2, named; --print gives the note, exit 4;
    // deleted, the note is written; again, the same bytes, left as they are
    const dp = project('r33-dub-past-end', 5, { 'videos/v/data/words.json': spokenAt(['Late.', 0.2, 0.8]), 'videos/v/languages/es/narration.txt': 'Tarde.\n',
      'videos/v/languages/es/notes.tsv': '0.2\t1\tMapa\n', 'videos/v/dub/es/data/words-placed.json': placement('Tarde.', 3, 3.8) });
    const d1 = runIn(dp, ['--video', 'v', '--lang', 'es']), d1body = keep(dp, ES);
    writeFileSync(path.join(dp, 'videos', 'v', 'dub', 'es', 'data', 'words-placed.json'), placement('Tarde.', 6, 6.8));
    const dPrint = printOf(dp, ['--video', 'v', '--lang', 'es']), d2 = runIn(dp, ['--video', 'v', '--lang', 'es']), dKept = keep(dp, ES) === d1body;
    rmSync(path.join(dp, ES));
    const d3 = runIn(dp, ['--video', 'v', '--lang', 'es']), d3body = keep(dp, ES), d4 = runIn(dp, ['--video', 'v', '--lang', 'es']);
    expect('srt: the original heard, the dub it follows moved past the end, its note alone over a file holding the dub\'s words: nothing changed (exit 2), named; --print gives the note, exit 4; deleted, the note is written, then left as it is',
      d1.code === 0 && /Mapa/.test(d1body) && /Tarde\./.test(d1body) && dPrint.code === 4 && /Mapa/.test(dPrint.out) && !/Tarde/.test(dPrint.out)
      && d2.code === 2 && dKept && /no subtitles written: none of the dub's words \(videos\/v\/dub\/es\/data\/words-placed\.json\) is heard in the video[^\n]*, though the narration \(videos\/v\/data\/words\.json\) is, and only its notes would be written, over videos\/v\/languages\/es\/subtitles\.es\.srt, which holds other subtitles than these/.test(d2.out)
      && d3.code === 0 && d3body === dPrint.out && d4.code === 0 && keep(dp, ES) === d3body && /holds these subtitles already: left as it is/.test(d4.out),
      [d1, d2, d3, d4].map((x) => x.out).join('\n') + JSON.stringify(dPrint) + d1body);
    // (2) "Late." at 0.2 s in a 2 s video, written; then a note "Map" there, and the words a blank one at 0.2 s (" ",
    // "", a line break) and "Late." at 3 s: the blank word counted as heard, and the note replaced "Late." (exit 0).
    // None of the narration is heard: kept, exit 2, named; --print gives the note, exit 4
    const blanks = [' ', '', '\n'].map((blank, i) => {
      const p = project(`r33-blank-word-${i}`, 2, { 'videos/v/data/words.json': spokenAt(['Late.', 0.2, 0.8]) });
      const first = runIn(p, ['--video', 'v', '--lang', 'en']), body = keep(p, EN);
      writeFileSync(path.join(p, 'videos', 'v', 'data', 'words.json'), spokenAt([blank, 0.2, 0.5], ['Late.', 3, 3.8]));
      mkdirSync(path.join(p, 'videos', 'v', 'languages', 'en'), { recursive: true });
      writeFileSync(path.join(p, 'videos', 'v', 'languages', 'en', 'notes.tsv'), '0.2\t1\tMap\n');
      return { first, body, print: printOf(p, ['--video', 'v', '--lang', 'en']), after: runIn(p, ['--video', 'v', '--lang', 'en']), kept: keep(p, EN) === body };
    });
    expect('srt: a blank word (" ", "", a line break) at 0.2 s is no speech: none of the narration heard, the note alone over "Late." changes nothing (exit 2), named; --print gives the note, exit 4',
      blanks.every((b) => b.first.code === 0 && /Late\./.test(b.body) && b.print.code === 4 && /Map/.test(b.print.out) && !/Late/.test(b.print.out)
        && b.after.code === 2 && b.kept && /none of the narration \(videos\/v\/data\/words\.json\) is heard in the video[^\n]*, and only its notes would be written, over videos\/v\/languages\/en\/subtitles\.en\.srt, which holds other subtitles than these/.test(b.after.out)),
      blanks.map((b) => [b.first.out, JSON.stringify(b.print), b.after.out, b.kept].join('\n')).join('\n--\n'));
    // (3) a folder where the subtitles go, holding Keep.txt: a stretch's --out clip.srt, --words' --out now.srt, the
    // whole video's languages/en/subtitles.en.srt (with a note). It was called a file from before, to delete (the
    // whole video's: "delete it yourself, then run this again"). Said as a folder now, nothing written, no delete
    const fp = project('r33-folder-out', 2, { 'videos/v/data/words.json': spokenAt(['Late.', 3, 3.8]), 'clip.srt/Keep.txt': 'keep', 'now.srt/Keep.txt': 'keep', [`${EN}/Keep.txt`]: 'keep' });
    const fRuns = [runIn(fp, ['--video', 'v', '--lang', 'en', '--from', '0', '--to', '1', '--out', 'clip.srt']),
      runIn(fp, ['--words', 'videos/v/data/words.json', '--duration', '2', '--lang', 'en', '--out', 'now.srt'])];
    mkdirSync(path.join(fp, 'videos', 'v', 'languages', 'en'), { recursive: true });
    writeFileSync(path.join(fp, 'videos', 'v', 'languages', 'en', 'notes.tsv'), '0.2\t1\tMap\n');
    fRuns.push(runIn(fp, ['--video', 'v', '--lang', 'en']));
    const fWhat = [/--out clip\.srt: clip\.srt is a folder, not a subtitle file: nothing written; choose another --out or move it/, /--out now\.srt: now\.srt is a folder, not a subtitle file: nothing written/,
      /subtitles: videos\/v\/languages\/en\/subtitles\.en\.srt is a folder, not a subtitle file: nothing written/];
    expect('srt: a folder where the subtitles go (a stretch\'s, --words\', the whole video\'s) is said as one, nothing written (exit 2), never called one to delete',
      fRuns.every((x, i) => x.code === 2 && fWhat[i].test(x.out) && !/delete/.test(x.out)) && ['clip.srt', 'now.srt', EN].every((d) => keep(fp, `${d}/Keep.txt`) === 'keep'),
      fRuns.map((x) => x.out).join('\n'));
    // (4) the older youtube/es/ translation held open, read only to say whether it is the text used: the run wrote
    // "Mapa", then stopped, EBUSY (exit 2; --print said 0). Said now, the run done (exit 0); --print, exit 4 (none
    // of the narration heard)
    const op = project('r33-older-held', 2, { 'videos/v/data/words.json': spokenAt(['Late.', 3, 3.8]), 'videos/v/languages/es/narration.txt': 'Tarde.\n', 'videos/v/languages/es/notes.tsv': '0.2\t1\tMapa\n',
      'videos/v/youtube/es/narration.txt': 'Tarde.\n', 'videos/v/youtube/es/subtitles.es.srt': '1\n00:00:00,200 --> 00:00:01,000\nAntes.\n' });
    const olderText = path.join(op, 'videos', 'v', 'youtube', 'es', 'narration.txt');
    let release: (() => Promise<void>) | undefined;
    if (process.platform === 'win32') {
      const ps = Bun.spawn(['powershell', '-NoProfile', '-Command', `$h = [System.IO.File]::Open('${olderText.replace(/'/g, "''")}', 'Open', 'Read', 'None'); 'ready'; [Console]::In.ReadLine() | Out-Null; $h.Dispose()`], { stdin: 'pipe', stdout: 'pipe', stderr: 'pipe' });
      const rd = ps.stdout.getReader();
      let said = '';
      while (!said.includes('ready')) { const { value, done } = await rd.read(); if (done) break; said += new TextDecoder().decode(value); }
      rd.releaseLock();
      release = async () => { ps.stdin.end(); await ps.exited; };
    } else { chmodSync(olderText, 0); release = async () => chmodSync(olderText, 0o644); }
    let unreadable = false;
    try { readFileSync(olderText); } catch { unreadable = true; }
    if (unreadable) {
      let o1: { code: number | null; out: string } | undefined, oPrint: ReturnType<typeof printOf> | undefined;
      try { oPrint = printOf(op, ['--video', 'v', '--lang', 'es']); o1 = runIn(op, ['--video', 'v', '--lang', 'es']); } finally { await release(); }
      expect('srt: the older youtube/es/ translation held open, read only to say whether it is the text used: said, the run done (exit 0, "Mapa" written); --print exit 4',
        oPrint!.code === 4 && /Mapa/.test(oPrint!.out) && o1!.code === 0 && /Mapa/.test(keep(op, ES)) && /videos\/v\/youtube\/es\/narration\.txt is an older copy \(it couldn't be read \(E[A-Z]+\), so whether it is the same text wasn't told\)/.test(o1!.out),
        o1!.out + JSON.stringify(oPrint));
    } else { await release(); console.log('skip  srt: the older translation held open (nothing here keeps this user from reading a file: root)'); }
  }
  {
    // codex's thirty-fourth review: (1) words that say nothing. A timed space before "Real." (1.2-1.6 s), audio/b.wav
    // played from 0 and other/b.wav, not there, at 1 s for 1 s, the Spanish "Falso." and "Real." in two paragraphs:
    // the space is no word, so "Falso." is heard nowhere, and "Real." from 1.167 s; the same with other/b.wav a copy of
    // b.wav (it was "Falso." at 0.2 s, and, the copy back, "Falso. Real."). A word whose text is null makes
    // data/words.json unreadable, its line named: nothing written, in English or Spanish (it was "null Real.")
    const keep = (p: string, f: string) => existsSync(path.join(p, f)) ? readFileSync(path.join(p, f), 'utf8') : '(gone)';
    const ES = 'videos/v/languages/es/subtitles.es.srt', EN = 'videos/v/languages/en/subtitles.en.srt';
    const b = 'a stand-in for b.wav, two seconds of a tone', bSha = new Bun.CryptoHasher('sha256').update(b).digest('hex');
    const said = (w: unknown) => project(`r34-blank-${w === null ? 'null' : 'space'}`, 2, {
      'videos/v/video.json': JSON.stringify({ fps: 30, duration: 2, audio: [{ file: 'audio/b.wav', at: 0, from: 0 }, { file: 'other/b.wav', at: 1, from: 0, dur: 1 }] }),
      'videos/v/audio/b.wav': b, 'videos/v/languages/es/narration.txt': 'Falso.\n\nReal.\n',
      'videos/v/data/words.json': JSON.stringify({ language: 'en', audio: 'audio/b.wav', audioSha256: bSha, lines: [{ text: ' ', words: [{ w, start: 0.2, end: 0.6 }] }, { text: 'Real.', words: [{ w: 'Real.', start: 1.2, end: 1.6 }] }] }),
      [ES]: '1\n00:00:00,000 --> 00:00:01,000\nPrevious.\n', [EN]: '1\n00:00:00,000 --> 00:00:01,000\nReal.\n' });
    const sp = said(' '), s1 = runIn(sp, ['--video', 'v', '--lang', 'es']);
    mkdirSync(path.join(sp, 'videos', 'v', 'other'), { recursive: true });
    writeFileSync(path.join(sp, 'videos', 'v', 'other', 'b.wav'), b);
    const s2 = runIn(sp, ['--video', 'v', '--lang', 'es', '--print']);
    const realOnly = (srt: string) => /^1\n00:00:01,167 --> 00:00:02,000\nReal\.\n$/.test(srt.replace(/\r/g, '').trimEnd() + '\n');
    expect('srt: a timed space is no word: its translated paragraph ("Falso.") is heard nowhere, "Real." alone from 1.167 s, other/b.wav not there or a copy of the take',
      s1.code === 0 && realOnly(keep(sp, ES)) && s2.code === 0 && realOnly(s2.out), s1.out + keep(sp, ES) + s2.out);
    const np = said(null), n1 = runIn(np, ['--video', 'v', '--lang', 'en']), n2 = runIn(np, ['--video', 'v', '--lang', 'es']);
    const nullSaid = (x: { code: number | null; out: string }) => x.code === 2
      && /^subtitles: videos\/v\/data\/words\.json can't be read as timed words: line 1, word 1 has no text: its "w" is null, not a string\. Give it its text, or take it out, then run again/m.test(x.out);
    expect('srt: a word whose text is null makes data/words.json unreadable, its line named (exit 2): nothing written, in English or Spanish',
      nullSaid(n1) && nullSaid(n2) && keep(np, EN) === '1\n00:00:00,000 --> 00:00:01,000\nReal.\n' && keep(np, ES) === '1\n00:00:00,000 --> 00:00:01,000\nPrevious.\n', n1.out + n2.out);
    // (2) youtube/subtitles.en.srt, where an older copy would be, a folder (Keep.txt in it), languages/en/ with the
    // video's own: said, never named one to delete (it was "delete the other")
    const fp = project('r34-older-folder', 2, { 'videos/v/data/words.json': JSON.stringify({ language: 'en', lines: [{ text: 'Hello.', words: [{ w: 'Hello.', start: 0.2, end: 0.8 }] }] }),
      [EN]: '1\n00:00:00,200 --> 00:00:00,800\nOld.\n', 'videos/v/youtube/subtitles.en.srt/Keep.txt': 'keep' });
    const f1 = runIn(fp, ['--video', 'v', '--lang', 'en']);
    expect('srt: a folder where the older youtube/ copy would be is never named one to delete',
      f1.code === 0 && /Hello\./.test(keep(fp, EN)) && /videos\/v\/youtube\/subtitles\.en\.srt, where an older copy would be, is a folder, not a subtitle file: left as it is, and no file to delete/.test(f1.out) && !/delete the other/.test(f1.out)
      && keep(fp, 'videos/v/youtube/subtitles.en.srt/Keep.txt') === 'keep', f1.out);
  }
  {
    // codex's thirty-fifth review. (1) a subtitle file that can't be read (held open) is never named one to delete.
    // The video silent ("Late." at 3 s, 2 s long), its English in languages/en/ and youtube/, one held open at a time:
    // the other named to delete if the video has no speech, the held one to leave until it can be read (it said
    // "delete them yourself"). The Spanish note ("Mapa") over a languages/es/ file held open, and a stretch's own
    // file held open (--from 0 --to 2 --out clip.srt): said, never one to delete. Nothing is changed
    const keep = (p: string, f: string) => existsSync(path.join(p, f)) ? readFileSync(path.join(p, f), 'utf8') : '(gone)';
    const EN = 'videos/v/languages/en/subtitles.en.srt', YT = 'videos/v/youtube/subtitles.en.srt', ES = 'videos/v/languages/es/subtitles.es.srt';
    const cue = (text: string) => `1\n00:00:00,200 --> 00:00:01,000\n${text}\n`;
    const hp = project('r35-held', 2, { 'videos/v/data/words.json': JSON.stringify({ language: 'en', lines: [{ text: 'Late.', words: [{ w: 'Late.', start: 3, end: 3.8 }] }] }),
      [EN]: cue('Old.'), [YT]: cue('Older.'), 'videos/v/languages/es/narration.txt': 'Tarde.\n', 'videos/v/languages/es/notes.tsv': '0.2\t1\tMapa\n', [ES]: cue('Antes.'), 'clip.srt': cue('Clip.') });
    /** `f` made unreadable to this process and its children: a function that lets it go, or undefined where it
     *  can't be. */
    const holdOpen = async (f: string): Promise<(() => Promise<void>) | undefined> => {
      let release: () => Promise<void>;
      if (process.platform === 'win32') {
        const ps = Bun.spawn(['powershell', '-NoProfile', '-Command', `$h = [System.IO.File]::Open('${f.replace(/'/g, "''")}', 'Open', 'Read', 'None'); 'ready'; [Console]::In.ReadLine() | Out-Null; $h.Dispose()`], { stdin: 'pipe', stdout: 'pipe', stderr: 'pipe' });
        const rd = ps.stdout.getReader();
        let said = '';
        while (!said.includes('ready')) { const { value, done } = await rd.read(); if (done) break; said += new TextDecoder().decode(value); }
        rd.releaseLock();
        release = async () => { ps.stdin.end(); await ps.exited; };
      } else { chmodSync(f, 0); release = async () => chmodSync(f, 0o644); }
      try { readFileSync(f); } catch { return release; }
      await release();
      return undefined;
    };
    const heldRuns: { f: string; r: { code: number | null; out: string } }[] = [];
    for (const [f, args] of [[EN, ['--video', 'v', '--lang', 'en']], [YT, ['--video', 'v', '--lang', 'en']], [ES, ['--video', 'v', '--lang', 'es']], ['clip.srt', ['--video', 'v', '--lang', 'en', '--from', '0', '--to', '2', '--out', 'clip.srt']]] as [string, string[]][]) {
      const letGo = await holdOpen(path.join(hp, f));
      if (!letGo) { console.log('skip  srt: a subtitle file held open (nothing here keeps this user from reading a file: root)'); break; }
      try { heldRuns.push({ f, r: runIn(hp, args) }); } finally { await letGo(); }
    }
    const leaveIt = (f: string) => new RegExp(`\\n  ${f.replace(/[./]/g, '\\$&')} couldn't be read \\(E[A-Z]+\\): leave it until it can be, then run again\\.\\n`);
    if (heldRuns.length === 4) {
      const [en, yt, es, clip] = heldRuns.map((x) => x.r);
      expect('srt: a subtitle file held open, nothing heard: never named one to delete, only to leave until it can be read; the other, plainly the video\'s, to delete if there is no speech; nothing changed',
        heldRuns.every((x) => x.r.code === 2) && [[EN, cue('Old.')], [YT, cue('Older.')], [ES, cue('Antes.')], ['clip.srt', cue('Clip.')]].every(([f, body]) => keep(hp, f) === body)
        && /If the video has no speech now, delete videos\/v\/youtube\/subtitles\.en\.srt yourself; if it has/.test(en.out) && leaveIt(EN).test(en.out) && !/delete (them|videos\/v\/languages)/.test(en.out)
        && /If the video has no speech now, delete videos\/v\/languages\/en\/subtitles\.en\.srt yourself; if it has/.test(yt.out) && leaveIt(YT).test(yt.out) && !/delete (them|videos\/v\/youtube)/.test(yt.out)
        && /over videos\/v\/languages\/es\/subtitles\.es\.srt, which couldn't be read \(E[A-Z]+\) to tell whether it holds these\.\n  Nothing was changed: [^\n]*\. If the video has speech, /.test(es.out) && leaveIt(ES).test(es.out) && !/delete/.test(es.out)
        && /nothing is heard in this stretch \(between 0\.00 s and 2\.00 s\), and there is no note there; clip\.srt is there from before, and nothing was removed, but it couldn't be read \(E[A-Z]+\): leave it until it can be, then run again\./.test(clip.out) && !/delete/.test(clip.out),
        heldRuns.map((x) => `${x.f}: ${x.r.out}`).join('\n'));
    }
    // (2) a word's time that isn't a number of seconds (an end "0.8"): data/words.json can't be read as timed words,
    // its line named, nothing written (the string end was left out of where the words are heard, and the word shown
    // anyway: a copy of the take away, one of two cues was lost)
    const b = 'a stand-in for b.wav, two seconds of a tone';
    const tp = project('r35-string-end', 2, { 'videos/v/video.json': JSON.stringify({ fps: 30, duration: 2, audio: [{ file: 'audio/b.wav', at: 0, from: 0, dur: 1 }, { file: 'audio/x.wav', at: 1, from: 0, dur: 1 }] }),
      'videos/v/audio/b.wav': b, 'videos/v/audio/x.wav': b, [EN]: cue('Keep.'),
      'videos/v/data/words.json': JSON.stringify({ language: 'en', source: { language: 'en' }, audio: 'audio/b.wav', lines: [{ text: 'Late.', words: [{ w: 'Late.', start: 0.2, end: '0.8' }] }] }) });
    const t1 = runIn(tp, ['--video', 'v', '--lang', 'en']), t2 = runIn(tp, ['--video', 'v', '--lang', 'en', '--print']);
    const timeSaid = (x: { code: number | null; out: string }) => x.code === 2
      && /^subtitles: videos\/v\/data\/words\.json can't be read as timed words: line 1, word 1 has no time: its "end" is "0\.8", not a number of seconds\. Give it its time, in seconds, or take it out, then run again/m.test(x.out);
    expect('srt: a word whose end is a string ("0.8") makes data/words.json unreadable, its line named (exit 2): nothing written, nor printed',
      timeSaid(t1) && timeSaid(t2) && keep(tp, EN) === cue('Keep.'), t1.out + t2.out);
  }
} finally {
  for (let i = 0; i < 20; i++) { try { rmSync(root, { recursive: true, force: true }); break; } catch { await Bun.sleep(200); } }
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
