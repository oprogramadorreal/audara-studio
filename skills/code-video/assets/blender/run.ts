#!/usr/bin/env bun
// Runs a shot's Blender program for scripts/shot.ts, headless, the same way on every machine:
//   bun ../../scripts/blender/run.ts <program.py> [<args>...]      (a recipe's "command", from shots/<shot>/)
// so no machine's path to Blender enters a recipe, or the key a shot is made under.
//
// It finds Blender in BLENDER_BIN (its executable, or the folder that holds it), then on the PATH, then where
// the installers put it (Windows: Program Files\Blender Foundation\Blender <x.y>\, and Steam; macOS:
// /Applications/Blender.app; Linux: /opt, snap and flatpak), taking blender.exe beside a blender-launcher.exe
// (the launcher forwards no output). Without one it stops with a line that names BLENDER_BIN. It refuses a
// Blender older than 4.2 (light linking, AgX, the API the kit uses; tested with 5.2.2), and runs
//   blender -b --factory-startup --python-exit-code 1 -P <program.py> -- <args>
// with the kit's folder on Python's path (import audara_blender; no __pycache__ written: a recipe folder is an
// input), Blender's user files (BLENDER_USER_RESOURCES) and the OptiX and CUDA kernel caches under
// .audara-cache/blender/, which a sandbox that blocks writes outside the project also needs. Blender's own output goes to
// .audara-cache/blender/logs/<shot>-<tier>.log; lines the program prints with "audara: " in front come through,
// and a failure prints the log's last lines. It stops Blender when the make that started it is gone.
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const KIT = import.meta.dir;
const PROJECT = path.resolve(KIT, '..', '..');
const CACHE = path.join(PROJECT, '.audara-cache', 'blender');
const MIN: [number, number] = [4, 2];
const win = process.platform === 'win32';

function stop(message: string, code = 1): never {
  console.error(`blender: ${message}`);
  process.exit(code);
}

/** Blender's own executable for a path that names it, the folder holding it, or the launcher beside it. */
function exe(p: string) {
  try { if (statSync(p).isDirectory()) p = path.join(p, win ? 'blender.exe' : 'blender'); } catch { return null; }
  if (/^blender-launcher(\.exe)?$/i.test(path.basename(p))) p = path.join(path.dirname(p), win ? 'blender.exe' : 'blender');
  return existsSync(p) ? p : null;
}

/** "Blender 4.10" sorts after "Blender 4.9": the newest install first. */
const newest = (dirs: string[]) => dirs.sort((a, b) => b.localeCompare(a, 'en', { numeric: true }));
function installed() {
  const found: string[] = [];
  const under = (root: string | undefined, pick: RegExp, inner: string) => {
    if (!root) return;
    try { for (const d of newest(readdirSync(root).filter((d) => pick.test(d)))) found.push(path.join(root, d, inner)); } catch {}
  };
  if (win) {
    for (const pf of [process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Programs')])
      under(pf && path.join(pf, 'Blender Foundation'), /^Blender/i, 'blender.exe');
    for (const pf of [process.env['ProgramFiles(x86)'], process.env.ProgramFiles]) if (pf) found.push(path.join(pf, 'Steam', 'steamapps', 'common', 'Blender', 'blender.exe'));
  } else if (process.platform === 'darwin') {
    found.push('/Applications/Blender.app/Contents/MacOS/Blender', path.join(os.homedir(), 'Applications/Blender.app/Contents/MacOS/Blender'));
  } else {
    under('/opt', /^blender/i, 'blender');
    found.push('/snap/bin/blender', '/var/lib/flatpak/exports/bin/org.blender.Blender', path.join(os.homedir(), '.local/share/flatpak/exports/bin/org.blender.Blender'));
  }
  return found;
}

function find() {
  const given = process.env.BLENDER_BIN;
  if (given) return exe(given) ?? stop(`BLENDER_BIN is ${given}, which isn't Blender's executable or a folder holding it`);
  const onPath = Bun.which('blender');
  if (onPath) { const e = exe(onPath); if (e) return e; }
  for (const p of installed()) { const e = exe(p); if (e) return e; }
  return stop(`Blender wasn't found: set BLENDER_BIN to its executable (blender.exe; on macOS Blender.app/Contents/MacOS/Blender), or put it on the PATH`);
}

/** Blender's version, asked once per executable (its size and time say when it was replaced). */
function versionOf(bin: string) {
  const st = statSync(bin), id = `${bin}|${st.size}|${st.mtimeMs}`, file = path.join(CACHE, 'versions.json');
  let seen: Record<string, string> = {};
  try { seen = JSON.parse(readFileSync(file, 'utf8')); } catch {}
  if (seen[id]) return seen[id]!;
  const r = Bun.spawnSync([bin, '-b', '--factory-startup', '--version'], { stdout: 'pipe', stderr: 'pipe', stdin: 'ignore', env: { ...process.env, ...resources() } });
  const v = /Blender (\d+\.\d+(?:\.\d+)?)/.exec(r.stdout.toString())?.[1];
  if (!v) stop(`${bin} didn't say its version (exit ${r.exitCode}): is it Blender? ${r.stderr.toString().trim().split(/\r?\n/).slice(-3).join(' ')}`);
  seen[id] = v;
  try { mkdirSync(CACHE, { recursive: true }); writeFileSync(file, JSON.stringify(seen, null, 1)); } catch {}
  return v;
}

/** Where Blender writes its user files and the GPU kernels it compiles: in the project's cache. */
function resources() {
  const dirs = { BLENDER_USER_RESOURCES: path.join(CACHE, 'user'), OPTIX_CACHE_PATH: path.join(CACHE, 'optix'), CUDA_CACHE_PATH: path.join(CACHE, 'cuda') };
  for (const d of Object.values(dirs)) mkdirSync(d, { recursive: true });
  return dirs;
}

const [program, ...rest] = process.argv.slice(2);
if (!program || program.startsWith('-')) stop('usage: bun scripts/blender/run.ts <program.py> [<args>...] (a shot recipe\'s command: the kit\'s README)');
if (!existsSync(program)) stop(`${program}: no such file (a recipe's command runs in its folder, shots/<shot>/)`);
const bin = find();
const version = versionOf(bin);
const [maj, min] = version.split('.').map(Number) as [number, number];
if (maj < MIN[0] || (maj === MIN[0] && min < MIN[1])) stop(`Blender ${version} at ${bin} is older than the kit needs (${MIN.join('.')} or later; tested with 5.2.2): install a newer one and set BLENDER_BIN to it`);

const shot = process.env.AUDARA_SHOT_NAME ?? path.basename(path.resolve('.'));
const tier = process.env.AUDARA_SHOT_TIER ?? 'run';
const logs = path.join(CACHE, 'logs');
mkdirSync(logs, { recursive: true });
const log = path.join(logs, `${shot}-${tier}.log`);
writeFileSync(log, `# ${new Date().toISOString()} Blender ${version}: ${program} ${rest.join(' ')}\n`);

const cmd = [bin, '-b', '--factory-startup', '--python-exit-code', '1',
  '--python-expr', `import sys; sys.dont_write_bytecode = True; sys.path.insert(0, ${JSON.stringify(KIT)})`, '-P', program, '--', ...rest];
const child = Bun.spawn(cmd, {
  stdout: 'pipe', stderr: 'pipe', stdin: 'ignore',
  env: { ...process.env, ...resources(), AUDARA_BLENDER_VERSION: version, AUDARA_BLENDER_PARENT: String(process.pid), AUDARA_BLENDER_CACHE: CACHE, AUDARA_BLENDER_LOG: log },
});

/** Blender's lines to the log; the program's own ("audara: ...") through to the make. */
async function pump(stream: ReadableStream<Uint8Array>, to: (s: string) => void) {
  const dec = new TextDecoder();
  let rest = '';
  for await (const chunk of stream) {
    const text = rest + dec.decode(chunk, { stream: true });
    const lines = text.split(/\r?\n/);
    rest = lines.pop() ?? '';
    for (const l of lines) { appendFileSync(log, l + '\n'); if (l.startsWith('audara: ')) to(l.slice(8)); }
  }
  if (rest) { appendFileSync(log, rest + '\n'); if (rest.startsWith('audara: ')) to(rest.slice(8)); }
}

// (the make that started this one gone, Blender goes too: a make that was killed leaves nothing rendering)
const parent = process.ppid;
const alive = (pid: number) => { try { process.kill(pid, 0); return true; } catch (e) { return (e as NodeJS.ErrnoException).code === 'EPERM'; } };
const watch = setInterval(() => { if (parent > 1 && !alive(parent)) { child.kill(9); process.exit(1); } }, 2000);
for (const sig of ['SIGINT', 'SIGTERM'] as const) process.on(sig, () => { child.kill(9); process.exit(1); });

const [code] = await Promise.all([child.exited, pump(child.stdout, (s) => console.log(s)), pump(child.stderr, (s) => console.error(s))]);
clearInterval(watch);
if (code !== 0) {
  const lines = readFileSync(log, 'utf8').trimEnd().split(/\r?\n/);
  console.error(`blender: exited with ${code}; the last lines of ${path.relative(PROJECT, log)}:`);
  // (the program's own lines were shown as they came)
  for (const l of lines.filter((l) => !l.startsWith('audara: ')).slice(-25)) console.error(`  ${l}`);
  process.exit(code || 1);
}
