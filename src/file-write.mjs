import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fail } from './errors.mjs';

export const MAX_EDIT_BYTES = 256 * 1024;
const CHANGED_ELSEWHERE = 'File đã bị thay đổi ở nơi khác sau khi bạn mở';

export async function readCapped(stream, limit = MAX_EDIT_BYTES) {
  const chunks = [];
  let size = 0;
  for await (const chunk of stream) {
    size += chunk.length;
    if (size > limit) throw fail(413, 'File quá lớn để sửa trong app (tối đa 256KB)');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

export async function replaceFile(file, data, expectedMtime) {
  const stat = await fs.stat(file);
  if (expectedMtime !== null && stat.mtimeMs !== expectedMtime) throw fail(409, CHANGED_ELSEWHERE);
  const suffix = crypto.randomBytes(4).toString('hex');
  const temp = path.join(path.dirname(file), `.${path.basename(file)}.termi-${suffix}`);
  try {
    await fs.writeFile(temp, data, { mode: stat.mode, flag: 'wx' });
    await fs.rename(temp, file);
  } catch (error) {
    await fs.rm(temp, { force: true });
    throw error;
  }
  return (await fs.stat(file)).mtimeMs;
}
