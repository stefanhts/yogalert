import { test } from 'node:test';
import assert from 'node:assert/strict';
import data from '../testData.js';
import { createHandler } from '../index.js';
import { createRegisterHandler } from '../register.js';

const env = { NTFY_TOPIC: 't', TABLE_NAME: 'T', REGISTER_URL: 'https://fn/', REGISTER_TOKEN: 'tok' };
const now = () => new Date('2025-03-01T00:00:00Z');

function setup({ state = {}, feed = data, postFails = false, e = env } = {}) {
  const posts = [], notified = [], cleared = [];
  const http = {
    get: async () => ({ data: feed }),
    post: async (url, body) => { if (postFails) throw new Error('ntfy down'); posts.push(body); },
  };
  const store = {
    get: async (id) => state[id],
    markNotified: async (c) => { notified.push(c.id); },
    clear: async (id) => { cleared.push(id); },
  };
  return { posts, notified, cleared, run: createHandler({ http, store, now, env: e }) };
}

const OPEN_ID = () => data.find((d) => /3 spaces/.test(d.title));
const idOf = (e) => `${e.offeringGUID}|${e.start}`;

test('pushes once for the open class and records it; Full class is not pushed', async () => {
  const s = setup();
  const r = await s.run();
  assert.equal(r.notified, 1);
  assert.equal(s.posts.length, 1);
  assert.match(s.posts[0], /3 spots/);
  assert.deepEqual(s.notified, [idOf(OPEN_ID())]);
});

test('already notified at same spot count -> no push', async () => {
  const s = setup({ state: { [idOf(OPEN_ID())]: { status: 'notified', spots: 3 } } });
  assert.equal((await s.run()).notified, 0);
});

test('registered class -> no push', async () => {
  const s = setup({ state: { [idOf(OPEN_ID())]: { status: 'registered' } } });
  assert.equal((await s.run()).notified, 0);
});

test('non-array feed rejects', async () => {
  await assert.rejects(setup({ feed: '<html>' }).run(), /feed/i);
});

test('ntfy failure rejects and does not record notified', async () => {
  const s = setup({ postFails: true });
  await assert.rejects(s.run(), /ntfy down/);
  assert.deepEqual(s.notified, []);
});

test('missing env var rejects naming the variable', async () => {
  await assert.rejects(setup({ e: { ...env, NTFY_TOPIC: undefined } }).run(), /NTFY_TOPIC/);
});

test('full class with prior notified state is cleared', async () => {
  const full = data.find((d) => /Flow and Glow/.test(d.title) && /Full/.test(d.title));
  const s = setup({ state: { [idOf(full)]: { status: 'notified', spots: 3 } } });
  await s.run();
  assert.deepEqual(s.cleared, [idOf(full)]);
});

test('register handler: wrong token -> 403, nothing written', async () => {
  const calls = [];
  const h = createRegisterHandler({ store: { markRegistered: async (...a) => calls.push(a) }, env, now });
  for (const q of [{ id: 'x', token: 'bad' }, { id: 'x' }, { token: 'tok' }, undefined]) {
    assert.equal((await h({ queryStringParameters: q })).statusCode, 403);
  }
  assert.equal(calls.length, 0);
});

test('register handler: right token -> 200 and markRegistered(id, ttl)', async () => {
  const calls = [];
  const h = createRegisterHandler({ store: { markRegistered: async (...a) => calls.push(a) }, env, now });
  const r = await h({ queryStringParameters: { id: 'x|y', token: 'tok' } });
  assert.equal(r.statusCode, 200);
  assert.deepEqual(calls, [['x|y', Math.floor(now().getTime() / 1000) + 30 * 86400]]);
});

test('register handler: ttl outlives a class further out than 30 days', async () => {
  const calls = [];
  const h = createRegisterHandler({ store: { markRegistered: async (...a) => calls.push(a) }, env, now });
  const id = 'abc|2025-04-20T10:00:00-04:00';
  await h({ queryStringParameters: { id, token: 'tok' } });
  assert.equal(calls[0][1], Date.parse('2025-04-20T10:00:00-04:00') / 1000 + 86400);
});

test('one failing push does not block later classes; error thrown at the end', async () => {
  const mk = (n, guid) => ({ title: `Flow and Glow with Bre<br> <em>${n} spaces</em>`, start: `2025-04-0${n}T10:00:00-04:00`, offeringGUID: guid, popupHTML: '' });
  const feed = [mk(1, 'aaa'), mk(2, 'bbb')];
  const notified = [];
  const run = createHandler({
    http: { get: async () => ({ data: feed }), post: async (u, body) => { if (/1 spot\n/.test(body)) throw new Error('bad one'); } },
    store: { get: async () => undefined, markNotified: async (c) => notified.push(c.id), clear: async () => {} },
    now, env,
  });
  await assert.rejects(run(), /bad one/);
  assert.deepEqual(notified, ['bbb|2025-04-02T10:00:00-04:00']);
});
