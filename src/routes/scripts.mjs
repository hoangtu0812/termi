import { fail } from '../errors.mjs';
import { readScripts } from '../project-scripts.mjs';
import { isShell, runSessionName, waitForPrompt } from '../run-sessions.mjs';
import { target, tmux } from '../tmux/client.mjs';

async function ensureShell(sessions, name, dir) {
  const created = await sessions.create({ name, dir }).then(() => true, error => {
    if (error.status !== 409) throw error;
    return false;
  });
  if (created) await waitForPrompt(name);
  const { stdout } = await tmux('display-message', '-p', '-t', target(name), '#{pane_current_command}');
  if (!isShell(stdout)) throw fail(409, 'Phiên chạy lệnh vẫn đang bận với lệnh trước');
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
