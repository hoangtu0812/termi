import { $, el } from './dom.mjs';
import { sessionLabel, stateKind } from './session-label.mjs';
import { go, st } from './state.mjs';
import { ordered } from './switcher.mjs';
import { sessionTab } from './tab-memory.mjs';
import { t } from './i18n.mjs';

const SHORTCUT_COUNT = 9;
const DIGIT_CODE = /^Digit([1-9])$/;

const openSession = name => go({ s: name, t: sessionTab(name), d: null, g: null, v: null });

function chip(session, index) {
  const button = el('button', 'tchip st-' + stateKind(session.state) + (session.name === st().s ? ' on' : ''));
  button.type = 'button';
  button.title = session.name;
  if (index < SHORTCUT_COUNT) button.setAttribute('aria-keyshortcuts', `Alt+Shift+${index + 1}`);
  button.append(el('span', 'dot'));
  if (index < SHORTCUT_COUNT) button.append(el('kbd', null, String(index + 1)));
  button.append(el('span', 'tl', sessionLabel(session)));
  button.onclick = () => openSession(session.name);
  return button;
}

export function renderChips() {
  const box = $('t-chips');
  if (!box) return;
  const list = ordered();
  box.hidden = list.length < 2;
  if (box.hidden) return;
  box.replaceChildren(...list.map(chip));
  const active = box.querySelector('.on');
  if (active) box.scrollLeft = active.offsetLeft - (box.clientWidth - active.offsetWidth) / 2;
}

export function sessionKey(event) {
  if (!event.altKey || !event.shiftKey || event.ctrlKey || event.metaKey) return;
  const match = DIGIT_CODE.exec(event.code);
  const session = match && ordered()[Number(match[1]) - 1];
  if (!session) return;
  event.preventDefault();
  event.stopPropagation();
  openSession(session.name);
}

export function setupChips() {
  const box = el('nav', 'tchips');
  box.id = 't-chips';
  box.hidden = true;
  box.setAttribute('aria-label', t('Chuyển phiên'));
  $('p-term').prepend(box);
  document.addEventListener('keydown', sessionKey, true);
}
