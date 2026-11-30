import {
  AlignmentType,
  BorderStyle,
  convertInchesToTwip,
  Document,
  ExternalHyperlink,
  Footer,
  Header,
  HeadingLevel,
  ImageRun,
  LevelFormat,
  Packer,
  PageBreak,
  PageNumber,
  PageOrientation,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  UnderlineType,
  VerticalAlign,
  WidthType,
} from 'docx';
import type { JSONContent } from '@tiptap/core';
import { resolveBandSlots, resolveOrientedDimensions } from '../constants/editor';
import type { DocumentRecord } from '../types/document';
import { sanitizeFilename, triggerDownload } from './exportFormats';
import { spreadsheetToJsonTable } from './spreadsheetEngine';

function normalizeHex(input?: string | null): string | undefined {
  if (!input) return undefined;
  const trimmed = input.trim();
  if (trimmed.startsWith('#')) {
    const hex = trimmed.slice(1);
    if (hex.length === 3) {
      return hex
        .split('')
        .map((c) => c + c)
        .join('')
        .toUpperCase();
    }
    if (hex.length === 6) return hex.toUpperCase();
  }
  const rgbMatch = trimmed.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
  if (rgbMatch) {
    const toHex = (n: string) => Math.min(255, Math.max(0, parseInt(n, 10))).toString(16).padStart(2, '0');
    return `${toHex(rgbMatch[1])}${toHex(rgbMatch[2])}${toHex(rgbMatch[3])}`.toUpperCase();
  }
  return undefined;
}

function parseFontSizeHalfPoints(raw?: string | null): number | undefined {
  if (!raw) return undefined;
  const str = String(raw).trim().toLowerCase();
  if (str.endsWith('pt')) {
    const val = parseFloat(str);
    return Number.isNaN(val) ? undefined : Math.round(val * 2);
  }
  if (str.endsWith('px')) {
    const val = parseFloat(str);
    return Number.isNaN(val) ? undefined : Math.round(val * 0.75 * 2);
  }
  const num = parseFloat(str);
  return Number.isNaN(num) ? undefined : Math.round(num * 2);
}

function parseFontFamilyName(raw?: string | null): string | undefined {
  if (!raw) return undefined;
  const first = raw.split(',')[0]?.trim().replace(/^["']|["']$/g, '');
  return first || undefined;
}

function mapAlignment(align?: string): (typeof AlignmentType)[keyof typeof AlignmentType] | undefined {
  switch (align) {
    case 'center':
      return AlignmentType.CENTER;
    case 'right':
      return AlignmentType.RIGHT;
    case 'justify':
      return AlignmentType.JUSTIFIED;
    case 'left':
      return AlignmentType.LEFT;
    default:
      return undefined;
  }
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function resolveImageBuffer(
  src: string
): Promise<{ data: Uint8Array; type: 'png' | 'jpg' | 'gif' | 'bmp'; width: number; height: number } | null> {
  try {
    let bytes: Uint8Array;
    let mime = 'image/png';

    if (src.startsWith('data:image/')) {
      const match = src.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.*)$/);
      if (!match) return null;
      mime = match[1].toLowerCase();
      bytes = base64ToUint8Array(match[2]);
    } else if (src.startsWith('http://') || src.startsWith('https://')) {
      const res = await fetch(src);
      if (!res.ok) return null;
      mime = res.headers.get('content-type') || 'image/png';
      bytes = new Uint8Array(await res.arrayBuffer());
    } else {
      return null;
    }

    let type: 'png' | 'jpg' | 'gif' | 'bmp' = 'png';
    if (mime.includes('jpeg') || mime.includes('jpg')) type = 'jpg';
    else if (mime.includes('gif')) type = 'gif';
    else if (mime.includes('bmp')) type = 'bmp';

    const dims = await new Promise<{ width: number; height: number }>((resolve) => {
      const img = new window.Image();
      img.onload = () => {
        const maxW = 540;
        const w = img.naturalWidth || 400;
        const h = img.naturalHeight || 260;
        if (w > maxW) {
          resolve({ width: maxW, height: Math.round((h / w) * maxW) });
        } else {
          resolve({ width: w, height: h });
        }
      };
      img.onerror = () => resolve({ width: 420, height: 260 });
      img.src = src;
    });

    return { data: bytes, type, ...dims };
  } catch {
    return null;
  }
}

function buildTextRuns(
  nodes: JSONContent[] | undefined,
  defaults?: { bold?: boolean; color?: string; size?: number; font?: string }
): (TextRun | ExternalHyperlink)[] {
  if (!nodes || nodes.length === 0) return [new TextRun('')];
  const runs: (TextRun | ExternalHyperlink)[] = [];

  for (const node of nodes) {
    if (node.type === 'hardBreak') {
      runs.push(new TextRun({ break: 1 }));
      continue;
    }
    if (node.type !== 'text') continue;

    const marks = node.marks || [];
    const textStyle = marks.find((m) => m.type === 'textStyle')?.attrs || {};
    const highlight = marks.find((m) => m.type === 'highlight')?.attrs || {};
    const link = marks.find((m) => m.type === 'link')?.attrs;
    const isCode = marks.some((m) => m.type === 'code');

    const bold = defaults?.bold || marks.some((m) => m.type === 'bold');
    const italics = marks.some((m) => m.type === 'italic');
    const strike = marks.some((m) => m.type === 'strike');
    const underline = marks.some((m) => m.type === 'underline');
    const subScript = marks.some((m) => m.type === 'subscript');
    const superScript = marks.some((m) => m.type === 'superscript');

    const color =
      normalizeHex(textStyle.color) || (link ? '2563EB' : defaults?.color || '111827');
    const bgHex = normalizeHex(highlight.color || textStyle.backgroundColor) || (isCode ? 'F1F5F9' : undefined);
    const size = parseFontSizeHalfPoints(textStyle.fontSize) || defaults?.size || 22;
    const font = isCode
      ? 'Consolas'
      : parseFontFamilyName(textStyle.fontFamily) || defaults?.font || 'Calibri';

    const run = new TextRun({
      text: node.text || '',
      bold,
      italics,
      strike,
      subScript,
      superScript,
      color,
      size,
      font,
      underline: underline || link ? { type: UnderlineType.SINGLE } : undefined,
      shading: bgHex
        ? { type: ShadingType.CLEAR, fill: bgHex, color: 'auto' }
        : undefined,
    });

    if (link?.href) {
      runs.push(
        new ExternalHyperlink({
          link: String(link.href),
          children: [run],
        })
      );
    } else {
      runs.push(run);
    }
  }

  return runs.length > 0 ? runs : [new TextRun('')];
}

async function convertBlockNodes(
  nodes: JSONContent[] | undefined,
  listContext?: { type: 'bullet' | 'ordered'; level: number },
  maxWidthPx = 540
): Promise<(Paragraph | Table)[]> {
  if (!nodes) return [];
  const output: (Paragraph | Table)[] = [];

  for (const node of nodes) {
    switch (node.type) {
      case 'heading': {
        const level = Number(node.attrs?.level || 1);
        const headingMap: Record<number, (typeof HeadingLevel)[keyof typeof HeadingLevel]> = {
          1: HeadingLevel.HEADING_1,
          2: HeadingLevel.HEADING_2,
          3: HeadingLevel.HEADING_3,
          4: HeadingLevel.HEADING_4,
          5: HeadingLevel.HEADING_5,
          6: HeadingLevel.HEADING_6,
        };
        const defaultSizes: Record<number, number> = { 1: 44, 2: 34, 3: 28, 4: 24, 5: 22, 6: 20 };
        const indentLevel = Number(node.attrs?.indent || 0);

        output.push(
          new Paragraph({
            heading: headingMap[level] || HeadingLevel.HEADING_1,
            alignment: mapAlignment(node.attrs?.textAlign),
            indent: indentLevel > 0 ? { left: convertInchesToTwip(indentLevel * 0.35) } : undefined,
            spacing: { before: level === 1 ? 240 : 200, after: 100 },
            children: buildTextRuns(node.content, {
              bold: true,
              size: defaultSizes[level] || 24,
              color: '111827',
            }),
          })
        );
        break;
      }

      case 'paragraph': {
        const indentLevel = Number(node.attrs?.indent || 0);
        const lh = node.attrs?.lineHeight ? Math.round(parseFloat(String(node.attrs.lineHeight)) * 240) : 276;

        output.push(
          new Paragraph({
            alignment: mapAlignment(node.attrs?.textAlign),
            bullet: listContext?.type === 'bullet' ? { level: listContext.level } : undefined,
            numbering:
              listContext?.type === 'ordered'
                ? { reference: 'cakrawala-ordered', level: listContext.level }
                : undefined,
            indent:
              !listContext && indentLevel > 0
                ? { left: convertInchesToTwip(indentLevel * 0.35) }
                : undefined,
            spacing: { line: lh, after: 120 },
            children: buildTextRuns(node.content),
          })
        );
        break;
      }

      case 'bulletList': {
        const level = listContext ? Math.min(4, listContext.level + 1) : 0;
        for (const item of node.content || []) {
          const itemChildren = item.content || [];
          for (let i = 0; i < itemChildren.length; i++) {
            const child = itemChildren[i];
            if (child.type === 'paragraph' && i === 0) {
              output.push(...(await convertBlockNodes([child], { type: 'bullet', level })));
            } else if (child.type === 'bulletList' || child.type === 'orderedList') {
              output.push(...(await convertBlockNodes([child], { type: 'bullet', level })));
            } else {
              output.push(...(await convertBlockNodes([child])));
            }
          }
        }
        break;
      }

      case 'orderedList': {
        const level = listContext ? Math.min(4, listContext.level + 1) : 0;
        for (const item of node.content || []) {
          const itemChildren = item.content || [];
          for (let i = 0; i < itemChildren.length; i++) {
            const child = itemChildren[i];
            if (child.type === 'paragraph' && i === 0) {
              output.push(...(await convertBlockNodes([child], { type: 'ordered', level })));
            } else if (child.type === 'bulletList' || child.type === 'orderedList') {
              output.push(...(await convertBlockNodes([child], { type: 'ordered', level })));
            } else {
              output.push(...(await convertBlockNodes([child])));
            }
          }
        }
        break;
      }

      case 'taskList': {
        for (const item of node.content || []) {
          const checked = Boolean(item.attrs?.checked);
          const prefix = new TextRun({
            text: checked ? '☑  ' : '☐  ',
            bold: true,
            color: checked ? '2563EB' : '6B7280',
            size: 22,
          });
          const firstPara = (item.content || []).find((c) => c.type === 'paragraph');
          output.push(
            new Paragraph({
              indent: { left: convertInchesToTwip(0.25) },
              spacing: { after: 80 },
              children: [prefix, ...buildTextRuns(firstPara?.content)],
            })
          );
        }
        break;
      }

      case 'blockquote': {
        for (const child of node.content || []) {
          if (child.type === 'paragraph') {
            output.push(
              new Paragraph({
                indent: { left: convertInchesToTwip(0.35) },
                border: {
                  left: { style: BorderStyle.SINGLE, size: 16, color: 'CBD5E1', space: 10 },
                },
                spacing: { before: 80, after: 100 },
                children: buildTextRuns(child.content, { color: '4B5563' }),
              })
            );
          } else {
            output.push(...(await convertBlockNodes([child])));
          }
        }
        break;
      }

      case 'callout': {
        const variant = String(node.attrs?.variant || 'info');
        const palette: Record<string, { border: string; bg: string }> = {
          info: { border: '2563EB', bg: 'EFF6FF' },
          tip: { border: '059669', bg: 'ECFDF5' },
          warning: { border: 'D97706', bg: 'FFFBEB' },
          note: { border: '64748B', bg: 'F8FAFC' },
        };
        const style = palette[variant] || palette.info;
        const inner = await convertBlockNodes(node.content);
        const calloutTable = new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            new TableRow({
              children: [
                new TableCell({
                  shading: { type: ShadingType.CLEAR, fill: style.bg, color: 'auto' },
                  borders: {
                    left: { style: BorderStyle.SINGLE, size: 24, color: style.border },
                    top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
                    right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
                    bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
                  },
                  margins: { top: 140, bottom: 140, left: 200, right: 180 },
                  children: inner.filter((n): n is Paragraph => n instanceof Paragraph),
                }),
              ],
            }),
          ],
        });
        output.push(calloutTable);
        output.push(new Paragraph({ spacing: { after: 80 }, children: [] }));
        break;
      }

      case 'codeBlock': {
        const codeText = (node.content || []).map((c) => c.text || '').join('');
        const lines = codeText.split('\n');
        for (const line of lines) {
          output.push(
            new Paragraph({
              shading: { type: ShadingType.CLEAR, fill: 'F8FAFC', color: 'auto' },
              indent: { left: convertInchesToTwip(0.15), right: convertInchesToTwip(0.15) },
              spacing: { before: 20, after: 20 },
              children: [
                new TextRun({
                  text: line || ' ',
                  font: 'Consolas',
                  size: 19,
                  color: '1E293B',
                }),
              ],
            })
          );
        }
        output.push(new Paragraph({ spacing: { after: 80 }, children: [] }));
        break;
      }

      case 'horizontalRule': {
        const isKopRule = node.attrs?.variant === 'kop';
        output.push(
          new Paragraph({
            border: {
              bottom: isKopRule
                ? { style: BorderStyle.THICK_THIN_SMALL_GAP, size: 24, color: '0F172A', space: 4 }
                : { style: BorderStyle.SINGLE, size: 12, color: '334155', space: 4 },
            },
            spacing: { before: isKopRule ? 80 : 100, after: isKopRule ? 160 : 140 },
            children: [],
          })
        );
        break;
      }

      case 'pageBreak': {
        output.push(new Paragraph({ children: [new PageBreak()] }));
        break;
      }

      case 'image': {
        const src = String(node.attrs?.src || '');
        const resolved = await resolveImageBuffer(src);
        if (resolved) {
          const widthPctRaw = String(node.attrs?.widthPct || '75%');
          const pct = widthPctRaw.endsWith('px')
            ? Math.min(1, Math.max(0.12, parseFloat(widthPctRaw) / maxWidthPx))
            : Math.min(100, Math.max(12, parseFloat(widthPctRaw) || 75)) / 100;
          const targetWidth = Math.max(28, Math.round(Math.min(maxWidthPx, maxWidthPx * pct)));
          const targetHeight = Math.max(16, Math.round((resolved.height / Math.max(1, resolved.width)) * targetWidth));

          output.push(
            new Paragraph({
              alignment: mapAlignment(node.attrs?.align || 'center') || AlignmentType.CENTER,
              spacing: { before: 80, after: 80 },
              children: [
                new ImageRun({
                  data: resolved.data,
                  type: resolved.type,
                  transformation: {
                    width: targetWidth,
                    height: targetHeight,
                  },
                }),
              ],
            })
          );
        }
        break;
      }

      case 'table': {
        const rows = node.content || [];
        if (rows.length === 0) break;
        const isBorderless = Boolean(node.attrs?.borderless);
        const firstCells = rows[0]?.content || [];
        const colCount = Math.max(...rows.map((r) => (r.content || []).length), 1);
        const rawWidths = Array.from({ length: colCount }, (_, idx) => {
          const cw = firstCells[idx]?.attrs?.colwidth;
          return Array.isArray(cw) && Number(cw[0]) > 0 ? Number(cw[0]) : 0;
        });
        const totalRawWidth = rawWidths.reduce((a, b) => a + b, 0);
        const colPcts =
          totalRawWidth > 0 && rawWidths.every((w) => w > 0)
            ? rawWidths.map((w) => Math.max(5, Math.round((w / totalRawWidth) * 100)))
            : Array.from({ length: colCount }, () => Math.max(5, Math.round(100 / colCount)));

        const cellBorderSpec = isBorderless
          ? {
              top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
              bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
              left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
              right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
            }
          : {
              top: { style: BorderStyle.SINGLE, size: 4, color: 'D1D5DB' },
              bottom: { style: BorderStyle.SINGLE, size: 4, color: 'D1D5DB' },
              left: { style: BorderStyle.SINGLE, size: 4, color: 'D1D5DB' },
              right: { style: BorderStyle.SINGLE, size: 4, color: 'D1D5DB' },
            };

        const docxRows: TableRow[] = [];

        for (const row of rows) {
          const cells = row.content || [];
          const docxCells: TableCell[] = [];
          const isHeaderRow = !isBorderless && cells.every((c) => c.type === 'tableHeader');

          for (let cIdx = 0; cIdx < cells.length; cIdx++) {
            const cell = cells[cIdx];
            const colPct = colPcts[cIdx] || Math.round(100 / colCount);
            const cellMaxW = Math.max(60, Math.round((maxWidthPx * colPct) / 100) - 16);
            const bg =
              normalizeHex(cell.attrs?.backgroundColor) ||
              (cell.type === 'tableHeader' && !isBorderless ? 'F3F4F6' : undefined);
            const cellBlocks = await convertBlockNodes(cell.content, undefined, cellMaxW);
            const cellParagraphs = cellBlocks.filter((n): n is Paragraph => n instanceof Paragraph);
            const vAlignRaw = String(cell.attrs?.verticalAlign || '').toLowerCase();
            const vAlign =
              vAlignRaw === 'middle' || vAlignRaw === 'center'
                ? VerticalAlign.CENTER
                : vAlignRaw === 'bottom'
                  ? VerticalAlign.BOTTOM
                  : VerticalAlign.TOP;

            docxCells.push(
              new TableCell({
                width: { size: colPct, type: WidthType.PERCENTAGE },
                columnSpan: cell.attrs?.colspan && cell.attrs.colspan > 1 ? cell.attrs.colspan : undefined,
                rowSpan: cell.attrs?.rowspan && cell.attrs.rowspan > 1 ? cell.attrs.rowspan : undefined,
                verticalAlign: vAlign,
                shading: bg ? { type: ShadingType.CLEAR, fill: bg, color: 'auto' } : undefined,
                margins: isBorderless
                  ? { top: 40, bottom: 40, left: cIdx === 0 ? 0 : 60, right: 60 }
                  : { top: 80, bottom: 80, left: 100, right: 100 },
                borders: cellBorderSpec,
                children: cellParagraphs.length > 0 ? cellParagraphs : [new Paragraph('')],
              })
            );
          }

          docxRows.push(
            new TableRow({
              tableHeader: isHeaderRow,
              children: docxCells,
            })
          );
        }

        output.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: docxRows,
          })
        );
        output.push(new Paragraph({ spacing: { after: isBorderless ? 60 : 120 }, children: [] }));
        break;
      }

      default:
        if (Array.isArray(node.content)) {
          output.push(...(await convertBlockNodes(node.content, listContext, maxWidthPx)));
        }
    }
  }

  return output;
}

export async function exportAsDocx(doc: DocumentRecord): Promise<void> {
  const paper = resolveOrientedDimensions(doc.pageSetup);
  const docxAst =
    doc.docKind === 'spreadsheet' && doc.spreadsheet
      ? spreadsheetToJsonTable(doc.spreadsheet)
      : doc.content;

  const sheetColsCount =
    doc.docKind === 'spreadsheet'
      ? Math.max(1, ((docxAst.content?.[0]?.content?.[0]?.content || []) as JSONContent[]).length)
      : 0;
  const forceSheetLandscape = doc.docKind === 'spreadsheet' && sheetColsCount > 5;
  const isLandscape = forceSheetLandscape || paper.effectiveOrientation === 'landscape';
  const widthIn = isLandscape ? Math.max(paper.widthIn, paper.heightIn) : paper.widthIn;
  const heightIn = isLandscape ? Math.min(paper.widthIn, paper.heightIn) : paper.heightIn;
  const margins =
    doc.docKind === 'spreadsheet'
      ? { top: 0.6, right: 0.5, bottom: 0.6, left: 0.5 }
      : doc.pageSetup.margins;
  const maxWidthPx = Math.max(240, Math.round((widthIn - margins.left - margins.right) * 72));
  const children = await convertBlockNodes(docxAst.content, undefined, maxWidthPx);

  const alignToDocx = (al?: 'left' | 'center' | 'right') =>
    al === 'left'
      ? AlignmentType.LEFT
      : al === 'center'
      ? AlignmentType.CENTER
      : AlignmentType.RIGHT;

  const buildBandParagraphs = (pos: 'header' | 'footer', pageNum = 2): Paragraph[] => {
    const slots = resolveBandSlots(doc.headerFooter, pos, undefined, pageNum);
    const hasNum =
      doc.headerFooter.showPageNumbers &&
      doc.headerFooter.pageNumberPosition === pos &&
      !(doc.headerFooter.hidePageNumberOnFirstPage && pageNum === 1);
    const numAlign = doc.headerFooter.pageNumberAlign || 'right';
    const hasAny = Boolean(slots.left || slots.center || slots.right || hasNum);
    if (!hasAny) return [];

    const out: Paragraph[] = [];
    (['left', 'center', 'right'] as const).forEach((side) => {
      const txt = slots[side];
      const includeNumHere = hasNum && numAlign === side;
      if (!txt && !includeNumHere) return;
      const runs: TextRun[] = [];
      if (txt) runs.push(new TextRun({ text: txt, size: 18, color: '6B7280' }));
      if (includeNumHere) {
        if (runs.length > 0) runs.push(new TextRun({ text: '   ·   ', size: 18, color: '9CA3AF' }));
        runs.push(new TextRun({ children: [PageNumber.CURRENT], size: 18, color: '6B7280' }));
      }
      out.push(new Paragraph({ alignment: alignToDocx(side), children: runs }));
    });
    return out;
  };

  const useFirstPageOverride = Boolean(
    doc.headerFooter.differentFirstPage || doc.headerFooter.hidePageNumberOnFirstPage
  );
  const headerChildren = buildBandParagraphs('header', 2);
  const footerChildren = buildBandParagraphs('footer', 2);
  const firstHeaderChildren = useFirstPageOverride
    ? buildBandParagraphs('header', 1)
    : [];
  const firstFooterChildren = useFirstPageOverride
    ? buildBandParagraphs('footer', 1)
    : [];

  const docxDoc = new Document({
    title: doc.title,
    creator: 'Cakrawala',
    numbering: {
      config: [
        {
          reference: 'cakrawala-ordered',
          levels: [0, 1, 2, 3, 4].map((lvl) => ({
            level: lvl,
            format: LevelFormat.DECIMAL,
            text: `%${lvl + 1}.`,
            alignment: AlignmentType.LEFT,
            style: {
              paragraph: {
                indent: { left: convertInchesToTwip(0.35 * (lvl + 1)), hanging: convertInchesToTwip(0.2) },
              },
            },
          })),
        },
      ],
    },
    sections: [
      {
        properties: {
          titlePage: useFirstPageOverride,
          page: {
            size: {
              width: convertInchesToTwip(widthIn),
              height: convertInchesToTwip(heightIn),
              orientation: isLandscape ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT,
            },
            margin: {
              top: convertInchesToTwip(margins.top),
              right: convertInchesToTwip(margins.right),
              bottom: convertInchesToTwip(margins.bottom),
              left: convertInchesToTwip(margins.left),
            },
          },
        },
        headers:
          headerChildren.length > 0 || firstHeaderChildren.length > 0
            ? {
                ...(headerChildren.length > 0 ? { default: new Header({ children: headerChildren }) } : {}),
                ...(useFirstPageOverride
                  ? { first: new Header({ children: firstHeaderChildren.length > 0 ? firstHeaderChildren : [new Paragraph('')] }) }
                  : {}),
              }
            : undefined,
        footers:
          footerChildren.length > 0 || firstFooterChildren.length > 0
            ? {
                ...(footerChildren.length > 0 ? { default: new Footer({ children: footerChildren }) } : {}),
                ...(useFirstPageOverride
                  ? { first: new Footer({ children: firstFooterChildren.length > 0 ? firstFooterChildren : [new Paragraph('')] }) }
                  : {}),
              }
            : undefined,
        children: children.length > 0 ? children : [new Paragraph('')],
      },
    ],
  });

  const blob = await Packer.toBlob(docxDoc);
  triggerDownload(blob, `${sanitizeFilename(doc.title)}.docx`);
}
