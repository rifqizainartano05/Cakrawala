import React, { useEffect } from 'react';
import { FileSpreadsheet, FileText, Presentation, X } from 'lucide-react';
import type { DocumentKind } from '../types/document';

interface NewBlankChooserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onChoose: (kind: DocumentKind) => void;
}

const CHOICES: Array<{
  kind: Extract<DocumentKind, 'document' | 'presentation' | 'spreadsheet'>;
  title: string;
  subtitle: string;
  badge: string;
  accentCls: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    kind: 'document',
    title: 'Dokumen',
    subtitle: 'Lembar kerja standar A4 untuk surat resmi, laporan, dan naskah.',
    badge: 'Word / A4',
    accentCls: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
    Icon: FileText,
  },
  {
    kind: 'presentation',
    title: 'Slide',
    subtitle: 'Kanvas presentasi widescreen 16:9 multi-halaman dan template desain.',
    badge: '16:9 Slides',
    accentCls: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    Icon: Presentation,
  },
  {
    kind: 'spreadsheet',
    title: 'Spreadsheet',
    subtitle: 'Tabel data grid interaktif dengan perhitungan rumus dan ekspor CSV.',
    badge: 'Grid / CSV',
    accentCls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    Icon: FileSpreadsheet,
  },
];

export const NewBlankChooserModal: React.FC<NewBlankChooserModalProps> = ({
  isOpen,
  onClose,
  onChoose,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      data-testid="new-blank-chooser-modal"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-xl border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] text-[var(--ide-text)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--ide-border)] px-5 py-3.5">
          <div>
            <h2 className="text-[14px] font-semibold text-[var(--ide-text-bright)]">
              Buat Lembar Kerja Baru
            </h2>
            <p className="mt-0.5 text-[11.5px] text-[var(--ide-text-muted)]">
              Pilih jenis file yang ingin dibuat terlebih dahulu
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="rounded-md p-1.5 text-[var(--ide-text-muted)] transition hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid gap-2.5 p-4">
          {CHOICES.map(({ kind, title, subtitle, badge, accentCls, Icon }) => (
            <button
              key={kind}
              type="button"
              data-testid={`new-blank-choice-${kind}`}
              onClick={() => {
                onClose();
                onChoose(kind);
              }}
              className="group flex items-center gap-3.5 rounded-lg border border-[var(--ide-border)] bg-[var(--ide-bg-sidebar)] p-3.5 text-left transition hover:border-[var(--ide-accent)] hover:bg-[var(--ide-bg-hover)]"
            >
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${accentCls}`}
              >
                <Icon className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-[13.5px] font-semibold text-[var(--ide-text-bright)] group-hover:text-[var(--ide-accent)]">
                    {title}
                  </span>
                  <span className="rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-1.5 py-0.5 font-mono text-[9.5px] text-[var(--ide-text-muted)]">
                    {badge}
                  </span>
                </div>
                <p className="mt-0.5 text-[11.5px] text-[var(--ide-text-muted)]">{subtitle}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
