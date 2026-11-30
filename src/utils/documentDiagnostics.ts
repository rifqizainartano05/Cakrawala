import type { JSONContent } from '@tiptap/core';
import type { Editor } from '@tiptap/react';
import type { DocumentRecord } from '../types/document';
import { extractPlainTextFromJson } from './storage';

export type DiagnosticSeverity = 'warning' | 'info';

export interface DocumentDiagnostic {
  id: string;
  code: string;
  severity: DiagnosticSeverity;
  message: string;
  detail: string;
  pos?: number;
}

export interface DocumentSnippet {
  id: string;
  name: string;
  category: 'Structure' | 'Tables' | 'Review';
  description: string;
  content: JSONContent[];
}

export interface WorkspaceSearchMatch {
  docId: string;
  docTitle: string;
  lineIndex: number;
  lineText: string;
  matchCount: number;
}

export interface DocumentStructureMetrics {
  headings: { h1: number; h2: number; h3: number; h4: number };
  tables: number;
  images: number;
  links: number;
  codeBlocks: number;
  taskItems: number;
  taskChecked: number;
  avgWordsPerSentence: number;
  speakingTimeMinutes: number;
  atsChecks: {
    id: string;
    label: string;
    passed: boolean;
    note: string;
  }[];
}

export function analyzeDocumentDiagnostics(
  doc: DocumentRecord,
  editor: Editor | null
): DocumentDiagnostic[] {
  const diagnostics: DocumentDiagnostic[] = [];

  if (!editor) return diagnostics;

  let hasH1 = false;
  let lastHeadingLevel = 0;
  let totalWords = 0;
  let tablesCount = 0;
  let imagesMissingAlt = 0;

  editor.state.doc.descendants((node, pos) => {
    if (node.type.name === 'heading') {
      const level = Number(node.attrs.level || 1);
      const text = node.textContent.trim();

      if (level === 1 && text.length > 0) hasH1 = true;

      if (!text) {
        diagnostics.push({
          id: `empty-h-${pos}`,
          code: 'DOC003',
          severity: 'warning',
          message: `Empty H${level} heading block`,
          detail: 'Remove unused heading blocks or add a section title so Outline & TOC stay accurate.',
          pos,
        });
      }

      if (lastHeadingLevel > 0 && level > lastHeadingLevel + 1) {
        diagnostics.push({
          id: `skip-h-${pos}`,
          code: 'DOC002',
          severity: 'warning',
          message: `Skipped heading level (H${lastHeadingLevel} → H${level})`,
          detail: `"${text || 'Untitled'}" jumps from H${lastHeadingLevel} to H${level}. Sequential levels improve ATS & PDF bookmarks.`,
          pos,
        });
      }
      if (text) lastHeadingLevel = level;
      return false;
    }

    if (node.type.name === 'paragraph') {
      const text = node.textContent.trim();
      if (text) {
        const words = text.split(/\s+/).filter(Boolean).length;
        totalWords += words;
        if (words > 130) {
          diagnostics.push({
            id: `long-p-${pos}`,
            code: 'READ01',
            severity: 'info',
            message: `Dense paragraph (${words} words)`,
            detail: 'Consider splitting paragraphs over 130 words into concise points for better readability.',
            pos,
          });
        }
      }
      return false;
    }

    if (node.type.name === 'image') {
      const alt = String(node.attrs?.alt || '').trim();
      if (!alt || alt.toLowerCase() === 'image') {
        imagesMissingAlt += 1;
        diagnostics.push({
          id: `alt-${pos}`,
          code: 'A11Y01',
          severity: 'warning',
          message: 'Image missing descriptive alt text',
          detail: 'Add meaningful alt text in Image Properties for accessibility and HTML export.',
          pos,
        });
      }
      return false;
    }

    if (node.type.name === 'table') {
      tablesCount += 1;
      const firstRow = node.firstChild;
      const hasHeader =
        firstRow &&
        firstRow.firstChild &&
        firstRow.firstChild.type.name === 'tableHeader';
      if (!hasHeader) {
        diagnostics.push({
          id: `tbl-hdr-${pos}`,
          code: 'TBL001',
          severity: 'info',
          message: 'Table has no header row',
          detail: 'Enable Header Row from the Table toolbar for cleaner Word/PDF & ATS semantics.',
          pos,
        });
      }
      return true;
    }

    return true;
  });

  if (!hasH1 && totalWords > 10) {
    diagnostics.unshift({
      id: 'missing-h1',
      code: 'DOC001',
      severity: 'info',
      message: 'No top-level H1 heading detected',
      detail: 'Adding a single H1 heading establishes document hierarchy for Outline and Table of Contents.',
      pos: 0,
    });
  }

  if (totalWords === 0 && tablesCount === 0 && imagesMissingAlt === 0) {
    diagnostics.push({
      id: 'empty-doc',
      code: 'DOC000',
      severity: 'info',
      message: 'Empty document canvas',
      detail: 'Start writing, insert a snippet from the Snippets rail, or apply a structured template.',
      pos: 0,
    });
  }

  const unresolved = doc.comments.filter((c) => !c.resolved).length;
  if (unresolved > 0) {
    diagnostics.push({
      id: 'open-comments',
      code: 'REV001',
      severity: 'info',
      message: `${unresolved} unresolved review ${unresolved === 1 ? 'comment' : 'comments'}`,
      detail: 'Open the Comments pane in the right Inspector to review or resolve threads.',
    });
  }

  return diagnostics;
}

export function computeStructureMetrics(
  doc: DocumentRecord,
  editor: Editor | null,
  words: number,
  sentences: number
): DocumentStructureMetrics {
  const headings = { h1: 0, h2: 0, h3: 0, h4: 0 };
  let tables = 0;
  let images = 0;
  let links = 0;
  let codeBlocks = 0;
  let taskItems = 0;
  let taskChecked = 0;
  let missingAlt = 0;

  if (editor) {
    editor.state.doc.descendants((node) => {
      if (node.type.name === 'heading') {
        const lvl = Number(node.attrs.level || 1);
        if (lvl === 1) headings.h1 += 1;
        else if (lvl === 2) headings.h2 += 1;
        else if (lvl === 3) headings.h3 += 1;
        else if (lvl === 4) headings.h4 += 1;
      } else if (node.type.name === 'table') {
        tables += 1;
      } else if (node.type.name === 'image') {
        images += 1;
        const alt = String(node.attrs?.alt || '').trim();
        if (!alt || alt.toLowerCase() === 'image') missingAlt += 1;
      } else if (node.type.name === 'codeBlock') {
        codeBlocks += 1;
      } else if (node.type.name === 'taskItem') {
        taskItems += 1;
        if (node.attrs?.checked) taskChecked += 1;
      }

      if (node.isText && node.marks.some((m) => m.type.name === 'link')) {
        links += 1;
      }
      return true;
    });
  }

  const avgWordsPerSentence = sentences > 0 ? Math.round((words / sentences) * 10) / 10 : 0;
  const speakingTimeMinutes = Math.max(words > 0 ? 1 : 0, Math.ceil(words / 135));

  const atsChecks = [
    {
      id: 'ats-headings',
      label: 'Clear heading structure (H1/H2)',
      passed: headings.h1 >= 1 || headings.h2 >= 1,
      note: headings.h1 >= 1 ? `${headings.h1} H1, ${headings.h2} H2` : 'Add H1/H2 section headers',
    },
    {
      id: 'ats-paged',
      label: 'Standard print page margins & layout',
      passed: !doc.pageSetup.pageless && doc.pageSetup.margins.left >= 0.4,
      note: doc.pageSetup.pageless
        ? 'Currently Pageless (switch to Paged for PDF/Word)'
        : `${doc.pageSetup.paperSize.toUpperCase()} (${doc.pageSetup.margins.left}" margins)`,
    },
    {
      id: 'ats-media',
      label: 'Image accessibility / clean text ratio',
      passed: missingAlt === 0,
      note: missingAlt === 0 ? 'All media labeled' : `${missingAlt} image(s) missing alt text`,
    },
    {
      id: 'ats-length',
      label: 'Substantive text density',
      passed: words >= 50,
      note: `${words} words extracted cleanly`,
    },
  ];

  return {
    headings,
    tables,
    images,
    links,
    codeBlocks,
    taskItems,
    taskChecked,
    avgWordsPerSentence,
    speakingTimeMinutes,
    atsChecks,
  };
}

export function searchAcrossDocuments(
  documents: DocumentRecord[],
  query: string
): WorkspaceSearchMatch[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  const matches: WorkspaceSearchMatch[] = [];
  for (const doc of documents) {
    if (doc.trashed) continue;
    const plain = extractPlainTextFromJson(doc.content);
    const lines = plain.split('\n');
    lines.forEach((line, idx) => {
      const trimmed = line.trim();
      if (!trimmed) return;
      const lower = trimmed.toLowerCase();
      if (lower.includes(q)) {
        let count = 0;
        let fromIdx = 0;
        while ((fromIdx = lower.indexOf(q, fromIdx)) !== -1) {
          count += 1;
          fromIdx += q.length;
        }
        matches.push({
          docId: doc.id,
          docTitle: doc.title,
          lineIndex: idx + 1,
          lineText: trimmed,
          matchCount: count,
        });
      }
    });

    if (
      doc.title.toLowerCase().includes(q) &&
      !matches.some((m) => m.docId === doc.id)
    ) {
      matches.push({
        docId: doc.id,
        docTitle: doc.title,
        lineIndex: 0,
        lineText: `Title match: ${doc.title}`,
        matchCount: 1,
      });
    }
  }
  return matches.slice(0, 100);
}

export const DOCUMENT_SNIPPETS: DocumentSnippet[] = [
  {
    id: 'exec-summary',
    name: 'Executive Summary Callout',
    category: 'Structure',
    description: 'Highlighted summary block with key takeaways list.',
    content: [
      {
        type: 'callout',
        attrs: { variant: 'info' },
        content: [
          {
            type: 'paragraph',
            content: [
              { type: 'text', marks: [{ type: 'bold' }], text: 'Executive Summary: ' },
              {
                type: 'text',
                text: 'State the core objective, scope, and measurable outcome of this document in 2–3 concise sentences.',
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'doc-metadata',
    name: 'Document Metadata Table',
    category: 'Tables',
    description: '2-column header grid for Author, Status, Version, and Date.',
    content: [
      {
        type: 'table',
        content: [
          {
            type: 'tableRow',
            content: [
              { type: 'tableHeader', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Document Owner' }] }] },
              { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Your Name / Team' }] }] },
              { type: 'tableHeader', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Status' }] }] },
              { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'In Review' }] }] },
            ],
          },
          {
            type: 'tableRow',
            content: [
              { type: 'tableHeader', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Last Updated' }] }] },
              { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: new Date().toLocaleDateString() }] }] },
              { type: 'tableHeader', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Version' }] }] },
              { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'v1.0' }] }] },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'action-matrix',
    name: 'Action Items Matrix',
    category: 'Tables',
    description: '3-column table for Owner, Deliverable, and Target Date.',
    content: [
      {
        type: 'heading',
        attrs: { level: 3 },
        content: [{ type: 'text', text: 'Action Items & Owners' }],
      },
      {
        type: 'table',
        content: [
          {
            type: 'tableRow',
            content: [
              { type: 'tableHeader', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Action Item' }] }] },
              { type: 'tableHeader', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Owner' }] }] },
              { type: 'tableHeader', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Target Date' }] }] },
              { type: 'tableHeader', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Status' }] }] },
            ],
          },
          {
            type: 'tableRow',
            content: [
              { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Finalize initial specification' }] }] },
              { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: '@owner' }] }] },
              { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'TBD' }] }] },
              { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Pending' }] }] },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'meeting-checklist',
    name: 'Meeting Agenda & Checklist',
    category: 'Structure',
    description: 'Structured discussion agenda with interactive checkboxes.',
    content: [
      {
        type: 'heading',
        attrs: { level: 2 },
        content: [{ type: 'text', text: 'Agenda & Decisions' }],
      },
      {
        type: 'taskList',
        content: [
          {
            type: 'taskItem',
            attrs: { checked: false },
            content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Review prior milestones and blockers' }] }],
          },
          {
            type: 'taskItem',
            attrs: { checked: false },
            content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Align on next sprint deliverables' }] }],
          },
          {
            type: 'taskItem',
            attrs: { checked: false },
            content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Confirm sign-off owners and timeline' }] }],
          },
        ],
      },
    ],
  },
  {
    id: 'warning-notice',
    name: 'Risk / Compliance Notice',
    category: 'Review',
    description: 'Amber warning callout for assumptions, caveats, or risks.',
    content: [
      {
        type: 'callout',
        attrs: { variant: 'warning' },
        content: [
          {
            type: 'paragraph',
            content: [
              { type: 'text', marks: [{ type: 'bold' }], text: 'Important Constraint: ' },
              {
                type: 'text',
                text: 'Document any critical dependencies, legal caveats, or rollout risks before final approval.',
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'signature-block',
    name: 'Formal Approval / Sign-off',
    category: 'Structure',
    description: 'Clean divider and dual signature block for formal documents.',
    content: [
      { type: 'horizontalRule' },
      {
        type: 'paragraph',
        content: [
          { type: 'text', marks: [{ type: 'bold' }], text: 'Approved by:' },
        ],
      },
      {
        type: 'paragraph',
        content: [
          { type: 'text', text: 'Name / Title: _______________________________    Date: _______________' },
        ],
      },
    ],
  },
];
