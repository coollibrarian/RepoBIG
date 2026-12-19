import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  KeyRound,
  MailCheck,
  ShieldCheck,
  X,
} from 'lucide-react';
import { RefreshCycleIcon2D } from '@/components/brand/FeatureIcons2D';
import { Button } from '@/components/ui/Button';
import { INPUT_CLASS_NAME } from '@/components/ui/FormField';
import { useAuth } from '@/contexts/AuthContext';
import { requestPasswordReset, verifyPasswordResetOtp } from '@/services/authService';
import { cn } from '@/utils/cn';
import {
  clearResetOtpState,
  evaluateResetOtpStatus,
  evaluateSendOtpAttempt,
  formatCountdownMmSs,
  formatLockoutDuration,
  loadResetOtpState,
  saveResetOtpState,
} from '@/utils/resetOtpRateLimit';
import type { FormEvent, ReactElement } from 'react';

export interface ChangePasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type ChangePasswordStep = 'password' | 'otp' | 'done';

/**
 * In-app modal allowing authenticated Admin and User accounts to update their password
 * by retyping the new password for confirmation and verifying an OTP sent to their email (Gmail).
 */
export function ChangePasswordModal({
  isOpen,
  onClose,
}: ChangePasswordModalProps): ReactElement | null {
  const { changePassword, isOnline, profile } = useAuth();

  const [step, setStep] = useState<ChangePasswordStep>('password');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [otpCode, setOtpCode] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const userEmail = profile?.email?.trim() ?? '';
  const otpState = loadResetOtpState(userEmail);
  const otpStatus = evaluateResetOtpStatus(otpState, nowMs);

  useEffect(() => {
    if (!isOpen || (!otpStatus.isCooldownActive && !otpStatus.isLocked24h)) {
      return;
    }
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isOpen, otpStatus.isCooldownActive, otpStatus.isLocked24h]);

  if (!isOpen) {
    return null;
  }

  const passwordsMatch = newPassword.length >= 6 && confirmPassword.length > 0 && newPassword === confirmPassword;
  const passwordsMismatch = confirmPassword.length > 0 && newPassword !== confirmPassword;

  const resetFormState = (): void => {
    setStep('password');
    setNewPassword('');
    setConfirmPassword('');
    setShowNewPassword(false);
    setShowConfirmPassword(false);
    setOtpCode('');
    setErrorMessage(null);
    setInfoMessage(null);
  };

  const handleClose = (): void => {
    resetFormState();
    onClose();
  };

  const sendOtpToEmail = async (): Promise<boolean> => {
    if (!isOnline) {
      setErrorMessage('Koneksi internet diperlukan untuk mengirim kode OTP ke email Anda.');
      return false;
    }
    if (!userEmail) {
      setErrorMessage('Alamat email akun tidak ditemukan. Silakan masuk ulang.');
      return false;
    }

    const currentNow = Date.now();
    setNowMs(currentNow);
    const currentState = loadResetOtpState(userEmail);
    const decision = evaluateSendOtpAttempt(currentState, currentNow);

    if (!decision.allowed) {
      if (decision.nextState !== currentState) {
        saveResetOtpState(userEmail, decision.nextState);
      }
      setErrorMessage(decision.message);
      return false;
    }

    setIsSubmitting(true);
    try {
      const result = await requestPasswordReset(userEmail);
      if (!result.success) {
        const isServerRateLimited =
          result.message.toLowerCase().includes('terlalu sering') ||
          result.message.toLowerCase().includes('rate limit');
        if (isServerRateLimited) {
          saveResetOtpState(userEmail, {
            attempts: Math.max(currentState.attempts, 1),
            cooldownUntilMs: Date.now() + 300 * 1000,
            cooldownTotalSeconds: 300,
            lockedUntilMs: 0,
          });
          setNowMs(Date.now());
        }
        setErrorMessage(result.message);
        return false;
      }

      saveResetOtpState(userEmail, decision.nextState);
      setNowMs(Date.now());
      setInfoMessage(
        `${decision.message} Periksa kotak masuk atau folder Spam pada email ${userEmail}.`
      );
      return true;
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitPasswordStep = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);

    if (!isOnline) {
      setErrorMessage('Koneksi internet diperlukan untuk mengubah kata sandi.');
      return;
    }

    if (newPassword.length < 6) {
      setErrorMessage('Kata sandi baru minimal 6 karakter.');
      return;
    }

    if (confirmPassword.trim().length === 0) {
      setErrorMessage('Silakan tulis ulang kata sandi baru untuk verifikasi.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage('Konfirmasi kata sandi tidak cocok. Pastikan kedua input sama persis.');
      return;
    }

    // If a valid OTP was already recently sent (cooldown active), allow moving straight to OTP input.
    if (otpStatus.isCooldownActive) {
      setInfoMessage(
        `Kode OTP sebelumnya masih dapat digunakan. Silakan masukkan kode dari email ${userEmail} atau tunggu ${formatCountdownMmSs(
          otpStatus.cooldownRemainingSeconds
        )} untuk kirim ulang.`
      );
      setStep('otp');
      return;
    }

    const sent = await sendOtpToEmail();
    if (sent) {
      setStep('otp');
    }
  };

  const handleResendOtp = async (): Promise<void> => {
    setErrorMessage(null);
    setInfoMessage(null);
    await sendOtpToEmail();
  };

  const handleSubmitOtpStep = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);

    if (!isOnline) {
      setErrorMessage('Koneksi internet diperlukan untuk memverifikasi kode OTP.');
      return;
    }

    const cleanedToken = otpCode.trim();
    if (cleanedToken.length < 6) {
      setErrorMessage('Masukkan kode OTP yang dikirim ke email Anda (minimal 6 digit).');
      return;
    }

    setIsSubmitting(true);
    try {
      const verifyResult = await verifyPasswordResetOtp(userEmail, cleanedToken);
      if (!verifyResult.success) {
        setErrorMessage(verifyResult.message);
        return;
      }

      const updateResult = await changePassword(newPassword);
      if (!updateResult.success) {
        setErrorMessage(updateResult.message);
        return;
      }

      clearResetOtpState(userEmail);
      setNewPassword('');
      setConfirmPassword('');
      setOtpCode('');
      setInfoMessage(updateResult.message);
      setStep('done');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="change-password-title"
    >
      <div className="w-full max-w-md rounded-lg border border-[#AEBFD2] bg-[#E4EBF2] shadow-lg">
        <div className="flex items-center justify-between border-b border-[#AEBFD2] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-[#0B4F9E]" />
            <h2 id="change-password-title" className="text-base font-bold text-[#1E1E1E]">
              Ubah Kata Sandi
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="cursor-pointer rounded p-1 text-[#4F5D6B] hover:bg-[#CFD9E5] hover:text-[#1E1E1E]"
            aria-label="Tutup"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Compact step indicator */}
        <div className="flex items-center gap-2 border-b border-[#AEBFD2] bg-[#D8E2EC] px-5 py-2.5 text-[11px] font-semibold">
          <span
            className={cn(
              'rounded-full px-2.5 py-0.5',
              step === 'password'
                ? 'bg-[#0B4F9E] text-[#F1F5F9]'
                : 'bg-[#DCEFE2] text-[#1A6B33]'
            )}
          >
            1. Sandi Baru
          </span>
          <span className="text-[#64748B]">→</span>
          <span
            className={cn(
              'rounded-full px-2.5 py-0.5',
              step === 'otp'
                ? 'bg-[#0B4F9E] text-[#F1F5F9]'
                : step === 'done'
                  ? 'bg-[#DCEFE2] text-[#1A6B33]'
                  : 'bg-[#E4EBF2] text-[#4F5D6B]'
            )}
          >
            2. Verifikasi OTP Email
          </span>
        </div>

        <div className="space-y-4 p-5">
          <div className="rounded-md border border-[#AEBFD2] bg-[#D5DFE9] px-3 py-2 text-xs text-[#3B4754]">
            Akun Email: <span className="font-semibold text-[#1E1E1E]">{userEmail || '-'}</span>
          </div>

          {errorMessage ? (
            <div className="flex items-start gap-2 rounded-md border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#B91C1C]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          ) : null}

          {infoMessage && step !== 'done' ? (
            <div className="flex items-start gap-2 rounded-md border border-[#96B8E2] bg-[#D0E2F7] p-3 text-xs text-[#0B4F9E]">
              <MailCheck className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{infoMessage}</span>
            </div>
          ) : null}

          {step === 'password' ? (
            <form onSubmit={(event) => void handleSubmitPasswordStep(event)} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-[#1E1E1E]">
                  Kata Sandi Baru <span className="text-[#B91C1C]">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                    placeholder="Minimal 6 karakter"
                    className={cn(INPUT_CLASS_NAME, 'pr-10')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer text-[#4F5D6B] hover:text-[#1E1E1E]"
                    aria-label={showNewPassword ? 'Sembunyikan sandi baru' : 'Lihat sandi baru'}
                  >
                    {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-[#1E1E1E]">
                  Tulis Ulang Kata Sandi Baru <span className="text-[#B91C1C]">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    placeholder="Ulangi kata sandi baru untuk verifikasi"
                    className={cn(
                      INPUT_CLASS_NAME,
                      'pr-10',
                      passwordsMatch && 'border-[#1F7A3A] focus:border-[#1F7A3A]',
                      passwordsMismatch && 'border-[#B91C1C] focus:border-[#B91C1C]'
                    )}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer text-[#4F5D6B] hover:text-[#1E1E1E]"
                    aria-label={
                      showConfirmPassword ? 'Sembunyikan konfirmasi sandi' : 'Lihat konfirmasi sandi'
                    }
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {passwordsMatch ? (
                  <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-[#1A6B33]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Kata sandi cocok.
                  </p>
                ) : passwordsMismatch ? (
                  <p className="mt-1 text-[11px] font-semibold text-[#B91C1C]">
                    Kata sandi belum sama, silakan periksa kembali.
                  </p>
                ) : null}
              </div>

              {otpStatus.isCooldownActive && !otpStatus.isLocked24h ? (
                <div className="space-y-2 rounded-md border border-[#96B8E2] bg-[#D0E2F7] p-3 text-xs text-[#0B4F9E]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      <Clock className="h-3.5 w-3.5 shrink-0" />
                      Jeda permintaan OTP berikutnya
                    </span>
                    <span className="rounded bg-[#E4EBF2] px-2 py-0.5 font-mono text-xs font-bold text-[#0B4F9E]">
                      {formatCountdownMmSs(otpStatus.cooldownRemainingSeconds)}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#B7CDE8]">
                    <div
                      className="h-full rounded-full bg-[#0B4F9E] transition-all duration-500"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.max(
                            0,
                            ((otpStatus.cooldownTotalSeconds - otpStatus.cooldownRemainingSeconds) /
                              Math.max(1, otpStatus.cooldownTotalSeconds)) *
                              100
                          )
                        )}%`,
                      }}
                    />
                  </div>
                  <p className="text-[11px] text-[#334155]">
                    Percobaan {Math.min(otpStatus.attemptsUsed, otpStatus.maxAttempts)}/
                    {otpStatus.maxAttempts}. Anda dapat mengirim ulang setelah hitung mundur
                    selesai, atau klik tombol di bawah jika sudah menerima kode OTP.
                  </p>
                </div>
              ) : null}

              {otpStatus.isLocked24h ? (
                <div className="flex items-start gap-2 rounded-md border border-[#E6BD74] bg-[#F7EBD3] p-3 text-xs text-[#834E08]">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    Batas percobaan OTP tercapai. Tunggu{' '}
                    <strong>{formatLockoutDuration(otpStatus.lockRemainingSeconds)}</strong> atau
                    hubungi Admin.
                  </span>
                </div>
              ) : null}

              <div className="flex items-center justify-end gap-2 border-t border-[#AEBFD2] pt-4">
                <Button type="button" variant="outline" onClick={handleClose}>
                  Batal
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  disabled={isSubmitting || !isOnline || otpStatus.isLocked24h}
                  icon={<MailCheck className="h-4 w-4" />}
                >
                  {isSubmitting
                    ? 'Mengirim OTP...'
                    : otpStatus.isCooldownActive
                      ? `Lanjut Masukkan OTP (${formatCountdownMmSs(otpStatus.cooldownRemainingSeconds)})`
                      : 'Kirim OTP ke Email'}
                </Button>
              </div>
            </form>
          ) : null}

          {step === 'otp' ? (
            <form onSubmit={(event) => void handleSubmitOtpStep(event)} className="space-y-4">
              <div className="rounded-md border border-[#AEBFD2] bg-[#EBF0F6] p-3 text-xs text-[#3B4754]">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#1E1E1E]">Verifikasi Kode OTP Gmail</span>
                  <span className="rounded bg-[#D8E2EC] px-2 py-0.5 font-mono text-[11px] text-[#334155]">
                    Percobaan {Math.min(otpStatus.attemptsUsed, otpStatus.maxAttempts)}/
                    {otpStatus.maxAttempts}
                  </span>
                </div>
                <p className="mt-1">
                  Masukkan kode OTP yang dikirim ke <strong>{userEmail}</strong> untuk mengonfirmasi
                  perubahan kata sandi.
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-[#1E1E1E]">
                  Kode OTP dari Email <span className="text-[#B91C1C]">*</span>
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  required
                  value={otpCode}
                  onChange={(event) => setOtpCode(event.target.value.replace(/\s+/g, ''))}
                  placeholder="Masukkan kode OTP (contoh: 123456)"
                  className={cn(INPUT_CLASS_NAME, 'text-center font-mono text-base tracking-[0.25em]')}
                />
              </div>

              <div className="flex items-center justify-between gap-2 rounded-md border border-[#AEBFD2] bg-[#DAE2EC] px-3 py-2 text-xs">
                {otpStatus.isLocked24h ? (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#B91C1C]">
                    <Clock className="h-3.5 w-3.5" />
                    Terkunci: {formatLockoutDuration(otpStatus.lockRemainingSeconds)}
                  </span>
                ) : otpStatus.isCooldownActive ? (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#0B4F9E]">
                    <Clock className="h-3.5 w-3.5" />
                    Kirim ulang dalam {formatCountdownMmSs(otpStatus.cooldownRemainingSeconds)}
                  </span>
                ) : (
                  <span className="text-[#4F5D6B]">Belum menerima email OTP?</span>
                )}
                <button
                  type="button"
                  onClick={() => void handleResendOtp()}
                  disabled={
                    isSubmitting || !isOnline || otpStatus.isCooldownActive || otpStatus.isLocked24h
                  }
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#96B8E2] bg-[#E4EBF2] px-2.5 py-1 font-semibold text-[#0B4F9E] transition-colors hover:bg-[#D0E2F7] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <RefreshCycleIcon2D className="h-3.5 w-3.5 shrink-0" />
                  Kirim Ulang
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-[#AEBFD2] pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setErrorMessage(null);
                    setInfoMessage(null);
                    setStep('password');
                  }}
                  icon={<ArrowLeft className="h-4 w-4" />}
                >
                  Kembali
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  disabled={isSubmitting || !isOnline || otpCode.trim().length < 6}
                  icon={<ShieldCheck className="h-4 w-4" />}
                >
                  {isSubmitting ? 'Memverifikasi...' : 'Verifikasi & Simpan'}
                </Button>
              </div>
            </form>
          ) : null}

          {step === 'done' ? (
            <div className="space-y-4">
              <div className="flex flex-col items-center gap-2 rounded-lg border border-[#9ED0AC] bg-[#DCEFE2] p-5 text-center text-[#1A6B33]">
                <CheckCircle2 className="h-8 w-8" />
                <div className="text-sm font-bold">Kata Sandi Berhasil Diperbarui</div>
                <p className="text-xs text-[#255C36]">
                  Verifikasi OTP email berhasil dan kata sandi baru Anda sudah aktif.
                </p>
              </div>
              <div className="flex justify-end">
                <Button type="button" variant="primary" onClick={handleClose}>
                  Selesai
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
