import JSZip from 'jszip';
import type { JSONContent } from '@tiptap/core';
import { resolveOrientedDimensions } from '../constants/editor';
import type { DocumentRecord, SpreadsheetData } from '../types/document';
import { sanitizeFilename, triggerDownload } from './exportFormats';
import { extractPlainTextFromJson } from './storage';
import { createEmptySpreadsheetData, DEFAULT_SPREADSHEET_COLS, DEFAULT_SPREADSHEET_ROWS } from './spreadsheetEngine';

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function normalizeHex6(raw?: string | null, fallback = 'FFFFFF'): string {
  if (!raw) return fallback;
  const s = raw.trim().replace(/^#/, '');
  if (s.length === 3) {
    return s
      .split('')
      .map((c) => c + c)
      .join('')
      .toUpperCase();
  }
  if (/^[0-9a-fA-F]{6}$/.test(s)) return s.toUpperCase();
  return fallback;
}

function isDarkHex(hex6: string): boolean {
  const r = parseInt(hex6.slice(0, 2), 16);
  const g = parseInt(hex6.slice(2, 4), 16);
  const b = parseInt(hex6.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.45;
}

interface SlideParagraphLine {
  kind: 'paragraph' | 'bullet' | 'ordered';
  align?: 'l' | 'ctr' | 'r';
  runs: { text: string; bold?: boolean; italic?: boolean; colorHex?: string; sizeHundredPt?: number }[];
}

interface SlideImageItem {
  dataUrl: string;
  align?: 'left' | 'center' | 'right';
  widthPct?: number;
}

interface SlideTableItem {
  rows: string[][];
  colWidths: number[];
  hasHeader: boolean;
  borderless: boolean;
}

interface SlideData {
  title: string;
  titleAlign?: 'l' | 'ctr' | 'r';
  lines: SlideParagraphLine[];
  images: SlideImageItem[];
  tables: SlideTableItem[];
}

function mapPptAlign(align?: string): 'l' | 'ctr' | 'r' | undefined {
  if (align === 'center') return 'ctr';
  if (align === 'right') return 'r';
  if (align === 'left') return 'l';
  return undefined;
}

function extractStyledRuns(
  content: JSONContent[] | undefined,
  defaultColorHex: string,
  defaultSz = 1600
): SlideParagraphLine['runs'] {
  if (!content || content.length === 0) return [{ text: '', colorHex: defaultColorHex, sizeHundredPt: defaultSz }];
  const runs: SlideParagraphLine['runs'] = [];
  for (const node of content) {
    if (node.type === 'hardBreak') {
      runs.push({ text: '\n', colorHex: defaultColorHex, sizeHundredPt: defaultSz });
      continue;
    }
    if (node.type !== 'text') continue;
    const marks = node.marks || [];
    const ts = marks.find((m) => m.type === 'textStyle')?.attrs;
    const cHex = ts?.color ? normalizeHex6(String(ts.color), defaultColorHex) : defaultColorHex;
    const ptNum = ts?.fontSize ? parseFloat(String(ts.fontSize)) : NaN;
    const sz = !Number.isNaN(ptNum) && ptNum > 0 ? Math.min(4800, Math.round(ptNum * 100)) : defaultSz;
    runs.push({
      text: node.text || '',
      bold: marks.some((m) => m.type === 'bold'),
      italic: marks.some((m) => m.type === 'italic'),
      colorHex: cHex,
      sizeHundredPt: sz,
    });
  }
  return runs.length > 0 ? runs : [{ text: '', colorHex: defaultColorHex, sizeHundredPt: defaultSz }];
}

function splitContentIntoSlides(doc: DocumentRecord, bodyColorHex: string): SlideData[] {
  const nodes = doc.content.content || [];
  const slides: SlideData[] = [];
  let current: SlideData = { title: '', lines: [], images: [], tables: [] };

  const hasContent = (s: SlideData) =>
    Boolean(s.title || s.lines.length > 0 || s.images.length > 0 || s.tables.length > 0);

  const pushCurrentIfNonEmpty = () => {
    if (hasContent(current)) {
      slides.push(current);
    }
  };

  for (const node of nodes) {
    if (node.type === 'pageBreak') {
      pushCurrentIfNonEmpty();
      current = { title: '', lines: [], images: [], tables: [] };
      continue;
    }

    if (node.type === 'heading') {
      const headingText = extractPlainTextFromJson(node).trim();
      const align = mapPptAlign(node.attrs?.textAlign);
      const level = Number(node.attrs?.level || 1);
      if (!current.title && level <= 2 && current.lines.length === 0 && current.images.length === 0 && current.tables.length === 0) {
        current.title = headingText;
        current.titleAlign = align;
      } else if (headingText) {
        current.lines.push({
          kind: 'paragraph',
          align,
          runs: [{ text: headingText, bold: true, colorHex: bodyColorHex, sizeHundredPt: 2000 }],
        });
      }
      continue;
    }

    if (node.type === 'bulletList' || node.type === 'orderedList' || node.type === 'taskList') {
      const kind = node.type === 'orderedList' ? 'ordered' : 'bullet';
      for (const item of node.content || []) {
        const firstP = (item.content || []).find((c) => c.type === 'paragraph');
        const txt = extractPlainTextFromJson(item).replace(/\s+/g, ' ').trim();
        if (txt) {
          current.lines.push({
            kind,
            runs: firstP
              ? extractStyledRuns(firstP.content, bodyColorHex, 1600)
              : [{ text: txt, colorHex: bodyColorHex, sizeHundredPt: 1600 }],
          });
        }
      }
      continue;
    }

    if (node.type === 'image' && node.attrs?.src) {
      const pct = Math.min(90, Math.max(15, parseFloat(String(node.attrs?.widthPct || '55%')) || 55)) / 100;
      current.images.push({
        dataUrl: String(node.attrs.src),
        align: (node.attrs?.align as 'left' | 'center' | 'right') || 'center',
        widthPct: pct,
      });
      continue;
    }

    if (node.type === 'table') {
      const tRows = node.content || [];
      if (tRows.length > 0) {
        const matrix = tRows.map((row) =>
          (row.content || []).map((c) => extractPlainTextFromJson(c).replace(/\s+/g, ' ').trim())
        );
        const firstCells = tRows[0]?.content || [];
        const cols = Math.max(...matrix.map((r) => r.length), 1);
        const rawW = Array.from({ length: cols }, (_, i) => {
          const cw = firstCells[i]?.attrs?.colwidth;
          return Array.isArray(cw) && Number(cw[0]) > 0 ? Number(cw[0]) : 1;
        });
        current.tables.push({
          rows: matrix,
          colWidths: rawW,
          hasHeader: !node.attrs?.borderless && firstCells.every((c) => c.type === 'tableHeader'),
          borderless: Boolean(node.attrs?.borderless),
        });
      }
      continue;
    }

    const txt = extractPlainTextFromJson(node).replace(/\s+/g, ' ').trim();
    if (txt) {
      current.lines.push({
        kind: 'paragraph',
        align: mapPptAlign(node.attrs?.textAlign),
        runs: extractStyledRuns(node.content, bodyColorHex, 1600),
      });
    }
  }

  pushCurrentIfNonEmpty();
  if (slides.length === 0) {
    slides.push({
      title: doc.title || 'Presentasi',
      lines: [{ kind: 'paragraph', runs: [{ text: 'Created with Cakrawala', colorHex: bodyColorHex, sizeHundredPt: 1600 }] }],
      images: [],
      tables: [],
    });
  }
  return slides;
}

async function dataUrlToPngBytes(src: string): Promise<{ bytes: Uint8Array; width: number; height: number } | null> {
  try {
    const pngUrl = src.startsWith('data:image/png')
      ? src
      : await new Promise<string | null>((resolve) => {
          const img = new window.Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => {
            try {
              const cvs = document.createElement('canvas');
              cvs.width = img.naturalWidth || 400;
              cvs.height = img.naturalHeight || 260;
              const ctx = cvs.getContext('2d');
              if (!ctx) return resolve(null);
              ctx.drawImage(img, 0, 0);
              resolve(cvs.toDataURL('image/png'));
            } catch {
              resolve(null);
            }
          };
          img.onerror = () => resolve(null);
          img.src = src;
        });

    if (!pngUrl) return null;
    const m = pngUrl.match(/^data:image\/png;base64,(.*)$/);
    if (!m) return null;
    const bin = atob(m[1]);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);

    const dims = await new Promise<{ width: number; height: number }>((resolve) => {
      const img = new window.Image();
      img.onload = () => resolve({ width: img.naturalWidth || 400, height: img.naturalHeight || 260 });
      img.onerror = () => resolve({ width: 400, height: 260 });
      img.src = pngUrl;
    });
    return { bytes, ...dims };
  } catch {
    return null;
  }
}

function buildSlideXml(
  slide: SlideData,
  dims: { widthIn: number; heightIn: number },
  bgHex: string,
  titleHex: string,
  bodyHex: string,
  picEntries: { rId: string; width: number; height: number; align?: 'left' | 'center' | 'right'; widthPct?: number }[]
): string {
  const sldCx = Math.round(dims.widthIn * 914400);
  const sldCy = Math.round(dims.heightIn * 914400);
  const marginX = Math.round(0.6 * 914400);
  const contentCx = Math.max(914400, sldCx - marginX * 2);

  const hasTitle = Boolean(slide.title?.trim());
  const titleY = Math.round(0.35 * 914400);
  const titleCy = Math.round(0.75 * 914400);

  let curY = hasTitle ? titleY + titleCy + Math.round(0.15 * 914400) : Math.round(0.45 * 914400);
  const bottomLimit = sldCy - Math.round(0.35 * 914400);

  let shapeId = 2;
  const shapes: string[] = [];

  if (hasTitle) {
    shapes.push(`<p:sp>
        <p:nvSpPr><p:cNvPr id="${shapeId++}" name="Title"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph type="title"/></p:nvPr></p:nvSpPr>
        <p:spPr><a:xfrm><a:off x="${marginX}" y="${titleY}"/><a:ext cx="${contentCx}" cy="${titleCy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>
        <p:txBody>
          <a:bodyPr wrap="square"/>
          <a:lstStyle/>
          <a:p>${slide.titleAlign ? `<a:pPr algn="${slide.titleAlign}"/>` : ''}<a:r><a:rPr lang="en-US" sz="2800" b="1" dirty="0"><a:solidFill><a:srgbClr val="${titleHex}"/></a:solidFill></a:rPr><a:t>${escapeXml(slide.title)}</a:t></a:r></a:p>
        </p:txBody>
      </p:sp>`);
  }

  if (slide.lines.length > 0) {
    const reserveImgOrTable = picEntries.length > 0 || slide.tables.length > 0 ? Math.round((bottomLimit - curY) * 0.45) : 0;
    const textBoxCy = Math.max(600000, bottomLimit - curY - reserveImgOrTable);
    const paragraphsXml = slide.lines
      .slice(0, 14)
      .map((line) => {
        const pPrAttrs = line.align ? ` algn="${line.align}"` : '';
        const pPrInner =
          line.kind === 'bullet'
            ? '<a:buChar char="•"/>'
            : line.kind === 'ordered'
              ? '<a:buAutoNum type="arabicPeriod"/>'
              : '<a:buNone/>';
        const pPr =
          line.kind === 'paragraph'
            ? `<a:pPr${pPrAttrs}><a:buNone/></a:pPr>`
            : `<a:pPr marL="228600" indent="-228600"${pPrAttrs}>${pPrInner}</a:pPr>`;
        const runsXml = line.runs
          .map(
            (r) =>
              `<a:r><a:rPr lang="en-US" sz="${r.sizeHundredPt || 1600}"${r.bold ? ' b="1"' : ''}${r.italic ? ' i="1"' : ''} dirty="0"><a:solidFill><a:srgbClr val="${r.colorHex || bodyHex}"/></a:solidFill></a:rPr><a:t>${escapeXml(r.text)}</a:t></a:r>`
          )
          .join('');
        return `<a:p>${pPr}${runsXml}</a:p>`;
      })
      .join('\n          ');

    shapes.push(`<p:sp>
        <p:nvSpPr><p:cNvPr id="${shapeId++}" name="Content"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph idx="1"/></p:nvPr></p:nvSpPr>
        <p:spPr><a:xfrm><a:off x="${marginX}" y="${curY}"/><a:ext cx="${contentCx}" cy="${textBoxCy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>
        <p:txBody>
          <a:bodyPr wrap="square"/>
          <a:lstStyle/>
          ${paragraphsXml}
        </p:txBody>
      </p:sp>`);
    curY += Math.min(textBoxCy, slide.lines.slice(0, 14).length * 360000 + 200000);
  }

  for (const tbl of slide.tables.slice(0, 2)) {
    const tblY = Math.min(curY + 90000, Math.max(marginX, bottomLimit - 1400000));
    const colCount = Math.max(1, tbl.colWidths.length);
    const totalW = tbl.colWidths.reduce((a, b) => a + b, 0) || colCount;
    const gridCols = tbl.colWidths
      .map((w) => `<a:gridCol w="${Math.round((w / totalW) * contentCx)}"/>`)
      .join('');
    const rowH = Math.min(380000, Math.max(240000, Math.floor((bottomLimit - tblY) / Math.max(1, tbl.rows.length))));
    const rowsXml = tbl.rows
      .slice(0, 8)
      .map((r, rIdx) => {
        const isHdr = tbl.hasHeader && rIdx === 0;
        const cellsXml = Array.from({ length: colCount }, (_, cIdx) => {
          const val = r[cIdx] || '';
          return `<a:tc><a:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr lang="en-US" sz="1200"${isHdr ? ' b="1"' : ''} dirty="0"><a:solidFill><a:srgbClr val="${bodyHex}"/></a:solidFill></a:rPr><a:t>${escapeXml(val)}</a:t></a:r></a:p></a:txBody><a:tcPr>${isHdr ? '<a:solidFill><a:srgbClr val="E2E8F0"/></a:solidFill>' : ''}</a:tcPr></a:tc>`;
        }).join('');
        return `<a:tr h="${rowH}">${cellsXml}</a:tr>`;
      })
      .join('');

    shapes.push(`<p:graphicFrame>
        <p:nvGraphicFramePr><p:cNvPr id="${shapeId++}" name="Table"/><p:cNvGraphicFramePr><a:graphicFrameLocks noGrp="1"/></p:cNvGraphicFramePr><p:nvPr/></p:nvGraphicFramePr>
        <p:xfrm><a:off x="${marginX}" y="${tblY}"/><a:ext cx="${contentCx}" cy="${rowH * Math.min(8, tbl.rows.length)}"/></p:xfrm>
        <a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/table"><a:tbl><a:tblPr firstRow="${tbl.hasHeader ? '1' : '0'}" bandRow="1"/><a:tblGrid>${gridCols}</a:tblGrid>${rowsXml}</a:tbl></a:graphicData></a:graphic>
      </p:graphicFrame>`);
    curY = tblY + rowH * Math.min(8, tbl.rows.length) + 120000;
  }

  for (const pic of picEntries.slice(0, 3)) {
    const availH = Math.max(700000, bottomLimit - curY);
    const maxPicCx = Math.round(contentCx * (pic.widthPct || 0.55));
    const aspect = pic.height / Math.max(1, pic.width);
    let extCx = maxPicCx;
    let extCy = Math.round(extCx * aspect);
    if (extCy > availH) {
      extCy = availH;
      extCx = Math.round(extCy / Math.max(0.1, aspect));
    }
    const offX =
      pic.align === 'left'
        ? marginX
        : pic.align === 'right'
          ? sldCx - marginX - extCx
          : Math.round((sldCx - extCx) / 2);

    shapes.push(`<p:pic>
        <p:nvPicPr><p:cNvPr id="${shapeId++}" name="Picture"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr>
        <p:blipFill><a:blip r:embed="${pic.rId}"/><a:stretch><a:fillRect/></a:stretch></p:blipFill>
        <p:spPr><a:xfrm><a:off x="${offX}" y="${curY}"/><a:ext cx="${extCx}" cy="${extCy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>
      </p:pic>`);
    curY += extCy + 120000;
  }

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
       xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
       xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:bg><p:bgPr><a:solidFill><a:srgbClr val="${bgHex}"/></a:solidFill><a:effectLst/></p:bgPr></p:bg>
    <p:spTree>
      <p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
      <p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>
      ${shapes.join('\n      ')}
    </p:spTree>
  </p:cSld>
  <p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>
</p:sld>`;
}

export async function exportAsPptx(doc: DocumentRecord): Promise<void> {
  const bgHex = normalizeHex6(doc.pageSetup.pageColor, 'FFFFFF');
  const darkBg = isDarkHex(bgHex);
  const titleHex = darkBg ? 'F8FAFC' : '0F172A';
  const bodyHex = darkBg ? 'CBD5E1' : '334155';
  const slides = splitContentIntoSlides(doc, bodyHex);
  const dims = resolveOrientedDimensions(doc.pageSetup);
  const zip = new JSZip();

  const slideOverrides = slides
    .map(
      (_, i) =>
        `<Override PartName="/ppt/slides/slide${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`
    )
    .join('\n  ');

  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Default Extension="png" ContentType="image/png"/>
  <Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>
  <Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>
  <Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>
  <Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>
  ${slideOverrides}
</Types>`
  );

  zip.file(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>
</Relationships>`
  );

  const presRels = slides
    .map(
      (_, i) =>
        `<Relationship Id="rId${i + 2}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide${i + 1}.xml"/>`
    )
    .join('\n  ');

  zip.file(
    'ppt/_rels/presentation.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>
  ${presRels}
</Relationships>`
  );

  const sldIdLst = slides
    .map((_, i) => `<p:sldId id="${256 + i}" r:id="rId${i + 2}"/>`)
    .join('\n    ');

  const sldCx = Math.round(dims.widthIn * 914400);
  const sldCy = Math.round(dims.heightIn * 914400);

  zip.file(
    'ppt/presentation.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
                xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
                xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>
  <p:sldIdLst>
    ${sldIdLst}
  </p:sldIdLst>
  <p:sldSz cx="${sldCx}" cy="${sldCy}"/>
  <p:notesSz cx="6858000" cy="9144000"/>
</p:presentation>`
  );

  zip.file(
    'ppt/slideMasters/_rels/slideMaster1.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/>
</Relationships>`
  );

  zip.file(
    'ppt/slideMasters/slideMaster1.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
             xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
             xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld><p:bg><p:bgPr><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill><a:effectLst/></p:bgPr></p:bg><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree></p:cSld>
  <p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>
  <p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst>
</p:sldMaster>`
  );

  zip.file(
    'ppt/slideLayouts/_rels/slideLayout1.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/>
</Relationships>`
  );

  zip.file(
    'ppt/slideLayouts/slideLayout1.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldLayout xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
             xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
             xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" type="titleAndBody" preserve="1">
  <p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree></p:cSld>
  <p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>
</p:sldLayout>`
  );

  zip.file(
    'ppt/theme/theme1.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Cakrawala">
  <a:themeElements>
    <a:clrScheme name="Cakrawala">
      <a:dk1><a:srgbClr val="0F172A"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1>
      <a:dk2><a:srgbClr val="334155"/></a:dk2><a:lt2><a:srgbClr val="F8FAFC"/></a:lt2>
      <a:accent1><a:srgbClr val="2563EB"/></a:accent1><a:accent2><a:srgbClr val="0EA5E9"/></a:accent2>
      <a:accent3><a:srgbClr val="10B981"/></a:accent3><a:accent4><a:srgbClr val="F59E0B"/></a:accent4>
      <a:accent5><a:srgbClr val="6366F1"/></a:accent5><a:accent6><a:srgbClr val="64748B"/></a:accent6>
      <a:hlink><a:srgbClr val="2563EB"/></a:hlink><a:folHlink><a:srgbClr val="1D4ED8"/></a:folHlink>
    </a:clrScheme>
    <a:fontScheme name="Cakrawala"><a:majorFont><a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont><a:minorFont><a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont></a:fontScheme>
    <a:fmtScheme name="Cakrawala"><a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst><a:lnStyleLst><a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst><a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst><a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst></a:fmtScheme>
  </a:themeElements>
</a:theme>`
  );

  let mediaCounter = 1;
  for (let i = 0; i < slides.length; i++) {
    const slide = slides[i];
    const picEntries: {
      rId: string;
      width: number;
      height: number;
      align?: 'left' | 'center' | 'right';
      widthPct?: number;
    }[] = [];
    const extraRels: string[] = [];

    for (const img of slide.images.slice(0, 3)) {
      const pngData = await dataUrlToPngBytes(img.dataUrl);
      if (!pngData) continue;
      const mediaName = `image${mediaCounter++}.png`;
      const rId = `rId${extraRels.length + 2}`;
      zip.file(`ppt/media/${mediaName}`, pngData.bytes);
      extraRels.push(
        `<Relationship Id="${rId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/${mediaName}"/>`
      );
      picEntries.push({
        rId,
        width: pngData.width,
        height: pngData.height,
        align: img.align,
        widthPct: img.widthPct,
      });
    }

    zip.file(
      `ppt/slides/_rels/slide${i + 1}.xml.rels`,
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
  ${extraRels.join('\n  ')}
</Relationships>`
    );
    zip.file(
      `ppt/slides/slide${i + 1}.xml`,
      buildSlideXml(slide, dims, bgHex, titleHex, bodyHex, picEntries)
    );
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  triggerDownload(blob, `${sanitizeFilename(doc.title)}.pptx`);
}

export function buildFullSpreadsheetTable(
  headers: string[],
  rows: { cells: string[]; colors?: (string | undefined)[] }[],
  totalCols = 12,
  totalRows = 38,
  options?: { colWidthPx?: number; emptyPlain?: boolean }
): JSONContent {
  const colWidth = options?.colWidthPx ?? 120;
  const emptyPlain = options?.emptyPlain ?? false;

  const firstRowCells = Array.from({ length: totalCols }, (_, c) => {
    if (emptyPlain) {
      return {
        type: 'tableCell',
        attrs: { colwidth: [colWidth] },
        content: [{ type: 'paragraph' }],
      };
    }
    const label = headers[c] ?? String.fromCharCode(65 + c);
    return {
      type: 'tableHeader',
      attrs: { colwidth: [colWidth], backgroundColor: '#F8FAFC' },
      content: [
        {
          type: 'paragraph',
          content: [{ type: 'text', marks: [{ type: 'bold' }], text: label }],
        },
      ],
    };
  });

  const bodyRows = Array.from({ length: Math.max(1, totalRows - 1) }, (_, r) => {
    const rowData = rows[r];
    return {
      type: 'tableRow',
      content: Array.from({ length: totalCols }, (_, c) => {
        const text = emptyPlain ? '' : rowData?.cells[c] || '';
        const bg = emptyPlain ? undefined : rowData?.colors?.[c];
        return {
          type: 'tableCell',
          attrs: { colwidth: [colWidth], ...(bg ? { backgroundColor: bg } : {}) },
          content: [
            {
              type: 'paragraph',
              ...(text ? { content: [{ type: 'text', text }] } : {}),
            },
          ],
        };
      }),
    };
  });

  return {
    type: 'doc',
    content: [
      {
        type: 'table',
        content: [{ type: 'tableRow', content: firstRowCells }, ...bodyRows],
      },
    ],
  };
}

export function createStarterFormatTemplate(kind: 'document' | 'presentation' | 'spreadsheet' | 'spec'): {
  title: string;
  docKind: 'document' | 'presentation' | 'spreadsheet' | 'spec';
  content: JSONContent;
  spreadsheet?: SpreadsheetData;
  pageSetup?: DocumentRecord['pageSetup'];
} {
  if (kind === 'presentation') {
    return {
      title: 'Untitled Presentation',
      docKind: 'presentation',
      pageSetup: {
        paperSize: 'custom',
        orientation: 'landscape',
        marginPreset: 'normal',
        margins: { top: 0.55, right: 0.7, bottom: 0.55, left: 0.7 },
        customSize: { widthIn: 10, heightIn: 5.625, unit: 'in' },
        pageColor: '#FFFFFF',
        pageless: false,
      },
      content: {
        type: 'doc',
        content: [{ type: 'paragraph' }],
      },
    };
  }

  if (kind === 'spreadsheet') {
    return {
      title: 'Untitled Spreadsheet',
      docKind: 'spreadsheet',
      pageSetup: {
        paperSize: 'a4',
        orientation: 'landscape',
        marginPreset: 'custom',
        margins: { top: 0, right: 0, bottom: 0, left: 0 },
        pageColor: '#FFFFFF',
        pageless: true,
      },
      spreadsheet: createEmptySpreadsheetData(DEFAULT_SPREADSHEET_COLS, DEFAULT_SPREADSHEET_ROWS),
      content: {
        type: 'doc',
        content: [{ type: 'paragraph' }],
      },
    };
  }

  if (kind === 'spec') {
    return {
      title: 'Untitled Technical Spec',
      docKind: 'spec',
      pageSetup: {
        paperSize: 'a4',
        orientation: 'portrait',
        marginPreset: 'normal',
        margins: { top: 1, right: 0.9, bottom: 1, left: 0.9 },
        pageColor: '#FFFFFF',
        pageless: true,
      },
      content: {
        type: 'doc',
        content: [{ type: 'paragraph' }],
      },
    };
  }

  return {
    title: 'Untitled Word Document',
    docKind: 'document',
    pageSetup: {
      paperSize: 'a4',
      orientation: 'portrait',
      marginPreset: 'normal',
      margins: { top: 1, right: 0.9, bottom: 1, left: 0.9 },
      pageColor: '#FFFFFF',
      pageless: false,
    },
    content: {
      type: 'doc',
      content: [{ type: 'paragraph' }],
    },
  };
}
