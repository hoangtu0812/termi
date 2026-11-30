import { test } from 'node:test';
import assert from 'node:assert/strict';
import { splitDiffRows } from '../public/js/diff.mjs';
import { graphSvg } from '../public/js/git-graph.mjs';
import { authorHue, passingLanesSvg } from '../public/js/git-graph.mjs';
import { dayLabel } from '../public/js/git-log.mjs';
import { changedRange } from '../public/js/diff.mjs';
import { crumbParts } from '../public/js/file-crumb.mjs';
import { lineCount } from '../public/js/highlight.mjs';
import { trackingState } from '../public/js/git.mjs';
import { matchPalette } from '../public/js/palette.mjs';
import { fold } from '../public/js/dom.mjs';
import { contextPercent } from '../public/js/usage.mjs';
import { watchDisconnect } from '../public/js/reconnect.mjs';
import { installModifiers, modifyKey, modOn, toggleMod } from '../public/js/key-mods.mjs';
import {
  activeFilter,
  countByKind,
  matchesFilter,
  midTrunc,
  sessionLabel,
} from '../public/js/session-label.mjs';

test('two-column diff rows pair removed and added lines', () => {
  const diff = [
    'diff --git a/src/a.js b/src/a.js',
    'index 1..2 100644',
    '--- a/src/a.js',
    '+++ b/src/a.js',
    '@@ -1,3 +1,3 @@',
    ' same',
    '-old one',
    '-old two',
    '+new one',
    ' tail',
  ].join('\n');
  assert.deepEqual(splitDiffRows(diff), [
    ['file', 'src/a.js'],
    ['hunk', '@@ -1,3 +1,3 @@'],
    ['ctx', 'same', 'same'],
    ['chg', 'old one', 'new one'],
    ['chg', 'old two', null],
    ['ctx', 'tail', 'tail'],
  ]);
});

test('upstream tracking chip', () => {
  assert.deepEqual(trackingState(''), { cls: '', text: 'chưa có upstream', title: 'Nhánh chưa liên kết với remote' });
  assert.equal(trackingState('origin/main').text, '✓ đồng bộ');
  assert.equal(trackingState('origin/main').cls, ' synced');
  assert.deepEqual(trackingState('origin/main [ahead 1, behind 2]'), {
    cls: ' behind',
    text: '↑1 ↓2',
    title: '1 commit chưa push · 2 commit chưa pull',
  });
  assert.equal(trackingState('origin/main [ahead 3]').cls, ' ahead');
  assert.equal(trackingState('origin/gone [gone]').text, 'upstream đã mất');
});

test('commit graph rows are drawn from numbers only', () => {
  const commit = { refs: ['HEAD -> main'], p: ['a'] };
  const svg = graphSvg(commit, { col: 1, seg: [[0, 0, 0, 2], [1, 1, 1, 2]] }, 2);
  assert.match(svg, /^<svg width="38" height="56" viewBox="0 0 38 56" aria-hidden="true">/);
  assert.equal((svg.match(/<path /g) || []).length, 2);
  assert.match(svg, /<circle cx="26" cy="28" r="6" fill="#34d399" stroke="var\(--bg\)" stroke-width="2"\/>/);
  const merge = graphSvg({ refs: [], p: ['a', 'b'] }, { col: 0, seg: [] }, 30);
  assert.match(merge, /width="150"/);
  assert.match(merge, /r="5" fill="var\(--bg\)"/);
});

test('palette search ignores Vietnamese accents and case', () => {
  assert.equal(fold('Đăng Nhập'), 'dang nhap');
  const items = [
    { label: 'Đăng nhập', hint: 'Lệnh' },
    { label: 'beta', hint: 'Phiên · work' },
  ];
  assert.deepEqual(matchPalette(items, 'dang nhap').map(it => it.label), ['Đăng nhập']);
  assert.deepEqual(matchPalette(items, 'PHIEN work').map(it => it.label), ['beta']);
  assert.equal(matchPalette(items, '').length, 2);
  assert.equal(matchPalette(Array.from({ length: 60 }, () => items[1]), 'beta').length, 40);
});

test('context usage percentage', () => {
  assert.equal(contextPercent({ pct: 41.6 }), 42);
  assert.equal(contextPercent({ context: 50_000, window: 200_000 }), 25);
  assert.equal(contextPercent({ context: 50_000 }), null);
});

test('long session names keep the distinguishing tail', () => {
  const dir = '/code/BSR-Digital-Operations-Platform';
  assert.equal(sessionLabel({ name: 'BSR-Digital-Operations-Platform-3', dir }), 'BSR-Digi…-3');
  assert.equal(sessionLabel({ name: 'termi', dir: '/code/termi' }), 'termi');
  assert.equal(sessionLabel({ name: 'x', dir, title: 'Sửa lỗi đăng nhập' }), 'Sửa lỗi đăng nhập');
  assert.equal(midTrunc('abcdefghijklmnopqrstuvwxyz', 10), 'abcde…vwxyz');
  assert.equal(midTrunc('short', 10), 'short');
});

test('session filter counts states and falls back to all', () => {
  const list = [{ state: 'waiting' }, { state: 'working' }, { state: 'idle' }, { state: 'shell' }];
  const counts = countByKind(list);
  assert.deepEqual(counts, { waiting: 1, working: 1, idle: 2 });
  assert.equal(activeFilter('working', counts), 'working');
  assert.equal(activeFilter('waiting', { ...counts, waiting: 0 }), 'all');
  assert.equal(matchesFilter({ state: 'shell' }, 'idle'), true);
  assert.equal(matchesFilter({ state: 'shell' }, 'working'), false);
  assert.equal(matchesFilter({ state: 'shell' }, 'all'), true);
});

test('commit days are labelled relative to today', () => {
  const now = new Date(2026, 10, 27, 9).getTime();
  assert.equal(dayLabel(new Date(2026, 10, 27, 1).getTime(), now), 'Hôm nay');
  assert.equal(dayLabel(new Date(2026, 10, 26, 23).getTime(), now), 'Hôm qua');
  assert.match(dayLabel(new Date(2026, 10, 20).getTime(), now), /20\/11/);
  assert.match(dayLabel(new Date(2025, 10, 20).getTime(), now), /2025/);
});

test('day rows continue only the lanes that pass through', () => {
  const svg = passingLanesSvg({ seg: [[0, 0, 0, 1], [1, 0, 1, 2], [1, 1, 2, 2]] }, 3);
  assert.equal(svg.match(/<path/g).length, 2);
  assert.equal(authorHue('tuph'), authorHue('tuph'));
  assert.ok(authorHue('tuph') >= 0 && authorHue('tuph') < 360);
});

test('changed range trims the shared head and tail of a line pair', () => {
  assert.deepEqual(changedRange('const a = 1;', 'const a = 2;'), { head: 10, tail: 1 });
  assert.deepEqual(changedRange('abc', 'abd'), { head: 2, tail: 0 });
  assert.equal(changedRange('completely different', 'nothing alike here'), null);
});

test('breadcrumb keeps home and the last three levels', () => {
  assert.deepEqual(crumbParts('/Users/a/code/termi'), [['~', '/Users/a'], ['code', '/Users/a/code'],
    ['termi', '/Users/a/code/termi']]);
  const deep = crumbParts('/Volumes/Disk/p/q/r/s');
  assert.deepEqual(deep.map(([label]) => label), ['…', 'q', 'r', 's']);
  assert.equal(deep[0][1], '/Volumes/Disk/p');
});

test('line numbers ignore the final newline', () => {
  assert.equal(lineCount('a\nb\n'), 2);
  assert.equal(lineCount('a'), 1);
});

test('pipeline runs are filtered, timed and given a state', async () => {
  const { duration, runState, visibleRuns } = await import('../public/js/pipelines-view.mjs');
  const runs = [
    { pipelineId: '1', branch: 'main', status: 'completed', result: 'success', startedAt: 0, finishedAt: 177_000 },
    { pipelineId: '2', branch: 'dev', status: 'running', result: null, startedAt: 0, finishedAt: null },
  ];
  assert.deepEqual(visibleRuns(runs, { pipeline: '1', branch: null }), [runs[0]]);
  assert.deepEqual(visibleRuns(runs, { pipeline: null, branch: 'dev' }), [runs[1]]);
  assert.equal(runState(runs[0]), 'success');
  assert.equal(runState(runs[1]), 'running');
  assert.equal(duration(runs[0]), '2m 57s');
  assert.equal(duration(runs[1], 4_000_000), '1h 6m');
  assert.equal(duration({ startedAt: null }), '');
});

test('tab badges show unread replies, uncommitted files and pipeline state', async () => {
  const { badgeFor } = await import('../public/js/tab-badges.mjs');
  const session = { replyAt: 200, changes: 140 };
  const context = { session, seen: 100, ci: 'failure', viewing: 'term' };
  assert.deepEqual(badgeFor('chat', context), { kind: 'unread', dot: true });
  assert.equal(badgeFor('chat', { ...context, viewing: 'chat' }), null);
  assert.equal(badgeFor('chat', { ...context, seen: 300 }), null);
  assert.deepEqual(badgeFor('git', context), { kind: 'changes', text: '99' });
  assert.deepEqual(badgeFor('ci', context), { kind: 'failure', dot: true });
  assert.equal(badgeFor('git', { ...context, session: null }), null);
});

test('the pipeline badge follows the latest run on the current branch', async () => {
  const { ciBadge } = await import('../public/js/pipelines.mjs');
  const run = (branch, status, result) => ({ branch, status, result });
  const mixed = [run('main', 'completed', 'failure'), run('dev', 'completed', 'success')];
  assert.equal(ciBadge({ branch: 'dev', runs: mixed }), null);
  assert.equal(ciBadge({ branch: 'dev', runs: [run('dev', 'running', null)] }), 'running');
  assert.equal(ciBadge({ branch: 'x', runs: [run('main', 'completed', 'failure')] }), 'failure');
  assert.equal(ciBadge({ runs: [] }), null);
  assert.equal(ciBadge(null), null);
});

test('desktop picks the side panel from p or a code tab, and the main view from t', async () => {
  const { mainView, sidePanel } = await import('../public/js/layout.mjs');
  assert.equal(sidePanel({}), 'sessions');
  assert.equal(sidePanel({ p: 'git' }), 'git');
  assert.equal(sidePanel({ p: 'git', t: 'ci' }), 'ci');
  assert.equal(sidePanel({ p: 'nonsense' }), 'sessions');
  assert.equal(mainView({ t: 'chat' }), 'chat');
  assert.equal(mainView({ t: 'files' }), 'term');
  assert.equal(mainView({}), 'term');
});

test('side panel width is clamped and the home page picks the latest session', async () => {
  const { clampWidth } = await import('../public/js/side-panel.mjs');
  assert.equal(clampWidth(100), 240);
  assert.equal(clampWidth(400.4), 400);
  assert.equal(clampWidth(5000), 720);
  const { greeting, latestSession } = await import('../public/js/home.mjs');
  assert.equal(greeting(8), 'Chào buổi sáng');
  assert.equal(greeting(23), 'Chào buổi tối');
  assert.equal(latestSession([{ name: 'a', activity: 1 }, { name: 'b', activity: 5 }]).name, 'b');
  assert.equal(latestSession([]), null);
});

test('chat tool cards list each changed file once, creation wins', async () => {
  const { changedFiles, relativeTo } = await import('../public/js/chat-files.mjs');
  const steps = [
    { verb: 'Đọc', file: undefined },
    { verb: 'Tạo', file: '/r/a.md', change: 'create' },
    { verb: 'Sửa', file: '/r/a.md', change: 'edit' },
    { verb: 'Sửa', file: '/r/src/b.mjs', change: 'edit' },
  ];
  assert.deepEqual(changedFiles(steps), [
    { file: '/r/a.md', change: 'create' },
    { file: '/r/src/b.mjs', change: 'edit' },
  ]);
  assert.equal(relativeTo('/r', '/r/src/b.mjs'), 'src/b.mjs');
  assert.equal(relativeTo('/r/', '/r/src/b.mjs'), 'src/b.mjs');
  assert.equal(relativeTo('/r', '/other/x'), null);
});

test('pipeline run actions follow the run state', async () => {
  const { runActions } = await import('../public/js/pipelines-view.mjs');
  assert.deepEqual(runActions({ status: 'completed', result: 'failure' }), ['web', 'steps', 'rerun', 'log']);
  assert.deepEqual(runActions({ status: 'completed', result: 'success' }), ['web', 'steps', 'rerun']);
  assert.deepEqual(runActions({ status: 'running', result: null }), ['web', 'steps', 'cancel']);
});

test('latched Ctrl and Alt turn the next typed character into a terminal key', () => {
  assert.equal(modifyKey('r', { ctrl: true }), '\x12');
  assert.equal(modifyKey('C', { ctrl: true }), '\x03');
  assert.equal(modifyKey('[', { ctrl: true }), '\x1b');
  assert.equal(modifyKey('1', { ctrl: true }), '1');
  assert.equal(modifyKey('b', { alt: true }), '\x1bb');
  assert.equal(modifyKey('w', { ctrl: true, alt: true }), '\x1b\x17');
  assert.equal(modifyKey('\x1b[A', { ctrl: true }), '\x1b[A');
  assert.equal(modifyKey('x', {}), 'x');
});

test('a latched modifier applies once to typed input only', () => {
  const sent = [];
  const term = { _core: { coreService: { triggerDataEvent: (data, user) => sent.push([data, user]) } } };
  installModifiers(term);
  installModifiers(term);
  toggleMod('ctrl');
  term._core.coreService.triggerDataEvent('\x1b[I', false);
  term._core.coreService.triggerDataEvent('l', true);
  term._core.coreService.triggerDataEvent('l', true);
  assert.deepEqual(sent, [['\x1b[I', false], ['\x0c', true], ['l', true]]);
  assert.equal(modOn('ctrl'), false);
});

test('the terminal is marked down when ttyd shows its reconnect overlay', () => {
  const changes = [];
  let observed;
  const overlay = { style: { borderRadius: '15px' }, textContent: 'Press ⏎ to Reconnect' };
  const element = { children: [], ownerDocument: { defaultView: { MutationObserver: class {
    constructor(callback) {
      observed = callback;
    }
    observe() {}
  } } } };
  watchDisconnect({ element }, down => changes.push(down));
  observed();
  element.children = [overlay];
  observed();
  assert.deepEqual(changes, [false, true]);
});

test('pipeline progress keeps polling only while something is queued or running', async () => {
  const { elapsed } = await import('../public/js/pipelines-view.mjs');
  const { stillRunning } = await import('../public/js/pipeline-steps.mjs');
  assert.equal(elapsed(4_500), '5s');
  assert.equal(elapsed(125_000), '2m 5s');
  assert.equal(stillRunning([]), true);
  assert.equal(stillRunning([{ state: 'success' }, { state: 'running' }]), true);
  assert.equal(stillRunning([{ state: 'success' }, { state: 'skipped' }]), false);
});

test('the uncommitted row is a dashed ring on the HEAD lane', async () => {
  const { wipSvg, graphWidth } = await import('../public/js/git-graph.mjs');
  const svg = wipSvg(1, 3, 28);
  assert.match(svg, /^<svg width="52" height="28"/);
  assert.match(svg, /<circle cx="26" cy="14" r="5"/);
  assert.equal(graphWidth(30), graphWidth(10));
});

test('graph rows show HEAD or a local branch before remotes and tags', async () => {
  const { shownRefs } = await import('../public/js/git-graph-table.mjs');
  const refs = ['origin/main', 'tag: v1.0', 'HEAD -> main', 'origin/HEAD'];
  assert.deepEqual(shownRefs(refs).map(ref => [ref.name, ref.kind]),
    [['main', 'head'], ['v1.0', 'tag'], ['origin/main', 'rm']]);
});
