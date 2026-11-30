import path from 'node:path';
import { fail } from '../errors.mjs';
import { readScripts } from '../project-scripts.mjs';
import { target, tmux } from '../tmux/client.mjs';

const SHELLS = new Set(['bash', 'zsh', 'sh', 'fish', 'dash', 'ksh']);
const RUN_PREFIX = 'run-';
const MAX_SESSION_NAME = 40;

export function runSessionName(dir) {
  const base = path.basename(dir).replace(/[^A-Za-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '') || 'project';
  return (RUN_PREFIX + base).slice(0, MAX_SESSION_NAME);
}

async function ensureShell(sessions, name, dir) {
  await sessions.create({ name, dir }).catch(error => {
    if (error.status !== 409) throw error;
  });
  const { stdout } = await tmux('display-message', '-p', '-t', target(name), '#{pane_current_command}');
  if (!SHELLS.has(stdout.trim().replace(/^-/, ''))) throw fail(409, 'Phiên chạy lệnh vẫn đang bận với lệnh trước');
}

export function scriptRoutes({ paths, sessions }) {
  return {
    async 'GET /api/scripts'(query) {
      const dir = await paths.need(query.get('dir'));
      return { dir, scripts: await readScripts(dir) };
    },

    async 'POST /api/scripts/run'(_, body) {
      const dir = await paths.need(body.dir);
      const script = (await readScripts(dir)).find(item => item.id === body.id);
      if (!script) throw fail(404, 'Không tìm thấy lệnh này trong project');
      const session = runSessionName(dir);
      await ensureShell(sessions, session, dir);
      await tmux('send-keys', '-t', target(session), '-l', script.command);
      await tmux('send-keys', '-t', target(session), 'Enter');
      return { session, command: script.command };
    },
  };
}
