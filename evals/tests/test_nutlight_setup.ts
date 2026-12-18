// bun evals/tests/test_nutlight_setup.ts
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const skill = path.resolve(import.meta.dir, '../../skills/nutlight-style');
const root = mkdtempSync(path.join(tmpdir(), 'nutlight setup-'));
const demo = (id: string) => path.join(root, 'videos/nutlight-' + id);

function setup(ok: boolean, ...args: string[]) {
  const r = Bun.spawnSync([process.execPath, path.join(skill, 'scripts/setup.ts'), root, ...args]);
  assert.equal(r.exitCode === 0, ok, r.stderr.toString() || r.stdout.toString());
}
try {
  setup(false);
  assert.deepEqual(readdirSync(root), []);
  mkdirSync(path.join(root, 'src/engine'), { recursive: true });
  mkdirSync(path.join(root, 'videos'));
  writeFileSync(path.join(root, 'src/engine/scene.ts'), '');
  setup(false, '--example', '../escape');
  setup(false, '--example');
  setup(false, '--wrong', 'relay');
  assert.deepEqual(readdirSync(path.join(root, 'src')), ['engine']);
  setup(true);
  setup(true);
  for (const [from, to] of [
    ['kit', 'src/nutlight'],
    ['references', 'docs/style/nutlight'],
  ] as const) {
    const src = path.join(skill, 'assets', from);
    const dest = path.join(root, to);
    for (const file of readdirSync(src))
      assert.ok(readFileSync(path.join(src, file)).equals(readFileSync(path.join(dest, file))), file);
  }
  assert.deepEqual(readdirSync(path.join(root, 'videos')), []);
  for (const [example, length, count] of [
    ['stack', 4, 1],
    ['library', 6.5, 1],
    ['pixel16', 4, 1],
    ['beacons', 10, 1],
    ['gestures', 6, 1],
    ['chimes', 6, 1],
    ['tram', 8, 1],
    ['relay', 19.6, 3],
    ['post', 12, 1],
    ['wind', 8, 2],
    ['radio', 6.5, 2],
  ] as const) {
    const dir = demo(example);
    setup(true, '--example', example);
    // Include the painters imported by the timeline scenes.
    const source = path.join(skill, 'assets/examples', example);
    const scenes = path.join(dir, 'scenes');
    const files = existsSync(source) ? readdirSync(source) : [example + '.ts'];
    if (example === 'radio') files.push('radio.ts');
    assert.deepEqual(readdirSync(scenes).sort(), files.sort());
    for (const file of files) {
      const origin = existsSync(source) ? path.join(source, file) : source + '.ts';
      const copy = readFileSync(path.join(scenes, file));
      if (file === 'radio.ts' || example === 'stack' || example === 'library' || example === 'pixel16') {
        const guide = example === 'radio' ? 'making.md' : example === 'library' ? 'depth.md' : 'README.md';
        const page = readFileSync(path.join(root, 'src/nutlight', guide), 'utf8').replaceAll('\r', '');
        const program = copy.toString().replaceAll('\r', '');
        assert.ok(page.includes('```ts\n' + program + '```'), file);
        if (example === 'radio') assert.match(program, /^export function makeRadio\(/m);
        else assert.ok(program.toLowerCase().includes('export default class ' + example + ' extends scene'));
        assert.doesNotThrow(() => new Bun.Transpiler({ loader: 'ts' }).transformSync(program));
      } else assert.ok(copy.equals(readFileSync(origin)), file);
      // A new palette has a home beside the painters that use it.
      if (file !== 'paint.ts')
        assert.doesNotMatch(copy.toString(), /['"`]#[\da-f]{3,8}['"`]/i, example + '/' + file + ' needs a named colour');
    }
    const video = await Bun.file(path.join(dir, 'video.json')).json();
    assert.equal(video.duration, length);
    assert.equal(video.fps, 60);
    assert.equal(video.shutter, example === 'pixel16' ? 0 : undefined);
    const timeline = path.join(dir, 'timeline.ts');
    const cues = (await import(timeline)).default();
    assert.equal(cues.length, count);
    assert.equal(cues[0].start, 0);
    assert.equal(cues.at(-1).end, length);
    for (const cue of cues) {
      assert.ok(cue.file.endsWith('/scenes/' + cue.id + '.ts'));
      assert.equal(cue.maxSamples, example === 'pixel16' ? 4 : undefined);
      if (example === 'gestures') assert.equal(cue.params.rehearse, true);
      assert.ok(existsSync(path.join(dir, 'scenes', cue.id + '.ts')));
    }
    writeFileSync(timeline, 'custom');
    setup(false, '--example', example);
    assert.equal(readFileSync(timeline, 'utf8'), 'custom');
  }

  // Protect customized projects, even when the other folder is absent.
  const copy = path.join(root, 'src/nutlight');
  const doc = path.join(root, 'docs/style/nutlight/README.md');
  writeFileSync(doc, 'local');
  rmSync(copy, { recursive: true });
  setup(false);
  assert.ok(!existsSync(copy));
  assert.equal(readFileSync(doc, 'utf8'), 'local');
  console.log('Nutlight setup and example timelines passed');
} finally {
  rmSync(root, { recursive: true, force: true });
}
