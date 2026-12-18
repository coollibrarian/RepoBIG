import { AlertTriangle, Database, FolderOpen, HardDrive, Layers, RefreshCw } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { cn } from '@/utils/cn';
import { COLLECTION_TYPE_LABELS, formatBytes, formatDateTimeId } from '@/utils/formatters';
import type { ReactElement } from 'react';
import type { StorageStats } from '@/types/ipc';

export interface DashboardProps {
  stats: StorageStats | null;
  isLoading: boolean;
  errorMessage: string | null;
  isReadOnly: boolean;
  onRefresh: () => void;
  onOpenSettings: () => void;
}

/**
 * Returns the semantic progress bar color class based on drive utilization percentage.
 */
function getProgressBarColor(usedPercent: number): string {
  if (usedPercent > 80) {
    return 'bg-[#B91C1C]';
  }
  if (usedPercent >= 65) {
    return 'bg-[#B45309]';
  }
  return 'bg-[#15803D]';
}

/**
 * Dashboard page displaying 4-pillar collection summary and the Storage Monitor widget.
 */
export function Dashboard({
  stats,
  isLoading,
  errorMessage,
  isReadOnly,
  onRefresh,
  onOpenSettings,
}: DashboardProps): ReactElement {
  const usedPercent = stats ? Math.min(100, Math.max(0, stats.driveUsedPercent)) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-[#0F172A]">Ringkasan Repositori</h2>
          <p className="mt-1 text-sm text-[#64748B]">
            Pantau jumlah koleksi 4 pilar dan kapasitas penyimpanan lokal Perpustakaan PKIG BIG.
          </p>
        </div>

        <Button
          variant="outline"
          onClick={onRefresh}
          disabled={isLoading}
          icon={<RefreshCw className={cn('h-4 w-4', isLoading && 'animate-spin')} />}
        >
          {isLoading ? 'Memuat...' : 'Muat Ulang'}
        </Button>
      </div>

      {errorMessage ? (
        <Card className="border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#B91C1C]">
          {errorMessage}
        </Card>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wide text-[#64748B]">
              Total Koleksi
            </span>
            <Layers className="h-4 w-4 text-[#1E3A8A]" />
          </div>
          <div className="mt-3 text-2xl font-semibold text-[#0F172A]">
            {stats ? stats.totalCollections : 0}
          </div>
          <div className="mt-1 text-xs text-[#64748B]">Entri terdaftar di katalog</div>
        </Card>

        {(stats?.pillarStats ?? []).map((pillar) => (
          <Card key={pillar.collectionType} className="p-5">
            <div className="flex items-center justify-between gap-2">
              <Badge tone={pillar.collectionType}>
                {COLLECTION_TYPE_LABELS[pillar.collectionType]}
              </Badge>
            </div>
            <div className="mt-3 text-2xl font-semibold text-[#0F172A]">{pillar.count}</div>
            <div className="mt-1 text-xs text-[#64748B]">
              Berkas: <span className="font-mono">{formatBytes(pillar.totalBytes)}</span>
            </div>
          </Card>
        ))}
      </div>

      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#1E3A8A]">
              <HardDrive className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-[#0F172A]">Monitor Penyimpanan</h3>
              <p className="text-xs text-[#64748B]">
                Kapasitas drive lokal, ukuran basis data SQLite, dan total berkas digital.
              </p>
            </div>
          </div>

          {!isReadOnly ? (
            <Button
              variant="outline"
              onClick={onOpenSettings}
              icon={<FolderOpen className="h-4 w-4" />}
            >
              Ubah Lokasi Penyimpanan
            </Button>
          ) : null}
        </div>

        {stats?.isStorageWarning ? (
          <div className="mt-5 flex items-start gap-3 rounded-md border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#B91C1C]">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <div className="font-semibold">Peringatan Kapasitas Penyimpanan (&gt; 80%)</div>
              <p className="mt-0.5 text-xs">
                Ruang penyimpanan pada drive tujuan sudah terpakai {usedPercent}%. Segera pindahkan
                lokasi penyimpanan ke Drive D: atau Harddisk Eksternal melalui menu Pengaturan.
              </p>
            </div>
          </div>
        ) : null}

        <div className="mt-6">
          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="font-medium text-[#0F172A]">Penggunaan Drive ({usedPercent}%)</span>
            <span className="font-mono text-xs text-[#64748B]">
              Tersisa {stats ? formatBytes(stats.driveFreeBytes) : '0 B'} dari{' '}
              {stats ? formatBytes(stats.driveTotalBytes) : '0 B'}
            </span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
            <div
              className={cn(
                'h-full rounded-full transition-all duration-300',
                getProgressBarColor(usedPercent)
              )}
              style={{ width: `${usedPercent}%` }}
            />
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 border-t border-[#E2E8F0] pt-5 md:grid-cols-3">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#64748B]">
              <Database className="h-3.5 w-3.5" />
              <span>Ukuran Database (repoig.db)</span>
            </div>
            <div className="font-mono text-base font-semibold text-[#0F172A]">
              {stats ? formatBytes(stats.dbSizeBytes) : '0 B'}
            </div>
          </div>

          <div className="space-y-1">
            <div className="text-xs font-medium text-[#64748B]">Total Berkas Digital</div>
            <div className="font-mono text-base font-semibold text-[#0F172A]">
              {stats ? formatBytes(stats.totalFilesBytes) : '0 B'}
            </div>
          </div>

          <div className="space-y-1">
            <div className="text-xs font-medium text-[#64748B]">Backup Terakhir</div>
            <div className="text-sm font-medium text-[#0F172A]">
              {formatDateTimeId(stats?.lastBackupDate ?? null)}
            </div>
          </div>
        </div>

        <div className="mt-4 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5">
          <div className="text-xs font-medium text-[#64748B]">Folder Penyimpanan Aktif</div>
          <div className="mt-0.5 break-all font-mono text-xs text-[#0F172A]">
            {stats?.storageRootPath ?? '-'}
          </div>
        </div>
      </Card>
    </div>
  );
}
