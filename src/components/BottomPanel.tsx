import React, { useMemo } from 'react';
import type { Editor } from '@tiptap/react';
import {
  BarChart3,
  Download,
  Printer,
  Terminal,
  X,
} from 'lucide-react';
import type { DocumentRecord, DocumentStats } from '../types/document';
import { computeStructureMetrics } from '../utils/documentDiagnostics';
import { sanitizeFilename } from '../utils/exportFormats';

export type BottomPanelTab = 'metrics' | 'export';

interface BottomPanelProps {
  isOpen: boolean;
  height: number;
  activeTab: BottomPanelTab;
  onChangeTab: (tab: BottomPanelTab) => void;
  onClose: () => void;
  doc: DocumentRecord;
  editor: Editor | null;
  editorTick: number;
  stats: DocumentStats;
  canDownload: boolean;
  onDownloadDocx: () => void;
  onDownloadPptx: () => void;
  onDownloadCsv: () => void;
  onDownloadPdf: () => void;
  onDownloadMarkdown: () => void;
  onDownloadHtml: () => void;
  onDownloadText: () => void;
  onDownloadJson: () => void;
  onPrint: () => void;
}

export const BottomPanel: React.FC<BottomPanelProps> = ({
  isOpen,
  height,
  activeTab,
  onChangeTab,
  onClose,
  doc,
  editor,
  editorTick,
  stats,
  canDownload,
  onDownloadDocx,
  onDownloadPptx,
  onDownloadCsv,
  onDownloadPdf,
  onDownloadMarkdown,
  onDownloadHtml,
  onDownloadText,
  onDownloadJson,
  onPrint,
}) => {
  const metrics = useMemo(
    () => computeStructureMetrics(doc, editor, stats.words, stats.sentences),
    [doc, editor, editorTick, stats.words, stats.sentences]
  );

  if (!isOpen) return null;

  const baseFilename = sanitizeFilename(doc.title);

  return (
    <section
      style={{ height: `${height}px` }}
      className="no-print flex shrink-0 flex-col border-t border-[var(--ide-border)] bg-[var(--ide-bg-sidebar)] select-none"
    >
      {/* Panel Header */}
      <div className="flex h-[32px] shrink-0 items-center justify-between border-b border-[var(--ide-border)] px-3">
        <div className="flex items-center gap-4 text-[11px] font-medium">
          <button
            type="button"
            onClick={() => onChangeTab('metrics')}
            className={`relative flex h-[32px] items-center gap-1.5 border-b-2 transition ${
              activeTab === 'metrics'
                ? 'border-[var(--ide-accent)] text-[var(--ide-text)]'
                : 'border-transparent text-[var(--ide-text-muted)] hover:text-[var(--ide-text)]'
            }`}
          >
            <BarChart3 className="h-3 w-3" />
            <span>METRICS & ATS</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeTab('export')}
            className={`relative flex h-[32px] items-center gap-1.5 border-b-2 transition ${
              activeTab === 'export'
                ? 'border-[var(--ide-accent)] text-[var(--ide-text)]'
                : 'border-transparent text-[var(--ide-text-muted)] hover:text-[var(--ide-text)]'
            }`}
          >
            <Terminal className="h-3 w-3" />
            <span>EXPORT PIPELINE</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            title="Close Panel (Ctrl+J)"
            className="rounded p-1 text-[var(--ide-text-muted)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto px-3 py-2 text-[12px]">
        {activeTab === 'metrics' && (
          <div className="grid grid-cols-1 gap-4 py-1 md:grid-cols-3">
            {/* Readability & Density */}
            <div className="space-y-1.5 rounded-[6px] border border-[var(--ide-border)] bg-[var(--ide-bg-input)] p-2.5">
              <div className="text-[10px] font-semibold tracking-wider text-[var(--ide-text-muted)] uppercase">
                Composition & Tempo
              </div>
              <div className="grid grid-cols-2 gap-y-1 font-mono text-[11px]">
                <span className="text-[var(--ide-text-secondary)]">Paragraphs</span>
                <span className="text-right text-[var(--ide-text)]">{stats.paragraphs}</span>
                <span className="text-[var(--ide-text-secondary)]">Sentences</span>
                <span className="text-right text-[var(--ide-text)]">{stats.sentences}</span>
                <span className="text-[var(--ide-text-secondary)]">Avg words/sentence</span>
                <span className="text-right text-[var(--ide-text)]">
                  {metrics.avgWordsPerSentence}
                </span>
                <span className="text-[var(--ide-text-secondary)]">Speaking time</span>
                <span className="text-right text-[var(--ide-text)]">
                  {metrics.speakingTimeMinutes} min
                </span>
              </div>
            </div>

            {/* AST Elements */}
            <div className="space-y-1.5 rounded-[6px] border border-[var(--ide-border)] bg-[var(--ide-bg-input)] p-2.5">
              <div className="text-[10px] font-semibold tracking-wider text-[var(--ide-text-muted)] uppercase">
                Structure Nodes
              </div>
              <div className="grid grid-cols-2 gap-y-1 font-mono text-[11px]">
                <span className="text-[var(--ide-text-secondary)]">Headings (H1–H4)</span>
                <span className="text-right text-[var(--ide-text)]">
                  {metrics.headings.h1}/{metrics.headings.h2}/{metrics.headings.h3}/
                  {metrics.headings.h4}
                </span>
                <span className="text-[var(--ide-text-secondary)]">Tables / Images</span>
                <span className="text-right text-[var(--ide-text)]">
                  {metrics.tables} / {metrics.images}
                </span>
                <span className="text-[var(--ide-text-secondary)]">Links / Code blocks</span>
                <span className="text-right text-[var(--ide-text)]">
                  {metrics.links} / {metrics.codeBlocks}
                </span>
                <span className="text-[var(--ide-text-secondary)]">Tasks completed</span>
                <span className="text-right text-[var(--ide-text)]">
                  {metrics.taskChecked}/{metrics.taskItems}
                </span>
              </div>
            </div>

            {/* ATS Compliance Readiness */}
            <div className="space-y-1.5 rounded-[6px] border border-[var(--ide-border)] bg-[var(--ide-bg-input)] p-2.5">
              <div className="text-[10px] font-semibold tracking-wider text-[var(--ide-text-muted)] uppercase">
                ATS & Export Readiness
              </div>
              <div className="space-y-1 text-[11px]">
                {metrics.atsChecks.map((chk) => (
                  <div key={chk.id} className="flex items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-1.5 truncate text-[var(--ide-text-secondary)]">
                      <span
                        className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                          chk.passed ? 'bg-emerald-400' : 'bg-amber-400'
                        }`}
                      />
                      <span className="truncate">{chk.label}</span>
                    </span>
                    <span className="shrink-0 font-mono text-[10px] text-[var(--ide-text-muted)]">
                      {chk.note}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'export' && (
          <div className="space-y-2.5 py-1">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-3 py-1.5 font-mono text-[11px]">
              <span className="text-[var(--ide-text-secondary)]">
                $ build-target <span className="text-[var(--ide-accent)]">{baseFilename}</span>
              </span>
              <span className="text-[var(--ide-text-muted)]">
                {doc.pageSetup.pageless
                  ? 'pageless'
                  : `${doc.pageSetup.paperSize.toUpperCase()} · ${doc.pageSetup.orientation}`}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-9">
              {[
                { label: 'Word (.docx)', ext: `${baseFilename}.docx`, run: onDownloadDocx },
                { label: 'PowerPoint', ext: `${baseFilename}.pptx`, run: onDownloadPptx },
                { label: 'Sheet (.csv)', ext: `${baseFilename}.csv`, run: onDownloadCsv },
                { label: 'Vector PDF', ext: `${baseFilename}.pdf`, run: onDownloadPdf },
                { label: 'Markdown', ext: `${baseFilename}.md`, run: onDownloadMarkdown },
                { label: 'Web HTML', ext: `${baseFilename}.html`, run: onDownloadHtml },
                { label: 'Plain Text', ext: `${baseFilename}.txt`, run: onDownloadText },
                { label: 'JSON AST', ext: `${baseFilename}.json`, run: onDownloadJson },
              ].map((target) => (
                <button
                  key={target.label}
                  type="button"
                  disabled={!canDownload}
                  onClick={target.run}
                  className="flex flex-col items-start rounded-[5px] border border-[var(--ide-border)] bg-[var(--ide-bg-elevated)]/60 px-2.5 py-2 text-left transition hover:border-[var(--ide-accent)] hover:bg-[var(--ide-bg-elevated)] disabled:opacity-40"
                >
                  <span className="flex items-center gap-1 text-[11.5px] font-medium text-[var(--ide-text)]">
                    <Download className="h-3 w-3 text-[var(--ide-accent)]" />
                    {target.label}
                  </span>
                  <span className="mt-0.5 w-full truncate font-mono text-[10px] text-[var(--ide-text-muted)]">
                    {target.ext}
                  </span>
                </button>
              ))}

              <button
                type="button"
                disabled={!canDownload}
                onClick={onPrint}
                className="flex flex-col items-start rounded-[5px] border border-[var(--ide-border)] bg-[var(--ide-bg-elevated)]/60 px-2.5 py-2 text-left transition hover:border-[var(--ide-accent)] hover:bg-[var(--ide-bg-elevated)] disabled:opacity-40"
              >
                <span className="flex items-center gap-1 text-[11.5px] font-medium text-[var(--ide-text)]">
                  <Printer className="h-3 w-3 text-[var(--ide-accent)]" />
                  Print Sheet
                </span>
                <span className="mt-0.5 font-mono text-[10px] text-[var(--ide-text-muted)]">
                  Ctrl+P
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
