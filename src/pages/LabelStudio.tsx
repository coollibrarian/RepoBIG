import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckSquare,
  Copy,
  FileDown,
  Plus,
  Printer,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { DigitalCollectionPreview } from '@/components/labels/DigitalCollectionPreview';
import { exportLabelsToPdf } from '@/components/labels/exportLabelsPdf';
import { CanvasLayoutIcon2D } from '@/components/brand/FeatureIcons2D';
import { LabelCanvasEditor } from '@/components/labels/LabelCanvasEditor';
import { buildQrPayload } from '@/components/labels/LabelPreviewCard';
import { LabelRenderer } from '@/components/labels/LabelRenderer';
import {
  CanvasStudioIcon2D,
  PreviewComposeIcon2D,
  PrintLabelIcon2D,
} from '@/components/labels/LabelTabIcons2D';
import {
  buildDefaultBarcodeValue,
  createDefaultDesign,
  createDefaultElements,
  getSecondaryMetaText,
  LABEL_MODE_OPTIONS,
  loadSavedDesign,
  STICKER_PRESETS,
} from '@/components/labels/labelTypes';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { INPUT_CLASS_NAME } from '@/components/ui/FormField';
import { buildCallNumber } from '@/utils/callNumber';
import { cn } from '@/utils/cn';
import { sanitizeCode39 } from '@/utils/code39';
import { COLLECTION_TYPE_LABELS } from '@/utils/formatters';
import type { ReactElement } from 'react';
import type {
  BarcodeSizePreset,
  LabelDesignConfig,
  LabelMode,
  LabelQueueItem,
  StickerPresetId,
} from '@/components/labels/labelTypes';
import type { CollectionRecord } from '@/types/collection';
import type { CollectionType } from '@/types/ipc';

export interface LabelStudioProps {
  records: CollectionRecord[];
}

type StudioTab = 'compose' | 'canvas' | 'print';

const COLLECTION_PREFIX_OPTIONS = [
  { value: '', label: 'Umum (tanpa kode)' },
  { value: 'R', label: 'R — Referensi' },
  { value: 'F', label: 'F — Fiksi' },
  { value: 'P', label: 'P — Peta' },
  { value: 'S', label: 'S — Seri BIG' },
  { value: 'K', label: 'K — Karya Staf' },
  { value: 'E', label: 'E — E-Book OA' },
];

function recordToQueueItem(record: CollectionRecord): LabelQueueItem {
  const callNumber =
    record.call_number?.trim() ||
    buildCallNumber({
      collectionType: record.collection_type,
      ddcCode: record.ddc_code,
      authorOrCreator: record.author_or_creator,
      subjectOrRegion: record.subject_or_region,
      title: record.title,
    });

  return {
    queueKey: `rec-${record.id}`,
    recordId: record.id,
    record,
    callNumber,
    ddcCode: record.ddc_code?.trim() || '912',
    barcodeValue: buildDefaultBarcodeValue(record),
    title: record.title,
    secondaryText: getSecondaryMetaText(record),
    pillarLabel: COLLECTION_TYPE_LABELS[record.collection_type],
    qrPayload: buildQrPayload(record),
  };
}

/**
 * Interactive Studio Label & QR featuring digital collection preview, call number
 * builder, Canva-style drag-and-drop sticker designer, and batch A4 PDF export.
 */
export function LabelStudio({ records }: LabelStudioProps): ReactElement {
  const [activeTab, setActiveTab] = useState<StudioTab>('compose');
  const [design, setDesign] = useState<LabelDesignConfig>(
    () => loadSavedDesign() ?? createDefaultDesign('spine_barcode')
  );

  // Selected record for live preview & composer
  const [activeRecord, setActiveRecord] = useState<CollectionRecord | null>(() => records[0] ?? null);

  // Composer fields (auto-filled when selecting a collection, freely editable)
  const [prefixCode, setPrefixCode] = useState('');
  const [ddcInput, setDdcInput] = useState(() => records[0]?.ddc_code || '912.598');
  const [authorInput, setAuthorInput] = useState(
    () => records[0]?.author_or_creator || records[0]?.subject_or_region || 'Badan Informasi Geospasial'
  );
  const [titleInput, setTitleInput] = useState(
    () => records[0]?.title || 'Peta Rupabumi Indonesia Lembar Cibinong'
  );
  const [barcodeInput, setBarcodeInput] = useState(() =>
    records[0] ? buildDefaultBarcodeValue(records[0]) : 'P00001'
  );
  const [customCallNumber, setCustomCallNumber] = useState(() =>
    records[0]?.call_number?.trim() || '912.598 BIG p'
  );
  const [copiedCallNumber, setCopiedCallNumber] = useState(false);
  const hydratedInitialRef = useRef(Boolean(records[0]));

  // Print queue & catalog picker state
  const [queueItems, setQueueItems] = useState<LabelQueueItem[]>([]);
  const [catalogFilter, setCatalogFilter] = useState<CollectionType | 'ALL'>('ALL');
  const [catalogSearch, setCatalogSearch] = useState('');
  const [isExporting, setIsExporting] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const selectedRecordIds = useMemo(() => {
    const ids = new Set<number>();
    for (const item of queueItems) {
      if (item.recordId !== null) {
        ids.add(item.recordId);
      }
    }
    return ids;
  }, [queueItems]);

  const filteredCatalog = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    return records.filter((item) => {
      if (catalogFilter !== 'ALL' && item.collection_type !== catalogFilter) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        item.title.toLowerCase().includes(q) ||
        (item.call_number ?? '').toLowerCase().includes(q) ||
        (item.author_or_creator ?? '').toLowerCase().includes(q)
      );
    });
  }, [catalogFilter, catalogSearch, records]);

  const barcodeValidation = useMemo(() => sanitizeCode39(barcodeInput), [barcodeInput]);

  // Live draft item shown in Tab 1 mini preview and Tab 2 Canva studio canvas
  const livePreviewItem: LabelQueueItem = useMemo(() => {
    const finalCallNumber = customCallNumber.trim() || 'TANPA NO. PANGGIL';
    const secondary = activeRecord ? getSecondaryMetaText(activeRecord) : `DDC ${ddcInput}`;
    const pillar = activeRecord ? COLLECTION_TYPE_LABELS[activeRecord.collection_type] : 'Label Kustom';
    const qrPayload = activeRecord
      ? buildQrPayload(activeRecord)
      : `REPOBIG-PKIG-BIG | CALL:${finalCallNumber} | BARCODE:${barcodeValidation.value || '00001'} | TITLE:${titleInput.slice(0, 60)}`;

    return {
      queueKey: activeRecord ? `draft-${activeRecord.id}` : 'draft-manual',
      recordId: activeRecord?.id ?? null,
      record: activeRecord,
      callNumber: finalCallNumber,
      ddcCode: ddcInput.trim(),
      barcodeValue: barcodeValidation.value || '00001',
      title: titleInput.trim() || 'Tanpa Judul',
      secondaryText: secondary,
      pillarLabel: pillar,
      qrPayload,
    };
  }, [activeRecord, barcodeValidation.value, customCallNumber, ddcInput, titleInput]);

  const labelsPerPage = useMemo(() => {
    const cols = Math.max(1, Math.floor((190 + 5) / (design.widthMm + 5)));
    const rows = Math.max(1, Math.floor((273 + 5) / (design.heightMm + 5)));
    return cols * rows;
  }, [design.heightMm, design.widthMm]);

  const estimatedPages = queueItems.length > 0 ? Math.ceil(queueItems.length / labelsPerPage) : 0;

  const rebuildCallNumberFromFields = (
    nextPrefix: string,
    nextDdc: string,
    nextAuthor: string,
    nextTitle: string,
    rec: CollectionRecord | null
  ): string => {
    const built = buildCallNumber({
      collectionType: rec?.collection_type ?? 'PETA',
      ddcCode: nextDdc,
      authorOrCreator: nextAuthor,
      subjectOrRegion: rec?.subject_or_region ?? nextAuthor,
      title: nextTitle,
    });
    return nextPrefix ? `${nextPrefix} ${built}` : built;
  };

  const handleSelectPreviewRecord = (record: CollectionRecord): void => {
    setActiveRecord(record);
    const nextPrefix =
      record.collection_type === 'PETA'
        ? 'P'
        : record.collection_type === 'SERI_BIG'
          ? 'S'
          : record.collection_type === 'KARYA_STAF'
            ? 'K'
            : '';
    const nextDdc = record.ddc_code || (record.collection_type === 'PETA' ? '912' : '526');
    const nextAuthor = record.author_or_creator || record.subject_or_region || 'BIG';
    const nextTitle = record.title;
    const nextBarcode = buildDefaultBarcodeValue(record);

    setPrefixCode(nextPrefix);
    setDdcInput(nextDdc);
    setAuthorInput(nextAuthor);
    setTitleInput(nextTitle);
    setBarcodeInput(nextBarcode);
    setCustomCallNumber(
      record.call_number?.trim() ||
        rebuildCallNumberFromFields(nextPrefix, nextDdc, nextAuthor, nextTitle, record)
    );
  };

  const handleSwitchMode = (mode: LabelMode): void => {
    const nextPreset =
      mode === 'spine_only'
        ? STICKER_PRESETS[2]
        : mode === 'map_qr'
          ? STICKER_PRESETS[3]
          : design.presetId === 'a4_spine_strip'
            ? STICKER_PRESETS[0]
            : STICKER_PRESETS.find((p) => p.id === design.presetId) ?? STICKER_PRESETS[0];

    setDesign({
      ...design,
      mode,
      presetId: nextPreset.id,
      widthMm: nextPreset.id === 'custom' ? design.widthMm : nextPreset.widthMm,
      heightMm: nextPreset.id === 'custom' ? design.heightMm : nextPreset.heightMm,
      elements: createDefaultElements(mode, design.barcodeSize),
    });
  };

  const handleSelectPreset = (presetId: StickerPresetId): void => {
    const preset = STICKER_PRESETS.find((item) => item.id === presetId);
    if (!preset) {
      return;
    }
    setDesign({
      ...design,
      presetId,
      widthMm: presetId === 'custom' ? design.widthMm : preset.widthMm,
      heightMm: presetId === 'custom' ? design.heightMm : preset.heightMm,
    });
  };

  // Hydrate initial preview record if catalog arrives asynchronously after mount
  useEffect(() => {
    if (!hydratedInitialRef.current && records.length > 0 && !activeRecord) {
      hydratedInitialRef.current = true;
      const first = records[0];
      setActiveRecord(first);
      const nextPrefix =
        first.collection_type === 'PETA'
          ? 'P'
          : first.collection_type === 'SERI_BIG'
            ? 'S'
            : first.collection_type === 'KARYA_STAF'
              ? 'K'
              : '';
      const nextDdc = first.ddc_code || (first.collection_type === 'PETA' ? '912' : '526');
      const nextAuthor = first.author_or_creator || first.subject_or_region || 'BIG';
      const nextTitle = first.title;
      setPrefixCode(nextPrefix);
      setDdcInput(nextDdc);
      setAuthorInput(nextAuthor);
      setTitleInput(nextTitle);
      setBarcodeInput(buildDefaultBarcodeValue(first));
      const built = buildCallNumber({
        collectionType: first.collection_type,
        ddcCode: nextDdc,
        authorOrCreator: nextAuthor,
        subjectOrRegion: first.subject_or_region ?? nextAuthor,
        title: nextTitle,
      });
      setCustomCallNumber(first.call_number?.trim() || (nextPrefix ? `${nextPrefix} ${built}` : built));
    }
  }, [activeRecord, records]);

  const handleChangeBarcodeSize = (size: BarcodeSizePreset): void => {
    const scale = size === 'small' ? 0.78 : size === 'large' ? 1.18 : 1;
    const currentBarcode = design.elements.barcode;
    const baseW = design.mode === 'barcode_only' ? 78 : design.mode === 'spine_barcode' ? 52 : 56;
    const baseH = design.mode === 'barcode_only' ? 52 : design.mode === 'spine_barcode' ? 46 : 24;
    const nextW = Math.max(20, Math.min(94, Math.round(baseW * scale)));
    const nextH = Math.max(16, Math.min(94, Math.round(baseH * scale)));
    const nextX = Math.max(0, Math.min(currentBarcode.x, 98 - nextW));
    const nextY = Math.max(0, Math.min(currentBarcode.y, 98 - nextH));

    setDesign({
      ...design,
      barcodeSize: size,
      elements: {
        ...design.elements,
        barcode: {
          ...currentBarcode,
          x: nextX,
          y: nextY,
          w: nextW,
          h: nextH,
        },
      },
    });
  };

  const handleCopyCallNumber = async (): Promise<void> => {
    const text = customCallNumber.trim();
    if (!text) {
      return;
    }
    try {
      await window.repoig.system.copyText(text);
    } catch {
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        // Ignore clipboard errors in restricted environments
      }
    }
    setCopiedCallNumber(true);
    window.setTimeout(() => setCopiedCallNumber(false), 1800);
  };

  const handleAddComposerToQueue = (): void => {
    const key = `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const nextItem: LabelQueueItem = {
      ...livePreviewItem,
      queueKey: activeRecord ? `rec-${activeRecord.id}-${Date.now()}` : key,
    };
    setQueueItems((prev) => [nextItem, ...prev]);
    setFeedback({
      tone: 'success',
      text: `Stiker "${nextItem.title}" ditambahkan ke antrean cetak.`,
    });
  };

  const handleToggleCatalogRecord = (record: CollectionRecord): void => {
    setQueueItems((prev) => {
      const exists = prev.some((item) => item.recordId === record.id);
      if (exists) {
        return prev.filter((item) => item.recordId !== record.id);
      }
      return [...prev, recordToQueueItem(record)];
    });
  };

  const handleSelectAllFilteredCatalog = (): void => {
    setQueueItems((prev) => {
      const existingIds = new Set(prev.map((item) => item.recordId));
      const additions = filteredCatalog
        .filter((rec) => !existingIds.has(rec.id))
        .map(recordToQueueItem);
      return [...prev, ...additions];
    });
  };

  const handleRemoveQueueItem = (queueKey: string): void => {
    setQueueItems((prev) => prev.filter((item) => item.queueKey !== queueKey));
  };

  const handleExportPdf = async (): Promise<void> => {
    if (queueItems.length === 0) {
      return;
    }
    setIsExporting(true);
    setFeedback(null);
    try {
      const fileName = await exportLabelsToPdf(queueItems, design);
      setFeedback({
        tone: 'success',
        text: `Berhasil mengekspor ${queueItems.length} stiker ke PDF A4 (${fileName}).`,
      });
    } catch (error) {
      setFeedback({
        tone: 'error',
        text: error instanceof Error ? error.message : 'Gagal membuat file PDF label.',
      });
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Studio Tab Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-[#AEBFD2] bg-[#E4EBF2] p-1">
          <button
            type="button"
            onClick={() => setActiveTab('compose')}
            className={cn(
              'inline-flex cursor-pointer items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all',
              activeTab === 'compose'
                ? 'bg-[#0B4F9E] text-white shadow-xs'
                : 'text-[#334155] hover:bg-white/70'
            )}
          >
            <PreviewComposeIcon2D active={activeTab === 'compose'} />
            Preview Koleksi &amp; Penyusun Label
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('canvas')}
            className={cn(
              'inline-flex cursor-pointer items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all',
              activeTab === 'canvas'
                ? 'bg-[#0B4F9E] text-white shadow-xs'
                : 'text-[#334155] hover:bg-white/70'
            )}
          >
            <CanvasStudioIcon2D active={activeTab === 'canvas'} />
            Studio Desain (Canvas)
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('print')}
            className={cn(
              'inline-flex cursor-pointer items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all',
              activeTab === 'print'
                ? 'bg-[#0B4F9E] text-white shadow-xs'
                : 'text-[#334155] hover:bg-white/70'
            )}
          >
            <PrintLabelIcon2D active={activeTab === 'print'} />
            Cetak Label &amp; Barcode (PDF)
            {queueItems.length > 0 ? (
              <span className="rounded-full bg-[#F5A623] px-1.5 py-0.5 text-[10px] font-bold text-[#0F172A]">
                {queueItems.length}
              </span>
            ) : null}
          </button>
        </div>

        <div className="hidden items-center gap-2 text-xs text-[#475569] sm:flex">
          <Badge tone="neutral">{design.widthMm} × {design.heightMm} mm</Badge>
          <Badge tone="PETA">
            {LABEL_MODE_OPTIONS.find((m) => m.id === design.mode)?.label}
          </Badge>
        </div>
      </div>

      {feedback ? (
        <div
          className={cn(
            'flex items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-xs font-medium',
            feedback.tone === 'success'
              ? 'border-[#BBF7D0] bg-[#ECFDF5] text-[#15803D]'
              : 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]'
          )}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="cursor-pointer rounded p-0.5 hover:bg-black/5"
            aria-label="Tutup pesan"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}

      {/* TAB 1: Digital Collection Preview + Call Number Builder */}
      {activeTab === 'compose' ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <DigitalCollectionPreview
              records={records}
              selectedRecord={activeRecord}
              onSelectRecord={handleSelectPreviewRecord}
            />
          </div>

          <Card className="flex flex-col border-[#AEBFD2] bg-white lg:col-span-5">
            <div className="border-b border-[#CBD5E1] bg-[#F1F5F9] px-4 py-3.5">
              <h3 className="text-sm font-bold text-[#0F172A]">Penyusun Nomor Panggil &amp; Label</h3>
              <p className="mt-0.5 text-xs text-[#475569]">
                Sesuaikan data nomor panggil atau kode barcode sebelum dimasukkan ke antrean cetak.
              </p>
            </div>

            <div className="flex-1 space-y-3.5 p-4 text-xs">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="space-y-1">
                  <span className="font-semibold text-[#334155]">Kode Koleksi (Opsional)</span>
                  <select
                    value={prefixCode}
                    onChange={(event) => {
                      const nextPrefix = event.target.value;
                      setPrefixCode(nextPrefix);
                      setCustomCallNumber(
                        rebuildCallNumberFromFields(
                          nextPrefix,
                          ddcInput,
                          authorInput,
                          titleInput,
                          activeRecord
                        )
                      );
                    }}
                    className={cn(INPUT_CLASS_NAME, 'w-full')}
                  >
                    {COLLECTION_PREFIX_OPTIONS.map((opt) => (
                      <option key={opt.value || 'none'} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="font-semibold text-[#334155]">Nomor DDC</span>
                  <input
                    type="text"
                    value={ddcInput}
                    onChange={(event) => {
                      const nextDdc = event.target.value;
                      setDdcInput(nextDdc);
                      setCustomCallNumber(
                        rebuildCallNumberFromFields(
                          prefixCode,
                          nextDdc,
                          authorInput,
                          titleInput,
                          activeRecord
                        )
                      );
                    }}
                    placeholder="cth: 912.598"
                    className={cn(INPUT_CLASS_NAME, 'w-full font-mono')}
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="space-y-1">
                  <span className="font-semibold text-[#334155]">Pengarang / Wilayah</span>
                  <input
                    type="text"
                    value={authorInput}
                    onChange={(event) => {
                      const nextAuthor = event.target.value;
                      setAuthorInput(nextAuthor);
                      setCustomCallNumber(
                        rebuildCallNumberFromFields(
                          prefixCode,
                          ddcInput,
                          nextAuthor,
                          titleInput,
                          activeRecord
                        )
                      );
                    }}
                    placeholder="Nama pengarang / daerah"
                    className={cn(INPUT_CLASS_NAME, 'w-full')}
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-semibold text-[#334155]">Judul Koleksi</span>
                  <input
                    type="text"
                    value={titleInput}
                    onChange={(event) => {
                      const nextTitle = event.target.value;
                      setTitleInput(nextTitle);
                      setCustomCallNumber(
                        rebuildCallNumberFromFields(
                          prefixCode,
                          ddcInput,
                          authorInput,
                          nextTitle,
                          activeRecord
                        )
                      );
                    }}
                    placeholder="Judul peta / buku"
                    className={cn(INPUT_CLASS_NAME, 'w-full')}
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="space-y-1">
                  <span className="font-semibold text-[#334155]">Kode Barcode (Code-39)</span>
                  <input
                    type="text"
                    value={barcodeInput}
                    onChange={(event) => setBarcodeInput(event.target.value.toUpperCase())}
                    placeholder="cth: P00001"
                    className={cn(INPUT_CLASS_NAME, 'w-full font-mono')}
                  />
                  {barcodeValidation.hadInvalid ? (
                    <span className="block text-[10px] text-[#B45309]">
                      Karakter khusus diabaikan. Terpakai: {barcodeValidation.value || '00001'}
                    </span>
                  ) : null}
                </label>

                <label className="space-y-1">
                  <span className="font-semibold text-[#334155]">Ukuran Barcode</span>
                  <select
                    value={design.barcodeSize}
                    onChange={(event) =>
                      handleChangeBarcodeSize(event.target.value as BarcodeSizePreset)
                    }
                    className={cn(INPUT_CLASS_NAME, 'w-full')}
                  >
                    <option value="small">Kecil</option>
                    <option value="medium">Sedang</option>
                    <option value="large">Besar</option>
                  </select>
                </label>
              </div>

              <label className="block space-y-1">
                <span className="font-semibold text-[#334155]">
                  Hasil Nomor Panggil (Edit Manual Jika Perlu)
                </span>
                <input
                  type="text"
                  value={customCallNumber}
                  onChange={(event) => setCustomCallNumber(event.target.value)}
                  className={cn(
                    INPUT_CLASS_NAME,
                    'w-full border-[#93C5FD] bg-[#F8FAFC] font-mono text-sm font-bold text-[#0B4F9E]'
                  )}
                />
              </label>

              {/* Quick mode pills */}
              <div className="flex flex-wrap gap-1.5">
                {LABEL_MODE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSwitchMode(opt.id)}
                    className={cn(
                      'cursor-pointer rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors',
                      design.mode === opt.id
                        ? 'border-[#0B4F9E] bg-[#EFF6FF] text-[#0B4F9E]'
                        : 'border-[#CBD5E1] bg-white text-[#475569] hover:bg-[#F1F5F9]'
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {/* Live sticker preview box */}
              <div className="space-y-2 rounded-xl border border-dashed border-[#94A3B8] bg-[#F8FAFC] p-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#475569]">
                    Preview Stiker ({LABEL_MODE_OPTIONS.find((m) => m.id === design.mode)?.label})
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('canvas')}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#96B8E2] bg-[#D0E2F7] px-2.5 py-1 text-[11px] font-semibold text-[#0B4F9E] transition-colors hover:bg-[#BFD7F3]"
                  >
                    <CanvasLayoutIcon2D className="h-3.5 w-3.5 shrink-0" />
                    Atur Posisi &amp; Warna
                  </button>
                </div>

                <div className="flex items-center justify-center py-2">
                  <LabelRenderer
                    item={livePreviewItem}
                    design={design}
                    widthPx={design.widthMm < 55 ? 190 : 300}
                    className="shadow-sm"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 border-t border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <Button
                variant="outline"
                onClick={() => void handleCopyCallNumber()}
                icon={
                  copiedCallNumber ? (
                    <Check className="h-4 w-4 text-[#15803D]" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )
                }
                className="justify-center"
              >
                {copiedCallNumber ? 'Tersalin' : 'Salin Nomor'}
              </Button>

              <Button
                variant="primary"
                onClick={handleAddComposerToQueue}
                icon={<Plus className="h-4 w-4" />}
                className="justify-center"
              >
                Masukkan ke Antrean
              </Button>
            </div>
          </Card>
        </div>
      ) : null}

      {/* TAB 2: Full Canva-like Interactive Designer */}
      {activeTab === 'canvas' ? (
        <LabelCanvasEditor
          previewItem={livePreviewItem}
          design={design}
          onDesignChange={setDesign}
          onSwitchMode={handleSwitchMode}
          onSelectPreset={handleSelectPreset}
          onChangeBarcodeSize={handleChangeBarcodeSize}
        />
      ) : null}

      {/* TAB 3: Batch Print Queue & A4 PDF Export */}
      {activeTab === 'print' ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left: Select from Catalog */}
          <Card className="flex flex-col overflow-hidden border-[#AEBFD2] bg-white lg:col-span-4">
            <div className="space-y-2.5 border-b border-[#CBD5E1] bg-[#F1F5F9] p-3.5">
              <div>
                <h3 className="text-sm font-bold text-[#0F172A]">Pilih dari Katalog Cepat</h3>
                <p className="text-xs text-[#475569]">
                  Centang koleksi yang ingin dicetak labelnya.
                </p>
              </div>

              <input
                type="text"
                value={catalogSearch}
                onChange={(event) => setCatalogSearch(event.target.value)}
                placeholder="Filter judul / no. panggil..."
                className={cn(INPUT_CLASS_NAME, 'h-8 w-full text-xs')}
              />

              <div className="flex items-center justify-between gap-2">
                <select
                  value={catalogFilter}
                  onChange={(event) =>
                    setCatalogFilter(event.target.value as CollectionType | 'ALL')
                  }
                  className={cn(INPUT_CLASS_NAME, 'h-8 flex-1 text-xs')}
                >
                  <option value="ALL">Semua Pilar ({records.length})</option>
                  <option value="PETA">Peta / Kartografi</option>
                  <option value="SERI_BIG">Terbitan Seri BIG</option>
                  <option value="KARYA_STAF">Karya Ilmiah Staf</option>
                  <option value="EBOOK_OA">E-Book Open Access</option>
                </select>

                <Button
                  variant="outline"
                  onClick={handleSelectAllFilteredCatalog}
                  disabled={filteredCatalog.length === 0}
                  className="h-8 px-2.5 text-[11px]"
                >
                  Pilih Semua
                </Button>
              </div>
            </div>

            <div className="max-h-[500px] flex-1 divide-y divide-[#E2E8F0] overflow-y-auto">
              {filteredCatalog.length === 0 ? (
                <div className="p-6 text-center text-xs text-[#64748B]">
                  Belum ada koleksi yang sesuai filter.
                </div>
              ) : (
                filteredCatalog.map((record) => {
                  const isChecked = selectedRecordIds.has(record.id);
                  return (
                    <button
                      key={record.id}
                      type="button"
                      onClick={() => handleToggleCatalogRecord(record)}
                      className={cn(
                        'flex w-full cursor-pointer items-start gap-2.5 px-3.5 py-2.5 text-left transition-colors',
                        isChecked ? 'bg-[#EFF6FF]' : 'hover:bg-[#F8FAFC]'
                      )}
                    >
                      <span className="mt-0.5 shrink-0">
                        {isChecked ? (
                          <CheckSquare className="h-4 w-4 text-[#0B4F9E]" />
                        ) : (
                          <Square className="h-4 w-4 text-[#94A3B8]" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge tone={record.collection_type}>
                            {COLLECTION_TYPE_LABELS[record.collection_type]}
                          </Badge>
                          <span className="font-mono text-[10px] font-bold text-[#0F172A]">
                            {record.call_number || 'Tanpa No.'}
                          </span>
                        </div>
                        <div className="mt-1 truncate text-xs font-medium text-[#1E293B]">
                          {record.title}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </Card>

          {/* Right: Mode, Controls & Queue Grid */}
          <Card className="flex flex-col overflow-hidden border-[#AEBFD2] bg-white lg:col-span-8">
            <div className="space-y-3 border-b border-[#CBD5E1] bg-[#F1F5F9] p-4">
              {/* Mode selector + Export button */}
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap gap-1.5">
                  {LABEL_MODE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSwitchMode(opt.id)}
                      className={cn(
                        'cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors',
                        design.mode === opt.id
                          ? 'border-[#0B4F9E] bg-[#0B4F9E] text-white'
                          : 'border-[#CBD5E1] bg-white text-[#334155] hover:bg-[#E2E8F0]'
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  {queueItems.length > 0 ? (
                    <Button
                      variant="ghost"
                      onClick={() => setQueueItems([])}
                      icon={<Trash2 className="h-3.5 w-3.5" />}
                      className="h-9 px-2.5 text-xs text-[#B91C1C]"
                    >
                      Kosongkan
                    </Button>
                  ) : null}
                  <Button
                    variant="primary"
                    onClick={() => void handleExportPdf()}
                    disabled={queueItems.length === 0 || isExporting}
                    icon={<FileDown className="h-4 w-4" />}
                    className="h-9 text-xs"
                  >
                    {isExporting
                      ? 'Menyusun PDF...'
                      : `Simpan PDF (${queueItems.length} stiker)`}
                  </Button>
                </div>
              </div>

              {/* Paper / Barcode / DDC options */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[#CBD5E1] pt-3 text-xs">
                <label className="flex cursor-pointer items-center gap-1.5 font-medium text-[#1E293B]">
                  <input
                    type="checkbox"
                    checked={design.theme.showInstitutionName}
                    onChange={(event) =>
                      setDesign({
                        ...design,
                        theme: { ...design.theme, showInstitutionName: event.target.checked },
                      })
                    }
                    className="h-3.5 w-3.5 accent-[#0B4F9E]"
                  />
                  Tampilkan nama instansi
                </label>

                <label className="flex cursor-pointer items-center gap-1.5 font-medium text-[#1E293B]">
                  <input
                    type="checkbox"
                    checked={design.theme.useDdcColorCode}
                    onChange={(event) =>
                      setDesign({
                        ...design,
                        theme: { ...design.theme, useDdcColorCode: event.target.checked },
                      })
                    }
                    className="h-3.5 w-3.5 accent-[#0B4F9E]"
                  />
                  Kode Warna DDC (000–900)
                </label>

                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-[#475569]">Kertas / Stiker:</span>
                  <select
                    value={design.presetId}
                    onChange={(event) =>
                      handleSelectPreset(event.target.value as StickerPresetId)
                    }
                    className={cn(INPUT_CLASS_NAME, 'h-8 text-xs')}
                  >
                    {STICKER_PRESETS.map((preset) => (
                      <option key={preset.id} value={preset.id}>
                        {preset.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-[#475569]">Ukuran Barcode:</span>
                  <select
                    value={design.barcodeSize}
                    onChange={(event) =>
                      handleChangeBarcodeSize(event.target.value as BarcodeSizePreset)
                    }
                    className={cn(INPUT_CLASS_NAME, 'h-8 text-xs')}
                  >
                    <option value="small">Kecil</option>
                    <option value="medium">Sedang</option>
                    <option value="large">Besar</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab('canvas')}
                  className="ml-auto inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#96B8E2] bg-[#D0E2F7] px-3 py-1.5 text-xs font-semibold text-[#0B4F9E] transition-colors hover:bg-[#BFD7F3]"
                >
                  <CanvasLayoutIcon2D className="h-4 w-4 shrink-0" />
                  Kustomisasi di Canvas
                </button>
              </div>
            </div>

            {/* Print Preview Queue Area */}
            <div className="min-h-[380px] flex-1 bg-[#F8FAFC] p-4">
              {queueItems.length === 0 ? (
                <div className="flex h-full min-h-[320px] flex-col items-center justify-center rounded-xl border border-dashed border-[#CBD5E1] bg-white p-8 text-center">
                  <Printer className="h-8 w-8 text-[#94A3B8]" />
                  <p className="mt-3 text-sm font-bold text-[#334155]">
                    Belum ada stiker di antrean cetak
                  </p>
                  <p className="mt-1 max-w-sm text-xs text-[#64748B]">
                    Centang koleksi dari daftar katalog di sebelah kiri atau tambahkan dari tab
                    Preview Koleksi &amp; Penyusun Label.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569]">
                    <span>
                      Menampilkan <strong>{queueItems.length}</strong> stiker • Estimasi{' '}
                      <strong>{estimatedPages} lembar A4</strong> ({labelsPerPage} stiker/lembar)
                    </span>
                    <span className="font-mono text-[11px]">
                      Ukuran cetak: {design.widthMm} × {design.heightMm} mm
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {queueItems.map((item) => (
                      <div
                        key={item.queueKey}
                        className="group relative flex flex-col items-center rounded-xl border border-[#CBD5E1] bg-white p-3 shadow-2xs"
                      >
                        <button
                          type="button"
                          onClick={() => handleRemoveQueueItem(item.queueKey)}
                          title="Hapus dari antrean"
                          className="absolute top-2 right-2 cursor-pointer rounded-full border border-[#E2E8F0] bg-white p-1 text-[#64748B] opacity-80 transition-colors hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>

                        <LabelRenderer
                          item={item}
                          design={design}
                          widthPx={design.widthMm < 55 ? 160 : 280}
                        />

                        <div className="mt-2 w-full truncate text-center text-[11px] font-medium text-[#475569]">
                          {item.title}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
