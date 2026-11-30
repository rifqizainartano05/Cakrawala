import React from 'react';
import { BarChart3, X } from 'lucide-react';
import type { DocumentStats } from '../types/document';

export type BottomPanelTab = 'metrics';

interface BottomPanelProps {
  isOpen: boolean;
  height: number;
  onClose: () => void;
  stats: DocumentStats;
}

export const BottomPanel: React.FC<BottomPanelProps> = ({
  isOpen,
  height,
  onClose,
  stats,
}) => {
  if (!isOpen) return null;

  const avgWordsPerSentence =
    stats.sentences > 0 ? Math.round((stats.words / stats.sentences) * 10) / 10 : 0;

  return (
    <section
      data-testid="metrics-bottom-panel"
      style={{ height: `${height}px` }}
      className="no-print flex shrink-0 flex-col border-t border-[var(--ide-border)] bg-[var(--ide-bg-sidebar)] select-none"
    >
      {/* Panel Header */}
      <div className="flex h-[32px] shrink-0 items-center justify-between border-b border-[var(--ide-border)] px-3">
        <div className="flex items-center gap-4 text-[11px] font-medium">
          <span className="relative flex h-[32px] items-center gap-1.5 border-b-2 border-[var(--ide-accent)] text-[var(--ide-text)]">
            <BarChart3 className="h-3 w-3" />
            <span>METRICS</span>
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          title="Tutup Metrics (Ctrl+J)"
          className="rounded p-1 text-[var(--ide-text-muted)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Body: Pure Text & Writing Metrics */}
      <div className="flex-1 overflow-y-auto px-3 py-2.5 text-[12px]">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-[4px] border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-3 py-2">
            <div className="text-[10px] font-semibold tracking-wider text-[var(--ide-text-muted)] uppercase">
              Jumlah Kata
            </div>
            <div className="mt-1 font-mono text-base font-semibold text-[var(--ide-text)]">
              {stats.words.toLocaleString()}
            </div>
          </div>

          <div className="rounded-[4px] border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-3 py-2">
            <div className="text-[10px] font-semibold tracking-wider text-[var(--ide-text-muted)] uppercase">
              Jumlah Karakter
            </div>
            <div className="mt-1 font-mono text-base font-semibold text-[var(--ide-text)]">
              {stats.characters.toLocaleString()}
            </div>
            <div className="text-[10.5px] text-[var(--ide-text-muted)]">
              {stats.charactersNoSpaces.toLocaleString()} tanpa spasi
            </div>
          </div>

          <div className="rounded-[4px] border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-3 py-2">
            <div className="text-[10px] font-semibold tracking-wider text-[var(--ide-text-muted)] uppercase">
              Paragraf & Kalimat
            </div>
            <div className="mt-1 font-mono text-base font-semibold text-[var(--ide-text)]">
              {stats.paragraphs} <span className="text-xs font-normal text-[var(--ide-text-muted)]">paragraf</span>
            </div>
            <div className="text-[10.5px] text-[var(--ide-text-muted)]">
              {stats.sentences} kalimat · rata-rata {avgWordsPerSentence} kata
            </div>
          </div>

          <div className="rounded-[4px] border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-3 py-2">
            <div className="text-[10px] font-semibold tracking-wider text-[var(--ide-text-muted)] uppercase">
              Kanvas & Waktu Baca
            </div>
            <div className="mt-1 font-mono text-base font-semibold text-[var(--ide-text)]">
              ~{stats.estimatedPages} <span className="text-xs font-normal text-[var(--ide-text-muted)]">halaman</span>
            </div>
            <div className="text-[10.5px] text-[var(--ide-text-muted)]">
              {stats.readingTimeMinutes} menit baca
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
