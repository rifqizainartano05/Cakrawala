import React, { useEffect, useState } from 'react';
import { FileText, Link2, Table2, Upload, X } from 'lucide-react';
import { SPECIAL_CHARACTER_GROUPS } from '../constants/editor';
import { DOCUMENT_TEMPLATES } from '../data/templates';
import type { DocumentStats, DocumentTemplate } from '../types/document';
import { AnimatedTableGridPicker } from './AnimatedTableGridPicker';

/* ---------------- Word Count Dialog ---------------- */
export const WordCountDialog: React.FC<{
  isOpen: boolean;
  stats: DocumentStats;
  onClose: () => void;
}> = ({ isOpen, stats, onClose }) => {
  if (!isOpen) return null;
  const rows = [
    { label: 'Words', value: stats.words.toLocaleString() },
    { label: 'Characters', value: stats.characters.toLocaleString() },
    { label: 'Characters excluding spaces', value: stats.charactersNoSpaces.toLocaleString() },
    { label: 'Paragraphs', value: stats.paragraphs.toLocaleString() },
    { label: 'Sentences', value: stats.sentences.toLocaleString() },
    { label: 'Jumlah kanvas', value: stats.estimatedPages.toLocaleString() },
    { label: 'Estimated reading time', value: `${stats.readingTimeMinutes} min` },
  ];

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-sm rounded-lg border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--ide-border)] px-5 py-3.5">
          <h2 className="text-sm font-semibold text-[var(--ide-text)]">Word count & telemetry</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-[var(--ide-text-muted)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="divide-y divide-[var(--ide-border)] px-5 py-2">
          {rows.map((r) => (
            <div key={r.label} className="flex items-center justify-between py-2.5 text-xs">
              <span className="text-[var(--ide-text-secondary)]">{r.label}</span>
              <span className="font-mono font-semibold text-[var(--ide-text)]">{r.value}</span>
            </div>
          ))}
        </div>
        <div className="flex justify-end border-t border-[var(--ide-border)] px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded bg-[var(--ide-accent)] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[var(--ide-accent-hover)]"
          >
            OK
          </button>
        </div>
      </div>
    </div>
  );
};

/* ---------------- Templates Gallery Dialog ---------------- */
export const TemplatesDialog: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onSelectTemplate: (template: DocumentTemplate) => void;
}> = ({ isOpen, onClose, onSelectTemplate }) => {
  const [cat, setCat] = useState<'All' | 'General' | 'Work' | 'Personal'>('All');
  if (!isOpen) return null;

  const list = DOCUMENT_TEMPLATES.filter((t) => cat === 'All' || t.category === cat);

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-2xl rounded-lg border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--ide-border)] px-5 py-3.5">
          <div>
            <h2 className="text-sm font-semibold text-[var(--ide-text)]">Template gallery</h2>
            <p className="text-[11.5px] text-[var(--ide-text-muted)]">
              Pilih template siap pakai: Resume, CV, Brosur, Surat, Catatan, Proposal, Laporan, atau Skripsi.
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

        <div className="flex gap-1.5 border-b border-[var(--ide-border)] px-5 py-2 text-xs font-medium">
          {(['All', 'General', 'Work', 'Personal'] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCat(c)}
              className={`rounded px-3 py-1 transition ${
                cat === c
                  ? 'bg-[var(--ide-bg-active)] text-[var(--ide-accent)]'
                  : 'text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)]'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="grid max-h-[60vh] grid-cols-1 gap-3 overflow-y-auto p-5 sm:grid-cols-2">
          {list.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => {
                onSelectTemplate(tpl);
                onClose();
              }}
              className="group flex flex-col items-start rounded-md border border-[var(--ide-border)] bg-[var(--ide-bg-sidebar)] p-4 text-left transition hover:border-[var(--ide-accent)] hover:bg-[var(--ide-bg-elevated)]"
            >
              <div className="mb-2 flex w-full items-center justify-between">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded bg-[var(--ide-bg-active)] text-[var(--ide-accent)]">
                  <FileText className="h-4 w-4" />
                </span>
                <span className="rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--ide-text-muted)]">
                  {tpl.category}
                </span>
              </div>
              <div className="text-sm font-semibold text-[var(--ide-text)] group-hover:text-[var(--ide-accent)]">
                {tpl.name}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[var(--ide-text-muted)]">
                {tpl.description}
              </p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ---------------- Insert Image Dialog ---------------- */
export const InsertImageDialog: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onInsert: (opts: { src: string; alt: string; widthPct: string }) => void;
}> = ({ isOpen, onClose, onInsert }) => {
  const [tab, setTab] = useState<'upload' | 'url'>('upload');
  const [url, setUrl] = useState('');
  const [alt, setAlt] = useState('');
  const [widthPct, setWidthPct] = useState('75%');
  const [previewSrc, setPreviewSrc] = useState('');

  useEffect(() => {
    if (isOpen) {
      setUrl('');
      setAlt('');
      setWidthPct('75%');
      setPreviewSrc('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleFile = (file: File) => {
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPreviewSrc(reader.result);
        if (!alt) setAlt(file.name.replace(/\.[^.]+$/, ''));
      }
    };
    reader.readAsDataURL(file);
  };

  const finalSrc = tab === 'upload' ? previewSrc : url.trim();

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-lg border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--ide-border)] px-5 py-3.5">
          <h2 className="text-sm font-semibold text-[var(--ide-text)]">Insert image</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-[var(--ide-text-muted)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 px-5 py-4 text-xs">
          <div className="grid grid-cols-2 gap-1 rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] p-0.5 font-medium">
            <button
              type="button"
              onClick={() => setTab('upload')}
              className={`rounded-[3px] py-1.5 ${
                tab === 'upload'
                  ? 'bg-[var(--ide-bg-active)] text-[var(--ide-accent)]'
                  : 'text-[var(--ide-text-muted)]'
              }`}
            >
              Upload from device
            </button>
            <button
              type="button"
              onClick={() => setTab('url')}
              className={`rounded-[3px] py-1.5 ${
                tab === 'url'
                  ? 'bg-[var(--ide-bg-active)] text-[var(--ide-accent)]'
                  : 'text-[var(--ide-text-muted)]'
              }`}
            >
              By image URL
            </button>
          </div>

          {tab === 'upload' ? (
            <label
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const file = e.dataTransfer.files[0];
                if (file) handleFile(file);
              }}
              className="flex cursor-pointer flex-col items-center justify-center rounded-md border-2 border-dashed border-[var(--ide-border-strong)] bg-[var(--ide-bg-input)] px-4 py-6 text-center transition hover:border-[var(--ide-accent)]"
            >
              <Upload className="mb-2 h-6 w-6 text-[var(--ide-text-muted)]" />
              <span className="font-medium text-[var(--ide-text)]">
                Click to choose or drag an image here
              </span>
              <span className="mt-0.5 text-[11px] text-[var(--ide-text-muted)]">
                PNG, JPG, WebP, GIF, SVG
              </span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFile(file);
                }}
              />
            </label>
          ) : (
            <div>
              <label className="mb-1 block font-medium text-[var(--ide-text-secondary)]">
                Image URL
              </label>
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com/diagram.png"
                className="h-8 w-full rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-3 text-[var(--ide-text)] outline-none placeholder:text-[var(--ide-text-muted)] focus:border-[var(--ide-accent)]"
              />
            </div>
          )}

          {finalSrc && (
            <div className="overflow-hidden rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] p-2">
              <img src={finalSrc} alt="Preview" className="mx-auto max-h-36 rounded object-contain" />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-medium text-[var(--ide-text-secondary)]">
                Alt text
              </label>
              <input
                type="text"
                value={alt}
                onChange={(e) => setAlt(e.target.value)}
                placeholder="Describe image…"
                className="h-8 w-full rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-2.5 text-[var(--ide-text)] outline-none placeholder:text-[var(--ide-text-muted)] focus:border-[var(--ide-accent)]"
              />
            </div>
            <div>
              <label className="mb-1 block font-medium text-[var(--ide-text-secondary)]">
                Initial width
              </label>
              <select
                value={widthPct}
                onChange={(e) => setWidthPct(e.target.value)}
                className="h-8 w-full rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-2 text-[var(--ide-text)] outline-none"
              >
                <option value="25%">25% (Small)</option>
                <option value="50%">50% (Medium)</option>
                <option value="75%">75% (Large)</option>
                <option value="100%">100% (Full width)</option>
              </select>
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
            disabled={!finalSrc}
            onClick={() => {
              onInsert({ src: finalSrc, alt: alt.trim() || 'Image', widthPct });
              onClose();
            }}
            className="rounded bg-[var(--ide-accent)] px-5 py-1.5 text-xs font-semibold text-white hover:bg-[var(--ide-accent-hover)] disabled:opacity-40"
          >
            Insert
          </button>
        </div>
      </div>
    </div>
  );
};

/* ---------------- Insert Link Dialog ---------------- */
export const InsertLinkDialog: React.FC<{
  isOpen: boolean;
  initialUrl: string;
  initialText: string;
  hasActiveLink: boolean;
  onClose: () => void;
  onApply: (url: string, text?: string) => void;
  onRemove: () => void;
}> = ({ isOpen, initialUrl, initialText, hasActiveLink, onClose, onApply, onRemove }) => {
  const [url, setUrl] = useState(initialUrl);
  const [text, setText] = useState(initialText);

  useEffect(() => {
    if (isOpen) {
      setUrl(initialUrl);
      setText(initialText);
    }
  }, [isOpen, initialUrl, initialText]);

  if (!isOpen) return null;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    let trimmed = url.trim();
    if (!trimmed) return;
    if (!/^https?:\/\//i.test(trimmed) && !trimmed.startsWith('mailto:') && !trimmed.startsWith('#')) {
      trimmed = `https://${trimmed}`;
    }
    onApply(trimmed, text.trim() || undefined);
    onClose();
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <form
        onSubmit={submit}
        className="w-full max-w-sm rounded-lg border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[var(--ide-border)] px-5 py-3.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--ide-text)]">
            <Link2 className="h-4 w-4 text-[var(--ide-accent)]" />
            <span>{hasActiveLink ? 'Edit link' : 'Insert link'}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-[var(--ide-text-muted)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 px-5 py-4 text-xs">
          <div>
            <label className="mb-1 block font-medium text-[var(--ide-text-secondary)]">
              Display text
            </label>
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Text to display"
              className="h-8 w-full rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-3 text-[var(--ide-text)] outline-none placeholder:text-[var(--ide-text-muted)] focus:border-[var(--ide-accent)]"
            />
          </div>
          <div>
            <label className="mb-1 block font-medium text-[var(--ide-text-secondary)]">URL</label>
            <input
              autoFocus
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com"
              className="h-8 w-full rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-3 text-[var(--ide-text)] outline-none placeholder:text-[var(--ide-text-muted)] focus:border-[var(--ide-accent)]"
            />
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-[var(--ide-border)] px-5 py-3">
          {hasActiveLink ? (
            <button
              type="button"
              onClick={() => {
                onRemove();
                onClose();
              }}
              className="rounded px-3 py-1.5 text-xs font-medium text-red-400 hover:bg-red-500/15"
            >
              Remove link
            </button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded px-3 py-1.5 text-xs font-medium text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!url.trim()}
              className="rounded bg-[var(--ide-accent)] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[var(--ide-accent-hover)] disabled:opacity-40"
            >
              Apply
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

/* ---------------- Special Characters Dialog ---------------- */
export const SpecialCharsDialog: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onInsertSymbol: (symbol: string) => void;
}> = ({ isOpen, onClose, onInsertSymbol }) => {
  if (!isOpen) return null;
  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-lg border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--ide-border)] px-5 py-3.5">
          <h2 className="text-sm font-semibold text-[var(--ide-text)]">Special characters</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-[var(--ide-text-muted)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="max-h-[60vh] space-y-4 overflow-y-auto px-5 py-4">
          {SPECIAL_CHARACTER_GROUPS.map((grp) => (
            <div key={grp.group}>
              <div className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-[var(--ide-text-muted)]">
                {grp.group}
              </div>
              <div className="grid grid-cols-8 gap-1.5">
                {grp.chars.map((ch) => (
                  <button
                    key={ch.name}
                    type="button"
                    title={ch.name}
                    onClick={() => onInsertSymbol(ch.symbol)}
                    className="flex h-9 items-center justify-center rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] text-base text-[var(--ide-text)] hover:border-[var(--ide-accent)] hover:bg-[var(--ide-bg-active)]"
                  >
                    {ch.symbol}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ---------------- Keyboard Shortcuts Dialog ---------------- */
export const ShortcutsDialog: React.FC<{
  isOpen: boolean;
  onClose: () => void;
}> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;
  const groups = [
    {
      title: 'IDE Workbench',
      items: [
        ['Create Format / Quick Open', 'Ctrl + P'],
        ['Command Palette', 'Ctrl + Shift + P'],
        ['Search Across Workspace', 'Ctrl + Shift + F'],
        ['Toggle Primary Sidebar', 'Ctrl + Shift + B'],
        ['Buka / Tutup Panel Slide & AI', 'Ctrl + J'],
        ['Workbench Settings', 'Ctrl + ,'],
        ['Close Active Tab', 'Alt + W'],
      ],
    },
    {
      title: 'Text Formatting',
      items: [
        ['Bold / Italic / Underline', 'Ctrl + B / I / U'],
        ['Inline code', 'Ctrl + E'],
        ['Clear formatting', 'Ctrl + \\'],
        ['Insert link', 'Ctrl + K'],
      ],
    },
    {
      title: 'Editing & Document',
      items: [
        ['Undo / Redo', 'Ctrl + Z / Ctrl + Y'],
        ['Indent / Outdent', 'Tab / Shift + Tab'],
        ['Batas halaman', 'Ctrl + Enter'],
        ['Find / Replace', 'Ctrl + F / Ctrl + H'],
        ['Add review comment', 'Ctrl + Alt + M'],
        ['Save version snapshot', 'Ctrl + S'],
        ['Word count', 'Ctrl + Shift + C'],
      ],
    },
  ];

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-2xl rounded-lg border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--ide-border)] px-5 py-3.5">
          <h2 className="text-sm font-semibold text-[var(--ide-text)]">Keyboard shortcuts</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-[var(--ide-text-muted)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="grid max-h-[65vh] grid-cols-1 gap-5 overflow-y-auto p-5 sm:grid-cols-3">
          {groups.map((g) => (
            <div key={g.title} className="space-y-1.5">
              <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--ide-text-muted)]">
                {g.title}
              </div>
              {g.items.map(([label, keys]) => (
                <div key={label} className="flex items-center justify-between gap-2 rounded py-1 text-[11.5px]">
                  <span className="text-[var(--ide-text-secondary)]">{label}</span>
                  <kbd className="shrink-0 rounded border border-[var(--ide-kbd-border)] bg-[var(--ide-kbd-bg)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--ide-text)]">
                    {keys}
                  </kbd>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ---------------- Animated Insert Table Dialog ---------------- */
export const InsertTableDialog: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onInsert: (rows: number, cols: number, withHeaderRow: boolean) => void;
}> = ({ isOpen, onClose, onInsert }) => {
  if (!isOpen) return null;
  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="table-picker-popover w-[312px] max-w-[92vw] rounded-lg border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] shadow-2xl">
        <div className="flex items-center justify-between gap-4 border-b border-[var(--ide-border)] px-4 py-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--ide-text)]">
            <Table2 className="h-4 w-4 text-[var(--ide-accent)]" />
            <span>Insert table</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close insert table modal"
            className="rounded p-1 text-[var(--ide-text-muted)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-4">
          <AnimatedTableGridPicker
            onInsert={(rows, cols, withHeaderRow) => {
              onInsert(rows, cols, withHeaderRow);
              onClose();
            }}
            onCancel={onClose}
          />
        </div>
      </div>
    </div>
  );
};
