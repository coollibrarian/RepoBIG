export const RESET_OTP_COOLDOWN_SECONDS = [300, 300, 300] as const;
export const RESET_OTP_MAX_ATTEMPTS = 3;
export const RESET_OTP_LOCKOUT_MS = 24 * 60 * 60 * 1000;

const STORAGE_KEY_PREFIX = 'repobig_reset_otp_limit_v1:';

export interface ResetOtpAttemptState {
  attempts: number;
  cooldownUntilMs: number;
  cooldownTotalSeconds?: number;
  lockedUntilMs: number;
}

export interface ResetOtpStatus {
  attemptsUsed: number;
  maxAttempts: number;
  canSend: boolean;
  isCooldownActive: boolean;
  cooldownRemainingSeconds: number;
  cooldownTotalSeconds: number;
  isLocked24h: boolean;
  lockRemainingSeconds: number;
  isFinalAttemptWarning: boolean;
}

export interface ResetOtpSendDecision {
  allowed: boolean;
  status: ResetOtpStatus;
  nextState: ResetOtpAttemptState;
  message: string;
}

const EMPTY_STATE: ResetOtpAttemptState = {
  attempts: 0,
  cooldownUntilMs: 0,
  cooldownTotalSeconds: 0,
  lockedUntilMs: 0,
};

function getStorageKey(email: string): string {
  return `${STORAGE_KEY_PREFIX}${email.trim().toLowerCase()}`;
}

/**
 * Loads persisted OTP rate-limit state for an email address.
 */
export function loadResetOtpState(email: string): ResetOtpAttemptState {
  if (typeof localStorage === 'undefined' || !email.trim()) {
    return { ...EMPTY_STATE };
  }
  try {
    const raw = localStorage.getItem(getStorageKey(email));
    if (!raw) {
      return { ...EMPTY_STATE };
    }
    const parsed = JSON.parse(raw) as Partial<ResetOtpAttemptState>;
    return {
      attempts: typeof parsed.attempts === 'number' && parsed.attempts >= 0 ? parsed.attempts : 0,
      cooldownUntilMs: typeof parsed.cooldownUntilMs === 'number' ? parsed.cooldownUntilMs : 0,
      cooldownTotalSeconds:
        typeof parsed.cooldownTotalSeconds === 'number' ? parsed.cooldownTotalSeconds : 0,
      lockedUntilMs: typeof parsed.lockedUntilMs === 'number' ? parsed.lockedUntilMs : 0,
    };
  } catch {
    return { ...EMPTY_STATE };
  }
}

/**
 * Saves OTP rate-limit state for an email address.
 */
export function saveResetOtpState(email: string, state: ResetOtpAttemptState): void {
  if (typeof localStorage === 'undefined' || !email.trim()) {
    return;
  }
  try {
    localStorage.setItem(getStorageKey(email), JSON.stringify(state));
  } catch {
    // Ignore localStorage quota/privacy errors.
  }
}

/**
 * Clears OTP rate-limit state after a successful password reset.
 */
export function clearResetOtpState(email: string): void {
  if (typeof localStorage === 'undefined' || !email.trim()) {
    return;
  }
  try {
    localStorage.removeItem(getStorageKey(email));
  } catch {
    // Ignore localStorage errors.
  }
}

/**
 * Computes current cooldown/lockout status from persisted state without mutating it.
 */
export function evaluateResetOtpStatus(
  rawState: ResetOtpAttemptState,
  nowMs: number = Date.now()
): ResetOtpStatus {
  // Automatically reset counters if the 24-hour lockout has expired.
  const state: ResetOtpAttemptState =
    rawState.lockedUntilMs > 0 && nowMs >= rawState.lockedUntilMs
      ? { ...EMPTY_STATE }
      : rawState;

  const isLocked24h = state.lockedUntilMs > nowMs;
  const lockRemainingSeconds = isLocked24h
    ? Math.max(1, Math.ceil((state.lockedUntilMs - nowMs) / 1000))
    : 0;

  const isCooldownActive = !isLocked24h && state.cooldownUntilMs > nowMs;
  const cooldownRemainingSeconds = isCooldownActive
    ? Math.max(1, Math.ceil((state.cooldownUntilMs - nowMs) / 1000))
    : 0;
    const fallbackCooldownTotal =
      state.attempts > 0
        ? (RESET_OTP_COOLDOWN_SECONDS[
            Math.min(state.attempts - 1, RESET_OTP_COOLDOWN_SECONDS.length - 1)
          ] ?? 300)
        : 300;
  const cooldownTotalSeconds =
    state.cooldownTotalSeconds && state.cooldownTotalSeconds > 0
      ? state.cooldownTotalSeconds
      : fallbackCooldownTotal;

  return {
    attemptsUsed: state.attempts,
    maxAttempts: RESET_OTP_MAX_ATTEMPTS,
    canSend: !isLocked24h && !isCooldownActive,
    isCooldownActive,
    cooldownRemainingSeconds,
    cooldownTotalSeconds,
    isLocked24h,
    lockRemainingSeconds,
    isFinalAttemptWarning: state.attempts === RESET_OTP_MAX_ATTEMPTS && !isLocked24h,
  };
}

/**
 * Pure state-transition evaluator when the user requests to send a password reset OTP.
 * - Attempt 1 -> 300s (05:00) cooldown
 * - Attempt 2 -> 300s (05:00) cooldown
 * - Attempt 3 -> 300s (05:00) cooldown (final attempt)
 * - Attempt 4 -> locked for 24 hours
 */
export function evaluateSendOtpAttempt(
  rawState: ResetOtpAttemptState,
  nowMs: number = Date.now()
): ResetOtpSendDecision {
  const normalizedState: ResetOtpAttemptState =
    rawState.lockedUntilMs > 0 && nowMs >= rawState.lockedUntilMs
      ? { ...EMPTY_STATE }
      : rawState;

  const currentStatus = evaluateResetOtpStatus(normalizedState, nowMs);

  if (currentStatus.isLocked24h) {
    return {
      allowed: false,
      status: currentStatus,
      nextState: normalizedState,
      message: `Batas percobaan reset sandi tercapai. Silakan tunggu ${formatLockoutDuration(
        currentStatus.lockRemainingSeconds
      )} atau hubungi Admin.`,
    };
  }

  if (currentStatus.isCooldownActive) {
    return {
      allowed: false,
      status: currentStatus,
      nextState: normalizedState,
      message: `Mohon tunggu ${formatCountdownMmSs(
        currentStatus.cooldownRemainingSeconds
      )} sebelum mengirim ulang kode OTP.`,
    };
  }

  // 4th attempt triggers 24-hour lockout without sending OTP
  if (normalizedState.attempts >= RESET_OTP_MAX_ATTEMPTS) {
    const lockedState: ResetOtpAttemptState = {
      attempts: RESET_OTP_MAX_ATTEMPTS + 1,
      cooldownUntilMs: 0,
      lockedUntilMs: nowMs + RESET_OTP_LOCKOUT_MS,
    };
    const nextStatus = evaluateResetOtpStatus(lockedState, nowMs);
    return {
      allowed: false,
      status: nextStatus,
      nextState: lockedState,
      message:
        'Anda sudah mencoba reset kata sandi sebanyak 4 kali. Fitur reset dikunci selama 24 jam. Silakan hubungi Admin Perpustakaan PKIG BIG.',
    };
  }

  const nextAttemptNumber = normalizedState.attempts + 1;
  const cooldownSeconds =
    RESET_OTP_COOLDOWN_SECONDS[nextAttemptNumber - 1] ??
    RESET_OTP_COOLDOWN_SECONDS[RESET_OTP_COOLDOWN_SECONDS.length - 1];

  const nextState: ResetOtpAttemptState = {
    attempts: nextAttemptNumber,
    cooldownUntilMs: nowMs + cooldownSeconds * 1000,
    cooldownTotalSeconds: cooldownSeconds,
    lockedUntilMs: 0,
  };
  const nextStatus = evaluateResetOtpStatus(nextState, nowMs);

  return {
    allowed: true,
    status: nextStatus,
    nextState,
    message:
      nextAttemptNumber === RESET_OTP_MAX_ATTEMPTS
        ? `Kode OTP dikirim (percobaan ke-${nextAttemptNumber} / terakhir). Tunggu ${formatCountdownMmSs(
            cooldownSeconds
          )} sebelum tindakan berikutnya.`
        : `Kode OTP dikirim (percobaan ke-${nextAttemptNumber} dari ${RESET_OTP_MAX_ATTEMPTS}). Kirim ulang tersedia dalam ${formatCountdownMmSs(
            cooldownSeconds
          )}.`,
  };
}

/**
 * Formats seconds as MM:SS (e.g., 90 -> "01:30").
 */
export function formatCountdownMmSs(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

/**
 * Formats 24-hour lockout remaining duration cleanly in Bahasa Indonesia.
 */
export function formatLockoutDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  if (hours > 0) {
    return `${hours} jam ${minutes} menit ${seconds} detik`;
  }
  if (minutes > 0) {
    return `${minutes} menit ${seconds} detik`;
  }
  return `${seconds} detik`;
}
