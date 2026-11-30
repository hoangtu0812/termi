import { api, safely } from './api.mjs';
import { $, ago, el, size, skel } from './dom.mjs';
import { onMenu } from './action-menu.mjs';
import { renderCrumb } from './file-crumb.mjs';
import { openFileMenu, setupFileOps } from './file-ops.mjs';
import { icon } from './icons.mjs';
import { S, go } from './state.mjs';
import { openFile } from './viewer.mjs';
import { t } from './i18n.mjs';

const GIT_MARK_LABELS = {
  M: () => t('Đã sửa'),
  A: () => t('Mới thêm'),
  D: () => t('Đã xoá'),
  U: () => t('Chưa theo dõi'),
  R: () => t('Đổi tên'),
};

const FT = {};
const ft = (exts, ic, color) =>
  exts.split(' ').forEach(e => {
    FT[e] = [ic, color];
  });
export function fileIcon(f) {
  if (f.dir) return ['folder', f.name.startsWith('.') ? 'var(--faint)' : 'var(--blue)'];
  const ext = f.name.includes('.') ? f.name.split('.').pop().toLowerCase() : '';
  return FT[ext] || ['file', 'var(--dim)'];
}
const expanded = new Set();

function gitMark(f) {
  const changedInside = f.git === '•';
  const mark = el('span', changedInside ? 'gdot' : 'badge ' + f.git, changedInside ? '' : f.git);
  mark.title = changedInside ? t('Có thay đổi bên trong') : GIT_MARK_LABELS[f.git]?.() || f.git;
  return mark;
}

function twisty(f) {
  if (!f.dir) return el('span', 'tw');
  const holder = el('span', 'tw');
  holder.innerHTML = icon('chevron');
  return holder;
}

function entryRow(f, depth) {
  const b = el('button', 'row' + (f.dir ? ' dir' : ''));
  const [ic, color] = fileIcon(f);
  b.style.setProperty('--depth', depth);
  b.append(twisty(f));
  const pic = el('span', 'fi');
  pic.innerHTML = icon(ic);
  pic.firstChild.style.color = color;
  b.append(pic);
  b.append(el('span', 'nm', f.name), el('span', 'meta', f.dir ? '' : `${size(f.size)} · ${ago(f.mtime)}`));
  if (f.git) b.append(gitMark(f));
  onMenu(b, () => openFileMenu(f, reloadFiles));
  if (!f.dir) {
    b.onclick = () => openFile(f.path);
    return b;
  }
  b.setAttribute('aria-expanded', String(expanded.has(f.path)));
  b.onclick = () => toggleFolder(b, f.path, depth);
  b.ondblclick = () => go({ d: f.path });
  return b;
}

function rowsFor(entries, depth) {
  return entries.flatMap(f => {
    const row = entryRow(f, depth);
    if (!f.dir || !expanded.has(f.path)) return [row];
    const sub = el('div', 'sub');
    fillFolder(sub, f.path, depth + 1);
    return [row, sub];
  });
}

const fillFolder = safely(async (box, dir, depth) => {
  const r = await api('api/ls?dir=' + encodeURIComponent(dir));
  const empty = el('div', 'row empty-dir', t('Thư mục trống'));
  empty.style.setProperty('--depth', depth);
  box.replaceChildren(...(r.entries.length ? rowsFor(r.entries, depth) : [empty]));
});

function toggleFolder(button, dir, depth) {
  const open = !expanded.has(dir);
  button.setAttribute('aria-expanded', String(open));
  if (!open) {
    expanded.delete(dir);
    if (button.nextElementSibling?.classList.contains('sub')) button.nextElementSibling.remove();
    return;
  }
  expanded.add(dir);
  const sub = el('div', 'sub');
  button.after(sub);
  fillFolder(sub, dir, depth + 1);
}

export const loadFiles = safely(async wanted => {
  const dir = wanted || (await api('api/info')).roots[0];
  if (S.filesDir !== dir) $('f-list').replaceChildren(...skel(7));
  const r = await api('api/ls?dir=' + encodeURIComponent(dir));
  S.filesDir = r.dir;
  renderCrumb(r.dir);
  $('f-up').disabled = !r.parent;
  $('f-up').onclick = () => go({ d: r.parent });
  $('f-list').replaceChildren(...rowsFor(r.entries, 0));
  if (!r.entries.length) $('f-list').replaceChildren(el('div', 'empty', t('Thư mục trống')));
});
const reloadFiles = () => loadFiles(S.filesDir);

export function setupFiles() {
  setupFileOps(reloadFiles);
  ft('js mjs cjs jsx', 'code', '#d4b106');
  ft('ts tsx', 'code', '#3178c6');
  ft('py', 'code', '#4b8bbe');
  ft('sh bash zsh ps1 bat', 'code', '#4eaa25');
  ft('html htm vue svelte', 'code', '#e34f26');
  ft('css scss sass less', 'code', '#a074c4');
  ft('go', 'code', '#00add8');
  ft('rs', 'code', '#dea584');
  ft('java kt gradle', 'code', '#f89820');
  ft('swift', 'code', '#f05138');
  ft('c h cpp hpp cc cs', 'code', '#659ad2');
  ft('rb', 'code', '#cc342d');
  ft('php', 'code', '#777bb4');
  ft('dart', 'code', '#0175c2');
  ft('sql', 'code', '#e38c00');
  ft('json jsonc json5', 'braces', '#cbcb41');
  ft('md mdx txt rst', 'doc', '#6aa7ff');
  ft('pdf', 'doc', '#ef6b73');
  ft('yml yaml toml ini env conf cfg xml lock', 'doc', 'var(--faint)');
  ft('png jpg jpeg gif webp svg ico bmp avif', 'image', '#c678dd');
  $('f-home').onclick = () => go({ d: null });
  $('f-reload').onclick = reloadFiles;
}
