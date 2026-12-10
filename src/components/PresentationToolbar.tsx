import React, { useEffect, useRef, useState } from 'react';
import type { Editor } from '@tiptap/react';
import type { JSONContent } from '@tiptap/core';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  ChevronDown,
  GripVertical,
  Heading2,
  Image as ImageIcon,
  Italic,
  Link2,
  List,
  ListOrdered,
  MessageSquarePlus,
  MousePointer,
  PaintRoller,
  Play,
  Plus,
  Printer,
  Redo2,
  RemoveFormatting,
  Search,
  Square,
  Strikethrough,
  Table2,
  Type,
  Underline,
  Undo2,
  ZoomIn,
} from 'lucide-react';
import {
  SLIDE_DRAG_ELEMENT_MIME,
  type SlideDraggableElementKind,
} from './SlideInteractiveOverlay';
import {
  FONT_FAMILIES,
  FONT_SIZES,
  PAGE_COLOR_OPTIONS,
  TEXT_COLOR_SWATCHES,
  ZOOM_LEVELS,
  ensureGoogleFontLoaded,
} from '../constants/editor';
import type { EditorMode, PageSetup, PresentationMeta } from '../types/document';
import { AnimatedTableGridPicker } from './AnimatedTableGridPicker';
import { SLIDE_TRANSITION_OPTIONS } from './SlidePreviewRenderer';

interface PresentationToolbarProps {
  editor: Editor | null;
  editorTick: number;
  mode: EditorMode;
  canDownload: boolean;
  pageSetup: PageSetup;
  presentationMeta?: PresentationMeta;
  zoom: number;
  canUndo?: boolean;
  canRedo?: boolean;
  formatPainterActive?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
  onChangeZoom: (z: number) => void;
  onPrint: () => void;
  onOpenFind?: () => void;
  onToggleFormatPainter?: () => void;
  onAddComment?: () => void;
  onAddNewSlide: () => void;
  onDuplicateSlide: () => void;
  onApplySlideLayout: (layout: 'blank' | 'title' | 'title-bullets' | 'two-card') => void;
  onUpdatePageSetup: (next: PageSetup) => void;
  onUpdatePresentationMeta: (next: PresentationMeta) => void;
  onStartSlideshow: () => void;
  onOpenImage: () => void;
  onOpenLink: () => void;
  activeTool?: 'select' | 'text';
  onChangeActiveTool?: (tool: 'select' | 'text') => void;
  onQuickInsertSlideElement?: (kind: SlideDraggableElementKind) => void;
}

type PptMenuKey =
  | 'newSlide'
  | 'zoom'
  | 'shapes'
  | 'line'
  | 'bg'
  | 'layout'
  | 'transition'
  | 'font'
  | 'size'
  | 'color'
  | 'table'
  | null;

export const PresentationToolbar: React.FC<PresentationToolbarProps> = ({
  editor,
  editorTick: _editorTick,
  mode,
  canDownload,
  pageSetup,
  presentationMeta,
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
  onAddComment,
  onAddNewSlide,
  onDuplicateSlide,
  onApplySlideLayout,
  onUpdatePageSetup,
  onUpdatePresentationMeta,
  onStartSlideshow,
  onOpenImage,
  onOpenLink,
  activeTool: controlledTool,
  onChangeActiveTool,
  onQuickInsertSlideElement,
}) => {
  const [openMenu, setOpenMenu] = useState<PptMenuKey>(null);
  const [internalTool, setInternalTool] = useState<'select' | 'text'>('select');
  const activeTool = controlledTool ?? internalTool;
  const setActiveTool = (next: 'select' | 'text') => {
    setInternalTool(next);
    onChangeActiveTool?.(next);
  };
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

  const canEdit = mode === 'editing' && Boolean(editor);
  const ratio = presentationMeta?.aspectRatio || '16:9';
  const transition = presentationMeta?.transition || 'fade';

  const toggle = (k: PptMenuKey) => setOpenMenu((p) => (p === k ? null : k));

  const btnCls = (active = false, disabled = false) =>
    `inline-flex h-[24px] min-w-[22px] shrink-0 items-center justify-center gap-0.5 rounded-[4px] px-1 text-[11px] font-medium transition-colors ${
      disabled
        ? 'cursor-not-allowed opacity-35'
        : active
        ? 'bg-[var(--ide-bg-active)] text-[var(--ide-accent)]'
        : 'text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]'
    }`;

  const divider = <span className="mx-0.5 h-4 w-px shrink-0 bg-[var(--ide-border)]" />;

  const activeTextStyle = editor?.getAttributes('textStyle') || {};
  const activeFontSize = activeTextStyle.fontSize
    ? String(activeTextStyle.fontSize).replace(/pt|px/gi, '')
    : '14';
  const activeFontLabel =
    FONT_FAMILIES.find((f) => activeTextStyle.fontFamily && activeTextStyle.fontFamily.includes(f.label))?.label ||
    'Arial';

  const setAspectRatio = (next: '16:9' | '4:3') => {
    onUpdatePresentationMeta({ ...presentationMeta, aspectRatio: next });
    onUpdatePageSetup({
      ...pageSetup,
      paperSize: 'custom',
      orientation: 'landscape',
      customSize:
        next === '16:9'
          ? { widthIn: 10, heightIn: 5.625, unit: 'in' }
          : { widthIn: 10, heightIn: 7.5, unit: 'in' },
    });
  };

  return (
    <div
      ref={toolbarRef}
      data-testid="presentation-toolbar"
      className="no-print relative z-30 select-none border-b border-[var(--ide-border)] bg-[var(--ide-bg-sidebar)] px-2.5 py-1"
    >
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-0.5 whitespace-nowrap">
        {/* Search, + New Slide ▾, Sparkle Slide template */}
        <button type="button" onClick={onOpenFind} title="Cari dalam slide (Ctrl+F)" className={btnCls()}>
          <Search className="h-3.5 w-3.5" />
        </button>

        <div className="relative flex items-center">
          <button
            type="button"
            disabled={!canEdit}
            data-testid="ppt-new-slide-btn"
            onClick={onAddNewSlide}
            title="Slide baru (Ctrl+Enter)"
            className={btnCls(false, !canEdit)}
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={!canEdit}
            onClick={() => toggle('newSlide')}
            title="Pilih tata letak slide baru"
            className="inline-flex h-[24px] w-3.5 items-center justify-center rounded-[3px] text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)]"
          >
            <ChevronDown className="h-2.5 w-2.5 opacity-60" />
          </button>
          {openMenu === 'newSlide' && (
            <div className="absolute left-0 top-full z-50 mt-1 w-48 rounded-md border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] py-1 shadow-xl">
              <button
                type="button"
                onClick={() => {
                  onAddNewSlide();
                  setOpenMenu(null);
                }}
                className="block w-full px-3 py-1.5 text-left text-[11.5px] font-medium text-[var(--ide-text)] hover:bg-[var(--ide-bg-hover)]"
              >
                + Slide Baru (Kosong)
              </button>
              <button
                type="button"
                onClick={() => {
                  onDuplicateSlide();
                  setOpenMenu(null);
                }}
                className="block w-full px-3 py-1.5 text-left text-[11.5px] text-[var(--ide-text)] hover:bg-[var(--ide-bg-hover)]"
              >
                Duplikat Slide Terakhir
              </button>
              <div className="my-1 border-t border-[var(--ide-border)]" />
              <button
                type="button"
                onClick={() => {
                  onAddNewSlide();
                  onApplySlideLayout('title');
                  setOpenMenu(null);
                }}
                className="block w-full px-3 py-1.5 text-left text-[11.5px] text-[var(--ide-text)] hover:bg-[var(--ide-bg-hover)]"
              >
                Slide Judul & Subjudul
              </button>
              <button
                type="button"
                onClick={() => {
                  onAddNewSlide();
                  onApplySlideLayout('title-bullets');
                  setOpenMenu(null);
                }}
                className="block w-full px-3 py-1.5 text-left text-[11.5px] text-[var(--ide-text)] hover:bg-[var(--ide-bg-hover)]"
              >
                Slide Judul & Poin
              </button>
            </div>
          )}
        </div>

        {/* Slide card + sparkle icon */}
        <button
          type="button"
          disabled={!canEdit}
          onClick={() => onApplySlideLayout('two-card')}
          title="Tambahkan tata letak kartu sorotan"
          className={btnCls(false, !canEdit)}
        >
          <svg viewBox="0 0 18 16" fill="none" className="h-3.5 w-4" aria-hidden="true">
            <rect x="2" y="3.5" width="12" height="9.5" rx="1.2" stroke="currentColor" strokeWidth="1.25" />
            <path d="M13.5 1.5l.6 1.5 1.5.6-1.5.6-.6 1.5-.6-1.5-1.5-.6 1.5-.6.6-1.5z" fill="currentColor" />
          </svg>
        </button>

        {divider}

        {/* Undo, Redo, Print, Paint Format, Zoom ("Paskan ▾") */}
        <button type="button" disabled={!canEdit || !canUndo} onClick={onUndo} title="Urungkan (Ctrl+Z)" className={btnCls(false, !canEdit || !canUndo)}>
          <Undo2 className="h-3.5 w-3.5" />
        </button>
        <button type="button" disabled={!canEdit || !canRedo} onClick={onRedo} title="Ulangi (Ctrl+Y)" className={btnCls(false, !canEdit || !canRedo)}>
          <Redo2 className="h-3.5 w-3.5" />
        </button>
        <button type="button" disabled={!canDownload} onClick={onPrint} title="Cetak slide" className={btnCls(false, !canDownload)}>
          <Printer className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          disabled={!canEdit}
          onClick={onToggleFormatPainter}
          title="Salin format"
          className={btnCls(Boolean(formatPainterActive), !canEdit)}
        >
          <PaintRoller className="h-3.5 w-3.5" />
        </button>

        <div className="relative">
          <button type="button" onClick={() => toggle('zoom')} title="Zoom slide" className={btnCls(openMenu === 'zoom')}>
            <ZoomIn className="h-3.5 w-3.5" />
            <span className="text-[11px]">{zoom === 100 ? 'Paskan' : `${zoom}%`}</span>
            <ChevronDown className="h-2.5 w-2.5 opacity-60" />
          </button>
          {openMenu === 'zoom' && (
            <div className="absolute left-0 top-full z-50 mt-1 w-28 rounded-md border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] py-1 shadow-xl">
              <button
                type="button"
                onClick={() => {
                  onChangeZoom(100);
                  setOpenMenu(null);
                }}
                className="block w-full px-3 py-1.5 text-left text-[11.5px] font-medium text-[var(--ide-text)] hover:bg-[var(--ide-bg-hover)]"
              >
                Paskan (100%)
              </button>
              <div className="my-1 border-t border-[var(--ide-border)]" />
              {ZOOM_LEVELS.map((z) => (
                <button
                  key={z}
                  type="button"
                  onClick={() => {
                    onChangeZoom(z);
                    setOpenMenu(null);
                  }}
                  className="block w-full px-3 py-1 text-left font-mono text-[11px] text-[var(--ide-text)] hover:bg-[var(--ide-bg-hover)]"
                >
                  {z}%
                </button>
              ))}
            </div>
          )}
        </div>

        {divider}

        {/* Select & Drag/Resize Cursor, Text Box (Tт), Shapes & Objects (○□), Line (╲▾), Add Comment */}
        <button
          type="button"
          data-testid="ppt-tool-select"
          onClick={() => setActiveTool('select')}
          title="Pilih, Seret & Ubah Ukuran Elemen"
          className={btnCls(activeTool === 'select')}
        >
          <MousePointer className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          data-testid="ppt-tool-text"
          disabled={!canEdit}
          onClick={() => {
            setActiveTool('text');
            editor?.chain().focus().run();
          }}
          title="Ketik & Format Teks Slide"
          className={btnCls(activeTool === 'text', !canEdit)}
        >
          <svg viewBox="0 0 18 16" fill="none" className="h-3.5 w-4" aria-hidden="true">
            <path d="M2.5 3.5h8M6.5 3.5v9M11.5 7.5h4.5M13.75 7.5v5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>

        {/* Overlapping circle + square (Shapes / Image / Table / Objects) */}
        <div className="relative">
          <button
            type="button"
            disabled={!canEdit}
            onClick={() => toggle('shapes')}
            title="Bentuk, Gambar & Elemen Slide"
            className={btnCls(openMenu === 'shapes', !canEdit)}
          >
            <svg viewBox="0 0 18 16" fill="none" className="h-3.5 w-4" aria-hidden="true">
              <circle cx="6.5" cy="7" r="4" stroke="currentColor" strokeWidth="1.3" />
              <rect x="7.5" y="6.5" width="7" height="7" rx="0.8" fill="var(--ide-bg-sidebar)" stroke="currentColor" strokeWidth="1.3" />
            </svg>
          </button>
          {openMenu === 'shapes' && (
            <div className="absolute left-0 top-full z-50 mt-1 w-48 rounded-md border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] py-1 shadow-xl">
              <button
                type="button"
                onClick={() => {
                  setOpenMenu(null);
                  onOpenImage();
                }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-[11.5px] text-[var(--ide-text)] hover:bg-[var(--ide-bg-hover)]"
              >
                <ImageIcon className="h-3.5 w-3.5" /> Sisipkan Gambar…
              </button>
              <button
                type="button"
                onClick={() => toggle('table')}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-[11.5px] text-[var(--ide-text)] hover:bg-[var(--ide-bg-hover)]"
              >
                <Table2 className="h-3.5 w-3.5" /> Sisipkan Tabel…
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpenMenu(null);
                  onOpenLink();
                }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-[11.5px] text-[var(--ide-text)] hover:bg-[var(--ide-bg-hover)]"
              >
                <Link2 className="h-3.5 w-3.5" /> Sisipkan Tautan…
              </button>
              <div className="my-1 border-t border-[var(--ide-border)]" />
              {(['info', 'tip', 'warning', 'note'] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => {
                    editor?.chain().focus().toggleCallout(v).run();
                    setOpenMenu(null);
                  }}
                  className="block w-full px-3 py-1.5 text-left text-[11.5px] capitalize text-[var(--ide-text)] hover:bg-[var(--ide-bg-hover)]"
                >
                  Kartu Bentuk ({v})
                </button>
              ))}
            </div>
          )}
          {openMenu === 'table' && (
            <div className="table-picker-popover absolute left-0 top-full z-50 mt-1 w-[286px] rounded-md border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] p-3 shadow-2xl">
              <AnimatedTableGridPicker
                onInsert={(rows, cols, withHeaderRow) => {
                  editor?.chain().focus().insertTable({ rows, cols, withHeaderRow }).run();
                  setOpenMenu(null);
                }}
              />
            </div>
          )}
        </div>

        {/* Line Tool */}
        <div className="relative flex items-center">
          <button
            type="button"
            disabled={!canEdit}
            onClick={() => editor?.chain().focus().setHorizontalRule().run()}
            title="Sisipkan garis"
            className={btnCls(false, !canEdit)}
          >
            <svg viewBox="0 0 16 16" fill="none" className="h-3.5 w-3.5" aria-hidden="true">
              <circle cx="4" cy="4" r="1.4" fill="currentColor" />
              <circle cx="12" cy="12" r="1.4" fill="currentColor" />
              <path d="M4.8 4.8l6.4 6.4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
          </button>
          <button
            type="button"
            disabled={!canEdit}
            onClick={() => toggle('line')}
            title="Pilih tipe garis"
            className="inline-flex h-[24px] w-3.5 items-center justify-center rounded-[3px] text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)]"
          >
            <ChevronDown className="h-2.5 w-2.5 opacity-60" />
          </button>
          {openMenu === 'line' && (
            <div className="absolute left-0 top-full z-50 mt-1 w-40 rounded-md border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] py-1 shadow-xl">
              <button
                type="button"
                onClick={() => {
                  editor?.chain().focus().setHorizontalRule().run();
                  setOpenMenu(null);
                }}
                className="block w-full px-3 py-1.5 text-left text-[11.5px] text-[var(--ide-text)] hover:bg-[var(--ide-bg-hover)]"
              >
                Garis pemisah datar
              </button>
              <button
                type="button"
                onClick={() => {
                  onAddNewSlide();
                  setOpenMenu(null);
                }}
                className="block w-full px-3 py-1.5 text-left text-[11.5px] text-[var(--ide-text)] hover:bg-[var(--ide-bg-hover)]"
              >
                Pemisah Slide Baru
              </button>
            </div>
          )}
        </div>

        <button type="button" onClick={onAddComment} title="Tambahkan komentar" className={btnCls()}>
          <MessageSquarePlus className="h-3.5 w-3.5" />
        </button>

        {divider}

        {/* Latar belakang | Tata letak | Tema | Transisi */}
        <div className="relative">
          <button
            type="button"
            disabled={!canEdit}
            onClick={() => toggle('bg')}
            title="Latar belakang slide"
            className={btnCls(openMenu === 'bg', !canEdit)}
          >
            <span>Latar belakang</span>
          </button>
          {openMenu === 'bg' && (
            <div className="absolute left-0 top-full z-50 mt-1 flex w-48 flex-wrap gap-1.5 rounded-md border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] p-2.5 shadow-xl">
              {[
                ...PAGE_COLOR_OPTIONS,
                { label: 'Dark Slate', value: '#1E293B' },
                { label: 'Midnight Navy', value: '#0F172A' },
              ].map((sw) => (
                <button
                  key={sw.value}
                  type="button"
                  title={sw.label}
                  onClick={() => {
                    onUpdatePageSetup({ ...pageSetup, pageColor: sw.value });
                    setOpenMenu(null);
                  }}
                  className="h-6 w-6 rounded border border-[var(--ide-border-strong)]"
                  style={{ backgroundColor: sw.value }}
                />
              ))}
            </div>
          )}
        </div>

        {divider}

        <div className="relative">
          <button
            type="button"
            disabled={!canEdit}
            onClick={() => toggle('layout')}
            title="Tata letak slide"
            className={btnCls(openMenu === 'layout', !canEdit)}
          >
            <span>Tata letak</span>
          </button>
          {openMenu === 'layout' && (
            <div className="absolute left-0 top-full z-50 mt-1 w-48 rounded-md border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] py-1 shadow-xl">
              {(
                [
                  { id: 'blank', label: 'Polos (Kosong)' },
                  { id: 'title', label: 'Judul & Subjudul' },
                  { id: 'title-bullets', label: 'Judul & Daftar Poin' },
                  { id: 'two-card', label: 'Kartu Sorotan' },
                ] as const
              ).map((ly) => (
                <button
                  key={ly.id}
                  type="button"
                  onClick={() => {
                    onApplySlideLayout(ly.id);
                    setOpenMenu(null);
                  }}
                  className="block w-full px-3 py-1.5 text-left text-[11.5px] text-[var(--ide-text)] hover:bg-[var(--ide-bg-hover)]"
                >
                  {ly.label}
                </button>
              ))}
              <div className="my-1 border-t border-[var(--ide-border)]" />
              <button
                type="button"
                onClick={() => {
                  setAspectRatio(ratio === '16:9' ? '4:3' : '16:9');
                  setOpenMenu(null);
                }}
                className="block w-full px-3 py-1.5 text-left text-[11.5px] text-[var(--ide-text)] hover:bg-[var(--ide-bg-hover)]"
              >
                Rasio Layar ({ratio === '16:9' ? 'Ganti ke 4:3' : 'Ganti ke 16:9'})
              </button>
            </div>
          )}
        </div>

        {divider}

        <div className="relative">
          <button
            type="button"
            disabled={!canEdit}
            onClick={() => toggle('transition')}
            title="Transisi slide"
            className={btnCls(openMenu === 'transition', !canEdit)}
          >
            <span>Transisi</span>
          </button>
          {openMenu === 'transition' && (
            <div className="absolute left-0 top-full z-50 mt-1 w-48 rounded-md border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] py-1 shadow-xl">
              {SLIDE_TRANSITION_OPTIONS.map((tr) => (
                <button
                  key={tr.id}
                  type="button"
                  onClick={() => {
                    onUpdatePresentationMeta({ ...presentationMeta, transition: tr.id });
                    setOpenMenu(null);
                  }}
                  className="flex w-full items-center justify-between px-3 py-1.5 text-left text-[11.5px] text-[var(--ide-text)] hover:bg-[var(--ide-bg-hover)]"
                >
                  <span>{tr.label}</span>
                  {transition === tr.id && <span className="text-[var(--ide-accent)]">✓</span>}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Play Action pinned cleanly on Row 1 right */}
        <button
          type="button"
          data-testid="ppt-present-btn"
          onClick={onStartSlideshow}
          title="Mulai Slideshow (F5)"
          className="ml-auto inline-flex h-[24px] shrink-0 items-center gap-1 rounded-[4px] bg-[var(--ide-accent)] px-3 text-[11px] font-semibold text-white transition hover:bg-[var(--ide-accent-hover)]"
        >
          <Play className="h-2.5 w-2.5 fill-current" /> Play
        </button>
      </div>

      {/* Row 2: Dedicated Drag-and-Drop Slide Elements Tray (zero clipping, clear hint) */}
      {canEdit && (
        <div
          data-testid="ppt-drag-palette"
          className="mx-auto mt-1 flex max-w-[1440px] flex-wrap items-center justify-between gap-2 border-t border-[var(--ide-border)] pt-1"
        >
          <div className="flex flex-wrap items-center gap-1">
            <span className="mr-1 text-[10px] font-medium uppercase tracking-wider text-[var(--ide-text-muted)]">
              Seret ke Slide:
            </span>
            {(
              [
                { kind: 'text', label: 'Teks', icon: <Type className="h-3 w-3" /> },
                { kind: 'heading', label: 'Judul', icon: <Heading2 className="h-3 w-3" /> },
                { kind: 'card', label: 'Kartu', icon: <Square className="h-3 w-3" /> },
                { kind: 'list', label: 'Poin', icon: <List className="h-3 w-3" /> },
                { kind: 'table', label: 'Tabel', icon: <Table2 className="h-3 w-3" /> },
                { kind: 'image', label: 'Gambar', icon: <ImageIcon className="h-3 w-3" /> },
              ] as const
            ).map((item) => (
              <button
                key={item.kind}
                type="button"
                draggable
                data-testid={`ppt-drag-chip-${item.kind}`}
                onDragStart={(e) => {
                  e.dataTransfer.setData(SLIDE_DRAG_ELEMENT_MIME, item.kind);
                  e.dataTransfer.effectAllowed = 'copy';
                }}
                onClick={() => {
                  if (item.kind === 'image') {
                    onOpenImage();
                  } else {
                    onQuickInsertSlideElement?.(item.kind);
                  }
                }}
                title={`Tarik ke kanvas slide (Drag & Drop) atau klik untuk menambah ${item.label}`}
                className="inline-flex h-[22px] shrink-0 cursor-grab items-center gap-1 rounded-[4px] border border-[var(--ide-border)] bg-[var(--ide-bg-app)] px-2 text-[10.5px] font-medium text-[var(--ide-text-secondary)] transition-colors hover:border-[var(--ide-accent)] hover:text-[var(--ide-text)] active:cursor-grabbing"
              >
                <GripVertical className="h-2.5 w-2.5 shrink-0 opacity-50" />
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </div>
          <span className="hidden text-[10px] text-[var(--ide-text-muted)] xl:inline">
            {activeTool === 'select'
              ? 'Klik elemen · Seret pindah posisi · Tarik sudut untuk kecil/besarkan'
              : 'Mode ketik aktif · Klik 2x elemen atau ikon kursor untuk geser'}
          </span>
        </div>
      )}

      {/* Contextual Text Formatting Row (shown when Text Box tool Tт is active) */}
      {canEdit && activeTool === 'text' && (
        <div className="mx-auto mt-1 flex max-w-[1440px] flex-wrap items-center gap-0.5 border-t border-[var(--ide-border)] pt-1">
          <div className="relative">
            <button type="button" onClick={() => toggle('font')} className={btnCls()}>
              <span className="max-w-[74px] truncate">{activeFontLabel}</span>
              <ChevronDown className="h-3 w-3 opacity-60" />
            </button>
            {openMenu === 'font' && (
              <div className="absolute left-0 top-full z-50 mt-1 max-h-60 w-48 overflow-y-auto rounded-md border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] py-1 shadow-xl">
                {FONT_FAMILIES.map((f) => (
                  <button
                    key={f.label}
                    type="button"
                    onClick={() => {
                      ensureGoogleFontLoaded(f.label);
                      editor?.chain().focus().setFontFamily(f.value).run();
                      setOpenMenu(null);
                    }}
                    style={{ fontFamily: f.value }}
                    className="block w-full px-3 py-1.5 text-left text-[12px] text-[var(--ide-text)] hover:bg-[var(--ide-bg-hover)]"
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="relative">
            <button type="button" onClick={() => toggle('size')} className={btnCls()}>
              <span className="font-mono">{activeFontSize}</span>
              <ChevronDown className="h-3 w-3 opacity-60" />
            </button>
            {openMenu === 'size' && (
              <div className="absolute left-0 top-full z-50 mt-1 max-h-56 w-20 overflow-y-auto rounded-md border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] py-1 shadow-xl">
                {FONT_SIZES.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => {
                      editor?.chain().focus().setFontSize(`${sz}pt`).run();
                      setOpenMenu(null);
                    }}
                    className="block w-full px-3 py-1 text-left font-mono text-[11.5px] text-[var(--ide-text)] hover:bg-[var(--ide-bg-hover)]"
                  >
                    {sz}
                  </button>
                ))}
              </div>
            )}
          </div>

          {divider}
          <button type="button" onClick={() => editor?.chain().focus().toggleBold().run()} title="Tebal" className={btnCls(editor?.isActive('bold'))}>
            <Bold className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={() => editor?.chain().focus().toggleItalic().run()} title="Miring" className={btnCls(editor?.isActive('italic'))}>
            <Italic className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={() => editor?.chain().focus().toggleUnderline().run()} title="Garis bawah" className={btnCls(editor?.isActive('underline'))}>
            <Underline className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={() => editor?.chain().focus().toggleStrike().run()} title="Coret" className={btnCls(editor?.isActive('strike'))}>
            <Strikethrough className="h-3.5 w-3.5" />
          </button>

          <div className="relative">
            <button type="button" onClick={() => toggle('color')} title="Warna teks" className={btnCls(openMenu === 'color')}>
              <span className="font-bold underline decoration-2">A</span>
            </button>
            {openMenu === 'color' && (
              <div className="absolute left-0 top-full z-50 mt-1 grid w-44 grid-cols-5 gap-1.5 rounded-md border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] p-2 shadow-xl">
                {TEXT_COLOR_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    title={hex}
                    onClick={() => {
                      editor?.chain().focus().setColor(hex).run();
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
          <button type="button" onClick={() => editor?.chain().focus().setTextAlign('left').run()} className={btnCls(editor?.isActive({ textAlign: 'left' }))}>
            <AlignLeft className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={() => editor?.chain().focus().setTextAlign('center').run()} className={btnCls(editor?.isActive({ textAlign: 'center' }))}>
            <AlignCenter className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={() => editor?.chain().focus().setTextAlign('right').run()} className={btnCls(editor?.isActive({ textAlign: 'right' }))}>
            <AlignRight className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={() => editor?.chain().focus().toggleBulletList().run()} className={btnCls(editor?.isActive('bulletList'))}>
            <List className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={() => editor?.chain().focus().toggleOrderedList().run()} className={btnCls(editor?.isActive('orderedList'))}>
            <ListOrdered className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={() => editor?.chain().focus().unsetAllMarks().clearNodes().run()} className={btnCls()}>
            <RemoveFormatting className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};

export function splitSlidesFromJson(content: JSONContent): JSONContent[][] {
  const nodes = content.content || [];
  const slides: JSONContent[][] = [[]];
  for (const n of nodes) {
    if (n.type === 'pageBreak') {
      slides.push([]);
    } else {
      slides[slides.length - 1].push(n);
    }
  }
  return slides;
}

export function stripPageBreaksFromNodes(nodes: JSONContent[] | undefined): JSONContent[] {
  if (!Array.isArray(nodes) || nodes.length === 0) return [{ type: 'paragraph' }];
  const clean = nodes.filter((n) => n.type !== 'pageBreak');
  return clean.length > 0 ? clean : [{ type: 'paragraph' }];
}

export function joinSlidesToJson(slides: JSONContent[][]): JSONContent {
  const safeSlides = slides.length > 0 ? slides : [[{ type: 'paragraph' }]];
  const content: JSONContent[] = [];
  safeSlides.forEach((slideNodes, idx) => {
    if (idx > 0) content.push({ type: 'pageBreak' });
    content.push(...stripPageBreaksFromNodes(slideNodes));
  });
  return { type: 'doc', content };
}

export function extractSlideDocJson(deckDoc: JSONContent, slideIndex: number): JSONContent {
  const slides = splitSlidesFromJson(deckDoc);
  const clamped = Math.max(0, Math.min(slides.length - 1, slideIndex));
  return { type: 'doc', content: stripPageBreaksFromNodes(slides[clamped]) };
}

export function replaceSlideAtIndex(
  deckDoc: JSONContent,
  slideIndex: number,
  nextSlideNodes: JSONContent[] | undefined
): JSONContent {
  const slides = splitSlidesFromJson(deckDoc);
  const clamped = Math.max(0, Math.min(slides.length - 1, slideIndex));
  const cleanSlide = stripPageBreaksFromNodes(nextSlideNodes);
  const nextSlides = slides.map((s, idx) => (idx === clamped ? cleanSlide : s));
  return joinSlidesToJson(nextSlides);
}
