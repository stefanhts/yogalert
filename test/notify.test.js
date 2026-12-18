import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sendPush } from '../lib/notify.js';

const cls = (spots) => ({
  id: 'abc|2026-03-22T10:00:00-04:00', title: 'Flow and Glow with Bre',
  start: '2026-03-22T10:00:00-04:00', spots, bookUrl: 'https://app.rockgympro.com/b/widget/?a=offering&x=1',
});
const base = { topic: 'secret-topic', register: { repo: 'me/yogalert', ref: 'main', token: 'tok' } };

function fakeHttp() {
  const calls = [];
  return { calls, post: async (url, body, config) => { calls.push({ url, body, config }); } };
}

test('posts to ntfy topic with class text and singular/plural spots', async () => {
  const http = fakeHttp();
  await sendPush({ ...base, http, cls: cls(1) });
  await sendPush({ ...base, http, cls: cls(3) });
  assert.equal(http.calls[0].url, 'https://ntfy.sh/secret-topic');
  assert.match(http.calls[0].body, /^Flow and Glow with Bre: 1 spot\n/);
  assert.match(http.calls[0].body, /Sun, Mar 22, 10:00 AM/);
  assert.match(http.calls[1].body, /: 3 spots\n/);
});

test('has Book and "I\'m registered" actions that dispatch the register workflow', async () => {
  const http = fakeHttp();
  await sendPush({ ...base, http, cls: cls(2) });
  const h = http.calls[0].config.headers;
  assert.equal(h.Click, cls(2).bookUrl);
  assert.match(h.Actions, /view, Book, https:\/\/app\.rockgympro\.com/);
  const a = h.Actions;
  assert.ok(a.includes("http, I'm registered, https://api.github.com/repos/me/yogalert/actions/workflows/register.yml/dispatches"));
  assert.ok(a.includes('method=POST'));
  assert.ok(a.includes('headers.Authorization=Bearer tok'));
  assert.ok(a.includes(`body='{"ref":"main","inputs":{"id":"abc|2026-03-22T10:00:00-04:00"}}'`));
  assert.ok(a.includes('clear=true'));
  assert.equal(h.Title, undefined);
});

test('propagates ntfy failure', async () => {
  const http = { post: async () => { throw new Error('boom'); } };
  await assert.rejects(sendPush({ ...base, http, cls: cls(1) }), /boom/);
});

test('no bookUrl -> no Click header and no Book action, push still sent', async () => {
  const http = fakeHttp();
  await sendPush({ ...base, http, cls: { ...cls(2), bookUrl: '' } });
  const h = http.calls[0].config.headers;
  assert.equal(h.Click, undefined);
  assert.ok(!h.Actions.includes('Book'));
  assert.match(h.Actions, /^http, I'm registered/);
});

test('no register config -> only the Book action', async () => {
  const http = fakeHttp();
  await sendPush({ http, topic: 't', cls: cls(1), register: null });
  assert.equal(http.calls[0].config.headers.Actions, `view, Book, ${cls(1).bookUrl}`);
});
