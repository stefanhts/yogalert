import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PutCommand, GetCommand, DeleteCommand } from '@aws-sdk/lib-dynamodb';
import { decide, createStore } from '../lib/state.js';

const cls = (spots) => ({ id: 'a|2026-01-01T10:00:00-05:00', start: '2026-01-01T10:00:00-05:00', spots });

test('decide follows the dedupe rules', () => {
  const cases = [
    [cls(3), undefined, 'notify'],
    [cls(0), undefined, 'skip'],
    [cls(0), { status: 'notified', spots: 3 }, 'clear'],
    [cls(3), { status: 'notified', spots: 3 }, 'skip'],
    [cls(4), { status: 'notified', spots: 3 }, 'notify'],
    [cls(2), { status: 'notified', spots: 3 }, 'skip'],
    [cls(3), { status: 'registered' }, 'skip'],
    [cls(0), { status: 'registered' }, 'skip'],
  ];
  for (const [c, s, want] of cases) assert.equal(decide(c, s), want, JSON.stringify([c.spots, s]));
});

function fakeClient(item) {
  const sent = [];
  return { sent, send: async (cmd) => { sent.push(cmd); return { Item: item }; } };
}

test('store.get issues a GetCommand and returns the item', async () => {
  const c = fakeClient({ id: 'x', status: 'notified', spots: 2 });
  const out = await createStore(c, 'T').get('x');
  assert.ok(c.sent[0] instanceof GetCommand);
  assert.deepEqual(c.sent[0].input, { TableName: 'T', Key: { id: 'x' } });
  assert.equal(out.spots, 2);
});

test('store.markNotified writes status, spots and ttl = start + 1 day', async () => {
  const c = fakeClient();
  await createStore(c, 'T').markNotified(cls(3));
  const { Item } = c.sent[0].input;
  assert.ok(c.sent[0] instanceof PutCommand);
  assert.equal(Item.status, 'notified');
  assert.equal(Item.spots, 3);
  assert.equal(Item.ttl, Date.parse('2026-01-01T10:00:00-05:00') / 1000 + 86400);
});

test('store.markRegistered and clear', async () => {
  const c = fakeClient();
  const s = createStore(c, 'T');
  await s.markRegistered('x', 123);
  await s.clear('x');
  assert.deepEqual(c.sent[0].input.Item, { id: 'x', status: 'registered', ttl: 123 });
  assert.ok(c.sent[1] instanceof DeleteCommand);
});
