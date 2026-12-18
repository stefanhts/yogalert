import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createFileStore } from '../lib/filestore.js';

const tmp = () => path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ya-')), 'state');
const cls = { id: 'a|2030-01-01T10:00:00-05:00', start: '2030-01-01T10:00:00-05:00', spots: 3 };

test('missing file reads as empty', async () => {
  assert.equal(await createFileStore(tmp()).get('x'), undefined);
});

test('markNotified persists across store instances', async () => {
  const p = tmp();
  await createFileStore(p).markNotified(cls);
  const item = await createFileStore(p).get(cls.id);
  assert.equal(item.status, 'notified');
  assert.equal(item.spots, 3);
});

test('markRegistered and clear', async () => {
  const p = tmp();
  const s = createFileStore(p);
  await s.markRegistered('x', 4102444800);
  assert.equal((await s.get('x')).status, 'registered');
  await s.clear('x');
  assert.equal(await s.get('x'), undefined);
});

test('expired entries are pruned on write', async () => {
  const p = tmp();
  const s = createFileStore(p, () => 2000);
  await s.markRegistered('old', 1000);
  await s.markRegistered('new', 3000);
  assert.deepEqual(fs.readdirSync(p).length, 1);
  assert.equal(await s.get('old'), undefined);
  assert.equal((await s.get('new')).status, 'registered');
});

test('each class is its own file, so writes to different classes touch different files', async () => {
  const p = tmp();
  const s = createFileStore(p);
  await s.markRegistered('a|1', 4102444800);
  const before = fs.readdirSync(p);
  await s.markRegistered('b|2', 4102444800);
  const after = fs.readdirSync(p);
  assert.equal(after.length, before.length + 1);
  assert.ok(before.every((f) => after.includes(f)));
});

test('ids with | : and / are safe as filenames', async () => {
  const s = createFileStore(tmp());
  const id = 'x/../y|2030-01-01T10:00:00-05:00';
  await s.markRegistered(id, 4102444800);
  assert.equal((await s.get(id)).id, id);
});

test('put stores a raw item as-is (used for migration)', async () => {
  const s = createFileStore(tmp());
  await s.put({ id: 'm|1', status: 'notified', spots: 4, ttl: 4102444800 });
  assert.deepEqual(await s.get('m|1'), { id: 'm|1', status: 'notified', spots: 4, ttl: 4102444800 });
});
