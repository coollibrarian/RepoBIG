import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import { encodeCode39 } from '@/utils/code39';
import {
  buildCallNumberLines,
  ELEMENT_ORDER,
  resolveAccentColor,
} from './labelTypes';
import type { LabelDesignConfig, LabelQueueItem } from './labelTypes';

function hexToRgb(hex: string, fallback: [number, number, number]): [number, number, number] {
  const cleaned = hex.replace('#', '').trim();
  if (cleaned.length !== 6) {
    return fallback;
  }
  const r = parseInt(cleaned.slice(0, 2), 16);
  const g = parseInt(cleaned.slice(2, 4), 16);
  const b = parseInt(cleaned.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) {
    return fallback;
  }
  return [r, g, b];
}

/**
 * Generates an A4 PDF file containing all queued labels rendered using the exact
 * Canva-studio custom element layout, sizes, colors, vector Code-39 barcodes, and QR codes.
 */
export async function exportLabelsToPdf(
  items: LabelQueueItem[],
  design: LabelDesignConfig
): Promise<string> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = 210;
  const pageHeight = 297;
  const marginX = 10;
  const marginY = 12;
  const gapX = 5;
  const gapY = 5;

  const labelW = Math.max(20, Math.min(190, design.widthMm));
  const labelH = Math.max(15, Math.min(260, design.heightMm));

  const usableW = pageWidth - marginX * 2;
  const usableH = pageHeight - marginY * 2;

  const cols = Math.max(1, Math.floor((usableW + gapX) / (labelW + gapX)));
  const rows = Math.max(1, Math.floor((usableH + gapY) / (labelH + gapY)));
  const perPage = cols * rows;

  const totalGridW = cols * labelW + (cols - 1) * gapX;
  const startX = (pageWidth - totalGridW) / 2;

  const orderedElements = [...ELEMENT_ORDER]
    .map((id) => design.elements[id])
    .sort((a, b) => a.zIndex - b.zIndex);

  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    if (i > 0 && i % perPage === 0) {
      doc.addPage();
    }

    const slot = i % perPage;
    const col = slot % cols;
    const row = Math.floor(slot / cols);

    const originX = startX + col * (labelW + gapX);
    const originY = marginY + row * (labelH + gapY);

    const [bgR, bgG, bgB] = hexToRgb(design.theme.backgroundColor, [255, 255, 255]);
    const [bdR, bdG, bdB] = hexToRgb(design.theme.borderColor, [148, 163, 184]);
    const accentHex = resolveAccentColor(design.theme, item.ddcCode);
    const [acR, acG, acB] = hexToRgb(accentHex, [11, 79, 158]);

    // Label background & border
    doc.setFillColor(bgR, bgG, bgB);
    if (design.theme.showBorder) {
      doc.setDrawColor(bdR, bdG, bdB);
      doc.setLineWidth(0.28);
    } else {
      doc.setDrawColor(bgR, bgG, bgB);
      doc.setLineWidth(0.1);
    }

    const radius = Math.max(0, Math.min(design.theme.borderRadiusMm, Math.min(labelW, labelH) / 6));
    if (radius > 0) {
      doc.roundedRect(originX, originY, labelW, labelH, radius, radius, 'FD');
    } else {
      doc.rect(originX, originY, labelW, labelH, 'FD');
    }

    // Subtle cut guide ticks when border is hidden
    if (!design.theme.showBorder) {
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.15);
      doc.rect(originX, originY, labelW, labelH, 'S');
    }

    for (const el of orderedElements) {
      if (!el.visible) {
        continue;
      }

      const ex = originX + (el.x / 100) * labelW;
      const ey = originY + (el.y / 100) * labelH;
      const ew = (el.w / 100) * labelW;
      const eh = (el.h / 100) * labelH;

      const textHex = el.color || design.theme.textColor;
      const [tR, tG, tB] = hexToRgb(textHex, [15, 23, 42]);

      if (el.id === 'ddc_band') {
        const bandHex = el.color || accentHex;
        const [bR, bG, bB] = hexToRgb(bandHex, [acR, acG, acB]);
        doc.setFillColor(bR, bG, bB);
        doc.rect(ex, ey, ew, eh, 'F');
        continue;
      }

      if (el.id === 'divider') {
        const divHex = el.color || design.theme.borderColor;
        const [dR, dG, dB] = hexToRgb(divHex, [148, 163, 184]);
        doc.setFillColor(dR, dG, dB);
        const thickness = el.w < el.h ? Math.max(0.25, ew) : ew;
        const heightThick = el.h <= el.w ? Math.max(0.25, eh) : eh;
        doc.rect(ex, ey, thickness, heightThick, 'F');
        continue;
      }

      if (el.id === 'institution') {
        if (!design.theme.showInstitutionName) {
          continue;
        }
        const instHex = el.color || design.theme.headerTextColor;
        const [iR, iG, iB] = hexToRgb(instHex, [255, 255, 255]);
        doc.setFont('helvetica', el.fontWeight);
        doc.setFontSize(Math.max(4.5, el.fontSize));
        doc.setTextColor(iR, iG, iB);
        const alignX =
          el.align === 'center' ? ex + ew / 2 : el.align === 'right' ? ex + ew : ex;
        const text = (design.theme.institutionName || 'PKIG BIG').toUpperCase();
        const lines = doc.splitTextToSize(text, Math.max(5, ew)) as string[];
        doc.text(lines.slice(0, 2), alignX, ey + eh * 0.62, {
          align: el.align,
          baseline: 'middle',
        });
        continue;
      }

      if (el.id === 'call_number') {
        const lines = buildCallNumberLines(item.callNumber);
        doc.setFont('courier', el.fontWeight);
        const fSize = Math.max(6, el.fontSize);
        doc.setFontSize(fSize);
        doc.setTextColor(tR, tG, tB);
        const lineHeightMm = fSize * 0.42;
        const totalTextH = lines.length * lineHeightMm;
        const startY = ey + Math.max(lineHeightMm * 0.7, (eh - totalTextH) / 2 + lineHeightMm * 0.65);
        const alignX =
          el.align === 'center' ? ex + ew / 2 : el.align === 'right' ? ex + ew : ex;
        lines.forEach((line, lineIdx) => {
          doc.text(line, alignX, startY + lineIdx * lineHeightMm, {
            align: el.align,
            maxWidth: Math.max(4, ew),
          });
        });
        continue;
      }

      if (el.id === 'title') {
        doc.setFont('helvetica', el.fontWeight);
        const fSize = Math.max(4.5, el.fontSize);
        doc.setFontSize(fSize);
        doc.setTextColor(tR, tG, tB);
        const wrapped = doc.splitTextToSize(item.title || 'Tanpa Judul', Math.max(5, ew)) as string[];
        const alignX =
          el.align === 'center' ? ex + ew / 2 : el.align === 'right' ? ex + ew : ex;
        doc.text(wrapped.slice(0, 2), alignX, ey + fSize * 0.4, {
          align: el.align,
        });
        continue;
      }

      if (el.id === 'meta') {
        if (!item.secondaryText) {
          continue;
        }
        doc.setFont('helvetica', el.fontWeight);
        const fSize = Math.max(4.5, el.fontSize);
        doc.setFontSize(fSize);
        doc.setTextColor(tR, tG, tB);
        const wrapped = doc.splitTextToSize(item.secondaryText, Math.max(5, ew)) as string[];
        const alignX =
          el.align === 'center' ? ex + ew / 2 : el.align === 'right' ? ex + ew : ex;
        doc.text(wrapped.slice(0, 2), alignX, ey + fSize * 0.42, {
          align: el.align,
        });
        continue;
      }

      if (el.id === 'barcode') {
        const encoded = encodeCode39(item.barcodeValue);
        const barColorHex = el.color || design.theme.barcodeColor;
        const [bcR, bcG, bcB] = hexToRgb(barColorHex, [0, 0, 0]);
        const textSpaceMm = design.theme.showBarcodeText ? Math.max(2.6, el.fontSize * 0.44) : 0;
        const barAreaH = Math.max(4, eh - textSpaceMm);
        const unitW = ew / encoded.totalWidth;

        doc.setFillColor(bcR, bcG, bcB);
        for (const bar of encoded.bars) {
          doc.rect(ex + bar.x * unitW, ey, bar.width * unitW, barAreaH, 'F');
        }

        if (design.theme.showBarcodeText) {
          doc.setFont('courier', 'bold');
          doc.setFontSize(Math.max(4.5, el.fontSize * 0.85));
          doc.setTextColor(tR, tG, tB);
          doc.text(encoded.normalizedValue, ex + ew / 2, ey + barAreaH + textSpaceMm * 0.78, {
            align: 'center',
          });
        }
        continue;
      }

      if (el.id === 'qrcode') {
        const qrDark = el.color || design.theme.qrColor;
        const qrSize = Math.min(ew, eh);
        const qrX = ex + (ew - qrSize) / 2;
        const qrY = ey + (eh - qrSize) / 2;
        const dataUrl = await QRCode.toDataURL(item.qrPayload, {
          width: 240,
          margin: 1,
          errorCorrectionLevel: 'M',
          color: {
            dark: qrDark,
            light: design.theme.backgroundColor,
          },
        });
        doc.addImage(dataUrl, 'PNG', qrX, qrY, qrSize, qrSize);
      }
    }
  }

  const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const modeSuffix =
    design.mode === 'spine_only'
      ? 'Punggung'
      : design.mode === 'barcode_only'
        ? 'Barcode'
        : design.mode === 'map_qr'
          ? 'PetaQR'
          : 'Lengkap';
  const fileName = `RepoBIG_Label_${modeSuffix}_${today}.pdf`;
  doc.save(fileName);
  return fileName;
}
