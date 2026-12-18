import { test } from 'node:test';
import assert from 'node:assert/strict';
import data from '../testData.js';
import { buildFeedUrl, parseClasses } from '../lib/classes.js';

const BEFORE = new Date('2025-03-01T00:00:00Z');

test('buildFeedUrl uses now and now+60 days as epoch seconds', () => {
  const url = buildFeedUrl(new Date('2026-12-18T00:00:00Z'));
  assert.match(url, /^https:\/\/app\.rockgympro\.com\/b\/widget\/\?/);
  assert.match(url, /widget_guid=d2e233ef271944e98b16c6514f333784/);
  assert.match(url, /start=1797552000/);
  assert.match(url, /end=1802736000/);
});

test('parseClasses returns only Flow and Glow classes, with spot counts', () => {
  const out = parseClasses(data, BEFORE);
  assert.deepEqual(out.map((c) => c.spots).sort(), [0, 3]);
  assert.ok(out.every((c) => c.title === 'Flow and Glow with Bre'));
});

test('parseClasses builds id and absolute bookUrl', () => {
  const [c] = parseClasses(data, BEFORE).filter((c) => c.spots === 3);
  assert.match(c.id, /^[0-9a-f]{32}\|\d{4}-\d\d-\d\dT/);
  assert.match(c.bookUrl, /^https:\/\/app\.rockgympro\.com\/b\/widget\/\?a=offering&offering_guid=/);
  assert.ok(!c.bookUrl.includes('&amp;'));
});

test('parseClasses matches Glo/Bri spelling variants case-insensitively', () => {
  const ev = [{ title: "FLOW AND GLO with Bri<br> <em>2 spaces</em>", start: '2026-01-01T10:00:00-05:00', offeringGUID: 'x', popupHTML: '' }];
  const out = parseClasses(ev, new Date('2025-12-31'));
  assert.equal(out.length, 1);
  assert.equal(out[0].spots, 2);
});

test('parseClasses drops classes already started', () => {
  assert.deepEqual(parseClasses(data, new Date('2030-01-01')), []);
});
