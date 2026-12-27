import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getCampaignSchedule, toLocalDateTime } from '../admin/campaign-schedule.mjs';

const now = new Date('2026-09-17T12:00');
const schedule = (start, end, active = true) => getCampaignSchedule({ start, end, active }, now);

test('rejects missing, invalid, reversed and equal dates', () => {
  assert.ok(schedule('', '').errors.start);
  assert.ok(schedule('invalid', '2026-09-18T12:00').errors.start);
  assert.ok(schedule('2026-09-18T12:00', '2026-09-17T12:00').errors.end);
  assert.ok(schedule('2026-09-17T12:00', '2026-09-17T12:00').errors.end);
});
test('explains past, future, live and disabled campaigns without rejecting valid schedules', () => {
  for (const [start, end, active, state] of [
    ['2025-09-16T12:00', '2025-09-18T12:00', true, 'ended'],
    ['2027-09-16T12:00', '2027-09-18T12:00', true, 'scheduled'],
    ['2026-09-16T12:00', '2026-09-18T12:00', true, 'live'],
    ['2026-09-16T12:00', '2026-09-18T12:00', false, 'disabled'],
  ]) {
    const result = schedule(start, end, active);
    assert.equal(result.state, state);
    assert.deepEqual(result.errors, {});
  }
});
test('start and end boundaries match storefront visibility', () => {
  assert.equal(schedule('2026-09-17T12:00', '2026-09-18T12:00').state, 'live');
  assert.equal(schedule('2026-09-16T12:00', '2026-09-17T12:00').state, 'live');
});
test('saved timestamps round-trip in local time without a UTC shift', () => {
  const previous = process.env.TZ;
  try {
    for (const timezone of ['Asia/Bishkek', 'America/New_York', 'UTC']) {
      process.env.TZ = timezone;
      const original = new Date('2026-09-17T18:30');
      const input = toLocalDateTime({ toDate: () => original });
      assert.equal(input, '2026-09-17T18:30');
      assert.equal(new Date(input).getTime(), original.getTime());
    }
  } finally {
    if (previous === undefined) delete process.env.TZ;
    else process.env.TZ = previous;
  }
  assert.equal(toLocalDateTime(null), '');
  assert.equal(toLocalDateTime(undefined), '');
});
