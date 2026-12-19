export const INACTIVITY_DAYS = 14;
export const INACTIVITY_LIMIT_MS = INACTIVITY_DAYS * 24 * 60 * 60 * 1000;

export const RESET_MAX_ATTEMPTS = 3;
export const RESET_LOCKOUT_MS = 24 * 60 * 60 * 1000;

/**
 * Returns true when the elapsed time since `lastActiveAtMs` meets or exceeds 14 days.
 */
export function isInactiveOverLimit(lastActiveAtMs: number, nowMs: number = Date.now()): boolean {
  if (!Number.isFinite(lastActiveAtMs) || lastActiveAtMs <= 0) {
    return false;
  }
  return nowMs - lastActiveAtMs >= INACTIVITY_LIMIT_MS;
}

/**
 * Returns true when the remote active session token differs from the local device token,
 * indicating the same account signed in from another device/session or was revoked.
 */
export function isDoubleLoginDetected(
  localToken: string | null,
  remoteToken: string | null
): boolean {
  if (!localToken || !remoteToken) {
    return false;
  }
  return localToken !== remoteToken;
}

/**
 * Filters reset attempt timestamps to those within the last 24 hours.
 */
export function getRecentResetAttempts(
  timestampsMs: number[],
  nowMs: number = Date.now()
): number[] {
  return timestampsMs.filter(
    (ts) => Number.isFinite(ts) && ts > 0 && nowMs - ts < RESET_LOCKOUT_MS
  );
}

/**
 * Returns true when an account has reached 3 or more password-reset attempts within 24 hours.
 */
export function isResetLockedOut(
  timestampsMs: number[],
  nowMs: number = Date.now()
): boolean {
  return getRecentResetAttempts(timestampsMs, nowMs).length >= RESET_MAX_ATTEMPTS;
}
