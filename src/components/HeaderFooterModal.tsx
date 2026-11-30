import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  PAGE_NUMBER_FORMAT_OPTIONS,
  applyCapsLockToFormat,
} from '../constants/editor';
import type { HeaderFooterAlignment, HeaderFooterConfig } from '../types/document';

interface HeaderFooterModalProps {
  isOpen: boolean;
  config: HeaderFooterConfig;
  onClose: () => void;
  onSave: (next: HeaderFooterConfig) => void;
}

const ALIGN_OPTIONS: { value: HeaderFooterAlignment; label: string }[] = [
  { value: 'left', label: 'Kiri' },
  { value: 'center', label: 'Tengah' },
  { value: 'right', label: 'Kanan' },
];

export const HeaderFooterModal: React.FC<HeaderFooterModalProps> = ({
  isOpen,
  config,
  onClose,
  onSave,
}) => {
  const [draft, setDraft] = useState<HeaderFooterConfig>(config);
  const [capsLockOn, setCapsLockOn] = useState(false);

  useEffect(() => {
    if (isOpen) setDraft(structuredClone(config));
  }, [isOpen, config]);

  useEffect(() => {
    if (!isOpen) return;
    const syncCaps = (e: KeyboardEvent | MouseEvent) => {
      const nextCaps = Boolean(e.getModifierState?.('CapsLock'));
      setCapsLockOn(nextCaps);
      if ('key' in e && e.type === 'keyup' && e.key === 'CapsLock') {
        setDraft((p) =>
          p.showPageNumbers
            ? {
                ...p,
                pageNumberFormat: applyCapsLockToFormat(p.pageNumberFormat || 'arabic', nextCaps),
              }
            : p
        );
      }
    };
    window.addEventListener('keydown', syncCaps);
    window.addEventListener('keyup', syncCaps);
    window.addEventListener('mousedown', syncCaps);
    return () => {
      window.removeEventListener('keydown', syncCaps);
      window.removeEventListener('keyup', syncCaps);
      window.removeEventListener('mousedown', syncCaps);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const headerAlign = draft.headerAlign || 'left';
  const footerAlign = draft.footerAlign || 'left';
  const numFormat = draft.pageNumberFormat || 'arabic';

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-lg border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--ide-border)] px-5 py-3.5">
          <div>
            <h2 className="text-sm font-semibold text-[var(--ide-text)]">Header, Footer & Nomor Halaman</h2>
            <p className="text-[11px] text-[var(--ide-text-muted)]">
              Biarkan tidak dicentang untuk kanvas polos tanpa teks atau nomor.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-[var(--ide-text-muted)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 px-5 py-4 text-xs">
          {/* Header */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 font-medium text-[var(--ide-text)]">
                <input
                  type="checkbox"
                  checked={draft.showHeader}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      showHeader: e.target.checked,
                      ...(e.target.checked
                        ? {}
                        : {
                            headerText: '',
                            firstPageHeaderText: '',
                            headerSlots: { left: '', center: '', right: '' },
                            firstPageHeaderSlots: { left: '', center: '', right: '' },
                          }),
                    }))
                  }
                  className="h-4 w-4 accent-[var(--ide-accent)]"
                />
                Custom Header
              </label>
              {draft.showHeader && (
                <div className="inline-flex rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] p-0.5 text-[10.5px]">
                  {ALIGN_OPTIONS.map((a) => (
                    <button
                      key={a.value}
                      type="button"
                      onClick={() => setDraft((p) => ({ ...p, headerAlign: a.value }))}
                      className={`rounded px-2 py-0.5 ${
                        headerAlign === a.value
                          ? 'bg-[var(--ide-accent)] font-medium text-white'
                          : 'text-[var(--ide-text-secondary)]'
                      }`}
                    >
                      {a.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
            {draft.showHeader && (
              <input
                type="text"
                value={draft.headerText}
                onChange={(e) => setDraft((p) => ({ ...p, headerText: e.target.value }))}
                placeholder="Teks header kustom…"
                className="h-8 w-full rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-2.5 text-[var(--ide-text)] outline-none placeholder:text-[var(--ide-text-muted)] focus:border-[var(--ide-accent)]"
              />
            )}
          </div>

          {/* Footer */}
          <div className="space-y-2 border-t border-[var(--ide-border)] pt-3">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 font-medium text-[var(--ide-text)]">
                <input
                  type="checkbox"
                  checked={draft.showFooter}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      showFooter: e.target.checked,
                      ...(e.target.checked
                        ? {}
                        : {
                            footerText: '',
                            firstPageFooterText: '',
                            footerSlots: { left: '', center: '', right: '' },
                            firstPageFooterSlots: { left: '', center: '', right: '' },
                          }),
                    }))
                  }
                  className="h-4 w-4 accent-[var(--ide-accent)]"
                />
                Custom Footer
              </label>
              {draft.showFooter && (
                <div className="inline-flex rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] p-0.5 text-[10.5px]">
                  {ALIGN_OPTIONS.map((a) => (
                    <button
                      key={a.value}
                      type="button"
                      onClick={() => setDraft((p) => ({ ...p, footerAlign: a.value }))}
                      className={`rounded px-2 py-0.5 ${
                        footerAlign === a.value
                          ? 'bg-[var(--ide-accent)] font-medium text-white'
                          : 'text-[var(--ide-text-secondary)]'
                      }`}
                    >
                      {a.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
            {draft.showFooter && (
              <input
                type="text"
                value={draft.footerText}
                onChange={(e) => setDraft((p) => ({ ...p, footerText: e.target.value }))}
                placeholder="Teks footer kustom…"
                className="h-8 w-full rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-2.5 text-[var(--ide-text)] outline-none placeholder:text-[var(--ide-text-muted)] focus:border-[var(--ide-accent)]"
              />
            )}
          </div>

          {/* Custom Page Numbers */}
          <div className="space-y-2.5 border-t border-[var(--ide-border)] pt-3">
            <label className="flex items-center gap-2 font-medium text-[var(--ide-text)]">
              <input
                type="checkbox"
                checked={Boolean(draft.differentFirstPage)}
                onChange={(e) => setDraft((p) => ({ ...p, differentFirstPage: e.target.checked }))}
                className="h-4 w-4 accent-[var(--ide-accent)]"
              />
              Halaman pertama berbeda
            </label>
            <div className="flex items-center justify-between gap-2">
              <label className="flex items-center gap-2 font-medium text-[var(--ide-text)]">
                <input
                  type="checkbox"
                  checked={draft.showPageNumbers}
                  onChange={(e) => setDraft((p) => ({ ...p, showPageNumbers: e.target.checked }))}
                  className="h-4 w-4 accent-[var(--ide-accent)]"
                />
                Nomor Halaman Kustom (1 / i / I / a / A)
              </label>
              {capsLockOn && draft.showPageNumbers && (
                <span className="rounded bg-[var(--ide-accent)]/15 px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-[var(--ide-accent)]">
                  CAPS LOCK
                </span>
              )}
            </div>
            {draft.showPageNumbers && (
              <div className="space-y-2 rounded border border-[var(--ide-border)] bg-[var(--ide-bg-sidebar)] p-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-[var(--ide-text-muted)]">Letak:</span>
                  <div className="inline-flex rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] p-0.5 text-[10.5px]">
                    {(['header', 'footer'] as const).map((pos) => (
                      <button
                        key={pos}
                        type="button"
                        onClick={() => setDraft((p) => ({ ...p, pageNumberPosition: pos }))}
                        className={`rounded px-2.5 py-0.5 capitalize ${
                          draft.pageNumberPosition === pos
                            ? 'bg-[var(--ide-accent)] font-medium text-white'
                            : 'text-[var(--ide-text-secondary)]'
                        }`}
                      >
                        {pos}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-start justify-between gap-2">
                  <span className="pt-1 text-[11px] text-[var(--ide-text-muted)]">Format Angka:</span>
                  <div className="grid grid-cols-3 gap-1 rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] p-0.5 text-[10.5px]">
                    {PAGE_NUMBER_FORMAT_OPTIONS.map((fmt) => (
                      <button
                        key={fmt.v}
                        type="button"
                        title={fmt.desc}
                        onClick={() =>
                          setDraft((p) => ({
                            ...p,
                            pageNumberFormat: fmt.v,
                          }))
                        }
                        className={`rounded px-2 py-0.5 font-mono ${
                          numFormat === fmt.v
                            ? 'bg-[var(--ide-accent)] font-medium text-white'
                            : 'text-[var(--ide-text-secondary)]'
                        }`}
                      >
                        {fmt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <label className="flex items-center gap-2 text-[11px] text-[var(--ide-text-secondary)]">
                    <input
                      type="checkbox"
                      checked={Boolean(draft.hidePageNumberOnFirstPage)}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, hidePageNumberOnFirstPage: e.target.checked }))
                      }
                      className="h-3.5 w-3.5 accent-[var(--ide-accent)]"
                    />
                    Sembunyikan nomor di halaman 1
                  </label>
                  <div className="flex items-center gap-1.5 text-[11px]">
                    <span className="text-[var(--ide-text-muted)]">Mulai:</span>
                    <input
                      type="number"
                      min={1}
                      max={9999}
                      value={draft.pageNumberStart || 1}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          pageNumberStart: Math.max(1, parseInt(e.target.value, 10) || 1),
                        }))
                      }
                      className="h-6 w-14 rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-1.5 text-right font-mono text-[11px] text-[var(--ide-text)] outline-none"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-[var(--ide-border)] px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded px-4 py-1.5 text-xs font-medium text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onSave(draft);
              onClose();
            }}
            className="rounded bg-[var(--ide-accent)] px-5 py-1.5 text-xs font-semibold text-white hover:bg-[var(--ide-accent-hover)]"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
};
