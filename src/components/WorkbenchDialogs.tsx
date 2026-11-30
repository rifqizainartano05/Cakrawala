import React, { useEffect, useState } from 'react';
import { Check, CircleUser, Monitor, Moon, Settings, Sun, X } from 'lucide-react';
import { AVATAR_COLORS } from '../constants/editor';
import type { UserProfile } from '../types/document';

interface ProfileDialogProps {
  isOpen: boolean;
  profile: UserProfile;
  onSave: (next: UserProfile) => void;
  onClose: () => void;
}

export const ProfileDialog: React.FC<ProfileDialogProps> = ({
  isOpen,
  profile,
  onSave,
  onClose,
}) => {
  const [name, setName] = useState(profile.name);
  const [email, setEmail] = useState(profile.email);
  const [role, setRole] = useState(profile.role);
  const [avatarColor, setAvatarColor] = useState(profile.avatarColor);

  useEffect(() => {
    if (isOpen) {
      setName(profile.name);
      setEmail(profile.email);
      setRole(profile.role);
      setAvatarColor(profile.avatarColor);
    }
  }, [isOpen, profile]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      name: name.trim() || 'You (Owner)',
      email: email.trim() || 'owner@cakrawala.local',
      role: role.trim() || 'Document Owner',
      avatarColor,
    });
    onClose();
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-lg border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--ide-border)] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded bg-[var(--ide-bg-active)] text-[var(--ide-accent)]">
              <CircleUser className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-[var(--ide-text)]">User Profile</h2>
              <p className="text-[11px] text-[var(--ide-text-muted)]">
                Displayed in Edit Activity logs, version checkpoints, and collaboration.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile dialog"
            className="rounded p-1 text-[var(--ide-text-muted)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 px-5 py-4">
          <div className="flex items-center gap-3 rounded border border-[var(--ide-border)] bg-[var(--ide-bg-sidebar)] p-3">
            <span
              style={{ backgroundColor: avatarColor }}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
            >
              {(name.trim() || 'Y').charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-[var(--ide-text)]">
                {name.trim() || 'You (Owner)'}
              </div>
              <div className="truncate text-[11px] text-[var(--ide-text-muted)]">
                {role.trim() || 'Document Owner'} · {email.trim() || 'owner@cakrawala.local'}
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium text-[var(--ide-text-secondary)]">
              Display Name
            </label>
            <input
              autoFocus
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name shown on edits…"
              className="h-8 w-full rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-3 text-xs text-[var(--ide-text)] outline-none focus:border-[var(--ide-accent)]"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[var(--ide-text-secondary)]">
                Email / Handle
              </label>
              <input
                type="text"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                className="h-8 w-full rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-2.5 text-xs text-[var(--ide-text)] outline-none focus:border-[var(--ide-accent)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[var(--ide-text-secondary)]">
                Role / Title
              </label>
              <input
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="Editor, Lead, Author…"
                className="h-8 w-full rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-2.5 text-xs text-[var(--ide-text)] outline-none focus:border-[var(--ide-accent)]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-medium text-[var(--ide-text-secondary)]">
              Badge Color
            </label>
            <div className="flex items-center gap-2">
              {AVATAR_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setAvatarColor(color)}
                  style={{ backgroundColor: color }}
                  aria-label={`Select badge color ${color}`}
                  className={`flex h-6 w-6 items-center justify-center rounded-full border transition ${
                    avatarColor === color
                      ? 'scale-110 border-white ring-2 ring-[var(--ide-accent)]'
                      : 'border-transparent opacity-80 hover:opacity-100'
                  }`}
                >
                  {avatarColor === color && <Check className="h-3 w-3 text-white" />}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-[var(--ide-border)] pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded border border-[var(--ide-border)] px-3.5 py-1.5 text-xs font-medium text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded bg-[var(--ide-accent)] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[var(--ide-accent-hover)]"
            >
              Save Profile
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface SettingsDialogProps {
  isOpen: boolean;
  ideTheme: 'dark' | 'light';
  darkPaper: boolean;
  showRuler: boolean;
  spellcheck: boolean;
  zoom: number;
  onSetIdeTheme: (theme: 'dark' | 'light') => void;
  onToggleDarkPaper: () => void;
  onToggleRuler: () => void;
  onToggleSpellcheck: () => void;
  onSetZoom: (zoom: number) => void;
  onOpenPageSetup: () => void;
  onClose: () => void;
}

export const SettingsDialog: React.FC<SettingsDialogProps> = ({
  isOpen,
  ideTheme,
  darkPaper,
  showRuler,
  spellcheck,
  zoom,
  onSetIdeTheme,
  onToggleDarkPaper,
  onToggleRuler,
  onToggleSpellcheck,
  onSetZoom,
  onOpenPageSetup,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-lg border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--ide-border)] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded bg-[var(--ide-bg-active)] text-[var(--ide-accent)]">
              <Settings className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-[var(--ide-text)]">Workbench Settings</h2>
              <p className="text-[11px] text-[var(--ide-text-muted)]">
                Configure IDE theme, document surface, ruler, and editing preferences.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings dialog"
            className="rounded p-1 text-[var(--ide-text-muted)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 px-5 py-4 text-xs">
          {/* Theme */}
          <div className="flex items-center justify-between rounded border border-[var(--ide-border)] bg-[var(--ide-bg-sidebar)] px-3 py-2.5">
            <div>
              <div className="font-medium text-[var(--ide-text)]">Color Theme</div>
              <div className="text-[11px] text-[var(--ide-text-muted)]">IDE shell appearance</div>
            </div>
            <div className="inline-flex overflow-hidden rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] p-0.5">
              <button
                type="button"
                onClick={() => onSetIdeTheme('dark')}
                className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-[11px] font-medium transition ${
                  ideTheme === 'dark'
                    ? 'bg-[var(--ide-accent)] text-white'
                    : 'text-[var(--ide-text-secondary)] hover:text-[var(--ide-text)]'
                }`}
              >
                <Moon className="h-3 w-3" /> Dark
              </button>
              <button
                type="button"
                onClick={() => onSetIdeTheme('light')}
                className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-[11px] font-medium transition ${
                  ideTheme === 'light'
                    ? 'bg-[var(--ide-accent)] text-white'
                    : 'text-[var(--ide-text-secondary)] hover:text-[var(--ide-text)]'
                }`}
              >
                <Sun className="h-3 w-3" /> Light
              </button>
            </div>
          </div>

          {/* Toggles */}
          {[
            {
              label: 'Night Paper Canvas',
              desc: 'Low-glare dark paper surface for screen reading',
              checked: darkPaper,
              onToggle: onToggleDarkPaper,
            },
            {
              label: 'Horizontal Margin Ruler',
              desc: 'Show interactive inch ruler above active sheet',
              checked: showRuler,
              onToggle: onToggleRuler,
            },
            {
              label: 'Native Spellcheck',
              desc: 'Highlight spelling hints inside ProseMirror editor',
              checked: spellcheck,
              onToggle: onToggleSpellcheck,
            },
          ].map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={item.onToggle}
              className="flex w-full items-center justify-between rounded border border-[var(--ide-border)] bg-[var(--ide-bg-sidebar)] px-3 py-2.5 text-left transition hover:border-[var(--ide-border-strong)]"
            >
              <div>
                <div className="font-medium text-[var(--ide-text)]">{item.label}</div>
                <div className="text-[11px] text-[var(--ide-text-muted)]">{item.desc}</div>
              </div>
              <span
                className={`inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition ${
                  item.checked ? 'bg-[var(--ide-accent)] justify-end' : 'bg-[var(--ide-border-strong)] justify-start'
                }`}
              >
                <span className="h-4 w-4 rounded-full bg-white" />
              </span>
            </button>
          ))}

          {/* Zoom */}
          <div className="flex items-center justify-between rounded border border-[var(--ide-border)] bg-[var(--ide-bg-sidebar)] px-3 py-2.5">
            <div className="flex items-center gap-2">
              <Monitor className="h-3.5 w-3.5 text-[var(--ide-text-muted)]" />
              <div>
                <div className="font-medium text-[var(--ide-text)]">Document Zoom</div>
                <div className="text-[11px] text-[var(--ide-text-muted)]">Canvas magnification scale</div>
              </div>
            </div>
            <div className="flex items-center gap-1">
              {[75, 90, 100, 125, 150].map((z) => (
                <button
                  key={z}
                  type="button"
                  onClick={() => onSetZoom(z)}
                  className={`rounded border px-2 py-0.5 font-mono text-[10.5px] transition ${
                    zoom === z
                      ? 'border-[var(--ide-accent)] bg-[var(--ide-bg-active)] text-[var(--ide-accent)] font-semibold'
                      : 'border-[var(--ide-border)] text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)]'
                  }`}
                >
                  {z}%
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-[var(--ide-border)] px-5 py-3">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenPageSetup();
            }}
            className="rounded border border-[var(--ide-border)] px-3 py-1.5 text-xs font-medium text-[var(--ide-text-secondary)] hover:border-[var(--ide-accent)] hover:text-[var(--ide-text)]"
          >
            Document Page Setup…
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded bg-[var(--ide-accent)] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[var(--ide-accent-hover)]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
