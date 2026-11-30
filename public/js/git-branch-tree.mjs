import { el } from './dom.mjs';
import { icon } from './icons.mjs';
import { t } from './i18n.mjs';

function insert(level, parts, full) {
  const [head, ...rest] = parts;
  if (!rest.length) return level.push({ name: head, full });
  let folder = level.find(node => node.children && node.name === head);
  if (!folder) {
    folder = { name: head, children: [] };
    level.push(folder);
  }
  insert(folder.children, rest, full);
}

function sortLevel(level) {
  level.sort((a, b) => Boolean(b.children) - Boolean(a.children) || a.name.localeCompare(b.name));
  for (const node of level) if (node.children) sortLevel(node.children);
  return level;
}

export function branchTree(names) {
  const root = [];
  for (const name of names) insert(root, name.split('/'), name);
  return sortLevel(root);
}

function leafNode(node, current, onPick) {
  const button = el('button', 'bt-leaf' + (node.full === current ? ' on' : ''));
  button.type = 'button';
  button.title = node.full;
  const glyph = el('span', 'bt-ic');
  glyph.innerHTML = icon('git');
  button.append(glyph, el('span', 'bt-nm', node.name));
  button.onclick = () => onPick(node.full);
  return button;
}

function levelNodes(level, current, onPick) {
  return level.map(node => {
    if (!node.children) return leafNode(node, current, onPick);
    const folder = el('details', 'bt-dir');
    folder.open = true;
    folder.append(el('summary', null, node.name), ...levelNodes(node.children, current, onPick));
    return folder;
  });
}

export function branchTreeNode(g, current, onPick) {
  const local = new Set(g.local || []);
  const remote = g.branches.filter(name => !local.has(name));
  const box = el('nav', 'gv-tree');
  box.setAttribute('aria-label', t('Danh sách nhánh'));
  for (const [title, names] of [[t('Nhánh'), [...local]], ['Remote', remote]]) {
    if (!names.length) continue;
    const section = el('details', 'bt-dir bt-top');
    section.open = true;
    section.append(el('summary', null, title), ...levelNodes(branchTree(names), current, onPick));
    box.append(section);
  }
  return box;
}
