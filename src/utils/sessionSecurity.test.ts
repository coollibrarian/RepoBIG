import { describe, expect, it } from 'vitest';
import {
  INACTIVITY_LIMIT_MS,
  RESET_LOCKOUT_MS,
  getRecentResetAttempts,
  isDoubleLoginDetected,
  isInactiveOverLimit,
  isResetLockedOut,
} from './sessionSecurity';

describe('sessionSecurity', () => {
  it('detects 14-day inactivity correctly', () => {
    const now = 1_700_000_000_000;
    expect(isInactiveOverLimit(now - INACTIVITY_LIMIT_MS + 1000, now)).toBe(false);
    expect(isInactiveOverLimit(now - INACTIVITY_LIMIT_MS, now)).toBe(true);
    expect(isInactiveOverLimit(now - INACTIVITY_LIMIT_MS - 60_000, now)).toBe(true);
  });

  it('ignores invalid or missing timestamps for inactivity check', () => {
    expect(isInactiveOverLimit(0, Date.now())).toBe(false);
    expect(isInactiveOverLimit(Number.NaN, Date.now())).toBe(false);
  });

  it('detects double login only when both tokens exist and differ', () => {
    expect(isDoubleLoginDetected('token-a', 'token-b')).toBe(true);
    expect(isDoubleLoginDetected('token-a', 'token-a')).toBe(false);
    expect(isDoubleLoginDetected(null, 'token-b')).toBe(false);
    expect(isDoubleLoginDetected('token-a', null)).toBe(false);
  });

  it('enforces 3 password reset attempts within 24 hours', () => {
    const now = 1_700_000_000_000;
    const oldAttempt = now - RESET_LOCKOUT_MS - 1000;
    const recent = [now - 1000, now - 2000];
    expect(getRecentResetAttempts([oldAttempt, ...recent], now)).toHaveLength(2);
    expect(isResetLockedOut([oldAttempt, ...recent], now)).toBe(false);
    expect(isResetLockedOut([now - 1000, now - 2000, now - 3000], now)).toBe(true);
  });
});
