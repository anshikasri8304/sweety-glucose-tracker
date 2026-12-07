import { describe, expect, it } from 'vitest';
import { isValidDate, reportRange, today } from '../src/dates.js';
import { summarise } from '../src/stats.js';
import { validateReading } from '../src/validation.js';

const TODAY = '2026-10-15';
const valid = { date: TODAY, slot: 'fasting', value: 110 };
const check = (changes) => validateReading({ ...valid, ...changes }, TODAY);

describe('validateReading', () => {
  it.each([40, 600, '110'])('accepts the value %s', (value) => {
    expect(check({ value }).data.value).toBe(Number(value));
  });

  it.each([undefined, null, '', '  '])('requires a value (%j)', (value) => {
    expect(check({ value }).errors.value).toBe('Please enter a glucose value.');
  });

  it.each([39, 601, 120.5, '1e2', 'abc', true, [120]])('rejects the value %j', (value) => {
    expect(check({ value }).errors.value).toBe('Value must be between 40 and 600 mg/dl.');
  });

  it('rejects a future date', () => {
    expect(check({ date: '2026-10-16' }).errors.date).toBe('Date cannot be in the future.');
  });

  it('rejects an impossible date and an unknown slot', () => {
    expect(check({ date: '2026-02-30' }).errors.date).toBe('Please enter a valid date.');
    expect(check({ slot: 'toString' }).errors.slot).toBe('Please choose a time slot.');
  });
});

describe('dates', () => {
  it('matches the report ranges in the brief', () => {
    expect(reportRange('daily', TODAY)).toEqual({ from: TODAY, to: TODAY });
    expect(reportRange('month-to-date', TODAY)).toEqual({ from: '2026-10-01', to: TODAY });
    expect(reportRange('monthly', TODAY)).toEqual({ from: '2026-09-01', to: '2026-09-30' });
  });

  it('handles January and leap years', () => {
    expect(reportRange('monthly', '2027-01-10')).toEqual({ from: '2026-12-01', to: '2026-12-31' });
    expect(reportRange('monthly', '2028-03-31')).toEqual({ from: '2028-02-01', to: '2028-02-29' });
    expect(isValidDate('2027-02-29')).toBe(false);
  });

  it('works out today in the given time zone', () => {
    const lateEvening = new Date('2026-10-15T20:00:00Z');
    expect(today('Asia/Kolkata', lateEvening)).toBe('2026-10-16');
    expect(today('UTC', lateEvening)).toBe('2026-10-15');
  });
});

describe('summarise', () => {
  it('returns highest, lowest, average to 1 decimal and count', () => {
    expect(summarise([100, 101, 101])).toEqual({ count: 3, highest: 101, lowest: 100, average: 100.7 });
  });

  it('handles no readings', () => {
    expect(summarise([])).toEqual({ count: 0, highest: null, lowest: null, average: null });
  });
});
