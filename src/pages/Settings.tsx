import { useState } from 'react';
import { CheckCircle2, Database } from 'lucide-react';
import {
  AlertNoticeIcon2D,
  BackupZipIcon2D,
  ExportSheetIcon2D,
  FolderPickerIcon2D,
  RefreshCycleIcon2D,
  RestoreArchiveIcon2D,
  SecurityLockIcon2D,
  StorageDriveIcon2D,
} from '@/components/brand/FeatureIcons2D';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { cn } from '@/utils/cn';
import { formatBytes, formatDateTimeId } from '@/utils/formatters';
import type { ReactElement } from 'react';
import type { ExportFormat, StorageStats } from '@/types/ipc';

export interface SettingsProps {
  stats: StorageStats | null;
  isLoadingStats?: boolean;
  isOnline: boolean;
  isSuperAdmin?: boolean;
  onRefreshStats?: () => void;
  onStorageChanged: () => void;
  onDataRestored: () => void;
  onOpenChangePassword: () => void;
}

function getProgressBarColor(usedPercent: number): string {
  if (usedPercent > 80) {
    return 'bg-[#B91C1C]';
  }
  if (usedPercent >= 65) {
    return 'bg-[#F5A623]';
  }
  return 'bg-[#1F7A3A]';
}

interface StatusBanner {
  type: 'success' | 'error';
  text: string;
}

/**
 * Settings page for local storage path, 1-click Full Backup/Restore, and open Excel/CSV export.
 */
export function Settings({
  stats,
  isLoadingStats = false,
  isOnline,
  isSuperAdmin = false,
  onRefreshStats,
  onStorageChanged,
  onDataRestored,
  onOpenChangePassword,
}: SettingsProps): ReactElement {
  const usedPercent = stats ? Math.min(100, Math.max(0, stats.driveUsedPercent)) : 0;
  const [isSelectingFolder, setIsSelectingFolder] = useState(false);
  const [folderStatus, setFolderStatus] = useState<StatusBanner | null>(null);

  const [isBackingUp, setIsBackingUp] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [showRestoreConfirm, setShowRestoreConfirm] = useState(false);
  const [backupStatus, setBackupStatus] = useState<StatusBanner | null>(null);

  const [exportingFormat, setExportingFormat] = useState<ExportFormat | null>(null);
  const [exportStatus, setExportStatus] = useState<StatusBanner | null>(null);

  const handleSelectFolder = async (): Promise<void> => {
    setIsSelectingFolder(true);
    setFolderStatus(null);
    try {
      const response = await window.repoig.storage.selectFolder();
      if (response.success && response.data) {
        setFolderStatus({
          type: 'success',
          text: `${response.message} Lokasi baru: ${response.data}`,
        });
        onStorageChanged();
      } else if (response.message && response.message !== 'Pemilihan folder dibatalkan.') {
        setFolderStatus({
          type: 'error',
          text: response.message,
        });
      }
    } catch (error) {
      setFolderStatus({
        type: 'error',
        text: error instanceof Error ? error.message : 'Terjadi kesalahan saat memilih folder.',
      });
    } finally {
      setIsSelectingFolder(false);
    }
  };

  const handleCreateBackup = async (): Promise<void> => {
    setIsBackingUp(true);
    setBackupStatus(null);
    try {
      const response = await window.repoig.backup.createFull();
      if (response.success && response.data) {
        setBackupStatus({
          type: 'success',
          text: response.message,
        });
        onStorageChanged();
      } else if (response.message && response.message !== 'Proses backup dibatalkan.') {
        setBackupStatus({
          type: 'error',
          text: response.message,
        });
      }
    } catch (error) {
      setBackupStatus({
        type: 'error',
        text: error instanceof Error ? error.message : 'Gagal membuat Full Backup.',
      });
    } finally {
      setIsBackingUp(false);
    }
  };

  const handleConfirmRestore = async (): Promise<void> => {
    setShowRestoreConfirm(false);
    setIsRestoring(true);
    setBackupStatus(null);
    try {
      const response = await window.repoig.backup.restoreFull();
      if (response.success && response.data) {
        setBackupStatus({
          type: 'success',
          text: response.message,
        });
        onDataRestored();
      } else if (response.message && response.message !== 'Proses restore dibatalkan.') {
        setBackupStatus({
          type: 'error',
          text: response.message,
        });
      }
    } catch (error) {
      setBackupStatus({
        type: 'error',
        text: error instanceof Error ? error.message : 'Gagal melakukan restore backup.',
      });
    } finally {
      setIsRestoring(false);
    }
  };

  const handleExport = async (format: ExportFormat): Promise<void> => {
    setExportingFormat(format);
    setExportStatus(null);
    try {
      const response = await window.repoig.export.data(format);
      if (response.success && response.data) {
        setExportStatus({
          type: 'success',
          text: response.message,
        });
      } else if (response.message && response.message !== 'Ekspor data dibatalkan.') {
        setExportStatus({
          type: 'error',
          text: response.message,
        });
      }
    } catch (error) {
      setExportStatus({
        type: 'error',
        text: error instanceof Error ? error.message : 'Gagal mengekspor data.',
      });
    } finally {
      setExportingFormat(null);
    }
  };

  return (
    <div className="max-w-[960px] space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-[#1E1E1E]">Pengaturan &amp; Backup</h2>
        <p className="mt-1 text-sm text-[#4A5568]">
          Kelola lokasi penyimpanan berkas digital, cadangan menyeluruh (.zip), dan ekspor terbuka.
        </p>
      </div>

      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold text-[#1E1E1E]">Lokasi Penyimpanan Berkas</h3>
            <p className="mt-1 text-sm text-[#4A5568]">
              Arahkan ke Drive D: atau Harddisk Eksternal (contoh:{' '}
              <code className="rounded bg-[#D5DFE9] px-1.5 py-0.5 text-xs">D:\RepoBIG_Koleksi</code>
              ).
            </p>
          </div>

          {isSuperAdmin ? (
            <Button
              variant="primary"
              onClick={() => void handleSelectFolder()}
              disabled={isSelectingFolder}
              icon={<FolderPickerIcon2D className="h-4 w-4" />}
            >
              {isSelectingFolder ? 'Memilih Folder...' : 'Pilih Folder Penyimpanan'}
            </Button>
          ) : null}
        </div>

        <div className="mt-5 rounded-md border border-[#AEBFD2] bg-[#D5DFE9] p-4">
          <div className="text-xs font-semibold text-[#4F5D6B]">Lokasi Aktif Saat Ini</div>
          <div className="mt-1 break-all font-mono text-sm text-[#1E1E1E]">
            {stats?.storageRootPath ?? 'Memuat lokasi...'}
          </div>
        </div>

        {folderStatus ? (
          <div
            className={
              folderStatus.type === 'success'
                ? 'mt-4 flex items-center gap-2 rounded-md border border-[#BBE2C6] bg-[#ECF7EF] px-3.5 py-2.5 text-sm text-[#1F7A3A]'
                : 'mt-4 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-sm text-[#B91C1C]'
            }
          >
            {folderStatus.type === 'success' ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : null}
            <span>{folderStatus.text}</span>
          </div>
        ) : null}
      </Card>

      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#96B8E2] bg-[#E4EBF2]">
              <StorageDriveIcon2D className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-[#1E1E1E]">Monitor Penyimpanan Lokal</h3>
              <p className="text-xs text-[#4F5D6B]">
                Kapasitas drive lokal, ukuran basis data SQLite, dan total berkas digital.
              </p>
            </div>
          </div>

          {onRefreshStats ? (
            <Button
              variant="outline"
              onClick={onRefreshStats}
              disabled={isLoadingStats}
              icon={<RefreshCycleIcon2D className={cn('h-4 w-4', isLoadingStats && 'animate-spin')} />}
            >
              {isLoadingStats ? 'Memuat...' : 'Perbarui Status'}
            </Button>
          ) : null}
        </div>

        {stats?.isStorageWarning ? (
          <div className="mt-5 flex items-start gap-3 rounded-md border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#B91C1C]">
            <AlertNoticeIcon2D className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <div className="font-semibold">Peringatan Kapasitas Penyimpanan (&gt; 80%)</div>
              <p className="mt-0.5 text-xs">
                Ruang penyimpanan pada drive tujuan sudah terpakai {usedPercent}%. Segera pindahkan
                lokasi penyimpanan ke Drive D: atau Harddisk Eksternal di atas.
              </p>
            </div>
          </div>
        ) : null}

        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="font-semibold text-[#1E1E1E]">
              Penggunaan Drive ({usedPercent}%)
            </span>
            <span className="font-mono text-xs text-[#3B4754]">
              Tersisa {stats ? formatBytes(stats.driveFreeBytes) : '0 B'} dari{' '}
              {stats ? formatBytes(stats.driveTotalBytes) : '0 B'}
            </span>
          </div>
          <div className="h-3.5 w-full overflow-hidden rounded-full border border-[#AEBFD2] bg-[#CFD8E3]">
            <div
              className={cn(
                'h-full rounded-full transition-all duration-300',
                getProgressBarColor(usedPercent)
              )}
              style={{ width: `${usedPercent}%` }}
            />
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 border-t border-[#AEBFD2] pt-5 md:grid-cols-3">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#4F5D6B]">
              <Database className="h-3.5 w-3.5 text-[#0B4F9E]" />
              <span>Ukuran Basis Data Lokal</span>
            </div>
            <div className="font-mono text-base font-bold text-[#1E1E1E]">
              {stats ? formatBytes(stats.dbSizeBytes) : '0 B'}
            </div>
          </div>

          <div className="space-y-1">
            <div className="text-xs font-medium text-[#4F5D6B]">Total Berkas Digital</div>
            <div className="font-mono text-base font-bold text-[#1E1E1E]">
              {stats ? formatBytes(stats.totalFilesBytes) : '0 B'}
            </div>
          </div>

          <div className="space-y-1">
            <div className="text-xs font-medium text-[#4F5D6B]">Backup Terakhir</div>
            <div className="text-sm font-semibold text-[#1E1E1E]">
              {formatDateTimeId(stats?.lastBackupDate ?? null)}
            </div>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card className="flex flex-col justify-between p-6">
          <div>
            <div className="flex items-center gap-2.5 text-[#1E1E1E]">
              <BackupZipIcon2D className="h-5 w-5" />
              <h3 className="text-lg font-bold">Full Backup &amp; Restore</h3>
            </div>
            <p className="mt-2 text-sm text-[#4A5568]">
              Kemas <code className="rounded bg-[#D5DFE9] px-1 text-xs">repoig.db</code> beserta
              seluruh folder berkas digital menjadi 1 file arsip{' '}
              <code className="rounded bg-[#D5DFE9] px-1 text-xs">.zip</code> bertanggal, atau
              pulihkan dari arsip backup.
            </p>
            <div className="mt-3 text-xs text-[#5F6B7A]">
              Backup terakhir:{' '}
              <span className="font-semibold text-[#1E1E1E]">
                {formatDateTimeId(stats?.lastBackupDate ?? null)}
              </span>
            </div>
          </div>

          <div className="mt-5 space-y-3">
            <div className="flex flex-wrap gap-2.5">
              <Button
                variant="primary"
                onClick={() => void handleCreateBackup()}
                disabled={isBackingUp || isRestoring}
                icon={<BackupZipIcon2D className="h-4 w-4" />}
              >
                {isBackingUp ? 'Membuat Backup...' : 'Buat Full Backup (.zip)'}
              </Button>
              {isSuperAdmin ? (
                <Button
                  variant="outline"
                  onClick={() => setShowRestoreConfirm(true)}
                  disabled={isBackingUp || isRestoring}
                  icon={<RestoreArchiveIcon2D className="h-4 w-4" />}
                >
                  {isRestoring ? 'Memulihkan...' : 'Restore Backup'}
                </Button>
              ) : null}
            </div>

            {backupStatus ? (
              <div
                className={
                  backupStatus.type === 'success'
                    ? 'flex items-start gap-2 rounded-md border border-[#BBE2C6] bg-[#ECF7EF] px-3 py-2 text-xs text-[#1F7A3A]'
                    : 'rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]'
                }
              >
                {backupStatus.type === 'success' ? (
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                ) : null}
                <span className="break-all">{backupStatus.text}</span>
              </div>
            ) : null}
          </div>
        </Card>

        <Card className="flex flex-col justify-between p-6">
          <div>
            <div className="flex items-center gap-2.5 text-[#1E1E1E]">
              <ExportSheetIcon2D className="h-5 w-5" />
              <h3 className="text-lg font-bold">Ekspor Data Terbuka</h3>
            </div>
            <p className="mt-2 text-sm text-[#4A5568]">
              Ekspor seluruh metadata katalog 4 pilar (termasuk kolom khusus peta, seri BIG, karya
              staf, dan e-book) ke format Excel atau CSV standar terbuka.
            </p>
          </div>

          <div className="mt-5 space-y-3">
            <div className="flex flex-wrap gap-2.5">
              <Button
                variant="secondary"
                onClick={() => void handleExport('xlsx')}
                disabled={exportingFormat !== null}
                icon={<ExportSheetIcon2D className="h-4 w-4" />}
              >
                {exportingFormat === 'xlsx' ? 'Mengekspor...' : 'Ekspor Excel (.xlsx)'}
              </Button>
              <Button
                variant="outline"
                onClick={() => void handleExport('csv')}
                disabled={exportingFormat !== null}
                icon={<ExportSheetIcon2D className="h-4 w-4" />}
              >
                {exportingFormat === 'csv' ? 'Mengekspor...' : 'Ekspor CSV (.csv)'}
              </Button>
            </div>

            {exportStatus ? (
              <div
                className={
                  exportStatus.type === 'success'
                    ? 'flex items-start gap-2 rounded-md border border-[#BBE2C6] bg-[#ECF7EF] px-3 py-2 text-xs text-[#1F7A3A]'
                    : 'rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]'
                }
              >
                {exportStatus.type === 'success' ? (
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                ) : null}
                <span className="break-all">{exportStatus.text}</span>
              </div>
            ) : null}
          </div>
        </Card>
      </div>

      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#96B8E2] bg-[#D0E2F7] text-[#0B4F9E]">
              <SecurityLockIcon2D className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-[#1E1E1E]">Keamanan Akun: Ubah Kata Sandi</h3>
              <p className="mt-0.5 text-sm text-[#4A5568]">
                Perbarui kata sandi akun Admin atau Pengguna Anda yang terhubung dengan Supabase.
              </p>
            </div>
          </div>

          <Button
            variant="primary"
            onClick={onOpenChangePassword}
            disabled={!isOnline}
            icon={<SecurityLockIcon2D className="h-4 w-4" />}
          >
            Ubah Kata Sandi
          </Button>
        </div>
        {!isOnline ? (
          <p className="mt-3 text-xs font-medium text-[#834E08]">
            Koneksi internet diperlukan untuk mengubah kata sandi akun.
          </p>
        ) : null}
      </Card>

      {showRestoreConfirm ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <Card className="w-full max-w-md p-6">
            <div className="flex items-start gap-3">
              <AlertNoticeIcon2D className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <h3 className="text-lg font-bold text-[#1E1E1E]">
                  Konfirmasi Restore Full Backup
                </h3>
                <p className="mt-2 text-sm text-[#4A5568]">
                  Proses Restore akan mengganti basis data katalog aktif dengan isi dari file{' '}
                  <code className="rounded bg-[#D5DFE9] px-1 text-xs">.zip</code> backup yang Anda
                  pilih serta memulihkan berkas digital ke folder penyimpanan aktif.
                </p>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2.5">
              <Button variant="outline" onClick={() => setShowRestoreConfirm(false)}>
                Batal
              </Button>
              <Button
                variant="primary"
                onClick={() => void handleConfirmRestore()}
                icon={<RestoreArchiveIcon2D className="h-4 w-4" />}
              >
                Pilih File Backup &amp; Restore
              </Button>
            </div>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
