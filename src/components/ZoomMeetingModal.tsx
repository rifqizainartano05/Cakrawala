import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  Check,
  Copy,
  ExternalLink,
  MonitorUp,
  PictureInPicture2,
  Play,
  Plus,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import {
  type ZoomSavedRoom,
  formatZoomInviteText,
  formatZoomMeetingId,
  loadSavedZoomRooms,
  parseZoomMeetingInput,
  saveZoomRooms,
} from '../utils/zoomIntegration';

interface ZoomMeetingModalProps {
  isOpen: boolean;
  docTitle: string;
  isPresentation: boolean;
  pipCameraEnabled: boolean;
  onTogglePipCamera: (next: boolean) => void;
  onStartSlidePlayForZoom: () => void;
  onClose: () => void;
  notify: (msg: string) => void;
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
      className="group absolute bottom-3 left-3 z-20 flex h-28 w-44 flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-[#2D8CFF] bg-slate-950/90 shadow-2xl"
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
      <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/80 to-transparent px-2 py-1 text-[9.5px] font-medium text-white">
        <span className="inline-flex items-center gap-1">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Zoom PiP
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

export const ZoomMeetingModal: React.FC<ZoomMeetingModalProps> = ({
  isOpen,
  docTitle,
  isPresentation,
  pipCameraEnabled,
  onTogglePipCamera,
  onStartSlidePlayForZoom,
  onClose,
  notify,
}) => {
  const [meetingInput, setMeetingInput] = useState('');
  const [passcodeInput, setPasscodeInput] = useState('');
  const [roomTitleInput, setRoomTitleInput] = useState('');
  const [savedRooms, setSavedRooms] = useState<ZoomSavedRoom[]>(loadSavedZoomRooms);
  const [copiedInvite, setCopiedInvite] = useState(false);

  const [camActive, setCamActive] = useState(false);
  const [camStatusNote, setCamStatusNote] = useState<string | null>(null);
  const [screenActive, setScreenActive] = useState(false);

  const previewVideoRef = useRef<HTMLVideoElement | null>(null);
  const camStreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const screenVideoRef = useRef<HTMLVideoElement | null>(null);

  const parsedMeeting = useMemo(
    () => parseZoomMeetingInput(meetingInput, passcodeInput),
    [meetingInput, passcodeInput]
  );

  const stopPreviewStreams = useCallback(() => {
    if (camStreamRef.current) {
      camStreamRef.current.getTracks().forEach((t) => t.stop());
      camStreamRef.current = null;
    }
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
    }
    setCamActive(false);
    setScreenActive(false);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      stopPreviewStreams();
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      stopPreviewStreams();
    };
  }, [isOpen, onClose, stopPreviewStreams]);

  const toggleLocalCamera = useCallback(async () => {
    if (camActive && camStreamRef.current) {
      camStreamRef.current.getTracks().forEach((t) => t.stop());
      camStreamRef.current = null;
      setCamActive(false);
      setCamStatusNote(null);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setCamStatusNote('Perangkat tidak mendukung akses kamera browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      camStreamRef.current = stream;
      setCamActive(true);
      setCamStatusNote(null);
      window.requestAnimationFrame(() => {
        if (previewVideoRef.current) {
          previewVideoRef.current.srcObject = stream;
        }
      });
    } catch {
      setCamStatusNote('Kamera belum tersedia atau izin kamera ditolak.');
    }
  }, [camActive]);

  const toggleScreenSharePreview = useCallback(async () => {
    if (screenActive && screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
      setScreenActive(false);
      return;
    }
    if (!navigator.mediaDevices?.getDisplayMedia) {
      setCamStatusNote('Browser ini tidak mendukung Screen Capture.');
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
      setCamStatusNote(null);
      window.requestAnimationFrame(() => {
        if (screenVideoRef.current) {
          screenVideoRef.current.srcObject = stream;
        }
      });
    } catch {
      setCamStatusNote('Share screen dibatalkan.');
    }
  }, [screenActive]);

  const handleSaveRoom = useCallback(() => {
    if (!parsedMeeting) return;
    const room: ZoomSavedRoom = {
      id: `zoom-${Date.now()}`,
      title: roomTitleInput.trim() || `Rapat ${parsedMeeting.formattedId}`,
      meetingId: parsedMeeting.meetingId,
      passcode: parsedMeeting.passcode || undefined,
      originalUrl: parsedMeeting.originalUrl,
      savedAt: new Date().toISOString(),
    };
    const next = [room, ...savedRooms.filter((r) => r.meetingId !== room.meetingId)];
    setSavedRooms(next);
    saveZoomRooms(next);
    notify(`Rapat Zoom "${room.title}" disimpan`);
  }, [parsedMeeting, roomTitleInput, savedRooms, notify]);

  const handleCopyInvite = useCallback(() => {
    if (!parsedMeeting) return;
    const text = formatZoomInviteText({
      roomTitle: roomTitleInput,
      docTitle,
      meeting: parsedMeeting,
    });
    void navigator.clipboard?.writeText(text);
    setCopiedInvite(true);
    window.setTimeout(() => setCopiedInvite(false), 1800);
    notify('Undangan Zoom disalin ke clipboard');
  }, [parsedMeeting, roomTitleInput, docTitle, notify]);

  if (!isOpen) return null;

  return (
    <div
      data-testid="zoom-meeting-modal"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="no-print fixed inset-0 z-[105] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] text-[var(--ide-text)] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--ide-border)] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#2D8CFF] text-white shadow">
              <Video className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold">Zoom Meeting & Presentasi</h2>
              <p className="text-[11px] text-[var(--ide-text-muted)]">
                Gabung rapat Zoom, siapkan kamera PiP presenter, dan bagikan presentasi Cakrawala
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="zoom-close-btn"
            onClick={onClose}
            aria-label="Tutup Zoom Meeting"
            className="rounded p-1 text-[var(--ide-text-muted)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="grid gap-4 overflow-y-auto p-5 md:grid-cols-2">
          {/* Left Column: Zoom Link / Meeting ID + Actions + Saved Rooms */}
          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[var(--ide-text-secondary)]">
                Link Zoom atau Meeting ID
              </label>
              <input
                type="text"
                data-testid="zoom-meeting-input"
                value={meetingInput}
                onChange={(e) => setMeetingInput(e.target.value)}
                placeholder="https://zoom.us/j/... atau 842 9103 4412"
                className="w-full rounded-md border border-[var(--ide-border-strong)] bg-[var(--ide-bg-input)] px-3 py-1.5 text-xs text-[var(--ide-text)] outline-none focus:border-[#2D8CFF]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-[var(--ide-text-secondary)]">
                  Passcode
                </label>
                <input
                  type="text"
                  data-testid="zoom-passcode-input"
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  placeholder="Opsional"
                  className="w-full rounded-md border border-[var(--ide-border-strong)] bg-[var(--ide-bg-input)] px-2.5 py-1.5 text-xs text-[var(--ide-text)] outline-none focus:border-[#2D8CFF]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-[var(--ide-text-secondary)]">
                  Nama Ruang Rapat
                </label>
                <input
                  type="text"
                  data-testid="zoom-room-title-input"
                  value={roomTitleInput}
                  onChange={(e) => setRoomTitleInput(e.target.value)}
                  placeholder="Misal: Rapat Tim"
                  className="w-full rounded-md border border-[var(--ide-border-strong)] bg-[var(--ide-bg-input)] px-2.5 py-1.5 text-xs text-[var(--ide-text)] outline-none focus:border-[#2D8CFF]"
                />
              </div>
            </div>

            {parsedMeeting ? (
              <div
                data-testid="zoom-parsed-card"
                className="space-y-2 rounded-lg border border-[#2D8CFF]/35 bg-[#2D8CFF]/10 p-3"
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-[#5AA9FF]">
                    ID: {parsedMeeting.formattedId}
                  </span>
                  {parsedMeeting.passcode && (
                    <span className="font-mono text-[10px] text-[var(--ide-text-secondary)]">
                      Pwd: {parsedMeeting.passcode}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    data-testid="zoom-launch-app-btn"
                    onClick={() => window.open(parsedMeeting.appJoinUrl, '_blank')}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-md bg-[#2D8CFF] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#1E7CE8]"
                  >
                    <Video className="h-3.5 w-3.5" /> Buka App Zoom
                  </button>
                  <button
                    type="button"
                    data-testid="zoom-launch-web-btn"
                    onClick={() => window.open(parsedMeeting.webJoinUrl, '_blank', 'noopener,noreferrer')}
                    className="inline-flex items-center gap-1 rounded-md border border-[var(--ide-border-strong)] bg-[var(--ide-bg-sidebar)] px-2.5 py-1.5 text-[11px] font-medium hover:bg-[var(--ide-bg-hover)]"
                  >
                    Browser <ExternalLink className="h-3 w-3" />
                  </button>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    data-testid="zoom-save-room-btn"
                    onClick={handleSaveRoom}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded border border-[var(--ide-border)] px-2 py-1 text-[10.5px] font-medium hover:bg-[var(--ide-bg-hover)]"
                  >
                    <Plus className="h-3 w-3" /> Simpan Rapat
                  </button>
                  <button
                    type="button"
                    data-testid="zoom-copy-invite-btn"
                    onClick={handleCopyInvite}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded border border-[var(--ide-border)] px-2 py-1 text-[10.5px] font-medium hover:bg-[var(--ide-bg-hover)]"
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
                </div>
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-[var(--ide-border)] px-3 py-2.5 text-[11px] text-[var(--ide-text-muted)]">
                Tempel link undangan Zoom (`zoom.us/j/...`) atau ketik 9–11 digit Meeting ID untuk bergabung atau menyalin undangan.
              </div>
            )}

            {/* Saved Meetings List */}
            <div>
              <div className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-[var(--ide-text-muted)]">
                Rapat Tersimpan ({savedRooms.length})
              </div>
              {savedRooms.length === 0 ? (
                <p className="text-[11px] text-[var(--ide-text-muted)]">
                  Belum ada ruang rapat Zoom tersimpan.
                </p>
              ) : (
                <div className="max-h-28 space-y-1 overflow-y-auto">
                  {savedRooms.map((room) => (
                    <div
                      key={room.id}
                      className="flex items-center justify-between gap-2 rounded border border-[var(--ide-border)] bg-[var(--ide-bg-sidebar)] px-2.5 py-1.5 text-xs"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setMeetingInput(room.originalUrl || room.meetingId);
                          setPasscodeInput(room.passcode || '');
                          setRoomTitleInput(room.title);
                        }}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="truncate font-medium">{room.title}</div>
                        <div className="font-mono text-[10px] text-[var(--ide-text-muted)]">
                          {formatZoomMeetingId(room.meetingId)}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const next = savedRooms.filter((r) => r.id !== room.id);
                          setSavedRooms(next);
                          saveZoomRooms(next);
                        }}
                        title="Hapus ruang tersimpan"
                        className="rounded p-1 text-[var(--ide-text-muted)] hover:text-rose-400"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Local Presenter Camera Preview, PiP for Play & Screen Share */}
          <div className="flex flex-col space-y-3">
            <div className="relative flex h-44 w-full items-center justify-center overflow-hidden rounded-lg border border-[var(--ide-border-strong)] bg-slate-950">
              {camActive ? (
                <video
                  ref={previewVideoRef}
                  autoPlay
                  playsInline
                  muted
                  className="h-full w-full -scale-x-100 object-cover"
                />
              ) : screenActive ? (
                <video
                  ref={screenVideoRef}
                  autoPlay
                  playsInline
                  muted
                  className="h-full w-full object-contain"
                />
              ) : (
                <div className="px-4 text-center text-xs text-slate-400">
                  <Camera className="mx-auto mb-1.5 h-6 w-6 text-slate-500" />
                  <p>Pratinjau Kamera & Layar Presenter</p>
                  {camStatusNote && (
                    <p className="mt-1 text-[10.5px] text-amber-400">{camStatusNote}</p>
                  )}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                data-testid="zoom-camera-toggle"
                onClick={() => void toggleLocalCamera()}
                className={`inline-flex items-center justify-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  camActive
                    ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                    : 'border-[var(--ide-border-strong)] bg-[var(--ide-bg-sidebar)] hover:bg-[var(--ide-bg-hover)]'
                }`}
              >
                {camActive ? <CameraOff className="h-3.5 w-3.5" /> : <Camera className="h-3.5 w-3.5" />}
                {camActive ? 'Matikan Cam' : 'Tes Kamera'}
              </button>

              <button
                type="button"
                data-testid="zoom-screenshare-btn"
                onClick={() => void toggleScreenSharePreview()}
                className={`inline-flex items-center justify-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  screenActive
                    ? 'border-sky-500/50 bg-sky-500/15 text-sky-300'
                    : 'border-[var(--ide-border-strong)] bg-[var(--ide-bg-sidebar)] hover:bg-[var(--ide-bg-hover)]'
                }`}
              >
                <MonitorUp className="h-3.5 w-3.5" />
                {screenActive ? 'Stop Share' : 'Share Layar'}
              </button>
            </div>

            <div className="rounded-lg border border-[var(--ide-border)] bg-[var(--ide-bg-sidebar)] p-3">
              <label className="flex cursor-pointer items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <PictureInPicture2 className="h-3.5 w-3.5 text-[#2D8CFF]" />
                  Kamera PiP saat Slide Play
                </span>
                <input
                  type="checkbox"
                  data-testid="zoom-pip-toggle"
                  checked={pipCameraEnabled}
                  onChange={(e) => onTogglePipCamera(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[#2D8CFF]"
                />
              </label>
              <p className="mt-1 text-[10.5px] text-[var(--ide-text-muted)]">
                Menampilkan gelembung kamera wajah di pojok slide saat mode Play dibagikan ke Zoom.
              </p>
              {isPresentation && (
                <button
                  type="button"
                  data-testid="zoom-start-play-btn"
                  onClick={() => {
                    onClose();
                    onStartSlidePlayForZoom();
                  }}
                  className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-[var(--ide-accent)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--ide-accent-hover)]"
                >
                  <Play className="h-3 w-3 fill-current" /> Mulai Play Slide untuk Share Zoom
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
