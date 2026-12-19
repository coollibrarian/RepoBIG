import { useCallback, useEffect, useState } from 'react';
import {
  AlertNoticeIcon2D,
  DatabaseStackIcon2D,
  HealthCheckIcon2D,
  RefreshCycleIcon2D,
  StorageDriveIcon2D,
} from '@/components/brand/FeatureIcons2D';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { cn } from '@/utils/cn';
import { formatBytes, formatDateTimeId } from '@/utils/formatters';
import type { ReactElement } from 'react';
import type { MaintenanceReport } from '@/types/ipc';

/**
 * Super Admin system maintenance page for running SQLite PRAGMA integrity_check
 * and inspecting local database, WAL, and pre-restore snapshot diagnostics.
 */
export function SystemMaintenancePage(): ReactElement {
  const [report, setReport] = useState<MaintenanceReport | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const runCheck = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      if (!window.repoig?.maintenance?.checkIntegrity) {
        setErrorMessage(
          'Layanan pemeliharaan belum dimuat oleh Electron. Tutup jendela aplikasi lalu jalankan ulang `npm run dev`.'
        );
        return;
      }
      const response = await window.repoig.maintenance.checkIntegrity();
      if (response.success && response.data) {
        setReport(response.data);
      } else {
        setErrorMessage(response.message || 'Gagal menjalankan pemeriksaan integritas.');
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Tidak dapat menghubungi layanan pemeliharaan.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void runCheck();
  }, [runCheck]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-[#0F172A]">Pemeliharaan Sistem</h2>
          <p className="mt-1 text-sm text-[#64748B]">
            Pemeriksaan integritas SQLite (<code className="font-mono">PRAGMA integrity_check</code>
            ), ukuran berkas WAL, serta status snapshot <em>pre-restore</em>.
          </p>
        </div>
        <Button
          variant="primary"
          onClick={() => void runCheck()}
          disabled={isLoading}
          icon={<RefreshCycleIcon2D className={cn('h-4 w-4', isLoading && 'animate-spin')} />}
        >
          {isLoading ? 'Memeriksa...' : 'Jalankan Cek Integritas'}
        </Button>
      </div>

      {errorMessage ? (
        <Card className="border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#B91C1C]">
          {errorMessage}
        </Card>
      ) : null}

      {report ? (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Card className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wide text-[#64748B]">
                  Integritas SQLite
                </span>
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#AEBFD2] bg-[#E4EBF2]">
                  {report.isHealthy ? (
                    <HealthCheckIcon2D className="h-5 w-5" />
                  ) : (
                    <AlertNoticeIcon2D className="h-5 w-5" />
                  )}
                </span>
              </div>
              <div className="mt-3">
                <Badge tone={report.isHealthy ? 'success' : 'danger'}>
                  {report.isHealthy ? 'SEHAT (OK)' : report.integrityResult}
                </Badge>
              </div>
              <div className="mt-2 text-xs text-[#64748B]">
                Diperiksa: {formatDateTimeId(report.checkedAt)}
              </div>
            </Card>

            <Card className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wide text-[#64748B]">
                  Ukuran Database
                </span>
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#96B8E2] bg-[#E4EBF2]">
                  <DatabaseStackIcon2D className="h-5 w-5" />
                </span>
              </div>
              <div className="mt-3 text-xl font-semibold text-[#0F172A]">
                {formatBytes(report.dbSizeBytes)}
              </div>
              <div className="mt-1 text-xs text-[#64748B]">
                WAL: {formatBytes(report.walSizeBytes)} • Snapshot:{' '}
                {report.snapshotExists ? formatBytes(report.snapshotSizeBytes) : 'Belum ada'}
              </div>
            </Card>

            <Card className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wide text-[#64748B]">
                  Isi Tabel Lokal
                </span>
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#96B8E2] bg-[#E4EBF2]">
                  <StorageDriveIcon2D className="h-5 w-5" />
                </span>
              </div>
              <div className="mt-3 text-xl font-semibold text-[#0F172A]">
                {report.collectionsCount} Koleksi
              </div>
              <div className="mt-1 text-xs text-[#64748B]">
                {report.auditLogsCount} baris log aktivitas
              </div>
            </Card>
          </div>

          <Card className="space-y-3 p-5 text-xs">
            <div>
              <div className="font-semibold text-[#475569]">Lokasi Database SQLite</div>
              <div className="mt-0.5 break-all font-mono text-[#0F172A]">{report.dbPath}</div>
            </div>
            <div className="border-t border-[#E2E8F0] pt-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#475569]">Folder Penyimpanan Berkas Digital</span>
                <Badge tone={report.storageRootExists ? 'success' : 'danger'}>
                  {report.storageRootExists ? 'Ditemukan' : 'Tidak Ditemukan'}
                </Badge>
              </div>
              <div className="mt-0.5 break-all font-mono text-[#0F172A]">
                {report.storageRootPath}
              </div>
            </div>
          </Card>
        </>
      ) : null}
    </div>
  );
}
