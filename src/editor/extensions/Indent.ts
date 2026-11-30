import { Extension } from '@tiptap/core';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    indent: {
      increaseIndent: () => ReturnType;
      decreaseIndent: () => ReturnType;
    };
  }
}

export interface IndentOptions {
  types: string[];
  minLevel: number;
  maxLevel: number;
  stepPx: number;
}

export const Indent = Extension.create<IndentOptions>({
  name: 'indent',

  addOptions() {
    return {
      types: ['paragraph', 'heading'],
      minLevel: 0,
      maxLevel: 8,
      stepPx: 36,
    };
  },

  addGlobalAttributes() {
    return [
      {
        types: this.options.types,
        attributes: {
          indent: {
            default: 0,
            parseHTML: (element) => {
              const attr = element.getAttribute('data-indent');
              if (attr) {
                const parsed = parseInt(attr, 10);
                if (!Number.isNaN(parsed)) return Math.min(this.options.maxLevel, Math.max(0, parsed));
              }
              const ml = element.style.marginLeft;
              if (ml && ml.endsWith('px')) {
                const px = parseFloat(ml);
                if (!Number.isNaN(px) && px > 0) {
                  return Math.min(this.options.maxLevel, Math.round(px / this.options.stepPx));
                }
              }
              return 0;
            },
            renderHTML: (attributes) => {
              const level = Number(attributes.indent || 0);
              if (level <= 0) return {};
              return {
                'data-indent': String(level),
                style: `margin-left: ${level * this.options.stepPx}px`,
              };
            },
          },
        },
      },
    ];
  },

  addCommands() {
    const updateIndent =
      (delta: number) =>
      ({ tr, state, dispatch }: { tr: any; state: any; dispatch?: (tr: any) => void }) => {
        const { selection } = state;
        let changed = false;
        const { from, to } = selection;

        state.doc.nodesBetween(from, to, (node: any, pos: number) => {
          if (this.options.types.includes(node.type.name)) {
            const current = Number(node.attrs.indent || 0);
            const next = Math.min(this.options.maxLevel, Math.max(this.options.minLevel, current + delta));
            if (next !== current) {
              tr.setNodeMarkup(pos, undefined, { ...node.attrs, indent: next });
              changed = true;
            }
          }
        });

        if (changed && dispatch) {
          dispatch(tr);
        }
        return changed;
      };

    return {
      increaseIndent: () => updateIndent(1),
      decreaseIndent: () => updateIndent(-1),
    };
  },

  addKeyboardShortcuts() {
    return {
      Tab: () => {
        if (
          this.editor.isActive('bulletList') ||
          this.editor.isActive('orderedList') ||
          this.editor.isActive('taskList') ||
          this.editor.isActive('table')
        ) {
          return false;
        }
        return this.editor.commands.increaseIndent();
      },
      'Shift-Tab': () => {
        if (
          this.editor.isActive('bulletList') ||
          this.editor.isActive('orderedList') ||
          this.editor.isActive('taskList') ||
          this.editor.isActive('table')
        ) {
          return false;
        }
        return this.editor.commands.decreaseIndent();
      },
    };
  },
});
