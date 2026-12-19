import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, KeyRound, Mail, RefreshCw, ShieldAlert } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useAuth } from '@/contexts/AuthContext';
import {
  listPasswordResetRequests,
  resolvePasswordResetRequest,
} from '@/services/authService';
import { cn } from '@/utils/cn';
import { formatDateTimeId } from '@/utils/formatters';
import type { ReactElement } from 'react';
import type { PasswordResetRequest } from '@/types/auth';

const SUPER_ADMIN_EMAIL_KEY = 'repoig_super_admin_contact_email';
const DEFAULT_SUPER_ADMIN_EMAIL = 'superadmin.pkig@big.go.id';

/**
 * Super Admin page listing users who hit password reset / 24h lockout limits
 * and allowing manual resolution tracking.
 */
export function ResetRequestsPage(): ReactElement {
  const { profile, isOnline, isSupabaseReady } = useAuth();

  const [requests, setRequests] = useState<PasswordResetRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const contactEmail = (() => {
    try {
      return localStorage.getItem(SUPER_ADMIN_EMAIL_KEY) || DEFAULT_SUPER_ADMIN_EMAIL;
    } catch {
      return DEFAULT_SUPER_ADMIN_EMAIL;
    }
  })();

  const loadRequests = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    setErrorMessage(null);
    const result = await listPasswordResetRequests();
    if (result.success && result.data) {
      setRequests(result.data);
    } else {
      setErrorMessage(result.message);
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    if (isOnline && isSupabaseReady) {
      void loadRequests();
    } else {
      setIsLoading(false);
    }
  }, [isOnline, isSupabaseReady, loadRequests]);

  const handleMarkResolved = async (requestId: string): Promise<void> => {
    if (!profile) {
      return;
    }
    setResolvingId(requestId);
    setErrorMessage(null);
    setStatusMessage(null);

    const result = await resolvePasswordResetRequest(requestId, profile.id);
    if (result.success) {
      setStatusMessage(result.message);
      await loadRequests();
    } else {
      setErrorMessage(result.message);
    }
    setResolvingId(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-[#0F172A]">Antrean Permintaan Reset Sandi</h2>
          <p className="mt-1 text-sm text-[#64748B]">
            Pantau akun yang terkunci (3× lupa sandi / 24 jam) dan kelola persetujuan reset manual.
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => void loadRequests()}
          disabled={isLoading || !isOnline}
          icon={<RefreshCw className={cn('h-4 w-4', isLoading && 'animate-spin')} />}
        >
          {isLoading ? 'Memuat...' : 'Muat Ulang'}
        </Button>
      </div>

      <Card className="border-[#DBEAFE] bg-[#EFF6FF] p-4 text-xs text-[#1E3A8A]">
        <div className="flex items-start gap-2">
          <Mail className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <strong>Email Bantuan Super Admin:</strong> {contactEmail}. Untuk mengatur password
            sementara secara langsung, gunakan menu <strong>Kelola Pengguna → Reset Sandi</strong>{' '}
            (memerlukan Edge Function <code className="font-mono">admin-reset-password</code> yang
            sudah di-deploy di Supabase).
          </div>
        </div>
      </Card>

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
                <th className="px-4 py-3">Waktu</th>
                <th className="px-4 py-3">Email Akun</th>
                <th className="px-4 py-3">Percobaan</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Catatan</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {requests.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-sm text-[#64748B]">
                    {isLoading
                      ? 'Memuat antrean permintaan reset...'
                      : 'Belum ada permintaan reset sandi yang tercatat.'}
                  </td>
                </tr>
              ) : (
                requests.map((item) => (
                  <tr key={item.id} className="hover:bg-[#F8FAFC]">
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-[#64748B]">
                      {formatDateTimeId(item.createdAt)}
                    </td>
                    <td className="px-4 py-3 font-medium text-[#0F172A]">{item.email}</td>
                    <td className="px-4 py-3 text-xs text-[#334155]">{item.attemptCount}×</td>
                    <td className="px-4 py-3">
                      <Badge
                        tone={
                          item.status === 'resolved'
                            ? 'success'
                            : item.status === 'locked_24h'
                              ? 'danger'
                              : 'warning'
                        }
                      >
                        {item.status === 'resolved'
                          ? 'Selesai'
                          : item.status === 'locked_24h'
                            ? 'Terkunci 24 Jam'
                            : 'Menunggu'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#475569]">{item.note || '-'}</td>
                    <td className="px-4 py-3 text-right">
                      {item.status === 'resolved' ? (
                        <span className="inline-flex items-center gap-1 text-xs text-[#15803D]">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Ditangani
                        </span>
                      ) : (
                        <Button
                          variant="outline"
                          disabled={resolvingId === item.id || !isOnline}
                          onClick={() => void handleMarkResolved(item.id)}
                          icon={
                            item.status === 'locked_24h' ? (
                              <ShieldAlert className="h-3.5 w-3.5" />
                            ) : (
                              <KeyRound className="h-3.5 w-3.5" />
                            )
                          }
                        >
                          {resolvingId === item.id ? 'Menyimpan...' : 'Tandai Selesai'}
                        </Button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
