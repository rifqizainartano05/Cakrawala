import JSZip from 'jszip';
import * as mammoth from 'mammoth/mammoth.browser';
import { generateJSON, type JSONContent } from '@tiptap/core';
import { DEFAULT_HEADER_FOOTER, DEFAULT_PAGE_SETUP, PAPER_DIMENSIONS } from '../constants/editor';
import { BLANK_DOCUMENT_TEMPLATE } from '../data/templates';
import { createEditorExtensions } from '../editor/createExtensions';
import type { DocumentRecord, HeaderFooterConfig, PageSetup, PaperSize } from '../types/document';
import { createDocumentFromTemplate, generateId } from './storage';

export interface ImportedResult {
  title: string;
  content: JSONContent;
  pageSetup?: PageSetup;
  headerFooter?: HeaderFooterConfig;
  record?: DocumentRecord;
  warnings: string[];
}

function stripExtension(filename: string): string {
  return filename.replace(/\.[^.]+$/, '') || 'Imported Document';
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function formatInlineMarkdownToHtml(line: string): string {
  let out = escapeHtml(line);
  out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  out = out.replace(/~~([^~]+)~~/g, '<s>$1</s>');
  out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
  return out;
}

function markdownToHtml(md: string): string {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const htmlParts: string[] = [];
  let inCode = false;
  let codeBuf: string[] = [];
  let listType: 'ul' | 'ol' | 'task' | null = null;

  const closeList = () => {
    if (listType) {
      htmlParts.push(listType === 'ol' ? '</ol>' : '</ul>');
      listType = null;
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.trim().startsWith('```')) {
      closeList();
      if (!inCode) {
        inCode = true;
        codeBuf = [];
      } else {
        inCode = false;
        htmlParts.push(`<pre><code>${escapeHtml(codeBuf.join('\n'))}</code></pre>`);
      }
      continue;
    }

    if (inCode) {
      codeBuf.push(line);
      continue;
    }

    const trimmed = line.trim();
    if (!trimmed) {
      closeList();
      continue;
    }

    if (/^---+$/.test(trimmed) || /^\*\*\*+$/.test(trimmed)) {
      closeList();
      htmlParts.push('<hr />');
      continue;
    }

    const headingMatch = trimmed.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      closeList();
      const lvl = headingMatch[1].length;
      htmlParts.push(`<h${lvl}>${formatInlineMarkdownToHtml(headingMatch[2])}</h${lvl}>`);
      continue;
    }

    const taskMatch = trimmed.match(/^[-*]\s+\[([ xX])\]\s+(.+)$/);
    if (taskMatch) {
      if (listType !== 'task') {
        closeList();
        listType = 'task';
        htmlParts.push('<ul data-type="taskList">');
      }
      const checked = taskMatch[1].toLowerCase() === 'x';
      htmlParts.push(
        `<li data-type="taskItem" data-checked="${checked}"><label><input type="checkbox" ${checked ? 'checked' : ''} /></label><div><p>${formatInlineMarkdownToHtml(taskMatch[2])}</p></div></li>`
      );
      continue;
    }

    const ulMatch = trimmed.match(/^[-*+]\s+(.+)$/);
    if (ulMatch) {
      if (listType !== 'ul') {
        closeList();
        listType = 'ul';
        htmlParts.push('<ul>');
      }
      htmlParts.push(`<li><p>${formatInlineMarkdownToHtml(ulMatch[1])}</p></li>`);
      continue;
    }

    const olMatch = trimmed.match(/^\d+\.\s+(.+)$/);
    if (olMatch) {
      if (listType !== 'ol') {
        closeList();
        listType = 'ol';
        htmlParts.push('<ol>');
      }
      htmlParts.push(`<li><p>${formatInlineMarkdownToHtml(olMatch[1])}</p></li>`);
      continue;
    }

    if (trimmed.startsWith('> ')) {
      closeList();
      htmlParts.push(`<blockquote><p>${formatInlineMarkdownToHtml(trimmed.slice(2))}</p></blockquote>`);
      continue;
    }

    if (trimmed.startsWith('|') && trimmed.endsWith('|') && i + 1 < lines.length && lines[i + 1].trim().startsWith('|')) {
      closeList();
      const rows: string[][] = [];
      let j = i;
      while (j < lines.length && lines[j].trim().startsWith('|')) {
        const rowLine = lines[j].trim();
        if (!/^\|[\s:|-]+\|$/.test(rowLine)) {
          const cells = rowLine.slice(1, -1).split('|').map((c) => c.trim());
          rows.push(cells);
        }
        j++;
      }
      i = j - 1;
      if (rows.length > 0) {
        const tableRows = rows
          .map((cells, rIdx) => {
            const tag = rIdx === 0 ? 'th' : 'td';
            return `<tr>${cells.map((c) => `<${tag}><p>${formatInlineMarkdownToHtml(c)}</p></${tag}>`).join('')}</tr>`;
          })
          .join('');
        htmlParts.push(`<table><tbody>${tableRows}</tbody></table>`);
      }
      continue;
    }

    closeList();
    htmlParts.push(`<p>${formatInlineMarkdownToHtml(trimmed)}</p>`);
  }

  closeList();
  return htmlParts.join('') || '<p></p>';
}

/* ================= OOXML (.docx) High-Fidelity Importer ================= */

function childEls(parent: Element | null | undefined, localName: string): Element[] {
  if (!parent) return [];
  const res: Element[] = [];
  for (let i = 0; i < parent.children.length; i++) {
    const c = parent.children[i];
    if (c.localName === localName) res.push(c);
  }
  return res;
}

function firstChildEl(parent: Element | null | undefined, localName: string): Element | null {
  if (!parent) return null;
  for (let i = 0; i < parent.children.length; i++) {
    const c = parent.children[i];
    if (c.localName === localName) return c;
  }
  return null;
}

function findDescendantEl(parent: Element | null | undefined, localName: string): Element | null {
  if (!parent) return null;
  for (let i = 0; i < parent.children.length; i++) {
    const c = parent.children[i];
    if (c.localName === localName) return c;
    const nested = findDescendantEl(c, localName);
    if (nested) return nested;
  }
  return null;
}

function getAttr(el: Element | null | undefined, localName: string): string | null {
  if (!el) return null;
  for (let i = 0; i < el.attributes.length; i++) {
    const a = el.attributes[i];
    if (a.localName === localName) return a.value;
  }
  return null;
}

const WORD_HIGHLIGHT_MAP: Record<string, string> = {
  yellow: '#FEF08A',
  green: '#BBF7D0',
  cyan: '#BAE6FD',
  magenta: '#F5D0FE',
  blue: '#BFDBFE',
  red: '#FECACA',
  darkblue: '#93C5FD',
  darkcyan: '#A5F3FC',
  darkgreen: '#A7F3D0',
  darkmagenta: '#E9D5FF',
  darkred: '#FCA5A5',
  darkyellow: '#FDE68A',
  darkgray: '#CBD5E1',
  lightgray: '#E2E8F0',
  black: '#CBD5E1',
};

function normalizeDocxHex(raw: string | null): string | undefined {
  if (!raw) return undefined;
  const cleaned = raw.trim().replace(/^#/, '');
  if (!cleaned || cleaned.toLowerCase() === 'auto' || cleaned.toLowerCase() === 'none') return undefined;
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) return `#${cleaned.toUpperCase()}`;
  return undefined;
}

interface RunStyle {
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strike?: boolean;
  subscript?: boolean;
  superscript?: boolean;
  color?: string;
  fontFamily?: string;
  fontSize?: string;
  highlight?: string;
}

interface ParaStyle {
  textAlign?: 'left' | 'center' | 'right' | 'justify';
  indent?: number;
  lineHeight?: string;
  spaceBefore?: string;
  spaceAfter?: string;
  headingLevel?: number;
  isQuote?: boolean;
  shadingBg?: string;
  leftBorderColor?: string;
  hasBottomBorder?: boolean;
}

interface DocxStyleDef {
  id: string;
  name: string;
  basedOn?: string;
  run: RunStyle;
  para: ParaStyle;
}

function parseRunPr(
  rPr: Element | null,
  themeFonts?: { major: string; minor: string },
  themeColors?: Record<string, string>
): RunStyle {
  if (!rPr) return {};
  const out: RunStyle = {};

  const b = firstChildEl(rPr, 'b');
  if (b) {
    const val = getAttr(b, 'val');
    out.bold = val !== '0' && val !== 'false';
  }
  const i = firstChildEl(rPr, 'i');
  if (i) {
    const val = getAttr(i, 'val');
    out.italic = val !== '0' && val !== 'false';
  }
  const u = firstChildEl(rPr, 'u');
  if (u) {
    const val = getAttr(u, 'val');
    out.underline = Boolean(val !== 'none' && val !== '0');
  }
  const strike = firstChildEl(rPr, 'strike') || firstChildEl(rPr, 'dstrike');
  if (strike) {
    const val = getAttr(strike, 'val');
    out.strike = val !== '0' && val !== 'false';
  }
  const vert = firstChildEl(rPr, 'vertAlign');
  if (vert) {
    const val = getAttr(vert, 'val');
    if (val === 'superscript') out.superscript = true;
    if (val === 'subscript') out.subscript = true;
  }
  const color = firstChildEl(rPr, 'color');
  if (color) {
    const hex = normalizeDocxHex(getAttr(color, 'val'));
    const themeColorKey = (getAttr(color, 'themeColor') || '').toLowerCase();
    if (hex) out.color = hex;
    else if (themeColorKey && themeColors?.[themeColorKey]) {
      out.color = themeColors[themeColorKey];
    }
  }
  const fonts = firstChildEl(rPr, 'rFonts');
  if (fonts) {
    const themeRef = getAttr(fonts, 'asciiTheme') || getAttr(fonts, 'hAnsiTheme') || '';
    const explicit = getAttr(fonts, 'ascii') || getAttr(fonts, 'hAnsi') || getAttr(fonts, 'cs');
    if (explicit) {
      out.fontFamily = explicit;
    } else if (themeRef && themeFonts) {
      out.fontFamily = themeRef.toLowerCase().includes('major')
        ? themeFonts.major
        : themeFonts.minor;
    }
  }
  const sz = firstChildEl(rPr, 'sz') || firstChildEl(rPr, 'szCs');
  if (sz) {
    const halfPts = parseFloat(getAttr(sz, 'val') || '');
    if (!Number.isNaN(halfPts) && halfPts > 0) {
      out.fontSize = `${halfPts / 2}pt`;
    }
  }
  const hl = firstChildEl(rPr, 'highlight');
  if (hl) {
    const val = (getAttr(hl, 'val') || '').toLowerCase();
    if (WORD_HIGHLIGHT_MAP[val]) out.highlight = WORD_HIGHLIGHT_MAP[val];
  }
  const shd = firstChildEl(rPr, 'shd');
  if (shd && !out.highlight) {
    const fill = normalizeDocxHex(getAttr(shd, 'fill'));
    if (fill && fill !== '#FFFFFF') out.highlight = fill;
  }

  return out;
}

function parseParaPr(pPr: Element | null): ParaStyle {
  if (!pPr) return {};
  const out: ParaStyle = {};

  const jc = firstChildEl(pPr, 'jc');
  if (jc) {
    const v = getAttr(jc, 'val');
    if (v === 'center') out.textAlign = 'center';
    else if (v === 'right' || v === 'end') out.textAlign = 'right';
    else if (v === 'both' || v === 'distribute') out.textAlign = 'justify';
    else if (v === 'left' || v === 'start') out.textAlign = 'left';
  }

  const ind = firstChildEl(pPr, 'ind');
  if (ind) {
    const leftTwips = parseFloat(getAttr(ind, 'left') || getAttr(ind, 'start') || '0');
    if (!Number.isNaN(leftTwips) && leftTwips > 180) {
      out.indent = Math.min(8, Math.round(leftTwips / 540));
    }
  }

  const spacing = firstChildEl(pPr, 'spacing');
  if (spacing) {
    const line = parseFloat(getAttr(spacing, 'line') || '');
    const lineRule = getAttr(spacing, 'lineRule') || 'auto';
    if (!Number.isNaN(line) && line > 0) {
      if (lineRule === 'auto') {
        const ratio = Math.min(2.5, Math.max(1.0, Math.round((line / 240) * 100) / 100));
        out.lineHeight = String(ratio);
      } else if (line >= 180) {
        out.lineHeight = `${Math.round((line / 20) * 10) / 10}pt`;
      }
    }
    const before = parseFloat(getAttr(spacing, 'before') || '');
    if (!Number.isNaN(before) && before > 0) {
      out.spaceBefore = `${Math.round(before / 20)}pt`;
    }
    const after = parseFloat(getAttr(spacing, 'after') || '');
    if (!Number.isNaN(after) && after >= 0) {
      out.spaceAfter = `${Math.round(after / 20)}pt`;
    }
  }

  const outlineLvl = firstChildEl(pPr, 'outlineLvl');
  if (outlineLvl) {
    const lvl = parseInt(getAttr(outlineLvl, 'val') || '', 10);
    if (!Number.isNaN(lvl) && lvl >= 0 && lvl <= 5) {
      out.headingLevel = lvl + 1;
    }
  }

  const shd = firstChildEl(pPr, 'shd');
  if (shd) {
    const fill = normalizeDocxHex(getAttr(shd, 'fill'));
    if (fill && fill !== '#FFFFFF') out.shadingBg = fill;
  }

  const pBdr = firstChildEl(pPr, 'pBdr');
  if (pBdr) {
    const leftB = firstChildEl(pBdr, 'left');
    if (leftB && getAttr(leftB, 'val') !== 'none') {
      out.leftBorderColor = normalizeDocxHex(getAttr(leftB, 'color')) || '#2563EB';
    }
    const bottomB = firstChildEl(pBdr, 'bottom');
    if (bottomB && getAttr(bottomB, 'val') !== 'none') {
      out.hasBottomBorder = true;
    }
  }

  return out;
}

function buildMarksFromRunStyle(style: RunStyle, href?: string): any[] {
  const marks: any[] = [];
  if (style.bold) marks.push({ type: 'bold' });
  if (style.italic) marks.push({ type: 'italic' });
  if (style.underline) marks.push({ type: 'underline' });
  if (style.strike) marks.push({ type: 'strike' });
  if (style.superscript) marks.push({ type: 'superscript' });
  if (style.subscript) marks.push({ type: 'subscript' });
  if (style.highlight) marks.push({ type: 'highlight', attrs: { color: style.highlight } });

  const tsAttrs: Record<string, string> = {};
  if (style.color) tsAttrs.color = style.color;
  if (style.fontFamily) tsAttrs.fontFamily = style.fontFamily;
  if (style.fontSize) tsAttrs.fontSize = style.fontSize;
  if (Object.keys(tsAttrs).length > 0) {
    marks.push({ type: 'textStyle', attrs: tsAttrs });
  }

  if (href) {
    marks.push({ type: 'link', attrs: { href } });
  }
  return marks;
}

function getMimeFromFilename(name: string): string {
  const lower = name.toLowerCase();
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.gif')) return 'image/gif';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.svg')) return 'image/svg+xml';
  if (lower.endsWith('.bmp')) return 'image/bmp';
  return 'image/png';
}

async function parseDocxWithOoxml(
  buffer: ArrayBuffer,
  title: string
): Promise<ImportedResult> {
  const zip = await JSZip.loadAsync(buffer);
  const docXmlStr = await zip.file('word/document.xml')?.async('string');
  if (!docXmlStr) throw new Error('Invalid DOCX: missing word/document.xml');

  const parser = new DOMParser();
  const docXml = parser.parseFromString(docXmlStr, 'application/xml');

  // 1. Parse relationships (hyperlinks + images)
  const relMap = new Map<string, { target: string; type: string; external: boolean }>();
  const relsXmlStr = await zip.file('word/_rels/document.xml.rels')?.async('string');
  if (relsXmlStr) {
    const relsDoc = parser.parseFromString(relsXmlStr, 'application/xml');
    for (const rel of childEls(relsDoc.documentElement, 'Relationship')) {
      const id = getAttr(rel, 'Id');
      const target = getAttr(rel, 'Target');
      const type = getAttr(rel, 'Type') || '';
      const external = getAttr(rel, 'TargetMode') === 'External';
      if (id && target) relMap.set(id, { target, type, external });
    }
  }

  // 2. Load embedded images as data URIs
  const mediaDataUrls = new Map<string, string>();
  for (const [id, info] of relMap.entries()) {
    if (!info.external && info.type.includes('/image')) {
      const normalizedPath = info.target.startsWith('/')
        ? info.target.slice(1)
        : info.target.startsWith('word/')
        ? info.target
        : `word/${info.target.replace(/^\.\//, '')}`;
      const mediaFile = zip.file(normalizedPath);
      if (mediaFile) {
        const b64 = await mediaFile.async('base64');
        mediaDataUrls.set(id, `data:${getMimeFromFilename(normalizedPath)};base64,${b64}`);
      }
    }
  }

  // 2b. Parse theme1.xml fonts & colors
  const themeFonts = { major: 'Calibri', minor: 'Calibri' };
  const themeColors: Record<string, string> = {};
  const themeXmlStr = await zip.file('word/theme/theme1.xml')?.async('string');
  if (themeXmlStr) {
    const themeDoc = parser.parseFromString(themeXmlStr, 'application/xml');
    const majorFontEl = findDescendantEl(themeDoc.documentElement, 'majorFont');
    const minorFontEl = findDescendantEl(themeDoc.documentElement, 'minorFont');
    const majorLatin = getAttr(firstChildEl(majorFontEl, 'latin'), 'typeface');
    const minorLatin = getAttr(firstChildEl(minorFontEl, 'latin'), 'typeface');
    if (majorLatin) themeFonts.major = majorLatin;
    if (minorLatin) themeFonts.minor = minorLatin;

    const clrScheme = findDescendantEl(themeDoc.documentElement, 'clrScheme');
    if (clrScheme) {
      for (let i = 0; i < clrScheme.children.length; i++) {
        const slot = clrScheme.children[i];
        const srgb = firstChildEl(slot, 'srgbClr');
        const sys = firstChildEl(slot, 'sysClr');
        const val = normalizeDocxHex(getAttr(srgb, 'val') || getAttr(sys, 'lastClr'));
        if (val) themeColors[slot.localName.toLowerCase()] = val;
      }
    }
  }

  // 3. Parse styles.xml (defaults + style inheritance)
  const styleDefs = new Map<string, DocxStyleDef>();
  let defaultRun: RunStyle = {};
  let defaultPara: ParaStyle = {};
  const stylesXmlStr = await zip.file('word/styles.xml')?.async('string');
  if (stylesXmlStr) {
    const stylesDoc = parser.parseFromString(stylesXmlStr, 'application/xml');
    const docDefaults = firstChildEl(stylesDoc.documentElement, 'docDefaults');
    if (docDefaults) {
      const rDef = firstChildEl(firstChildEl(docDefaults, 'rPrDefault'), 'rPr');
      const pDef = firstChildEl(firstChildEl(docDefaults, 'pPrDefault'), 'pPr');
      defaultRun = parseRunPr(rDef, themeFonts, themeColors);
      defaultPara = parseParaPr(pDef);
    }
    for (const st of childEls(stylesDoc.documentElement, 'style')) {
      const id = getAttr(st, 'styleId');
      if (!id) continue;
      const nameEl = firstChildEl(st, 'name');
      const basedOnEl = firstChildEl(st, 'basedOn');
      styleDefs.set(id, {
        id,
        name: getAttr(nameEl, 'val') || id,
        basedOn: getAttr(basedOnEl, 'val') || undefined,
        run: parseRunPr(firstChildEl(st, 'rPr'), themeFonts, themeColors),
        para: parseParaPr(firstChildEl(st, 'pPr')),
      });
    }
  }

  const resolveStyle = (styleId?: string | null): { run: RunStyle; para: ParaStyle; explicitRun: RunStyle; name: string } => {
    const visited = new Set<string>();
    const chain: DocxStyleDef[] = [];
    let cur = styleId || undefined;
    while (cur && styleDefs.has(cur) && !visited.has(cur)) {
      visited.add(cur);
      const def = styleDefs.get(cur)!;
      chain.unshift(def);
      cur = def.basedOn;
    }
    const mergedRun: RunStyle = { ...defaultRun };
    const explicitRun: RunStyle = {};
    const mergedPara: ParaStyle = { ...defaultPara };
    let name = '';
    for (const def of chain) {
      Object.assign(mergedRun, def.run);
      Object.assign(mergedPara, def.para);
      if (def.id.toLowerCase() !== 'normal') {
        Object.assign(explicitRun, def.run);
      }
      name = def.name || def.id;
    }
    // Let headings keep Normal's fontFamily & color if not overridden, without shrinking heading fontSize to Normal's 11pt
    if (!explicitRun.fontFamily && mergedRun.fontFamily) explicitRun.fontFamily = mergedRun.fontFamily;
    if (!explicitRun.color && mergedRun.color) explicitRun.color = mergedRun.color;
    return { run: mergedRun, para: mergedPara, explicitRun, name };
  };

  // 4. Parse numbering.xml (bullet vs ordered)
  const abstractFormats = new Map<string, Map<number, 'bullet' | 'ordered'>>();
  const numToAbstract = new Map<string, string>();
  const numXmlStr = await zip.file('word/numbering.xml')?.async('string');
  if (numXmlStr) {
    const numDoc = parser.parseFromString(numXmlStr, 'application/xml');
    for (const abs of childEls(numDoc.documentElement, 'abstractNum')) {
      const absId = getAttr(abs, 'abstractNumId');
      if (!absId) continue;
      const lvls = new Map<number, 'bullet' | 'ordered'>();
      for (const lvl of childEls(abs, 'lvl')) {
        const ilvl = parseInt(getAttr(lvl, 'ilvl') || '0', 10);
        const fmt = getAttr(firstChildEl(lvl, 'numFmt'), 'val') || 'bullet';
        lvls.set(ilvl, fmt === 'bullet' ? 'bullet' : 'ordered');
      }
      abstractFormats.set(absId, lvls);
    }
    for (const num of childEls(numDoc.documentElement, 'num')) {
      const numId = getAttr(num, 'numId');
      const absRef = getAttr(firstChildEl(num, 'abstractNumId'), 'val');
      if (numId && absRef) numToAbstract.set(numId, absRef);
    }
  }

  const getListKind = (numId: string, ilvl: number): 'bullet' | 'ordered' => {
    const absId = numToAbstract.get(numId);
    if (!absId) return 'bullet';
    return abstractFormats.get(absId)?.get(ilvl) || 'bullet';
  };

  // 5. Parse Page Setup (w:sectPr)
  const body = firstChildEl(docXml.documentElement, 'body');
  const pageSetup: PageSetup = structuredClone(DEFAULT_PAGE_SETUP);
  const sectPr = firstChildEl(body, 'sectPr') || findDescendantEl(body, 'sectPr');
  let actualPageWidthIn = 8.27;
  let printableWidthIn = 6.27;

  if (sectPr) {
    const pgSz = firstChildEl(sectPr, 'pgSz');
    if (pgSz) {
      const wTwips = parseFloat(getAttr(pgSz, 'w') || '11906');
      const hTwips = parseFloat(getAttr(pgSz, 'h') || '16838');
      const orient = getAttr(pgSz, 'orient');
      const wIn = wTwips / 1440;
      const hIn = hTwips / 1440;
      const isLandscape = orient === 'landscape' || wIn > hIn;
      pageSetup.orientation = isLandscape ? 'landscape' : 'portrait';
      const minDim = Math.min(wIn, hIn);
      const maxDim = Math.max(wIn, hIn);
      let bestPaper: PaperSize = 'a4';
      let bestDiff = Infinity;
      for (const [key, dim] of Object.entries(PAPER_DIMENSIONS)) {
        const diff = Math.abs(dim.widthIn - minDim) + Math.abs(dim.heightIn - maxDim);
        if (diff < bestDiff) {
          bestDiff = diff;
          bestPaper = key as PaperSize;
        }
      }
      pageSetup.paperSize = bestPaper;
      actualPageWidthIn = isLandscape ? Math.max(wIn, hIn) : Math.min(wIn, hIn);
      printableWidthIn = Math.max(3, actualPageWidthIn - 2);
    }

    const pgMar = firstChildEl(sectPr, 'pgMar');
    if (pgMar) {
      const toIn = (attr: string, fallback: number) => {
        const val = parseFloat(getAttr(pgMar, attr) || '');
        return !Number.isNaN(val) && val > 0 ? Math.round((val / 1440) * 100) / 100 : fallback;
      };
      pageSetup.margins = {
        top: toIn('top', 1),
        right: toIn('right', 1),
        bottom: toIn('bottom', 1),
        left: toIn('left', 1),
      };
      pageSetup.marginPreset = 'custom';
      printableWidthIn = Math.max(
        3,
        actualPageWidthIn - pageSetup.margins.left - pageSetup.margins.right
      );
    }
  }

  // 6. Parse Headers & Footers
  const headerFooter: HeaderFooterConfig = structuredClone(DEFAULT_HEADER_FOOTER);
  const extractHfText = async (filePattern: RegExp): Promise<{ text: string; hasPageNum: boolean }> => {
    const matching = Object.keys(zip.files).filter((n) => filePattern.test(n)).sort();
    for (const fname of matching) {
      const xmlStr = await zip.file(fname)?.async('string');
      if (!xmlStr) continue;
      const hfXml = parser.parseFromString(xmlStr, 'application/xml');
      const texts = Array.from(hfXml.getElementsByTagName('*'))
        .filter((el) => el.localName === 't')
        .map((el) => el.textContent || '')
        .join('')
        .trim();
      const instrText = Array.from(hfXml.getElementsByTagName('*'))
        .filter((el) => el.localName === 'instrText')
        .map((el) => el.textContent || '')
        .join(' ');
      const hasPageNum = /\bPAGE\b/i.test(instrText);
      const cleanText = texts.replace(/Page\s*\d*\s*(of\s*\d*)?/gi, '').trim();
      if (cleanText || hasPageNum) {
        return { text: cleanText, hasPageNum };
      }
    }
    return { text: '', hasPageNum: false };
  };

  const hdr = await extractHfText(/^word\/header\d+\.xml$/i);
  if (hdr.text || hdr.hasPageNum) {
    headerFooter.showHeader = true;
    headerFooter.headerText = hdr.text;
    if (hdr.hasPageNum) {
      headerFooter.showPageNumbers = true;
      headerFooter.pageNumberPosition = 'header';
    }
  }
  const ftr = await extractHfText(/^word\/footer\d+\.xml$/i);
  if (ftr.text || ftr.hasPageNum) {
    headerFooter.showFooter = true;
    headerFooter.footerText = ftr.text;
    if (ftr.hasPageNum) {
      headerFooter.showPageNumbers = true;
      headerFooter.pageNumberPosition = 'footer';
    }
  } else if (!hdr.hasPageNum) {
    headerFooter.showFooter = false;
    headerFooter.showPageNumbers = false;
  }

  // 7. Convert Paragraph & Run Elements to TipTap AST
  const convertRunChildren = (
    runEl: Element,
    inheritedRun: RunStyle,
    href: string | undefined,
    inlineNodes: JSONContent[],
    extractedBlockNodes: JSONContent[],
    alignHint?: string
  ) => {
    const runStyle: RunStyle = {
      ...inheritedRun,
      ...parseRunPr(firstChildEl(runEl, 'rPr'), themeFonts, themeColors),
    };
    const marks = buildMarksFromRunStyle(runStyle, href);

    for (let i = 0; i < runEl.children.length; i++) {
      const ch = runEl.children[i];
      if (ch.localName === 't') {
        const text = ch.textContent || '';
        if (text) {
          inlineNodes.push({
            type: 'text',
            text,
            ...(marks.length > 0 ? { marks } : {}),
          });
        }
      } else if (ch.localName === 'tab') {
        inlineNodes.push({ type: 'text', text: '    ' });
      } else if (ch.localName === 'br' || ch.localName === 'cr') {
        const brType = getAttr(ch, 'type');
        if (brType === 'page') {
          extractedBlockNodes.push({ type: 'pageBreak' });
        } else {
          inlineNodes.push({ type: 'hardBreak' });
        }
      } else if (ch.localName === 'drawing' || ch.localName === 'pict') {
        const blip = findDescendantEl(ch, 'blip');
        const imageData = findDescendantEl(ch, 'imagedata');
        const rId = getAttr(blip, 'embed') || getAttr(imageData, 'id');
        const src = rId ? mediaDataUrls.get(rId) : undefined;
        if (src) {
          const extent = findDescendantEl(ch, 'extent') || findDescendantEl(ch, 'ext');
          const cxEmu = parseFloat(getAttr(extent, 'cx') || '0');
          let widthPct = '75%';
          if (!Number.isNaN(cxEmu) && cxEmu > 0) {
            const imgWidthIn = cxEmu / 914400;
            const pct = Math.min(100, Math.max(10, Math.round((imgWidthIn / printableWidthIn) * 100)));
            widthPct = `${pct}%`;
          } else {
            const shapeEl = findDescendantEl(ch, 'shape') || ch;
            const shapeStyle = shapeEl.getAttribute('style') || '';
            const wPtMatch = shapeStyle.match(/width\s*:\s*([\d.]+)pt/i);
            if (wPtMatch) {
              const imgWIn = parseFloat(wPtMatch[1]) / 72;
              const pct = Math.min(100, Math.max(10, Math.round((imgWIn / printableWidthIn) * 100)));
              widthPct = `${pct}%`;
            }
          }
          const posHAlign = findDescendantEl(ch, 'positionH');
          const posAlignVal = firstChildEl(posHAlign, 'align')?.textContent?.trim();
          const finalAlign =
            posAlignVal === 'left' || posAlignVal === 'center' || posAlignVal === 'right'
              ? posAlignVal
              : alignHint || 'center';
          extractedBlockNodes.push({
            type: 'image',
            attrs: {
              src,
              alt: 'Embedded image',
              widthPct,
              align: finalAlign,
            },
          });
        }
      }
    }
  };

  const convertParagraph = (
    pEl: Element
  ): {
    nodes: JSONContent[];
    listInfo?: { kind: 'bullet' | 'ordered'; level: number };
  } => {
    const pPr = firstChildEl(pEl, 'pPr');
    const pStyleId = getAttr(firstChildEl(pPr, 'pStyle'), 'val');
    const resolved = resolveStyle(pStyleId);
    const localPara = parseParaPr(pPr);
    const para: ParaStyle = { ...resolved.para, ...localPara };

    // Check heading level from style name or outlineLvl
    let headingLevel = para.headingLevel;
    const lowerName = `${pStyleId || ''} ${resolved.name}`.toLowerCase();
    const isTitleStyle = lowerName.trim() === 'title';
    const isSubtitleStyle = lowerName.trim() === 'subtitle';
    if (!headingLevel) {
      const hMatch = lowerName.match(/heading\s*([1-6])/);
      if (hMatch) headingLevel = parseInt(hMatch[1], 10);
      else if (isTitleStyle) headingLevel = 1;
      else if (isSubtitleStyle) headingLevel = 2;
    }

    // Inherit font/color from Normal cleanly, and apply Word's natural heading default size if omitted
    const baseRunForPara: RunStyle = headingLevel
      ? { ...resolved.explicitRun }
      : { ...resolved.run };
    if (headingLevel && !baseRunForPara.fontSize) {
      if (isTitleStyle) baseRunForPara.fontSize = '26pt';
      else if (isSubtitleStyle) baseRunForPara.fontSize = '14pt';
    }
    const pStyleRun: RunStyle = {
      ...baseRunForPara,
      ...parseRunPr(firstChildEl(pPr, 'rPr'), themeFonts, themeColors),
    };

    const numPr = firstChildEl(pPr, 'numPr');
    let listInfo: { kind: 'bullet' | 'ordered'; level: number } | undefined;
    if (numPr) {
      const numId = getAttr(firstChildEl(numPr, 'numId'), 'val');
      const ilvl = parseInt(getAttr(firstChildEl(numPr, 'ilvl'), 'val') || '0', 10);
      if (numId && numId !== '0') {
        listInfo = { kind: getListKind(numId, ilvl), level: Math.max(0, ilvl) };
      }
    }

    const inlineNodes: JSONContent[] = [];
    const trailingBlocks: JSONContent[] = [];

    const walkParaChild = (el: Element, activeHref?: string) => {
      if (el.localName === 'r') {
        convertRunChildren(el, pStyleRun, activeHref, inlineNodes, trailingBlocks, para.textAlign);
      } else if (el.localName === 'hyperlink') {
        const rId = getAttr(el, 'id');
        const relHref = rId ? relMap.get(rId)?.target : undefined;
        for (let i = 0; i < el.children.length; i++) {
          walkParaChild(el.children[i], relHref || activeHref);
        }
      } else if (el.localName === 'ins' || el.localName === 'sdt' || el.localName === 'sdtContent' || el.localName === 'smartTag') {
        for (let i = 0; i < el.children.length; i++) {
          walkParaChild(el.children[i], activeHref);
        }
      }
    };

    for (let i = 0; i < pEl.children.length; i++) {
      walkParaChild(pEl.children[i]);
    }

    // Empty paragraph with bottom border => horizontal rule
    if (inlineNodes.length === 0 && para.hasBottomBorder && trailingBlocks.length === 0) {
      return { nodes: [{ type: 'horizontalRule' }] };
    }

    // If paragraph only held a pageBreak or image and no text, return those blocks directly
    if (inlineNodes.length === 0 && trailingBlocks.length > 0) {
      return { nodes: trailingBlocks };
    }

    const blockAttrs: Record<string, any> = {};
    if (para.textAlign) blockAttrs.textAlign = para.textAlign;
    if (!listInfo && para.indent && para.indent > 0) blockAttrs.indent = para.indent;
    if (para.lineHeight) blockAttrs.lineHeight = para.lineHeight;
    if (para.spaceBefore) blockAttrs.spaceBefore = para.spaceBefore;
    if (para.spaceAfter) blockAttrs.spaceAfter = para.spaceAfter;

    let mainBlock: JSONContent;
    if (headingLevel && !listInfo) {
      const headingAttrs: Record<string, any> = {
        level: Math.min(6, Math.max(1, headingLevel)),
        ...blockAttrs,
      };
      if (pStyleRun.bold === false) {
        headingAttrs.fontWeight = '400';
      }
      mainBlock = {
        type: 'heading',
        attrs: headingAttrs,
        ...(inlineNodes.length > 0 ? { content: inlineNodes } : {}),
      };
    } else {
      mainBlock = {
        type: 'paragraph',
        ...(Object.keys(blockAttrs).length > 0 ? { attrs: blockAttrs } : {}),
        ...(inlineNodes.length > 0 ? { content: inlineNodes } : {}),
      };
    }

    // Left-bordered shaded box -> Callout or Blockquote
    if (!listInfo && para.leftBorderColor && para.shadingBg) {
      mainBlock = {
        type: 'callout',
        attrs: { variant: 'info' },
        content: [mainBlock],
      };
    } else if (!listInfo && (para.leftBorderColor || lowerName.includes('quote'))) {
      mainBlock = {
        type: 'blockquote',
        content: [mainBlock],
      };
    }

    return {
      nodes: [mainBlock, ...trailingBlocks],
      listInfo,
    };
  };

  const convertBlocksFromContainer = (container: Element | null): JSONContent[] => {
    if (!container) return [];
    const result: JSONContent[] = [];

    // Stack-based nested list builder supporting multi-level bullet & ordered Word lists
    const listStack: { kind: 'bullet' | 'ordered'; level: number; listNode: JSONContent }[] = [];
    const flushList = () => {
      listStack.length = 0;
    };

    const pushListItem = (kind: 'bullet' | 'ordered', level: number, itemNodes: JSONContent[]) => {
      const cleanNodes = itemNodes.filter((n) => n.type !== 'pageBreak');
      const content = cleanNodes.length > 0 ? cleanNodes : [{ type: 'paragraph' }];

      while (listStack.length > 0 && listStack[listStack.length - 1].level > level) {
        listStack.pop();
      }
      if (
        listStack.length > 0 &&
        listStack[listStack.length - 1].level === level &&
        listStack[listStack.length - 1].kind !== kind
      ) {
        listStack.pop();
      }

      if (listStack.length === 0) {
        const rootList: JSONContent = {
          type: kind === 'ordered' ? 'orderedList' : 'bulletList',
          content: [],
        };
        result.push(rootList);
        listStack.push({ kind, level, listNode: rootList });
      }

      while (listStack[listStack.length - 1].level < level) {
        const parentEntry = listStack[listStack.length - 1];
        const parentItems = parentEntry.listNode.content || [];
        let hostLi = parentItems[parentItems.length - 1];
        if (!hostLi) {
          hostLi = { type: 'listItem', content: [{ type: 'paragraph' }] };
          parentItems.push(hostLi);
        }
        if (!Array.isArray(hostLi.content)) hostLi.content = [{ type: 'paragraph' }];
        const subList: JSONContent = {
          type: kind === 'ordered' ? 'orderedList' : 'bulletList',
          content: [],
        };
        hostLi.content.push(subList);
        listStack.push({ kind, level: parentEntry.level + 1, listNode: subList });
      }

      const targetList = listStack[listStack.length - 1].listNode;
      if (!Array.isArray(targetList.content)) targetList.content = [];
      targetList.content.push({
        type: 'listItem',
        content,
      });
    };

    for (let i = 0; i < container.children.length; i++) {
      const el = container.children[i];

      if (el.localName === 'sdt') {
        flushList();
        const sdtContent = firstChildEl(el, 'sdtContent');
        result.push(...convertBlocksFromContainer(sdtContent));
        continue;
      }

      if (el.localName === 'p') {
        const { nodes, listInfo } = convertParagraph(el);
        if (listInfo) {
          pushListItem(listInfo.kind, listInfo.level, nodes);
        } else {
          flushList();
          result.push(...nodes);
        }
        continue;
      }

      if (el.localName === 'tbl') {
        flushList();
        const tblPr = firstChildEl(el, 'tblPr');
        const tblBorders = firstChildEl(tblPr, 'tblBorders');
        let isBorderlessTable = false;
        if (tblBorders) {
          const sides = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV']
            .map((s) => firstChildEl(tblBorders, s))
            .filter((b): b is Element => Boolean(b));
          if (
            sides.length > 0 &&
            sides.every((b) => {
              const v = getAttr(b, 'val');
              return v === 'none' || v === 'nil';
            })
          ) {
            isBorderlessTable = true;
          }
        }

        const tblGrid = firstChildEl(el, 'tblGrid');
        const rawColWidthsPx = childEls(tblGrid, 'gridCol').map((gc) => {
          const wTwips = parseFloat(getAttr(gc, 'w') || '0');
          return !Number.isNaN(wTwips) && wTwips > 0 ? Math.max(40, Math.round(wTwips / 15)) : 120;
        });
        const maxPrintablePx = Math.max(200, Math.round(printableWidthIn * 96) - 8);
        const totalColW = rawColWidthsPx.reduce((acc, n) => acc + n, 0);
        const colWidthsPx =
          rawColWidthsPx.length <= 1
            ? []
            : totalColW > maxPrintablePx && totalColW > 0
            ? rawColWidthsPx.map((w) => Math.max(36, Math.floor((w / totalColW) * maxPrintablePx)))
            : rawColWidthsPx;

        const rawRows = childEls(el, 'tr');

        // Detect 1x1 callout-style shaded box with colored left border
        if (rawRows.length === 1) {
          const onlyRowCells = childEls(rawRows[0], 'tc');
          if (onlyRowCells.length === 1) {
            const singleTc = onlyRowCells[0];
            const tcPr = firstChildEl(singleTc, 'tcPr');
            const tcBorders = firstChildEl(tcPr, 'tcBorders');
            const leftB = firstChildEl(tcBorders, 'left');
            const topB = firstChildEl(tcBorders, 'top');
            const leftVal = getAttr(leftB, 'val');
            const topVal = getAttr(topB, 'val');
            const bg = normalizeDocxHex(getAttr(firstChildEl(tcPr, 'shd'), 'fill'));
            if (leftB && leftVal !== 'none' && leftVal !== 'nil' && (!topB || topVal === 'none' || topVal === 'nil') && bg) {
              const leftColor = (normalizeDocxHex(getAttr(leftB, 'color')) || '').toUpperCase();
              const variant =
                leftColor === '#059669' || bg === '#ECFDF5'
                  ? 'tip'
                  : leftColor === '#D97706' || bg === '#FFFBEB'
                  ? 'warning'
                  : leftColor === '#64748B' || bg === '#F8FAFC'
                  ? 'note'
                  : 'info';
              const calloutBlocks = convertBlocksFromContainer(singleTc);
              result.push({
                type: 'callout',
                attrs: { variant },
                content: calloutBlocks.length > 0 ? calloutBlocks : [{ type: 'paragraph' }],
              });
              continue;
            }
          }
        }

        // Pre-pass to compute vMerge rowspans cleanly across grid columns
        interface ParsedCell {
          node: JSONContent;
          colIdx: number;
          colspan: number;
          rowspan: number;
          skip: boolean;
        }
        const rowGrid: ParsedCell[][] = [];
        const activeVerticalMerges = new Map<number, ParsedCell>();

        rawRows.forEach((tr, rowIdx) => {
          const trPr = firstChildEl(tr, 'trPr');
          const hasTblHeader = Boolean(firstChildEl(trPr, 'tblHeader'));
          const cells = childEls(tr, 'tc');
          const rowCells: ParsedCell[] = [];
          let colCursor = 0;

          for (const tc of cells) {
            const tcPr = firstChildEl(tc, 'tcPr');
            const gridSpan = Math.max(1, parseInt(getAttr(firstChildEl(tcPr, 'gridSpan'), 'val') || '1', 10));
            const vMergeEl = firstChildEl(tcPr, 'vMerge');
            const vMergeVal = vMergeEl ? getAttr(vMergeEl, 'val') || 'continue' : null;

            const vAlignEl = firstChildEl(tcPr, 'vAlign');
            const vAlignRaw = getAttr(vAlignEl, 'val');
            const verticalAlign =
              vAlignRaw === 'center'
                ? 'middle'
                : vAlignRaw === 'bottom'
                ? 'bottom'
                : vAlignRaw === 'top'
                ? 'top'
                : undefined;

            const shd = firstChildEl(tcPr, 'shd');
            const bg = normalizeDocxHex(getAttr(shd, 'fill'));
            const cellBlocks = convertBlocksFromContainer(tc);
            const content = cellBlocks.length > 0 ? cellBlocks : [{ type: 'paragraph' }];

            const cw =
              colWidthsPx.length >= colCursor + gridSpan
                ? colWidthsPx.slice(colCursor, colCursor + gridSpan)
                : null;

            if (vMergeEl && vMergeVal !== 'restart') {
              const master = activeVerticalMerges.get(colCursor);
              if (master) {
                master.rowspan += 1;
                rowCells.push({
                  node: {},
                  colIdx: colCursor,
                  colspan: gridSpan,
                  rowspan: 1,
                  skip: true,
                });
                colCursor += gridSpan;
                continue;
              }
            }

            const isHeaderCell = hasTblHeader || (rowIdx === 0 && rawRows.length > 1 && Boolean(bg));
            const cellNode: JSONContent = {
              type: isHeaderCell ? 'tableHeader' : 'tableCell',
              attrs: {
                colspan: gridSpan,
                rowspan: 1,
                ...(cw ? { colwidth: cw } : {}),
                ...(bg ? { backgroundColor: bg } : isHeaderCell ? { backgroundColor: 'transparent' } : {}),
                ...(verticalAlign ? { verticalAlign } : {}),
              },
              content,
            };

            const parsedCell: ParsedCell = {
              node: cellNode,
              colIdx: colCursor,
              colspan: gridSpan,
              rowspan: 1,
              skip: false,
            };

            if (vMergeEl && vMergeVal === 'restart') {
              activeVerticalMerges.set(colCursor, parsedCell);
            } else {
              activeVerticalMerges.delete(colCursor);
            }

            rowCells.push(parsedCell);
            colCursor += gridSpan;
          }

          rowGrid.push(rowCells);
        });

        const tableRows: JSONContent[] = rowGrid
          .map((rowCells): JSONContent | null => {
            const kept: JSONContent[] = rowCells
              .filter((c) => !c.skip)
              .map((c) => ({
                ...c.node,
                attrs: {
                  ...c.node.attrs,
                  rowspan: c.rowspan,
                },
              }));
            return kept.length > 0 ? { type: 'tableRow', content: kept } : null;
          })
          .filter((r): r is JSONContent => r !== null);

        if (tableRows.length > 0) {
          result.push({
            type: 'table',
            ...(isBorderlessTable ? { attrs: { borderless: true } } : {}),
            content: tableRows,
          });
        }
      }
    }

    flushList();
    return result;
  };

  const blocks = convertBlocksFromContainer(body);
  return {
    title,
    content: {
      type: 'doc',
      content: blocks.length > 0 ? blocks : [{ type: 'paragraph' }],
    },
    pageSetup,
    headerFooter,
    warnings: [],
  };
}

/* ================= Public Import Entrypoint ================= */

export async function importDocumentFile(file: File): Promise<ImportedResult> {
  const name = file.name.toLowerCase();
  const title = stripExtension(file.name);
  const schemaExtensions = createEditorExtensions(false);

  if (name.endsWith('.docx')) {
    const buffer = await file.arrayBuffer();
    try {
      return await parseDocxWithOoxml(buffer, title);
    } catch {
      const result = await mammoth.convertToHtml({ arrayBuffer: buffer });
      const content = generateJSON(result.value || '<p></p>', schemaExtensions);
      return {
        title,
        content,
        warnings: result.messages.map((m) => m.message),
      };
    }
  }

  const text = await file.text();

  if (name.endsWith('.json')) {
    const parsed = JSON.parse(text);
    if (parsed && parsed.content && parsed.content.type === 'doc') {
      const base = createDocumentFromTemplate(BLANK_DOCUMENT_TEMPLATE);
      const record: DocumentRecord = {
        ...base,
        ...parsed,
        id: generateId('doc'),
        title: parsed.title || title,
        trashed: false,
        updatedAt: new Date().toISOString(),
      };
      return { title: record.title, content: record.content, record, warnings: [] };
    }
    if (parsed && parsed.type === 'doc') {
      return { title, content: parsed, warnings: [] };
    }
    throw new Error('JSON file does not contain a valid document structure.');
  }

  if (name.endsWith('.md') || name.endsWith('.markdown')) {
    const html = markdownToHtml(text);
    const content = generateJSON(html, schemaExtensions);
    return { title, content, warnings: [] };
  }

  if (name.endsWith('.html') || name.endsWith('.htm')) {
    const parser = new DOMParser();
    const parsedDoc = parser.parseFromString(text, 'text/html');
    // Inline simple class/tag CSS rules from <style> blocks so imported HTML preserves styling
    parsedDoc.querySelectorAll('style').forEach((styleEl) => {
      const css = styleEl.textContent || '';
      const ruleRe = /([^{}]+)\{([^}]+)\}/g;
      let m: RegExpExecArray | null;
      while ((m = ruleRe.exec(css)) !== null) {
        const selectors = m[1].split(',').map((s) => s.trim()).filter(Boolean);
        const decls = m[2].trim();
        for (const sel of selectors) {
          if (sel.includes('@') || sel.includes(':')) continue;
          try {
            parsedDoc.body.querySelectorAll(sel).forEach((el) => {
              const existing = el.getAttribute('style') || '';
              el.setAttribute('style', existing ? `${decls}; ${existing}` : decls);
            });
          } catch {
            // ignore unsupported selectors
          }
        }
      }
      styleEl.remove();
    });
    parsedDoc.querySelectorAll('script, iframe, object, link, meta').forEach((el) => el.remove());
    const extractedTitle = parsedDoc.title?.trim() || title;
    const content = generateJSON(parsedDoc.body.innerHTML || '<p></p>', schemaExtensions);
    return { title: extractedTitle, content, warnings: [] };
  }

  // Plain text (.txt)
  const paragraphs = text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => (line.trim() ? `<p>${escapeHtml(line)}</p>` : '<p></p>'))
    .join('');

  const content = generateJSON(paragraphs || '<p></p>', schemaExtensions);
  return { title, content, warnings: [] };
}
