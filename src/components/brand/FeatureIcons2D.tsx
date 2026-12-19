import type { ReactElement } from 'react';

export interface FeatureIcon2DProps {
  className?: string;
}

/**
 * Cohesive flat 2D institutional icons for RepoBIG features, statistics, curves, charts,
 * and action buttons — strictly using the official BIG color palette with zero AI-slop effects.
 */

export function TrendCurveIcon2D({ className = 'h-5 w-5' }: FeatureIcon2DProps): ReactElement {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <rect x="2" y="3" width="20" height="18" rx="3" fill="#D0E2F7" stroke="#0B4F9E" strokeWidth="1.2" />
      <path d="M5 17H19" stroke="#8EB3DE" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M5 13H19" stroke="#8EB3DE" strokeWidth="0.9" strokeDasharray="2 2" />
      <path d="M5 9H19" stroke="#8EB3DE" strokeWidth="0.9" strokeDasharray="2 2" />
      <path d="M5 15.5C8 15.5 9 11 12 11C14.5 11 16 7.5 19 7" stroke="#0B4F9E" strokeWidth="2" strokeLinecap="round" />
      <circle cx="5" cy="15.5" r="1.6" fill="#0095D9" />
      <circle cx="12" cy="11" r="1.6" fill="#F5A623" />
      <circle cx="19" cy="7" r="1.8" fill="#1F7A3A" />
    </svg>
  );
}

export function DonutChartIcon2D({ className = 'h-5 w-5' }: FeatureIcon2DProps): ReactElement {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" fill="#DCEFE2" stroke="#1F7A3A" strokeWidth="1.1" />
      <path d="M12 2.5A9.5 9.5 0 0 1 21.5 12H12V2.5Z" fill="#0B4F9E" />
      <path d="M21.5 12A9.5 9.5 0 0 1 12 21.5V12H21.5Z" fill="#0095D9" />
      <path d="M12 21.5A9.5 9.5 0 0 1 3.8 16.8L12 12V21.5Z" fill="#F5A623" />
      <circle cx="12" cy="12" r="4.6" fill="#E4EBF2" />
    </svg>
  );
}

export function BarStatsIcon2D({ className = 'h-5 w-5' }: FeatureIcon2DProps): ReactElement {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <rect x="2" y="3" width="20" height="18" rx="3" fill="#EBF0F6" stroke="#9FB0C4" strokeWidth="1.2" />
      <rect x="5" y="13" width="3" height="5" rx="0.7" fill="#0095D9" />
      <rect x="9.2" y="9.5" width="3" height="8.5" rx="0.7" fill="#0B4F9E" />
      <rect x="13.4" y="6.8" width="3" height="11.2" rx="0.7" fill="#1F7A3A" />
      <rect x="17.6" y="11" width="1.9" height="7" rx="0.6" fill="#F5A623" />
      <rect x="4" y="18.2" width="16" height="1.2" rx="0.6" fill="#4F5D6B" />
    </svg>
  );
}

export function ActivityPulseIcon2D({ className = 'h-5 w-5' }: FeatureIcon2DProps): ReactElement {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <rect x="2.5" y="3" width="19" height="18" rx="3" fill="#F7EBD3" stroke="#D9A13B" strokeWidth="1.2" />
      <path d="M5 13H8.2L10.3 8L13.5 16L15.6 11.5L17 13H19" stroke="#0B4F9E" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="10.3" cy="8" r="1.4" fill="#1F7A3A" />
      <circle cx="13.5" cy="16" r="1.4" fill="#F5A623" />
    </svg>
  );
}

export function StorageDriveIcon2D({ className = 'h-5 w-5' }: FeatureIcon2DProps): ReactElement {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <path d="M4 7.5C4 5.84 5.34 4.5 7 4.5H17C18.66 4.5 20 5.84 20 7.5V16.5C20 18.16 18.66 19.5 17 19.5H7C5.34 19.5 4 18.16 4 16.5V7.5Z" fill="#0B4F9E" />
      <rect x="6" y="7" width="12" height="5" rx="1" fill="#D0E2F7" />
      <rect x="6" y="14" width="12" height="3.5" rx="1" fill="#083A75" />
      <circle cx="8.2" cy="15.75" r="1" fill="#1F7A3A" />
      <circle cx="11" cy="15.75" r="1" fill="#F5A623" />
      <rect x="13.5" y="15.1" width="3.5" height="1.3" rx="0.6" fill="#0095D9" />
    </svg>
  );
}

export function FolderPickerIcon2D({ className = 'h-4 w-4' }: FeatureIcon2DProps): ReactElement {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <path d="M2.5 6.5C2.5 5.4 3.4 4.5 4.5 4.5H9.2L11 6.8H19.5C20.6 6.8 21.5 7.7 21.5 8.8V17.5C21.5 18.6 20.6 19.5 19.5 19.5H4.5C3.4 19.5 2.5 18.6 2.5 17.5V6.5Z" fill="#F5A623" />
      <rect x="2.5" y="9.2" width="19" height="10.3" rx="1.8" fill="#0B4F9E" />
      <rect x="6" y="13" width="12" height="2" rx="1" fill="#E4EBF2" />
    </svg>
  );
}

export function BackupZipIcon2D({ className = 'h-5 w-5' }: FeatureIcon2DProps): ReactElement {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <rect x="3.5" y="3" width="17" height="18" rx="2.5" fill="#0B4F9E" />
      <rect x="10.5" y="3" width="3" height="2.2" fill="#F5A623" />
      <rect x="10.5" y="6.2" width="3" height="2.2" fill="#E4EBF2" />
      <rect x="10.5" y="9.4" width="3" height="2.2" fill="#F5A623" />
      <rect x="9.5" y="12.8" width="5" height="5.2" rx="1" fill="#E4EBF2" />
      <circle cx="12" cy="15.4" r="1.2" fill="#1F7A3A" />
    </svg>
  );
}

export function RestoreArchiveIcon2D({ className = 'h-5 w-5' }: FeatureIcon2DProps): ReactElement {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <rect x="3" y="4" width="18" height="16" rx="3" fill="#DCEFE2" stroke="#1F7A3A" strokeWidth="1.2" />
      <path d="M12 16.5V9.5M12 9.5L8.5 13M12 9.5L15.5 13" stroke="#1F7A3A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M7.5 17.5H16.5" stroke="#0B4F9E" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function ExportSheetIcon2D({ className = 'h-5 w-5' }: FeatureIcon2DProps): ReactElement {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="2.5" fill="#1F7A3A" />
      <rect x="5.5" y="6" width="13" height="3.2" rx="0.6" fill="#DCEFE2" />
      <rect x="5.5" y="10.8" width="5.8" height="3.2" rx="0.5" fill="#E4EBF2" />
      <rect x="12.7" y="10.8" width="5.8" height="3.2" rx="0.5" fill="#E4EBF2" />
      <rect x="5.5" y="15.2" width="5.8" height="3.2" rx="0.5" fill="#E4EBF2" />
      <rect x="12.7" y="15.2" width="5.8" height="3.2" rx="0.5" fill="#F5A623" />
    </svg>
  );
}

export function SecurityLockIcon2D({ className = 'h-5 w-5' }: FeatureIcon2DProps): ReactElement {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <path d="M7.5 10.5V7.5C7.5 5.01 9.51 3 12 3C14.49 3 16.5 5.01 16.5 7.5V10.5" stroke="#0B4F9E" strokeWidth="2.2" strokeLinecap="round" />
      <rect x="4.5" y="10.2" width="15" height="10.8" rx="2.5" fill="#0B4F9E" />
      <circle cx="12" cy="14.7" r="1.8" fill="#F5A623" />
      <rect x="11.2" y="16" width="1.6" height="2.6" rx="0.8" fill="#F5A623" />
    </svg>
  );
}

export function RefreshCycleIcon2D({ className = 'h-4 w-4' }: FeatureIcon2DProps): ReactElement {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <path d="M20 12A8 8 0 1 1 17.6 6.3" stroke="#0B4F9E" strokeWidth="2.1" strokeLinecap="round" />
      <path d="M20 4.5V9H15.5" stroke="#0095D9" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="12" cy="12" r="2.2" fill="#F5A623" />
    </svg>
  );
}

export function AlertNoticeIcon2D({ className = 'h-5 w-5' }: FeatureIcon2DProps): ReactElement {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <path d="M12 3L21.5 19.5H2.5L12 3Z" fill="#F5A623" stroke="#834E08" strokeWidth="1.2" strokeLinejoin="round" />
      <rect x="11.1" y="9" width="1.8" height="5.8" rx="0.9" fill="#1E1E1E" />
      <circle cx="12" cy="17.1" r="1.1" fill="#1E1E1E" />
    </svg>
  );
}

export function UserAddIcon2D({ className = 'h-4 w-4' }: FeatureIcon2DProps): ReactElement {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <circle cx="9.5" cy="7.5" r="3.5" fill="#E4EBF2" />
      <path d="M3 19.5C3 15.8 5.9 13.3 9.5 13.3C13.1 13.3 16 15.8 16 19.5V20.5H3V19.5Z" fill="#E4EBF2" />
      <circle cx="18" cy="16.5" r="4.5" fill="#1F7A3A" stroke="#083A75" strokeWidth="1" />
      <path d="M18 14.3V18.7M15.8 16.5H20.2" stroke="#F1F5F9" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

export function AgeCalendarIcon2D({ className = 'h-5 w-5' }: FeatureIcon2DProps): ReactElement {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <rect x="3" y="5" width="18" height="16" rx="2.5" fill="#D0E2F7" stroke="#0B4F9E" strokeWidth="1.2" />
      <path d="M3 9.5H21V7.5C21 6.12 19.88 5 18.5 5H5.5C4.12 5 3 6.12 3 7.5V9.5Z" fill="#0B4F9E" />
      <rect x="7.5" y="2.8" width="2" height="4" rx="1" fill="#F5A623" />
      <rect x="14.5" y="2.8" width="2" height="4" rx="1" fill="#F5A623" />
      <rect x="6.5" y="12.2" width="3" height="2.6" rx="0.6" fill="#0B4F9E" />
      <rect x="10.5" y="12.2" width="3" height="2.6" rx="0.6" fill="#0095D9" />
      <rect x="14.5" y="12.2" width="3" height="2.6" rx="0.6" fill="#1F7A3A" />
      <rect x="6.5" y="16" width="3" height="2.6" rx="0.6" fill="#0095D9" />
      <rect x="10.5" y="16" width="3" height="2.6" rx="0.6" fill="#F5A623" />
    </svg>
  );
}

export function UnitBuildingIcon2D({ className = 'h-5 w-5' }: FeatureIcon2DProps): ReactElement {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <rect x="4" y="4" width="11" height="17" rx="1.5" fill="#1F7A3A" />
      <rect x="15" y="9" width="5.5" height="12" rx="1" fill="#0B4F9E" />
      <rect x="6.5" y="7" width="2.2" height="2.2" rx="0.4" fill="#DCEFE2" />
      <rect x="10.3" y="7" width="2.2" height="2.2" rx="0.4" fill="#DCEFE2" />
      <rect x="6.5" y="11" width="2.2" height="2.2" rx="0.4" fill="#F5A623" />
      <rect x="10.3" y="11" width="2.2" height="2.2" rx="0.4" fill="#DCEFE2" />
      <rect x="16.8" y="12" width="2" height="2" rx="0.4" fill="#D0E2F7" />
      <rect x="16.8" y="15.5" width="2" height="2" rx="0.4" fill="#D0E2F7" />
      <rect x="8.2" y="16" width="2.6" height="5" rx="0.5" fill="#E4EBF2" />
      <rect x="2.5" y="20" width="19" height="1.6" rx="0.8" fill="#083A75" />
    </svg>
  );
}

export function RoleBriefcaseIcon2D({ className = 'h-5 w-5' }: FeatureIcon2DProps): ReactElement {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <path d="M9 7V5.5C9 4.67 9.67 4 10.5 4H13.5C14.33 4 15 4.67 15 5.5V7" stroke="#0B4F9E" strokeWidth="2" />
      <rect x="3" y="7" width="18" height="13.5" rx="2.5" fill="#0095D9" />
      <path d="M3 12.2C7.8 14 16.2 14 21 12.2V9.5C21 8.12 19.88 7 18.5 7H5.5C4.12 7 3 8.12 3 9.5V12.2Z" fill="#0B4F9E" />
      <rect x="10" y="11.5" width="4" height="3.2" rx="0.7" fill="#F5A623" />
    </svg>
  );
}

export function LocationPinIcon2D({ className = 'h-5 w-5' }: FeatureIcon2DProps): ReactElement {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <ellipse cx="12" cy="19.5" rx="6.5" ry="2.2" fill="#D0E2F7" stroke="#0B4F9E" strokeWidth="1.1" />
      <path
        d="M12 2.8C8.35 2.8 5.4 5.75 5.4 9.4C5.4 14.1 12 19.6 12 19.6C12 19.6 18.6 14.1 18.6 9.4C18.6 5.75 15.65 2.8 12 2.8Z"
        fill="#F5A623"
        stroke="#834E08"
        strokeWidth="1.2"
      />
      <circle cx="12" cy="9.4" r="3" fill="#0B4F9E" />
      <circle cx="12" cy="9.4" r="1.2" fill="#E4EBF2" />
    </svg>
  );
}

export function ProfileBadgeIcon2D({ className = 'h-5 w-5' }: FeatureIcon2DProps): ReactElement {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" fill="#0B4F9E" />
      <circle cx="12" cy="9.2" r="3.2" fill="#F5A623" />
      <path d="M6.4 18.2C7.4 15.3 9.5 13.8 12 13.8C14.5 13.8 16.6 15.3 17.6 18.2C16.1 19.7 14.1 20.6 12 20.6C9.9 20.6 7.9 19.7 6.4 18.2Z" fill="#E4EBF2" />
    </svg>
  );
}

export function EducationCapIcon2D({ className = 'h-5 w-5' }: FeatureIcon2DProps): ReactElement {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <path d="M2.5 9.5L12 4.5L21.5 9.5L12 14.5L2.5 9.5Z" fill="#0B4F9E" />
      <path d="M6.2 12.1V16.6C6.2 18 8.8 19.5 12 19.5C15.2 19.5 17.8 18 17.8 16.6V12.1L12 15.2L6.2 12.1Z" fill="#0095D9" />
      <path d="M20.2 10.2V16" stroke="#F5A623" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="20.2" cy="17.2" r="1.4" fill="#F5A623" />
    </svg>
  );
}

export function SocialGlobeIcon2D({ className = 'h-5 w-5' }: FeatureIcon2DProps): ReactElement {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9.2" fill="#DCEFE2" stroke="#1F7A3A" strokeWidth="1.3" />
      <ellipse cx="12" cy="12" rx="4.2" ry="9" stroke="#1F7A3A" strokeWidth="1.3" />
      <path d="M3.2 9.5H20.8M3.2 14.5H20.8" stroke="#0B4F9E" strokeWidth="1.2" />
      <circle cx="12" cy="9.5" r="1.4" fill="#F5A623" />
      <circle cx="15.8" cy="14.5" r="1.4" fill="#0B4F9E" />
    </svg>
  );
}

export function HealthCheckIcon2D({ className = 'h-5 w-5' }: FeatureIcon2DProps): ReactElement {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" fill="#DCEFE2" stroke="#1F7A3A" strokeWidth="1.4" />
      <path d="M7.5 12.2L10.6 15.3L16.8 9" stroke="#1F7A3A" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function DatabaseStackIcon2D({ className = 'h-5 w-5' }: FeatureIcon2DProps): ReactElement {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <path d="M4.5 7.5V16.8C4.5 18.6 7.86 20 12 20C16.14 20 19.5 18.6 19.5 16.8V7.5H4.5Z" fill="#0B4F9E" />
      <path d="M4.5 12C4.5 13.8 7.86 15.2 12 15.2C16.14 15.2 19.5 13.8 19.5 12" stroke="#8EC5F8" strokeWidth="1.5" />
      <ellipse cx="12" cy="7.2" rx="7.5" ry="3.2" fill="#0095D9" stroke="#083A75" strokeWidth="1.1" />
      <circle cx="16.2" cy="16.5" r="1.1" fill="#F5A623" />
    </svg>
  );
}

export function CanvasLayoutIcon2D({ className = 'h-4 w-4' }: FeatureIcon2DProps): ReactElement {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <rect x="2.5" y="3" width="19" height="18" rx="2.5" fill="#E4EBF2" stroke="#0B4F9E" strokeWidth="1.3" />
      <rect x="5" y="5.5" width="7" height="6" rx="1" fill="#0B4F9E" />
      <rect x="13.5" y="5.5" width="5.5" height="6" rx="1" fill="#F5A623" />
      <rect x="5" y="13" width="14" height="2.4" rx="0.8" fill="#0095D9" />
      <rect x="5" y="16.6" width="9" height="2.2" rx="0.8" fill="#1F7A3A" />
    </svg>
  );
}

export function ExternalLinkIcon2D({ className = 'h-4 w-4' }: FeatureIcon2DProps): ReactElement {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <rect x="3" y="5.5" width="14.5" height="14.5" rx="2.5" fill="#D0E2F7" stroke="#0B4F9E" strokeWidth="1.3" />
      <path d="M11 13L20.5 3.5" stroke="#0B4F9E" strokeWidth="2" strokeLinecap="round" />
      <path d="M14.5 3.5H20.5V9.5" stroke="#1F7A3A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function DdcPickerIcon2D({ className = 'h-4 w-4' }: FeatureIcon2DProps): ReactElement {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <rect x="2.5" y="4.5" width="9.5" height="15" rx="1.8" fill="#0B4F9E" />
      <rect x="12" y="4.5" width="9.5" height="15" rx="1.8" fill="#0095D9" />
      <rect x="11.2" y="4.5" width="1.6" height="15" fill="#083A75" />
      <path d="M5 8.5H9.5M5 11.5H9.5M5 14.5H8" stroke="#E4EBF2" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M14.5 8.5H19M14.5 11.5H18" stroke="#E4EBF2" strokeWidth="1.4" strokeLinecap="round" />
      <rect x="14.2" y="13.8" width="5" height="3.2" rx="0.8" fill="#F5A623" />
      <rect x="17.8" y="2.8" width="2.2" height="3" rx="0.5" fill="#1F7A3A" />
    </svg>
  );
}

export function CallNumberIcon2D({ className = 'h-4 w-4' }: FeatureIcon2DProps): ReactElement {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <rect x="3" y="3.5" width="18" height="17" rx="2.4" fill="#E4EBF2" stroke="#0B4F9E" strokeWidth="1.5" />
      <rect x="3" y="3.5" width="18" height="5" rx="1.8" fill="#0B4F9E" />
      <rect x="6" y="5.4" width="6" height="1.3" rx="0.65" fill="#F5A623" />
      <circle cx="17.2" cy="6" r="1.1" fill="#0095D9" />
      <path d="M6.2 12H13.5M6.2 15H11.2" stroke="#083A75" strokeWidth="1.6" strokeLinecap="round" />
      <rect x="15" y="11" width="3.5" height="6" rx="0.7" fill="#1F7A3A" />
      <path d="M16 12.6H17.5M16 14.3H17.5M16 15.8H17.5" stroke="#E4EBF2" strokeWidth="0.9" strokeLinecap="round" />
    </svg>
  );
}
