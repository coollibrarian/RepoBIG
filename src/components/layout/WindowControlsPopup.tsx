import { useEffect, useRef, useState } from 'react';
import { Minus, Square, X, Copy } from 'lucide-react';
import { cn } from '@/utils/cn';
import type { ReactElement } from 'react';

/**
 * Floating auto-hide window controls for frameless full-view desktop mode.
 * Moving the cursor to the top-right corner smoothly reveals Minimize, Maximize/Restore, and Close buttons.
 */
export function WindowControlsPopup(): ReactElement | null {
  const [isVisible, setIsVisible] = useState(false);
  const [isMaximized, setIsMaximized] = useState(true);
  const [isViewerOpen, setIsViewerOpen] = useState<boolean>(
    () => typeof document !== 'undefined' && document.body.dataset.viewerOpen === 'true'
  );
  const hideTimerRef = useRef<number | null>(null);

  const hasWindowControl =
    typeof window !== 'undefined' && Boolean(window.repoig?.windowControl);

  useEffect(() => {
    const handleViewerToggle = (event: Event): void => {
      const customEvent = event as CustomEvent<boolean>;
      const open = Boolean(customEvent.detail);
      setIsViewerOpen(open);
      if (open) {
        setIsVisible(false);
      }
    };
    window.addEventListener('repoig:viewer-toggle', handleViewerToggle);
    return () => {
      window.removeEventListener('repoig:viewer-toggle', handleViewerToggle);
    };
  }, []);

  useEffect(() => {
    if (!hasWindowControl) {
      return;
    }
    let cancelled = false;
    void window.repoig.windowControl.isMaximized().then((res) => {
      if (!cancelled && res.success && typeof res.data === 'boolean') {
        setIsMaximized(res.data);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [hasWindowControl]);

  useEffect(() => {
    return () => {
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
      }
    };
  }, []);

  if (!hasWindowControl || isViewerOpen) {
    return null;
  }

  const showControls = (): void => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    setIsVisible(true);
  };

  const scheduleHideControls = (): void => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
    }
    hideTimerRef.current = window.setTimeout(() => {
      setIsVisible(false);
    }, 260);
  };

  const handleMinimize = (): void => {
    setIsVisible(false);
    void window.repoig.windowControl.minimize();
  };

  const handleToggleMaximize = async (): Promise<void> => {
    const res = await window.repoig.windowControl.toggleMaximize();
    if (res.success && typeof res.data === 'boolean') {
      setIsMaximized(res.data);
    }
  };

  const handleClose = (): void => {
    void window.repoig.windowControl.close();
  };

  return (
    <div
      className="fixed right-0 top-0 z-[90] flex flex-col items-end"
      onMouseEnter={showControls}
      onMouseLeave={scheduleHideControls}
    >
      {/* Invisible hover trigger strip along the top-right corner */}
      <div className="h-3.5 w-44" aria-hidden="true" />

      <div
        className={cn(
          'mr-3 flex items-center gap-1 rounded-xl border border-[#144C91] bg-[#083A75]/95 p-1 shadow-lg transition-all duration-200 ease-out',
          isVisible
            ? 'pointer-events-auto translate-y-0 opacity-100'
            : 'pointer-events-none -translate-y-3 opacity-0'
        )}
        role="toolbar"
        aria-label="Kontrol Jendela Aplikasi"
      >
        <button
          type="button"
          onClick={handleMinimize}
          title="Kecilkan jendela (Minimize)"
          aria-label="Minimize"
          className="flex h-8 w-9 cursor-pointer items-center justify-center rounded-lg text-[#E4EBF2] transition-colors hover:bg-[#0F5CB8]"
        >
          <Minus className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => void handleToggleMaximize()}
          title={isMaximized ? 'Pulihkan ukuran jendela' : 'Perbesar penuh jendela'}
          aria-label={isMaximized ? 'Restore' : 'Maximize'}
          className="flex h-8 w-9 cursor-pointer items-center justify-center rounded-lg text-[#E4EBF2] transition-colors hover:bg-[#0F5CB8]"
        >
          {isMaximized ? <Copy className="h-3.5 w-3.5" /> : <Square className="h-3.5 w-3.5" />}
        </button>

        <button
          type="button"
          onClick={handleClose}
          title="Tutup aplikasi"
          aria-label="Close"
          className="flex h-8 w-9 cursor-pointer items-center justify-center rounded-lg text-[#E4EBF2] transition-colors hover:bg-[#B91C1C]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
