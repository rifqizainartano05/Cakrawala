import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import type { SpreadsheetCellStyle, SpreadsheetData } from '../types/document';
import {
  cellKey,
  colIndexToLetters,
  DEFAULT_COL_WIDTH,
  DEFAULT_ROW_HEIGHT,
  evaluateCellDisplay,
  formatA1Ref,
} from '../utils/spreadsheetEngine';

export interface SheetSelection {
  anchorRow: number;
  anchorCol: number;
  focusRow: number;
  focusCol: number;
}

interface SpreadsheetCanvasProps {
  data: SpreadsheetData;
  canEdit: boolean;
  darkPaper: boolean;
  zoom: number;
  selection: SheetSelection;
  onChangeSelection: (sel: SheetSelection) => void;
  onChangeData: (updater: (prev: SpreadsheetData) => SpreadsheetData) => void;
}

const ROW_HEADER_WIDTH = 48;
const COL_HEADER_HEIGHT = 26;

export const SpreadsheetCanvas: React.FC<SpreadsheetCanvasProps> = ({
  data,
  canEdit,
  darkPaper,
  zoom,
  selection,
  onChangeSelection,
  onChangeData,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(640);
  const [editingCell, setEditingCell] = useState<{ row: number; col: number; text: string } | null>(null);
  const [formulaDraft, setFormulaDraft] = useState('');
  const [addRowAmount, setAddRowAmount] = useState(100);
  const cellInputRef = useRef<HTMLInputElement>(null);

  const draggingSelectionRef = useRef(false);
  const autofillOriginRef = useRef<{
    minR: number;
    maxR: number;
    minC: number;
    maxC: number;
  } | null>(null);
  const [autofillTarget, setAutofillTarget] = useState<{
    minR: number;
    maxR: number;
    minC: number;
    maxC: number;
  } | null>(null);

  const scale = zoom / 100;
  const getColWidth = useCallback(
    (col: number) => Math.max(44, Math.round((data.colWidths[col] ?? DEFAULT_COL_WIDTH) * scale)),
    [data.colWidths, scale]
  );
  const rowHeight = Math.round(DEFAULT_ROW_HEIGHT * scale);

  const minSelR = Math.min(selection.anchorRow, selection.focusRow);
  const maxSelR = Math.max(selection.anchorRow, selection.focusRow);
  const minSelC = Math.min(selection.anchorCol, selection.focusCol);
  const maxSelC = Math.max(selection.anchorCol, selection.focusCol);

  // Keep formula bar synced when active cell changes
  useEffect(() => {
    const active = data.cells[cellKey(selection.anchorRow, selection.anchorCol)];
    setFormulaDraft(active?.raw ?? '');
  }, [data.cells, selection.anchorRow, selection.anchorCol]);

  useEffect(() => {
    if (editingCell) {
      requestAnimationFrame(() => {
        cellInputRef.current?.focus();
      });
    }
  }, [editingCell?.row, editingCell?.col]);

  // Observe scroll container size for virtualized row windowing
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const syncSize = () => setViewportHeight(el.clientHeight || 640);
    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const totalWidth = useMemo(() => {
    let sum = ROW_HEADER_WIDTH;
    for (let c = 0; c < data.colCount; c++) sum += getColWidth(c);
    return sum;
  }, [data.colCount, getColWidth]);

  // Virtual row windowing (keeps 1000+ rows rendering cleanly at 60fps)
  const overscan = 10;
  const visibleStartRow = Math.max(0, Math.floor(scrollTop / rowHeight) - overscan);
  const visibleCount = Math.ceil(viewportHeight / rowHeight) + overscan * 2;
  const visibleEndRow = Math.min(data.rowCount - 1, visibleStartRow + visibleCount);

  const commitCellValue = useCallback(
    (row: number, col: number, rawValue: string) => {
      onChangeData((prev) => {
        const nextCells = { ...prev.cells };
        const key = cellKey(row, col);
        const existing = nextCells[key];
        if (!rawValue && !existing?.style) {
          delete nextCells[key];
        } else {
          nextCells[key] = { raw: rawValue, ...(existing?.style ? { style: existing.style } : {}) };
        }
        return { ...prev, cells: nextCells };
      });
    },
    [onChangeData]
  );

  const commitEditingIfOpen = useCallback(() => {
    if (!editingCell) return;
    commitCellValue(editingCell.row, editingCell.col, editingCell.text);
    setEditingCell(null);
  }, [commitCellValue, editingCell]);

  // Global mouseup stops drag-selection or executes autofill handle drag
  useEffect(() => {
    const onMouseUp = () => {
      draggingSelectionRef.current = false;
      if (autofillOriginRef.current && autofillTarget) {
        const orig = autofillOriginRef.current;
        const tgt = autofillTarget;
        onChangeData((prev) => {
          const nextCells = { ...prev.cells };
          for (let r = tgt.minR; r <= tgt.maxR; r++) {
            for (let c = tgt.minC; c <= tgt.maxC; c++) {
              if (r >= orig.minR && r <= orig.maxR && c >= orig.minC && c <= orig.maxC) continue;
              const srcR = orig.minR + ((r - orig.minR) % (orig.maxR - orig.minR + 1));
              const srcC = orig.minC + ((c - orig.minC) % (orig.maxC - orig.minC + 1));
              const srcCell = prev.cells[cellKey(srcR, srcC)];
              if (!srcCell) continue;
              // Auto-increment simple trailing numeric values across vertical/horizontal fill
              const numVal = Number(srcCell.raw);
              let filledRaw = srcCell.raw;
              if (srcCell.raw.trim() !== '' && Number.isFinite(numVal) && orig.maxR === orig.minR && orig.maxC === orig.minC) {
                const step = (r - orig.minR) + (c - orig.minC);
                filledRaw = String(numVal + step);
              }
              nextCells[cellKey(r, c)] = {
                raw: filledRaw,
                ...(srcCell.style ? { style: { ...srcCell.style } } : {}),
              };
            }
          }
          return { ...prev, cells: nextCells };
        });
        onChangeSelection({
          anchorRow: orig.minR,
          anchorCol: orig.minC,
          focusRow: tgt.maxR,
          focusCol: tgt.maxC,
        });
      }
      autofillOriginRef.current = null;
      setAutofillTarget(null);
    };
    window.addEventListener('mouseup', onMouseUp);
    return () => window.removeEventListener('mouseup', onMouseUp);
  }, [autofillTarget, onChangeData, onChangeSelection]);

  // Column divider horizontal drag resizing
  const startColResize = (colIdx: number, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const startBaseW = data.colWidths[colIdx] ?? DEFAULT_COL_WIDTH;
    const onMove = (mv: MouseEvent) => {
      const deltaUnscaled = Math.round((mv.clientX - startX) / scale);
      const nextW = Math.max(44, Math.min(600, startBaseW + deltaUnscaled));
      onChangeData((prev) => ({
        ...prev,
        colWidths: { ...prev.colWidths, [colIdx]: nextW },
      }));
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  // Keyboard navigation on spreadsheet canvas
  const handleGridKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (editingCell) {
      if (e.key === 'Enter') {
        e.preventDefault();
        const nextRow = Math.min(data.rowCount - 1, editingCell.row + (e.shiftKey ? -1 : 1));
        commitCellValue(editingCell.row, editingCell.col, editingCell.text);
        setEditingCell(null);
        onChangeSelection({
          anchorRow: Math.max(0, nextRow),
          anchorCol: editingCell.col,
          focusRow: Math.max(0, nextRow),
          focusCol: editingCell.col,
        });
      } else if (e.key === 'Tab') {
        e.preventDefault();
        const nextCol = Math.min(data.colCount - 1, editingCell.col + (e.shiftKey ? -1 : 1));
        commitCellValue(editingCell.row, editingCell.col, editingCell.text);
        setEditingCell(null);
        onChangeSelection({
          anchorRow: editingCell.row,
          anchorCol: Math.max(0, nextCol),
          focusRow: editingCell.row,
          focusCol: Math.max(0, nextCol),
        });
      } else if (e.key === 'Escape') {
        e.preventDefault();
        setEditingCell(null);
      }
      return;
    }

    // Ignore shortcuts with Ctrl/Meta so global IDE shortcuts work cleanly
    if (e.ctrlKey || e.metaKey) return;

    const moveSelection = (dR: number, dC: number) => {
      const nextR = Math.max(0, Math.min(data.rowCount - 1, selection.anchorRow + dR));
      const nextC = Math.max(0, Math.min(data.colCount - 1, selection.anchorCol + dC));
      onChangeSelection({
        anchorRow: nextR,
        anchorCol: nextC,
        focusRow: nextR,
        focusCol: nextC,
      });
    };

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      moveSelection(1, 0);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      moveSelection(-1, 0);
    } else if (e.key === 'ArrowRight' || e.key === 'Tab') {
      e.preventDefault();
      moveSelection(0, 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      moveSelection(0, -1);
    } else if ((e.key === 'Enter' || e.key === 'F2') && canEdit) {
      e.preventDefault();
      const existing = data.cells[cellKey(selection.anchorRow, selection.anchorCol)];
      setEditingCell({
        row: selection.anchorRow,
        col: selection.anchorCol,
        text: existing?.raw ?? '',
      });
    } else if ((e.key === 'Delete' || e.key === 'Backspace') && canEdit) {
      e.preventDefault();
      onChangeData((prev) => {
        const nextCells = { ...prev.cells };
        for (let r = minSelR; r <= maxSelR; r++) {
          for (let c = minSelC; c <= maxSelC; c++) {
            const k = cellKey(r, c);
            if (nextCells[k]?.style) {
              nextCells[k] = { raw: '', style: nextCells[k].style };
            } else {
              delete nextCells[k];
            }
          }
        }
        return { ...prev, cells: nextCells };
      });
    } else if (
      canEdit &&
      e.key.length === 1 &&
      !e.altKey
    ) {
      e.preventDefault();
      setEditingCell({
        row: selection.anchorRow,
        col: selection.anchorCol,
        text: e.key,
      });
    }
  };

  const bgMain = darkPaper ? '#15171d' : '#ffffff';
  const bgHeader = darkPaper ? '#1e222b' : '#f8f9fa';
  const bgHeaderActive = darkPaper ? '#1e3a8a' : '#d3e3fd';
  const borderLine = darkPaper ? '#334155' : '#e2e8f0';
  const borderHeader = darkPaper ? '#3b4252' : '#cbd5e1';
  const textPrimary = darkPaper ? '#e5e7eb' : '#1f2937';
  const textHeader = darkPaper ? '#cbd5e1' : '#374151';

  const renderedRows: number[] = [];
  for (let r = visibleStartRow; r <= visibleEndRow; r++) renderedRows.push(r);

  const cellTextStyle = (st?: SpreadsheetCellStyle): React.CSSProperties => {
    const deco: string[] = [];
    if (st?.underline) deco.push('underline');
    if (st?.strike) deco.push('line-through');
    return {
      fontWeight: st?.bold ? 700 : 400,
      fontStyle: st?.italic ? 'italic' : 'normal',
      textDecoration: deco.length > 0 ? deco.join(' ') : 'none',
      textAlign: st?.align || 'left',
      fontFamily: st?.fontFamily || undefined,
      fontSize: st?.fontSize ? `${Math.round(st.fontSize * scale * 10) / 10}px` : undefined,
      backgroundColor: st?.bg || undefined,
      color: st?.color || textPrimary,
    };
  };

  const activeAddress = formatA1Ref(selection.anchorRow, selection.anchorCol);
  const rangeLabel =
    minSelR !== maxSelR || minSelC !== maxSelC
      ? `${formatA1Ref(minSelR, minSelC)}:${formatA1Ref(maxSelR, maxSelC)}`
      : activeAddress;

  return (
    <div
      tabIndex={0}
      onKeyDown={handleGridKeyDown}
      data-testid="spreadsheet-canvas"
      style={{ backgroundColor: bgMain, color: textPrimary }}
      className="flex min-h-0 flex-1 flex-col outline-none select-none"
    >
      {/* Google Sheets / Excel Formula Bar */}
      <div
        style={{ borderColor: borderHeader, backgroundColor: bgHeader, color: textHeader }}
        className="no-print flex h-7 shrink-0 items-center gap-2 border-b px-2 text-xs"
      >
        <div
          data-testid="sheet-name-box"
          style={{ borderColor: borderHeader, backgroundColor: bgMain, color: textPrimary }}
          className="flex h-5 w-20 shrink-0 items-center justify-center rounded border px-1.5 font-mono text-[11px] font-semibold"
          title="Sel aktif"
        >
          {rangeLabel}
        </div>
        <span className="font-serif italic font-semibold opacity-70">fx</span>
        <input
          type="text"
          readOnly={!canEdit}
          value={editingCell ? editingCell.text : formulaDraft}
          aria-label="Formula bar"
          data-testid="sheet-formula-input"
          placeholder="Masukkan nilai atau rumus (mis. =SUM(A1:A10))…"
          onChange={(e) => {
            const val = e.target.value;
            setFormulaDraft(val);
            if (editingCell) {
              setEditingCell({ ...editingCell, text: val });
            } else {
              commitCellValue(selection.anchorRow, selection.anchorCol, val);
            }
          }}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === 'Enter') {
              commitCellValue(selection.anchorRow, selection.anchorCol, formulaDraft);
              onChangeSelection({
                anchorRow: Math.min(data.rowCount - 1, selection.anchorRow + 1),
                anchorCol: selection.anchorCol,
                focusRow: Math.min(data.rowCount - 1, selection.anchorRow + 1),
                focusCol: selection.anchorCol,
              });
            }
          }}
          style={{ backgroundColor: bgMain, borderColor: borderLine, color: textPrimary }}
          className="h-5 flex-1 rounded border px-2 font-mono text-[11.5px] outline-none focus:border-[#1a73e8]"
        />
        <span className="hidden text-[10.5px] opacity-65 sm:inline">
          {colIndexToLetters(0)}–{colIndexToLetters(data.colCount - 1)} · {data.rowCount} baris
        </span>
      </div>

      {/* Scrollable Virtualized Sheet Grid */}
      <div
        ref={scrollRef}
        onScroll={(e) => setScrollTop((e.currentTarget as HTMLDivElement).scrollTop)}
        className="relative z-10 flex-1 overflow-auto"
      >
        <div style={{ width: `${totalWidth}px`, minHeight: `${COL_HEADER_HEIGHT + data.rowCount * rowHeight + 44}px` }}>
          {/* Sticky Top Column Header Row (A .. Z ..) */}
          <div
            style={{
              height: `${COL_HEADER_HEIGHT}px`,
              backgroundColor: bgHeader,
              borderColor: borderHeader,
            }}
            className="sticky top-0 z-20 flex border-b"
          >
            {/* Top-left Select-All Corner */}
            <button
              type="button"
              onClick={() =>
                onChangeSelection({
                  anchorRow: 0,
                  anchorCol: 0,
                  focusRow: data.rowCount - 1,
                  focusCol: data.colCount - 1,
                })
              }
              title="Pilih semua sel"
              style={{
                width: `${ROW_HEADER_WIDTH}px`,
                backgroundColor: bgHeader,
                borderColor: borderHeader,
              }}
              className="sticky left-0 z-30 shrink-0 border-r"
            />
            {Array.from({ length: data.colCount }, (_, c) => {
              const w = getColWidth(c);
              const isColActive = c >= minSelC && c <= maxSelC;
              return (
                <div
                  key={c}
                  data-col-header={colIndexToLetters(c)}
                  onClick={() => {
                    commitEditingIfOpen();
                    onChangeSelection({
                      anchorRow: 0,
                      anchorCol: c,
                      focusRow: data.rowCount - 1,
                      focusCol: c,
                    });
                  }}
                  style={{
                    width: `${w}px`,
                    backgroundColor: isColActive ? bgHeaderActive : bgHeader,
                    borderColor: borderHeader,
                    color: isColActive && !darkPaper ? '#0b57d0' : textHeader,
                  }}
                  className="relative flex shrink-0 cursor-pointer items-center justify-center border-r text-[11px] font-semibold"
                >
                  <span>{colIndexToLetters(c)}</span>
                  {/* Draggable Column Resize Divider */}
                  <div
                    data-col-resize={c}
                    onMouseDown={(e) => startColResize(c, e)}
                    title={`Geser lebar kolom ${colIndexToLetters(c)}`}
                    className="absolute right-[-3px] top-0 z-20 h-full w-[7px] cursor-col-resize hover:bg-[#1a73e8]/50"
                  />
                </div>
              );
            })}
          </div>

          {/* Frozen Row 1 (if toggled via Sheet toolbar/menu) */}
          {data.frozenRows === 1 && visibleStartRow > 0 && (
            <div
              style={{ top: `${COL_HEADER_HEIGHT}px`, height: `${rowHeight}px`, backgroundColor: bgMain }}
              className="sticky z-10 flex border-b-2 border-[#94a3b8]"
            >
              <div
                style={{
                  width: `${ROW_HEADER_WIDTH}px`,
                  backgroundColor: bgHeader,
                  borderColor: borderHeader,
                  color: textHeader,
                }}
                className="sticky left-0 z-20 flex shrink-0 items-center justify-center border-r text-[11px] font-medium"
              >
                1
              </div>
              {Array.from({ length: data.colCount }, (_, c) => (
                <div
                  key={c}
                  style={{
                    width: `${getColWidth(c)}px`,
                    borderColor: borderLine,
                    ...cellTextStyle(data.cells[cellKey(0, c)]?.style),
                  }}
                  className="truncate border-r px-1.5 text-[11.5px] leading-[24px]"
                >
                  {evaluateCellDisplay(data, 0, c)}
                </div>
              ))}
            </div>
          )}

          {/* Top Virtual Spacer */}
          {visibleStartRow > 0 && (
            <div style={{ height: `${visibleStartRow * rowHeight}px` }} />
          )}

          {/* Rendered Visible Rows */}
          {renderedRows.map((r) => {
            const isRowActive = r >= minSelR && r <= maxSelR;
            return (
              <div key={r} style={{ height: `${rowHeight}px` }} className="flex">
                {/* Sticky Row Number Cell */}
                <div
                  data-row-header={r + 1}
                  onClick={() => {
                    commitEditingIfOpen();
                    onChangeSelection({
                      anchorRow: r,
                      anchorCol: 0,
                      focusRow: r,
                      focusCol: data.colCount - 1,
                    });
                  }}
                  style={{
                    width: `${ROW_HEADER_WIDTH}px`,
                    backgroundColor: isRowActive ? bgHeaderActive : bgHeader,
                    borderColor: borderHeader,
                    color: isRowActive && !darkPaper ? '#0b57d0' : textHeader,
                  }}
                  className="sticky left-0 z-10 flex shrink-0 cursor-pointer items-center justify-center border-b border-r text-[11px] font-medium"
                >
                  {r + 1}
                </div>

                {/* Cells in Row */}
                {Array.from({ length: data.colCount }, (_, c) => {
                  const w = getColWidth(c);
                  const cell = data.cells[cellKey(r, c)];
                  const isEditing = editingCell?.row === r && editingCell?.col === c;
                  const isActiveAnchor = selection.anchorRow === r && selection.anchorCol === c;
                  const isInSel = r >= minSelR && r <= maxSelR && c >= minSelC && c <= maxSelC;
                  const mergeOwner = (data.merges || []).find(
                    (m) => r >= m.r1 && r <= m.r2 && c >= m.c1 && c <= m.c2
                  );
                  const isMergeChild = Boolean(
                    mergeOwner && (r !== mergeOwner.r1 || c !== mergeOwner.c1)
                  );
                  const mergedWidth = mergeOwner && r === mergeOwner.r1 && c === mergeOwner.c1
                    ? Array.from(
                        { length: mergeOwner.c2 - mergeOwner.c1 + 1 },
                        (_, offset) => getColWidth(mergeOwner.c1 + offset)
                      ).reduce((a, b) => a + b, 0)
                    : w;
                  const isAutofillPreview =
                    autofillTarget &&
                    r >= autofillTarget.minR &&
                    r <= autofillTarget.maxR &&
                    c >= autofillTarget.minC &&
                    c <= autofillTarget.maxC &&
                    !isInSel;

                  // Fill handle attaches to bottom-right cell of active selection
                  const isFillHandleCorner = r === maxSelR && c === maxSelC;

                  const displayVal = isEditing || isMergeChild ? '' : evaluateCellDisplay(data, r, c);
                  const st = cellTextStyle(cell?.style);

                  let cellBg = st.backgroundColor;
                  if (isInSel && !isActiveAnchor && !cellBg) {
                    cellBg = darkPaper ? 'rgba(37, 99, 235, 0.16)' : '#e8f0fe';
                  }

                  const alignItemsCls =
                    cell?.style?.verticalAlign === 'top'
                      ? 'items-start pt-0.5'
                      : cell?.style?.verticalAlign === 'bottom'
                      ? 'items-end pb-0.5'
                      : 'items-center';

                  return (
                    <div
                      key={c}
                      data-cell={`${r}-${c}`}
                      data-cell-ref={formatA1Ref(r, c)}
                      onMouseDown={(e) => {
                        if ((e.target as HTMLElement).dataset.fillHandle) return;
                        commitEditingIfOpen();
                        if (e.shiftKey) {
                          onChangeSelection({
                            ...selection,
                            focusRow: r,
                            focusCol: c,
                          });
                        } else {
                          draggingSelectionRef.current = true;
                          onChangeSelection({
                            anchorRow: r,
                            anchorCol: c,
                            focusRow: r,
                            focusCol: c,
                          });
                        }
                      }}
                      onMouseEnter={() => {
                        if (draggingSelectionRef.current) {
                          onChangeSelection({
                            ...selection,
                            focusRow: r,
                            focusCol: c,
                          });
                        } else if (autofillOriginRef.current) {
                          const orig = autofillOriginRef.current;
                          setAutofillTarget({
                            minR: Math.min(orig.minR, r),
                            maxR: Math.max(orig.maxR, r),
                            minC: Math.min(orig.minC, c),
                            maxC: Math.max(orig.maxC, c),
                          });
                        }
                      }}
                      onDoubleClick={() => {
                        if (!canEdit) return;
                        setEditingCell({ row: r, col: c, text: cell?.raw ?? '' });
                      }}
                      style={(() => {
                        const b = cell?.style?.borders;
                        const bColor = b?.color || (darkPaper ? '#cbd5e1' : '#111827');
                        const bStyle = b?.style || 'solid';
                        const bW = `${b?.width ?? 1}px`;
                        const fallbackLine = `1px solid ${
                          cell?.style?.border ? (darkPaper ? '#94a3b8' : '#374151') : borderLine
                        }`;
                        const isSelTop = isInSel && r === minSelR;
                        const isSelBottom = isInSel && r === maxSelR;
                        const isSelLeft = isInSel && c === minSelC;
                        const isSelRight = isInSel && c === maxSelC;
                        const selShadows: string[] = [];
                        if (isSelTop) selShadows.push('inset 0 2px 0 0 #1a73e8');
                        if (isSelLeft) selShadows.push('inset 2px 0 0 0 #1a73e8');
                        if (isSelRight) selShadows.push('inset -1px 0 0 0 #1a73e8');
                        if (isSelBottom) selShadows.push('inset 0 -1px 0 0 #1a73e8');
                        return {
                          width: `${w}px`,
                          ...st,
                          backgroundColor: cellBg,
                          borderTop: b?.top ? `${bW} ${bStyle} ${bColor}` : undefined,
                          borderRight: isSelRight
                            ? '1px solid #1a73e8'
                            : b?.right
                            ? `${bW} ${bStyle} ${bColor}`
                            : fallbackLine,
                          borderBottom: isSelBottom
                            ? '1px solid #1a73e8'
                            : b?.bottom
                            ? `${bW} ${bStyle} ${bColor}`
                            : fallbackLine,
                          borderLeft: b?.left ? `${bW} ${bStyle} ${bColor}` : undefined,
                          boxShadow: selShadows.length > 0 ? selShadows.join(', ') : undefined,
                          outline: isAutofillPreview
                            ? '1px dashed #1a73e8'
                            : cell?.style?.border && !b && !isInSel
                            ? `1px solid ${darkPaper ? '#94a3b8' : '#374151'}`
                            : undefined,
                          outlineOffset: isAutofillPreview ? '-1px' : undefined,
                          zIndex:
                            isActiveAnchor || isFillHandleCorner || isInSel
                              ? 5
                              : mergeOwner && !isMergeChild
                              ? 4
                              : b
                              ? 2
                              : 1,
                        };
                      })()}
                      className={`relative flex shrink-0 ${alignItemsCls} px-1.5 text-[11.5px] leading-tight`}
                    >
                      {isEditing ? (
                        <input
                          ref={cellInputRef}
                          type="text"
                          value={editingCell.text}
                          onChange={(e) => setEditingCell({ ...editingCell, text: e.target.value })}
                          onBlur={commitEditingIfOpen}
                          style={{ color: textPrimary, backgroundColor: bgMain }}
                          className="h-full w-full border-0 px-0 text-[11.5px] outline-none"
                        />
                      ) : mergeOwner && !isMergeChild ? (
                        <div
                          style={{
                            width: `${mergedWidth - 8}px`,
                            backgroundColor: cellBg || bgMain,
                            transform: cell?.style?.rotation ? `rotate(${cell.style.rotation}deg)` : undefined,
                          }}
                          className={`pointer-events-none relative z-10 ${
                            cell?.style?.wrap === 'wrap'
                              ? 'whitespace-normal break-words'
                              : cell?.style?.wrap === 'overflow'
                              ? 'whitespace-nowrap'
                              : 'truncate'
                          }`}
                        >
                          {displayVal}
                        </div>
                      ) : (
                        <span
                          style={{
                            transform: cell?.style?.rotation ? `rotate(${cell.style.rotation}deg)` : undefined,
                          }}
                          className={`w-full ${
                            cell?.style?.wrap === 'wrap'
                              ? 'whitespace-normal break-words'
                              : cell?.style?.wrap === 'overflow'
                              ? 'whitespace-nowrap overflow-visible'
                              : 'truncate'
                          }`}
                        >
                          {displayVal}
                        </span>
                      )}

                      {/* Cell Divider Quick-Drag Resize on Row 0 too */}
                      {r === 0 && (
                        <div
                          onMouseDown={(e) => startColResize(c, e)}
                          className="absolute right-[-3px] top-0 z-10 h-full w-[5px] cursor-col-resize"
                        />
                      )}

                      {/* Signature Google Sheets Blue Autofill Corner Dot */}
                      {isFillHandleCorner && canEdit && !isEditing && (
                        <div
                          data-fill-handle="true"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            const bounds = { minR: minSelR, maxR: maxSelR, minC: minSelC, maxC: maxSelC };
                            autofillOriginRef.current = bounds;
                            setAutofillTarget(bounds);
                          }}
                          title="Seret untuk mengisi otomatis"
                          className="absolute -bottom-[5px] -right-[5px] z-20 h-[9px] w-[9px] cursor-crosshair rounded-full border border-white bg-[#1a73e8]"
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}

          {/* Bottom Virtual Spacer */}
          {visibleEndRow < data.rowCount - 1 && (
            <div style={{ height: `${(data.rowCount - 1 - visibleEndRow) * rowHeight}px` }} />
          )}

          {/* Add Rows & Add Columns Footer (appears below row 1000) */}
          {canEdit && (
            <div
              style={{ backgroundColor: bgHeader, borderColor: borderHeader, color: textHeader }}
              className="sticky left-0 flex flex-wrap items-center gap-2 border-t px-3 py-2 text-xs"
            >
              <button
                type="button"
                data-testid="sheet-add-rows-btn"
                onClick={() =>
                  onChangeData((prev) => ({
                    ...prev,
                    rowCount: prev.rowCount + Math.max(1, addRowAmount),
                  }))
                }
                style={{ borderColor: borderHeader, backgroundColor: bgMain, color: textPrimary }}
                className="inline-flex items-center gap-1 rounded border px-2.5 py-1 text-[11.5px] font-medium hover:border-[#1a73e8]"
              >
                <Plus className="h-3.5 w-3.5 text-[#1a73e8]" /> Tambah
              </button>
              <input
                type="number"
                min={1}
                max={10000}
                value={addRowAmount}
                onChange={(e) => setAddRowAmount(Math.max(1, parseInt(e.target.value, 10) || 100))}
                aria-label="Jumlah baris tambahan"
                style={{ borderColor: borderHeader, backgroundColor: bgMain, color: textPrimary }}
                className="h-7 w-16 rounded border px-2 text-center font-mono text-[11.5px] outline-none"
              />
              <span className="text-[11px] opacity-75">baris lainnya di bawah ({data.rowCount} baris saat ini)</span>
              <span className="mx-1 opacity-30">|</span>
              <button
                type="button"
                data-testid="sheet-add-col-btn"
                onClick={() =>
                  onChangeData((prev) => ({
                    ...prev,
                    colCount: prev.colCount + 1,
                  }))
                }
                style={{ borderColor: borderHeader, backgroundColor: bgMain, color: textPrimary }}
                className="inline-flex items-center gap-1 rounded border px-2.5 py-1 text-[11.5px] font-medium hover:border-[#1a73e8]"
              >
                <Plus className="h-3.5 w-3.5 text-[#1a73e8]" /> Tambah Kolom ({colIndexToLetters(data.colCount)})
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
