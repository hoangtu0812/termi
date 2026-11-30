import { fail } from '../errors.mjs';
import { validBranch, validGitPath, validRev } from '../validate.mjs';
import { git } from './run.mjs';

const MAX_COMMIT_MESSAGE = 5000;

const isMissingHead = error => /resolve 'HEAD'/.test(error.message);
const isMissingUpstream = error => /no upstream/i.test(error.message);

function requirePaths({ paths }) {
  if (!Array.isArray(paths) || !paths.length || !paths.every(validGitPath)) {
    throw fail(400, 'Danh sách file không hợp lệ');
  }
  return paths;
}

async function unstage(dir, body) {
  const paths = requirePaths(body);
  try {
    return await git(dir, 'restore', '--staged', '--', ...paths);
  } catch (error) {
    if (!isMissingHead(error)) throw error;
    return git(dir, 'rm', '--cached', '-r', '-q', '--', ...paths);
  }
}

function commit(dir, { message = '', amend }) {
  const hasText = typeof message === 'string' && message.trim() !== '';
  if (typeof message !== 'string' || message.length > MAX_COMMIT_MESSAGE || (!hasText && !amend)) {
    throw fail(400, 'Cần nội dung commit');
  }
  if (!amend) return git(dir, 'commit', '-m', message);
  return git(dir, 'commit', '--amend', ...(hasText ? ['-m', message] : ['--no-edit']));
}

function createBranch(dir, { branch, rev }) {
  if (!validBranch(branch)) throw fail(400, 'Tên branch không hợp lệ');
  if (rev !== undefined && !validRev(rev)) throw fail(400, 'Mã commit không hợp lệ');
  return git(dir, 'switch', '-c', branch, ...(rev ? [rev] : []));
}

const insideOrSame = (file, target) => file === target || file.startsWith(target.replace(/\/?$/, '/'));

async function discard(dir, body) {
  const paths = requirePaths(body);
  const known = (await git(dir, 'ls-files', '-z', '--', ...paths)).split('\0').filter(Boolean);
  const tracked = paths.filter(target => known.some(file => insideOrSame(file, target)));
  const untracked = paths.filter(target => !tracked.includes(target));
  if (tracked.length) await git(dir, 'restore', '--worktree', '--', ...tracked);
  if (untracked.length) await git(dir, 'clean', '-f', '-d', '-q', '--', ...untracked);
  return '';
}

async function push(dir) {
  try {
    return await git(dir, 'push');
  } catch (error) {
    if (!isMissingUpstream(error)) throw error;
    return git(dir, 'push', '-u', 'origin', 'HEAD');
  }
}

function checkout(dir, { branch }) {
  if (!validBranch(branch)) throw fail(400, 'Tên branch không hợp lệ');
  return git(dir, 'switch', branch.replace(/^origin\//, ''));
}

export const GIT_OPS = {
  stage: (dir, body) => git(dir, 'add', '--', ...requirePaths(body)),
  unstage,
  commit,
  push,
  pull: dir => git(dir, 'pull', '--ff-only'),
  fetch: dir => git(dir, 'fetch', '--all', '--prune'),
  checkout,
  branch: createBranch,
  discard,
  stash: dir => git(dir, 'stash', 'push', '--include-untracked'),
  stashPop: dir => git(dir, 'stash', 'pop'),
};
