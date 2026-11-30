import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { JSONContent } from '@tiptap/core';
import {
  Camera,
  Check,
  FilePlus2,
  FolderOpen,
  RotateCw,
  ScanLine,
  Trash2,
  VideoOff,
  X,
} from 'lucide-react';

export type ScanEnhancementFilter = 'bw' | 'contrast' | 'color';

interface ScannedPage {
  id: string;
  name: string;
  rawUrl: string;
  processedUrl: string;
  filter: ScanEnhancementFilter;
  rotation: number;
}

interface ScanDocumentModalProps {
  isOpen: boolean;
  targetDocTitle?: string;
  onClose: () => void;
  onInsertScanPages: (nodes: JSONContent[], createNewDoc: boolean) => void;
}

async function readFileAsDataUrl(file: File): Promise<string> {
  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Gagal membaca berkas hasil scan.'));
    reader.readAsDataURL(file);
  });
}

async function processScanImage(
  rawUrl: string,
  filter: ScanEnhancementFilter,
  rotation: number
): Promise<string> {
  return await new Promise<string>((resolve) => {
    const img = new window.Image();
    img.onload = () => {
      const maxDim = 1500;
      const w0 = img.naturalWidth || 800;
      const h0 = img.naturalHeight || 1100;
      const scale = Math.min(1, maxDim / Math.max(w0, h0));
      const sw = Math.max(1, Math.round(w0 * scale));
      const sh = Math.max(1, Math.round(h0 * scale));

      const rot = ((rotation % 360) + 360) % 360;
      const rotated = rot === 90 || rot === 270;
      const cw = rotated ? sh : sw;
      const ch = rotated ? sw : sh;

      const canvas = document.createElement('canvas');
      canvas.width = cw;
      canvas.height = ch;
      const ctx = canvas.getContext('2d');
      if (!ctx) return resolve(rawUrl);

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, cw, ch);

      ctx.save();
      ctx.translate(cw / 2, ch / 2);
      ctx.rotate((rot * Math.PI) / 180);
      ctx.drawImage(img, -sw / 2, -sh / 2, sw, sh);
      ctx.restore();

      if (filter !== 'color') {
        const imgData = ctx.getImageData(0, 0, cw, ch);
        const px = imgData.data;
        if (filter === 'bw') {
          for (let i = 0; i < px.length; i += 4) {
            const lum = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
            // Boost paper white & sharpen dark ink like a flatbed document scanner
            const normalized = lum > 175 ? 255 : lum < 95 ? Math.max(0, lum * 0.45) : Math.min(255, Math.max(0, (lum - 128) * 1.9 + 128));
            px[i] = normalized;
            px[i + 1] = normalized;
            px[i + 2] = normalized;
          }
        } else if (filter === 'contrast') {
          const factor = 1.38;
          for (let i = 0; i < px.length; i += 4) {
            px[i] = Math.min(255, Math.max(0, factor * (px[i] - 128) + 136));
            px[i + 1] = Math.min(255, Math.max(0, factor * (px[i + 1] - 128) + 136));
            px[i + 2] = Math.min(255, Math.max(0, factor * (px[i + 2] - 128) + 136));
          }
        }
        ctx.putImageData(imgData, 0, 0);
      }

      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => resolve(rawUrl);
    img.src = rawUrl;
  });
}

export const ScanDocumentModal: React.FC<ScanDocumentModalProps> = ({
  isOpen,
  targetDocTitle,
  onClose,
  onInsertScanPages,
}) => {
  const [sourceTab, setSourceTab] = useState<'device' | 'camera'>('device');
  const [pages, setPages] = useState<ScannedPage[]>([]);
  const [selectedPageIdx, setSelectedPageIdx] = useState(0);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [busy, setBusy] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      return;
    }
    setCameraError(null);
    if (typeof navigator !== 'undefined' && navigator.mediaDevices?.enumerateDevices) {
      navigator.mediaDevices
        .enumerateDevices()
        .then((list) => {
          const cams = list.filter((d) => d.kind === 'videoinput');
          setDevices(cams);
          if (cams[0] && !selectedDeviceId) {
            setSelectedDeviceId(cams[0].deviceId);
          }
        })
        .catch(() => {
          // Ignore enumeration error when camera permission not yet granted
        });
    }
  }, [isOpen, selectedDeviceId, stopCamera]);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  if (!isOpen) return null;

  const activePage = pages[selectedPageIdx] || null;

  const startCamera = async (deviceId?: string) => {
    setCameraError(null);
    stopCamera();
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Browser/perangkat ini tidak mendukung akses kamera scanner langsung. Gunakan ambil file dari alat scanner.');
      return;
    }
    try {
      const targetId = deviceId || selectedDeviceId;
      const stream = await navigator.mediaDevices.getUserMedia({
        video: targetId
          ? { deviceId: { exact: targetId }, width: { ideal: 1920 }, height: { ideal: 1080 } }
          : { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      window.requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      });
      const list = await navigator.mediaDevices.enumerateDevices().catch(() => []);
      setDevices(list.filter((d) => d.kind === 'videoinput'));
    } catch {
      setCameraError('Tidak ada perangkat kamera scanner yang aktif atau izin ditolak. Pilih hasil pindaian lewat tombol Scanner/File.');
    }
  };

  const addScannedUrl = async (rawUrl: string, name: string) => {
    const processedUrl = await processScanImage(rawUrl, 'bw', 0);
    setPages((prev) => {
      const next = [
        ...prev,
        {
          id: `scan-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name,
          rawUrl,
          processedUrl,
          filter: 'bw' as const,
          rotation: 0,
        },
      ];
      setSelectedPageIdx(next.length - 1);
      return next;
    });
  };

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;
    setBusy(true);
    try {
      for (const f of files) {
        const raw = await readFileAsDataUrl(f);
        if (raw) await addScannedUrl(raw, f.name);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleCaptureFromVideo = async () => {
    const vid = videoRef.current;
    if (!vid || !vid.videoWidth || !vid.videoHeight) return;
    setBusy(true);
    try {
      const cvs = document.createElement('canvas');
      cvs.width = vid.videoWidth;
      cvs.height = vid.videoHeight;
      const ctx = cvs.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(vid, 0, 0, cvs.width, cvs.height);
      const rawUrl = cvs.toDataURL('image/png');
      await addScannedUrl(rawUrl, `Hasil Scan ${pages.length + 1}.png`);
    } finally {
      setBusy(false);
    }
  };

  const updateActivePageSetting = async (
    nextFilter: ScanEnhancementFilter,
    nextRotation: number
  ) => {
    if (!activePage) return;
    setBusy(true);
    try {
      const processedUrl = await processScanImage(activePage.rawUrl, nextFilter, nextRotation);
      setPages((prev) =>
        prev.map((p, idx) =>
          idx === selectedPageIdx
            ? { ...p, filter: nextFilter, rotation: nextRotation, processedUrl }
            : p
        )
      );
    } finally {
      setBusy(false);
    }
  };

  const buildScannedNodes = (): JSONContent[] => {
    const out: JSONContent[] = [];
    pages.forEach((p, idx) => {
      if (idx > 0) out.push({ type: 'pageBreak' });
      out.push({
        type: 'image',
        attrs: {
          src: p.processedUrl,
          alt: p.name || `Dokumen Scan ${idx + 1}`,
          widthPct: '96%',
          align: 'center',
        },
      });
    });
    return out;
  };

  return (
    <div
      data-testid="scan-document-modal"
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--ide-border)] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[var(--ide-accent)]/15 text-[var(--ide-accent)]">
              <ScanLine className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[var(--ide-text)]">
                Scan Dokumen (Alat Scanner &amp; Kamera)
              </h2>
              <p className="text-[11px] text-[var(--ide-text-muted)]">
                {targetDocTitle
                  ? `Hasil scan dapat disisipkan ke "${targetDocTitle}" atau disimpan sebagai dokumen baru`
                  : 'Pindai dokumen fisik lewat scanner/kamera dan pertajam otomatis menjadi halaman siap edit'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup scanner"
            className="rounded p-1 text-[var(--ide-text-muted)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Source Switcher */}
        <div className="grid grid-cols-2 gap-1.5 border-b border-[var(--ide-border)] bg-[var(--ide-bg-shell)] px-5 py-2.5 text-xs">
          <button
            type="button"
            data-testid="scan-tab-device"
            onClick={() => {
              stopCamera();
              setSourceTab('device');
            }}
            className={`flex items-center justify-center gap-1.5 rounded py-1.5 font-medium transition ${
              sourceTab === 'device'
                ? 'bg-[var(--ide-accent)] text-white'
                : 'text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)]'
            }`}
          >
            <FolderOpen className="h-3.5 w-3.5" />
            <span>Ambil dari Alat Scanner / File</span>
          </button>
          <button
            type="button"
            data-testid="scan-tab-camera"
            onClick={() => {
              setSourceTab('camera');
              startCamera();
            }}
            className={`flex items-center justify-center gap-1.5 rounded py-1.5 font-medium transition ${
              sourceTab === 'camera'
                ? 'bg-[var(--ide-accent)] text-white'
                : 'text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)]'
            }`}
          >
            <Camera className="h-3.5 w-3.5" />
            <span>Kamera / Scanner USB Langsung</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4 text-xs">
          {sourceTab === 'device' ? (
            <div className="flex flex-col items-center justify-center gap-2 rounded-md border border-dashed border-[var(--ide-border-strong)] bg-[var(--ide-bg-input)] p-4 text-center">
              <ScanLine className="h-6 w-6 text-[var(--ide-accent)]" />
              <div className="text-[12px] font-medium text-[var(--ide-text)]">
                Pilih hasil pindaian dari alat scanner (Windows Scan / WIA / JPG / PNG)
              </div>
              <p className="text-[11px] text-[var(--ide-text-muted)]">
                Mendukung multi-halaman dan otomatis mempertajam kertas agar putih bersih &amp; teks jelas
              </p>
              <label className="mt-1 inline-flex cursor-pointer items-center gap-1.5 rounded bg-[var(--ide-accent)] px-4 py-1.5 text-[11.5px] font-semibold text-white hover:brightness-110">
                <FolderOpen className="h-3.5 w-3.5" />
                <span>{busy ? 'Memproses Scan…' : 'Pilih Gambar Hasil Scanner'}</span>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  multiple
                  data-testid="scan-file-input"
                  onChange={handleFileImport}
                  className="hidden"
                />
              </label>
            </div>
          ) : (
            <div className="space-y-2 rounded-md border border-[var(--ide-border-strong)] bg-[var(--ide-bg-input)] p-3">
              {devices.length > 0 && (
                <div className="flex items-center gap-2">
                  <span className="text-[var(--ide-text-secondary)]">Perangkat:</span>
                  <select
                    value={selectedDeviceId}
                    onChange={(e) => {
                      setSelectedDeviceId(e.target.value);
                      startCamera(e.target.value);
                    }}
                    className="h-7 flex-1 rounded border border-[var(--ide-border)] bg-[var(--ide-bg-panel)] px-2 text-[var(--ide-text)]"
                  >
                    {devices.map((d, i) => (
                      <option key={d.deviceId || i} value={d.deviceId}>
                        {d.label || `Perangkat Scanner / Kamera ${i + 1}`}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {cameraError ? (
                <div className="flex flex-col items-center gap-2 py-6 text-center text-[11.5px] text-amber-400">
                  <VideoOff className="h-6 w-6" />
                  <span>{cameraError}</span>
                </div>
              ) : (
                <div className="relative overflow-hidden rounded bg-black">
                  <video
                    ref={videoRef}
                    playsInline
                    muted
                    className="mx-auto max-h-56 w-full object-contain"
                  />
                </div>
              )}

              <div className="flex justify-center gap-2">
                {cameraActive ? (
                  <button
                    type="button"
                    data-testid="scan-capture-camera-btn"
                    onClick={handleCaptureFromVideo}
                    className="inline-flex items-center gap-1.5 rounded bg-[var(--ide-accent)] px-4 py-1.5 text-xs font-semibold text-white hover:brightness-110"
                  >
                    <Camera className="h-3.5 w-3.5" />
                    <span>Pindai Halaman Sekarang</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => startCamera()}
                    className="rounded border border-[var(--ide-border)] px-3 py-1.5 text-xs text-[var(--ide-text)] hover:bg-[var(--ide-bg-hover)]"
                  >
                    Coba Aktifkan Kamera Scanner Lagi
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Scanned Page Preview & Filter Controls */}
          {activePage && (
            <div className="space-y-2.5 rounded-md border border-[var(--ide-border)] bg-[var(--ide-bg-panel)] p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-[var(--ide-text)]">
                    Halaman {selectedPageIdx + 1} / {pages.length}
                  </span>
                  <div className="flex items-center gap-1">
                    {pages.map((p, idx) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setSelectedPageIdx(idx)}
                        className={`rounded px-2 py-0.5 font-mono text-[10.5px] ${
                          idx === selectedPageIdx
                            ? 'bg-[var(--ide-accent)] text-white'
                            : 'border border-[var(--ide-border)] text-[var(--ide-text-secondary)]'
                        }`}
                      >
                        {idx + 1}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  {(
                    [
                      { id: 'bw', label: 'Dokumen B&W HD' },
                      { id: 'contrast', label: 'Kontras Tinggi' },
                      { id: 'color', label: 'Asli' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => updateActivePageSetting(f.id, activePage.rotation)}
                      className={`rounded border px-2 py-0.5 text-[10.5px] font-medium transition ${
                        activePage.filter === f.id
                          ? 'border-[var(--ide-accent)] bg-[var(--ide-bg-active)] text-[var(--ide-accent)]'
                          : 'border-[var(--ide-border)] text-[var(--ide-text-secondary)]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => updateActivePageSetting(activePage.filter, activePage.rotation + 90)}
                    title="Putar 90°"
                    className="rounded border border-[var(--ide-border)] p-1 text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)]"
                  >
                    <RotateCw className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPages((prev) => prev.filter((_, i) => i !== selectedPageIdx));
                      setSelectedPageIdx((idx) => Math.max(0, idx - 1));
                    }}
                    title="Hapus halaman scan ini"
                    className="rounded border border-[var(--ide-border)] p-1 text-red-400 hover:bg-red-500/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex max-h-64 justify-center overflow-auto rounded border border-[var(--ide-border)] bg-slate-100 p-2">
                <img
                  src={activePage.processedUrl}
                  alt={activePage.name}
                  className="max-h-56 object-contain shadow-sm"
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-[var(--ide-border)] bg-[var(--ide-bg-shell)] px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-[var(--ide-border)] px-3 py-1.5 text-xs text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)]"
          >
            Batal
          </button>
          {pages.length > 0 && targetDocTitle && (
            <button
              type="button"
              data-testid="scan-new-doc-btn"
              onClick={() => {
                onInsertScanPages(buildScannedNodes(), true);
                setPages([]);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded border border-[var(--ide-border-strong)] bg-[var(--ide-bg-panel)] px-3 py-1.5 text-xs font-medium text-[var(--ide-text)] hover:bg-[var(--ide-bg-hover)]"
            >
              <FilePlus2 className="h-3.5 w-3.5" />
              <span>Simpan ke Dokumen Baru</span>
            </button>
          )}
          <button
            type="button"
            disabled={pages.length === 0 || busy}
            data-testid="scan-apply-btn"
            onClick={() => {
              onInsertScanPages(buildScannedNodes(), !targetDocTitle);
              setPages([]);
              onClose();
            }}
            className="inline-flex items-center gap-1.5 rounded bg-[var(--ide-accent)] px-4 py-1.5 text-xs font-semibold text-white hover:brightness-110 disabled:opacity-45"
          >
            <Check className="h-3.5 w-3.5" />
            <span>{targetDocTitle ? 'Sisipkan Hasil Scan' : 'Buat Dokumen Scan'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
