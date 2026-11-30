import { Extension } from '@tiptap/core';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    paragraphSpacing: {
      setBlockLineHeight: (lineHeight: string) => ReturnType;
      unsetBlockLineHeight: () => ReturnType;
      setSpaceAfter: (spaceAfter: string) => ReturnType;
      setSpaceBefore: (spaceBefore: string) => ReturnType;
    };
  }
}

export const ParagraphSpacing = Extension.create({
  name: 'paragraphSpacing',

  addOptions() {
    return {
      types: ['paragraph', 'heading'],
    };
  },

  addGlobalAttributes() {
    return [
      {
        types: this.options.types,
        attributes: {
          lineHeight: {
            default: null,
            parseHTML: (el) => el.style.lineHeight || null,
            renderHTML: (attrs) => {
              if (!attrs.lineHeight) return {};
              return { style: `line-height: ${attrs.lineHeight}` };
            },
          },
          spaceBefore: {
            default: null,
            parseHTML: (el) => el.style.marginTop || null,
            renderHTML: (attrs) => {
              if (!attrs.spaceBefore) return {};
              return { style: `margin-top: ${attrs.spaceBefore}` };
            },
          },
          spaceAfter: {
            default: null,
            parseHTML: (el) => el.style.marginBottom || null,
            renderHTML: (attrs) => {
              if (!attrs.spaceAfter) return {};
              return { style: `margin-bottom: ${attrs.spaceAfter}` };
            },
          },
          fontWeight: {
            default: null,
            parseHTML: (el) => el.style.fontWeight || null,
            renderHTML: (attrs) => {
              if (!attrs.fontWeight) return {};
              return { style: `font-weight: ${attrs.fontWeight}` };
            },
          },
        },
      },
    ];
  },

  addCommands() {
    const setAttr =
      (key: string, value: string | null) =>
      ({ tr, state, dispatch }: { tr: any; state: any; dispatch?: (tr: any) => void }) => {
        const { from, to } = state.selection;
        let changed = false;
        state.doc.nodesBetween(from, to, (node: any, pos: number) => {
          if (this.options.types.includes(node.type.name)) {
            tr.setNodeMarkup(pos, undefined, { ...node.attrs, [key]: value });
            changed = true;
          }
        });
        if (changed && dispatch) dispatch(tr);
        return changed;
      };

    return {
      setBlockLineHeight: (lineHeight) => setAttr('lineHeight', lineHeight),
      unsetBlockLineHeight: () => setAttr('lineHeight', null),
      setSpaceBefore: (spaceBefore) => setAttr('spaceBefore', spaceBefore),
      setSpaceAfter: (spaceAfter) => setAttr('spaceAfter', spaceAfter),
    };
  },
});
