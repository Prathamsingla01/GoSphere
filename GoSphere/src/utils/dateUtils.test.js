import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { validateManualDate } from './dateUtils.js';

describe('validateManualDate', () => {
  // Freeze system date to 1 June 2026 so past/future checks are deterministic
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 5, 1));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('accepts a valid date in DD-MM-YYYY format', () => {
    expect(validateManualDate('25-12-2026')).toEqual({
      valid: true,
      date: '25-12-2026',
    });
  });

  it('accepts a valid date in YYYY-MM-DD format and normalizes to DD-MM-YYYY', () => {
    expect(validateManualDate('2026-12-25')).toEqual({
      valid: true,
      date: '25-12-2026',
    });
  });

  it('rejects an invalid date format', () => {
    expect(validateManualDate('25-12')).toEqual({
      valid: false,
      error: 'Please enter date in DD-MM-YYYY format (e.g. 29-10-2026).',
    });
  });

  it('rejects an impossible calendar date such as 31 February', () => {
    expect(validateManualDate('31-02-2028')).toEqual({
      valid: false,
      error: 'Invalid date. Day must be between 01 and 29 for this month.',
    });
  });

  it('accepts a valid leap-year date (29 February 2028)', () => {
    expect(validateManualDate('29-02-2028')).toEqual({
      valid: true,
      date: '29-02-2028',
    });
  });

  it('rejects an invalid leap-year date in a non-leap year (29 February 2027)', () => {
    expect(validateManualDate('29-02-2027')).toEqual({
      valid: false,
      error: 'Invalid date. Day must be between 01 and 28 for this month.',
    });
  });

  it('rejects a date in the past', () => {
    expect(validateManualDate('15-05-2026')).toEqual({
      valid: false,
      error: 'Travel date cannot be in the past.',
    });
  });

  it('rejects empty or whitespace-only input', () => {
    expect(validateManualDate('')).toEqual({
      valid: false,
      error: 'Please enter a travel date.',
    });
    expect(validateManualDate('   ')).toEqual({
      valid: false,
      error: 'Please enter a travel date.',
    });
  });
});
