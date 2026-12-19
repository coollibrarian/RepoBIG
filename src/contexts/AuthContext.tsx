import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { isSupabaseConfigured, supabase } from '@/lib/supabaseClient';
import {
  fetchUserProfile,
  registerDeviceSession,
  requestPasswordReset,
  signInWithEmail,
  signOutFromSupabase,
  signUpWithEmail,
  touchUserActivity,
  updateOwnBiodata,
  updateUserPassword,
  verifyPasswordResetOtp,
} from '@/services/authService';
import { clearResetOtpState } from '@/utils/resetOtpRateLimit';
import { isDoubleLoginDetected, isInactiveOverLimit } from '@/utils/sessionSecurity';
import { saveRecentAccount } from '@/utils/recentAccounts';
import { EMPTY_SOCIAL_LINKS } from '@/utils/socialLinks';
import type { ReactElement, ReactNode } from 'react';
import type { AuthActionResult } from '@/services/authService';
import type {
  AuthStatus,
  SecurityLogoutReason,
  SignInInput,
  SignUpInput,
  UserBiodata,
  UserProfile,
  UserRole,
} from '@/types/auth';

const CACHED_PROFILE_KEY = 'repoig_cached_user_profile_v1';
const SESSION_TOKEN_KEY = 'repoig_session_token_v1';
const LAST_ACTIVE_KEY = 'repoig_last_active_at_v1';
const ACTIVITY_THROTTLE_MS = 5 * 60 * 1000;
const SESSION_POLL_INTERVAL_MS = 30 * 1000;

interface AuthContextValue {
  status: AuthStatus;
  profile: UserProfile | null;
  effectiveRole: UserRole;
  isOnline: boolean;
  isSupabaseReady: boolean;
  securityLogoutReason: SecurityLogoutReason;
  lastAttemptedEmail: string;
  justAuthenticated: boolean;
  isPasswordRecovery: boolean;
  recoveryEmail: string;
  passwordResetNotice: string | null;
  signIn: (input: SignInInput) => Promise<AuthActionResult<UserProfile>>;
  signUp: (input: SignUpInput) => Promise<AuthActionResult<UserProfile>>;
  signOut: () => Promise<void>;
  enterOfflineUserMode: () => void;
  refreshProfile: () => Promise<void>;
  clearSecurityLogoutReason: () => void;
  clearJustAuthenticated: () => void;
  clearPasswordResetNotice: () => void;
  sendPasswordReset: (email: string) => Promise<AuthActionResult<null>>;
  verifyResetOtp: (email: string, token: string) => Promise<AuthActionResult<{ email: string }>>;
  completePasswordReset: (newPassword: string) => Promise<AuthActionResult<null>>;
  cancelPasswordRecovery: () => Promise<void>;
  changePassword: (newPassword: string) => Promise<AuthActionResult<null>>;
  updateBiodata: (biodata: UserBiodata) => Promise<AuthActionResult<UserProfile>>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readCachedProfile(): UserProfile | null {
  try {
    const raw = localStorage.getItem(CACHED_PROFILE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as UserProfile;
    if (parsed && typeof parsed.id === 'string' && typeof parsed.email === 'string') {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function writeCachedProfile(profile: UserProfile | null): void {
  try {
    if (profile) {
      localStorage.setItem(CACHED_PROFILE_KEY, JSON.stringify(profile));
    } else {
      localStorage.removeItem(CACHED_PROFILE_KEY);
    }
  } catch {
    // Ignore localStorage quota/privacy errors.
  }
}

function readLocalSessionToken(): string | null {
  try {
    return localStorage.getItem(SESSION_TOKEN_KEY);
  } catch {
    return null;
  }
}

function writeLocalSessionToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(SESSION_TOKEN_KEY, token);
    } else {
      localStorage.removeItem(SESSION_TOKEN_KEY);
    }
  } catch {
    // Ignore localStorage errors.
  }
}

function readLastActiveAtMs(): number {
  try {
    const raw = localStorage.getItem(LAST_ACTIVE_KEY);
    if (!raw) {
      return 0;
    }
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : 0;
  } catch {
    return 0;
  }
}

function writeLastActiveAtMs(timestampMs: number | null): void {
  try {
    if (timestampMs === null) {
      localStorage.removeItem(LAST_ACTIVE_KEY);
    } else {
      localStorage.setItem(LAST_ACTIVE_KEY, String(timestampMs));
    }
  } catch {
    // Ignore localStorage errors.
  }
}

function generateSessionToken(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export interface AuthProviderProps {
  children: ReactNode;
}

/**
 * Provides persistent Supabase authentication, 14-day inactivity auto-logout,
 * cross-device double-login security detection, and offline User fallback.
 */
export function AuthProvider({ children }: AuthProviderProps): ReactElement {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [securityLogoutReason, setSecurityLogoutReason] = useState<SecurityLogoutReason>(null);
  const [lastAttemptedEmail, setLastAttemptedEmail] = useState('');
  const [justAuthenticated, setJustAuthenticated] = useState(false);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState<boolean>(() => {
    if (typeof window === 'undefined') {
      return false;
    }
    return window.location.hash.includes('type=recovery');
  });
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [passwordResetNotice, setPasswordResetNotice] = useState<string | null>(null);

  const lastActivityTouchRef = useRef<number>(0);
  const isSupabaseReady = isSupabaseConfigured();

  const forceSecurityLogout = useCallback(
    async (reason: Exclude<SecurityLogoutReason, null>, emailHint?: string): Promise<void> => {
      if (emailHint) {
        setLastAttemptedEmail(emailHint);
      }
      await signOutFromSupabase();
      writeCachedProfile(null);
      writeLocalSessionToken(null);
      writeLastActiveAtMs(null);
      setProfile(null);
      setSecurityLogoutReason(reason);
      setStatus('unauthenticated');
      if (typeof window !== 'undefined' && window.repoig?.audit) {
        const auditAction =
          reason === 'double_login'
            ? 'SECURITY_DOUBLE_LOGIN'
            : reason === 'revoked_by_super_admin'
              ? 'SECURITY_SESSION_REVOKED'
              : 'SECURITY_INACTIVITY_14D';
        const auditDetails =
          reason === 'double_login'
            ? 'Sesi dikeluarkan otomatis karena terdeteksi login dari perangkat lain.'
            : reason === 'revoked_by_super_admin'
              ? 'Sesi dicabut paksa oleh Super Admin.'
              : 'Sesi dikeluarkan otomatis karena tidak aktif selama 14 hari.';
        void window.repoig.audit.record({
          action: auditAction,
          actorEmail: emailHint ?? '',
          actorRole: 'user',
          target: 'auth:session',
          details: auditDetails,
        });
      }
    },
    []
  );

  const checkInactivityAndSession = useCallback(
    async (remoteProfile: UserProfile): Promise<boolean> => {
      const localLastActive = readLastActiveAtMs();
      const remoteLastActive = remoteProfile.lastActiveAt
        ? Date.parse(remoteProfile.lastActiveAt)
        : 0;
      const effectiveLastActive = Math.max(localLastActive, remoteLastActive || 0);

      if (isInactiveOverLimit(effectiveLastActive)) {
        await forceSecurityLogout('inactivity_14d', remoteProfile.email);
        return false;
      }

      if (remoteProfile.activeSessionToken === 'REVOKED_BY_SUPER_ADMIN') {
        await forceSecurityLogout('revoked_by_super_admin', remoteProfile.email);
        return false;
      }

      const localToken = readLocalSessionToken();
      if (isDoubleLoginDetected(localToken, remoteProfile.activeSessionToken)) {
        await forceSecurityLogout('double_login', remoteProfile.email);
        return false;
      }

      // If local device has no token yet (e.g., upgraded session), adopt or register one.
      if (!localToken && remoteProfile.activeSessionToken) {
        writeLocalSessionToken(remoteProfile.activeSessionToken);
      }

      return true;
    },
    [forceSecurityLogout]
  );

  const syncSession = useCallback(async (): Promise<void> => {
    if (!supabase) {
      setStatus((prev) => (prev === 'offline_readonly' ? 'offline_readonly' : 'unauthenticated'));
      return;
    }

    try {
      // Explicitly hydrate recovery session from URL hash (#access_token=...&refresh_token=...&type=recovery)
      // so password reset links opened in Chrome or Electron never hit "Auth session missing!".
      let recoveryHashDetected = false;
      if (typeof window !== 'undefined' && window.location.hash.includes('access_token=')) {
        const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
        const accessToken = hashParams.get('access_token');
        const refreshToken = hashParams.get('refresh_token');
        const hashType = hashParams.get('type');
        if (hashType === 'recovery') {
          recoveryHashDetected = true;
          setIsPasswordRecovery(true);
        }
        if (accessToken && refreshToken) {
          const { data: recoveredData, error: setSessionError } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });
          if (!setSessionError && recoveredData.session?.user && hashType === 'recovery') {
            setRecoveryEmail(recoveredData.session.user.email ?? '');
            setJustAuthenticated(false);
            setStatus('unauthenticated');
            return;
          }
        }
      }

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (recoveryHashDetected || (typeof window !== 'undefined' && window.location.hash.includes('type=recovery'))) {
        setIsPasswordRecovery(true);
        if (session?.user?.email) {
          setRecoveryEmail(session.user.email);
        }
        setJustAuthenticated(false);
        setStatus('unauthenticated');
        return;
      }

      if (!session?.user) {
        writeCachedProfile(null);
        writeLocalSessionToken(null);
        writeLastActiveAtMs(null);
        setProfile(null);
        setStatus((prev) =>
          prev === 'offline_readonly' ? 'offline_readonly' : 'unauthenticated'
        );
        return;
      }

      const localLastActive = readLastActiveAtMs();
      if (isInactiveOverLimit(localLastActive)) {
        await forceSecurityLogout('inactivity_14d', session.user.email ?? '');
        return;
      }

      if (typeof navigator !== 'undefined' && navigator.onLine) {
        const result = await fetchUserProfile(
          session.user.id,
          session.user.user_metadata as Record<string, unknown> | undefined,
          session.user.email ?? '',
          session.user.app_metadata as Record<string, unknown> | undefined
        );
        if (result.success && result.data) {
          const isValid = await checkInactivityAndSession(result.data);
          if (!isValid) {
            return;
          }
          setProfile(result.data);
          writeCachedProfile(result.data);
          if (!readLastActiveAtMs()) {
            writeLastActiveAtMs(Date.now());
          }
          setStatus('authenticated');
          return;
        }
      }

      const cached = readCachedProfile();
      if (cached && cached.id === session.user.id) {
        setProfile(cached);
        setStatus('authenticated');
        return;
      }

      const meta = session.user.user_metadata as Record<string, unknown> | undefined;
      const rawSocial =
        meta?.social_links && typeof meta.social_links === 'object'
          ? (meta.social_links as Record<string, unknown>)
          : {};
      const fallbackProfile: UserProfile = {
        id: session.user.id,
        email: session.user.email ?? '',
        fullName: String(meta?.full_name ?? ''),
        nickname: String(meta?.nickname ?? ''),
        nipUnit: String(meta?.nip_unit ?? ''),
        unitKerja: String(meta?.unit_kerja ?? ''),
        jabatan: String(meta?.jabatan ?? ''),
        phone: String(meta?.phone ?? ''),
        gender: meta?.gender === 'Laki-laki' || meta?.gender === 'Perempuan' ? meta.gender : '',
        birthDate: String(meta?.birth_date ?? ''),
        citizenship:
          meta?.citizenship === 'WNI' || meta?.citizenship === 'WNA' ? meta.citizenship : '',
        educationLevel:
          meta?.education_level === 'SMA/SMK' ||
          meta?.education_level === 'D1' ||
          meta?.education_level === 'D2' ||
          meta?.education_level === 'D3' ||
          meta?.education_level === 'D4/S1' ||
          meta?.education_level === 'S2' ||
          meta?.education_level === 'S3' ||
          meta?.education_level === 'Lainnya'
            ? meta.education_level
            : '',
        educationMajor: String(meta?.education_major ?? ''),
        educationInstitution: String(meta?.education_institution ?? ''),
        graduationYear: String(meta?.graduation_year ?? ''),
        address: String(meta?.address ?? ''),
        province: String(meta?.province ?? ''),
        city: String(meta?.city ?? ''),
        district: String(meta?.district ?? ''),
        subdistrict: String(meta?.subdistrict ?? ''),
        socialLinks: {
          ...EMPTY_SOCIAL_LINKS,
          linkedin: typeof rawSocial.linkedin === 'string' ? rawSocial.linkedin : '',
          instagram: typeof rawSocial.instagram === 'string' ? rawSocial.instagram : '',
          facebook: typeof rawSocial.facebook === 'string' ? rawSocial.facebook : '',
          twitterX: typeof rawSocial.twitterX === 'string' ? rawSocial.twitterX : '',
          website: typeof rawSocial.website === 'string' ? rawSocial.website : '',
        },
        role: 'user',
        activeSessionToken: readLocalSessionToken(),
        lastActiveAt: new Date().toISOString(),
        createdAt: session.user.created_at ?? new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      setProfile(fallbackProfile);
      setStatus('authenticated');
    } catch {
      const cached = readCachedProfile();
      if (cached && !isInactiveOverLimit(readLastActiveAtMs())) {
        setProfile(cached);
        setStatus('authenticated');
      } else {
        setStatus('unauthenticated');
      }
    }
  }, [checkInactivityAndSession, forceSecurityLogout]);

  useEffect(() => {
    const handleOnline = (): void => {
      setIsOnline(true);
      void syncSession();
    };
    const handleOffline = (): void => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    void syncSession();

    const authSubscription = supabase?.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true);
        setRecoveryEmail(session?.user?.email ?? '');
        setJustAuthenticated(false);
        return;
      }
      if (event === 'SIGNED_OUT' || !session?.user) {
        writeCachedProfile(null);
        setProfile(null);
        setStatus((prev) =>
          prev === 'offline_readonly' ? 'offline_readonly' : 'unauthenticated'
        );
      } else if (event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
        void syncSession();
      }
    });

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      authSubscription?.data.subscription.unsubscribe();
    };
  }, [syncSession]);

  // Track user activity (throttled every 5 minutes) and enforce 14-day inactivity check.
  useEffect(() => {
    if (status !== 'authenticated' || !profile) {
      return;
    }

    const recordActivity = (): void => {
      const now = Date.now();
      if (now - lastActivityTouchRef.current < ACTIVITY_THROTTLE_MS) {
        return;
      }
      lastActivityTouchRef.current = now;
      writeLastActiveAtMs(now);
      if (isOnline) {
        void touchUserActivity(profile.id);
      }
    };

    window.addEventListener('pointerdown', recordActivity);
    window.addEventListener('keydown', recordActivity);

    const pollTimer = window.setInterval(() => {
      if (isInactiveOverLimit(readLastActiveAtMs())) {
        void forceSecurityLogout('inactivity_14d', profile.email);
        return;
      }
      if (isOnline && supabase) {
        void fetchUserProfile(profile.id).then((res) => {
          if (res.success && res.data) {
            void checkInactivityAndSession(res.data);
          }
        });
      }
    }, SESSION_POLL_INTERVAL_MS);

    // Realtime listener for immediate double-login detection across devices.
    const channel = supabase
      ? supabase
          .channel(`profile-security-${profile.id}`)
          .on(
            'postgres_changes',
            {
              event: 'UPDATE',
              schema: 'public',
              table: 'profiles',
              filter: `id=eq.${profile.id}`,
            },
            (payload) => {
              const nextToken =
                typeof payload.new?.active_session_token === 'string'
                  ? payload.new.active_session_token
                  : null;
              if (nextToken === 'REVOKED_BY_SUPER_ADMIN') {
                void forceSecurityLogout('revoked_by_super_admin', profile.email);
                return;
              }
              if (isDoubleLoginDetected(readLocalSessionToken(), nextToken)) {
                void forceSecurityLogout('double_login', profile.email);
              }
            }
          )
          .subscribe()
      : null;

    return () => {
      window.removeEventListener('pointerdown', recordActivity);
      window.removeEventListener('keydown', recordActivity);
      window.clearInterval(pollTimer);
      if (channel && supabase) {
        void supabase.removeChannel(channel);
      }
    };
  }, [checkInactivityAndSession, forceSecurityLogout, isOnline, profile, status]);

  const signIn = async (input: SignInInput): Promise<AuthActionResult<UserProfile>> => {
    setSecurityLogoutReason(null);
    const result = await signInWithEmail(input);
    if (result.success && result.data) {
      setIsOnline(true);
      const sessionToken = generateSessionToken();
      const nowMs = Date.now();
      writeLocalSessionToken(sessionToken);
      writeLastActiveAtMs(nowMs);
      lastActivityTouchRef.current = nowMs;

      const remoteRegistered = await registerDeviceSession(result.data.id, sessionToken);
      if (!remoteRegistered) {
        writeLocalSessionToken(null);
      }
      const updatedProfile: UserProfile = {
        ...result.data,
        activeSessionToken: remoteRegistered ? sessionToken : null,
        lastActiveAt: new Date(nowMs).toISOString(),
      };
      setProfile(updatedProfile);
      writeCachedProfile(updatedProfile);
      saveRecentAccount({
        email: updatedProfile.email,
        fullName: updatedProfile.fullName,
        role: updatedProfile.role,
      });
      setJustAuthenticated(true);
      setStatus('authenticated');
      if (typeof window !== 'undefined' && window.repoig?.audit) {
        void window.repoig.audit.record({
          action: 'AUTH_LOGIN',
          actorEmail: updatedProfile.email,
          actorRole: updatedProfile.role,
          target: 'auth:signin',
          details: 'Login berhasil.',
        });
      }
      return {
        ...result,
        data: updatedProfile,
      };
    }
    return result;
  };

  const signUp = async (input: SignUpInput): Promise<AuthActionResult<UserProfile>> => {
    setSecurityLogoutReason(null);
    const result = await signUpWithEmail(input);
    if (result.success && result.data) {
      setIsOnline(true);
      const sessionToken = generateSessionToken();
      const nowMs = Date.now();
      writeLocalSessionToken(sessionToken);
      writeLastActiveAtMs(nowMs);
      lastActivityTouchRef.current = nowMs;

      const remoteRegistered = await registerDeviceSession(result.data.id, sessionToken);
      if (!remoteRegistered) {
        writeLocalSessionToken(null);
      }
      const updatedProfile: UserProfile = {
        ...result.data,
        activeSessionToken: remoteRegistered ? sessionToken : null,
        lastActiveAt: new Date(nowMs).toISOString(),
      };
      setProfile(updatedProfile);
      writeCachedProfile(updatedProfile);
      saveRecentAccount({
        email: updatedProfile.email,
        fullName: updatedProfile.fullName,
        role: updatedProfile.role,
      });
      setJustAuthenticated(true);
      setStatus('authenticated');
      if (typeof window !== 'undefined' && window.repoig?.audit) {
        void window.repoig.audit.record({
          action: 'AUTH_LOGIN',
          actorEmail: updatedProfile.email,
          actorRole: updatedProfile.role,
          target: 'auth:signin',
          details: 'Login berhasil.',
        });
      }
      return {
        ...result,
        data: updatedProfile,
      };
    }
    return result;
  };

  const signOut = async (): Promise<void> => {
    const emailBeforeOut = profile?.email ?? '';
    const roleBeforeOut = profile?.role ?? 'user';
    setSecurityLogoutReason(null);
    setJustAuthenticated(false);
    await signOutFromSupabase();
    writeCachedProfile(null);
    writeLocalSessionToken(null);
    writeLastActiveAtMs(null);
    setProfile(null);
    setStatus('unauthenticated');
    if (typeof window !== 'undefined' && window.repoig?.audit && emailBeforeOut) {
      void window.repoig.audit.record({
        action: 'AUTH_LOGOUT',
        actorEmail: emailBeforeOut,
        actorRole: roleBeforeOut,
        target: 'auth:signout',
        details: 'Pengguna keluar secara manual.',
      });
    }
  };

  const enterOfflineUserMode = (): void => {
    setSecurityLogoutReason(null);
    setProfile(null);
    setStatus('offline_readonly');
    if (typeof window !== 'undefined' && window.repoig?.audit) {
      void window.repoig.audit.record({
        action: 'OFFLINE_USER_MODE',
        actorEmail: 'offline-guest',
        actorRole: 'guest',
        target: 'auth:offline',
        details: 'Masuk dalam Mode Baca Offline (Tampilan User).',
      });
    }
  };

  const refreshProfile = async (): Promise<void> => {
    await syncSession();
  };

  const clearSecurityLogoutReason = (): void => {
    setSecurityLogoutReason(null);
  };

  const clearJustAuthenticated = (): void => {
    setJustAuthenticated(false);
  };

  const clearPasswordResetNotice = (): void => {
    setPasswordResetNotice(null);
  };

  const sendPasswordReset = async (resetEmail: string): Promise<AuthActionResult<null>> => {
    return requestPasswordReset(resetEmail);
  };

  const verifyResetOtp = async (
    targetEmail: string,
    token: string
  ): Promise<AuthActionResult<{ email: string }>> => {
    const result = await verifyPasswordResetOtp(targetEmail, token);
    if (result.success && result.data) {
      setIsPasswordRecovery(true);
      setRecoveryEmail(result.data.email);
      setJustAuthenticated(false);
    }
    return result;
  };

  const completePasswordReset = async (
    newPassword: string
  ): Promise<AuthActionResult<null>> => {
    const result = await updateUserPassword(newPassword);
    if (result.success) {
      const resolvedEmail = (recoveryEmail || profile?.email || '').trim();
      if (resolvedEmail) {
        clearResetOtpState(resolvedEmail);
        setLastAttemptedEmail(resolvedEmail);
      }
      if (typeof window !== 'undefined' && window.repoig?.audit) {
        void window.repoig.audit.record({
          action: 'AUTH_PASSWORD_RESET',
          actorEmail: resolvedEmail,
          actorRole: profile?.role ?? 'user',
          target: 'auth:recovery',
          details: 'Kata sandi akun berhasil diatur ulang melalui pemulihan email.',
        });
      }
      await signOutFromSupabase();
      if (typeof window !== 'undefined' && window.location.hash) {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
      writeCachedProfile(null);
      writeLocalSessionToken(null);
      writeLastActiveAtMs(null);
      setProfile(null);
      setIsPasswordRecovery(false);
      setRecoveryEmail('');
      setJustAuthenticated(false);
      setPasswordResetNotice(
        'Kata sandi baru berhasil disimpan. Silakan masuk menggunakan kata sandi baru Anda.'
      );
      setStatus('unauthenticated');
    }
    return result;
  };

  const cancelPasswordRecovery = async (): Promise<void> => {
    await signOutFromSupabase();
    if (typeof window !== 'undefined' && window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    writeCachedProfile(null);
    writeLocalSessionToken(null);
    writeLastActiveAtMs(null);
    setProfile(null);
    setIsPasswordRecovery(false);
    setRecoveryEmail('');
    setJustAuthenticated(false);
    setStatus('unauthenticated');
  };

  const changePassword = async (newPassword: string): Promise<AuthActionResult<null>> => {
    const result = await updateUserPassword(newPassword);
    if (result.success && typeof window !== 'undefined' && window.repoig?.audit) {
      void window.repoig.audit.record({
        action: 'AUTH_PASSWORD_CHANGE',
        actorEmail: profile?.email ?? '',
        actorRole: profile?.role ?? 'user',
        target: 'auth:password',
        details: 'Kata sandi akun diperbarui langsung dari aplikasi.',
      });
    }
    return result;
  };

  const updateBiodata = async (biodata: UserBiodata): Promise<AuthActionResult<UserProfile>> => {
    if (!profile) {
      return {
        success: false,
        data: null,
        message: 'Profil pengguna tidak ditemukan.',
      };
    }
    const result = await updateOwnBiodata(profile.id, biodata);
    if (result.success && result.data) {
      const mergedProfile: UserProfile = {
        ...result.data,
        activeSessionToken: profile.activeSessionToken,
      };
      setProfile(mergedProfile);
      writeCachedProfile(mergedProfile);
      if (typeof window !== 'undefined' && window.repoig?.audit) {
        void window.repoig.audit.record({
          action: 'PROFILE_UPDATE',
          actorEmail: mergedProfile.email,
          actorRole: mergedProfile.role,
          target: 'profile:biodata',
          details: 'Biodata pribadi pengguna diperbarui.',
        });
      }
      return {
        ...result,
        data: mergedProfile,
      };
    }
    return result;
  };

  // Privileged roles require a valid online session; if offline, downgrade to User Read-Only.
  const effectiveRole: UserRole =
    status === 'authenticated' && isOnline
      ? profile?.role === 'super_admin'
        ? 'super_admin'
        : profile?.role === 'admin'
          ? 'admin'
          : 'user'
      : 'user';

  // Synchronize effective role & actor identity with the Electron main-process IPC guard.
  useEffect(() => {
    if (typeof window === 'undefined' || !window.repoig?.auth) {
      return;
    }
    let cancelled = false;
    const roleForGuard = status === 'authenticated' ? effectiveRole : 'guest';
    const syncGuard = async (): Promise<void> => {
      let accessToken: string | undefined;
      if (supabase && status === 'authenticated' && isOnline) {
        try {
          const {
            data: { session },
          } = await supabase.auth.getSession();
          accessToken = session?.access_token;
        } catch {
          accessToken = undefined;
        }
      }
      if (cancelled) {
        return;
      }
      void window.repoig.auth.setSessionContext({
        role: roleForGuard,
        actorEmail: profile?.email ?? '',
        actorName: profile?.fullName ?? '',
        accessToken,
      });
    };
    void syncGuard();
    return () => {
      cancelled = true;
    };
  }, [effectiveRole, isOnline, profile?.email, profile?.fullName, status]);

  return (
    <AuthContext.Provider
      value={{
        status,
        profile,
        effectiveRole,
        isOnline,
        isSupabaseReady,
        securityLogoutReason,
        lastAttemptedEmail,
        justAuthenticated,
        isPasswordRecovery,
        recoveryEmail,
        passwordResetNotice,
        signIn,
        signUp,
        signOut,
        enterOfflineUserMode,
        refreshProfile,
        clearSecurityLogoutReason,
        clearJustAuthenticated,
        clearPasswordResetNotice,
        sendPasswordReset,
        verifyResetOtp,
        completePasswordReset,
        cancelPasswordRecovery,
        changePassword,
        updateBiodata,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

/**
 * Hook to access authentication state and actions.
 */
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
