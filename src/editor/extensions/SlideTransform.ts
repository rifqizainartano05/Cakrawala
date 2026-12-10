import React from 'react';
import { Extension } from '@tiptap/core';

export const SLIDE_TRANSFORM_NODE_TYPES = [
  'heading',
  'paragraph',
  'bulletList',
  'orderedList',
  'taskList',
  'blockquote',
  'callout',
  'image',
  'table',
  'horizontalRule',
] as const;

export interface SlideTransformValues {
  slideX?: number | null;
  slideY?: number | null;
  slideW?: string | null;
  slideScale?: number | null;
}

function parseFiniteNum(raw: string | null | undefined, fallback: number): number {
  if (raw === null || raw === undefined || raw === '') return fallback;
  const n = Number(raw);
  return Number.isFinite(n) ? n : fallback;
}

/** Builds TipTap HTML style variables and data attributes when a slide element is moved or resized. */
export function buildSlideTransformHtmlAttrs(attrs: SlideTransformValues): Record<string, string> {
  const x = typeof attrs.slideX === 'number' && Number.isFinite(attrs.slideX) ? Math.round(attrs.slideX) : 0;
  const y = typeof attrs.slideY === 'number' && Number.isFinite(attrs.slideY) ? Math.round(attrs.slideY) : 0;
  const rawW = typeof attrs.slideW === 'string' ? attrs.slideW.trim() : '';
  const scale =
    typeof attrs.slideScale === 'number' && Number.isFinite(attrs.slideScale) && attrs.slideScale > 0
      ? Number(attrs.slideScale.toFixed(3))
      : 1;

  const styleParts: string[] = [];
  const out: Record<string, string> = {};

  if (x !== 0) {
    out['data-slide-x'] = String(x);
    styleParts.push(`--slide-tx: ${x}px`);
  }
  if (y !== 0) {
    out['data-slide-y'] = String(y);
    styleParts.push(`--slide-ty: ${y}px`);
  }
  if (scale !== 1) {
    out['data-slide-scale'] = String(scale);
    styleParts.push(`--slide-scale: ${scale}`);
  }
  if (rawW) {
    out['data-slide-w'] = rawW;
    styleParts.push(`--slide-w: ${rawW}`);
  }

  if (styleParts.length > 0) {
    out.style = styleParts.join('; ');
  }
  return out;
}

/**
 * Returns inline React styles matching TipTap slide transforms so Thumbnails and Play mode
 * stay pixel-consistent with the interactive Slide Canvas.
 */
export function getSlideTransformReactStyle(
  attrs?: Record<string, unknown> | null
): React.CSSProperties {
  if (!attrs) return {};
  const x = typeof attrs.slideX === 'number' && Number.isFinite(attrs.slideX) ? Math.round(attrs.slideX) : 0;
  const y = typeof attrs.slideY === 'number' && Number.isFinite(attrs.slideY) ? Math.round(attrs.slideY) : 0;
  const rawW = typeof attrs.slideW === 'string' ? attrs.slideW.trim() : '';
  const scale =
    typeof attrs.slideScale === 'number' && Number.isFinite(attrs.slideScale) && attrs.slideScale > 0
      ? Number(attrs.slideScale.toFixed(3))
      : 1;

  const style: React.CSSProperties = {};
  if (x !== 0 || y !== 0 || scale !== 1) {
    style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
    style.transformOrigin = 'center center';
  }
  if (rawW) {
    style.width = rawW;
    style.maxWidth = '100%';
    style.marginLeft = 'auto';
    style.marginRight = 'auto';
  }
  return style;
}

export const SlideTransform = Extension.create({
  name: 'slideTransform',

  addGlobalAttributes() {
    return [
      {
        types: [...SLIDE_TRANSFORM_NODE_TYPES],
        attributes: {
          slideX: {
            default: 0,
            parseHTML: (el) => parseFiniteNum(el.getAttribute('data-slide-x'), 0),
            renderHTML: (attrs) => {
              const x = typeof attrs.slideX === 'number' && Number.isFinite(attrs.slideX) ? Math.round(attrs.slideX) : 0;
              if (x === 0) return {};
              return {
                'data-slide-x': String(x),
                style: `--slide-tx: ${x}px`,
              };
            },
          },
          slideY: {
            default: 0,
            parseHTML: (el) => parseFiniteNum(el.getAttribute('data-slide-y'), 0),
            renderHTML: (attrs) => {
              const y = typeof attrs.slideY === 'number' && Number.isFinite(attrs.slideY) ? Math.round(attrs.slideY) : 0;
              if (y === 0) return {};
              return {
                'data-slide-y': String(y),
                style: `--slide-ty: ${y}px`,
              };
            },
          },
          slideW: {
            default: null,
            parseHTML: (el) => el.getAttribute('data-slide-w') || null,
            renderHTML: (attrs) => {
              const w = typeof attrs.slideW === 'string' ? attrs.slideW.trim() : '';
              if (!w) return {};
              return {
                'data-slide-w': w,
                style: `--slide-w: ${w}`,
              };
            },
          },
          slideScale: {
            default: 1,
            parseHTML: (el) => parseFiniteNum(el.getAttribute('data-slide-scale'), 1),
            renderHTML: (attrs) => {
              const s =
                typeof attrs.slideScale === 'number' &&
                Number.isFinite(attrs.slideScale) &&
                attrs.slideScale > 0
                  ? Number(attrs.slideScale.toFixed(3))
                  : 1;
              if (s === 1) return {};
              return {
                'data-slide-scale': String(s),
                style: `--slide-scale: ${s}`,
              };
            },
          },
        },
      },
    ];
  },
});
