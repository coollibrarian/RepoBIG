import fs from 'fs';
import { dialog } from 'electron';
import * as XLSX from 'xlsx';
import type { BrowserWindow } from 'electron';
import { listCollections } from '../db/queries';
import type { IpcResponse } from './storageService';

export type ExportFormat = 'xlsx' | 'csv';

export interface ExportResult {
  filePath: string;
  rowCount: number;
  format: ExportFormat;
}

/**
 * Neutralizes spreadsheet formula injection (CSV/Excel cells starting with =, +, -, @, tab, or CR).
 */
export function sanitizeSpreadsheetCell(value: string): string {
  if (/^[=+\-@\t\r]/.test(value)) {
    return `'${value}`;
  }
  return value;
}

/**
 * Safely parses extra_metadata JSON into a flat string-keyed object.
 */
function parseExtraMetadata(rawJson: string): Record<string, string> {
  try {
    const parsed = JSON.parse(rawJson || '{}') as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    const result: Record<string, string> = {};
    for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
      result[key] = value === null || value === undefined ? '' : String(value);
    }
    return result;
  } catch {
    return {};
  }
}

/**
 * Exports all catalog records (with flattened extra_metadata columns) to Excel (.xlsx) or CSV (.csv).
 */
export async function exportCatalogData(
  parentWindow: BrowserWindow | null,
  format: ExportFormat
): Promise<IpcResponse<ExportResult>> {
  try {
    const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const defaultFileName = `RepoBIG_Katalog_${today}.${format}`;

    const saveOptions: Electron.SaveDialogOptions = {
      title: `Ekspor Metadata Katalog ke ${format.toUpperCase()}`,
      defaultPath: defaultFileName,
      filters:
        format === 'xlsx'
          ? [{ name: 'Microsoft Excel (.xlsx)', extensions: ['xlsx'] }]
          : [{ name: 'Comma-Separated Values (.csv)', extensions: ['csv'] }],
      buttonLabel: 'Ekspor Sekarang',
    };

    const dialogResult = parentWindow
      ? await dialog.showSaveDialog(parentWindow, saveOptions)
      : await dialog.showSaveDialog(saveOptions);

    if (dialogResult.canceled || !dialogResult.filePath) {
      return {
        success: false,
        data: null,
        message: 'Ekspor data dibatalkan.',
      };
    }

    const records = listCollections({});
    const rows = records.map((record) => {
      const extra = parseExtraMetadata(record.extra_metadata);
      const rawRow: Record<string, string | number> = {
        ID: record.id,
        Jenis_Koleksi: record.collection_type,
        Judul: record.title,
        Pengarang_Pembuat: record.author_or_creator ?? '',
        Penerbit: record.publisher ?? '',
        Tahun_Terbit: record.publish_year ?? '',
        Nomor_Panggil: record.call_number ?? '',
        Kode_DDC: record.ddc_code ?? '',
        Wilayah_Subjek: record.subject_or_region ?? '',
        Deskripsi_Fisik: record.physical_desc ?? '',
        RDA_Content_Type: record.rda_content_type ?? '',
        RDA_Media_Type: record.rda_media_type ?? '',
        RDA_Carrier_Type: record.rda_carrier_type ?? '',
        Path_Berkas_Relatif: record.file_path ?? '',
        Ukuran_Berkas_Bytes: record.file_size_bytes,
        URL_Eksternal: record.external_url ?? '',
        Peta_Skala: extra.skala ?? '',
        Peta_NLP: extra.nlp ?? '',
        Peta_Proyeksi: extra.proyeksi ?? '',
        Peta_Datum: extra.datum ?? '',
        Peta_Koordinat: extra.koordinat ?? '',
        Peta_Tahun_Survei: extra.tahun_survei ?? '',
        Seri_Nama: extra.nama_seri ?? '',
        Seri_Volume_Edisi: extra.volume_edisi ?? '',
        Seri_ISSN: extra.issn ?? '',
        Seri_Unit_Penerbit: extra.unit_penerbit ?? '',
        Karya_Jenjang: extra.jenjang ?? '',
        Karya_Universitas: extra.universitas ?? '',
        Karya_Unit_Kerja: extra.unit_kerja_staf ?? '',
        Ebook_Status_Akses: extra.status_akses ?? '',
        Ebook_Mode_Simpan: extra.mode_simpan ?? '',
        Catatan: record.notes ?? '',
        Dibuat_Pada: record.created_at,
        Diperbarui_Pada: record.updated_at,
      };
      const sanitizedRow: Record<string, string | number> = {};
      for (const [key, val] of Object.entries(rawRow)) {
        sanitizedRow[key] = typeof val === 'string' ? sanitizeSpreadsheetCell(val) : val;
      }
      return sanitizedRow;
    });

    const worksheet = XLSX.utils.json_to_sheet(rows);
    const destPath = dialogResult.filePath;

    if (format === 'xlsx') {
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Katalog RepoBIG');
      XLSX.writeFile(workbook, destPath);
    } else {
      const csvContent = `\uFEFF${XLSX.utils.sheet_to_csv(worksheet)}`;
      fs.writeFileSync(destPath, csvContent, 'utf8');
    }

    return {
      success: true,
      data: {
        filePath: destPath,
        rowCount: rows.length,
        format,
      },
      message: `Berhasil mengekspor ${rows.length} entri ke ${destPath}.`,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gagal mengekspor data katalog.';
    return {
      success: false,
      data: null,
      message,
    };
  }
}
