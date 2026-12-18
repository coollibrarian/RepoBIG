import { useState } from 'react';
import { Archive, CheckCircle2, FileSpreadsheet, FolderOpen } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { formatDateTimeId } from '@/utils/formatters';
import type { ReactElement } from 'react';
import type { StorageStats } from '@/types/ipc';

export interface SettingsProps {
  stats: StorageStats | null;
  onStorageChanged: () => void;
}

/**
 * Settings page for configuring the local storage directory (Phase 1)
 * and housing future backup/export controls (Phase 5).
 */
export function Settings({ stats, onStorageChanged }: SettingsProps): ReactElement {
  const [isSelectingFolder, setIsSelectingFolder] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const handleSelectFolder = async (): Promise<void> => {
    setIsSelectingFolder(true);
    setStatusMessage(null);
    try {
      const response = await window.repoig.storage.selectFolder();
      if (response.success && response.data) {
        setStatusMessage({
          type: 'success',
          text: `${response.message} Lokasi baru: ${response.data}`,
        });
        onStorageChanged();
      } else if (response.message && response.message !== 'Pemilihan folder dibatalkan.') {
        setStatusMessage({
          type: 'error',
          text: response.message,
        });
      }
    } catch (error) {
      setStatusMessage({
        type: 'error',
        text: error instanceof Error ? error.message : 'Terjadi kesalahan saat memilih folder.',
      });
    } finally {
      setIsSelectingFolder(false);
    }
  };

  return (
    <div className="max-w-[960px] space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-[#0F172A]">Pengaturan Sistem</h2>
        <p className="mt-1 text-sm text-[#64748B]">
          Atur lokasi folder penyimpanan berkas digital agar kapasitas Drive C: tetap terjaga.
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

        {statusMessage ? (
          <div
            className={
              statusMessage.type === 'success'
                ? 'mt-4 flex items-center gap-2 rounded-md border border-[#BBF7D0] bg-[#F0FDF4] px-3.5 py-2.5 text-sm text-[#15803D]'
                : 'mt-4 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-sm text-[#B91C1C]'
            }
          >
            {statusMessage.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : null}
            <span>{statusMessage.text}</span>
          </div>
        ) : null}
      </Card>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card className="p-6">
          <div className="flex items-center gap-2.5 text-[#0F172A]">
            <Archive className="h-5 w-5 text-[#1E3A8A]" />
            <h3 className="text-lg font-semibold">Full Backup &amp; Restore</h3>
          </div>
          <p className="mt-2 text-sm text-[#64748B]">
            Pencadangan 1-klik (`repoig.db` + seluruh berkas digital ke `.zip`) akan diaktifkan pada{' '}
            <span className="font-medium text-[#0F172A]">Phase 5</span>.
          </p>
          <div className="mt-4 text-xs text-[#64748B]">
            Backup terakhir: {formatDateTimeId(stats?.lastBackupDate ?? null)}
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center gap-2.5 text-[#0F172A]">
            <FileSpreadsheet className="h-5 w-5 text-[#1E3A8A]" />
            <h3 className="text-lg font-semibold">Ekspor Data Terbuka</h3>
          </div>
          <p className="mt-2 text-sm text-[#64748B]">
            Ekspor seluruh metadata katalog ke format Excel (`.xlsx`) dan CSV (`.csv`) akan
            diaktifkan pada <span className="font-medium text-[#0F172A]">Phase 5</span>.
          </p>
        </Card>
      </div>
    </div>
  );
}
