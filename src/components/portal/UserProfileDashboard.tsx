import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import garudaPancasila from '@/assets/branding/garuda-pancasila.jpg';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { RECENT_READS_STORAGE_KEY } from '@/components/viewer/BuiltInViewerModal';
import {
  BiodataCardIcon2D,
  BookmarkShelfIcon2D,
  ExitDoorIcon2D,
  FlipbookIcon2D,
  HistoryClockIcon2D,
  KeyShieldIcon2D,
  PdfToolsIcon2D,
  ReaderDashboardIcon2D,
  VerifiedSealIcon2D,
} from '@/components/viewer/ViewerIcons2D';
import { ProfilePage } from '@/pages/ProfilePage';
import { cn } from '@/utils/cn';
import { COLLECTION_TYPE_LABELS } from '@/utils/formatters';
import type { ReactElement } from 'react';
import type { RecentReadEntry } from '@/components/viewer/BuiltInViewerModal';
import type { UserProfile } from '@/types/auth';
import type { CollectionRecord } from '@/types/collection';
import type { CollectionType } from '@/types/ipc';

export interface UserProfileDashboardProps {
  profile: UserProfile | null;
  records: CollectionRecord[];
  totalCatalogCount: number;
  isAdminPreview?: boolean;
  onOpenCatalog: (collectionType?: CollectionType | 'ALL') => void;
  onOpenPdfStudio: () => void;
  onOpenChangePassword: () => void;
  onSignOut?: () => Promise<void>;
}

interface BookmarkSummary {
  recordId: number;
  title: string;
  pages: number[];
}

const PILLAR_LIST: CollectionType[] = ['PETA', 'SERI_BIG', 'KARYA_STAF', 'EBOOK_OA'];

function computeProfileCompleteness(profile: UserProfile | null): {
  percent: number;
  filled: number;
  total: number;
} {
  if (!profile) {
    return { percent: 0, filled: 0, total: 6 };
  }
  const fields = [
    profile.fullName,
    profile.nipUnit,
    profile.unitKerja,
    profile.jabatan,
    profile.phone,
    profile.city,
  ];
  const filled = fields.filter((val) => typeof val === 'string' && val.trim().length > 0).length;
  return {
    percent: Math.round((filled / fields.length) * 100),
    filled,
    total: fields.length,
  };
}

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) {
    return 'RB';
  }
  return parts
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join('');
}

function loadRecentReads(): RecentReadEntry[] {
  try {
    const raw = localStorage.getItem(RECENT_READS_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw) as RecentReadEntry[];
    return Array.isArray(parsed) ? parsed.slice(0, 6) : [];
  } catch {
    return [];
  }
}

function loadBookmarkSummaries(records: CollectionRecord[]): BookmarkSummary[] {
  const results: BookmarkSummary[] = [];
  const titleById = new Map<number, string>(records.map((r) => [r.id, r.title]));

  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith('repoig_pdf_bookmarks_')) {
        continue;
      }
      const idNum = Number(key.replace('repoig_pdf_bookmarks_', ''));
      if (Number.isNaN(idNum)) {
        continue;
      }
      const raw = localStorage.getItem(key);
      if (!raw) {
        continue;
      }
      const items = JSON.parse(raw) as Array<{ pageNumber: number }>;
      if (Array.isArray(items) && items.length > 0) {
        results.push({
          recordId: idNum,
          title: titleById.get(idNum) ?? `Koleksi #${idNum}`,
          pages: items.map((x) => x.pageNumber).sort((a, b) => a - b),
        });
      }
    }
  } catch {
    return [];
  }
  return results.slice(0, 6);
}

/**
 * User / Reader Profile Dashboard featuring the user's profile photo, the Indonesian
 * Garuda Pancasila emblem, reading history, bookmarks, pillar shortcuts, and account
 * actions (Ubah Sandi & Keluar). Wraps the full biodata editor behind a single button.
 */
export function UserProfileDashboard({
  profile,
  records,
  totalCatalogCount,
  isAdminPreview = false,
  onOpenCatalog,
  onOpenPdfStudio,
  onOpenChangePassword,
  onSignOut,
}: UserProfileDashboardProps): ReactElement {
  const [showBiodataForm, setShowBiodataForm] = useState(false);
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!profile?.id || !window.repoig?.profile?.getPhoto) {
      setPhotoDataUrl(null);
      return;
    }
    let cancelled = false;
    void window.repoig.profile.getPhoto(profile.id).then((res) => {
      if (!cancelled) {
        setPhotoDataUrl(res.success && res.data?.dataUrl ? res.data.dataUrl : null);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [profile?.id, showBiodataForm]);

  const completeness = useMemo(() => computeProfileCompleteness(profile), [profile]);
  const recentReads = useMemo(() => loadRecentReads(), []);
  const bookmarkSummaries = useMemo(() => loadBookmarkSummaries(records), [records]);
  const totalBookmarkedPages = useMemo(
    () => bookmarkSummaries.reduce((sum, item) => sum + item.pages.length, 0),
    [bookmarkSummaries]
  );

  const pillarCounts = useMemo(() => {
    const counts: Record<CollectionType, number> = {
      PETA: 0,
      SERI_BIG: 0,
      KARYA_STAF: 0,
      EBOOK_OA: 0,
    };
    for (const rec of records) {
      counts[rec.collection_type] += 1;
    }
    return counts;
  }, [records]);

  const displayName =
    profile?.fullName || profile?.nickname || profile?.email || 'Pembaca RepoBIG';

  // Dedicated Biodata Edit Menu View (Ubah Sandi & Keluar hidden inside biodata form)
  if (showBiodataForm) {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button
            variant="outline"
            onClick={() => setShowBiodataForm(false)}
            icon={<ArrowLeft className="h-4 w-4" />}
          >
            Kembali ke Dashboard Pembaca
          </Button>
          <span className="text-xs font-medium text-[#4F5D6B]">
            Formulir Pengisian Biodata Pembaca
          </span>
        </div>

        <ProfilePage
          hideAccountActions
          onOpenChangePassword={onOpenChangePassword}
          onSignOut={isAdminPreview ? undefined : onSignOut}
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header / Identity Card with Profile Photo & Garuda Pancasila Emblem */}
      <Card className="overflow-hidden border-[#CBD5E1] bg-white p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            {/* Profile Photo or Initials Avatar */}
            <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl border-2 border-[#1E3A8A]/20 bg-[#EFF6FF] shadow-sm">
              {photoDataUrl ? (
                <img
                  src={photoDataUrl}
                  alt={`Foto profil ${displayName}`}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#1E3A8A] to-[#0284C7] text-xl font-bold text-white">
                  {getInitials(displayName)}
                </div>
              )}
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="flex items-center gap-2 text-xl font-bold text-[#0F172A]">
                  <ReaderDashboardIcon2D className="h-5 w-5" />
                  Dashboard Pembaca
                </h1>
                <Badge tone={completeness.percent === 100 ? 'success' : 'warning'}>
                  Profil {completeness.percent}% Lengkap
                </Badge>
              </div>
              <p className="mt-1 flex flex-wrap items-center gap-2 text-sm font-semibold text-[#1E293B]">
                <span>{displayName}</span>
                {profile?.citizenship === 'WNA' ? (
                  <span
                    className="inline-flex items-center"
                    title="Warga Negara Asing (WNA)"
                    aria-label="Warga Negara Asing"
                  >
                    <svg
                      viewBox="0 0 32 32"
                      className="h-5 w-5 select-none drop-shadow-[0_1px_1px_rgba(0,0,0,0.18)]"
                      aria-hidden="true"
                    >
                      <defs>
                        <radialGradient id="dash-wna-ocean" cx="35%" cy="30%" r="70%">
                          <stop offset="0%" stopColor="#1CA3D8" />
                          <stop offset="65%" stopColor="#0E6B8A" />
                          <stop offset="100%" stopColor="#083B52" />
                        </radialGradient>
                      </defs>
                      <circle cx="16" cy="16" r="14" fill="url(#dash-wna-ocean)" />
                      <path
                        d="M11 6.5L15 5.2L19 6.2L17 8.4L12.5 8.1Z"
                        fill="#F1F5F9"
                        opacity="0.92"
                      />
                    </svg>
                  </span>
                ) : (
                  <span
                    className="inline-flex items-center gap-1.5"
                    title="Warga Negara Indonesia (WNI)"
                    aria-label="Warga Negara Indonesia"
                  >
                    <svg
                      viewBox="0 0 24 16"
                      className="h-4 w-6 rounded-[2px] border border-slate-300/80"
                      aria-hidden="true"
                    >
                      <rect width="24" height="8" fill="#CE1126" />
                      <rect y="8" width="24" height="8" fill="#FFFFFF" />
                    </svg>
                    <img
                      src={garudaPancasila}
                      alt="Garuda Pancasila"
                      className="h-6 w-auto select-none object-contain mix-blend-multiply"
                    />
                  </span>
                )}
              </p>
              <p className="text-xs text-[#64748B]">
                {[profile?.unitKerja, profile?.jabatan, profile?.email]
                  .filter(Boolean)
                  .join(' • ') ||
                  'Lengkapi biodata Anda agar administrasi perpustakaan lebih akurat.'}
              </p>

              {/* Progress bar */}
              <div className="mt-3 flex items-center gap-3">
                <div className="h-2 w-48 overflow-hidden rounded-full bg-slate-200">
                  <div
                    className={cn(
                      'h-full rounded-full transition-all duration-300',
                      completeness.percent === 100 ? 'bg-emerald-500' : 'bg-[#1E3A8A]'
                    )}
                    style={{ width: `${completeness.percent}%` }}
                  />
                </div>
                <span className="text-[11px] font-medium text-[#64748B]">
                  {completeness.filled}/{completeness.total} data utama terisi
                </span>
              </div>
            </div>
          </div>

          {/* Right: Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              onClick={() => setShowBiodataForm(true)}
              icon={<BiodataCardIcon2D className="h-4 w-4" />}
            >
              Lengkapi / Edit Biodata
            </Button>
            <Button
              variant="outline"
              onClick={onOpenChangePassword}
              icon={<KeyShieldIcon2D className="h-4 w-4" />}
            >
              Ubah Sandi
            </Button>
            {!isAdminPreview && onSignOut ? (
              <Button
                variant="outline"
                onClick={() => void onSignOut()}
                icon={<ExitDoorIcon2D className="h-4 w-4" />}
                className="border-[#FECACA] text-[#B91C1C] hover:bg-[#FEF2F2]"
              >
                Keluar
              </Button>
            ) : null}
          </div>
        </div>
      </Card>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-[#CBD5E1] bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#64748B]">Koleksi Tersedia</span>
            <FlipbookIcon2D className="h-5 w-5 text-[#1E3A8A]" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-[#0F172A]">
            {totalCatalogCount.toLocaleString('id-ID')}
          </div>
          <div className="mt-0.5 text-[11px] text-[#64748B]">Siap dibaca offline</div>
        </Card>

        <Card className="border-[#CBD5E1] bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#64748B]">Riwayat Bacaan</span>
            <HistoryClockIcon2D className="h-5 w-5" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-[#0F172A]">
            {recentReads.length}
          </div>
          <div className="mt-0.5 text-[11px] text-[#64748B]">Naskah terakhir dibuka</div>
        </Card>

        <Card className="border-[#CBD5E1] bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#64748B]">Halaman Ditandai</span>
            <BookmarkShelfIcon2D className="h-5 w-5" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-[#0F172A]">
            {totalBookmarkedPages}
          </div>
          <div className="mt-0.5 text-[11px] text-[#64748B]">
            Dari {bookmarkSummaries.length} buku
          </div>
        </Card>

        <Card className="border-[#CBD5E1] bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#64748B]">Status Biodata</span>
            <VerifiedSealIcon2D className="h-5 w-5" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-[#0F172A]">
            {completeness.percent}%
          </div>
          <div className="mt-0.5 text-[11px] text-[#64748B]">
            {completeness.percent === 100 ? 'Biodata lengkap' : 'Perlu dilengkapi'}
          </div>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Reading History & Bookmarks */}
        <div className="space-y-5 lg:col-span-7">
          <Card className="border-[#CBD5E1] bg-white p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-bold text-[#0F172A]">
                <HistoryClockIcon2D className="h-4 w-4" />
                Riwayat Bacaan Terakhir
              </h2>
              <button
                type="button"
                onClick={() => onOpenCatalog('ALL')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E3A8A] hover:underline"
              >
                Lihat Semua Koleksi
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {recentReads.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-6 text-center text-xs text-[#64748B]">
                Belum ada riwayat bacaan. Buka salah satu e-book atau peta di Katalog untuk mulai
                membaca.
              </div>
            ) : (
              <ul className="divide-y divide-[#E2E8F0]">
                {recentReads.map((item) => (
                  <li
                    key={item.recordId}
                    className="flex items-center justify-between gap-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-[#0F172A]">
                        {item.title}
                      </div>
                      <div className="text-[11px] text-[#64748B]">
                        {new Date(item.openedAt).toLocaleString('id-ID')}
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      onClick={() => onOpenCatalog('ALL')}
                      icon={<FlipbookIcon2D className="h-3.5 w-3.5 text-[#1E3A8A]" />}
                      className="h-7.5 shrink-0 px-2.5 text-xs"
                    >
                      Buka
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="border-[#CBD5E1] bg-white p-5">
            <div className="mb-3 flex items-center gap-2">
              <BookmarkShelfIcon2D className="h-4 w-4" />
              <h2 className="text-sm font-bold text-[#0F172A]">Bookmark &amp; Halaman Ditandai</h2>
            </div>

            {bookmarkSummaries.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-6 text-center text-xs text-[#64748B]">
                Belum ada halaman yang ditandai. Saat membaca PDF, tekan tombol{' '}
                <strong className="text-[#1E3A8A]">Bookmark</strong> (atau huruf{' '}
                <kbd className="rounded border px-1 font-mono text-[10px]">B</kbd>) untuk menyimpan
                posisi halaman.
              </div>
            ) : (
              <ul className="space-y-2">
                {bookmarkSummaries.map((bm) => (
                  <li
                    key={bm.recordId}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold text-[#0F172A]">{bm.title}</div>
                      <div className="mt-0.5 text-[11px] text-[#64748B]">
                        Halaman: {bm.pages.slice(0, 6).join(', ')}
                        {bm.pages.length > 6 ? ` (+${bm.pages.length - 6} lagi)` : ''}
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      onClick={() => onOpenCatalog('ALL')}
                      className="h-7 shrink-0 px-2.5 text-[11px]"
                    >
                      Lihat
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        {/* Right: Quick Shortcuts & Pillar Summary */}
        <div className="space-y-5 lg:col-span-5">
          <Card className="border-[#CBD5E1] bg-white p-5">
            <h2 className="mb-3 text-sm font-bold text-[#0F172A]">Jelajahi Berdasarkan Pilar</h2>
            <div className="grid grid-cols-1 gap-2">
              {PILLAR_LIST.map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => onOpenCatalog(type)}
                  className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-left transition-colors hover:border-[#93C5FD] hover:bg-[#EFF6FF]"
                >
                  <Badge tone={type}>{COLLECTION_TYPE_LABELS[type]}</Badge>
                  <span className="font-mono text-xs font-bold text-[#1E3A8A]">
                    {pillarCounts[type]} item
                  </span>
                </button>
              ))}
            </div>
          </Card>

          <Card className="border-[#CBD5E1] bg-white p-5">
            <h2 className="mb-3 text-sm font-bold text-[#0F172A]">Menu Cepat Pembaca</h2>
            <div className="space-y-2">
              <Button
                variant="outline"
                onClick={() => onOpenCatalog('ALL')}
                icon={<FlipbookIcon2D className="h-4 w-4 text-[#1E3A8A]" />}
                className="h-9.5 w-full justify-start text-xs font-semibold"
              >
                Buka Katalog Koleksi
              </Button>
              <Button
                variant="outline"
                onClick={onOpenPdfStudio}
                icon={<PdfToolsIcon2D className="h-4 w-4" />}
                className="h-9.5 w-full justify-start text-xs font-semibold"
              >
                Studio PDF Offline
              </Button>
              <Button
                variant="outline"
                onClick={() => setShowBiodataForm(true)}
                icon={<BiodataCardIcon2D className="h-4 w-4" />}
                className="h-9.5 w-full justify-start text-xs font-semibold"
              >
                Isi / Perbarui Biodata Saya
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
