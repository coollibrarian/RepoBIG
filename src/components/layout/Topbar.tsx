import { Eye, Wifi, WifiOff } from 'lucide-react';
import logoBig from '@/assets/branding/logo-big.png';
import logoLibBig from '@/assets/branding/logo-lib-big.jpg';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/cn';
import type { ReactElement } from 'react';

export interface TopbarProps {
  title: string;
  isOnline: boolean;
  onToggleMobileSidebar: () => void;
  onPreviewUserView: () => void;
}

/**
 * Clean 64px top application bar for Admin mode without hamburger clutter or password button,
 * keeping Perpustakaan BIG logo cleanly positioned on the right side of the header.
 */
export function Topbar({
  title,
  isOnline,
  onToggleMobileSidebar,
  onPreviewUserView,
}: TopbarProps): ReactElement {
  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-[#AEBFD2] bg-[#DAE2EC] px-4 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        {/* On narrow viewports where sidebar is hidden off-canvas, clicking the logo opens the sidebar */}
        <button
          type="button"
          onClick={onToggleMobileSidebar}
          className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[#AEBFD2] bg-[#E4EBF2] p-1 md:hidden"
          title="Buka / Tutup Menu Samping"
          aria-label="Buka atau tutup menu samping"
        >
          <img
            src={logoBig}
            alt="Logo Badan Informasi Geospasial"
            className="h-full w-full object-contain"
          />
        </button>

        <h1 className="truncate text-base font-bold text-[#1E1E1E] sm:text-lg">{title}</h1>
      </div>

      <div className="flex items-center gap-2">
        <span
          className={cn(
            'hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold xl:inline-flex',
            isOnline
              ? 'border-[#9ED0AC] bg-[#DCEFE2] text-[#1A6B33]'
              : 'border-[#E6BD74] bg-[#F7EBD3] text-[#834E08]'
          )}
        >
          {isOnline ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
          {isOnline ? 'Online' : 'Offline'}
        </span>

        <Button
          variant="secondary"
          onClick={onPreviewUserView}
          icon={<Eye className="h-4 w-4" />}
          title="Lihat tampilan untuk pembaca / staf umum"
          className="px-2.5 sm:px-3.5"
        >
          <span className="hidden lg:inline">Tampilan Pembaca</span>
          <span className="lg:hidden">Pembaca</span>
        </Button>

        {/* Perpustakaan BIG Logo positioned on the right side of the header */}
        <div
          className="hidden shrink-0 items-center gap-2 rounded-lg border border-[#AEBFD2] bg-[#E4EBF2] p-1 sm:flex"
          title="Perpustakaan BIG"
        >
          <img
            src={logoLibBig}
            alt="Logo Perpustakaan BIG"
            className="h-8 w-8 object-contain mix-blend-multiply"
          />
        </div>
      </div>
    </header>
  );
}
