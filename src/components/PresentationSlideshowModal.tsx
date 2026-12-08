import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { JSONContent } from '@tiptap/core';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Mic,
  MicOff,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Subtitles,
  Trash2,
  X,
} from 'lucide-react';
import { splitSlidesFromJson } from './PresentationToolbar';
import {
  SlideDecorLayer,
  getSlideTransitionMeta,
  isDarkHexColor,
  renderMiniBlocks,
} from './SlidePreviewRenderer';
import type {
  SlideDecorTheme,
  SlideSubtitleCue,
  SlideTransitionEffect,
} from '../types/document';

interface PresentationSlideshowModalProps {
  isOpen: boolean;
  title: string;
  content: JSONContent;
  pageColor: string;
  aspectRatio?: '16:9' | '4:3';
  transition?: SlideTransitionEffect;
  slideTransitions?: SlideTransitionEffect[];
  decorTheme?: SlideDecorTheme;
  slideDecorThemes?: SlideDecorTheme[];
  slideSubtitles?: SlideSubtitleCue[][];
  onUpdateSlideSubtitles?: (slideIndex: number, cues: SlideSubtitleCue[]) => void;
  onClose: () => void;
}

interface SpeechRecognitionAlternativeLike {
  transcript?: string;
}

interface SpeechRecognitionResultLike {
  isFinal?: boolean;
  0?: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionInstanceLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

/** Formats non-negative seconds as MM:SS for subtitle timestamps and slide clock. */
export function formatSecondsClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function extractNodePlainText(node: JSONContent | undefined): string {
  if (!node) return '';
  if (typeof node.text === 'string') return node.text;
  if (!Array.isArray(node.content)) return '';
  return node.content.map((child) => extractNodePlainText(child)).join(' ').replace(/\s+/g, ' ').trim();
}

function collectReadableSegments(nodes: JSONContent[]): string[] {
  const segments: string[] = [];
  for (const node of nodes) {
    if (!node) continue;
    if (node.type === 'bulletList' || node.type === 'orderedList') {
      const items = Array.isArray(node.content) ? node.content : [];
      for (const item of items) {
        const line = extractNodePlainText(item);
        if (line) segments.push(line);
      }
      continue;
    }
    if (node.type === 'table') {
      const rows = Array.isArray(node.content) ? node.content : [];
      for (const row of rows.slice(0, 4)) {
        const rowText = extractNodePlainText(row);
        if (rowText) segments.push(rowText);
      }
      continue;
    }
    const raw = extractNodePlainText(node);
    if (!raw) continue;
    if (raw.length > 120) {
      const sentences = raw
        .split(/(?<=[.!?])\s+/)
        .map((s) => s.trim())
        .filter(Boolean);
      segments.push(...(sentences.length > 0 ? sentences : [raw]));
    } else {
      segments.push(raw);
    }
  }
  return segments;
}

/** Derives second-based subtitle cues directly from slide blocks when custom cues are absent. */
export function buildAutoSubtitleCues(nodes: JSONContent[], slideIndex: number): SlideSubtitleCue[] {
  const rawSegments = collectReadableSegments(nodes).slice(0, 8);
  if (rawSegments.length === 0) {
    return [
      {
        id: `auto-${slideIndex}-0`,
        startSec: 0,
        text: `Slide ${slideIndex + 1} — klik "+ Tambah" untuk menambahkan teks subtitle.`,
      },
    ];
  }
  let cursorSec = 0;
  return rawSegments.map((text, idx) => {
    const cue: SlideSubtitleCue = {
      id: `auto-${slideIndex}-${idx}`,
      startSec: cursorSec,
      text,
    };
    const wordCount = text.split(/\s+/).filter(Boolean).length;
    cursorSec += wordCount > 14 ? 5 : 4;
    return cue;
  });
}

function sortSubtitleCues(cues: SlideSubtitleCue[]): SlideSubtitleCue[] {
  return [...cues].sort((a, b) => a.startSec - b.startSec);
}

export const PresentationSlideshowModal: React.FC<PresentationSlideshowModalProps> = ({
  isOpen,
  title,
  content,
  pageColor,
  aspectRatio = '16:9',
  transition = 'fade',
  slideTransitions,
  decorTheme = 'none',
  slideDecorThemes,
  slideSubtitles,
  onUpdateSlideSubtitles,
  onClose,
}) => {
  const [slideIdx, setSlideIdx] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(true);
  const [isEditingCues, setIsEditingCues] = useState(false);
  const [draftSec, setDraftSec] = useState('0');
  const [draftText, setDraftText] = useState('');
  const [isMicListening, setIsMicListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const recognitionRef = useRef<SpeechRecognitionInstanceLike | null>(null);
  const elapsedSecRef = useRef(0);

  const slides = splitSlidesFromJson(content);

  useEffect(() => {
    elapsedSecRef.current = elapsedSec;
  }, [elapsedSec]);

  useEffect(() => {
    if (!isOpen) return;
    setSlideIdx(0);
    setElapsedSec(0);
    setIsTimerRunning(true);
    setIsEditingCues(false);
  }, [isOpen]);

  // Reset second timer cleanly on every slide transition so cue timings align per slide.
  useEffect(() => {
    if (!isOpen) return;
    setElapsedSec(0);
    setDraftSec('0');
  }, [isOpen, slideIdx]);

  useEffect(() => {
    if (!isOpen || !isTimerRunning) return;
    const timer = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isOpen, isTimerRunning]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditingInput = Boolean(
        target &&
          (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      );
      if (e.key === 'Escape') {
        if (isEditingInput) {
          target?.blur();
          return;
        }
        onClose();
      } else if (isEditingInput) {
        return;
      } else if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
        e.preventDefault();
        setSlideIdx((i) => Math.min(slides.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        setSlideIdx((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, slides.length, onClose]);

  const customCues = slideSubtitles?.[slideIdx];
  const currentNodes = slides[slideIdx] || [];
  const activeCues = useMemo(() => {
    const raw =
      customCues && customCues.length > 0
        ? customCues
        : buildAutoSubtitleCues(currentNodes, slideIdx);
    return sortSubtitleCues(raw);
  }, [customCues, currentNodes, slideIdx]);

  const activeCueIndex = useMemo(() => {
    let matched = 0;
    for (let i = 0; i < activeCues.length; i += 1) {
      if (activeCues[i].startSec <= elapsedSec) {
        matched = i;
      }
    }
    return matched;
  }, [activeCues, elapsedSec]);

  const activeCue = activeCues[activeCueIndex];

  const commitSlideCues = useCallback(
    (nextCues: SlideSubtitleCue[]) => {
      onUpdateSlideSubtitles?.(slideIdx, sortSubtitleCues(nextCues));
    },
    [onUpdateSlideSubtitles, slideIdx]
  );

  // Clean up speech recognition whenever modal closes or switches slide/stops mic.
  useEffect(() => {
    if (!isOpen && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore stop errors
      }
      recognitionRef.current = null;
      setIsMicListening(false);
      setInterimTranscript('');
    }
  }, [isOpen]);

  const speechSupported = useMemo(() => {
    if (typeof window === 'undefined') return false;
    const win = window as Window & {
      SpeechRecognition?: new () => SpeechRecognitionInstanceLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstanceLike;
    };
    return Boolean(win.SpeechRecognition || win.webkitSpeechRecognition);
  }, []);

  const toggleMicCapture = useCallback(() => {
    if (isMicListening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
      setIsMicListening(false);
      setInterimTranscript('');
      return;
    }
    const win = window as Window & {
      SpeechRecognition?: new () => SpeechRecognitionInstanceLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstanceLike;
    };
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Ctor) return;
    const rec = new Ctor();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = 'id-ID';
    rec.onresult = (ev) => {
      let interim = '';
      for (let i = ev.resultIndex; i < ev.results.length; i += 1) {
        const res = ev.results[i];
        const transcript = (res?.[0]?.transcript || '').trim();
        if (!transcript) continue;
        if (res.isFinal) {
          const base =
            customCues && customCues.length > 0 ? customCues : [];
          commitSlideCues([
            ...base,
            {
              id: `mic-${Date.now()}-${i}`,
              startSec: elapsedSecRef.current,
              text: transcript,
            },
          ]);
          setInterimTranscript('');
        } else {
          interim += (interim ? ' ' : '') + transcript;
        }
      }
      if (interim) setInterimTranscript(interim);
    };
    rec.onerror = () => {
      setIsMicListening(false);
      setInterimTranscript('');
    };
    rec.onend = () => {
      setIsMicListening(false);
      setInterimTranscript('');
    };
    recognitionRef.current = rec;
    setIsMicListening(true);
    try {
      rec.start();
    } catch {
      setIsMicListening(false);
    }
  }, [isMicListening, customCues, commitSlideCues]);

  const handleAddCue = useCallback(() => {
    const cleanText = draftText.trim();
    if (!cleanText) return;
    const parsedSec = Math.max(0, Math.floor(Number(draftSec) || 0));
    const baseCues =
      customCues && customCues.length > 0
        ? customCues
        : buildAutoSubtitleCues(currentNodes, slideIdx);
    const nextCue: SlideSubtitleCue = {
      id: `cue-${Date.now()}`,
      startSec: parsedSec,
      text: cleanText,
    };
    commitSlideCues([...baseCues, nextCue]);
    setDraftText('');
    setDraftSec(String(parsedSec + 4));
  }, [draftText, draftSec, customCues, currentNodes, slideIdx, commitSlideCues]);

  const handleCueChange = useCallback(
    (cueId: string, patch: Partial<Pick<SlideSubtitleCue, 'startSec' | 'text'>>) => {
      const updated = activeCues.map((cue) =>
        cue.id === cueId ? { ...cue, ...patch } : cue
      );
      commitSlideCues(updated);
    },
    [activeCues, commitSlideCues]
  );

  const handleDeleteCue = useCallback(
    (cueId: string) => {
      const filtered = activeCues.filter((cue) => cue.id !== cueId);
      commitSlideCues(filtered);
    },
    [activeCues, commitSlideCues]
  );

  if (!isOpen) return null;

  const isDarkSlide = isDarkHexColor(pageColor);
  const activeEffect = slideTransitions?.[slideIdx] ?? transition;
  const activeAnimMeta = getSlideTransitionMeta(activeEffect);

  return (
    <div
      data-testid="presentation-slideshow-modal"
      className="fixed inset-0 z-[100] flex flex-col items-center justify-between bg-slate-950/95 px-6 py-4"
    >
      <div className="flex w-full max-w-[1400px] shrink-0 items-center justify-between text-xs text-slate-300">
        <span className="truncate font-medium text-slate-100">{title}</span>
        <div className="flex items-center gap-3">
          {activeEffect !== 'none' && (
            <span className="rounded bg-white/10 px-2 py-0.5 font-mono text-[10px] text-slate-200">
              {activeAnimMeta.label}
            </span>
          )}
          <span className="font-mono">
            Slide {slideIdx + 1} / {slides.length}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 rounded bg-white/10 px-2.5 py-1 text-white hover:bg-white/20"
          >
            <X className="h-3.5 w-3.5" /> Tutup (Esc)
          </button>
        </div>
      </div>

      {/* Main Play Stage: Slide on the left, timed Subtitle panel on the right */}
      <div className="my-3 flex min-h-0 w-full max-w-[1400px] flex-1 flex-col items-center justify-center gap-5 lg:flex-row">
        <div
          data-testid="slideshow-slide-stage"
          className="flex h-full min-w-0 flex-1 items-center justify-center"
        >
          <div
            key={`${slideIdx}-${activeEffect}`}
            style={{
              backgroundColor: pageColor || '#FFFFFF',
              color: isDarkSlide ? '#F8FAFC' : '#111827',
              aspectRatio: aspectRatio === '4:3' ? '4 / 3' : '16 / 9',
            }}
            className={`relative flex max-h-[calc(100vh-145px)] w-full max-w-[920px] flex-col justify-start overflow-auto rounded-lg p-10 shadow-2xl ${activeAnimMeta.animClass}`}
          >
            <SlideDecorLayer
              decorTheme={slideDecorThemes?.[slideIdx] ?? decorTheme}
              slideIndex={slideIdx}
              totalSlides={slides.length}
            />
            <div className="relative z-10 my-auto w-full">
              {currentNodes.length > 0 ? renderMiniBlocks(currentNodes, isDarkSlide) : null}
            </div>
          </div>
        </div>

        {/* Right-side Studio Subtitle & Second-Timer Panel */}
        <aside
          data-testid="slideshow-subtitle-panel"
          className="flex h-[260px] w-full shrink-0 flex-col overflow-hidden rounded-xl border border-white/15 bg-slate-900/95 text-slate-100 shadow-2xl lg:h-[min(560px,calc(100vh-145px))] lg:w-[360px]"
        >
          <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.04] px-3.5 py-2.5">
            <div className="flex items-center gap-2">
              <Subtitles className="h-4 w-4 text-sky-400" />
              <span className="text-xs font-semibold tracking-wide text-white">Subtitle</span>
              <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                {elapsedSec} detik
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span
                data-testid="slideshow-timer-clock"
                className="inline-flex items-center gap-1 rounded bg-sky-500/20 px-2 py-0.5 font-mono text-xs font-semibold tabular-nums text-sky-200 ring-1 ring-sky-400/30"
              >
                <Clock className="h-3 w-3 text-sky-300" />
                {formatSecondsClock(elapsedSec)}
              </span>
              <button
                type="button"
                data-testid="slideshow-timer-toggle"
                onClick={() => setIsTimerRunning((r) => !r)}
                title={isTimerRunning ? 'Jeda timer detik' : 'Lanjut timer detik'}
                className="rounded bg-white/10 p-1 text-slate-200 hover:bg-white/20"
              >
                {isTimerRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                data-testid="slideshow-timer-reset"
                onClick={() => setElapsedSec(0)}
                title="Reset waktu ke 0 detik"
                className="rounded bg-white/10 p-1 text-slate-200 hover:bg-white/20"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Active Live Subtitle Box */}
          <div
            data-testid="slideshow-active-subtitle"
            className="border-b border-white/10 bg-gradient-to-br from-sky-500/15 via-slate-900 to-slate-900 px-3.5 py-3"
          >
            <div className="mb-1 flex items-center justify-between text-[10px] font-medium uppercase tracking-wider text-sky-300">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isTimerRunning ? 'animate-pulse bg-emerald-400' : 'bg-slate-400'
                  }`}
                />
                Tampil Saat Ini
              </span>
              <span className="font-mono text-sky-200">
                {formatSecondsClock(activeCue?.startSec ?? 0)}
              </span>
            </div>
            <p className="text-[13px] font-medium leading-relaxed text-white">
              {interimTranscript || activeCue?.text || 'Belum ada subtitle untuk slide ini.'}
            </p>
          </div>

          {/* Cue Controls Bar */}
          <div className="flex items-center justify-between border-b border-white/10 px-3.5 py-1.5 text-[11px] text-slate-300">
            <span className="font-medium text-slate-400">
              Timeline ({activeCues.length} baris)
            </span>
            <div className="flex items-center gap-1.5">
              {speechSupported && (
                <button
                  type="button"
                  onClick={toggleMicCapture}
                  title={isMicListening ? 'Hentikan subtitle suara' : 'Tangkap suara (Mikrofon)'}
                  className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium transition-colors ${
                    isMicListening
                      ? 'bg-rose-500/25 text-rose-200 ring-1 ring-rose-400/40'
                      : 'bg-white/10 text-slate-200 hover:bg-white/15'
                  }`}
                >
                  {isMicListening ? (
                    <>
                      <MicOff className="h-3 w-3" /> Live
                    </>
                  ) : (
                    <>
                      <Mic className="h-3 w-3" /> Dikte
                    </>
                  )}
                </button>
              )}
              {onUpdateSlideSubtitles && (
                <button
                  type="button"
                  data-testid="slideshow-subtitle-edit-toggle"
                  onClick={() => {
                    setDraftSec(String(elapsedSec));
                    setIsEditingCues((v) => !v);
                  }}
                  className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium transition-colors ${
                    isEditingCues
                      ? 'bg-sky-500/25 text-sky-200 ring-1 ring-sky-400/40'
                      : 'bg-white/10 text-slate-200 hover:bg-white/15'
                  }`}
                >
                  <Pencil className="h-3 w-3" /> {isEditingCues ? 'Selesai' : 'Ubah'}
                </button>
              )}
            </div>
          </div>

          {/* Scrollable Timed Cues */}
          <div
            data-testid="slideshow-subtitle-list"
            className="flex-1 space-y-1.5 overflow-y-auto px-3 py-2.5"
          >
            {activeCues.map((cue, idx) => {
              const isCurrent = idx === activeCueIndex;
              if (isEditingCues && onUpdateSlideSubtitles) {
                return (
                  <div
                    key={cue.id}
                    className={`rounded-lg border p-2 text-xs ${
                      isCurrent
                        ? 'border-sky-400/60 bg-sky-500/15'
                        : 'border-white/10 bg-white/[0.03]'
                    }`}
                  >
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <label className="inline-flex items-center gap-1 text-[11px] text-slate-300">
                        Detik:
                        <input
                          type="number"
                          min={0}
                          value={cue.startSec}
                          onChange={(e) =>
                            handleCueChange(cue.id, {
                              startSec: Math.max(0, Math.floor(Number(e.target.value) || 0)),
                            })
                          }
                          className="w-16 rounded border border-white/15 bg-slate-950 px-1.5 py-0.5 font-mono text-[11px] text-white outline-none focus:border-sky-400"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => handleDeleteCue(cue.id)}
                        title="Hapus baris subtitle"
                        className="rounded p-1 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      value={cue.text}
                      onChange={(e) => handleCueChange(cue.id, { text: e.target.value })}
                      className="w-full resize-none rounded border border-white/15 bg-slate-950 px-2 py-1 text-xs text-white outline-none focus:border-sky-400"
                    />
                  </div>
                );
              }
              return (
                <button
                  key={cue.id}
                  type="button"
                  data-testid="slideshow-subtitle-cue"
                  onClick={() => setElapsedSec(cue.startSec)}
                  className={`flex w-full items-start gap-2.5 rounded-lg border px-2.5 py-2 text-left transition-all ${
                    isCurrent
                      ? 'border-sky-400/60 bg-sky-500/20 text-white shadow-sm'
                      : 'border-white/5 bg-white/[0.03] text-slate-300 hover:border-white/15 hover:bg-white/[0.07]'
                  }`}
                >
                  <span
                    className={`mt-0.5 shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${
                      isCurrent
                        ? 'bg-sky-400 text-slate-950'
                        : 'bg-white/10 text-slate-300'
                    }`}
                  >
                    {formatSecondsClock(cue.startSec)}
                  </span>
                  <span className="text-xs leading-snug">{cue.text}</span>
                </button>
              );
            })}
          </div>

          {/* Quick Add Timed Subtitle Bar */}
          {onUpdateSlideSubtitles && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAddCue();
              }}
              className="border-t border-white/10 bg-slate-950/70 p-2.5"
            >
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min={0}
                  data-testid="slideshow-subtitle-add-sec"
                  value={draftSec}
                  onChange={(e) => setDraftSec(e.target.value)}
                  title="Waktu mulai (detik)"
                  className="w-14 shrink-0 rounded border border-white/15 bg-slate-900 px-1.5 py-1 text-center font-mono text-[11px] text-sky-200 outline-none focus:border-sky-400"
                />
                <input
                  type="text"
                  data-testid="slideshow-subtitle-add-input"
                  value={draftText}
                  onChange={(e) => setDraftText(e.target.value)}
                  placeholder="Ketik subtitle di detik ini..."
                  className="min-w-0 flex-1 rounded border border-white/15 bg-slate-900 px-2 py-1 text-xs text-white placeholder:text-slate-500 outline-none focus:border-sky-400"
                />
                <button
                  type="submit"
                  data-testid="slideshow-subtitle-add-btn"
                  className="inline-flex shrink-0 items-center gap-1 rounded bg-sky-500 px-2.5 py-1 text-xs font-medium text-slate-950 hover:bg-sky-400"
                >
                  <Plus className="h-3.5 w-3.5" /> Tambah
                </button>
              </div>
            </form>
          )}
        </aside>
      </div>

      <div className="flex shrink-0 items-center gap-4">
        <button
          type="button"
          disabled={slideIdx <= 0}
          onClick={() => setSlideIdx((i) => Math.max(0, i - 1))}
          className="inline-flex items-center gap-1 rounded-full bg-white/10 px-4 py-1.5 text-xs text-white hover:bg-white/20 disabled:opacity-30"
        >
          <ChevronLeft className="h-4 w-4" /> Sebelumnya
        </button>
        <button
          type="button"
          disabled={slideIdx >= slides.length - 1}
          onClick={() => setSlideIdx((i) => Math.min(slides.length - 1, i + 1))}
          className="inline-flex items-center gap-1 rounded-full bg-white/10 px-4 py-1.5 text-xs text-white hover:bg-white/20 disabled:opacity-30"
        >
          Berikutnya <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
