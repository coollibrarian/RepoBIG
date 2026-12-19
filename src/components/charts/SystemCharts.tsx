import { useState } from 'react';
import { cn } from '@/utils/cn';
import type { ReactElement } from 'react';

export interface CurveDataPoint {
  label: string;
  value: number;
  detail?: string;
}

export interface SmoothCurveChartProps {
  data: CurveDataPoint[];
  strokeColor?: string;
  fillColor?: string;
  unitLabel?: string;
  emptyMessage?: string;
}

/**
 * Builds a smooth cubic Bezier SVG path through data points without overshooting below baseline.
 */
function buildSmoothPath(points: Array<{ x: number; y: number }>, maxY: number): string {
  if (points.length === 0) {
    return '';
  }
  if (points.length === 1) {
    return `M ${points[0].x} ${points[0].y}`;
  }

  let path = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const midX = (p0.x + p1.x) / 2;
    const cp1y = Math.min(maxY, p0.y);
    const cp2y = Math.min(maxY, p1.y);
    path += ` C ${midX.toFixed(2)} ${cp1y.toFixed(2)}, ${midX.toFixed(2)} ${cp2y.toFixed(2)}, ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`;
  }
  return path;
}

/**
 * Clean 2D SVG smooth curve & area chart for repository growth and publication year trends.
 */
export function SmoothCurveChart({
  data,
  strokeColor = '#0B4F9E',
  fillColor = '#0095D9',
  unitLabel = 'koleksi',
  emptyMessage = 'Belum ada data untuk ditampilkan pada kurva.',
}: SmoothCurveChartProps): ReactElement {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <div className="flex h-56 items-center justify-center rounded-lg border border-dashed border-[#AEBFD2] bg-[#D8E2EC] px-4 text-center text-xs text-[#4F5D6B]">
        {emptyMessage}
      </div>
    );
  }

  const width = 640;
  const height = 220;
  const padLeft = 40;
  const padRight = 24;
  const padTop = 20;
  const padBottom = 34;
  const chartW = width - padLeft - padRight;
  const chartH = height - padTop - padBottom;
  const baselineY = padTop + chartH;

  const rawMax = Math.max(...data.map((d) => d.value), 1);
  const yMax = Math.max(4, Math.ceil(rawMax * 1.2));

  const points = data.map((item, idx) => {
    const x =
      data.length === 1 ? padLeft + chartW / 2 : padLeft + (idx / (data.length - 1)) * chartW;
    const y = baselineY - (item.value / yMax) * chartH;
    return { x, y, ...item };
  });

  const linePath = buildSmoothPath(points, baselineY);
  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].x.toFixed(2)} ${baselineY.toFixed(2)} L ${points[0].x.toFixed(2)} ${baselineY.toFixed(2)} Z`
      : '';

  const gridSteps = [0, 0.25, 0.5, 0.75, 1];
  const activePoint = hoveredIndex !== null ? points[hoveredIndex] : points[points.length - 1];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#AEBFD2] bg-[#D8E2EC] px-3 py-2 text-xs">
        <span className="font-medium text-[#3B4754]">
          Titik fokus: <strong className="text-[#1E1E1E]">{activePoint.label}</strong>
          {activePoint.detail ? ` (${activePoint.detail})` : ''}
        </span>
        <span className="font-mono font-bold text-[#0B4F9E]">
          {activePoint.value} {unitLabel}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-56 w-full overflow-visible"
        role="img"
        aria-label="Kurva statistik koleksi"
      >
        <defs>
          <linearGradient id="bigCurveFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={fillColor} stopOpacity="0.28" />
            <stop offset="100%" stopColor={fillColor} stopOpacity="0.03" />
          </linearGradient>
        </defs>

        {gridSteps.map((step) => {
          const y = baselineY - step * chartH;
          const tickVal = Math.round(step * yMax);
          return (
            <g key={step}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="#AEBFD2"
                strokeWidth="1"
                strokeDasharray={step === 0 ? undefined : '3 3'}
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-[#4F5D6B] font-mono text-[10px]"
              >
                {tickVal}
              </text>
            </g>
          );
        })}

        {areaPath ? <path d={areaPath} fill="url(#bigCurveFill)" /> : null}

        {points.length > 1 ? (
          <path
            d={linePath}
            fill="none"
            stroke={strokeColor}
            strokeWidth="2.75"
            strokeLinecap="round"
          />
        ) : null}

        {hoveredIndex !== null && points[hoveredIndex] ? (
          <line
            x1={points[hoveredIndex].x}
            y1={padTop}
            x2={points[hoveredIndex].x}
            y2={baselineY}
            stroke="#F5A623"
            strokeWidth="1.25"
            strokeDasharray="3 3"
          />
        ) : null}

        {points.map((pt, idx) => {
          const isHovered = hoveredIndex === idx;
          return (
            <g
              key={`${pt.label}-${idx}`}
              className="cursor-pointer"
              onMouseEnter={() => setHoveredIndex(idx)}
              onMouseLeave={() => setHoveredIndex(null)}
            >
              <circle cx={pt.x} cy={pt.y} r={14} fill="transparent" />
              <circle
                cx={pt.x}
                cy={pt.y}
                r={isHovered ? 5.5 : 4}
                fill={isHovered ? '#F5A623' : '#EBF0F6'}
                stroke={strokeColor}
                strokeWidth="2.25"
              />
              <text
                x={pt.x}
                y={baselineY + 18}
                textAnchor="middle"
                className={cn(
                  'font-mono text-[10px]',
                  isHovered ? 'fill-[#0B4F9E] font-bold' : 'fill-[#3B4754]'
                )}
              >
                {pt.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export interface BarDatum {
  key: string;
  label: string;
  value: number;
  secondaryLabel: string;
  color: string;
}

export interface PillarBarChartProps {
  data: BarDatum[];
  total: number;
  compact?: boolean;
}

/**
 * Clean comparative horizontal bar chart with crisp non-wrapping metric alignment.
 */
export function PillarBarChart({
  data,
  total,
  compact = false,
}: PillarBarChartProps): ReactElement {
  return (
    <div className="space-y-3.5">
      {data.map((item) => {
        const pct = total > 0 ? Math.round((item.value / total) * 100) : 0;
        return (
          <div key={item.key} className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-2 text-xs">
              <span className="min-w-0 truncate font-semibold text-[#1E1E1E]">{item.label}</span>
              <span className="shrink-0 font-mono text-[#3B4754]">
                <strong className="text-[#1E1E1E]">{item.value}</strong> ({pct}%)
                {!compact && item.secondaryLabel ? ` • ${item.secondaryLabel}` : ''}
              </span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full border border-[#AEBFD2] bg-[#CFD8E3]">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.max(item.value > 0 ? 4 : 0, pct)}%`,
                  backgroundColor: item.color,
                }}
              />
            </div>
            {compact && item.secondaryLabel ? (
              <div className="text-[11px] text-[#4F5D6B]">{item.secondaryLabel}</div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

export interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

export interface AvailabilityDonutChartProps {
  segments: DonutSegment[];
  centerLabel: string;
  layout?: 'horizontal' | 'vertical';
}

/**
 * Clean 2D SVG ring/donut chart supporting both horizontal and vertical layouts without clipping.
 */
export function AvailabilityDonutChart({
  segments,
  centerLabel,
  layout = 'horizontal',
}: AvailabilityDonutChartProps): ReactElement {
  const total = segments.reduce((sum, s) => sum + s.value, 0);
  const size = layout === 'vertical' ? 136 : 148;
  const strokeWidth = layout === 'vertical' ? 16 : 18;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let cumulativeFraction = 0;

  return (
    <div
      className={cn(
        'flex items-center gap-4',
        layout === 'vertical' ? 'flex-col' : 'flex-col sm:flex-row'
      )}
    >
      <div
        className="relative flex shrink-0 items-center justify-center"
        style={{ width: `${size}px`, height: `${size}px` }}
      >
        <svg viewBox={`0 0 ${size} ${size}`} className="h-full w-full -rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#CFD8E3"
            strokeWidth={strokeWidth}
          />
          {total > 0
            ? segments.map((seg) => {
                if (seg.value <= 0) {
                  return null;
                }
                const fraction = seg.value / total;
                const dashLength = fraction * circumference;
                const dashOffset = -cumulativeFraction * circumference;
                cumulativeFraction += fraction;
                return (
                  <circle
                    key={seg.label}
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="none"
                    stroke={seg.color}
                    strokeWidth={strokeWidth}
                    strokeDasharray={`${dashLength} ${circumference}`}
                    strokeDashoffset={dashOffset}
                  />
                );
              })
            : null}
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <div className="font-mono text-2xl font-bold tabular-nums text-[#1E1E1E]">{total}</div>
          <div className="text-[11px] font-medium text-[#4F5D6B]">{centerLabel}</div>
        </div>
      </div>

      <div className="w-full min-w-0 flex-1 space-y-2">
        {segments.map((seg) => {
          const pct = total > 0 ? Math.round((seg.value / total) * 100) : 0;
          return (
            <div
              key={seg.label}
              className="flex items-center justify-between gap-2 rounded-md border border-[#AEBFD2] bg-[#D8E2EC] px-3 py-2 text-xs"
            >
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: seg.color }}
                />
                <span className="truncate font-medium text-[#1E1E1E]">{seg.label}</span>
              </div>
              <span className="shrink-0 font-mono font-bold tabular-nums text-[#1E1E1E]">
                {seg.value} <span className="font-normal text-[#4F5D6B]">({pct}%)</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
