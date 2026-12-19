import type { ReactElement } from 'react';

export interface ViewerIcon2DProps {
  className?: string;
}

/**
 * Clean flat 2D institutional icons for the Catalog Inspect Modal and PDF Reader.
 * Designed in RepoBIG Navy (#1E3A8A), Sky (#0284C7), Slate (#475569), and Amber (#D97706).
 */
export function CoverFrameIcon2D({ className = 'h-5 w-5' }: ViewerIcon2DProps): ReactElement {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="3" fill="#EFF6FF" stroke="#1E3A8A" strokeWidth="1.75" />
      <circle cx="8.5" cy="9" r="2" fill="#F59E0B" />
      <path d="M5.5 17.5L10.5 12.5L13.5 15.5L16 13L18.5 17.5H5.5Z" fill="#0284C7" />
    </svg>
  );
}

export function VerifiedSealIcon2D({ className = 'h-3.5 w-3.5' }: ViewerIcon2DProps): ReactElement {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 2L14.8 4.2L18.3 4.3L19.5 7.6L22 10L20.8 13.3L21.3 16.8L18.1 18.4L16 21.2L12.5 20.5L9 21.5L6.8 18.7L3.4 17.4L3.8 13.8L2.3 10.6L4.7 8L5.7 4.6L9.2 4.3L12 2Z"
        fill="#10B981"
      />
      <path d="M8.5 12.3L10.9 14.7L15.8 9.8" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function FlipbookIcon2D({ className = 'h-4 w-4' }: ViewerIcon2DProps): ReactElement {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M2.5 5.5C2.5 4.67 3.17 4 4 4H9.5C10.88 4 12 5.12 12 6.5V19.5C11.2 18.85 10.18 18.5 9.1 18.5H4C3.17 18.5 2.5 17.83 2.5 17V5.5Z" fill="#DBEAFE" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M21.5 5.5C21.5 4.67 20.83 4 20 4H14.5C13.12 4 12 5.12 12 6.5V19.5C12.8 18.85 13.82 18.5 14.9 18.5H20C20.83 18.5 21.5 17.83 21.5 17V5.5Z" fill="#BFDBFE" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M5.5 8.5H9.5M5.5 11.5H9M14.5 8.5H18.5M14.5 11.5H18" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

export function SinglePageIcon2D({ className = 'h-4 w-4' }: ViewerIcon2DProps): ReactElement {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="5" y="3" width="14" height="18" rx="2" fill="#EFF6FF" stroke="currentColor" strokeWidth="1.6" />
      <path d="M8.5 8H15.5M8.5 11.5H15.5M8.5 15H12.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function LoupeZoomIcon2D({ className = 'h-4 w-4' }: ViewerIcon2DProps): ReactElement {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="10.5" cy="10.5" r="6.5" fill="#E0F2FE" stroke="currentColor" strokeWidth="1.75" />
      <path d="M10.5 7.75V13.25M7.75 10.5H13.25" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M15.4 15.4L20.5 20.5" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
    </svg>
  );
}

export function PillarTagIcon2D({ className = 'h-4 w-4' }: ViewerIcon2DProps): ReactElement {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M4 5.5C4 4.67 4.67 4 5.5 4H13.2L19.5 10.3C20.1 10.9 20.1 11.85 19.5 12.45L12.45 19.5C11.85 20.1 10.9 20.1 10.3 19.5L4 13.2V5.5Z" fill="#DBEAFE" stroke="#1E3A8A" strokeWidth="1.6" strokeLinejoin="round" />
      <circle cx="8.5" cy="8.5" r="1.4" fill="#1E3A8A" />
    </svg>
  );
}

export function PublisherIcon2D({ className = 'h-4 w-4' }: ViewerIcon2DProps): ReactElement {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="4" y="5" width="16" height="15" rx="2" fill="#E0F2FE" stroke="#0369A1" strokeWidth="1.6" />
      <path d="M8 9H11M13 9H16M8 12.5H11M13 12.5H16M10 20V16H14V20" stroke="#0369A1" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ReaderDashboardIcon2D({ className = 'h-5 w-5' }: ViewerIcon2DProps): ReactElement {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="3" y="3" width="8" height="8" rx="2" fill="#DBEAFE" stroke="#1E3A8A" strokeWidth="1.6" />
      <rect x="13" y="3" width="8" height="5" rx="1.5" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.6" />
      <rect x="13" y="10" width="8" height="11" rx="2" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.6" />
      <rect x="3" y="13" width="8" height="8" rx="2" fill="#DCFCE7" stroke="#15803D" strokeWidth="1.6" />
    </svg>
  );
}

export function BookmarkShelfIcon2D({ className = 'h-5 w-5' }: ViewerIcon2DProps): ReactElement {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M6 4C6 3.45 6.45 3 7 3H17C17.55 3 18 3.45 18 4V20.5L12 16.5L6 20.5V4Z" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.7" strokeLinejoin="round" />
      <path d="M9.5 8H14.5M9.5 11H13" stroke="#B45309" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function BiodataCardIcon2D({ className = 'h-5 w-5' }: ViewerIcon2DProps): ReactElement {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="2.5" y="4.5" width="19" height="15" rx="2.5" fill="#EFF6FF" stroke="#1E3A8A" strokeWidth="1.6" />
      <circle cx="8.5" cy="10.5" r="2.2" fill="#93C5FD" stroke="#1E3A8A" strokeWidth="1.4" />
      <path d="M5.5 16C6.1 14.3 7.2 13.5 8.5 13.5C9.8 13.5 10.9 14.3 11.5 16" stroke="#1E3A8A" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M14 9.5H18.5M14 12.5H18.5M14 15.5H16.8" stroke="#0284C7" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function HistoryClockIcon2D({ className = 'h-5 w-5' }: ViewerIcon2DProps): ReactElement {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.7" />
      <path d="M12 7V12L15.5 14" stroke="#1E3A8A" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="12" cy="12" r="1.4" fill="#1E3A8A" />
    </svg>
  );
}

export function KeyShieldIcon2D({ className = 'h-4 w-4' }: ViewerIcon2DProps): ReactElement {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M12 2.5L4.5 5.8V11.5C4.5 16.4 7.7 20.4 12 21.8C16.3 20.4 19.5 16.4 19.5 11.5V5.8L12 2.5Z" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.6" strokeLinejoin="round" />
      <circle cx="12" cy="10" r="2.1" fill="#F59E0B" stroke="#92400E" strokeWidth="1.3" />
      <path d="M12 12.1V16M12 14.3H14" stroke="#92400E" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function ExitDoorIcon2D({ className = 'h-4 w-4' }: ViewerIcon2DProps): ReactElement {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="3.5" y="3.5" width="11" height="17" rx="2" fill="#FEE2E2" stroke="#B91C1C" strokeWidth="1.6" />
      <path d="M11 12H20.5M17.5 8.5L21 12L17.5 15.5" stroke="#B91C1C" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function PdfToolsIcon2D({ className = 'h-4 w-4' }: ViewerIcon2DProps): ReactElement {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M6 3.5H14.5L19 8V19.5C19 20.33 18.33 21 17.5 21H6C5.17 21 4.5 20.33 4.5 19.5V5C4.5 4.17 5.17 3.5 6 3.5Z" fill="#FEE2E2" stroke="#B91C1C" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M14.5 3.5V8H19" stroke="#B91C1C" strokeWidth="1.5" strokeLinejoin="round" />
      <rect x="7" y="12.5" width="10" height="5" rx="1" fill="#DC2626" />
      <path d="M9 15H15" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}
