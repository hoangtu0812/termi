import { $ } from './dom.mjs';
import { t } from './i18n.mjs';

const MAX_FILE_NAME = 255;
const BRANCH_CHARS = /^[A-Za-z0-9._/-]{1,200}$/;
const SESSION_NAME = /^[A-Za-z0-9_-]{1,40}$/;
let settle = null;

export function fileNameProblem(value) {
  if (/[/\\]/.test(value)) return t('Tên không được chứa / hoặc \\');
  if (value === '.' || value === '..' || value.length > MAX_FILE_NAME) return t('Tên không hợp lệ');
  return '';
}

export function branchNameProblem(value) {
  if (!BRANCH_CHARS.test(value)) return t('Chỉ dùng chữ không dấu, số và . _ - /');
  if (value.startsWith('-') || value.includes('..') || value.includes('//')) return t('Tên nhánh không hợp lệ');
  if (value.endsWith('/') || value.endsWith('.') || value.endsWith('.lock')) return t('Tên nhánh không hợp lệ');
  return '';
}

export const sessionNameProblem = value => (SESSION_NAME.test(value) ? '' : t('Chỉ dùng chữ không dấu, số, - và _'));

function validate(check) {
  const value = $('ask-input').value.trim();
  const problem = value ? check(value) : '';
  $('ask-err').textContent = problem;
  $('ask-ok').disabled = !value || Boolean(problem);
}

export function askText({ title, value = '', okLabel = 'OK', check = () => '' }) {
  settle?.(null);
  return new Promise(resolve => {
    settle = resolve;
    $('ask-title').textContent = title;
    $('ask-ok').textContent = okLabel;
    $('ask-input').value = value;
    $('ask-input').oninput = () => validate(check);
    validate(check);
    $('d-ask').returnValue = '';
    $('d-ask').showModal();
    $('ask-input').focus();
    $('ask-input').select();
  });
}

export function setupAsk() {
  $('ask-cancel').onclick = () => $('d-ask').close();
  $('d-ask').onclose = () => {
    const answer = $('d-ask').returnValue === 'ok' ? $('ask-input').value.trim() : null;
    const done = settle;
    settle = null;
    done?.(answer);
  };
}
