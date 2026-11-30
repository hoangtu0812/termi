import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { makeTargets, packageScripts } from '../src/project-scripts.mjs';
import { runSessionName } from '../src/routes/scripts.mjs';
import { startTestServer } from './helpers/server.mjs';

let app;
let project;

before(async () => {
  app = await startTestServer();
  project = path.join(app.work, 'My App');
  await fs.mkdir(project);
  await fs.writeFile(path.join(project, 'package.json'), JSON.stringify({ scripts: { hello: 'echo hi' } }));
  await fs.writeFile(path.join(project, 'Makefile'), 'VAR := 1\n.PHONY: build\nbuild: deps\n\tcc\n');
});

after(() => app?.stop());

test('package scripts keep safe names only and pick the runner', () => {
  const text = JSON.stringify({ scripts: { test: 'node --test', 'lint:css': 'x', 'bad; rm': 'y', n: 3 } });
  assert.deepEqual(packageScripts(text, 'pnpm').map(s => s.command), ['pnpm run test', 'pnpm run lint:css']);
  assert.deepEqual(packageScripts('not json'), []);
  assert.deepEqual(packageScripts('{"scripts":null}'), []);
});

test('make targets skip variables and special targets', () => {
  assert.deepEqual(makeTargets('A := 1\nB=2\n.PHONY: x\nbuild: a\ntest:\nbuild:\n').map(s => s.id),
    ['make:build', 'make:test']);
});

test('run session names are valid tmux session names', () => {
  assert.equal(runSessionName('/a/My App (v2)'), 'run-My-App-v2');
  assert.equal(runSessionName('/a/@@@'), 'run-project');
  assert.ok(runSessionName(`/a/${'x'.repeat(80)}`).length <= 40);
});

test('list and run a project script in its own shell session', async () => {
  const listed = (await app.get(`/api/scripts?dir=${encodeURIComponent(project)}`)).json();
  assert.deepEqual(listed.scripts.map(s => s.id), ['npm:hello', 'make:build']);
  const unknown = await app.post('/api/scripts/run', { dir: project, id: 'npm:rm -rf' });
  assert.equal(unknown.status, 404);
  const ran = (await app.post('/api/scripts/run', { dir: project, id: 'npm:hello' })).json();
  assert.deepEqual(ran, { session: 'run-My-App', command: 'npm run hello' });
  const sessions = (await app.get('/api/sessions')).json();
  assert.ok(sessions.some(s => s.name === 'run-My-App' && s.dir === project));
  assert.equal((await app.get('/api/scripts?dir=%2Fetc')).status, 403);
});
