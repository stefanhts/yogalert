import { registerClass } from '../register.js';
import { createFileStore } from '../lib/filestore.js';

const store = createFileStore(process.env.STATE_DIR || 'state/classes');
await registerClass(store, process.argv[2]);
console.log(`Registered ${process.argv[2]}`);
