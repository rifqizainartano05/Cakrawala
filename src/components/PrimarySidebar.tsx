import React, { useEffect, useMemo, useState } from 'react';
import type { JSONContent } from '@tiptap/core';
import {
  ChevronDown,
  ChevronUp,
  Copy,
  FileCode2,
  FilePlus2,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  ListPlus,
  PenTool,
  Plus,
  Presentation,
  RotateCcw,
  Search,
  Sparkles,
  Stamp,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { DOCUMENT_TEMPLATES } from '../data/templates';
import type {
  DocumentKind,
  DocumentRecord,
  DocumentTemplate,
  HeadingOutlineItem,
  SlideDecorTheme,
  SlideTransitionEffect,
} from '../types/document';
import { searchAcrossDocuments } from '../utils/documentDiagnostics';
import { computeDocumentStats, formatRelativeTime } from '../utils/storage';
import type { ActivityView } from './ActivityBar';
import { splitSlidesFromJson } from './PresentationToolbar';
import {
  SLIDE_TRANSITION_OPTIONS,
  SlideMiniature,
  extractSlideTitle,
  getSlideTransitionMeta,
} from './SlidePreviewRenderer';

export const WELCOME_TAB_ID = '__welcome__';

interface PrimarySidebarProps {
  isOpen: boolean;
  width: number;
  activeView: ActivityView;
  onClose: () => void;
  activeTabId: string;
  documents: DocumentRecord[];
  activeDocId: string;
  outline: HeadingOutlineItem[];
  activeHeadingId: string | null;
  onJumpToHeading: (pos: number) => void;
  onInsertToc: () => void;
  onPickTemplate: (tpl: DocumentTemplate) => void;
  onSelectDoc: (id: string) => void;
  onOpenSearchMatch: (docId: string, query: string) => void;
  onNewBlank: () => void;
  onImportFile: () => void;
  onDuplicateDoc: (id: string) => void;
  onToggleStarDoc: (id: string) => void;
  onTrashDoc: (id: string) => void;
  onRestoreDoc: (id: string) => void;
  onDeleteForever: (id: string) => void;
  onOpenKopBuilder?: () => void;
  onOpenSuratBuilder?: () => void;
  onOpenSignatureBuilder?: () => void;
  canEdit: boolean;
  activeDocKind?: DocumentKind;
  presentationContent?: JSONContent;
  aspectRatio?: '16:9' | '4:3';
  pageColor?: string;
  decorTheme?: SlideDecorTheme;
  slideDecorThemes?: SlideDecorTheme[];
  slideNames?: string[];
  defaultTransition?: SlideTransitionEffect;
  slideTransitions?: SlideTransitionEffect[];
  activeSlideIndex?: number;
  onSelectSlide?: (slideIndex: number) => void;
  onAddSlide?: () => void;
  onMoveSlide?: (fromIndex: number, toIndex: number) => void;
  onDeleteSlide?: (slideIndex: number) => void;
  onResetSlides?: () => void;
  onRenameSlide?: (slideIndex: number, nextName: string) => void;
  onChangeSlideTransition?: (slideIndex: number, effect: SlideTransitionEffect) => void;
}

function highlightMatch(text: string, query: string): React.ReactNode {
  const q = query.trim();
  if (!q) return text;
  const idx = text.toLowerCase().indexOf(q.toLowerCase());
  if (idx === -1) return text;
  const before = text.slice(0, idx);
  const match = text.slice(idx, idx + q.length);
  const after = text.slice(idx + q.length);
  return (
    <>
      {before}
      <mark className="rounded-[2px] bg-[var(--ide-accent)]/25 px-0.5 text-[var(--ide-text)]">
        {match}
      </mark>
      {after}
    </>
  );
}

function renderDocIcon(kind: DocumentKind | undefined, isActive: boolean) {
  const cls = `h-3.5 w-3.5 shrink-0 ${
    isActive ? 'text-[var(--ide-accent)]' : 'text-[var(--ide-text-muted)]'
  }`;
  if (kind === 'presentation') return <Presentation className={cls} />;
  if (kind === 'spreadsheet') return <FileSpreadsheet className={cls} />;
  if (kind === 'spec') return <FileCode2 className={cls} />;
  return <FileText className={cls} />;
}

export const PrimarySidebar: React.FC<PrimarySidebarProps> = ({
  isOpen,
  width,
  activeView,
  onClose,
  activeTabId,
  documents,
  activeDocId,
  outline,
  activeHeadingId,
  onJumpToHeading,
  onInsertToc,
  onPickTemplate,
  onSelectDoc,
  onOpenSearchMatch,
  onNewBlank,
  onImportFile,
  onDuplicateDoc,
  onToggleStarDoc,
  onTrashDoc,
  onRestoreDoc,
  onDeleteForever,
  onOpenKopBuilder,
  onOpenSuratBuilder,
  onOpenSignatureBuilder,
  canEdit,
  activeDocKind = 'document',
  presentationContent,
  aspectRatio = '16:9',
  pageColor = '#FFFFFF',
  decorTheme = 'none',
  slideDecorThemes,
  slideNames,
  defaultTransition = 'fade',
  slideTransitions,
  activeSlideIndex = 0,
  onSelectSlide,
  onAddSlide,
  onMoveSlide,
  onDeleteSlide,
  onResetSlides,
  onRenameSlide,
  onChangeSlideTransition,
}) => {
  const [docFilter, setDocFilter] = useState<'all' | 'starred' | 'trash'>('all');
  const [explorerSearch, setExplorerSearch] = useState('');
  const [globalQuery, setGlobalQuery] = useState('');
  const [slideDragIdx, setSlideDragIdx] = useState<number | null>(null);
  const [slideDragOverIdx, setSlideDragOverIdx] = useState<number | null>(null);
  const [editingSlideIdx, setEditingSlideIdx] = useState<number | null>(null);
  const [editingSlideName, setEditingSlideName] = useState('');
  const [transitionPickerIdx, setTransitionPickerIdx] = useState<number | null>(null);
  const [previewAnim, setPreviewAnim] = useState<{ idx: number; animClass: string; tick: number } | null>(null);

  const isPresentationWorkspace =
    activeDocKind === 'presentation' && activeTabId !== WELCOME_TAB_ID;

  useEffect(() => {
    setEditingSlideIdx(null);
    setTransitionPickerIdx(null);
  }, [activeDocId, isPresentationWorkspace]);

  const commitSlideRename = () => {
    if (editingSlideIdx === null) return;
    onRenameSlide?.(editingSlideIdx, editingSlideName.trim());
    setEditingSlideIdx(null);
  };

  const triggerSlideAnimPreview = (idx: number, effect: SlideTransitionEffect) => {
    const meta = getSlideTransitionMeta(effect);
    if (!meta.animClass) {
      setPreviewAnim(null);
      return;
    }
    setPreviewAnim({ idx, animClass: meta.animClass, tick: Date.now() });
  };

  const slides = useMemo(() => {
    if (!isPresentationWorkspace || !presentationContent) return [];
    return splitSlidesFromJson(presentationContent);
  }, [isPresentationWorkspace, presentationContent]);

  const filteredDocs = useMemo(() => {
    const q = explorerSearch.trim().toLowerCase();
    return documents
      .filter((d) => {
        if (docFilter === 'trash') return d.trashed;
        if (d.trashed) return false;
        if (docFilter === 'starred') return d.starred;
        return true;
      })
      .filter((d) => !q || d.title.toLowerCase().includes(q))
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }, [documents, docFilter, explorerSearch]);

  const globalMatches = useMemo(
    () => searchAcrossDocuments(documents, globalQuery),
    [documents, globalQuery]
  );

  const groupedMatches = useMemo(() => {
    const map = new Map<string, { docTitle: string; items: typeof globalMatches }>();
    for (const m of globalMatches) {
      const existing = map.get(m.docId);
      if (existing) existing.items.push(m);
      else map.set(m.docId, { docTitle: m.docTitle, items: [m] });
    }
    return Array.from(map.entries());
  }, [globalMatches]);

  if (!isOpen) return null;

  const showSlideFilmstrip = isPresentationWorkspace;
  const showExplorerSlides = activeView === 'explorer' && showSlideFilmstrip;
  const slideThumbW = Math.max(148, width - 34);
  const activeSlideEffect = slideTransitions?.[activeSlideIndex] ?? defaultTransition;
  const activeTransitionMeta = getSlideTransitionMeta(activeSlideEffect);

  const viewTitles: Record<ActivityView, string> = {
    explorer: showSlideFilmstrip ? 'SLIDE' : 'WORKSPACE DOCS',
    search: 'SEARCH WORKSPACE',
    outline: 'DOCUMENT OUTLINE',
    snippets: 'TEMPLATES',
  };

  return (
    <aside
      style={{ width: `${width}px` }}
      className="no-print flex shrink-0 flex-col border-r border-[var(--ide-border)] bg-[var(--ide-bg-sidebar)] select-none"
    >
      {/* Sidebar Header */}
      <div className="flex h-[34px] shrink-0 items-center justify-between border-b border-[var(--ide-border)] px-3">
        <span className="truncate text-[10.5px] font-semibold tracking-[0.08em] text-[var(--ide-text-secondary)]">
          {viewTitles[activeView]}
        </span>
        <div className="flex items-center gap-0.5">
          {activeView === 'explorer' && showExplorerSlides ? (
            canEdit && (
              <>
                {onResetSlides && (
                  <button
                    type="button"
                    data-testid="left-panel-clear-all-slides-btn"
                    onClick={onResetSlides}
                    title="Hapus semua slide & kembali ke tampilan polos"
                    className="inline-flex h-6 items-center gap-1 rounded px-1.5 text-[10px] font-medium text-[var(--ide-text-muted)] hover:bg-red-500/15 hover:text-red-400"
                  >
                    <Trash2 className="h-3 w-3" />
                    <span>Hapus Semua</span>
                  </button>
                )}
                {onAddSlide && (
                  <button
                    type="button"
                    data-testid="left-panel-header-add-slide-btn"
                    onClick={onAddSlide}
                    title="Tambah Slide Baru"
                    className="inline-flex h-6 items-center gap-1 rounded px-1.5 text-[10.5px] font-medium text-[var(--ide-accent)] hover:bg-[var(--ide-bg-hover)]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Slide</span>
                  </button>
                )}
              </>
            )
          ) : activeView === 'explorer' ? (
            <>
              <button
                type="button"
                data-testid="sidebar-new-blank-btn"
                onClick={onNewBlank}
                title="Buat File Baru (Dokumen / Slide / Spreadsheet)"
                className="rounded p-1 text-[var(--ide-text-muted)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
              >
                <FilePlus2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={onImportFile}
                title="Import File (.docx, .md, .txt)"
                className="rounded p-1 text-[var(--ide-text-muted)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
              >
                <Upload className="h-3.5 w-3.5" />
              </button>
            </>
          ) : null}
          <button
            type="button"
            onClick={onClose}
            title="Hide Sidebar"
            className="rounded p-1 text-[var(--ide-text-muted)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* View 1: Explorer (Vertical Slide Sorter in Presentation mode, File list otherwise) */}
      {activeView === 'explorer' && (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          {showSlideFilmstrip ? (
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
              <div
                data-testid="left-slide-navigator"
                className="flex min-h-0 flex-1 flex-col space-y-2.5 overflow-y-auto p-2.5"
              >
                {slides.map((slideNodes, idx) => {
                  const customName = slideNames?.[idx]?.trim();
                  const titleText = customName || extractSlideTitle(slideNodes);
                  const isEditingName = editingSlideIdx === idx;
                  const isCurrent = idx === activeSlideIndex;
                  const isDropTarget =
                    slideDragOverIdx === idx && slideDragIdx !== null && slideDragIdx !== idx;
                  const cardTransition = slideTransitions?.[idx] ?? defaultTransition;
                  const cardTrMeta = getSlideTransitionMeta(cardTransition);
                  const isPreviewingThis = previewAnim?.idx === idx;
                  return (
                    <div
                      key={`left-slide-${idx}`}
                      role="button"
                      tabIndex={0}
                      draggable={canEdit && slides.length > 1 && !isEditingName}
                      data-testid={`left-panel-slide-${idx + 1}`}
                      onClick={() => onSelectSlide?.(idx)}
                      onKeyDown={(e) => {
                        if (isEditingName) return;
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectSlide?.(idx);
                        }
                      }}
                      onDragStart={(e) => {
                        if (!canEdit || slides.length <= 1 || isEditingName) return;
                        setSlideDragIdx(idx);
                        e.dataTransfer.effectAllowed = 'move';
                        e.dataTransfer.setData('text/plain', String(idx));
                      }}
                      onDragOver={(e) => {
                        if (slideDragIdx === null || slideDragIdx === idx) return;
                        e.preventDefault();
                        e.dataTransfer.dropEffect = 'move';
                        setSlideDragOverIdx(idx);
                      }}
                      onDragLeave={() => {
                        if (slideDragOverIdx === idx) setSlideDragOverIdx(null);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        const raw = e.dataTransfer.getData('text/plain');
                        const from = slideDragIdx !== null ? slideDragIdx : Number(raw);
                        setSlideDragIdx(null);
                        setSlideDragOverIdx(null);
                        if (!Number.isNaN(from) && from !== idx) {
                          onMoveSlide?.(from, idx);
                        }
                      }}
                      onDragEnd={() => {
                        setSlideDragIdx(null);
                        setSlideDragOverIdx(null);
                      }}
                      className={`group flex shrink-0 cursor-pointer flex-col overflow-hidden rounded-[6px] border text-left transition ${
                        isDropTarget
                          ? 'border-amber-400 ring-2 ring-amber-400'
                          : isCurrent
                            ? 'border-[var(--ide-accent)] ring-2 ring-[var(--ide-accent)]/70'
                            : 'border-[var(--ide-border)] hover:border-[var(--ide-accent)]/70'
                      }`}
                    >
                      <div className="relative flex justify-center bg-[var(--ide-bg-desk)]/40 p-1">
                        <div
                          key={`mini-wrap-${idx}-${isPreviewingThis ? previewAnim.tick : 0}`}
                          className={`overflow-hidden border border-[var(--ide-border-strong)] ${
                            isPreviewingThis ? previewAnim.animClass : ''
                          }`}
                        >
                          <SlideMiniature
                            nodes={slideNodes}
                            aspectRatio={aspectRatio}
                            pageColor={pageColor}
                            decorTheme={slideDecorThemes?.[idx] ?? decorTheme}
                            slideIndex={idx}
                            totalSlides={slides.length}
                            thumbWidth={slideThumbW}
                            paddingCss="48px 54px"
                          />
                        </div>

                        {/* Subtle Pro Transition Effect Trigger inside Slide Card */}
                        {canEdit && (
                          <button
                            type="button"
                            data-testid={`left-panel-slide-${idx + 1}-transition-btn`}
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectSlide?.(idx);
                              setTransitionPickerIdx((prev) => (prev === idx ? null : idx));
                            }}
                            title={`Atur transisi Slide ${idx + 1} (${cardTrMeta.label})`}
                            className={`absolute right-2 bottom-2 inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[9px] font-semibold shadow-sm backdrop-blur-sm transition ${
                              transitionPickerIdx === idx
                                ? 'bg-[var(--ide-accent)] text-white'
                                : cardTransition !== 'none'
                                  ? 'border border-white/15 bg-slate-900/75 text-white hover:bg-[var(--ide-accent)]'
                                  : 'border border-white/10 bg-slate-900/55 text-slate-300 opacity-0 group-hover:opacity-100 hover:bg-[var(--ide-accent)] hover:text-white'
                            }`}
                          >
                            <Sparkles className="h-2.5 w-2.5" />
                            <span>{cardTrMeta.badge}</span>
                          </button>
                        )}
                      </div>

                      <div className="flex w-full items-center justify-between gap-1 border-t border-[var(--ide-border)] bg-[var(--ide-bg-panel)] px-2 py-1 text-[10.5px]">
                        <span className="shrink-0 font-mono font-semibold text-[var(--ide-accent)]">
                          {idx + 1}
                        </span>
                        {isEditingName ? (
                          <input
                            autoFocus
                            type="text"
                            data-testid={`left-panel-slide-${idx + 1}-name-input`}
                            value={editingSlideName}
                            onChange={(e) => setEditingSlideName(e.target.value)}
                            onClick={(e) => e.stopPropagation()}
                            onDoubleClick={(e) => e.stopPropagation()}
                            onBlur={commitSlideRename}
                            onKeyDown={(e) => {
                              e.stopPropagation();
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                commitSlideRename();
                              } else if (e.key === 'Escape') {
                                e.preventDefault();
                                setEditingSlideIdx(null);
                              }
                            }}
                            className="min-w-0 flex-1 rounded border border-[var(--ide-accent)] bg-[var(--ide-bg-input)] px-1 py-0 text-[10.5px] text-[var(--ide-text)] outline-none"
                          />
                        ) : (
                          <span
                            data-testid={`left-panel-slide-${idx + 1}-name`}
                            onDoubleClick={(e) => {
                              if (!canEdit) return;
                              e.stopPropagation();
                              setEditingSlideIdx(idx);
                              setEditingSlideName(slideNames?.[idx] || titleText);
                            }}
                            title={canEdit ? 'Klik 2x untuk ubah nama slide' : titleText}
                            className="min-w-0 flex-1 cursor-text truncate text-[var(--ide-text-secondary)]"
                          >
                            {titleText}
                          </span>
                        )}
                        {canEdit && (
                          <div
                            className="flex shrink-0 items-center gap-0.5"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              data-testid={`left-panel-slide-${idx + 1}-move-up`}
                              disabled={idx === 0}
                              onClick={() => onMoveSlide?.(idx, idx - 1)}
                              title="Geser slide ke atas"
                              className="rounded p-0.5 text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)] disabled:opacity-25 disabled:hover:bg-transparent"
                            >
                              <ChevronUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              data-testid={`left-panel-slide-${idx + 1}-move-down`}
                              disabled={idx >= slides.length - 1}
                              onClick={() => onMoveSlide?.(idx, idx + 1)}
                              title="Geser slide ke bawah"
                              className="rounded p-0.5 text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)] disabled:opacity-25 disabled:hover:bg-transparent"
                            >
                              <ChevronDown className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              data-testid={`left-panel-slide-${idx + 1}-delete`}
                              onClick={() => onDeleteSlide?.(idx)}
                              title={slides.length > 1 ? 'Hapus slide ini' : 'Kosongkan isi slide'}
                              className="rounded p-0.5 text-[var(--ide-text-muted)] hover:bg-red-500/15 hover:text-red-400"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Pro Transition Drawer + 50/50 Split Action Bar ("Transisi" | "+ Slide Baru") */}
              {canEdit && (
                <div className="shrink-0 border-t border-[var(--ide-border)] bg-[var(--ide-bg-sidebar)] p-2">
                  {transitionPickerIdx !== null && (
                    <div
                      data-testid="left-panel-transition-studio"
                      className="mb-2 rounded-[6px] border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] p-2 shadow-lg"
                    >
                      <div className="mb-1.5 flex items-center justify-between">
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold tracking-wider text-[var(--ide-text-secondary)] uppercase">
                          <Sparkles className="h-3 w-3 text-[var(--ide-accent)]" />
                          Transisi Slide {transitionPickerIdx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => setTransitionPickerIdx(null)}
                          className="rounded p-0.5 text-[var(--ide-text-muted)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-1">
                        {SLIDE_TRANSITION_OPTIONS.map((opt) => {
                          const targetEff =
                            slideTransitions?.[transitionPickerIdx] ?? defaultTransition;
                          const isSelected = targetEff === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              data-testid={`left-panel-trans-opt-${opt.id}`}
                              onClick={() => {
                                onChangeSlideTransition?.(transitionPickerIdx, opt.id);
                                triggerSlideAnimPreview(transitionPickerIdx, opt.id);
                              }}
                              className={`rounded-[4px] border px-2 py-1 text-left text-[10.5px] font-medium transition ${
                                isSelected
                                  ? 'border-[var(--ide-accent)] bg-[var(--ide-bg-active)] text-[var(--ide-accent)]'
                                  : 'border-[var(--ide-border)] bg-[var(--ide-bg-input)] text-[var(--ide-text-secondary)] hover:border-[var(--ide-accent)]/60 hover:text-[var(--ide-text)]'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      data-testid="left-panel-transition-btn"
                      onClick={() =>
                        setTransitionPickerIdx((prev) =>
                          prev !== null ? null : activeSlideIndex
                        )
                      }
                      title="Pilih efek transisi profesional per slide (Kedip, Fade, Zoom, Flip, Tirai)"
                      className={`flex items-center justify-center gap-1 rounded-[6px] border py-1.5 text-[11px] font-medium transition ${
                        transitionPickerIdx !== null
                          ? 'border-[var(--ide-accent)] bg-[var(--ide-bg-active)] text-[var(--ide-accent)]'
                          : 'border-[var(--ide-border-strong)] bg-[var(--ide-bg-input)] text-[var(--ide-text-secondary)] hover:border-[var(--ide-accent)] hover:text-[var(--ide-text)]'
                      }`}
                    >
                      <Sparkles className="h-3 w-3 text-[var(--ide-accent)]" />
                      <span className="truncate">{activeTransitionMeta.badge}</span>
                    </button>

                    {onAddSlide && (
                      <button
                        type="button"
                        data-testid="left-panel-add-slide-btn"
                        onClick={onAddSlide}
                        className="flex items-center justify-center gap-1 rounded-[6px] border border-dashed border-[var(--ide-border-strong)] bg-[var(--ide-bg-input)]/40 py-1.5 text-[11px] font-medium text-[var(--ide-text-secondary)] transition hover:border-[var(--ide-accent)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-accent)]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Slide Baru</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="space-y-2 border-b border-[var(--ide-border)] p-2.5">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-[var(--ide-text-muted)]" />
                  <input
                    type="text"
                    value={explorerSearch}
                    onChange={(e) => setExplorerSearch(e.target.value)}
                    placeholder="Filter documents…"
                    className="h-7 w-full rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] pr-2 pl-7 text-[11.5px] text-[var(--ide-text)] outline-none placeholder:text-[var(--ide-text-muted)] focus:border-[var(--ide-accent)]"
                  />
                </div>

                <div className="grid grid-cols-3 gap-0.5 rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] p-0.5 text-[10.5px] font-medium">
                  {(['all', 'starred', 'trash'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setDocFilter(f)}
                      className={`rounded-[3px] py-0.5 capitalize transition ${
                        docFilter === f
                          ? 'bg-[var(--ide-bg-active)] text-[var(--ide-accent)]'
                          : 'text-[var(--ide-text-muted)] hover:text-[var(--ide-text)]'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex-1 space-y-0.5 overflow-y-auto p-1.5">
                {filteredDocs.length === 0 ? (
                  <div className="px-3 py-6 text-center text-[11.5px] text-[var(--ide-text-muted)]">
                    No matching documents.
                  </div>
                ) : (
                  filteredDocs.map((d) => {
                    const isActive = d.id === activeDocId && activeTabId !== WELCOME_TAB_ID;
                    const words = computeDocumentStats(d.content).words;
                    return (
                      <div
                        key={d.id}
                        className={`group flex items-center gap-1.5 rounded-[4px] px-2 py-1.5 transition ${
                          isActive
                            ? 'bg-[var(--ide-bg-active)] text-[var(--ide-text)]'
                            : 'text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]'
                        }`}
                      >
                        {renderDocIcon(d.docKind, isActive)}
                        <button
                          type="button"
                          onClick={() => !d.trashed && onSelectDoc(d.id)}
                          className="min-w-0 flex-1 text-left"
                        >
                          <div className="truncate text-[12px] font-medium leading-tight">
                            {d.title}
                          </div>
                          <div className="mt-0.5 font-mono text-[10px] text-[var(--ide-text-muted)]">
                            {words}w · {formatRelativeTime(d.updatedAt)}
                          </div>
                        </button>

                        {!d.trashed ? (
                          <div className="flex items-center gap-0.5 opacity-0 transition group-hover:opacity-100">
                            <button
                              type="button"
                              onClick={() => onToggleStarDoc(d.id)}
                              title={d.starred ? 'Unstar' : 'Star'}
                              className="rounded p-1 text-[var(--ide-text-muted)] hover:bg-[var(--ide-bg-elevated)] hover:text-amber-400"
                            >
                              <Star
                                className={`h-3 w-3 ${
                                  d.starred ? 'fill-amber-400 text-amber-400' : ''
                                }`}
                              />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDuplicateDoc(d.id)}
                              title="Duplicate"
                              className="rounded p-1 text-[var(--ide-text-muted)] hover:bg-[var(--ide-bg-elevated)] hover:text-[var(--ide-text)]"
                            >
                              <Copy className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onTrashDoc(d.id)}
                              title="Move to trash"
                              className="rounded p-1 text-[var(--ide-text-muted)] hover:bg-[var(--ide-bg-elevated)] hover:text-red-400"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-0.5">
                            <button
                              type="button"
                              onClick={() => onRestoreDoc(d.id)}
                              title="Restore"
                              className="rounded p-1 text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-elevated)] hover:text-[var(--ide-accent)]"
                            >
                              <RotateCcw className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteForever(d.id)}
                              title="Delete permanently"
                              className="rounded p-1 text-[var(--ide-text-muted)] hover:bg-[var(--ide-bg-elevated)] hover:text-red-400"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* View 2: Global Search Across Workspace */}
      {activeView === 'search' && (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <div className="border-b border-[var(--ide-border)] p-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ide-text-muted)]" />
              <input
                autoFocus
                type="text"
                value={globalQuery}
                onChange={(e) => setGlobalQuery(e.target.value)}
                placeholder="Search across all documents…"
                className="h-7 w-full rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] pr-7 pl-8 text-[12px] text-[var(--ide-text)] outline-none placeholder:text-[var(--ide-text-muted)] focus:border-[var(--ide-accent)]"
              />
              {globalQuery && (
                <button
                  type="button"
                  onClick={() => setGlobalQuery('')}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-[var(--ide-text-muted)] hover:text-[var(--ide-text)]"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
            {globalQuery.trim() && (
              <div className="mt-1.5 font-mono text-[10.5px] text-[var(--ide-text-muted)]">
                {globalMatches.length} result{globalMatches.length === 1 ? '' : 's'} in{' '}
                {groupedMatches.length} doc{groupedMatches.length === 1 ? '' : 's'}
              </div>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-2">
            {!globalQuery.trim() ? (
              <div className="rounded border border-dashed border-[var(--ide-border)] p-4 text-center text-[11.5px] text-[var(--ide-text-muted)]">
                Type a phrase, keyword, or heading to search every document in your workspace.
              </div>
            ) : groupedMatches.length === 0 ? (
              <div className="p-4 text-center text-[11.5px] text-[var(--ide-text-muted)]">
                No matches found for “{globalQuery}”.
              </div>
            ) : (
              <div className="space-y-2.5">
                {groupedMatches.map(([docId, group]) => (
                  <div key={docId} className="space-y-0.5">
                    <div className="flex items-center justify-between px-1.5 py-0.5 text-[11px] font-semibold text-[var(--ide-text)]">
                      <span className="flex min-w-0 items-center gap-1.5 truncate">
                        <FolderOpen className="h-3 w-3 shrink-0 text-[var(--ide-accent)]" />
                        <span className="truncate">{group.docTitle}</span>
                      </span>
                      <span className="ml-2 rounded-full bg-[var(--ide-bg-elevated)] px-1.5 font-mono text-[10px] text-[var(--ide-text-muted)]">
                        {group.items.length}
                      </span>
                    </div>
                    {group.items.map((m, idx) => (
                      <button
                        key={`${docId}-${m.lineIndex}-${idx}`}
                        type="button"
                        onClick={() => onOpenSearchMatch(docId, globalQuery)}
                        className="block w-full rounded-[4px] px-2 py-1 text-left text-[11.5px] leading-snug text-[var(--ide-text-secondary)] transition hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
                      >
                        <div className="line-clamp-2">
                          {highlightMatch(m.lineText, globalQuery)}
                        </div>
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* View 3: Dedicated Document Outline */}
      {activeView === 'outline' && (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <div className="flex items-center justify-between border-b border-[var(--ide-border)] px-3 py-2">
            <span className="font-mono text-[10.5px] text-[var(--ide-text-muted)]">
              {outline.length} {outline.length === 1 ? 'section' : 'sections'}
            </span>
            <button
              type="button"
              disabled={!canEdit || outline.length === 0}
              onClick={onInsertToc}
              className="inline-flex items-center gap-1 rounded border border-[var(--ide-border)] bg-[var(--ide-bg-elevated)] px-2 py-0.5 text-[11px] font-medium text-[var(--ide-text-secondary)] hover:border-[var(--ide-accent)] hover:text-[var(--ide-text)] disabled:opacity-40"
            >
              <ListPlus className="h-3 w-3" />
              Insert TOC
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-2">
            {outline.length === 0 ? (
              <div className="rounded border border-dashed border-[var(--ide-border)] p-4 text-center text-[11.5px] text-[var(--ide-text-muted)]">
                Add headings (<code className="font-mono">H1</code>–<code className="font-mono">H4</code>) to build a live structural tree.
              </div>
            ) : (
              <ul className="space-y-0.5">
                {outline.map((item) => {
                  const active = item.id === activeHeadingId;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => onJumpToHeading(item.pos)}
                        style={{ paddingLeft: `${Math.max(0, item.level - 1) * 12 + 8}px` }}
                        className={`flex w-full items-center gap-2 rounded-[4px] py-1.5 pr-2 text-left text-[12px] transition ${
                          active
                            ? 'bg-[var(--ide-bg-active)] text-[var(--ide-accent)] font-medium'
                            : 'text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]'
                        }`}
                        title={item.text}
                      >
                        <span
                          className={`shrink-0 rounded px-1 font-mono text-[9.5px] ${
                            active
                              ? 'bg-[var(--ide-accent)]/20 text-[var(--ide-accent)]'
                              : 'bg-[var(--ide-bg-elevated)] text-[var(--ide-text-muted)]'
                          }`}
                        >
                          H{item.level}
                        </span>
                        <span
                          className={`truncate ${
                            item.level === 1 ? 'font-semibold text-[var(--ide-text)]' : ''
                          }`}
                        >
                          {item.text}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* View 4: Templates (No duplicate header row, no right category tags) */}
      {activeView === 'snippets' && (
        <div className="flex-1 overflow-y-auto p-2.5">
          <div data-testid="sidebar-templates-list" className="space-y-1">
            {DOCUMENT_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                data-template-id={tpl.id}
                onClick={() => onPickTemplate(tpl)}
                className="flex w-full items-center gap-2 rounded-[4px] border border-transparent px-2 py-1.5 text-left text-[11.5px] text-[var(--ide-text-secondary)] transition hover:border-[var(--ide-border)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-[var(--ide-accent)]" />
                <span className="truncate font-medium text-[var(--ide-text)]">{tpl.name}</span>
              </button>
            ))}
          </div>

          <div className="my-2.5 border-t border-[var(--ide-border)] pt-2.5 space-y-1">
            <button
              type="button"
              data-testid="template-btn-kop-surat"
              onClick={() => onOpenKopBuilder?.()}
              className="flex w-full items-center gap-2 rounded-[4px] border border-transparent px-2 py-1.5 text-left text-[11.5px] text-[var(--ide-text-secondary)] transition hover:border-[var(--ide-border)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
            >
              <Stamp className="h-3.5 w-3.5 shrink-0 text-[var(--ide-accent)]" />
              <span className="truncate font-medium text-[var(--ide-text)]">Buat Kop Surat</span>
            </button>
            <button
              type="button"
              data-testid="template-btn-surat-full"
              onClick={() => onOpenSuratBuilder?.()}
              className="flex w-full items-center gap-2 rounded-[4px] border border-transparent px-2 py-1.5 text-left text-[11.5px] text-[var(--ide-text-secondary)] transition hover:border-[var(--ide-border)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
            >
              <FileText className="h-3.5 w-3.5 shrink-0 text-[var(--ide-accent)]" />
              <span className="truncate font-medium text-[var(--ide-text)]">Buat Surat</span>
            </button>
            <button
              type="button"
              data-testid="template-btn-signature"
              onClick={() => onOpenSignatureBuilder?.()}
              className="flex w-full items-center gap-2 rounded-[4px] border border-transparent px-2 py-1.5 text-left text-[11.5px] text-[var(--ide-text-secondary)] transition hover:border-[var(--ide-border)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
            >
              <PenTool className="h-3.5 w-3.5 shrink-0 text-[var(--ide-accent)]" />
              <span className="truncate font-medium text-[var(--ide-text)]">Buat Tanda Tangan</span>
            </button>
          </div>
        </div>
      )}
    </aside>
  );
};
