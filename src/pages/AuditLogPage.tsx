import { useCallback, useEffect, useState } from 'react';
import { Download, Search, ShieldAlert } from 'lucide-react';
import { RefreshCycleIcon2D } from '@/components/brand/FeatureIcons2D';
import { AuditIcon2D } from '@/components/brand/SidebarIcons2D';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { INPUT_CLASS_NAME } from '@/components/ui/FormField';
import { cn } from '@/utils/cn';
import { formatDateTimeId } from '@/utils/formatters';
import type { ReactElement } from 'react';
import type { BadgeTone } from '@/components/ui/Badge';
import type { AuditLogRecord } from '@/types/ipc';

function getActionTone(action: string): BadgeTone {
  if (action.startsWith('SECURITY_') || action === 'UNAUTHORIZED_ATTEMPT') {
    return 'danger';
  }
  if (action.startsWith('COLLECTION_DELETE') || action.startsWith('BACKUP_RESTORE')) {
    return 'warning';
  }
  if (action.startsWith('AUTH_') || action.startsWith('COLLECTION_')) {
    return 'success';
  }
  return 'neutral';
}

/**
 * Admin-only Audit Trail page displaying authentication, security, and repository mutation logs.
 */
export function AuditLogPage(): ReactElement {
  const [logs, setLogs] = useState<AuditLogRecord[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [exportMessage, setExportMessage] = useState<string | null>(null);

  const loadLogs = useCallback(async (query: string): Promise<void> => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const response = await window.repoig.audit.list(query, 250);
      if (response.success && response.data) {
        setLogs(response.data);
      } else {
        setErrorMessage(response.message || 'Gagal memuat log aktivitas.');
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Tidak dapat memuat log aktivitas.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadLogs(search);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [loadLogs, search]);

  const handleExportCsv = async (): Promise<void> => {
    setIsExporting(true);
    setErrorMessage(null);
    setExportMessage(null);
    try {
      const response = await window.repoig.audit.exportCsv(search);
      if (response.success && response.data) {
        setExportMessage(response.message);
        await loadLogs(search);
      } else if (response.message && response.message !== 'Ekspor log dibatalkan.') {
        setErrorMessage(response.message);
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Gagal mengekspor log aktivitas.'
      );
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="flex items-center gap-2.5 text-2xl font-bold text-[#1E1E1E]">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#083A75] p-1.5">
              <AuditIcon2D className="h-5 w-5" />
            </span>
            Catatan Aktivitas &amp; Keamanan
          </h2>
          <p className="mt-1 text-sm text-[#4A5568]">
            Rekaman audit lokal untuk login, peringatan keamanan, serta perubahan data repositori.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            onClick={() => void handleExportCsv()}
            disabled={isExporting || isLoading}
            icon={<Download className="h-4 w-4" />}
          >
            {isExporting ? 'Mengekspor...' : 'Ekspor CSV'}
          </Button>
          <Button
            variant="outline"
            onClick={() => void loadLogs(search)}
            disabled={isLoading}
            icon={<RefreshCycleIcon2D className={isLoading ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} />}
          >
            {isLoading ? 'Memuat...' : 'Muat Ulang'}
          </Button>
        </div>
      </div>

      {errorMessage ? (
        <Card className="border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#B91C1C]">
          {errorMessage}
        </Card>
      ) : null}

      {exportMessage ? (
        <Card className="border-[#BBE2C6] bg-[#ECF7EF] p-4 text-sm text-[#1F7A3A]">
          {exportMessage}
        </Card>
      ) : null}

      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="relative w-full max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5F6B7A]" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari email, aksi, target, atau detail..."
              className={cn(INPUT_CLASS_NAME, 'pl-9')}
            />
          </div>

          <div className="flex items-center gap-1.5 text-xs text-[#5F6B7A]">
            <ShieldAlert className="h-3.5 w-3.5 text-[#0B4F9E]" />
            Menampilkan maksimal 250 aktivitas terbaru
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#AEBFD2] bg-[#D8E2EC] text-xs font-bold uppercase tracking-wide text-[#2C3744]">
                <th className="px-4 py-3">Waktu</th>
                <th className="px-4 py-3">Aktor</th>
                <th className="px-4 py-3">Aksi</th>
                <th className="px-4 py-3">Target</th>
                <th className="px-4 py-3">Keterangan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#C4D1E0]">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-sm text-[#4F5D6B]">
                    {isLoading ? 'Memuat log aktivitas...' : 'Belum ada catatan aktivitas.'}
                  </td>
                </tr>
              ) : (
                logs.map((item) => (
                  <tr key={item.id} className="hover:bg-[#D8E2ED]">
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-[#5F6B7A]">
                      {formatDateTimeId(
                        /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(item.created_at)
                          ? `${item.created_at.replace(' ', 'T')}Z`
                          : item.created_at
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-xs font-semibold text-[#1E1E1E]">{item.actor_email}</div>
                      <div className="text-[11px] uppercase text-[#5F6B7A]">{item.actor_role}</div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={getActionTone(item.action)}>{item.action}</Badge>
                    </td>
                    <td className="max-w-[220px] truncate px-4 py-3 text-xs text-[#334155]">
                      {item.target || '-'}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#4A5568]">{item.details || '-'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
