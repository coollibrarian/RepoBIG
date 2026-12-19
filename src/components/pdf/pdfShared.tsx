import { useMemo, useState } from 'react';
import { Database, FileText, Search, Upload, X } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { INPUT_CLASS_NAME } from '@/components/ui/FormField';
import { cn } from '@/utils/cn';
import { COLLECTION_TYPE_LABELS, formatBytes } from '@/utils/formatters';
import type { ReactElement } from 'react';
import type { CollectionRecord } from '@/types/collection';

export interface LoadedPdfFile {
  id: string;
  name: string;
  bytes: Uint8Array;
  sizeBytes: number;
  source: 'local' | 'catalog';
  record?: CollectionRecord;
}

/**
 * Triggers a browser download for a generated binary blob (works offline in Electron).
 */
export function triggerBlobDownload(bytes: Uint8Array | Blob, fileName: string, mimeType = 'application/pdf'): void {
  const blob =
    bytes instanceof Blob
      ? bytes
      : new Blob([new Uint8Array(bytes)], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function ensurePdfExtension(fileName: string, suffix: string): string {
  const base = fileName.replace(/\.pdf$/i, '').trim() || 'dokumen';
  return `${base}_${suffix}.pdf`;
}

export async function readLocalFileBytes(file: File): Promise<Uint8Array> {
  const buffer = await file.arrayBuffer();
  return new Uint8Array(buffer);
}

export function makeUniqueFileId(prefix = 'pdf'): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export interface CatalogPdfPickerModalProps {
  isOpen: boolean;
  records: CollectionRecord[];
  multiple?: boolean;
  onClose: () => void;
  onPick: (files: LoadedPdfFile[]) => void;
}

/**
 * Modal letting librarians select existing PDF files directly from the local
 * RepoBIG SQLite catalog without browsing Windows folders manually.
 */
export function CatalogPdfPickerModal({
  isOpen,
  records,
  multiple = false,
  onClose,
  onPick,
}: CatalogPdfPickerModalProps): ReactElement | null {
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const pdfRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((rec) => {
      if (!rec.file_path || !rec.file_path.toLowerCase().endsWith('.pdf')) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        rec.title.toLowerCase().includes(q) ||
        (rec.call_number ?? '').toLowerCase().includes(q) ||
        (rec.author_or_creator ?? '').toLowerCase().includes(q)
      );
    });
  }, [records, search]);

  if (!isOpen) {
    return null;
  }

  const toggleId = (id: number): void => {
    setSelectedIds((prev) => {
      const next = new Set(multiple ? prev : []);
      if (prev.has(id) && multiple) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleConfirm = async (): Promise<void> => {
    const chosen = pdfRecords.filter((rec) => selectedIds.has(rec.id));
    if (chosen.length === 0) {
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);

    try {
      const loaded: LoadedPdfFile[] = [];
      for (const rec of chosen) {
        const res = await window.repoig.storage.openFile(rec.file_path as string);
        if (!res.success || !res.data) {
          throw new Error(res.message || `Gagal membaca file untuk "${rec.title}".`);
        }
        const bytes = new Uint8Array(res.data.bytes);
        loaded.push({
          id: makeUniqueFileId('cat'),
          name: res.data.fileName || `${rec.title.slice(0, 40)}.pdf`,
          bytes,
          sizeBytes: bytes.byteLength,
          source: 'catalog',
          record: rec,
        });
      }
      onPick(loaded);
      setSelectedIds(new Set());
      onClose();
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Gagal memuat PDF dari katalog.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Pilih PDF dari Koleksi RepoBIG"
    >
      <Card className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden border-[#AEBFD2] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#CBD5E1] bg-[#F1F5F9] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <Database className="h-4 w-4 text-[#0B4F9E]" />
            <div>
              <h3 className="text-sm font-bold text-[#0F172A]">
                Ambil PDF dari Koleksi RepoBIG
              </h3>
              <p className="text-xs text-[#475569]">
                {multiple
                  ? 'Pilih satu atau lebih berkas PDF yang tersimpan di repositori lokal.'
                  : 'Pilih satu berkas PDF dari katalog repositori lokal.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded p-1 text-[#64748B] hover:bg-[#E2E8F0] hover:text-[#0F172A]"
            aria-label="Tutup"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="border-b border-[#E2E8F0] px-5 py-3">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari judul, pengarang, atau nomor panggil..."
              className={cn(INPUT_CLASS_NAME, 'w-full pl-9')}
            />
          </div>
          {errorMsg ? (
            <div className="mt-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
              {errorMsg}
            </div>
          ) : null}
        </div>

        <div className="flex-1 divide-y divide-[#E2E8F0] overflow-y-auto">
          {pdfRecords.length === 0 ? (
            <div className="px-6 py-12 text-center text-xs text-[#64748B]">
              Tidak ditemukan koleksi dengan lampiran berkas PDF lokal.
            </div>
          ) : (
            pdfRecords.map((rec) => {
              const checked = selectedIds.has(rec.id);
              return (
                <button
                  key={rec.id}
                  type="button"
                  onClick={() => toggleId(rec.id)}
                  className={cn(
                    'flex w-full cursor-pointer items-center gap-3 px-5 py-3 text-left transition-colors',
                    checked ? 'bg-[#EFF6FF]' : 'hover:bg-[#F8FAFC]'
                  )}
                >
                  <input
                    type={multiple ? 'checkbox' : 'radio'}
                    checked={checked}
                    readOnly
                    className="h-4 w-4 accent-[#0B4F9E]"
                  />
                  <FileText className="h-4 w-4 shrink-0 text-[#DC2626]" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone={rec.collection_type}>
                        {COLLECTION_TYPE_LABELS[rec.collection_type]}
                      </Badge>
                      <span className="font-mono text-[11px] font-bold text-[#0F172A]">
                        {rec.call_number || 'Tanpa No.'}
                      </span>
                    </div>
                    <div className="mt-0.5 truncate text-xs font-semibold text-[#1E293B]">
                      {rec.title}
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-[#64748B]">
                    {formatBytes(rec.file_size_bytes)}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[#CBD5E1] bg-[#F8FAFC] px-5 py-3">
          <span className="text-xs text-[#475569]">{selectedIds.size} berkas dipilih</span>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={onClose} className="h-8 px-3 text-xs">
              Batal
            </Button>
            <Button
              variant="primary"
              onClick={() => void handleConfirm()}
              disabled={selectedIds.size === 0 || isLoading}
              className="h-8 px-3 text-xs"
            >
              {isLoading ? 'Memuat...' : 'Gunakan Berkas'}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}

export interface PdfSourceBarProps {
  label?: string;
  accept?: string;
  multiple?: boolean;
  showCatalogButton?: boolean;
  onSelectLocal: (files: FileList) => void;
  onOpenCatalog?: () => void;
}

/**
 * Unified drop/upload bar offering both local disk selection and direct RepoBIG catalog picking.
 */
export function PdfSourceBar({
  label = 'Pilih Berkas PDF dari Komputer',
  accept = 'application/pdf,.pdf',
  multiple = false,
  showCatalogButton = true,
  onSelectLocal,
  onOpenCatalog,
}: PdfSourceBarProps): ReactElement {
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#0B4F9E] bg-[#0B4F9E] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#083A75]">
        <Upload className="h-4 w-4" />
        <span>{label}</span>
        <input
          type="file"
          accept={accept}
          multiple={multiple}
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              onSelectLocal(e.target.files);
              e.target.value = '';
            }
          }}
          className="hidden"
        />
      </label>

      {showCatalogButton && onOpenCatalog ? (
        <Button
          variant="outline"
          onClick={onOpenCatalog}
          icon={<Database className="h-4 w-4 text-[#0B4F9E]" />}
          className="h-[34px] text-xs"
        >
          Ambil dari Koleksi RepoBIG
        </Button>
      ) : null}
    </div>
  );
}
