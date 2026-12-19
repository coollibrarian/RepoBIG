import { cn } from '@/utils/cn';
import type { ReactElement } from 'react';
import type { CollectionType } from '@/types/ipc';

export interface InstitutionalAccentStripProps {
  className?: string;
}

/**
 * Flat 2D 4-color institutional rule following BIG official color proportions.
 */
export function InstitutionalAccentStrip({ className }: InstitutionalAccentStripProps): ReactElement {
  return (
    <div className={cn('flex h-1 w-full overflow-hidden', className)} aria-hidden="true">
      <div className="h-full w-[45%] bg-[#0B4F9E]" />
      <div className="h-full w-[25%] bg-[#0095D9]" />
      <div className="h-full w-[20%] bg-[#1F7A3A]" />
      <div className="h-full w-[10%] bg-[#F5A623]" />
    </div>
  );
}

export interface PillarEmblem2DProps {
  type: CollectionType;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<PillarEmblem2DProps['size']>, string> = {
  sm: 'h-6 w-6',
  md: 'h-9 w-9',
  lg: 'h-11 w-11',
};

/**
 * Flat 2D vector emblems tailored for the 4 PKIG BIG collection pillars,
 * derived from BIG's globe graticule and library open-book visual motifs.
 */
export function PillarEmblem2D({
  type,
  size = 'md',
  className,
}: PillarEmblem2DProps): ReactElement {
  const sizeClass = SIZE_CLASSES[size];

  if (type === 'PETA') {
    return (
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={cn(sizeClass, className)}
        aria-hidden="true"
      >
        <rect x="2" y="2" width="36" height="36" rx="8" fill="#EDF4FC" stroke="#BFD6F2" />
        <path
          d="M9 12.5L16.5 9.5L23.5 12.5L31 9.5V27.5L23.5 30.5L16.5 27.5L9 30.5V12.5Z"
          fill="#EBF0F6"
          stroke="#0B4F9E"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        <path d="M16.5 9.5V27.5" stroke="#0095D9" strokeWidth="1.5" strokeDasharray="2 2" />
        <path d="M23.5 12.5V30.5" stroke="#0095D9" strokeWidth="1.5" strokeDasharray="2 2" />
        <path d="M9 20.5H31" stroke="#BFD6F2" strokeWidth="1.25" />
        <circle cx="20" cy="18.5" r="3" fill="#F5A623" stroke="#0B4F9E" strokeWidth="1.25" />
      </svg>
    );
  }

  if (type === 'SERI_BIG') {
    return (
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={cn(sizeClass, className)}
        aria-hidden="true"
      >
        <rect x="2" y="2" width="36" height="36" rx="8" fill="#ECF7EF" stroke="#BBE2C6" />
        <rect
          x="10"
          y="10"
          width="8"
          height="20"
          rx="1.5"
          fill="#1F7A3A"
          stroke="#1E1E1E"
          strokeOpacity="0.15"
        />
        <rect x="12" y="13.5" width="4" height="2" rx="0.5" fill="#F5A623" />
        <rect
          x="19"
          y="12"
          width="11"
          height="18"
          rx="1.5"
          fill="#EBF0F6"
          stroke="#1F7A3A"
          strokeWidth="1.75"
        />
        <circle cx="24.5" cy="19.5" r="3.25" stroke="#0B4F9E" strokeWidth="1.4" />
        <path d="M21.5 19.5H27.5M24.5 16.25V22.75" stroke="#0095D9" strokeWidth="1.1" />
        <path d="M21.5 25.5H27.5" stroke="#1F7A3A" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }

  if (type === 'KARYA_STAF') {
    return (
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={cn(sizeClass, className)}
        aria-hidden="true"
      >
        <rect x="2" y="2" width="36" height="36" rx="8" fill="#E6F6FD" stroke="#B3E2F7" />
        <path
          d="M11.5 9.5H24L28.5 14V30.5H11.5V9.5Z"
          fill="#EBF0F6"
          stroke="#0073A8"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        <path d="M24 9.5V14H28.5" stroke="#0073A8" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M15 17.5H25" stroke="#0B4F9E" strokeWidth="1.75" strokeLinecap="round" />
        <path d="M15 21.5H25" stroke="#0095D9" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M15 25.5H21.5" stroke="#0095D9" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M15 9.5V14.5L17 13.2L19 14.5V9.5" fill="#F5A623" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn(sizeClass, className)}
      aria-hidden="true"
    >
      <rect x="2" y="2" width="36" height="36" rx="8" fill="#FEF6E6" stroke="#FADBA0" />
      <path
        d="M9.5 13.5C13.5 12 17 13 20 15.2C23 13 26.5 12 30.5 13.5V28.5C26.5 27 23 27.8 20 29.8C17 27.8 13.5 27 9.5 28.5V13.5Z"
        fill="#EBF0F6"
        stroke="#0B4F9E"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path d="M20 15.2V29.5" stroke="#0095D9" strokeWidth="1.5" />
      <path d="M12.5 17.5C14.5 17 16 17.5 17.5 18.3" stroke="#0095D9" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M22.5 18.3C24 17.5 25.5 17 27.5 17.5" stroke="#0095D9" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="20" cy="11" r="2.75" fill="#F5A623" stroke="#0B4F9E" strokeWidth="1.2" />
    </svg>
  );
}

export interface CartographicEmptyState2DProps {
  className?: string;
}

/**
 * Clean 2D flat illustration for empty search results and empty catalog states.
 */
export function CartographicEmptyState2D({
  className,
}: CartographicEmptyState2DProps): ReactElement {
  return (
    <svg
      viewBox="0 0 96 72"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('mx-auto h-16 w-24', className)}
      aria-hidden="true"
    >
      <circle cx="48" cy="34" r="24" fill="#EDF4FC" stroke="#BFD6F2" strokeWidth="1.5" />
      <ellipse cx="48" cy="34" rx="11" ry="24" stroke="#0095D9" strokeWidth="1.25" strokeDasharray="3 3" />
      <path d="M24 34H72" stroke="#0095D9" strokeWidth="1.25" strokeDasharray="3 3" />
      <path
        d="M27 42C34 39.5 41 41 48 45.5C55 41 62 39.5 69 42V58C62 55.5 55 56.5 48 60.5C41 56.5 34 55.5 27 58V42Z"
        fill="#EBF0F6"
        stroke="#0B4F9E"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path d="M48 45.5V60.2" stroke="#0B4F9E" strokeWidth="1.5" />
      <circle cx="65" cy="20" r="4" fill="#F5A623" stroke="#0B4F9E" strokeWidth="1.5" />
    </svg>
  );
}
