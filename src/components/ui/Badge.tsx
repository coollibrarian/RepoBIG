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
  neutral: 'bg-[#F1F5F9] text-[#475569]',
  success: 'bg-[#F0FDF4] text-[#15803D]',
  warning: 'bg-[#FFFBEB] text-[#B45309]',
  danger: 'bg-[#FEF2F2] text-[#B91C1C]',
  PETA: 'bg-[#DBEAFE] text-[#1E40AF]',
  SERI_BIG: 'bg-[#D1FAE5] text-[#065F46]',
  KARYA_STAF: 'bg-[#EDE9FE] text-[#5B21B6]',
  EBOOK_OA: 'bg-[#FEF3C7] text-[#92400E]',
};

/**
 * Muted status and collection-pillar badge.
 */
export function Badge({ tone = 'neutral', children, className }: BadgeProps): ReactElement {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium',
        TONE_CLASSES[tone],
        className
      )}
    >
      {children}
    </span>
  );
}
