import type { Extensions } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { TextStyleKit } from '@tiptap/extension-text-style';
import Highlight from '@tiptap/extension-highlight';
import TextAlign from '@tiptap/extension-text-align';
import Subscript from '@tiptap/extension-subscript';
import Superscript from '@tiptap/extension-superscript';
import { TableRow } from '@tiptap/extension-table';
import { TaskItem, TaskList } from '@tiptap/extension-list';
import { Placeholder } from '@tiptap/extensions';

import { Indent } from './extensions/Indent';
import { ParagraphSpacing } from './extensions/ParagraphSpacing';
import { PageBreak } from './extensions/PageBreak';
import { Callout } from './extensions/Callout';
import { CommentMark } from './extensions/CommentMark';
import { SearchReplace } from './extensions/SearchReplace';
import { CustomImage } from './extensions/CustomImage';
import { CustomHorizontalRule } from './extensions/CustomHorizontalRule';
import { CustomTable, CustomTableCell, CustomTableHeader } from './extensions/CustomTableCell';
import { Pagination } from './extensions/Pagination';
import { SlideTransform } from './extensions/SlideTransform';

export function createEditorExtensions(
  includeInteractive = true,
  onPageCountChange?: (count: number) => void
): Extensions {
  const base: Extensions = [
    StarterKit.configure({
      horizontalRule: false,
      heading: { levels: [1, 2, 3, 4, 5, 6] },
      link: {
        openOnClick: false,
        autolink: true,
        linkOnPaste: true,
      },
    }),
    CustomHorizontalRule,
    TextStyleKit,
    Highlight.configure({ multicolor: true }),
    TextAlign.configure({ types: ['heading', 'paragraph'] }),
    Subscript,
    Superscript,
    CustomImage.configure({
      inline: false,
      allowBase64: true,
    }),
    CustomTable.configure({
      resizable: true,
      handleWidth: 6,
      cellMinWidth: 48,
    }),
    TableRow,
    CustomTableCell,
    CustomTableHeader,
    TaskList,
    TaskItem.configure({ nested: true }),
    Indent,
    ParagraphSpacing,
    PageBreak,
    Callout,
    CommentMark,
    SlideTransform,
  ];

  if (includeInteractive) {
    base.push(
      Placeholder.configure({
        placeholder: 'Ketik di sini untuk memulai teks…',
      }),
      SearchReplace,
      Pagination.configure({
        onPageCountChange,
      })
    );
  }

  return base;
}
