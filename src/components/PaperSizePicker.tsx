import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import { PAPER_DIMENSIONS } from '../constants/editor';
import type { PaperSize } from '../types/document';

interface PaperSizePickerProps {
  value: PaperSize;
  disabled?: boolean;
  ariaLabel?: string;
  onChange: (nextSize: PaperSize) => void;
  className?: string;
}

export const PaperSizePicker: React.FC<PaperSizePickerProps> = ({
  value,
  disabled = false,
  ariaLabel = 'Pilih ukuran kertas',
  onChange,
  className = '',
}) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const wrapRef = useRef<HTMLDivElement>(null);

  const entries = useMemo(() => Object.entries(PAPER_DIMENSIONS), []);
  const currentInfo = PAPER_DIMENSIONS[value] || PAPER_DIMENSIONS.a4;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter(
      ([key, info]) =>
        info.label.toLowerCase().includes(q) ||
        info.sublabel.toLowerCase().includes(q) ||
        info.category.toLowerCase().includes(q) ||
        key.toLowerCase().includes(q)
    );
  }, [entries, search]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    const raf = window.requestAnimationFrame(() => {
      const activeEl = wrapRef.current?.querySelector('[data-paper-active="true"]');
      if (activeEl instanceof HTMLElement) {
        activeEl.scrollIntoView({ block: 'center' });
      }
    });
    return () => {
      window.cancelAnimationFrame(raf);
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className={`relative ${className}`}>
      <button
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        data-testid="paper-size-picker-trigger"
        data-paper-value={value}
        onClick={() => {
          if (disabled) return;
          setSearch('');
          setOpen((v) => !v);
        }}
        className="flex h-7 w-full items-center justify-between gap-2 rounded-[4px] border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-2.5 text-left text-[11.5px] text-[var(--ide-text)] outline-none transition hover:border-[var(--ide-border-strong)] focus:border-[var(--ide-accent)] disabled:cursor-not-allowed disabled:opacity-45"
      >
        <span className="truncate">
          {currentInfo.label} ({currentInfo.sublabel})
        </span>
        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[var(--ide-text-muted)]" />
      </button>

      {open && (
        <div
          data-testid="paper-size-picker-menu"
          className="absolute left-0 right-0 top-full z-50 mt-1 flex flex-col overflow-hidden rounded-md border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] shadow-2xl"
        >
          <div className="border-b border-[var(--ide-border)] p-1.5">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2 h-3 w-3 -translate-y-1/2 text-[var(--ide-text-muted)]" />
              <input
                autoFocus
                type="text"
                data-testid="paper-size-search-input"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari ukuran (A4, F4, B5, 1000…)"
                className="h-7 w-full rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] pr-6 pl-7 text-[11.5px] text-[var(--ide-text)] outline-none placeholder:text-[var(--ide-text-muted)] focus:border-[var(--ide-accent)]"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute top-1/2 right-1.5 -translate-y-1/2 rounded p-0.5 text-[var(--ide-text-muted)] hover:text-[var(--ide-text)]"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>

          <div
            data-testid="paper-size-scroll-list"
            className="max-h-72 overflow-y-auto py-1"
          >
            {filtered.length === 0 ? (
              <div className="px-3 py-4 text-center text-[11px] text-[var(--ide-text-muted)]">
                Ukuran kertas tidak ditemukan.
              </div>
            ) : (
              filtered.map(([key, info]) => {
                const isSelected = key === value;
                return (
                  <button
                    key={key}
                    type="button"
                    data-testid={`paper-size-opt-${key}`}
                    data-paper-active={isSelected ? 'true' : undefined}
                    onClick={() => {
                      onChange(key as PaperSize);
                      setOpen(false);
                    }}
                    className={`flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-[11.5px] transition-colors hover:bg-[var(--ide-bg-hover)] ${
                      isSelected
                        ? 'bg-[var(--ide-bg-active)] text-[var(--ide-accent)]'
                        : 'text-[var(--ide-text)]'
                    }`}
                  >
                    <span className="inline-flex w-3.5 shrink-0 items-center justify-center text-[var(--ide-accent)]">
                      {isSelected && <Check className="h-3 w-3" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{info.label}</span>
                      <span className="block truncate font-mono text-[9.5px] text-[var(--ide-text-muted)]">
                        {info.sublabel}
                      </span>
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
