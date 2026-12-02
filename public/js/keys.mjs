import { onMenu } from './action-menu.mjs';
import { api, safely } from './api.mjs';
import { $, el } from './dom.mjs';
import { icon } from './icons.mjs';
import { modOn, toggleMod, watchMods } from './key-mods.mjs';
import { st } from './state.mjs';
import { fontSize, setFont, termWin } from './terminal.mjs';
import { openViewer } from './viewer.mjs';
import { t } from './i18n.mjs';

const ESC = '\x1b';
const REPEAT_DELAY_MS = 400;
const REPEAT_EVERY_MS = 70;
const EXTRA_ROW_KEY = 'termi-keys-extra';
const HOLD_VIBRATION_MS = 12;

const arrow = (label, key, code) => ({ label, key, seq: `${ESC}[${code}`, repeat: true, group: 'nav' });
const HOME = { label: 'Home', key: 'Home', seq: `${ESC}[H` };
const END = { label: 'End', key: 'End', seq: `${ESC}[F` };
const TOP_ROW = [
  { label: 'Esc', key: 'Escape', seq: ESC, group: 'ctl', alt: { label: '~', text: '~' } },
  { label: 'Tab', key: 'Tab', seq: '\t', group: 'edit', alt: { label: '/', text: '/' } },
  { label: '⇧Tab', key: 'BTab', seq: `${ESC}[Z`, group: 'edit', alt: { label: '|', text: '|' } },
  { label: '^C', key: 'C-c', seq: '\x03', group: 'ctl', alt: { label: '^R', key: 'C-r', seq: '\x12' } },
  { label: '^D', key: 'C-d', seq: '\x04', group: 'ctl', alt: { label: '^L', key: 'C-l', seq: '\x0c' } },
  { label: '⏎', key: 'Enter', seq: '\r', group: 'edit', alt: { label: '⌥⏎', key: 'M-Enter', seq: `${ESC}\r` } },
  { label: 'PgUp', key: 'PageUp', seq: `${ESC}[5~`, group: 'nav', alt: HOME },
  arrow('↑', 'Up', 'A'),
  { label: 'PgDn', key: 'PageDown', seq: `${ESC}[6~`, group: 'nav', alt: END },
];
const MODIFIERS = [
  { label: 'Ctrl', mod: 'ctrl', group: 'mod' },
  { label: 'Alt', mod: 'alt', group: 'mod' },
];
const ARROWS = [arrow('←', 'Left', 'D'), arrow('↓', 'Down', 'B'), arrow('→', 'Right', 'C')];
const EXTRA_KEYS = [
  ...[...'/|~`-_\\{}[]<>$&;:!@#*'].map(char => ({ label: char, text: char, group: 'sym' })),
  { ...HOME, group: 'nav' },
  { ...END, group: 'nav' },
  { label: 'Del', key: 'DC', seq: `${ESC}[3~`, repeat: true, group: 'ctl' },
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

function addAltKey(button, alt) {
  button.dataset.alt = alt.label;
  button.title = t('Giữ để gửi {0}', alt.label);
  onMenu(button, () => {
    navigator.vibrate?.(HOLD_VIBRATION_MS);
    sendKey(alt);
  });
}

function keyButton(spec) {
  const button = el('button', spec.mod ? 'mod' : null, spec.label);
  button.type = 'button';
  button.dataset.g = spec.group;
  button.classList.toggle('glyph', [...spec.label].length === 1);
  if (spec.mod) {
    button.dataset.mod = spec.mod;
    button.setAttribute('aria-pressed', 'false');
    button.onclick = () => toggleMod(spec.mod);
  } else if (spec.repeat) {
    holdToRepeat(button, () => sendKey(spec));
  } else {
    button.onclick = () => sendKey(spec);
  }
  if (spec.alt) addAltKey(button, spec.alt);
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
  button.dataset.g = 'tool';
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

function copyButton() {
  const button = toolButton('', t('Mở chữ trong phiên để chọn và sao chép'), openCopyText);
  button.innerHTML = icon('copy');
  button.title = t('Chép');
  return button;
}

export function setupKeys() {
  const keys = $('keys');
  keys.append(
    ...TOP_ROW.map(keyButton),
    ...MODIFIERS.map(keyButton),
    copyButton(),
    setupExtraRow(),
    toolButton('A−', t('Chữ nhỏ hơn'), () => setFont(fontSize - 1)),
    toolButton('A+', t('Chữ to hơn'), () => setFont(fontSize + 1)),
    ...ARROWS.map(keyButton),
  );
  for (const row of [keys, $('keys2')]) row.addEventListener('mousedown', event => event.preventDefault());
  watchMods(showMods);
}
