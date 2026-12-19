import type { ReactElement } from 'react';

export interface LabelTabIcon2DProps {
  active?: boolean;
  className?: string;
}

/**
 * Flat 2D multi-color institutional icons for the 3 Studio Label & QR tabs,
 * adapting contrast cleanly for both active (#0B4F9E) and inactive (#E4EBF2) states.
 */

export function PreviewComposeIcon2D({
  active = false,
  className = 'h-5 w-5',
}: LabelTabIcon2DProps): ReactElement {
  const frameStroke = active ? '#FFFFFF' : '#083A75';
  const tileA = active ? '#F5A623' : '#0B4F9E';
  const tileB = active ? '#7DD3FC' : '#0095D9';
  const tileC = active ? '#86EFAC' : '#1F7A3A';
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <rect x="3" y="3" width="8" height="8.5" rx="2" fill={tileA} stroke={frameStroke} strokeWidth="0.9" />
      <rect x="13" y="3" width="8" height="8.5" rx="2" fill={tileB} stroke={frameStroke} strokeWidth="0.9" />
      <rect x="3" y="13.5" width="8" height="7.5" rx="2" fill={tileC} stroke={frameStroke} strokeWidth="0.9" />
      <rect x="13" y="13.5" width="8" height="7.5" rx="2" fill="#FFFFFF" stroke={frameStroke} strokeWidth="0.9" />
      <rect x="14.7" y="15.8" width="4.6" height="1.2" rx="0.6" fill="#0B4F9E" />
      <rect x="14.7" y="18" width="3.2" height="1.2" rx="0.6" fill="#64748B" />
    </svg>
  );
}

export function CanvasStudioIcon2D({
  active = false,
  className = 'h-5 w-5',
}: LabelTabIcon2DProps): ReactElement {
  const frameStroke = active ? '#FFFFFF' : '#083A75';
  const headerFill = active ? '#F5A623' : '#0095D9';
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      {/* Artboard canvas */}
      <rect x="2.5" y="4" width="16.5" height="14.5" rx="2.2" fill="#FFFFFF" stroke={frameStroke} strokeWidth="1.2" />
      {/* Colored band inside canvas */}
      <rect x="4.5" y="6" width="12.5" height="3.2" rx="0.9" fill={headerFill} />
      {/* Mini blocks */}
      <rect x="4.5" y="10.8" width="4.5" height="5.5" rx="0.9" fill="#0B4F9E" />
      <rect x="10.2" y="11" width="6.8" height="1.6" rx="0.7" fill="#64748B" fillOpacity="0.6" />
      <rect x="10.2" y="13.8" width="5" height="1.6" rx="0.7" fill="#1F7A3A" />
      {/* Resize handle */}
      <rect x="17.5" y="17" width="3" height="3" rx="0.7" fill="#F5A623" stroke={frameStroke} strokeWidth="0.9" />
      {/* Overlapping edit pencil */}
      <path
        d="M15.6 15.2L20.4 10.4L22 12L17.2 16.8L15 17.4L15.6 15.2Z"
        fill="#F5A623"
        stroke={frameStroke}
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PrintLabelIcon2D({
  active = false,
  className = 'h-5 w-5',
}: LabelTabIcon2DProps): ReactElement {
  const stroke = active ? '#FFFFFF' : '#083A75';
  const bodyFill = active ? '#7DD3FC' : '#0B4F9E';
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      {/* Top paper feed */}
      <rect x="6.5" y="2.5" width="11" height="5.5" rx="1.2" fill="#FFFFFF" stroke={stroke} strokeWidth="1.1" />
      {/* Printer body */}
      <rect x="2.5" y="7.2" width="19" height="9" rx="2.2" fill={bodyFill} stroke={stroke} strokeWidth="1.1" />
      {/* Status LED */}
      <circle cx="18.2" cy="10.4" r="1.2" fill="#F5A623" />
      <rect x="5" y="10" width="5" height="1.4" rx="0.7" fill="#FFFFFF" fillOpacity="0.8" />
      {/* Printed barcode sticker coming out */}
      <rect x="6" y="13.5" width="12" height="8" rx="1.2" fill="#FFFFFF" stroke={stroke} strokeWidth="1.1" />
      {/* Mini barcode lines */}
      <rect x="8" y="15.4" width="1.1" height="4" rx="0.3" fill="#083A75" />
      <rect x="9.8" y="15.4" width="0.8" height="4" rx="0.3" fill="#083A75" />
      <rect x="11.3" y="15.4" width="1.3" height="4" rx="0.3" fill="#DC2626" />
      <rect x="13.3" y="15.4" width="0.8" height="4" rx="0.3" fill="#083A75" />
      <rect x="14.8" y="15.4" width="1.2" height="4" rx="0.3" fill="#083A75" />
    </svg>
  );
}
