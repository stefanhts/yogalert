import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

// Directory store: one JSON file per class id, so concurrent writers touching
// different classes never edit the same file (git rebases them cleanly).
// Same interface as lib/state.js's decide() expects: get / markNotified / markRegistered / clear.
export function createFileStore(dir, nowSec = () => Math.floor(Date.now() / 1000)) {
  const fileFor = (id) => path.join(dir, `${createHash('sha1').update(id).digest('hex')}.json`);
  const read = (file) => {
    try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return undefined; }
  };
  const prune = () => {
    for (const f of fs.existsSync(dir) ? fs.readdirSync(dir) : []) {
      const item = read(path.join(dir, f));
      if (item?.ttl && item.ttl < nowSec()) fs.rmSync(path.join(dir, f));
    }
  };
  const put = (item) => {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(fileFor(item.id), JSON.stringify(item, null, 2) + '\n');
    prune();
  };
  return {
    async get(id) { return read(fileFor(id)); },
    async put(item) { put(item); },
    async markNotified(cls) {
      const ttl = Math.floor(Date.parse(cls.start) / 1000) + 86400;
      put({ id: cls.id, status: 'notified', spots: cls.spots, ttl });
    },
    async markRegistered(id, ttl) { put({ id, status: 'registered', ttl }); },
    async clear(id) { fs.rmSync(fileFor(id), { force: true }); },
  };
}
