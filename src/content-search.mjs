import { execFile } from 'node:child_process';
import path from 'node:path';

export const MAX_MATCHES = 100;
const MAX_TERM = 200;
const MAX_LINE_CHARS = 200;
const MAX_PER_FILE = 5;
const GREP_TIMEOUT_MS = 15_000;
const GREP_MAX_BUFFER = 2e7;
const NO_MATCH_EXIT = 1;
const EXCLUDED = [':(exclude,glob)**/node_modules/**', ':(exclude,glob)**/._*'];

export function parseGrep(out, dir, limit = MAX_MATCHES) {
  const matches = [];
  for (const record of out.split('\n')) {
    if (matches.length >= limit) break;
    const [rel, line, ...rest] = record.split('\0');
    if (!rel || !line || !rest.length) continue;
    const text = rest.join('\0').trim().slice(0, MAX_LINE_CHARS);
    matches.push({ rel, path: path.join(dir, rel), line: Number(line), text });
  }
  return matches;
}

function runGrep(dir, mode, term) {
  const args = ['-C', dir, 'grep', mode, '-n', '-z', '-I', '-i', '-F', '--max-count', String(MAX_PER_FILE),
    '-e', term, '--', '.', ...EXCLUDED];
  const env = { ...process.env, GIT_OPTIONAL_LOCKS: '0' };
  const options = { maxBuffer: GREP_MAX_BUFFER, timeout: GREP_TIMEOUT_MS, env };
  return new Promise((resolve, reject) => {
    execFile('git', args, options, (error, stdout, stderr) => {
      if (!error) return resolve({ stdout });
      if (error.code === NO_MATCH_EXIT && !stderr) return resolve({ stdout: '' });
      reject(Object.assign(error, { stderr }));
    });
  });
}

export async function grepFiles(dir, term) {
  const wanted = term.slice(0, MAX_TERM);
  if (!wanted) return [];
  const { stdout } = await runGrep(dir, '--untracked', wanted).catch(() => runGrep(dir, '--no-index', wanted));
  return parseGrep(stdout, dir);
}
