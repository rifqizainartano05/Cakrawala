import React from 'react';
import {
  FileText,
  Layers,
  Maximize2,
  Minus,
  Plus,
  Presentation,
  Ruler,
  SpellCheck,
} from 'lucide-react';
import { resolvePaperDimensions } from '../constants/editor';
import type { DocumentKind, DocumentStats, EditorMode, PageSetup } from '../types/document';

interface StatusBarProps {
  isWelcomeActive: boolean;
  docKind?: DocumentKind;
  aspectRatio?: '16:9' | '4:3';
  slideCount?: number;
  stats: DocumentStats;
  pageSetup: PageSetup;
  mode: EditorMode;
  zoom: number;
  cursorContext: string;
  selectionWords: number;
  spellcheck: boolean;
  showRuler: boolean;
  onChangeZoom: (zoom: number) => void;
  onOpenWordCount: () => void;
  onTogglePageless: () => void;
  onToggleBottomPanel: () => void;
  onToggleSpellcheck: () => void;
  onToggleRuler: () => void;
  onToggleFocusMode: () => void;
}

export const StatusBar: React.FC<StatusBarProps> = ({
  isWelcomeActive,
  docKind = 'document',
  aspectRatio = '16:9',
  slideCount,
  stats,
  pageSetup,
  mode,
  zoom,
  cursorContext,
  selectionWords,
  spellcheck,
  showRuler,
  onChangeZoom,
  onOpenWordCount,
  onTogglePageless,
  onToggleBottomPanel,
  onToggleSpellcheck,
  onToggleRuler,
  onToggleFocusMode,
}) => {
  const modeCls =
    mode === 'editing'
      ? 'bg-[var(--ide-accent)] text-white'
      : 'bg-[var(--ide-bg-elevated)] text-[var(--ide-text-secondary)]';

  const modeText = mode === 'editing' ? 'CAKRAWALA' : 'READ-ONLY';

  return (
    <footer className="no-print flex h-[24px] shrink-0 select-none items-center justify-between border-t border-[var(--ide-border)] bg-[var(--ide-bg-shell)] pr-2.5 text-[11px] text-[var(--ide-text-secondary)]">
      <div className="flex h-full min-w-0 items-center">
        {/* Far-left Mode Pill */}
        <span
          className={`flex h-full items-center px-2.5 font-mono text-[10px] font-semibold tracking-wider ${modeCls}`}
        >
          {modeText}
        </span>

        {/* Slide / Halaman & AI Panel Toggle */}
        <button
          type="button"
          data-testid="status-bar-panel-toggle-btn"
          onClick={onToggleBottomPanel}
          title={
            !isWelcomeActive && docKind === 'presentation'
              ? 'Buka Daftar Slide & Generate AI (Ctrl+J)'
              : 'Buka Panel Halaman & AI (Ctrl+J)'
          }
          className="flex h-full items-center gap-1.5 px-2.5 font-mono text-[10.5px] transition hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
        >
          {!isWelcomeActive && docKind === 'presentation' ? (
            <Presentation className="h-3 w-3 text-[var(--ide-accent)]" />
          ) : (
            <Layers className="h-3 w-3 text-[var(--ide-accent)]" />
          )}
          <span>
            {!isWelcomeActive && docKind === 'presentation'
              ? `Slide (${slideCount ?? 1})`
              : 'Halaman & AI'}
          </span>
        </button>

        {!isWelcomeActive && (
          <>
            <span className="h-3 w-px bg-[var(--ide-border)]" />
            <button
              type="button"
              onClick={onTogglePageless}
              title={
                docKind === 'presentation'
                  ? `Rasio Slide ${aspectRatio}`
                  : 'Toggle Paged / Pageless layout'
              }
              className="inline-flex h-full items-center gap-1 px-2.5 transition hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
            >
              {docKind === 'presentation' ? (
                <Presentation className="h-3 w-3 text-[var(--ide-text-muted)]" />
              ) : (
                <FileText className="h-3 w-3 text-[var(--ide-text-muted)]" />
              )}
              <span className="font-mono text-[10.5px]">
                {docKind === 'presentation'
                  ? `Slides ${aspectRatio}`
                  : pageSetup.pageless
                    ? 'Pageless'
                    : `${resolvePaperDimensions(pageSetup).label}${
                        pageSetup.paperSize === 'custom'
                          ? ` (${resolvePaperDimensions(pageSetup).sublabel})`
                          : ''
                      }`}
              </span>
            </button>

            <span className="hidden h-3 w-px bg-[var(--ide-border)] md:inline-block" />
            <span className="hidden truncate px-2.5 font-mono text-[10.5px] text-[var(--ide-text-muted)] md:inline-block">
              {cursorContext}
              {selectionWords > 0 ? ` (${selectionWords}w selected)` : ''}
            </span>
          </>
        )}
      </div>

      {/* Right Status Telemetry */}
      <div className="flex h-full items-center gap-1">
        {!isWelcomeActive && (
          <>
            <button
              type="button"
              onClick={onOpenWordCount}
              title="Click for detailed document statistics (Ctrl+Shift+C)"
              className="h-full px-2 font-mono text-[10.5px] tabular-nums transition hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
            >
              {stats.words.toLocaleString()}w · {stats.characters.toLocaleString()}c ·{' '}
              {stats.readingTimeMinutes}m
            </button>

            <button
              type="button"
              onClick={onToggleSpellcheck}
              title="Toggle native spellcheck"
              className={`hidden h-full items-center gap-1 px-2 font-mono text-[10.5px] transition hover:bg-[var(--ide-bg-hover)] sm:inline-flex ${
                spellcheck ? 'text-[var(--ide-text-secondary)]' : 'text-[var(--ide-text-muted)]'
              }`}
            >
              <SpellCheck className="h-3 w-3" />
              <span>{spellcheck ? 'Spell' : 'Spell Off'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleRuler}
              title="Toggle horizontal ruler"
              className={`hidden h-full items-center gap-1 px-2 font-mono text-[10.5px] transition hover:bg-[var(--ide-bg-hover)] lg:inline-flex ${
                showRuler ? 'text-[var(--ide-text-secondary)]' : 'text-[var(--ide-text-muted)]'
              }`}
            >
              <Ruler className="h-3 w-3" />
              <span>Ruler</span>
            </button>

            <div className="flex h-full items-center gap-1 pl-1">
              <button
                type="button"
                onClick={() => onChangeZoom(Math.max(50, zoom - 10))}
                title="Zoom out"
                className="inline-flex h-5 w-5 items-center justify-center rounded hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
              >
                <Minus className="h-3 w-3" />
              </button>
              <input
                type="range"
                min={50}
                max={200}
                step={5}
                value={zoom}
                onChange={(e) => onChangeZoom(Number(e.target.value))}
                className="hidden h-1 w-16 cursor-pointer accent-[var(--ide-accent)] sm:block"
              />
              <button
                type="button"
                onClick={() => onChangeZoom(100)}
                title="Reset zoom to 100%"
                className="w-9 rounded py-0.5 text-center font-mono text-[10.5px] tabular-nums hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
              >
                {zoom}%
              </button>
              <button
                type="button"
                onClick={() => onChangeZoom(Math.min(200, zoom + 10))}
                title="Zoom in"
                className="inline-flex h-5 w-5 items-center justify-center rounded hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
              >
                <Plus className="h-3 w-3" />
              </button>
            </div>
          </>
        )}

        <button
          type="button"
          onClick={onToggleFocusMode}
          title="Toggle Zen / Focus Mode"
          className="inline-flex h-full items-center gap-1 px-2 font-mono text-[10.5px] text-[var(--ide-text-muted)] transition hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
        >
          <Maximize2 className="h-3 w-3" />
          <span className="hidden sm:inline">Zen</span>
        </button>
      </div>
    </footer>
  );
};
