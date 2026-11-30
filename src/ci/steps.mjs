const MAX_JOBS = 50;
const MAX_STEPS = 100;
const PENDING = { queued: 'queued', waiting: 'queued', pending: 'queued', requested: 'queued', notStarted: 'queued' };
const ACTIVE = { in_progress: 'running', inProgress: 'running' };
const RESULTS = {
  success: 'success',
  succeeded: 'success',
  neutral: 'success',
  succeededWithIssues: 'warning',
  failure: 'failure',
  failed: 'failure',
  timed_out: 'failure',
  cancelled: 'cancelled',
  canceled: 'cancelled',
  abandoned: 'cancelled',
  skipped: 'skipped',
};

const time = value => (value ? Date.parse(value) || null : null);

export function stepState(status, result) {
  if (status === 'completed') return RESULTS[result] || 'other';
  return ACTIVE[status] || PENDING[status] || 'queued';
}

const item = (name, state, startedAt, finishedAt) => ({ name: String(name || ''), state, startedAt, finishedAt });

export function githubSteps(view) {
  return (view.jobs || []).slice(0, MAX_JOBS).map(job => ({
    ...item(job.name, stepState(job.status, job.conclusion), time(job.startedAt), time(job.completedAt)),
    steps: (job.steps || []).slice(0, MAX_STEPS)
      .map(step => item(step.name, stepState(step.status, step.conclusion), time(step.startedAt),
        time(step.completedAt))),
  }));
}

const byOrder = (a, b) => (a.order ?? 0) - (b.order ?? 0);
const azureItem = record => item(record.name, stepState(record.state, record.result), time(record.startTime),
  time(record.finishTime));

function azureJobs(records) {
  const jobs = records.filter(record => record.type === 'Job').sort(byOrder);
  const started = new Set(jobs.map(job => job.parentId));
  const waiting = records.filter(record => record.type === 'Phase' && !started.has(record.id)).sort(byOrder);
  return [...jobs, ...waiting];
}

export function azureSteps(timeline) {
  const records = timeline.records || [];
  return azureJobs(records).slice(0, MAX_JOBS).map(job => ({
    ...azureItem(job),
    steps: records.filter(record => record.type === 'Task' && record.parentId === job.id)
      .sort(byOrder).slice(0, MAX_STEPS).map(azureItem),
  }));
}
