import { createHash } from 'node:crypto';
import type { StorageAdapter, StorageObject } from '../storage/index.js';
import { STORAGE_KEYS } from '../storage/index.js';
import { isExpired } from '../utils/ttl.js';

export interface ChunkServiceContext {
  storage: StorageAdapter;
}

export class HashMismatchError extends Error {
  constructor() {
    super('File content does not match hash. Please re-upload.');
  }
}

export async function getUploadedChunks(
  ctx: ChunkServiceContext,
  hash: string
): Promise<number[]> {
  const objs = await ctx.storage.list(STORAGE_KEYS.chunkPrefix(hash));
  // blob 键带过期时间，同一片重传会多出一条，所以过滤过期并去重
  const indexes = new Set<number>();
  const now = Date.now();
  for (const obj of objs) {
    const tail = obj.key.slice(STORAGE_KEYS.chunkPrefix(hash).length);
    const idx = parseInt(tail, 10);
    if (!isNaN(idx) && !isExpired(obj, now)) indexes.add(idx);
  }
  return [...indexes].sort((a, b) => a - b);
}

export async function findExistingOriginal(
  ctx: ChunkServiceContext,
  hash: string
): Promise<StorageObject | null> {
  const matches = await ctx.storage.list(STORAGE_KEYS.originalPrefix(hash));
  if (matches.length === 0) return null;
  // 取最新的一个
  matches.sort((a, b) => b.uploadedAt - a.uploadedAt);
  return matches[0];
}

export async function putChunk(
  ctx: ChunkServiceContext,
  hash: string,
  index: number,
  buf: Buffer
): Promise<void> {
  await ctx.storage.put(STORAGE_KEYS.chunk(hash, index), buf, {
    contentType: 'application/octet-stream',
  });
}

export async function mergeChunks(
  ctx: ChunkServiceContext,
  hash: string,
  filename: string,
  totalChunks: number,
  expectedSize: number,
  mimeType: string
): Promise<{ key: string; meta: StorageObject; buffer: Buffer }> {
  if (expectedSize > ctx.storage.maxFileSize) {
    throw new Error(
      `File too large: ${expectedSize} > ${ctx.storage.maxFileSize}`
    );
  }

  // 越界序号的分片不参与本次合并
  const existing = (await getUploadedChunks(ctx, hash)).filter((i) => i < totalChunks);
  if (existing.length !== totalChunks) {
    throw new Error(
      `Chunks incomplete: expected ${totalChunks}, got ${existing.length}`
    );
  }

  // 顺序读取并 concat
  const buffers: Buffer[] = [];
  for (let i = 0; i < totalChunks; i++) {
    const buf = await ctx.storage.get(STORAGE_KEYS.chunk(hash, i));
    buffers.push(buf);
  }
  const merged = Buffer.concat(buffers);

  // 先核对内容：坏分片在这里删掉才能重传；只有 fileSize 报错时保留分片
  if (createHash('md5').update(merged).digest('hex') !== hash) {
    await deleteChunks(ctx, hash);
    throw new HashMismatchError();
  }

  if (merged.length !== expectedSize) {
    throw new Error(
      `File size mismatch: expected ${expectedSize}, got ${merged.length}`
    );
  }

  const key = STORAGE_KEYS.original(hash, filename);
  const meta = await ctx.storage.put(key, merged, {
    contentType: mimeType,
    filename,
  });

  // 异步清理分片，不阻塞响应
  void deleteChunks(ctx, hash).catch((err) =>
    console.warn(`[chunkService] cleanup chunks failed for ${hash}:`, err)
  );

  return { key, meta, buffer: merged };
}

export async function deleteChunks(
  ctx: ChunkServiceContext,
  hash: string
): Promise<void> {
  const objs = await ctx.storage.list(STORAGE_KEYS.chunkPrefix(hash));
  for (const obj of objs) {
    await ctx.storage.delete(obj.key);
  }
}
