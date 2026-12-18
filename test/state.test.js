import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decide } from '../lib/state.js';

const cls = (spots) => ({ id: 'a|2026-01-01T10:00:00-05:00', start: '2026-01-01T10:00:00-05:00', spots });

test('decide follows the dedupe rules', () => {
  const cases = [
    [cls(3), undefined, 'notify'],
    [cls(0), undefined, 'skip'],
    [cls(0), { status: 'notified', spots: 3 }, 'clear'],
    [cls(3), { status: 'notified', spots: 3 }, 'skip'],
    [cls(4), { status: 'notified', spots: 3 }, 'notify'],
    [cls(2), { status: 'notified', spots: 3 }, 'skip'],
    [cls(3), { status: 'registered' }, 'skip'],
    [cls(0), { status: 'registered' }, 'skip'],
  ];
  for (const [c, s, want] of cases) assert.equal(decide(c, s), want, JSON.stringify([c.spots, s]));
});
