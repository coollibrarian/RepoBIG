import type { ReactElement } from 'react';

export interface SidebarIcon2DProps {
  active?: boolean;
  className?: string;
}

/**
 * Cohesive set of flat 2D institutional icons for the RepoBIG Admin sidebar,
 * styled exclusively with the official BIG color palette for maximum clarity
 * on deep blue (#083A75 / #0F5CB8) backgrounds without generic AI-slop effects.
 */

export function DashboardIcon2D({ active = false, className = 'h-5 w-5' }: SidebarIcon2DProps): ReactElement {
  const accent = active ? '#F5A623' : '#0095D9';
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <rect x="2.5" y="3" width="19" height="18" rx="3" fill="#E4EBF2" fillOpacity="0.16" stroke={active ? '#F5A623' : '#8EC5F8'} strokeWidth="1.5" />
      <rect x="6" y="12.5" width="3" height="5.5" rx="0.8" fill="#0095D9" />
      <rect x="10.5" y="9" width="3" height="9" rx="0.8" fill={active ? '#F5A623' : '#E4EBF2'} />
      <rect x="15" y="6.5" width="3" height="11.5" rx="0.8" fill="#1F7A3A" />
      <path d="M5.5 10.5L9.5 7.5L13.5 8.8L18.2 5.2" stroke={accent} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function CatalogIcon2D({ active = false, className = 'h-5 w-5' }: SidebarIcon2DProps): ReactElement {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      {/* Standing library spines representing BIG's 4 pillars */}
      <rect x="3" y="4.5" width="4" height="14.5" rx="1" fill="#0095D9" />
      <rect x="8" y="6" width="4" height="13" rx="1" fill={active ? '#F5A623' : '#E4EBF2'} />
      <rect x="13" y="4" width="3.8" height="15" rx="1" fill="#1F7A3A" />
      <rect x="17.8" y="6.5" width="3.2" height="12.5" rx="0.9" fill="#0B4F9E" stroke="#8EC5F8" strokeWidth="1" />
      {/* Shelf base */}
      <rect x="2" y="19.5" width="20" height="2" rx="1" fill={active ? '#F5A623' : '#8EC5F8'} />
      {/* Spine label bands */}
      <rect x="4" y="8" width="2" height="1.4" rx="0.4" fill="#083A75" />
      <rect x="9" y="9.5" width="2" height="1.4" rx="0.4" fill="#083A75" />
      <rect x="14" y="7.5" width="1.8" height="1.4" rx="0.4" fill="#E4EBF2" />
    </svg>
  );
}

export function AddCollectionIcon2D({ active = false, className = 'h-5 w-5' }: SidebarIcon2DProps): ReactElement {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      {/* Catalog sheet */}
      <path
        d="M5 3.5C5 2.67 5.67 2 6.5 2H13.5L18.5 7V19.5C18.5 20.33 17.83 21 17 21H6.5C5.67 21 5 20.33 5 19.5V3.5Z"
        fill="#E4EBF2"
        fillOpacity="0.9"
      />
      <path d="M13.5 2V7H18.5" fill="#9FB0C4" />
      <rect x="7.5" y="9.5" width="7" height="1.6" rx="0.8" fill="#0B4F9E" />
      <rect x="7.5" y="13" width="4.8" height="1.6" rx="0.8" fill="#4F5D6B" />
      {/* Green plus action badge */}
      <circle cx="17.5" cy="17.5" r="5" fill={active ? '#F5A623' : '#1F7A3A'} stroke="#083A75" strokeWidth="1.5" />
      <path d="M17.5 15V20M15 17.5H20" stroke={active ? '#083A75' : '#F1F5F9'} strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function DdcIcon2D({ active = false, className = 'h-5 w-5' }: SidebarIcon2DProps): ReactElement {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      {/* Back index card */}
      <path d="M4 7.5C4 6.67 4.67 6 5.5 6H9.5L11 8H18.5C19.33 8 20 8.67 20 9.5V19C20 19.83 19.33 20.5 18.5 20.5H5.5C4.67 20.5 4 19.83 4 19V7.5Z" fill="#0095D9" />
      {/* Middle index tab */}
      <rect x="6" y="3.5" width="12" height="4.5" rx="1.2" fill={active ? '#F5A623' : '#E4EBF2'} />
      {/* Front folder face */}
      <rect x="3" y="9" width="18" height="11.5" rx="2" fill="#E4EBF2" />
      {/* Dewey class color stripes */}
      <rect x="5.5" y="12" width="4.5" height="2" rx="0.6" fill="#0B4F9E" />
      <rect x="11" y="12" width="7.5" height="2" rx="0.6" fill="#4F5D6B" fillOpacity="0.6" />
      <rect x="5.5" y="15.8" width="4.5" height="2" rx="0.6" fill="#1F7A3A" />
      <rect x="11" y="15.8" width="5.5" height="2" rx="0.6" fill="#4F5D6B" fillOpacity="0.6" />
    </svg>
  );
}

export function UsersIcon2D({ active = false, className = 'h-5 w-5' }: SidebarIcon2DProps): ReactElement {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      {/* Secondary staff member */}
      <circle cx="16.5" cy="8.5" r="2.8" fill="#0095D9" />
      <path d="M12.5 19.2C12.5 16.2 14.3 14.3 16.5 14.3C18.7 14.3 20.5 16.2 20.5 19.2" fill="#0095D9" />
      {/* Primary admin/librarian */}
      <circle cx="9.2" cy="7.8" r="3.4" fill={active ? '#F5A623' : '#E4EBF2'} />
      <path d="M3 19.8C3 15.9 5.7 13.4 9.2 13.4C12.7 13.4 15.4 15.9 15.4 19.8V20.5H3V19.8Z" fill={active ? '#F5A623' : '#E4EBF2'} />
      {/* Institutional lanyard tie */}
      <path d="M9.2 13.6L8.2 17.5L9.2 18.8L10.2 17.5L9.2 13.6Z" fill="#0B4F9E" />
    </svg>
  );
}

export function AuditIcon2D({ active = false, className = 'h-5 w-5' }: SidebarIcon2DProps): ReactElement {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      {/* Clipboard body */}
      <rect x="4" y="4.5" width="16" height="17" rx="2.2" fill="#E4EBF2" />
      {/* Top clip */}
      <rect x="8.5" y="2.5" width="7" height="3.8" rx="1.2" fill={active ? '#F5A623' : '#0095D9'} stroke="#083A75" strokeWidth="1" />
      {/* Log lines */}
      <circle cx="7.8" cy="10.5" r="1.2" fill="#1F7A3A" />
      <rect x="10.3" y="9.7" width="6.7" height="1.6" rx="0.8" fill="#0B4F9E" />
      <circle cx="7.8" cy="14.2" r="1.2" fill="#0095D9" />
      <rect x="10.3" y="13.4" width="6.7" height="1.6" rx="0.8" fill="#4F5D6B" />
      <circle cx="7.8" cy="17.8" r="1.2" fill="#F5A623" />
      <rect x="10.3" y="17" width="5" height="1.6" rx="0.8" fill="#4F5D6B" />
    </svg>
  );
}

export function SettingsIcon2D({ active = false, className = 'h-5 w-5' }: SidebarIcon2DProps): ReactElement {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      {/* Crisp flat 2D gear teeth */}
      <path
        d="M10.4 2.5H13.6L14.2 5.1C14.9 5.3 15.6 5.7 16.2 6.2L18.7 5.2L20.3 8L18.2 9.8C18.3 10.5 18.3 11.3 18.2 12L20.3 13.8L18.7 16.6L16.2 15.6C15.6 16.1 14.9 16.5 14.2 16.7L13.6 19.3H10.4L9.8 16.7C9.1 16.5 8.4 16.1 7.8 15.6L5.3 16.6L3.7 13.8L5.8 12C5.7 11.3 5.7 10.5 5.8 9.8L3.7 8L5.3 5.2L7.8 6.2C8.4 5.7 9.1 5.3 9.8 5.1L10.4 2.5Z"
        fill={active ? '#F5A623' : '#E4EBF2'}
        transform="translate(0 1)"
      />
      <circle cx="12" cy="11.9" r="3.4" fill="#083A75" />
      <circle cx="12" cy="11.9" r="1.7" fill="#0095D9" />
    </svg>
  );
}

export function LabelQrIcon2D({ active = false, className = 'h-5 w-5' }: SidebarIcon2DProps): ReactElement {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      {/* Sticker card base */}
      <rect x="2.5" y="4.5" width="19" height="15" rx="2.4" fill="#E4EBF2" />
      {/* Colored top header strip */}
      <path
        d="M2.5 6.9C2.5 5.57 3.57 4.5 4.9 4.5H19.1C20.43 4.5 21.5 5.57 21.5 6.9V8.5H2.5V6.9Z"
        fill={active ? '#F5A623' : '#0095D9'}
      />
      {/* Left mini barcode / call-number bars */}
      <rect x="5" y="10.8" width="1.2" height="6.2" rx="0.4" fill="#083A75" />
      <rect x="7" y="10.8" width="0.9" height="6.2" rx="0.3" fill="#0B4F9E" />
      <rect x="8.6" y="10.8" width="1.4" height="6.2" rx="0.4" fill="#083A75" />
      <rect x="10.8" y="10.8" width="0.9" height="6.2" rx="0.3" fill="#4F5D6B" />
      {/* Subtle vertical divider */}
      <rect x="12.7" y="10.4" width="0.8" height="7" rx="0.4" fill="#9FB0C4" />
      {/* Right mini QR matrix */}
      <rect x="14.6" y="10.8" width="2.2" height="2.2" rx="0.4" fill="#0B4F9E" />
      <rect x="17.5" y="10.8" width="1.9" height="1.9" rx="0.4" fill="#1F7A3A" />
      <rect x="14.6" y="13.8" width="1.9" height="1.9" rx="0.4" fill="#083A75" />
      <rect x="17.2" y="13.5" width="2.2" height="2.2" rx="0.4" fill={active ? '#F5A623' : '#0095D9'} />
      <rect x="14.6" y="16.2" width="4.8" height="1.1" rx="0.4" fill="#083A75" />
    </svg>
  );
}

export function PdfStudioIcon2D({ active = false, className = 'h-5 w-5' }: SidebarIcon2DProps): ReactElement {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      {/* Stacked back sheet representing Merge/Organize */}
      <rect
        x="3.5"
        y="4.5"
        width="12.5"
        height="15.5"
        rx="2"
        fill={active ? '#F5A623' : '#0095D9'}
      />
      {/* Main front document sheet */}
      <path
        d="M7 3.5C7 2.67 7.67 2 8.5 2H15.2L20 6.8V19.5C20 20.33 19.33 21 18.5 21H8.5C7.67 21 7 20.33 7 19.5V3.5Z"
        fill="#E4EBF2"
      />
      {/* Folded corner */}
      <path d="M15.2 2V6.8H20" fill="#9FB0C4" />
      {/* Content lines */}
      <rect x="9.3" y="6.8" width="4.2" height="1.5" rx="0.7" fill="#0B4F9E" />
      <rect x="9.3" y="9.8" width="8" height="1.5" rx="0.7" fill="#4F5D6B" fillOpacity="0.65" />
      {/* Crisp PDF badge pill */}
      <rect x="8.8" y="13" width="9.4" height="5.4" rx="1.2" fill="#DC2626" />
      <text
        x="13.5"
        y="17"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="4.1"
        fontWeight="800"
        fontFamily="Arial, Helvetica, sans-serif"
        letterSpacing="0.2"
      >
        PDF
      </text>
    </svg>
  );
}
