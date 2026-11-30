const ESC = '\x1b';
const CTRL_OFFSET = 64;
const CTRL_SYMBOLS = {
  '@': '\x00', ' ': '\x00', '[': ESC, '\\': '\x1c', ']': '\x1d', '^': '\x1e', '_': '\x1f', '?': '\x7f',
};

const mods = { ctrl: false, alt: false };
const patched = new WeakSet();
let onChange = () => {};

function withCtrl(char) {
  if (/^[a-z]$/i.test(char)) return String.fromCharCode(char.toUpperCase().charCodeAt(0) - CTRL_OFFSET);
  return CTRL_SYMBOLS[char] ?? char;
}

export function modifyKey(data, { ctrl, alt }) {
  if (data.length !== 1) return data;
  const base = ctrl ? withCtrl(data) : data;
  return alt ? ESC + base : base;
}

export const modOn = name => mods[name];

export function toggleMod(name) {
  mods[name] = !mods[name];
  onChange();
}

export function watchMods(listener) {
  onChange = listener;
}

function consume(data) {
  if (!mods.ctrl && !mods.alt) return data;
  const out = modifyKey(data, mods);
  mods.ctrl = false;
  mods.alt = false;
  onChange();
  return out;
}

export function installModifiers(term) {
  const core = term._core?.coreService;
  if (!core || patched.has(core)) return;
  patched.add(core);
  const send = core.triggerDataEvent.bind(core);
  core.triggerDataEvent = (data, fromUser) => send(fromUser ? consume(data) : data, fromUser);
}
