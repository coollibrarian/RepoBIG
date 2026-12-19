import logoBig from '@/assets/branding/logo-big.png';
import logoLibBig from '@/assets/branding/logo-lib-big.jpg';
import { cn } from '@/utils/cn';
import type { ReactElement } from 'react';

export type BrandLockupVariant = 'login' | 'sidebar' | 'topbar';

export interface BrandIdentityProps {
  variant: BrandLockupVariant;
  subtitle?: string;
  className?: string;
}

/**
 * Dual official logo lockup pairing Badan Informasi Geospasial and
 * Perpustakaan BIG logos on a muted institutional slate frame.
 */
export function BrandIdentity({
  variant,
  subtitle,
  className,
}: BrandIdentityProps): ReactElement {
  if (variant === 'login') {
    return (
      <div className={cn('flex flex-col items-center text-center', className)}>
        <div className="inline-flex items-center gap-4 rounded-xl border border-[#AEBFD2] bg-[#E4EBF2] px-5 py-3 shadow-xs">
          <img
            src={logoBig}
            alt="Logo Badan Informasi Geospasial"
            className="h-12 w-auto object-contain"
          />
          <span className="h-9 w-px bg-[#AEBFD2]" aria-hidden="true" />
          <img
            src={logoLibBig}
            alt="Logo Perpustakaan Badan Informasi Geospasial"
            className="h-12 w-auto object-contain mix-blend-multiply"
          />
        </div>

        <h1 className="mt-4 text-2xl font-bold tracking-tight text-[#0B4F9E]">
          Repo<span className="text-[#1E1E1E]">BIG</span>
        </h1>
        <p className="mt-1 text-sm text-[#3B4754]">
          {subtitle ?? 'Repositori Informasi Geospasial, Perpustakaan BIG'}
        </p>
      </div>
    );
  }

  if (variant === 'sidebar') {
    return (
      <div className={cn('flex items-center gap-3', className)}>
        <div className="flex shrink-0 items-center gap-1.5 rounded-lg border border-[#AEBFD2] bg-[#E4EBF2] px-2 py-1.5">
          <img src={logoBig} alt="Logo BIG" className="h-7 w-auto object-contain" />
          <span className="h-5 w-px bg-[#AEBFD2]" aria-hidden="true" />
          <img
            src={logoLibBig}
            alt="Logo Perpustakaan BIG"
            className="h-7 w-auto object-contain mix-blend-multiply"
          />
        </div>
        <div className="min-w-0">
          <div className="text-base font-bold leading-tight tracking-tight text-[#0B4F9E]">
            Repo<span className="text-[#1E1E1E]">BIG</span>
          </div>
          <div className="truncate text-[11px] font-medium text-[#4F5D6B]">
            {subtitle ?? 'Perpustakaan BIG'}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={cn('flex items-center gap-3', className)}>
      <div className="flex shrink-0 items-center gap-2 rounded-lg border border-[#AEBFD2] bg-[#E4EBF2] px-2.5 py-1">
        <img
          src={logoBig}
          alt="Logo Badan Informasi Geospasial"
          className="h-8 w-auto object-contain"
        />
        <span className="h-6 w-px bg-[#AEBFD2]" aria-hidden="true" />
        <img
          src={logoLibBig}
          alt="Logo Perpustakaan BIG"
          className="h-8 w-auto object-contain mix-blend-multiply"
        />
      </div>
      <div className="min-w-0">
        <div className="text-base font-bold leading-tight tracking-tight text-[#0B4F9E]">
          Repo<span className="text-[#1E1E1E]">BIG</span>{' '}
          <span className="font-semibold text-[#1E1E1E]">| Portal Pembaca</span>
        </div>
        <div className="truncate text-xs text-[#4F5D6B]">
          {subtitle ?? 'Repositori Informasi Geospasial BIG'}
        </div>
      </div>
    </div>
  );
}
