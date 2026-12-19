import { useEffect, useState } from 'react';
import { BookOpen, FileText, GraduationCap, Map as MapIcon } from 'lucide-react';
import { renderPdfThumbnailRange } from '@/utils/pdfEngine';
import { cn } from '@/utils/cn';
import { COLLECTION_TYPE_LABELS } from '@/utils/formatters';
import type { ReactElement } from 'react';
import type { CollectionRecord } from '@/types/collection';
import type { CollectionType } from '@/types/ipc';

export interface BookCover3DProps {
  record: CollectionRecord;
  size?: 'sm' | 'lg';
  flat?: boolean;
  indexBadge?: number;
  onClick?: () => void;
  className?: string;
}

const COVER_CACHE = new Map<string, string>();
const COVER_PENDING = new Map<string, Promise<string | null>>();

const PILLAR_GRADIENT: Record<CollectionType, string> = {
  PETA: 'from-sky-900 via-sky-800 to-cyan-700',
  SERI_BIG: 'from-slate-900 via-blue-950 to-indigo-900',
  KARYA_STAF: 'from-indigo-950 via-blue-900 to-slate-800',
  EBOOK_OA: 'from-[#1E3A8A] via-blue-800 to-sky-700',
};

function PillarFallbackIcon({ type, className }: { type: CollectionType; className: string }): ReactElement {
  switch (type) {
    case 'PETA':
      return <MapIcon className={className} />;
    case 'SERI_BIG':
      return <FileText className={className} />;
    case 'KARYA_STAF':
      return <GraduationCap className={className} />;
    case 'EBOOK_OA':
      return <BookOpen className={className} />;
  }
}

async function loadCoverDataUrl(filePath: string, widthPx: number): Promise<string | null> {
  const cacheKey = `${filePath}:${widthPx}`;
  const cached = COVER_CACHE.get(cacheKey);
  if (cached) {
    return cached;
  }
  const existingPromise = COVER_PENDING.get(cacheKey);
  if (existingPromise) {
    return existingPromise;
  }

  const task = (async (): Promise<string | null> => {
    try {
      // 1. Check persistent disk thumbnail cache first for instant loads at 100K scale
      if (window.repoig?.storage?.getCoverThumbnail) {
        const diskThumb = await window.repoig.storage.getCoverThumbnail(filePath);
        if (diskThumb.success && diskThumb.data) {
          COVER_CACHE.set(cacheKey, diskThumb.data);
          return diskThumb.data;
        }
      }

      const response = await window.repoig.storage.openFile(filePath);
      if (!response.success || !response.data) {
        return null;
      }

      const { bytes, mimeType } = response.data;
      if (mimeType.startsWith('image/')) {
        const blob = new Blob([new Uint8Array(bytes)], { type: mimeType });
        const objectUrl = URL.createObjectURL(blob);
        COVER_CACHE.set(cacheKey, objectUrl);
        return objectUrl;
      }

      if (mimeType === 'application/pdf') {
        const thumbs = await renderPdfThumbnailRange(new Uint8Array(bytes), [1], Math.max(widthPx, 280));
        const first = thumbs[0];
        if (first?.dataUrl) {
          COVER_CACHE.set(cacheKey, first.dataUrl);
          if (window.repoig?.storage?.saveCoverThumbnail) {
            void window.repoig.storage.saveCoverThumbnail(filePath, first.dataUrl);
          }
          return first.dataUrl;
        }
      }
      return null;
    } catch {
      return null;
    } finally {
      COVER_PENDING.delete(cacheKey);
    }
  })();

  COVER_PENDING.set(cacheKey, task);
  return task;
}

/**
 * Renders a realistic 3D book/collection cover mockup using CSS 3D perspective.
 * Lazily renders page 1 of local PDF attachments via pdfjs-dist and caches the thumbnail.
 */
export function BookCover3D({
  record,
  size = 'sm',
  flat = false,
  indexBadge,
  onClick,
  className,
}: BookCover3DProps): ReactElement {
  const targetWidth = size === 'lg' ? 420 : 140;
  const cacheKey = record.file_path ? `${record.file_path}:${targetWidth}` : null;
  const [coverUrl, setCoverUrl] = useState<string | null>(() =>
    cacheKey ? (COVER_CACHE.get(cacheKey) ?? null) : null
  );

  useEffect(() => {
    if (!record.file_path) {
      setCoverUrl(null);
      return;
    }

    const key = `${record.file_path}:${targetWidth}`;
    const cached = COVER_CACHE.get(key);
    if (cached) {
      setCoverUrl(cached);
      return;
    }

    let cancelled = false;
    void loadCoverDataUrl(record.file_path, targetWidth).then((url) => {
      if (!cancelled) {
        setCoverUrl(url);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [record.file_path, targetWidth]);

  const isLarge = size === 'lg';
  const isMap = record.collection_type === 'PETA';
  const ContainerTag = onClick ? 'button' : 'div';

  return (
    <ContainerTag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cn(
        'book-3d-scene relative inline-flex shrink-0 items-center justify-center focus:outline-none',
        onClick && 'cursor-pointer',
        className
      )}
      aria-label={onClick ? `Pratinjau sampul ${record.title}` : undefined}
    >
      {typeof indexBadge === 'number' ? (
        <span className="absolute -left-2 -top-2 z-20 flex h-5 w-5 items-center justify-center rounded-full border border-white bg-[#1E3A8A] text-[10px] font-bold text-white shadow-sm">
          {indexBadge}
        </span>
      ) : null}

      {isMap ? (
        /* Folded Map (Peta Lipat) 3-panel landscape mockup in catalog; flat 2D frame on inspect */
        <div
          className={cn(
            'relative overflow-hidden bg-white',
            flat
              ? 'rounded-lg border border-slate-200 shadow-md'
              : 'map-folded-sheet',
            isLarge ? 'h-[268px] w-[360px] max-w-full' : 'h-[58px] w-[82px]'
          )}
        >
          {coverUrl ? (
            <img
              src={coverUrl}
              alt={`Pratinjau peta ${record.title}`}
              className="h-full w-full object-cover object-center"
              draggable={false}
            />
          ) : (
            <div
              className={cn(
                'relative flex h-full w-full flex-col justify-between bg-gradient-to-br text-left text-white',
                PILLAR_GRADIENT.PETA,
                isLarge ? 'p-5' : 'p-1.5'
              )}
            >
              {/* Subtle cartographic coordinate grid */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-20"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, #e0f2fe 1px, transparent 1px), linear-gradient(to bottom, #e0f2fe 1px, transparent 1px)',
                  backgroundSize: isLarge ? '36px 36px' : '16px 16px',
                }}
              />
              <div className="relative z-10 flex items-center justify-between">
                <PillarFallbackIcon
                  type="PETA"
                  className={isLarge ? 'h-6 w-6 opacity-95' : 'h-3 w-3 opacity-95'}
                />
                {isLarge ? (
                  <span className="rounded bg-white/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide">
                    {COLLECTION_TYPE_LABELS.PETA}
                  </span>
                ) : null}
              </div>
              <div className="relative z-10">
                <div
                  className={cn(
                    'font-bold leading-snug text-white',
                    isLarge ? 'line-clamp-3 text-base' : 'line-clamp-2 text-[6.5px]'
                  )}
                >
                  {record.title}
                </div>
                {isLarge && record.publish_year ? (
                  <div className="mt-1 font-mono text-xs text-sky-100">{record.publish_year}</div>
                ) : null}
              </div>
            </div>
          )}

          {/* 3-panel vertical fold creases (catalog table only) */}
          {!flat ? <div className="map-fold-creases" /> : null}
        </div>
      ) : (
        /* 3D Book Mockup for SERI_BIG, KARYA_STAF, and EBOOK_OA (flat 2D on inspect) */
        <div
          className={cn(
            flat
              ? 'relative rounded-lg border border-slate-200 bg-white shadow-md'
              : 'book-3d relative rounded-r-[4px] rounded-l-[2px] border border-slate-300/80 bg-white',
            isLarge
              ? flat
                ? 'h-[372px] w-[264px]'
                : 'book-3d-lg book-3d-shadow-lg h-[360px] w-[256px]'
              : 'book-3d-shadow h-[78px] w-[56px]'
          )}
        >
          {/* Front cover */}
          <div
            className={cn(
              'relative h-full w-full overflow-hidden bg-white',
              flat ? 'rounded-lg' : 'rounded-r-[3px] rounded-l-[2px]'
            )}
          >
            {coverUrl ? (
              <img
                src={coverUrl}
                alt={`Sampul ${record.title}`}
                className="h-full w-full object-cover object-top"
                draggable={false}
              />
            ) : (
              <div
                className={cn(
                  'flex h-full w-full flex-col justify-between bg-gradient-to-br p-2 text-left text-white',
                  PILLAR_GRADIENT[record.collection_type],
                  isLarge && 'p-5'
                )}
              >
                <div className="flex items-center justify-between">
                  <PillarFallbackIcon
                    type={record.collection_type}
                    className={isLarge ? 'h-6 w-6 opacity-90' : 'h-3 w-3 opacity-90'}
                  />
                  {isLarge ? (
                    <span className="rounded bg-white/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide">
                      {COLLECTION_TYPE_LABELS[record.collection_type]}
                    </span>
                  ) : null}
                </div>

                <div>
                  <div
                    className={cn(
                      'font-bold leading-snug text-white',
                      isLarge ? 'line-clamp-5 text-base' : 'line-clamp-3 text-[6.5px]'
                    )}
                  >
                    {record.title}
                  </div>
                  {isLarge && record.publish_year ? (
                    <div className="mt-2 font-mono text-xs text-blue-100">{record.publish_year}</div>
                  ) : null}
                </div>
              </div>
            )}

            {/* Subtle book spine crease overlay (3D mode only) */}
            {!flat ? <div className="book-3d-spine" /> : null}
          </div>

          {/* Right page stack edge (3D mode only) */}
          {!flat ? <div className="book-3d-pages" /> : null}
        </div>
      )}
    </ContainerTag>
  );
}
