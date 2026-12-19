import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDownToLine,
  ArrowUpToLine,
  Check,
  Eye,
  EyeOff,
  Grid,
  Move,
  Palette,
  RotateCcw,
  Ruler,
  Save,
  SlidersHorizontal,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { INPUT_CLASS_NAME } from '@/components/ui/FormField';
import { cn } from '@/utils/cn';
import { LabelRenderer } from './LabelRenderer';
import {
  createDefaultElements,
  DDC_COLOR_MAP,
  ELEMENT_ORDER,
  getDdcColorLabel,
  LABEL_MODE_OPTIONS,
  saveDesignPreset,
  STICKER_PRESETS,
  THEME_SWATCHES,
} from './labelTypes';
import type { ReactElement } from 'react';
import type {
  BarcodeSizePreset,
  LabelDesignConfig,
  LabelElementId,
  LabelElementLayout,
  LabelMode,
  LabelQueueItem,
  StickerPresetId,
  TextAlign,
} from './labelTypes';

export interface LabelCanvasEditorProps {
  previewItem: LabelQueueItem;
  design: LabelDesignConfig;
  onDesignChange: (next: LabelDesignConfig) => void;
  onSwitchMode: (mode: LabelMode) => void;
  onSelectPreset: (presetId: StickerPresetId) => void;
  onChangeBarcodeSize: (size: BarcodeSizePreset) => void;
}

type InspectorTab = 'element' | 'color' | 'size';

interface DragState {
  type: 'move' | 'resize';
  elementId: LabelElementId;
  startClientX: number;
  startClientY: number;
  origX: number;
  origY: number;
  origW: number;
  origH: number;
  canvasW: number;
  canvasH: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Interactive Canva-like drag-and-drop sticker designer allowing librarians to
 * reposition, resize, align, style, and recolor every label & barcode element.
 */
export function LabelCanvasEditor({
  previewItem,
  design,
  onDesignChange,
  onSwitchMode,
  onSelectPreset,
  onChangeBarcodeSize,
}: LabelCanvasEditorProps): ReactElement {
  const [selectedId, setSelectedId] = useState<LabelElementId>('barcode');
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('element');
  const [showGrid, setShowGrid] = useState(true);
  const [snapToGrid, setSnapToGrid] = useState(false);
  const [zoom, setZoom] = useState(1.15);
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [snapGuides, setSnapGuides] = useState<{ centerX: boolean; centerY: boolean }>({
    centerX: false,
    centerY: false,
  });

  const canvasWrapperRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const designRef = useRef<LabelDesignConfig>(design);
  designRef.current = design;

  const baseWidthPx = design.widthMm < 55 ? 280 : design.widthMm > 85 ? 420 : 360;
  const renderedWidthPx = Math.round(baseWidthPx * zoom);
  const renderedHeightPx = Math.round(
    renderedWidthPx * (design.heightMm / Math.max(1, design.widthMm))
  );

  const selectedElement = design.elements[selectedId];

  const updateElement = useCallback(
    (id: LabelElementId, patch: Partial<LabelElementLayout>): void => {
      const current = designRef.current;
      onDesignChange({
        ...current,
        elements: {
          ...current.elements,
          [id]: {
            ...current.elements[id],
            ...patch,
          },
        },
      });
    },
    [onDesignChange]
  );

  const updateTheme = (patch: Partial<LabelDesignConfig['theme']>): void => {
    onDesignChange({
      ...design,
      theme: {
        ...design.theme,
        ...patch,
      },
    });
  };

  // Global pointer listeners for smooth drag & resize
  useEffect(() => {
    const handlePointerMove = (event: PointerEvent): void => {
      const drag = dragRef.current;
      if (!drag) {
        return;
      }

      const deltaXPercent = ((event.clientX - drag.startClientX) / Math.max(1, drag.canvasW)) * 100;
      const deltaYPercent = ((event.clientY - drag.startClientY) / Math.max(1, drag.canvasH)) * 100;

      if (drag.type === 'move') {
        let nextX = clamp(drag.origX + deltaXPercent, 0, 100 - drag.origW);
        let nextY = clamp(drag.origY + deltaYPercent, 0, 100 - drag.origH);

        if (snapToGrid) {
          nextX = Math.round(nextX / 2) * 2;
          nextY = Math.round(nextY / 2) * 2;
        }

        const centerX = nextX + drag.origW / 2;
        const centerY = nextY + drag.origH / 2;
        let hitCenterX = false;
        let hitCenterY = false;

        if (Math.abs(centerX - 50) <= 1.6) {
          nextX = 50 - drag.origW / 2;
          hitCenterX = true;
        }
        if (Math.abs(centerY - 50) <= 1.6) {
          nextY = 50 - drag.origH / 2;
          hitCenterY = true;
        }

        setSnapGuides({ centerX: hitCenterX, centerY: hitCenterY });
        updateElement(drag.elementId, {
          x: Math.round(clamp(nextX, 0, 100 - drag.origW) * 10) / 10,
          y: Math.round(clamp(nextY, 0, 100 - drag.origH) * 10) / 10,
        });
      } else {
        let nextW = clamp(drag.origW + deltaXPercent, 1, 100 - drag.origX);
        let nextH = clamp(drag.origH + deltaYPercent, 1, 100 - drag.origY);

        if (snapToGrid) {
          nextW = Math.max(1, Math.round(nextW / 2) * 2);
          nextH = Math.max(1, Math.round(nextH / 2) * 2);
        }

        updateElement(drag.elementId, {
          w: Math.round(nextW * 10) / 10,
          h: Math.round(nextH * 10) / 10,
        });
      }
    };

    const handlePointerUp = (): void => {
      if (dragRef.current) {
        dragRef.current = null;
        setSnapGuides({ centerX: false, centerY: false });
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [snapToGrid, updateElement]);

  // Keyboard arrow nudging
  const handleCanvasKeyDown = (event: React.KeyboardEvent<HTMLDivElement>): void => {
    if (!selectedElement?.visible) {
      return;
    }
    const step = event.shiftKey ? 5 : 1;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      updateElement(selectedId, { x: clamp(selectedElement.x - step, 0, 100 - selectedElement.w) });
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      updateElement(selectedId, { x: clamp(selectedElement.x + step, 0, 100 - selectedElement.w) });
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      updateElement(selectedId, { y: clamp(selectedElement.y - step, 0, 100 - selectedElement.h) });
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      updateElement(selectedId, { y: clamp(selectedElement.y + step, 0, 100 - selectedElement.h) });
    }
  };

  const handleElementPointerDown = (
    elementId: LabelElementId,
    event: React.PointerEvent<HTMLDivElement>
  ): void => {
    event.preventDefault();
    event.stopPropagation();
    setSelectedId(elementId);
    const el = design.elements[elementId];
    dragRef.current = {
      type: 'move',
      elementId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      origX: el.x,
      origY: el.y,
      origW: el.w,
      origH: el.h,
      canvasW: renderedWidthPx,
      canvasH: renderedHeightPx,
    };
    canvasWrapperRef.current?.focus();
  };

  const handleResizePointerDown = (
    elementId: LabelElementId,
    event: React.PointerEvent<HTMLButtonElement>
  ): void => {
    event.preventDefault();
    event.stopPropagation();
    setSelectedId(elementId);
    const el = design.elements[elementId];
    dragRef.current = {
      type: 'resize',
      elementId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      origX: el.x,
      origY: el.y,
      origW: el.w,
      origH: el.h,
      canvasW: renderedWidthPx,
      canvasH: renderedHeightPx,
    };
  };

  const handleQuickAlign = (target: 'left' | 'centerX' | 'right' | 'top' | 'centerY' | 'bottom'): void => {
    const el = selectedElement;
    if (target === 'left') {
      updateElement(selectedId, { x: 2 });
    } else if (target === 'centerX') {
      updateElement(selectedId, { x: Math.round(((100 - el.w) / 2) * 10) / 10 });
    } else if (target === 'right') {
      updateElement(selectedId, { x: Math.round((98 - el.w) * 10) / 10 });
    } else if (target === 'top') {
      updateElement(selectedId, { y: 2 });
    } else if (target === 'centerY') {
      updateElement(selectedId, { y: Math.round(((100 - el.h) / 2) * 10) / 10 });
    } else {
      updateElement(selectedId, { y: Math.round((98 - el.h) * 10) / 10 });
    }
  };

  const handleResetLayout = (): void => {
    onDesignChange({
      ...design,
      elements: createDefaultElements(design.mode, design.barcodeSize),
    });
  };

  const handleSavePreset = (): void => {
    saveDesignPreset(design);
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 2200);
  };

  const handleLayerShift = (direction: 'front' | 'back'): void => {
    const delta = direction === 'front' ? 1 : -1;
    updateElement(selectedId, { zIndex: clamp(selectedElement.zIndex + delta, 0, 12) });
  };

  const isTextElement =
    selectedId === 'institution' ||
    selectedId === 'call_number' ||
    selectedId === 'title' ||
    selectedId === 'meta';

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
      {/* Left Column: Layers & Quick Mode */}
      <Card className="flex flex-col overflow-hidden border-[#AEBFD2] bg-white xl:col-span-3">
        <div className="border-b border-[#CBD5E1] bg-[#F1F5F9] px-3.5 py-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F172A]">
              Layer Elemen
            </h3>
            <span className="text-[10px] font-medium text-[#64748B]">Klik untuk atur</span>
          </div>
        </div>

        <div className="divide-y divide-[#E2E8F0] p-2">
          {ELEMENT_ORDER.map((id) => {
            const el = design.elements[id];
            const isSelected = selectedId === id;
            const isInstHiddenByGlobal = id === 'institution' && !design.theme.showInstitutionName;
            const effectiveVisible = el.visible && !isInstHiddenByGlobal;

            return (
              <div
                key={id}
                className={cn(
                  'flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 transition-colors',
                  isSelected ? 'bg-[#EFF6FF] ring-1 ring-[#3884D8]' : 'hover:bg-[#F8FAFC]'
                )}
              >
                <button
                  type="button"
                  onClick={() => {
                    setSelectedId(id);
                    setInspectorTab('element');
                  }}
                  className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left"
                >
                  <Move
                    className={cn(
                      'h-3.5 w-3.5 shrink-0',
                      isSelected ? 'text-[#0B4F9E]' : 'text-[#94A3B8]'
                    )}
                  />
                  <span
                    className={cn(
                      'truncate text-xs font-medium',
                      effectiveVisible ? 'text-[#0F172A]' : 'text-[#94A3B8] line-through'
                    )}
                  >
                    {el.label}
                  </span>
                </button>

                <button
                  type="button"
                  title={effectiveVisible ? 'Sembunyikan elemen' : 'Tampilkan elemen'}
                  onClick={() => {
                    if (id === 'institution' && !design.theme.showInstitutionName) {
                      updateTheme({ showInstitutionName: true });
                      updateElement(id, { visible: true });
                    } else {
                      updateElement(id, { visible: !el.visible });
                    }
                  }}
                  className="cursor-pointer rounded p-1 text-[#475569] hover:bg-[#E2E8F0]"
                >
                  {effectiveVisible ? (
                    <Eye className="h-3.5 w-3.5 text-[#0B4F9E]" />
                  ) : (
                    <EyeOff className="h-3.5 w-3.5 text-[#94A3B8]" />
                  )}
                </button>
              </div>
            );
          })}
        </div>

        <div className="mt-auto border-t border-[#E2E8F0] bg-[#F8FAFC] p-3 space-y-2">
          <div className="text-[11px] font-semibold text-[#475569]">Template Cepat</div>
          <div className="grid grid-cols-2 gap-1.5">
            {LABEL_MODE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSwitchMode(opt.id)}
                className={cn(
                  'cursor-pointer rounded-lg border px-2 py-1.5 text-center text-[11px] font-semibold transition-colors',
                  design.mode === opt.id
                    ? 'border-[#0B4F9E] bg-[#0B4F9E] text-white'
                    : 'border-[#CBD5E1] bg-white text-[#334155] hover:bg-[#E2E8F0]'
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {/* Center Column: Interactive Canva-like Stage */}
      <Card className="flex flex-col overflow-hidden border-[#AEBFD2] bg-white xl:col-span-6">
        {/* Studio Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#CBD5E1] bg-[#F1F5F9] px-3 py-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowGrid((prev) => !prev)}
              className={cn(
                'inline-flex cursor-pointer items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors',
                showGrid
                  ? 'border-[#0B4F9E] bg-[#EFF6FF] text-[#0B4F9E]'
                  : 'border-[#CBD5E1] bg-white text-[#475569] hover:bg-[#E2E8F0]'
              )}
            >
              <Grid className="h-3.5 w-3.5" /> Grid
            </button>
            <button
              type="button"
              onClick={() => setSnapToGrid((prev) => !prev)}
              className={cn(
                'cursor-pointer rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors',
                snapToGrid
                  ? 'border-[#0B4F9E] bg-[#EFF6FF] text-[#0B4F9E]'
                  : 'border-[#CBD5E1] bg-white text-[#475569] hover:bg-[#E2E8F0]'
              )}
            >
              Snap 2%
            </button>
            <span className="ml-1 rounded bg-white px-2 py-1 font-mono text-[10px] font-semibold text-[#334155] ring-1 ring-[#CBD5E1]">
              {design.widthMm} × {design.heightMm} mm
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              title="Perkecil"
              onClick={() => setZoom((z) => Math.max(0.75, Math.round((z - 0.15) * 100) / 100))}
              className="cursor-pointer rounded p-1 text-[#334155] hover:bg-[#E2E8F0]"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <span className="w-10 text-center font-mono text-[11px] font-semibold text-[#0F172A]">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              title="Perbesar"
              onClick={() => setZoom((z) => Math.min(1.6, Math.round((z + 0.15) * 100) / 100))}
              className="cursor-pointer rounded p-1 text-[#334155] hover:bg-[#E2E8F0]"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Workspace checkerboard stage */}
        <div
          ref={canvasWrapperRef}
          tabIndex={0}
          onKeyDown={handleCanvasKeyDown}
          className="relative flex min-h-[370px] flex-1 flex-col items-center justify-center overflow-auto bg-[#E2E8F0] p-6 outline-none"
          style={{
            backgroundImage:
              'radial-gradient(#CBD5E1 1px, transparent 1px)',
            backgroundSize: '16px 16px',
          }}
        >
          <div className="rounded-lg bg-white/40 p-3 shadow-lg ring-1 ring-[#94A3B8]/40">
            <LabelRenderer
              item={previewItem}
              design={design}
              widthPx={renderedWidthPx}
              selectedElementId={selectedId}
              showGrid={showGrid}
              snapGuides={snapGuides}
              onElementPointerDown={handleElementPointerDown}
              onResizePointerDown={handleResizePointerDown}
            />
          </div>

          <p className="mt-4 text-center text-[11px] text-[#475569]">
            Seret elemen untuk memindahkan posisi • Tarik kotak biru di sudut kanan bawah untuk
            mengubah ukuran • Gunakan tombol panah keyboard untuk geser presisi.
          </p>
        </div>

        {/* Bottom Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5">
          <Button
            variant="outline"
            onClick={handleResetLayout}
            icon={<RotateCcw className="h-3.5 w-3.5" />}
            className="h-8 px-3 text-xs"
          >
            Reset Tata Letak
          </Button>
          <div className="flex items-center gap-2">
            {savedFeedback ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D]">
                <Check className="h-3.5 w-3.5" /> Tersimpan
              </span>
            ) : null}
            <Button
              variant="primary"
              onClick={handleSavePreset}
              icon={<Save className="h-3.5 w-3.5" />}
              className="h-8 px-3 text-xs"
            >
              Simpan Preset Desain
            </Button>
          </div>
        </div>
      </Card>

      {/* Right Column: Properties Inspector */}
      <Card className="flex flex-col overflow-hidden border-[#AEBFD2] bg-white xl:col-span-3">
        <div className="grid grid-cols-3 border-b border-[#CBD5E1] bg-[#F1F5F9]">
          {(
            [
              { id: 'element', label: 'Elemen', icon: <SlidersHorizontal className="h-3.5 w-3.5" /> },
              { id: 'color', label: 'Warna', icon: <Palette className="h-3.5 w-3.5" /> },
              { id: 'size', label: 'Ukuran', icon: <Ruler className="h-3.5 w-3.5" /> },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setInspectorTab(tab.id)}
              className={cn(
                'flex cursor-pointer items-center justify-center gap-1.5 border-b-2 py-2.5 text-xs font-semibold transition-colors',
                inspectorTab === tab.id
                  ? 'border-[#0B4F9E] bg-white text-[#0B4F9E]'
                  : 'border-transparent text-[#475569] hover:text-[#0F172A]'
              )}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>

        <div className="max-h-[460px] flex-1 space-y-4 overflow-y-auto p-3.5 text-xs">
          {inspectorTab === 'element' ? (
            <>
              <div className="rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2">
                <div className="text-[10px] font-semibold uppercase text-[#64748B]">
                  Elemen Terpilih
                </div>
                <div className="mt-0.5 text-sm font-bold text-[#0F172A]">
                  {selectedElement.label}
                </div>
              </div>

              {/* Quick align */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-[#334155]">Perataan Cepat</label>
                <div className="grid grid-cols-3 gap-1">
                  <button
                    type="button"
                    onClick={() => handleQuickAlign('left')}
                    className="cursor-pointer rounded border border-[#CBD5E1] bg-white py-1 text-[10px] font-semibold hover:bg-[#EFF6FF]"
                  >
                    Kiri
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickAlign('centerX')}
                    className="cursor-pointer rounded border border-[#CBD5E1] bg-white py-1 text-[10px] font-semibold hover:bg-[#EFF6FF]"
                  >
                    Tengah H
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickAlign('right')}
                    className="cursor-pointer rounded border border-[#CBD5E1] bg-white py-1 text-[10px] font-semibold hover:bg-[#EFF6FF]"
                  >
                    Kanan
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickAlign('top')}
                    className="cursor-pointer rounded border border-[#CBD5E1] bg-white py-1 text-[10px] font-semibold hover:bg-[#EFF6FF]"
                  >
                    Atas
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickAlign('centerY')}
                    className="cursor-pointer rounded border border-[#CBD5E1] bg-white py-1 text-[10px] font-semibold hover:bg-[#EFF6FF]"
                  >
                    Tengah V
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickAlign('bottom')}
                    className="cursor-pointer rounded border border-[#CBD5E1] bg-white py-1 text-[10px] font-semibold hover:bg-[#EFF6FF]"
                  >
                    Bawah
                  </button>
                </div>
              </div>

              {/* Layer order */}
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => handleLayerShift('front')}
                  className="inline-flex cursor-pointer items-center justify-center gap-1 rounded border border-[#CBD5E1] bg-white py-1.5 text-[11px] font-semibold text-[#334155] hover:bg-[#F1F5F9]"
                >
                  <ArrowUpToLine className="h-3.5 w-3.5" /> Depan
                </button>
                <button
                  type="button"
                  onClick={() => handleLayerShift('back')}
                  className="inline-flex cursor-pointer items-center justify-center gap-1 rounded border border-[#CBD5E1] bg-white py-1.5 text-[11px] font-semibold text-[#334155] hover:bg-[#F1F5F9]"
                >
                  <ArrowDownToLine className="h-3.5 w-3.5" /> Belakang
                </button>
              </div>

              {/* Numeric coordinates */}
              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1">
                  <span className="text-[10px] font-semibold text-[#475569]">Posisi X (%)</span>
                  <input
                    type="number"
                    min={0}
                    max={98}
                    step={1}
                    value={selectedElement.x}
                    onChange={(e) =>
                      updateElement(selectedId, {
                        x: clamp(Number(e.target.value) || 0, 0, 100 - selectedElement.w),
                      })
                    }
                    className={cn(INPUT_CLASS_NAME, 'h-8 w-full px-2 font-mono text-xs')}
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[10px] font-semibold text-[#475569]">Posisi Y (%)</span>
                  <input
                    type="number"
                    min={0}
                    max={98}
                    step={1}
                    value={selectedElement.y}
                    onChange={(e) =>
                      updateElement(selectedId, {
                        y: clamp(Number(e.target.value) || 0, 0, 100 - selectedElement.h),
                      })
                    }
                    className={cn(INPUT_CLASS_NAME, 'h-8 w-full px-2 font-mono text-xs')}
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[10px] font-semibold text-[#475569]">Lebar (%)</span>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    step={1}
                    value={selectedElement.w}
                    onChange={(e) =>
                      updateElement(selectedId, {
                        w: clamp(Number(e.target.value) || 1, 1, 100 - selectedElement.x),
                      })
                    }
                    className={cn(INPUT_CLASS_NAME, 'h-8 w-full px-2 font-mono text-xs')}
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[10px] font-semibold text-[#475569]">Tinggi (%)</span>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    step={1}
                    value={selectedElement.h}
                    onChange={(e) =>
                      updateElement(selectedId, {
                        h: clamp(Number(e.target.value) || 1, 1, 100 - selectedElement.y),
                      })
                    }
                    className={cn(INPUT_CLASS_NAME, 'h-8 w-full px-2 font-mono text-xs')}
                  />
                </label>
              </div>

              {/* Typography / Barcode Font Size */}
              {isTextElement || selectedId === 'barcode' ? (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-[#334155]">
                      {selectedId === 'barcode' ? 'Ukuran Teks Kode' : 'Ukuran Font (pt)'}
                    </span>
                    <span className="font-mono text-[11px] font-bold text-[#0B4F9E]">
                      {selectedElement.fontSize} pt
                    </span>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={22}
                    step={0.5}
                    value={selectedElement.fontSize}
                    onChange={(e) =>
                      updateElement(selectedId, { fontSize: Number(e.target.value) })
                    }
                    className="w-full accent-[#0B4F9E]"
                  />
                </div>
              ) : null}

              {isTextElement ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5">
                    {(
                      [
                        { id: 'left', icon: <AlignLeft className="h-3.5 w-3.5" /> },
                        { id: 'center', icon: <AlignCenter className="h-3.5 w-3.5" /> },
                        { id: 'right', icon: <AlignRight className="h-3.5 w-3.5" /> },
                      ] as Array<{ id: TextAlign; icon: ReactElement }>
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateElement(selectedId, { align: opt.id })}
                        className={cn(
                          'flex flex-1 cursor-pointer items-center justify-center rounded border py-1.5',
                          selectedElement.align === opt.id
                            ? 'border-[#0B4F9E] bg-[#EFF6FF] text-[#0B4F9E]'
                            : 'border-[#CBD5E1] bg-white text-[#475569]'
                        )}
                      >
                        {opt.icon}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        updateElement(selectedId, {
                          fontWeight: selectedElement.fontWeight === 'bold' ? 'normal' : 'bold',
                        })
                      }
                      className={cn(
                        'cursor-pointer rounded border px-3 py-1.5 text-xs font-bold',
                        selectedElement.fontWeight === 'bold'
                          ? 'border-[#0B4F9E] bg-[#EFF6FF] text-[#0B4F9E]'
                          : 'border-[#CBD5E1] bg-white text-[#475569]'
                      )}
                    >
                      B
                    </button>
                  </div>
                </div>
              ) : null}

              {selectedId === 'institution' ? (
                <label className="block space-y-1">
                  <span className="text-[11px] font-semibold text-[#334155]">Teks Instansi</span>
                  <input
                    type="text"
                    value={design.theme.institutionName}
                    onChange={(e) => updateTheme({ institutionName: e.target.value })}
                    className={cn(INPUT_CLASS_NAME, 'h-8 w-full text-xs')}
                  />
                </label>
              ) : null}

              {selectedId === 'barcode' ? (
                <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-2">
                  <input
                    type="checkbox"
                    checked={design.theme.showBarcodeText}
                    onChange={(e) => updateTheme({ showBarcodeText: e.target.checked })}
                    className="h-3.5 w-3.5 accent-[#0B4F9E]"
                  />
                  <span className="text-xs font-medium text-[#1E293B]">
                    Tampilkan angka kode di bawah barcode
                  </span>
                </label>
              ) : null}

              {/* Element custom color override */}
              <div className="space-y-1.5 border-t border-[#E2E8F0] pt-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[#334155]">
                    Warna Khusus Elemen
                  </span>
                  {selectedElement.color ? (
                    <button
                      type="button"
                      onClick={() => updateElement(selectedId, { color: '' })}
                      className="cursor-pointer text-[10px] font-semibold text-[#0B4F9E] hover:underline"
                    >
                      Ikut Tema
                    </button>
                  ) : null}
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={selectedElement.color || design.theme.accentColor}
                    onChange={(e) => updateElement(selectedId, { color: e.target.value })}
                    className="h-8 w-10 cursor-pointer rounded border border-[#CBD5E1] bg-white p-0.5"
                  />
                  <span className="font-mono text-[11px] text-[#475569]">
                    {selectedElement.color ? selectedElement.color.toUpperCase() : 'Default Tema'}
                  </span>
                </div>
              </div>
            </>
          ) : null}

          {inspectorTab === 'color' ? (
            <>
              <div className="space-y-2">
                <span className="text-[11px] font-semibold text-[#334155]">Palet Warna Cepat</span>
                <div className="grid grid-cols-1 gap-1.5">
                  {THEME_SWATCHES.map((swatch) => (
                    <button
                      key={swatch.id}
                      type="button"
                      onClick={() =>
                        updateTheme({
                          backgroundColor: swatch.backgroundColor,
                          borderColor: swatch.borderColor,
                          headerTextColor: swatch.headerTextColor,
                          textColor: swatch.textColor,
                          barcodeColor: swatch.barcodeColor,
                          qrColor: swatch.qrColor,
                          accentColor: swatch.accentColor,
                          useDdcColorCode: false,
                        })
                      }
                      className="flex cursor-pointer items-center justify-between rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-2 transition-colors hover:bg-[#F8FAFC]"
                    >
                      <span className="text-xs font-medium text-[#0F172A]">{swatch.label}</span>
                      <div className="flex items-center gap-1">
                        {[swatch.accentColor, swatch.backgroundColor, swatch.barcodeColor].map(
                          (hex, idx) => (
                            <span
                              key={`${swatch.id}-${idx}`}
                              className="h-4 w-4 rounded-full border border-[#CBD5E1]"
                              style={{ backgroundColor: hex }}
                            />
                          )
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* DDC auto-color toggle */}
              <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] p-2.5">
                <input
                  type="checkbox"
                  checked={design.theme.useDdcColorCode}
                  onChange={(e) => updateTheme({ useDdcColorCode: e.target.checked })}
                  className="mt-0.5 h-3.5 w-3.5 accent-[#0B4F9E]"
                />
                <div>
                  <div className="text-xs font-semibold text-[#0B4F9E]">
                    Kode Warna DDC Otomatis (000–900)
                  </div>
                  <div className="text-[10px] text-[#334155]">
                    Aktif saat ini: {getDdcColorLabel(previewItem.ddcCode)}
                  </div>
                </div>
              </label>

              {design.theme.useDdcColorCode ? (
                <div className="grid grid-cols-2 gap-1">
                  {Object.entries(DDC_COLOR_MAP).map(([digit, info]) => (
                    <div key={digit} className="flex items-center gap-1.5 text-[10px] text-[#475569]">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: info.color }}
                      />
                      <span className="truncate">{info.label}</span>
                    </div>
                  ))}
                </div>
              ) : null}

              {/* Individual theme color pickers */}
              <div className="space-y-2 border-t border-[#E2E8F0] pt-3">
                {(
                  [
                    { key: 'backgroundColor', label: 'Latar Stiker' },
                    { key: 'accentColor', label: 'Pita / Header Aksen' },
                    { key: 'headerTextColor', label: 'Teks Instansi' },
                    { key: 'textColor', label: 'Teks Utama & No. Panggil' },
                    { key: 'barcodeColor', label: 'Warna Garis Barcode' },
                    { key: 'qrColor', label: 'Warna QR Code' },
                    { key: 'borderColor', label: 'Garis Bingkai / Pemisah' },
                  ] as const
                ).map((item) => (
                  <div key={item.key} className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-[#334155]">{item.label}</span>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[10px] text-[#64748B]">
                        {design.theme[item.key].toUpperCase()}
                      </span>
                      <input
                        type="color"
                        value={design.theme[item.key]}
                        onChange={(e) => updateTheme({ [item.key]: e.target.value })}
                        className="h-6 w-8 cursor-pointer rounded border border-[#CBD5E1] bg-white p-0.5"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-2 border-t border-[#E2E8F0] pt-3">
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={design.theme.showBorder}
                    onChange={(e) => updateTheme({ showBorder: e.target.checked })}
                    className="h-3.5 w-3.5 accent-[#0B4F9E]"
                  />
                  <span className="text-xs font-medium text-[#1E293B]">Tampilkan Bingkai Luar</span>
                </label>

                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-[#334155]">Kelengkungan Sudut</span>
                    <span className="font-mono text-[11px] font-bold text-[#0B4F9E]">
                      {design.theme.borderRadiusMm} mm
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={6}
                    step={0.5}
                    value={design.theme.borderRadiusMm}
                    onChange={(e) => updateTheme({ borderRadiusMm: Number(e.target.value) })}
                    className="w-full accent-[#0B4F9E]"
                  />
                </div>
              </div>
            </>
          ) : null}

          {inspectorTab === 'size' ? (
            <>
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-[#334155]">
                  Preset Kertas / Stiker A4
                </label>
                <select
                  value={design.presetId}
                  onChange={(e) => onSelectPreset(e.target.value as StickerPresetId)}
                  className={cn(INPUT_CLASS_NAME, 'h-9 w-full text-xs')}
                >
                  {STICKER_PRESETS.map((preset) => (
                    <option key={preset.id} value={preset.id}>
                      {preset.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1">
                  <span className="text-[10px] font-semibold text-[#475569]">Lebar (mm)</span>
                  <input
                    type="number"
                    min={25}
                    max={180}
                    value={design.widthMm}
                    onChange={(e) =>
                      onDesignChange({
                        ...design,
                        presetId: 'custom',
                        widthMm: clamp(Number(e.target.value) || 25, 25, 180),
                      })
                    }
                    className={cn(INPUT_CLASS_NAME, 'h-8 w-full font-mono text-xs')}
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[10px] font-semibold text-[#475569]">Tinggi (mm)</span>
                  <input
                    type="number"
                    min={18}
                    max={140}
                    value={design.heightMm}
                    onChange={(e) =>
                      onDesignChange({
                        ...design,
                        presetId: 'custom',
                        heightMm: clamp(Number(e.target.value) || 18, 18, 140),
                      })
                    }
                    className={cn(INPUT_CLASS_NAME, 'h-8 w-full font-mono text-xs')}
                  />
                </label>
              </div>

              <div className="space-y-1.5 border-t border-[#E2E8F0] pt-3">
                <span className="text-[11px] font-semibold text-[#334155]">Ukuran Barcode</span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'small', label: 'Kecil' },
                      { id: 'medium', label: 'Sedang' },
                      { id: 'large', label: 'Besar' },
                    ] as Array<{ id: BarcodeSizePreset; label: string }>
                  ).map((sz) => (
                    <button
                      key={sz.id}
                      type="button"
                      onClick={() => onChangeBarcodeSize(sz.id)}
                      className={cn(
                        'cursor-pointer rounded-lg border py-2 text-xs font-semibold transition-colors',
                        design.barcodeSize === sz.id
                          ? 'border-[#0B4F9E] bg-[#0B4F9E] text-white'
                          : 'border-[#CBD5E1] bg-white text-[#334155] hover:bg-[#F1F5F9]'
                      )}
                    >
                      {sz.label}
                    </button>
                  ))}
                </div>
                <p className="text-[10px] text-[#64748B]">
                  Atau tarik sudut biru pada elemen Barcode di kanvas untuk ukuran bebas.
                </p>
              </div>

              <div className="space-y-1.5 border-t border-[#E2E8F0] pt-3">
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={design.theme.showInstitutionName}
                    onChange={(e) => updateTheme({ showInstitutionName: e.target.checked })}
                    className="h-3.5 w-3.5 accent-[#0B4F9E]"
                  />
                  <span className="text-xs font-medium text-[#1E293B]">
                    Tampilkan Nama Instansi
                  </span>
                </label>
                <label className="block space-y-1">
                  <span className="text-[10px] font-semibold text-[#475569]">Nama Instansi</span>
                  <input
                    type="text"
                    value={design.theme.institutionName}
                    onChange={(e) => updateTheme({ institutionName: e.target.value })}
                    className={cn(INPUT_CLASS_NAME, 'h-8 w-full text-xs')}
                  />
                </label>
              </div>
            </>
          ) : null}
        </div>
      </Card>
    </div>
  );
}
