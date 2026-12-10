import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  Check,
  Copy,
  Disc,
  Link2,
  Maximize2,
  MessageSquare,
  Mic,
  MicOff,
  Minimize2,
  MonitorUp,
  PictureInPicture2,
  Play,
  Plus,
  Send,
  Square,
  Users,
  Video,
  X,
} from 'lucide-react';
import {
  type CakrawalaMeetingRoom,
  type MeetingChatMessage,
  createCakrawalaMeetingRoom,
  formatSelfMeetingInvite,
  loadSavedMeetingRooms,
  parseSelfMeetingCode,
  saveMeetingRooms,
} from '../utils/zoomIntegration';

interface ZoomMeetingModalProps {
  isOpen: boolean;
  minimized: boolean;
  bottomOffsetPx?: number;
  docTitle: string;
  isPresentation: boolean;
  pipCameraEnabled: boolean;
  onToggleMinimize: () => void;
  onTogglePipCamera: (next: boolean) => void;
  onStartSlidePlayForZoom: () => void;
  onClose: () => void;
  notify: (msg: string) => void;
  initialJoinCode?: string | null;
}

/** Floating presenter webcam PiP bubble shown inside Slide Play mode when Kamera PiP is enabled. */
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

export const ZoomMeetingModal: React.FC<ZoomMeetingModalProps> = ({
  isOpen,
  minimized,
  bottomOffsetPx = 36,
  docTitle,
  isPresentation,
  pipCameraEnabled,
  onToggleMinimize,
  onTogglePipCamera,
  onStartSlidePlayForZoom,
  onClose,
  notify,
  initialJoinCode,
}) => {
  const [savedRooms, setSavedRooms] = useState<CakrawalaMeetingRoom[]>(loadSavedMeetingRooms);
  const [activeRoom, setActiveRoom] = useState<CakrawalaMeetingRoom>(() => {
    const existing = loadSavedMeetingRooms();
    if (initialJoinCode) {
      return createCakrawalaMeetingRoom(docTitle || 'Rapat Video Cakrawala', initialJoinCode);
    }
    if (existing.length > 0) return existing[0];
    const created = createCakrawalaMeetingRoom(docTitle || 'Rapat Video Cakrawala');
    saveMeetingRooms([created]);
    return created;
  });

  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [copiedInvite, setCopiedInvite] = useState(false);

  // Live built-in WebRTC media streams
  const [camActive, setCamActive] = useState(false);
  const [micActive, setMicActive] = useState(false);
  const [screenActive, setScreenActive] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [mediaNote, setMediaNote] = useState<string | null>(null);
  const [hasRemotePeer, setHasRemotePeer] = useState(false);

  // Chat + serverless P2P signaling state
  const [chatMessages, setChatMessages] = useState<MeetingChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [showP2pPanel, setShowP2pPanel] = useState(false);
  const [p2pSignalDraft, setP2pSignalDraft] = useState('');
  const [p2pSignalOut, setP2pSignalOut] = useState('');

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const screenVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);

  const camStreamRef = useRef<MediaStream | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const peerConnRef = useRef<RTCPeerConnection | null>(null);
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
    if (peerConnRef.current) {
      peerConnRef.current.close();
      peerConnRef.current = null;
    }
    setCamActive(false);
    setMicActive(false);
    setScreenActive(false);
    setIsRecording(false);
    setHasRemotePeer(false);
  }, []);

  // Rebind video streams whenever toggling between fullscreen and right-docked mini mode.
  useEffect(() => {
    if (!isOpen) return;
    if (camActive && camStreamRef.current && localVideoRef.current) {
      localVideoRef.current.srcObject = camStreamRef.current;
    }
    if (screenActive && screenStreamRef.current && screenVideoRef.current) {
      screenVideoRef.current.srcObject = screenStreamRef.current;
    }
  }, [isOpen, minimized, camActive, screenActive]);

  // Meeting timer + Escape close (only closes when fullscreen, never steals Esc while minimized).
  useEffect(() => {
    if (!isOpen) {
      stopAllStreams();
      return;
    }
    const tid = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => {
      window.clearInterval(tid);
      stopAllStreams();
    };
  }, [isOpen, stopAllStreams]);

  useEffect(() => {
    if (!isOpen || minimized) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, minimized, onClose]);

  // Same-browser BroadcastChannel live chat & presence sync.
  useEffect(() => {
    if (!isOpen || typeof BroadcastChannel === 'undefined') return;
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
  }, [isOpen, activeRoom.code]);

  const handleCreateNewRoom = useCallback(() => {
    const newRoom = createCakrawalaMeetingRoom(
      docTitle && docTitle !== 'Untitled Presentation' && docTitle !== 'Untitled Document'
        ? `Rapat: ${docTitle}`
        : 'Rapat Video Cakrawala'
    );
    setActiveRoom(newRoom);
    setSavedRooms((prev) => {
      const next = [newRoom, ...prev.filter((r) => r.code !== newRoom.code)];
      saveMeetingRooms(next);
      return next;
    });
    setElapsedSec(0);
    setChatMessages([]);
    setP2pSignalOut('');
    notify(`Ruang rapat baru dibuat (${newRoom.code})`);
  }, [docTitle, notify]);

  const handleJoinRoomByCode = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const parsedCode = parseSelfMeetingCode(joinCodeInput);
      if (!parsedCode) {
        setMediaNote('Masukkan kode ruang rapat yang valid (contoh: CKW-123-456).');
        return;
      }
      const existing = savedRooms.find((r) => r.code === parsedCode);
      const room = existing || createCakrawalaMeetingRoom(`Rapat ${parsedCode}`, parsedCode);
      setActiveRoom(room);
      if (!existing) {
        const next = [room, ...savedRooms];
        setSavedRooms(next);
        saveMeetingRooms(next);
      }
      setJoinCodeInput('');
      setMediaNote(null);
      notify(`Bergabung ke ruang rapat ${room.code}`);
    },
    [joinCodeInput, savedRooms, notify]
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
      notify(`Rekaman rapat ${activeRoom.code}.webm disimpan`);
    };
    rec.start();
    setIsRecording(true);
    setMediaNote(null);
  }, [isRecording, activeRoom.code, notify]);

  const setupPeerConnection = useCallback(() => {
    if (peerConnRef.current) peerConnRef.current.close();
    const pc = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
    });
    const combined = new MediaStream();
    camStreamRef.current?.getTracks().forEach((t) => combined.addTrack(t));
    micStreamRef.current?.getTracks().forEach((t) => combined.addTrack(t));
    combined.getTracks().forEach((track) => pc.addTrack(track, combined));

    pc.ontrack = (ev) => {
      setHasRemotePeer(true);
      if (remoteVideoRef.current && ev.streams[0]) {
        remoteVideoRef.current.srcObject = ev.streams[0];
      }
    };
    peerConnRef.current = pc;
    return pc;
  }, []);

  const handleCreateP2pOffer = useCallback(async () => {
    if (typeof RTCPeerConnection === 'undefined') return;
    const pc = setupPeerConnection();
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    await new Promise<void>((resolve) => {
      if (pc.iceGatheringState === 'complete') return resolve();
      const timeout = window.setTimeout(resolve, 900);
      pc.onicegatheringstatechange = () => {
        if (pc.iceGatheringState === 'complete') {
          window.clearTimeout(timeout);
          resolve();
        }
      };
    });
    const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(pc.localDescription))));
    setP2pSignalOut(encoded);
    void navigator.clipboard?.writeText(encoded);
    notify('Kode koneksi P2P dibuat & disalin — berikan ke peserta lain');
  }, [setupPeerConnection, notify]);

  const handleAcceptP2pSignal = useCallback(async () => {
    const raw = p2pSignalDraft.trim();
    if (!raw || typeof RTCPeerConnection === 'undefined') return;
    try {
      const desc = JSON.parse(decodeURIComponent(escape(atob(raw)))) as RTCSessionDescriptionInit;
      if (desc.type === 'offer') {
        const pc = setupPeerConnection();
        await pc.setRemoteDescription(desc);
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        await new Promise<void>((resolve) => {
          if (pc.iceGatheringState === 'complete') return resolve();
          const timeout = window.setTimeout(resolve, 900);
          pc.onicegatheringstatechange = () => {
            if (pc.iceGatheringState === 'complete') {
              window.clearTimeout(timeout);
              resolve();
            }
          };
        });
        const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(pc.localDescription))));
        setP2pSignalOut(encoded);
        setP2pSignalDraft('');
        notify('Kode balasan P2P dibuat — kirim balik ke Host');
      } else if (desc.type === 'answer' && peerConnRef.current) {
        await peerConnRef.current.setRemoteDescription(desc);
        setP2pSignalDraft('');
        notify('Peserta P2P terhubung langsung!');
      }
    } catch {
      setMediaNote('Kode sinyal P2P tidak valid.');
    }
  }, [p2pSignalDraft, setupPeerConnection, notify]);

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
        payload: { ...msg, sender: `Peserta (${activeRoom.code})` },
      });
      setChatInput('');
    },
    [chatInput, elapsedSec, activeRoom.code]
  );

  const handleCopyInvite = useCallback(() => {
    const text = formatSelfMeetingInvite({ room: activeRoom, docTitle });
    void navigator.clipboard?.writeText(text);
    setCopiedInvite(true);
    window.setTimeout(() => setCopiedInvite(false), 1800);
    notify('Undangan ruang rapat disalin ke clipboard');
  }, [activeRoom, docTitle, notify]);

  if (!isOpen) return null;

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
              data-testid="zoom-room-code"
              className="truncate font-mono text-[11px] font-semibold text-slate-100"
            >
              {activeRoom.code}
            </span>
            <span className="font-mono text-[10px] tabular-nums text-slate-400">
              {formatClock(elapsedSec)}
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
            <div className="text-center">
              <div className="mx-auto mb-1 flex h-10 w-10 items-center justify-center rounded-full border border-[#242834] bg-[#181C26] text-xs font-bold text-[#60A5FA]">
                YOU
              </div>
              <p className="text-[11px] font-medium text-slate-300">{activeRoom.title}</p>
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

  // Fullscreen Mode (`fixed inset-0`): Architectural Broadcast Studio Design
  return (
    <div
      data-testid="zoom-meeting-modal"
      data-minimized="false"
      className="no-print fixed inset-0 z-[120] flex flex-col bg-[#0A0B0E] text-slate-100"
    >
      {/* Top Studio Bar */}
      <header className="flex h-12 shrink-0 items-center justify-between border-b border-[#242834] bg-[#111318] px-5">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#2D8CFF] text-white">
            <Video className="h-4 w-4" />
          </div>
          <div className="flex items-center gap-2.5 min-w-0">
            <h2 className="truncate text-xs font-semibold tracking-tight text-white">
              {activeRoom.title}
            </h2>
            <span className="inline-flex items-center gap-1.5 rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              LIVE · {formatClock(elapsedSec)}
            </span>
            <span
              data-testid="zoom-room-code"
              className="rounded border border-[#242834] bg-[#181B22] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#60A5FA]"
            >
              {activeRoom.code}
            </span>
            <span className="hidden font-mono text-[10.5px] text-slate-400 sm:inline">
              Passcode: {activeRoom.passcode}
            </span>
            <span className="hidden rounded border border-[#242834] px-1.5 py-0.5 text-[10px] text-slate-400 md:inline">
              Buatan Sendiri (Tanpa API Key)
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            data-testid="zoom-create-room-btn"
            onClick={handleCreateNewRoom}
            className="inline-flex h-7 items-center gap-1 rounded bg-[#2D8CFF] px-2.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#1E7CE8]"
          >
            <Plus className="h-3.5 w-3.5" /> Buat Ruang Baru
          </button>
          <button
            type="button"
            data-testid="zoom-copy-invite-btn"
            onClick={handleCopyInvite}
            className="inline-flex h-7 items-center gap-1 rounded border border-[#242834] bg-[#181B22] px-2.5 text-[11px] font-medium text-slate-200 transition-colors hover:border-[#374151] hover:bg-[#1E222B]"
          >
            {copiedInvite ? (
              <>
                <Check className="h-3 w-3 text-emerald-400" /> Tersalin
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" /> Salin Undangan
              </>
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

      {/* Main Broadcast Stage + Right Studio Rail */}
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

            {/* Screen Share / Remote Peer Stage Tile */}
            <div className="relative flex items-center justify-center overflow-hidden rounded-lg border border-[#242834] bg-[#111318]">
              {screenActive ? (
                <video
                  ref={screenVideoRef}
                  autoPlay
                  playsInline
                  muted
                  className="h-full w-full object-contain bg-black"
                />
              ) : hasRemotePeer ? (
                <video
                  ref={remoteVideoRef}
                  autoPlay
                  playsInline
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="max-w-xs px-6 text-center">
                  <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full border border-[#242834] bg-[#181B22] text-slate-500">
                    <Users className="h-6 w-6" />
                  </div>
                  <p className="text-sm font-medium text-slate-200">
                    Panggung Peserta ({activeRoom.code})
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    Bagikan kode ruang atau hubungkan peserta melalui Koneksi P2P WebRTC di panel kanan.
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

          {/* Centered Broadcast Control Bar */}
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

            <div className="flex items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#242834] bg-[#181B22] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-[#1F232D]">
                <input
                  type="checkbox"
                  data-testid="zoom-pip-toggle"
                  checked={pipCameraEnabled}
                  onChange={(e) => onTogglePipCamera(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[#2D8CFF]"
                />
                <PictureInPicture2 className="h-3.5 w-3.5 text-[#60A5FA]" />
                <span>Kamera PiP Slide</span>
              </label>

              {isPresentation && (
                <button
                  type="button"
                  data-testid="zoom-start-play-btn"
                  onClick={() => {
                    onToggleMinimize();
                    onStartSlidePlayForZoom();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#2D8CFF] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1E7CE8]"
                >
                  <Play className="h-3.5 w-3.5 fill-current" /> Play Slide
                </button>
              )}
            </div>
          </div>
        </main>

        {/* Right Studio Inspector Rail: Join Code, Serverless P2P & Live Chat */}
        <aside className="flex h-72 w-full shrink-0 flex-col border-t border-[#242834] bg-[#111318] lg:h-auto lg:w-[340px] lg:border-t-0 lg:border-l">
          <form onSubmit={handleJoinRoomByCode} className="border-b border-[#242834] p-3.5">
            <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Gabung Ruang Lain
            </label>
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                data-testid="zoom-join-code-input"
                value={joinCodeInput}
                onChange={(e) => setJoinCodeInput(e.target.value)}
                placeholder="CKW-123-456 atau link..."
                className="min-w-0 flex-1 rounded border border-[#242834] bg-[#0A0B0E] px-2.5 py-1.5 text-xs text-white placeholder:text-slate-600 outline-none focus:border-[#2D8CFF]"
              />
              <button
                type="submit"
                data-testid="zoom-join-code-btn"
                className="rounded border border-[#242834] bg-[#181B22] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#222632]"
              >
                Gabung
              </button>
            </div>
          </form>

          <div className="border-b border-[#242834]">
            <button
              type="button"
              onClick={() => setShowP2pPanel((v) => !v)}
              className="flex w-full items-center justify-between px-3.5 py-2.5 text-xs font-medium text-slate-200 hover:bg-white/[0.03]"
            >
              <span className="inline-flex items-center gap-2">
                <Link2 className="h-3.5 w-3.5 text-[#60A5FA]" /> Koneksi P2P (WebRTC Langsung)
              </span>
              <span className="font-mono text-[10px] text-slate-400">
                {showP2pPanel ? 'Tutup' : 'Buka'}
              </span>
            </button>
            {showP2pPanel && (
              <div className="space-y-2 px-3.5 pb-3.5 text-xs">
                <button
                  type="button"
                  onClick={() => void handleCreateP2pOffer()}
                  className="w-full rounded border border-[#2D8CFF]/40 bg-[#2D8CFF]/15 px-2.5 py-1.5 text-[11px] font-medium text-[#60A5FA] hover:bg-[#2D8CFF]/25"
                >
                  1. Buat & Salin Kode P2P (Host)
                </button>
                {p2pSignalOut && (
                  <textarea
                    readOnly
                    rows={2}
                    value={p2pSignalOut}
                    onClick={(e) => (e.target as HTMLTextAreaElement).select()}
                    className="w-full resize-none rounded border border-[#242834] bg-[#0A0B0E] p-1.5 font-mono text-[9.5px] text-sky-200"
                  />
                )}
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={p2pSignalDraft}
                    onChange={(e) => setP2pSignalDraft(e.target.value)}
                    placeholder="2. Tempel kode Offer/Answer P2P..."
                    className="min-w-0 flex-1 rounded border border-[#242834] bg-[#0A0B0E] px-2 py-1 text-[11px] text-white outline-none focus:border-[#2D8CFF]"
                  />
                  <button
                    type="button"
                    onClick={() => void handleAcceptP2pSignal()}
                    className="rounded bg-emerald-500 px-2.5 py-1 text-[11px] font-semibold text-slate-950"
                  >
                    Sambung
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="flex min-h-0 flex-1 flex-col">
            <div className="flex items-center gap-2 border-b border-[#242834] px-3.5 py-2 text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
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
    </div>
  );
};
