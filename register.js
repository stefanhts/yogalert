import { timingSafeEqual } from 'node:crypto';
import { realStore } from './lib/aws.js';

function tokenOk(given, expected) {
  if (!given || !expected) return false;
  const a = Buffer.from(given), b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function createRegisterHandler({ store, env, now }) {
  return async (event) => {
    const { id, token } = event?.queryStringParameters ?? {};
    if (!id || !tokenOk(token, env.REGISTER_TOKEN)) return { statusCode: 403, body: 'forbidden' };
    const fallback = Math.floor(now().getTime() / 1000) + 30 * 86400;
    const startMs = Date.parse(id.split('|')[1] ?? '');
    const ttl = Number.isNaN(startMs) ? fallback : Math.max(fallback, Math.floor(startMs / 1000) + 86400);
    await store.markRegistered(id, ttl);
    return { statusCode: 200, body: 'registered' };
  };
}

export const handler = (event) =>
  createRegisterHandler({ store: realStore(process.env.TABLE_NAME), env: process.env, now: () => new Date() })(event);
