import React, { useEffect, useState } from 'react';

interface AnimatedTableGridPickerProps {
  colsCount?: number;
  rowsCount?: number;
  onInsert: (rows: number, cols: number, withHeaderRow: boolean) => void;
  onCancel?: () => void;
}

/**
 * Consistent medium-sized animated table grid picker with smooth square wave animation
 * plus direct custom column/row numeric input for any table dimensions.
 */
export const AnimatedTableGridPicker: React.FC<AnimatedTableGridPickerProps> = ({
  colsCount = 10,
  rowsCount = 8,
  onInsert,
  onCancel,
}) => {
  const [hover, setHover] = useState<{ rows: number; cols: number }>({ rows: 3, cols: 3 });
  const [customCols, setCustomCols] = useState('3');
  const [customRows, setCustomRows] = useState('3');
  const [withHeaderRow, setWithHeaderRow] = useState(true);

  useEffect(() => {
    setHover({ rows: 3, cols: 3 });
    setCustomCols('3');
    setCustomRows('3');
    setWithHeaderRow(true);
  }, [colsCount, rowsCount]);

  const handleCellHover = (r: number, c: number) => {
    setHover({ rows: r, cols: c });
    setCustomCols(String(c));
    setCustomRows(String(r));
  };

  const commitCustom = () => {
    const cols = Math.max(1, parseInt(customCols, 10) || 1);
    const rows = Math.max(1, parseInt(customRows, 10) || 1);
    onInsert(rows, cols, withHeaderRow);
  };

  return (
    <div className="w-full">
      <div className="mb-2.5 flex items-center justify-between">
        <span className="text-xs font-semibold text-[var(--ide-text)]">
          Insert {hover.cols} × {hover.rows} table
        </span>
        <span className="rounded bg-[var(--ide-bg-active)] px-1.5 py-0.5 font-mono text-[10.5px] font-medium text-[var(--ide-accent)]">
          {hover.cols} × {hover.rows}
        </span>
      </div>

      <div
        className="mx-auto grid gap-1.5"
        style={{
          gridTemplateColumns: `repeat(${colsCount}, minmax(0, 1fr))`,
        }}
      >
        {Array.from({ length: rowsCount * colsCount }, (_, idx) => {
          const r = Math.floor(idx / colsCount) + 1;
          const c = (idx % colsCount) + 1;
          const active = r <= hover.rows && c <= hover.cols;
          return (
            <button
              key={`${r}-${c}`}
              type="button"
              aria-label={`Insert ${c} by ${r} table`}
              style={{
                animationDelay: `${Math.min(18, r + c) * 10}ms`,
              }}
              onMouseEnter={() => handleCellHover(r, c)}
              onClick={() => onInsert(r, c, withHeaderRow)}
              className={`table-grid-cell-spawn aspect-square w-full rounded-[3px] border transition-all duration-150 ${
                active
                  ? 'scale-105 border-[var(--ide-accent)] bg-[var(--ide-bg-active)]'
                  : 'border-[var(--ide-border)] bg-[var(--ide-bg-input)] hover:border-[var(--ide-border-strong)]'
              }`}
            />
          );
        })}
      </div>

      <div className="mt-3 space-y-2 border-t border-[var(--ide-border)] pt-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-medium text-[var(--ide-text-muted)]">Custom:</span>
            <input
              type="number"
              min={1}
              value={customCols}
              aria-label="Table columns"
              onChange={(e) => {
                setCustomCols(e.target.value);
                const c = Math.max(1, parseInt(e.target.value, 10) || 1);
                setHover((prev) => ({ ...prev, cols: c }));
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  commitCustom();
                }
              }}
              className="h-7 w-12 rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-1 text-center font-mono text-xs text-[var(--ide-text)] focus:border-[var(--ide-accent)] focus:outline-none"
              placeholder="Cols"
            />
            <span className="text-xs text-[var(--ide-text-muted)]">×</span>
            <input
              type="number"
              min={1}
              value={customRows}
              aria-label="Table rows"
              onChange={(e) => {
                setCustomRows(e.target.value);
                const r = Math.max(1, parseInt(e.target.value, 10) || 1);
                setHover((prev) => ({ ...prev, rows: r }));
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  commitCustom();
                }
              }}
              className="h-7 w-12 rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-1 text-center font-mono text-xs text-[var(--ide-text)] focus:border-[var(--ide-accent)] focus:outline-none"
              placeholder="Rows"
            />
          </div>

          <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-[var(--ide-text-secondary)] select-none">
            <input
              type="checkbox"
              checked={withHeaderRow}
              onChange={(e) => setWithHeaderRow(e.target.checked)}
              className="h-3.5 w-3.5 rounded accent-[var(--ide-accent)]"
            />
            <span>Header</span>
          </label>
        </div>

        <div className="flex items-center justify-end gap-1.5">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="rounded px-2.5 py-1 text-[11px] font-medium text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)]"
            >
              Cancel
            </button>
          )}
          <button
            type="button"
            onClick={commitCustom}
            className="rounded bg-[var(--ide-accent)] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[var(--ide-accent-hover)]"
          >
            Insert table
          </button>
        </div>
      </div>
    </div>
  );
};
