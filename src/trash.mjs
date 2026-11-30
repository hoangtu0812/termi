import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { fail } from './errors.mjs';

const TRASH_TIMEOUT_MS = 30_000;
const MAX_NAME_TRIES = 100;
const defaultRun = promisify(execFile);

async function freeName(dir, name) {
  const ext = path.extname(name);
  const stem = name.slice(0, name.length - ext.length) || name;
  for (let n = 1; n <= MAX_NAME_TRIES; n++) {
    const candidate = n === 1 ? name : `${stem} ${n}${ext}`;
    const taken = await fs.lstat(path.join(dir, candidate)).then(() => true, () => false);
    if (!taken) return candidate;
  }
  throw fail(409, 'Thùng rác có quá nhiều file trùng tên');
}

const deletionDate = date => date.toISOString().slice(0, 19);

export function trashInfo(original, date) {
  const encoded = original.split('/').map(encodeURIComponent).join('/');
  return `[Trash Info]\nPath=${encoded}\nDeletionDate=${deletionDate(date)}\n`;
}

function macFolder(home) {
  return async full => {
    const dir = path.join(home, '.Trash');
    await fs.mkdir(dir, { recursive: true });
    await fs.rename(full, path.join(dir, await freeName(dir, path.basename(full))));
  };
}

function freedesktopFolder(home, now) {
  return async full => {
    const base = path.join(home, '.local', 'share', 'Trash');
    await fs.mkdir(path.join(base, 'files'), { recursive: true });
    await fs.mkdir(path.join(base, 'info'), { recursive: true });
    const name = await freeName(path.join(base, 'files'), path.basename(full));
    await fs.writeFile(path.join(base, 'info', `${name}.trashinfo`), trashInfo(full, now()), { flag: 'wx' });
    await fs.rename(full, path.join(base, 'files', name)).catch(async error => {
      await fs.rm(path.join(base, 'info', `${name}.trashinfo`), { force: true });
      throw error;
    });
  };
}

const command = (run, file, args) => full => run(file, [...args, full], { timeout: TRASH_TIMEOUT_MS });

export function createTrash({ platform = process.platform, home, run = defaultRun, now = () => new Date() }) {
  const steps = platform === 'darwin'
    ? [macFolder(home), command(run, '/usr/bin/trash', [])]
    : [freedesktopFolder(home, now), command(run, 'gio', ['trash', '--'])];

  return async function moveToTrash(full) {
    for (const step of steps) {
      try {
        return await step(full);
      } catch (error) {
        if (error.status) throw error;
      }
    }
    throw fail(500, 'Không chuyển được vào Thùng rác, file vẫn còn nguyên');
  };
}
