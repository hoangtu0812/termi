import { api, safely, toast } from './api.mjs';
import { el } from './dom.mjs';
import { poll } from './poll.mjs';
import { go } from './state.mjs';
import { t } from './i18n.mjs';

export const loadScripts = dir => api(`api/scripts?dir=${encodeURIComponent(dir)}`);

export const runScript = safely(async (dir, script) => {
  const { session } = await api('api/scripts/run', { dir, id: script.id });
  toast(t('Đang chạy: {0}', script.command));
  await poll();
  go({ s: session, t: 'term', d: null, g: null, v: null });
});

export function scriptButton(dir, script, beforeRun) {
  const button = el('button');
  button.type = 'button';
  button.title = script.detail;
  button.append(el('b', null, `▶ ${script.command}`), el('span', null, script.detail));
  button.onclick = () => {
    beforeRun();
    runScript(dir, script);
  };
  return button;
}
