import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CornerDownLeft,
  FilePlus2,
  FileSpreadsheet,
  FileText,
  Hash,
  Presentation,
  ScanLine,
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
  onOpenScanner?: () => void;
  onOpenDoc: (id: string) => void;
  onJumpToHeading: (pos: number) => void;
  onClose: () => void;
}

type FormatGroupKey = 'document' | 'presentation' | 'spreadsheet';
type ScopeTab = 'all' | FormatGroupKey;

interface FormatCreateOption {
  id: string;
  kind: DocumentKind | 'scan';
  group: FormatGroupKey;
  label: string;
  meta: string;
  badge: string;
  keywords: string;
}

const FORMAT_OPTIONS: FormatCreateOption[] = [
  {
    id: 'create-document',
    kind: 'document',
    group: 'document',
    label: 'New Word Document (.docx)',
    meta: 'Dokumen teks standar A4 & surat/laporan',
    badge: 'CREATE',
    keywords: 'create new word doc docx document surat laporan dokumen',
  },
  {
    id: 'create-presentation',
    kind: 'presentation',
    group: 'presentation',
    label: 'New PowerPoint Presentation (.pptx)',
    meta: 'Deck presentasi widescreen 16:9 multi-slide',
    badge: 'CREATE',
    keywords: 'create new powerpoint ppt pptx slides presentation deck presentasi slide',
  },
  {
    id: 'create-spreadsheet',
    kind: 'spreadsheet',
    group: 'spreadsheet',
    label: 'New Spreadsheet / Data Grid (.csv)',
    meta: 'Tabel grid kolom & rumus finansial',
    badge: 'CREATE',
    keywords: 'create new excel spreadsheet sheet table grid csv data tabel spreedsheet',
  },
  {
    id: 'create-scan',
    kind: 'scan',
    group: 'document',
    label: 'Scan Dokumen (Alat Scanner)',
    meta: 'Pindai dokumen fisik menggunakan alat scanner atau kamera perangkat',
    badge: 'SCANNER',
    keywords: 'scan scanner pindai kamera wia foto dokumen fisik',
  },
];

type PaletteEntry =
  | { kind: 'create'; id: string; group: FormatGroupKey; opt: FormatCreateOption }
  | {
      kind: 'doc';
      id: string;
      group: FormatGroupKey;
      label: string;
      meta: string;
      docId: string;
      docKind?: DocumentKind;
    }
  | { kind: 'heading'; id: string; label: string; level: number; pos: number }
  | { kind: 'cmd'; id: string; item: CommandItem };

const HISTORY_SECTIONS: { key: FormatGroupKey; title: string }[] = [
  { key: 'document', title: 'History Dokumen' },
  { key: 'presentation', title: 'History Slide' },
  { key: 'spreadsheet', title: 'History Spreadsheet' },
];

function resolveGroup(kind?: DocumentKind): FormatGroupKey {
  if (kind === 'presentation') return 'presentation';
  if (kind === 'spreadsheet') return 'spreadsheet';
  return 'document';
}

function buildDocMeta(doc: DocumentRecord): string {
  const rel = formatRelativeTime(doc.updatedAt);
  if (doc.docKind === 'presentation') {
    return `Slide ${doc.presentationMeta?.aspectRatio || '16:9'} · ${rel}`;
  }
  if (doc.docKind === 'spreadsheet') {
    const cols = doc.spreadsheet?.colCount ?? 12;
    const rows = doc.spreadsheet?.rowCount ?? 38;
    return `Spreadsheet ${cols}×${rows} · ${rel}`;
  }
  if (doc.docKind === 'spec') {
    return `Spec · Pageless · ${rel}`;
  }
  return `Dokumen · ${doc.pageSetup.paperSize.toUpperCase()} · ${rel}`;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  initialPrefix = '',
  items,
  documents,
  outline,
  onCreateFormat,
  onOpenScanner,
  onOpenDoc,
  onJumpToHeading,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const [paletteMode, setPaletteMode] = useState<'search' | 'command' | 'heading'>('search');
  const [scopeTab, setScopeTab] = useState<ScopeTab>('all');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setPaletteMode(
      initialPrefix === '>' ? 'command' : initialPrefix === '@' ? 'heading' : 'search'
    );
    setScopeTab('all');
    setQuery('');
    setSelectedIndex(0);
    const tid = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 15);
    return () => window.clearTimeout(tid);
  }, [isOpen, initialPrefix]);

  const deduplicatedCommands = useMemo(() => {
    const seen = new Set<string>();
    return items.filter((item) => {
      if (item.disabled) return false;
      const key = `${item.category}:${item.label.trim().toLowerCase()}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [items]);

  const entries: PaletteEntry[] = useMemo(() => {
    const q = query.trim().toLowerCase();

    if (paletteMode === 'command') {
      return deduplicatedCommands
        .filter((item) => {
          if (!q) return true;
          return `${item.label} ${item.category} ${item.keywords || ''}`.toLowerCase().includes(q);
        })
        .slice(0, 24)
        .map((item) => ({ kind: 'cmd', id: `cmd-${item.id}`, item }));
    }

    if (paletteMode === 'heading') {
      return outline
        .filter((h) => !q || h.text.toLowerCase().includes(q))
        .slice(0, 24)
        .map((h) => ({
          kind: 'heading',
          id: `hdr-${h.id}`,
          label: h.text,
          level: h.level,
          pos: h.pos,
        }));
    }

    const activeGroups =
      scopeTab === 'all' ? (['document', 'presentation', 'spreadsheet'] as FormatGroupKey[]) : [scopeTab];

    // Top block: Create New (Dokumen, Slide, Spreadsheet) & Scan Dokumen
    const createEntries: PaletteEntry[] = FORMAT_OPTIONS.filter((opt) =>
      activeGroups.includes(opt.group)
    )
      .filter((opt) => !q || `${opt.label} ${opt.meta} ${opt.keywords}`.toLowerCase().includes(q))
      .map((opt) => ({
        kind: 'create' as const,
        id: opt.id,
        group: opt.group,
        opt,
      }));

    // Bottom block: Separated History File per format
    const docEntries: PaletteEntry[] = [];
    for (const grp of activeGroups) {
      const groupDocs = documents
        .filter((d) => !d.trashed && resolveGroup(d.docKind) === grp)
        .filter((d) => !q || d.title.toLowerCase().includes(q))
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
        .slice(0, q ? 8 : 5)
        .map((d) => ({
          kind: 'doc' as const,
          id: `doc-${d.id}`,
          group: grp,
          label: d.title,
          meta: buildDocMeta(d),
          docId: d.id,
          docKind: d.docKind,
        }));

      docEntries.push(...groupDocs);
    }

    const result: PaletteEntry[] = [...createEntries, ...docEntries];

    if (q) {
      const cmdMatches = deduplicatedCommands
        .filter((item) =>
          `${item.label} ${item.category} ${item.keywords || ''}`.toLowerCase().includes(q)
        )
        .slice(0, 5)
        .map((item) => ({ kind: 'cmd' as const, id: `cmd-${item.id}`, item }));
      result.push(...cmdMatches);
    }

    return result;
  }, [paletteMode, query, scopeTab, deduplicatedCommands, outline, documents]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query, paletteMode, scopeTab]);

  if (!isOpen) return null;

  const execute = (entry: PaletteEntry | undefined) => {
    if (!entry) return;
    onClose();
    window.setTimeout(() => {
      if (entry.kind === 'create') {
        if (entry.opt.kind === 'scan') onOpenScanner?.();
        else onCreateFormat(entry.opt.kind);
      } else if (entry.kind === 'doc') onOpenDoc(entry.docId);
      else if (entry.kind === 'heading') onJumpToHeading(entry.pos);
      else if (!entry.item.disabled) entry.item.run();
    }, 10);
  };

  const renderFormatIcon = (kind?: DocumentKind | 'scan', isCreate = false) => {
    if (kind === 'scan') return <ScanLine className="h-3.5 w-3.5 shrink-0 text-sky-400" />;
    if (kind === 'presentation') return <Presentation className="h-3.5 w-3.5 shrink-0 text-amber-400" />;
    if (kind === 'spreadsheet') return <FileSpreadsheet className="h-3.5 w-3.5 shrink-0 text-emerald-400" />;
    return isCreate ? (
      <FilePlus2 className="h-3.5 w-3.5 shrink-0 text-[var(--ide-accent)]" />
    ) : (
      <FileText className="h-3.5 w-3.5 shrink-0 text-[var(--ide-accent)]" />
    );
  };

  const renderEntryRow = (entry: PaletteEntry, idx: number) => {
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
            renderFormatIcon(entry.opt.kind, true)
          ) : entry.kind === 'doc' ? (
            renderFormatIcon(entry.docKind, false)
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
                ? entry.opt.meta
                : entry.kind === 'doc'
                ? entry.meta
                : entry.kind === 'heading'
                ? 'Lompat ke heading'
                : entry.item.category}
            </div>
          </div>
        </div>

        <div className="ml-3 flex shrink-0 items-center gap-2">
          {entry.kind === 'create' && (
            <span className="rounded border border-[var(--ide-border)] bg-[var(--ide-bg-shell)] px-1.5 py-0.5 font-mono text-[9.5px] text-[var(--ide-text-muted)] uppercase">
              {entry.opt.badge}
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
  };

  const renderSeparatedGroups = () => {
    const groupsToShow =
      scopeTab === 'all' ? HISTORY_SECTIONS : HISTORY_SECTIONS.filter((g) => g.key === scopeTab);
    const createEntries = entries.filter((e) => e.kind === 'create');
    const hasAnyDoc = groupsToShow.some((grp) =>
      entries.some((e) => e.kind === 'doc' && e.group === grp.key)
    );
    const cmdEntries = entries.filter((e) => e.kind === 'cmd');

    return (
      <div className="space-y-3 p-2.5">
        {createEntries.length > 0 && (
          <section
            data-testid="palette-section-create"
            className="overflow-hidden rounded-md border border-[var(--ide-border)] bg-[var(--ide-bg-panel)]"
          >
            <div className="flex items-center justify-between border-b border-[var(--ide-border)] bg-[var(--ide-bg-shell)] px-3 py-1.5">
              <span className="font-mono text-[10px] font-semibold tracking-wider text-[var(--ide-accent)] uppercase">
                Buat Baru &amp; Scan Dokumen
              </span>
              <span className="font-mono text-[9.5px] text-[var(--ide-text-muted)]">
                {createEntries.length} opsi
              </span>
            </div>
            <div className="divide-y divide-[var(--ide-border)]/40">
              {createEntries.map((entry) => {
                const globalIdx = entries.indexOf(entry);
                return renderEntryRow(entry, globalIdx);
              })}
            </div>
          </section>
        )}

        {hasAnyDoc && (
          <div className="space-y-2 border-t border-[var(--ide-border)] pt-2.5">
            <div className="px-1 font-mono text-[10px] font-semibold tracking-wider text-[var(--ide-text-muted)] uppercase">
              History File
            </div>
            {groupsToShow.map((grp) => {
              const docGroupEntries = entries.filter(
                (e) => e.kind === 'doc' && e.group === grp.key
              );
              if (docGroupEntries.length === 0) return null;
              return (
                <section
                  key={grp.key}
                  data-testid={`palette-section-${grp.key}`}
                  className="overflow-hidden rounded-md border border-[var(--ide-border)] bg-[var(--ide-bg-panel)]"
                >
                  <div className="flex items-center justify-between border-b border-[var(--ide-border)] bg-[var(--ide-bg-shell)] px-3 py-1.5">
                    <span className="font-mono text-[10px] font-semibold tracking-wider text-[var(--ide-text-muted)] uppercase">
                      {grp.title}
                    </span>
                    <span className="font-mono text-[9.5px] text-[var(--ide-text-muted)]">
                      {docGroupEntries.length} file
                    </span>
                  </div>
                  <div className="divide-y divide-[var(--ide-border)]/40">
                    {docGroupEntries.map((entry) => {
                      const globalIdx = entries.indexOf(entry);
                      return renderEntryRow(entry, globalIdx);
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        )}

        {cmdEntries.length > 0 && (
          <section className="overflow-hidden rounded-md border border-[var(--ide-border)] bg-[var(--ide-bg-panel)]">
            <div className="border-b border-[var(--ide-border)] bg-[var(--ide-bg-shell)] px-3 py-1.5 font-mono text-[10px] font-semibold tracking-wider text-[var(--ide-text-muted)] uppercase">
              Perintah Terkait
            </div>
            <div>
              {cmdEntries.map((entry) => {
                const globalIdx = entries.indexOf(entry);
                return renderEntryRow(entry, globalIdx);
              })}
            </div>
          </section>
        )}
      </div>
    );
  };

  return (
    <div
      data-testid="command-palette-overlay"
      className="no-print fixed inset-0 z-50 flex items-start justify-center bg-black/45 px-4 pt-12"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl overflow-hidden rounded-lg border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] shadow-2xl">
        <div className="flex items-center gap-2 border-b border-[var(--ide-border)] px-3 py-2.5">
          {paletteMode === 'command' ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded bg-[var(--ide-accent)]/15 px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-[var(--ide-accent)]">
              <Terminal className="h-3 w-3" />
              Perintah
            </span>
          ) : paletteMode === 'heading' ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded bg-[var(--ide-accent)]/15 px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-[var(--ide-accent)]">
              <Hash className="h-3 w-3" />
              Heading
            </span>
          ) : (
            <Search className="h-4 w-4 shrink-0 text-[var(--ide-accent)]" />
          )}

          <input
            ref={inputRef}
            type="text"
            data-testid="command-palette-input"
            value={query}
            onChange={(e) => {
              const val = e.target.value;
              if (paletteMode === 'search' && val.startsWith('>')) {
                setPaletteMode('command');
                setQuery(val.slice(1));
                return;
              }
              if (paletteMode === 'search' && val.startsWith('@')) {
                setPaletteMode('heading');
                setQuery(val.slice(1));
                return;
              }
              setQuery(val);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault();
                onClose();
              } else if (e.key === 'Backspace' && !query && paletteMode !== 'search') {
                e.preventDefault();
                setPaletteMode('search');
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
            placeholder={
              paletteMode === 'command'
                ? 'Ketik perintah (Print, Export, Inspector, Find…)'
                : paletteMode === 'heading'
                  ? 'Cari heading dalam dokumen…'
                  : 'Cari....'
            }
            className="flex-1 bg-transparent text-[13px] text-[var(--ide-text)] outline-none placeholder:text-[var(--ide-text-muted)]"
          />

          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="rounded p-1 text-[var(--ide-text-muted)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Category Filter Tabs when in Create/Open mode */}
        {paletteMode === 'search' && (
          <div className="flex items-center gap-1 border-b border-[var(--ide-border)] bg-[var(--ide-bg-shell)] px-3 py-1.5 text-[11px]">
            {(
              [
                { id: 'all', label: 'Semua' },
                { id: 'document', label: 'Dokumen' },
                { id: 'presentation', label: 'Slide' },
                { id: 'spreadsheet', label: 'Spreadsheet' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                data-testid={`palette-tab-${tab.id}`}
                onClick={() => setScopeTab(tab.id)}
                className={`rounded px-2.5 py-0.5 font-medium transition ${
                  scopeTab === tab.id
                    ? 'bg-[var(--ide-accent)] text-white'
                    : 'text-[var(--ide-text-muted)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}

        <div className="max-h-[420px] overflow-y-auto">
          {entries.length === 0 ? (
            <div className="px-4 py-8 text-center text-[12px] text-[var(--ide-text-muted)]">
              Tidak ditemukan format, file, heading, atau perintah yang cocok.
            </div>
          ) : paletteMode === 'search' ? (
            renderSeparatedGroups()
          ) : (
            <div className="py-1">{entries.map((entry, idx) => renderEntryRow(entry, idx))}</div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[var(--ide-border)] bg-[var(--ide-bg-shell)] px-3 py-1.5 font-mono text-[10.5px] text-[var(--ide-text-muted)]">
          <span>↑↓ navigasi · Enter pilih · Esc tutup</span>
          <span>Ctrl+P dokumen/slide/sheet · Ctrl+Shift+P perintah</span>
        </div>
      </div>
    </div>
  );
};
