import { useMemo } from 'react';
import { encodeCode39 } from '@/utils/code39';
import type { ReactElement } from 'react';

export interface BarcodeSvgProps {
  value: string;
  barColor?: string;
  textColor?: string;
  showText?: boolean;
  fontSize?: number;
  className?: string;
}

/**
 * Pure vector SVG Code-39 barcode renderer (zero external dependencies, offline-first).
 */
export function BarcodeSvg({
  value,
  barColor = '#000000',
  textColor = '#0F172A',
  showText = true,
  fontSize = 8,
  className,
}: BarcodeSvgProps): ReactElement {
  const encoded = useMemo(() => encodeCode39(value), [value]);
  const barHeight = 52;
  const textHeight = showText ? Math.max(12, Math.round(fontSize * 1.85)) : 0;
  const quietZone = 4;
  const viewWidth = encoded.totalWidth + quietZone * 2;
  const viewHeight = barHeight + textHeight;

  return (
    <svg
      viewBox={`0 0 ${viewWidth} ${viewHeight}`}
      preserveAspectRatio="xMidYMid meet"
      className={className ?? 'h-full w-full'}
      role="img"
      aria-label={`Barcode Code-39 ${encoded.normalizedValue}`}
    >
      <g transform={`translate(${quietZone}, 0)`}>
        {encoded.bars.map((bar, index) => (
          <rect
            key={`${bar.x}-${index}`}
            x={bar.x}
            y={0}
            width={bar.width}
            height={barHeight}
            fill={barColor}
          />
        ))}
      </g>
      {showText ? (
        <text
          x={viewWidth / 2}
          y={barHeight + textHeight * 0.78}
          textAnchor="middle"
          fill={textColor}
          fontSize={Math.max(8, Math.round(fontSize * 1.35))}
          fontFamily="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
          fontWeight={700}
          letterSpacing={1.1}
        >
          {encoded.normalizedValue}
        </text>
      ) : null}
    </svg>
  );
}
