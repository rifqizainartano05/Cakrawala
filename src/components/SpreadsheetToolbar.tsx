import React, { useEffect, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDownAZ,
  ArrowUpZA,
  BarChart2,
  Bold,
  ChevronDown,
  Columns3,
  Filter,
  Grid2x2,
  Italic,
  Link2,
  MessageSquarePlus,
  Minus,
  PaintBucket,
  PaintRoller,
  Pencil,
  Plus,
  Printer,
  Redo2,
  Rows3,
  Search,
  Sigma,
  Strikethrough,
  TableProperties,
  Undo2,
  WrapText,
} from 'lucide-react';
import {
  CELL_BG_SWATCHES,
  FONT_FAMILIES,
  FONT_SIZES,
  TEXT_COLOR_SWATCHES,
  ZOOM_LEVELS,
} from '../constants/editor';
import type {
  EditorMode,
  SpreadsheetCellStyle,
  SpreadsheetData,
  SpreadsheetNumberFormat,
} from '../types/document';
import type { SheetSelection } from './SpreadsheetCanvas';

export type BorderPresetMode =
  | 'all'
  | 'inner'
  | 'horizontal'
  | 'vertical'
  | 'outer'
  | 'left'
  | 'top'
  | 'right'
  | 'bottom'
  | 'clear';

interface SpreadsheetToolbarProps {
  mode: EditorMode;
  canEdit: boolean;
  canDownload: boolean;
  data: SpreadsheetData;
  selection: SheetSelection;
  zoom: number;
  canUndo?: boolean;
  canRedo?: boolean;
  formatPainterActive?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
  onChangeZoom: (z: number) => void;
  onPrint: () => void;
  onOpenFind: () => void;
  onToggleFormatPainter?: () => void;
  onApplyStyle: (patch: Partial<SpreadsheetCellStyle>) => void;
  onApplyBorders?: (
    preset: BorderPresetMode,
    color: string,
    lineStyle: 'solid' | 'dashed' | 'dotted',
    width: number
  ) => void;
  onMergeCells?: (unmerge?: boolean) => void;
  onInsertFormula: (fn: 'SUM' | 'AVERAGE' | 'COUNT' | 'MIN' | 'MAX') => void;
  onSortColumn: (dir: 'asc' | 'desc') => void;
  onAddRows: (count: number) => void;
  onAddCol: () => void;
  onToggleFreezeRow: () => void;
  onOpenComments?: () => void;
  onInsertLink?: () => void;
  onInsertSummaryChart?: () => void;
}

type SheetMenuKey =
  | 'zoom'
  | 'fmt'
  | 'font'
  | 'size'
  | 'color'
  | 'fill'
  | 'borders'
  | 'merge'
  | 'halign'
  | 'valign'
  | 'wrap'
  | 'rotate'
  | 'views'
  | 'sum'
  | null;

export const SpreadsheetToolbar: React.FC<SpreadsheetToolbarProps> = ({
  mode,
  canEdit,
  canDownload,
  data,
  selection,
  zoom,
  canUndo,
  canRedo,
  formatPainterActive,
  onUndo,
  onRedo,
  onChangeZoom,
  onPrint,
  onOpenFind,
  onToggleFormatPainter,
  onApplyStyle,
  onApplyBorders,
  onMergeCells,
  onInsertFormula,
  onSortColumn,
  onAddRows,
  onAddCol,
  onToggleFreezeRow,
  onOpenComments,
  onInsertLink,
  onInsertSummaryChart,
}) => {
  const [openMenu, setOpenMenu] = useState<SheetMenuKey>(null);
  const [borderColor, setBorderColor] = useState('#111827');
  const [borderStyleOpt, setBorderStyleOpt] = useState<{
    style: 'solid' | 'dashed' | 'dotted';
    width: number;
    label: string;
  }>({ style: 'solid', width: 1, label: 'Garis tipis (1px)' });
  const [borderSubMenu, setBorderSubMenu] = useState<'color' | 'style' | null>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (toolbarRef.current && !toolbarRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const editable = mode === 'editing' && canEdit;
  const anchorCell = data.cells[`${selection.anchorRow}:${selection.anchorCol}`]?.style;
  const activeFontSize = anchorCell?.fontSize || 10;
  const activeDecimals = typeof anchorCell?.decimals === 'number' ? anchorCell.decimals : 2;
  const activeFontLabel =
    FONT_FAMILIES.find((f) => anchorCell?.fontFamily && anchorCell.fontFamily.includes(f.label))?.label ||
    'Default...';
  const activeColor = anchorCell?.color || '#111827';
  const activeFill = anchorCell?.bg || '#FFFFFF';

  const toggle = (key: SheetMenuKey) => {
    setBorderSubMenu(null);
    setOpenMenu((p) => (p === key ? null : key));
  };

  const btnCls = (active = false, disabled = false) =>
    `inline-flex h-[24px] min-w-[24px] items-center justify-center gap-0.5 rounded-[4px] px-1 text-[11.5px] font-medium transition-colors ${
      disabled
        ? 'cursor-not-allowed opacity-35'
        : active
        ? 'bg-[var(--ide-bg-active)] text-[var(--ide-accent)]'
        : 'text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]'
    }`;

  const divider = <span className="mx-1 h-4 w-px shrink-0 bg-[var(--ide-border)]" />;

  const formats: { value: SpreadsheetNumberFormat; label: string; badge: string }[] = [
    { value: 'general', label: 'Otomatis', badge: '123' },
    { value: 'number', label: 'Angka (1,000.00)', badge: '1,000' },
    { value: 'currency', label: 'Rupiah (Rp)', badge: 'Rp' },
    { value: 'percent', label: 'Persen (%)', badge: '%' },
  ];

  const sheetFonts = [
    { label: 'Default', value: '' },
    ...FONT_FAMILIES.slice(0, 12),
  ];

  const isMergedActive = Boolean(
    data.merges?.some(
      (m) =>
        selection.anchorRow >= m.r1 &&
        selection.anchorRow <= m.r2 &&
        selection.anchorCol >= m.c1 &&
        selection.anchorCol <= m.c2
    )
  );

  return (
    <div
      ref={toolbarRef}
      data-testid="spreadsheet-toolbar"
      className="no-print relative z-50 select-none border-b border-[var(--ide-border)] bg-[var(--ide-bg-shell)] px-2.5 py-1"
    >
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-0.5 rounded-full border border-[var(--ide-border)] bg-[var(--ide-bg-sidebar)] px-2.5 py-0.5">
        {/* Search, Undo, Redo, Print, Paint Format, Zoom */}
        <button type="button" onClick={onOpenFind} title="Cari dalam sheet (Ctrl+F)" className={btnCls()}>
          <Search className="h-3.5 w-3.5" />
        </button>
        <button type="button" disabled={!editable || !canUndo} onClick={onUndo} title="Undo" className={btnCls(false, !editable || !canUndo)}>
          <Undo2 className="h-3.5 w-3.5" />
        </button>
        <button type="button" disabled={!editable || !canRedo} onClick={onRedo} title="Redo" className={btnCls(false, !editable || !canRedo)}>
          <Redo2 className="h-3.5 w-3.5" />
        </button>
        <button type="button" disabled={!canDownload} onClick={onPrint} title="Print Spreadsheet" className={btnCls(false, !canDownload)}>
          <Printer className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          disabled={!editable}
          onClick={onToggleFormatPainter}
          title="Salin format (Format painter)"
          className={btnCls(Boolean(formatPainterActive), !editable)}
        >
          <PaintRoller className="h-3.5 w-3.5" />
        </button>

        <div className="relative">
          <button type="button" onClick={() => toggle('zoom')} title="Zoom" className={btnCls(openMenu === 'zoom')}>
            <span className="font-mono text-[11px]">{zoom}%</span>
            <ChevronDown className="h-3 w-3 opacity-60" />
          </button>
          {openMenu === 'zoom' && (
            <div className="absolute left-0 top-full z-50 mt-1 w-24 rounded-md border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] py-1 shadow-xl">
              {ZOOM_LEVELS.map((z) => (
                <button
                  key={z}
                  type="button"
                  onClick={() => {
                    onChangeZoom(z);
                    setOpenMenu(null);
                  }}
                  className="block w-full px-3 py-1 text-left font-mono text-[11.5px] text-[var(--ide-text)] hover:bg-[var(--ide-bg-hover)]"
                >
                  {z}%
                </button>
              ))}
            </div>
          )}
        </div>

        {divider}

        {/* Currency (Rp), Percent (%), Decrease/Increase Decimals, More Formats (123) */}
        <button
          type="button"
          disabled={!editable}
          onClick={() => onApplyStyle({ numFormat: 'currency' })}
          title="Format sebagai mata uang (Rp)"
          className={btnCls(anchorCell?.numFormat === 'currency', !editable)}
        >
          <span className="text-[11px] font-medium">Rp</span>
        </button>
        <button
          type="button"
          disabled={!editable}
          onClick={() => onApplyStyle({ numFormat: 'percent' })}
          title="Format sebagai persen (%)"
          className={btnCls(anchorCell?.numFormat === 'percent', !editable)}
        >
          <span className="text-[11.5px] font-medium">%</span>
        </button>
        <button
          type="button"
          disabled={!editable}
          onClick={() =>
            onApplyStyle({
              numFormat: anchorCell?.numFormat && anchorCell.numFormat !== 'general' ? anchorCell.numFormat : 'number',
              decimals: Math.max(0, activeDecimals - 1),
            })
          }
          title="Kurangi tempat desimal (.0←)"
          className={btnCls(false, !editable)}
        >
          <svg viewBox="0 0 18 16" fill="none" className="h-3.5 w-4" aria-hidden="true">
            <text x="1" y="9" fontSize="8" fill="currentColor" fontFamily="sans-serif">.0</text>
            <path d="M13 12.5H4.5m0 0l2-1.8m-2 1.8l2 1.8" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <button
          type="button"
          disabled={!editable}
          onClick={() =>
            onApplyStyle({
              numFormat: anchorCell?.numFormat && anchorCell.numFormat !== 'general' ? anchorCell.numFormat : 'number',
              decimals: Math.min(6, activeDecimals + 1),
            })
          }
          title="Tambahkan tempat desimal (.00→)"
          className={btnCls(false, !editable)}
        >
          <svg viewBox="0 0 18 16" fill="none" className="h-3.5 w-4" aria-hidden="true">
            <text x="1" y="9" fontSize="7.5" fill="currentColor" fontFamily="sans-serif">.00</text>
            <path d="M4.5 12.5H13m0 0l-2-1.8m2 1.8l-2 1.8" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <div className="relative">
          <button
            type="button"
            disabled={!editable}
            onClick={() => toggle('fmt')}
            title="Format angka lainnya (123)"
            className={btnCls(openMenu === 'fmt', !editable)}
          >
            <span className="text-[11px] font-medium tracking-tight">123</span>
          </button>
          {openMenu === 'fmt' && (
            <div className="absolute left-0 top-full z-50 mt-1 w-44 rounded-md border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] py-1 shadow-xl">
              {formats.map((f) => (
                <button
                  key={f.value}
                  type="button"
                  onClick={() => {
                    onApplyStyle({ numFormat: f.value });
                    setOpenMenu(null);
                  }}
                  className="flex w-full items-center justify-between px-3 py-1.5 text-left text-[11.5px] text-[var(--ide-text)] hover:bg-[var(--ide-bg-hover)]"
                >
                  <span>{f.label}</span>
                  <span className="font-mono text-[10.5px] opacity-65">{f.badge}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {divider}

        {/* Font Family ("Default...") */}
        <div className="relative">
          <button
            type="button"
            disabled={!editable}
            onClick={() => toggle('font')}
            title="Font sel"
            className={`inline-flex h-[24px] w-[78px] items-center justify-between gap-1 rounded-[4px] px-1.5 text-[11px] font-medium ${
              !editable
                ? 'cursor-not-allowed opacity-35'
                : 'text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]'
            }`}
          >
            <span className="truncate">{activeFontLabel}</span>
            <ChevronDown className="h-3 w-3 shrink-0 opacity-60" />
          </button>
          {openMenu === 'font' && (
            <div className="absolute left-0 top-full z-50 mt-1 max-h-60 w-44 overflow-y-auto rounded-md border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] py-1 shadow-xl">
              {sheetFonts.map((f) => (
                <button
                  key={f.label}
                  type="button"
                  onClick={() => {
                    onApplyStyle({ fontFamily: f.value || undefined });
                    setOpenMenu(null);
                  }}
                  style={f.value ? { fontFamily: f.value } : undefined}
                  className="block w-full px-3 py-1.5 text-left text-[11.5px] text-[var(--ide-text)] hover:bg-[var(--ide-bg-hover)]"
                >
                  {f.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {divider}

        {/* Font Size Stepper (- 10 +) */}
        <div className="relative flex items-center">
          <button
            type="button"
            disabled={!editable}
            onClick={() => onApplyStyle({ fontSize: Math.max(7, activeFontSize - 1) })}
            title="Perkecil ukuran font"
            className={btnCls(false, !editable)}
          >
            <Minus className="h-3 w-3" />
          </button>
          <button
            type="button"
            disabled={!editable}
            onClick={() => toggle('size')}
            title="Ukuran font"
            className={`inline-flex h-[22px] w-7 items-center justify-center rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] text-[11px] font-medium ${
              !editable ? 'opacity-35' : 'text-[var(--ide-text)] hover:border-[var(--ide-border-strong)]'
            }`}
          >
            {activeFontSize}
          </button>
          <button
            type="button"
            disabled={!editable}
            onClick={() => onApplyStyle({ fontSize: Math.min(36, activeFontSize + 1) })}
            title="Perbesar ukuran font"
            className={btnCls(false, !editable)}
          >
            <Plus className="h-3 w-3" />
          </button>
          {openMenu === 'size' && (
            <div className="absolute left-2 top-full z-50 mt-1 max-h-56 w-20 overflow-y-auto rounded-md border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] py-1 shadow-xl">
              {FONT_SIZES.slice(0, 12).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    onApplyStyle({ fontSize: s });
                    setOpenMenu(null);
                  }}
                  className="block w-full px-3 py-1 text-left font-mono text-[11px] text-[var(--ide-text)] hover:bg-[var(--ide-bg-hover)]"
                >
                  {s}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Bold, Italic, Strikethrough, Text Color */}
        <button
          type="button"
          disabled={!editable}
          onClick={() => onApplyStyle({ bold: !anchorCell?.bold })}
          title="Tebal (Bold)"
          className={btnCls(Boolean(anchorCell?.bold), !editable)}
        >
          <Bold className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          disabled={!editable}
          onClick={() => onApplyStyle({ italic: !anchorCell?.italic })}
          title="Miring (Italic)"
          className={btnCls(Boolean(anchorCell?.italic), !editable)}
        >
          <Italic className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          disabled={!editable}
          onClick={() => onApplyStyle({ strike: !anchorCell?.strike })}
          title="Coret (Strikethrough)"
          className={btnCls(Boolean(anchorCell?.strike), !editable)}
        >
          <Strikethrough className="h-3.5 w-3.5" />
        </button>

        <div className="relative">
          <button
            type="button"
            disabled={!editable}
            onClick={() => toggle('color')}
            title="Warna teks"
            className={btnCls(openMenu === 'color', !editable)}
          >
            <span className="flex flex-col items-center leading-none">
              <span className="text-[12px] font-bold">A</span>
              <span className="mt-0.5 h-[3px] w-3.5 rounded-[1px]" style={{ backgroundColor: activeColor }} />
            </span>
          </button>
          {openMenu === 'color' && (
            <div className="absolute left-0 top-full z-50 mt-1 grid w-44 grid-cols-6 gap-1.5 rounded-md border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] p-2 shadow-xl">
              {TEXT_COLOR_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  title={hex}
                  onClick={() => {
                    onApplyStyle({ color: hex });
                    setOpenMenu(null);
                  }}
                  className="h-5 w-5 rounded border border-[var(--ide-border-strong)]"
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          )}
        </div>

        {divider}

        {/* Fill Color, Borders, Merge Cells */}
        <div className="relative">
          <button
            type="button"
            disabled={!editable}
            onClick={() => toggle('fill')}
            title="Warna isi sel"
            className={btnCls(openMenu === 'fill', !editable)}
          >
            <span className="flex flex-col items-center leading-none">
              <PaintBucket className="h-3 w-3" />
              <span className="mt-0.5 h-[2.5px] w-3.5 rounded-[1px] border border-[var(--ide-border)]" style={{ backgroundColor: activeFill }} />
            </span>
          </button>
          {openMenu === 'fill' && (
            <div className="absolute left-0 top-full z-50 mt-1 flex gap-1.5 rounded-md border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] p-2 shadow-xl">
              {CELL_BG_SWATCHES.map((sw) => (
                <button
                  key={sw.label}
                  type="button"
                  title={sw.label}
                  onClick={() => {
                    onApplyStyle({ bg: sw.value || undefined });
                    setOpenMenu(null);
                  }}
                  className="h-5 w-5 rounded border border-[var(--ide-border-strong)]"
                  style={{ backgroundColor: sw.value || '#FFFFFF' }}
                />
              ))}
            </div>
          )}
        </div>

        <div className="relative">
          <button
            type="button"
            disabled={!editable}
            data-testid="sheet-borders-btn"
            onClick={() => toggle('borders')}
            title="Batas sel (Borders)"
            className={btnCls(Boolean(anchorCell?.border || anchorCell?.borders) || openMenu === 'borders', !editable)}
          >
            <Grid2x2 className="h-3.5 w-3.5" />
          </button>
          {openMenu === 'borders' && (
            <div
              data-testid="sheet-borders-popover"
              className="absolute left-0 top-full z-[80] mt-1.5 w-max rounded-lg border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] p-2.5 shadow-2xl"
            >
              <div className="flex items-start gap-2.5">
                {/* 2x5 Border Presets matching Google Sheets */}
                <div className="grid grid-cols-5 gap-1">
                  {(
                    [
                      {
                        id: 'all',
                        label: 'Semua batas',
                        svg: (
                          <svg viewBox="0 0 18 18" fill="none" className="h-4 w-4">
                            <rect x="2.5" y="2.5" width="13" height="13" stroke="currentColor" strokeWidth="1.5" />
                            <path d="M9 2.5v13M2.5 9h13" stroke="currentColor" strokeWidth="1.3" />
                          </svg>
                        ),
                      },
                      {
                        id: 'inner',
                        label: 'Batas dalam',
                        svg: (
                          <svg viewBox="0 0 18 18" fill="none" className="h-4 w-4">
                            <rect x="2.5" y="2.5" width="13" height="13" stroke="currentColor" strokeWidth="1" strokeDasharray="1.8 1.8" opacity="0.55" />
                            <path d="M9 2.5v13M2.5 9h13" stroke="currentColor" strokeWidth="1.6" />
                          </svg>
                        ),
                      },
                      {
                        id: 'horizontal',
                        label: 'Batas horizontal',
                        svg: (
                          <svg viewBox="0 0 18 18" fill="none" className="h-4 w-4">
                            <rect x="2.5" y="2.5" width="13" height="13" stroke="currentColor" strokeWidth="1" strokeDasharray="1.8 1.8" opacity="0.55" />
                            <path d="M9 2.5v13" stroke="currentColor" strokeWidth="1" strokeDasharray="1.8 1.8" opacity="0.55" />
                            <path d="M2.5 9h13" stroke="currentColor" strokeWidth="1.7" />
                          </svg>
                        ),
                      },
                      {
                        id: 'vertical',
                        label: 'Batas vertikal',
                        svg: (
                          <svg viewBox="0 0 18 18" fill="none" className="h-4 w-4">
                            <rect x="2.5" y="2.5" width="13" height="13" stroke="currentColor" strokeWidth="1" strokeDasharray="1.8 1.8" opacity="0.55" />
                            <path d="M2.5 9h13" stroke="currentColor" strokeWidth="1" strokeDasharray="1.8 1.8" opacity="0.55" />
                            <path d="M9 2.5v13" stroke="currentColor" strokeWidth="1.7" />
                          </svg>
                        ),
                      },
                      {
                        id: 'outer',
                        label: 'Batas luar',
                        svg: (
                          <svg viewBox="0 0 18 18" fill="none" className="h-4 w-4">
                            <rect x="2.5" y="2.5" width="13" height="13" stroke="currentColor" strokeWidth="1.6" />
                            <path d="M9 3.5v11M3.5 9h11" stroke="currentColor" strokeWidth="1" strokeDasharray="1.8 1.8" opacity="0.55" />
                          </svg>
                        ),
                      },
                      {
                        id: 'left',
                        label: 'Batas kiri',
                        svg: (
                          <svg viewBox="0 0 18 18" fill="none" className="h-4 w-4">
                            <rect x="2.5" y="2.5" width="13" height="13" stroke="currentColor" strokeWidth="1" strokeDasharray="1.8 1.8" opacity="0.55" />
                            <path d="M9 3v12M3 9h12" stroke="currentColor" strokeWidth="1" strokeDasharray="1.8 1.8" opacity="0.55" />
                            <path d="M2.5 2v14" stroke="currentColor" strokeWidth="2" />
                          </svg>
                        ),
                      },
                      {
                        id: 'top',
                        label: 'Batas atas',
                        svg: (
                          <svg viewBox="0 0 18 18" fill="none" className="h-4 w-4">
                            <rect x="2.5" y="2.5" width="13" height="13" stroke="currentColor" strokeWidth="1" strokeDasharray="1.8 1.8" opacity="0.55" />
                            <path d="M9 3v12M3 9h12" stroke="currentColor" strokeWidth="1" strokeDasharray="1.8 1.8" opacity="0.55" />
                            <path d="M2 2.5h14" stroke="currentColor" strokeWidth="2" />
                          </svg>
                        ),
                      },
                      {
                        id: 'right',
                        label: 'Batas kanan',
                        svg: (
                          <svg viewBox="0 0 18 18" fill="none" className="h-4 w-4">
                            <rect x="2.5" y="2.5" width="13" height="13" stroke="currentColor" strokeWidth="1" strokeDasharray="1.8 1.8" opacity="0.55" />
                            <path d="M9 3v12M3 9h12" stroke="currentColor" strokeWidth="1" strokeDasharray="1.8 1.8" opacity="0.55" />
                            <path d="M15.5 2v14" stroke="currentColor" strokeWidth="2" />
                          </svg>
                        ),
                      },
                      {
                        id: 'bottom',
                        label: 'Batas bawah',
                        svg: (
                          <svg viewBox="0 0 18 18" fill="none" className="h-4 w-4">
                            <rect x="2.5" y="2.5" width="13" height="13" stroke="currentColor" strokeWidth="1" strokeDasharray="1.8 1.8" opacity="0.55" />
                            <path d="M9 3v12M3 9h12" stroke="currentColor" strokeWidth="1" strokeDasharray="1.8 1.8" opacity="0.55" />
                            <path d="M2 15.5h14" stroke="currentColor" strokeWidth="2" />
                          </svg>
                        ),
                      },
                      {
                        id: 'clear',
                        label: 'Hapus batas',
                        svg: (
                          <svg viewBox="0 0 18 18" fill="none" className="h-4 w-4">
                            <rect x="2.5" y="2.5" width="13" height="13" stroke="currentColor" strokeWidth="1.1" strokeDasharray="1.8 1.8" opacity="0.7" />
                            <path d="M9 2.5v13M2.5 9h13" stroke="currentColor" strokeWidth="1.1" strokeDasharray="1.8 1.8" opacity="0.7" />
                          </svg>
                        ),
                      },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      data-border-preset={item.id}
                      title={item.label}
                      onClick={() => {
                        if (onApplyBorders) {
                          onApplyBorders(item.id, borderColor, borderStyleOpt.style, borderStyleOpt.width);
                        } else {
                          onApplyStyle({ border: item.id !== 'clear' });
                        }
                        setOpenMenu(null);
                      }}
                      className="flex h-7 w-7 items-center justify-center rounded text-[var(--ide-text)] transition hover:bg-[var(--ide-bg-hover)]"
                    >
                      {item.svg}
                    </button>
                  ))}
                </div>

                {/* Right Divider: Border Color (Pencil + bar) & Border Line Style */}
                <div className="relative flex flex-col gap-1 border-l border-[var(--ide-border)] pl-2">
                  <div className="relative">
                    <button
                      type="button"
                      title="Warna batas"
                      onClick={() => setBorderSubMenu((p) => (p === 'color' ? null : 'color'))}
                      className="flex h-7 items-center gap-1 rounded px-1.5 text-[var(--ide-text)] hover:bg-[var(--ide-bg-hover)]"
                    >
                      <span className="flex flex-col items-center leading-none">
                        <Pencil className="h-3.5 w-3.5" />
                        <span className="mt-0.5 h-[3px] w-4 rounded-[1px]" style={{ backgroundColor: borderColor }} />
                      </span>
                      <ChevronDown className="h-3 w-3 opacity-70" />
                    </button>
                    {borderSubMenu === 'color' && (
                      <div className="absolute left-full top-0 z-[90] ml-1.5 grid w-36 grid-cols-5 gap-1.5 rounded-md border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] p-2 shadow-2xl">
                        {TEXT_COLOR_SWATCHES.slice(0, 15).map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() => {
                              setBorderColor(hex);
                              setBorderSubMenu(null);
                            }}
                            className="h-5 w-5 rounded border border-[var(--ide-border-strong)]"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="relative">
                    <button
                      type="button"
                      title={`Gaya batas: ${borderStyleOpt.label}`}
                      onClick={() => setBorderSubMenu((p) => (p === 'style' ? null : 'style'))}
                      className="flex h-7 items-center gap-1 rounded px-1.5 text-[var(--ide-text)] hover:bg-[var(--ide-bg-hover)]"
                    >
                      <svg viewBox="0 0 18 14" fill="none" className="h-3.5 w-4">
                        <path d="M2 3h14" stroke="currentColor" strokeWidth="1.2" />
                        <path d="M2 7h14" stroke="currentColor" strokeWidth="1.4" strokeDasharray="3 2" />
                        <path d="M2 11h14" stroke="currentColor" strokeWidth="2.1" strokeDasharray="1.5 1.8" />
                      </svg>
                      <ChevronDown className="h-3 w-3 opacity-70" />
                    </button>
                    {borderSubMenu === 'style' && (
                      <div className="absolute left-full top-0 z-[90] ml-1.5 w-36 rounded-md border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] py-1 shadow-2xl">
                        {(
                          [
                            { style: 'solid', width: 1, label: 'Garis tipis (1px)' },
                            { style: 'solid', width: 2, label: 'Garis sedang (2px)' },
                            { style: 'solid', width: 3, label: 'Garis tebal (3px)' },
                            { style: 'dashed', width: 1, label: 'Putus-putus' },
                            { style: 'dotted', width: 1, label: 'Titik-titik' },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.label}
                            type="button"
                            onClick={() => {
                              setBorderStyleOpt(opt);
                              setBorderSubMenu(null);
                            }}
                            className="block w-full px-3 py-1.5 text-left text-[11px] text-[var(--ide-text)] hover:bg-[var(--ide-bg-hover)]"
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="relative flex items-center">
          <button
            type="button"
            disabled={!editable}
            onClick={() => onMergeCells?.(isMergedActive)}
            title="Gabungkan sel (Merge cells)"
            className={btnCls(isMergedActive, !editable)}
          >
            <svg viewBox="0 0 18 16" fill="none" className="h-3.5 w-4" aria-hidden="true">
              <rect x="1.5" y="2.5" width="15" height="11" rx="1" stroke="currentColor" strokeWidth="1.2" />
              <path d="M5.5 8h7M5.5 8l1.6-1.5M5.5 8l1.6 1.5M12.5 8l-1.6-1.5M12.5 8l-1.6 1.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <button
            type="button"
            disabled={!editable}
            onClick={() => toggle('merge')}
            title="Opsi penggabungan sel"
            className="inline-flex h-[24px] w-3.5 items-center justify-center rounded-[3px] text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)]"
          >
            <ChevronDown className="h-2.5 w-2.5 opacity-70" />
          </button>
          {openMenu === 'merge' && (
            <div className="absolute left-0 top-full z-50 mt-1 w-40 rounded-md border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] py-1 shadow-xl">
              <button
                type="button"
                onClick={() => {
                  onMergeCells?.(false);
                  setOpenMenu(null);
                }}
                className="block w-full px-3 py-1.5 text-left text-[11.5px] text-[var(--ide-text)] hover:bg-[var(--ide-bg-hover)]"
              >
                Gabungkan semua
              </button>
              <button
                type="button"
                onClick={() => {
                  onMergeCells?.(true);
                  setOpenMenu(null);
                }}
                className="block w-full px-3 py-1.5 text-left text-[11.5px] text-[var(--ide-text)] hover:bg-[var(--ide-bg-hover)]"
              >
                Pisahkan sel
              </button>
            </div>
          )}
        </div>

        {divider}

        {/* Horizontal Align, Vertical Align, Text Wrap, Text Rotation */}
        <div className="relative">
          <button
            type="button"
            disabled={!editable}
            onClick={() => toggle('halign')}
            title="Perataan horizontal"
            className={btnCls(openMenu === 'halign', !editable)}
          >
            {anchorCell?.align === 'center' ? (
              <AlignCenter className="h-3.5 w-3.5" />
            ) : anchorCell?.align === 'right' ? (
              <AlignRight className="h-3.5 w-3.5" />
            ) : (
              <AlignLeft className="h-3.5 w-3.5" />
            )}
            <ChevronDown className="h-2.5 w-2.5 opacity-60" />
          </button>
          {openMenu === 'halign' && (
            <div className="absolute left-0 top-full z-50 mt-1 flex gap-1 rounded-md border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] p-1 shadow-xl">
              {(['left', 'center', 'right'] as const).map((al) => (
                <button
                  key={al}
                  type="button"
                  onClick={() => {
                    onApplyStyle({ align: al });
                    setOpenMenu(null);
                  }}
                  className={btnCls(anchorCell?.align === al)}
                >
                  {al === 'left' ? <AlignLeft className="h-3.5 w-3.5" /> : al === 'center' ? <AlignCenter className="h-3.5 w-3.5" /> : <AlignRight className="h-3.5 w-3.5" />}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="relative">
          <button
            type="button"
            disabled={!editable}
            onClick={() => toggle('valign')}
            title="Perataan vertikal"
            className={btnCls(openMenu === 'valign', !editable)}
          >
            <svg viewBox="0 0 16 16" fill="none" className="h-3.5 w-3.5" aria-hidden="true">
              <path d="M3 13.5h10M8 10.5v-8m0 8l-2.5-2.5M8 10.5l2.5-2.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <ChevronDown className="h-2.5 w-2.5 opacity-60" />
          </button>
          {openMenu === 'valign' && (
            <div className="absolute left-0 top-full z-50 mt-1 w-28 rounded-md border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] py-1 shadow-xl">
              {([
                { id: 'top', label: 'Atas' },
                { id: 'middle', label: 'Tengah' },
                { id: 'bottom', label: 'Bawah' },
              ] as const).map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => {
                    onApplyStyle({ verticalAlign: v.id });
                    setOpenMenu(null);
                  }}
                  className="block w-full px-3 py-1.5 text-left text-[11.5px] text-[var(--ide-text)] hover:bg-[var(--ide-bg-hover)]"
                >
                  {v.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="relative">
          <button
            type="button"
            disabled={!editable}
            onClick={() => toggle('wrap')}
            title="Pengemasan teks (Text wrapping)"
            className={btnCls(openMenu === 'wrap', !editable)}
          >
            <WrapText className="h-3.5 w-3.5" />
            <ChevronDown className="h-2.5 w-2.5 opacity-60" />
          </button>
          {openMenu === 'wrap' && (
            <div className="absolute left-0 top-full z-50 mt-1 w-32 rounded-md border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] py-1 shadow-xl">
              {([
                { id: 'overflow', label: 'Meluap' },
                { id: 'wrap', label: 'Bungkus (Wrap)' },
                { id: 'clip', label: 'Potong (Clip)' },
              ] as const).map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => {
                    onApplyStyle({ wrap: w.id });
                    setOpenMenu(null);
                  }}
                  className="block w-full px-3 py-1.5 text-left text-[11.5px] text-[var(--ide-text)] hover:bg-[var(--ide-bg-hover)]"
                >
                  {w.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="relative">
          <button
            type="button"
            disabled={!editable}
            onClick={() => toggle('rotate')}
            title="Rotasi teks"
            className={btnCls(Boolean(anchorCell?.rotation) || openMenu === 'rotate', !editable)}
          >
            <svg viewBox="0 0 16 16" fill="none" className="h-3.5 w-3.5" aria-hidden="true">
              <path d="M4.5 9.5L7.5 2.5L10.5 9.5M5.5 7.5H9.5M3 13.5L13 10.5M13 10.5l-2.2-.3M13 10.5l-1.1 1.9" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <ChevronDown className="h-2.5 w-2.5 opacity-60" />
          </button>
          {openMenu === 'rotate' && (
            <div className="absolute left-0 top-full z-50 mt-1 w-32 rounded-md border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] py-1 shadow-xl">
              {([
                { deg: 0, label: 'Normal (0°)' },
                { deg: -45, label: 'Miring ke atas' },
                { deg: 45, label: 'Miring ke bawah' },
              ] as const).map((r) => (
                <button
                  key={r.deg}
                  type="button"
                  onClick={() => {
                    onApplyStyle({ rotation: r.deg || undefined });
                    setOpenMenu(null);
                  }}
                  className="block w-full px-3 py-1.5 text-left text-[11.5px] text-[var(--ide-text)] hover:bg-[var(--ide-bg-hover)]"
                >
                  {r.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {divider}

        {/* Link, Comment, Chart, Filter, Grid Views/Actions, Functions (Sigma) */}
        <button type="button" disabled={!editable} onClick={onInsertLink} title="Sisipkan link di sel" className={btnCls(false, !editable)}>
          <Link2 className="h-3.5 w-3.5" />
        </button>
        <button type="button" onClick={onOpenComments} title="Sisipkan komentar" className={btnCls()}>
          <MessageSquarePlus className="h-3.5 w-3.5" />
        </button>
        <button type="button" disabled={!editable} onClick={onInsertSummaryChart} title="Sisipkan ringkasan / grafik cepat" className={btnCls(false, !editable)}>
          <BarChart2 className="h-3.5 w-3.5" />
        </button>
        <button type="button" disabled={!editable} onClick={onToggleFreezeRow} title="Buat filter & bekukan baris 1" className={btnCls(data.frozenRows === 1, !editable)}>
          <Filter className="h-3.5 w-3.5" />
        </button>

        <div className="relative">
          <button
            type="button"
            disabled={!editable}
            onClick={() => toggle('views')}
            title="Baris, Kolom & Urutkan"
            className={btnCls(openMenu === 'views', !editable)}
          >
            <TableProperties className="h-3.5 w-3.5" />
            <ChevronDown className="h-2.5 w-2.5 opacity-60" />
          </button>
          {openMenu === 'views' && (
            <div className="absolute right-0 top-full z-50 mt-1 w-48 rounded-md border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] py-1 shadow-xl">
              <button
                type="button"
                onClick={() => {
                  onSortColumn('asc');
                  setOpenMenu(null);
                }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-[11.5px] text-[var(--ide-text)] hover:bg-[var(--ide-bg-hover)]"
              >
                <ArrowDownAZ className="h-3.5 w-3.5" /> Urutkan A → Z
              </button>
              <button
                type="button"
                onClick={() => {
                  onSortColumn('desc');
                  setOpenMenu(null);
                }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-[11.5px] text-[var(--ide-text)] hover:bg-[var(--ide-bg-hover)]"
              >
                <ArrowUpZA className="h-3.5 w-3.5" /> Urutkan Z → A
              </button>
              <div className="my-1 border-t border-[var(--ide-border)]" />
              <button
                type="button"
                onClick={() => {
                  onAddRows(100);
                  setOpenMenu(null);
                }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-[11.5px] text-[var(--ide-text)] hover:bg-[var(--ide-bg-hover)]"
              >
                <Rows3 className="h-3.5 w-3.5" /> Tambah 100 Baris
              </button>
              <button
                type="button"
                onClick={() => {
                  onAddCol();
                  setOpenMenu(null);
                }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-[11.5px] text-[var(--ide-text)] hover:bg-[var(--ide-bg-hover)]"
              >
                <Columns3 className="h-3.5 w-3.5" /> Tambah Kolom Baru
              </button>
            </div>
          )}
        </div>

        <div className="relative">
          <button
            type="button"
            disabled={!editable}
            onClick={() => toggle('sum')}
            title="Fungsi Rumus (SUM, AVERAGE, COUNT, MIN, MAX)"
            className={btnCls(openMenu === 'sum', !editable)}
          >
            <Sigma className="h-3.5 w-3.5" />
          </button>
          {openMenu === 'sum' && (
            <div className="absolute right-0 top-full z-50 mt-1 w-36 rounded-md border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] py-1 shadow-xl">
              {(['SUM', 'AVERAGE', 'COUNT', 'MIN', 'MAX'] as const).map((fn) => (
                <button
                  key={fn}
                  type="button"
                  onClick={() => {
                    onInsertFormula(fn);
                    setOpenMenu(null);
                  }}
                  className="block w-full px-3 py-1.5 text-left font-mono text-[11.5px] text-[var(--ide-text)] hover:bg-[var(--ide-bg-hover)]"
                >
                  ={fn}(…)
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
