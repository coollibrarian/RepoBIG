import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  FileDown,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { INPUT_CLASS_NAME } from '@/components/ui/FormField';
import { cn } from '@/utils/cn';
import { formatBytes } from '@/utils/formatters';
import { convertFilesToPdf, getPdfPageCount, mergePdfs } from '@/utils/pdfEngine';
import {
  CatalogPdfPickerModal,
  makeUniqueFileId,
  PdfSourceBar,
  readLocalFileBytes,
  triggerBlobDownload,
} from './pdfShared';
import type { ReactElement } from 'react';
import type { CollectionRecord } from '@/types/collection';
import type { ConvertToPdfOptions } from '@/utils/pdfEngine';
import type { LoadedPdfFile } from './pdfShared';

export interface ConvertToPdfToolProps {
  onStatus: (msg: { tone: 'success' | 'error'; text: string } | null) => void;
}

/**
 * Converts images (JPG/PNG/WebP), text (TXT/MD), and spreadsheets (CSV/XLSX) to a PDF offline.
 */
export function ConvertToPdfTool({ onStatus }: ConvertToPdfToolProps): ReactElement {
  const [files, setFiles] = useState<Array<{ id: string; file: File }>>([]);
  const [options, setOptions] = useState<ConvertToPdfOptions>({
    pageSize: 'a4',
    orientation: 'portrait',
    marginMm: 10,
  });
  const [outputName, setOutputName] = useState('RepoBIG_Konversi');
  const [isProcessing, setIsProcessing] = useState(false);

  const handleAddFiles = (list: FileList): void => {
    const additions = Array.from(list).map((file) => ({
      id: makeUniqueFileId('conv'),
      file,
    }));
    setFiles((prev) => [...prev, ...additions]);
    onStatus(null);
  };

  const moveItem = (index: number, delta: -1 | 1): void => {
    const nextIndex = index + delta;
    if (nextIndex < 0 || nextIndex >= files.length) {
      return;
    }
    setFiles((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(nextIndex, 0, moved);
      return copy;
    });
  };

  const handleConvert = async (): Promise<void> => {
    if (files.length === 0) {
      return;
    }
    setIsProcessing(true);
    onStatus(null);
    try {
      const bytes = await convertFilesToPdf(
        files.map((f) => f.file),
        options
      );
      const safeName = `${outputName.trim().replace(/\.pdf$/i, '') || 'RepoBIG_Konversi'}.pdf`;
      triggerBlobDownload(bytes, safeName);
      onStatus({
        tone: 'success',
        text: `Berhasil mengonversi ${files.length} berkas ke "${safeName}" (${formatBytes(bytes.byteLength)}).`,
      });
    } catch (error) {
      onStatus({
        tone: 'error',
        text: error instanceof Error ? error.message : 'Gagal mengonversi berkas ke PDF.',
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Card className="border-[#AEBFD2] bg-white p-5">
      <div className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-[#0F172A]">Ubah File ke Bentuk PDF</h3>
            <p className="mt-0.5 text-xs text-[#475569]">
              Mendukung gambar (<strong>JPG, PNG, WebP</strong>), teks (<strong>TXT, MD</strong>),
              dan tabel (<strong>CSV, XLSX</strong>) secara 100% offline.
            </p>
          </div>
          <PdfSourceBar
            label="Tambah Berkas"
            accept="image/*,.txt,.md,.csv,.xlsx,.xls"
            multiple
            showCatalogButton={false}
            onSelectLocal={handleAddFiles}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-3.5 text-xs sm:grid-cols-4">
          <label className="space-y-1">
            <span className="font-semibold text-[#334155]">Ukuran Halaman</span>
            <select
              value={options.pageSize}
              onChange={(e) =>
                setOptions({
                  ...options,
                  pageSize: e.target.value as ConvertToPdfOptions['pageSize'],
                })
              }
              className={cn(INPUT_CLASS_NAME, 'h-8 w-full text-xs')}
            >
              <option value="a4">A4 (210 × 297 mm)</option>
              <option value="letter">Letter</option>
              <option value="fit">Ikuti Ukuran Gambar</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="font-semibold text-[#334155]">Orientasi</span>
            <select
              value={options.orientation}
              disabled={options.pageSize === 'fit'}
              onChange={(e) =>
                setOptions({
                  ...options,
                  orientation: e.target.value as ConvertToPdfOptions['orientation'],
                })
              }
              className={cn(INPUT_CLASS_NAME, 'h-8 w-full text-xs')}
            >
              <option value="portrait">Portrait (Berdiri)</option>
              <option value="landscape">Landscape (Melebar)</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="font-semibold text-[#334155]">Margin (mm)</span>
            <input
              type="number"
              min={0}
              max={30}
              disabled={options.pageSize === 'fit'}
              value={options.marginMm}
              onChange={(e) =>
                setOptions({ ...options, marginMm: Math.max(0, Math.min(30, Number(e.target.value) || 0)) })
              }
              className={cn(INPUT_CLASS_NAME, 'h-8 w-full font-mono text-xs')}
            />
          </label>

          <label className="space-y-1">
            <span className="font-semibold text-[#334155]">Nama Output PDF</span>
            <input
              type="text"
              value={outputName}
              onChange={(e) => setOutputName(e.target.value)}
              className={cn(INPUT_CLASS_NAME, 'h-8 w-full text-xs')}
            />
          </label>
        </div>

        {files.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-10 text-center text-xs text-[#64748B]">
            Belum ada berkas dipilih. Klik <strong>Tambah Berkas</strong> untuk memilih gambar,
            dokumen teks, atau spreadsheet.
          </div>
        ) : (
          <div className="divide-y divide-[#E2E8F0] rounded-xl border border-[#CBD5E1]">
            {files.map(({ id, file }, idx) => {
              const lower = file.name.toLowerCase();
              const isImg = file.type.startsWith('image/') || /\.(png|jpe?g|webp|bmp)$/i.test(lower);
              const isSheet = /\.(xlsx|xls|csv)$/i.test(lower);
              return (
                <div key={id} className="flex items-center gap-3 px-4 py-2.5 text-xs">
                  <span className="w-6 font-mono text-[11px] font-bold text-[#64748B]">
                    #{idx + 1}
                  </span>
                  {isImg ? (
                    <ImageIcon className="h-4 w-4 shrink-0 text-[#0B4F9E]" />
                  ) : isSheet ? (
                    <FileSpreadsheet className="h-4 w-4 shrink-0 text-[#15803D]" />
                  ) : (
                    <FileText className="h-4 w-4 shrink-0 text-[#475569]" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold text-[#0F172A]">{file.name}</div>
                    <div className="text-[11px] text-[#64748B]">{formatBytes(file.size)}</div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveItem(idx, -1)}
                      className="cursor-pointer rounded p-1 text-[#475569] hover:bg-[#E2E8F0] disabled:opacity-30"
                      title="Naikkan urutan"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === files.length - 1}
                      onClick={() => moveItem(idx, 1)}
                      className="cursor-pointer rounded p-1 text-[#475569] hover:bg-[#E2E8F0] disabled:opacity-30"
                      title="Turunkan urutan"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setFiles((prev) => prev.filter((item) => item.id !== id))}
                      className="cursor-pointer rounded p-1 text-[#DC2626] hover:bg-[#FEF2F2]"
                      title="Hapus"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex items-center justify-between pt-1">
          <Button
            variant="ghost"
            disabled={files.length === 0 || isProcessing}
            onClick={() => setFiles([])}
            className="text-xs text-[#64748B]"
          >
            Kosongkan Daftar
          </Button>
          <Button
            variant="primary"
            disabled={files.length === 0 || isProcessing}
            onClick={() => void handleConvert()}
            icon={<FileDown className="h-4 w-4" />}
          >
            {isProcessing ? 'Mengonversi ke PDF...' : `Konversi & Unduh PDF (${files.length})`}
          </Button>
        </div>
      </div>
    </Card>
  );
}

export interface MergePdfToolProps {
  records: CollectionRecord[];
  allowCatalogPicker?: boolean;
  onStatus: (msg: { tone: 'success' | 'error'; text: string } | null) => void;
}

interface MergeEntry extends LoadedPdfFile {
  pageCount: number;
}

/**
 * Merges multiple PDF files (from disk or RepoBIG catalog) in custom order.
 */
export function MergePdfTool({
  records,
  allowCatalogPicker = true,
  onStatus,
}: MergePdfToolProps): ReactElement {
  const [entries, setEntries] = useState<MergeEntry[]>([]);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [outputName, setOutputName] = useState('RepoBIG_Gabungan');
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressText, setProgressText] = useState('');

  const addLoadedFiles = async (loaded: LoadedPdfFile[]): Promise<void> => {
    try {
      const withCounts: MergeEntry[] = [];
      for (const item of loaded) {
        const pageCount = await getPdfPageCount(item.bytes);
        withCounts.push({ ...item, pageCount });
      }
      setEntries((prev) => [...prev, ...withCounts]);
      onStatus(null);
    } catch (error) {
      onStatus({
        tone: 'error',
        text:
          error instanceof Error
            ? `Berkas PDF tidak valid atau rusak: ${error.message}`
            : 'Berkas PDF tidak valid atau rusak.',
      });
    }
  };

  const handleLocalSelect = async (list: FileList): Promise<void> => {
    try {
      const loaded: LoadedPdfFile[] = [];
      for (const file of Array.from(list)) {
        const bytes = await readLocalFileBytes(file);
        loaded.push({
          id: makeUniqueFileId('merge'),
          name: file.name,
          bytes,
          sizeBytes: bytes.byteLength,
          source: 'local',
        });
      }
      await addLoadedFiles(loaded);
    } catch (error) {
      onStatus({
        tone: 'error',
        text: error instanceof Error ? error.message : 'Gagal membaca file PDF.',
      });
    }
  };

  const moveEntry = (index: number, delta: -1 | 1): void => {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= entries.length) {
      return;
    }
    setEntries((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(nextIdx, 0, moved);
      return copy;
    });
  };

  const handleMerge = async (): Promise<void> => {
    if (entries.length < 2) {
      return;
    }
    setIsProcessing(true);
    setProgressText('Memulai penggabungan...');
    onStatus(null);
    try {
      const mergedBytes = await mergePdfs(
        entries.map((entry) => entry.bytes),
        (curr, total) => setProgressText(`Menggabungkan dokumen ${curr} dari ${total}...`)
      );
      const safeName = `${outputName.trim().replace(/\.pdf$/i, '') || 'RepoBIG_Gabungan'}.pdf`;
      triggerBlobDownload(mergedBytes, safeName);
      onStatus({
        tone: 'success',
        text: `Berhasil menggabungkan ${entries.length} PDF menjadi "${safeName}" (${formatBytes(mergedBytes.byteLength)}).`,
      });
    } catch (error) {
      onStatus({
        tone: 'error',
        text: error instanceof Error ? error.message : 'Gagal menggabungkan PDF.',
      });
    } finally {
      setIsProcessing(false);
      setProgressText('');
    }
  };

  const totalPages = entries.reduce((sum, e) => sum + e.pageCount, 0);

  return (
    <Card className="border-[#AEBFD2] bg-white p-5">
      <div className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-[#0F172A]">Merge PDF (Gabungkan Dokumen)</h3>
            <p className="mt-0.5 text-xs text-[#475569]">
              {allowCatalogPicker
                ? 'Gabungkan beberapa file PDF dari komputer atau langsung dari koleksi RepoBIG sesuai urutan yang Anda inginkan.'
                : 'Gabungkan beberapa file PDF dari perangkat lokal Anda sesuai urutan yang diinginkan.'}
            </p>
          </div>
          <PdfSourceBar
            label="Tambah PDF Lokal"
            multiple
            showCatalogButton={allowCatalogPicker}
            onSelectLocal={(list) => void handleLocalSelect(list)}
            onOpenCatalog={() => setIsPickerOpen(true)}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-4 py-3 text-xs">
          <label className="flex flex-1 items-center gap-2">
            <span className="shrink-0 font-semibold text-[#334155]">Nama File Hasil:</span>
            <input
              type="text"
              value={outputName}
              onChange={(e) => setOutputName(e.target.value)}
              className={cn(INPUT_CLASS_NAME, 'h-8 max-w-xs flex-1 text-xs')}
            />
          </label>
          <span className="font-mono text-[11px] font-semibold text-[#0B4F9E]">
            {entries.length} berkas • Total {totalPages} halaman
          </span>
        </div>

        {entries.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-10 text-center text-xs text-[#64748B]">
            Tambahkan minimal <strong>2 file PDF</strong> untuk digabungkan menjadi satu dokumen.
          </div>
        ) : (
          <div className="divide-y divide-[#E2E8F0] rounded-xl border border-[#CBD5E1]">
            {entries.map((entry, idx) => (
              <div key={entry.id} className="flex items-center gap-3 px-4 py-2.5 text-xs">
                <span className="w-6 font-mono text-[11px] font-bold text-[#64748B]">
                  #{idx + 1}
                </span>
                <FileText className="h-4 w-4 shrink-0 text-[#DC2626]" />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold text-[#0F172A]">{entry.name}</div>
                  <div className="text-[11px] text-[#64748B]">
                    {entry.pageCount} halaman • {formatBytes(entry.sizeBytes)} •{' '}
                    {entry.source === 'catalog' ? 'Koleksi RepoBIG' : 'File Lokal'}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveEntry(idx, -1)}
                    className="cursor-pointer rounded p-1 text-[#475569] hover:bg-[#E2E8F0] disabled:opacity-30"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === entries.length - 1}
                    onClick={() => moveEntry(idx, 1)}
                    className="cursor-pointer rounded p-1 text-[#475569] hover:bg-[#E2E8F0] disabled:opacity-30"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEntries((prev) => prev.filter((item) => item.id !== entry.id))}
                    className="cursor-pointer rounded p-1 text-[#DC2626] hover:bg-[#FEF2F2]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between pt-1">
          <div className="text-xs text-[#0B4F9E]">{progressText}</div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              disabled={entries.length === 0 || isProcessing}
              onClick={() => setEntries([])}
              className="text-xs text-[#64748B]"
            >
              Kosongkan
            </Button>
            <Button
              variant="primary"
              disabled={entries.length < 2 || isProcessing}
              onClick={() => void handleMerge()}
              icon={<FileDown className="h-4 w-4" />}
            >
              {isProcessing ? 'Menggabungkan...' : `Gabungkan & Unduh (${entries.length} PDF)`}
            </Button>
          </div>
        </div>
      </div>

      {allowCatalogPicker ? (
        <CatalogPdfPickerModal
          isOpen={isPickerOpen}
          records={records}
          multiple
          onClose={() => setIsPickerOpen(false)}
          onPick={(picked) => void addLoadedFiles(picked)}
        />
      ) : null}
    </Card>
  );
}
