import { test } from 'node:test';
import assert from 'node:assert/strict';
import { failedTasks, runAction, runLog, runSteps, tailLines, validAction, validRunId } from '../src/ci/actions.mjs';
import { stepState } from '../src/ci/steps.mjs';

const github = { provider: 'github', owner: 'o', repo: 'r' };
const azure = { provider: 'azure', org: 'org', project: 'Proj X', repo: 'r' };
const recorder = (outputs = []) => {
  const calls = [];
  const exec = async (command, args) => {
    calls.push([command, ...args]);
    return { stdout: outputs.shift() ?? '' };
  };
  return { calls, exec };
};

test('run ids and actions are validated', () => {
  assert.equal(validRunId('807'), true);
  assert.equal(validRunId('8; rm'), false);
  assert.equal(validAction('rerun'), true);
  assert.equal(validAction('delete'), false);
});

test('logs keep only the last lines and failed tasks', () => {
  assert.equal(tailLines('a\nb\nc\n', 2), 'b\nc');
  assert.equal(tailLines('\u001b[33mWARN\u001b[0m ok'), 'WARN ok');
  const records = [
    { type: 'Task', result: 'failed', log: { id: 7 }, name: 'Install' },
    { type: 'Task', result: 'succeeded', log: { id: 8 } },
    { type: 'Job', result: 'failed', log: { id: 21 } },
  ];
  assert.deepEqual(failedTasks({ records }).map(r => r.log.id), [7]);
});

test('GitHub re-run, cancel and failed log use gh with the repository', async () => {
  const { calls, exec } = recorder(['', '', '', 'boom\n']);
  await runAction(github, { id: '5', result: 'failure' }, 'rerun', exec);
  await runAction(github, { id: '5', result: 'success' }, 'rerun', exec);
  await runAction(github, { id: '5' }, 'cancel', exec);
  const log = await runLog(github, { id: '5' }, exec);
  assert.deepEqual(calls, [
    ['gh', 'run', 'rerun', '5', '--failed', '-R', 'o/r'],
    ['gh', 'run', 'rerun', '5', '-R', 'o/r'],
    ['gh', 'run', 'cancel', '5', '-R', 'o/r'],
    ['gh', 'run', 'view', '5', '--log-failed', '-R', 'o/r'],
  ]);
  assert.equal(log.text, 'boom');
});

test('Azure re-run queues the pipeline on the same ref and reads failed task logs', async () => {
  const timeline = JSON.stringify({ records: [{ type: 'Task', result: 'failed', log: { id: 7 }, name: 'Install' }] });
  const lines = JSON.stringify({ value: ['line 1', '##[error]exit 1'] });
  const { calls, exec } = recorder(['{}', '{}', timeline, lines]);
  const run = { id: '805', pipelineId: '7', ref: 'refs/heads/develop' };
  await runAction(azure, run, 'rerun', exec);
  await runAction(azure, run, 'cancel', exec);
  const log = await runLog(azure, run, exec);
  assert.deepEqual(calls[0].slice(0, 6), ['az', 'pipelines', 'run', '--id', '7', '--branch']);
  assert.equal(calls[0][6], 'refs/heads/develop');
  assert.ok(calls[0].includes('Proj X'));
  assert.deepEqual(calls[1].slice(0, 5), ['az', 'pipelines', 'build', 'cancel', '--build-id']);
  assert.ok(calls[3].includes('logId=7'));
  assert.equal(log.text, '== Install ==\nline 1\n##[error]exit 1');
});

test('CLI errors become 502 with the CLI message', async () => {
  const exec = async () => { throw Object.assign(new Error('x'), { stderr: 'run 5 not found' }); };
  await assert.rejects(runAction(github, { id: '5' }, 'cancel', exec), { status: 502, message: 'run 5 not found' });
});

test('step states from GitHub and Azure share one vocabulary', () => {
  assert.equal(stepState('in_progress', null), 'running');
  assert.equal(stepState('inProgress', null), 'running');
  assert.equal(stepState('pending', null), 'queued');
  assert.equal(stepState('completed', 'succeeded'), 'success');
  assert.equal(stepState('completed', 'skipped'), 'skipped');
  assert.equal(stepState('completed', 'canceled'), 'cancelled');
  assert.equal(stepState('completed', 'weird'), 'other');
});

test('GitHub progress lists jobs and their steps', async () => {
  const view = { jobs: [{
    name: 'build', status: 'in_progress', conclusion: '', startedAt: '2026-11-30T01:00:00Z', completedAt: null,
    steps: [
      { name: 'checkout', status: 'completed', conclusion: 'success', startedAt: '2026-11-30T01:00:00Z',
        completedAt: '2026-11-30T01:00:05Z' },
      { name: 'test', status: 'in_progress', conclusion: '', startedAt: '2026-11-30T01:00:05Z', completedAt: null },
    ],
  }] };
  const { calls, exec } = recorder([JSON.stringify(view)]);
  const { jobs } = await runSteps(github, { id: '9' }, exec);
  assert.deepEqual(calls, [['gh', 'run', 'view', '9', '--json', 'jobs', '-R', 'o/r']]);
  assert.equal(jobs[0].state, 'running');
  assert.deepEqual(jobs[0].steps.map(step => [step.name, step.state]), [['checkout', 'success'], ['test', 'running']]);
  assert.equal(jobs[0].steps[0].finishedAt - jobs[0].steps[0].startedAt, 5000);
});

test('Azure progress groups timeline tasks under their job in order', async () => {
  const timeline = { records: [
    { id: 's', type: 'Stage', name: 'Build', state: 'inProgress' },
    { id: 'p2', type: 'Phase', name: 'Build images', state: 'pending', order: 1 },
    { id: 'p', type: 'Phase', name: 'Job phase', state: 'inProgress', order: 1 },
    { id: 'j', parentId: 'p', type: 'Job', name: 'Job', state: 'inProgress', order: 1,
      startTime: '2026-11-30T01:00:00Z' },
    { id: 't2', parentId: 'j', type: 'Task', name: 'Test', state: 'pending', order: 2 },
    { id: 't1', parentId: 'j', type: 'Task', name: 'Restore', state: 'completed', result: 'succeeded', order: 1 },
  ] };
  const { exec } = recorder([JSON.stringify(timeline)]);
  const { jobs } = await runSteps(azure, { id: '5' }, exec);
  assert.deepEqual(jobs.map(job => [job.name, job.state]), [['Job', 'running'], ['Build images', 'queued']]);
  assert.deepEqual(jobs[0].steps.map(step => [step.name, step.state]), [['Restore', 'success'], ['Test', 'queued']]);
  assert.deepEqual((await runSteps(azure, { id: '6' }, recorder(['']).exec)).jobs, []);
});
