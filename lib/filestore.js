import fs from 'node:fs';
import path from 'node:path';

// JSON-file store with the same interface as lib/state.js's createStore.
export function createFileStore(file, nowSec = () => Math.floor(Date.now() / 1000)) {
  const read = () => {
    try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return {}; }
  };
  const write = (data) => {
    for (const [id, item] of Object.entries(data)) if (item.ttl && item.ttl < nowSec()) delete data[id];
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
  };
  return {
    async get(id) { return read()[id]; },
    async markNotified(cls) {
      const ttl = Math.floor(Date.parse(cls.start) / 1000) + 86400;
      write({ ...read(), [cls.id]: { id: cls.id, status: 'notified', spots: cls.spots, ttl } });
    },
    async markRegistered(id, ttl) { write({ ...read(), [id]: { id, status: 'registered', ttl } }); },
    async clear(id) { const d = read(); delete d[id]; write(d); },
  };
}
