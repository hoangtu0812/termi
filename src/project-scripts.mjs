import fs from 'node:fs/promises';
import path from 'node:path';

const SCRIPT_NAME = /^[A-Za-z0-9_][\w:.-]{0,79}$/;
const MAKE_TARGET = /^([A-Za-z0-9_][\w.-]*)\s*:(?!=)/;
const MAX_SCRIPTS = 60;
const MAX_FILE_BYTES = 256 * 1024;
const LOCKFILE_RUNNERS = [['pnpm-lock.yaml', 'pnpm'], ['yarn.lock', 'yarn'], ['bun.lockb', 'bun']];

export function packageScripts(text, runner = 'npm') {
  let scripts;
  try {
    scripts = JSON.parse(text).scripts;
  } catch {
    return [];
  }
  if (!scripts || typeof scripts !== 'object') return [];
  return Object.entries(scripts)
    .filter(([name, body]) => SCRIPT_NAME.test(name) && typeof body === 'string')
    .map(([name, body]) => ({ id: `${runner}:${name}`, command: `${runner} run ${name}`, detail: body }));
}

export function makeTargets(text) {
  const names = text.split('\n').map(line => MAKE_TARGET.exec(line)?.[1]).filter(Boolean);
  return [...new Set(names)].map(name => ({ id: `make:${name}`, command: `make ${name}`, detail: 'Makefile' }));
}

async function readSmall(file) {
  const stat = await fs.stat(file).catch(() => null);
  if (!stat?.isFile() || stat.size > MAX_FILE_BYTES) return null;
  return fs.readFile(file, 'utf8');
}

async function packageRunner(dir) {
  for (const [lockfile, runner] of LOCKFILE_RUNNERS) {
    if (await fs.access(path.join(dir, lockfile)).then(() => true, () => false)) return runner;
  }
  return 'npm';
}

export async function readScripts(dir) {
  const [pkg, makefile] = await Promise.all([
    readSmall(path.join(dir, 'package.json')),
    readSmall(path.join(dir, 'Makefile')),
  ]);
  const fromPackage = pkg ? packageScripts(pkg, await packageRunner(dir)) : [];
  const fromMake = makefile ? makeTargets(makefile) : [];
  return [...fromPackage, ...fromMake].slice(0, MAX_SCRIPTS);
}
