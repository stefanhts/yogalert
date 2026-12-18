import axios from 'axios';
import { createHandler } from '../index.js';
import { createFileStore } from '../lib/filestore.js';

const store = createFileStore(process.env.STATE_DIR || 'state/classes');
await createHandler({ http: axios, store, now: () => new Date(), env: process.env })();
