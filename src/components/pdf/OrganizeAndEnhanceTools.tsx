import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  FileDown,
  FileText,
  RotateCcw,
  RotateCw,
  Stamp,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { INPUT_CLASS_NAME } from '@/components/ui/FormField';
import { cn } from '@/utils/cn';
import { formatBytes } from '@/utils/formatters';
import {
  applyWatermarkAndPageNumbers,
  getPdfPageCount,
  organizeAndRotatePdf,
  renderPdfThumbnailRange,
} from '@/utils/pdfEngine';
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
import type { WatermarkOptions } from '@/utils/pdfEngine';
import type { LoadedPdfFile } from './pdfShared';

export interface OrganizeRotateToolProps {
  records: CollectionRecord[];
  allowCatalogPicker?: boolean;
  onStatus: (msg: { tone: 'success' | 'error'; text: string } | null) => void;
}

const THUMBS_PER_PAGE = 24;

interface PageItem {
  pageNumber: number;
  originalIndex: number;
  rotationDelta: number;
  removed: boolean;
}

/**
 * Interactive paginated page thumbnail organizer allowing librarians to reorder, rotate
 * (90°/180°), and remove blank or upside-down scanned pages offline even on 200+ page PDFs.
 */
export function OrganizeRotateTool({
  records,
  allowCatalogPicker = true,
  onStatus,
}: OrganizeRotateToolProps): ReactElement {
  const [pdfFile, setPdfFile] = useState<LoadedPdfFile | null>(null);
  const [pages, setPages] = useState<PageItem[]>([]);
  const [thumbCache, setThumbCache] = useState<Record<number, string>>({});
  const [batchPage, setBatchPage] = useState(0);
  const [isLoadingThumbs, setIsLoadingThumbs] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isPickerOpen, setIsPickerOpen] = useState(false);

  const totalBatches = Math.max(1, Math.ceil(pages.length / THUMBS_PER_PAGE));
  const safeBatch = Math.min(batchPage, totalBatches - 1);
  const visibleSliceStart = safeBatch * THUMBS_PER_PAGE;
  const visiblePages = useMemo(
    () => pages.slice(visibleSliceStart, visibleSliceStart + THUMBS_PER_PAGE),
    [pages, visibleSliceStart]
  );

  // Lazily render & cache thumbnails strictly for the currently visible batch of 24 pages.
  useEffect(() => {
    if (!pdfFile || visiblePages.length === 0) {
      return;
    }
    const missingPageNumbers = visiblePages
      .map((item) => item.pageNumber)
      .filter((pageNum) => !thumbCache[pageNum]);

    if (missingPageNumbers.length === 0) {
      return;
    }

    let cancelled = false;
    setIsLoadingThumbs(true);
    void renderPdfThumbnailRange(pdfFile.bytes, missingPageNumbers, 160)
      .then((rendered) => {
        if (cancelled) {
          return;
        }
        setThumbCache((prev) => {
          const next = { ...prev };
          for (const thumb of rendered) {
            next[thumb.pageNumber] = thumb.dataUrl;
          }
          return next;
        });
      })
      .catch((error) => {
        if (!cancelled) {
          onStatus({
            tone: 'error',
            text:
              error instanceof Error ? error.message : 'Gagal memuat thumbnail halaman PDF.',
          });
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoadingThumbs(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [onStatus, pdfFile, thumbCache, visiblePages]);

  const loadFile = async (loaded: LoadedPdfFile): Promise<void> => {
    setPdfFile(loaded);
    setPages([]);
    setThumbCache({});
    setBatchPage(0);
    setIsLoadingThumbs(true);
    onStatus(null);
    try {
      const count = await getPdfPageCount(loaded.bytes);
      setPages(
        Array.from({ length: count }, (_, idx) => ({
          pageNumber: idx + 1,
          originalIndex: idx,
          rotationDelta: 0,
          removed: false,
        }))
      );
    } catch (error) {
      setPdfFile(null);
      onStatus({
        tone: 'error',
        text: error instanceof Error ? error.message : 'Gagal membaca berkas PDF.',
      });
    } finally {
      setIsLoadingThumbs(false);
    }
  };

  const handleLocalSelect = async (list: FileList): Promise<void> => {
    try {
      const file = list[0];
      const bytes = await readLocalFileBytes(file);
      await loadFile({
        id: makeUniqueFileId('org'),
        name: file.name,
        bytes,
        sizeBytes: bytes.byteLength,
        source: 'local',
      });
    } catch (error) {
      onStatus({
        tone: 'error',
        text: error instanceof Error ? error.message : 'Gagal membaca file PDF.',
      });
    }
  };

  const rotatePage = (idx: number, delta: number): void => {
    setPages((prev) =>
      prev.map((item, i) =>
        i === idx
          ? { ...item, rotationDelta: (item.rotationDelta + delta + 360) % 360 }
          : item
      )
    );
  };

  const rotateAll = (delta: number): void => {
    setPages((prev) =>
      prev.map((item) => ({
        ...item,
        rotationDelta: (item.rotationDelta + delta + 360) % 360,
      }))
    );
  };

  const movePage = (idx: number, delta: -1 | 1): void => {
    const nextIdx = idx + delta;
    if (nextIdx < 0 || nextIdx >= pages.length) {
      return;
    }
    setPages((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(nextIdx, 0, moved);
      return copy;
    });
  };

  const toggleRemove = (idx: number): void => {
    setPages((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, removed: !item.removed } : item))
    );
  };

  const handleSave = async (): Promise<void> => {
    if (!pdfFile) {
      return;
    }
    const kept = pages.filter((p) => !p.removed);
    if (kept.length === 0) {
      onStatus({ tone: 'error', text: 'Minimal sisakan 1 halaman sebelum menyimpan.' });
      return;
    }
    setIsProcessing(true);
    onStatus(null);
    try {
      const outBytes = await organizeAndRotatePdf(
        pdfFile.bytes,
        kept.map((p) => ({
          originalIndex: p.originalIndex,
          rotationDelta: p.rotationDelta,
        }))
      );
      const outName = ensurePdfExtension(pdfFile.name, 'teratur');
      triggerBlobDownload(outBytes, outName);
      onStatus({
        tone: 'success',
        text: `Berhasil menyimpan "${outName}" (${kept.length} halaman, ${formatBytes(outBytes.byteLength)}).`,
      });
    } catch (error) {
      onStatus({
        tone: 'error',
        text: error instanceof Error ? error.message : 'Gagal menyusun ulang halaman PDF.',
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const keptCount = pages.filter((p) => !p.removed).length;

  return (
    <Card className="border-[#AEBFD2] bg-white p-5">
      <div className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-[#0F172A]">Atur &amp; Putar Halaman PDF</h3>
            <p className="mt-0.5 text-xs text-[#475569]">
              Urutkan ulang halaman, putar 90°/180° (ideal untuk hasil scan peta miring), atau
              hapus halaman kosong.
            </p>
          </div>
          <PdfSourceBar
            showCatalogButton={allowCatalogPicker}
            onSelectLocal={(list) => void handleLocalSelect(list)}
            onOpenCatalog={() => setIsPickerOpen(true)}
          />
        </div>

        {pages.length > 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-4 py-2.5 text-xs">
            <span className="font-semibold text-[#0F172A]">
              {keptCount} dari {pages.length} halaman aktif
              {pages.length > THUMBS_PER_PAGE
                ? ` • Menampilkan ${visibleSliceStart + 1}–${Math.min(pages.length, visibleSliceStart + THUMBS_PER_PAGE)}`
                : ''}
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                variant="outline"
                onClick={() => rotateAll(-90)}
                icon={<RotateCcw className="h-3.5 w-3.5" />}
                className="h-7 px-2.5 text-[11px]"
              >
                Putar Semua Kiri
              </Button>
              <Button
                variant="outline"
                onClick={() => rotateAll(90)}
                icon={<RotateCw className="h-3.5 w-3.5" />}
                className="h-7 px-2.5 text-[11px]"
              >
                Putar Semua Kanan
              </Button>
            </div>
          </div>
        ) : null}

        {pages.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-10 text-center text-xs text-[#64748B]">
            {isLoadingThumbs
              ? 'Membaca daftar halaman PDF...'
              : 'Pilih file PDF untuk menampilkan thumbnail halaman (otomatis dipaginasi 24 halaman per tampilan untuk file besar).'}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {visiblePages.map((page, localIdx) => {
                const idx = visibleSliceStart + localIdx;
                const thumbUrl = thumbCache[page.pageNumber];
                return (
                  <div
                    key={`${page.originalIndex}-${idx}`}
                    className={cn(
                      'flex flex-col overflow-hidden rounded-xl border bg-white p-2 transition-all',
                      page.removed
                        ? 'border-[#FCA5A5] bg-[#FEF2F2] opacity-55'
                        : 'border-[#CBD5E1] shadow-2xs'
                    )}
                  >
                    <div className="flex h-36 items-center justify-center overflow-hidden rounded-lg bg-[#F1F5F9]">
                      {thumbUrl ? (
                        <img
                          src={thumbUrl}
                          alt={`Halaman ${page.pageNumber}`}
                          className="max-h-full max-w-full object-contain transition-transform duration-200"
                          style={{ transform: `rotate(${page.rotationDelta}deg)` }}
                        />
                      ) : (
                        <span className="text-[11px] font-medium text-[#64748B]">
                          {isLoadingThumbs ? 'Memuat...' : `Hal. ${page.pageNumber}`}
                        </span>
                      )}
                    </div>
                    <div className="mt-2 flex items-center justify-between text-[11px]">
                      <span className="font-mono font-bold text-[#0F172A]">
                        Hal. {page.pageNumber}
                      </span>
                      {page.rotationDelta !== 0 ? (
                        <span className="rounded bg-[#EFF6FF] px-1 font-mono text-[10px] text-[#0B4F9E]">
                          {page.rotationDelta}°
                        </span>
                      ) : null}
                    </div>
                    <div className="mt-1.5 grid grid-cols-4 gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => movePage(idx, -1)}
                        title="Geser kiri"
                        className="cursor-pointer rounded border border-[#E2E8F0] py-1 text-[#334155] hover:bg-[#F1F5F9] disabled:opacity-30"
                      >
                        <ArrowLeft className="mx-auto h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === pages.length - 1}
                        onClick={() => movePage(idx, 1)}
                        title="Geser kanan"
                        className="cursor-pointer rounded border border-[#E2E8F0] py-1 text-[#334155] hover:bg-[#F1F5F9] disabled:opacity-30"
                      >
                        <ArrowRight className="mx-auto h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => rotatePage(idx, 90)}
                        title="Putar 90° kanan"
                        className="cursor-pointer rounded border border-[#E2E8F0] py-1 text-[#0B4F9E] hover:bg-[#EFF6FF]"
                      >
                        <RotateCw className="mx-auto h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleRemove(idx)}
                        title={page.removed ? 'Pulihkan halaman' : 'Hapus halaman'}
                        className={cn(
                          'cursor-pointer rounded border py-1',
                          page.removed
                            ? 'border-[#86EFAC] bg-[#ECFDF5] text-[#15803D]'
                            : 'border-[#E2E8F0] text-[#DC2626] hover:bg-[#FEF2F2]'
                        )}
                      >
                        <Trash2 className="mx-auto h-3 w-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {totalBatches > 1 ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-4 py-2 text-xs">
                <Button
                  variant="outline"
                  disabled={safeBatch === 0 || isLoadingThumbs}
                  onClick={() => setBatchPage((prev) => Math.max(0, prev - 1))}
                  icon={<ChevronLeft className="h-3.5 w-3.5" />}
                  className="h-8 px-3 text-xs"
                >
                  Sebelumnya
                </Button>
                <span className="font-semibold text-[#334155]">
                  Kelompok {safeBatch + 1} dari {totalBatches} ({THUMBS_PER_PAGE} halaman/tampilan)
                </span>
                <Button
                  variant="outline"
                  disabled={safeBatch >= totalBatches - 1 || isLoadingThumbs}
                  onClick={() => setBatchPage((prev) => Math.min(totalBatches - 1, prev + 1))}
                  icon={<ChevronRight className="h-3.5 w-3.5" />}
                  className="h-8 px-3 text-xs"
                >
                  Berikutnya
                </Button>
              </div>
            ) : null}
          </div>
        )}

        <div className="flex justify-end">
          <Button
            variant="primary"
            disabled={!pdfFile || keptCount === 0 || isProcessing}
            onClick={() => void handleSave()}
            icon={<FileDown className="h-4 w-4" />}
          >
            {isProcessing ? 'Menyimpan...' : `Simpan PDF (${keptCount} Halaman)`}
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

export interface WatermarkPageNumberToolProps {
  records: CollectionRecord[];
  allowCatalogPicker?: boolean;
  onStatus: (msg: { tone: 'success' | 'error'; text: string } | null) => void;
}

const WATERMARK_PRESETS = [
  'ARSIP PERPUSTAKAAN PKIG BIG',
  'DOKUMEN INTERNAL BIG',
  'SALINAN TIDAK UNTUK DIEDARKAN',
  'REFERENSI DIKLAT PKIG',
];

/**
 * Adds institutional watermarks and/or automatic page numbers to every PDF page offline.
 */
export function WatermarkPageNumberTool({
  records,
  allowCatalogPicker = true,
  onStatus,
}: WatermarkPageNumberToolProps): ReactElement {
  const [pdfFile, setPdfFile] = useState<LoadedPdfFile | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const [options, setOptions] = useState<WatermarkOptions>({
    enableWatermark: true,
    watermarkText: 'ARSIP PERPUSTAKAAN PKIG BIG',
    watermarkOpacity: 0.2,
    watermarkFontSize: 32,
    watermarkRotation: 40,
    watermarkColor: '#0B4F9E',
    watermarkPosition: 'diagonal',
    enablePageNumbers: true,
    pageNumberFormat: 'hal_of_total',
    pageNumberPosition: 'bottom-center',
    pageNumberStart: 1,
    pageNumberFontSize: 9,
  });

  const loadFile = async (loaded: LoadedPdfFile): Promise<void> => {
    const count = await getPdfPageCount(loaded.bytes);
    setPdfFile(loaded);
    setPageCount(count);
    onStatus(null);
  };

  const handleLocalSelect = async (list: FileList): Promise<void> => {
    try {
      const file = list[0];
      const bytes = await readLocalFileBytes(file);
      await loadFile({
        id: makeUniqueFileId('wm'),
        name: file.name,
        bytes,
        sizeBytes: bytes.byteLength,
        source: 'local',
      });
    } catch (error) {
      onStatus({
        tone: 'error',
        text: error instanceof Error ? error.message : 'Gagal membaca file PDF.',
      });
    }
  };

  const handleApply = async (): Promise<void> => {
    if (!pdfFile) {
      return;
    }
    if (!options.enableWatermark && !options.enablePageNumbers) {
      onStatus({
        tone: 'error',
        text: 'Aktifkan minimal Watermark atau Nomor Halaman.',
      });
      return;
    }
    setIsProcessing(true);
    onStatus(null);
    try {
      const outBytes = await applyWatermarkAndPageNumbers(pdfFile.bytes, options);
      const outName = ensurePdfExtension(pdfFile.name, 'watermark');
      triggerBlobDownload(outBytes, outName);
      onStatus({
        tone: 'success',
        text: `Berhasil menerapkan stempel/penomoran ke "${outName}" (${pageCount} halaman).`,
      });
    } catch (error) {
      onStatus({
        tone: 'error',
        text: error instanceof Error ? error.message : 'Gagal memproses watermark PDF.',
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
            <h3 className="text-base font-bold text-[#0F172A]">
              Watermark Institusional &amp; Nomor Halaman
            </h3>
            <p className="mt-0.5 text-xs text-[#475569]">
              Tambahkan teks watermark transparan dan nomor halaman otomatis pada seluruh halaman
              dokumen.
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
                {pageCount} halaman • {formatBytes(pdfFile.sizeBytes)}
              </div>
            </div>
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Watermark Card */}
          <div className="space-y-3 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-4 text-xs">
            <label className="flex cursor-pointer items-center gap-2 text-sm font-bold text-[#0F172A]">
              <input
                type="checkbox"
                checked={options.enableWatermark}
                onChange={(e) => setOptions({ ...options, enableWatermark: e.target.checked })}
                className="h-4 w-4 accent-[#0B4F9E]"
              />
              Aktifkan Watermark Teks
            </label>

            <label className="block space-y-1">
              <span className="font-semibold text-[#334155]">Teks Watermark</span>
              <input
                type="text"
                disabled={!options.enableWatermark}
                value={options.watermarkText}
                onChange={(e) => setOptions({ ...options, watermarkText: e.target.value })}
                className={cn(INPUT_CLASS_NAME, 'w-full')}
              />
            </label>

            <div className="flex flex-wrap gap-1.5">
              {WATERMARK_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  disabled={!options.enableWatermark}
                  onClick={() => setOptions({ ...options, watermarkText: preset })}
                  className="cursor-pointer rounded border border-[#CBD5E1] bg-white px-2 py-1 text-[10px] font-medium text-[#334155] hover:bg-[#EFF6FF] disabled:opacity-40"
                >
                  {preset}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="font-semibold text-[#334155]">Posisi</span>
                <select
                  disabled={!options.enableWatermark}
                  value={options.watermarkPosition}
                  onChange={(e) =>
                    setOptions({
                      ...options,
                      watermarkPosition: e.target.value as WatermarkOptions['watermarkPosition'],
                    })
                  }
                  className={cn(INPUT_CLASS_NAME, 'h-8 w-full text-xs')}
                >
                  <option value="diagonal">Diagonal (Miring)</option>
                  <option value="center">Tengah Datar</option>
                  <option value="top">Header Atas</option>
                  <option value="bottom">Footer Bawah</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="font-semibold text-[#334155]">Warna</span>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    disabled={!options.enableWatermark}
                    value={options.watermarkColor}
                    onChange={(e) => setOptions({ ...options, watermarkColor: e.target.value })}
                    className="h-8 w-10 cursor-pointer rounded border border-[#CBD5E1] bg-white p-0.5"
                  />
                  <span className="font-mono text-[11px] text-[#475569]">
                    {options.watermarkColor.toUpperCase()}
                  </span>
                </div>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="font-semibold text-[#334155]">
                  Transparansi ({Math.round(options.watermarkOpacity * 100)}%)
                </span>
                <input
                  type="range"
                  min={0.05}
                  max={0.8}
                  step={0.05}
                  disabled={!options.enableWatermark}
                  value={options.watermarkOpacity}
                  onChange={(e) =>
                    setOptions({ ...options, watermarkOpacity: Number(e.target.value) })
                  }
                  className="w-full accent-[#0B4F9E]"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-[#334155]">
                  Ukuran Font ({options.watermarkFontSize} pt)
                </span>
                <input
                  type="range"
                  min={14}
                  max={60}
                  step={2}
                  disabled={!options.enableWatermark}
                  value={options.watermarkFontSize}
                  onChange={(e) =>
                    setOptions({ ...options, watermarkFontSize: Number(e.target.value) })
                  }
                  className="w-full accent-[#0B4F9E]"
                />
              </label>
            </div>
          </div>

          {/* Page Numbers Card */}
          <div className="space-y-3 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-4 text-xs">
            <label className="flex cursor-pointer items-center gap-2 text-sm font-bold text-[#0F172A]">
              <input
                type="checkbox"
                checked={options.enablePageNumbers}
                onChange={(e) => setOptions({ ...options, enablePageNumbers: e.target.checked })}
                className="h-4 w-4 accent-[#0B4F9E]"
              />
              Aktifkan Nomor Halaman Otomatis
            </label>

            <label className="block space-y-1">
              <span className="font-semibold text-[#334155]">Format Penomoran</span>
              <select
                disabled={!options.enablePageNumbers}
                value={options.pageNumberFormat}
                onChange={(e) =>
                  setOptions({
                    ...options,
                    pageNumberFormat: e.target.value as WatermarkOptions['pageNumberFormat'],
                  })
                }
                className={cn(INPUT_CLASS_NAME, 'h-8 w-full text-xs')}
              >
                <option value="hal_of_total">Hal. 1 / N</option>
                <option value="of_total">1 / N</option>
                <option value="number">1, 2, 3...</option>
              </select>
            </label>

            <label className="block space-y-1">
              <span className="font-semibold text-[#334155]">Posisi Nomor</span>
              <select
                disabled={!options.enablePageNumbers}
                value={options.pageNumberPosition}
                onChange={(e) =>
                  setOptions({
                    ...options,
                    pageNumberPosition: e.target.value as WatermarkOptions['pageNumberPosition'],
                  })
                }
                className={cn(INPUT_CLASS_NAME, 'h-8 w-full text-xs')}
              >
                <option value="bottom-center">Bawah Tengah</option>
                <option value="bottom-right">Bawah Kanan</option>
                <option value="bottom-left">Bawah Kiri</option>
                <option value="top-right">Atas Kanan</option>
              </select>
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="font-semibold text-[#334155]">Mulai dari Angka</span>
                <input
                  type="number"
                  min={1}
                  disabled={!options.enablePageNumbers}
                  value={options.pageNumberStart}
                  onChange={(e) =>
                    setOptions({
                      ...options,
                      pageNumberStart: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                  className={cn(INPUT_CLASS_NAME, 'h-8 w-full font-mono text-xs')}
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-[#334155]">Ukuran Font (pt)</span>
                <input
                  type="number"
                  min={7}
                  max={18}
                  disabled={!options.enablePageNumbers}
                  value={options.pageNumberFontSize}
                  onChange={(e) =>
                    setOptions({
                      ...options,
                      pageNumberFontSize: Math.max(7, Math.min(18, Number(e.target.value) || 9)),
                    })
                  }
                  className={cn(INPUT_CLASS_NAME, 'h-8 w-full font-mono text-xs')}
                />
              </label>
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <Button
            variant="primary"
            disabled={!pdfFile || isProcessing}
            onClick={() => void handleApply()}
            icon={<Stamp className="h-4 w-4" />}
          >
            {isProcessing ? 'Memproses...' : 'Terapkan & Unduh PDF'}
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
