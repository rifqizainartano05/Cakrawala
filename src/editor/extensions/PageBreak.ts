import { mergeAttributes, Node } from '@tiptap/core';
import { TextSelection } from '@tiptap/pm/state';

export type BreakKind = 'page' | 'column' | 'section-next' | 'section-continuous';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    pageBreak: {
      setPageBreak: (kind?: BreakKind) => ReturnType;
    };
  }
}

export const PageBreak = Node.create({
  name: 'pageBreak',
  group: 'block',
  atom: true,
  selectable: true,
  draggable: true,

  addAttributes() {
    return {
      breakKind: {
        default: 'page',
        parseHTML: (element) =>
          (element.getAttribute('data-break-kind') as BreakKind) || 'page',
        renderHTML: (attrs) => ({
          'data-break-kind': attrs.breakKind || 'page',
        }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-page-break="true"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    const kind = (HTMLAttributes['data-break-kind'] as BreakKind) || 'page';
    const label =
      kind === 'column'
        ? 'Batas kolom'
        : kind === 'section-next'
        ? 'Batas bagian (halaman berikutnya)'
        : kind === 'section-continuous'
        ? 'Batas bagian (bersambung)'
        : 'Batas halaman';
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-page-break': 'true',
        'data-break-kind': kind,
        class: 'doc-page-break',
        contenteditable: 'false',
      }),
      ['span', { class: 'doc-page-break-label' }, label],
    ];
  },

  addCommands() {
    return {
      setPageBreak:
        (kind: BreakKind = 'page') =>
        ({ state, tr, dispatch }) => {
          const { $from } = state.selection;
          const pageBreakType = state.schema.nodes[this.name];
          const paragraphType = state.schema.nodes.paragraph;
          if (!pageBreakType || !paragraphType) return false;

          // If cursor is inside a table, list, callout, or quote, insert break after the top-level block
          const insertPos = $from.depth > 1 ? $from.after(1) : state.selection.from;
          if (dispatch) {
            const pbNode = pageBreakType.create({ breakKind: kind });
            const pNode = paragraphType.create();
            const nextTr = tr.insert(insertPos, [pbNode, pNode]);
            const resolved = nextTr.doc.resolve(Math.min(nextTr.doc.content.size, insertPos + pbNode.nodeSize + 1));
            nextTr.setSelection(TextSelection.near(resolved));
            dispatch(nextTr.scrollIntoView());
          }
          return true;
        },
    };
  },

  addKeyboardShortcuts() {
    return {
      'Mod-Enter': () => this.editor.commands.setPageBreak('page'),
    };
  },
});
