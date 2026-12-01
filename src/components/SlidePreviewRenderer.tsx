import React from 'react';
import type { JSONContent } from '@tiptap/core';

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
      const borderCol =
        variant === 'tip'
          ? '#059669'
          : variant === 'warning'
            ? '#D97706'
            : variant === 'note'
              ? '#64748B'
              : '#2563EB';
      const bgCol = effectiveDark
        ? 'rgba(37,99,235,0.16)'
        : variant === 'tip'
          ? '#ECFDF5'
          : variant === 'warning'
            ? '#FFFBEB'
            : variant === 'note'
              ? '#F8FAFC'
              : '#EFF6FF';
      return (
        <div
          key={`co-${idx}`}
          style={{
            borderLeft: `5px solid ${borderCol}`,
            backgroundColor: bgCol,
            padding: '10px 14px',
            borderRadius: '6px',
            marginBottom: '10px',
          }}
        >
          {renderMiniBlocks(node.content, effectiveDark)}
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
      return (
        <table
          key={`tbl-${idx}`}
          style={{
            width: '100%',
            borderCollapse: 'collapse',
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
                  const bg =
                    explicitBg ||
                    (isTh && !isBorderless ? (effectiveDark ? '#1F2430' : '#F1F5F9') : undefined);
                  const cellDark = bg ? isDarkHexColor(bg) : effectiveDark;
                  return (
                    <td
                      key={`c-${cIdx}`}
                      style={{
                        border: isBorderless
                          ? 'none'
                          : `1px solid ${effectiveDark ? '#475569' : '#CBD5E1'}`,
                        padding: isBorderless ? '8px 10px' : '6px 10px',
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

export interface SlideMiniatureProps {
  nodes: JSONContent[];
  aspectRatio?: '16:9' | '4:3';
  pageColor?: string;
  thumbWidth: number;
  paddingCss?: string;
  className?: string;
}

export const SlideMiniature: React.FC<SlideMiniatureProps> = ({
  nodes,
  aspectRatio = '16:9',
  pageColor = '#FFFFFF',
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
        className="pointer-events-none select-none overflow-hidden"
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
        {renderMiniBlocks(nodes, darkSlideBg)}
      </div>
    </div>
  );
};
