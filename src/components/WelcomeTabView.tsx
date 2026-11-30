import React, { useMemo, useState } from 'react';
import {
  Clock,
  Copy,
  FilePlus2,
  FileText,
  History,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Star,
  Terminal,
  Trash2,
  Upload,
} from 'lucide-react';
import { DOCUMENT_TEMPLATES } from '../data/templates';
import type { DocumentRecord, DocumentTemplate } from '../types/document';
import { computeDocumentStats, formatRelativeTime } from '../utils/storage';

interface WelcomeTabViewProps {
  documents: DocumentRecord[];
  onCreateFromTemplate: (template: DocumentTemplate) => void;
  onOpenDoc: (id: string) => void;
  onRestoreVersionAndOpen: (docId: string, versionId: string) => void;
  onImportFile: () => void;
  onDuplicateDoc: (id: string) => void;
  onToggleStarDoc: (id: string) => void;
  onTrashDoc: (id: string) => void;
  onRestoreDoc: (id: string) => void;
  onDeleteForever: (id: string) => void;
  onOpenCommandPalette: () => void;
  onOpenBottomPanel: () => void;
}

const TemplateMiniPreview: React.FC<{ templateId: string }> = ({ templateId }) => {
  if (templateId === 'blank') {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[var(--ide-bg-input)]">
        <Plus className="h-5 w-5 text-[var(--ide-accent)]" />
      </div>
    );
  }
  if (templateId === 'pitch-deck') {
    return (
      <div className="flex h-full w-full flex-col justify-center gap-1 bg-slate-900 p-1.5">
        <div className="aspect-[16/9] w-full rounded-[2px] border border-amber-400/40 bg-slate-800 p-1.5">
          <div className="h-1.5 w-3/4 rounded-[1px] bg-amber-400" />
          <div className="mt-1 h-1 w-1/2 rounded-[1px] bg-slate-400" />
          <div className="mt-1.5 h-1 w-2/3 rounded-[1px] bg-slate-500" />
        </div>
      </div>
    );
  }
  if (templateId === 'budget-sheet') {
    return (
      <div className="flex h-full w-full flex-col justify-center bg-[var(--ide-bg-input)] p-1.5">
        <div className="grid grid-cols-3 gap-0.5 border border-emerald-500/40 p-0.5">
          <div className="h-2 bg-emerald-500/30" />
          <div className="h-2 bg-emerald-500/30" />
          <div className="h-2 bg-emerald-500/30" />
          <div className="h-2 bg-[var(--ide-border)]/50" />
          <div className="h-2 bg-[var(--ide-border)]/50" />
          <div className="h-2 bg-emerald-500/20" />
          <div className="h-2 bg-[var(--ide-border)]/50" />
          <div className="h-2 bg-[var(--ide-border)]/50" />
          <div className="h-2 bg-amber-500/20" />
        </div>
      </div>
    );
  }
  if (templateId === 'api-rfc') {
    return (
      <div className="flex h-full w-full flex-col gap-1 bg-[var(--ide-bg-input)] p-2">
        <div className="h-1.5 w-2/3 rounded-[1px] bg-sky-400" />
        <div className="rounded-[2px] border border-[var(--ide-border)] bg-[var(--ide-bg-shell)] p-1 font-mono">
          <div className="h-1 w-4/5 rounded-[1px] bg-sky-400/70" />
          <div className="mt-1 h-1 w-3/5 rounded-[1px] bg-[var(--ide-text-muted)]/45" />
        </div>
        <div className="h-1 w-full rounded-[1px] bg-[var(--ide-text-muted)]/30" />
      </div>
    );
  }
  if (templateId === 'executive-proposal') {
    return (
      <div className="flex h-full w-full flex-col gap-1 bg-[#FAF8F5] p-2">
        <div className="ml-auto h-1 w-1/3 rounded-[1px] bg-slate-400" />
        <div className="mt-1 h-1.5 w-4/5 rounded-[1px] bg-slate-800" />
        <div className="h-1 w-full rounded-[1px] bg-slate-300" />
        <div className="h-1 w-5/6 rounded-[1px] bg-slate-300" />
        <div className="mt-auto h-px w-full bg-slate-300" />
      </div>
    );
  }
  if (templateId === 'resume') {
    return (
      <div className="flex h-full w-full flex-col gap-1 bg-[var(--ide-bg-input)] p-2">
        <div className="h-2 w-2/3 rounded-[1px] bg-[var(--ide-text)]/75" />
        <div className="h-1 w-4/5 rounded-[1px] bg-[var(--ide-text-muted)]/40" />
        <div className="my-0.5 h-px w-full bg-[var(--ide-border)]" />
        <div className="h-1 w-1/3 rounded-[1px] bg-[var(--ide-accent)]" />
        <div className="h-1 w-full rounded-[1px] bg-[var(--ide-text-muted)]/30" />
        <div className="h-1 w-5/6 rounded-[1px] bg-[var(--ide-text-muted)]/30" />
      </div>
    );
  }
  if (templateId === 'product-spec') {
    return (
      <div className="flex h-full w-full flex-col gap-1 bg-[var(--ide-bg-input)] p-2">
        <div className="h-2 w-4/5 rounded-[1px] bg-[var(--ide-text)]/75" />
        <div className="rounded-[2px] border-l-2 border-[var(--ide-accent)] bg-[var(--ide-bg-active)] p-1">
          <div className="h-1 w-3/4 rounded-[1px] bg-[var(--ide-accent)]/60" />
        </div>
        <div className="grid grid-cols-3 gap-0.5 border border-[var(--ide-border)] p-0.5">
          <div className="h-1.5 bg-[var(--ide-border-strong)]" />
          <div className="h-1.5 bg-[var(--ide-border-strong)]" />
          <div className="h-1.5 bg-[var(--ide-border-strong)]" />
          <div className="h-1.5 bg-[var(--ide-border)]/40" />
          <div className="h-1.5 bg-[var(--ide-border)]/40" />
          <div className="h-1.5 bg-[var(--ide-border)]/40" />
        </div>
      </div>
    );
  }
  return (
    <div className="flex h-full w-full flex-col gap-1 bg-[var(--ide-bg-input)] p-2">
      <div className="h-1.5 w-3/5 rounded-[1px] bg-[var(--ide-text)]/75" />
      <div className="h-1 w-full rounded-[1px] bg-[var(--ide-text-muted)]/30" />
      <div className="h-1 w-11/12 rounded-[1px] bg-[var(--ide-text-muted)]/30" />
      <div className="h-1 w-4/5 rounded-[1px] bg-[var(--ide-text-muted)]/30" />
    </div>
  );
};

export const WelcomeTabView: React.FC<WelcomeTabViewProps> = ({
  documents,
  onCreateFromTemplate,
  onOpenDoc,
  onRestoreVersionAndOpen,
  onImportFile,
  onDuplicateDoc,
  onToggleStarDoc,
  onTrashDoc,
  onRestoreDoc,
  onDeleteForever,
  onOpenCommandPalette,
  onOpenBottomPanel,
}) => {
  const [filterTab, setFilterTab] = useState<'recent' | 'starred' | 'trash'>('recent');
  const [query, setQuery] = useState('');
  const [expandedHistoryDocId, setExpandedHistoryDocId] = useState<string | null>(null);

  const blankTemplate = DOCUMENT_TEMPLATES[0];

  const filteredDocs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return documents
      .filter((d) => {
        if (filterTab === 'trash') return d.trashed;
        if (d.trashed) return false;
        if (filterTab === 'starred') return d.starred;
        return true;
      })
      .filter((d) => !q || d.title.toLowerCase().includes(q))
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }, [documents, filterTab, query]);

  return (
    <div className="flex-1 overflow-y-auto bg-[var(--ide-bg-desk)] px-6 py-10 text-[var(--ide-text)] sm:px-10">
      <div className="mx-auto max-w-5xl space-y-8">
        {/* Clean Architectural IDE Heading */}
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--ide-border)] pb-5">
          <div>
            <h1 className="text-[26px] font-light tracking-tight text-[var(--ide-text)]">
              Cakrawala <span className="font-semibold">Docs</span>
            </h1>
            <p className="mt-1 text-[13px] text-[var(--ide-text-secondary)]">
              Integrated Document Environment — precision formatting, live metrics, and lossless .docx, .pptx, .pdf, and Markdown pipelines.
            </p>
          </div>
          <div className="flex items-center gap-2 font-mono text-[11px] text-[var(--ide-text-muted)]">
            <span>{documents.filter((d) => !d.trashed).length} workspace docs</span>
            <span>·</span>
            <button
              type="button"
              onClick={onOpenCommandPalette}
              className="inline-flex items-center gap-1 rounded border border-[var(--ide-border)] bg-[var(--ide-bg-sidebar)] px-2 py-1 text-[var(--ide-text-secondary)] hover:border-[var(--ide-accent)] hover:text-[var(--ide-text)]"
            >
              <Terminal className="h-3 w-3 text-[var(--ide-accent)]" />
              <span>Ctrl+P</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Left Column: Start Actions + Recent Documents */}
          <div className="space-y-7 lg:col-span-6">
            <div>
              <h2 className="mb-2.5 text-[11px] font-semibold tracking-[0.08em] text-[var(--ide-text-muted)] uppercase">
                Start
              </h2>
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => onCreateFromTemplate(blankTemplate)}
                  className="flex w-full items-center justify-between rounded-[5px] px-2.5 py-2 text-left text-[13px] text-[var(--ide-accent)] transition hover:bg-[var(--ide-bg-hover)]"
                >
                  <span className="flex items-center gap-2.5 font-medium">
                    <FilePlus2 className="h-4 w-4 shrink-0" />
                    <span>New Blank Document…</span>
                  </span>
                  <kbd className="rounded border border-[var(--ide-kbd-border)] bg-[var(--ide-kbd-bg)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--ide-text-muted)]">
                    Ctrl+Alt+N
                  </kbd>
                </button>

                <button
                  type="button"
                  onClick={onImportFile}
                  className="flex w-full items-center justify-between rounded-[5px] px-2.5 py-2 text-left text-[13px] text-[var(--ide-accent)] transition hover:bg-[var(--ide-bg-hover)]"
                >
                  <span className="flex items-center gap-2.5 font-medium">
                    <Upload className="h-4 w-4 shrink-0" />
                    <span>Open / Import File (.docx, .md, .html, .txt)…</span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onOpenCommandPalette}
                  className="flex w-full items-center justify-between rounded-[5px] px-2.5 py-2 text-left text-[13px] text-[var(--ide-accent)] transition hover:bg-[var(--ide-bg-hover)]"
                >
                  <span className="flex items-center gap-2.5 font-medium">
                    <Search className="h-4 w-4 shrink-0" />
                    <span>Create PowerPoint / Word / Sheet (Command Center)…</span>
                  </span>
                  <kbd className="rounded border border-[var(--ide-kbd-border)] bg-[var(--ide-kbd-bg)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--ide-text-muted)]">
                    Ctrl+P
                  </kbd>
                </button>
              </div>
            </div>

            {/* Recent Workspace Documents */}
            <div>
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-[11px] font-semibold tracking-[0.08em] text-[var(--ide-text-muted)] uppercase">
                  Recent Documents
                </h2>
                <div className="flex items-center gap-1 rounded border border-[var(--ide-border)] bg-[var(--ide-bg-sidebar)] p-0.5 text-[11px]">
                  {(
                    [
                      { id: 'recent', label: 'Recent' },
                      { id: 'starred', label: 'Starred' },
                      { id: 'trash', label: 'Trash' },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setFilterTab(t.id)}
                      className={`rounded-[3px] px-2 py-0.5 transition ${
                        filterTab === t.id
                          ? 'bg-[var(--ide-bg-active)] font-medium text-[var(--ide-accent)]'
                          : 'text-[var(--ide-text-muted)] hover:text-[var(--ide-text)]'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative mb-2">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ide-text-muted)]" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter workspace documents…"
                  className="h-8 w-full rounded-[5px] border border-[var(--ide-border)] bg-[var(--ide-bg-sidebar)] pr-3 pl-8 text-[12px] text-[var(--ide-text)] outline-none placeholder:text-[var(--ide-text-muted)] focus:border-[var(--ide-accent)]"
                />
              </div>

              <div className="divide-y divide-[var(--ide-border)] rounded-[6px] border border-[var(--ide-border)] bg-[var(--ide-bg-sidebar)]">
                {filteredDocs.length === 0 ? (
                  <div className="px-4 py-8 text-center text-[12px] text-[var(--ide-text-muted)]">
                    No documents in {filterTab}.
                  </div>
                ) : (
                  filteredDocs.slice(0, 8).map((doc) => {
                    const words = computeDocumentStats(doc.content).words;
                    const showHistory = expandedHistoryDocId === doc.id;
                    return (
                      <div key={doc.id} className="transition">
                        <div className="group flex items-center gap-3 px-3 py-2 hover:bg-[var(--ide-bg-hover)]">
                          <FileText className="h-4 w-4 shrink-0 text-[var(--ide-accent)]" />
                          <button
                            type="button"
                            onClick={() => !doc.trashed && onOpenDoc(doc.id)}
                            className="min-w-0 flex-1 text-left"
                          >
                            <div className="truncate text-[12.5px] font-medium text-[var(--ide-text)] group-hover:text-[var(--ide-accent)]">
                              {doc.title}
                            </div>
                            <div className="mt-0.5 flex items-center gap-2 font-mono text-[10.5px] text-[var(--ide-text-muted)]">
                              <span>{words} words</span>
                              <span>·</span>
                              <span>{doc.pageSetup.paperSize.toUpperCase()}</span>
                              <span>·</span>
                              <span className="inline-flex items-center gap-1">
                                <Clock className="h-2.5 w-2.5" />
                                {formatRelativeTime(doc.updatedAt)}
                              </span>
                            </div>
                          </button>

                          {!doc.trashed ? (
                            <div className="flex items-center gap-0.5 opacity-70 transition group-hover:opacity-100">
                              {doc.versions.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedHistoryDocId((prev) =>
                                      prev === doc.id ? null : doc.id
                                    )
                                  }
                                  title="Inspect saved versions"
                                  className={`rounded p-1.5 transition ${
                                    showHistory
                                      ? 'bg-[var(--ide-bg-active)] text-[var(--ide-accent)]'
                                      : 'text-[var(--ide-text-muted)] hover:bg-[var(--ide-bg-elevated)] hover:text-[var(--ide-text)]'
                                  }`}
                                >
                                  <History className="h-3.5 w-3.5" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => onToggleStarDoc(doc.id)}
                                title={doc.starred ? 'Unstar' : 'Star'}
                                className="rounded p-1.5 text-[var(--ide-text-muted)] hover:bg-[var(--ide-bg-elevated)] hover:text-amber-400"
                              >
                                <Star
                                  className={`h-3.5 w-3.5 ${
                                    doc.starred ? 'fill-amber-400 text-amber-400' : ''
                                  }`}
                                />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDuplicateDoc(doc.id)}
                                title="Duplicate"
                                className="rounded p-1.5 text-[var(--ide-text-muted)] hover:bg-[var(--ide-bg-elevated)] hover:text-[var(--ide-text)]"
                              >
                                <Copy className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onTrashDoc(doc.id)}
                                title="Move to trash"
                                className="rounded p-1.5 text-[var(--ide-text-muted)] hover:bg-[var(--ide-bg-elevated)] hover:text-red-400"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => onRestoreDoc(doc.id)}
                                title="Restore"
                                className="rounded p-1.5 text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-elevated)] hover:text-[var(--ide-accent)]"
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteForever(doc.id)}
                                title="Delete permanently"
                                className="rounded p-1.5 text-[var(--ide-text-muted)] hover:bg-[var(--ide-bg-elevated)] hover:text-red-400"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          )}
                        </div>

                        {showHistory && doc.versions.length > 0 && (
                          <div className="space-y-1 border-t border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-3 py-2">
                            {doc.versions.slice(0, 4).map((ver) => (
                              <div
                                key={ver.id}
                                className="flex items-center justify-between gap-2 text-[11px]"
                              >
                                <div className="min-w-0">
                                  <span className="truncate font-medium text-[var(--ide-text)]">
                                    {ver.name || 'Snapshot'}
                                  </span>
                                  <span className="ml-2 font-mono text-[10px] text-[var(--ide-text-muted)]">
                                    {formatRelativeTime(ver.createdAt)} · {ver.wordCount}w
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => onRestoreVersionAndOpen(doc.id, ver.id)}
                                  className="inline-flex shrink-0 items-center gap-1 rounded border border-[var(--ide-border)] px-2 py-0.5 text-[10.5px] text-[var(--ide-accent)] hover:border-[var(--ide-accent)]"
                                >
                                  <RotateCcw className="h-2.5 w-2.5" /> Restore
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Structured Blueprints & Walkthrough */}
          <div className="space-y-7 lg:col-span-6">
            <div>
              <h2 className="mb-2.5 text-[11px] font-semibold tracking-[0.08em] text-[var(--ide-text-muted)] uppercase">
                Structured Templates & Groq AI
              </h2>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {DOCUMENT_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    data-template-id={tpl.id}
                    onClick={() => onCreateFromTemplate(tpl)}
                    className="group flex items-center gap-3 rounded-[6px] border border-[var(--ide-border)] bg-[var(--ide-bg-sidebar)] p-2.5 text-left transition hover:border-[var(--ide-accent)]/70 hover:bg-[var(--ide-bg-elevated)]"
                  >
                    <div className="h-14 w-11 shrink-0 overflow-hidden rounded-[3px] border border-[var(--ide-border)]">
                      <TemplateMiniPreview templateId={tpl.id} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-[12.5px] font-semibold text-[var(--ide-text)] group-hover:text-[var(--ide-accent)]">
                          {tpl.name}
                        </span>
                        {tpl.id !== 'blank' && (
                          <Sparkles className="h-3 w-3 shrink-0 text-[var(--ide-accent)] opacity-75" />
                        )}
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-[var(--ide-text-muted)]">
                        {tpl.description}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* IDE Workbench Tips */}
            <div>
              <h2 className="mb-2.5 text-[11px] font-semibold tracking-[0.08em] text-[var(--ide-text-muted)] uppercase">
                IDE Environment Capabilities
              </h2>
              <div className="divide-y divide-[var(--ide-border)] rounded-[6px] border border-[var(--ide-border)] bg-[var(--ide-bg-sidebar)] text-[12px]">
                <button
                  type="button"
                  onClick={onOpenBottomPanel}
                  className="flex w-full items-center justify-between px-3 py-2.5 text-left transition hover:bg-[var(--ide-bg-hover)]"
                >
                  <div>
                    <div className="font-medium text-[var(--ide-text)]">
                      Live Document Metrics & Export Pipeline
                    </div>
                    <div className="text-[11px] text-[var(--ide-text-muted)]">
                      Inspect composition telemetry, ATS readiness, and export formats
                    </div>
                  </div>
                  <kbd className="rounded border border-[var(--ide-kbd-border)] bg-[var(--ide-kbd-bg)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--ide-text-muted)]">
                    Ctrl+J
                  </kbd>
                </button>

                <div className="flex items-center justify-between px-3 py-2.5">
                  <div>
                    <div className="font-medium text-[var(--ide-text)]">
                      Create Word, PowerPoint & Data Sheets
                    </div>
                    <div className="text-[11px] text-[var(--ide-text-muted)]">
                      Press Ctrl+P anytime to start a .docx, .pptx slide deck, or table grid
                    </div>
                  </div>
                  <kbd className="rounded border border-[var(--ide-kbd-border)] bg-[var(--ide-kbd-bg)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--ide-text-muted)]">
                    Ctrl+P
                  </kbd>
                </div>

                <div className="flex items-center justify-between px-3 py-2.5">
                  <div>
                    <div className="font-medium text-[var(--ide-text)]">
                      Jump to Headings & Workspace Search
                    </div>
                    <div className="text-[11px] text-[var(--ide-text-muted)]">
                      Type <code className="font-mono">@</code> in Command Palette for symbols or search all docs
                    </div>
                  </div>
                  <kbd className="rounded border border-[var(--ide-kbd-border)] bg-[var(--ide-kbd-bg)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--ide-text-muted)]">
                    Ctrl+Shift+F
                  </kbd>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
