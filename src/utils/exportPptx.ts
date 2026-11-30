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

interface SlideData {
  title: string;
  bullets: string[];
}

function splitContentIntoSlides(doc: DocumentRecord): SlideData[] {
  const nodes = doc.content.content || [];
  const slides: SlideData[] = [];
  let current: SlideData = { title: doc.title, bullets: [] };

  const pushCurrentIfNonEmpty = () => {
    if (current.title || current.bullets.length > 0) {
      slides.push(current);
    }
  };

  for (const node of nodes) {
    if (node.type === 'pageBreak') {
      pushCurrentIfNonEmpty();
      current = { title: '', bullets: [] };
      continue;
    }

    if (node.type === 'heading') {
      const headingText = extractPlainTextFromJson(node).trim();
      const level = Number(node.attrs?.level || 1);
      if (level <= 2 && (current.title || current.bullets.length > 0)) {
        pushCurrentIfNonEmpty();
        current = { title: headingText, bullets: [] };
      } else if (!current.title) {
        current.title = headingText;
      } else if (headingText) {
        current.bullets.push(headingText);
      }
      continue;
    }

    if (node.type === 'bulletList' || node.type === 'orderedList' || node.type === 'taskList') {
      for (const item of node.content || []) {
        const line = extractPlainTextFromJson(item).replace(/\s+/g, ' ').trim();
        if (line) current.bullets.push(line);
      }
      continue;
    }

    if (node.type === 'table') {
      for (const row of node.content || []) {
        const cells = (row.content || [])
          .map((c) => extractPlainTextFromJson(c).replace(/\s+/g, ' ').trim())
          .filter(Boolean);
        if (cells.length > 0) current.bullets.push(cells.join('  |  '));
      }
      continue;
    }

    const txt = extractPlainTextFromJson(node).replace(/\s+/g, ' ').trim();
    if (txt) {
      current.bullets.push(txt);
    }
  }

  pushCurrentIfNonEmpty();
  if (slides.length === 0) {
    slides.push({ title: doc.title || 'Presentation', bullets: ['Created with Cakrawala Docs'] });
  }
  return slides;
}

function buildSlideXml(slide: SlideData): string {
  const titleXml = escapeXml(slide.title || 'Slide');
  const bodyLines = slide.bullets.length > 0 ? slide.bullets.slice(0, 12) : [''];
  const paragraphsXml = bodyLines
    .map(
      (line) => `<a:p>
        <a:pPr marL="228600" indent="-228600"><a:buChar char="•"/></a:pPr>
        <a:r><a:rPr lang="en-US" sz="1800" dirty="0"><a:solidFill><a:srgbClr val="334155"/></a:solidFill></a:rPr><a:t>${escapeXml(line)}</a:t></a:r>
      </a:p>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
       xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
       xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:spTree>
      <p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
      <p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>
      <p:sp>
        <p:nvSpPr><p:cNvPr id="2" name="Title"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph type="title"/></p:nvPr></p:nvSpPr>
        <p:spPr><a:xfrm><a:off x="685800" y="457200"/><a:ext cx="10820400" cy="1143000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>
        <p:txBody>
          <a:bodyPr/>
          <a:lstStyle/>
          <a:p><a:r><a:rPr lang="en-US" sz="3200" b="1" dirty="0"><a:solidFill><a:srgbClr val="0F172A"/></a:solidFill></a:rPr><a:t>${titleXml}</a:t></a:r></a:p>
        </p:txBody>
      </p:sp>
      <p:sp>
        <p:nvSpPr><p:cNvPr id="3" name="Content"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph idx="1"/></p:nvPr></p:nvSpPr>
        <p:spPr><a:xfrm><a:off x="685800" y="1752600"/><a:ext cx="10820400" cy="4419600"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>
        <p:txBody>
          <a:bodyPr wrap="square"/>
          <a:lstStyle/>
          ${paragraphsXml}
        </p:txBody>
      </p:sp>
    </p:spTree>
  </p:cSld>
  <p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>
</p:sld>`;
}

export async function exportAsPptx(doc: DocumentRecord): Promise<void> {
  const slides = splitContentIntoSlides(doc);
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

  const dims = resolveOrientedDimensions(doc.pageSetup);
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

  slides.forEach((slide, i) => {
    zip.file(
      `ppt/slides/_rels/slide${i + 1}.xml.rels`,
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
</Relationships>`
    );
    zip.file(`ppt/slides/slide${i + 1}.xml`, buildSlideXml(slide));
  });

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
