import { useState } from 'react';
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FolderOpen,
  RotateCcw,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { formatDateTimeId } from '@/utils/formatters';
import type { ReactElement } from 'react';
import type { ExportFormat, StorageStats } from '@/types/ipc';

export interface SettingsProps {
  stats: StorageStats | null;
  onStorageChanged: () => void;
  onDataRestored: () => void;
}

interface StatusBanner {
  type: 'success' | 'error';
  text: string;
}

/**
 * Settings page for local storage path, 1-click Full Backup/Restore, and open Excel/CSV export.
 */
export function Settings({ stats, onStorageChanged, onDataRestored }: SettingsProps): ReactElement {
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
        <h2 className="text-2xl font-semibold text-[#0F172A]">Pengaturan Sistem</h2>
        <p className="mt-1 text-sm text-[#64748B]">
          Kelola lokasi penyimpanan berkas digital, cadangan menyeluruh (.zip), dan ekspor terbuka.
        </p>
      </div>

      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold text-[#0F172A]">Lokasi Penyimpanan Berkas</h3>
            <p className="mt-1 text-sm text-[#64748B]">
              Arahkan ke Drive D: atau Harddisk Eksternal (contoh:{' '}
              <code className="rounded bg-[#F1F5F9] px-1.5 py-0.5 text-xs">D:\RepoIG_Koleksi</code>
              ).
            </p>
          </div>

          <Button
            variant="primary"
            onClick={() => void handleSelectFolder()}
            disabled={isSelectingFolder}
            icon={<FolderOpen className="h-4 w-4" />}
          >
            {isSelectingFolder ? 'Memilih Folder...' : 'Pilih Folder Penyimpanan'}
          </Button>
        </div>

        <div className="mt-5 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-4">
          <div className="text-xs font-medium text-[#64748B]">Lokasi Aktif Saat Ini</div>
          <div className="mt-1 break-all font-mono text-sm text-[#0F172A]">
            {stats?.storageRootPath ?? 'Memuat lokasi...'}
          </div>
        </div>

        {folderStatus ? (
          <div
            className={
              folderStatus.type === 'success'
                ? 'mt-4 flex items-center gap-2 rounded-md border border-[#BBF7D0] bg-[#F0FDF4] px-3.5 py-2.5 text-sm text-[#15803D]'
                : 'mt-4 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-sm text-[#B91C1C]'
            }
          >
            {folderStatus.type === 'success' ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : null}
            <span>{folderStatus.text}</span>
          </div>
        ) : null}
      </Card>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card className="flex flex-col justify-between p-6">
          <div>
            <div className="flex items-center gap-2.5 text-[#0F172A]">
              <Archive className="h-5 w-5 text-[#1E3A8A]" />
              <h3 className="text-lg font-semibold">Full Backup &amp; Restore</h3>
            </div>
            <p className="mt-2 text-sm text-[#64748B]">
              Kemas <code className="rounded bg-[#F1F5F9] px-1 text-xs">repoig.db</code> beserta
              seluruh folder berkas digital menjadi 1 file arsip{' '}
              <code className="rounded bg-[#F1F5F9] px-1 text-xs">.zip</code> bertanggal, atau
              pulihkan dari arsip backup.
            </p>
            <div className="mt-3 text-xs text-[#64748B]">
              Backup terakhir:{' '}
              <span className="font-medium text-[#0F172A]">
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
                icon={<Download className="h-4 w-4" />}
              >
                {isBackingUp ? 'Membuat Backup...' : 'Buat Full Backup (.zip)'}
              </Button>
              <Button
                variant="outline"
                onClick={() => setShowRestoreConfirm(true)}
                disabled={isBackingUp || isRestoring}
                icon={<RotateCcw className="h-4 w-4" />}
              >
                {isRestoring ? 'Memulihkan...' : 'Restore Backup'}
              </Button>
            </div>

            {backupStatus ? (
              <div
                className={
                  backupStatus.type === 'success'
                    ? 'flex items-start gap-2 rounded-md border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-2 text-xs text-[#15803D]'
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
            <div className="flex items-center gap-2.5 text-[#0F172A]">
              <FileSpreadsheet className="h-5 w-5 text-[#1E3A8A]" />
              <h3 className="text-lg font-semibold">Ekspor Data Terbuka</h3>
            </div>
            <p className="mt-2 text-sm text-[#64748B]">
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
                icon={<FileSpreadsheet className="h-4 w-4" />}
              >
                {exportingFormat === 'xlsx' ? 'Mengekspor...' : 'Ekspor Excel (.xlsx)'}
              </Button>
              <Button
                variant="outline"
                onClick={() => void handleExport('csv')}
                disabled={exportingFormat !== null}
                icon={<Download className="h-4 w-4" />}
              >
                {exportingFormat === 'csv' ? 'Mengekspor...' : 'Ekspor CSV (.csv)'}
              </Button>
            </div>

            {exportStatus ? (
              <div
                className={
                  exportStatus.type === 'success'
                    ? 'flex items-start gap-2 rounded-md border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-2 text-xs text-[#15803D]'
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

      {showRestoreConfirm ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <Card className="w-full max-w-md p-6">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#B45309]" />
              <div>
                <h3 className="text-lg font-semibold text-[#0F172A]">
                  Konfirmasi Restore Full Backup
                </h3>
                <p className="mt-2 text-sm text-[#475569]">
                  Proses Restore akan mengganti basis data katalog aktif dengan isi dari file{' '}
                  <code className="rounded bg-[#F1F5F9] px-1 text-xs">.zip</code> backup yang Anda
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
                icon={<RotateCcw className="h-4 w-4" />}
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
