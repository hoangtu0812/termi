import { base, safely, toast } from './api.mjs';
import { el } from './dom.mjs';
import { lineCount } from './highlight.mjs';
import { t } from './i18n.mjs';

const CONFLICT = 409;

async function writeFile(file, text, mtime) {
  const response = await fetch(base() + 'api/fs/write', {
    method: 'POST',
    headers: { 'x-termi': '1', 'x-path': encodeURIComponent(file), 'x-mtime': String(mtime) },
    body: text,
  });
  const reply = await response.json().catch(() => ({ error: response.statusText }));
  return { status: response.status, reply };
}

async function save(file, text, mtime) {
  const first = await writeFile(file, text, mtime);
  if (first.status !== CONFLICT) return first;
  if (!confirm(t('{0}\n\nVẫn ghi đè bằng bản bạn đang sửa?', first.reply.error))) return null;
  return writeFile(file, text, 'any');
}

function numberedArea(text) {
  const numbers = el('pre', 'ln');
  const area = el('textarea', 'fedit-text');
  Object.assign(area, { value: text, spellcheck: false, wrap: 'off' });
  area.setAttribute('autocapitalize', 'off');
  area.setAttribute('aria-label', t('Nội dung file'));
  const renumber = () => {
    numbers.textContent = Array.from({ length: lineCount(area.value + '\n') }, (_, i) => i + 1).join('\n');
  };
  area.addEventListener('input', renumber);
  area.addEventListener('scroll', () => {
    numbers.scrollTop = area.scrollTop;
  });
  renumber();
  const wrap = el('div', 'fedit-body');
  wrap.append(numbers, area);
  return { wrap, area };
}

function button(label, className, onclick) {
  const node = el('button', className, label);
  node.type = 'button';
  node.onclick = onclick;
  return node;
}

export function fileEditor({ path, text, mtime }, onClose) {
  const { wrap, area } = numberedArea(text);
  const dirty = () => area.value !== text;
  const cancel = () => (!dirty() || confirm(t('Bỏ các thay đổi chưa lưu?'))) && onClose();
  const store = safely(async () => {
    const result = await save(path, area.value, mtime);
    if (!result) return;
    if (result.status !== 200) return toast(result.reply.error || result.status, true);
    toast(t('Đã lưu {0}', path.split('/').pop()));
    onClose();
  });
  area.addEventListener('keydown', event => {
    if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 's') return;
    event.preventDefault();
    store();
  });
  const bar = el('div', 'fedit-bar');
  bar.append(el('span', 'fedit-note', t('Đang sửa')), button(t('Huỷ'), 'btn sm', cancel),
    button(t('Lưu'), 'btn pri sm', store));
  const root = el('div', 'fedit');
  root.append(bar, wrap);
  root.addEventListener('viewer-show', () => area.focus({ preventScroll: true }), { once: true });
  return root;
}
