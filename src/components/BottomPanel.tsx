import React, { useMemo, useState } from 'react';
import type { JSONContent } from '@tiptap/core';
import { ChevronLeft, ChevronRight, Layers, Plus, Presentation, Sparkles, Trash2, X } from 'lucide-react';
import { splitSlidesFromJson } from './PresentationToolbar';
import { SlideMiniature, extractSlideTitle } from './SlidePreviewRenderer';
import type {
  DocumentKind,
  DocumentStats,
  HeadingOutlineItem,
  SlideDecorTheme,
} from '../types/document';

interface BottomPanelProps {
  isOpen: boolean;
  height: number;
  onClose: () => void;
  stats: DocumentStats;
  isWelcomeActive?: boolean;
  docKind?: DocumentKind;
  content?: JSONContent;
  aspectRatio?: '16:9' | '4:3';
  pageColor?: string;
  decorTheme?: SlideDecorTheme;
  slideDecorThemes?: SlideDecorTheme[];
  slideNames?: string[];
  activeSlideIndex?: number;
  canEdit?: boolean;
  outline?: HeadingOutlineItem[];
  onSelectSlide?: (slideIndex: number) => void;
  onSelectPage?: (pageNumber: number) => void;
  onSelectHeading?: (pos: number) => void;
  onAddSlide?: () => void;
  onMoveSlide?: (fromIndex: number, toIndex: number) => void;
  onDeleteSlide?: (slideIndex: number) => void;
  onOpenGenerateAi?: () => void;
}

export const BottomPanel: React.FC<BottomPanelProps> = ({
  isOpen,
  height,
  onClose,
  isWelcomeActive = false,
  docKind = 'document',
  content,
  aspectRatio = '16:9',
  pageColor = '#ffffff',
  decorTheme = 'none',
  slideDecorThemes,
  slideNames,
  activeSlideIndex = 0,
  canEdit = true,
  onSelectSlide,
  onAddSlide,
  onMoveSlide,
  onDeleteSlide,
  onOpenGenerateAi,
}) => {
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);

  const isPresentation = !isWelcomeActive && docKind === 'presentation';
  const slides = useMemo(() => {
    if (!isPresentation || !content) return [];
    return splitSlidesFromJson(content);
  }, [isPresentation, content]);

  if (!isOpen || !isPresentation) return null;

  const thumbW = 224;

  return (
    <div
      data-testid="bottom-panel"
      className="flex shrink-0 flex-col border-t border-[var(--ide-border)] bg-[var(--ide-bg-sidebar)] text-[var(--ide-text)]"
      style={{ height }}
    >
      {/* Header Bar */}
      <div className="flex h-8 shrink-0 items-center justify-between border-b border-[var(--ide-border)] px-3 select-none">
        <div className="flex min-w-0 items-center gap-2">
          <Presentation className="h-3.5 w-3.5 shrink-0 text-[var(--ide-accent)]" />
          <span className="truncate font-mono text-[10.5px] font-semibold uppercase tracking-wider text-[var(--ide-text-bright)]">
            DAFTAR SLIDE (1 – {slides.length})
          </span>
          <span className="inline-flex items-center gap-1 rounded bg-[var(--ide-bg-panel)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--ide-text-muted)]">
            <Layers className="h-2.5 w-2.5" />
            Slides {aspectRatio}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {onAddSlide && canEdit && (
            <button
              type="button"
              data-testid="bottom-panel-add-slide-btn"
              onClick={onAddSlide}
              className="inline-flex h-6 items-center gap-1 rounded border border-[var(--ide-border)] bg-[var(--ide-bg-panel)] px-2 text-[11px] font-medium text-[var(--ide-text-bright)] transition hover:border-[var(--ide-accent)] hover:bg-[var(--ide-bg-hover)]"
              title="Tambahkan slide baru"
            >
              <Plus className="h-3 w-3 text-[var(--ide-accent)]" />
              <span>Slide</span>
            </button>
          )}

          {onOpenGenerateAi && (
            <button
              type="button"
              data-testid="bottom-panel-generate-ai-btn"
              onClick={onOpenGenerateAi}
              className="inline-flex h-6 items-center gap-1 rounded bg-[var(--ide-accent)] px-2.5 text-[11px] font-semibold text-white transition hover:brightness-110"
              title="Generate rangkaian slide otomatis dengan AI"
            >
              <Sparkles className="h-3 w-3" />
              <span>Generate AI</span>
            </button>
          )}

          <button
            type="button"
            data-testid="bottom-panel-close-btn"
            onClick={onClose}
            className="rounded p-0.5 text-[var(--ide-text-muted)] transition hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text-bright)]"
            title="Tutup panel slide (Ctrl+J)"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Faithful Scaled Visual Slide Cards (1..N) with Drag & Reorder Left/Right + Delete */}
      <div className="flex-1 overflow-x-auto overflow-y-hidden px-3 py-2.5">
        <div className="flex items-start gap-3">
          {slides.map((slideNodes, idx) => {
            const titleText = slideNames?.[idx]?.trim() || extractSlideTitle(slideNodes);
            const isCurrent = idx === activeSlideIndex;
            const isDropTarget = dragOverIdx === idx && dragIdx !== null && dragIdx !== idx;
            return (
              <div
                key={`slide-card-${idx}`}
                role="button"
                tabIndex={0}
                draggable={canEdit && slides.length > 1}
                data-testid={`bottom-panel-slide-${idx + 1}`}
                onClick={() => onSelectSlide?.(idx)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectSlide?.(idx);
                  }
                }}
                onDragStart={(e) => {
                  if (!canEdit || slides.length <= 1) return;
                  setDragIdx(idx);
                  e.dataTransfer.effectAllowed = 'move';
                  e.dataTransfer.setData('text/plain', String(idx));
                }}
                onDragOver={(e) => {
                  if (dragIdx === null || dragIdx === idx) return;
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                  setDragOverIdx(idx);
                }}
                onDragLeave={() => {
                  if (dragOverIdx === idx) setDragOverIdx(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const raw = e.dataTransfer.getData('text/plain');
                  const from = dragIdx !== null ? dragIdx : Number(raw);
                  setDragIdx(null);
                  setDragOverIdx(null);
                  if (!Number.isNaN(from) && from !== idx) {
                    onMoveSlide?.(from, idx);
                  }
                }}
                onDragEnd={() => {
                  setDragIdx(null);
                  setDragOverIdx(null);
                }}
                className={`group flex shrink-0 cursor-pointer flex-col overflow-hidden rounded border text-left transition ${
                  isDropTarget
                    ? 'border-amber-400 ring-2 ring-amber-400'
                    : isCurrent
                      ? 'border-[var(--ide-accent)] ring-1 ring-[var(--ide-accent)]'
                      : 'border-[var(--ide-border)] hover:border-[var(--ide-accent)]/70'
                }`}
                style={{ width: thumbW + 2 }}
              >
                <SlideMiniature
                  nodes={slideNodes}
                  aspectRatio={aspectRatio}
                  pageColor={pageColor}
                  decorTheme={slideDecorThemes?.[idx] ?? decorTheme}
                  slideIndex={idx}
                  totalSlides={slides.length}
                  thumbWidth={thumbW}
                  paddingCss="44px 64px"
                />
                <div className="flex w-full items-center justify-between gap-1.5 border-t border-[var(--ide-border)] bg-[var(--ide-bg-panel)] px-2 py-1 text-[10.5px]">
                  <span className="shrink-0 font-mono font-semibold text-[var(--ide-accent)]">
                    Slide {idx + 1} / {slides.length}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[var(--ide-text-muted)]">{titleText}</span>
                  {canEdit && (
                    <div
                      className="flex shrink-0 items-center gap-0.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        data-testid={`bottom-panel-slide-${idx + 1}-move-left`}
                        disabled={idx === 0}
                        onClick={() => onMoveSlide?.(idx, idx - 1)}
                        title="Geser slide ke kiri"
                        className="rounded p-0.5 text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)] disabled:opacity-25 disabled:hover:bg-transparent"
                      >
                        <ChevronLeft className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        data-testid={`bottom-panel-slide-${idx + 1}-move-right`}
                        disabled={idx >= slides.length - 1}
                        onClick={() => onMoveSlide?.(idx, idx + 1)}
                        title="Geser slide ke kanan"
                        className="rounded p-0.5 text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)] disabled:opacity-25 disabled:hover:bg-transparent"
                      >
                        <ChevronRight className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        data-testid={`bottom-panel-slide-${idx + 1}-delete`}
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
      </div>
    </div>
  );
};
