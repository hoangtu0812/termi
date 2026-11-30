import { safely } from './api.mjs';
import { $, el } from './dom.mjs';
import { icon } from './icons.mjs';

const HOLD_MS = 500;
let pending = [];

function actionButton(item, index) {
  const button = el('button', 'btn' + (item.danger ? ' danger' : ''));
  button.value = String(index);
  const glyph = el('span');
  glyph.innerHTML = icon(item.icon);
  button.append(glyph, item.label);
  return button;
}

export function openActions(title, items) {
  if ($('d-acts').open) return;
  pending = items;
  $('d-acts').returnValue = '';
  $('acts-title').textContent = title;
  $('acts-list').replaceChildren(...items.map(actionButton));
  $('d-acts').showModal();
}

export function onMenu(target, open) {
  let timer;
  let held = false;
  target.addEventListener('contextmenu', event => {
    event.preventDefault();
    open();
  });
  target.addEventListener('touchstart', () => {
    held = false;
    timer = setTimeout(() => {
      held = true;
      open();
    }, HOLD_MS);
  }, { passive: true });
  for (const type of ['touchend', 'touchmove', 'touchcancel']) {
    target.addEventListener(type, () => clearTimeout(timer), { passive: true });
  }
  target.addEventListener('click', event => {
    if (!held) return;
    held = false;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
}

export function setupActions() {
  $('d-acts').onclose = () => {
    const item = pending[Number($('d-acts').returnValue || NaN)];
    pending = [];
    if (item) safely(async () => item.run())();
  };
}
