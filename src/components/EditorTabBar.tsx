import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronRight,
  Compass,
  FileCode2,
  FileSpreadsheet,
  FileText,
  Maximize2,
  Minimize2,
  Plus,
  Presentation,
  Star,
  X,
} from 'lucide-react';
import { resolvePaperDimensions } from '../constants/editor';
import type { DocumentKind, DocumentRecord, HeadingOutlineItem } from '../types/document';
import { WELCOME_TAB_ID } from './PrimarySidebar';

interface EditorTabBarProps {
  openTabIds: string[];
  activeTabId: string;
  documents: DocumentRecord[];
  activeDoc: DocumentRecord;
  saveState: 'saved' | 'saving';
  canEdit: boolean;
  outline: HeadingOutlineItem[];
  activeHeadingId: string | null;
  zoom: number;
  focusMode: boolean;
  onSelectTab: (tabId: string) => void;
  onCloseTab: (tabId: string) => void;
  onNewBlank: () => void;
  onRenameDoc: (title: string) => void;
  onJumpToHeading: (pos: number) => void;
  onOpenQuickOpen: () => void;
  onOpenPageSetup: () => void;
  onToggleFocusMode: () => void;
}

function renderTabKindIcon(kind: DocumentKind | undefined, isActive: boolean) {
  const cls = `h-3.5 w-3.5 shrink-0 ${
    isActive ? 'text-[var(--ide-accent)]' : 'text-[var(--ide-text-muted)]'
  }`;
  if (kind === 'presentation') return <Presentation className={cls} />;
  if (kind === 'spreadsheet') return <FileSpreadsheet className={cls} />;
  if (kind === 'spec') return <FileCode2 className={cls} />;
  return <FileText className={cls} />;
}

export const EditorTabBar: React.FC<EditorTabBarProps> = ({
  openTabIds,
  activeTabId,
  documents,
  activeDoc,
  saveState,
  canEdit,
  outline,
  activeHeadingId,
  zoom,
  focusMode,
  onSelectTab,
  onCloseTab,
  onNewBlank,
  onRenameDoc,
  onJumpToHeading,
  onOpenQuickOpen,
  onOpenPageSetup,
  onToggleFocusMode,
}) => {
  const [renamingTabId, setRenamingTabId] = useState<string | null>(null);
  const [titleDraft, setTitleDraft] = useState(activeDoc.title);
  const [headingDropdownOpen, setHeadingDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setTitleDraft(activeDoc.title);
    setRenamingTabId(null);
  }, [activeDoc.id, activeDoc.title]);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setHeadingDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const commitRename = () => {
    setRenamingTabId(null);
    const trimmed = titleDraft.trim() || 'Untitled Document';
    setTitleDraft(trimmed);
    if (trimmed !== activeDoc.title) {
      onRenameDoc(trimmed);
    }
  };

  const isWelcomeActive = activeTabId === WELCOME_TAB_ID;
  const activeHeading = outline.find((h) => h.id === activeHeadingId) || null;
  const paperDims = resolvePaperDimensions(activeDoc.pageSetup);

  return (
    <div className="no-print relative z-[35] shrink-0 select-none">
      {/* VS Code Tab Strip */}
      <div className="flex h-[35px] items-stretch justify-between border-b border-[var(--ide-border)] bg-[var(--ide-bg-tab-well)]">
        <div className="flex min-w-0 flex-1 items-stretch overflow-x-auto [scrollbar-width:none]">
          {openTabIds.map((tabId) => {
            const isWelcome = tabId === WELCOME_TAB_ID;
            const tabDoc = isWelcome
              ? null
              : tabId === activeDoc.id
              ? activeDoc
              : documents.find((d) => d.id === tabId);
            if (!isWelcome && !tabDoc) return null;

            const isActive = activeTabId === tabId;
            const isRenaming = !isWelcome && renamingTabId === tabId && isActive && canEdit;

            return (
              <div
                key={tabId}
                onMouseDown={(e) => {
                  if (e.button === 1) {
                    e.preventDefault();
                    onCloseTab(tabId);
                  }
                }}
                onClick={() => !isRenaming && onSelectTab(tabId)}
                onDoubleClick={() => {
                  if (!isWelcome && isActive && canEdit) {
                    setTitleDraft(tabDoc!.title);
                    setRenamingTabId(tabId);
                  }
                }}
                title={
                  isWelcome
                    ? 'Welcome Start Page'
                    : `${tabDoc!.title}${canEdit ? ' (Double-click active tab to rename)' : ''}`
                }
                className={`group relative flex max-w-[210px] min-w-[115px] cursor-pointer items-center gap-1.5 border-r border-[var(--ide-border)] px-3 text-[12px] transition-colors ${
                  isActive
                    ? 'border-t-2 border-t-[var(--ide-accent)] bg-[var(--ide-bg-tab-active)] text-[var(--ide-text)]'
                    : 'border-t-2 border-t-transparent bg-[var(--ide-bg-tab-well)] text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]'
                }`}
              >
                {isWelcome ? (
                  <Compass className="h-3.5 w-3.5 shrink-0 text-[var(--ide-accent)]" />
                ) : (
                  renderTabKindIcon(tabDoc?.docKind, isActive)
                )}

                {isRenaming ? (
                  <input
                    autoFocus
                    value={titleDraft}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => setTitleDraft(e.target.value)}
                    onBlur={commitRename}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitRename();
                      if (e.key === 'Escape') {
                        setTitleDraft(tabDoc!.title);
                        setRenamingTabId(null);
                      }
                    }}
                    className="h-5 w-full min-w-[70px] rounded border border-[var(--ide-accent)] bg-[var(--ide-bg-input)] px-1 text-[11.5px] font-medium text-[var(--ide-text)] outline-none"
                  />
                ) : (
                  <span className="truncate font-medium">
                    {isWelcome ? 'Welcome' : tabDoc!.title}
                  </span>
                )}

                {!isWelcome && tabDoc!.starred && !isRenaming && (
                  <Star className="h-2.5 w-2.5 shrink-0 fill-amber-400 text-amber-400" />
                )}

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onCloseTab(tabId);
                  }}
                  title="Close tab (Alt+W)"
                  aria-label={`Close ${isWelcome ? 'Welcome' : tabDoc!.title}`}
                  className={`ml-auto shrink-0 rounded p-0.5 transition ${
                    isActive && saveState === 'saving' && !isWelcome
                      ? 'text-[var(--ide-accent)]'
                      : isActive
                      ? 'text-[var(--ide-text-muted)] opacity-80 hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]'
                      : 'text-[var(--ide-text-muted)] opacity-0 hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)] group-hover:opacity-100'
                  }`}
                >
                  {isActive && saveState === 'saving' && !isWelcome ? (
                    <span className="block h-2 w-2 rounded-full bg-[var(--ide-accent)]" />
                  ) : (
                    <X className="h-3 w-3" />
                  )}
                </button>
              </div>
            );
          })}

          <button
            type="button"
            data-testid="tabbar-new-blank-btn"
            onClick={onNewBlank}
            title="New Blank (Pilih Dokumen, Slide, atau Spreadsheet) (Ctrl+Alt+N)"
            aria-label="New Blank"
            className="inline-flex w-8 shrink-0 items-center justify-center text-[var(--ide-text-muted)] transition hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Right Tab Action (Zen Mode) */}
        <div className="flex shrink-0 items-center border-l border-[var(--ide-border)] bg-[var(--ide-bg-tab-well)] px-1.5">
          <button
            type="button"
            onClick={onToggleFocusMode}
            title={focusMode ? 'Exit Zen Mode' : 'Zen / Focus Mode'}
            className={`inline-flex h-6 w-6 items-center justify-center rounded transition ${
              focusMode
                ? 'bg-[var(--ide-bg-active)] text-[var(--ide-accent)]'
                : 'text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]'
            }`}
          >
            {focusMode ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* VS Code Breadcrumbs Bar (Active Document) */}
      {!isWelcomeActive && !focusMode && (
        <div className="flex h-[25px] items-center justify-between border-b border-[var(--ide-border)] bg-[var(--ide-bg-tab-active)] px-3 text-[11px] text-[var(--ide-text-muted)]">
          <div className="flex min-w-0 items-center gap-1">
            <button
              type="button"
              onClick={onOpenQuickOpen}
              className="shrink-0 transition hover:text-[var(--ide-text)]"
            >
              workspace
            </button>
            <ChevronRight className="h-3 w-3 shrink-0 opacity-60" />
            <button
              type="button"
              onClick={() => canEdit && setRenamingTabId(activeDoc.id)}
              title={canEdit ? 'Click to rename document' : activeDoc.title}
              className="max-w-[220px] truncate font-medium text-[var(--ide-text-secondary)] transition hover:text-[var(--ide-text)]"
            >
              {activeDoc.title}
            </button>

            {outline.length > 0 && activeDoc.docKind !== 'presentation' && (
              <>
                <ChevronRight className="h-3 w-3 shrink-0 opacity-60" />
                <div ref={dropdownRef} className="relative min-w-0">
                  <button
                    type="button"
                    onClick={() => setHeadingDropdownOpen((v) => !v)}
                    className="flex max-w-[260px] items-center gap-1 truncate rounded px-1 py-0.5 text-[var(--ide-text-secondary)] transition hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
                  >
                    <span className="font-mono text-[9.5px] text-[var(--ide-accent)]">
                      H{activeHeading?.level ?? outline[0].level}
                    </span>
                    <span className="truncate">
                      {activeHeading?.text ?? outline[0].text}
                    </span>
                  </button>

                  {headingDropdownOpen && (
                    <div className="absolute left-0 top-full z-50 mt-1 max-h-64 w-72 overflow-y-auto rounded-md border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] py-1 shadow-xl">
                      <div className="border-b border-[var(--ide-border)] px-2.5 py-1 text-[10px] font-semibold tracking-wider text-[var(--ide-text-muted)] uppercase">
                        Jump to section
                      </div>
                      {outline.map((h) => (
                        <button
                          key={h.id}
                          type="button"
                          onClick={() => {
                            onJumpToHeading(h.pos);
                            setHeadingDropdownOpen(false);
                          }}
                          style={{ paddingLeft: `${Math.max(0, h.level - 1) * 10 + 10}px` }}
                          className={`flex w-full items-center gap-1.5 py-1.5 pr-2.5 text-left text-[11.5px] transition ${
                            h.id === activeHeadingId
                              ? 'bg-[var(--ide-bg-active)] text-[var(--ide-accent)]'
                              : 'text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]'
                          }`}
                        >
                          <span className="font-mono text-[9.5px] text-[var(--ide-text-muted)]">
                            H{h.level}
                          </span>
                          <span className="truncate">{h.text}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          <div className="hidden items-center gap-2 font-mono text-[10.5px] sm:flex">
            {activeDoc.docKind !== 'presentation' && (
              <>
                <button
                  type="button"
                  onClick={onOpenPageSetup}
                  disabled={!canEdit}
                  className="rounded px-1.5 py-0.5 transition hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)] disabled:hover:bg-transparent"
                >
                  {activeDoc.pageSetup.pageless
                    ? 'Pageless'
                    : `${paperDims.label} · ${activeDoc.pageSetup.orientation}`}
                </button>
                <span className="opacity-40">|</span>
              </>
            )}
            <span>{zoom}%</span>
          </div>
        </div>
      )}
    </div>
  );
};
