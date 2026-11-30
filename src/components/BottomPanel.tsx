import React, { useMemo } from 'react';
import type { JSONContent } from '@tiptap/core';
import { FileText, Layers, Plus, Presentation, Sparkles, X } from 'lucide-react';
import { splitSlidesFromJson } from './PresentationToolbar';
import type { DocumentKind, DocumentStats, HeadingOutlineItem } from '../types/document';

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
  activeSlideIndex?: number;
  canEdit?: boolean;
  outline?: HeadingOutlineItem[];
  onSelectSlide?: (slideIndex: number) => void;
  onSelectPage?: (pageNumber: number) => void;
  onSelectHeading?: (pos: number) => void;
  onAddSlide?: () => void;
  onOpenGenerateAi?: () => void;
}

function extractTextFromJsonNode(node: JSONContent | undefined): string {
  if (!node) return '';
  if (typeof node.text === 'string') return node.text;
  if (!Array.isArray(node.content)) return '';
  return node.content.map((child) => extractTextFromJsonNode(child)).join(' ').replace(/\s+/g, ' ').trim();
}

function summarizeSlidePreview(nodes: JSONContent[]): { title: string; subtitle: string; blockCount: number } {
  let title = '';
  const bodyLines: string[] = [];

  for (const node of nodes) {
    const text = extractTextFromJsonNode(node);
    if (!text) continue;
    if (!title && node.type === 'heading') {
      title = text;
    } else if (!title && bodyLines.length === 0) {
      title = text;
    } else {
      bodyLines.push(text);
    }
  }

  return {
    title: title || 'Slide kosong',
    subtitle: bodyLines.join(' · ') || 'Klik untuk mengedit atau tambahkan konten slide',
    blockCount: nodes.filter((n) => n.type !== 'pageBreak').length,
  };
}

export const BottomPanel: React.FC<BottomPanelProps> = ({
  isOpen,
  height,
  onClose,
  stats,
  isWelcomeActive = false,
  docKind = 'document',
  content,
  aspectRatio = '16:9',
  pageColor = '#ffffff',
  activeSlideIndex = 0,
  canEdit = true,
  outline = [],
  onSelectSlide,
  onSelectPage,
  onSelectHeading,
  onAddSlide,
  onOpenGenerateAi,
}) => {
  const isPresentation = !isWelcomeActive && docKind === 'presentation';
  const slides = useMemo(() => {
    if (!isPresentation || !content) return [];
    return splitSlidesFromJson(content);
  }, [isPresentation, content]);

  const pageNumbers = useMemo(() => {
    const count = Math.max(1, stats.estimatedPages || 1);
    return Array.from({ length: count }, (_, idx) => idx + 1);
  }, [stats.estimatedPages]);

  if (!isOpen) return null;

  const panelTitle = isWelcomeActive
    ? 'NAVIGASI DOKUMEN & SLIDE'
    : isPresentation
      ? `DAFTAR SLIDE (1 – ${slides.length})`
      : `NAVIGATOR HALAMAN (${pageNumbers.length} hal)`;

  return (
    <div
      data-testid="bottom-panel"
      className="flex shrink-0 flex-col border-t border-[var(--ide-border)] bg-[var(--ide-bg-sidebar)] text-[var(--ide-text)]"
      style={{ height }}
    >
      {/* Header Bar */}
      <div className="flex h-8 shrink-0 items-center justify-between border-b border-[var(--ide-border)] px-3 select-none">
        <div className="flex items-center gap-2 min-w-0">
          {isPresentation ? (
            <Presentation className="h-3.5 w-3.5 shrink-0 text-[var(--ide-accent)]" />
          ) : (
            <Layers className="h-3.5 w-3.5 shrink-0 text-[var(--ide-accent)]" />
          )}
          <span className="truncate font-mono text-[10.5px] font-semibold uppercase tracking-wider text-[var(--ide-text-bright)]">
            {panelTitle}
          </span>
          {isPresentation && (
            <span className="rounded bg-[var(--ide-bg-panel)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--ide-text-muted)]">
              Slides {aspectRatio}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {isPresentation && onAddSlide && canEdit && (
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

          {!isWelcomeActive && onOpenGenerateAi && (
            <button
              type="button"
              data-testid="bottom-panel-generate-ai-btn"
              onClick={onOpenGenerateAi}
              className="inline-flex h-6 items-center gap-1 rounded bg-[var(--ide-accent)] px-2.5 text-[11px] font-semibold text-white transition hover:brightness-110"
              title="Generate konten otomatis dengan AI"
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
            title="Tutup panel (Ctrl+J)"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Body Content */}
      <div className="flex-1 overflow-auto p-3">
        {isWelcomeActive ? (
          <div className="flex h-full items-center justify-between gap-4 rounded border border-[var(--ide-border)] bg-[var(--ide-bg-panel)] px-4 py-3 text-[12px] text-[var(--ide-text-muted)]">
            <div className="flex items-center gap-2.5">
              <FileText className="h-4 w-4 text-[var(--ide-accent)]" />
              <span>Buka dokumen atau buat presentasi Slides dari panel kiri untuk meninjau daftar slide, halaman, dan Generate AI.</span>
            </div>
          </div>
        ) : isPresentation ? (
          <div className="flex items-stretch gap-3 overflow-x-auto pb-1">
            {slides.map((slideNodes, idx) => {
              const preview = summarizeSlidePreview(slideNodes);
              const isCurrent = idx === activeSlideIndex;
              return (
                <button
                  key={`slide-card-${idx}`}
                  type="button"
                  data-testid={`bottom-panel-slide-${idx + 1}`}
                  onClick={() => onSelectSlide?.(idx)}
                  className={`group flex w-[210px] shrink-0 flex-col overflow-hidden rounded border text-left transition ${
                    isCurrent
                      ? 'border-[var(--ide-accent)] ring-1 ring-[var(--ide-accent)]'
                      : 'border-[var(--ide-border)] hover:border-[var(--ide-accent)]/70'
                  }`}
                >
                  <div
                    className="relative flex w-full flex-col justify-between p-2.5 text-left"
                    style={{
                      aspectRatio: aspectRatio === '4:3' ? '4 / 3' : '16 / 9',
                      backgroundColor: pageColor || '#ffffff',
                      color: '#0f172a',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded bg-slate-900/10 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-slate-800">
                        Slide {idx + 1} / {slides.length}
                      </span>
                      <span className="font-mono text-[9px] text-slate-500">
                        {aspectRatio}
                      </span>
                    </div>
                    <div className="my-auto space-y-1 pt-1">
                      <div className="line-clamp-2 text-[11px] font-bold leading-tight text-slate-900">
                        {preview.title}
                      </div>
                      <div className="line-clamp-2 text-[9.5px] leading-snug text-slate-600">
                        {preview.subtitle}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {/* Halaman 1..N chips */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 font-mono text-[10px] uppercase tracking-wider text-[var(--ide-text-muted)]">
                Halaman:
              </span>
              {pageNumbers.map((pageNum) => (
                <button
                  key={`nav-page-${pageNum}`}
                  type="button"
                  onClick={() => onSelectPage?.(pageNum)}
                  className="rounded border border-[var(--ide-border)] bg-[var(--ide-bg-panel)] px-2.5 py-1 font-mono text-[11px] text-[var(--ide-text)] transition hover:border-[var(--ide-accent)] hover:text-[var(--ide-text-bright)]"
                >
                  Hal {pageNum}
                </button>
              ))}
            </div>

            {/* Heading outline or compact summary */}
            {outline.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {outline.slice(0, 12).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectHeading?.(item.pos)}
                    className="max-w-[220px] truncate rounded border border-[var(--ide-border)] bg-[var(--ide-bg-root)] px-2 py-1 text-[11px] text-[var(--ide-text-muted)] transition hover:border-[var(--ide-accent)] hover:text-[var(--ide-text-bright)]"
                    title={item.text}
                  >
                    <span className="mr-1 font-mono text-[9.5px] text-[var(--ide-accent)]">
                      H{item.level}
                    </span>
                    {item.text}
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-4 text-[11.5px] text-[var(--ide-text-muted)]">
                <span>
                  Kata: <strong className="font-mono text-[var(--ide-text-bright)]">{stats.words.toLocaleString('id-ID')}</strong>
                </span>
                <span>
                  Paragraf: <strong className="font-mono text-[var(--ide-text-bright)]">{stats.paragraphs.toLocaleString('id-ID')}</strong>
                </span>
                <span>
                  Karakter: <strong className="font-mono text-[var(--ide-text-bright)]">{stats.characters.toLocaleString('id-ID')}</strong>
                </span>
                <span>
                  Estimasi Baca: <strong className="font-mono text-[var(--ide-text-bright)]">{stats.readingTimeMinutes} mnt</strong>
                </span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
