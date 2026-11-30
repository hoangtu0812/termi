import { openDiff } from './diff.mjs';
import { ago, el } from './dom.mjs';
import { authorAvatar, graphSvg, graphWidth, laneColor, refKind, wipSvg } from './git-graph.mjs';
import { t } from './i18n.mjs';
import { openViewer } from './viewer.mjs';

const TABLE_ROW_HEIGHT = 28;
const SHORT_HASH = 7;
let view = null;

const isHead = c => c.refs.some(ref => ref.startsWith('HEAD'));

const REF_ORDER = { head: 0, br: 1, tag: 2, rm: 3 };

export function shownRefs(refs) {
  return refs
    .map(ref => {
      const name = ref.replace(/^HEAD -> /, '').replace(/^tag: /, '');
      return { name, kind: refKind(ref, name), hidden: ref === 'HEAD' || name.endsWith('/HEAD') };
    })
    .filter(ref => !ref.hidden)
    .sort((a, b) => REF_ORDER[a.kind] - REF_ORDER[b.kind]);
}

function refCell(c) {
  const cell = el('div', 'gv-refs');
  const [main, ...rest] = shownRefs(c.refs);
  if (!main) return cell;
  cell.append(el('span', 'gv-ref ' + main.kind, main.name));
  if (rest.length) cell.append(el('span', 'gv-more', `+${rest.length}`));
  cell.title = [main, ...rest].map(ref => ref.name).join('\n');
  return cell;
}

function graphCell(svg) {
  const cell = el('div', 'gv-graph');
  cell.innerHTML = svg;
  return cell;
}

function commitLine(g, c, row) {
  const line = el('div', 'gv-row' + (isHead(c) ? ' head' : ''));
  line.style.setProperty('--lane', laneColor(row.col));
  const author = el('span', 'gv-author');
  author.append(authorAvatar(c.a), el('span', 'gv-name', c.a));
  line.append(refCell(c), graphCell(graphSvg(c, row, g.graph.width, TABLE_ROW_HEIGHT)), el('span', 'gv-msg', c.s),
    author, el('span', 'gv-hash', c.h.slice(0, SHORT_HASH)), el('span', 'gv-date', ago(c.t)));
  line.title = c.s;
  line.onclick = () => openDiff(c.h.slice(0, SHORT_HASH), { dir: g.dir, rev: c.h });
  return line;
}

function uncommittedLine(g) {
  if (!g.files.length) return null;
  const staged = g.files.filter(f => f.x !== ' ' && f.x !== '?').length;
  const headIndex = Math.max(0, g.commits.findIndex(isHead));
  const lane = g.graph.rows[headIndex]?.col ?? 0;
  const line = el('div', 'gv-row wip');
  line.style.setProperty('--lane', laneColor(lane));
  const summary = el('span', 'gv-msg');
  summary.append(el('i', null, t('Thay đổi chưa commit')),
    el('small', null, t('{0} đã stage · {1} chưa stage', staged, g.files.length - staged)));
  line.append(el('div', 'gv-refs'), graphCell(wipSvg(lane, g.graph.width, TABLE_ROW_HEIGHT)), summary);
  line.onclick = () => openDiff(t('Thay đổi chưa commit'), { dir: g.dir });
  return line;
}

function headerLine() {
  const head = el('div', 'gv-row gv-head');
  head.append(el('span', null, t('Nhánh / Tag')), el('span', null, t('Đồ thị')), el('span', null, t('Nội dung')),
    el('span', 'gv-author', t('Tác giả')), el('span', 'gv-hash', 'Commit'), el('span', 'gv-date', t('Thời gian')));
  return head;
}

function render(g) {
  view.dataset.dir = g.dir;
  view.style.setProperty('--graph-w', `${graphWidth(g.graph.width)}px`);
  const rows = g.commits.map((c, i) => commitLine(g, c, g.graph.rows[i]));
  view.replaceChildren(headerLine(), ...[uncommittedLine(g), ...rows].filter(Boolean));
}

export function openGraphView(g) {
  view = el('div', 'gv');
  render(g);
  openViewer(g.dir.split('/').pop(), view);
}

export function refreshGraphView(g) {
  if (view?.isConnected && view.dataset.dir === g.dir) render(g);
}
