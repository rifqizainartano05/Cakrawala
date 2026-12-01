import React from 'react';
import type { JSONContent } from '@tiptap/core';
import type { SlideDecorTheme, SlideTransitionEffect } from '../types/document';

export interface SlideTransitionOption {
  id: SlideTransitionEffect;
  label: string;
  badge: string;
  animClass: string;
}

export const SLIDE_TRANSITION_OPTIONS: SlideTransitionOption[] = [
  { id: 'none', label: 'Tanpa Animasi', badge: 'Polos', animClass: '' },
  { id: 'flash', label: 'Kedip (Flash)', badge: 'Kedip', animClass: 'slide-anim-flash' },
  { id: 'fade', label: 'Fade Elegan', badge: 'Fade', animClass: 'slide-anim-fade' },
  { id: 'slide', label: 'Geser (Slide)', badge: 'Geser', animClass: 'slide-anim-slide' },
  { id: 'zoom', label: 'Zoom Sinematik', badge: 'Zoom', animClass: 'slide-anim-zoom' },
  { id: 'flip', label: 'Flip 3D', badge: 'Flip', animClass: 'slide-anim-flip' },
  { id: 'wipe', label: 'Tirai (Wipe)', badge: 'Tirai', animClass: 'slide-anim-wipe' },
  { id: 'bounce', label: 'Pantul Halus', badge: 'Pantul', animClass: 'slide-anim-bounce' },
];

export function getSlideTransitionMeta(effect?: SlideTransitionEffect): SlideTransitionOption {
  return (
    SLIDE_TRANSITION_OPTIONS.find((item) => item.id === effect) || SLIDE_TRANSITION_OPTIONS[2]
  );
}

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
    if (t) {
      if (/^(slide(\s+\d+)?|slide kosong)$/i.test(t)) return 'Slide';
      return t;
    }
  }
  return 'Slide';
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
        <rect x="0" y="0" width="960" height="4" fill="#0B4F9E" />
        <rect x="0" y="536" width="960" height="4" fill="#0B4F9E" />
        {isCover ? (
          <>
            {/* Top-left Bauhaus Amber & Cobalt illustration */}
            <path d="M 34 14 L 41 32 L 59 39 L 41 46 L 34 64 L 27 46 L 9 39 L 27 32 Z" fill="#F59E0B" />
            <path d="M 76 22 A 22 22 0 0 1 120 22 Z" fill="#F59E0B" />
            <path d="M 80 50 A 18 18 0 0 1 116 50 Z" fill="#0B4F9E" />
            <path d="M 0 64 A 62 62 0 0 1 62 126 L 0 126 Z" fill="#0B4F9E" />
            <circle cx="22" cy="100" r="8" fill="#FFFFFF" />
            <path d="M 68 58 L 126 58 L 126 84 A 48 48 0 0 1 68 126 Z" fill="#F59E0B" />
            <path d="M 92 78 L 96 89 L 107 93 L 96 97 L 92 108 L 88 97 L 77 93 L 88 89 Z" fill="#FFFFFF" />

            {/* Top-right balanced accent cluster */}
            <path d="M 960 0 L 960 72 A 72 72 0 0 1 888 0 Z" fill="#0B4F9E" opacity="0.14" />
            <circle cx="924" cy="36" r="14" fill="#0B4F9E" />
            <path d="M 870 24 L 875 35 L 886 40 L 875 45 L 870 56 L 865 45 L 854 40 L 865 35 Z" fill="#F59E0B" />

            {/* Bottom-left balanced accent cluster */}
            <path d="M 0 540 L 0 468 A 72 72 0 0 1 72 540 Z" fill="#F59E0B" />
            <circle cx="92" cy="504" r="14" fill="#0B4F9E" />
            <path d="M 18 446 A 24 24 0 0 1 42 470 L 18 470 Z" fill="#0B4F9E" />

            {/* Bottom-right interlocking arcs */}
            <path d="M 872 396 A 48 48 0 0 0 824 444 L 824 458 L 872 458 L 872 442 A 20 20 0 0 1 892 422 Z" fill="#0B4F9E" />
            <path d="M 882 410 A 28 28 0 0 1 910 438 L 882 438 Z" fill="#F59E0B" />
            <circle cx="932" cy="416" r="15" fill="#0B4F9E" />
            <path d="M 818 536 A 40 40 0 0 1 898 536 Z" fill="#0B4F9E" />
            <path d="M 888 536 A 68 68 0 0 1 956 468 L 956 536 Z" fill="#F59E0B" />
          </>
        ) : (
          <>
            {/* 4-corner subtle balanced frame for content slides */}
            <path d="M 0 4 L 56 4 A 52 52 0 0 1 4 56 L 0 56 Z" fill="#0B4F9E" opacity="0.14" />
            <path d="M 960 4 L 960 56 A 52 52 0 0 1 904 4 Z" fill="#0B4F9E" />
            <circle cx="888" cy="24" r="9" fill="#F59E0B" />
            <path d="M 0 536 L 0 484 A 52 52 0 0 1 52 536 Z" fill="#F59E0B" />
            <path d="M 960 536 L 908 536 A 52 52 0 0 1 960 484 Z" fill="#0B4F9E" opacity="0.14" />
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
        <rect x="0" y="0" width="8" height="540" fill="#1D4ED8" />
        <rect x="952" y="0" width="8" height="540" fill="#DBEAFE" />
        <rect x="8" y="0" width="944" height="4" fill="#1D4ED8" opacity="0.2" />
        <rect x="8" y="536" width="944" height="4" fill="#1D4ED8" opacity="0.2" />
        <path d="M 840 0 L 952 0 L 952 96 Z" fill="#EFF6FF" />
        <path d="M 8 444 L 8 536 L 120 536 Z" fill="#EFF6FF" />
        <circle cx="920" cy="34" r="10" fill="#1D4ED8" opacity="0.18" />
        <circle cx="38" cy="506" r="10" fill="#1D4ED8" opacity="0.18" />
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
            <circle cx="2" cy="2" r="1" fill="#38BDF8" opacity="0.14" />
          </pattern>
        </defs>
        <rect width="960" height="540" fill="url(#obs-dots)" />
        <rect x="16" y="16" width="928" height="508" fill="none" stroke="#1E293B" strokeWidth="1.5" />
        <path d="M 16 48 L 16 16 L 48 16" fill="none" stroke="#38BDF8" strokeWidth="3" />
        <path d="M 912 16 L 944 16 L 944 48" fill="none" stroke="#38BDF8" strokeWidth="3" />
        <path d="M 16 492 L 16 524 L 48 524" fill="none" stroke="#38BDF8" strokeWidth="3" />
        <path d="M 912 524 L 944 524 L 944 492" fill="none" stroke="#38BDF8" strokeWidth="3" />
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
        <rect x="18" y="18" width="924" height="504" fill="none" stroke="#E2D8C7" strokeWidth="1.5" />
        <rect x="0" y="0" width="960" height="4" fill="#9A3412" />
        <rect x="0" y="536" width="960" height="4" fill="#9A3412" />
        <path d="M 960 0 L 960 112 A 112 112 0 0 1 848 0 Z" fill="#F2ECE1" />
        <path d="M 0 540 L 0 428 A 112 112 0 0 1 112 540 Z" fill="#F2ECE1" />
        <path d="M 960 0 L 960 76 A 76 76 0 0 1 884 0 Z" fill="none" stroke="#9A3412" strokeWidth="1.5" opacity="0.32" />
        <path d="M 0 540 L 0 464 A 76 76 0 0 1 76 540 Z" fill="none" stroke="#9A3412" strokeWidth="1.5" opacity="0.32" />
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
        <rect x="0" y="534" width="960" height="6" fill="#065F46" />
        <path d="M 0 6 L 96 6 A 90 90 0 0 1 6 96 L 0 96 Z" fill="#ECFDF5" />
        <path d="M 864 534 A 90 90 0 0 1 954 444 L 960 534 Z" fill="#ECFDF5" />
        <circle cx="32" cy="36" r="10" fill="#10B981" opacity="0.25" />
        <circle cx="928" cy="502" r="14" fill="#10B981" opacity="0.25" />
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
        <rect x="16" y="16" width="928" height="508" rx="8" fill="none" stroke="#BBF7D0" strokeWidth="1.5" />
        <path d="M 0 0 L 116 0 L 0 116 Z" fill="#DCFCE7" />
        <path d="M 960 0 L 860 0 L 960 100 Z" fill="#14532D" opacity="0.08" />
        <path d="M 0 540 L 100 540 L 0 440 Z" fill="#14532D" opacity="0.08" />
        <path d="M 960 540 L 844 540 L 960 424 Z" fill="#DCFCE7" />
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
        <rect x="0" y="535" width="960" height="5" fill="#F59E0B" />
        <rect x="18" y="18" width="924" height="504" fill="none" stroke="#334155" strokeWidth="1.5" />
        <path d="M 960 5 L 820 5 L 960 145 Z" fill="#0F172A" opacity="0.55" />
        <path d="M 0 535 L 140 535 L 0 395 Z" fill="#0F172A" opacity="0.55" />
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
        <rect x="20" y="20" width="160" height="4" fill="#7F1D1D" />
        <rect x="780" y="516" width="160" height="4" fill="#7F1D1D" />
        <circle cx="924" cy="36" r="5" fill="#7F1D1D" opacity="0.35" />
        <circle cx="36" cy="504" r="5" fill="#7F1D1D" opacity="0.35" />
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
        <rect x="22" y="22" width="916" height="496" fill="none" stroke="#F1F5F9" strokeWidth="1.5" />
        <path d="M 22 46 L 22 22 L 46 22" fill="none" stroke="#94A3B8" strokeWidth="2" />
        <path d="M 914 22 L 938 22 L 938 46" fill="none" stroke="#94A3B8" strokeWidth="2" />
        <path d="M 22 494 L 22 518 L 46 518" fill="none" stroke="#94A3B8" strokeWidth="2" />
        <path d="M 914 518 L 938 518 L 938 494" fill="none" stroke="#94A3B8" strokeWidth="2" />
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
  paddingCss = '48px 54px',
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
        className="pointer-events-none relative flex flex-col justify-start select-none overflow-hidden"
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
        <div className="relative z-10 my-auto w-full">{renderMiniBlocks(nodes, darkSlideBg)}</div>
      </div>
    </div>
  );
};
