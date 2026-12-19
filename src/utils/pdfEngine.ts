import { jsPDF } from 'jspdf';
import { degrees, PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import * as XLSX from 'xlsx';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorkerUrl;

export type CompressLevel = 'minimum' | 'standard' | 'max';

export interface CompressPreset {
  id: CompressLevel;
  label: string;
  description: string;
  /** Target rendering scale relative to 72 DPI PDF points (e.g. 1.5 ≈ 108 DPI). */
  scale: number;
  jpegQuality: number;
}

export const COMPRESS_PRESETS: Record<CompressLevel, CompressPreset> = {
  minimum: {
    id: 'minimum',
    label: 'Minimum (Kualitas Tinggi)',
    description: 'Detail peta & teks tetap tajam, pengurangan ukuran moderat.',
    scale: 1.65,
    jpegQuality: 0.82,
  },
  standard: {
    id: 'standard',
    label: 'Standard (Seimbang)',
    description: 'Pilihan terbaik untuk arsip digital & dokumen harian PKIG.',
    scale: 1.25,
    jpegQuality: 0.62,
  },
  max: {
    id: 'max',
    label: 'Max (Ukuran Terkecil)',
    description: 'Kompresi maksimal untuk menghemat ruang disk secara signifikan.',
    scale: 0.95,
    jpegQuality: 0.42,
  },
};

export interface PdfThumbnail {
  pageNumber: number;
  originalIndex: number;
  dataUrl: string;
  widthPt: number;
  heightPt: number;
}

export interface ConvertToPdfOptions {
  pageSize: 'a4' | 'letter' | 'fit';
  orientation: 'portrait' | 'landscape';
  marginMm: number;
}

export interface WatermarkOptions {
  enableWatermark: boolean;
  watermarkText: string;
  watermarkOpacity: number;
  watermarkFontSize: number;
  watermarkRotation: number;
  watermarkColor: string;
  watermarkPosition: 'center' | 'diagonal' | 'top' | 'bottom';
  enablePageNumbers: boolean;
  pageNumberFormat: 'number' | 'of_total' | 'hal_of_total';
  pageNumberPosition: 'bottom-center' | 'bottom-right' | 'bottom-left' | 'top-right';
  pageNumberStart: number;
  pageNumberFontSize: number;
}

export interface PdfMetadataValues {
  title: string;
  author: string;
  subject: string;
  keywords: string;
  creator: string;
  producer: string;
}

export interface ExportedImagePage {
  pageNumber: number;
  fileName: string;
  blob: Blob;
  dataUrl: string;
}

function hexToRgbUnit(hex: string): { r: number; g: number; b: number } {
  const cleaned = hex.replace('#', '').trim();
  if (cleaned.length !== 6) {
    return { r: 0.04, g: 0.31, b: 0.62 };
  }
  const r = parseInt(cleaned.slice(0, 2), 16) / 255;
  const g = parseInt(cleaned.slice(2, 4), 16) / 255;
  const b = parseInt(cleaned.slice(4, 6), 16) / 255;
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) {
    return { r: 0.04, g: 0.31, b: 0.62 };
  }
  return { r, g, b };
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] ?? '';
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Gagal memuat berkas gambar.'));
    img.src = src;
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error(`Gagal membaca berkas "${file.name}".`));
    reader.readAsDataURL(file);
  });
}

async function openPdfJsDocument(bytes: Uint8Array): Promise<pdfjsLib.PDFDocumentLoadingTask> {
  // Copy bytes to avoid pdf.js transferring/detaching caller's buffer
  const copy = new Uint8Array(bytes);
  return pdfjsLib.getDocument({
    data: copy,
    useSystemFonts: true,
  });
}

/**
 * Returns the number of pages in a PDF buffer.
 */
export async function getPdfPageCount(bytes: Uint8Array): Promise<number> {
  const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  return pdfDoc.getPageCount();
}

/**
 * Renders lightweight thumbnail previews for a specific list of 1-based PDF pages.
 */
export async function renderPdfThumbnailRange(
  bytes: Uint8Array,
  oneBasedPages: number[],
  thumbWidthPx = 190
): Promise<PdfThumbnail[]> {
  if (oneBasedPages.length === 0) {
    return [];
  }
  const loadingTask = await openPdfJsDocument(bytes);
  const doc = await loadingTask.promise;
  const thumbnails: PdfThumbnail[] = [];

  try {
    for (const pageNum of oneBasedPages) {
      if (pageNum < 1 || pageNum > doc.numPages) {
        continue;
      }
      const page = await doc.getPage(pageNum);
      const baseViewport = page.getViewport({ scale: 1 });
      const scale = Math.max(0.15, thumbWidthPx / Math.max(1, baseViewport.width));
      const viewport = page.getViewport({ scale });

      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(viewport.width));
      canvas.height = Math.max(1, Math.round(viewport.height));
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        continue;
      }

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({ canvasContext: ctx, viewport, canvas }).promise;

      thumbnails.push({
        pageNumber: pageNum,
        originalIndex: pageNum - 1,
        dataUrl: canvas.toDataURL('image/jpeg', 0.72),
        widthPt: baseViewport.width,
        heightPt: baseViewport.height,
      });
    }
  } finally {
    await loadingTask.destroy();
  }

  return thumbnails;
}

/**
 * Renders lightweight thumbnail previews for each page of a PDF completely offline.
 */
export async function renderPdfThumbnails(
  bytes: Uint8Array,
  thumbWidthPx = 190
): Promise<PdfThumbnail[]> {
  const count = await getPdfPageCount(bytes);
  const pages = Array.from({ length: count }, (_, idx) => idx + 1);
  return renderPdfThumbnailRange(bytes, pages, thumbWidthPx);
}

/**
 * Merges multiple PDF buffers in order into a single PDF document.
 */
export async function mergePdfs(
  pdfBytesList: Uint8Array[],
  onProgress?: (current: number, total: number) => void
): Promise<Uint8Array> {
  const merged = await PDFDocument.create();

  for (let i = 0; i < pdfBytesList.length; i += 1) {
    const src = await PDFDocument.load(pdfBytesList[i], { ignoreEncryption: true });
    const indices = src.getPageIndices();
    const copied = await merged.copyPages(src, indices);
    for (const page of copied) {
      merged.addPage(page);
    }
    onProgress?.(i + 1, pdfBytesList.length);
  }

  return merged.save();
}

/**
 * Compresses an existing PDF offline by re-rendering pages at the chosen DPI/quality
 * preset and rebuilding a clean PDF with optional grayscale conversion.
 */
export async function compressPdf(
  bytes: Uint8Array,
  level: CompressLevel,
  grayscale: boolean,
  onProgress?: (current: number, total: number) => void
): Promise<{ bytes: Uint8Array; pageCount: number }> {
  const preset = COMPRESS_PRESETS[level];
  const loadingTask = await openPdfJsDocument(bytes);
  const srcDoc = await loadingTask.promise;
  const outDoc = await PDFDocument.create();

  try {
    for (let pageNum = 1; pageNum <= srcDoc.numPages; pageNum += 1) {
      const page = await srcDoc.getPage(pageNum);
      const baseViewport = page.getViewport({ scale: 1 });
      const renderViewport = page.getViewport({ scale: preset.scale });

      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(renderViewport.width));
      canvas.height = Math.max(1, Math.round(renderViewport.height));
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Tidak dapat membuat konteks kanvas untuk kompresi PDF.');
      }

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({ canvasContext: ctx, viewport: renderViewport, canvas }).promise;

      if (grayscale) {
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageData.data;
        for (let idx = 0; idx < data.length; idx += 4) {
          const lum = Math.round(data[idx] * 0.299 + data[idx + 1] * 0.587 + data[idx + 2] * 0.114);
          data[idx] = lum;
          data[idx + 1] = lum;
          data[idx + 2] = lum;
        }
        ctx.putImageData(imageData, 0, 0);
      }

      const jpgDataUrl = canvas.toDataURL('image/jpeg', preset.jpegQuality);
      const jpgBytes = dataUrlToUint8Array(jpgDataUrl);
      const embedded = await outDoc.embedJpg(jpgBytes);

      const newPage = outDoc.addPage([baseViewport.width, baseViewport.height]);
      newPage.drawImage(embedded, {
        x: 0,
        y: 0,
        width: baseViewport.width,
        height: baseViewport.height,
      });

      onProgress?.(pageNum, srcDoc.numPages);
    }
  } finally {
    await loadingTask.destroy();
  }

  const outBytes = await outDoc.save({ useObjectStreams: true });
  return { bytes: outBytes, pageCount: outDoc.getPageCount() };
}

/**
 * Extracts specific 1-based pages from a PDF into a new PDF buffer.
 */
export async function extractPdfPages(
  bytes: Uint8Array,
  oneBasedPages: number[]
): Promise<Uint8Array> {
  const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const out = await PDFDocument.create();
  const validIndices = oneBasedPages
    .map((p) => p - 1)
    .filter((idx) => idx >= 0 && idx < src.getPageCount());

  const copied = await out.copyPages(src, validIndices);
  for (const page of copied) {
    out.addPage(page);
  }
  return out.save();
}

/**
 * Reorders, filters, and applies cumulative rotation deltas to PDF pages.
 */
export async function organizeAndRotatePdf(
  bytes: Uint8Array,
  layout: Array<{ originalIndex: number; rotationDelta: number }>
): Promise<Uint8Array> {
  const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const out = await PDFDocument.create();

  const copied = await out.copyPages(
    src,
    layout.map((entry) => entry.originalIndex)
  );

  for (let i = 0; i < copied.length; i += 1) {
    const page = copied[i];
    const currentRotation = page.getRotation().angle;
    const nextRotation = (currentRotation + layout[i].rotationDelta + 360) % 360;
    page.setRotation(degrees(nextRotation));
    out.addPage(page);
  }

  return out.save();
}

/**
 * Applies text watermark and/or automatic page numbering onto every page of a PDF.
 */
export async function applyWatermarkAndPageNumbers(
  bytes: Uint8Array,
  options: WatermarkOptions
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await doc.embedFont(StandardFonts.Helvetica);
  const pages = doc.getPages();
  const totalPages = pages.length;

  const wmColor = hexToRgbUnit(options.watermarkColor);
  const wmText = options.watermarkText.trim();

  for (let i = 0; i < totalPages; i += 1) {
    const page = pages[i];
    const { width, height } = page.getSize();

    if (options.enableWatermark && wmText.length > 0) {
      const fSize = Math.max(10, options.watermarkFontSize);
      const textWidth = fontBold.widthOfTextAtSize(wmText, fSize);
      const angleDeg =
        options.watermarkPosition === 'diagonal' ? options.watermarkRotation : 0;
      const rad = (angleDeg * Math.PI) / 180;

      let x = (width - textWidth * Math.cos(rad)) / 2;
      let y = (height - textWidth * Math.sin(rad)) / 2;

      if (options.watermarkPosition === 'top') {
        x = (width - textWidth) / 2;
        y = height - fSize - 28;
      } else if (options.watermarkPosition === 'bottom') {
        x = (width - textWidth) / 2;
        y = 32;
      } else if (options.watermarkPosition === 'center') {
        x = (width - textWidth) / 2;
        y = height / 2 - fSize / 3;
      }

      page.drawText(wmText, {
        x,
        y,
        size: fSize,
        font: fontBold,
        color: rgb(wmColor.r, wmColor.g, wmColor.b),
        opacity: Math.max(0.05, Math.min(1, options.watermarkOpacity)),
        rotate: degrees(angleDeg),
      });
    }

    if (options.enablePageNumbers) {
      const num = options.pageNumberStart + i;
      const label =
        options.pageNumberFormat === 'hal_of_total'
          ? `Hal. ${num} / ${options.pageNumberStart + totalPages - 1}`
          : options.pageNumberFormat === 'of_total'
            ? `${num} / ${options.pageNumberStart + totalPages - 1}`
            : String(num);
      const nfSize = Math.max(7, options.pageNumberFontSize);
      const labelW = fontRegular.widthOfTextAtSize(label, nfSize);
      const margin = 24;

      let nx = (width - labelW) / 2;
      let ny = margin;
      if (options.pageNumberPosition === 'bottom-left') {
        nx = margin;
      } else if (options.pageNumberPosition === 'bottom-right') {
        nx = width - margin - labelW;
      } else if (options.pageNumberPosition === 'top-right') {
        nx = width - margin - labelW;
        ny = height - margin - nfSize * 0.5;
      }

      page.drawText(label, {
        x: nx,
        y: ny,
        size: nfSize,
        font: fontRegular,
        color: rgb(0.2, 0.25, 0.33),
        opacity: 0.9,
      });
    }
  }

  return doc.save();
}

/**
 * Renders selected PDF pages to PNG or JPEG image blobs offline.
 */
export async function convertPdfPagesToImages(
  bytes: Uint8Array,
  oneBasedPages: number[],
  format: 'png' | 'jpeg',
  scale: number,
  baseName: string,
  onProgress?: (current: number, total: number) => void
): Promise<ExportedImagePage[]> {
  const loadingTask = await openPdfJsDocument(bytes);
  const srcDoc = await loadingTask.promise;
  const results: ExportedImagePage[] = [];
  const mime = format === 'png' ? 'image/png' : 'image/jpeg';
  const ext = format === 'png' ? 'png' : 'jpg';
  const cleanBase = baseName.replace(/\.pdf$/i, '').trim() || 'halaman';

  try {
    for (let idx = 0; idx < oneBasedPages.length; idx += 1) {
      const pageNum = oneBasedPages[idx];
      if (pageNum < 1 || pageNum > srcDoc.numPages) {
        continue;
      }
      const page = await srcDoc.getPage(pageNum);
      const viewport = page.getViewport({ scale });

      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(viewport.width));
      canvas.height = Math.max(1, Math.round(viewport.height));
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        continue;
      }

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({ canvasContext: ctx, viewport, canvas }).promise;

      const dataUrl = canvas.toDataURL(mime, format === 'jpeg' ? 0.9 : undefined);
      const blobBytes = dataUrlToUint8Array(dataUrl);
      const blob = new Blob([new Uint8Array(blobBytes)], { type: mime });

      results.push({
        pageNumber: pageNum,
        fileName: `${cleanBase}_hal_${String(pageNum).padStart(3, '0')}.${ext}`,
        blob,
        dataUrl,
      });

      onProgress?.(idx + 1, oneBasedPages.length);
    }
  } finally {
    await loadingTask.destroy();
  }

  return results;
}

/**
 * Reads standard PDF document metadata fields.
 */
export async function readPdfMetadata(bytes: Uint8Array): Promise<PdfMetadataValues> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  return {
    title: doc.getTitle() ?? '',
    author: doc.getAuthor() ?? '',
    subject: doc.getSubject() ?? '',
    keywords: (doc.getKeywords() ?? '').trim(),
    creator: doc.getCreator() ?? '',
    producer: doc.getProducer() ?? '',
  };
}

/**
 * Writes updated PDF metadata fields and returns the saved PDF bytes.
 */
export async function writePdfMetadata(
  bytes: Uint8Array,
  metadata: PdfMetadataValues
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  doc.setTitle(metadata.title.trim());
  doc.setAuthor(metadata.author.trim());
  doc.setSubject(metadata.subject.trim());
  const kwList = metadata.keywords
    .split(/[,;]+/)
    .map((item) => item.trim())
    .filter(Boolean);
  doc.setKeywords(kwList);
  doc.setCreator(metadata.creator.trim() || 'RepoBIG | PKIG BIG');
  doc.setProducer(metadata.producer.trim() || 'RepoBIG PDF Studio');
  doc.setModificationDate(new Date());
  return doc.save();
}

/**
 * Converts images (JPG/PNG/WebP), text (TXT/MD), and spreadsheets (CSV/XLSX)
 * into a single multi-page PDF document completely offline.
 */
export async function convertFilesToPdf(
  files: File[],
  options: ConvertToPdfOptions
): Promise<Uint8Array> {
  if (files.length === 0) {
    throw new Error('Pilih minimal 1 berkas untuk dikonversi.');
  }

  let doc: jsPDF | null = null;
  const pageFormat = options.pageSize === 'letter' ? 'letter' : 'a4';

  const ensureDoc = (widthMm?: number, heightMm?: number): jsPDF => {
    if (!doc) {
      if (options.pageSize === 'fit' && widthMm && heightMm) {
        doc = new jsPDF({
          orientation: widthMm > heightMm ? 'landscape' : 'portrait',
          unit: 'mm',
          format: [widthMm, heightMm],
        });
      } else {
        doc = new jsPDF({
          orientation: options.orientation,
          unit: 'mm',
          format: pageFormat,
        });
      }
      return doc;
    }

    if (options.pageSize === 'fit' && widthMm && heightMm) {
      doc.addPage([widthMm, heightMm], widthMm > heightMm ? 'landscape' : 'portrait');
    } else {
      doc.addPage(pageFormat, options.orientation);
    }
    return doc;
  };

  for (const file of files) {
    const lowerName = file.name.toLowerCase();
    const isImage =
      file.type.startsWith('image/') ||
      /\.(png|jpe?g|webp|bmp)$/i.test(lowerName);
    const isSpreadsheet = /\.(xlsx|xls|csv)$/i.test(lowerName);

    if (isImage) {
      const dataUrl = await readFileAsDataUrl(file);
      const img = await loadImageElement(dataUrl);
      // Convert image pixel dimensions to mm at 96 DPI for "fit" mode
      const imgWMm = Math.max(40, (img.naturalWidth * 25.4) / 96);
      const imgHMm = Math.max(40, (img.naturalHeight * 25.4) / 96);

      // Re-encode WebP/BMP via canvas to JPEG for reliable jsPDF embedding
      let embedUrl = dataUrl;
      let embedFormat: 'JPEG' | 'PNG' = lowerName.endsWith('.png') ? 'PNG' : 'JPEG';
      if (!lowerName.endsWith('.png') && !lowerName.endsWith('.jpg') && !lowerName.endsWith('.jpeg')) {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0);
          embedUrl = canvas.toDataURL('image/jpeg', 0.92);
          embedFormat = 'JPEG';
        }
      }

      const activeDoc = ensureDoc(imgWMm, imgHMm);
      const pw = activeDoc.internal.pageSize.getWidth();
      const ph = activeDoc.internal.pageSize.getHeight();
      const m = options.pageSize === 'fit' ? 0 : options.marginMm;
      const availW = Math.max(10, pw - m * 2);
      const availH = Math.max(10, ph - m * 2);
      const ratio = Math.min(availW / img.naturalWidth, availH / img.naturalHeight);
      const drawW = img.naturalWidth * ratio;
      const drawH = img.naturalHeight * ratio;
      const x = (pw - drawW) / 2;
      const y = (ph - drawH) / 2;

      activeDoc.addImage(embedUrl, embedFormat, x, y, drawW, drawH);
      continue;
    }

    if (isSpreadsheet) {
      const arrayBuf = await file.arrayBuffer();
      const workbook = XLSX.read(arrayBuf, { type: 'array' });
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json<Array<string | number | boolean | null>>(firstSheet, {
        header: 1,
        defval: '',
      });

      const activeDoc = ensureDoc();
      const pw = activeDoc.internal.pageSize.getWidth();
      const ph = activeDoc.internal.pageSize.getHeight();
      const m = Math.max(8, options.marginMm);
      const maxCols = Math.min(
        10,
        rows.reduce((max, row) => Math.max(max, row.length), 1)
      );
      const colW = (pw - m * 2) / Math.max(1, maxCols);
      const rowH = 6.5;

      activeDoc.setFont('helvetica', 'bold');
      activeDoc.setFontSize(10);
      activeDoc.setTextColor(11, 79, 158);
      activeDoc.text(file.name, m, m + 4);

      let cursorY = m + 10;
      for (let r = 0; r < rows.length; r += 1) {
        if (cursorY + rowH > ph - m) {
          activeDoc.addPage(pageFormat, options.orientation);
          cursorY = m + 4;
        }
        const row = rows[r];
        if (r === 0) {
          activeDoc.setFillColor(239, 246, 255);
          activeDoc.rect(m, cursorY, pw - m * 2, rowH, 'F');
          activeDoc.setFont('helvetica', 'bold');
        } else {
          activeDoc.setFont('helvetica', 'normal');
        }
        activeDoc.setFontSize(7);
        activeDoc.setTextColor(15, 23, 42);
        activeDoc.setDrawColor(203, 213, 225);
        activeDoc.rect(m, cursorY, pw - m * 2, rowH, 'S');

        for (let c = 0; c < maxCols; c += 1) {
          const val = String(row[c] ?? '').slice(0, 28);
          activeDoc.text(val, m + c * colW + 1.5, cursorY + 4.3);
        }
        cursorY += rowH;
      }
      continue;
    }

    // Fallback: plain text / markdown
    const text = await file.text();
    const activeDoc = ensureDoc();
    const pw = activeDoc.internal.pageSize.getWidth();
    const ph = activeDoc.internal.pageSize.getHeight();
    const m = Math.max(10, options.marginMm);
    activeDoc.setFont('helvetica', 'bold');
    activeDoc.setFontSize(10);
    activeDoc.setTextColor(11, 79, 158);
    activeDoc.text(file.name, m, m + 4);

    activeDoc.setFont('courier', 'normal');
    activeDoc.setFontSize(8.5);
    activeDoc.setTextColor(15, 23, 42);
    const wrapped = activeDoc.splitTextToSize(text || '(Berkas kosong)', pw - m * 2) as string[];
    let cursorY = m + 11;
    const lineH = 4.5;

    for (const line of wrapped) {
      if (cursorY > ph - m) {
        activeDoc.addPage(pageFormat, options.orientation);
        cursorY = m + 4;
      }
      activeDoc.text(line, m, cursorY);
      cursorY += lineH;
    }
  }

  const finalDoc = doc as jsPDF | null;
  if (!finalDoc) {
    throw new Error('Tidak ada halaman PDF yang dihasilkan.');
  }
  const buffer = finalDoc.output('arraybuffer');
  return new Uint8Array(buffer);
}
