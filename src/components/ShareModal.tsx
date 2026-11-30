import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  Globe,
  Link2,
  Lock,
  Mail,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { AVATAR_COLORS } from '../constants/editor';
import type { CollaboratorRole, DocumentRecord, ShareSettings } from '../types/document';
import { copyTextSafely, createShareUrl } from '../utils/shareCodec';
import { generateId } from '../utils/storage';

interface ShareModalProps {
  isOpen: boolean;
  doc: DocumentRecord;
  onClose: () => void;
  onUpdateShare: (share: ShareSettings) => void;
}

interface SelectOption {
  value: string;
  label: string;
}

const CleanSelect: React.FC<{
  value: string;
  onChange: (val: string) => void;
  options: SelectOption[];
  ariaLabel?: string;
  className?: string;
  borderless?: boolean;
}> = ({ value, onChange, options, ariaLabel, className = '', borderless = false }) => (
  <div className={`relative inline-flex items-center ${className}`}>
    <select
      value={value}
      aria-label={ariaLabel}
      onChange={(e) => onChange(e.target.value)}
      className={`h-8 w-full appearance-none bg-[var(--ide-bg-input)] pr-8 pl-3 text-xs font-medium text-[var(--ide-text)] outline-none transition ${
        borderless
          ? 'hover:bg-[var(--ide-bg-hover)]'
          : 'rounded border border-[var(--ide-border)] hover:border-[var(--ide-border-strong)] focus:border-[var(--ide-accent)]'
      }`}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
    <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ide-text-muted)]" />
  </div>
);

export const ShareModal: React.FC<ShareModalProps> = ({
  isOpen,
  doc,
  onClose,
  onUpdateShare,
}) => {
  const [inviteInput, setInviteInput] = useState('');
  const [inviteRole, setInviteRole] = useState<'editor' | 'commenter' | 'viewer'>('editor');
  const [inviteNote, setInviteNote] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [invitedBanner, setInvitedBanner] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const { share } = doc;

  const publicUrlInfo = useMemo(() => {
    if (!isOpen) return { url: '', portable: true, length: 0 };
    return createShareUrl(doc, { ...share, generalAccess: 'anyone' });
  }, [isOpen, doc, share]);

  if (!isOpen) return null;

  const isPublic = share.generalAccess === 'anyone';

  const handleInviteCollaborator = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = inviteInput.trim();
    if (!raw) return;

    const isEmail = raw.includes('@');
    if (isEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw)) {
      setErrorMsg('Please enter a valid email address or collaborator name.');
      return;
    }

    const email = isEmail ? raw.toLowerCase() : `${raw.toLowerCase().replace(/\s+/g, '.')}@cakrawala.local`;
    if (share.collaborators.some((c) => c.email.toLowerCase() === email)) {
      setErrorMsg('This collaborator is already invited.');
      return;
    }

    setErrorMsg('');
    const displayName = isEmail ? raw.split('@')[0] : raw;
    const color = AVATAR_COLORS[share.collaborators.length % AVATAR_COLORS.length];

    onUpdateShare({
      ...share,
      collaborators: [
        ...share.collaborators,
        {
          id: generateId('collab'),
          name: displayName,
          email,
          role: inviteRole,
          avatarColor: color,
          addedAt: new Date().toISOString(),
        },
      ],
    });
    setInviteInput('');
    setInviteNote('');
    setInvitedBanner(`Invited ${displayName} as ${inviteRole}`);
    setTimeout(() => setInvitedBanner(null), 2600);
  };

  const handleCopyInviteLink = async () => {
    const updatedShare: ShareSettings = { ...share, generalAccess: 'anyone' };
    if (!isPublic) {
      onUpdateShare(updatedShare);
    }
    const fresh = createShareUrl(doc, updatedShare);
    const ok = await copyTextSafely(fresh.url);
    if (ok) {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  const handleEmailInvite = () => {
    if (!isPublic) {
      onUpdateShare({ ...share, generalAccess: 'anyone' });
    }
    const subject = encodeURIComponent(`Collaboration invite: ${doc.title}`);
    const noteLine = inviteNote.trim() ? `\n\nMessage:\n${inviteNote.trim()}` : '';
    const body = encodeURIComponent(
      `You are invited to collaborate on "${doc.title}" (${share.linkRole} access).${noteLine}\n\nOpen collaboration link:\n${publicUrlInfo.url}`
    );
    window.open(`mailto:${inviteInput.includes('@') ? inviteInput.trim() : ''}?subject=${subject}&body=${body}`, '_self');
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-lg border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--ide-border)] px-5 py-3.5">
          <div className="flex min-w-0 items-center gap-2.5 pr-4">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-[var(--ide-bg-active)] text-[var(--ide-accent)]">
              <Users className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-semibold text-[var(--ide-text)]">
                Invite Collaborators — “{doc.title}”
              </h2>
              <p className="text-[11px] text-[var(--ide-text-muted)]">
                Add teammates with Edit, Review/Comment, or View permissions.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-[var(--ide-text-muted)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 px-5 py-4">
          {/* Invite Form */}
          <form onSubmit={handleInviteCollaborator} className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <UserPlus className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ide-text-muted)]" />
                <input
                  autoFocus
                  type="text"
                  value={inviteInput}
                  onChange={(e) => {
                    setInviteInput(e.target.value);
                    if (errorMsg) setErrorMsg('');
                  }}
                  placeholder="Enter teammate name or email…"
                  className="h-8 w-full rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] pr-3 pl-9 text-xs text-[var(--ide-text)] outline-none placeholder:text-[var(--ide-text-muted)] focus:border-[var(--ide-accent)]"
                />
              </div>
              <CleanSelect
                value={inviteRole}
                onChange={(val) => setInviteRole(val as 'editor' | 'commenter' | 'viewer')}
                ariaLabel="Collaborator role"
                className="w-32"
                options={[
                  { value: 'editor', label: 'Can Edit' },
                  { value: 'commenter', label: 'Commenter' },
                  { value: 'viewer', label: 'Viewer' },
                ]}
              />
              <button
                type="submit"
                className="h-8 rounded bg-[var(--ide-accent)] px-3.5 text-xs font-semibold text-white hover:bg-[var(--ide-accent-hover)]"
              >
                Invite
              </button>
            </div>

            <input
              type="text"
              value={inviteNote}
              onChange={(e) => setInviteNote(e.target.value)}
              placeholder="Optional note for email invite (e.g. Please review section 2)…"
              className="h-7 w-full rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-2.5 text-[11.5px] text-[var(--ide-text)] outline-none placeholder:text-[var(--ide-text-muted)] focus:border-[var(--ide-accent)]"
            />

            {errorMsg && <p className="text-[11px] text-red-400">{errorMsg}</p>}
            {invitedBanner && (
              <p className="inline-flex items-center gap-1 text-[11px] text-emerald-400">
                <Check className="h-3 w-3" /> {invitedBanner}
              </p>
            )}
          </form>

          {/* Collaborators Roster */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs font-semibold text-[var(--ide-text-secondary)]">
                Workspace Collaborators ({share.collaborators.length})
              </h3>
              <button
                type="button"
                onClick={handleEmailInvite}
                className="inline-flex items-center gap-1 rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-2 py-0.5 text-[11px] text-[var(--ide-text-secondary)] hover:border-[var(--ide-accent)] hover:text-[var(--ide-text)]"
              >
                <Mail className="h-3 w-3" /> Send Email Invite
              </button>
            </div>

            <div className="max-h-40 space-y-2 overflow-y-auto pr-1">
              {share.collaborators.map((person) => (
                <div
                  key={person.id}
                  className="flex items-center justify-between gap-3 rounded border border-[var(--ide-border)] bg-[var(--ide-bg-sidebar)] px-2.5 py-2"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      style={{ backgroundColor: person.avatarColor }}
                      className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold text-white"
                    >
                      {person.name.charAt(0).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-[var(--ide-text)]">
                        {person.name}
                      </div>
                      <div className="truncate text-[11px] text-[var(--ide-text-muted)]">
                        {person.email}
                      </div>
                    </div>
                  </div>

                  {person.role === 'owner' ? (
                    <span className="rounded bg-[var(--ide-bg-active)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--ide-accent)]">
                      Owner
                    </span>
                  ) : (
                    <div className="flex items-center gap-1">
                      <CleanSelect
                        value={person.role}
                        ariaLabel={`Role for ${person.name}`}
                        onChange={(val) => {
                          const nextRole = val as CollaboratorRole;
                          onUpdateShare({
                            ...share,
                            collaborators: share.collaborators.map((c) =>
                              c.id === person.id ? { ...c, role: nextRole } : c
                            ),
                          });
                        }}
                        className="w-28"
                        options={[
                          { value: 'editor', label: 'Can Edit' },
                          { value: 'commenter', label: 'Commenter' },
                          { value: 'viewer', label: 'Viewer' },
                        ]}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateShare({
                            ...share,
                            collaborators: share.collaborators.filter((c) => c.id !== person.id),
                          })
                        }
                        title="Remove collaborator"
                        className="rounded p-1 text-[var(--ide-text-muted)] hover:bg-red-500/15 hover:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Document Visibility: Strictly Private vs Public */}
          <div className="rounded-md border border-[var(--ide-border)] bg-[var(--ide-bg-sidebar)] p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[var(--ide-text-secondary)]">
                Access Visibility
              </span>
              <span
                className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                  isPublic
                    ? 'bg-emerald-500/15 text-emerald-400'
                    : 'bg-[var(--ide-bg-elevated)] text-[var(--ide-text-muted)]'
                }`}
              >
                {isPublic ? 'PUBLIC' : 'PRIVATE'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setCopiedLink(false);
                  onUpdateShare({ ...share, generalAccess: 'restricted' });
                }}
                className={`flex items-center gap-2 rounded border px-3 py-2 text-left transition ${
                  !isPublic
                    ? 'border-[var(--ide-accent)] bg-[var(--ide-bg-active)] text-[var(--ide-text)]'
                    : 'border-[var(--ide-border)] bg-[var(--ide-bg-input)] text-[var(--ide-text-secondary)] hover:border-[var(--ide-border-strong)]'
                }`}
              >
                <Lock className={`h-3.5 w-3.5 shrink-0 ${!isPublic ? 'text-[var(--ide-accent)]' : ''}`} />
                <div className="min-w-0">
                  <div className="text-xs font-semibold">Private</div>
                  <div className="truncate text-[10.5px] text-[var(--ide-text-muted)]">
                    Invited only
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setCopiedLink(false);
                  onUpdateShare({ ...share, generalAccess: 'anyone' });
                }}
                className={`flex items-center gap-2 rounded border px-3 py-2 text-left transition ${
                  isPublic
                    ? 'border-emerald-500/70 bg-emerald-500/10 text-[var(--ide-text)]'
                    : 'border-[var(--ide-border)] bg-[var(--ide-bg-input)] text-[var(--ide-text-secondary)] hover:border-[var(--ide-border-strong)]'
                }`}
              >
                <Globe className={`h-3.5 w-3.5 shrink-0 ${isPublic ? 'text-emerald-400' : ''}`} />
                <div className="min-w-0">
                  <div className="text-xs font-semibold">Public</div>
                  <div className="truncate text-[10.5px] text-[var(--ide-text-muted)]">
                    Anyone with link
                  </div>
                </div>
              </button>
            </div>

            {isPublic && (
              <div className="flex items-center justify-between gap-2 border-t border-[var(--ide-border)] pt-2">
                <span className="text-[11px] text-[var(--ide-text-muted)]">
                  Public link permission:
                </span>
                <CleanSelect
                  value={share.linkRole}
                  ariaLabel="Public link role"
                  onChange={(val) => {
                    setCopiedLink(false);
                    onUpdateShare({
                      ...share,
                      generalAccess: 'anyone',
                      linkRole: val as 'viewer' | 'commenter' | 'editor',
                    });
                  }}
                  className="w-36"
                  options={[
                    { value: 'editor', label: 'Can Edit' },
                    { value: 'commenter', label: 'Can Comment' },
                    { value: 'viewer', label: 'Can View' },
                  ]}
                />
              </div>
            )}

            {isPublic && !publicUrlInfo.portable && (
              <p className="rounded bg-amber-500/15 px-2.5 py-1.5 text-[11px] text-amber-300">
                Large embedded media detected — this link syncs across local browser tabs.
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-[var(--ide-border)] px-5 py-3">
          {isPublic ? (
            <button
              type="button"
              onClick={handleCopyInviteLink}
              className="inline-flex items-center gap-1.5 rounded border border-[var(--ide-accent)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ide-accent)] transition hover:bg-[var(--ide-bg-active)]"
            >
              {copiedLink ? <Check className="h-3.5 w-3.5" /> : <Link2 className="h-3.5 w-3.5" />}
              {copiedLink ? 'Public link copied' : 'Copy Public Link'}
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-[11px] text-[var(--ide-text-muted)]">
              <Lock className="h-3 w-3" /> Private access active
            </span>
          )}

          <button
            type="button"
            onClick={onClose}
            className="rounded bg-[var(--ide-accent)] px-5 py-1.5 text-xs font-semibold text-white hover:bg-[var(--ide-accent-hover)]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
