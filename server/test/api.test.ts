import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import sharp from 'sharp';
import { createApp } from '../src/app.js';
import { createStorage } from '../src/storage/index.js';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pf-api-'));
const root = path.join(tmp, 'a', 'root');
fs.mkdirSync(root, { recursive: true });
process.env.STORAGE_DRIVER = 'fs';
process.env.STORAGE_FS_ROOT = root;

let server: Server;
let base = '';
let touched: string[] = [];

before(async () => {
  // 记录存储调用，用来确认非法请求不会触达存储层
  const storage = createStorage() as unknown as Record<string, (...a: unknown[]) => unknown>;
  for (const name of ['list', 'get', 'put', 'delete', 'usedBytes']) {
    const original = storage[name].bind(storage);
    storage[name] = (...args: unknown[]) => {
      touched.push(name);
      return original(...args);
    };
  }
  server = createApp().listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
});

after(() => {
  server.close();
  fs.rmSync(tmp, { recursive: true, force: true });
});

const md5 = (b: Buffer) => crypto.createHash('md5').update(b).digest('hex');

const image = (r: number) =>
  sharp({ create: { width: 40, height: 30, channels: 3, background: { r, g: 90, b: 40 } } })
    .png()
    .toBuffer();

const getJson = async (url: string) => {
  const res = await fetch(base + url);
  return { status: res.status, body: (await res.json()) as any };
};

const postJson = async (url: string, data: unknown) => {
  const res = await fetch(base + url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return { status: res.status, body: (await res.json()) as any };
};

const postChunk = async (hash: string, index: string, buf: Buffer) => {
  const form = new FormData();
  form.append('hash', hash);
  form.append('index', index);
  form.append('chunk', new Blob([new Uint8Array(buf)]));
  const res = await fetch(`${base}/upload/chunk`, { method: 'POST', body: form });
  return { status: res.status, body: (await res.json()) as any };
};

const merge = (hash: string, filename: string, buf: Buffer) =>
  postJson('/upload/merge', {
    hash, filename, totalChunks: 1, fileSize: buf.length, mimeType: 'image/png',
  });

const upload = async (buf: Buffer, filename: string) => {
  const hash = md5(buf);
  assert.equal((await postChunk(hash, '0', buf)).status, 200);
  const res = await merge(hash, filename, buf);
  assert.equal(res.status, 200, res.body.message);
  return { hash, data: res.body.data };
};

test('normal flow works for all formats with a non-ASCII filename', async () => {
  const { hash, data } = await upload(await image(10), '示例 图片.png');
  assert.equal(data.filename, '示例 图片.png');
  assert.equal((await getJson(`/upload/status?hash=${hash}&totalChunks=1`)).body.data.isComplete, true);
  for (const format of ['jpeg', 'png', 'webp', 'avif']) {
    const res = await postJson('/compress', { fileId: hash, level: 'light', format });
    assert.equal(res.status, 200, res.body.message);
    const { compressedFileId, previewUrl, downloadUrl } = res.body.data;
    assert.equal(previewUrl, `/api/preview/${compressedFileId}`);
    assert.equal(downloadUrl, `/api/download/${compressedFileId}`);
    for (const route of ['preview', 'download']) {
      const file = await fetch(`${base}/${route}/${compressedFileId}`);
      assert.equal(file.status, 200);
      assert.ok((await file.arrayBuffer()).byteLength > 0);
      // 只认完整编号
      assert.equal((await fetch(`${base}/${route}/${compressedFileId.slice(0, -3)}`)).status, 404);
    }
  }
  assert.equal((await fetch(`${base}/preview/${hash}?type=original`)).status, 200);
  assert.equal((await getJson(`/preview/${'0'.repeat(32)}_light_1`)).status, 404);
  assert.equal((await postJson('/compress', { fileId: '0'.repeat(32), level: 'light', format: 'png' })).status, 404);
});

test('malformed identifiers and parameters are rejected before storage access', async () => {
  const { hash } = await upload(await image(20), 'b.png');
  const buf = Buffer.from('x');
  const status = (h: string, n = '1') => () => getJson(`/upload/status?hash=${h}&totalChunks=${n}`);
  const compress = (patch: object) => () =>
    postJson('/compress', { fileId: hash, level: 'light', format: 'png', ...patch });
  const mergeWith = (patch: object) => () =>
    postJson('/upload/merge', {
      hash, filename: 'b.png', totalChunks: 1, fileSize: 1, mimeType: 'image/png', ...patch,
    });
  const cases: Record<string, () => Promise<{ status: number }>> = {
    'status short hash': status(hash.slice(0, 8)),
    'status uppercase hash': status(hash.toUpperCase()),
    'status array hash': () => getJson(`/upload/status?hash=${hash}&hash=${hash}&totalChunks=1`),
    'status huge totalChunks': status(hash, '200000'),
    'status trailing text': status(hash, '1abc'),
    'chunk relative hash': () => postChunk('../x', '0', buf),
    'chunk trailing text index': () => postChunk(hash, '1abc', buf),
    'chunk large index': () => postChunk(hash, '1024', buf),
    'merge array hash': mergeWith({ hash: [hash] }),
    'merge array filename': mergeWith({ filename: ['b.png'] }),
    'merge text fileSize': mergeWith({ fileSize: 'abc' }),
    'merge huge totalChunks': mergeWith({ totalChunks: 1025 }),
    'compress array fileId': compress({ fileId: [hash] }),
    'compress short fileId': compress({ fileId: hash.slice(0, 8) }),
    'compress inherited level': compress({ level: 'constructor' }),
    'compress array level': compress({ level: ['light'] }),
    'compress unknown format': compress({ format: 'gif' }),
    'preview short id': () => getJson(`/preview/${hash.slice(0, 8)}`),
    'preview bare hash': () => getJson(`/preview/${hash}`),
    'preview encoded slash': () => getJson('/preview/..%2Fx'),
    'preview encoded backslash': () => getJson('/preview/..%5Cx'),
    'download partial id': () => getJson(`/download/${hash}_light`),
    'download original short id': () => getJson(`/download/${hash.slice(0, 8)}?type=original`),
  };
  const wrong: string[] = [];
  for (const [name, run] of Object.entries(cases)) {
    touched = [];
    const res = await run();
    if (res.status !== 400 || touched.length) wrong.push(`${name}: ${res.status} [${touched}]`);
  }
  assert.deepEqual(wrong, []);
});

test('separators and control characters in filenames stay inside uploads/', async () => {
  let r = 30;
  for (const filename of ['x/y.png', 'x\\y.png', 'x\u0001\n.png', 'x/../../z.png', '..']) {
    const { hash, data } = await upload(await image(r++), filename);
    assert.equal(data.filename, filename);
    const own = fs.readdirSync(path.join(root, 'uploads')).filter((n) => n.startsWith(`${hash}_`));
    assert.equal(own.length, 1, JSON.stringify(filename));
    assert.ok(fs.statSync(path.join(root, 'uploads', own[0])).isFile());
    assert.doesNotMatch(own[0], /[\\\p{Cc}]/u);
  }
});

test('an expired original is not treated as uploaded and can be re-uploaded', async () => {
  const buf = await image(60);
  const { hash } = await upload(buf, 'c.png');
  const file = path.join(root, 'uploads', `${hash}_c.png`);
  const old = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
  fs.utimesSync(file, old, old);
  const status = await getJson(`/upload/status?hash=${hash}&totalChunks=1`);
  assert.deepEqual(status.body.data, { uploadedChunks: [], isComplete: false });
  await upload(buf, 'c.png');
  assert.equal((await postJson('/compress', { fileId: hash, level: 'light', format: 'png' })).status, 200);
});

test('content that does not match its hash is not stored', async () => {
  const buf = await image(70);
  const hash = md5(await image(71));
  await postChunk(hash, '0', buf);
  assert.equal((await merge(hash, 'd.png', buf)).status, 400);
  assert.equal(fs.readdirSync(path.join(root, 'uploads')).some((n) => n.startsWith(hash)), false);
  const status = await getJson(`/upload/status?hash=${hash}&totalChunks=1`);
  assert.deepEqual(status.body.data.uploadedChunks, []);
});

const storedChunks = async (hash: string) =>
  (await getJson(`/upload/status?hash=${hash}&totalChunks=1`)).body.data.uploadedChunks;

test('a chunk of the wrong length is discarded so that re-uploading recovers', async () => {
  const buf = await image(80);
  const hash = md5(buf);
  await postChunk(hash, '0', buf.subarray(0, buf.length - 1));
  assert.equal((await merge(hash, 'e.png', buf)).status, 400);
  assert.deepEqual(await storedChunks(hash), []);
  await upload(buf, 'e.png');
});

test('a chunk beyond totalChunks does not block merging', async () => {
  const buf = await image(81);
  const hash = md5(buf);
  await postChunk(hash, '0', buf);
  await postChunk(hash, '5', Buffer.from('x'));
  const res = await merge(hash, 'f.png', buf);
  assert.equal(res.status, 200, res.body.message);
});

test('a wrong fileSize with matching content keeps the chunks', async () => {
  const buf = await image(82);
  const hash = md5(buf);
  await postChunk(hash, '0', buf);
  const res = await postJson('/upload/merge', {
    hash, filename: 'g.png', totalChunks: 1, fileSize: buf.length + 1, mimeType: 'image/png',
  });
  assert.equal(res.status, 500);
  assert.match(res.body.message, /File size mismatch/);
  assert.deepEqual(await storedChunks(hash), [0]);
});
