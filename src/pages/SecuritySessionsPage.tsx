import { useCallback, useEffect, useState } from 'react';
import { LogOut, Mail, RefreshCw, Save, ShieldCheck, Wifi, WifiOff } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { INPUT_CLASS_NAME } from '@/components/ui/FormField';
import { useAuth } from '@/contexts/AuthContext';
import { forceRevokeUserSession, listAllProfiles } from '@/services/authService';
import { cn } from '@/utils/cn';
import { formatDateTimeId } from '@/utils/formatters';
import type { ReactElement } from 'react';
import type { UserProfile } from '@/types/auth';

const SUPER_ADMIN_EMAIL_KEY = 'repoig_super_admin_contact_email';
const DEFAULT_SUPER_ADMIN_EMAIL = 'superadmin.pkig@big.go.id';

/**
 * Super Admin Security & Sessions console for monitoring active user sessions,
 * revoking compromised sessions remotely, and configuring helpdesk contact email.
 */
export function SecuritySessionsPage(): ReactElement {
  const { profile: currentProfile, isOnline, isSupabaseReady } = useAuth();

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [revokingUserId, setRevokingUserId] = useState<string | null>(null);
  const [contactEmail, setContactEmail] = useState(() => {
    try {
      return localStorage.getItem(SUPER_ADMIN_EMAIL_KEY) || DEFAULT_SUPER_ADMIN_EMAIL;
    } catch {
      return DEFAULT_SUPER_ADMIN_EMAIL;
    }
  });
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadSessions = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    setErrorMessage(null);
    const result = await listAllProfiles();
    if (result.success && result.data) {
      setUsers(result.data);
    } else {
      setErrorMessage(result.message);
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    if (isOnline && isSupabaseReady) {
      void loadSessions();
    } else {
      setIsLoading(false);
    }
  }, [isOnline, isSupabaseReady, loadSessions]);

  const handleSaveContactEmail = (): void => {
    const trimmed = contactEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setStatusMessage(null);
      setErrorMessage('Format email kontak bantuan tidak valid.');
      return;
    }
    try {
      localStorage.setItem(SUPER_ADMIN_EMAIL_KEY, trimmed);
      setContactEmail(trimmed);
      setStatusMessage('Email kontak bantuan Super Admin berhasil disimpan.');
      setErrorMessage(null);
    } catch {
      setErrorMessage('Gagal menyimpan email kontak bantuan.');
    }
  };

  const handleRevokeSession = async (target: UserProfile): Promise<void> => {
    if (target.id === currentProfile?.id) {
      return;
    }
    setRevokingUserId(target.id);
    setStatusMessage(null);
    setErrorMessage(null);
    const result = await forceRevokeUserSession(target.id);
    if (result.success) {
      setStatusMessage(result.message);
      await loadSessions();
    } else {
      setErrorMessage(result.message);
    }
    setRevokingUserId(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-[#0F172A]">Keamanan & Sesi Aktif</h2>
          <p className="mt-1 text-sm text-[#64748B]">
            Pantau status sesi pengguna, cabut sesi mencurigakan secara paksa, dan atur email
            bantuan Super Admin.
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => void loadSessions()}
          disabled={isLoading || !isOnline}
          icon={<RefreshCw className={cn('h-4 w-4', isLoading && 'animate-spin')} />}
        >
          {isLoading ? 'Memuat...' : 'Muat Ulang'}
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card className="p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#0F172A]">
            {isOnline ? (
              <Wifi className="h-4 w-4 text-[#15803D]" />
            ) : (
              <WifiOff className="h-4 w-4 text-[#B45309]" />
            )}
            Status Layanan Autentikasi
          </div>
          <p className="mt-2 text-xs text-[#64748B]">
            Supabase Auth:{' '}
            <strong className={isOnline ? 'text-[#15803D]' : 'text-[#B45309]'}>
              {isOnline && isSupabaseReady ? 'Terhubung (Online)' : 'Offline / Belum Dikonfigurasi'}
            </strong>
          </p>
          <p className="mt-1 text-xs text-[#64748B]">
            Aturan otomatis aktif: <strong>Auto-logout 14 hari tidak aktif</strong> &amp;{' '}
            <strong>Deteksi double login lintas perangkat</strong>.
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#0F172A]">
            <Mail className="h-4 w-4 text-[#1E3A8A]" />
            Email Bantuan Super Admin
          </div>
          <div className="mt-3 flex gap-2">
            <input
              type="email"
              value={contactEmail}
              onChange={(event) => setContactEmail(event.target.value)}
              placeholder="superadmin.pkig@big.go.id"
              className={INPUT_CLASS_NAME}
            />
            <Button
              variant="primary"
              onClick={handleSaveContactEmail}
              icon={<Save className="h-4 w-4" />}
            >
              Simpan
            </Button>
          </div>
        </Card>
      </div>

      {errorMessage ? (
        <Card className="border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#B91C1C]">
          {errorMessage}
        </Card>
      ) : null}

      {statusMessage ? (
        <Card className="border-[#BBF7D0] bg-[#F0FDF4] p-4 text-sm text-[#15803D]">
          {statusMessage}
        </Card>
      ) : null}

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                <th className="px-4 py-3">Pengguna</th>
                <th className="px-4 py-3">Peran</th>
                <th className="px-4 py-3">Aktivitas Terakhir</th>
                <th className="px-4 py-3">Status Sesi</th>
                <th className="px-4 py-3 text-right">Tindakan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-sm text-[#64748B]">
                    {isLoading ? 'Memuat status sesi...' : 'Belum ada data akun.'}
                  </td>
                </tr>
              ) : (
                users.map((item) => {
                  const isSelf = item.id === currentProfile?.id;
                  const isRevoked = item.activeSessionToken === 'REVOKED_BY_SUPER_ADMIN';
                  const hasToken = Boolean(item.activeSessionToken) && !isRevoked;
                  return (
                    <tr key={item.id} className="hover:bg-[#F8FAFC]">
                      <td className="px-4 py-3">
                        <div className="font-medium text-[#0F172A]">
                          {item.fullName || '(Tanpa Nama)'}
                          {isSelf ? (
                            <span className="ml-2 text-xs font-normal text-[#64748B]">(Anda)</span>
                          ) : null}
                        </div>
                        <div className="text-xs text-[#64748B]">{item.email}</div>
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          tone={
                            item.role === 'super_admin'
                              ? 'KARYA_STAF'
                              : item.role === 'admin'
                                ? 'PETA'
                                : 'neutral'
                          }
                        >
                          {item.role === 'super_admin'
                            ? 'Super Admin'
                            : item.role === 'admin'
                              ? 'Admin'
                              : 'User'}
                        </Badge>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-[#64748B]">
                        {formatDateTimeId(item.lastActiveAt)}
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={isRevoked ? 'danger' : hasToken ? 'success' : 'neutral'}>
                          {isRevoked ? 'Dicabut' : hasToken ? 'Aktif' : 'Belum Tercatat'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {isSelf ? (
                          <span className="inline-flex items-center gap-1 text-xs text-[#64748B]">
                            <ShieldCheck className="h-3.5 w-3.5 text-[#1E3A8A]" />
                            Sesi Anda
                          </span>
                        ) : (
                          <Button
                            variant="outline"
                            disabled={revokingUserId === item.id || !isOnline}
                            onClick={() => void handleRevokeSession(item)}
                            icon={<LogOut className="h-3.5 w-3.5" />}
                          >
                            {revokingUserId === item.id ? 'Mencabut...' : 'Paksa Logout'}
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
