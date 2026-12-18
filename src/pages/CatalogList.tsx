import { Copy, Edit3, FilePlus2, RefreshCw } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { cn } from '@/utils/cn';
import { COLLECTION_TYPE_LABELS } from '@/utils/formatters';
import type { ReactElement } from 'react';
import type { CollectionRecord } from '@/types/collection';

export interface CatalogListProps {
  records: CollectionRecord[];
  isLoading: boolean;
  errorMessage: string | null;
  isReadOnly: boolean;
  quickSearch: string;
  onRefresh: () => void;
  onCreateNew: () => void;
  onEdit: (record: CollectionRecord) => void;
  onDuplicate: (record: CollectionRecord) => void;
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
 * Catalog collection table page (Phase 2 CRUD & Duplicate view; expanded with filters/viewer in Phase 3).
 */
export function CatalogList({
  records,
  isLoading,
  errorMessage,
  isReadOnly,
  quickSearch,
  onRefresh,
  onCreateNew,
  onEdit,
  onDuplicate,
}: CatalogListProps): ReactElement {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-[#0F172A]">Katalog Koleksi</h2>
          <p className="mt-1 text-sm text-[#64748B]">
            {quickSearch
              ? `Menampilkan hasil untuk kata kunci "${quickSearch}" (${records.length} entri).`
              : `Total ${records.length} entri katalog terdaftar.`}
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
                <th className="px-4 py-3">Judul Koleksi</th>
                <th className="px-4 py-3">Info Khusus</th>
                <th className="px-4 py-3">Tahun</th>
                <th className="px-4 py-3">No. Panggil</th>
                {!isReadOnly ? <th className="px-4 py-3 text-right">Aksi</th> : null}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {records.length === 0 ? (
                <tr>
                  <td
                    colSpan={isReadOnly ? 5 : 6}
                    className="px-4 py-10 text-center text-sm text-[#64748B]"
                  >
                    {isLoading
                      ? 'Memuat daftar koleksi...'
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
                      {record.author_or_creator ? (
                        <div className="mt-0.5 text-xs text-[#64748B]">
                          {record.author_or_creator}
                        </div>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[#475569]">
                      {getMetadataHighlight(record) || '-'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-[#0F172A]">
                      {record.publish_year ?? '-'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-[#0F172A]">
                      {record.call_number ?? '-'}
                    </td>
                    {!isReadOnly ? (
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            variant="outline"
                            onClick={() => onEdit(record)}
                            icon={<Edit3 className="h-3.5 w-3.5" />}
                            className="h-8 px-2.5 text-xs"
                          >
                            Edit
                          </Button>
                          <Button
                            variant="secondary"
                            onClick={() => onDuplicate(record)}
                            icon={<Copy className="h-3.5 w-3.5" />}
                            className="h-8 px-2.5 text-xs"
                          >
                            Duplikat
                          </Button>
                        </div>
                      </td>
                    ) : null}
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
