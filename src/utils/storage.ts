import type { JSONContent } from '@tiptap/core';
import type { Editor } from '@tiptap/react';
import {
  DEFAULT_HEADER_FOOTER,
  DEFAULT_PAGE_SETUP,
} from '../constants/editor';
import { ensureSpreadsheetData } from './spreadsheetEngine';
import { STARTER_WELCOME_TEMPLATE } from '../data/templates';
import type {
  DocumentRecord,
  DocumentStats,
  DocumentTemplate,
  DocumentVersion,
  EditActivityEntry,
  HeadingOutlineItem,
  UserProfile,
} from '../types/document';

const DOCS_STORAGE_KEY = 'cakrawala_docs_v1';
const ACTIVE_DOC_KEY = 'cakrawala_active_doc_v1';
const USER_NAME_KEY = 'cakrawala_user_name_v1';
const USER_PROFILE_KEY = 'cakrawala_user_profile_v1';

const DEFAULT_USER_PROFILE: UserProfile = {
  name: 'You (Owner)',
  email: 'owner@cakrawala.local',
  role: 'Document Owner',
  avatarColor: '#2563EB',
};

export function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

export function getLocalUserProfile(): UserProfile {
  try {
    const raw = localStorage.getItem(USER_PROFILE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<UserProfile>;
      return {
        name: (parsed.name || localStorage.getItem(USER_NAME_KEY) || DEFAULT_USER_PROFILE.name).trim(),
        email: (parsed.email || DEFAULT_USER_PROFILE.email).trim(),
        role: (parsed.role || DEFAULT_USER_PROFILE.role).trim(),
        avatarColor: parsed.avatarColor || DEFAULT_USER_PROFILE.avatarColor,
      };
    }
    const savedName = localStorage.getItem(USER_NAME_KEY);
    if (savedName) {
      return { ...DEFAULT_USER_PROFILE, name: savedName.trim() || DEFAULT_USER_PROFILE.name };
    }
    return { ...DEFAULT_USER_PROFILE };
  } catch {
    return { ...DEFAULT_USER_PROFILE };
  }
}

export function setLocalUserProfile(profile: UserProfile): UserProfile {
  const clean: UserProfile = {
    name: profile.name.trim() || DEFAULT_USER_PROFILE.name,
    email: profile.email.trim() || DEFAULT_USER_PROFILE.email,
    role: profile.role.trim() || DEFAULT_USER_PROFILE.role,
    avatarColor: profile.avatarColor || DEFAULT_USER_PROFILE.avatarColor,
  };
  try {
    localStorage.setItem(USER_PROFILE_KEY, JSON.stringify(clean));
    localStorage.setItem(USER_NAME_KEY, clean.name);
  } catch {
    // ignore storage quota errors
  }
  return clean;
}

export function getLocalAuthorName(): string {
  return getLocalUserProfile().name;
}

export function setLocalAuthorName(name: string): void {
  const current = getLocalUserProfile();
  setLocalUserProfile({ ...current, name });
}

export function extractPlainTextFromJson(node: JSONContent | undefined | null): string {
  if (!node) return '';
  if (node.type === 'text') return node.text || '';
  if (node.type === 'hardBreak') return '\n';
  if (node.type === 'horizontalRule' || node.type === 'pageBreak') return '\n';
  if (!Array.isArray(node.content)) return '';

  const blockTypes = new Set([
    'paragraph',
    'heading',
    'blockquote',
    'codeBlock',
    'listItem',
    'taskItem',
    'tableRow',
    'callout',
  ]);

  const parts = node.content.map((child) => extractPlainTextFromJson(child));
  const joined = blockTypes.has(node.type || '') || node.type === 'doc'
    ? parts.join(node.type === 'tableRow' ? '\t' : '')
    : parts.join('');

  if (blockTypes.has(node.type || '')) {
    return joined + '\n';
  }
  return joined;
}

function collectBlockTextLines(node: JSONContent | undefined | null, lines: string[]): void {
  if (!node) return;
  if (node.type === 'paragraph' || node.type === 'heading' || node.type === 'codeBlock') {
    const text = extractInlineText(node).trim();
    if (text) lines.push(text);
    return;
  }
  if (Array.isArray(node.content)) {
    for (const child of node.content) {
      collectBlockTextLines(child, lines);
    }
  }
}

function extractInlineText(node: JSONContent | undefined | null): string {
  if (!node) return '';
  if (node.type === 'text') return node.text || '';
  if (node.type === 'hardBreak') return ' ';
  if (!Array.isArray(node.content)) return '';
  return node.content.map(extractInlineText).join('');
}

export function computeDocumentStats(content: JSONContent | undefined | null, fallbackPages = 1): DocumentStats {
  const lines: string[] = [];
  collectBlockTextLines(content, lines);
  const fullText = lines.join('\n');
  const trimmed = fullText.trim();
  const words = trimmed ? trimmed.split(/\s+/).filter(Boolean).length : 0;
  const characters = fullText.replace(/\n/g, '').length;
  const charactersNoSpaces = fullText.replace(/\s+/g, '').length;
  const paragraphs = lines.length;
  const sentences = trimmed
    ? trimmed.split(/[.!?]+(?:\s|$)/).filter((s) => s.trim().length > 0).length
    : 0;
  const readingTimeMinutes = Math.max(words > 0 ? 1 : 0, Math.ceil(words / 225));
  const estimatedPages = Math.max(1, fallbackPages, Math.ceil(words / 420));

  return {
    words,
    characters,
    charactersNoSpaces,
    paragraphs,
    sentences,
    readingTimeMinutes,
    estimatedPages,
  };
}

export function extractOutlineFromEditor(editor: Editor | null): HeadingOutlineItem[] {
  if (!editor) return [];
  const items: HeadingOutlineItem[] = [];
  editor.state.doc.descendants((node, pos) => {
    if (node.type.name === 'heading') {
      const text = node.textContent.trim();
      if (text) {
        items.push({
          id: `heading-${pos}`,
          level: Number(node.attrs.level || 1),
          text,
          pos,
        });
      }
    }
  });
  return items;
}

export function createDocumentFromTemplate(template: DocumentTemplate): DocumentRecord {
  const now = new Date().toISOString();
  const stats = computeDocumentStats(template.content);
  const isStarter = template.id === STARTER_WELCOME_TEMPLATE.id;
  const profile = getLocalUserProfile();
  const initialLabel =
    template.id === 'blank' ? 'Created blank document' : `Created from ${template.name}`;

  return {
    id: generateId('doc'),
    title: template.title,
    docKind: template.docKind || 'document',
    content: structuredClone(template.content),
    ...(template.docKind === 'spreadsheet'
      ? { spreadsheet: ensureSpreadsheetData(undefined, template.content) }
      : {}),
    starred: isStarter,
    trashed: false,
    createdAt: now,
    updatedAt: now,
    lastEditedBy: profile.name,
    tasks: [],
    editHistory: [
      {
        id: generateId('edit'),
        author: profile.name,
        authorColor: profile.avatarColor,
        editedAt: now,
        summary: `${initialLabel} · ${stats.words}w`,
      },
    ],
    pageSetup: {
      ...structuredClone(DEFAULT_PAGE_SETUP),
      ...(template.pageSetup || {}),
      margins: {
        ...DEFAULT_PAGE_SETUP.margins,
        ...(template.pageSetup?.margins || {}),
      },
    },
    headerFooter: {
      ...structuredClone(DEFAULT_HEADER_FOOTER),
      ...(template.headerFooter || {}),
    },
    comments: isStarter
      ? [
          {
            id: 'comment-sample-1',
            quote: 'Confirm final keyboard shortcut mapping across Windows and macOS',
            author: 'Raka Mahendra',
            authorColor: '#0D9488',
            content: 'Let’s double-check Ctrl+K (Link) and Ctrl+F (Find) work cleanly across Chrome and Edge.',
            createdAt: now,
            resolved: false,
            replies: [
              {
                id: generateId('reply'),
                author: 'You (Owner)',
                authorColor: '#2563EB',
                content: 'Verified — both intercept cleanly inside the editor without browser conflicts.',
                createdAt: now,
              },
            ],
          },
        ]
      : [],
    versions: [
      {
        id: generateId('ver'),
        name: template.id === 'blank' ? 'Created blank document' : `Created from ${template.name}`,
        summary: `${stats.words} words initial draft`,
        author: getLocalAuthorName(),
        createdAt: now,
        wordCount: stats.words,
        title: template.title,
        content: structuredClone(template.content),
      },
    ],
    share: {
      generalAccess: 'restricted',
      linkRole: 'viewer',
      allowDownload: true,
      collaborators: [
        {
          id: 'collab-owner',
          name: profile.name,
          email: profile.email,
          role: 'owner',
          avatarColor: profile.avatarColor,
          addedAt: now,
        },
      ],
    },
  };
}

export function appendEditHistory(
  doc: DocumentRecord,
  summary = 'Edited document'
): EditActivityEntry[] {
  const profile = getLocalUserProfile();
  const now = new Date().toISOString();
  const existing = doc.editHistory || [];
  const latest = existing[0];
  if (
    latest &&
    latest.author === profile.name &&
    Date.now() - new Date(latest.editedAt).getTime() < 60_000
  ) {
    return [
      {
        ...latest,
        authorColor: profile.avatarColor,
        editedAt: now,
        summary,
      },
      ...existing.slice(1),
    ];
  }
  return [
    {
      id: generateId('edit'),
      author: profile.name,
      authorColor: profile.avatarColor,
      editedAt: now,
      summary,
    },
    ...existing,
  ].slice(0, 40);
}

export function summarizeContentChange(
  prevWords: number,
  nextWords: number,
  prevTitle?: string,
  nextTitle?: string
): string {
  const diff = nextWords - prevWords;
  const parts: string[] = [];
  if (prevTitle && nextTitle && prevTitle !== nextTitle) {
    parts.push(`Renamed to “${nextTitle}”`);
  }
  if (diff > 0) {
    parts.push(`+${diff} words added`);
  } else if (diff < 0) {
    parts.push(`${Math.abs(diff)} words removed`);
  } else if (parts.length === 0) {
    parts.push('Updated layout / formatting');
  }
  return parts.join(' · ');
}

export function createVersionSnapshot(
  doc: DocumentRecord,
  name?: string,
  summary?: string
): DocumentVersion {
  const stats = computeDocumentStats(doc.content);
  return {
    id: generateId('ver'),
    name,
    summary,
    author: getLocalAuthorName(),
    createdAt: new Date().toISOString(),
    wordCount: stats.words,
    title: doc.title,
    content: structuredClone(doc.content),
  };
}

export function duplicateDocumentRecord(doc: DocumentRecord): DocumentRecord {
  const now = new Date().toISOString();
  const profile = getLocalUserProfile();
  const copyTitle = doc.title.startsWith('Copy of ') ? doc.title : `Copy of ${doc.title}`;
  return {
    ...structuredClone(doc),
    id: generateId('doc'),
    title: copyTitle,
    starred: false,
    trashed: false,
    createdAt: now,
    updatedAt: now,
    lastEditedBy: profile.name,
    tasks: [],
    editHistory: [
      {
        id: generateId('edit'),
        author: profile.name,
        authorColor: profile.avatarColor,
        editedAt: now,
        summary: 'Duplicated copy',
      },
    ],
    versions: [
      {
        id: generateId('ver'),
        name: 'Duplicated copy',
        createdAt: now,
        wordCount: computeDocumentStats(doc.content).words,
        title: copyTitle,
        content: structuredClone(doc.content),
      },
    ],
  };
}

export function loadDocuments(): DocumentRecord[] {
  try {
    const raw = localStorage.getItem(DOCS_STORAGE_KEY);
    if (!raw) {
      const initial = [createDocumentFromTemplate(STARTER_WELCOME_TEMPLATE)];
      saveDocuments(initial);
      return initial;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      const initial = [createDocumentFromTemplate(STARTER_WELCOME_TEMPLATE)];
      saveDocuments(initial);
      return initial;
    }
    return parsed;
  } catch {
    return [createDocumentFromTemplate(STARTER_WELCOME_TEMPLATE)];
  }
}

export function saveDocuments(docs: DocumentRecord[]): boolean {
  try {
    localStorage.setItem(DOCS_STORAGE_KEY, JSON.stringify(docs));
    return true;
  } catch {
    return false;
  }
}

export function loadActiveDocId(docs: DocumentRecord[]): string {
  try {
    const saved = localStorage.getItem(ACTIVE_DOC_KEY);
    if (saved && docs.some((d) => d.id === saved && !d.trashed)) {
      return saved;
    }
  } catch {
    // ignore
  }
  const firstActive = docs.find((d) => !d.trashed) || docs[0];
  return firstActive.id;
}

export function saveActiveDocId(id: string): void {
  try {
    localStorage.setItem(ACTIVE_DOC_KEY, id);
  } catch {
    // ignore
  }
}

export function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const sec = Math.floor(diffMs / 1000);
  if (sec < 10) return 'Just now';
  if (sec < 60) return `${sec}s ago`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hrs = Math.floor(min / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}
