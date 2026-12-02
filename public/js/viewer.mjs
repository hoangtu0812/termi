import { api, base, safely, toast } from './api.mjs';
import { insertText } from './attachments.mjs';
import { $, el, ltr, short } from './dom.mjs';
import { fileEditor } from './file-editor.mjs';
import { codeNode, markLine } from './highlight.mjs';
import { markdownNode } from './markdown.mjs';
import { go, st } from './state.mjs';
import { t } from './i18n.mjs';

const MAX_TABS = 8;
const tabs = [];
let active = null;

export const viewerHas = node => tabs.some(tab => tab.nodes.includes(node));
const tabLabel = title => title.split('/').pop() || title;

function rememberScroll() {
  if (active) active.scroll = $('v-body').scrollTop;
}

function showAlt(tab) {
  $('v-alt').hidden = tab.nodes.length < 2;
  $('v-alt').textContent = tab.labels[tab.shown] ?? '';
  $('v-alt').onclick = () => {
    tab.shown ^= 1;
    tab.scroll = 0;
    showTab(tab);
  };
}

function showTab(tab) {
  active = tab;
  $('v-title').textContent = ltr(tab.title);
  $('v-body').replaceChildren(tab.nodes[tab.shown]);
  $('v-body').scrollTop = tab.scroll;
  $('v-insert').hidden = !tab.insertPath || !st().s;
  $('v-edit').hidden = !tab.edit;
  $('v-edit').onclick = tab.edit;
  $('v-insert').onclick = () => {
    insertText(tab.insertPath);
    go({ t: 'term', v: null });
  };
  showAlt(tab);
  renderTabs();
  tab.nodes[tab.shown].dispatchEvent(new Event('viewer-show'));
}

function closeTab(tab) {
  const index = tabs.indexOf(tab);
  tabs.splice(index, 1);
  if (tab !== active) return renderTabs();
  const next = tabs[Math.min(index, tabs.length - 1)];
  if (next) return showTab(next);
  active = null;
  history.back();
}

function tabButton(tab) {
  const button = el('button', 'vt' + (tab === active ? ' on' : ''));
  button.type = 'button';
  button.title = tab.title;
  const close = el('span', 'vx', '×');
  close.setAttribute('aria-label', t('Đóng tab'));
  close.onclick = event => {
    event.stopPropagation();
    closeTab(tab);
  };
  button.append(el('span', 'vn', tabLabel(tab.title)), close);
  button.onclick = () => {
    rememberScroll();
    showTab(tab);
  };
  return button;
}

function renderTabs() {
  $('v-tabs').hidden = tabs.length < 2;
  $('v-tabs').replaceChildren(...tabs.map(tabButton));
  $('v-tabs').querySelector('.on')?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
}

export function openViewer(title, node, insertPath, alt) {
  rememberScroll();
  const labels = alt ? [alt[0], alt[2] || t('Xem trước')] : [];
  const tab = { title, nodes: alt ? [node, alt[1]] : [node], labels, shown: 0, insertPath, scroll: 0 };
  const same = tabs.findIndex(open => open.title === title);
  if (same >= 0) tabs.splice(same, 1, tab);
  else tabs.push(tab);
  if (tabs.length > MAX_TABS) tabs.shift();
  showTab(tab);
  go({ v: 1 });
  return tab;
}
export const rawUrl = p => new URL(base() + 'api/raw?path=' + encodeURIComponent(p), location.href).href;
async function textView(r, p, line) {
  const raw = el('pre', null, r.binary ? t('(file nhị phân, không hiển thị được)') : r.text);
  if (!r.text) return [raw];
  if (line || !/\.(md|markdown)$/i.test(p)) return [markLine(await codeNode(r.text, p).catch(() => raw), line)];
  try {
    return [await markdownNode(r.text, p), [t('Xem mã'), raw]];
  } catch (e) {
    toast(e.message, true);
    return [raw];
  }
}

export const openFile = safely(async (p, line) => {
  const r = await api('api/file?path=' + encodeURIComponent(p));
  if (r.image) {
    const img = el('img');
    img.src = rawUrl(p);
    img.alt = p;
    return openViewer(short(p), img, p);
  }
  const [node, alt] = await textView(r, p, line);
  const tab = openViewer(short(p), node, p, alt);
  if (!r.editable || r.binary) return;
  tab.edit = () => openViewer(short(p), fileEditor({ path: p, text: r.text, mtime: r.mtime }, () => openFile(p)), p);
  showTab(tab);
});
export function setupViewer() {
  $('v-close').onclick = () => history.back();
}
