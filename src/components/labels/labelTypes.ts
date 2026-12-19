import type { CollectionRecord } from '@/types/collection';

export type LabelMode = 'spine_barcode' | 'spine_only' | 'barcode_only' | 'map_qr';

export type LabelElementId =
  | 'ddc_band'
  | 'institution'
  | 'call_number'
  | 'divider'
  | 'title'
  | 'barcode'
  | 'qrcode'
  | 'meta';

export type TextAlign = 'left' | 'center' | 'right';

export type BarcodeSizePreset = 'small' | 'medium' | 'large';

export type StickerPresetId =
  | 'a4_standard'
  | 'a4_compact'
  | 'a4_spine_strip'
  | 'a4_large_map'
  | 'custom';

export interface StickerPreset {
  id: StickerPresetId;
  label: string;
  description: string;
  widthMm: number;
  heightMm: number;
}

export interface LabelElementLayout {
  id: LabelElementId;
  label: string;
  /** Position and size expressed as percentage (0–100) of sticker dimensions. */
  x: number;
  y: number;
  w: number;
  h: number;
  visible: boolean;
  /** Font size in pt for text elements (scaled proportionally on canvas). */
  fontSize: number;
  fontWeight: 'normal' | 'bold';
  align: TextAlign;
  /** Optional per-element color override (hex). Empty string uses theme default. */
  color: string;
  zIndex: number;
}

export interface LabelTheme {
  backgroundColor: string;
  borderColor: string;
  headerTextColor: string;
  textColor: string;
  barcodeColor: string;
  qrColor: string;
  accentColor: string;
  showBorder: boolean;
  borderRadiusMm: number;
  showInstitutionName: boolean;
  institutionName: string;
  useDdcColorCode: boolean;
  showBarcodeText: boolean;
}

export interface LabelDesignConfig {
  mode: LabelMode;
  presetId: StickerPresetId;
  widthMm: number;
  heightMm: number;
  barcodeSize: BarcodeSizePreset;
  theme: LabelTheme;
  elements: Record<LabelElementId, LabelElementLayout>;
}

export interface LabelQueueItem {
  queueKey: string;
  recordId: number | null;
  record: CollectionRecord | null;
  callNumber: string;
  ddcCode: string;
  barcodeValue: string;
  title: string;
  secondaryText: string;
  pillarLabel: string;
  qrPayload: string;
}

export const LABEL_MODE_OPTIONS: Array<{ id: LabelMode; label: string; shortDesc: string }> = [
  { id: 'spine_barcode', label: 'Punggung + Barcode', shortDesc: 'Gabungan label punggung & barcode' },
  { id: 'spine_only', label: 'Punggung Saja', shortDesc: 'Fokus nomor panggil buku/dokumen' },
  { id: 'barcode_only', label: 'Barcode Saja', shortDesc: 'Hanya kode batang Code-39' },
  { id: 'map_qr', label: 'Label Peta + QR', shortDesc: 'Nomor panggil, NLP/skala & QR Code' },
];

export const STICKER_PRESETS: StickerPreset[] = [
  {
    id: 'a4_standard',
    label: 'A4 Grid Standar (90 × 38 mm)',
    description: 'Kertas HVS / Stiker A4 biasa (2 × 6 per lembar)',
    widthMm: 90,
    heightMm: 38,
  },
  {
    id: 'a4_compact',
    label: 'A4 Stiker Kompak (64 × 32 mm)',
    description: 'Format mirip stiker Tom & Jerry 103 (3 × 8)',
    widthMm: 64,
    heightMm: 32,
  },
  {
    id: 'a4_spine_strip',
    label: 'A4 Label Punggung (35 × 50 mm)',
    description: 'Stiker vertikal khusus punggung buku (5 × 5)',
    widthMm: 35,
    heightMm: 50,
  },
  {
    id: 'a4_large_map',
    label: 'A4 Label Peta Besar (90 × 62 mm)',
    description: 'Cocok untuk map peta & QR Code besar (2 × 4)',
    widthMm: 90,
    heightMm: 62,
  },
  {
    id: 'custom',
    label: 'Ukuran Kustom (mm)',
    description: 'Atur lebar dan tinggi label sendiri',
    widthMm: 85,
    heightMm: 40,
  },
];

export const DDC_COLOR_MAP: Record<string, { color: string; label: string }> = {
  '0': { color: '#475569', label: '000 Karya Umum' },
  '1': { color: '#7C3AED', label: '100 Filsafat' },
  '2': { color: '#059669', label: '200 Agama' },
  '3': { color: '#D97706', label: '300 Sosial' },
  '4': { color: '#DB2777', label: '400 Bahasa' },
  '5': { color: '#0284C7', label: '500 Sains' },
  '6': { color: '#DC2626', label: '600 Teknologi' },
  '7': { color: '#CA8A04', label: '700 Seni' },
  '8': { color: '#9333EA', label: '800 Sastra' },
  '9': { color: '#0B4F9E', label: '900 Geografi & Peta' },
};

export const THEME_SWATCHES: Array<{
  id: string;
  label: string;
  backgroundColor: string;
  borderColor: string;
  headerTextColor: string;
  textColor: string;
  barcodeColor: string;
  qrColor: string;
  accentColor: string;
}> = [
  {
    id: 'big_classic',
    label: 'BIG Klasik',
    backgroundColor: '#FFFFFF',
    borderColor: '#94A3B8',
    headerTextColor: '#FFFFFF',
    textColor: '#0F172A',
    barcodeColor: '#000000',
    qrColor: '#0F172A',
    accentColor: '#0B4F9E',
  },
  {
    id: 'big_gold',
    label: 'Navy & Emas',
    backgroundColor: '#FFFDF7',
    borderColor: '#D4A017',
    headerTextColor: '#083A75',
    textColor: '#1E293B',
    barcodeColor: '#083A75',
    qrColor: '#083A75',
    accentColor: '#F5A623',
  },
  {
    id: 'mono_print',
    label: 'Monokrom',
    backgroundColor: '#FFFFFF',
    borderColor: '#334155',
    headerTextColor: '#FFFFFF',
    textColor: '#000000',
    barcodeColor: '#000000',
    qrColor: '#000000',
    accentColor: '#1E293B',
  },
  {
    id: 'emerald_geo',
    label: 'Kartografi Hijau',
    backgroundColor: '#F8FCF9',
    borderColor: '#6EE7B7',
    headerTextColor: '#FFFFFF',
    textColor: '#064E3B',
    barcodeColor: '#064E3B',
    qrColor: '#064E3B',
    accentColor: '#059669',
  },
  {
    id: 'soft_blue',
    label: 'Biru Arsip',
    backgroundColor: '#F4F8FC',
    borderColor: '#93C5FD',
    headerTextColor: '#0B4F9E',
    textColor: '#0F172A',
    barcodeColor: '#0F172A',
    qrColor: '#0B4F9E',
    accentColor: '#3884D8',
  },
];

export const ELEMENT_ORDER: LabelElementId[] = [
  'ddc_band',
  'institution',
  'divider',
  'call_number',
  'title',
  'barcode',
  'qrcode',
  'meta',
];

export const DEFAULT_THEME: LabelTheme = {
  backgroundColor: '#FFFFFF',
  borderColor: '#94A3B8',
  headerTextColor: '#FFFFFF',
  textColor: '#0F172A',
  barcodeColor: '#000000',
  qrColor: '#0F172A',
  accentColor: '#0B4F9E',
  showBorder: true,
  borderRadiusMm: 2,
  showInstitutionName: true,
  institutionName: 'PERPUSTAKAAN PKIG BIG',
  useDdcColorCode: true,
  showBarcodeText: true,
};

export function resolveAccentColor(theme: LabelTheme, ddcCode: string): string {
  if (!theme.useDdcColorCode) {
    return theme.accentColor;
  }
  const firstDigit = ddcCode.trim().charAt(0);
  return DDC_COLOR_MAP[firstDigit]?.color ?? theme.accentColor;
}

export function getDdcColorLabel(ddcCode: string): string {
  const firstDigit = ddcCode.trim().charAt(0);
  return DDC_COLOR_MAP[firstDigit]?.label ?? 'Aksen Kustom';
}

export function createDefaultElements(
  mode: LabelMode,
  barcodeSize: BarcodeSizePreset = 'medium'
): Record<LabelElementId, LabelElementLayout> {
  const barcodeScale = barcodeSize === 'small' ? 0.8 : barcodeSize === 'large' ? 1.18 : 1;

  if (mode === 'spine_only') {
    return {
      ddc_band: {
        id: 'ddc_band',
        label: 'Pita Warna / Header',
        x: 0,
        y: 0,
        w: 100,
        h: 20,
        visible: true,
        fontSize: 7,
        fontWeight: 'bold',
        align: 'center',
        color: '',
        zIndex: 1,
      },
      institution: {
        id: 'institution',
        label: 'Nama Instansi',
        x: 6,
        y: 4,
        w: 88,
        h: 12,
        visible: true,
        fontSize: 7.5,
        fontWeight: 'bold',
        align: 'center',
        color: '',
        zIndex: 3,
      },
      divider: {
        id: 'divider',
        label: 'Garis Pemisah',
        x: 12,
        y: 80,
        w: 76,
        h: 1,
        visible: true,
        fontSize: 1,
        fontWeight: 'normal',
        align: 'center',
        color: '',
        zIndex: 2,
      },
      call_number: {
        id: 'call_number',
        label: 'Nomor Panggil',
        x: 8,
        y: 26,
        w: 84,
        h: 48,
        visible: true,
        fontSize: 15,
        fontWeight: 'bold',
        align: 'center',
        color: '',
        zIndex: 4,
      },
      title: {
        id: 'title',
        label: 'Judul Koleksi',
        x: 8,
        y: 82,
        w: 84,
        h: 14,
        visible: false,
        fontSize: 6.5,
        fontWeight: 'normal',
        align: 'center',
        color: '',
        zIndex: 4,
      },
      barcode: {
        id: 'barcode',
        label: 'Barcode Code-39',
        x: 10,
        y: 55,
        w: 80,
        h: 35,
        visible: false,
        fontSize: 7,
        fontWeight: 'normal',
        align: 'center',
        color: '',
        zIndex: 5,
      },
      qrcode: {
        id: 'qrcode',
        label: 'QR Code',
        x: 65,
        y: 28,
        w: 26,
        h: 46,
        visible: false,
        fontSize: 6,
        fontWeight: 'normal',
        align: 'center',
        color: '',
        zIndex: 5,
      },
      meta: {
        id: 'meta',
        label: 'Info Tambahan / Kode',
        x: 8,
        y: 83,
        w: 84,
        h: 13,
        visible: true,
        fontSize: 7,
        fontWeight: 'bold',
        align: 'center',
        color: '',
        zIndex: 4,
      },
    };
  }

  if (mode === 'barcode_only') {
    const bw = Math.min(92, Math.round(78 * barcodeScale));
    const bh = Math.min(62, Math.round(52 * barcodeScale));
    const bx = Math.round((100 - bw) / 2);
    return {
      ddc_band: {
        id: 'ddc_band',
        label: 'Pita Warna / Header',
        x: 0,
        y: 0,
        w: 100,
        h: 16,
        visible: true,
        fontSize: 7,
        fontWeight: 'bold',
        align: 'center',
        color: '',
        zIndex: 1,
      },
      institution: {
        id: 'institution',
        label: 'Nama Instansi',
        x: 5,
        y: 2,
        w: 90,
        h: 12,
        visible: true,
        fontSize: 7,
        fontWeight: 'bold',
        align: 'center',
        color: '',
        zIndex: 3,
      },
      divider: {
        id: 'divider',
        label: 'Garis Pemisah',
        x: 10,
        y: 86,
        w: 80,
        h: 1,
        visible: false,
        fontSize: 1,
        fontWeight: 'normal',
        align: 'center',
        color: '',
        zIndex: 2,
      },
      call_number: {
        id: 'call_number',
        label: 'Nomor Panggil',
        x: 6,
        y: 82,
        w: 50,
        h: 14,
        visible: false,
        fontSize: 8,
        fontWeight: 'bold',
        align: 'left',
        color: '',
        zIndex: 4,
      },
      title: {
        id: 'title',
        label: 'Judul Koleksi',
        x: 6,
        y: 19,
        w: 88,
        h: 14,
        visible: true,
        fontSize: 7.5,
        fontWeight: 'bold',
        align: 'center',
        color: '',
        zIndex: 4,
      },
      barcode: {
        id: 'barcode',
        label: 'Barcode Code-39',
        x: bx,
        y: 35,
        w: bw,
        h: bh,
        visible: true,
        fontSize: 8,
        fontWeight: 'bold',
        align: 'center',
        color: '',
        zIndex: 5,
      },
      qrcode: {
        id: 'qrcode',
        label: 'QR Code',
        x: 72,
        y: 35,
        w: 22,
        h: 45,
        visible: false,
        fontSize: 6,
        fontWeight: 'normal',
        align: 'center',
        color: '',
        zIndex: 5,
      },
      meta: {
        id: 'meta',
        label: 'Info Tambahan / Kode',
        x: 6,
        y: 86,
        w: 88,
        h: 11,
        visible: false,
        fontSize: 6.5,
        fontWeight: 'normal',
        align: 'center',
        color: '',
        zIndex: 4,
      },
    };
  }

  if (mode === 'map_qr') {
    return {
      ddc_band: {
        id: 'ddc_band',
        label: 'Pita Warna / Header',
        x: 0,
        y: 0,
        w: 100,
        h: 16,
        visible: true,
        fontSize: 7,
        fontWeight: 'bold',
        align: 'left',
        color: '',
        zIndex: 1,
      },
      institution: {
        id: 'institution',
        label: 'Nama Instansi',
        x: 4,
        y: 3,
        w: 92,
        h: 11,
        visible: true,
        fontSize: 7.5,
        fontWeight: 'bold',
        align: 'left',
        color: '',
        zIndex: 3,
      },
      divider: {
        id: 'divider',
        label: 'Garis Pemisah',
        x: 4,
        y: 66,
        w: 60,
        h: 1,
        visible: true,
        fontSize: 1,
        fontWeight: 'normal',
        align: 'left',
        color: '',
        zIndex: 2,
      },
      call_number: {
        id: 'call_number',
        label: 'Nomor Panggil',
        x: 4,
        y: 21,
        w: 60,
        h: 24,
        visible: true,
        fontSize: 12.5,
        fontWeight: 'bold',
        align: 'left',
        color: '',
        zIndex: 4,
      },
      title: {
        id: 'title',
        label: 'Judul Koleksi',
        x: 4,
        y: 47,
        w: 60,
        h: 18,
        visible: true,
        fontSize: 7.5,
        fontWeight: 'normal',
        align: 'left',
        color: '',
        zIndex: 4,
      },
      barcode: {
        id: 'barcode',
        label: 'Barcode Code-39',
        x: 4,
        y: 70,
        w: Math.min(62, Math.round(56 * barcodeScale)),
        h: 24,
        visible: false,
        fontSize: 6.5,
        fontWeight: 'normal',
        align: 'left',
        color: '',
        zIndex: 5,
      },
      qrcode: {
        id: 'qrcode',
        label: 'QR Code',
        x: 68,
        y: 23,
        w: 28,
        h: 64,
        visible: true,
        fontSize: 6,
        fontWeight: 'normal',
        align: 'center',
        color: '',
        zIndex: 5,
      },
      meta: {
        id: 'meta',
        label: 'Info Tambahan / Kode',
        x: 4,
        y: 70,
        w: 60,
        h: 22,
        visible: true,
        fontSize: 7.5,
        fontWeight: 'bold',
        align: 'left',
        color: '',
        zIndex: 4,
      },
    };
  }

  // Default: 'spine_barcode'
  const bw = Math.min(62, Math.round(54 * barcodeScale));
  const bh = Math.min(54, Math.round(46 * barcodeScale));
  return {
    ddc_band: {
      id: 'ddc_band',
      label: 'Pita Warna / Header',
      x: 0,
      y: 0,
      w: 36,
      h: 21,
      visible: true,
      fontSize: 7,
      fontWeight: 'bold',
      align: 'center',
      color: '',
      zIndex: 1,
    },
    institution: {
      id: 'institution',
      label: 'Nama Instansi',
      x: 2,
      y: 4,
      w: 32,
      h: 13,
      visible: true,
      fontSize: 6,
      fontWeight: 'bold',
      align: 'center',
      color: '',
      zIndex: 3,
    },
    call_number: {
      id: 'call_number',
      label: 'Nomor Panggil',
      x: 3,
      y: 27,
      w: 30,
      h: 58,
      visible: true,
      fontSize: 11.5,
      fontWeight: 'bold',
      align: 'center',
      color: '',
      zIndex: 4,
    },
    divider: {
      id: 'divider',
      label: 'Garis Pemisah',
      x: 36,
      y: 6,
      w: 1,
      h: 88,
      visible: true,
      fontSize: 1,
      fontWeight: 'normal',
      align: 'center',
      color: '',
      zIndex: 2,
    },
    title: {
      id: 'title',
      label: 'Judul Koleksi',
      x: 40,
      y: 12,
      w: 56,
      h: 18,
      visible: true,
      fontSize: 7.5,
      fontWeight: 'bold',
      align: 'center',
      color: '',
      zIndex: 4,
    },
    barcode: {
      id: 'barcode',
      label: 'Barcode Code-39',
      x: 40 + Math.round((56 - bw) / 2),
      y: 34,
      w: bw,
      h: bh,
      visible: true,
      fontSize: 7.5,
      fontWeight: 'bold',
      align: 'center',
      color: '',
      zIndex: 5,
    },
    qrcode: {
      id: 'qrcode',
      label: 'QR Code',
      x: 78,
      y: 68,
      w: 18,
      h: 26,
      visible: false,
      fontSize: 6,
      fontWeight: 'normal',
      align: 'center',
      color: '',
      zIndex: 5,
    },
    meta: {
      id: 'meta',
      label: 'Info Tambahan / Kode',
      x: 3,
      y: 86,
      w: 30,
      h: 11,
      visible: false,
      fontSize: 6.5,
      fontWeight: 'normal',
      align: 'center',
      color: '',
      zIndex: 4,
    },
  };
}

export function createDefaultDesign(mode: LabelMode = 'spine_barcode'): LabelDesignConfig {
  const preset =
    mode === 'spine_only'
      ? STICKER_PRESETS[2]
      : mode === 'map_qr'
        ? STICKER_PRESETS[3]
        : STICKER_PRESETS[0];

  return {
    mode,
    presetId: preset.id,
    widthMm: preset.widthMm,
    heightMm: preset.heightMm,
    barcodeSize: 'medium',
    theme: { ...DEFAULT_THEME },
    elements: createDefaultElements(mode, 'medium'),
  };
}

/**
 * Generates a deterministic Code-39 friendly barcode identifier for a collection record.
 */
export function buildDefaultBarcodeValue(record: CollectionRecord): string {
  const prefix =
    record.collection_type === 'PETA'
      ? 'P'
      : record.collection_type === 'SERI_BIG'
        ? 'S'
        : record.collection_type === 'KARYA_STAF'
          ? 'K'
          : 'E';

  try {
    const extra = JSON.parse(record.extra_metadata || '{}') as Record<string, string>;
    if (extra.nomor_induk && extra.nomor_induk.trim().length > 0) {
      return extra.nomor_induk.trim().toUpperCase();
    }
  } catch {
    // Ignore malformed metadata JSON
  }

  return `${prefix}${String(record.id).padStart(5, '0')}`;
}

/**
 * Splits a call number string into balanced stacked lines for spine display.
 */
export function buildCallNumberLines(callNumber: string): string[] {
  const trimmed = callNumber.trim();
  if (!trimmed) {
    return ['TANPA', 'NO. PANGGIL'];
  }
  const tokens = trimmed.split(/\s+/).filter(Boolean);
  if (tokens.length <= 4) {
    return tokens;
  }
  return [tokens[0], tokens[1], tokens.slice(2).join(' ')];
}

export function getSecondaryMetaText(record: CollectionRecord): string {
  try {
    const extra = JSON.parse(record.extra_metadata || '{}') as Record<string, string>;
    if (record.collection_type === 'PETA' && extra.nlp) {
      return `NLP: ${extra.nlp}${extra.skala ? ` (${extra.skala})` : ''}`;
    }
    if (record.collection_type === 'PETA' && extra.skala) {
      return `Skala ${extra.skala}`;
    }
    if (record.collection_type === 'SERI_BIG' && extra.volume_edisi) {
      return extra.volume_edisi;
    }
    if (record.collection_type === 'KARYA_STAF' && extra.jenjang) {
      return `${extra.jenjang}${extra.unit_kerja_staf ? ` • ${extra.unit_kerja_staf}` : ''}`;
    }
    if (record.publish_year) {
      return `Tahun ${record.publish_year}`;
    }
    return '';
  } catch {
    return record.publish_year ? `Tahun ${record.publish_year}` : '';
  }
}

export const LABEL_DESIGN_STORAGE_KEY = 'repobig:label-studio-design-v1';

export function loadSavedDesign(): LabelDesignConfig | null {
  try {
    const raw = window.localStorage.getItem(LABEL_DESIGN_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as Partial<LabelDesignConfig>;
    if (!parsed.mode || !parsed.theme || !parsed.elements) {
      return null;
    }
    const fallback = createDefaultDesign(parsed.mode);
    return {
      ...fallback,
      ...parsed,
      theme: { ...fallback.theme, ...parsed.theme },
      elements: { ...fallback.elements, ...parsed.elements },
    };
  } catch {
    return null;
  }
}

export function saveDesignPreset(config: LabelDesignConfig): void {
  try {
    window.localStorage.setItem(LABEL_DESIGN_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors
  }
}
