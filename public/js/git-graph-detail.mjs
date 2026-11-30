import { safely, toast } from './api.mjs';
import { openActions } from './action-menu.mjs';
import { diffView, openDiff } from './diff.mjs';
import { el, skel } from './dom.mjs';
import { shownRefs } from './git-graph-table.mjs';
import { icon } from './icons.mjs';
import { t } from './i18n.mjs';

const SHORT_HASH = 7;
const BAR_ACTIONS = 2;

const copyHash = safely(async hash => {
  await navigator.clipboard.writeText(hash);
  toast(t('Đã chép {0}', hash.slice(0, SHORT_HASH)));
});

function localBranches(g, c) {
  const local = new Set(g.local || []);
  return shownRefs(c.refs).map(ref => ref.name).filter(name => local.has(name));
}

export function commitActions(g, c, actions) {
  const short = c.h.slice(0, SHORT_HASH);
  const items = [
    { icon: 'plus', label: t('Tạo nhánh từ commit này'), run: () => actions.newBranch(c.h) },
    { icon: 'copy', label: t('Chép mã commit'), run: () => copyHash(c.h) },
    { icon: 'doc', label: t('Mở diff trong tab mới'), run: () => openDiff(short, { dir: g.dir, rev: c.h }) },
  ];
  for (const name of localBranches(g, c)) {
    const run = () => actions.gitOp('checkout', { branch: name });
    items.push({ icon: 'git', label: t('Chuyển sang nhánh {0}', name), run });
  }
  return items;
}

export function openCommitMenu(g, c, actions) {
  openActions(`${c.h.slice(0, SHORT_HASH)} · ${c.s}`, commitActions(g, c, actions));
}

function barButton(iconName, label, run) {
  const button = el('button', 'btn sm');
  button.type = 'button';
  const glyph = el('span');
  glyph.innerHTML = icon(iconName);
  button.append(glyph, label);
  button.onclick = run;
  return button;
}

function detailBar(g, c, actions) {
  const bar = el('div', 'gv-dbar');
  if (!c) {
    bar.append(el('b', null, t('Thay đổi chưa commit')));
    return bar;
  }
  bar.append(el('b', null, c.h.slice(0, SHORT_HASH)));
  for (const item of commitActions(g, c, actions).slice(0, BAR_ACTIONS)) {
    bar.append(barButton(item.icon, item.label, item.run));
  }
  bar.append(barButton('more', t('Thêm'), () => openCommitMenu(g, c, actions)));
  return bar;
}

export const showDetail = safely(async (pane, g, c, actions) => {
  const wanted = c?.h ?? '';
  pane.dataset.hash = wanted;
  pane.replaceChildren(...skel(6));
  const body = await diffView(c ? { dir: g.dir, rev: c.h } : { dir: g.dir });
  if (pane.dataset.hash !== wanted) return;
  pane.replaceChildren(detailBar(g, c, actions), body);
});
