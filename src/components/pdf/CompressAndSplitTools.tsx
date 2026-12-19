import { useState } from 'react';
import { CheckCircle2, FileDown, FileText, Scissors } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { INPUT_CLASS_NAME } from '@/components/ui/FormField';
import { cn } from '@/utils/cn';
import { formatBytes } from '@/utils/formatters';
import {
  COMPRESS_PRESETS,
  compressPdf,
  extractPdfPages,
  getPdfPageCount,
} from '@/utils/pdfEngine';
import { buildPageChunks, parsePageRange } from '@/utils/pdfRanges';
import {
  CatalogPdfPickerModal,
  ensurePdfExtension,
  makeUniqueFileId,
  PdfSourceBar,
  readLocalFileBytes,
  triggerBlobDownload,
} from './pdfShared';
import type { ReactElement } from 'react';
import type { CollectionRecord } from '@/types/collection';
import type { CompressLevel } from '@/utils/pdfEngine';
import type { LoadedPdfFile } from './pdfShared';

export interface CompressPdfToolProps {
  records: CollectionRecord[];
  allowCatalogPicker?: boolean;
  onStatus: (msg: { tone: 'success' | 'error'; text: string } | null) => void;
}

/**
 * Compresses PDF files offline using Minimum, Standard, or Max presets
 * with optional grayscale conversion and exact before/after size metrics.
 */
export function CompressPdfTool({
  records,
  allowCatalogPicker = true,
  onStatus,
}: CompressPdfToolProps): ReactElement {
  const [pdfFile, setPdfFile] = useState<LoadedPdfFile | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [level, setLevel] = useState<CompressLevel>('standard');
  const [grayscale, setGrayscale] = useState(false);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [result, setResult] = useState<{
    bytes: Uint8Array;
    fileName: string;
    originalBytes: number;
    compressedBytes: number;
  } | null>(null);

  const loadFile = async (loaded: LoadedPdfFile): Promise<void> => {
    try {
      const count = await getPdfPageCount(loaded.bytes);
      setPdfFile(loaded);
      setPageCount(count);
      setResult(null);
      onStatus(null);
    } catch (error) {
      onStatus({
        tone: 'error',
        text:
          error instanceof Error
            ? `Berkas PDF tidak dapat dibaca: ${error.message}`
            : 'Berkas PDF tidak dapat dibaca.',
      });
    }
  };

  const handleLocalSelect = async (list: FileList): Promise<void> => {
    try {
      const file = list[0];
      const bytes = await readLocalFileBytes(file);
      await loadFile({
        id: makeUniqueFileId('cmp'),
        name: file.name,
        bytes,
        sizeBytes: bytes.byteLength,
        source: 'local',
      });
    } catch (error) {
      onStatus({
        tone: 'error',
        text: error instanceof Error ? error.message : 'Gagal membaca berkas PDF.',
      });
    }
  };

  const handleCompress = async (): Promise<void> => {
    if (!pdfFile) {
      return;
    }
    setIsProcessing(true);
    setResult(null);
    setProgress({ current: 0, total: pageCount });
    onStatus(null);
    try {
      const out = await compressPdf(pdfFile.bytes, level, grayscale, (curr, total) => {
        setProgress({ current: curr, total });
      });
      const outName = ensurePdfExtension(pdfFile.name, `kompres_${level}`);
      setResult({
        bytes: out.bytes,
        fileName: outName,
        originalBytes: pdfFile.sizeBytes,
        compressedBytes: out.bytes.byteLength,
      });
      triggerBlobDownload(out.bytes, outName);

      const savedPct =
        pdfFile.sizeBytes > 0
          ? Math.round(((pdfFile.sizeBytes - out.bytes.byteLength) / pdfFile.sizeBytes) * 100)
          : 0;
      onStatus({
        tone: 'success',
        text:
          savedPct >= 0
            ? `Kompresi selesai! Ukuran turun ${savedPct}% (${formatBytes(pdfFile.sizeBytes)} → ${formatBytes(out.bytes.byteLength)}).`
            : `Kompresi selesai (${formatBytes(pdfFile.sizeBytes)} → ${formatBytes(out.bytes.byteLength)}). File asli sudah sangat ringkas.`,
      });
    } catch (error) {
      onStatus({
        tone: 'error',
        text: error instanceof Error ? error.message : 'Gagal mengompres PDF.',
      });
    } finally {
      setIsProcessing(false);
      setProgress(null);
    }
  };

  const savedPercent =
    result && result.originalBytes > 0
      ? Math.round(((result.originalBytes - result.compressedBytes) / result.originalBytes) * 100)
      : 0;

  return (
    <Card className="border-[#AEBFD2] bg-white p-5">
      <div className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-[#0F172A]">
              Compress PDF (Minimum / Standard / Max)
            </h3>
            <p className="mt-0.5 text-xs text-[#475569]">
              Perkecil ukuran berkas PDF secara offline agar ruang penyimpanan lokal PKIG lebih
              hemat.
            </p>
          </div>
          <PdfSourceBar
            showCatalogButton={allowCatalogPicker}
            onSelectLocal={(list) => void handleLocalSelect(list)}
            onOpenCatalog={() => setIsPickerOpen(true)}
          />
        </div>

        {pdfFile ? (
          <div className="flex items-center gap-3 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] px-4 py-3 text-xs">
            <FileText className="h-5 w-5 shrink-0 text-[#0B4F9E]" />
            <div className="min-w-0 flex-1">
              <div className="truncate font-bold text-[#0F172A]">{pdfFile.name}</div>
              <div className="text-[#334155]">
                {pageCount} halaman • Ukuran awal: <strong>{formatBytes(pdfFile.sizeBytes)}</strong>
              </div>
            </div>
          </div>
        ) : null}

        {/* Level Cards */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {(['minimum', 'standard', 'max'] as CompressLevel[]).map((id) => {
            const preset = COMPRESS_PRESETS[id];
            const isSelected = level === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setLevel(id)}
                className={cn(
                  'cursor-pointer rounded-xl border p-4 text-left transition-all',
                  isSelected
                    ? 'border-[#0B4F9E] bg-[#EFF6FF] ring-1 ring-[#0B4F9E]'
                    : 'border-[#CBD5E1] bg-[#F8FAFC] hover:bg-[#F1F5F9]'
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-[#0F172A]">{preset.label}</span>
                  {isSelected ? <CheckCircle2 className="h-4 w-4 text-[#0B4F9E]" /> : null}
                </div>
                <p className="mt-1.5 text-xs text-[#475569]">{preset.description}</p>
                <div className="mt-2 font-mono text-[10px] text-[#64748B]">
                  Skala {Math.round(preset.scale * 72)} DPI • JPEG {Math.round(preset.jpegQuality * 100)}%
                </div>
              </button>
            );
          })}
        </div>

        <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-xs">
          <input
            type="checkbox"
            checked={grayscale}
            onChange={(e) => setGrayscale(e.target.checked)}
            className="h-4 w-4 accent-[#0B4F9E]"
          />
          <span className="font-medium text-[#1E293B]">
            Ubah ke Grayscale (Hitam Putih) untuk penghematan ukuran tambahan
          </span>
        </label>

        {progress ? (
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs text-[#334155]">
              <span>Memproses halaman {progress.current} dari {progress.total}...</span>
              <span className="font-mono font-bold">
                {Math.round((progress.current / Math.max(1, progress.total)) * 100)}%
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-[#E2E8F0]">
              <div
                className="h-full bg-[#0B4F9E] transition-all"
                style={{ width: `${Math.round((progress.current / Math.max(1, progress.total)) * 100)}%` }}
              />
            </div>
          </div>
        ) : null}

        {result ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#BBF7D0] bg-[#ECFDF5] px-4 py-3 text-xs">
            <div className="space-y-0.5 text-[#14532D]">
              <div className="font-bold">Hasil Kompresi Siap Diunduh</div>
              <div>
                Awal: <strong>{formatBytes(result.originalBytes)}</strong> → Hasil:{' '}
                <strong>{formatBytes(result.compressedBytes)}</strong>{' '}
                {savedPercent > 0 ? (
                  <span className="ml-1 rounded bg-[#15803D] px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                    Hemat {savedPercent}%
                  </span>
                ) : null}
              </div>
            </div>
            <Button
              variant="outline"
              onClick={() => triggerBlobDownload(result.bytes, result.fileName)}
              icon={<FileDown className="h-3.5 w-3.5" />}
              className="h-8 text-xs"
            >
              Unduh Ulang
            </Button>
          </div>
        ) : null}

        <div className="flex justify-end">
          <Button
            variant="primary"
            disabled={!pdfFile || isProcessing}
            onClick={() => void handleCompress()}
            icon={<FileDown className="h-4 w-4" />}
          >
            {isProcessing ? 'Mengompres PDF...' : 'Kompres & Unduh PDF'}
          </Button>
        </div>
      </div>

      <CatalogPdfPickerModal
        isOpen={isPickerOpen}
        records={records}
        onClose={() => setIsPickerOpen(false)}
        onPick={(picked) => {
          if (picked[0]) {
            void loadFile(picked[0]);
          }
        }}
      />
    </Card>
  );
}

export interface SplitPdfToolProps {
  records: CollectionRecord[];
  allowCatalogPicker?: boolean;
  onStatus: (msg: { tone: 'success' | 'error'; text: string } | null) => void;
}

/**
 * Splits a PDF by custom page ranges (e.g. "1-3, 5, 8-10") or fixed-size chunks.
 */
export function SplitPdfTool({
  records,
  allowCatalogPicker = true,
  onStatus,
}: SplitPdfToolProps): ReactElement {
  const [pdfFile, setPdfFile] = useState<LoadedPdfFile | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [splitMode, setSplitMode] = useState<'range' | 'chunk'>('range');
  const [rangeInput, setRangeInput] = useState('1-2');
  const [chunkSize, setChunkSize] = useState(5);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const loadFile = async (loaded: LoadedPdfFile): Promise<void> => {
    try {
      const count = await getPdfPageCount(loaded.bytes);
      setPdfFile(loaded);
      setPageCount(count);
      setRangeInput(count > 1 ? `1-${Math.min(3, count)}` : '1');
      onStatus(null);
    } catch (error) {
      onStatus({
        tone: 'error',
        text:
          error instanceof Error
            ? `Berkas PDF tidak dapat dibaca: ${error.message}`
            : 'Berkas PDF tidak dapat dibaca.',
      });
    }
  };

  const handleLocalSelect = async (list: FileList): Promise<void> => {
    try {
      const file = list[0];
      const bytes = await readLocalFileBytes(file);
      await loadFile({
        id: makeUniqueFileId('spl'),
        name: file.name,
        bytes,
        sizeBytes: bytes.byteLength,
        source: 'local',
      });
    } catch (error) {
      onStatus({
        tone: 'error',
        text: error instanceof Error ? error.message : 'Gagal membaca berkas PDF.',
      });
    }
  };

  const handleSplit = async (): Promise<void> => {
    if (!pdfFile) {
      return;
    }
    setIsProcessing(true);
    onStatus(null);
    try {
      if (splitMode === 'range') {
        const parsed = parsePageRange(rangeInput, pageCount);
        if (parsed.error) {
          throw new Error(parsed.error);
        }
        const outBytes = await extractPdfPages(pdfFile.bytes, parsed.pages);
        const outName = ensurePdfExtension(pdfFile.name, `hal_${parsed.pages[0]}-${parsed.pages[parsed.pages.length - 1]}`);
        triggerBlobDownload(outBytes, outName);
        onStatus({
          tone: 'success',
          text: `Berhasil mengekstrak ${parsed.pages.length} halaman ke "${outName}".`,
        });
      } else {
        const chunks = buildPageChunks(pageCount, chunkSize);
        for (let i = 0; i < chunks.length; i += 1) {
          const outBytes = await extractPdfPages(pdfFile.bytes, chunks[i]);
          const outName = ensurePdfExtension(pdfFile.name, `bagian_${i + 1}`);
          triggerBlobDownload(outBytes, outName);
          if (i < chunks.length - 1) {
            await new Promise((resolve) => window.setTimeout(resolve, 180));
          }
        }
        onStatus({
          tone: 'success',
          text: `PDF berhasil dipisah menjadi ${chunks.length} berkas (masing-masing maksimal ${chunkSize} halaman).`,
        });
      }
    } catch (error) {
      onStatus({
        tone: 'error',
        text: error instanceof Error ? error.message : 'Gagal memisahkan halaman PDF.',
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
            <h3 className="text-base font-bold text-[#0F172A]">Split / Pisah Halaman PDF</h3>
            <p className="mt-0.5 text-xs text-[#475569]">
              Ambil halaman tertentu (contoh: <code>1-3, 5, 8-10</code>) atau pecah dokumen setiap N
              halaman.
            </p>
          </div>
          <PdfSourceBar
            showCatalogButton={allowCatalogPicker}
            onSelectLocal={(list) => void handleLocalSelect(list)}
            onOpenCatalog={() => setIsPickerOpen(true)}
          />
        </div>

        {pdfFile ? (
          <div className="flex items-center gap-3 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] px-4 py-3 text-xs">
            <FileText className="h-5 w-5 shrink-0 text-[#0B4F9E]" />
            <div className="min-w-0 flex-1">
              <div className="truncate font-bold text-[#0F172A]">{pdfFile.name}</div>
              <div className="text-[#334155]">
                Total <strong>{pageCount} halaman</strong> • {formatBytes(pdfFile.sizeBytes)}
              </div>
            </div>
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setSplitMode('range')}
            className={cn(
              'cursor-pointer rounded-xl border p-4 text-left text-xs transition-all',
              splitMode === 'range'
                ? 'border-[#0B4F9E] bg-[#EFF6FF] ring-1 ring-[#0B4F9E]'
                : 'border-[#CBD5E1] bg-[#F8FAFC]'
            )}
          >
            <div className="text-sm font-bold text-[#0F172A]">Ekstrak Rentang Halaman</div>
            <p className="mt-1 text-[#475569]">Gabungkan halaman pilihan ke 1 file PDF baru.</p>
          </button>

          <button
            type="button"
            onClick={() => setSplitMode('chunk')}
            className={cn(
              'cursor-pointer rounded-xl border p-4 text-left text-xs transition-all',
              splitMode === 'chunk'
                ? 'border-[#0B4F9E] bg-[#EFF6FF] ring-1 ring-[#0B4F9E]'
                : 'border-[#CBD5E1] bg-[#F8FAFC]'
            )}
          >
            <div className="text-sm font-bold text-[#0F172A]">Pecah Per Jumlah Halaman</div>
            <p className="mt-1 text-[#475569]">Bagi dokumen menjadi beberapa file PDF berukuran sama.</p>
          </button>
        </div>

        <div className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-4 text-xs">
          {splitMode === 'range' ? (
            <label className="block space-y-1.5">
              <span className="font-semibold text-[#334155]">
                Rentang Halaman (contoh: 1-5, 8, 10-12)
              </span>
              <input
                type="text"
                value={rangeInput}
                onChange={(e) => setRangeInput(e.target.value)}
                placeholder="1-3, 5, 8"
                className={cn(INPUT_CLASS_NAME, 'w-full max-w-md font-mono')}
              />
            </label>
          ) : (
            <label className="block space-y-1.5">
              <span className="font-semibold text-[#334155]">Jumlah Halaman per File</span>
              <input
                type="number"
                min={1}
                max={Math.max(1, pageCount || 50)}
                value={chunkSize}
                onChange={(e) => setChunkSize(Math.max(1, Number(e.target.value) || 1))}
                className={cn(INPUT_CLASS_NAME, 'w-32 font-mono')}
              />
              {pageCount > 0 ? (
                <p className="text-[11px] text-[#64748B]">
                  Akan menghasilkan <strong>{Math.ceil(pageCount / Math.max(1, chunkSize))} file PDF</strong>.
                </p>
              ) : null}
            </label>
          )}
        </div>

        <div className="flex justify-end">
          <Button
            variant="primary"
            disabled={!pdfFile || isProcessing}
            onClick={() => void handleSplit()}
            icon={<Scissors className="h-4 w-4" />}
          >
            {isProcessing ? 'Memisahkan...' : 'Pisahkan & Unduh PDF'}
          </Button>
        </div>
      </div>

      <CatalogPdfPickerModal
        isOpen={isPickerOpen}
        records={records}
        onClose={() => setIsPickerOpen(false)}
        onPick={(picked) => {
          if (picked[0]) {
            void loadFile(picked[0]);
          }
        }}
      />
    </Card>
  );
}
