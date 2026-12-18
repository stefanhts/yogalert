// One-time: convert state/state.json (old single-file format) into state/classes/*.json
import fs from 'node:fs';
import { createFileStore } from '../lib/filestore.js';

const old = 'state/state.json';
if (fs.existsSync(old)) {
  const store = createFileStore('state/classes');
  for (const item of Object.values(JSON.parse(fs.readFileSync(old, 'utf8')))) await store.put(item);
  fs.rmSync(old);
  console.log('Migrated state.json to per-class files');
}
