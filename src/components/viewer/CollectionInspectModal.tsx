import { useEffect } from 'react';
import { BookOpen, ExternalLink, X } from 'lucide-react';
import { BookCover3D } from './BookCover3D';
import {
  CoverFrameIcon2D,
  PillarTagIcon2D,
  PublisherIcon2D,
  VerifiedSealIcon2D,
} from './ViewerIcons2D';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { parseExtraMetadata } from '@/utils/citation';
import { COLLECTION_TYPE_LABELS, formatBytes } from '@/utils/formatters';
import type { ReactElement } from 'react';
import type { CollectionRecord } from '@/types/collection';

export interface CollectionInspectModalProps {
  record: CollectionRecord | null;
  onClose: () => void;
  onOpenViewer: (record: CollectionRecord) => void;
  onOpenExternalUrl: (url: string) => void;
}

/**
 * 3D Cover & Metadata Inspection Modal adapted from the institutional catalog preview layout.
 */
export function CollectionInspectModal({
  record,
  onClose,
  onOpenViewer,
  onOpenExternalUrl,
}: CollectionInspectModalProps): ReactElement | null {
  useEffect(() => {
    if (!record) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [record, onClose]);

  if (!record) {
    return null;
  }

  const extra = parseExtraMetadata(record);
  const languageLabel = extra.bahasa ? `Bahasa ${extra.bahasa}` : 'Bahasa Indonesia';
  const statusLabel = record.file_path
    ? extra.status_akses || 'Tersimpan Lokal'
    : record.external_url
      ? 'Tautan Web'
      : 'Fisik / Non-digital';
  const synopsis = extra.sinopsis || extra.abstrak || extra.abstrak_atau_ringkasan || record.notes;
  const isbnOrIssn = extra.isbn_atau_eisbn || extra.isbn || extra.issn || '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Pratinjau ${record.title}`}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#CBD5E1] bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-[#E2E8F0] bg-[#F8FAFC] px-6 py-4">
          <div className="flex min-w-0 items-center gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#BFDBFE] bg-white shadow-xs">
              <CoverFrameIcon2D className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <h3 className="truncate text-base font-bold text-[#0F172A]">
                Pratinjau Sampul &amp; Detail Koleksi
              </h3>
              <p className="truncate text-xs text-[#64748B]">
                {record.file_path ? (
                  <>
                    Penyimpanan lokal offline (<span className="font-mono font-semibold text-[#1E3A8A]">{record.file_path}</span>)
                  </>
                ) : (
                  'Metadata repositori lokal PKIG — Badan Informasi Geospasial'
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#64748B] transition-colors hover:bg-slate-200 hover:text-[#0F172A]"
            aria-label="Tutup pratinjau"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          <div className="grid grid-cols-1 items-start gap-7 md:grid-cols-12">
            {/* Left: Flat 2D Cover Only (no 3D transform on inspect) */}
            <div className="md:col-span-5">
              <div className="relative flex min-h-[410px] items-center justify-center rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-5">
                <span className="absolute right-4 top-4 z-10 inline-flex items-center gap-1.5 rounded-full bg-slate-800/90 px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm">
                  <VerifiedSealIcon2D className="h-3.5 w-3.5" />
                  {record.file_path ? 'Tersimpan Lokal' : record.external_url ? 'Tautan Resmi' : 'Terdata'}
                </span>

                <BookCover3D record={record} size="lg" flat />
              </div>
            </div>

            {/* Right: Metadata & Actions */}
            <div className="flex flex-col gap-4 md:col-span-7">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-full border border-[#BFDBFE] bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[#1E3A8A]">
                  STATUS: {statusLabel}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#E2E8F0] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#475569]">
                  {languageLabel}
                </span>
              </div>

              <div>
                <h4 className="text-xl font-bold leading-snug text-[#0F172A]">{record.title}</h4>
                <p className="mt-1.5 text-xs font-medium text-[#475569]">
                  {record.author_or_creator || 'Badan Informasi Geospasial'}
                </p>
                {synopsis ? (
                  <p className="mt-2 line-clamp-3 text-xs italic leading-relaxed text-[#64748B]">
                    {synopsis}
                  </p>
                ) : null}
              </div>

              {/* Detail Card */}
              <div className="space-y-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs">
                <div className="flex items-start justify-between gap-3">
                  <span className="inline-flex shrink-0 items-center gap-1.5 text-[#64748B]">
                    <PillarTagIcon2D className="h-3.5 w-3.5" />
                    Kategori
                  </span>
                  <span className="text-right font-semibold text-[#0F172A]">
                    <Badge tone={record.collection_type}>
                      {COLLECTION_TYPE_LABELS[record.collection_type]}
                    </Badge>
                  </span>
                </div>

                <div className="flex items-start justify-between gap-3">
                  <span className="inline-flex shrink-0 items-center gap-1.5 text-[#64748B]">
                    <PublisherIcon2D className="h-3.5 w-3.5" />
                    Penerbit
                  </span>
                  <span className="text-right font-semibold text-[#0F172A]">
                    {record.publisher || '-'}
                    {record.publish_year ? ` (${record.publish_year})` : ''}
                  </span>
                </div>

                <div className="flex items-start justify-between gap-3">
                  <span className="shrink-0 text-[#64748B]">Klasifikasi DDC</span>
                  <span className="text-right font-mono font-semibold text-[#1E3A8A]">
                    {record.ddc_code || '-'}
                    {record.call_number ? ` • ${record.call_number}` : ''}
                  </span>
                </div>

                {isbnOrIssn ? (
                  <div className="flex items-start justify-between gap-3">
                    <span className="shrink-0 text-[#64748B]">ISBN / ISSN</span>
                    <span className="text-right font-mono font-semibold text-[#0F172A]">
                      {isbnOrIssn}
                    </span>
                  </div>
                ) : null}

                {record.file_path ? (
                  <div className="flex items-start justify-between gap-3">
                    <span className="shrink-0 text-[#64748B]">Ukuran Berkas</span>
                    <span className="text-right font-mono font-semibold text-[#0F172A]">
                      {formatBytes(record.file_size_bytes)}
                    </span>
                  </div>
                ) : null}
              </div>

              {/* Actions */}
              <div className="flex flex-col gap-2.5 pt-1">
                {record.file_path ? (
                  <Button
                    variant="primary"
                    onClick={() => {
                      onClose();
                      onOpenViewer(record);
                    }}
                    icon={<BookOpen className="h-4 w-4" />}
                    className="h-10 w-full justify-center rounded-xl text-sm font-semibold"
                  >
                    Buka Pembaca Flipbook / Naskah PDF
                  </Button>
                ) : null}

                {record.external_url ? (
                  <Button
                    variant="outline"
                    onClick={() => onOpenExternalUrl(record.external_url as string)}
                    icon={<ExternalLink className="h-4 w-4" />}
                    className="h-10 w-full justify-center rounded-xl text-sm font-medium"
                  >
                    Buka Tautan Sumber Resmi
                  </Button>
                ) : null}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-4 border-t border-[#E2E8F0] bg-[#F8FAFC] px-6 py-3">
          <span className="text-xs text-[#64748B]">
            Akses repositori lokal offline — tanpa ketergantungan cloud eksternal
          </span>
          <Button variant="outline" onClick={onClose} className="h-8.5 px-4 text-xs">
            Tutup
          </Button>
        </div>
      </div>
    </div>
  );
}
