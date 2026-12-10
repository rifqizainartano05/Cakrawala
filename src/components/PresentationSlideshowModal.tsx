import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { JSONContent } from '@tiptap/core';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Clock,
  HelpCircle,
  KeyRound,
  Loader2,
  Mic,
  MicOff,
  Music2,
  Pause,
  PictureInPicture2,
  Play,
  RotateCcw,
  Send,
  Sparkles,
  Subtitles,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { PresenterCameraBubble } from './ZoomMeetingModal';
import { splitSlidesFromJson } from './PresentationToolbar';
import {
  SlideDecorLayer,
  getSlideTransitionMeta,
  isDarkHexColor,
  renderMiniBlocks,
} from './SlidePreviewRenderer';
import { getStoredGroqApiKey, setStoredGroqApiKey } from '../utils/groqAi';
import {
  detectSpokenQuestion,
  generateSlideQaAnswer,
  getActiveSlideMaterialSummary,
} from '../utils/slideQaAi';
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
  initialSlideIndex?: number;
  onUpdateSlideSubtitles?: (slideIndex: number, cues: SlideSubtitleCue[]) => void;
  spotifyOpen?: boolean;
  onToggleSpotify?: () => void;
  zoomPipEnabled?: boolean;
  onToggleZoomPip?: (next: boolean) => void;
  onOpenZoomModal?: () => void;
  onClose: () => void;
}

interface QaHistoryItem {
  id: string;
  question: string;
  askedAtSec: number;
  slideNumber: number;
  status: 'loading' | 'done';
  answer: string;
  source?: 'groq' | 'slide-local';
  citedSlides: number[];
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

interface SpeechRecognitionErrorEventLike {
  error?: string;
}

interface SpeechRecognitionInstanceLike {
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  lang: string;
  onstart: (() => void) | null;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechCtor = new () => SpeechRecognitionInstanceLike;

function getSpeechRecognitionCtor(): SpeechCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as Window & {
    SpeechRecognition?: SpeechCtor;
    webkitSpeechRecognition?: SpeechCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

/** Formats non-negative seconds as MM:SS for live speech timestamps and presentation clock. */
export function formatSecondsClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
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
  initialSlideIndex = 0,
  onUpdateSlideSubtitles,
  spotifyOpen = false,
  onToggleSpotify,
  zoomPipEnabled = false,
  onToggleZoomPip,
  onOpenZoomModal,
  onClose,
}) => {
  const slides = useMemo(() => splitSlidesFromJson(content), [content]);
  const [slideIdx, setSlideIdx] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(true);
  const [lowerTab, setLowerTab] = useState<'subtitle' | 'material'>('subtitle');

  // Strictly real spoken/entered transcript entries (never pre-filled dummy cover text).
  const [liveTranscripts, setLiveTranscripts] = useState<SlideSubtitleCue[]>([]);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [qaItems, setQaItems] = useState<QaHistoryItem[]>([]);

  // Live microphone & Whisper state
  const [micLang, setMicLang] = useState<'id-ID' | 'en-US'>('id-ID');
  const [micStatus, setMicStatus] = useState<'idle' | 'listening' | 'whisper' | 'blocked' | 'unsupported'>('idle');
  const [micErrorNote, setMicErrorNote] = useState<string | null>(null);

  // Manual live speech / question bar & optional Groq API key popover
  const [liveInput, setLiveInput] = useState('');
  const [keyPopoverOpen, setKeyPopoverOpen] = useState(false);
  const [groqKeyDraft, setGroqKeyDraft] = useState('');

  const elapsedSecRef = useRef(0);
  const slideIdxRef = useRef(0);
  const keepMicActiveRef = useRef(false);
  const recognitionRef = useRef<SpeechRecognitionInstanceLike | null>(null);
  const restartTimerRef = useRef<number | null>(null);
  const sessionSeqRef = useRef(0);
  const latestInterimRef = useRef('');
  const latestInterimStartSecRef = useRef<number | null>(null);
  const lastCommittedSigRef = useRef<{ norm: string; atMs: number }>({ norm: '', atMs: 0 });
  const liveTranscriptsRef = useRef<SlideSubtitleCue[]>([]);
  const subtitleListRef = useRef<HTMLDivElement | null>(null);

  // Whisper MediaRecorder fallback refs (activated automatically when Web Speech API is unavailable/errors and Groq key exists).
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const whisperLoopActiveRef = useRef(false);
  const whisperRecorderRef = useRef<MediaRecorder | null>(null);

  useEffect(() => {
    elapsedSecRef.current = elapsedSec;
  }, [elapsedSec]);

  useEffect(() => {
    slideIdxRef.current = slideIdx;
  }, [slideIdx]);

  useEffect(() => {
    liveTranscriptsRef.current = liveTranscripts;
  }, [liveTranscripts]);

  const stopAllMicEngines = useCallback(() => {
    keepMicActiveRef.current = false;
    whisperLoopActiveRef.current = false;
    sessionSeqRef.current += 1;
    if (restartTimerRef.current !== null) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onresult = null;
        recognitionRef.current.stop();
      } catch {
        // ignore stop failures
      }
      recognitionRef.current = null;
    }
    if (whisperRecorderRef.current && whisperRecorderRef.current.state !== 'inactive') {
      try {
        whisperRecorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    whisperRecorderRef.current = null;
    if (mediaStreamRef.current) {
      for (const track of mediaStreamRef.current.getTracks()) {
        track.stop();
      }
      mediaStreamRef.current = null;
    }
    setInterimTranscript('');
    latestInterimRef.current = '';
    latestInterimStartSecRef.current = null;
  }, []);

  /** Triggers automatic AI answer whenever a spoken or typed sentence contains a question. */
  const triggerAutoQuestionAnswer = useCallback(
    async (questionText: string, askedSec: number, activeSlideNum: number) => {
      const qaId = `qa-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setQaItems((prev) => [
        {
          id: qaId,
          question: questionText,
          askedAtSec: askedSec,
          slideNumber: activeSlideNum,
          status: 'loading',
          answer: '',
          citedSlides: [],
        },
        ...prev,
      ]);

      const recentLines = liveTranscriptsRef.current.slice(-6).map((c) => c.text);
      const res = await generateSlideQaAnswer({
        question: questionText,
        slides,
        currentSlideIdx: Math.max(0, activeSlideNum - 1),
        recentTranscript: recentLines,
      });

      setQaItems((prev) =>
        prev.map((item) =>
          item.id === qaId
            ? {
                ...item,
                status: 'done',
                answer: res.answer,
                source: res.source,
                citedSlides: res.citedSlides,
              }
            : item
        )
      );
    },
    [slides]
  );

  /**
   * Commits live spoken speech continuously sentence-by-sentence without dropping phrases,
   * deduplicating overlap across restarts and automatically triggering Q&A for questions.
   */
  const commitSpokenUtterance = useCallback(
    (rawText: string, startSecOverride?: number) => {
      const clean = rawText.replace(/\s+/g, ' ').trim();
      if (!clean) return;

      const baseSec =
        typeof startSecOverride === 'number' ? startSecOverride : elapsedSecRef.current;
      const curSlideNum = slideIdxRef.current + 1;

      // Preserve multi-sentence continuous speech in exact chronological order without skipping.
      const clauses = clean
        .split(/(?<=[.!?])\s+/)
        .map((c) => c.trim())
        .filter(Boolean);

      const newEntries: SlideSubtitleCue[] = [];
      const detectedQuestions: Array<{ q: string; sec: number }> = [];

      clauses.forEach((clause, i) => {
        const norm = clause.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
        if (!norm) return;

        const nowMs = Date.now();
        if (
          norm === lastCommittedSigRef.current.norm &&
          nowMs - lastCommittedSigRef.current.atMs < 900
        ) {
          return;
        }
        lastCommittedSigRef.current = { norm, atMs: nowMs };

        const q = detectSpokenQuestion(clause);
        const entrySec = baseSec + (i > 0 ? Math.min(i, 2) : 0);
        newEntries.push({
          id: `live-${nowMs}-${i}-${Math.random().toString(36).slice(2, 5)}`,
          startSec: entrySec,
          text: clause,
          slideNumber: curSlideNum,
          isQuestion: Boolean(q),
        });
        if (q) {
          detectedQuestions.push({ q, sec: entrySec });
        }
      });

      if (newEntries.length === 0) return;

      const nextMerged = [...liveTranscriptsRef.current, ...newEntries];
      liveTranscriptsRef.current = nextMerged;
      setLiveTranscripts(nextMerged);
      if (onUpdateSlideSubtitles) {
        const perSlide = nextMerged.filter((c) => (c.slideNumber ?? 1) === curSlideNum);
        onUpdateSlideSubtitles(slideIdxRef.current, perSlide);
      }

      for (const { q, sec } of detectedQuestions) {
        void triggerAutoQuestionAnswer(q, sec, curSlideNum);
      }
    },
    [onUpdateSlideSubtitles, triggerAutoQuestionAnswer]
  );

  const startWhisperFallback = useCallback(async () => {
    const key = getStoredGroqApiKey();
    if (!key || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setMicStatus('unsupported');
      setMicErrorNote(
        key
          ? 'Browser ini tidak mengizinkan rekaman mikrofon otomatis.'
          : 'Mikrofon browser butuh Chrome online atau Groq API Key untuk mode Whisper.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!keepMicActiveRef.current) {
        for (const t of stream.getTracks()) t.stop();
        return;
      }
      mediaStreamRef.current = stream;
      whisperLoopActiveRef.current = true;
      setMicStatus('whisper');
      setMicErrorNote(null);

      const recordSlice = () => {
        if (!whisperLoopActiveRef.current || !mediaStreamRef.current) return;
        const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
          ? 'audio/webm;codecs=opus'
          : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : '';
        const recorder = mimeType
          ? new MediaRecorder(mediaStreamRef.current, { mimeType })
          : new MediaRecorder(mediaStreamRef.current);
        whisperRecorderRef.current = recorder;
        const sliceStartSec = elapsedSecRef.current;
        const chunks: Blob[] = [];

        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) chunks.push(ev.data);
        };

        recorder.onstop = async () => {
          if (chunks.length > 0) {
            const audioBlob = new Blob(chunks, { type: mimeType || 'audio/webm' });
            if (audioBlob.size > 2400) {
              try {
                const form = new FormData();
                form.append('file', audioBlob, 'speech.webm');
                form.append('model', 'whisper-large-v3-turbo');
                form.append('language', micLang === 'en-US' ? 'en' : 'id');
                form.append('response_format', 'json');
                const res = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
                  method: 'POST',
                  headers: { Authorization: `Bearer ${key}` },
                  body: form,
                });
                if (res.ok) {
                  const data = await res.json();
                  const spoken = typeof data?.text === 'string' ? data.text.trim() : '';
                  if (spoken && !/^(\.|,|terima kasih\.?|you)$/i.test(spoken)) {
                    commitSpokenUtterance(spoken, sliceStartSec);
                  }
                }
              } catch {
                // ignore transient upload errors during continuous presentation
              }
            }
          }
          if (whisperLoopActiveRef.current) {
            window.setTimeout(recordSlice, 40);
          }
        };

        recorder.start();
        window.setTimeout(() => {
          if (recorder.state === 'recording') {
            recorder.stop();
          }
        }, 3200);
      };

      recordSlice();
    } catch {
      setMicStatus('blocked');
      setMicErrorNote('Akses mikrofon ditolak atau perangkat mic tidak tersedia.');
    }
  }, [micLang, commitSpokenUtterance]);

  const launchSpeechRecognition = useCallback(
    (seqId: number) => {
      if (!keepMicActiveRef.current || seqId !== sessionSeqRef.current) return;
      const Ctor = getSpeechRecognitionCtor();
      if (!Ctor) {
        if (getStoredGroqApiKey()) {
          void startWhisperFallback();
        } else {
          setMicStatus('unsupported');
          setMicErrorNote('Gunakan input di bawah atau atur Groq Key untuk Whisper.');
        }
        return;
      }

      const rec = new Ctor();
      rec.continuous = true;
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      rec.lang = micLang;

      let processedFinalIndex = 0;

      rec.onstart = () => {
        if (seqId !== sessionSeqRef.current) return;
        setMicStatus('listening');
        setMicErrorNote(null);
      };

      rec.onresult = (ev) => {
        if (seqId !== sessionSeqRef.current) return;
        let activeInterim = '';

        // Commit every newly finalized segment strictly in order, and combine active interim stream.
        for (let i = Math.max(ev.resultIndex, processedFinalIndex); i < ev.results.length; i += 1) {
          const res = ev.results[i];
          const text = (res?.[0]?.transcript || '').trim();
          if (!text) continue;

          if (res.isFinal) {
            processedFinalIndex = i + 1;
            const startSec = latestInterimStartSecRef.current ?? elapsedSecRef.current;
            latestInterimRef.current = '';
            latestInterimStartSecRef.current = null;
            setInterimTranscript('');
            commitSpokenUtterance(text, startSec);
          } else {
            if (latestInterimStartSecRef.current === null) {
              latestInterimStartSecRef.current = elapsedSecRef.current;
            }
            activeInterim += (activeInterim ? ' ' : '') + text;
          }
        }

        if (activeInterim) {
          latestInterimRef.current = activeInterim;
          setInterimTranscript(activeInterim);
        }
      };

      rec.onerror = (ev) => {
        if (seqId !== sessionSeqRef.current) return;
        const code = ev?.error || '';
        if (code === 'not-allowed' || code === 'service-not-allowed') {
          keepMicActiveRef.current = false;
          setMicStatus('blocked');
          setMicErrorNote('Izin mikrofon ditolak — klik "Aktifkan Mic" setelah memberi izin.');
          return;
        }
        if (code === 'network' && getStoredGroqApiKey()) {
          // Electron/offline Chromium often lacks Google Web Speech backend -> switch seamlessly to Groq Whisper!
          try {
            rec.onend = null;
            rec.stop();
          } catch {
            // ignore
          }
          void startWhisperFallback();
          return;
        }
        if (code === 'no-speech' || code === 'aborted') {
          // Normal brief silence — let onend flush and restart seamlessly without stopping.
          return;
        }
        setMicErrorNote(`Mikrofon menunggu (${code || 'ulangi'}).`);
      };

      rec.onend = () => {
        if (seqId !== sessionSeqRef.current) return;
        // Flush any un-finalized live phrase BEFORE restarting so tail words never get skipped!
        if (latestInterimRef.current.trim()) {
          const pending = latestInterimRef.current;
          const pendingSec = latestInterimStartSecRef.current ?? elapsedSecRef.current;
          latestInterimRef.current = '';
          latestInterimStartSecRef.current = null;
          setInterimTranscript('');
          commitSpokenUtterance(pending, pendingSec);
        }

        if (keepMicActiveRef.current) {
          restartTimerRef.current = window.setTimeout(() => {
            launchSpeechRecognition(seqId);
          }, 60);
        } else {
          setMicStatus('idle');
        }
      };

      recognitionRef.current = rec;
      try {
        rec.start();
      } catch {
        setMicStatus('idle');
      }
    },
    [micLang, commitSpokenUtterance, startWhisperFallback]
  );

  const startLiveMic = useCallback(() => {
    stopAllMicEngines();
    keepMicActiveRef.current = true;
    const nextSeq = sessionSeqRef.current;
    launchSpeechRecognition(nextSeq);
  }, [stopAllMicEngines, launchSpeechRecognition]);

  // Reset modal state on open and auto-start real continuous live voice listening.
  useEffect(() => {
    if (!isOpen) {
      stopAllMicEngines();
      return;
    }
    const clampedStart = Math.max(0, Math.min(slides.length - 1, initialSlideIndex));
    setSlideIdx(clampedStart);
    slideIdxRef.current = clampedStart;
    setElapsedSec(0);
    elapsedSecRef.current = 0;
    setIsTimerRunning(true);
    setQaItems([]);
    setMicErrorNote(null);
    setGroqKeyDraft(getStoredGroqApiKey());

    // Hydrate only previously real recorded captions (exclude old auto-prefixed dummy cues if any existed).
    const persistedReal: SlideSubtitleCue[] = [];
    if (Array.isArray(slideSubtitles)) {
      slideSubtitles.forEach((slideList, sIdx) => {
        if (!Array.isArray(slideList)) return;
        for (const c of slideList) {
          if (c && !c.id.startsWith('auto-') && c.text.trim()) {
            persistedReal.push({ ...c, slideNumber: c.slideNumber ?? sIdx + 1 });
          }
        }
      });
    }
    persistedReal.sort((a, b) => a.startSec - b.startSec);
    liveTranscriptsRef.current = persistedReal;
    setLiveTranscripts(persistedReal);

    // Automatically start live continuous voice tracking when clicking Play.
    keepMicActiveRef.current = true;
    const seq = ++sessionSeqRef.current;
    launchSpeechRecognition(seq);

    return () => {
      stopAllMicEngines();
    };
    // Intentionally initialize once per modal open session (initialSlideIndex & slideSubtitles captured at open time).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  // Restart speech recognition cleanly if user switches ID / EN language mid-presentation.
  const prevLangRef = useRef(micLang);
  useEffect(() => {
    if (!isOpen || prevLangRef.current === micLang) {
      prevLangRef.current = micLang;
      return;
    }
    prevLangRef.current = micLang;
    if (keepMicActiveRef.current) {
      startLiveMic();
    }
  }, [isOpen, micLang, startLiveMic]);

  // Continuous presentation timer (runs cleanly across slides without wiping live speech timeline).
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
      if (document.querySelector('[data-testid="zoom-meeting-modal"]')) {
        return;
      }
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

  const handleManualLiveSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const clean = liveInput.trim();
      if (!clean) return;
      commitSpokenUtterance(clean, elapsedSecRef.current);
      setLiveInput('');
    },
    [liveInput, commitSpokenUtterance]
  );

  const handleClearTranscripts = useCallback(() => {
    setLiveTranscripts([]);
    setQaItems([]);
    if (onUpdateSlideSubtitles) {
      slides.forEach((_, idx) => onUpdateSlideSubtitles(idx, []));
    }
  }, [onUpdateSlideSubtitles, slides]);

  const slideMaterialSummary = useMemo(
    () => getActiveSlideMaterialSummary(slides, slideIdx),
    [slides, slideIdx]
  );

  // Auto-scroll live subtitle feed to newest spoken entry without hiding latest speech.
  useEffect(() => {
    if (lowerTab !== 'subtitle' || !subtitleListRef.current) return;
    subtitleListRef.current.scrollTop = subtitleListRef.current.scrollHeight;
  }, [liveTranscripts.length, interimTranscript, lowerTab]);

  if (!isOpen) return null;

  const isDarkSlide = isDarkHexColor(pageColor);
  const currentNodes = slides[slideIdx] || [];
  const activeEffect = slideTransitions?.[slideIdx] ?? transition;
  const activeAnimMeta = getSlideTransitionMeta(activeEffect);
  const latestCue = liveTranscripts[liveTranscripts.length - 1];
  const latestQa = qaItems[0];
  const isActivelyCapturing = micStatus === 'listening' || micStatus === 'whisper';

  return (
    <div
      data-testid="presentation-slideshow-modal"
      className="fixed inset-0 z-[100] flex flex-col items-center justify-between bg-slate-950/95 px-6 py-4"
    >
      {/* Top Studio Bar */}
      <div className="flex w-full max-w-[1440px] shrink-0 items-center justify-between text-xs text-slate-300">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="truncate font-semibold text-slate-100">{title}</span>
          <span className="rounded bg-white/10 px-2 py-0.5 font-mono text-[10px] text-slate-300">
            Slide {slideIdx + 1} / {slides.length}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {onToggleSpotify && (
            <button
              type="button"
              data-testid="slideshow-spotify-btn"
              onClick={onToggleSpotify}
              title="Musik Spotify"
              className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium transition-colors ${
                spotifyOpen
                  ? 'bg-emerald-500/25 text-emerald-200 ring-1 ring-emerald-400/40'
                  : 'bg-white/10 text-slate-200 hover:bg-white/20'
              }`}
            >
              <Music2 className="h-3.5 w-3.5" /> Spotify
            </button>
          )}
          {onToggleZoomPip && (
            <button
              type="button"
              data-testid="slideshow-zoom-pip-toggle"
              onClick={() => onToggleZoomPip(!zoomPipEnabled)}
              title="Aktifkan/Matikan Kamera PiP untuk Share Zoom"
              className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium transition-colors ${
                zoomPipEnabled
                  ? 'bg-[#2D8CFF]/30 text-sky-200 ring-1 ring-[#2D8CFF]/50'
                  : 'bg-white/10 text-slate-200 hover:bg-white/20'
              }`}
            >
              <PictureInPicture2 className="h-3.5 w-3.5" /> Kamera
            </button>
          )}
          {onOpenZoomModal && (
            <button
              type="button"
              data-testid="slideshow-zoom-btn"
              onClick={onOpenZoomModal}
              title="Buka Pengaturan & Link Rapat Zoom"
              className="inline-flex items-center gap-1 rounded bg-[#2D8CFF]/20 px-2 py-1 text-[11px] font-medium text-sky-200 hover:bg-[#2D8CFF]/35"
            >
              <Video className="h-3.5 w-3.5" /> Zoom
            </button>
          )}
          {activeEffect !== 'none' && (
            <span className="rounded bg-white/10 px-2 py-0.5 font-mono text-[10px] text-slate-200">
              {activeAnimMeta.label}
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 rounded bg-white/10 px-2.5 py-1 text-white hover:bg-white/20"
          >
            <X className="h-3.5 w-3.5" /> Tutup (Esc)
          </button>
        </div>
      </div>

      {/* Main Play Stage: Slide on the left, Live Speech Subtitle & Auto AI Q&A on the right */}
      <div className="my-3 flex min-h-0 w-full max-w-[1440px] flex-1 flex-col items-center justify-center gap-5 lg:flex-row">
        <div
          data-testid="slideshow-slide-stage"
          className="relative flex h-full min-w-0 flex-1 items-center justify-center"
        >
          <PresenterCameraBubble
            active={Boolean(zoomPipEnabled)}
            onClose={() => onToggleZoomPip?.(false)}
          />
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

        {/* Right-side Studio Panel: Live Voice Subtitle + Auto Question AI Answer + Slide Body Summary */}
        <aside
          data-testid="slideshow-subtitle-panel"
          className="flex h-[320px] w-full shrink-0 flex-col overflow-hidden rounded-xl border border-white/15 bg-slate-900/95 text-slate-100 shadow-2xl lg:h-[min(600px,calc(100vh-135px))] lg:w-[400px]"
        >
          {/* Panel Header + Continuous Clock + Mic Controls */}
          <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.04] px-3.5 py-2.5">
            <div className="flex items-center gap-2">
              <Subtitles className="h-4 w-4 text-sky-400" />
              <span className="text-xs font-semibold tracking-wide text-white">
                Subtitle Langsung
              </span>
              <button
                type="button"
                onClick={() => setMicLang((l) => (l === 'id-ID' ? 'en-US' : 'id-ID'))}
                title="Ganti bahasa pengenalan suara (ID / EN)"
                className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-200 hover:bg-white/20"
              >
                {micLang === 'id-ID' ? 'ID' : 'EN'}
              </button>
            </div>

            <div className="flex items-center gap-1">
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
                title={isTimerRunning ? 'Jeda waktu detik' : 'Lanjut waktu detik'}
                className="rounded bg-white/10 p-1 text-slate-200 hover:bg-white/20"
              >
                {isTimerRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                data-testid="slideshow-timer-reset"
                onClick={() => setElapsedSec(0)}
                title="Reset waktu ke 00:00"
                className="rounded bg-white/10 p-1 text-slate-200 hover:bg-white/20"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                data-testid="slideshow-mic-toggle"
                onClick={() => (isActivelyCapturing ? stopAllMicEngines() : startLiveMic())}
                title={isActivelyCapturing ? 'Matikan mikrofon' : 'Aktifkan mikrofon live'}
                className={`rounded p-1 transition-colors ${
                  isActivelyCapturing
                    ? 'bg-emerald-500/25 text-emerald-300 ring-1 ring-emerald-400/40'
                    : 'bg-white/10 text-slate-300 hover:bg-white/20'
                }`}
              >
                {isActivelyCapturing ? (
                  <Mic className="h-3.5 w-3.5" />
                ) : (
                  <MicOff className="h-3.5 w-3.5" />
                )}
              </button>
              <button
                type="button"
                data-testid="slideshow-groq-key-btn"
                onClick={() => setKeyPopoverOpen((v) => !v)}
                title="Pengaturan Groq API Key untuk Jawaban AI & Whisper"
                className={`rounded p-1 transition-colors ${
                  keyPopoverOpen
                    ? 'bg-violet-500/30 text-violet-200'
                    : 'bg-white/10 text-slate-300 hover:bg-white/20'
                }`}
              >
                <KeyRound className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {keyPopoverOpen && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setStoredGroqApiKey(groqKeyDraft);
                setKeyPopoverOpen(false);
              }}
              className="flex items-center gap-1.5 border-b border-white/10 bg-slate-950/90 px-3 py-2 text-xs"
            >
              <input
                type="password"
                value={groqKeyDraft}
                onChange={(e) => setGroqKeyDraft(e.target.value)}
                placeholder="Groq API Key (gsk_...) — opsional"
                className="min-w-0 flex-1 rounded border border-white/15 bg-slate-900 px-2 py-1 text-[11px] text-white outline-none focus:border-violet-400"
              />
              <button
                type="submit"
                className="rounded bg-violet-500 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-violet-400"
              >
                Simpan
              </button>
            </form>
          )}

          {/* Zone 1: Active Live Speech Box (Zero Dummy Titles — Strictly Real Speech) */}
          <div
            data-testid="slideshow-active-subtitle"
            className="border-b border-white/10 bg-gradient-to-br from-sky-500/15 via-slate-900 to-slate-900 px-3.5 py-2.5"
          >
            <div className="mb-1 flex items-center justify-between text-[10px] font-medium uppercase tracking-wider">
              <span
                className={`inline-flex items-center gap-1.5 ${
                  isActivelyCapturing ? 'text-emerald-300' : 'text-sky-300'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isActivelyCapturing ? 'animate-pulse bg-emerald-400' : 'bg-slate-400'
                  }`}
                />
                {micStatus === 'whisper'
                  ? 'Whisper Live Aktif'
                  : micStatus === 'listening'
                  ? 'Mengikuti Pembicara...'
                  : micStatus === 'blocked'
                  ? 'Izin Mic Diperlukan'
                  : 'Siap Menangkap Suara'}
              </span>
              <span className="font-mono text-sky-200">
                {formatSecondsClock(
                  interimTranscript
                    ? latestInterimStartSecRef.current ?? elapsedSec
                    : latestCue?.startSec ?? elapsedSec
                )}
              </span>
            </div>

            {interimTranscript ? (
              <p
                data-testid="slideshow-live-interim"
                className="text-[13px] font-medium leading-relaxed text-white"
              >
                {interimTranscript}
                <span className="ml-1 inline-block h-3 w-0.5 animate-pulse bg-emerald-400 align-middle" />
              </p>
            ) : latestCue ? (
              <p className="text-[13px] font-medium leading-relaxed text-white">
                {latestCue.text}
              </p>
            ) : (
              <p className="text-xs leading-relaxed text-slate-400">
                {micErrorNote ||
                  'Mulai berbicara — setiap kalimat akan muncul berurutan mengikuti ucapan tanpa terlewat.'}
              </p>
            )}
          </div>

          {/* Zone 2: Automatic Question Detection & Automatic AI Answer from Slide Contents */}
          {latestQa && (
            <div
              data-testid="slideshow-qa-section"
              className="border-b border-violet-400/25 bg-gradient-to-br from-violet-500/15 via-slate-900 to-slate-900 px-3.5 py-2.5"
            >
              <div className="mb-1 flex items-center justify-between">
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-violet-300">
                  <HelpCircle className="h-3 w-3 text-violet-300" />
                  Pertanyaan Terdeteksi ({formatSecondsClock(latestQa.askedAtSec)})
                </span>
                {qaItems.length > 1 && (
                  <span className="rounded bg-violet-500/20 px-1.5 py-0.5 font-mono text-[10px] text-violet-200">
                    +{qaItems.length - 1} lainnya
                  </span>
                )}
              </div>
              <p
                data-testid="slideshow-qa-question"
                className="mb-2 text-xs font-semibold leading-snug text-white"
              >
                {latestQa.question}
              </p>

              <div className="rounded-lg border border-violet-400/20 bg-slate-950/75 px-2.5 py-2">
                <div className="mb-1 flex items-center justify-between text-[10px] font-medium text-emerald-300">
                  <span className="inline-flex items-center gap-1">
                    <Sparkles className="h-3 w-3" />
                    Jawaban AI Otomatis
                  </span>
                  {latestQa.status === 'done' && (
                    <span className="font-mono text-[9.5px] text-slate-400">
                      {latestQa.source === 'groq' ? 'Groq AI' : 'Isi Slide'}
                      {latestQa.citedSlides.length > 0
                        ? ` · S${latestQa.citedSlides.join(',')}`
                        : ''}
                    </span>
                  )}
                </div>
                {latestQa.status === 'loading' ? (
                  <div className="flex items-center gap-1.5 text-xs text-slate-300">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-violet-300" />
                    Menyusun jawaban dari isi materi slide...
                  </div>
                ) : (
                  <p
                    data-testid="slideshow-qa-answer"
                    className="text-xs leading-relaxed text-slate-100"
                  >
                    {latestQa.answer}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Tab Switcher: Real Live Transcript vs Real Slide Body Material */}
          <div className="flex items-center justify-between border-b border-white/10 px-3 py-1.5 text-[11px]">
            <div className="flex items-center gap-1">
              <button
                type="button"
                data-testid="slideshow-tab-subtitle"
                onClick={() => setLowerTab('subtitle')}
                className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-medium transition-colors ${
                  lowerTab === 'subtitle'
                    ? 'bg-sky-500/25 text-sky-200 ring-1 ring-sky-400/40'
                    : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
                }`}
              >
                <Subtitles className="h-3 w-3" /> Transkrip ({liveTranscripts.length})
              </button>
              <button
                type="button"
                data-testid="slideshow-tab-material"
                onClick={() => setLowerTab('material')}
                className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-medium transition-colors ${
                  lowerTab === 'material'
                    ? 'bg-emerald-500/25 text-emerald-200 ring-1 ring-emerald-400/40'
                    : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
                }`}
              >
                <BookOpen className="h-3 w-3" /> Isi Slide
              </button>
            </div>
            {lowerTab === 'subtitle' && liveTranscripts.length > 0 && (
              <button
                type="button"
                onClick={handleClearTranscripts}
                title="Bersihkan transkrip sesi ini"
                className="rounded p-1 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            )}
          </div>

          {/* Lower Scrollable Feed */}
          {lowerTab === 'subtitle' ? (
            <div
              ref={subtitleListRef}
              data-testid="slideshow-subtitle-list"
              className="flex-1 space-y-1.5 overflow-y-auto px-3 py-2.5"
            >
              {liveTranscripts.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center px-4 text-center text-[11px] text-slate-500">
                  <Mic className="mb-1.5 h-5 w-5 text-slate-600" />
                  <p>Belum ada transkrip ucapan.</p>
                  <p className="mt-0.5 text-[10px] text-slate-500">
                    Kalimat pertanyaan yang terucap otomatis memunculkan jawaban AI di atas.
                  </p>
                </div>
              ) : (
                liveTranscripts.map((cue) => (
                  <div
                    key={cue.id}
                    data-testid="slideshow-subtitle-cue"
                    className={`flex items-start gap-2 rounded-lg border px-2.5 py-2 text-left ${
                      cue.isQuestion
                        ? 'border-violet-400/40 bg-violet-500/15 text-white'
                        : 'border-white/5 bg-white/[0.03] text-slate-200'
                    }`}
                  >
                    <span
                      className={`mt-0.5 shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${
                        cue.isQuestion
                          ? 'bg-violet-400 text-slate-950'
                          : 'bg-white/10 text-slate-300'
                      }`}
                    >
                      {formatSecondsClock(cue.startSec)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs leading-snug">{cue.text}</p>
                      <span className="mt-0.5 inline-block font-mono text-[9.5px] text-slate-400">
                        Slide {cue.slideNumber ?? slideIdx + 1}
                        {cue.isQuestion ? ' · Pertanyaan' : ''}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          ) : (
            <div
              data-testid="slideshow-slide-content-notes"
              className="flex-1 space-y-1.5 overflow-y-auto px-3.5 py-2.5"
            >
              <div className="text-[10.5px] font-semibold uppercase tracking-wider text-emerald-300">
                {slideMaterialSummary.label}
              </div>
              {slideMaterialSummary.items.map((point, idx) => (
                <div
                  key={idx}
                  data-testid="slideshow-material-item"
                  className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-2 text-xs leading-relaxed text-slate-200"
                >
                  {point}
                </div>
              ))}
            </div>
          )}

          {/* Direct Live Speech / Question Input Bar (Synced to Elapsed Seconds + Auto Q&A) */}
          <form
            onSubmit={handleManualLiveSubmit}
            className="border-t border-white/10 bg-slate-950/75 p-2.5"
          >
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                data-testid="slideshow-subtitle-add-input"
                value={liveInput}
                onChange={(e) => setLiveInput(e.target.value)}
                placeholder="Ketik ucapan atau pertanyaan audiens..."
                className="min-w-0 flex-1 rounded border border-white/15 bg-slate-900 px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 outline-none focus:border-sky-400"
              />
              <button
                type="submit"
                data-testid="slideshow-subtitle-add-btn"
                title="Kirim ke subtitle langsung & deteksi pertanyaan AI"
                className="inline-flex shrink-0 items-center gap-1 rounded bg-sky-500 px-2.5 py-1.5 text-xs font-medium text-slate-950 hover:bg-sky-400"
              >
                <Send className="h-3.5 w-3.5" /> Kirim
              </button>
            </div>
          </form>
        </aside>
      </div>

      {/* Bottom Slide Navigation Controls */}
      <div className="flex shrink-0 items-center gap-4">
        <button
          type="button"
          data-testid="slideshow-prev-btn"
          disabled={slideIdx <= 0}
          onClick={() => setSlideIdx((i) => Math.max(0, i - 1))}
          className="inline-flex items-center gap-1 rounded-full bg-white/10 px-4 py-1.5 text-xs text-white hover:bg-white/20 disabled:opacity-30"
        >
          <ChevronLeft className="h-4 w-4" /> Sebelumnya
        </button>
        <button
          type="button"
          data-testid="slideshow-next-btn"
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
