import { mergeAttributes, Node } from '@tiptap/core';

export type CalloutVariant = 'info' | 'tip' | 'warning' | 'note';
export type CalloutShape = 'default' | 'pill' | 'outline-pill' | 'card' | 'frame';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    callout: {
      setCallout: (variant?: CalloutVariant) => ReturnType;
      toggleCallout: (variant?: CalloutVariant) => ReturnType;
    };
  }
}

export const Callout = Node.create({
  name: 'callout',
  group: 'block',
  content: 'block+',
  defining: true,

  addAttributes() {
    return {
      variant: {
        default: 'info',
        parseHTML: (element) => (element.getAttribute('data-callout') as CalloutVariant) || 'info',
        renderHTML: (attributes) => ({
          'data-callout': attributes.variant || 'info',
        }),
      },
      shape: {
        default: 'default',
        parseHTML: (element) => (element.getAttribute('data-shape') as CalloutShape) || 'default',
        renderHTML: (attributes) =>
          attributes.shape && attributes.shape !== 'default'
            ? { 'data-shape': attributes.shape }
            : {},
      },
      bgColor: {
        default: null,
        parseHTML: (element) => element.getAttribute('data-bg') || null,
        renderHTML: (attributes) =>
          attributes.bgColor ? { 'data-bg': attributes.bgColor } : {},
      },
      borderColor: {
        default: null,
        parseHTML: (element) => element.getAttribute('data-border-color') || null,
        renderHTML: (attributes) =>
          attributes.borderColor ? { 'data-border-color': attributes.borderColor } : {},
      },
      textColor: {
        default: null,
        parseHTML: (element) => element.getAttribute('data-text-color') || null,
        renderHTML: (attributes) =>
          attributes.textColor ? { 'data-text-color': attributes.textColor } : {},
      },
      align: {
        default: null,
        parseHTML: (element) => element.getAttribute('data-align') || null,
        renderHTML: (attributes) =>
          attributes.align ? { 'data-align': attributes.align } : {},
      },
      accentDots: {
        default: null,
        parseHTML: (element) => element.getAttribute('data-dots') || null,
        renderHTML: (attributes) =>
          attributes.accentDots ? { 'data-dots': attributes.accentDots } : {},
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-callout]' }];
  },

  renderHTML({ HTMLAttributes }) {
    const inlineStyles: string[] = [];
    if (HTMLAttributes['data-bg']) inlineStyles.push(`background-color: ${HTMLAttributes['data-bg']}`);
    if (HTMLAttributes['data-border-color']) inlineStyles.push(`border-color: ${HTMLAttributes['data-border-color']}`);
    if (HTMLAttributes['data-text-color']) inlineStyles.push(`color: ${HTMLAttributes['data-text-color']}`);
    if (HTMLAttributes['data-dots']) {
      const [dot1, dot2] = String(HTMLAttributes['data-dots']).split(',');
      if (dot1) inlineStyles.push(`--dot-1: ${dot1.trim()}`);
      if (dot2) inlineStyles.push(`--dot-2: ${dot2.trim()}`);
    }

    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        class: `doc-callout doc-callout-${HTMLAttributes['data-callout'] || 'info'}`,
        ...(inlineStyles.length > 0 ? { style: inlineStyles.join('; ') } : {}),
      }),
      0,
    ];
  },

  addCommands() {
    return {
      setCallout:
        (variant = 'info') =>
        ({ commands }) =>
          commands.wrapIn(this.name, { variant }),
      toggleCallout:
        (variant = 'info') =>
        ({ commands }) =>
          commands.toggleWrap(this.name, { variant }),
    };
  },
});
