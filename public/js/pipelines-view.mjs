import { ago, el } from './dom.mjs';
import { t } from './i18n.mjs';
import { icon } from './icons.mjs';

const GROUPS = [
  ['queued', () => t('Đang chờ'), () => t('Không có lần chạy nào đang chờ')],
  ['running', () => t('Đang chạy'), () => t('Không có lần chạy nào đang chạy')],
  ['completed', () => t('Đã xong'), () => t('Chưa có lần chạy nào')],
];
const STATE_ICONS = {
  success: 'check',
  failure: 'x',
  cancelled: 'minus',
  warning: 'minus',
  running: 'refresh',
  queued: 'clock',
};
const SECOND_MS = 1000;
const MINUTE_S = 60;
const HOUR_S = 3600;

export function stateBadge(state) {
  const badge = el('span', `cis ${state}`);
  badge.innerHTML = icon(STATE_ICONS[state] || 'minus');
  return badge;
}

export function runState(run) {
  return run.status === 'completed' ? run.result || 'other' : run.status;
}

const SHOWN_WAIT_MS = 5000;

export function elapsed(ms) {
  const seconds = Math.max(0, Math.round(ms / SECOND_MS));
  if (seconds < MINUTE_S) return `${seconds}s`;
  if (seconds < HOUR_S) return `${Math.floor(seconds / MINUTE_S)}m ${seconds % MINUTE_S}s`;
  return `${Math.floor(seconds / HOUR_S)}h ${Math.floor((seconds % HOUR_S) / MINUTE_S)}m`;
}

export function duration(run, now = Date.now()) {
  if (run.startedAt == null) return '';
  return elapsed((run.finishedAt || now) - run.startedAt);
}

export function liveSpan(className, since, template = '{0}') {
  const span = el('span', className, template.replace('{0}', elapsed(Date.now() - since)));
  span.dataset.since = since;
  span.dataset.tpl = template;
  return span;
}

export function tickLive(root = document) {
  for (const span of root.querySelectorAll('[data-since]')) {
    span.textContent = span.dataset.tpl.replace('{0}', elapsed(Date.now() - Number(span.dataset.since)));
  }
}

function timing(run) {
  if (run.status === 'queued' && run.queuedAt) return liveSpan(null, run.queuedAt, t('chờ {0}'));
  if (run.status === 'running' && run.startedAt) return liveSpan(null, run.startedAt);
  return el('span', null, duration(run));
}

function queueWait(run) {
  if (!run.queuedAt || !run.startedAt || run.startedAt - run.queuedAt < SHOWN_WAIT_MS) return null;
  const wait = el('span', 'ciq', t('chờ {0}', elapsed(run.startedAt - run.queuedAt)));
  wait.title = t('Thời gian chờ trong hàng đợi');
  return wait;
}

export function visibleRuns(runs, { pipeline, branch }) {
  return runs.filter(run => (!pipeline || run.pipelineId === pipeline) && (!branch || run.branch === branch));
}

function triggerLabel(run) {
  if (run.trigger === 'pr') return t('PR tự động');
  if (run.trigger === 'manual') return t('Chạy tay bởi {0}', run.actor);
  if (run.trigger === 'push') return t('Push bởi {0}', run.actor);
  if (run.trigger === 'schedule') return t('Theo lịch');
  return run.actor;
}

export function runActions(run) {
  const state = runState(run);
  const actions = ['web', 'steps'];
  if (run.status === 'completed') actions.push('rerun');
  else actions.push('cancel');
  if (state === 'failure') actions.push('log');
  return actions;
}

const ACTION_LABELS = {
  web: () => t('Mở trên web'),
  rerun: () => t('Chạy lại'),
  cancel: () => t('Huỷ'),
  log: () => t('Log lỗi'),
  steps: () => t('Tiến độ'),
};
const ACTION_ICONS = { web: 'send', rerun: 'refresh', cancel: 'x', log: 'doc', steps: 'list' };

function actionBar(run, handlers) {
  const bar = el('div', 'ciacts');
  for (const action of runActions(run)) {
    const b = el('button', 'btn sm' + (action === 'cancel' ? ' danger' : ''));
    b.type = 'button';
    b.innerHTML = icon(ACTION_ICONS[action]);
    b.append(ACTION_LABELS[action]());
    b.onclick = () => handlers[action](run);
    bar.append(b);
  }
  return bar;
}

function runRow(run, handlers) {
  const wrap = el('div', 'ciwrap');
  const row = el('button', 'cirun');
  row.type = 'button';
  row.onclick = () => {
    const open = wrap.classList.toggle('open');
    if (open && !wrap.querySelector('.ciacts')) wrap.append(actionBar(run, handlers));
  };
  wrap.append(row);
  const body = el('div', 'cib');
  body.append(el('div', 'cit', `${run.number} · ${run.title}`));
  const meta = el('div', 'cim');
  meta.append(el('span', 'cip', run.pipeline), el('span', null, triggerLabel(run)));
  if (run.branch) meta.append(el('span', 'cibr', run.branch));
  if (run.sha && run.sha !== run.title) meta.append(el('span', 'cisha', run.sha));
  const wait = queueWait(run);
  if (wait) meta.append(wait);
  body.append(meta);
  const when = el('div', 'ciw');
  when.append(el('span', null, ago(run.finishedAt || run.startedAt || run.queuedAt)), timing(run));
  row.append(stateBadge(runState(run)), body, when);
  return wrap;
}

export function groupNodes(runs, handlers) {
  return GROUPS.flatMap(([status, title, empty]) => {
    const list = runs.filter(run => run.status === status);
    const head = el('div', 'grp');
    head.append(el('span', null, `${title()} (${list.length})`));
    return [head, ...(list.length ? list.map(run => runRow(run, handlers)) : [el('div', 'cinone', empty())])];
  });
}

export function pipelineChip(pipeline, active, onPick) {
  const chip = el('button', 'fchip' + (active ? ' on' : ''));
  chip.type = 'button';
  chip.append(pipeline ? pipeline.name : t('Tất cả'));
  if (pipeline) {
    const dots = el('span', 'cidots');
    dots.append(...pipeline.recent.map(state => el('i', state)));
    chip.append(dots);
  }
  chip.onclick = onPick;
  return chip;
}
