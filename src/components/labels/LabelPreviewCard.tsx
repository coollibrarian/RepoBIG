import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Card } from '@/components/ui/Card';
import { COLLECTION_TYPE_LABELS } from '@/utils/formatters';
import type { ReactElement } from 'react';
import type { CollectionRecord } from '@/types/collection';

export interface LabelPreviewCardProps {
  record: CollectionRecord;
}

/**
 * Extracts optional NLP or secondary code from extra_metadata for label display.
 */
export function getLabelSecondaryCode(record: CollectionRecord): string {
  try {
    const extra = JSON.parse(record.extra_metadata || '{}') as Record<string, string>;
    if (record.collection_type === 'PETA' && extra.nlp) {
      return `NLP: ${extra.nlp}${extra.skala ? ` (${extra.skala})` : ''}`;
    }
    if (record.collection_type === 'SERI_BIG' && extra.volume_edisi) {
      return extra.volume_edisi;
    }
    if (record.collection_type === 'KARYA_STAF' && extra.jenjang) {
      return `${extra.jenjang} — ${extra.universitas ?? ''}`.trim();
    }
    return record.publish_year ? `Tahun ${record.publish_year}` : '';
  } catch {
    return '';
  }
}

/**
 * Builds the encoded QR string for a catalog record.
 */
export function buildQrPayload(record: CollectionRecord): string {
  return [
    'REPOIG-PKIG-BIG',
    `ID:${record.id}`,
    `TYPE:${record.collection_type}`,
    `CALL:${record.call_number ?? '-'}`,
    `TITLE:${record.title.slice(0, 80)}`,
  ].join(' | ');
}

/**
 * Printable label preview card showing call number, pillar/NLP, title, and QR code.
 */
export function LabelPreviewCard({ record }: LabelPreviewCardProps): ReactElement {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  useEffect(() => {
    let cancelled = false;
    void QRCode.toDataURL(buildQrPayload(record), {
      width: 140,
      margin: 1,
      errorCorrectionLevel: 'M',
    }).then((url) => {
      if (!cancelled) {
        setQrDataUrl(url);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [record]);

  const secondaryCode = getLabelSecondaryCode(record);

  return (
    <Card className="flex items-center justify-between gap-3 border-dashed border-[#CBD5E1] p-3.5">
      <div className="min-w-0 flex-1 space-y-1">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-[#1E3A8A]">
          PKIG BIG • {COLLECTION_TYPE_LABELS[record.collection_type]}
        </div>
        <div className="font-mono text-base font-bold text-[#0F172A]">
          {record.call_number || 'TANPA NO. PANGGIL'}
        </div>
        {secondaryCode ? (
          <div className="truncate font-mono text-xs text-[#475569]">{secondaryCode}</div>
        ) : null}
        <div className="line-clamp-2 text-xs text-[#64748B]">{record.title}</div>
      </div>

      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded border border-[#E2E8F0] bg-white p-1">
        {qrDataUrl ? (
          <img src={qrDataUrl} alt={`QR ${record.title}`} className="h-full w-full" />
        ) : (
          <span className="text-[10px] text-[#94A3B8]">QR...</span>
        )}
      </div>
    </Card>
  );
}
