import React from 'react';
import type { JSONContent } from '@tiptap/core';
import type { SlideDecorTheme } from '../types/document';

export function isDarkHexColor(hex?: string): boolean {
  if (!hex || !hex.startsWith('#')) return false;
  const clean = hex.slice(1).trim();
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
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return false;
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum < 0.45;
}

export function extractTextFromJsonNode(node: JSONContent | undefined): string {
  if (!node) return '';
  if (typeof node.text === 'string') return node.text;
  if (!Array.isArray(node.content)) return '';
  return node.content
    .map((child) => extractTextFromJsonNode(child))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractSlideTitle(nodes: JSONContent[]): string {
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
          style={{
            maxHeight: 160,
            width: String(node.attrs.widthPct || '60%'),
            display: 'inline-block',
          }}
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
          backgroundColor:
            highlight?.color || (isCode ? (darkBg ? '#334155' : '#F1F5F9') : undefined),
          padding: isCode ? '0 3px' : undefined,
          borderRadius: isCode ? '3px' : undefined,
        }}
      >
        {node.text}
      </span>
    );
  });
};

export const renderMiniBlocks = (
  nodes: JSONContent[] | undefined,
  darkBg: boolean,
  cellSurfaceBg?: string
): React.ReactNode => {
  if (!nodes || nodes.length === 0) return null;
  const effectiveDark = cellSurfaceBg ? isDarkHexColor(cellSurfaceBg) : darkBg;

  return nodes.map((node, idx) => {
    if (node.type === 'pageBreak') return null;

    if (node.type === 'heading') {
      const lvl = Number(node.attrs?.level || 1);
      const fs =
        lvl === 1 ? '30px' : lvl === 2 ? '22px' : lvl === 3 ? '17.5px' : '15px';
      return (
        <div
          key={`h-${idx}`}
          style={{
            fontSize: fs,
            fontWeight: lvl === 1 ? 700 : 600,
            lineHeight: 1.24,
            letterSpacing: lvl === 1 ? '-0.02em' : '-0.01em',
            marginBottom: '10px',
            color: effectiveDark ? '#F8FAFC' : '#0F172A',
            textAlign: (node.attrs?.textAlign as React.CSSProperties['textAlign']) || 'left',
          }}
        >
          {renderMiniInline(node.content, effectiveDark)}
        </div>
      );
    }

    if (node.type === 'paragraph') {
      return (
        <p
          key={`p-${idx}`}
          style={{
            fontSize: '14.5px',
            lineHeight: 1.5,
            marginBottom: '8px',
            color: effectiveDark ? '#E2E8F0' : '#1E293B',
            textAlign: (node.attrs?.textAlign as React.CSSProperties['textAlign']) || 'left',
          }}
        >
          {renderMiniInline(node.content, effectiveDark)}
        </p>
      );
    }

    if (node.type === 'bulletList' || node.type === 'orderedList' || node.type === 'taskList') {
      const isOrdered = node.type === 'orderedList';
      return (
        <div key={`list-${idx}`} style={{ marginBottom: '8px', paddingLeft: '18px' }}>
          {(node.content || []).map((li, liIdx) => (
            <div
              key={`li-${liIdx}`}
              style={{
                display: 'flex',
                gap: '8px',
                marginBottom: '4px',
                fontSize: '14.5px',
                color: effectiveDark ? '#E2E8F0' : '#1E293B',
              }}
            >
              <span style={{ opacity: 0.78, fontWeight: 600 }}>
                {node.type === 'taskList'
                  ? li.attrs?.checked
                    ? '☑'
                    : '☐'
                  : isOrdered
                    ? `${liIdx + 1}.`
                    : '•'}
              </span>
              <div style={{ flex: 1 }}>{renderMiniBlocks(li.content, effectiveDark)}</div>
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
            borderLeft: `4px solid ${effectiveDark ? '#64748B' : '#94A3B8'}`,
            paddingLeft: '14px',
            fontStyle: 'italic',
            opacity: 0.9,
            marginBottom: '10px',
          }}
        >
          {renderMiniBlocks(node.content, effectiveDark)}
        </div>
      );
    }

    if (node.type === 'callout') {
      const variant = String(node.attrs?.variant || 'info');
      const shape = String(node.attrs?.shape || 'default');
      const customBg = typeof node.attrs?.bgColor === 'string' ? node.attrs.bgColor : undefined;
      const customBorder =
        typeof node.attrs?.borderColor === 'string' ? node.attrs.borderColor : undefined;
      const customText = typeof node.attrs?.textColor === 'string' ? node.attrs.textColor : undefined;

      const borderCol =
        customBorder ||
        (variant === 'tip'
          ? '#059669'
          : variant === 'warning'
            ? '#D97706'
            : variant === 'note'
              ? '#64748B'
              : '#2563EB');
      const bgCol =
        customBg ||
        (effectiveDark
          ? 'rgba(37,99,235,0.16)'
          : variant === 'tip'
            ? '#ECFDF5'
            : variant === 'warning'
              ? '#FFFBEB'
              : variant === 'note'
                ? '#F8FAFC'
                : '#EFF6FF');

      const pillDark = customBg ? isDarkHexColor(customBg) : effectiveDark;
      const isPill = shape === 'pill';
      const isOutlinePill = shape === 'outline-pill';
      const isCard = shape === 'card';

      return (
        <div
          key={`co-${idx}`}
          style={{
            border: isPill
              ? 'none'
              : isOutlinePill || isCard
                ? `1.5px solid ${borderCol}`
                : undefined,
            borderLeft: !isPill && !isOutlinePill && !isCard ? `5px solid ${borderCol}` : undefined,
            backgroundColor: bgCol,
            color: customText || (pillDark ? '#F8FAFC' : '#0F172A'),
            padding: isPill
              ? '8px 26px'
              : isOutlinePill
                ? '6px 20px'
                : isCard
                  ? '12px 18px'
                  : '10px 14px',
            borderRadius: isPill || isOutlinePill ? '9999px' : isCard ? '12px' : '6px',
            width: isPill || isOutlinePill ? 'fit-content' : undefined,
            maxWidth: isPill || isOutlinePill ? '92%' : undefined,
            margin: isPill || isOutlinePill ? '8px auto' : '0 0 10px 0',
            textAlign: isPill || isOutlinePill ? 'center' : undefined,
          }}
        >
          {renderMiniBlocks(node.content, pillDark, bgCol)}
        </div>
      );
    }

    if (node.type === 'horizontalRule') {
      return (
        <hr
          key={`hr-${idx}`}
          style={{
            border: 'none',
            borderTop: `2px solid ${effectiveDark ? '#475569' : '#CBD5E1'}`,
            margin: '12px 0',
          }}
        />
      );
    }

    if (node.type === 'image' && node.attrs?.src) {
      const align = String(node.attrs?.align || 'center');
      const justify =
        align === 'left' ? 'flex-start' : align === 'right' ? 'flex-end' : 'center';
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
      const isCardGrid = Boolean(node.attrs?.cardGrid);
      return (
        <table
          key={`tbl-${idx}`}
          style={{
            width: '100%',
            borderCollapse: isCardGrid ? 'separate' : 'collapse',
            borderSpacing: isCardGrid ? '12px 0' : undefined,
            marginBottom: '10px',
            fontSize: '13.5px',
            tableLayout: 'fixed',
          }}
        >
          <tbody>
            {(node.content || []).map((row, rIdx) => (
              <tr key={`r-${rIdx}`}>
                {(row.content || []).map((cell, cIdx) => {
                  const isTh = cell.type === 'tableHeader';
                  const explicitBg =
                    typeof cell.attrs?.backgroundColor === 'string' &&
                    cell.attrs.backgroundColor !== 'transparent'
                      ? cell.attrs.backgroundColor
                      : undefined;
                  const cellBorderCol =
                    typeof cell.attrs?.cellBorderColor === 'string'
                      ? cell.attrs.cellBorderColor
                      : undefined;
                  const cellRadius =
                    typeof cell.attrs?.cellRadius === 'string' ? cell.attrs.cellRadius : undefined;
                  const bg =
                    explicitBg ||
                    (isTh && !isBorderless ? (effectiveDark ? '#1F2430' : '#F1F5F9') : undefined);
                  const cellDark = bg ? isDarkHexColor(bg) : effectiveDark;
                  return (
                    <td
                      key={`c-${cIdx}`}
                      style={{
                        border: cellBorderCol
                          ? `1.5px solid ${cellBorderCol}`
                          : isBorderless
                            ? 'none'
                            : `1px solid ${effectiveDark ? '#475569' : '#CBD5E1'}`,
                        borderRadius: cellRadius || (isCardGrid && bg ? '10px' : undefined),
                        padding: isCardGrid ? '10px 16px' : isBorderless ? '8px 10px' : '6px 10px',
                        backgroundColor: bg,
                        color: cellDark ? '#F8FAFC' : '#0F172A',
                        fontWeight: isTh ? 700 : undefined,
                        verticalAlign: 'top',
                      }}
                    >
                      {renderMiniBlocks(cell.content, cellDark, bg)}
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

export interface SlideDecorLayerProps {
  decorTheme?: SlideDecorTheme;
  slideIndex?: number;
}

export const SlideDecorLayer: React.FC<SlideDecorLayerProps> = ({
  decorTheme = 'none',
  slideIndex = 0,
}) => {
  if (!decorTheme || decorTheme === 'none') return null;

  const isCover = slideIndex === 0;

  if (decorTheme === 'bauhaus-cobalt') {
    return (
      <svg
        viewBox="0 0 960 540"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full select-none"
      >
        {isCover ? (
          <>
            {/* Top-left Bauhaus Amber & Cobalt illustration */}
            <path d="M 38 14 L 46 36 L 68 44 L 46 52 L 38 74 L 30 52 L 8 44 L 30 36 Z" fill="#F59E0B" />
            <path d="M 88 26 A 26 26 0 0 1 140 26 Z" fill="#F59E0B" />
            <path d="M 92 60 A 22 22 0 0 1 136 60 Z" fill="#0B4F9E" />
            <path d="M 0 74 A 72 72 0 0 1 72 146 L 0 146 Z" fill="#0B4F9E" />
            <circle cx="26" cy="116" r="10" fill="#FFFFFF" />
            <path d="M 78 68 L 146 68 L 146 96 A 56 56 0 0 1 78 146 Z" fill="#F59E0B" />
            <path d="M 106 90 L 111 103 L 124 108 L 111 113 L 106 126 L 101 113 L 88 108 L 101 103 Z" fill="#FFFFFF" />

            {/* Bottom-right interlocking arcs */}
            <path d="M 858 380 A 56 56 0 0 0 802 436 L 802 452 L 858 452 L 858 434 A 24 24 0 0 1 882 410 Z" fill="#0B4F9E" />
            <path d="M 870 398 A 32 32 0 0 1 902 430 L 870 430 Z" fill="#F59E0B" />
            <circle cx="928" cy="404" r="18" fill="#0B4F9E" />
            <path d="M 796 540 A 46 46 0 0 1 888 540 Z" fill="#0B4F9E" />
            <path d="M 876 540 A 78 78 0 0 1 954 462 L 954 540 Z" fill="#F59E0B" />
          </>
        ) : (
          <>
            {/* Compact corner accents for interior slides so content stays 100% clear */}
            <path d="M 960 0 L 960 72 A 72 72 0 0 1 888 0 Z" fill="#0B4F9E" />
            <circle cx="868" cy="26" r="12" fill="#F59E0B" />
            <path d="M 0 540 L 0 492 A 48 48 0 0 1 48 540 Z" fill="#F59E0B" />
            <rect x="40" y="532" width="140" height="8" rx="4" fill="#0B4F9E" opacity="0.22" />
          </>
        )}
      </svg>
    );
  }

  if (decorTheme === 'executive-navy') {
    return (
      <svg
        viewBox="0 0 960 540"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full select-none"
      >
        <rect x="0" y="0" width="10" height="540" fill="#1D4ED8" />
        <rect x="10" y="0" width="950" height="4" fill="#E2E8F0" />
        {isCover && (
          <>
            <path d="M 820 0 L 960 0 L 960 140 Z" fill="#EFF6FF" />
            <circle cx="912" cy="48" r="16" fill="#1D4ED8" opacity="0.14" />
          </>
        )}
      </svg>
    );
  }

  if (decorTheme === 'obsidian-grid') {
    return (
      <svg
        viewBox="0 0 960 540"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full select-none"
      >
        <defs>
          <pattern id="obs-dots" width="28" height="28" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1" fill="#38BDF8" opacity="0.16" />
          </pattern>
        </defs>
        <rect width="960" height="540" fill="url(#obs-dots)" />
        <path d="M 960 0 L 760 0 L 960 200 Z" fill="#1E293B" opacity="0.65" />
        <rect x="0" y="0" width="6" height="540" fill="#38BDF8" />
      </svg>
    );
  }

  if (decorTheme === 'editorial-arch') {
    return (
      <svg
        viewBox="0 0 960 540"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full select-none"
      >
        {isCover ? (
          <>
            <path d="M 960 0 L 960 170 A 170 170 0 0 1 790 0 Z" fill="#F2ECE1" />
            <path d="M 960 0 L 960 112 A 112 112 0 0 1 848 0 Z" fill="none" stroke="#9A3412" strokeWidth="1.5" opacity="0.38" />
            <rect x="24" y="24" width="912" height="492" fill="none" stroke="#E7DFD1" strokeWidth="1" />
          </>
        ) : (
          <rect x="0" y="0" width="960" height="5" fill="#9A3412" />
        )}
      </svg>
    );
  }

  if (decorTheme === 'emerald-scholar') {
    return (
      <svg
        viewBox="0 0 960 540"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full select-none"
      >
        <rect x="0" y="0" width="960" height="6" fill="#065F46" />
        <path d="M 850 540 A 110 110 0 0 1 960 430 L 960 540 Z" fill="#ECFDF5" />
        <circle cx="922" cy="502" r="24" fill="#10B981" opacity="0.22" />
      </svg>
    );
  }

  if (decorTheme === 'botanical-sage') {
    return (
      <svg
        viewBox="0 0 960 540"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full select-none"
      >
        <path d="M 0 0 L 140 0 L 0 140 Z" fill="#DCFCE7" />
        <path d="M 960 540 L 820 540 L 960 400 Z" fill="#14532D" opacity="0.1" />
        <circle cx="920" cy="490" r="14" fill="#15803D" opacity="0.2" />
      </svg>
    );
  }

  if (decorTheme === 'amber-boardroom') {
    return (
      <svg
        viewBox="0 0 960 540"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full select-none"
      >
        <rect x="0" y="0" width="960" height="5" fill="#F59E0B" />
        <path d="M 960 360 L 790 540 L 960 540 Z" fill="#0F172A" opacity="0.7" />
        <rect x="32" y="510" width="120" height="3" fill="#F59E0B" opacity="0.55" />
      </svg>
    );
  }

  if (decorTheme === 'monograph-ivory') {
    return (
      <svg
        viewBox="0 0 960 540"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full select-none"
      >
        <rect x="20" y="20" width="920" height="500" fill="none" stroke="#E5DEC9" strokeWidth="1.5" />
        <rect x="20" y="20" width="180" height="4" fill="#7F1D1D" />
      </svg>
    );
  }

  if (decorTheme === 'swiss-minimal') {
    return (
      <svg
        viewBox="0 0 960 540"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full select-none"
      >
        <path d="M 28 52 L 28 28 L 52 28" fill="none" stroke="#CBD5E1" strokeWidth="1.5" />
        <path d="M 908 512 L 932 512 L 932 488" fill="none" stroke="#CBD5E1" strokeWidth="1.5" />
      </svg>
    );
  }

  return null;
};

export interface SlideMiniatureProps {
  nodes: JSONContent[];
  aspectRatio?: '16:9' | '4:3';
  pageColor?: string;
  decorTheme?: SlideDecorTheme;
  slideIndex?: number;
  thumbWidth: number;
  paddingCss?: string;
  className?: string;
}

export const SlideMiniature: React.FC<SlideMiniatureProps> = ({
  nodes,
  aspectRatio = '16:9',
  pageColor = '#FFFFFF',
  decorTheme = 'none',
  slideIndex = 0,
  thumbWidth,
  paddingCss = '48px 64px',
  className = '',
}) => {
  const baseW = 960;
  const baseH = aspectRatio === '4:3' ? 720 : 540;
  const scale = thumbWidth / baseW;
  const thumbH = Math.round(baseH * scale);
  const darkSlideBg = isDarkHexColor(pageColor);

  return (
    <div
      className={`relative overflow-hidden ${className}`}
      style={{
        width: thumbWidth,
        height: thumbH,
        backgroundColor: pageColor || '#FFFFFF',
      }}
    >
      <div
        className="pointer-events-none select-none overflow-hidden relative"
        style={{
          width: baseW,
          height: baseH,
          padding: paddingCss,
          boxSizing: 'border-box',
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
          color: darkSlideBg ? '#F8FAFC' : '#0F172A',
          fontFamily: 'Arial, Inter, sans-serif',
        }}
      >
        <SlideDecorLayer decorTheme={decorTheme} slideIndex={slideIndex} />
        <div className="relative z-10">{renderMiniBlocks(nodes, darkSlideBg)}</div>
      </div>
    </div>
  );
};
