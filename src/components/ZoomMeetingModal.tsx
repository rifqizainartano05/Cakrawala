import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Camera,
  CameraOff,
  Check,
  Clock,
  Copy,
  Disc,
  Link2,
  Maximize2,
  MessageSquare,
  Mic,
  MicOff,
  Minimize2,
  MonitorUp,
  Play,
  Send,
  Square,
  Trash2,
  UserPlus,
  Users,
  Video,
  X,
} from 'lucide-react';
import {
  type CakrawalaMeetingRoom,
  type MeetingChatMessage,
  buildSelfMeetingShareUrl,
  createCakrawalaMeetingRoom,
  formatMeetingDateLabel,
  formatSelfMeetingInvite,
  loadSavedMeetingRooms,
  saveMeetingRooms,
} from '../utils/zoomIntegration';

interface ZoomMeetingModalProps {
  isOpen: boolean;
  minimized: boolean;
  bottomOffsetPx?: number;
  docTitle: string;
  isPresentation: boolean;
  onToggleMinimize: () => void;
  onStartSlidePlayForZoom: () => void;
  onClose: () => void;
  notify: (msg: string) => void;
  initialJoinCode?: string | null;
}

interface InvitedParticipant {
  id: string;
  recipient: string;
  sentAt: string;
}

/** Floating presenter webcam PiP bubble shown inside Slide Play mode when Kamera is enabled. */
export const PresenterCameraBubble: React.FC<{ active: boolean; onClose: () => void }> = ({
  active,
  onClose,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [camError, setCamError] = useState<string | null>(null);

  useEffect(() => {
    if (!active) return;
    let stream: MediaStream | null = null;
    let cancelled = false;

    const initCam = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCamError('Kamera tidak tersedia');
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        setCamError(null);
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch {
        if (!cancelled) setCamError('Izin kamera belum aktif');
      }
    };
    void initCam();

    return () => {
      cancelled = true;
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [active]);

  if (!active) return null;

  return (
    <div
      data-testid="slideshow-zoom-pip-bubble"
      className="group absolute bottom-3 left-3 z-20 flex h-28 w-44 flex-col items-center justify-center overflow-hidden rounded-xl border border-[#2D8CFF] bg-[#0B0D12]/95 shadow-2xl"
    >
      {camError ? (
        <div className="px-2 text-center text-[10px] text-slate-300">
          <CameraOff className="mx-auto mb-1 h-4 w-4 text-slate-400" />
          <span>{camError}</span>
        </div>
      ) : (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="h-full w-full -scale-x-100 object-cover"
        />
      )}
      <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/85 to-transparent px-2 py-1 text-[9.5px] font-medium text-white">
        <span className="inline-flex items-center gap-1">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Meeting PiP
        </span>
        <button
          type="button"
          onClick={onClose}
          title="Matikan Kamera PiP"
          className="rounded bg-black/50 p-0.5 text-slate-200 hover:text-white"
        >
          <X className="h-2.5 w-2.5" />
        </button>
      </div>
    </div>
  );
};

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function getTodayIsoDate(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function getCurrentTimeHm(): string {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export const ZoomMeetingModal: React.FC<ZoomMeetingModalProps> = ({
  isOpen,
  minimized,
  bottomOffsetPx = 36,
  docTitle,
  isPresentation,
  onToggleMinimize,
  onStartSlidePlayForZoom,
  onClose,
  notify,
  initialJoinCode,
}) => {
  const [, setSavedRooms] = useState<CakrawalaMeetingRoom[]>(loadSavedMeetingRooms);
  const [activeRoom, setActiveRoom] = useState<CakrawalaMeetingRoom>(() => {
    const existing = loadSavedMeetingRooms();
    if (initialJoinCode) {
      return createCakrawalaMeetingRoom(docTitle || 'Rapat Video Cakrawala', initialJoinCode);
    }
    if (existing.length > 0) return existing[0];
    return createCakrawalaMeetingRoom(docTitle || 'Rapat Video Cakrawala');
  });

  // Setup popup state vs active fullscreen meeting stage
  const [phase, setPhase] = useState<'setup' | 'meeting'>(() =>
    initialJoinCode ? 'meeting' : 'setup'
  );
  const [activityName, setActivityName] = useState('');
  const [activityDate, setActivityDate] = useState(getTodayIsoDate);
  const [activityTime, setActivityTime] = useState(getCurrentTimeHm);

  // Invite participants popup state
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [inviteInput, setInviteInput] = useState('');
  const [invitedList, setInvitedList] = useState<InvitedParticipant[]>([]);
  const [copiedMode, setCopiedMode] = useState<'link' | 'full' | null>(null);

  const [elapsedSec, setElapsedSec] = useState(0);

  // Built-in media streams
  const [camActive, setCamActive] = useState(false);
  const [micActive, setMicActive] = useState(false);
  const [screenActive, setScreenActive] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [mediaNote, setMediaNote] = useState<string | null>(null);
  const [hasRemotePeer, setHasRemotePeer] = useState(false);

  // Live meeting chat state
  const [chatMessages, setChatMessages] = useState<MeetingChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');

  const prevOpenRef = useRef(false);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const screenVideoRef = useRef<HTMLVideoElement | null>(null);
  const camStreamRef = useRef<MediaStream | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const channelRef = useRef<BroadcastChannel | null>(null);

  const stopAllStreams = useCallback(() => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      try {
        recorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    recorderRef.current = null;
    if (camStreamRef.current) {
      camStreamRef.current.getTracks().forEach((t) => t.stop());
      camStreamRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
    }
    setCamActive(false);
    setMicActive(false);
    setScreenActive(false);
    setIsRecording(false);
    setHasRemotePeer(false);
  }, []);

  // Reset to setup popup whenever Zoom is newly opened (unless joining via URL ?meet= code).
  useEffect(() => {
    if (isOpen && !prevOpenRef.current) {
      setInviteModalOpen(false);
      setInviteInput('');
      setInvitedList([]);
      setCopiedMode(null);
      if (initialJoinCode) {
        setPhase('meeting');
      } else {
        const defaultName =
          docTitle &&
          docTitle !== 'Untitled Presentation' &&
          docTitle !== 'Untitled Document' &&
          docTitle !== 'Untitled Spreadsheet'
            ? docTitle
            : '';
        setActivityName(defaultName);
        setActivityDate(getTodayIsoDate());
        setActivityTime(getCurrentTimeHm());
        setElapsedSec(0);
        setMediaNote(null);
        setPhase('setup');
      }
    }
    prevOpenRef.current = isOpen;
  }, [isOpen, initialJoinCode, docTitle]);

  // Rebind video streams when toggling between fullscreen and right-docked minimize card.
  useEffect(() => {
    if (!isOpen || phase !== 'meeting') return;
    if (camActive && camStreamRef.current && localVideoRef.current) {
      localVideoRef.current.srcObject = camStreamRef.current;
    }
    if (screenActive && screenStreamRef.current && screenVideoRef.current) {
      screenVideoRef.current.srcObject = screenStreamRef.current;
    }
  }, [isOpen, phase, minimized, camActive, screenActive]);

  // Meeting timer (active once in fullscreen meeting phase).
  useEffect(() => {
    if (!isOpen || phase !== 'meeting') {
      stopAllStreams();
      return;
    }
    const tid = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => {
      window.clearInterval(tid);
      stopAllStreams();
    };
  }, [isOpen, phase, stopAllStreams]);

  // Escape closes Invite modal first, else closes setup popup or fullscreen meeting (never when minimized).
  useEffect(() => {
    if (!isOpen || (phase === 'meeting' && minimized && !inviteModalOpen)) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (inviteModalOpen) {
          setInviteModalOpen(false);
          return;
        }
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, phase, minimized, inviteModalOpen, onClose]);

  // Same-browser BroadcastChannel live chat & presence sync.
  useEffect(() => {
    if (!isOpen || phase !== 'meeting' || typeof BroadcastChannel === 'undefined') return;
    const ch = new BroadcastChannel(`cakrawala_meet_${activeRoom.code}`);
    channelRef.current = ch;
    ch.postMessage({ kind: 'presence-join', code: activeRoom.code });
    ch.onmessage = (ev) => {
      const msg = ev.data;
      if (!msg || typeof msg !== 'object') return;
      if (msg.kind === 'chat' && msg.payload) {
        setChatMessages((prev) => [...prev, msg.payload as MeetingChatMessage]);
      } else if (msg.kind === 'presence-join') {
        setHasRemotePeer(true);
        ch.postMessage({ kind: 'presence-ack', code: activeRoom.code });
      } else if (msg.kind === 'presence-ack') {
        setHasRemotePeer(true);
      }
    };
    return () => {
      ch.close();
      channelRef.current = null;
    };
  }, [isOpen, phase, activeRoom.code]);

  const handleConfirmSetup = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const finalTitle = activityName.trim() || 'Rapat Video Cakrawala';
      const created = createCakrawalaMeetingRoom(
        finalTitle,
        undefined,
        undefined,
        activityDate,
        activityTime
      );
      setActiveRoom(created);
      setSavedRooms((prev) => {
        const next = [created, ...prev.filter((r) => r.code !== created.code)];
        saveMeetingRooms(next);
        return next;
      });
      setChatMessages([]);
      setInvitedList([]);
      setElapsedSec(0);
      setMediaNote(null);
      setPhase('meeting');
      notify(`Rapat "${created.title}" dimulai`);
    },
    [activityName, activityDate, activityTime, notify]
  );

  const toggleCamera = useCallback(async () => {
    if (camActive && camStreamRef.current) {
      camStreamRef.current.getTracks().forEach((t) => t.stop());
      camStreamRef.current = null;
      setCamActive(false);
      setMediaNote(null);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setMediaNote('Browser ini belum mendukung kamera lokal.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      camStreamRef.current = stream;
      setCamActive(true);
      setMediaNote(null);
      window.requestAnimationFrame(() => {
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }
      });
    } catch {
      setMediaNote('Kamera belum tersedia atau izin belum diberikan.');
    }
  }, [camActive]);

  const toggleMic = useCallback(async () => {
    if (micActive && micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
      setMicActive(false);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setMediaNote('Mikrofon tidak didukung di browser ini.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      micStreamRef.current = stream;
      setMicActive(true);
      setMediaNote(null);
    } catch {
      setMediaNote('Mikrofon belum tersedia atau izin belum diberikan.');
    }
  }, [micActive]);

  const toggleScreenShare = useCallback(async () => {
    if (screenActive && screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
      setScreenActive(false);
      return;
    }
    if (!navigator.mediaDevices?.getDisplayMedia) {
      setMediaNote('Browser ini belum mendukung fitur Share Layar.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      const track = stream.getVideoTracks()[0];
      if (track) {
        track.onended = () => {
          screenStreamRef.current = null;
          setScreenActive(false);
        };
      }
      screenStreamRef.current = stream;
      setScreenActive(true);
      setMediaNote(null);
      window.requestAnimationFrame(() => {
        if (screenVideoRef.current) {
          screenVideoRef.current.srcObject = stream;
        }
      });
    } catch {
      setMediaNote('Berbagi layar dibatalkan.');
    }
  }, [screenActive]);

  const toggleRecording = useCallback(() => {
    if (isRecording && recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
      setIsRecording(false);
      return;
    }
    const sourceStream = screenStreamRef.current || camStreamRef.current;
    if (!sourceStream || typeof MediaRecorder === 'undefined') {
      setMediaNote('Aktifkan Kamera atau Share Layar terlebih dahulu untuk merekam rapat.');
      return;
    }
    const chunks: Blob[] = [];
    const rec = new MediaRecorder(sourceStream);
    recorderRef.current = rec;
    rec.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };
    rec.onstop = () => {
      if (chunks.length === 0) return;
      const blob = new Blob(chunks, { type: 'video/webm' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Rekaman-${activeRoom.code}.webm`;
      a.click();
      URL.revokeObjectURL(url);
      notify(`Rekaman rapat "${activeRoom.title}" disimpan`);
    };
    rec.start();
    setIsRecording(true);
    setMediaNote(null);
  }, [isRecording, activeRoom.code, activeRoom.title, notify]);

  const handleSendChat = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const txt = chatInput.trim();
      if (!txt) return;
      const msg: MeetingChatMessage = {
        id: `chat-${Date.now()}`,
        sender: 'Anda (Host)',
        text: txt,
        timeLabel: formatClock(elapsedSec),
      };
      setChatMessages((prev) => [...prev, msg]);
      channelRef.current?.postMessage({
        kind: 'chat',
        payload: { ...msg, sender: 'Peserta' },
      });
      setChatInput('');
    },
    [chatInput, elapsedSec]
  );

  const handleSendInviteParticipant = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const recipient = inviteInput.trim();
      if (!recipient) return;
      const item: InvitedParticipant = {
        id: `inv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        recipient,
        sentAt: new Date().toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };
      setInvitedList((prev) => [item, ...prev]);
      setInviteInput('');
      notify(`Undangan rapat dikirim ke ${recipient}`);
    },
    [inviteInput, notify]
  );

  const handleCopyInviteText = useCallback(
    (mode: 'link' | 'full') => {
      const shareUrl = buildSelfMeetingShareUrl(activeRoom.code, activeRoom.passcode);
      const payload =
        mode === 'link' ? shareUrl : formatSelfMeetingInvite({ room: activeRoom, docTitle });
      void navigator.clipboard?.writeText(payload);
      setCopiedMode(mode);
      window.setTimeout(() => setCopiedMode(null), 1800);
      notify(mode === 'link' ? 'Link rapat disalin ke clipboard' : 'Detail undangan lengkap disalin');
    },
    [activeRoom, docTitle, notify]
  );

  if (!isOpen) return null;

  // Step 1: Pre-Meeting Setup Pop-up (Nama Kegiatan, Tanggal, Waktu -> Lanjutkan)
  if (phase === 'setup') {
    return (
      <div
        data-testid="zoom-setup-modal"
        className="no-print fixed inset-0 z-[125] flex items-center justify-center bg-black/75 p-4 backdrop-blur-[2px]"
      >
        <form
          onSubmit={handleConfirmSetup}
          className="w-full max-w-[440px] overflow-hidden rounded-xl border border-[#242834] bg-[#111318] text-slate-100 shadow-2xl"
        >
          <header className="flex items-center justify-between border-b border-[#242834] bg-[#161922] px-5 py-3.5">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#2D8CFF] text-white">
                <Video className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold tracking-tight text-white">
                  Buat Jadwal Rapat
                </h2>
                <p className="text-[11px] text-slate-400">
                  Isi detail kegiatan sebelum masuk ke ruang full layar
                </p>
              </div>
            </div>
            <button
              type="button"
              data-testid="zoom-setup-close-btn"
              onClick={onClose}
              title="Tutup"
              className="flex h-7 w-7 items-center justify-center rounded border border-[#242834] bg-[#111318] text-slate-400 transition-colors hover:border-rose-500/40 hover:bg-rose-500/15 hover:text-rose-300"
            >
              <X className="h-4 w-4" />
            </button>
          </header>

          <div className="space-y-4 p-5">
            <div>
              <label
                htmlFor="zoom-activity-name"
                className="mb-1.5 block text-[11px] font-semibold tracking-wide text-slate-300 uppercase"
              >
                Nama Kegiatan
              </label>
              <input
                id="zoom-activity-name"
                type="text"
                autoFocus
                data-testid="zoom-activity-name-input"
                value={activityName}
                onChange={(e) => setActivityName(e.target.value)}
                placeholder="Contoh: Rapat Evaluasi & Presentasi Tim"
                className="h-10 w-full rounded-lg border border-[#242834] bg-[#0A0B0E] px-3 text-xs text-white placeholder:text-slate-600 focus:border-[#2D8CFF] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="zoom-activity-date"
                  className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-slate-300 uppercase"
                >
                  <Calendar className="h-3.5 w-3.5 text-[#60A5FA]" />
                  Tanggal
                </label>
                <input
                  id="zoom-activity-date"
                  type="date"
                  data-testid="zoom-activity-date-input"
                  value={activityDate}
                  onChange={(e) => setActivityDate(e.target.value)}
                  style={{ colorScheme: 'dark' }}
                  className="h-10 w-full rounded-lg border border-[#242834] bg-[#0A0B0E] px-3 text-xs text-white focus:border-[#2D8CFF] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="zoom-activity-time"
                  className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-slate-300 uppercase"
                >
                  <Clock className="h-3.5 w-3.5 text-[#60A5FA]" />
                  Waktu
                </label>
                <input
                  id="zoom-activity-time"
                  type="time"
                  data-testid="zoom-activity-time-input"
                  value={activityTime}
                  onChange={(e) => setActivityTime(e.target.value)}
                  style={{ colorScheme: 'dark' }}
                  className="h-10 w-full rounded-lg border border-[#242834] bg-[#0A0B0E] px-3 text-xs text-white focus:border-[#2D8CFF] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <footer className="flex items-center justify-end gap-2 border-t border-[#242834] bg-[#14171F] px-5 py-3.5">
            <button
              type="button"
              data-testid="zoom-setup-cancel-btn"
              onClick={onClose}
              className="rounded-lg border border-[#242834] bg-[#181B22] px-4 py-2 text-xs font-medium text-slate-300 transition-colors hover:border-slate-500 hover:text-white"
            >
              Batal
            </button>
            <button
              type="submit"
              data-testid="zoom-setup-continue-btn"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2D8CFF] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1E7CE8]"
            >
              <span>Lanjutkan</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </footer>
        </form>
      </div>
    );
  }

  const formattedDate = formatMeetingDateLabel(activeRoom.scheduledDate);
  const scheduleSummary = [
    formattedDate,
    activeRoom.scheduledTime ? `${activeRoom.scheduledTime} WIB` : '',
  ]
    .filter(Boolean)
    .join(' · ');
  const shareUrl = buildSelfMeetingShareUrl(activeRoom.code, activeRoom.passcode);

  // Minimized Mode: Compact Broadcast Card Docked Strictly on the Right Side with Expand + Close Icon
  if (minimized) {
    return (
      <aside
        data-testid="zoom-meeting-modal"
        data-minimized="true"
        style={{ bottom: `${bottomOffsetPx}px` }}
        className="no-print fixed right-4 z-[115] w-[328px] overflow-hidden rounded-lg border border-[#242834] bg-[#111318] text-slate-100 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#242834] bg-[#161922] px-3 py-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-[#2D8CFF] text-white">
              <Video className="h-3 w-3" />
            </span>
            <span className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
            <span
              data-testid="zoom-room-title"
              className="truncate text-[11px] font-semibold text-slate-100"
            >
              {activeRoom.title}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              data-testid="zoom-minimize-btn"
              onClick={onToggleMinimize}
              title="Perbesar ke layar penuh"
              className="rounded p-1 text-slate-300 hover:bg-white/10 hover:text-white"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              data-testid="zoom-close-btn"
              onClick={onClose}
              title="Akhiri & Tutup Rapat"
              className="rounded p-1 text-slate-300 hover:bg-rose-500/20 hover:text-rose-300"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="relative flex h-32 items-center justify-center bg-[#0B0D12]">
          {camActive ? (
            <video
              ref={localVideoRef}
              autoPlay
              playsInline
              muted
              className="h-full w-full -scale-x-100 object-cover"
            />
          ) : (
            <div className="px-4 text-center">
              <div className="mx-auto mb-1 flex h-10 w-10 items-center justify-center rounded-full border border-[#242834] bg-[#181C26] text-xs font-bold text-[#60A5FA]">
                YOU
              </div>
              <p className="truncate text-[11px] font-medium text-slate-200">{activeRoom.title}</p>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[#242834] bg-[#14171F] px-2.5 py-1.5">
          <div className="flex items-center gap-1">
            <button
              type="button"
              data-testid="zoom-mic-toggle"
              onClick={() => void toggleMic()}
              className={`rounded px-2 py-1 text-[10.5px] font-medium ${
                micActive ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              {micActive ? 'Mic On' : 'Mic Off'}
            </button>
            <button
              type="button"
              data-testid="zoom-camera-toggle"
              onClick={() => void toggleCamera()}
              className={`rounded px-2 py-1 text-[10.5px] font-medium ${
                camActive ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              {camActive ? 'Cam On' : 'Kamera'}
            </button>
          </div>
          {isPresentation && (
            <button
              type="button"
              data-testid="zoom-start-play-btn"
              onClick={onStartSlidePlayForZoom}
              className="inline-flex items-center gap-1 rounded bg-[#2D8CFF] px-2 py-1 text-[10.5px] font-semibold text-white hover:bg-[#1E7CE8]"
            >
              <Play className="h-2.5 w-2.5 fill-current" /> Play
            </button>
          )}
        </div>
      </aside>
    );
  }

  // Fullscreen Mode (`fixed inset-0 z-[120]`): Architectural Broadcast Studio Design
  return (
    <div
      data-testid="zoom-meeting-modal"
      data-minimized="false"
      className="no-print fixed inset-0 z-[120] flex flex-col bg-[#0A0B0E] text-slate-100"
    >
      {/* Top Studio Bar — Ultra-Clean: Title left, Invite + Minimize + Close right */}
      <header className="flex h-12 shrink-0 items-center justify-between border-b border-[#242834] bg-[#111318] px-5">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#2D8CFF] text-white">
            <Video className="h-4 w-4" />
          </div>
          <h2
            data-testid="zoom-room-title"
            className="truncate text-xs font-semibold tracking-tight text-white"
          >
            {activeRoom.title}
          </h2>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            data-testid="zoom-copy-invite-btn"
            onClick={() => setInviteModalOpen(true)}
            className="inline-flex h-7 items-center gap-1.5 rounded bg-[#2D8CFF] px-3 text-[11px] font-semibold text-white transition-colors hover:bg-[#1E7CE8]"
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>Invite</span>
            {invitedList.length > 0 && (
              <span className="rounded bg-white/20 px-1.5 py-0.5 text-[9.5px] tabular-nums">
                {invitedList.length}
              </span>
            )}
          </button>

          <span className="mx-0.5 h-4 w-px bg-[#242834]" />

          <button
            type="button"
            data-testid="zoom-minimize-btn"
            onClick={onToggleMinimize}
            title="Perkecil ke panel kanan"
            className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#242834] bg-[#181B22] text-slate-300 transition-colors hover:bg-[#222632] hover:text-white"
          >
            <Minimize2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            data-testid="zoom-close-btn"
            onClick={onClose}
            aria-label="Tutup Rapat Video"
            title="Tutup Rapat"
            className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#242834] bg-[#181B22] text-slate-300 transition-colors hover:border-rose-500/40 hover:bg-rose-500/20 hover:text-rose-200"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </header>

      {/* Main Broadcast Stage + Right Studio Chat Rail */}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* Video Stage & Centered Control Dock */}
        <main className="flex min-h-0 flex-1 flex-col justify-between p-5">
          <div
            data-testid="zoom-video-stage"
            className="grid min-h-0 flex-1 gap-4 md:grid-cols-2"
          >
            {/* Local Host Stage Tile */}
            <div className="relative flex items-center justify-center overflow-hidden rounded-lg border border-[#242834] bg-[#111318]">
              {camActive ? (
                <video
                  ref={localVideoRef}
                  autoPlay
                  playsInline
                  muted
                  className="h-full w-full -scale-x-100 object-cover"
                />
              ) : (
                <div className="text-center">
                  <div className="mx-auto mb-3 flex h-20 w-20 items-center justify-center rounded-full border border-[#242834] bg-[#181B22] text-xl font-semibold tracking-tight text-[#60A5FA]">
                    YOU
                  </div>
                  <p className="text-sm font-medium text-white">Anda (Host)</p>
                  <p className="mt-0.5 text-xs text-slate-500">Kamera tidak aktif</p>
                </div>
              )}
              <div className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded border border-white/10 bg-[#0A0B0E]/85 px-2.5 py-1 text-[11px] font-medium text-slate-200">
                {micActive ? (
                  <Mic className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <MicOff className="h-3.5 w-3.5 text-rose-400" />
                )}
                <span>Anda (Host)</span>
              </div>
            </div>

            {/* Screen Share / Participant Stage Tile */}
            <div className="relative flex items-center justify-center overflow-hidden rounded-lg border border-[#242834] bg-[#111318]">
              {screenActive ? (
                <video
                  ref={screenVideoRef}
                  autoPlay
                  playsInline
                  muted
                  className="h-full w-full object-contain bg-black"
                />
              ) : (
                <div className="max-w-xs px-6 text-center">
                  <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full border border-[#242834] bg-[#181B22] text-slate-500">
                    <Users className="h-6 w-6" />
                  </div>
                  <p className="text-sm font-medium text-slate-200">Panggung Peserta</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    {hasRemotePeer
                      ? 'Peserta terhubung di ruang ini. Mulai bicara atau aktifkan Share Layar.'
                      : 'Klik tombol Invite di kanan atas untuk mengundang peserta lain.'}
                  </p>
                </div>
              )}
              <div className="absolute bottom-3 left-3 rounded border border-white/10 bg-[#0A0B0E]/85 px-2.5 py-1 text-[11px] font-medium text-slate-300">
                {screenActive
                  ? 'Layar Anda Sedang Dibagikan'
                  : hasRemotePeer
                  ? 'Peserta Terhubung'
                  : 'Menunggu Peserta'}
              </div>
            </div>
          </div>

          {mediaNote && (
            <div className="mt-3 rounded border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-200">
              {mediaNote}
            </div>
          )}

          {/* Broadcast Control Bar (Kamera PiP Slide removed) */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#242834] bg-[#111318] px-4 py-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-testid="zoom-mic-toggle"
                onClick={() => void toggleMic()}
                className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                  micActive
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                    : 'border-[#242834] bg-[#181B22] text-slate-200 hover:bg-[#1F232D]'
                }`}
              >
                {micActive ? <Mic className="h-3.5 w-3.5" /> : <MicOff className="h-3.5 w-3.5" />}
                {micActive ? 'Mic Aktif' : 'Mic Mati'}
              </button>

              <button
                type="button"
                data-testid="zoom-camera-toggle"
                onClick={() => void toggleCamera()}
                className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                  camActive
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                    : 'border-[#242834] bg-[#181B22] text-slate-200 hover:bg-[#1F232D]'
                }`}
              >
                {camActive ? <Camera className="h-3.5 w-3.5" /> : <CameraOff className="h-3.5 w-3.5" />}
                {camActive ? 'Kamera Aktif' : 'Kamera'}
              </button>

              <button
                type="button"
                data-testid="zoom-screenshare-btn"
                onClick={() => void toggleScreenShare()}
                className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                  screenActive
                    ? 'border-sky-500/40 bg-sky-500/15 text-sky-300'
                    : 'border-[#242834] bg-[#181B22] text-slate-200 hover:bg-[#1F232D]'
                }`}
              >
                <MonitorUp className="h-3.5 w-3.5" />
                {screenActive ? 'Stop Share' : 'Share Layar'}
              </button>

              <button
                type="button"
                data-testid="zoom-record-btn"
                onClick={toggleRecording}
                className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                  isRecording
                    ? 'border-rose-500/50 bg-rose-500/20 text-rose-200'
                    : 'border-[#242834] bg-[#181B22] text-slate-200 hover:bg-[#1F232D]'
                }`}
              >
                {isRecording ? (
                  <>
                    <Square className="h-3 w-3 fill-current" /> Stop Rekam
                  </>
                ) : (
                  <>
                    <Disc className="h-3.5 w-3.5 text-rose-400" /> Rekam
                  </>
                )}
              </button>
            </div>

            {isPresentation && (
              <div className="flex items-center">
                <button
                  type="button"
                  data-testid="zoom-start-play-btn"
                  onClick={onStartSlidePlayForZoom}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#2D8CFF] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1E7CE8]"
                >
                  <Play className="h-3.5 w-3.5 fill-current" /> Play Slide
                </button>
              </div>
            )}
          </div>
        </main>

        {/* Right Studio Inspector Rail: Clean Live Meeting Chat */}
        <aside className="flex h-72 w-full shrink-0 flex-col border-t border-[#242834] bg-[#111318] lg:h-auto lg:w-[340px] lg:border-t-0 lg:border-l">
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="flex items-center gap-2 border-b border-[#242834] px-3.5 py-2.5 text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
              <MessageSquare className="h-3.5 w-3.5 text-[#60A5FA]" /> Chat Rapat ({chatMessages.length})
            </div>
            <div
              data-testid="zoom-chat-list"
              className="flex-1 space-y-2 overflow-y-auto p-3.5 text-xs"
            >
              {chatMessages.length === 0 ? (
                <p className="text-xs leading-relaxed text-slate-500">
                  Belum ada pesan rapat. Pesan langsung tersinkron di ruang ini.
                </p>
              ) : (
                chatMessages.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-md border border-[#242834] bg-[#181B22] px-3 py-2"
                  >
                    <div className="flex items-center justify-between text-[10.5px] text-[#60A5FA]">
                      <span className="font-semibold">{m.sender}</span>
                      <span className="font-mono text-slate-500">{m.timeLabel}</span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-100">{m.text}</p>
                  </div>
                ))
              )}
            </div>
            <form
              onSubmit={handleSendChat}
              className="flex items-center gap-2 border-t border-[#242834] p-3"
            >
              <input
                type="text"
                data-testid="zoom-chat-input"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Tulis pesan rapat..."
                className="min-w-0 flex-1 rounded-md border border-[#242834] bg-[#0A0B0E] px-2.5 py-1.5 text-xs text-white placeholder:text-slate-600 outline-none focus:border-[#2D8CFF]"
              />
              <button
                type="submit"
                data-testid="zoom-chat-send-btn"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#2D8CFF] text-white hover:bg-[#1E7CE8]"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>
        </aside>
      </div>

      {/* Invite Participants Pop-up Modal */}
      {inviteModalOpen && (
        <div
          data-testid="zoom-invite-modal"
          className="fixed inset-0 z-[130] flex items-center justify-center bg-black/75 p-4 backdrop-blur-[2px]"
        >
          <div className="w-full max-w-[460px] overflow-hidden rounded-xl border border-[#242834] bg-[#111318] text-slate-100 shadow-2xl">
            <header className="flex items-center justify-between border-b border-[#242834] bg-[#161922] px-5 py-3.5">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#2D8CFF] text-white">
                  <UserPlus className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold tracking-tight text-white">
                    Undang Peserta Lainnya
                  </h3>
                  <p className="truncate text-[11px] text-slate-400">
                    {activeRoom.title}
                    {scheduleSummary ? ` · ${scheduleSummary}` : ''}
                  </p>
                </div>
              </div>
              <button
                type="button"
                data-testid="zoom-invite-close-btn"
                onClick={() => setInviteModalOpen(false)}
                title="Tutup"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-[#242834] bg-[#111318] text-slate-400 transition-colors hover:border-rose-500/40 hover:bg-rose-500/15 hover:text-rose-300"
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            <div className="space-y-4 p-5">
              {/* Invite by Name or Email */}
              <form onSubmit={handleSendInviteParticipant} className="space-y-2">
                <label
                  htmlFor="zoom-invite-participant"
                  className="block text-[11px] font-semibold tracking-wide text-slate-300 uppercase"
                >
                  Kirim Undangan Langsung
                </label>
                <div className="flex gap-2">
                  <input
                    id="zoom-invite-participant"
                    type="text"
                    autoFocus
                    data-testid="zoom-invite-input"
                    value={inviteInput}
                    onChange={(e) => setInviteInput(e.target.value)}
                    placeholder="Nama peserta atau alamat email..."
                    className="h-9 min-w-0 flex-1 rounded-lg border border-[#242834] bg-[#0A0B0E] px-3 text-xs text-white placeholder:text-slate-600 focus:border-[#2D8CFF] focus:outline-none"
                  />
                  <button
                    type="submit"
                    data-testid="zoom-invite-send-btn"
                    className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-[#2D8CFF] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#1E7CE8]"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Undang</span>
                  </button>
                </div>
              </form>

              {/* Share Link & Access Info */}
              <div className="rounded-lg border border-[#242834] bg-[#0A0B0E] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span className="inline-flex items-center gap-1.5 font-medium text-slate-300">
                    <Link2 className="h-3.5 w-3.5 text-[#60A5FA]" />
                    Tautan & Akses Ruang
                  </span>
                  <span className="font-mono text-[10.5px] text-slate-400">
                    Kode: <strong className="text-slate-200">{activeRoom.code}</strong> · Sandi:{' '}
                    <strong className="text-slate-200">{activeRoom.passcode}</strong>
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={shareUrl}
                    onClick={(e) => (e.target as HTMLInputElement).select()}
                    className="h-8 min-w-0 flex-1 rounded border border-[#242834] bg-[#111318] px-2.5 font-mono text-[11px] text-slate-300 outline-none"
                  />
                  <button
                    type="button"
                    data-testid="zoom-invite-copy-link-btn"
                    onClick={() => handleCopyInviteText('link')}
                    className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded border border-[#242834] bg-[#181B22] px-2.5 text-[11px] font-medium text-slate-200 hover:border-slate-500 hover:text-white"
                  >
                    {copiedMode === 'link' ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-400" /> Tersalin
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" /> Salin Link
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Invited Participants List */}
              <div>
                <div className="mb-2 flex items-center justify-between text-[11px] font-semibold tracking-wide text-slate-400 uppercase">
                  <span>Peserta Diundang ({invitedList.length})</span>
                </div>
                <div
                  data-testid="zoom-invited-list"
                  className="max-h-36 space-y-1.5 overflow-y-auto"
                >
                  {invitedList.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-[#242834] py-4 text-center text-[11px] text-slate-500">
                      Tambahkan nama atau email peserta di atas untuk mengundang.
                    </p>
                  ) : (
                    invitedList.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between rounded-lg border border-[#242834] bg-[#181B22] px-3 py-2 text-xs"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#2D8CFF]/20 text-[10px] font-bold text-[#60A5FA] uppercase">
                            {item.recipient.slice(0, 1)}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-medium text-slate-100">{item.recipient}</p>
                            <p className="text-[10px] text-slate-400">
                              Undangan dikirim · {item.sentAt}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setInvitedList((prev) => prev.filter((row) => row.id !== item.id))
                          }
                          title="Batalkan undangan"
                          className="rounded p-1 text-slate-500 hover:bg-rose-500/15 hover:text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            <footer className="flex items-center justify-between border-t border-[#242834] bg-[#14171F] px-5 py-3">
              <button
                type="button"
                data-testid="zoom-invite-copy-full-btn"
                onClick={() => handleCopyInviteText('full')}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#60A5FA] hover:text-white"
              >
                {copiedMode === 'full' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" /> Info Lengkap Tersalin
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" /> Salin Info Jadwal & Sandi
                  </>
                )}
              </button>
              <button
                type="button"
                data-testid="zoom-invite-done-btn"
                onClick={() => setInviteModalOpen(false)}
                className="rounded-lg border border-[#242834] bg-[#181B22] px-4 py-1.5 text-xs font-medium text-white hover:border-slate-500"
              >
                Tutup
              </button>
            </footer>
          </div>
        </div>
      )}
    </div>
  );
};
