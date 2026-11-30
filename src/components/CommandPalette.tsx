import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CornerDownLeft,
  FileCode2,
  FilePlus2,
  FileSpreadsheet,
  FileText,
  Hash,
  Presentation,
  Search,
  Terminal,
  X,
} from 'lucide-react';
import type { DocumentKind, DocumentRecord, HeadingOutlineItem } from '../types/document';
import { formatRelativeTime } from '../utils/storage';

export interface CommandItem {
  id: string;
  label: string;
  category: string;
  keywords?: string;
  shortcut?: string;
  disabled?: boolean;
  run: () => void;
}

interface CommandPaletteProps {
  isOpen: boolean;
  initialPrefix?: '' | '>' | '@';
  items: CommandItem[];
  documents: DocumentRecord[];
  outline: HeadingOutlineItem[];
  onCreateFormat: (kind: DocumentKind) => void;
  onOpenDoc: (id: string) => void;
  onJumpToHeading: (pos: number) => void;
  onClose: () => void;
}

interface FormatCreateOption {
  kind: DocumentKind;
  label: string;
  meta: string;
  keywords: string;
}

const FORMAT_OPTIONS: FormatCreateOption[] = [
  {
    kind: 'document',
    label: 'New Word Document (.docx)',
    meta: 'Standard A4 rich-text document & report layout',
    keywords: 'create new word doc docx document surat laporan',
  },
  {
    kind: 'presentation',
    label: 'New PowerPoint Presentation (.pptx)',
    meta: '16:9 Widescreen multi-slide deck with slide breaks',
    keywords: 'create new powerpoint ppt pptx slides presentation deck presentasi',
  },
  {
    kind: 'spreadsheet',
    label: 'New Spreadsheet / Data Grid (.csv)',
    meta: 'Landscape multi-column data grid & financial matrix',
    keywords: 'create new excel spreadsheet sheet table grid csv data tabel',
  },
  {
    kind: 'spec',
    label: 'New Technical Spec / Markdown (.md)',
    meta: 'Pageless developer documentation & code blocks',
    keywords: 'create new markdown md spec rfc code documentation teknis',
  },
];

type PaletteEntry =
  | { kind: 'create'; id: string; opt: FormatCreateOption }
  | { kind: 'doc'; id: string; label: string; meta: string; docId: string; docKind?: DocumentKind }
  | { kind: 'heading'; id: string; label: string; level: number; pos: number }
  | { kind: 'cmd'; id: string; item: CommandItem };

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  initialPrefix = '',
  items,
  documents,
  outline,
  onCreateFormat,
  onOpenDoc,
  onJumpToHeading,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery(initialPrefix);
      setSelectedIndex(0);
      setTimeout(() => {
        inputRef.current?.focus();
        const len = initialPrefix.length;
        inputRef.current?.setSelectionRange(len, len);
      }, 15);
    }
  }, [isOpen, initialPrefix]);

  const entries: PaletteEntry[] = useMemo(() => {
    const raw = query;
    const trimmed = raw.trim();

    if (trimmed.startsWith('>')) {
      const q = trimmed.slice(1).trim().toLowerCase();
      return items
        .filter((item) => !item.disabled)
        .filter((item) => {
          if (!q) return true;
          return `${item.label} ${item.category} ${item.keywords || ''}`
            .toLowerCase()
            .includes(q);
        })
        .slice(0, 18)
        .map((item) => ({ kind: 'cmd', id: `cmd-${item.id}`, item }));
    }

    if (trimmed.startsWith('@')) {
      const q = trimmed.slice(1).trim().toLowerCase();
      return outline
        .filter((h) => !q || h.text.toLowerCase().includes(q))
        .slice(0, 20)
        .map((h) => ({
          kind: 'heading',
          id: `hdr-${h.id}`,
          label: h.text,
          level: h.level,
          pos: h.pos,
        }));
    }

    const q = trimmed.toLowerCase();

    const formatMatches: PaletteEntry[] = FORMAT_OPTIONS.filter((opt) => {
      if (!q) return true;
      return `${opt.label} ${opt.meta} ${opt.keywords}`.toLowerCase().includes(q);
    }).map((opt) => ({
      kind: 'create',
      id: `create-${opt.kind}`,
      opt,
    }));

    const docMatches: PaletteEntry[] = documents
      .filter((d) => !d.trashed)
      .filter((d) => !q || d.title.toLowerCase().includes(q))
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, q ? 6 : 5)
      .map((d) => ({
        kind: 'doc',
        id: `doc-${d.id}`,
        label: d.title,
        meta: `${d.pageSetup.paperSize.toUpperCase()} · ${formatRelativeTime(d.updatedAt)}`,
        docId: d.id,
        docKind: d.docKind,
      }));

    const cmdMatches: PaletteEntry[] = q
      ? items
          .filter((item) => !item.disabled)
          .filter((item) =>
            `${item.label} ${item.category} ${item.keywords || ''}`
              .toLowerCase()
              .includes(q)
          )
          .slice(0, 6)
          .map((item) => ({ kind: 'cmd', id: `cmd-${item.id}`, item }))
      : [];

    return [...formatMatches, ...docMatches, ...cmdMatches];
  }, [query, items, documents, outline]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  if (!isOpen) return null;

  const execute = (entry: PaletteEntry | undefined) => {
    if (!entry) return;
    onClose();
    setTimeout(() => {
      if (entry.kind === 'create') onCreateFormat(entry.opt.kind);
      else if (entry.kind === 'doc') onOpenDoc(entry.docId);
      else if (entry.kind === 'heading') onJumpToHeading(entry.pos);
      else if (!entry.item.disabled) entry.item.run();
    }, 10);
  };

  const renderFormatIcon = (kind?: DocumentKind) => {
    if (kind === 'presentation') return <Presentation className="h-3.5 w-3.5 shrink-0 text-amber-400" />;
    if (kind === 'spreadsheet') return <FileSpreadsheet className="h-3.5 w-3.5 shrink-0 text-emerald-400" />;
    if (kind === 'spec') return <FileCode2 className="h-3.5 w-3.5 shrink-0 text-sky-400" />;
    return <FilePlus2 className="h-3.5 w-3.5 shrink-0 text-[var(--ide-accent)]" />;
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-start justify-center bg-black/45 px-4 pt-12"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl overflow-hidden rounded-lg border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] shadow-2xl">
        <div className="flex items-center gap-2 border-b border-[var(--ide-border)] px-3 py-2.5">
          {query.trim().startsWith('>') ? (
            <Terminal className="h-4 w-4 shrink-0 text-[var(--ide-accent)]" />
          ) : query.trim().startsWith('@') ? (
            <Hash className="h-4 w-4 shrink-0 text-[var(--ide-accent)]" />
          ) : (
            <Search className="h-4 w-4 shrink-0 text-[var(--ide-accent)]" />
          )}
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault();
                onClose();
              } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                setSelectedIndex((i) => (entries.length > 0 ? (i + 1) % entries.length : 0));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setSelectedIndex((i) =>
                  entries.length > 0 ? (i - 1 + entries.length) % entries.length : 0
                );
              } else if (e.key === 'Enter') {
                e.preventDefault();
                execute(entries[selectedIndex]);
              }
            }}
            placeholder="Create PowerPoint / Word / Sheet, open docs, > commands, @ headings…"
            className="flex-1 bg-transparent text-[13px] text-[var(--ide-text)] outline-none placeholder:text-[var(--ide-text-muted)]"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-[var(--ide-text-muted)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto py-1">
          {entries.length === 0 ? (
            <div className="px-4 py-8 text-center text-[12px] text-[var(--ide-text-muted)]">
              No matching format, document, heading, or command found.
            </div>
          ) : (
            entries.map((entry, idx) => {
              const active = idx === selectedIndex;
              return (
                <button
                  key={entry.id}
                  type="button"
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={() => execute(entry)}
                  className={`flex w-full items-center justify-between px-3 py-2 text-left transition ${
                    active
                      ? 'bg-[var(--ide-bg-active)] text-[var(--ide-text)]'
                      : 'text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)]'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    {entry.kind === 'create' ? (
                      renderFormatIcon(entry.opt.kind)
                    ) : entry.kind === 'doc' ? (
                      <FileText className="h-3.5 w-3.5 shrink-0 text-[var(--ide-accent)]" />
                    ) : entry.kind === 'heading' ? (
                      <span className="shrink-0 rounded bg-[var(--ide-bg-shell)] px-1 font-mono text-[10px] text-[var(--ide-accent)]">
                        H{entry.level}
                      </span>
                    ) : (
                      <Terminal className="h-3.5 w-3.5 shrink-0 text-[var(--ide-text-muted)]" />
                    )}

                    <div className="min-w-0">
                      <div className="truncate text-[12.5px] font-medium text-[var(--ide-text)]">
                        {entry.kind === 'create'
                          ? entry.opt.label
                          : entry.kind === 'cmd'
                          ? entry.item.label
                          : entry.label}
                      </div>
                      <div className="text-[10.5px] text-[var(--ide-text-muted)]">
                        {entry.kind === 'create'
                          ? `Create Format · ${entry.opt.meta}`
                          : entry.kind === 'doc'
                          ? `Open Document · ${entry.meta}`
                          : entry.kind === 'heading'
                          ? 'Go to heading'
                          : entry.item.category}
                      </div>
                    </div>
                  </div>

                  <div className="ml-3 flex shrink-0 items-center gap-2">
                    {entry.kind === 'create' && (
                      <span className="rounded border border-[var(--ide-border)] bg-[var(--ide-bg-shell)] px-1.5 py-0.5 font-mono text-[9.5px] text-[var(--ide-text-muted)] uppercase">
                        Create
                      </span>
                    )}
                    {entry.kind === 'cmd' && entry.item.shortcut && (
                      <kbd className="rounded border border-[var(--ide-kbd-border)] bg-[var(--ide-kbd-bg)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--ide-text-secondary)]">
                        {entry.item.shortcut}
                      </kbd>
                    )}
                    {active && <CornerDownLeft className="h-3.5 w-3.5 text-[var(--ide-accent)]" />}
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[var(--ide-border)] bg-[var(--ide-bg-shell)] px-3 py-1.5 font-mono text-[10.5px] text-[var(--ide-text-muted)]">
          <span>↑↓ navigate · Enter select · Esc close</span>
          <span>Ctrl+P create/open · &gt; commands · @ headings</span>
        </div>
      </div>
    </div>
  );
};
