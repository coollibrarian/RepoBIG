import type { ReactElement, ReactNode } from 'react';
import { cn } from '@/utils/cn';
import type { CollectionType } from '@/types/ipc';

export type BadgeTone = 'neutral' | 'success' | 'warning' | 'danger' | CollectionType;

export interface BadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: 'bg-[#EEF2F6] text-[#334155] border border-[#DCE3EC]',
  success: 'bg-[#ECF7EF] text-[#1F7A3A] border border-[#BBE2C6]',
  warning: 'bg-[#FEF6E6] text-[#92580A] border border-[#FADBA0]',
  danger: 'bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]',
  PETA: 'bg-[#EDF4FC] text-[#0B4F9E] border border-[#BFD6F2]',
  SERI_BIG: 'bg-[#ECF7EF] text-[#1F7A3A] border border-[#BBE2C6]',
  KARYA_STAF: 'bg-[#E6F6FD] text-[#0073A8] border border-[#B3E2F7]',
  EBOOK_OA: 'bg-[#FEF6E6] text-[#92580A] border border-[#FADBA0]',
};

/**
 * High-contrast status and collection-pillar badge aligned with BIG color standards.
 */
export function Badge({ tone = 'neutral', children, className }: BadgeProps): ReactElement {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md px-2.5 py-0.5 text-xs font-semibold',
        TONE_CLASSES[tone],
        className
      )}
    >
      {children}
    </span>
  );
}
