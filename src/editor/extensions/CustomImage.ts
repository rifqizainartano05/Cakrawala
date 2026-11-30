import Image from '@tiptap/extension-image';

export const CustomImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      align: {
        default: 'center',
        parseHTML: (el) => el.getAttribute('data-align') || 'center',
        renderHTML: (attrs) => ({
          'data-align': attrs.align || 'center',
        }),
      },
      widthPct: {
        default: '75%',
        parseHTML: (el) => el.getAttribute('data-width-pct') || el.style.width || '75%',
        renderHTML: (attrs) => {
          const w = attrs.widthPct || '75%';
          return {
            'data-width-pct': w,
            style: `width: ${w}; max-width: 100%; height: auto;`,
          };
        },
      },
    };
  },
});
