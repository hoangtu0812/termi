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
