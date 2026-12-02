import { el } from './dom.mjs';
import { t } from './i18n.mjs';

const HLJS = {
  src: 'https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/highlight.min.js',
  sri: 'sha384-F/bZzf7p3Joyp5psL90p/p89AZJsndkSoGwRpXcZhleCWhd8SnRuoYo4d0yirjJp',
};
let hljsP;
export const loadHljs = () =>
  (hljsP ??= new Promise((ok, fail) => {
    const s = Object.assign(document.createElement('script'), {
      src: HLJS.src,
      crossOrigin: 'anonymous',
      integrity: HLJS.sri,
    });
    s.onload = () => ok(window.hljs);
    s.onerror = () => {
      hljsP = null;
      fail(new Error(t('Không tải được bộ tô màu')));
    };
    document.head.append(s);
  }));
const LANG = {
  js: 'javascript',
  mjs: 'javascript',
  cjs: 'javascript',
  jsx: 'javascript',
  ts: 'typescript',
  tsx: 'typescript',
  py: 'python',
  sh: 'bash',
  bash: 'bash',
  zsh: 'bash',
  env: 'bash',
  json: 'json',
  css: 'css',
  scss: 'scss',
  less: 'less',
  html: 'xml',
  htm: 'xml',
  xml: 'xml',
  svg: 'xml',
  vue: 'xml',
  go: 'go',
  rs: 'rust',
  sql: 'sql',
  yml: 'yaml',
  yaml: 'yaml',
  java: 'java',
  kt: 'kotlin',
  swift: 'swift',
  php: 'php',
  rb: 'ruby',
  c: 'c',
  h: 'c',
  cpp: 'cpp',
  hpp: 'cpp',
  cc: 'cpp',
  cs: 'csharp',
  lua: 'lua',
  r: 'r',
  toml: 'ini',
  ini: 'ini',
  diff: 'diff',
  patch: 'diff',
  graphql: 'graphql',
  m: 'objectivec',
};
export async function codeNode(text, file) {
  const name = file.split('/').pop(),
    lang = /^(makefile|gnumakefile)$/i.test(name) ? 'makefile' : LANG[name.split('.').pop().toLowerCase()];
  if (!lang || text.length > 200_000) return withLineNumbers(text, el('pre', 'code', text));
  const hljs = await loadHljs();
  const pre = el('pre', 'code hljs');
  pre.innerHTML = hljs.highlight(text, { language: lang, ignoreIllegals: true }).value;
  return withLineNumbers(text, pre);
}

export const lineCount = text => text.replace(/\n$/, '').split('\n').length;

function withLineNumbers(text, pre) {
  const numbers = Array.from({ length: lineCount(text) }, (_, i) => i + 1).join('\n');
  const wrap = el('div', 'lnw');
  wrap.append(el('pre', 'ln', numbers), pre);
  return wrap;
}

function showLine(node, numbers, line) {
  const style = getComputedStyle(numbers);
  const height = parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.5;
  const top = numbers.offsetTop + parseFloat(style.paddingTop) + (line - 1) * height;
  const band = el('div', 'lnhit');
  Object.assign(band.style, { top: `${top}px`, height: `${height}px` });
  node.append(band);
  const body = node.closest('#v-body');
  if (body) body.scrollTop = top - body.clientHeight / 3;
}

export function markLine(node, line) {
  const numbers = node.querySelector?.('pre.ln');
  if (!numbers || !line) return node;
  const show = () => requestAnimationFrame(() => showLine(node, numbers, line));
  node.addEventListener('viewer-show', show, { once: true });
  return node;
}
