import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createTrash, trashInfo } from '../src/trash.mjs';

async function tempDir(t) {
  const dir = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'termi-trash-')));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  return dir;
}

const noCommand = () => {
  throw new Error('command must not run');
};

test('macOS moves into ~/.Trash and never overwrites an older item', async t => {
  const dir = await tempDir(t);
  const trash = createTrash({ platform: 'darwin', home: dir, run: noCommand });
  for (const text of ['one', 'two']) {
    await fs.writeFile(path.join(dir, 'a.txt'), text);
    await trash(path.join(dir, 'a.txt'));
  }
  assert.equal(await fs.readFile(path.join(dir, '.Trash', 'a.txt'), 'utf8'), 'one');
  assert.equal(await fs.readFile(path.join(dir, '.Trash', 'a 2.txt'), 'utf8'), 'two');
});

test('Linux follows the freedesktop trash layout', async t => {
  const dir = await tempDir(t);
  const now = () => new Date('2026-11-30T10:20:30Z');
  const trash = createTrash({ platform: 'linux', home: dir, run: noCommand, now });
  await fs.mkdir(path.join(dir, 'my dir'));
  await trash(path.join(dir, 'my dir'));
  const base = path.join(dir, '.local', 'share', 'Trash');
  assert.ok((await fs.stat(path.join(base, 'files', 'my dir'))).isDirectory());
  const info = await fs.readFile(path.join(base, 'info', 'my dir.trashinfo'), 'utf8');
  assert.equal(info, trashInfo(path.join(dir, 'my dir'), now()));
  assert.match(info, /Path=.*\/my%20dir\nDeletionDate=2026-11-30T10:20:30\n$/);
});

test('falls back to the system command, and keeps the file when everything fails', async t => {
  const dir = await tempDir(t);
  const blocked = path.join(dir, 'home-is-a-file');
  await fs.writeFile(blocked, '');
  await fs.writeFile(path.join(dir, 'keep.txt'), 'k');
  const calls = [];
  const run = async (file, args) => calls.push([file, ...args]);
  await createTrash({ platform: 'darwin', home: blocked, run })(path.join(dir, 'keep.txt'));
  assert.deepEqual(calls, [['/usr/bin/trash', path.join(dir, 'keep.txt')]]);
  const failing = createTrash({ platform: 'linux', home: blocked, run: async () => { throw new Error('no gio'); } });
  await assert.rejects(failing(path.join(dir, 'keep.txt')), { status: 500 });
  assert.equal(await fs.readFile(path.join(dir, 'keep.txt'), 'utf8'), 'k');
});
