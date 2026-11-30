import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fold } from '../public/js/dom.mjs';

test('branch tree groups names by folder, folders first', async () => {
  const { branchTree } = await import('../public/js/git-branch-tree.mjs');
  const tree = branchTree(['main', 'feat/b', 'feat/a', 'origin/main']);
  assert.deepEqual(tree.map(node => node.name), ['feat', 'origin', 'main']);
  assert.deepEqual(tree[0].children.map(node => node.full), ['feat/a', 'feat/b']);
});

test('graph search matches every word, ignoring accents and case', async () => {
  const { matchesQuery } = await import('../public/js/git-graph-view.mjs');
  const search = fold('Sửa lỗi đăng nhập Tú abc1234');
  assert.ok(matchesQuery(search, 'dang NHAP'));
  assert.ok(matchesQuery(search, ''));
  assert.ok(!matchesQuery(search, 'dang xuat'));
});

test('an untracked folder in the Git panel opens as a folder, not as a file', async () => {
  const { changeTarget } = await import('../public/js/git.mjs');
  assert.deepEqual(changeTarget('/r', { x: '?', y: '?', path: 'backup/' }), { kind: 'folder', path: '/r/backup' });
  assert.deepEqual(changeTarget('/r', { x: '?', y: '?', path: 'a.md' }), { kind: 'file', path: '/r/a.md' });
  assert.deepEqual(changeTarget('/r', { x: ' ', y: 'M', path: 'a.md' }), { kind: 'diff' });
});

test('a repo without commits shows its branch name', async () => {
  const { branchName } = await import('../public/js/git.mjs');
  assert.equal(branchName('No commits yet on main'), 'main');
  assert.equal(branchName('main...origin/main [ahead 1]'), 'main');
});

test('name checks in the input dialog match the server rules', async () => {
  const { branchNameProblem, fileNameProblem, sessionNameProblem } = await import('../public/js/ask-dialog.mjs');
  for (const ok of ['feat/login', 'fix-1.2', 'v2_x']) assert.equal(branchNameProblem(ok), '', ok);
  for (const bad of ['-x', 'a..b', 'a b', 'tên', 'a//b', 'a/', 'a.lock']) {
    assert.notEqual(branchNameProblem(bad), '', bad);
  }
  for (const ok of ['báo cáo.md', '.env']) assert.equal(fileNameProblem(ok), '', ok);
  for (const bad of ['a/b', 'a\\b', '.', '..']) assert.notEqual(fileNameProblem(bad), '', bad);
  assert.equal(sessionNameProblem('run-app_2'), '');
  assert.notEqual(sessionNameProblem('có dấu'), '');
});
