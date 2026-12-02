import fs from 'node:fs/promises';
import path from 'node:path';
import { fail } from '../errors.mjs';
import { streamingBody } from '../http/router.mjs';
import { MAX_EDIT_BYTES, readCapped, replaceFile } from '../file-write.mjs';
import { validFileName } from '../validate.mjs';
import { saveUpload } from './files.mjs';

const BAD_NAME = 'Tên file không hợp lệ';
const NAME_TAKEN = 'Đã có file hoặc thư mục cùng tên';

function needName(name) {
  if (!validFileName(name)) throw fail(400, BAD_NAME);
  return name;
}

function decoded(header) {
  try {
    return decodeURIComponent(header || '');
  } catch {
    throw fail(400, BAD_NAME);
  }
}

const exists = file => fs.lstat(file).then(() => true, () => false);

async function existingEntry(paths, candidate) {
  if (typeof candidate !== 'string' || !candidate) throw fail(400, BAD_NAME);
  const parent = await paths.need(path.dirname(candidate));
  const full = path.join(parent, needName(path.basename(candidate)));
  if (!(await exists(full))) throw fail(404, 'Không tìm thấy file');
  if (paths.roots.includes(full)) throw fail(400, 'Không thao tác được trên thư mục gốc');
  return { parent, full };
}

async function freePath(dir, name) {
  const target = path.join(dir, needName(name));
  if (await exists(target)) throw fail(409, NAME_TAKEN);
  return target;
}

export function fileOpRoutes({ paths, trash }) {
  return {
    async 'POST /api/fs/mkdir'(_, body) {
      const target = await freePath(await paths.need(body.dir), body.name);
      await fs.mkdir(target);
      return { path: target };
    },

    async 'POST /api/fs/rename'(_, body) {
      const { parent, full } = await existingEntry(paths, body.path);
      const target = await freePath(parent, body.name);
      await fs.rename(full, target);
      return { path: target };
    },

    async 'POST /api/fs/delete'(_, body) {
      const { full } = await existingEntry(paths, body.path);
      await trash(full);
      return { ok: true };
    },

    'POST /api/fs/upload': streamingBody(async (_, __, req) => {
      const dir = await paths.need(decoded(req.headers['x-dir']));
      const target = await freePath(dir, decoded(req.headers['x-filename']));
      await saveUpload(req, target);
      return { path: target };
    }),

    'POST /api/fs/write': streamingBody(async (_, __, req) => {
      const file = await paths.need(decoded(req.headers['x-path']), 'file');
      const expected = req.headers['x-mtime'] === 'any' ? null : Number(req.headers['x-mtime']);
      if (Number.isNaN(expected)) throw fail(400, 'Thiếu thời điểm mở file');
      const data = await readCapped(req, MAX_EDIT_BYTES);
      return { path: file, mtime: await replaceFile(file, data, expected) };
    }),
  };
}
