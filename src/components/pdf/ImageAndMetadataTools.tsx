import { useState } from 'react';
import { Download, FileDown, FileText, Image as ImageIcon, Tags } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { INPUT_CLASS_NAME } from '@/components/ui/FormField';
import { cn } from '@/utils/cn';
import { formatBytes } from '@/utils/formatters';
import {
  convertPdfPagesToImages,
  getPdfPageCount,
  readPdfMetadata,
  writePdfMetadata,
} from '@/utils/pdfEngine';
import { parsePageRange } from '@/utils/pdfRanges';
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
import type { ExportedImagePage, PdfMetadataValues } from '@/utils/pdfEngine';
import type { LoadedPdfFile } from './pdfShared';

export interface PdfToImageToolProps {
  records: CollectionRecord[];
  allowCatalogPicker?: boolean;
  onStatus: (msg: { tone: 'success' | 'error'; text: string } | null) => void;
}

/**
 * Exports selected PDF pages into PNG or JPG images offline with live gallery preview.
 */
export function PdfToImageTool({
  records,
  allowCatalogPicker = true,
  onStatus,
}: PdfToImageToolProps): ReactElement {
  const [pdfFile, setPdfFile] = useState<LoadedPdfFile | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [rangeInput, setRangeInput] = useState('1');
  const [format, setFormat] = useState<'png' | 'jpeg'>('png');
  const [scale, setScale] = useState(2);
  const [images, setImages] = useState<ExportedImagePage[]>([]);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const loadFile = async (loaded: LoadedPdfFile): Promise<void> => {
    try {
      const count = await getPdfPageCount(loaded.bytes);
      setPdfFile(loaded);
      setPageCount(count);
      setRangeInput(count > 1 ? `1-${Math.min(3, count)}` : '1');
      setImages([]);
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
        id: makeUniqueFileId('img'),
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

  const handleExport = async (): Promise<void> => {
    if (!pdfFile) {
      return;
    }
    const parsed = parsePageRange(rangeInput, pageCount);
    if (parsed.error) {
      onStatus({ tone: 'error', text: parsed.error });
      return;
    }
    setIsProcessing(true);
    setImages([]);
    onStatus(null);
    try {
      const rendered = await convertPdfPagesToImages(
        pdfFile.bytes,
        parsed.pages,
        format,
        scale,
        pdfFile.name
      );
      setImages(rendered);
      onStatus({
        tone: 'success',
        text: `Berhasil merender ${rendered.length} halaman PDF menjadi gambar ${format.toUpperCase()}.`,
      });
    } catch (error) {
      onStatus({
        tone: 'error',
        text: error instanceof Error ? error.message : 'Gagal mengubah PDF menjadi gambar.',
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownloadAll = async (): Promise<void> => {
    for (let i = 0; i < images.length; i += 1) {
      const img = images[i];
      triggerBlobDownload(img.blob, img.fileName, img.blob.type);
      if (i < images.length - 1) {
        await new Promise((resolve) => window.setTimeout(resolve, 180));
      }
    }
  };

  return (
    <Card className="border-[#AEBFD2] bg-white p-5">
      <div className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-[#0F172A]">PDF ke Gambar (PNG / JPG)</h3>
            <p className="mt-0.5 text-xs text-[#475569]">
              Ekspor halaman sampul, grafik, atau lembar peta dari PDF menjadi file gambar
              beresolusi tinggi.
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

        <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-4 text-xs sm:grid-cols-3">
          <label className="space-y-1">
            <span className="font-semibold text-[#334155]">Halaman (kosongkan = semua)</span>
            <input
              type="text"
              value={rangeInput}
              onChange={(e) => setRangeInput(e.target.value)}
              placeholder="cth: 1-3, 5"
              className={cn(INPUT_CLASS_NAME, 'h-8 w-full font-mono text-xs')}
            />
          </label>

          <label className="space-y-1">
            <span className="font-semibold text-[#334155]">Format Gambar</span>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value as 'png' | 'jpeg')}
              className={cn(INPUT_CLASS_NAME, 'h-8 w-full text-xs')}
            >
              <option value="png">PNG (Tajam &amp; Teks Jernih)</option>
              <option value="jpeg">JPG (Ukuran Lebih Kecil)</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="font-semibold text-[#334155]">Resolusi Render</span>
            <select
              value={scale}
              onChange={(e) => setScale(Number(e.target.value))}
              className={cn(INPUT_CLASS_NAME, 'h-8 w-full text-xs')}
            >
              <option value={1.5}>Standar (~108 DPI)</option>
              <option value={2}>Tinggi (~144 DPI)</option>
              <option value={3}>Sangat Tajam (~216 DPI)</option>
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          {images.length > 0 ? (
            <Button
              variant="outline"
              onClick={() => void handleDownloadAll()}
              icon={<Download className="h-4 w-4" />}
            >
              Unduh Semua ({images.length})
            </Button>
          ) : null}
          <Button
            variant="primary"
            disabled={!pdfFile || isProcessing}
            onClick={() => void handleExport()}
            icon={<ImageIcon className="h-4 w-4" />}
          >
            {isProcessing ? 'Merender Gambar...' : 'Konversi ke Gambar'}
          </Button>
        </div>

        {images.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {images.map((img) => (
              <div
                key={img.pageNumber}
                className="flex flex-col overflow-hidden rounded-xl border border-[#CBD5E1] bg-white p-2"
              >
                <div className="flex h-36 items-center justify-center overflow-hidden rounded-lg bg-[#F1F5F9]">
                  <img
                    src={img.dataUrl}
                    alt={img.fileName}
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
                <div className="mt-2 truncate text-[11px] font-semibold text-[#0F172A]">
                  {img.fileName}
                </div>
                <button
                  type="button"
                  onClick={() => triggerBlobDownload(img.blob, img.fileName, img.blob.type)}
                  className="mt-1.5 inline-flex cursor-pointer items-center justify-center gap-1 rounded border border-[#CBD5E1] bg-[#F8FAFC] py-1 text-[11px] font-semibold text-[#0B4F9E] hover:bg-[#EFF6FF]"
                >
                  <Download className="h-3 w-3" /> Unduh
                </button>
              </div>
            ))}
          </div>
        ) : null}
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

export interface PdfMetadataToolProps {
  records: CollectionRecord[];
  allowCatalogPicker?: boolean;
  onStatus: (msg: { tone: 'success' | 'error'; text: string } | null) => void;
}

/**
 * Views and edits internal PDF metadata properties (Title, Author, Subject, Keywords)
 * with optional one-click auto-fill from a linked RepoBIG catalog record.
 */
export function PdfMetadataTool({
  records,
  allowCatalogPicker = true,
  onStatus,
}: PdfMetadataToolProps): ReactElement {
  const [pdfFile, setPdfFile] = useState<LoadedPdfFile | null>(null);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [meta, setMeta] = useState<PdfMetadataValues>({
    title: '',
    author: '',
    subject: '',
    keywords: '',
    creator: 'RepoBIG | PKIG BIG',
    producer: 'RepoBIG PDF Studio',
  });

  const loadFile = async (loaded: LoadedPdfFile): Promise<void> => {
    try {
      const existing = await readPdfMetadata(loaded.bytes);
      setPdfFile(loaded);
      setMeta({
        title: existing.title || loaded.record?.title || '',
        author: existing.author || loaded.record?.author_or_creator || '',
        subject: existing.subject || loaded.record?.subject_or_region || '',
        keywords: existing.keywords,
        creator: existing.creator || 'RepoBIG | PKIG BIG',
        producer: existing.producer || 'RepoBIG PDF Studio',
      });
      onStatus(null);
    } catch (error) {
      onStatus({
        tone: 'error',
        text:
          error instanceof Error
            ? `Metadata PDF tidak dapat dibaca: ${error.message}`
            : 'Metadata PDF tidak dapat dibaca.',
      });
    }
  };

  const handleLocalSelect = async (list: FileList): Promise<void> => {
    try {
      const file = list[0];
      const bytes = await readLocalFileBytes(file);
      await loadFile({
        id: makeUniqueFileId('meta'),
        name: file.name,
        bytes,
        sizeBytes: bytes.byteLength,
        source: 'local',
      });
    } catch (error) {
      onStatus({
        tone: 'error',
        text: error instanceof Error ? error.message : 'Gagal membaca metadata PDF.',
      });
    }
  };

  const handleFillFromRecord = (): void => {
    if (!pdfFile?.record) {
      return;
    }
    const rec = pdfFile.record;
    setMeta({
      title: rec.title,
      author: rec.author_or_creator || 'Badan Informasi Geospasial',
      subject: rec.subject_or_region || '',
      keywords: [rec.ddc_code, rec.call_number, rec.collection_type]
        .filter(Boolean)
        .join(', '),
      creator: rec.publisher || 'Perpustakaan PKIG BIG',
      producer: 'RepoBIG PDF Studio',
    });
  };

  const handleSave = async (): Promise<void> => {
    if (!pdfFile) {
      return;
    }
    setIsProcessing(true);
    onStatus(null);
    try {
      const outBytes = await writePdfMetadata(pdfFile.bytes, meta);
      const outName = ensurePdfExtension(pdfFile.name, 'metadata');
      triggerBlobDownload(outBytes, outName);
      onStatus({
        tone: 'success',
        text: `Metadata PDF berhasil diperbarui dan disimpan ke "${outName}".`,
      });
    } catch (error) {
      onStatus({
        tone: 'error',
        text: error instanceof Error ? error.message : 'Gagal menyimpan metadata PDF.',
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
            <h3 className="text-base font-bold text-[#0F172A]">Edit Metadata PDF (Properties)</h3>
            <p className="mt-0.5 text-xs text-[#475569]">
              Rapikan informasi internal dokumen (Judul, Pengarang, Subjek, Kata Kunci) sesuai
              standar katalog RepoBIG.
            </p>
          </div>
          <PdfSourceBar
            showCatalogButton={allowCatalogPicker}
            onSelectLocal={(list) => void handleLocalSelect(list)}
            onOpenCatalog={() => setIsPickerOpen(true)}
          />
        </div>

        {pdfFile ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] px-4 py-3 text-xs">
            <div className="flex items-center gap-2.5">
              <FileText className="h-5 w-5 shrink-0 text-[#0B4F9E]" />
              <div>
                <div className="font-bold text-[#0F172A]">{pdfFile.name}</div>
                <div className="text-[#334155]">{formatBytes(pdfFile.sizeBytes)}</div>
              </div>
            </div>
            {pdfFile.record ? (
              <Button
                variant="outline"
                onClick={handleFillFromRecord}
                icon={<Tags className="h-3.5 w-3.5" />}
                className="h-8 text-xs"
              >
                Isi Otomatis dari Katalog RepoBIG
              </Button>
            ) : null}
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-3.5 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-4 text-xs sm:grid-cols-2">
          <label className="space-y-1 sm:col-span-2">
            <span className="font-semibold text-[#334155]">Judul Dokumen (Title)</span>
            <input
              type="text"
              value={meta.title}
              onChange={(e) => setMeta({ ...meta, title: e.target.value })}
              placeholder="Judul lengkap dokumen atau peta"
              className={cn(INPUT_CLASS_NAME, 'w-full')}
            />
          </label>

          <label className="space-y-1">
            <span className="font-semibold text-[#334155]">Pengarang (Author)</span>
            <input
              type="text"
              value={meta.author}
              onChange={(e) => setMeta({ ...meta, author: e.target.value })}
              placeholder="Nama penulis / unit kerja"
              className={cn(INPUT_CLASS_NAME, 'w-full')}
            />
          </label>

          <label className="space-y-1">
            <span className="font-semibold text-[#334155]">Subjek / Wilayah (Subject)</span>
            <input
              type="text"
              value={meta.subject}
              onChange={(e) => setMeta({ ...meta, subject: e.target.value })}
              placeholder="cth: Kartografi, Jawa Barat"
              className={cn(INPUT_CLASS_NAME, 'w-full')}
            />
          </label>

          <label className="space-y-1 sm:col-span-2">
            <span className="font-semibold text-[#334155]">Kata Kunci (pisahkan dengan koma)</span>
            <input
              type="text"
              value={meta.keywords}
              onChange={(e) => setMeta({ ...meta, keywords: e.target.value })}
              placeholder="cth: 912.598, Peta RBI, BIG"
              className={cn(INPUT_CLASS_NAME, 'w-full')}
            />
          </label>

          <label className="space-y-1">
            <span className="font-semibold text-[#334155]">Pembuat (Creator)</span>
            <input
              type="text"
              value={meta.creator}
              onChange={(e) => setMeta({ ...meta, creator: e.target.value })}
              className={cn(INPUT_CLASS_NAME, 'w-full')}
            />
          </label>

          <label className="space-y-1">
            <span className="font-semibold text-[#334155]">Aplikasi Produsen (Producer)</span>
            <input
              type="text"
              value={meta.producer}
              onChange={(e) => setMeta({ ...meta, producer: e.target.value })}
              className={cn(INPUT_CLASS_NAME, 'w-full')}
            />
          </label>
        </div>

        <div className="flex justify-end">
          <Button
            variant="primary"
            disabled={!pdfFile || isProcessing}
            onClick={() => void handleSave()}
            icon={<FileDown className="h-4 w-4" />}
          >
            {isProcessing ? 'Menyimpan...' : 'Simpan Metadata & Unduh PDF'}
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
