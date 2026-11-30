import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  MARGIN_PRESETS,
  PAGE_COLOR_OPTIONS,
  PAPER_DIMENSIONS,
  resolvePaperDimensions,
} from '../constants/editor';
import type { MarginPreset, Orientation, PageSetup, PaperSize } from '../types/document';

interface PageSetupModalProps {
  isOpen: boolean;
  pageSetup: PageSetup;
  onClose: () => void;
  onSave: (next: PageSetup) => void;
}

export const PageSetupModal: React.FC<PageSetupModalProps> = ({
  isOpen,
  pageSetup,
  onClose,
  onSave,
}) => {
  const [draft, setDraft] = useState<PageSetup>(pageSetup);
  const [marginStrings, setMarginStrings] = useState<Record<'top' | 'bottom' | 'left' | 'right', string>>({
    top: String(pageSetup.margins.top),
    bottom: String(pageSetup.margins.bottom),
    left: String(pageSetup.margins.left),
    right: String(pageSetup.margins.right),
  });
  const [customWidthStr, setCustomWidthStr] = useState('8.5');
  const [customHeightStr, setCustomHeightStr] = useState('11');

  useEffect(() => {
    if (!isOpen) return;
    const cloned = structuredClone(pageSetup);
    if (!cloned.customSize) {
      const resolved = resolvePaperDimensions(cloned);
      cloned.customSize = {
        widthIn: resolved.widthIn,
        heightIn: resolved.heightIn,
        unit: 'in',
      };
    }
    setDraft(cloned);
    setMarginStrings({
      top: String(cloned.margins.top),
      bottom: String(cloned.margins.bottom),
      left: String(cloned.margins.left),
      right: String(cloned.margins.right),
    });
    const cs = cloned.customSize;
    setCustomWidthStr(
      cs.unit === 'mm' ? String(Math.round(cs.widthIn * 25.4)) : String(Math.round(cs.widthIn * 100) / 100)
    );
    setCustomHeightStr(
      cs.unit === 'mm' ? String(Math.round(cs.heightIn * 25.4)) : String(Math.round(cs.heightIn * 100) / 100)
    );
  }, [isOpen, pageSetup]);

  if (!isOpen) return null;

  const applyMarginPreset = (preset: MarginPreset) => {
    if (preset === 'custom') {
      setDraft((prev) => ({ ...prev, marginPreset: 'custom' }));
      return;
    }
    const presetMargins = MARGIN_PRESETS[preset].margins;
    setMarginStrings({
      top: String(presetMargins.top),
      bottom: String(presetMargins.bottom),
      left: String(presetMargins.left),
      right: String(presetMargins.right),
    });
    setDraft((prev) => ({
      ...prev,
      marginPreset: preset,
      margins: { ...presetMargins },
    }));
  };

  const handlePaperSizeChange = (nextSize: PaperSize) => {
    setDraft((prev) => {
      if (nextSize === 'custom') {
        const curDims = resolvePaperDimensions(prev);
        const unit = prev.customSize?.unit || 'in';
        const widthIn = prev.customSize?.widthIn || curDims.widthIn;
        const heightIn = prev.customSize?.heightIn || curDims.heightIn;
        setCustomWidthStr(
          unit === 'mm' ? String(Math.round(widthIn * 25.4)) : String(Math.round(widthIn * 100) / 100)
        );
        setCustomHeightStr(
          unit === 'mm' ? String(Math.round(heightIn * 25.4)) : String(Math.round(heightIn * 100) / 100)
        );
        return {
          ...prev,
          paperSize: 'custom',
          customSize: { widthIn, heightIn, unit },
        };
      }
      return { ...prev, paperSize: nextSize };
    });
  };

  const updateCustomDimensions = (wStr: string, hStr: string, unit: 'in' | 'mm') => {
    setCustomWidthStr(wStr);
    setCustomHeightStr(hStr);
    const wRaw = parseFloat(wStr);
    const hRaw = parseFloat(hStr);
    const minVal = unit === 'mm' ? 10 : 0.5;
    const factor = unit === 'mm' ? 1 / 25.4 : 1;
    setDraft((p) => ({
      ...p,
      paperSize: 'custom',
      customSize: {
        unit,
        widthIn:
          Number.isFinite(wRaw) && wRaw > 0
            ? Math.min(1000, Math.max(minVal, wRaw)) * factor
            : p.customSize?.widthIn || 8.5,
        heightIn:
          Number.isFinite(hRaw) && hRaw > 0
            ? Math.min(1000, Math.max(minVal, hRaw)) * factor
            : p.customSize?.heightIn || 11,
      },
    }));
  };

  const currentUnit = draft.customSize?.unit || 'in';

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-lg border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--ide-border)] px-5 py-3.5">
          <h2 className="text-sm font-semibold text-[var(--ide-text)]">Page setup</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-[var(--ide-text-muted)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[75vh] space-y-4 overflow-y-auto px-5 py-4 text-xs">
          {/* Mode Tabs: Kanvas vs Pageless */}
          <div className="grid grid-cols-2 gap-1 rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] p-0.5">
            <button
              type="button"
              onClick={() => setDraft((p) => ({ ...p, pageless: false }))}
              className={`rounded-[3px] py-1.5 font-medium transition ${
                !draft.pageless
                  ? 'bg-[var(--ide-bg-active)] text-[var(--ide-accent)]'
                  : 'text-[var(--ide-text-muted)] hover:text-[var(--ide-text)]'
              }`}
            >
              Kanvas (Print layout)
            </button>
            <button
              type="button"
              onClick={() => setDraft((p) => ({ ...p, pageless: true }))}
              className={`rounded-[3px] py-1.5 font-medium transition ${
                draft.pageless
                  ? 'bg-[var(--ide-bg-active)] text-[var(--ide-accent)]'
                  : 'text-[var(--ide-text-muted)] hover:text-[var(--ide-text)]'
              }`}
            >
              Pageless
            </button>
          </div>

          {!draft.pageless && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 flex items-center justify-between font-medium text-[var(--ide-text-secondary)]">
                    <span>Paper size</span>
                    <span className="font-mono text-[10px] text-[var(--ide-text-muted)]">
                      {Object.keys(PAPER_DIMENSIONS).length} ukuran
                    </span>
                  </label>
                  <select
                    aria-label="Paper size"
                    value={draft.paperSize}
                    onChange={(e) => handlePaperSizeChange(e.target.value as PaperSize)}
                    className="h-8 w-full rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-2 text-[var(--ide-text)] outline-none focus:border-[var(--ide-accent)]"
                  >
                    {Object.entries(PAPER_DIMENSIONS).map(([key, info]) => (
                      <option key={key} value={key}>
                        {info.label} ({info.sublabel})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-medium text-[var(--ide-text-secondary)]">Orientation</label>
                  <div className="grid h-8 grid-cols-2 gap-1 rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] p-0.5">
                    {(['portrait', 'landscape'] as Orientation[]).map((ori) => (
                      <button
                        key={ori}
                        type="button"
                        onClick={() => setDraft((p) => ({ ...p, orientation: ori }))}
                        className={`rounded-[3px] capitalize transition ${
                          draft.orientation === ori
                            ? 'bg-[var(--ide-bg-active)] font-semibold text-[var(--ide-accent)]'
                            : 'text-[var(--ide-text-muted)] hover:text-[var(--ide-text)]'
                        }`}
                      >
                        {ori}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {draft.paperSize === 'custom' && (
                <div className="rounded-md border border-[var(--ide-accent)]/40 bg-[var(--ide-bg-active)] p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="font-semibold text-[var(--ide-text)]">Custom paper dimensions (1–1000)</span>
                    <div className="flex rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] p-0.5 text-[11px]">
                      {(['in', 'mm'] as const).map((u) => (
                        <button
                          key={u}
                          type="button"
                          onClick={() => {
                            const wIn = draft.customSize?.widthIn || 8.5;
                            const hIn = draft.customSize?.heightIn || 11;
                            const nextW = u === 'mm' ? String(Math.round(wIn * 25.4)) : String(Math.round(wIn * 100) / 100);
                            const nextH = u === 'mm' ? String(Math.round(hIn * 25.4)) : String(Math.round(hIn * 100) / 100);
                            updateCustomDimensions(nextW, nextH, u);
                          }}
                          className={`rounded px-2 py-0.5 font-medium ${
                            currentUnit === u ? 'bg-[var(--ide-accent)] text-white' : 'text-[var(--ide-text-secondary)]'
                          }`}
                        >
                          {u}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <span className="mb-1 block text-[11px] text-[var(--ide-text-secondary)]">
                        Width ({currentUnit})
                      </span>
                      <input
                        type="number"
                        step={currentUnit === 'mm' ? '1' : '0.1'}
                        min={currentUnit === 'mm' ? 10 : 0.5}
                        max={1000}
                        aria-label="Custom paper width"
                        value={customWidthStr}
                        onChange={(e) =>
                          updateCustomDimensions(e.target.value, customHeightStr, currentUnit)
                        }
                        className="h-8 w-full rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-2.5 font-mono text-[var(--ide-text)] outline-none focus:border-[var(--ide-accent)]"
                      />
                    </div>
                    <div>
                      <span className="mb-1 block text-[11px] text-[var(--ide-text-secondary)]">
                        Height ({currentUnit})
                      </span>
                      <input
                        type="number"
                        step={currentUnit === 'mm' ? '1' : '0.1'}
                        min={currentUnit === 'mm' ? 10 : 0.5}
                        max={1000}
                        aria-label="Custom paper height"
                        value={customHeightStr}
                        onChange={(e) =>
                          updateCustomDimensions(customWidthStr, e.target.value, currentUnit)
                        }
                        className="h-8 w-full rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-2.5 font-mono text-[var(--ide-text)] outline-none focus:border-[var(--ide-accent)]"
                      />
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          <div>
            <label className="mb-1.5 block font-medium text-[var(--ide-text-secondary)]">Margins (inches)</label>
            <div className="mb-2.5 flex gap-1.5">
              {(['normal', 'narrow', 'wide', 'custom'] as MarginPreset[]).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => applyMarginPreset(preset)}
                  className={`rounded border px-2.5 py-1 capitalize transition ${
                    draft.marginPreset === preset
                      ? 'border-[var(--ide-accent)] bg-[var(--ide-bg-active)] font-semibold text-[var(--ide-accent)]'
                      : 'border-[var(--ide-border)] text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)]'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-4 gap-2">
              {(['top', 'bottom', 'left', 'right'] as const).map((side) => (
                <div key={side}>
                  <span className="mb-1 block text-[11px] capitalize text-[var(--ide-text-muted)]">
                    {side}
                  </span>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    aria-label={`Margin ${side}`}
                    value={marginStrings[side]}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setMarginStrings((prev) => ({ ...prev, [side]: raw }));
                      const parsed = parseFloat(raw);
                      if (Number.isFinite(parsed) && parsed >= 0) {
                        setDraft((p) => ({
                          ...p,
                          marginPreset: 'custom',
                          margins: { ...p.margins, [side]: parsed },
                        }));
                      }
                    }}
                    onBlur={() => {
                      const parsed = parseFloat(marginStrings[side]);
                      const safe = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
                      setMarginStrings((prev) => ({ ...prev, [side]: String(safe) }));
                      setDraft((p) => ({
                        ...p,
                        marginPreset: 'custom',
                        margins: { ...p.margins, [side]: safe },
                      }));
                    }}
                    className="h-8 w-full rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-2 font-mono text-[var(--ide-text)] outline-none focus:border-[var(--ide-accent)]"
                  />
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block font-medium text-[var(--ide-text-secondary)]">Page surface</label>
            <div className="flex flex-wrap gap-2">
              {PAGE_COLOR_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setDraft((p) => ({ ...p, pageColor: opt.value }))}
                  className={`flex items-center gap-2 rounded border px-2.5 py-1.5 transition ${
                    draft.pageColor === opt.value
                      ? 'border-[var(--ide-accent)] bg-[var(--ide-bg-active)] font-semibold text-[var(--ide-accent)]'
                      : 'border-[var(--ide-border)] text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)]'
                  }`}
                >
                  <span
                    className="h-4 w-4 rounded-full border border-[var(--ide-border-strong)]"
                    style={{ backgroundColor: opt.value }}
                  />
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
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
            Apply
          </button>
        </div>
      </div>
    </div>
  );
};
