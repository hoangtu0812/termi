import { api, safely } from './api.mjs';
import { $, el } from './dom.mjs';
import { modOn, toggleMod, watchMods } from './key-mods.mjs';
import { st } from './state.mjs';
import { fontSize, setFont, termWin } from './terminal.mjs';
import { openViewer } from './viewer.mjs';
import { t } from './i18n.mjs';

const ESC = '\x1b';
const REPEAT_DELAY_MS = 400;
const REPEAT_EVERY_MS = 70;
const EXTRA_ROW_KEY = 'termi-keys-extra';

const arrow = (label, key, code) => ({ label, key, seq: `${ESC}[${code}`, repeat: true });
const MAIN_KEYS = [
  { label: 'Esc', key: 'Escape', seq: ESC },
  { label: '⇧Tab', key: 'BTab', seq: `${ESC}[Z` },
  { label: '^C', key: 'C-c', seq: '\x03' },
  { label: 'Ctrl', mod: 'ctrl' },
  { label: 'Alt', mod: 'alt' },
  arrow('↑', 'Up', 'A'),
  arrow('↓', 'Down', 'B'),
  arrow('←', 'Left', 'D'),
  arrow('→', 'Right', 'C'),
  { label: 'Tab', key: 'Tab', seq: '\t' },
  { label: '⏎', key: 'Enter', seq: '\r' },
  { label: 'PgUp', key: 'PageUp', seq: `${ESC}[5~` },
  { label: 'PgDn', key: 'PageDown', seq: `${ESC}[6~` },
  { label: '^D', key: 'C-d', seq: '\x04' },
];
const EXTRA_KEYS = [
  ...[...'/|~`-_\\{}[]<>$&;:!@#*'].map(char => ({ label: char, text: char })),
  { label: 'Home', key: 'Home', seq: `${ESC}[H` },
  { label: 'End', key: 'End', seq: `${ESC}[F` },
  { label: 'Del', key: 'DC', seq: `${ESC}[3~`, repeat: true },
];

const sendKey = safely(async spec => {
  const term = termWin()?.term;
  if (term) return term.input(spec.seq ?? spec.text);
  const session = st().s;
  await api('api/send', spec.key ? { session, key: spec.key } : { session, text: spec.text });
});

function holdToRepeat(button, fire) {
  let timer;
  const repeatAfter = delay => {
    timer = setTimeout(() => {
      fire();
      repeatAfter(REPEAT_EVERY_MS);
    }, delay);
  };
  button.addEventListener('pointerdown', () => {
    fire();
    repeatAfter(REPEAT_DELAY_MS);
  });
  for (const type of ['pointerup', 'pointercancel', 'pointerleave']) {
    button.addEventListener(type, () => clearTimeout(timer));
  }
  button.onclick = event => event.detail === 0 && fire();
}

function keyButton(spec) {
  const button = el('button', spec.mod ? 'mod' : null, spec.label);
  button.type = 'button';
  if (spec.mod) {
    button.dataset.mod = spec.mod;
    button.setAttribute('aria-pressed', 'false');
    button.onclick = () => toggleMod(spec.mod);
  } else if (spec.repeat) {
    holdToRepeat(button, () => sendKey(spec));
  } else {
    button.onclick = () => sendKey(spec);
  }
  return button;
}

function showMods() {
  for (const button of document.querySelectorAll('#keys button[data-mod]')) {
    const on = modOn(button.dataset.mod);
    button.classList.toggle('on', on);
    button.setAttribute('aria-pressed', String(on));
  }
}

function toolButton(label, name, onclick) {
  const button = el('button', 'fs', label);
  button.type = 'button';
  button.setAttribute('aria-label', name);
  button.onclick = onclick;
  return button;
}

const openCopyText = safely(async () => {
  const { text } = await api(`api/capture?session=${encodeURIComponent(st().s)}&lines=2000`);
  openViewer(t('Chữ trong phiên {0}', st().s), el('pre', 'copytext', text || t('(trống)')));
  requestAnimationFrame(() => {
    $('v-body').scrollTop = $('v-body').scrollHeight;
  });
});

function savedExtraRow() {
  try {
    return localStorage.getItem(EXTRA_ROW_KEY) === '1';
  } catch {
    return false;
  }
}

function setupExtraRow() {
  const row = $('keys2');
  row.append(...EXTRA_KEYS.map(keyButton));
  row.hidden = !savedExtraRow();
  const toggle = toolButton('#+=', t('Hiện thêm hàng phím ký hiệu'), () => {
    row.hidden = !row.hidden;
    toggle.classList.toggle('on', !row.hidden);
    try {
      localStorage.setItem(EXTRA_ROW_KEY, row.hidden ? '0' : '1');
    } catch {}
  });
  toggle.classList.toggle('on', !row.hidden);
  return toggle;
}

export function setupKeys() {
  const keys = $('keys');
  keys.append(
    toolButton(t('📋 Chép'), t('Mở chữ trong phiên để chọn và sao chép'), openCopyText),
    setupExtraRow(),
    ...MAIN_KEYS.map(keyButton),
    toolButton('A−', t('Chữ nhỏ hơn'), () => setFont(fontSize - 1)),
    toolButton('A+', t('Chữ to hơn'), () => setFont(fontSize + 1)),
  );
  for (const row of [keys, $('keys2')]) row.addEventListener('mousedown', event => event.preventDefault());
  watchMods(showMods);
}
