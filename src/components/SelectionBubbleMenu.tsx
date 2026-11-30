import React from 'react';
import type { Editor } from '@tiptap/react';
import { BubbleMenu } from '@tiptap/react/menus';
import {
  Bold,
  Code,
  Highlighter,
  Italic,
  Link2,
  MessageSquarePlus,
  Strikethrough,
  Underline,
} from 'lucide-react';
import type { EditorMode } from '../types/document';

interface SelectionBubbleMenuProps {
  editor: Editor | null;
  mode: EditorMode;
  onOpenLink: () => void;
  onAddComment: () => void;
}

export const SelectionBubbleMenu: React.FC<SelectionBubbleMenuProps> = ({
  editor,
  mode,
  onOpenLink,
  onAddComment,
}) => {
  if (!editor || mode === 'viewing') return null;

  const canEdit = mode === 'editing';

  const cls = (active: boolean) =>
    `inline-flex h-6 w-6 items-center justify-center rounded-[4px] text-xs transition ${
      active
        ? 'bg-[var(--ide-bg-active)] text-[var(--ide-accent)]'
        : 'text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]'
    }`;

  return (
    <BubbleMenu
      editor={editor}
      shouldShow={({ state }) => {
        const { from, to } = state.selection;
        if (from === to) return false;
        if (editor.isActive('image')) return false;
        return state.doc.textBetween(from, to).trim().length > 0;
      }}
      className="no-print flex items-center gap-0.5 rounded-md border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] p-1 shadow-xl"
    >
      {canEdit && (
        <>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleBold().run()}
            title="Bold"
            className={cls(editor.isActive('bold'))}
          >
            <Bold className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleItalic().run()}
            title="Italic"
            className={cls(editor.isActive('italic'))}
          >
            <Italic className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleUnderline().run()}
            title="Underline"
            className={cls(editor.isActive('underline'))}
          >
            <Underline className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleStrike().run()}
            title="Strikethrough"
            className={cls(editor.isActive('strike'))}
          >
            <Strikethrough className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleCode().run()}
            title="Code"
            className={cls(editor.isActive('code'))}
          >
            <Code className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleHighlight({ color: '#FEF08A' }).run()}
            title="Highlight"
            className={cls(editor.isActive('highlight'))}
          >
            <Highlighter className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onOpenLink}
            title="Link"
            className={cls(editor.isActive('link'))}
          >
            <Link2 className="h-3.5 w-3.5" />
          </button>
          <div className="mx-0.5 h-4 w-px bg-[var(--ide-border)]" />
        </>
      )}

      <button
        type="button"
        onClick={onAddComment}
        title="Add comment"
        className="inline-flex h-6 items-center gap-1 rounded-[4px] px-2 text-[11px] font-medium text-[var(--ide-text-secondary)] hover:bg-amber-500/15 hover:text-amber-400"
      >
        <MessageSquarePlus className="h-3.5 w-3.5" />
        <span>Comment</span>
      </button>
    </BubbleMenu>
  );
};
