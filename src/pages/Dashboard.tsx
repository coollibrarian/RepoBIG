import { useMemo, useState } from 'react';
import { Layers } from 'lucide-react';
import {
  ActivityPulseIcon2D,
  AgeCalendarIcon2D,
  BarStatsIcon2D,
  DonutChartIcon2D,
  LocationPinIcon2D,
  RefreshCycleIcon2D,
  RoleBriefcaseIcon2D,
  TrendCurveIcon2D,
  UnitBuildingIcon2D,
} from '@/components/brand/FeatureIcons2D';
import { PillarEmblem2D } from '@/components/brand/GeospatialElements2D';
import {
  AddCollectionIcon2D,
  CatalogIcon2D,
  UsersIcon2D,
} from '@/components/brand/SidebarIcons2D';
import {
  AvailabilityDonutChart,
  PillarBarChart,
  SmoothCurveChart,
} from '@/components/charts/SystemCharts';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { cn } from '@/utils/cn';
import { COLLECTION_TYPE_LABELS, formatBytes } from '@/utils/formatters';
import { computeUserAnalytics } from '@/utils/userAnalytics';
import type { ReactElement } from 'react';
import type { CurveDataPoint } from '@/components/charts/SystemCharts';
import type { UserProfile } from '@/types/auth';
import type { CollectionRecord } from '@/types/collection';
import type { CollectionType, StorageStats } from '@/types/ipc';

export interface DashboardProps {
  stats: StorageStats | null;
  records: CollectionRecord[];
  users: UserProfile[];
  isLoadingUsers?: boolean;
  isOnline: boolean;
  isLoading: boolean;
  errorMessage: string | null;
  isReadOnly: boolean;
  onRefresh: () => void;
  onCreateNew?: () => void;
  onOpenCatalog?: () => void;
  onOpenUsers?: () => void;
}

type CurveMode = 'monthly_input' | 'publish_year';
type StatsScope = 'all' | 'collections' | 'users';

const PILLAR_ORDER: CollectionType[] = ['PETA', 'SERI_BIG', 'KARYA_STAF', 'EBOOK_OA'];

const PILLAR_CHART_COLORS: Record<CollectionType, string> = {
  PETA: '#0B4F9E',
  SERI_BIG: '#1F7A3A',
  KARYA_STAF: '#0095D9',
  EBOOK_OA: '#F5A623',
};

const MONTH_SHORT_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

function buildMonthlyInputCurve(records: CollectionRecord[]): CurveDataPoint[] {
  const counts = new Map<string, number>();
  for (const record of records) {
    const raw = record.created_at?.slice(0, 7);
    if (raw && /^\d{4}-\d{2}$/.test(raw)) {
      counts.set(raw, (counts.get(raw) ?? 0) + 1);
    }
  }
  const sortedKeys = Array.from(counts.keys()).sort().slice(-10);
  return sortedKeys.map((ym) => {
    const [year, monthStr] = ym.split('-');
    const monthIndex = Math.max(0, Math.min(11, Number(monthStr) - 1));
    return {
      label: `${MONTH_SHORT_ID[monthIndex]} ${year.slice(2)}`,
      value: counts.get(ym) ?? 0,
      detail: ym,
    };
  });
}

function buildPublishYearCurve(records: CollectionRecord[]): CurveDataPoint[] {
  const counts = new Map<number, number>();
  for (const record of records) {
    if (typeof record.publish_year === 'number' && record.publish_year > 0) {
      counts.set(record.publish_year, (counts.get(record.publish_year) ?? 0) + 1);
    }
  }
  const sortedYears = Array.from(counts.keys())
    .sort((a, b) => a - b)
    .slice(-10);
  return sortedYears.map((year) => ({
    label: String(year),
    value: counts.get(year) ?? 0,
    detail: `Tahun Terbit ${year}`,
  }));
}

/**
 * Full-statistics System Management Dashboard displaying both Collection
 * and User analytics with smooth curves, bar/donut charts, and recent activity.
 */
export function Dashboard({
  stats,
  records,
  users,
  isLoadingUsers = false,
  isOnline,
  isLoading,
  errorMessage,
  isReadOnly,
  onRefresh,
  onCreateNew,
  onOpenCatalog,
  onOpenUsers,
}: DashboardProps): ReactElement {
  const [curveMode, setCurveMode] = useState<CurveMode>('monthly_input');
  const [scope, setScope] = useState<StatsScope>('all');

  const computedSummary = useMemo(() => {
    const byPillar: Record<CollectionType, { count: number; bytes: number }> = {
      PETA: { count: 0, bytes: 0 },
      SERI_BIG: { count: 0, bytes: 0 },
      KARYA_STAF: { count: 0, bytes: 0 },
      EBOOK_OA: { count: 0, bytes: 0 },
    };

    let localFilesCount = 0;
    let externalLinksCount = 0;
    let metadataOnlyCount = 0;
    let totalBytes = 0;

    for (const rec of records) {
      byPillar[rec.collection_type].count += 1;
      byPillar[rec.collection_type].bytes += rec.file_size_bytes ?? 0;
      totalBytes += rec.file_size_bytes ?? 0;

      if (rec.file_path) {
        localFilesCount += 1;
      } else if (rec.external_url) {
        externalLinksCount += 1;
      } else {
        metadataOnlyCount += 1;
      }
    }

    if (records.length === 0 && stats?.pillarStats) {
      for (const item of stats.pillarStats) {
        byPillar[item.collectionType] = {
          count: item.count,
          bytes: item.totalBytes,
        };
      }
      totalBytes = stats.totalFilesBytes;
    }

    const totalCount = records.length > 0 ? records.length : (stats?.totalCollections ?? 0);

    return {
      byPillar,
      totalCount,
      totalBytes,
      localFilesCount,
      externalLinksCount,
      metadataOnlyCount,
    };
  }, [records, stats]);

  const userAnalytics = useMemo(() => computeUserAnalytics(users), [users]);

  const monthlyCurve = useMemo(() => buildMonthlyInputCurve(records), [records]);
  const publishYearCurve = useMemo(() => buildPublishYearCurve(records), [records]);
  const activeCurveData = curveMode === 'monthly_input' ? monthlyCurve : publishYearCurve;

  const pillarBarData = useMemo(
    () =>
      PILLAR_ORDER.map((type) => ({
        key: type,
        label: COLLECTION_TYPE_LABELS[type],
        value: computedSummary.byPillar[type].count,
        secondaryLabel: formatBytes(computedSummary.byPillar[type].bytes),
        color: PILLAR_CHART_COLORS[type],
      })),
    [computedSummary]
  );

  const availabilitySegments = useMemo(
    () => [
      {
        label: 'Berkas Digital Lokal',
        value: computedSummary.localFilesCount,
        color: '#1F7A3A',
      },
      {
        label: 'Tautan Web Eksternal',
        value: computedSummary.externalLinksCount,
        color: '#0095D9',
      },
      {
        label: 'Fisik / Metadata Saja',
        value: computedSummary.metadataOnlyCount,
        color: '#F5A623',
      },
    ],
    [computedSummary]
  );

  const latestRecords = useMemo(() => records.slice(0, 5), [records]);

  const showCollections = scope === 'all' || scope === 'collections';
  const showUsers = scope === 'all' || scope === 'users';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#1E1E1E]">Ringkasan &amp; Statistik Sistem</h2>
          <p className="mt-1 text-sm text-[#3B4754]">
            Analitik penuh koleksi 4 pilar dan manajemen pengguna RepoBIG BIG.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-md border border-[#AEBFD2] bg-[#DAE2EC] p-0.5 text-xs">
            {(
              [
                { id: 'all', label: 'Semua' },
                { id: 'collections', label: 'Koleksi' },
                { id: 'users', label: 'Pengguna' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setScope(tab.id)}
                className={cn(
                  'cursor-pointer rounded px-3 py-1.5 font-semibold transition-colors',
                  scope === tab.id
                    ? 'bg-[#0B4F9E] text-[#F1F5F9]'
                    : 'text-[#3B4754] hover:text-[#1E1E1E]'
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {!isReadOnly && onCreateNew ? (
            <Button variant="primary" onClick={onCreateNew} icon={<AddCollectionIcon2D className="h-4.5 w-4.5" />}>
              Tambah Koleksi
            </Button>
          ) : null}
          {onOpenCatalog ? (
            <Button
              variant="secondary"
              onClick={onOpenCatalog}
              icon={<CatalogIcon2D className="h-4.5 w-4.5" />}
            >
              Buka Katalog
            </Button>
          ) : null}
          <Button
            variant="outline"
            onClick={onRefresh}
            disabled={isLoading || isLoadingUsers}
            icon={
              <RefreshCycleIcon2D
                className={cn('h-4 w-4', (isLoading || isLoadingUsers) && 'animate-spin')}
              />
            }
          >
            {isLoading || isLoadingUsers ? 'Memuat...' : 'Muat Ulang'}
          </Button>
        </div>
      </div>

      {errorMessage ? (
        <Card className="border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#B91C1C]">
          {errorMessage}
        </Card>
      ) : null}

      {showCollections ? (
        <section className="space-y-5">
          {/* Collection KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <Card className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-[#4F5D6B]">
                  Total Koleksi
                </span>
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#96B8E2] bg-[#D0E2F7] text-[#0B4F9E]">
                  <Layers className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3 text-3xl font-bold tabular-nums text-[#1E1E1E]">
                {computedSummary.totalCount}
              </div>
              <div className="mt-1 text-xs text-[#4F5D6B]">
                Total berkas:{' '}
                <span className="font-mono font-semibold text-[#1E1E1E]">
                  {formatBytes(computedSummary.totalBytes)}
                </span>
              </div>
            </Card>

            {PILLAR_ORDER.map((type) => {
              const item = computedSummary.byPillar[type];
              const sharePct =
                computedSummary.totalCount > 0
                  ? Math.round((item.count / computedSummary.totalCount) * 100)
                  : 0;
              return (
                <Card key={type} className="p-5">
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone={type}>{COLLECTION_TYPE_LABELS[type]}</Badge>
                    <PillarEmblem2D type={type} size="md" />
                  </div>
                  <div className="mt-3 flex items-baseline gap-2">
                    <span className="text-3xl font-bold tabular-nums text-[#1E1E1E]">
                      {item.count}
                    </span>
                    <span className="font-mono text-xs font-semibold text-[#4F5D6B]">
                      ({sharePct}%)
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-[#4F5D6B]">
                    Berkas:{' '}
                    <span className="font-mono font-semibold text-[#1E1E1E]">
                      {formatBytes(item.bytes)}
                    </span>
                  </div>
                </Card>
              );
            })}
          </div>

          {/* Collection Charts Row 1 */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <Card className="p-5 lg:col-span-7">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#AEBFD2] pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#96B8E2] bg-[#E4EBF2]">
                    <TrendCurveIcon2D className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#1E1E1E]">
                      Kurva Pertumbuhan &amp; Tren Koleksi
                    </h3>
                    <p className="text-xs text-[#4F5D6B]">
                      Visualisasi laju katalogisasi dan sebaran tahun terbit koleksi.
                    </p>
                  </div>
                </div>

                <div className="inline-flex rounded-md border border-[#AEBFD2] bg-[#DAE2EC] p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setCurveMode('monthly_input')}
                    className={cn(
                      'cursor-pointer rounded px-2.5 py-1 font-semibold transition-colors',
                      curveMode === 'monthly_input'
                        ? 'bg-[#0B4F9E] text-[#F1F5F9]'
                        : 'text-[#3B4754] hover:text-[#1E1E1E]'
                    )}
                  >
                    Input Bulanan
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurveMode('publish_year')}
                    className={cn(
                      'cursor-pointer rounded px-2.5 py-1 font-semibold transition-colors',
                      curveMode === 'publish_year'
                        ? 'bg-[#0B4F9E] text-[#F1F5F9]'
                        : 'text-[#3B4754] hover:text-[#1E1E1E]'
                    )}
                  >
                    Tahun Terbit
                  </button>
                </div>
              </div>

              <SmoothCurveChart
                data={activeCurveData}
                strokeColor={curveMode === 'monthly_input' ? '#0B4F9E' : '#1F7A3A'}
                fillColor={curveMode === 'monthly_input' ? '#0095D9' : '#1F7A3A'}
                emptyMessage="Tambahkan koleksi pada menu Tambah Koleksi untuk menampilkan kurva tren."
              />
            </Card>

            <Card className="p-5 lg:col-span-5">
              <div className="mb-4 flex items-center gap-2.5 border-b border-[#AEBFD2] pb-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#9ED0AC] bg-[#E4EBF2]">
                  <DonutChartIcon2D className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#1E1E1E]">
                    Ketersediaan Berkas Digital
                  </h3>
                  <p className="text-xs text-[#4F5D6B]">
                    Rasio salinan lokal, tautan web, dan koleksi fisik.
                  </p>
                </div>
              </div>

              <AvailabilityDonutChart segments={availabilitySegments} centerLabel="Total Entri" />
            </Card>
          </div>

          {/* Collection Charts Row 2 */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <Card className="p-5 lg:col-span-5">
              <div className="mb-4 flex items-center gap-2.5 border-b border-[#AEBFD2] pb-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#96B8E2] bg-[#E4EBF2]">
                  <BarStatsIcon2D className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#1E1E1E]">Grafik Proporsi 4 Pilar BIG</h3>
                  <p className="text-xs text-[#4F5D6B]">
                    Perbandingan jumlah entri dan kapasitas berkas per pilar.
                  </p>
                </div>
              </div>

              <PillarBarChart data={pillarBarData} total={computedSummary.totalCount} />
            </Card>

            <Card className="overflow-hidden p-5 lg:col-span-7">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#AEBFD2] pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E6BD74] bg-[#E4EBF2]">
                    <ActivityPulseIcon2D className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#1E1E1E]">Entri Katalog Terbaru</h3>
                    <p className="text-xs text-[#4F5D6B]">
                      5 koleksi paling baru dicatat ke repositori lokal.
                    </p>
                  </div>
                </div>

                {onOpenCatalog ? (
                  <button
                    type="button"
                    onClick={onOpenCatalog}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#96B8E2] bg-[#D0E2F7] px-2.5 py-1 text-xs font-semibold text-[#0B4F9E] transition-colors hover:bg-[#BFD7F3]"
                  >
                    <CatalogIcon2D className="h-4 w-4 shrink-0" />
                    Lihat Semua Katalog
                  </button>
                ) : null}
              </div>

              {latestRecords.length === 0 ? (
                <div className="rounded-lg border border-dashed border-[#AEBFD2] bg-[#D8E2EC] px-4 py-8 text-center text-xs text-[#4F5D6B]">
                  Belum ada data koleksi tersimpan.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#AEBFD2] bg-[#D8E2EC] font-bold uppercase tracking-wide text-[#2C3744]">
                        <th className="px-3 py-2.5">Pilar</th>
                        <th className="px-3 py-2.5">Judul Koleksi</th>
                        <th className="px-3 py-2.5">Tahun</th>
                        <th className="px-3 py-2.5">No. Panggil</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#C4D1E0]">
                      {latestRecords.map((item) => (
                        <tr key={item.id} className="hover:bg-[#D8E2ED]">
                          <td className="whitespace-nowrap px-3 py-2.5">
                            <Badge tone={item.collection_type}>
                              {COLLECTION_TYPE_LABELS[item.collection_type]}
                            </Badge>
                          </td>
                          <td className="max-w-[260px] truncate px-3 py-2.5 font-semibold text-[#1E1E1E]">
                            {item.title}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2.5 font-mono text-[#3B4754]">
                            {item.publish_year ?? '-'}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2.5 font-mono text-[#1E1E1E]">
                            {item.call_number ?? '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </div>
        </section>
      ) : null}

      {showUsers ? (
        <section className="space-y-5 border-t border-[#AEBFD2] pt-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#062954] bg-[#083A75]">
                <UsersIcon2D className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-[#1E1E1E]">
                  Kurva &amp; Grafik Manajemen Pengguna
                </h3>
                <p className="text-xs text-[#4F5D6B]">
                  Pertumbuhan akun terdaftar, komposisi peran Admin/Pembaca, dan kelengkapan biodata
                  profil.
                </p>
              </div>
            </div>

            {onOpenUsers ? (
              <Button
                variant="outline"
                onClick={onOpenUsers}
                icon={
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-[#083A75] p-0.5">
                    <UsersIcon2D className="h-3.5 w-3.5" />
                  </span>
                }
              >
                Buka Kelola Pengguna
              </Button>
            ) : null}
          </div>

          {!isOnline ? (
            <Card className="border-[#E6BD74] bg-[#F7EBD3] p-4 text-xs font-medium text-[#834E08]">
              Koneksi internet tidak aktif. Grafik manajemen pengguna online akan diperbarui saat
              terhubung ke Supabase.
            </Card>
          ) : null}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="p-4">
              <div className="text-xs font-semibold uppercase tracking-wide text-[#4F5D6B]">
                Total Pengguna
              </div>
              <div className="mt-2 text-2xl font-bold tabular-nums text-[#1E1E1E]">
                {userAnalytics.totalUsers}
              </div>
              <div className="mt-0.5 text-xs text-[#4F5D6B]">Akun terdaftar di Supabase</div>
            </Card>

            <Card className="p-4">
              <div className="text-xs font-semibold uppercase tracking-wide text-[#4F5D6B]">
                Admin / Pustakawan
              </div>
              <div className="mt-2 text-2xl font-bold tabular-nums text-[#0B4F9E]">
                {userAnalytics.adminCount}
              </div>
              <div className="mt-0.5 text-xs text-[#4F5D6B]">Pengelola penuh repositori</div>
            </Card>

            <Card className="p-4">
              <div className="text-xs font-semibold uppercase tracking-wide text-[#4F5D6B]">
                Pembaca Aktif (7 Hari)
              </div>
              <div className="mt-2 text-2xl font-bold tabular-nums text-[#1F7A3A]">
                {userAnalytics.activeLast7DaysCount}
              </div>
              <div className="mt-0.5 text-xs text-[#4F5D6B]">Pengguna aktif minggu ini</div>
            </Card>

            <Card className="p-4">
              <div className="text-xs font-semibold uppercase tracking-wide text-[#4F5D6B]">
                Menunggu Isi Profil
              </div>
              <div className="mt-2 text-2xl font-bold tabular-nums text-[#834E08]">
                {userAnalytics.incompleteProfileCount}
              </div>
              <div className="mt-0.5 text-xs text-[#4F5D6B]">Biodata belum dilengkapi</div>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <Card className="p-5 lg:col-span-12 xl:col-span-6">
              <div className="mb-4 flex items-center gap-2.5 border-b border-[#AEBFD2] pb-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#96B8E2] bg-[#E4EBF2]">
                  <TrendCurveIcon2D className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-base font-bold text-[#1E1E1E]">
                    Kurva Pertumbuhan Pendaftaran User
                  </h4>
                  <p className="text-xs text-[#4F5D6B]">
                    Jumlah akun baru yang dibuat/mendaftar per bulan.
                  </p>
                </div>
              </div>

              <SmoothCurveChart
                data={userAnalytics.monthlyGrowthCurve}
                strokeColor="#0B4F9E"
                fillColor="#0095D9"
                unitLabel="akun"
                emptyMessage="Belum ada data pengguna online yang dimuat."
              />
            </Card>

            <Card className="p-5 lg:col-span-6 xl:col-span-3">
              <div className="mb-4 flex items-center gap-2.5 border-b border-[#AEBFD2] pb-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#9ED0AC] bg-[#E4EBF2]">
                  <DonutChartIcon2D className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-[#1E1E1E]">Proporsi Peran Akun</h4>
                  <p className="text-[11px] text-[#4F5D6B]">Admin vs Pembaca.</p>
                </div>
              </div>

              <AvailabilityDonutChart
                segments={userAnalytics.roleSegments}
                centerLabel="Total User"
                layout="vertical"
              />
            </Card>

            <Card className="p-5 lg:col-span-6 xl:col-span-3">
              <div className="mb-4 flex items-center gap-2.5 border-b border-[#AEBFD2] pb-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E6BD74] bg-[#E4EBF2]">
                  <BarStatsIcon2D className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-[#1E1E1E]">Kelengkapan &amp; Aktivitas</h4>
                  <p className="text-[11px] text-[#4F5D6B]">Status biodata &amp; login.</p>
                </div>
              </div>

              <PillarBarChart
                data={userAnalytics.statusBars}
                total={userAnalytics.totalUsers}
                compact={true}
              />
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <Card className="p-5">
              <div className="mb-4 flex items-center gap-2.5 border-b border-[#AEBFD2] pb-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#96B8E2] bg-[#E4EBF2]">
                  <AgeCalendarIcon2D className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-[#1E1E1E]">
                    Statistik Pengguna Berdasarkan Umur
                  </h4>
                  <p className="text-xs text-[#4F5D6B]">Distribusi kelompok usia pengguna.</p>
                </div>
              </div>
              <PillarBarChart data={userAnalytics.ageBars} total={userAnalytics.totalUsers} />
            </Card>

            <Card className="p-5">
              <div className="mb-4 flex items-center gap-2.5 border-b border-[#AEBFD2] pb-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#9ED0AC] bg-[#E4EBF2]">
                  <UnitBuildingIcon2D className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-[#1E1E1E]">
                    Statistik Pengguna Berdasarkan Unit Kerja
                  </h4>
                  <p className="text-xs text-[#4F5D6B]">Sebaran unit/instansi asal.</p>
                </div>
              </div>
              <PillarBarChart data={userAnalytics.unitBars} total={userAnalytics.totalUsers} />
            </Card>

            <Card className="p-5">
              <div className="mb-4 flex items-center gap-2.5 border-b border-[#AEBFD2] pb-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#B3E2F7] bg-[#E4EBF2]">
                  <RoleBriefcaseIcon2D className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-[#1E1E1E]">
                    Statistik Pengguna Berdasarkan Posisi / Jabatan
                  </h4>
                  <p className="text-xs text-[#4F5D6B]">Komposisi jabatan/peran kerja.</p>
                </div>
              </div>
              <PillarBarChart data={userAnalytics.positionBars} total={userAnalytics.totalUsers} />
            </Card>

            <Card className="p-5">
              <div className="mb-4 flex items-center gap-2.5 border-b border-[#AEBFD2] pb-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E6BD74] bg-[#E4EBF2]">
                  <LocationPinIcon2D className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-[#1E1E1E]">
                    Statistik Pengguna Berdasarkan Wilayah Tinggal
                  </h4>
                  <p className="text-xs text-[#4F5D6B]">Sebaran kota/kabupaten domisili.</p>
                </div>
              </div>
              <PillarBarChart data={userAnalytics.regionBars} total={userAnalytics.totalUsers} />
            </Card>
          </div>
        </section>
      ) : null}
    </div>
  );
}
