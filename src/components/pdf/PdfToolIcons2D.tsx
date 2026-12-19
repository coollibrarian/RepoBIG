import type { ReactElement } from 'react';

export interface PdfToolIconProps {
  className?: string;
}

/**
 * Cohesive set of flat 2D multi-color SVG illustrations for the 8 Studio PDF tools,
 * crafted to match RepoBIG's institutional 2D visual language.
 */

export function ConvertToPdfIcon2D({ className = 'h-7 w-7' }: PdfToolIconProps): ReactElement {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
      {/* Source image card on left */}
      <rect x="2.5" y="7" width="13.5" height="16" rx="2.5" fill="#93C5FD" stroke="#0B4F9E" strokeWidth="1.2" />
      <circle cx="6.5" cy="11.5" r="1.6" fill="#F5A623" />
      <path d="M4 20.5L7.8 15.5L10.4 18.6L12.4 16.3L14.5 20.5H4Z" fill="#0B4F9E" />
      {/* Target PDF document on right */}
      <path
        d="M15.5 5C15.5 3.9 16.4 3 17.5 3H24L29 8V26.5C29 27.6 28.1 28.5 27 28.5H17.5C16.4 28.5 15.5 27.6 15.5 26.5V5Z"
        fill="#FFFFFF"
        stroke="#083A75"
        strokeWidth="1.2"
      />
      <path d="M24 3V8H29" fill="#CBD5E1" />
      <rect x="17.8" y="10.5" width="7.2" height="1.8" rx="0.9" fill="#0B4F9E" fillOpacity="0.45" />
      <rect x="17.8" y="14" width="8.6" height="1.8" rx="0.9" fill="#64748B" fillOpacity="0.45" />
      <rect x="17.5" y="18.2" width="9.5" height="6.5" rx="1.4" fill="#DC2626" />
      <text
        x="22.25"
        y="22.8"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="4.2"
        fontWeight="800"
        fontFamily="Arial, Helvetica, sans-serif"
      >
        PDF
      </text>
      {/* Conversion arrow badge */}
      <circle cx="15" cy="16" r="4.2" fill="#0B4F9E" stroke="#FFFFFF" strokeWidth="1.2" />
      <path d="M13 16H17M15.5 14.3L17.2 16L15.5 17.7" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function MergePdfIcon2D({ className = 'h-7 w-7' }: PdfToolIconProps): ReactElement {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
      {/* Back left PDF sheet */}
      <rect x="3" y="4.5" width="13.5" height="17.5" rx="2.2" fill="#FDE68A" stroke="#B45309" strokeWidth="1.2" />
      <rect x="5.5" y="8" width="8.5" height="2" rx="1" fill="#D97706" />
      <rect x="5.5" y="12" width="6.5" height="1.8" rx="0.9" fill="#B45309" fillOpacity="0.5" />
      {/* Front right PDF sheet */}
      <rect x="14.5" y="9" width="14" height="18.5" rx="2.2" fill="#FFFFFF" stroke="#B45309" strokeWidth="1.2" />
      <rect x="17" y="12.5" width="9" height="4.2" rx="1" fill="#DC2626" />
      <rect x="17" y="19" width="9" height="1.8" rx="0.9" fill="#64748B" fillOpacity="0.5" />
      <rect x="17" y="22.5" width="6.5" height="1.8" rx="0.9" fill="#64748B" fillOpacity="0.4" />
      {/* Join / Plus badge */}
      <circle cx="15" cy="18.5" r="5" fill="#F5A623" stroke="#FFFFFF" strokeWidth="1.4" />
      <path d="M15 16V21M12.5 18.5H17.5" stroke="#083A75" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  );
}

export function CompressPdfIcon2D({ className = 'h-7 w-7' }: PdfToolIconProps): ReactElement {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
      {/* Compressed inner PDF block */}
      <rect x="9.5" y="9.5" width="13" height="13" rx="2.5" fill="#FFFFFF" stroke="#15803D" strokeWidth="1.4" />
      <rect x="12" y="12.2" width="8" height="3.2" rx="0.9" fill="#15803D" />
      <rect x="12" y="17.2" width="8" height="1.6" rx="0.8" fill="#16A34A" fillOpacity="0.45" />
      <rect x="12" y="19.8" width="5.5" height="1.6" rx="0.8" fill="#16A34A" fillOpacity="0.45" />
      {/* Inward compression arrows (4 corners) */}
      <path d="M4 4L9.2 9.2M9.2 5.4V9.2H5.4" stroke="#15803D" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M28 4L22.8 9.2M26.6 9.2H22.8V5.4" stroke="#15803D" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4 28L9.2 22.8M5.4 22.8H9.2V26.6" stroke="#16A34A" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M28 28L22.8 22.8M22.8 26.6V22.8H26.6" stroke="#16A34A" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function SplitPdfIcon2D({ className = 'h-7 w-7' }: PdfToolIconProps): ReactElement {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
      {/* Left split half */}
      <rect x="2.5" y="6" width="10.5" height="18" rx="2" fill="#FFFFFF" stroke="#B91C1C" strokeWidth="1.2" />
      <rect x="4.8" y="9.5" width="6" height="2" rx="0.9" fill="#DC2626" />
      <rect x="4.8" y="13.5" width="6" height="1.7" rx="0.8" fill="#64748B" fillOpacity="0.45" />
      <rect x="4.8" y="17" width="4.5" height="1.7" rx="0.8" fill="#64748B" fillOpacity="0.45" />
      {/* Right split half */}
      <rect x="19" y="6" width="10.5" height="18" rx="2" fill="#FEE2E2" stroke="#B91C1C" strokeWidth="1.2" />
      <rect x="21.2" y="9.5" width="6" height="2" rx="0.9" fill="#B91C1C" />
      <rect x="21.2" y="13.5" width="6" height="1.7" rx="0.8" fill="#991B1B" fillOpacity="0.45" />
      <rect x="21.2" y="17" width="4.5" height="1.7" rx="0.8" fill="#991B1B" fillOpacity="0.45" />
      {/* Vertical dashed cut line */}
      <path d="M16 3.5V28.5" stroke="#DC2626" strokeWidth="1.4" strokeDasharray="2.2 2.2" strokeLinecap="round" />
      {/* Scissors badge */}
      <circle cx="13.2" cy="24.2" r="2.2" fill="#FFFFFF" stroke="#991B1B" strokeWidth="1.4" />
      <circle cx="18.8" cy="24.2" r="2.2" fill="#FFFFFF" stroke="#991B1B" strokeWidth="1.4" />
      <path d="M14.7 22.6L18.2 17.5M17.3 22.6L13.8 17.5" stroke="#991B1B" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function OrganizeRotateIcon2D({ className = 'h-7 w-7' }: PdfToolIconProps): ReactElement {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
      {/* Top-left mini page */}
      <rect x="4" y="4.5" width="10" height="11" rx="1.8" fill="#FFFFFF" stroke="#6D28D9" strokeWidth="1.2" />
      <rect x="6.2" y="7.5" width="5.5" height="1.6" rx="0.8" fill="#8B5CF6" />
      <rect x="6.2" y="10.8" width="4" height="1.4" rx="0.7" fill="#64748B" fillOpacity="0.45" />
      {/* Top-right rotated mini page */}
      <g transform="rotate(12 22.5 10)">
        <rect x="17.5" y="4.5" width="10" height="11" rx="1.8" fill="#DDD6FE" stroke="#6D28D9" strokeWidth="1.2" />
        <rect x="19.7" y="7.5" width="5.5" height="1.6" rx="0.8" fill="#6D28D9" />
      </g>
      {/* Bottom-left mini page */}
      <rect x="4" y="17.5" width="10" height="10" rx="1.8" fill="#EDE9FE" stroke="#7C3AED" strokeWidth="1.2" />
      <rect x="6.2" y="20.5" width="5.5" height="1.6" rx="0.8" fill="#7C3AED" />
      {/* Curved clockwise rotate arrow badge */}
      <circle cx="22.5" cy="22.5" r="6" fill="#6D28D9" stroke="#FFFFFF" strokeWidth="1.2" />
      <path
        d="M25.2 21.3A3.2 3.2 0 1 0 25.5 23.6"
        stroke="#FFFFFF"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path d="M23.5 21.2H25.7V19" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function WatermarkIcon2D({ className = 'h-7 w-7' }: PdfToolIconProps): ReactElement {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
      {/* Document background */}
      <rect x="5" y="3.5" width="22" height="25" rx="2.8" fill="#FFFFFF" stroke="#0369A1" strokeWidth="1.2" />
      {/* Faint diagonal watermark bar */}
      <g transform="rotate(-24 16 16)">
        <rect x="6.5" y="14" width="19" height="4.5" rx="1" fill="#BAE6FD" />
      </g>
      {/* Stamp handle */}
      <circle cx="16" cy="9.5" r="3" fill="#0369A1" />
      <path d="M14.2 11.8H17.8L18.6 17.5H13.4L14.2 11.8Z" fill="#0284C7" />
      {/* Stamp base */}
      <rect x="9.5" y="17.5" width="13" height="3.8" rx="1.2" fill="#083A75" />
      <rect x="11" y="21.3" width="10" height="1.8" rx="0.6" fill="#0284C7" />
      {/* Page number pill */}
      <rect x="18.5" y="23.8" width="6.5" height="3.4" rx="1" fill="#F5A623" />
      <rect x="20" y="25" width="3.5" height="1" rx="0.5" fill="#083A75" />
    </svg>
  );
}

export function PdfToImageIcon2D({ className = 'h-7 w-7' }: PdfToolIconProps): ReactElement {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
      {/* Source PDF sheet peeking top-left */}
      <rect x="3" y="3.5" width="14" height="17" rx="2.2" fill="#FFFFFF" stroke="#DC2626" strokeWidth="1.2" />
      <rect x="5" y="6.2" width="10" height="4" rx="0.9" fill="#DC2626" />
      <text
        x="10"
        y="9.2"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="3.4"
        fontWeight="800"
        fontFamily="Arial, Helvetica, sans-serif"
      >
        PDF
      </text>
      {/* Front image frame */}
      <rect x="10.5" y="10.5" width="18.5" height="17.5" rx="2.6" fill="#FFFFFF" stroke="#BE185D" strokeWidth="1.4" />
      <rect x="12.5" y="12.5" width="14.5" height="11" rx="1.5" fill="#FCE7F3" />
      {/* Sun */}
      <circle cx="23.2" cy="16" r="1.9" fill="#F5A623" />
      {/* Mountains */}
      <path d="M12.5 23.5L17.4 17L20.8 21L23.5 18.2L27 23.5H12.5Z" fill="#BE185D" />
      {/* Bottom label strip */}
      <rect x="13" y="25" width="6.5" height="1.5" rx="0.7" fill="#EC4899" />
      <rect x="21" y="25" width="5.5" height="1.5" rx="0.7" fill="#94A3B8" />
    </svg>
  );
}

export function MetadataIcon2D({ className = 'h-7 w-7' }: PdfToolIconProps): ReactElement {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
      {/* Back tag */}
      <path
        d="M11 6H20L27.5 13.5L20 21L12.5 13.5V6H11Z"
        fill="#CBD5E1"
        stroke="#475569"
        strokeWidth="1.1"
        transform="translate(2 -1.5)"
      />
      {/* Front cataloging tag */}
      <path
        d="M4.5 9.5C4.5 8.1 5.6 7 7 7H14.8L25.5 17.7L17 26.2L6.3 15.5C5.2 14.4 4.5 12.9 4.5 11.4V9.5Z"
        fill="#FFFFFF"
        stroke="#083A75"
        strokeWidth="1.4"
      />
      {/* Tag punch hole */}
      <circle cx="9.8" cy="12" r="1.9" fill="#F5A623" stroke="#083A75" strokeWidth="1" />
      {/* Metadata text lines on tag */}
      <rect
        x="11.5"
        y="15"
        width="7.5"
        height="1.8"
        rx="0.9"
        fill="#0B4F9E"
        transform="rotate(45 11.5 15)"
      />
      <rect
        x="9.5"
        y="18"
        width="5.2"
        height="1.6"
        rx="0.8"
        fill="#64748B"
        transform="rotate(45 9.5 18)"
      />
      {/* Mini edit pencil badge */}
      <circle cx="24" cy="24" r="4.8" fill="#0B4F9E" stroke="#FFFFFF" strokeWidth="1.2" />
      <path d="M22 25.8L25.8 22L26.9 23.1L23.1 26.9L21.5 27.3L22 25.8Z" fill="#F5A623" />
    </svg>
  );
}
