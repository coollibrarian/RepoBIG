import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUp,
  Home,
  LogIn,
  RotateCcw,
  Search,
  Wifi,
  WifiOff,
} from 'lucide-react';
import logoBig from '@/assets/branding/logo-big.png';
import logoLibBig from '@/assets/branding/logo-lib-big.jpg';
import { ProfileBadgeIcon2D } from '@/components/brand/FeatureIcons2D';
import { InstitutionalAccentStrip, PillarEmblem2D } from '@/components/brand/GeospatialElements2D';
import { CatalogIcon2D, PdfStudioIcon2D } from '@/components/brand/SidebarIcons2D';
import { UserProfileDashboard } from '@/components/portal/UserProfileDashboard';
import { UserWelcomePage } from '@/components/portal/UserWelcomePage';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { INPUT_CLASS_NAME } from '@/components/ui/FormField';
import { CatalogList } from '@/pages/CatalogList';
import { cn } from '@/utils/cn';
import { COLLECTION_TYPE_LABELS } from '@/utils/formatters';
import type { ReactElement } from 'react';
import type { UserProfile } from '@/types/auth';
import type { CollectionListFilter, CollectionRecord } from '@/types/collection';
import type { CollectionType } from '@/types/ipc';

export interface UserPortalProps {
  records: CollectionRecord[];
  allRecords?: CollectionRecord[];
  totalCount?: number;
  page?: number;
  pageSize?: number;
  totalPages?: number;
  isLoading: boolean;
  errorMessage: string | null;
  filter: CollectionListFilter;
  profile: UserProfile | null;
  isOnline: boolean;
  isOfflineGuest: boolean;
  isAdminPreview?: boolean;
  onFilterChange: (nextFilter: CollectionListFilter) => void;
  onRefresh: () => void;
  onOpenChangePassword: () => void;
  onSignOut: () => Promise<void>;
  onExitPreview?: () => void;
}

const PdfStudio = lazy(() =>
  import('@/pages/PdfStudio').then((m) => ({ default: m.PdfStudio }))
);

type PortalTab = 'welcome' | 'catalog' | 'pdf_studio' | 'profile';

const PILLAR_TYPES: CollectionType[] = ['PETA', 'SERI_BIG', 'KARYA_STAF', 'EBOOK_OA'];

const noop = (): void => {};
const noopAsync = async (): Promise<void> => {};

/**
 * Minimalist, high-clarity User (Reader) portal with official BIG logo on the left
 * (click to refresh page) and Perpustakaan BIG logo positioned cleanly on the right.
 */
export function UserPortal({
  records,
  allRecords,
  totalCount,
  page,
  pageSize,
  totalPages,
  isLoading,
  errorMessage,
  filter,
  profile,
  isOnline,
  isOfflineGuest,
  isAdminPreview = false,
  onFilterChange,
  onRefresh,
  onOpenChangePassword,
  onSignOut,
  onExitPreview,
}: UserPortalProps): ReactElement {
  const [activeTab, setActiveTab] = useState<PortalTab>('welcome');
  const [showScrollTop, setShowScrollTop] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'auto' });
    setShowScrollTop(false);
  }, [activeTab]);

  const handlePortalScroll = (): void => {
    const top = scrollContainerRef.current?.scrollTop ?? 0;
    setShowScrollTop(top > 220);
  };

  const handleScrollToTop = (): void => {
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isProfileIncomplete = Boolean(
    !isOfflineGuest &&
      profile &&
      (!profile.fullName.trim() ||
        !profile.unitKerja.trim() ||
        !profile.citizenship ||
        !profile.city.trim())
  );

  const handleHeroSearch = (query: string): void => {
    onFilterChange({
      ...filter,
      search: query,
      collectionType: 'ALL',
    });
    setActiveTab('catalog');
  };

  const handleOpenPillar = (type: CollectionType | 'ALL'): void => {
    onFilterChange({
      ...filter,
      collectionType: type,
    });
    setActiveTab('catalog');
  };

  const catalogTotalsSource = allRecords && allRecords.length >= 0 ? allRecords : records;

  const pillarCounts = useMemo(() => {
    const counts: Record<CollectionType, number> = {
      PETA: 0,
      SERI_BIG: 0,
      KARYA_STAF: 0,
      EBOOK_OA: 0,
    };
    for (const record of catalogTotalsSource) {
      counts[record.collection_type] += 1;
    }
    return counts;
  }, [catalogTotalsSource]);

  const displayName =
    profile?.nickname?.trim() ||
    profile?.fullName?.trim() ||
    profile?.email ||
    'Pengunjung Offline';
  const hasActiveFilter = Boolean(
    filter.search ||
    (filter.collectionType && filter.collectionType !== 'ALL') ||
    filter.publishYear ||
    filter.scale
  );

  return (
    <div
      ref={scrollContainerRef}
      onScroll={handlePortalScroll}
      className="no-scrollbar flex h-screen flex-col overflow-y-auto bg-[#CFD8E3] text-[#1E1E1E]"
    >
      <InstitutionalAccentStrip />

      <header className="flex h-18 shrink-0 items-center justify-between gap-4 border-b border-[#AEBFD2] bg-[#DAE2EC] px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#AEBFD2] bg-[#E4EBF2] p-1 shadow-xs transition-colors hover:border-[#0B4F9E] hover:bg-[#DAE4F0] focus:outline-none focus:ring-2 focus:ring-[#0B4F9E]/30"
            title="Klik logo untuk memuat ulang halaman"
            aria-label="Muat ulang halaman"
          >
            <img
              src={logoBig}
              alt="Logo Badan Informasi Geospasial"
              className="h-full w-full object-contain"
            />
          </button>
          <div className="min-w-0">
            <div className="truncate text-base font-bold leading-tight text-[#0B4F9E]">
              Repo<span className="text-[#1E1E1E]">BIG</span>{' '}
              <span className="font-semibold text-[#1E1E1E]">| Portal Pembaca</span>
            </div>
            <div className="truncate text-xs text-[#4F5D6B]">
              Repositori Badan Informasi Geospasial BIG
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={cn(
              'hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold lg:inline-flex',
              isOnline
                ? 'border-[#9ED0AC] bg-[#DCEFE2] text-[#1A6B33]'
                : 'border-[#E6BD74] bg-[#F7EBD3] text-[#834E08]'
            )}
          >
            {isOnline ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
            {isOnline ? 'Online' : 'Offline'}
          </span>

          <div className="hidden items-center gap-2 rounded-md border border-[#AEBFD2] bg-[#E4EBF2] px-3 py-1.5 text-xs md:flex">
            <ProfileBadgeIcon2D className="h-4.5 w-4.5 shrink-0" />
            <span className="max-w-[140px] truncate font-semibold text-[#1E1E1E]">
              {displayName}
            </span>
            <Badge tone="neutral">Pembaca</Badge>
          </div>

          <Button
            variant={activeTab === 'welcome' ? 'secondary' : 'outline'}
            onClick={() => setActiveTab('welcome')}
            icon={<Home className="h-4 w-4" />}
          >
            <span className="hidden sm:inline">Beranda</span>
          </Button>

          <Button
            variant={activeTab === 'catalog' ? 'secondary' : 'outline'}
            onClick={() => setActiveTab('catalog')}
            icon={<CatalogIcon2D className="h-4.5 w-4.5" />}
          >
            <span className="hidden sm:inline">Katalog</span>
          </Button>

          {!isOfflineGuest ? (
            <Button
              variant={activeTab === 'profile' ? 'secondary' : 'outline'}
              onClick={() => setActiveTab('profile')}
              icon={<ProfileBadgeIcon2D className="h-4.5 w-4.5" />}
            >
              <span className="hidden sm:inline">Profil Saya</span>
            </Button>
          ) : null}

          <Button
            variant={activeTab === 'pdf_studio' ? 'secondary' : 'outline'}
            onClick={() => setActiveTab('pdf_studio')}
            icon={<PdfStudioIcon2D active={activeTab === 'pdf_studio'} className="h-4.5 w-4.5" />}
            title="Buka Studio PDF Offline (Ubah ke PDF, Merge, Compress, Split, dll.)"
          >
            <span className="hidden sm:inline">Studio PDF</span>
          </Button>

          {isAdminPreview && onExitPreview ? (
            <Button
              variant="primary"
              onClick={onExitPreview}
              icon={<ArrowLeft className="h-4 w-4" />}
            >
              Kembali ke Admin
            </Button>
          ) : isOfflineGuest ? (
            <Button
              variant="outline"
              onClick={() => void onSignOut()}
              icon={<LogIn className="h-4 w-4" />}
            >
              Masuk Akun
            </Button>
          ) : null}

          {/* Perpustakaan BIG Logo separated cleanly on the right of the header */}
          <div
            className="hidden shrink-0 items-center rounded-lg border border-[#AEBFD2] bg-[#E4EBF2] p-1 sm:flex"
            title="Perpustakaan BIG"
          >
            <img
              src={logoLibBig}
              alt="Logo Perpustakaan BIG"
              className="h-9 w-9 object-contain mix-blend-multiply"
            />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-5 p-4 sm:p-6">
        {!isOnline && (profile?.role === 'admin' || profile?.role === 'super_admin') ? (
          <Card className="border-[#E6BD74] bg-[#F7EBD3] p-3.5 text-xs font-medium text-[#834E08]">
            Koneksi internet terputus. Fitur Admin dinonaktifkan sementara, Anda dialihkan ke
            Portal Pembaca (Mode Baca Lokal).
          </Card>
        ) : null}

        {isProfileIncomplete && activeTab === 'catalog' ? (
          <Card className="flex flex-wrap items-center justify-between gap-3 border-[#96B8E2] bg-[#D0E2F7] p-4 text-xs text-[#1E1E1E]">
            <div>
              <div className="font-bold text-[#0B4F9E]">Biodata Profil Belum Dilengkapi</div>
              <p className="mt-0.5 text-[#3B4754]">
                Akun Anda dibuat oleh Admin. Silakan lengkapi biodata pribadi Anda pada menu{' '}
                <strong>Profil Saya</strong>.
              </p>
            </div>
            <Button
              variant="primary"
              onClick={() => setActiveTab('profile')}
              icon={<ProfileBadgeIcon2D className="h-4.5 w-4.5" />}
            >
              Lengkapi Profil Sekarang
            </Button>
          </Card>
        ) : null}

        {activeTab === 'welcome' ? (
          <UserWelcomePage
            displayName={displayName}
            records={catalogTotalsSource}
            isOfflineGuest={isOfflineGuest}
            isProfileIncomplete={isProfileIncomplete}
            onSearchSubmit={handleHeroSearch}
            onOpenPillar={handleOpenPillar}
            onOpenCatalog={() => setActiveTab('catalog')}
            onOpenPdfStudio={() => setActiveTab('pdf_studio')}
            onOpenProfile={() => setActiveTab('profile')}
          />
        ) : activeTab === 'pdf_studio' ? (
          <div className="space-y-4">
            <div>
              <Button
                variant="outline"
                onClick={() => setActiveTab('catalog')}
                icon={<ArrowLeft className="h-4 w-4" />}
              >
                Kembali ke Katalog Koleksi
              </Button>
            </div>
            <Suspense
              fallback={
                <div className="py-12 text-center text-sm text-[#4F5D6B]">
                  Memuat Studio PDF Offline...
                </div>
              }
            >
              <PdfStudio records={[]} isUserMode={true} />
            </Suspense>
          </div>
        ) : activeTab === 'profile' && !isOfflineGuest ? (
          <div className="space-y-4">
            <UserProfileDashboard
              profile={profile}
              records={allRecords ?? records}
              totalCatalogCount={totalCount ?? (allRecords ?? records).length}
              isAdminPreview={isAdminPreview}
              onOpenCatalog={(type) => {
                onFilterChange({
                  ...filter,
                  collectionType: type ?? 'ALL',
                  page: 1,
                });
                setActiveTab('catalog');
              }}
              onOpenPdfStudio={() => setActiveTab('pdf_studio')}
              onOpenChangePassword={onOpenChangePassword}
              onSignOut={isAdminPreview ? undefined : onSignOut}
            />
          </div>
        ) : (
          <>
            <Card className="p-5 sm:p-6">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                <div>
                  <h1 className="text-xl font-bold text-[#1E1E1E]">
                    Cari &amp; Baca Koleksi Perpustakaan
                  </h1>
                  <p className="mt-1 text-sm text-[#3B4754]">
                    Ketik kata kunci di bawah atau pilih jenis koleksi untuk langsung membuka
                    dokumen.
                  </p>
                </div>

                {hasActiveFilter ? (
                  <Button
                    variant="outline"
                    onClick={() =>
                      onFilterChange({
                        search: '',
                        collectionType: 'ALL',
                        publishYear: null,
                        scale: '',
                      })
                    }
                    icon={<RotateCcw className="h-4 w-4" />}
                  >
                    Tampilkan Semua
                  </Button>
                ) : null}
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-12">
                <div className="relative md:col-span-8">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4F5D6B]" />
                  <input
                    type="search"
                    value={filter.search}
                    onChange={(event) => onFilterChange({ ...filter, search: event.target.value })}
                    placeholder="Cari judul peta/buku, nama pengarang, NLP, atau wilayah..."
                    className={cn(INPUT_CLASS_NAME, 'h-11 pl-10 text-sm')}
                    aria-label="Cari koleksi perpustakaan"
                  />
                </div>

                <div className="md:col-span-2">
                  <input
                    type="text"
                    value={filter.scale ?? ''}
                    onChange={(event) => onFilterChange({ ...filter, scale: event.target.value })}
                    placeholder="Skala (1:25.000)"
                    className={cn(INPUT_CLASS_NAME, 'h-11 font-mono')}
                    aria-label="Filter Skala Peta"
                  />
                </div>

                <div className="md:col-span-2">
                  <input
                    type="number"
                    value={filter.publishYear ?? ''}
                    onChange={(event) => {
                      const raw = event.target.value;
                      const parsed = raw ? Number(raw) : null;
                      onFilterChange({
                        ...filter,
                        publishYear: parsed && !Number.isNaN(parsed) ? parsed : null,
                      });
                    }}
                    placeholder="Tahun Terbit"
                    className={cn(INPUT_CLASS_NAME, 'h-11 font-mono')}
                    aria-label="Filter Tahun Terbit"
                  />
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => onFilterChange({ ...filter, collectionType: 'ALL' })}
                  className={cn(
                    'inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors',
                    filter.collectionType === 'ALL'
                      ? 'border-[#0B4F9E] bg-[#C8DCF2] text-[#0B4F9E]'
                      : 'border-[#AEBFD2] bg-[#D8E2EC] text-[#2C3744] hover:bg-[#CFD9E5]'
                  )}
                >
                  <span>Semua Koleksi</span>
                  <span className="rounded bg-[#EBF0F6] px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-[#1E1E1E]">
                    {records.length}
                  </span>
                </button>

                {PILLAR_TYPES.map((type) => {
                  const isSelected = filter.collectionType === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => onFilterChange({ ...filter, collectionType: type })}
                      className={cn(
                        'inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors',
                        isSelected
                          ? 'border-[#0B4F9E] bg-[#C8DCF2] text-[#0B4F9E]'
                          : 'border-[#AEBFD2] bg-[#D8E2EC] text-[#2C3744] hover:bg-[#CFD9E5]'
                      )}
                    >
                      <PillarEmblem2D type={type} size="sm" />
                      <span>{COLLECTION_TYPE_LABELS[type]}</span>
                      <span className="rounded bg-[#EBF0F6] px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-[#1E1E1E]">
                        {pillarCounts[type]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </Card>

            <CatalogList
              records={records}
              totalCount={totalCount}
              page={page}
              pageSize={pageSize}
              totalPages={totalPages}
              isLoading={isLoading}
              errorMessage={errorMessage}
              isReadOnly={true}
              hideHeaderAndFilters={true}
              filter={filter}
              onFilterChange={onFilterChange}
              onRefresh={onRefresh}
              onCreateNew={noop}
              onEdit={noop}
              onDuplicate={noop}
              onDelete={noopAsync}
            />
          </>
        )}
      </main>

      {showScrollTop ? (
        <button
          type="button"
          onClick={handleScrollToTop}
          title="Kembali ke atas"
          aria-label="Kembali ke atas"
          className="fixed right-5 bottom-5 z-40 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#3884D8]/60 bg-[#0B4F9E] text-white shadow-md transition-colors hover:bg-[#083A75] focus:outline-none focus:ring-2 focus:ring-[#F5A623]"
        >
          <ArrowUp className="h-4.5 w-4.5" />
        </button>
      ) : null}
    </div>
  );
}
