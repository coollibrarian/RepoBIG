import { useEffect, useState } from 'react';
import { RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { COLLECTION_TYPE_LABELS, formatBytes } from '@/utils/formatters';
import type { ReactElement } from 'react';
import type { CollectionRecord } from '@/types/collection';

export interface BuiltInViewerModalProps {
  record: CollectionRecord | null;
  onClose: () => void;
}

/**
 * Modal viewer for rendering stored PDF documents and zoomable map images offline.
 */
export function BuiltInViewerModal({
  record,
  onClose,
}: BuiltInViewerModalProps): ReactElement | null {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [zoomPercent, setZoomPercent] = useState(100);

  useEffect(() => {
    if (!record || !record.file_path) {
      return;
    }

    let activeUrl: string | null = null;
    let isCancelled = false;

    const loadFile = async (): Promise<void> => {
      setIsLoading(true);
      setErrorMessage(null);
      setObjectUrl(null);
      setZoomPercent(100);

      try {
        const response = await window.repoig.storage.openFile(record.file_path as string);
        if (isCancelled) {
          return;
        }
        if (response.success && response.data) {
          const byteCopy = new Uint8Array(response.data.bytes);
          const blob = new Blob([byteCopy], { type: response.data.mimeType });
          activeUrl = URL.createObjectURL(blob);
          setObjectUrl(activeUrl);
          setMimeType(response.data.mimeType);
          setFileName(response.data.fileName);
        } else {
          setErrorMessage(response.message || 'Gagal membuka berkas.');
        }
      } catch (error) {
        if (!isCancelled) {
          setErrorMessage(
            error instanceof Error ? error.message : 'Terjadi kesalahan saat membaca berkas.'
          );
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    };

    void loadFile();

    return () => {
      isCancelled = true;
      if (activeUrl) {
        URL.revokeObjectURL(activeUrl);
      }
    };
  }, [record]);

  if (!record) {
    return null;
  }

  const isPdf = mimeType === 'application/pdf';
  const isImage = mimeType ? mimeType.startsWith('image/') : false;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={record.title}
    >
      <div className="flex h-[90vh] w-full max-w-6xl flex-col overflow-hidden rounded-lg border border-[#AEBFD2] bg-[#E4EBF2] shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#AEBFD2] bg-[#DAE2EC] px-5 py-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <Badge tone={record.collection_type}>
                {COLLECTION_TYPE_LABELS[record.collection_type]}
              </Badge>
              <span className="truncate text-sm font-bold text-[#1E1E1E]">{record.title}</span>
            </div>
            <div className="mt-0.5 truncate font-mono text-xs text-[#5F6B7A]">
              {fileName || record.file_path} • {formatBytes(record.file_size_bytes)}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isImage ? (
              <>
                <Button
                  variant="outline"
                  onClick={() => setZoomPercent((z) => Math.max(50, z - 25))}
                  icon={<ZoomOut className="h-4 w-4" />}
                  className="h-8 px-2.5 text-xs"
                >
                  Perkecil
                </Button>
                <span className="w-12 text-center font-mono text-xs font-medium text-[#1E1E1E]">
                  {zoomPercent}%
                </span>
                <Button
                  variant="outline"
                  onClick={() => setZoomPercent((z) => Math.min(300, z + 25))}
                  icon={<ZoomIn className="h-4 w-4" />}
                  className="h-8 px-2.5 text-xs"
                >
                  Perbesar
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setZoomPercent(100)}
                  icon={<RotateCcw className="h-4 w-4" />}
                  className="h-8 px-2.5 text-xs"
                >
                  Reset
                </Button>
              </>
            ) : null}

            <Button
              variant="outline"
              onClick={onClose}
              icon={<X className="h-4 w-4" />}
              className="h-8 px-3 text-xs"
            >
              Tutup
            </Button>
          </div>
        </div>

        <div className="flex-1 overflow-auto bg-[#CFD8E3] p-4">
          {isLoading ? (
            <div className="flex h-full items-center justify-center text-sm text-[#4F5D6B]">
              Memuat berkas digital...
            </div>
          ) : errorMessage ? (
            <div className="flex h-full items-center justify-center">
              <div className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-5 py-4 text-sm text-[#B91C1C]">
                {errorMessage}
              </div>
            </div>
          ) : objectUrl && isPdf ? (
            <iframe
              src={objectUrl}
              title={record.title}
              className="h-full w-full rounded-md border border-[#AEBFD2] bg-[#EBF0F6]"
            />
          ) : objectUrl && isImage ? (
            <div className="flex min-h-full items-center justify-center">
              <img
                src={objectUrl}
                alt={record.title}
                style={{ width: `${zoomPercent}%`, maxWidth: 'none' }}
                className="rounded border border-[#AEBFD2] bg-[#EBF0F6] shadow-xs transition-all duration-150"
              />
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
