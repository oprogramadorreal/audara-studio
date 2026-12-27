// Run after code-video's init.ts. The project keeps its own copy.
// For a working example use a scratch project and --example <name>.
import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

type Cue = [scene: string, start: number, end: number, rehearse?: boolean];
const examples = new Map<string, Cue[]>([
  ['stack', [['stack', 0, 4]]],
  ['library', [['library', 0, 6.5]]],
  ['pixel16', [['pixel16', 0, 4]]],
  ['beacons', [['beacons', 0, 10, true]]],
  ['gestures', [['gestures', 0, 6, true]]],
  ['chimes', [['chimes', 0, 8, true]]],
  ['tram', [['tram', 0, 8, true]]],
  ['post', [['mail', 0, 12, true]]],
  [
    'radio',
    [
      ['onair', 0, 5.15],
      ['listen', .95, 6.5],
    ],
  ],
  [
    'wind',
    [
      ['breeze', 0, 3.75, true],
      ['mills', 2.61, 8],
    ],
  ],
  [
    'relay',
    [
      ['plans', 0, 7, true],
      ['orbit', 5.89, 12],
      ['station', 10.79, 19.6, true],
    ],
  ],
]);

const [dir, flag, id, ...extra] = process.argv.slice(2);
const usage = 'bun <nutlight-style>/scripts/setup.ts <project> [--example ' + [...examples.keys()].join('|') + ']';
function fail(message: string): never {
  console.error(message);
  process.exit(1);
}
if (
  !dir ||
  dir === '--help' ||
  extra.length ||
  (flag !== undefined && (flag !== '--example' || !id || !examples.has(id)))
) {
  console.log(usage);
  process.exit(dir === '--help' ? 0 : 1);
}
const root = path.resolve(dir);
if (!existsSync(path.join(root, 'src/engine/scene.ts')) || !existsSync(path.join(root, 'videos')))
  fail('Run code-video’s init.ts in this project first.');

// Check every target before writing. An existing project may have
// overrides, a different kit version or work in progress in a video.
const writes = new Map<string, Buffer | string>();
function folder(relative: string) {
  const to = path.join(root, relative);
  for (let d = to; d !== root; d = path.dirname(d)) {
    const info = lstatSync(d, { throwIfNoEntry: false });
    if (info && !info.isDirectory()) fail('Expected a project folder at ' + d);
  }
  return to;
}
function copy(from: string, to: string) {
  const dest = folder(to);
  const existing = existsSync(dest) && readdirSync(dest).length > 0;
  const source = path.join(import.meta.dir, '../assets', from);
  const names = lstatSync(source).isDirectory() ? readdirSync(source).map((f) => path.join(source, f)) : [source];
  for (const file of names) {
    const target = path.join(dest, path.basename(file));
    const bytes = readFileSync(file);
    if (!existing) writes.set(target, bytes);
    else if (!lstatSync(target, { throwIfNoEntry: false })?.isFile() || !readFileSync(target).equals(bytes))
      fail(
        'Kept this project’s existing ' +
          to +
          '. Compare the local copy with the skill before changing it. Nothing written.'
      );
  }
}
copy('kit', 'src/nutlight');
copy('references', 'docs/style/nutlight');

if (id) {
  const cues = examples.get(id)!;
  const name = 'nutlight-' + id;
  const video = 'videos/' + name;
  const dest = folder(video);
  if (existsSync(dest)) fail('Kept ' + video + '. The example needs a new video folder. Nothing written.');
  const guides = new Map([
    ['stack', 'README.md'],
    ['library', 'depth.md'],
    ['pixel16', 'README.md'],
    ['radio', 'making.md'],
  ]);
  const guide = guides.get(id);
  if (guide) {
    // The short guides double as runnable sources. Use the bundled
    // page and require one complete program, even if the order changes.
    const page = readFileSync(path.join(import.meta.dir, '../assets/kit', guide), 'utf8');
    const programs = [...page.matchAll(/^```ts\r?\n([\s\S]*?)^```\r?$/gm)]
      .map(([, program]) => program!)
      .filter(source => id === 'radio'
        ? /^export function makeRadio\(/m.test(source)
        : /^export default class (\w+) extends Scene\b/m.exec(source)?.[1]?.toLowerCase() === id);
    if (programs.length !== 1) fail('Expected one ' + id + ' program in ' + guide + '. Nothing written.');
    writes.set(path.join(dest, 'scenes', id + '.ts'), programs[0]!);
  }
  // Radio is a shared painter. Its two shots live with the other examples.
  if (!guide || id === 'radio') {
    const entry = 'examples/' + id;
    copy(existsSync(path.join(import.meta.dir, '../assets', entry + '.ts')) ? entry + '.ts' : entry, video + '/scenes');
  }
  const info = {
    title: name, size: [1920, 1080], fps: 60, audio: null, duration: cues.at(-1)![2], bpm: 120,
    shutter: id === 'pixel16' ? 0 : undefined,
  };
  writes.set(path.join(dest, 'video.json'), JSON.stringify(info, null, 2) + '\n');
  const lines = cues.map(
    ([scene, start, end, check]) => "    E('" + scene + "', " + start + ', ' + end + (check ? ', true' : '') + '),'
  );
  writes.set(
    path.join(dest, 'timeline.ts'),
    `// This silent example uses seconds. A rehearsal checks the move once. Take its \`true\` off for a final render.
import type { TimelineEntry } from '../../src/engine/engine';

const HERE = import.meta.url;
export default function timeline(): TimelineEntry[] {
  const E = (id: string, start: number, end: number, rehearse = false): TimelineEntry => {
    const url = new URL('./scenes/' + id + '.ts', HERE);
    const file = decodeURIComponent(url.pathname).slice(1);
    return { id, file, start, end, ${id === 'pixel16' ? 'maxSamples: 4, ' : ''}params: { rehearse }, load: () => import(/* @vite-ignore */ url.href) };
  };
  return [
${lines.join('\n')}
  ];
}
`
  );
}

for (const [file, content] of writes) {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, content, { flag: 'wx' });
}
console.log('Nutlight ready in ' + root + ' (' + writes.size + ' files added). Read src/nutlight/README.md.');
if (id) console.log('Preview ?v=nutlight-' + id + ' or run bun scripts/render.ts verify --video nutlight-' + id);
