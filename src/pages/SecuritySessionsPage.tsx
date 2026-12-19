import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  LogOut,
  Mail,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { INPUT_CLASS_NAME } from '@/components/ui/FormField';
import { useAuth } from '@/contexts/AuthContext';
import { forceRevokeUserSession, listAllProfiles } from '@/services/authService';
import { cn } from '@/utils/cn';
import { formatDateTimeId } from '@/utils/formatters';
import type { ReactElement } from 'react';
import type { UserProfile, UserRole } from '@/types/auth';

const PAGE_SIZE = 25;

const SUPER_ADMIN_EMAIL_KEY = 'repoig_super_admin_contact_email';
const DEFAULT_SUPER_ADMIN_EMAIL = 'superadmin.pkig@big.go.id';

/**
 * Super Admin Security & Sessions console for monitoring active user sessions,
 * revoking compromised sessions remotely, and configuring helpdesk contact email.
 */
export function SecuritySessionsPage(): ReactElement {
  const { profile: currentProfile, isOnline, isSupabaseReady } = useAuth();

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [unitFilter, setUnitFilter] = useState('ALL');
  const [roleFilter, setRoleFilter] = useState<UserRole | 'ALL'>('ALL');
  const [page, setPage] = useState(1);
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

  const unitOptions = useMemo(() => {
    const units = new Set<string>();
    for (const user of users) {
      if (user.unitKerja?.trim()) {
        units.add(user.unitKerja.trim());
      }
    }
    return Array.from(units).sort((a, b) => a.localeCompare(b, 'id'));
  }, [users]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((item) => {
      if (roleFilter !== 'ALL' && item.role !== roleFilter) {
        return false;
      }
      if (unitFilter !== 'ALL' && (item.unitKerja || '').trim() !== unitFilter) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        (item.fullName || '').toLowerCase().includes(q) ||
        (item.email || '').toLowerCase().includes(q) ||
        (item.unitKerja || '').toLowerCase().includes(q) ||
        (item.nipUnit || '').toLowerCase().includes(q)
      );
    });
  }, [users, searchQuery, unitFilter, roleFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const pagedUsers = filteredUsers.slice(startIdx, startIdx + PAGE_SIZE);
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
                {filteredUsers.length.toLocaleString('id-ID')} akun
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
                <th className="px-4 py-3">Pengguna</th>
                <th className="px-4 py-3">Unit / NIP</th>
                <th className="px-4 py-3">Peran</th>
                <th className="px-4 py-3">Aktivitas Terakhir</th>
                <th className="px-4 py-3">Status Sesi</th>
                <th className="px-4 py-3 text-right">Tindakan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {pagedUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-sm text-[#64748B]">
                    {isLoading
                      ? 'Memuat status sesi...'
                      : hasActiveFilter
                        ? 'Tidak ada pengguna yang cocok dengan pencarian/filter.'
                        : 'Belum ada data akun.'}
                  </td>
                </tr>
              ) : (
                pagedUsers.map((item) => {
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
                      <td className="px-4 py-3 text-xs text-[#475569]">
                        <div className="font-medium text-[#1E293B]">{item.unitKerja || '-'}</div>
                        <div className="font-mono text-[11px] text-[#64748B]">
                          {item.nipUnit || '-'}
                        </div>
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

        {filteredUsers.length > PAGE_SIZE ? (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-xs text-[#64748B]">
            <span>
              Menampilkan{' '}
              <strong className="text-[#0F172A]">
                {(startIdx + 1).toLocaleString('id-ID')}–
                {Math.min(filteredUsers.length, startIdx + pagedUsers.length).toLocaleString(
                  'id-ID'
                )}
              </strong>{' '}
              dari{' '}
              <strong className="text-[#0F172A]">
                {filteredUsers.length.toLocaleString('id-ID')}
              </strong>{' '}
              akun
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
