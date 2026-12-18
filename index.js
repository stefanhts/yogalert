import axios from 'axios';
import { buildFeedUrl, parseClasses } from './lib/classes.js';
import { decide } from './lib/state.js';
import { sendPush } from './lib/notify.js';
import { realStore } from './lib/aws.js';

const REQUIRED = ['NTFY_TOPIC', 'TABLE_NAME', 'REGISTER_URL', 'REGISTER_TOKEN'];

export function createHandler({ http, store, now, env }) {
  return async () => {
    for (const k of REQUIRED) if (!env[k]) throw new Error(`Missing env var ${k}`);

    const { data } = await http.get(buildFeedUrl(now()));
    if (!Array.isArray(data)) throw new Error('Unexpected feed response (not an array)');

    let notified = 0;
    const errors = [];
    for (const cls of parseClasses(data, now())) {
      const action = decide(cls, await store.get(cls.id));
      if (action === 'clear') await store.clear(cls.id);
      if (action !== 'notify') continue;
      // Push first: if it fails, no state is written and the next run retries.
      try {
        await sendPush({
          http, topic: env.NTFY_TOPIC, cls,
          registerUrl: env.REGISTER_URL, token: env.REGISTER_TOKEN,
        });
        await store.markNotified(cls);
        notified++;
      } catch (err) {
        errors.push(err);
      }
    }
    if (errors.length) throw new Error(`${errors.length} notification(s) failed: ${errors.map((e) => e.message).join('; ')}`);
    console.log(`Checked feed, sent ${notified} notification(s)`);
    return { notified };
  };
}

export const handler = (event) =>
  createHandler({ http: axios, store: realStore(process.env.TABLE_NAME), now: () => new Date(), env: process.env })(event);
