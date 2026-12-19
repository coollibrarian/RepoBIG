import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { cn } from '@/utils/cn';
import { BarcodeSvg } from './BarcodeSvg';
import {
  buildCallNumberLines,
  ELEMENT_ORDER,
  resolveAccentColor,
} from './labelTypes';
import type { ReactElement } from 'react';
import type { LabelDesignConfig, LabelElementId, LabelQueueItem } from './labelTypes';

export interface LabelRendererProps {
  item: LabelQueueItem;
  design: LabelDesignConfig;
  /** Width of the rendered sticker in CSS pixels (height follows widthMm/heightMm ratio). */
  widthPx: number;
  className?: string;
  /** Optional interactive overlay rendered on top of each element (used by canvas editor). */
  selectedElementId?: LabelElementId | null;
  showGrid?: boolean;
  onElementPointerDown?: (
    elementId: LabelElementId,
    event: React.PointerEvent<HTMLDivElement>
  ) => void;
  onResizePointerDown?: (
    elementId: LabelElementId,
    event: React.PointerEvent<HTMLButtonElement>
  ) => void;
  snapGuides?: { centerX: boolean; centerY: boolean };
}

/**
 * High-fidelity sticker renderer using percentage-based element coordinates so
 * previews, the Canva-like canvas editor, and A4 PDF exports match 1:1.
 */
export function LabelRenderer({
  item,
  design,
  widthPx,
  className,
  selectedElementId = null,
  showGrid = false,
  onElementPointerDown,
  onResizePointerDown,
  snapGuides,
}: LabelRendererProps): ReactElement {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const isInteractive = Boolean(onElementPointerDown);

  const aspectRatio = design.heightMm / Math.max(1, design.widthMm);
  const heightPx = Math.round(widthPx * aspectRatio);
  // Convert PDF pt to CSS px proportionally to sticker physical width (1mm ≈ 2.8346pt)
  const pxPerMm = widthPx / Math.max(1, design.widthMm);
  const ptToPx = (pt: number): number => Math.max(6, pt * 0.352778 * pxPerMm);

  const accentColor = resolveAccentColor(design.theme, item.ddcCode);
  const qrColor = design.elements.qrcode.color || design.theme.qrColor;

  useEffect(() => {
    if (!design.elements.qrcode.visible) {
      return;
    }
    let cancelled = false;
    void QRCode.toDataURL(item.qrPayload, {
      width: 240,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: qrColor,
        light: design.theme.backgroundColor,
      },
    }).then((url) => {
      if (!cancelled) {
        setQrDataUrl(url);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [design.elements.qrcode.visible, design.theme.backgroundColor, item.qrPayload, qrColor]);

  const orderedElements = [...ELEMENT_ORDER]
    .map((id) => design.elements[id])
    .sort((a, b) => a.zIndex - b.zIndex);

  const borderRadiusPx = design.theme.borderRadiusMm * pxPerMm;

  return (
    <div
      className={cn(
        'relative overflow-hidden select-none',
        design.theme.showBorder ? 'border' : 'border border-dashed border-[#CBD5E1]',
        className
      )}
      style={{
        width: `${widthPx}px`,
        height: `${heightPx}px`,
        backgroundColor: design.theme.backgroundColor,
        borderColor: design.theme.showBorder ? design.theme.borderColor : undefined,
        borderRadius: `${borderRadiusPx}px`,
      }}
    >
      {/* Optional snapping grid */}
      {showGrid ? (
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(59,130,246,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(59,130,246,0.14) 1px, transparent 1px)',
            backgroundSize: '10% 10%',
          }}
        />
      ) : null}

      {/* Center snap alignment guides */}
      {snapGuides?.centerX ? (
        <div className="pointer-events-none absolute inset-y-0 left-1/2 z-50 w-px -translate-x-1/2 border-l border-dashed border-[#0F5CB8]" />
      ) : null}
      {snapGuides?.centerY ? (
        <div className="pointer-events-none absolute inset-x-0 top-1/2 z-50 h-px -translate-y-1/2 border-t border-dashed border-[#0F5CB8]" />
      ) : null}

      {orderedElements.map((el) => {
        if (!el.visible) {
          return null;
        }
        if (el.id === 'institution' && !design.theme.showInstitutionName) {
          return null;
        }

        const isSelected = isInteractive && selectedElementId === el.id;
        const alignClass =
          el.align === 'center'
            ? 'items-center text-center'
            : el.align === 'right'
              ? 'items-end text-right'
              : 'items-start text-left';

        const justifyClass =
          el.align === 'center'
            ? 'justify-center'
            : el.align === 'right'
              ? 'justify-end'
              : 'justify-start';

        return (
          <div
            key={el.id}
            onPointerDown={
              isInteractive && onElementPointerDown
                ? (event) => onElementPointerDown(el.id, event)
                : undefined
            }
            className={cn(
              'absolute box-border transition-shadow',
              isInteractive && 'cursor-move touch-none',
              isSelected
                ? 'ring-2 ring-[#0F5CB8] ring-offset-0'
                : isInteractive
                  ? 'hover:ring-1 hover:ring-[#3884D8]/70'
                  : ''
            )}
            style={{
              left: `${el.x}%`,
              top: `${el.y}%`,
              width: `${el.w}%`,
              height: `${el.h}%`,
              zIndex: el.zIndex,
            }}
          >
            {el.id === 'ddc_band' ? (
              <div
                className="h-full w-full"
                style={{ backgroundColor: el.color || accentColor }}
              />
            ) : null}

            {el.id === 'divider' ? (
              <div className="flex h-full w-full items-center justify-center">
                <div
                  className={cn(el.w < el.h ? 'h-full w-[1.5px]' : 'h-[1.5px] w-full')}
                  style={{ backgroundColor: el.color || design.theme.borderColor }}
                />
              </div>
            ) : null}

            {el.id === 'institution' ? (
              <div
                className={cn('flex h-full w-full overflow-hidden px-0.5 leading-tight', alignClass, justifyClass)}
                style={{
                  color: el.color || design.theme.headerTextColor,
                  fontSize: `${ptToPx(el.fontSize)}px`,
                  fontWeight: el.fontWeight === 'bold' ? 700 : 400,
                }}
              >
                <span className="line-clamp-2 uppercase tracking-wide">
                  {design.theme.institutionName || 'PKIG BIG'}
                </span>
              </div>
            ) : null}

            {el.id === 'call_number' ? (
              <div
                className={cn(
                  'flex h-full w-full flex-col justify-center overflow-hidden font-mono leading-[1.1]',
                  alignClass
                )}
                style={{
                  color: el.color || design.theme.textColor,
                  fontSize: `${ptToPx(el.fontSize)}px`,
                  fontWeight: el.fontWeight === 'bold' ? 700 : 400,
                }}
              >
                {buildCallNumberLines(item.callNumber).map((line, idx) => (
                  <span key={`${line}-${idx}`} className="w-full truncate">
                    {line}
                  </span>
                ))}
              </div>
            ) : null}

            {el.id === 'title' ? (
              <div
                className={cn(
                  'flex h-full w-full overflow-hidden leading-tight',
                  alignClass,
                  justifyClass
                )}
                style={{
                  color: el.color || design.theme.textColor,
                  fontSize: `${ptToPx(el.fontSize)}px`,
                  fontWeight: el.fontWeight === 'bold' ? 700 : 400,
                }}
              >
                <span className="line-clamp-2">{item.title || 'Tanpa Judul'}</span>
              </div>
            ) : null}

            {el.id === 'meta' ? (
              <div
                className={cn(
                  'flex h-full w-full overflow-hidden leading-tight',
                  alignClass,
                  justifyClass
                )}
                style={{
                  color: el.color || design.theme.textColor,
                  fontSize: `${ptToPx(el.fontSize)}px`,
                  fontWeight: el.fontWeight === 'bold' ? 700 : 400,
                }}
              >
                <span className="line-clamp-2">{item.secondaryText || item.pillarLabel}</span>
              </div>
            ) : null}

            {el.id === 'barcode' ? (
              <div className="flex h-full w-full items-center justify-center overflow-hidden">
                <BarcodeSvg
                  value={item.barcodeValue}
                  barColor={el.color || design.theme.barcodeColor}
                  textColor={design.theme.textColor}
                  showText={design.theme.showBarcodeText}
                  fontSize={el.fontSize}
                />
              </div>
            ) : null}

            {el.id === 'qrcode' ? (
              <div className="flex h-full w-full items-center justify-center overflow-hidden p-0.5">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt={`QR ${item.title}`}
                    className="h-full w-full object-contain"
                    draggable={false}
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center rounded border border-dashed border-[#94A3B8] text-[9px] text-[#64748B]">
                    QR
                  </div>
                )}
              </div>
            ) : null}

            {/* Corner resize handle when selected */}
            {isSelected && onResizePointerDown ? (
              <button
                type="button"
                aria-label={`Ubah ukuran ${el.label}`}
                onPointerDown={(event) => {
                  event.stopPropagation();
                  onResizePointerDown(el.id, event);
                }}
                className="absolute -right-1.5 -bottom-1.5 h-3.5 w-3.5 cursor-nwse-resize rounded-xs border-2 border-[#FFFFFF] bg-[#0F5CB8] shadow-xs"
              />
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
