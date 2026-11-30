import type { JSONContent } from '@tiptap/core';
import type { Editor } from '@tiptap/react';
import { resolveBandSlots, resolveOrientedDimensions, resolvePageNumberLabel } from '../constants/editor';
import type { DocumentRecord } from '../types/document';
import { spreadsheetToJsonTable } from './spreadsheetEngine';
import { extractPlainTextFromJson } from './storage';

export function sanitizeFilename(name: string): string {
  const cleaned = (name || 'Untitled Document')
    .trim()
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '')
    .replace(/\s+/g, ' ');
  return cleaned || 'Untitled Document';
}

export function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function serializeInlineMarkdown(nodes: JSONContent[] | undefined): string {
  if (!nodes) return '';
  return nodes
    .map((node) => {
      if (node.type === 'hardBreak') return '  \n';
      if (node.type === 'image') {
        const alt = String(node.attrs?.alt || 'image');
        const src = String(node.attrs?.src || '');
        return `![${alt}](${src})`;
      }
      if (node.type !== 'text') return serializeInlineMarkdown(node.content);

      let text = node.text || '';
      const marks = node.marks || [];
      const hasCode = marks.some((m) => m.type === 'code');
      if (hasCode) {
        text = `\`${text}\``;
      } else {
        if (marks.some((m) => m.type === 'bold')) text = `**${text}**`;
        if (marks.some((m) => m.type === 'italic')) text = `*${text}*`;
        if (marks.some((m) => m.type === 'strike')) text = `~~${text}~~`;
        if (marks.some((m) => m.type === 'underline')) text = `<u>${text}</u>`;
      }

      const linkMark = marks.find((m) => m.type === 'link');
      if (linkMark && linkMark.attrs?.href) {
        text = `[${text}](${String(linkMark.attrs.href)})`;
      }
      return text;
    })
    .join('');
}

function serializeNodeMarkdown(node: JSONContent, listDepth = 0): string {
  const indent = '  '.repeat(listDepth);
  switch (node.type) {
    case 'doc':
      return (node.content || []).map((n) => serializeNodeMarkdown(n, 0)).join('\n\n').trim() + '\n';
    case 'heading': {
      const level = Math.min(6, Math.max(1, Number(node.attrs?.level || 1)));
      return `${'#'.repeat(level)} ${serializeInlineMarkdown(node.content)}`;
    }
    case 'paragraph':
      return serializeInlineMarkdown(node.content);
    case 'blockquote': {
      const inner = (node.content || []).map((n) => serializeNodeMarkdown(n, listDepth)).join('\n');
      return inner
        .split('\n')
        .map((line) => `> ${line}`)
        .join('\n');
    }
    case 'callout': {
      const variant = String(node.attrs?.variant || 'note').toUpperCase();
      const inner = (node.content || []).map((n) => serializeNodeMarkdown(n, listDepth)).join('\n');
      return `> **[${variant}]**\n` + inner.split('\n').map((l) => `> ${l}`).join('\n');
    }
    case 'codeBlock': {
      const lang = String(node.attrs?.language || '');
      const code = (node.content || []).map((n) => n.text || '').join('');
      return `\`\`\`${lang}\n${code}\n\`\`\``;
    }
    case 'horizontalRule':
      return '---';
    case 'pageBreak':
      return '\n<!-- pagebreak -->\n---';
    case 'bulletList':
      return (node.content || [])
        .map((item) => {
          const children = item.content || [];
          const first = children[0] ? serializeNodeMarkdown(children[0], listDepth + 1) : '';
          const rest = children.slice(1).map((c) => serializeNodeMarkdown(c, listDepth + 1)).join('\n');
          return `${indent}- ${first}${rest ? `\n${rest}` : ''}`;
        })
        .join('\n');
    case 'orderedList': {
      const start = Number(node.attrs?.start || 1);
      return (node.content || [])
        .map((item, idx) => {
          const children = item.content || [];
          const first = children[0] ? serializeNodeMarkdown(children[0], listDepth + 1) : '';
          const rest = children.slice(1).map((c) => serializeNodeMarkdown(c, listDepth + 1)).join('\n');
          return `${indent}${start + idx}. ${first}${rest ? `\n${rest}` : ''}`;
        })
        .join('\n');
    }
    case 'taskList':
      return (node.content || [])
        .map((item) => {
          const checked = Boolean(item.attrs?.checked);
          const children = item.content || [];
          const first = children[0] ? serializeNodeMarkdown(children[0], listDepth + 1) : '';
          return `${indent}- [${checked ? 'x' : ' '}] ${first}`;
        })
        .join('\n');
    case 'image': {
      const alt = String(node.attrs?.alt || 'Image');
      const src = String(node.attrs?.src || '');
      return `![${alt}](${src})`;
    }
    case 'table': {
      const rows = node.content || [];
      if (rows.length === 0) return '';
      const matrix = rows.map((row) =>
        (row.content || []).map((cell) =>
          (cell.content || [])
            .map((c) => serializeNodeMarkdown(c))
            .join(' ')
            .replace(/\|/g, '\\|')
            .replace(/\n+/g, ' ')
            .trim()
        )
      );
      const colCount = Math.max(...matrix.map((r) => r.length), 1);
      const header = matrix[0] || [];
      const padRow = (r: string[]) => Array.from({ length: colCount }, (_, i) => r[i] || '');
      const headerLine = `| ${padRow(header).join(' | ')} |`;
      const sepLine = `| ${Array.from({ length: colCount }, () => '---').join(' | ')} |`;
      const bodyLines = matrix.slice(1).map((r) => `| ${padRow(r).join(' | ')} |`);
      return [headerLine, sepLine, ...bodyLines].join('\n');
    }
    default:
      return (node.content || []).map((n) => serializeNodeMarkdown(n, listDepth)).join('\n');
  }
}

export function exportAsMarkdown(doc: DocumentRecord): void {
  const sourceDoc =
    doc.docKind === 'spreadsheet' && doc.spreadsheet
      ? spreadsheetToJsonTable(doc.spreadsheet)
      : doc.content;
  const md = serializeNodeMarkdown(sourceDoc);
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  triggerDownload(blob, `${sanitizeFilename(doc.title)}.md`);
}

export function exportAsPlainText(doc: DocumentRecord): void {
  const sourceDoc =
    doc.docKind === 'spreadsheet' && doc.spreadsheet
      ? spreadsheetToJsonTable(doc.spreadsheet)
      : doc.content;
  const text = extractPlainTextFromJson(sourceDoc).trim() + '\n';
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  triggerDownload(blob, `${sanitizeFilename(doc.title)}.txt`);
}

export function exportAsJson(doc: DocumentRecord): void {
  const payload = JSON.stringify(doc, null, 2);
  const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
  triggerDownload(blob, `${sanitizeFilename(doc.title)}.json`);
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function spreadsheetTableToHtml(dataDoc: JSONContent): string {
  const table = (dataDoc.content || []).find((n) => n.type === 'table');
  if (!table) return '';
  const rowsHtml = (table.content || [])
    .map((tr) => {
      const cellsHtml = (tr.content || [])
        .map((cell) => {
          const tag = cell.type === 'tableHeader' ? 'th' : 'td';
          const bg = cell.attrs?.backgroundColor ? `background-color:${escapeHtml(String(cell.attrs.backgroundColor))};` : '';
          const p = cell.content?.[0];
          const align = p?.attrs?.textAlign ? `text-align:${escapeHtml(String(p.attrs.textAlign))};` : '';
          const txt = escapeHtml(extractPlainTextFromJson(cell).trim());
          return `<${tag} style="${bg}${align}">${txt || '&nbsp;'}</${tag}>`;
        })
        .join('');
      return `<tr>${cellsHtml}</tr>`;
    })
    .join('');
  return `<table>${rowsHtml}</table>`;
}

export function exportAsHtml(doc: DocumentRecord, bodyHtml: string): void {
  const paper = resolveOrientedDimensions(doc.pageSetup);
  const maxW = paper.widthIn;
  const { margins } = doc.pageSetup;
  const resolvedBodyHtml =
    doc.docKind === 'spreadsheet' && doc.spreadsheet
      ? spreadsheetTableToHtml(spreadsheetToJsonTable(doc.spreadsheet))
      : bodyHtml;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(doc.title)}</title>
  <style>
    @page {
      size: ${maxW}in ${paper.heightIn}in;
      margin: ${margins.top}in ${margins.right}in ${margins.bottom}in ${margins.left}in;
    }
    body {
      font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #111827;
      background: #F3F4F6;
      margin: 0;
      padding: 32px 16px;
      line-height: 1.6;
    }
    .page-sheet {
      max-width: ${maxW}in;
      margin: 0 auto;
      background: ${doc.pageSetup.pageColor || '#FFFFFF'};
      padding: ${margins.top}in ${margins.right}in ${margins.bottom}in ${margins.left}in;
      box-sizing: border-box;
      box-shadow: 0 2px 12px rgba(0,0,0,0.08);
      border-radius: 2px;
    }
    h1 { font-size: 24pt; font-weight: 700; margin: 0 0 12px; line-height: 1.25; }
    h2 { font-size: 18pt; font-weight: 600; margin: 20px 0 8px; line-height: 1.3; }
    h3 { font-size: 14pt; font-weight: 600; margin: 16px 0 6px; line-height: 1.35; }
    h4 { font-size: 12pt; font-weight: 600; margin: 12px 0 4px; }
    p { margin: 0 0 10px; font-size: 11pt; }
    ul, ol { padding-left: 24px; margin: 0 0 12px; }
    ul[data-type="taskList"] { list-style: none; padding-left: 4px; }
    ul[data-type="taskList"] li { display: flex; align-items: flex-start; gap: 8px; margin-bottom: 4px; }
    blockquote { border-left: 3px solid #D1D5DB; margin: 12px 0; padding: 4px 14px; color: #4B5563; }
    pre { background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 6px; padding: 12px 14px; font-family: monospace; font-size: 9.5pt; overflow-x: auto; }
    code { background: #F1F5F9; padding: 1px 4px; border-radius: 3px; font-family: monospace; font-size: 0.9em; }
    table { border-collapse: collapse; width: 100%; margin: 12px 0; }
    th, td { border: 1px solid #D1D5DB; padding: 7px 9px; vertical-align: top; text-align: left; }
    th { background: #F8FAFC; font-weight: 600; }
    table[data-borderless="true"] th, table[data-borderless="true"] td { border: none; background: transparent; padding: 4px 8px; }
    table[data-borderless="true"] th:first-child, table[data-borderless="true"] td:first-child { padding-left: 0; }
    hr { border: none; border-top: 2px solid #334155; margin: 14px 0; }
    hr[data-variant="kop"] { border: none; border-top: 4px solid #0F172A; border-bottom: 1.5px solid #0F172A; height: 7px; background: transparent; margin: 10px 0 16px; }
    [data-page-break="true"] { page-break-after: always; border-top: 1px dashed #CBD5E1; margin: 24px 0; }
    [data-callout] { border-left: 4px solid #2563EB; background: #EFF6FF; padding: 12px 16px; border-radius: 6px; margin: 12px 0; }
    img { max-width: 100%; height: auto; }
    a { color: #2563EB; text-decoration: underline; }
    .doc-header, .doc-footer { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px; font-size: 9pt; color: #6B7280; padding-bottom: 10px; }
    .doc-header { border-bottom: 1px solid #E5E7EB; margin-bottom: 20px; }
    .doc-footer { border-top: 1px solid #E5E7EB; margin-top: 24px; padding-top: 10px; }
    @media print {
      body { background: #FFFFFF; padding: 0; }
      .page-sheet { box-shadow: none; max-width: none; padding: 0; }
    }
  </style>
</head>
<body>
  <div class="page-sheet">
    ${(() => {
      const hNum = resolvePageNumberLabel(doc.headerFooter, 'header', 1) || undefined;
      const h = resolveBandSlots(doc.headerFooter, 'header', hNum, 1);
      if (!h.left && !h.center && !h.right) return '';
      return `<div class="doc-header"><span>${escapeHtml(h.left)}</span><span style="text-align:center">${escapeHtml(h.center)}</span><span style="text-align:right">${escapeHtml(h.right)}</span></div>`;
    })()}
    ${resolvedBodyHtml}
    ${(() => {
      const fNum = resolvePageNumberLabel(doc.headerFooter, 'footer', 1) || undefined;
      const f = resolveBandSlots(doc.headerFooter, 'footer', fNum, 1);
      if (!f.left && !f.center && !f.right) return '';
      return `<div class="doc-footer"><span>${escapeHtml(f.left)}</span><span style="text-align:center">${escapeHtml(f.center)}</span><span style="text-align:right">${escapeHtml(f.right)}</span></div>`;
    })()}
  </div>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  triggerDownload(blob, `${sanitizeFilename(doc.title)}.html`);
}

export async function copyRichToClipboard(editor: Editor): Promise<boolean> {
  const html = editor.getHTML();
  const text = editor.getText();
  try {
    if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
      const item = new ClipboardItem({
        'text/html': new Blob([html], { type: 'text/html' }),
        'text/plain': new Blob([text], { type: 'text/plain' }),
      });
      await navigator.clipboard.write([item]);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function getMarkdownString(doc: DocumentRecord): string {
  return serializeNodeMarkdown(doc.content);
}

export function exportAsCsv(doc: DocumentRecord): void {
  const sourceDoc =
    doc.docKind === 'spreadsheet' && doc.spreadsheet
      ? spreadsheetToJsonTable(doc.spreadsheet)
      : doc.content;
  const rows: string[] = [];
  const walk = (node: JSONContent) => {
    if (node.type === 'table') {
      for (const tr of node.content || []) {
        const cells = (tr.content || []).map((cell) => {
          const text = extractPlainTextFromJson(cell).replace(/\s+/g, ' ').trim();
          return `"${text.replace(/"/g, '""')}"`;
        });
        rows.push(cells.join(','));
      }
      rows.push('');
      return;
    }
    if (Array.isArray(node.content)) {
      node.content.forEach(walk);
    }
  };
  walk(sourceDoc);
  const csv = rows.length > 0 ? rows.join('\n') : `"${sanitizeFilename(doc.title)}"\n`;
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
  triggerDownload(blob, `${sanitizeFilename(doc.title)}.csv`);
}
