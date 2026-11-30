import React, { useEffect, useRef, useState } from 'react';
import type { Editor } from '@tiptap/react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Check,
  CheckSquare,
  ChevronDown,
  Eraser,
  Highlighter,
  Image as ImageIcon,
  IndentDecrease,
  IndentIncrease,
  Italic,
  Link2,
  List,
  ListOrdered,
  MessageSquarePlus,
  Minus,
  PaintBucket,
  PaintRoller,
  Printer,
  Redo2,
  RemoveFormatting,
  Search,
  SpellCheck,
  Trash2,
  Underline,
  Undo2,
} from 'lucide-react';
import {
  CELL_BG_SWATCHES,
  FONT_FAMILIES,
  FONT_SIZES,
  HIGHLIGHT_COLOR_SWATCHES,
  LINE_HEIGHTS,
  ORDERED_LIST_FORMAT_OPTIONS,
  TEXT_COLOR_SWATCHES,
  ZOOM_LEVELS,
  ensureGoogleFontLoaded,
} from '../constants/editor';
import type { EditorMode, HeaderFooterAlignment } from '../types/document';

export interface CopiedFormat {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strike: boolean;
  code: boolean;
  color?: string | null;
  fontFamily?: string | null;
  fontSize?: string | null;
  highlight?: string | null;
}

interface FormattingToolbarProps {
  editor: Editor | null;
  editorTick: number;
  mode: EditorMode;
  zoom: number;
  spellcheck?: boolean;
  onToggleSpellcheck?: () => void;
  onChangeZoom: (z: number) => void;
  onPrint: () => void;
  onOpenLink: () => void;
  onOpenImage: () => void;
  onAddComment: () => void;
  onOpenFind: () => void;
  activeBandAlign?: HeaderFooterAlignment | null;
  onAlignActiveBand?: (align: HeaderFooterAlignment) => void;
  canDownload?: boolean;
  canUndo?: boolean;
  canRedo?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
  formatPainterActive: boolean;
  onToggleFormatPainter: () => void;
  focusMode: boolean;
  onExitFocusMode: () => void;
}

type PopoverKey =
  | 'zoom'
  | 'style'
  | 'font'
  | 'size'
  | 'color'
  | 'highlight'
  | 'align'
  | 'spacing'
  | 'taskList'
  | 'bulletList'
  | 'orderedList'
  | 'cellBg'
  | null;

export const FormattingToolbar: React.FC<FormattingToolbarProps> = ({
  editor,
  editorTick: _editorTick,
  mode,
  zoom,
  spellcheck = true,
  onToggleSpellcheck,
  onChangeZoom,
  onPrint,
  onOpenLink,
  onOpenImage,
  onAddComment,
  onOpenFind,
  activeBandAlign = null,
  onAlignActiveBand,
  canDownload = true,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  formatPainterActive,
  onToggleFormatPainter,
  focusMode,
  onExitFocusMode,
}) => {
  const [openPopover, setOpenPopover] = useState<PopoverKey>(null);
  const [customHex, setCustomHex] = useState('#111827');
  const [fontSearch, setFontSearch] = useState('');
  const [customSizeInput, setCustomSizeInput] = useState('');
  const toolbarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (toolbarRef.current && !toolbarRef.current.contains(e.target as Node)) {
        setOpenPopover(null);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenPopover(null);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  useEffect(() => {
    if (openPopover !== 'size') return;
    const raf = window.requestAnimationFrame(() => {
      const activeEl = toolbarRef.current?.querySelector('[data-size-active="true"]');
      if (activeEl instanceof HTMLElement) {
        activeEl.scrollIntoView({ block: 'center' });
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [openPopover]);

  if (!editor) return null;

  const canEdit = mode === 'editing';
  const toggle = (key: PopoverKey) => setOpenPopover((prev) => (prev === key ? null : key));

  const textStyleAttrs = editor.getAttributes('textStyle') || {};
  const highlightAttrs = editor.getAttributes('highlight') || {};
  const currentFontFamily = textStyleAttrs.fontFamily || '';
  const currentFontLabel =
    FONT_FAMILIES.find((f) => f.value === currentFontFamily || currentFontFamily.includes(f.label))?.label || 'Arial';

  const rawFontSize = textStyleAttrs.fontSize ? String(textStyleAttrs.fontSize).replace(/pt|px/gi, '') : '11';
  const currentFontSize = parseInt(rawFontSize, 10) || 11;
  const currentColor = textStyleAttrs.color || '#111827';
  const currentHighlight = highlightAttrs.color || '';

  const getCurrentBlockLabel = () => {
    if (editor.isActive('heading', { level: 1 })) return 'Heading 1';
    if (editor.isActive('heading', { level: 2 })) return 'Heading 2';
    if (editor.isActive('heading', { level: 3 })) return 'Heading 3';
    if (editor.isActive('heading', { level: 4 })) return 'Heading 4';
    if (editor.isActive('codeBlock')) return 'Blok kode';
    if (editor.isActive('blockquote')) return 'Kutipan';
    return 'Teks normal';
  };

  const getCurrentAlignIcon = () => {
    if (activeBandAlign === 'center') return <AlignCenter className="h-3.5 w-3.5" />;
    if (activeBandAlign === 'right') return <AlignRight className="h-3.5 w-3.5" />;
    if (activeBandAlign === 'left') return <AlignLeft className="h-3.5 w-3.5" />;
    if (editor.isActive({ textAlign: 'center' })) return <AlignCenter className="h-3.5 w-3.5" />;
    if (editor.isActive({ textAlign: 'right' })) return <AlignRight className="h-3.5 w-3.5" />;
    if (editor.isActive({ textAlign: 'justify' })) return <AlignJustify className="h-3.5 w-3.5" />;
    return <AlignLeft className="h-3.5 w-3.5" />;
  };

  const inTable = editor.isActive('table');
  const onImage = editor.isActive('image');
  const imageAttrs = onImage ? editor.getAttributes('image') : {};

  const btnCls = (active = false, disabled = false) =>
    `inline-flex h-[24px] min-w-[24px] items-center justify-center rounded-[4px] px-1 text-[11.5px] font-medium transition-colors ${
      disabled
        ? 'cursor-not-allowed text-[var(--ide-text-muted)] opacity-35'
        : active
        ? 'bg-[var(--ide-bg-active)] text-[var(--ide-accent)]'
        : 'text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]'
    }`;

  const divider = <div className="mx-1 h-4 w-px shrink-0 bg-[var(--ide-border)]" />;

  if (!canEdit) {
    return (
      <div
        ref={toolbarRef}
        className="no-print border-b border-[var(--ide-border)] bg-[var(--ide-bg-sidebar)] px-2.5 py-1"
      >
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-1 text-[11.5px]">
          {focusMode && (
            <>
              <button
                type="button"
                onClick={onExitFocusMode}
                className="rounded border border-[var(--ide-border)] bg-[var(--ide-bg-elevated)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--ide-text)] hover:border-[var(--ide-accent)]"
              >
                Exit Zen
              </button>
              {divider}
            </>
          )}

          <span className="inline-flex items-center gap-1.5 rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-2 py-0.5 font-mono text-[10.5px] text-[var(--ide-text-secondary)]">
            Read-only preview
          </span>

          {divider}

          <button
            type="button"
            onClick={onOpenFind}
            title="Cari dalam dokumen (Ctrl+F)"
            className="inline-flex h-[24px] items-center gap-1.5 rounded-[4px] px-2 text-[11.5px] font-medium text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
          >
            <Search className="h-3.5 w-3.5" />
            <span>Find (Ctrl+F)</span>
          </button>

          {canDownload && (
            <button
              type="button"
              onClick={onPrint}
              title="Cetak (Ctrl+P)"
              className="inline-flex h-[24px] items-center gap-1.5 rounded-[4px] px-2 text-[11.5px] font-medium text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print</span>
            </button>
          )}

          <div className="relative ml-auto">
            <button
              type="button"
              onClick={() => toggle('zoom')}
              title="Zoom"
              className="inline-flex h-[24px] items-center gap-1 rounded-[4px] px-2 font-mono text-[11px] font-medium text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
            >
              <span>Zoom {zoom}%</span>
              <ChevronDown className="h-3 w-3 opacity-60" />
            </button>
            {openPopover === 'zoom' && (
              <div className="absolute right-0 top-full z-50 mt-1 w-28 rounded-md border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] py-1 shadow-xl">
                {ZOOM_LEVELS.map((z) => (
                  <button
                    key={z}
                    type="button"
                    onClick={() => {
                      onChangeZoom(z);
                      setOpenPopover(null);
                    }}
                    className="flex w-full items-center justify-between px-3 py-1.5 text-[11.5px] text-[var(--ide-text)] hover:bg-[var(--ide-bg-hover)]"
                  >
                    <span className="font-mono">{z}%</span>
                    {zoom === z && <Check className="h-3.5 w-3.5 text-[var(--ide-accent)]" />}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={toolbarRef}
      data-testid="docs-toolbar"
      className="no-print relative z-50 select-none border-b border-[var(--ide-border)] bg-[var(--ide-bg-sidebar)] px-2.5 py-1"
    >
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-0.5">
        {focusMode && (
          <>
            <button
              type="button"
              onClick={onExitFocusMode}
              className="mr-1 rounded border border-[var(--ide-border)] bg-[var(--ide-bg-elevated)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--ide-text)] hover:border-[var(--ide-accent)]"
            >
              Exit Zen
            </button>
            {divider}
          </>
        )}

        {/* Search, Undo, Redo, Print, Spelling check (A✓), Paint Format, Zoom */}
        <button
          type="button"
          onClick={onOpenFind}
          title="Cari di dokumen (Ctrl+F)"
          className={btnCls(false, false)}
        >
          <Search className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          disabled={!canEdit || !(canUndo ?? editor.can().undo())}
          onClick={() => (onUndo ? onUndo() : editor.chain().focus().undo().run())}
          title="Urungkan (Ctrl+Z)"
          className={btnCls(false, !canEdit || !(canUndo ?? editor.can().undo()))}
        >
          <Undo2 className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          disabled={!canEdit || !(canRedo ?? editor.can().redo())}
          onClick={() => (onRedo ? onRedo() : editor.chain().focus().redo().run())}
          title="Ulangi (Ctrl+Y)"
          className={btnCls(false, !canEdit || !(canRedo ?? editor.can().redo()))}
        >
          <Redo2 className="h-3.5 w-3.5" />
        </button>
        <button type="button" onClick={onPrint} title="Cetak (Ctrl+P)" className={btnCls()}>
          <Printer className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onToggleSpellcheck}
          title="Pemeriksaan ejaan & tata bahasa"
          className={btnCls(Boolean(spellcheck), false)}
        >
          <SpellCheck className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          disabled={!canEdit}
          onClick={onToggleFormatPainter}
          title="Salin format"
          className={btnCls(formatPainterActive, !canEdit)}
        >
          <PaintRoller className="h-3.5 w-3.5" />
        </button>

        <div className="relative">
          <button
            type="button"
            onClick={() => toggle('zoom')}
            title="Zoom"
            className="inline-flex h-[24px] items-center gap-0.5 rounded-[4px] px-1.5 text-[11px] font-medium text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
          >
            <span>{zoom}%</span>
            <ChevronDown className="h-3 w-3 opacity-60" />
          </button>
          {openPopover === 'zoom' && (
            <div className="absolute left-0 top-full z-50 mt-1 w-28 rounded-md border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] py-1 shadow-xl">
              {ZOOM_LEVELS.map((z) => (
                <button
                  key={z}
                  type="button"
                  onClick={() => {
                    onChangeZoom(z);
                    setOpenPopover(null);
                  }}
                  className="flex w-full items-center justify-between px-3 py-1.5 text-[11.5px] text-[var(--ide-text)] hover:bg-[var(--ide-bg-hover)]"
                >
                  <span className="font-mono">{z}%</span>
                  {zoom === z && <Check className="h-3.5 w-3.5 text-[var(--ide-accent)]" />}
                </button>
              ))}
            </div>
          )}
        </div>

        {divider}

        {/* Paragraph Style ("Teks normal") */}
        <div className="relative">
          <button
            type="button"
            disabled={!canEdit}
            onClick={() => toggle('style')}
            title="Gaya paragraf"
            className={`inline-flex h-[24px] min-w-[82px] items-center justify-between gap-1 rounded-[4px] px-1.5 text-[11px] font-medium ${
              !canEdit
                ? 'cursor-not-allowed text-[var(--ide-text-muted)] opacity-40'
                : 'text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]'
            }`}
          >
            <span className="truncate">{getCurrentBlockLabel()}</span>
            <ChevronDown className="h-3 w-3 shrink-0 opacity-60" />
          </button>
          {openPopover === 'style' && (
            <div className="absolute left-0 top-full z-50 mt-1 w-48 rounded-md border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] py-1 shadow-xl">
              {[
                { label: 'Teks normal', cls: 'text-xs', action: () => editor.chain().focus().setParagraph().run(), active: editor.isActive('paragraph') },
                { label: 'Judul (Title)', cls: 'text-lg font-bold', action: () => editor.chain().focus().setHeading({ level: 1 }).setFontSize('26pt').run(), active: false },
                { label: 'Subjudul', cls: 'text-xs font-medium text-[var(--ide-text-muted)]', action: () => editor.chain().focus().setParagraph().setFontSize('14pt').run(), active: false },
                { label: 'Heading 1', cls: 'text-base font-bold', action: () => editor.chain().focus().setHeading({ level: 1 }).run(), active: editor.isActive('heading', { level: 1 }) },
                { label: 'Heading 2', cls: 'text-sm font-semibold', action: () => editor.chain().focus().setHeading({ level: 2 }).run(), active: editor.isActive('heading', { level: 2 }) },
                { label: 'Heading 3', cls: 'text-[13px] font-semibold', action: () => editor.chain().focus().setHeading({ level: 3 }).run(), active: editor.isActive('heading', { level: 3 }) },
                { label: 'Heading 4', cls: 'text-xs font-semibold text-[var(--ide-text-secondary)]', action: () => editor.chain().focus().setHeading({ level: 4 }).run(), active: editor.isActive('heading', { level: 4 }) },
                { label: 'Kutipan', cls: 'text-xs italic text-[var(--ide-text-secondary)]', action: () => editor.chain().focus().toggleBlockquote().run(), active: editor.isActive('blockquote') },
                { label: 'Blok kode', cls: 'text-xs font-mono', action: () => editor.chain().focus().toggleCodeBlock().run(), active: editor.isActive('codeBlock') },
              ].map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => {
                    opt.action();
                    setOpenPopover(null);
                  }}
                  className="flex w-full items-center justify-between px-3 py-1.5 text-left text-[var(--ide-text)] hover:bg-[var(--ide-bg-hover)]"
                >
                  <span className={opt.cls}>{opt.label}</span>
                  {opt.active && <Check className="h-3.5 w-3.5 text-[var(--ide-accent)]" />}
                </button>
              ))}
            </div>
          )}
        </div>

        {divider}

        {/* Font Family ("Arial") */}
        <div className="relative">
          <button
            type="button"
            disabled={!canEdit}
            onClick={() => {
              setFontSearch('');
              toggle('font');
            }}
            title="Jenis font"
            className={`inline-flex h-[24px] w-[76px] items-center justify-between gap-1 rounded-[4px] px-1.5 text-[11px] font-medium ${
              !canEdit
                ? 'cursor-not-allowed text-[var(--ide-text-muted)] opacity-40'
                : 'text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]'
            }`}
          >
            <span className="truncate">{currentFontLabel}</span>
            <ChevronDown className="h-3 w-3 shrink-0 opacity-60" />
          </button>
          {openPopover === 'font' && (
            <div
              data-testid="font-family-menu"
              className="absolute left-0 top-full z-50 mt-1 flex w-64 flex-col overflow-hidden rounded-md border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] shadow-2xl"
            >
              <div className="border-b border-[var(--ide-border)] p-1.5 space-y-1">
                <div className="flex items-center justify-between px-1 text-[10px] text-[var(--ide-text-muted)]">
                  <span>Pilih Font</span>
                  <span className="font-mono">{FONT_FAMILIES.length} font</span>
                </div>
                <input
                  autoFocus
                  type="text"
                  value={fontSearch}
                  onChange={(e) => setFontSearch(e.target.value)}
                  placeholder="Cari font atau ketik nama font…"
                  className="h-7 w-full rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-2.5 text-xs text-[var(--ide-text)] outline-none placeholder:text-[var(--ide-text-muted)] focus:border-[var(--ide-accent)]"
                />
              </div>
              <div className="max-h-96 overflow-y-auto py-1">
                {(() => {
                  const q = fontSearch.trim();
                  const qLower = q.toLowerCase();
                  const filtered = FONT_FAMILIES.filter(
                    (f) => !q || f.label.toLowerCase().includes(qLower)
                  );
                  const hasExact =
                    Boolean(q) &&
                    FONT_FAMILIES.some((f) => f.label.toLowerCase() === qLower);
                  return (
                    <>
                      {filtered.map((f) => {
                        const isSelected = currentFontLabel === f.label;
                        return (
                          <button
                            key={f.label}
                            type="button"
                            onClick={() => {
                              ensureGoogleFontLoaded(f.label);
                              editor.chain().focus().setFontFamily(f.value).run();
                              setOpenPopover(null);
                            }}
                            className={`flex w-full items-center gap-2 px-3 py-1.5 text-left text-[12.5px] transition-colors hover:bg-[var(--ide-bg-hover)] ${
                              isSelected
                                ? 'bg-[var(--ide-bg-active)] text-[var(--ide-accent)]'
                                : 'text-[var(--ide-text)]'
                            }`}
                          >
                            <span className="inline-flex w-3.5 shrink-0 items-center justify-center text-[var(--ide-accent)]">
                              {isSelected && <Check className="h-3.5 w-3.5" />}
                            </span>
                            <span className="flex-1 truncate" style={{ fontFamily: f.value }}>
                              {f.label}
                            </span>
                          </button>
                        );
                      })}
                      {q && !hasExact && (
                        <button
                          type="button"
                          onClick={() => {
                            ensureGoogleFontLoaded(q);
                            const quoted = q.includes(' ') ? `"${q}"` : q;
                            editor.chain().focus().setFontFamily(`${quoted}, sans-serif`).run();
                            setOpenPopover(null);
                          }}
                          className="mt-1 flex w-full items-center gap-2 border-t border-[var(--ide-border)] px-3 py-1.5 text-left text-[12px] font-medium text-[var(--ide-accent)] hover:bg-[var(--ide-bg-hover)]"
                        >
                          <span>+ Pakai font &ldquo;{q}&rdquo;</span>
                        </button>
                      )}
                    </>
                  );
                })()}
              </div>
            </div>
          )}
        </div>

        {divider}

        {/* Font Size Stepper (- 11 + up to 1000) */}
        <div className="relative flex items-center">
          <button
            type="button"
            disabled={!canEdit}
            onClick={() => {
              const next = Math.max(1, currentFontSize - 1);
              editor.chain().focus().setFontSize(`${next}pt`).run();
            }}
            title="Perkecil ukuran font"
            className={btnCls(false, !canEdit)}
          >
            <Minus className="h-3 w-3" />
          </button>
          <button
            type="button"
            data-testid="font-size-trigger"
            disabled={!canEdit}
            onClick={() => {
              setCustomSizeInput(String(currentFontSize));
              toggle('size');
            }}
            title="Ukuran font (1–1000)"
            className={`inline-flex h-[22px] min-w-[32px] items-center justify-center rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-1 font-mono text-[11px] font-medium ${
              !canEdit
                ? 'text-[var(--ide-text-muted)] opacity-40'
                : 'text-[var(--ide-text)] hover:border-[var(--ide-border-strong)]'
            }`}
          >
            {currentFontSize}
          </button>
          <button
            type="button"
            disabled={!canEdit}
            onClick={() => {
              const next = Math.min(1000, currentFontSize + 1);
              editor.chain().focus().setFontSize(`${next}pt`).run();
            }}
            title="Perbesar ukuran font"
            className={btnCls(false, !canEdit)}
          >
            <span className="text-sm leading-none">+</span>
          </button>

          {openPopover === 'size' && (
            <div
              data-testid="font-size-menu"
              className="absolute left-0 top-full z-50 mt-1 flex w-28 flex-col overflow-hidden rounded-md border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] shadow-xl"
            >
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const parsed = parseInt(customSizeInput, 10);
                  if (Number.isFinite(parsed)) {
                    const clamped = Math.max(1, Math.min(1000, parsed));
                    editor.chain().focus().setFontSize(`${clamped}pt`).run();
                    setOpenPopover(null);
                  }
                }}
                className="border-b border-[var(--ide-border)] p-1.5"
              >
                <input
                  autoFocus
                  type="number"
                  min={1}
                  max={1000}
                  data-testid="font-size-custom-input"
                  value={customSizeInput}
                  onChange={(e) => setCustomSizeInput(e.target.value)}
                  placeholder="1–1000"
                  className="h-6 w-full rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-2 font-mono text-[11px] text-[var(--ide-text)] outline-none focus:border-[var(--ide-accent)]"
                />
              </form>
              <div className="max-h-64 overflow-y-auto py-1">
                {FONT_SIZES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    data-testid={`font-size-opt-${s}`}
                    data-size-active={currentFontSize === s ? 'true' : undefined}
                    onClick={() => {
                      editor.chain().focus().setFontSize(`${s}pt`).run();
                      setOpenPopover(null);
                    }}
                    className={`flex w-full items-center justify-between px-3 py-1 font-mono text-[11.5px] hover:bg-[var(--ide-bg-hover)] ${
                      currentFontSize === s
                        ? 'bg-[var(--ide-bg-active)] font-semibold text-[var(--ide-accent)]'
                        : 'text-[var(--ide-text)]'
                    }`}
                  >
                    <span>{s}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Bold, Italic, Underline, Text Color (A̲), Highlight */}
        <button
          type="button"
          disabled={!canEdit}
          onClick={() => editor.chain().focus().toggleBold().run()}
          title="Tebal (Ctrl+B)"
          className={btnCls(editor.isActive('bold'), !canEdit)}
        >
          <Bold className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          disabled={!canEdit}
          onClick={() => editor.chain().focus().toggleItalic().run()}
          title="Miring (Ctrl+I)"
          className={btnCls(editor.isActive('italic'), !canEdit)}
        >
          <Italic className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          disabled={!canEdit}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          title="Garis bawah (Ctrl+U)"
          className={btnCls(editor.isActive('underline'), !canEdit)}
        >
          <Underline className="h-3.5 w-3.5" />
        </button>

        <div className="relative">
          <button
            type="button"
            disabled={!canEdit}
            onClick={() => toggle('color')}
            title="Warna teks"
            className={btnCls(openPopover === 'color', !canEdit)}
          >
            <span className="flex flex-col items-center leading-none">
              <span className="text-[12.5px] font-bold">A</span>
              <span
                className="mt-0.5 h-[3px] w-3.5 rounded-[1px]"
                style={{ backgroundColor: currentColor }}
              />
            </span>
          </button>
          {openPopover === 'color' && (
            <div className="absolute left-0 top-full z-50 mt-1 w-52 rounded-md border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] p-2.5 shadow-xl">
              <div className="mb-1.5 text-[11px] font-medium text-[var(--ide-text-secondary)]">
                Warna teks
              </div>
              <div className="grid grid-cols-6 gap-1.5">
                {TEXT_COLOR_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => {
                      editor.chain().focus().setColor(hex).run();
                      setOpenPopover(null);
                    }}
                    className="h-6 w-6 rounded border border-[var(--ide-border-strong)] transition hover:scale-110"
                    style={{ backgroundColor: hex }}
                    title={hex}
                  />
                ))}
              </div>
              <div className="mt-2.5 flex items-center gap-1.5 border-t border-[var(--ide-border)] pt-2">
                <input
                  type="color"
                  value={customHex}
                  onChange={(e) => setCustomHex(e.target.value)}
                  className="h-6 w-7 cursor-pointer rounded border border-[var(--ide-border)] bg-transparent p-0"
                />
                <button
                  type="button"
                  onClick={() => {
                    editor.chain().focus().setColor(customHex).run();
                    setOpenPopover(null);
                  }}
                  className="flex-1 rounded bg-[var(--ide-bg-input)] px-2 py-1 font-mono text-[10.5px] font-medium text-[var(--ide-text)] hover:bg-[var(--ide-bg-hover)]"
                >
                  Apply {customHex}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    editor.chain().focus().unsetColor().run();
                    setOpenPopover(null);
                  }}
                  className="rounded px-1.5 py-1 text-[11px] text-[var(--ide-text-muted)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
                >
                  Reset
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="relative">
          <button
            type="button"
            disabled={!canEdit}
            onClick={() => toggle('highlight')}
            title="Warna sorotan"
            className={btnCls(Boolean(currentHighlight) || openPopover === 'highlight', !canEdit)}
          >
            <Highlighter className="h-3.5 w-3.5" />
          </button>
          {openPopover === 'highlight' && (
            <div className="absolute left-0 top-full z-50 mt-1 w-48 rounded-md border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] p-2.5 shadow-xl">
              <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium text-[var(--ide-text-secondary)]">
                <span>Sorotan</span>
                <button
                  type="button"
                  onClick={() => {
                    editor.chain().focus().unsetHighlight().run();
                    setOpenPopover(null);
                  }}
                  className="flex items-center gap-1 text-[var(--ide-text-muted)] hover:text-[var(--ide-text)]"
                >
                  <Eraser className="h-3 w-3" /> None
                </button>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {HIGHLIGHT_COLOR_SWATCHES.map((sw) => (
                  <button
                    key={sw.value}
                    type="button"
                    title={sw.label}
                    onClick={() => {
                      editor.chain().focus().setHighlight({ color: sw.value }).run();
                      setOpenPopover(null);
                    }}
                    className="h-6 w-6 rounded border border-[var(--ide-border-strong)] transition hover:scale-110"
                    style={{ backgroundColor: sw.value }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {divider}

        {/* Insert Link, Add Comment, Insert Image */}
        <button
          type="button"
          disabled={!canEdit}
          onClick={onOpenLink}
          title="Sisipkan link (Ctrl+K)"
          className={btnCls(editor.isActive('link'), !canEdit)}
        >
          <Link2 className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onAddComment}
          title="Tambahkan komentar (Ctrl+Alt+M)"
          className={btnCls(false, false)}
        >
          <MessageSquarePlus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          disabled={!canEdit}
          onClick={onOpenImage}
          title="Sisipkan gambar"
          className={btnCls(false, !canEdit)}
        >
          <ImageIcon className="h-3.5 w-3.5" />
        </button>

        {divider}

        {/* Alignment ▾, Line Spacing, Checklist ▾, Bullet List ▾, Numbered List ▾, Indent Decrease, Indent Increase, Clear Formatting */}
        <div className="relative">
          <button
            type="button"
            disabled={!canEdit}
            onClick={() => toggle('align')}
            title={activeBandAlign ? 'Geser teks Header/Footer (Kiri / Tengah / Kanan)' : 'Sejajarkan paragraf'}
            className={btnCls(openPopover === 'align', !canEdit)}
          >
            {getCurrentAlignIcon()}
            <ChevronDown className="ml-0.5 h-2.5 w-2.5 opacity-60" />
          </button>
          {openPopover === 'align' && (
            <div className="absolute left-0 top-full z-50 mt-1 flex gap-1 rounded-md border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] p-1.5 shadow-xl">
              {(
                [
                  { id: 'left', label: 'Rata kiri', icon: <AlignLeft className="h-4 w-4" /> },
                  { id: 'center', label: 'Tengah', icon: <AlignCenter className="h-4 w-4" /> },
                  { id: 'right', label: 'Rata kanan', icon: <AlignRight className="h-4 w-4" /> },
                  { id: 'justify', label: 'Rata kiri-kanan', icon: <AlignJustify className="h-4 w-4" /> },
                ] as const
              ).map((a) => (
                <button
                  key={a.id}
                  type="button"
                  title={a.label}
                  onClick={() => {
                    if (activeBandAlign && onAlignActiveBand && a.id !== 'justify') {
                      onAlignActiveBand(a.id);
                    } else {
                      editor.chain().focus().setTextAlign(a.id).run();
                    }
                    setOpenPopover(null);
                  }}
                  className={btnCls(
                    activeBandAlign ? activeBandAlign === a.id : editor.isActive({ textAlign: a.id })
                  )}
                >
                  {a.icon}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="relative">
          <button
            type="button"
            disabled={!canEdit}
            onClick={() => toggle('spacing')}
            title="Spasi baris & paragraf"
            className={btnCls(openPopover === 'spacing', !canEdit)}
          >
            <svg viewBox="0 0 18 16" fill="none" className="h-3.5 w-4" aria-hidden="true">
              <path d="M4 2.5v11M4 2.5L2.3 4.2M4 2.5l1.7 1.7M4 13.5l-1.7-1.7M4 13.5l1.7-1.7M8.5 4h7M8.5 8h7M8.5 12h7" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          {openPopover === 'spacing' && (
            <div className="absolute left-0 top-full z-50 mt-1 w-48 rounded-md border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] py-1 shadow-xl">
              <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--ide-text-muted)]">
                Spasi baris
              </div>
              {LINE_HEIGHTS.map((lh) => (
                <button
                  key={lh.value}
                  type="button"
                  onClick={() => {
                    editor.chain().focus().setBlockLineHeight(lh.value).run();
                    setOpenPopover(null);
                  }}
                  className="flex w-full items-center justify-between px-3 py-1.5 text-[11.5px] text-[var(--ide-text)] hover:bg-[var(--ide-bg-hover)]"
                >
                  <span>{lh.label}</span>
                  {editor.getAttributes('paragraph').lineHeight === lh.value && (
                    <Check className="h-3.5 w-3.5 text-[var(--ide-accent)]" />
                  )}
                </button>
              ))}
              <div className="my-1 border-t border-[var(--ide-border)]" />
              <button
                type="button"
                onClick={() => {
                  editor.chain().focus().setSpaceAfter('14pt').run();
                  setOpenPopover(null);
                }}
                className="block w-full px-3 py-1.5 text-left text-[11.5px] text-[var(--ide-text)] hover:bg-[var(--ide-bg-hover)]"
              >
                Tambah spasi setelah paragraf
              </button>
              <button
                type="button"
                onClick={() => {
                  editor.chain().focus().setSpaceAfter('0pt').run();
                  setOpenPopover(null);
                }}
                className="block w-full px-3 py-1.5 text-left text-[11.5px] text-[var(--ide-text)] hover:bg-[var(--ide-bg-hover)]"
              >
                Hapus spasi setelah paragraf
              </button>
            </div>
          )}
        </div>

        {/* Checklist + dropdown chevron */}
        <div className="relative flex items-center">
          <button
            type="button"
            disabled={!canEdit}
            onClick={() => editor.chain().focus().toggleTaskList().run()}
            title="Daftar periksa (Checklist)"
            className={btnCls(editor.isActive('taskList'), !canEdit)}
          >
            <CheckSquare className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={!canEdit}
            onClick={() => toggle('taskList')}
            title="Opsi daftar periksa"
            className="inline-flex h-[24px] w-3.5 items-center justify-center rounded-[3px] text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)]"
          >
            <ChevronDown className="h-2.5 w-2.5 opacity-60" />
          </button>
          {openPopover === 'taskList' && (
            <div className="absolute left-0 top-full z-50 mt-1 w-40 rounded-md border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] py-1 shadow-xl">
              <button
                type="button"
                onClick={() => {
                  editor.chain().focus().toggleTaskList().run();
                  setOpenPopover(null);
                }}
                className="block w-full px-3 py-1.5 text-left text-[11.5px] text-[var(--ide-text)] hover:bg-[var(--ide-bg-hover)]"
              >
                Kotak centang standar
              </button>
            </div>
          )}
        </div>

        {/* Bulleted list + dropdown chevron */}
        <div className="relative flex items-center">
          <button
            type="button"
            disabled={!canEdit}
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            title="Daftar berbutir"
            className={btnCls(editor.isActive('bulletList'), !canEdit)}
          >
            <List className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={!canEdit}
            onClick={() => toggle('bulletList')}
            title="Opsi daftar berbutir"
            className="inline-flex h-[24px] w-3.5 items-center justify-center rounded-[3px] text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)]"
          >
            <ChevronDown className="h-2.5 w-2.5 opacity-60" />
          </button>
          {openPopover === 'bulletList' && (
            <div className="absolute left-0 top-full z-50 mt-1 w-36 rounded-md border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] py-1 shadow-xl">
              <button
                type="button"
                onClick={() => {
                  editor.chain().focus().toggleBulletList().run();
                  setOpenPopover(null);
                }}
                className="block w-full px-3 py-1.5 text-left text-[11.5px] text-[var(--ide-text)] hover:bg-[var(--ide-bg-hover)]"
              >
                • Poin bulat
              </button>
            </div>
          )}
        </div>

        {/* Numbered list + dropdown chevron */}
        <div className="relative flex items-center">
          <button
            type="button"
            disabled={!canEdit}
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
            title="Daftar bernomor"
            className={btnCls(editor.isActive('orderedList'), !canEdit)}
          >
            <ListOrdered className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={!canEdit}
            onClick={() => toggle('orderedList')}
            title="Opsi daftar bernomor"
            className="inline-flex h-[24px] w-3.5 items-center justify-center rounded-[3px] text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)]"
          >
            <ChevronDown className="h-2.5 w-2.5 opacity-60" />
          </button>
          {openPopover === 'orderedList' && (
            <div
              data-testid="ordered-list-format-menu"
              className="absolute right-0 top-full z-50 mt-1 w-44 rounded-md border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] py-1 shadow-xl"
            >
              {ORDERED_LIST_FORMAT_OPTIONS.map((opt) => {
                const activeType = editor.isActive('orderedList')
                  ? editor.getAttributes('orderedList')?.type || '1'
                  : null;
                return (
                  <button
                    key={opt.type}
                    type="button"
                    data-testid={`ordered-list-fmt-${opt.type}`}
                    onClick={() => {
                      const chain = editor.chain().focus();
                      if (!editor.isActive('orderedList')) {
                        chain.toggleOrderedList();
                      }
                      chain.updateAttributes('orderedList', { type: opt.type }).run();
                      setOpenPopover(null);
                    }}
                    className={`flex w-full items-center justify-between px-3 py-1.5 text-left text-[11.5px] hover:bg-[var(--ide-bg-hover)] ${
                      activeType === opt.type
                        ? 'font-semibold text-[var(--ide-accent)]'
                        : 'text-[var(--ide-text)]'
                    }`}
                  >
                    <span className="font-mono">{opt.label}</span>
                    <span className="text-[10px] text-[var(--ide-text-muted)]">{opt.desc}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <button
          type="button"
          disabled={!canEdit}
          onClick={() => {
            if (editor.isActive('bulletList') || editor.isActive('orderedList')) {
              editor.chain().focus().liftListItem('listItem').run();
            } else if (editor.isActive('taskList')) {
              editor.chain().focus().liftListItem('taskItem').run();
            } else {
              editor.chain().focus().decreaseIndent().run();
            }
          }}
          title="Kurangi indentasi (Shift+Tab)"
          className={btnCls(false, !canEdit)}
        >
          <IndentDecrease className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          disabled={!canEdit}
          onClick={() => {
            if (editor.isActive('bulletList') || editor.isActive('orderedList')) {
              editor.chain().focus().sinkListItem('listItem').run();
            } else if (editor.isActive('taskList')) {
              editor.chain().focus().sinkListItem('taskItem').run();
            } else {
              editor.chain().focus().increaseIndent().run();
            }
          }}
          title="Tambah indentasi (Tab)"
          className={btnCls(false, !canEdit)}
        >
          <IndentIncrease className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          disabled={!canEdit}
          onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}
          title="Hapus pemformatan (Ctrl+\)"
          className={btnCls(false, !canEdit)}
        >
          <RemoveFormatting className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Contextual Table Sub-Bar */}
      {canEdit && inTable && (
        <div className="mx-auto mt-1 flex max-w-[1440px] flex-wrap items-center gap-1 border-t border-[var(--ide-border)] pt-1 text-[11px]">
          <span className="mr-1 rounded bg-[var(--ide-bg-active)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--ide-accent)]">
            TABLE
          </span>
          <button
            type="button"
            onClick={() => editor.chain().focus().addRowBefore().run()}
            className="rounded px-2 py-0.5 text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
          >
            + Row Above
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().addRowAfter().run()}
            className="rounded px-2 py-0.5 text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
          >
            + Row Below
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().addColumnBefore().run()}
            className="rounded px-2 py-0.5 text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
          >
            + Col Left
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().addColumnAfter().run()}
            className="rounded px-2 py-0.5 text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
          >
            + Col Right
          </button>
          {divider}
          <button
            type="button"
            onClick={() => editor.chain().focus().deleteRow().run()}
            className="rounded px-2 py-0.5 text-[var(--ide-text-secondary)] hover:bg-red-500/15 hover:text-red-400"
          >
            Delete Row
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().deleteColumn().run()}
            className="rounded px-2 py-0.5 text-[var(--ide-text-secondary)] hover:bg-red-500/15 hover:text-red-400"
          >
            Delete Col
          </button>
          {divider}
          <button
            type="button"
            disabled={!editor.can().mergeCells()}
            onClick={() => editor.chain().focus().mergeCells().run()}
            className="rounded px-2 py-0.5 text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)] disabled:opacity-35"
          >
            Merge
          </button>
          <button
            type="button"
            disabled={!editor.can().splitCell()}
            onClick={() => editor.chain().focus().splitCell().run()}
            className="rounded px-2 py-0.5 text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)] disabled:opacity-35"
          >
            Split
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleHeaderRow().run()}
            className="rounded px-2 py-0.5 text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
          >
            Header Row
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => toggle('cellBg')}
              className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
            >
              <PaintBucket className="h-3 w-3" /> Cell Fill
            </button>
            {openPopover === 'cellBg' && (
              <div className="absolute left-0 top-full z-50 mt-1 flex gap-1.5 rounded-md border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] p-2 shadow-xl">
                {CELL_BG_SWATCHES.map((sw) => (
                  <button
                    key={sw.label}
                    type="button"
                    title={sw.label}
                    onClick={() => {
                      editor.chain().focus().setCellAttribute('backgroundColor', sw.value || null).run();
                      setOpenPopover(null);
                    }}
                    className="h-5 w-5 rounded border border-[var(--ide-border-strong)] transition hover:scale-110"
                    style={{ backgroundColor: sw.value || '#FFFFFF' }}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Contextual Image Sub-Bar */}
      {canEdit && onImage && (
        <div className="mx-auto mt-1 flex max-w-[1440px] flex-wrap items-center gap-1 border-t border-[var(--ide-border)] pt-1 text-[11px]">
          <span className="mr-1 rounded bg-[var(--ide-bg-active)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--ide-accent)]">
            IMAGE
          </span>
          {(['left', 'center', 'right'] as const).map((al) => (
            <button
              key={al}
              type="button"
              onClick={() => editor.chain().focus().updateAttributes('image', { align: al }).run()}
              className={`rounded px-2 py-0.5 capitalize ${
                (imageAttrs.align || 'center') === al
                  ? 'bg-[var(--ide-bg-active)] text-[var(--ide-accent)]'
                  : 'text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)]'
              }`}
            >
              Align {al}
            </button>
          ))}
          {divider}
          {(['25%', '50%', '75%', '100%'] as const).map((pct) => (
            <button
              key={pct}
              type="button"
              onClick={() => editor.chain().focus().updateAttributes('image', { widthPct: pct }).run()}
              className={`rounded px-2 py-0.5 font-mono ${
                (imageAttrs.widthPct || '75%') === pct
                  ? 'bg-[var(--ide-bg-active)] text-[var(--ide-accent)]'
                  : 'text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)]'
              }`}
            >
              {pct}
            </button>
          ))}
          <button
            type="button"
            onClick={() => editor.chain().focus().deleteSelection().run()}
            className="ml-auto inline-flex items-center gap-1 rounded px-2 py-0.5 text-red-400 hover:bg-red-500/15"
          >
            <Trash2 className="h-3 w-3" /> Remove Image
          </button>
        </div>
      )}
    </div>
  );
};
