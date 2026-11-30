import React, { useMemo, useState } from 'react';
import {
  Copy,
  FileCode2,
  FilePlus2,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  ListPlus,
  Plus,
  Presentation,
  RotateCcw,
  Search,
  Sparkles,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { DOCUMENT_TEMPLATES } from '../data/templates';
import type { DocumentKind, DocumentRecord, DocumentTemplate, HeadingOutlineItem } from '../types/document';
import {
  DOCUMENT_SNIPPETS,
  searchAcrossDocuments,
  type DocumentSnippet,
} from '../utils/documentDiagnostics';
import { computeDocumentStats, formatRelativeTime } from '../utils/storage';
import type { ActivityView } from './ActivityBar';

export const WELCOME_TAB_ID = '__welcome__';

interface PrimarySidebarProps {
  isOpen: boolean;
  width: number;
  activeView: ActivityView;
  onClose: () => void;
  activeTabId: string;
  documents: DocumentRecord[];
  activeDocId: string;
  outline: HeadingOutlineItem[];
  activeHeadingId: string | null;
  onJumpToHeading: (pos: number) => void;
  onInsertToc: () => void;
  onInsertSnippet: (snippet: DocumentSnippet) => void;
  onPickTemplate: (tpl: DocumentTemplate) => void;
  onSelectDoc: (id: string) => void;
  onOpenSearchMatch: (docId: string, query: string) => void;
  onNewBlank: () => void;
  onOpenTemplates: () => void;
  onImportFile: () => void;
  onDuplicateDoc: (id: string) => void;
  onToggleStarDoc: (id: string) => void;
  onTrashDoc: (id: string) => void;
  onRestoreDoc: (id: string) => void;
  onDeleteForever: (id: string) => void;
  canEdit: boolean;
}

function highlightMatch(text: string, query: string): React.ReactNode {
  const q = query.trim();
  if (!q) return text;
  const idx = text.toLowerCase().indexOf(q.toLowerCase());
  if (idx === -1) return text;
  const before = text.slice(0, idx);
  const match = text.slice(idx, idx + q.length);
  const after = text.slice(idx + q.length);
  return (
    <>
      {before}
      <mark className="rounded-[2px] bg-[var(--ide-accent)]/25 px-0.5 text-[var(--ide-text)]">
        {match}
      </mark>
      {after}
    </>
  );
}

function renderDocIcon(kind: DocumentKind | undefined, isActive: boolean) {
  const cls = `h-3.5 w-3.5 shrink-0 ${
    isActive ? 'text-[var(--ide-accent)]' : 'text-[var(--ide-text-muted)]'
  }`;
  if (kind === 'presentation') return <Presentation className={cls} />;
  if (kind === 'spreadsheet') return <FileSpreadsheet className={cls} />;
  if (kind === 'spec') return <FileCode2 className={cls} />;
  return <FileText className={cls} />;
}

export const PrimarySidebar: React.FC<PrimarySidebarProps> = ({
  isOpen,
  width,
  activeView,
  onClose,
  activeTabId,
  documents,
  activeDocId,
  outline,
  activeHeadingId,
  onJumpToHeading,
  onInsertToc,
  onInsertSnippet,
  onPickTemplate,
  onSelectDoc,
  onOpenSearchMatch,
  onNewBlank,
  onOpenTemplates,
  onImportFile,
  onDuplicateDoc,
  onToggleStarDoc,
  onTrashDoc,
  onRestoreDoc,
  onDeleteForever,
  canEdit,
}) => {
  const [docFilter, setDocFilter] = useState<'all' | 'starred' | 'trash'>('all');
  const [explorerSearch, setExplorerSearch] = useState('');
  const [globalQuery, setGlobalQuery] = useState('');

  const filteredDocs = useMemo(() => {
    const q = explorerSearch.trim().toLowerCase();
    return documents
      .filter((d) => {
        if (docFilter === 'trash') return d.trashed;
        if (d.trashed) return false;
        if (docFilter === 'starred') return d.starred;
        return true;
      })
      .filter((d) => !q || d.title.toLowerCase().includes(q))
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }, [documents, docFilter, explorerSearch]);

  const globalMatches = useMemo(
    () => searchAcrossDocuments(documents, globalQuery),
    [documents, globalQuery]
  );

  const groupedMatches = useMemo(() => {
    const map = new Map<string, { docTitle: string; items: typeof globalMatches }>();
    for (const m of globalMatches) {
      const existing = map.get(m.docId);
      if (existing) existing.items.push(m);
      else map.set(m.docId, { docTitle: m.docTitle, items: [m] });
    }
    return Array.from(map.entries());
  }, [globalMatches]);

  if (!isOpen) return null;

  const viewTitles: Record<ActivityView, string> = {
    explorer: 'WORKSPACE DOCS',
    search: 'SEARCH WORKSPACE',
    outline: 'DOCUMENT OUTLINE',
    snippets: 'TEMPLATES',
  };

  return (
    <aside
      style={{ width: `${width}px` }}
      className="no-print flex shrink-0 flex-col border-r border-[var(--ide-border)] bg-[var(--ide-bg-sidebar)] select-none"
    >
      {/* Sidebar Header */}
      <div className="flex h-[34px] shrink-0 items-center justify-between border-b border-[var(--ide-border)] px-3">
        <span className="text-[10.5px] font-semibold tracking-[0.08em] text-[var(--ide-text-secondary)]">
          {viewTitles[activeView]}
        </span>
        <div className="flex items-center gap-0.5">
          {activeView === 'explorer' && (
            <>
              <button
                type="button"
                onClick={onNewBlank}
                title="New Blank Document"
                className="rounded p-1 text-[var(--ide-text-muted)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
              >
                <FilePlus2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={onImportFile}
                title="Import File (.docx, .md, .txt)"
                className="rounded p-1 text-[var(--ide-text-muted)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
              >
                <Upload className="h-3.5 w-3.5" />
              </button>
            </>
          )}
          <button
            type="button"
            onClick={onClose}
            title="Hide Sidebar"
            className="rounded p-1 text-[var(--ide-text-muted)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* View 1: Explorer (Single Clean Workspace List — No Duplicate Menus!) */}
      {activeView === 'explorer' && (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <div className="space-y-2 border-b border-[var(--ide-border)] p-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-[var(--ide-text-muted)]" />
              <input
                type="text"
                value={explorerSearch}
                onChange={(e) => setExplorerSearch(e.target.value)}
                placeholder="Filter documents…"
                className="h-7 w-full rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] pr-2 pl-7 text-[11.5px] text-[var(--ide-text)] outline-none placeholder:text-[var(--ide-text-muted)] focus:border-[var(--ide-accent)]"
              />
            </div>

            <div className="grid grid-cols-3 gap-0.5 rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] p-0.5 text-[10.5px] font-medium">
              {(['all', 'starred', 'trash'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setDocFilter(f)}
                  className={`rounded-[3px] py-0.5 capitalize transition ${
                    docFilter === f
                      ? 'bg-[var(--ide-bg-active)] text-[var(--ide-accent)]'
                      : 'text-[var(--ide-text-muted)] hover:text-[var(--ide-text)]'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 space-y-0.5 overflow-y-auto p-1.5">
            {filteredDocs.length === 0 ? (
              <div className="px-3 py-6 text-center text-[11.5px] text-[var(--ide-text-muted)]">
                No matching documents.
              </div>
            ) : (
              filteredDocs.map((d) => {
                const isActive = d.id === activeDocId && activeTabId !== WELCOME_TAB_ID;
                const words = computeDocumentStats(d.content).words;
                return (
                  <div
                    key={d.id}
                    className={`group flex items-center gap-1.5 rounded-[4px] px-2 py-1.5 transition ${
                      isActive
                        ? 'bg-[var(--ide-bg-active)] text-[var(--ide-text)]'
                        : 'text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]'
                    }`}
                  >
                    {renderDocIcon(d.docKind, isActive)}
                    <button
                      type="button"
                      onClick={() => !d.trashed && onSelectDoc(d.id)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="truncate text-[12px] font-medium leading-tight">
                        {d.title}
                      </div>
                      <div className="mt-0.5 font-mono text-[10px] text-[var(--ide-text-muted)]">
                        {words}w · {formatRelativeTime(d.updatedAt)}
                      </div>
                    </button>

                    {!d.trashed ? (
                      <div className="flex items-center gap-0.5 opacity-0 transition group-hover:opacity-100">
                        <button
                          type="button"
                          onClick={() => onToggleStarDoc(d.id)}
                          title={d.starred ? 'Unstar' : 'Star'}
                          className="rounded p-1 text-[var(--ide-text-muted)] hover:bg-[var(--ide-bg-elevated)] hover:text-amber-400"
                        >
                          <Star
                            className={`h-3 w-3 ${
                              d.starred ? 'fill-amber-400 text-amber-400' : ''
                            }`}
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDuplicateDoc(d.id)}
                          title="Duplicate"
                          className="rounded p-1 text-[var(--ide-text-muted)] hover:bg-[var(--ide-bg-elevated)] hover:text-[var(--ide-text)]"
                        >
                          <Copy className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onTrashDoc(d.id)}
                          title="Move to trash"
                          className="rounded p-1 text-[var(--ide-text-muted)] hover:bg-[var(--ide-bg-elevated)] hover:text-red-400"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => onRestoreDoc(d.id)}
                          title="Restore"
                          className="rounded p-1 text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-elevated)] hover:text-[var(--ide-accent)]"
                        >
                          <RotateCcw className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteForever(d.id)}
                          title="Delete permanently"
                          className="rounded p-1 text-[var(--ide-text-muted)] hover:bg-[var(--ide-bg-elevated)] hover:text-red-400"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* View 2: Global Search Across Workspace */}
      {activeView === 'search' && (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <div className="border-b border-[var(--ide-border)] p-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ide-text-muted)]" />
              <input
                autoFocus
                type="text"
                value={globalQuery}
                onChange={(e) => setGlobalQuery(e.target.value)}
                placeholder="Search across all documents…"
                className="h-7 w-full rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] pr-7 pl-8 text-[12px] text-[var(--ide-text)] outline-none placeholder:text-[var(--ide-text-muted)] focus:border-[var(--ide-accent)]"
              />
              {globalQuery && (
                <button
                  type="button"
                  onClick={() => setGlobalQuery('')}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-[var(--ide-text-muted)] hover:text-[var(--ide-text)]"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
            {globalQuery.trim() && (
              <div className="mt-1.5 font-mono text-[10.5px] text-[var(--ide-text-muted)]">
                {globalMatches.length} result{globalMatches.length === 1 ? '' : 's'} in{' '}
                {groupedMatches.length} doc{groupedMatches.length === 1 ? '' : 's'}
              </div>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-2">
            {!globalQuery.trim() ? (
              <div className="rounded border border-dashed border-[var(--ide-border)] p-4 text-center text-[11.5px] text-[var(--ide-text-muted)]">
                Type a phrase, keyword, or heading to search every document in your workspace.
              </div>
            ) : groupedMatches.length === 0 ? (
              <div className="p-4 text-center text-[11.5px] text-[var(--ide-text-muted)]">
                No matches found for “{globalQuery}”.
              </div>
            ) : (
              <div className="space-y-2.5">
                {groupedMatches.map(([docId, group]) => (
                  <div key={docId} className="space-y-0.5">
                    <div className="flex items-center justify-between px-1.5 py-0.5 text-[11px] font-semibold text-[var(--ide-text)]">
                      <span className="flex min-w-0 items-center gap-1.5 truncate">
                        <FolderOpen className="h-3 w-3 shrink-0 text-[var(--ide-accent)]" />
                        <span className="truncate">{group.docTitle}</span>
                      </span>
                      <span className="ml-2 rounded-full bg-[var(--ide-bg-elevated)] px-1.5 font-mono text-[10px] text-[var(--ide-text-muted)]">
                        {group.items.length}
                      </span>
                    </div>
                    {group.items.map((m, idx) => (
                      <button
                        key={`${docId}-${m.lineIndex}-${idx}`}
                        type="button"
                        onClick={() => onOpenSearchMatch(docId, globalQuery)}
                        className="block w-full rounded-[4px] px-2 py-1 text-left text-[11.5px] leading-snug text-[var(--ide-text-secondary)] transition hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
                      >
                        <div className="line-clamp-2">
                          {highlightMatch(m.lineText, globalQuery)}
                        </div>
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* View 3: Dedicated Document Outline */}
      {activeView === 'outline' && (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <div className="flex items-center justify-between border-b border-[var(--ide-border)] px-3 py-2">
            <span className="font-mono text-[10.5px] text-[var(--ide-text-muted)]">
              {outline.length} {outline.length === 1 ? 'section' : 'sections'}
            </span>
            <button
              type="button"
              disabled={!canEdit || outline.length === 0}
              onClick={onInsertToc}
              className="inline-flex items-center gap-1 rounded border border-[var(--ide-border)] bg-[var(--ide-bg-elevated)] px-2 py-0.5 text-[11px] font-medium text-[var(--ide-text-secondary)] hover:border-[var(--ide-accent)] hover:text-[var(--ide-text)] disabled:opacity-40"
            >
              <ListPlus className="h-3 w-3" />
              Insert TOC
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-2">
            {outline.length === 0 ? (
              <div className="rounded border border-dashed border-[var(--ide-border)] p-4 text-center text-[11.5px] text-[var(--ide-text-muted)]">
                Add headings (<code className="font-mono">H1</code>–<code className="font-mono">H4</code>) to build a live structural tree.
              </div>
            ) : (
              <ul className="space-y-0.5">
                {outline.map((item) => {
                  const active = item.id === activeHeadingId;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => onJumpToHeading(item.pos)}
                        style={{ paddingLeft: `${Math.max(0, item.level - 1) * 12 + 8}px` }}
                        className={`flex w-full items-center gap-2 rounded-[4px] py-1.5 pr-2 text-left text-[12px] transition ${
                          active
                            ? 'bg-[var(--ide-bg-active)] text-[var(--ide-accent)] font-medium'
                            : 'text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]'
                        }`}
                        title={item.text}
                      >
                        <span
                          className={`shrink-0 rounded px-1 font-mono text-[9.5px] ${
                            active
                              ? 'bg-[var(--ide-accent)]/20 text-[var(--ide-accent)]'
                              : 'bg-[var(--ide-bg-elevated)] text-[var(--ide-text-muted)]'
                          }`}
                        >
                          H{item.level}
                        </span>
                        <span
                          className={`truncate ${
                            item.level === 1 ? 'font-semibold text-[var(--ide-text)]' : ''
                          }`}
                        >
                          {item.text}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* View 4: Snippets & Templates */}
      {activeView === 'snippets' && (
        <div className="flex-1 space-y-4 overflow-y-auto p-2.5">
          <div>
            <div className="mb-1.5 flex items-center justify-between px-1">
              <span className="text-[10.5px] font-semibold tracking-[0.06em] text-[var(--ide-text-muted)]">
                INSERT BLOCK SNIPPETS
              </span>
            </div>
            <div className="space-y-1">
              {DOCUMENT_SNIPPETS.map((sn) => (
                <button
                  key={sn.id}
                  type="button"
                  disabled={!canEdit}
                  onClick={() => onInsertSnippet(sn)}
                  className="group flex w-full items-start gap-2 rounded-[5px] border border-[var(--ide-border)] bg-[var(--ide-bg-elevated)]/60 p-2 text-left transition hover:border-[var(--ide-accent)]/60 hover:bg-[var(--ide-bg-elevated)] disabled:opacity-40"
                >
                  <Plus className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--ide-accent)]" />
                  <div className="min-w-0">
                    <div className="text-[11.5px] font-semibold text-[var(--ide-text)]">
                      {sn.name}
                    </div>
                    <div className="mt-0.5 text-[10.5px] leading-snug text-[var(--ide-text-muted)]">
                      {sn.description}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-[var(--ide-border)] pt-3">
            <div className="mb-1.5 flex items-center justify-between px-1">
              <span className="text-[10.5px] font-semibold tracking-[0.06em] text-[var(--ide-text-muted)]">
                TEMPLATES & AI
              </span>
              <button
                type="button"
                onClick={onOpenTemplates}
                className="text-[10.5px] text-[var(--ide-accent)] hover:underline"
              >
                Gallery
              </button>
            </div>
            <div className="space-y-1">
              {DOCUMENT_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => onPickTemplate(tpl)}
                  className="flex w-full items-center justify-between rounded-[4px] border border-transparent px-2 py-1.5 text-left text-[11.5px] text-[var(--ide-text-secondary)] transition hover:border-[var(--ide-border)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
                >
                  <span className="flex min-w-0 items-center gap-1.5">
                    {tpl.id === 'blank' ? (
                      <FilePlus2 className="h-3.5 w-3.5 shrink-0 text-[var(--ide-text-muted)]" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5 shrink-0 text-[var(--ide-accent)]" />
                    )}
                    <span className="truncate font-medium text-[var(--ide-text)]">{tpl.name}</span>
                  </span>
                  <span className="ml-2 shrink-0 font-mono text-[9.5px] text-[var(--ide-text-muted)]">
                    {tpl.category}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </aside>
  );
};
