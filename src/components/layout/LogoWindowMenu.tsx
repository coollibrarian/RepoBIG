import { useEffect, useRef, useState } from 'react';
import { Copy, Minus, Square, X } from 'lucide-react';
import logoLibBig from '@/assets/branding/logo-lib-big.jpg';
import { cn } from '@/utils/cn';
import type { ReactElement } from 'react';

export interface LogoWindowMenuProps {
  imageClassName?: string;
  className?: string;
}

/**
 * Perpustakaan BIG header logo button with a downward dropdown popup containing
 * Minimize, Maximize/Restore (Tab), and Close desktop window controls.
 */
export function LogoWindowMenu({
  imageClassName = 'h-8 w-8',
  className,
}: LogoWindowMenuProps): ReactElement {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isMaximized, setIsMaximized] = useState(true);

  const hasWindowControl =
    typeof window !== 'undefined' && Boolean(window.repoig?.windowControl);

  useEffect(() => {
    if (!hasWindowControl || !isOpen) {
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
  }, [hasWindowControl, isOpen]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const handleClickOutside = (event: MouseEvent): void => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleMinimize = (): void => {
    setIsOpen(false);
    if (hasWindowControl) {
      void window.repoig.windowControl.minimize();
    }
  };

  const handleToggleMaximize = async (): Promise<void> => {
    if (hasWindowControl) {
      const res = await window.repoig.windowControl.toggleMaximize();
      if (res.success && typeof res.data === 'boolean') {
        setIsMaximized(res.data);
      }
    }
    setIsOpen(false);
  };

  const handleClose = (): void => {
    setIsOpen(false);
    if (hasWindowControl) {
      void window.repoig.windowControl.close();
    }
  };

  return (
    <div ref={containerRef} className={cn('relative shrink-0', className)}>
      <button
        type="button"
        onClick={() => {
          if (hasWindowControl) {
            setIsOpen((prev) => !prev);
          }
        }}
        title={
          hasWindowControl
            ? 'Perpustakaan BIG — Klik untuk Minimize, Maximize, atau Tutup Aplikasi'
            : 'Perpustakaan BIG'
        }
        aria-haspopup={hasWindowControl ? 'menu' : undefined}
        aria-expanded={hasWindowControl ? isOpen : undefined}
        className={cn(
          'flex items-center justify-center rounded-lg border border-[#AEBFD2] bg-[#E4EBF2] p-1 transition-all',
          hasWindowControl && 'cursor-pointer hover:border-[#1E3A8A] hover:bg-[#D8E2ED]',
          isOpen && 'border-[#1E3A8A] ring-2 ring-[#1E3A8A]/20'
        )}
      >
        <img
          src={logoLibBig}
          alt="Logo Perpustakaan BIG"
          className={cn('object-contain mix-blend-multiply', imageClassName)}
          draggable={false}
        />
      </button>

      {/* Downward Window Controls Popup */}
      {isOpen && hasWindowControl ? (
        <div
          role="menu"
          aria-label="Kontrol Jendela Aplikasi"
          className="absolute right-0 top-full z-[90] mt-2 w-48 overflow-hidden rounded-xl border border-[#CBD5E1] bg-white p-1.5 shadow-xl"
        >
          <div className="px-2.5 pb-1.5 pt-1 text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
            Kontrol Jendela
          </div>

          <button
            type="button"
            role="menuitem"
            onClick={handleMinimize}
            className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[#1E293B] transition-colors hover:bg-[#EFF6FF] hover:text-[#1E3A8A]"
          >
            <Minus className="h-4 w-4 text-[#475569]" />
            Minimize (Kecilkan)
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => void handleToggleMaximize()}
            className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[#1E293B] transition-colors hover:bg-[#EFF6FF] hover:text-[#1E3A8A]"
          >
            {isMaximized ? (
              <Copy className="h-3.5 w-3.5 text-[#475569]" />
            ) : (
              <Square className="h-3.5 w-3.5 text-[#475569]" />
            )}
            {isMaximized ? 'Restore (Ukuran Normal)' : 'Maximize (Layar Penuh)'}
          </button>

          <div className="my-1 border-t border-[#E2E8F0]" />

          <button
            type="button"
            role="menuitem"
            onClick={handleClose}
            className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-semibold text-[#B91C1C] transition-colors hover:bg-[#FEF2F2]"
          >
            <X className="h-4 w-4" />
            Tutup Aplikasi
          </button>
        </div>
      ) : null}
    </div>
  );
}
