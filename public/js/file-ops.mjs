import { api, base, safely, toast } from './api.mjs';
import { openActions } from './action-menu.mjs';
import { askText, fileNameProblem } from './ask-dialog.mjs';
import { $ } from './dom.mjs';
import { S } from './state.mjs';
import { t } from './i18n.mjs';

const copyPath = safely(async file => {
  await navigator.clipboard.writeText(file.path);
  toast(t('Đã chép đường dẫn'));
});

async function uploadOne(dir, file) {
  const response = await fetch(base() + 'api/fs/upload', {
    method: 'POST',
    headers: { 'x-termi': '1', 'x-dir': encodeURIComponent(dir), 'x-filename': encodeURIComponent(file.name) },
    body: file,
  });
  const reply = await response.json();
  if (!response.ok) throw new Error(`${file.name}: ${reply.error}`);
}

const uploadAll = reload => safely(async files => {
  const dir = S.filesDir;
  toast(t('Đang tải lên {0} file…', files.length));
  try {
    for (const file of files) await uploadOne(dir, file);
    toast(t('Đã tải lên {0} file', files.length));
  } finally {
    await reload();
  }
});

const makeFolder = reload => safely(async () => {
  const name = await askText({ title: t('Tên thư mục mới'), okLabel: t('Tạo'), check: fileNameProblem });
  if (!name) return;
  await api('api/fs/mkdir', { dir: S.filesDir, name });
  await reload();
});

const renameEntry = safely(async (file, reload) => {
  const title = t('Đổi tên "{0}" thành:', file.name);
  const name = await askText({ title, value: file.name, okLabel: t('Đổi tên'), check: fileNameProblem });
  if (!name || name === file.name) return;
  await api('api/fs/rename', { path: file.path, name });
  await reload();
});

const deleteEntry = safely(async (file, reload) => {
  if (!confirm(t('Chuyển "{0}" vào Thùng rác?', file.name))) return;
  await api('api/fs/delete', { path: file.path });
  toast(t('Đã chuyển {0} vào Thùng rác', file.name));
  await reload();
});

export function openFileMenu(file, reload) {
  openActions(file.name, [
    { icon: 'edit', label: t('Đổi tên'), run: () => renameEntry(file, reload) },
    { icon: 'copy', label: t('Chép đường dẫn'), run: () => copyPath(file) },
    { icon: 'trash', label: t('Xoá'), danger: true, run: () => deleteEntry(file, reload) },
  ]);
}

export function setupFileOps(reload) {
  const upload = uploadAll(reload);
  $('f-upload').onchange = event => {
    const files = [...event.target.files];
    event.target.value = '';
    if (files.length) upload(files);
  };
  $('f-new').onclick = () => openActions(t('Thêm vào thư mục này'), [
    { icon: 'folder', label: t('Thư mục mới'), run: makeFolder(reload) },
    { icon: 'up', label: t('Tải file lên đây'), run: () => $('f-upload').click() },
  ]);
}
