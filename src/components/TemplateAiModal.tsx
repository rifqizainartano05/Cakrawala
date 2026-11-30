import React, { useEffect, useState } from 'react';
import type { JSONContent } from '@tiptap/core';
import { CheckCircle2, Eye, EyeOff, FileText, KeyRound, Loader2, Sparkles, X } from 'lucide-react';
import type { DocumentTemplate } from '../types/document';
import {
  generateTemplateWithGroq,
  getStoredGroqApiKey,
  GROQ_MODEL_OPTIONS,
  setStoredGroqApiKey,
} from '../utils/groqAi';

interface TemplateAiModalProps {
  template: DocumentTemplate | null;
  onClose: () => void;
  onUseStarter: (template: DocumentTemplate) => void;
  onCreateGenerated: (
    template: DocumentTemplate,
    generated: { title: string; content: JSONContent }
  ) => void;
}

export const TemplateAiModal: React.FC<TemplateAiModalProps> = ({
  template,
  onClose,
  onUseStarter,
  onCreateGenerated,
}) => {
  const [topicOrRole, setTopicOrRole] = useState('');
  const [details, setDetails] = useState('');
  const [language, setLanguage] = useState<'Indonesian' | 'English'>('Indonesian');
  const [model, setModel] = useState<string>(GROQ_MODEL_OPTIONS[0].id);
  const [atsOptimized, setAtsOptimized] = useState(true);
  const [apiKey, setApiKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!template) return;
    setTopicOrRole('');
    setDetails('');
    setErrorMsg(null);
    setLoading(false);
    setAtsOptimized(template.id === 'resume' || template.id === 'formal-letter');
    setApiKey(getStoredGroqApiKey());
  }, [template]);

  if (!template) return null;

  const isResume = template.id === 'resume';
  const isSlides = template.docKind === 'presentation';

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!apiKey.trim()) {
      setErrorMsg('Masukkan Groq API Key (gsk_…) untuk generate otomatis dengan Groq AI.');
      return;
    }

    setStoredGroqApiKey(apiKey);
    setLoading(true);
    try {
      const result = await generateTemplateWithGroq({
        apiKey,
        model,
        template,
        topicOrRole,
        details,
        language,
        atsOptimized,
      });
      onCreateGenerated(template, result);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menghubungi Groq AI.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onMouseDown={(e) => {
        if (!loading && e.target === e.currentTarget) onClose();
      }}
    >
      <form
        onSubmit={handleGenerate}
        className="table-picker-popover flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-lg border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[var(--ide-border)] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded bg-[var(--ide-bg-active)] text-[var(--ide-accent)]">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[var(--ide-text)]">
                {template.name} — Groq AI
              </h2>
              <p className="text-[11px] text-[var(--ide-text-muted)]">
                {isSlides
                  ? 'Buat rangkaian Slide 1 sampai selesai otomatis dengan Groq AI'
                  : isResume
                  ? 'Buat CV standar ATS otomatis dengan AI Groq atau pakai template dasar'
                  : 'Generate isi dokumen otomatis terstruktur dengan AI Groq'}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            aria-label="Close Groq template modal"
            className="rounded p-1 text-[var(--ide-text-muted)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)] disabled:opacity-40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3.5 overflow-y-auto px-5 py-4 text-xs">
          <div>
            <label className="mb-1 block font-medium text-[var(--ide-text-secondary)]">
              {isSlides
                ? 'Topik / Judul Presentasi'
                : isResume
                ? 'Posisi / Target Pekerjaan'
                : 'Topik / Judul Dokumen'}
            </label>
            <input
              type="text"
              value={topicOrRole}
              onChange={(e) => setTopicOrRole(e.target.value)}
              placeholder={
                isResume
                  ? 'Contoh: Backend Engineer (Go, PostgreSQL) / UI Designer'
                  : `Contoh: ${template.title}`
              }
              className="h-8 w-full rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-3 text-[var(--ide-text)] outline-none placeholder:text-[var(--ide-text-muted)] focus:border-[var(--ide-accent)]"
            />
          </div>

          <div>
            <label className="mb-1 block font-medium text-[var(--ide-text-secondary)]">
              {isResume
                ? 'Pengalaman, Skill, Pendidikan (opsional)'
                : 'Detail / Poin Penting / Konteks (opsional)'}
            </label>
            <textarea
              rows={3}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder={
                isResume
                  ? 'Contoh: Nama Budi Santoso, 4 tahun di React & TypeScript, lulusan S1 Informatika, pernah optimasi performa 50%… (kosongkan untuk dibuatkan contoh lengkap)'
                  : 'Tuliskan konteks atau kebutuhan dokumen Anda…'
              }
              className="w-full resize-none rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] p-2.5 text-[var(--ide-text)] outline-none placeholder:text-[var(--ide-text-muted)] focus:border-[var(--ide-accent)]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-medium text-[var(--ide-text-secondary)]">Bahasa Dokumen</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as 'Indonesian' | 'English')}
                className="h-8 w-full rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-2 text-[var(--ide-text)] outline-none focus:border-[var(--ide-accent)]"
              >
                <option value="Indonesian">Bahasa Indonesia</option>
                <option value="English">English</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block font-medium text-[var(--ide-text-secondary)]">Model Groq</label>
              <select
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="h-8 w-full rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-2 text-[var(--ide-text)] outline-none focus:border-[var(--ide-accent)]"
              >
                {GROQ_MODEL_OPTIONS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {!isSlides && (
            <label className="flex cursor-pointer items-center justify-between rounded-md border border-[var(--ide-border)] bg-[var(--ide-bg-sidebar)] px-3 py-2.5">
              <div>
                <div className="font-semibold text-[var(--ide-text)]">Mode Standar ATS-Compliant</div>
                <div className="text-[11px] text-[var(--ide-text-muted)]">
                  Struktur 1 kolom bersih, heading terstandar, dan kata kunci ramah sistem ATS
                </div>
              </div>
              <input
                type="checkbox"
                checked={atsOptimized}
                onChange={(e) => setAtsOptimized(e.target.checked)}
                className="h-4 w-4 rounded accent-[var(--ide-accent)]"
              />
            </label>
          )}

          {/* Groq API Key Config */}
          <div className="rounded-md border border-[var(--ide-border)] bg-[var(--ide-bg-sidebar)] p-3">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--ide-text)]">
                <KeyRound className="h-3.5 w-3.5 text-[var(--ide-accent)]" />
                Groq API Key
              </span>
              {apiKey.trim() ? (
                <span className="inline-flex items-center gap-1 text-[10.5px] font-medium text-emerald-400">
                  <CheckCircle2 className="h-3 w-3" /> Disimpan lokal di browser
                </span>
              ) : (
                <span className="text-[10.5px] text-[var(--ide-text-muted)]">
                  Ambil key gratis di console.groq.com
                </span>
              )}
            </div>
            <div className="relative flex items-center gap-1.5">
              <input
                type={showKey ? 'text' : 'password'}
                value={apiKey}
                onChange={(e) => {
                  setApiKey(e.target.value);
                  setStoredGroqApiKey(e.target.value);
                }}
                placeholder="gsk_xxxxxxxxxxxxxxxxxxxxxxxx"
                aria-label="Groq API Key"
                className="h-8 flex-1 rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] pr-8 pl-2.5 font-mono text-[11px] text-[var(--ide-text)] outline-none placeholder:text-[var(--ide-text-muted)] focus:border-[var(--ide-accent)]"
              />
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                aria-label={showKey ? 'Hide API key' : 'Show API key'}
                className="rounded p-1.5 text-[var(--ide-text-muted)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
              >
                {showKey ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>

          {errorMsg && (
            <div className="rounded border border-red-500/40 bg-red-500/10 px-3 py-2 text-[11.5px] text-red-400">
              {errorMsg}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ide-border)] bg-[var(--ide-bg-shell)] px-5 py-3">
          <button
            type="button"
            disabled={loading}
            onClick={() => {
              onUseStarter(template);
              onClose();
            }}
            className="inline-flex items-center gap-1.5 rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-3 py-1.5 text-xs font-medium text-[var(--ide-text-secondary)] hover:border-[var(--ide-accent)] hover:text-[var(--ide-text)] disabled:opacity-40"
          >
            <FileText className="h-3.5 w-3.5" />
            Pakai Template Bawaan
          </button>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded bg-[var(--ide-accent)] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[var(--ide-accent-hover)] disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Generating…</span>
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                <span>Generate dengan Groq AI</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
