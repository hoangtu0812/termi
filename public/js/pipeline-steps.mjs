import { api, safely } from './api.mjs';
import { el } from './dom.mjs';
import { t } from './i18n.mjs';
import { duration, liveSpan, stateBadge } from './pipelines-view.mjs';
import { openViewer, viewerHas } from './viewer.mjs';

const STEPS_REFRESH_MS = 10_000;
const ACTIVE_STATES = new Set(['queued', 'running']);
const UNTIMED_STATES = new Set(['queued', 'skipped']);

function stepTime(step) {
  if (step.state === 'running' && step.startedAt) return liveSpan('cistime', step.startedAt);
  if (UNTIMED_STATES.has(step.state)) return el('span', 'cistime');
  return el('span', 'cistime', duration(step));
}

function stepRow(step, className) {
  const row = el('div', className);
  row.append(stateBadge(step.state), el('span', 'nm', step.name), stepTime(step));
  return row;
}

export function progressNodes(jobs) {
  if (!jobs.length) return [el('div', 'empty', t('Chưa có bước nào bắt đầu'))];
  return jobs.flatMap(job => [stepRow(job, 'cijob'), ...job.steps.map(step => stepRow(step, 'cistep'))]);
}

export const stillRunning = jobs => !jobs.length || jobs.some(job => ACTIVE_STATES.has(job.state));

export const showSteps = safely(async (dir, run) => {
  const box = el('div', 'cisteps');
  const query = `dir=${encodeURIComponent(dir)}&run=${encodeURIComponent(run.id)}`;
  const load = async () => {
    const { jobs } = await api(`api/ci/steps?${query}`);
    box.replaceChildren(...progressNodes(jobs));
    return jobs;
  };
  const jobs = await load();
  openViewer(t('Tiến độ {0}', run.number), box);
  if (run.status === 'completed' || !stillRunning(jobs)) return;
  const timer = setInterval(() => {
    if (!viewerHas(box)) return clearInterval(timer);
    if (!box.isConnected || document.visibilityState !== 'visible') return;
    load()
      .then(latest => stillRunning(latest) || clearInterval(timer))
      .catch(error => console.warn('pipeline progress', error));
  }, STEPS_REFRESH_MS);
});
