import React, { useEffect, useRef, useState } from 'react';
import type { Editor } from '@tiptap/react';
import { ChevronDown, ChevronUp, Replace, X } from 'lucide-react';
import type { SearchStorage } from '../editor/extensions/SearchReplace';

interface FindReplaceBarProps {
  editor: Editor | null;
  isOpen: boolean;
  showReplace: boolean;
  canEdit: boolean;
  onClose: () => void;
  onToggleReplace: (v: boolean) => void;
}

export const FindReplaceBar: React.FC<FindReplaceBarProps> = ({
  editor,
  isOpen,
  showReplace,
  canEdit,
  onClose,
  onToggleReplace,
}) => {
  const [query, setQuery] = useState('');
  const [replaceText, setReplaceText] = useState('');
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [matchInfo, setMatchInfo] = useState({ total: 0, current: 0 });
  const inputRef = useRef<HTMLInputElement>(null);

  const syncMatchInfo = () => {
    if (!editor) return;
    const storage = (editor.storage as any).searchReplace as SearchStorage | undefined;
    if (!storage) return;
    setMatchInfo({
      total: storage.matches.length,
      current: storage.matches.length > 0 ? storage.currentIndex + 1 : 0,
    });
  };

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 20);
      if (editor) {
        const { from, to } = editor.state.selection;
        if (to > from && to - from < 80) {
          const selected = editor.state.doc.textBetween(from, to, ' ');
          if (selected.trim()) {
            setQuery(selected);
            editor.commands.setSearchTerm(selected);
            syncMatchInfo();
          }
        }
      }
    } else if (editor) {
      editor.commands.clearSearch();
      setMatchInfo({ total: 0, current: 0 });
    }
  }, [isOpen]);

  useEffect(() => {
    if (!editor || !isOpen) return;
    const onTx = () => syncMatchInfo();
    editor.on('transaction', onTx);
    return () => {
      editor.off('transaction', onTx);
    };
  }, [editor, isOpen]);

  if (!isOpen || !editor) return null;

  const handleQueryChange = (val: string) => {
    setQuery(val);
    editor.commands.setSearchTerm(val);
    syncMatchInfo();
  };

  const toggleCase = () => {
    const next = !caseSensitive;
    setCaseSensitive(next);
    editor.commands.setSearchCaseSensitive(next);
    syncMatchInfo();
  };

  return (
    <div className="no-print fixed right-6 top-28 z-40 w-80 rounded-md border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] p-2.5 shadow-2xl">
      <div className="flex items-center gap-1.5">
        <div className="relative flex-1">
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => handleQueryChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                if (e.shiftKey) editor.commands.prevSearchMatch();
                else editor.commands.nextSearchMatch();
                syncMatchInfo();
              } else if (e.key === 'Escape') {
                onClose();
              }
            }}
            placeholder="Find in document…"
            className="h-7 w-full rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] pr-14 pl-2.5 text-[12px] text-[var(--ide-text)] outline-none placeholder:text-[var(--ide-text-muted)] focus:border-[var(--ide-accent)]"
          />
          <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 font-mono text-[10.5px] text-[var(--ide-text-muted)]">
            {query ? `${matchInfo.current}/${matchInfo.total}` : ''}
          </span>
        </div>

        <button
          type="button"
          onClick={toggleCase}
          title="Match case"
          className={`inline-flex h-7 w-7 items-center justify-center rounded border text-[11px] font-semibold transition ${
            caseSensitive
              ? 'border-[var(--ide-accent)] bg-[var(--ide-bg-active)] text-[var(--ide-accent)]'
              : 'border-[var(--ide-border)] text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)]'
          }`}
        >
          Aa
        </button>

        <button
          type="button"
          onClick={() => {
            editor.commands.prevSearchMatch();
            syncMatchInfo();
          }}
          disabled={matchInfo.total === 0}
          title="Previous match (Shift+Enter)"
          className="inline-flex h-7 w-6 items-center justify-center rounded text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)] disabled:opacity-35"
        >
          <ChevronUp className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={() => {
            editor.commands.nextSearchMatch();
            syncMatchInfo();
          }}
          disabled={matchInfo.total === 0}
          title="Next match (Enter)"
          className="inline-flex h-7 w-6 items-center justify-center rounded text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)] disabled:opacity-35"
        >
          <ChevronDown className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={onClose}
          title="Close (Esc)"
          className="inline-flex h-7 w-6 items-center justify-center rounded text-[var(--ide-text-muted)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {canEdit && (
        <div className="mt-2">
          {!showReplace ? (
            <button
              type="button"
              onClick={() => onToggleReplace(true)}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--ide-text-muted)] hover:text-[var(--ide-text)]"
            >
              <Replace className="h-3 w-3" /> Show replace
            </button>
          ) : (
            <div className="space-y-2 border-t border-[var(--ide-border)] pt-2">
              <input
                type="text"
                value={replaceText}
                onChange={(e) => setReplaceText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') onClose();
                }}
                placeholder="Replace with…"
                className="h-7 w-full rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-2.5 text-[12px] text-[var(--ide-text)] outline-none placeholder:text-[var(--ide-text-muted)] focus:border-[var(--ide-accent)]"
              />
              <div className="flex items-center justify-end gap-1.5">
                <button
                  type="button"
                  disabled={matchInfo.total === 0}
                  onClick={() => {
                    editor.commands.replaceCurrentMatch(replaceText);
                    syncMatchInfo();
                  }}
                  className="rounded border border-[var(--ide-border)] px-2.5 py-1 text-[11px] font-medium text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)] disabled:opacity-40"
                >
                  Replace
                </button>
                <button
                  type="button"
                  disabled={matchInfo.total === 0}
                  onClick={() => {
                    editor.commands.replaceAllMatches(replaceText);
                    syncMatchInfo();
                  }}
                  className="rounded bg-[var(--ide-accent)] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[var(--ide-accent-hover)] disabled:opacity-40"
                >
                  Replace all
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
