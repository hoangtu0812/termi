import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { startTestServer } from './helpers/server.mjs';

let app;
let box;

before(async () => {
  app = await startTestServer();
  box = path.join(app.work, 'box');
  await fs.mkdir(box);
});

after(() => app?.stop());

const exists = file => fs.access(file).then(() => true, () => false);

test('make a folder, rename it, then delete it', async () => {
  const made = await app.post('/api/fs/mkdir', { dir: box, name: 'notes' });
  assert.equal(made.json().path, path.join(box, 'notes'));
  assert.equal((await app.post('/api/fs/mkdir', { dir: box, name: 'notes' })).status, 409);
  const renamed = await app.post('/api/fs/rename', { path: path.join(box, 'notes'), name: 'docs' });
  assert.equal(renamed.json().path, path.join(box, 'docs'));
  await fs.writeFile(path.join(box, 'docs', 'a.txt'), 'a');
  assert.equal((await app.post('/api/fs/delete', { path: path.join(box, 'docs') })).status, 200);
  assert.equal(await exists(path.join(box, 'docs')), false);
});

test('file operations reject bad names, roots and paths outside the roots', async () => {
  for (const name of ['', '.', '..', 'a/b', 'a\\b', 'x\0y']) {
    assert.equal((await app.post('/api/fs/mkdir', { dir: box, name })).status, 400, name);
  }
  assert.equal((await app.post('/api/fs/delete', { path: app.work })).status, 403);
  assert.equal((await app.post('/api/fs/delete', { path: '/etc/hosts' })).status, 403);
  assert.equal((await app.post('/api/fs/delete', { path: path.join(box, 'missing') })).status, 404);
  await fs.writeFile(path.join(box, 'keep.txt'), 'k');
  await fs.writeFile(path.join(box, 'other.txt'), 'o');
  const clash = await app.post('/api/fs/rename', { path: path.join(box, 'other.txt'), name: 'keep.txt' });
  assert.equal(clash.status, 409);
  assert.equal(await fs.readFile(path.join(box, 'keep.txt'), 'utf8'), 'k');
});

test('deleting a symlink removes the link, not its target', async () => {
  const target = path.join(box, 'target.txt');
  await fs.writeFile(target, 't');
  await fs.symlink(target, path.join(box, 'link.txt'));
  assert.equal((await app.post('/api/fs/delete', { path: path.join(box, 'link.txt') })).status, 200);
  assert.equal(await fs.readFile(target, 'utf8'), 't');
});

test('upload a file into a chosen folder keeps its name and never overwrites', async () => {
  const headers = { 'x-termi': '1', 'x-dir': encodeURIComponent(box), 'x-filename': encodeURIComponent('up.txt') };
  const res = await app.request('POST', '/api/fs/upload', { headers, body: 'hello' });
  assert.equal(res.json().path, path.join(box, 'up.txt'));
  assert.equal((await app.request('POST', '/api/fs/upload', { headers, body: 'again' })).status, 409);
  assert.equal(await fs.readFile(path.join(box, 'up.txt'), 'utf8'), 'hello');
  const outside = { ...headers, 'x-dir': encodeURIComponent('/etc') };
  assert.equal((await app.request('POST', '/api/fs/upload', { headers: outside, body: 'x' })).status, 403);
});

test('save an edited file only when nobody changed it since it was opened', async () => {
  const file = path.join(box, 'edit.txt');
  await fs.writeFile(file, 'one\n', { mode: 0o640 });
  const opened = (await app.get(`/api/file?path=${encodeURIComponent(file)}`)).json();
  assert.equal(opened.editable, true);
  const save = (mtime, body) => app.request('POST', '/api/fs/write', {
    headers: { 'x-termi': '1', 'x-path': encodeURIComponent(file), 'x-mtime': String(mtime) }, body,
  });
  const saved = await save(opened.mtime, 'two\n');
  assert.equal(saved.status, 200);
  assert.equal(await fs.readFile(file, 'utf8'), 'two\n');
  assert.equal((await fs.stat(file)).mode & 0o777, 0o640);
  assert.equal((await save(opened.mtime, 'stale\n')).status, 409);
  assert.equal(await fs.readFile(file, 'utf8'), 'two\n');
  assert.equal((await save('any', 'forced\n')).status, 200);
  assert.equal((await save(saved.json().mtime, 'x'.repeat(256 * 1024 + 1))).status, 413);
  assert.equal(await fs.readFile(file, 'utf8'), 'forced\n');
  assert.deepEqual((await fs.readdir(box)).filter(name => name.includes('.termi-')), []);
});
