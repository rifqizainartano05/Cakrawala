import React from 'react';
import type { JSONContent } from '@tiptap/core';
import { getSlideTransformReactStyle } from '../editor/extensions/SlideTransform';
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
    const txStyle = getSlideTransformReactStyle(node.attrs);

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
            ...txStyle,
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
            ...txStyle,
          }}
        >
          {renderMiniInline(node.content, effectiveDark)}
        </p>
      );
    }

    if (node.type === 'bulletList' || node.type === 'orderedList' || node.type === 'taskList') {
      const isOrdered = node.type === 'orderedList';
      return (
        <div key={`list-${idx}`} style={{ marginBottom: '8px', paddingLeft: '18px', ...txStyle }}>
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
            ...txStyle,
          }}
        >
          {renderMiniBlocks(node.content, effectiveDark)}
        </div>
      );
    }

    if (node.type === 'callout') {
      const variant = String(node.attrs?.variant || 'info');
      const shape = String(node.attrs?.shape || 'default');
      const align = String(node.attrs?.align || 'center');
      const accentDotsRaw = typeof node.attrs?.accentDots === 'string' ? node.attrs.accentDots : '';
      const dots = accentDotsRaw
        ? accentDotsRaw
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : [];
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
      const isFrame = shape === 'frame';

      if (isFrame) {
        return (
          <div
            key={`co-${idx}`}
            style={{
              border: `2px solid ${borderCol}`,
              borderRadius: '18px',
              padding: '12px 14px',
              margin: '8px 0',
              backgroundColor: 'transparent',
              ...txStyle,
            }}
          >
            {renderMiniBlocks(node.content, effectiveDark)}
          </div>
        );
      }

      if (isPill && align === 'left') {
        return (
          <div
            key={`co-${idx}`}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              margin: '6px 0 12px 0',
              maxWidth: '72%',
              flexWrap: 'wrap',
              ...txStyle,
            }}
          >
            <div
              style={{
                borderRadius: '9999px',
                backgroundColor: bgCol,
                color: customText || (pillDark ? '#F8FAFC' : '#0F172A'),
                padding: '6px 20px',
              }}
            >
              {renderMiniBlocks(node.content, pillDark, bgCol)}
            </div>
            {dots.map((dCol, dIdx) => (
              <span
                key={`dot-${dIdx}`}
                style={{
                  width: '26px',
                  height: '26px',
                  borderRadius: '9999px',
                  backgroundColor: dCol,
                  display: 'inline-block',
                  flexShrink: 0,
                }}
              />
            ))}
          </div>
        );
      }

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
                  ? '14px 18px'
                  : '10px 14px',
            borderRadius: isPill || isOutlinePill ? '9999px' : isCard ? '16px' : '6px',
            width: isPill || isOutlinePill ? 'fit-content' : undefined,
            maxWidth: isPill || isOutlinePill ? '92%' : undefined,
            margin:
              isPill || isOutlinePill
                ? align === 'left'
                  ? '6px 0 10px 0'
                  : '8px auto'
                : '0 0 10px 0',
            textAlign: (isPill || isOutlinePill) && align !== 'left' ? 'center' : undefined,
            ...txStyle,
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
            ...txStyle,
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
              ...txStyle,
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
            ...txStyle,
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
                  const explicitColW =
                    Array.isArray(cell.attrs?.colwidth) && typeof cell.attrs.colwidth[0] === 'number'
                      ? `${cell.attrs.colwidth[0]}px`
                      : undefined;
                  return (
                    <td
                      key={`c-${cIdx}`}
                      style={{
                        ...(explicitColW ? { width: explicitColW } : {}),
                        border: cellBorderCol
                          ? `1.5px solid ${cellBorderCol}`
                          : isBorderless
                            ? 'none'
                            : `1px solid ${effectiveDark ? '#475569' : '#CBD5E1'}`,
                        borderRadius: cellRadius || (isCardGrid && bg ? '16px' : undefined),
                        padding: isCardGrid ? '12px 16px' : isBorderless ? '8px 10px' : '6px 10px',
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
  totalSlides?: number;
}

type DecorPalette = {
  primary: string;
  secondary: string;
  softTint: string;
  punchBg: string;
  variant: 'bauhaus' | 'executive' | 'obsidian' | 'arch' | 'botanical' | 'swiss';
};

const DECOR_PALETTES: Record<Exclude<SlideDecorTheme, 'none'>, DecorPalette> = {
  'bauhaus-cobalt': {
    primary: '#0B4FC4',
    secondary: '#F59E0B',
    softTint: '#EFF6FF',
    punchBg: '#FFFFFF',
    variant: 'bauhaus',
  },
  'executive-navy': {
    primary: '#1D4ED8',
    secondary: '#F97316',
    softTint: '#EFF6FF',
    punchBg: '#FFFFFF',
    variant: 'executive',
  },
  'obsidian-grid': {
    primary: '#06B6D4',
    secondary: '#10B981',
    softTint: '#111C33',
    punchBg: '#0F172A',
    variant: 'obsidian',
  },
  'editorial-arch': {
    primary: '#B45309',
    secondary: '#0F766E',
    softTint: '#F6EDE3',
    punchBg: '#FFFDF9',
    variant: 'arch',
  },
  'emerald-scholar': {
    primary: '#047857',
    secondary: '#D97706',
    softTint: '#ECFDF5',
    punchBg: '#FFFFFF',
    variant: 'bauhaus',
  },
  'botanical-sage': {
    primary: '#15803D',
    secondary: '#EAB308',
    softTint: '#EAF4EA',
    punchBg: '#F9FCF9',
    variant: 'botanical',
  },
  'amber-boardroom': {
    primary: '#F59E0B',
    secondary: '#38BDF8',
    softTint: '#172136',
    punchBg: '#0F172A',
    variant: 'executive',
  },
  'monograph-ivory': {
    primary: '#991B1B',
    secondary: '#D97706',
    softTint: '#F4EAE6',
    punchBg: '#FAF8F5',
    variant: 'arch',
  },
  'swiss-minimal': {
    primary: '#111827',
    secondary: '#2563EB',
    softTint: '#F1F5F9',
    punchBg: '#FFFFFF',
    variant: 'swiss',
  },
};

export const SlideDecorLayer: React.FC<SlideDecorLayerProps> = ({
  decorTheme = 'none',
  slideIndex = 0,
  totalSlides = 0,
}) => {
  if (!decorTheme || decorTheme === 'none') return null;
  const pal = DECOR_PALETTES[decorTheme];
  if (!pal) return null;

  const { primary, secondary, softTint, punchBg, variant } = pal;
  const isCover = slideIndex === 0;
  const isClosing = totalSlides > 1 && slideIndex === totalSlides - 1;
  const contentVariant = slideIndex % 3;

  return (
    <svg
      viewBox="0 0 960 540"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full select-none"
    >
      {/* 1. EXECUTIVE (Diagonal Ribbons & Structural Bars — Corporate & Boardroom) */}
      {variant === 'executive' && (
        <>
          <rect x="0" y="0" width="960" height="5" fill={primary} />
          <rect x="0" y="0" width="220" height="5" fill={secondary} />
          {isCover ? (
            <>
              <rect x="0" y="5" width="10" height="535" fill={primary} />
              <path d="M 790 5 L 960 5 L 960 155 Z" fill={softTint} />
              <path d="M 885 5 L 960 5 L 960 80 Z" fill={secondary} opacity="0.9" />
              <rect x="862" y="486" width="98" height="54" fill={softTint} />
              <rect x="920" y="502" width="22" height="22" rx="4" fill={primary} />
            </>
          ) : isClosing ? (
            <>
              <path d="M 0 5 L 155 5 L 0 155 Z" fill={softTint} />
              <path d="M 0 5 L 75 5 L 0 80 Z" fill={secondary} />
              <path d="M 820 540 L 960 400 L 960 540 Z" fill={softTint} />
              <circle cx="924" cy="504" r="14" fill={primary} />
            </>
          ) : (
            <>
              <path d="M 835 5 L 960 5 L 960 120 Z" fill={softTint} />
              <path d="M 902 5 L 960 5 L 960 62 Z" fill={secondary} />
              <rect x="48" y="514" width="76" height="3" fill={primary} />
              <rect x="132" y="514" width="24" height="3" fill={secondary} />
            </>
          )}
        </>
      )}

      {/* 2. OBSIDIAN (Precision Blueprint Corner Brackets & Edge Vector Trace) */}
      {variant === 'obsidian' && (
        <>
          <rect x="16" y="16" width="928" height="508" fill="none" stroke="#1E293B" strokeWidth="1.25" />
          <path d="M 16 48 L 16 16 L 48 16" fill="none" stroke={primary} strokeWidth="2.5" />
          <path d="M 912 16 L 944 16 L 944 48" fill="none" stroke={secondary} strokeWidth="2.5" />
          <path d="M 16 492 L 16 524 L 48 524" fill="none" stroke={secondary} strokeWidth="2.5" />
          <path d="M 912 524 L 944 524 L 944 492" fill="none" stroke={primary} strokeWidth="2.5" />
          {isCover ? (
            <>
              <circle cx="912" cy="48" r="7" fill={primary} />
              <circle cx="888" cy="48" r="5" fill={secondary} opacity="0.8" />
              <line x1="846" y1="48" x2="882" y2="48" stroke="#334155" strokeWidth="1.5" />
              <rect x="28" y="484" width="42" height="6" rx="3" fill={primary} />
              <rect x="76" y="484" width="16" height="6" rx="3" fill={secondary} />
            </>
          ) : (
            <>
              <rect x="866" y="28" width="54" height="10" rx="5" fill={softTint} stroke={primary} strokeWidth="1" />
              <circle cx="876" cy="33" r="3" fill={secondary} />
              <circle cx="892" cy="33" r="3" fill={primary} />
              <circle cx="908" cy="33" r="3" fill="#334155" />
            </>
          )}
        </>
      )}

      {/* 3. ARCH (Editorial Sweeping Rounded Arches & Classic Masthead Rules) */}
      {variant === 'arch' && (
        <>
          <rect x="0" y="0" width="960" height="4" fill={primary} />
          <rect x="20" y="20" width="920" height="500" fill="none" stroke={softTint} strokeWidth="1.5" />
          {isCover ? (
            <>
              <path d="M 960 0 L 960 150 A 150 150 0 0 1 810 0 Z" fill={softTint} />
              <path d="M 960 0 L 960 88 A 88 88 0 0 1 872 0 Z" fill={primary} opacity="0.88" />
              <circle cx="852" cy="84" r="10" fill={secondary} />
              <path d="M 0 540 L 0 410 A 130 130 0 0 1 130 540 Z" fill={softTint} />
              <path d="M 0 540 L 0 468 A 72 72 0 0 1 72 540 Z" fill={secondary} opacity="0.85" />
            </>
          ) : isClosing ? (
            <>
              <path d="M 0 0 L 145 0 A 145 145 0 0 1 0 145 Z" fill={softTint} />
              <path d="M 0 0 L 82 0 A 82 82 0 0 1 0 82 Z" fill={primary} />
              <path d="M 960 540 L 815 540 A 145 145 0 0 1 960 395 Z" fill={softTint} />
              <circle cx="922" cy="502" r="14" fill={secondary} />
            </>
          ) : (
            <>
              <path d="M 852 4 L 960 4 L 960 112 A 108 108 0 0 1 852 4 Z" fill={softTint} />
              <circle cx="924" cy="42" r="18" fill={primary} />
              <circle cx="892" cy="64" r="8" fill={secondary} />
              <rect x="48" y="510" width="120" height="3" fill={primary} />
            </>
          )}
        </>
      )}

      {/* 4. BOTANICAL (Overlapping Leaf Petals & Warm Pill Accents) */}
      {variant === 'botanical' && (
        <>
          <rect x="18" y="18" width="924" height="504" rx="14" fill="none" stroke={softTint} strokeWidth="1.75" />
          {isCover ? (
            <>
              <path d="M 0 0 L 112 0 A 112 112 0 0 1 0 112 Z" fill={primary} />
              <path d="M 52 108 A 56 56 0 0 1 108 52 A 56 56 0 0 1 52 108 Z" fill={secondary} />
              <path d="M 960 540 L 842 540 A 118 118 0 0 1 960 422 Z" fill={softTint} />
              <path d="M 960 540 L 890 540 A 70 70 0 0 1 960 470 Z" fill={primary} />
              <circle cx="868" cy="496" r="12" fill={secondary} />
            </>
          ) : (
            <>
              <path d="M 854 18 A 62 62 0 0 0 916 80 L 942 80 L 942 18 Z" fill={softTint} />
              <path d="M 876 42 A 42 42 0 0 1 918 84 A 42 42 0 0 1 876 42 Z" fill={primary} />
              <circle cx="926" cy="40" r="9" fill={secondary} />
            </>
          )}
        </>
      )}

      {/* 5. SWISS (Modular Zurich Grid Squares & Precision Crosshairs) */}
      {variant === 'swiss' && (
        <>
          <rect x="0" y="0" width="960" height="4" fill={primary} />
          <rect x="0" y="0" width="140" height="4" fill={secondary} />
          {isCover ? (
            <>
              <rect x="24" y="24" width="18" height="18" fill={primary} />
              <rect x="46" y="24" width="18" height="18" fill={secondary} />
              <rect x="24" y="46" width="40" height="10" fill={softTint} />
              <rect x="868" y="458" width="32" height="32" fill={softTint} />
              <rect x="904" y="458" width="32" height="32" fill={secondary} />
              <rect x="868" y="494" width="68" height="22" fill={primary} />
            </>
          ) : isClosing ? (
            <>
              <rect x="24" y="24" width="44" height="44" fill={secondary} />
              <rect x="74" y="24" width="20" height="20" fill={primary} />
              <rect x="892" y="472" width="44" height="44" fill={primary} />
              <rect x="868" y="496" width="20" height="20" fill={secondary} />
            </>
          ) : (
            <>
              <rect x="894" y="22" width="42" height="14" fill={primary} />
              <rect x="872" y="22" width="16" height="14" fill={secondary} />
              <rect x="894" y="42" width="18" height="18" fill={softTint} stroke={primary} strokeWidth="1.25" />
              <rect x="54" y="514" width="48" height="2" fill={secondary} />
            </>
          )}
        </>
      )}

      {/* 6. BAUHAUS (Signature Colorful Quarter Circles, Sparkle Stars & Eye Circle) */}
      {variant === 'bauhaus' && (
        <>
          {isCover ? (
            <>
              <path d="M 38 14 L 45 34 L 65 41 L 45 48 L 38 68 L 31 48 L 11 41 L 31 34 Z" fill={secondary} />
              <path d="M 80 24 A 24 24 0 0 1 128 24 Z" fill={secondary} />
              <path d="M 84 54 A 20 20 0 0 1 124 54 Z" fill={primary} />
              <path d="M 0 70 A 68 68 0 0 1 68 138 L 0 138 Z" fill={primary} />
              <circle cx="24" cy="110" r="9" fill={punchBg} />
              <path d="M 74 64 L 138 64 L 138 92 A 54 54 0 0 1 74 138 Z" fill={secondary} />
              <path d="M 102 84 L 106 95 L 117 99 L 106 103 L 102 114 L 98 103 L 87 99 L 98 95 Z" fill={punchBg} />

              <path
                d="M 862 396 A 54 54 0 0 0 808 450 L 808 462 L 862 462 L 862 444 A 22 22 0 0 1 884 422 L 884 396 Z"
                fill={primary}
              />
              <path d="M 884 402 A 30 30 0 0 0 884 462 Z" fill={secondary} />
              <path d="M 924 402 L 960 402 L 960 462 A 30 30 0 0 1 924 402 Z" fill={primary} />
              <circle cx="892" cy="488" r="19" fill={primary} />
              <path d="M 808 540 A 42 42 0 0 1 892 540 Z" fill={primary} />
              <path d="M 812 510 A 38 38 0 0 1 888 510 Z" fill={primary} />
              <path d="M 896 540 A 72 72 0 0 1 960 468 L 960 540 Z" fill={secondary} />
            </>
          ) : isClosing ? (
            <>
              <path d="M 0 0 L 92 0 A 92 92 0 0 1 0 92 Z" fill={secondary} />
              <path d="M 0 26 A 64 64 0 0 1 64 90 L 0 90 Z" fill={punchBg} />
              <path d="M 0 0 L 52 0 L 52 126 A 76 76 0 0 1 0 126 Z" fill={secondary} opacity="0.92" />
              <circle cx="88" cy="54" r="18" fill={primary} />
              <path d="M 118 0 L 160 0 A 42 42 0 0 1 118 42 Z" fill={primary} />
              <path d="M 118 48 L 160 48 A 42 42 0 0 1 118 90 Z" fill={primary} />
              <path d="M 16 142 A 54 54 0 0 0 108 102 L 154 102 A 84 84 0 0 1 16 176 Z" fill={primary} />

              <path d="M 960 400 L 960 474 L 892 474 A 68 68 0 0 1 960 400 Z" fill={secondary} />
              <path d="M 928 430 L 933 442 L 945 447 L 933 452 L 928 464 L 923 452 L 911 447 L 923 442 Z" fill={punchBg} />
              <path d="M 896 482 A 32 32 0 0 0 960 482 Z" fill={primary} />
              <path d="M 900 518 A 28 28 0 0 0 956 518 Z" fill={secondary} />
            </>
          ) : contentVariant === 1 ? (
            <>
              <path d="M 800 44 A 64 64 0 0 0 736 108 L 774 108 A 26 26 0 0 1 800 82 Z" fill={primary} />
              <circle cx="814" cy="120" r="18" fill={primary} />
              <path d="M 818 44 A 32 32 0 0 0 818 108 Z" fill={secondary} />
              <path d="M 858 44 L 898 44 A 34 34 0 0 1 858 106 Z" fill={primary} />
              <path d="M 736 142 A 36 36 0 0 1 808 142 Z" fill={primary} />
              <path d="M 736 184 A 36 36 0 0 1 808 184 Z" fill={primary} />
              <path d="M 816 190 A 78 78 0 0 0 894 112 L 860 112 A 44 44 0 0 1 816 156 Z" fill={secondary} />
            </>
          ) : contentVariant === 2 ? (
            <>
              <circle cx="912" cy="54" r="42" fill={secondary} />
              <circle cx="912" cy="54" r="20" fill={punchBg} />
              <path d="M 912 106 L 926 146 L 960 160 L 926 174 L 912 214 L 898 174 L 864 160 L 898 146 Z" fill={primary} />
              <circle cx="912" cy="160" r="10" fill={punchBg} />
            </>
          ) : (
            <>
              <polygon points="878,0 906,24 878,48 850,24" fill={secondary} />
              <polygon points="934,0 960,24 934,48 908,24" fill={primary} />
              <path d="M 852 52 A 54 54 0 0 0 960 52 Z" fill={secondary} />
              <circle cx="906" cy="156" r="52" fill={secondary} />
              <path d="M 854 156 A 52 52 0 0 1 958 156 A 52 52 0 0 1 906 104 Z" fill={primary} />
              <circle cx="906" cy="156" r="30" fill={punchBg} />
              <circle cx="906" cy="156" r="13" fill={primary} />
            </>
          )}
        </>
      )}
    </svg>
  );
};

export interface SlideMiniatureProps {
  nodes: JSONContent[];
  aspectRatio?: '16:9' | '4:3';
  pageColor?: string;
  decorTheme?: SlideDecorTheme;
  slideIndex?: number;
  totalSlides?: number;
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
  totalSlides = 0,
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
        <SlideDecorLayer
          decorTheme={decorTheme}
          slideIndex={slideIndex}
          totalSlides={totalSlides}
        />
        <div className="relative z-10 my-auto w-full">{renderMiniBlocks(nodes, darkSlideBg)}</div>
      </div>
    </div>
  );
};
