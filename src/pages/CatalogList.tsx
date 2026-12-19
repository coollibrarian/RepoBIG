import { useEffect, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FilePlus2,
  FileText,
  Image as ImageIcon,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { CartographicEmptyState2D } from '@/components/brand/GeospatialElements2D';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { INPUT_CLASS_NAME } from '@/components/ui/FormField';
import { BookCover3D } from '@/components/viewer/BookCover3D';
import { BuiltInViewerModal } from '@/components/viewer/BuiltInViewerModal';
import { CollectionInspectModal } from '@/components/viewer/CollectionInspectModal';
import { parseExtraMetadata } from '@/utils/citation';
import { cn } from '@/utils/cn';
import { COLLECTION_TYPE_LABELS, formatBytes } from '@/utils/formatters';
import type { ReactElement } from 'react';
import type { CollectionListFilter, CollectionRecord } from '@/types/collection';
import type { CollectionType } from '@/types/ipc';

export interface CatalogListProps {
  records: CollectionRecord[];
  totalCount?: number;
  page?: number;
  pageSize?: number;
  totalPages?: number;
  isLoading: boolean;
  errorMessage: string | null;
  isReadOnly: boolean;
  hideHeaderAndFilters?: boolean;
  filter: CollectionListFilter;
  onFilterChange: (nextFilter: CollectionListFilter) => void;
  onRefresh: () => void;
  onCreateNew: () => void;
  onEdit: (record: CollectionRecord) => void;
  onToggleHidden?: (record: CollectionRecord) => Promise<void>;
  onDelete: (record: CollectionRecord) => Promise<void>;
}

/**
 * Extracts a short subtitle/highlight from extra_metadata JSON for table display.
 */
function getMetadataHighlight(record: CollectionRecord): string {
  const extra = parseExtraMetadata(record);
  switch (record.collection_type) {
    case 'PETA':
      return [extra.nlp ? `NLP ${extra.nlp}` : '', extra.skala || ''].filter(Boolean).join(' • ');
    case 'SERI_BIG':
      return [extra.nama_seri || '', extra.volume_edisi || ''].filter(Boolean).join(' • ');
    case 'KARYA_STAF':
      return [extra.jenjang || '', extra.universitas || ''].filter(Boolean).join(' • ');
    case 'EBOOK_OA':
      return [
        extra.edisi || '',
        extra.mode_simpan === 'link_only' ? 'Tautan Web' : 'Salinan Lokal PDF',
      ]
        .filter(Boolean)
        .join(' • ');
  }
}

/**
 * 3D Catalog collection table adapted for RepoBIG institutional layout, with
 * 3D cover inspection modal, Flipbook PDF Reader, and Read-Only enforcement.
 */
export function CatalogList({
  records,
  totalCount,
  page = 1,
  pageSize = 25,
  totalPages = 1,
  isLoading,
  errorMessage,
  isReadOnly,
  hideHeaderAndFilters = false,
  filter,
  onFilterChange,
  onRefresh,
  onCreateNew,
  onEdit,
  onToggleHidden,
  onDelete,
}: CatalogListProps): ReactElement {
  const [inspectRecord, setInspectRecord] = useState<CollectionRecord | null>(null);
  const [viewerRecord, setViewerRecord] = useState<CollectionRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CollectionRecord | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [searchDraft, setSearchDraft] = useState(filter.search ?? '');

  useEffect(() => {
    setSearchDraft(filter.search ?? '');
  }, [filter.search]);

  useEffect(() => {
    const trimmedDraft = searchDraft;
    const current = filter.search ?? '';
    if (trimmedDraft === current) {
      return;
    }
    const timer = window.setTimeout(() => {
      onFilterChange({ ...filter, search: trimmedDraft, page: 1 });
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchDraft, filter, onFilterChange]);

  const effectiveTotalCount = typeof totalCount === 'number' ? totalCount : records.length;
  const effectiveTotalPages = Math.max(1, totalPages);
  const startRow = effectiveTotalCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const endRow = Math.min(effectiveTotalCount, (page - 1) * pageSize + records.length);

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
      {!hideHeaderAndFilters ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-[#0F172A]">Katalog Koleksi</h2>
              <p className="mt-1 text-sm text-[#475569]">
                Menampilkan{' '}
                <span className="font-semibold text-[#0F172A]">
                  {effectiveTotalCount.toLocaleString('id-ID')}
                </span>{' '}
                entri koleksi terdaftar.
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
                  value={searchDraft}
                  onChange={(event) => setSearchDraft(event.target.value)}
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
                      page: 1,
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
                  onChange={(event) =>
                    onFilterChange({ ...filter, scale: event.target.value, page: 1 })
                  }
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
                      page: 1,
                    });
                  }}
                  placeholder="Tahun"
                  className={cn(INPUT_CLASS_NAME, 'font-mono')}
                  aria-label="Filter Tahun Terbit"
                />

                {hasActiveFilter ? (
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setSearchDraft('');
                      onFilterChange({
                        search: '',
                        collectionType: 'ALL',
                        publishYear: null,
                        scale: '',
                        page: 1,
                        pageSize,
                      });
                    }}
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
        </>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm text-[#475569]">
            Menampilkan{' '}
            <span className="font-bold text-[#0F172A]">
              {effectiveTotalCount.toLocaleString('id-ID')}
            </span>{' '}
            koleksi tersedia
          </div>
          <Button
            variant="outline"
            onClick={onRefresh}
            disabled={isLoading}
            icon={<RefreshCw className={cn('h-4 w-4', isLoading && 'animate-spin')} />}
            className="h-8.5 text-xs"
          >
            Muat Ulang Daftar
          </Button>
        </div>
      )}

      {errorMessage ? (
        <Card className="border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#B91C1C]">
          {errorMessage}
        </Card>
      ) : null}

      <Card className="overflow-hidden border-[#CBD5E1] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-bold tracking-wide text-[#1E3A8A]">
                <th className="min-w-[340px] px-5 py-3.5">Koleksi (Pratinjau 3D)</th>
                <th className="whitespace-nowrap px-4 py-3.5">Kategori</th>
                <th className="whitespace-nowrap px-4 py-3.5">Klasifikasi DDC</th>
                <th className="whitespace-nowrap px-4 py-3.5">Status</th>
                <th className="whitespace-nowrap px-4 py-3.5 text-center">Berkas</th>
                <th className="whitespace-nowrap px-5 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {records.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-14 text-center text-sm text-[#475569]">
                    <CartographicEmptyState2D className="mb-3" />
                    <div className="font-medium text-[#0F172A]">
                      {isLoading
                        ? 'Memuat daftar koleksi...'
                        : hasActiveFilter
                          ? 'Tidak ada koleksi yang cocok dengan pencarian Anda.'
                          : 'Belum ada data koleksi tersimpan.'}
                    </div>
                    {!isLoading && !hasActiveFilter && !isReadOnly ? (
                      <div className="mt-1 text-xs text-[#64748B]">
                        Klik tombol &quot;Tambah Koleksi&quot; untuk mulai mencatat katalog baru.
                      </div>
                    ) : null}
                  </td>
                </tr>
              ) : (
                records.map((record, index) => {
                  const extra = parseExtraMetadata(record);
                  const highlight = getMetadataHighlight(record);
                  const bahasaLabel = extra.bahasa ? `Bahasa ${extra.bahasa}` : '';
                  const authorShort = record.author_or_creator
                    ? record.author_or_creator.length > 90
                      ? `${record.author_or_creator.slice(0, 90)}...`
                      : record.author_or_creator
                    : '';

                  return (
                    <tr
                      key={record.id}
                      className={cn(
                        'align-middle transition-colors duration-150 hover:bg-[#F8FAFC]',
                        record.is_hidden === 1 && 'bg-amber-50/40'
                      )}
                    >
                      {/* 3D Preview + Metadata */}
                      <td className="px-5 py-4">
                        <div className="flex items-start gap-4">
                          <BookCover3D
                            record={record}
                            size="sm"
                            indexBadge={(page - 1) * pageSize + index + 1}
                            onClick={() => setInspectRecord(record)}
                            className="mt-0.5 ml-1"
                          />
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <button
                              type="button"
                              onClick={() => setInspectRecord(record)}
                              className="text-left text-sm font-bold leading-snug text-[#0F172A] transition-colors hover:text-[#1E3A8A]"
                            >
                              {record.title}
                            </button>
                            {highlight ? (
                              <div className="text-xs italic text-[#475569]">{highlight}</div>
                            ) : null}
                            {authorShort ? (
                              <div className="line-clamp-2 text-xs text-[#334155]">
                                Penulis: {authorShort}
                              </div>
                            ) : null}
                            {bahasaLabel ? (
                              <div className="text-[11px] font-semibold text-[#1E3A8A]">
                                {bahasaLabel}
                              </div>
                            ) : null}
                            <div className="text-[11px] text-[#64748B]">
                              {record.publisher || 'Badan Informasi Geospasial'}
                              {record.publish_year ? ` (${record.publish_year})` : ''}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Kategori */}
                      <td className="px-4 py-4">
                        <Badge tone={record.collection_type}>
                          {COLLECTION_TYPE_LABELS[record.collection_type]}
                        </Badge>
                      </td>

                      {/* Klasifikasi DDC */}
                      <td className="whitespace-nowrap px-4 py-4">
                        <div className="flex flex-col gap-1">
                          <div className="inline-flex items-center gap-1.5">
                            <span className="font-mono text-xs font-bold text-[#0F172A]">
                              {record.ddc_code || '-'}
                            </span>
                            {record.ddc_code ? (
                              <span className="rounded-full bg-[#EFF6FF] px-2 py-0.5 text-[10px] font-semibold text-[#1E3A8A]">
                                terdata
                              </span>
                            ) : null}
                          </div>
                          {record.call_number ? (
                            <span className="font-mono text-[11px] text-[#64748B]">
                              {record.call_number}
                            </span>
                          ) : null}
                        </div>
                      </td>

                      {/* Status */}
                      <td className="whitespace-nowrap px-4 py-4">
                        <div className="flex flex-col gap-1">
                          {record.file_path ? (
                            <div className="flex flex-col gap-0.5">
                              <span className="inline-flex w-fit items-center rounded-full border border-[#BBF7D0] bg-[#F0FDF4] px-2.5 py-0.5 text-[11px] font-semibold text-[#15803D]">
                                {extra.status_akses || 'Tersedia'}
                              </span>
                              <span className="pl-1 font-mono text-[10px] text-[#64748B]">
                                {formatBytes(record.file_size_bytes)}
                              </span>
                            </div>
                          ) : record.external_url ? (
                            <span className="inline-flex w-fit items-center rounded-full border border-[#BAE6FD] bg-[#F0F9FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#0369A1]">
                              Tautan Web
                            </span>
                          ) : (
                            <span className="inline-flex w-fit items-center rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-0.5 text-[11px] font-semibold text-[#475569]">
                              Fisik
                            </span>
                          )}
                          {record.is_hidden === 1 ? (
                            <span className="inline-flex w-fit items-center gap-1 rounded-full border border-[#FCD34D] bg-[#FEF3C7] px-2 py-0.5 text-[10px] font-bold text-[#92400E]">
                              <EyeOff className="h-3 w-3" />
                              Disembunyikan
                            </span>
                          ) : null}
                        </div>
                      </td>

                      {/* Berkas */}
                      <td className="whitespace-nowrap px-4 py-4 text-center">
                        <div className="inline-flex flex-col items-stretch gap-1.5">
                          <button
                            type="button"
                            onClick={() => setInspectRecord(record)}
                            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-1.5 text-[11px] font-semibold text-[#1E3A8A] transition-colors hover:border-[#93C5FD] hover:bg-[#EFF6FF]"
                          >
                            <ImageIcon className="h-3.5 w-3.5" />
                            Lihat Sampul
                          </button>

                          {record.file_path ? (
                            <button
                              type="button"
                              onClick={() => setViewerRecord(record)}
                              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#0F172A] transition-colors hover:border-[#1E3A8A] hover:bg-[#1E3A8A] hover:text-white"
                            >
                              <FileText className="h-3.5 w-3.5" />
                              Naskah PDF
                            </button>
                          ) : record.external_url ? (
                            <button
                              type="button"
                              onClick={() =>
                                void handleOpenExternalUrl(record.external_url as string)
                              }
                              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#0369A1] transition-colors hover:border-[#0369A1] hover:bg-[#F0F9FF]"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                              Buka Tautan
                            </button>
                          ) : null}
                        </div>
                      </td>

                      {/* Aksi */}
                      <td className="whitespace-nowrap px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setInspectRecord(record)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#B45309] transition-colors hover:bg-[#FEF3C7]"
                            title="Pratinjau & Detail 3D"
                          >
                            <Eye className="h-4 w-4" />
                          </button>

                          {record.file_path ? (
                            <button
                              type="button"
                              onClick={() => setViewerRecord(record)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#1E3A8A] transition-colors hover:bg-[#EFF6FF]"
                              title="Baca Flipbook / PDF"
                            >
                              <BookOpen className="h-4 w-4" />
                            </button>
                          ) : null}

                          {!isReadOnly ? (
                            <>
                              <button
                                type="button"
                                onClick={() => onEdit(record)}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#0369A1] transition-colors hover:bg-[#E0F2FE]"
                                title="Edit metadata"
                              >
                                <Edit3 className="h-4 w-4" />
                              </button>
                              {onToggleHidden ? (
                                <button
                                  type="button"
                                  onClick={() => void onToggleHidden(record)}
                                  className={cn(
                                    'inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors',
                                    record.is_hidden === 1
                                      ? 'bg-[#FEF3C7] text-[#B45309] hover:bg-[#FDE68A]'
                                      : 'text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#1E3A8A]'
                                  )}
                                  title={
                                    record.is_hidden === 1
                                      ? 'Tampilkan kembali ke pengguna'
                                      : 'Sembunyikan sementara dari pengguna (untuk perbaikan metadata)'
                                  }
                                >
                                  {record.is_hidden === 1 ? (
                                    <Eye className="h-4 w-4" />
                                  ) : (
                                    <EyeOff className="h-4 w-4" />
                                  )}
                                </button>
                              ) : null}
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(record)}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#DC2626] transition-colors hover:bg-[#FEE2E2]"
                                title="Hapus koleksi"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Server-side Pagination Bar */}
        {effectiveTotalCount > 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3 text-xs text-[#475569]">
            <div className="flex items-center gap-2">
              <span>
                Menampilkan{' '}
                <span className="font-semibold text-[#0F172A]">
                  {startRow.toLocaleString('id-ID')}–{endRow.toLocaleString('id-ID')}
                </span>{' '}
                dari{' '}
                <span className="font-semibold text-[#0F172A]">
                  {effectiveTotalCount.toLocaleString('id-ID')}
                </span>{' '}
                koleksi
              </span>

              <select
                value={pageSize}
                onChange={(event) =>
                  onFilterChange({
                    ...filter,
                    page: 1,
                    pageSize: Number(event.target.value),
                  })
                }
                aria-label="Jumlah baris per halaman"
                className="ml-2 h-7 rounded-md border border-[#CBD5E1] bg-white px-2 text-xs font-medium text-[#0F172A] focus:border-[#1E3A8A] focus:outline-none"
              >
                <option value={25}>25 / hal</option>
                <option value={50}>50 / hal</option>
                <option value={100}>100 / hal</option>
              </select>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={page <= 1 || isLoading}
                onClick={() => onFilterChange({ ...filter, page: 1, pageSize })}
                className="flex h-7 w-7 items-center justify-center rounded-md border border-[#CBD5E1] bg-white text-[#334155] hover:bg-[#EFF6FF] disabled:opacity-40"
                title="Halaman pertama"
              >
                <ChevronsLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={page <= 1 || isLoading}
                onClick={() => onFilterChange({ ...filter, page: Math.max(1, page - 1), pageSize })}
                className="flex h-7 w-7 items-center justify-center rounded-md border border-[#CBD5E1] bg-white text-[#334155] hover:bg-[#EFF6FF] disabled:opacity-40"
                title="Halaman sebelumnya"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="px-2.5 font-mono text-xs font-semibold text-[#0F172A]">
                {page} / {effectiveTotalPages}
              </span>
              <button
                type="button"
                disabled={page >= effectiveTotalPages || isLoading}
                onClick={() =>
                  onFilterChange({
                    ...filter,
                    page: Math.min(effectiveTotalPages, page + 1),
                    pageSize,
                  })
                }
                className="flex h-7 w-7 items-center justify-center rounded-md border border-[#CBD5E1] bg-white text-[#334155] hover:bg-[#EFF6FF] disabled:opacity-40"
                title="Halaman berikutnya"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={page >= effectiveTotalPages || isLoading}
                onClick={() => onFilterChange({ ...filter, page: effectiveTotalPages, pageSize })}
                className="flex h-7 w-7 items-center justify-center rounded-md border border-[#CBD5E1] bg-white text-[#334155] hover:bg-[#EFF6FF] disabled:opacity-40"
                title="Halaman terakhir"
              >
                <ChevronsRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ) : null}
      </Card>

      <CollectionInspectModal
        record={inspectRecord}
        onClose={() => setInspectRecord(null)}
        onOpenViewer={(rec) => setViewerRecord(rec)}
        onOpenExternalUrl={(url) => void handleOpenExternalUrl(url)}
      />

      <BuiltInViewerModal record={viewerRecord} onClose={() => setViewerRecord(null)} />

      {deleteTarget ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <Card className="w-full max-w-md p-6">
            <h3 className="text-lg font-bold text-[#0F172A]">Konfirmasi Hapus Koleksi</h3>
            <p className="mt-2 text-sm text-[#475569]">
              Apakah Anda yakin ingin menghapus koleksi{' '}
              <span className="font-semibold text-[#0F172A]">&quot;{deleteTarget.title}&quot;</span>?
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
