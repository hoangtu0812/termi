import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { parseGrep } from '../src/content-search.mjs';
import { startTestServer } from './helpers/server.mjs';

let app;
let box;

before(async () => {
  app = await startTestServer();
  box = path.join(app.work, 'grep');
  await fs.mkdir(path.join(box, 'node_modules'), { recursive: true });
  await fs.writeFile(path.join(box, 'a.txt'), 'first\nHello World\nhello again\n');
  await fs.writeFile(path.join(box, 'node_modules', 'x.txt'), 'hello hidden\n');
  await fs.writeFile(path.join(box, 'bin.dat'), Buffer.from([0, 1, 104, 101, 108, 108, 111]));
});

after(() => app?.stop());

const q = encodeURIComponent;

test('parseGrep reads git grep -z records and keeps colons in the text', () => {
  const out = 'src/a.js\x0012\x00  const x = { a: 1 };  \nb.md\x003\x00hi\n';
  assert.deepEqual(parseGrep(out, '/r'), [
    { rel: 'src/a.js', path: '/r/src/a.js', line: 12, text: 'const x = { a: 1 };' },
    { rel: 'b.md', path: '/r/b.md', line: 3, text: 'hi' },
  ]);
  assert.equal(parseGrep(out, '/r', 1).length, 1);
  assert.deepEqual(parseGrep('', '/r'), []);
});

test('GET /api/grep finds text case-insensitively outside a repo, skipping node_modules and binaries', async () => {
  const found = (await app.get(`/api/grep?dir=${q(box)}&q=hello`)).json();
  assert.deepEqual(found.map(match => [match.rel, match.line]), [['a.txt', 2], ['a.txt', 3]]);
  assert.deepEqual((await app.get(`/api/grep?dir=${q(box)}&q=nothing-here`)).json(), []);
  assert.deepEqual((await app.get(`/api/grep?dir=${q(box)}&q=`)).json(), []);
  assert.equal((await app.get(`/api/grep?dir=${q(os.tmpdir())}&q=a`)).status, 403);
});
