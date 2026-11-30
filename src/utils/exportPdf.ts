import pdfMake from 'pdfmake/build/pdfmake';
import pdfFonts from 'pdfmake/build/vfs_fonts';
import type { JSONContent } from '@tiptap/core';
import { resolveBandSlots, resolveOrientedDimensions, resolvePageNumberLabel } from '../constants/editor';
import type { DocumentRecord } from '../types/document';
import { sanitizeFilename, triggerDownload } from './exportFormats';
import { spreadsheetToJsonTable } from './spreadsheetEngine';

let vfsInitialized = false;
function getPdfMake(): typeof pdfMake {
  const pm = ((pdfMake as any)?.default || pdfMake) as typeof pdfMake;
  if (!vfsInitialized) {
    const fonts = ((pdfFonts as any)?.default || pdfFonts) as Record<string, string>;
    pm.addVirtualFileSystem(fonts);
    vfsInitialized = true;
  }
  return pm;
}

function parsePt(raw?: string | null): number | undefined {
  if (!raw) return undefined;
  const s = String(raw).trim().toLowerCase();
  if (s.endsWith('pt')) {
    const v = parseFloat(s);
    return Number.isNaN(v) ? undefined : v;
  }
  if (s.endsWith('px')) {
    const v = parseFloat(s);
    return Number.isNaN(v) ? undefined : Math.round(v * 0.75 * 10) / 10;
  }
  const n = parseFloat(s);
  return Number.isNaN(n) ? undefined : n;
}

function mapPdfAlign(align?: string): 'left' | 'center' | 'right' | 'justify' | undefined {
  if (align === 'left' || align === 'center' || align === 'right' || align === 'justify') {
    return align;
  }
  return undefined;
}

function buildInlineRuns(
  nodes: JSONContent[] | undefined,
  defaults?: { bold?: boolean; fontSize?: number; color?: string }
): any[] {
  if (!nodes || nodes.length === 0) return [{ text: ' ' }];
  const runs: any[] = [];

  for (const node of nodes) {
    if (node.type === 'hardBreak') {
      runs.push({ text: '\n' });
      continue;
    }
    if (node.type !== 'text') continue;

    const marks = node.marks || [];
    const textStyle = marks.find((m) => m.type === 'textStyle')?.attrs || {};
    const highlight = marks.find((m) => m.type === 'highlight')?.attrs || {};
    const link = marks.find((m) => m.type === 'link')?.attrs;
    const isCode = marks.some((m) => m.type === 'code');

    const decorationList: string[] = [];
    if (marks.some((m) => m.type === 'underline') || link) decorationList.push('underline');
    if (marks.some((m) => m.type === 'strike')) decorationList.push('lineThrough');

    const run: Record<string, any> = {
      text: node.text || '',
    };

    if (defaults?.bold || marks.some((m) => m.type === 'bold')) run.bold = true;
    if (marks.some((m) => m.type === 'italic')) run.italics = true;
    if (decorationList.length === 1) run.decoration = decorationList[0];
    else if (decorationList.length > 1) run.decoration = decorationList;

    const fontSize = parsePt(textStyle.fontSize) || defaults?.fontSize;
    if (fontSize) run.fontSize = fontSize;

    const color = textStyle.color || (link ? '#2563EB' : defaults?.color);
    if (color) run.color = color;

    const bg = highlight.color || textStyle.backgroundColor || (isCode ? '#F1F5F9' : undefined);
    if (bg) run.background = bg;

    if (link?.href) run.link = String(link.href);

    runs.push(run);
  }

  return runs.length > 0 ? runs : [{ text: ' ' }];
}

async function resolveImageDataUrl(src: string): Promise<string | null> {
  if (src.startsWith('data:image/png') || src.startsWith('data:image/jpeg') || src.startsWith('data:image/jpg')) {
    return src;
  }
  try {
    return await new Promise<string | null>((resolve) => {
      const img = new window.Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth || 400;
          canvas.height = img.naturalHeight || 300;
          const ctx = canvas.getContext('2d');
          if (!ctx) return resolve(null);
          ctx.drawImage(img, 0, 0);
          resolve(canvas.toDataURL('image/png'));
        } catch {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      img.src = src;
    });
  } catch {
    return null;
  }
}

async function convertPdfNodes(
  nodes: JSONContent[] | undefined,
  contentWidthPt: number
): Promise<any[]> {
  if (!nodes) return [];
  const items: any[] = [];

  for (const node of nodes) {
    switch (node.type) {
      case 'heading': {
        const level = Number(node.attrs?.level || 1);
        const sizes: Record<number, number> = { 1: 22, 2: 17, 3: 14, 4: 12, 5: 11, 6: 10.5 };
        const indent = Number(node.attrs?.indent || 0) * 24;
        items.push({
          text: buildInlineRuns(node.content, {
            bold: true,
            fontSize: sizes[level] || 14,
            color: '#111827',
          }),
          alignment: mapPdfAlign(node.attrs?.textAlign),
          margin: [indent, level === 1 ? 10 : 12, 0, 5],
        });
        break;
      }

      case 'paragraph': {
        const indent = Number(node.attrs?.indent || 0) * 24;
        const lh = node.attrs?.lineHeight ? parseFloat(String(node.attrs.lineHeight)) : 1.35;
        items.push({
          text: buildInlineRuns(node.content, { fontSize: 11, color: '#111827' }),
          alignment: mapPdfAlign(node.attrs?.textAlign),
          lineHeight: Number.isNaN(lh) ? 1.35 : lh,
          margin: [indent, 0, 0, 7],
        });
        break;
      }

      case 'bulletList': {
        const ulItems = await Promise.all(
          (node.content || []).map(async (li) => {
            const inner = await convertPdfNodes(li.content, contentWidthPt - 20);
            if (inner.length === 1) return inner[0];
            return { stack: inner };
          })
        );
        items.push({ ul: ulItems, margin: [6, 2, 0, 8] });
        break;
      }

      case 'orderedList': {
        const olItems = await Promise.all(
          (node.content || []).map(async (li) => {
            const inner = await convertPdfNodes(li.content, contentWidthPt - 20);
            if (inner.length === 1) return inner[0];
            return { stack: inner };
          })
        );
        items.push({ ol: olItems, start: Number(node.attrs?.start || 1), margin: [6, 2, 0, 8] });
        break;
      }

      case 'taskList': {
        for (const task of node.content || []) {
          const checked = Boolean(task.attrs?.checked);
          const firstPara = (task.content || []).find((c) => c.type === 'paragraph');
          items.push({
            columns: [
              {
                width: 16,
                text: checked ? '☑' : '☐',
                bold: true,
                color: checked ? '#2563EB' : '#6B7280',
                fontSize: 11,
              },
              {
                width: '*',
                text: buildInlineRuns(firstPara?.content, { fontSize: 11, color: '#111827' }),
              },
            ],
            margin: [6, 0, 0, 5],
          });
        }
        items.push({ text: '', margin: [0, 0, 0, 4] });
        break;
      }

      case 'blockquote': {
        const inner = await convertPdfNodes(node.content, contentWidthPt - 24);
        items.push({
          table: {
            widths: ['*'],
            body: [[{ stack: inner, color: '#4B5563' }]],
          },
          layout: {
            hLineWidth: () => 0,
            vLineWidth: (i: number) => (i === 0 ? 3 : 0),
            vLineColor: () => '#CBD5E1',
            paddingLeft: () => 12,
            paddingRight: () => 6,
            paddingTop: () => 4,
            paddingBottom: () => 4,
          },
          margin: [8, 4, 0, 8],
        });
        break;
      }

      case 'callout': {
        const variant = String(node.attrs?.variant || 'info');
        const palette: Record<string, { border: string; bg: string }> = {
          info: { border: '#2563EB', bg: '#EFF6FF' },
          tip: { border: '#059669', bg: '#ECFDF5' },
          warning: { border: '#D97706', bg: '#FFFBEB' },
          note: { border: '#64748B', bg: '#F8FAFC' },
        };
        const style = palette[variant] || palette.info;
        const inner = await convertPdfNodes(node.content, contentWidthPt - 28);
        items.push({
          table: {
            widths: ['*'],
            body: [[{ stack: inner, fillColor: style.bg }]],
          },
          layout: {
            hLineWidth: () => 0,
            vLineWidth: (i: number) => (i === 0 ? 3.5 : 0),
            vLineColor: () => style.border,
            paddingLeft: () => 12,
            paddingRight: () => 12,
            paddingTop: () => 8,
            paddingBottom: () => 4,
          },
          margin: [0, 4, 0, 10],
        });
        break;
      }

      case 'codeBlock': {
        const code = (node.content || []).map((n) => n.text || '').join('');
        items.push({
          table: {
            widths: ['*'],
            body: [
              [
                {
                  text: code || ' ',
                  fontSize: 9.5,
                  color: '#1E293B',
                  fillColor: '#F8FAFC',
                  preserveLeadingSpaces: true,
                },
              ],
            ],
          },
          layout: {
            hLineWidth: () => 0.75,
            vLineWidth: () => 0.75,
            hLineColor: () => '#E2E8F0',
            vLineColor: () => '#E2E8F0',
            paddingLeft: () => 10,
            paddingRight: () => 10,
            paddingTop: () => 8,
            paddingBottom: () => 8,
          },
          margin: [0, 4, 0, 10],
        });
        break;
      }

      case 'horizontalRule': {
        const isKopRule = node.attrs?.variant === 'kop';
        items.push({
          canvas: isKopRule
            ? [
                {
                  type: 'line',
                  x1: 0,
                  y1: 0,
                  x2: contentWidthPt,
                  y2: 0,
                  lineWidth: 3.2,
                  lineColor: '#0F172A',
                },
                {
                  type: 'line',
                  x1: 0,
                  y1: 4.5,
                  x2: contentWidthPt,
                  y2: 4.5,
                  lineWidth: 1,
                  lineColor: '#0F172A',
                },
              ]
            : [
                {
                  type: 'line',
                  x1: 0,
                  y1: 0,
                  x2: contentWidthPt,
                  y2: 0,
                  lineWidth: 1.5,
                  lineColor: '#334155',
                },
              ],
          margin: isKopRule ? [0, 6, 0, 12] : [0, 6, 0, 10],
        });
        break;
      }

      case 'pageBreak': {
        items.push({ text: '', pageBreak: 'after' });
        break;
      }

      case 'image': {
        const src = String(node.attrs?.src || '');
        const dataUrl = await resolveImageDataUrl(src);
        if (dataUrl) {
          const rawW = String(node.attrs?.widthPct || '75%').trim();
          const pct = rawW.endsWith('px')
            ? Math.min(1, Math.max(0.12, parseFloat(rawW) / Math.max(120, contentWidthPt)))
            : Math.min(100, Math.max(12, parseFloat(rawW) || 75)) / 100;
          items.push({
            image: dataUrl,
            width: Math.max(24, Math.min(contentWidthPt, Math.round(contentWidthPt * pct))),
            alignment: mapPdfAlign(node.attrs?.align || 'center') || 'center',
            margin: [0, 4, 0, 6],
          });
        }
        break;
      }

      case 'table': {
        const rows = node.content || [];
        if (rows.length === 0) break;
        const isBorderless = Boolean(node.attrs?.borderless);
        const firstRowCells = rows[0]?.content || [];
        const hasHeader = !isBorderless && firstRowCells.every((c) => c.type === 'tableHeader');
        const colCount = Math.max(...rows.map((r) => (r.content || []).length), 1);

        const rawColWidths = Array.from({ length: colCount }, (_, idx) => {
          const cw = firstRowCells[idx]?.attrs?.colwidth;
          return Array.isArray(cw) && Number(cw[0]) > 0 ? Number(cw[0]) : 0;
        });
        const totalRawW = rawColWidths.reduce((a, b) => a + b, 0);
        const tableWidthsPt =
          totalRawW > 0 && rawColWidths.every((w) => w > 0)
            ? rawColWidths.map((w) => Math.max(24, Math.round((w / totalRawW) * contentWidthPt)))
            : Array.from({ length: colCount }, () => Math.max(24, Math.floor(contentWidthPt / colCount)));

        const body = await Promise.all(
          rows.map(async (row) => {
            const cells = row.content || [];
            const rowOut = await Promise.all(
              Array.from({ length: colCount }, async (_, idx) => {
                const cell = cells[idx];
                if (!cell) return { text: '' };
                const cellWidthPt = Math.max(30, (tableWidthsPt[idx] || contentWidthPt / colCount) - 14);
                const cellStack = await convertPdfNodes(cell.content, cellWidthPt);
                const bg =
                  cell.attrs?.backgroundColor ||
                  (cell.type === 'tableHeader' && !isBorderless ? '#F8FAFC' : undefined);
                return {
                  stack: cellStack.length > 0 ? cellStack : [{ text: '' }],
                  ...(bg ? { fillColor: bg } : {}),
                };
              })
            );
            return rowOut;
          })
        );

        items.push({
          table: {
            headerRows: hasHeader ? 1 : 0,
            widths: totalRawW > 0 && rawColWidths.every((w) => w > 0)
              ? rawColWidths.map((w) => `${Math.max(5, Math.round((w / totalRawW) * 1000) / 10)}%`)
              : Array.from({ length: colCount }, () => '*'),
            body,
          },
          layout: isBorderless
            ? {
                hLineWidth: () => 0,
                vLineWidth: () => 0,
                paddingLeft: (i: number) => (i === 0 ? 0 : 4),
                paddingRight: () => 4,
                paddingTop: () => 3,
                paddingBottom: () => 3,
              }
            : {
                hLineWidth: () => 0.5,
                vLineWidth: () => 0.5,
                hLineColor: () => '#D1D5DB',
                vLineColor: () => '#D1D5DB',
                paddingLeft: () => 6,
                paddingRight: () => 6,
                paddingTop: () => 5,
                paddingBottom: () => 5,
              },
          margin: [0, 3, 0, isBorderless ? 6 : 10],
        });
        break;
      }

      default:
        if (Array.isArray(node.content)) {
          items.push(...(await convertPdfNodes(node.content, contentWidthPt)));
        }
    }
  }

  return items;
}

export async function exportAsPdf(doc: DocumentRecord): Promise<void> {
  const pm = getPdfMake();

  const paper = resolveOrientedDimensions(doc.pageSetup);
  const pdfAst =
    doc.docKind === 'spreadsheet' && doc.spreadsheet
      ? spreadsheetToJsonTable(doc.spreadsheet)
      : doc.content;

  const sheetColsCount =
    doc.docKind === 'spreadsheet'
      ? Math.max(1, ((pdfAst.content?.[0]?.content?.[0]?.content || []) as JSONContent[]).length)
      : 0;
  const forceSheetLandscape = doc.docKind === 'spreadsheet' && sheetColsCount > 5;
  const isPresentation = doc.docKind === 'presentation';
  const effectiveOrientation: 'portrait' | 'landscape' =
    forceSheetLandscape || isPresentation || paper.effectiveOrientation === 'landscape'
      ? 'landscape'
      : 'portrait';

  const actualWidthIn =
    effectiveOrientation === 'landscape'
      ? Math.max(paper.widthIn, paper.heightIn)
      : Math.min(paper.widthIn, paper.heightIn);
  const actualHeightIn =
    effectiveOrientation === 'landscape'
      ? Math.min(paper.widthIn, paper.heightIn)
      : Math.max(paper.widthIn, paper.heightIn);

  const margins =
    doc.docKind === 'spreadsheet'
      ? { top: 0.55, right: 0.45, bottom: 0.55, left: 0.45 }
      : doc.pageSetup.margins;
  const pageMargins: [number, number, number, number] = [
    Math.round(margins.left * 72),
    Math.round(margins.top * 72),
    Math.round(margins.right * 72),
    Math.round(margins.bottom * 72),
  ];
  const contentWidthPt = Math.max(140, Math.round((actualWidthIn - margins.left - margins.right) * 72));
  const rawContent = await convertPdfNodes(pdfAst.content, contentWidthPt);
  const content = [...rawContent];
  while (content.length > 0 && content[content.length - 1]?.pageBreak === 'after' && !content[content.length - 1]?.text) {
    content.pop();
  }

  const pageSizeMap: Record<string, string | { width: number; height: number }> = {
    a4: 'A4',
    a3: 'A3',
    a5: 'A5',
    a6: 'A6',
    b4: 'B4',
    b5: 'B5',
    letter: 'LETTER',
    legal: 'LEGAL',
    executive: 'EXECUTIVE',
    tabloid: 'TABLOID',
  };

  const resolvedPageSize = pageSizeMap[doc.pageSetup.paperSize] || {
    width: Math.round(Math.min(actualWidthIn, actualHeightIn) * 72),
    height: Math.round(Math.max(actualWidthIn, actualHeightIn) * 72),
  };

  const docDefinition: any = {
    info: {
      title: doc.title,
      creator: 'Cakrawala',
    },
    pageSize: resolvedPageSize,
    pageOrientation: effectiveOrientation,
    pageMargins,
    defaultStyle: {
      font: 'Roboto',
      fontSize: doc.docKind === 'spreadsheet' ? 9.5 : 11,
      color: '#111827',
    },
    header: (currentPage: number) => {
      if (doc.docKind === 'spreadsheet') return null;
      const num = resolvePageNumberLabel(doc.headerFooter, 'header', currentPage) || undefined;
      const slots = resolveBandSlots(doc.headerFooter, 'header', num, currentPage);
      if (!slots.left && !slots.center && !slots.right) return null;
      return {
        columns: [
          { text: slots.left, alignment: 'left' as const, fontSize: 8.5, color: '#6B7280' },
          { text: slots.center, alignment: 'center' as const, fontSize: 8.5, color: '#6B7280' },
          { text: slots.right, alignment: 'right' as const, fontSize: 8.5, color: '#6B7280' },
        ],
        margin: [pageMargins[0], Math.max(10, Math.round(pageMargins[1] * 0.45)), pageMargins[2], 0],
      };
    },
    footer: (currentPage: number) => {
      if (doc.docKind === 'spreadsheet') return null;
      const num = resolvePageNumberLabel(doc.headerFooter, 'footer', currentPage) || undefined;
      const slots = resolveBandSlots(doc.headerFooter, 'footer', num, currentPage);
      if (!slots.left && !slots.center && !slots.right) return null;
      return {
        columns: [
          { text: slots.left, alignment: 'left' as const, fontSize: 8.5, color: '#6B7280' },
          { text: slots.center, alignment: 'center' as const, fontSize: 8.5, color: '#6B7280' },
          { text: slots.right, alignment: 'right' as const, fontSize: 8.5, color: '#6B7280' },
        ],
        margin: [pageMargins[0], Math.max(8, Math.round(pageMargins[3] * 0.3)), pageMargins[2], 0],
      };
    },
    content: content.length > 0 ? content : [{ text: '' }],
  };

  const blob = await pm.createPdf(docDefinition).getBlob();
  triggerDownload(blob, `${sanitizeFilename(doc.title)}.pdf`);
}
