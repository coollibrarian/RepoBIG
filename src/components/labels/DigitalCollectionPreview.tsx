import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  ExternalLink,
  Eye,
  FileText,
  GraduationCap,
  Map as MapIcon,
  Maximize2,
  Newspaper,
  Search,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { INPUT_CLASS_NAME } from '@/components/ui/FormField';
import { BuiltInViewerModal } from '@/components/viewer/BuiltInViewerModal';
import { cn } from '@/utils/cn';
import { COLLECTION_TYPE_LABELS, formatBytes } from '@/utils/formatters';
import type { ReactElement } from 'react';
import type { CollectionRecord } from '@/types/collection';
import type { CollectionType } from '@/types/ipc';

export interface DigitalCollectionPreviewProps {
  records: CollectionRecord[];
  selectedRecord: CollectionRecord | null;
  onSelectRecord: (record: CollectionRecord) => void;
}

const PILLAR_TABS: Array<{ id: CollectionType | 'ALL'; label: string }> = [
  { id: 'ALL', label: 'Semua' },
  { id: 'PETA', label: 'Peta' },
  { id: 'SERI_BIG', label: 'Seri BIG' },
  { id: 'KARYA_STAF', label: 'Karya Staf' },
  { id: 'EBOOK_OA', label: 'E-Book OA' },
];

const PILLAR_COVER_STYLE: Record<CollectionType, { bg: string; stripe: string; icon: ReactElement }> = {
  PETA: {
    bg: 'from-[#083A75] to-[#0F5CB8]',
    stripe: 'bg-[#F5A623]',
    icon: <MapIcon className="h-7 w-7 text-[#F5A623]" />,
  },
  SERI_BIG: {
    bg: 'from-[#0F4C81] to-[#1D6FA5]',
    stripe: 'bg-[#38BDF8]',
    icon: <Newspaper className="h-7 w-7 text-[#BAE6FD]" />,
  },
  KARYA_STAF: {
    bg: 'from-[#1E3A5F] to-[#2B547E]',
    stripe: 'bg-[#34D399]',
    icon: <GraduationCap className="h-7 w-7 text-[#A7F3D0]" />,
  },
  EBOOK_OA: {
    bg: 'from-[#0B5345] to-[#117A65]',
    stripe: 'bg-[#FCD34D]',
    icon: <BookOpen className="h-7 w-7 text-[#FDE68A]" />,
  },
};

/**
 * Replaces the static DDC list in the label studio workflow with an interactive
 * collection picker and live digital preview (image/PDF from disk or cover mockup).
 */
export function DigitalCollectionPreview({
  records,
  selectedRecord,
  onSelectRecord,
}: DigitalCollectionPreviewProps): ReactElement {
  const [searchQuery, setSearchQuery] = useState('');
  const [pillarFilter, setPillarFilter] = useState<CollectionType | 'ALL'>('ALL');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewMime, setPreviewMime] = useState<string | null>(null);
  const [isLoadingFile, setIsLoadingFile] = useState(false);
  const [viewerModalRecord, setViewerModalRecord] = useState<CollectionRecord | null>(null);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((item) => {
      if (pillarFilter !== 'ALL' && item.collection_type !== pillarFilter) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        item.title.toLowerCase().includes(q) ||
        (item.call_number ?? '').toLowerCase().includes(q) ||
        (item.author_or_creator ?? '').toLowerCase().includes(q) ||
        (item.ddc_code ?? '').toLowerCase().includes(q) ||
        (item.subject_or_region ?? '').toLowerCase().includes(q)
      );
    });
  }, [pillarFilter, records, searchQuery]);

  useEffect(() => {
    if (!selectedRecord?.file_path) {
      setPreviewUrl(null);
      setPreviewMime(null);
      return;
    }

    let activeUrl: string | null = null;
    let cancelled = false;

    const loadPreview = async (): Promise<void> => {
      setIsLoadingFile(true);
      setPreviewUrl(null);
      setPreviewMime(null);
      try {
        const res = await window.repoig.storage.openFile(selectedRecord.file_path as string);
        if (cancelled || !res.success || !res.data) {
          return;
        }
        const bytes = new Uint8Array(res.data.bytes);
        const blob = new Blob([bytes], { type: res.data.mimeType });
        activeUrl = URL.createObjectURL(blob);
        setPreviewUrl(activeUrl);
        setPreviewMime(res.data.mimeType);
      } catch {
        if (!cancelled) {
          setPreviewUrl(null);
          setPreviewMime(null);
        }
      } finally {
        if (!cancelled) {
          setIsLoadingFile(false);
        }
      }
    };

    void loadPreview();

    return () => {
      cancelled = true;
      if (activeUrl) {
        URL.revokeObjectURL(activeUrl);
      }
    };
  }, [selectedRecord?.file_path, selectedRecord?.id]);

  const parsedExtra = useMemo(() => {
    if (!selectedRecord) {
      return {} as Record<string, string>;
    }
    try {
      return JSON.parse(selectedRecord.extra_metadata || '{}') as Record<string, string>;
    } catch {
      return {} as Record<string, string>;
    }
  }, [selectedRecord]);

  const isPdf = previewMime === 'application/pdf';
  const isImage = previewMime ? previewMime.startsWith('image/') : false;

  return (
    <Card className="flex h-full flex-col overflow-hidden border-[#AEBFD2] bg-[#FFFFFF]">
      {/* Header */}
      <div className="border-b border-[#CBD5E1] bg-[#F1F5F9] px-4 py-3.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[#0F172A]">Preview Koleksi Digital</h3>
            <p className="mt-0.5 text-xs text-[#475569]">
              Pilih koleksi untuk melihat wujud digitalnya dan memuat data label otomatis.
            </p>
          </div>
          <Badge tone="neutral">{filteredRecords.length} koleksi</Badge>
        </div>

        {/* Search */}
        <div className="relative mt-3">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Cari judul, pengarang, wilayah, no. panggil, atau DDC..."
            className={cn(INPUT_CLASS_NAME, 'w-full pl-9')}
          />
        </div>

        {/* Pillar filter pills */}
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {PILLAR_TABS.map((tab) => {
            const active = pillarFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPillarFilter(tab.id)}
                className={cn(
                  'cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors',
                  active
                    ? 'border-[#0B4F9E] bg-[#0B4F9E] text-[#FFFFFF]'
                    : 'border-[#CBD5E1] bg-[#FFFFFF] text-[#334155] hover:bg-[#E2E8F0]'
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Digital Preview Stage */}
      <div className="border-b border-[#CBD5E1] bg-[#F8FAFC] p-4">
        {selectedRecord ? (
          <div className="space-y-3">
            <div className="relative flex min-h-[210px] items-center justify-center overflow-hidden rounded-xl border border-[#CBD5E1] bg-[#E2E8F0]/70">
              {isLoadingFile ? (
                <div className="text-xs font-medium text-[#475569]">
                  Memuat pratinjau digital koleksi...
                </div>
              ) : isImage && previewUrl ? (
                <img
                  src={previewUrl}
                  alt={selectedRecord.title}
                  className="max-h-[230px] w-full object-contain p-2"
                />
              ) : isPdf && previewUrl ? (
                <iframe
                  src={`${previewUrl}#toolbar=0&navpanes=0&scrollbar=0`}
                  title={`Pratinjau PDF ${selectedRecord.title}`}
                  className="h-[230px] w-full border-0 bg-white"
                />
              ) : (
                /* Crisp institutional digital cover mockup when file is absent or link-only */
                <div className="flex w-full items-center justify-center p-4">
                  <div
                    className={cn(
                      'relative flex aspect-[3/4] w-36 flex-col justify-between overflow-hidden rounded-md bg-gradient-to-br p-3 text-white shadow-md',
                      PILLAR_COVER_STYLE[selectedRecord.collection_type].bg
                    )}
                  >
                    <div
                      className={cn(
                        'absolute inset-y-0 left-0 w-1.5',
                        PILLAR_COVER_STYLE[selectedRecord.collection_type].stripe
                      )}
                    />
                    <div className="pl-1.5">
                      <div className="flex items-center justify-between">
                        {PILLAR_COVER_STYLE[selectedRecord.collection_type].icon}
                        <span className="rounded bg-white/15 px-1.5 py-0.5 font-mono text-[9px] font-bold">
                          {selectedRecord.ddc_code || 'DDC'}
                        </span>
                      </div>
                      <div className="mt-2 line-clamp-4 text-[11px] font-bold leading-snug">
                        {selectedRecord.title}
                      </div>
                    </div>
                    <div className="border-t border-white/20 pt-1.5 pl-1.5 text-[9px] text-white/85">
                      <div className="truncate font-semibold">
                        {selectedRecord.author_or_creator || 'Badan Informasi Geospasial'}
                      </div>
                      <div className="font-mono text-[8px] opacity-80">
                        {selectedRecord.publish_year || 'PKIG BIG'}
                      </div>
                    </div>
                  </div>

                  <div className="ml-4 max-w-[200px] space-y-1.5 text-left">
                    <Badge tone={selectedRecord.collection_type}>
                      {COLLECTION_TYPE_LABELS[selectedRecord.collection_type]}
                    </Badge>
                    <div className="text-xs font-semibold text-[#0F172A]">
                      {selectedRecord.file_path
                        ? 'Format berkas tidak mendukung preview mini'
                        : selectedRecord.external_url
                          ? 'Koleksi Tautan Eksternal'
                          : 'Mockup Sampul Digital'}
                    </div>
                    <p className="text-[11px] leading-relaxed text-[#475569]">
                      {selectedRecord.file_path
                        ? 'Klik tombol Buka Viewer untuk memeriksa berkas penuh.'
                        : 'Tidak ada berkas PDF/gambar lokal yang dilampirkan pada katalog ini.'}
                    </p>
                  </div>
                </div>
              )}

              {selectedRecord.file_path ? (
                <button
                  type="button"
                  onClick={() => setViewerModalRecord(selectedRecord)}
                  className="absolute right-2.5 bottom-2.5 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-[#0B4F9E] shadow-xs transition-colors hover:bg-[#EFF6FF]"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                  Buka Viewer
                </button>
              ) : null}
            </div>

            {/* Selected metadata summary */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="min-w-0 flex-1">
                <div className="truncate font-bold text-[#0F172A]">{selectedRecord.title}</div>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-[#475569]">
                  <span>{selectedRecord.author_or_creator || 'Pengarang tidak tercatat'}</span>
                  {selectedRecord.publish_year ? <span>• {selectedRecord.publish_year}</span> : null}
                  {selectedRecord.ddc_code ? (
                    <span className="font-mono font-semibold text-[#0B4F9E]">
                      • DDC {selectedRecord.ddc_code}
                    </span>
                  ) : null}
                  {parsedExtra.skala ? <span>• Skala {parsedExtra.skala}</span> : null}
                  {parsedExtra.nlp ? <span>• NLP {parsedExtra.nlp}</span> : null}
                </div>
              </div>

              <div className="flex items-center gap-2">
                {selectedRecord.file_path ? (
                  <span className="inline-flex items-center gap-1 rounded-md border border-[#BBF7D0] bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-semibold text-[#15803D]">
                    <FileText className="h-3 w-3" />
                    {formatBytes(selectedRecord.file_size_bytes)}
                  </span>
                ) : selectedRecord.external_url ? (
                  <Button
                    variant="outline"
                    className="h-7 px-2 text-[11px]"
                    icon={<ExternalLink className="h-3 w-3" />}
                    onClick={() =>
                      void window.repoig.storage.openExternalUrl(selectedRecord.external_url as string)
                    }
                  >
                    Tautan
                  </Button>
                ) : null}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex h-[200px] flex-col items-center justify-center rounded-xl border border-dashed border-[#CBD5E1] bg-white p-6 text-center">
            <Eye className="h-6 w-6 text-[#94A3B8]" />
            <p className="mt-2 text-xs font-semibold text-[#334155]">
              Belum ada koleksi yang dipilih
            </p>
            <p className="mt-1 text-[11px] text-[#64748B]">
              Klik salah satu koleksi dari daftar di bawah untuk melihat tampilan digitalnya.
            </p>
          </div>
        )}
      </div>

      {/* Collection Selector List */}
      <div className="max-h-[290px] flex-1 divide-y divide-[#E2E8F0] overflow-y-auto">
        {filteredRecords.length === 0 ? (
          <div className="px-4 py-8 text-center text-xs text-[#64748B]">
            Tidak ada koleksi yang cocok dengan pencarian Anda.
          </div>
        ) : (
          filteredRecords.map((record) => {
            const isActive = selectedRecord?.id === record.id;
            return (
              <button
                key={record.id}
                type="button"
                onClick={() => onSelectRecord(record)}
                className={cn(
                  'flex w-full cursor-pointer items-start gap-3 px-4 py-2.5 text-left transition-colors',
                  isActive
                    ? 'border-l-4 border-l-[#0B4F9E] bg-[#EFF6FF]'
                    : 'border-l-4 border-l-transparent hover:bg-[#F1F5F9]'
                )}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone={record.collection_type}>
                      {COLLECTION_TYPE_LABELS[record.collection_type]}
                    </Badge>
                    <span className="font-mono text-[11px] font-bold text-[#0F172A]">
                      {record.call_number || 'Tanpa No. Panggil'}
                    </span>
                    {record.file_path ? (
                      <span className="inline-flex items-center gap-0.5 rounded bg-[#E0F2FE] px-1.5 py-0.5 text-[10px] font-semibold text-[#0369A1]">
                        <FileText className="h-2.5 w-2.5" /> Digital
                      </span>
                    ) : null}
                  </div>
                  <div className="mt-1 truncate text-xs font-semibold text-[#1E293B]">
                    {record.title}
                  </div>
                  <div className="truncate text-[11px] text-[#64748B]">
                    {record.author_or_creator || 'Tanpa Pengarang'}
                    {record.publish_year ? ` • ${record.publish_year}` : ''}
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>

      <BuiltInViewerModal
        record={viewerModalRecord}
        onClose={() => setViewerModalRecord(null)}
      />
    </Card>
  );
}
