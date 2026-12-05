// Pin a non-UTC zone so the tests tell UTC from local time on any machine, including UTC build servers
process.env.TZ = 'Europe/Warsaw';

import { formatUtcDateTime, formatUtcTime, formatUtcTimeAndDay, toPlotlyUtc } from './utcTime';

// 23:45 UTC on 5 December is already 6 December in Central Europe and still 5 December in the Americas,
// so any local-time formatting shows a different hour (and here a different day) than these expectations.
const sample = new Date('2026-12-05T23:45:07Z');

test('formats chart axis times in UTC regardless of the browser time zone', () => {
  expect(formatUtcTime(sample)).toBe('23:45');
  expect(formatUtcTime(sample.getTime())).toBe('23:45');
});

test('formats time with day in UTC for multi-day charts', () => {
  expect(formatUtcTimeAndDay(sample)).toBe('23:45 12/05');
});

test('formats a full date and time in UTC for tables', () => {
  expect(formatUtcDateTime(sample)).toBe('Dec 05, 2026 23:45');
});

test('gives Plotly a wall-clock string so its axis shows UTC instead of local time', () => {
  expect(toPlotlyUtc(sample)).toBe('2026-12-05 23:45:07');
});

test('runs in a non-UTC time zone, so these tests can tell UTC from local time', () => {
  expect(new Date('2026-12-05T23:45:07Z').getTimezoneOffset()).not.toBe(0);
});