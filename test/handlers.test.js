import { test } from 'node:test';
import assert from 'node:assert/strict';
import data from '../testData.js';
import { createHandler } from '../index.js';
import { registerClass } from '../register.js';

const env = { NTFY_TOPIC: 't', GITHUB_REPOSITORY: 'me/yogalert', REGISTER_TOKEN: 'tok' };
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

test('registerClass marks registered with ttl 30 days out', async () => {
  const calls = [];
  await registerClass({ markRegistered: async (...a) => calls.push(a) }, 'x|y', now);
  assert.deepEqual(calls, [['x|y', Math.floor(now().getTime() / 1000) + 30 * 86400]]);
});

test('registerClass ttl outlives a class further out than 30 days', async () => {
  const calls = [];
  const id = 'abc|2025-04-20T10:00:00-04:00';
  await registerClass({ markRegistered: async (...a) => calls.push(a) }, id, now);
  assert.equal(calls[0][1], Date.parse('2025-04-20T10:00:00-04:00') / 1000 + 86400);
});

test('registerClass rejects an empty id', async () => {
  await assert.rejects(registerClass({ markRegistered: async () => {} }, '', now), /id/i);
});

test('push includes the register action when token and repo are set', async () => {
  const bodies = [];
  const run = createHandler({
    http: { get: async () => ({ data }), post: async (u, b, c) => bodies.push(c.headers.Actions) },
    store: { get: async () => undefined, markNotified: async () => {}, clear: async () => {} }, now, env,
  });
  await run();
  assert.match(bodies[0], /repos\/me\/yogalert\/actions\/workflows\/register\.yml\/dispatches/);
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
