import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import { FsStorage } from '../src/storage/fsStorage.js';
import { BlobStorage } from '../src/storage/blobStorage.js';
import { getUploadedChunks } from '../src/services/chunkService.js';
import type { StorageAdapter } from '../src/storage/index.js';

test('fs storage only reaches its three data directories', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pf-fs-'));
  const root = path.join(tmp, 'root');
  fs.mkdirSync(root);
  fs.writeFileSync(path.join(root, 'other.txt'), 'keep');
  fs.writeFileSync(path.join(tmp, 'outside.txt'), 'keep');
  const storage = new FsStorage({ rootDir: root });
  try {
    for (const key of ['../outside.txt', 'uploads/../../outside.txt', 'uploads/../other.txt', 'other.txt', 'uploads', '']) {
      await assert.rejects(storage.get(key), /Invalid storage key/, key);
      await assert.rejects(storage.put(key, Buffer.from('no')), /Invalid storage key/, key);
      await assert.rejects(storage.delete(key), /Invalid storage key/, key);
      await assert.rejects(storage.head(key), /Invalid storage key/, key);
    }
    await assert.rejects(storage.list('uploads/../../'), /Invalid storage key/);
    await assert.rejects(storage.list('other'), /Invalid storage key/);
    assert.equal(fs.readFileSync(path.join(root, 'other.txt'), 'utf8'), 'keep');
    assert.equal(fs.readFileSync(path.join(tmp, 'outside.txt'), 'utf8'), 'keep');
    await storage.put('chunks/abc/0', Buffer.from('1'));
    assert.deepEqual((await storage.list('chunks/abc/')).map((o) => o.key), ['chunks/abc/0']);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('expired and repeated chunks are not counted twice', async () => {
  const now = Date.now();
  const chunk = (i: number, expiresAt: number) => ({ key: `chunks/h/${i}`, size: 1, uploadedAt: now, expiresAt });
  const storage = {
    list: async () => [chunk(0, now - 1000), chunk(0, now + 60000), chunk(1, now + 60000), chunk(1, now + 90000), chunk(2, now - 1000)],
  } as unknown as StorageAdapter;
  assert.deepEqual(await getUploadedChunks({ storage }, 'h'), [0, 1]);
});

test('blob writes carry an automatic expiry and head returns the newest version', async () => {
  const seen: http.IncomingHttpHeaders[] = [];
  const blob = (exp: number, uploadedAt: string) => ({
    pathname: `uploads/h_a.png__exp${exp}`, url: `http://x.invalid/${exp}`, downloadUrl: '', size: 1, uploadedAt,
  });
  const server = http.createServer((req, res) => {
    req.resume();
    req.on('end', () => {
      res.setHeader('Content-Type', 'application/json');
      if (req.method === 'PUT') {
        seen.push(req.headers);
        res.end(JSON.stringify({ url: 'http://x.invalid/a', downloadUrl: '', pathname: 'a', contentType: 'image/png', contentDisposition: '' }));
      } else {
        res.end(JSON.stringify({ blobs: [blob(1, '2026-01-01T00:00:00Z'), blob(2, '2026-01-02T00:00:00Z')], hasMore: false }));
      }
    });
  }).listen(0);
  await new Promise((r) => server.once('listening', r));
  process.env.VERCEL_BLOB_API_URL = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const token = 'vercel_blob_rw_teststore_secret';
  try {
    for (const [ttlMs, days] of [[5 * 60 * 1000, '1'], [24 * 60 * 60 * 1000, '1'], [25 * 60 * 60 * 1000, '2'], [1000 * 24 * 60 * 60 * 1000, '730']] as const) {
      const before = Date.now();
      const stored = await new BlobStorage({ ttlMs, token }).put('uploads/h_a.png', Buffer.from('1'));
      assert.equal(seen.at(-1)?.['x-ttl-days'], days);
      assert.ok(stored.expiresAt >= before + ttlMs && stored.expiresAt <= Date.now() + ttlMs);
    }
    assert.equal((await new BlobStorage({ token }).head('uploads/h_a.png'))?.expiresAt, 2);
  } finally {
    server.close();
  }
});
