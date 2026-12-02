import { api, safely } from './api.mjs';
import { $, el } from './dom.mjs';
import { fileIcon, loadFiles } from './files.mjs';
import { icon } from './icons.mjs';
import { S } from './state.mjs';
import { openFile } from './viewer.mjs';
import { t } from './i18n.mjs';

const SEARCH_DELAY_MS = 250;
const MODES = {
  name: { label: t('Tên'), url: 'api/find', hint: t('Tìm file theo tên trong thư mục này…') },
  text: { label: t('Chữ trong file'), url: 'api/grep', hint: t('Tìm chữ bên trong các file…') },
};
let timer;
let mode = 'name';

function resultRow(found) {
  const name = found.rel.split('/').pop();
  const folder = found.rel.slice(0, -name.length - 1);
  const [iconName, color] = fileIcon({ name });
  const b = el('button', 'row');
  b.innerHTML = icon(iconName);
  b.firstChild.style.color = color;
  const label = el('span', 'nm');
  const where = found.line ? `:${found.line}` : '';
  label.append(name + where, el('small', null, folder ? '  ' + folder : ''));
  if (found.line) label.append(el('span', 'hit', found.text));
  b.append(label);
  b.onclick = () => openFile(found.path, found.line);
  return b;
}

const emptyText = term => (mode === 'text'
  ? t('Không file nào chứa "{0}"', term)
  : t('Không có file nào tên chứa "{0}"', term));

const search = safely(async () => {
  const term = $('f-q').value.trim();
  if (!term) return loadFiles(S.filesDir);
  const asked = mode;
  const query = `dir=${encodeURIComponent(S.filesDir)}&q=${encodeURIComponent(term)}`;
  const found = await api(`${MODES[asked].url}?${query}`);
  if ($('f-q').value.trim() !== term || mode !== asked) return;
  $('f-list').replaceChildren(...(found.length ? found.map(resultRow) : [el('div', 'empty', emptyText(term))]));
});

function modePicker() {
  const select = el('select', 'sel');
  select.setAttribute('aria-label', t('Tìm theo'));
  const option = ([value, spec]) => Object.assign(el('option', null, spec.label), { value });
  select.append(...Object.entries(MODES).map(option));
  select.onchange = () => {
    mode = select.value;
    $('f-q').placeholder = MODES[mode].hint;
    $('f-q').focus();
    search();
  };
  return select;
}

function toggleFind() {
  const box = $('f-findbox');
  box.hidden = !box.hidden;
  if (!box.hidden) return $('f-q').focus();
  $('f-q').value = '';
  loadFiles(S.filesDir);
}

export function setupFileFind() {
  $('f-findbox').prepend(modePicker());
  $('f-find').onclick = toggleFind;
  $('f-q').oninput = () => {
    clearTimeout(timer);
    timer = setTimeout(search, SEARCH_DELAY_MS);
  };
}
