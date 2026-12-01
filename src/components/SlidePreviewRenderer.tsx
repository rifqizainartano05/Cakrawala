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
            lineHeight: 1.46,
            marginBottom: cellSurfaceBg ? '4px' : '8px',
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
        <div
          key={`img-${idx}`}
          style={{
            display: 'flex',
            justifyContent: justify,
            margin: cellSurfaceBg ? '4px 0' : '8px 0',
          }}
        >
          <img
            src={String(node.attrs.src)}
            alt={String(node.attrs.alt || '')}
            style={{
              width: String(node.attrs.widthPct || '70%'),
              maxWidth: '100%',
              maxHeight: cellSurfaceBg ? '240px' : '260px',
              objectFit: 'contain',
              borderRadius: '6px',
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
                        padding: isCardGrid ? '8px 14px' : isBorderless ? '8px 10px' : '6px 10px',
                        backgroundColor: bg,
                        color: cellDark ? '#F8FAFC' : '#0F172A',
                        fontWeight: isTh ? 700 : undefined,
                        verticalAlign: isCardGrid ? 'middle' : 'top',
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
        <defs>
          <pattern id="bauhaus-grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#1E3A8A" strokeOpacity="0.045" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="960" height="540" fill="url(#bauhaus-grid)" />
        {isCover ? (
          <>
            {/* Asymmetric Swiss Cobalt architectural field on right half */}
            <rect x="520" y="0" width="440" height="540" fill="#EFF6FF" />
            <rect x="520" y="0" width="3" height="540" fill="#1E3A8A" opacity="0.16" />
            <circle cx="885" cy="88" r="110" fill="#DBEAFE" opacity="0.7" />
            <path d="M 800 540 A 160 160 0 0 1 960 380 L 960 540 Z" fill="#1E3A8A" opacity="0.1" />
            <rect x="0" y="0" width="10" height="540" fill="#1E3A8A" />
            <rect x="0" y="0" width="10" height="140" fill="#D97706" />
            <rect x="10" y="534" width="950" height="6" fill="#1E3A8A" opacity="0.14" />
          </>
        ) : (
          <>
            <rect x="0" y="0" width="6" height="540" fill="#1E3A8A" />
            <rect x="0" y="0" width="6" height="92" fill="#D97706" />
            <rect x="0" y="534" width="960" height="6" fill="#EFF6FF" />
            <line x1="54" y1="510" x2="906" y2="510" stroke="#DBEAFE" strokeWidth="1" />
            <path d="M 960 0 L 960 74 A 74 74 0 0 1 886 0 Z" fill="#EFF6FF" />
            <circle cx="924" cy="30" r="7" fill="#D97706" opacity="0.85" />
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
        <rect x="0" y="0" width="960" height="5" fill="#0F172A" />
        <rect x="0" y="0" width="210" height="5" fill="#2563EB" />
        {isCover ? (
          <>
            <rect x="500" y="5" width="460" height="535" fill="#F1F5F9" />
            <line x1="500" y1="28" x2="500" y2="512" stroke="#CBD5E1" strokeWidth="1" />
            <path d="M 740 540 L 960 320 L 960 540 Z" fill="#E2E8F0" opacity="0.6" />
            <rect x="28" y="514" width="120" height="2" fill="#2563EB" opacity="0.45" />
          </>
        ) : (
          <>
            <rect x="0" y="5" width="100%" height="18" fill="#F8FAFC" opacity="0.7" />
            <line x1="54" y1="508" x2="906" y2="508" stroke="#E2E8F0" strokeWidth="1" />
            <rect x="54" y="508" width="64" height="2" fill="#2563EB" />
            <rect x="954" y="5" width="6" height="535" fill="#E2E8F0" />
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
          <pattern id="obs-precision-grid" width="32" height="32" patternUnits="userSpaceOnUse">
            <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#1E293B" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="960" height="540" fill="url(#obs-precision-grid)" />
        {isCover && (
          <>
            <rect x="515" y="0" width="445" height="540" fill="#111C33" opacity="0.72" />
            <line x1="515" y1="0" x2="515" y2="540" stroke="#38BDF8" strokeOpacity="0.22" strokeWidth="1.5" />
            <circle cx="880" cy="460" r="140" fill="none" stroke="#38BDF8" strokeOpacity="0.12" strokeWidth="1.5" />
          </>
        )}
        <rect x="0" y="0" width="960" height="3" fill="#38BDF8" opacity="0.75" />
        <rect x="20" y="20" width="920" height="500" fill="none" stroke="#334155" strokeWidth="1" />
        <path d="M 20 44 L 20 20 L 44 20" fill="none" stroke="#38BDF8" strokeWidth="2.5" />
        <path d="M 916 20 L 940 20 L 940 44" fill="none" stroke="#10B981" strokeWidth="2.5" />
        <path d="M 20 496 L 20 520 L 44 520" fill="none" stroke="#38BDF8" strokeWidth="2.5" />
        <path d="M 916 520 L 940 520 L 940 496" fill="none" stroke="#10B981" strokeWidth="2.5" />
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
            <rect x="510" y="0" width="450" height="540" fill="#F2EBE0" />
            <circle cx="845" cy="435" r="145" fill="#E8DCCB" opacity="0.7" />
          </>
        ) : (
          <rect x="0" y="514" width="960" height="26" fill="#F4EDE3" opacity="0.75" />
        )}
        <rect x="0" y="0" width="960" height="5" fill="#9A3412" />
        <rect x="22" y="22" width="916" height="496" fill="none" stroke="#E5DACB" strokeWidth="1.25" />
        <line x1="22" y1="504" x2="938" y2="504" stroke="#E5DACB" strokeWidth="1" />
        <rect x="22" y="22" width="96" height="3" fill="#9A3412" />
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
        {isCover && (
          <>
            <rect x="515" y="0" width="445" height="540" fill="#ECFDF5" />
            <path d="M 960 0 L 960 220 A 220 220 0 0 1 740 0 Z" fill="#D1FAE5" opacity="0.75" />
          </>
        )}
        <rect x="0" y="0" width="8" height="540" fill="#065F46" />
        <rect x="0" y="0" width="8" height="120" fill="#10B981" />
        <rect x="8" y="0" width="952" height="3" fill="#065F46" opacity="0.2" />
        <line x1="54" y1="510" x2="906" y2="510" stroke="#D1FAE5" strokeWidth="1.5" />
        <circle cx="916" cy="34" r="6" fill="#10B981" opacity="0.6" />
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
        {isCover && (
          <>
            <rect x="512" y="0" width="448" height="540" fill="#E9F2E9" />
            <circle cx="870" cy="445" r="130" fill="#DCFCE7" opacity="0.9" />
          </>
        )}
        <rect x="0" y="0" width="960" height="5" fill="#14532D" />
        <rect x="18" y="18" width="924" height="504" rx="6" fill="none" stroke="#CFE3CF" strokeWidth="1.25" />
        <rect x="18" y="18" width="110" height="3" fill="#65A30D" />
        <line x1="54" y1="506" x2="906" y2="506" stroke="#CFE3CF" strokeWidth="1" />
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
        <defs>
          <pattern id="amber-grid" width="48" height="48" patternUnits="userSpaceOnUse">
            <path d="M 48 0 L 0 0 0 48" fill="none" stroke="#F8FAFC" strokeOpacity="0.035" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="960" height="540" fill="url(#amber-grid)" />
        {isCover && (
          <>
            <rect x="510" y="0" width="450" height="540" fill="#0B1324" opacity="0.68" />
            <path d="M 960 320 L 740 540 L 960 540 Z" fill="#F59E0B" opacity="0.08" />
          </>
        )}
        <rect x="0" y="0" width="960" height="4" fill="#F59E0B" />
        <rect x="0" y="536" width="960" height="4" fill="#334155" />
        <rect x="20" y="20" width="920" height="500" fill="none" stroke="#334155" strokeWidth="1" />
        <rect x="20" y="20" width="90" height="3" fill="#F59E0B" />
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
        {isCover && (
          <rect x="515" y="0" width="445" height="540" fill="#F2ECE1" />
        )}
        <rect x="0" y="0" width="960" height="6" fill="#7F1D1D" />
        <rect x="24" y="24" width="912" height="492" fill="none" stroke="#E5DEC9" strokeWidth="1.25" />
        <rect x="24" y="24" width="128" height="3" fill="#7F1D1D" />
        <line x1="54" y1="502" x2="906" y2="502" stroke="#E5DEC9" strokeWidth="1" />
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
        <defs>
          <pattern id="swiss-dots" width="24" height="24" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="0.85" fill="#94A3B8" opacity="0.22" />
          </pattern>
        </defs>
        <rect width="960" height="540" fill="url(#swiss-dots)" />
        {isCover && (
          <rect x="512" y="0" width="448" height="540" fill="#F1F5F9" opacity="0.85" />
        )}
        <rect x="20" y="20" width="920" height="500" fill="none" stroke="#E2E8F0" strokeWidth="1.25" />
        <rect x="0" y="0" width="960" height="4" fill="#111827" />
        <rect x="0" y="0" width="180" height="4" fill="#2563EB" />
        <line x1="54" y1="506" x2="906" y2="506" stroke="#E2E8F0" strokeWidth="1" />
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
