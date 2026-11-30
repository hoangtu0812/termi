import { api, autosize, safely, toast } from './api.mjs';
import { askText, branchNameProblem } from './ask-dialog.mjs';
import { openDiff } from './diff.mjs';
import { $, el, ltr, skel, wide } from './dom.mjs';
import { openGraphView, refreshGraphView } from './git-graph-view.mjs';
import { logRows } from './git-log.mjs';
import { icon } from './icons.mjs';
import { loadRepos } from './poll.mjs';
import { S, go } from './state.mjs';
import { openFile } from './viewer.mjs';
import { t } from './i18n.mjs';

export function trackingState(track) {
  const ahead = /ahead (\d+)/.exec(track)?.[1];
  const behind = /behind (\d+)/.exec(track)?.[1];
  if (!track) return { cls: '', text: t('chưa có upstream'), title: t('Nhánh chưa liên kết với remote') };
  const title = t('{0} commit chưa push · {1} commit chưa pull', ahead || 0, behind || 0);
  let cls = ' synced';
  if (behind) cls = ' behind';
  else if (ahead) cls = ' ahead';
  let text = t('✓ đồng bộ');
  if (/\[gone\]/.test(track)) text = t('upstream đã mất');
  else if (ahead || behind) text = [ahead && `↑${ahead}`, behind && `↓${behind}`].filter(Boolean).join(' ');
  return { cls, text, title };
}

function showTracking(track) {
  const chip = $('g-track');
  const state = trackingState(track);
  chip.className = 'chip' + state.cls;
  chip.textContent = state.text;
  chip.title = state.title;
}

function showBranches(branch, branches) {
  const options = [...new Set([branch, ...branches])].map(b => {
    const o = el('option', null, b === branch ? `⎇ ${b}` : b);
    o.value = b;
    o.selected = b === branch;
    return o;
  });
  $('g-branch').replaceChildren(...options);
  $('g-branch').dataset.cur = branch;
}

export function changeTarget(dir, f) {
  const full = `${dir}/${f.path}`;
  if (f.y !== '?') return { kind: 'diff' };
  if (f.path.endsWith('/')) return { kind: 'folder', path: full.slice(0, -1) };
  return { kind: 'file', path: full };
}

export const branchName = head => head.split('...')[0].replace(/^No commits yet on /, '');

function openChange(g, f, diffQuery) {
  const target = changeTarget(g.dir, f);
  if (target.kind === 'file') return openFile(target.path);
  if (target.kind === 'diff') return openDiff(f.path, diffQuery);
  go(wide() ? { p: 'files', d: target.path } : { t: 'files', d: target.path, v: null });
}

function discardButton(f) {
  const button = el('button', 'ibtn');
  button.innerHTML = icon('trash');
  button.setAttribute('aria-label', t('Bỏ thay đổi'));
  button.onclick = () => {
    if (confirm(t('Bỏ mọi thay đổi chưa stage của {0}? Không lấy lại được.', f.path))) {
      gitOp('discard', { paths: [f.path] });
    }
  };
  return button;
}

function changeRow(g, f, isStaged) {
  const code = isStaged ? f.x : f.y === '?' ? 'U' : f.y;
  const r = el('div', 'chg');
  const p = el('span', 'p', ltr(f.path));
  p.title = f.path;
  const diffQuery = { dir: g.dir, file: f.path, ...(isStaged ? { staged: 1 } : {}) };
  p.onclick = () => openChange(g, f, diffQuery);
  const act = el('button', 'ibtn');
  act.innerHTML = icon(isStaged ? 'minus' : 'plus');
  act.setAttribute('aria-label', isStaged ? t('Bỏ stage') : 'Stage');
  act.onclick = () => gitOp(isStaged ? 'unstage' : 'stage', { paths: [f.path] });
  r.append(el('span', 'badge ' + code, code), p);
  if (!isStaged) r.append(discardButton(f));
  r.append(act);
  return r;
}

function changeGroup(g, title, files, isStaged) {
  if (!files.length) return [];
  const h = el('div', 'grp');
  h.append(el('span', null, `${title} (${files.length})`));
  const all = el('button', 'btn sm', isStaged ? t('Bỏ stage hết') : t('Stage hết'));
  all.onclick = () => gitOp(isStaged ? 'unstage' : 'stage', { paths: files.map(f => f.path) });
  if (!isStaged) h.append(opButton('Stash', 'stash', t('Cất tạm mọi thay đổi')));
  h.append(all);
  return [h, ...files.map(f => changeRow(g, f, isStaged))];
}

function opButton(label, op, title) {
  const button = el('button', 'btn sm', label);
  button.title = title;
  button.onclick = () => gitOp(op);
  return button;
}

function stashRow(g) {
  if (!g.stashes) return [];
  const row = el('div', 'grp');
  row.append(el('span', null, t('Đã cất tạm ({0})', g.stashes)), opButton(t('Lấy lại'), 'stashPop', 'git stash pop'));
  return [row];
}

function showChanges(g) {
  const staged = g.files.filter(f => f.x !== ' ' && f.x !== '?');
  const changed = g.files.filter(f => f.y !== ' ');
  const groups = [...changeGroup(g, t('Đã stage'), staged, true), ...changeGroup(g, t('Thay đổi'), changed, false)];
  const nodes = groups.length ? groups : [el('div', 'empty', t('Không có thay đổi nào ✓'))];
  $('g-changes').replaceChildren(...nodes, ...stashRow(g));
  $('g-commit-box').hidden = !staged.length && !g.commits.length;
  showCommitBox(staged.length > 0);
}

function showCommitBox(hasStaged) {
  const amend = $('g-amend').checked;
  $('g-commit').disabled = !hasStaged && !amend;
  $('g-commit').textContent = amend ? t('Sửa commit') : 'Commit';
  $('g-msg').placeholder = amend ? t('Để trống để giữ nội dung cũ…') : t('Nội dung commit…');
}

const newBranch = safely(async rev => {
  const title = rev ? t('Tên nhánh mới từ commit {0}:', rev.slice(0, 7)) : t('Tên nhánh mới:');
  const name = await askText({ title, okLabel: t('Tạo nhánh'), check: branchNameProblem });
  if (name) await gitOp('branch', { branch: name, ...(rev ? { rev } : {}) });
});

function showGitError(message) {
  $('g-changes').replaceChildren(el('div', 'empty', message));
  $('g-log').replaceChildren();
  $('g-branch').replaceChildren();
  $('g-track').textContent = '';
}

async function showRepos(dir) {
  await loadRepos($('g-repo'), dir);
  for (const o of $('g-repo').options) {
    o.title = o.value;
    o.textContent = o.value.split('/').pop() || o.value;
  }
}

function showGit(g) {
  S.git = g;
  const branch = branchName(g.head);
  const track = g.head.split('...')[1] || '';
  showTracking(track);
  showBranches(branch, g.branches);
  showChanges(g);
  $('g-log').replaceChildren(...logRows(g));
  refreshGraphView(g);
}

export const loadGit = safely(async dir => {
  await showRepos(dir);
  dir ||= $('g-repo').value;
  if (!dir) return $('g-changes').replaceChildren(el('div', 'empty', t('Không tìm thấy repo git nào')));
  if (S.git?.dir !== dir) {
    $('g-changes').replaceChildren(...skel(3));
    $('g-log').replaceChildren(...skel(6));
  }
  let g;
  try {
    g = await api('api/git?dir=' + encodeURIComponent(dir));
  } catch (e) {
    return showGitError(e.message);
  }
  showGit(g);
});
export const gitOp = safely(async (op, extra = {}) => {
  const btns = document.querySelectorAll('#p-git button');
  btns.forEach(b => (b.disabled = true));
  try {
    if (['fetch', 'pull', 'push'].includes(op)) toast(t('Đang {0}…', op));
    const r = await api('api/git/op', { dir: S.git.dir, op, ...extra });
    if (r.output && op !== 'stage' && op !== 'unstage') toast(r.output.split('\n').slice(-3).join('\n'));
    if (op === 'commit') {
      $('g-msg').value = '';
      $('g-amend').checked = false;
    }
  } finally {
    btns.forEach(b => (b.disabled = false));
    await loadGit(S.git.dir);
  }
});
export const openGraph = () => S.git && openGraphView(S.git, { gitOp, newBranch });

export function setupGit() {
  for (const b of document.querySelectorAll('[data-op]')) b.onclick = () => gitOp(b.dataset.op);
  $('g-commit').onclick = () => gitOp('commit', { message: $('g-msg').value, amend: $('g-amend').checked });
  $('g-amend').onchange = () => S.git && showChanges(S.git);
  $('g-new-branch').onclick = () => newBranch();
  $('g-msg').oninput = e => autosize(e.target);
  $('g-repo').onchange = () => go({ g: $('g-repo').value });
  $('g-reload').onclick = () => loadGit(S.git?.dir || $('g-repo').value);
  $('g-all').onclick = () => openDiff(t('Thay đổi chưa commit'), { dir: S.git.dir });
  $('g-graph').onclick = openGraph;
  $('g-branch').onchange = e => {
    const b = e.target.value;
    if (confirm(t('Chuyển sang branch "{0}"?', b))) gitOp('checkout', { branch: b });
    else e.target.value = e.target.dataset.cur;
  };
}
