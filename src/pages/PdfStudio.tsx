import { useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import { CompressPdfTool, SplitPdfTool } from '@/components/pdf/CompressAndSplitTools';
import { ConvertToPdfTool, MergePdfTool } from '@/components/pdf/ConvertAndMergeTools';
import { PdfMetadataTool, PdfToImageTool } from '@/components/pdf/ImageAndMetadataTools';
import {
  OrganizeRotateTool,
  WatermarkPageNumberTool,
} from '@/components/pdf/OrganizeAndEnhanceTools';
import {
  CompressPdfIcon2D,
  ConvertToPdfIcon2D,
  MergePdfIcon2D,
  MetadataIcon2D,
  OrganizeRotateIcon2D,
  PdfToImageIcon2D,
  SplitPdfIcon2D,
  WatermarkIcon2D,
} from '@/components/pdf/PdfToolIcons2D';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/utils/cn';
import type { ReactElement } from 'react';
import type { CollectionRecord } from '@/types/collection';

export interface PdfStudioProps {
  records: CollectionRecord[];
  /** When true (Reader / User portal), hides Watermark & Metadata tools and disables RepoBIG catalog picking. */
  isUserMode?: boolean;
}

type PdfToolId =
  | 'convert'
  | 'merge'
  | 'compress'
  | 'split'
  | 'organize'
  | 'watermark'
  | 'to_image'
  | 'metadata';

interface PdfToolMeta {
  id: PdfToolId;
  label: string;
  desc: string;
  icon: ReactElement;
  accent: string;
}

const PDF_TOOLS: PdfToolMeta[] = [
  {
    id: 'convert',
    label: 'Ubah ke PDF',
    desc: 'JPG, PNG, WebP, TXT, CSV, XLSX',
    icon: <ConvertToPdfIcon2D />,
    accent: 'bg-[#EFF6FF]',
  },
  {
    id: 'merge',
    label: 'Merge PDF',
    desc: 'Gabungkan banyak file PDF',
    icon: <MergePdfIcon2D />,
    accent: 'bg-[#FEF3C7]',
  },
  {
    id: 'compress',
    label: 'Compress PDF',
    desc: 'Minimum, Standard, Max',
    icon: <CompressPdfIcon2D />,
    accent: 'bg-[#DCFCE7]',
  },
  {
    id: 'split',
    label: 'Split PDF',
    desc: 'Pisah rentang / per N halaman',
    icon: <SplitPdfIcon2D />,
    accent: 'bg-[#FEE2E2]',
  },
  {
    id: 'organize',
    label: 'Atur & Putar',
    desc: 'Urutkan, rotasi, hapus halaman',
    icon: <OrganizeRotateIcon2D />,
    accent: 'bg-[#EDE9FE]',
  },
  {
    id: 'watermark',
    label: 'Watermark & No.',
    desc: 'Stempel BIG & nomor halaman',
    icon: <WatermarkIcon2D />,
    accent: 'bg-[#E0F2FE]',
  },
  {
    id: 'to_image',
    label: 'PDF ke Gambar',
    desc: 'Ekspor halaman ke PNG / JPG',
    icon: <PdfToImageIcon2D />,
    accent: 'bg-[#FCE7F3]',
  },
  {
    id: 'metadata',
    label: 'Edit Metadata',
    desc: 'Judul, pengarang & kata kunci',
    icon: <MetadataIcon2D />,
    accent: 'bg-[#E2E8F0]',
  },
];

/**
 * Offline iLovePDF-style document workbench for Super Admin and Admin users
 * inside the Alat Pustakawan sidebar group.
 */
export function PdfStudio({ records, isUserMode = false }: PdfStudioProps): ReactElement {
  const [activeTool, setActiveTool] = useState<PdfToolId>('merge');
  const [status, setStatus] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const visibleTools = isUserMode
    ? PDF_TOOLS.filter((tool) => tool.id !== 'watermark' && tool.id !== 'metadata')
    : PDF_TOOLS;

  const allowCatalogPicker = !isUserMode;

  const handleSwitchTool = (id: PdfToolId): void => {
    setActiveTool(id);
    setStatus(null);
  };

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#0F172A]">Studio PDF Offline</h2>
          <p className="mt-0.5 text-xs text-[#475569]">
            {isUserMode
              ? 'Pilih berkas PDF dari perangkat lokal Anda untuk diubah, digabung, dikompres, atau dipisah tanpa internet.'
              : 'Alat pengolahan dokumen PDF lengkap tanpa internet untuk mendukung tugas pustakawan & pengelolaan arsip BIG.'}
          </p>
        </div>
        <Badge tone="success" className="gap-1.5 px-3 py-1">
          <ShieldCheck className="h-3.5 w-3.5" />
          100% Lokal &amp; Offline
        </Badge>
      </div>

      {/* Tool Selector Grid */}
      <div
        className={cn(
          'grid grid-cols-2 gap-2.5 sm:grid-cols-3',
          isUserMode ? 'lg:grid-cols-6' : 'sm:grid-cols-4 lg:grid-cols-8'
        )}
      >
        {visibleTools.map((tool) => {
          const isActive = activeTool === tool.id;
          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => handleSwitchTool(tool.id)}
              className={cn(
                'flex cursor-pointer flex-col items-start rounded-xl border p-3 text-left transition-all',
                isActive
                  ? 'border-[#0B4F9E] bg-[#FFFFFF] shadow-sm ring-1 ring-[#0B4F9E]'
                  : 'border-[#CBD5E1] bg-[#FFFFFF]/80 hover:border-[#93C5FD] hover:bg-white'
              )}
            >
              <div className={cn('flex h-10 w-10 items-center justify-center rounded-xl', tool.accent)}>
                {tool.icon}
              </div>
              <div className="mt-2 text-xs font-bold leading-tight text-[#0F172A]">
                {tool.label}
              </div>
              <div className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-[#64748B]">
                {tool.desc}
              </div>
            </button>
          );
        })}
      </div>

      {status ? (
        <div
          className={cn(
            'flex items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-xs font-medium',
            status.tone === 'success'
              ? 'border-[#BBF7D0] bg-[#ECFDF5] text-[#15803D]'
              : 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]'
          )}
        >
          <span>{status.text}</span>
          <button
            type="button"
            onClick={() => setStatus(null)}
            className="cursor-pointer rounded p-0.5 hover:bg-black/5"
            aria-label="Tutup pesan"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}

      {/* Active Tool Workspace */}
      {activeTool === 'convert' ? <ConvertToPdfTool onStatus={setStatus} /> : null}
      {activeTool === 'merge' ? (
        <MergePdfTool
          records={records}
          allowCatalogPicker={allowCatalogPicker}
          onStatus={setStatus}
        />
      ) : null}
      {activeTool === 'compress' ? (
        <CompressPdfTool
          records={records}
          allowCatalogPicker={allowCatalogPicker}
          onStatus={setStatus}
        />
      ) : null}
      {activeTool === 'split' ? (
        <SplitPdfTool
          records={records}
          allowCatalogPicker={allowCatalogPicker}
          onStatus={setStatus}
        />
      ) : null}
      {activeTool === 'organize' ? (
        <OrganizeRotateTool
          records={records}
          allowCatalogPicker={allowCatalogPicker}
          onStatus={setStatus}
        />
      ) : null}
      {!isUserMode && activeTool === 'watermark' ? (
        <WatermarkPageNumberTool records={records} onStatus={setStatus} />
      ) : null}
      {activeTool === 'to_image' ? (
        <PdfToImageTool
          records={records}
          allowCatalogPicker={allowCatalogPicker}
          onStatus={setStatus}
        />
      ) : null}
      {!isUserMode && activeTool === 'metadata' ? (
        <PdfMetadataTool records={records} onStatus={setStatus} />
      ) : null}
    </div>
  );
}
