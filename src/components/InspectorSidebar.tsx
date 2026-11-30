import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  ClipboardList,
  Link2,
  Lock,
  MessageSquare,
  Plus,
  Send,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import {
  MARGIN_PRESETS,
  PAGE_COLOR_OPTIONS,
  PAPER_DIMENSIONS,
  resolvePaperDimensions,
} from '../constants/editor';
import type {
  DocumentComment,
  DocumentRecord,
  DocumentStats,
  EditorMode,
  HeaderFooterAlignment,
  HeaderFooterConfig,
  MarginPreset,
  Orientation,
  PageNumberFormat,
  PageSetup,
  PaperSize,
  UserProfile,
} from '../types/document';
import { formatRelativeTime } from '../utils/storage';

export type RightInspectorTab = 'inspector' | 'comments' | 'activity';

interface InspectorSidebarProps {
  panel: RightInspectorTab | null;
  width: number;
  onChangePanel: (tab: RightInspectorTab) => void;
  onClose: () => void;
  mode: EditorMode;
  doc: DocumentRecord;
  userProfile: UserProfile;
  stats: DocumentStats;
  onUpdatePageSetup: (next: PageSetup) => void;
  onUpdateHeaderFooter: (next: HeaderFooterConfig) => void;
  onOpenFullPageSetup: () => void;
  comments: DocumentComment[];
  activeCommentId: string | null;
  pendingQuote: string | null;
  onSubmitNewComment: (text: string) => void;
  onCancelNewComment: () => void;
  onSelectComment: (id: string) => void;
  onReplyComment: (commentId: string, text: string) => void;
  onToggleResolveComment: (commentId: string) => void;
  onDeleteComment: (commentId: string) => void;
  hasTaskLinkAccess: boolean;
  isOwnerSession: boolean;
  onOpenCollaborate?: () => void;
  onAddTask: (task: {
    assignee: string;
    assigneeEmail?: string;
    assigneeColor?: string;
    time: string;
    day: number;
    month: number;
    year: number;
    note: string;
  }) => void;
  onToggleTaskComplete: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onActivateTaskLink: () => void;
  onCopyTaskLink: () => void;
}

const INDONESIAN_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export const InspectorSidebar: React.FC<InspectorSidebarProps> = ({
  panel,
  width,
  onChangePanel,
  onClose,
  mode,
  doc,
  stats,
  onUpdatePageSetup,
  onUpdateHeaderFooter,
  onOpenFullPageSetup,
  comments,
  activeCommentId,
  pendingQuote,
  onSubmitNewComment,
  onCancelNewComment,
  onSelectComment,
  onReplyComment,
  onToggleResolveComment,
  onDeleteComment,
  hasTaskLinkAccess,
  isOwnerSession,
  onOpenCollaborate,
  onAddTask,
  onToggleTaskComplete,
  onDeleteTask,
  onActivateTaskLink,
  onCopyTaskLink,
}) => {
  const [filter, setFilter] = useState<'open' | 'resolved' | 'all'>('open');
  const [newCommentText, setNewCommentText] = useState('');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const collaborators = doc.share?.collaborators || [];
  const defaultAssignee =
    collaborators.find((c) => c.role !== 'owner') || collaborators[0];

  const nowInit = new Date();
  const [taskAssigneeId, setTaskAssigneeId] = useState<string>(defaultAssignee?.id || '');
  const [taskTime, setTaskTime] = useState<string>(
    `${String(nowInit.getHours()).padStart(2, '0')}:${String(nowInit.getMinutes()).padStart(2, '0')}`
  );
  const [taskDay, setTaskDay] = useState<number>(nowInit.getDate());
  const [taskMonth, setTaskMonth] = useState<number>(nowInit.getMonth() + 1);
  const [taskYear, setTaskYear] = useState<number>(nowInit.getFullYear());
  const [taskNote, setTaskNote] = useState<string>('');
  const [taskError, setTaskError] = useState<string>('');
  const [copiedTaskLink, setCopiedTaskLink] = useState(false);

  if (!panel) return null;

  const canComment = mode !== 'viewing';
  const canEdit = mode === 'editing';
  const openCommentsCount = comments.filter((c) => !c.resolved).length;
  const tasksList = doc.tasks || [];
  const openTasksCount = tasksList.filter((t) => !t.completed).length;

  const resolvedAssignee =
    collaborators.find((c) => c.id === taskAssigneeId) || defaultAssignee;

  const handleSubmitTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasTaskLinkAccess) return;
    const cleanNote = taskNote.trim();
    if (!cleanNote) {
      setTaskError('Keterangan tugas wajib diisi.');
      return;
    }
    const safeDay = Math.max(1, Math.min(31, Number(taskDay) || 1));
    const safeMonth = Math.max(1, Math.min(12, Number(taskMonth) || 1));
    const safeYear = Math.max(2000, Math.min(2100, Number(taskYear) || new Date().getFullYear()));
    const safeTime = /^\d{2}:\d{2}$/.test(taskTime) ? taskTime : '09:00';
    setTaskError('');
    onAddTask({
      assignee: resolvedAssignee?.name || 'Pemegang Link',
      assigneeEmail: resolvedAssignee?.email,
      assigneeColor: resolvedAssignee?.avatarColor,
      time: safeTime,
      day: safeDay,
      month: safeMonth,
      year: safeYear,
      note: cleanNote,
    });
    setTaskNote('');
  };

  const visibleComments = comments.filter((c) => {
    if (filter === 'open') return !c.resolved;
    if (filter === 'resolved') return c.resolved;
    return true;
  });

  const { pageSetup, headerFooter } = doc;

  const applyMarginPreset = (preset: MarginPreset) => {
    if (!canEdit || preset === 'custom') return;
    onUpdatePageSetup({
      ...pageSetup,
      marginPreset: preset,
      margins: { ...MARGIN_PRESETS[preset].margins },
    });
  };

  return (
    <aside
      style={{ width: `${width}px` }}
      className="no-print flex shrink-0 flex-col border-l border-[var(--ide-border)] bg-[var(--ide-bg-sidebar)] select-none"
    >
      {/* Tab Header */}
      <div className="flex h-[34px] shrink-0 items-center justify-between gap-1 border-b border-[var(--ide-border)] px-2">
        <div className="flex min-w-0 items-center gap-0.5 overflow-x-auto [scrollbar-width:none]">
          {(
            [
              {
                id: 'inspector',
                label: 'Inspector',
                badge: 0,
                icon: <SlidersHorizontal className="h-3 w-3" />,
              },
              {
                id: 'comments',
                label: 'Comments',
                badge: openCommentsCount,
                icon: <MessageSquare className="h-3 w-3" />,
              },
              {
                id: 'activity',
                label: 'Tugas',
                badge: openTasksCount,
                icon: <ClipboardList className="h-3 w-3" />,
              },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onChangePanel(t.id)}
              className={`inline-flex h-6 shrink-0 items-center gap-1 whitespace-nowrap rounded-[4px] px-2 text-[11px] font-medium transition ${
                panel === t.id
                  ? 'bg-[var(--ide-bg-active)] text-[var(--ide-accent)]'
                  : 'text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
              {t.badge > 0 && (
                <span className="rounded-full bg-amber-500/20 px-1 font-mono text-[9.5px] font-semibold text-amber-400">
                  {t.badge}
                </span>
              )}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onClose}
          title="Close Secondary Sidebar"
          className="shrink-0 rounded p-1 text-[var(--ide-text-muted)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Tab 1: Document & Page Inspector */}
      {panel === 'inspector' && (
        <div className="flex-1 space-y-4 overflow-y-auto p-3 text-[11.5px]">
          {/* Telemetry Block */}
          <div className="rounded-[6px] border border-[var(--ide-border)] bg-[var(--ide-bg-elevated)]/50 p-2.5">
            <div className="mb-2 text-[10px] font-semibold tracking-[0.06em] text-[var(--ide-text-muted)] uppercase">
              Telemetry
            </div>
            <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
              <div className="rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-2 py-1.5">
                <div className="text-[9.5px] text-[var(--ide-text-muted)]">WORDS</div>
                <div className="mt-0.5 text-[13px] font-semibold text-[var(--ide-text)]">
                  {stats.words.toLocaleString()}
                </div>
              </div>
              <div className="rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-2 py-1.5">
                <div className="text-[9.5px] text-[var(--ide-text-muted)]">KANVAS</div>
                <div className="mt-0.5 text-[13px] font-semibold text-[var(--ide-text)]">
                  {pageSetup.pageless ? '∞' : `~${stats.estimatedPages}`}
                </div>
              </div>
              <div className="rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-2 py-1.5">
                <div className="text-[9.5px] text-[var(--ide-text-muted)]">CHARS</div>
                <div className="mt-0.5 text-[13px] font-semibold text-[var(--ide-text)]">
                  {stats.characters.toLocaleString()}
                </div>
              </div>
              <div className="rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-2 py-1.5">
                <div className="text-[9.5px] text-[var(--ide-text-muted)]">READ TIME</div>
                <div className="mt-0.5 text-[13px] font-semibold text-[var(--ide-text)]">
                  {stats.readingTimeMinutes} min
                </div>
              </div>
            </div>
          </div>

          {/* Canvas & Paper Setup */}
          <div className="space-y-2.5 rounded-[6px] border border-[var(--ide-border)] bg-[var(--ide-bg-elevated)]/50 p-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold tracking-[0.06em] text-[var(--ide-text-muted)] uppercase">
                Page Geometry
              </span>
              <button
                type="button"
                disabled={!canEdit}
                onClick={onOpenFullPageSetup}
                className="text-[10.5px] text-[var(--ide-accent)] hover:underline disabled:opacity-40"
              >
                Custom…
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1 rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] p-0.5">
              <button
                type="button"
                disabled={!canEdit}
                onClick={() => onUpdatePageSetup({ ...pageSetup, pageless: false })}
                className={`rounded-[3px] py-1 text-[11px] font-medium transition ${
                  !pageSetup.pageless
                    ? 'bg-[var(--ide-bg-active)] text-[var(--ide-accent)]'
                    : 'text-[var(--ide-text-muted)] hover:text-[var(--ide-text)]'
                }`}
              >
                Kanvas
              </button>
              <button
                type="button"
                disabled={!canEdit}
                onClick={() => onUpdatePageSetup({ ...pageSetup, pageless: true })}
                className={`rounded-[3px] py-1 text-[11px] font-medium transition ${
                  pageSetup.pageless
                    ? 'bg-[var(--ide-bg-active)] text-[var(--ide-accent)]'
                    : 'text-[var(--ide-text-muted)] hover:text-[var(--ide-text)]'
                }`}
              >
                Pageless
              </button>
            </div>

            {!pageSetup.pageless && (
              <>
                <div>
                  <label className="mb-1 block text-[10.5px] text-[var(--ide-text-secondary)]">
                    Paper Size
                  </label>
                  <select
                    disabled={!canEdit}
                    aria-label="Inspector paper size"
                    value={pageSetup.paperSize}
                    onChange={(e) => {
                      const nextSize = e.target.value as PaperSize;
                      if (nextSize === 'custom') {
                        const resolved = resolvePaperDimensions(pageSetup);
                        onUpdatePageSetup({
                          ...pageSetup,
                          paperSize: 'custom',
                          customSize: pageSetup.customSize || {
                            widthIn: resolved.widthIn,
                            heightIn: resolved.heightIn,
                            unit: 'in',
                          },
                        });
                      } else {
                        onUpdatePageSetup({ ...pageSetup, paperSize: nextSize });
                      }
                    }}
                    className="h-7 w-full rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-2 text-[11.5px] text-[var(--ide-text)] outline-none focus:border-[var(--ide-accent)] disabled:opacity-50"
                  >
                    {Object.entries(PAPER_DIMENSIONS).map(([key, info]) => (
                      <option key={key} value={key}>
                        {info.label} ({info.sublabel})
                      </option>
                    ))}
                  </select>
                </div>

                {pageSetup.paperSize === 'custom' && (
                  <div className="rounded border border-[var(--ide-accent)]/40 bg-[var(--ide-bg-active)]/40 p-2 space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] font-semibold text-[var(--ide-text)]">
                      <span>Custom Dimensions</span>
                      <div className="inline-flex rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] p-0.5">
                        {(['in', 'mm'] as const).map((u) => {
                          const curUnit = pageSetup.customSize?.unit || 'in';
                          return (
                            <button
                              key={u}
                              type="button"
                              disabled={!canEdit}
                              onClick={() =>
                                onUpdatePageSetup({
                                  ...pageSetup,
                                  paperSize: 'custom',
                                  customSize: {
                                    widthIn: pageSetup.customSize?.widthIn || 8.5,
                                    heightIn: pageSetup.customSize?.heightIn || 11,
                                    unit: u,
                                  },
                                })
                              }
                              className={`rounded px-1.5 py-0 font-mono text-[9.5px] ${
                                curUnit === u
                                  ? 'bg-[var(--ide-accent)] text-white'
                                  : 'text-[var(--ide-text-muted)]'
                              }`}
                            >
                              {u}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 font-mono text-[11px]">
                      {(['widthIn', 'heightIn'] as const).map((dimKey) => {
                        const unit = pageSetup.customSize?.unit || 'in';
                        const rawIn =
                          dimKey === 'widthIn'
                            ? pageSetup.customSize?.widthIn || 8.5
                            : pageSetup.customSize?.heightIn || 11;
                        const displayVal =
                          unit === 'mm'
                            ? Math.round(rawIn * 25.4)
                            : Math.round(rawIn * 100) / 100;
                        return (
                          <label
                            key={dimKey}
                            className="flex items-center justify-between rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-2 py-1"
                          >
                            <span className="text-[10px] text-[var(--ide-text-muted)]">
                              {dimKey === 'widthIn' ? 'W' : 'H'}
                            </span>
                            <input
                              type="number"
                              step={unit === 'mm' ? '1' : '0.1'}
                              min={unit === 'mm' ? 20 : 1}
                              disabled={!canEdit}
                              value={displayVal}
                              onChange={(e) => {
                                const v = parseFloat(e.target.value);
                                if (!Number.isFinite(v) || v <= 0) return;
                                const inches = unit === 'mm' ? v / 25.4 : v;
                                onUpdatePageSetup({
                                  ...pageSetup,
                                  paperSize: 'custom',
                                  customSize: {
                                    unit,
                                    widthIn:
                                      dimKey === 'widthIn'
                                        ? Math.max(1, inches)
                                        : pageSetup.customSize?.widthIn || 8.5,
                                    heightIn:
                                      dimKey === 'heightIn'
                                        ? Math.max(1, inches)
                                        : pageSetup.customSize?.heightIn || 11,
                                  },
                                });
                              }}
                              className="w-12 bg-transparent text-right text-[var(--ide-text)] outline-none"
                            />
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-[10.5px] text-[var(--ide-text-secondary)]">
                    Orientation
                  </label>
                  <div className="grid grid-cols-2 gap-1 rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] p-0.5">
                    {(['portrait', 'landscape'] as Orientation[]).map((ori) => (
                      <button
                        key={ori}
                        type="button"
                        disabled={!canEdit}
                        onClick={() => onUpdatePageSetup({ ...pageSetup, orientation: ori })}
                        className={`rounded-[3px] py-1 text-[11px] capitalize transition ${
                          pageSetup.orientation === ori
                            ? 'bg-[var(--ide-bg-active)] font-medium text-[var(--ide-accent)]'
                            : 'text-[var(--ide-text-muted)] hover:text-[var(--ide-text)]'
                        }`}
                      >
                        {ori}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="mb-1 block text-[10.5px] text-[var(--ide-text-secondary)]">
                Margins (inches)
              </label>
              <div className="mb-1.5 grid grid-cols-4 gap-1">
                {(['normal', 'narrow', 'wide', 'custom'] as const).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    disabled={!canEdit}
                    onClick={() => applyMarginPreset(preset)}
                    className={`rounded border py-1 text-[10px] capitalize transition ${
                      pageSetup.marginPreset === preset
                        ? 'border-[var(--ide-accent)] bg-[var(--ide-bg-active)] text-[var(--ide-accent)]'
                        : 'border-[var(--ide-border)] bg-[var(--ide-bg-input)] text-[var(--ide-text-secondary)] hover:text-[var(--ide-text)]'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-1.5 font-mono text-[11px]">
                {(['top', 'bottom', 'left', 'right'] as const).map((side) => (
                  <label
                    key={side}
                    className="flex items-center justify-between rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-2 py-1"
                  >
                    <span className="capitalize text-[var(--ide-text-muted)]">{side}</span>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      max="4"
                      disabled={!canEdit}
                      value={pageSetup.margins[side]}
                      onChange={(e) => {
                        const v = Math.max(0, Math.min(4, parseFloat(e.target.value) || 0));
                        onUpdatePageSetup({
                          ...pageSetup,
                          marginPreset: 'custom',
                          margins: { ...pageSetup.margins, [side]: v },
                        });
                      }}
                      className="w-12 bg-transparent text-right text-[var(--ide-text)] outline-none"
                    />
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-[10.5px] text-[var(--ide-text-secondary)]">
                Sheet Surface Color
              </label>
              <div className="flex flex-wrap gap-1.5">
                {PAGE_COLOR_OPTIONS.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    disabled={!canEdit}
                    title={c.label}
                    onClick={() => onUpdatePageSetup({ ...pageSetup, pageColor: c.value })}
                    style={{ backgroundColor: c.value }}
                    className={`h-5 w-5 rounded border transition ${
                      pageSetup.pageColor === c.value
                        ? 'scale-110 border-[var(--ide-accent)] ring-2 ring-[var(--ide-accent)]/40'
                        : 'border-[var(--ide-border-strong)] hover:scale-105'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Custom Header, Footer & Page Numbering Config */}
          <div className="space-y-2.5 rounded-[6px] border border-[var(--ide-border)] bg-[var(--ide-bg-elevated)]/50 p-2.5">
            <div className="text-[10px] font-semibold tracking-[0.06em] text-[var(--ide-text-muted)] uppercase">
              Header, Footer & Nomor
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="flex items-center gap-1.5 text-[11.5px] text-[var(--ide-text)]">
                  <input
                    type="checkbox"
                    disabled={!canEdit}
                    checked={headerFooter.showHeader}
                    onChange={(e) =>
                      onUpdateHeaderFooter({ ...headerFooter, showHeader: e.target.checked })
                    }
                    className="h-3.5 w-3.5 accent-[var(--ide-accent)]"
                  />
                  <span>Header</span>
                </label>
                {headerFooter.showHeader && (
                  <div className="inline-flex rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] p-0.5 text-[10px]">
                    {(
                      [
                        { v: 'left', l: 'Kiri' },
                        { v: 'center', l: 'Tengah' },
                        { v: 'right', l: 'Kanan' },
                      ] as { v: HeaderFooterAlignment; l: string }[]
                    ).map((a) => (
                      <button
                        key={a.v}
                        type="button"
                        disabled={!canEdit}
                        onClick={() =>
                          onUpdateHeaderFooter({ ...headerFooter, headerAlign: a.v })
                        }
                        className={`rounded px-1.5 py-0.5 ${
                          (headerFooter.headerAlign || 'left') === a.v
                            ? 'bg-[var(--ide-accent)] text-white'
                            : 'text-[var(--ide-text-muted)]'
                        }`}
                      >
                        {a.l}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {headerFooter.showHeader && (
                <input
                  type="text"
                  disabled={!canEdit}
                  value={headerFooter.headerText}
                  onChange={(e) =>
                    onUpdateHeaderFooter({ ...headerFooter, headerText: e.target.value })
                  }
                  placeholder="Teks header kustom…"
                  className="h-7 w-full rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-2 text-[11.5px] text-[var(--ide-text)] outline-none focus:border-[var(--ide-accent)]"
                />
              )}
            </div>

            <div className="space-y-1.5 border-t border-[var(--ide-border)] pt-2">
              <div className="flex items-center justify-between gap-2">
                <label className="flex items-center gap-1.5 text-[11.5px] text-[var(--ide-text)]">
                  <input
                    type="checkbox"
                    disabled={!canEdit}
                    checked={headerFooter.showFooter}
                    onChange={(e) =>
                      onUpdateHeaderFooter({ ...headerFooter, showFooter: e.target.checked })
                    }
                    className="h-3.5 w-3.5 accent-[var(--ide-accent)]"
                  />
                  <span>Footer</span>
                </label>
                {headerFooter.showFooter && (
                  <div className="inline-flex rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] p-0.5 text-[10px]">
                    {(
                      [
                        { v: 'left', l: 'Kiri' },
                        { v: 'center', l: 'Tengah' },
                        { v: 'right', l: 'Kanan' },
                      ] as { v: HeaderFooterAlignment; l: string }[]
                    ).map((a) => (
                      <button
                        key={a.v}
                        type="button"
                        disabled={!canEdit}
                        onClick={() =>
                          onUpdateHeaderFooter({ ...headerFooter, footerAlign: a.v })
                        }
                        className={`rounded px-1.5 py-0.5 ${
                          (headerFooter.footerAlign || 'left') === a.v
                            ? 'bg-[var(--ide-accent)] text-white'
                            : 'text-[var(--ide-text-muted)]'
                        }`}
                      >
                        {a.l}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {headerFooter.showFooter && (
                <input
                  type="text"
                  disabled={!canEdit}
                  value={headerFooter.footerText}
                  onChange={(e) =>
                    onUpdateHeaderFooter({ ...headerFooter, footerText: e.target.value })
                  }
                  placeholder="Teks footer kustom…"
                  className="h-7 w-full rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-2 text-[11.5px] text-[var(--ide-text)] outline-none focus:border-[var(--ide-accent)]"
                />
              )}
            </div>

            <div className="space-y-2 border-t border-[var(--ide-border)] pt-2">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-1.5 text-[11.5px] text-[var(--ide-text)]">
                  <input
                    type="checkbox"
                    disabled={!canEdit}
                    checked={headerFooter.showPageNumbers}
                    onChange={(e) =>
                      onUpdateHeaderFooter({ ...headerFooter, showPageNumbers: e.target.checked })
                    }
                    className="h-3.5 w-3.5 accent-[var(--ide-accent)]"
                  />
                  <span>Nomor halaman</span>
                </label>
                {headerFooter.showPageNumbers && (
                  <select
                    disabled={!canEdit}
                    aria-label="Letak nomor halaman"
                    value={headerFooter.pageNumberPosition}
                    onChange={(e) =>
                      onUpdateHeaderFooter({
                        ...headerFooter,
                        pageNumberPosition: e.target.value as 'header' | 'footer',
                      })
                    }
                    className="h-6 rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-1.5 text-[10.5px] text-[var(--ide-text)] outline-none"
                  >
                    <option value="footer">Footer</option>
                    <option value="header">Header</option>
                  </select>
                )}
              </div>

              {headerFooter.showPageNumbers && (
                <div className="space-y-1.5 pl-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10.5px] text-[var(--ide-text-muted)]">Posisi</span>
                    <div className="inline-flex rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] p-0.5 text-[10px]">
                      {(
                        [
                          { v: 'left', l: 'Kiri' },
                          { v: 'center', l: 'Tengah' },
                          { v: 'right', l: 'Kanan' },
                        ] as { v: HeaderFooterAlignment; l: string }[]
                      ).map((a) => (
                        <button
                          key={a.v}
                          type="button"
                          disabled={!canEdit}
                          onClick={() =>
                            onUpdateHeaderFooter({ ...headerFooter, pageNumberAlign: a.v })
                          }
                          className={`rounded px-1.5 py-0.5 ${
                            (headerFooter.pageNumberAlign || 'right') === a.v
                              ? 'bg-[var(--ide-accent)] text-white'
                              : 'text-[var(--ide-text-muted)]'
                          }`}
                        >
                          {a.l}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10.5px] text-[var(--ide-text-muted)]">Format</span>
                    <div className="inline-flex rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] p-0.5 font-mono text-[10px]">
                      {(
                        [
                          { v: 'arabic', l: '1,2,3' },
                          { v: 'roman-lower', l: 'i,ii' },
                          { v: 'roman-upper', l: 'I,II' },
                        ] as { v: PageNumberFormat; l: string }[]
                      ).map((fmt) => (
                        <button
                          key={fmt.v}
                          type="button"
                          disabled={!canEdit}
                          onClick={() =>
                            onUpdateHeaderFooter({ ...headerFooter, pageNumberFormat: fmt.v })
                          }
                          className={`rounded px-1.5 py-0.5 ${
                            (headerFooter.pageNumberFormat || 'arabic') === fmt.v
                              ? 'bg-[var(--ide-accent)] text-white'
                              : 'text-[var(--ide-text-muted)]'
                          }`}
                        >
                          {fmt.l}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Comments */}
      {panel === 'comments' && (
        <div className="flex flex-1 flex-col overflow-hidden">
          <div className="flex gap-1 border-b border-[var(--ide-border)] px-2.5 py-2 text-[11px] font-medium">
            {(['open', 'resolved', 'all'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`rounded-[4px] px-2 py-0.5 capitalize transition ${
                  filter === f
                    ? 'bg-[var(--ide-bg-active)] text-[var(--ide-accent)]'
                    : 'text-[var(--ide-text-muted)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]'
                }`}
              >
                {f} (
                {f === 'open'
                  ? comments.filter((c) => !c.resolved).length
                  : f === 'resolved'
                  ? comments.filter((c) => c.resolved).length
                  : comments.length}
                )
              </button>
            ))}
          </div>

          <div className="flex-1 space-y-2 overflow-y-auto p-2.5">
            {canComment && pendingQuote !== null && (
              <div className="rounded-[6px] border border-amber-500/40 bg-amber-500/10 p-2.5">
                {pendingQuote && (
                  <div className="mb-2 border-l-2 border-amber-400 pl-2 text-[11px] italic text-[var(--ide-text-secondary)] line-clamp-2">
                    “{pendingQuote}”
                  </div>
                )}
                <textarea
                  autoFocus
                  rows={3}
                  value={newCommentText}
                  onChange={(e) => setNewCommentText(e.target.value)}
                  placeholder="Write a review comment…"
                  className="w-full resize-none rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] p-2 text-[11.5px] text-[var(--ide-text)] outline-none focus:border-[var(--ide-accent)]"
                />
                <div className="mt-2 flex justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setNewCommentText('');
                      onCancelNewComment();
                    }}
                    className="rounded px-2.5 py-1 text-[11px] text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={!newCommentText.trim()}
                    onClick={() => {
                      if (!newCommentText.trim()) return;
                      onSubmitNewComment(newCommentText.trim());
                      setNewCommentText('');
                    }}
                    className="rounded bg-[var(--ide-accent)] px-3 py-1 text-[11px] font-medium text-white hover:bg-[var(--ide-accent-hover)] disabled:opacity-40"
                  >
                    Comment
                  </button>
                </div>
              </div>
            )}

            {visibleComments.length === 0 ? (
              <div className="rounded border border-dashed border-[var(--ide-border)] p-5 text-center text-[11.5px] text-[var(--ide-text-muted)]">
                Select text in the document and click Comment (<code className="font-mono">Ctrl+Alt+M</code>) to start a thread.
              </div>
            ) : (
              visibleComments.map((c) => {
                const isSelected = c.id === activeCommentId;
                return (
                  <div
                    key={c.id}
                    onClick={() => onSelectComment(c.id)}
                    className={`cursor-pointer rounded-[6px] border p-2.5 transition ${
                      isSelected
                        ? 'border-amber-500/50 bg-amber-500/10'
                        : 'border-[var(--ide-border)] bg-[var(--ide-bg-elevated)]/50 hover:border-[var(--ide-border-strong)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          style={{ backgroundColor: c.authorColor }}
                          className="inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-semibold text-white"
                        >
                          {c.author.charAt(0).toUpperCase()}
                        </span>
                        <div>
                          <div className="text-[11.5px] font-semibold text-[var(--ide-text)]">
                            {c.author}
                          </div>
                          <div className="font-mono text-[10px] text-[var(--ide-text-muted)]">
                            {formatRelativeTime(c.createdAt)}
                          </div>
                        </div>
                      </div>

                      {canComment && (
                        <div
                          className="flex items-center gap-0.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => onToggleResolveComment(c.id)}
                            title={c.resolved ? 'Reopen thread' : 'Resolve thread'}
                            className={`rounded p-1 transition ${
                              c.resolved
                                ? 'text-emerald-400 hover:bg-emerald-500/15'
                                : 'text-[var(--ide-text-muted)] hover:bg-emerald-500/15 hover:text-emerald-400'
                            }`}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteComment(c.id)}
                            title="Delete comment"
                            className="rounded p-1 text-[var(--ide-text-muted)] hover:bg-red-500/15 hover:text-red-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    {c.quote && (
                      <div className="mt-2 border-l-2 border-amber-400/70 pl-2 text-[11px] italic text-[var(--ide-text-secondary)] line-clamp-2">
                        “{c.quote}”
                      </div>
                    )}

                    <p className="mt-1.5 text-[11.5px] leading-relaxed text-[var(--ide-text)]">
                      {c.content}
                    </p>

                    {c.replies.length > 0 && (
                      <div className="mt-2 space-y-1.5 border-t border-[var(--ide-border)] pt-2">
                        {c.replies.map((r) => (
                          <div key={r.id} className="text-[11px]">
                            <div className="flex items-center gap-1.5">
                              <span className="font-semibold text-[var(--ide-text)]">
                                {r.author}
                              </span>
                              <span className="font-mono text-[9.5px] text-[var(--ide-text-muted)]">
                                {formatRelativeTime(r.createdAt)}
                              </span>
                            </div>
                            <p className="mt-0.5 text-[var(--ide-text-secondary)]">{r.content}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    {canComment && !c.resolved && (
                      <div
                        className="mt-2 flex items-center gap-1 border-t border-[var(--ide-border)] pt-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="text"
                          value={replyDrafts[c.id] || ''}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({ ...prev, [c.id]: e.target.value }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && (replyDrafts[c.id] || '').trim()) {
                              onReplyComment(c.id, replyDrafts[c.id].trim());
                              setReplyDrafts((prev) => ({ ...prev, [c.id]: '' }));
                            }
                          }}
                          placeholder="Reply…"
                          className="h-6 flex-1 rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-2 text-[11px] text-[var(--ide-text)] outline-none focus:border-[var(--ide-accent)]"
                        />
                        <button
                          type="button"
                          disabled={!(replyDrafts[c.id] || '').trim()}
                          onClick={() => {
                            const txt = (replyDrafts[c.id] || '').trim();
                            if (!txt) return;
                            onReplyComment(c.id, txt);
                            setReplyDrafts((prev) => ({ ...prev, [c.id]: '' }));
                          }}
                          className="inline-flex h-6 w-6 items-center justify-center rounded border border-[var(--ide-border)] bg-[var(--ide-bg-elevated)] text-[var(--ide-text-secondary)] hover:border-[var(--ide-accent)] hover:text-[var(--ide-accent)] disabled:opacity-40"
                        >
                          <Send className="h-3 w-3" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Tab 3: Berikan Tugas (Link-Holders Only) */}
      {panel === 'activity' && (
        <div className="flex flex-1 flex-col overflow-hidden">
          <div className="flex items-center justify-between border-b border-[var(--ide-border)] px-3 py-2.5">
            <div>
              <div className="text-xs font-semibold text-[var(--ide-text)]">
                Penugasan (Khusus Pemegang Link)
              </div>
              <div className="text-[10.5px] text-[var(--ide-text-muted)]">
                Kepada, jam, tanggal, bulan, tahun &amp; keterangan
              </div>
            </div>
            <span className="rounded border border-[var(--ide-border)] bg-[var(--ide-bg-elevated)] px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-[var(--ide-accent)]">
              {openTasksCount} aktif
            </span>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-2.5">
            {!hasTaskLinkAccess ? (
              <div
                data-testid="task-link-locked"
                className="space-y-2.5 rounded-[6px] border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] p-3"
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ide-text)]">
                  <Lock className="h-3.5 w-3.5 text-amber-400" />
                  <span>Khusus Yang Punya Linknya</span>
                </div>
                <p className="text-[11px] leading-relaxed text-[var(--ide-text-secondary)]">
                  Dokumen ini masih berstatus <strong>Private</strong>. Hanya pengguna yang memiliki
                  link dokumen (akses <strong>Public</strong>) yang dapat memberikan dan mengelola tugas.
                </p>
                {isOwnerSession && (
                  <button
                    type="button"
                    data-testid="activate-task-link-btn"
                    onClick={() => {
                      onActivateTaskLink();
                      setCopiedTaskLink(true);
                      setTimeout(() => setCopiedTaskLink(false), 2500);
                    }}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded bg-[var(--ide-accent)] px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[var(--ide-accent-hover)]"
                  >
                    <Link2 className="h-3.5 w-3.5" />
                    <span>Aktifkan &amp; Salin Link Tugas</span>
                  </button>
                )}
              </div>
            ) : (
              <>
                <div
                  data-testid="task-link-active"
                  className="flex items-center justify-between gap-2 rounded-[6px] border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-[10.5px]"
                >
                  <span className="font-medium text-emerald-400">
                    Akses Link Aktif
                  </span>
                  <button
                    type="button"
                    data-testid="copy-task-link-btn"
                    onClick={() => {
                      onCopyTaskLink();
                      setCopiedTaskLink(true);
                      setTimeout(() => setCopiedTaskLink(false), 2500);
                    }}
                    className="inline-flex items-center gap-1 rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-2 py-0.5 text-[10.5px] font-medium text-[var(--ide-text)] hover:border-[var(--ide-accent)]"
                  >
                    {copiedTaskLink ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-400" />
                        <span>Tersalin</span>
                      </>
                    ) : (
                      <>
                        <Link2 className="h-3 w-3 text-[var(--ide-accent)]" />
                        <span>Salin Link</span>
                      </>
                    )}
                  </button>
                </div>

                <form
                  onSubmit={handleSubmitTask}
                  data-testid="task-create-form"
                  className="space-y-2 rounded-[6px] border border-[var(--ide-border)] bg-[var(--ide-bg-elevated)]/60 p-2.5"
                >
                  <div>
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <label className="text-[10.5px] font-medium text-[var(--ide-text-secondary)]">
                        Kepada (Collaboration)
                      </label>
                      {isOwnerSession && onOpenCollaborate && (
                        <button
                          type="button"
                          onClick={onOpenCollaborate}
                          className="text-[10px] font-medium text-[var(--ide-accent)] hover:underline"
                        >
                          + Tambah anggota
                        </button>
                      )}
                    </div>
                    <select
                      data-testid="task-input-assignee"
                      value={resolvedAssignee?.id || ''}
                      onChange={(e) => setTaskAssigneeId(e.target.value)}
                      className="h-7 w-full rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-2 text-[11px] text-[var(--ide-text)] outline-none focus:border-[var(--ide-accent)]"
                    >
                      {collaborators.map((person) => {
                        const roleTag =
                          person.role === 'owner'
                            ? 'Owner'
                            : person.role === 'editor'
                            ? 'Editor'
                            : person.role === 'commenter'
                            ? 'Commenter'
                            : 'Viewer';
                        return (
                          <option key={person.id} value={person.id}>
                            {person.name} ({roleTag})
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="mb-1 block text-[10.5px] font-medium text-[var(--ide-text-secondary)]">
                        Jam
                      </label>
                      <input
                        type="time"
                        data-testid="task-input-jam"
                        value={taskTime}
                        onChange={(e) => setTaskTime(e.target.value)}
                        className="h-7 w-full rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-2 font-mono text-[11px] text-[var(--ide-text)] outline-none focus:border-[var(--ide-accent)]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[10.5px] font-medium text-[var(--ide-text-secondary)]">
                        Tanggal
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={31}
                        data-testid="task-input-tanggal"
                        value={taskDay}
                        onChange={(e) => setTaskDay(Number(e.target.value))}
                        className="h-7 w-full rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-2 font-mono text-[11px] text-[var(--ide-text)] outline-none focus:border-[var(--ide-accent)]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="mb-1 block text-[10.5px] font-medium text-[var(--ide-text-secondary)]">
                        Bulan
                      </label>
                      <select
                        data-testid="task-input-bulan"
                        value={taskMonth}
                        onChange={(e) => setTaskMonth(Number(e.target.value))}
                        className="h-7 w-full rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-1.5 text-[11px] text-[var(--ide-text)] outline-none focus:border-[var(--ide-accent)]"
                      >
                        {INDONESIAN_MONTHS.map((name, idx) => (
                          <option key={name} value={idx + 1}>
                            {name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[10.5px] font-medium text-[var(--ide-text-secondary)]">
                        Tahun
                      </label>
                      <input
                        type="number"
                        min={2020}
                        max={2100}
                        data-testid="task-input-tahun"
                        value={taskYear}
                        onChange={(e) => setTaskYear(Number(e.target.value))}
                        className="h-7 w-full rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-2 font-mono text-[11px] text-[var(--ide-text)] outline-none focus:border-[var(--ide-accent)]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-[10.5px] font-medium text-[var(--ide-text-secondary)]">
                      Keterangan
                    </label>
                    <textarea
                      rows={2}
                      data-testid="task-input-keterangan"
                      value={taskNote}
                      onChange={(e) => {
                        setTaskNote(e.target.value);
                        if (taskError) setTaskError('');
                      }}
                      placeholder="Tulis keterangan tugas…"
                      className="w-full resize-none rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] p-2 text-[11.5px] text-[var(--ide-text)] outline-none placeholder:text-[var(--ide-text-muted)] focus:border-[var(--ide-accent)]"
                    />
                  </div>

                  {taskError && (
                    <p className="text-[10.5px] text-red-400">{taskError}</p>
                  )}

                  <button
                    type="submit"
                    data-testid="task-submit-btn"
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded bg-[var(--ide-accent)] px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[var(--ide-accent-hover)]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Berikan Tugas</span>
                  </button>
                </form>
              </>
            )}

            <div className="space-y-1.5">
              <div className="text-[10.5px] font-semibold tracking-wider text-[var(--ide-text-muted)] uppercase">
                Daftar Tugas ({tasksList.length})
              </div>
              {tasksList.length === 0 ? (
                <p className="py-4 text-center text-[11px] text-[var(--ide-text-muted)]">
                  Belum ada tugas yang diberikan.
                </p>
              ) : (
                tasksList.map((task) => {
                  const monthLabel = INDONESIAN_MONTHS[task.month - 1] || String(task.month);
                  return (
                    <div
                      key={task.id}
                      data-testid="task-item-card"
                      className="rounded-[6px] border border-[var(--ide-border)] bg-[var(--ide-bg-elevated)]/50 p-2.5"
                    >
                      <div className="flex items-start gap-2">
                        <input
                          type="checkbox"
                          disabled={!hasTaskLinkAccess}
                          checked={task.completed}
                          onChange={() => onToggleTaskComplete(task.id)}
                          aria-label="Tandai tugas selesai"
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-[var(--ide-accent)] disabled:opacity-50"
                        />
                        <div className="min-w-0 flex-1">
                          <div
                            className={`text-[11.5px] font-medium leading-snug ${
                              task.completed
                                ? 'text-[var(--ide-text-muted)] line-through'
                                : 'text-[var(--ide-text)]'
                            }`}
                          >
                            {task.note}
                          </div>
                          <div className="mt-1 font-mono text-[10.5px] font-semibold text-[var(--ide-accent)]">
                            {task.time} · {task.day} {monthLabel} {task.year}
                          </div>
                          {task.assignee && (
                            <div className="mt-1 flex items-center gap-1.5 text-[10.5px] text-[var(--ide-text-secondary)]">
                              <span
                                style={{ backgroundColor: task.assigneeColor || '#2563EB' }}
                                className="inline-block h-2 w-2 shrink-0 rounded-full"
                              />
                              <span>
                                Kepada: <strong className="font-medium text-[var(--ide-text)]">{task.assignee}</strong>
                              </span>
                            </div>
                          )}
                          <div className="mt-0.5 text-[10px] text-[var(--ide-text-muted)]">
                            Oleh {task.author}
                          </div>
                        </div>
                        {hasTaskLinkAccess && (
                          <button
                            type="button"
                            onClick={() => onDeleteTask(task.id)}
                            title="Hapus tugas"
                            className="rounded p-1 text-[var(--ide-text-muted)] hover:bg-red-500/15 hover:text-red-400"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </aside>
  );
};
