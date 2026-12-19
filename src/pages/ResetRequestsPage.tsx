import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  KeyRound,
  Mail,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { INPUT_CLASS_NAME } from '@/components/ui/FormField';
import { useAuth } from '@/contexts/AuthContext';
import {
  listAllProfiles,
  listPasswordResetRequests,
  resolvePasswordResetRequest,
} from '@/services/authService';
import { cn } from '@/utils/cn';
import { formatDateTimeId } from '@/utils/formatters';
import type { ReactElement } from 'react';
import type { PasswordResetRequest, UserProfile, UserRole } from '@/types/auth';

const PAGE_SIZE = 25;

const SUPER_ADMIN_EMAIL_KEY = 'repoig_super_admin_contact_email';
const DEFAULT_SUPER_ADMIN_EMAIL = 'superadmin.pkig@big.go.id';

/**
 * Super Admin page listing users who hit password reset / 24h lockout limits
 * and allowing manual resolution tracking.
 */
export function ResetRequestsPage(): ReactElement {
  const { profile, isOnline, isSupabaseReady } = useAuth();

  const [requests, setRequests] = useState<PasswordResetRequest[]>([]);
  const [profilesByEmail, setProfilesByEmail] = useState<Map<string, UserProfile>>(new Map());
  const [searchQuery, setSearchQuery] = useState('');
  const [unitFilter, setUnitFilter] = useState('ALL');
  const [roleFilter, setRoleFilter] = useState<UserRole | 'ALL'>('ALL');
  const [page, setPage] = useState(1);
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
    const [reqResult, profResult] = await Promise.all([
      listPasswordResetRequests(),
      listAllProfiles(),
    ]);
    if (reqResult.success && reqResult.data) {
      setRequests(reqResult.data);
    } else {
      setErrorMessage(reqResult.message);
    }
    if (profResult.success && profResult.data) {
      const map = new Map<string, UserProfile>();
      for (const p of profResult.data) {
        if (p.email) {
          map.set(p.email.trim().toLowerCase(), p);
        }
      }
      setProfilesByEmail(map);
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

  const unitOptions = useMemo(() => {
    const units = new Set<string>();
    for (const req of requests) {
      const matched = profilesByEmail.get((req.email || '').trim().toLowerCase());
      if (matched?.unitKerja?.trim()) {
        units.add(matched.unitKerja.trim());
      }
    }
    return Array.from(units).sort((a, b) => a.localeCompare(b, 'id'));
  }, [requests, profilesByEmail]);

  const filteredRequests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return requests.filter((item) => {
      const matched = profilesByEmail.get((item.email || '').trim().toLowerCase());
      if (roleFilter !== 'ALL' && matched?.role !== roleFilter) {
        return false;
      }
      if (unitFilter !== 'ALL' && (matched?.unitKerja || '').trim() !== unitFilter) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        (item.email || '').toLowerCase().includes(q) ||
        (item.note || '').toLowerCase().includes(q) ||
        (matched?.fullName || '').toLowerCase().includes(q) ||
        (matched?.unitKerja || '').toLowerCase().includes(q) ||
        (matched?.nipUnit || '').toLowerCase().includes(q)
      );
    });
  }, [requests, profilesByEmail, searchQuery, unitFilter, roleFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredRequests.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const pagedRequests = filteredRequests.slice(startIdx, startIdx + PAGE_SIZE);
  const hasActiveFilter = Boolean(searchQuery.trim() || unitFilter !== 'ALL' || roleFilter !== 'ALL');

  useEffect(() => {
    setPage(1);
  }, [searchQuery, unitFilter, roleFilter]);

  const handleResetFilters = (): void => {
    setSearchQuery('');
    setUnitFilter('ALL');
    setRoleFilter('ALL');
    setPage(1);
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

      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Cari nama, email, unit kerja, atau NIP..."
              className={cn(INPUT_CLASS_NAME, 'pl-9')}
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={unitFilter}
              onChange={(event) => setUnitFilter(event.target.value)}
              className={INPUT_CLASS_NAME}
              aria-label="Filter Unit Kerja"
            >
              <option value="ALL">Semua Unit Kerja</option>
              {unitOptions.map((unit) => (
                <option key={unit} value={unit}>
                  {unit}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={roleFilter}
              onChange={(event) => setRoleFilter(event.target.value as UserRole | 'ALL')}
              className={INPUT_CLASS_NAME}
              aria-label="Filter Role"
            >
              <option value="ALL">Semua Role</option>
              <option value="super_admin">Super Admin</option>
              <option value="admin">Admin</option>
              <option value="user">User</option>
            </select>
          </div>

          <div className="flex items-center justify-end md:col-span-2">
            {hasActiveFilter ? (
              <Button
                variant="ghost"
                onClick={handleResetFilters}
                icon={<RotateCcw className="h-4 w-4" />}
                className="w-full"
              >
                Reset
              </Button>
            ) : (
              <span className="text-xs font-medium text-[#64748B]">
                {filteredRequests.length.toLocaleString('id-ID')} antrean
              </span>
            )}
          </div>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                <th className="px-4 py-3">Waktu</th>
                <th className="px-4 py-3">Akun &amp; Pengguna</th>
                <th className="px-4 py-3">Unit / NIP</th>
                <th className="px-4 py-3">Peran</th>
                <th className="px-4 py-3">Percobaan</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Catatan</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {pagedRequests.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-sm text-[#64748B]">
                    {isLoading
                      ? 'Memuat antrean permintaan reset...'
                      : hasActiveFilter
                        ? 'Tidak ada permintaan reset yang cocok dengan pencarian/filter.'
                        : 'Belum ada permintaan reset sandi yang tercatat.'}
                  </td>
                </tr>
              ) : (
                pagedRequests.map((item) => {
                  const matched = profilesByEmail.get((item.email || '').trim().toLowerCase());
                  return (
                    <tr key={item.id} className="hover:bg-[#F8FAFC]">
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-[#64748B]">
                        {formatDateTimeId(item.createdAt)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-[#0F172A]">
                          {matched?.fullName || '(Nama belum terdaftar)'}
                        </div>
                        <div className="text-xs text-[#64748B]">{item.email}</div>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#475569]">
                        <div className="font-medium text-[#1E293B]">
                          {matched?.unitKerja || '-'}
                        </div>
                        <div className="font-mono text-[11px] text-[#64748B]">
                          {matched?.nipUnit || '-'}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {matched ? (
                          <Badge
                            tone={
                              matched.role === 'super_admin'
                                ? 'KARYA_STAF'
                                : matched.role === 'admin'
                                  ? 'PETA'
                                  : 'neutral'
                            }
                          >
                            {matched.role === 'super_admin'
                              ? 'Super Admin'
                              : matched.role === 'admin'
                                ? 'Admin'
                                : 'User'}
                          </Badge>
                        ) : (
                          <span className="text-xs text-[#94A3B8]">-</span>
                        )}
                      </td>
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
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {filteredRequests.length > PAGE_SIZE ? (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-xs text-[#64748B]">
            <span>
              Menampilkan{' '}
              <strong className="text-[#0F172A]">
                {(startIdx + 1).toLocaleString('id-ID')}–
                {Math.min(filteredRequests.length, startIdx + pagedRequests.length).toLocaleString(
                  'id-ID'
                )}
              </strong>{' '}
              dari{' '}
              <strong className="text-[#0F172A]">
                {filteredRequests.length.toLocaleString('id-ID')}
              </strong>{' '}
              antrean
            </span>
            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="h-7 px-2.5 text-xs"
              >
                Sebelumnya
              </Button>
              <span className="px-2 font-mono font-semibold text-[#0F172A]">
                {safePage} / {totalPages}
              </span>
              <Button
                variant="outline"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="h-7 px-2.5 text-xs"
              >
                Berikutnya
              </Button>
            </div>
          </div>
        ) : null}
      </Card>
    </div>
  );
}
