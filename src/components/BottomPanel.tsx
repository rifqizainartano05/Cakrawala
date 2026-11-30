import React, { useMemo, useState } from 'react';
import type { JSONContent } from '@tiptap/core';
import { ChevronLeft, ChevronRight, Layers, Plus, Presentation, Sparkles, Trash2, X } from 'lucide-react';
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
  onMoveSlide?: (fromIndex: number, toIndex: number) => void;
  onDeleteSlide?: (slideIndex: number) => void;
  onOpenGenerateAi?: () => void;
}

function isDarkHexColor(hex?: string): boolean {
  if (!hex || !hex.startsWith('#')) return false;
  const clean = hex.slice(1);
  if (clean.length !== 6 && clean.length !== 3) return false;
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum < 0.45;
}

function extractTextFromJsonNode(node: JSONContent | undefined): string {
  if (!node) return '';
  if (typeof node.text === 'string') return node.text;
  if (!Array.isArray(node.content)) return '';
  return node.content
    .map((child) => extractTextFromJsonNode(child))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractSlideTitle(nodes: JSONContent[]): string {
  for (const node of nodes) {
    if (node.type === 'pageBreak') continue;
    const t = extractTextFromJsonNode(node);
    if (t) return t;
  }
  return 'Slide kosong';
}

const renderMiniInline = (nodes: JSONContent[] | undefined, darkBg: boolean): React.ReactNode => {
  if (!nodes || nodes.length === 0) return '\u00A0';
  return nodes.map((node, i) => {
    if (node.type === 'hardBreak') return <br key={`br-${i}`} />;
    if (node.type === 'image' && node.attrs?.src) {
      return (
        <img
          key={`inline-img-${i}`}
          src={String(node.attrs.src)}
          alt=""
          style={{ maxHeight: 160, width: String(node.attrs.widthPct || '60%'), display: 'inline-block' }}
        />
      );
    }
    if (node.type !== 'text') {
      return <React.Fragment key={`n-${i}`}>{renderMiniInline(node.content, darkBg)}</React.Fragment>;
    }
    const marks = node.marks || [];
    const textStyle = marks.find((m) => m.type === 'textStyle')?.attrs || {};
    const highlight = marks.find((m) => m.type === 'highlight')?.attrs;
    const isBold = marks.some((m) => m.type === 'bold');
    const isItalic = marks.some((m) => m.type === 'italic');
    const isUnderline = marks.some((m) => m.type === 'underline');
    const isStrike = marks.some((m) => m.type === 'strike');
    const isCode = marks.some((m) => m.type === 'code');

    const deco = [isUnderline ? 'underline' : '', isStrike ? 'line-through' : '']
      .filter(Boolean)
      .join(' ');

    return (
      <span
        key={`t-${i}`}
        style={{
          fontWeight: isBold ? 700 : undefined,
          fontStyle: isItalic ? 'italic' : undefined,
          textDecoration: deco || undefined,
          color: textStyle.color || undefined,
          fontSize: textStyle.fontSize || undefined,
          fontFamily: textStyle.fontFamily || undefined,
          backgroundColor: highlight?.color || (isCode ? (darkBg ? '#334155' : '#F1F5F9') : undefined),
          padding: isCode ? '0 3px' : undefined,
          borderRadius: isCode ? '3px' : undefined,
        }}
      >
        {node.text}
      </span>
    );
  });
};

const renderMiniBlocks = (nodes: JSONContent[] | undefined, darkBg: boolean): React.ReactNode => {
  if (!nodes || nodes.length === 0) return null;
  return nodes.map((node, idx) => {
    if (node.type === 'pageBreak') return null;

    if (node.type === 'heading') {
      const lvl = Number(node.attrs?.level || 1);
      const fs = lvl === 1 ? '28px' : lvl === 2 ? '21px' : lvl === 3 ? '17px' : '15px';
      return (
        <div
          key={`h-${idx}`}
          style={{
            fontSize: fs,
            fontWeight: 700,
            lineHeight: 1.25,
            marginBottom: '10px',
            textAlign: (node.attrs?.textAlign as React.CSSProperties['textAlign']) || 'left',
          }}
        >
          {renderMiniInline(node.content, darkBg)}
        </div>
      );
    }

    if (node.type === 'paragraph') {
      return (
        <p
          key={`p-${idx}`}
          style={{
            fontSize: '15px',
            lineHeight: 1.5,
            marginBottom: '8px',
            textAlign: (node.attrs?.textAlign as React.CSSProperties['textAlign']) || 'left',
          }}
        >
          {renderMiniInline(node.content, darkBg)}
        </p>
      );
    }

    if (node.type === 'bulletList' || node.type === 'orderedList' || node.type === 'taskList') {
      const isOrdered = node.type === 'orderedList';
      return (
        <div key={`list-${idx}`} style={{ marginBottom: '8px', paddingLeft: '18px' }}>
          {(node.content || []).map((li, liIdx) => (
            <div key={`li-${liIdx}`} style={{ display: 'flex', gap: '8px', marginBottom: '4px', fontSize: '15px' }}>
              <span style={{ opacity: 0.75, fontWeight: 600 }}>
                {node.type === 'taskList' ? (li.attrs?.checked ? '☑' : '☐') : isOrdered ? `${liIdx + 1}.` : '•'}
              </span>
              <div style={{ flex: 1 }}>{renderMiniBlocks(li.content, darkBg)}</div>
            </div>
          ))}
        </div>
      );
    }

    if (node.type === 'blockquote') {
      return (
        <div
          key={`bq-${idx}`}
          style={{
            borderLeft: '4px solid #94A3B8',
            paddingLeft: '14px',
            fontStyle: 'italic',
            opacity: 0.85,
            marginBottom: '10px',
          }}
        >
          {renderMiniBlocks(node.content, darkBg)}
        </div>
      );
    }

    if (node.type === 'callout') {
      return (
        <div
          key={`co-${idx}`}
          style={{
            borderLeft: '5px solid #2563EB',
            backgroundColor: darkBg ? 'rgba(37,99,235,0.18)' : '#EFF6FF',
            padding: '10px 14px',
            borderRadius: '6px',
            marginBottom: '10px',
          }}
        >
          {renderMiniBlocks(node.content, darkBg)}
        </div>
      );
    }

    if (node.type === 'horizontalRule') {
      return (
        <hr
          key={`hr-${idx}`}
          style={{
            border: 'none',
            borderTop: `2px solid ${darkBg ? '#475569' : '#CBD5E1'}`,
            margin: '12px 0',
          }}
        />
      );
    }

    if (node.type === 'image' && node.attrs?.src) {
      const align = String(node.attrs?.align || 'center');
      const justify = align === 'left' ? 'flex-start' : align === 'right' ? 'flex-end' : 'center';
      return (
        <div key={`img-${idx}`} style={{ display: 'flex', justifyContent: justify, margin: '8px 0' }}>
          <img
            src={String(node.attrs.src)}
            alt={String(node.attrs.alt || '')}
            style={{
              width: String(node.attrs.widthPct || '70%'),
              maxWidth: '100%',
              maxHeight: '260px',
              objectFit: 'contain',
              borderRadius: '3px',
            }}
          />
        </div>
      );
    }

    if (node.type === 'table') {
      const isBorderless = Boolean(node.attrs?.borderless);
      return (
        <table
          key={`tbl-${idx}`}
          style={{
            width: '100%',
            borderCollapse: 'collapse',
            marginBottom: '10px',
            fontSize: '13px',
          }}
        >
          <tbody>
            {(node.content || []).map((row, rIdx) => (
              <tr key={`r-${rIdx}`}>
                {(row.content || []).map((cell, cIdx) => {
                  const isTh = cell.type === 'tableHeader';
                  const bg = cell.attrs?.backgroundColor || (isTh && !isBorderless ? '#F1F5F9' : undefined);
                  return (
                    <td
                      key={`c-${cIdx}`}
                      style={{
                        border: isBorderless ? 'none' : `1px solid ${darkBg ? '#475569' : '#CBD5E1'}`,
                        padding: '6px 10px',
                        backgroundColor: bg,
                        color: bg && !darkBg ? '#0F172A' : undefined,
                        fontWeight: isTh ? 700 : undefined,
                        verticalAlign: 'top',
                      }}
                    >
                      {renderMiniBlocks(cell.content, darkBg)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      );
    }

    return null;
  });
};

export const BottomPanel: React.FC<BottomPanelProps> = ({
  isOpen,
  height,
  onClose,
  isWelcomeActive = false,
  docKind = 'document',
  content,
  aspectRatio = '16:9',
  pageColor = '#ffffff',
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

  const baseW = 960;
  const baseH = aspectRatio === '4:3' ? 720 : 540;
  const thumbW = 224;
  const scale = thumbW / baseW;
  const thumbH = Math.round(baseH * scale);
  const darkSlideBg = isDarkHexColor(pageColor);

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
            const titleText = extractSlideTitle(slideNodes);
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
                <div
                  className="relative overflow-hidden"
                  style={{
                    width: thumbW,
                    height: thumbH,
                    backgroundColor: pageColor || '#ffffff',
                  }}
                >
                  <div
                    className="pointer-events-none select-none overflow-hidden"
                    style={{
                      width: baseW,
                      height: baseH,
                      padding: '44px 64px',
                      boxSizing: 'border-box',
                      transform: `scale(${scale})`,
                      transformOrigin: 'top left',
                      color: darkSlideBg ? '#F8FAFC' : '#0F172A',
                      fontFamily: 'Arial, Inter, sans-serif',
                    }}
                  >
                    {renderMiniBlocks(slideNodes, darkSlideBg)}
                  </div>
                </div>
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
