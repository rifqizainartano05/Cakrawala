import React, { useEffect, useMemo, useState } from 'react';
import {
  Disc3,
  ExternalLink,
  Link2,
  Loader2,
  Maximize2,
  Minimize2,
  Music2,
  Play,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  CURATED_SPOTIFY_CHANNELS,
  SPOTIFY_MOOD_CATEGORIES,
  SpotifyMoodCategory,
  SpotifyTrackItem,
  fetchSpotifyOembedMeta,
  loadSavedSpotifyLibrary,
  saveSpotifyLibrary,
} from '../utils/spotifyIntegration';

interface SpotifyMusicWidgetProps {
  isOpen: boolean;
  minimized: boolean;
  onToggleMinimize: () => void;
  onClose: () => void;
  notify: (msg: string) => void;
}

export const SpotifyMusicWidget: React.FC<SpotifyMusicWidgetProps> = ({
  isOpen,
  minimized,
  onToggleMinimize,
  onClose,
  notify,
}) => {
  const [library, setLibrary] = useState<SpotifyTrackItem[]>(() => {
    const saved = loadSavedSpotifyLibrary();
    return saved.length > 0 ? saved : CURATED_SPOTIFY_CHANNELS;
  });
  const [activeId, setActiveId] = useState<string>(() => {
    const saved = loadSavedSpotifyLibrary();
    return (saved[0] ?? CURATED_SPOTIFY_CHANNELS[0])?.id ?? '';
  });
  const [urlInput, setUrlInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMood, setSelectedMood] = useState<SpotifyMoodCategory>('Semua');
  const [isLoadingMeta, setIsLoadingMeta] = useState(false);

  useEffect(() => {
    if (!isOpen || minimized) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, minimized, onClose]);

  const activeTrack = useMemo(() => {
    return library.find((item) => item.id === activeId) ?? library[0] ?? CURATED_SPOTIFY_CHANNELS[0];
  }, [library, activeId]);

  const filteredLibrary = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return library.filter((item) => {
      const cat = item.category ?? 'Fokus';
      const matchesMood = selectedMood === 'Semua' || cat === selectedMood;
      if (!matchesMood) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        (item.subtitle ?? '').toLowerCase().includes(q) ||
        cat.toLowerCase().includes(q)
      );
    });
  }, [library, selectedMood, searchQuery]);

  const handleLoadFromUrl = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const raw = urlInput.trim();
    if (!raw) {
      notify('Tempelkan tautan track, album, atau playlist Spotify terlebih dahulu.');
      return;
    }

    setIsLoadingMeta(true);
    try {
      const fetched = await fetchSpotifyOembedMeta(raw);
      if (!fetched) {
        notify('Format tautan Spotify tidak dikenali. Gunakan tautan open.spotify.com/track/..., album, atau playlist.');
        return;
      }

      setLibrary((prev) => {
        const next = [fetched, ...prev.filter((item) => item.id !== fetched.id)];
        saveSpotifyLibrary(next);
        return next;
      });
      setActiveId(fetched.id);
      setUrlInput('');
      setSelectedMood('Semua');
      notify(`Memuat "${fetched.title}" dari Spotify`);
    } finally {
      setIsLoadingMeta(false);
    }
  };

  const handleRemoveTrack = (e: React.MouseEvent, targetId: string) => {
    e.stopPropagation();
    setLibrary((prev) => {
      if (prev.length <= 1) return prev;
      const next = prev.filter((item) => item.id !== targetId);
      saveSpotifyLibrary(next);
      if (activeId === targetId && next[0]) {
        setActiveId(next[0].id);
      }
      return next;
    });
    notify('Item dihapus dari pustaka musik.');
  };

  if (!isOpen || !activeTrack) return null;

  const activeCategoryLabel = activeTrack.category ?? 'Spotify';

  return (
    <aside
      data-testid="spotify-mini-player"
      data-minimized={minimized ? 'true' : 'false'}
      aria-label="Pemutar Musik Spotify Cakrawala"
      className={
        minimized
          ? 'fixed right-4 bottom-9 z-[115] w-[328px] overflow-hidden rounded-lg border border-[#242834] bg-[#111318] text-slate-100 shadow-2xl'
          : 'fixed inset-0 z-[120] flex flex-col bg-[#0A0B0E] text-slate-100'
      }
    >
      {/* Studio Chrome Header */}
      <header
        className={
          minimized
            ? 'flex h-10 items-center justify-between gap-2 border-b border-[#242834] bg-[#181B22] px-3'
            : 'flex h-12 shrink-0 items-center justify-between gap-4 border-b border-[#242834] bg-[#111318] px-5'
        }
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className={
              minimized
                ? 'h-2 w-2 shrink-0 rounded-full bg-[#1DB954]'
                : 'flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#1DB954] text-[#0A0B0E]'
            }
          >
            {!minimized && <Music2 className="h-3.5 w-3.5 stroke-[2.25]" />}
          </span>

          {minimized ? (
            <div className="flex min-w-0 items-center gap-1.5">
              <span className="truncate text-xs font-medium text-slate-100">
                {activeTrack.title}
              </span>
              <span className="shrink-0 rounded bg-[#1DB954]/15 px-1.5 py-0.5 text-[10px] font-medium text-[#1DB954]">
                Spotify
              </span>
            </div>
          ) : (
            <div className="flex min-w-0 items-center gap-3">
              <span className="text-sm font-semibold tracking-tight text-white">
                Cakrawala Audio
              </span>
              <span className="h-3.5 w-px bg-[#242834]" />
              <span className="hidden truncate text-xs text-slate-400 sm:inline">
                Pemutar Spotify Terintegrasi · Tanpa API Key
              </span>
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            data-testid="spotify-minimize-btn"
            onClick={onToggleMinimize}
            title={minimized ? 'Perbesar ke layar penuh' : 'Perkecil ke sisi kanan'}
            className={
              minimized
                ? 'flex h-7 w-7 items-center justify-center rounded border border-[#242834] bg-[#111318] text-slate-300 transition-colors hover:border-slate-500 hover:text-white'
                : 'flex h-8 items-center gap-1.5 rounded border border-[#242834] bg-[#181B22] px-2.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-500 hover:text-white'
            }
          >
            {minimized ? (
              <Maximize2 className="h-3.5 w-3.5" />
            ) : (
              <>
                <Minimize2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Perkecil</span>
              </>
            )}
          </button>

          <button
            type="button"
            data-testid="spotify-close-btn"
            onClick={onClose}
            title="Tutup pemutar musik"
            className={
              minimized
                ? 'flex h-7 w-7 items-center justify-center rounded border border-[#242834] bg-[#111318] text-slate-300 transition-colors hover:border-rose-500/40 hover:bg-rose-500/15 hover:text-rose-400'
                : 'flex h-8 w-8 items-center justify-center rounded border border-[#242834] bg-[#181B22] text-slate-300 transition-colors hover:border-rose-500/40 hover:bg-rose-500/15 hover:text-rose-400'
            }
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Main Container: keeps persistent iframe wrapper mounted across minimize/maximize */}
      <div
        className={
          minimized
            ? 'bg-[#111318] p-2.5'
            : 'grid min-h-0 flex-1 grid-cols-1 overflow-hidden lg:grid-cols-[380px_1fr]'
        }
      >
        {/* Left Studio Showcase Rail */}
        <div
          className={
            minimized
              ? 'w-full'
              : 'flex flex-col justify-between gap-5 overflow-y-auto border-b border-[#242834] bg-[#111318] p-6 lg:border-r lg:border-b-0'
          }
        >
          {/* Expanded Artwork & Metadata (hidden cleanly when minimized so iframe fiber index never shifts) */}
          <div className={minimized ? 'hidden' : 'space-y-5'}>
            <div className="flex items-center justify-between text-[11px] font-medium tracking-wider text-slate-400 uppercase">
              <span className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-[#1DB954]" />
                Sedang Diputar
              </span>
              <span className="rounded border border-[#242834] bg-[#181B22] px-2 py-0.5 text-[10px] text-slate-300">
                {activeCategoryLabel}
              </span>
            </div>

            <div className="mx-auto aspect-square w-full max-w-[216px] overflow-hidden rounded-lg border border-[#242834] bg-[#181B22]">
              {activeTrack.thumbnailUrl ? (
                <img
                  src={activeTrack.thumbnailUrl}
                  alt={activeTrack.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-slate-500">
                  <Disc3 className="h-12 w-12 stroke-[1.5]" />
                  <span className="text-[11px] font-medium tracking-wider uppercase">
                    Spotify Audio
                  </span>
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <h2 className="text-lg leading-snug font-semibold tracking-tight text-white">
                {activeTrack.title}
              </h2>
              <p className="text-xs text-slate-400">
                {activeTrack.subtitle || 'Saluran Audio Spotify'}
              </p>
              <div className="pt-1">
                <a
                  href={activeTrack.spotifyUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1DB954] transition-opacity hover:opacity-80"
                >
                  <span>Buka di Spotify</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          </div>

          {/* Single Persistent Embed Player */}
          <div className="overflow-hidden rounded-lg border border-[#242834] bg-[#0A0B0E]">
            <iframe
              key={`${activeTrack.type}-${activeTrack.id}`}
              data-testid="spotify-embed-iframe"
              title={activeTrack.title}
              src={activeTrack.embedUrl}
              width="100%"
              height={minimized ? 80 : 152}
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              loading="lazy"
              className="block w-full border-0"
            />
          </div>
        </div>

        {/* Right Studio Catalog & URL Importer */}
        {!minimized && (
          <section className="flex min-h-0 flex-col gap-5 overflow-y-auto bg-[#0A0B0E] p-6">
            {/* Import Spotify Link Card */}
            <div className="rounded-lg border border-[#242834] bg-[#111318] p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Link2 className="h-4 w-4 text-[#1DB954]" />
                  <h3 className="text-xs font-semibold tracking-wide text-white uppercase">
                    Muat Tautan Spotify Langsung
                  </h3>
                </div>
                <span className="text-[11px] text-slate-400">
                  Mendukung tautan Track, Album, Playlist, dan Episode Podcast
                </span>
              </div>

              <form onSubmit={handleLoadFromUrl} className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  data-testid="spotify-url-input"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://open.spotify.com/track/... atau open.spotify.com/playlist/..."
                  className="h-9 flex-1 rounded border border-[#242834] bg-[#0A0B0E] px-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-[#1DB954] focus:outline-none"
                />
                <button
                  type="submit"
                  data-testid="spotify-fetch-btn"
                  disabled={isLoadingMeta}
                  className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded bg-[#1DB954] px-4 text-xs font-semibold text-[#0A0B0E] transition-colors hover:bg-[#1ed760] disabled:opacity-60"
                >
                  {isLoadingMeta ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Plus className="h-3.5 w-3.5" />
                  )}
                  <span>Putar URL</span>
                </button>
              </form>
            </div>

            {/* Filter & Search Toolbar */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-1.5">
                {SPOTIFY_MOOD_CATEGORIES.map((mood) => {
                  const active = selectedMood === mood;
                  return (
                    <button
                      key={mood}
                      type="button"
                      onClick={() => setSelectedMood(mood)}
                      className={
                        active
                          ? 'rounded border border-[#1DB954] bg-[#1DB954] px-3 py-1 text-xs font-semibold text-[#0A0B0E]'
                          : 'rounded border border-[#242834] bg-[#181B22] px-3 py-1 text-xs font-medium text-slate-300 transition-colors hover:border-slate-500 hover:text-white'
                      }
                    >
                      {mood}
                    </button>
                  );
                })}
              </div>

              <div className="relative w-full sm:w-60">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari judul atau mood..."
                  className="h-8 w-full rounded border border-[#242834] bg-[#111318] pr-3 pl-8 text-xs text-slate-100 placeholder:text-slate-500 focus:border-slate-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Curated + Custom Library Grid */}
            <div
              data-testid="spotify-library-list"
              className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3"
            >
              {filteredLibrary.map((track) => {
                const isActive = track.id === activeTrack.id;
                const badgeLabel = track.category ?? 'Kustom';
                return (
                  <div
                    key={track.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setActiveId(track.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setActiveId(track.id);
                      }
                    }}
                    className={
                      isActive
                        ? 'group flex cursor-pointer items-center gap-3 rounded-lg border border-[#1DB954]/70 bg-[#181B22] p-3 text-left transition-colors'
                        : 'group flex cursor-pointer items-center gap-3 rounded-lg border border-[#242834] bg-[#111318] p-3 text-left transition-colors hover:border-slate-600 hover:bg-[#181B22]'
                    }
                  >
                    <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded border border-[#242834] bg-[#181B22]">
                      {track.thumbnailUrl ? (
                        <img
                          src={track.thumbnailUrl}
                          alt={track.title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-slate-500">
                          <Music2 className="h-5 w-5" />
                        </div>
                      )}
                      {isActive && (
                        <span className="absolute inset-0 flex items-center justify-center bg-black/50 text-[#1DB954]">
                          <Play className="h-4 w-4 fill-current" />
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p
                        className={
                          isActive
                            ? 'truncate text-xs font-semibold text-[#1DB954]'
                            : 'truncate text-xs font-semibold text-slate-100'
                        }
                      >
                        {track.title}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-slate-400">
                        {track.subtitle || 'Spotify Embed'}
                      </p>
                      <div className="mt-1.5 flex items-center gap-2">
                        <span className="rounded border border-[#242834] bg-[#0A0B0E] px-1.5 py-0.5 text-[10px] font-medium text-slate-400">
                          {badgeLabel}
                        </span>
                        <span className="text-[10px] text-slate-500 uppercase">
                          {track.type}
                        </span>
                      </div>
                    </div>

                    {library.length > 1 && track.source === 'oembed' && (
                      <button
                        type="button"
                        onClick={(e) => handleRemoveTrack(e, track.id)}
                        title="Hapus dari daftar"
                        className="rounded p-1.5 text-slate-500 opacity-0 transition-all group-hover:opacity-100 hover:bg-rose-500/15 hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {filteredLibrary.length === 0 && (
              <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#242834] py-12 text-center">
                <Music2 className="mb-2 h-8 w-8 text-slate-600" />
                <p className="text-xs font-medium text-slate-300">
                  Tidak ada daftar putar yang cocok dengan pencarian Anda.
                </p>
              </div>
            )}
          </section>
        )}
      </div>
    </aside>
  );
};
