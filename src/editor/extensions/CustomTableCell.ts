import { Table, TableCell, TableHeader } from '@tiptap/extension-table';

export const CustomTable = Table.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      borderless: {
        default: false,
        parseHTML: (el) => el.getAttribute('data-borderless') === 'true',
        renderHTML: (attrs) => {
          if (!attrs.borderless) return {};
          return { 'data-borderless': 'true' };
        },
      },
      cardGrid: {
        default: false,
        parseHTML: (el) => el.getAttribute('data-card-grid') === 'true',
        renderHTML: (attrs) => {
          if (!attrs.cardGrid) return {};
          return { 'data-card-grid': 'true' };
        },
      },
    };
  },
});

function buildCellStyle(attrs: Record<string, unknown>): string | undefined {
  const parts: string[] = [];
  if (attrs.backgroundColor) parts.push(`background-color: ${attrs.backgroundColor}`);
  if (attrs.verticalAlign) parts.push(`vertical-align: ${attrs.verticalAlign}`);
  if (attrs.cellBorderColor) parts.push(`border: 1.5px solid ${attrs.cellBorderColor}`);
  if (attrs.cellRadius) parts.push(`border-radius: ${attrs.cellRadius}`);
  return parts.length > 0 ? parts.join('; ') : undefined;
}

export const CustomTableCell = TableCell.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      backgroundColor: {
        default: null,
        parseHTML: (el) => el.getAttribute('data-bg') || el.style.backgroundColor || null,
        renderHTML: () => ({}),
      },
      verticalAlign: {
        default: null,
        parseHTML: (el) => el.style.verticalAlign || null,
        renderHTML: () => ({}),
      },
      cellBorderColor: {
        default: null,
        parseHTML: (el) => el.getAttribute('data-cell-border') || null,
        renderHTML: () => ({}),
      },
      cellRadius: {
        default: null,
        parseHTML: (el) => el.getAttribute('data-cell-radius') || null,
        renderHTML: () => ({}),
      },
    };
  },
  renderHTML({ HTMLAttributes, node }) {
    const attrs = node.attrs;
    const style = buildCellStyle(attrs);
    return [
      'td',
      {
        ...HTMLAttributes,
        ...(attrs.backgroundColor ? { 'data-bg': attrs.backgroundColor } : {}),
        ...(attrs.cellBorderColor ? { 'data-cell-border': attrs.cellBorderColor } : {}),
        ...(attrs.cellRadius ? { 'data-cell-radius': attrs.cellRadius } : {}),
        ...(style ? { style } : {}),
      },
      0,
    ];
  },
});

export const CustomTableHeader = TableHeader.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      backgroundColor: {
        default: null,
        parseHTML: (el) => el.getAttribute('data-bg') || el.style.backgroundColor || null,
        renderHTML: (attrs) => {
          if (!attrs.backgroundColor) return {};
          return {
            'data-bg': attrs.backgroundColor,
            style: `background-color: ${attrs.backgroundColor}`,
          };
        },
      },
      verticalAlign: {
        default: null,
        parseHTML: (el) => el.style.verticalAlign || null,
        renderHTML: (attrs) => {
          if (!attrs.verticalAlign) return {};
          return { style: `vertical-align: ${attrs.verticalAlign}` };
        },
      },
    };
  },
});
