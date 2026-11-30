import { api, safely } from './api.mjs';
import { openDiff } from './diff.mjs';
import { el, fold, skel } from './dom.mjs';
import { branchTreeNode } from './git-branch-tree.mjs';
import { openCommitMenu, showDetail } from './git-graph-detail.mjs';
import { shownRefs, tableRows } from './git-graph-table.mjs';
import { graphWidth } from './git-graph.mjs';
import { icon } from './icons.mjs';
import { t } from './i18n.mjs';
import { openViewer } from './viewer.mjs';

const SHORT_HASH = 7;
const LOADING_ROWS = 10;
const TOOL_OPS = [['Fetch', 'fetch', 'refresh'], ['Pull', 'pull', 'down'], ['Push', 'push', 'up'],
  ['Stash', 'stash', 'layers']];
const memory = { dir: null, hash: null, scroll: 0, query: '', ref: '' };
let view = null;

const detailShown = () => view.detail.offsetParent !== null;

export function matchesQuery(search, query) {
  return fold(query).split(/\s+/).filter(Boolean).every(word => search.includes(word));
}

function filterRows() {
  for (const row of view.table.querySelectorAll('.gv-row[data-search]')) {
    row.hidden = !matchesQuery(row.dataset.search, memory.query);
  }
}

function markSelected() {
  for (const row of view.table.querySelectorAll('.gv-row.sel')) row.classList.remove('sel');
  if (memory.hash === null) return;
  view.table.querySelector(`.gv-row[data-hash="${CSS.escape(memory.hash)}"]`)?.classList.add('sel');
}

function pick(c) {
  const { g } = view;
  if (!detailShown()) {
    if (c) return openDiff(c.h.slice(0, SHORT_HASH), { dir: g.dir, rev: c.h });
    return openDiff(t('Thay đổi chưa commit'), { dir: g.dir });
  }
  memory.hash = c?.h ?? '';
  markSelected();
  showDetail(view.detail, g, c, view.actions);
}

function restoreDetail() {
  if (!view.g || memory.hash === null || !detailShown()) return;
  const c = memory.hash ? view.g.commits.find(commit => commit.h === memory.hash) : null;
  if (c || memory.hash === '') pick(c);
}

function jumpToBranch(name) {
  const c = view.g.commits.find(commit => shownRefs(commit.refs).some(ref => ref.name === name));
  view.root.classList.remove('tree-open');
  if (!c) return setRef(name);
  memory.hash = c.h;
  markSelected();
  view.table.querySelector('.gv-row.sel')?.scrollIntoView({ block: 'center' });
  if (detailShown()) pick(c);
}

function refSelect(g) {
  const select = el('select', 'sel');
  select.setAttribute('aria-label', t('Lọc theo nhánh'));
  const all = el('option', null, t('Tất cả nhánh'));
  all.value = '';
  select.append(all, ...g.branches.map(name => Object.assign(el('option', null, name), { value: name })));
  select.value = memory.ref;
  select.onchange = () => setRef(select.value);
  return select;
}

function show(g) {
  view.g = g;
  view.table.style.setProperty('--graph-w', `${graphWidth(g.graph.width)}px`);
  view.table.replaceChildren(...tableRows(g, pick, c => openCommitMenu(g, c, view.actions)));
  view.refHolder.replaceChildren(refSelect(g));
  view.tree.replaceChildren(branchTreeNode(g, memory.ref, jumpToBranch));
  filterRows();
  markSelected();
}

const setRef = safely(async (ref, quiet = false) => {
  memory.ref = ref;
  if (!quiet) view.table.replaceChildren(...skel(LOADING_ROWS));
  const query = new URLSearchParams({ dir: memory.dir, ...(ref ? { ref } : {}) });
  const g = await api(`api/git?${query}`);
  if (memory.ref !== ref) return;
  show(g);
  if (!quiet) restoreDetail();
});

function iconButton(iconName, label, onclick) {
  const button = el('button', 'btn sm');
  button.type = 'button';
  button.title = label;
  const glyph = el('span');
  glyph.innerHTML = icon(iconName);
  button.append(glyph, label);
  button.onclick = onclick;
  return button;
}

function searchBox() {
  const input = el('input', 'gv-q');
  input.type = 'search';
  input.placeholder = t('Tìm commit, tác giả, mã…');
  input.setAttribute('aria-label', t('Tìm commit'));
  input.value = memory.query;
  input.oninput = () => {
    memory.query = input.value;
    filterRows();
  };
  return input;
}

function toolbar(root, refHolder, actions) {
  const bar = el('div', 'gv-bar');
  const tree = iconButton('list', t('Nhánh'), () => root.classList.toggle('tree-open'));
  tree.classList.add('gv-treebtn');
  const ops = TOOL_OPS.map(([label, op, iconName]) => iconButton(iconName, label, () => actions.gitOp(op)));
  bar.append(tree, searchBox(), refHolder, el('span', 'gv-sp'), ...ops);
  return bar;
}

function buildView(actions) {
  const root = el('div', 'gvw');
  const refHolder = el('span', 'gv-refsel');
  const tree = el('div', 'gv-treebox');
  const scroller = el('div', 'gv-scroll');
  const table = el('div', 'gv');
  const detail = el('aside', 'gv-detail');
  detail.append(el('div', 'empty', t('Chọn một commit để xem thay đổi')));
  scroller.append(table);
  scroller.onscroll = () => {
    memory.scroll = scroller.scrollTop;
  };
  root.addEventListener('viewer-show', () => {
    scroller.scrollTop = memory.scroll;
  });
  const main = el('div', 'gv-main');
  main.append(tree, scroller, detail);
  root.append(toolbar(root, refHolder, actions), main);
  return { root, refHolder, tree, scroller, table, detail, actions, g: null };
}

export function openGraphView(g, actions) {
  if (memory.dir !== g.dir) Object.assign(memory, { dir: g.dir, hash: null, scroll: 0, query: '', ref: '' });
  view = buildView(actions);
  openViewer(t('Đồ thị {0}', g.dir.split('/').pop()), view.root);
  if (memory.ref) return setRef(memory.ref);
  show(g);
  view.scroller.scrollTop = memory.scroll;
  restoreDetail();
}

export function refreshGraphView(g) {
  if (!view || memory.dir !== g.dir) return;
  if (memory.ref) return setRef(memory.ref, true);
  show(g);
  if (memory.hash === '') restoreDetail();
}
