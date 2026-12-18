import { useMemo, useState } from 'react';
import { jsPDF } from 'jspdf';
import { CheckSquare, FileDown, QrCode, Square } from 'lucide-react';
import QRCode from 'qrcode';
import {
  buildQrPayload,
  getLabelSecondaryCode,
  LabelPreviewCard,
} from '@/components/labels/LabelPreviewCard';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { INPUT_CLASS_NAME } from '@/components/ui/FormField';
import { COLLECTION_TYPE_LABELS } from '@/utils/formatters';
import type { ReactElement } from 'react';
import type { CollectionRecord } from '@/types/collection';
import type { CollectionType } from '@/types/ipc';

export interface LabelStudioProps {
  records: CollectionRecord[];
}

/**
 * Batch label selection, live preview, and A4 PDF + QR Code exporter.
 */
export function LabelStudio({ records }: LabelStudioProps): ReactElement {
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [pillarFilter, setPillarFilter] = useState<CollectionType | 'ALL'>('ALL');
  const [isExporting, setIsExporting] = useState(false);
  const [exportMessage, setExportMessage] = useState<string | null>(null);

  const filteredRecords = useMemo(() => {
    if (pillarFilter === 'ALL') {
      return records;
    }
    return records.filter((item) => item.collection_type === pillarFilter);
  }, [records, pillarFilter]);

  const selectedRecords = useMemo(
    () => records.filter((item) => selectedIds.has(item.id)),
    [records, selectedIds]
  );

  const toggleSelect = (id: number): void => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleSelectAllFiltered = (): void => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      for (const item of filteredRecords) {
        next.add(item.id);
      }
      return next;
    });
  };

  const handleClearSelection = (): void => {
    setSelectedIds(new Set());
  };

  const handleExportA4Pdf = async (): Promise<void> => {
    if (selectedRecords.length === 0) {
      return;
    }

    setIsExporting(true);
    setExportMessage(null);

    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      const marginX = 12;
      const marginY = 14;
      const gapX = 6;
      const gapY = 6;
      const labelWidth = 90;
      const labelHeight = 62;
      const cols = 2;
      const rowsPerPage = 4;
      const perPage = cols * rowsPerPage;

      for (let index = 0; index < selectedRecords.length; index += 1) {
        const record = selectedRecords[index];
        if (index > 0 && index % perPage === 0) {
          doc.addPage();
        }

        const slotIndex = index % perPage;
        const col = slotIndex % cols;
        const row = Math.floor(slotIndex / cols);

        const x = marginX + col * (labelWidth + gapX);
        const y = marginY + row * (labelHeight + gapY);

        doc.setDrawColor(148, 163, 184);
        doc.setLineWidth(0.3);
        doc.rect(x, y, labelWidth, labelHeight);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(30, 58, 138);
        doc.text(
          `PKIG BIG • ${COLLECTION_TYPE_LABELS[record.collection_type].toUpperCase()}`,
          x + 4,
          y + 7
        );

        doc.setDrawColor(226, 232, 240);
        doc.line(x + 4, y + 9.5, x + labelWidth - 4, y + 9.5);

        const qrDataUrl = await QRCode.toDataURL(buildQrPayload(record), {
          width: 180,
          margin: 1,
          errorCorrectionLevel: 'M',
        });

        const qrSize = 23;
        doc.addImage(qrDataUrl, 'PNG', x + labelWidth - qrSize - 4, y + 13, qrSize, qrSize);

        const textWidth = labelWidth - qrSize - 11;

        doc.setFont('courier', 'bold');
        doc.setFontSize(12);
        doc.setTextColor(15, 23, 42);
        const callNumberText = record.call_number?.trim() || 'TANPA NO. PANGGIL';
        const callLines = doc.splitTextToSize(callNumberText, textWidth) as string[];
        doc.text(callLines.slice(0, 2), x + 4, y + 17);

        const secondaryCode = getLabelSecondaryCode(record);
        if (secondaryCode) {
          doc.setFont('courier', 'normal');
          doc.setFontSize(8);
          doc.setTextColor(71, 85, 105);
          const secLines = doc.splitTextToSize(secondaryCode, textWidth) as string[];
          doc.text(secLines.slice(0, 2), x + 4, y + 27);
        }

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(51, 65, 85);
        const titleLines = doc.splitTextToSize(record.title, labelWidth - 8) as string[];
        doc.text(titleLines.slice(0, 3), x + 4, y + 43);

        if (record.publish_year) {
          doc.setFont('courier', 'normal');
          doc.setFontSize(7.5);
          doc.setTextColor(100, 116, 139);
          doc.text(`Tahun: ${record.publish_year}`, x + 4, y + labelHeight - 4);
        }
      }

      const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      const fileName = `RepoIG_Label_A4_${today}.pdf`;
      doc.save(fileName);
      setExportMessage(
        `Berhasil mengekspor ${selectedRecords.length} label ke PDF A4 (${fileName}).`
      );
    } catch (error) {
      setExportMessage(error instanceof Error ? error.message : 'Gagal membuat file PDF label A4.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-[#0F172A]">Label Studio</h2>
          <p className="mt-1 text-sm text-[#64748B]">
            Pilih beberapa koleksi untuk mencetak label Nomor Panggil &amp; QR Code ke PDF ukuran A4
            (8 label per lembar).
          </p>
        </div>

        <Button
          variant="primary"
          onClick={() => void handleExportA4Pdf()}
          disabled={selectedRecords.length === 0 || isExporting}
          icon={<FileDown className="h-4 w-4" />}
        >
          {isExporting ? 'Menyusun PDF...' : `Ekspor PDF A4 (${selectedRecords.length} Dipilih)`}
        </Button>
      </div>

      {exportMessage ? (
        <Card className="border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3 text-sm text-[#15803D]">
          {exportMessage}
        </Card>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="overflow-hidden lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
            <div className="flex items-center gap-2">
              <select
                value={pillarFilter}
                onChange={(event) => setPillarFilter(event.target.value as CollectionType | 'ALL')}
                className={INPUT_CLASS_NAME}
                aria-label="Filter Pilar Label Studio"
              >
                <option value="ALL">Semua Pilar ({records.length})</option>
                <option value="PETA">Peta / Kartografi</option>
                <option value="SERI_BIG">Terbitan Seri BIG</option>
                <option value="KARYA_STAF">Karya Ilmiah Staf</option>
                <option value="EBOOK_OA">E-Book Open Access</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                onClick={handleSelectAllFiltered}
                disabled={filteredRecords.length === 0}
                className="h-8 px-2.5 text-xs"
              >
                Pilih Semua
              </Button>
              <Button
                variant="ghost"
                onClick={handleClearSelection}
                disabled={selectedIds.size === 0}
                className="h-8 px-2.5 text-xs"
              >
                Kosongkan
              </Button>
            </div>
          </div>

          <div className="max-h-[540px] divide-y divide-[#E2E8F0] overflow-y-auto">
            {filteredRecords.length === 0 ? (
              <div className="px-4 py-10 text-center text-sm text-[#64748B]">
                Belum ada koleksi yang tersedia untuk dicetak labelnya.
              </div>
            ) : (
              filteredRecords.map((record) => {
                const isSelected = selectedIds.has(record.id);
                return (
                  <button
                    key={record.id}
                    type="button"
                    onClick={() => toggleSelect(record.id)}
                    className="flex w-full items-start gap-3 px-4 py-3 text-left transition-colors duration-150 hover:bg-slate-50"
                  >
                    <span className="mt-0.5 text-[#1E3A8A]">
                      {isSelected ? (
                        <CheckSquare className="h-4 w-4" />
                      ) : (
                        <Square className="h-4 w-4 text-[#94A3B8]" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone={record.collection_type}>
                          {COLLECTION_TYPE_LABELS[record.collection_type]}
                        </Badge>
                        <span className="font-mono text-xs font-semibold text-[#0F172A]">
                          {record.call_number || 'Belum ada No. Panggil'}
                        </span>
                      </div>
                      <div className="mt-1 truncate text-sm font-medium text-[#0F172A]">
                        {record.title}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </Card>

        <div className="space-y-3 lg:col-span-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#0F172A]">
            <QrCode className="h-4 w-4 text-[#1E3A8A]" />
            <span>Pratinjau Label ({selectedRecords.length})</span>
          </div>

          {selectedRecords.length === 0 ? (
            <Card className="p-8 text-center text-sm text-[#64748B]">
              Centang minimal 1 koleksi di sebelah kiri untuk melihat pratinjau label dan QR Code.
            </Card>
          ) : (
            <div className="max-h-[540px] space-y-3 overflow-y-auto pr-1">
              {selectedRecords.map((record) => (
                <LabelPreviewCard key={record.id} record={record} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
