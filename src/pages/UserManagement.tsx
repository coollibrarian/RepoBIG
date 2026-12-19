import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Check,
  CheckCheck,
  Copy,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  Lock,
  Mail,
  RefreshCw,
  Search,
  Shield,
  ShieldCheck,
  Trash2,
  User as UserIcon,
  X,
} from 'lucide-react';
import { ExternalLinkIcon2D, UserAddIcon2D } from '@/components/brand/FeatureIcons2D';
import { UsersIcon2D } from '@/components/brand/SidebarIcons2D';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { INPUT_CLASS_NAME } from '@/components/ui/FormField';
import { useAuth } from '@/contexts/AuthContext';
import {
  adminCreateUserAccount,
  adminDeleteUserAccount,
  adminResetUserPassword,
  listAllProfiles,
  updateUserRole,
} from '@/services/authService';
import { cn } from '@/utils/cn';
import { formatDateTimeId } from '@/utils/formatters';
import { normalizeSocialUrl } from '@/utils/socialLinks';
import type { FormEvent, ReactElement, ReactNode } from 'react';
import type { UserProfile, UserRole } from '@/types/auth';
import type { SocialPlatform } from '@/utils/socialLinks';

export interface UserManagementProps {
  isReadOnly?: boolean;
  onUsersChanged?: () => void;
}

const SOCIAL_LABELS: Array<{ key: SocialPlatform; label: string }> = [
  { key: 'linkedin', label: 'LinkedIn' },
  { key: 'instagram', label: 'Instagram' },
  { key: 'facebook', label: 'Facebook' },
  { key: 'twitterX', label: 'X / Twitter' },
  { key: 'website', label: 'Website / Portofolio' },
];

function calculateAgeDisplay(birthDate: string): string {
  if (!birthDate) {
    return '-';
  }
  const parsed = new Date(`${birthDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return birthDate;
  }
  const now = new Date();
  let age = now.getFullYear() - parsed.getFullYear();
  const monthDiff = now.getMonth() - parsed.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < parsed.getDate())) {
    age -= 1;
  }
  return age >= 0 && age <= 120 ? `${birthDate} (${age} tahun)` : birthDate;
}

const SEEN_PROFILES_STORAGE_KEY = 'repobig_admin_seen_profiles_v1';

type SeenProfilesMap = Record<string, string>;

function loadSeenProfilesMap(): SeenProfilesMap {
  try {
    const raw = localStorage.getItem(SEEN_PROFILES_STORAGE_KEY);
    if (!raw) {
      return {};
    }
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as SeenProfilesMap)
      : {};
  } catch {
    return {};
  }
}

function saveSeenProfilesMap(map: SeenProfilesMap): void {
  try {
    localStorage.setItem(SEEN_PROFILES_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore localStorage quota/privacy errors.
  }
}

function getProfileUpdateKind(
  user: UserProfile,
  seenMap: SeenProfilesMap
): 'filled' | 'updated' | null {
  const isFilled = user.fullName.trim().length > 0;
  if (!isFilled) {
    return null;
  }
  const seenAt = seenMap[user.id];
  const updatedMs = Date.parse(user.updatedAt || user.createdAt);
  const createdMs = Date.parse(user.createdAt);
  if (!seenAt) {
    return Number.isFinite(updatedMs) && Number.isFinite(createdMs) && updatedMs - createdMs > 60_000
      ? 'updated'
      : 'filled';
  }
  const seenMs = Date.parse(seenAt);
  if (Number.isFinite(updatedMs) && Number.isFinite(seenMs) && updatedMs > seenMs) {
    return 'updated';
  }
  return null;
}

function generateTemporaryPassword(length = 12): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%';
  const values = new Uint32Array(length);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(values);
  } else {
    for (let i = 0; i < length; i += 1) {
      values[i] = Math.floor(Math.random() * alphabet.length);
    }
  }
  return Array.from(values, (v) => alphabet[v % alphabet.length]).join('');
}

interface UserDirectorySectionProps {
  title: string;
  subtitle: string;
  icon: ReactNode;
  badgeTone: 'PETA' | 'SERI_BIG';
  users: UserProfile[];
  seenProfilesMap: SeenProfilesMap;
  currentUserId?: string;
  updatingUserId: string | null;
  isLoading: boolean;
  isOnline: boolean;
  isReadOnly: boolean;
  emptyText: string;
  onOpenOverview: (user: UserProfile) => void;
  onToggleRole: (user: UserProfile) => Promise<void>;
  onRequestResetPassword: (user: UserProfile) => void;
  onRequestDelete: (user: UserProfile) => void;
}

/**
 * Reusable directory table section used for both Admin (top) and User (bottom) lists.
 */
function UserDirectorySection({
  title,
  subtitle,
  icon,
  badgeTone,
  users,
  seenProfilesMap,
  currentUserId,
  updatingUserId,
  isLoading,
  isOnline,
  isReadOnly,
  emptyText,
  onOpenOverview,
  onToggleRole,
  onRequestResetPassword,
  onRequestDelete,
}: UserDirectorySectionProps): ReactElement {
  const PAGE_SIZE = 25;
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(users.length / PAGE_SIZE));

  useEffect(() => {
    setPage((prev) => Math.min(prev, totalPages));
  }, [totalPages]);

  const safePage = Math.max(1, Math.min(page, totalPages));
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const pagedUsers = users.slice(startIdx, startIdx + PAGE_SIZE);

  return (
    <Card className="overflow-hidden p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#AEBFD2] pb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#96B8E2] bg-[#D0E2F7] text-[#0B4F9E]">
            {icon}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-[#1E1E1E]">{title}</h3>
              <Badge tone={badgeTone}>{users.length} akun</Badge>
            </div>
            <p className="text-xs text-[#4F5D6B]">{subtitle}</p>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[#AEBFD2] bg-[#D8E2EC] text-xs font-bold uppercase tracking-wide text-[#2C3744]">
              <th className="px-4 py-3">Nama</th>
              <th className="px-4 py-3">Unit</th>
              <th className="px-4 py-3">Posisi</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#C4D1E0]">
            {users.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-sm text-[#4F5D6B]">
                  {isLoading ? 'Memuat daftar pengguna...' : emptyText}
                </td>
              </tr>
            ) : (
              pagedUsers.map((item) => {
                const isSelf = item.id === currentUserId;
                const isUpdating = updatingUserId === item.id;
                void seenProfilesMap;
                return (
                  <tr key={item.id} className="hover:bg-[#D8E2ED]">
                    <td className="px-4 py-3 font-semibold text-[#1E1E1E]">
                      {item.fullName || (
                        <span className="italic text-[#834E08]">(Menunggu isi profil)</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#1E1E1E]">{item.unitKerja || '-'}</td>
                    <td className="px-4 py-3 text-xs text-[#1E1E1E]">{item.jabatan || '-'}</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <Badge
                        tone={
                          item.role === 'super_admin'
                            ? 'KARYA_STAF'
                            : item.role === 'admin'
                              ? 'PETA'
                              : 'neutral'
                        }
                        className="whitespace-nowrap"
                      >
                        {item.role === 'super_admin'
                          ? 'Super Admin'
                          : item.role === 'admin'
                            ? 'Admin'
                            : 'User'}
                      </Badge>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <Button
                          variant="secondary"
                          onClick={() => onOpenOverview(item)}
                          icon={<Eye className="h-3.5 w-3.5" />}
                          className="h-8.5 px-3 text-xs"
                        >
                          Overview Profil
                        </Button>

                        {isReadOnly ? null : isSelf || item.role === 'super_admin' ? (
                          <span className="inline-flex items-center gap-1 px-2 text-xs font-medium text-[#5F6B7A]">
                            <ShieldCheck className="h-3.5 w-3.5 text-[#0B4F9E]" />
                            {item.role === 'super_admin' ? 'Super Admin' : 'Aktif'}
                          </span>
                        ) : (
                          <>
                            <Button
                              variant="outline"
                              disabled={isUpdating || !isOnline}
                              onClick={() => void onToggleRole(item)}
                              icon={
                                item.role === 'admin' ? (
                                  <UserIcon className="h-3.5 w-3.5" />
                                ) : (
                                  <Shield className="h-3.5 w-3.5" />
                                )
                              }
                              className="h-8.5 px-3 text-xs"
                            >
                              {isUpdating
                                ? 'Menyimpan...'
                                : item.role === 'admin'
                                  ? 'Jadikan User'
                                  : 'Jadikan Admin'}
                            </Button>
                            <Button
                              variant="outline"
                              disabled={isUpdating || !isOnline}
                              onClick={() => onRequestResetPassword(item)}
                              icon={<KeyRound className="h-3.5 w-3.5 text-[#B45309]" />}
                              className="h-8.5 border-[#FCD34D] px-2.5 text-xs text-[#92400E] hover:bg-[#FEF3C7]"
                              title={`Reset kata sandi ${item.email}`}
                            >
                              Reset Sandi
                            </Button>
                            <Button
                              variant="outline"
                              disabled={isUpdating || !isOnline}
                              onClick={() => onRequestDelete(item)}
                              icon={<Trash2 className="h-3.5 w-3.5 text-[#B91C1C]" />}
                              className="h-8.5 border-[#FECACA] px-2.5 text-xs text-[#B91C1C] hover:bg-[#FEF2F2]"
                              title={`Hapus akun ${item.email}`}
                            >
                              Hapus
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {users.length > PAGE_SIZE ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#AEBFD2] pt-3 text-xs text-[#4F5D6B]">
          <span>
            Menampilkan{' '}
            <span className="font-semibold text-[#1E1E1E]">
              {(startIdx + 1).toLocaleString('id-ID')}–
              {Math.min(users.length, startIdx + pagedUsers.length).toLocaleString('id-ID')}
            </span>{' '}
            dari{' '}
            <span className="font-semibold text-[#1E1E1E]">
              {users.length.toLocaleString('id-ID')}
            </span>{' '}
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
            <span className="px-2 font-mono font-semibold text-[#1E1E1E]">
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
  );
}

/**
 * Admin-only User Management page focused strictly on user listing (Admin on top, User below),
 * ID+Password user creation, role assignment, and full Profile Overview modal.
 */
export function UserManagement({
  isReadOnly = false,
  onUsersChanged,
}: UserManagementProps): ReactElement {
  const { profile: currentProfile, isOnline, isSupabaseReady } = useAuth();

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [overviewUser, setOverviewUser] = useState<UserProfile | null>(null);
  const [seenProfilesMap, setSeenProfilesMap] = useState<SeenProfilesMap>(() =>
    loadSeenProfilesMap()
  );

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<UserProfile | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [resetTarget, setResetTarget] = useState<UserProfile | null>(null);
  const [tempPassword, setTempPassword] = useState('');
  const [showTempPassword, setShowTempPassword] = useState(true);
  const [copiedTempPassword, setCopiedTempPassword] = useState(false);
  const [isResettingPassword, setIsResettingPassword] = useState(false);
  const [resetPasswordError, setResetPasswordError] = useState<string | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);

  const loadUsers = useCallback(async (): Promise<void> => {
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
    if (isSupabaseReady && isOnline) {
      void loadUsers();
    } else {
      setIsLoading(false);
    }
  }, [isOnline, isSupabaseReady, loadUsers]);

  const resolvedUsers = useMemo(
    () =>
      users.map((item) =>
        item.id === currentProfile?.id && currentProfile
          ? { ...item, ...currentProfile, role: item.role }
          : item
      ),
    [currentProfile, users]
  );

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) {
      return resolvedUsers;
    }
    return resolvedUsers.filter(
      (item) =>
        item.fullName.toLowerCase().includes(query) ||
        item.email.toLowerCase().includes(query) ||
        item.nipUnit.toLowerCase().includes(query) ||
        item.unitKerja.toLowerCase().includes(query) ||
        item.jabatan.toLowerCase().includes(query) ||
        item.city.toLowerCase().includes(query) ||
        item.province.toLowerCase().includes(query)
    );
  }, [resolvedUsers, search]);

  const adminUsers = useMemo(
    () =>
      filteredUsers.filter(
        (item) => item.role === 'super_admin' || item.role === 'admin'
      ),
    [filteredUsers]
  );

  const regularUsers = useMemo(
    () => filteredUsers.filter((item) => item.role === 'user'),
    [filteredUsers]
  );

  const profileNotifications = useMemo(
    () =>
      resolvedUsers
        .map((user) => ({ user, kind: getProfileUpdateKind(user, seenProfilesMap) }))
        .filter(
          (entry): entry is { user: UserProfile; kind: 'filled' | 'updated' } =>
            entry.kind !== null
        ),
    [resolvedUsers, seenProfilesMap]
  );

  const handleOpenOverview = (user: UserProfile): void => {
    setOverviewUser(user);
    const nextMap: SeenProfilesMap = {
      ...seenProfilesMap,
      [user.id]: user.updatedAt || user.createdAt || new Date().toISOString(),
    };
    setSeenProfilesMap(nextMap);
    saveSeenProfilesMap(nextMap);
  };

  const handleMarkAllSeen = (): void => {
    const nextMap: SeenProfilesMap = { ...seenProfilesMap };
    for (const user of resolvedUsers) {
      if (user.fullName.trim().length > 0) {
        nextMap[user.id] = user.updatedAt || user.createdAt || new Date().toISOString();
      }
    }
    setSeenProfilesMap(nextMap);
    saveSeenProfilesMap(nextMap);
  };

  const handleToggleRole = async (target: UserProfile): Promise<void> => {
    if (target.id === currentProfile?.id) {
      return;
    }
    const nextRole: UserRole = target.role === 'admin' ? 'user' : 'admin';
    setUpdatingUserId(target.id);
    setErrorMessage(null);
    setStatusMessage(null);

    const result = await updateUserRole(target.id, nextRole);
    if (result.success && result.data) {
      setUsers((prev) => prev.map((u) => (u.id === target.id ? result.data! : u)));
      setStatusMessage(result.message);
      onUsersChanged?.();
    } else {
      setErrorMessage(result.message);
    }
    setUpdatingUserId(null);
  };

  const handleOpenExternalLink = async (url: string): Promise<void> => {
    if (typeof window !== 'undefined' && window.repoig?.storage?.openExternalUrl) {
      await window.repoig.storage.openExternalUrl(url);
    } else {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  const handleCreateUser = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setCreateError(null);
    setErrorMessage(null);
    setStatusMessage(null);
    setIsCreating(true);

    try {
      const result = await adminCreateUserAccount(newEmail, newPassword);
      if (result.success && result.data) {
        if (typeof window !== 'undefined' && window.repoig?.audit) {
          void window.repoig.audit.record({
            action: 'USER_CREATE_BY_ADMIN',
            actorEmail: currentProfile?.email ?? '',
            actorRole: 'admin',
            target: result.data.email,
            details: 'Akun user baru dibuat oleh Admin (ID & Kata Sandi).',
          });
        }
        setStatusMessage(result.message);
        setNewEmail('');
        setNewPassword('');
        setShowNewPassword(false);
        setIsCreateOpen(false);
        await loadUsers();
        onUsersChanged?.();
      } else {
        setCreateError(result.message);
      }
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="flex items-center gap-2.5 text-2xl font-bold text-[#1E1E1E]">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#083A75] p-1.5">
              <UsersIcon2D className="h-5 w-5" />
            </span>
            Kelola Pengguna (Supabase)
          </h2>
          <p className="mt-1 text-sm text-[#4A5568]">
            Daftar akun pengguna dipisahkan antara Admin (atas) dan User/Pembaca (bawah).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!isReadOnly ? (
            <Button
              variant="primary"
              onClick={() => {
                setCreateError(null);
                setIsCreateOpen(true);
              }}
              disabled={!isOnline || !isSupabaseReady}
              icon={<UserAddIcon2D className="h-4.5 w-4.5" />}
            >
              Tambah Pengguna
            </Button>
          ) : null}
          <Button
            variant="outline"
            onClick={() => void loadUsers()}
            disabled={isLoading || !isOnline || !isSupabaseReady}
            icon={<RefreshCw className={cn('h-4 w-4', isLoading && 'animate-spin')} />}
          >
            {isLoading ? 'Memuat...' : 'Muat Ulang'}
          </Button>
        </div>
      </div>

      {isReadOnly ? (
        <Card className="border-[#96B8E2] bg-[#D0E2F7] p-4 text-xs text-[#0B4F9E]">
          <strong>Mode Tampilan Admin (Hanya Baca):</strong> Anda hanya dapat melihat daftar dan
          overview profil pengguna. Penambahan akun baru dan perubahan peran hanya dapat dilakukan
          oleh <strong>Super Admin</strong>.
        </Card>
      ) : null}

      {!isOnline ? (
        <Card className="border-[#FADBA0] bg-[#FEF6E6] p-4 text-sm text-[#92580A]">
          Koneksi internet tidak tersedia. Manajemen user membutuhkan koneksi online ke Supabase.
        </Card>
      ) : null}

      {errorMessage ? (
        <Card className="border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#B91C1C]">
          {errorMessage}
        </Card>
      ) : null}

      {statusMessage ? (
        <Card className="border-[#BBE2C6] bg-[#ECF7EF] p-4 text-sm text-[#1F7A3A]">
          {statusMessage}
        </Card>
      ) : null}

      {profileNotifications.length > 0 ? (
        <Card className="border-[#96B8E2] bg-[#D0E2F7] p-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#AEBFD2] pb-2.5">
            <div className="flex items-center gap-2 text-sm font-bold text-[#0B4F9E]">
              <Bell className="h-4 w-4 shrink-0" />
              <span>
                Pemberitahuan Profil Anggota ({profileNotifications.length} profil telah diisi /
                diperbarui)
              </span>
            </div>
            <Button
              variant="outline"
              onClick={handleMarkAllSeen}
              icon={<CheckCheck className="h-3.5 w-3.5" />}
              className="h-8 px-2.5 text-xs"
            >
              Tandai Semua Dibaca
            </Button>
          </div>
          <div className="mt-3 space-y-2">
            {profileNotifications.slice(0, 5).map(({ user, kind }) => (
              <div
                key={user.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#AEBFD2] bg-[#E4EBF2] px-3 py-2 text-xs"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={kind === 'updated' ? 'warning' : 'success'}>
                    {kind === 'updated' ? 'Profil Diperbarui' : 'Profil Sudah Diisi'}
                  </Badge>
                  <span className="font-semibold text-[#1E1E1E]">{user.fullName}</span>
                  <span className="text-[#4F5D6B]">({user.email})</span>
                  <span className="text-[11px] text-[#5F6B7A]">
                    • {formatDateTimeId(user.updatedAt || user.createdAt)}
                  </span>
                </div>
                <Button
                  variant="secondary"
                  onClick={() => handleOpenOverview(user)}
                  icon={<Eye className="h-3.5 w-3.5" />}
                  className="h-7.5 px-2.5 text-xs"
                >
                  Lihat Profil
                </Button>
              </div>
            ))}
            {profileNotifications.length > 5 ? (
              <div className="text-[11px] font-medium text-[#3B4754]">
                + {profileNotifications.length - 5} pemberitahuan profil lainnya pada tabel di
                bawah.
              </div>
            ) : null}
          </div>
        </Card>
      ) : null}

      {/* Search bar */}
      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="relative w-full max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5F6B7A]" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari nama, email, unit, posisi, wilayah..."
              className={cn(INPUT_CLASS_NAME, 'pl-9')}
            />
          </div>
          <div className="text-xs text-[#5F6B7A]">
            Total: <span className="font-bold text-[#1E1E1E]">{users.length}</span> akun (
            <span className="font-semibold text-[#0B4F9E]">{adminUsers.length} Admin</span> •{' '}
            <span className="font-semibold text-[#1F7A3A]">{regularUsers.length} User</span>)
          </div>
        </div>
      </Card>

      {/* Top Section: Admin List */}
      <UserDirectorySection
        title="Daftar Admin / Pustakawan"
        subtitle="Pengelola penuh katalog, pencetakan label, backup, dan manajemen user."
        icon={<ShieldCheck className="h-4 w-4" />}
        badgeTone="PETA"
        users={adminUsers}
        seenProfilesMap={seenProfilesMap}
        currentUserId={currentProfile?.id}
        updatingUserId={updatingUserId}
        isLoading={isLoading}
        isOnline={isOnline}
        isReadOnly={isReadOnly}
        emptyText="Belum ada akun Admin yang cocok dengan pencarian."
        onOpenOverview={handleOpenOverview}
        onToggleRole={handleToggleRole}
        onRequestResetPassword={(target) => {
          setErrorMessage(null);
          setStatusMessage(null);
          setResetPasswordError(null);
          setCopiedTempPassword(false);
          setTempPassword(generateTemporaryPassword(12));
          setShowTempPassword(true);
          setResetTarget(target);
        }}
        onRequestDelete={(target) => {
          setErrorMessage(null);
          setStatusMessage(null);
          setDeleteTarget(target);
        }}
      />

      {/* Bottom Section: User List */}
      <UserDirectorySection
        title="Daftar User / Pembaca"
        subtitle="Pengguna layanan baca dan penelusuran koleksi Perpustakaan PKIG BIG."
        icon={<UserIcon className="h-4 w-4" />}
        badgeTone="SERI_BIG"
        users={regularUsers}
        seenProfilesMap={seenProfilesMap}
        currentUserId={currentProfile?.id}
        updatingUserId={updatingUserId}
        isLoading={isLoading}
        isOnline={isOnline}
        isReadOnly={isReadOnly}
        emptyText="Belum ada akun User/Pembaca yang cocok dengan pencarian."
        onOpenOverview={handleOpenOverview}
        onToggleRole={handleToggleRole}
        onRequestResetPassword={(target) => {
          setErrorMessage(null);
          setStatusMessage(null);
          setResetPasswordError(null);
          setCopiedTempPassword(false);
          setTempPassword(generateTemporaryPassword(12));
          setShowTempPassword(true);
          setResetTarget(target);
        }}
        onRequestDelete={(target) => {
          setErrorMessage(null);
          setStatusMessage(null);
          setDeleteTarget(target);
        }}
      />

      {/* Complete Profile Overview Modal (excluding password) */}
      {overviewUser ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="overview-profile-title"
        >
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-[#AEBFD2] bg-[#E4EBF2] shadow-xl">
            <div className="flex items-center justify-between border-b border-[#AEBFD2] bg-[#DAE2EC] px-6 py-4">
              <div>
                <h3 id="overview-profile-title" className="text-lg font-bold text-[#1E1E1E]">
                  Overview Profil Lengkap Pengguna
                </h3>
                <p className="text-xs text-[#4F5D6B]">
                  Data identitas, wilayah tinggal, dan tautan media sosial (kata sandi dirahasiakan).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOverviewUser(null)}
                className="cursor-pointer rounded p-1 text-[#4F5D6B] hover:bg-[#CFD9E5] hover:text-[#1E1E1E]"
                aria-label="Tutup overview profil"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-6 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#AEBFD2] bg-[#D8E2EC] p-4">
                <div>
                  <div className="text-base font-bold text-[#1E1E1E]">
                    {overviewUser.fullName || '(Nama belum diisi)'}
                  </div>
                  <div className="text-xs text-[#3B4754]">{overviewUser.email}</div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={overviewUser.role === 'admin' ? 'PETA' : 'SERI_BIG'}>
                    {overviewUser.role === 'admin' ? 'Admin' : 'User'}
                  </Badge>
                  {overviewUser.citizenship ? (
                    <Badge tone="warning">{overviewUser.citizenship}</Badge>
                  ) : null}
                </div>
              </div>

              <div>
                <h4 className="mb-2.5 text-xs font-bold uppercase tracking-wide text-[#0B4F9E]">
                  1. Identitas &amp; Kepegawaian
                </h4>
                <div className="grid grid-cols-1 gap-3 rounded-lg border border-[#AEBFD2] bg-[#EBF0F6] p-4 text-xs sm:grid-cols-2">
                  <div>
                    <div className="text-[#4F5D6B]">Nama Panggilan</div>
                    <div className="mt-0.5 font-semibold text-[#1E1E1E]">
                      {overviewUser.nickname || '-'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#4F5D6B]">NIP / ID Pegawai</div>
                    <div className="mt-0.5 font-mono font-semibold text-[#1E1E1E]">
                      {overviewUser.nipUnit || '-'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#4F5D6B]">Pendidikan Terakhir</div>
                    <div className="mt-0.5 font-semibold text-[#1E1E1E]">
                      {[
                        overviewUser.educationLevel,
                        overviewUser.educationMajor,
                        overviewUser.educationInstitution,
                        overviewUser.graduationYear ? `(${overviewUser.graduationYear})` : '',
                      ]
                        .filter(Boolean)
                        .join(', ') || '-'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#4F5D6B]">Status Kewarganegaraan</div>
                    <div className="mt-0.5 font-semibold text-[#1E1E1E]">
                      {overviewUser.citizenship || '-'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#4F5D6B]">Unit Kerja</div>
                    <div className="mt-0.5 font-semibold text-[#1E1E1E]">
                      {overviewUser.unitKerja || '-'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#4F5D6B]">Posisi / Jabatan</div>
                    <div className="mt-0.5 font-semibold text-[#1E1E1E]">
                      {overviewUser.jabatan || '-'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#4F5D6B]">Jenis Kelamin</div>
                    <div className="mt-0.5 font-semibold text-[#1E1E1E]">
                      {overviewUser.gender || '-'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#4F5D6B]">Tanggal Lahir &amp; Usia</div>
                    <div className="mt-0.5 font-semibold text-[#1E1E1E]">
                      {calculateAgeDisplay(overviewUser.birthDate)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#4F5D6B]">Nomor Telepon / WhatsApp</div>
                    <div className="mt-0.5 font-mono font-semibold text-[#1E1E1E]">
                      {overviewUser.phone || '-'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#4F5D6B]">Terdaftar Sejak</div>
                    <div className="mt-0.5 font-semibold text-[#1E1E1E]">
                      {formatDateTimeId(overviewUser.createdAt)}
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="mb-2.5 text-xs font-bold uppercase tracking-wide text-[#0B4F9E]">
                  2. Alamat &amp; Wilayah Tinggal
                </h4>
                <div className="grid grid-cols-1 gap-3 rounded-lg border border-[#AEBFD2] bg-[#EBF0F6] p-4 text-xs sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <div className="text-[#4F5D6B]">Alamat Lengkap</div>
                    <div className="mt-0.5 font-semibold text-[#1E1E1E]">
                      {overviewUser.address || '-'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#4F5D6B]">Kelurahan / Desa</div>
                    <div className="mt-0.5 font-semibold text-[#1E1E1E]">
                      {overviewUser.subdistrict || '-'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#4F5D6B]">Kecamatan</div>
                    <div className="mt-0.5 font-semibold text-[#1E1E1E]">
                      {overviewUser.district || '-'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#4F5D6B]">Kota / Kabupaten</div>
                    <div className="mt-0.5 font-semibold text-[#1E1E1E]">
                      {overviewUser.city || '-'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#4F5D6B]">Provinsi</div>
                    <div className="mt-0.5 font-semibold text-[#1E1E1E]">
                      {overviewUser.province || '-'}
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#1F7A3A]">
                  <Globe className="h-3.5 w-3.5" />
                  <span>3. Media Sosial &amp; Tautan Akun</span>
                </h4>
                <div className="space-y-2 rounded-lg border border-[#AEBFD2] bg-[#EBF0F6] p-4 text-xs">
                  {SOCIAL_LABELS.map((item) => {
                    const rawValue = overviewUser.socialLinks?.[item.key] ?? '';
                    const url = normalizeSocialUrl(item.key, rawValue);
                    return (
                      <div
                        key={item.key}
                        className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCE3EC] pb-2 last:border-b-0 last:pb-0"
                      >
                        <span className="font-semibold text-[#3B4754]">{item.label}</span>
                        {url ? (
                          <button
                            type="button"
                            onClick={() => void handleOpenExternalLink(url)}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#96B8E2] bg-[#D0E2F7] px-2.5 py-1 text-xs font-semibold text-[#0B4F9E] transition-colors hover:bg-[#BFD7F3]"
                          >
                            <span className="max-w-[240px] truncate">{rawValue}</span>
                            <ExternalLinkIcon2D className="h-3.5 w-3.5 shrink-0" />
                          </button>
                        ) : (
                          <span className="text-[#64748B]">Belum dicantumkan</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex justify-end border-t border-[#AEBFD2] bg-[#DAE2EC] px-6 py-3.5">
              <Button variant="outline" onClick={() => setOverviewUser(null)}>
                Tutup
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Create User Modal (ID/Email & Password only) */}
      {isCreateOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-user-title"
        >
          <div className="w-full max-w-md rounded-lg border border-[#AEBFD2] bg-[#E4EBF2] shadow-lg">
            <div className="flex items-center justify-between border-b border-[#AEBFD2] px-5 py-3.5">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded bg-[#083A75] p-1">
                  <UserAddIcon2D className="h-4 w-4" />
                </span>
                <h3 id="create-user-title" className="text-base font-bold text-[#1E1E1E]">
                  Tambah Pengguna Baru
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                className="cursor-pointer rounded p-1 text-[#4F5D6B] hover:bg-[#CFD9E5] hover:text-[#1E1E1E]"
                aria-label="Tutup"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={(event) => void handleCreateUser(event)} className="space-y-4 p-5">
              <div className="rounded-md border border-[#AEBFD2] bg-[#D5DFE9] px-3 py-2.5 text-xs text-[#3B4754]">
                Admin cukup membuat <strong>ID (Email)</strong> dan <strong>Kata Sandi</strong>.
                Kelengkapan biodata pribadi dapat diisi langsung oleh pengguna di menu{' '}
                <strong>Profil Saya</strong> setelah masuk.
              </div>

              {createError ? (
                <div className="rounded-md border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#B91C1C]">
                  {createError}
                </div>
              ) : null}

              <div>
                <label
                  htmlFor="create-user-email"
                  className="mb-1.5 block text-[13px] font-semibold text-[#1E1E1E]"
                >
                  ID / Email Pengguna <span className="text-[#B91C1C]">*</span>
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4F5D6B]" />
                  <input
                    id="create-user-email"
                    type="email"
                    required
                    value={newEmail}
                    onChange={(event) => setNewEmail(event.target.value)}
                    placeholder="staf@big.go.id"
                    className={cn(INPUT_CLASS_NAME, 'pl-9')}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="create-user-password"
                  className="mb-1.5 block text-[13px] font-semibold text-[#1E1E1E]"
                >
                  Kata Sandi Awal <span className="text-[#B91C1C]">*</span>
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4F5D6B]" />
                  <input
                    id="create-user-password"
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

              <div className="flex items-center justify-end gap-2 border-t border-[#AEBFD2] pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsCreateOpen(false)}
                  disabled={isCreating}
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  disabled={isCreating || !isOnline}
                  icon={<UserAddIcon2D className="h-4.5 w-4.5" />}
                >
                  {isCreating ? 'Membuat Akun...' : 'Buat Akun User'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
      {/* Reset User Password Modal (Super Admin Only) */}
      {resetTarget ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-user-password-title"
        >
          <div className="w-full max-w-md rounded-xl border border-[#AEBFD2] bg-[#E4EBF2] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#AEBFD2] px-5 py-4">
              <div className="flex items-center gap-2 text-[#92400E]">
                <KeyRound className="h-4.5 w-4.5" />
                <h3 id="reset-user-password-title" className="text-base font-bold">
                  Reset Kata Sandi Pengguna
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                disabled={isResettingPassword}
                className="cursor-pointer rounded p-1 text-[#4F5D6B] hover:bg-[#CFD9E5] hover:text-[#1E1E1E]"
                aria-label="Tutup"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-4 p-5 text-sm text-[#334155]">
              <p>
                Tetapkan kata sandi sementara untuk{' '}
                <strong className="text-[#1E1E1E]">
                  {resetTarget.fullName || resetTarget.email}
                </strong>{' '}
                (<span className="font-mono text-xs">{resetTarget.email}</span>).
              </p>

              <div className="space-y-1.5">
                <label
                  htmlFor="temp-password-input"
                  className="block text-xs font-semibold text-[#1E1E1E]"
                >
                  Kata Sandi Sementara (min. 8 karakter)
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <input
                      id="temp-password-input"
                      type={showTempPassword ? 'text' : 'password'}
                      value={tempPassword}
                      onChange={(e) => setTempPassword(e.target.value)}
                      className={cn(INPUT_CLASS_NAME, 'pr-10 font-mono text-xs')}
                    />
                    <button
                      type="button"
                      onClick={() => setShowTempPassword((prev) => !prev)}
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-[#5F6B7A] hover:text-[#1E1E1E]"
                      aria-label={showTempPassword ? 'Sembunyikan sandi' : 'Tampilkan sandi'}
                    >
                      {showTempPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setTempPassword(generateTemporaryPassword(12));
                      setCopiedTempPassword(false);
                    }}
                    className="h-9.5 px-2.5 text-xs"
                  >
                    Acak
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      void (async () => {
                        try {
                          await window.repoig.system.copyText(tempPassword);
                          setCopiedTempPassword(true);
                          window.setTimeout(() => setCopiedTempPassword(false), 1800);
                        } catch {
                          // Ignore clipboard errors
                        }
                      })();
                    }}
                    icon={
                      copiedTempPassword ? (
                        <Check className="h-3.5 w-3.5 text-[#15803D]" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )
                    }
                    className="h-9.5 px-2.5 text-xs"
                  >
                    {copiedTempPassword ? 'Tersalin' : 'Salin'}
                  </Button>
                </div>
              </div>

              {resetPasswordError ? (
                <div className="rounded-md border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#991B1B]">
                  {resetPasswordError}
                </div>
              ) : null}

              <div className="rounded-md border border-[#FCD34D] bg-[#FEF3C7] p-3 text-xs text-[#92400E]">
                Memerlukan Edge Function <code className="font-mono">admin-reset-password</code>{' '}
                yang sudah di-deploy di Supabase. Salin kata sandi sementara sebelum menyimpan dan
                minta pengguna segera menggantinya setelah login.
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-[#AEBFD2] pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setResetTarget(null)}
                  disabled={isResettingPassword}
                >
                  Batal
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  disabled={isResettingPassword || !isOnline || tempPassword.trim().length < 8}
                  onClick={() => {
                    void (async () => {
                      const nextPass = tempPassword.trim();
                      if (nextPass.length < 8) {
                        setResetPasswordError('Kata sandi sementara minimal 8 karakter.');
                        return;
                      }
                      setIsResettingPassword(true);
                      setResetPasswordError(null);
                      const result = await adminResetUserPassword(resetTarget.id, nextPass);
                      if (result.success) {
                        setStatusMessage(
                          `${result.message} Akun: ${resetTarget.email}.`
                        );
                        if (window.repoig?.audit) {
                          void window.repoig.audit.record({
                            action: 'USER_PASSWORD_RESET',
                            actorEmail: currentProfile?.email ?? '',
                            actorRole: currentProfile?.role ?? 'super_admin',
                            target: resetTarget.email,
                            details: `Kata sandi sementara ditetapkan oleh Super Admin untuk ${resetTarget.email}.`,
                          });
                        }
                        setResetTarget(null);
                      } else {
                        setResetPasswordError(result.message);
                      }
                      setIsResettingPassword(false);
                    })();
                  }}
                  icon={<KeyRound className="h-4 w-4" />}
                >
                  {isResettingPassword ? 'Menyimpan...' : 'Simpan Sandi Baru'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Delete User Confirmation Modal (Super Admin Only) */}
      {deleteTarget ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-user-modal-title"
        >
          <div className="w-full max-w-md rounded-xl border border-[#AEBFD2] bg-[#E4EBF2] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#AEBFD2] px-5 py-4">
              <div className="flex items-center gap-2 text-[#B91C1C]">
                <Trash2 className="h-4.5 w-4.5" />
                <h3 id="delete-user-modal-title" className="text-base font-bold">
                  Konfirmasi Hapus Pengguna
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={isDeleting}
                className="cursor-pointer rounded p-1 text-[#4F5D6B] hover:bg-[#CFD9E5] hover:text-[#1E1E1E]"
                aria-label="Tutup"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-4 p-5 text-sm text-[#334155]">
              <p>
                Apakah Anda yakin ingin menghapus permanen akun{' '}
                <strong className="text-[#1E1E1E]">
                  {deleteTarget.fullName || deleteTarget.email}
                </strong>{' '}
                (<span className="font-mono text-xs">{deleteTarget.email}</span>) dengan peran{' '}
                <strong>{deleteTarget.role === 'admin' ? 'Admin' : 'User'}</strong>?
              </p>
              <div className="rounded-md border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#991B1B]">
                Tindakan ini permanen dan akan menghapus akun dari Supabase Auth serta tabel profil.
                Pastikan Edge Function <code className="font-mono">admin-delete-user</code> sudah
                di-deploy di proyek Supabase Anda.
              </div>
              <div className="flex items-center justify-end gap-2 border-t border-[#AEBFD2] pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setDeleteTarget(null)}
                  disabled={isDeleting}
                >
                  Batal
                </Button>
                <Button
                  type="button"
                  variant="danger"
                  disabled={isDeleting || !isOnline}
                  onClick={() => {
                    void (async () => {
                      setIsDeleting(true);
                      setErrorMessage(null);
                      setStatusMessage(null);
                      const result = await adminDeleteUserAccount(deleteTarget.id);
                      if (result.success) {
                        setUsers((prev) => prev.filter((u) => u.id !== deleteTarget.id));
                        setStatusMessage(result.message);
                        if (window.repoig?.audit) {
                          void window.repoig.audit.record({
                            action: 'USER_DELETE',
                            actorEmail: currentProfile?.email ?? '',
                            actorRole: currentProfile?.role ?? 'super_admin',
                            target: deleteTarget.email,
                            details: `Akun ${deleteTarget.role} (${deleteTarget.email}) dihapus oleh Super Admin.`,
                          });
                        }
                        onUsersChanged?.();
                        setDeleteTarget(null);
                      } else {
                        setErrorMessage(result.message);
                        setDeleteTarget(null);
                      }
                      setIsDeleting(false);
                    })();
                  }}
                  icon={<Trash2 className="h-4 w-4" />}
                >
                  {isDeleting ? 'Menghapus...' : 'Hapus Permanen'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
