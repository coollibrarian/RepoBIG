import { describe, expect, it } from 'vitest';
import {
  evaluateResetOtpStatus,
  evaluateSendOtpAttempt,
  formatCountdownMmSs,
  formatLockoutDuration,
  RESET_OTP_LOCKOUT_MS,
} from './resetOtpRateLimit';

describe('resetOtpRateLimit', () => {
  it('enforces a 5:00 (300s) cooldown across attempts 1 to 3 and locks 24h on attempt 4', () => {
    const t0 = 1_700_000_000_000;

    // Attempt 1 -> 300s (05:00)
    const attempt1 = evaluateSendOtpAttempt(
      { attempts: 0, cooldownUntilMs: 0, lockedUntilMs: 0 },
      t0
    );
    expect(attempt1.allowed).toBe(true);
    expect(attempt1.nextState.attempts).toBe(1);
    expect(attempt1.status.cooldownRemainingSeconds).toBe(300);

    // Blocked while cooldown 1 is active
    const blockedMid1 = evaluateSendOtpAttempt(attempt1.nextState, t0 + 120_000);
    expect(blockedMid1.allowed).toBe(false);
    expect(blockedMid1.status.isCooldownActive).toBe(true);
    expect(blockedMid1.status.cooldownRemainingSeconds).toBe(180);

    // Attempt 2 after 300s -> 300s (05:00)
    const t2 = t0 + 300_000;
    const attempt2 = evaluateSendOtpAttempt(attempt1.nextState, t2);
    expect(attempt2.allowed).toBe(true);
    expect(attempt2.nextState.attempts).toBe(2);
    expect(attempt2.status.cooldownRemainingSeconds).toBe(300);

    // Attempt 3 after 300s -> 300s (05:00, final attempt)
    const t3 = t2 + 300_000;
    const attempt3 = evaluateSendOtpAttempt(attempt2.nextState, t3);
    expect(attempt3.allowed).toBe(true);
    expect(attempt3.nextState.attempts).toBe(3);
    expect(attempt3.status.cooldownRemainingSeconds).toBe(300);
    expect(attempt3.status.isFinalAttemptWarning).toBe(true);

    // Attempt 4 after 300s -> 24-hour lockout
    const t4 = t3 + 300_000;
    const attempt4 = evaluateSendOtpAttempt(attempt3.nextState, t4);
    expect(attempt4.allowed).toBe(false);
    expect(attempt4.status.isLocked24h).toBe(true);
    expect(attempt4.nextState.lockedUntilMs).toBe(t4 + RESET_OTP_LOCKOUT_MS);

    // Still locked 23 hours later
    const statusStillLocked = evaluateResetOtpStatus(
      attempt4.nextState,
      t4 + 23 * 60 * 60 * 1000
    );
    expect(statusStillLocked.isLocked24h).toBe(true);

    // Unlocks automatically after 24 hours
    const after24h = evaluateSendOtpAttempt(attempt4.nextState, t4 + RESET_OTP_LOCKOUT_MS);
    expect(after24h.allowed).toBe(true);
    expect(after24h.nextState.attempts).toBe(1);
    expect(after24h.status.cooldownRemainingSeconds).toBe(300);
  });

  it('formats countdowns and 24h durations accurately', () => {
    expect(formatCountdownMmSs(300)).toBe('05:00');
    expect(formatCountdownMmSs(90)).toBe('01:30');
    expect(formatCountdownMmSs(180)).toBe('03:00');
    expect(formatLockoutDuration(3665)).toBe('1 jam 1 menit 5 detik');
  });
});
