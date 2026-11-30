import type { JSONContent } from '@tiptap/core';
import type {
  SpreadsheetData,
  SpreadsheetNumberFormat,
} from '../types/document';

export const DEFAULT_SPREADSHEET_COLS = 26; // A..Z
export const DEFAULT_SPREADSHEET_ROWS = 1000;
export const DEFAULT_COL_WIDTH = 104;
export const DEFAULT_ROW_HEIGHT = 25;

export function createEmptySpreadsheetData(
  colCount = DEFAULT_SPREADSHEET_COLS,
  rowCount = DEFAULT_SPREADSHEET_ROWS
): SpreadsheetData {
  return {
    colCount,
    rowCount,
    colWidths: {},
    rowHeights: {},
    frozenRows: 0,
    cells: {},
  };
}

export function cellKey(row: number, col: number): string {
  return `${row}:${col}`;
}

export function colIndexToLetters(index: number): string {
  let n = index;
  let result = '';
  while (n >= 0) {
    result = String.fromCharCode((n % 26) + 65) + result;
    n = Math.floor(n / 26) - 1;
  }
  return result;
}

export function lettersToColIndex(letters: string): number {
  const upper = letters.trim().toUpperCase();
  let col = 0;
  for (let i = 0; i < upper.length; i++) {
    const code = upper.charCodeAt(i);
    if (code < 65 || code > 90) return -1;
    col = col * 26 + (code - 64);
  }
  return col - 1;
}

export function parseA1Ref(ref: string): { row: number; col: number } | null {
  const m = /^\$?([A-Za-z]{1,3})\$?(\d+)$/.exec(ref.trim());
  if (!m) return null;
  const col = lettersToColIndex(m[1]);
  const row = parseInt(m[2], 10) - 1;
  if (col < 0 || row < 0) return null;
  return { row, col };
}

export function formatA1Ref(row: number, col: number): string {
  return `${colIndexToLetters(col)}${row + 1}`;
}

function expandRangeValues(
  data: SpreadsheetData,
  rangeExpr: string,
  visited: Set<string>
): number[] {
  const nums: number[] = [];
  for (const part of rangeExpr.split(',')) {
    const token = part.trim();
    if (!token) continue;
    if (token.includes(':')) {
      const [startStr, endStr] = token.split(':');
      const a = parseA1Ref(startStr);
      const b = parseA1Ref(endStr);
      if (!a || !b) continue;
      const r1 = Math.min(a.row, b.row);
      const r2 = Math.max(a.row, b.row);
      const c1 = Math.min(a.col, b.col);
      const c2 = Math.max(a.col, b.col);
      // Clamp iteration safely if huge range selected
      const maxR = Math.min(r2, data.rowCount - 1);
      const maxC = Math.min(c2, data.colCount - 1);
      for (let r = r1; r <= maxR; r++) {
        for (let c = c1; c <= maxC; c++) {
          const val = evaluateCellNumeric(data, r, c, visited);
          if (val !== null) nums.push(val);
        }
      }
    } else {
      const single = parseA1Ref(token);
      if (single) {
        const val = evaluateCellNumeric(data, single.row, single.col, visited);
        if (val !== null) nums.push(val);
      } else {
        const n = Number(token);
        if (Number.isFinite(n)) nums.push(n);
      }
    }
  }
  return nums;
}

export function evaluateCellNumeric(
  data: SpreadsheetData,
  row: number,
  col: number,
  visited = new Set<string>()
): number | null {
  const text = evaluateCellDisplay(data, row, col, visited, true);
  if (text === '' || text.startsWith('#')) return null;
  const cleaned = text.replace(/[^0-9eE.+-]/g, '');
  if (!cleaned) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

export function evaluateCellDisplay(
  data: SpreadsheetData,
  row: number,
  col: number,
  visited = new Set<string>(),
  unformatted = false
): string {
  const key = cellKey(row, col);
  const cell = data.cells[key];
  if (!cell || !cell.raw) return '';
  const raw = cell.raw.trim();
  if (!raw.startsWith('=')) {
    return unformatted ? raw : applyNumberFormat(raw, cell.style?.numFormat, cell.style?.decimals);
  }

  if (visited.has(key)) return '#CYCLE!';
  const nextVisited = new Set(visited);
  nextVisited.add(key);

  const expr = raw.slice(1).trim();
  try {
    // Evaluate common spreadsheet functions first (SUM, AVERAGE/AVG, MIN, MAX, COUNT)
    const replacedFuncs = expr.replace(
      /\b(SUM|AVERAGE|AVG|MIN|MAX|COUNT)\s*\(([^()]*)\)/gi,
      (_, fn: string, args: string) => {
        const vals = expandRangeValues(data, args, nextVisited);
        const upper = fn.toUpperCase();
        if (upper === 'COUNT') return String(vals.length);
        if (vals.length === 0) return '0';
        if (upper === 'SUM') return String(vals.reduce((a, b) => a + b, 0));
        if (upper === 'AVERAGE' || upper === 'AVG') {
          return String(vals.reduce((a, b) => a + b, 0) / vals.length);
        }
        if (upper === 'MIN') return String(Math.min(...vals));
        if (upper === 'MAX') return String(Math.max(...vals));
        return '0';
      }
    );

    // Replace remaining cell references (e.g., A1, $B$2) with numeric values (default 0 if empty)
    const resolvedExpr = replacedFuncs.replace(/\$?[A-Za-z]{1,3}\$?\d+/g, (tok) => {
      const ref = parseA1Ref(tok);
      if (!ref) return '0';
      const n = evaluateCellNumeric(data, ref.row, ref.col, nextVisited);
      return String(n ?? 0);
    });

    // Safe arithmetic evaluator (allows only digits, operators, parens, whitespace, decimal, E)
    if (!/^[\d+\-*/().\s%eE]+$/.test(resolvedExpr)) {
      return '#ERR';
    }
    const percentSafe = resolvedExpr.replace(/(\d+(?:\.\d+)?)%/g, '($1/100)');
    const result = Function(`"use strict"; return (${percentSafe});`)();
    if (typeof result === 'number' && Number.isFinite(result)) {
      const str = String(Math.round(result * 1e9) / 1e9);
      return unformatted ? str : applyNumberFormat(str, cell.style?.numFormat, cell.style?.decimals);
    }
    return '#VALUE!';
  } catch {
    return '#ERR';
  }
}

export function applyNumberFormat(val: string, fmt?: SpreadsheetNumberFormat, decimals?: number): string {
  const num = Number(val);
  if (!Number.isFinite(num) || val.trim() === '') return val;
  if (!fmt || fmt === 'general') {
    if (typeof decimals === 'number') {
      return num.toLocaleString('en-US', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      });
    }
    return val;
  }
  const d = typeof decimals === 'number' ? decimals : undefined;
  if (fmt === 'currency') {
    return `Rp ${num.toLocaleString('id-ID', {
      minimumFractionDigits: d ?? 0,
      maximumFractionDigits: d ?? 0,
    })}`;
  }
  if (fmt === 'percent') {
    const pct = num * 100;
    return d !== undefined
      ? `${pct.toFixed(d)}%`
      : `${pct.toFixed(1).replace(/\.0$/, '')}%`;
  }
  if (fmt === 'number') {
    return num.toLocaleString('en-US', {
      minimumFractionDigits: d ?? 2,
      maximumFractionDigits: d ?? 2,
    });
  }
  return val;
}

/**
 * Converts sparse SpreadsheetData into a compact JSONContent table covering all non-empty cells
 * (or at least 1 row) so CSV / PDF / DOCX / Word-count pipelines stay 100% compatible.
 */
export function spreadsheetToJsonTable(data: SpreadsheetData): JSONContent {
  let maxRow = 0;
  let maxCol = 0;
  let hasAny = false;
  for (const [k, cell] of Object.entries(data.cells)) {
    if (!cell.raw.trim() && !cell.style?.bg) continue;
    const [rStr, cStr] = k.split(':');
    const r = Number(rStr);
    const c = Number(cStr);
    if (Number.isFinite(r) && Number.isFinite(c)) {
      hasAny = true;
      if (r > maxRow) maxRow = r;
      if (c > maxCol) maxCol = c;
    }
  }
  const rowsOut = hasAny ? maxRow + 1 : 1;
  const colsOut = hasAny ? Math.max(1, maxCol + 1) : 1;
  const tableRows: JSONContent[] = [];

  for (let r = 0; r < rowsOut; r++) {
    const cellsOut: JSONContent[] = [];
    const isHeaderRow = r === 0;
    for (let c = 0; c < colsOut; c++) {
      const cell = data.cells[cellKey(r, c)];
      const style = cell?.style;
      const text = evaluateCellDisplay(data, r, c);
      const colW = data.colWidths?.[c] || DEFAULT_COL_WIDTH;

      const marks: { type: string; attrs?: Record<string, any> }[] = [];
      if (style?.bold || isHeaderRow) marks.push({ type: 'bold' });
      if (style?.italic) marks.push({ type: 'italic' });
      if (style?.underline) marks.push({ type: 'underline' });
      if (style?.color || style?.fontSize || style?.fontFamily) {
        marks.push({
          type: 'textStyle',
          attrs: {
            ...(style.color ? { color: style.color } : {}),
            ...(style.fontSize ? { fontSize: `${style.fontSize}pt` } : {}),
            ...(style.fontFamily ? { fontFamily: style.fontFamily } : {}),
          },
        });
      }

      const defaultAlign =
        style?.align || (text && !Number.isNaN(Number(text.replace(/[^0-9.-]/g, ''))) && /^[Rp\s\d.,%+-]+$/.test(text) ? 'right' : 'left');

      cellsOut.push({
        type: isHeaderRow ? 'tableHeader' : 'tableCell',
        attrs: {
          colwidth: [colW],
          verticalAlign: 'middle',
          ...(style?.bg ? { backgroundColor: style.bg } : isHeaderRow ? { backgroundColor: '#F1F5F9' } : {}),
        },
        content: [
          {
            type: 'paragraph',
            attrs: { textAlign: defaultAlign, spaceAfter: '0pt' },
            ...(text
              ? {
                  content: [
                    {
                      type: 'text',
                      ...(marks.length > 0 ? { marks } : {}),
                      text,
                    },
                  ],
                }
              : {}),
          },
        ],
      });
    }
    tableRows.push({ type: 'tableRow', content: cellsOut });
  }

  return {
    type: 'doc',
    content: [{ type: 'table', content: tableRows }],
  };
}

/**
 * Extracts spreadsheet data cleanly from either explicit `doc.spreadsheet` or a legacy TipTap table node.
 */
export function ensureSpreadsheetData(
  existing?: SpreadsheetData,
  legacyContent?: JSONContent
): SpreadsheetData {
  if (existing && existing.colCount >= 1 && existing.rowCount >= 1) {
    return existing;
  }
  const fresh = createEmptySpreadsheetData(DEFAULT_SPREADSHEET_COLS, DEFAULT_SPREADSHEET_ROWS);
  const firstTable = legacyContent?.content?.find((n) => n.type === 'table');
  if (firstTable?.content) {
    firstTable.content.forEach((rowNode, rIdx) => {
      (rowNode.content || []).forEach((cellNode, cIdx) => {
        const extract = (n: JSONContent): string =>
          n.type === 'text'
            ? n.text || ''
            : Array.isArray(n.content)
            ? n.content.map(extract).join('')
            : '';
        const text = extract(cellNode).trim();
        if (text) {
          fresh.cells[cellKey(rIdx, cIdx)] = {
            raw: text,
            style: {
              ...(cellNode.type === 'tableHeader' ? { bold: true } : {}),
              ...(cellNode.attrs?.backgroundColor ? { bg: cellNode.attrs.backgroundColor } : {}),
            },
          };
        }
        if (cIdx + 1 > fresh.colCount) fresh.colCount = cIdx + 1;
      });
      if (rIdx + 1 > fresh.rowCount) fresh.rowCount = rIdx + 1;
    });
  }
  return fresh;
}
