import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { target, tmux } from './tmux/client.mjs';

export const RUN_PREFIX = 'run-';
export const RUN_IDLE_MS = 30 * 60_000;
export const RUN_SWEEP_MS = 5 * 60_000;
const SHELLS = new Set(['bash', 'zsh', 'sh', 'fish', 'dash', 'ksh']);
const MAX_SESSION_NAME = 40;
const PROMPT_WAIT_MS = 3000;
const PROMPT_POLL_MS = 100;
const PANE_FORMAT = '#{session_name}\t#{session_activity}\t#{session_attached}\t#{pane_current_command}';

export const isShell = command => SHELLS.has(command.trim().replace(/^-/, ''));

export function runSessionName(dir) {
  const base = path.basename(dir).replace(/[^A-Za-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '') || 'project';
  return (RUN_PREFIX + base).slice(0, MAX_SESSION_NAME);
}

export function idleRunSessions(paneLines, nowMs, idleMs = RUN_IDLE_MS) {
  const busy = new Set();
  const idle = new Set();
  for (const line of paneLines.split('\n')) {
    const [name, activity, attached, command = ''] = line.split('\t');
    if (!name?.startsWith(RUN_PREFIX)) continue;
    const quiet = nowMs - Number(activity) * 1000 >= idleMs;
    if (quiet && attached === '0' && isShell(command)) idle.add(name);
    else busy.add(name);
  }
  return [...idle].filter(name => !busy.has(name));
}

export async function sweepRunSessions(now = Date.now) {
  const { stdout } = await tmux('list-panes', '-a', '-F', PANE_FORMAT).catch(() => ({ stdout: '' }));
  for (const name of idleRunSessions(stdout, now())) {
    await tmux('kill-session', '-t', target(name)).catch(() => {});
  }
}

export async function waitForPrompt(name) {
  const deadline = Date.now() + PROMPT_WAIT_MS;
  while (Date.now() < deadline) {
    const { stdout } = await tmux('capture-pane', '-p', '-t', target(name)).catch(() => ({ stdout: '' }));
    if (stdout.trim()) return;
    await sleep(PROMPT_POLL_MS);
  }
}
