import { useState } from 'react';
import {
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  FilePlus2,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { INPUT_CLASS_NAME } from '@/components/ui/FormField';
import { BuiltInViewerModal } from '@/components/viewer/BuiltInViewerModal';
import { cn } from '@/utils/cn';
import { COLLECTION_TYPE_LABELS, formatBytes } from '@/utils/formatters';
import type { ReactElement } from 'react';
import type { CollectionListFilter, CollectionRecord } from '@/types/collection';
import type { CollectionType } from '@/types/ipc';

export interface CatalogListProps {
  records: CollectionRecord[];
  isLoading: boolean;
  errorMessage: string | null;
  isReadOnly: boolean;
  filter: CollectionListFilter;
  onFilterChange: (nextFilter: CollectionListFilter) => void;
  onRefresh: () => void;
  onCreateNew: () => void;
  onEdit: (record: CollectionRecord) => void;
  onDuplicate: (record: CollectionRecord) => void;
  onDelete: (record: CollectionRecord) => Promise<void>;
}

/**
 * Extracts a short summary highlight from extra_metadata JSON for table display.
 */
function getMetadataHighlight(record: CollectionRecord): string {
  try {
    const extra = JSON.parse(record.extra_metadata || '{}') as Record<string, string>;
    switch (record.collection_type) {
      case 'PETA':
        return [extra.nlp ? `NLP ${extra.nlp}` : '', extra.skala || ''].filter(Boolean).join(' • ');
      case 'SERI_BIG':
        return [extra.nama_seri || '', extra.volume_edisi || ''].filter(Boolean).join(' • ');
      case 'KARYA_STAF':
        return [extra.jenjang || '', extra.universitas || ''].filter(Boolean).join(' • ');
      case 'EBOOK_OA':
        return extra.mode_simpan === 'link_only' ? 'Link-Only' : 'Salinan Lokal';
    }
  } catch {
    return '-';
  }
}

/**
 * Catalog collection table with instant search, 4-pillar/scale/year filters,
 * Built-in Viewer modal, and Read-Only mode enforcement.
 */
export function CatalogList({
  records,
  isLoading,
  errorMessage,
  isReadOnly,
  filter,
  onFilterChange,
  onRefresh,
  onCreateNew,
  onEdit,
  onDuplicate,
  onDelete,
}: CatalogListProps): ReactElement {
  const [viewerRecord, setViewerRecord] = useState<CollectionRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CollectionRecord | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleConfirmDelete = async (): Promise<void> => {
    if (!deleteTarget) {
      return;
    }
    setIsDeleting(true);
    try {
      await onDelete(deleteTarget);
      setDeleteTarget(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleOpenExternalUrl = async (url: string): Promise<void> => {
    await window.repoig.storage.openExternalUrl(url);
  };

  const hasActiveFilter = Boolean(
    filter.search ||
    (filter.collectionType && filter.collectionType !== 'ALL') ||
    filter.publishYear ||
    filter.scale
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-[#0F172A]">Katalog Koleksi</h2>
          <p className="mt-1 text-sm text-[#64748B]">
            Menampilkan {records.length} entri koleksi terdaftar.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            onClick={onRefresh}
            disabled={isLoading}
            icon={<RefreshCw className={cn('h-4 w-4', isLoading && 'animate-spin')} />}
          >
            Muat Ulang
          </Button>
          {!isReadOnly ? (
            <Button
              variant="primary"
              onClick={onCreateNew}
              icon={<FilePlus2 className="h-4 w-4" />}
            >
              Tambah Koleksi
            </Button>
          ) : null}
        </div>
      </div>

      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
            <input
              type="search"
              value={filter.search ?? ''}
              onChange={(event) => onFilterChange({ ...filter, search: event.target.value })}
              placeholder="Cari judul, NLP, pengarang, penerbit, wilayah..."
              className={cn(INPUT_CLASS_NAME, 'pl-9')}
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={filter.collectionType ?? 'ALL'}
              onChange={(event) =>
                onFilterChange({
                  ...filter,
                  collectionType: event.target.value as CollectionType | 'ALL',
                })
              }
              className={INPUT_CLASS_NAME}
              aria-label="Filter Jenis Koleksi"
            >
              <option value="ALL">Semua Jenis Koleksi</option>
              <option value="PETA">Peta / Kartografi</option>
              <option value="SERI_BIG">Terbitan Seri BIG</option>
              <option value="KARYA_STAF">Karya Ilmiah Staf</option>
              <option value="EBOOK_OA">E-Book Open Access</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <input
              type="text"
              value={filter.scale ?? ''}
              onChange={(event) => onFilterChange({ ...filter, scale: event.target.value })}
              placeholder="Skala (1:25.000)"
              className={cn(INPUT_CLASS_NAME, 'font-mono')}
              aria-label="Filter Skala Peta"
            />
          </div>

          <div className="flex items-center gap-2 md:col-span-2">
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
              placeholder="Tahun"
              className={cn(INPUT_CLASS_NAME, 'font-mono')}
              aria-label="Filter Tahun Terbit"
            />

            {hasActiveFilter ? (
              <Button
                variant="ghost"
                onClick={() =>
                  onFilterChange({
                    search: '',
                    collectionType: 'ALL',
                    publishYear: null,
                    scale: '',
                  })
                }
                icon={<RotateCcw className="h-4 w-4" />}
                title="Reset Filter"
                className="px-2.5"
              >
                Reset
              </Button>
            ) : null}
          </div>
        </div>
      </Card>

      {errorMessage ? (
        <Card className="border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#B91C1C]">
          {errorMessage}
        </Card>
      ) : null}

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F1F5F9] text-xs font-semibold uppercase tracking-wide text-[#475569]">
                <th className="px-4 py-3">Pilar</th>
                <th className="px-4 py-3">Judul &amp; Pengarang</th>
                <th className="px-4 py-3">Info Khusus</th>
                <th className="px-4 py-3">Berkas / Tautan</th>
                <th className="px-4 py-3">Tahun</th>
                <th className="px-4 py-3">No. Panggil</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {records.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-sm text-[#64748B]">
                    {isLoading
                      ? 'Memuat daftar koleksi...'
                      : hasActiveFilter
                        ? 'Tidak ada koleksi yang cocok dengan filter pencarian.'
                        : 'Belum ada data koleksi. Klik "Tambah Koleksi" untuk memulai katalogisasi.'}
                  </td>
                </tr>
              ) : (
                records.map((record) => (
                  <tr key={record.id} className="transition-colors duration-150 hover:bg-slate-50">
                    <td className="whitespace-nowrap px-4 py-3">
                      <Badge tone={record.collection_type}>
                        {COLLECTION_TYPE_LABELS[record.collection_type]}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-[#0F172A]">{record.title}</div>
                      <div className="mt-0.5 text-xs text-[#64748B]">
                        {[record.author_or_creator, record.subject_or_region]
                          .filter(Boolean)
                          .join(' — ') || '-'}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[#475569]">
                      {getMetadataHighlight(record) || '-'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-[#475569]">
                      {record.file_path ? (
                        <span className="font-mono text-[#15803D]">
                          Lokal ({formatBytes(record.file_size_bytes)})
                        </span>
                      ) : record.external_url ? (
                        <span className="text-[#1E3A8A]">Tautan Web</span>
                      ) : (
                        <span className="text-[#94A3B8]">Belum ada</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-[#0F172A]">
                      {record.publish_year ?? '-'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-[#0F172A]">
                      {record.call_number ?? '-'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {record.file_path ? (
                          <Button
                            variant="secondary"
                            onClick={() => setViewerRecord(record)}
                            icon={<Eye className="h-3.5 w-3.5" />}
                            className="h-8 px-2.5 text-xs"
                          >
                            Lihat
                          </Button>
                        ) : null}

                        {record.external_url ? (
                          <Button
                            variant="outline"
                            onClick={() =>
                              void handleOpenExternalUrl(record.external_url as string)
                            }
                            icon={<ExternalLink className="h-3.5 w-3.5" />}
                            className="h-8 px-2.5 text-xs"
                          >
                            Buka URL
                          </Button>
                        ) : null}

                        {!isReadOnly ? (
                          <>
                            <Button
                              variant="outline"
                              onClick={() => onEdit(record)}
                              icon={<Edit3 className="h-3.5 w-3.5" />}
                              className="h-8 px-2.5 text-xs"
                            >
                              Edit
                            </Button>
                            <Button
                              variant="outline"
                              onClick={() => onDuplicate(record)}
                              icon={<Copy className="h-3.5 w-3.5" />}
                              className="h-8 px-2.5 text-xs"
                            >
                              Duplikat
                            </Button>
                            <Button
                              variant="ghost"
                              onClick={() => setDeleteTarget(record)}
                              icon={<Trash2 className="h-3.5 w-3.5" />}
                              className="h-8 px-2.5 text-xs text-[#B91C1C] hover:bg-[#FEF2F2]"
                              title="Hapus koleksi"
                            >
                              Hapus
                            </Button>
                          </>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <BuiltInViewerModal record={viewerRecord} onClose={() => setViewerRecord(null)} />

      {deleteTarget ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <Card className="w-full max-w-md p-6">
            <h3 className="text-lg font-semibold text-[#0F172A]">Konfirmasi Hapus Koleksi</h3>
            <p className="mt-2 text-sm text-[#475569]">
              Apakah Anda yakin ingin menghapus koleksi{' '}
              <span className="font-semibold text-[#0F172A]">"{deleteTarget.title}"</span>?
              {deleteTarget.file_path
                ? ' Berkas digital terkait juga akan dihapus dari penyimpanan.'
                : ''}
            </p>
            <div className="mt-5 flex justify-end gap-2.5">
              <Button variant="outline" onClick={() => setDeleteTarget(null)} disabled={isDeleting}>
                Batal
              </Button>
              <Button
                variant="danger"
                onClick={() => void handleConfirmDelete()}
                disabled={isDeleting}
                icon={<Trash2 className="h-4 w-4" />}
              >
                {isDeleting ? 'Menghapus...' : 'Ya, Hapus'}
              </Button>
            </div>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
