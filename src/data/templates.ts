import type { DocumentTemplate } from '../types/document';
import { buildFullSpreadsheetTable } from '../utils/exportPptx';

export const STARTER_WELCOME_TEMPLATE: DocumentTemplate = {
  id: 'product-spec',
  name: 'Product Specification',
  description: 'Technical spec with tables, checklists, callouts, and structured sections.',
  category: 'Work',
  title: 'Q4 Core Editor Architecture & Rollout Plan',
  content: {
    type: 'doc',
    content: [
      {
        type: 'heading',
        attrs: { level: 1 },
        content: [{ type: 'text', text: 'Q4 Core Editor Architecture & Rollout Plan' }],
      },
      {
        type: 'paragraph',
        content: [
          {
            type: 'text',
            marks: [{ type: 'textStyle', attrs: { color: '#4B5563', fontSize: '12pt' } }],
            text: 'Prepared by Product Infrastructure · Last reviewed November 2026',
          },
        ],
      },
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
                text: 'This document outlines the typography system, lossless export pipelines (.docx, .pdf, Markdown), and collaborative review workflows for the upcoming document workspace release.',
              },
            ],
          },
        ],
      },
      {
        type: 'heading',
        attrs: { level: 2 },
        content: [{ type: 'text', text: '1. Objectives & Success Metrics' }],
      },
      {
        type: 'paragraph',
        content: [
          {
            type: 'text',
            text: 'Our primary goal is zero-friction writing paired with deterministic document fidelity across web viewing, print layouts, and external exports. Every formatting primitive in the toolbar maps directly to structured AST nodes.',
          },
        ],
      },
      {
        type: 'bulletList',
        content: [
          {
            type: 'listItem',
            content: [
              {
                type: 'paragraph',
                content: [
                  { type: 'text', marks: [{ type: 'bold' }], text: 'Fidelity: ' },
                  {
                    type: 'text',
                    text: 'Exported Word (.docx) and vector PDF documents preserve headings, tables, lists, inline colors, and page margins.',
                  },
                ],
              },
            ],
          },
          {
            type: 'listItem',
            content: [
              {
                type: 'paragraph',
                content: [
                  { type: 'text', marks: [{ type: 'bold' }], text: 'Speed: ' },
                  {
                    type: 'text',
                    text: 'Sub-16ms keystroke latency even in 10,000-word specifications with active outline extraction and live word counting.',
                  },
                ],
              },
            ],
          },
          {
            type: 'listItem',
            content: [
              {
                type: 'paragraph',
                content: [
                  { type: 'text', marks: [{ type: 'bold' }], text: 'Review & Sharing: ' },
                  {
                    type: 'text',
                    text: 'Instant anchored inline comments, version snapshots, and portable permission-aware share links.',
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        type: 'heading',
        attrs: { level: 2 },
        content: [{ type: 'text', text: '2. Milestone & Delivery Matrix' }],
      },
      {
        type: 'table',
        content: [
          {
            type: 'tableRow',
            content: [
              {
                type: 'tableHeader',
                attrs: { backgroundColor: '#F3F4F6' },
                content: [{ type: 'paragraph', content: [{ type: 'text', marks: [{ type: 'bold' }], text: 'Workstream' }] }],
              },
              {
                type: 'tableHeader',
                attrs: { backgroundColor: '#F3F4F6' },
                content: [{ type: 'paragraph', content: [{ type: 'text', marks: [{ type: 'bold' }], text: 'Owner' }] }],
              },
              {
                type: 'tableHeader',
                attrs: { backgroundColor: '#F3F4F6' },
                content: [{ type: 'paragraph', content: [{ type: 'text', marks: [{ type: 'bold' }], text: 'Target' }] }],
              },
              {
                type: 'tableHeader',
                attrs: { backgroundColor: '#F3F4F6' },
                content: [{ type: 'paragraph', content: [{ type: 'text', marks: [{ type: 'bold' }], text: 'Status' }] }],
              },
            ],
          },
          {
            type: 'tableRow',
            content: [
              { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Rich Text Schema & Tables' }] }] },
              { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Editor Core' }] }] },
              { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Week 2' }] }] },
              {
                type: 'tableCell',
                attrs: { backgroundColor: '#ECFDF5' },
                content: [{ type: 'paragraph', content: [{ type: 'text', marks: [{ type: 'textStyle', attrs: { color: '#059669' } }, { type: 'bold' }], text: 'Complete' }] }],
              },
            ],
          },
          {
            type: 'tableRow',
            content: [
              { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'DOCX & Vector PDF Pipeline' }] }] },
              { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Document IO' }] }] },
              { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Week 4' }] }] },
              {
                type: 'tableCell',
                attrs: { backgroundColor: '#EFF6FF' },
                content: [{ type: 'paragraph', content: [{ type: 'text', marks: [{ type: 'textStyle', attrs: { color: '#2563EB' } }, { type: 'bold' }], text: 'In Verification' }] }],
              },
            ],
          },
          {
            type: 'tableRow',
            content: [
              { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Comments & Version History' }] }] },
              { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Collaboration' }] }] },
              { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Week 5' }] }] },
              {
                type: 'tableCell',
                attrs: { backgroundColor: '#FFFBEB' },
                content: [{ type: 'paragraph', content: [{ type: 'text', marks: [{ type: 'textStyle', attrs: { color: '#D97706' } }, { type: 'bold' }], text: 'Review Ready' }] }],
              },
            ],
          },
        ],
      },
      {
        type: 'heading',
        attrs: { level: 2 },
        content: [{ type: 'text', text: '3. Launch Readiness Checklist' }],
      },
      {
        type: 'taskList',
        content: [
          {
            type: 'taskItem',
            attrs: { checked: true },
            content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Validate A4, US Letter, and US Legal page dimension scaling' }] }],
          },
          {
            type: 'taskItem',
            attrs: { checked: true },
            content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Verify .docx import via Mammoth and lossless .docx export' }] }],
          },
          {
            type: 'taskItem',
            attrs: { checked: false },
            content: [
              {
                type: 'paragraph',
                content: [
                  {
                    type: 'text',
                    marks: [{ type: 'comment', attrs: { commentId: 'comment-sample-1' } }],
                    text: 'Confirm final keyboard shortcut mapping across Windows and macOS',
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        type: 'blockquote',
        content: [
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: '“Simplicity is about subtracting the obvious and adding the meaningful.” — John Maeda',
              },
            ],
          },
        ],
      },
    ],
  },
};

export const DOCUMENT_TEMPLATES: DocumentTemplate[] = [
  {
    id: 'blank',
    name: 'Blank Document',
    description: 'Clean A4 document with standard margins and neutral typography.',
    category: 'General',
    docKind: 'document',
    title: 'Untitled Document',
    content: {
      type: 'doc',
      content: [{ type: 'paragraph' }],
    },
  },
  {
    id: 'pitch-deck',
    name: 'Pitch Deck Slides (16:9)',
    description: 'Widescreen landscape slide deck ready for .pptx PowerPoint export.',
    category: 'Work',
    docKind: 'presentation',
    title: 'Q4 Product Strategy Deck',
    pageSetup: {
      paperSize: 'custom',
      orientation: 'landscape',
      marginPreset: 'normal',
      margins: { top: 0.65, right: 0.85, bottom: 0.65, left: 0.85 },
      customSize: { widthIn: 10, heightIn: 5.625, unit: 'in' },
      pageColor: '#FFFFFF',
      pageless: false,
    },
    content: {
      type: 'doc',
      content: [
        { type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: 'Slide 1 — Q4 Product Strategy & Roadmap' }] },
        {
          type: 'paragraph',
          content: [
            { type: 'text', marks: [{ type: 'textStyle', attrs: { color: '#4B5563', fontSize: '12pt' } }], text: 'Executive Briefing · Product & Engineering Leadership · November 2026' },
          ],
        },
        {
          type: 'callout',
          attrs: { variant: 'info' },
          content: [
            {
              type: 'paragraph',
              content: [
                { type: 'text', marks: [{ type: 'bold' }], text: 'Core Thesis: ' },
                { type: 'text', text: 'Consolidate authoring, review, and multi-format export (.docx, .pptx, .pdf) into one keyboard-first workbench.' },
              ],
            },
          ],
        },
        { type: 'pageBreak' },
        { type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: 'Slide 2 — Key Targets & Outcomes' }] },
        {
          type: 'bulletList',
          content: [
            { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', marks: [{ type: 'bold' }], text: '40% Faster Drafting: ' }, { type: 'text', text: 'Reusable AST snippets and instant Command Center creation.' }] }] },
            { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', marks: [{ type: 'bold' }], text: 'Zero Format Drift: ' }, { type: 'text', text: 'Deterministic pagination and layout fidelity across exports.' }] }] },
            { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', marks: [{ type: 'bold' }], text: 'Team Review: ' }, { type: 'text', text: 'Inline anchored threads and snapshot history built-in.' }] }] },
          ],
        },
      ],
    },
  },
  {
    id: 'budget-sheet',
    name: 'Financial / KPI Data Sheet',
    description: 'Full-canvas spreadsheet grid layout exportable directly to .csv.',
    category: 'Work',
    docKind: 'spreadsheet',
    title: 'Q4 Budget & KPI Matrix',
    pageSetup: {
      paperSize: 'a4',
      orientation: 'landscape',
      marginPreset: 'custom',
      margins: { top: 0, right: 0, bottom: 0, left: 0 },
      pageColor: '#FFFFFF',
      pageless: true,
    },
    content: buildFullSpreadsheetTable(
      ['Department', 'Lead', 'Allocated', 'Spent', 'Variance', 'Health', 'Q1 Target', 'Q2 Target', 'Quarter', 'Notes'],
      [
        {
          cells: ['Cloud & Platform', 'Raka M.', '$24,000', '$21,850', '+$2,150', 'On Track', '$25,000', '$26,000', 'Q4', 'Infra optimization'],
          colors: [undefined, undefined, undefined, undefined, undefined, '#ECFDF5'],
        },
        {
          cells: ['Design & Research', 'Dina S.', '$15,000', '$14,900', '+$100', 'Monitor', '$15,000', '$16,000', 'Q4', 'Usability testing'],
          colors: [undefined, undefined, undefined, undefined, undefined, '#FFFBEB'],
        },
        {
          cells: ['Core Engineering', 'Budi K.', '$38,000', '$34,200', '+$3,800', 'On Track', '$38,000', '$40,000', 'Q4', 'Release cycle'],
          colors: [undefined, undefined, undefined, undefined, undefined, '#ECFDF5'],
        },
      ]
    ),
  },
  {
    id: 'api-rfc',
    name: 'Technical API / RFC Spec',
    description: 'Pageless engineering spec with code blocks, schema contracts, and caveats.',
    category: 'Work',
    docKind: 'spec',
    title: 'RFC-014 — Document Sync Protocol',
    pageSetup: {
      pageless: true,
      pageColor: '#FFFFFF',
    },
    content: {
      type: 'doc',
      content: [
        { type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: 'RFC-014: Realtime Document Sync Protocol' }] },
        {
          type: 'callout',
          attrs: { variant: 'warning' },
          content: [{ type: 'paragraph', content: [{ type: 'text', marks: [{ type: 'bold' }], text: 'Status: ' }, { type: 'text', text: 'Draft for Engineering Review — Target v2.1' }] }],
        },
        { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: '1. Endpoint Contract' }] },
        {
          type: 'codeBlock',
          content: [{ type: 'text', text: 'POST /v2/documents/{id}/snapshots\nContent-Type: application/json\n\n{\n  "versionTag": "v2.1.0",\n  "author": "nadia@cakrawala.local"\n}' }],
        },
        { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: '2. Rollout Checklist' }] },
        {
          type: 'taskList',
          content: [
            { type: 'taskItem', attrs: { checked: true }, content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Define deterministic JSON AST schema' }] }] },
            { type: 'taskItem', attrs: { checked: false }, content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Benchmark 10k-word diff serialization' }] }] },
          ],
        },
      ],
    },
  },
  {
    id: 'resume',
    name: 'CV / Resume (ATS-Friendly)',
    description: 'Single-column ATS-compliant CV layout with tight margins and clear sections.',
    category: 'Personal',
    docKind: 'document',
    title: 'ATS Resume — Senior Software Engineer',
    pageSetup: { marginPreset: 'narrow', margins: { top: 0.6, right: 0.65, bottom: 0.6, left: 0.65 } },
    content: {
      type: 'doc',
      content: [
        { type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: 'Nadia Pratama' }] },
        {
          type: 'paragraph',
          content: [
            { type: 'text', marks: [{ type: 'textStyle', attrs: { color: '#374151', fontSize: '10pt' } }], text: 'Jakarta, Indonesia | nadia.pratama@example.com | +62 812-0000-0000 | linkedin.com/in/npratama' },
          ],
        },
        { type: 'horizontalRule' },
        { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'PROFESSIONAL SUMMARY' }] },
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: 'Senior Full-Stack Engineer with 7+ years of experience building scalable web applications, collaborative document workflows, and high-throughput TypeScript/Node.js systems serving 140K+ monthly active users.' },
          ],
        },
        { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'WORK EXPERIENCE' }] },
        {
          type: 'paragraph',
          content: [
            { type: 'text', marks: [{ type: 'bold' }], text: 'Staff Frontend Architect — Nusantara Cloud' },
            { type: 'text', marks: [{ type: 'textStyle', attrs: { color: '#4B5563' } }], text: ' | Jakarta (Jan 2023 – Present)' },
          ],
        },
        {
          type: 'bulletList',
          content: [
            { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Architected collaborative rich-text editing platform serving 140,000+ monthly active users with 99.95% uptime.' }] }] },
            { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Reduced PDF and DOCX export latency by 68% through deterministic AST streaming conversion.' }] }] },
          ],
        },
        { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'EDUCATION' }] },
        {
          type: 'paragraph',
          content: [
            { type: 'text', marks: [{ type: 'bold' }], text: 'B.Sc. in Computer Science — Institut Teknologi Bandung' },
            { type: 'text', marks: [{ type: 'textStyle', attrs: { color: '#4B5563' } }], text: ' (2015 – 2019)' },
          ],
        },
      ],
    },
  },
  {
    id: 'executive-proposal',
    name: 'Executive Brief (Warm Ivory)',
    description: 'Warm serif editorial brief on Ivory paper with scope table & sign-off.',
    category: 'Personal',
    docKind: 'document',
    title: 'Executive Partnership Brief',
    pageSetup: {
      paperSize: 'a4',
      orientation: 'portrait',
      marginPreset: 'wide',
      margins: { top: 1, right: 1.25, bottom: 1, left: 1.25 },
      pageColor: '#FAF8F5',
      pageless: false,
    },
    content: {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          attrs: { textAlign: 'right' },
          content: [{ type: 'text', marks: [{ type: 'textStyle', attrs: { fontFamily: 'Georgia, "Times New Roman", serif' } }], text: 'Jakarta, November 30, 2026' }],
        },
        {
          type: 'heading',
          attrs: { level: 1 },
          content: [{ type: 'text', marks: [{ type: 'textStyle', attrs: { fontFamily: 'Georgia, "Times New Roman", serif' } }], text: 'Executive Partnership Memorandum' }],
        },
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              marks: [{ type: 'textStyle', attrs: { fontFamily: 'Georgia, "Times New Roman", serif' } }],
              text: 'This brief formalizes the scope, quarterly deliverables, and governance cadence between both engineering teams for the upcoming fiscal year.',
            },
          ],
        },
        { type: 'horizontalRule' },
        {
          type: 'paragraph',
          content: [
            { type: 'text', marks: [{ type: 'textStyle', attrs: { fontFamily: 'Georgia, "Times New Roman", serif' } }, { type: 'bold' }], text: 'Approved by: Director of Engineering' },
          ],
        },
      ],
    },
  },
  STARTER_WELCOME_TEMPLATE,
];
