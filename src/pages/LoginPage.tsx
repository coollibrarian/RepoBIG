import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCopy,
  Clock,
  Eye,
  EyeOff,
  Headphones,
  KeyRound,
  Layers,
  Lock,
  LogIn,
  Mail,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  UserPlus,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import logoBig from '@/assets/branding/logo-big.png';
import logoLibBig from '@/assets/branding/logo-lib-big.jpg';
import { IndonesiaRegionFields } from '@/components/forms/IndonesiaRegionFields';
import { InstitutionalAccentStrip } from '@/components/brand/GeospatialElements2D';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { INPUT_CLASS_NAME, TEXTAREA_CLASS_NAME } from '@/components/ui/FormField';
import {
  loadRecentAccounts,
  removeRecentAccount,
} from '@/utils/recentAccounts';
import type { RecentAccount } from '@/utils/recentAccounts';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/utils/cn';
import {
  evaluateResetOtpStatus,
  evaluateSendOtpAttempt,
  formatCountdownMmSs,
  formatLockoutDuration,
  loadResetOtpState,
  saveResetOtpState,
} from '@/utils/resetOtpRateLimit';
import { EMPTY_SOCIAL_LINKS } from '@/utils/socialLinks';
import type { FormEvent, ReactElement } from 'react';
import type { CitizenshipStatus, UserGender } from '@/types/auth';

type AuthView = 'signin' | 'signup' | 'forgot' | 'verify_otp' | 'reset_password';

/**
 * Split 2-column institutional authentication screen supporting Sign In,
 * Registration with mandatory personal biodata, 5-minute cooldown Email OTP Reset
 * (05:00 per attempt -> 24h lock + Contact Admin), and New Password setup.
 */
export function LoginPage(): ReactElement {
  const {
    signIn,
    signUp,
    enterOfflineUserMode,
    isOnline,
    isSupabaseReady,
    securityLogoutReason,
    lastAttemptedEmail,
    isPasswordRecovery,
    recoveryEmail,
    passwordResetNotice,
    clearSecurityLogoutReason,
    clearPasswordResetNotice,
    sendPasswordReset,
    verifyResetOtp,
    completePasswordReset,
    cancelPasswordRecovery,
  } = useAuth();

  const [view, setView] = useState<AuthView>(() =>
    isPasswordRecovery ? 'reset_password' : 'signin'
  );
  const [email, setEmail] = useState(recoveryEmail || lastAttemptedEmail);
  const [recentAccounts, setRecentAccounts] = useState<RecentAccount[]>(() =>
    loadRecentAccounts()
  );
  const [password, setPassword] = useState('');
  const [rememberPassword, setRememberPassword] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // OTP & New Password recovery states
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showContactAdmin, setShowContactAdmin] = useState(false);
  const [copiedAdminHelp, setCopiedAdminHelp] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Personal biodata fields required during initial registration
  const [fullName, setFullName] = useState('');
  const [nickname, setNickname] = useState('');
  const [nipUnit, setNipUnit] = useState('');
  const [unitKerja, setUnitKerja] = useState('');
  const [jabatan, setJabatan] = useState('');
  const [phone, setPhone] = useState('');
  const [gender, setGender] = useState<UserGender>('');
  const [birthDate, setBirthDate] = useState('');
  const [citizenship, setCitizenship] = useState<CitizenshipStatus>('WNI');
  const [address, setAddress] = useState('');
  const [province, setProvince] = useState('');
  const [city, setCity] = useState('');
  const [district, setDistrict] = useState('');
  const [subdistrict, setSubdistrict] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSendingReset, setIsSendingReset] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Automatically route into New Password screen when recovery link/OTP session is active
  useEffect(() => {
    if (isPasswordRecovery) {
      setView('reset_password');
      if (recoveryEmail) {
        setEmail(recoveryEmail);
      }
      setErrorMessage(null);
    }
  }, [isPasswordRecovery, recoveryEmail]);

  // Pre-fill email after double login or successful password reset
  useEffect(() => {
    if (lastAttemptedEmail && !email) {
      setEmail(lastAttemptedEmail);
    }
  }, [email, lastAttemptedEmail]);

  // Live 1-second ticker for OTP cooldown / 24h lockout countdown
  const effectiveTargetEmail = (email || recoveryEmail || lastAttemptedEmail).trim();
  const otpState = loadResetOtpState(effectiveTargetEmail);
  const otpStatus = evaluateResetOtpStatus(otpState, nowMs);

  useEffect(() => {
    if (
      (view === 'forgot' || view === 'verify_otp') &&
      (otpStatus.isCooldownActive || otpStatus.isLocked24h)
    ) {
      const interval = window.setInterval(() => {
        setNowMs(Date.now());
      }, 1000);
      return () => {
        window.clearInterval(interval);
      };
    }
    return undefined;
  }, [otpStatus.isCooldownActive, otpStatus.isLocked24h, view]);

  const activeView: AuthView = isPasswordRecovery ? 'reset_password' : view;

  const switchView = (nextView: AuthView): void => {
    setView(nextView);
    setErrorMessage(null);
    setSuccessMessage(null);
    setShowContactAdmin(false);
    clearPasswordResetNotice();
  };

  const handleRequestResetOtp = async (): Promise<void> => {
    const targetEmail = (email || lastAttemptedEmail).trim();
    if (!targetEmail) {
      setErrorMessage('Masukkan alamat email akun Anda terlebih dahulu untuk mengirim kode OTP.');
      return;
    }

    setErrorMessage(null);
    setSuccessMessage(null);

    const currentTime = Date.now();
    setNowMs(currentTime);
    const currentState = loadResetOtpState(targetEmail);
    const decision = evaluateSendOtpAttempt(currentState, currentTime);

    // Persist 24h lockout if 4th attempt is triggered
    if (!decision.allowed) {
      saveResetOtpState(targetEmail, decision.nextState);
      setErrorMessage(decision.message);
      if (decision.status.isLocked24h) {
        setShowContactAdmin(true);
        if (typeof window !== 'undefined' && window.repoig?.audit) {
          void window.repoig.audit.record({
            action: 'SECURITY_RESET_LOCKOUT_24H',
            actorEmail: targetEmail,
            actorRole: 'user',
            target: 'auth:recovery',
            details: 'Percobaan reset OTP ke-4 diblokir selama 24 jam.',
          });
        }
      }
      return;
    }

    setIsSendingReset(true);
    try {
      const result = await sendPasswordReset(targetEmail);
      if (result.success) {
        saveResetOtpState(targetEmail, decision.nextState);
        setNowMs(Date.now());
        setSuccessMessage(decision.message);
        setView('verify_otp');
      } else {
        setErrorMessage(result.message);
      }
    } finally {
      setIsSendingReset(false);
    }
  };

  const handleVerifyOtp = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const targetEmail = effectiveTargetEmail;
    if (!targetEmail) {
      setErrorMessage('Alamat email tidak boleh kosong.');
      return;
    }
    if (!otpCode.trim()) {
      setErrorMessage('Masukkan kode OTP yang dikirim ke email Anda.');
      return;
    }

    setErrorMessage(null);
    setSuccessMessage(null);
    setIsSubmitting(true);
    try {
      const result = await verifyResetOtp(targetEmail, otpCode);
      if (result.success) {
        setOtpCode('');
        setSuccessMessage(result.message);
        setView('reset_password');
      } else {
        setErrorMessage(result.message);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveNewPassword = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (newPassword.length < 6) {
      setErrorMessage('Kata sandi baru minimal 6 karakter.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setErrorMessage('Konfirmasi kata sandi baru tidak cocok.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await completePasswordReset(newPassword);
      if (result.success) {
        setNewPassword('');
        setConfirmNewPassword('');
        setPassword('');
        setView('signin');
      } else {
        setErrorMessage(result.message);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyAdminHelp = async (): Promise<void> => {
    const summary = [
      'Permintaan Bantuan Reset Kata Sandi RepoBIG',
      `Email Akun: ${effectiveTargetEmail || '(belum diisi)'}`,
      `Waktu: ${new Date().toLocaleString('id-ID')}`,
      'Kendala: Membutuhkan reset kata sandi / akun melewati batas percobaan OTP.',
    ].join('\n');

    try {
      await navigator.clipboard.writeText(summary);
      setCopiedAdminHelp(true);
      window.setTimeout(() => setCopiedAdminHelp(false), 3000);
    } catch {
      // Ignore clipboard failure in restricted environments
    }

    if (typeof window !== 'undefined' && window.repoig?.audit) {
      void window.repoig.audit.record({
        action: 'AUTH_RESET_ADMIN_HELP',
        actorEmail: effectiveTargetEmail || 'unknown',
        actorRole: 'user',
        target: 'auth:admin-help',
        details: 'Pengguna memilih opsi Hubungi Admin untuk bantuan reset kata sandi.',
      });
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    clearPasswordResetNotice();

    if (activeView === 'forgot') {
      await handleRequestResetOtp();
      return;
    }

    if (activeView === 'verify_otp') {
      await handleVerifyOtp(event);
      return;
    }

    if (activeView === 'reset_password') {
      await handleSaveNewPassword(event);
      return;
    }

    if (activeView === 'signup') {
      if (!fullName.trim()) {
        setErrorMessage('Nama lengkap pada formulir biodata wajib diisi.');
        return;
      }
      if (!unitKerja.trim()) {
        setErrorMessage('Unit kerja / instansi wajib diisi.');
        return;
      }
      if (!jabatan.trim()) {
        setErrorMessage('Jabatan / status pegawai wajib diisi.');
        return;
      }
      if (!phone.trim()) {
        setErrorMessage('Nomor telepon / WhatsApp wajib diisi.');
        return;
      }
      if (!gender) {
        setErrorMessage('Jenis kelamin wajib dipilih.');
        return;
      }
      if (!citizenship) {
        setErrorMessage('Status kewarganegaraan (WNI / WNA) wajib dipilih.');
        return;
      }
      if (
        !address.trim() ||
        !province.trim() ||
        !city.trim() ||
        !district.trim() ||
        !subdistrict.trim()
      ) {
        setErrorMessage(
          'Alamat lengkap, Provinsi, Kota/Kabupaten, Kecamatan, dan Kelurahan wajib diisi.'
        );
        return;
      }
    }

    setIsSubmitting(true);
    try {
      if (activeView === 'signin') {
        const result = await signIn({ email, password });
        if (!result.success) {
          setErrorMessage(result.message);
        } else if (window.repoig?.credentials) {
          if (rememberPassword) {
            void window.repoig.credentials.save(email, password);
          } else {
            void window.repoig.credentials.remove(email);
          }
        }
      } else {
        const result = await signUp({
          email,
          password,
          fullName,
          nickname,
          nipUnit,
          unitKerja,
          jabatan,
          phone,
          gender,
          birthDate,
          citizenship,
          educationLevel: '',
          educationMajor: '',
          educationInstitution: '',
          graduationYear: '',
          address,
          province,
          city,
          district,
          subdistrict,
          socialLinks: { ...EMPTY_SOCIAL_LINKS },
        });
        if (!result.success) {
          setErrorMessage(result.message);
        } else if (result.needsEmailConfirmation) {
          setSuccessMessage(result.message);
          setView('signin');
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderHeadingTitle = (): string => {
    switch (activeView) {
      case 'signin':
        return 'Masuk ke Akun';
      case 'signup':
        return 'Daftar Pemustaka Baru';
      case 'forgot':
        return 'Lupa Kata Sandi?';
      case 'verify_otp':
        return 'Verifikasi Kode OTP Email';
      case 'reset_password':
        return 'Buat Kata Sandi Baru';
    }
  };

  const renderHeadingSubtitle = (): string => {
    switch (activeView) {
      case 'signin':
        return 'Masukkan email dan kata sandi Anda untuk mengakses repositori dan layanan perpustakaan.';
      case 'signup':
        return 'Lengkapi formulir biodata pribadi terlebih dahulu untuk membuat akun RepoBIG.';
      case 'forgot':
        return 'Masukkan email terdaftar Anda untuk mengirim kode OTP reset kata sandi.';
      case 'verify_otp':
        return 'Masukkan kode OTP dari kotak masuk email Anda untuk diarahkan ke penggantian kata sandi.';
      case 'reset_password':
        return 'Verifikasi email berhasil. Silakan tentukan kata sandi baru untuk akun Anda.';
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#CFD8E3]">
      <InstitutionalAccentStrip />

      <div className="flex flex-1 items-center justify-center p-4 sm:p-6 lg:p-8">
        <div className="grid w-full max-w-[1100px] overflow-hidden rounded-2xl border border-[#AEBFD2] bg-[#E4EBF2] shadow-lg lg:grid-cols-12">
          {/* Left Panel: Auth & Recovery Forms */}
          <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-7">
            <div>
              {/* Header with Large Perpustakaan BIG logo on left & BIG logo on right */}
              <header className="flex items-center justify-between gap-4 border-b border-[#AEBFD2] pb-5">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-[#AEBFD2] bg-[#EBF0F6] p-1.5 shadow-xs">
                    <img
                      src={logoLibBig}
                      alt="Logo Perpustakaan Badan Informasi Geospasial"
                      className="h-full w-full object-contain mix-blend-multiply"
                    />
                  </div>
                  <div>
                    <div className="text-xl font-bold tracking-tight text-[#0B4F9E]">
                      Repo<span className="text-[#1E1E1E]">BIG</span>
                    </div>
                    <div className="text-xs font-medium text-[#4F5D6B]">
                      Perpustakaan PKIG • BIG
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 rounded-lg border border-[#AEBFD2] bg-[#EBF0F6] px-2.5 py-1.5">
                  <img
                    src={logoBig}
                    alt="Logo Badan Informasi Geospasial"
                    className="h-9 w-auto object-contain"
                  />
                </div>
              </header>

              {/* Top navigation / connection status row */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                {activeView === 'signin' ? (
                  <button
                    type="button"
                    onClick={enterOfflineUserMode}
                    className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#0B4F9E] hover:underline"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>Buka Katalog Offline (Tanpa Login)</span>
                  </button>
                ) : activeView === 'reset_password' ? (
                  <button
                    type="button"
                    onClick={() => void cancelPasswordRecovery().then(() => switchView('signin'))}
                    className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#0B4F9E] hover:underline"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Batalkan &amp; Kembali ke Masuk</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => switchView(activeView === 'verify_otp' ? 'forgot' : 'signin')}
                    className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#0B4F9E] hover:underline"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>
                      {activeView === 'verify_otp'
                        ? 'Ubah Alamat Email'
                        : 'Kembali ke Halaman Masuk'}
                    </span>
                  </button>
                )}

                <span
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
                    isOnline
                      ? 'border-[#9ED0AC] bg-[#DCEFE2] text-[#1A6B33]'
                      : 'border-[#E6BD74] bg-[#F7EBD3] text-[#834E08]'
                  )}
                >
                  {isOnline ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
                  {isOnline ? 'Online' : 'Offline'}
                </span>
              </div>

              {/* View Heading */}
              <div className="mt-5">
                <h1 className="text-2xl font-bold text-[#1E1E1E]">{renderHeadingTitle()}</h1>
                <p className="mt-1 text-sm text-[#3B4754]">{renderHeadingSubtitle()}</p>
              </div>

              {/* Security & Config Alerts */}
              {securityLogoutReason === 'double_login' ? (
                <div className="mt-4 space-y-2.5 rounded-lg border border-[#E6BD74] bg-[#F7EBD3] p-3.5 text-xs text-[#834E08]">
                  <div className="flex items-start gap-2">
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
                    <div className="flex-1 space-y-1">
                      <div className="font-bold">Login Dibatalkan: Terdeteksi Perangkat Lain</div>
                      <p className="leading-relaxed">
                        Akun ini terdeteksi masuk pada perangkat lain. Sesi pada perangkat ini telah
                        dikeluarkan otomatis.{' '}
                        <strong>Disarankan untuk segera mengubah kata sandi Anda.</strong>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={clearSecurityLogoutReason}
                      className="cursor-pointer text-xs font-bold text-[#834E08] hover:underline"
                      aria-label="Tutup peringatan"
                    >
                      ✕
                    </button>
                  </div>
                  <div className="pl-6">
                    <button
                      type="button"
                      onClick={() => switchView('forgot')}
                      className="cursor-pointer font-semibold text-[#0B4F9E] underline hover:no-underline"
                    >
                      Reset Kata Sandi via Kode OTP Email
                    </button>
                  </div>
                </div>
              ) : null}

              {securityLogoutReason === 'inactivity_14d' ? (
                <div className="mt-4 flex items-start gap-2 rounded-lg border border-[#E6BD74] bg-[#F7EBD3] p-3 text-xs text-[#834E08]">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0" />
                  <div className="space-y-1">
                    <div className="font-bold">Sesi Berakhir (Tidak Aktif 14 Hari)</div>
                    <p>Silakan masuk kembali untuk melanjutkan aktivitas Anda.</p>
                  </div>
                </div>
              ) : null}

              {!isSupabaseReady ? (
                <div className="mt-4 rounded-lg border border-[#E6BD74] bg-[#F7EBD3] p-3 text-xs text-[#834E08]">
                  Konfigurasi Supabase belum diisi pada file <code className="font-mono">.env</code>.
                  Gunakan <strong>Buka Katalog Offline</strong> di atas untuk membaca koleksi lokal.
                </div>
              ) : null}

              {passwordResetNotice && activeView === 'signin' ? (
                <div className="mt-4 flex items-start gap-2 rounded-lg border border-[#9ED0AC] bg-[#DCEFE2] p-3 text-xs text-[#1A6B33]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{passwordResetNotice}</span>
                </div>
              ) : null}

              {errorMessage ? (
                <div className="mt-4 flex items-start gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#B91C1C]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              ) : null}

              {successMessage ? (
                <div className="mt-4 flex items-start gap-2 rounded-lg border border-[#9ED0AC] bg-[#DCEFE2] p-3 text-xs text-[#1A6B33]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{successMessage}</span>
                </div>
              ) : null}

              {/* Live OTP Cooldown Countdown Card */}
              {(activeView === 'forgot' || activeView === 'verify_otp') &&
              otpStatus.isCooldownActive ? (
                <div className="mt-4 rounded-lg border border-[#96B8E2] bg-[#D0E2F7] p-4 text-xs text-[#1E1E1E]">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 font-bold text-[#0B4F9E]">
                      <Clock className="h-4 w-4 shrink-0" />
                      <span>Menunggu Jeda Pengiriman OTP Selanjutnya</span>
                    </div>
                    <span className="rounded-md border border-[#96B8E2] bg-[#EBF0F6] px-2.5 py-1 font-mono text-sm font-bold tabular-nums text-[#0B4F9E]">
                      {formatCountdownMmSs(otpStatus.cooldownRemainingSeconds)}
                    </span>
                  </div>
                  <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#B9CEE8]">
                    <div
                      className="h-full rounded-full bg-[#0B4F9E] transition-all duration-500"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.max(
                            0,
                            Math.round(
                              (otpStatus.cooldownRemainingSeconds /
                                otpStatus.cooldownTotalSeconds) *
                                100
                            )
                          )
                        )}%`,
                      }}
                    />
                  </div>
                  <p className="mt-2 text-[11px] text-[#3B4754]">
                    {otpStatus.attemptsUsed >= otpStatus.maxAttempts
                      ? 'Percobaan ke-3 (terakhir) telah digunakan. Permintaan ke-4 akan mengunci reset selama 24 jam.'
                      : `Percobaan ke-${otpStatus.attemptsUsed} dari ${otpStatus.maxAttempts} selesai. Anda dapat mengirim OTP ke-${
                          otpStatus.attemptsUsed + 1
                        } setelah waktu tunggu berakhir.`}
                  </p>
                </div>
              ) : null}

              {/* 24-hour Lockout Alert during Forgot / Verify OTP */}
              {(activeView === 'forgot' || activeView === 'verify_otp') &&
              otpStatus.isLocked24h ? (
                <div className="mt-4 space-y-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-4 text-xs text-[#991B1B]">
                  <div className="flex items-start gap-2">
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#B91C1C]" />
                    <div className="space-y-1">
                      <div className="font-bold">
                        Reset Kata Sandi Diblokir Sementara (24 Jam)
                      </div>
                      <p>
                        Percobaan pengiriman OTP sudah melebihi batas 3 kali. Anda dapat mencoba
                        kembali dalam{' '}
                        <span className="font-mono font-bold">
                          {formatLockoutDuration(otpStatus.lockRemainingSeconds)}
                        </span>{' '}
                        atau langsung menghubungi Admin Perpustakaan PKIG BIG.
                      </p>
                    </div>
                  </div>
                </div>
              ) : null}

              {/* Main Form */}
              <form onSubmit={(event) => void handleSubmit(event)} className="mt-5 space-y-4">
                {activeView === 'signup' ? (
                  <div className="max-h-[340px] space-y-3 overflow-y-auto rounded-lg border border-[#AEBFD2] bg-[#D8E2EC] p-4">
                    <div className="border-b border-[#AEBFD2] pb-2">
                      <div className="text-xs font-bold uppercase tracking-wide text-[#0B4F9E]">
                        1. Formulir Biodata Pribadi (Wajib Diisi)
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="login-fullname"
                          className="mb-1 block text-xs font-semibold text-[#1E1E1E]"
                        >
                          Nama Lengkap <span className="text-[#B91C1C]">*</span>
                        </label>
                        <input
                          id="login-fullname"
                          type="text"
                          required
                          value={fullName}
                          onChange={(event) => setFullName(event.target.value)}
                          placeholder="Contoh: Budi Santoso"
                          className={INPUT_CLASS_NAME}
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="login-nickname"
                          className="mb-1 block text-xs font-semibold text-[#1E1E1E]"
                        >
                          Nama Panggilan
                        </label>
                        <input
                          id="login-nickname"
                          type="text"
                          value={nickname}
                          onChange={(event) => setNickname(event.target.value)}
                          placeholder="Contoh: Budi"
                          className={INPUT_CLASS_NAME}
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="login-nip"
                          className="mb-1 block text-xs font-semibold text-[#1E1E1E]"
                        >
                          NIP / ID Pegawai
                        </label>
                        <input
                          id="login-nip"
                          type="text"
                          value={nipUnit}
                          onChange={(event) => setNipUnit(event.target.value)}
                          placeholder="Contoh: 198501012010011001"
                          className={cn(INPUT_CLASS_NAME, 'font-mono')}
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="login-unit"
                          className="mb-1 block text-xs font-semibold text-[#1E1E1E]"
                        >
                          Unit Kerja / Instansi <span className="text-[#B91C1C]">*</span>
                        </label>
                        <input
                          id="login-unit"
                          type="text"
                          required
                          value={unitKerja}
                          onChange={(event) => setUnitKerja(event.target.value)}
                          placeholder="Contoh: PKIG BIG"
                          className={INPUT_CLASS_NAME}
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="login-jabatan"
                          className="mb-1 block text-xs font-semibold text-[#1E1E1E]"
                        >
                          Jabatan / Status <span className="text-[#B91C1C]">*</span>
                        </label>
                        <input
                          id="login-jabatan"
                          type="text"
                          required
                          value={jabatan}
                          onChange={(event) => setJabatan(event.target.value)}
                          placeholder="Contoh: Pustakawan / Staf"
                          className={INPUT_CLASS_NAME}
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="login-phone"
                          className="mb-1 block text-xs font-semibold text-[#1E1E1E]"
                        >
                          No. Telepon / WA <span className="text-[#B91C1C]">*</span>
                        </label>
                        <input
                          id="login-phone"
                          type="tel"
                          required
                          value={phone}
                          onChange={(event) => setPhone(event.target.value)}
                          placeholder="Contoh: 081234567890"
                          className={cn(INPUT_CLASS_NAME, 'font-mono')}
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="login-gender"
                          className="mb-1 block text-xs font-semibold text-[#1E1E1E]"
                        >
                          Jenis Kelamin <span className="text-[#B91C1C]">*</span>
                        </label>
                        <select
                          id="login-gender"
                          required
                          value={gender}
                          onChange={(event) => setGender(event.target.value as UserGender)}
                          className={INPUT_CLASS_NAME}
                        >
                          <option value="">-- Pilih --</option>
                          <option value="Laki-laki">Laki-laki</option>
                          <option value="Perempuan">Perempuan</option>
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="login-birthdate"
                          className="mb-1 block text-xs font-semibold text-[#1E1E1E]"
                        >
                          Tanggal Lahir
                        </label>
                        <input
                          id="login-birthdate"
                          type="date"
                          value={birthDate}
                          onChange={(event) => setBirthDate(event.target.value)}
                          className={INPUT_CLASS_NAME}
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="login-citizenship"
                          className="mb-1 block text-xs font-semibold text-[#1E1E1E]"
                        >
                          Status Kewarganegaraan <span className="text-[#B91C1C]">*</span>
                        </label>
                        <select
                          id="login-citizenship"
                          required
                          value={citizenship}
                          onChange={(event) =>
                            setCitizenship(event.target.value as CitizenshipStatus)
                          }
                          className={INPUT_CLASS_NAME}
                        >
                          <option value="WNI">WNI</option>
                          <option value="WNA">WNA</option>
                        </select>
                      </div>

                      <div className="sm:col-span-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <IndonesiaRegionFields
                          idPrefix="login"
                          province={province}
                          city={city}
                          district={district}
                          subdistrict={subdistrict}
                          required={true}
                          onChange={(next) => {
                            setProvince(next.province);
                            setCity(next.city);
                            setDistrict(next.district);
                            setSubdistrict(next.subdistrict);
                          }}
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label
                          htmlFor="login-address"
                          className="mb-1 block text-xs font-semibold text-[#1E1E1E]"
                        >
                          Alamat Lengkap <span className="text-[#B91C1C]">*</span>
                        </label>
                        <textarea
                          id="login-address"
                          rows={2}
                          required
                          value={address}
                          onChange={(event) => setAddress(event.target.value)}
                          placeholder="Contoh: Jl. Raya Jakarta-Bogor Km. 46 No. 12"
                          className={TEXTAREA_CLASS_NAME}
                        />
                      </div>
                    </div>
                  </div>
                ) : null}

                {activeView === 'reset_password' ? (
                  <>
                    <div className="rounded-lg border border-[#AEBFD2] bg-[#D8E2EC] px-3.5 py-2.5 text-xs text-[#3B4754]">
                      Akun terverifikasi:{' '}
                      <span className="font-bold text-[#1E1E1E]">
                        {effectiveTargetEmail || 'Akun Pemulihan'}
                      </span>
                    </div>

                    <div>
                      <label
                        htmlFor="reset-new-password"
                        className="mb-1.5 block text-[13px] font-semibold text-[#1E1E1E]"
                      >
                        Kata Sandi Baru <span className="text-[#B91C1C]">*</span>
                      </label>
                      <div className="relative">
                        <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4F5D6B]" />
                        <input
                          id="reset-new-password"
                          type={showNewPassword ? 'text' : 'password'}
                          required
                          minLength={6}
                          value={newPassword}
                          onChange={(event) => setNewPassword(event.target.value)}
                          placeholder="Minimal 6 karakter"
                          className={cn(INPUT_CLASS_NAME, 'pl-9 pr-10')}
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPassword((prev) => !prev)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded p-1 text-[#4F5D6B] hover:bg-[#CFD9E5] hover:text-[#1E1E1E]"
                          aria-label={showNewPassword ? 'Sembunyikan sandi' : 'Lihat sandi'}
                        >
                          {showNewPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="reset-confirm-password"
                        className="mb-1.5 block text-[13px] font-semibold text-[#1E1E1E]"
                      >
                        Konfirmasi Kata Sandi Baru <span className="text-[#B91C1C]">*</span>
                      </label>
                      <div className="relative">
                        <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4F5D6B]" />
                        <input
                          id="reset-confirm-password"
                          type={showConfirmPassword ? 'text' : 'password'}
                          required
                          minLength={6}
                          value={confirmNewPassword}
                          onChange={(event) => setConfirmNewPassword(event.target.value)}
                          placeholder="Ulangi kata sandi baru"
                          className={cn(INPUT_CLASS_NAME, 'pl-9 pr-10')}
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword((prev) => !prev)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded p-1 text-[#4F5D6B] hover:bg-[#CFD9E5] hover:text-[#1E1E1E]"
                          aria-label={
                            showConfirmPassword ? 'Sembunyikan konfirmasi' : 'Lihat konfirmasi'
                          }
                        >
                          {showConfirmPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                      {confirmNewPassword && newPassword !== confirmNewPassword ? (
                        <p className="mt-1 text-xs font-medium text-[#B91C1C]">
                          Konfirmasi kata sandi belum cocok.
                        </p>
                      ) : null}
                    </div>

                    <Button
                      type="submit"
                      variant="primary"
                      className="h-10.5 w-full text-sm font-semibold"
                      disabled={isSubmitting}
                      icon={<KeyRound className="h-4 w-4" />}
                    >
                      {isSubmitting ? 'Menyimpan Kata Sandi...' : 'Simpan Kata Sandi Baru'}
                    </Button>
                  </>
                ) : activeView === 'verify_otp' ? (
                  <>
                    <div className="rounded-lg border border-[#AEBFD2] bg-[#D8E2EC] p-3.5 text-xs text-[#3B4754]">
                      <div>
                        Email tujuan:{' '}
                        <span className="font-bold text-[#1E1E1E]">{effectiveTargetEmail}</span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#4F5D6B]">
                        <span>
                          Percobaan OTP:{' '}
                          <strong className="text-[#1E1E1E]">
                            {Math.min(otpStatus.attemptsUsed, otpStatus.maxAttempts)} dari{' '}
                            {otpStatus.maxAttempts}
                          </strong>
                        </span>
                        {otpStatus.isFinalAttemptWarning ? (
                          <span className="font-semibold text-[#834E08]">
                            Ini percobaan terakhir sebelum blokir 24 jam
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="reset-otp-code"
                        className="mb-1.5 block text-[13px] font-semibold text-[#1E1E1E]"
                      >
                        Kode OTP dari Email <span className="text-[#B91C1C]">*</span>
                      </label>
                      <input
                        id="reset-otp-code"
                        type="text"
                        inputMode="numeric"
                        required
                        value={otpCode}
                        onChange={(event) => setOtpCode(event.target.value)}
                        placeholder="Masukkan 6–8 digit kode OTP"
                        className={cn(
                          INPUT_CLASS_NAME,
                          'h-11 text-center font-mono text-base tracking-widest'
                        )}
                      />
                    </div>

                    <Button
                      type="submit"
                      variant="primary"
                      className="h-10.5 w-full text-sm font-semibold"
                      disabled={isSubmitting || !isSupabaseReady}
                      icon={<CheckCircle2 className="h-4 w-4" />}
                    >
                      {isSubmitting
                        ? 'Memverifikasi OTP...'
                        : 'Verifikasi OTP & Ganti Kata Sandi'}
                    </Button>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                      <Button
                        type="button"
                        variant="outline"
                        disabled={
                          isSendingReset ||
                          otpStatus.isCooldownActive ||
                          otpStatus.isLocked24h
                        }
                        onClick={() => void handleRequestResetOtp()}
                        icon={<RefreshCw className={cn('h-3.5 w-3.5', isSendingReset && 'animate-spin')} />}
                        className="h-9 text-xs"
                      >
                        {otpStatus.isLocked24h
                          ? 'Terkunci 24 Jam'
                          : otpStatus.isCooldownActive
                            ? `Kirim Ulang OTP (${formatCountdownMmSs(otpStatus.cooldownRemainingSeconds)})`
                            : otpStatus.attemptsUsed >= otpStatus.maxAttempts
                              ? 'Kirim Ulang OTP (Batas Tercapai)'
                              : 'Kirim Ulang Kode OTP'}
                      </Button>

                      <button
                        type="button"
                        onClick={() => setShowContactAdmin((prev) => !prev)}
                        className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-[#0B4F9E] hover:underline"
                      >
                        <Headphones className="h-3.5 w-3.5" />
                        <span>Hubungi Admin</span>
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    {activeView === 'signin' && recentAccounts.length > 0 ? (
                      <div className="space-y-2 rounded-lg border border-[#AEBFD2] bg-[#D8E2EC]/70 p-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold uppercase tracking-wide text-[#2C3744]">
                            Akun Pernah Masuk
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setEmail('');
                              setPassword('');
                              setErrorMessage(null);
                              document.getElementById('login-email')?.focus();
                            }}
                            className="cursor-pointer text-[11px] font-semibold text-[#0B4F9E] hover:underline"
                          >
                            Gunakan Akun Lain
                          </button>
                        </div>
                        <div className="space-y-1.5">
                          {recentAccounts.map((acc) => {
                            const isSelected = email.trim().toLowerCase() === acc.email.toLowerCase();
                            const initials = (acc.fullName || acc.email)
                              .trim()
                              .slice(0, 2)
                              .toUpperCase();
                            return (
                              <div
                                key={acc.email}
                                className={cn(
                                  'flex items-center justify-between gap-2 rounded-md border px-2.5 py-2 transition-colors',
                                  isSelected
                                    ? 'border-[#0B4F9E] bg-[#EFF6FF]'
                                    : 'border-[#AEBFD2] bg-white/80 hover:bg-white'
                                )}
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEmail(acc.email);
                                    setPassword('');
                                    setRememberPassword(false);
                                    setErrorMessage(null);
                                    if (window.repoig?.credentials?.get) {
                                      void window.repoig.credentials.get(acc.email).then((res) => {
                                        if (res.success && res.data) {
                                          setPassword(res.data);
                                          setRememberPassword(true);
                                        }
                                      });
                                    }
                                    document.getElementById('login-password')?.focus();
                                  }}
                                  className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left"
                                >
                                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#083A75] text-[11px] font-bold text-white">
                                    {initials}
                                  </span>
                                  <span className="min-w-0 flex-1">
                                    <span className="block truncate text-xs font-semibold text-[#1E1E1E]">
                                      {acc.fullName || acc.email}
                                    </span>
                                    <span className="block truncate text-[11px] text-[#5F6B7A]">
                                      {acc.email}
                                    </span>
                                  </span>
                                  <Badge
                                    tone={
                                      acc.role === 'super_admin'
                                        ? 'KARYA_STAF'
                                        : acc.role === 'admin'
                                          ? 'PETA'
                                          : 'neutral'
                                    }
                                    className="shrink-0 whitespace-nowrap"
                                  >
                                    {acc.role === 'super_admin'
                                      ? 'Super Admin'
                                      : acc.role === 'admin'
                                        ? 'Admin'
                                        : 'User'}
                                  </Badge>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRecentAccounts(removeRecentAccount(acc.email));
                                    if (window.repoig?.credentials?.remove) {
                                      void window.repoig.credentials.remove(acc.email);
                                    }
                                  }}
                                  className="cursor-pointer rounded p-1 text-[#64748B] hover:bg-[#E2E8F0] hover:text-[#B91C1C]"
                                  title="Hapus dari daftar rekomendasi"
                                  aria-label={`Hapus ${acc.email} dari rekomendasi`}
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ) : null}

                    <div>
                      <label
                        htmlFor="login-email"
                        className="mb-1.5 block text-[13px] font-semibold text-[#1E1E1E]"
                      >
                        Alamat Email <span className="text-[#B91C1C]">*</span>
                      </label>
                      <div className="relative">
                        <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4F5D6B]" />
                        <input
                          id="login-email"
                          type="email"
                          required
                          value={email}
                          onChange={(event) => setEmail(event.target.value)}
                          placeholder="nama@big.go.id"
                          className={cn(INPUT_CLASS_NAME, 'pl-9')}
                        />
                      </div>
                    </div>

                    {activeView === 'forgot' ? (
                      <div className="space-y-3">
                        <div className="rounded-lg border border-[#AEBFD2] bg-[#D8E2EC] p-3.5 text-xs text-[#3B4754]">
                          <div className="font-semibold text-[#1E1E1E]">
                            Ketentuan Pengiriman Kode OTP:
                          </div>
                          <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[11px] text-[#4F5D6B]">
                            <li>Percobaan ke-1: jeda tunggu 5 menit (05:00)</li>
                            <li>Percobaan ke-2: jeda tunggu 5 menit (05:00)</li>
                            <li>Percobaan ke-3 (terakhir): jeda tunggu 5 menit (05:00)</li>
                            <li>Percobaan ke-4: reset diblokir selama 24 jam</li>
                          </ul>
                          {otpStatus.attemptsUsed > 0 && !otpStatus.isLocked24h ? (
                            <div className="mt-2 font-semibold text-[#0B4F9E]">
                              Status saat ini: Percobaan ke-{otpStatus.attemptsUsed} dari{' '}
                              {otpStatus.maxAttempts}
                              {otpStatus.isCooldownActive
                                ? ` • Tunggu ${formatCountdownMmSs(otpStatus.cooldownRemainingSeconds)}`
                                : ''}
                            </div>
                          ) : null}
                        </div>

                        <Button
                          type="submit"
                          variant="primary"
                          className="h-10.5 w-full text-sm font-semibold"
                          disabled={
                            isSendingReset ||
                            !isSupabaseReady ||
                            otpStatus.isCooldownActive ||
                            otpStatus.isLocked24h
                          }
                          icon={<KeyRound className="h-4 w-4" />}
                        >
                          {isSendingReset
                            ? 'Mengirim Kode OTP...'
                            : otpStatus.isLocked24h
                              ? 'Terkunci 24 Jam (Hubungi Admin)'
                              : otpStatus.isCooldownActive
                                ? `Tunggu (${formatCountdownMmSs(otpStatus.cooldownRemainingSeconds)})`
                                : 'Kirim Kode OTP ke Email'}
                        </Button>

                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          {otpStatus.attemptsUsed > 0 && !otpStatus.isLocked24h ? (
                            <button
                              type="button"
                              onClick={() => switchView('verify_otp')}
                              className="cursor-pointer font-semibold text-[#0B4F9E] hover:underline"
                            >
                              Sudah punya kode OTP? Masukkan kode →
                            </button>
                          ) : (
                            <span />
                          )}

                          <button
                            type="button"
                            onClick={() => setShowContactAdmin((prev) => !prev)}
                            className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-[#0B4F9E] hover:underline"
                          >
                            <Headphones className="h-3.5 w-3.5" />
                            <span>Atau Hubungi Admin</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div>
                          <div className="mb-1.5 flex items-center justify-between">
                            <label
                              htmlFor="login-password"
                              className="block text-[13px] font-semibold text-[#1E1E1E]"
                            >
                              Kata Sandi <span className="text-[#B91C1C]">*</span>
                            </label>
                            {activeView === 'signin' ? (
                              <button
                                type="button"
                                onClick={() => switchView('forgot')}
                                className="cursor-pointer text-xs font-semibold text-[#0B4F9E] hover:underline"
                              >
                                Lupa Kata Sandi?
                              </button>
                            ) : null}
                          </div>
                          <div className="relative">
                            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4F5D6B]" />
                            <input
                              id="login-password"
                              type={showPassword ? 'text' : 'password'}
                              required
                              minLength={6}
                              value={password}
                              onChange={(event) => setPassword(event.target.value)}
                              placeholder="Minimal 6 karakter"
                              className={cn(INPUT_CLASS_NAME, 'pl-9 pr-10')}
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword((prev) => !prev)}
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded p-1 text-[#4F5D6B] hover:bg-[#CFD9E5] hover:text-[#1E1E1E]"
                              aria-label={
                                showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'
                              }
                              title={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                            >
                              {showPassword ? (
                                <EyeOff className="h-4 w-4" />
                              ) : (
                                <Eye className="h-4 w-4" />
                              )}
                            </button>
                          </div>
                        </div>

                        {activeView === 'signin' ? (
                          <label className="flex cursor-pointer items-center gap-2 text-xs text-[#334155]">
                            <input
                              type="checkbox"
                              checked={rememberPassword}
                              onChange={(event) => setRememberPassword(event.target.checked)}
                              className="h-4 w-4 rounded border-[#AEBFD2] text-[#0B4F9E] focus:ring-[#0B4F9E]"
                            />
                            <span>
                              Ingat kata sandi di perangkat ini (terenkripsi oleh Windows)
                            </span>
                          </label>
                        ) : null}

                        <Button
                          type="submit"
                          variant="primary"
                          className="h-10.5 w-full text-sm font-semibold"
                          disabled={isSubmitting || !isSupabaseReady}
                          icon={
                            activeView === 'signin' ? (
                              <LogIn className="h-4 w-4" />
                            ) : (
                              <UserPlus className="h-4 w-4" />
                            )
                          }
                        >
                          {isSubmitting
                            ? 'Memproses...'
                            : activeView === 'signin'
                              ? 'Masuk Sekarang'
                              : 'Simpan Biodata & Daftar Akun'}
                        </Button>
                      </>
                    )}
                  </>
                )}

                {/* Contact Admin Help Card */}
                {showContactAdmin && (activeView === 'forgot' || activeView === 'verify_otp') ? (
                  <div className="rounded-lg border border-[#96B8E2] bg-[#D5DFE9] p-4 text-xs text-[#1E1E1E]">
                    <div className="flex items-center gap-2 font-bold text-[#0B4F9E]">
                      <Headphones className="h-4 w-4" />
                      <span>Bantuan Admin Perpustakaan PKIG BIG</span>
                    </div>
                    <p className="mt-1.5 leading-relaxed text-[#3B4754]">
                      Jika kode OTP tidak masuk atau batas percobaan 24 jam aktif, silakan hubungi
                      Pustakawan / Admin PKIG BIG secara langsung di meja layanan perpustakaan
                      atau kirimkan data akun Anda untuk pemulihan manual.
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => void handleCopyAdminHelp()}
                        icon={<ClipboardCopy className="h-3.5 w-3.5" />}
                        className="h-8.5 px-3 text-xs"
                      >
                        {copiedAdminHelp
                          ? 'Info Permintaan Tersalin!'
                          : 'Salin Info Permintaan ke Admin'}
                      </Button>
                    </div>
                  </div>
                ) : null}
              </form>
            </div>

            {/* Bottom view switch */}
            {activeView !== 'reset_password' ? (
              <div className="mt-6 border-t border-[#AEBFD2] pt-4 text-center text-xs text-[#3B4754]">
                {activeView === 'signin' ? (
                  <>
                    Belum memiliki akun?{' '}
                    <button
                      type="button"
                      onClick={() => switchView('signup')}
                      className="cursor-pointer font-bold text-[#0B4F9E] hover:underline"
                    >
                      Daftar Pemustaka Baru
                    </button>
                  </>
                ) : (
                  <>
                    Sudah memiliki akun terdaftar?{' '}
                    <button
                      type="button"
                      onClick={() => switchView('signin')}
                      className="cursor-pointer font-bold text-[#0B4F9E] hover:underline"
                    >
                      Masuk Sekarang
                    </button>
                  </>
                )}
              </div>
            ) : null}
          </div>

          {/* Right Panel: Institutional Showcase (Deep BIG Blue) */}
          <div className="hidden flex-col justify-between bg-[#083A75] p-8 text-[#F1F5F9] lg:col-span-5 lg:flex">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-widest text-[#0095D9]">
                Repositori Informasi Geospasial
              </div>
              <h2 className="mt-2 text-2xl font-bold leading-snug text-[#F1F5F9]">
                Akses Pustaka Terlindungi
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#BFD6F2]">
                Masuk dengan akun terdaftar untuk menelusuri peta kartografi, terbitan seri BIG,
                karya ilmiah staf, dan e-book open access Perpustakaan PKIG BIG.
              </p>
            </div>

            {/* Large Perpustakaan BIG Emblem in center */}
            <div className="my-8 flex flex-col items-center justify-center">
              <div className="relative flex h-44 w-44 items-center justify-center rounded-2xl border-2 border-[#3884D8]/50 bg-[#E4EBF2] p-3 shadow-md">
                <img
                  src={logoLibBig}
                  alt="Logo Perpustakaan BIG"
                  className="h-full w-full object-contain mix-blend-multiply"
                />
              </div>
              <div className="mt-3 text-xs font-semibold tracking-wide text-[#F5A623]">
                PERPUSTAKAAN PKIG • BADAN INFORMASI GEOSPASIAL
              </div>
            </div>

            <div className="divide-y divide-[#17559E] border-t border-[#17559E]">
              <div className="flex items-start gap-3 py-3">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#F5A623]" />
                <div>
                  <div className="text-xs font-bold text-[#F1F5F9]">Katalog Terproteksi</div>
                  <div className="text-[11px] text-[#BFD6F2]">
                    Sesi akun terlindungi dan tercatat dalam log audit lokal.
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3 py-3">
                <Layers className="mt-0.5 h-4 w-4 shrink-0 text-[#0095D9]" />
                <div>
                  <div className="text-xs font-bold text-[#F1F5F9]">4 Pilar Koleksi BIG</div>
                  <div className="text-[11px] text-[#BFD6F2]">
                    Peta Kartografi, Seri BIG, Karya Staf, &amp; E-Book Open Access.
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3 pt-3">
                <Award className="mt-0.5 h-4 w-4 shrink-0 text-[#2EB85C]" />
                <div>
                  <div className="text-xs font-bold text-[#F1F5F9]">Klasifikasi DDC &amp; RDA</div>
                  <div className="text-[11px] text-[#BFD6F2]">
                    Terstruktur rapi dan siap cetak label nomor panggil + QR Code.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
