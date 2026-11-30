import React, { useEffect, useRef, useState } from 'react';
import { resolveOrientedDimensions } from '../constants/editor';
import type { PageSetup } from '../types/document';

interface EditorRulerProps {
  pageSetup: PageSetup;
  paperWidthPx?: number;
  zoom: number;
  canEdit: boolean;
  onUpdateMargins: (left: number, right: number) => void;
  onCommitMargins?: (
    before: { left: number; right: number },
    after: { left: number; right: number }
  ) => void;
  onOpenPageSetup: () => void;
}

export const EditorRuler: React.FC<EditorRulerProps> = ({
  pageSetup,
  paperWidthPx,
  zoom,
  canEdit,
  onUpdateMargins,
  onCommitMargins,
  onOpenPageSetup,
}) => {
  const rulerRef = useRef<HTMLDivElement>(null);
  const [draggingSide, setDraggingSide] = useState<'left' | 'right' | null>(null);
  const [measuredWidthPx, setMeasuredWidthPx] = useState<number>(800);

  useEffect(() => {
    const el = rulerRef.current;
    if (!el) return;
    const update = () => {
      const w = el.getBoundingClientRect().width;
      if (w > 120) setMeasuredWidthPx(w);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [pageSetup.pageless]);

  if (pageSetup.pageless) return null;

  const { widthIn } = resolveOrientedDimensions(pageSetup);
  const pxPerInch = measuredWidthPx / Math.max(1, widthIn);

  const leftMarginPx = pageSetup.margins.left * pxPerInch;
  const rightMarginPx = pageSetup.margins.right * pxPerInch;

  const startDrag = (side: 'left' | 'right', e: React.MouseEvent) => {
    if (!canEdit) return;
    e.preventDefault();
    const startX = e.clientX;
    const initialLeft = pageSetup.margins.left;
    const initialRight = pageSetup.margins.right;
    let latestLeft = initialLeft;
    let latestRight = initialRight;
    setDraggingSide(side);

    const onMove = (ev: MouseEvent) => {
      const deltaIn = (ev.clientX - startX) / pxPerInch;
      if (side === 'left') {
        const nextLeft = Math.round(Math.max(0, initialLeft + deltaIn) * 20) / 20;
        if (nextLeft + initialRight < widthIn - 0.5 && nextLeft !== latestLeft) {
          latestLeft = nextLeft;
          onUpdateMargins(nextLeft, initialRight);
        }
      } else {
        const nextRight = Math.round(Math.max(0, initialRight - deltaIn) * 20) / 20;
        if (initialLeft + nextRight < widthIn - 0.5 && nextRight !== latestRight) {
          latestRight = nextRight;
          onUpdateMargins(initialLeft, nextRight);
        }
      }
    };

    const onUp = () => {
      setDraggingSide(null);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      if (latestLeft !== initialLeft || latestRight !== initialRight) {
        onCommitMargins?.(
          { left: initialLeft, right: initialRight },
          { left: latestLeft, right: latestRight }
        );
      }
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const totalEighths = Math.floor(widthIn * 8);

  return (
    <div
      className="no-print border-b border-[var(--ide-border)] bg-[var(--ide-bg-sidebar)] px-3 py-1 select-none"
      onDoubleClick={onOpenPageSetup}
      title="Drag margin handles to resize margins · Double-click for Page Setup"
    >
      <div
        ref={rulerRef}
        style={{ width: paperWidthPx ? `${paperWidthPx}px` : zoom > 100 ? `${zoom}%` : '100%' }}
        className="relative mx-auto h-[22px] rounded-[2px] border border-[var(--ide-border)] bg-[var(--ide-bg-input)] text-[9px] text-[var(--ide-text-muted)]"
      >
        {/* Shaded Margin Zones */}
        <div
          style={{ width: `${leftMarginPx}px` }}
          className="pointer-events-none absolute inset-y-0 left-0 bg-[var(--ide-bg-hover)]"
        />
        <div
          style={{ width: `${rightMarginPx}px` }}
          className="pointer-events-none absolute inset-y-0 right-0 bg-[var(--ide-bg-hover)]"
        />

        {/* Tick marks */}
        {Array.from({ length: totalEighths + 1 }, (_, i) => {
          const x = (i / 8) * pxPerInch;
          const isInch = i % 8 === 0;
          const isHalf = i % 4 === 0 && !isInch;
          const isQuarter = i % 2 === 0 && !isInch && !isHalf;
          const inchNum = i / 8;

          return (
            <div key={i} style={{ left: `${x}px` }} className="pointer-events-none absolute inset-y-0">
              {isInch && inchNum > 0 && inchNum < widthIn - 0.25 && (
                <span className="absolute top-0.5 -translate-x-1/2 font-mono leading-none font-medium">
                  {inchNum}
                </span>
              )}
              <div
                className={`absolute bottom-0 w-px bg-[var(--ide-border-strong)] ${
                  isInch ? 'h-2.5' : isHalf ? 'h-2' : isQuarter ? 'h-1.5' : 'h-1'
                }`}
              />
            </div>
          );
        })}

        {/* Left Margin Handle & Vertical Guide Line */}
        <div
          data-ruler-handle="left"
          onMouseDown={(e) => startDrag('left', e)}
          style={{ left: `${leftMarginPx}px` }}
          title={`Left margin: ${pageSetup.margins.left.toFixed(2)} in`}
          className={`absolute top-0 bottom-0 z-10 w-2.5 -translate-x-1/2 ${
            canEdit ? 'cursor-ew-resize' : 'cursor-default'
          }`}
        >
          <div
            className={`mx-auto mt-0.5 h-3.5 w-1.5 rounded-[1px] transition ${
              draggingSide === 'left' ? 'scale-110 bg-[var(--ide-accent)]' : 'bg-[var(--ide-accent)]/85'
            }`}
          />
          {draggingSide === 'left' && (
            <div className="pointer-events-none absolute top-full left-1/2 h-[75vh] w-px -translate-x-1/2 border-l border-dashed border-[var(--ide-accent)]" />
          )}
        </div>

        {/* Right Margin Handle & Vertical Guide Line */}
        <div
          data-ruler-handle="right"
          onMouseDown={(e) => startDrag('right', e)}
          style={{ right: `${rightMarginPx}px` }}
          title={`Right margin: ${pageSetup.margins.right.toFixed(2)} in`}
          className={`absolute top-0 bottom-0 z-10 w-2.5 translate-x-1/2 ${
            canEdit ? 'cursor-ew-resize' : 'cursor-default'
          }`}
        >
          <div
            className={`mx-auto mt-0.5 h-3.5 w-1.5 rounded-[1px] transition ${
              draggingSide === 'right' ? 'scale-110 bg-[var(--ide-accent)]' : 'bg-[var(--ide-accent)]/85'
            }`}
          />
          {draggingSide === 'right' && (
            <div className="pointer-events-none absolute top-full left-1/2 h-[75vh] w-px -translate-x-1/2 border-l border-dashed border-[var(--ide-accent)]" />
          )}
        </div>
      </div>
    </div>
  );
};
